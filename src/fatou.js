// Four image registrations and footprint keys in tools/fatou-solve.py.
// Coordinates below are distances along the actual ring edges. Façades not
// visible in the photographs keep a plain material and their real outline.
import {PI, HALF} from './math.js'
import {perimeter,section} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {flight} from './steps.js'
import {cooling} from './facades.js'
const white=0xe3e4dc,brick=0xad3823,bright=0xd84931,tile=0xe1d9ce,stone=0xb9afa2
const curb=0xc6c5bb,frame=0xbac0bd,iron=0x747a7b,glass=0x79a7bb

function strip(g,x,y,z,w,h,cols=4,tint=glass,bar=true){
 g.box(x,y,z+.028,w+.12,h+.1,.114,frame,'solid',0,false)
 g.box(x,y,z+.111,w,h,.054,tint,'glass',0,false)
 for(let i=1;i<cols;i++)g.box(x+w*(i/cols-.5),y,z+.141,.054,h,.06,white,'solid',0,false)
 if(bar)g.box(x,y+h*.235,z+.148,w,.052,.05,white,'solid',0,false)
 g.box(x,y-h*.5-.071,z+.085,w+.2,.111,.243,white,'solid',0,false)
}
function southBlock(g,b,{curtain}){
 const {h:lev}=b.stairs
 const height=b.height,edge=perimeter(b.ring),fac=edge[b.front],u=3.61969,cap=3.70213
 mass(g,b.ring,0,height,tile,0xaaa7a0)
 obstacle(g,b.ring,height)
 for(const e of edge)g.at(e.x,e.z,e.angle,()=>{
    const front=e===fac,east=e.i===5
    g.box(0,height+.027,0,e.len+.054,.153,.354,0xaea9a1,'stone')
    // No regularised classroom rows on the end faces or the unseen rear.
    if(!front&&!east){
       if(e.i===7){
          g.box(0,height+.433,-.239,e.len-.22,.872,.617,tile,'wall')
          for(let j=0;j<7;j++)strip(g,-.83,height-cap-j*u,.016,.875,1.66,1)
       }
       return
    }
    const bays=front?[[41.59,2.19],[45,2.25],[48.673,3.199],[53.251,3.161],[57.764,3.163],[62.447,3.21],[66.142,1.863],[69.739,3.217],[74.318,3.194],[77.934,1.876],[81.687,3.212],[86.438,3.237]].map(([a,w])=>[a-fac.x+g.plan.offset.x,w]):
        Array.from({length:6},(_,i)=>[-e.len/2+(i+.5)*e.len/6,3.051])
    for(let j=0;j<7;j++){
       const y=height-cap-u*j
       for(const [i,[x,w]] of bays.entries()){
          if(front&&((j>=5&&x>-.94&&x<15.45)||(j===4&&x>1.28&&x<13.01)))continue
          strip(g,x,y,.014,w,1.35,w>3?4:w>2?3:2,0x80accc,false)
          if((front?[0,2,4,6,9,11].includes(i):i%2===1)&&(j===0||j%2||i%3===0)){
             cooling(g,x-w/2-.517,y-.278,.236)
             if(j<2&&(i===6||i===11))cooling(g,x-w/2-.517,y+.308,.236)
          }
          if(j===6){
             g.box(x,.694,.046,w,.774,.116,0x4f5254,'solid',0,false)
             for(let k=0;k<11;k++)g.box(x+w*(k/10-.5),.688,.122,.044,.765,.074,iron,'solid',0,false)
          }
       }
       // Thin grooves in the cream ceramic cladding visible between rows.
       for(let k=0;k<5;k++)g.box(0,y+.826+k*.401,.026,e.len,.024,.028,0xb3a999,'solid',0,false)
    }
    g.box(0,1.148,.087,e.len,.163,.232,curb,'solid',0,false)
 })
 // The stairs, walking surface, column bases and doorway share one datum.
 const t=b.stairs,F=7.984,D=4.475,W=25.258,rim=2.336
 flight(g,b,{rail:false,cheeks:true,color:0xc3b3a3,edge:0xb7ac98,doorDepth:1.575})
 g.at(t.x,t.z,t.angle,()=>{
    g.box(0,F+rim/2,D/2,W,rim,D,tile,'wall')
    for(let i=0;i<7;i++)g.box(0,F+.057+i*.36,D+.021,W,.023,.073,0xc7beb1,'solid',0,false)
    for(const s of [-1,1]){
       g.box(0,F+rim/2+s*rim/2,D/2,W+.093,.124,D+.203,0xb9afa1,'stone')
       g.box(7.163*s,(F+lev)*.5,1.01,.828,F-lev,2.06,tile,'wall')
    }
    g.box(0,F+rim+.523,D-.383,11.936,.988,.174,0x837565,'trim')
    g.box(0,F+rim+.522,D-.262,11.791,.858,.067,0x665948)
    for(const side of [-1,1]){
       for(const [n,x,z,r] of [[0,4.2365,3.249,.479],[1,7.333,1.811,.396]]){
          const p=x*side
          g.pole(p,(F+lev)/2,z,r,F-lev,0xc7bfb4,'stone')
          for(const [y,tall,scale] of [[lev+.112,.213,1.24],[lev+.323,.193,1.12],[F-.147,.203,1.19],[F-.036,.118,1.33]])g.pole(p,y,z,r*scale,tall,stone,'stone')
          g.block(p,z,r*2.183,r*2.183,F,'column')
          g.mark(p,z,2.11,2.11,0,0x523e36,lev+.071)
       }
    }
    curtain(g,0,(F+lev)/2,.11,13.716,F-lev,1.124,1.499,.079,0x697276,0x849fa8)
    g.box(0,lev+.351,.208,13.71,.704,.313,0xc6beb0,'stone')
    const dh=2.544,dw=5.687
    g.box(0,lev+dh*.5,.39,dw+.29,dh+.116,.54,iron,'trim')
    for(let i=-1;i<=1;i++){
       const x=i*dw/3
       g.box(x,lev+dh*.492,.69,dw/3-.111,dh-.172,.084,i===0?0x202627:0x658590,i===0?'solid':'glass')
       if(!i)continue
       g.box(x,lev+dh*.5,.768,.065,dh,.084,white,'trim')
       g.box(x,lev+1.27,.801,dw/3-.117,.096,.044,0x459493,'trim')
       for(const s of [-1,1])g.box(x+s*.117,lev+1.228,.852,.039,.777,.084,0xd4d3cb,'trim')
    }
    g.box(0,lev+dh+.062,.513,dw+.368,.259,.581,0xc7c5bf,'trim')
    for(let i=-5;i<=5;i++){
       for(let z of [.94,2.755])g.pole(1.732*i,F-.093,z,.074,.038,0xfff4d3,'light')
    }
    g.light(0,6.05,3.65,53,14,0xffdfb9)
 })
}


