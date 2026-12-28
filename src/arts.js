// 学院路校区. See tools/arts-solve.py for the two groups of image fits.
// Distances in the model are site metres. Small facade reveals, window
// profiles and the hidden faces are render details, not survey records.
import {shrub as plantedShrub} from './shrub.js'
import {PI,HALF} from './math.js'
import {mass,obstacle} from './surface.js'
import {perimeter,section} from './outlines.js'
import {cooling,rooftop} from './facades.js'
import {flight} from './steps.js'

const steel=0xbac0c3,gray=0xc9ccca,white=0xe3e5e0,silver=0x90989d
function edgeRows(g,b,callback){
 for(const e of perimeter(b.ring)){
   if(e.len>.44)g.at(e.x,e.z,e.angle,()=>callback(e.len,e.i))
 }
}
function skin(g,w,h,c=white){
 g.box(0,h*.5,.039,w,h,.103,c,'wall')
 g.box(0,h-.066,.076,w+.046,.157,.202,0xc6c8c5)
}
function sliding(g,w,y=0,z=.409,frame=steel,tint=0x7e99a4){
 const n=Math.max(1,Math.round(w/2.53)),cell=w/n
 g.box(0,y+1.48,z-.084,w+.35,3.053,.193,frame)
 for(let i=0;i<n;i++){
   const x=(i+.5-n*.5)*cell
   for(let k of [-1,1]){
     const u=x+k*cell*.25
     g.box(u,y+1.436,z+.059,cell*.5-.061,2.781,.091,tint,'glass')
     g.box(x+.111*k,y+1.267,z+.177,.043,.643,.065,0xe5e0d4,'trim')
     g.box(u,y+.921,z+.112,cell*.5-.063,.081,.022,0x4d767f)
   }
 }
 g.light(0,y+2.834,z+.604,16,9,0xffecc1)
}
function school(g,b,{pane,curtain}){
 const h=b.height
 mass(g,b.ring,0,h,0xe6e8e5)
 obstacle(g,b.ring,h)
 edgeRows(g,b,(w,i)=>{
    if(i===3){
       // Seven uneven bays in the south image. The wide eastern end bay
       // wraps the corner onto the entrance face.
       const start=-w/2
       const lines=[0,7.63,15.29,22.94,30.6,38.26,45.91,w]
       const step=(h-.4)/6
       skin(g,w,h,0xd0d0cf)
       for(const j of lines){
          const x=start+j
          g.box(x,h*.5,.368,.794,h+.15,.82,0xe9e6df,'wall')
          g.box(x,h*.5,.792,.91,h+.23,.114,0xdde0de)
          g.block(x,.388,.87,.87,h,'column')
       }
       for(let k=0;k<7;k++){
          const l=lines[k],r=lines[k+1],x=start+(l+r)*.5,ww=r-l-1.557
          for(let j=0;j<6;j++){
             const y=.389+(j+.47)*step
             pane(g,x,y,.146,ww,j===5?1.49:1.823,0x788f98,0x898e8b,k===6?11:7)
             for(let m=0;m<5;m++)g.box(x,y-1.11-.131*m,.17,r-l-.87,.021,.04,0xacb0b0,'solid',0,false)
             if(j>0&&j<5)for(const a of [-1,1])cooling(g,x+a*(ww*.5-.37),y-1.274,.574)
          }
       }
       rooftop(g,'北京联合大学应用文理学院',w*.739,h,-.32,'COLLEGE OF ARTS AND SCIENCE OF BEIJING UNION UNIVERSITY')
    }else if(i===0){
       // Rose-coloured interior elevation, large banked classroom windows
       // at the east end and narrow pairs next to the angled join.
       skin(g,w,h,0xd59c98)
       const cuts=[0,2.84,6.36,11.42,18.56,25.86,33.1,w]
       for(let j=0;j<6;j++){
          const y=.182+(j+.516)*(h-.852)/6
          for(let k=0;k<cuts.length-1;k++){
             const x=w*.5-(cuts[k]+cuts[k+1])*.5,wide=cuts[k+1]-cuts[k]-1.231
             pane(g,x,y,.157,wide,1.742,0x819ca6,0xe1ddce,k>2?7:k+1)
             if(k>2&&j>0){
                for(const s of [-1,1])cooling(g,x+s*(wide*.49-.42),y-.994,.579)
             }
          }
          g.box(0,y-1.866,.109,w,.037,.026,0xa87570)
       }
       for(let x of cuts)g.box(w*.5-x,h*.5,.12,.084,h,.108,0xdfada5)
    }else if(i===2){
       skin(g,w,h)
       // x positive goes north in this return. The glazing is just north
       // of the midpoint, not in the middle of the street elevation.
       for(let j=1;j<6;j++){
          const y=.13+(h-.26)*(j+.47)/6
          pane(g,6.8,y,.172,2.045,2.184,0x7d97a4,steel,3)
          cooling(g,8.16,y-1.42,.631)
          if(j===5)pane(g,2.14,y,.176,2.37,1.77,0x76919f,steel,3)
       }
       curtain(g,2.1,12.289,.164,2.433,14.77,1.21,1.961,.097,steel,0x71929f)
       g.sign('教学楼',-3.76,5.58,.27,2.517,.844,{font:'kai',color:'gold',spacing:.125,h:124,shadow:true})
       g.box(0,2.15,.134,w,4.289,.188,0xe2ded6,'stone')
       for(const x of [-7.071,7.27]){
          curtain(g,x,2.13,.267,3.337,3.52,1.1,1.81,.094)
          for(const s of [-1,1])g.box(x+s*1.671,2.1,.457,.413,4.2,.695,white,'stone')
       }
    }
 })
 const t=b.stairs
 g.at(t.x,t.z,t.angle,()=>{
    sliding(g,7.894,t.h,.334)
    for(const x of [-4.58,-1.34,1.38,4.58])g.box(x,2.052,.485,.57,4.116,.695,white,'stone')
    for(let j=0;j<8;j++){
       const u=(j-3.5)*1.93
       g.beam(u,5.21,.212,u,4.44,2.91,.036,silver)
       g.box(u,4.373,1.585,.083,.171,2.993,steel,'trim')
    }
    for(let j=0;j<7;j++)g.box((j-3)*1.93,4.383,1.514,1.884,.074,2.88,0xa4babd,'glass')
    g.box(0,4.195,3.05,14.353,.308,.183,0xadb2ae)
    g.box(0,4.347,2.11,13.56,.091,.107,steel)
    g.box(0,3.753,2.335,10.166,.743,.101,0xad2724)
    g.sign('北京联合大学应用文理学院',0,3.767,2.404,8.656,.6,{spacing:.128})
    for(const x of [-4.17,4.19]){
       g.pole(x,t.h+.325,1.24,.415,.578,0x974831,'stone',.233)
       for(let i=0;i<13;i++){
         const a=i*2.4
         plantedShrub(g,x+.328*Math.sin(a),t.h+.816+.176*Math.cos(a*4),1.24+.371*Math.cos(a),.148,.265,.146,i%2?0x5c8c33:0x567135,a)
       }
    }
 })
 flight(g,b,{rail:false,cheeks:true})
}
function library(g,b,{pane,curtain}){
 const h=b.height,warm=0xd99e96
 mass(g,b.ring,0,h,warm)
 obstacle(g,b.ring,h)
 edgeRows(g,b,(w,i)=>{
    if(i===2){
       skin(g,w,h,warm)
       g.box(0,2.27,.156,w,4.531,.21,0xd8d6ca,'stone')
       const step=2.306
       for(let k=0;k<14;k++){
          const u=-w/2+35.1-step*(k+.55)
          g.box(u-.416,(h+3.834)*.5,.273,.965,h-6.196,.446,0x3c4149,'glass')
          g.box(u+.205,(h+3.832)*.5,.414,.667,h-6.101,.708,0xd79b93,'wall')
          g.box(u+.352,(h+3.825)*.5,.791,.422,h-6.031,.127,0xe4a49c,'wall')
          for(let j=1;j<7;j++)g.box(u+.348,4.5+j*(h-5.285)/7,.857,.42,.022,.035,0xb88680)
       }
       for(const s of [-1,1]){
          const x=-4.35+s*11.61
          curtain(g,x,2.371,.329,12.1,3.96,1.27,2,.102,0xddded8,0x9ba5a9)
       }
       for(let j=0;j<3;j++)g.sign('图书馆'[j],-4.42+(j-1)*3.012,6.025,.989,1.598,1.59,{font:'kai',color:'gold',spacing:0,h:160,shadow:true})
       g.box(-4.52,4.554,.945,35.223,.422,1.916,0xe6e3de)
       g.box(-4.52,4.782,.997,35.239,.084,1.995,0xe8e6df)
       for(let k=0;k<8;k++){
          const x=-4.52+(k-3.5)*4.331
          g.box(x,2.159,.493,.351,4.416,.591,0xd7d5c9,'stone')
       }
    }else if(i===5||i===0||i===7){
       const n=Math.max(1,Math.floor(w/3.414))
       for(let j=0;j<b.floors;j++)for(let k=0;k<n;k++)pane(g,w*((k+.5)/n-.5),h*(j+.511)/b.floors,.061,Math.min(1.553,w/n*.56),2.445,0x8099ab,steel,2)
    }
 })
 const t=b.stairs
 g.at(t.x,t.z,t.angle,()=>{
    sliding(g,7.331,t.h,.488,gray,0x6a7b83)
    for(const s of [-1,1])g.box(s*4.35,2.33,.469,1.123,4.162,.821,0xe0d9d3,'stone')
    g.box(0,4.536,1.689,11.26,.356,3.496,0xf0eade)
 })
 flight(g,b,{rail:false})
 g.doors.at(-1).directory='arts'
}

