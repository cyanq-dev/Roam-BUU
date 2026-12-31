import * as T from 'three'
import {Brush} from './geometry.js'
import {Collision} from './physics.js'
import {PI,HALF,pick} from './math.js'
import {CAMPUSES} from './places.js'
import {byHall} from './beiyuan-hall.js'
import {teacherDining} from './teacher-meal.js'
import {fifthDining} from './by-dining.js'
import {marketSpace} from './by-market.js'
import {robotHall} from './robot-hall.js'
import {robotClass} from './robot-class.js'
import {atrium} from './humanities-hall.js'
import {congyou} from './congyou.js'
import {robotLibrary} from './robot-library.js'
import {workshop} from './maker.js'
import {commerceStudio} from './commerce-studio.js'
import {classroomLab,terminal} from './teach-spaces.js'
import {installBoard} from './blackboard.js'
import {touchStation,campusMeals,steppedClass} from './special-rooms.js'
import {theatreRoom} from './theatre.js'
import {readingArea} from './reading-room.js'
import {classroomWindow} from './lecture-window.js'
import {corridor} from './lecture.js'

const chalk=0x2c594c,warm=0xb88856,dark=0x324349,oak=0x845b3e,stone=0xcccbc6
const palette=[0xa04738,0x234964,0x795138,0x497064,0x8a996b,0xe6d1ae,0xbb9940,0x64536c]
function table(g,x,z,len,depth,color){
  g.box(x,.825,z,len,.086,depth,color,'solid')
  for(const s of [-1,1])for(const side of [-1,1])g.box(x+s*(len/2-.12),.419,z+side*(depth*.5-.086),.066,.836,.073,dark)
  g.mark(x,z,len*1.66,depth*2.9)
  g.block(x,z,len,depth,.864,'desk')
}
function chair(g,x,z,side,color){
  g.box(x,.476,z,.48,.095,.47,color)
  for(const s of [-1,1])for(const j of [-1,1])g.box(x+s*.194,.252,z+j*.185,.038,.503,.039,dark)
  for(const s of [-1,1])g.box(x+s*.191,.69,z+side*.194,.047,.46,.041,dark)
  g.box(x,.85,z+side*.21,.46,.21,.051,color)
  g.block(x,z,.49,.49,.96,'chair')
  g.seats.push({x,z,angle:side>0?PI:0,y:.524,kind:'座位'})
}
function library(g,d){
  const catalog={braille:['医','乐','文','艺'],natural:['O','Q','R','T'],social:['B','D','F','G'],fiction:['H','I','H','I'],study:['研','习','阅','读']}
  const finish=({natural:0x577e76,social:0xac7a4d,fiction:0x61413e,study:0x9daba7})[d.area]??(d.area==='newBooks'?0xf3c451:d.area==='news'?0xd8d3c2:d.area==='archive'?0x855d40:oak)
  for(let i=0;i<4;i++){
    const x=-8.9+i*3.12,z=-4.4
    g.stations.push({x,z:-1.33,r:1.86,kind:'book',book:i,label:'翻阅书架 · '+['散文','校本部手记','运动观察','空间阅读'][i]})
    for(const s of [-1,1])for(let k=0;k<4;k++)g.stations.push({x:x+s*.711,z:-2.28-k*1.43,r:1.5,kind:'book',book:i,label:'翻阅书架 · '+['散文','校本部手记','运动观察','空间阅读'][i]})
    g.box(x,1.43,z,.67,2.86,5.81,finish)
    for(const side of [-1,1])for(let k=0;k<6;k++){
       const y=.13+k*.43
       g.box(x+side*.19,y,z,.81,.056,5.8,d.area?finish:warm)
       for(let j=0;j<48;j++){
         const h=g.rand(.23,.39)
         g.box(x+side*.41,y+h*.5+.025,z+(j-23.5)*.117,.26,h,.104,pick(palette,g.rand),'solid',0,false)
       }
    }
    g.box(x,2.12,z+2.94,.59,.48,.05,dark)
    g.sign((catalog[d.area]??(d.area==='news'?['报','刊','C','F']:d.area==='general'?['I','G','O','T']:d.area==='archive'?['特','藏','北','京']:['I','K','G','H']))[i],x,2.13,z+2.974,.29,.335)
    g.block(x,z,1.25,5.86,2.89,'shelf')
  }
  for(const x of [-6,.15,6.25])for(const z of [1.52,5.57]){
    if(d.area==='braille'&&x===.15&&z>4)continue
    table(g,x,z,4.64,1.31,warm)
    for(const s of [-1,1])for(let i=-1;i<=1;i++)chair(g,x+i*1.4,z+.86*s,s,0x675a42)
    for(const j of [-1,1]){
       g.box(x+j*1.26,.894,z-.26,.29,.047,.35,pick(palette,g.rand),'solid',.25)
       g.pole(x+j*1.68,1.142,z,.018,.58,0x887354)
       g.box(x+j*1.68,1.437,z,.48,.098,.149,0x236353)
       g.box(x+j*1.68,1.39,z,.431,.029,.117,0xfff4c2,'light')
    }
  }
  if(d.area==='braille')touchStation(g,table)
  g.box(5.48,.64,-5.93,6.4,1.27,1.48,oak)
  g.box(5.48,1.324,-5.93,6.52,.097,1.56,0xe4ded4)
  g.block(5.48,-5.93,6.46,1.53,1.39,'desk')
  g.stations.push({x:5.48,z:-5.1,r:3.1,kind:'book',book:1,label:'借阅校园读本'})
  g.sign('借还服务',5.48,.783,-5.169,2.5,.59,{color:'#f6e5c5',spacing:.2})
  g.sign(d.title||'北京联合大学图书馆',4.98,3.07,-8.86,7.43,.993,{font:'kai',color:'#70523a',spacing:.137})
  g.sign('BEIJING  UNION  UNIVERSITY   ·   LIBRARY',4.98,2.28,-8.864,7.15,.31,{font:'latin',color:'#826348'})
}
function classroom(g,door){
  for(const x of [-6.3,0,6.3])for(let k=0;k<6;k++){
    const z=-4.51+1.93*k
    table(g,x,z,4.49,.64,0xd2b482)
    g.box(x,.61,z-.24,4.37,.34,.092,0x4e7095)
    for(const offset of [-1.43,0,1.43])chair(g,x+offset,z+.58,1,0x366496)
    if(g.rand()<.64)g.box(x+g.rand(-1.83,1.71),.885,z,.253,.042,.31,pick(palette,g.rand),'solid',.2)
  }
  g.box(0,2.48,-8.84,15.2,2.88,.13,dark)
  g.box(0,2.47,-8.75,15,2.72,.078,chalk)
  g.box(0,2.52,-8.68,5.23,2.73,.11,0xe6ebec)
  g.sign('北 京 联 合 大 学',0,2.82,-8.614,4.3,.66,{color:'#144673',font:'kai'})
  g.sign('BEIJING UNION UNIVERSITY',0,2.22,-8.614,3.7,.245,{color:'#396185',font:'latin'})

  g.sign('y = sin x',4.56,2.92,-8.68,2.41,.57,{font:'latin'})
  for(let i=0;i<60;i++)g.box(3.13+i*.066,2.07+Math.sin(i*.18)*.42,-8.67,.077,.048,.03,0xfbfbdf)
  g.box(-.07,.615,-6.88,3.82,1.23,1.15,oak)
  g.box(0,1.23,-6.88,4,.13,1.31,warm)
  g.block(0,-6.88,3.96,1.3,1.32,'desk')
  for(const x of [-1.56,0,1.56])g.stations.push({x,z:-6.04,r:1.89,kind:'quiz',label:'参加随堂小测'})
  installBoard(g,g.campusName+' · '+door.name,-5.036,2.458,-8.681,4.744,2.61,{x:-4.315,z:-7.856,r:2.417})
}
function cafeteria(g){
 const meals=['油泼面','煎饼','米线','热干面']
 g.box(0,1.98,-6.99,20,4.13,3.3,0xd3cfb9,'wall')
 for(let j=0;j<4;j++){
   const x=(j-1.5)*4.89
   g.stations.push({x,z:-4.32,r:2.97,kind:'meal',name:meals[j],label:'点一份'+meals[j]})
   g.box(x,1.7,-5.25,4.49,1.67,.32,0x524e4b)
   g.box(x,1.08,-5.06,4.55,1.19,.71,0xa6aea8,'trim')
   g.box(x,1.234,-4.803,4.67,.092,.86,0xdfe3da)
   g.box(x,3.34,-5.15,4.78,1.276,.312,[0x1b514e,0xad522e,0xd69444,0x2d587d][j])
   g.sign('0'+(j+1)+'    '+meals[j],x,3.384,-4.94,3.31,.76)
   for(let k=0;k<6;k++){
     g.box(x+(k-2.5)*.686,1.35,-4.81,.644,.111,.43,0xdeebef,'trim')
     for(let i=0;i<7;i++)g.oval(x+(k-2.5)*.686+g.rand(-.25,.25),1.416,-4.77+g.rand(-.139,.139),.128,.069,.089,pick([0xea9f3f,0x9e502e,0x749542,0xeee5dc],g.rand))
   }
 }
 g.block(0,-6.71,20,4.59,4.25,'counter')
 if(g.campusName==='蒲黄榆')return campusMeals(g,table)
 for(const x of [-6.87,0,6.87])for(const z of [-.94,2.5,5.94]){
   table(g,x,z,3.84,1.19,0xe8dbb2)
   for(const s of [-1,1])for(const a of [-1,0,1])chair(g,x+a*1.16,z+.867*s,s,s<0?0x2d877a:0xd87f3e)
 }
}

