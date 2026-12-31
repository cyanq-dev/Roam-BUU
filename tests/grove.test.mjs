import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {layout} from './layout.mjs'
import {dist,segmentDistance,contains} from '../src/math.js'
import {pointInside} from '../src/outlines.js'
import {Notebook,STORAGE_KEY} from '../src/progress.js'
import {honorById,repeatStars,titleOf,targetOf} from '../src/honor-list.js'
import {beat,TreePlots} from '../src/planting.js'
import {SharedImpacts} from '../src/shared-impacts.js'
import {Collision} from '../src/physics.js'
import {composition,compositions,checkFrame,findShots,groveKey,groveMax} from '../src/grove-plan.js'
import {CrashWorld} from '../src/crashes.js'
import peaks from '../src/survey-canopy.js'

function book(){
 const m=new Map()
 globalThis.localStorage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}
 return new Notebook()
}

test('Logger counts and titles survive 2.1 saves, backup merge and hundreds beyond the last medal',()=>{
 const old=book(),a=old.honors
 a.add('launch',77);a.select('pin','launch')
 const data=JSON.parse(localStorage.getItem(STORAGE_KEY))
 delete data.honors.counts.logger
 localStorage.setItem(STORAGE_KEY,JSON.stringify(data))
 const n=new Notebook(),h=n.honors,m=honorById.get('logger')
 assert.equal(h.pin,'launch');assert.equal(h.value('launch'),77);assert.equal(h.value('logger'),0)
 assert.deepEqual(m.levels,[1,5,20,50,100])
 const titles=new Set()
 for(const [i,k] of m.levels.entries()){
    h.add('logger',k-h.value('logger'))
    assert.equal(h.rank('logger'),i+1)
    titles.add(titleOf(m,i+1))
 }
 assert.equal(titles.size,5)
 assert.ok(h.select('worn','logger'))
 h.add('logger',136);h.add('plant',5);h.add('grove',2)
 assert.equal(targetOf(m,h.value('logger')),300)
 assert.equal(repeatStars(m,h.value('logger')),2)
 assert.equal(new Notebook().honors.worn,'logger')
 n.data.records[groveKey('bsh')]=351
 const backup=n.backup(),other=book()
 other.merge(backup);other.merge(backup)
 assert.equal(other.honors.value('logger'),236)
 assert.equal(other.honors.value('plant'),5)
 assert.equal(other.honors.value('grove'),2)
 assert.equal(other.data.records[groveKey('bsh')],351)
 const fake=JSON.parse(backup)
 fake.records[groveKey('bsh')]=groveMax+1
 fake.records[groveKey('ft')]=3.5
 other.merge(JSON.stringify(fake))
 assert.equal(other.data.records[groveKey('bsh')],351)
 assert.equal(other.data.records[groveKey('ft')],undefined)
})

test('All 167 crown peaks are separated, within the campus and clear of roads, courses, footprints, sports and original trees',()=>{
 const total=[]
 for(let i=0;i<8;i++){
    const {p,space}=layout(i)
    const added=p.planted.filter(t=>t.canopy)
    assert.equal(added.length,peaks[p.id].length)
    total.push(added.length)
    const indices=new Set(space.blocks.filter(b=>b.tag==='tree'&&b.treeIndex>=0).map(b=>b.treeIndex))
    assert.equal(indices.size,p.planted.length)
    for(const t of added){
       assert.ok(p.yards.some(y=>pointInside(y.ring,t.x,t.z)))
       assert.ok(t.actual.height>=5&&t.actual.radius>1.4)
       assert.ok(!p.buildings.some(b=>pointInside(b.ring,t.x,t.z)))
       assert.ok(!p.sports.some(s=>contains(s,t.x,t.z,.85)))
       assert.ok(!p.roads.some(r=>segmentDistance(t.x,t.z,r.a,r.b)<r.w*.5+.69))
       for(const r of p.races)for(let j=1;j<r.points.length;j++){
          assert.ok(segmentDistance(t.x,t.z,r.points[j-1],r.points[j])>2.32)
       }
       assert.ok(!p.planted.some(o=>o!==t&&dist(t,o)<4.58))
       assert.equal(space.free(t,.22,false),false)
    }
    const world={p,space,crashes:{plots:new TreePlots({p})}}
    const all=findShots(world)
    assert.equal(compositions[p.id].length,6)
    assert.equal(all.length,6,p.id+' lost an authored camera')
    for(const t of all){
       assert.ok(space.free(t.pos,.28),p.id+' '+t.name)
       assert.ok(p.planted[t.index])
    }
    const hidden=space.blocks.find(b=>b.tag==='tree'&&b.treeIndex===all[0].index)
    hidden.broken=true
    assert.equal(findShots(world).length,5)
    assert.ok(!findShots(world).some(q=>q.index===all[0].index))
 }
 assert.deepEqual(total,[50,4,5,1,89,1,9,8])
})

