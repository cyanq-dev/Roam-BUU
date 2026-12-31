import {aim,clamp,dist,walk,wrap,TAU} from './math.js'
import {carBody,boxContact} from './car-body.js'
import {zone} from './crash-physics.js'
import {drive} from './physics.js'

export const SHIELD=1.55,RECHARGE=8.5
export const controls=()=>({x:0,forward:0,brake:false,fast:false})
export const driverState=()=>({speed:0,steer:0,slip:0,jx:0,jz:0,spin:0,hp:100,shield:0,
   cooldown:0,tally:[0,0,0,0],outAt:null,backUp:0,decide:0,target:-1,stuck:0,edge:0})
export const classify=v=>v.hp>0?100+Math.ceil(v.hp):Math.max(0,v.outAt||0)
export function arenaSpace(space){
  // Temporary circuit. Empty, checked space strictly inside the field is
  // reserved for the match. Do not remove any roam barriers from the campus.
  return {bounds:space.bounds,traffic:[],barriers:[],near:(x,z,r,f)=>space.near(x,z,r,f,false)}
}
export function arenaFor(g){
  const w=g.world,space=w.space
  let best={r:0}
  const fields=[...w.p.sports,...w.p.races[0].points,w.p.spawn]
  const rate=q=>{
     if(Math.abs(space.floor(q.x,q.z)-.061)>.27)return
     for(let n=26;n>Math.max(8.5,best.r+2.58);n-=.5){
        if(!space.free(q,n))continue
        best={x:q.x,z:q.z,r:n-2.58};return
     }
  }
  for(const q of fields)rate(q)
  if(best.r<15)for(const q of w.p.sports){
     for(const k of [3,6,9])for(let i=0;i<8;i++)rate(walk(q,i*TAU/8,k))
  }
  if(best.r<6)throw Error('没有找到足够开阔的赛区')
  return best
}
export function gridSpot(center,i){
  const yaw=[0,Math.PI,Math.PI/2,-Math.PI/2][i]
  return {...walk(center,yaw,-center.r*.82),yaw}
}
export function safeRadius(ratio,r){
  const t=clamp((ratio-.12)/.88,0,1)
  return r-.48-(r-4.65)*(t*.64+t*t*.36)
}
export function activateShield(v){
  if(v.hp<=0||v.cooldown>0)return false
  v.shield=SHIELD;v.cooldown=RECHARGE
  return true
}
export function aiControls(arena,vehicles,v,dt,time){
  const d=dist(v,arena.center),c=arena.radius
  let other=vehicles[v.target]
  if((v.decide-=dt)<=0||!other||other.hp<=0){
     let weight=Infinity
     for(const k of vehicles){
        if(k===v||k.hp<=0)continue
        const gap=dist(k,v),angle=Math.abs(wrap(aim(v,k)-v.yaw))
        // A pursuer and an interceptor should not form a perpetual carousel.
        // Switch the intercept role regularly so it also works with two bots.
        const intercept=(v.idx+Math.floor(time/4.9))%3===0
        const closing=Math.cos(wrap(aim(k,v)-k.yaw))*k.speed
        const value=gap+angle*(intercept?6.9:2.5)+k.shield*4+k.hp*.024-(intercept?closing*.86:0)
            +Math.sin(v.idx*3+k.idx*7+time*1.9)*3
        if(value<weight){weight=value;v.target=k.idx}
     }
     v.decide=.89+v.idx*.18
     other=vehicles[v.target]
  }
  if(!other||other.hp<=0)return controls()
  const gap=dist(v,other)
  const inward=d>c-.71&&Math.abs(wrap(aim(v,arena.center)-v.yaw))>1.18||d>c+.72
  const lead=clamp(gap/(Math.abs(v.speed)+8),.14,.79)*(.55+.21*v.idx)
  const goal=inward?arena.center:walk(other,other.yaw+other.steer*lead*.63,clamp(other.speed*lead,-2.3,7.1))
  const turn=wrap(aim(v,goal)-v.yaw)
  if(Math.abs(v.speed)<1.8)v.stuck+=dt
  else v.stuck=0
  if(v.backUp<=0&&(v.stuck>.52||Math.abs(turn)>2.24&&v.speed<4.5)){
    v.backUp=.72;v.stuck=0
  }
  if(v.backUp>0){
     v.backUp-=dt
     return {x:clamp(-turn*.86,-1,1),forward:-1,brake:false,fast:false}
  }
  const direct=Math.abs(turn)<.65,fast=v.speed>7.2
  if(gap<6.9&&gap>2&&direct&&time>3.8&&Math.sin(2.5*time+v.idx*2)> .26)activateShield(v)
  const limit=(arena.center.r<13?9:13.5)+Math.sin(v.idx*2.1)-Math.min(4.1,Math.abs(turn)*2.53)
  return {x:clamp(turn*1.46,-1,1),forward:v.speed<limit?1:0,
    brake:fast&&Math.abs(turn)>1.86,fast:fast&&Math.abs(turn)>1.05}
}
const applyDamage=(v,n,nx,nz)=>{
  if(v.shield>0)return
  v.hp=Math.max(0,v.hp-n)
  const k=zone(v,nx,nz)
  v.tally[k]=Math.min(100,v.tally[k]+Math.round(n))
}
function rebound(v,nx,nz,amount,other){
  const heading=v.yaw+v.slip
  const s=Math.sin(heading),c=Math.cos(heading),axis=s*nx-c*nz
  const m=amount*(v.shield>0?.65:1)
  v.speed=clamp(v.speed+axis*m,-8,17)
  v.jx+=(nx-axis*s)*m;v.jz+=(nz+axis*c)*m
  const offset=clamp(((other.x-v.x)*nz-(other.z-v.z)*nx)/2.1,-1,1)
  v.spin=clamp(v.spin-offset*m*.38,-3.18,3.18)
}
function velocity(v,nx,nz){
  return v.speed*(Math.sin(v.yaw+v.slip)*nx-Math.cos(v.yaw+v.slip)*nz)+v.jx*nx+v.jz*nz
}
// Resolve overlap on the minimum separation axis. Damage depends on closing
// speed, striking surface and armour. Sliding past a car costs no health.
export function bumpCars(a,b,hurt=true){
  if(a.hp<=0||b.hp<=0||dist(a,b)>5)return
  const hit={depth:0}
  boxContact(carBody(a),carBody(b),hit)
  if(!hit.depth)return
  const {x,z,depth}=hit
  const correction=(depth+.002)*.5
  a.x+=x*correction;a.z+=z*correction
  b.x-=x*correction;b.z-=z*correction
  const closing=velocity(b,x,z)-velocity(a,x,z)
  if(closing<=.01)return
  const impulse=closing*.71
  rebound(a,x,z,impulse,b);rebound(b,-x,-z,impulse,a)
  if(!hurt||closing<2.38)return
  const strength=clamp((closing-1.9)*1.63,1,36)
  const amount=(v,nx,nz)=>strength*[.44,.83,1.15,1.15][zone(v,nx,nz)]
  applyDamage(a,amount(a,x,z),x,z)
  applyDamage(b,amount(b,-x,-z),-x,-z)
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,power:closing,shield:a.shield>0||b.shield>0}
}
export function edgeLimit(v,center){
  const d=dist(v,center)
  if(d<=center.r)return
  const x=(center.x-v.x)/d,z=(center.z-v.z)/d
  v.x+=x*(d-center.r);v.z+=z*(d-center.r)
  const closing=-velocity(v,x,z)
  if(closing<=0)return
  rebound(v,x,z,closing*1.53,{x:center.x,z:center.z})
  if(closing>4.2&&v.edge<=0){
    v.edge=.55;applyDamage(v,Math.min(12,closing*.71),x,z)
    v.backUp=.68
  }
}
export function driveRound(arena,v,m,dt,grip,snow){
  v.cooldown=Math.max(0,v.cooldown-dt);v.shield=Math.max(0,v.shield-dt);v.edge=Math.max(0,v.edge-dt)
  v.braking=m.brake||m.fast&&v.speed>5
  drive(v,m.forward,m.x,m.brake,dt,arena.space,m.fast,grip,snow)
  v.speed=Math.min(v.speed,18)
  v.x+=v.jx*dt;v.z+=v.jz*dt;v.yaw=wrap(v.yaw+v.spin*dt)
  const f=Math.exp(-3.1*dt)
  v.jx*=f;v.jz*=f;v.spin*=Math.exp(-4.32*dt)
  if(dist(v,arena.center)>arena.radius)v.hp=Math.max(0,v.hp-dt*9.75)
  edgeLimit(v,arena.center)
}
