import {northWalk} from './north-walk.js'
import {northEntrance} from './north-square.js'
import {westStone,wingArt,roundStone} from './west-court.js'
import {southGate} from './south-gate.js'
import {teacherYard} from './teacher-yard.js'
import {byFields} from './beiyuan-yard.js'
import {beiyuanGate} from './beiyuan-gate.js'
import {northCourt} from './special-north.js'
import {specialGate,forecourt} from './special.js'
import {wishTree} from './wish.js'
import {roboticsField,mobileBoard,roboticsGate,bulletin} from './robot-yard.js'
import {shrub as plantedShrub} from './shrub.js'
import {lightWell,flowerGroup,livingLawn,flowerMat} from './lawn.js'
import {cap} from './surface.js'
import {perimeter,relative,pointInside} from './outlines.js'
import * as T from 'three'
import {northGate,businessFeature} from './commerce.js'
import {earth} from './globe.js'
import {environmentGate,environmentIsland,avenueLight} from './fatou-site.js'
import {collegeNames,collegeGate} from './features.js'
import {PI,TAU,HALF,pick,clamp,contains,segmentDistance,local,angleOf,dist} from './math.js'
import {v3,planeGeo,canvasTexture,decalMat,radialTexture} from './geometry.js'
import {trackMetrics} from './mobility.js'
import {lineCenters} from './sports-plan.js'

const grey=0x9ca5aa,iron=0x3c474d,silver=0xc5cacc,cream=0xece7d8,wood=0x965532
const white=0xf3f2e9,blue=0x10548c

function ground(g){
 const p=g.plan
 const surface=(ring,y,color,mat)=>{
    const holes=p.depressions?.filter(d=>d.ring.every(v=>pointInside(ring,v.x,v.z))).map(d=>d.ring)
    cap(g,ring,y,color,mat,true,false,holes)
 }
 if(p.depressions){
    const base=[[-990,-930],[990,-930],[990,930],[-990,930]].map(([x,z])=>({x:p.w/2+x,z:p.d/2+z}))
    surface(base,-.018,0xc5c5c2,'base')
 }else g.tile(p.w/2,p.d/2,1980,1860,0xc5c5c2,'base',-.018)
 // 开放街巷之间的步道路面
 for(const a of p.yards)surface(a.ring,-.008,0xe0e0d7,'base')
 let counter=0
 for(const a of p.areas){
   const rank=(counter++%13)*.00009
   if(a.type==='grass'){
     cap(g,a.ring,.03+rank,0xf5f9de,'grass',true,false)
     for(const t of perimeter(a.ring))g.tile(t.x,t.z,t.len+.15,.24,0xbaad98,'pave',.033,t.angle)
   }else if(a.type==='sprint')cap(g,a.ring,.041,0xb64e39,'rubber',true,false)
   else if(a.type==='walk')cap(g,a.ring,.043+rank,0xe0d8cc,'pave',true,false)
   else if(a.type==='turf')cap(g,a.ring,.046+rank,0x659b91,'rubber',true,false)
   else if(a.type==='cross')cap(g,a.ring,.049+rank,0xffe9b5,'pave',true,false)
   else surface(a.ring,.021+rank,a.type==='warm'?0xe2ccb4:0xe0e0db,'pave')
 }
 for(const [i,r] of p.roads.entries()){
   const {a,b,w,type}=r
   const len=dist(a,b),x=(a.x+b.x)/2,z=(a.z+b.z)/2
   const paved=type==='pave',street=type==='street',alley=r.sourceKey==='w764592178'||r.sourceKey==='w107135869'
   const offset=(i%5)*.0003
   g.at(x,z,Math.atan2(b.x-a.x,b.z-a.z),()=>{
     if(!paved){
       g.tile(0,0,w+(alley?.684:street?9:3.6),len+w,0xd1d4d5,'pave',.009+offset)
       for(const side of [-1,1]){
         g.tile(side*(w*.5+.115),0,.25,len+.4,0xbdbfbd,'solid',.019)
       }
     }
     g.tile(0,0,w,len+w*.71,street?0xdddddc:paved?0xf4f0e8:0xecece9,paved?'pave':'road',paved?.026+offset:street?.037+offset:.024+offset)
     if(street&&!alley){
       for(const x of [-.13,.13])g.tile(x,0,.094,len,0xf1c154,'solid',.049)
       for(const s of [-1,1]){
         g.tile(s*(w*.5-.38),0,.114,len-.3,0xece6d6,'solid',.048)
         if(w>=12)for(let i=-len*.5+5;i<len*.5-3;i+=9)g.tile(s*w*.242,i,.129,4.1,white,'solid',.05)
       }
     }else if(r.tactile){
       for(const s of [-1,1]){
         const x=s*(w*.5-.76)
         g.tile(x,0,.34,len,0xd5b06d,'solid',.0438)
         for(let i=-1;i<=1;i++)g.tile(x+i*.085,0,.025,len,0xb4985b,'solid',.044)
       }
     }else if(r.marked&&w>=7&&len>18){
       for(let i=-len*.5+3;i<len*.5;i+=6)g.tile(0,i,.096,2.8,0xe5d7aa,'solid',.043)
       for(const s of [-1,1])g.tile(s*(w*.5-.31),0,.09,len,0xcecec6,'solid',.043)
     }
     if(street&&len>40)for(let s=-len/2+11;s<len/2-2;s+=38){
       g.pole(w*.28,.047,s,.309,.012,0x535251,'solid',.3,false)
       g.pole(w*.28,.054,s,.274,.007,0x666764,'solid',.274,false)
       for(let j=-1;j<=1;j++)g.tile(w*.28+j*.105,s,.023,.32,0x42454a,'solid',.061)
     }
   })
 }
}

