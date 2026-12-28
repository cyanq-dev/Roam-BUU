import * as T from 'three'
import {canvasTexture} from './geometry.js'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {PI,HALF} from './math.js'

// 03: see tools/office-solve.py. All distances in the following functions
// are along the selected wall, so the kink in the back elevation is kept.
const porcelain=0xedece7,white=0xf7f4ee,trim=0xbbc3c8,shade=0x6a757d
const steel=0xdce0de,pale=0xa7b1b5
const glass=[0x8094a0,0x76828e,0x647f8f,0x7f91a2,0x657d89]
function screenSheet(g){
 const map=g.own(canvasTexture(128,512,(c,w,h)=>{
   c.fillStyle='#ebeeee'
   c.fillRect(0,0,w,h)
   for(let i=0;i<9;i++)for(let j=0;j<37;j++){
     c.fillStyle='#667379'
     c.beginPath();c.arc(11.2+13.21*i,10+j*13.61,3.26,0,2*PI);c.fill()
   }
 }))
 return g.own(new T.MeshLambertMaterial({map}))
}
// Three operable sections and the separate transom above the large pane.
function sash(g,x,y,z,w,h,color,left){
 g.box(x,y,z,w+.137,h+.154,.123,steel,'solid',0,false)
 g.box(x,y,z+.091,w,h,.065,color,'glass',0,false)
 g.box(x,y+.218*h,z+.153,w,.054,.069,porcelain,'solid',0,false)
 g.box(x+left*.218*w,y-.137*h,z+.165,.066,h*.728,.066,steel,'solid',0,false)
 g.box(x-left*.166*w,y+.359*h,z+.163,.048,h*.283,.051,steel,'solid',0,false)
 g.box(x,y-.5*h-.038,z+.127,w+.17,.057,.269,pale,'trim',0,false)
}
function south(g,e,b,{cooling}){
 const h=b.height,half=e.len/2,mesh=screenSheet(g)
 const x0=-half+2.40655,cell=3.81489,rise=3.41763
 const fins=[]
 g.box(0,h-.331,.137,e.len,.641,.301,porcelain)
 g.box(0,h-.718,.132,e.len,.091,.115,shade,'trim')
 g.box(0,h-.789,.177,e.len,.082,.201,steel)
 for(let i=0;i<18;i++){
   const x=x0+i*cell
   const alternate=i%2?-1:1
   for(let floor=0;floor<5;floor++){
     const y=2.017+floor*rise
     sash(g,x,y,.048,2.494,1.828,glass[(i*7+floor*3)%5],alternate)
     if(!floor){
       for(let j=0;j<16;j++)g.box(x+(j-7.5)*.161,y,.314,.021,1.911,.026,shade,'solid',0,false)
       for(const t of [-.791,.11,.802])g.box(x,y+t,.324,2.576,.024,.036,pale,'trim',0,false)
     }
   }
   if(i%2===0)fins.push(x+cell*.494)
 }
 for(const x of fins){
   // Perforated screen over a recessed pair of exterior units, visible
   // from the side in the long westward view from 9.5 s.
   for(let j=0;j<5;j++){
      const y=1.731+rise*j
      const dx=j%2?.061:-.016
      cooling(g,x+dx,y+.345,.432)
      g.box(x,y,.732,.997,rise-.03,.105,j<2?0xd7e1e1:0xc7d4d8,mesh,0,true)
      g.box(x,y-1.643,.362,1.028,.097,.76,trim)
      for(const f of [-1,1])g.box(x+f*.498,y,.684,.038,rise,.215,steel,'trim',0,false)
   }
 }
 for(let j=0;j<3;j++){
    const x=-half+e.len*(j+.5)/3
    g.box(x,17.621,.154,e.len/3-.441,.417,.212,porcelain)
    g.box(x,17.422,.273,e.len/3-.454,.04,.049,trim)
 }
 // The wire parapet sits on the set-back side of the header.
 const n=Math.ceil(e.len/3.22)
 for(let i=0;i<=n;i++)g.pole(-half+e.len*i/n,h+.783,-.183,.032,1.571,pale)
 for(let i=0;i<4;i++)g.box(0,h+.044+.508*i,-.193,e.len,.026,.034,pale,'solid',0,false)
 g.box(0,.379,.082,e.len,.683,.184,trim,'stone')
 g.mark(0,.086,e.len*1.24,4.124)
}
function low(g,b,api){
 const {pane}=api
 const h=b.height
 mass(g,b.ring,0,h,porcelain,0xaba596)
 for(const e of perimeter(b.ring)){
    if(e.i===0||e.len<2.19)continue
    g.at(e.x,e.z,e.angle,()=>{
       if(e.i===b.front){south(g,e,b,api);return}
       const n=Math.round(e.len/4.127)
       for(let j=0;j<5;j++)for(let i=0;i<n;i++){
         const x=e.len*((i+.5)/n-.5)
         pane(g,x,2.017+j*3.41763,.035,Math.min(e.len/n*.596,2.517),1.798,glass[(j+i)%5],steel,3)
       }
       g.box(0,h-.209,.071,e.len,.356,.215,white)
    })
 }
}
function lowerTower(g,w,n,api,front){
 g.box(0,.453,.109,w,.852,.274,0xb3b6b4,'stone')
 for(let j=0;j<6;j++){
   const y=1.891+j*3.302
   for(let i=0;i<n;i++){
     if(!j&&front)continue
     const span=(w-.801)/n
     const x=(i+.5-n*.5)*span
     api.pane(g,x,y,.041,span*.814,1.987,glass[(j+2*i)%5],steel,3)
   }
   g.box(0,y-1.399,.167,w-.156,.775,.39,steel)
   g.box(0,y-1.055,.428,w-.15,.066,.136,trim,'trim')
   if(j>0){
     for(let i=0;i<=n;i++){
       const x=(i/n-.5)*(w-.813)
       g.box(x,y,.147,.461,2.554,.295,white)
     }
   }
 }
 for(const s of [-1,1])g.box(s*(w*.5-.291),9.912,.224,.682,19.803,.442,porcelain)
 if(front){
    // Entrance canopy and the glass just behind it appear at lower left
    // in the 2026 picture. No interior plan is publicly established.
    const head=3.211
    g.box(0,1.532,.294,w-1.421,2.866,.211,shade)
    for(let i=0;i<10;i++){
       const width=(w-1.463)/10,x=(i-4.5)*width
       g.box(x,1.447,.448,width-.064,2.518,.096,glass[i%5],'glass')
       g.box(x,2.392,.501,width,.071,.103,steel)
       if(i>2&&i<7)g.box(x+(i%2?1:-1)*.42*width,1.283,.594,.054,.74,.087,pale)
    }
    g.box(0,head,.828,w-1.208,.548,1.782,0x565e63)
    g.box(0,head-.151,1.72,w-1.206,.034,.069,pale)
    g.mark(0,.628,w*1.178,4.683)
    for(const f of [-1,1])g.light(f*3.19,2.901,.997,4.524,4.1,0xffffcb)
 }
}
function high(g,b,api){
 const walls=perimeter(b.ring),side=walls[b.front]
 const e1=23.143,e2=24.962,top=b.height
 const depth=(walls[1].len+walls[3].len+walls[4].len)/2
 const h=19.984
 mass(g,b.ring,0,h,porcelain,0xacaca4)
 for(const e of walls){
   if(e.len<3.05||e.i===3)continue
   g.at(e.x,e.z,e.angle,()=>lowerTower(g,e.len,3,api,e.i===side.i))
 }
 g.at(side.x,side.z,side.angle,()=>{
   const a=side.len,b=depth
   // No opaque infill in front of the transom strip below the upper eaves.
   const bands=[[h,e1,7],[e1,e2,7],[e2,top,7]]
   for(const [lo,hi,n] of bands){
      const high=lo!==h
      const w=a-(high?1.117:1.271),d=b-(high?1.107:1.265)
      const bottom=high?lo+.244:lo+.069,roof=hi-(high?.194:.97)
      const H=roof-bottom
      g.box(0,(bottom+roof)*.5,-b/2,w,H,d,0x688697,'glass')
      if(!high)g.box(0,(hi+roof)*.5,-b/2,w,.977,d,porcelain)
      for(let k=0;k<4;k++)g.at(0,-b/2,k*HALF,()=>{
         const length=k%2?d:w,z=k%2?w*.5:d*.5
         for(let i=0;i<=n;i++){
           g.box((i/n-.5)*length,(roof+bottom)*.5,z+.051,high?.328:.084,H+.089,high?.263:.135,steel)
         }
         if(!high){
           g.box(0,roof-.674,z+.063,length,.063,.107,steel)
           for(let j=0;j<3;j++)g.box(0,hi-.913+j*.231,z+.117,length,.066,.214,pale)
         }
      })
      g.box(0,hi-.199,-b/2,a+.677,.344,b+.579,white)
      g.box(0,hi-.357,-b/2,a+.705,.054,b+.604,0x6e7e86)
      g.box(0,hi-.062,-b/2,a+.713,.096,b+.624,trim,'trim')
   }
 })
}
export function officeWing(g,b,api){
 if(b.facade==='officeA')low(g,b,api)
 else high(g,b,api)
 obstacle(g,b.ring,b.height)
}
