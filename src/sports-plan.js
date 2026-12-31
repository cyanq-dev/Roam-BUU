import {snowKey,snowLimit} from './snow-volley.js'
import {driftKey,driftCap} from './winter-road.js'
import {groveKey,groveMax} from './grove-plan.js'
import {HALF,PI,TAU,clamp,dist,local,rotate,aim} from './math.js'
import {trackMetrics} from './mobility.js'
import {racingBike,difficultyOf,startBattle,battleStep,requestKick} from './bike-battle.js'
import {challenges,actionKey,shardKey} from './challenge-plan.js'

import {freeModes,freeRecord} from './free-modes.js'
import {CAR_LIMIT} from './car-body.js'
export const modes=[
 {id:'foot',label:'徒步',icon:'runner',speed:6.28,accel:6.5,boost:1.42},
 {id:'bicycle',label:'自行车',icon:'bicycle',speed:8.2,accel:4.1,boost:1.46},
 {id:'scooter',label:'电动车',icon:'scooter',speed:13.6,accel:6.7,boost:1.38},
 {id:'car',label:'汽车',icon:'car',speed:CAR_LIMIT,accel:8.9,boost:1}
]
export function trackFrame(s){return {...s,angle:(s.angle||0)+(s.w>s.d?HALF:0)}}
// These are the six sets of lines on the shared field. Keep the ground
// renderer and tournament locations in the same coordinate frame.
export const lineCenters=[-1,0,1].flatMap(i=>[-1,1].map(j=>[i*8.6,j*7.73]))
function oval(s,name){
 const frame=trackFrame(s)
 const {r,st,lane,n}=trackMetrics(Math.min(s.w,s.d),Math.max(s.w,s.d),s)
 const width=lane*n,R=r-.33-width/2,arc=R*PI
 const length=2*st+TAU*R
 // Distance is measured on the centre line. The two straights join each
 // semicircle tangentially; a positive offset moves towards the infield.
 const at=(m,side=0)=>{
   let u=((m+3)%length+length)%length
   let x,z,a,rad=R-side
   if(u<st){x=-rad;z=st/2-u;a=0}
   else if(u<st+arc){
     a=(u-st)/R;x=-rad*Math.cos(a);z=-st/2-rad*Math.sin(a)
   }else if(u<st*2+arc){
     a=PI;x=rad;z=-st/2+u-st-arc
   }else{
     a=PI+(u-st*2-arc)/R;x=-rad*Math.cos(a);z=st/2-rad*Math.sin(a)
   }
   return {...local(frame,x,z),yaw:a-frame.angle}
 }
 return {length,width,at,name,oval:true,frame}
}
function sprint(a,b,width,name){
 const yaw=aim(a,b),length=dist(a,b),frame={...a,angle:-yaw}
 return {length,width,name,oval:false,at:(m,side=0)=>({...local(frame,side,-m),yaw})}
}
export function coursesFor(p){
 const tracks=p.sports.filter(s=>s.kind==='track')
 if(tracks.length)return tracks.map(s=>oval(s,p.id==='ft'?(s.noBall?'北院小操场':'南院田径场'):p.id==='phy'?'北操场':p.id==='by'?'北区跑道':'蓝色田径场'))
 // Some campuses have only straights. Anchor each to the painted surface,
 // never to a guessed oval, street or building position.
 if(p.id==='xyl'){
   const field=trackFrame(p.sports.find(s=>s.kind==='football'))
   const offset=-field.fw*.253,end=field.fd/2-1.5
   return [sprint(local(field,offset,end),local(field,offset,-end),6.1,'绿茵短跑')]
 }
 if(p.teacherYard){
   // Same two-lane blue strip as teacher-yard.js.
   const a=x=>local(p.teacherYard,x,36.869)
   return [sprint(a(-17.5),a(62.5),2.46,'双球场蓝道')]
 }
 if(p.id==='hljq'){
   const east=p.extras.find(e=>e.type==='sprintLanes')
   return [sprint(local(east,0,43.22),local(east,0,-46.78),3.687,'东侧直道')]
 }
 if(p.id==='gtbl'){
    const a=x=>local(p.offset,x,58.702)
    return [sprint(a(-36),a(34),2.314,'南侧双道')]
 }
 return []
}
export function badmintonFor(p){
 const field=p.sports.find(s=>s.kind==='track'&&s.noBall)
 if(field){
    const frame=trackFrame(field)
    return lineCenters.map(([x,z],i)=>({...local(frame,x,z),angle:frame.angle,name:'北院 '+(i+1)+' 号场',native:true,index:i}))
 }
 // A removable, marked competition mat on an existing multi-use hard court.
 // Do not turn the surveyed tennis or volleyball nets into badminton courts.
 const base=trackFrame(p.sports.find(s=>s.kind==='basket'))
 return [{x:base.x,z:base.z,angle:base.angle,name:'球场临时网',native:false,index:0}]
}
export function sportsFor(p){
 const courses=coursesFor(p)
 for(const [i,c] of courses.entries()){
    c.index=i;c.start=c.at(0)
 }
 const courts=badmintonFor(p)
 return {courses,courts}
}
export function nearBadminton(courts,p){
 return courts.find(c=>{
    const v=rotate(p.x-c.x,p.z-c.z,-c.angle)
    return Math.abs(v.x)<3.13&&Math.abs(v.z)<6.79
 })
}
// The competition desk, field prompt and map all use the exact same points.
export function sportPoints(world){
 const {courses,courts}=world.sports
 return [
   ...courses.map(c=>({...c.start,sport:'track',venue:c.index,icon:'flag',name:c.name,
     text:'操场竞速 · 约 '+Math.round(c.length)+' 米。可徒步、骑车或驾驶汽车参赛。'})),
   ...world.pitches.map(({ball:b},venue)=>({
      ...local(b.track,3,-b.fd*.5+Math.min(11,b.fd*.29)),yaw:-b.track.angle,sport:'shootout',venue,icon:'soccer',
      name:'足球场',text:'五球点射 · 观察门将，瞄准后蓄力射门。也可以去中圈自由带球。'
   })),
   ...courts.map(c=>({...local(c,0,5.53),yaw:-c.angle,sport:'badminton',venue:c.index,icon:'racket',
     name:c.native?c.name:'临时羽毛球场',text:'羽毛球单打 · 先得 5 分获胜。'+(c.native?'沿用北院小操场的场线。':'比赛期间铺设临时场地和球网。')}))
 ]
}
export const trackKey=(p,i,mode,difficulty='classic')=>p.id+':track:'+i+':'+mode+
   (difficultyOf(mode,difficulty)==='classic'?'':':'+difficulty)
