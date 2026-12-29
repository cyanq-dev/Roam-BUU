import * as T from 'three'
import {canvasTexture} from './geometry.js'
import {clamp,TAU} from './math.js'
import {basic,hoop} from './sports-base.js'
import {group} from './sculpt.js'

// Event labels are ordinary meshes, owned and disposed by the event root.
export function tag(parent,text,color,w=1.14,follow=0){
 const tw=Math.max(224,text.length*54+86),height=92
 const map=canvasTexture(tw,height,(c,W,H)=>{
    c.fillStyle='#0b1c2f';c.strokeStyle=color;c.lineWidth=4
    c.beginPath();c.roundRect(4,4,W-8,H-25,22);c.fill();c.stroke()
    c.fillStyle=color
    c.beginPath();c.moveTo(W/2-12,H-22);c.lineTo(W/2+12,H-22);c.lineTo(W/2,H-5);c.fill()
    c.beginPath();c.arc(31,37,9,0,TAU);c.fill()
    c.fillStyle='#f7fbff'
    c.textAlign='center';c.textBaseline='middle';c.font='bold 43px "Microsoft YaHei",sans-serif'
    c.fillText(text,W/2+14,39,W-72)
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(1,height/tw),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false,fog:false
 }))
 parent.add(mesh);mesh.scale.setScalar(w)
 const eye=new T.Vector3()
 mesh.face=(cam,x,y,z)=>{
    mesh.position.set(x,y,z);mesh.quaternion.copy(cam.quaternion)
    // A rider or a pursuing runner can pass between the camera and hero.
    // Cap the angular size and hide labels entering the near plane.
    const depth=-eye.copy(mesh.position).applyMatrix4(cam.matrixWorldInverse).z
    const size=Math.max(w,Math.min(4.4,depth*follow))
    mesh.scale.setScalar(depth<1.45?0:Math.min(size,depth*.194))
 }
 return mesh
}
export function burst(parent){
 const root=group(parent),ring=hoop(root,1,.047,0xffc445,.8)
 const pieces=[],geo=new T.BoxGeometry(1,1,1),pale=basic(0xfff3bf),bright=basic(0xffb936)
 for(let i=0;i<11;i++){
    const spark=new T.Mesh(geo,i%3?bright:pale)
    pieces.push(spark);root.add(spark)
 }
 let age=1
 root.visible=false
 return {
   emit(x,y,z,color=0xffb936){
      root.position.set(x,y,z);root.visible=true;age=0
      bright.color.setHex(color);ring.material.color.setHex(color)
   },
   update(dt){
      if(!root.visible)return
      age+=dt
      const t=clamp(age/.35,0,1)
      if(t>=1){root.visible=false;return}
      ring.scale.setScalar(.16+.83*Math.sqrt(t))
      ring.material.opacity=.78*(1-t)
      pieces.forEach((m,i)=>{
         const a=i*2.4,d=t*(1.62+.26*Math.sin(i*9)),up=.31+(i%4)*.24
         m.position.set(Math.cos(a)*d,up*t*2.5-2.25*t*t,Math.sin(a)*d)
         m.rotation.set(.74*t+i,-a,.38+up-1.7*t)
         m.scale.set((.114+.26*(1-t))*(1-t),.052*(1-t),.043*(1-t))
      })
   }
 }
}
export function ribbon(root,color,capacity=20){
 const positions=new Float32Array(capacity*6)
 const geo=new T.BufferGeometry()
 const attrib=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',attrib)
 const idx=[],colors=[]
 for(let i=0;i<capacity;i++){
    if(i>0){const a=i*2;idx.push(a-2,a-1,a,a,a-1,a+1)}
    for(let k=0;k<2;k++)colors.push(1,1,1,.72*(1-i/(capacity-1)))
 }
 geo.setIndex(idx);geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 const material=basic(color,.86);material.vertexColors=true
 const mesh=new T.Mesh(geo,material)
 root.add(mesh);mesh.visible=false;mesh.frustumCulled=false
 let n=0,delay=0
 return (dt,pt,yaw,y,on,width=.115,reset=false)=>{
    if(reset){n=0;delay=0;mesh.visible=false;return}
    if(!on&&!n)return
    delay-=dt
    if(delay>0)return
    delay=.02
    if(on){
       positions.copyWithin(6,0,positions.length-6)
       const cx=width*Math.cos(yaw),cz=width*Math.sin(yaw)
       positions.set([pt.x-cx,y,pt.z-cz,pt.x+cx,y,pt.z+cz])
       n=Math.min(capacity,n+1)
    }else{positions.copyWithin(0,6);n--}
    attrib.needsUpdate=true
    mesh.visible=n>1
    geo.setDrawRange(0,Math.max(0,n-1)*6)
 }
}
