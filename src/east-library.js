import * as T from 'three'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {PI,HALF,clamp} from './math.js'

const stone=0xe3dfd7,metal=0xbab9b3,rim=0xb2aa99,shade=0x565450
// East elevation observed from above the west stairs at 体育中心.
// Local origin is the central mullion of the curtain. The axes and heights
// are projections measured in tools/science-solve.py.
function strip(g,x,y,z,w,h,color,frame,cols,rows=1,clear=false){
 g.box(x,y,z,w+.173,h+.178,.091,shade)
 g.box(x,y,z+.066,w,h,.089,color,clear?'clearGlass':'glass',0,false)
 for(let j=0;j<=cols;j++)g.box(x+w*(j/cols-.5),y,z+.151,.061,h+.104,.096,frame,'trim',0,false)
 for(let j=0;j<=rows;j++)g.box(x,y+h*(j/rows-.5),z+.151,w+.079,.062,.1,frame,'trim',0,false)
}
function wallWindow(g,x,y,split){
 const width=split?2.33:1.404,height=split?2.56:3.497,ww=(width-.104)*.5
 g.box(x,y,.154,width+.18,height+.221,.169,0xc7c3b9,'wall')
 if(split){
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const u=x+sx*(ww+.119)*.5,cy=y+sy*.694
      strip(g,u,cy,.224,1.013,1.013,0x88979d,0xd4d3cd,2,2)
    }
    g.box(x,y+1.426,.274,2.591,.073,.392,0xc0bab0,'stone')
 }else{
    strip(g,x,y,.215,1.329,3.286,0x788992,0xcacbc6,2,3)
    g.box(x,y+.019,.361,1.396,.098,.184,metal)
 }
}

function curtain(g,b){
 const x=0,base=6.218,glass=20.888,gw=8.063,rows=11,dy=(glass-base)/rows
 strip(g,x,(glass+base)/2,.264,gw,glass-base,0x536578,0xb6bbbd,9,rows,true)
 for(const s of [-1,1]){
    const u=gw*2*s/9
    for(const j of [1,3,5,7,9]){
       g.box(u,base+(j+.5)*dy,.464,.932,.071,.089,0xc7c8c8,'trim')
    }
    g.box(gw*s*.5,7.11,.545,.617,1.421,.364,0x9c978f,'wall')
 }
 for(const [i,word] of Array.from('图书馆').entries()){
    const y=17.66-i*3.82
    g.box(.067,y,.535,1.186,.913,.064,0xd6cba6,'trim')
    g.sign(word,.067,y,.588,1.098,.832,{color:'#76512b',font:'kai',padding:.015,h:160,shadow:true})
 }
}

function crescent(g,b){
 // The 2023 view shows a shallow arc below a straight head, with a
 // centre notch. The depth of the return is not measured.
 const top=b.height,w=13.572,base=20.651,rise=top-base-.579,N=32
 const bottom=x=>base+rise*(1-Math.sqrt(1-.49*(x/w)**2))/(1-Math.sqrt(.51))
 const edge=g.own(new T.BufferGeometry()),pos=[],idx=[]
 for(let j=0;j<=N;j++){
    const x=w*(j*2/N-1),k=j*2
    pos.push(x,bottom(x),1.383,x,top,1.383)
    if(j)idx.push(k-2,k,k+1,k+1,k-1,k-2)
 }
 edge.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 edge.setIndex(idx);edge.computeVertexNormals()
 g.shape(edge,0,0,0,1,1,1,0xe8e5dc,'solid')
 // Raised end materials, clerestory and silver soffit.
 for(let j=0;j<N;j++){
    const a=w*(j*2/N-1),c=a+2*w/N,y=bottom(a),v=bottom(c),x=(a+c)/2
    g.at(x,.156,HALF,()=>g.slopeBox(0,(y+v)*.5-.045,0,2.491,.142,2*w/N+.01,v-y,0xbdb9b0,'trim'))
    g.beam(a,y,1.413,c,v,1.413,.057,metal,'trim')
    if(j)g.box(a,(y+top)*.5,1.392,.023,top-y,.024,0xc0bcb3,'solid',0,false)
    for(let k=1;k<=6;k++){
       if(top-k*.625>Math.max(y,v))g.box(x,top-k*.625,1.395,c-a,.018,.023,0xc2beb6,'solid',0,false)
    }
    if(j>=2&&j<N-2){
       const end=(y+v)/2
       g.box(x,(end+19.97)*.5,.033,c-a+.006,end-19.92,.174,0x697b84,'clearGlass',0,false)
       g.box(x-(c-a)*.5,(end+19.97)*.5,.153,.063,end-19.87,.112,0xbebcb5,'trim')
    }
 }
 g.box(0,top-.094,.38,2*w,.182,2.022,0xe2dfda,'trim')
 g.box(0,top-.196,1.431,2.09,.397,.104,0x969598,'trim')
 for(const s of [-1,1])g.box(s*w*.85,top-.318,1.41,.751,.176,.098,0xa19078,'trim')
}

