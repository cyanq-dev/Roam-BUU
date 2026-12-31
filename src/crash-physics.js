import {PI,clamp,wrap} from './math.js'
import {vehicleBlock} from './physics.js'
import {firstContact,CAR_LIMIT,footprintOverlap} from './car-body.js'

// Metres, seconds. Only the normal component of a hit can drive a vehicle
// away. Light vehicles can bruise their own frame but cannot push a car.
export function response(type,target,speed){
 const car=type==='car',hard=target==='car',light=target==='bicycle'||target==='scooter'
 const v=Number.isFinite(speed)?clamp(speed,0,car?CAR_LIMIT:type==='bicycle'?8.2:13.6):0
 if(v<1.24)return {self:0,other:0,shift:0,lift:0}
 const strain=car?1.6+.17*v+.0245*v*v:1+.8*v+.29*v*v
 const self=Math.max(1,Math.round(strain*(light?(car?.23:.79):hard&&car?.8:1)))
 if(!light&&!hard||hard&&!car)return {self,other:0,shift:0,lift:0}
 const slide=hard?.4:car?(target==='bicycle'?.724:.629):.287
 const shift=clamp((v-.9)*slide,0,hard?10.4:14.5)
 const lift=light&&car?clamp((v-3.7)*(target==='bicycle'?.342:.273),0,7.24):0
 const other=Math.max(1,Math.round(strain*(hard?.88:car?1.54:.72)))
 return {self,other,shift,lift}
}

