import {installBoard} from './blackboard.js'

// Front wall + visible portion of the 2024 refit photo (ILCE-9, 16mm).
// The cut behind the player is the edge of the interactive scene.
// Local axes follow the projection wall. No campus room number is inferred.
export function robotClass(g,chair){
 const a=3.922,d=7.82,h=3.915,white=0xececea,slate=0x30363a,silver=0xc6ced0,blue=0x518db0
 g.plan.bounds={x:0,z:d*.5,w:2*a,d}
 g.plan.terraces=[{kind:'podium',x:0,z:0,angle:0,d:1.49,h:.221,half:a}]
 g.tile(0,d/2,2*a,d,0x8da3b7,'pave',.043)
 g.box(0,.159,.745,2*a,.218,1.49,0xb78147)
 g.box(0,.257,.743,2*a,.045,1.503,0xdda35f)
 g.box(0,h+.084,d/2,a*2,.169,d,white)
 for(const side of [-1,1]){
    const z=side===1?d+.083:-.083
    g.box(0,h/2,z,2*a,h,.164,white,'wall')
 }
 g.box(a+.086,h/2,d*.5,.159,h,d,white,'wall')
 for(let row=0;row<13;row++)
   g.box(0,h-.006,(row+.43)*.6,a*2,.012,.012,0xbac1c2)
 for(let col=-6;col<=6;col++)
   g.box(.605*col,h-.006,d*.5,.012,.012,d,0xbac1c2)
 for(const z of [1.393,3.727,6.288]){
    g.box(0,h-.09,z,2.948,.106,.118,0x9a9da3)
    g.box(0,h-.155,z,2.904,.057,.085,0xf9fbff,'bright')
    g.box(0,h-.154,z+.585,.106,.054,1.092,0xfffdee,'bright')
 }
 g.box(0,h-.123,3.13,2*a,.245,.285,0xe0e3e6)
 for(const x of [-3.115,3.124]){
    g.box(x,3.469,.102,.205,.38,.217,0x171c20)
    g.box(x,3.394,.214,.161,.19,.017,0x282e33)
    g.box(x,3.772,.102,.025,.278,.028,slate)
 }
 // Window wall, exposed pipework, radiators and tied-back curtains.
 g.box(-a-.086,.461,d*.5,.168,.922,d,0xe1e4e2)
 g.box(-a-.086,3.704,d*.5,.168,.436,d,white)
 g.box(-a-.186,2.215,d*.5,.018,2.63,d,0xc5d5da,'bright')
 for(let i=0;i<3;i++){
    const z=1.313+i*2.616
    for(const side of [-1,1]){
       const q=z+side*1.149
       g.box(-a-.086,2.214,z+side*1.284,.168,2.637,.369,white)
       g.box(-a-.079,2.21,q,.126,2.62,.083,silver)
       g.box(-a+.084,.913,z,.356,.047,2.193,0xccd1d0)
       for(let j=-2;j<=2;j++){
          const t1=q-side*(.116+j*.068),t2=q-side*(.085+j*.019)
          const tint=j%2?0x4685ae:blue
          g.beam(-a+.194,3.554,t1,-a+.163,1.352,t2,.064,tint)
          g.beam(-a+.163,1.362,t2,-a+.206,.882,t1,.047,tint)
       }
       g.pole(-a+.16,1.343,q-side*.091,.107,.069,0x7caaca)
    }
    for(let j=-1;j<=1;j++)g.box(-a-.088,2.178,z+.671*j,.085,2.539,.048,silver)
    for(const y of [.986,1.936,2.716,3.467])g.box(-a-.076,y,z,.104,.062,2.356,silver)
    for(let j=-11;j<=11;j++)g.box(-a+.126,.417,z+j*.069,.17,.617,.049,0x686c6b)
    for(const y of [.227,.638])g.box(-a+.112,y,z,.077,.082,1.71,0x73787a)
    g.block(-a+.1,z,.208,1.638,.748,'radiator')
 }
 g.box(-3.594,1.066,.176,.61,1.678,.436,0xdaddda)
 for(let j=0;j<7;j++)g.box(-3.594,1.559+j*.046,.403,.509,.037,.025,slate)
 g.block(-3.594,.228,.627,.418,1.94,'appliance')
 g.box(a-.012,1.294,.614,.103,2.526,.923,0x442a22)
 g.box(a-.067,1.276,.616,.025,2.394,.838,0x542d26)
 g.box(a-.108,1.101,.391,.071,.043,.178,silver)
 g.box(.993,3.502,3.304,.038,.864,.038,slate)
 g.box(.993,3.088,3.304,.473,.146,.319,silver)
 g.box(1.087,3.064,3.13,.109,.085,.051,0x303239)
 g.box(-1.421,1.724,.074,2.113,1.187,.094,slate)
 installBoard(g,'工体北路 · 教学楼',-1.423,1.724,.13,2.041,1.119,{x:-1.114,z:1.21,r:1.575})
 g.box(1.08,2.045,.083,2.992,1.93,.122,0x242731)
 g.box(1.08,2.045,.154,2.866,1.809,.028,0xc9e2ef,'bright')
 g.box(1.08,3.031,.099,3.113,.066,.109,white)
 g.sign('北京联合大学',1.08,2.148,.183,1.918,.345,{color:'#235680',font:'kai'})
 g.sign('机器人学院',1.08,1.822,.184,1.203,.218,{color:'#1e5384'})
 // Lectern hood, rack and narrow cabinet, ahead of the first row.
 g.box(-1.893,.699,.787,.901,.948,.796,0xc7c5ba)
 g.box(-1.893,1.152,.843,1.032,.313,.895,0xd8d6cd)
 g.box(-1.893,1.131,1.298,.602,.341,.031,slate)
 g.block(-1.893,.831,1.034,.931,1.33,'desk')
 g.box(.037,.713,.57,.847,.91,.621,0xa4a4a0)
 g.block(.037,.571,.894,.696,1.153,'desk')
 g.box(-.702,.75,.373,.787,.941,.402,0x9b9480)
 g.box(-.702,1.089,.601,.655,.149,.092,slate)
 g.block(-.702,.404,.772,.437,1.24,'desk')
 g.stations.push({x:.608,z:1.26,r:1.836,kind:'quiz',label:'参加随堂小测'})
 // Four fully visible rows. The photo only confirms three desks in
 // the foreground. Keep the unseen margins clear for turning.
 for(let j=0;j<=4;j++)for(let i=-2;i<=2;i++){
    if(j===4&&Math.abs(i)===2)continue
    const x=-.177+i*1.60057,z=2.079+j*.8925
    g.box(x,.773,z,1.024,.043,.411,0xd4c8b8)
    g.box(x+.291,.796,z,.006,.003,.412,0x826548)
    g.box(x,.641,z,.882,.171,.354,0x282e31)
    for(const s of [-1,1]){
       g.box(x+s*.437,.354,z,.048,.574,.061,slate)
       g.box(x+s*.437,.088,z,.057,.051,.441,slate)
    }
    g.mark(x,z,1.448,1.036)
    g.block(x,z,.899,.405,.81,'desk')
    chair(g,x-.063,z+.458,1,0xc5aa82)
 }
 return {title:'教学楼 · 改造教室',spawn:{x:-.379,z:7.013,yaw:-.02653},task:'随堂小测',hint:'讲台左侧写板书 · 右侧答题',welcome:'依据 2024 年改造照片。教室位置与后墙未核实。'}
}
