import * as T from 'three'
import {canvasTexture,planeGeo} from './geometry.js'
import {HALF} from './math.js'

const chrome=0xb6b9bb,black=0x363339,railway=0xb5babd,base=0x918e8a
// The rail and its sloping return are continuous with the accessible ramp.
function railing(g,x0,y0,z0,x1,y1,z1,block=true,lo=-.15){
 const w=Math.hypot(x0-x1,z0-z1),a=Math.atan2(z0-z1,x1-x0)
 const n=Math.ceil(w/.155)
 for(const [h,r] of [[1.11,.032],[.112,.024]])g.beam(x0,y0+h,z0,x1,y1+h,z1,r,chrome,'trim')
 for(let i=0;i<=n;i++){
   const t=i/n,u=x0+t*(x1-x0),y=y0+(y1-y0)*t,v=z0+t*(z1-z0)
   const post=i%9===0||i===n
   if(post)g.pole(u,y+.033,v,.064,.068,railway,'trim',.064,false)
   g.pole(u,y+(post?.55:.61),v,post?.025:.014,post?1.1:1.0,railway,'trim',post?.025:.014,false)
 }
 if(block)g.block((x0+x1)/2,(z0+z1)/2,w+.042,.08,Math.max(y0,y1)+1.156,'rail',a,lo)
}
// Original dot display. The public welcome text is visible in the frontal
// shot. Duplicate the grille of emitters instead of baking a photographed sign.
function led(g,cx,y,z){
 const texture=g.own(canvasTexture(1440,140,(c,w,h)=>{
    c.fillStyle='#100f12';c.fillRect(0,0,w,h)
    c.fillStyle='#ff3427';c.textBaseline='middle';c.textAlign='center'
    c.font='bold 92px "Microsoft YaHei",sans-serif'
    Array.from('北京联合大学图书馆欢迎您').forEach((v,i)=>c.fillText(v,w/2+(i-5.5)*109,h*.56))
    c.fillStyle='#270704'
    for(let j=0;j<w;j+=5)c.fillRect(j,0,1,h)
    for(let j=0;j<h;j+=5)c.fillRect(0,j,w,1)
 }))
 const mat=g.own(new T.MeshBasicMaterial({map:texture,toneMapped:false}))
 g.box(cx,y,z,10.65,1.07,.21,black)
 g.shape(planeGeo,cx,y,z+.112,10.32,.946,1,0xffffff,mat,0,false)
}
function mural(g,x,y,z,w,h){
 // A new wall painting based on the publicly visible colours, flowers,
 // clouds and boundary of the north stair. No photograph is distributed.
 const map=g.own(canvasTexture(1220,550,(c,W,H)=>{
   const gradient=c.createLinearGradient(0,0,0,H)
   gradient.addColorStop(0,'#3488bd');gradient.addColorStop(.42,'#97d9dd')
   gradient.addColorStop(.6,'#619aaa');gradient.addColorStop(1,'#104d75')
   c.fillStyle=gradient;c.fillRect(0,0,W,H)
   const oval=(x,y,a,b,angle,color)=>{
     c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fill()
   }
   for(let j=0;j<3;j++)for(let i=0;i<13;i++){
     const x=103+428*j+i*19,p=1-Math.abs(i-6)/7
     oval(x,170+39*j-17*Math.sin(i+1),26,20+p*56,0,'#dcf1ee')
   }
   c.fillStyle='#4c9a87';c.beginPath();c.moveTo(0,H)
   for(let i=0;i<25;i++)c.lineTo(i*55,240+Math.cos(i*.79)*19+Math.sin(i*2.4)*36)
   c.lineTo(W,H);c.fill()
   for(let i=0;i<130;i++){
      const x=4+i*9.55,h=90+Math.sin(i*7.1)*68+72*Math.cos(i*8.21)
      oval(x,H-40,6,h+93,.26*Math.sin(i),['#1e6552','#17795c','#77b872'][i%3])
   }
   for(let i=0;i<14;i++){
     const x=425+i*52,y=109+Math.sin(i*8)*64+Math.abs(i-5)*40
     oval(x+15,(H+y)/2,6,(H-y)/2,.075,'#155f5d')
     for(let side of [-1,1])oval(x+42*side,y+85,50,16,side*.63,'#175458')
     for(let j=-2;j<=2;j++)oval(x+j*8,y,13,37,j*.46,j%2?'#de638f':'#f79eb5')
     oval(x,y+15,12,8,0,'#ffd2a2')
   }
 }))
 const mat=g.own(new T.MeshStandardMaterial({map,roughness:.84}))
 g.shape(planeGeo,x,y,z,w,h,1,0xffffff,mat,0,false)
}
function ramp(g,t,s,Y){
 const {apron,ramp,wall,rampEnd}=t
 const w=wall-ramp,d=rampEnd-apron,mid=s*(ramp+wall)/2
 g.incline(mid,(apron+rampEnd)/2,w+.02,d+.02,Y,.05,0xa59f96,'stone')
 // Side faces. Thin horizontal stone joints follow the slope.
 const n=35
 for(let i=0;i<n;i++){
   const h=Y*(1-(i+.66)/n)
   g.box(mid,h*.5,apron+(i+.5)*d/n,w,h,d/n+.001,0xa5a39d,'stone',0,false)
 }
 for(const x of [ramp,wall])railing(g,s*x,Y,apron,s*x,.044,rampEnd)
 g.block(mid,rampEnd,w,.04,2,'noDrive')
}
function well(g,t,s,Y){
 const {apron,end,width,rim,lower,steps,ramp}=t
 const mid=s*(rim+width)/2,w=rim-width,d=end-apron,bottom=lower-.09
 const z=(apron+end)/2,wall=0xcd987b
 // Three-sided light well. A broad stair goes inward, beneath the return.
 g.box(mid,bottom,z,w+.05,.22,d+.078,0x878580,'stone')
 for(const side of [apron-.052,end+.052]){
    const h=(side<z?Y:0)-bottom
    g.box(mid,bottom+h/2,side,w+.14,h,.14,side<z?0xada7a1:0x9f9993,'stone')
 }
 // On both sides of the landing, glazing recedes from the brick parapet.
 // Recess the dark return behind the visible tiled wall. The simulation
 // stops at the threshold. No path to unverified underground corridors.
 const deep=2.025
 g.box(s*(width-deep),bottom+(Y-bottom)*.5,z,.175,Y-bottom,d+.04,0x544e4b,'stone')
 g.box(s*(width-deep*.5),bottom,z,deep,.22,d+.04,0x8d8983,'stone')
 for(const a of [-1,1]){
    g.box(s*(width-deep*.5),bottom+(Y-bottom)*.5,z+a*d*.5,deep,Y-bottom,.172,0xb4aea9,'stone')
    const u=s*(width-deep+.147),v=z+a*d*.249
    g.box(u,bottom+1.274,v,.155,2.531,d*.39,0x444343)
    for(let j=-1;j<=1;j+=2){
       g.box(u+.101*s,bottom+1.28,v+j*.784,.068,2.31,1.487,0x657a81,'glass',0,false)
       g.box(u+.17*s,bottom+1.25,v+j*.159,.114,.721,.04,chrome,'trim')
       g.box(u+.177*s,bottom+1.27,v+j*.769,.025,.071,1.44,0xc8c8be)
    }
    g.box(s*(width-.971),-.036,v,.18,.046,1.556,0xffebc0,'light',0,false)
 }
 g.box(s*(width-deep*.5),Y-.77,z,deep,1.54,d+.1,0xb2a79e,'stone')
 g.box(s*width,Y-.51,z,.2,1.036,d,wall,'stone')
 for(let j=1;j<=10;j++)g.box(s*(width+.101),Y-j*.1,z,.014,.009,d,0x8a6b60,'solid',0,false)
 for(let j=0;j<=d*2;j++)g.box(s*(width+.106),Y-.49,apron+j*d/Math.floor(2*d),.01,.94,.011,0xa98677,'solid',0,false)
 const h=Y-bottom-1
 for(let j=0;j<=2;j++){
   g.box(s*width,bottom+h*.5,apron+.14+j*(d-.28)*.5,.365,h,.312,0x8c8785,'stone')
 }
 for(let j=0;j<steps;j++){
    const tread=5/steps,x=s*(rim-.38-tread*(j+.5)),y=.03+lower*(j+1)/steps
    g.box(x,(bottom+y)*.5,z,tread+.002,y-bottom,d,0x8e8d88,'stone')
    g.box(x-s*(tread*.5-.012),y-.022,z,.048,.056,d,0xa9a69a,'solid',0,false)
 }
 g.box(s*(rim-.19),.005,z,.382,.052,d,0xa09f9a,'stone')
 g.box(s*(rim+.08),-.214,z,.21,.44,d,0x9e9b93,'stone')
 railing(g,mid-s*w/2,Y,apron,mid+s*w/2,Y,apron,false)
 railing(g,s*width,Y,apron,s*width,Y,end,false)
 railing(g,s*width,.05,end,s*rim,.05,end,false)
 railing(g,s*(rim-.38),.056,end-.18,s*(rim-5.38),.056+lower,end-.18,false)
 railing(g,s*(rim-5.38),.056+lower,end-.18,s*width,.056+lower,end-.18,false)
 for(const [u,v,W,D,H] of [[mid,apron,w,.18,Y+1.126],[mid,end,w,.21,1.142],[s*width,z,.26,d,Y+1.15]]){
    g.block(u,v,W,D,H,'rail',0,bottom)
 }
 g.block(s*rim,z,.07,d,2,'noDrive',0,bottom)
 if(s<0){
   mural(g,mid,(Y+lower)/2,apron+.029,w-.04,Y-lower)
   const pt=g.point(-(width+1.19),z)
   g.doors.push({...pt,kind:'canteen',name:'下沉广场餐厅',caption:'下沉广场餐厅',floor:lower+.061,yaw:HALF-g.origin.angle,angle:g.origin.angle-HALF})
   g.light(s*(width+1),-.12,z,17,6,0xffe3bb)
 }
 railing(g,s*rim,Y,apron,s*ramp,Y,apron)
}

