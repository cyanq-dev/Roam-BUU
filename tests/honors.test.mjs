import {test} from 'node:test'
import assert from 'node:assert/strict'
import {honors,honorById,gradeOf,grades,categories,totalMedals,repeatStars,titleOf,targetOf,localDay,todayGoals} from '../src/honor-list.js'
import {medal,insignia} from '../src/honor-art.js'
import {Notebook,STORAGE_KEY} from '../src/progress.js'
import {Collision} from '../src/physics.js'
import {strike,advanceImpact,meleeImpact} from '../src/impact.js'
import {Football} from '../src/football.js'
import {SharedPitches} from '../src/pair-pitch.js'
import {Passenger} from '../src/passenger.js'

function fresh(data){
 const files=new Map()
 if(data)files.set(STORAGE_KEY,JSON.stringify(data))
 globalThis.localStorage={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}
 return new Notebook()
}
const saved=()=>JSON.parse(localStorage.getItem(STORAGE_KEY))
test('All honours have distinct ids, reachable five-tier awards and valid enamel artwork',()=>{
 assert.equal(honorById.size,honors.length)
 assert.equal(honors.length,33)
 assert.equal(totalMedals,165)
 assert.equal(grades.length,6)
 for(const [i] of categories.entries())assert.equal(honors.filter(m=>m.group===i).length,[7,7,6,6,7][i])
 for(const m of honors){
    assert.ok(m.tip&&m.link&&m.goal)
    assert.equal(m.levels.length,5)
    for(const [i,n] of m.levels.entries()){
       assert.ok(Number.isInteger(n)&&n>0)
       assert.equal(gradeOf(m,n-1),i)
       assert.equal(gradeOf(m,n),i+1)
       assert.equal(targetOf(m,n-1),n)
       assert.doesNotMatch(medal(m.icon,i+1),/undefined|NaN/)
    }
 }
})
function bump(a,speed=12,dt=1/60,cap=Infinity,two=false,type='car'){
 const space=new Collision({index:0,bounds:{x:0,z:0,w:105,d:105},spawn:{x:0,z:0}},[])
 if(Number.isFinite(cap))space.ceiling=()=>cap
 const v={x:0,z:0,yaw:0,type,speed,steer:0}
 const people=(two?[-.36,.36]:[0]).map(x=>({x,z:-(type==='car'?2.351:1.176)*Math.sign(speed),yaw:Math.PI,phase:0,energy:1}))
 const before={...v,z:speed*dt},base=a.value('launch')
 const first=strike(people,before,v,dt,space)
 assert.ok(first>0)
 assert.equal(strike(people,before,v,dt,space),0)
 assert.equal(a.value('launch'),base)
 for(const person of people){
    for(let i=0;i<5/dt&&person.impact;i++)advanceImpact(person,space,dt,a)
    assert.equal(person.impact,null)
    assert.ok(person.grace>0)
 }
 return a.value('launch')-base
}
test('Count a genuine initial rise once per pedestrian. No credit for touching, blocked rises, melee or bounces',()=>{
 const a=fresh().honors
 for(const dt of [1/120,1/60,1/40]){
    assert.equal(bump(a,1.5,dt),0)
    assert.equal(bump(a,15,dt,1.77),0)
    assert.equal(bump(a,-8,dt),1)
    assert.equal(bump(a,13,dt,Infinity,true),2)
    for(const type of ['bicycle','scooter'])assert.equal(bump(a,5,dt,Infinity,false,type),1)
 }
 const person={x:0,z:0,yaw:Math.PI,phase:0,energy:1}
 const space=new Collision({bounds:{x:0,z:0,w:105,d:105}},[])
 meleeImpact(person,{id:'kick',force:5,launch:4},0,0,1)
 for(let i=0;i<300&&person.impact;i++)advanceImpact(person,space,1/60,a)
 assert.equal(a.value('launch'),15)
 assert.equal(a.notices.filter(q=>q.id==='launch').length,1)
 assert.equal(new Notebook().honors.value('launch'),15)
})
test('Lifetime launches keep climbing beyond five medals, update an equipped title and retain later stars',()=>{
 const a=fresh().honors,m=honorById.get('launch')
 assert.equal(a.select('worn','launch'),false)
 assert.ok(a.select('pin','launch'))
 const titles=new Set()
 for(const [i,k] of [1,5,20,50,100].entries()){
    a.add('launch',k-a.value('launch'))
    if(!i)assert.ok(a.select('worn','launch'))
    assert.equal(a.rank('launch'),i+1)
    titles.add(insignia(a).title)
    assert.equal(insignia(a).title,titleOf(m,i+1))
 }
 assert.equal(titles.size,5)
 assert.equal(repeatStars(m,100),1)
 for(const n of [101,199,200,313,7227]){
    a.add('launch',n-a.value('launch'))
    assert.equal(a.medals,5)
    assert.equal(repeatStars(m,n),Math.floor(n/100))
    assert.equal(targetOf(m,n),100*(1+Math.floor(n/100)))
 }
 const restored=new Notebook().honors
 assert.equal(restored.pin,'launch')
 assert.equal(restored.worn,'launch')
 assert.equal(restored.value('launch'),7227)
 assert.equal(restored.notices.length,0)
 assert.deepEqual(restored.recent,['launch'])
})
test('Measured movement accumulates sub-metre steps, rejects warps and excludes unsteered collision slides',()=>{
 const a=fresh().honors
 for(let i=0;i<300;i++)a.metres('walk',.035)
 for(const d of [0,-2,NaN,Infinity,200])a.metres('walk',d)
 assert.equal(a.value('walk'),10)
 const v={x:.34,z:0,type:'car',slip:.3},old={x:0,z:0}
 for(let i=0;i<100;i++)a.drive(v,old,.02)
 for(let i=0;i<100;i++)a.drive({...v,type:'bicycle',x:.12},old,.02)
 for(let i=0;i<100;i++)a.drive({...v,contact:{}},old,.02)
 for(let i=0;i<100;i++)a.drive({...v,drift:{}},old,.02)
 a.drive({...v,x:101},old,.02)
 assert.equal(a.value('drive'),68)
 assert.equal(a.value('drift'),34)
 assert.equal(a.value('ride'),12)
 a.tick(0)
 assert.equal(saved().honors.counts.walk,10)
 a.metres('walk',1)
 a.tick(100)
 assert.equal(saved().honors.counts.walk,10)
 a.tick(4000)
 assert.equal(saved().honors.counts.walk,11)
})
test('Previous real records become floors, not a stream of new wins. Different route vehicles share one passport entry',()=>{
 const p=fresh().passport()
 const old={v:1,visited:[0,0,7,89],records:{'bsh:hoops':3,'bsh:goals':9,'bsh:shuttleWins':4,
    'gtbl:robots:5:K1:T2:180':3,'by:roam:shard:1':1,'by:action:flag:stars':3,'by:roam:shard:9':1,'bsh:action:air:stars':8,
    [p[0].races[0]+':bicycle']:52,[p[0].races[0]+':car']:22},jobs:{[p[0].jobs[0]]:100},stamps:{[p[0].stamps[0]]:1827}}
 const book=fresh(old),a=book.honors
 for(const [k,v] of Object.entries({sites:2,stamps:1,jobs:1,baskets:3,goals:9,badminton:4,robot:3,shards:1,stars:3,race:2,launch:0}))assert.equal(a.value(k),v,k)
 assert.equal(book.passport()[0].runs,1)
 assert.equal(a.notices.length,0)
 a.round('hoops',{points:4})
 book.data.records['bsh:hoops']=4;book.save()
 assert.equal(a.value('baskets'),7)
 const file=book.backup()
 assert.equal(book.merge(file),0)
 const next=new Notebook().honors
 assert.equal(next.value('baskets'),7)
 assert.equal(next.value('sites'),2)
})
test('All eight campus collections and best challenge stars can earn every exploration tier',()=>{
 const b=fresh(),a=b.honors
 for(const c of b.passport()){
    b.visit(c.index)
    for(const id of c.jobs)b.data.jobs[id]=Date.now()
    for(const id of c.stamps)b.data.stamps[id]=Date.now()
    for(let k=0;k<5;k++)b.data.records[c.id+':roam:shard:'+k]=1
    for(const kind of ['spar','flag','air','lights'])b.data.records[c.id+':action:'+kind+':stars']=3
 }
 b.save()
 for(const [id,total] of Object.entries({sites:8,stamps:57,jobs:10,shards:40,stars:96})){
    assert.equal(a.value(id),total,id)
    assert.equal(a.rank(id),5)
 }
 const copy=fresh()
 copy.merge(b.backup())
 assert.equal(copy.honors.medals,25)
 assert.equal(copy.merge(b.backup()),0)
})

