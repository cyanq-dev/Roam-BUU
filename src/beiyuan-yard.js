import {PI,HALF,dist,local} from './math.js'
import {mass,obstacle} from './surface.js'
import {fitness} from './fitness.js'
import {shrub} from './shrub.js'

const iron=0x234943,white=0xe9e9e5,steel=0x969c9d,yellow=0xe4a336
const slate=0x697079,frame=0x434b4a
function wallBoard(g,x,y,z,w,h){
 g.box(x,y,z,w,h,.061,slate)
 g.box(x,y,z+.042,w-.093,h-.087,.023,0xd7dbd2)
}
function whiteFront(g,b,{pane,cooling}){
 const a=g.plan.byWhite
 g.at(a.x,a.z,a.angle,()=>{
    g.at(0,0,-HALF,()=>{
      for(let j=1;j<=6;j++)g.box(6.108,j*1.084,.006,12.225,.015,.016,0x8c8a86,'solid',0,false)
      for(let j=0;j<6;j++)g.box(j*2.031,3.181,.006,.017,6.36,.017,0x939596,'solid',0,false)
      for(const x of [2.678,5.296,8.123]){
         g.box(x,4.652,.031,1.062,.872,.039,frame)
         g.box(x,4.652,.071,.982,.791,.023,0x7a8b90,'glass')
         g.box(x,4.652,.119,.06,.794,.056,steel)
      }
      pane(g,3.136,2.621,.065,.839,1.267,0x646e71,0xb9b5ad,1)
      cooling(g,2.082,2.841,.396)
      g.box(.696,2.643,.144,1.304,.218,1.176,white)
      for(const x of [5.687,6.558]){
         g.box(x,.409,.686,.938,.804,.739,0x694333)
         g.block(x,.687,.932,.808,1.876,'planter')
         for(let j=0;j<4;j++)shrub(g,x+.259*Math.sin(j*2.4),.907+j*.473,.613,.572,.516,.518,0x365931)
      }
    })
    g.at(8.924,0,PI,()=>{
       const w=8.924
       for(let j=1;j<=6;j++)g.box(w*.5,j*1.084,.006,w,.015,.018,0xa5a3a3,'solid',0,false)
       for(let j=0;j<6;j++)g.box((j+.4)*1.512,3.18,.006,.016,6.36,.018,0xa0a09e,'solid',0,false)
       g.box(4.41,1.525,.141,8.886,2.85,.253,0x71bdd2,'wall')
       g.box(4.471,2.886,.364,w+.023,.15,.922,0xb2c9c9)
       for(const x of [2.864,5.951]){
          g.box(x,1.245,.298,1.478,2.41,.147,0x686e73)
          g.box(x+.457,1.19,.388,.063,.361,.067,steel)
          g.box(x+.114,1.851,.391,.202,.224,.158,white)
       }
       for(const x of [.68,3.74])g.box(x,6.491,-.21,.27,.301,.156,inkMetal)
    })
    g.at(0,12.214,0,()=>{
       g.box(4.462,.174,.047,8.922,.29,.099,0x918b82)
       for(let i=0;i<=5;i++)g.box(i*1.666,3.181,.019,.013,6.339,.019,0x848485,'solid',0,false)
       for(let i=1;i<=5;i++)g.box(4.462,i*1.078,.019,8.924,.013,.019,0xa8aaa7,'solid',0,false)
    })
 })
}
const inkMetal=0x282d34
function westStrip(g,b,{pane}){
 const a=g.plan.byLow
 g.at(a.x,a.z,a.angle+HALF,()=>{
    const span=50.524
    g.box(-span*.5,.253,.041,span,.458,.084,slate,'stone')
    g.box(-span*.5,4.306,.119,span,.081,.34,0xb6b3a7)
    g.slopeBox(-span*.5,4.451,-1.356,span+.067,.072,3.31,-.329,0xb9b8b5,'trim')
    g.slopeBox(-span*.5,4.451,-4.412,span+.067,.072,2.851,.329,0xb9b8b5,'trim')
    for(const x of [-1.336,-2.889,-5.718,-7.318,-11.181,-15.443,-18.872,-27.713,-34.785,-40.537,-43.064,-47.717]){
       pane(g,x,2.264,.026,1.016,1.384,0x647277,white,2)
    }
    for(const x of [-4.335,-9.216,-14.08,-23.974,-37.414,-45.838]){
       g.box(x,1.416,.028,1.061,2.537,.107,0xafa99f)
       g.box(x,1.423,.114,.942,2.427,.11,white)
       g.box(x,2.132,.189,.586,.398,.023,slate)
       g.box(x+.342,1.443,.231,.143,.048,.078,steel,'trim')
       g.box(x,3.126,.754,1.478,.095,1.725,0xe5e3d9)
       for(const s of [-1,1])g.beam(x+s*.531,3.539,.024,x+s*.531,3.121,1.319,.024,steel,'trim')
       g.box(x,.133,.426,1.482,.254,.852,0xccbda4,'stone')
    }
    for(let i=0;i<2;i++){
       const s=1-i*2
       g.box(-7.111+s,1.482,.415,1.583,2.753,.139,white,'wall',-.48)
       g.box(-7.111+s,1.992,.538,.399,.398,.052,slate,'solid',-.48)
    }
    g.box(-5.406,.224,.907,9.843,.421,1.664,0xb7b3a6,'stone')
    g.block(-5.406,.817,9.794,1.653,.459,'step')
    g.beam(-9.425,.363,1.699,-1.307,.363,1.699,.024,steel)
    g.beam(-9.425,1.287,1.699,-1.307,1.287,1.699,.026,steel)
    for(let j=0;j<=37;j++)g.pole(-9.425+j*.219, .853,1.699,.015,.879,steel)
 })
}
export function southLaneBlock(g,b,m){
 mass(g,b.ring,0,b.height,b.facade==='byWhite'?0xebedef:0xeaddb9,0xbebeba)
 obstacle(g,b.ring,b.height)
 if(b.facade==='byWhite')whiteFront(g,b,m)
 else westStrip(g,b,m)
}
function lantern(g,x,z){
 g.pole(x,1.701,z,.043,3.306,inkMetal)
 g.pole(x,.43,z,.117,.83,0x4e4b40)
 for(const s of [-1,1]){
    g.beam(x,2.939,z,x+s*.396,3.301,z,.028,inkMetal)
    g.beam(x+s*.396,3.301,z,x+s*.544,3.262,z,.031,inkMetal)
    g.oval(x+s*.534,3.071,z,.173,.173,.173,0xffefc7,'light')
 }
 g.block(x,z,.212,.213,3.32,'post')
 g.light(x,3.03,z,31,8,0xffedc9)
}
function markEdge(g,a,b,y,c=yellow,w=.092){
 const d=dist(a,b)
 g.tile((a.x+b.x)/2,(a.z+b.z)/2,w,d,c,'solid',y,Math.atan2(b.x-a.x,b.z-a.z))
}
function fitnessLane(g){
 // Road and exercise strip on opposite sides of the curb. Coordinates
 // were back-projected from the lower corners of the gate and railings.
 const top=-55.231,west=-60.06,k=.04461
 const C=(x,t)=>({x:x+(t-36.16)*k,z:t})
 const a=C(top,36.16),b=C(top,100.76)
 const c=C(west,36.16),d=C(west,100.76)
 const x=(a.x+b.x+c.x+d.x)/4
 const ang=Math.atan(k)
 g.tile(x,68.46,5.163,65.527,0xe7e5dd,'road',.044,ang)
 g.tile(x+4.572,68.46,4.545,65.371,0xd2cbbc,'pave',.039,ang)
 for(const u of [top,west]){
    markEdge(g,C(u,37.016),C(u,u===top?94.243:99.827),.062)
    if(u===top){
       const m=C(u+.135,65.626)
       g.box(m.x,.093,m.z,.187,.139,57.217,0x9e9c98,'stone',ang)
    }
 }
 // The yellow line turns toward the end of the stair, while the drive
 // continues along the front facade. Tangent and bend follow view C.
 const toe=C(top,94.243),radius=3.047
 let from=toe
 for(let i=1;i<=16;i++){
    const t=HALF*i/16,r=radius
    const to=i===16?{x:-47.34,z:toe.z+radius}:{x:toe.x+r*(1-Math.cos(t)),z:toe.z+r*Math.sin(t)}
    if(i===16){
       const prev={x:toe.x+radius,z:toe.z+radius}
       markEdge(g,from,prev,.062)
       from=prev
    }
    markEdge(g,from,to,.062)
    const theta=Math.atan2(to.x-from.x,to.z-from.z)
    const h={x:(from.x+to.x)*.5,z:(from.z+to.z)*.5}
    g.box(h.x+.15*Math.cos(theta),.092,h.z-.15*Math.sin(theta),.182,.142,dist(from,to)+.022,0x9e9c98,'stone',theta)
    from=to
 }
 g.tile(-49.891,99.579,8.094,4.445,0xe7e5dd,'road',.043)
 for(const j of [48.18,52.79,57.588]){
   const u=C(top-2.46,j)
   g.tile(u.x,u.z,4.924,.073,j===48.18?slate:yellow,'solid',.061,ang)
 }
 // White bent direction arrows along the lane.
 g.at(-55.196,93.48,ang,()=>{
    g.tile(0,0,.138,2.233,white,'solid',.064)
    g.tile(.377,1.088,.829,.141,white,'solid',.065,-.08)
    for(const s of [-1,1])g.tile(.647,1.092+s*.124,.423,.141,white,'solid',.066,s*.726)
 })
 // Overhead truss, readable against the sky in all three approach shots.
 const ox=-52.453,oz=84.106
 for(let i=0;i<2;i++){
   const z=oz+i*.37
   for(const s of [-.239,.239]){
     g.box(ox+s,2.863,z,.067,5.709,.062,slate,'trim')
     g.beam(ox+s,3.477,z,ox+s*5.783,5.283,z,.053,slate)
   }
   for(let j=0;j<11;j++)g.box(ox,.241+j*.51,z,.514,.048,.05,slate)
   for(let h of [5.292,5.655])g.box(-54.019,h,z,13.086,.071,.063,slate,'trim')
   for(let j=0;j<30;j++){
      const u=-60.423+j*.437
      g.beam(u,5.284,z,u+.311,5.655,z,.021,slate,'trim')
      g.beam(u+.311,5.655,z,u+.437,5.284,z,.021,slate,'trim')
   }
 }
 g.block(ox,oz+.21,.507,.509,5.747,'post')
 g.block(-54.019,oz+.18,13.086,.488,5.688,'canopy',0,5.242)
}
function athlete(g,x,y,z,k){
 const c=k%2?0xe6ab42:0xcc6742
 g.oval(x+.024,y+.421,z,.106,.114,.063,c)
 g.beam(x+.038,y+.289,z,x-.099,y-.12,z,.089,c)
 g.beam(x-.088,y-.149,z,x+.175,y-.27,z,.071,c)
 g.beam(x+.175,y-.27,z,x+.239,y-.622,z,.041,c)
 g.beam(x-.104,y-.137,z,x-.348,y-.383,z,.051,c)
 g.beam(x-.348,y-.383,z,x-.535,y-.22,z,.045,c)
 g.beam(x-.016,y+.202,z,x+.382,y+.088,z,.056,c)
 g.beam(x+.382,y+.088,z,x+.497,y+.311,z,.048,c)
 g.beam(x-.016,y+.202,z,x-.359,y+.061,z,.077,c)
}
function courtLights(g,x,z){
 g.pole(x,3.948,z,.064,7.856,white,'trim')
 g.box(x,7.851,z,1.018,.074,.114,white,'trim')
 for(let s of [-.285,.285]){
    g.slopeBox(x+s,7.877,z,.441,.068,.446,.124,slate)
    g.slopeBox(x+s,7.82,z,.397,.038,.38,.122,0xfff5df,'light',false)
 }
 g.light(x,7.335,z,258,31,0xe5f0ff)
 g.block(x,z,.152,.152,7.904,'post')
}
function netLine(segments,x,z,a,b,along=false){
 // Segments are relative to the pitch to keep all openings in the
 // same datum as the road and the separate field outlines.
 if(along)segments.push([x,(a+b)/2,b-a,HALF])
 else segments.push([(a+b)/2,z,b-a,0])
}
export function byFields(g,mesh){
 const t=g.plan.sports[0]
 g.at(t.x,t.z,t.angle,()=>{
    const edges=[]
    const south=50.346,west=-25.441,east=38.382,north=-55.314
    // Four tall panels around the courts have the service gaps seen from
    // the curved track, in addition to the south double-leaf gate.
    const across=(z,a,b)=>netLine(edges,0,z,a,b)
    const down=(x,a,b)=>netLine(edges,x,0,a,b,true)
    across(south,west,-8.489)
    across(south,-2.519,east)
    down(west,-54.73,-26.335)
    down(west,23.38,south)
    across(north,west,10.53)
    across(north,15.119,east)
    for(const [a,b] of [[north,-27.581],[-24.456,8.153],[11.67,south]])down(21.588,a,b)
    for(const [a,b] of [[north,-12.027],[-8.845,2.646],[6.94,south]])down(east,a,b)
    for(const z of [-22.713,11.127])across(z,24.387,east)
    for(const v of [-8.489,-2.519]){
       g.box(v,2.131,south,.116,4.216,.121,iron,'trim')
       const sg=v< -5?1:-1
       edges.push([v+.763*sg,south-.568,1.943,sg*.642])
    }
    g.box(-5.504,4.214,south,6.061,.109,.146,iron,'trim')
    g.block(-5.504,south,6.03,.147,4.266,'canopy',0,4.086)
    mesh(g,0,0,edges,3.862)
    lantern(g,-1.289,south+.374)
    for(let j=0;j<4;j++)shrub(g,-1.762+1.374*j,.56,south+.512,.989,.549,.585,0x486538)
    for(let i=0;i<8;i++){
       const z=-49.671+i*12.726
       courtLights(g,38.622,z)
       if(i===3||i===4)continue
       const len=10.41,wh=i===7?7.388:len
       g.block(39.079,z,.791,wh,.942,'hedge')
       g.box(39.079,.412,z,.707,.808,wh,0x587037,'wall')
       for(let j=0;j<7;j++)shrub(g,39.079,.76,z+(j-3)*wh/7,.481,.38,wh*.123,0x526f38)
       g.tile(39.641,z,.084,wh,yellow,'solid',.064)
       g.at(38.53,z,HALF,()=>athlete(g,0,2.868,0,i))
    }
    for(const z of [-46.306,-34.8,-4.06,24.177,41.471])courtLights(g,21.362,z)
    for(const u of [1.584,12.378,-17.81])g.at(u,south-.088,PI,()=>athlete(g,0,2.852,0,1))
    g.tile(29.868,-22.59,16.7,64.756,0xa45140,'rubber',.039)
    g.tile(29.868,29.938,16.7,36.793,0x437768,'rubber',.039)
 })
 g.at(g.plan.offset.x,g.plan.offset.z,0,()=>{fitnessLane(g);fitness(g);cases(g)})
}