// The contact normal points back at the striking vehicle. A car rolling
// away softens a rear-end impact. A head-on impact has the opposite effect.
// Retain the existing bounds for both local and network contact packets.
export function closingImpact(type,hit,other){
 const cap=type==='car'?CAR_LIMIT:type==='scooter'?13.6:8.2
 if(!other)return hit.impact
 const yaw=(other.yaw||0)+(other.slip||0)
 const speed=other.signedSpeed??other.speed??0
 const normal=other.drift?(other.drift.x*hit.normalX+other.drift.z*hit.normalZ)*other.drift.speed:
    speed*(Math.sin(yaw)*hit.normalX-Math.cos(yaw)*hit.normalZ)
 return clamp(hit.impact+normal,0,cap)
}
export function deflect(v,hit){
 if(v.type!=='car'||v.speed<2||hit.impact<1.24)return
 // Leave angular response for the next swept step. Do not rotate a chassis
 // after collision resolution, where its far corner could cross a wall.
 const side=Math.cos(v.yaw)*hit.normalX+Math.sin(v.yaw)*hit.normalZ
 v.slip=clamp((v.slip||0)+side*Math.min(.39,hit.impact*.031),-.86,.86)
}
export function startDrift(v,impulse,dx,dz,offset=0){
 const len=Math.hypot(dx,dz)
 if(!v||v.held||!Number.isFinite(len)||len<.01||!Number.isFinite(impulse.shift)||impulse.shift<.1)return null
 const car=v.type==='car',limit=car?10.4:14.5
 const nx=dx/len,nz=dz/len,angle=(v.yaw||0)+(v.slip||0)
 const along=clamp((v.speed||0)*(Math.sin(angle)*nz+Math.cos(angle)*nx)*.62,-limit*.69,limit*.69)
 const kick=clamp(impulse.shift,0,limit)
 const x=nx*kick+nz*along,z=nz*kick-nx*along,mag=Math.hypot(x,z),speed=Math.min(mag,limit)
 const lift=car?0:clamp(impulse.lift||0,0,7.24)
 v.speed=0;v.steer=0;v.slip=0;v.braking=true;v.contact=null
 const spin=clamp(offset,-1,1)
 return v.drift={time:0,age:0,x:x/mag,z:z/mag,speed,lift,vy:lift,height:0,
    omega:spin*speed*(car?.13:.41),bounce:0,angle:0,pitch:0,roll:0,sign:spin<0?-1:1}
}
// Resolve motion against scenery and parked/traffic vehicles four times per
// normal 30 Hz frame. The launching vehicle remains a solid even when driven.
export function advanceDrift(v,space,dt,driver=null){
 const a=v.drift
 if(!a||dt<=0)return false
 const n=Math.max(1,Math.ceil(dt*Math.max(120,a.speed/.081))),step=dt/n
 const heavy=v.type==='car'
 for(let i=0;i<n;i++){
    a.time+=step
    const airborne=a.vy>0||a.height>0
    if(airborne){
       a.height+=a.vy*step-7.85*step*step;a.vy-=15.7*step
       if(a.height<=0){
          a.height=0
          a.vy=!a.bounce&&a.vy< -2.3?-a.vy*.213:0
          a.bounce++;a.speed*=.59
       }
       a.angle=clamp(a.time*15.7/(2*a.lift),0,1)
    }else a.age+=step
    if(a.speed>0||Math.abs(a.omega)>.001){
       const dx=a.x*a.speed*step,dz=a.z*a.speed*step
       const x=v.x,z=v.z,yaw=v.yaw
       v.x+=dx;v.z+=dz;v.yaw=wrap(v.yaw+a.omega*step)
       const box=vehicleBlock(v)
       let h=firstContact(space,box)
       if(h&&Math.abs(a.omega)>.0001){
          v.yaw=yaw;a.omega=0;h=firstContact(space,vehicleBlock(v))
       }
       if(driver&&footprintOverlap(vehicleBlock(v),driver)){
          v.x=x;v.z=z;v.yaw=yaw;a.omega=0;a.speed=0
       }else if(h){
          v.x=x;v.z=z;v.yaw=yaw
          const dot=a.x*h.x+a.z*h.z
          // A tangential scrape loses less energy than a perpendicular hit.
          const tx=a.x-h.x*dot,tz=a.z-h.z*dot,k=Math.hypot(tx,tz)
          if(k>.27&&dot<-.02){
             a.x=tx/k;a.z=tz/k;a.speed*=k*.6
          }else a.speed=0
          a.omega=0
       }
       a.speed=Math.max(0,a.speed-step*(airborne?1.24:heavy?5.9:7.65))
       a.omega*=Math.exp(-step*(airborne?1.32:4.52))
    }
    if(!heavy&&a.lift>0){
       a.pitch=a.sign*Math.sin(a.angle*PI)*Math.min(1.14,a.lift*.239)
       const tilt=Math.min(1,a.lift*.46)*(1-Math.min(1,a.age/.69))
       a.roll=a.sign*tilt*(.94+.23*Math.sin(PI*a.angle))*Math.min(1,a.time*5)
    }else if(heavy)a.roll=a.sign*.08*Math.sin(a.time*12)*Math.exp(-a.time*3)
    if(a.time>4.2||a.age>(a.lift?.69:.16)&&a.speed<=.002){
       v.drift=null;v.braking=false;return true
    }
 }
 return false
}
export function driftHeight(a){
 return a?a.height+.29*Math.abs(Math.sin(a.pitch))+.102*Math.abs(Math.sin(a.roll)):0
}
export function driftPose(v,a=v.drift){
 if(!a)return
 v.root.position.y=.056+driftHeight(a)
 v.root.rotation.set(a.pitch,-v.yaw,a.roll,'YXZ')
}

// Store the four impact zones separately. Only these small integers travel
// with a vehicle. The original geometry and the cosmetic livery stay local.
export function zone(v,normalX,normalZ){
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
 const lateral=c*normalX+s*normalZ,forward=s*normalX-c*normalZ
 return Math.abs(lateral)>Math.abs(forward)?lateral>0?2:3:forward<0?0:1
}
export function wear(v){
 return v?.wear?Math.min(100,v.wear[0]+v.wear[1]+v.wear[2]+v.wear[3]):0
}
export function damage(v,amount,nx,nz){
 if(!(amount>0)||!Number.isFinite(amount))return
 const k=zone(v,nx,nz)
 v.wear??=[0,0,0,0]
 v.wear[k]=clamp(v.wear[k]+Math.round(amount),0,100)
}
export function readWear(a){
 return Array.isArray(a)&&a.length===4&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=100)?a.slice():null
}
