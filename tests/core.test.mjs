import {test} from 'node:test'
import assert from 'node:assert/strict'
import {CAMPUSES,makePlan} from '../src/places.js'
import {HALF,TAU,vec,local,walk,dist,aim,wrap,contains,random,footprint} from '../src/math.js'
import {Collision,Routes,drive,lengthOf,vehicleBlock} from '../src/physics.js'
import {Notebook,STORAGE_KEY} from '../src/progress.js'
import {trackMetrics,runningLane,walkAgent,laneStep} from '../src/mobility.js'
import {relative} from '../src/outlines.js'
import {Football} from '../src/football.js'
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps, [a,b].join(' vs '))
const square={id:'test',bounds:{x:0,z:0,w:100,d:100},spawn:vec(0,16),areas:[],roads:[],sports:[]}
const scene=(...blocks)=>new Collision(square,blocks)
const box={x:0,z:0,w:2,d:28,h:3,angle:0}

test('All runners use lanes within the five ovals, including rotated fields',()=>{
  let count=0
  for(let i=0;i<8;i++){
     const p=makePlan(i)
     for(const q of p.sports.filter(a=>a.kind==='track')){
       const w=Math.min(q.w,q.d),d=Math.max(q.w,q.d)
       const {r,n,st,lane}=trackMetrics(w,d,q)
       if(p.id==='by'){
         assert.equal(n,4)
         close(lane,1.20916)
         close(r-.33-n*lane,15.27)
       }
       for(let k=0;k<n;k++){
         const course=runningLane(q,k)
         for(const v of course){
            const pos=relative(v,q)
            assert.ok(Math.abs(pos.x)<q.w/2 && Math.abs(pos.z)<q.d/2)
            close(Math.hypot(pos.x,Math.max(0,Math.abs(pos.z)-st/2)),r-.33-(k+.5)*lane)
         }
         const measured=lengthOf([...course,course[0]])
         const expected=TAU*(r-.33-(k+.5)*lane)+2*st
         assert.ok(measured>expected*.998&&measured<expected)
       }
       count++
     }
  }
  assert.equal(count,5)
})

test('Five pitches support dribbling, goals at both ends, net contact and out of play',()=>{
 const advance=(ball,dt)=>{
    let result
    for(let i=0;i<8/dt&&!result;i++)result=ball.step(dt)
    return result
 }
 let count=0
 for(let i=0;i<8;i++)for(const field of makePlan(i).sports.filter(s=>!s.noBall&&(s.kind==='track'||s.kind==='football'))){
    count++
    const b=new Football(field)
    const player={...b.spawn,grounded:true,speed:2}
    player.x=b.track.x;player.z=b.track.z
    b.step(.04,player)
    assert.ok(dist(b.pos,player)>.04)
    for(const hz of [24,30,60,144]){
       for(const penalty of [false,true]){
          b.reset(penalty)
          assert.ok(b.available(b.spawn))
          b.strike(b.spawn.yaw+(penalty?0:Math.PI),!penalty)
          assert.equal(advance(b,1/hz)?.goal,true)
          for(let j=0;j<hz;j++){
             assert.equal(b.step(1/hz),undefined)
             assert.ok(Math.abs(b.p.z)<=b.fd/2+1.763)
          }
          assert.equal(advance(b,1/hz)?.reset,true)
          b.strike(b.spawn.yaw+Math.PI/2,true)
          assert.equal(advance(b,1/hz)?.out,true)
       }
    }
    b.reset(true)
    b.p.x=b.goalW/2
    b.strike(b.spawn.yaw)
    for(let k=0;k<54;k++)b.step(1/60)
    assert.ok(!b.goal&&b.v.z>0,'striking a post bounces back')
    b.reset(true)
    b.p.z=-b.fd*.5+.28;b.p.y=b.gh
    b.v.z=-16
    b.step(.02)
    assert.ok(!b.goal&&b.v.z>0,'striking the crossbar bounces back')
 }
 assert.equal(count,5)
})

