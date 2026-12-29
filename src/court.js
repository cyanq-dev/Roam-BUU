import * as T from 'three'
import {lerp,dist,aim,walk,TAU,PI,clamp,smooth} from './math.js'
import {BALL_R,FiveShots} from './basketball.js'
import {canvasTexture} from './geometry.js'
import {shadowShape} from './people.js'

function leather(){
  return canvasTexture(512,256,(ctx,w,h)=>{
    const pixels=ctx.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const u=x*TAU/w,t=y*PI/h
       const a=Math.sin(t)*Math.cos(u),b=Math.sin(t)*Math.sin(u),c=Math.cos(t)
       const line=Math.min(Math.abs(a),Math.abs(c),Math.abs(Math.abs(b)-.572*(1-c*c)))
       const seam=.123+.877*smooth(.018,.043,line)
       const grain=.92+.08*Math.sin(x*1.721)*Math.sin(y*1.991)
       const i=4*(x+w*y)
       pixels.data.set([241*seam*grain,111*seam*grain,32*grain*seam+8,255],i)
    }
    ctx.putImageData(pixels,0,0)
  })
}
export function ballModel(stage){
 const root=new T.Group()
 const mesh=new T.Mesh(new T.SphereGeometry(BALL_R,30,21),new T.MeshStandardMaterial({map:leather(),roughness:.78}))
 mesh.castShadow=mesh.receiveShadow=true
 const shadow=shadowShape(.56,.428,.57)
 root.visible=false
 root.add(mesh,shadow)
 stage.scene.add(root)
 return {mesh,root,shadow}
}
export function newMatch(g,court){
 return new FiveShots(court,pt=>g.space.place(pt,.44),kind=>{
   const a=g.audio
   if(kind==='shoot')a.noise(1240,.152,.22)
   else if(kind==='bounce')bounce(a,.18)
   else if(kind==='swish'){a.noise(3540,.265,.22);a.success()}
   else if(kind==='rim'){a.tone(481,316,.24,.15);a.noise(530,.118,.16)}
   else a.noise(338,.23,.46)
 })
}
function bounce(a,amp){a.tone(151,69,.154,amp);a.noise(430,.131,amp*.73)}
export function courtPose(g,dt){
 const {player:p,hero:h,hoops:m,ball:prop}=g
 const phase=m.phase
 const yaw=m.setup.pt.yaw
 const co=Math.cos(yaw),si=Math.sin(yaw),idle=phase==='ready'
 const dribble=.5+.5*Math.cos(m.elapsed*10.3)
 if(idle&&dribble<.015&&!m.hitFloor)bounce(g.audio,.128)
 m.hitFloor=dribble<.045
 const release=phase==='release'?smooth(0,.233,m.elapsed):m.ball?1:0
 const rest=!m.ball?0:smooth(.58,1.15,m.ball.clock)
 const crouch=phase==='hold'?.56+.27*m.power:phase==='release'?.8*(1-release):0
 const jump=(release*(1-rest))*.167
 const follow=release*(1-rest)
 const height=(idle?-.085:-.145*crouch)+jump
 h.hips.position.y=.959+height
 h.chest.rotation.set(-.08-(idle?.19:.14*crouch)+follow*.11,0,0)
 h.head.rotation.x=.22-h.chest.rotation.x
 for(const {s,thigh,arm,fore,shin,foot} of h.limbs){
    const a=(idle?.423:.55*crouch)
    thigh.rotation.set(a+.079*s,0,.12*s)
    shin.rotation.x=-2*a
    foot.rotation.x=a+.15*jump
    if(idle){
      arm.rotation.x=s>0?.24+.378*dribble:.34
      arm.rotation.z=s>0?.199:-.17
      fore.rotation.x=s>0?.33+.507*dribble:.44
    }else{
      arm.rotation.x=lerp(.976+.26*crouch,2.25,follow)
      arm.rotation.z=-s*.176
      fore.rotation.x=lerp(1.4,.367,follow)
    }
 }
 let x,y,z
 if(m.ball){
    ({x,y,z}=m.ball)
    prop.mesh.rotation.x-=dt*8.78
 }else{
    const side=idle?.384:0
    const forward=idle?.48:lerp(.52,.42,release)
    x=p.x+si*forward+co*side;z=p.z-co*forward+si*side
    y=idle?.184+.908*dribble:lerp(1.47-.08*crouch,m.setup.launch.y,release)
    prop.mesh.rotation.set(-dribble*.34,-yaw,.64)
 }
 prop.mesh.position.set(x,y,z)
 prop.shadow.position.set(x,.078,z)
 prop.shadow.material.opacity=.725-clamp(y*.12,0,.59)
 prop.root.visible=true
}
export function courtCamera(g){
 const {player:p,hoops:m,stage:s}=g
 const {rim,pt}=m.setup
 const cam=s.camera,co=Math.cos(pt.yaw),si=Math.sin(pt.yaw)
 const back=4.71
 const v=walk(p,pt.yaw,-back)
 v.x+=co*1.88
 v.z+=si*1.88
 const look=m.ball?clamp((m.ball.y-2.03)*.34,0,1):0
 cam.position.set(v.x,2.026+look*.16,v.z)
 cam.lookAt(rim.x+.38*co,2.012+look*.53,rim.z+.38*si)
 const fov=52+(g.stage.camera.aspect<1?10:0)
 if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
 cam.updateMatrixWorld()
 g.hero.root.visible=true;g.shadow.visible=true
}

