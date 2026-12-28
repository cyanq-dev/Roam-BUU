import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {Collision} from '../src/physics.js'
import {pose,student} from '../src/people.js'
import {Skills,moves} from '../src/skills.js'
import {skillPose} from '../src/skill-poses.js'
import {advanceImpact} from '../src/impact.js'
import {walk,dist} from '../src/math.js'

// Reuse the game skeleton without a browser-created face or badge texture.
const hero=student()
hero.root.scale.setScalar(1)
for(const l of hero.limbs){
  l.wrist=new Group()
  l.wrist.fist={};l.wrist.relaxed={}
  l.fore.add(l.wrist);l.wrist.position.y=-.269
}
const plan={bounds:{x:0,z:0,w:40,d:40},spawn:{x:0,z:0}}
const person=(z=-1,x=0)=>({x,z,yaw:Math.PI,a:{root:{scale:{x:1}}}})
function scene(list=[],blocks=[]){
 const player={x:0,z:0,y:.061,yaw:0,grounded:true}
 const g={world:{people:{list}},life:{allowed:true},audio:{step(){},tone(){},noise(){}},
    cam:{yaw:0},space:new Collision(plan,blocks),hero,player,t:0,keys:new Set(),note(){}}
 g.skills=new Skills(g)
 return g
}
function play(g,sequence,dt=1/60){
 const u=g.skills,p=g.player,history=[]
 for(const k of sequence)u.press(+k)
 let peak=0
 for(let i=0;i<4/dt&&u.current;i++){
    if(!history.includes(u.current))history.push(u.current)
    g.t+=dt
    u.tick(dt)
    hero.root.position.set(p.x,p.y,p.z)
    pose(hero,0,0,g.t)
    if(u.current){
       skillPose(g,u.current)
       peak=Math.max(peak,hero.root.position.y-p.y)
       u.contact()
    }
    for(const l of g.world.people.list)advanceImpact(l,g.space,dt)
    assert.ok(Number.isFinite(hero.hips.position.y))
 }
 assert.equal(u.current,null)
 return {peak,history,count:u.streak}
}
test('All strikes land at several headings and update rates. One move never hits the same person twice',()=>{
 for(const dt of [.025,1/60,1/120])for(const yaw of [0,1.4,3.12,-1.738])for(const m of moves.slice(0,8)){
    const l=person(),g=scene([l])
    g.cam.yaw=yaw
    Object.assign(l,walk(g.player,yaw,[0,1.21,1.396,1.24,2.13,.969,.895,1.27,1.273][m.key]))
    const out=play(g,String(m.key),dt)
    assert.equal(out.count,1,JSON.stringify({id:m.id,yaw,dt}))
    assert.equal(out.history[0].hit.size,1)
    assert.equal(!!out.peak,!!m.air)
    for(let i=0;i<3/dt;i++)advanceImpact(l,g.space,dt)
    assert.equal(l.impact,null)
 }
})
test('Three quick sequences can land three separate hits. Buffered punches alternate and the queue caps at two',()=>{
 for(const keys of ['113','165','124'])for(const dt of [.025,1/60,1/120]){
    const g=scene([person(-1.12)])
    const {history,count}=play(g,keys+'9',dt)
    assert.equal(history.map(v=>v.m.key).join(''),keys)
    if(keys==='113')assert.deepEqual(history.map(v=>v.side),[1,-1,1])
    assert.equal(count,3,keys+' dt '+dt)
 }
})
test('No contact across a wall, parked vehicle, storey, out of reach or behind the player',()=>{
 const wall={x:0,z:-.483,w:4,d:.073,h:2.13}
 for(const i of '12345678'){
    const g=scene([person(-.972)],[wall])
    assert.equal(play(g,i).count,0)
    assert.ok(g.player.z>-.15)
    const road=scene([person(-1.31)])
    road.space.setVehicles([{x:0,z:-.706,yaw:Math.PI/2,type:'scooter'}])
    assert.equal(play(road,i).count,0,i)
    const storey=scene([person()])
    storey.space.floor=(x,z)=>z<-.74?3.7:.061
    assert.equal(play(storey,i).count,0)
    assert.equal(play(scene([person(-3.65)]),i).count,0)
    if(!moves[+i-1].sweep)assert.equal(play(scene([person(.8)]),i).count,0)
 }
})
test('Spinning and low kicks sweep a group. Prone and recovering NPCs are excluded',()=>{
 for(const k of ['3','7']){
    const targets=[person(-1.07),person(-.586,-.858),person(-.84,.702)]
    const out=play(scene(targets),k)
    assert.equal(out.history[0].hit.size,3)
    const l=person(-1.069)
    l.grace=1
    assert.equal(play(scene([l]),k).count,0)
    l.grace=0
    const g=scene([l])
    play(g,k)
    assert.equal(l.impact.stage,'ground')
    const count=g.skills.streak
    assert.equal(play(g,'1').count,count)
 }
})
test('Directional rolls stop at walls, and flying moves respect headroom and drop-offs',()=>{
 const wall={x:.96,z:0,w:.042,d:3,h:2.21}
 const g=scene([person()],[wall])
 g.keys.add('KeyD')
 assert.equal(play(g,'9').count,0)
 assert.ok(g.player.x>.53&&g.player.x<.62&&Math.abs(g.player.z)<1e-5)
 const ceiling={x:0,z:0,w:8,d:8,h:3.92,bottom:1.951}
 const out=play(scene([],[ceiling]),'4')
 assert.ok(out.peak>0&&out.peak<.124,String(out.peak))
 const rim=scene()
 rim.space.floor=(x,z)=>z<-1?-2.64:.061
 play(rim,'9')
 assert.ok(dist(rim.player,plan.spawn)<=1.001)
})
test('No buffered attack survives a camera, activity or world transition',()=>{
 const g=scene([person()]),u=g.skills
 for(const why of ['tray','seat']){
    g.life[why]=true
    u.press(1);assert.equal(u.current,null)
    g.life[why]=false
 }
 u.press(1);u.press(2);u.press(3)
 assert.equal(u.queue.length,2)
 g.inPhoto=true
 u.tick(.025);assert.ok(!u.current&&!u.queue.length)
 g.inPhoto=false;g.life.allowed=false
 u.press(3);assert.equal(u.current,null)
 g.life.allowed=true;u.press(3);u.reset()
 assert.ok(!u.current&&!u.queue.length&&!u.streak)
})