test('Students yield to each other and route around a newly parked vehicle',()=>{
  const space=scene(),nav=new Routes(space)
  const path=[vec(0,12),vec(0,-12)]
  const walkers=[0,1].map(i=>({...path[i],speed:1.44,route:path,dir:1,next:1-i,phase:0,yaw:Math.PI*i,time:i}))
  let min=Infinity
  for(let j=0;j<760;j++){
     for(let l of walkers)walkAgent(l,walkers,vec(15,30),space,nav,1/60,j/60)
     min=Math.min(min,dist(...walkers))
  }
  assert.ok(min>.58,'nearest gap '+min)
  assert.ok(walkers[0].z< -3&&walkers[1].z>3)
  const one={...walkers[0],...path[0],checkAt:0}
  space.setVehicles([{x:0,z:0,type:'car',yaw:HALF}])
  for(let j=0;j<860;j++){
     walkAgent(one,[one],vec(20,20),space,nav,1/60,j/60)
     assert.ok(space.free(one,.271))
  }
  assert.ok(one.z< -3,'failed to get past vehicle '+JSON.stringify(one))
})

test('Traffic stops behind crossings and parked cars, then resumes with headway',()=>{
 for(const sign of [1,-1]){
    const lead={x:-18*sign,z:0,sign,type:'car',yaw:sign*HALF,speed:9.42,max:9.42}
    const trail={...lead,x:-29*sign}
    const pair=[lead,trail],hero=vec(0,0),parked=[vehicleBlock({x:15*sign,z:0,type:'car',yaw:0})]
    const simulate=n=>{
       for(let i=0;i<n;i++)for(let v of pair){
          laneStep(v,pair,[],parked,hero,1/60)
          assert.ok(dist(lead,trail)>5.7)
       }
    }
    simulate(388)
    assert.ok(lead.x*sign< -3.53&&lead.braking)
    const space=scene(),person=vec(0,-7)
    space.traffic=pair.map(vehicleBlock)
    person.x=lead.x
    space.move(person,0,16,.33)
    assert.ok(person.z< -1.21)
    hero.z=10
    simulate(500)
    assert.ok(lead.x*sign>9.9&&lead.x*sign<11&&lead.speed<.01)
    parked.pop()
    simulate(310)
    assert.ok(trail.x*sign>30&&lead.speed>9)
 }
})

test('Eight named campuses are separate, reproducible places',()=>{
  assert.deepEqual(CAMPUSES.map(c=>c.name),['北四环','学院路','外馆斜街','红领巾桥','垡头','工体北路','蒲黄榆','北苑'])
  const plans=CAMPUSES.map((_,i)=>makePlan(i))
  assert.equal(new Set(plans.map(p=>p.id)).size,8)
  assert.equal(new Set(plans.map(p=>p.w+'/'+p.d)).size,8)
  const items=plans.flatMap(p=>p.stops)
  assert.equal(items.length,57)
  assert.equal(new Set(items.map(s=>s.id)).size,items.length)
  assert.equal(plans.flatMap(p=>p.errands).length,10)
  assert.equal(plans.flatMap(p=>p.races).length,9)
  for(const p of plans){
    assert.deepEqual(p,makePlan(p.index))
    assert.ok(p.gates.length&&p.buildings.length>=5&&p.stops.length>=5&&p.errands.length&&p.races.length)
    for(const type of ['scooter','car'])assert.ok(p.vehicles.find(v=>v.type===type))
    for(const e of p.errands)assert.ok(p.stops[e.from]&&p.stops[e.to]&&e.from!==e.to)
    for(const a of p.races)assert.ok(a.time>lengthOf(a.points)/7.54)
    for(const o of [...p.stops,...p.buildings,...p.vehicles,...p.gates,...p.races.flatMap(r=>r.points),p.spawn]){
      assert.ok(contains(p.bounds,o.x,o.z),[p.name,o.name,o.x,o.z].join(' '))
    }
    for(const s of p.stops)assert.ok(Number.isFinite(s.yaw)&&s.text)
  }
})