test('Framing uses the same perspective as the WebGL camera at all three compositions',()=>{
 for(const ratio of [1,1.33,16/9,2.15,2.65,3.6]){
    const s={pos:{x:45,y:2.38,z:26},fov:41,dy:5.5,d:14,bearing:Math.PI-.012}
    const target=new T.Vector3(s.pos.x+s.d*Math.sin(s.bearing),s.pos.y+s.dy,s.pos.z-s.d*Math.cos(s.bearing))
    for(let i=0;i<3;i++){
       const k=composition(s,i,ratio),cam=new T.PerspectiveCamera(k.fov,ratio,.1,1000)
       cam.position.copy(s.pos)
       cam.rotation.set(-k.pitch,-k.yaw,0,'YXZ')
       cam.updateMatrixWorld()
       const o=target.clone().project(cam)
       assert.ok(Math.abs(k.x-(.5+o.x/2))<1e-8&&Math.abs(k.y-(.5-o.y/2))<1e-8)
       assert.equal(checkFrame(s,i,ratio,k.yaw+2*Math.PI,k.pitch,k.fov).points,100)
       assert.equal(checkFrame(s,i,ratio,k.yaw+Math.PI,k.pitch,k.fov).points,0)
       assert.equal(checkFrame(s,i,ratio,k.yaw,k.pitch,k.fov+8).points,0)
    }
 }
})

test('All three planting steps have repeatable timing windows, including at 10 fps',()=>{
 for(let i=0;i<3;i++){
    const ticks=Array.from({length:45},(_,j)=>beat(i,j/10).ready)
    assert.ok(!ticks[0]&&ticks.filter(Boolean).length>=8)
    assert.ok(ticks.some((v,j)=>v&&ticks[j+1]))
 }
})

function specimen(){
 const at={x:8,z:8,kind:'bloom'}
 const p={index:0,planted:[at],bounds:{x:10,z:10,w:20,d:20,angle:0}}
 const space=new Collision(p,[{...at,w:.56,d:.56,h:5,tag:'tree',treeIndex:0}])
 const trunk=space.blocks[0]
 const mat=new T.Matrix4().makeTranslation(8,4,8)
 const array=Float32Array.from(mat.elements)
 const petals={array:new Float32Array(32)}
 petals.array[12]=8.0156126
 const w={p,space,moving:new T.Group(),people:{list:[]},g:{grove:[[{array,mesh:{material:{},instanceMatrix:{}}},0]],
   materials:{blob:{}},petals:new Map([[at,[0]]]),petalMesh:{instanceMatrix:petals}}}
 const crashes=w.crashes=new CrashWorld(w)
 const log=[]
 const g={plan:p,space,world:w,player:{x:9.9,z:8,y:.06},takeover:{},skills:{},life:{start(){},stop(){}},
   audio:{noise(){},tone(){}},honors:{add:id=>log.push(id)},note(){},active:true}
 const hit={impact:18,normalX:1,normalZ:0,x:8.2,z:8}
 return {p,space,w,crashes,plots:crashes.plots,g,log,at,hit,trunk,array,petals}
}
const advance=(s,t)=>{for(let i=0;i<Math.ceil(t*60);i++)s.crashes.update(s.g,1/60)}
function plantStep(s){
 const {plots,g,trunk}=s
 for(let i=0;i<160&&!beat(plots.task.step,plots.task.clock).ready;i++)advance(s,.016)
 plots.press(g,trunk)
}

test('A fallen tree regains its exact original matrices, petals and collision only on completion',()=>{
 const s=specimen(),{crashes,plots,g,hit,trunk,space,at,array,petals}=s
 const base=array.slice(),drop=petals.array.slice()
 assert.ok(!crashes.scenery(trunk,{...hit,impact:2}))
 advance(s,1.4)
 assert.ok(!trunk.broken&&!plots.nearest(at))
 assert.equal(crashes.scenery(trunk,hit),true)
 assert.ok(!crashes.scenery(trunk,hit))
 assert.ok(!plots.prompt(g))
 advance(s,2.42)
 assert.ok(space.free(at,.35)&&array[13]<-10&&petals.array[12]>10000)
 assert.equal(plots.prompt(g).type,'plant')
 plots.press(g,trunk)
 plots.press(g,trunk)
 assert.equal(plots.task.step,0)
 plantStep(s)
 g.player.x=14
 advance(s,.05)
 assert.ok(!plots.task&&trunk.broken&&!s.log.length)
 g.player.x=9.9;plots.press(g,trunk)
 plantStep(s);plantStep(s)
 space.setVehicles([{...at,type:'car',yaw:0}])
 plantStep(s)
 assert.equal(plots.task.step,2)
 space.setVehicles([])
 plantStep(s)
 assert.deepEqual(s.log,['plant'])
 assert.ok(!trunk.broken&&trunk.harm===0&&!space.free(at,.35))
 assert.ok(!s.w.moving.getObjectByName('tree-stump'))
 advance(s,1.6)
 assert.deepEqual(array,base);assert.deepEqual(petals.array,drop)
 assert.ok(!plots.nearest(at)&&!plots.growing.size&&!crashes.trees.size)
})

test('Remote restoration only uses a matching nearby stump, waits until clear and awards no local progress',()=>{
 const s=specimen(),{g,crashes,plots,trunk,hit}=s
 const d=g.duo={connected:true,peer:{r:'0',x:10,z:8}}
 const link=new SharedImpacts({g,d,near:()=>true})
 crashes.scenery(trunk,hit)
 const good={op:'regrow',i:0,x:8,z:8}
 for(const data of [{i:1},{x:9},{z:NaN}])link.receive({...good,...data})
 d.peer.x=20;link.receive(good)
 assert.ok(!plots.stumps.get(trunk).pending)
 d.peer.x=10;g.player.x=8
 link.receive(good)
 advance(s,2.52)
 assert.ok(trunk.broken&&!plots.prompt(g))
 g.player.x=9.9;advance(s,1.7)
 link.receive(good)
 assert.ok(!trunk.broken&&!plots.growing.size)
 assert.deepEqual(s.log,[])
})
