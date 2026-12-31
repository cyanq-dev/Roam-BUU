import {aim,dist,wrap,clamp} from './math.js'
import {beside,safeToTake} from './takeover-plan.js'
import {pose} from './people.js'
import {reach} from './poses.js'
import {Sculpt} from './sculpt.js'

const now=()=>performance.now()
const seatName=v=>v.type==='car'?'副驾驶':v.type==='scooter'?'电动车后座':'自行车后座'
const frameOK=(g,d)=>d.connected&&!g.busy&&!g.room&&!g.sport&&!g.race&&!g.hoops&&!g.push&&!g.flying&&
 !g.takeover.locked&&!d.opening&&!d.match&&d.peer?.r===String(g.plan.index)
export function inReach(space,p,v){
 if(!p||!v||v.speed!==0||v.drift||v.held||dist(p,v)>(v.type==='car'?4.14:2.96)||
     !Number.isFinite(p.y)||Math.abs(p.y-.061)>.4)return false
 const a={x:p.x,y:p.y+.98,z:p.z},b={x:v.x,y:1.04,z:v.z}
 return space.probe(a,b,.12,false)>.996
}
export function getOffSpot(space,v){
   const car=v.type==='car'
   for(const s of [1,-1]){
     for(const z of car?[.14,-.48,1.22,-1.31]:[.42,-.36,.82]){
       const pt=beside(v,s*(car?1.77:1.13),z)
       const h=space.floor(pt.x,pt.z,.062)
       if(Math.abs(h-.062)<.28&&space.free(pt,.4)&&space.probe({...v,y:1},{...pt,y:1},.14,false)>.995)
         return {...pt,y:h,yaw:aim(pt,v)}
     }
   }
   const pt=space.place(beside(v,0,car?3.2:1.95),.45)
   return {...pt,y:space.floor(pt.x,pt.z,.06),yaw:aim(pt,v)}
}
function perch(v){
 if(v.pillion)return v.pillion
 const s=new Sculpt(0),bike=v.type==='bicycle',h=bike?.79:.77
 s.box(0,h,.59,bike?.307:.385,.083,.48,0x202a30,.036)
 for(const side of [-1,1]){
   s.rod(.096*side,h-.03,.7,.109*side,.35,.53,.021,0x66737e)
   s.rod(.095*side,h-.05,.39,.084*side,.34,.51,.019,0x66737e)
   s.rod(side*.145,.32,.46,side*.344,.32,.46,.034,0x343f49)
 }
 v.pillion=s.finish(v.root)
 return v.pillion
}
function seated(a,v,driver,inside){
 const car=v.type==='car'
 const r=a.root
 r.visible=!car||inside
 if(!r.visible)return
 pose(a,0,0,0,'ride')
 a.backpack.visible=false
 r.position.copy(v.root.position)
 r.rotation.copy(v.root.rotation)
 if(car){
   r.translateX(driver?-.348:.348)
   r.translateZ(driver?.047:.257)
   a.hips.position.y=.552
   a.chest.rotation.x=driver?-.035:.075
   a.head.rotation.y=driver?-v.steer*.28:0
 }else{
   perch(v).visible=true
   r.translateZ(.605)
   a.hips.position.y=v.type==='bicycle'?.943:.927
   a.chest.rotation.x=-.067
 }
 for(const {s,arm,fore,thigh,shin,foot} of a.limbs){
    thigh.rotation.set(car?1.69:1.17,0,s*(car?.077:.425))
    shin.rotation.set(car?-1.16:-1.94,0,0)
    foot.rotation.x=car?-.31:.66
    arm.rotation.set(driver?.954:car?.185:.54,0,s*(car?.085:.207))
    fore.rotation.x=driver?.93:car?1.1:.85
    if(driver){
       const angle=-v.steer*.98,dy=s*.178*Math.sin(angle)
       const dx=s*.178*Math.cos(angle)
       reach(a.limbs[s>0?1:0],dx,.345+dy*.943,-.471-dy*.332,1,.48)
    }
 }
}

