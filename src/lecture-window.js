import * as T from 'three'
import {HALF,PI,local,clamp} from './math.js'
import {perimeter} from './outlines.js'
import {screenBox} from './viewport.js'
import {useHeightField} from './shading.js'
import {classLight} from './class-light.js'

// The same 7A axes drive both sides of the window. Room z increases
// towards the left when looking out. The west extension has no identified
// window / classroom correspondence and deliberately gets no exterior.
export function resolveView(plan,opening){
 if(!opening||plan.id!=='bsh')return null
 const b=plan.buildings.find(b=>b.photo==='lecture')
 if(!b)return null
 const face=perimeter(b.ring).find(e=>opening.side*Math.cos(e.angle)>.9)
 if(!face)return null
 const offset=(b.axis7+plan.offset.x+opening.axis-face.x)/Math.cos(face.angle)
 if(Math.abs(offset)>face.len/2-b.unit*.91)return null
 return {...local(face,offset,.56),angle:face.angle,y:b.unit*(.588+(opening.level-1)*.914927)}
}

// Render the real outdoor scene through an off-axis frustum bounded by the
// reveal. Clip at the outside of the facade so the 7A wall never occludes
// the view and movement beside the sill produces correct parallax.
export function windowCamera(cam,frame,eye,wall,wide,h,y){
 const dist=Math.max(.065,eye.x-wall)
 const pos=local(frame,eye.z,-dist)
 cam.position.set(pos.x,frame.y+eye.y-y,pos.z)
 cam.rotation.set(0,frame.angle+PI,0,'YXZ')
 cam.near=dist;cam.aspect=wide/h
 cam.fov=2*Math.atan(h/(2*dist))*180/PI
 cam.projectionMatrix.makePerspective(eye.z-wide/2,eye.z+wide/2,
    y+h/2-eye.y,y-h/2-eye.y,dist,cam.far)
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 cam.updateMatrixWorld()
}
class View{
 constructor(g,view,wall,d){
    this.frame=view;this.wall=wall;this.wide=d-.2;this.y=1.887;this.h=1.873
    // Keep the same far plane as the main view so the 1050 m sky remains visible.
    this.cam=new T.PerspectiveCamera(56,1,.065,g.stage.camera.far)
    this.planes=new T.Frustum()
    this.pv=new T.Matrix4()
    this.lastEye=new T.Vector3(Infinity,Infinity,Infinity)
    this.last=-Infinity
    const width=screenBox.touch?640:g.stage.level<1?768:1280
    const target=this.rt=g.own(new T.WebGLRenderTarget(width,Math.ceil(width*this.h/this.wide),{stencilBuffer:false}))
    const mat=g.own(new T.MeshBasicMaterial({map:target.texture,fog:false}))
    this.pane=g.simple(g.own(new T.PlaneGeometry(this.wide,this.h)),mat,wall,this.y,0,HALF,false)
    this.pane.name='7A · 窗外'
    this.pane.updateMatrixWorld()
    this.box=new T.Box3().setFromObject(this.pane)
    this.renders=0
 }
 render(game){
    const {stage,world,room}=game,{renderer,scene,camera}=stage
    this.pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.planes.setFromProjectionMatrix(this.pv)
    if(this.closed||!this.planes.intersectsBox(this.box))return
    const eye=camera.position,moving=eye.distanceToSquared(this.lastEye)>.000016
    const delay=moving?(screenBox.touch||stage.level===0?.048:.021):game.climate.snow+game.climate.rain>.01?.0625:.21
    if(game.t-this.last<delay&&this.weather===game.climate.state.mode&&this.light===game.settings.light)return
    this.weather=game.climate.state.mode;this.light=game.settings.light
    this.lastEye.copy(eye);this.last=game.t
    const cam=this.cam
    windowCamera(cam,this.frame,eye,this.wall,this.wide,this.h,this.y)
    const previous=renderer.getRenderTarget()
    const layers=[room.g.group,game.hero.root,game.shadow,game.pins,world.g.group,world.moving]
    const visible=layers.map(layer=>layer.visible)
    const auto=renderer.shadowMap.autoUpdate,shadow=renderer.shadowMap.needsUpdate
    try{
       for(const o of layers)o.visible=false
       world.g.group.visible=true
       stage.dome.position.copy(cam.position)
       useHeightField(stage,world.g)
       game.climate.render(true)
       // Static campus only. Keep indoor avatar, moving cars, classmates
       // and personal outfits out of the secondary pass.
       world.g.update(0,game.t,cam)
       renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
       renderer.setRenderTarget(this.rt)
       renderer.render(scene,cam)
       this.renders++
    }finally{
       renderer.setRenderTarget(previous)
       renderer.shadowMap.autoUpdate=auto
       renderer.shadowMap.needsUpdate=shadow
       for(let i=0;i<layers.length;i++)layers[i].visible=visible[i]
       stage.dome.position.copy(eye)
       useHeightField(stage,room.g)
       game.climate.render()
    }
 }
}

