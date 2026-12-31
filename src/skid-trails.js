import * as T from 'three'
import {DriftChain,driftKey,isSliding} from './winter-road.js'
const max=312

// Snow kicked up by the rear wheels, not a screen overlay. Keep one small
// reusable batch and allow the oldest particles to disappear into the road.
class Powder{
 constructor(parent){
    const mesh=this.mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
       new T.MeshBasicMaterial({color:0xe9f5ff,transparent:true,opacity:.62,depthWrite:false}),84)
    mesh.name='wheel-powder'
    mesh.frustumCulled=false;mesh.count=0
    parent.add(mesh)
    this.o=new T.Object3D()
    this.grains=[]
    this.seed=29;this.delay=0
 }
 random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
    return this.seed/4294967296
 }
 step(dt,v,level){
    const grains=this.grains,m=this.mesh,o=this.o
    this.delay-=dt
    if(v&&this.delay<=0){
       this.delay=level<1?.055:.027
       const s=Math.sin(v.yaw),c=Math.cos(v.yaw),force=Math.min(1,v.speed*.04+Math.abs(v.slip)*.75)
       for(const sign of [-1,1])for(let i=0;i<(level<1?1:2)&&grains.length<84;i++){
          const side=.8*sign,back=1.3+this.random()*.2
          const w=(this.random()*2+.4)*force*sign,u=this.random()*2.2+1.3
          grains.push({x:v.x+c*side-s*back,z:v.z+s*side+c*back,vx:c*w-s*u,vz:s*w+c*u,
             vy:(1.3+this.random()*1.95)*force,r:(.04+this.random()*.086)*force,age:0})
       }
    }
    let k=0
    for(const a of grains){
       const t=a.age+=dt,y=.14+t*(a.vy-4.9*t)
       if(y<.065||t>.58)continue
       o.position.set(a.x+a.vx*t,y,a.z+a.vz*t)
       o.scale.setScalar(a.r*(1-t/.58));o.updateMatrix()
       m.setMatrixAt(k,o.matrix)
       grains[k++]=a
    }
    m.count=grains.length=k;m.visible=!!k
    if(k)m.instanceMatrix.needsUpdate=true
 }
}
export class SkidTrails{
 constructor(parent){
   this.parent=parent
   this.bands=[]
   this.ptr=0
   this.obj=new T.Object3D()
   this.chain=new DriftChain()
 }
 allocate(){
   const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
   const m=this.mesh=new T.InstancedMesh(new T.PlaneGeometry(.155,1).rotateX(-Math.PI/2),mat,max)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.frustumCulled=false;m.count=0;m.name='tyre-marks'
   this.tint=new T.Color()
   this.parent.add(m)
 }
 settle(g,result=this.chain.end()){
   if(!result)return
   const key=driftKey(g.plan.id),records=g.catalog.records
   if(result.points>(records[key]||0)){
      result.best=true
      records[key]=result.points
      g.book.save()
   }
 }
 update(g,dt){
   if(!dt)return
   const v=g.player.ride,snow=g.climate.snow>.42
   const idle=g.race||g.sport||g.flying||g.inPhoto||g.room||g.takeover.locked||g.duo?.passenger?.aboard
   const use=snow&&!idle&&v?.type==='car'
   if(use){
       const d=this.prev===v?Math.hypot(v.x-this.x,v.z-this.z):0
       const done=this.chain.step(v,d,dt)
       if(done)this.settle(g,done)
   }else if(this.chain.ride||this.chain.summary)this.chain.clear()
   this.prev=use?v:null
   if(v){this.x=v.x;this.z=v.z}
   this.paint(g,v,dt)
 }
 // Derby vehicles have their own life cycle and never earn roaming points.
 paint(g,v,dt){
   if(!dt)return
   const t=g.t,snow=g.climate.snow>.42,sliding=isSliding(v)
   const trail=snow&&v&&!v.drift&&!g.flying&&!g.inPhoto&&!g.room&&Math.abs(v.speed)>1.35
   if(sliding&&snow&&!this.powder)this.powder=new Powder(this.parent)
   this.powder?.step(dt,snow&&sliding?v:null,g.stage.level)
   if(sliding||trail){
      if(!this.mesh)this.allocate()
      if(sliding&&(!this.scuff||t-this.scuff>.28)){this.scuff=t;g.audio.noise(snow?620:1250,.22,snow?.085:.13)}
      const s=Math.sin(v.yaw),c=Math.cos(v.yaw),car=v.type==='car'
      const pt=car?[-1,1].map(d=>({x:v.x-1.32*s+d*.81*c,z:v.z+1.32*c+d*.81*s})):
        [{x:v.x-.62*s,z:v.z+.62*c}]
      if(this.last===v){
        for(let i=0;i<pt.length;i++){
          const a=this.from[i],b=pt[i]
          const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
          // Accumulate short steps instead of losing tracks at high FPS.
          if(len<.115){pt[i]=a;continue}
          if(len>1.6)continue
          this.bands[this.ptr]={x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,len:len+.029,yaw:Math.atan2(dx,dz),at:t,dirty:true,
             width:car?sliding?1.31:1.03:.38,color:snow?sliding?0x506578:0x8096a1:0x181821}
          this.ptr=(this.ptr+1)%max
        }
      }
      this.from=pt
   }
   this.last=sliding||trail?v:null
   const m=this.mesh
   if(!m||!this.bands.length)return
   let visible=0,dirty=false
   for(let index=0;index<this.bands.length;index++){
      const b=this.bands[index],left=7-(t-b.at)
      if(left>0)visible++
      if(!b.dirty&&left>1.45||b.hidden)continue
      if(b.dirty){m.setColorAt(index,this.tint.set(b.color));dirty=true}
      this.obj.position.set(b.x,.086,b.z)
      this.obj.rotation.y=b.yaw
      this.obj.scale.set(Math.max(.00001,Math.min(1,left/1.45))*b.width,1,b.len)
      this.obj.updateMatrix()
      m.setMatrixAt(index,this.obj.matrix)
      m.instanceMatrix.needsUpdate=true
      b.dirty=false;b.hidden=left<=0
   }
   if(dirty)m.instanceColor.needsUpdate=true
   if(!visible){this.bands.length=0;this.ptr=0}
   m.count=this.bands.length
   m.visible=visible>0
 }
}
