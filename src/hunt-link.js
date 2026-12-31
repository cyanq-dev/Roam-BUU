import {contains,dist,wrap} from './math.js'
import {HIDE_RADIUS,visible,PREP} from './hunt-plan.js'
import {seconds} from './free-modes.js'

const q=n=>Math.round(n*100)
const valid=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isSafeInteger)

// One small pose per participant. The host alone accepts tags, advances
// rounds and signs off scores. Round and sequence checks reject late datagrams.
export class HuntLink{
 constructor(s,m){
    this.network=true;this.s=s;this.m=m
    this.n=0;this.seen=0;this.sent=-1e4
 }
 status(){return seconds(this.s.scores[1-this.m.slot])}
 complete(){if(this.m.host)this.m.finish(this.s.scores)}
 tick(){
    const now=performance.now()
    if(now-this.sent>(this.m.duo.net.viaRelay?91:55))this.send()
 }
 send(reliable=false){
    const s=this.s,p=s.game.player,v=p.ride
    this.sent=performance.now()
    const data={n:++this.n,r:s.round,u:[q(p.x),q(p.y),q(p.z),q(wrap(p.yaw)),q(p.speed),v?1:0,q(v?.steer||0),s.form]}
    if(this.m.host)data.h=[q(s.clock),q(s.scores[0]),q(s.scores[1]),q(s.contact),q(s.interlude)]
    this.m.send('hunt',data,!reliable)
 }
 act(op){
    this.send(true)
    this.m.send('huntAct',{op,r:this.s.round})
 }
 message(p){
   const s=this.s,host=this.m.host
   if(p.k!=='hunt'&&p.k!=='huntAct')return false
   if(this.m.paused||p.r!==s.round&&(host||p.r!==1||s.round!==0))return true
   if(p.k==='huntAct'){
      if(p.r!==s.round||!s.hide||s.clock<0||s.interlude>0)return true
      if(p.op==='tag'&&host&&!s.seeker&&!s.preparing&&s.canTag)s.closeRound()
      if(p.op==='scan'&&!s.seeker&&!s.preparing&&s.clock-s.scanAt>=6)s.scanAt=s.clock
      if(p.op==='bait'&&s.seeker&&!s.decoy&&s.clock-s.lastBait>=8)s.setDecoy(s.other,s.other.form||1)
      return true
   }
   if(!Number.isSafeInteger(p.n)||p.n<=this.seen||!valid(p.u,8))return true
   const [x,y,z,yaw,speed,bike,steer,form]=p.u.map(v=>v/100)
   const goal={x,y,z,yaw,speed,bike:bike===.01,steer,form:p.u[7]}
   if(!contains(s.game.plan.bounds,x,z,2)||Math.abs(y)>15||Math.abs(yaw)>3.15||speed<0||speed>18||
      ![0,.01].includes(bike)||Math.abs(steer)>1.01||form<0||form>.03||
      s.hide&&(goal.bike||dist(s.site.start,goal)>HIDE_RADIUS+1.5)||!s.hide&&form)return true
   if(!host){
      if(!valid(p.h,5))return true
      const [clock,a,b,contact,pause]=p.h.map(v=>v/100)
      if(clock< -3||clock>s.challenge.time+PREP+1||contact<0||contact>.6||a<0||b<0||
         Math.max(a,b)>s.challenge.time||pause<0||pause>3)return true
      const swap=p.r!==s.round
      if(swap)s.startRound(p.r)
      if(swap||Math.abs(s.clock-clock)>.31)s.clock=clock
      else s.clock+=(clock-s.clock)*.25
      s.scores=[a,b];s.contact=contact
      if(pause>0&&!s.interlude)s.announce()
      s.interlude=pause
   }
   this.seen=p.n
   if(!s.seeker)goal.form=0
   if(s.seeker&&s.preparing&&s.hide)goal.speed=0
   this.goal=goal
   if(!s.received||dist(s.other,goal)>4||goal.form)Object.assign(s.other,goal)
   s.received=true;s.ageOfPose=0
   return true
 }
 update(dt){
   const s=this.s,a=s.other,p=this.goal
   s.ageOfPose+=dt
   if(!p||!s.received)return
   const k=1-Math.exp(-24*dt)
   a.phase+=Math.min(.15,dt)*p.speed*2.34
   a.speed=s.ageOfPose<.45?p.speed:0
   a.bike=p.bike;a.steer=p.steer;a.form=p.form
   a.yaw+=wrap(p.yaw-a.yaw)*k
   const step=visible(s.game.space,a,p,.16)?k:1
   a.x+=(p.x-a.x)*step;a.z+=(p.z-a.z)*step;a.y+=(p.y-a.y)*step
 }
}
