import * as T from 'three'
import {PI,TAU,HALF,random} from './math.js'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {shrub} from './shrub.js'

const ivory=0xf0efe8,white=0xf5f5ee,glass=0x70868e,edge=0xa3abad,dark=0x354247
const granite=0xb6b7b2,silver=0xabb1b3
// The engraved plaque and first pair of doors are visible in the public
// June garden picture. This entrance is exterior scenery only.
function porch(g){
 const street=.061,base=street+.15208,F=base+2.32409
 const cx=-1.22384,door=1.75
 const height=F+.342
 g.box(-2.15,street+.076,11.3075,4.292,.152,22.615,0xd0c8b6,'pave')
 for(let j=0;j<=7;j++)g.box(-.131-.576*j,.136,22.619,.571,.15,.195,granite,'stone')
 g.box(cx,(base+F)*.5,.024,2.47,F-base+.043,.149,0xaab2b2)
 g.box(cx,(base+F)*.5,.114,door+.119,F-base+.055,.077,dark)
 for(const k of [-1,1]){
    const x=cx+k*door/4
    g.box(x,(base+F)*.5,.191,door/2,2.323,.048,silver,'trim')
    g.box(x,base+1.187,.233,door/2-.056,2.19,.042,0x465760,'glass')
    g.box(x,base+.935,.269,.849,.072,.047,silver)
    g.box(x-k*.321,base+1.124,.27,.043,.461,.042,0x303a39)
 }
 g.box(cx,F+.12,.085,2.438,.278,.188,silver,'trim')
 g.box(-1.284,height+.331,.193,2.563,.666,.419,0xe2e4e3)
 g.box(-1.247,height+.352,.433,2.489,.672,.08,white)
 g.box(-1.241,height,.459,2.53,.043,.077,silver)
 g.sign('博雅书院',-1.034,height+.411,.494,.832,.235,{font:'kai',color:'#383e43',weight:800,spacing:.098,h:148})
 g.sign('Boya Shuyuan',-1.043,height+.229,.494,.821,.064,{font:'latin',color:'#52585e',weight:500})
 g.box(-1.733,height+.313,.49,.291,.434,.025,0xccae74)
 for(let j=-1;j<=1;j++)g.box(-1.731+j*.065,height+.316,.511,.019,.311,.021,0xf5e6b8)
 g.box(-.198,base+1.852,.181,.287,.481,.036,0xebece9)
 for(let i=0;i<5;i++)g.box(-.197,base+2.044-i*.074,.204,.266,i?.018:.062,.011,i%2?0x3b779e:0xa65334)
 const gate=-1.19
 for(const x of [gate,gate-1.079,gate+1.069]){
    g.box(x,base+.507,1.647,.147,1.016,.8,0x586567,'trim')
    g.box(x,base+1.02,1.647,.166,.067,.864,0x7a8787)
    g.box(x,base+1.058,1.786,.082,.017,.141,0x8ac5d1,'light')
    g.block(x,1.647,.147,.837,1.207,'gate')
 }
 for(let k of [-1,1]){
    g.box(gate+k*.543,.919,1.683,.914,.045,.094,0xc74034)
    g.box(gate+k*.543,.673,1.684,.914,.452,.039,0x879da3,'glass')
 }
 g.block(gate,1.653,2.129,.126,.953,'gate')
 g.light(-1.245,height-.166,.685,3.29,3.443,0xffd584)
 g.mark(-1.126,.831,4.156,4.377,0,0x312929,base+.003)
}

