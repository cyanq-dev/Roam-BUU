import * as T from 'three'
import {HALF,PI,local,clamp} from './math.js'
import {canvasTexture} from './geometry.js'
import {foldingGate} from './robot-yard.js'
const dark=0x313337,steel=0x9eaaaa,stone=0xbab6ae,cream=0xe3d5b3
const gray=0xa4a6a5,silver=0xc7c7c4,white=0xededeb,lemon=0xe6a73d

// Perpendicular projection of a broken grid on the road. No alpha-sorted
// street decal required. Draw every diagonal to its actual clipped endpoints.
export function hatching(g,x,z,w,d,step,h=.061){
 g.at(x,z,0,()=>{
   for(let k of [-1,1]){
     g.tile(k*w*.5,0,.117,d+.111,lemon,'solid',h)
     g.tile(0,k*d*.5,w,.117,lemon,'solid',h)
     let s=step
     while(s<w+d){
        // x + z = s in the first quadrant.
        const a=Math.max(0,s-d),b=Math.min(w,s)
        g.tile(k*((a+b)*.5-w*.5),s-(a+b)*.5-d*.5,Math.SQRT2*(b-a),.09,lemon,'solid',h+.001,k*PI/4)
        s+=step
     }
   }
 })
}

// Small circular identifier for the campus type. It is a hand-drawn
// game label, so no school image, mark or font file is embedded here.
function badge(g,x,y,z,r){
 const face=g.byRound??=g.own(new T.MeshLambertMaterial({map:g.own(canvasTexture(256,256,(c,w)=>{
    c.fillStyle='#f6f5ec';c.fillRect(0,0,w,w)
    c.translate(128,128)
    c.strokeStyle=c.fillStyle='#376591'
    for(const radius of [125,119,83]){
       c.lineWidth=radius===119?1:4
       c.beginPath();c.arc(0,0,radius,0,PI*2);c.stroke()
    }
    function arc(s,span,ang,size){
       c.font='bold '+size+'px "Microsoft YaHei",sans-serif'
       c.textAlign='center';c.textBaseline='middle'
       for(let j=0;j<s.length;j++){
          c.save();c.rotate(ang+span*(j/(s.length-1)-.5))
          c.fillText(s[j],0,-101);c.restore()
       }
    }
    arc('北京联合大学',2.18,0,25)
    arc('BEIJING UNION UNIVERSITY',3.24,PI,14)
    c.font='bold 54px Georgia,serif';c.fillText('BUU',0,3)
 }))}))
 g.shape(g.byFace??=g.own(new T.CircleGeometry(1,48)),x,y,z-.012,r*1.047,r*1.047,1,0x818687,'trim')
 g.shape(g.byFace,x,y,z,r,r,1,0xffffff,face,0,false)
}
function letters(g,x,y,z,scale){
 const w=3.439*scale
 badge(g,x-2.22*scale,y,z,.359*scale)
 for(const [dx,dy,bg] of [[.057,-.039,true],[0,0,false]]){
    const ink=bg?'#383632':'#fffef2',a=x+dx*scale,b=y+dy*scale,v=z+(bg?-.05:.015)
    g.sign('北京联合大学',a,b+.098*scale,v,w,.524*scale,{font:'pen',color:ink,spacing:.168,padding:.016})
    g.sign('BEIJING UNION UNIVERSITY',a,b-.279*scale,v,w,.162*scale,{font:'latin',color:ink,spacing:.148,padding:0,weight:900})
 }
}

