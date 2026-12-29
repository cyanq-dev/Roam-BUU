import * as T from 'three'
import {canvasTexture,planeGeo} from './geometry.js'
import {HALF,PI,TAU,random} from './math.js'
import {FIELD as f} from './robot-field.js'

// Painted from room references; no source photograph or actual screen is used.
export function print(g,w,h,draw,alpha=false){
 const map=g.own(canvasTexture(w,h,draw))
 return g.own(new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha,toneMapped:false}))
}
export function panel(g,mat,x,y,z,w,h,angle=0){
 const m=g.simple(planeGeo,mat,x,y,z,angle,false)
 m.scale.set(w,h,1);return m
}
function grain(c,seed,rgb,fn){
 const w=c.canvas.width,h=c.canvas.height,img=c.createImageData(w,h),p=img.data,r=random(seed)
 for(let i=0,k=0;i<h;i++)for(let j=0;j<w;j++){
    const a=fn(j/w,i/h,r)
    p[k++]=rgb[0]*a;p[k++]=rgb[1]*a;p[k++]=rgb[2]*a;p[k++]=255
 }
 c.putImageData(img,0,0)
}
function carpet(c,w,h){
 const r=random(635)
 const u=new Float32Array(128*96)
 for(let i=0;i<u.length;i++)u[i]=r(-.067,.067)
 const noise=(x,y)=>{
    const a=x|0,b=y|0,k=b*128+a
    x-=a;y-=b
    return (1-y)*((1-x)*u[k]+x*u[k+1])+y*((1-x)*u[k+128]+x*u[k+129])
 }
 grain(c,472,[47,119,54],(x,y,r)=>{
    const falloff=Math.max(Math.abs(x-.5)*2,Math.abs(y-.5)*2)
    const goals=Math.max(0,1-Math.abs(Math.abs(x-.5)-.464)*13)*Math.max(0,1-Math.max(0,Math.abs(y-.5)-.109)*13)
    const lights=.026*(Math.sin(x*18.8)+Math.sin(y*15.71))
    return (.985+lights+noise(x*126,y*90)+noise(x*31,y*23)+r(-.22,.22)+.025*((x*8|0)%2))*(1-.15*falloff**4-.31*goals)
 })
 c.save()
 c.scale(w/16,h/11)
 c.translate(8,5.5)
 for(let i=-3;i<4;i++){
    c.fillStyle='rgba(3,42,15,.09)';c.fillRect(i*2,-5.5,.012,11)
 }
 c.strokeStyle='#e6eed8';c.fillStyle='#f9ffea';c.lineWidth=f.line
 // Keep the outer edges of the stripes on the same planes used by the referee.
 const inset=f.line/2,X=f.length/2-inset,Z=f.width/2-inset
 const line=(x1,z1,x2,z2)=>{c.beginPath();c.moveTo(x1,z1);c.lineTo(x2,z2);c.stroke()}
 const arc=(x,z,r,a,b)=>{c.beginPath();c.arc(x,z,r,a,b);c.stroke()}
 const cross=x=>{line(x-.05,0,x+.05,0);line(x,-.05,x,.05)}
 c.strokeRect(-X,-Z,2*X,2*Z)
 line(0,-Z,0,Z)
 arc(0,0,f.circle-inset,0,TAU);cross(0)
 for(const s of [-1,1]){
    c.strokeRect(X*s,inset-f.areaWidth/2,-s*(f.area-f.line),f.areaWidth-f.line)
    c.strokeRect(X*s,inset-f.boxWidth/2,-s*(f.box-f.line),f.boxWidth-f.line)
    cross(s*(f.length/2-f.penalty))
    for(const a of [-1,1]){
       const start=(s>0?PI:0)+a*s*HALF
       arc(X*s,Z*a,f.corner,Math.min(start,s>0?PI:0),Math.max(start,s>0?PI:0))
    }
 }
 c.restore()
 for(let i=0;i<52000;i++){
    const x=r(0,w),y=r(0,h)
    c.fillStyle=i%2?'rgba(223,248,163,.088)':'rgba(0,46,8,.18)'
    c.fillRect(x,y,1,r(.6,3.4))
 }
}
export function pitch(g){
 const wood=print(g,1536,1104,(c,w,h)=>{
    const r=random(1332)
    for(let j=0;j<69;j++){
       for(let x=-(j%4)*51;x<w;x+=181){
          const y=j*16,col=r(0,24)|0
          c.fillStyle='rgb('+(190+col)+','+(139+col)+','+(91+col)+')';c.fillRect(x,y,181,16)
          for(let i=0;i<10;i++){
             c.fillStyle=i%2?'rgba(59,23,0,.08)':'rgba(255,245,213,.15)'
             c.fillRect(x+r(0,41),y+r(0,16),r(28,134),r(.4,1.6))
          }
          c.strokeStyle='rgba(62,32,12,.38)';c.lineWidth=.72;c.strokeRect(x,y,181,16)
       }
    }
    const v=c.createRadialGradient(w/2,h/2,350,w/2,h/2,910)
    v.addColorStop(0,'transparent');v.addColorStop(1,'rgba(26,17,10,.51)');c.fillStyle=v;c.fillRect(0,0,w,h)
 })
 panel(g,wood,0,.046,.525,18.4,13.75).rotation.x=-HALF
 // A single surface, including the white lines, avoids mobile depth shimmer.
 const turf=print(g,2048,1408,(...args)=>carpet(...args))
 panel(g,turf,0,f.floor,0,16,11).rotation.x=-HALF
 g.box(0,.052,0,16,.015,11,0x19472c,'solid',0,false)
 const rail=0xe4edf2,Y=f.floor,H=f.height,W=f.goal/2,D=f.depth
 const lines=[]
 function net(...p){lines.push(...p)}
 for(const s of [-1,1]){
    const x=s*f.length/2,back=x+D*s,top=x+s*(D-.25)
    for(const m of [-1,1]){
       const z=m*(W+f.post)
       g.pole(x,Y+H/2,z,f.post,H,rail)
       g.beam(x,Y+H,z,top,Y+H,z,.021,rail)
       g.beam(top,Y+H,z,back,Y,z,.019,rail)
       g.beam(back,Y,z,x,Y,z,.021,rail)
       for(let i=0;i<=11;i++)net(x+(top-x)*i/11,Y+H,z,x+(back-x)*i/11,Y,z)
       for(let i=0;i<=24;i++)net(x,Y+H*i/24,z,back+(top-back)*i/24,Y+H*i/24,z)
       g.block(x+s*D/2,z,D+.1,.1,H,'goal')
    }
    for(let i=0;i<=38;i++){
       const z=(W+f.post)*(i/19-1)
       net(x,Y+H,z,top,Y+H,z,top,Y+H,z,back,Y,z)
    }
    for(let j=0;j<25;j++){
       const k=back+(top-back)*j/24
       net(k,Y+H*j/24,-W-f.post,k,Y+H*j/24,W+f.post)
    }
    for(let j=1;j<9;j++)net(x+(top-x)*j/9,Y+H,-W,x+(top-x)*j/9,Y+H,W)
    g.beam(x,Y+H+f.post,-W-f.post,x,Y+H+f.post,W+f.post,f.post,rail)
    g.beam(back,Y,-W-f.post,back,Y,W+f.post,.02,rail)
    g.beam(top,Y+H,-W-f.post,top,Y+H,W+f.post,.02,rail)
    g.block(back,0,.06,2*W,H,'goal')
    g.mark(x+s*.35,0,1.7,3.52,0,0x102c22,Y+.002)
 }
 const geo=g.own(new T.BufferGeometry())
 geo.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 const mat=g.own(new T.LineBasicMaterial({color:0xf5f9ff,transparent:true,opacity:.29,depthWrite:false,toneMapped:false}))
 g.group.add(new T.LineSegments(geo,mat))
}
export function plaster(c,w,h){
 grain(c,487,[202,184,170],(x,y,r)=>
    .81+.17*Math.sin(y*PI)+r(-.069,.069)+.014*Math.sin(80*x+54*y)+.027*Math.cos(x*42+Math.sin(49*y))+.05*Math.sin(29*x)*y)
 for(let i=0;i<16;i++){
    c.fillStyle='rgba(60,47,38,.58)';c.fillRect(w*i/16,0,1.7,h)
    c.fillStyle='rgba(255,247,228,.45)';c.fillRect(w*i/16+1.9,0,1.2,h)
 }
 for(let i=1;i<=4;i++){
    c.fillStyle='rgba(50,40,38,.4)';c.fillRect(0,h*i/5,w,1.5)
    c.fillStyle='rgba(255,247,228,.4)';c.fillRect(0,h*i/5+1.5,w,1)
 }
 const grad=c.createLinearGradient(0,0,0,h)
 grad.addColorStop(0,'rgba(34,27,25,.49)');grad.addColorStop(.19,'transparent')
 grad.addColorStop(.86,'transparent');grad.addColorStop(1,'rgba(45,30,21,.26)')
 c.fillStyle=grad;c.fillRect(0,0,w,h)
}
export function curtain(c,w,h){
 const r=random(743)
 for(let i=0;i<26;i++){
    const u=w*i/26,d=w/26,grad=c.createLinearGradient(u,0,u+d,0)
    for(const [k,color] of [[0,'#102b42'],[.12,'#1d4c71'],[.34,'#416e96'],[.48,'#568ab2'],[.57,'#40769d'],[.87,'#163e5b'],[1,'#102b42']])grad.addColorStop(k,color)
    c.fillStyle=grad;c.fillRect(u,0,d+.5,h)
    c.fillStyle='rgba(3,17,26,'+r(.017,.31)+')';c.fillRect(u,0,d,h)
 }
 const shade=c.createLinearGradient(0,0,0,h)
 shade.addColorStop(0,'#051522ad');shade.addColorStop(.56,'transparent')
 shade.addColorStop(.968,'#95cbfb29');shade.addColorStop(.97,'#172d4669');shade.addColorStop(1,'#00000036')
 c.fillStyle=shade;c.fillRect(0,0,w,h)
}
export function mural(c){
 const text=(s,x,y,h,color)=>{
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.font='900 '+h+'px "Microsoft YaHei","PingFang SC",sans-serif';c.fillText(s,x,y)
 }
 const disc=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 const path=(points,color,width=0)=>{
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 const blue='#107abe',gold='#e9961d',red='#b7271f'
 c.shadowColor='rgba(35,21,10,.4)';c.shadowOffsetY=4;c.shadowBlur=5
 c.lineWidth=12;c.strokeStyle=blue
 c.beginPath();c.moveTo(233,141);c.lineTo(125,141);c.arc(125,241,100,-HALF,HALF,true);c.lineTo(228,341);c.stroke()
 c.beginPath();c.moveTo(1385,141);c.lineTo(1472,141);c.arc(1472,241,100,-HALF,HALF);c.lineTo(1366,341);c.stroke()
 text('职工',417,247,178,blue)
 disc(682,238,100,gold);disc(682,238,89,'#eed8bf')
 text('小',682,252,144,red);text('家',866,236,189,'#db7818')
 path([[703,139],[816,36],[955,143],[900,143],[816,91],[762,140]],'#f7c923')
 c.beginPath();c.moveTo(410,368);c.bezierCurveTo(590,251,810,437,984,298);c.bezierCurveTo(792,469,596,311,469,392);c.fillStyle=gold;c.fill()
 text('温馨的港湾',707,413,48,red)
 for(let i=0;i<4;i++){
    c.save();c.translate(421+90*i,80-i%2*28);c.rotate(.31*(1.5-i));c.scale(i===1?1.2:.72,i===1?1.2:.72)
    c.beginPath();c.moveTo(0,36);c.bezierCurveTo(-92,-12,-35,-63,0,-33)
    c.bezierCurveTo(38,-68,83,-9,0,36);c.fillStyle=[gold,'#d42231','#ffbb57','#7baa42'][i];c.fill();c.restore()
 }
 disc(1027,73,23,'#3c3124');disc(1027,72,19,'#f4cd6d')
 c.lineCap='round'
 for(const [wide,color] of [[22,'#503920'],[15,'#efd373']]){
    path([[1004,104],[980,150],[948,153]],color,wide)
    path([[1090,144],[1054,107],[1011,106],[1022,193],[976,230],[945,305]],color,wide)
    path([[1020,185],[1072,244],[1099,198]],color,wide)
 }
 const labels=['参与','维护','建设','教育','保护','理解','关爱','尊重']
 for(let i=0;i<8;i++){
    const a=i*PI/4-2.7,x=1267+138*Math.cos(a),y=209+138*Math.sin(a)
    disc(x,y,49,['#447132','#782877','#e5931a','#338b43','#077cb3','#165b99','#e58923','#423469'][i])
    text(labels[i],x,y,29,'white')
 }
 disc(1267,209,83,'#c02925');text('温度',1267,209,52,'white')
}
export function ceiling(c,w,h){
 grain(c,891,[191,190,165],(x,y,r)=>.9+r(-.047,.047)+.068*Math.cos(y*PI*4))
 const a=w/28,b=h/21
 c.strokeStyle='#727364';c.lineWidth=1.18
 for(let i=0;i<28;i++)for(let j=0;j<21;j++){
    c.strokeRect(i*a,j*b,a,b)
    if((i+2)%4===0&&(j-2)%4===0){
       const x=i*a,y=j*b
       const k=c.createRadialGradient(x+a/2,y+b/2,15,x+a/2,y+b/2,a*1.45)
       k.addColorStop(0,'rgba(255,255,255,.75)');k.addColorStop(1,'transparent')
       c.fillStyle=k;c.fillRect(x-a,y-b,3*a,3*b)
       c.fillStyle='#fafdff';c.fillRect(x+3,y+3,a-6,b-6)
    }
 }
}
export function diagnostics(c,w,h){
 c.fillStyle='#15222e';c.fillRect(0,0,w,h)
 c.fillStyle='#334354';c.fillRect(0,0,w,23)
 c.fillStyle='#cfdeeb';c.font='bold 13px monospace';c.fillText('JOINT MONITOR    /    SIM',14,17)
 const r=random(238)
 for(let i=0;i<20;i++){
    c.fillStyle=i%5?'#92dbb5':'#fea46b'
    c.fillRect(16+(i%4)*5,35+i*12,r(61,205),3)
 }
 c.fillStyle='#2b624d';c.fillRect(258,46,232,150)
 c.strokeStyle='#b9ebc7';c.strokeRect(267,54,213,133);c.strokeRect(374,54,1,133)
 c.beginPath();c.arc(374,120,21,0,TAU);c.stroke()
 for(let i=0;i<8;i++){
    c.fillStyle=i%2?'#ff7155':'#81ceff'
    c.beginPath();c.arc(r(273,470),r(62,183),5,0,TAU);c.fill()
 }
 for(let j=0;j<3;j++){
    c.strokeStyle=['#fa9763','#6db6f1','#9affb3'][j];c.lineWidth=2
    c.beginPath()
    for(let i=0;i<225;i++)c.lineTo(260+i,235+Math.sin(i*.08+j*3)*16+Math.cos(i*.04+j)*10)
    c.stroke()
 }
}
