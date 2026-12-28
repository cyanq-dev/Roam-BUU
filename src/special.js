import {northPair,dormNorth} from './special-north.js'
import {canteenGym} from './special-gym.js'
import {perimeter,section,relative} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {shrub} from './shrub.js'
import {PI,HALF,local} from './math.js'

// Local x follows the south elevation. The overhang is separate from
// the envelope so it is possible to walk between the posts and the doors.
const beige=0xe7d4ad,shade=0xcab993,joint=0xcbba9a,white=0xf3eee6
const bronze=0x463d37,gray=0x777b80,steel=0x98a2a2,black=0x302d30
const blue=0x5c7a91
export function specialPane(g,x,y,z,w,h,n=4,color=blue,frame=bronze){
 g.box(x,y,z+.022,w+.118,h+.109,.061,frame)
 g.box(x,y,z+.074,w,h,.043,color,'glass',0,false)
 for(let j=1;j<n;j++)g.box(x+(j/n-.5)*w,y,z+.117,.046,h,.049,frame,'solid',0,false)
 g.box(x,y+.214*h,z+.115,w,.057,.055,frame,'solid',0,false)
 g.box(x,y-h*.5-.058,z+.12,w+.14,.077,.248,shade,'solid',0,false)
}
function portico(g,b){
 const width=6.672,h=7.065,d=12.209,th=.8147,span=width+1.773,a=width/2
 g.mark(0,d*.446,width*1.617,d*1.68)
 for(const s of [-1,1]){
   const x=(a+.443)*s
   // The oblique and the Dec 2023 side view resolve the two open
   // sides. Only the square front piers and the door returns touch down.
   for(const [z,l] of [[d-.443,.886],[1.312,2.621]]){
      g.box(x,h/2,z,.887,h,l,white,'wall')
      g.box(x,.142,z,.935,.249,l+.064,0xbeb9b7,'stone')
      g.block(x,z,.886,l,h,'column')
   }
   g.box(x,h-th-.048,d*.5,.91,.097,d,0xe3dfd4,'wall')
   g.box(s*(a+.03),h*.51,2.426,.11,h,1.167,0xe1ddd5,'stone')
   for(let j=0;j<4;j++){
      const z=3.042+j*2.581
      g.box(s*2.72,h-th-.011,z,.228,.024,.168,0x7d746c)
      g.box(s*2.72,h-th-.031,z,.193,.033,.103,0xffeabd,'light',0,false)
   }
   g.light(s*1.557,5.681,6.78,24,8,0xffdeb7)
 }
 g.box(0,h-th*.5,d*.5,span,th,d,white,'wall')
 g.block(0,d*.5,width,d,h,'canopy',0,h-th)
 const z=2.465
 g.box(0,3.138,1.211,width,6.276,2.39,bronze)
 g.block(0,1.22,width,2.44,h,'wall')
 g.box(0,4.829,z,width-.059,2.741,.114,0x667888,'glass')
 g.box(0,5.711,z+.066,width,.074,.073,black)
 for(let i=0;i<=7;i++)g.box((i/7-.5)*width,4.772,z+.087,.061,2.809,.063,black)
 g.box(0,3.273,z,width,.591,.184,black)
 g.box(0,3.198,z+.11,width-.094,.293,.011,0x602120)
 g.box(0,2.83,z,width,.194,.304,steel,'trim')
 g.box(0,1.32,z,width,2.623,.091,0x476371,'glass')
 for(let i=-3;i<=3;i++){
   g.box(i*width/6,1.383,z+.111,.053,2.746,.101,0xaba59e,'trim')
   if(Math.abs(i)===1)g.box(i*width/6,1.297,z+.215,.048,.598,.056,steel,'trim')
 }
 for(const y of [1.03,2.391])g.box(0,y,z+.11,width,.054,.05,0xaba59e,'trim')
 g.box(0,.112,z+.289,width,.091,.68,0xc8b8a4,'stone')
 g.doors.push({...g.point(0,3.689),kind:'class',name:b.name,caption:'1 号楼 · 综合楼',angle:g.origin.angle,yaw:-g.origin.angle,directory:'special'})
}
function front(g,b){
 const a=g.plan.special,h=b.height,step=3.91669
 const link=g.plan.roads.find(s=>s.sourceKey==='w'+b.passage)
 const t={...link.a,angle:Math.atan2(link.b.x-link.a.x,link.b.z-link.a.z)}
 const top=b.clearance,half=link.w/2,depth=Math.hypot(link.a.x-link.b.x,link.a.z-link.b.z)
 const ring=b.ring.map(v=>relative(v,t))
 mass(g,b.ring,top,h,beige,0xcfc9bd,'wall',true,true)
 obstacle(g,b.ring,h,'building',top)
 for(const range of [[-Infinity,-half],[half,Infinity]]){
    const lower=section(ring,'x',...range).map(v=>local(t,v.x,v.z))
    mass(g,lower,0,top,beige,0xc2bcb4)
    obstacle(g,lower,top)
 }
 g.at(t.x,t.z,t.angle,()=>{
   for(const s of [-1,1]){
      g.box(s*(half-.014),.188,depth/2,.031,.291,depth,0x807c78)
      g.box(s*(half-.027),1.11,depth/2,.053,.062,depth,0x8e8068,'trim')
   }
   for(let j=0;j<5;j++){
      const v=depth*(j+.5)/5
      g.box(0,top-.036,v,.951,.068,.161,0xe9e2cc,'bright',0,false)
      g.light(0,top-.227,v,8,3.762,0xffeacf)
   }
 })
 g.at(a.x,a.z,a.angle,()=>{
   const left=-43.37,right=39.3
   for(let j=0;j<7;j++){
      const y=h-2.6866-j*3.61716,wh=j===6?2.186:2.018
      for(let i=0;i<21;i++){
         const x=(i-10.5)*step-.097
         if(j===6&&i>=18&&i<=19)continue
         if(j>=5&&i>=5&&i<=11)continue
         if(j>=4&&Math.abs(x)<3.816)continue
         if(j>=4&&i<=4&&y<9.376)continue
         const half=i===12&&(j===1||j===2||j===3)||i===11&&j===3
         const full=step*.8045
         g.box(x,y-.297,.026,full+.16,wh+.651,.048,0xccba99,'wall')
         if(half)g.box(x,y,.071,full+.026,wh,.062,beige,'wall')
         specialPane(g,x+(half?(i===11?1:-1)*full*.248:0),y,.108,half?full*.501:full,wh,half?2:4)
         g.box(x,y+wh*.5+.087,.174,full+.18,.142,.344,shade,'wall')
         g.box(x,y-wh*.5-.349,.125,full+.069,.42,.107,beige,'wall')
      }
   }
   // Large two-storey glazed bays and the red curtains to the left of the entrance.
   for(const [u,v] of [[-17.591,-11.923],[-11.257,-4.211]]){
      const w=v-u,x=(u+v)*.5
      g.box(x,3.139,.071,w,6.172,.105,bronze)
      for(let k=0;k<6;k++){
         const t=u+(k+.5)*w/6
         g.box(t,1.16,.182,w/6-.046,2.117,.046,0x3d474e,'glass',0,false)
         const warm=k===1||k===2||k===4
         g.box(t,4.296,.18,w/6-.046,3.953,.046,warm?0x9d2b2f:0x808585,warm?'solid':'glass',0,false)
         if(warm)for(let q=0;q<7;q++)g.box(t+(q-3)*w/46,4.209,.208,.044,3.874,.016,0x7c2426,'solid',0,false)
      }
      for(const y of [2.247,3.123,5.785,6.242])g.box(x,y,.233,w,.064,.068,bronze,'solid',0,false)
   }
   for(let j=6;j<=44;j++)g.box((left+right)*.5,j*.584,.004,right-left,.009,.014,joint,'solid',0,false)
   g.box((left+right)*.5,h-.077,-.028,right-left,.146,.279,0xddc9a6)
   g.box((left+right)*.5,h+.641,-.119,right-left,.052,.044,gray)
   for(let j=0;j<=310;j++)g.box(left+.252+(right-left-.471)*j/310,h+.321,-.12,.022,.646,.022,gray,'solid',0,false)
   Array.from('北京联合大学特殊教育学院').forEach((ch,i)=>{
      const x=-.591+(i-5.5)*2.70254
      for(const s of [-1,1]){
         g.box(x+s*.673,h+1.341,-.226,.062,2.782,.064,gray)
         g.beam(x+s*.673,h+2.49,-.226,x+s*.673,h+.03,-2.162,.039,gray)
         g.box(x,h+2.06+s*.705,-.23,2.018,.046,.049,gray)
      }
      g.sign(ch,x,h+2.061,-.166,2.244,2.241,{font:'kai',weight:800,color:'#ab4b3f',padding:.016,h:192,shadow:true})
   })
   portico(g,b)
 })
}
function arc(g,b){
 const h=b.height,level=3.433
 mass(g,b.ring,0,h,0xe6d5b3,0xcec8b5)
 obstacle(g,b.ring,h)
 for(const e of perimeter(b.ring)){
   if(Math.cos(e.angle)<-.862)continue
   g.at(e.x,e.z,e.angle,()=>{
      const w=e.len,panels=Math.round(w/.921)
      g.box(0,level*.5,.067,w+.093,level,.138,0x5b7983,'glass')
      for(let j=0;j<panels;j++)g.box((j/panels-.5)*w,level/2,.163,.076,level,.109,bronze)
      for(const y of [.171,1.463,2.469,2.979])g.box(0,y,.161,w+.061,.056,.136,bronze)
      for(const y of [level,h-.195])g.box(0,y,.159,w+.218,.424,.532,0xc8b696,'wall')
      g.box(-w*.5,(level+h)*.5,.135,.356,h-level,.36,0xd2c1a3,'wall')
      if(e.i===6){
         for(const i of [-1,0,1])specialPane(g,i*1.063,6.978,.141,.448,1.043,1,0x3e5156)
      }
      g.box(0,h+.678,-.026,w+.035,.071,.069,gray)
      for(let j=0;j<=w/.246;j++)g.box(-w*.5+j*.246,h+.344,-.013,.027,.705,.024,gray,'solid',0,false)
   })
 }
}
export function specialBuilding(g,b){
 if(b.facade==='puhuangyu')front(g,b)
 else if(b.facade==='curve')arc(g,b)
 else if(b.photo==='gym')canteenGym(g,b)
 else if(b.photo==='northPair')northPair(g,b)
 else if(b.photo==='dormNorth')dormNorth(g,b)
 else return false
 return true
}

