// Geometry shared by the survey import, 3D walls, ray casting and both maps.
// The order of a ring is clockwise on the site plan (+z is south). Front +z.
import {clamp,dist,angleOf,rotate,vec,wrap} from './math.js'

export function signedArea(points){
 let a=0,prev=points.at(-1)
 for(const pt of points){
   a+=prev.x*pt.z-pt.x*prev.z
   prev=pt
 }
 return .5*a
}
export function clockwise(pts){
 const p=pts.filter((a,i)=>dist(a,pts[(i+1)%pts.length])>.001)
 if(p.length<3||Math.abs(signedArea(p))<.001)throw Error('轮廓面积无效')
 return signedArea(p)>0?p:p.reverse()
}
export function extents(ring){
 let l=Infinity,r=-Infinity,t=l,b=r
 for(const pt of ring){l=Math.min(l,pt.x);r=Math.max(r,pt.x);t=Math.min(t,pt.z);b=Math.max(b,pt.z)}
 return {x:(l+r)*.5,z:(t+b)*.5,w:r-l,d:b-t}
}
export function perimeter(ring){
 return ring.map((a,i)=>{
   const b=ring[(i+1)%ring.length],len=dist(a,b)
   const x=(a.x+b.x)/2,z=(a.z+b.z)/2,angle=Math.atan2(b.z-a.z,a.x-b.x)
   return {x,z,len,angle,a,b,i}
 })
}
export function atEdge(e,t){
 const f=clamp(t,0,e.len)/e.len
 return {x:e.a.x+(e.b.x-e.a.x)*f,z:e.a.z+(e.b.z-e.a.z)*f}
}
export function projection(e,p){
 return clamp(((p.x-e.a.x)*(e.b.x-e.a.x)+(p.z-e.a.z)*(e.b.z-e.a.z))/e.len,0,e.len)
}
export function nearestEdge(ring,p){
 let best=null
 for(const edge of perimeter(ring)){
   const s=projection(edge,p),q=atEdge(edge,s),d=dist(q,p)
   if(best==null||d<best.distance)best={edge,s,distance:d,...q}
 }
 return best
}
export function pointInside(points,x,z){
 let hit=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
   const a=points[i],b=points[j]
   if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)hit=!hit
 }
 return hit
}
export function fit(ring,face='s',side){
 const target=angleOf(face)
 const edges=perimeter(ring)
 // Use the longest wall facing the selected direction. Distances are never snapped to a grid.
 function score(e){return e.len*Math.max(0,Math.cos(e.angle-target))**6}
 const front=side==null?edges.reduce((a,b)=>score(a)>score(b)?a:b):edges[side]
 const angle=front.angle
 const local=ring.map(v=>rotate(v.x,v.z,-angle))
 const rect=extents(local)
 const c=rotate(rect.x,rect.z,angle)
 return {...c,angle,w:rect.w,d:rect.d,front:front.i,ring,foot:extents(ring)}
}
// Subdivide an envelope by distances along one of its axes. Both intersections
// and end vertices come from the same polyline, leaving no tolerance gaps.
export function section(ring,axis,a,b){
 let p=ring
 for(const [limit,s] of [[a,1],[b,-1]]){
   if(!Number.isFinite(limit))continue
   const q=[]
   for(let i=0;i<p.length;i++){
     const v=p[i],u=p[(i+1)%p.length]
     const i1=(v[axis]-limit)*s>=0,i2=(u[axis]-limit)*s>=0
     if(i1)q.push(v)
     if(i1!==i2){
       const t=(limit-v[axis])/(u[axis]-v[axis])
       q.push(vec(v.x+(u.x-v.x)*t,v.z+(u.z-v.z)*t))
     }
   }
   p=q
 }
 return clockwise(p)
}
export function relative(pt,frame){
 return rotate(pt.x-frame.x,pt.z-frame.z,-frame.angle)
}
export function sideName(angle){
 return ['s','e','n','w'][((Math.round(angle*2/Math.PI)%4)+4)%4]
}

