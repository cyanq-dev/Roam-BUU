// A fictional hands-on exhibit for the documented 创格空间 entrance.
// No photos, uploaded files or online assets are required to make a pin.
import * as T from 'three'
import {canvasTexture,planeGeo} from './geometry.js'
import {PI,TAU,HALF,aim,clamp} from './math.js'
import {discard} from './sculpt.js'
const motifs=['银杏','海棠','操场']
const papers=['松石','珊瑚','靛青','琥珀']
const colors=['#0c746b','#bd4939','#38458b','#b77a20']
function print(ctx,W,id){
 const ink='#ffebc4'
 ctx.save()
 ctx.scale(W/512,W/512)
 ctx.translate(256,256)
 ctx.clearRect(-256,-256,512,512)
 const dot=(x,y,r,c)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=c;ctx.fill()
 }
 dot(0,0,253,'#d6b980')
 dot(0,0,242,colors[Math.floor(id/3)])
 ctx.lineWidth=4;ctx.strokeStyle=ink
 ctx.beginPath();ctx.arc(0,0,223,0,TAU);ctx.stroke()
 for(const s of [-1,1])for(let j=0;j<3;j++)dot(s*(177-4*j),j*25-14,4.77,ink)
 ctx.fillStyle=ink;ctx.lineWidth=12;ctx.lineCap='round'
 switch(id%3){
  case 0:
    ctx.beginPath();ctx.moveTo(17,101)
    ctx.bezierCurveTo(14,57,-8,22,-51,5);ctx.stroke()
    ctx.beginPath();ctx.moveTo(1,57)
    ctx.bezierCurveTo(-49,-14,-131,3,-143,-39)
    ctx.bezierCurveTo(-129,-101,-75,-141,-16,-133)
    ctx.lineTo(-4,-61);ctx.lineTo(11,-136)
    ctx.bezierCurveTo(89,-139,137,-83,145,-38)
    ctx.bezierCurveTo(102,-4,64,-26,1,57)
    ctx.fill()
    ctx.strokeStyle=colors[Math.floor(id/3)]
    ctx.lineWidth=3
    for(const s of [-1,1])for(let j=1;j<=5;j++){
       ctx.beginPath();ctx.moveTo(0,47)
       ctx.quadraticCurveTo(15*s,-6,s*(j*21),-106+2*j*j);ctx.stroke()
    }
    break
  case 1:
    ctx.save();ctx.translate(0,-23)
    for(let k=0;k<5;k++){
       ctx.rotate(TAU/5);ctx.beginPath()
       ctx.moveTo(0,-7);ctx.bezierCurveTo(-111,-81,-44,-154,0,-117)
       ctx.bezierCurveTo(45,-153,109,-81,0,-7);ctx.fill()
    }
    dot(0,0,33,colors[Math.floor(id/3)])
    for(let i=0;i<7;i++)dot(Math.cos(i*TAU/7)*22,Math.sin(i*TAU/7)*22,4.9,ink)
    dot(0,0,8,ink)
    ctx.restore();break
  case 2:
    ctx.lineWidth=8
    for(let i=0;i<3;i++){
       const r=54+18*i
       ctx.beginPath()
       ctx.arc(-63,-21,r,HALF,PI+HALF)
       ctx.arc(63,-21,r,-HALF,HALF);ctx.closePath();ctx.stroke()
    }
    ctx.strokeRect(-68,-56,136,70);ctx.beginPath();ctx.moveTo(0,-55);ctx.lineTo(0,12);ctx.stroke()
    dot(0,-21,17,ink);break
 }
 ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='bold 54px Arial';ctx.fillText('B U U',0,157)
 const gleam=ctx.createLinearGradient(-101,-216,70,179)
 gleam.addColorStop(0,'#fff8');gleam.addColorStop(.4,'#fff1');gleam.addColorStop(.47,'#fff0');gleam.addColorStop(1,'#fff2')
 dot(0,0,242,gleam)
 ctx.restore()
}
function pinName(id){return papers[Math.floor(id/3)]+' · '+motifs[id%3]}
export function outfit(hero,id){
 if(hero.custom){discard(hero.custom);hero.custom=null}
 if(!Number.isInteger(id)||id<1||id>12)return
 const tex=canvasTexture(256,256,(c,w)=>print(c,w,id-1))
 const mat=new T.MeshBasicMaterial({map:tex,alphaTest:.29,transparent:true})
 const badge=new T.Mesh(new T.PlaneGeometry(.108,.108),mat)
 badge.name=pinName(id-1)
 if(hero.sling){
    badge.position.set(-.129,.163,.237);badge.scale.setScalar(.74)
    badge.rotation.set(.04,.17,.16)
 }else{
    badge.position.set(.045,.201,.331)
    badge.rotation.z=-.143
 }
 hero.backpack.add(badge)
 hero.custom=badge
}
function preview(state){
 const id=state.color*3+state.style
 const t=state.texture,c=t.image.getContext('2d')
 print(c,512,id)
 t.needsUpdate=true
 for(const a of state.samples)a.position.y=a.userData.sy+(a.userData.id===id?.106:0)
}

