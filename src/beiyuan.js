import {northOutbuilding} from './by-murals.js'
import {foodBlock} from './beiyuan-food.js'
import {northShed,northDorm} from './beiyuan-north.js'
import {southLaneBlock} from './beiyuan-yard.js'
import {grandstand} from './beiyuan-stand.js'
import {HALF,PI,local} from './math.js'
import {mass,obstacle} from './surface.js'
import {perimeter,clockwise,relative} from './outlines.js'
import {shrub} from './shrub.js'
import {hatching} from './beiyuan-gate.js'

const china=0xe0d6cd,stile=0xebe9df,blue=0x7d9198,panel=0x90989c
const steel=0x949999,shadow=0x6a6660,bronze=0x6f573b,ink=0x343a3a
const mainWidth=11.962,fl=3.28582,eave=17.885
// The six upper bays are continuous ranks of shallow outward-opening
// lights. The side offices have a recessed transom and a different rhythm.
function casement(g,x,y,z,w,h,cols=2,ribbon=false,frame=stile){
 const depth=ribbon?.12:.057
 g.box(x,y,z,w+.118,h+.116,.032,shadow,'solid',0,false)
 g.box(x,y,z+.027,w+.057,h+.062,.029,frame,'solid',0,false)
 g.box(x,y,z+.051,w,h,.023,blue,'clearGlass',0,false)
 g.box(x,y+h*.485,z+.084,w+.058,.037,.102,0x7b746e,'solid',0,false)
 g.box(x,y+h*.18,z+depth,w,.054,.06,frame,'solid',0,false)
 g.box(x,y-h*.514,z+depth,w+.084,.059,.143,frame,'solid',0,false)
 for(let j=0;j<=cols;j++){
    const a=x+w*(j/cols-.5)
    g.box(a,y-h*.158,z+depth,j%3?.052:.082,h*.681,.066,frame,'solid',0,false)
    if(!j||j===cols||ribbon&&j%1.5===0)g.box(a,y+h*.349,z+.074,.043,h*.28,.049,frame,'solid',0,false)
 }
 if(ribbon)for(let j=0;j<6;j++)g.box(x+w*((j+.5)/6-.5),y+h*.343,z+.091,.043,h*.28,.037,frame,'solid',0,false)
}
function drip(g,x,h){
 g.pole(x,(h-1.586)*.5+.12,.169,.079,h-1.586,0xd9d7ce,'solid')
 g.beam(x,h-1.481,.169,x,h-1.024,.641,.079,0xd4d4cc)
 for(let i=0;i<5;i++)g.pole(x,1.86+fl*i,.167,.091,.043,0xb9b3a9)
}

