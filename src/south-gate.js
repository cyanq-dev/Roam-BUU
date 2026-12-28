import * as T from 'three'
import {PI,HALF,local,clamp} from './math.js'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {flight} from './steps.js'
import {foldingGate} from './robot-yard.js'
import {hatching} from './beiyuan-gate.js'
const chalk=0xebe9e4,linen=0xedece6,black=0x2c3336,stone=0xc0b8a8
const silver=0xb5bdbb,iron=0x656360,edge=0xcecdc6,frame=0xd8ddd9,red=0xcf3724

// The frame projects from the south masonry, with the glass doors behind
// the outer piers. Rectified dimensions and source locations in
// tools/south-gate-solve.py. The 2015 rooftop sign does not appear in
// either 2021 or 2025 and is intentionally absent here.
function doors(g,b,pane,curtain){
 const t=b.stairs
 flight(g,b,{color:0xbcb7ae,rail:false,cheeks:true,edge:0xaca697})
 g.at(t.x,t.z,t.angle,()=>{
   const H=12.34
   for(let x of [-7.471,-3.273,3.273,7.471]){
     const outer=Math.abs(x)>5,w=outer?1.055:1.031
     g.box(x,(H+t.h)/2,1.359,w,H-t.h,2.717,stone,'stone')
     g.block(x,1.359,w,2.717,H,'column')
     for(let i=1;i<11;i++)g.box(x,t.h+i*1.012,2.721,w,.012,.02,0x777775,'solid',0,false)
   }
   for(let u of [8.728,11.813]){
      g.box(0,u,2.094,15.991,1.013,1.241,stone,'stone')
      g.box(0,u-.552,2.242,15.76,.091,1.264,0x756e63)
      for(let i=-7;i<=7;i++)g.box(i*1.023,u,2.732,.014,1.01,.026,0x998d7a,'solid',0,false)
   }
   for(let k of [-1,1]){
      curtain(g,5.121*k,3.051,.847,3.69,3.905,1.296,1.142,.069,silver,0x4f6c79)
      g.block(5.126*k,.51,3.73,.956,5,'glass')
   }
   g.box(0,3.237,.519,5.876,4.26,.723,0x383b3b,'trim')
   for(let i=-2;i<=2;i++){
     const x=i*1.093
     g.box(x,2.63,.939,1.06,3.003,.174,silver,'trim')
     g.box(x,2.663,1.043,.958,2.783,.061,0x577081,'glass')
     g.box(x,2.61,1.088,1.053,.121,.034,0x225485)
     g.box(x,1.31,1.076,1.03,.18,.035,0x82898b,'trim')
     g.box(x,1.98,1.077,1.052,.049,.034,silver)
     g.box(x+(.32*(i%2?1:-1)),2.49,1.16,.044,.65,.052,frame,'trim')
   }
   g.block(0,.621,5.865,1.239,4.9,'door')
   g.box(0,4.628,.939,5.641,.956,.191,0x25282a)
   g.box(3.261,4.121,2.759,.768,.329,.094,0xebe7e1)
   g.sign('实验楼',3.261,4.116,2.815,.691,.243,{color:'#34434a'})
   g.box(3.261,3.216,2.749,.437,.931,.119,0x4f575d,'trim')
   for(let i=0;i<4;i++)g.box(3.261,3.214+i*.081,2.816,.308,.016,.024,0xcdc6af,'solid',0,false)
   // Fascia shadow, bracing rods, and the soffit seen from under the canopy.
   g.box(0,5.919,4.018,13.5,.667,6.196,0xe4e3de,'wall')
   g.box(0,6.281,4.013,13.558,.139,6.379,0xafb4b3,'trim')
   g.box(0,6.077,7.141,13.49,.093,.152,0x5c6061,'trim')
   g.box(0,5.661,7.148,13.349,.077,.101,0x7d837f)
   for(let x of [-6.16,-2.805,2.805,6.16])g.beam(x,8.591,2.609,x,6.329,6.725,.048,iron)
   for(let x=-6;x<=6;x+=1.5){
      g.box(x,5.58,4.731,.019,.02,4.652,0x918e81,'solid',0,false)
      for(let z of [3.61,5.828])g.pole(x*.89,5.553,z,.096,.034,0xfff3d2,'light')
   }
   g.block(0,4.03,13.49,6.12,6.42,'canopy',0,5.531)
   g.light(0,5.493,4.916,41,13)
   g.tile(0,3.98,12.45,3.8,0xffcc7a,'pool',t.h+.073)
 })
}

