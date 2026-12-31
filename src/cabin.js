import * as T from 'three'
import {Sculpt,group} from './sculpt.js'
import {PI,clamp} from './math.js'
import {canvasTexture} from './geometry.js'

const graphite=0x252e35,leather=0x1b2026,trim=0x556570,rubber=0x14191e
const brushed=0x98a6ad, lining=0x555c60, stripe=0x237d89, bone=0xe2e6e9, skin=0xf0b892

function display(root,x,y,z,w,h,map,angle=0,yaw=0){
 const screen=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}))
 screen.rotation.set(angle,yaw,0,'YXZ')
 screen.position.set(x,y,z)
 root.add(screen)
 return screen
}
function dashboard(root){
 const a=new Sculpt(2)
 a.box(0,.646,-.844,1.763,.602,.703,graphite,.094)
 a.box(0,.899,-.885,1.762,.13,.64,leather,.051)
 a.box(0,.784,-.52,1.699,.052,.114,trim,.013)
 a.box(0,.809,-.475,1.69,.008,.015,stripe,.004)
 for(let j=0;j<2;j++){
    const y=.748+j*.027
    a.box(0,y,-.479,1.604,.019,.041,rubber,.006)
    a.box(0,y+.007,-.459,1.604,.004,.006,brushed,.002)
 }
 a.box(-.344,1.042,-.88,.465,.206,.047,0x11161c,.022,[-.226,0,0])
 a.box(-.344,1.145,-.868,.469,.027,.112,leather,.013)
 a.box(.104,1.005,-.522,.38,.23,.041,rubber,.021,[-.217,-.16,0])
 a.box(.105,.903,-.469,.282,.007,.01,0x48cbd3,.004)
 a.box(-.356,.779,-.437,.172,.145,.31,leather,.044)
 a.box(0,.318,.354,.246,.29,1.64,graphite,.05)
 a.box(0,.463,.041,.201,.055,.538,rubber,.021)
 a.box(0,.476,.076,.162,.048,.389,trim,.023)
 a.box(0,.537,-.071,.062,.106,.071,leather,.021)
 a.box(0,.581,-.071,.076,.056,.092,brushed,.019)
 // Windshield, A-pillars, side doors, rear bench and headrests.
 a.box(0,1.747,.54,1.649,.128,1.891,lining,.086)
 a.box(0,1.712,-.388,1.49,.077,.182,graphite,.038)
 a.box(0,.139,.51,1.69,.138,2.43,rubber,.025)
 a.box(0,.44,1.222,1.57,.198,.545,leather,.067)
 a.box(0,.838,1.49,1.59,.713,.223,leather,.067,[-.164,0,0])
 for(const s of [-1,1]){
   a.rod(s*.876,.767,-1.185,s*.744,1.734,-.395,.056,graphite,.046)
   a.rod(s*.854,.844,-1.133,s*.735,1.73,-.392,.024,trim,.026)
   a.rod(s*.783,1.697,-.388,s*.791,1.68,1.49,.071,graphite)
   a.rod(s*.818,.714,.365,s*.728,1.718,.339,.078,graphite)
   a.rod(s*.84,.883,1.704,s*.713,1.709,1.28,.104,trim)
   a.box(s*.855,.522,.423,.143,.73,2.59,leather,.036)
   a.box(s*.799,.884,.351,.124,.055,2.48,trim,.011)
   a.box(s*.758,.669,-.029,.19,.076,.64,graphite,.022)
   a.box(s*.748,.754,-.239,.081,.028,.167,brushed,.012)
   a.box(s*.919,.992,-.81,.28,.155,.097,leather,.036,[0,-s*.15,0])
   a.box(s*.919,.994,-.771,.238,.123,.027,0x708997,.012,[0,-s*.15,0])
   a.box(s*.416,1.264,1.55,.298,.25,.164,graphite,.053)
   a.box(s*.416,.422,.255,.58,.246,.56,graphite,.077)
   a.box(s*.416,.836,.444,.567,.78,.159,leather,.06,[-.12,0,0])
   a.box(s*.416,1.268,.476,.294,.233,.137,graphite,.052)
 }
 a.rod(.014,1.717,-.474,.014,1.65,-.678,.019,rubber)
 a.box(.014,1.606,-.692,.296,.092,.036,0x16191b,.014)
 a.finish(root,new T.MeshStandardMaterial({vertexColors:true,roughness:.88,emissive:0x070809}),false)
}
function wheel(root){
 const column=group(root,-.35,.912,-.468)
 column.rotation.x=-.338
 const rim=group(column),sleeves=new Sculpt(2)
 const a=new Sculpt(2)
 a.pushGeo(new T.TorusGeometry(.174,.016,14,64),0,0,0,1,1,1,0x191e21)
 for(const s of [-1,1]){
   a.box(s*.095,0,.003,.132,.047,.043,graphite,.014,[0,0,s*.12])
   a.box(s*.104,.008,.022,.067,.022,.01,rubber,.005)
   for(let j=-1;j<=1;j++)a.box(s*.104+.019*j,.008,.028,.011,.006,.005,brushed,.002)
   a.rod(.024*s,-.019,.026,.04*s,-.162,0,.016,trim,.01)
   // Sleeve, ribbed cuff, curled fingers and thumb.
   sleeves.rod(.265*s,-.23,.28,.198*s,-.042,.064,.066,bone,.046)
   sleeves.rod(.201*s,-.047,.066,.19*s,-.027,.043,.046,0x244579,.042)
   sleeves.orb(.183*s,.001,.012,.037,.054,.048,skin,[.26,0,.2*s])
   for(let j=0;j<4;j++)sleeves.orb(.172*s,-.019+j*.017,-.009,.028,.011,.017,skin)
   sleeves.orb(.158*s,.033,.021,.014,.031,.018,skin,[.23,0,.39*s])
 }
 a.orb(0,-.01,.009,.083,.062,.049,leather)
 a.rod(-.024,.023,.056,0,-.006,.062,.004,brushed)
 a.rod(0,-.006,.062,.024,.023,.056,.004,brushed)
 a.finish(rim,new T.MeshStandardMaterial({vertexColors:true,roughness:.72,emissive:0x060607}),false)
 rim.sleeves=sleeves.finish(rim,new T.MeshStandardMaterial({vertexColors:true,roughness:.72}),false)
 return rim
}

