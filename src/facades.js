import * as T from 'three'
import {cafe} from './features.js'
import {PI,HALF,clamp} from './math.js'

// Independent local elevations. The outward normal of a south-facing elevation is +Z.
// Fenestration is modeled in three dimensions, including handrails, reveals and sunshades.
const steel=0xb3b7ba, ink=0x24323f, white=0xf3f0e7, cream=0xe6d9b7, edge=0x838a8b
function plate(g,x,y,z,w,h,text,fill=0x17527b,type='#ffffff'){
 g.box(x,y,z,w,h,.13,fill)
 g.sign(text,x,y,z+.079,w*.91,h*.85,{color:type,spacing:.07})
}
function cooling(g,x,y,z){
 g.box(x,y,z,.82,.54,.56,0xdddacf,'solid',0,false)
 g.shape(g.ventGeo,x-.095,y,z+.29,.193,.191,1,0x70797b,'solid',0,false)
 for(const f of [-.3,.31])g.box(x+f,y-.344,z,.055,.079,.66,0x747a7c,'solid',0,false)
}
function rooftop(g,text,w,h,z,small=''){
 const unit=Math.min(3.56,w*.72/text.length)
 const width=unit*text.length
 const y=h+unit*.63+(small?.74:0)
 g.sign(text,0,y,z+.1,width,unit*1.035,{font:'kai',color:'#ae2828',h:192,padding:0,spacing:.16,shadow:true})
 if(small)g.sign(small,0,h+.64,z+.107,width-.6,.82,{font:'latin',color:'#922b26',spacing:.035})
 for(const level of [h+.2,y+unit*.18])g.box(0,level,z-.1,width,.071,.097,0x626365,'trim')
 for(let i=0;i<text.length;i++){
   const x=(i+.5-text.length/2)*unit
   g.box(x,(y+h)*.5+.47,z-.19,.088,y-h+1.06,.12,0x67696d)
   g.beam(x,y+.96,z-.28,x,h,z-2.86,.069,0x5c6067)
 }
}
function slabSteps(g,x,z,w,n,rise=.153,run=.364){
 for(let i=0;i<n;i++){
    const len=(n-i)*run
    g.box(x,(i+.5)*rise,z+len/2,w,rise,len,0xbec0bf,'stone')
    g.box(x,(i+1)*rise,z+len,w,.048,.078,0x929390)
 }
 for(let side of [-1,1]){
   const cx=x+side*(w/2-.23)
   for(let i=0;i<n;i+=2)g.pole(cx,i*rise+.615,z+(n-i)*run,.038,1.025,0xb7bab9,'trim')
   g.beam(cx,n*rise+1.033,z,cx,1.036,z+run*n,.061,0xc0c2be,'trim')
 }
}
function portico(g,x,z,w,d,h,edge,c=0xe7e3d7){
 g.box(x,h,z+d/2,w+edge,.44,d+.19,c,'wall')
 g.box(x,h+.28,z+d/2,w+edge+.12,.17,d+.33,0xcbc8be)
 for(const side of [-1,1]){
   g.box(x+side*w/2,h/2,z+d/2,edge,h,d,c,'wall')
   g.block(x+side*w/2,z+d/2,edge,d,h,'column')
   g.box(x+side*w/2,.24,z+d/2,edge+.13,.47,d+.09,0x867c71,'stone')
 }
 for(let i=-1;i<=1;i++)g.box(x+i*w*.33,h-.297,z+d*.44,.097,.06,d*.7,0xfffbcd,'light',0,false)
}

