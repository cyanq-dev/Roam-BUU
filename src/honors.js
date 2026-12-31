import {driftAngle} from './winter-road.js'
import {honors,honorById,gradeOf,repeatStars,repeating,localDay,todayGoals} from './honor-list.js'

// Only known numeric counters cross the passport boundary. Totals that can
// be reconstructed from actual stamps and records have no import override.
const computed=new Set(['sites','stamps','jobs','stars','shards'])
const distance=new Set(['walk','ride','drive','drift'])
const duels=new Set(['spar','chase','hide','flag','derby'])
const limit=999999999999
const positive=n=>Number.isSafeInteger(n)&&n>0&&n<=limit?n:0
const count=(v,max)=>positive(v)<=max?positive(v):0
function readTotals(incoming){
 const totals={}
 if(incoming?.v===1)for(const {id} of honors){
    const n=positive(incoming.counts?.[id])
    if(n&&!computed.has(id))totals[id]=n
 }
 return totals
}
function tasksFor(incoming,day,goals){
 const steps=incoming?.v===1&&incoming.today?.day===day?incoming.today.steps:null
 return goals.map((m,i)=>count(Array.isArray(steps)?steps[i]:0,m.limit))
}
// Rebuild exact collection totals. Best scores from older releases
// establish a lower bound on lifetime events, never invented wins.
function legacy(d,known){
 const r=d.records
 const v={sites:d.visited.length,jobs:0,stamps:0,stars:0,shards:0,race:0,goals:0,robot:0,badminton:0,baskets:0}
 if(!Object.keys(r).length&&!Object.keys(d.jobs).length&&!Object.keys(d.stamps).length)return v
 for(const c of known()){
    v.jobs+=c.jobs.filter(id=>Number.isSafeInteger(d.jobs[id])&&d.jobs[id]>0&&d.jobs[id]<=8640000000000000).length
    v.stamps+=c.stamps.filter(id=>Number.isSafeInteger(d.stamps[id])&&d.stamps[id]>0&&d.stamps[id]<=8640000000000000).length
    for(const id of [...c.races,...c.competitions.times])if(Number.isFinite(r[id])&&r[id]>0&&r[id]<86400)v.race++
    for(let i=0;i<5;i++)if(r[c.id+':roam:shard:'+i]===1)v.shards++
    for(const k of ['flag','spar','air','lights'])v.stars+=count(r[c.id+':action:'+k+':stars'],3)
    if(c.goals)v.goals+=positive(r[c.goals])
    v.baskets+=count(r[c.hoops],5)
    v.badminton+=count(r[c.id+':shuttleWins'],1000000)
 }
 v.goals=Math.min(limit,v.goals)
 for(const [k,n] of Object.entries(r)){
    const match=/^gtbl:robots:[35]:(?:K1|T2):(?:K1|T2):(90|180|300)$/.exec(k)
    if(match)v.robot+=count(n,+match[1])
 }
 return v
}

