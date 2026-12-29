import test from 'node:test'
import assert from 'node:assert/strict'
import {layout} from './layout.mjs'
import {Collision,vehicleBlock,drive} from '../src/physics.js'
import {firstContact,CAR_LIMIT} from '../src/car-body.js'
import {waitingSpots,driverSpot,driverSide,landing,safeToTake,canPull,beside} from '../src/takeover-plan.js'
import {advanceDrift,startDrift,driftHeight,response,damage,readWear,wear} from '../src/crash-physics.js'
import {rideStyle} from '../src/style-book.js'
import {compactPose,expandPose} from '../src/relay-flow.js'
import {packRide,readRide} from '../src/ride-state.js'
import {damageSurface} from '../src/crash-art.js'
import {checkImpact} from '../src/shared-impacts.js'
import {dist} from '../src/math.js'
import {CrashWorld,REPAIR_SECONDS} from '../src/crashes.js'
import {yieldAtDoor} from '../src/people.js'

const yard=blocks=>new Collision({bounds:{x:0,z:0,w:72,d:72}},blocks||[])
const vehicle=(type='car',yaw=0)=>({type,x:0,z:0,yaw,speed:0,steer:0,unit:7,stock:0xf8e3aa,paint:JSON.stringify(rideStyle())})
const walk=p=>({...p,y:.061})

test('24 waiting drivers have a clear approach, door sweep and landing on all campuses',()=>{
 for(let i=0;i<8;i++){
    const {p,space,g}=layout(i)
    const cars=waitingSpots(p,space,g.doors)
    assert.deepEqual(cars.map(v=>v.type),['car','scooter','bicycle'])
    space.traffic=cars.map(vehicleBlock)
    for(const v of cars){
       const pt=walk(driverSpot(v)),side=driverSide(pt,v)
       assert.equal(side,-1)
       assert.equal(firstContact(space,vehicleBlock(v)),null)
       assert.ok(canPull(space,v,side,pt))
       assert.ok(space.free(landing(v,side),.33))
       assert.ok(!g.doors.some(d=>dist(v,d)<4.6))
    }
 }
})

test('driver side follows yaw and forbids a passenger door, an open hood or another floor',()=>{
 for(const yaw of [0,1.75,-Math.PI*.5,Math.PI,.01]){
    for(const type of ['car','scooter','bicycle']){
       const v=vehicle(type,yaw)
       assert.equal(driverSide(walk(driverSpot(v)),v),-1)
       assert.equal(driverSide(walk(driverSpot(v,1)),v),type==='car'?0:1)
       assert.equal(driverSide(walk(beside(v,0,-2.29)),v),0)
       assert.equal(driverSide({...driverSpot(v),y:3.6},v),0)
       for(const speed of [-.0001,.0001,13]){
          v.speed=speed
          assert.equal(driverSide(walk(driverSpot(v)),v),0)
          assert.equal(canPull(yard(),v,-1),false)
       }
       v.speed=0;v.drift={}
       assert.equal(driverSide(walk(driverSpot(v)),v),0)
    }
 }
})

test('walls, trees and a second vehicle can block the handover but its own guest collider cannot',()=>{
 const v=vehicle(),foot=walk(driverSpot(v))
 const f=yard()
 f.guest=vehicleBlock(v)
 assert.ok(canPull(f,v,-1,foot))
 f.traffic=[vehicleBlock({...vehicle('scooter'),...landing(v,-1)})]
 assert.ok(!canPull(f,v,-1,foot))
 for(const tag of ['tree','building']){
    const blocked=yard([{x:-1.18,z:-.19,w:.34,d:1,h:2,tag}])
    assert.ok(!canPull(blocked,v,-1,foot))
 }
})

test('seat transfer is unavailable to either party in matches, menus, activity transitions or midair',()=>{
 const ok={active:true,player:{grounded:true}}
 assert.ok(safeToTake(ok))
 assert.ok(safeToTake({...ok,player:{grounded:true,ride:vehicle()}}))
 for(const prop of ['room','sport','hoops','race','push','flying','inPhoto'])assert.ok(!safeToTake({...ok,[prop]:{}}))
 for(const prop of ['match','pending','opening'])assert.ok(!safeToTake({...ok,duo:{[prop]:{}}}))
 for(const override of [{active:false},{player:{grounded:false}},{player:{grounded:true,duck:true}},{life:{seat:{}}}])
    assert.ok(!safeToTake({...ok,...override}))
})

