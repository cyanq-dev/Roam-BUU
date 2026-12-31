// Fast geometry-only generation on the same builder, including columns,
// stairs, tree wells and road furniture. No GPU and no external requests.
import * as T from 'three'
import {Brush} from '../src/geometry.js'
import {makePlan} from '../src/places.js'
import {Collision,Routes,lengthOf} from '../src/physics.js'
import {grounds} from '../src/grounds.js'
import {architecture} from '../src/architecture.js'
import {landscape,skyline,canopy} from '../src/landscape.js'
import {dist,aim,local,walk,rotate} from '../src/math.js'
import {nearestEdge,pointInside} from '../src/outlines.js'
const nil=()=>{}
const shader={addColorStop:nil}
const dummy=new Proxy({
 createRadialGradient:()=>shader,createLinearGradient:()=>shader,createPattern:()=>null,
 measureText:t=>({width:22*t.length}),getContext:()=>dummy,
 createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})
},{get:(obj,k)=>obj[k]??nil})
export function layout(id,{originalTrees=false}={}){
 const p=makePlan(id)
 const original=globalThis.document
 try{
   globalThis.document={createElement:()=>dummy}
   const g=new Brush({materials:{},canopies:new Map(),shared:{}},p)
   const m=new T.MeshBasicMaterial()
   g.materials=new Proxy(g.materials,{get:(obj,k)=>obj[k]??m})
   for(const fn of ['batch','simple','sign','mark','light','box','beam','pole','shape','tile'])g[fn]=nil
   g.sign=g.simple=()=>new T.Object3D()
   grounds(g);architecture(g);landscape(g);skyline(g)
   if(!originalTrees)canopy(g)
   const space=new Collision(p,g.blocks)
   space.setVehicles(p.vehicles)
   const routes=new Routes(space)
   return {g,p,space,routes}
 }finally{
   globalThis.document=original
 }
}
export function examine(id,report=console.log){
 const {p,g,space,routes}=layout(id)
 const pt=q=>[(q.x-p.offset.x).toFixed(1),(q.z-p.offset.z).toFixed(1)].join(',')
 const label=q=>q.name||q.kind||q.type||''
 const problems=[]
 const err=(...v)=>{problems.push(v.join(' '));report(p.id,...v)}
 const reason=(q,r,car=true)=>{
   const hits=[]
   const s=space
   for(const b of [...s.blocks,...(car?s.vehicles:[])]){
      if(b.bottom>1.81||Math.abs(b.x-q.x)>b.ex+r+.02||Math.abs(b.z-q.z)>b.ez+r+.02)continue
      if(new Collision(p,[b]).free(q,r))continue
      hits.push(b.tag+'@'+pt(b))
   }
   return hits.join(' ')
 }
 report(p.name,p.buildings.length,'masses',p.sports.length,'pitches',g.doors.length,'doors',g.seats.length,'seats',g.blocks.length,'colliders')
 for(const [i,v] of p.vehicles.entries()){
   const car=v.type==='car'
   for(let m of [-1,0,1]){
     const a=walk(v,v.yaw,m*(car?1.19:.616)),r=car?1:.374
     if(!space.free(a,r,false)){
       err('vehicle',i,label(v),pt(a),reason(a,r,false));break
     }
   }
 }
 for(const [i,q] of [p.spawn,...p.stops,...g.doors,...p.gates].entries()){
   const r=i===0?.46:.39
   if(!space.free(q,r)){
     err('blocked',label(q),pt(q),reason(q,r));continue
   }
   if(i>0&&!routes.route(p.spawn,q).length)err('no route',label(q),pt(q))
 }
 for(const race of p.races){
   const points=race.points
   for(let j=0;j<points.length;j++){
     const q=points[j]
     if(!space.free(q,.421))err('race',race.name,j,pt(q),reason(q,.421))
     if(j===0)continue
     const a=points[j-1],t=space.probe(a,q,.355,true)
     if(t<.9999){
       const hit=walk(a,aim(a,q),t*dist(a,q)+.071)
       err('race path',race.name,j-1,'=>',j,pt(hit),reason(hit,.486))
     }
   }
 }
 for(const [i,loop] of p.loops.entries()){
   for(const [j,q] of loop.entries()){
     if(!space.free(q,.312,false))err('walker',i,j,pt(q),reason(q,.312,false))
   }
 }
 return problems
}
if(process.argv[1]?.endsWith('layout.mjs')){
 const ix=process.argv.slice(2).map(Number)
 for(const i of ix.length?ix:[0,1,2,3,4,5,6,7])if(examine(i).length)process.exitCode=1
}