function lintel(g,a){
 const half=2.85957,th=1.32082,H=5.17097,clear=3.98633,d=1.41248
 const c=half+th*.5
 for(const k of [-1,1]){
    const x=k*c
    g.box(x,H*.5,-d*.5,th,H,d,gray,'stone')
    g.box(x,.306,-d*.5,th+.024,.612,d+.031,0x626667,'stone')
    g.block(x,-d*.5,th,d,H,'gate')
    for(let i=1;i<=8;i++)g.box(x,.609+i*.572,-d*.5,th+.008,.012,d+.012,0x5d6162,'solid',0,false)
    g.box(half*k,2.001,.007,.016,3.971,.023,0x575855,'solid',0,false)
    const X=half*k
    g.box(X,3.31,-.734,.074,.28,.062,dark)
    g.box(X-k*.086,3.421,-.734,.214,.04,.068,dark)
    g.pole(X-k*.174,3.323,-.734,.074,.158,0xffe1a5,'light')
    g.pole(X-k*.174,3.42,-.734,.101,.053,dark)
    g.pole(X-k*.174,3.234,-.734,.097,.043,dark)
    g.light(X-k*.174,3.28,-.67,6,4,0xffddb0)
    // Two narrow posts along the edge of the opening.
    g.box(k*3.224,.742,.187,.163,1.43,.174,0x775c47,'trim')
    g.box(k*3.224,1.364,.287,.143,.184,.067,0x272726)
    g.box(k*3.224,.141,.187,.295,.273,.277,0x94765f,'trim')
 }
 g.box(0,(H+clear)/2,-d*.5,2*half,H-clear,d,gray,'stone')
 for(let j=0;j<=10;j++)g.box(half*(j/5-1),(H+clear)/2,-d*.5,.011,H-clear+.012,d+.016,0x656565,'solid',0,false)
 g.block(0,-d*.5,half*2,d,H,'canopy',0,clear)
 letters(g,.406,4.586,.079,1)
 g.box(-c,2.531,.047,.514,2.904,.071,0xb5b8b3,'trim')
 g.sign('应用科技学院',-c,2.34,.096,.357,2.244,{vertical:true,color:'#232b2d',font:'kai',shadow:true})
 badge(g,-c,3.734,.113,.136)
 g.box(c+.318,2.227,.029,.563,.396,.05,0xeceae0)
 g.sign('告 示 牌',c+.318,2.31,.058,.407,.105,{color:'#ac453a'})
 g.sign('禁止吸烟',c+.318,2.179,.058,.331,.097,{color:'#b54533'})
 foldingGate(g,{...local(a,0,-.781),angle:a.angle},half-.037,5.313,13.24)
 hatching(g,0,3.274,8.451,6.24,1.827)
 g.sign('消防车道',0,.069,2.361,3.871,.664,{color:'#dca44c',spacing:.423,tilt:-HALF})
 g.sign('禁止占用',0,.069,3.349,3.871,.664,{color:'#dca44c',spacing:.423,tilt:-HALF})
 for(let i=0;i<2;i++){
    const z=5.151+i*1.59
    g.pole(4.202,.486,z,.137,.881,0xb1aa98,'stone')
    g.pole(4.202,.814,z,.141,.071,0xeccb58)
    g.block(4.202,z,.275,.275,.981,'post')
 }
}

