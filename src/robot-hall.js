import {installMatch} from './robot-match.js'
import {PI} from './math.js'

// Photographic study of the public front of the sixth-floor lecture hall.
// A temporary tabletop activity was added for the game. The camera does
// not reveal the back of the room or a complete seating plan.
export function robotHall(g){
 const w=13.944,a=w*.5,d=14.66,b=d*.5,h=3.584
 const wood=0x8a4732,light=0xe7daca,edge=0xb6a488,dark=0x232933
 g.plan.bounds={x:0,z:0,w:w-.176,d:d-.187}
 g.tile(0,0,w,d,0xc69057,'pave',.046)
 for(let j=0;j<44;j++){
    const x=(j-21.5)*.317
    g.tile(x,0,.313,d,j%3?0xd6a66a:0xcfa165,'solid',.049)
    for(let i=0;i<6;i++)g.tile(x,(i-2.5)*2.618+.301*(j%4),.316,.005,0xad8157,'solid',.05)
 }
 g.box(0,h+.114,0,w,.227,d,0xfff6ed)
 for(const s of [-1,1]){
    g.box(0,h/2,b*s,w,h,.179,light,'wall')
    g.box(a*s,h/2,0,.183,h,d,light,'wall')
    for(let j=-5;j<=5;j++)g.box((a-.103)*s,h/2,j*1.315,.019,h,.018,edge)
    for(let j=0;j<=3;j++)g.box(s*(3.039+j*1.16),h/2,-b+.096,.013,h,.018,edge)
    g.box(s*3.061,h-.086,0,.339,.179,d,light)
    const x=4.478*s
    g.box(x,1.274,-b+.108,1.657,2.548,.133,0x632c25)
    for(const side of [-1,1]){
       g.box(x+.383*side,1.25,-b+.19,.742,2.483,.072,0x8b4136)
       g.box(x+.146*side,1.116,-b+.275,.046,.429,.043,edge)
    }
    g.sign('安全出口',x,2.709,-b+.163,.526,.16,{bg:'#136756'})
    for(let j=0;j<2;j++){
       g.box(6.016*s,.53+j*.947,-6.752,.681,.941,.566,0x282727)
       g.box(6.016*s,.53+j*.947,-6.452,.574,.852,.046,dark)
       g.oval(6.016*s,.503+j*.947,-6.434,.223,.223,.021,0x33332f)
    }
    g.block(s*6.016,-6.738,.701,.731,1.951,'speaker')
 }
 for(let i=-5;i<=5;i++)for(const s of [-1,1]){
    const z=i*1.273
    g.box(s*2.156,h-.064,z,.148,.042,.146,0xfff8df,'bright')
    g.box(s*4.841,h-.026,z,.677,.051,1.089,0xd0c4b5)
    g.box(s*4.841,h-.059,z,.602,.021,.976,0xfffff6,i%2?'solid':'bright')
 }
 g.box(0,1.884,-7.161,4.942,2.712,.071,dark)
 g.box(0,3.304,-7.149,5.22,.168,.176,0xbaac91)
 g.box(0,h-.079,.219,.099,.343,.112,dark)
 g.box(0,h-.332,.195,.633,.186,.52,0xf6f3f1)
 g.box(.117,h-.338,-.086,.176,.092,.064,dark)
 const z=-5.911
 g.box(-2.646,.603,z,.808,1.083,.596,wood)
 g.box(-2.646,1.197,z,1.106,.321,.619,0x995b39)
 g.box(-2.646,.119,z,.964,.127,.678,wood)
 g.sign('北京联合大学',-2.646,1.201,z+.328,.919,.171,{font:'kai',color:'#e8dfcc'})
 for(const s of [-1,1]){
    g.beam(-2.64+.401*s,1.34,z,-2.64+.226*s,1.6,z-.083,.011,dark)
    g.oval(-2.64+.226*s,1.607,z-.083,.023,.054,.033,dark)
 }
 g.block(-2.646,z,1.119,.677,1.42,'desk')
 g.stations.push({x:-2.54,z:z+.942,r:1.626,kind:'quiz',label:'讲台 · 知识小测'})
 const finish=0x853436
 for(let j=0;j<6;j++)for(const s of [-1,1])for(let i=0;i<6;i++){
    const x=s*(1.296+i*.824),z=.062+j*1.087
    g.box(x,.316,z,.481,.484,.481,0x674735)
    g.box(x,.516,z,.702,.174,.5,finish)
    g.box(x,.815,z+.287,.718,.817,.171,finish)
    for(const m of [-1,1])g.box(x+m*.358,.673,z,.072,.077,.554,0x785739)
    g.block(x,z,.77,.641,1.217,'chair')
    g.seats.push({x,z,angle:PI,y:.603,kind:'报告厅座位'})
 }
 installMatch(g)
 return {title:'综合楼 · 六层报告厅',spawn:{x:0,z:6.572,yaw:0},task:'机器人点球',hint:'中间通道直走到球桌 · E 挑战 · F 换层',welcome:'前墙参考学院活动照片。球桌为游戏道具，座位布局仅作示意。'}
}
