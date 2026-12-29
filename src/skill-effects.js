import * as T from 'three'
import {clamp} from './math.js'

// One reusable, depth-tested ribbon and a handful of short contact strokes.
// Samples are taken from the actual animated joint rather than from a canned
// circle around the player. The geometry is invisible when the move finishes.
const V=T.Vector3,N=960
const a=new V(),b=new V(),c=new V(),d=new V(),x=new V(),y=new V(),axis=new V(),normal=new V()
const cream=new T.Color(0xfff8de),gold=new T.Color(0xffbd45)
export class StrikeEffects{
 constructor(stage){
    this.camera=stage.camera
    this.geo=new T.BufferGeometry()
    this.pos=new T.BufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage)
    this.color=new T.BufferAttribute(new Float32Array(N*4),4).setUsage(T.DynamicDrawUsage)
    this.geo.setAttribute('position',this.pos);this.geo.setAttribute('color',this.color)
    this.mesh=new T.Mesh(this.geo,new T.MeshBasicMaterial({transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}))
    this.mesh.material.forceSinglePass=true
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=5
    stage.scene.add(this.mesh)
    this.clear()
 }
 clear(){this.line=[];this.flashes=[];this.mesh.visible=false}
 sample(pos,t,m){
    const last=this.line.at(-1)
    if(last&&last.m===m&&pos.distanceToSquared(last.pos)<.00036)return
    this.line.push({pos:pos.clone(),t,m})
    if(this.line.length>26)this.line.shift()
 }
 flash(pos,t,yaw,heavy){
    this.flashes.push({pos:pos.clone(),t,yaw,heavy})
    if(this.flashes.length>6)this.flashes.shift()
 }
 vert(v,col,alpha){
    const i=this.count++
    this.pos.setXYZ(i,v.x,v.y,v.z)
    this.color.setXYZW(i,col.r,col.g,col.b,alpha)
 }
 draw(t,hidden,fp){
    const list=this.line,marks=this.flashes
    while(list.length&&t-list[0].t>.165)list.shift()
    while(marks.length&&t-marks[0].t>.182)marks.shift()
    this.count=0
    if(hidden||!list.length&&!marks.length){this.mesh.visible=false;return}
    const mat=this.camera.matrixWorld
    x.setFromMatrixColumn(mat,0);y.setFromMatrixColumn(mat,1)
    const glow=fp?.48:1
    for(let i=1;i<list.length;i++){
       const p=list[i-1],q=list[i]
       if(q.m!==p.m||q.t-p.t>.072)continue
       const w=clamp(1-(t-q.t)/(q.m.sweep?.165:.108),0,1)
       if(!w)continue
       axis.subVectors(p.pos,q.pos)
       normal.subVectors(this.camera.position,q.pos).cross(axis).normalize()
       const width=w*(q.m.sweep?.034:.017)
       a.copy(p.pos).addScaledVector(normal,width*.83)
       b.copy(p.pos).addScaledVector(normal,-width*.83)
       c.copy(q.pos).addScaledVector(normal,width)
       d.copy(q.pos).addScaledVector(normal,-width)
       const alpha=glow*w*.63
       this.vert(a,cream,alpha);this.vert(b,gold,0);this.vert(c,cream,alpha)
       this.vert(b,gold,0);this.vert(c,cream,alpha);this.vert(d,gold,0)
    }
    for(const f of marks){
       const k=clamp((t-f.t)/.182,0,1),fade=glow*(1-k*k),r=f.heavy?.427:.31
       for(let i=0;i<11;i++){
          const angle=i*2.4+f.yaw
          axis.copy(x).multiplyScalar(Math.cos(angle)).addScaledVector(y,Math.sin(angle))
          normal.copy(y).multiplyScalar(Math.cos(angle)).addScaledVector(x,-Math.sin(angle))
          const radius=r*(.66+.34*Math.sin(i*3.19+1))
          const near=radius*(.096+.92*k),far=radius*(.6+.47*Math.sqrt(k))
          const width=(.007+.007*(i%3))*fade
          a.copy(f.pos).addScaledVector(axis,near).addScaledVector(normal,width)
          b.copy(f.pos).addScaledVector(axis,near).addScaledVector(normal,-width)
          c.copy(f.pos).addScaledVector(axis,far)
          this.vert(a,cream,fade);this.vert(b,cream,fade);this.vert(c,i%2?gold:cream,fade*.76)
       }
    }
    this.mesh.visible=this.count>0
    if(!this.mesh.visible)return
    this.geo.setDrawRange(0,this.count)
    this.pos.needsUpdate=this.color.needsUpdate=true
 }
}
