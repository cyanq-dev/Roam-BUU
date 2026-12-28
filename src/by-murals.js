import * as T from 'three'
import {canvasTexture} from './geometry.js'
import {mass,obstacle} from './surface.js'
import {perimeter} from './outlines.js'
import {HALF,PI,random} from './math.js'
import {shrub} from './shrub.js'

// The paintings are new graphic interpretations of the themes in the
// survey: a city skyline, a roof, books and waves. No film pixels are used.
const stone=0x66656a,ivory=0xf3f0e8,metal=0xb0b6b7,ink=0x424548
function mural(g,w,h,x,y,z,paint,res=768,v=448){
 const map=g.own(canvasTexture(res,v,(c,W,H)=>{
    paint(c,W,H)
    const tint=c.createLinearGradient(0,0,0,H)
    tint.addColorStop(0,'rgba(34,40,56,.34)');tint.addColorStop(.21,'rgba(59,33,22,0)');tint.addColorStop(1,'rgba(71,55,34,.10)')
    c.fillStyle=tint;c.fillRect(0,0,W,H)
    const rand=random(52)
    for(let i=0;i<W*H/23;i++){
       c.fillStyle=i%2?'rgba(80,50,30,.058)':'rgba(255,250,225,.14)'
       c.fillRect(rand(0,W),rand(0,H),rand(.6,3.8),rand(.7,2.1))
    }
 }))
 const mat=g.own(new T.MeshLambertMaterial({map}))
 const geo=g.muralGeo??=g.own(new T.PlaneGeometry(1,1))
 g.shape(geo,x,y,z,w,h,1,0xffffff,mat,0,false)
}
function paint(c){
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const disc=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 const poly=(points,color)=>{
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
    c.closePath();c.fillStyle=color;c.fill()
 }
 return {rect,disc,poly}
}
function skyline(c,w,h){
 const {rect,disc,poly}=paint(c)
 const night=c.createLinearGradient(0,0,0,h)
 night.addColorStop(0,'#223b72');night.addColorStop(1,'#87c9e1')
 rect(0,0,w,h,night)
 disc(148,155,42,'#e4a244')
 for(let i=0;i<=11;i++)disc(204+i*16,126-Math.sin(i*.28)*18,12,'#b4d7ed')
 poly([[0,219],[w,69],[w,h],[0,h]],'#243a64')
 for(let row=0;row<9;row++){
    for(let i=0;i<34;i++)rect(i*23,229+row*31-i*4.44,15.1,24,(i*7+row)%5?'#7f9db7':'#d6e9d9')
 }
 for(let y of [209,325,399])poly([[0,y],[w,y-149],[w,y-138],[0,y+14]],'#ece9de')
 rect(196,111,346,264,'#f3ebdd')
 rect(208,126,322,243,'#564d51')
 for(let i=0;i<=25;i++)rect(211+i*12.5,113,4,222,'#f1e7d9')
 poly([[0,338],[478,338],[543,h],[0,h]],'#f5ced0')
 c.fillStyle='#b45a18';c.textAlign='center';c.font='bold 41px KaiTi,STKaiti,serif'
 c.fillText('北 京 联 合 大 学',258,406,442)
}
function city(i){
 return (c,w,h)=>{
    const {rect,disc,poly}=paint(c)
    const sky=['#f6eee1','#ffdfac','#87cbe2','#f1e5ce','#f0cda6','#f5ebdd','#72aec4'][i%7]
    rect(0,0,w,h,sky)
    for(let j=0;j<10;j++){
       const x=j*87,y=180+49*Math.sin(i*3+j*.72)
       disc(x,y,91,i===1||i===3?'#efac50':'#2278a1')
       disc(x+39,y+52,61,i===1||i===3?'#287b86':'#ffac4e')
    }
    if(i===2){
       rect(34,245,697,207,'#a33a31')
       const top=[[0,201],[45,208],[279,95],[436,95],[690,194],[759,174],[738,231],[0,251]]
       poly(top,'#333739');poly(top.map(([a,b])=>[a,b-22]),'#df932e')
       for(let j=0;j<10;j++)rect(67+j*69,245,15,144,'#e15d40')
       rect(313,237,124,185,'#393733')
    }else{
       const pal=['#314d55','#667899','#315f88','#adcbcb']
       for(let j=0;j<12;j++){
          const y=165+Math.sin(j*1.018-i)*64
          rect(j*66,y,70,h-y,pal[(j+i)%4])
          for(let k=1;k<7;k++)rect(j*66+13,y+k*31,32,11,'#e9d8a6')
       }
    }
    for(let j=0;j<20;j++)disc(j*43,426+Math.sin(j*.77)*31,52,i%2?'#30574e':'#326453')
 }
}
function waves(c,w,h){
 const {rect,disc,poly}=paint(c)
 rect(0,0,w,h,'#ebc778')
 for(let i=0;i<5;i++)for(let j=0;j<6;j++)disc(275+518*i+j*22,149+16*Math.cos(j),30,'#efece4')
 const ridge=(base,frequency,wave,phase,tint)=>{
    const points=[[0,h]]
    for(let x=0;x<=w;x+=3)points.push([x,base+wave*Math.sin(x*frequency+phase)+14*Math.sin(x*.013)])
    poly([...points,[w,h]],tint)
 }
 ridge(302,.008,56,1,'#ee7344')
 ridge(324,.008,55,1,'#ffbd84')
 ridge(345,.006,57,.6,'#f4e2d3')
 for(let j=0;j<5;j++){
    ridge(327+j*12,.009,79,.115*j,'#efdcc8')
    ridge(329+j*12,.009,79,.115*j,['#53929a','#206a89','#1c5972','#143458','#296d72'][j])
 }
 ridge(411,.007,25,1,'#f5a88b')
 // Xunzi, Encouraging Learning, as visible on this wall.
 for(const [x,s] of [[894,'积土成山 风雨兴焉 积水成渊 蛟龙生焉 积善成德 而神明自得'],[1908,'不积跬步 无以至千里 不积小流 无以成江海 骐骥一跃 不能十步 驽马十驾 功在不舍']]){
    c.textAlign='center';c.font='bold 38px KaiTi,STKaiti,serif'
    for(const [i,line] of s.split(' ').entries()){
       for(const [j,ch] of [...line].entries()){
          c.strokeStyle='#f8dfad';c.lineWidth=2.08;c.strokeText(ch,x-i*64,215+j*39)
          c.fillStyle='#393631';c.fillText(ch,x-i*64,215+j*39)
       }
    }
 }
}
function endArt(c,w,h){
 const {rect,disc,poly}=paint(c)
 rect(0,0,w,h,'#ece0b0')
 disc(78,423,143,'#9a3635')
 for(let k=0;k<3;k++){
    rect(121+63*k,124+45*k,27,151,'#447483')
    poly([[112+63*k,277+29*k],[176+63*k,277+29*k],[202+63*k,442],[72+63*k,438]],['#4e645a','#2d4257','#324f6f'][k])
 }
 c.fillStyle='#317c86';c.font='bold 53px Arial'
 for(let j=0;j<3;j++)c.fillText('BUU'[j],28+j*27,112+j*42)
 for(let j=0;j<9;j++)disc(3+j*61,441+14*Math.cos(j),29,'#708c54')
}

