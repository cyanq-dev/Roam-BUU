import {nearestEdge,perimeter,pointInside} from './outlines.js'
import {aim,dist} from './math.js'
import {buildingSummary,roofLabel} from './provenance.js'
import {elevationFor} from './cameras.js'

// Keys are local to a campus. Keep individual gate labels for buildings with several doors.
const entries={
 wgxj:{'食堂':'第十五食堂','食堂东侧':'第十五食堂'},
 ft:{'工艺楼':'创格空间'}
}
export function doorsAt(game,b){
 const name=entries[game.plan.id]?.[b.name]||b.name
 return game.world.g.doors.filter(v=>v.name===name)
}
export function approachBuilding(game,b,click){
 const {plan,world:{space}}=game
 const chosen=doorsAt(game,b)
 if(click)chosen.sort((a,b)=>dist(click,a)-dist(click,b))
 const gate=chosen[0]
 const e=perimeter(b.ring)[b.front]
 const wall=click?nearestEdge(b.ring,click):{x:e.x,z:e.z,edge:e}
 const a=wall.edge.angle,d=click?3.1:5.35
 // Stand in the courtyard outside the recessed entrance, clear of its flower bed.
 const target=b.gate04&&!click?{x:198.15,z:274}:{x:wall.x+Math.sin(a)*d,z:wall.z+Math.cos(a)*d}
 const q=space.place(gate?{x:gate.x,z:gate.z,y:gate.floor}:target,gate ? .4 : .63)
 const yaw=gate?.yaw??aim(q,b.gate04&&!click?{x:199.17,z:261.31}:wall)
 return {x:q.x,z:q.z,y:q.y,yaw,name:roofLabel(b),building:b,text:buildingSummary(b),detail:b.measure||b.trace||'',
   entry:gate?.caption||gate?.name||'',lens:elevationFor(plan,b)}
}
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[号楼座·\s/]/g,'')
export function catalogFor(game){
 return game.plan.buildings.flatMap((b,i)=>{
   if(!b.name)return []
   const gates=doorsAt(game,b),code=b.code||''
   const title=roofLabel(b)
   const words=[title,code,b.name,...gates.flatMap(d=>[d.name,d.caption]),b.gate04?'3号宿舍楼':'']
   const label=gates.length?'可进入':b.flat?'仅平面':elevationFor(game.plan,b)?'可取景':b.photo?'有影像':'待核'
   return [{i,b,title,label,match:words.filter(Boolean).map(normalize)}]
 }).sort((a,b)=>(a.b.code||'zz').localeCompare(b.b.code||'zz','en',{numeric:true})||(a.i-b.i))
}
export function matches(row,input){
 const q=normalize(input)
 return !q||row.match.some(word=>word.includes(q))
}

// Cast against the actual polygon edges (not bounding boxes). This works on
// L-shaped buildings and preserves the void above an open courtyard.
export function sightline(plan,origin,dir,limit=1200){
 let which=null,near=limit
 for(const b of plan.buildings){
   if(!b.name)continue
   const top=b.flat ? .08 : b.height
   if(dir.y<-.0001&&origin.y>=top){
     const t=(top-origin.y)/dir.y
     if(t>0&&t<near&&pointInside(b.ring,origin.x+dir.x*t,origin.z+dir.z*t)){
       near=t;which=b
     }
   }
   if(b.flat)continue
   let a=b.ring.at(-1)
   for(const c of b.ring){
      const ex=c.x-a.x,ez=c.z-a.z,dx=a.x-origin.x,dz=a.z-origin.z
      const den=dir.x*ez-dir.z*ex
      a=c
      if(Math.abs(den)<1e-7)continue
      const t=(dx*ez-dz*ex)/den
      if(t<=0||t>=near)continue
      const s=(dx*dir.z-dz*dir.x)/den,y=origin.y+dir.y*t
      if(s>=0&&s<=1&&y>=0&&y<=top){which=b;near=t}
   }
 }
 return which
}
