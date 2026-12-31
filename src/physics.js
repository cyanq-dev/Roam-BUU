import {roadSlip} from './winter-road.js'
import {stairHeight,stairLink} from './levels.js'
import {terraceHeight} from './humanities-site.js'
import {PI,TAU,HALF,vec,clamp,lerp,dist,walk,rotate,contains,aim,segmentDistance} from './math.js'
import {perimeter,pointInside,relative,extents} from './outlines.js'
import {carBody,moveCar,CAR_LIMIT,CAR_REVERSE} from './car-body.js'
const EPS=.00001

function compileBlock(b){
 const c=Math.cos(b.angle||0),s=Math.sin(b.angle||0),hw=b.w*.5,hd=b.d*.5
 const edges=b.ring?perimeter(b.ring).map(e=>compileBlock({...e,w:e.len,d:.002,h:b.h,bottom:b.bottom})):undefined
 const radius=b.tag==='tree'?Math.min(hw,hd):0
 return {...b,c,s,hw,hd,edges,radius,bottom:b.bottom??0,h:b.h??20,ex:Math.abs(c)*hw+Math.abs(s)*hd,ez:Math.abs(s)*hw+Math.abs(c)*hd}
}
export function vehicleBlock(v){
 if(v.type==='car')return carBody(v)
 return compileBlock({x:v.x,z:v.z,w:.59,d:1.88,h:1.24,angle:-v.yaw,tag:'vehicle',v})
}
// Resolve swept player and vehicle circles against the nearest boundary, even
// in a concave return. The bounding rectangle is only a broad-phase test.
function polygonContact(point,b,r,push){
 const inside=pointInside(b.ring,point.x,point.z)
 if(inside&&!push)return true
 let minD=Infinity,dx=0,dz=0,e
 for(const wall of b.edges){
   const ax=point.x-wall.a.x,az=point.z-wall.a.z
   const t=clamp(-ax*wall.c+az*wall.s,0,wall.len)
   const rx=ax+wall.c*t,rz=az-wall.s*t
   const d=rx*rx+rz*rz
   if(d<minD){minD=d;dx=rx;dz=rz;e=wall}
 }
 if(!inside&&minD>=r*r)return false
 if(!push)return true
 if(minD<1e-11){
   point.x+=(r+.0002)*e.s;point.z+=(r+.0002)*e.c
 }else{
   const f=(inside?-1:1)*(r+.0002)/Math.sqrt(minD)-1
   point.x+=dx*f;point.z+=dz*f
 }
 return true
}
function adjust(a,b,r,push){
 const dx=a.x-b.x,dz=a.z-b.z
 if(Math.abs(dx)>=b.ex+r||Math.abs(dz)>=b.ez+r)return false
 if(b.ring)return polygonContact(a,b,r,push)
 if(b.radius){
   const d=dx*dx+dz*dz,reach=b.radius+r
   if(d>=reach*reach)return false
   if(push){
      if(d<1e-12)a.x+=reach+.0002
      else{const k=(reach+.0002)/Math.sqrt(d)-1;a.x+=dx*k;a.z+=dz*k}
   }
   return true
 }
 const x=dx*b.c-dz*b.s,z=dx*b.s+dz*b.c
 let sx=x-clamp(x,-b.hw,b.hw),sz=z-clamp(z,-b.hd,b.hd)
 const d2=sx*sx+sz*sz
 if(d2>=r*r)return false
 if(!push)return true
 if(d2>EPS){
   const f=(r+.0002)/Math.sqrt(d2)-1
   sx*=f;sz*=f
 }else if(b.hw-Math.abs(x)<b.hd-Math.abs(z)){
   sx=(x>=0?1:-1)*(b.hw+r+.0002)-x;sz=0
 }else{
   sx=0;sz=(z>=0?1:-1)*(b.hd+r+.0002)-z
 }
 a.x+=sx*b.c+sz*b.s
 a.z+=-sx*b.s+sz*b.c
 return true
}
function rayHit(a,b,box,pad){
 const ox=a.x-box.x,oz=a.z-box.z,dx=b.x-a.x,dz=b.z-a.z
 let start=0,end=1
 const ax=ox*box.c-oz*box.s,az=ox*box.s+oz*box.c
 const dirX=dx*box.c-dz*box.s,dirZ=dx*box.s+dz*box.c
 const from=[ax,az,a.y??.74],v=[dirX,dirZ,(b.y??.74)-(a.y??.74)]
 const half=[box.hw+pad,box.hd+pad,box.h+pad]
 for(let i=0;i<3;i++){
   const low=i===2?box.bottom-pad:-half[i]
   if(Math.abs(v[i])<EPS){
     if(from[i]<low||from[i]>half[i])return 1
     continue
   }
   let t0=(low-from[i])/v[i],t1=(half[i]-from[i])/v[i]
   if(t1<t0){const t=t0;t0=t1;t1=t}
   start=Math.max(start,t0);end=Math.min(end,t1)
   if(start>end)return 1
 }
 if(box.ring){
   if(pointInside(box.ring,a.x+dx*start,a.z+dz*start))return start
   let nearest=1
   for(const edge of box.edges)nearest=Math.min(nearest,rayHit(a,b,edge,pad))
   return nearest
 }
 return start
}
const CELL=12,idx=(x,z)=>x+z*4096
export class Collision{
 constructor(plan,blocks){
   this.plan=plan;this.bounds=plan.bounds
   this.barriers=blocks.filter(v=>v.tag==='noDrive').map(compileBlock)
   this.blocks=blocks.filter(v=>v.tag!=='noDrive').map(compileBlock)
   this.grid=new Map()
   this.vehicles=[]
   this.traffic=[]
   this.stamp=0
   for(const b of this.blocks){
      for(let x=Math.floor((b.x-b.ex)/CELL);x<=Math.floor((b.x+b.ex)/CELL);x++)
        for(let z=Math.floor((b.z-b.ez)/CELL);z<=Math.floor((b.z+b.ez)/CELL);z++){
          const key=idx(x,z)
          if(!this.grid.has(key))this.grid.set(key,[])
          this.grid.get(key).push(b)
        }
   }
 }
 near(x,z,r,fn,vehicles=false){
   const stamp=++this.stamp
   const endX=Math.floor((x+r)/CELL),endZ=Math.floor((z+r)/CELL)
   for(let i=Math.floor((x-r)/CELL);i<=endX;i++){
     for(let j=Math.floor((z-r)/CELL);j<=endZ;j++){
       const list=this.grid.get(idx(i,j))
       if(!list)continue
       for(const b of list){
          if(b.stamp===stamp||b.broken)continue
          b.stamp=stamp
          if(fn(b))return true
       }
     }
   }
   if(vehicles&&this.trolley&&fn(this.trolley))return true
   if(vehicles&&this.guest&&fn(this.guest))return true
   if(vehicles)for(const b of this.vehicles)if(fn(b))return true
   return false
 }
 occupied(pt,r,ride){
    const hit=b=>b&&adjust(pt,b,r,false)
    return !!(hit(this.trolley)||hit(this.guest)||ride&&hit(vehicleBlock(ride))||
        this.vehicles.some(hit)||this.traffic.some(hit))
 }
 setTrolley(q){
    this.trolley=q?compileBlock({...q,w:.637,d:1.015,h:1.089,angle:-q.yaw,tag:'cart'}):null
 }
 setVehicles(vs,skip=null){
   this.vehicles=vs.filter(v=>v!==skip&&!v.away).map(vehicleBlock)
 }
 free(p,r=.34,vehicles=true){
   const feet=p.y!==undefined?this.floor(p.x,p.z,p.y):.061
   return contains(this.bounds,p.x,p.z,-r)&&!this.near(p.x,p.z,r,b=>b.bottom<feet+1.769&&b.h>feet+.079&&adjust(p,b,r,false),vehicles)
 }
 place(point,r=.37,vehicles=true){
    if(this.free(point,r,vehicles))return {...point}
    for(let a=.25;a<45;a+=.25){
      const n=12+Math.ceil(a*6)
      for(let k=0;k<n;k++){
        const pt=walk(point,(k/n)*TAU,a)
        if(this.plan.walkHeight&&point.y!==undefined)pt.y=point.y
        if(this.free(pt,r,vehicles))return {...point,x:pt.x,z:pt.z}
      }
    }
    return {...this.plan.spawn}
 }
 probe(a,b,pad=.1,vehicles=false,camera=false){
   let t=1
   const x=(a.x+b.x)/2,z=(a.z+b.z)/2,r=Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))/2+pad
   this.near(x,z,r,o=>{
     if(camera&&['post','tree'].includes(o.tag))return
     t=Math.min(t,rayHit(a,b,o,pad))
   },vehicles)
   // The camera can move below datum beside the library. A segment crossing
   // a riser or the ramp surface must shorten even if it misses the rails.
   if(camera&&this.plan.terraces?.length&&Math.min(a.y,b.y)<2.2){
     const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*t/.126))
     for(let i=1;i<=steps;i++){
        const f=t*i/steps
        if(lerp(a.y,b.y,f)<this.floor(lerp(a.x,b.x,f),lerp(a.z,b.z,f),lerp(a.y,b.y,f)-1.23)+pad+.035){
          return (i-1)*t/steps
        }
     }
   }
   return t
 }
 // Resolve each disc in a swept capsule. Short substeps prevent fence tunnelling.
 move(p,dx,dz,r=.33,halfAxis=0,y=0,height=1.79,vehicles=true,impact=null){
    let hit=false
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/Math.min(.26,r*.71)))
    const ax=Math.sin(p.yaw||0)*halfAxis,az=-Math.cos(p.yaw||0)*halfAxis
    for(let k=0;k<steps;k++){
       p.x+=dx/steps;p.z+=dz/steps
       for(let pass=0;pass<4;pass++){
         let nudged=false
         for(let s=halfAxis?-1:0;s<=(halfAxis?1:0);s++){
           const a={x:p.x+s*ax,z:p.z+s*az}
           const px=a.x,pz=a.z
           const resolve=o=>{
              const x=a.x,z=a.z
              if(!adjust(a,o,r,true))return
              nudged=true
              if(!impact)return
              const d=Math.hypot(a.x-x,a.z-z)
              if(d<1e-8)return
              const nx=(a.x-x)/d,nz=(a.z-z)/d
              const angle=clamp(-(dx*nx+dz*nz)/(Math.hypot(dx,dz)||1),0,1)
              if(angle>(impact.angle||0))Object.assign(impact,{block:o,tag:o.tag,normalX:nx,normalZ:nz,angle,
                 impact:Math.abs(p.speed)*angle,x:a.x-r*nx,z:a.z-r*nz})
           }
           this.near(a.x,a.z,r+.035,o=>{
              if(o.bottom<y+height&&o.h>y+.082)resolve(o)
           },vehicles)
           if(halfAxis)for(const o of this.barriers)resolve(o)
           // Moving cars don't rebuild the long-range route grid on each frame.
           if(vehicles&&y<1.56)for(const o of this.traffic){
              if(Math.abs(a.z-o.z)<o.ez+r)resolve(o)
           }
           const B=this.bounds
           a.x=clamp(a.x,B.x-B.w/2+r,B.x+B.w/2-r)
           a.z=clamp(a.z,B.z-B.d/2+r,B.z+B.d/2-r)
           if(Math.abs(a.x-px)+Math.abs(a.z-pz)>.000001){
             p.x+=a.x-px;p.z+=a.z-pz;nudged=true
           }
         }
         if(!nudged)break
         hit=true
       }
    }
    return hit
 }
 lowCover(p,r=.34){
   return !!this.near(p.x,p.z,r,b=>b.tag==='cabinet'&&b.bottom>=p.y+1.303&&b.bottom<p.y+1.784&&adjust(p,b,r,false))
 }
 ceiling(p,r=.32){
   let limit=Infinity
   this.near(p.x,p.z,r,b=>{
     if(b.bottom>p.y+1.36&&b.bottom<limit&&adjust(p,b,r,false))limit=b.bottom
   })
   return limit
 }
 floor(x,z,y=0){
   if(this.plan.walkHeight)return this.plan.walkHeight(x,z,y)
   if(this.plan.terraces)for(const t of this.plan.terraces){
     if(Math.abs(x-t.x)>60||Math.abs(z-t.z)>60)continue
     const v=t.kind==='stand'||t.kind==='gym'||t.kind==='meal'||t.kind==='science'||t.kind==='flight'||t.kind==='podium'?stairHeight(t,x,z,y):terraceHeight(t,x,z)
     if(v!==undefined)return v
   }
   return .061
 }
}