function northBlock(g,b){
 const main=b.eave,H=b.height,edge=perimeter(b.ring),fac=edge[b.front],u=3.41879
 mass(g,b.ring,0,main,brick,0x8b8177)
 obstacle(g,b.ring,main)
 const origin=g.plan.offset.x
 const east=section(b.ring,'x',origin+39.15,origin+58.21)
 const raised=section(section(b.ring,'x',origin-14.04,origin-8.39),'z',92.16+g.plan.offset.z,Infinity)
 for(const part of [east,raised]){
   mass(g,part,main,H,bright,0xb1b3ab)
   obstacle(g,part,H,'roof',main)
 }
 for(const e of edge)g.at(e.x,e.z,e.angle,()=>{
   g.box(0,main-.08,-.043,e.len,.217,.321,white)
   if(e!==fac)return
   const dx=e.x-origin
   function stack(x,w,n,head,jamb=0xeadfd2,tint=0x708d96){
      const cx=x-dx,z=.088,h=1.772
      for(let j=0;j<n;j++){
         const y=head-2.64348-j*u
         if(j===n-1&&x>9.3&&x<19.3)continue
         strip(g,cx,y,z,w,h,w<1.7?2:w<2.994?3:4,tint)
         if(j>0&&(j*5+Math.round(4.8*x))%5===2)cooling(g,cx+w*.337,y-1.253,.216)
      }
      for(const side of [-1,1])g.box(cx+side*(w*.5+.113),head*.491,.158,.123,head*.952,.237,jamb,'stone')
   }
   // Left-hand groups have two narrower bays. The adjoining dark
   // stair slot rises through the parapet.
   for(const [x,w] of [[-32.03,1.915],[-28.79,2.006],[-25.94,1.104],[-23.16,2.225],[-19.91,2.173],[-16.51,1.938]])stack(x,w,6,main)
   g.box(-11.7-dx,H*.5,.188,5.344,H,.73,0x913725,'wall')
   g.box(-12.431-dx,(H-2.311)*.5,.583,2.873,H-2.311,.133,0x472b2e)
   for(let j=0;j<6;j++){
      strip(g,-12.431-dx,main-2.621-u*j,.728,2.124,1.988,2,0x344e68)
      strip(g,-9.14-dx,main-2.637-u*j,.523,.827,1.752,1)
   }
   strip(g,-11.78-dx,H-1.519,.616,1.538,1.006,3)
   for(let j=0;j<10;j++)stack(-5.97+4.623*j,j===0?3.16:3.353,6,main,0xe1d4c8)
   for(const x of [-7.834,.358,9.58,18.904,28.076,37.21]){
      g.box(x-dx,main*.477,.263,.506,main-.872,.528,0xc04b35,'wall')
      g.box(x-dx,main*.477,.539,.242,main-.83,.127,0x833329)
   }
   for(const x of [42.928,48.281,53.637])stack(x,x===48.281?2.726:3.975,7,H)
   for(const [x,w] of [[39.689,1.133],[45.684,1.491],[50.475,1.342],[56.627,1.872]]){
      g.box(x-dx,H*.497,.299,w,H-.18,.722,0xbb442e,'wall')
      g.box(x+w*.44-dx,H*.496,.726,.126,H-.167,.151,0x7d271c)
   }
   for(const [x,w,top] of [[48.678,19.298,H],[-11.217,5.843,H],[15.48,47.384,main],[-24.122,19.393,main]]){
      g.box(x-dx,top-.864,.312,w,1.617,.827,bright,'wall')
      g.box(x-dx,top,.297,w+.125,.141,1.026,white)
   }
   // Left and right inscriptions are separately sized sky letters.
   for(const [name,x,w,h] of [['北京联合大学',8.267,14.636,2.737],['健康与环境学院',22.171,12.473,1.781]]){
      g.sign(name,x-dx,main+1.879,.064,w,h,{color:'#ae201a',font:name.length===6?'pen':'kai',weight:800,padding:.037,h:184,shadow:true})
      for(let j=0;j<name.length;j++)g.box(x-dx+w*((j+.5)/name.length-.5),main+.946,-.237,.069,1.938,.064,iron)
      g.box(x-dx,main+.92,-.236,w,.053,.068,iron,'trim')
   }
   // Trees hide the actual foot of the centre bay. Keep the game access
   // modest and do not attach a room number to it.
   g.box(14.83-dx,1.822,.726,7.36,3.631,.456,0x935144,'wall')
   strip(g,14.83-dx,1.531,.97,5.884,2.985,6,0x517185)
   g.doors.push({...g.point(14.83-dx,2.613),kind:b.indoors,name:b.name,directory:'environment',caption:'北院综合楼 · 图书馆与课堂',angle:e.angle,yaw:-e.angle})
 })
}