function arc(g,x,z,r,a,b,y,c,width=.11,n=36){
 for(let i=0;i<n;i++){
   const t=a+(b-a)*(i+.5)/n
   g.tile(x+Math.sin(t)*r,z+Math.cos(t)*r,width,r*Math.abs(b-a)/n*1.062,c,'solid',y,t+HALF)
 }
}
function track(g,w,d,field){
 const {r,st,n,lane,fw,fd,goalW,gh}=trackMetrics(w,d,field)
 const green=0x518849
 const disk=g.diskGeo
 if(!field.fatou)g.tile(0,0,w+1.9,d+1.9,0x688658,'grass',.02)
 function stadium(r,y,c,mat='solid'){
   g.tile(0,0,r*2,st+.01,c,mat,y)
   for(const side of [-1,1])g.shape(disk,0,y,side*st/2,r,1,r,c,mat,0,false)
 }
 // School athletics meet photographs from autumn 2026 show a cobalt blue running surface.
 const main=g.plan.id==='bsh'
 if(field.kind==='football')g.tile(0,0,w,d,0x739664,'grass',.046)
 else{
 if(main){
   g.tile(-r+5,0,14.2,117,0x426e9f,'rubber',.039)
   g.tile(-r+5.23,st*.5-3,n*lane+.21,.14,white,'solid',.057)
   for(let i=0;i<n;i++){
     const x=-r+(i+.5)*lane+.33
     g.sign(String(n-i),x,.075,st*.5-1.65,.68,1.55,{tilt:-HALF,font:'latin',weight:800,h:96})
     g.tile(x,st*.5-2.93,.12,.47,white,'solid',.055)
     for(let k=0;k<6;k++)g.tile(x+.46,st*.5-13-k*10,.29,.09,k%2?0xe4ba46:0xc35d41,'solid',.062)
   }
 }
 stadium(r,.042,main?0x477db7:g.plan.index===7?0xcd7057:0xb64e39,'rubber')
 if(g.plan.index!==7)stadium(r-lane*n-.7,.046,main?0x416284:field.fatou?0x436942:0x77724e)
 if(g.plan.index!==7)stadium(r-lane*n-1.4,.047,field.fatou?0x385a35:green)
 else{
    g.tile(-23,0,5.861,st+8.9,0x7d955a,'grass',.041)
    for(let k=-39;k<=39;k++)for(let side of [-1,1])g.tile(side*14.827,k*.583,.038,.28,0x633d33,'solid',.058)
 }
 for(let i=0;i<=n;i++){
   const radius=r-i*lane-.33
   for(let side of [-1,1]){
     arc(g,0,side*st*.5,radius,side<0?HALF:-HALF,side<0?PI*1.5:HALF,.054,white,.056,60)
     g.tile(side*radius,0,.065,st,white,'solid',.053)
     const z=side*(st/2-i*1.39)
     g.tile(side*(radius-lane*.5),z,lane,.13,white,'solid',.054)
   }
 }
 }
 if(field.noBall){
   // Shared court markings on the smaller northern oval at Fatou.
   for(const [a,b] of [[0,-15],[0,15]])g.tile(a,b,27.66,.052,white,'solid',.056)
   for(const [x,z] of lineCenters){
      for(const t of [-1,1]){
        g.tile(x+3.05*t,z,.045,13.37,white,'solid',.056)
        g.tile(x,z+6.69*t,6.12,.045,white,'solid',.056)
        g.tile(x,z+2.13*t,6.12,.045,white,'solid',.056)
      }
      g.tile(x,z,.048,13.37,white,'solid',.056)
      g.tile(x,z,6.12,.048,white,'solid',.056)
   }
   return
 }
 if(field.fatou){
    // The sports overview shows two small practice goals on each touchline.
    // Their posts stay outside the scored north/south pitch.
    for(const s of [-1,1])for(const half of [-1,1]){
       g.at(s*(fw*.5+.178),half*fd*.25,s*HALF,()=>{
          const W=3.08,H=1.664
          g.box(0,H,0,W,.069,.071,white)
          g.box(0,.065,1.107,W,.056,.068,white)
          for(const x of [-W*.5,W*.5]){
             g.pole(x,H*.5,0,.043,H,white)
             g.beam(x,H,0,x,.051,1.107,.039,white)
             g.beam(x,.051,.035,x,.051,1.107,.033,white)
             g.block(x,.098,.105,.28,H,'post')
          }
          for(let j=1;j<9;j++)g.box(0,.051+(H-.051)*j/9,1.107*(1-j/9),W,.016,.017,0xaab6aa,'solid',0,false)
          for(let j=-7;j<=7;j++)g.beam(j*.188,H,0,j*.188,.06,1.107,.007,0xb6c3b8,'solid',false,false)
       })
    }
 }
 const pitch=field.pitch?relative(field.pitch,g.origin):{x:0,z:0}
 g.at(pitch.x,pitch.z,field.pitch?field.pitch.angle-g.origin.angle:0,()=>{
 if(g.plan.index===7){
    for(let j=0;j<14;j++)g.tile(0,(fd+.92)*((j+.5)/14-.5),fw+.93,(fd+.92)/14+.005,j%2?0x4b9261:0xc6e367,'grass',.0491)
 }else for(let i=0;i<12;i++)g.tile(0,fd*((i+.5)/12-.5),fw,fd/12,field.fatou?(i%2?0x799c66:0x73945d):g.plan.index===6?i%2?0x779950:0xc5db82:i%2?0xb4db9b:0xd2f4b1,'grass',.049)
 g.tile(0,0,fw,.109,white,'solid',.055)
 arc(g,0,0,fw*.15,0,TAU,.054,white,.125,52)
 for(let s of [-1,1]){
    g.tile(fw*.5*s,0,.12,fd,white,'solid',.054)
    g.tile(0,fd*.5*s,fw,.115,white,'solid',.054)
    for(const f of [.14,.052]){
      const len=fd*f,wid=fw*(f<.1?.29:.61)
      g.tile(0,s*(fd/2-len),wid,.12,white,'solid',.056)
      for(let x of [-1,1])g.tile(x*wid*.5,s*(fd/2-len/2),.122,len,white,'solid',.056)
    }
    const gz=fd*.5*s
    g.box(0,gh,gz,goalW,.104,.107,white)
    for(let x of [-goalW/2,goalW/2]){
       g.pole(x,gh/2,gz,.058,gh,white)
       g.beam(x,gh,gz,x,.05,gz+s*1.76,.046,silver)
       g.block(x,gz,.15,.15,gh,'post')
    }
    for(let j=0;j<=10;j++)g.box(0,j*gh*.1,gz+s*(1-j*.1)*1.7,goalW,.011,.021,silver,'solid',0,false)
    for(let x=-goalW/2;x<=goalW/2;x+=.27)g.beam(x,gh,gz,x,0,gz+s*1.76,.008,silver,'solid',false,false)
 }
 })
}
function basketball(g,x,z,s){
 if(g.plan.index===5||g.plan.index===2)return mobileBoard(g,z,s,g.plan.index===2)
 const a=x,y=3.36
 g.pole(a,1.77,z+s*.39,.097,3.48,0x246052)
 g.box(a,1.31,z+s*.41,.38,2.51,.39,0x21524f)
 g.block(a,z+s*.39,.41,.48,3.6,'post')
 g.beam(a,2.67,z+s*.39,a,3.27,z-s*.81,.093,0x316e69)
 g.box(a,3.41,z-s*.86,1.85,1.068,.11,white)
 for(let f of [-1,1]){
   g.box(a,3.32+f*.226,z-s*.926,.63,.04,.031,0xd86247)
   g.box(a+f*.3,3.32,z-s*.926,.049,.46,.031,0xd86247)
 }
 g.shape(g.rimGeo,a,3.05,z-1.19*s,.239,1,.239,0xe05212)
 for(let j=0;j<10;j++){
   const t=j*TAU/10
   g.beam(a+Math.cos(t)*.231,3.05,z-1.19*s+Math.sin(t)*.231,a+Math.cos(t-.5)*.17,2.69,z-1.19*s+Math.sin(t-.5)*.17,.009,white)
 }
}
function volleyball(g,w,d){
 const a=Math.min(w*.47,4.5),b=Math.min(d*.47,9)
 g.tile(0,0,w,d,0xb86245,'rubber',.048)
 g.tile(0,0,a*2,b*2,0x458068,'rubber',.051)
 for(const side of [-1,1]){
   g.tile(side*a,0,.07,b*2,white,'solid',.057)
   for(let z of [3,b])g.tile(0,z*side,a*2,.068,white,'solid',.057)
   g.pole((a+.72)*side,1.31,0,.071,2.62,0x226852)
   g.block((a+.72)*side,0,.16,.16,2.6,'post')
 }
 g.box(0,2.31,0,2*a+1.44,.071,.06,white)
 for(let j=0;j<10;j++)g.box(0,1.33+j*.099,0,2*a+1.39,.019,.016,iron,'solid',0,false)
 for(let i=-a-.64;i<a+.66;i+=.125)g.box(i,1.815,0,.018,.976,.013,iron,'solid',0,false)
 g.block(0,0,2*a+1.44,.11,2.32,'net',0,1.315)
}
function court(g,w,d,isBall,field){
 const ft=g.plan.index===4,gt=g.plan.index===5||g.plan.index===2
 const tint=ft&&isBall?0xb44c3b:isBall?0x407e72:0x34716a,paint=gt?(isBall?0xb43323:0x418775):isBall?0xb96647:0x4c79a4
 if(!gt)g.tile(0,0,w,d,tint,'court',.048)
 const fw=field.fw??Math.min(isBall?15:11,w-1.6),fd=field.fd??Math.min(isBall?28:23.8,d-2.3)
 g.tile(0,0,fw,fd,isBall?gt?0x3c8469:0x628e78:paint,gt?'rubber':'court',.051)
 g.tile(0,0,fw,.082,white,'solid',.056)
 for(let s of [-1,1]){
   g.tile(fw*.5*s,0,.08,fd,white,'solid',.057)
   g.tile(0,fd*.5*s,fw,.08,white,'solid',.057)
   if(isBall){
     g.tile(0,s*(fd/2-2.91),5.04,5.82,paint,'court',.054)
     arc(g,0,s*(fd/2-5.82),1.8,0,TAU,.059,white,gt?.055:.083,32)
     if(gt){
       arc(g,0,s*(fd/2-1.566),1.282,s<0?-HALF:HALF,s<0?HALF:1.5*PI,.059,white,.062,26)
       for(const k of [-1,1])for(const gap of [.8,1.856,2.677,3.94])g.tile(k*2.576,s*(fd/2-gap),.195,.072,white,'solid',.059)
     }
     arc(g,0,s*(fd/2-1.4),Math.min(fw*.434,6.76),s<0?-HALF:HALF,s<0?HALF:1.5*PI,.059,white,.084)
     g.tile(0,s*(fd/2-5.82),5,.08,white,'solid',.059)
     for(let side of [-1,1])g.tile(side*2.52,s*(fd/2-2.91),.081,5.82,white,'solid',.058)
     basketball(g,0,fd/2*s,s)
   }else{
     g.tile(fw*.374*s,0,.08,fd,white,'solid',.057)
     g.tile(0,fd*.26*s,fw*.749,.08,white,'solid',.057)
     g.pole((fw*.5+.4)*s,.54,0,.044,1.04,iron)
   }
 }
 if((ft||gt)&&isBall)g.shape(g.diskGeo,0,.054,0,1.718,1,1.718,0xb24238,'rubber',0,false)
 if(isBall)arc(g,0,0,1.74,0,TAU,.056,white,.089)
 else{
   g.tile(0,0,.07,fd*.52,white,'solid',.058)
   g.box(0,1,0,fw+.84,.057,.07,white)
   for(let j=0;j<10;j++)g.box(0,.1+j*.09,0,fw+.84,.022,.015,iron,'solid',0,false)
   for(let i=0;i<=48;i++)g.box((i/48-.5)*(fw+.84),.53,0,.016,.89,.016,iron,'solid',0,false)
   g.block(0,0,fw+.85,.11,1,'net')
 }
}
function fence(g,len){
 g.box(0,.18,0,len,.35,.36,0xa8a6a0,'wall')
 for(const y of [.39,1.73,1.94])g.box(0,y,0,len,.055,.086,iron)
 const n=Math.max(1,Math.floor(len/4.6)),k=Math.floor(len/.237)
 for(let j=0;j<=n;j++){
   const x=(j/n-.5)*len
   g.box(x,1.04,0,.32,2.03,.38,0xbdb9b0,'wall')
   g.box(x,2.05,0,.37,.084,.44,0x7f7d77)
 }
 for(let j=0;j<k;j++)g.box(len*((j+.5)/k-.5),1.17,0,.043,1.73,.049,iron,'solid',0,false)
 g.block(0,0,len,.37,2.09,'fence')
}
function gate(g,a){
 if(g.plan.index===0&&a.name==='北院南门'){northEntrance(g,a);return}
 if(a.underTower||g.plan.index===0&&a.name==='南院南门')return
 if(g.plan.index===7){beiyuanGate(g,a);return}
 if(g.plan.index===6&&a.name==='南门'){specialGate(g,a);return}
 if(g.plan.index===5){roboticsGate(g,a);return}
 if(g.plan.index===3&&a.name==='北门'){northGate(g,a);return}
 const half=a.w/2
 for(const side of [-1,1]){
   const x=side*(half-.59)
   g.box(x,1.65,0,1.18,3.3,1.24,0xbcbcb8,'stone')
   g.box(x,3.32,0,1.3,.17,1.3,iron)
   g.box(x,2.89,.636,.66,.111,.055,0xf4eaca,'light')
   g.block(x,0,1.25,1.25,3.3,'gate')
   for(let k=0;k<4;k++)g.box(x-side*(.75+k*.19),.83,0,.12,1.67,.33,steel)
 }
 if(a.name&&a.w>=15){
   const x=-half-6.05
   {
     g.box(x,1.21,0,12,2.42,.94,0xe3ded4,'stone')
     g.box(x,.13,0,12.3,.26,1.32,0x5a6265)
     const title=collegeNames[g.plan.index],teacher=g.plan.index===2
     g.sign(title,x,1.587,teacher?.564:.518,title.length>7?10.72:9.14,title.length>7?1.13:1.45,{font:'pen',color:'gold',h:220,shadow:true})
     g.sign(teacher?'Teachers’ College of Beijing Union University':'BEIJING UNION UNIVERSITY',x,teacher?.93:.56,teacher?.56:.52,teacher?10:8.35,teacher?.311:.37,{font:'latin',color:'#716147',spacing:teacher?.005:.1})
     g.block(x,0,12,1.1,2.47,'gate')
   }
   if(a.w>17){
     g.box(half+2.5,1.64,0,4.9,3.27,3.62,0xcacbca,'wall')
     g.box(half+2.5,1.94,0,4.98,1.4,3.78,0x8499ac,'glass')
     g.box(half+2.5,3.35,0,5.67,.27,4.44,0x455763)
     g.box(half+2.5,3.04,2,4.96,.49,.19,0x174c7d)
     g.sign(a.name,half+2.5,3.04,2.12,Math.min(4.2,a.name.length*.48),.5)
     g.block(half+2.5,0,5,3.8,3.5,'gate')
   }
 }
 collegeGate(g,a)
 if(a.name){
   const pos=g.point(0,11)
   if(g.plan.roads.some(r=>r.type==='street'&&segmentDistance(pos.x,pos.z,r.a,r.b)<5)){
     for(let i=-6;i<=6;i++)g.tile(0,11+i*.9,5.88,.44,0xf1eadc,'solid',.059)
   }
 }
}