import {CAR_KMH} from './car-body.js'
function cluster(ctx,speed,braking){
 ctx.fillStyle='#0c141b';ctx.fillRect(0,0,512,192)
 for(let k=0;k<2;k++){
    ctx.beginPath()
    ctx.arc(254,193,173,-PI*.944,-PI*(k?.944-.887*clamp(Math.abs(speed)/CAR_KMH,0,1):.057))
    ctx.strokeStyle=k?'#58ead5':'#274552';ctx.lineWidth=9;ctx.stroke()
 }
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle='#f7fbff';ctx.font='bold 104px Arial'
 ctx.fillText(Math.round(Math.abs(speed)),254,108)
 ctx.fillStyle='#9ebfce';ctx.font='bold 23px Arial'
 ctx.fillText('KM/H',254,168)
 ctx.fillStyle=braking?'#ff725e':'#59e2cd';ctx.font='bold 42px Arial'
 ctx.fillText(speed<-.1?'R':Math.abs(speed)<.1?'P':'D',42,119)
 ctx.fillStyle='#9ebfce';ctx.font='bold 18px Arial';ctx.fillText('MAX',459,90)
 ctx.fillStyle='#e7f6ff';ctx.font='bold 34px Arial';ctx.fillText(CAR_KMH,459,121)
}
function mapDisplay(game,ctx,car){
 const p=game.plan,nav=game.ui.map?.base
 ctx.fillStyle='#101f2c';ctx.fillRect(0,0,512,288)
 if(nav){
   ctx.save()
   ctx.translate(256,176);ctx.rotate(-car.yaw)
   ctx.scale(2.4,2.4)
   ctx.translate(-car.x,-car.z)
   ctx.drawImage(nav,-40,-40,p.w+80,p.d+80)
   if(game.line.length){
      ctx.strokeStyle='#ffbe3b';ctx.lineWidth=2.78;ctx.lineJoin='round'
      ctx.beginPath();ctx.moveTo(car.x,car.z)
      for(const v of game.line)ctx.lineTo(v.x,v.z)
      ctx.stroke()
   }
   ctx.restore()
 }
 ctx.fillStyle='#102430ee';ctx.fillRect(0,0,512,61)
 ctx.fillStyle='#eef5fd';ctx.font='bold 34px Microsoft YaHei, sans-serif'
 ctx.fillText(p.name+'校区',22,43)
 ctx.fillStyle='#9decd6';ctx.font='bold 36px Arial'
 ctx.fillText(game.climate.time,393,43)
 ctx.beginPath();ctx.moveTo(256,144);ctx.lineTo(237,191);ctx.lineTo(256,181);ctx.lineTo(275,191);ctx.closePath()
 ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.fillStyle='#0d5da6';ctx.fill();ctx.stroke()
}

