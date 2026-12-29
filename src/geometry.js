import * as T from 'three'
import {screenBox} from './viewport.js'
import {MobileBatches} from './mobile-batches.js'
import {flushSurfaces} from './surface.js'
import {PI,HALF,angleOf,local,random,rotate,clamp} from './math.js'

export const boxGeo=new T.BoxGeometry(1,1,1)
export const ballGeo=new T.SphereGeometry(1,9,7)
export const cylinderGeo=new T.CylinderGeometry(1,1,1,10)
export const planeGeo=new T.PlaneGeometry(1,1)
export const v3=(x,y,z)=>new T.Vector3(x,y,z)
const coneGeo=new T.CylinderGeometry(.65,1,1,7)
// Smaller meshes share the original instance transforms. Changing quality never
// changes the geometry used for navigation, collision, or point interactions.
const simpler=new Map([
  [ballGeo,[new T.IcosahedronGeometry(1,0),new T.SphereGeometry(1,6,4)]],
  [cylinderGeo,[new T.CylinderGeometry(1,1,1,4),new T.CylinderGeometry(1,1,1,6)]],
  [coneGeo,[new T.CylinderGeometry(.65,1,1,4,1,true),new T.CylinderGeometry(.65,1,1,5)]]
])
const unitAxis=v3(0,1,0)
const up=new T.Quaternion().setFromAxisAngle(v3(1,0,0),-HALF)
const col=new T.Color()
const mat=new T.Matrix4()
const obj=new T.Object3D()
const identity={x:0,z:0,angle:0}
export function canvasTexture(w,h,draw,srgb=true){
 // Blank drawing surfaces are updated in their original pixel coordinates
 // by room activities (e.g. the blackboard). Only scale static artwork here.
 const scale=screenBox.touch&&draw.length?Math.min(1,768/Math.max(w,h)):1
 const el=document.createElement('canvas')
 el.width=Math.round(w*scale);el.height=Math.round(h*scale)
 const ctx=el.getContext('2d')
 if(scale!==1)ctx.scale(el.width/w,el.height/h)
 draw(ctx,w,h)
 const map=new T.CanvasTexture(el)
 if(srgb)map.colorSpace=T.SRGBColorSpace
 map.anisotropy=screenBox.touch?2:8
 return map
}
export function radialTexture(alpha=.8){
 return canvasTexture(128,128,(c,w,h)=>{
   const grad=c.createRadialGradient(64,64,1,64,64,64)
   for(const [k,a] of [[0,1],[.33,.86],[.65,.41],[.86,.094],[1,0]])grad.addColorStop(k,'rgba(255,255,255,'+(a*alpha)+')')
   c.fillStyle=grad;c.fillRect(0,0,w,h)
 })
}
export function decalMat(map,opts={}){
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,...opts})
}
export function labelTexture(text,{color='#ffffff',bg='',vertical=false,font='ui',weight=700,spacing=.055,padding=.075,h=128,shadow=false}={}){
 if(screenBox.touch&&h>72)h=Math.max(72,Math.round(h*.58))
 const chars=Array.from(text)
 const type=font==='pen'?'"STXingkai","华文行楷","KaiTi","楷体",serif':font==='kai'?'"KaiTi","STKaiti","楷体",serif':font==='latin'?'Arial,sans-serif':'"Microsoft YaHei UI","PingFang SC","Microsoft YaHei",sans-serif'
 const count=chars.reduce((n,c)=>n+(c.codePointAt(0)<256?.61:1)+spacing,0)
 const w=vertical?h:Math.min(2048,Math.round(h*count)),height=vertical?Math.round(h*chars.length):h
 return canvasTexture(w,height,(c,w,h)=>{
   if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
   const cell=vertical?w:h
   c.font=weight+' '+Math.round(cell*(1-padding*2))+'px '+type
   c.textAlign='center';c.textBaseline='middle'
   const widths=chars.map(ch=>c.measureText(ch).width+spacing*cell)
   const scale=vertical?1:w*(1-padding*2/Math.max(1,chars.length))/widths.reduce((a,b)=>a+b,0)
   c.scale(scale,1)
   if(shadow){c.shadowOffsetX=cell*.012;c.shadowOffsetY=cell*.023;c.shadowBlur=cell*.024;c.shadowColor='rgba(28,19,8,.82)'}
   let x=w*padding/Math.max(1,chars.length)/scale
   const fill=()=>{
      for(let i=0;i<chars.length;i++){
        const cx=vertical?w/2:x+widths[i]*.5,cy=vertical?h*(i+.545)/chars.length:h*.547
        if(color==='gold'){
          const g=c.createLinearGradient(0,cy-cell*.48,0,cy+cell*.39)
          g.addColorStop(0,'#925418');g.addColorStop(.34,'#ffdc60');g.addColorStop(.58,'#d69a22');g.addColorStop(.78,'#fcc951');g.addColorStop(1,'#90500a')
          c.lineWidth=cell*.009;c.strokeStyle='#926018';c.strokeText(chars[i],cx,cy)
          c.fillStyle=g
        }else c.fillStyle=color
        c.fillText(chars[i],cx,cy)
        x+=widths[i]
      }
   }
   fill()
 })
}

