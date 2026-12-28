import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {PI,HALF,TAU} from './math.js'
import {shrub} from './shrub.js'

const tan=0xe3d3b7,trim=0xc5b7a0,glass=0x475259,edge=0x716a67,white=0xf4efe6,grey=0x838585
// Site photographs at 26, 28.7, 30.2 and 36.8 s and the assembly scene
// at tc.buu.edu.cn. Widths refer to the east plane, facing the courts.
function flowerUrn(g,x,z,y){
 g.at(x,z,0,()=>{
   g.box(0,.288+y,0,.547,.496,.547,0xaa8d76,'stone')
   for(const d of [.067,.569]){
      g.box(0,d+y,0,.667,.125,.667,trim,'stone')
      g.box(0,d+.076+y,0,.603,.11,.604,tan,'stone')
   }
   g.pole(0,.656+y,0,.314,.121,tan,'stone')
   g.pole(0,.851+y,0,.407,.227,trim,'stone')
   for(let j=0;j<14;j++){
      const a=TAU*j/14
      g.beam(.17*Math.sin(a),.67+y,.17*Math.cos(a),.372*Math.sin(a),.937+y,.372*Math.cos(a),.054,tan)
      g.oval(.204*Math.sin(a),1.065+y,.2*Math.cos(a),.153,.144,.131,j%2?0x7f2635:0x4d6023)
   }
   g.pole(0,.957+y,0,.442,.068,tan,'stone')
   g.oval(0,1.099+y,0,.265,.169,.248,0x9c303a)
   g.block(0,0,.694,.659,1.256+y,'pot')
   g.mark(0,0,1.52,1.66)
 })
}
function canteen(g,b,e,t){
 const w=e.len,h=b.height,c=2.764
 g.box(0,h-.194,.133,w+.27,.357,.574,trim,'stone')
 for(const s of [-1,1]){
    const x=s*(w/2+c*2)/2,m=w/2-c*2
    for(let j=0;j<5;j++)g.box(x+(j-2)*.843,h*.5,.052,.018,h-.228,.059,trim,'solid',0,false)
    for(let j=1;j<=10;j++)g.box(x,j*.936,.052,m,.019,.059,trim,'solid',0,false)
    const title=s<0?'好老师要有':'落实四大战略'
    const words=s<0?['理想信念','道德情操','扎实学识','仁爱之心']:['学术立校','人才强校','开放兴校','文化润校']
    const letters={font:'kai',weight:800,color:'#91672b',shadow:true,h:151,spacing:.29}
    g.sign(title,x,7.803,.107,2.964,.406,letters)
    for(let j=0;j<4;j++)g.sign(words[j],x,6.829-j*.943,.109,3.089,.662,letters)
    for(const k of [1,2]){
       const a=s*k*c
       g.box(a,5.366,.257,.467,10.71,.537,0xbbaa94,'stone')
       if(k===1){
          g.box(a,7.317,.494,.484,5.759,.167,glass,'trim')
          for(const u of [-.161,0,.161])g.box(a+u,7.292,.577,.029,5.62,.059,0xd0c4b1,'trim')
          for(const y of [7.409,10.053])g.box(a,y,.546,.624,1.194,.296,tan,'stone')
          g.beam(a,6.654,.644,a,4.232,2.219,.038,grey,'trim')
       }
    }
    // Frosted panes level with the landing, below the side lights.
    const a=s*c*1.5
    g.box(a,1.628,.209,2.421,2.354,.237,0x819492,'wall')
    g.sign('北京联合大学师范学院',a,2.53,.347,2.241,.233,{font:'kai',color:'#313d43'})
    for(const k of [-.476,.49]){
       g.box(a+k,1.933,.357,.607,.867,.028,k>0?0xd3d1b1:0x4e7c92)
       for(let j=0;j<4;j++)g.box(a+k,2.237-j*.062,.38,.533-j*.064,.025,.01,white,'solid',0,false)
    }
 }
 // The darker outer glass encloses a double row of silver transoms.
 for(const [x,y,width,height] of [[0,7.479,10.663,5.897],[-4.148,3.586,2.373,2.128],[4.148,3.586,2.373,2.128]]){
    t.curtain(g,x,y,.128,width,height,.584,1.798,.058,0x787775,0x4e494c)
 }
 for(const level of [4.299,7.04])for(const dy of [-.113,0,.113])g.box(0,level+dy,.271,10.671,.055,.106,edge,'trim')
 g.box(0,2.086,.192,5.552,4.157,.372,0x403e38)
 t.curtain(g,0,1.994,.411,4.613,3.115,.529,2.991,.061,grey,0x565954)
 for(let i=0;i<4;i++){
    const x=(i-1.5)*1.113
    g.box(x,1.532,.545,1.036,2.237,.087,0x706f62,'glass')
    g.box(x+.482,1.526,.603,.044,2.247,.058,grey,'trim')
    g.box(x+.412*(i%2?1:-1),1.587,.676,.035,.563,.092,0xbaa88f,'trim')
 }
 g.box(0,2.693,.567,4.579,.079,.061,grey)
 g.box(0,3.908,.396,5.735,.772,.472,tan,'stone')
 g.box(0,4.144,1.388,6.658,.084,2.313,0x9eafb0,'glass')
 for(let i=-3;i<=3;i++)g.box(i*1.076,4.152,1.342,.057,.149,2.496,grey,'trim')
 g.box(0,4.183,2.583,6.723,.228,.088,0xb3baba,'trim')
 for(let j=0;j<3;j++){
    const d=2.134-.34*j,y=(j+1)*.139
    g.box(0,.055+y*.5,d/2,11.094,y,d,0xb9afa1,'stone')
    g.box(0,.052+y,d-.014,11.109,.029,.065,0xe4daca)
 }
 for(const s of [-1,1]){
    g.box(s*6.694,.259,.957,2.311,.431,1.917,0xc3b9a6,'stone')
    flowerUrn(g,s*6.691,1.043,.473)
    flowerUrn(g,s*8.796,1.114,.043)
    flowerUrn(g,s*3.302,.986,.475)
 }
 g.mark(0,1.254,14.476,3.873)
 g.light(0,3.764,1.983,38,9,0xffe2bd)
 g.doors.push({...g.point(0,1.703),name:'第十五食堂',kind:'canteen',yaw:-g.origin.angle,angle:g.origin.angle})
}
function lab(g,b,e,t){
 const h=b.height,w=e.len
 // The luminous panel starts just above the recess. The usable visible
 // light-coloured elevation starts inboard of the outermost OSM vertex.
 const k=w/2-1.806
 for(let i=0;i<11;i++){
   const y=1.337+i*2.121
   g.box(0,y,.055,w,.117,.136,0x796763,'solid',0,false)
 }
 for(let j=0;j<6;j++){
    const y=3.376+j*3.734
    t.pane(g,k-9.061,y,.149,1.524,1.706,0x544a42,0x77665c,2)
 }
 g.box(k+.934,h/2,.185,1.871,h,.574,0xd5c1af,'wall')
 g.sign('教师教育实验中心',k-3.535,15.998,.18,1.717,15.607,{vertical:true,font:'kai',color:'#86642f',shadow:true,spacing:.13})
 g.box(k-3.539,5.318,.331,7.413,5.1,.712,0xc3ae97,'stone')
 g.box(k-3.53,5.319,.714,7.135,4.621,.119,0x333236)
 for(let i=-4;i<=4;i++)g.box(k-3.53+.777*i,5.319,.782,.013,4.621,.021,0x424344,'solid',0,false)
 t.curtain(g,k-3.811,1.375,.246,6.776,2.648,1.11,.862,.085,0xbfb6a8,0x5d6256)
 for(let s of [-1,1]){
    g.box(k-3.595+s*2.938,1.453,.592,.273,2.897,.279,tan,'stone')
    g.block(k-3.595+s*2.938,.467,.325,.712,2.846,'column')
 }
 for(let j=0;j<=5;j++)g.box((j-2.5)*2.671,h+.736,0,.065,1.576,.069,grey)
 g.box(0,h+1.527,0,13.382,.072,.074,grey)
 g.box(0,h+.902,0,13.315,.035,.061,grey)
}