test('The 2026 north/south arrangement has independent gates, the east compound and west arcade',()=>{
  const p=makePlan(0)
  assert.equal(p.yards.length,3)
  assert.equal(p.stops.length,16)
  assert.ok(p.roads.some(s=>s.name==='怡慧街'))
  assert.ok(p.buildings.find(s=>s.name==='人文馆').z>220)
  assert.ok(p.buildings.find(s=>s.name==='北院食堂').z<200)
  assert.ok(p.buildings.some(s=>s.rise>6&&s.style==='bridge'))
  assert.ok(p.sports.find(s=>s.kind==='track').x>370)
})

test('World axes, rotations, footprints and bearings agree',()=>{
  const origin=vec(7,-3)
  close(walk(origin,0,3).z,-6)
  close(walk(origin,HALF,4).x,11)
  const r=random(739)
  for(let i=0;i<200;i++){
    const a=r(-TAU,TAU),p=walk(origin,a,5)
    close(dist(origin,p),5)
    close(wrap(aim(origin,p)-a),0)
    const q=local({...origin,angle:-a},0,-5)
    close(dist(p,q),0)
  }
  const f=footprint({x:1,z:2,w:3,d:4,angle:HALF})
  close(f.w,4);close(f.d,3)
})

test('Thin walls stop fast movement, allow sliding and respect overhead clearance',()=>{
  const c=scene({...box,w:.05})
  const p=vec(-7,0)
  assert.ok(c.move(p,16,1,.33))
  close(p.x,-.355,.002);close(p.z,1)
  assert.ok(!c.free(vec(0,0))&&c.free(c.place(vec(0,0))))
  const bridge=scene({...box,bottom:3.7,h:8})
  const q=vec(-6,0)
  assert.ok(!bridge.move(q,10,0,.33,0,0,1.8))
  assert.equal(bridge.probe({...p,y:4.7},{...q,y:4.7},.1)<1,true)
  assert.equal(bridge.probe({...p,y:1},{...q,y:1},.1),1)
  const fence=scene({...box,angle:HALF})
  const a=vec(0,5)
  fence.move(a,0,-8,.4)
  close(a.z,1.4,.003)
})

test('A* respects barriers and does not cut corners through them',()=>{
  const s=scene(box),route=new Routes(s,1)
  const a=vec(-12,0),b=vec(12,0)
  const line=route.route(a,b)
  assert.ok(lengthOf(line)>30)
  for(let i=1;i<line.length;i++)assert.equal(s.probe(line[i-1],line[i],.33),1)
  const unpassable=scene({...box,d:155})
  assert.deepEqual(new Routes(unpassable,1).route(a,b),[])
})

test('Navigation changes when a car is moved, boarded and parked',()=>{
  const s=scene(),routes=new Routes(s,1)
  const v={x:0,z:0,yaw:0,type:'car'}
  const a=vec(-7,0),b=vec(7,0)
  close(lengthOf(routes.route(a,b)),14)
  s.setVehicles([v])
  const path=routes.route(a,b)
  assert.ok(path.length>=3)
  for(let i=1;i<path.length;i++)assert.equal(s.probe(path[i-1],path[i],.3,true),1)
  s.setVehicles([v],v)
  close(lengthOf(routes.route(a,b)),14)
  v.x=7;s.setVehicles([v])
  const goal=routes.route(a,b).at(-1)
  assert.ok(s.free(goal,.34)&&dist(goal,b)<3)
})

