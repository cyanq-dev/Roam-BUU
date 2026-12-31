import {clamp,lerp,smooth,wrap} from './math.js'

import {CAR_LIMIT} from './car-body.js'
// Coordinates in metres. Test the actual sweep of both bumpers, including
// changes in yaw. A teleport, camera movement or a spinning wheel on a
// blocked vehicle can't impart momentum.
export function contact(l,before,v,dt){
 if(dt<=0||l.impact||l.grace>0)return
 const car=v.type==='car',reach=car?2.18:.94,half=car?.91:.342
 const dx=v.x-before.x,dz=v.z-before.z,d=Math.hypot(dx,dz)
 if(d<dt*.18||d>dt*(car?CAR_LIMIT+.35:15)+.025||Math.abs(l.x-v.x)>reach+d+1||Math.abs(l.z-v.z)>reach+d+1)return
 const turn=wrap(v.yaw-before.yaw)
 const signed=(dx*Math.sin(v.yaw)-dz*Math.cos(v.yaw))/dt
 const speed=Math.min(Math.abs(signed),Math.max(Math.abs(v.speed),Math.abs(before.speed||0))+.05)
 if(speed<.19)return
 const sign=Math.sign(signed)
 const steps=Math.max(1,Math.ceil((d+Math.abs(turn)*reach)/.085))
 for(let k=0;k<=steps;k++){
    const t=k/steps,yaw=before.yaw+turn*t
    const x=l.x-before.x-t*dx,z=l.z-before.z-t*dz
    const f=Math.sin(yaw),c=Math.cos(yaw)
    const across=x*c+z*f,ahead=(x*f-z*c)*sign
    if(ahead< -reach-.26||ahead>reach+.286)continue
    const outside=Math.max(0,Math.abs(across)-half)
    if(outside*outside+Math.max(0,Math.abs(ahead)-reach)**2>.28**2)continue
    // Ignore the trailing face when pulling away. A turn can still sweep
    // the flank across someone at low speed.
    const tip=ahead>reach-.38
    if((!tip&&Math.abs(across)<half-.12)||(ahead<0&&turn*across*sign>=0))continue
    const dir=Math.abs(across)>.04?Math.sign(across):Math.cos(l.yaw-yaw)>=0?1:-1
    const bias=clamp(Math.abs(across)/(half+.28),0,1)
    const strength=speed*(tip?1-.39*bias*bias:.33)
    return {strength,speed,dir,bias,fx:f*sign,fz:-c*sign,rx:c*dir,rz:f*dir,car}
 }
}
const gravity=14.8
function launch(l,hit,floor){
 const {strength:k,car,dir,bias,fx,fz,rx,rz}=hit
 const soft=k<2.35
 const forward=soft?.33*k:k*(car?.854:.766)
 const side=soft?(car?3.68:2.28):1.83+.222*k+1.04*bias
 const vy=soft?0:(car?2.995:2.697)+.302*k
 l.impact={
    vx:fx*forward+rx*side,vz:fz*forward+rz*side,vy,
    time:0,y:floor,floor,stage:soft?'step':'air',air:2*vy/gravity,
    face:Math.atan2(-fx,fz),spin:dir*(.25+.34*bias),dir,strength:k,
    since:0,soft,vehicleLaunch:!soft
 }
 l.detour=null;l.reaction=null;l.energy=0
}
export function strike(people,before,v,dt,space){
 let peak=0
 if(!dt||Math.abs(v.x-before.x)+Math.abs(v.z-before.z)<.0001)return peak
 for(const l of people){
    const hit=contact(l,before,v,dt)
    if(!hit)continue
    const floor=space.floor(l.x,l.z)
    if(floor>1.08||floor<-.48)continue
    const y=floor+.84
    if(space.probe({x:v.x,z:v.z,y},{x:l.x,z:l.z,y},.034,true)<.999)continue
    launch(l,hit,floor)
    peak=Math.max(peak,hit.strength)
 }
 if(peak>=2.35)v.speed*=v.type==='car'?.917:.827
 return peak
}
// Light hits leave a short window for the next punch. A grounded kick
// uses the same collision resolver as a vehicle impact, with its own speeds.
export function meleeImpact(l,m,floor,yaw,side){
 const fx=Math.sin(yaw),fz=-Math.cos(yaw),jump=!l.indoor&&m.launch
 const speed=l.indoor?0:m.force,stagger=jump?0:m.id==='punch'?.345:.519
 l.impact={
   vx:fx*speed,vz:fz*speed,vy:jump||0,time:0,y:floor,floor,stage:jump?'air':'stagger',
   air:jump?2*jump/gravity:0,face:wrap(yaw+Math.PI),spin:m.sweep?.291*side:0,dir:side,
   strength:m.force,since:0,soft:!jump,stagger,skill:m.id,seated:l.seated
 }
 l.detour=null;l.reaction=null;l.energy=0
}
export function roomGuest(g,a,seated=true){
 const {x,z}=a.root.position
 ;(g.guests??=[]).push({a,x,z,seated,indoor:true,yaw:-a.root.rotation.y})
}
function recoil(a,h){
 const t=h.time,d=h.stagger,w=smooth(0,.072,t)*(1-smooth(d*.29,d,t))
 const heavy=h.strength>2.5,side=h.dir
 a.chest.rotation.x+=(heavy?.36:.23)*w
 a.chest.rotation.y+=side*w*.178
 a.head.rotation.x+=w*.19
 a.head.rotation.z+=side*w*.127
 if(h.seated)return
 for(const l of a.limbs){
    l.arm.rotation.z+=l.s*w*.46
    l.arm.rotation.x+=w*.49
    l.fore.rotation.x+=w*1.18
    const step=l.s===side
    l.thigh.rotation.x+=(step?-.309:.37)*w
    l.shin.rotation.x-=(step?.27:.452)*w
    l.foot.rotation.x+=.267*w
 }
 if(!h.seated)groundContact(a,h,1)
}
function motion(l,h,space,dt){
 const x=l.x,z=l.z,dx=h.vx*dt,dz=h.vz*dt
 // A horizontal sweep starts at ground level, so walls and rails continue
 // to bound the landing area even at the peak of a jump.
 const blocked=space.move(l,dx,dz,.29,0,h.floor,1.74)
 if(blocked){
    const nx=l.x-x-dx,nz=l.z-z-dz,n=Math.hypot(nx,nz)
    if(n>.000001){
       const dot=Math.min(0,h.vx*nx+h.vz*nz)/(n*n)
       h.vx-=1.22*dot*nx;h.vz-=1.22*dot*nz
    }
 }
 h.floor=space.floor(l.x,l.z,h.floor)
}
export function advanceImpact(l,space,dt,honors){
 const h=l.impact
 if(!h||dt<=0)return
 const n=Math.ceil(dt*90),step=dt/n
 for(let i=0;i<n;i++){
    h.time+=step;h.since+=step
    if(!l.indoor)motion(l,h,space,step)
    if(h.stage==='stagger'){
       h.y=h.floor
       h.vx*=Math.exp(-step*8.85);h.vz*=Math.exp(-step*8.85)
       if(!l.indoor)l.yaw+=wrap(h.face-l.yaw)*(1-Math.exp(-step*15))
       if(h.time>=h.stagger){l.impact=null;l.checkAt=0;l.energy=0;break}
       continue
    }
    const stepAside=h.stage==='step',ground=h.stage==='ground'
    if(ground||stepAside){
       h.y=h.floor
       const drag=Math.exp(-step*(stepAside?2.17:8.3))
       h.vx*=drag;h.vz*=drag
       if(h.since>=(stepAside?.79:1.24)){
          l.impact=null;l.grace=.89;l.checkAt=0;l.energy=0
          break
       }
    }else{
       h.y+=h.vy*step-.5*gravity*step*step
       h.vy-=gravity*step
       const ceiling=space.ceiling({x:l.x,y:h.floor,z:l.z},.29)
       if(h.y+1.76>ceiling){
          h.y=Math.max(h.floor,ceiling-1.76)
          h.vy=Math.min(h.vy,0)
       }
       h.vx*=Math.exp(-.29*step);h.vz*=Math.exp(-.29*step)
       // Only count a confirmed rise from the initial vehicle impulse.
       // Ceiling clamps, stumbling, melee launches and bounces do not count.
       if(h.vehicleLaunch&&h.stage==='air'&&h.vy>0&&h.y-h.floor>=.06){
          h.vehicleLaunch=false
          honors?.add('launch')
       }
       if(h.y<=h.floor&&h.vy<=0){
          h.y=h.floor
          const bounce=h.stage==='air'&&h.vy< -3.56&&ceiling-h.floor>2.16
          h.stage=bounce?'bounce':'ground';h.since=0
          h.vy=bounce?-h.vy*.207:0
          h.vx*=.39;h.vz*=.39
       }
    }
    const target=h.face+h.spin*Math.min(1,h.time*2)
    l.yaw+=wrap(target-l.yaw)*(1-Math.exp(-step*14))
 }
}