// Ownership stays entirely with the driver. Boarding needs both a local key
// press and a confirmation for the exact vehicle, seat generation and campus.
export class Passenger{
 constructor(duo){this.d=duo;this.g=duo.g;this.seq=0;this.seen=0}
 get aboard(){return this.session?.role==='rider'}
 get carrying(){return this.session?.role==='driver'}
 get vehicle(){return this.aboard?this.d.actor?.v:null}
 get label(){return this.session?.label||''}
 post(op,h){
   return this.d.send({t:'seat',op,c:h.c,id:h.id,unit:h.unit,k:h.k,receipt:1})
 }
 target(reserved=0){
    const {d,g}=this,a=d.actor,v=a?.v,r=d.peer?.ride
    if(!frameOK(g,d)||this.session||this.waiting||!safeToTake(g)||g.player.ride||g.job||g.skills.current||
       !a?.root.visible||!g.takeover.link.near()||!v||!r||(r.seat<1&&(!reserved||r.seat!==-reserved))||r.drift||r.unit!==v.unit||
       d.peer.speed!==0||dist(v,r)>.26||!inReach(g.space,g.player,v))return null
    return {v,r}
 }
 prompt(){
   const q=this.target()
   return q?{key:'E',type:'rideAlong',text:'坐上'+seatName(q.v)}:null
 }
 request(){
   const q=this.target()
   if(!q)return false
   const {d,g}=this
   const h={id:++this.seq,c:g.plan.index,k:q.r.seat,unit:q.r.unit,at:now()}
   this.waiting=h;g.resetKeys();d.sendPose(true)
   if(!this.post('ask',h)){this.waiting=null;return false}
   g.note('正在等好友停车确认',seatName(q.v),'friends')
   return true
 }
 receive(p){
    const {g,d}=this
    if(!d.connected||p.c!==g.plan.index||![p.id,p.unit,p.k].every(Number.isSafeInteger)||p.id<1||p.k<1||
       p.id>2147483647||p.unit< -3||p.unit>1e7)return
    const matches=h=>h&&p.id===h.id&&p.k===h.k&&p.unit===h.unit&&p.c===h.c
    if(p.op==='ask'){
       if(p.id<=this.seen)return
       this.seen=p.id
       const v=g.player.ride,link=g.takeover.link
       if(!frameOK(g,d)||!safeToTake(g)||this.session||!link.near()||!v||v!==link.riding||p.k!==link.seat||
          v.unit!==p.unit||d.peer.type||!inReach(g.space,d.peer,v)){
          this.post('reject',p);return
       }
       const h={id:p.id,unit:p.unit,k:p.k,c:p.c,role:'driver',at:now(),v,label:seatName(v)}
       // Refresh the exact car and seat before a grant, even if parked.
       d.sendPose(true)
       if(this.post('grant',h))this.session=h
       return
    }
    if(p.op==='grant'){
       if(!matches(this.waiting)){
         if(!matches(this.session))this.post('exit',p)
         return
       }
       this.waiting=null
       // An unordered pose can already show this very seat as reserved.
       // Only the matching reliable grant may use the negative seat number.
       const q=this.target(p.k)
       if(!q||Math.abs(q.r.seat)!==p.k||q.r.unit!==p.unit||!this.post('ready',p)){
          this.post('exit',p);g.note('未能搭上车','等好友停稳后再试','friends');return
       }
       this.session={role:'rider',ok:p.receipt!==1,id:p.id,unit:p.unit,c:p.c,k:p.k,label:seatName(q.v),at:now()}
       g.life.cancel(true);g.skills.reset();g.resetKeys();g.nav(null)
       g.cam.yaw=q.v.yaw;g.cam.pitch=.105;g.cam.lockedUntil=0
       d.actor.clearRide();this.follow(0)
       // A 2.0 driver has no final seat receipt. New drivers confirm the
       // exact session before the rider earns the shared achievement.
       if(this.session.ok)this.confirmRider()
       else g.note('正在确认同乘',this.label,'friends')
       return
    }
    if(p.op==='reject'&&matches(this.waiting)){this.waiting=null;g.note('好友暂时无法搭载','双方都在室外，车辆完全停稳后再试','car');return}
    const h=this.session
    if(!matches(h))return
    if(p.op==='ready'&&this.carrying&&!h.ok){
       if(!frameOK(g,d)||g.player.ride!==h.v||h.v.speed!==0||h.v.drift||d.peer.type||
          g.takeover.link.seat!==h.k||h.v.unit!==h.unit){this.leave();return}
       d.sendPose(true)
       if(p.receipt===1&&!this.post('seated',h)){this.leave();return}
       h.ok=true;g.honors?.add('pillion');g.note('好友坐上了'+h.label,'可以出发了','friends')
    }
    if(p.op==='seated'&&this.aboard&&!h.ok){
       const r=d.peer?.ride
       if(!frameOK(g,d)||r?.unit!==h.unit||Math.abs(r.seat)!==h.k){this.leave();return}
       h.ok=true;this.confirmRider()
    }
    if(p.op==='stop'&&this.carrying)g.note('好友想下车','请在空地停稳','friends')
    if(p.op==='exit')this.leave(false,true)
 }
 confirmRider(){
    const g=this.g
    g.honors?.add('pillion')
    g.note('已坐上'+this.label,g.ui.touch?'滑动转向 · 停车后点下车':'V 切换视角 · 停车后 F 下车','friends')
 }
 dismount(){
    const h=this.session,v=this.vehicle
    if(!this.aboard)return
    if(v&&(v.speed!==0||this.d.peer?.ride?.drift)){
       if(!h.stop||now()-h.stop>3000){this.post('stop',h);h.stop=now()}
       this.g.note('已提醒好友停车','等车停稳再下车','friends')
       return
    }
    this.leave(true,true)
 }
 leave(notify=true,message=false){
    const {g,d}=this,h=this.session||this.waiting
    if(!h)return
    if(notify&&d.connected)this.post('exit',h)
    const rider=this.aboard,v=rider?this.vehicle:h.v
    this.session=this.waiting=null
    if(v?.pillion)v.pillion.visible=false
    if(v?.root&&rider)v.root.visible=true
    if(d.actor){d.actor.fresh=true;d.actor.name.visible=true}
    if(rider){
       const ref=h.last||v
       const p=g.player
       if(ref&&h.c===g.plan.index&&!g.room)Object.assign(p,getOffSpot(g.space,ref))
       Object.assign(p,{vx:0,vy:0,vz:0,speed:0,grounded:true,duck:false})
       g.cam.pitch=.125;g.resetKeys()
       if(!g.busy){g.syncPlayer(0);g.updateCamera(.06)}
    }
    if(message&&h.role)g.note(rider?'已下车':'好友已下车','','friends')
 }
 watch(){
    const {g,d}=this,h=this.session||this.waiting
    if(!h)return
    const t=now(),timeout=d.net.viaRelay?16000:4800
    if(!frameOK(g,d)||!h.ok&&t-h.at>timeout||this.carrying&&
      (g.player.ride!==h.v||d.peer.type)){
        this.leave(true,true);return
    }
    if(!this.aboard)return
    const r=d.peer.ride,b=g.plan.bounds
    if(!r||r.unit!==h.unit||Math.abs(r.seat)!==h.k||Math.abs(r.x-b.x)>b.w/2||Math.abs(r.z-b.z)>b.d/2){
        this.leave(true,true);return
    }
    // On a long local frame, the next animation tick may run before queued
    // network messages. Give that same seat one short window to catch up.
    if(t-d.actor.at>timeout){
       if(!h.graceUntil)h.graceUntil=t+1600
       if(t>=h.graceUntil){this.leave(true,true);return}
    }else h.graceUntil=0
    if(this.vehicle?.unit===h.unit)d.actor.clearRide()
 }
 follow(dt){
   const v=this.vehicle,g=this.g,h=this.session
   if(!v||!h||v.unit!==h.unit)return
   const seat=beside(v,v.type==='car'?.349:0,v.type==='car'?.104:.605)
   Object.assign(g.player,seat,{y:.062,yaw:v.yaw,speed:Math.abs(v.speed),vx:0,vz:0,vy:0,grounded:true,duck:false})
   h.last={x:v.x,z:v.z,yaw:v.yaw,type:v.type}
   g.ui.look.step(dt)
   if(g.t>g.cam.lockedUntil&&Math.abs(v.speed)>.03)g.cam.yaw+=wrap(v.yaw-g.cam.yaw)*(1-Math.exp(-dt*(g.fp?9:4.5)))
   g.cam.pitch=clamp(g.cam.pitch,g.fp?-.61:-.75,g.fp?.96:1.32)
 }
 render(){
    const h=this.session,{g,d}=this,actor=d.actor
    if(!h||!actor||this.carrying&&!h.ok)return
    const rider=this.aboard,v=rider?this.vehicle:g.player.ride
    if(!v||v.unit!==h.unit)return
    const car=v.type==='car',inside=car&&g.fp&&!g.flying&&!g.inPhoto
    actor.root.visible=true
    actor.name.visible=false;actor.shade.visible=false
    if(rider){
       v.root.visible=!inside
       seated(g.hero,v,false,inside)
       g.hero.head.visible=g.hero.chest.neck.visible=!g.fp
       g.hero.shadowHead.visible=g.fp
       g.shadow.visible=false
       if(car)seated(actor.avatar,v,true,inside)
    }else seated(actor.avatar,v,false,inside)
 }
 status(){
    if(this.aboard)return this.label+'　·　'+this.d.peerName+' 驾驶'
    return this.carrying?(this.session.ok?'同乘　·　':'等待上车　·　')+this.d.peerName:''
 }
}