function makerBlock(g,b){
 const h=b.eave,H=b.height
 mass(g,b.ring,0,h,white,0xb2b4b1)
 obstacle(g,b.ring,h)
 const roof=section(section(b.ring,'x',g.plan.offset.x-29.465,g.plan.offset.x-21.767),'z',g.plan.offset.z+161.661,g.plan.offset.z+169.633)
 mass(g,roof,h,H,white,0xcfd3ce)
 obstacle(g,roof,H,'roof',h)
 for(const e of perimeter(b.ring))g.at(e.x,e.z,e.angle,()=>{
   g.box(0,h,0,e.len+.057,.178,.303,white)
   if(e.i===1){
      for(let j=0;j<4;j++){
         strip(g,5.72,h-2.743-j*3.287,.042,1.43,2.44,1)
         for(const s of [-1,1])g.box(5.72+.834*s,h*.459,.252,.172,h-.887,.724,white)
         g.box(5.72,h-3.98-j*3.287,.224,1.801,.157,.652,white)
         strip(g,-.686,h-2.743-j*3.287,.043,5.573,2.08,3)
         for(let k=-8;k<=8;k++)g.box(-.686+.323*k,h-3.325-j*3.287,.824,.027,.943,.035,iron,'solid',0,false)
         g.box(-.686,h-2.855-j*3.287,.825,5.707,.045,.052,iron)
         g.box(-.686,h-3.98-j*3.287,.394,5.758,.208,1.034,0xcac1b5)
      }
   }
   if(e.i!==b.front)return
   const cx=170.24-173.427
   for(let i=0;i<4;i++){
      const x=cx+(i-2.5)*3.39
      for(const s of [-1,1])g.box(x+s*.94,h*.452,.237,.142,h-.917,.632,white)
      for(let j=0;j<4;j++){
         if(j===3&&i>1)continue
         const y=h-2.162-3.356*j
         strip(g,x,y,.068,1.64,j===3?2.26:1.71,2)
         if(j<3){
            g.box(x,y-1.81,.297,1.978,.129,.617,white)
            for(let k=0;k<2;k++)g.box(x,y-1.12-k*.273,.538,1.881,.037,.038,0xad4b3d,'trim')
            if((j*4+i)%5)cooling(g,x,y-1.403,.212)
            if(i%2===0){
               g.box(x+1.682,y+.277,.229,1.384,1.205,.533,0xe99a53,'wall')
               for(let a=0;a<3;a++)for(let v=0;v<3;v++)g.box(x+1.466+a*.21,y+.048+v*.23,.502,.048,.068,.017,0x8d6831,'solid',0,false)
            }
         }
      }
   }
   for(let i=0;i<2;i++)for(let j=0;j<4;j++)strip(g,cx+5.091+i*3.544,h-2.163-3.356*j,.076,1.448,1.478,2)
   g.box(cx,2.125,.032,5.433,4.24,.25,0x594c40,'wall')
   strip(g,cx,1.696,.092,3.387,3.178,4,0x3c555e)
   g.box(cx,4.138,.928,5.62,.427,2.01,0x304364,'trim')
   g.sign('创格空间',cx,4.833,1.681,4.087,.812,{color:'#eee9df',h:154,spacing:.323,shadow:true})
   for(const s of [-1,1]){
      g.box(cx+s*2.744,2.072,.856,.109,4.134,1.974,0x303c51,'trim')
      g.block(cx+s*2.744,.856,.11,1.974,4.17,'column')
   }
   g.doors.push({...g.point(cx,1.816),kind:b.indoors,name:'创格空间',caption:'工艺楼 · 创格空间',angle:e.angle,yaw:-e.angle})
   for(let i=0;i<=18;i++)g.pole((i/18-.5)*(e.len-.28),h+.421,-.139,.026,.91,iron,'trim')
   g.box(0,h+.917,-.139,e.len,.062,.069,iron,'trim')
   g.light(cx,3.54,1.291,23,8)
 })
}


