import {PI,HALF,TAU,local} from './math.js'
import {installBoard} from './blackboard.js'
import * as T from 'three'

// Teachers College news article of 9 Sep 2024. It describes both kinds
// of room on levels 9–10, without assigning numbers or providing a plan.
const cream=0xf7f7ef,black=0x28343a,gray=0x727f86,wood=0xb69072,lime=0xabbe56
function chair(g,x,z,a,c){
 g.at(x,z,a,()=>{
    for(const i of [-1,1]){
       g.beam(i*.246,.105,.289,i*.223,.806,-.187,.026,gray,'trim')
       g.beam(i*.245,.113,-.229,i*.23,.478,.175,.022,gray,'trim')
       g.box(i*.241,.111,.061,.066,.048,.532,gray,'trim')
       for(const s of [-1,1])g.oval(i*.241,.079,s*.241,.044,.052,.05,0x333a3a)
    }
    g.box(0,.482,0,.524,.091,.466,c)
    for(let i=0;i<4;i++)g.box(0,.739+i*.061,-.222,.55,.062,.057,c)
    g.box(0,.992,-.245,.53,.201,.059,c)
    g.block(0,0,.522,.548,1.088,'chair')
    g.seats.push({...g.point(0,.026),angle:g.origin.angle,y:.532,kind:'研讨椅'})
 })
}
function lectern(g){
 g.box(0,.616,-6.533,1.524,1.126,.592,0x465866)
 g.box(0,1.189,-6.533,1.661,.078,.69,black)
 g.box(0,.163,-6.533,1.573,.18,.702,black)
 g.sign('随 堂 小 测',0,.823,-6.22,1.296,.256,{color:'#fbefdd'})
 g.slopeBox(0,1.307,-6.577,.893,.06,.486,.183,black)
 g.slopeBox(0,1.339,-6.577,.827,.02,.434,.166,0xbdd8db,'bright')
 g.block(0,-6.526,1.638,.742,1.359,'desk')
 g.stations.push({x:0,z:-5.928,r:1.538,kind:'quiz',label:'参加随堂小测'})
}
function front(g,d){
 g.box(0,2.403,-8.816,11.001,4.783,.218,0xc9a683,'wall')
 for(let j=-23;j<=23;j++)g.box(j*.232,2.414,-8.686,.018,4.727,.023,0xa98970)
 g.box(0,2.116,-8.559,9.375,2.519,.252,black)
 g.box(-2.318,2.11,-8.389,4.477,2.356,.097,0x275143)
 g.box(2.318,2.11,-8.389,4.481,2.356,.097,0x142127)
 g.box(0,.859,-8.306,9.279,.067,.444,0xbcc2c3)
 g.sign('北京联合大学师范学院',2.319,2.366,-8.324,3.606,.43,{font:'kai',h:128})
 g.sign(d.title,2.328,1.721,-8.323,2.61,.361,{color:'#93d2d8',spacing:.227})
 const dial=g.own(new T.CircleGeometry(1,38))
 g.shape(dial,0,4.012,-8.601,.444,.444,1,black)
 g.shape(dial,0,4.012,-8.59,.399,.399,1,cream)
 for(let i=0;i<12;i++)g.box(Math.sin(PI*i/6)*.334,4.012+Math.cos(PI*i/6)*.334,-8.57,.036,.036,.02,black)
 g.beam(0,4.01,-8.541,.206,4.144,-8.541,.019,black)
 g.beam(0,4.01,-8.541,-.152,4.265,-8.541,.018,black)
 for(const s of [-1,1]){
    g.box(5.936*s,3.571,-8.483,.629,.974,.62,black)
    g.box(6.64*s,2.419,-8.704,.991,1.422,.215,0x23292e)
    g.box(6.64*s,2.437,-8.573,.946,1.394,.035,0x355475)
    for(let j=0;j<4;j++)g.box(6.64*s,2.721-.202*j,-8.543,.672,.123,.021,0x9db5c0)
 }
 lectern(g)
 installBoard(g,d.title,-2.318,2.107,-8.319,4.399,2.299,{x:-2.619,z:-7.644,r:2.24})
}