test('A daily set uses local midnight, not UTC, rotates all activities and rolls over without losing cumulative progress',()=>{
 const a=fresh().honors,now=localDay(),seen=new Set()
 assert.equal(localDay(new Date(2026,11,31,23,59,59))+1,localDay(new Date(2027,0,1)))
 for(let k=0;k<60;k++){
    const day=now+k
    a.refreshDay(day)
    assert.deepEqual(a.goals,todayGoals(day))
    assert.equal(a.next,0)
    assert.equal(a.progress,0)
    for(const q of a.goals){
       seen.add(q.id)
       a.daily(q.id,q.limit,!q.finish)
       assert.equal(a.complete,false)
       a.daily(q.id,q.limit,q.finish)
       a.daily(q.id,q.limit,q.finish)
    }
    assert.equal(a.complete,true)
    assert.equal(a.next,-1)
    assert.equal(a.value('days'),k+1)
 }
 assert.equal(seen.size,12)
 a.refreshDay(now+60)
 assert.deepEqual(a.today.steps,[0,0,0])
 assert.equal(a.value('days'),60)
})
test('A same-day merge unites partial progress exactly once. Old or unrecognised backup data is ignored',()=>{
 const b=fresh(),a=b.honors
 const other=JSON.parse(b.backup()),s=other.honors,goals=a.goals
 a.daily(goals[0].id,goals[0].limit,false)
 s.today.steps=[0,goals[1].limit,goals[2].limit]
 s.counts={launch:8,walk:1.3,drive:-1,repair:'45',strikes:1e20,worn:77,sites:8,unknown:78,stars:96}
 s.worn='launch';s.pin='walk';s.recent=['launch']
 assert.ok(b.merge(JSON.stringify(other))>0)
 assert.ok(a.complete)
 assert.equal(a.value('days'),1)
 assert.equal(b.merge(JSON.stringify(other)),0)
 assert.equal(a.value('days'),1)
 assert.equal(a.value('launch'),8)
 assert.equal(a.worn,'')
 assert.equal(a.pin,'')
 for(const id of ['walk','drive','repair','strikes','unknown','sites','stars'])assert.equal(a.value(id),0)
 a.add('launch',1)
 a.select('worn','launch')
 a.select('pin','today')
 b.data.wish={text:'LOCAL_ONLY',color:0};b.data.positions={bsh:{x:20,z:12}}
 b.data.avatar='LOCAL_ONLY'
 assert.equal(a.value('launch'),9)
 const packet=JSON.parse(b.backup())
 assert.deepEqual(Object.keys(packet.honors).sort(),['counts','today','v'])
 assert.doesNotMatch(b.backup(),/LOCAL_ONLY|positions|wish|avatar|worn|recent|settings|room|photoData|unknown/)
 assert.equal(saved().honors.worn,'launch')
 const restored=fresh()
 assert.ok(restored.merge(JSON.stringify(packet)))
 assert.equal(restored.honors.value('days'),1)
 assert.equal(restored.honors.progress,3)
 assert.equal(restored.merge(JSON.stringify(packet)),0)
 const later=fresh()
 packet.honors.today.day--
 later.merge(JSON.stringify(packet))
 assert.equal(later.honors.value('days'),1)
 assert.equal(later.honors.progress,0)
})
test('The same series of actual finishes awards wins, individual points and completions separately',()=>{
 const a=fresh().honors
 a.solo({kind:'track',sim:{rank:1,battle:{}}})
 a.solo({kind:'track',sim:{rank:2,battle:{}}})
 a.solo({kind:'track',sim:{rank:1,battle:null}})
 a.solo({kind:'spar',match:{players:[{points:1},{points:0}]}})
 a.solo({kind:'spar',match:{players:[{points:2},{points:2}]}})
 a.solo({kind:'badminton',match:{you:5,them:4}})
 a.solo({kind:'chase',scores:[6,8]})
 a.solo({kind:'hide',scores:[11,7]})
 a.solo({kind:'flag',scores:[7,7,5]})
 a.solo({kind:'derby',rank:1})
 a.solo({kind:'air',air:{passed:6}})
 a.solo({kind:'lights',count:4})
 const paired=(kind,scores,winner,options={},slot=1)=>a.paired({slot,data:{kind,...options},scene:{air:{passed:4},count:8},timed:kind==='track'||kind==='route'},scores,winner)
 paired('track',[22,20],1,{mode:'bicycle',difficulty:'expert'})
 paired('route',[17,99999],0)
 paired('football',[0,2],1)
 paired('robot',[5,1],0)
 paired('shootout',[1,4],1)
 paired('hoops',[1,5],1)
 paired('badminton',[5,2],0)
 paired('spar',[2,1],0)
 paired('lights',[250,340],1)
 paired('air',[124,89],0)
 paired('chase',[6,7],1)
 paired('hide',[5,5],-1)
 paired('flag',[10,15],1)
 paired('derby',[70,65],0,{},0)
 for(const [id,n] of Object.entries({duo:14,race:4,bikeWin:2,spar:1,badminton:1,chase:1,hide:1,flag:1,derby:2,air:10,lights:12,goals:2,robot:1,baskets:5})){
    assert.equal(a.value(id),n,id)
 }
})
test('Shared free-play goals go to the last touch, even when a newer position overtakes the event',()=>{
 const b=new Football({x:0,z:0,w:38,d:60,angle:0})
 const signals=[]
 const setup=host=>{
    const book=fresh()
    const g={plan:{index:0,id:'bsh'},book,catalog:book.data,honors:book.honors,player:{...b.pos,yaw:0,speed:0,grounded:true},
        world:{pitches:[{ball:b}]},audio:{success(){},noise(){}},note(){},cam:{yaw:0}}
    const d={host,g,peer:{...g.player,r:'0',y:0},net:{},actor:{at:performance.now()},send:p=>signals.push(p)}
    return new SharedPitches(d)
 }
 const host=setup(true),guest=setup(false)
 host.shot(b,false)
 assert.equal(b.shot.owner,0)
 b.release=0
 guest.shot(b,true)
 host.receive(signals[0])
 assert.equal(b.shot.owner,1)
 host.goal(b,b.shot.owner)
 assert.equal(host.d.g.honors.value('goals'),0)
 const message={campus:0,i:0,n:7,v:[0,.2,2,0,0,0,0,0,1.64,1],event:'goal',scorer:1}
 guest.receive({...message,n:8,v:[0,.2,5,0,0,0,0,0,0,0],event:''})
 guest.receive(message);guest.receive(message)
 assert.equal(b.p.z,5)
 assert.equal(guest.d.g.honors.value('goals'),1)
 assert.equal(guest.d.g.book.data.records['bsh:goals'],1)
 guest.receive({...message,n:9,scorer:0})
 guest.receive({...message,n:10,campus:3})
 guest.receive({...message,n:11,v:[0]})
 assert.equal(guest.d.g.honors.value('goals'),1)
})