function bollards(g){
 const center=6.326,z=-4.892
 const glass=g.own(new T.MeshStandardMaterial({color:0xaddddd,transparent:true,opacity:.49,roughness:.25,depthWrite:false}))
 const panel=g.own(new T.BoxGeometry(.833,.541,.044))
 const active=[]
 for(const u of [-1,0,1]){
   const x=center+u*1.084
   g.box(x,1.177,z,.213,.964,1.891,steel,'trim')
   g.box(x,1.651,z,.216,.084,1.913,dark)
   g.box(x,1.707,z+.729,.126,.019,.117,white,'light')
   g.pole(x,1.792,z+.549,.036,.184,steel,'trim')
   g.box(x,1.973,z+.546,.264,.397,.067,dark)
   g.box(x,1.974,z+.582,.201,.315,.015,0x182c42,'solid',0,false)
   g.box(x,1.907,z+.596,.152,.022,.019,0x8bd9ae,'bright',0,false)
   g.block(x,z,.208,1.886,2.185,'post')
   if(u!==0){
      const hinge=g.simple(panel,glass,center+u*.539,1.344,z,0,false)
      active.push({u,hinge})
   }
 }
 const a=g.origin,p=g.point(center,z),pt=new T.Vector3()
 let last
 g.tickers.push(()=>{
    const q=g.scenePlayer
    if(!q)return
    const t=clamp((3.746-Math.hypot(p.x-q.x,p.z-q.z))/2.234,0,1)
    const angle=t*t*(3-2*t)*1.524
    if(last===angle)return
    last=angle
    for(const {u,hinge} of active){
       const v=local(a,center+u*(.946-.4165*Math.cos(angle)),z-.4165*Math.sin(angle))
       hinge.position.copy(pt.set(v.x,1.344,v.z))
       hinge.rotation.y=a.angle-u*angle
    }
 })
 g.block(center,z,3.21,1.875,2.177,'noDrive')
}
function rails(g,x,z1,z2,y1,y2){
 const l=z2-z1,n=Math.ceil(Math.abs(l)/.192)
 for(let i=0;i<=n;i++){
    const v=i/n
    g.pole(x,y1+(y2-y1)*v+.458,z1+l*v,i%6?.012:.028,.892,silver,'trim')
 }
 for(const y of [.093,.895])g.beam(x,y1+y,z1,x,y2+y,z2,.026,silver,'trim')
 g.block(x,(z1+z2)*.5,.064,Math.abs(l),Math.max(y1,y2)+.906,'rail')
}
function wheelchairRamp(g,x,z,w,d,y){
 g.slopeBox(x,.061+y*.5-.094,z,w,.187,d,-y,stone)
 g.incline(x,z,w,d,.061+y,.061,0xe6e2d9,'pave')
 for(let i=0;i<23;i++){
   const h=.018+y*(1-(i+.5)/23)
   g.box(x,h*.5-.046,z+(i-11)*d/23,w-.014,h,d/23+.017,stone,'stone',0,false)
 }
 for(let i=0;i<21;i++){
   const k=(i+1)/22
   g.box(x,.067+y*(1-k),z+d*(k-.5),w-.09,.011,.025,0xa39988,'solid',0,false)
 }
}
function pedestrian(g){
 const top=.695,y=top-.061,x=6.326
 // The 2023 view shows a closed shutter. The 2026 tour resolves it
 // as a through passage with three pedestals, a left and a right lane.
 const back=-10.647,front=-.68,len=front-back,z=(front+back)*.5
 for(const [u,w] of [[4.487,.591],[8.269,.793]]){
    g.box(u,2.271,z,w,4.543,len,0xe9e8e1,'wall')
    g.block(u,z,w,len,4.663,'wall')
    g.box(u,.759,z,w+.043,.473,len,0x49494a,'stone')
    g.box(u,2.016,front-.07,w,3.079,.199,silver,'trim')
 }
 g.box(6.414,4.083,z,4.546,1.132,len,cream,'wall')
 g.block(6.325,z,3.119,len,4.661,'canopy',0,3.344)
 g.box(x,top*.5,-5.026,3.164,top,11.241,stone,'stone')
 g.tile(x,z,3.121,len,0xeae6de,'pave',top+.002)
 for(let j=0;j<4;j++){
    const k=front-.154-j*2.654
    g.box(x,3.421,k,3.136,.227,.328,0xcacbc1)
    g.box(x,3.425,k-1.316,.531,.076,.206,0xe4faff,'light')
    g.light(x,3.244,k-1.317,14,4.485,0xfff2eb)
 }
 bollards(g)
 const v=8.907
 g.box(v,4.561,-.135,9.405,1.254,1.205,0xc3bbad,'trim')
 g.box(v+.262,4.565,.487,8.868,1.238,.098,0x0457a0)
 for(let j=0;j<9;j++)g.box(4.771+j*1.063,3.94,-.122,.013,.03,1.216,dark,'solid',0,false)
 letters(g,7.039,4.603,.603,.373)
 wheelchairRamp(g,x,2.0925,3.166,2.997,y)
 for(let k of [-1,1]){
   const q=x+k*1.555
   rails(g,q,-.634,.594,top,top)
   rails(g,q,.594,3.591,top,.061)
 }
 g.box(10.678,top/2,.55,5.529,top,2.517,stone,'stone')
 for(let i=0;i<4;i++){
    const h=.06+(3-i)*y/4
    g.box(10.859,h*.5,1.941+i*.303,5.609,h,.313,stone,'stone')
    g.box(10.859,h*.5,2.095+i*.303,5.61,h,.018,0x434449)
 }
 // Return along the north wall, visible as the camera turns east.
 g.at(8.449,-11.631,HALF,()=>{
   g.box(0,top*.5,-.985,2.033,top,5.21,stone,'stone')
   wheelchairRamp(g,0,3.2055,2.033,3.225,y)
   rails(g,1.001,-3.415,1.593,top,top)
   rails(g,1.001,1.593,4.819,top,.061)
   for(let i=0;i<4;i++){
      const h=.057+(3-i)*y/4
      g.box(0,h/2,-3.734-i*.294,2.031,h,.295,0xc3c3bf,'stone')
   }
 })
 g.block(6.213,2.021,3.34,3.063,1.551,'noDrive')
}