function pane(g,x,y,w,h){
 g.box(x,y,.089,w+.114,h+.112,.124,0x67696b)
 g.box(x,y,.149,w+.047,h+.052,.076,ivory)
 g.box(x,y,.197,w-.077,h-.077,.031,0x6c7472,'clearGlass',0,false)
 g.box(x+.038,y,.229,.059,h,.046,metal)
 g.box(x,y-h*.5,.241,w+.177,.072,.156,0xdecdc0)
}
function flight(g,w,y,d,lip=.416){
 const tread=(d-lip)/3
 g.box(0,y/2,lip/2,w,y,lip,stone,'stone')
 for(let i=0;i<3;i++){
    const cy=y-(y-.063)*i/3
    g.box(0,cy*.5,lip+(i+.5)*tread,w,cy,tread+.001,0x92908d,'stone')
    g.box(0,cy-.016,lip+(i+.5)*tread+.012,w+.061,.041,tread+.022,0xc4bcb3,'stone')
 }
 g.mark(0,.31,1.71*w,2.44)
}
function glassDoor(g,w,h,z,y){
 g.box(0,h*.5+y,z,w+.083,h+.108,.103,metal)
 g.box(0,h*.5+y,z+.067,w,h,.048,0x424b4a,'clearGlass')
 for(let i of [-1,0,1])g.box(i*.494*w,h*.5+y,z+.111,.054,h,.073,0x6f7371)
 g.box(0,h+y-.484,z+.124,w,.061,.047,metal)
 for(let i of [-1,1])g.box(i*.167,1.527,z+.18,.021,.609,.082,metal,'trim')
}
export function teachingWalk(g,b){
 const N=g.plan.byTeach
 g.at(N.x,N.z,N.angle,()=>{
    g.tile(-27.147,3.427,53.65,6.818,0xc2bbad,'pave',.048)
    for(let j=0;j<19;j++)g.tile(-27.147,.266+j*.351,53.65,.009,0x94918c,'solid',.051)
    for(let i=0;i<157;i++)g.tile(-i*.346,.5+3.041,.009,6.494,0x94918c,'solid',.051)
    for(let i=0;i<53;i++)g.tile(-i-.162,.994,.447,.054,0xb9938e,'solid',.059)
    g.tile(-26.26,.276,52.328,.58,0xd0c7aa,'pave',.055)
    const seq=[0,6.439,...Array.from({length:7},(_,i)=>6.439+6.07*(i+1)),53.345]
    for(const [i,x] of seq.entries()){
       g.box(-x,2.553,.091,.357,3.915,.194,ivory)
       g.box(-x,.413,.098,.381,.737,.229,stone)
       if(!i)continue
       const prev=seq[i-1],span=x-prev,u=-(prev+x)*.5
       mural(g,span,3.745,u,2.646,.045,i===1?skyline:city(i-2))
       g.box(u,.418,.081,span,.705,.116,stone,'wall')
       g.box(u,.34,.151,span,.023,.023,0x8a8a89)
       for(let n=1;n<8;n++)g.box(-x+n*span/8,.583,.149,.013,.427,.023,0x81807e)
       if(i===1)pane(g,-3.325,2.367,1.948,1.553)
       else{
          pane(g,u-span*.25,2.367,1.904,1.551)
          if(i!==3&&i!==seq.length-1)pane(g,u+span*.25,2.367,1.904,1.551)
       }
    }
    // Horizontal shadows under the lip and the downpipe of the east bay.
    g.pole(-.885,2.092,.207,.053,4.078,ink)
    g.beam(-.885,4.11,.207,-.576,4.547,.224,.053,ink)
    for(let h of [.268,1.771,3.586,4.094])g.pole(-.885,h,.207,.069,.052,metal)
    g.at(-14.032,0,0,()=>{
       glassDoor(g,1.751,2.467,.159,.493)
       flight(g,2.622,.493,1.184)
       g.box(-1.243,1.967,.139,.598,.351,.096,0x744c35)
       g.sign('北教学区',-1.243,1.963,.191,.533,.118,{color:'#ffe4ba'})
       g.doors.push({...g.point(0,1.324),name:b.name,kind:'class',caption:'北教学区 · 课堂体验',angle:N.angle,yaw:-N.angle})
    })
    // Side door and east landing.
    g.at(.191,-4.828,HALF,()=>{
       mural(g,9.65,3.772,0,2.649,.13,city(1))
       g.at(3.142,0,0,()=>glassDoor(g,1.431,2.467,.149,.528))
    })
    g.at(1.446,-9.676,0,()=>{
       flight(g,2.891,.528,1.692,.837)
       for(const x of [-1.351,1.421]){
          for(let j=0;j<5;j++)g.pole(x,1.042,.148+.205*j,.026,1.095,metal)
          g.beam(x,1.565,.147,x,1.565,1.037,.031,metal)
          g.beam(x,1.565,1.034,x,1.163,1.706,.031,metal)
          g.pole(x,.62,1.706,.031,1.088,metal)
       }
       g.doors.push({...g.point(0,1.31),name:b.name,kind:'class',caption:'北教学区 · 东侧门厅',angle:N.angle,yaw:-N.angle})
    })
    g.box(.783,.391,-2.526,.981,.658,1.452,0x814f31,'stone')
    g.block(.799,-2.526,.953,1.431,1.864,'pot')
    for(let i=0;i<5;i++)shrub(g,.68,1.011+.49*i,-2.417,.596,.739,.456,0x466830)
 })
}
function bath(g,b){
 const N=g.plan.byTeach
 g.at(N.x,N.z,N.angle,()=>{
   g.tile(7.197,11.502,2.76,22.933,0x7e7871,'base',.054)
   g.box(5.851,.102,11.527,.156,.116,22.956,0xd6d5cb)
   g.tile(5.643,11.551,.12,22.958,0xe5ac32,'solid',.058)
   g.tile(3.257,11.511,4.776,22.974,0xd8d6ce,'road',.052)
   const line=12.932
   for(const loc of [7.456,line]){
      g.pole(-1.927,2.466,loc,.042,4.859,metal,'trim')
      g.beam(-1.927,4.852,loc,-1.927,4.207,loc+.597,.026,metal)
      for(const x of [7.949]){
         g.pole(x,2.426,loc,.039,4.785,metal,'trim')
         g.beam(x,4.776,loc,8.642,4.104,loc,.029,metal)
      }
      for(let h of [4.659,4.877])g.beam(-1.927,h,loc,8.812,h,loc,.035,metal)
      for(let k=0;k<25;k++)g.box(-1.88+k*.442,4.766,loc,.061,.221,.048,metal)
   }
   g.beam(7.949,4.871,7.456,7.949,4.871,12.932,.035,metal)
   g.at(8.656,11.536,-HALF,()=>{
      mural(g,22.896,4.523,0,2.281,.041,waves,2304,448)
      for(const x of [2.731,6.773,10.217,13.372,16.592,19.978]){
         const u=x-11.536
         pane(g,u,2.986,1.463,.648)
         for(let i=-3;i<=3;i++)g.box(u-.452,2.971+i*.076,.248,.437,.061,.04,ink)
      }
      g.at(4.076-11.536,0,0,()=>{
         g.box(0,1.665,.113,.987,3.159,.158,0x735c3e)
         g.box(0,1.67,.205,.909,3.059,.061,0xb3a891)
         g.box(0,2.179,.257,.647,.585,.043,glassTone,'glass')
      })
      for(let j=0;j<4;j++)g.box(-8.726+j*5.73,2.246,.054,.019,4.413,.018,0xba8e51)
   })
 })
}
const glassTone=0x727f7b
export function northOutbuilding(g,b){
 mass(g,b.ring,0,b.height,b.facade==='byBlock'?0xb7b8b5:0xe1cf95,0x989991)
 obstacle(g,b.ring,b.height)
 if(b.facade==='bath')bath(g,b)
 if(b.facade!=='byEnd')return
 const e=perimeter(b.ring)[b.front]
 g.at(e.x,e.z,e.angle,()=>{
    mural(g,e.len,5.612,0,2.947,.097,endArt,420,486)
    g.box(.834,2.673,.117,1.076,1.437,.084,0xc4c7ce)
    g.box(1.094,3.221,.178,.448,.259,.041,0x293759)
    for(let j=0;j<6;j++)g.box(.679,2.981-j*.127,.178,.458,.056,.044,0x787e88)
    g.box(0,4.872,.22,.419,.266,.253,ink)
    g.box(0,4.859,.343,.332,.187,.043,ivory)
    g.box(0,5.827,.111,e.len+.107,.113,.248,stone)
    g.box(1.605,.273,.466,1.574,.514,.967,0xc8bfae,'stone')
    g.block(1.637,.438,1.244,.967,.543,'ledge')
 })
}