const silver=0xb5c1c4
function coffee(g){
 const menu=['拿铁','手冲咖啡','热红茶']
 for(const s of [-1,1])for(let i=0;i<3;i++){
   const x=s*(4.34+i%2*2),z=-.17+i*3.15
   table(g,x,z,2.3,1.07,0xbd8e58)
   for(const side of [-1,1])for(const v of [-1,1])chair(g,x+v*.557,z+side*.83,side,0x356764)
   g.pole(x,1.013,z,.064,.313,0xe5dfc8)
   for(let k=0;k<5;k++){
      const a=k*2.37
      g.beam(x,1.1,z,x+Math.sin(a)*.143,1.34,z+Math.cos(a)*.141,.009,0x30563b)
      g.oval(x+Math.sin(a)*.143,1.34,z+Math.cos(a)*.141,.063,.087,.069,k===4?0xf4c773:0xc66844)
   }
 }
 g.box(0,.583,-4.81,14,1.142,1.37,0x6b412f)
 g.box(0,1.176,-4.81,14.182,.132,1.57,0xebe2cf)
 for(let i=-64;i<=64;i++)g.box(i*.106,.661,-4.115,.061,.886,.067,0xad7952)
 g.block(0,-6.5,20,4.96,3,'counter')
 g.box(0,2.393,-8.817,19.94,4.823,.175,0x255351)
 for(let i=0;i<3;i++){
   const x=(i-1)*4.79
   g.stations.push({x,z:-3.937,r:2.93,kind:'drink',name:menu[i],label:'点一杯'+menu[i]})
   g.box(x,2.886,-8.61,4.56,1.91,.127,0x193330)
   g.sign(menu[i],x,3.138,-8.519,2.59,.789,{font:'pen',color:'#fff8df'})
   g.sign(['Caffè Latte','Pour Over','Black Tea'][i],x,2.383,-8.519,2.63,.33,{font:'latin',weight:400,color:'#ffc88b'})
   g.box(x+.61,1.578,-4.87,1.251,.664,.562,0x303333,'trim')
   g.box(x+.61,1.831,-4.515,1.292,.214,.143,silver)
   for(const k of [-1,0,1]){
     g.pole(x+.61+k*.37,1.621,-4.493,.067,.21,0x2d2825)
     g.pole(x+.61+k*.37,1.374,-4.397,.103,.243,0xf2e4c7)
     g.pole(x+.61+k*.37,1.418,-4.397,.105,.093,0x367362)
   }
   for(let j=0;j<4;j++){
     g.pole(x-1.05-j*.27,1.467,-4.76,.106,.418,0xc08b5a)
     g.pole(x-1.05-j*.27,1.684,-4.76,.109,.061,0x343a37)
   }
   g.pole(x,3.83,-4.07,.02,1.965,dark)
   g.pole(x,2.973,-4.07,.379,.364,0xa16639,'solid',.08)
   g.oval(x,2.834,-4.07,.141,.105,.141,0xffe6b7,'bright')
 }
}
// A single, clearly identified classroom exercise in the area of the bay
// read from the plan. Desks are gameplay props, not a furniture survey.
function studyHall(g,j,campus){
 const w=j.d-.2,d=j.w-.2,x=w/2,z=d/2,h=3.34
 g.plan.bounds={x:0,z:0,w:w-.22,d:d-.22}
 classroomWindow(g,j,campus,x,d)
 g.tile(0,0,w,d,0xc7c4b6,'pave',.046)
 for(let j=-4;j<=4;j++){
    if(Math.abs(j*.82)<z-.126)g.tile(0,j*.82,w-.225,.008,0x9b978c,'pave',.047)
    if(Math.abs(j*.82)<x-.126)g.tile(j*.82,0,.008,d-.225,0x9b978c,'pave',.047)
 }
 g.box(0,h,0,w+.1,.187,d+.1,0xefece3)
 for(const s of [-1,1]){
    g.box(0,h/2,z*s,w,h,.218,0xe8e3d6,'wall')
    if(s>0)g.box(x*s,h/2,0,.218,h,d,0xe6e3d8,'wall')
    g.box(0,.14,z*s-s*.117,w,.233,.038,0x736965)
    g.box(x*s-s*.12,.14,0,.042,.22,d,0x706f68)
    for(const k of [-1,1]){
       g.box(x*.53*s,3.206,z*k*.503,1.44,.098,.409,silver)
       g.box(x*.53*s,3.154,z*k*.503,1.3,.027,.35,0xfffaec,'bright')
    }
 }
 for(let i=-6;i<=6;i++){
    if(Math.abs(i*.605)<x-.1)g.box(i*.605,h-.098,0,.017,.019,d-.18,0xaba99e)
    if(Math.abs(i*.605)<z-.1)g.box(0,h-.098,i*.605,w-.18,.019,.019,0xaba99e)
 }
 g.box(0,1.96,-z+.123,w*.78,1.941,.115,slate)
 g.box(0,1.96,-z+.187,w*.755,1.8,.094,chalk)

 g.box(0,1.003,-z+.28,w*.78,.072,.17,silver)
 // The doorway faces the campus wall across the room. A separate
 // transition leads back to the numbered station in the main corridor.
 g.at(x,z-1.109,-HALF,()=>{
    g.box(0,1.289,.135,1.479,2.51,.18,slate)
    g.box(0,1.206,.243,1.305,2.28,.057,warm)
    g.box(0,1.813,.282,.812,.789,.053,0x567179)
    g.box(-.46,1.065,.334,.207,.047,.048,dark)
    g.sign(String(j.number),0,2.776,.141,.74,.32,{bg:'#27658a'})
 })
 g.box(0,.61,-z+.878,1.878,1.21,.626,oak)
 g.box(0,1.223,-z+.877,1.97,.081,.734,warm)
 g.block(0,-z+.877,1.94,.756,1.25,'desk')
 g.stations.push({x:0,z:-z+1.343,r:1.965,kind:'quiz',label:'参加随堂小测'})
 const writing=Math.min(w*.338,2.14)
 installBoard(g,'7A · '+j.number+' 教室',0,1.971,-z+.262,Math.min(5.28,w*.742),1.756,{x:-writing,z:-z+.733,r:1.89})
 g.stations.push({x:writing,z:-z+.733,r:1.89,kind:'write',label:'在黑板上写字'})
 for(let row=0;row<4;row++){
    const v=-z+2.957+row*(d-5.2)/3
    for(const s of [-1,1]){
      const cx=x*s*.487,wide=(w-2.91)*.5
      table(g,cx,v,wide,.466,0xddc6a3)
      g.box(cx,.578,v-.204,wide-.06,.41,.057,0x726355)
      g.box(cx,.817,v+.231,wide,.051,.014,0xac8e72)
      g.box(cx,.844,v+.233,wide,.006,.016,0xf4dfbd)
      g.box(cx,.692,v+.06,wide-.11,.026,.298,0x6d6058)
      g.box(cx,.727,v+.201,wide-.11,.055,.015,0x62574e)
      const n=wide>2.28?3:2
      for(let i=0;i<n;i++){
         const at=cx+((i+.5)/n-.5)*wide
         chair(g,at,v+.483,1,0x473d39)
          for(const dir of [-1,1])g.mark(at+dir*.194,v+.671,.186,.18,0,0x21160d,.054)
         g.beam(at-.249,.971,v+.68,at+.249,.971,v+.68,.043,0x413b38)
         for(const dir of [-1,1])g.oval(at+dir*.236,.971,v+.68,.048,.054,.055,0x302c2c)
      }
    }
 }
 return {spawn:{x:x-.741,z:z-.692,yaw:-.86},task:'随堂小测',hint:'讲台前答题 · 两侧写板书 · 靠窗按 E 拉窗帘',title:'7A　'+j.number+' 教室',welcome:'在讲台两侧按 E 写板书，正前方按 E 答题。'}
}
const slate=0x53626b
function activitySpace(g,door){
 if(g.campusName==='北四环'&&door.kind==='library')return atrium(g)
 if(door.area==='congyou')return congyou(g,CAMPUSES.map(v=>v.name))
 if(g.campusName==='外馆斜街'&&door.kind==='canteen')return teacherDining(g)
 if(g.campusName==='北苑'&&door.kind==='canteen')return fifthDining(g)
 if(door.kind==='market')return marketSpace(g)
 if(door.kind==='byHall')return byHall(g,CAMPUSES.map(c=>c.name))
 if(g.campusName==='工体北路'&&door.kind==='class')return robotClass(g,chair)
 if(door.area==='hall6')return robotHall(g)
 if(door.directory==='robot')return robotLibrary(g,door,table,chair)
 if(door.roomNumber==='305')return commerceStudio(g,table,chair,CAMPUSES.map(v=>v.name))
 if(door.area==='specialHall')return theatreRoom(g,true)
 if(door.kind==='theatre')return theatreRoom(g)
 const cls=door.kind==='class',lib=door.kind==='library'||door.kind==='reading',cafe=door.kind==='cafe'
 const h=4.92
 g.tile(0,0,20.5,18.5,cafe?0xc6ad89:0xe8e7dd,'pave',.04)
 g.box(0,h,0,20.8,.28,18.8,0xf0eee4)
 for(const s of [-1,1]){
   g.box(0,h*.5,9.1*s,20.5,h,.27,0xe9e6dd,'wall')
   g.box(0,.16,8.932*s,20,.28,.14,0x706961)
   g.box(10*s,.53,0,.25,1.07,18.2,stone,'wall')
   g.box(10*s,4.46,0,.25,.877,18.2,0xe3e1d8)
   // Diffusing glass avoids inventing a second set of buildings outside.
   g.box(10.039*s,2.512,0,.029,2.978,18.3,0xc9d8dc,'bright',0,false)
   for(let j=0;j<=12;j++){
     const z=j*1.5-9
     g.box(10*s,2.51,z,.131,3.07,.093,0xe1e5df)
     if(j%4===0)g.box(9.896*s,h*.5,z,.49,h,.41,0xdddcd7)
   }
   for(const y of [1.06,3.39,4.01])g.box(10*s,y,0,.17,.09,18,silver)
   g.box(9.846*s,1.04,0,.32,.082,17.86,0xf4f5ec)
   for(let i=0;i<=12;i++)g.box(9.923*s,3.933-i*.039,0,.099,.023,18,0xbac5bf)
 }
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
   g.box(i*3.9,4.68,j*5.2,1.94,.14,.41,0xb8bdc1)
   g.box(i*3.9,4.591,j*5.2,1.83,.066,.34,0xfff9e7,'bright')
 }
 g.box(0,1.44,8.89,3.29,2.9,.17,dark)
 for(let s of [-1,1]){
    g.box(.782*s,1.42,8.77,1.49,2.8,.09,warm)
    g.box(.781*s,1.91,8.712,.93,.963,.04,0x628392,'glass')
    g.box(.17*s,1.13,8.632,.051,.54,.088,dark)
 }
 g.sign('安全出口   EXIT',0,3.16,8.91,2.29,.477,{bg:'#166449'},PI)
 if(door.kind==='maker')return workshop(g,table,chair)
 if(door.kind==='reading')return readingArea(g,table,chair)
 if(door.area==='terminal')return terminal(g,door,table,chair)
 if(door.area==='exercise210')return steppedClass(g,door,table)
 if(cls&&door.directory==='teacher')return classroomLab(g,door,table)
 if(cls)classroom(g,door)
 else if(lib)library(g,door)
 else if(cafe)coffee(g)
 else cafeteria(g)
 const task=door.area==='braille'?'六点练习':cls?'随堂小测':lib?'借阅和自习':cafe?'点一杯咖啡':'食堂午餐'
 const hint=door.area==='braille'?'正前方的绿牌桌按 E 练习六点排列':cls?'讲台正面答题，左侧写板书':lib?'靠近书架读书，靠近座位坐下':'去窗口按 E 点单，再找地方坐下'
 return {spawn:{x:0,z:7.56,yaw:cls?-.27:lib?.11:.014},title:door.title?door.level+' · '+door.title:null,task,hint:'陈设示意 · '+hint+(door.directory?' · F 换层':''),welcome:hint}
}
export function makeRoom(stage,door,index,options={}){
 const plan={id:'inside',seed:1557+index,name:door.name,bounds:{x:0,z:0,w:19.67,d:17.83},areas:[],buildings:[],roads:[],sports:[],trees:[],planted:[],extras:[],vehicles:[],races:[],stops:[]}
 const g=new Brush(stage,plan)
 g.stations=[]
 g.campusName=CAMPUSES[index].name
 const details=options.classroom?studyHall(g,options.classroom,options.campus):door.roomPlan==='07A'?corridor(g,door,options.level||1):activitySpace(g,door)
 g.flush()
 const lamp=new T.HemisphereLight(0xfff5e3,0xf0d6ad,details.doorDirectory?.621:door.area==='congyou'?.989:1.57)
 g.group.add(lamp)
 for(const s of [-1,1])for(const a of [1,0]){
    const p=plan.bounds
    // Include walls in the camera query too, not just the player's bounds.
    const w=a?p.w:1,d=a?1:p.d
    g.blocks.push({x:p.x+(!a?s*(p.w+1)/2:0),z:p.z+(a?s*(p.d+1)/2:0),w,d,h:plan.indoorTop||5.1,tag:'inside',angle:0,bottom:0})
 }
 return {g,space:new Collision(plan,g.blocks),door:details.doorDirectory?{...door,directory:details.doorDirectory}:door,...details,parent:options.parent}
}
