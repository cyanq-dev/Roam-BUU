import {clamp,smooth,lerp} from './math.js'

// The keeper reads a slow run-up, shifts weight early, and can only travel
// so far during the actual flight. The ball is resolved against a diving
// capsule and two gloves, never by comparing shot and keeper "choices".
export function keeperStance(ball,round,t,shot){
 const limit=ball.goalW*.5
 const x=limit*.34*Math.sin(t*(1.29+round*.17)+round*2.4)
 if(!shot)return {x,y:.068,z:-ball.fd/2+.74,tilt:0,reach:0}
 const u=clamp((shot.t-.14)/(.49+.12*(1-clamp((ball.goalW-4)/3,0,1))),0,1)
 const v=smooth(0,1,u)
 const dir=Math.sign(shot.aim-shot.start)
 const dive=clamp(Math.abs(shot.aim-shot.start)/1.61,0,1)
 const tilt=dive*dir*v*(shot.high?.77:1.28)
 const travel=clamp(shot.aim-shot.start,-1.33,1.33)
 const shift=travel*v*(1-.48*dive)
 const y=.068+Math.sin(u*Math.PI)*(.13+.32*Number(shot.high))+.2*Math.abs(tilt)
 return {x:shot.start+shift,y,z:-ball.fd/2+.74,tilt,reach:v}
}
function distanceTo(p,x1,y1,x2,y2){
 const dx=x2-x1,dy=y2-y1
 const k=clamp(((p.x-x1)*dx+(p.y-y1)*dy)/(dx*dx+dy*dy||1),0,1)
 return Math.hypot(p.x-x1-k*dx,p.y-y1-k*dy)
}
export function keeperBlocks(p,k){
 const c=Math.cos(k.tilt),s=Math.sin(k.tilt)
 const xy=(x,y)=>[k.x+s*y+c*x,k.y+c*y-s*x]
 const body=distanceTo(p,...xy(0,.36),...xy(0,1.59))
 if(body<.329)return true
 for(const d of [-1,1]){
   const a=xy(.21*d,1.32),b=xy(d*(.64-.16*k.reach),1.12+.68*k.reach)
   if(distanceTo(p,...a,...b)<.207)return true
   if(distanceTo(p,...xy(.096*d,.96),...xy(d*.29,.08))<.195)return true
 }
 return false
}
export class PenaltySeries{
 constructor(ball){
   this.b=ball
   this.history=[]
   this.clock=0
   this.ready()
 }
 get points(){return this.history.filter(s=>s==='goal').length}
 get attempt(){return Math.min(5,this.history.length+(this.phase==='result'||this.phase==='done'?0:1))}
 ready(){
   this.b.reset(true)
   this.phase='aim'
   this.elapsed=this.power=0
   this.x=0;this.y=this.b.gh*.48
   this.shot=null;this.message=''
   this.keeper=keeperStance(this.b,this.history.length,this.clock,null)
 }
 aim(u,v){
    if(this.phase!=='aim'&&this.phase!=='hold')return
    this.x=clamp(u,-this.b.goalW*.59,this.b.goalW*.59)
    this.y=clamp(v,.16,this.b.gh*1.19)
 }
 hold(){
    if(this.phase!=='aim')return
    this.phase='hold';this.elapsed=0
 }
 cancel(){if(this.phase==='hold'){this.phase='aim';this.elapsed=this.power=0}}
 release(){
    if(this.phase!=='hold')return
    this.phase='approach';this.elapsed=0
 }
 kick(){
    this.phase='air';this.elapsed=0
    const b=this.b,power=this.power
    const high=this.y+Math.max(0,power-.84)*b.gh*2.38
    const height=lerp(.18,high,clamp(.37+power*1.64,0,1))
    const time=b.placeKick(this.x,height,power)
    this.shot={t:0,start:this.keeper.x,aim:this.x,high:height>b.gh*.55,time}
 }
 resolve(status){
    this.history.push(status)
    this.phase='result'
    this.message={save:'门将扑救',goal:'进球！',out:'偏出球门',post:'击中门框'}[status]
    this.elapsed=0
    return status
 }
 step(dt,x=0,y=0){
    if(this.phase==='done')return
    this.clock+=dt;this.elapsed+=dt
    const b=this.b
    if(this.phase==='result'){
       if(this.elapsed>=1.12){
          if(this.history.length===5){this.phase='done';return 'end'}
          this.ready()
          return 'next'
       }
       b.step(dt)
       return
    }
    if(!this.shot)this.keeper=keeperStance(b,this.history.length,this.clock,null)
    if(this.phase==='aim'||this.phase==='hold'){
       if(x||y)this.aim(this.x+x*b.goalW*dt*.62,this.y+y*b.gh*dt*.91)
       if(this.phase==='hold')this.power=1-Math.abs(this.elapsed*1.04%2-1)
       return
    }
    if(this.phase==='approach'){
       if(this.elapsed<.26)return
       this.kick()
       return 'kick'
    }
    let left=dt
    // Inspect the keeper plane before goal-line processing, even on a slow frame.
    while(left>0){
       const h=Math.min(1/180,left)
       left-=h
       this.shot.t+=h
       const k=this.keeper=keeperStance(b,this.history.length,this.clock,this.shot)
       const prior=b.p.z,result=b.step(h)
       if(prior>k.z&&b.p.z<=k.z&&keeperBlocks(b.p,k)){
          b.p.z=k.z+.07
          b.v.z=Math.abs(b.v.z)*.28
          b.v.y=1.39
          b.v.x+=(b.p.x>=k.x?1:-1)*2.28
          return this.resolve('save')
       }
       if(result?.goal)return this.resolve('goal')
       if(result?.out)return this.resolve('out')
       if(this.elapsed>1.58||b.v.z>0&&b.p.z< -b.fd/2+1.17)return this.resolve('post')
    }
 }
}
