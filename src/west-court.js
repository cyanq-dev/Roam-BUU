import * as T from 'three'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {flight} from './steps.js'
import {PI,HALF,local} from './math.js'
import {canvasTexture} from './geometry.js'

const steel=0xb4bcc0,white=0xe0e4e0,dark=0x3a454a,black=0x273135,beige=0xb6ae9c

// The glass reveals the opposite building. Intersect a reflected sightline
// with the measured west facade of building 05 and the grass, in world space.
// All planes and fins are real geometry. No photographs are used as textures.
function opposite(g){
 if(!g.stage.shared.phase)return 'glass'
 const b=g.plan.library,e=perimeter(b.ring)[b.front]
 const panel=g.own(canvasTexture(1440,716,(c,w,h)=>{
    c.translate(w/2,h);c.scale(w/e.len,-h/b.height)
    c.fillStyle='#293a3e';c.fillRect(-27.2,0,54.4,6.554)
    c.fillStyle='#ddd1bb';c.fillRect(-27.155,6.554,54.31,14.517)
    for(let i=-3;i<=3;i++)c.fillRect(i*7.63,0,.88,6.61)
    for(const [u,v] of [[-23.57,-13.41],[19.31,25.79]])c.fillRect(u,21.071,v-u,4.323)
    c.fillRect(-27.155,24.46,54.31,.296)
    for(let j=0;j<=9;j++)c.fillRect(-27+j*6.013,21.01,.182,3.661)
    for(const [u,v,l,h] of [[-17.35,-14.14,13.8,19.63],[-17.35,-14.14,7.222,12.91],[-13.287,-6.994,7.222,12.91],[-6.156,.225,13.8,19.63],[6.882,13.224,7.222,19.63],[14.133,17.277,13.8,19.63],[18.184,21.274,7.222,12.91]]){
       c.fillStyle='#53605c';c.fillRect(u,l,v-u,h-l)
       c.fillStyle='#a9afa9'
       for(let x=u+.88;x<v;x+=1.064)c.fillRect(x,l,.086,h-l)
       for(let y=l+.83;y<h;y+=.873)c.fillRect(u,y,v-u,.061)
    }
 }))
 const m=g.own(g.materials.clearGlass.clone())
 m.onBeforeCompile=s=>{
   g.materials.clearGlass.onBeforeCompile(s)
   s.uniforms.cWall={value:panel}
   s.uniforms.cAxis={value:new T.Vector4(e.x,e.z,e.len,b.height)}
   s.fragmentShader='uniform sampler2D cWall;uniform vec4 cAxis;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float d=(cAxis.x-vP.x)/max(.01,R.x);
      vec3 hit=vP+d*R;
      vec2 uv0=vec2((hit.z-cAxis.y)/cAxis.z+.5,hit.y/cAxis.w);
      vec4 card=texture2D(cWall,clamp(uv0,vec2(0.),vec2(1.)));
      if(d<240. && uv0.x>0. && uv0.x<1. && uv0.y>0. && uv0.y<1.)
          outgoingLight=mix(outgoingLight,card.rgb*.84,card.a*.713*(1.-night*.88));
      if(R.y<-.001){
          vec3 foot=vP-R*(vP.y/R.y);
          if(foot.x>70.&&foot.x<139.&&abs(foot.z-cAxis.y)<37.5)
             outgoingLight=mix(outgoingLight,vec3(.09,.152,.042),.525*(1.-night*.78));
      }
      #include <opaque_fragment>
   `)
 }
 m.customProgramCacheKey=()=>'humanities-in-C'
 return m
}

function menuSign(g,x,z,front){
 const y=.442,h=(front?1.38:1.051)+y,w=front?.83:.726
 g.at(x,z,front?-.072:.049,()=>{
    for(let s of [-1,1]){
       const a=s*(w*.5+.025)
       for(let l of [-1,1])g.beam(a,y+.059,l*.202,a,h,0,.018,black)
       g.box(0,y+.192,s*.171,w+.037,.032,.042,black)
    }
    g.box(0,h,0,w+.082,.052,.042,black)
    g.box(0,(h+y+.157)*.5,.112,w,h-y-.168,.038,0x30373d,'solid')
    if(front){
       g.sign('从游咖啡',0,h-.116,.136,w*.916,.155,{font:'kai',spacing:.176})
       for(let s of [-1,1])for(let k of [0,1]){
          const a=s*.195,y=h-.477-.433*k
          g.oval(a,y,.134,.167,.167,.016,0xc7bfa8)
          g.oval(a,y,.151,.137,.137,.017,s<0?0x694029:0xa26138)
          g.oval(a-.031,y+.019,.171,.059,.061,.009,s>0?0xffe3a6:0xf8eedc)
          g.box(a,y-.184,.148,.201,.019,.023,0xe9d6aa)
       }
    }else{
       for(let [word,t,l] of [['今日推荐',.865,.122],['美式',.669,.149],['拿铁',.481,.149],['B1',.242,.146]])
          g.sign(word,0,t+y,.149,l*(word==='今日推荐'?4.6:2.38),l,{color:'#f2ebcb',font:'kai'})
    }
    g.block(0,0,w,.42,h,'board')
 })
}
function entry(g,b,glass){
 const t=b.stairs
 flight(g,b,{rail:false,cheeks:true,caption:'知行楼 C 座 · 从游咖啡厅 B1',color:0xacaaa5,edge:0x9b9c9b,doorDepth:1.817})
 const side=g.doors.at(-1)
 side.area='congyou'
 side.evidence='按东立面照片定位，进店动线为游戏设计'
 g.at(t.x,t.z,t.angle,()=>{
   const y=t.h+.052
   g.box(0,y+1.936,.26,4.141,3.976,.539,0x20272b,'trim')
   for(let k of [-1,1]){
      g.box(k*1.933,y+1.813,.75,.207,3.744,1.571,steel,'trim')
      g.box(k*1.933,y+1.824,1.541,.201,.029,.021,dark)
      g.block(k*1.933,.747,.213,1.586,y+3.913,'column')
      g.box(k*2.691,y+2.019,.336,1.262,3.972,.047,0x81a4c0,glass,0,false)
      g.pole(k*1.828,y+.231,1.475,.044,.398,silverColor)
   }
   g.box(0,y+3.793,.756,4.076,.226,1.55,steel,'trim')
   g.box(0,y+3.736,.755,.03,.067,1.523,dark)
   g.box(0,y+3.334,.579,3.668,.662,.106,0x76979d,glass,0,false)
   g.box(0,y+3.332,.696,.788,.503,.111,0xe4dcd0,'stone')
   g.sign('知行楼',0,y+3.364,.759,.599,.224,{color:'#232b35',font:'kai'})
   g.block(0,.347,3.714,.705,3.72,'door')
   for(let j=0;j<4;j++){
      const ang=j===3?1.063:0,x=(j-1.5)*.878
      g.at(x+(j===3?.212:0),.649+(j===3?.391:0),ang,()=>{
          g.box(0,y+1.501,.063,.846,2.976,.062,silverColor,'trim')
          g.box(0,y+1.519,.126,.793,2.868,.065,0x8bb9c1,glass,0,false)
          g.box(0,y+1.464,.176,.859,.158,.025,0x127094)
          g.sign('北京联合大学',0,y+1.475,.191,.535,.066,{h:72})
          g.box((j%2?1:-1)*.347,y+1.425,.223,.026,.958,.039,white,'trim')
          g.box(0,y+.134,.183,.866,.145,.071,0x65696b,'trim')
      })
   }
   g.block(1.605,1.136,.546,.871,3.341,'glass')
   g.light(0,3.983,1.939,14,7)
   g.mark(0,2.07,6.23,3.44,0,0x403639,y+.019)
   for(const k of [-1,1]){
      const x=k*(t.half-.086)
      for(let i=0;i<=12;i++)g.pole(x,y+.503,.076+i*.19,.021,1.008,steel)
      g.box(x,y+.994,1.222,.07,.082,2.386,steel,'trim')
      g.box(x,y+.123,1.222,.04,.047,2.386,steel)
   }
   menuSign(g,-1.848,1.987,false)
   menuSign(g,-.868,2.027,true)
   // The sign feet rest on the landing.
   g.pole(-1.449,.071,4.68,.431,.026,0x999895)
   g.pole(-1.449,.089,4.68,.367,.019,0xa0544f)
   for(let i=-4;i<=4;i++)g.tile(-1.449+i*.066,4.685,.018,.57-Math.abs(i)*.047,0x90413e,'solid',.109)
 })
}
const silverColor=0xb7c0c2

export function cWing(g,b){
 const H=b.height,glass=opposite(g)
 mass(g,b.ring,0,H,0x87959f,0xa3a6a3)
 obstacle(g,b.ring,H)
 // Corners read from 13.1 s. Count the vertical reveals on the front
 // independently of the (longer) east and west walls.
 const floors=[.437,4.381,8.478,12.96,17.256,21.196,25.416,29.391,33.216,37.008,40.684,H]
 for(let e of perimeter(b.ring)){
   if(e.i===2)continue
   const north=e.i===0,east=e.i===1,w=e.len,n=north?20:28
   g.at(e.x,e.z,e.angle,()=>{
     const cell=w/n
     for(let j=0;j<n;j++){
       const x=(j+.5)*cell-w*.5
       const high=north&&j>7&&j<=12
       for(let i=0;i<11;i++){
          const y=(floors[i+1]+floors[i])*.5,dh=floors[i+1]-floors[i]
          const dark=high&&i>3||j===0&&north&&i>3
          g.box(x,y,.067,cell-.031,dh-.042,.081,dark?0x395b7a:north?0x9caebd:0x84a4bf,east&&i<4?glass:north&&!dark?'trim':'clearGlass',0,false)
          for(let k of [-1,1])g.box(x,y+k*dh*.166,.123,cell,.042,.031,north?0x89969d:0x526169,'solid',0,false)
       }
     }
     for(let i=0;i<=n;i++){
        const x=(i/n-.5)*w
        if(east&&Math.abs(x-(b.stairs.z-e.z)/(-Math.sin(e.angle)))<1.97){
           g.box(x,(H+4.593)*.5,.356,.125,H-4.593,.668,steel,'trim')
        }else g.box(x,H*.5,.353,.125,H,.671,steel,'trim')
     }
     for(let y of floors){
       g.box(0,y,.382,w+.22,.136,.854,0xc3cacc,'trim')
       g.box(0,y-.084,.301,w+.06,.043,.711,0x93a0a5,'solid',0,false)
     }
     g.box(0,.241,.138,w,.482,.407,0x888985,'stone')
     if(north){
       for(const i of [1,2]){
          const x=(i+.5-n*.5)*cell
          g.box(x,5.478,.134,.814,.84,.061,0xe5e4e0)
          g.box(x,5.512,.179,.441,.063,.018,0x8a8e93)
       }
       g.box(0,.264,1.435,w+1.259,.526,2.591,0xaca996,'stone')
       g.block(0,1.44,w+1.274,2.628,1.59,'rail')
       g.box(0,1.61,2.665,w+1.641,.074,.069,steel,'trim')
       for(let i=-56;i<=56;i++)g.pole(i*w/110,1.056,2.665,.016,1.07,silverColor)
       for(let i=-5;i<=5;i++)g.pole(i*w/10,1.06,2.665,.04,1.119,steel,'trim')
       g.box(0,.685,2.665,w+.45,.05,.046,steel)
     }
   })
 }
 entry(g,b,glass)
}


// Six folded leaves trail behind the outer crescent. The profile is read
// on the 14s frame, with its thickness visible in the open-day view.
// Edges still hidden in both views are simplified.
// A very broad sky reflection and the cool line near the pavement are
// visible across the burnished steel. Evaluate them in world space so that
// the highlights move as the player walks around the piece.
function brushed(g,color){
 const m=g.own(new T.MeshStandardMaterial({color,roughness:.39,metalness:.493,side:T.DoubleSide}))
 m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 rv=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.545);
      float under=smoothstep(-.42,.42,rv.y);
      float line=.054*exp(-16.*abs(rv.y+.024))+.128*exp(-7.*abs(rv.y-.534));
      vec3 steelLight=vec3(.86,.912,1.)*line+vec3(.047,.055,.068)*under;
      outgoingLight+=steelLight*clamp(length(outgoingLight)*8.,.074,1.15)*(.957+.086*grain);
      #include <opaque_fragment>
   `)
 }
 m.customProgramCacheKey=()=>'west-brushed'
 return m
}
export function wingArt(g,e){
 const alloy=brushed(g,0x646d78),leaf=brushed(g,0x505765),rim=brushed(g,0xaab1b9)
 function sweep(path,thickness,z,mat,b=.032,shear=0){
    const geo=g.own(new T.ExtrudeGeometry(path,{steps:1,depth:thickness,bevelThickness:b,curveSegments:22,bevelSize:b,bevelSegments:3}))
    if(shear)geo.applyMatrix4(new T.Matrix4().set(1,0,shear,-thickness*.5*shear,0,1,0,0,0,0,1,0,0,0,0,1))
    g.simple(geo,mat,0,0,z-thickness*.5)
 }
 const body=new T.Shape()
 body.moveTo(-1.16,1.079)
 body.bezierCurveTo(-1.994,1.6,-1.825,3.454,-1.68,4.382)
 body.lineTo(-.547,4.382)
 body.bezierCurveTo(-.752,2.47,-.273,1.74,.652,2.308)
 body.bezierCurveTo(1.279,2.661,1.49,3.446,1.513,3.976)
 body.bezierCurveTo(2.667,2.204,1.477,1.065,.432,1.07)
 body.lineTo(-1.16,1.079)
 sweep(body,1.838,0,alloy,.058,.509)
 for(let i=0;i<6;i++){
    const q=i*.2,z=.745-i*.293,h=e.h-1.715*q**.884,end=-(1.571+3.749*(1-q)**1.374)
    const s=new T.Shape(),x=-.392+.733*q
    s.moveTo(end,h)
    s.lineTo(end+2.496-1.262*q,h-.184)
    s.bezierCurveTo(-1.193+q*.631,h-.857,x-.21,h-.925,.536+q*.773,2.19)
    s.lineTo(.097+.815*q,2.06)
    s.bezierCurveTo(-.655+.616*q,h-1.173,-.601+.5*q,h-.314,end+2.396-1.262*q,h-.357)
    s.lineTo(end+.206,h-.202)
    s.closePath()
    sweep(s,.288,z,i%2?alloy:leaf,.024,.43)
    const fold=new T.Shape()
    fold.moveTo(-.564+.185*i,2.317)
    fold.bezierCurveTo(-.51+.215*i,3.99,-1.809+.257*i,h-.521,.04+.164*i,h-.515)
    fold.bezierCurveTo(-.499+.186*i,h-.952,-.269+.242*i,3.6,.135+.216*i,2.317)
    fold.closePath()
    sweep(fold,.117,z,rim,.02,.291)
 }
 for(let j=0;j<3;j++){
    g.box(0,.195+j*.345,0,4.662,.321,2.065,j%2?0x999794:0xaca9a5,'stone')
    if(j<2)g.box(0,.37+j*.345,0,4.617,.053,2.03,0x564e4b)
 }
 g.block(0,0,4.67,2.063,4.386,'monument')
 g.block(-3.325,0,3.961,2.122,6.21,'sculpture',0,4.31)
 g.mark(0,0,7.063,4.504)
}