const simulate=(type,dt,blocks=[],impact=21,dir=[1,0],offset=.29)=>{
 const v=vehicle(type),space=yard(blocks),hit=response('car',type,impact)
 assert.ok(startDrift(v,hit,...dir,offset))
 space.setVehicles([v])
 let peak=0,height=0
 for(let t=0;v.drift&&t<6;t+=dt){
    advanceDrift(v,space,dt)
    peak=Math.max(peak,driftHeight(v.drift))
    height=Math.max(height,v.drift?.height||0)
    assert.equal(firstContact(space,vehicleBlock(v)),null)
 }
 assert.ok(!v.drift&&!v.braking)
 assert.equal(v.speed,0)
 return {v,peak,height}
}
test('a heavy impact slides a car, lofts lighter vehicles and scales with speed',()=>{
 const car=simulate('car',1/60),bike=simulate('bicycle',1/60),scooter=simulate('scooter',1/60)
 assert.equal(car.height,0)
 assert.ok(car.peak<.01) // Rendered suspension roll stays below a centimetre.
 assert.ok(car.v.x>4&&car.v.x<7)
 assert.ok(bike.peak>scooter.peak&&scooter.peak>1)
 assert.ok(bike.v.x>scooter.v.x&&scooter.v.x>car.v.x)
 assert.ok(car.v.yaw>0)
 const low=simulate('bicycle',1/60,[],3)
 assert.ok(low.peak===0&&low.v.x<.5)
 for(const t of ['bicycle','scooter']){
    const light=response(t,'car',40)
    assert.equal(light.shift,0);assert.equal(light.lift,0);assert.equal(light.other,0)
    assert.ok(light.self>0)
 }
 assert.deepEqual(response('car','car',.73),{self:0,other:0,shift:0,lift:0})
 assert.deepEqual(response('car','bicycle',1e8),response('car','bicycle',CAR_LIMIT))
})

test('drift does not tunnel through a thin wall, another car, trees or the map edge',()=>{
 for(const type of ['car','scooter','bicycle']){
    const a=simulate(type,.025),b=simulate(type,1/144)
    assert.ok(Math.abs(a.v.x-b.v.x)<.37)
    for(const tag of ['tree','building']){
       const bound=simulate(type,.1,[{x:2.7,z:0,w:.12,d:tag==='tree'?.12:18,tag}],CAR_LIMIT,[1,0],0)
       assert.ok(bound.v.x<2.7&&bound.v.x>.15)
    }
    for(const stationary of [true,false]){
       const s=yard(),v=vehicle(type),wall={...vehicle(),x:4}
       if(stationary)s.setVehicles([v,wall])
       assert.ok(startDrift(v,response('car',type,CAR_LIMIT),1,0))
       for(let j=0;j<90;j++)advanceDrift(v,s,.08,stationary?null:vehicleBlock(wall))
       assert.ok(v.x>1&&v.x<3)
       assert.ok(!v.drift)
    }
    const edge=yard(),c={...vehicle(type),x:33.8}
    startDrift(c,response('car',type,32),1,0)
    for(let i=0;i<70;i++)advanceDrift(c,edge,.08)
    assert.ok(c.x+vehicleBlock(c).hw<=36.001)
 }
})

test('drive reports the exact obstacle and its normal for each vehicle including two wheels',()=>{
 for(const type of ['car','scooter','bicycle']){
    for(const tag of ['building','tree','vehicle']){
       const v={...vehicle(type),speed:8,z:4.95}
       const s=tag==='vehicle'?yard():yard([{x:0,z:0,w:.38,d:.38,h:6,tag}])
       if(tag==='vehicle')s.setVehicles([vehicle()])
       for(let n=0;n<130;n++){
          drive(v,1,0,false,1/60,s)
          if(v.contact)break
       }
       assert.equal(v.contact?.tag,tag,type+' -> '+tag)
       assert.ok(v.contact.impact>5.6)
       assert.ok(v.contact.normalZ>.98)
       if(tag==='tree'){
          v.contact.block.broken=true
          assert.ok(s.free({x:0,z:0},.3))
          assert.equal(firstContact(s,vehicleBlock(vehicle())),null)
       }
    }
 }
})