// West porch. All coordinates use the wall origin in humanities-site.js.
export function portico(g,b,wallTop,{pane,curtain}){
 const t=g.plan.terraces.find(v=>v.kind==='portico')
 const {apron,width,end,outer,wall,stairs}=t,Y=t.rise+.037
 const step=(outer-end)/stairs
 g.box(0,Y/2,(apron-3.34)/2,wall*2,Y,apron+3.34,base,'stone')
 g.box(0,Y/2,(end+apron)/2,width*2,Y,end-apron,base,'stone')
 for(let j=0;j<stairs;j++){
   const d=end+(j+.5)*step,y=Y-t.rise*j/stairs
   g.box(0,y/2,d,width*2,y,step+.003,0x918f8e,'stone')
   g.box(0,y-.022,d+step/2,width*2,.046,.038,0xbcb9b6,'solid',0,false)
   for(const s of [-1,1])g.tile(s*4.86,d,1.59,step-.015,0x777375,'stone',y+.009)
 }
 g.block(0,outer,width*2,.04,2,'noDrive')
 for(let s of [-1,1]){
   const x=19.03*s
   g.box(x,(wallTop+Y)/2,-1.865,8.61,wallTop-Y,2.7,0x827f7e,'wall')
   g.block(x,-1.864,8.68,2.7,wallTop,'column')
   for(let j=0;j<2;j++){
     const u=x+(j-.5)*2.65
     pane(g,u,3.025,-.463,1.19,2.56,0x485f68,0x717473,1)
     pane(g,u,5.39,-.465,1.19,1.36,0x3b4a52,0x717473,1)
     for(let k=-3;k<=3;k++)g.box(u+k*.136,5.4,-.339,.021,1.36,.042,chrome,'solid',0,false)
   }
   railing(g,s*width,Y,end,s*width,.051,outer)
   railing(g,s*wall,Y,-1.743,s*wall,Y,apron)
   ramp(g,t,s,Y)
   well(g,t,s,Y)
 }
 g.mark(0,2.56,36,6.26,0,0x392e2b,Y+.012)
 // Glass entrance and four sets of doors. The outer columns are cylindrical.
 curtain(g,0,(wallTop+Y)/2,-1.123,29.6,wallTop-Y,1.22,1.62,.101,0x7c8383,0x70929b)
 g.block(0,-1.42,wall*2,.86,wallTop,'entrance')
 for(let j=0;j<4;j++){
   const x=(j-1.5)*2.38
   g.box(x,Y+1.37,-.821,2.48,2.73,.37,0x444547)
   for(let s of [-1,1]){
     const k=x+s*.586
     g.box(k,Y+1.36,-.56,1.142,2.632,.131,chrome,'trim')
     g.box(k,Y+1.364,-.477,1.023,2.43,.038,0x637a7e,'glass',0,false)
     g.box(k,Y+.275,-.441,1.047,.421,.046,0x666964,'trim')
     const u=x+s*.169
     g.pole(u,Y+1.225,-.291,.026,.759,chrome,'trim')
     for(const dy of [-.325,.325])g.box(u,Y+1.225+dy,-.364,.03,.034,.18,chrome)
   }
 }
 led(g,0,Y+3.235,-.185)
 for(const x of [-5.64,5.64])for(const z of [1.06,4.22]){
    g.pole(x,Y+1.981,z,.377,3.976,0x666162,'stone')
    for(let j=0;j<=6;j++)g.pole(x,Y+.109+j*.626,z,.388,.041,0xb8babb,'trim')
    g.pole(x,Y+3.933,z,.41,.158,chrome,'trim')
    g.block(x,z,.69,.69,Y+4.02,'column')
 }
 const cy=Y+4.468
 g.box(.49,cy,2.676,19.81,.511,8.75,0xb5b8b9,'trim')
 for(let i=-6;i<=6;i++){
   const x=.49+i*1.527
   g.box(x,cy-.383,2.67,.128,.249,8.77,0x757e80)
   g.box(x,cy,7.057,.018,.507,.02,0x778283)
   if(i%2===0)g.box(x,cy-.517,3.122,.41,.037,.204,0xf6ecda,'light',0,false)
 }
 for(const j of [-1,0,1])g.box(.49,cy+j*.268,7.124,20.03,.062,.16,chrome,'trim')
 g.light(0,Y+3.867,3,56,18,0xffecd8)
 g.doors.push({...g.point(0,1.49),name:b.name,caption:'图书馆 · 人文馆',kind:b.indoors,yaw:-g.origin.angle,angle:g.origin.angle,floor:t.rise+.061})
 g.tile(0,outer+.642,2*(wall+.42),.27,0x494545,'solid',.055)
 for(let j=-51;j<=51;j++)g.tile(j*.509,outer+.64,.023,.275,0x696b6b,'solid',.056)
}