function micro(g,table){
 const lamp=g.own(new T.CircleGeometry(.7,6).rotateX(HALF))
 for(let k=-27;k<=27;k++)g.box(k*.34,4.484,0,.156,.324,17.95,0x52606b)
 for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++){
    const x=i*5.123,z=j*3.724
    g.shape(lamp,x,4.332,z,1.105,1,1.105,0x151d24)
    g.shape(lamp,x,4.308,z,1,1,1,0xfcffe8,'bright',0,false)
 }
 for(let j=0;j<30;j++)g.box(-9.596,2.492,-2.7+j*.221,.21,3.976,.25,j%2?0x75757a:0x5b6267,'wall')
 g.box(9.677,2.408,0,.24,4.832,17.912,0xeee9df)
 g.box(9.512,2.428,0,.161,2.086,13.86,0xc1d4e2)
 for(let row=0;row<5;row++)for(let s of [-1,1]){
    const x=4.977*s,z=row*2.188-3.674
    for(let j=0;j<4;j++){
       const u=x+(j-1.5)*1.766
       table(g,u,z,1.682,.716,cream)
       g.box(u,.621,z-.299,1.551,.38,.061,0xd0d3d4)
       for(const u2 of [-.572,.571])g.box(u+u2,.196,z,.064,.059,.778,gray,'trim')
       chair(g,u,z+.846,PI,0xe4e8e5)
    }
 }
}
function groups(g,table){
 for(let s of [-1,1]){
   for(let j=0;j<3;j++){
      const x=s*4.971,z=j*4.639-3.539
      const v={x,z,angle:0}
      g.pole(x,.816,z,1.597,.104,cream)
      g.pole(x,.43,z,.12,.784,gray)
      g.pole(x,.139,z,.786,.146,gray)
      g.mark(x,z,5.872,4.764)
      g.block(x,z,2.728,2.729,.842,'desk')
      for(let i=0;i<6;i++){
         const a=i*TAU/6,p=local({...v,angle:a},0,1.975)
         chair(g,p.x,p.z,a+PI,lime)
         g.box(x+Math.sin(a),.897,z+Math.cos(a),.243,.081,.322,i%2?0x877356:0x687777,'solid',a)
      }
      g.box(9.432*s,1.909,z,.131,1.463,2.58,black)
      g.box(9.348*s,1.908,z,.04,1.332,2.455,0x2c4051)
      g.sign('第 '+(j+(s<0?1:4))+' 组',9.31*s,1.914,z,1.578,.479,{color:'#cae7fa'},s<0?HALF:-HALF)
      g.box(9.43*s,.598,z,.088,1.212,.108,black)
      g.box(9.43*s,.138,z,.725,.084,1.043,black)
      g.block(9.422*s,z,.574,2.647,2.673,'screen')
   }
 }
}
export function classroomLab(g,d,table){
 front(g,d)
 if(d.area==='micro')micro(g,table)
 else groups(g,table)
 return {spawn:{x:0,z:7.61,yaw:0},title:d.level+' · '+d.title,task:'试讲与答题',hint:'陈设示意 · 左边写板书，讲台答题，F 换楼层',
    welcome:'走到黑板前按 E 写字，或在讲台前参加小测。'}
}
export function terminal(g,d,table,seat){
 g.sign('电子阅览室',0,3.435,-8.846,5.786,.994,{font:'kai',color:'#345d75',spacing:.21})
 g.sign('2517  ·  师范学院图书馆',0,2.607,-8.844,5.05,.391,{color:'#456060'})
 for(let j=0;j<5;j++)for(let s of [-1,1]){
    const x=4.995*s,z=j*2.855-6.78
    table(g,x,z,7.251,1.248,0xb88961)
    for(let i=-2;i<=2;i++){
       const u=x+i*1.383
       seat(g,u,z+.984,1,0x38668c)
       g.box(u,.891,z,.397,.046,.266,black)
       g.box(u,1.083,z,.097,.382,.091,black)
       g.box(u,1.402,z,.804,.507,.078,black)
       g.box(u,1.404,z+.044,.758,.446,.022,0x173b44)
       g.sign('校园读本',u,1.397,z+.059,.606,.153,{color:'#91dfd3'})
       g.box(u,.891,z+.417,.557,.062,.184,black)
       g.stations.push({x:u,z:z+.59,r:1.186,kind:'book',book:(i+2+j)%4,label:'在电脑上阅读校园短篇'})
    }
 }
 return {spawn:{x:0,z:7.595,yaw:-.071},title:d.title,task:'电子阅览',hint:'陈设示意 · 走到显示器旁按 E，F 换楼层',
    welcome:'电脑里有游戏原创校园短篇。走到显示器旁按 E 打开。'}
}