test('Same-device tabs merge only portable progress without a write loop or preference changes',()=>{
 const a=fresh(),b=new Notebook()
 a.visit(2);a.honors.add('launch',7);a.honors.select('worn','launch')
 const prior=localStorage.getItem(STORAGE_KEY)
 b.visit(0);b.honors.add('launch',2);b.honors.add('ride',90)
 b.settings.sound=false
 b.data.wish={text:'this tab',color:0}
 const local=localStorage.getItem(STORAGE_KEY)
 assert.ok(b.sync(prior)>0)
 assert.equal(b.sync(prior),0)
 assert.equal(b.sync('invalid'),0)
 assert.equal(b.sync('{"v":1}'),0)
 assert.equal(localStorage.getItem(STORAGE_KEY),local)
 assert.equal(b.honors.value('launch'),7)
 assert.equal(b.honors.value('ride'),90)
 assert.equal(b.honors.worn,'')
 assert.equal(b.honors.value('sites'),2)
 assert.equal(b.data.campus,0)
 assert.equal(b.data.wish.text,'this tab')
 assert.equal(b.settings.sound,false)
})

function seatPair(){
 const noop=()=>{}
 const setup=driver=>{
    const v={x:0,y:.062,z:0,yaw:0,type:'car',speed:0,unit:2,root:{}}
    const g={active:true,player:{x:1.7,y:.062,z:0,yaw:0,grounded:true,ride:driver?v:null},
       space:{probe:()=>1,floor:()=>.062,free:()=>true},plan:{index:0,bounds:{x:0,z:0,w:22,d:22}},
       life:{cancel:noop},skills:{reset:noop},cam:{},ui:{look:{step:noop}},note:noop,
       resetKeys:noop,nav:noop,syncPlayer:noop,updateCamera:noop,
       takeover:{link:{near:()=>true,riding:driver?v:null,seat:1}},honors:fresh().honors}
    const d=g.duo={g,net:{},connected:true,queue:[],send:m=>(d.queue.push(m),true),sendPose:noop,
       peer:driver?{x:1.7,y:.062,z:0,r:'0',type:''}:{r:'0',type:'car',speed:0,ride:{unit:2,seat:1,x:0,z:0}},
       actor:{root:{visible:true},name:{},at:performance.now(),v:driver?null:v,clearRide:noop}}
    return d.passenger=new Passenger(d)
 }
 const driver=setup(true),rider=setup(false)
 const send=(src,dest,op)=>{
    const packet=src.d.queue.shift()
    assert.equal(packet?.op,op)
    dest.receive(packet)
    return packet
 }
 const begin=()=>{
    assert.ok(rider.request())
    send(rider,driver,'ask')
    assert.ok(driver.carrying)
 }
 const score=()=>[driver,rider].map(p=>p.g.honors.value('pillion'))
 return {driver,rider,send,begin,score}
}
test('Seat grants survive a reserved pose arriving first. Only a matching receipt earns the rider badge',()=>{
 const {driver:a,rider:b,send,begin,score}=seatPair()
 begin()
 b.d.peer.ride.seat=-1
 const grant=send(a,b,'grant')
 assert.ok(b.aboard)
 assert.deepEqual(score(),[0,0])
 b.receive(grant)
 const ready=send(b,a,'ready')
 assert.deepEqual(score(),[1,0])
 a.receive(ready)
 b.receive({...a.d.queue[0],k:2})
 assert.deepEqual(score(),[1,0])
 const receipt=send(a,b,'seated')
 b.receive(receipt)
 assert.deepEqual(score(),[1,1])
 assert.ok(a.session.ok&&b.session.ok)
 assert.equal(a.d.queue.length+b.d.queue.length,0)
 b.dismount()
 send(b,a,'exit')
 b.receive(receipt)
 assert.deepEqual(score(),[1,1])
})
test('A failed boarding or one cancelled while the driver is moving gives no medal on either side',()=>{
 for(const reason of ['moving','disconnect','seat','timeout']){
    const {driver:a,rider:b,send,begin,score}=seatPair()
    begin()
    send(a,b,'grant')
    if(reason==='timeout'){
       b.session.at-=9000
       b.watch()
       assert.ok(!b.aboard)
    }else{
       if(reason==='moving')a.g.player.ride.speed=.3
       if(reason==='disconnect')a.d.send=m=>m.op!=='seated'&&(a.d.queue.push(m),true)
       if(reason==='seat')a.g.takeover.link.seat++
       send(b,a,'ready')
       send(a,b,'exit')
       assert.ok(!a.carrying&&!b.aboard)
    }
    assert.deepEqual(score(),[0,0])
 }
})
test('A delayed parked pose gets one recovery window. An expired or replaced seat releases the rider',()=>{
 for(const replaced of [false,true]){
   const {driver:a,rider:b,send,begin,score}=seatPair()
   begin()
   send(a,b,'grant');send(b,a,'ready');send(a,b,'seated')
   b.d.actor.at-=5800
   b.watch()
   assert.ok(b.aboard&&b.session.graceUntil)
   b.d.actor.at=performance.now()
   b.watch()
   assert.equal(b.session.graceUntil,0)
   if(replaced)b.d.peer.ride.unit=7
   else{
      b.d.actor.at-=5900
      b.watch()
      b.session.graceUntil=performance.now()-5
   }
   b.watch()
   assert.ok(!b.aboard)
   assert.deepEqual(score(),[1,1])
 }
})
test('Compatibility with old 2.0 seat grants without a receipt flag',()=>{
 const {driver:a,rider:b,begin,score}=seatPair()
 begin()
 const grant=a.d.queue.shift()
 delete grant.receipt
 b.receive(grant)
 const ready=b.d.queue.shift()
 delete ready.receipt
 a.receive(ready)
 assert.ok(b.session.ok&&a.session.ok)
 assert.equal(a.d.queue.length,0)
 assert.deepEqual(score(),[1,1])
})