// Raised planter along the outer edge of the quadrangle. Petals are
// curved surfaces with a lighter lip. No photographic plants baked in.
function rosette(g){
 const xyz=[],color=[],idx=[]
 for(let j=0;j<14;j++){
   const u=j/13,theta=j*2.399963
   const first=xyz.length/3
   for(let row=0;row<3;row++)for(let i=-2;i<=2;i++){
     const s=i*.5,v=row*.5,a=theta+s*(1.32-.581*u)
     const r=.061+.31*u+(.072+.61*u)*v*v
     const y=.03+v*(1.162-u*.689-.181*s*s)+.065*Math.sin(2.07*j)
     xyz.push(r*Math.cos(a),y,r*Math.sin(a))
     const f=.291+.483*v+.19*u
     color.push(f,f*.87+.25*v,f+.169*v)
     if(row&&i>-2){
        const h=first+row*5+i+2
        idx.push(h-6,h-1,h,h-6,h,h-5)
     }
   }
 }
 const geom=g.own(new T.BufferGeometry())
 geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geom.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geom.setIndex(idx)
 geom.computeVertexNormals()
 const m=g.own(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 return [geom,m]
}
function roses(g){
 const right=-4.68,w=9.756,front=23.506,d=1.492,h=.713
 const mid=right-w*.5
 g.box(mid,h*.5,front-d*.5,w,h,d,granite,'stone')
 g.tile(mid,front-d*.5,w-.17,d-.23,0x776349,'stone',h+.003)
 for(let i=0;i<13;i++){
   g.box(right-(i+.5)*w/13,h+.025,front-.061,w/13-.009,.07,.192,0xc6c7c4,'trim')
   g.box(right-(i+.5)*w/13,h*.51,front+.012,w/13-.006,h-.065,.047,i%4?0xb1b4b4:0xacb1b4,'stone')
 }
 for(const s of [-1,1])g.box(mid+s*(w*.5-.063),h+.025,front-d*.5,.173,.07,d+.075,0xc6c7c4)
 g.block(mid,front-d*.5,w,d,1.446,'planter')
 g.mark(mid,front,w*1.314,2.881)
 const r=random(41622),[head,mat]=rosette(g)
 const shades=[0xf02055,0xf83466,0xed2b50,0xff5a89,0xf04673,0xca1637,0xff718a]
 for(let i=0;i<13;i++){
   const x=right-(i+.5)*w/13,z=front-.841+r(-.088,.085)
   const core=h+.25+r(.02,.094)
   shrub(g,x,core,z,.627,.458,.612,i%3===1?0x4c732d:0x3e6624)
   for(let j=0;j<15;j++){
     const a=r(0,TAU),sz=r(.053,.095)
     const u=x+r(-.503,.49),t=z+r(-.39,.59),y=core+r(.314,.815)
     const mx=x*.36+u*.64,my=core*.39+.61*y,mz=z*.372+t*.628
     g.beam(x,core,z,mx,my,mz,.013,0x49712c,'solid',true,false)
     g.beam(mx,my,mz,u,y,t,.009,0x396626,'solid',true,false)
     for(const side of [-1,1])g.oval(mx+side*.051,my+(side>0?.055:-.051),mz,.08,.025,.05,side>0?0x39632a:0x719241,'solid',false)
     g.card(head,u,y-.021,t,sz,sz,shades[Math.floor(r(0,shades.length))],mat,a,r(.047,1.114),r(-.424,.323),false)
     if(j%3===0)g.card(head,u+.11,y-.11,t+.094,sz*.76,sz*.79,0xe43964,mat,a-.712,.93,-.087,false)
   }
 }
}
function garden(g){
 // Circle and four radial links follow the 04 plan, confined to the area
 // between the preserved western drive and the step. No unlocated stone.
 const x=-9.757,z=13.455,r=3.548
 for(let i=0;i<44;i++){
    const a=(i+.5)*TAU/44
    g.tile(x+Math.sin(a)*r,z+Math.cos(a)*r,1.194,TAU*(r+.62)/44+.022,0xded8cd,'pave',.057,a)
 }
 for(let i=0;i<4;i++){
   const a=(i+.5)*HALF
   g.tile(x+Math.sin(a)*5.103,z+Math.cos(a)*5.103,1.047,3.47,0xded8cd,'pave',.058,a)
 }
 roses(g)
}
export function boya(g,b,api){
 const {pane,cooling}=api
 mass(g,b.ring,0,b.height,ivory,0xb4b2a9)
 obstacle(g,b.ring,b.height)
 for(const e of perimeter(b.ring)){
   g.at(e.x,e.z,e.angle,()=>{
     const side=e.i===2,entry=e.i===3,w=e.len,n=Math.max(2,Math.round(w/3.31))
     const span=(w-.73)/n
     if(side){
        g.box(w*.5-4.382,3.232,.29,8.717,.666,.622,0xd8d9d7)
        g.box(w*.5-4.382,2.908,.523,8.708,.046,.198,silver)
        g.tile(-1.287,.7,w-2.636,1.251,0x8b9a5c,'grass',.058)
     }
     for(let j=0;j<b.floors;j++){
       for(let i=0;i<n;i++){
          const x=(i+.5-n*.5)*span,y=j===0?1.743:1.556+2.859*j
          if(entry&&i===n-1&&j===0)continue
          const room=side&&!j&&i>=n-3
          pane(g,x,y,.04,room?1.281:1.829,room?2.27:1.548,glass,edge,2)
          if(i%2===1&&j>0&&!(entry&&i===n-1&&j===1))cooling(g,x-.39,y-1.039,.426)
       }
     }
     g.box(0,b.height-.141,.054,w,.249,.114,white)
   })
 }
 const v=b.gate04
 g.at(v.x,v.z,v.angle,()=>{porch(g);garden(g)})
}
