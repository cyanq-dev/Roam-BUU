import * as T from 'three'
import {clamp,dist,walk,wrap,TAU,aim} from './math.js'
import {Sculpt,group} from './sculpt.js'
import {freeMode,recordTime,seconds} from './free-modes.js'
import {Challenge} from './action-scene.js'
import {basic,hoop,movePlayer,lightPaint} from './sports-base.js'
import {spawnVehicle,refreshVehicle} from './vehicles.js'
import {updateWear} from './crash-art.js'
import {tag} from './play-art.js'
import {SkidTrails} from './skid-trails.js'
import {DerbyLink} from './derby-link.js'
import {arenaFor,arenaSpace,gridSpot,driverState,safeRadius,aiControls,driveRound,bumpCars,
        activateShield,edgeLimit,classify,RECHARGE} from './derby-physics.js'

function markings(root){
 const g=group(root)
 const light=hoop(g,1,.021,0x63ffdd,.94)
 const fence=new T.Mesh(new T.CylinderGeometry(1,1,.38,96,1,true),basic(0x46eabf,.18))
 fence.position.y=.19;g.add(fence)
 const s=new Sculpt()
 for(let i=0;i<48;i++){
    const a=TAU*i/48
    s.box(Math.sin(a)*.96,.01,Math.cos(a)*.96,.009,.007,i%4?.021:.044,0xf7fffb,0,[0,a,0])
 }
 s.finish(g,lightPaint(),false)
 return {g,light,fence}
}
function healthBar(parent,color){
 const base=group(parent)
 const part=(w,h,tint)=>{
    const a=new T.Mesh(new T.PlaneGeometry(w,h),basic(tint))
    base.add(a)
    return a
 }
 part(2.68,.31,0x0e1b2b)
 const hp=part(2.54,.19,color)
 hp.position.z=.024
 return {base,hp}
}

