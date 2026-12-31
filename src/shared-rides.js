import {packRide} from './ride-state.js'
import {canPull,driverSide,landing,safeToTake} from './takeover-plan.js'
import {driverDoor} from './driver-door.js'
import {refreshVehicle,equipRide} from './vehicles.js'
import {updateWear} from './crash-art.js'
import {dist} from './math.js'
import {discard} from './sculpt.js'
import {firstContact} from './car-body.js'
import {vehicleBlock} from './physics.js'
import {SharedImpacts} from './shared-impacts.js'

// Reserve the very same parking slot on both peers. No packet may put the
// local player inside someone else's car. A transfer starts with the local F
// action, and only the current driver can release an occupied seat.
export class SharedRides{
 constructor(action){
    this.action=action;this.g=action.g
    this.seat=0;this.newUnit=0;this.next=0;this.sent=0;this.seen=0
    this.impacts=new SharedImpacts(this)
 }
 get d(){return this.g.duo}
 board(v){
    this.riding=v
    this.seat++
    if(!v.unit)v.unit=1000+2*(++this.newUnit)+(this.d?.slot||0)
 }
 pack(v){
    if(this.riding!==v)this.board(v)
    return packRide(v,this.seat,safeToTake(this.g)&&!this.action.locked)
 }
 near(){
    const d=this.d
    return d?.connected&&d.actor&&d.peer?.r===String(this.g.plan.index)&&
       performance.now()-d.actor.at<(d.net.viaRelay?4500:2100)
 }
 post(op,data){
    return !!this.d?.connected&&this.d.send({t:'ride',op,c:this.g.plan.index,n:++this.sent,...data})
 }
 target(){
    if(!this.near()||!this.d.actor.root.visible)return null
    const {peer,actor}=this.d,v=actor.v,r=peer.ride,p=this.g.player
    if(!v||!r||r.seat<=0||r.drift||peer.speed!==0||v.type!==peer.type||v.unit!==r.unit||dist(r,v)>.16)return null
    const side=driverSide(p,v)
    return side&&canPull(this.g.space,v,side,p)?{friend:true,v,side,k:r.seat}:null
 }
 ask(q){
    const g=this.g
    const data={id:++this.next,k:q.k,side:q.side}
    this.ticket={...data,owner:false,time:performance.now()}
    g.resetKeys()
    g.note('正在确认驾驶位','等待好友端核对车速和车门位置','car')
    this.d.sendPose(true)
    if(!this.post('ask',data))this.abort(false)
 }
 grant(p){
    const g=this.g,d=this.d,v=g.player.ride
    const {id,k,side}=p
    if(this.action.locked||!v||v!==this.riding||k!==this.seat||!this.near()||d.peer.type||
        !safeToTake(g)||!side||driverSide(d.peer,v)!==side||!canPull(g.space,v,side,d.peer)){
       this.post('deny',{id,k});return
    }
    d.sendPose(true)
    this.ticket={id,k,side,owner:true,time:performance.now()}
    if(!this.post('grant',{id,k})){this.abort(false);return}
    this.begin(v)
 }
 begin(v){
    const g=this.g,d=this.d,a=d.actor,{side,owner}=this.ticket
    a.clearRide();a.root.visible=true;a.name.visible=false
    v.held=true
    if(v.type==='car')v.cab=driverDoor(v)
    this.action.start({net:true,v,side,cab:v.cab,entry:owner?d.peer:g.player,
       driver:owner?g.hero:a.avatar,driverShadow:owner?g.shadow:a.shade,
       taker:owner?a.avatar:g.hero,takerShadow:owner?a.shade:g.shadow})
 }
 receive(p){
    const g=this.g
    if(!Number.isSafeInteger(p.n)||p.n<=this.seen||p.c!==g.plan.index||g.busy)return
    this.seen=p.n
    const {op,id,k}=p
    if(op==='bump'||op==='shift'||op==='scene'||op==='regrow'){this.impacts.receive(p);return}
    if(!Number.isSafeInteger(id)||id<=0||!Number.isSafeInteger(k)||k<=0)return
    if(op==='ask'){this.grant(p);return}
    const t=this.ticket
    if(!t||t.id!==id||t.k!==k)return
    if(op==='cancel'||op==='deny'&&!t.owner){this.abort(false);return}
    const s=this.action.scene
    if(op==='grant'&&!t.owner&&!s){
       const q=this.target()
       if(!q||q.k!==k||q.side!==t.side||!safeToTake(g)||g.player.ride){this.abort();return}
       this.begin(q.v)
    }else if(op==='ready'&&t.owner&&s){
       t.ready=true
       if(s.time>=s.duration)this.finish()
    }else if(op==='commit'&&!t.owner&&t.ready&&s&&s.time>=s.duration)this.take(s)
 }
 finish(){
    const t=this.ticket,s=this.action.scene
    if(!t||!s)return
    const {owner,id,k}=t
    if(!safeToTake(this.g)||owner&&this.g.player.ride!==s.v){this.abort();return}
    // Both animations must finish first. Until the driver commits, either
    // end may safely cancel, including on disconnect or loss of focus.
    if(owner){
       if(!t.ready)return
       if(!this.post('commit',{id,k})){this.abort(false);return}
       const g=this.g,v=s.v,out=landing(v,s.side)
       this.action.end();this.ticket=null
       Object.assign(g.player,out,{ride:null,y:g.space.floor(out.x,out.z),speed:0,vx:0,vy:0,vz:0,grounded:true})
       this.riding=null
       this.reserve(v)
       g.cam.yaw=out.yaw;g.cam.pitch=.13
       g.syncPlayer(0);g.updateCamera(.05)
       g.note('好友接管了'+v.label,'已切换为步行模式','person')
       this.d.sendPose(true)
    }else if(!t.ready){
       t.ready=true
       if(!this.post('ready',{id,k}))this.abort(false)
    }
 }
 take(s){
    const g=this.g,d=this.d,a=d.actor,v=s.v,w=g.world,h=this.slot
    this.action.end();this.ticket=null
    a.clearRide();a.v=null;a.root.visible=false;a.latest=null;a.fresh=true
    w.moving.add(v.root)
    v.home={x:v.x,z:v.z,yaw:v.yaw,type:v.type,color:v.stock}
    if(h&&h.w===w&&h.v.unit===v.unit&&w.cars.includes(h.v)){
       v.home=h.v.home
       w.cars[w.cars.indexOf(h.v)]=v
       if(w.called?.v===h.v)w.called=null
       discard(h.v.root);this.slot=null
    }else this.restore()
    g.mount(v,true)
    g.syncPlayer(0);g.updateCamera(.05)
    d.sendPose(true)
 }
 abort(tell=true){
    const t=this.ticket
    if(!t)return
    this.ticket=null
    const g=this.g
    this.action.end()
    if(this.d.actor)this.d.actor.fresh=true
    if(tell)this.post('cancel',{id:t.id,k:t.k})
    g.syncPlayer(0);g.updateCamera(.05)
    if(g.active)g.note('接管已取消','请确认车辆停稳，且驾驶位一侧有足够空间','car')
 }
 watch(){
    const t=this.ticket
    if(!t)return
    if(performance.now()-t.time>(this.d.net.viaRelay?28000:12000)||!safeToTake(this.g))this.abort()
 }
 reserve(v){
    const g=this.g,w=g.world
    w.crashes.stop(v)
    v.away=true;v.root.visible=false
    this.slot={v,w}
    w.space.setVehicles(w.cars,g.player.ride)
 }
 observe(pose){
    const g=this.g,w=g.world
    if(this.ticket||g.busy||g.sport||g.race||this.d.match||this.d.opening)return
    const r=pose.r===String(g.plan.index)?pose.ride:null
    if(this.slot&&(!r||this.slot.w!==w||r.unit!==this.slot.v.unit||pose.type!==this.slot.v.type))this.restore()
    if(!r?.unit)return
    if(!this.slot){
       const same=v=>v.unit===r.unit&&v.type===pose.type
       let v=w.cars.find(same)
       if(!v&&r.unit<0){
          v=w.roadCars.cars.find(same)
          if(!v||v.held||v.drift)return
          this.action.dismiss(v)
          if(!w.roadCars.detach(v))return
          w.cars.push(v)
       }
       if(!v||v===g.player.ride)return
       this.reserve(v)
    }
    if(!r.drift)this.slot.last={...r,yaw:pose.yaw}
 }
 restore(){
    const slot=this.slot
    if(!slot)return
    this.slot=null
    const {v,w,last}=slot,g=this.g
    this.d.actor?.clearRide()
    if(w!==g.world)return
    if(last){
       const next={...v,x:last.x,z:last.z,yaw:last.yaw}
       const body=vehicleBlock(next)
       if(!firstContact(w.space,body)&&(!g.player.ride||dist(next,g.player)>3.7)){
          v.x=next.x;v.z=next.z;v.yaw=next.yaw
       }
       equipRide(v,g.stage,last.style)
       updateWear(v,last.levels)
    }
    v.away=false;v.root.visible=true;v.speed=0;v.steer=0
    refreshVehicle(v,0)
    w.space.setVehicles(w.cars,g.player.ride)
 }
 clear(){
    this.abort(false);this.restore()
    this.seen=0;this.sent=0;this.impacts.reset()
 }
}