function special(g,b,h,z,{pane,curtain,entry}){
 const w=b.w,span=w/16,tex=0xe8cfaa
 g.box(0,h*.5,z+.12,w,h,.25,tex,'wall')
 for(let j=0;j<b.floors;j++){
   const y=(j+.5)*3.36+.78
   for(let i=-8;i<8;i++){
     const x=(i+.5)*span
     if(Math.abs(x)<6.1&&j<2)continue
     pane(g,x,y,z+.258,span-.74,2.11,0x778893,0xb0b2ad,3)
     if(j===0&&x< -6&&x> -20)g.box(x,2.76,z+.554,span-.63,4.57,.11,0xa23129)
   }
   g.box(0,y-1.316,z+.352,w,.199,.298,0xdfc8a7)
 }
 curtain(g,0,3.49,z+.35,10.79,6.47,1.7,2.14,.081,0xab9c8c)
 portico(g,0,z+.641,12.2,5.38,7.29,.93,0xf6f0df)
 entry(g,b,z+.52,8.42)
 plate(g,0,4.354,z+1.014,11.16,.81,'综合楼',0x6c422e,'#fce4bf')
 rooftop(g,'北京联合大学特殊教育学院',w,h,z-.4)
 for(let side of [-1,1]){
   for(let j=0;j<4;j++)g.pole(side*7.4,.52,z+.98+1.16*j,.043,.94,steel,'trim')
   g.box(side*7.4,1.01,z+2.59,.082,.084,4.32,steel,'trim')
 }
}
function slope(g,b,h){
 const w=b.w*.5+.57,d=b.d*.5+.24
 const mat=0x87939a,lift=2.87
 const angle=Math.atan2(lift,w)
 const face=g.own(new T.BufferGeometry())
 face.setAttribute('position',new T.Float32BufferAttribute([-w,0,0,w,0,0,0,lift,0],3))
 face.computeVertexNormals()
 for(const s of [-1,1]){
   g.shape(face,0,h,s*d,1,1,1,0xe1e0d7,'solid',s<0?PI:0)
   // A pitched roof on two planes instead of a floating triangular outline.
   const side=g.own(new T.BoxGeometry(Math.hypot(w,lift)+.24,.248,2*d+.46))
   side.rotateZ(-angle*s)
   g.simple(side,g.materials.trim,w*s/2,h+lift/2+.08,0)
   for(let j=-1;j<=1;j+=2)g.beam(0,h+lift+.162,j*(d+.21),s*w,h+.124,j*(d+.21),.195,mat,'trim')
   for(let k=0;k<6;k++)g.box((2*k+.53)*s,h+lift*.39,d+.021,.51,lift*.447,.12,0xa1a8a9,'trim')
 }
}
function robot(g,b,h,z,{pane,curtain,entry}){
 const w=b.w,n=b.floors,pitch=(h-.61)/n
 const count=Math.max(3,Math.round((w-.91)/3.74)),s=(w-1.17)/count
 const door=Math.min(w*.41,9.71),front=Math.min(w-.8,door*1.61)
 for(let j=0;j<n;j++){
   const y=pitch*(j+.5)+.43
   g.box(0,y-pitch*.427,z+.233,w,.64,.413,0xc1d0da,'wall')
   for(let k=0;k<count;k++){
     const x=(k+.5-count/2)*s
     if(Math.abs(x)<front*.5+.34&&!j)continue
     pane(g,x,y,z+.126,s*.83,pitch*.536,0x839fb5,0xd6e0e7,3)
     if(j>0&&(k+j)%4===0)cooling(g,x+s*.229,y-pitch*.36,z+.614)
   }
 }
 for(let i of [-1,1]){
   g.box((w/2-.55)*i,h*.5,z+.54,.98,h,1.08,0xd4dde1,'wall')
   g.box(front*.49*i,2.16,z+1.67,.551,4.32,.55,steel,'trim')
   g.block(front*.49*i,z+1.67,.57,.55,4.32,'column')
 }
 curtain(g,0,2.21,z+.36,front,4.27,2.46,1.94,.104)
 g.box(0,4.37,z+1.31,front+.59,.35,3.46,0xbed0dd)
 entry(g,b,z+.39,door)
 plate(g,0,4.62,z+3.081,Math.min(11.82,front),1.04,'综合楼',0x22496a)
}
function riverWing(g,b,h,z,{curtain,pane,entry}){
 const sign=b.name==='南门东楼'?1:-1,w=b.w
 g.box(0,h*.54,z+.34,w,h*.92,.68,0xddd5b9,'wall')
 curtain(g,sign*w*.265,h*.526,z+.714,w*.364,h-.68,1.53,1.92,.19,0xa2b6be,0x5e8097)
 curtain(g,-sign*w*.094,h*.506,z+.72,w*.28,h-.43,1.71,2.1,.12,0x768da2,0x56768b)
 for(let k=0;k<5;k++){
   const x=-sign*(w*.27+k*2.346)
   pane(g,x,h*.669,z+.748,1.74,1.16,0x799baf,0xe8e0c9,2)
   pane(g,x,h*.238,z+.748,1.74,1.89,0x799baf,0xe8e0c9,2)
 }
 for(let i of [-1,1])g.beam(-sign*w*.25,h-.16,z+1.161,-sign*w*.108+i*6.5,.12,z+1.161,.237,0xddd8ca,'trim')
 g.box(0,h+.093,z+.548,w+1.04,.411,1.8,0x617481)
 entry(g,b,z+.73,6.69)
}
function riverArcade(g,b,h,z,{curtain,pane}){
 const base=b.rise,w=b.w,blue=0x456f9c
 // Short wings enclose the ground floor, leaving the centre route open.
 for(let side of [-1,1]){
    const wd=w/2-10.6,pos=side*(10.6+wd/2)
    g.box(pos,base*.5,0,wd,base,b.d,0xdad3bf,'wall')
    g.block(pos,0,wd,b.d,base,'building')
    curtain(g,pos,base*.492,z+.163,wd-.31,base-.46,1.68,2.18,.132)
    g.box(pos,base+h+.26,z-.35,wd+1.11,.64,1.97,blue)
    for(let j=0;j<2;j++)curtain(g,pos,base+2.33+j*3.21,z+.38,wd-1.01,2.06,1.37,1.02,.091,0xb4b6bb,0x8ba2b7)
    for(let i=0;i<4;i++)g.box(side*(10.25+i*9.8),6.6,z+.76,.76,13.19,.86,0xddd4b9,'wall')
 }
 g.box(0,base+h/2,z+.14,21,h,.47,0xd5e0e2,'wall')
 curtain(g,0,base+h/2,z+.433,19.45,h-1.277,1.93,1.72,.16,0xf1f0ed,0x9ac3d8)
 for(let j=0;j<26;j++){
    const a=PI*j/26,p=PI*(j+1)/26
    g.beam(Math.cos(a)*9.3,base+1+Math.sin(a)*6.4,z+.866,Math.cos(p)*9.3,base+1+Math.sin(p)*6.4,z+.866,.386,blue)
 }
 g.box(0,base+.14,z+.751,w+.36,.67,1.93,0x47596a,'trim')
 g.box(0,base+h+.346,0,w+.21,.43,b.d+.44,0x537ca4,'trim')
}

