import * as T from 'three'
import {PI,local,dist} from './math.js'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {hatching} from './beiyuan-gate.js'
import {foldingGate} from './robot-yard.js'

// North quadrangle. Registered view and controls in tools/north-square-solve.py.
// A local horizontal coordinate of zero is the southeast corner of the high
// bay. Negative values traverse its south elevation towards the hospital.
const chalk=0xebeae6,porcelain=0xf0efeb,slate=0x788487,metal=0xa2abae
const steel=0xd5d7d3,seam=0xc7c6c3,glass=0x738997,lead=0x46515b
const baseHeight=12.452,wingHeight=16.391
const dark=0x343d46,cream=0xd3d1c8

function grille(g,x,y,z,w,h,count){
  g.box(x,y,z,w,h,.07,dark,'solid',0,false)
  for(let i=0;i<=count;i++)g.box(x+(i/count-.5)*w,y,z+.049,.026,h,.041,steel,'solid',0,false)
  g.box(x,y-.12*h,z+.059,w,.031,.042,metal,'solid',0,false)
}
function arches(g){
 const s=new T.Shape()
 s.moveTo(-.5,0)
 s.lineTo(.5,0)
 s.lineTo(.5,1.265)
 s.quadraticCurveTo(0,1.985,-.5,1.265)
 s.closePath()
 const shape=g.own(new T.ShapeGeometry(s,14))
 return (x,w)=>{
    g.shape(shape,x,14.164,.031,w,1,1,lead,'solid',0,false)
    const n=Math.round(w/.144)
    for(let j=0;j<=n;j++){
       const a=j/n-.5,h=1.265+.36*(1-4*a*a)
       g.box(x+a*w,14.164+h/2,.058,.033,h,.039,steel,'solid',0,false)
    }
    for(const y of [14.556,15.194])g.box(x,y,.086,w,.052,.063,cream,'solid',0,false)
    g.box(x,14.106,.058,w+.08,.085,.167,seam)
    for(const k of [-1,1])g.box(x+k*w*.5,14.813,.047,.061,1.307,.126,seam)
    for(let k=0;k<12;k++){
      const a=k/12-.5,b=a+1/12
      g.beam(x+a*w,15.799-1.44*a*a,.071,x+b*w,15.799-1.44*b*b,.071,.045,cream,'trim',false,false)
    }
 }
}
function concourse(g,arch,{pane,cooling}){
 const back=-3.626
 // The upper openings are round-headed screens and a separate row of five
 // small square windows. Their spacing is different from the windows below.
 for(let i=0;i<5;i++){
   const x=-16.409+i*3.456
   arch(x,2.858)
   pane(g,x,17.569,.032,1.069,1.037,0x788d97,0xe0dfdc,2)
 }
 arch(-19.287,1.713)
 for(const y of [13.341,16.181,19.492])g.box(-10.097,y,.006,20.025,.044,.025,seam,'solid',0,false)
 for(const x of [-18.17,-14.815,-11.351,-7.893,-4.437,-.93]){
    g.box(x,16.305,.016,.044,7.576,.033,seam,'solid',0,false)
 }
 for(const x of [-18.349,-14.34,-7.827,-4.451])g.box(x,12.362,back*.5,.217,.19,-back,steel)
 for(let j=0;j<3;j++){
    const y=4.968+j*3.221
    pane(g,-11.249,y,back+.049,6.435,1.799,0x778790,metal,10)
    for(const x of [-15.69,-6.829]){
        pane(g,x,y,back+.06,1.063,1.795,glass,metal,2)
        cooling(g,x-.073,y-1.221,back+.345)
    }
    for(const x of [-14.23,-8.545])cooling(g,x,y-1.245,back+.351)
    if(j===0)for(let j=0;j<17;j++)g.box(-14.31+j*.38,4.649,back+.252,.027,1.097,.028,steel,'solid',0,false)
 }
 g.box(-11.27,1.455,back+.079,6.418,2.897,.171,lead)
 for(let i=0;i<6;i++){
   const x=-13.919+i*1.061
   g.box(x,1.491,back+.173,1.055,2.784,.085,steel)
   g.box(x,1.403,back+.227,.976,2.318,.049,0x637981,'glass')
   g.box(x,2.75,back+.226,.97,.249,.043,0x718994,'glass')
   g.box(x,.958,back+.266,.98,.066,.061,cream)
   g.box(x+(i%2?-.35:.35),1.217,back+.303,.056,.494,.047,metal)
 }
 g.box(-11.252,3.142,back+1.046,7.775,.123,2.154,0x9dbbbc,'glass')
 for(let j=-3;j<=3;j++)g.box(-11.252+j*1.274,3.172,back+1.071,.078,.127,2.139,metal)
 g.box(-11.252,3.14,back+2.126,7.805,.186,.088,slate,'trim')
 g.sign('学生公寓',-11.43,3.669,back+.159,3.682,.627,{color:'gold',shadow:true,font:'kai',spacing:.312,padding:0})
 g.mark(-11.248,back+1.29,9.12,4.516)
 for(const s of [-1,1])g.light(-11.252+s*2.74,2.99,back+1.226,3.91,4.127,0xffdfaf)
}
function regular(g,w,count,z,{pane,cooling},high=5,side=false,ac=true){
 const cell=(w-.544)/count
 if(cell<1.329)return
 for(let j=0;j<high;j++){
    const y=1.675+3.137*j
    if(!side)g.box(0,y-1.373,z+.016,w,.037,.053,seam,'solid',0,false)
    for(let i=0;i<count;i++){
       const x=(i+.5-count*.5)*cell,ww=Math.min(cell*.669,2.254)
       pane(g,x,y,z+.042,ww,1.715,glass,0xbec5c6,ww>1.93?3:2)
       if(!j&&ac)grille(g,x,y,z+.196,ww,1.729,Math.round(ww/.14))
       if(ac&&j>0&&i%3!==0)cooling(g,x+(i%2?.207:-.101),y-1.173,z+.361)
    }
 }
}
export function studentCourt(g,b,methods){
 const r=b.ring,{left,right}=b.side13
 const angle=Math.atan2(left.z-right.z,right.x-left.x)
 const a={...right,angle},at=(x,z)=>local(a,x,z),wide=dist(left,right)
 const recess=[at(-3.905,0),at(-3.905,-3.626),at(-17.975,-3.626),at(-19.463,-.853),at(-wide,-.831)]
 const floor=[...r.slice(0,9),...recess,...r.slice(9)]
 mass(g,floor,0,baseHeight,chalk)
 obstacle(g,floor,baseHeight)
 const top=[r[1],r[2],r[3],r[7],r[8],at(-wide+1.115,0),at(-wide,-1.153)]
 const east=r.slice(3,8)
 mass(g,east,baseHeight,wingHeight,chalk,0xb68d7c)
 obstacle(g,east,wingHeight,'building',baseHeight)
 const west=[r[0],r[1],...r.slice(9)]
 mass(g,west,baseHeight,wingHeight,chalk,0xa98476)
 obstacle(g,west,wingHeight,'building',baseHeight)
 mass(g,top,baseHeight,b.height,porcelain,0x85867e,'wall',true,true)
 obstacle(g,top,b.height,'building',baseHeight)
 const arch=arches(g)
 g.at(right.x,right.z,angle,()=>concourse(g,arch,methods))
 const ret=perimeter(recess).slice(2,4)
 for(const e of ret)g.at(e.x,e.z,e.angle,()=>{
   for(let j=0;j<4;j++){
     const y=1.747+3.221*j
     methods.pane(g,0,y,.053,e.len-.196,1.776,glass,metal,Math.ceil(e.len/.808))
     if(j>0&&e.i===2)methods.cooling(g,.253,y-1.214,.367)
   }
 })
 const walls=perimeter(r)
 for(const e of walls){
    if(e.len<3.1||e.i===8||e.i===6||e.i===7)continue
    g.at(e.x,e.z,e.angle,()=>{
      const n=Math.max(1,Math.round(e.len/3.324))
      regular(g,e.len,n,0,methods,5,false,e.i===9)
      if(e.i!==9)return
      for(const y of [16.444,17.296])g.box(0,y,-.078,e.len,.074,.082,metal)
      for(let i=0;i<=n;i++)g.pole((i/n-.5)*e.len,16.857,-.078,.044,.896,metal)
    })
 }
 // The south-east diagonal continues past the parapet break. Stop the
 // high section at the change of roof observed on the oblique view.
 for(let i of [6,7]){
    const e=walls[i]
    g.at(e.x,e.z,e.angle,()=>{
       const n=Math.max(1,Math.round(e.len/3.209))
       const rows=i===7?6:5
       regular(g,e.len,n,0,methods,rows,true,true)
       if(i===6){
          for(const y of [16.444,17.224])g.box(0,y,-.078,e.len,.057,.064,metal)
          for(let j=0;j<=n;j++)g.pole((j/n-.5)*e.len,16.786,-.078,.042,.87,metal)
       }
       for(let j=1;j<rows;j++)for(let h=-.46;h<=.46;h+=.23)
          g.box(0,j*3.137+h,.01,e.len,.045,.071,steel,'solid',0,false)
    })
 }
}