export function labBuilding(g,b,{pane,curtain}){
 const h=b.height,datum=(j)=>j===10?h-4.329:3.372+j*3.983
 mass(g,b.ring,0,h,chalk,0xbcbfbf)
 obstacle(g,b.ring,h)
 for(const e of perimeter(b.ring)){
    const span=e.len
    g.at(e.x,e.z,e.angle,()=>{
       g.box(0,h-.09,-.147,span+.036,.182,.383,edge)
       if(Math.cos(e.angle)>.78)return
       // The short western end is visible at the left edge of both views.
       const n=span>36?24:3,cell=(span-1.64)/n
       for(let j=0;j<11;j++){
          const y=datum(j)
          if(e.i===4){
             g.box(0,y+1.956,1.057,span+.176,.436,2.226,frame,'wall')
             g.box(0,y+.602,1.23,span-.948,2.331,.091,0x506a7d,'glass')
          }
          for(let i=0;i<n;i++)pane(g,(i+.5-n/2)*cell,y,.028,cell*(j===10?.708:.58),j===10?2.94:2.16,0x607e88,silver,j===10?4:2)
          g.box(0,y-1.535,.042,span,.067,.131,0xd6d6d2,'solid',0,false)
       }
    })
 }
 const t=b.stairs
 g.at(t.x,t.z,t.angle,()=>{
    const unit=b.unit,center=b.axis+g.plan.offset.x-t.x
    const X=i=>center+i*unit
    const left=X(-14),right=X(10),W=right-left
    const paint=[0x5e808f,0x6a8694,0x577582,0x51707f,0x76969d]
    // Dim horizontal ribbon behind each pair of top-opening panes.
    function lens(x,y,w,hh,c,cols=2){
       g.box(x,y,.044,w+.241,hh+.158,.097,0x898783,'solid',0,false)
       g.box(x,y,.119,w,hh,.074,c,'glass',0,false)
       for(let s of [-1,1])g.box(x+s*(w*.5+.005),y,.168,.049,hh,.091,frame,'solid',0,false)
       for(let i=1;i<cols;i++){
          const dx=cols===2?-.185*w:(i/cols-.5)*w
          g.box(x+dx,y-(cols===2?.15:0),.192,.051,cols===2?hh-.45:hh,.073,frame,'solid',0,false)
       }
       g.box(x,y+hh*.151,.188,w,.064,.068,frame,'solid',0,false)
       if(cols===2)g.box(x,y+hh*.211,.187,w,.091,.065,black,'solid',0,false)
       else g.box(x,y-hh*.234,.179,w,.061,.092,frame,'solid',0,false)
       g.box(x,y-hh*.5-.037,.178,w+.171,.111,.271,frame,'solid',0,false)
    }
    for(let j=0;j<11;j++){
       const y=datum(j),top=j===10
       for(let i=-14;i<10;i++){
          if(i>=-2&&i<=1)continue
          const x=X(i+.5)
          lens(x,y,top?2.891:2.117,top?2.902:2.129,paint[(j*4+(i+14)*3)%5],top?3:2)
          if(top)g.box(X(i+.99),y+.536,.331,.69,5.774,.754,chalk,'wall')
          if(j===1&&i<=-4&&i>=-7){
             for(let k=-5;k<=5;k++)g.box(x+.171*k,y,.249,.021,2.104,.021,iron,'solid',0,false)
          }
       }
       if(j>0){
          for(let i of [-1.5,1.5])lens(X(i),y,2.985,top?2.931:2.957,0x51778a,4)
          lens(X(0),y,5.886,top?2.899:2.196,0x577888,8)
       }
       if(!top){
         g.box((left+right)/2,y+1.833,.071,W+.494,.422,.123,linen,'wall',0,false)
         g.box((left+right)/2,y+1.586,.102,W+.502,.034,.177,0xcccbc7,'solid',0,false)
       }
    }
    for(let i of [-2,-1,1,2])g.box(X(i),h*.5,.107,.634,h,.306,linen,'wall')
    g.box((left+right)/2,h-.798,.368,W+.697,1.588,.773,chalk,'wall')
    for(let i=-14;i<=10;i++)g.box(X(i),h-.78,.775,.033,1.52,.067,edge,'solid',0,false)
    g.box((left+right)/2,.633,.05,W+.834,1.239,.166,0x908d86,'stone')
 })
 doors(g,b,pane,curtain)
}

