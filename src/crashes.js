import {clamp,dist} from './math.js'
import {vehicleBlock} from './physics.js'
import {refreshVehicle} from './vehicles.js'
import {response,closingImpact,deflect,startDrift,advanceDrift,driftPose,damage,wear} from './crash-physics.js'
import {dent,treeStrike,spall,Fragments,damageSurface} from './crash-art.js'
import {discard} from './sculpt.js'
import {TreePlots} from './planting.js'

export function wallPoint(b,h){
 let best=null,cost=Infinity
 for(const w of b.edges||[b]){
    const dx=h.x-w.x,dz=h.z-w.z
    const x=dx*w.c-dz*w.s,z=dx*w.s+dz*w.c
    const ax=clamp(x,-w.hw,w.hw),az=clamp(z,-w.hd,w.hd)
    const k=(ax-x)**2+(az-z)**2
    if(k>=cost)continue
    cost=k
    const across=Math.abs(x)-w.hw>Math.abs(z)-w.hd&&!b.edges
    let nx=across?w.c:w.s,nz=across?-w.s:w.c
    if(nx*h.normalX+nz*h.normalZ<0){nx=-nx;nz=-nz}
    best={x:w.x+ax*w.c+az*w.s,z:w.z-ax*w.s+az*w.c,nx,nz}
 }
 return best
}

export const REPAIR_SECONDS=5