function flag(g,e){
 const top=e.top??(e.short?14.4:17.54)
 if(e.slim){
   g.tile(0,0,2.98,1.13,0x287647,'solid',.062)
   g.pole(0,.117,0,.214,.163,silver,'trim')
 }else{
 g.box(0,.19,0,e.short?2.304:4.2,.35,e.short?1.902:3.35,grey,'stone')
 g.box(0,.5,0,e.short?1.922:3.39,.26,e.short?1.64:2.73,silver,'stone')
 }
 g.pole(0,top/2+.043,0,.093,top-.038,0xddddce,'trim')
 g.oval(0,top,0,.157,.157,.157,0xd1aa53,'trim')
 g.block(0,0,e.slim?.24:e.short?2.306:3.55,e.slim?.24:e.short?1.902:2.77,e.slim?top:.69,'monument')
 const tex=g.own(canvasTexture(768,512,(c,w,h)=>{
   c.fillStyle='#e81b1d';c.fillRect(0,0,w,h)
   const star=(x,y,r,t)=>{
     c.beginPath()
     for(let i=0;i<10;i++){
       const a=i*PI/5+t,r0=(i%2?.382:1)*r
       c.lineTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0)
     }
     c.closePath();c.fillStyle='#ffdf38';c.fill()
   }
   c.scale(25.6,25.6);star(5,5,3,-HALF)
   for(const [x,y] of [[10,2],[12,4],[12,7],[10,9]])star(x,y,1,Math.atan2(5-y,5-x))
 }))
 const width=e.slim?2.88:e.south?3.62:5.1
 const cloth=g.own(new T.PlaneGeometry(width,width*2/3,22,6))
 const mesh=g.simple(cloth,g.own(new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,emissive:0x630301})),0,top-(e.slim?1.342:e.south?1.785:2.3),0,g.plan.teacherYard?2.164:e.south?1.108:e.short?1.48:.48)
 const pos=cloth.attributes.position,base=pos.array.slice()
 g.tickers.push((dt,time)=>{
   for(let i=0;i<pos.count;i++){
     const x=base[i*3]+width*.5
     pos.setXYZ(i,.08+x,base[i*3+1]-.085*x+.034*x*Math.sin(x-time*3),x*(.094*Math.sin(x*2.03-time*3.76)+.05*Math.sin(x+time*1.52)))
   }
   pos.needsUpdate=true;cloth.computeVertexNormals()
 })
}
function motto(g){
  // Silhouette, left lean, high point and letter heights from the matched
  // school photographs. East face is local +Z. Cross-section depth is visual.
  const profile=[
   [-.19,-1.351,1.694,.97],[.43,-1.378,1.694,1],[1.88,-1.334,1.708,1.01],
   [3.36,-1.259,1.723,1],[4.414,-1.102,1.637,.99],
   [4.892,-.988,1.15,.904],[5.439,-.838,.676,.741],
   [5.853,-.595,.394,.52],[6.154,-.279,.267,.259],[6.244,-.079,.112,.072]
  ]
  const geo=g.own(new T.BufferGeometry()),p=[],idx=[],cols=[],uv=[]
  const levels=66,N=66,ref=new T.Color()
  for(let j=0;j<=levels;j++){
    const y=-.184+j*(6.419/levels),hi=profile.findIndex(row=>row[0]>=y)
    const low=profile[hi-1],high=profile[hi]
    const val=k=>low[k]+(high[k]-low[k])*(y-low[0])/(high[0]-low[0])
    const x0=val(1),x1=val(2),a=(x1+x0)*.5,r=(x1-x0)*.50,flat=val(3)
    for(let i=0;i<N;i++){
       const theta=i*TAU/N,s=Math.sin(theta),c=Math.cos(theta)
       const x=a+Math.sign(s)*Math.pow(Math.abs(s),.647)*r
       const grain=Math.sin(x*6.2+y*3.13-3*c)*.028+Math.cos(y*4.5+c*11.6)*.029+Math.sin(Math.cos(theta*4.77)*5+y*9.22)*.021
       const edge=clamp((Math.abs(x+.11)-.694)*1.481+.33*(y-4.71>0),0,1)
       const z=(Math.sign(c)*Math.pow(Math.abs(c),.558)*(c>0?1.181:.947)+grain*1.11)*flat
       const surface=.942-.018*y+.022*Math.sin(6.5*x+2.2*y)*edge
       const v=Math.min(z,surface)+grain*.21*edge
       p.push(x+grain*Math.sign(s)*edge,y,v)
       const tint=Math.sin(x*7+y*.9+Math.sin(y*1.7-x*3)*3.36)+Math.cos(2*v+y*9+x*3)
       ref.setHex(0xcac5b6).multiplyScalar((1+grain*.63+tint*.067)*(.71+.29*clamp(y,0,1)))
       cols.push(ref.r,ref.g,ref.b);uv.push(i/N,j/levels)
       if(j){
         const k=(j-1)*N+i,l=(j-1)*N+(i+1)%N
         idx.push(k,l,k+N,l,l+N,k+N)
       }
    }
  }
  for(let i=1;i<N-1;i++)idx.push(levels*N,levels*N+i,levels*N+i+1)
  for(const [key,array,n] of [['position',p,3],['color',cols,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(array,n))
  geo.setIndex(idx);geo.computeVertexNormals()
  const m=g.own(g.materials.stone.clone())
  m.vertexColors=true;m.onBeforeCompile=g.materials.stone.onBeforeCompile
  m.customProgramCacheKey=()=>'inscription-surface'
  g.simple(geo,m,0,0,0)
  for(const [i,ch] of Array.from('学以致用').entries()){
    const y=[4.386,3.583,2.787,2.013][i],x=[-.309,-.335,-.312,-.37][i]
    g.sign(ch,x,y,.977-.018*y,.764,i===1?.628:.737,{font:'pen',color:'#9c171b',h:192,padding:.013,shadow:true,tilt:-.018})
  }
  g.block(.166,.047,3.149,2.173,6.235,'stone')
  g.mark(.128,.01,6.111,4.43)
  // Low strip of clipped plants visible at the base in both spring photos.
  for(let i=0;i<17;i++){
    const x=(i-8)*.153
    plantedShrub(g,x,.229,1.371,.233,.281+Math.cos(i*4)*.023,.199,i%3?0x859947:0x657c39,i*.719)
  }
}
function angularStone(g,wide,tall,depth,color,base,tilt,rough=.086){
 const geo=g.own(new T.SphereGeometry(1,86,42)),pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),a=Math.atan2(x,z)
   const b=a+.24*Math.sin(y*2.24+a*1.77)
   const f=1+rough*(.77*Math.cos(13*b-y)+.55*Math.sin(19*a-.8*y)+.4*Math.sin(42*b+y)+.182*Math.cos(b*57-y*3)+.266*Math.cos(y*21+x*11+z*6))
   const v=(y+.544)/1.544
   const sx=wide*.5*(x*f*(1.031-.171*y)-.13*y)
   const sy=base+tall*(Math.min(.97,v)-tilt*(x+.197)+rough*(.255*Math.cos(6*x+z*5)+.13*Math.cos(x*14+y*7)))
   pos.setXYZ(i,sx,Math.max(.061,sy),depth*.5*z*f*(1-.161*y))
 }
 geo.computeVertexNormals()
 g.shape(geo,0,0,0,1,1,1,color,'stone')
}
function gardenRock(g){
 // Four floor-plane contacts from gallery 6 give an oblong shallow bed.
 g.mark(0,0,6.67,3.69)
 for(let i=0;i<48;i++){
   const a=i/48*TAU,x=2.697*Math.sin(a),z=1.052*Math.cos(a)
   const w=Math.hypot(2.697*Math.cos(a),1.052*Math.sin(a))*TAU/48
   g.box(x,.136,z,w+.038,.195,.124,0xa39890,'stone',Math.atan2(1.052*Math.sin(a),2.697*Math.cos(a)))
 }
 g.shape(g.diskGeo,0,.161,0,2.701,1,1.045,0x503e34,'stone')
 g.box(0,.278,0,3.138,.261,1.112,0x706f6e,'stone')
 angularStone(g,2.91,2.007,1.224,0x464449,.391,.091,.105)
 for(let i=0;i<37;i++){
    const a=i*2.4
    g.oval(2.342*Math.sin(a),.267,.767*Math.cos(a),.141,.128,.13,i%2?0x6d7446:0x606035,flowerMat(g),false)
 }
 g.block(0,0,3.394,1.501,2.48,'stone')
 g.block(0,0,5.13,1.944,.276,'stone')
}
function artsTablet(g){
 g.mark(0,0,6,2.26)
 g.box(0,.133,0,4.13,.266,1.41,0xa7a8a0,'stone')
 angularStone(g,3.94,1.354,1.242,0xe4e1db,.204,.171,.035)
 // Lettering in the available view is illegible. Leave the face free.
 g.block(0,0,4.281,1.485,1.694,'monument')
}
function pergola(g){
 // The camera sees a return at the western end and bench tops below the
 // lattice. Only the exposed leg is extended across the court.
 const line=(width,n)=>{
   for(let i=0;i<n;i++){
      const x=(i/(n-1)-.5)*width
      for(const s of [-1,1]){
        const z=s*1.14
        g.pole(x,1.602,z,.117,3.094,0xa9a49d,'stone')
        g.pole(x,.179,z,.178,.348,0x8f8983,'stone')
        g.block(x,z,.298,.298,3.163,'column')
        if(i<n-1&&s>0){
           const cx=x+width/(n-1)/2
           for(let j=0;j<5;j++)g.box(cx,.459,z+.112*(j-2),width/(n-1)-.23,.104,.092,0x725344)
           for(const k of [-1,1])g.box(cx+k*1.187,.231,z,.161,.445,.43,0x797a77)
           g.block(cx,z,width/(n-1)-.17,.56,.534,'chair')
           g.seats.push({...g.point(cx,z-.12),angle:g.origin.angle+PI,y:.511,kind:'藤架长椅'})
        }
      }
   }
   for(const z of [-1.133,1.133])g.box(0,3.182,z,width+.44,.219,.193,0x845c3b)
   for(let j=0;j<Math.ceil(width*2.183);j++){
      const x=j*.456-width*.5
      g.box(x,3.34,0,.126,.221,3.33,0x996841)
      for(let i=0;i<4;i++){
         const z=1.17-i*.776
         const a=Math.sin(i*44+j*2.6)
         if(a>-.34){
            plantedShrub(g,x,3.437+a*.11,z,.385,.151,.573,a>.5?0x62813c:0x94a753,0.12*a)
            if(a>.71)g.beam(x,3.395,z,x+.081,3.39-a*.486,z+.37,.031,0x51602d)
         }
      }
   }
   g.block(0,0,width,3.334,3.664,'trellis',0,3.04)
 }
 line(18.3,6)
 g.at(-9.15,-5.19,HALF,()=>line(8.144,3))
}
function bench(g){
 for(let j=0;j<5;j++)g.box(0,.53,-.28+j*.14,2.38,.084,.123,wood)
 for(let j=0;j<3;j++)g.box(0,.74+j*.138,-.32,2.4,.125,.065,wood)
 for(const x of [-.94,.94]){
   g.box(x,.31,0,.13,.48,.5,iron)
   g.beam(x,.28,-.27,x,1.08,-.38,.052,iron)
   g.box(x,.69,.24,.058,.36,.06,iron)
   g.box(x,.84,0,.072,.057,.55,iron)
 }
 g.block(0,0,2.4,.77,1.07,'bench')
 g.mark(0,0,3.6,1.8)
}
function flowers(g){
 g.box(0,.26,0,2.84,.51,.93,cream,'stone')
 g.box(0,.51,0,3,.114,1.07,white)
 g.box(0,.57,0,2.83,.08,.93,0x604935)
 for(let i=0;i<42;i++){
   const x=g.rand(-1.39,1.39),z=g.rand(-.44,.44)
   g.oval(x,.68,z,.21,.18,.175,pick([0x547825,0x396820,0x3e5b20],g.rand),flowerMat(g))
   for(let j=0;j<2;j++)g.oval(x+g.rand(-.1,.1),g.rand(.76,.91),z+g.rand(-.087,.087),.106,.106,.11,pick([0xf8b211,0xe12b3e,0xf03260,0xe32e80,0xfff1db],g.rand),flowerMat(g),false)
 }
 g.mark(0,0,5,2.2)
 g.block(0,0,3,1,.72,'flower')
}
function lamp(g,tall=false){
 const h=tall?8.47:5.31
 g.pole(0,h*.5,0,.071,h,iron,'trim')
 g.pole(0,.51,0,.139,1,iron)
 g.pole(0,.16,0,.224,.24,grey)
 g.beam(0,h-.58,0,0,h,1.01,.053,iron)
 g.box(0,h,1.11,.36,.133,.82,iron)
 g.box(0,h-.082,1.18,.32,.074,.55,0xfdfaeb,'light')
 g.block(0,0,.234,.234,h,'post')
 g.tile(0,1.52,7.5,7.5,0xffc476,'pool',.078)
 g.light(0,h-.34,1.19,tall?132:55,tall?24:17)
 g.shape(planeGeo,0,h-.178,1.22,tall?4.8:3.8,tall?4.8:3.8,1,0xffda87,'halo',0,false)
}
function sculpture(g){
 g.box(0,.56,0,1.95,1.12,1.96,0x414b57,'stone')
 for(const side of [-1,1])g.shape(g.hoopGeo,0,2.78,0,.79,1.72,.68,0xe1a943,'trim',side*.73)
 g.oval(.22,3.75,0,.27,.27,.27,0xffbb4a,'trim')
 g.block(0,0,2,2,4.58,'monument')
}
function rack(g){
 for(let i=-3;i<=3;i++){
   const x=i*.73,c=i%3?0xf5b629:0x32b9b8
   for(const z of [-.64,.64]){
      g.shape(g.hoopGeo,x,.4,z,.353,.355,.35,0x272829,'solid',HALF)
      for(let j=0;j<5;j++){
        const a=j*PI/5
        g.beam(x,.4-Math.cos(a)*.34,z+Math.sin(a)*.34,x,.4+Math.cos(a)*.34,z-Math.sin(a)*.34,.008,steel,'solid',false,false)
      }
   }
   g.beam(x,.4,-.64,x,1.07,-.26,.039,c)
   g.beam(x,.4,-.64,x,.36,0,.033,c)
   g.beam(x,.38,0,x,.98,-.26,.038,c)
   g.beam(x,.37,0,x,.85,.46,.055,c)
   g.beam(x,.4,.64,x,1.21,.33,.034,iron)
   g.box(x,1.06,.69,.39,.26,.31,iron)
   g.box(x,1.21,.33,.61,.047,.048,iron)
   g.oval(x,1.09,-.26,.135,.08,.215,0x292f34)
 }
 g.block(0,0,5.2,2.15,1.39,'rack')
 g.mark(0,0,8,3.8)
}
function pavilion(g){
 for(let i=-3;i<=3;i+=2){
   for(const z of [-1.51,1.51])g.box(i,1.72,z,.23,3.44,.23,0x963f2a)
   g.box(i,3.44,0,.27,.23,4.3,wood)
 }
 for(let z of [-1.51,1.51])g.box(0,3.71,z,7.74,.19,.26,0x893521)
 for(let i=0;i<18;i++)g.box(i*.423-3.63,3.95,0,.131,.24,4.8,0x973e2c)
 g.at(0,-1.19,0,()=>bench(g))
 g.at(0,1.19,PI,()=>bench(g))
}
function extras(g){
 for(const e of g.plan.extras)g.at(e.x,e.z,e.angle,()=>{
   switch(e.type){
     case 'southName':southGate(g,e);break
     case 'nameStone':westStone(g,e);break
     case 'wingArt':wingArt(g,e);break
     case 'stoneBall':roundStone(g);break
     case 'courtCover':
       g.pole(0,.054,0,.357,.024,0x716f6d,'trim')
       g.pole(0,.066,0,.313,.014,0xa25447)
       for(let i=-5;i<=5;i++)g.tile(i*.052,0,.021,.588-Math.abs(i)**2*.0145,0x894337,'solid',.074)
       break
     case 'lightWell':lightWell(g,e);break
     case 'motto':motto(g);break
     case 'gardenRock':gardenRock(g);break
     case 'flag':flag(g,e);break
     case 'pergola':pergola(g);break
     case 'artsStone':artsTablet(g);break
     case 'fatouGate':environmentGate(g);break
     case 'fatouMotto':environmentIsland(g);break
     case 'fatouLight':avenueLight(g);break
     case 'rack':rack(g);break
     case 'pavilion':pavilion(g);break
     case 'flowers':e.tiered?flowerGroup(g):flowers(g);break
     case 'bench':
       bench(g)
       g.seats.push({...g.point(0,.065),angle:g.origin.angle,y:.572,kind:'长椅'})
       break
     case 'lawnLight':
       g.pole(0,.208,0,.069,.365,0x283032)
       g.box(0,.397,0,.172,.097,.179,0xffe0b1,'light')
       g.box(0,.453,0,.19,.036,.19,0x41413e)
       g.tile(0,0,2.6,2.6,0xffdf92,'pool',.077)
       break
     case 'lamp':lamp(g);break
     case 'earth':earth(g);break
     case 'parkLamp':case 'parkSeat':case 'sprintLanes':case 'vineWalk':case 'commercialSign':businessFeature(g,e);break
     case 'sculpture':sculpture(g);break
     case 'kiosk':
       g.box(0,1.6,0,5.3,3.2,3.8,0x93613e,'wall')
       g.box(0,1.92,1.96,4.2,1.53,.29,0x698396,'glass')
       g.box(0,3.3,.56,5.8,.41,5,0x354642)
       g.box(0,1.13,2.19,4.6,.17,.87,0xab6c3a)
       g.sign('BUU  '+e.detail,0,2.98,2.21,3.27,.65)
       g.block(0,0,5.3,4.8,3.52,'shop');break
     case 'flood':
       g.pole(0,9.55,0,.17,19,steel)
       g.box(0,19,0,4,2.12,.28,dark)
       for(let i=-2;i<=2;i++)for(let y of [18.4,19,19.6])g.box(i*.74,y,.22,.61,.46,.16,white,'light')
       g.block(0,0,.41,.41,20,'post')
       g.shape(planeGeo,0,19,.38,11,9,1,0xdbeeff,'halo',0,false)
       g.light(0,17,2.54,640,53,0xe6edff);break
     case 'parkSign':
       g.box(0,1.21,0,.19,2.42,.19,iron)
       g.box(0,2.04,0,2.7,.83,.16,blue)
       g.sign(e.detail,0,2.15,.096,2.16,.55)
       g.sign('BEIJING UNION UNIVERSITY',0,1.78,.095,2.04,.126,{font:'latin'})
       g.block(0,0,.32,.33,2.48,'post');break
     case 'streetSign':
       g.pole(0,1.55,0,.071,3.1,grey)
       g.box(0,3.02,0,3.42,1.13,.12,white)
       g.box(0,3.02,.068,3.34,1.04,.02,0x1461a2)
       g.sign(e.detail,0,3.17,.094,2.28,.69,{spacing:.18})
       g.sign(e.detail==='怡慧街'?'YIHUI JIE':'JINCHAN NANLU',0,2.74,.098,1.87,.245,{font:'latin'})
       g.block(0,0,.15,.15,3.56,'post')
   }
 })
}
const steel=0x9faeb3,dark=0x36424a
export function grounds(g){
 g.diskGeo=g.own(new T.CircleGeometry(1,96).rotateX(-HALF))
 g.hoopGeo=g.own(new T.TorusGeometry(1,.086,6,28))
 g.rimGeo=g.own(new T.TorusGeometry(1,.072,6,28).rotateX(HALF))
 const light=g.own(decalMat(g.own(radialTexture(.8)),{blending:T.AdditiveBlending,opacity:0}))
 g.glow.push(light);g.materials.pool=light
 const halo=g.own(decalMat(g.own(radialTexture(.77)),{blending:T.AdditiveBlending,toneMapped:false,opacity:0}))
 halo.onBeforeCompile=sh=>{
   sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`
    vec4 mvPosition=modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.);
    mvPosition.z+=.17;
    mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
    gl_Position=projectionMatrix*mvPosition;
   `)
 }
 g.materials.halo=halo;g.glow.push(halo)
 ground(g)
 livingLawn(g)
 if(g.plan.special){forecourt(g);northCourt(g,sportsMesh)}
 if(g.plan.wishTree)wishTree(g,g.plan.wishTree)
 if(g.plan.lawn){
    const l=g.plan.lawn
    northWalk(g)
    for(const e of perimeter(l.ring).filter(e=>e.i===0))g.at(e.x,e.z,e.angle,()=>{
      const d=.91
      g.box(0,.073,.041,e.len,.147,.171,0xc0b5ac,'stone')
      g.tile(0,d, e.len,.397,0xe1bc68,'pave',.061)
      for(let k=-1;k<=1;k++)g.tile(0,d+.095*k,e.len,.024,0xc7a657,'solid',.064)
    })
 }
 for(const s of g.plan.sports)g.at(s.x,s.z,(s.angle||0)+(s.d<s.w?HALF:0),()=>{
   const w=Math.min(s.w,s.d),d=Math.max(s.w,s.d)
   if(g.plan.index===1&&s.kind==='football')sportsMesh(g,w,d)
   if(s.kind==='track'||s.kind==='football')track(g,w,d,s)
   else if(s.kind==='volley')volleyball(g,w,d)
   else court(g,w,d,s.kind==='basket',s)
 })
 if(g.plan.teacherYard)teacherYard(g,angularStone)
 if(g.plan.index===7)byFields(g,sportsMesh)
 if(g.plan.index===5)g.at(g.plan.offset.x,g.plan.offset.z,0,()=>{
    roboticsField(g,sportsMesh,arc);bulletin(g)
 })
 if(g.plan.index===4)g.at(g.plan.offset.x,g.plan.offset.z,0,()=>{
    sportsMesh(g,0,0,[[29.265,240.531,99.24,HALF],[48.974,254.674,39.05,0],
       [68.88,205.677,26.52,-HALF],[68.88,239.705,26.44,-HALF],[68.99,273.124,31.114,-HALF],
       [-15.66,240.091,98.811,HALF-.017]])
    g.at(-15.66,240.091,HALF-.017,()=>{
       const m='富强民主文明和谐自由平等公正法治爱国敬业诚信友善'
       for(let i=0;i<m.length;i++){
          const x=(i-11.5)*3.789+(Math.floor(i/2)-5.5)*.43
          g.sign(m[i],x,1.719,.114,2.322,2.199,{color:'#bd251e',h:137,weight:900,padding:.012,shadow:true})
       }
    })
    for(let j=0;j<5;j++)g.tile(-14.25+j*1.11,251, .058,120.6,0xf3e3cf,'solid',.053,-.017)
 })
 if(g.plan.index===3)g.at(g.plan.offset.x,g.plan.offset.z,0,()=>{
    sportsMesh(g,0,0,[[60.33,-107.46,32.11,-HALF],[59.38,-49.02,47.01,-HALF],
       [98.3,-73.39,108.31,-HALF],[78.99,-128.64,37.85,0],[78.39,-19.7,36.71,0]])
 })
 for(const a of g.plan.walls)g.at(a.x,a.z,a.angle,()=>fence(g,a.len))
 for(const a of g.plan.gates)g.at(a.x,a.z,a.angle,()=>gate(g,a))
 extras(g)

}

