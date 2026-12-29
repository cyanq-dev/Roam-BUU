import * as T from 'three'
import {group,discard} from './sculpt.js'
import {student,shadowShape} from './people.js'
import {local,dist} from './math.js'

// Every temporary object belongs to one match. Persistent campus geometry,
// the player's clothes, vehicle and the free-play football stay in the world.
export class EventScene{
 constructor(game,kind,title,frame=null){
    this.game=game;this.kind=kind;this.title=title
    this.root=group(game.world.moving,0,0,0,'sports-'+kind)
    this.frame=frame
    if(frame){
       this.root.position.set(frame.x,0,frame.z)
       this.root.rotation.y=frame.angle||0
    }
    this.age=0
 }
 point(x,z){return local(this.frame,x,z)}
 athlete(seed,style){
    const model=student(style?{hero:true,style}:{seed,runner:true})
    model.root.scale.setScalar(1)
    const shadow=shadowShape(1.15,.82,.64)
    this.root.add(model.root,shadow)
    return {model,shadow}
 }
 stand(a,x,z,y=.063,yaw=0){
    a.model.root.position.set(x,y,z)
    a.model.root.rotation.set(0,-yaw,0,'YXZ')
    a.shadow.position.set(x,.081,z)
 }
 view(where,to,fov){
    const g=this.game,c=g.stage.camera
    c.position.set(where.x,where.y,where.z)
    c.lookAt(to.x,to.y,to.z)
    if(Math.abs(c.fov-fov)>.015){c.fov=fov;c.updateProjectionMatrix()}
    c.updateMatrixWorld()
    g.hero.root.visible=g.player.ride?.type!=='car'
    g.shadow.visible=g.hero.root.visible&&!g.player.ride
    if(g.player.ride)g.player.ride.root.visible=true
    g.stage.scene.fog.density=g.light.density
 }
 clearGround(){
    const g=this.game
    for(const a of g.world.people.list){
       if(dist(a,g.player)<12||this.frame&&dist(a,this.frame)<10)a.a.root.visible=a.shadow.visible=false
    }
 }
 dispose(){
    discard(this.root)
 }
}
export function basic(color,opacity=1){
 return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide,toneMapped:false})
}
export function hoop(parent,r,t,color,opacity=1){
 const mesh=new T.Mesh(new T.RingGeometry(r-t,r,40),basic(color,opacity))
 mesh.rotation.x=-Math.PI/2
 parent.add(mesh)
 return mesh
}
export function lightPaint(){
 return new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
}
export function movePlayer(g,where,yaw,pace=0){
 Object.assign(g.player,{x:where.x,z:where.z,y:.062,yaw,vx:0,vy:0,vz:0,duck:false,grounded:true,speed:pace})
}
export function scoreBest(g,key,n,lower=false){
 const r=g.catalog.records,prev=r[key]
 const changed=prev==null||(lower?n<prev:n>prev)
 if(changed){r[key]=n;g.book.save()}
 return {best:r[key],changed}
}