export class SurvivalDerby extends Challenge{
 constructor(g){
    super(g,'derby',freeMode('derby'))
    this.match=g.duo?.match;this.slot=this.match?.slot||0
    this.back={x:g.player.x,z:g.player.z,y:g.player.y,yaw:g.cam.yaw}
    this.arena={center:arenaFor(g),space:arenaSpace(g.space)}
    this.skids=new SkidTrails(this.root)
    this.zone=markings(this.root)
    this.limit=hoop(this.root,1,.015,0xff9b67,.85)
    this.dash=hoop(this.root,1.88,.085,0x4bfbdc,.88)
    this.players=this.match?2:1
    this.vehicles=[0x16879b,0xcc5149,0xf69937,0x4659b2].map((color,i)=>{
       const style=i===this.slot?g.style.car:this.match&&i<2?g.duo.peerStyle?.car:{kit:i%4}
       const v=spawnVehicle({type:'car',color,...gridSpot(this.arena.center,i)},this.root,g.stage,false,style)
       const tint=i===this.slot?0x4df9cc:0xff9467
       const shield=new T.Mesh(new T.SphereGeometry(1,18,10),basic(0x79eeff,.26))
       shield.scale.set(1.83,1.76,2.96)
       this.root.add(shield)
       const bar=healthBar(this.root,tint)
       const label=tag(this.root,i===this.slot?'自己':this.match&&i<2?'好友':['','红隼','黄蜂','蓝鲸'][i],
         i===this.slot?'#49f6d2':'#ffa074',1.45,.098)
       return Object.assign(v,driverState(),{bar,shieldMesh:shield,labelMesh:label,idx:i})
    })
    this.mine=this.vehicles[this.slot]
    this.hits=new Map()
    this.finishWait=0;this.finished=false;this.bumpAt=-1
    this.resetPositions()
 }
 resetPositions(){
    const a=this.arena,c=a.center
    a.radius=safeRadius(0,c.r)
    this.limit.position.set(c.x,.101,c.z);this.limit.scale.setScalar(c.r)
    for(const v of this.vehicles)Object.assign(v,gridSpot(c,v.idx))
    this.heading=this.mine.yaw
    this.visual(0)
 }
 layout(c){
    if(this.match.host)return this.arena.center
    if(!c||![c.x,c.z,c.r].every(Number.isFinite)||c.r<6||c.r>24||
       !this.game.space.free(c,c.r+2.5,false))return false
    this.arena.center={x:c.x,z:c.z,r:c.r};this.resetPositions()
    return true
 }
 pairStart(m){return this.link=new DerbyLink(this,m)}
 key(code){
    if(code!=='KeyE'||this.clock<0||this.finished||!activateShield(this.mine))return
    if(this.match&&!this.match.host)this.link.request()
    this.game.audio.tone(505,1090,.19,.056)
    this.signal('护盾开启',.77)
 }
 get alive(){return this.vehicles.filter(v=>v.hp>0)}
 get rank(){return 1+this.vehicles.filter(v=>classify(v)>classify(this.mine)).length}
 outcome(){return this.vehicles.slice(0,2).map(classify)}
 bang(q,mine){
    const g=this.game
    if(this.clock-this.bumpAt>.119||mine){
       this.bumpAt=this.clock
       this.fx.emit(q.x,.77,q.z,q.shield?0x66ffff:0xff9c45)
       g.audio.noise(mine?504:367,.15,mine?.29:.116)
    }
    if(mine){
       this.impact=this.clock
       this.force=clamp(q.power/17,.14,1)
       if(this.mine.shield>0)this.signal('护盾抵挡',.7)
    }
 }
 step(dt,move){
    const a=this.arena,g=this.game,vs=this.vehicles
    for(const v of vs){
       if(v.hp<=0)continue
       const m=v===this.mine?move:v.idx<this.players?this.link.remote:aiControls(a,vs,v,dt,this.clock)
       driveRound(a,v,m,dt,g.climate.grip)
    }
    for(let n=0;n<4;n++){
       for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++){
          const id=i*4+j,ready=this.clock>(this.hits.get(id)??-1)
          const q=bumpCars(vs[i],vs[j],!n&&ready)
          if(q){
             this.hits.set(id,this.clock+.29)
             this.bang(q,i===this.slot||j===this.slot)
          }
       }
       for(const v of vs)edgeLimit(v,a.center)
    }
    for(const v of vs){
       if(v.hp<=0&&v.outAt===null){
          v.outAt=this.clock
          this.fx.emit(v.x,.93,v.z,0xff7733)
          if(v!==this.mine)this.signal(v.idx<this.players?'好友已淘汰':'一台对手车辆出局',.96,660)
       }
    }
 }
 update(dt,move){
    const host=!this.match||this.match.host
    if(this.link)this.link.local=move
    if(this.finished){
       this.fx.update(dt)
       if((this.finishWait-=dt)<=0)this.done=true
       this.visual(dt);return
    }
    const go=this.tick(dt)
    this.arena.radius=safeRadius(this.clock/this.challenge.time,this.arena.center.r)
    if(!host){
       this.link.smooth(dt)
    }else if(go){
       const n=Math.max(1,Math.ceil(dt*95))
       for(let i=0;i<n;i++)this.step(dt/n,move)
       if(!this.left||this.alive.length<=1||!this.vehicles.slice(0,this.players).some(v=>v.hp>0)){
          this.finished=true;this.finishWait=1.34
       }
    }
    this.visual(dt)
 }
 visual(dt){
    const g=this.game,c=this.arena.center,me=this.mine
    const danger=dist(me,c)>this.arena.radius
    const {g:zone,light,fence}=this.zone
    zone.position.set(c.x,.119,c.z);zone.scale.set(this.arena.radius,1,this.arena.radius)
    light.material.color.setHex(danger?0xff603d:0x63ffdd)
    fence.material.color.copy(light.material.color)
    fence.material.opacity=.125+.058*(1+Math.sin(this.age*4))
    this.dash.position.set(me.x,.142,me.z);this.dash.visible=me.hp>0
    for(const v of this.vehicles){
       const show=v.hp>0
       v.root.visible=show
       v.shieldMesh.visible=show&&v.shield>0
       v.bar.base.visible=show&&v!==me
       v.labelMesh.visible=show&&(v!==me||this.clock<.56)
       if(!show)continue
       refreshVehicle(v,dt)
       updateWear(v,v.tally)
       if(v.shieldMesh.visible){
          v.shieldMesh.position.set(v.x,.53,v.z)
          v.shieldMesh.rotation.y=-v.yaw
          v.shieldMesh.material.opacity=.18+.065*Math.sin(this.age*14)
       }
    }
    this.skids.update({player:{ride:me.hp>0?me:null},t:this.age,audio:g.audio},dt)
    const focus=me.hp>0?me:this.alive[0]||me
    this.focus=focus
    movePlayer(g,focus,focus.yaw,Math.abs(focus.speed))
    this.heading+=wrap(focus.yaw-this.heading)*(1-Math.exp(-dt*6.52))
 }
 camera(){
    const g=this.game,a=this.focus,c=this.arena.center
    const far=clamp(c.r*.58,6.4,10.7)
    const reach=walk(a,this.heading,-far),target=walk(a,this.heading,1.86)
    const zoom=1+Math.min(.15,Math.abs(a.speed)*.01)
    const start={x:a.x,y:1.42,z:a.z}
    reach.y=far*1.22*zoom;target.y=.17
    const clear=g.space.probe(start,reach,.18,true,true)
    if(clear<1){
       reach.x=a.x+(reach.x-a.x)*clear*.91
       reach.z=a.z+(reach.z-a.z)*clear*.91
       reach.y=Math.max(far*.79,reach.y*clear)
    }
    const pulse=this.clock-(this.impact??-1)
    const thump=pulse>=0&&pulse<.29?this.force*4*Math.sin(pulse*11):0
    this.view(reach,target,56+thump)
    g.hero.root.visible=g.shadow.visible=false
    for(const v of this.vehicles){
       if(v.labelMesh.visible)v.labelMesh.face(g.stage.camera,v.x,3.33,v.z)
       if(v.bar.base.visible){
          const b=v.bar
          b.base.quaternion.copy(g.stage.camera.quaternion)
          b.base.position.set(v.x,2.27,v.z)
          b.hp.scale.x=v.hp*.01;b.hp.position.x=(v.hp*.01-1)*1.27
          b.hp.material.color.setHex(v.shield>0?0x67f6fb:v.hp<26?0xff523b:0xffb868)
       }
    }
 }
 clearGround(){
    const {center:c}=this.arena
    for(const a of this.game.world.people.list)if(dist(a,c)<c.r+3.1)a.a.root.visible=a.shadow.visible=false
 }
 hud(){
    const me=this.mine,c=this.arena.center,al=this.alive.length
    const danger=dist(me,c)>this.arena.radius
    const where=wrap(aim(me,c)-this.heading)
    const arrow=Math.abs(where)>2.42?'↓':Math.abs(where)<.51?'↑':where<0?'←':'→'
    const tip=this.finished?'第 '+this.rank+' 名':me.hp<=0?'已淘汰 · 观战中':danger?'正在掉耐久　'+arrow+' 回到圈内':
       this.feedback||(me.shield>0?'护盾生效中':me.cooldown>0?'护盾 '+Math.ceil(me.cooldown)+'s':'护盾就绪')+
       '　·　'+Math.round(Math.abs(me.speed)*3.6)+' km/h'
    return {a:'耐久 '+Math.ceil(me.hp)+'%',b:'剩余 '+al+'/4',bar:me.hp/100,bar2:1-me.cooldown/RECHARGE,tip,
       alarm:!this.finished&&danger&&me.hp>0,ready:me.shield>0&&!danger}
 }
 result(){
    const life=Math.min(this.challenge.time,this.mine.outAt??this.clock)
    const best=recordTime(this.game,this.kind,life)
    return {icon:this.rank===1?'trophy':'car',caption:'车辆生存赛　·　'+this.game.plan.name+'校区',
       title:this.rank===1?'生存冠军':'第 '+this.rank+' 名',
       text:'坚持了 '+seconds(life)+'　·　剩余耐久 '+Math.ceil(this.mine.hp)+'%'+(best?'　·　本校新纪录':'')}
 }
 dispose(){
    this.game.teleport(this.back)
    super.dispose()
 }
}