function centreEntry(g,b){
 const w=mainWidth
 g.box(0,1.774,.093,w-.243,2.751,.183,bronze,'trim')
 g.box(0,1.743,.195,w-.406,2.635,.049,0x526463,'clearGlass',0,false)
 g.box(0,2.347,.275,w-.193,.082,.095,bronze,'trim')
 g.box(0,2.764,.303,5.064,.796,.126,0x452624)
 for(const u of [-5.401,-3.981,-2.508,-1.31,-.048,1.292,2.508,3.921,5.391]){
    const door=Math.abs(u)<2.5
    g.box(u,door?1.396:1.783,.253,.074,door?1.93:2.727,.089,door?0x997951:bronze,'trim')
    if(door)for(const s of [-1,1])g.box(u+s*.148,1.344,.348,.039,.564,.049,0xb8ad90,'trim')
 }
 for(const s of [-1,1]){
    g.box(s*5.637,1.795,.203,.396,2.737,.143,0x978262,'trim')
    g.box(s*4.059,1.048,.258,3.06,.053,.078,bronze)
    g.light(s*3.91,2.845,.692,13,5.5,0xffdeb2)
 }
 for(const [j,ch] of [...'学以致用'].entries()){
    const u=(j-1.5)*1.871
    g.sign(ch,u+.041,4.005,1.003,.802,.785,{font:'kai',color:'#46361f',padding:.015})
    g.sign(ch,u,4.044,1.028,.798,.785,{font:'kai',color:'#c0a269',shadow:true,padding:.015})
 }
 g.box(0,.214,.672,11.962,.428,1.061,0xb1a493,'stone')
 for(let i=0;i<3;i++){
    const h=.059+.1225*(3-i)
    g.box(0,h*.5,1.316+i*.335,w,h,.38,0xccc5ba,'stone')
    g.box(0,h-.067,1.51+i*.335,w,.052,.029,0x71685f)
 }
 g.slopeBox(-.188,.231,1.868,1.235,.052,1.543,-.398,0x87584a)
 g.mark(0,1.71,13.347,2.25)
 hatching(g,0,4.233,11.746,4.1,1.568)
 g.doors.push({...g.point(0,1.711),name:b.name,yaw:-g.origin.angle,angle:g.origin.angle,kind:'class',caption:'综合楼 · 南侧入口'})
}
function front(g,b,cooling){
 const w=mainWidth
 for(const k of [-1,1]){
    const span=k<0?35.158:43.691,x0=k*(w/2+span/2),dw=k<0?3.49937:2.80228
    const n=k<0?10:15
    g.box(x0,eave-.549,.258,span,1.105,.865,panel,'trim')
    g.box(x0,eave-1.12,.224,span,.107,.833,shadow)
    for(let j=1;j<span/.992;j++)g.box(x0-span/2+j*.992,eave-.548,.701,.019,1.095,.022,0x707777,'solid',0,false)
    for(let i=0;i<n;i++){
       const u=k*(w*.5+(k<0?1.73144:1.57398)+dw*i)
       const sx=k<0?(i%2?1:-1): -1
       if(i%2&&i<n-1)drip(g,u+k*dw*.5,eave)
       for(let j=0;j<5;j++){
          const y=2.33128+fl*j
          casement(g,u,y,.007,k<0?1.617:1.491,1.622)
          if(j===0&&k===-1&&i%2===0)continue
          const ax=u+sx*(k===-1?1.253:1.116),ay=y-.141
          cooling(g,ax,ay,.319)
          if((k===1&&i===0&&j===2)||(k===1&&j===0&&i>=4&&i%2===1)){
             cooling(g,ax+.135,ay-.646,.341)
          }
          g.box(ax+.268,ay+.331,.098,.031,.295,.032,ink,'solid',0,false)
       }
    }
    for(let i=0;i<2;i++){
       const u=k*(k<0?15.67+i*15.939:19.255+i*13.891)
       g.pole(u,1.78,1.409,.051,3.338,steel)
       for(const a of [-1,1])g.box(u+a*.374,2.233,1.423,.579,1.686,.064,0x8e3138)
    }
    // Two beds run along the south wing walls. The photo places their
    // ends and kerbs. Their individual stems are illustrative.
    const edge=x0-k*.07
    g.tile(edge,1.305,span-.285,2.484,0x665b3b,'solid',.099)
    g.box(edge,.115,2.57,span-.265,.146,.131,0x898578,'stone')
    g.box(k*6.19,.11,1.669,.118,.159,1.792,0x9f9d98,'stone')
    g.block(edge,1.378,span-.409,2.142,.819,'hedge')
    const cnt=Math.round(span/1.31)
    for(let j=0;j<cnt;j++){
       const a=edge+(j-(cnt-1)*.5)*(span-1.961)/(cnt-1)
       shrub(g,a,.496,2.048,.94,.448,.615,j%2?0x708842:0x7f8f42)
       if(j%2===0)shrub(g,a,.668,1.194,.987,.692,.918,0x788e44)
       g.mark(a,2.067,2.791,1.75)
    }
 }
 // The glazed band itself sits 12 cm behind the face of the tiled spandrels.
 for(let j=1;j<6;j++){
    const y=2.294+fl*j
    casement(g,0,y,.862,11.646,1.577,18,true)
    if(j===1||j===5)continue
    for(const side of [-1,1])for(let m=0;m<2;m++){
       cooling(g,side*(2.29+m*1.072),y-.992,1.204)
    }
 }
 for(const side of [-1,1])g.box(side*5.945,11.83,.935,.095,17.244,.302,stile,'ceramic')
 g.box(0,20.493,.987,w+.098,1.47,.223,panel,'trim')
 for(let i=-5;i<=5;i++)g.box(i*1.124,20.493,1.108,.021,1.476,.029,0x717578,'solid',0,false)
 g.pole(0,22.179,-1.422,.034,2.047,ink)
 g.pole(5.961,2.397,2.052,.041,4.719,stile)
 g.pole(5.961,.182,2.052,.115,.348,stile)
 g.beam(5.961,4.721,2.052,5.961,5.158,1.712,.038,stile)
 g.beam(5.961,5.158,1.712,5.961,5.386,1.042,.036,stile)
 centreEntry(g,b)
}
function rear(g,cooling){
 const h=2.287,step=3.316
 // From the track, local right is west. The narrow stair light is
 // followed by eleven openings. The recessed east wing has twelve.
 for(let j=0;j<5;j++){
    const y=h+j*step
    for(let i=0;i<12;i++){
       const x=-8.936-2.858*i
       casement(g,x,y,.017,1.547,1.662)
       cooling(g,x-.663,y-.895,.296)
    }
    for(let i=0;i<11;i++){
       const x=8.1245+3.482*(i-2)
       casement(g,x,y,.017,1.559,1.666)
       if(i<9&&(i%2||i===2||i===4||i===6)){
          cooling(g,x+((i%2)?1.248:-1.27),y-.199,.284)
       }
    }
    casement(g,-4.428,y,.011,.612,1.573,2)
 }
 for(const u of [1.161,4.643,-4.428])casement(g,u,18.844,.018,u<0?.63:1.503,1.573,2)
 for(let i=0;i<=4;i++)drip(g,6.613+6.95*i,eave)
 for(let i=0;i<=5;i++)drip(g,-10.314-5.719*i,eave)
 g.box(-23.746,eave-.551,.003,35.039,1.128,.313,panel,'trim')
 g.box(22.284,eave-.552,.019,31.918,1.118,.332,panel,'trim')
 g.box(0,20.503,.074,12.621,1.453,.258,panel,'trim')
 for(let i=0;i<5;i++)casement(g,-42.727,h+i*step,1.799,1.376,1.626)
 g.box(-46.965,eave-.559,1.734,12.071,1.134,.319,panel,'trim')
 g.box(3.701,22.051,-1.656,3.427,1.681,3.074,0x8e969c,'wall')
 g.box(3.701,22.941,-1.664,3.595,.164,3.291,0x526168)
 g.pole(3.657,24.218,-1.726,.037,2.606,ink)
 g.box(2.78,4.54,.231,.164,9.017,.151,0xbcb09b)
 g.box(3.047,11.34,.23,.159,17.703,.178,0x998976)
}
function ironStair(g){
 const a=-4.4857,b=4.4857,rise=1.652,depth=5.371,w=1.274
 for(const x of [a,a+1.812,b-1.812,b]){
    for(const z of [.284,2.931]){
      g.box(x,8.104,z,.198,16.21,.218,0x676965,'trim')
      g.box(x,.31,z,.36,.54,.37,0x515857,'stone')
    }
 }
 for(let j=0;j<=4;j++){
   const h=.382+2*rise*j
   g.box(a+.905,h-.091,1.607,1.813,.168,2.822,0x5b666a)
   g.box(b-.905,h+rise-.091,1.607,1.813,.168,2.822,0x5b666a)
   if(j===4)break
   for(const s of [-1,1]){
     const u=(a+b)*.5,v=1.609+s*.662,k=s===-1?0:1
     for(let i=0;i<11;i++){
       const t=(i+.5)/11,x=u+s*(.5-t)*depth
       g.box(x,h+(k+t)*rise,v,depth/11+.019,.072,w,0x57595a,'trim')
       for(const q of [-1,1])g.pole(x,h+(k+t)*rise+.503,v+q*.618,.018,.995,0xacaeaa,'trim')
     }
     for(const q of [-1,1])for(const r of [-.086,.943]){
        g.beam(u+s*depth/2,h+k*rise+r,v+q*.628,u-s*depth/2,h+(k+1)*rise+r,v+q*.628,r<0?.088:.037,steel,'trim')
     }
   }
   for(const x of [a,b]){
      const base=h+(x===a?0:rise)
      g.beam(x,base+.985,.26,x,base+.985,2.946,.038,steel,'trim')
      for(let j=0;j<16;j++)g.pole(x,base+.525,.321+.172*j,.018,.963,silverGrey,'trim')
      g.beam(x,base+.099,.349,x,base+3.118,2.913,.056,shadow,'trim')
   }
 }
 g.block((a+b)/2,1.638,b-a,2.961,16.283,'staircase')
 for(let j=0;j<8;j++){
    const u=(j-3.5)*.391
    g.box((a+b)/2,16.49-u*u*.147,1.624+u,b-a+.232,.067,.403,0x3681a2,'trim')
 }
}
const silverGrey=0xc0bfb9
function general(g,b,{cooling}){
 const s=g.plan.byCentre,o=g.plan.offset
 const n={x:o.x-9.8488,z:o.z+79.351,angle:-PI+.0094}
 // Keep the band above the recessed door out of the ground-level mass.
 const low=clockwise(b.ring.filter(q=>relative(q,s).z<.42))
 mass(g,low,0,eave,china,0xb9b8b4,'ceramic')
 obstacle(g,low,eave)
 const high=clockwise([local(n,6.269,.004),local(n,-6.269,.004),local(s,5.981,.771),local(s,-5.981,.771)])
 mass(g,high,eave,b.height,china,0xa7acaf,'ceramic')
 obstacle(g,high,b.height,'building',eave)
 g.at(s.x,s.z,s.angle,()=>{
    g.box(0,12.106,.351,mainWidth,17.916,.945,china,'ceramic')
    for(const y of [4.011,7.25,10.498,13.815,17.08])g.box(0,y,.87,11.976,1.621,.165,china,'ceramic')
    g.block(0,.528,mainWidth,.969,b.height,'canopy',0,3.15)
    front(g,b,cooling)
 })
 g.at(n.x,n.z,n.angle,()=>rear(g,cooling))
 const end=perimeter(b.ring).filter(e=>Math.sin(e.angle)<-.99).sort((a,b)=>b.len-a.len)[0]
 g.at(end.x,end.z,end.angle,()=>{
   g.box(0,17.346,.025,end.len,1.113,.211,panel,'trim')
   g.at(.859,0,0,()=>ironStair(g))
 })
}