export class CrashWorld{
 constructor(w){
    this.w=w
    this.service=null
    this.drifts=new Set()
    this.trees=new Map()
    this.plots=new TreePlots(w)
    this.marks=[]
 }
 spray(at,nx,nz,kind,scale){
    this.fx??=new Fragments(this.w.moving)
    this.fx.spray(at,nx,nz,kind,scale,this.w.g.stage?.shared?.frost?.value>.1)
 }
 scenery(b,h){
    const {normalX:nx,normalZ:nz,impact}=h
    const power=clamp(impact/23,.11,1)
    if(b.tag==='tree'&&!b.broken){
       this.plots.finish(b)
       const prev=this.trees.get(b)
       prev?.reset?.()
       if(prev?.stump)discard(prev.stump)
       b.harm=(b.harm||0)+impact*impact
       const fall=b.harm>=225&&b.treeIndex>=0
       if(fall)b.broken=true
       const effect=treeStrike(this.w,b,-nx,-nz,power,fall)
       this.trees.set(b,effect)
       if(fall){
          this.plots.fell(b,effect)
          this.spray(b,-nx,-nz,'tree',1)
       }
       return fall
    }else if(b.tag==='building'&&impact>=3.1){
       const hit=wallPoint(b,h)
       if(!hit)return
       const spot=damageSurface(this.w.g.impactFaces,hit)
       const prev=this.marks.findIndex(m=>dist(m.position,spot)<.72)
       if(prev>=0)discard(this.marks.splice(prev,1)[0])
       const mark=spall(this.w.moving,spot,spot.nx,spot.nz,power,Math.floor(spot.x*140+spot.z))
       this.marks.push(mark)
       if(this.marks.length>36)discard(this.marks.shift())
    }
 }
 push(g,other,impulse,nx,nz,twist){
    if(!other||other.held||!impulse.shift||other.drift||g.sport||g.race||g.duo?.match)return false
    if(other===g.player.ride&&g.takeover.locked)return false
    const ai=this.w.roadCars.cars.includes(other)
    if(ai){
       if(other.type==='car'){
          g.takeover.releaseCab(other)
          other.dislodged=true
       }else if(impulse.lift>.4){
          g.takeover.unseat(other,-nx,-nz,impulse)
       }
    }
    if(!startDrift(other,impulse,-nx,-nz,twist))return false
    if(this.service?.vehicle===other)this.cancelRepair(g,true)
    this.drifts.add(other)
    damage(other,impulse.other,-nx,-nz)
    dent(other)
    other.crash={kind:'车辆',power:clamp(impulse.shift/11,.2,1),at:g.t}
    if(other===g.player.ride){
       g.skills.reset()
       g.audio.noise(349,.24,.468)
       this.spray(other,-nx,-nz,'vehicle',.87)
    }
    return true
 }
 hit(g,v,h){
    if(!h?.block||h.impact<1.24||g.sport||g.race||g.duo?.match||g.takeover.locked)return
    const b=h.block,target=b.v
    if(target?.held||g.t-(v.lastImpact??-10)<.35)return
    h.impact=closingImpact(v.type,h,target)
    if(h.impact<1.24)return
    deflect(v,h)
    if(this.service?.vehicle===v)this.cancelRepair(g,true)
    v.lastImpact=g.t
    const {normalX:nx,normalZ:nz,impact}=h
    const event=response(v.type,target?.type,impact)
    const power=clamp(impact/24,.15,1)
    damage(v,event.self,nx,nz);dent(v)
    const kind=b.tag==='tree'?'树干':b.tag==='vehicle'?'车辆':b.tag==='building'?'建筑':'障碍物'
    v.crash={at:g.t,power,kind}
    this.spray(h,nx,nz,b.tag,power)
    if(target&&event.shift>0){
       const twist=clamp((target.x-h.x)*nz-(target.z-h.z)*nx,-1,1)
       if(target===g.duo?.actor?.v)g.takeover.link?.impacts.bump(h)
       else if(this.push(g,target,event,nx,nz,twist))g.takeover.link?.impacts.shift(target,h)
    }
    if(b.tag==='tree'||b.tag==='building'){
       const fallen=this.scenery(b,h)
       if(fallen&&v===g.player.ride)g.honors?.add('logger')
       g.takeover.link?.impacts.scenery(b,h)
    }
    if(v.type!=='car')g.audio.noise(348,.14,.24+power*.184)
 }
 stop(v){
    if(!v?.drift)return
    this.drifts.delete(v)
    v.drift=null;v.speed=0;v.braking=false;refreshVehicle(v,0)
 }
 update(g,dt){
    if(this.service)this.advanceRepair(g,dt)
    this.fx?.update(dt)
    for(const [block,fx] of this.trees){
       if(!fx.step||!fx.step(dt))continue
       if(block.broken){this.trees.delete(block);this.plots.settle(block)}
       else this.trees.set(block,{stump:fx.stump})
    }
    if(this.plots.stumps.size||this.plots.growing.size)this.plots.update(g,dt)
    for(const v of this.drifts){
       const driver=g.player.ride
       if(!v.drift){this.drifts.delete(v);continue}
       const done=advanceDrift(v,this.w.space,dt,driver&&driver!==v?vehicleBlock(driver):null)
       refreshVehicle(v,dt);driftPose(v)
       const b=this.w.space.vehicles.find(b=>b.v===v)||this.w.space.traffic.find(b=>b.v===v)
       if(b)Object.assign(b,vehicleBlock(v))
       if(driver===v){
          Object.assign(g.player,{x:v.x,y:v.root.position.y,z:v.z,yaw:v.yaw,speed:0,vx:0,vz:0})
          if(done)g.cam.yaw=v.yaw
       }
       if(done){
          this.drifts.delete(v)
          if(this.w.cars.includes(v))this.w.space.setVehicles(this.w.cars,driver)
       }
    }
 }
 repair(g){
    const v=g.player.ride
    if(!v||this.service||!g.active||g.race||g.sport||g.duo?.match||g.takeover.locked||g.flying||g.inPhoto)return
    if(v.drift||v.speed!==0){g.note('请停稳再维修','按住刹车，等车速归零','car');return}
    if(!wear(v)){g.note('车况良好','无需维修','car');return}
    // Do not count the time between the last rendered frame and this input.
    g.clock=performance.now()
    this.service={vehicle:v,x:v.x,z:v.z,elapsed:0}
    g.audio.noise(602,.065,.18)
 }
 cancelRepair(g,notice=false){
    if(!this.service)return
    this.service=null
    if(notice)g.note('维修中断','停稳后可重新维修','wrench')
 }
 advanceRepair(g,dt){
    const job=this.service
    if(!job||!g.active||g.inPhoto)return
    const v=job.vehicle
    if(v!==g.player.ride||g.race||g.sport||g.duo?.match||g.takeover.locked||v.held||!wear(v)){
       this.cancelRepair(g);return
    }
    if(v.drift||v.speed!==0||Math.hypot(v.x-job.x,v.z-job.z)>.02){
       this.cancelRepair(g,true);return
    }
    // Only active play advances this timer. Keep the original panels and
    // their network state intact until the full interval has elapsed.
    job.elapsed+=dt
    if(job.elapsed+1e-8<REPAIR_SECONDS)return
    this.service=null
    v.wear=null;v.crash=null;v.lastImpact=null
    g.honors?.add('repair')
    dent(v)
    if(g.duo?.connected)g.duo.sendPose(true)
    g.audio.noise(702,.082,.26);g.audio.tone(458,732,.19,.112)
    g.note('已修复 · '+v.label,'车况恢复至 100%','check')
 }
}