test('damage is per panel, bounded and not shared by identical models',()=>{
 const v=vehicle(),untouched=vehicle()
 damage(v,14,0,1);damage(v,11,0,-1);damage(v,15,1,0);damage(v,9,-1,0)
 assert.deepEqual(v.wear,[14,11,15,9]);assert.equal(wear(v),49)
 damage(v,500,0,-1)
 assert.equal(wear(v),100);assert.equal(wear(untouched),0)
 assert.deepEqual(readWear(v.wear),v.wear)
 for(const invalid of [null,{},[],[1,2,3],[0,0,-1,0],[0,0,101,0],[.25,0,0,1]])
    assert.equal(readWear(invalid),null)
})

test('a parking token is positive only when stopped and survives the relay codec',()=>{
 const v=vehicle()
 v.wear=[17,4,0,0]
 const raw=packRide(v,32,true)
 assert.deepEqual(readRide(raw,0,0),{seat:32,unit:7,stock:v.stock,style:rideStyle(),levels:v.wear,x:0,z:0,drift:null})
 const pkt={t:'move',n:1,r:'0',p:Array(77).fill(0),ride:raw}
 assert.deepEqual(expandPose(compactPose(pkt)).ride,raw)
 assert.equal(packRide(v,32,false)[0],-32)
 v.speed=-.00001
 assert.equal(packRide(v,32,true)[0],-32)
 v.speed=0;v.drift={pitch:-.23,roll:.579};v.root={position:{y:1.056}}
 const air=packRide(v,32,true)
 assert.equal(air[0],-32)
 assert.deepEqual(readRide(air,0,0).drift,{height:1.056,pitch:-.23,roll:.579})
 for(const [slot,bad] of [[0,0],[1,-5],[2,99999999],[3,7],[4,-32],[5,50],[6,50],[7,-1],[10,50.5],[11,4300],[12,-653]]){
    const invalid=raw.slice();invalid[slot]=bad
    assert.equal(readRide(invalid,0,0),null)
 }
 for(const [slot,bad] of [[0,34],[13,8000],[14,-9000],[15,4000]]){
    const invalid=air.slice();invalid[slot]=bad
    assert.equal(readRide(invalid,0,0),null)
 }
 assert.equal(readRide([1],0,0),null)
})
test('the receiver rejects stale or implausible contact geometry and invalid remote inputs',()=>{
 const car={type:'car',ride:{x:0,z:0}}
 const p={x:0,z:-2.19,nx:0,nz:1,force:23}
 assert.ok(checkImpact(p,car))
 for(const override of [{force:0},{force:39},{x:15},{nx:1},{z:NaN},{nz:Infinity}]){
    assert.ok(!checkImpact({...p,...override},car))
 }
 for(const other of [null,{}, {...car,type:'bicycle'},{...car,type:'scooter'},{...car,type:'boat'},{...car,ride:{...car.ride,drift:{}}}])
    assert.ok(!checkImpact(p,other))
})

test('a late light-vehicle pose cannot inch a parked driver out of position',()=>{
 const s=yard(),v=vehicle()
 for(const type of ['bicycle','scooter']){
    s.guest=vehicleBlock({...vehicle(type),x:1.188})
    for(let n=0;n<120;n++)drive(v,0,0,true,1/60,s)
    assert.equal(v.speed,0);assert.equal(v.x,0);assert.equal(v.z,0)
 }
})

