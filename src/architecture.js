import {boya} from './boya.js'
import {officeWing} from './office.js'
import {studentCourt,clinicReturn} from './north-square.js'
import {cWing} from './west-court.js'
import {labBuilding,reportHall,gatehouse} from './south-gate.js'
import {beiyuanBuilding} from './beiyuan.js'
import {specialBuilding} from './special.js'
import {robotics} from './robotics.js'
import {environmentBuilding} from './fatou.js'
import {commerceBuilding} from './commerce.js'
import {teacherWest} from './teacher-west.js'
import {teachersCollege} from './teacher-block.js'
import {artsBuilding,dormitoryWall} from './arts.js'
import {scienceHall} from './east-library.js'
import {southCanteen} from './south-dining.js'
import {gymSteps,sportsWall} from './arena-stairs.js'
import {passageDoor} from './zhixing-entries.js'
import {portico} from './portico.js'
import {lectureExterior} from './lecture-exterior.js'
import {cap,mass,obstacle,facadePanel} from './surface.js'
import {extents,perimeter,section,relative} from './outlines.js'
import * as T from 'three'
import {elevation,slope,rooftop,cooling} from './facades.js'
import {PI,HALF,clamp,local,rotate,dist} from './math.js'

// Façade palettes: panel, spandrel, frame, glazing, accent.
const palettes={
 ivory: [0xdddcd3,0xbcbcb8,0xe7e9e6,0x6f888e,0x777f82],
 cream: [0xf6e6bf,0xc9b285,0xebe7d7,0x92acb5,0x99845f],
 warm: [0xe5d1ab,0xbea98b,0xf2eddc,0x8097a1,0x8c7566],
 dorm: [0xd9ded9,0xaebaba,0xdfe2de,0x88a7ba,0x71848e],
 clinic: [0xdbe2df,0xafbdca,0xe0e7ea,0x7899ac,0x527996],
 silver: [0xd9dce0,0xadb9c3,0xe3e8eb,0x86aabc,0x8594a1],
 office: [0xd6e0dc,0xa6b4b3,0xc9d6d9,0x87aab2,0x6c8588],
 lab: [0xebece9,0xd7dddf,0xb7bfc1,0x8499ac,0x7f969e],
 teaching:[0xe1e1db,0xefefed,0x98a8a6,0x73a2ab,0x84969a],
 blue: [0xcfdbe2,0x92b4ca,0xc3ced3,0x83bad2,0x668fa6],
 mint: [0xcededb,0xa9c4ba,0xe9efeb,0x86b1be,0x6b8c87],
 blush: [0xefbcb0,0xd69a90,0xf5ebdc,0x93a6ae,0xbb6f62],
 brick:[0xb86b50,0xe4d4b9,0xe3e2df,0x94b5c3,0x804d3a],
 teacher:[0xc76542,0xf1dfbe,0xe3e2df,0x92adb8,0xa24135],
 red:[0xb06459,0xd39a83,0xf2ebe4,0x89a1aa,0x7b463c],
 olive:[0xc6c9ab,0x969e87,0xe2e4db,0x869e9e,0x65766e],
 cottage:[0xddc8a9,0xc5a381,0xf6f1e8,0x9db5ac,0x855e47],
 market:[0xf0dcc1,0xbd6249,0xf5e0c6,0x829d98,0x9f543b],
 theatre:[0xcbcece,0x868f93,0xced3d4,0x93b2be,0x4a5358],
 robot:[0xd3dde7,0xaab9cc,0xe1e6ed,0x7897bd,0x748aab],
 business:[0xb6d3e5,0x759cc2,0xbac6d3,0x71a6c5,0x5177a1],
 spire:[0xe1d4bd,0xb6aa99,0xe8ebed,0x7698ac,0x6a747d],
 ribbed:[0xb46851,0x8b5147,0xcac7bd,0x7e96ad,0x713d2d],
 canteen:[0xede2cd,0xc8b9a0,0xd8d8cb,0x8da9aa,0xad7651],
 river:[0xeadbb9,0x95b8ce,0xc7d0d3,0x7294ad,0x436781],
 hall:[0xddd8cc,0xb4b7b7,0xa9b5b9,0x91b5c8,0x8d8b86]
}
const dark=0x313e47,steel=0x9faeb3,light=0xe1e3df
function sides(g,w,d,fn){
 for(let i=0;i<4;i++)g.at(0,0,i*HALF,()=>fn(i%2?d:w,(i%2?w:d)/2,i))
}
function pane(g,x,y,z,w,h,c=0x9bcce4,frame=steel,cols=2,shade=false){
 g.box(x,y,z,w+.14,h+.16,.14,frame,'solid',0,false)
 g.box(x,y,z+.085,w,h,.05,c,'glass',0,false)
 for(let i=1;i<cols;i++)g.box(x+(i/cols-.5)*w,y,z+.13,.052,h,.055,frame,'solid',0,false)
 if(cols>1)g.box(x,y+h*.195,z+.135,w,.06,.074,frame,'solid',0,false)
 g.box(x,y-h/2-.08,z+.1,w+.28,.12,.32,frame,'solid',0,false)
 if(shade){
   for(let j=0;j<6;j++)g.box(x,y+h*.43-j*.087,z+.16,w,.052,.045,0x465259,'solid',0,false)
 }
}
function curtain(g,x,y,z,w,h,interval=1.5,rise=2.1,fin=.13,frame=0x96a0a7,tint=0x89acd5){
 const nx=Math.max(1,Math.round(w/interval)),ny=Math.max(1,Math.round(h/rise))
 g.box(x,y,z,w,h,.14,tint,'glass',0,false)
 for(let j=0;j<=ny;j++)g.box(x,y+h*(j/ny-.5),z+.09,w,.088,.123,frame,'solid',0,false)
 for(let i=0;i<=nx;i++)g.box(x+(i/nx-.5)*w,y,z+.09+fin*.38,fin>.3?.155:.065,h,fin,frame,'trim',0,fin>.29)
}
function rail(g,x,y,z,len,vertical=false){
 g.at(x,z,vertical?HALF:0,()=>{
   g.box(0,y+.97,0,len,.065,.065,steel,'trim')
   g.box(0,y+.18,0,len,.055,.055,steel)
   const count=Math.ceil(len/.33)
   for(let j=0;j<=count;j++)g.box(len*(j/count-.5),y+.57,0,.034,.88,.034,steel,'solid',0,false)
 })
}
function entry(g,b,z,w,y=0,style=''){
 const h=style==='tall'?4.2:Math.min(3.35,b.height>.5?b.height-.5:3.35)
 const kw=Math.min(w+1.1,b.w-.1)
 g.box(0,y+h*.5,z+.16,w+.6,h+.35,.4,dark)
 curtain(g,0,y+h*.5,z+.39,w,h,1.28,1.9,.11,0x949d9f,0x7997a6)
 const doors=Math.round(w/2.6)
 for(let i=0;i<doors;i++){
   const x=(i-(doors-1)*.5)*2.56
   g.box(x,y+1.31,z+.54,2.55,2.62,.13,0x647580,'trim')
   g.box(x,y+1.32,z+.62,2.39,2.49,.06,0x7098a3,'glass',0,false)
   g.box(x,y+1.31,z+.67,.05,2.6,.048,0xbbc6c4)
   for(const side of [-1,1])g.box(x+side*.15,y+1.36,z+.76,.039,.68,.11,0xdfdbcd,'trim')
   g.box(x,y+1.1,z+.73,2.36,.098,.014,0x2c6799,'solid',0,false)
 }
 for(const side of [-1,1])g.box(side*(w/2+.2),y+h/2,z+.38,.45,h,.9,0xa1a4a2,'wall')
 g.box(0,y+h+.17,z+1.15,kw,.28,2.6,0x9aa4a8,'trim')
 g.box(0,y+h+.34,z+1.5,kw+.36,.09,2.25,light)
 g.box(0,y+h+.14,z+2.484,kw,.25,.06,dark)
 for(let i=-1;i<=1;i++)g.box(i*w*.34,y+h+.012,z+1.84,.44,.03,.16,0xffffcd,'light',0,false)
 g.mark(0,z+1.03,w*1.52,4.8)
 g.light(0,y+h-.29,z+2.21,32,12,0xffeabc)
 g.tile(0,z+1.85,w*1.66,8.3,0xffda87,'pool',y+.087)
 if(b.name&&style!=='library'&&b.nameplate){
    const wide=clamp(1.8+b.name.length*.74,4,kw)
    g.box(0,y+h+.74,z+.26,wide,.93,.21,0x1e4462)
    g.sign(b.name,0,y+h+.78,z+.39,Math.min(wide-.24,b.name.length*.67),.78,{spacing:.1})
 }
 if(b.indoors){
   const pos=g.point(0,z+2.4)
   g.doors.push({...pos,kind:b.indoors,name:b.name,yaw:-g.origin.angle,angle:g.origin.angle})
 }
}