const frame=0xe5e1d6,inner=0xb8b7a9
// Slight haze on the hinged panes. Looking past an open edge shows the
// unfiltered outdoor pass. Both banks share the same glass and geometry.
function glazing(g){
 const material=g.own(new T.MeshPhongMaterial({color:0xb6cfdc,specular:0xffffff,
    shininess:72,transparent:true,opacity:.105,depthWrite:false,side:T.FrontSide}))
 const pane=g.own(new T.PlaneGeometry(1,1))
 const out=g.own(new T.PlaneGeometry(1,1))
 const p=out.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,.24*p.getY(i))
 out.computeVertexNormals()
 return {pane,out,material}
}
function windowGroup(g,u,glass,qty=6){
 const w=u*.824,bar=2.396,base=.965,top=2.779
 for(const [y,c] of [[top,inner],[bar,frame],[base,inner]])g.box(0,y,.152,w+.1,.081,.134,c)
 for(let i=0;i<=qty;i++){
    const x=w*(i/qty-.5)
    g.box(x,(base+bar)/2,.171,.067,bar-base,.117,frame)
    if(!(i%2))g.box(x,(top+bar)/2,.159,.065,top-bar,.12,frame)
 }
 g.shape(glass.pane,0,(top+bar)/2,.15,w-.061,top-bar,1,0xe2edf2,glass.material,0,false)
 for(let i=0;i<qty;i++){
    const l=w/qty-.058,x=w*((i+.5)/qty-.5)
    if(!(i%2)){
       g.shape(glass.pane,x,(base+bar)/2,.16,l+.02,bar-base,1,0xfffffe,glass.material,0,false)
       continue
    }
    g.shape(glass.out,x,(1.066+bar-.043)*.5,.05,l,bar-1.109,1,0xfaeeef,glass.material,0,false)
    g.box(x,bar-.047,.206,l,.032,.053,0x918978)
    g.box(x,1.073,-.051,l-.012,.027,.044,0x756f62)
    // Top hinge and outward-projected lower rail, as in BUU gallery 6.
    for(const s of [-1,1])g.beam(x+s*l*.48,bar-.043,.17,x+s*l*.48,1.066,-.07,.025,frame,'solid',false,false)
    g.box(x,1.062,-.07,l,.062,.051,frame)
    g.box(x,1.017,.225,.19,.035,.038,0x7c7c72,'trim')
    g.box(x,1.045,.25,.113,.042,.027,frame)
 }
 for(const s of [-1,1]){
    g.box(s*w/2,1.869,.198,.087,1.922,.172,inner)
    g.box(s*w/2,1.869,.279,.047,1.922,.039,frame)
 }
}
function drapes(g,view,x,d){
 const pieces=[]
 const w=d*.51
 for(const side of [-1,1]){
    const count=screenBox.touch?48:78
    const geom=g.own(new T.PlaneGeometry(1,2.188,count,2))
    const p=geom.attributes.position
    for(let j=0;j<p.count;j++){
       const k=p.getX(j)+.5
       p.setXYZ(j,k*side,p.getY(j)-.012*Math.sin(k*20),.056*Math.sin(k*Math.PI*24))
    }
    geom.computeVertexNormals()
    const fabric=g.own(new T.MeshLambertMaterial({color:0x658597,side:T.DoubleSide}))
    const m=g.simple(geom,fabric,x+.462,1.92,side*(d*.5-.09),HALF,false)
    pieces.push(m)
 }
 let close=false,amount=0
 const station={x:x+.788,z:-d*.5+1.49,r:1.12,kind:'windowDrape',label:'拉上窗帘',toggle(){
    close=!close
    station.label=close?'拉开窗帘':'拉上窗帘'
    if(view)view.closed=false
 }}
 g.stations.push(station)
 for(const part of pieces)part.scale.x=.273
 g.tickers.push(dt=>{
    if(amount===+close)return
    amount=clamp(amount+(close?1:-1)*dt*1.16,0,1)
    const f=amount*amount*(3-2*amount)
    if(g.drapeLight)g.drapeLight.value=1-f
    for(const part of pieces)part.scale.x=.273+(w-.273)*f
    if(view)view.closed=amount===1
 })
}

// The photo supports a broad band of transoms, outward opening sashes,
// light curtains, a radiator and dark seat backs. Furniture counts and
// individual open panes are game details, not a room-by-room inventory.
export function classroomWindow(g,j,campus,x,d){
 const wall=-x+.126,origin=campus&&resolveView(campus,j.opening)
 classLight(g,x,d*.5,origin)
 let view=null
 if(origin){
    view=g.classView=new View(g,origin,wall-.203,d)
    // Leave a true opening rather than stacking a lit panel over a wall.
    g.box(-x,.476,0,.218,.952,d,0xe6e3d8,'wall')
    g.box(-x,3.065,0,.218,.566,d,0xe6e3d8,'wall')
 }else{
    g.box(-x,1.68,0,.218,3.36,d,0xe6e3d8,'wall')
    g.box(wall+.002,1.894,0,.027,1.818,d-.201,0xc3d5dc,'bright')
 }
 g.at(-x,0,HALF,()=>{
    const u=d*.5,glass=glazing(g)
    for(const sign of [-1,1])g.at(sign*u*.5,0,0,()=>windowGroup(g,u,glass))
    for(const i of [-1,0,1]){
       const w=(i?.089:.18)*u
       g.box(i*(d*.5-w*.5),1.877,.075,w,1.89,.265,0xe1ddcd,'wall')
    }
    g.box(0,.914,.139,d,.093,.437,0xc5b9a5)
    g.box(0,.956,.141,d,.029,.451,0xeddfcc)
    g.box(0,2.981,.352,d,.091,.332,0xdbd7cd)
    // Low radiator behind the curtain rail, clear of the aisle.
    for(let i=0;i<16;i++)g.box(-d/2+.52+i*.079,.526,.22,.061,.559,.221,0xacb0ae)
    for(const h of [.296,.739])g.beam(-d/2+.313,h,.213,-d/2+1.97,h,.213,.048,0xbfc2be)
    g.pole(-d/2+.348,.413,.218,.026,.78,0x9b9e97)
 })
 drapes(g,view,-x,d)
}
