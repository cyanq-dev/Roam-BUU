import {clamp,wrap} from './math.js'
import {pointInside} from './outlines.js'

// SI units everywhere except the two displays. Do not raise reverse speed
// when changing the forward limit.
export const CAR_KMH=120
export const CAR_LIMIT=CAR_KMH/3.6
export const CAR_REVERSE=8.325
// Half-width, half-length and roof from the four vehicle meshes. Mirrors and
// the shadow are cosmetic. Include the splitter and the roof box.
const shells=[
 [.91,2.18,1.52],[.95,2.23,1.56],[.91,2.18,1.81],[.945,2.24,1.63]
]
export function carBody(v,kit=v.carKit){
 const [hw,hd,h]=shells[kit]||shells[0]
 const c=Math.cos(v.yaw||0),s=-Math.sin(v.yaw||0)
 return {x:v.x,z:v.z,hw,hd,w:2*hw,d:2*hd,h:h+.056,bottom:.132,
    ex:Math.abs(c)*hw+Math.abs(s)*hd,ez:Math.abs(s)*hw+Math.abs(c)*hd,
    angle:-(v.yaw||0),c,s,tag:'vehicle',v}
}
const touch=(out,depth,nx,nz,b)=>{
 if(depth<=1e-7||depth<=out.depth)return
 out.depth=depth;out.x=nx;out.z=nz;out.block=b
}
// Separating axes of both oriented rectangles. Choose the shallowest
// translation for this pair, then the most intrusive contact in the scene.
export function boxContact(a,b,hit,owner=b){
 const x=a.x-b.x,z=a.z-b.z
 if(Math.abs(x)>=a.ex+b.ex||Math.abs(z)>=a.ez+b.ez)return
 const parallel=Math.abs(a.c*b.c+a.s*b.s),cross=Math.abs(a.c*b.s-a.s*b.c)
 const ax=x*a.c-z*a.s,az=x*a.s+z*a.c,bx=x*b.c-z*b.s,bz=x*b.s+z*b.c
 let d=a.hw+b.hw*parallel+b.hd*cross-Math.abs(ax)
 if(d<=hit.depth)return
 let nx=a.c,nz=-a.s,t=ax
 const da=a.hd+b.hd*parallel+b.hw*cross-Math.abs(az)
 if(da<=hit.depth)return
 if(da<d){d=da;nx=a.s;nz=a.c;t=az}
 const db=b.hw+a.hw*parallel+a.hd*cross-Math.abs(bx)
 if(db<=hit.depth)return
 if(db<d-1e-8){d=db;nx=b.c;nz=-b.s;t=bx}
 const dc=b.hd+a.hd*parallel+a.hw*cross-Math.abs(bz)
 if(dc<=hit.depth)return
 if(dc<d-1e-8){d=dc;nx=b.s;nz=b.c;t=bz}
 touch(hit,d,t<0?-nx:nx,t<0?-nz:nz,owner)
}
export function footprintOverlap(a,b){
 const hit={depth:0}
 boxContact(a,b,hit)
 return hit.depth?hit:null
}
// A round trunk touches the closest point of the bumper, not the crown
// or the corners of the square used for the spatial index.
function trunk(a,b,hit){
 const r=b.radius,x=a.x-b.x,z=a.z-b.z
 const u=x*a.c-z*a.s,v=x*a.s+z*a.c
 const dx=u-clamp(u,-a.hw,a.hw),dz=v-clamp(v,-a.hd,a.hd)
 const d=dx*dx+dz*dz
 if(d>=r*r)return
 if(d>1e-12){
    const len=Math.sqrt(d)
    touch(hit,r-len,(dx*a.c+dz*a.s)/len,(dz*a.c-dx*a.s)/len,b)
 }else if(a.hw-Math.abs(u)<a.hd-Math.abs(v)){
    const sign=u<0?-1:1
    touch(hit,a.hw+r-Math.abs(u),sign*a.c,-sign*a.s,b)
 }else{
    const sign=v<0?-1:1
    touch(hit,a.hd+r-Math.abs(v),sign*a.s,sign*a.c,b)
 }
}
function contact(a,b,hit){
 if(a.v===b.v&&a.v||a.bottom>=b.h||a.h<=b.bottom||Math.abs(a.x-b.x)>=a.ex+b.ex||Math.abs(a.z-b.z)>=a.ez+b.ez)return
 if(b.radius){trunk(a,b,hit);return}
 if(!b.ring){boxContact(a,b,hit);return}
 // Test the actual boundary edges of concave footprints. A courtyard,
 // passage or overhanging storey must not turn into a solid bounding box.
 for(const edge of b.edges)boxContact(a,edge,hit,b)
 if(!pointInside(b.ring,a.x,a.z))return
 // Invalid spawn or displaced car inside a wall. Use its nearest real edge.
 let closest,dist=Infinity
 for(const e of b.edges){
    const x=a.x-e.x,z=a.z-e.z
    const u=Math.max(0,Math.abs(x*e.c-z*e.s)-e.hw),v=x*e.s+z*e.c
    if(u*u+v*v<dist){dist=u*u+v*v;closest=e}
 }
 if(!closest)return
 const {s,c}=closest
 const support=Math.abs(a.c*s-a.s*c)*a.hw+Math.abs(a.s*s+a.c*c)*a.hd
 touch(hit,support+Math.sqrt(dist),s,c,b)
}
const border={tag:'edge'}
export function firstContact(space,a,dynamic=true,roads=true,inBounds=true){
 const h={depth:0,x:0,z:0,block:null},p=space.bounds
 if(inBounds){
    touch(h,p.x-p.w*.5+a.ex-a.x,1,0,border)
    touch(h,a.x+a.ex-p.x-p.w*.5,-1,0,border)
    touch(h,p.z-p.d*.5+a.ez-a.z,0,1,border)
    touch(h,a.z+a.ez-p.z-p.d*.5,0,-1,border)
 }
 space.near(a.x,a.z,Math.max(a.ex,a.ez),b=>{contact(a,b,h)},dynamic)
 for(const b of space.barriers)contact(a,b,h)
 if(roads&&dynamic)for(const b of space.traffic)contact(a,b,h)
 return h.depth?h:null
}
export function carFits(space,pose,kit=0,dynamic=true){
 return !firstContact(space,carBody(pose,kit),dynamic)
}
// Sweep translation AND the angular travel of all four corners. Resolve the
// normal component, not the tangential one. A shallow scrape can slide; a
// square impact stops immediately and reversing is possible on the next tick.
export function moveCar(space,v,dx,dz,fromYaw){
 const turn=wrap(v.yaw-fromYaw),length=Math.hypot(dx,dz)
 // A stationary car must not creep when receiving a slightly overlapping
 // pose from a lighter rider. Only a validated heavy impulse can move it.
 if(!length&&!turn){v.contact=null;return false}
 const count=Math.max(1,Math.ceil((length+Math.abs(turn)*2.46)/.105))
 const sx=dx/count,sz=dz/count,da=turn/count
 const speed=Math.abs(v.speed),sign=Math.sign(v.speed)||1
 v.yaw=fromYaw
 let hit=false,angle=0,hitTag=null,normalX=0,normalZ=0,block=null
 for(let i=0;i<count;i++){
    const x=v.x,z=v.z,yaw=v.yaw
    v.x+=sx;v.z+=sz;v.yaw+=da
    const a=carBody(v)
    let h=firstContact(space,a),steps=0
    if(!h)continue
    hit=true
    while(h&&steps++<6){
       const incidence=length>1e-7?clamp(-(dx*h.x+dz*h.z)/length,0,1):0
       if(!hitTag||incidence>angle){angle=incidence;hitTag=h.block.tag;normalX=h.x;normalZ=h.z;block=h.block}
       // A late network sample can put another car deep inside the box.
       // Never allow a remote pose to teleport the local driver.
       if(h.depth>.19)break
       a.x+=h.x*(h.depth+.0003);a.z+=h.z*(h.depth+.0003)
       h=firstContact(space,a)
    }
    if(h||Math.hypot(a.x-x,a.z-z)>Math.hypot(sx,sz)+.049){
       v.x=x;v.z=z;v.yaw=yaw
       // Permit leaving an overlapping start if it reduces the overlap.
       const prev=firstContact(space,carBody(v))
       if(prev){
          v.x=x+sx;v.z=z+sz
          const next=firstContact(space,carBody(v))
          // A side-by-side overlap may initially have the same depth while
          // separating along the long axis (e.g. two players at one spawn).
          const other=prev.block
          const separating=other.v&&other===next?.block&&next.depth<=prev.depth+1e-7&&
             (x-other.x)*sx+(z-other.z)*sz>=-1e-8
          if(!next||next.depth<prev.depth-1e-7||separating){if(i===0){hit=false;angle=0;hitTag=null}continue}
          v.x=x;v.z=z
       }
       angle=1;break
    }
    v.x=a.x;v.z=a.z
    if(angle>.79)break
 }
 v.contact=null
 if(!hit)return false
 const impact=speed*angle
 if(angle>.79||speed<.35&&angle>.24)v.speed=0
 else v.speed=sign*speed*Math.max(.12,1-angle*angle*.95)
 v.braking=angle>.32||v.braking
 const shell=carBody(v),across=normalX*shell.c-normalZ*shell.s,along=normalX*shell.s+normalZ*shell.c
 const u=-shell.hw*clamp(across*2,-1,1),w=-shell.hd*clamp(along*2,-1,1)
 v.contact={tag:hitTag,impact,angle,normalX,normalZ,block,x:v.x+u*shell.c+w*shell.s,z:v.z-u*shell.s+w*shell.c}
 return impact>3.6
}
