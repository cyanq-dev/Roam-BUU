import * as T from 'three'
import {extents,perimeter} from './outlines.js'

// Bake flat-shaded, indexed faces into one mesh per material. All surfaces
// (including the far city) use exactly the rings used for the map and physics.
const tint=new T.Color()
function batch(g,material,cast){
 const mat=typeof material==='string'?g.materials[material]:material
 const key=mat.id+':'+Number(cast)
 if(!g.sheets)g.sheets=new Map()
 if(!g.sheets.has(key))g.sheets.set(key,{mat,cast,pos:[],normal:[],uv:[],color:[],idx:[]})
 return g.sheets.get(key)
}
function put(b,pt,y,nx,ny,nz,u,v,gain=1){
 b.pos.push(pt.x,y,pt.z);b.normal.push(nx,ny,nz);b.uv.push(u,v)
 b.color.push(tint.r*gain,tint.g*gain,tint.b*gain)
}
export function cap(g,ring,y,color,material='solid',top=true,cast=true,holes=[]){
 if(!ring||ring.length<3)return
 const b=batch(g,material,cast),i=b.pos.length/3
 const toPoints=r=>r.map(p=>new T.Vector2(p.x,p.z))
 const tri=T.ShapeUtils.triangulateShape(toPoints(ring),holes.map(toPoints))
 tint.set(color)
 const points=holes.length?ring.concat(...holes):ring
 for(const pt of points)put(b,pt,y,0,top?1:-1,0,pt.x*.125,pt.z*.125)
 for(const [a,c,d] of tri)b.idx.push(i+a,i+(top?d:c),i+(top?c:d))
}
export function facadePanel(g,e,floor,height,color,material='wall',cast=true,shade=1){
 if(e.len<.001)return
 const b=batch(g,material,cast),i=b.pos.length/3
 const nx=(e.b.z-e.a.z)/e.len,nz=(e.a.x-e.b.x)/e.len
 const u=Math.max(1,Math.round(e.len/3.55))*.125,v=Math.max(1,Math.round((height-floor)/3.18))*.125
 tint.set(color)
 put(b,e.a,floor,nx,0,nz,0,0,shade)
 put(b,e.a,height,nx,0,nz,0,v)
 put(b,e.b,height,nx,0,nz,u,v)
 put(b,e.b,floor,nx,0,nz,u,0,shade)
 b.idx.push(i,i+1,i+2,i,i+2,i+3)
}
export function mass(g,ring,floor,height,color,roofColor=0xbec2c1,material='wall',cast=true,underside=false){
 for(const e of perimeter(ring))facadePanel(g,e,floor,height,color,material,cast,.81)
 cap(g,ring,height,roofColor,'stone',true,cast)
 if(underside||floor>.2)cap(g,ring,floor,roofColor,'wall',false,cast)
}
export function obstacle(g,ring,h,tag='building',bottom=0){
 g.blocks.push({...extents(ring),ring,h,bottom,tag,angle:0})
}
export function flushSurfaces(g){
 if(!g.sheets)return
 for(const {mat,cast,pos,normal,uv,color,idx} of g.sheets.values()){
   const m=g.own(mat.clone())
   m.vertexColors=true
   m.onBeforeCompile=mat.onBeforeCompile
   m.customProgramCacheKey=()=>'surface-'+mat.customProgramCacheKey()
   const geo=g.own(new T.BufferGeometry())
   for(const [k,v,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]]){
     geo.setAttribute(k,new T.Float32BufferAttribute(v,n))
   }
   geo.setIndex(idx)
   const obj=new T.Mesh(geo,m)
   obj.castShadow=cast
   obj.receiveShadow=true
   obj.name='轮廓网格'
   g.group.add(obj)
 }
 g.sheets.clear()
}
