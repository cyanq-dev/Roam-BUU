import * as T from 'three'
import {PI,HALF,TAU} from './math.js'
import {shrub} from './shrub.js'
const green=0x204e48,iron=0x4a5457,white=0xebece6,navy=0x1d3981,red=0xb94532

// Blue wheeled posts and transparent boards photographed on 14 March
// 2025 and 30 April 2026. Keep the net centre in sync with basketball.js.
export function mobileBoard(g,z,s,fixed=false){
 const panel=g.boardGlass??=g.own(new T.MeshPhongMaterial({transparent:true,opacity:.315,depthWrite:false,color:0xadcbd3,specular:0x879797,shininess:85}))
 if(fixed){
    const t=z+s*1.498
    g.box(0,1.04,t,.309,2.083,.309,0x167253,'wall')
    g.block(0,t,.344,.347,4.209,'post')
    g.box(0,3.121,t,.184,2.182,.189,white,'trim')
    g.beam(0,4.147,t,0,4.198,z+s*1.187,.095,white)
    for(const k of [-1,1]){
       g.beam(0,4.126,z+s*1.282,k*.81,3.085,z-s*.827,.027,white)
       g.beam(0,3.154,t,k*.813,3.887,z-s*.837,.029,white)
       g.beam(0,3.18,t,k*.82,3.092,z-s*.859,.047,white)
    }
 }else{
 g.box(0,.286,z+s*1.247,1.148,.338,2.321,navy,'trim')
 g.box(0,.459,z+s*1.485,1.07,.055,1.876,0x365985,'trim')
 g.block(0,z+s*1.232,1.15,2.368,.503,'post')
 g.block(0,z+s*.833,.54,.671,2.89,'post')
 for(const x of [-.402,.402])for(const k of [.356,2.116])g.box(x,.118,z+s*k,.14,.173,.184,iron)
 g.box(0,1.07,z+s*.82,.337,1.661,.356,navy,'trim')
 g.beam(0,1.823,z+s*.824,0,2.635,z+s*.389,.138,navy)
 g.beam(0,2.635,z+s*.389,0,3.058,z-s*.846,.119,navy)
 for(const sign of [-1,1]){
   g.beam(sign*.071,1.883,z+s*.884,sign*.284,.465,z+s*2.344,.033,navy)
   g.beam(sign*.072,2.867,z-s*.215,sign*.823,3.122,z-s*.83,.041,navy)
   g.beam(sign*.061,2.978,z-s*.419,sign*.835,3.785,z-s*.817,.026,navy)
 }
 }
 for(const sign of [-1,1]){
   g.box(.891*sign,3.401,z-s*.883,.057,1.072,.089,green)
   g.box(0,3.401+.518*sign,z-s*.883,1.857,.052,.08,sign>0?white:green)
   g.box(.309*sign,3.308,z-s*.947,.063,.515,.032,white)
   g.box(0,3.308+.249*sign,z-s*.947,.667,.059,.032,white)
 }
 g.box(0,3.4,z-s*.881,1.784,1.005,.066,0xffffff,panel,0,false)
 g.shape(g.rimGeo,0,3.05,z-s*1.19,.239,1,.239,0xe56020)
 g.box(0,3.023,z-s*.988,.251,.068,.137,0xcf5215)
 for(let i=0;i<12;i++){
    const a=TAU*i/12
    for(let k of [-1,1])g.beam(Math.cos(a)*.236,3.05,z-s*1.19+Math.sin(a)*.236,Math.cos(a+k*.524)*.167,2.683,z-s*1.19+Math.sin(a+k*.524)*.167,.008,white,'solid',false,false)
 }
}
function floodlights(g,x,z,angle,h){
 g.at(x,z,angle,()=>{
    g.pole(0,h/2,0,.096,h,green)
    g.box(0,h-.221,0,1.672,.093,.118,green)
    for(const u of [-.456,.456]){
       g.beam(0,h-.651,0,u,h-.22,0,.035,green)
       g.box(u,h+.095,0,.706,.466,.123,iron)
       g.box(u,h+.095,.071,.621,.39,.038,0xfff5d7,'light',0,false)
       for(let j=0;j<7;j++)g.box(u+(j-3)*.08,h+.079,-.097,.028,.369,.071,0x3c454a,'solid',0,false)
    }
    g.light(0,h-.37,1.09,161,26,0xfff0da)
    g.block(0,0,.209,.209,h,'post')
 })
}
export function roboticsField(g,mesh,arc){
 // Fence and tracks aligned with the separate image registrations. There
 // is no oval athletics field here. The two south lines run to the white wall.
 for(const [x1,x2,z] of [[-39.6,34.049,19.798],[-41.4,43.8,58.702]]){
    const a=(x2+x1)/2,len=x2-x1
    g.tile(a,z,len,3.289,red,'rubber',.051)
    for(let k=-1;k<=1;k++){
       g.tile(a,z+k*1.157,len,.061,white,'solid',.061)
       if(z<25){
          const r=5.594-k*1.157
          arc(g,x2,25.392,r,HALF,PI,.063,white,.061,39)
          g.tile(x2+r,40.278,.064,29.78,white,'solid',.061)
       }
    }
 }
 g.tile(39.72,40.278,3.44,29.78,red,'rubber',.049)
 g.tile(34.049,19.798,.096,2.408,white,'solid',.061)
 g.tile(-.3,56.825,77.697,1.601,0xc6c5c0,'pave',.054)
 const lines=[],N=22.339,S=55.91,left=-3.745,right=38.086
 for(const [z,parts] of [[N,[[left,14.22],[18.864,right]]],[S,[[left,9.651],[11.86,23.28],[25.402,right]]]]){
    for(const [a,b] of parts)lines.push([(a+b)*.5,z,b-a,0])
 }
 for(const [x,a,b] of [[right,N,S],[left,N,44.348],[left,46.842,S]]){
    lines.push([x,(a+b)/2,b-a,HALF])
 }
 mesh(g,0,0,lines)
 // Opening leaves turned outwards. Doors always leave clearance for a runner.
 for(const [z,starts,a] of [[N,[14.22,18.864],-1],[S,[11.86,25.402],1]]){
    for(let j=0;j<starts.length;j++){
       const x=starts[j],angle=(j?1:-1)*.999
       g.at(x,z,angle,()=>{
          const span=z===N?1.146:.719,u=(j?-.5:.5)*span*a*-1
          for(const y of [.08,2.38])g.box(u,y,0,span,.075,.059,green)
          g.box(2*u,1.23,0,.075,2.357,.077,green)
          g.block(u,0,span,.064,2.433,'net')
       })
    }
 }
 for(const [x,z,a] of [[7.7,N,0],[26.87,N,0],[7.21,S,PI],[26.43,S,PI],[right,39.48,-HALF],[right,31.57,-HALF],[left,39.246,HALF],[-22.03,N,0]]){
    floodlights(g,x,z,a,8.42)
 }
}
// West entrance sight line in BUU's September 2024 photos. No lintel.
export function roboticsGate(g,a){
 if(a.name!=='西门')return
 const w=a.w/2
 function sign(x,z){
    g.pole(x,1.29,z,.061,2.53,0x9eacb4,'trim')
    g.box(x,2.627,z,1.495,.695,.122,0xd8dce1,'trim')
    for(const s of [-1,1])g.at(x,z,s<0?PI:0,()=>{
       g.box(0,2.772,.066,1.461,.398,.041,0x22589a)
       g.sign('工人体育场北路4号',0,2.772,.091,1.37,.212,{h:68})
       g.sign('北京联合大学',0,2.428,.079,1.07,.159,{color:'#232c34',h:63})
    })
    g.block(x,z,.239,.22,2.487,'gate')
 }
 sign(4.392,-7.476)
 for(let i=0;i<3;i++){
    const x=-w+.195+i*.91
    g.box(x,.572,0,.223,1.097,1.375,0x909692,'trim')
    g.box(x,1.138,0,.233,.076,1.393,0x3e474e,'stone')
    g.box(x,1.29,.065,.043,.276,.048,iron)
    g.box(x,1.521,.065,.244,.38,.121,0x293339)
    for(const s of [-1,1])g.box(x,1.51,.066+s*.073,.181,.252,.021,0xc1e6fa,'light')
    g.block(x,0,.266,1.429,1.729,'gate')
 }
 for(const x of [-w-1.27]){
    g.box(x,1.236,0,2.402,2.482,2.43,0xb9bcbf,'wall')
    g.box(x,2.508,0,2.831,.157,2.859,0x777f80,'trim')
    g.block(x,0,2.408,2.431,2.62,'gate')
    for(const s of [-1,1]){
       g.box(x,1.641,s*1.219,2.12,1.398,.095,0x627c7e,'glass')
       g.box(x,1.604,s*1.289,.068,1.455,.045,white)
    }
 }
 // The lattice folds against the southern post. Its extension follows
 // distance so that the lane is clear before a running avatar reaches it.
 foldingGate(g,a,4.556,6.558)
 g.at(5.066,0,0,()=>{
    g.box(0,1.346,0,.583,2.586,.15,0xe6e7e6,'stone')
    g.box(0,1.337,-.082,.627,2.632,.073,iron,'trim')
    const words=(txt,x,y,h,c)=>[...txt].forEach((v,i)=>g.sign(v,x,y-i*h,.091,c,c*1.012,{color:'#152642',font:'kai',weight:660,h:72,padding:.012}))
    words('北京联合大学',0,2.416,.223,.193)
    words('人工智能学院',-.092,1.085,.149,.121)
    words('机器人学院',.095,1.085,.175,.129)
    g.block(0,0,.636,.177,2.697,'gate')
    for(let i=0;i<4;i++){
       const k=i%2,y=i<2?1.614:1.191
       g.box(.829+.706*k,y,-.076,.691,.414,.049,k?0xdba785:0xc0a06e,'trim')
       for(let j=0;j<3;j++)g.box(.829+.706*k,y+.032-.041*j,-.049,j===0?.46:.269,.011,.009,0x885938,'solid',0,false)
    }
    for(let i=0;i<=14;i++)g.box(.374+.179*i,1.032,-.211,.027,2.019,.038,iron)
    for(let y of [.182,1.798])g.box(1.692,y,-.221,2.689,.054,.063,iron)
    g.block(1.692,-.196,2.685,.147,2.117,'fence')
 })
 const pole=6.824
 g.pole(pole,2.656,.224,.081,5.24,0x787d7c,'trim')
 g.box(pole,3.194,.314,.603,.69,.323,0x909798,'trim')
 g.block(pole,.224,.186,.216,5.2,'post')
 for(const s of [-1,1])g.beam(pole,4.179,.235,pole+s*.71,4.779,.235,.043,iron)
 g.light(pole,4.661,.287,32,10)
 g.at(4.736,2.784,.082,()=>{
    for(const s of [-1,1]){
       g.box(s*1.623,.632,0,.079,1.099,.094,0xf1be27)
       g.box(s*1.623,.14,0,.354,.097,.383,iron,'trim')
       g.box(0,.62+.496*s,0,3.32,.078,.088,0xf3bd17)
    }
    for(let j=0;j<6;j++){
       const lo=(j-3)*.527,f=j%2
       for(let k=0;k<4;k++){
          const u=f?3-k:k
          g.beam(lo+u*.13175,.14+k*.238,.016,lo+(u+(f?-1:1))*.13175,.14+(k+1)*.238,.016,.034,k===2||k===0?iron:0xf6bf1d)
       }
    }
    g.block(0,0,3.321,.133,1.16,'barrier')
 })
}
export function bulletin(g){
 // The photograph looking from the west gate toward the double shutter
 // shows two notice cases with shallow curved roofs opposite parking.
 for(let i=0;i<2;i++){
   const x=-30.13+i*7.634,z=-40.831
   g.at(x,z,0,()=>{
      for(let k of [-1,1])g.pole(k*2.338,1.166,0,.074,2.3,iron,'trim')
      g.box(0,1.59,0,4.744,1.615,.15,0xb0aaa0,'trim')
      for(let k=0;k<5;k++){
         const u=(k-2)*.894
         g.box(u,1.433,.091,.836,1.128,.057,0xe9ebe6,'stone')
         g.box(u,1.863,.136,.815,.116,.042,k%3?0xc56350:0x286196)
         for(let q=0;q<6;q++)g.box(u,1.691-.12*q,.132,.706,.029,.029,0x899290,'solid',0,false)
      }
      g.sign(i?'文化润校':'学术立校　人才强校',0,2.213,.114,3.674,.291,{color:'#a72926',h:65})
      for(let k=0;k<9;k++){
         const a=-.625+k*.156
         g.slopeBox(0,1.231+1.411*Math.cos(a),1.409*Math.sin(a),4.869,.043,.217,-.222*Math.sin(a),0x657d88,'trim',false)
      }
      g.block(0,0,4.809,.317,2.66,'bulletin')
      for(let j=-1;j<=1;j++)shrub(g,j*1.614,.49,-.753,1.209,.621,.897,0x496922)
   })
 }
}


