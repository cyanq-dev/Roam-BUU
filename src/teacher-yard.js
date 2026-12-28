import * as T from 'three'
import {PI,HALF} from './math.js'
import {shrub} from './shrub.js'

const cream=0xf0e7ce,white=0xf5f3ea,red=0xb02020,wood=0x855634,iron=0x342c2b
// Assembly photographs show simple backless planks, supported by a pair
// of triangular steel brackets. The usable face always looks into the yard.
function seat(g,x,z,a){
 g.at(x,z,a,()=>{
    for(let j=-2;j<=2;j++)g.box(0,.478,j*.087,1.744,.053,.079,j%2?wood:0x9f6736,'wall')
    for(const k of [-.67,.67]){
       g.box(k,.442,0,.058,.038,.438,iron)
       g.box(k,.203,0,.069,.389,.074,iron)
       for(const s of [-1,1])g.beam(k,.233,0,k,.43,s*.197,.022,iron)
    }
    g.beam(-.665,.228,0,.665,.228,0,.026,iron)
    g.mark(0,0,2.45,.856)
    g.block(0,0,1.766,.462,.506,'bench')
    g.seats.push({...g.point(0,0),y:.514,angle:g.origin.angle,kind:'球场边长凳'})
 })
}
function teacherSign(g){
 const disc=g.own(new T.CircleGeometry(1,54))
 g.box(0,.134,-.199,4.349,.231,.383,red)
 g.box(.12,.483,-.186,3.974,.653,.366,red)
 g.box(.55,1.028,-.185,2.92,.913,.39,0x971e19)
 for(let i=0;i<3;i++)g.box(.904+.37*i,1.691+i*.079,-.214,.357,.384+i*.146,.259,i===1?0xea6a12:red)
 g.beam(1.21,1.285,-.006,1.461,1.958,-.006,.085,0xfabe40)
 // A circular school medallion, represented with an original letter mark.
 for(let k=0;k<37;k++){
    const a=.524+4.18*k/36
    g.box(-1.051+Math.cos(a)*.841,.939+Math.sin(a)*.841,-.134,.123,.107,.426,0x8f130e,'wall',0,false)
 }
 g.box(.377,.216,.055,2.921,.167,.338,white)
 for(let k=0;k<=19;k++){
    const a=PI-.337+(HALF+.337)*k/19
    g.box(-1.051+Math.cos(a)*.933,1.042+Math.sin(a)*.933,.075,.18,.152,.34,white,'solid',0,false)
 }
 for(const [j,[r,col]] of [[.859,0x832026],[.705,white],[.631,0xb31c22],[.54,0xd78419],[.483,white],[.33,0x344872],[.295,white]].entries()){
    g.shape(disc,-1.051,.953,.105+j*.017,r,r,1,col,'solid',0,false)
 }
 g.sign('联大',-1.05,.957,.226,.505,.302,{font:'kai',color:'#172e70'})
 g.sign('建设有温度的大学',.812,1.211,.089,2.294,.322,{shadow:true})
 g.sign('做有温度的好老师',.814,.832,.089,2.293,.321,{shadow:true})
 g.sign('师范',1.26,.443,.072,.898,.333,{color:'#ffc141',shadow:true,spacing:.207})
 g.block(0,0,4.361,.699,2.014,'monument')
 g.mark(0,0,5.98,1.98)
}
export function teacherYard(g,rock){
 const {x,z,angle}=g.plan.teacherYard
 g.at(x,z,angle,()=>{
   const X=25.15,len=93.81
   g.tile(X,36.869,len,2.463,0x5687ab,'rubber',.049)
   g.tile(X,36.869,len,.049,0xf2ede4,'solid',.054)
   for(const u of [9.23,15.28]){
      g.tile(u,36.869,.061,2.463,0xf4f0e1,'solid',.056)
   }
   for(const z of [25.898,29.694,33.405])seat(g,21.587,z,-HALF)
   for(const x of [-10.98,-6.177,-.865])seat(g,x,43.663,PI)
   seat(g,18.038,41.343,PI)
   g.at(29.364,35.457,0,()=>teacherSign(g))
   g.at(36.546,31.282,-.112,()=>{
      rock(g,2.46,2.277,1.624,0xc09374,.018,.186,.106)
      g.block(0,0,2.215,1.481,2.092,'stone')
      g.mark(0,0,4.912,2.785)
   })
   g.box(29.364,.098,34.234,3.207,.156,1.586,0xada8a3,'stone')
   for(const [x,z,w,d,h] of [[23.455,32.21,3.054,1.262,.704],[22.694,29.59,1.534,4.513,.711],[26.169,31.6,3.29,1.45,.992],[38.91,27.53,5.18,2.34,1.201]]){
     g.box(x,h*.484,z,w,h,d,0x506d1c,'wall')
     const n=Math.ceil(w*d*1.64)
     for(let i=0;i<n;i++){
        const u=x+w*((i+.5)/n-.5),t=z+d*((i*.618)%1-.5)
        shrub(g,u,h-.195,t,.412,.311,.359,i%2?0x839432:0x768d37)
     }
     g.block(x,z,w,d,h,'hedge')
   }
   for(const [x,z,w] of [[24.639,34.781,4.8],[38.22,34.325,13.1],[25.933,26.421,5.13],[32.34,29.189,7.51],[39.566,22.34,10.432]]){
     const ground=z>34
     for(let j=0;j<Math.ceil(w*2);j++){
        const h=ground?.23:.72+.47*Math.sin(j*.752)
        shrub(g,x-w*.5+j*.51,h*.65,z+Math.cos(j*1.54)*.463,.676,h,.861,ground?0xc8d45b:j%2?0x81962d:0x698931,.95*j)
     }
   }
   for(const [x,z] of [[21.951,34.162],[21.985,24.833]]){
      g.pole(x,.095,z,.205,.141,0xbbbab6,'trim')
      g.pole(x,.245,z,.061,.314,0xaeaead,'trim')
   }
   for(let i=0;i<6;i++){
      const x=19.853+(i%3)*.381,z=8.19+Math.floor(i/3)*.51
      g.box(x,.496,z,.341,.949,.43,0xc3b7a3,'stone')
      g.box(x,.955,z,.343,.058,.438,0x77736c,'stone')
   }
 })
}

