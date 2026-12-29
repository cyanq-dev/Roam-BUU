import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {TAU,PI,HALF,clamp} from './math.js'
import {v3} from './geometry.js'
import {screenBox} from './viewport.js'

const unit=v3(0,1,0)
const temp=new T.Vector3()
const col=new T.Color()
const q=new T.Quaternion()
export const group=(parent,x=0,y=0,z=0,name='')=>{
  const o=new T.Group()
  parent.add(o);o.position.set(x,y,z);o.name=name
  return o
}
export function bodyMaterial(){
 return new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.02})
}
const lightMat=new T.MeshLambertMaterial({vertexColors:true})
const cached=new Map()
function baseGeo(key,make){
 if(!cached.has(key))cached.set(key,make())
 return cached.get(key)
}
// Consolidate small rigid details into one indexed mesh per articulated part.
export class Sculpt{
 constructor(quality=1){this.P=[];this.C=[];this.I=[];this.N=[];this.q=quality}
 pushGeo(geo,x,y,z,w,h,d,c,rot=null){
   const start=this.P.length/3
   const p=geo.attributes.position,n=geo.attributes.normal,ii=geo.index
   col.set(c)
   if(rot&&Array.isArray(rot))q.setFromEuler(new T.Euler(...rot))
   else if(rot)q.copy(rot)
   for(let i=0;i<p.count;i++){
     temp.fromBufferAttribute(p,i)
     temp.set(temp.x*w,temp.y*h,temp.z*d)
     if(rot)temp.applyQuaternion(q)
     this.P.push(temp.x+x,temp.y+y,temp.z+z)
     temp.fromBufferAttribute(n,i)
     temp.set(temp.x/w,temp.y/h,temp.z/d).normalize()
     if(rot)temp.applyQuaternion(q)
     this.N.push(temp.x,temp.y,temp.z)
     this.C.push(col.r,col.g,col.b)
   }
   const total=ii?ii.count:p.count
   for(let i=0;i<total;i++)this.I.push(start+(ii?ii.getX(i):i))
   return this
 }
 box(x,y,z,w,h,d,c,r=0,rot){
   const bevel=this.q>1?(screenBox.touch?2:3):1
   const geo=r>0?baseGeo([w,h,d,r,bevel].join(','),()=>new RoundedBoxGeometry(w,h,d,bevel,Math.min(r,w*.49,h*.49,d*.49))):baseGeo('cube',()=>new T.BoxGeometry(1,1,1))
   return this.pushGeo(geo,x,y,z,r?1:w,r?1:h,r?1:d,c,rot)
 }
 orb(x,y,z,w,h,d,c,rot=null,q=this.q){
   // Small facial and clothing details keep their location and silhouette.
   if(screenBox.touch&&Math.max(w,h,d)<.1)q=Math.max(0,q-1)
   const geo=baseGeo('orb'+q,()=>new T.SphereGeometry(1,q===2?21:q?11:7,q===2?14:q?8:5))
   return this.pushGeo(geo,x,y,z,w,h,d,c,rot)
 }
 rod(ax,ay,az,bx,by,bz,r,c,r2=r){
   const vec=v3(bx-ax,by-ay,bz-az),L=vec.length()
   if(L<.00001)return this
   const factor=r2/r
   const geo=baseGeo('rod'+factor+'/'+this.q,()=>new T.CylinderGeometry(factor,1,1,this.q===2?11:this.q?8:5))
   return this.pushGeo(geo,(ax+bx)*.5,(ay+by)*.5,(az+bz)*.5,r,L,r,c,new T.Quaternion().setFromUnitVectors(unit,vec.normalize()))
 }
 hoop(x,y,z,r,t,c,rot=[0,HALF,0],segs=28){
   if(screenBox.touch&&r<.44)segs=Math.min(20,segs)
   const tube=screenBox.touch?6:this.q===2?12:8
   const key='hoop'+t/r+','+segs+','+tube
   const geo=baseGeo(key,()=>new T.TorusGeometry(1,t/r,tube,segs))
   return this.pushGeo(geo,x,y,z,r,r,r,c,rot)
 }
 // Rings are [height, half-width, half-depth, center-z, center-x, tint, roll].
 // The profile follows waist/shoulder or limb taper. Optional folds follow the seam.
 loft(rings,c,{n=this.q===2?28:12,fold=0,power=1}={}){
    const start=this.P.length/3
    const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),power)
    for(const [j,ring] of rings.entries()){
      const [y,w,d,z=0,x=0,tone=1,tilt=0]=ring
      col.set(c).multiplyScalar(tone)
      for(let i=0;i<n;i++){
        const t=i/n*TAU
        const r=1+fold*(.55*Math.sin(8*t+j*.58)+.27*Math.cos(13*t-j*.72)+.33*Math.sin(t*4+j*1.13))
        this.P.push(x+curve(Math.sin(t))*w*r,y+tilt*Math.sin(t),z+curve(Math.cos(t))*d*r)
        this.C.push(col.r,col.g,col.b);this.N.push(0,0,0)
        if(j===0)continue
        const b=start+(j-1)*n,i0=b+i,i1=b+(i+1)%n
        this.I.push(i0,i1,i1+n,i0,i1+n,i0+n)
      }
    }
    const end=start+(rings.length-1)*n
    for(let i=1;i<n-1;i++)this.I.push(start,start+i+1,start+i,end,end+i,end+i+1)
    const u=v3(),v=v3(),A=v3(),normal=v3()
    const index=this.I
    for(let i=index.length-1;i>=2;i-=3){
      const a=index[i-2],b=index[i-1],z=index[i]
      if(a<start)break
      A.fromArray(this.P,a*3)
      u.fromArray(this.P,b*3).sub(A)
      v.fromArray(this.P,z*3).sub(A)
      normal.crossVectors(u,v)
      for(const vert of [a,b,z]){
        this.N[vert*3]+=normal.x;this.N[vert*3+1]+=normal.y;this.N[vert*3+2]+=normal.z
      }
    }
    for(let i=start*3;i<this.P.length;i+=3)normal.fromArray(this.N,i).normalize().toArray(this.N,i)
    return this
 }
 finish(parent,material=lightMat,cast=true){
   const geo=new T.BufferGeometry()
   const attr=data=>new T.Float32BufferAttribute(data,3)
   geo.setAttribute('position',attr(this.P))
   geo.setAttribute('normal',attr(this.N))
   geo.setAttribute('color',attr(this.C))
   geo.setIndex(this.I)
   const m=new T.Mesh(geo,material)
   m.castShadow=cast;m.receiveShadow=true
   parent.add(m)
   return m
 }
}
export function discard(root){
 const geos=new Set(),materials=new Set()
 root.traverse(o=>{
   if(o.isMesh){
     if(o.isInstancedMesh)o.dispose()
     if(!o.userData.keepGeo)geos.add(o.geometry)
     if(o.material!==lightMat&&!o.material.userData.keep)materials.add(o.material)
   }
 })
 for(const g of geos)g.dispose()
 for(const m of materials){
    if(m.map&&!m.map.userData.keep)m.map.dispose()
    m.dispose()
 }
 root.removeFromParent()
}
