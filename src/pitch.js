import * as T from 'three'
import {Football,radius} from './football.js'
import {shadowShape} from './people.js'
import {dist,rotate,clamp} from './math.js'

// Truncate each icosahedron edge at one third to form a stitched 12/20-panel ball.
function panels(){
 const seed=new T.IcosahedronGeometry(1,0)
 const vertices=seed.attributes.position
 const points=[],colors=[],faces=new Map()
 const edge=(a,b)=>a.clone().lerp(b,1/3).normalize()
 const panel=(p,c)=>{
   const center=p.reduce((a,b)=>a.add(b),new T.Vector3()).normalize()
   const color=new T.Color(c),seam=new T.Color(0x262729)
   function triangle(a,b,c,tint){
      if(b.clone().sub(a).cross(c.clone().sub(a)).dot(center)<0)[b,c]=[c,b]
      for(const v of [a,b,c]){
         points.push(v.x*radius,v.y*radius,v.z*radius)
         colors.push(tint.r,tint.g,tint.b)
      }
   }
   for(let i=0;i<p.length;i++){
      const a=p[i],b=p[(i+1)%p.length]
      const u=a.clone().lerp(center,.046).normalize()
      const v=b.clone().lerp(center,.046).normalize()
      triangle(center,u,v,color)
      triangle(a,b,u,seam);triangle(u,b,v,seam)
   }
 }
 for(let i=0;i<vertices.count;i+=3){
    const tri=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(vertices,i+k))
    const hex=[]
    for(let j=0;j<3;j++){
       const a=tri[j],b=tri[(j+1)%3],id=a.toArray().join()
       const mark=edge(a,b)
       hex.push(mark,edge(b,a))
       if(!faces.has(id))faces.set(id,{center:a,points:[]})
       faces.get(id).points.push(mark)
    }
    panel(hex,0xf9f6ea)
 }
 for(const {center,points} of faces.values()){
    const x=points[0].clone().sub(center).normalize()
    const y=center.clone().cross(x).normalize()
    const angle=b=>Math.atan2(b.dot(y),b.clone().sub(center).dot(x))
    panel(points.sort((a,b)=>angle(a)-angle(b)),0x111a2c)
 }
 seed.dispose()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(points.map(k=>k/radius),3))
 return geo
}
export function makePitches(plan,parent){
 const fields=plan.sports.filter(s=>!s.noBall&&(s.kind==='track'||s.kind==='football'))
 if(!fields.length)return []
 const mesh=new T.Mesh(panels(),new T.MeshStandardMaterial({vertexColors:true,roughness:.73}))
 mesh.castShadow=mesh.receiveShadow=true
 return fields.map(track=>{
    const ball=new Football(track),model=mesh.clone(),shadow=shadowShape(.48,.382,.87)
    parent.add(model,shadow)
    const pitch={ball,model,shadow,track}
    refreshPitch(pitch,0)
    return pitch
 })
}
const axis=new T.Vector3()
export function refreshPitch({ball,model,shadow},dt){
 const {x,y,z}=ball.pos
 model.position.set(x,y,z)
 const v=rotate(ball.v.x,ball.v.z,ball.track.angle)
 axis.set(v.z,0,-v.x)
 const speed=axis.length()
 if(speed>.01)model.rotateOnWorldAxis(axis.normalize(),speed*dt/radius)
 shadow.position.set(x,.067,z)
 shadow.material.opacity=clamp(.98-y*.461,.09,.91)
}
// Keep the local campus record and lifetime total in a single save. Shared
// pitches call this only on the device of the player who last touched the ball.
export function recordGoal(game){
 const id=game.plan.id+':goals'
 game.honors?.advance('goals',1)
 const n=(game.catalog.records[id]||0)+1
 game.catalog.records[id]=n
 game.book.save()
 return n
}
export function playPitches(game,dt){
 for(const pitch of game.world.pitches){
    const b=pitch.ball
    const result=b.step(dt,game.hoops||game.race||game.job||game.flying?null:game.player)
    refreshPitch(pitch,dt)
    if(!result||dist(game.player,pitch.track)>pitch.ball.fd*.8+8||game.hoops||game.race)continue
    if(result.goal){
       const n=recordGoal(game)
       game.audio.success()
       game.note('球进了！　'+result.metres.toFixed(1)+' 米','本校区已进 '+n+' 球 · 足球将自动归位','soccer')
    }else if(result.out)game.note('球出界了','足球将自动归位','soccer')
 }
}
export function kicking(g){
 const t=g.t-g.kickAt
 if(!(t>=0&&t<.477)||g.player.ride||g.hoops)return
 const k=Math.sin(t/.477*Math.PI),a=g.hero
 a.limbs[1].thigh.rotation.x=1.31*k
 a.limbs[1].shin.rotation.x=-.58*k
 a.limbs[1].arm.rotation.z=.14+.76*k
 a.limbs[0].arm.rotation.z=-.14-.63*k
 a.chest.rotation.z=-.12*k
}
