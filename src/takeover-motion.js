import {Vector3} from 'three'
import {PI,HALF,clamp,lerp,smooth,wrap,aim,walk} from './math.js'
import {pose} from './people.js'
import {reach} from './poses.js'
import {riderPose} from './riding.js'
import {impactPose} from './impact.js'
import {beside,landing} from './takeover-plan.js'

const hand=new Vector3()
const turn=(a,b,t)=>a+wrap(b-a)*t
function weight(a,b,c,d,t){return smooth(a,b,t)*(1-smooth(c,d,t))}
function put(a,pt,yaw,y=.061){
 a.root.position.set(pt.x,y,pt.z);a.root.rotation.set(0,-yaw,0,'YXZ')
 a.root.visible=true;a.head.visible=true
 if(a.chest.neck)a.chest.neck.visible=true
 if(a.shadowHead)a.shadowHead.visible=false
}
function stand(a,phase,speed,t){
 pose(a,phase,speed,t)
 a.hips.position.x=a.hips.position.z=0
 for(const l of a.limbs)l.thigh.rotation.y=l.shin.rotation.z=l.shin.rotation.y=0
}
function blendSeat(a,k){
 a.hips.position.y=lerp(a.hips.position.y,.523,k)
 a.chest.rotation.x=lerp(a.chest.rotation.x,.043,k)
 a.head.rotation.x=lerp(a.head.rotation.x,-.061,k)
 for(const l of a.limbs){
    l.thigh.rotation.x=lerp(l.thigh.rotation.x,1.49,k)
    l.thigh.rotation.z=lerp(l.thigh.rotation.z,l.s*.073,k)
    l.shin.rotation.x=lerp(l.shin.rotation.x,-1.189,k)
    l.foot.rotation.x=lerp(l.foot.rotation.x,-.18,k)
    reach(l,.144*l.s,.32,-.475,k,.5)
 }
}
function pointHand(a,l,anchor,x,y,z,k){
 if(k<=0)return
 anchor.updateWorldMatrix(true,false)
 a.chest.updateWorldMatrix(true,false)
 hand.set(x,y,z).applyMatrix4(anchor.matrixWorld)
 a.chest.worldToLocal(hand)
 reach(l,hand.x,hand.y,hand.z,k,.59)
}
export function seatedDriver(a,v,t){
 pose(a,0,0,t,'ride')
 if(a.backpack)a.backpack.visible=false
 if(v.type!=='car'){riderPose({hero:a},v);return}
 put(a,beside(v,-.425,-.215),v.yaw)
 blendSeat(a,1)
 a.head.rotation.y=Math.sin(t*.91)*.13
}