function west(g){
 // East-facing windows, leaf and three small steps on the left as one enters.
 const ox=-4.194,z=-5.211
 g.box(-4.796,2.1,-3.47,1.211,4.187,7.391,cream,'wall')
 g.box(-4.797,4.066,.019,1.21,1.232,.283,gray,'stone')
 g.block(-4.8,-3.47,1.206,7.391,4.187,'wall')
 g.box(-7.27,4.443,.011,6.179,1.416,.967,0xa4a6a4,'stone')
 g.at(ox,z,HALF,()=>{
    for(let i=0;i<=27;i++)g.box(-1.73,.074+.149*i,.006,7.139,.014,.009,0xc1b69d,'solid',0,false)
    const red=0x7e4840
    g.box(-1.637,.439,.018,7.183,.789,.102,0x92845d,'stone')
    g.box(-1.723,1.91,.06,1.13,2.818,.078,red)
    for(let i=0;i<3;i++){
       g.box(-1.723,.987+i*.711,.106,.876,.579,.013,0x623830)
       g.box(-1.723,.987+i*.711,.118,.806,.529,.018,0x895449)
    }
    for(let i=-3;i<=3;i++)g.box(-1.723+i*.132,2.962,.128,.036,.63,.058,0x5c342d)
    for(const u of [-2.667,.236]){
       const w=u>0?2.31:.637
       g.box(u,2.14,.052,w,2.09,.082,white)
       g.box(u,2.14,.103,w-.099,1.943,.034,0x7796a3,'glass')
       g.box(u,1.729,.143,w,.061,.053,white)
       if(u>0)g.box(u,2.14,.144,.072,2.119,.067,white)
    }
    for(let i=0;i<3;i++){
       const h=.062+(3-i)*.154
       g.box(-1.729,h*.5,.321+i*.292,1.887,h,.605,0xd2cbbc,'stone')
    }
    g.plan.terraces.push({...g.point(-1.729,0),angle:g.origin.angle,kind:'flight',d:1.188,lip:.304,h:.466,half:.941})
 })
 for(let i=0;i<=1;i++){
   const k=i?-1:1
   g.tile(k*1.861,-6.65,.136,2.875,white,'solid',.052)
 }
 // Turn arrow seen from the courtyard in the September welcome gallery.
 g.tile(2.284,-7.98,1.02,.154,white,'solid',.052,.11)
 for(let k of [-1,1]){
   g.tile(2.672,-7.925+k*.176,.449,.162,white,'solid',.054,k*.694)
   g.tile(-1.856+k*.161,-5.341,.51,.163,white,'solid',.054,k*.847)
 }
}
export function beiyuanGate(g,a){
 g.tile(0,-2.608,8.453,25.739,0xe7e4dd,'road',.041)
 g.mark(0,0,11.5,5.15)
 lintel(g,a)
 pedestrian(g)
 west(g)
}