// Academy Road ball nets visible from the main drive (campus gallery
// images 7–8 and the cultural week photo on 13 May 2025).
function sportsMesh(g,w,d,segments,height){
 const mat=g.own(new T.MeshLambertMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.34,color:0x213a39,
   map:g.own(canvasTexture(384,384,(ctx,W,H)=>{
      ctx.clearRect(0,0,W,H)
      ctx.beginPath()
      for(let j=-16;j<=16;j++){
         ctx.moveTo(0,j*24);ctx.lineTo(384,j*24+384)
         ctx.moveTo(0,j*24+384);ctx.lineTo(384,j*24)
      }
      ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()
   }))}))
 function net(width,sign){
    const n=Math.max(3,Math.ceil(width/3.62)),size=width/n
    const c=0x294b46,h=height??(g.plan.index===5?2.455:g.plan.index===4?3.36:4.58)
    for(let k=0;k<=n;k++){
       const x=(k-n/2)*size
       g.pole(x,h*.5,0,.058,h,c,'trim')
       if(k===n)continue
       g.shape(planeGeo,x+size*.5,h*.5,0,size,h-.14,1,0xffffff,mat,0,false)
    }
    for(const y of (g.plan.index===5?[.113,h-.069]:[.182,h*.48,h-.088]))g.box(0,y,0,width,.069,.073,c,'solid',0,false)
    g.block(0,0,width,.121,h,'net')
    if(sign){
      const motto='崇尚学术关怀人文立德树人培育英才'
      const spacing=(width-4.83)/motto.length
      for(let j=0;j<motto.length;j++){
         const x=(j+.5-motto.length/2)*spacing+(Math.floor(j/4)-1.5)*.723
         g.box(x,2.935,.074,1.193,1.367,.043,0xa8211e)
         g.sign(motto[j],x,2.961,.121,1.064,1.103,{font:'kai',h:96})
      }
    }
 }
 if(segments){
   for(const [x,z,width,angle] of segments)g.at(x,z,angle,()=>net(width,false))
   return
 }
 g.at(-w*.5-.064,0,HALF,()=>net(d-6.25,false))
 g.at(w*.5+.064,0,-HALF,()=>net(d-4.89,true))
}

