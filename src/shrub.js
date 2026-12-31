// Boxwood at the base of the two school motto features. A dark core sits
// under a curved outside layer of small, individually oriented leaf blades.
import {winterShrub} from './winter-boughs.js'
import * as T from 'three'
import {random,PI,TAU} from './math.js'
import {canvasTexture} from './geometry.js'

function branches(g){
 const r=random(98127)
 const map=g.own(canvasTexture(512,256,(ctx,W,H)=>{
   ctx.fillStyle='#565936';ctx.fillRect(0,0,W,H)
   for(let j=0;j<5720;j++){
      const x=r(0,W),y=r(-4,H+4),b=r(36,78)+13*(1-y/H)
      ctx.save()
      ctx.translate(x,y);ctx.rotate(r(-PI,PI))
      const s=r(.7,1.47);ctx.scale(s,s)
      ctx.fillStyle='hsl(65 18% '+b+'%)'
      ctx.beginPath()
      ctx.moveTo(-4.26,0)
      ctx.bezierCurveTo(-1.57,-4.71,3.37,-3.5,5.67,0)
      ctx.bezierCurveTo(3.43,2.81,-1.17,2.66,-4.26,0)
      ctx.fill()
      ctx.fillStyle='rgba(244,255,189,.48)';ctx.fillRect(-3,0,6,.338)
      ctx.restore()
   }
 }))
 const core=g.own(new T.MeshLambertMaterial({map}))
 const base=g.own(new T.SphereGeometry(.987,19,13))
 const pos=[],col=[],ind=[],normal=[]
 const yAxis=new T.Vector3(0,1,0)
 for(let i=0;i<438;i++){
    const y=r(-.927,1),a=(i*2.39996+r(-.01,.01)),f=Math.sqrt(1-y*y)
    const vec=new T.Vector3(f*Math.cos(a),y,f*Math.sin(a))
    const side=vec.clone().cross(yAxis).normalize().applyAxisAngle(vec,r(-PI,PI))
    const dir=vec.clone().cross(side).normalize().lerp(vec,r(.18,.806)).normalize()
    const shade=side.clone().cross(dir).normalize()
    const P=vec.clone().multiplyScalar(r(.948,1.02))
    const j=pos.length/3,size=r(.079,.139),value=r(.575,1.325)*(.84+.271*y)
    const leaf=(u,v,bend,light)=>{
       const loc=P.clone().addScaledVector(side,u*size*.574).addScaledVector(dir,v*size).addScaledVector(vec,bend)
       pos.push(...loc.toArray())
       normal.push(...shade.clone().lerp(vec,.677).normalize().toArray())
       col.push(value*light,value*light,value*light*.837)
    }
    leaf(0,-.864,-.02,.783);leaf(1,.019,0,.824);leaf(0,1.13,.006,1.11);leaf(-1,.016,-.013,1.056)
    ind.push(j,j+1,j+2,j,j+2,j+3)
 }
 const layer=g.own(new T.BufferGeometry())
 layer.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 layer.setAttribute('color',new T.Float32BufferAttribute(col,3))
 layer.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 layer.setIndex(ind)
 const foliage=g.own(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 winterShrub(g,core);winterShrub(g,foliage)
 return {layer,foliage,base,core}
}
export function shrub(g,x,y,z,w,h,d,tint,angle=0){
 const {base,core,layer,foliage}=g.shrubModel??=branches(g)
 g.shape(base,x,y,z,w,h,d,tint,core,angle,true)
 g.shape(layer,x,y,z,w,h,d,tint,foliage,angle,false)
}

