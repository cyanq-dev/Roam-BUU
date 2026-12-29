import {surfacePoint} from './viewport.js'
import {sportPoints} from './sports-plan.js'
import {openVenues} from './open-world.js'
import {roofLabel} from './provenance.js'
import {pointInside,perimeter} from './outlines.js'
import {approachBuilding} from './map-index.js'
import {layoutPins,findPin} from './pins.js'
import {PI,TAU,HALF,vec,clamp,dist,rotate} from './math.js'
const cyan='#62ede0',gold='#ffcb4d',ink='#13202b',paper='#fbfdfd'
const fonts='"Microsoft YaHei UI","PingFang SC",sans-serif'
function dot(c,x,y,r,fill,outline='',line=1){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()
 if(outline){c.strokeStyle=outline;c.lineWidth=line;c.stroke()}
}
function parking(c,x,y,car,large=false){
 const r=large?12:9
 c.save();c.translate(x,y);c.scale(r/9,r/9)
 dot(c,0,0,9,cyan,ink,1.25)
 c.strokeStyle=ink;c.lineJoin='round';c.lineWidth=1.2
 c.beginPath()
 if(car){
    c.moveTo(-5,1);c.lineTo(-3.1,-3.9);c.lineTo(3.1,-3.9);c.lineTo(5,1);c.stroke()
    rect(c,0,1,11,4,ink,0,1.1)
    for(const sx of [-1,1]){
      rect(c,4*sx,3.28,2.06,2,ink)
      dot(c,3.75*sx,.9,.86,cyan)
    }
 }else{
    c.moveTo(-4,2.1);c.lineTo(1.65,2.1);c.lineTo(4,-4.61);c.lineTo(1,-4.61);c.stroke()
    dot(c,-4.09,2.31,1.96,ink)
    dot(c,3.96,2.31,1.96,ink)
 }
 c.restore()
}
function rect(c,x,y,w,h,col,angle=0,r=.47,stroke=null){
   c.save()
   c.translate(x,y);c.rotate(-angle)
   c.beginPath();(c.roundRect||c.rect).call(c,-w/2,-h/2,w,h,r)
   c.fillStyle=col;c.fill()
   if(stroke){c.lineWidth=.76;c.strokeStyle=stroke;c.stroke()}
   c.restore()
}
function line(c,a,b,w,color){
 c.beginPath();c.moveTo(a.x,a.z);c.lineTo(b.x,b.z)
 c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function arrow(c,x,y,yaw,size){
 c.save();c.translate(x,y);c.rotate(yaw);c.scale(size,size)
 c.lineJoin='round'
 c.beginPath();c.moveTo(0,-1.05);c.lineTo(.72,.76);c.lineTo(0,.43);c.lineTo(-.72,.76);c.closePath()
 c.lineWidth=.245;c.strokeStyle='#18212c';c.stroke();c.fillStyle=paper;c.fill()
 c.restore()
}
function cameraIcon(c,x,y,size,done){
 dot(c,x,y,size,done?'#16786a':gold,ink,1.3)
 c.save()
 c.translate(x,y);c.scale(size/10,size/10)
 c.fillStyle=done?paper:ink
 if(done){
   c.strokeStyle=paper;c.lineWidth=1.94;c.beginPath()
   c.moveTo(-4.4,.1);c.lineTo(-1,3.1);c.lineTo(4.75,-3.23);c.stroke()
 }else{
   c.beginPath();(c.roundRect||c.rect).call(c,-6.3,-3.3,12.6,8.42,1.55);c.fill()
   c.fillRect(-2.76,-5.06,5.52,2.5)
   dot(c,0,.83,2.96,gold);dot(c,0,.83,1.83,ink)
 }
 c.restore()
}
function baseMap(p){
 const m=document.createElement('canvas'),k=Math.min(6,2240/(Math.max(p.w,p.d)+80))
 m.width=Math.ceil((p.w+80)*k);m.height=Math.ceil((p.d+80)*k)
 const c=m.getContext('2d')
 c.scale(k,k);c.translate(40,40)
 c.fillStyle='#253239';c.fillRect(-40,-40,p.w+80,p.d+80)
 c.lineCap='square';c.lineJoin='round'
 function plot(shape,fill,outline,dx=0,dz=0,weight=.77){
   if(!shape.ring?.length)return
   c.beginPath()
   for(const [i,pt] of shape.ring.entries())c[i?'lineTo':'moveTo'](pt.x+dx,pt.z+dz)
   c.closePath()
   c.fillStyle=fill;c.fill()
   if(outline){c.lineWidth=weight;c.strokeStyle=outline;c.stroke()}
 }
 for(const a of p.yards)plot(a,'#465f53',a.sourceKey?'#9faf9e':null)
 for(const a of p.areas)plot(a,a.type==='grass'?'#5d8663':a.type==='turf'?'#61948e':a.type==='water'?'#337597':'#768581')
 if(p.river){
   const {center,width}=p.river
   for(let j=1;j<center.length;j++)line(c,center[j-1],center[j],width,'#377796')
 }
 for(const a of p.outside)plot(a,'#43545d','#52636c')
 for(let round=0;round<2;round++)for(const a of p.roads){
   const big=a.type==='street',color=round?(a.type==='pave'||a.type==='drive'?'#acb5ae':big?'#c5c6bc':'#a7ada9'):'#70817d'
   line(c,a.a,a.b,a.w+(round?0:1.85),color)
 }
 for(const s of p.sports){
   const vert=s.d>=s.w
   const w=vert?s.w:s.d,d=vert?s.d:s.w
   c.save();c.translate(s.x,s.z);c.rotate(-(s.angle||0)-(vert?0:HALF))
   if(s.kind==='track'){
     rect(c,0,0,w,d,p.id==='bsh'?'#4884b1':'#a27565',0,w/2)
     rect(c,0,0,w*.81,d-w*.19,'#528267',0,w*.406)
     rect(c,0,0,s.fw||w*.65,s.fd||d*.61,'#528167',0,0,'#8db89d')
     dot(c,0,0,w*.098,'#528167','#8db89d',.63)
   }else if(s.kind==='football'){
     rect(c,0,0,w,d,'#568967',0,0,'#8db89d')
     dot(c,0,0,w*.16,'#568967','#8db89d',.63)
   }else rect(c,0,0,w,d,s.kind==='basket'?'#a47860':'#537a81',0,.67,'#bac6b6')
   c.fillStyle='rgba(224,243,226,.54)';c.fillRect(-w*.32,-.22,w*.64,.44)
   c.restore()
 }
 for(const t of p.planted)dot(c,t.x,t.z,1.26,t.kind==='pink'||t.kind==='bloom'?'#b48791':'#395747')
 for(const a of p.buildings){
   if(!a.rise&&!a.flat)plot(a,'#334149',null,1.2,1.64)
   const trim=a.evidence==='osm'?'#ccd9de':a.evidence==='atlas'?'#a0c9bc':'#ebcb93'
   if(a.evidence==='plan')c.setLineDash([2.4,1.29])
   plot(a,a.flat?'#7a806f':a.rise?'#798c9666':a.evidence==='atlas'?'#718c8c':'#8497a2',trim)
   c.setLineDash([])
   if(a.portal){
     const x=p.offset.x+a.portal.axis,from={x,z:a.z-a.foot.d/2},to={x,z:a.z+a.foot.d/2}
     line(c,from,to,a.portal.width,'#576c72')
     c.setLineDash([1.41,1.21]);line(c,from,to,.69,'#e9f4f2');c.setLineDash([])
   }
   if(a.passage){
      for(const q of p.roads)if(q.sourceKey==='w'+a.passage){
        line(c,q.a,q.b,q.w,'#687a82')
        c.setLineDash([1.41,1.21]);line(c,q.a,q.b,.76,'#e9f4f2');c.setLineDash([])
      }
   }
 }
 for(const a of p.walls)rect(c,a.x,a.z,a.len,.77,'#253b43',a.angle)
 for(const a of p.gates)rect(c,a.x,a.z,a.w-1,2.55,'#e4d6a7',a.angle)
 for(const b of p.extras){
   if(['motto','nameStone','southName','wingArt','sculpture','pavilion','flag'].includes(b.type))rect(c,b.x,b.z,b.type==='nameStone'||b.type==='southName'?b.w:b.type==='wingArt'?4.66:3.2,2.2,'#e9cb8d',b.angle)
 }
 for(const d of p.beds||[])if(d.type==='skylight')plot(d,'#40696b','#b7c9c5')
 return m
}
function drawPath(c,pts,project){
 if(!pts||pts.length<2)return
 c.lineCap='round';c.lineJoin='round'
 c.beginPath()
 for(const [i,pt] of pts.entries()){
   const a=project(pt)
   if(i===0)c.moveTo(a.x,a.z);else c.lineTo(a.x,a.z)
 }
 c.strokeStyle='#473117';c.lineWidth=6.5;c.stroke()
 c.strokeStyle=gold;c.lineWidth=3.77;c.stroke()
}
function text(c,str,x,y,size,fg=paper){
 c.font='bold '+size+'px '+fonts;c.textAlign='center';c.textBaseline='middle'
 c.lineWidth=3.5;c.strokeStyle='rgba(12,27,36,.89)';c.lineJoin='round'
 if(fg!==ink)c.strokeText(str,x,y)
 c.fillStyle=fg;c.fillText(str,x,y)
}

export class CampusMap{
 constructor(game,radar){
   this.game=game;this.radar=radar
   this.venues=[...sportPoints(game.world),...openVenues(game.world)]
   this.base=baseMap(game.plan)
   this.radar.width=this.radar.height=408
   this.ctx=radar.getContext('2d')
 }
 bake(c){
   const p=this.game.plan
   c.drawImage(this.base,-40,-40,p.w+80,p.d+80)
 }
 mini(){
   const G=this.game,p=G.plan,c=this.ctx,o=G.focus,r=99
   const k=G.flying?.52:G.player.ride?1.12:1.88,hd=G.cam.yaw
   const cos=Math.cos(hd),sin=Math.sin(hd)
   const project=pt=>({x:((pt.x-o.x)*cos+(pt.z-o.z)*sin)*k,z:((pt.z-o.z)*cos-(pt.x-o.x)*sin)*k})
   c.setTransform(2,0,0,2,204,204)
   c.clearRect(-102,-102,204,204)
   c.save()
   c.beginPath();c.arc(0,0,98.7,0,TAU);c.clip()
   c.fillStyle=ink;c.fillRect(-105,-105,210,210)
   c.save();c.scale(k,k);c.rotate(-hd);c.translate(-o.x,-o.z)
   this.bake(c);c.restore()
   c.fillStyle='rgba(11,21,29,.155)';c.fillRect(-100,-100,200,200)
   drawPath(c,G.sport?.line||G.line,project)
   const point=(pt,edge=false)=>{
     const v=project(pt),d=Math.hypot(v.x,v.z)
     if(d>r-9){
       if(!edge)return null
       v.x*=88/d;v.z*=88/d
     }
     return v
   }
   for(const s of p.stops){
      const a=point(s)
      if(!a||Math.hypot(a.x,a.z)<14)continue
      cameraIcon(c,a.x,a.z,8.76,!!G.catalog.stamps[s.id])
   }
   for(const v of G.world.cars){
     if(v===G.player.ride)continue
     const a=point(v)
     if(!a||Math.hypot(a.x,a.z)<12)continue
     rect(c,a.x,a.z,7.45,11.65,cyan,hd-v.yaw,1.47,ink)
     rect(c,a.x,a.z,5.2,3.21,'#2c5962',hd-v.yaw,.38)
   }
   for(const h of G.world.people.hosts){
      const a=point(h)
      if(!a||G.jobDone(h.host)||Math.hypot(a.x,a.z)<14)continue
      dot(c,a.x,a.z,7.8,'#f9e8ac',ink,1.53);text(c,'!',a.x,a.z+1,12)
   }
   if(!G.sport&&!G.race&&!G.job&&!G.hoops&&!G.flying&&!G.push){
      for(const q of G.world.street.spots){
         const a=point(q)
         if(a&&Math.hypot(a.x,a.z)>13)dot(c,a.x,a.z,4.8,q.color,ink,1.26)
      }
      for(const {q} of G.world.street.shards){
         const a=point(q)
         if(a&&!G.catalog.records[q.key]&&Math.hypot(a.x,a.z)>10)rect(c,a.x,a.z,8,8,gold,PI/4,.8,ink)
      }
   }
   if(G.sport?.runners){
      for(const [i,r] of G.sport.runners.entries()){
         const a=point(r,true)
         if(a)dot(c,a.x,a.z,5.34,i?'#78bcff':'#ff9b61',ink,1.54)
      }
   }
   if(G.duo?.peer&&!G.room&&G.duo.peer.r===String(G.plan.index)&&!G.duo.match?.ownsActors){
     const a=point(G.duo.peer,true)
     if(a){dot(c,a.x,a.z,8.3,'#69ffde',ink,1.8);text(c,'友',a.x,a.z,10)}
   }
   if(G.activeStop){
      const a=point(G.activeStop,true)
      rect(c,a.x,a.z,12,12,gold,PI/4,1,ink)
      dot(c,a.x,a.z,2.58,ink)
   }
   c.beginPath();c.moveTo(0,0);c.lineTo(-28,-41);c.arc(0,0,49.64,-2.171,-.972);c.lineTo(0,0)
   const grd=c.createRadialGradient(0,0,0,0,0,50)
   grd.addColorStop(0,'#ffffffac');grd.addColorStop(1,'#ffffff00')
   c.fillStyle=grd;c.fill()
   arrow(c,0,0,G.flying?0:G.player.yaw-hd,12.4)
   c.restore()
   c.beginPath();c.arc(0,0,99,0,TAU)
   c.lineWidth=2.4;c.strokeStyle='rgba(239,246,244,.8)';c.stroke()
   for(let i=0;i<12;i++){
     const t=i*TAU/12-hd
     line(c,{x:Math.sin(t)*96,z:-Math.cos(t)*96},{x:Math.sin(t)*(i%3===0?90:93),z:-Math.cos(t)*(i%3===0?90:93)},1.36,'rgba(255,255,255,.76)')
   }
   const nx=-Math.sin(hd)*86,nz=-Math.cos(hd)*86
   dot(c,nx,nz,9,ink)
   text(c,'N',nx,nz+.45,11.84)
 }
 attach(canvas,change){
   this.canvas=canvas
   this.onChange=change
   this.hit=[]
   this.center={x:this.game.plan.w/2,z:this.game.plan.d/2}
   this.zoom=1
   this.sel=this.game.nearSpot(Infinity,this.game.room?.prev||this.game.player)
   let drag=null,gap=0
   const fingers=new Map()
   canvas.onpointerdown=e=>{
     const pos=surfacePoint(e,canvas)
     fingers.set(e.pointerId,pos)
     drag=fingers.size===1?{...pos,center:{...this.center}}:null
     if(fingers.size===2){
       const [a,b]=fingers.values()
       gap=Math.hypot(a.x-b.x,a.y-b.y)
     }
     canvas.setPointerCapture(e.pointerId)
   }
   canvas.onpointermove=e=>{
     if(!fingers.has(e.pointerId))return
     const pos=surfacePoint(e,canvas)
     fingers.set(e.pointerId,pos)
     if(fingers.size===2){
       const [a,b]=fingers.values()
       const current=Math.hypot(a.x-b.x,a.y-b.y)
       if(gap>8&&current>8)this.zoomBy(current/gap,(a.x+b.x)/2,(a.y+b.y)/2)
       gap=current;return
     }
     if(!drag)return
     this.center={x:drag.center.x-(pos.x-drag.x)/this.scale,z:drag.center.z-(pos.y-drag.y)/this.scale}
     this.draw()
   }
   canvas.onpointerup=e=>{
      const old=drag;drag=null
      fingers.delete(e.pointerId)
      const bounds=surfacePoint(e,canvas)
      const {x,y}=bounds
      if(!old||Math.hypot(x-old.x,y-old.y)>5)return
      const point={x:(x-bounds.width/2)/this.scale+this.center.x,z:(y-bounds.height/2)/this.scale+this.center.z}
      const item=findPin(this.hit,x,y)
      if(item){this.select(item.stop);return}
      const car=this.carsShown.find(v=>Math.hypot(v.x-x,v.z-y)<11.5)
      if(car){this.select(this.game.parkingSpot(car.v));return}
      // A wall click selects the model in the same coordinate system as the mesh.
      // Aim for a public approach or a legal position near that wall.
      const block=this.game.plan.buildings.find(v=>v.name&&pointInside(v.ring,point.x,point.z))
      if(block){this.selectBuilding(block,point);return}
      const B=this.game.world.space.bounds
      point.x=clamp(point.x,B.x-B.w*.5+1,B.x+B.w*.5-1)
      point.z=clamp(point.z,B.z-B.d*.5+1,B.z+B.d*.5-1)
      this.select({...this.game.world.space.place(point,.66),name:'自定义标记',yaw:this.game.cam.yaw,text:'可在校园地图上选择新的地点。路线会避开建筑与围栏。'})
   }
   canvas.onpointercancel=canvas.onlostpointercapture=e=>{fingers.delete(e.pointerId);drag=null}
   canvas.onwheel=e=>{
      e.preventDefault()
      this.zoomBy(e.deltaY<0?1.26:.8,e.offsetX,e.offsetY)
   }
   this.select(this.sel)
 }
 selectBuilding(block,point=null){
    if(!block?.name)return
    if(!point)this.zoom=Math.max(this.zoom,1.43)
    this.select(approachBuilding(this.game,block,point),!point)
 }
 findDriver(){
    const game=this.game,list=game.takeover.waiting()
    if(!list.length)return
    const next=(list.findIndex(v=>v.waiting===this.sel?.pickup)+1)%list.length
    this.zoom=Math.max(this.zoom,1.7)
    this.select(game.takeover.destination(list[next]),true)
 }
 findCar(){
    const g=this.game,pt=g.room?.prev||g.player
    const available=g.world.cars.filter(c=>c.type==='car'&&!c.away&&!c.drift&&c!==pt.ride).sort((a,b)=>dist(pt,a)-dist(pt,b))
    if(!available.length)return
    const previous=available.indexOf(g.world.cars[this.sel?.parked])
    const car=available[(previous+1)%available.length]
    this.zoom=Math.max(this.zoom,1.7)
    this.select(g.parkingSpot(car),true)
 }
 select(item,pan=false){
    this.sel=item
    if(pan&&this.zoom>1.24)this.center={x:item.x,z:item.z}
    this.draw()
    this.onChange(item)
 }
 reset(){
   this.center=vec(this.game.plan.w/2,this.game.plan.d/2)
   this.zoom=1;this.draw()
 }
 zoomBy(step,x,y){
   const via=this.zoom
   this.zoom=clamp(this.zoom*step,.88,5.5)
   if(x!==undefined){
     const d=(1-via/this.zoom)/this.scale
     this.center.x+=(x-this.canvas.clientWidth/2)*d;this.center.z+=(y-this.canvas.clientHeight/2)*d
   }
   this.draw()
 }
 draw(){
   const canvas=this.canvas
   if(!canvas?.isConnected)return
   const G=this.game,p=G.plan
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   const m=Math.min(devicePixelRatio,2)
   canvas.width=w*m;canvas.height=h*m
   const c=canvas.getContext('2d')
   c.scale(m,m)
   c.fillStyle='#1e3039';c.fillRect(0,0,w,h)
   const scale=this.scale=Math.min(w/(p.w+59),h/(p.d+61))*this.zoom
   const center=this.center
   center.x=clamp(center.x,0,p.w);center.z=clamp(center.z,0,p.d)
   const project=a=>({x:(a.x-center.x)*scale+w/2,z:(a.z-center.z)*scale+h/2})
   c.save();c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-center.x,-center.z)
   this.bake(c)
   if(this.sel?.building){
     const ring=this.sel.building.ring
     c.beginPath()
     for(const [i,pt] of ring.entries())c[i?'lineTo':'moveTo'](pt.x,pt.z)
     c.closePath();c.fillStyle='#ffd34d35';c.fill()
     c.lineWidth=2.2/scale;c.strokeStyle=gold;c.stroke()
   }
   c.restore()
   for(let i=0;i<w;i+=34)line(c,vec(i,0),vec(i,h),.5,'#ffffff0c')
   for(let i=0;i<h;i+=34)line(c,vec(0,i),vec(w,i),.5,'#ffffff0c')
   const person=G.room?.prev||G.player
   const hero=project(person)
   const layout=layoutPins(this.showSports?this.venues:p.stops,this.sel,project,hero,w,h)
   this.hit=layout.points
   if(this.showSports&&this.sel?.sport==='track'){
      const course=G.world.sports.courses[this.sel.venue]
      drawPath(c,Array.from({length:Math.ceil(course.length/3)+1},(_,i)=>course.at(Math.min(i*3,course.length))),project)
   }else drawPath(c,G.sport?.line||G.line,project)
   this.carsShown=[]
   for(const [i,v] of G.world.cars.entries()){
     if(v.away||v.drift||v===G.player.ride||this.sel?.parked===i)continue
     const a=project(v)
     if(layout.reserve(a.x,a.z,17,17)){
        parking(c,a.x,a.z,v.type==='car')
        this.carsShown.push({x:a.x,z:a.z,v})
     }
   }
   for(const r of p.roads){
     if(!r.name)continue
     for(const k of [.32,.68,.16,.87,.5]){
       const v=project(vec(ler(r.a.x,r.b.x,k),ler(r.a.z,r.b.z,k)))
       if(layout.reserve(v.x,v.z,r.name.length*11+5,14)){text(c,r.name,v.x,v.z,11,'#d2dcd7');break}
     }
   }
   if(scale>1.63)for(const b of p.buildings){
     if(!b.name||b.w*scale<41)continue
     let v=project(b)
     if(!pointInside(b.ring,b.x,b.z)){
       const e=perimeter(b.ring)[b.front]
       v=project(vec(e.x-Math.sin(e.angle)*6,e.z-Math.cos(e.angle)*6))
     }
     const label=scale>2.3?roofLabel(b):b.name
     if(layout.reserve(v.x,v.z,label.length*11+5,15))text(c,label,v.x,v.z,11,'#e2ebee')
   }
   for(const {x,y,origin} of this.hit){
     if(Math.hypot(x-origin.x,y-origin.z)<7)continue
     line(c,origin,{x,z:y},2,ink)
     line(c,origin,{x,z:y},.9,paper)
     dot(c,origin.x,origin.z,2,paper,ink)
   }
   for(const {x,y,stop:s,focus,label} of this.hit){
     if(focus)dot(c,x,y,16,'#ffc33654',paper,1.5)
     if(s.sport){
       dot(c,x,y,focus?12.5:9.72,focus?gold:cyan,ink,1.3)
       text(c,({track:'跑',shootout:'足',badminton:'羽'})[s.sport],x,y+1,focus?14:12,ink)
     }else if(s.parked!=null)parking(c,x,y,G.world.cars[s.parked]?.type==='car',true)
     else if(!s.id){dot(c,x,y,11.6,gold,ink,1.3);dot(c,x,y,5.6,ink);dot(c,x,y,2,gold)}
     else cameraIcon(c,x,y,focus?12:9.61,G.catalog.stamps[s.id])
     if(label)text(c,s.name,label.x,label.y,focus?14:12,focus?gold:paper)
   }
   arrow(c,hero.x,hero.z,person.yaw,12.42)
   const meters=scale>7?5:scale>3?10:20
   const bar=scale*meters
   c.fillStyle='#f4f3e9';c.fillRect(24,h-20,bar,2);c.fillRect(24,h-23,1.5,5);c.fillRect(24+bar,h-23,1.5,5)
   text(c,meters+' m',24+bar/2,h-34,11)
   text(c,'N',31,22,12)
   arrow(c,31,44,0,9.5)
   const by='© OpenStreetMap contributors  ·  GlobalBuildingAtlas'
   c.font='11px Arial,sans-serif';c.textAlign='right';c.textBaseline='bottom'
   const tw=c.measureText(by).width
   c.fillStyle='#12222ddd';c.fillRect(w-tw-16,h-19,tw+16,19)
   c.fillStyle='#d2e2e8';c.fillText(by,w-7,h-3)
 }
}
const ler=(a,b,k)=>a+(b-a)*k