function office(g,b,e,t){
 const w=e.len,h=b.height
 g.box(0,.458,.049,w,.922,.179,0x99796b,'stone')
 for(let j=0;j<2;j++){
    const y=j?5.155:1.799
    g.box(0,y,.109,w,1.937,.125,0xa62d23,'wall')
    for(let i=0;i<13;i++){
       const x=(i-6)*w/13
       if(!j&&[3,6,12].includes(i)){
          t.pane(g,x,1.286,.173,1.811,2.591,0x514b43,0x877c69,2)
          g.box(x,2.788,.661,2.334,.157,1.246,0xe5deca,'trim')
          continue
       }
       t.pane(g,x,y,.165,1.565,1.781,0x736860,0x898477,2)
       if(!j){
          for(let t=-4;t<=4;t++)g.box(x+t*.174,y,.296,.019,1.863,.039,0x575345,'solid',0,false)
       }else if([0,1,4,7,11].includes(i)){
          g.slopeBox(x-.322,y-.283,.444,.567,.06,1.202,-.492,0xaca89c,'glass')
       }
    }
 }
 for(let j of [-18.64,-17.57,-13.48,-11.974,-8.87,-5.389,-2.483,-.705,6.436,16.766])t.cooling(g,j,3.681,.461)
 g.box(0,6.899,.45,11.922,1.371,.664,0x726958)
 g.box(0,6.902,.794,11.701,1.286,.079,0x282323)
 g.box(-3.191,4.667,.231,.821,.497,.054,0xc9bca9)
 g.sign('4号楼',-3.19,4.688,.265,.776,.36,{color:'#242521'})
 for(let i of [-13.969,-6.057,6.35,15.544]){
    g.pole(i,3.611,.301,.048,7.129,white,'trim')
    g.box(i,7.102,.308,.245,.312,.185,white)
 }
 for(const x of [-13.825,-6.872,3.165,6.121,9.641]){
    g.box(x,.322,.573,1.45,.567,.686,0x9f5142,'stone')
    shrub(g,x,.981,.695,.871,.797,.682,0x687737)
    g.block(x,.648,1.544,.912,1.368,'pot')
 }
}
function olderHall(g,b,e,t){
 const h=b.height,w=e.len,k=w/2
 g.box(0,9.236,.059,w,2.929,.227,0xa57f66,'wall')
 for(let j=0;j<3;j++)for(let i=0;i<13;i++){
    const x=w*((i+.5)/13-.5)
    t.pane(g,x,j*3.466+2.336,.188,1.29,1.953,0x54514e,j===1?edge:white,2)
 }
 for(const x of [-k,k])g.at(x,0,x<0?-HALF:HALF,()=>{
    g.box((x<0?-1:1)*5.003,6.518,.063,9.915,8.281,.211,0x6d7780,'wall')
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)t.pane(g,(x<0?-1:1)*(1.689+i*3.256),5.393+3.518*j,.185,1.526,1.84,0x4e5153,white,2)
 })
 for(const y of [3.75,7.154])g.box(0,y,.716,w,.354,1.591,0xb49278,'wall')
 for(let i=0;i<12;i++)g.box(w*((i+.5)/12-.5),3.485,1.23,.212,6.873,.273,0x927465,'wall')
 for(let i=0;i<7;i++)g.box(0,3.964+i*.129,1.415,w,.065,.045,0xcccac5)
 for(const side of [-1,1]){
    g.slopeBox(0,h-.392,-5.013+side*2.521,w+.593,.193,5.352,-side*1.161,0x665950)
 }
 g.block(0,.753,w,1.468,7.354,'wall')
}
function southDorm(g,b,e,t){
 const w=e.len
 g.box(0,1.377,.11,w,2.74,.134,0xb1a08a,'stone')
 for(let i=0;i<7;i++)g.box(0,.193+i*.387,.184,w,.035,.019,0x806c59,'solid',0,false)
 for(let j=0;j<2;j++){
    const y=4.764+2.857*j
    g.box(0,y,.121,w,1.523,.212,0x9d281f,'wall')
    for(let i=0;i<14;i++){
       const x=w*((i+.5)/14-.5)
       t.pane(g,x,y,.218,1.753,1.472,0x545858,0x846c5c,2)
       if(i%3===2){
          g.box(x,y-1.05,.497,1.512,.516,.659,0x57575a)
          for(let j=0;j<6;j++)g.box(x,y-1.371+j*.112,.87,1.593,.059,.101,white)
       }
    }
 }
}
// West side of the practice building is a dark open fin screen with a
// honeycomb installation. The individual partner emblems cannot be read.
function practice(g,b,e,t){
 const w=e.len,h=b.height
 g.box(0,h*.5,.027,w,h,.271,0x414553,'wall')
 for(let i=0;i<w/.189;i++){
    const x=i*.189-w*.5
    g.box(x,h*.5,.204,.074,h,.36,0x262c3a,'trim')
 }
 const r=.431
 for(let j=0;j<8;j++)for(let i=0;i<7;i++){
    const x=(i-3)*.874+.4*(j%2),y=h-.808-j*.715
    for(let k=0;k<6;k++){
       const a=k*PI/3,b=(k+1)*PI/3
       g.beam(x+r*Math.sin(a),y+r*Math.cos(a),.43,x+r*Math.sin(b),y+r*Math.cos(b),.43,.036,0x7caaac)
    }
    g.shape(g.ventGeo,x,y,.42,.395,.395,1,0xddded3,'solid')
    g.shape(g.ventGeo,x,y,.446,.144,.156,1,[0x93985f,0x4b748b,0x55876b][(i+j)%3],'solid')
 }
 g.sign('校外实践教学基地',w/2-.467,h-3.09,.429,.492,5.32,{vertical:true,color:'gold',font:'kai'})
}
const methods={'01':lab,'03':olderHall,'04':office,'05':southDorm,'06':practice}
export function teacherWest(g,b,t){
 const fn=b.name==='食堂东侧'?canteen:methods[b.code]
 if(!fn)return false
 const h=b.height
 const col=b.code==='01'?0xe2cfc6:b.code==='03'?0xd4b383:b.code==='06'?0x59606a:b.indoors?tan:0xf1dba0
 mass(g,b.ring,0,b.code==='03'?h-1:h,col,0xb8b4af)
 obstacle(g,b.ring,h,'building')
 for(const e of perimeter(b.ring))g.at(e.x,e.z,e.angle,()=>{
    if(e.i===b.front){fn(g,b,e,t);return}
    // Limit detail away from the surveyed elevations.
    if(b.code==='03'&&e.len<12)return
    if(e.len<4||b.indoors&&e.len<17.9)return
    if(b.indoors||b.code==='06'){
       for(let k=0;k<=Math.floor(e.len/2);k++)g.box(k*2-e.len*.5,h*.5,.043,.025,h,.078,0xa19881,'solid',0,false)
       for(let k=1;k<h;k++)g.box(0,k,.032,e.len,.023,.056,0xb3a58f,'solid',0,false)
       return
    }
    const n=Math.max(1,Math.floor(e.len/3.605))
    for(let i=0;i<n;i++)for(let j=0;j<b.floors;j++){
       t.pane(g,e.len*((i+.5)/n-.5),(j+.567)*(h-.329)/b.floors,.026,1.58,Math.min(1.747,(h-.741)*.49/b.floors),glass,edge,2)
    }
 })
 return true
}
