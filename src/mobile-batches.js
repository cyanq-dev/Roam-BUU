import {Frustum,Matrix4,Vector3,Sphere,DynamicDrawUsage} from 'three'

// One GPU draw per original material/sector. Inside a large static sector,
// pack only visible groups of instances into the front of its buffers.
// No model matrix, route, hit box or permanent object is changed.
const boxSize=new Vector3(),mat=new Matrix4(),scale=new Vector3(),shape=new Sphere()
function rangeOf(transform){
  const size=scale.setFromMatrixScale(transform).multiply(boxSize)
  const a=Math.abs(size.x),b=Math.abs(size.y),c=Math.abs(size.z)
  const long=Math.max(a,b,c)
  if(long>4.5)return Infinity
  const width=a+b+c-long-Math.min(a,b,c)
  // Thin railings, individual buds, and short window dividers only.
  // Keep anything substantial even at the far end of a playing field.
  return width<.061?33:width<.125?56:width<.207?89:width<.34?142:Infinity
}

export function groupInstances(mesh,counts,trees=null){
   if(mesh.count<38||mesh.material.transparent)return null
   const geometry=mesh.geometry
   if(!geometry.boundingBox)geometry.computeBoundingBox()
   if(!geometry.boundingSphere)geometry.computeBoundingSphere()
   geometry.boundingBox.getSize(boxSize)
   const M=mesh.instanceMatrix,C=mesh.instanceColor
   const groups=new Map()
   for(let i=0;i<mesh.count;i++){
      mat.fromArray(M.array,i*16)
      shape.copy(geometry.boundingSphere).applyMatrix4(mat)
      const {x,y,z}=shape.center
      const tier=i<counts[0]?0:i<counts[1]?1:2
      const cutoff=rangeOf(mat)
      const key=[tier,Math.floor(x/18),Math.floor(y/18),Math.floor(z/18),cutoff].join('/')
      let cell=groups.get(key)
      if(!cell){
         cell={tier,cutoff,sphere:shape.clone(),ids:[],on:false}
         groups.set(key,cell)
      }else cell.sphere.union(shape)
      cell.ids.push(i)
   }
   if(groups.size===1&&groups.values().next().value.cutoff===Infinity)return null
   const cells=[...groups.values()]
   const original=trees?.slice()
   const matrices=new Float32Array(M.array.length),colors=new Float32Array(C.array.length)
   let start=0
   for(const cell of cells){
      cell.from=start
      for(const i of cell.ids){
         for(let a=0;a<16;a++)matrices[16*start+a]=M.array[16*i+a]
         for(let a=0;a<3;a++)colors[3*start+a]=C.array[3*i+a]
         if(trees)trees[start]=original[i]
         start++
      }
      cell.to=start
      cell.ids=null
   }
   // Three would otherwise learn a smaller bound from the first view.
   if(!mesh.boundingSphere)mesh.computeBoundingSphere()
   M.setUsage(DynamicDrawUsage)
   C.setUsage(DynamicDrawUsage)
   return {mesh,cells,matrices,colors}
}

function compact(batch,view,eye,level,zoom,force){
   const {mesh,cells,matrices,colors}=batch
   let changed=force||batch.dirty
   batch.dirty=false
   for(const c of cells){
      const d=eye.distanceToSquared(c.sphere.center),r=c.sphere.radius
      // Nearby casters just behind the camera can cast into view. Always keep them.
      const keep=r+(mesh.castShadow?34:6)
      const range=r+c.cutoff*zoom
      const on=c.tier<=level&&(d<=keep*keep||
         (d<=range*range&&view.intersectsSphere(c.sphere)))
      if(c.on!==on){c.on=on;changed=true}
   }
   if(!changed)return
   const M=mesh.instanceMatrix,C=mesh.instanceColor
   let count=0
   for(const c of cells){
     if(!c.on)continue
     M.array.set(matrices.subarray(c.from*16,c.to*16),count*16)
     C.array.set(colors.subarray(c.from*3,c.to*3),count*3)
     count+=c.to-c.from
   }
   mesh.visible=count>0
   mesh.count=count
   if(!count)return
   for(const attr of [M,C]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,count*attr.itemSize)
      attr.needsUpdate=true
   }
}

export class MobileBatches{
 constructor(){
    this.list=[]
    this.view=new Frustum()
    this.pv=new Matrix4()
    this.eye=new Vector3()
    this.face=new Vector3()
    this.dir=new Vector3()
 }
 add(mesh,counts,trees=null){
   const batch=groupInstances(mesh,counts,trees)
   if(batch)this.list.push(batch)
   return batch
 }
 update(camera,level){
    if(!this.list.length)return
    const eye=camera.position
    camera.getWorldDirection(this.dir)
    // Only a tier change resets the mesh counts outside the culler.
    // Changes to the chase camera FOV must not re-upload unchanged cells.
    const force=this.level!==level
    if(!force&&this.aspect===camera.aspect&&Math.abs(this.fov-camera.fov)<.3&&
       eye.distanceToSquared(this.eye)<.64&&this.face.dot(this.dir)>.9995)return
    this.level=level;this.fov=camera.fov;this.aspect=camera.aspect
    this.eye.copy(eye);this.face.copy(this.dir)
    // A guard band covers camera movement between updates and fast swipes.
    this.pv.copy(camera.projectionMatrix)
    this.pv.elements[0]*=.88
    this.pv.elements[5]*=.88
    this.view.setFromProjectionMatrix(this.pv.multiply(camera.matrixWorldInverse))
    for(const plane of this.view.planes)plane.constant+=1.5
    const zoom=level===2?Infinity:Math.max(1,camera.projectionMatrix.elements[5]*.55)*(level?1.6:1)
    for(const batch of this.list)compact(batch,this.view,eye,level,zoom,force)
 }
}