// The east side of 01B is a broad unperforated wall with narrow high slits.
// The circular roof is defined by the visible cap, not the footprint below.
export function reportHall(g,b,{pane}){
 const h=b.height,warm=0xdad8d3
 mass(g,b.ring,0,h,warm,0xaca99f)
 obstacle(g,b.ring,h)
 for(const e of perimeter(b.ring))g.at(e.x,e.z,e.angle,()=>{
    if(e.len<1)return
    g.box(0,h-.205,.013,e.len,.407,.152,0xc2bfbb,'wall')
    g.box(0,.582,.013,e.len,1.164,.148,0x958b7c,'stone')
    if(e.i!==b.front)return
    g.box(0,4.654,.029,e.len,.081,.147,0x979697)
    for(let dx of [-.281,-.019,.251]){
       const x=e.len*dx
       pane(g,x,6.988,.077,1.167,3.374,0x728492,frame,1)
       for(let y of [6.656,7.91])g.box(x,y,.209,1.19,.063,.067,edge)
       for(let k of [-1,1])g.box(x+k*.701,6.979,.122,.198,3.916,.364,linen,'wall')
    }
    for(let k of [-.27,.284]){
       const x=k*e.len
       g.box(x,1.49,.053,2.279,2.953,.147,0x686866,'trim')
       g.box(x,1.49,.167,.093,2.941,.08,0xbebeb6)
       g.box(x,3.352,.773,3.937,.31,1.617,edge,'wall')
       g.block(x,.77,3.937,1.636,3.593,'canopy',0,3.17)
    }
 })
 const ring=g.annexCap??=g.own(new T.CylinderGeometry(1,1,1,48))
 const r=b.d*.288
 g.shape(ring,b.x,h+.621,b.z,r,1.373,r,0xcac6be,'wall')
 g.shape(ring,b.x,h+1.336,b.z,r+.291,.208,r+.291,linen,'wall')
}

// 03T and 04T. Roof outlines are independent of the street fence, with
// the rounded shelter protruding west from the two-storey corner.
export function gatehouse(g,b,{pane,curtain}){
 const tall=b.floors===2,h=b.height,brick=0x875747,slate=0x868789
 mass(g,b.ring,0,h,tall?0xc9bdab:0xb9b1a5,0x958c7f)
 obstacle(g,b.ring,h)
 for(const e of perimeter(b.ring)){
    g.at(e.x,e.z,e.angle,()=>{
       const w=e.len
       g.box(0,.365,.034,w,.73,.12,slate,'stone')
       g.box(0,h-.116,.008,w+.113,.236,.297,0xb3a898,'stone')
       if(tall){
          g.box(0,4.134,.028,w+.063,1.087,.18,brick,'stone')
          g.box(0,4.738,.073,w+.081,.135,.292,slate,'trim')
          for(let y of [3.795,4.057,4.315,4.546])g.box(0,y,.128,w,.023,.046,0xcfc0b0,'solid',0,false)
          if(w<3.2||e.i!==b.front&&e.i!==2)return
          const n=w<5?1:Math.max(1,Math.floor(w/4.05))
          for(let j=0;j<n;j++){
             const x=(j+.5-n/2)*w/n
             g.box(x,5.827,.107,3.696,1.873,.307,frame)
             curtain(g,x,5.827,.29,3.437,1.631,.876,1.62,.088,silver,0x6e8591)
             g.box(x,6.236,.426,3.466,.082,.084,linen)
             if(!j&&e.i===b.front){
                curtain(g,x,1.793,.077,3.127,3.433,.995,1.648,.086,silver,0x395462)
                g.box(x,1.295,.209,3.121,.132,.067,0x175882)
             }else pane(g,x,2.116,.086,2.551,1.814,0x516876,slate,3)
          }
       }else{
          g.box(0,.983,.018,w,1.956,.164,0x875f51,'stone')
          if(e.i===0){
             g.box(0,1.566,.063,1.543,3.131,.224,0xe1dfda,'trim')
             g.box(0,2.19,.193,1.274,1.57,.056,0x476270,'glass')
             g.box(0,2.19,.242,.061,1.57,.056,frame)
          }
       }
    })
 }
 if(!tall)return
 const e=perimeter(b.ring)[b.front],w=10.462,x0=-(e.len/2)-4.319
 g.at(e.x,e.z,e.angle,()=>{
    g.box(x0+w/2,3.79,.405,w,.948,3.852,0xbcb19b,'stone')
    g.beam(x0,3.798,2.354,x0+w,3.798,2.354,.479,0xc7bba7,'stone')
    g.beam(x0,3.798,-1.547,x0,3.798,2.364,.483,0xc7bba7,'stone')
    g.oval(x0,3.798,2.354,.48,.48,.48,0xc7bba7,'stone')
    for(let u of [1.475,4.981]){
       const x=x0+u
       g.pole(x,1.735,1.696,.27,3.364,0xd1c6b4,'stone')
       g.pole(x,.599,1.696,.286,1.153,0x807772,'stone')
       g.block(x,1.696,.58,.58,3.47,'column')
    }
    g.block(x0+w/2,.43,w+.97,4.819,4.347,'canopy',0,3.299)
    g.light(x0+w*.427,3.24,.723,19,10)
    g.mark(x0+w/2,.479,w*1.227,6.82)
 })
}


