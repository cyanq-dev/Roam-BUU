import * as T from 'three'
const max=200
export class SkidTrails{
 constructor(parent){
   this.parent=parent
   this.bands=[]
   this.ptr=0
   this.obj=new T.Object3D()
 }
 allocate(){
   const mat=new T.MeshBasicMaterial({color:0x181821,transparent:true,opacity:.54,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
   const m=this.mesh=new T.InstancedMesh(new T.PlaneGeometry(.145,1).rotateX(-Math.PI/2),mat,max)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.frustumCulled=false;m.count=0
   this.parent.add(m)
 }
 update(g,dt){
   const v=g.player.ride,t=g.t
   if(!dt)return
   const sliding=v?.type==='car'&&!v.drift&&v.speed>3&&Math.abs(v.slip)>.21
   if(sliding){
      if(!this.mesh)this.allocate()
      if(!this.scuff||t-this.scuff>.28){this.scuff=t;g.audio.noise(1250,.22,.13)}
      const s=Math.sin(v.yaw),c=Math.cos(v.yaw)
      const pt=[-1,1].map(d=>({x:v.x-1.32*s+d*.81*c,z:v.z+1.32*c+d*.81*s}))
      if(this.last===v){
        for(let i=0;i<2;i++){
          const a=this.from[i],b=pt[i]
          const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
          if(len<.018||len>1.6)continue
          this.bands[this.ptr]={x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,len:len+.025,yaw:Math.atan2(dx,dz),at:t,dirty:true}
          this.ptr=(this.ptr+1)%max
        }
      }
      this.from=pt
   }
   this.last=sliding?v:null
   const m=this.mesh
   if(!m||!this.bands.length)return
   let visible=0
   for(const [index,b] of this.bands.entries()){
      const left=7-(t-b.at)
      if(left>0)visible++
      if(!b.dirty&&left>1.45||b.hidden)continue
      this.obj.position.set(b.x,.086,b.z)
      this.obj.rotation.y=b.yaw
      this.obj.scale.set(Math.max(.00001,Math.min(1,left/1.45)),1,b.len)
      this.obj.updateMatrix()
      m.setMatrixAt(index,this.obj.matrix)
      m.instanceMatrix.needsUpdate=true
      b.dirty=false;b.hidden=left<=0
   }
   if(!visible){this.bands.length=0;this.ptr=0}
   m.count=this.bands.length
   m.visible=visible>0
 }
}
