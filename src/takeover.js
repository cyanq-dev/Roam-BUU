import {student,shadowShape} from './people.js'
import {driverDoor} from './driver-door.js'
import {driverSpot,driverSide,landing,durationOf,safeToTake,canPull,beside} from './takeover-plan.js'
import {takeoverFrame,takeoverCamera,seatedDriver} from './takeover-motion.js'
import {refreshVehicle} from './vehicles.js'
import {dist,walk} from './math.js'
import {vehicleBlock} from './physics.js'
import {discard} from './sculpt.js'
import {meleeImpact} from './impact.js'
import {SharedRides} from './shared-rides.js'

const still={speed:0,vy:0,vx:0,vz:0,grounded:true,duck:false}
const title=v=>v.type==='car'?'拉开车门':v.type==='bicycle'?'接管自行车':'接管电动车'

function occupant(g,v){
 if(!v.driver){
    const a=student({seed:v.driverSeed,runner:true}),shadow=shadowShape(1.44,1.03,.71)
    a.root.scale.setScalar(1)
    g.world.moving.add(a.root,shadow)
    shadow.visible=false
    v.driver={a,shadow}
 }
 if(v.type==='car'&&!v.cab)v.cab=driverDoor(v)
 return v.driver
}
function dropCab(v){
 if(v.cab){v.cab.dispose();v.cab=null}
}
function dismissDriver(v){
 dropCab(v)
 if(!v.driver)return
 discard(v.driver.a.root);discard(v.driver.shadow);v.driver=null
}
function walkAway(g,s){
 const {v,side,driver:a,driverShadow:shadow}=s
 const {list}=g.world.people
 const pt=landing(v,side)
 let home=null,d=Infinity
 // Join the existing pedestrian navigation network after getting back up.
 for(const person of list){
    if(person.runner||person.host!=null||!person.route||person.displaced)continue
    for(const q of person.route){
       const gap=dist(pt,q)
       if(gap<3||gap>d||gap>42||!g.space.free(q,.37))continue
       d=gap;home=q
    }
 }
 if(!home){
    for(const offset of [side*1.7,3.14,0,-side*1.7]){
       const next=walk(pt,v.yaw+offset,4.4)
       if(g.space.free(next,.4)&&g.space.probe(pt,next,.3,true)>.96){home=next;break}
    }
 }
 const l={x:pt.x,z:pt.z,yaw:pt.yaw,home:home||{...pt},speed:1.34,phase:0,time:1,
     energy:0,grace:1.34,dir:1,next:0,a,shadow,displaced:true,checkAt:0}
 a.root.visible=true;shadow.visible=true;list.push(l)
 v.driver=null
}