function entrance(g,t){
 const h=t.h,edge=t.lip,dep=t.d,wide=2*t.half
 // Entrance slabs and the descending steps share their depth with
 // stairHeight. The two outer cheek walls are solid.
 g.box(0,h*.5,edge*.5,wide,h,edge,0xb5ada1,'stone')
 const n=11,run=(dep-edge)/n
 for(let j=0;j<n;j++){
    const z=edge+run*(j+.5),y=h*(1-j/n)+.039
    g.box(0,y/2,z,wide,y,run+.009,0xac9e91,'stone')
    g.box(0,y-.05,z+run*.5,wide,.088,.093,0xd4c7b6,'stone')
 }
 for(const s of [-1,1]){
    const x=s*(t.half+.154)
    g.box(x,h*.5+.213,edge*.5,.396,h+.427,edge,0x998b7b,'stone')
    g.slopeBox(x,h*.5+.209,(dep+edge)/2,.42,.731,dep-edge,-h,0xa49485)
    g.slopeBox(x,h*.5+.669,(dep+edge)/2,.458,.092,dep-edge,-h,0xd1c6b9)
    for(let i=0;i<n;i++){
       const y=h*(n-.5-i)/n
       g.box(x,y/2+.028,edge+run*(i+.5),.39,y+.079,run+.02,0xad9d8f,'stone')
    }
    g.block(x,dep*.5,.421,dep,h+.683,'wall')
 }
 g.block(0,dep-.15,wide,.12,1.62,'noDrive')
 g.mark(0,3.67,18.6,12)
 // Revolving glass centre, window strips at either side. Transition
 // to the reading room is separate from the street geometry.
 strip(g,0,3.913,.398,7.886,4.402,0x3e494f,metal,9,2,true)
 for(const s of [-1,1]){
    const u=s*2.46
    strip(g,u,h+1.134,.627,3.04,2.217,0x354651,0xaca7a0,4,1,true)
    g.box(u,h+.914,.819,3.09,.083,.081,0x215b98)
    for(const k of [-1,1])for(const r of [-1,1])g.pole(u+k*.76+r*.097,h+1.09,.88,.017,.604,metal,'trim')
    const x=s*4.496
    g.pole(x,3.816,3.07,.366,4.604,0xb7aa9b,'stone')
    for(const y of [1.65,5.743])g.pole(x,y,3.07,.383,.167,0x8c8377,'trim')
    g.block(x,3.07,.759,.759,6.02,'column')
 }
 const z=.813
 for(let i=-6;i<=6;i++){
    const a=i*.223,dx=.861*Math.sin(a),dz=z+.861*Math.cos(a)
    g.box(dx,h+1.168,dz,.197,2.328,.031,0x546574,'clearGlass',a)
    g.box(dx+.099*Math.cos(a),h+1.17,dz-.099*Math.sin(a),.026,2.33,.057,metal,'trim',a)
 }
 for(const y of [h+.063,h+2.353])g.pole(0,y,z,.921,.086,metal,'trim')
 g.block(0,.452,8.13,.87,5.93,'entrance')
 g.block(0,1.176,1.835,1.116,4.23,'entrance')
 g.box(0,4.918,1.013,2.173,.975,.123,0xa67739,'trim')
 g.sign('图书馆',0,4.926,1.09,1.841,.684,{font:'kai',color:'#412719',weight:700,spacing:.193,h:167})
 g.box(0,6.452,1.627,12.51,1.087,3.32,0xbfb6a7,'trim')
 for(let j=0;j<9;j++){
    const a=(j+.5)*HALF/9
    g.box(0,6.965-Math.cos(a)*1.068,2.766+Math.sin(a)*1.068,12.814,.152,.283,0xd0c9c0,'trim')
 }
 for(let i=-5;i<=5;i++)g.box(i*1.149,6.407,3.793,.026,1.097,.124,0xafa99f,'trim',0,false)
 g.light(0,5.336,2.56,28,9,0xffdeb0)
 g.doors.push({...g.point(0,2.74),floor:h+.061,angle:t.angle,yaw:-t.angle,kind:'reading',name:'理工与艺术馆',caption:'理工与艺术馆 · 知行书屋'})
}

export function scienceHall(g,b){
  const t=b.stairs,h=b.eave,faces=perimeter(b.ring)
  mass(g,b.ring,0,h,stone,0x9d9c94)
  obstacle(g,b.ring,h)
  const f=faces[b.front]
  g.at(f.x,f.z,f.angle,()=>{
    g.box(0,3.082,.071,f.len,6.158,.155,0x928b84,'stone')
    g.box(0,6.02,.237,f.len,.345,.427,stone,'stone')
    for(let i=-34;i<=34;i++){
       const x=i*.558
       if(Math.abs(x)<4.51)continue
       g.box(x,(6.14+h)/2,.046,.022,h-6.14,.089,0xc8c8bc,'solid',0,false)
    }
    for(const y of [7.098,11.44,15.44,19.84])g.box(0,y,.046,f.len,.167,.128,0xd2cdc4,'wall')
    for(const s of [-1,1]){
       for(let j=0;j<3;j++){
          wallWindow(g,.356+s*9.347,8.704+j*4.158,true)
          wallWindow(g,s*14.962,8.704+j*4.158,false)
       }
       g.box(s*17.615,h*.506,.073,.115,h*.974,.171,0xc9c4be)
       const x=s*11.554
       strip(g,x,4.468,.226,12.104,2.91,0x647279,0xb5aca1,11,2)
       for(let j=0;j<=67;j++)g.box(x+(j/67-.5)*12.119,4.34,.453,.025,2.787,.07,metal,'trim',0,false)
       g.box(x,2.994,.388,12.537,.119,.238,0xcec3ae)
    }
    g.at(.356,0,0,()=>{crescent(g,b);curtain(g,b);entrance(g,t)})
  })
  // North return visible to the left of the inscription in the 2017 image.
  // Keep the other two faces free of unverified portals.
  const side=faces[0]
  g.at(side.x,side.z,side.angle,()=>{
    for(let j=0;j<3;j++)strip(g,0,8.704+j*4.158,.115,side.len-.63,2.183,0x617881,metal,Math.round((side.len-.63)/1.294),1)
    for(const s of [-1,1])g.box(s*(side.len/2-.158),h/2,.097,.291,h,.231,0xc7c4bd)
    g.box(0,1.492,.046,side.len,2.98,.126,0x9e958a,'stone')
  })
}

