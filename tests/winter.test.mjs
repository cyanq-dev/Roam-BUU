import test from 'node:test'
import assert from 'node:assert/strict'
import {Collision,drive} from '../src/physics.js'
import {CAR_LIMIT,firstContact,carBody} from '../src/car-body.js'
import {DriftChain,driftKey,isSliding,roadSlip,driftCap} from '../src/winter-road.js'
import {SnowVolley,snowKey,snowLimit,snowCourt,atTime,throwPath,lanes} from '../src/snow-volley.js'
import {competitionRecords} from '../src/sports-plan.js'
import {layout} from './layout.mjs'
import {local} from '../src/math.js'
import {fitTrackCar} from '../src/car-race.js'

const open=(...blocks)=>new Collision({bounds:{x:0,z:0,w:510,d:510}},blocks)
const car=(speed=17,type='car')=>({x:0,z:0,yaw:0,steer:0,speed,type})
test('automatic sliding on snow, countersteer and recovery have stable units across frame rates',t=>{
 const ends=[]
 for(const hz of [30,60,120,144]){
    const dry=car(),rain=car(),ice=car(),w=open()
    for(const [vehicle,grip] of [[dry,1],[rain,.77],[ice,.66]]){
       for(let j=0;j<hz;j++){
          const {x,z}=vehicle
          drive(vehicle,1,1,false,1/hz,w,false,grip)
          assert.ok(Math.hypot(vehicle.x-x,vehicle.z-z)<=CAR_LIMIT/hz+1e-6)
       }
    }
    assert.equal(dry.slip,0)
    assert.ok(!isSliding(rain)&&rain.slip<0)
    assert.ok(isSliding(ice)&&ice.slip<-.32&&ice.slip>=-.71)
    ends.push(ice.slip)
    for(let i=0;i<hz;i++)drive(ice,1,-1,false,1/hz,w,false,.66)
    assert.ok(ice.slip>.31)
    for(let i=0;i<2*hz;i++)drive(ice,0,0,false,1/hz,w,false,.66)
    assert.equal(ice.slip,0)
 }
 t.diagnostic('one second at full lock in snow (degrees) '+ends.map(a=>(-a*180/Math.PI).toFixed(2)).join(', '))
 assert.ok(Math.max(...ends)-Math.min(...ends)<.016)
})
test('snow leaves a stopped car still, two-wheelers slide less and a drift cannot breach a wall',()=>{
 const w=open()
 for(const speed of [0,1,-3]){
    const v=car(speed)
    assert.equal(roadSlip(v,.018,1/60,false,false,.66,1),0)
 }
 const straight=car(),bike=car(7,'bicycle'),scooter=car(10,'scooter')
 for(let j=0;j<55;j++){
    for(const v of [straight,bike,scooter])drive(v,1,v===straight?0:1,false,1/60,w,false,.66,1)
 }
 assert.equal(straight.x,0);assert.equal(straight.slip,0)
 assert.ok(bike.slip<0&&scooter.slip<bike.slip&&bike.slip>=-.117&&scooter.slip>=-.172)
 assert.equal(isSliding(scooter),false)
 const v=car(33.3),wall=open({x:0,z:-10,w:50,d:.44,h:6,tag:'building'})
 let hit=false
 for(let j=0;j<60;j++){
    if(drive(v,1,.77,false,1/60,wall,false,.66,1))hit=true
    assert.ok(!firstContact(wall,carBody(v)))
 }
 assert.ok(hit)
})
test('drift chain uses actual displacement, requires sustained links and clears on teleport or collision',()=>{
 const v={...car(),slip:.3},c=new DriftChain()
 c.step(v,.3,1/60)
 assert.equal(c.mult,1)
 for(let i=0;i<20;i++){v.slip*=-1;c.step(v,.3,1/60)}
 assert.equal(c.mult,1)
 for(let n=0;n<8;n++){
    v.slip*=-1
    for(let i=0;i<14;i++)c.step(v,.25,1/60)
    assert.equal(c.mult,Math.min(5,n+1))
 }
 assert.ok(c.metres>30&&c.points>300)
 v.slip=0
 for(let i=0;i<80;i++)assert.equal(c.step(v,.15,1/60),undefined)
 assert.ok(c.gap>1.3)
 v.slip=.4;c.step(v,.28,1/60)
 assert.equal(c.gap,0);assert.equal(c.mult,5)
 v.contact={impact:3}
 const result=c.step(v,.14,1/60)
 assert.equal(result.bump,true);assert.equal(result.mult,5)
 assert.equal(c.ride,null);assert.equal(c.summary,result)
 v.contact=null
 c.step(v,.23,1/60);c.step(v,55,1/60)
 assert.equal(c.points,0);assert.equal(c.summary,null)
 v.speed=4
 c.step(v,.1,1/60);assert.equal(c.points,0)
 v.speed=15
 for(let i=0;i<50;i++)c.step(v,.23,1/60)
 v.speed=0
 assert.ok(c.step(v,0,1/60).points>=40)
})
test('snowy oval chassis slip stays inside available lane margin and resets on a straight',()=>{
 const s={course:{width:5.5,oval:true,at:(d,l=0)=>({x:l,z:-d,yaw:.05*d})},snow:1,speed:23,lateral:0,metres:1,side:0}
 const w=open()
 assert.equal(fitTrackCar(s,w),true)
 assert.ok(s.bend>.21&&s.bend<.4)
 s.side=1.7;fitTrackCar(s,w);assert.ok(s.bend<.05)
 s.course.oval=false;fitTrackCar(s,w)
 assert.equal(s.bend,0)
})
test('all eight courts use an unobstructed section of a basketball court and register bounded records',()=>{
 for(let i=0;i<8;i++){
    const {p,space}=layout(i)
    const center=snowCourt(p,space)
    assert.ok(center,p.name)
    for(const lane of lanes)for(const x of [-1.62,1.62]){
       assert.ok(space.free(local(center,x+lane.x,-lane.d),.62),p.name)
    }
    const scores=new Map(competitionRecords(p).scores)
    assert.equal(scores.get(snowKey(p.id)),snowLimit)
    assert.equal(scores.get(driftKey(p.id)),driftCap)
    assert.equal(snowCourt(p,{free:()=>false}),null)
 }
})
const shoot=(s,i)=>{
 const q=s.position(i,s.clock+.5)
 assert.ok(s.fire(Math.atan2(q.x,q.d),Math.atan2(1.62-q.y,Math.hypot(q.x,q.d))))
}
test('snowballs have an arc; crossing times decide hits even when a whole flight fits in a frame',()=>{
 const f=throwPath(0,.082)
 assert.ok(atTime(f,.23).y>(atTime(f,.01).y+atTime(f,.45).y)*.5+.15)
 const s=new SnowVolley()
 assert.ok(!s.fire(NaN,0));shoot(s,1)
 assert.equal(s.fire(0,0),false)
 assert.equal(s.step(.2),null)
 assert.deepEqual([s.step(1).gained,s.hits,s.mult,s.perfect,s.goldHits],[100,1,1,1,1])
 shoot(s,2);assert.equal(s.step(1).index,2);assert.equal(s.mult,2)
 shoot(s,0);assert.equal(s.step(1).index,0);assert.equal(s.mult,3)
 shoot(s,0);s.step(1);assert.equal(s.mult,1)
 assert.ok(s.fire(-.72,.34));assert.equal(s.step(1).gained,0);assert.equal(s.streak,0)
 assert.equal(s.stage,1)
})
test('all 15 gold shots can be hit with lead; an already released shot counts at the buzzer',()=>{
 for(let phase=0;phase<3;phase++){
    const s=new SnowVolley(phase)
    for(let n=0;n<15;n++){
       assert.equal(s.stage,Math.floor(n/5));shoot(s,s.gold)
       for(let j=0;j<90;j++)s.step(1/60)
       assert.equal(s.hits,n+1)
    }
    assert.equal(s.goldHits,15)
    assert.equal(s.bestRun,15)
    assert.ok(s.score>2000&&s.score<=snowLimit)
    assert.ok(s.over&&!s.ready&&!s.fire(0,0))
 }
 const last=new SnowVolley()
 last.step(44.99);shoot(last,1);last.step(.16)
 assert.ok(!last.over&&last.flight&&!last.ready)
 last.step(2)
 assert.equal(last.score,100);assert.ok(last.over)
 const blank=new SnowVolley()
 blank.step(45);assert.ok(blank.over&&!blank.fire(0,0))
})