const faces={environment,redTower,northWing,fan,cafe,robot,special,riverWing,riverArcade}
export function elevation(g,b,h,z,helpers){
 const fn=faces[b.facade]
 if(!fn)return false
 fn(g,b,h,z,helpers)
 return true
}
export {slope,rooftop,portico,cooling,plate}


// Bespoke elevations for the two sides of Jinchan South Road.
function environment(g,b,h,z,{pane,curtain,entry}){
 const w=b.w,span=w/15
 g.box(0,h/2,z+.17,w,h,.47,0xe5d9c8,'wall')
 for(let j=0;j<b.floors;j++){
   const y=(j+.6)*(h-.5)/b.floors+.18
   g.box(0,y-1.19,z+.53,w,.44,.62,0xbcb4a6,'wall')
   for(let k=-7;k<=7;k++){
     if(j<2&&Math.abs(k)<2)continue
     const x=k*span
     pane(g,x,y,z+.423,span-.38,1.86,0x98a8ad,0xc0bcb1,4)
     if(j>0&&Math.abs(k)%2===1)cooling(g,x+1.18,y-1.39,z+.92)
   }
 }
 g.box(0,3.77,z+.755,16.41,7.53,1.32,0x767d80,'stone')
 curtain(g,0,3.55,z+1.53,15.54,6.96,1.77,1.71,.155)
 for(const side of [-1,1]){
   const x=side*6.55
   g.pole(x,3.78,z+4.13,.613,7.45,0xccbfb0,'stone')
   g.pole(x,.39,z+4.13,.719,.77,0xaca090,'stone')
   g.block(x,z+4.13,1.24,1.24,7.44,'column')
   for(let j=0;j<=8;j++)g.pole(x,.59+j*.834,z+4.13,.624,.024,0x908a82)
 }
 g.box(0,7.49,z+2.65,18.5,.94,5.43,0xe3d5ba,'wall')
 g.box(0,7.994,z+2.7,18.73,.067,5.61,0xc2b8aa)
 g.sign('教学楼',0,7.51,z+5.41,3.21,.84,{font:'kai',color:'#6d4029'})
 entry(g,b,z+1.39,9.76,0,'library')
}

