import * as T from 'three'
import {PI,HALF,pick} from './math.js'
import {student,pose} from './people.js'
import {roomGuest} from './impact.js'
import {perform} from './poses.js'
import {radialTexture,decalMat,planeGeo} from './geometry.js'

const ivory=0xecebe4,orange=0xaa5c33,metal=0x8b9292,black=0x394348,oak=0xa25e3c,blue=0x303063
const palette=[0xefebe5,0xb9d4cb,0xe7e4d8,0xcae0ec,0x64737e,0xdbdaec,0x742f28,0xe5cfac,0x689a9a,0x455b75,0xeaeade,0xc3b195]
const titles=['散文','校本部手记','运动观察','空间阅读']
const station=(g,x,y,z,book,label,r=1.393)=>g.stations.push({...g.point(x,z),levelY:y,r,kind:'book',book,label})
function chair(g,x,y,z,s,modern=false){
 const frame=modern?black:oak
 g.box(x,y+.48,z,.462,.062,.453,modern?0x525659:0x9a5331)
 g.mark(x,z,.979,1.025,0,0x544939,y+.044)
 for(let k of [-1,1]){
    for(let j of [-1,1])g.box(x+k*.186,y+.253,z+j*.183,.046,.442,.047,frame)
    g.beam(x+k*.186,y+.436,z+s*.183,x+k*.201,y+.933,z+s*.261,.024,frame)
 }
 for(let i=0;i<(modern?7:4);i++){
    const d=i*(modern?.056:.098)
    g.box(x,y+.605+d,z+s*(.217+d*.155),.441,modern?.043:.052,.034,frame)
 }
 g.block(x,z,.469,.501,y+.976,'chair',0,y)
 const seat={...g.point(x,z),y:y+.511,levelY:y,angle:(s>0?PI:0)+g.origin.angle,kind:modern?'自习座位':'阅览椅'}
 g.seats.push(seat)
 return seat
}
function desk(g,x,y,z,{angle=0,n=3,modern=false,glass=false,plug=false,pc=false,tag=''}={}){
 const len=n*1.035,tone=modern?0xe5e4df:oak
 g.at(x,z,angle,()=>{
    g.box(0,y+.814,0,len,.064,1.119,tone,'trim')
    for(let j of [-1,1])for(let s of [-1,1])g.box(j*(len/2-.098),y+.414,s*.444,.074,.761,.078,modern?metal:oak)
    g.block(0,0,len,1.13,y+.846,'desk',0,y)
    g.mark(0,0,len+1.012,2.253,0,0x63584a,y+.044)
    if(glass||modern){
       const color=modern?0xbac1c0:0xd3e5ee
       g.box(0,y+1.105,0,len-.016,.524,.041,color,modern?'trim':g.railGlass,0,false)
       if(glass){
          g.box(0,y+1.313,0,len,.097,.046,blue)
          for(let side of [-1,1])g.sign('书香联大',0,y+1.313,side*.028,.391,.086,{h:62,spacing:.212},side>0?0:PI)
       }
       for(let k=1;k<n;k++){
          const a=(k/n-.5)*len
          g.box(a,y+1.106,0,.036,.524,1.117,color,modern?'trim':g.railGlass,0,false)
          if(glass)g.box(a,y+1.313,0,.039,.097,1.109,blue)
          for(let s of [-1,1])g.box(a,y+.863,.462*s,.044,.074,.072,metal)
       }
    }
    for(let i=0;i<n;i++)for(let s of [1,-1]){
       const x=len*((i+.5)/n-.5)
       const seat=chair(g,x,y,s*.821,s,modern)
       if(tag)seat.kind=tag+' '+(i*2+(s===1?1:2))+' 号座'
       if(modern){
          if(pc){
             const dx=x-.064,oz=s*.158
             g.box(dx,y+.901,oz,.251,.041,.147,black)
             g.box(dx,y+1.073,oz,.084,.368,.053,black)
             g.box(dx,y+1.21,oz,.511,.368,.052,black)
             g.box(dx,y+1.21,oz+s*.031,.478,.312,.019,0x477891,'bright')
             g.sign('馆藏检索',dx,y+1.235,oz+s*.044,.291,.059,{h:72},s>0?0:PI)
             g.box(dx,y+.865,s*.41,.398,.031,.143,black)
             g.oval(dx+.257,y+.876,s*.411,.034,.024,.058,black)
          }else{
             for(let k=0;k<4;k++)g.box(x-.411+k*.032,y+1.036,.216*s,.029,.37,.269,pick(palette,g.rand))
             g.pole(x+.351,y+1.103,s*.121,.014,.492,ivory)
             g.box(x+.246,y+1.351,s*.148,.233,.036,.039,ivory)
             const lamp=g.own(new T.MeshBasicMaterial({color:0xffedb5,toneMapped:false}))
             const glow=g.own(decalMat(g.lightDisc,{color:0xffe5a8,opacity:.473,blending:T.AdditiveBlending}))
             const tile=g.simple(planeGeo,glow,x,y+.85,s*.32,0,false)
             tile.rotation.x=-HALF;tile.scale.set(.83,.556,1)
             g.box(x+.07,y+1.35,s*.155,.368,.039,.085,0xffffff,lamp)
             tile.visible=false;lamp.color.set(0xb1b5b1)
             seat.lamp={lamp,tile}
          }
       }else if((i+(s+1)/2)%2===0){
          g.box(x-.087,y+.864,s*.254,.217,.03,.283,pick(palette,g.rand),'solid',.072)
          g.box(x-.087,y+.886,s*.254,.211,.014,.273,ivory,'solid',.072)
          g.box(x+.042,y+.856,s*.31,.014,.019,.181,black,'solid',-.283)
       }
       if(plug&&i===0)g.box(x+.303,y+.884,s*.111,.202,.062,.085,ivory)
    }
 })
}
// The dark red end, white shelf labels, steel uprights and red spine
// markers are drawn separately, not flattened into a poster.
function rack(g,x,y,z,len,label,id,short=false){
 const top=short?1.486:2.294,rows=short?4:6,dy=(top-.11)/rows
 g.at(x,z,0,()=>{
    g.box(0,y+top/2,0,len,top,.099,metal)
    for(let i=0;i<=rows;i++)g.box(0,y+.086+i*dy,0,len,.046,.709,0xb3b7b5,'trim')
    for(let s of [-1,1]){
       for(let i=0;i<rows;i++){
          const Y=y+.107+i*dy
          const n=Math.floor(len/.087)
          for(let j=0;j<n;j++){
            if(g.rand()<.07)continue
            const l=len/n,a=l*(j+.5-n/2),h=g.rand(.219,dy-.036)
            g.box(a,Y+h*.5,.178*s,l-.006,h,.247,pick(palette,g.rand),'solid',0,false)
            g.box(a,Y+.063,.303*s,l-.012,.051,.007,j%4===3?ivory:0xbb4142,'solid',0,false)
          }
       }
       const a=s*len*.5
       g.box(a,y+top*.5,0,.091,top+.061,.731,short?0xd4ac78:orange,'trim')
       g.box(a+s*.052,y+top-.363,0,.04,.441,.481,ivory)
       g.sign(label,a+s*.081,y+top-.363,0,.354,.219,{color:'#333b42'},s*HALF)
       station(g,a+s*.571,y,0,id,label+' 类 · 翻阅'+titles[id],1.223)
       for(let t=-1;t<=1;t++){
          station(g,t*len*.31,y,s*.721,id,'翻阅书架 · '+titles[id],1.044)
       }
    }
    g.block(0,0,len+.137,.718,y+top+.069,'shelf',0,y)
    g.mark(0,0,len+1.043,1.787,0,0x564944,y+.044)
 })
}
function archive(g){
 // The open-day photograph shows the light cellular frame in front of
 // the dark stone returns, immediately beside the stair.
 const x=11.409,z=8.389
 g.at(x,z,-HALF,()=>{
    for(let s of [-1,1]){
       g.box(3.593*s,1.955,0,2.315,3.904,.51,0x50504f,'stone')
       for(let i=1;i<=19;i++)g.box(s*3.593,i*.181,.261,2.304,.009,.016,0x413e3c,'solid',0,false)
       g.block(s*3.593,0,2.314,.529,3.922,'wall')
       g.box(1.749*s,1.214,.05,1.401,2.474,.128,0xe5e0ce)
       g.block(1.749*s,.048,1.402,.183,2.49,'glass')
       for(let j=0;j<4;j++)g.box(s*(1.159+j*.309),1.25,.119,.026,2.458,.043,ivory)
       g.box(1.091*s,1.123,.175,.042,.655,.041,metal)
    }
    for(let j=-7;j<=7;j++)g.box(j*.34,3.111,.033,.042,1.317,.194,ivory)
    for(let i=0;i<5;i++)g.box(0,2.466+i*.323,.033,4.896,.048,.192,ivory)
    g.box(0,3.306,.198,1.336,.433,.047,black)
    g.sign('藏书阁',0,3.314,.231,1.254,.349,{color:'gold',font:'kai',spacing:.221})
    g.block(0,0,4.898,.234,3.785,'lintel',0,2.455)
    g.tile(0,.186,5.043,.376,0x2c2826,'trim',.048)
    for(let j=-11;j<=11;j++)g.tile(j*.204,.311,.107,.054,0xe1bb43,'solid',.049)
 })
 g.tile(15.002,8.357,6.456,8.25,0xab805f,'trim',.042)
 for(let s of [-1,1]){
    const z=8.373+s*3.986
    g.box(15.092,1.892,z,6.868,3.831,.298,0xc39963)
    g.block(15.092,z,6.899,.342,3.91,'wall')
    const l=z-s*.251
    g.box(15.152,1.407,l,6.415,2.737,.261,0x775133)
    for(let i=0;i<7;i++){
       const y=.109+i*.437
       g.box(15.115,y,l-.165*s,6.381,.051,.407,0xdaad77)
       if(i===6)continue
       for(let k=0;k<43;k++){
          const a=12.1+k*.144
          g.box(a,y+.222,l-s*.167,.141,.359,.322,k%5?0x374452:0x4b565b)
          g.box(a,y+.286,l-s*.331,.066,.183,.012,0xd8c99c)
       }
    }
    for(let k=0;k<9;k++)g.box(12.056+k*.768,1.414,l-.183*s,.046,2.648,.415,0xd8ac79)
    for(let k of [-1,1])station(g,15+k*1.759,0,z-s*.996,k>0?3:0,'藏书阁 · 读游戏短篇')
 }
}