// Only this return of the hospital is readable in the entrance view.
// The metal landing overlaps a lower flight. Keep a clear through lane.
export function clinicReturn(g,w,h,pane){
 const base=-w*.5,run=2.873,step=.182
 const y=step*16,door=base+1.368
 for(let j=0;j<3;j++){
   for(let i=0;i<5;i++){
     if(i===0||j===1&&i===1)continue
     const x=base+w*(i+.5)/5
     pane(g,x,h*(j+.558)/3,.041,1.824,1.613,glass,metal,3)
   }
 }
 g.sign('校医院',door+.27,h-1.474,.117,2.989,.903,{color:'#bf3a2c',spacing:.087,font:'kai',shadow:true,h:183})
 g.box(door,y+1.198,.035,2.198,2.421,.144,metal)
 for(const side of [-1,1]){
    g.box(door+side*.47,y+1.179,.132,.894,2.172,.082,glass,'glass')
    g.box(door+side*.122,y+1.109,.207,.035,.526,.057,steel)
 }
 g.box(door,y-.103,.981,2.597,.206,1.977,slate)
 g.box(door,y-.015,.988,2.671,.088,1.987,metal)
 for(let j=0;j<17;j++){
   const x=door+1.29+run*(j+.5)/17
   g.box(x,y-(j+1)*step*.94,1.159,run/17,.144,1.455,metal)
 }
 for(const z of [.496,1.871]){
   g.beam(door+1.234,y-.125,z,door+1.29+run,.108,z,.118,slate)
   for(const k of [0,.5,1])g.pole(door+1.29+run*k,(1-k)*y+.48,z,.041,.98,steel)
   for(const t of [.37,.643,.95]){
     g.beam(door+1.29,y+t,z,door+1.29+run,t,z,.036,steel)
     if(z>1)g.beam(door-1.292,y+t,z,door+1.29,y+t,z,.036,steel)
   }
 }
 const cap=y+2.637
 g.slopeBox(door,cap-.13,1.073,3.053,.091,2.215,-.405,0x69c9d0,'glass')
 for(const off of [-1.443,-.482,.482,1.443]){
    g.beam(door+off,cap+.081,0,door+off,cap-.338,2.136,.047,steel)
    if(Math.abs(off)>1)g.pole(door+off,(cap+y-.311)/2,1.879,.042,cap-y-.287,steel)
 }
 for(let j=0;j<4;j++)g.beam(door-1.518,cap-.122*j,j*.667,door+1.518,cap-.122*j,j*.667,.033,metal)
 g.block(door,.924,2.662,1.931,y+.145,'solid')
 g.block(door+1.29+run*.5,.984,run,1.862,y+.025,'solid')
 g.mark(door+1.15,.81,6.955,3.3)
}