export function foldingGate(g,a,limit,length,range=17.133){
 const moving=g.own(new T.BoxGeometry(1,1,1)),metal=g.own(new T.MeshStandardMaterial({color:0xbcbfc1,metalness:.42,roughness:.51}))
 const cage=new T.InstancedMesh(moving,metal,24*6+5)
 cage.frustumCulled=false
 cage.castShadow=true
 g.group.add(cage)
 const temp=new T.Object3D()
 const wx=a.x,wz=a.z,co=Math.cos(a.angle),si=Math.sin(a.angle)
 let prev=-1
 function rails(open){
   if(Math.abs(prev-open)<.0002)return
   prev=open
   const span=length-(length-.749)*open,k=span/23
   let j=0
   function bar(u,y,z,w,h,d,angle=0){
      temp.position.set(wx+u*co+z*si,y,wz+z*co-u*si)
      temp.rotation.set(0,a.angle,angle,'YXZ')
      temp.scale.set(w,h,d)
      temp.updateMatrix()
      cage.setMatrixAt(j++,temp.matrix)
   }
   for(let i=0;i<=23;i++){
      const u=limit-k*i
      bar(u,.853,0,.057,1.481,.152)
      bar(u,1.576,0,.087,.054,.195)
      bar(u,.109,0,.074,.11,.232)
      if(i>0)for(const f of [-1,1])bar(u+k*.5,.834,f*.108,.033,Math.hypot(k,1.211),.043,f*Math.atan2(k,1.211))
   }
   bar(limit-span-.106,.875,0,.235,1.566,.327)
   cage.instanceMatrix.needsUpdate=true
   cage.count=j
 }
 rails(0)
 g.tickers.push(()=>{
   const q=g.scenePlayer
   if(!q)return
   const s=Math.min(1,Math.max(0,(range-Math.hypot(q.x-wx,q.z-wz))/(range-4.9)))
   rails(s*s*(3-2*s))
 })
}