// Work in wall coordinates. z = 0 is the actual footprint plane, x runs
// left to right as seen from the courtyard. Neighbouring edges share endpoints.
function onWalls(g,ring,fn){
 for(const e of perimeter(ring)){
   if(e.len<.09)continue
   g.at(e.x,e.z,e.angle,()=>fn(e.len,e))
 }
}
function setBack(ring,dx,dz,offset=0){
 const r=extents(ring)
 return ring.map(v=>({x:r.x+(v.x-r.x)*(1-2*dx/r.w),z:r.z+(v.z-r.z)*(1-2*dz/r.d)+offset}))
}
function rectangularRoof(g,b,h,c=light){
 onWalls(g,b.ring,w=>{
   g.box(0,h-.16,-.06,w+.045,.32,.31,c,'wall')
   g.box(0,h+.065,-.06,w+.13,.12,.45,0xb8bbba,'trim')
 })
}
// Utility for façades laid out on a known reference image. Pixel columns
// stay in one place in the model regardless of the camera projection.
function reference(g,width,left,right){
 const dx=width/(right-left)
 const pos=x=>dx*(x-(left+right)/2)
 function rect(a,b,bottom,top,z,depth,c,mat='wall',cast=true){
   if(b-a<.01||top-bottom<.002)return
   g.box(pos(.5*(a+b)),(bottom+top)*.5,z,dx*(b-a),top-bottom,depth,c,mat,0,cast)
 }
 return {dx,pos,rect}
}
function basic(g,b){
 const base=b.rise||0,h=b.height
 const [wall,mid,frames,glass,edge]=palettes[b.style]||palettes.ivory
 if(b.flat)return
 mass(g,b.ring,base,h,wall,0xb6b8b6)
 obstacle(g,b.ring,h,'building',base)
 if(b.style==='passageOnly')return
 const special=b.style==='plainHall',panel=b.style==='dorm'||b.style==='clinic'||b.style==='silver'||b.style==='teacher'
 const rows=b.floors||(b.facade?1:0),rise=(h-base-.58)/rows
 const lower=Math.min(1.12,rise*.29)
 onWalls(g,b.ring,(w,e)=>{
   const front=b.front===e.i
   if(b.photo==='clinicReturn'&&Math.sin(e.angle)>.99){clinicReturn(g,w,h,pane);return}
   if(b.facade==='artsDorm'&&Math.sin(e.angle)<-.97&&w>11){dormitoryWall(g,w,h,{pane});return}
   if(front&&b.facade&&elevation(g,{...b,w},h-base,0,{pane,curtain,entry,rail}))return
   if(!base&&w>1.1){
     g.box(0,lower*.5,.029,w,lower,.089,mid,'stone',0,false)
     g.box(0,lower+.04,.068,w,.088,.122,edge,'trim',0,false)
   }
   if(w<2.2||!rows||b.quiet)return
   const entrance=front&&(b.indoors||b.entrance)
   const ew=Math.min(8.1,w*.58,Math.max(4.85,w*.21))
   const n=Math.max(1,Math.round(w/(special?5.68:panel?3.46:4.12))),cell=(w-.66)/n
   const tall=w<10.8&&w/h<.68
   if(tall&&!entrance&&b.floors>2&&b.narrow!==false){
     for(let j=0;j<rows;j++)pane(g,0,base+(j+.6)*rise,.04,Math.min(1.59,w*.3),rise*.47,glass,frames,2)
     return
   }
   for(let j=0;j<rows;j++){
     const y=base+.22+rise*(j+.53),wh=Math.min(2.72,rise*(special?.33:panel?.53:.576))
     if(w>3&&(panel||j>0))g.box(0,base+j*rise+.161,.01,w,.085,.105,mid,'solid',0,false)
     for(let i=0;i<n;i++){
       const x=(i-(n-1)/2)*cell
       const ww=cell*(special?.47:b.style==='canteen'?.826:panel?.605:.67)
       if(entrance&&y-wh*.5<4.47&&Math.abs(x)<ew*.5+ww*.5+.55)continue
       if(ww<.56)continue
       pane(g,x,y,.039,ww,wh,glass,frames,ww>2.81?3:2)
       if(b.photo&&panel&&ww>1.48&&rise>2.72&&i%2===1&&j>0)cooling(g,x-.14,y-.5*wh-.4,.373)
     }
   }
   if(entrance)entry(g,{...b,w},0,ew)
   if(b.roof&&front)rooftop(g,b.roof,w,h,-.57)
 })
 rectangularRoof(g,b,h,frames)
}
// 05. West portico. The two rows have different grids. Window reveals, the
// recessed entrance, return walls and open trusses are actual spaces.
function humanities(g,b){
 const H=b.eave,white=0xf1f2ef,snow=0xf7f6ef,inset=0x969b9c
 const metal=0x68747d,chrome=0x9aa8ae,floor=b.lowerSlab
 const {x,z,w,d,angle}=b
 const world=(xx,zz)=>local(b,xx,zz)
 // Preserve the four wall angles. Recess the curtain wall by the thickness
 // of the white frame on all sides. Keep the ground floor under the overhang.
 const upper=setBack(b.ring,1.4,1.45)
 const lobby=setBack(b.ring,2.58,3.11)
 mass(g,upper,floor,H-.38,0x909696,0xbac0c1)
 obstacle(g,b.ring,H,'building',floor)
 mass(g,lobby,0,floor,0x4b5156,0x8a8c8f)
 obstacle(g,lobby,floor)
 cap(g,b.ring,floor,0xa6a9ab,'wall',false)
 onWalls(g,b.ring,(len,e)=>{
   const yTop=H-.19
   if(b.front!==e.i){
     const t=len/2,vert=e.len*.125
     const side=Math.abs(Math.cos(e.angle))>.8
     g.box(0,.56,-1.3,len,1.12,2.6,0xaba69e,'stone')
     g.block(0,-1.5,len,3.04,1.12,'base')
     curtain(g,0,3.68,-.98,len-.67,5.06,1.29,2.3,.17,metal,0x72909a)
     for(let i=0;i<=6;i++)g.box((len-.91)*(i/6-.5),3.39,-.67,.77,5.43,1.21,0x93969a,'stone')
     g.box(0,floor+.214,-.6,len,.44,1.36,snow,'wall')
     g.box(0,H-1.11,-.59,len,2.3,1.38,snow,'wall')
     for(let s of [-1,1]){
       const span=side?vert:vert*.84
       g.box(s*(t-span*.5),floor+(H-floor)/2,-.628,span,H-floor,1.33,white,'wall')
       if(side)g.box(s*(t-vert*1.68),floor*.5+H*.5,-.65,1.3,H-floor,1.43,snow,'wall')
     }
     const opening=len-vert*1.95
     curtain(g,0,(floor+H-2.05)/2,-1.16,opening,H-floor-2.11,1.57,1.57,.17,inset,0x6e929d)
     const span=opening*.754
     g.box(0,H-4.25,-.361,span,1.47,1.39,white,'wall')
     for(let s of [-1,1])g.box(s*(span*.5-.78),(H+floor-4.06)*.5,-.361,1.61,H-floor-3.87,1.39,white,'wall')
     g.box(0,(H+floor)*.5,-.664,len-1,.63,1.01,white,'wall')
     return
   }
   const frame=(left,right,lo,hi,z=-.59,th=1.28)=>{
     if(hi-lo>.002&&right-left>.002)g.box((left+right)/2,(lo+hi)/2,z,right-left,hi-lo,th,white,'wall')
   }
   // Calibrated coordinates on the actual west wall, in metres. Each
   // different grille, return and spandrel is visible in the 2026 view.
   const window=(a,c,bot,top,blinds)=>{
     const cx=.5*(a+c),span=c-a,hh=top-bot,yy=(top+bot)*.5
     g.box(cx,yy,-.89,span+.063,hh+.07,.88,0x4d555b)
     curtain(g,cx,yy,-.387,span-.11,hh-.082,1.59,1.56,.092,metal,0x526b79)
     for(const x of [a,c])g.box(x,yy,-.078,.15,hh,.18,0xc0c3c3,'wall')
     g.box(cx,bot+.067,-.142,span,.127,.535,chrome,'trim')
     if(blinds){
        const bl=hh*(span<4?.564:.495)
        g.box(cx,top-bl*.5,-.254,span-.061,bl,.181,0x28353d)
        for(let k=0;k<16;k++)g.box(cx,top-.12-k*(bl-.16)/16,-.138,span-.13,.07,.189,0x667173,'trim',0,false)
        for(let k=1;k<span/1.67;k++)g.box(a+k*span/Math.round(span/1.58),top-bl*.5,-.079,.042,bl,.111,metal)
     }else{
        for(const k of [bot+.382,top-.402])g.box(cx,k,-.197,span-.12,.77,.088,0xa8abad,'trim',0,false)
        g.box(cx,top-.769,-.093,span,.133,.124,0x515860)
        g.box(cx,bot+.749,-.093,span,.112,.124,0x5f666a)
     }
   }
   for(const [bottom,top,openings] of [
     [7.222,12.91,[[-17.351,-14.139,1],[-13.287,-6.994,0],[6.882,13.224,1],[18.184,21.274,1]]],
     [13.804,19.63,[[-17.351,-14.139,1],[-6.156,.225,1],[6.882,13.224,0],[14.133,17.277,1]]]
   ]){
     let prev=-len/2
     for(const [a,c,shade] of openings){
       frame(prev,a,bottom,top)
       window(a,c,bottom,top,shade)
       prev=c
     }
     frame(prev,len/2,bottom,top)
   }
   frame(-len/2,len/2,19.63,H)
   frame(-len/2,len/2,12.91,13.804)
   frame(-len/2,len/2,floor,7.222)
   frame(-23.572,-13.411,H,b.height,-4.424,8.95)
   for(const [i,y] of [19.124,17.386,15.567].entries()){
     const text='圖書館'[i]
     g.sign(text,-22.352,y,.123,1.38,1.365,{font:'kai',color:'gold',padding:.018,h:198,shadow:true})
   }
   portico(g,b,floor,{pane,curtain})
 })
 // The steel rig is open to the sky. Short transverse ribs and five trusses.
 g.at(x,z,angle,()=>{
   const m=0x707a7c,top=b.height,span=w-.781,dep=d-.81
   const {pos}=reference(g,w,98,457)
   g.box(0,H-.353,0,w-1.87,.16,d-2.01,0xa0a6a5,'stone')
   for(let side of [-1,1])for(let j=0;j<2;j++){
     g.box(0,top-j*.626,side*dep*.5,span,.132,.187,m,'trim')
     g.box(side*span*.5,top-j*.626,0,.207,.157,dep,m,'trim')
   }
   for(const u of [102,225,309,385,452]){
     const cx=pos(u)
     for(let side of [-1,1]){
       for(let v of [-1,1]){
         g.box(cx+v*.599,(H+top)/2,side*dep*.5,.191,top-H,.207,m,'trim')
         g.beam(cx+v*1.733,top-.554,side*dep*.5,cx,top+.843,side*dep*.5,.157,m,'trim')
       }
     }
     for(let j=0;j<3;j++)g.box(cx+(j-1)*.804,top-.056,0,.151,.239,dep,m,'trim')
     for(let j=-5;j<=5;j++)g.box(cx,top-.063,j*dep/11,1.86,.177,.121,m,'trim')
   }
   for(let s of [-1,1])for(let i=0;i<31;i++)g.box(s*span*.5,(H+top)/2,(i/30-.5)*dep,.182,top-H,.101,m,'trim')
   for(let j=1;j<17;j++)g.box((j/17-.5)*span,top-.329,dep*.5,.062,.65,.129,m,'trim')
 })
}