function redTower(g,b,h,z,{pane,curtain,entry}){
 const w=b.w,s=w/8,red=0xaf513a
 g.box(0,h/2,z+.17,w,h,.34,red,'wall')
 for(let i=0;i<=8;i++){
   const x=(i-4)*s
   g.box(x,h*.505,z+.69,.94,h*1.01,1.41,0xb45d45,'wall')
   if(i!==4)g.block(x,z+.738,.94,1.41,h,'column')
   for(let j=0;j<b.floors;j++){
     if(i===8||j<2&&(i===3||i===4))continue
     pane(g,x+s/2,(j+.61)*(h-.43)/b.floors+.23,z+.283,s-1.16,1.911,0x849eac,0xb49685,5)
     if(j!==0)cooling(g,x+1.65,.41+j*(h-.43)/b.floors,z+.765)
   }
 }
 g.box(0,h*.5,z+.753,7.58,h+1.24,1.37,red,'wall')
 curtain(g,0,h*.55,z+1.47,6.47,h*.864,1.64,2.05,.219,0xbdc9cb,0x5f8ea7)
 entry(g,b,z+1.82,9.2)
 for(const x of [-5.42,5.42])g.box(x,h*.5,z+1.59,1.07,h+1.49,1.74,0x924231,'wall')
 g.box(0,h+.12,z+.9,w+1.1,.427,1.88,0xcb806d)
}
function northWing(g,b,h,z,{pane,curtain,entry}){
 const n=20,s=b.w/n,dh=(h-.31)/b.floors
 for(let i=0;i<n;i++){
   const x=(i+.5-n/2)*s
   if(Math.abs(x)<s*2.1)continue
   for(let j=0;j<b.floors;j++){
     const y=j*dh+dh*.612
     pane(g,x,y,z+.115,s*.719,dh*.552,0x9eb5b8,0xe6e2d7,4)
     if(j>0&&i%2===0)cooling(g,x+s*.294,y-1.314,z+.588)
   }
 }
 for(let i=0;i<b.floors;i++){
   const y=i*dh
   g.box(0,y+dh*.51,z+1.06,24.7,dh,2.47,0xc9d0cb,'wall')
   curtain(g,0,y+dh*.53,z+2.36,22.52,dh*.63,1.36,1.85,.19,0xd7d7ca,0x7293a7)
   g.box(0,y+.32,z+2.61,23.64,.34,1.08,0x879592)
 }
 for(const x of [-12,12]){
   g.box(x,h/2,z+1.24,1.47,h+.5,3.25,0xe9e5d9,'wall')
   g.block(x,z+1.24,1.47,3.25,h,'column')
 }
 g.box(0,2.18,z+2.588,21,4.355,1.21,ink,'wall')
 entry(g,b,z+3.08,13.3)
 g.box(0,4.06,z+4.326,22.67,.87,3.71,0x324752,'trim')
 g.sign('综合楼',0,4.12,z+6.26,3.18,.82,{font:'kai',color:'#fde5b1'})
}
// The compact auditorium in Beiyuan has a faceted fan-shaped front.
function fan(g,b,h,z,{pane,entry}){
 const r=43
 for(let i=-8;i<=8;i++){
   const a=i*.0655
   const x=Math.sin(a)*r,d=z+3.88+r*(Math.cos(a)-1)
   g.at(x,d,a,()=>{
     g.box(0,h*.493,-1.73,2.98,h*.986,3.46,0xe6deca,'wall')
     if(Math.abs(i)>1){
       pane(g,0,h*.566,.118,1.528,h*.592,0x715f54,0xb6aa94,1)
       g.box(-1.22,h*.474,.213,.31,h*.948,.47,0xdad3c1,'wall')
     }
     g.box(0,h-.13,-.44,3.01,.42,2.86,0x958879,'trim')
     g.box(0,h-.94,-.17,2.96,.292,2.12,0xebdec0)
     if(Math.abs(i)<7)g.block(0,-.69,2.8,1.31,h,'building')
   })
 }
 entry(g,b,z+4.07,7.4)
}