export function workshop(g,table,chair){
 const fg=0x324952,pale=0xe8dab9,light=0xf7efe2,oak=0xb08660,ss=0xb7c1bc,red=0xc24d35
 const wall=0x203d3e,Z=-2.112
 const pin=g.own(canvasTexture(512,512,(c,w)=>print(c,w,0)))
 const finish=g.own(new T.MeshBasicMaterial({map:pin,alphaTest:.36,transparent:true}))
 const m=g.maker={texture:pin,color:0,style:0,samples:[],start:null}
 // A shallow pegboard rack of twelve stamp proofs. Each is an individual
 // object so the selected sample can lift from its shelf.
 g.box(0,2.193,-8.671,18.737,3.876,.376,wall)
 g.box(0,2.093,-8.441,5.953,3.537,.134,0x936b4d,'wall')
 for(let i=0;i<4;i++){
    const y=.818+i*.792
    g.box(0,y,-8.124,5.717,.128,.5,pale)
    for(let j=0;j<3;j++){
       const id=i*3+j
       const tex=g.own(canvasTexture(256,256,(c,w)=>print(c,w,id)))
       const mat=g.own(new T.MeshBasicMaterial({map:tex,alphaTest:.37,transparent:true}))
       const v=g.simple(planeGeo,mat,(j-1)*1.732,y+.343,-8.111,0,false)
       v.scale.set(.575,.575,1)
       v.userData={id,sy:y+.343}
       m.samples.push(v)
    }
 }
 for(const s of [-1,1]){
   g.box(s*6.121,2.227,-8.282,4.788,2.774,.224,0x142f32)
   g.sign(s===-1?'创 格 空 间':'徽 章 工 坊',s*6.121,2.484,-8.132,3.489,.856,{font:'kai',color:'#f2d3a4'})
   g.sign(s===-1?'垡 头  /  工 艺 楼':'游戏体验区',s*6.121,1.725,-8.129,2.484,.335,{color:'#bfe5da',spacing:.31})
   for(let j=-2;j<=2;j++){
      const x=s*6.084+j*.88
      g.box(x,.526,-7.914,.854,.92,.967,oak)
      g.box(x,.514,-7.424,.734,.769,.035,pale)
      g.box(x,.757,-7.381,.24,.073,.033,fg)
   }
   g.block(s*6.084,-7.913,4.4,1.06,1,'shelf')
   table(g,s*6.289,3.661,4.366,1.732,oak)
   for(const t of [-1,1])for(const j of [-1,0,1])chair(g,s*6.289+j*1.049,3.661+t*1.194,t,0x426868)
   for(let j=0;j<5;j++)g.box(s*6.289+j*.017,.888+.021*j,3.59,1.362,.022,.819,[whiteColor,0xbeddc1,0xe4d998][j%3],'wall',j*.065)
 }
 g.block(0,-8.411,18.78,.811,4.13,'display')
 const workstations=[
   [-4.96,'01','图案','stampDesign','更换徽章图案'],[-1.64,'02','底色','stampColor','更换徽章底色'],
   [1.64,'03','压制','stampPress','压制并佩戴徽章'],[4.96,'04','背包','stampPack','收起或佩戴徽章']]
 for(const [x,num,label,kind,action] of workstations){
    table(g,x,Z,3.161,1.47,oak)
    g.box(x,.875,Z,3.119,.035,1.432,0x255053)
    g.box(x,.573,Z+.653,3.03,.552,.131,fg)
    g.sign(num+'   '+label,x,.589,Z+.736,1.683,.377,{color:'#fff3df',h:135,spacing:.225})
    g.box(x,2.455,Z-.627,2.177,.693,.085,wall,'wall')
    for(const t of [-1,1])g.pole(x+t*.948,1.607,Z-.631,.037,1.55,ss)
    g.sign(num+'    '+label,x,2.464,Z-.575,1.746,.454,{color:'#f6edd6',h:155})
    const s={kind,label:action,x,z:Z+1.607,r:1.879}
    g.stations.push(s)
    if(kind==='stampPress')continue
    const size=.684,view=g.simple(planeGeo,finish,x,1.631,Z-.11,0,false)
    view.scale.set(size,size,1)
    g.box(x,1.631,Z-.239,.829,.832,.117,pale,'wall')
    g.pole(x,1.018,Z-.237,.053,.456,ss)
 }
 // Three cutting dies to the left and a row of paper rolls.
 for(let j=0;j<3;j++){
    const x=-4.96+(j-1)*.815
    const disc=m.samples[j].material
    g.pole(x,.945,Z+.364,.31,.116,ss,'trim')
    const face=g.simple(planeGeo,disc,x,1.015,Z+.364,0,false)
    face.rotation.x=-HALF;face.scale.set(.516,.516,1)
 }
 for(let j=0;j<4;j++){
    const x=-1.64+(j-1.5)*.584
    g.pole(x,1.047,Z+.366,.211,.318,Number.parseInt(colors[j].slice(1),16))
    g.pole(x,1.21,Z+.366,.124,.018,pale)
    g.pole(x,1.221,Z+.366,.08,.009,0x82684e)
 }
 for(let i=0;i<6;i++)g.box(4.96,.912+.033*i,Z+.418,1.156,.026,.489,i%2?0xbc8d5d:0xe5dbb7,'solid',.03*i)
 // The head and connecting rod translate with the lever. A small proof
 // appears to the right of the press only after the lever returns.
 const X=1.64,B=Z+.12
 g.box(X,.966,B,1.316,.149,.936,fg,'trim')
 for(const s of [-1,1])g.pole(X+s*.492,1.41,B-.163,.061,.848,ss,'trim')
 g.box(X,1.83,B-.093,1.167,.163,.424,red,'trim')
 g.pole(X,1.098,B,.297,.129,ss,'trim')
 g.box(X-.859,.96,B,.344,.143,.661,red,'trim')
 const spindle=g.own(new T.CylinderGeometry(1,1,1,32)),steel=g.own(new T.MeshStandardMaterial({color:ss,metalness:.541,roughness:.381}))
 const head=g.simple(spindle,steel,X,1.518,B)
 const shaft=g.simple(spindle,steel,X,1.798,B)
 head.scale.set(.292,.16,.292);shaft.scale.set(.083,.508,.083)
 const pivot=new T.Group()
 pivot.position.set(X+.669,1.821,B-.064);g.group.add(pivot)
 const arm=new T.Mesh(spindle,steel);arm.scale.set(.043,.81,.043);arm.position.y=.402;pivot.add(arm)
 const grip=new T.Mesh(spindle,g.own(new T.MeshStandardMaterial({color:0x743329})))
 grip.position.y=.772;grip.scale.set(.071,.293,.071);pivot.add(grip)
 const proof=g.simple(planeGeo,finish,X+.993,1.437,B+.181,0,false)
 proof.visible=false
 g.box(X+.993,1.017,B+.201,.654,.113,.526,ss)
 g.pole(X+.993,1.119,B+.158,.042,.262,ss)
 g.box(X,1.13,B+.276,.342,.069,.065,light)
 preview(m)
 g.tickers.push((dt,t)=>{
    const phase=m.start===null?-1:(t-m.start)/1.719
    const p=clamp(phase,0,1)
    const stroke=Math.min(1,Math.sin(PI*p)*1.18)**2
    head.position.y=1.518-.264*stroke
    shaft.position.y=1.798-.264*stroke
    pivot.rotation.x=.42+1.196*stroke
    proof.visible=phase>.86
    if(proof.visible)proof.scale.setScalar(.473+.057*Math.sin(clamp((phase-.86)*3.05,0,1)*PI))
    if(phase>=1&&m.done){const done=m.done;m.done=null;done()}
 })
 return {spawn:{x:0,z:7.271,yaw:0},title:'工艺楼  /  创格空间',task:'校园徽章工坊',hint:'游戏布景 · 到桌前按 E 选图案、换色、压制',welcome:'从左往右走近四张工作台，按 E 操作。徽章会佩戴在背包上。'}
}
const whiteColor=0xeee9e2

