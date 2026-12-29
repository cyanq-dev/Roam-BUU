import test from 'node:test'
import assert from 'node:assert/strict'
import {makePlan,CAMPUSES} from '../src/places.js'
import {dist,wrap,aim} from '../src/math.js'
import {sportsFor,nearBadminton,modes,trackKey,RaceSim} from '../src/sports-plan.js'
import {Football} from '../src/football.js'
import {PenaltySeries,keeperBlocks} from '../src/spot-kicks.js'
import {ShuttleMatch,flight,shuttleAt} from '../src/shuttle.js'
import {dimensions,surfacePoint} from '../src/viewport.js'
import {Notebook} from '../src/progress.js'

const plans=CAMPUSES.map((_,i)=>makePlan(i))
const places=plans.map(p=>sportsFor(p))
const courses=places.flatMap(s=>s.courses)
const pitches=plans.flatMap(p=>p.sports.filter(t=>!t.noBall&&['football','track'].includes(t.kind)))

test('touch rotation maps the entire rendered rectangle, including inset controls',()=>{
   assert.deepEqual(dimensions(390,844,true),{width:844,height:390,turned:true,touch:true})
   assert.equal(dimensions(390,844,false).turned,false)
   assert.equal(dimensions(844,390,true).turned,false)
   const el={getBoundingClientRect:()=>({left:270,right:370,top:30,width:100,height:210})}
   assert.deepEqual(surfacePoint({clientX:350,clientY:71},el,true),{x:41,y:20,width:210,height:100})
   assert.deepEqual(surfacePoint({clientX:350,clientY:71},el,false),{x:80,y:41,width:100,height:210})
})
test('eight campuses, nine routes, five pitches and six individually addressable painted badminton courts',()=>{
   assert.deepEqual(places.map(s=>s.courses.length),[1,1,1,1,2,1,1,1])
   assert.equal(pitches.length,5)
   assert.deepEqual(places.map(s=>s.courts.length),[1,1,1,1,6,1,1,1])
   assert.equal(places.flatMap(s=>s.courts).filter(c=>c.native).length,6)
   for(const {courts} of places)for(const q of courts)assert.equal(nearBadminton(courts,q),q)
   for(const c of courses){
      assert.ok(c.length>30&&c.width>2)
      assert.equal(dist(c.at(0),c.start),0)
      if(c.oval)assert.ok(dist(c.start,c.at(c.length))<1e-6)
      else assert.ok(Math.abs(dist(c.start,c.at(c.length))-c.length)<1e-6)
      for(let j=0;j<c.length;j+=.37){
         const a=c.at(j),b=c.at(j+.01)
         assert.ok(Math.abs(dist(a,b)-.01)<1e-4)
         assert.ok(Math.abs(wrap(aim(a,b)-a.yaw))<.003)
      }
   }
})

function run(c,id,fast,dt=1/60){
   const a=new RaceSim(c,id)
   for(let i=0;i<120/dt&&!a.finished;i++){
      const pad=a.pads[a.split]
      a.advance(dt,{forward:1,x:pad?(pad.side-a.side)*3:0,fast})
      assert.ok(a.energy>=0&&a.energy<=1&&Math.abs(a.side)<=a.edge)
      if(a.elapsed<=0)assert.equal(a.metres,0)
   }
   assert.equal(a.metres,c.length)
   assert.equal(a.finished,true)
   const t=a.elapsed
   a.advance(1,{forward:1})
   assert.equal(a.elapsed,t)
   return a
}
test('all 36 classes can win, collect every boost, finish once and maintain frame-rate independence',()=>{
   for(const c of courses)for(const {id} of modes){
      const Boost=run(c,id,true)
      const slow=run(c,id,false)
      assert.equal(Boost.hits,Boost.pads.length)
      assert.equal(Boost.rank,1)
      assert.ok(Boost.elapsed<slow.elapsed)
      assert.ok(Math.abs(run(c,id,true,1/30).elapsed-Boost.elapsed)<.3)
   }
})
test('braking stops a vehicle, and pacers still finish when the player stops',()=>{
   const r=new RaceSim(courses[0],'car')
   for(let i=0;i<241;i++)r.advance(1/60,{forward:1})
   const m=r.metres
   assert.ok(m>0)
   for(let i=0;i<1250;i++)r.advance(1/60,{fast:true,brake:true})
   assert.equal(r.speed,0)
   assert.equal(r.rank,3)
   assert.ok(!r.finished&&r.metres>m)
})