function ground(g){
 // Distribute the playable functions across the open ground floor.
 // The placement of the service desk and demo shelves is illustrative.
 g.at(-11.29,8.697,HALF,()=>{
   for(let s of [-1,1]){
      g.box(2.612*s,1.928,0,1.833,3.856,.571,0x6f7271,'stone')
      g.block(s*2.612,0,1.833,.571,3.908,'wall')
   }
   g.box(0,3.416,0,3.392,.858,.585,0x626765,'stone')
   g.sign('新书展示',0,3.379,.304,1.917,.409,{font:'kai'})
   g.box(-1.633,1.861,.131,.051,3.77,.242,ivory)
 })
 g.at(-10.989,17.268,HALF,()=>{
   g.box(0,1.889,0,4.31,3.917,.289,ivory)
   g.block(0,0,4.316,.294,3.931,'wall')
   g.box(0,2.011,.157,4.032,2.981,.13,0xb32e62)
   g.sign('书香联大',0,2.591,.227,2.315,.619,{font:'kai',color:'#f6efdf',spacing:.129})
   g.sign('读 书 月',0,1.754,.227,2.766,.532,{color:'#fff2db'})
   g.sign('北京联合大学图书馆',0,1.069,.227,2.569,.263,{color:'#fff6ef'})
 })
 g.at(-7.764,13.259,HALF,()=>{
   g.box(0,.576,0,5.598,1.04,.976,0xb4865e)
   g.box(0,1.126,0,5.697,.095,1.092,ivory)
   g.block(0,0,5.694,1.099,1.211,'desk')
   g.sign('借还服务',0,.652,.502,1.96,.536)
   for(let j of [-1,1]){
      const x=1.726*j
      g.box(x,1.377,-.154,.099,.279,.064,metal)
      g.box(x,1.564,-.169,.647,.387,.067,black)
      g.box(x,1.223,.228,.246,.084,.272,0x778b87)
   }
   station(g,0,0,.977,1,'借还服务 · 借阅校园读本',2.321)
 })
 archive(g)
 rack(g,-15.232,0,10.286,4.676,'新',0,true)
 rack(g,-15.232,0,6.427,4.676,'书',1,true)
 // Magazine area. Seat #4 faces the opening into the hall.
 for(const x of [-6.874,6.873]){
    desk(g,x,0,1.366,{n:3})
    desk(g,x,0,-2.464,{n:3})
    rack(g,x,0,-5.491,4.611,'刊',2,true)
 }
 for(const x of [-11.758,11.751])g.box(x,2.054,-1.707,1.048,4.106,1.093,0x919798,'stone')
 for(const x of [-11.758,11.751])g.block(x,-1.707,1.055,1.096,4.11,'column')
}
function westTables(g,y,j){
 // Views at 34.65 s / 36.15 s: parallel rows on the window side.
 const xs=[-9.92,-6.966,-1.986,1.192,7.453,10.18]
 for(let x of xs)desk(g,x,y,22.617,{n:3,angle:HALF,glass:j===1,tag:(j+1)+'F'})
 g.at(5.588,22.044,0,()=>{
    g.box(0,y+2.521,0,.902,5.036,.934,0xcfd3d2)
    g.block(0,0,.917,.936,y+5.102,'column',0,y)
    g.box(-.43,y+1.419,-.42,.179,2.79,.416,0x993b38)
    for(let j=0;j<2;j++)g.box(-.43,y+.691+1.338*j,-.635,.132,1.26,.038,0xc7c1b2)
 })
}
function alcove(g,y){
 // The single reading booth with a glazed door and round handle
 // beside the stacks in the video. Door operation is an interaction.
 g.at(9.373,-4.844,0,()=>{
    for(let s of [-1,1]){
       g.box(s*.746,y+1.248,0,.056,2.392,1.789,ivory)
       g.block(s*.746,0,.057,1.797,y+2.443,'booth',0,y)
    }
    g.box(0,y+2.424,0,1.58,.072,1.85,ivory)
    g.box(0,y+1.237,-.868,1.517,2.43,.066,ivory)
    g.block(0,-.868,1.557,.11,y+2.439,'booth',0,y)
    g.box(-.458,y+.839,0,.52,.069,1.193,ivory)
    g.block(-.458,0,.544,1.207,y+.86,'desk',0,y)
    g.box(0,y+2.279,.913,1.575,.295,.068,ivory)
    g.sign('单人自习',0,y+2.276,.956,.949,.201,{color:'#315557'})
    g.box(.003,y+2.391,.057,.452,.043,.541,0xfffff3,'bright')
    g.at(.196,0,-HALF,()=>{chair(g,0,y,.021,-1,true)})
    const seat=g.seats.at(-1)
    seat.kind='单人自习间'
    seat.booth=true
    station(g,-.135,y,1.328,1,'单人自习 · 入座阅读',1.204)
    Object.assign(g.stations.at(-1),{kind:'boothSeat',seat})
    const hinge=g.point(-.713,.863)
    const door=new T.Group()
    door.position.set(hinge.x,y+.063,hinge.z)
    g.group.add(door)
    function piece(x,y,z,w,h,d,m){
       const b=new T.Mesh(g.own(new T.BoxGeometry(w,h,d)),m)
       b.position.set(x,y,z);door.add(b)
    }
    const metal=g.own(new T.MeshStandardMaterial({color:0x737878,roughness:.45}))
    piece(.727,1.023,0,1.417,2.046,.035,g.railGlass)
    for(let x of [.022,1.447])piece(x,1.023,0,.036,2.079,.04,metal)
    for(let y of [.023,2.027])piece(.73,y,0,1.413,.047,.039,metal)
    piece(1.257,1.086,.04,.19,.038,.069,metal)
    g.booth={door,open:1,seat}
    door.rotation.y=-1.311
 })
}
export function fitOut(g,floors){
 g.lightDisc=g.own(radialTexture(.79))
 ground(g)
 const y=floors[1],v=floors[2]
 for(let f=1;f<3;f++){
    const Y=floors[f]
    westTables(g,Y,f)
    for(let z of [6.588,10.515,14.49])desk(g,-15.079,Y,z,{n:4,modern:true})
    for(let x of [11.759,15.57]){
       desk(g,x,Y,8.354,{angle:HALF,n:3,modern:true,pc:f===1})
    }
    const tags=f===1?['H','I','K']:['B','D','G']
    for(let i=0;i<3;i++){
       const z=-4.979+i*2.91
       rack(g,-8.381,Y,z,7.236,tags[i],i%4)
       rack(g,2.336,Y,z,6.981,f===1?tags[2-i]:['A','C','F'][i],(3-i)%4)
    }
    g.box(-1.726,Y+2.915,2.015,2.378,.443,.068,blue)
    g.sign(f===1?'二层　语言与文学':'三层　社会科学',-1.726,Y+2.919,2.055,2.183,.311,{h:96})
    for(let x of [-2.704,-.814])g.pole(x,Y+3.778,2.013,.011,1.587,metal)
 }
 alcove(g,y)
 rack(g,12.038,v,1.156,6.393,'E',2)
}
export function readers(g){
 const group=[]
 const seen=new Set()
 for(const id of [0,8,18,24,29,42,51,59,66,70,76,83,99,109,128,147]){
    const seat=g.seats[id]
    if(!seat||seat.booth||seen.has(seat))continue
    seen.add(seat);seat.taken=true
    const a=student({seed:871+id*29,seated:true})
    a.root.traverse(o=>{if(o.geometry)g.own(o.geometry)})
    a.root.scale.setScalar(.952)
    a.root.position.set(seat.x,seat.levelY+.064,seat.z)
    a.root.rotation.y=seat.angle-PI
    g.group.add(a.root)
    roomGuest(g,a)
    group.push(a)
 }
 const seated={elapsed:2}
 const tick=(t,game)=>{
    for(const [i,a] of group.entries()){
       const b=t+i*2.075
       pose(a,0,0,b)
       perform(a,'read',b,Infinity,seated)
       a.head.rotation.y=.093*Math.sin(b*.679)
    }
    const booth=g.booth
    booth.open+=((game?.life.seat?.target===booth.seat?0:1)-booth.open)*.127
    booth.door.rotation.y=-1.311*booth.open
 }
 tick(0)
 return tick
}

