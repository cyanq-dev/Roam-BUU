import test from 'node:test'
import assert from 'node:assert/strict'
import {CAMPUSES,makePlan} from '../src/places.js'
import {sportsFor,RaceSim,trackKey} from '../src/sports-plan.js'
import {rideModes} from '../src/bike-battle.js'
import {Sparring} from '../src/sparring.js'
import {SkyCourse} from '../src/sky-course.js'
import {Notebook} from '../src/progress.js'
import {actionKey,challenges,starTotal,allStars,shardKey,shardCount,recordRun,trails} from '../src/challenge-plan.js'

const plans=CAMPUSES.map((_,i)=>makePlan(i))
const courses=plans.flatMap(p=>sportsFor(p).courses)
const bikes=['bicycle','scooter']
function ride(course,mode,difficulty,defend=true,steer=true,rate=60){
 const s=new RaceSim(course,mode,difficulty)
 const p=s.battle.riders[0]
 assert.equal(s.kick(1),false)
 let cooldown=0,taken=0
 while(!s.finished&&s.elapsed<145){
    const pad=s.pads[s.split],warn=s.battle.alert
    if(warn&&defend&&warn.ratio<.72)s.kick(warn.side)
    s.advance(1/rate,{x:steer&&pad?(pad.side-s.side)*4:0,fast:true,forward:1})
    if(p.taken!==taken){
       assert.ok(s.elapsed>=cooldown)
       cooldown=s.elapsed+1.57;taken=p.taken
       assert.ok(p.stun>0)
    }
    for(const a of s.battle.riders){
       assert.ok(Number.isFinite(a.m)&&Math.abs(a.side)<=s.edge+1e-6)
       assert.ok(a.speed>=0)
    }
 }
 assert.equal(s.finished,true)
 assert.equal(s.kick(-1),false)
 return s
}
test('36 bike races can be won by steering, boosting and timing the correct side',()=>{
 assert.equal(courses.length,9)
 let counters=0,fights=0
 for(const c of courses)for(const type of bikes)for(const mode of rideModes.slice(1)){
    const s=ride(c,type,mode.id)
    assert.equal(s.rank,1,c.name+' / '+type+' / '+mode.id)
    counters+=s.battle.riders[0].counters;fights+=s.battle.mutual
 }
 assert.ok(counters>10)
 assert.ok(fights>0)
})
test('ignoring warnings gets punished, immunity prevents repeated knockback',()=>{
 let hits=0,losses=0
 for(const c of courses)for(const type of bikes){
    const s=ride(c,type,'expert',false,false)
    hits+=s.battle.riders[0].taken
    if(s.rank>1)losses++
 }
 assert.ok(hits>=14)
 assert.ok(losses>9)
})
test('all three modes have separate records and classic remains a non-contact time trial',()=>{
 const p=plans[0]
 for(const type of bikes){
    const keys=rideModes.map(d=>trackKey(p,0,type,d.id))
    assert.equal(keys[0],p.id+':track:0:'+type)
    assert.equal(new Set(keys).size,3)
 }
 for(const [mode,difficulty] of [['foot','duel'],['car','expert'],['bicycle','classic'],['scooter','unknown']]){
    const s=new RaceSim(courses[0],mode,difficulty)
    assert.equal(s.battle,undefined);assert.equal(s.kick(-1),false)
 }
})
test('a blocked line of contact prevents both the player and AI from landing kicks',()=>{
 const s=new RaceSim(courses[0],'bicycle','expert')
 s.clearShot=()=>false
 for(let i=0;i<12*60;i++){
    if(s.battle.alert)s.kick(s.battle.alert.side)
    s.advance(1/60,{forward:1})
 }
 assert.ok(s.battle.riders.some(a=>a.attacks))
 assert.ok(s.battle.riders.every(a=>!a.hits&&!a.taken))
})
test('bike simulation and sparring have fixed-step outcomes at 20/30/60/120 fps',()=>{
 const run=rate=>{
    const r=ride(courses[0],'bicycle','duel',false,false,rate)
    const m=new Sparring()
    for(let i=0;i<10*rate;i++)m.advance(1/rate,{x:.35})
    return [r.rank,r.elapsed,r.battle.riders.map(a=>[a.hits,a.taken]),m.left,m.players.map(a=>[a.x,a.points])]
 }
 for(const fps of [20,30,120])assert.deepEqual(run(fps),run(60))
})
test('sparring ignores attacks during countdown and awards a point only once per strike',()=>{
 const m=new Sparring()
 m.input(4);m.advance(2)
 assert.equal(m.players[0].action,null)
 m.advance(.51);m.players[0].x=0;m.players[1].x=1.12
 m.input(1);m.advance(.3)
 assert.equal(m.players[0].points,1)
 m.advance(.1)
 assert.equal(m.players[0].points,1)
})
test('defence requires timing, a perfect block opens a bonus counter',()=>{
 const m=new Sparring()
 m.advance(2.52)
 const [a,b]=m.players
 a.x=-.51;b.x=.51
 m.input(10);m.attack(b,1)
 m.advance(.2)
 assert.equal(m.blocks,1)
 assert.ok(a.perfect>0)
 assert.equal(b.points,0)
 m.input(2);m.advance(.25,{x:1})
 assert.equal(m.counters,1)
 assert.equal(a.points,3)
})
test('a roll avoids a hit, missing the dodge gives the CPU points and repeated tactics get blocked',()=>{
 const m=new Sparring()
 m.advance(2.52)
 const [a,b]=m.players
 a.x=-.45;b.x=.45
 m.input(9);m.attack(b,1)
 m.advance(.205)
 assert.equal(m.dodges,1)
 m.advance(68)
 assert.equal(m.ended,true)
 assert.equal(b.points,12)
 const n=new Sparring()
 n.advance(2.52)
 n.players[0].x=-.5;n.players[1].x=.5
 n.players[0].last=1;n.players[0].repeat=2
 n.input(1);n.advance(.223)
 assert.equal(n.players[0].points,0)
 assert.equal(n.event,'block')
})
test('air routes clear buildings, missed rings retry and the centre line gives the bonus',()=>{
 for(const p of plans){
    const a=new SkyCourse(p.bounds,p.index)
    const block={...a.at(),h:64,ex:7,ez:8}
    const high=new SkyCourse(p.bounds,p.index,[block])
    assert.ok(high.at(0,0,-6).y>=68)
    a.advance(3,{x:1,forward:1})
    assert.equal(a.passed,0)
    assert.equal(a.missed,1)
    assert.ok(a.gap>0)
    for(let n=0;n<60*60&&a.next;n++){
       const dx=a.next.side-a.side,dy=a.next.height-a.height
       a.advance(1/60,{x:Math.abs(dx)>.41?Math.sign(dx):0,brake:dy>.31,down:dy<-.31,forward:a.gap>6||a.error<1})
    }
    assert.equal(a.passed,10)
    assert.equal(a.centres,10)
    assert.equal(a.missed,1)
 }
})
test('all 96 stars, 40 street shards and race records round-trip, spoofed totals are ignored',()=>{
 const book=new Notebook()
 const g={catalog:book.data,settings:book.settings,book}
 for(const plan of plans){
    g.plan=plan
    for(const {kind} of challenges){
       recordRun(g,kind,3,572);recordRun(g,kind,1,500)
       assert.equal(g.catalog.records[actionKey(plan.id,kind,'best')],572)
    }
    for(let i=0;i<5;i++)g.catalog.records[shardKey(plan.id,i)]=1
    for(const d of rideModes)g.catalog.records[trackKey(plan,0,'scooter',d.id)]=21.34
 }
 assert.equal(g.settings.trail,1)
 const data=JSON.parse(book.backup())
 data.records['bsh:action:spar:stars']=4
 data.records['xyl:roam:shard:4']=2
 data.records['other:action:air:stars']=3
 const copy=new Notebook()
 copy.merge(JSON.stringify(data))
 assert.equal(allStars(copy.data.records),93)
 assert.equal(shardCount(copy.data.records,'xyl'),4)
 copy.merge(book.backup())
 assert.equal(allStars(copy.data.records),trails.at(-1).cost)
 for(const p of plans){
    assert.equal(starTotal(copy.data.records,p.id),12)
    assert.equal(shardCount(copy.data.records,p.id),5)
    for(const d of rideModes)assert.equal(copy.data.records[trackKey(p,0,'scooter',d.id)],21.34)
 }
})