// West-facing stone, on a single shallow step with blue and tan paving.
export function westStone(g,e){
 const {w,h,plinth}=e
 const path=new T.Shape()
 path.moveTo(-.5*w,0);path.lineTo(-.492*w,h*.519)
 path.lineTo(-.449*w,h-plinth)
 path.lineTo(.45*w,h-plinth)
 path.lineTo(.479*w,h*.51);path.lineTo(.5*w,.014);path.closePath()
 const geo=g.own(new T.ExtrudeGeometry(path,{depth:.841,bevelThickness:.038,bevelSize:.033,bevelSegments:3,steps:1}))
 const sandstone=g.own(new T.MeshStandardMaterial({color:0xdac6a8,roughness:.89,metalness:.024}))
 sandstone.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float grain=fract(sin(dot(gl_FragCoord.xy,vec2(18.62,53.31)))*25343.723);diffuseColor.rgb*=.963+.074*grain;')
 }
 const slab=g.simple(geo,sandstone,0,plinth,-.887)
 slab.rotation.set(-.046,e.angle,0,'YXZ')
 g.sign('北京联合大学',.093,plinth+(h-plinth)*.518,-.006,w*.71,(h-plinth)*.658,
        {font:'pen',color:'gold',weight:400,spacing:.156,h:310,padding:.02,shadow:true,tilt:-.046})
 g.box(0,plinth*.5,.692,w+.738,plinth,3.063,0xc4b8a1,'pave')
 g.tile(0,.273,w+.668,.448,0x79a1ac,'pave',plinth+.0013)
 g.tile(0,1.223,w+.649,.395,0xe0c175,'pave',plinth+.0026)
 for(let i=0;i<=18;i++){
   const x=(i/18-.5)*(w+.734)
   g.tile(x,1.139,.009,2.139,0x887f6e,'solid',plinth+.0031)
   g.box(x,plinth*.5,2.226,.006,plinth,.011,0x888173)
 }
 for(let x of [-2.678,2.678]){
    g.box(x,.078,2.477,.602,.056,.454,dark)
    for(let k=-5;k<=5;k++)g.box(x+.046*k,.112,2.477,.025,.028,.428,0x818380)
    g.light(x,.291,2.432,4.5,4.34,0xffcc81)
 }
 g.block(0,-.473,w,.994,h+.01,'stone')
 g.block(0,1.279,w+.672,2.133,.538,'noDrive')
 g.mark(0,-.214,w*1.581,3.464,0,0x3d3d2c,plinth+.011)
}

export function roundStone(g){
 g.pole(0,.134,0,.268,.154,0x918f86,'stone')
 g.oval(0,.384,0,.297,.297,.297,0xaca8a0,'stone')
 g.mark(0,0,1.424,1.21)
 g.block(0,0,.507,.507,.691,'post')
}

