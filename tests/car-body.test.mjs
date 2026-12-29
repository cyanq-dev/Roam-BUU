import test from 'node:test'
import assert from 'node:assert/strict'
import {layout} from './layout.mjs'
import {Collision,drive,vehicleBlock} from '../src/physics.js'
import {clockwise,extents} from '../src/outlines.js'
import {CAR_LIMIT,CAR_REVERSE,carBody,footprintOverlap,firstContact,moveCar} from '../src/car-body.js'
import {fitTrackCar,ghostPose,meetTrackCars,raceBody,raceYaw,singleLane} from '../src/car-race.js'
import {coursesFor,RaceSim} from '../src/sports-plan.js'

const world=(...blocks)=>new Collision({bounds:{x:0,z:0,w:1600,d:1600}},blocks)
const car=(x=0,z=0,yaw=0,kit=0)=>({type:'car',x,z,yaw,carKit:kit,speed:0,steer:0})
const clear=(space,v)=>!firstContact(space,carBody(v))
const trunk=(x,z)=>({x,z,w:.34,d:.34,h:4,tag:'tree'})
const wall=(x,z,w=12,d=.012,angle=0)=>({x,z,w,d,h:12,angle,tag:'building'})
test('cars stop at 120 km/h, preserve reverse and bicycle limits and brake to rest',()=>{
 const space=world()
 for(const rate of [20,30,60,120]){
    for(const type of ['car','bicycle','scooter']){
       const v=car();v.type=type
       for(let i=0;i<rate*6;i++)drive(v,1,0,false,1/rate,space)
       assert.equal(v.speed,type==='car'?120/3.6:type==='bicycle'?8.2:13.6)
       for(let i=0;i<rate*3;i++)drive(v,0,0,true,1/rate,space)
       assert.equal(v.speed,0)
       if(type==='car'){
          for(let i=0;i<rate*3;i++)drive(v,-1,0,false,1/rate,space)
          assert.equal(v.speed,-CAR_REVERSE)
       }
    }
 }
})
test('swept bumpers stop for thin walls and tree trunks at speed, release on reverse',()=>{
 for(const kind of [trunk(.84,-7),wall(0,-7)]){
    for(let kit=0;kit<4;kit++){
       const v=car(0,0,0,kit),space=world(kind)
       v.speed=CAR_LIMIT
       assert.equal(drive(v,1,0,false,.43,space),true)
       assert.equal(v.contact.tag,kind.tag)
       assert.equal(v.speed,0)
       assert.ok(clear(space,v)&&v.z>-5&&v.z<-4.5)
       const stopped=v.z
       drive(v,-1,0,false,.05,space)
       assert.ok(v.z>stopped&&v.speed<0&&!v.contact)
    }
 }
})
test('clearance uses round trunks, oriented corners, underside and height of roof box',()=>{
 const v=car()
 assert.ok(clear(world(trunk(1.05,-2.32)),v))
 assert.ok(!clear(world(trunk(1.01,-2.28)),v))
 assert.ok(clear(world(wall(1.8,0,.2,5)),v))
 v.yaw=Math.PI/3
 assert.ok(!clear(world(wall(1.8,0,.2,5)),v))
 const deck=world({...wall(0,0),bottom:1.65})
 assert.ok(clear(deck,car())&&!clear(deck,car(0,0,0,2)))
 assert.ok(clear(world({...wall(0,0),h:.052}),car()))
})
test('concave courtyards remain open and wall slides retain tangential motion',()=>{
 const ring=clockwise([[-9,-8],[9,-8],[9,8],[4,8],[4,-3],[-4,-3],[-4,8],[-9,8]].map(([x,z])=>({x,z})))
 const space=world({ring,...extents(ring),tag:'building',h:8})
 assert.ok(clear(space,car()))
 assert.ok(!clear(space,car(4,2))&&!clear(space,car(6.5,1)))
 const v=car(0,4);v.speed=CAR_LIMIT
 assert.ok(moveCar(space,v,0,-13,0)&&v.z>-.83&&clear(space,v))
 const w=world(wall(0,0,.05,40)),u=car(-1.29,6,.12)
 u.speed=18
 moveCar(w,u,1.92,-16,.12)
 assert.ok(u.x<-.92&&u.z<-8&&u.speed>12&&clear(w,u))
})
test('other vehicles, approaching traffic, fresh remote body and map edges stop a car',()=>{
 for(const type of ['vehicles','traffic','guest','edge']){
   const v=car(),target=car(0,-8,Math.PI*.25)
   const space=world()
   if(type==='guest')space.guest=vehicleBlock(target)
   else if(type==='edge')space.bounds.d=16
   else space[type]=[vehicleBlock(target)]
   v.speed=CAR_LIMIT
   assert.ok(drive(v,1,0,false,.46,space),type)
   assert.ok(clear(space,v)&&v.z>-6)
   assert.equal(v.contact.tag,type==='edge'?'edge':'vehicle')
   if(type==='guest'){
      space.guest=null
      drive(v,1,0,false,.08,space)
      assert.ok(v.speed>0)
   }
 }
})
test('a late peer sample does not teleport a driver, steering cannot clip a corner',()=>{
 const v=car(),space=world()
 space.guest=vehicleBlock(car(.3,-.2))
 drive(v,1,0,false,.03,space)
 assert.ok(Math.hypot(v.x,v.z)<.02)
 space.guest=vehicleBlock(car(v.x,v.z))
 for(let i=0;i<150;i++)drive(v,-1,0,false,1/60,space)
 assert.ok(v.z>4.5&&clear(space,v))
 space.guest=null
 const w=world(wall(1.32,0,.04,20))
 v.yaw=Math.PI/2
 moveCar(w,v,0,0,0)
 assert.ok(clear(w,v))
})
function sim(c,space,side=0){
 const s=new RaceSim(c,'car')
 s.elapsed=0;s.side=side
 s.clipCar=(r,m)=>fitTrackCar(r,space,m)
 assert.ok(s.clipCar(s))
 return s
}
function body(s){
 const q=s.course.at(s.metres,s.side);q.yaw+=raceYaw(s)
 return raceBody(q)
}
test('wide lanes enforce side contact and rear bumpers without a speed boost',()=>{
 const c={width:5,length:70,at:(m,x=0)=>({x,z:-m,yaw:0})}
 const a=sim(c,world(),-.85),b=sim(c,world(),.85)
 meetTrackCars(a,b)
 assert.ok(!footprintOverlap(body(a),body(b)))
 a.metres=12;b.metres=16;a.side=b.side=0;a.speed=33;b.speed=8
 meetTrackCars(a,b)
 assert.ok(!footprintOverlap(body(a),body(b)))
 assert.equal(b.metres,16);assert.equal(b.speed,8);assert.equal(a.speed,8)
})
test('all eight campuses, nine surveyed courses, four trims and full-lock steering',()=>{
 let count=0,narrow=0,parked=0
 for(let i=0;i<8;i++){
    const {p,space}=layout(i)
    for(const v of p.vehicles.filter(v=>v.type==='car')){
       parked++
       for(let k=0;k<4;k++)assert.ok(!firstContact(space,carBody(v,k)),p.id+' parking '+k)
    }
    for(const c of coursesFor(p)){
       count++;if(singleLane(c))narrow++
       for(const x of [-1,0,1]){
          const s=sim(c,space)
          for(let j=0;j<2600&&!s.finished;j++){
             s.advance(1/120,{forward:1,fast:true,x})
             assert.ok(!firstContact(space,body(s),false),p.id+' '+c.name+' '+s.metres+' '+s.side)
             assert.ok(s.speed<=CAR_LIMIT&&s.rivals.every(q=>q.speed<=CAR_LIMIT))
             if(j%10===0){
                const ghost=ghostPose(s,s.metres,x*3,space)
                assert.ok(ghost&&!firstContact(space,raceBody(ghost),false))
             }
          }
          assert.ok(s.finished,p.id+' stalled on '+c.name)
       }
       if(singleLane(c))continue
       const a=sim(c,space,-1.1),b=sim(c,space,1.1)
       for(let t=0;t<2400&&!a.finished&&!b.finished;t++){
          a.step(1/120,{forward:1,x:Math.cos(t*.011),fast:true})
          b.step(1/120,{forward:1,x:-Math.cos(t*.014),fast:t>130})
          meetTrackCars(a,b)
          if(!a.finished&&!b.finished){
             assert.ok(!footprintOverlap(body(a),body(b)),p.id+' cars touch at '+t)
             assert.ok(!firstContact(space,body(a),false)&&!firstContact(space,body(b),false))
          }
       }
       assert.ok(a.finished||b.finished)
    }
 }
 assert.equal(count,9);assert.equal(narrow,4);assert.equal(parked,11)
})
