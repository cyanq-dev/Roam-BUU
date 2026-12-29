import test from 'node:test'
import assert from 'node:assert/strict'
import {createSoccer,passTarget,advanceSoccer,soccerInput,choosePlayer,TICK} from '../src/robot-soccer.js'
import {FIELD as f} from '../src/robot-field.js'
import {recordAction,beginReview,advanceReview} from '../src/robot-replay.js'
import {Notebook} from '../src/progress.js'
import {booster,showcase,animateBooster} from '../src/booster.js'
import {Box3,Vector3} from 'three'
import robots from '../assets/booster.json' with {type:'json'}

const neutral={x:0,z:0,fast:false}
const types=['K1','T2']
function start(opts){
 const s=createSoccer(opts)
 advanceSoccer(s,.08,{x:1,z:0,fast:false})
 advanceSoccer(s,TICK,neutral)
 assert.equal(s.phase,'live');assert.equal(s.owner,s.control)
 return s
}
test('M-field, selectable independent squads, keeper and outfield formation',()=>{
 assert.deepEqual([f.length,f.width,f.line,f.circle,f.penalty,f.corner],[14,9,.05,1.5,2,.5])
 for(const size of [3,5])for(const home of types)for(const away of types){
    const s=createSoccer({home,away,size})
    assert.equal(s.players.length,2*size)
    for(const t of s.teams){
       assert.equal(t.filter(p=>p.keeper).length,1)
       assert.equal(new Set(t.map(p=>p.number)).size,size)
       for(const p of t){
          assert.ok(Math.abs(p.x)<7&&Math.abs(p.z)<4.5)
          assert.equal(p.type,p.team?away:home)
       }
    }
    assert.equal(s.owner,null);assert.equal(s.setPlay.taker,s.control)
    assert.equal(s.ball.x,0);assert.equal(s.ball.z,0)
 }
})
test('The wide players keep their lanes on both teams as the striker presses',()=>{
 for(const type of types){
    const s=createSoccer({size:5,home:type,away:type})
    soccerInput(s,'KeyE')
    advanceSoccer(s,.65)
    for(const t of s.teams){
       assert.ok(t[2].z*t[2].dir < -1.45)
       assert.ok(t[3].z*t[3].dir > 1.45)
    }
 }
})
test('Both robot assets retain the physical dimensions, joint order and seven finite motion clips',()=>{
 const resources=new Set(),g={own:o=>{resources.add(o);return o}}
 for(const type of types){
    const r=booster(g,type)
    assert.equal(r.bones.length,type==='K1'?23:32)
    assert.equal(r.mesh.geometry,booster(g,type).mesh.geometry)
    assert.equal(robots[type].bones.filter(b=>b.parts.length).length,r.bones.length)
    for(const gait of ['idle','run','walk','step','pivot','back','demo']){
       const {a,count}=r.d.clips[gait]
       assert.ok(a.every(Number.isFinite)&&Number.isInteger(count)&&count>0)
       for(let j=0;j<=8;j++){
          if(gait==='demo')showcase(r,count*j/400)
          else animateBooster(r,.03,{gait,speed:1.6,mirror:j%2===0})
          r.root.updateMatrixWorld(true)
          assert.ok(r.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
       }
    }
    showcase(r,0);r.root.updateMatrixWorld(true)
    r.mesh.computeBoundingBox()
    const bounds=new Box3().copy(r.mesh.boundingBox).applyMatrix4(r.mesh.matrixWorld)
    const h=bounds.getSize(new Vector3()).y
    assert.ok(Math.abs(h-r.height)<.06,type+' '+h)
    assert.ok(Math.abs(bounds.min.y)<.024)
 }
 for(const o of resources)o.dispose()
})
test('Direction and tap switch outfield players, queue a pass, take over receiver on release',()=>{
 const s=start({size:5}),upper={x:0,z:-1}
 assert.equal(choosePlayer(s,0),false)
 assert.equal(choosePlayer(s,7),false)
 assert.equal(choosePlayer(s,3),true)
 soccerInput(s,'KeyQ',true,{x:0,z:-1})
 assert.notEqual(s.control,3)
 choosePlayer(s,1)
 const target=passTarget(s,s.players[1],upper)
 assert.equal(target.number,7)
 soccerInput(s,'KeyE',true,upper)
 advanceSoccer(s,.14,neutral)
 assert.equal(s.control,target.id)
 assert.equal(s.ball.target,target.id);assert.equal(s.owner,null)
 assert.equal(s.stats[0].passes,1)
 advanceSoccer(s,.72,neutral)
 assert.equal(s.owner,target.id)
 assert.equal(s.stats[0].completed,1)
})
test('Through pass leads the receiver, with no duplicate action on key release',()=>{
 function trial(key){
    const s=createSoccer()
    soccerInput(s,key,true,neutral);soccerInput(s,key,false)
    advanceSoccer(s,.135)
    assert.equal(s.stats[0].passes,1)
    assert.equal(s.control,2)
    return s.ball
 }
 const a=trial('KeyE'),b=trial('KeyF')
 assert.ok(b.vy>a.vy&&b.vx>a.vx)
 assert.equal(b.kind,'through')
})
test('Releasing a held shot launches faster and higher, then clears charge',()=>{
 function trial(seconds){
    const s=createSoccer()
    soccerInput(s,'Space')
    advanceSoccer(s,seconds)
    soccerInput(s,'Space',false,{x:1,z:-1})
    advanceSoccer(s,.192)
    assert.equal(s.stats[0].shots,1);assert.equal(s.charge,null)
    assert.ok(s.ball.vz<0);return s.ball
 }
 const tap=trial(.01),hold=trial(.56)
 assert.ok(hold.vx>tap.vx+3&&hold.vy>tap.vy)
})
test('Tackling has a range and recovery. Possession transfers to the tackler',()=>{
 const s=start(),p=s.players[1],o=s.teams[1][1]
 s.owner=o.id;s.guard=0;o.x=.35;o.z=0;s.ball.x=.04
 soccerInput(s,'KeyE')
 advanceSoccer(s,TICK)
 assert.equal(s.owner,p.id);assert.equal(s.stats[0].tackles,1)
 assert.ok(o.stun>0&&p.cool>0)
 const far=start()
 far.owner=o.id;far.guard=0;far.ball.x=2.44
 soccerInput(far,'KeyE')
 advanceSoccer(far,.02)
 assert.notEqual(far.owner,1)
})
function loose(cfg,last=0){
 const s=start()
 s.owner=null;s.last=last;s.restriction=null
 Object.assign(s.ball,cfg)
 return s
}
test('Goals at both ends require the whole ball, count once and restart on the other team',()=>{
 for(const sign of [-1,1]){
    const scoring=sign<0?1:0
    const s=loose({x:7*sign,z:.48,vx:3*sign,shot:true},scoring)
    advanceSoccer(s,.02);assert.equal(s.phase,'live')
    advanceSoccer(s,.08);assert.equal(s.phase,'goal')
    advanceSoccer(s,2.3)
    assert.equal(s.score[scoring],1)
    assert.equal(s.setPlay.team,1-scoring)
    assert.equal(s.owner,null)
    assert.equal(s.phase,'kickoff')
    assert.equal(s.ball.x,0)
 }
})
test('Five-a-side red kick-offs can play out through the back or either wing',()=>{
 const targets=new Set()
 for(let previous=0;previous<3;previous++){
    const s=start({size:5})
    s.score[0]=previous;s.owner=null;s.restriction=null
    Object.assign(s.ball,{x:7,z:.4,vx:3,shot:true})
    advanceSoccer(s,4.03)
    assert.equal(s.score[0],previous+1)
    assert.equal(s.ball.kind,'pass')
    assert.equal(s.stats[1].passes,1)
    targets.add(s.players[s.ball.target].slot)
 }
 assert.deepEqual(targets,new Set([2,3,4]))
})
test('Keeper saves, post rebound, overbar, corner and sideline restarts',()=>{
 const keeper=loose({x:5.69,z:0,vx:11,shot:true})
 advanceSoccer(keeper,.12)
 assert.equal(keeper.stats[1].saves,1);assert.equal(keeper.owner,3)
 const post=loose({x:6.843,z:f.goal/2+f.post,vx:8,shot:true})
 advanceSoccer(post,.029)
 assert.ok(post.ball.vx<0);assert.equal(post.score[0],0)
 for(const [b,last,name,team] of [
    [{x:6.97,vx:8,y:2.1,z:.12},0,'球门球',1],
    [{x:6.97,vx:8,z:1.83},1,'角球',0],
    [{z:4.47,vz:5,x:-2},1,'边线球',0]]){
    const s=loose(b,last)
    advanceSoccer(s,.081)
    assert.equal(s.phase,'restart');assert.ok(s.text.endsWith(name));assert.equal(s.setPlay.team,team)
    assert.equal(s.owner,null)
    assert.deepEqual(s.score,[0,0])
 }
})
test('Full matches are reproducible across render rates and finish once, even on a slow phone',()=>{
 for(const size of [3,5]){
    function play(fps){
       const s=createSoccer({size,home:'T2',away:'K1',duration:90})
       for(let i=0;i<fps*176&&s.phase!=='done';i++){
          advanceSoccer(s,1/fps)
          assert.ok(Number.isFinite(s.ball.x+s.ball.y+s.ball.z))
       }
       assert.equal(s.phase,'done');assert.equal(s.remaining,0)
       assert.ok(s.stats[1].shots>0)
       assert.ok(s.stats.every(t=>t.completed<=t.passes&&t.passes<80))
       const now=s.time;advanceSoccer(s,1);assert.equal(s.time,now)
       return [s.score,s.stats,s.players.map(q=>[q.x,q.z])]
    }
    assert.deepEqual(play(15),play(120))
 }
})
test('Saved squad bests merge per fixture, with invalid records ignored',()=>{
 const a=new Notebook(),b=new Notebook(),key='gtbl:robots:5:T2:K1:180'
 a.data.records[key]=6;a.data.records['gtbl:penalty']=4
 a.data.records['gtbl:robots:4:T2:K1:180']=8
 a.data.records['gtbl:robots:3:K1:T2:90']=99
 b.merge(a.backup())
 assert.equal(b.data.records[key],6)
 assert.equal(b.data.records['gtbl:penalty'],4)
 assert.equal(b.data.records['gtbl:robots:4:T2:K1:180'],undefined)
 assert.equal(b.data.records['gtbl:robots:3:K1:T2:90'],undefined)
})
test('A goal review interpolates a separate buffer and cannot rescore or advance the clock',()=>{
 const s={sim:loose({x:4.28,z:.985,y:.7,vy:.45,vx:9,shot:true})}
 s.sim.teams[1][0].z=-.78
 assert.equal(beginReview(s),false)
 for(let i=0;i<200;i++){advanceSoccer(s.sim,1/60);recordAction(s)}
 assert.deepEqual(s.sim.score,[1,0])
 const before=JSON.stringify(s.sim)
 assert.ok(s.goalClip.length>10&&s.goalClip.length<100)
 assert.equal(beginReview(s),true)
 for(let i=0;i<1000;i++){
    if(advanceReview(s,1/60))break
    assert.ok(s.replay.view.players.every(p=>Number.isFinite(p.x+p.z+p.yaw)))
 }
 assert.equal(s.replay.view.phase,'goal')
 assert.equal(JSON.stringify(s.sim),before)
})
