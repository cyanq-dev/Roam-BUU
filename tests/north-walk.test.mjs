import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makePlan} from '../src/places.js'
import {local} from '../src/math.js'
import {lectureFloors} from '../src/lecture.js'
import {northWalkProfile} from '../src/north-walk.js'
import {resolveView,windowCamera} from '../src/lecture-window.js'
import {roomSun} from '../src/class-light.js'
import {lectureWest} from '../src/lecture-exterior.js'

const p=makePlan(0)
const building=p.buildings.find(b=>b.photo==='lecture')
const close=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,`${x} != ${y}`)

test('Youth Square · the tactile path stays between the mapped kerb and lawn',()=>{
 const a=northWalkProfile(p)
 const road=p.roads.find(r=>r.sourceKey==='w1294957980'&&r.b.x-r.a.x>100)
 const from=road.a,to=road.b
 assert.equal(a.spans.length,3)
 for(const [i,s] of a.spans.entries()){
    if(!i)continue
    const last=a.spans[i-1]
    close(last.end,s.start)
    close(last.centre(last.end),s.centre(s.start))
    close(last.half,s.half,.001)
 }
 const l=Math.hypot(to.x-from.x,to.z-from.z)
 for(let x=a.left;x<=a.right;x+=.125){
    const dx=p.offset.x+x-from.x,dz=p.offset.z+a.kerb(x)-from.z
    close(((to.x-from.x)*dz-(to.z-from.z)*dx)/l,road.w/2)
    assert.ok(a.kerb(x)+.16<a.band(x)-.3)
    assert.ok(a.lawn(x)-.08>a.band(x)+.3)
 }
 const crossings=p.lawn.paving.filter(q=>q.d>60).map(q=>q.x-p.offset.x)
 assert.equal(crossings.length,2)
 for(const x of crossings)assert.ok(x-1.96>a.left&&x+1.96<a.right)
 assert.ok(crossings[0]+1.96<crossings[1]-1.96)
 const turn=-223.22
 assert.ok(a.lawn(turn)>a.band(turn)+.89)
 for(const x of [-223.26,-204.46]){
    assert.ok(x>a.left&&x<a.right)
    assert.ok(crossings.every(c=>Math.abs(c-x)>2.37))
 }
})

test('7A · west return remains on the low wing; no extra collision or phantom windows',()=>{
 const w=building.d,h=building.lowerRoof,panes=[]
 const g={box(x,y,z,width,height,depth,color,material){
    assert.ok(Math.abs(x)+width*.5<=w*.5+.001)
    assert.ok(y-height*.5>=-.04&&y+height*.5<=h+.001)
    assert.ok(z+depth*.5<.5)
    if(material==='glass'&&height>6&&Math.abs(x)>.01)panes.push(x)
 }}
 lectureWest(g,w,h)
 assert.equal(panes.filter(n=>n<0).length,6)
 assert.equal(panes.filter(n=>n>0).length,1)
})

test('7A · every main-block classroom faces the correct facade and level',()=>{
 let live=0,diffuse=0
 for(const [i,floor] of lectureFloors.entries()){
    const level=i+1
    for(const [dir,side] of [['south',1],['north',-1],['west',0]]){
       let last=Infinity
       for(const [column,item] of floor[dir].entries()){
          if(!(item>0))continue
          const axis=(4-column)*2*building.unit
          const f=resolveView(p,side?{level,side,axis}:null)
          if(!side){assert.equal(f,null);diffuse++;continue}
          assert.ok(f&&Math.cos(f.angle)*side>.99)
          assert.ok(f.x<last)
          last=f.x
          close(f.y,building.unit*(.588+i*.914927))
          close(f.x,building.axis7+p.offset.x+axis,.01)
          assert.ok((f.z-building.z)*side>0)
          live++
       }
    }
 }
 assert.deepEqual([live,diffuse],[58,5])
 assert.equal(resolveView(makePlan(1),{level:1,side:1,axis:0}),null)
 assert.equal(resolveView(p,{level:1,side:1,axis:150}),null)
})

test('7A · the window stays registered at all four corners as the viewer moves',()=>{
 const camera=new T.PerspectiveCamera(52,1,.1,1400)
 const y=1.887,w=7.2,h=1.873
 for(const side of [-1,1]){
    const f=resolveView(p,{level:2,axis:0,side})
    const far=local(f,0,37)
    const observed=[]
    for(const eye of [{x:2,y:1.68,z:-2},{x:-2.98,y:1.12,z:0},{x:2,y:1.68,z:2}]){
       windowCamera(camera,f,eye,-3.31,w,h,y)
       const distant=new T.Vector3(far.x,f.y,far.z).project(camera)
       observed.push(distant.x)
       for(const i of [-1,1])for(const j of [-1,1]){
          const q=local(f,-i*w/2,0)
          const v=new T.Vector3(q.x,f.y+j*h/2,q.z).project(camera)
          close(v.x,i);close(v.y,j);close(v.z,-1)
          const back=v.unproject(camera)
          close(back.x,q.x);close(back.z,q.z)
       }
    }
    assert.ok(observed[0]>0&&observed[2]<0)
    close(observed[1],0)
 }
})

test('7A · direct light is on the sun-facing side of the corridor only',()=>{
 const sun=new T.Vector3(-.26,1,.35).normalize()
 for(const side of [1,-1]){
    const v=roomSun(resolveView(p,{level:2,axis:0,side}),sun)
    assert.ok(v.x*side<0)
    close(v.y,sun.y);close(v.length(),1)
 }
 assert.equal(roomSun(null,sun).x,0)
})