// Pose the existing articulated person around the pelvis. The feet leave
// the pavement, the torso arcs back and the knees fold before standing.
export function impactPose(a,h){
 if(h.stage==='stagger'){recoil(a,h);return}
 const t=h.time,step=h.soft
 const fly=h.stage==='air',down=h.stage==='ground'
 const phase=fly?clamp(t/h.air,0,1):1
 const recover=down?smooth(.18,1.2,h.since):0
 const w=step?smooth(0,.11,t)*(1-smooth(.42,.79,t)):smooth(0,.125,t)*(1-recover)
 const lift=step?0:Math.sin(phase*Math.PI)
 const sitting=down?smooth(.12,.65,h.since)*(1-smooth(.72,1.2,h.since)):0
 const lie=step?0:smooth(.02,.89,phase)*(1-smooth(.1,.72,h.since)*Number(down))
 const curl=step?.11:.26+.73*lift
 const tilt=step?.086*w:1.421*lie+.53*lift-.29*sitting
 a.hips.position.y+=w*(step?-.042:-.708*lie-.465*sitting*(1-lie))
 a.hips.rotation.set(tilt,.08*h.dir*w,-h.dir*w*(step?.18:.36*lift+.095))
 a.chest.rotation.x=lerp(a.chest.rotation.x,-.176-.42*sitting,w)
 a.chest.rotation.z=h.dir*.146*w
 a.head.rotation.x=lerp(a.head.rotation.x,-.29-.19*sitting,w)
 for(const {s,arm,fore,thigh,shin,foot} of a.limbs){
    const sign=s*h.dir,k=Math.sin(9*t+sign*.91)
    arm.rotation.z=lerp(arm.rotation.z,s*(step?.65:1.07+.95*lift+.23*sign-.45*sitting),w)
    arm.rotation.x=lerp(arm.rotation.x,.41+sign*.46+k*.29*lift-.72*sitting,w)
    fore.rotation.x=lerp(fore.rotation.x,.43+.36*lift+.27*sitting,w)
    thigh.rotation.z=lerp(thigh.rotation.z,s*(.148+.23*lift),w)
    thigh.rotation.x=lerp(thigh.rotation.x,curl+.55*sitting+sign*(step?.34:.42*lift+.114),w)
    shin.rotation.x=lerp(shin.rotation.x,step?-.34:-.463-.85*lift+.134*sign-.956*sitting,w)
    foot.rotation.x=lerp(foot.rotation.x,.29+.21*sign,w)
 }
 groundContact(a,h,phase)
}