export class Honors{
 constructor(book,known,saved,day=localDay()){
    this.book=book;this.known=known
    this.values=legacy(book.data,known)
    this.counts=readTotals(saved)
    for(const [id,n] of Object.entries(this.counts))this.values[id]=Math.max(n,this.values[id]||0)
    this.fractions={}
    this.goals=todayGoals(day)
    this.today={day,steps:tasksFor(saved,day,this.goals)}
    this.recent=Array.isArray(saved?.recent)?[...new Set(saved.recent.slice(0,honors.length).filter(id=>this.rank(id)))]:[]
    this.worn=this.rank(saved?.worn)?saved.worn:''
    this.pin=honorById.has(saved?.pin)||saved?.pin==='today'?saved.pin:''
    this.notices=[]
    this.dirty=false
    this.version=1
    this.nextTick=0
 }
 value(id){return honorById.has(id)?this.values[id]||0:0}
 rank(id){const m=honorById.get(id);return m?gradeOf(m,this.value(id)):0}
 get medals(){return honors.reduce((n,m)=>n+this.rank(m.id),0)}
 get progress(){return this.goals.reduce((n,t,i)=>n+(this.today.steps[i]>=t.limit?1:0),0)}
 get complete(){return this.progress===this.goals.length}
 get next(){return this.goals.findIndex((t,i)=>this.today.steps[i]<t.limit)}
 refreshDay(day=localDay()){
    if(day===this.today.day)return
    this.today={day,steps:[0,0,0]}
    this.goals=todayGoals(day)
    this.dirty=true;this.version++
 }
 select(key,id){
    if(key==='worn'&&(!id||this.rank(id)))this.worn=id
    else if(key==='pin'&&(!id||honorById.has(id)||id==='today'))this.pin=id
    else return false
    this.version++
    this.book.save()
    return true
 }
 state(personal=false){
    const out={v:1,counts:{...this.counts},today:{day:this.today.day,steps:[...this.today.steps]}}
    if(personal)Object.assign(out,{worn:this.worn,pin:this.pin,recent:this.recent.slice()})
    return out
 }
 // Never add backup totals to each other. Re-importing the same progress is
 // idempotent, including a daily set already finished on another device.
 merge(incoming){
    this.refreshDay()
    this.reconcile(false)
    if(incoming?.v!==1)return 0
    let changed=0
    for(const [id,n] of Object.entries(readTotals(incoming))){
       if(n<=this.value(id))continue
       this.counts[id]=this.values[id]=n;changed++
    }
    const steps=tasksFor(incoming,this.today.day,this.goals)
    const bothPartial=!this.complete&&steps.some((n,i)=>n<this.goals[i].limit)
    steps.forEach((n,i)=>{
       if(n>this.today.steps[i]){this.today.steps[i]=n;changed++}
    })
    if(this.complete&&bothPartial)this.counts.days=this.values.days=Math.min(limit,this.value('days')+1)
    if(changed)this.version++
    return changed
 }
 reconcile(announce=true){
    const old=legacy(this.book.data,this.known)
    for(const [id,n] of Object.entries(old)){
       const prev=this.value(id)
       if(n<=prev)continue
       this.values[id]=n;this.version++
       if(announce&&!(id==='sites'&&n===1))this.show(id,prev)
    }
 }
 // One badge notification per series, even when a burst crosses two tiers.
 show(id,previous){
    const m=honorById.get(id),value=this.value(id),rank=gradeOf(m,value)
    const upgraded=rank>gradeOf(m,previous)||repeatStars(m,value)>repeatStars(m,previous)
    if(upgraded)this.recent=[id,...this.recent.filter(k=>k!==id)].slice(0,honors.length)
    if(!upgraded&&!repeating(m))return false
    const current=this.notices.find(q=>q.id===id)
    if(current){current.value=value;current.upgraded||=upgraded}
    else this.notices.push({id,value,upgraded})
    return upgraded
 }
 advance(id,n){
    if(!honorById.has(id)||computed.has(id)||!positive(n))return false
    const old=this.value(id),value=Math.min(limit,old+n)
    if(value<=old)return false
    this.values[id]=this.counts[id]=value
    this.version++;this.dirty=true
    return this.show(id,old)
 }
 daily(id,n,finish){
    const i=this.goals.findIndex(t=>t.id===id&&t.finish===finish)
    if(i<0||!positive(n))return false
    const t=this.goals[i],s=this.today.steps
    if(s[i]>=t.limit)return false
    s[i]=Math.min(t.limit,s[i]+n)
    this.version++;this.dirty=true
    if(s[i]!==t.limit)return false
    if(this.complete){
       this.advance('days',1)
       this.notices.push({id:'today',done:true,day:this.today.day})
    }else this.notices.push({id:'today',i,day:this.today.day})
    return true
 }
 // Discrete events are saved immediately. Continuous movement is accumulated
 // in memory and checkpointed on pauses, page hides and every few seconds.
 add(id,n=1){
    if(!honorById.has(id)||computed.has(id)||!positive(n))return
    this.refreshDay()
    this.advance(id,n)
    this.daily(id,n,false)
    this.book.save()
 }
 metres(id,d){
    if(!distance.has(id)||!Number.isFinite(d)||d<=0||d>2)return
    const total=(this.fractions[id]||0)+d
    const whole=Math.floor(total+1e-9)
    this.fractions[id]=Math.max(0,total-whole)
    if(!whole)return
    this.refreshDay()
    const award=this.advance(id,whole)
    if(this.daily(id,whole,false)||award)this.book.save()
 }
 drive(v,old,dt){
    if(!v||dt<=0||v.drift)return
    const d=Math.hypot(v.x-old.x,v.z-old.z)
    if(d<=0||d>dt*(v.type==='car'?34:16)+.018)return
    this.metres(v.type==='car'?'drive':'ride',d)
    if(v.type==='car'&&!v.contact&&(v.speed??d/dt)>5&&Math.abs(v.slip||0)>driftAngle)this.metres('drift',d)
 }
 tick(now){
    if(now<this.nextTick)return
    this.nextTick=now+4000
    this.refreshDay()
    if(this.dirty)this.book.save()
 }
 round(kind,{duo=false,win=false,points=0,bike=false,finished=true}={}){
    this.refreshDay()
    if(duo)this.advance('duo',1)
    if(finished){
       if(kind==='route'||kind==='track'){
          this.advance('race',1);this.daily('race',1,true)
          if(bike&&win)this.advance('bikeWin',1)
       }
       if(duels.has(kind)){
          if(win)this.advance(kind,1)
          this.daily(kind,1,true)
       }
       if(kind==='badminton'&&win)this.advance('badminton',1)
       const event={hoops:'baskets',robot:'robot',air:'air',lights:'lights',football:'goals'}[kind]
       if(event&&positive(points)){
          const total=count(points,{hoops:5,robot:300,air:10,lights:12,football:3}[kind])
          this.advance(event,total);this.daily(event,total,false)
       }
    }
    if(this.dirty)this.book.save()
 }
 solo(s){
    switch(s.kind){
       case 'track':return this.round(s.kind,{win:s.sim.rank===1,bike:!!s.sim.battle})
       case 'badminton':return this.round(s.kind,{win:s.match.you>s.match.them})
       case 'spar':return this.round(s.kind,{win:s.match.players[0].points>s.match.players[1].points})
       case 'derby':return this.round(s.kind,{win:s.rank===1})
       case 'chase':case 'hide':return this.round(s.kind,{win:s.scores[0]>s.scores[1]})
       case 'flag':return this.round(s.kind,{win:s.scores[0]>Math.max(...s.scores.slice(1))})
       case 'air':return this.round(s.kind,{points:s.air.passed})
       case 'lights':return this.round(s.kind,{points:s.count})
    }
 }
 paired(m,scores,winner){
    const {kind,mode,difficulty}=m.data
    const own=scores[m.slot],s=m.scene
    this.round(kind,{duo:true,win:winner===m.slot,finished:!m.timed||own<99999,
       bike:kind==='track'&&['bicycle','scooter'].includes(mode)&&difficulty!=='classic',
       points:kind==='air'?s.air.passed:kind==='lights'?s.count:own})
 }
}
