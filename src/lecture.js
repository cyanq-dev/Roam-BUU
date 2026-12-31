import {PI,HALF} from './math.js'

// BUU Graduate School, notice 845868, 16 December 2026, pp.3,4,7.
// The NORTH arrow on p.4 points DOWN. The transverse bar at diagram
// right is the WEST wing in the campus-wide map. Rows are stored in
// diagram reading order (east to west), west wing from south to north.
// Positive numbers = coloured, numbered rooms confirmed as classrooms.
// Negative numbers = readable door numbers without confirmation of use.
// The unnumbered green area on 5F and the blank end bay on 3F stay blank.
export const lectureFloors=[
 {south:[0,-1029,-1027,-1025,'door',-1022,-1020,-1018,1016],north:['e',1001,1003,'wc','m',1005,1007,1009,-1011],west:[-1014,'w',-1013]},
 {south:[0,2030,2028,2026,2024,2022,2020,2018,2016],north:['e',2001,2003,'wc','m',2005,2007,2009,2011],west:[-2014,'w',-2013]},
 {south:[0,3036,3034,3032,3030,3028,3026,3024,-3022],north:['e',3001,3003,'wc','m',3005,3007,3009,3011],west:[]},
 {south:[0,4029,4027,4025,4023,4021,4019,4017,4015],north:['e',4001,4003,'wc','m',4005,4007,4009,4011],west:[-4038,-4036,'w',4034,-4032]},
 {south:[0,0,5025,5023,5021,5019,5017,5015,5013],north:['e',-5001,'span','wc','m',5003,5005,5007,5009],west:[5036,5034,'w',5032,5030]}
]
const ivory=0xe4e0d6,teal=0x286068,steel=0x8b8f91,slate=0x4c585f,oak=0xbc9161
const inks=[0x196a88,0x8b6f24,0x994831,0x635684,0x437362]
const ceiling=3.32
function panel(g,x,z,len,angle=0,skip=false){
 g.at(x,z,angle,()=>{
   g.box(0,ceiling/2,-.104,len,ceiling,.206,ivory,'wall')
   g.box(0,.584,0,len,1.15,.045,0xd6d0c1)
   g.box(0,.128,.029,len,.196,.045,0x6b6966)
   g.box(0,1.128,.036,len,.061,.045,0xa59b87)
   g.box(0,3.015,.079,len,.476,.16,0xebe8e0)
   if(!skip)g.block(0,-.1,len,.201,3.36,'inside')
 })
}
function plaque(g,label,x,z,h,ink,on=true){
 const width=Math.max(.796,label.length*.19)
 g.box(x,h,z,width+.06,.457,.07,ink)
 g.sign(label,x,h+.027,z+.044,width-.07,.302,{color:on?'#fffcf1':'#cbcfcb',h:88,spacing:.073})
 g.box(x,h-.168,z+.041,width-.033,.023,.018,on?0xffc64c:steel)
}
function leaf(g,label,openable,ink,isExit=false){
 const w=isExit?1.88:1.22
 g.box(0,1.332,.036,w+.204,2.62,.145,slate)
 g.box(0,2.417,.118,w,.317,.029,0xb7ced0)
 g.box(0,1.14,.113,w,2.153,.059,isExit?0x8d959a:openable?oak:0x978d80)
 const n=isExit?2:1
 for(let i=0;i<n;i++){
   const centre=(i-(n-1)/2)*w/n
   const side=i===0?1:-1
   g.box(centre,1.736,.15,w/n*.635,.65,.033,slate)
   g.box(centre,1.736,.17,w/n*.552,.578,.025,isExit?0xcddcdf:0x91a5af)
   g.box(centre,.23,.153,w/n-.115,.238,.02,steel,'trim')
   g.box(centre+(w/n*.4)*side,1.024,.171,.063,.31,.064,slate,'trim')
   g.box(centre+(w/n*.34)*side,1.076,.223,.186,.025,.05,0xdee4e1,'trim')
 }
 if(isExit)g.sign(label,0,2.79,.089,1.7,.301,{bg:'#106543',spacing:.105})
 else plaque(g,label,-1.31,.099,1.943,ink,openable)
 if(openable){
   // Two sided projecting number, visible while walking along the aisle.
   for(const s of [-1,1])g.sign(label,-1.14+.023*s,2.47,.493,.778,.324,{bg:'#155068',font:'latin'},s*HALF)
   g.box(-1.14,2.47,.481,.04,.35,.874,slate)
 }
}
function lamps(g,x,z,a=0){
 g.at(x,z,a,()=>{
   g.box(0,3.213,0,1.52,.11,.572,0xb0b3af)
   for(const s of [-1,1])g.box(0,3.149,.116*s,1.36,.043,.134,0xfffcf0,'bright',0,false)
 })
}
// The plan provides adjacency and relative bay widths, not exact stair
// dimensions. The flights are visual cues, an E prompt selects the floor.
function stair(g,x,z,a,key,level){
 const name=({e:'东',m:'中',w:'西'})[key]+'楼梯'
 g.at(x,z,a,()=>{
    g.box(0,1.63,-3.8,4.6,3.3,.143,0xbabbb5)
    for(const s of [-1,1])g.box(s*2.14,1.61,-1.91,.164,3.28,4.04,ivory)
    g.box(0,3.012,-.018,4.43,.523,.292,ivory)
    g.box(0,1.91,-3.685,3.34,1.443,.015,0xcbdddf,'bright')
    for(let i=-1;i<=1;i++)g.box(i*.81,1.91,-3.653,.075,1.46,.061,0x8d979b)
    for(let i=0;i<10;i++){
       const rise=.16*(i+1)
       g.box(-1.029,rise/2,-.57-i*.293,1.97,rise,.298,0xc2beb3)
       g.box(-1.03,rise,-.427-i*.293,1.981,.021,.046,0x5b625d)
       g.box(-.06,rise+.465,-.564-i*.293,.038,.89,.04,steel)
    }
    g.beam(-.06,1.026,-.43,-.06,2.49,-3.18,.053,0x524136)
    g.box(1.025,.835,-2.56,2.1,1.617,.22,0xb9b6ab)
    g.box(1.027,1.01,-2.551,2.14,.134,.295,slate)
    g.sign(name+'　'+level+'F',0,2.988,.151,1.712,.359,{bg:'#266451'})
    g.block(0,-.17,4.246,.39,3.21,'stairs')
    g.stations.push({...g.point(0,.141),r:2.76,kind:'stairs',key,angle:a,label:name+' · 选择楼层'})
 })
}
export function corridor(g,door,level){
 const f=lectureFloors[level-1],ink=inks[level-1]
 // Fractional coordinates from the first-floor plan. Fit the 9 longitudinal
 // bays and the transverse bar to the joint facade scale, within OSM 1294957986.
 const bay=door.span/10.576,half=door.depth*(37/171)*.5,westWidth=bay*.576
 const x=i=>(4-i)*bay,west=-4.5*bay,east=-west
 const wingEnd=f.west.length?door.depth*(152/171):door.depth/2
 const xc=west-westWidth*.5,span=east-west+westWidth
 const zLimit=wingEnd+.135
 g.plan.bounds={x:(east+west-westWidth)/2,z:0,w:span+.1,d:zLimit*2}
 g.tile(xc/6,0,span+18,2*zLimit+1,0xd5d6d1,'pave',.044)
 g.box(0,ceiling+.085,0,span+18,.18,2*zLimit+2,0xe9e8df)
 for(let i=-Math.floor(span/.8);i<=Math.floor(span/.8);i++){
    if(i*.8>=west-westWidth&&i*.8<=east)g.tile(i*.8,0,.012,2*zLimit,0x929595,'solid',.049)
 }
 for(let j=-Math.floor(zLimit/.8);j<=Math.floor(zLimit/.8);j++)g.tile(xc/6,j*.8,span+18,.012,0x969796,'solid',.049)
 for(const s of [-1,1]){
    g.tile(.01,s*(half-.22),east-west,.084,0x81837f,'solid',.051)
    const row=s===1?f.south:f.north
    for(const [i,item] of row.entries()){
       const angle=s===-1?0:PI
       if(item==='span'||item==='door')continue
       const wide=row[i+1]==='span'?2*bay:bay
       const cx=x(i)-.5*(wide-bay)
       if(item==='m'||item==='e'){
          if(level===1&&item==='m'){
             // The main doors are on opposite sides of the first floor.
             // The central staircase borders that lobby.
             for(const side of [-1,1]){
                const z=side*(half+door.depth/2)*.5
                const deep=door.depth/2-half
                for(const k of [-1,1])panel(g,cx+bay*.499*k,z,deep,-k*HALF)
                lamps(g,cx,z,HALF)
                const ang=side===1?PI:0,at=side*door.depth/2
                const name=side===1?'南门':'北门'
                panel(g,cx,at,bay,ang)
                g.at(cx,at,ang,()=>{
                   leaf(g,name+'　出口',false,teal,true)
                   g.stations.push({...g.point(0,.38),r:2.1,label:'从'+name+'出去',kind:'exit',side:side===1?'south':'north'})
                   for(const j of [-1,1])g.box(2.562*j,1.692,.056,1.55,1.531,.076,0xbbd3d3,'bright')
                })
             }
             stair(g,cx-2.19,-half,0,item,level)
             panel(g,cx-(.25*bay+1.07),-half-1.02,2.2,HALF)
             g.box(cx,2.962,0,2.54,.429,.072,ink)
             for(const v of [-1,1])g.sign('教学楼　7 A　　1 F',cx,2.956,v*.045,2.286,.344,{},v===1?0:PI)
          }else{
             stair(g,cx,s*half,angle,item,level)
             const strip=(bay-4.24)*.5
             for(const k of [-1,1])panel(g,cx+k*(2.12+strip/2),s*half,strip,angle)
          }
       }else{
          panel(g,cx,s*half,wide,angle)
          if(item)g.at(cx,s*half,angle,()=>{
             const tag=item==='wc'?'卫生间':String(Math.abs(item))
             leaf(g,tag,item>0,item==='wc'?teal:ink)
             if(item>0)g.stations.push({...g.point(0,.27),r:1.95,kind:'classroom',number:item,angle,opening:{axis:cx,side:s,level},label:'走进 '+item+' 教室',w:bay,d:door.depth/2-half})
          })
       }
    }
 }
 panel(g,east,0,half*2,-HALF)
 if(level===1)g.at(east,0,-HALF,()=>{
    leaf(g,'东门　出口',false,teal,true)
    g.stations.push({...g.point(0,.32),r:2.15,label:'从东门出去',kind:'exit',side:'east'})
 })
 else g.at(east,0,-HALF,()=>g.box(0,1.81,.06,half*1.41,1.7,.11,0xc5d6dd,'bright'))
 for(const s of [-1,1]){
    panel(g,west,s*(wingEnd+half)*.5,wingEnd-half,-HALF)
    panel(g,xc,s*wingEnd,westWidth,s===1?PI:0)
    g.at(xc,s*wingEnd,s===1?PI:0,()=>{
       g.box(0,1.91,.066,westWidth*.68,1.78,.094,0xbcd1d6,'bright')
       g.box(0,1.91,.136,.089,1.84,.081,steel)
    })
 }
 const xend=west-westWidth
 if(!f.west.length)panel(g,xend,0,wingEnd*2,HALF)
 else {
    const cut=f.west.indexOf('w')
    const deep=(wingEnd-half)/cut
    stair(g,xend,0,HALF,'w',level)
    f.west.forEach((id,i)=>{
       if(id==='w')return
       const z=Math.sign(cut-i)*(half+(Math.abs(cut-i)-.5)*deep)
       panel(g,xend,z,deep,HALF)
       g.at(xend,z,HALF,()=>{
          leaf(g,String(Math.abs(id)),id>0,ink)
          if(id>0)g.stations.push({...g.point(0,.28),r:1.95,kind:'classroom',number:id,angle:HALF,label:'走进 '+id+' 教室',w:deep,d:bay})
       })
    })
 }
 for(let i=0;i<18;i++)lamps(g,x(i/2-.23),0)
 for(let i=-3;i<=3;i++)if(Math.abs(i*4.44)<wingEnd)lamps(g,xc,i*4.44,HALF)
 for(const x0 of [x(2.5),x(6.5)]){
   g.box(x0,2.975,0,.129,.397,1.71,ink)
   for(const s of [-1,1])g.sign(level+' F　 /　 楼梯',x0+s*.074,2.971,0,1.51,.335,{},s*HALF)
 }
 const entrance=door.side==='east'?{x:east-1.2,z:0,yaw:-HALF}:{x:.246*bay,z:(door.side==='north'?-1:1)*(door.depth/2-1.74),yaw:door.side==='north'?PI:0}
 return {spawn:entrance,floor:level,title:'教学楼 7A 座 · '+level+' 层',task:'沿走廊找教室',hint:'走近门牌或楼梯按 E　·　退格离开',welcome:'门牌依校方平面图 · 通道和陈设示意'}
}

