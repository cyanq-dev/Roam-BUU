// The position of the street opening remains that of way 1267707507.
// The school photograph shows a separate ochre-coloured, sloping stone
// pier on its west side, further back inside the grounds.
import {shrub as plantedShrub} from './shrub.js'
import * as T from 'three'
import {PI,HALF} from './math.js'
import {cap,obstacle} from './surface.js'
import {perimeter} from './outlines.js'
const brass=0xd7b57c,red=0x964637,silver=0xa6abaa,iron=0x393a3a
export function environmentGate(g){
 const w=1.753,H=7.12
 const s=new T.Shape()
 s.moveTo(-w,0);s.lineTo(0,0);s.lineTo(0,H-.638);s.lineTo(-w,H);s.closePath()
 const geo=g.own(new T.ExtrudeGeometry(s,{depth:1.277,bevelEnabled:true,bevelSegments:2,bevelThickness:.016,bevelSize:.017}))
 const mat=g.own(new T.MeshStandardMaterial({color:red,metalness:.148,roughness:.377}))
 g.simple(geo,mat,0,.046,-1.277)
 g.block(-w/2,-.639,w,1.287,H,'gate')
 for(let i=0;i<8;i++)g.box(-w*.5,.198+.836*i,.018,w,.008,.011,0x6c3e34,'solid',0,false)
 const pen={font:'pen',color:'gold',weight:520,h:164,shadow:true,padding:0,vertical:true}
 g.sign('联合大学',-1.039,5.927,.055,.322,1.286,pen)
 for(const [ch,h] of [['北',6.397],['京',5.446]])g.sign(ch,-.685,h,.055,.306,.319,pen)
 g.sign('健康与环境学院',-.857,3.115,.059,.546,4.389,{...pen,font:'ui',weight:790,padding:.061})
 g.box(-5.795,2.731,-.765,8.066,5.37,.939,0xe2d2b7,'stone')
 for(let i=1;i<9;i++)g.box(-5.795,i*.623,-.29,8.066,.014,.023,0xc8bca8,'solid',0,false)
 g.block(-5.795,-.765,8.065,.954,5.439,'gate')
 // A folded run of the sliding gate leaves a playable pedestrian opening.
 for(let i=0;i<=8;i++){
    const x=.104+.157*i
    g.pole(x,.968,-.478,.035,1.673,silver,'trim')
    g.oval(x,.121,-.478,.088,.09,.044,0x3c3d3f)
    g.box(x,1.618,-.478,.07,.339,.145,0xc4cdcd,'trim')
    if(i>0)for(const j of [1,-1])g.beam(x-.157,.889+j*.464,-.385,x,.889-j*.464,-.385,.022,silver,'trim')
 }
 g.block(.73,-.48,1.417,.33,1.789,'gate')
 for(let j=0;j<4;j++){
    const x=-.39-j*.214
    g.pole(x,.318,.728+j*.118,.077,.628,0x36373a,'trim')
    for(let k=0;k<2;k++)g.pole(x,.271+.228*k,.728+j*.118,.08,.111,0xffbb37)
 }
 g.block(-.707,.927,.842,.528,.686,'gate')
 for(let i=0;i<16;i++)plantedShrub(g,-1.68-i*.511,.592,.972,.654,.661,.562,i%2?0x718e30:0x809432,i*.142)
 g.block(-5.416,.986,8.799,1.11,1.08,'hedge')
 g.light(-.811,5.786,1.368,18,11)
}
function shrub(g,x,z,seed){
 const r=.549+.091*Math.cos(seed*2.118)
 g.mark(x,z,1.763,1.52)
 g.pole(x,.143,z,.082,.312,0x63543d)
 plantedShrub(g,x,.613,z,r,.936*r,r,seed%2?0x769137:0x819839,seed*1.323)
}
export function environmentIsland(g){
 const rad=9.754,top=-12.561
 const island=g.plan.areas.find(a=>a.type==='grass'&&a.ring?.length===35)
 if(island){
    cap(g,island.ring,.139,0xc4d29a,'grass')
    obstacle(g,island.ring,1.104,'hedge')
    for(const e of perimeter(island.ring)){
       const cx=e.x-g.origin.x,cz=e.z-g.origin.z
       g.box(cx,.128,cz,e.len+.088,.257,.207,0xcdbfaa,'stone',e.angle)
       g.tile(cx+Math.sin(e.angle)*.266,cz+Math.cos(e.angle)*.266,e.len+.127,.13,0xe8a83f,'solid',.048,e.angle)
    }
 }
 for(let i=0;i<25;i++){
    const a=i*PI/24,l=rad-.811
    shrub(g,l*Math.cos(a),l*Math.sin(a),i)
 }
 for(const side of [-1,1])for(let j=1;j<11;j++)shrub(g,side*(rad-.81),top*j/10.7,j)
 // Red arc, four metallic calligraphic characters along the south face.
 // The north face is not visible in the reference.
 const a0=1.088,r=4.733,n=32
 for(let i=0;i<n;i++){
    const a=(i+.5-n/2)*a0*2/n,w=2*r*Math.tan(a0/n)
    g.at(Math.sin(a)*r,Math.cos(a)*r-3.211,a,()=>{
       g.box(0,.893,0,w+.042,1.449,.427,i%3===0?0xad4c38:0xb4523b,'stone')
       g.box(0,1.633,0,w+.042,.051,.445,0xc16b55,'stone',0,false)
    })
 }
 for(let j=0;j<4;j++){
    const a=(j-1.5)*.286
    g.sign('学以致用'[j],Math.sin(a)*(r+.237),1.118,Math.cos(a)*(r+.237)-3.211,.76,.812,{font:'pen',color:'gold',weight:500,padding:.018,shadow:true,h:166},a)
 }
 g.mark(0,-.487,12.214,10.63)
}
export function avenueLight(g){
 g.pole(0,2.116,0,.071,4.189,iron,'trim')
 g.pole(0,.33,0,.116,.617,iron,'trim')
 g.box(0,4.29,0,.731,.598,.683,iron)
 for(let k=0;k<4;k++)g.at(0,0,k*HALF,()=>{
    for(const s of [-1,1])g.box(s*.152,4.29,.344,.291,.469,.064,0xe5dcb8,'light')
 })
 for(let i=0;i<8;i++){
    const a=PI*i/8,b=PI*(i+1)/8
    g.beam(0,3.768+.391*Math.sin(a),.4-.4*Math.cos(a),0,3.768+.391*Math.sin(b),.4-.4*Math.cos(b),.031,iron)
 }
 g.pole(0,3.657,.809,.107,.177,iron)
 g.pole(0,3.573,.809,.192,.12,iron,'solid',.108)
 g.pole(0,3.521,.809,.152,.034,0xffeccc,'light')
 g.block(0,0,.182,.191,4.53,'post')
 g.light(0,3.43,.816,44,14,0xffd48f)
}