// The hinge uses the player's distance to the lane, so the boom has
// already cleared a fast car when its front bumper reaches the threshold.
function arm(g,x,z,dx){
 const base=g.point(x,z),a=g.origin.angle
 const pivot=new T.Group()
 pivot.position.set(base.x,1.257,base.z)
 pivot.rotation.y=a
 g.group.add(pivot)
 const unit=g.own(new T.BoxGeometry(1,1,1))
 const metal=g.armMat??=g.own(new T.MeshStandardMaterial({color:0xefebdd,metalness:.17,roughness:.57}))
 const strip=g.stripMat??=g.own(new T.MeshStandardMaterial({color:0xcb2927,metalness:.11,roughness:.65}))
 const piece=(x,y,w,h,d,m)=>{
    const part=new T.Mesh(unit,m)
    part.position.set(x,y,0);part.scale.set(w,h,d);part.castShadow=true;pivot.add(part)
 }
 piece(dx*.5,0,Math.abs(dx),.096,.086,metal)
 for(let i=0;i<7;i++)piece((i+.246)*dx/7,0,.21,.102,.096,strip)
 g.box(x,.736,z,.318,1.435,.397,0x77664e,'trim')
 g.box(x,1.306,z,.28,.34,.428,black,'trim')
 g.box(x,1.306,z+.225,.127,.211,.029,0xf8edbc,'light')
 g.box(x,.189,z,.439,.328,.658,0xeba735)
 for(let k of [-1,1])g.box(x+.097*k,.186,z+.338,.081,.276,.023,black)
 g.block(x,z,.398,.509,1.513,'gate')
 const pos=g.point(x+dx/2,z)
 g.tickers.push(()=>{
   const p=g.scenePlayer
   if(!p)return
   const v=clamp((12.44-Math.hypot(p.x-pos.x,p.z-pos.z))/7.626,0,1)
   pivot.rotation.z=Math.sign(dx)*v*v*(3-2*v)*1.493
 })
}
function hoop(g,len){
 // A low rail with rounded hairpin loops around the pedestrian island.
 g.box(0,.082,0,len,.057,.054,0x684c37)
 const n=Math.max(2,Math.round(len/.315))
 for(let i=0;i<n;i++){
    const x=len*((i+.5)/n-.5)
    for(let k of [-1,1]){
       g.box(x+k*.108,.148,0,.027,.153,.026,linen)
       g.beam(x+k*.108,.219,0,x+k*.055,.295,0,.014,frame,'solid',false,false)
    }
    g.box(x,.295,0,.118,.024,.026,linen,'solid',0,false)
 }
}
function cone(g,x,z){
 g.box(x,.111,z,.437,.119,.445,0xe4371e,'solid',.185)
 for(let i=0;i<5;i++){
    const r=.176-i*.029
    g.pole(x,.235+i*.142,z,r,.148,i%2?0xf8f4e3:0xe23518,'solid',r-.027)
 }
 g.mark(x,z,.951,.846)
}