function kick(a,x,y,power=.7){
   a.aim(x*a.b.goalW,y*a.b.gh)
   a.hold()
   a.step(power/1.04)
   a.release()
   let action
   for(let n=0;n<180;n++){
      action=a.step(1/45)
      if(action==='end'||action==='next')return action
   }
   throw new Error('shot did not terminate')
}
test('each pitch supports goals, saves, misses and a five-shot result',()=>{
   for(const t of pitches){
      const a=new PenaltySeries(new Football(t))
      a.hold();a.step(.2);a.cancel()
      assert.equal(a.phase,'aim');assert.equal(a.power,0)
      kick(a,-.4,.48)
      assert.equal(a.history[0],'goal')
      assert.equal(kick(a,0,.42),'next')
      kick(a,.57,1.13)
      kick(a,0,.5)
      assert.equal(kick(a,-.57,1.17),'end')
      assert.equal(a.phase,'done')
      assert.equal(a.history.length,5)
      assert.ok(a.history.includes('out'))
      assert.ok(a.points>0&&a.points<5)
      const b=new PenaltySeries(new Football(t))
      kick(b,0,.48)
      assert.equal(b.history[0],'save')
      const c=new PenaltySeries(new Football(t))
      kick(c,-.5,.48)
      assert.equal(c.history[0],'post')
   }
   assert.ok(keeperBlocks({x:0,y:1},{x:0,y:0,tilt:0,reach:0}))
})
test('the shot number advances only after its result is cleared',()=>{
   const s=new PenaltySeries(new Football(pitches[0]))
   for(let i=1;i<=5;i++){
      assert.equal(s.attempt,i)
      s.hold();s.step(.68);s.release()
      for(let j=0;j<152&&s.phase!=='result';j++)s.step(1/60)
      assert.equal(s.phase,'result')
      assert.equal(s.attempt,i)
      for(let j=0;j<70&&s.phase==='result';j++)s.step(1/60)
   }
   assert.equal(s.phase,'done');assert.equal(s.attempt,5)
})
test('shuttle flight is continuous and lands at its predicted point with air drag',()=>{
   for(const type of ['clear','smash','serve','drop'])for(const side of [-1,1]){
      const p={x:.51,y:type==='smash'?2.38:1.14,z:side*3.7}
      const f=flight(p,{x:-2.5,z:-side*(type==='drop'?1.53:5.89)},type,side)
      const start=shuttleAt(f,0),end=shuttleAt(f,f.time)
      assert.ok(dist(p,start)<1e-8&&Math.abs(p.y-start.y)<1e-8)
      assert.ok(dist(end,f.end)<1e-6&&Math.abs(end.y-.11)<1e-6)
      assert.ok(Math.abs(end.vz)<Math.abs(start.vz))
   }
})
test('shuttle clears, drops, smashes and unattended games resolve at five, with no phantom points',()=>{
   for(const kind of ['clear','drop','smash',null]){
      const m=new ShuttleMatch()
      const seen=new Set()
      for(let i=0;i<9500;i++){
         if(m.phase==='serve'&&m.server===1)m.command('clear')
         else if(kind&&m.canHit)m.command(kind)
         const mine=m.incoming
         const event=m.update(1/48)
         if(mine&&event)seen.add(event)
         if(event==='end')break
      }
      assert.equal(m.phase,'done')
      if(kind){
         assert.ok(seen.has(kind));assert.equal(m.you,5);assert.ok(m.best>1)
      }else assert.equal(m.them,5)
      const before=m.them+m.you
      m.command('serve');m.update(.5)
      assert.equal(m.them+m.you,before)
   }
})
test('badminton line calls, net faults and early presses are decided by the simulation',()=>{
   const m=new ShuttleMatch()
   m.command('clear');m.update(.01)
   m.command('smash');assert.equal(m.queued,null)
   m.flight=flight({x:0,y:.63,z:.46},{x:0,z:-4},'smash',1)
   m.ball=shuttleAt(m.flight,0)
   for(let i=0;i<80&&m.phase==='play';i++)m.update(.01)
   assert.match(m.message,/触网/);assert.equal(m.them,1)
   m.next(-1);m.phase='play'
   m.flight=flight({x:0,y:1.9,z:-4},{x:3.6,z:4},'clear',-1)
   m.ball=shuttleAt(m.flight,0)
   for(let i=0;i<300&&m.phase==='play';i++)m.update(.01)
   assert.match(m.message,/出界/);assert.equal(m.you,1)
})
test('score export and import keep separate fastest times, best scores and filter invalid data',()=>{
   const b=new Notebook(),prior=new Notebook()
   let count=0
   for(const [i,p] of plans.entries()){
     for(const c of places[i].courses)for(const m of modes){
       b.data.records[trackKey(p,c.index,m.id)]=++count
     }
   }
   assert.equal(count,36)
   Object.assign(b.data.records,{'bsh:badminton':5,'bsh:shuttleWins':11,'ft:rally':38,'bsh:shootout':4,'phy:shootout':7,'gtbl:shootout':3,'by:race:0:car':28})
   Object.assign(prior.data.records,{'bsh:track:0:foot':.93,'bsh:shootout':5})
   prior.merge(b.backup())
   const r=prior.data.records
   assert.equal(Object.keys(r).filter(k=>k.includes(':track:')).length,count)
   assert.equal(r['bsh:track:0:foot'],.93)
   assert.equal(r['bsh:shootout'],5)
   assert.equal(r['bsh:shuttleWins'],11)
   assert.equal(r['ft:rally'],38)
   assert.equal(r['by:race:0:car'],28)
   assert.equal(r['phy:shootout'],undefined)
   assert.equal(r['gtbl:shootout'],undefined)
})