function workshop(g,b){
 const o=g.plan.offset.x
 const raised=section(b.ring,'x',o+15.08,o+33.555)
 mass(g,b.ring,0,b.eave,0xdadcd7,0xb2b1ac)
 mass(g,raised,b.eave,b.height,0xdadcd7,0xa09e98)
 obstacle(g,b.ring,b.eave)
 obstacle(g,raised,b.height,'building',b.eave)
 for(const e of perimeter(b.ring))g.at(e.x,e.z,e.angle,()=>{
    if(e.i===4){
       for(let j=0;j<6;j++){
         const x=-11.943+4.308*j
         if(j%3===2)g.box(x,1.345,.081,1.544,2.681,.149,0x97312a,'wall')
         else strip(g,x,1.914,.067,2.51,1.29,3)
       }
       g.box(-.083,2.921,.657,27.753,.641,1.41,0xc7cdcf,'wall')
       g.sign('校园文印服务部',-8.076,2.922,1.398,8.864,.618,{color:'#374e65',spacing:.282})
    }
    if(e.i===9){
       for(let j=0;j<6;j++)strip(g,-13.217+j*4.03,1.765,.091,2.71,1.696,3)
       g.box(11.594,2.734,.69,5.932,.246,1.53,0x749fc6,'trim')
    }
 })
 const face=perimeter(b.ring)[8]
 g.at(face.x,face.z,face.angle,()=>{
    for(const [x,w] of [[16.789,1.978],[20.556,3.034],[25.677,2.988],[30.364,3.03]])strip(g,x+o-face.x,4.993,.109,w,1.837,4,0x779293)
    strip(g,26.959+o-face.x,1.48,.052,2.548,2.821,2)
    g.sign('实训基地',19.234+o-face.x,2.236,.112,3.443,.547,{color:'#763834',spacing:.344})
 })
}
export function environmentBuilding(g,b,methods){
 switch(b.sourceKey){
    case 'w173183428':southBlock(g,b,methods);return true
    case 'w1267707499':northBlock(g,b);return true
    case 'w1267707508':makerBlock(g,b);return true
    case 'c49':workshop(g,b);return true
 }
}