function office(g,b,{pane,curtain}){
 const h=b.height
 mass(g,b.ring,0,h,0xdededa)
 obstacle(g,b.ring,h)
 edgeRows(g,b,(w,i)=>{
    if(i!==0&&i!==2)return
    const left=i===0,n=left?7:12
    skin(g,w,h,left?0xd7dcd8:0xeeeeea)
    for(let j=0;j<6;j++){
       const y=(h-.562)*(j+.535)/6+.145
       for(let k=0;k<n;k++){
          const x=w*((k+.5)/n-.5),wide=w/n*(left?.67:.703)
          pane(g,x,y,.178,wide,1.956,0x788f98,0xddddda,left?5:4)
          if(j>0&&(k+j)%2===1)cooling(g,x+wide*.327,y-1.407,.541)
       }
    }
    if(!left)for(let k=0;k<=n;k++){
       const x=w*(k/n-.5)
       g.box(x,h/2,.26,.506,h,.592,0xeae9df,'wall')
       if(k%3===1)g.box(x,h*.54,.561,.083,h*.87,.103,0xb0b5ac)
    }
 })
}

function theatre(g,b,{pane,curtain,rail}){
 const h=b.height,t=b.stairs,plinth=6.294,face=0x969c9e
 const r=b.ring,corner=r[0],end=r[5]
 const annexeEnd=corner.z+5.47
 // From the stadium both the slab soffit and its column line are visible.
 // The solid block starts behind that line.
 const back=section(r,'z',annexeEnd,Infinity)
 mass(g,back,0,plinth,0x777f83)
 mass(g,r,plinth,h,face)
 obstacle(g,back,plinth)
 obstacle(g,r,h,'building',plinth)
 const nedge=perimeter(r)[0]
 g.at(nedge.x,nedge.z,nedge.angle,()=>{
    const w=nedge.len,pitch=w/7
    for(let i=0;i<=7;i++){
       const x=(i-3.5)*pitch
       g.box(x,h*.68,.085,.065,h-plinth,.117,0x747b7f)
       if(i===0||i===7||i===2||i===5){
          const cx=Math.max(-w/2+.2,Math.min(w/2-.2,x))
          g.box(cx,plinth*.5,-.39,.448,plinth,.624,0x899091,'wall')
          g.block(cx,-.39,.47,.65,plinth,'column')
       }
       if(i===7)continue
       for(let j=0;j<3;j++){
          const y=plinth+(h-plinth)*(j+.45)/3
          pane(g,x+pitch*.5,y,.043,pitch*.731,1.826,0x707d81,0x61686c,3)
          if(i===0||i===4)cooling(g,x+pitch*.75,y-.34,.418)
       }
    }
    const shaft=w*.307
    g.box(shaft,12.986,.675,1.151,10.583,1.23,0xab9584,'trim')
    for(let i=0;i<12;i++)g.box(shaft,7.688+.894*i,.711,1.244,.059,1.326,0x615c54,'trim')
    g.box(shaft+.643,7.934,.684,1.944,.971,1.279,0xb19889)
    curtain(g,0,2.249,-5.044,w-.384,4.12,1.508,1.4,.103,silver,0x677475)
 })
 // Straight datum just in front of the small change of angle in the two
 // traced west segments. The window coordinates refer to their common axis.
 const front0=corner.z-t.z,front1=end.z-t.z
 const W=front1-front0,C=(front0+front1)*.5
 g.at(t.x,t.z,t.angle,()=>{
    const faceZ=.452
    const X=v=>v-(t.z-g.plan.offset.z)
    const full=17.15
    g.box(C,(h+plinth)*.5,faceZ-.43,W,h-plinth,.917,0xa7a9a9,'wall')
    g.box(X((full+61.7)*.5),plinth*.5,faceZ-.43,61.7-full,plinth,.902,0x969796,'wall')
    const span=W/18
    for(let k=0;k<=18;k++){
       const x=front0+span*k
       g.box(x,(h+plinth)*.5,.496,.024,h-plinth,.043,0x767f82)
    }
    for(let k=0;k<=5;k++)g.box(C,plinth+(h-plinth)*k/5,.49,W,.039,.043,0x74797b)
    for(let j=0;j<3;j++){
       g.sign('学知书院'[j],X(12.579),15.769-j*1.115,.628,.951,.975,{font:'kai',color:'gold',shadow:true,h:176})
       for(const x of [17.941,19.912])pane(g,X(x),8.124+3.769*j,.552,x<19?1.639:.872,1.768,0x92a3ab,0xe3dfdb,2)
    }
    g.sign('院',X(12.579),12.425,.628,.951,.975,{font:'kai',color:'gold',shadow:true,h:176})
    const sx=X(23.952)
    g.box(sx,9.988,.535,5.344,11.366,.177,0x596069)
    curtain(g,sx,9.921,.696,4.54,10.947,1.532,2.773,.103,0x495663,0x365163)
    for(const x of [29.36,31.49,35.44,37.51,41.73,43.73,47.6,49.65,53.91,55.87]){
       pane(g,X(x),13.622,.532,.733,2.727,0x546375,0x787e84,1)
       g.box(X(x)-.381,13.617,.751,.082,2.819,.408,0xb4b7b5)
    }
    // Glazing at the foot of the theatre wall, and a stair returning up
    // to the dark shaft at the northern end as in gallery 4.
    curtain(g,X(43.82),4.596,.552,34.995,3.648,2.471,1.907,.121,0xc1c4c6,0x586769)
    g.box(X(43.82),2.692,.819,35.387,.143,.76,steel)
    sliding(g,5.814,t.h,.834,steel,0x536675)
    g.box(0,5.866,.931,6.262,.912,.197,0x242629)
    g.sign('文理剧场',0,5.882,1.091,4.987,.784,{font:'kai',color:'#ef6960',h:152,spacing:.187})
    g.sign('文理剧场',X(59.992),7.254,.614,3.123,.783,{font:'kai',color:'#302825'})
    const back=X(23.98)
    g.box(back,2.398,1.823,3.139,4.868,2.731,0x82888c,'wall')
    g.block(back,1.823,3.139,2.731,4.868,'wall')
    rail(g,back,4.832,3.238,3.091)
    const stop=back+1.545,len=-(stop+t.half),step=len/14
    for(let j=0;j<14;j++){
       const x=stop+(j+.5)*step,y=t.h+(4.84-t.h)*(14-j)/14
       g.box(x,y-.167,1.935,step+.022,.334,2.361,0xb6b9b7,'stone')
       if(j%2===0)g.pole(x,y+.496,3.1,.028,1.073,steel,'trim')
    }
    for(const y of [.173,.976])g.beam(stop,4.833+y,3.1,-t.half,t.h+y,3.1,.047,steel,'trim')
    g.block(stop+len*.5,1.94,len,2.442,4.851,'steps')
    for(const x of [44.59,52.31,57.44]){
       cooling(g,X(x),.919,.94)
       g.box(X(x),.352,.967,.966,.351,.782,0xb7b5ab)
    }
 })
 flight(g,b,{rail:false,cheeks:true,doorDepth:2.081})
}
function sportsReturn(g,b,{pane}){
 const h=b.height
 mass(g,b.ring,0,h,0xacada7)
 obstacle(g,b.ring,h)
 edgeRows(g,b,(w,i)=>{
    if(i===b.front){
       skin(g,w,h,0xbebeb6)
       for(let j=0;j<4;j++){
          const x=w*((j+.52)/4-.5)
          pane(g,x,4.915,.157,1.857,.387,0x838481,0xb4b4b0,2)
          pane(g,x,1.469,.157,2.186,1.447,0x73858c,silver,3)
       }
       for(const x of [-1.55,1.57])g.box(x,4.916,.116,.408,.394,.229,0x4c4e4d)
       g.box(0,h-.166,.218,w+.18,.495,.43,0xdededa,'wall')
    }else if(w>5){
       for(let j=0;j<Math.floor(w/4);j++)pane(g,(j+.5-Math.floor(w/4)/2)*4,1.868,.09,2.084,1.662,0x869293,silver,2)
    }
 })
}
export function artsBuilding(g,b,tools){
 const draw=({liberal:school,artsOffice:office,artsLibrary:library,athleticWall:sportsReturn,theatre})[b.facade]
 if(!draw)return false
 draw(g,b,tools)
 return true
}
export function dormitoryWall(g,w,h,{pane}){
 skin(g,w,h,0xe5e6e3)
 for(let i=0;i<7;i++){
    const y=(i+.56)*h/7
    g.box(0,i*h/7+.234,.187,w,.277,.086,0xc8c7c3,'wall')
    for(let k of [-1,1])pane(g,k*1.12-.477,y,.188,1.07,1.856,0x6e8794,silver,1)
    if(i%2)cooling(g,-1.768,y-1.063,.523)
 }
 for(let i=0;i<3;i++)g.sign('致远楼'[i],w*.4,13.64-.951*i,.407,.779,.821,{font:'kai',color:'#56544d',h:114})
}