export function competitionRecords(p){
 const times=coursesFor(p).flatMap((c,i)=>modes.flatMap(t=>[
    trackKey(p,i,t.id),...(racingBike(t.id)?['duel','expert'].map(d=>trackKey(p,i,t.id,d)):[])
 ]))
 for(const [i] of p.races.entries())for(const t of modes.slice(1))times.push(p.id+':race:'+i+':'+t.id)
 const scores=[[groveKey(p.id),groveMax],[driftKey(p.id),driftCap],[snowKey(p.id),snowLimit],[p.id+':badminton',5],[p.id+':rally',10000],[p.id+':shuttleWins',1000000]]
 for(const m of freeModes)scores.push([freeRecord(p.id,m.kind),m.time*100])
 for(const m of challenges)scores.push([actionKey(p.id,m.kind,'stars'),3],[actionKey(p.id,m.kind,'best'),1000000])
 for(let i=0;i<5;i++)scores.push([shardKey(p.id,i),1])
 if(p.sports.some(s=>!s.noBall&&(s.kind==='football'||s.kind==='track')))scores.push([p.id+':shootout',5])
 return {times,scores}
}

// Lane position and stamina are integrated in seconds. Steering is relative
// to the track so one thumb can negotiate a bend and the other can boost.
export class RaceSim{
 constructor(course,mode,difficulty='classic'){
   this.course=course
   this.mode=modes.find(m=>m.id===mode)||modes[0]
   const car=mode==='car'
   this.edge=Math.max(.16,course.width/2-(car?.965:mode==='foot'?.29:.4))
   this.steeringRange=Math.min(this.edge,car?3:2.75)
   this.elapsed=-3;this.metres=0;this.speed=0;this.side=0;this.lateral=0
   this.boosting=false;this.energy=1;this.cool=0;this.hits=0;this.finished=false
   this.flash=-20
   this.split=0;this.chime=0
   const slots=clamp(Math.floor(course.length/44),1,10)
   this.pads=Array.from({length:slots},(_,i)=>({
       metres:course.length*(i+.65)/(slots+.45),
       side:this.edge<.65?0:[-.69,.65,.06,.72,-.58][i%5]*this.steeringRange,
       width:Math.min(this.edge*.72+.23,car?1.24:.82),hit:null
   }))
   const {speed,accel}=this.mode
   const target=car?speed*.95:speed*1.107
   const t=course.length/target+.5*target/(accel*1.12)
   this.limit=t
   this.rivals=[{m:0,speed:0,finish:0,pace:1.035},{m:0,speed:0,finish:0,pace:.956}]
   this.difficulty=difficultyOf(mode,difficulty)
   this.accumulator=0
   if(this.difficulty!=='classic')startBattle(this)
 }
 get rank(){return 1+this.rivals.filter(a=>a.finish&&(!this.finished||a.finish<this.elapsed)||a.m>this.metres+.02).length}
 kick(side){return requestKick(this,side)}
 advance(dt,input={}){
   if(this.finished||dt<=0)return
   if(!this.battle&&!this.clipCar)return this.step(dt,input)
   this.accumulator+=dt
   while(this.accumulator>=1/120-1e-10&&!this.finished){
      this.accumulator-=1/120;this.step(1/120,input)
   }
 }
 step(dt,{x=0,forward=0,fast=false,brake=false}){
   if(this.finished||dt<=0)return
   const old=this.elapsed
   this.elapsed+=dt
   if(Math.abs(this.elapsed)<1e-10)this.elapsed=0
   if(old<0&&Math.floor(old)!==Math.floor(this.elapsed))this.chime++
   if(this.elapsed<=0)return
   if(old<0)dt=this.elapsed
   const {length}=this.course,{speed,accel,boost}=this.mode
   if(this.battle?.riders[0].stun){fast=false;x*=.33;forward=0}
   const axis=clamp(x,-1,1)
   const active=forward>0||fast
   const stopping=brake||forward<-.1
   this.cool=Math.max(0,this.cool-dt)
   this.boosting=!!(fast&&!stopping&&this.energy>0&&!this.cool)
   const capacity=clamp(this.limit*.32,1.25,6.6)
   this.energy=clamp(this.energy+dt*(this.boosting?-1/capacity:.22/capacity),0,1)
   if(!this.energy)this.cool=1.35
   const max=stopping||!active?0:speed*(this.boosting?boost:1)
   const ice=this.mode.id==='foot'?0:clamp(this.snow||0,0,1)
   const rate=(stopping?Math.max(11,accel*2.4):active?accel*(this.boosting?1.23:1):this.mode.id==='foot'?11:3.7)*(1-ice*(stopping?.34:active?.08:.31))
   const top=this.mode.id==='car'?CAR_LIMIT:Infinity
   const prev=this.speed=Math.min(top,this.speed)
   this.speed+=clamp(max-this.speed,-dt*rate,dt*rate)
   const before=this.metres
   this.metres+=(prev+this.speed)*dt*.5
   const steer=axis*Math.min(this.speed*.55,2.62+speed*.1)
   this.lateral+=(steer-this.lateral)*(1-Math.exp(-(11-ice*7.6)*dt))
   this.side=clamp(this.side+this.lateral*dt,-this.edge,this.edge)
   if(this.clipCar)this.clipCar(this,before)
   this.split=0
   for(const p of this.pads){
      if(p.hit===null&&this.metres>=p.metres){
         p.hit=Math.abs(p.side-this.side)<=p.width
         if(p.hit){
            this.energy=Math.min(1,this.energy+.24)
            this.speed=Math.min(top,speed*boost*1.14,this.speed+speed*.18)
            this.hits++;this.cool=0;this.flash=this.elapsed
         }
      }
      if(p.hit!==null)this.split++
   }
   if(this.battle&&!this.paired)battleStep(this,dt)
   else if(!this.paired)for(const [i,r] of this.rivals.entries()){
      if(r.finish)continue
      const u=r.m/length
      const target=Math.min(top,speed*(r.pace+.072*Math.sin(u*12+i*4)+.07*(u>.78)))
      r.speed+=clamp(target-r.speed,-dt*accel,dt*accel*(1.04+i*.06)*(1-.08*ice))
      r.m+=r.speed*dt
      if(r.m>=length){r.finish=this.elapsed-(r.m-length)/r.speed;r.m=length}
   }
   if(this.metres>=length){
      this.elapsed-=dt*(this.metres-length)/(this.metres-before)
      this.metres=length;this.finished=true
   }
 }
}
