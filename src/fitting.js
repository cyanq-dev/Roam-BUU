import * as T from 'three'
import {student,pose} from './people.js'
import {spawnVehicle} from './vehicles.js'
import {discard} from './sculpt.js'
import {pointerXY} from './viewport.js'
import {clamp} from './math.js'

// One small studio, reused while the world is paused. No second animation loop.
export class Fitting{
 constructor(stage){
    this.stage=stage
    this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
    this.renderer.outputColorSpace=T.SRGBColorSpace
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(31,1,.01,48)
    this.scene.add(new T.HemisphereLight(0xfff7ec,0xd1def0,1.86))
    for(const [color,intensity,x,y,z] of [[0xffefdd,1.89,3,4,-3],[0x85f1ff,2.58,-1.8,1.4,2.1],[0xc6ddff,1.2,-3,2,-2]]){
       const l=new T.DirectionalLight(color,intensity)
       l.position.set(x,y,z);this.scene.add(l)
    }
    this.canvas=this.renderer.domElement
    this.canvas.id='fitPreview'
    this.canvas.setAttribute('aria-label','拖动旋转三维预览')
    const element=this.canvas
    let drag=null
    element.onpointerdown=e=>{
       if(!e.isPrimary)return
       element.setPointerCapture(e.pointerId)
       drag=pointerXY(e)
    }
    element.onpointermove=e=>{
       if(!drag||!element.hasPointerCapture(e.pointerId))return
       const q=pointerXY(e)
       this.turn((q.x-drag.x)*.014,(q.y-drag.y)*.0045);drag=q
    }
    element.onlostpointercapture=()=>drag=null
    element.onwheel=e=>{
       e.preventDefault();this.scale=clamp(this.scale*Math.exp(-e.deltaY*.001),.65,2.25)
       this.repaint()
    }
    this.observer=new ResizeObserver(()=>this.repaint())
 }
 bind(anchor){
    anchor.prepend(this.canvas)
    this.observer.observe(anchor)
 }
 turn(dx,dy=0){
    this.angle+=dx;this.tilt=clamp(this.tilt+dy,-.23,1.12)
    this.repaint()
 }
 frame(mode){
    this.canvas.parentNode?.classList.toggle('faceClose',mode==='portrait')
    this.mode=mode
    this.angle=mode==='ride'?1.02:mode==='portrait'?0:.17
    this.tilt=mode==='ride'?.205:mode==='portrait'?.018:.06
    this.scale=1
 }
 show(info,photo,ride){
    if(this.model)discard(this.model)
    if(ride){
       const v=spawnVehicle({x:0,z:0,yaw:0,type:ride,color:ride==='bicycle'?0x16b8ac:ride==='car'?0x8dacc4:0xc43e42},this.scene,this.stage,false,info[ride])
       this.model=v.root
       this.wide=ride==='car'
    }else{
       const h=student({hero:true,style:info,photo})
       this.model=h.root
       pose(h,0,0,.64)
       this.scene.add(h.root)
       const image=h.head.getObjectByName('localPortrait')?.userData
       if(image){
          const reload=()=>{
             if(this.model!==h.root)return
             if(image.ready)this.repaint()
             else if(performance.now()-since<3000)requestAnimationFrame(reload)
          }
          const since=performance.now();requestAnimationFrame(reload)
       }
    }
    this.repaint()
 }
 repaint(){
    if(this.request||!this.model)return
    this.request=requestAnimationFrame(()=>{
       this.request=0
       if(!this.model||!this.canvas.isConnected)return
       const w=this.canvas.clientWidth,h=this.canvas.clientHeight
       if(!w||!h)return
       const ratio=Math.min(devicePixelRatio,1.85,1100/Math.max(w,h))
       this.renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
       const close=this.mode==='portrait',ride=this.mode==='ride'
       const half=close?.29:ride?(this.wide?1.38:1.02):1.14
       const span=close?.22:ride?(this.wide?2.92:1.09):.59
       const height=close?1.59:ride?(this.wide?.87:.719):.934
       const d=Math.max(half,span*h/w)/Math.tan(Math.PI*31/360)/this.scale
       const cam=this.camera
       cam.aspect=w/h;cam.updateProjectionMatrix()
       cam.position.set(0,height+Math.sin(this.tilt)*d,-Math.cos(this.tilt)*d)
       cam.lookAt(0,height,0)
       this.model.rotation.y=this.angle
       this.renderer.render(this.scene,cam)
    })
 }
 end(){
    this.observer.disconnect()
    if(this.model)discard(this.model)
    this.model=null;this.canvas.remove()
    this.renderer.renderLists.dispose()
    this.renderer.setSize(1,1,false)
 }
}

// An imported file only enters a local Image and a 300×360 canvas. Never
// persist an unprocessed file or its metadata. A new photo starts as a draft.
export class Crop{
 constructor(img){
   this.img=img;this.zoom=115;this.x=0;this.y=0;this.roll=0
   this.node=document.createElement('canvas')
   this.node.width=300;this.node.height=360;this.node.id='faceCrop'
   this.ctx=this.node.getContext('2d',{willReadFrequently:true})
 }
 static async open(file){
    if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>16*1024*1024)throw Error('请选择 16 MB 内的 JPG、PNG 或 WebP')
    const url=URL.createObjectURL(file)
    try{
       const img=new Image()
       img.src=url
       await img.decode()
       if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>48000000)throw Error('照片过大')
       return new Crop(img)
    }finally{URL.revokeObjectURL(url)}
 }
 draw(){
    const c=this.ctx,b=this.img
    const scale=Math.max(300/b.naturalWidth,360/b.naturalHeight)*this.zoom/100
    const w=b.naturalWidth*scale,h=b.naturalHeight*scale
    c.fillStyle='#c79574';c.fillRect(0,0,300,360)
    c.save()
    c.translate(150+this.x*(w-228)/200,180+this.y*(h-255)/200)
    c.rotate(this.roll*Math.PI/180)
    c.drawImage(b,-w*.5,-h*.5,w,h)
    c.restore()
    return this.node.toDataURL('image/jpeg',.9)
 }
}