// 02. Blue-grey spandrels, vertically shaded upper blocks, a recessed glass
// belt, open upper links and three portals at the main court.
// The high openings do not line up with the covered passages below.
// In plan the ground-level masses keep the surveyed polygon. The offsets
// of the upper levels are from the two northern views of the elevation.
function upperPart(g,b){
 if(!b.towerBounds)return b.ring
 const {x,w}=extents(b.ring),[a,c]=b.towerBounds
 return b.ring.map(pt=>({x:g.plan.offset.x+a+(c-a)*((pt.x-x)/w+.5),z:pt.z}))
}
function highLink(g,b,r,upper){
 const u=b.height/11
 // Continue the inset two-storey belt independently of the upper blocks.
 const half=extents(b.ring).w*.5
 for(const e of perimeter(b.ring)){
   if(e.i!==0&&e.i!==2)continue
   g.at(e.x,e.z,e.angle,()=>{
     for(const sign of [-1,1]){
       const x=sign*(half+1.49)
       g.box(x,5*u,-.62,3.04,u*2,1.32,0x426178,'wall')
       curtain(g,x,5*u,.132,3.04,u*2,1.52,u/2,.12,0x526878,0x628599)
     }
   })
 }
 if(b.westPass){
    // The western link stops well short of the two roofs, with an
    // upper row of lights and a wider band of reflective panels below.
    const bottom=upper-.014,top=30.215
    mass(g,r,bottom,top,0x5a717e,0xa2b1b5,'wall',true,true)
    obstacle(g,r,top,'bridge',bottom)
    for(const e of perimeter(r)){
      if(e.i===1||e.i===3)continue
      g.at(e.x,e.z,e.angle,()=>{
       const w=e.len
       g.box(0,24.989,.164,w,1.31,.366,0x75848b,'trim')
       g.box(0,29.126,.164,w,2.165,.366,0x78878d,'trim')
       const cols=[0,.16,.303,.426,.574,.69,.917,1]
       for(let i=1;i<cols.length;i++){
          const x=((cols[i-1]+cols[i])*.5-.5)*w,a=(cols[i]-cols[i-1])*w
          g.box(x,26.865,.155,a,2.505,.314,i%2?0x77868b:0x8ac5d8,i%2?'trim':'clearGlass')
          g.box(x,26.865,.345,a,.12,.162,0x58676c,'trim')
          if(i%2===0)g.box(x,26.869,.352,.097,2.553,.18,0x738189)
       }
       for(let i=0;i<=8;i++)g.box((i/8-.5)*w,27.257,.38,.084,5.978,.082,0x54676e)
       for(let y of [24.4,25.602,28.053,30.162])g.box(0,y,.416,w,.101,.163,0x52666b)
      })
    }
    return
 }
 for(const e of perimeter(r)){
   if(e.i!==0&&e.i!==2)continue
   // Upper connections run the full width of each high gap.
   g.at(e.x,e.z,e.angle,()=>{
      const w=e.len
      for(let j=0;j<3;j++){
        const level=upper+(j+.322)*u
        g.box(0,level,-1.82,w,.604,3.56,0xccd0d0,'wall')
        g.box(0,level+.637,-.397,w,.814,.06,0x8c9b9e,'glass',0,false)
        g.box(0,level+1.163,-.394,w,.072,.075,0xa9b1b3,'trim')
        for(let k=-5;k<=5;k++)g.box(k*w/11,level+.651,-.331,.054,1.057,.075,0xacb3b8)
        g.block(0,-1.796,w,3.56,level+.37,'bridge',0,level-.302)
      }
   })
 }
}
function zhixing(g,b){
 const tower=upperPart(g,b)
 if(b.wing){cWing(g,b);return}
 const h=b.height,u=h/11,lower=u*4,upper=u*6,m=0xacb3b8,blue=0x74969e
 const band=0xd1d4d4,fin=0xadb5b7
 if(b.rise){
   // Link, not a solid tower. Each upper opening has its own width and pattern.
   mass(g,b.ring,b.rise,upper,0x507284,0x738486,'wall',true,true)
   obstacle(g,b.ring,upper,'bridge',b.rise)
   onWalls(g,b.ring,(w,e)=>{
     if(Math.abs(Math.cos(e.angle))<.4)return
     curtain(g,0,(b.rise+upper)/2,.19,w,upper-b.rise,1.68,u/2,.108,0x576773,0x729ba7)
     for(let i=3;i<=6;i++)g.box(0,i===3?b.rise:i*u,.14,w+.16,i===3?.51:.282,.53,i===3?0xc7c5bf:0x849eaa,'trim')
   })
   highLink(g,b,tower,upper)
   const pt=perimeter(b.ring)[b.front]
   g.at(pt.x,pt.z,pt.angle,()=>{
     // Clad soffit with continuous seams instead of freestanding strip lights.
     g.box(0,b.rise-.08,-b.d/2,b.w+.038,.189,b.d+.043,0xc5c4c0,'wall')
     for(let i=1;i<38;i++)g.box(0,b.rise-.182,-b.d*i/38,b.w,.019,.019,0xa9a6a2,'solid',0,false)
     g.light(0,b.rise*.59,-b.d*.478,65,16,0xffe2b7)
   })
   return
 }
 // The glass belt steps in on every exposed elevation.
 const waist=setBack(b.ring,2.67,2.24)
 for(const [r,bottom,top,color,roof] of [
   [b.ring,0,lower,0x3a5061,0xc3c5c5],
   [waist,lower,upper,0x437385,0x8e9899],
   [tower,upper,h,0x374968,0xc3c5c5]
 ])mass(g,r,bottom,top,color,roof)
 obstacle(g,b.ring,lower)
 obstacle(g,waist,upper,'building',lower)
 obstacle(g,tower,h,'building',upper)
 onWalls(g,waist,(w,e)=>{
   const c=Math.round(w/1.6)
   curtain(g,0,(upper+lower)/2,.039,w,upper-lower,w/c,u*.5,.114,0x586f7e,0x5b97a4)
   for(let j=0;j<2;j++){
     const height=lower+j*u
     g.box(0,height+.52,.137,w,1.033,.14,blue,'trim')
     for(let i=0;i<c;i++)g.box((i+.5-c/2)*w/c,height+.52,.219,.059,1.023,.045,0x546c74,'solid',0,false)
   }
 })
 const facade=(w,e,high)=>{
   if(b.courtWing&&e.i===0)return
   const door=!high&&b.passageSide&&b.passageIndex===e.i?b.passageSide:''
   if(door)passageDoor(g,door,w,u)
   const y0=high?upper+.341:.24,y1=high?h-.36:lower,count=high?5:4,depth=high?.61:.474
   if(!door){
     const span=y1-y0,grid=span/count,bays=Math.max(2,Math.round(w/(high?1.278:1.203)))
     curtain(g,0,(y1+y0)*.5,.046,w,span,w/bays,grid,depth,fin,high?0x476687:0x597182)
     for(let j=0;j<count;j++){
       const y=y0+(j+.31)*grid
       g.box(0,y,.151,w,.055,.063,0x465465,'solid',0,false)
       g.box(0,y0+(j+.038)*grid,.16,w,grid*.086,.12,0x475867,'trim',0,false)
       g.box(0,y0+j*grid,depth*.5,w+.067,.157,depth+.069,m,'trim')
     }
     for(let i=0;i<=bays;i+=3){
       g.box(w*(i/bays-.5),(y0+y1)*.5,depth*.52,.105,span,depth+.101,fin,'trim')
     }
   }
   for(const y of high?[upper,h-.128]:[lower]){
      g.box(0,y-.021,.147,w+.313,y===upper?.823:.39,1.19,band,'wall')
      g.box(0,y-.236,.51,w+.444,.048,.57,steel,'trim')
   }
   if(!high)g.box(0,.21,.068,w,.42,.48,0x828789,'stone')
 }
 onWalls(g,b.ring,(w,e)=>facade(w,e,false))
 onWalls(g,tower,(w,e)=>facade(w,e,true))
}

