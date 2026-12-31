import {clamp,dist} from './math.js'
import {response} from './crash-physics.js'
import {CAR_LIMIT} from './car-body.js'
import {wallPoint} from './crashes.js'

const number=n=>Math.round(n*1000)/1000
const encode=h=>({nx:number(h.normalX),nz:number(h.normalZ),x:number(h.x),z:number(h.z),force:number(h.impact)})
const limits={car:CAR_LIMIT,scooter:13.6,bicycle:8.2}

// Only transmit the contact. Both ends derive damage, launch speed, spin
// and flight from the same rules. Never accept a destination or health value
// from a remote impact packet.
export function checkImpact(p,peer){
 if(!peer||!Object.hasOwn(limits,peer.type)||!peer.ride||peer.ride.drift)return false
 if(![p.nx,p.nz,p.x,p.z,p.force].every(Number.isFinite)||p.force<1.24||
    p.force>limits[peer.type]+.002||Math.abs(Math.hypot(p.nx,p.nz)-1)>.01)return false
 return dist(peer.ride,p)<(peer.type==='car'?3.3:1.94)
}

export class SharedImpacts{
 constructor(link){this.link=link;this.reset()}
 reset(){this.history=[];this.out=-Infinity}
 send(op,h,extras){
    const link=this.link
    if(!link.d?.connected||!link.g.player.ride||link.g.t-this.out<.32)return
    this.out=link.g.t
    // A reliable pose keeps the hit and its originating car together even
    // when a tunnel is dropping or coalescing the fast movement channel.
    link.d.sendPose(true)
    link.post(op,{...encode(h),...extras})
 }
 bump(h){
    const r=this.link.d?.peer?.ride
    if(r&&!r.drift)this.send('bump',h,{unit:r.unit,k:Math.abs(r.seat)})
 }
 shift(v,h){
    if(v.unit)this.send('shift',h,{unit:v.unit})
 }
 scenery(block,h){
    if(!this.link.d?.connected)return
    const i=this.link.g.space.blocks.indexOf(block)
    if(i>=0)this.send('scene',h,{i,kind:block.tag})
 }
 replant(block){
    const {g,d}=this.link
    if(!d?.connected)return
    const i=g.space.blocks.indexOf(block)
    if(i<0)return
    d.sendPose(true)
    this.link.post('regrow',{i,x:number(block.x),z:number(block.z)})
 }
 receive(p){
    const link=this.link,{g,d}=link,peer=d.peer
    if(p.op==='regrow'){
       if(!link.near()||peer.type||g.room||g.busy||d.match||d.opening||
          !Number.isSafeInteger(p.i)||![p.x,p.z,peer.x,peer.z].every(Number.isFinite))return
       const b=g.world.space.blocks[p.i]
       if(!b?.broken||b.tag!=='tree'||b.treeIndex<0||dist(b,p)>.003||dist(b,peer)>3.86)return
       g.world.crashes.plots.receive(g,b)
       return
    }
    if(!link.near()||g.room||g.inPhoto||g.sport||g.hoops||g.race||g.flying||g.busy||
        g.takeover.locked||d.match||d.opening||d.pending||!checkImpact(p,peer))return
    const now=performance.now()
    // Reliable delivery may batch several distinct collisions in one frame.
    // Rate limit a burst, not two legitimate hits on different objects.
    this.history=this.history.filter(v=>now-v.at<1000)
    const key=p.op==='scene'?'s'+p.i:'v'+p.unit
    if(this.history.length>=6||this.history.some(v=>key===v.key&&now-v.at<105))return
    const w=g.world,{nx,nz,force}=p,crashes=w.crashes
    if(p.op==='scene'){
       if(!Number.isSafeInteger(p.i)||p.i<0)return
       const b=w.space.blocks[p.i]
       if(!b||b.tag!==p.kind||b.broken)return
       const h={x:p.x,z:p.z,normalX:nx,normalZ:nz,impact:force}
       if(b.tag==='building'){
          const at=wallPoint(b,h)
          if(!at||dist(at,p)>1.08)return
       }else if(b.tag!=='tree'||dist(b,p)>1.32)return
       this.history.push({key,at:now})
       crashes.scenery(b,h)
       if(dist(g.player,p)<56)crashes.spray(h,nx,nz,b.tag,clamp(force/24,.15,1))
       return
    }
    if(!Number.isSafeInteger(p.unit)||!p.unit)return
    let v
    if(p.op==='bump'){
       v=g.player.ride
       if(!v||!g.active||v!==link.riding||p.k!==link.seat||v.unit!==p.unit)return
    }else if(p.op==='shift'){
       const match=o=>o.unit===p.unit
       v=w.cars.find(match)||w.roadCars.cars.find(match)
       if(!v||v===g.player.ride||v.away)return
    }else return
    if(v.drift||v.held||dist(v,p)>(v.type==='car'?3.19:1.91))return
    const twist=clamp((v.x-p.x)*nz-(v.z-p.z)*nx,-1,1)
    const impulse=response(peer.type,v.type,force)
    if(crashes.push(g,v,impulse,nx,nz,twist))this.history.push({key,at:now})
 }
}
