import * as T from 'three'
import {HALF,PI} from './math.js'
import {mass,obstacle} from './surface.js'
import {perimeter} from './outlines.js'
import {shrub} from './shrub.js'

const zinc=0xb4babe,glass=0x6b797b,wall=0xe7d1a8,ink=0x454545,white=0xf8f7ed,red=0x9a1b28
const t=.545,h=4.466,D=13.546
function steps(g,w,rise,apron,len,n){
 if(apron>0)g.box(0,rise/2,apron/2,w,rise,apron,0xbab5ae,'stone')
 const tread=(len-apron)/n
 for(let i=0;i<n;i++){
    const y=rise-(rise-.059)*i/n,z=apron+tread*(i+.5)
    g.box(0,y*.5,z,w,y,tread+.004,0x908982,'stone')
    g.box(0,y-.021,z+.009,w+.014,.042,tread+.018,0xc6bfba,'stone')
    g.box(0,y-.033,z+tread*.5+.021,w,.026,.011,0x7d756b)
 }
}
function kitchen(g,b){
 mass(g,b.ring,0,b.height,wall,0x837d6b)
 obstacle(g,b.ring,b.height)
 for(const e of perimeter(b.ring))g.at(e.x,e.z,e.angle,()=>{
    g.box(0,b.height-.062,0,e.len+.066,.119,.136,0x635e51,'trim')
    for(const y of [1.549,3.653,5.452])g.box(0,y,.007,e.len,.015,.021,0x8c7856,'solid',0,false)
    g.box(0,.184,.021,e.len,.369,.055,0xa99b7e,'stone')
    const n=Math.max(1,Math.round(e.len/2.942))
    for(let i=1;i<n;i++)g.box(e.len*(i/n-.5),3.39,.011,.011,6.626,.024,0xbba37a,'solid',0,false)
 })
 const P=g.plan.byKitchen
 g.at(P.x,P.z,0,()=>{
    g.box(.092,3.984,.488,6.743,.222,1.042,0xdfd4bc,'stone')
    g.box(.092,3.87,.488,6.743,.047,1.047,0xc8c5be)
    g.box(1.184,4.25,.91,.046,.404,.068,0x56554c)
    g.box(1.184,4.462,.865,.142,.125,.493,0x41413e)
    g.box(0,1.973,.052,3.139,3.157,.132,0xa79478)
    g.box(0,1.963,.138,3.034,3.095,.086,0x394243)
    g.box(0,1.963,.192,2.995,3.051,.04,0x576566,'clearGlass')
    for(const x of [-1.48,-.932,-.465,0,.466,.933,1.48]){
       const main=Math.abs(x)>.85
       g.box(x,main?1.963:1.57,.235,.036,main?3.046:2.214,.044,zinc,'trim')
    }
    for(const y of [.507,2.689,3.474])g.box(0,y,.247,y===3.474?3.01:1.889,.055,.052,zinc,'trim')
    g.box(.21,1.563,.284,.021,.973,.058,zinc)
    g.sign('饮食中心第五食堂',0,3.219,.246,1.622,.237,{color:'#ead2c6',weight:700})
    g.sign('风味餐厅',0,2.946,.246,.919,.206,{color:'#e2c9ac'})
    for(const [i,s] of [...'欢迎光临'].entries()){
       const x=i<2?-1.133:.541,y=i%2?1.391:2.02
       g.sign(s,x,y,.289,.361,.417,{font:'kai',color:i<2?'#d6ebf5':'#f5e5a0'})
    }
    g.box(2.311,2.489,.076,.873,.381,.061,0x383c45)
    g.sign('风味餐厅',2.311,2.489,.119,.726,.154,{font:'kai',color:'#f2d898'})
    g.box(-1.947,2.414,.058,.34,.441,.047,zinc)
    for(const y of [2.224,2.279,2.607])g.box(-1.947,y,.087,.276,.019,.012,0x2d5379)
    steps(g,4.28,.438,.982,2.042,3)
    g.light(.13,3.606,.58,7,5.842)
    g.mark(0,.986,5.124,3.066)
    g.doors.push({...g.point(0,1.396),name:b.name,yaw:0,angle:0,kind:'canteen',caption:'饮食中心第五食堂'})
    g.box(-4.89,.86,.319,1.041,.916,.491,0xd9d9cf)
    g.at(-4.787,.597,0,()=>{
       g.oval(0,.864,.005,.337,.337,.032,0x72746f)
       for(let k=-5;k<=5;k++)g.box(0,.864+k*.054,.047,.634,.024,.028,zinc)
    })
 })
}
function panelLights(g,x,w,cols=2){
 g.box(x,2.514,.048,w+.087,1.539,.098,0xabafb0)
 g.box(x,2.514,.109,w,1.479,.036,glass,'clearGlass')
 g.box(x,2.813,.142,w,.044,.068,0xdddeda)
 for(let i=0;i<=cols;i++)g.box(x+w*(i/cols-.5),2.513,.15,.038,1.49,.041,0xd2d3cd)
 g.box(x,1.755,.132,w+.065,.053,.16,zinc)
}
function panelBody(g,b){
 mass(g,b.ring,0,h,0xdde4e6,0x9397a7,'solid')
 obstacle(g,b.ring,5.479)
 for(const e of perimeter(b.ring)){
    g.at(e.x,e.z,e.angle,()=>{
       g.box(0,t*.5,.027,e.len,t,.095,0x928d86,'wall')
       g.box(0,t,.035,e.len,.032,.123,0xcac6be)
       for(let i=1;i<6;i++)g.box(0,t*i/6,.079,e.len,.01,.016,0x736f6d,'solid',0,false)
       const n=Math.round(e.len/1.122)
       for(let j=0;j<=n;j++){
          const x=e.len*(j/n-.5)
          g.box(x,2.52,.017,.012,3.907,.042,0xa6aeb2,'solid',0,false)
       }
    })
 }
 const S=g.plan.byPanel
 g.at(S.x,S.z,0,()=>{
    // Roof with an east-west ridge and parallel edge drip lines.
    for(const side of [-1,1]){
       const L=D*.5+.246
       g.slopeBox(8.619,4.985,-D*.5+side*L*.5,17.712,.103,L+.049,-.931*side,0xb3b9b5,'trim')
       for(let j=0;j<39;j++)g.slopeBox(-.147+.46*j,5.051,-D*.5+side*L*.5,.031,.042,L,-.931*side,0x8f9b9f,'solid',false)
       g.box(8.619,4.5,-D*.5+side*L,17.766,.14,.079,0x848b89,'trim')
       for(const x of [-.178,17.391])g.slopeBox(x,4.995,-D*.5+side*L*.5,.264,.154,L+.046,-.947*side,0x8e969b,'trim')
    }
    for(const [x,a] of [[0,-HALF],[17.21,HALF]]){
       g.at(x,-D*.5,a,()=>{
          const triangle=new T.Shape()
          triangle.moveTo(-D*.5,4.397);triangle.lineTo(0,5.47);triangle.lineTo(D*.5,4.397);triangle.closePath()
          const tri=g.own(new T.ShapeGeometry(triangle))
          g.shape(tri,0,0,.012,1,1,1,0xdbe1e5)
       })
    }
    for(const cx of [2.4316,7.351,11.741])panelLights(g,cx,2.833)
    g.box(.183,2.502,.096,.061,3.979,.098,zinc)
    for(const x of [1.03,5.421,10.028])g.beam(x,4.554,.3,x+.534,t,.104,.011,0x777871)
    g.at(0,-D*.5,-HALF,()=>{
       const u=D*.5-4.898
       steps(g,D,.545,.16,.79,3)
       g.box(u,1.925,.076,1.682,2.758,.143,zinc)
       g.box(u,1.707,.165,1.614,2.282,.051,0x414248)
       g.box(u,3.111,.173,1.611,.337,.04,glass,'clearGlass')
       g.box(u,3.111,.223,.034,.41,.046,white)
       for(let s of [-1,1]){
          const x=u+.411*s
          if(s>0){
             g.box(x,1.712,.214,.807,2.274,.063,0xddddd9)
             g.box(x,2.252,.26,.697,1.121,.041,glass,'glass')
          }else g.at(u-.818,.184,-1.156,()=>{
             g.box(.409,1.712,0,.813,2.274,.057,0xd2d3cd)
             for(const face of [-1,1])g.box(.409,2.252,.044*face,.726,1.082,.041,glass,'glass')
          })
       }
       panelLights(g,u+.823+1.141,2.241)
       panelLights(g,u-1.573,1.451,1)
       panelLights(g,-4.052,2.026)
       g.mark(.043,.566,14.42,2.166)
       for(let i=0;i<=5;i++)g.pole(-D*.5+.552*i,.497,.85,.025,.855,zinc)
       g.beam(-D*.5,.925,.85,-D*.5+2.76,.925,.85,.033,zinc)
    })
 })
}