// 07A and B. Way 1294957992 is the path directly under the west wing.
// Cut both the ground mesh and its collision volume with parallel planes
// normal to that path. The headroom is the model's first storey.
function lecture(g,b){
 const h=b.height,white=0xf0f1ec,fr=0x6d777a
 const pass=g.plan.roads.find(v=>v.sourceKey==='w'+b.passage)
 const step=b.clearance||(h-.446)/b.floors
 function windowRows(w,count,first=0){
   const n=Math.max(1,Math.round(w/5.44)),s=w/n
   for(let j=first;j<count;j++){
     const y=step*(j+.541)+.143,wh=step*(j?.497:.596)
     g.box(0,y,.029,w-.06,wh+.102,.08,0x4a565a,'solid',0,false)
     for(let k=0;k<n;k++){
       const x=s*(k+.5-n*.5),span=s*.825
       g.box(x,y,.067,span,wh,.09,(k+j)%7===0?0x759399:0x6d99a5,'glass',0,false)
       for(let i=0;i<=6;i++)g.box(x+(i/6-.5)*span,y,.119,.052,wh,.053,fr,'trim',0,false)
       g.box(x,y+wh*.216,.12,span,.063,.052,fr,'trim',0,false)
       g.box(x+(s+span)*.25,y,.064,(s-span)*.5,wh+.111,.138,j===count-1?0xc5d9df:white,'wall',0,false)
       g.box(x-(s+span)*.25,y,.064,(s-span)*.5,wh+.111,.138,j===count-1?0xc5d9df:white,'wall',0,false)
     }
     g.box(0,y-wh*.5-.084,.105,w,.085,.194,0xd8d9d5,'solid',0,false)
     for(let k=1;k<4;k++)g.box(0,y+wh/2+k*step*.108,.021,w,.017,.061,0xc6c9c8,'solid',0,false)
   }
   const cnt=Math.round(w/27.1)
   if(cnt)for(let k=0;k<=cnt;k++)g.pole((k/cnt-.5)*(w-.51),(h+first*step)*.5,.221,.071,h-first*step,0xc6c7bf,'solid',.071,false)
 }
 if(pass){
   const frame={...pass.a,angle:Math.atan2(pass.a.z-pass.b.z,pass.b.x-pass.a.x)}
   const pts=b.ring.map(v=>relative(v,frame)),r=pass.w/2
   for(const s of [-1,1]){
     const half=section(pts,'z',s>0?r:-Infinity,s>0?Infinity:-r).map(v=>local(frame,v.x,v.z))
     mass(g,half,0,step,0xb9bdbb,0x989f9c)
     obstacle(g,half,step)
     onWalls(g,half,(w,e)=>{
       const inTunnel=Math.abs(Math.abs(relative(e,frame).z)-r)<.05
       if(inTunnel){
         g.box(0,.405,.019,w,.83,.064,0x858786,'stone')
         g.box(0,1.361,.026,w,.109,.081,0x9ba9aa)
       }else if(w>3.3)windowRows(w,1)
     })
   }
   mass(g,b.ring,step,h,white,0xb2b6b4)
   obstacle(g,b.ring,h,'building',step)
   onWalls(g,b.ring,(w,e)=>{
      const rise=(h-step)/3
      const east=Math.sin(e.angle)>.92
      g.box(0,(h+step)/2,.063,w,h-step,.152,east?0xabb5bc:0xc9cecd,'wall')
      for(let j=0;j<3;j++){
        const y=step+(.569+j)*rise
        for(let i=0;i<7;i++){
           const x=(i-3.148)*3.441
           if(Math.abs(x)>w*.5-1.121)continue
           if(east&&i>5)continue
           pane(g,x,y,.23,1.633,2.117,0x758c96,0xd7d8d3,2)
        }
        g.box(0,y-1.134,.17,w,.051,.131,0x7a8589)
      }
      if(east){
         for(let j=0;j<12;j++)g.box(-w/2+j*1.718,(h+step)*.5,.163,.028,h-step,.065,0x8b9296)
         g.sign('7',-.749,8.787,.301,.506,.567,{color:'#11568a',font:'latin'})
      }
   })
   g.at(frame.x,frame.z,frame.angle,()=>{
     for(let i=1;i<=5;i++)g.box(i*dist(pass.a,pass.b)/6,step-.047,0,.19,.083,1.5,0xfffbef,'light',0,false)
     g.light(dist(pass.a,pass.b)/2,step-.21,0,23,8,0xfff1d5)
   })
   rectangularRoof(g,b,h)
 }else{
   const {core,west}=lectureExterior(g,b)
   rectangularRoof(g,{ring:core},h)
   rectangularRoof(g,{ring:west},b.lowerRoof)
 }
}
function arena(g,b){
 const h=b.eave,wall=0xd6c6b6,edge=0xc2c6c7,ivory=0xe5e3dd
 const front=perimeter(b.ring)[b.front],back=perimeter(b.ring).find(e=>Math.sin(e.angle)>.96)
 const rear=8.29
 // The bleachers terminate before the mapped running straight. As in the
 // BUU panorama, they occupy the east edge of the sports centre envelope.
 const inner=b.ring.map(pt=>pt.x>b.x?{x:pt.x-rear,z:pt.z}:pt)
 mass(g,inner,0,h-.46,wall,0xb5b7b7)
 obstacle(g,inner,h)
 onWalls(g,inner,(w,e)=>{
   if(Math.sin(e.angle)>.96)return
   if(Math.sin(e.angle)<-.96){
     const mid=b.stairs.offset,step=2.015
     // Window grid, counted on the face-on 24 mm photograph. The glass
     // extends 10 bays north and 17 south of the principal door axis.
     const glassStart=mid-10*step,glassEnd=mid+17*step
     for(const s of [-1,1]){
       const start=s<0?glassStart:glassEnd
       const span=w*.5-s*start
       const width=span*.25,axis=start+s*span*.5
       g.box(axis,2.192,.234,span,4.161,.48,0x5b6267,'clearGlass')
       for(let j=0;j<=8;j++){
          const post=j%2===0
          g.box(start+s*j*span/8,2.187,.485,post?.468:.073,4.218,.284,post?ivory:edge,post?'wall':'trim')
       }
       for(const y of [.655,2.068,4.256])g.box(axis,y,.53,span,.081,.119,edge)
       g.box(axis,(h+4.256)/2,.157,span,h-4.256,.36,0xbeb2a1,'wall')
       for(let i=0;i<5;i++)for(let j=0;j<5;j++){
         const x=start+s*(3.4+(j%2)*3.785+i*7.482)
         if(Math.abs(x)+1.18<w*.497){
            g.box(x,5.593+j*2.075,.387,2.247,.563,.163,0x9d9589,'trim')
            g.box(x,5.581+j*2.075,.492,2.145,.483,.047,0x8d989d,'clearGlass')
            g.box(x,5.91+j*2.075,.471,2.361,.062,.29,0xbab3a9)
         }
       }
     }
     sportsWall(g,b,w)
     // The stair and storage passage occupy this wall. Their origin is the survey edge.
   }else{
     g.box(0,h*.54,.151,w*.619,h*.472,.326,0x86949c)
     curtain(g,0,h*.469,.321,w*.617,h*.317,1.55,1.55,.156,edge,0x7792a2)
     g.box(0,h*.697,.295,w*.637,h*.167,.643,ivory,'wall')
     g.box(0,h*.267,.024,w*.716,.44,.546,0xb4ae9f)
     g.box(0,h*.141,.071,w*.782,h*.248,.201,0xd8d2c8,'wall')
     for(let j=0;j<4;j++)g.box((j-1.5)*w*.212,h*.51,.512,.355,h*.961,.56,0xa5a6a5,'trim')
     for(let j=0;j<9;j++)g.box((j-4)*w/9,h*.864,.166,.247,h*.242,.45,edge)
   }
 })
 gymSteps(g,b)
 g.at(back.x,back.z,back.angle,()=>{
   const len=back.len-1.1,step=len/11
   const first=3.22,row=.796,count=12,rise=.306
   // False-colour banners in event photos are temporary. Retain the seats.
   for(let i=0;i<count;i++){
     const z=first-i*row,dep=rear+z,level=(i+1)*rise
     g.box(0,level-rise/2,z-dep/2,len,rise,dep,0xb6b6b2,'stone')
     for(let j=-5;j<=5;j++){
       const seat=Math.abs(j)<2?0xa6332f:0x568ab1
       const span=step-1.37,x=j*step,y=level+.127
       g.box(x,y,z-.451,span,.214,.519,seat,'solid',0,false)
       const wid=span/18
       for(let k=0;k<18;k++){
         const sx=x+(k-8.5)*wid
         g.box(sx,level+.312,z-.672,wid-.052,.302,.122,(i+k+j)%7===0?(Math.abs(j)<2?0xb7483f:0x6b99c3):seat,'solid',0,false)
         if(!i&&k%3===1)g.seats.push({...g.point(sx,z-.343),angle:g.origin.angle,y:level+.232,kind:'田径场看台'})
       }
     }
   }
   for(let j=0;j<count;j++){
      const end=first-j*row,start=j===count-1?-rear:end-row
      g.block(0,(start+end)*.5,len,end-start,(j+1)*rise+.468,'stand')
   }
   for(let i=-5;i<=5;i++)for(const s of [-1,1]){
     const x=i*step+s*(step*.5-.412)
     g.beam(x,4.64,first-row*11-.646,x,1.21,first-.43,.049,light,'trim')
     for(let j=0;j<4;j++)g.pole(x,3.97-j*1.027,first-9.14+j*2.903,.039,.998,steel)
   }
   g.box(0,h*.51,-rear+.042,len,h*.94,.325,wall,'wall')
   for(let s of [-1,1]){
     for(let j=0;j<3;j++)for(let i=0;i<4;i++){
        const x=s*(33.77+i*7.51+(j%2)*3.36)
        pane(g,x,7.13+j*2.63,-rear+.211,2.97,.634,0x687e8c,0xad9c95,3)
     }
     for(let j=0;j<11;j++)g.box(s*(30.68+j*3.125),h*.69,-rear+.217,.029,h*.53,.024,0xa99e93,'solid',0,false)
   }
   curtain(g,0,10.5,-rear+.317,60.85,10.49,1.596,2.169,.243,0xadb7bc,0x7d98aa)
   g.box(0,10.56,-2.015,61.12,.53,13.37,0xb7bbbd,'trim')
   g.box(0,10.59,4.5,61.21,.637,.746,0xd4d5d2,'trim')
   g.box(0,10.21,-1.88,60.98,.217,12.6,0xa2a09f,'wall')
   for(let k=-12;k<=12;k++)g.box(k*2.429,10.087,-1.75,.051,.073,12.36,0x707472)
   for(let k=0;k<=6;k++)g.box(0,10.092,-7.733+k*1.966,60.97,.071,.064,0x707472)
   for(let k=-3;k<=3;k++){
     g.pole(k*9.83,6.528,-6.427,.286,7.27,ivory)
     g.beam(k*9.83,7.34,-6.427,k*9.83,10.18,-2.748,.165,edge)
   }
   g.block(0,-2.02,61.09,13.39,10.913,'awning',0,10.061)
 })
 g.at(b.x,b.z,b.angle,()=>{
   g.box(0,h-.338,0,b.w+.665,.526,b.d+1.31,0xc5c6c3,'trim')
   for(let j=0;j<17;j++)g.box((j/16-.5)*b.w,h+.026,0,.233,.278,b.d+.981,0xb2b7b8,'trim')
   for(let i of [-1,1])g.box(0,h-.226,i*b.d*.5,b.w+1,.679,1.59,0xb3bdc4,'trim')
 })
}
// A continuous upper volume sits on two clipped supports. The same opening
// is thus walkable from both sides and has a real ceiling in the orbit camera.
function portal(g,b){
 const {width,clearance,axis}=b.portal
 const plane=g.plan.offset.x+axis,top=b.height
 const c=(palettes[b.style]||palettes.ivory),edges=perimeter(b.ring)
 const lower=b.passColor??c[0]
 b.gap={x:plane,w:width}
 const teacher=b.style==='teacher'
 const e=edges[b.front]
 if(teacher)teachersCollege(g,{...b,doorX:(plane-e.x)/Math.cos(e.angle)},{pane,curtain})
 else basic(g,{...b,portal:null,floors:b.floors-1,rise:clearance,indoors:null,entrance:false})
 cap(g,b.ring,clearance-.011,0x908f88,'wall',false,false)
 for(const [a,d,sign] of [[-Infinity,plane-width/2,-1],[plane+width/2,Infinity,1]]){
   const support=section(b.ring,'x',a,d)
   mass(g,support,0,clearance,lower,0x949693)
   obstacle(g,support,clearance)
   onWalls(g,support,(w,e)=>{
     if(w<4||Math.abs(Math.sin(e.angle))>.45||teacher&&Math.cos(e.angle)<0)return
     const inside=b.indoors&&!teacher&&sign===1&&Math.cos(e.angle-b.angle)>.9
     const door=inside?Math.min(6.6,w*.43):0
     const n=Math.ceil(w/3.69),step=(w-.62)/n
     for(let j=0;j<n;j++){
       const x=(j+.5-n/2)*step
       if(inside&&Math.abs(x)<door*.5+step*.43+.63)continue
       pane(g,x,clearance*.573,.064,step*.78,clearance*.519,c[3],c[2],3)
     }
     if(inside)entry(g,{...b,w,height:clearance},0,door)
   })
 }
 for(const e of edges){
   if(Math.abs(Math.cos(e.angle))<.942||plane<Math.min(e.a.x,e.b.x)||plane>Math.max(e.a.x,e.b.x))continue
   if(teacher&&Math.cos(e.angle)<0)continue
   const x=(plane-e.x)/Math.cos(e.angle)
   g.at(e.x,e.z,e.angle,()=>{
     for(const side of [-1,1])g.box(x+side*(width*.5+.21),clearance/2,.17,.416,clearance,.39,0xded7bf,'wall')
     g.box(x,clearance+.06,.187,width+1,.217,.621,0xe7e5dc,'wall')
     if(b.arched){
       const rise=top-clearance
       curtain(g,x,clearance+rise*.53,.452,width-.16,rise*.85,1.34,1.26,.127,0xc9d4db,0x829eb8)
       for(let j=0;j<28;j++){
         const q=PI*j/28,p=PI*(j+1)/28,r=width*.491,h=rise*.68
         g.beam(x+Math.cos(q)*r,clearance+.87+h*Math.sin(q),.761,x+Math.cos(p)*r,clearance+.87+h*Math.sin(p),.761,.233,0x4b739b)
       }
       g.box(0,top-.17,.433,e.len+.21,.39,1.19,0x4b739b)
     }
     g.box(x,clearance-.096,-1.4,width*.37,.104,.19,0xffecca,'light')
     g.light(x,clearance-.29,-1.4,24,7,0xffedcc)
     g.mark(x,-2,width*1.21,7.9)
   })
 }
}

