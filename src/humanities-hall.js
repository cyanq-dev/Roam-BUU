import * as T from 'three'
import {PI,HALF,clamp} from './math.js'
import {fitOut,readers} from './humanities-reading.js'

// 05, local x south and z west. The zero datum is the entry landing
// (1.57 m in the exterior frame). See tools/atrium-solve.py. The playable
// area ends before the unseen stacks, offices and underground levels.
export const floors=[0,5.617,12.109]
const L=10.877,R=-10.875,W=18.938,E=4.178,top=17.024,X=18.574,Xn=-18.75,West=25.648,East=-6.61
const width=X-Xn,span=West-East,ivory=0xeeeeea,grey=0x959b9b,metal=0xa2a8a9,black=0x44454b
const a=14.411,b=16.48,c=18.55,start=14.352,end=20.034,landing=22.326
const mid=(x,z)=>(x+z)*.5
function nearest(y,list){return list.reduce((p,q)=>Math.abs(p-y)<Math.abs(q-y)?p:q)}
export function walkHeight(x,z,y){
 const feet=y-.061
 if(x>=a&&z>=start&&z<=landing){
    const t=clamp((z-start)/(end-start),0,1)
    const f=x<b?t*.5:1-t*.5
    // Same footprint at different levels. Choose the nearest tread of
    // this flight, never a stair on the next floor.
    return nearest(feet,[floors[1]*f,floors[1]+(floors[2]-floors[1])*f])+.061
 }
 return nearest(feet,floors)+.061
}
function stairs(g){
 // In the ground-level shot the flight rises west to a half-landing,
 // and returns to the east. The upper flight uses the same section.
 const run=end-start
 for(let i of [0,1]){
    const lo=floors[i],hi=floors[i+1],stepCount=i?20:18,half=(hi-lo)/2
    const dz=run/stepCount,dy=half/stepCount
    for(let j=0;j<2;j++){
       const x=j?mid(b,c):mid(a,b),y=lo+j*half,dir=j?-1:1,base=j?end:start
       const X1=j?b:a,X2=j?c:b
       for(let k=1;k<=stepCount;k++){
          const z=base+dir*dz*(k-.5),ey=y+k*dy
          g.box(x,ey-dy*.5-.044,z,X2-X1,dy+.131,dz+.005,k%2?0xc4c2bf:0xd6d3ce,'stone')
          g.box(x,ey+.02,z-dir*(dz/2-.026),X2-X1,.029,.05,0x6e7776)
       }
       g.slopeBox(x,y+half*.5-.244,mid(start,end),X2-X1,.157,run,dir*half,0xe9e8e0,'solid')
       for(const u of [X1+.035,X2-.035]){
          // Protect the side of each flight right up to its landing.
          for(let k=0;k<=stepCount;k++){
             const z=base+dir*dz*k,ey=y+dy*k
             g.pole(u,ey+.537,z,.013,1.133,black)
             if(k===stepCount)continue
             g.block(u,z+dir*dz/2,.071,dz+.002,ey+1.165,'railing',0,ey-.213)
          }
          g.beam(u,y+1.089,base,u,y+half+1.089,base+dir*run,.034,black)
          g.beam(u,y+.178,base,u,y+half+.178,base+dir*run,.019,black)
       }
       // The slab has a narrow diagonal stringer. Clearance above
       // walking level is determined by the next flight, not a solid box.
    }
    const m=mid(lo,hi)
    g.box(mid(a,c),m-.102,mid(end,landing),c-a,.273,landing-end,ivory)
    g.block(mid(a,c),mid(end,landing),c-a,landing-end,m-.191,'landing',0,m-.244)
    g.box(mid(a,c),m+.117,landing-.021,c-a,.269,.095,black)
    g.beam(a,m+1.109,landing-.016,c,m+1.109,landing-.016,.044,black)
    for(let j=0;j<=20;j++)g.pole(a+(c-a)*j/20,m+.595,landing-.01,.015,1.042,metal)
    g.box(a,m+.492,mid(end,landing),.073,1.03,landing-end,0xbfc6c4,g.railGlass)
    g.box(a,m+1.084,mid(end,landing),.079,.067,landing-end,black)
    g.sign('0'+(i+2)+' F',mid(a,c),m+1.985,landing-.101,1.091,.48,{color:'#ecf0df',bg:'#375758',font:'latin'},PI)
    g.box(mid(a,c),m+1.985,landing-.023,1.111,.504,.095,0x365552)
 }
 // No lateral shortcuts from the half-landings into adjacent rooms.
 g.block(a,mid(start,landing),.074,landing-start,top,'stairSide')
 g.block(mid(a,c),landing,c-a,.078,top,'stairSide')
 g.block(mid(b,c),start,c-b,.097,2.839,'underStair')
 g.block(mid(a,b),start,b-a,.14,top,'endStair',0,floors[2]-.1)
 g.box(mid(b,c),1.665,start+.066,c-b,3.313,.066,0xd9dcd9)
 g.box(mid(a,b),floors[2]+.58,start,b-a,1.155,.115,0xd2dddd,g.railGlass)
 g.box(mid(a,b),floors[2]+1.18,start,b-a,.052,.07,metal)
 for(let i=0;i<3;i++){
    const y=floors[i]+.035
    g.at(mid(a,b),start-.458,PI,()=>{
       if(i<2){
          g.box(0,y+.003,0,1.489,.018,.636,0xe6cf81)
          for(let k=-7;k<=7;k++)g.box(k*.095,y+.017,0,.033,.016,.489,0xb08f50)
       }
    })
    g.sign((i+1)+' F',18.411,y+1.717,start-.968,.96,.51,{bg:'#324948',color:'#faf6dd',font:'latin'},-HALF)
    g.box(18.491,y+1.717,start-.968,.097,.521,.979,0x384542)
 }
}
function railing(g,x,z,len,angle,y){
 g.at(x,z,angle,()=>{
    g.box(0,y+.713,0,len,1.111,.043,0xd7f0ed,g.railGlass,0,false)
    g.box(0,y+.121,0,len,.161,.123,metal,'trim')
    for(let h of [1.182,1.569])g.box(0,y+h,0,len,.041,.052,metal,'trim')
    const n=Math.round(len/1.58)
    for(let i=0;i<=n;i++){
       const x=len*(i/n-.5)
       g.box(x,y+.852,0,.031,1.438,.052,metal,'trim')
       for(let k of [.237,1.118])g.box(x,y+k,0,.084,.057,.072,grey)
    }
    g.block(0,0,len+.121,.21,y+1.62,'atrium',0,y-.061)
 })
}
function plates(g){
 // Floor plates leave the atrium and the south stairwell physically open.
 g.box(mid(Xn,X),-.042,mid(East,West),width,.155,span,0xd9d9d3,'trim')
 for(let k=-20;k<=18;k++)g.tile(k*.884,9.5,.005,31,0xadaead,'solid',.037)
 for(let j=-7;j<=28;j++)g.tile(-.158,j*.88,width-.113,.006,0xb4b6b4,'solid',.038)
 for(let q of [L-1.087,R+1.087])g.tile(q,mid(W,E),.772,W-E,0x687479,'trim',.041)
 for(let f=1;f<3;f++){
    const y=floors[f]
    function fill(x0,x1,z0,z1){
       const x=mid(x0,x1),z=mid(z0,z1)
       g.box(x,y-.314,z,x1-x0,.697,z1-z0,ivory)
       g.tile(x,z,x1-x0,z1-z0,0xe2e3de,'trim',y+.036)
       g.block(x,z,x1-x0,z1-z0,y-.211,'slab',0,y-.638)
    }
    fill(Xn,R,East,West)
    fill(R,L,W,West);fill(R,L,East,E)
    fill(L,a,East,West)
    fill(a,X,East,start);fill(a,X,landing,West)
    const fascia=(x,z,len,angle)=>{
      g.at(x,z,angle,()=>{
         g.box(0,y-.854,-.376,len,1.776,.804,ivory)
         g.block(0,-.357,len,.75,y-.009,'slab',0,y-1.736)
         g.box(0,y-.163,.054,len,.091,.079,0xb5b6b5)
         g.box(0,y-1.684,.06,len,.106,.118,0xd7d9d6)
         if(f===1)for(let j=-2;j<=2;j++)g.box(j*len/5,y-.802,.042,.941,.129,.032,0x747878)
      })
      railing(g,x,z,len,angle,y)
    }
    fascia(0,W,L-R,PI)
    fascia(0,E,L-R,0)
    fascia(L,mid(E,W),W-E,-HALF)
    fascia(R,mid(E,W),W-E,HALF)
 }
 // Full-height pillars and the stepped capitals below the skylight.
 for(let x of [4.4135,-4.8109]){
    const z=18.423
    g.box(x,top*.5,z,1.2187,top,1.131,grey,'trim')
    g.block(x,z,1.2187,1.131,top,'column')
    for(let i=0;i<4;i++)g.box(x,top+.107+i*.207,z,1.392+i*.253,.179,1.319+i*.252,ivory,'trim')
 }
 for(let z of [18.575,12.917,4.83]){
    g.box(R-.532,top/2,z,1.106,top,1.078,0xa7abab,'trim')
    g.block(R-.532,z,1.107,1.079,top,'column')
 }
 for(const z of [4.93,12.54]){
    g.box(L+.579,top/2,z,1.014,top,.926,grey,'trim')
    g.block(L+.579,z,1.014,.926,top,'column')
 }
 const y=floors[1]
 g.box(-.207,y+.652,18.61,7.967,1.108,.047,0xb73435)
 g.sign('建设国际知名、国内一流的高水平应用型大学',-.207,y+.657,18.581,7.84,.605,{padding:.041,spacing:.067,h:128},PI)
}