export function driverEye(v,passenger=false){
 const x=passenger?.349:-.349
 return {x:v.x+x*Math.cos(v.yaw)-.104*Math.sin(v.yaw),y:1.438,z:v.z+x*Math.sin(v.yaw)+.104*Math.cos(v.yaw)}
}

// Built once per game. All eight campuses use this one instrument panel and
// rear-facing camera. The mirror is horizontally reversed at the UV level.
export class Cabin{
 constructor(stage){
    this.root=group(stage.scene)
    dashboard(this.root)
    this.rim=wheel(this.root)
    this.readout=canvasTexture(512,192,()=>{})
    this.nav=canvasTexture(512,288,()=>{})
    display(this.root,-.344,1.04,-.854,.425,.162,this.readout,-.226)
    display(this.root,.098,1.015,-.496,.357,.192,this.nav,-.217,-.16)
    this.back=new T.WebGLRenderTarget(640,100,{depthBuffer:true})
    this.cam=new T.PerspectiveCamera(23,6.4,.12,772)
    const reflect=(surface,x,w)=>{
       surface.material.toneMapped=true
       const a=surface.geometry.attributes.uv
       for(let i=0;i<a.count;i++)a.setX(i,1-x-w*a.getX(i))
    }
    reflect(display(this.root,.014,1.606,-.671,.274,.072,this.back.texture),.207,.586)
    for(const s of [-1,1]){
       reflect(display(this.root,s*.919,.994,-.755,.229,.113,this.back.texture,0,-s*.15),s<0?0:.703,.297)
    }
    this.next=0
 }
 sync(g,v){
   this.root.position.set(v.x,.056,v.z)
   this.root.rotation.y=-v.yaw
   this.rim.rotation.z=-v.steer*.98
   this.rim.sleeves.visible=!g.duo?.passenger?.aboard
   if(this.next>g.t&&this.root.visible&&this.name===g.plan.id)return
   this.name=g.plan.id
   this.next=g.t+[.216,.106,.068][g.stage.level]
   cluster(this.readout.image.getContext('2d'),v.speed*3.6,v.braking)
   mapDisplay(g,this.nav.image.getContext('2d'),v)
   this.readout.needsUpdate=this.nav.needsUpdate=true
   this.cam.position.set(v.x-Math.sin(v.yaw)*1.75,1.376,v.z+Math.cos(v.yaw)*1.75)
   this.cam.rotation.set(-.055,PI-v.yaw,0,'YXZ')
   const {renderer:r,scene}=g.stage,shadow=r.shadowMap
   const old=r.getRenderTarget(),auto=shadow.autoUpdate,needs=shadow.needsUpdate,pins=g.pins.visible
   this.root.visible=g.pins.visible=shadow.autoUpdate=shadow.needsUpdate=false
   try{
     r.setRenderTarget(this.back)
     r.render(scene,this.cam)
   }finally{
     r.setRenderTarget(old)
     shadow.autoUpdate=auto;shadow.needsUpdate=needs
     this.root.visible=true;g.pins.visible=pins
   }
 }
}