function outgoing(a,s,t,bike){
 const {v,side}=s
 const start=bike?0:.425,base=bike?.94:1.54
 const f=smooth(.73,1.45,t),rotate=smooth(.66,1.16,t)
 const standUp=smooth(1.13,1.55,t),back=smooth(1.32,1.79,t)
 const z0=bike?(v.type==='bicycle'?.149:.109):-.215
 const x=lerp(start,base-.235,f)+.385*back
 const z=lerp(z0,-.046,f)+.556*back
 const face=turn(side*HALF*rotate,-side*.32,smooth(1.15,1.67,t))
 const pt=beside(v,side*x,z)
 const fall=t-1.71
 const ground=landing(v,side)
 const slide=smooth(0,.561,fall)
 stand(a,2.6+f*4.53,1.16*f*(1-slide),t)
 put(a,{x:lerp(pt.x,ground.x,slide),z:lerp(pt.z,ground.z,slide)},v.yaw+face)
 if(a.backpack)a.backpack.visible=false
 if(fall<0){
    if(bike){
       if(t<=.68){seatedDriver(a,v,t);return}
       const k=1-smooth(.68,1.36,t)
       for(const l of a.limbs){
          l.thigh.rotation.x=lerp(l.thigh.rotation.x,1.07,k)
          l.thigh.rotation.z+=l.s*(.22*k+(l.s===-side?.83:0)*Math.sin(f*PI))
          l.shin.rotation.x=lerp(l.shin.rotation.x,-1.4,k)
          l.arm.rotation.x=lerp(l.arm.rotation.x,.69,k)
       }
       a.hips.position.y=lerp(a.hips.position.y,.929,k)
    }else{
       blendSeat(a,1-standUp)
       const tuck=weight(.68,.966,1.23,1.52,t)
       a.chest.rotation.x-=tuck*.588
       a.head.rotation.x+=tuck*.202
       a.hips.position.y-=.046*tuck
       for(const l of a.limbs){
          l.thigh.rotation.x-=.353*tuck
          l.shin.rotation.x-=.48*tuck
       }
    }
    const tip=weight(.77,1.09,1.52,1.72,t)
    a.chest.rotation.z-=side*.12*tip
    for(const l of a.limbs){
       l.arm.rotation.z+=l.s*.518*tip
       l.arm.rotation.x+=.25*tip
    }
 }else{
    const air=.426,landed=fall>=air
    const lift=landed?0:.068*Math.sin(PI*fall/air)
    a.root.position.y+=lift
    impactPose(a,{stage:landed?'ground':'air',air,time:fall,since:landed?fall-air:0,dir:-side,soft:false})
 }
}
function incoming(a,old,s,t,bike){
 const {v,side,entry,cab}=s
 const base=bike?.94:1.54
 const ready=smooth(0,.295,t),open=smooth(.286,.747,t)
 const lean=weight(.127,.34,.577,.86,t)
 const grab=weight(.684,.944,1.317,1.563,t)
 const pull=smooth(.924,1.548,t),shove=weight(1.398,1.702,1.81,2.037,t)
 const enter=smooth(1.984,2.77,t),sit=smooth(2.052,2.681,t)
 const closing=smooth(2.74,3.143,t)
 let x=base+(bike?.074:.283)*open,z=bike?.006:.216-.344*open
 x-=grab*(bike?.197:.532);z+=grab*.149
 x-=pull*(bike?.122:.429);z+=pull*.014
 // Step back in an arc, then plant the feet slightly in front of the
 // displaced driver so both sets of hands can stay on the shoulders.
 const stepBack=weight(.884,1.285,1.412,1.735,t)
 x+=shove*.102+stepBack*(bike?.334:.492)
 z-=shove*.154+stepBack*(bike?.432:.348)
 x=lerp(x,bike?0:.425,enter)
 z=lerp(z,bike?(v.type==='bicycle'?.149:.109):-.215,enter)
 const at=beside(v,side*x,z)
 const pos={x:lerp(entry.x,at.x,ready),z:lerp(entry.z,at.z,ready)}
 const oldPos=old.root.position
 const face=aim(pos,oldPos)
 const reachHandle=-side*(1.04-.577*open)
 let yaw=turn(entry.yaw,v.yaw+reachHandle,ready)
 yaw=turn(yaw,face,smooth(bike?.27:.64,.961,t))
 const swivel=smooth(1.792,2.24,t)
 yaw=turn(yaw,v.yaw-side*1.54,swivel)
 yaw=turn(yaw,v.yaw,smooth(2.235,2.77,t))
 stand(a,ready*4.5+open*3+pull*4.5+enter*4.21,1.32*(
   Math.sin(PI*ready)+Math.sin(PI*open)+Math.sin(PI*pull)+Math.sin(PI*enter)),t)
 put(a,pos,yaw,lerp(entry.y,.061,ready))
 if(a.backpack)a.backpack.visible=!a.noPack&&(!s.stored)&&sit<.3
 const down=bike?0:lean
 const bend=weight(1.992,2.331,2.457,2.79,t)
 a.hips.position.y-=.16*down+.148*grab+.134*bend
 a.chest.rotation.x-=.442*down+.504*grab+.093*shove+.657*bend
 a.chest.rotation.y+=side*(.168*grab-.135*shove)
 a.head.rotation.x+=.25*down+.197*grab
 if(!bike)blendSeat(a,sit)
 for(const l of a.limbs){
    const brace=down*.632+grab*.502+bend*.355
    l.thigh.rotation.x+=brace+shove*l.s*.19
    l.shin.rotation.x-=brace*1.86
    l.foot.rotation.x+=brace*.76
    if(bike){
       if(l.s===-side)l.thigh.rotation.z+=l.s*1.074*Math.sin(PI*enter)
       l.thigh.rotation.x=lerp(l.thigh.rotation.x,1.16,sit)
       l.shin.rotation.x=lerp(l.shin.rotation.x,-1.295,sit)
       l.arm.rotation.x=lerp(l.arm.rotation.x,.821,sit)
    }else if(l.s===-1){
       pointHand(a,l,cab.leaf,-.909,.78,-.179,weight(.15,.307,.635,.79,t))
       pointHand(a,l,cab.leaf,-.722,.582,-.434,weight(2.576,2.762,3.107,3.239,t))
    }
    const hold=weight(.721,1.002,1.418,1.551,t)
    pointHand(a,l,old.chest,-l.s*.161,.38,-.052,hold)
    pointHand(a,l,old.chest,-l.s*.124,.332,-.158,shove)
 }
 if(bike&&t>=2.745)seatedDriver(a,v,t)
 if(!bike&&closing>.96)a.root.visible=false
}
export function takeoverFrame(s){
 const bike=s.v.type!=='car'
 const t=bike?.661+s.time:s.time
 if(s.cab)s.cab.set(smooth(.286,.747,t)-smooth(2.74,3.143,t))
 outgoing(s.driver,s,t,bike)
 incoming(s.taker,s.driver,s,t,bike)
 for(const [a,shadow] of [[s.driver,s.driverShadow],[s.taker,s.takerShadow]]){
    const pos=a.root.position
    shadow.position.set(pos.x,.081,pos.z)
    shadow.visible=a===s.driver?t>1.14:t<2.393
 }
}

// Pick a clear driver-side angle. In alleys raise the camera before moving
// closer, rather than clipping through a wall or switching to the cockpit.
export function takeoverCamera(g,s){
 const {v,side}=s,cam=g.stage.camera,wide=cam.aspect>1.26
 const c=v.type==='car',target=beside(v,side*(c?1.18:.605),.263)
 const y=c?.904:.839,r=(wide?4.21:5.072)+(c?.16:0)
 const sweep=smooth(0,s.duration,s.time)
 const from={...target,y}
 let best=null
 for(const [a,height] of [[1.004,2.25],[1.69,2.45],[.747,2.56],[1.238,4.85],[HALF,5.6]]){
    const to=walk(target,v.yaw+side*(PI-a),r)
    to.y=height
    const free=g.space.probe(from,to,.178,true,true)
    if(!best||free>best.free)best={to,free}
    if(free>.988)break
 }
 best.to.y+=sweep*.472
 const {to,free}=best
 const k=clamp(free-.034,.16,1)
 cam.position.set(lerp(from.x,to.x,k),lerp(from.y,to.y,k),lerp(from.z,to.z,k))
 cam.lookAt(target.x,y,target.z)
 const fov=clamp((wide?48:53)+18*(1-k),48,72)
 if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 cam.updateMatrixWorld()
}