// Red sail and the fence in front, seen at 132–139 s. Only keep the
// two legible inscriptions. Decorative curves are drawn for the game.
function sail(g){
 const hull=new T.Shape()
 hull.moveTo(-2.014,.24);hull.lineTo(-3.097,1.944)
 hull.quadraticCurveTo(-3.128,2.044,-2.894,2.018)
 hull.lineTo(1.279,1.221);hull.lineTo(2.617,1.453)
 hull.lineTo(2.196,.259);hull.lineTo(-2.014,.24)
 const shape=g.own(new T.ExtrudeGeometry(hull,{depth:.19,bevelThickness:.019,bevelSize:.035,bevelSegments:2,curveSegments:8}))
 g.shape(shape,0,0,-.097,1,1,1,red)
 g.box(0,.154,0,5.369,.272,.789,0xe4e3d9,'stone')
 g.oval(.126,.263,.134,2.271,.437,.126,0x398bb0)
 g.beam(-2.34,.98,.119,-1.63,.98,.119,.023,0xe7d197)
 g.beam(-1.833,.98,.121,-1.833,1.594,.121,.016,0xe7d197)
 for(let i=0;i<=14;i++)g.beam(-1.848,1.102+i*.03,.117,-2.233+.024*i,1.071+i*.03,.117,.017,0xe7d197)

 g.oval(.337,.356,.174,1.937,.374,.116,0xede6d6)
 g.box(.067,1.868,0,.158,1.432,.157,red)
 for(let i=0;i<2;i++){
    const x=i?.33:-.246,y=i?2.453:1.889
    g.box(x,y,.025,2,.406,.281,red)
    for(const a of [-1,1])g.oval(x+a*.965,y,.019,.159,.206,.142,red)
    g.sign(i?'立德树人':'学以致用',x,y,.177,1.517,.302,{spacing:.242,font:'kai'})
 }
 g.mark(0,0,6.611,1.123)
 g.block(0,0,5.374,.766,1.533,'monument')
}
function walk(g){
 const P=g.plan.byPanel
 g.at(P.x,P.z,0,()=>{
    const length=8.667
    g.box(-.957,.083,length*.5,.158,.079,length,0xc1bdb1,'stone')
    for(const y of [.224,.512])g.box(-.932,y,length*.5,.036,.064,length,white)
    for(let i=0;i<=32;i++){
       const end=i%8===0
       const z=length*i/32
       g.box(-.926,.369,z,end?.066:.034,.529,end?.066:.042,end?0x356889:white)
       g.oval(-.926,.632,z,.022,.034,.023,white)
    }
    g.block(-.944,length*.5,.159,length,.619,'rail')
    for(const s of [0,1,2]){
       const z=1.224+s*3.133
       g.pole(-.137,.277,z,.182,.292,0xb4674b)
       g.pole(-.137,.417,z,.216,.085,0x944639)
       shrub(g,-.137,.602,z,.327,.247,.378,0x4e6a37)
    }
    g.at(4.21,2.585,-.087,()=>sail(g))
    // The three piers lie just east of the paving, not on the walk.
    for(let i=0;i<=2;i++){
       const x=-.834+i*3.272
       g.beam(x,.092,.172,x,.941,.172,.022,0xd6d1c1)
       if(i)g.beam(x-3.272,.924,.172,x,.924,.172,.008,0xa35539)
    }
    g.beam(-.835,.926,.172,-.835,.926,8.25,.012,0xb36537)
    g.beam(-.835,.926,8.25,-.835,.157,8.25,.021,zinc)
    g.pole(1.825,.967,.901,.074,1.769,0x60503d)
    for(let j=-2;j<=2;j++){
       const x=1.873+j*.371,y=2.193+Math.cos(j)*.386,z=1.243+.467*Math.sin(j)
       g.beam(1.843,.741,.883,x,y,z,.041,0x615039)
       shrub(g,x,y,z,.724,.723,.619,0x597242)
    }
    g.box(-4.371,.328,-4.38,1.185,.545,24.344,0x5c7031)
    g.block(-4.362,-4.381,1.275,24.362,.698,'hedge')
    for(let j=0;j<28;j++){
       const z=-16.046+j*.867
       shrub(g,-4.33,.484+g.rand(-.032,.036),z,.705,.383,.764,j%3===0?0x7d9131:0x7a872e)
       g.mark(-4.307,z,2.521,2.531)
    }
    g.box(-3.539,.068,-4.452,.218,.024,24.489,0xb7b29f,'stone')
    g.box(-1.107,.068,-4.381,.296,.029,24.562,0xbcae96,'stone')
    for(let j=-17;j<=9;j++)g.box(-2.324,.036,j*.893,2.152,.008,.014,0x928979,'solid',0,false)
    g.tile(-2.351,-3.955,2.189,24.682,0xd1cfcd,'pave',.033)
    g.pole(-2.616,.084,2.118,.397,.022,0x766f66)
    g.pole(-2.616,.099,2.118,.358,.012,0x514d43)
    for(let i=-3;i<=3;i++)g.box(-2.616,.108,2.118+i*.088,.648-.021*i*i,.009,.029,0x71665c)
 })
}
export function foodBlock(g,b){
 if(b.facade==='byDining')kitchen(g,b)
 else {panelBody(g,b);walk(g)}
}

