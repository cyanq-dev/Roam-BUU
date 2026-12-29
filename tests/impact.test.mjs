import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Collision,drive} from '../src/physics.js'
import {contact,strike,advanceImpact} from '../src/impact.js'
import {FrameBudget} from '../src/frame-budget.js'
import {dist,walk} from '../src/math.js'

const square={index:0,bounds:{x:0,z:0,w:105,d:105},spawn:{x:0,z:0}}
const testSpace=(...items)=>new Collision(square,items)
const step=1/60
function approach(type='car',speed=11,yaw=0,side=0,dt=step){
 const f=type==='car'?2.115:.94
 const v={x:0,z:0,yaw,type,speed,steer:0}
 const pt=walk(walk(v,yaw,(f+.236)*Math.sign(speed)),yaw+Math.PI*.5,side)
 const l={...pt,yaw:yaw+Math.PI,phase:0,energy:1}
 return {l,v,before:{...v,...walk(v,yaw,-speed*dt)}}
}
test('Forward and reversing vehicles knock a pedestrian in the direction of travel, then the person recovers',()=>{
 const space=testSpace()
 for(const type of ['car','scooter'])for(const speed of [3,7.9,-4.7,13.5])for(const yaw of [0,Math.PI,-.766,1.51]){
    const {l,before,v}=approach(type,speed,yaw)
    const start={...l}
    assert.ok(strike([l],before,v,step,space)>2)
    assert.ok(Math.abs(v.speed)<Math.abs(speed))
    const h=l.impact
    assert.ok((Math.sin(yaw)*h.vx-Math.cos(yaw)*h.vz)*speed>0)
    let peak=0,ground=false
    for(let i=0;i<220&&l.impact;i++){
       advanceImpact(l,space,step)
       peak=Math.max(peak,h.y-h.floor)
       assert.ok(h.y>=h.floor)
       if(h.stage==='ground')ground=true
    }
    assert.ok(ground&&peak>.28&&dist(l,start)>1)
    assert.ok(!l.impact&&l.grace>0&&l.checkAt===0)
 }
})
test('Speed changes height and flight distance, glancing contacts deflect outwards, the landing is stable across frame rates',()=>{
 function sample(speed,side,dt){
    const {l,v,before}=approach('car',speed,0,side,dt),space=testSpace()
    assert.ok(strike([l],before,v,dt,space)>0)
    const h=l.impact
    let peak=0
    for(let i=0;i<4/dt&&l.impact;i++){
       advanceImpact(l,space,dt)
       peak=Math.max(peak,h.y-h.floor)
    }
    assert.equal(l.impact,null)
    return {peak,x:l.x,forward:-l.z}
 }
 const a=sample(7,.1,step),b=sample(21,.1,step),c=sample(21,.1,.025),d=sample(21,.1,1/120)
 assert.ok(b.peak>a.peak&&b.forward>a.forward&&b.peak>2.5)
 assert.ok(Math.abs(c.peak-d.peak)<.02&&Math.abs(c.forward-d.forward)<.22)
 const e=sample(14,-.97,step),f=sample(14,.97,step)
 assert.ok(e.x<0&&f.x>0&&Math.abs(e.x+f.x)<.003)
})
test('Stopped, retreating, teleported, shielded or already airborne students do not relaunch',()=>{
 const {l,v,before}=approach()
 const space=testSpace()
 assert.equal(strike([l],v,v,step,space),0)
 assert.equal(strike([l],v,before,step,space),0)
 assert.equal(strike([l],{...before,z:20},v,step,space),0)
 assert.equal(strike([l],before,v,0,space),0)
 assert.equal(strike([l],before,v,step,testSpace({x:0,z:-1,w:8,d:.08,h:4})),0)
 assert.equal(contact({...l,x:1.33},before,v,step),undefined)
 const c=contact(l,before,v,step)
 strike([l],before,v,step,space)
 assert.ok(c&&l.impact)
 const h=l.impact
 assert.equal(strike([l],before,v,step,space),0)
 assert.equal(h,l.impact)
 assert.equal(contact({...l,impact:null,grace:.4},before,v,step),undefined)
})
test('A low speed contact gives a single step with no flight. Nearby walls and roofs bound the arc',()=>{
 const {l,before,v}=approach('scooter',1.2)
 const s=testSpace()
 assert.ok(strike([l],before,v,step,s)>0)
 assert.equal(l.impact.stage,'step')
 const start={...l}
 while(l.impact){assert.equal(l.impact.y,l.impact.floor);advanceImpact(l,s,step)}
 assert.ok(dist(l,start)>.55)
 const scene=testSpace({x:0,z:-5,w:32,d:.03,h:8},{x:0,z:0,w:32,d:20,h:4,bottom:2.92})
 const a=approach('car',22)
 strike([a.l],a.before,a.v,step,scene)
 assert.ok(a.l.impact)
 for(let i=0;i<150&&a.l.impact;i++){
    advanceImpact(a.l,scene,.025)
    assert.ok(a.l.z> -4.71&&a.l.impact?.y!==Infinity)
    if(a.l.impact)assert.ok(a.l.impact.y+1.76<=2.92+1e-6)
 }
 assert.ok(!a.l.impact)
})
test('The driven sweep can contact a group but cannot hit a pedestrian just outside the vehicle',()=>{
 const space=testSpace()
 for(const type of ['car','scooter']){
    const v={x:0,z:0,yaw:0,speed:0,steer:0,type}
    const people=[-.15,.15,1.23].map(x=>({x,z:-8,yaw:0}))
    let total=0
    for(let i=0;i<130;i++){
       const was={...v}
       drive(v,1,0,false,step,space)
       if(strike(people,was,v,step,space))total++
    }
    assert.equal(total,1)
    assert.ok(people[0].impact&&people[1].impact&&!people[2].impact)
 }
})
test('Automatic quality protects sustained motion and manual choices from isolated pauses',()=>{
 const b=new FrameBudget()
 b.reset(3)
 for(let i=0;i<180;i++)b.sample(1/60)
 b.sample(.91)
 assert.equal(b.level,1)
 for(let i=0;i<220;i++)b.sample(1/22)
 assert.ok(b.level===0&&b.reduced)
 for(let i=0;i<2350;i++)b.sample(1/60)
 assert.ok(b.level===1&&!b.reduced)
 b.reset(2)
 for(let i=0;i<390;i++)b.sample(.074)
 assert.ok(b.level===2&&!b.reduced)
 assert.ok(b.pixels(3200,2000,2)<1)
})