function row(g,b,{pane}){
 mass(g,b.ring,0,b.height,0xe4d5af,0x868b83)
 obstacle(g,b.ring,b.height)
 const coffee=b.facade==='byCafe'
 const e=perimeter(b.ring)[b.front]
 g.at(e.x,e.z,e.angle,()=>{
    g.box(0,.399,.013,e.len,.759,.069,0xa4997b,'stone')
    g.box(0,b.height-.136,.112,e.len,.27,.43,0xada292,'trim')
    if(coffee){
       for(let i=-4;i<=4;i++){
          if(i===0)continue
          pane(g,i*3.788,2.132,.126,2.322,1.983,0x728b93,stile,3)
       }
       g.box(0,1.427,.097,2.331,2.826,.212,bronze)
       pane(g,0,1.424,.221,2.163,2.532,0x5d7976,0x858076,2)
       g.doors.push({...g.point(0,1.477),kind:'cafe',name:b.name,angle:e.angle,yaw:-e.angle})
       g.mark(0,1.133,4.204,2.08)
    }else{
       // The counter faces the INSIDE of the shop. A pair of low steps
       // and a square canopy mark its campus entrance (view at 20 s).
       for(const a of [e.len*.5-2.417,e.len*.5-6.268,e.len*.5-14.267])
          pane(g,a,2.215,.076,2.148,1.759,0x8b9286,0xe4dfd0,2)
       const x=e.len*.5-7.193
       g.box(x,.453,.578,2.536,.873,1.006,0x704632)
       for(let i=-7;i<=7;i++)g.box(x+i*.162,.461,1.087,.146,.733,.042,0x754b2b)
       g.block(x,.538,2.56,1.138,2.137,'planter')
       for(let j=0;j<11;j++){
          const dx=1.092*Math.cos(j*2.4)
          g.beam(x+.872*dx,.858,.546,x+dx,1.809+.11*j,.497,.027,0x574939)
          shrub(g,x+dx,1.553+.114*j,.491,.456,.559,.481,0x406637)
       }
       const t=e.len*.5-10.352
       g.box(t,1.782,.083,2.038,2.796,.132,0x635950)
       pane(g,t,1.762,.164,1.888,2.667,0x607577,0xcfc8ba,2)
       for(let s of [-1,1])g.box(t+s*.121,1.433,.373,.046,.579,.047,steel)
       for(const u of [t,e.len*.5-15.311]){
          g.box(u,3.477,.853,2.89,.293,1.929,0xe9ddbf,'wall')
          for(const s of [-.782,.782])g.oval(u+s,3.313,1.106,.103,.02,.102,0xefeee7,'light')
       }
       for(let i=0;i<3;i++){
          const v=1.343-i*.296,h=.135*(i+1)
          g.box(t,h*.5+.032,v*.5,2.455,h,v,0xb6b9b7,'stone')
          g.box(t,h+.027,v-.043,2.479,.032,.107,0xdfdfd6)
       }
       g.doors.push({...g.point(t,.593),name:b.name,caption:'小卖部 · 茶饮窗口',floor:.466,angle:e.angle,yaw:-e.angle,kind:'market'})
     }
 })
 if(!coffee){
    const a=perimeter(b.ring)[2]
    g.at(a.x,a.z,a.angle,()=>{
       g.box(0,2.003,.058,a.len-.311,2.799,.175,0x364344)
       for(let j=0;j<11;j++){
          const u=(j-5)*1.488
          g.box(u,2.04,.152,1.424,2.592,.067,0x416665,'glass')
          g.box(u+.719,2.018,.202,.071,2.706,.081,0x294642)
       }
       g.box(.345,4.154,.28,a.len-.772,1.071,1.201,0x277554)
       g.sign('茶 饮',0,4.17,.898,1.628,.658,{spacing:.147})
    })
 }
}
export function beiyuanBuilding(g,b,methods){
 if(b.flat&&b.indoors==='byHall'){
    const e=perimeter(b.ring)[b.front]
    g.doors.push({...local(e,0,1.647),kind:'byHall',name:b.name,caption:'报告厅 · 室内体验',angle:e.angle,yaw:-e.angle})
 }else if(b.facade==='byDining'||b.facade==='byPanel')foodBlock(g,b)
 else if(['byEnd','byBlock','bath'].includes(b.facade))northOutbuilding(g,b)
 else if(b.facade==='northDorm')northDorm(g,b,methods)
 else if(b.facade==='northShed')northShed(g,b)
 else if(b.facade==='byWhite'||b.facade==='byLow')southLaneBlock(g,b,methods)
 else if(b.facade==='stand')grandstand(g)
 else if(b.facade==='beiyuan')general(g,b,methods)
 else if(b.facade==='byShop'||b.facade==='byCafe')row(g,b,methods)
 else return false
 return true
}