// The stone tablet, zebra crossing, sliding lattice and the five reader heads
// are separate objects. The temporary 2023 banner is omitted.
export function northEntrance(g,a){
 const z=-.944,left=6.414,right=17.16,wide=right-left,cx=(left+right)*.5
 const h=3.347
 g.tile(1.732,-.41,18.43,9.16,0xb7b6b0,'road',.047)
 hatching(g,1.26,8.57,18.98,9.33,2.185,.055)
 for(let j=0;j<18;j++)g.tile(-4.05+.857*j,2.232,.452,2.966,0xefeae0,'solid',.059)
 for(const off of [1.25,3.772])g.tile(2.216,off,17.205,.076,0xe6b051,'solid',.062)
 g.box(cx,h*.5,z-.226,wide,h,.463,0xa23d2d,'stone')
 g.box(right-.179,h*.5,z+.293,.358,h,1.059,0xa43c2d,'stone')
 for(let j=0;j<6;j++){
    for(let i=0;i<18;i++){
      const tile=.997*wide/18
      g.box(left+wide*(i+.5)/18,h*(j+.5)/6,z+.01,tile-.008,h/6-.012,.046,
       [0xae4935,0xb14a34,0xaa4330,0xab4333,0xaf4636,0xb34c37,0xa94430][(i*7+j*11+i*j*3+i)%7],'stone',0,false)
    }
 }
 g.box(cx,h+.019,z-.199,wide+.079,.054,.581,0x754a42,'trim')
 g.sign('北京联合大学',10.869,2.211,z+.093,5.294,.877,{font:'pen',color:'gold',spacing:.131,padding:0,weight:400,shadow:true,h:265})
 // Small notice board is visible. No transcript or simulated personal data.
 g.box(left+.664,.811,z+.081,.927,1.18,.073,0x2178a9)
 g.box(left+.669,.791,z+.127,.837,1.009,.032,porcelain)
 for(let i=0;i<2;i++)for(let j=0;j<3;j++){
   g.box(left+.474+i*.379,.472+j*.314,z+.145,.302,.259,.013,steel)
   g.box(left+.476+i*.379,.562+j*.314,z+.157,.305,.062,.011,0x7b9bad)
 }
 g.mark(cx,z,wide*1.381,2.67)
 g.block(cx,z-.18,wide,.498,h,'gate')
 g.block(right-.18,z+.386,.36,1.204,h,'gate')
 foldingGate(g,{...g.point(-2.664,-1.921),angle:a.angle+PI},0,3.419,13.72)
 for(let i=0;i<5;i++){
   const x=2.071+i*.867
   g.box(x,.551,-1.931,.153,1.043,1.195,metal,'trim')
   g.box(x,1.071,-1.934,.181,.094,1.214,steel)
   for(const k of [-1,1]){
     g.pole(x,.547,-1.934+k*.591,.082,1.063,steel)
     g.pole(x,1.182,-1.934+k*.406,.034,.198,lead)
     g.box(x,1.324,-1.932+k*.408,.206,.287,.122,dark)
     g.box(x,1.329,-1.932+k*.481,.121,.192,.027,0x658eb2,'light')
   }
   g.box(x,1.16,-1.474,.092,.025,.161,0x56e3b5,'light')
   g.block(x,-1.935,.142,1.283,1.362,'gate')
 }
 for(const x of [-2.606,1.278]){
   g.box(x,1.531,-2.404,.081,3,.068,metal)
   for(let j=0;j<6;j++)g.box(x,.245+j*.481,-2.354,.08,.197,.035,0xc53b26)
 }
 g.mark(3.42,-1.931,7.629,2.449)
 g.light(10.671,3.007,z+.948,9.933,4.056,0xffd1a1)
}

