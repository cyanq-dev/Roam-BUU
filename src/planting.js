import {winterShrub} from './winter-boughs.js'
import * as T from 'three'
import {dist,aim,clamp,wrap,walk,damp,lerp} from './math.js'
import {Sculpt,group,discard} from './sculpt.js'
import {ico} from './icons.js'

const tasks=['松土','栽苗','浇水']
const targets=[.43,.68,.51]
export function beat(step,seconds){
 const centre=targets[step],radius=[.189,.156,.131][step]
 const needle=1-Math.abs(((seconds*(.91+step*.095))%2)-1)
 return {centre,radius,needle,ready:Math.abs(needle-centre)<=radius}
}
function sprout(parent,g){
 const root=group(parent,0,.26,0,'fresh-shoot'),s=new Sculpt()
 s.rod(0,0,0,.012,.50,0,.029,0x52732f,.012)
 for(const [sign,y] of [[1,.46],[-1,.36],[1,.21]]){
    s.rod(0,y-.065,0,.18*sign,y+.07,0,.012,0x95ba36)
    s.orb(.165*sign,y+.08,0,.183,.041,.091,sign===1?0xa2d846:0x65a542,[0,y*1.9-.63,sign*.53])
 }
 s.finish(root,winterShrub(g,new T.MeshLambertMaterial({vertexColors:true})))
 return root
}

// Planting accessories live only for the active step. The water follows
// a ballistic arc from the animated spout to the root of the new shoot.
function wateringCan(parent){
 const kit=group(parent,0,0,0,'watering-kit'),can=group(kit),shape=new Sculpt(1)
 const green=0x188473,trim=0x95f0bd,metal=0xc7e2d8
 shape.rod(0,-.262,0,0,-.064,0,.108,green,.096)
 shape.rod(0,-.074,0,0,-.054,0,.103,trim)
 shape.rod(0,-.272,0,0,-.254,0,.109,green)
 for(const sign of [-1,1])shape.rod(.089*sign,-.093,0,.123*sign,0,0,.014,trim)
 shape.rod(-.133,0,0,.133,0,0,.016,trim)
 shape.rod(0,-.216,-.073,0,-.09,-.304,.039,green,.019)
 shape.rod(0,-.09,-.302,0,-.066,-.356,.023,metal,.051)
 shape.rod(0,-.066,-.356,0,-.061,-.364,.051,trim)
 shape.finish(can)
 const rain=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0x8beaff}),25)
 rain.frustumCulled=false
 kit.add(rain)
 const nozzle=new T.Vector3(),hand=new T.Vector3(),matrix=new T.Matrix4()
 return {kit,draw(hero,s){
    can.position.set(0,0,0)
    for(const arm of hero.limbs){
       arm.wrist.localToWorld(hand.set(0,-.049,0))
       can.position.addScaledVector(hand,.5)
    }
    can.rotation.set(-.47-.045*Math.cos(s.clock*5.5),-aim(can.position,s.at),0,'YXZ')
    can.localToWorld(nozzle.set(0,-.061,-.364))
    const time=clamp(dist(nozzle,s.at)*.22,.21,.58)
    for(let j=0;j<rain.count;j++){
       const t=(s.clock/time+j*.618034)%1
       const r=.011+.004*Math.sin(j),spread=.027+.064*t
       matrix.makeScale(r,1.32*r,r)
       matrix.setPosition(lerp(nozzle.x,s.at.x,t)+spread*Math.sin(j*2.31),
          lerp(nozzle.y,.254,t)+4.905*time*time*t*(1-t),
          lerp(nozzle.z,s.at.z,t)+spread*Math.cos(j*2.31))
       rain.setMatrixAt(j,matrix)
    }
    rain.instanceMatrix.needsUpdate=true
 }}
}

const possible=g=>!g.busy&&g.player.grounded!==false&&!g.player.ride&&!g.room&&!g.sport&&!g.race&&!g.flying&&!g.inPhoto&&!g.hoops&&
    !g.job&&!g.push&&!g.duo?.match&&!g.duo?.passenger?.aboard&&!g.takeover.locked&&!g.life.seat