import * as T from 'three'
import {foldingGate} from './robot-yard.js'
export function specialGate(g,a){
 const side=7.568,half=a.w/2,stone=0x29262b,light=0xaaa79c
 const cut=new T.Shape()
 cut.moveTo(0,0);cut.lineTo(side,0);cut.lineTo(side,2.824)
 cut.bezierCurveTo(side-.886,2.824,4.682,2.902,.956,5.082)
 cut.lineTo(0,5.082);cut.closePath()
 const wing=g.own(new T.ExtrudeGeometry(cut,{depth:.931,bevelEnabled:false,curveSegments:23}))
 g.shape(wing,half,.032,-.931,1,1,1,stone,'stone')
 g.block(half+side*.5,-.452,side,.938,5.15,'gate')
 g.box(-half-1.692,1.423,-.432,3.385,2.828,.93,stone,'stone')
 g.block(-half-1.692,-.432,3.39,.93,2.861,'gate')
 for(let i=1;i<=6;i++){
    g.box(-half-1.698,.422*i,.039,3.369,.009,.012,0x5a5357)
    g.box(half+side*.5,.422*i,.006,side,.009,.012,0x565053)
 }
 for(let i=1;i<=11;i++){
    const t=.421*i
    if(t<2.75)continue
    const w=Math.max(.981,6.147-(t-2.64)*2.571)
    g.box(half+w*.5,t,.006,w,.012,.012,0x565053)
 }
 g.box(half+side*.5,2.071,.024,6.162,.604,.058,0x17171b,'stone')
 g.sign('北京联合大学特殊教育学院',half+side*.5,2.072,.06,5.671,.431,{font:'kai',color:'gold',padding:.004,spacing:.166,h:184})
 for(let j=0;j<2;j++){
    const x=half+side+1.238+2.457*j
    g.box(x,1.25,-.412,1.372,2.5,.53,0xbaa78f,'stone')
    g.box(x,2.456,-.386,1.476,.23,.63,0xb7b0a3)
    g.box(x+1.189,.188,-.421,1.331,.318,.38,0x988e80,'stone')
    for(let i=0;i<6;i++)g.box(x+.784+.173*i,1.323,-.426,.062,2.29,.091,black)
    g.block(x+.49,-.372,2.45,.64,2.5,'gate')
 }
 // Entrance bulletin board and round bollards, 2022 views.
 g.at(-6.81,1.92,.918,()=>{
    for(const s of [-1,1])g.box(s*1.97,1.432,0,.104,2.799,.11,gray,'trim')
    g.box(0,2.16,0,4.061,1.138,.106,0xc1c3be,'stone')
    g.box(0,2.758,.08,4.207,.06,.429,gray,'trim')
    g.box(0,.966,0,4.013,1.168,.105,white)
    for(const [j,txt] of ['富强　民主　文明　和谐','自由　平等　公正　法治','爱国　敬业　诚信　友善'].entries()){
       g.sign(txt,0,2.49-j*.335,.086,3.462,.252,{color:'#812f31',font:'kai',spacing:.177})
    }
    for(let j=0;j<3;j++){
       g.box(j*1.234-1.245,1.407,.064,1.134,.104,.012,0x9a4646)
       for(let m=0;m<18;m++)g.box(j*1.234-1.243,1.292-m*.046,.067,1.113-(m%5===4?.45:0),.012,.013,gray)
    }
    g.block(0,0,4.131,.152,2.78,'gate')
 })
 for(const [x,z] of [[-3.97,3.013],[3.773,2.549],[3.83,4.049],[5.165,5.747]]){
    g.mark(x,z,1.357,1.281)
    g.oval(x,.311,z,.247,.246,.247,light,'stone')
    g.pole(x,.102,z,.174,.129,light,'stone')
    g.block(x,z,.498,.482,.553,'post')
 }
 g.mark(0,-.044,15.25,3.184)
 g.tile(0,4.583,8.08,9.156,0x6e615d,'stone',.055)
 // Clip diagonal paving joints to the slab, measuring t along each line.
 for(const s of [-1,1])for(let i=-5;i<=5;i++){
    const a=s*PI*.232,c=Math.cos(a),sn=Math.sin(a),e=i*1.115
    const xx=e*sn,zz=e*c,x0=(-3.993-xx)/c,x1=(3.993-xx)/c
    const z0=(zz-4.526)/sn,z1=(zz+4.526)/sn
    const u=Math.max(x0,Math.min(z0,z1)),v=Math.min(x1,Math.max(z0,z1)),t=(u+v)/2
    if(v>u)g.tile(xx+c*t,4.583+zz-t*sn,v-u,.094,0xc4977d,'stone',.0565+.00035*s,a)
 }
 // Cut stone edge around the planted area east of the hatched apron.
 g.box(9.568,.174,3.336,10.144,.272,4.924,0xcdb89b,'stone')
 g.tile(9.568,3.336,9.745,4.569,0x615345,'stone',.316)
 g.block(9.568,3.336,10.143,4.912,.334,'curb')
 g.mark(9.568,3.336,13.4,7.961)
 foldingGate(g,a,3.427,6.69,10.45)
}
export function forecourt(g){
 const a=g.plan.special
 g.at(a.x,a.z,a.angle,()=>{
    const dark=0x3a3531
    for(const [x,z,h] of [[-9.313,4.383,3.088],[7.935,12.379,3.041],[-8.377,16.16,2.919],[8.415,16.22,3.128]]){
       g.pole(x,h*.5,z,.052,h,dark,'trim')
       g.pole(x,.159,z,.137,.231,black,'trim')
       g.pole(x,h,z,.132,.362,0xe4d8b9,'light')
       g.pole(x,h+.209,z,.274,.094,dark)
       g.pole(x,h+.247,z,.243,.122,dark,'trim',.076)
       for(const s of [-1,1])g.beam(x,h-.229,z,x+s*.21,h+.21,z,.014,black)
       g.light(x,h,z,9,6,0xffda95)
       g.block(x,z,.121,.122,h,'post')
    }
    for(const s of [-1,1]){
       for(let j=0;j<11;j++)shrub(g,9.171*s,.435,12.841+j*1.133,.938,.497,.907,0x6a9040)
       g.block(9.154*s,18.5,1.56,12.224,.78,'bush')
    }
 })
}