// On the grass strip opposite the courts, the glazed cases face the
// footpath. Legible text and schedule below describe the game only.
function cases(g){
 g.at(-9.357,-4.245,-HALF+.0641,()=>{
   for(let i=0;i<3;i++){
      const mid=(i-1)*9.48
      g.at(mid,0,0,()=>{
         for(const s of [-1,1]){
            g.pole(s*3.801,1.283,0,.073,2.418,slate,'trim')
            g.pole(s*3.801,1.945,.038,.035,.484,frame)
         }
         g.box(0,1.727,0,7.735,1.311,.167,slate)
         for(let j=-1;j<=1;j++){
            const x=j*2.515
            g.box(x,1.728,.096,2.454,1.206,.061,0xbacbc6)
            g.box(x,2.167,.136,2.396,.241,.042,0x488698)
            if(j===0)g.sign(['场地活动','运动记录','校园留影'][i],x,2.161,.163,.996,.187)
            for(let k=-1;k<=1;k++){
               const t=x+k*.795
               g.box(t,1.594,.136,.729,.816,.032,0xdadfd8)
               g.box(t,1.898,.164,.612,.092,.022,(i+k)%2?0x9aa988:0x6894a6)
               for(let q=0;q<5;q++)g.box(t,1.804-q*.123,.174,.592-(q%2)*.089,.033,.013,0x92a5ab)
            }
         }
         g.slopeBox(0,2.487,.038,8.139,.091,1.136,-.184,0x637171,'trim')
         g.box(0,2.396,.614,8.152,.115,.077,slate)
         g.block(0,0,7.742,.171,2.528,'post')
         g.box(0,.432,1.047,8.394,.78,.731,0x48622e,'wall')
         g.block(0,1.046,8.406,.76,.945,'hedge')
         for(let j=-7;j<=7;j++)shrub(g,.527*j,.757,1.053,.552,.298,.399,0x536c31)
         g.tile(0,1.589,8.632,.082,yellow,'solid',.064)
      })
   }
   lantern(g,-13.849,.288)
 })
 const top=(x,z)=>({x,z})
 markEdge(g,top(-14.036,-27.61),top(-15.308,-46.185),.062)
 markEdge(g,top(-11.998,-23.054),top(-1.267,-23.175),.063)
 g.tile(-6.274,-25.387,12.494,3.623,0xd7ccc0,'pave',.042,.013)
 g.tile(-10.469,-24.414,.071,2.231,white,'solid',.057)
}
