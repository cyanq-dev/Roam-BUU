import * as T from 'three'

// Keep the real pose, clothing colours, backpack, gait and shadow. At a
// distance only a few pixels cover a limb. Render all those bones in one
// batch, without changing the actor hit boxes or simulation visibility.
const scale=new T.Vector3(),transform=new T.Matrix4(),colour=new T.Color()
const sphere=new T.Sphere(new T.Vector3(),3.7),vp=new T.Matrix4(),view=new T.Frustum()

export class DistantCrowd{
 constructor(parent,list,shadow){
    this.list=list;this.replaced=[]
    const geometry=new T.CapsuleGeometry(1,1.7,2,7).scale(1,1/3.7,1)
    const mesh=this.batch=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),Math.max(1,list.length*18))
    const flat=this.shades=new T.InstancedMesh(shadow.geometry,shadow.material,Math.max(1,list.length))
    mesh.name='distant-walkers';flat.name='walker-shadows';flat.renderOrder=2
    mesh.setColorAt(0,colour.set(0xffffff))
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    for(const o of [mesh,flat]){
       o.frustumCulled=false;o.visible=false;o.count=0
       o.instanceMatrix.setUsage(T.DynamicDrawUsage)
       parent.add(o)
    }
    mesh.castShadow=mesh.receiveShadow=true
 }
 part(j,y,z,w,h,d,tint){
    const m=this.batch,i=m.count++
    transform.makeTranslation(0,y,z).scale(scale.set(w,h,d)).premultiply(j.matrixWorld)
    m.setMatrixAt(i,transform)
    m.setColorAt(i,colour.set(tint))
 }
 person(a){
    const {shirt,sleeve,denim,skin,hair}=a.palette
    a.root.updateMatrixWorld(true)
    this.part(a.hips,.003,0,.18,.21,.126,denim)
    this.part(a.chest,.24,0,.202,.56,.137,shirt)
    this.part(a.head,.07,-.026,.103,.247,.114,skin)
    this.part(a.head,a.female?.082:.15,.022,.119,a.female?.292:.166,.113,hair)
    if(a.bag)this.part(a.chest,.237,.17,.172,.407,.145,0x2b3949)
    for(const {arm,fore,thigh,shin,foot} of a.limbs){
       this.part(arm,-.13,0,.079,.399,.084,sleeve)
       this.part(fore,-.132,0,.066,.343,.062,sleeve)
       this.part(fore,-.33,0,.046,.155,.046,skin)
       this.part(thigh,-.18,0,.095,.547,.106,denim)
       this.part(shin,-.192,-.01,.076,.514,.082,denim)
       this.part(foot,-.054,-.049,.076,.128,.138,0xe7e6df)
    }
 }
 begin(camera,quality){
    view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const range=[22,34,60][quality]*Math.max(1,camera.projectionMatrix.elements[5]*.52)
    this.batch.count=this.shades.count=0
    for(const l of this.list){
       const a=l.a
       if(!a.root.visible||l.react||l.reaction||l.impact||l.grace>0)continue
       sphere.center.copy(a.root.position);sphere.center.y+=.96
       const d2=sphere.center.distanceToSquared(camera.position)
       const on=view.intersectsSphere(sphere)
       if(on&&d2<range*range||!on&&d2<12*12)continue
       this.replaced.push(l)
       a.root.visible=l.shadow.visible=false
       if(!on)continue
       this.person(a)
       l.shadow.updateMatrix()
       this.shades.setMatrixAt(this.shades.count++,l.shadow.matrix)
    }
    for(const o of [this.batch,this.shades]){
       o.visible=o.count>0
       if(!o.visible)continue
       for(const attr of [o.instanceMatrix,o.instanceColor]){
          if(!attr)continue
          attr.clearUpdateRanges()
          attr.addUpdateRange(0,o.count*attr.itemSize)
          attr.needsUpdate=true
       }
    }
 }
 end(){
    for(const l of this.replaced)l.a.root.visible=l.shadow.visible=true
    this.replaced.length=0
    this.batch.visible=this.shades.visible=false
 }
}
