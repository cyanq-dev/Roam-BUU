import {test} from 'node:test'
import assert from 'node:assert/strict'
import {layout} from './layout.mjs'
import {catalogFor,matches,approachBuilding,sightline,doorsAt} from '../src/map-index.js'
import {sourceNote,heightNote} from '../src/provenance.js'
import {pointInside,clockwise} from '../src/outlines.js'
import places from '../src/context-buildings.js'
import streets from '../src/context-ways.js'
import {makePlan} from '../src/places.js'
import {frameFor} from '../src/cameras.js'

test('104 searchable structures, actual mapped entrances and collision-free approaches',()=>{
 let n=0,open=0,flat=0,frames=0,photographs=0
 for(let i=0;i<8;i++){
   const world=layout(i),{p,space,routes}=world,game={world,plan:p}
   const catalog=catalogFor(game)
   const seen=new Set()
   for(const row of catalog){
     const {b,title}=row,pt=approachBuilding(game,b)
     n++
     assert.ok(!seen.has(title));seen.add(title)
     assert.ok(matches(row,b.name))
     assert.ok(sourceNote(b)&&!heightNote(b).match(/undefined|NaN/))
     assert.ok(space.free(pt,.39),title)
     assert.ok(routes.route(p.spawn,pt).length,title)
     if(b.flat){flat++;assert.ok(!pt.lens)}
     if(b.photo)photographs++
     const doors=doorsAt(game,b)
     if(doors.length){
       open++
       assert.equal(pt.entry,doors[0].caption||doors[0].name)
       assert.equal(pt.y,doors[0].floor)
     }
     if(pt.lens){
       frames++
       const {pos:{x,y,z},fov,yaw,pitch,buildingTitle}=pt.lens
       assert.equal(buildingTitle,b.name)
       assert.ok([x,y,z,fov,yaw,pitch].every(Number.isFinite)&&y>0&&fov>6&&fov<90)
       assert.ok(!p.buildings.some(v=>v.height>y&&pointInside(v.ring,x,z)),title)
     }
   }
   for(const stop of p.stops)assert.equal(frameFor(stop).stop,stop)
   if(i===0){
      assert.equal(catalog.find(r=>matches(r,'０３Ｂ')).b.name,'办公楼 B 座')
      assert.equal(catalog.find(r=>matches(r,'从游')).b.name,'知行楼西翼')
      assert.equal(catalog.find(r=>matches(r,'3 号宿舍楼')).b.name,'博雅书院')
      assert.equal(catalog.find(r=>matches(r,'博雅')).b.code,'04')
   }
 }
 assert.deepEqual([n,open,flat,frames,photographs],[104,30,3,72,65])
})

test('aerial sight follows the projected wall and roof, including a recessed courtyard',()=>{
 const p=makePlan(0)
 assert.equal(sightline(p,{x:176,y:65,z:375},{x:0,y:-Math.sin(.92),z:-Math.cos(.92)}).name,'人文馆')
 const down={x:0,y:-1,z:0}
 assert.equal(sightline(p,{x:185,y:64,z:274},down),null)
 assert.equal(sightline(p,{x:214,y:64,z:274},down).name,'博雅书院')
 assert.equal(sightline(p,{x:186,y:1.6,z:274},{x:1,y:0,z:0}).name,'博雅书院')
 assert.equal(sightline(p,{x:186,y:1.6,z:274},{x:1,y:0,z:0},5),null)
})

test('outer scenery uses separate, non-interactive data beyond all playable bounds',()=>{
 let n=0,nr=0,np=0
 for(let i=0;i<8;i++){
   const p=makePlan(i),[lines,paint]=streets[i]
   const far=([x,z])=>x+p.offset.x<=-17||z+p.offset.z<=-17||x+p.offset.x>=p.w+17||z+p.offset.z>=p.d+17
   for(const [fid,id,h,pts] of places[i]){
     n++
     assert.ok(fid&&id&&h>0&&pts.every(far))
     assert.ok(clockwise(pts.map(([x,z])=>({x,z}))).length>=3)
   }
   for(const [id,width,pts] of lines){nr++;assert.ok(id&&width>0&&pts.every(far))}
   for(const [id,water,pts] of paint){np++;assert.ok(id&&pts.every(far))}
 }
 assert.deepEqual([n,nr,np],[1739,560,28])
})