function windowGrid(g,x,y,z,width,height,count,blind=false){
 g.box(x,y,z,width,height,.092,0xe1f0ef,'bright',0,false)
 for(let i=0;i<=count;i++)g.box(x+width*(i/count-.5),y,z+.075,.086,height,.087,0x697373)
 for(let s of [-1,1])for(let f of [.5,.213])g.box(x,y+s*f*height,z+.065,width,.073,.135,0x677376)
 if(!blind)return
 const span=width/count
 for(let i=0;i<count-blind+1;i++){
    const X=x+span*(i+.5-count*.5),len=height*(i%3===1?.851:.674)
    g.box(X,y+(height-len)*.5,z+.134,span-.067,len,.044,0xc4c2bc,'trim')
    g.box(X,y+height*.5-len,z+.159,span,.075,.064,0x7b8183)
    for(let j=0;j<19;j++)g.box(X,y+height*.5-len*(j/19),z+.16,span-.123,.012,.015,0xa9a9a5,'solid',0,false)
 }
}
function roof(g){
 // Skylight and the recesses along its four sides.
 g.box(0,top+2.022,mid(W,E),L-R+.45,.094,W-E+.41,0xeaefea,'bright')
 for(let i=-12;i<=12;i++)g.box(i*.856,top+1.796,mid(W,E),.076,.189,W-E,ivory)
 for(let j=0;j<=7;j++)g.box(0,top+1.815,E+(W-E)*j/7,L-R,.226,.156,0xe4e9e9)
 for(let side of [-1,1]){
    g.box(side*10.9,top+.89,mid(W,E),.134,2.14,W-E,ivory)
    g.box(side*14.812,top+.049,mid(West,East),7.918,.096,span,ivory)
 }
 for(let z of [W,E])g.box(0,top+.898,z,L-R,2.098,.136,ivory)
 for(const [u,v] of [[East,E],[W,West]])g.box(0,top+.049,mid(u,v),L-R,.099,v-u,ivory)
 for(let i=0;i<=2;i++){
    const y=i===2?top:floors[i+1]-.702
    for(let x of [-15.817,-12.54,12.274,16.62])for(let j=0;j<8;j++){
       const z=East+2.376+j*3.966
       if(x>=a&&z>start&&z<landing)continue
       g.box(x,y-.035,z,.564,.069,.922,metal)
       for(let k of [-1,0,1])g.box(x+k*.155,y-.078,z,.094,.037,.785,0xf9fff9,'bright')
    }
    for(let x of [-9,-6,-3,0,3,6,9])for(let z of [21.648,23.7,1.36,-2.41]){
       g.pole(x,y-.435,z,.012,.872,metal)
       g.pole(x,y-.867,z,.237,.065,ivory)
       g.pole(x,y-.895,z,.224,.021,0xf9fff0,'bright')
    }
 }
}
function exterior(g){
 g.box(mid(Xn,X),top/2,West+.128,width,top,.235,ivory)
 g.box(mid(Xn,X),top/2,East-.128,width,top,.235,ivory)
 for(let x of [Xn,X]){
    g.box(x+(x>0?.101:-.101),top/2,mid(East,West),.197,top,span,ivory)
 }
 for(let f=0;f<3;f++){
    const y=floors[f]
    g.at(0,West,PI,()=>{
       if(f===0){
          for(let s of [-1,1]){
             windowGrid(g,s*9.864,2.246,.035,8.926,4.286,7)
             g.box(s*5.169,2.023,.173,.513,4.069,.529,grey,'trim')
             g.block(s*5.169,.179,.512,.539,4.069,'column')
          }
          for(let k=0;k<4;k++){
             const x=(k-1.5)*2.38
             g.box(x,2.139,.018,2.35,4.063,.237,metal)
             g.box(x,3.426,.186,2.256,1.239,.138,0xdde4e5,'bright')
             for(let s of [-1,1]){
               g.box(x+s*.589,1.437,.172,1.083,2.59,.115,0xc4d1d4,'bright')
               g.box(x+s*.185,1.143,.261,.043,.738,.084,black)
             }
          }
          g.sign('出口   EXIT',0,3.164,.286,1.617,.332,{bg:'#20614b'})
       }else{
          const slots=f===1?[[-13.287,-6.994,1],[6.882,13.224,2]]:[[-6.156,.225,2],[6.882,13.224,1]]
          for(const [a,b,sh] of slots)windowGrid(g,-mid(a,b),y+2.676,.088,b-a,4.977,4,sh)
          for(let i of [-10.62,-4.138,.46,4.894,10.936]){
             g.box(i,y+.458,.136,1.597,.71,.28,0xe2e2db)
             for(let j=-8;j<=8;j++)g.box(i+j*.087,y+.447,.285,.022,.526,.028,0xb5b6b2,'solid',0,false)
          }
       }
    })
    g.at(Xn,0,HALF,()=>{
        for(let j of [6.85,12.61])windowGrid(g,-j,y+(f?2.655:2.074),.031,4.96,f?4.436:3.791,4,f?2:0)
        g.box(-18.223,y+1.299,.063,1.923,2.62,.119,0xb2bcb7)
        g.box(-18.223,y+2.838,.134,.503,.177,.082,0x13523b)
        for(let s of [-1,1]){
           g.box(-18.223+s*.445,y+1.263,.151,.827,2.452,.078,0x718285)
           g.box(-18.223+s*.105,y+.886,.239,.048,.494,.118,metal)
        }
    })
    for(const u of [X,Xn]){
       g.at(u,0,u>0?-HALF:HALF,()=>{
          for(let j of [-.92,7.04])windowGrid(g,(u>0?1:-1)*j,y+(f?2.663:2.194),.032,5.662,f?4.432:3.542,4,2)
       })
    }
    if(f>0){
       for(let x of [13.39,-13.46]){
          g.at(x,22.181,x>0?-HALF:HALF,()=>{
            g.box(0,y+2.526,0,6.761,5.021,.229,ivory)
            g.box(.407,y+1.306,.154,1.584,2.609,.143,0x594434)
            g.box(.436,y+1.259,.254,1.321,2.451,.053,0x7d563f)
            g.box(.982,y+1.089,.302,.159,.042,.068,metal)
            g.block(0,0,6.76,.344,y+5.08,'wall',0,y)
          })
       }
    }
 }
}
function wordWall(g){
 // Cream relief tiles, with a game selection of characters from the
 // inscriptions visible on the east wall above the hall.
 const mat=g.own(new T.MeshStandardMaterial({color:0xe6d7c0,roughness:.72}))
 const words=['天人和學而習','以文化人育德','書香聯大學子','知行合一諸善','海納百川求實','學而不厭進取','自強不息求真','文理共融創新']
 g.box(.125,9.294,E-.132,7.207,15.175,.41,0xd7c6aa)
 g.block(.125,E-.132,7.227,.422,16.941,'wall',0,1.64)
 for(let i=0;i<=67;i++)g.box(-3.414+i*.106,9.278,E+.081,.018,15.166,.011,0xc2b399,'solid',0,false)
 for(const [j,s] of words.entries())for(let i=0;i<6;i++){
    const x=(i-2.5)*1.139+.08,y=3.26+1.75*j+(i%2?.44:-.167),r=g.rand(1,1.48),d=g.rand(.074,.173)
    g.box(x,y,.075+E+d/2,1.093,r,d,0xffffff,mat)
    const txt=s[i]
    g.sign(txt,x+.027,y-.036,.083+E+d,.952,.964,{font:'kai',color:'#a18e72'})
    g.sign(txt,x,y,.094+E+d,.952,.964,{font:'kai',color:'#faf0d9'})
 }
}
export function atrium(g){
 g.plan.bounds={x:mid(Xn,X),z:mid(East,West),w:width-.102,d:span-.124}
 g.plan.walkHeight=walkHeight
 g.plan.indoorTop=top
 g.railGlass=g.own(new T.MeshStandardMaterial({roughness:.25,metalness:.048,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide}))
 plates(g)
 stairs(g)
 roof(g)
 exterior(g)
 wordWall(g)
 fitOut(g,floors)
 const lunch=readers(g)
 const lens=p=>{
    if(p.y>11.7&&Math.hypot(p.x+6.002,p.z-3.498)<2.45)return {
       pos:{x:-5.999,y:13.837,z:4.326},yaw:2.924,pitch:.1143,fov:47.17
    }
    return null
 }
 return {doorDirectory:'humanities',lunch,lens,spawn:{x:.39,z:23.779,yaw:-.079},title:'人文馆 · 中庭',task:'借阅与自习',hint:'沿右侧楼梯上楼 · F 馆内导览',welcome:'右手边是藏书阁和折返楼梯。按 F 选择参观位置，退格键出馆。'}
}