class Heap{
 constructor(){this.ids=[];this.keys=[]}
 push(id,f){
   const ids=this.ids,k=this.keys
   let i=ids.length
   while(i){
     const j=(i-1)>>1
     if(k[j]<=f)break
     ids[i]=ids[j];k[i]=k[j];i=j
   }
   ids[i]=id;k[i]=f
 }
 pop(){
   const ids=this.ids,k=this.keys,id=ids[0],tail=ids.pop(),f=k.pop()
   if(!ids.length)return id
   let i=0
   while(true){
     let j=i*2+1
     if(j>=ids.length)break
     if(j+1<ids.length&&k[j+1]<k[j])j++
     if(k[j]>=f)break
     ids[i]=ids[j];k[i]=k[j];i=j
   }
   ids[i]=tail;k[i]=f
   return id
 }
}

// Static multi-cost grid. Obstacles are inflated and diagonals cannot cut between corners.
export class Routes{
 // The mapped diagonal passage through the Puhuangyu main block is just
 // 2.55 m wide here. Leave two samples across the traversable strip.
 constructor(space,step=(space.plan.index===6||space.plan.index===7)?.76:1.46,radius=.56){
   this.space=space
   const p=space.plan,B=space.bounds
   this.left=B.x-B.w/2+step*.5
   this.top=B.z-B.d/2+step*.5
   this.step=step
   const w=this.w=Math.floor(B.w/step),h=this.h=Math.floor(B.d/step)
   const cost=this.cost=new Uint8Array(w*h)
   const raster=(x,z,xx,zz,test,value)=>{
     const hi=Math.min(w-1,Math.ceil((xx-this.left)/step)),hj=Math.min(h-1,Math.ceil((zz-this.top)/step))
     const lo=Math.max(0,Math.floor((x-this.left)/step)),lj=Math.max(0,Math.floor((z-this.top)/step))
     for(let j=lj;j<=hj;j++)for(let i=lo;i<=hi;i++){
       if(!test||test(this.left+i*step,this.top+j*step))cost[i+j*w]=value
     }
   }
   cost.fill(17)
   for(const a of p.areas){
     const b=a.ring?extents(a.ring):a
     raster(b.x-b.w/2,b.z-b.d/2,b.x+b.w/2,b.z+b.d/2,a.ring?(x,z)=>pointInside(a.ring,x,z):null,a.type==='grass'?18:10)
   }
   for(const a of p.sports)raster(a.x-a.w/2,a.z-a.d/2,a.x+a.w/2,a.z+a.d/2,null,13)
   for(const {a,b,w:width,type} of p.roads){
     const r=width/2
     raster(Math.min(a.x,b.x)-r,Math.min(a.z,b.z)-r,Math.max(a.x,b.x)+r,Math.max(a.z,b.z)+r,
        (x,z)=>segmentDistance(x,z,a,b)<=r,type==='street'?12:10)
   }
   const mask=b=>{
     if(b.bottom>1.8)return
     const R=radius+step*.28,ex=b.ex+R,ez=b.ez+R
     raster(b.x-ex,b.z-ez,b.x+ex,b.z+ez,(x,z)=>adjust({x,z},b,Math.max(R,step*.52),false),0)
   }
   for(const b of space.blocks)mask(b)
   // Boarding, summoning or parking swaps the vehicle list. Only that layer changes.
   const base=cost.slice()
   let parked=null
   this.refresh=()=>{
     if(parked===space.vehicles)return
     parked=space.vehicles
     cost.set(base)
     for(const v of parked)mask(v)
   }
   this.refresh()
   this.scores=new Float32Array(w*h);this.prev=new Int32Array(w*h);this.done=new Uint8Array(w*h)
 }
 point(i){return {x:this.left+(i%this.w)*this.step,z:this.top+Math.floor(i/this.w)*this.step}}
 nearest(pt){
   const cx=Math.round((pt.x-this.left)/this.step),cz=Math.round((pt.z-this.top)/this.step)
   let best=-1,ds=Infinity
   for(let k=0;k<12;k++){
     for(let j=cz-k;j<=cz+k;j++)for(let i=cx-k;i<=cx+k;i++){
       if((k&&Math.abs(i-cx)!==k&&Math.abs(j-cz)!==k)||i<0||j<0||i>=this.w||j>=this.h)continue
       const id=j*this.w+i
       if(!this.cost[id])continue
       const p=this.point(id),d=dist(pt,p)
       if(d<ds&&this.space.probe(pt,p,.28,true)>.999){ds=d;best=id}
     }
     if(best!==-1)return best
   }
   return -1
 }
 route(a,b,shortcut=23){
   const start=stairLink(this.space.plan,a),finish=stairLink(this.space.plan,b)
   if(start||finish){
     const clear=(p,q)=>this.space.probe(p,q,.329,true)>.9999
     if(start&&start.t===finish?.t&&clear(a,b))return [vec(a.x,a.z),vec(b.x,b.z)]
     const path=(p,j)=>{
       if(!j)return [vec(p.x,p.z)]
       const line=[vec(p.x,p.z)]
       for(const q of [j.inside,j.mouth,j.exit]){
          const prev=line.at(-1)
          if(q===j.inside&&clear(prev,j.mouth))continue
          if(!clear(prev,q))return []
          line.push(q)
       }
       return line
     }
     const head=path(a,start),tail=path(b,finish)
     if(!head.length||!tail.length)return []
     const middle=this.gridPath(head.at(-1),tail.at(-1),shortcut)
     return middle.length?[...head.slice(0,-1),...middle,...tail.reverse().slice(1)]:[]
   }
   return this.gridPath(a,b,shortcut)
 }
 gridPath(a,b,shortcut){
   this.refresh()
   // A newly parked vehicle might cover the selected stop.
   if(!this.space.free(b,.34))b=this.space.place(b,.46)
   if(dist(a,b)<(this.space.plan.index===6?35:20)&&this.space.probe(a,b,.38,true)===1)return [vec(a.x,a.z),vec(b.x,b.z)]
   const from=this.nearest(a),to=this.nearest(b)
   if(from<0||to<0)return []
   const w=this.w,h=this.h,cost=this.cost,g=this.scores,prev=this.prev,closed=this.done
   g.fill(Infinity);closed.fill(0);prev.fill(-1)
   const heap=new Heap()
   const gx=to%w,gz=Math.floor(to/w)
   g[from]=0;heap.push(from,0)
   const neighbors=[-1,1,-w,w,-w-1,-w+1,w-1,w+1]
   while(heap.ids.length){
      const i=heap.pop()
      if(closed[i])continue
      closed[i]=1
      if(i===to)break
      const ix=i%w
      for(let k=0;k<8;k++){
         const n=i+neighbors[k]
         if(!cost[n]||closed[n]||Math.abs(n%w-ix)>1)continue
         const x=n%w,z=Math.floor(n/w)
         if(k>=4&&(!cost[i+(x-ix)]||!cost[n-(x-ix)]))continue
         const score=g[i]+(k>=4?1.41421356:1)*cost[n]
         if(score>=g[n])continue
         const dx=Math.abs(gx-x),dz=Math.abs(gz-z)
         g[n]=score;prev[n]=i
         heap.push(n,score+10*(Math.max(dx,dz)+.414*Math.min(dx,dz)))
      }
   }
   if(!closed[to])return []
   const nodes=[vec(b.x,b.z)]
   for(let i=to;i!==-1;i=prev[i])nodes.push(this.point(i))
   nodes.push(vec(a.x,a.z));nodes.reverse()
   const result=[nodes[0]]
   for(let i=0;i<nodes.length-1;){
     let j=Math.min(nodes.length-1,i+shortcut)
     while(j>i+1&&this.space.probe(nodes[i],nodes[j],.56,true)<1)j--
     result.push(nodes[j]);i=j
   }
   return result
 }
}
export const lengthOf=points=>points.reduce((sum,p,i)=>i?sum+dist(p,points[i-1]):sum,0)
export function drive(v,throttle,turn,handbrake,dt,space,slide=false,grip=1,snow=clamp((.77-grip)/.11,0,1)){
  const car=v.type==='car',bike=v.type==='bicycle',max=car?CAR_LIMIT:bike?8.2:13.6
  const reverse=car?CAR_REVERSE:max*.37
  const old=v.speed=clamp(v.speed,-reverse,max)
  if(dt<=0)return false
  const target=throttle>0?max:throttle<0?-reverse:0
  grip=clamp(grip,.58,1)
  const sliding=car&&slide&&!handbrake&&old>5
  const rate=handbrake?(bike?14:24)*grip:(!throttle?(bike?1.52:3.45):old*target<0?16*grip:car?8.9:bike?3.84:6.72)
  const ice=clamp(snow,0,1)
  const rateOnRoad=rate*(1-ice*(handbrake||throttle&&old*target<0?0:throttle?.15:.31))
  if(bike)v.pedalling=!handbrake&&!!throttle&&old*throttle>=0
  v.speed+=clamp((handbrake?0:target)-v.speed,-rateOnRoad*dt,rateOnRoad*dt)
  if(sliding)v.speed=Math.max(0,v.speed-dt*(5.5+Math.abs(turn)*6.9))
  else if(ice>0&&v.speed>5)v.speed=Math.max(0,v.speed-dt*ice*Math.abs(v.slip||0)*v.speed*.21)
  v.steer=lerp(v.steer,turn,1-Math.exp(-dt*(turn?8:12)))
  const y0=v.yaw
  const traction=clamp(Math.abs(v.speed)/(car?4:2.1),0,1)
  const delta=v.steer*(car?1.64:2.2)*Math.sign(v.speed)*traction*(1-.32*Math.abs(v.speed)/max)*(handbrake?1.54:sliding?1.85:1)*dt
  v.yaw+=delta
  // Slip is the signed angle between the chassis and the velocity. Keeping
  // a scalar speed keeps the resultant velocity within the 120 km/h cap.
  v.slip=roadSlip(v,delta,dt,sliding,handbrake,grip,ice)
  const direction=v.yaw+v.slip
  if(car){
    const hit=moveCar(space,v,v.speed*Math.sin(direction)*dt,-v.speed*Math.cos(direction)*dt,y0)
    if(v.contact)v.slip*=v.speed>2?.32:0
    return hit
  }
  const dx=v.speed*Math.sin(direction)*dt,dz=-v.speed*Math.cos(direction)*dt
  const x=v.x,z=v.z
  const contact={}
  const hit=space.move(v,dx,dz,.33,.586,.05,1.92,true,contact)
  v.contact=contact.block?contact:null
  if(hit){
    v.slip=0
    const moved=((v.x-x)*Math.sin(direction)-(v.z-z)*Math.cos(direction))/dt
    if(Math.abs(moved)<Math.abs(v.speed)*.42){
       v.speed*=.12
       if(Math.abs(v.speed)<.1)v.speed=0
    }else v.speed*=Math.exp(-3.6*dt)
    if(Math.hypot(v.x-x,v.z-z)>Math.abs(old)*dt+.18){v.x=x;v.z=z;v.yaw=y0;v.speed=0}
  }
  return hit&&Math.abs(old)>4
}