export class Takeover{
 constructor(g){this.g=g;this.scene=null;this.link=new SharedRides(this)}
 get locked(){return !!this.scene||!!this.link.ticket}
 dismiss(v){dismissDriver(v)}
 available(){
    const g=this.g
    return !this.locked&&safeToTake(g)&&!g.player.ride
 }
 waiting(){
    const g=this.g
    return g.world.roadCars.cars.filter(v=>v.waiting&&!v.held&&!v.drift&&v.speed===0)
 }
 destination(v){
    const side=canPull(this.g.world.space,v,-1)?-1:1
    return {...driverSpot(v,side),pickup:v.waiting,name:v.label+' · 驾驶员等候',
       text:v.type==='car'?'在左前门旁按 F 或点「拉开车门」。等车门合上后即可驾驶。':'在停稳的车旁按 F 或点接管，拉下骑手后自动上车。'}
 }
 target(){
    if(!this.available())return null
    const friend=this.link.target()
    if(friend)return friend
    const g=this.g,p=g.player
    let found=null,d=Infinity
    for(const v of g.world.roadCars.cars){
       if(v.held||v.drift||v.speed!==0||Math.abs(v.x-p.x)>2.7||Math.abs(v.z-p.z)>2.7)continue
       const side=driverSide(p,v)
       if(!side)continue
       const cost=dist(driverSpot(v,side),p)
       if(cost>=d||!canPull(g.space,v,side,p))continue
       d=cost;found={v,side}
    }
    return found
 }
 prompt(){
    const q=this.target()
    return q?{key:'F',type:'takeover',text:q.friend?(q.v.type==='car'?'拉开好友车门':'接管好友'+q.v.label):title(q.v)}:null
 }
 request(){
    const g=this.g,p=g.player
    if(this.locked)return true
    if(!this.available())return false
    const q=this.target()
    if(q){
       const {v,side}=q
       if(v.speed!==0||!canPull(g.space,v,side,p))return true
       if(q.friend){this.link.ask(q);return true}
       const driver=occupant(g,v)
       v.held=true
       this.start({v,side,driver:driver.a,driverShadow:driver.shadow,taker:g.hero,takerShadow:g.shadow,entry:p,cab:v.cab})
       return true
    }
    // Never silently choose an empty car across the road if the closest
    // occupied vehicle is moving, on the wrong side or blocked by a wall.
    const empty=g.nearVehicle()
    const peer=this.link.near()&&g.duo.actor.root.visible&&g.duo.actor.v
    const pool=peer?[peer,...g.world.roadCars.cars]:g.world.roadCars.cars
    const near=pool.filter(v=>dist(v,p)<(v.type==='car'?2.65:1.68)&&(!empty||dist(v,p)<dist(empty,p)))
       .sort((a,b)=>dist(a,p)-dist(b,p))[0]
    if(!near)return false
    if(near.speed!==0||near.drift)g.note('车辆还在移动','完全停稳后才能接管','car')
    else if(near===peer&&!(g.duo.peer.ride?.seat>0))g.note('暂时不能接管','请等好友停稳，并回到自由漫游','car')
    else if(!driverSide(p,near))g.note(near.type==='car'?'请靠近左前门':'请靠近骑手侧面','走到驾驶位旁边再试','car')
    else g.note('车旁空间不足','请等车门和落地处都空出来','car')
    return true
 }
 start(opts){
    const g=this.g,v=opts.v
    const s=this.scene={...opts,entry:{x:opts.entry.x,z:opts.entry.z,y:opts.entry.y,yaw:opts.entry.yaw},
      duration:durationOf(v),time:0,stored:!!g.world.g.cloakroom?.stored,
      guard:vehicleBlock({...beside(v,opts.side*(v.type==='car'?1.63:1.05),.55),yaw:v.yaw,type:'car'})}
    g.world.crashes.cancelRepair(g)
    g.life.cancel(true);g.skills.reset();g.resetKeys()
    g.life.pose()
    Object.assign(g.player,still)
    v.speed=0;v.steer=0;v.root.visible=true
    refreshVehicle(v,0)
    g.ui?.notes.replaceChildren()
    g.ui?.hud.classList.add('vehicleSwap')
    g.audio.noise(697,.09,.11)
    takeoverFrame(s)
 }
 frame(){if(this.scene)takeoverFrame(this.scene)}
 camera(){if(this.scene)takeoverCamera(this.g,this.scene)}
 advance(dt){
    const s=this.scene
    if(!s)return
    const g=this.g,v=s.v
    if(v.speed!==0||!s.net&&!g.world.roadCars.cars.includes(v)){this.abort();return}
    const before=s.time
    s.time=Math.min(s.duration,s.time+dt)
    const cross=moment=>before<moment&&s.time>=moment
    if(s.cab&&cross(.303))g.audio.noise(760,.082,.239)
    if(cross(s.cab?1.74:1.079)){g.audio.noise(347,.163,.23);g.audio.tone(142,57,.103,.07)}
    if(cross(s.cab?2.155:1.494))g.audio.noise(270,.133,.27)
    if(s.cab&&cross(3.112)){g.audio.noise(373,.123,.44);g.audio.tone(112,45,.117,.137)}
    if(s.time<s.duration)return
    if(s.net){this.link.finish();return}
    if(!g.world.roadCars.detach(v)){this.abort();return}
    walkAway(g,s)
    this.end()
    g.mount(v,true)
 }
 end(){
    const s=this.scene
    if(!s)return
    const g=this.g,v=s.v
    this.scene=null;v.held=false
    dropCab(v)
    g.ui?.hud.classList.remove('vehicleSwap')
    g.resetKeys()
 }
 abort(){
    if(this.link.ticket){this.link.abort();return}
    const s=this.scene
    if(!s)return
    const g=this.g
    this.end()
    if(s.v.driver){
       s.v.driver.shadow.visible=false
       s.v.driver.a.root.visible=false
    }
    g.syncPlayer(0);g.updateCamera(.05)
 }
 releaseCab(v){
    dropCab(v)
    if(v.driver)v.driver.a.root.visible=false
 }
 unseat(v,dx,dz,impulse){
    const g=this.g,w=g.world
    const {a,shadow}=occupant(g,v)
    if(!w.roadCars.detach(v))return
    const side=dx*Math.cos(v.yaw)+dz*Math.sin(v.yaw)<0?-1:1
    const safe=g.space.place(driverSpot(v,side),.33)
    const l={x:safe.x,z:safe.z,yaw:v.yaw,home:safe,speed:1.34,phase:0,time:1,
       energy:0,grace:1.2,dir:1,next:0,a,shadow,displaced:true,checkAt:0}
    a.root.visible=shadow.visible=true
    v.driver=null
    w.people.list.push(l)
    w.cars.push(v);w.space.setVehicles(w.cars,g.player.ride)
    meleeImpact(l,{force:Math.min(7.5,impulse.shift*.75),launch:Math.min(6.6,impulse.lift+1),id:'impact'},
       g.space.floor(l.x,l.z),Math.atan2(dx,-dz),side)
 }
 tick(relocated=false){
    const g=this.g
    if(g.room)return
    for(const v of g.world.roadCars.cars){
       if(v.held)continue
       const range=v.type==='car'?11:57
       // The extra margin avoids flicker while walking past the threshold.
       // Across a teleport there is no previous viewing distance to preserve.
       if(!v.root.visible||v.drift||v.speed!==0||dist(v,g.focus)>range+(v.driver&&!relocated?3:0)){
          if(v.driver)dismissDriver(v)
          continue
       }
       const a=occupant(g,v).a
       a.root.visible=true
       seatedDriver(a,v,g.t)
    }
 }
}