export function southGate(g,e){
 const {w,h}=e
 g.tile(14.263,7.611,5.813,16.766,0xceccc4,'pave',.039)
 g.tile(-14.212,7.607,5.943,16.69,0xceccc4,'pave',.039)
 g.tile(0,5.65,24.286,15.671,0xdedbd4,'road',.041)
 g.tile(0,-3.25,23.223,4.962,0xdddcd8,'road',.039)
 g.box(0,h*.5+.059,-.538,w,h,1.076,0xe5b394,'stone')
 g.box(0,.079,-.596,w+.104,.158,1.222,0x9d7965,'stone')
 g.sign('北京联合大学',0,1.456,.024,w*.968,1.273,{font:'pen',color:'gold',spacing:.094,padding:.014,weight:400,shadow:true,h:263})
 g.block(0,-.534,w,1.141,h+.088,'gate')
 g.mark(0,-.362,12.452,3.422)
 g.light(0,1.3,2.179,11,7.25,0xffd888)
 hatching(g,-.114,6.85,23.731,12.912,2.954,.052)
 g.tile(0,1.043,w,2.019,0xf3dfbd,'grass',.054)
 g.sign('消防通道',7.406,.072,5.358,4.155,.773,{color:'#dda23d',weight:790,tilt:-HALF,spacing:.175})
 g.sign('禁止停车',7.406,.072,6.484,4.155,.773,{color:'#dda23d',weight:790,tilt:-HALF,spacing:.175})
 for(let i of [-1,1]){
    hoopAt(0,7.578+5.32*i,w+.17)
    hoopAt((w*.5+.035)*i,7.578,10.6,HALF)
    g.pole(i*3.894,.87,-.227,.17,1.643,0x807568,'trim')
 }
 function hoopAt(x,z,len,a=0){g.at(x,z,a,()=>hoop(g,len))}
 // Retain the local low boundary when driving. People can step across it.
 g.block(0,6.63,w+.284,12.92,.32,'noDrive')
 for(let i=0;i<=3;i++){
    const x=(i-1.5)*2.294
    g.pole(x,.493,13.634,.126,.859,0x848889,'trim')
    g.pole(x,.721,13.634,.132,.122,0xeac555)
    g.block(x,13.634,.255,.255,.904,'post')
 }
 const pos={...g.point(-8.187,-.884),angle:e.angle}
 foldingGate(g,pos,4.167,8.013,11.61)
 arm(g,4.117,-.165,4.674)
 arm(g,13.587,-.168,-4.685)
 for(let j of [0,1,2,3]){
    cone(g,4.672,-.874-j*2.123)
    cone(g,12.82,-.922-j*1.763)
 }
 for(let j of [0,1])cone(g,8.91,-1.469-j*1.139)
 g.box(15.994,-.022,1.301,4.153,.409,5.723,0xb7b2a6,'pave')
 for(let k of [-1,1]){
    const x=15.883+k*1.47
    for(let z of [-1.181,.089,1.36,2.639])g.pole(x,.729,z,.044,1.135,silver,'trim')
    for(let y of [.464,1.268])g.box(x,y,.743,.077,.078,3.834,silver,'trim')
    g.block(x,.731,.09,3.824,1.334,'rail')
 }
 g.pole(14.361,1.522,2.558,.052,3.008,silver,'trim')
 g.box(14.361,2.512,2.592,1.025,1.848,.092,0x254671,'trim')
 for(let j of [-1,0,1])for(let s of [-1,1]){
    const x=14.361+s*.243,y=2.521+j*.526
    g.shape(g.ventGeo??=g.own(new T.CircleGeometry(1,20)),x,y,2.65,.22,.22,1,red,'solid')
    g.shape(g.ventGeo,x,y,2.657,.17,.17,1,0xeeeae0,'solid')
    if(s===1&&j===0)g.sign('10',x,y,2.673,.259,.256,{color:'#313435',font:'latin'})
    else if(s===1&&j===-1)g.sign('检查',x,y,2.673,.235,.115,{color:'#252729'})
    else {
       const car=j>0&&s<0
       if(car){
          g.box(x,y,2.669,.237,.073,.011,black)
          g.box(x,y+.047,2.669,.131,.065,.011,black)
       }else{
          g.beam(x-.095,y-.015,2.681,x+.076,y+.066,2.681,.019,black)
          g.beam(x+.076,y+.066,2.681,x+.091,y-.053,2.681,.017,black)
       }
       for(let k of [-1,1])g.shape(g.ventGeo,x+k*.082,y-.055,2.675,.046,.046,1,black)
       g.beam(x-.139,y+.14,2.719,x+.139,y-.14,2.719,.027,red)
    }
 }
 // Crosswalk on the north service road, beyond the main entrance plaza.
 for(let i=-8;i<=8;i++)g.tile(-.877+1.034*i,22.554,.523,9.762,0xe4e2dc,'solid',.058)
}

