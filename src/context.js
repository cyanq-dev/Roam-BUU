import places from './context-buildings.js'
import streets from './context-ways.js'
import {clockwise,signedArea} from './outlines.js'
import {mass,cap} from './surface.js'

// Draw distant scenery only. No NAV, walls, interactive doors or guessed replicas.
// All records lie beyond the playable box, in the same site coordinates as roads.
export function context(g,city){
 const {index:i,offset}=g.plan
 const point=([x,z])=>({x:x+offset.x,z:z+offset.z})
 const [lines,parks]=streets[i]
 for(const [id,h2o,ring] of parks){
    const pts=ring.map(point)
    if(Math.abs(signedArea(pts))<1)continue
    cap(g,clockwise(pts),-.007+(id%4)*.0004,h2o?0x6e9fac:0xe1e8cd,h2o?'solid':'grass',true,false)
 }
 // Width represents road class at a distance, not surveyed lane boundaries.
 for(const [id,width,pts] of lines){
   let a=point(pts[0])
   for(let j=1;j<pts.length;j++){
     const b=point(pts[j]),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)
     if(l<.05)continue
     const u=dx/l,v=dz/l,t=width/2
     const side=(p,m,n)=>({x:p.x+u*m-v*n,z:p.z+v*m+u*n})
     const strip=[side(a,-.15*t,-t),side(b,.15*t,-t),side(b,.15*t,t),side(a,-.15*t,t)]
     cap(g,strip,.004+(id%7)*.0002,0xecedef,'road',true,false)
     a=b
   }
 }
 for(const [fid,id,height,pts] of places[i]){
    const ring=clockwise(pts.map(point))
    mass(g,ring,0,height,0xcacac7,0xafb4b6,city,false)
 }
}