export function architecture(g){
 g.ventGeo=g.own(new T.CircleGeometry(1,10))
 const methods={science:scienceHall,dining:southCanteen,library:humanities,zhixing,bridge:zhixing,arena,teaching:lecture}
 for(const b of g.plan.buildings){
   if(b.flat){
      // An explicitly diagrammatic outline, never a fictitious building height.
      for(const side of perimeter(b.ring)){
        g.at(side.x,side.z,side.angle,()=>{
          const n=Math.ceil(side.len/1.93)
          for(let j=0;j<n;j++)g.tile(side.len*((j+.5)/n-.5),0,.68*side.len/n,.123,0xe3ae55,'solid',.061)
        })
      }
      const side=perimeter(b.ring)[b.front]
      g.at(side.x,side.z,side.angle,()=>{
         const w=Math.min(side.len*.8,8.4)
         g.tile(0,-.95,w,1.21,0x374952,'solid',.068)
         g.sign(b.name+'  ·  高度待核',0,.082,-.95,w*.87,.864,{tilt:-HALF,color:'#f3e5b7',h:90})
      })
   }
   if(g.plan.index===0){
      if(b.facade==='boya'){boya(g,b,{pane,cooling});continue}
      if(b.facade==='officeA'||b.facade==='officeB'){officeWing(g,b,{pane,curtain,cooling});continue}
      if(b.facade==='studentCourt'){studentCourt(g,b,{pane,cooling});continue}
      const south={lab:labBuilding,southAnnex:reportHall,gatehouse}[b.style]
      if(south){south(g,b,{pane,curtain});continue}
   }
   if(g.plan.index===7&&beiyuanBuilding(g,b,{pane,curtain,entry,cooling}))continue
   if(g.plan.index===6&&specialBuilding(g,b))continue
   if(g.plan.index===5&&robotics(g,b))continue
   if(g.plan.index===4&&environmentBuilding(g,b,{curtain}))continue
   if(g.plan.index===2&&teacherWest(g,b,{pane,curtain,cooling}))continue
   if(g.plan.index===3&&commerceBuilding(g,b,{pane,curtain}))continue
   if(g.plan.index===1&&artsBuilding(g,b,{pane,entry,curtain,rail}))continue
   const fn=b.portal?portal:b.facade||b.flat?basic:methods[b.style]||basic
   fn(g,b)
 }
}
