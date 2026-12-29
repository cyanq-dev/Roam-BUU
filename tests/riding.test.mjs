import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {student,pose} from '../src/people.js'
import {Skills} from '../src/skills.js'
import {riderPose} from '../src/riding.js'
import {bicycle,bar} from '../src/bicycle.js'
import {refreshVehicle} from '../src/vehicles.js'
import {Collision,drive} from '../src/physics.js'
import {advanceImpact,strike} from '../src/impact.js'
import {walk,HALF} from '../src/math.js'

const modes=['scooter','bicycle']
const hero=student()
hero.root.scale.setScalar(1)
for(const l of hero.limbs){
 l.wrist=new Group()
 l.wrist.fist={};l.wrist.relaxed={}
 l.fore.add(l.wrist);l.wrist.position.y=-.269
}
const plan={bounds:{x:0,z:0,w:85,d:85},spawn:{x:0,z:0}}
const road=(type,yaw=0,speed=0,blocks=[])=>{
 const v={type,x:0,z:0,speed,yaw,steer:0,root:new Group(),bars:new Group(),wheels:[],
    crank:new Group(),crankAngle:.33,pedals:[],pedalling:true}
 const g={hero,t:0,active:true,cam:{yaw:yaw+Math.PI},space:new Collision(plan,blocks),
    player:{ride:v,x:0,y:.062,z:0,yaw},world:{people:{list:[]}},life:{allowed:false},audio:{noise(){},tone(){}}}
 g.skills=new Skills(g)
 return g
}
const point=(v,n)=>v.root.worldToLocal(n.getWorldPosition(new Vector3()))
function npc(g,right,ahead=0){
 const v=g.player.ride
 const l={...walk(walk(v,v.yaw+HALF,right),v.yaw,ahead),yaw:v.yaw,a:{root:{scale:{x:1}}}}
 g.world.people.list.push(l)
 return l
}
function step(g,dt){
 const v=g.player.ride,u=g.skills
 g.t+=dt
 assert.equal(u.tick(dt),false)
 const before={x:v.x,z:v.z,yaw:v.yaw,speed:v.speed}
 Object.assign(v,walk(v,v.yaw,v.speed*dt))
 strike(g.world.people.list,before,v,dt,g.space)
 Object.assign(g.player,{x:v.x,z:v.z,yaw:v.yaw})
 refreshVehicle(v,dt)
 pose(hero,0,v.speed,g.t,'ride',v.steer)
 riderPose(g,v,u.rideKick)
 u.contact()
}
test('Riding contacts follow the chosen leg at all headings, including reverse, without changing travel',()=>{
 for(const mode of modes)for(const side of [-1,1])for(const yaw of [0,.84,-2.67,Math.PI])
 for(const dt of [.025,1/60,1/120])for(const speed of [0,-2.7,mode==='scooter'?13.6:8.2]){
    const g=road(mode,yaw,speed),u=g.skills,v=g.player.ride
    const l=npc(g,1.15*side,speed*.313),other=npc(g,-1.15*side,speed*.313)
    u.kick(side)
    const attack=u.rideKick
    while(u.rideKick)step(g,dt)
    assert.equal(u.streak,1,JSON.stringify({mode,side,yaw,dt,speed}))
    assert.ok(attack.hit.has(l)&&!other.impact)
    assert.equal(l.impact.skill,side<0?'rideLeft':'rideRight')
    assert.ok(l.impact.vy>0&&(l.impact.vx*Math.cos(yaw)+l.impact.vz*Math.sin(yaw))*side>4.15)
    assert.equal(v.speed,speed)
    for(let i=0;i<230&&l.impact;i++)advanceImpact(l,g.space,1/70)
    assert.ok(!l.impact&&l.grace>0)
 }
})
test('Miss the far side, front and rear. Respect walls, parked vehicles, floors, grace and existing crashes',()=>{
 for(const mode of modes){
   for(const block of [null,'wall','vehicle','floor']){
      const g=road(mode,0,0,block==='wall'?[{x:.663,z:0,w:.05,d:3,h:3}]:[])
      if(block==='vehicle')g.space.setVehicles([{type:'scooter',x:.684,z:0,yaw:0}])
      if(block==='floor')g.space.floor=x=>x>.7?2:.061
      if(block)npc(g,1.1)
      for(const [x,z] of [[-1,0],[1.72,0],[0,.91],[.85,1.095],[.85,-1.15]])npc(g,x,z)
      const saved=npc(g,1.08),busy=npc(g,.91)
      busy.impact={stage:'air',skill:'collision'};saved.grace=.955
      g.skills.kick(1)
      while(g.skills.rideKick)step(g,.025)
      assert.equal(g.skills.streak,0,block||'miss')
      assert.equal(busy.impact.skill,'collision')
   }
   const g=road(mode,0,7.1)
   const l=npc(g,.513,2.19)
   g.skills.kick(1)
   while(g.skills.rideKick)step(g,.025)
   assert.ok(l.impact&&!l.impact.skill&&!g.skills.streak)
 }
})
test('Each action selects a single person, a second action can be buffered, and cancellation clears both',()=>{
 for(const mode of modes){
    const g=road(mode),u=g.skills
    const l=npc(g,-1.12),overlap=npc(g,-1.14),r=npc(g,1.14)
    u.kick(-1);u.kick(1);u.kick(-1)
    assert.equal(u.nextKick,1)
    while(u.rideKick)step(g,.014)
    assert.equal(u.streak,2)
    assert.ok(!!l.impact!==!!overlap.impact&&r.impact)
    u.kick(1);u.kick(-1);u.reset()
    assert.ok(!u.rideKick&&!u.nextKick&&!u.streak&&!u.feedback)
    u.kick(-1);g.inPhoto=true;u.tick(.02)
    assert.ok(!u.rideKick&&!u.nextKick)
    g.inPhoto=false
    g.active=false;u.kick(1);assert.ok(!u.rideKick)
    g.active=true
    for(const state of ['flying','hoops','race','room','inPhoto','taking']){
       g[state]=true;u.kick(-1);assert.ok(!u.rideKick);g[state]=false
    }
    g.player.ride={type:'car'};u.kick(-1);assert.ok(!u.rideKick)
    g.player.ride=null;u.kick(-1);assert.ok(!u.rideKick)
 }
})
test('Moving bicycle pedals stay level and meet the shoes, including the support leg and the return',()=>{
 const g=road('bicycle',.712,5.45),v=g.player.ride
 v.color=0x10aabb
 bicycle(v)
 for(const s of [-1,1]){
    v.steer=s*.65
    g.skills.kick(s)
    for(let i=0;i<105;i++){
       step(g,1/105)
       for(const l of hero.limbs){
          const foot=point(v,l.foot),pedal=point(v,v.pedals[l.s>0?1:0])
          assert.ok(Number.isFinite(foot.y)&&foot.y>.16)
          if(!g.skills.rideKick||l.s!==s){
             const target=pedal.clone().add(new Vector3(0,.126,.102))
             assert.ok(foot.distanceTo(target)<.0001)
          }else if(i===33)assert.ok(foot.x*s>.935)
          const wrist=point(v,l.wrist)
          const grip=new Vector3(l.s*bar.x,0,bar.sweep+.069).applyQuaternion(v.bars.quaternion)
          grip.add(v.bars.position);grip.y+=.032
          assert.ok(wrist.distanceTo(grip)<.036,wrist.distanceTo(grip))
       }
    }
 }
 const a=v.crankAngle
 v.pedalling=false;step(g,.02)
 assert.equal(v.crankAngle,a)
})
test('Pedal bicycle has its own acceleration, coasting and brake response',()=>{
 const g=road('bicycle'),v=g.player.ride
 for(let i=0;i<150;i++)drive(v,1,0,false,.02,g.space)
 assert.equal(v.speed,8.2)
 assert.equal(v.pedalling,true)
 drive(v,0,0,false,.02,g.space)
 assert.ok(v.speed<8.2&&v.speed>8&&!v.pedalling)
 for(let i=0;i<35;i++)drive(v,1,0,true,.02,g.space)
 assert.equal(v.speed,0)
 assert.equal(v.pedalling,false)
})