const reaches=(g,at)=>dist(g.player,at)<=3.18&&Math.abs(g.player.y)<1.34&&
   g.space.probe({...g.player,y:1.26},{...at,y:1.06},.05)>.972

// Only broken trees retain the original instanced matrices. Growth reuses
// those exact instances, so no new collider or draw call persists.
export class TreePlots{
 constructor(world){
    this.w=world
    this.stumps=new Map()
    this.growing=new Map()
    this.task=null
 }
 fell(b,fx){
    this.stumps.set(b,{fx,at:this.w.p.planted[b.treeIndex],ready:false})
 }
 settle(b){
    const p=this.stumps.get(b)
    if(p)p.ready=true
 }
 nearest(a,r=Infinity){
    let best=null
    for(const [b,p] of this.stumps){
       if(!p.ready||p.pending)continue
       const d=dist(a,p.at)
       if(d>r)continue
       best={x:p.at.x,z:p.at.z,b};r=d
    }
    return best
 }
 prompt(g){
    if(!this.stumps.size||!possible(g))return
    const s=this.task,at=s?.at||this.nearest(g.player,3.18)
    if(!at||!reaches(g,at))return
    return {type:'plant',key:'E',text:s?tasks[s.step]:'补栽',block:s?.b||at.b}
 }
 clear(g,b,at){
    const radius=b.radius+.16
    if(dist(g.player,at)<radius+.46||this.w.space.occupied(at,radius,g.player.ride))return false
    if(g.duo?.connected&&g.duo.peer?.r===String(g.plan.index)&&dist(g.duo.peer,at)<radius+.46)return false
    return !this.w.people.list.some(a=>dist(a,at)<radius+.35)
 }
 press(g,b){
    const p=this.stumps.get(b)
    if(!p?.ready||p.pending||!possible(g)||!reaches(g,p.at))return
    if(!this.task||this.task.b!==b){
       this.cancel(g)
       if(!this.clear(g,b,p.at)){g.note('树坑被占用','请让人和车离树桩远一点','sprout');return}
       const keepPose=g.life.low
       if(!keepPose)g.life.start('squat')
       g.player.yaw=aim(g.player,p.at)
       this.task={b,at:p.at,step:0,clock:0,pose:g.life.current,keepPose,miss:0}
       this.view=null
       g.audio.noise(298,.082,.21)
       return
    }
    const s=this.task
    if(!beat(s.step,s.clock).ready){
       s.miss=.62
       g.audio.noise(186,.065,.19)
       return
    }
    if(s.step===2&&!this.clear(g,b,p.at)){
       g.note('需要留出树坑','等人和车离开后再浇水','sprout');return
    }
    s.clock=0;s.miss=0
    s.step++
    g.audio.tone(350+s.step*70,430+s.step*115,.12,.08)
    if(s.step===2)s.seed=sprout(p.fx.stump,g)
    if(s.step<3)return
    this.restore(g,b,p)
    g.honors?.add('plant')
    g.takeover.link?.impacts.replant(b)
    g.note('补栽完成','新树正在长大','sprout')
 }
 cancel(g){
    const s=this.task
    if(!s)return false
    if(s.seed)discard(s.seed)
    if(s.water)discard(s.water.kit)
    if(!s.keepPose&&s.pose&&g.life.current===s.pose)g.life.stop()
    this.task=null
    return true
 }
 restore(g,b,p){
    if(this.task?.b===b)this.cancel(g)
    this.stumps.delete(b)
    discard(p.fx.stump)
    b.harm=0;b.broken=false
    p.fx.grow(0)
    this.growing.set(b,{fx:p.fx,time:0})
 }
 finish(b){
    const grow=this.growing.get(b)
    if(!grow)return
    grow.fx.reset()
    this.growing.delete(b)
 }
 receive(g,b){
    const p=this.stumps.get(b)
    if(!p||p.pending)return
    // A fast peer can finish while this client is still animating the fall
    // or standing over the hole. Do not trap anyone in a new solid trunk.
    p.pending=true
    if(this.task?.b===b)this.cancel(g)
 }
 // Offset the over-the-shoulder view so the seedling stays beside the
 // player. The normal camera obstruction sweep still limits the pullback.
 frame(g,base,dt){
    const s=this.task,p=g.player,c=g.cam
    if(!s&&!this.view)return null
    if(s&&!this.view){
       const dir=aim(p,s.at),anchor={...walk(p,dir,dist(p,s.at)*.43),y:p.y+.68}
       const open=yaw=>g.space.probe(anchor,{...walk(anchor,yaw,-3.1),y:anchor.y+1.55},.23,true,true)
       const side=open(dir+.91)>=open(dir-.91)?1:-1
       this.view={at:s.at,turn:wrap(dir+side*.91-c.yaw),pitch:.328-c.pitch,mix:0}
    }
    const v=this.view
    v.mix=damp(v.mix,s?1:0,8.7,dt)
    if(!s&&(v.mix<.006||dist(p,v.at)>4.1||g.player.ride||g.sport||g.room||g.skills.current)){
       this.view=null;return null
    }
    const m=v.mix
    const focus={x:lerp(base.x,v.at.x,.43*m),z:lerp(base.z,v.at.z,.43*m),y:lerp(base.y,p.y+.68,m)}
    const safe=g.space.probe(base,focus,.15,true,true)
    for(const k of ['x','y','z'])base[k]=lerp(base[k],focus[k],safe)
    return {yaw:c.yaw+v.turn*m,pitch:clamp(c.pitch+v.pitch*m,-.75,1.43)}
 }
 hands(g){
    const s=this.task
    if(s?.step!==2)return
    if(g.fp||g.inPhoto||g.room||g.player.ride||g.flying||g.life.current!==s.pose){
       if(s.water)s.water.kit.visible=false
       return
    }
    s.water??=wateringCan(this.w.moving)
    s.water.kit.visible=true
    s.water.draw(g.hero,s)
 }
 update(g,dt){
    const s=this.task
    if(g.fp||g.room||g.flying||g.inPhoto)this.view=null
    if(s){
       if(!possible(g)||!reaches(g,s.at)||g.skills.current||s.pose&&g.life.current!==s.pose)this.cancel(g)
       else{
          s.clock+=dt;s.miss=Math.max(0,s.miss-dt)
          if(s.seed)s.seed.scale.setScalar(Math.min(1,.1+s.clock*3.6))
       }
    }
    for(const [b,p] of this.stumps)if(p.ready&&p.pending&&this.clear(g,b,p.at))this.restore(g,b,p)
    for(const [b,f] of this.growing){
       f.time+=dt
       if(f.time>=1.48)this.finish(b)
       else f.fx.grow(f.time/1.48)
    }
 }
}
export function showPlant(ui){
 const s=ui.G.world.crashes.plots.task
 if(!s){
    if(ui.soil&&!ui.soil.hidden){ui.soil.hidden=true;ui.notes.classList.remove('plantNote')}
    return
 }
 ui.notes.classList.add('plantNote')
 if(!ui.soil?.isConnected){
    const el=ui.soil=document.createElement('section')
    el.id='soil'
    el.innerHTML=`<div class="soilName">${ico('sprout',18)}<strong></strong><span></span></div>
      <div class="soilBar"><i></i><b></b></div><small></small>`
    document.getElementById('inGame').append(el)
 }
 const el=ui.soil,m=beat(s.step,s.clock)
 el.hidden=false
 const lesson=[s.step,!!s.miss,m.ready].join('/')
 if(el.dataset.phase!==lesson){
    el.dataset.phase=lesson
    el.querySelector('strong').textContent='补栽 · '+tasks[s.step]
    el.querySelector('span').textContent=(s.step+1)+' / 3'
    el.querySelector('small').textContent=(s.miss&&!m.ready?'再试一次 · ':'')+(ui.touch?'指针进绿区时点「'+tasks[s.step]+'」':'指针进绿区时按 E　Esc 取消')
    el.classList.toggle('on',m.ready)
    el.style.setProperty('--band',(m.centre-m.radius)*100+'%')
    el.style.setProperty('--reach',m.radius*200+'%')
 }
 el.style.setProperty('--needle',m.needle*100+'%')
}