test('Both vehicles brake, reverse, steer and stop on impact',()=>{
 for(const type of ['scooter','car']){
   const s=scene()
   const v={type,x:0,z:30,yaw:0,speed:0,steer:0}
   for(let i=0;i<75;i++)drive(v,1,0,0,.016,s)
   assert.ok(v.z<27&&v.speed>5)
   for(let i=0;i<50;i++)drive(v,0,0,1,.016,s)
   const z=v.z
   close(v.speed,0)
   for(let i=0;i<34;i++)drive(v,-1,1,0,.016,s)
   assert.ok(v.z>z&&v.yaw<0)
   const stopped=scene({...box,w:.06})
   Object.assign(v,{x:-10,z:1,yaw:HALF,steer:0,speed:15})
   for(let i=0;i<100;i++)drive(v,1,0,0,.025,stopped)
   assert.ok(v.x<-(type==='car'?2:.9)&&v.speed<1)
 }
})

test('Saved progress survives a new Notebook and tolerates restricted storage',()=>{
  let saved
  globalThis.localStorage={getItem:()=>saved,setItem:(key,v)=>{assert.equal(key,STORAGE_KEY);saved=v}}
  const data=new Notebook()
  data.visit(7);data.visit(7)
  assert.ok(data.stamp('by-1'))
  assert.equal(data.stamp('by-1'),false)
  const fresh=new Notebook()
  assert.equal(fresh.count('by'),1)
  assert.deepEqual(fresh.data.visited,[7])
  saved='{bad'
  assert.equal(new Notebook().data.campus,0)
  saved=JSON.stringify({v:1,settings:{light:15,quality:-1,sensitivity:999},visited:[-5,7],campus:89})
  const safe=new Notebook()
  assert.ok(safe.settings.quality===0&&safe.settings.light===4&&safe.settings.sensitivity<=2.5)
  assert.deepEqual(safe.data.visited,[7])
  globalThis.localStorage={getItem:()=>{throw Error()},setItem:()=>{throw Error()}}
  const restricted=new Notebook()
  restricted.visit(3)
  assert.ok(!restricted.local&&restricted.data.campus===3)
  delete globalThis.localStorage
})

test('Portable progress imports only known marks and keeps both personal bests',()=>{
  const a=new Notebook(),b=new Notebook()
  a.visit(1);a.visit(5);b.visit(3)
  a.stamp('xyl-1');b.stamp('hljq-2')
  a.data.jobs['gtbl-0']=Date.now()
  Object.assign(a.data.records,{'bsh:race:0':71.23,'bsh:hoops':1,'by:hoops':3})
  Object.assign(b.data.records,{'bsh:race:0':80.32,'bsh:hoops':5,'by:hoops':2})
  const file=JSON.parse(a.backup())
  assert.equal(file.settings,undefined)
  assert.equal(file.positions,undefined)
  file.stamps['xyl-300']=999
  file.stamps['by-0']='<script>'
  file.records['by:race:0']=-1
  file.records['phy:hoops']=8
  file.visited.push('3',-2,666)
  file.settings={quality:0}
  assert.equal(b.merge(JSON.stringify(file)),6)
  assert.equal(b.merge(JSON.stringify(file)),0)
  assert.deepEqual(b.data.visited,[3,1,5])
  assert.equal(b.data.campus,3)
  assert.equal(b.settings.quality,2)
  assert.equal(b.passport()[5].done,1)
  assert.equal(b.passport()[1].photos,1)
  assert.equal(b.passport()[3].photos,1)
  assert.deepEqual(b.data.records,{'bsh:race:0':71.23,'bsh:hoops':5,'by:hoops':3})
  assert.throws(()=>b.merge('{}'))
  assert.throws(()=>b.merge(' '.repeat(131073)))
  assert.throws(()=>b.merge('{"type":"buu-campus-passport","v":1,"visited":[7]}'))
  assert.ok(!b.data.visited.includes(7))
})

import {SHOTS,FiveShots,shotSetup,launchBall,integrate,courtAxes,playingCourt,nearestCourt} from '../src/basketball.js'
import {frameFor} from '../src/cameras.js'

