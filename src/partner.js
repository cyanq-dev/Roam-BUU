import * as T from 'three'
import {student,shadowShape} from './people.js'
import {tag} from './play-art.js'
import {spawnVehicle,refreshVehicle} from './vehicles.js'
import {group,discard} from './sculpt.js'
import {dist,aim,walk,clamp,wrap} from './math.js'
import {rides,styleOf} from './style-book.js'
import {lists} from './directory.js'
import {vehicleBlock} from './physics.js'
import {CAR_LIMIT} from './car-body.js'
import {readRide} from './ride-state.js'
import {tracking,projectSample} from './motion-buffer.js'
import {updateWear} from './crash-art.js'

const quant=n=>Math.round(n*1000)
const bones=a=>[a.root,a.hips,a.chest,a.head,...a.limbs.flatMap(l=>[l.arm,l.fore,l.wrist,l.thigh,l.shin,l.foot])]
export function nickname(input){
 return (typeof input==='string'?Array.from(input.normalize('NFKC').replace(/[^\p{L}\p{N} _·.-]/gu,'')).slice(0,10).join('').trim():'')||'同学'
}
export function place(g){
 const r=g.room
 if(!r)return String(g.plan.index)
 const d=r.door
 // Separate identical room layouts. All entrances to 7A and all floors of
 // the continuous library interior lead into a single 3D space per level.
 const id=d?.roomPlan||(d?.x+','+d?.z)
 return [g.plan.index,id,r.doorDirectory?'':d?.page,r.floor||r.parent?.level,r.parent?.number].join('|').slice(0,90)
}
// Joint rotations (local quaternions) preserve the existing uppercut, sitting,
// pedal and gesture animations without shipping a video feed or a camera image.
export function snapshot(g){
 const p=g.player,a=g.hero,v=p.ride,arr=[quant(a.root.position.x),quant(a.root.position.y),quant(a.root.position.z),quant(p.yaw),quant(p.speed),
    v?rides.indexOf(v.type)+1:0,quant(v?.steer||0),quant(a.hips.position.x),quant(a.hips.position.y),quant(a.hips.position.z),
    a.backpack.visible?1:0,a.limbs[0].wrist.fist.visible?1:0,a.limbs[1].wrist.fist.visible?1:0]
 for(const joint of bones(a)){
    const q=joint.quaternion
    arr.push(quant(q.x),quant(q.y),quant(q.z),quant(q.w))
 }
 // A collision can send a reliable pose from inside the movement step,
 // before syncPlayer updates the otherwise invisible driver's root.
 if(v?.type==='car'){
    arr[0]=quant(v.x);arr[2]=quant(v.z);arr[3]=quant(v.yaw);arr[4]=quant(Math.abs(v.speed))
 }
 const r=g.room,d=r?.door
 const entry=r?g.world.g.doors.findIndex(t=>t.x===d.x&&t.z===d.z):-1
 return {r:place(g),p:arr,ride:v?g.takeover?.link?.pack(v):undefined,door:entry<0?undefined:[entry,d.page??-1,r.floor||r.parent?.level||0,r.parent?.number||0]}
}
export function readPose(packet){
 const a=packet?.p
 if(!Array.isArray(a)||a.length!==77||typeof packet.r!=='string'||packet.r.length>90||
    a.some((n,i)=>!Number.isInteger(n)||Math.abs(n)>(i<3?5000000:i<5?99000:i<10?4400:1100))||
    a[5]<0||a[5]>3)return null
 const loc=packet.door
 const door=Array.isArray(loc)&&loc.length===4&&loc.every(n=>Number.isInteger(n)&&n>=-1&&n<=9999)?loc:null
 const ride=a[5]&&packet.ride?readRide(packet.ride,a[0]/1000,a[2]/1000):null
 return {door,ride,ms:Number.isSafeInteger(packet.ms)&&packet.ms>=0?packet.ms:null,x:a[0]/1000,y:a[1]/1000,z:a[2]/1000,yaw:a[3]/1000,speed:rides[a[5]-1]==='car'?clamp(a[4]/1000,0,CAR_LIMIT):a[4]/1000,type:rides[a[5]-1]||'',steer:a[6]/1000,a,r:packet.r}
}
const qt=new T.Quaternion()
export class Partner{
 constructor(g,name,style){
    this.g=g;this.root=group(g.stage.scene);this.root.visible=false
    this.style=styleOf(style)
    const a=this.avatar=student({hero:true,style:this.style})
    this.bones=bones(a)
    this.shade=shadowShape(1.22,.8,.64)
    this.root.add(a.root,this.shade)
    this.name=tag(this.root,nickname(name),'#61f4db',1.23,.086)
    this.fresh=true
 }
 dressRide(data){
    const info=data.ride,paint=info?.style||this.style[data.type],stock=info?.stock??0x15877a
    if((this.v?.type||'')===data.type&&(!this.v||this.v.stock===stock&&this.v.paint===JSON.stringify(paint)))return
    if(this.v)discard(this.v.root)
    this.v=null
    if(data.type){
       this.v=spawnVehicle({type:data.type,x:data.x,z:data.z,yaw:data.yaw,color:stock},this.root,this.g.stage,false,paint)
    }
 }
 push(p){
    const old=this.latest
    this.velocity=tracking(old,p)
    if(!this.velocity&&(!old||old.r!==p.r||old.type!==p.type||dist(p,old)>4.6||old.ride?.unit!==p.ride?.unit))this.fresh=true
    this.latest=p
    this.at=performance.now()
 }
 clearRide(){
    if(this.peerSpace?.guest?.v===this.v&&this.peerSpace)this.peerSpace.guest=null
    this.peerSpace=null
 }
 tick(dt,suppress=false){
    this.clearRide()
    const g=this.g,link=g.duo?.match?.play
    const d=this.latest&&link?.remotePosition?link.remotePosition(this.latest):this.latest
    if(!d||d.hideCar||suppress||place(g)!==d.r||performance.now()-this.at>4500){
       this.root.visible=false;this.fresh=true;return
    }
    const show=dist(d,g.focus)<172||g.flying||g.duo?.passenger?.session
    this.root.visible=!!show
    if(!show){this.fresh=true;return}
    this.dressRide(d)
    const a=this.avatar,v=this.v,blend=this.fresh||link?.remotePosition?1:1-Math.exp(-21*dt)
    this.fresh=false
    const z=a.root.position
    let x=d.x,yz=d.z
    const lead=!link&&!g.room&&!g.takeover.locked?projectSample(this.velocity,(performance.now()-this.at)/1000):0
    if(lead){
       const point={x:x+this.velocity.vx*lead,z:yz+this.velocity.vz*lead,y:d.y+.8}
       const amount=g.space.probe({x,y:d.y+.8,z:yz},point,v?.type==='car'?.78:.235,false)
       x+=(point.x-x)*amount;yz+=(point.z-yz)*amount
    }
    z.x+=(x-z.x)*blend;z.y+=(d.y-z.y)*blend;z.z+=(yz-z.z)*blend
    for(let i=0;i<this.bones.length;i++){
       const offset=13+i*4
       this.bones[i].quaternion.slerp(qt.fromArray(d.a,offset).normalize(),blend)
    }
    for(let j=0;j<3;j++)a.hips.position.setComponent(j,d.a[7+j]/1000)
    a.backpack.visible=!!d.a[10]&&!a.noPack
    for(const [i,l] of a.limbs.entries()){
      l.wrist.fist.visible=!!d.a[11+i];l.wrist.relaxed.visible=!l.wrist.fist.visible
    }
    a.root.visible=d.type!=='car'
    this.shade.visible=!v
    if(v){
       const info=link?.remotePosition?null:d.ride
       if(info){v.unit=info.unit;updateWear(v,info.levels)}
       Object.assign(v,{x:z.x+(info?info.x-d.x:0),z:z.z+(info?info.z-d.z:0),speed:d.speed,steer:d.steer})
       v.yaw+=wrap(d.yaw-v.yaw)*blend
       const vel=this.velocity
       v.signedSpeed=vel&&vel.vx*Math.sin(d.yaw)-vel.vz*Math.cos(d.yaw)<-.18?-d.speed:d.speed
       refreshVehicle(v,dt);v.root.position.y=z.y
       if(info?.drift){
          const k=info.drift
          v.root.position.y=k.height;v.root.rotation.set(k.pitch,-v.yaw,k.roll,'YXZ')
       }
       if(!g.sport&&!g.room&&Math.abs(z.y-.06)<.7&&performance.now()-this.at<(g.duo?.net?.viaRelay?1750:1000)){
          this.peerSpace=g.space
          g.space.guest=vehicleBlock(v)
       }
    }else this.shade.position.set(z.x,g.space.floor(z.x,z.z,z.y)+.018,z.z)
    this.name.visible=!g.inPhoto&&dist(g.player,d)>.58
    if(this.name.visible)this.name.face(g.stage.camera,z.x,z.y+(v?.type==='car'?1.94:2.04),z.z)
 }
 dispose(){this.clearRide();discard(this.root)}
}
// Look up the destination in our own campus. A message can never open an
// interior. Only the local player's explicit Meet button can change rooms.
export function rendezvous(g,p,guide=false){
 if(!p||g.sport||g.hoops||g.race||g.push||g.room?.match||g.job)return false
 const campus=String(g.plan.index),outside=p.r===campus
 if(!outside&&!p.r.startsWith(campus+'|'))return false
 const [idx,page,floor,number]=p.door||[]
 const d=g.world.g.doors[idx]
 if(guide){
    const goal=outside?p:d
    if(!goal||!Number.isFinite(goal.x)||!Number.isFinite(goal.z))return false
    g.setDestination({x:goal.x,z:goal.z,name:outside?g.duo.peerName+' 的位置':'好友所在建筑入口'})
    return true
 }
 if(p.r!==place(g)){
    if(outside){
       if(g.room)g.leaveRoom(false,true)
    }else{
       if(!d||floor<0||floor>5||(floor&&d.roomPlan!=='07A'))return false
       const item=lists[d.directory]?.cards?.[page]
       if(d.directory&&!item)return false
       g.teleport({...d,y:d.floor,yaw:wrap(Math.PI-(d.angle||0))})
       if(item){
          const [level,title,,kind,area]=item
          g.enterSpace({...d,kind,level,title,area,page})
       }else g.enterSpace(d)
       if(floor&&g.room?.floor&&g.room.floor!==floor)g.changeFloor(floor,{key:'m'})
       if(floor&&number){
          const room=g.room?.g.stations.find(s=>s.kind==='classroom'&&s.number===number)
          if(room)g.nextRoom(room)
       }
    }
 }
 return meet(g,p)
}
// Find a legal position alongside the other player. The peer cannot provide
// arbitrary teleport coordinates or move us into a different indoor scene.
export function meet(g,p){
 if(!p||p.r!==place(g)||g.sport||g.hoops||g.race||g.push||g.room?.match)return false
 const floor=g.space.floor(p.x,p.z,p.y)
 if(!Number.isFinite(floor)||Math.abs(p.y-floor)>3.5)return false
 const lim=g.plan.bounds
 if(!g.room&&(Math.abs(lim.x-p.x)>lim.w/2||Math.abs(lim.z-p.z)>lim.d/2))return false
 for(const a of [1.57,-1.57,2.5,-2.5,3.14,0,.75,-.75]){
   const q=walk(p,p.yaw+a,p.type==='car'?3.6:2.16)
   if(!g.space.free(q,.49)||Math.abs(g.space.floor(q.x,q.z,p.y)-floor)>.7)continue
   q.y=floor;q.yaw=p.yaw
   if(!g.room)g.teleport(q)
   else{
      g.life.cancel(true)
      Object.assign(g.player,q,{speed:0,vx:0,vy:0,vz:0})
      g.cam.yaw=p.yaw
      g.syncPlayer(0);g.updateCamera(.05)
   }
   return true
 }
 return false
}
export function friendArrow(g,p){
 if(!p||p.r!==place(g))return '不同楼层'
 const angle=wrap(aim(g.player,p)-g.cam.yaw)
 return ['↑','↗','→','↘','↓','↙','←','↖'][Math.round(angle*4/Math.PI+8)%8]+' '+Math.round(dist(g.player,p))+' m'
}
