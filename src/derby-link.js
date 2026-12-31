import {dist,clamp,wrap,lerp} from './math.js'
import {activateShield,controls} from './derby-physics.js'

const q=x=>Math.round(x*100)
const small=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isSafeInteger)
const compact=v=>[q(v.x),q(v.z),q(wrap(v.yaw)),q(v.speed),q(v.steer),q(v.slip),q(v.hp),
   q(v.shield),q(v.cooldown),q(v.outAt??-1),...v.tally]
function decode(a,c){
  if(!small(a,14))return
  const [x,z,yaw,speed,steer,slip,hp,shield,cooldown,t]=a.map(v=>v/100)
  const tally=a.slice(10)
  if(dist(c,{x,z})>c.r+.08||Math.abs(yaw)>3.15||Math.abs(speed)>19||Math.abs(steer)>1||
     Math.abs(slip)>1||hp<0||hp>100||shield<0||shield>1.56||cooldown<0||cooldown>8.51||
     t< -1||t>76||tally.some(v=>v<0||v>100))return
  return {x,z,yaw,speed,steer,slip,hp,shield,cooldown,outAt:t<0?null:t,tally}
}

export class DerbyLink{
 constructor(s,m){
   this.s=s;this.m=m;this.network=true;this.n=0;this.seen=0;this.sent=-1e3
   this.reset()
 }
 status(){
   const v=this.s.vehicles[1-this.m.slot]
   return v.hp>0?'耐久 '+Math.ceil(v.hp)+'%':'已淘汰'
 }
 reset(){
   this.remote=controls();this.local=controls()
   this.lastInput=-1e4
   this.updates=null
 }
 complete(){if(this.m.host)this.m.finish(this.s.outcome())}
 request(){this.m.send('shield')}
 tick(){
   const now=performance.now(),s=this.s
   if(now-this.lastInput>600)this.remote=controls()
   if(now-this.sent<(this.m.duo.net.viaRelay?89:52))return
   this.sent=now
   if(this.m.host){
     this.m.send('cars',{n:++this.n,time:q(s.clock),v:s.vehicles.map(compact)},true)
   }else{
     const a=this.local
     this.m.send('wheel',{n:++this.n,u:[q(a.x),q(a.forward),+!!a.brake,+!!a.fast]},true)
   }
 }
 message(p){
   if(!['shield','cars','wheel'].includes(p.k))return false
   if(this.m.paused)return true
   const s=this.s
   if(p.k==='shield'){
      if(this.m.host&&s.clock>=0&&!s.finished)activateShield(s.vehicles[1])
      return true
   }
   if(!Number.isSafeInteger(p.n)||p.n<=this.seen)return true
   if(this.m.host){
      if(p.k!=='wheel'||!small(p.u,4)||p.u.some(n=>Math.abs(n)>100))return true
      const [x,f,b,h]=p.u
      this.remote={x:x/100,forward:f/100,brake:!!b,fast:!!h}
      this.lastInput=performance.now()
   }else{
      if(p.k!=='cars'||!Number.isInteger(p.time)||p.time< -260||p.time>7600||!Array.isArray(p.v)||p.v.length!==4)return true
      const update=p.v.map(a=>decode(a,s.arena.center))
      if(update.some(v=>!v))return true
      this.updates=update
      const diff=p.time/100-s.clock
      s.clock+=Math.abs(diff)>.36?diff:diff*.29
      this.arrival=performance.now()
      update.forEach((data,i)=>{
        const v=s.vehicles[i]
        if(data.hp<v.hp-1.8)s.bang({...v,power:8},i===this.m.slot)
        v.hp=data.hp;v.shield=data.shield;v.cooldown=data.cooldown;v.outAt=data.outAt;v.tally=data.tally
      })
   }
   this.seen=p.n
   return true
 }
 smooth(dt){
   if(!this.updates)return
   const t=clamp((performance.now()-this.arrival)/1000,0,.102)
   this.updates.forEach((q,i)=>{
      const v=this.s.vehicles[i],own=i===this.m.slot
      const k=dist(v,q)>3.5?1:1-Math.exp(-(own?18:23)*dt)
      const lead=q.hp>0?q.speed*t:0
      v.x=lerp(v.x,q.x+lead*Math.sin(q.yaw+q.slip),k)
      v.z=lerp(v.z,q.z-lead*Math.cos(q.yaw+q.slip),k)
      v.yaw+=wrap(q.yaw-v.yaw)*k
      for(const k2 of ['speed','steer','slip'])v[k2]=lerp(v[k2],q[k2],k)
   })
 }
}