test('All 57 real-time viewfinder presets have position and lens data',()=>{
 for(let i=0;i<8;i++)for(const s of makePlan(i).stops){
   const q=frameFor(s)
   assert.ok(q.stop===s&&[q.pos.x,q.pos.y,q.pos.z,q.yaw,q.pitch].every(Number.isFinite))
   assert.ok(q.fov>=30&&q.fov<=90)
 }
})

test('All courts, axes, distances and frame rates give the same score at ideal release',()=>{
 let trials=0
 for(let i=0;i<8;i++){
   const p=makePlan(i)
   assert.ok(nearestCourt(p,p.spawn))
   for(const c of playingCourt(p)){
     assert.equal(nearestCourt(p,c,true),c)
     assert.ok(contains(c,courtAxes(c).rim.x,courtAxes(c).rim.z))
     for(const index of SHOTS.keys()){
       const setup=shotSetup(c,index)
       assert.ok(contains(c,setup.pt.x,setup.pt.z))
       for(const hz of [25,30,60,90,144]){
         const b=launchBall(setup,setup.goal)
         for(let k=0;k<2.5*hz;k++)integrate(b,setup,1/hz)
         assert.ok(b.score&&b.landed&&!b.rim&&!b.board)
         trials++
       }
       const weak=launchBall(setup,0)
       integrate(weak,setup,2.5)
       assert.ok(!weak.score&&weak.landed)
     }
   }
 }
 assert.ok(trials>=400)
})

test('A five-shot match requires a release, counts one basket per attempt and finishes',()=>{
 const m=new FiveShots(playingCourt(makePlan(0))[0],p=>p,()=>{})
 let action=''
 for(let i=0;i<5;i++){
   assert.equal(m.attempt,i+1)
   m.hold();m.update(m.setup.goal/m.setup.rate);m.release()
   for(let j=0;j<350;j++){
     action=m.update(1/60)
     if(action)break
   }
   assert.equal(m.points,i+1)
   assert.equal(action,i===4?'end':'next')
 }
})

import {layoutPins,findPin} from '../src/pins.js'
test('Map pins have non-overlapping labels, selectable at desktop and small laptop sizes',()=>{
 for(let i=0;i<8;i++)for(const [w,h] of [[825,455],[731,419],[1134,641],[589,380]]){
    const p=makePlan(i)
    const k=Math.min(w/(p.w+59),h/(p.d+61))
    const project=a=>({x:w/2+(a.x-p.w/2)*k,z:h/2+(a.z-p.d/2)*k})
    for(const select of p.stops){
      const {points}=layoutPins(p.stops,select,project,project(p.spawn),w,h)
      assert.equal(points.length,p.stops.length,p.name+' '+w)
      assert.ok(points[0].label,select.name)
      for(let j=0;j<points.length;j++){
         const a=points[j]
         assert.equal(findPin(points,a.x,a.y)?.stop,a.stop)
         const q=a.label
         if(!q)continue
         assert.equal(findPin(points,q.x,q.y)?.stop,a.stop)
         for(let z=0;z<points.length;z++){
            if(j===z)continue
            const other=points[z].label
            if(!other)continue
            assert.ok(Math.abs(q.x-other.x)>(q.w+other.w)/2||Math.abs(q.y-other.y)>(q.h+other.h)/2)
         }
      }
    }
 }
})
import {newChain,selectWord,decks,minSwaps,newTiles,touchTile} from '../src/reading-play.js'

