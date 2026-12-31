import test from 'node:test'
import assert from 'node:assert/strict'
import {atmosphere,presetMinutes} from '../src/climate.js'
import {Collision,drive} from '../src/physics.js'
import {CAR_LIMIT,carBody,firstContact} from '../src/car-body.js'
const open=(...list)=>new Collision({bounds:{x:0,z:0,w:500,d:500}},list)
const car=()=>({x:0,z:0,yaw:0,steer:0,type:'car',speed:20})
test('sky transitions are continuous through midnight and keep five original presets',()=>{
 assert.deepEqual(atmosphere(1440,3,0),atmosphere(0,3,0))
 assert.deepEqual(presetMinutes.map(m=>atmosphere(m,0,1).time),['12:30','16:20','18:40','20:10','07:30'])
 assert.equal(atmosphere(300,0,210).rain,1)
 assert.equal(atmosphere(450,4,0).snow,1)
 for(let i=0;i<1440;i+=.5){
   const c=atmosphere(i,0,i)
   assert.ok(c.f>=0&&c.f<=1&&c.i>=0&&c.j<5)
 }
})
test('at 72 km/h wet and snowy surfaces lengthen braking distances',t=>{
 const distances=[1,.77,.66].map(mu=>{
    const v=car(),w=open()
    for(let i=0;i<180;i++)drive(v,0,0,true,1/60,w,false,mu)
    assert.equal(v.speed,0)
    return -v.z
 })
 t.diagnostic(distances.map(d=>d.toFixed(2)).join(' / ')+' m')
 assert.ok(distances[0]<distances[1]&&distances[1]<distances[2])
})
test('handbrake permits side slip without exceeding 120 km/h or defeating collision',()=>{
 const v=car(),w=open()
 v.speed=CAR_LIMIT
 for(let i=0;i<30;i++){
   const {x,z}=v
   drive(v,1,1,false,1/60,w,true,.77)
   assert.ok(Math.hypot(v.x-x,v.z-z)<=CAR_LIMIT/60+.00001)
 }
 assert.ok(v.slip<-.41&&v.speed>10&&v.speed<CAR_LIMIT)
 for(let i=0;i<120;i++)drive(v,1,0,false,1/60,w,false)
 assert.equal(v.slip,0)
 for(const hz of [30,60,144]){
    const a=car(),wall=open({x:0,z:-8,w:45,d:.3,h:4,tag:'building'})
    let hit=false
    for(let i=0;i<hz;i++){
       if(drive(a,1,.64,false,1/hz,wall,true))hit=true
       assert.ok(!firstContact(wall,carBody(a)))
    }
    assert.ok(hit)
 }
})

import {closingImpact,startDrift,deflect} from '../src/crash-physics.js'
import {tracking,projectSample,idleKey} from '../src/motion-buffer.js'
import {CampusCrowd,schedule,giveWay} from '../src/crowd.js'
test('same direction traffic softens a crash and a perpendicular target keeps its lateral motion',()=>{
 const q={normalX:0,normalZ:1,impact:10}
 assert.equal(closingImpact('car',q,{speed:8,yaw:0}),2)
 assert.equal(closingImpact('car',q,{speed:8,yaw:Math.PI}),18)
 assert.equal(closingImpact('car',q,{speed:11,yaw:0}),0)
 assert.equal(closingImpact('bicycle',q,{speed:12,yaw:Math.PI}),8.2)
 const v={...car(),yaw:Math.PI/2}
 const h=startDrift(v,{shift:6},0,-1,.8)
 assert.ok(h.x>0&&h.z<0&&h.omega>0&&h.speed<=10.4)
 const b=car()
 deflect(b,{...q,normalX:-.68})
 assert.ok(b.slip<0&&b.speed===20&&b.yaw===0)
})
test('motion prediction caps overshoot and rejects warps, changed rooms, stale times and seat changes',()=>{
 const a={x:0,y:.06,z:0,r:'0',type:'car',ms:1,speed:30,ride:{unit:1}}
 const b={...a,ms:101,z:-3}
 const v=tracking(a,b)
 assert.ok(v.vz< -29&&v.vx===0)
 assert.ok(Math.abs(v.vz*projectSample(v,3))<=1.65)
 for(const edit of [{ms:0},{ms:2000},{z:80},{r:'1'},{y:4},{ride:{unit:2}},{type:'bicycle'}])
    assert.equal(tracking(a,{...b,...edit}),null)
 assert.equal(projectSample(tracking(a,{...b,speed:0}),.5),0)
 const g={plan:{index:0},player:{...a,speed:0,yaw:0,grounded:true},skills:{},life:{},world:{crashes:{},crowd:{}},takeover:{}}
 const idle=idleKey(g)
 assert.ok(idle)
 g.player.ride.unit=12
 assert.notEqual(idle,idleKey(g))
 g.player.ride.speed=.001
 assert.equal(idleKey(g),'')
})
test('campus routines change by hour and pedestrians step away from danger only within line of sight',()=>{
 assert.deepEqual([8,12,15,17.8,20,23,6].map(n=>schedule(n*60)[0]),['去上课','去吃饭','去上课','去吃饭','去自习','回宿舍','去运动'])
 const car1=car(),l={x:.44,z:-6,yaw:0,dir:1,phase:0}
 assert.equal(giveWay(l,car1,open({x:0,z:-3,w:8,d:.11,h:3}),.04),false)
 assert.ok(giveWay(l,car1,open(),.04)&&l.x>.5)
 assert.equal(giveWay({...l,host:1},car1,open(),.04),false)
 assert.equal(giveWay(l,{...car1,speed:-8},open(),.04),false)
 assert.ok(giveWay({...l,z:4},{...car1,speed:-8},open(),.04))
})
test('NPC counter requires a provocation, warns first, respects roll, range and event immunity',()=>{
 const l={x:0,z:-1,yaw:Math.PI,dir:1,phase:0}
 const w={space:open(),p:{index:2},people:{list:[l]}}
 const c=new CampusCrowd(w)
 const g={space:w.space,t:0,takeover:{},player:{x:0,z:0,y:.061,grounded:true},life:{},skills:{reset(){}},audio:{noise(){}},note(){}}
 const tick=(dt=.02)=>{g.t+=dt;c.step(l,g,dt)}
 tick()
 assert.equal(l.react,undefined)
 c.provoke(g,l,{})
 for(let i=0;i<25;i++)tick()
 assert.equal(c.warning,l);assert.ok(!c.recoil)
 assert.equal(c.blocks(g,l,{id:'punch'}),true)
 assert.equal(c.blocks(g,l,{id:'sweep'}),false)
 for(let i=0;i<25;i++)tick()
 assert.ok(c.recoil>0)
 assert.equal(c.stepPlayer(g,.04),true)
 assert.ok(g.player.z>0)
 g.t+=3;c.recoil=0
 g.skills.current={m:{id:'roll'}}
 c.provoke(g,l,{})
 for(let i=0;i<54;i++)tick()
 assert.ok(!c.recoil)
 g.sport={};l.react=null;c.provoke(g,l,{})
 assert.equal(l.react,null)
})