// Static shapes are batched by geometry, material and spatial sector. The same frames
// are used for signs, mesh placements and oriented collision rectangles.
export class Brush{
 constructor(stage,plan){
   this.stage=stage;this.plan=plan
   this.group=new T.Group()
   this.group.name=plan.name
   this.rand=random(plan.seed)
   this.bins=new Map()
   this.materials={...stage.materials}
   this.trash=new Set()
   this.origin=identity
   this.blocks=[]
   this.grove=[];this.treeIndex=-1;this.impactFaces=[]
   this.glow=[]
   this.flags=[]
   this.tickers=[]
   this.doors=[]
   this.seats=[]
   this.lod=[];this.reduced=[]
   this.mobileBatches=screenBox.touch&&plan.id!=='inside'?new MobileBatches():null
   this.lastQuality=-1
   this.signs=new Map()
   this.marks=[]
   this.staticLights=[]
   const blob=this.own(radialTexture(.65))
   this.materials.blob=this.own(decalMat(blob,{opacity:.68,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 }
 own(resource){this.trash.add(resource);return resource}
 light(x,h,z,power=55,radius=18,color=0xffcd93){
   this.staticLights.push({...this.point(x,z),h,power,radius,color})
 }
 at(x,z,a,fn){
   const prev=this.origin
   this.origin={...this.point(x,z),angle:prev.angle+angleOf(a)}
   fn(this)
   this.origin=prev
 }
 point(x,z){return local(this.origin,x,z)}
 batch(geo,material,color,casts=true){
   const m=typeof material==='string'?this.materials[material]:material
   if(!m)throw Error('缺少材质 '+material)
   const s=obj.position
   const key=geo.id+'/'+m.id+'/'+(casts?1:0)+'/'+Math.floor((s.x+30)/155)+'/'+Math.floor((s.z+30)/155)
   let b=this.bins.get(key)
   if(!b){b={geo,m,casts,mat:[],color:[],tiers:[]};this.bins.set(key,b)}
   obj.updateMatrix();b.mat.push(...obj.matrix.elements)
   col.set(color??0xffffff)
   b.color.push(col.r,col.g,col.b)
   const v=obj.scale
   let tier=0
   if(geo===boxGeo&&m===this.materials.solid&&!casts){
     // Tiny trim and window dividers do not affect the silhouette.
     const narrow=Number(v.x<.118)+Number(v.y<.118)+Number(v.z<.118)
     if(narrow>=2)tier=Math.min(v.x,v.y,v.z)<.035?2:1
   }else if(geo===coneGeo&&v.x<.074)tier=1
   else if(geo===this.foliageGeo)tier=b.tiers.length%5===3?1:0
   // Retain the dimensions of low facade panels for damage decals, not
   // a second render mesh or a raycast through the whole campus.
   if(geo===boxGeo&&this.plan.id!=='inside'&&v.y>.37&&s.y-v.y*.5<1.4&&s.y+v.y*.5>.52&&
      Math.max(v.x,v.z)>.31&&Math.abs(obj.rotation.x)<.002&&Math.abs(obj.rotation.z)<.002){
      this.impactFaces.push(s.x,s.z,s.y,v.y,v.x,v.z,obj.rotation.y,Number(m===this.materials.glass))
   }
   if(this.treeIndex>=0&&(s.y>.52||geo===coneGeo||geo===cylinderGeo||m===this.materials.blob)){
      // Index only the plant, not the grate or planter under it.
      b.trees??=[]
      b.trees[b.tiers.length]=this.treeIndex
   }
   b.tiers.push(tier)
 }
 shape(geo,x,y,z,w,h,d,c,m='solid',angle=0,cast=true){
   const o=this.origin,cos=Math.cos(o.angle),sin=Math.sin(o.angle)
   obj.position.set(o.x+x*cos+z*sin,y,o.z+z*cos-x*sin)
   obj.rotation.set(0,angle+o.angle,0)
   obj.scale.set(w,h,d)
   this.batch(geo,m,c,cast)
 }
 box(x,y,z,w,h,d,c,m='solid',angle=0,cast=true){
   this.shape(boxGeo,x,y,z,w,h,d,c,m,angle,cast)
 }
 slopeBox(x,y,z,w,h,d,dy,c,m='stone',cast=true){
   const p=this.point(x,z)
   obj.position.set(p.x,y,p.z)
   obj.rotation.set(-Math.atan2(dy,d),this.origin.angle,0,'YXZ')
   obj.scale.set(w,h,Math.hypot(d,dy))
   this.batch(boxGeo,m,c,cast)
 }
 // A plane along local Z, specified at its lower-Z and higher-Z ends.
 incline(x,z,w,d,y0,y1,c,m='stone'){
   const p=this.point(x,z),tilt=Math.atan2(y1-y0,d)
   obj.position.set(p.x,(y0+y1)*.5,p.z)
   obj.rotation.set(-HALF-tilt,this.origin.angle,0,'YXZ')
   obj.scale.set(w,Math.hypot(d,y1-y0),1)
   this.batch(planeGeo,m,c,true)
 }
 pole(x,y,z,r,h,c,m='solid',r2=r,cast=true){
   this.shape(r2===r?cylinderGeo:coneGeo,x,y,z,r,h,r,c,m,0,cast)
 }
 oval(x,y,z,a,b,d,c,m='solid',cast=true){this.shape(ballGeo,x,y,z,a,b,d,c,m,0,cast)}
 card(geo,x,y,z,w,h,tint,m,yaw,tilt,roll,shadow=true){
   const p=this.point(x,z)
   obj.position.set(p.x,y,p.z)
   obj.scale.set(w,h,w)
   obj.rotation.set(tilt,yaw+this.origin.angle,roll,'YXZ')
   this.batch(geo,m,tint,shadow)
 }
 beam(x1,y1,z1,x2,y2,z2,r,c,m='solid',taper=false,cast=true){
   const a=this.point(x1,z1),b=this.point(x2,z2),dv=v3(b.x-a.x,y2-y1,b.z-a.z)
   obj.position.set((a.x+b.x)/2,(y1+y2)/2,(a.z+b.z)/2)
   obj.scale.set(r,dv.length(),r)
   obj.quaternion.setFromUnitVectors(unitAxis,dv.normalize())
   this.batch(taper?coneGeo:cylinderGeo,m,c,cast)
 }
 tile(x,z,w,d,c,m='solid',y=.022,angle=0){
   const p=this.point(x,z)
   obj.position.set(p.x,y,p.z)
   obj.scale.set(w,d,1)
   obj.quaternion.setFromAxisAngle(unitAxis,angle+this.origin.angle).multiply(up)
   this.batch(planeGeo,m,c,false)
 }
 mark(x,z,w,d,angle=0,color=0x382b2b,y=.069){this.tile(x,z,w,d,color,'blob',y,angle)}
 simple(geo,material,x,y,z,angle=0,cast=true){
   const mesh=new T.Mesh(geo,material),p=this.point(x,z)
   mesh.position.set(p.x,y,p.z)
   mesh.rotation.y=this.origin.angle+angle
   mesh.castShadow=cast;mesh.receiveShadow=true
   this.group.add(mesh);return mesh
 }
 sign(text,x,y,z,w,h,options={},a=0){
   if(!text)return
   const key=text+JSON.stringify(options)
   let m=this.signs.get(key)
   if(!m){
     const tex=this.own(labelTexture(text,options))
     m=this.own(new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.068,depthWrite:false,toneMapped:false}))
     this.signs.set(key,m)
   }
   if(options.tilt){
     const p=this.point(x,z)
     obj.position.set(p.x,y,p.z)
     obj.rotation.set(options.tilt,this.origin.angle+a,0,'YXZ')
     obj.scale.set(w,h,1)
     this.batch(planeGeo,m,0xffffff,false)
   }else this.shape(planeGeo,x,y,z,w,h,1,0xffffff,m,a,false)
 }
 block(x,z,w,d,h=30,tag='solid',angle=0,bottom=0){
   const pt=this.point(x,z)
   this.blocks.push({...pt,w,d,h,tag,angle:this.origin.angle+angle,bottom,
      treeIndex:tag==='tree'?this.treeIndex:undefined})
 }
 flush(){
   flushSurfaces(this)
   for(const b of this.bins.values()){
     let n=b.color.length/3
     const mesh=new T.InstancedMesh(b.geo,b.m,n)
     const a=mesh.instanceMatrix.array,colors=new Float32Array(3*n)
     let offset=0
     const counts=[],trees=b.trees?new Int32Array(n).fill(-1):null
     for(let q=0;q<3;q++){
        for(let i=0;i<n;i++){
          if(b.tiers[i]!==q)continue
          for(let j=0;j<16;j++)a[16*offset+j]=b.mat[16*i+j]
          if(trees)trees[offset]=b.trees[i]??-1
          colors[3*offset]=b.color[3*i]
          colors[3*offset+1]=b.color[3*i+1]
          colors[3*offset+2]=b.color[3*i+2]
          offset++
        }
        counts.push(offset)
     }
     mesh.instanceColor=new T.InstancedBufferAttribute(colors,3)
     const alts=b.geo===this.foliageGeo?[planeGeo,planeGeo]:simpler.get(b.geo)
     if(counts[0]<n||alts){
        // Compute the full bound once. The reduced set can only shrink.
        mesh.computeBoundingSphere()
        this.reduced.push({mesh,counts,geos:[alts?.[0]||b.geo,alts?.[1]||b.geo,b.geo]})
     }
     mesh.castShadow=!!b.casts
     mesh.receiveShadow=true
     const batch=this.mobileBatches?.add(mesh,counts,trees)
     if(trees){
        // A single shared pointer per batch. Only struck trees copy matrices.
        const buf={mesh,batch,array:batch?.matrices||mesh.instanceMatrix.array}
        for(let i=0;i<n;i++)if(trees[i]>=0)this.grove[trees[i]].push(buf,i*16)
     }
     mesh.frustumCulled=true
     mesh.matrixAutoUpdate=false
     if(b.m===this.materials.blob)mesh.renderOrder=1
     this.group.add(mesh)
   }
   this.bins.clear()
   this.impactFaces=new Float32Array(this.impactFaces)
 }
 update(dt,elapsed,cam){
   const q=this.stage.level
   if(q!==this.lastQuality){
      for(const {mesh,counts,geos} of this.reduced){
        mesh.count=counts[q];mesh.geometry=geos[q];mesh.visible=counts[q]!==0
      }
      this.lastQuality=q
   }
   this.mobileBatches?.update(cam,q)
   for(const f of this.tickers)f(dt,elapsed,cam)
   for(const [m,range] of this.lod)m.visible=cam.position.distanceToSquared(m.position)<range*range
   const night=this.stage.shared.night.value
   this.stage.lightArea(this.staticLights,dt)
   for(const mat of this.signs.values())mat.color.setScalar(1-night*.313)
   for(const mat of this.glow)mat.opacity=night*.62
 }
 dispose(){
   this.group.removeFromParent()
   this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
   for(const resource of this.trash)resource.dispose()
 }
}