test('Reading room · exactly one playable continuation at every word',()=>{
   const rand=random(5297)
   for(let round=0;round<decks.length*5;round++){
      const v=newChain(round,rand)
      assert.equal(v.words.length,8)
      for(let k=0;k<6;k++){
         const options=v.words.map((s,j)=>!v.used.includes(j)&&s[0]===v.line.at(-1).at(-1)?j:-1).filter(j=>j>=0)
         assert.equal(options.length,1)
         assert.ok(selectWord(v,options[0]))
         assert.ok(!selectWord(v,options[0]))
      }
      assert.ok(v.over)
      assert.equal(v.best,6)
      assert.equal(v.misses,0)
   }
})
test('Reading room · minimal tile swaps, preview and click cancellation',()=>{
   const rand=random(1631)
   assert.equal(minSwaps([1,0,2,5,3,4]),3)
   for(let k=0;k<256;k++){
      const v=newTiles(k%8,k===0?()=>.99999:rand)
      assert.equal(new Set(v.tiles).size,12)
      assert.ok(v.least>=7)
      v.preview=true
      touchTile(v,3)
      assert.equal(v.picked,-1)
      touchTile(v,9);touchTile(v,9)
      assert.equal(v.picked,-1)
      for(let j=0;j<v.least;j++){
         const i=v.tiles.findIndex((x,m)=>x!==m)
         assert.equal(touchTile(v,i),false)
         assert.equal(touchTile(v,v.tiles.indexOf(i)),true)
      }
      assert.ok(v.over)
      assert.equal(v.least,v.steps)
   }
})
import {sampleKick,resultOf,keeperAt} from '../src/kick-model.js'
import {matchTick} from '../src/robot-match.js'
test('Gongti robot football · keeper contact and scoring are independent of frame rate',()=>{
 const seen=new Set()
 for(const fps of [9,24,60,144]){
    for(const t0 of [2.008,5.21,9.998]){
       const g={t:t0,room:{g:{match:{screen:{image:{getContext:()=>({fillRect(){},fillText(){},beginPath(){},arc(){},fill(){}})}}}}},audio:{success(){},noise(){}},book:{save(){}},catalog:{records:{}}}
       const s=g.room.match={i:0,history:[],scored:0}
       let expected=0
       for(let i=0;i<5;i++){
          const start=t0+i*2.25
          s.k=-4+2*i
          const shot=s.shot={...resultOf(s.k,i,start),start}
          const impact=sampleKick(s,start+shot.hitAt)
          close(impact.z,-.933,1e-5)
          close(impact.x,shot.x)
          close(impact.keeper,keeperAt(start+shot.hitAt,i))
          assert.equal(shot.saved,Math.abs(impact.x-impact.keeper)<.223)
          seen.add(shot.saved)
          if(!shot.saved)expected++
          for(let frame=0;frame<2*fps;frame++){
             g.t=start+frame/fps
             const pt=sampleKick(s,g.t)
             assert.ok(Math.abs(pt.x)<1.07&&pt.y>=.055999&&pt.z>=-1.391)
             matchTick(g)
          }
          assert.equal(s.history.length,i+1)
          assert.equal(s.scored,expected)
       }
       assert.equal(s.done,true)
       assert.equal(g.catalog.records['gtbl:penalty'],expected)
    }
 }
 assert.equal(seen.size,2)
})

import {layout as siteLayout} from './layout.mjs'

test('Puhuangyu mapped underpass is open from the north and south, including for long routes',()=>{
 const {p,routes,space}=siteLayout(6)
 const {a,b}=p.roads.find(r=>r.sourceKey==='w673534397')
 for(const d of [1,5,25]){
    const start=vec(a.x,a.z-d),end=vec(b.x,b.z+d)
    for(const [u,v] of [[start,end],[end,start]]){
       const path=routes.route(u,v)
       assert.ok(path.length>=2)
       assert.ok(lengthOf(path)<dist(u,v)+9)
       if(d<=5)assert.equal(path.length,2)
       for(let i=1;i<path.length;i++)assert.equal(space.probe(path[i-1],path[i],.341,true),1)
    }
 }
 for(const s of [-1,1]){
   const m=vec((a.x+b.x)/2+s*1.84,(a.z+b.z)/2)
   assert.equal(space.free(m,.284),false)
 }
})
