// Teaching building 305, June 2026 class photographs. This is a playable
// interior study. Dimensions are game space. Nothing accesses the camera,
// microphone or a streaming service on the computer.
import * as T from 'three'
import {installBoard} from './blackboard.js'
import {PI,HALF} from './math.js'
import {canvasTexture,planeGeo} from './geometry.js'
const wood=0xcda875,grey=0xa8afa8,dark=0x353638

function ring(g){
 const x=2.431,z=-3.891
 for(let j=0;j<3;j++){
    const a=j*PI*2/3
    g.beam(x,.49,z,x+.427*Math.sin(a),.068,z+.427*Math.cos(a),.021,dark)
 }
 g.pole(x,.839,z,.023,1.61,dark)
 const tube=g.own(new T.TorusGeometry(.298,.041,12,60))
 const lit=g.own(new T.MeshBasicMaterial({color:0xfff8dd,toneMapped:false}))
 g.simple(tube,lit,x,1.751,z)
 const point=g.simple(g.own(new T.BoxGeometry(.154,.285,.032)),g.own(new T.MeshPhongMaterial({color:0x1b1b21})),x,1.751,z)
 g.pole(x,1.571,z,.014,.25,dark)
 g.box(x,1.762,z+.019,.124,.242,.01,0x464a58)
 g.block(x,z,.655,.673,2.1,'stand')
 const glow=new T.PointLight(0xfff4db,3.1,5.04)
 glow.position.set(x,1.751,z-.318)
 point.parent.add(glow)
 const state={mode:1,lit,glow}
 g.studio.light=state
 g.stations.push({x:x+.716,z:z-.035,r:1.49,kind:'ring',label:'调节补光灯'})
}
export function lightMode(room){
 const {light}=room.g.studio
 light.mode=(light.mode+1)%3
 const j=light.mode
 light.lit.color.set([0x35373a,0xfff8dd,0xcdeaff][j])
 light.glow.color.copy(light.lit.color)
 light.glow.intensity=[0,3.1,4.621][j]
 return ['关闭','暖光','冷光'][j]
}
export function nextSlide(room){
 const {slides}=room.g.studio
 const k=(slides.i+1)%slides.photos.length
 slides.i=k
 // Read already bundled, in-game campus postcards only. Draw the label
 // into the projector image so changing it does not allocate GPU resources.
 const show=()=>{
    if(k!==slides.i||!room.g.group.parent)return
    const c=slides.map.image.getContext('2d')
    const photo=slides.photos[k]
    c.save()
    c.fillStyle='#1f302f';c.fillRect(0,0,c.canvas.width,540)
    c.translate((c.canvas.width-960)/2,0)
    if(photo.naturalWidth){
       const fit=Math.min(960/photo.naturalWidth,540/photo.naturalHeight)
       const w=photo.naturalWidth*fit,h=photo.naturalHeight*fit
       c.drawImage(photo,(960-w)*.5,(540-h)*.5,w,h)
    }
    c.textAlign='left';c.fillStyle='rgba(7,34,39,.86)';c.fillRect(26,432,319,77)
    c.fillStyle='#f5f1df';c.font='bold 35px "Microsoft YaHei"'
    c.fillText((k+1)+' / 8   '+slides.names[k],44,483)
    c.restore()
    slides.map.needsUpdate=true
 }
 const img=slides.photos[k]
 if(img.complete)show()
 else img.onload=show
 return slides.names[k]
}
export function commerceStudio(g,table,chair,names){
 const w=12.42,d=16.51,h=3.9
 g.plan.bounds={x:0,z:0,w:w-.28,d:d-.28}
 const a=w/2,b=d/2
 g.tile(0,0,w,d,0x807e73,'pave',.042)
 g.box(0,h,0,w,.131,d,0xf4f3ec)
 for(let s of [-1,1]){
    g.box(0,h*.5,b*s,w,h,.164,0xedece4,'wall')
    g.box(0,.585,(b-.088)*s,w,1.17,.041,grey)
    g.box(a*s,.604,0,.164,1.208,d,grey)
    g.box(a*s,3.626,0,.169,.531,d,0xe1e2dc)
 }
 for(let j=-8;j<9;j++)g.box(0,3.93,j*.88,w,.018,.021,grey)
 for(let j=-1;j<=1;j++)for(let k=0;k<6;k++){
    const x=j*4.063,z=k*2.62-6.55
    g.box(x,3.804,z,.451,.102,1.68,grey)
    for(let side of [-1,1])g.box(x+side*.123,3.735,z,.171,.037,1.585,0xfff8e5,'bright')
 }
 g.box(a,2.255,0,.155,2.26,d,0xf5f2ef,'wall')
 g.box(-a-.054,2.307,0,.05,2.224,d,0xd7e7ea,'bright')
 for(let k=0;k<=16;k++)g.box(-a,2.292,k*.979-7.833,.117,2.221,.091,0x6e7977)
 g.box(-a,2.913,0,.135,.094,d,0x77817c)
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)g.pole(-a+.149,2.377,i*3.7+j*.128,.099,2.683,0xd5c8a2)
 g.box(a-.113,1.317,5.978,.105,2.634,1.799,0x724f3b)
 g.box(a-.184,1.774,5.932,.044,.914,.734,0x526e7a,'glass')
 for(let s of [-1,1])g.box(s*5.965,3.052,1.338,.288,.491,.19,dark)
 g.box(-2.769,3.507,-1.631,.093,.68,.109,grey)
 g.box(-2.769,3.186,-1.631,.543,.211,.427,0xeae9e3)
 g.box(-2.89,3.196,-1.861,.175,.124,.121,0xe5ffff,'bright')
 for(let j=0;j<7;j++){
   for(let k=-1;k<=1;k++){
      const x=k*4.12,z=-2.705+1.325*j,count=k===0?4:3
      const width=k===0?3.353:2.491
      table(g,x,z,width,.468,wood)
      g.box(x,.611,z-.16,width-.1,.357,.065,grey)
      for(let i=0;i<count;i++){
         const tx=x+width*((i+.5)/count-.5)
         chair(g,tx,z+.558,1,0x666b68)
         g.box(tx,.847,z+.788,.645,.519,.056,0x858c87)
         for(let j=-2;j<=2;j++)g.box(tx,.885+j*.053,z+.828,.493,.018,.027,0x565b5b,'solid',0,false)
      }
   }
 }
 g.box(0,2.089,-8.124,10.777,2.206,.148,0x485650)
 g.box(0,2.089,-8.021,10.569,2.078,.096,0x295151)
 g.box(0,2.148,-7.915,3.863,2.165,.061,0xf7f7eb)
 const map=g.own(canvasTexture(960,540,(c,W,H)=>{
    c.fillStyle='#e7efe9';c.fillRect(0,0,W,H)
    c.fillStyle='#16394c';c.textAlign='center';c.font='bold 79px KaiTi'
    c.fillText('校园影像课堂',W*.5,259)
    c.font='500 35px "Microsoft YaHei"'
    c.fillText('北京联合大学商务学院  /  305',W*.5,349)
 }))
 const slides={i:-1,map,names,photos:window.PLACES.map(src=>{const v=new Image();v.src=src;return v})}
 g.studio={slides}
 const mat=g.own(new T.MeshBasicMaterial({map,toneMapped:false}))
 g.simple(planeGeo,mat,0,2.148,-7.872,0,false).scale.set(3.792,2.133,1)
 installBoard(g,'商务学院 · 305',-3.583,2.079,-7.945,3.214,2.016,{x:-3.411,z:-7.24,r:1.531})
 table(g,.175,-5.922,3.42,.66,wood)
 g.box(.176,.534,-5.725,3.347,.671,.122,0x9e754e)
 g.box(1,.963,-5.839,.748,.277,.033,0xece9dd)
 g.sign('商务课堂',1,.965,-5.812,.668,.202,{color:'#a6432c'})
 g.box(-.88,.911,-5.955,.534,.094,.416,0x383840)
 g.sign('305',3.737,2.316,-7.851,1.832,.734,{font:'latin',color:'#e4dbba'})
 for(let j=-1;j<=1;j++)g.box(3.757,1.63+.097*j,-7.891,1.38+j*.405,.034,.037,0x9cb2a8)
 ring(g)
 g.stations.push({x:-.899,z:-5.208,r:1.388,kind:'slides',label:'播放下一张校园照片'})
 g.stations.push({x:.955,z:-5.233,r:1.396,kind:'quiz',label:'参加随堂小测'})
 return {spawn:{x:-2.271,z:7.116,yaw:.159},task:'校园影像课堂',title:'3 层 · 305 教室',hint:'陈设示意 · 讲台切换投影，灯架旁调节补光',welcome:'E 切换投影和灯光 · 仅游戏模拟，无摄像或录音'}
}