// Estimate the lowest point of the shoe, knee, forearm and torso in the
// actual pose. Keep that contact on the surface during the roll to standing.
function groundContact(a,h,phase){
 const w=h.stagger?smooth(0,.082,h.time)*(1-smooth(h.stagger-.129,h.stagger,h.time)):
    h.soft?smooth(0,.15,h.time)*(1-smooth(.57,.79,h.time)):
    smooth(.46,.88,phase)*(h.stage==='ground'?1-smooth(.97,1.225,h.since):1)
 if(!w)return
 a.root.updateWorldMatrix(true,true)
 let min=Infinity
 const ball=(node,y,z,r,ry=r,rz=r)=>{
    const m=node.matrixWorld.elements
    min=Math.min(min,m[13]+m[5]*y+m[9]*z-Math.hypot(m[1]*r,m[5]*ry,m[9]*rz))
 }
 ball(a.hips,0,0,.153,.116,.124)
 ball(a.chest,.31,0,.203,.217,.14)
 if(a.bag)ball(a.chest,.22,.222,.163,.171,.106)
 ball(a.head,.104,-.014,.112,.14,.123)
 for(const l of a.limbs){
    ball(l.shin,0,0,.082)
    ball(l.fore,0,0,.071)
    ball(l.fore,-.357,-.012,.042,.061,.05)
    ball(l.foot,-.062,-.151,.061,.043,.056)
    ball(l.foot,-.063,.04,.061,.041,.035)
 }
 a.hips.position.y+=w*(a.root.position.y-min)/a.root.scale.y
}