test('damage follows raised glazing on either face of a rotated building',()=>{
 const hit={x:0,z:0,nx:0,nz:1}
 const glass=damageSurface([0,.189,1.4,2.4,3.4,.022,0,1],hit)
 assert.ok(glass.glass&&Math.abs(glass.z-.2)<.00001)
 const side=damageSurface([-.14,0,1.2,2.3,3.4,.08,Math.PI*.5,0],{...hit,nx:-1,nz:0})
 assert.ok(!side.glass&&Math.abs(side.x+.18)<.00001)
 assert.equal(damageSurface([6,.1,.9,1,2,.08,0,1],hit),hit)
 assert.equal(damageSurface([0,.1,4.9,1,3,.08,0,1],hit),hit)
})

function workshop(type='car'){
 const v={...vehicle(type),root:{children:[]},label:type,wear:[34,20,0,18],crash:{},lastImpact:53}
 const w=new CrashWorld({}),events=[]
 const g={player:{ride:v},active:true,takeover:{locked:false},audio:{noise(){},tone(){}},
     note(text){events.push(text)},duo:{connected:true,sendPose(){events.push('pose')}}}
 return {v,w,g,events}
}

test('a repair takes five active seconds and restores all panels together only once',()=>{
 assert.equal(REPAIR_SECONDS,5)
 for(const type of ['car','bicycle','scooter']){
    const {w,g,v,events}=workshop(type)
    w.repair(g)
    const job=w.service
    assert.equal(job.vehicle,v)
    for(let i=0;i<199;i++)w.update(g,.025)
    w.repair(g)
    assert.equal(w.service,job)
    w.update(g,.015)
    assert.ok(Math.abs(job.elapsed-4.99)<.0000001)
    assert.equal(wear(v),72)
    assert.deepEqual(events,[])
    w.update(g,.01)
    assert.equal(w.service,null)
    assert.equal(wear(v),0)
    assert.equal(v.crash,null)
    assert.equal(v.lastImpact,null)
    w.update(g,.05);w.repair(g)
    assert.equal(w.service,null)
    assert.equal(events.filter(t=>t==='pose').length,1)
 }
})

test('moving, changing driver or vehicle, impact, and competition interrupt a repair',()=>{
 for(const change of [
    ({v})=>v.speed=-.0001,({v})=>v.drift={},({v})=>v.held=true,
    ({v})=>v.x+=2,({g})=>g.player.ride=null,({g})=>g.player.ride=vehicle(),
    ({g})=>g.takeover.locked=true,({g})=>g.sport={},({g})=>g.race={},({g})=>g.duo.match={}
 ]){
    const ctx=workshop(),{w,g,v,events}=ctx
    w.repair(g);w.update(g,4.99)
    change(ctx)
    w.update(g,.01)
    assert.equal(w.service,null)
    assert.equal(wear(v),72)
    assert.ok(!events.includes('pose'))
 }
})

test('a paused or hidden game gives no free repair time and moving vehicles cannot start',()=>{
 const {g,w,v}=workshop()
 v.speed=.0005;w.repair(g);assert.equal(w.service,null)
 v.speed=0;v.drift={};w.repair(g);assert.equal(w.service,null)
 v.drift=null;w.repair(g);w.update(g,2)
 g.active=false;w.update(g,45);g.active=true
 g.inPhoto=true;w.update(g,30);g.inPhoto=false
 assert.equal(w.service.elapsed,2)
 assert.equal(wear(v),72)
 w.update(g,2.99);assert.equal(wear(v),72)
 w.update(g,.01);assert.equal(wear(v),0)
})

test('walkers clear both sides of a stopped vehicle in short steps and keep their routes',()=>{
 const space=yard()
 for(const yaw of [-1.7,0,.64,2.81])for(const side of [-1,1]){
    const v=vehicle('car',yaw),guard=vehicleBlock({...v,...beside(v,side*1.63,.55)})
    const pt=beside(v,side*1.92,.56)
    const l={...pt,route:[{x:6,z:2}],yaw:0,phase:0}
    for(let i=0;i<60;i++){
       const prev={...l}
       assert.ok(yieldAtDoor(l,{guard,side},space,1/60))
       assert.ok(dist(prev,l)<.05)
    }
    assert.ok(dist(l,guard)>guard.hw+.37)
    assert.equal(l.route.length,1)
    assert.equal(yieldAtDoor(l,null,space,.025),false)
 }
})