export function usePress(game,j){
 const m=game.room?.g.maker
 if(!m||m.done)return
 const t=game.t
 const face=aim(game.player,{x:j.x,z:-2.112})
 game.cam.yaw=game.player.yaw=face
 game.cam.pitch=.112
 const e=game.settings
 if(j.kind==='stampPack'){
    if(!e.pin&&!e.lastPin){
       game.note('还没有徽章','到左手的 03 号工作台按 E 压制一枚徽章')
       return
    }
    e.pin=e.pin?0:e.lastPin
    outfit(game.hero,e.pin)
    game.book.save()
    game.note(e.pin?'已佩戴 · '+pinName(e.pin-1):'徽章已收起','回到室外可看到背包，换装会保留徽章','check')
    return
 }
 if(j.kind==='stampPress'){
    const id=m.color*3+m.style+1
    m.start=t
    m.done=()=>{
       e.pin=e.lastPin=id
       game.catalog.records['ft:pin:'+id]=1
       game.book.save()
       outfit(game.hero,id)
       const n=Array.from({length:12},(_,i)=>game.catalog.records['ft:pin:'+(1+i)]===1).filter(Boolean).length
       game.room.hint='已集齐 '+n+' / 12　·　右侧工作台可取下徽章'
       game.audio.success()
       game.note('已佩戴 · '+pinName(id-1),'已制作 '+n+' 种　·　按退格键回到室外查看背包','check')
    }
    game.cam.pitch=.143
    game.audio.noise(488,.23,.106)
    game.note('压制中','请等压杆回弹')
    return
 }
 m.start=null
 if(j.kind==='stampDesign')m.style=(m.style+1)%3
 if(j.kind==='stampColor')m.color=(m.color+1)%4
 preview(m)
 const k=m.color*3+m.style
 game.room.hint='当前样式　'+pinName(k)+'　·　03 号工作台压制'
 game.note('样稿 · '+pinName(k),'按 E 继续切换，向右走到 03 号台压制')
 game.audio.noise(626,.071,.055)
}
