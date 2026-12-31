import {clamp,dist} from './math.js'

// The time delta comes from the sender. Queueing and out-of-order arrival
// therefore cannot turn an ordinary turn into a burst of extra speed.
export function tracking(prev,next){
 if(!prev||prev.type!==next.type||prev.r!==next.r||next.ride?.unit!==prev.ride?.unit||
    !Number.isFinite(next.ms)||!Number.isFinite(prev.ms))return null
 const dt=(next.ms-prev.ms)/1000
 if(dt<=.009||dt>.59||next.ride?.drift||prev.ride?.drift)return null
 const ds=dist(prev,next),speed=Math.abs(next.speed)
 const limit=next.type==='car'?33.34:next.type==='scooter'?13.7:9
 if(ds>limit*dt+.26||Math.abs(next.y-prev.y)>1.3)return null
 if(!speed||ds<.004)return {vx:0,vz:0,dt}
 const k=Math.min(1/dt,speed/ds,limit/ds)
 return {vx:(next.x-prev.x)*k,vz:(next.z-prev.z)*k,dt}
}
export function projectSample(v,age){
 if(!v||age<0||!isFinite(age))return 0
 // Never let prediction drift freely behind a dropped connection. Blend to
 // a stop within a small part of a second, in at most 1.65 metres.
 const speed=Math.hypot(v.vx,v.vz)
 if(speed<.18)return 0
 const horizon=clamp(v.dt*1.23,.055,.19)
 const span=Math.min(horizon,1.65/speed)
 return span*(1-Math.exp(-age/span))
}

// Never thin out changing controls, a release or a move across a doorway.
// Quiescent bone sway and blinking can use the lower heartbeat cadence.
export function idleKey(g){
 const p=g.player,v=p.ride
 if(p.speed>.025||p.vy||!p.grounded||g.duo?.match||g.skills.current||g.skills.rideKick||
    g.life.current||g.takeover.locked||g.world.crashes.service||g.inPhoto||g.push||
    v&&(v.speed||v.drift)||g.world.crowd.recoil)return ''
 return [g.plan.index,g.room?.floor??-1,g.room?.door?.x??'-',g.room?.door?.z??'-',
   Math.round(p.x*100),Math.round(p.y*100),Math.round(p.z*100),Math.round(p.yaw*100),+!!g.panel,
   +!!g.life.seat,+!!g.life.low,+!!g.life.tray,+!!g.duo?.passenger?.session,g.takeover.link?.seat||0,v?.unit??0,v?.wear?.join('.')||'-'].join('|')
}
