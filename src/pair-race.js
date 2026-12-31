import {CAR_LIMIT,footprintOverlap} from './car-body.js'
import {raceBody,meetTrackCars,raceYaw,singleLane} from './car-race.js'
import {RaceSim} from './sports-plan.js'
import {clamp} from './math.js'
import {kickTime} from './riding.js'
import {PairControls,nums,fixed} from './pair-controls.js'

// The host simulates BOTH vehicles with the original acceleration, boost,
// pad and braking curves. No message can directly award a hit or move the rival.
const human=s=>s.battle?.riders[0]
const result=s=>s.finished?Math.round(s.elapsed*100)/100:99999
const paintHit=(s,type,text,until=.88)=>{
 const b=s.battle
 b.signal=type;b.serial++;b.notice=text;b.noticeUntil=s.elapsed+until
}
const timeFields=['elapsed','metres','speed','side','lateral','energy','cool','hits','flash','split','chime']
const riderFields=['shove','grace','cool','stun','lean','hits','taken','counters','attacks']
function packCar(s){
 const h=human(s),b=s.battle
 return [...timeFields.map(k=>fixed(s[k])),+s.finished,+s.boosting,
    s.pads.reduce((n,p,i)=>p.hit?n|(1<<i):n,0),
    ...(h?[...riderFields.map(k=>fixed(h[k])),h.kick?.side||0,fixed(h.kick?.t||0),+(!!h.kick?.landed),+b.drafting,fixed(b.draftTime)]:[])]
}
function updateCar(s,a){
 const h=human(s),b=s.battle,old=h?[h.hits,h.taken,h.counters]:null
 for(const [i,k] of timeFields.entries())s[k]=a[i]
 s.elapsed=clamp(s.elapsed,-3,3600)
 s.metres=clamp(s.metres,0,s.course.length)
 s.side=clamp(s.side,-s.edge,s.edge)
 s.speed=clamp(s.speed,0,s.mode.id==='car'?CAR_LIMIT:50);s.lateral=clamp(s.lateral,-12,12)
 s.energy=clamp(s.energy,0,1)
 s.finished=!!a[11];s.boosting=!!a[12]
 s.pads.forEach((p,i)=>p.hit=p.metres>s.metres?null:!!(a[13]&(1<<i)))
 if(!h)return
 for(const [i,k] of riderFields.entries())h[k]=a[14+i]
 h.kick=Math.abs(a[23])===1?{side:a[23],t:clamp(a[24],0,kickTime),landed:!!a[25]}:null
 b.drafting=!!a[26];b.draftTime=a[27]
 if(h.taken>old[1])paintHit(s,'hit','侧面受击 · 稳住车头')
 if(h.hits>old[0])paintHit(s,h.counters>old[2]?'counter':'land',h.counters>old[2]?'反击成功 · 回能 26%':'侧踹命中 · 回能 14%')
}
function linkTo(s,q){
 const r=s.rivals[0]
 Object.assign(r,{m:q.metres,side:q.side,speed:q.speed,lateral:q.lateral,finish:q.finished?q.elapsed:0})
 if(!s.battle)return
 const h=human(s),b=s.battle,k=human(q).kick
 Object.assign(h,{m:s.metres,side:s.side,speed:s.speed,finish:s.finished?s.elapsed:0})
 b.alert=k&&!k.landed&&k.t<.39&&k.side===Math.sign(s.side-q.side)&&Math.abs(s.metres-q.metres)<1.4&&Math.abs(q.side-s.side)<1.72?
    {side:-k.side,left:.39-k.t,ratio:1-k.t/.39,id:1}:null
}
function prepare(s,q,dt){
 const h=human(s)
 if(!h||s.finished||s.elapsed<0)return
 for(const key of ['cool','grace','stun'])h[key]=Math.max(0,h[key]-dt)
 h.shove*=Math.exp(-dt*4.82);h.lean*=Math.exp(-dt*4.29)
 s.side=clamp(s.side+h.shove*dt,-s.edge,s.edge)
 if(h.kick&&(h.kick.t+=dt)>=kickTime)h.kick=null
 const b=s.battle
 b.drafting=!h.stun&&s.speed>1&&!q.finished&&q.metres-s.metres>1.65&&q.metres-s.metres<7.5&&Math.abs(s.side-q.side)<.7
 if(b.drafting){b.draftTime+=dt;s.energy=Math.min(1,s.energy+.113*dt)}
}
function strike(s,q){
 const a=human(s),b=human(q),k=a.kick
 if(!k||k.landed||k.t<.203||k.t>.393||b.grace)return
 const gap=q.side-s.side
 if(Math.abs(s.metres-q.metres)>.91||gap*k.side<=.46||gap*k.side>1.33)return
 if(s.clearShot&&!s.clearShot({m:s.metres,side:s.side},{m:q.metres,side:q.side}))return
 const counter=!!(b.kick&&!b.kick.landed&&b.kick.side===-k.side)
 k.landed=true;a.hits++;b.taken++
 b.grace=s.battle.hard?1.25:1.62;b.stun=.31
 b.shove=k.side*3.26;b.lean=k.side;b.kick=null;b.cool=.58
 q.speed*=counter?.49:.62
 if(counter)a.counters++
 s.energy=Math.min(1,s.energy+(counter?.26:.14));s.cool=0
 paintHit(q,'hit',(k.side>0?'左':'右')+'侧受击 · 稳住车头')
 paintHit(s,counter?'counter':'land',counter?'反击成功 · 回能 26%':'侧踹命中 · 回能 14%')
}
export function bicycleContact(a,b,dt){
 prepare(a,b,dt);prepare(b,a,dt)
 if(a.finished||b.finished||a.elapsed<0)return
 const longitudinal=Math.abs(a.metres-b.metres)
 if(longitudinal<1.62){
    const need=.815*Math.sqrt(Math.max(0,1-(longitudinal/1.62)**2))
    const overlap=need-Math.abs(a.side-b.side)
    if(overlap>0){
       const direction=Math.sign(b.side-a.side)||1
       const push=clamp(overlap/2,0,a.edge+direction*a.side)
       const other=clamp(overlap-push,0,b.edge-direction*b.side)
       a.side-=direction*Math.min(overlap-other,a.edge+direction*a.side)
       b.side+=direction*other
    }
 }
 for(const s of [a,b])if(s.trimSide)s.side=s.trimSide(s.metres,s.side)
 const x=human(a),y=human(b)
 if(x.kick&&y.kick&&Math.abs(x.kick.t-y.kick.t)<.042&&x.kick.t>=.203&&y.kick.t>=.203&&
   !x.kick.landed&&!y.kick.landed&&longitudinal<.91&&Math.abs(a.side-b.side)<1.33&&
   x.kick.side===Math.sign(b.side-a.side)&&y.kick.side===-x.kick.side){
   for(const s of [a,b]){
      const h=human(s)
      h.kick.landed=true;h.grace=.6;h.shove=-h.kick.side*1.4
      paintHit(s,'counter','同时出腿 · 双方挡住！')
   }
 }else if((x.kick?.t||0)>=(y.kick?.t||0)){strike(a,b);strike(b,a)}
 else{strike(b,a);strike(a,b)}
}
export class PairRace extends PairControls{
 constructor(m){
    super(m)
    const s=this.scene.sim,q=new RaceSim(s.course,s.mode.id,s.difficulty)
    q.trimSide=s.trimSide;q.clearShot=s.clearShot;q.clipCar=s.clipCar
    this.players=this.host?[s,q]:[q,s]
    this.time=0;this.acc=0
    this.first=null
    for(const [i,r] of this.players.entries()){
       r.paired=true
       r.side=(i?1:-1)*Math.min(r.edge*.91,r.mode.id==='car'?1.22:r.mode.id==='foot'?.48:.551)
       r.clipCar?.(r)
       if(r.battle)r.battle.riders.length=2
       r.rivals.length=1
    }
    linkTo(s,q);linkTo(q,s)
    this.scene.duel=this
    this.scene.update(0,{})
 }
 remotePosition(d){
    const r=this.players[1-this.slot],p=r.course.at(r.metres,r.side)
    p.yaw+=raceYaw(r)
    const own=this.scene.sim,car=r.mode.id==='car'
    const hideCar=car&&(singleLane(r.course)||r.finished||own.finished||Math.abs(r.metres-own.metres)>6)&&
       !!footprintOverlap(raceBody(p),raceBody(this.g.player.ride))
    return {...d,...p,hideCar,speed:r.finished?0:r.speed,type:car?'car':d.type}
 }
 status(){
    const q=this.players[1-this.slot],s=this.scene.sim
    if(q.finished)return q.elapsed.toFixed(2)+' 秒'
    if(s.finished)return '剩 '+Math.ceil(q.course.length-q.metres)+' m'
    return (s.mode.id==='car'&&singleLane(s.course)?'单车道计时 · ':'')+Math.round(100*q.metres/q.course.length)+'%'
 }
 press(i,key){
    if(key==='KeyQ'||key==='KeyE')this.players[i].kick(key==='KeyQ'?-1:1)
 }
 advance(dt,input){
    const controls=this.read(input),[a,b]=this.players,h=1/120
    a.snow=b.snow=this.g.climate?.snow||0
    this.acc+=dt
    while(this.acc>=h-1e-10){
       this.acc-=h
       this.time+=h
       a.step(h,controls[0]);b.step(h,controls[1])
       if(a.battle)bicycleContact(a,b,h)
       else if(a.mode.id==='car')meetTrackCars(a,b)
       if(a.finished||b.finished)this.first??=this.time
    }
    linkTo(a,b);linkTo(b,a)
    if(this.first!==null&&((a.finished&&b.finished&&this.time>Math.max(a.elapsed,b.elapsed)+3.67)||this.time>this.first+18)){
       this.scene.done=true
    }
 }
 pack(){return this.players.map(packCar)}
 unpack(data){
    const n=this.scene.sim.battle?28:14
    if(!Array.isArray(data)||data.length!==2||!data.every(v=>nums(v,n,12000)))return false
    for(const [i,r] of this.players.entries()){updateCar(r,data[i]);r.clipCar?.(r)}
    return true
 }
 complete(){
    if(this.host)this.m.finish(this.players.map(result))
 }
}
