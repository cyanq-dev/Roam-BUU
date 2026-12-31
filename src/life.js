import {moveWheels,turnTime} from './fitness.js'
import {cupStart} from './cupping.js'
import {quizStart} from './beiyuan-hall.js'
import {openMeal} from './by-dining.js'
import {getTea} from './by-market.js'
import {openDots} from './braille.js'
import {startMatch} from './robot-match.js'
import {openWish} from './wish.js'
import {lightMode,nextSlide} from './commerce-studio.js'
import {usePress} from './maker.js'
import {desk} from './theatre.js'
import {PI,TAU,HALF,walk,aim,dist,wrap,clamp} from './math.js'
import {pose} from './people.js'
import {perform,waveNPC,reach} from './poses.js'

// Duration is simulation time. Sitting and reading stay active until the
// player makes another choice, stands up or starts walking.
export const gestures=[
 ['wave','挥手',2.45,'向附近的同学问好'],
 ['point','指路',2.7,'朝面前伸出右手'],
 ['clap','鼓掌',2.94,'跟着节拍拍手'],
 ['cheer','欢呼',3.22,'举手庆祝'],
 ['stretch','伸展',3.57,'向两侧舒展身体'],
 ['jacks','开合跳',3.8,'原地跳四组'],
 ['squat','蹲下',Infinity,'蹲着移动，再按 Ctrl 或 Z 站起'],
 ['read','读书',Infinity,'捧起书本，自动翻页']
]
const times=Object.fromEntries(gestures.map(([key,,d])=>[key,d]))
Object.assign(times,{rinse:3.57,wheels:turnTime,bow:3.526,wish:2.731,locker:1.82,drink:3.77,meal:3.83,bump:1.93,selfie:Infinity})
const stationary={vx:0,vz:0,vy:0,speed:0,grounded:true}
const mustStand=new Set(['squat','stretch','jacks','bump'])
const hand=(type,text,data={})=>({type,text,key:'E',...data})
export class CampusLife {
 constructor(g){
    this.g=g
    this.current=null
    this.seat=null
    this.tray=null
    this.poseForPhoto='selfie'
 }
 get allowed(){
    const g=this.g
    return !g.busy&&!g.duo?.passenger?.aboard&&!g.takeover?.locked&&!g.push&&!g.player.ride&&!g.race&&!g.hoops&&!g.sport&&!g.flying&&g.player.grounded
 }
 get third(){return !!(this.seat||this.current)}
 get height(){return this.seat?-.34:this.low?-.432:0}
 get low(){return this.current?.kind==='squat'||!!this.g.player.duck}
 get localTime(){return this.current?this.g.t-this.current.start:0}
 available(){
    if(this.allowed)return true
    this.g.note('先回到地面步行','结束比赛、下车或返回地面后可使用动作','person')
    return false
 }
 nearby(limit=3.35,runner=true){
    const g=this.g,p=g.player
    if(g.room)return null
    let other=null
    for(const l of g.world.people.list){
       if(l.impact||l.react||l.host!=null||!runner&&l.runner)continue
       const d=dist(l,p)
       if(d>limit||Math.abs(g.space.floor(l.x,l.z)-p.y)>.52)continue
       if(g.space.probe({x:p.x,z:p.z,y:p.y+1.23},{x:l.x,z:l.z,y:p.y+1.23},.04,true)<.98)continue
       other=l;limit=d
    }
    return other
 }
 // Try a side-on angle with both people in the shot. Check the three-
 // dimensional sight line so that desks don't trap the orbit at the chair.
 angle(yaw,partner=false){
    const g=this.g,p=g.player,c=g.cam
    if(!this.camera)this.camera={yaw:c.yaw,pitch:c.pitch,first:c.first,lock:c.lockedUntil}
    c.first=false
    const base={x:p.x,y:p.y+(this.seat?1.139:1.32+this.height),z:p.z}
    let best=-Infinity,bearing=yaw
    for(const offset of (partner?[1.25,-1.25,HALF,-HALF,.86,-.86,0]:[PI-.54,-PI+.54,PI,1.79,-1.79,1.32,-1.32,0,-.66,.66])){
       const angle=yaw+offset
       const far={...walk(p,angle,-4.15),y:base.y+1.24}
       const d=g.space.probe(base,far,.087,true,true)
       if(d>best){best=d;bearing=angle}
       if(d>.87)break
    }
    c.yaw=wrap(bearing);c.pitch=this.seat?.196:.135
    c.pull=clamp(c.pull,1.16,3.74)
 }
 restoreView(){
    const v=this.camera,c=this.g.cam
    if(!v||this.third)return
    if(v.lock===c.lockedUntil){c.yaw=v.yaw;c.pitch=v.pitch}
    c.first=v.first
    this.camera=null
 }
 stop(){
    if(this.current?.tap)this.current.tap.visible=false
    if(this.current?.partner)this.current.partner.reaction=null
    if(this.current?.trainer){
       moveWheels(this.current.trainer,0)
       if(this.localTime>=turnTime)this.g.note('完成一组肩部转轮','按 E 再来一组','check')
    }
    this.current=null
    this.restoreView()
 }
 cancel(leave=false){
    this.g.skills.reset()
    if(this.seat)this.stand()
    else this.stop()
    if(leave)this.tray=null
 }
 stand(){
    const g=this.g,seat=this.seat
    if(!seat)return
    this.seat=null
    const old=g.space.place(seat.back,.335)
    Object.assign(g.player,stationary,{x:old.x,z:old.z,y:g.space.floor(old.x,old.z,seat.back.y),yaw:seat.back.yaw})
    this.stop()
 }
 start(kind,partner=null){
    const g=this.g,p=g.player
    if(!this.available()||!times[kind])return
    if(g.inPhoto){
       if(!g.selfie)g.framePhoto(false,true)
       this.poseForPhoto=this.seat&&mustStand.has(kind)?'selfie':kind
       this.poseStart=g.t
       return
    }
    g.skills.reset()
    if(kind==='squat'&&this.low){this.stop();return}
    if(this.seat&&mustStand.has(kind))this.stand()
    this.stop()
    if(kind==='wave'&&!partner)partner=this.nearby(5.55)
    if(partner){
       const yaw=aim(partner,p)
       if(kind==='bump'){
          const radius=1.158*(1+partner.a.root.scale.x)*.5
          const target=walk(partner,yaw,radius)
          if(dist(p,target)<.83&&g.space.free(target,.343)&&g.space.probe(p,target,.31,true)>.98){
             Object.assign(p,target,{y:g.space.floor(target.x,target.z)})
          }else kind='wave'
       }
       if(!this.seat)p.yaw=aim(p,partner)
       partner.reaction={start:g.t,kind,yaw}
    }else if(!this.seat&&!this.low)p.yaw=g.cam.yaw
    Object.assign(p,stationary)
    this.current={kind,start:g.t,duration:times[kind],partner,beat:0}
    if(kind!=='squat'){
       this.angle(p.yaw,!!partner)
       g.resetKeys()
    }
 }
 sit(target){
    const g=this.g,p=g.player
    if(!this.available())return
    this.stop()
    this.seat={target,back:{x:p.x,z:p.z,y:p.y,yaw:p.yaw},start:g.t,elapsed:0}
    Object.assign(p,stationary,{x:target.x,z:target.z,y:target.y-.511,yaw:wrap(PI-target.angle)})
    this.angle(p.yaw)
    if(['library','reading'].includes(g.room?.door.kind)){
       this.start('read')
       if(target.lamp)g.note('入座自习','按 I 开关阅读灯，E 起身','book')
    }
    else if(this.tray)this.consume()
    else g.note('已坐下','E 起身　·　Q 动作　·　X 自拍','person')
    g.resetKeys()
 }
 consume(){
    if(!this.tray)return
    const {name,kind}=this.tray
    this.tray=null;this.start(kind)
    this.g.note(name,kind==='drink'?'休息一下':'开饭了','check')
 }
 step(moving){
    const a=this.current,g=this.g
    if(moving&&this.seat){this.stand();return false}
    if(a){
       const t=this.localTime
       if(t>=a.duration||moving&&a.kind!=='squat')this.stop()
       else {
          const beat=a.kind==='clap'?Math.floor(t*14/TAU+.5):a.kind==='jacks'?Math.floor(t/.475+.16):a.kind==='bump'&&t>.809?1:0
          if(beat>a.beat&&t<a.duration-.146){
             if(a.kind==='jacks')g.audio.step()
             else g.audio.noise(a.kind==='bump'?1050:1683,.093,.12)
             a.beat=beat
          }
       }
    }
    return !!this.seat||!!this.current&&!this.low
 }
 pose(){
    const g=this.g,a=this.current
    if(this.seat)this.seat.elapsed=g.t-this.seat.start
    let kind=a?.kind,t=this.localTime,duration=a?.duration||1
    if(g.selfie){
       kind=this.poseForPhoto
       t=g.t-this.poseStart+.39
       const max=times[kind]
       if(max<Infinity)t=.44+(t%(max-.77))
       duration=Infinity
    }
    if(g.player.duck){kind='squat';t=Math.max(.71,t);duration=Infinity}
    if(a?.trainer&&!g.selfie)moveWheels(a.trainer,t)
    if(a?.tap){
       a.tap.visible=!g.selfie&&t>.342&&t<3.137
       a.tap.scale.x=a.tap.scale.z=1+.129*Math.cos(t*22)
    }
    perform(g.hero,kind,t,duration,this.seat,g.player,!!g.world?.g.cloakroom?.stored,!g.player.ride&&!g.hoops&&!g.flying&&(this.tray?.carry?'meal':this.tray?.toGo))
    const soil=g.world?.crashes?.plots?.task
    if(soil&&kind==='squat'&&!g.inPhoto){
       const cycle=soil.clock*5.5,k=Math.min(1,t*3.2)
       g.hero.head.rotation.x-=.30*k
       g.hero.chest.rotation.x-=(.133+.041*Math.sin(cycle))*k
       for(const limb of g.hero.limbs){
          const s=limb.s,stroke=Math.sin(cycle+(soil.step===0?s*1.57:0))
          const x=soil.step===0?.24:soil.step===1?.12:.16+s*.094*stroke
          const y=soil.step===2?.31+.058*stroke:.126+.085*stroke
          reach(limb,s*x,y,-.48-.04*Math.cos(cycle+s),k,.53)
       }
    }
 }
 chair(){
    const g=this.g,p=g.player,room=g.room
    if(!this.allowed||this.seat)return null
    let limit=room?1.29:1.79,chair=null
    for(const s of (room||g.world).g.seats){
       if(s.taken)continue
       const d=dist(p,s)
       if(d>limit||Math.abs(s.y-p.y)>1.32)continue
       if(g.space.probe({x:p.x,y:p.y+1.37,z:p.z},{x:s.x,y:s.y+.652,z:s.z},.019,true)<.994)continue
       limit=d;chair=s
    }
    if(!chair)return null
    const text=['reading','library'].includes(room?.door.kind)?'坐下读书':this.tray?'坐下享用'+this.tray.name:'坐下 · '+chair.kind
    return hand('sit',text,{chair})
 }
 greet(){
    if(!this.allowed||this.current||this.seat)return null
    const partner=this.nearby(3.11)
    if(!partner)return null
    const kind=dist(this.g.player,partner)<1.89?'bump':'wave'
    return hand('greet',kind==='bump'?'和同学击掌':'向同学挥手',{partner,kind})
 }
 roomAction(){
    const g=this.g,room=g.room,p=g.player
    const exit=hand('leave',room.parent?'回到走廊':'返回室外')
    if(!room.g.match&&(!room.floor||room.floor===1)&&dist(room.spawn,p)<.82&&(!room.doorDirectory||p.y<.93))return exit
    let best=null,r=Infinity
    for(const s of room.g.stations){
       const d=dist(p,s)
       if(d>r||d>s.r||s.levelY!==undefined&&Math.abs(s.levelY-p.y)>1.029)continue
       if(g.space.probe({x:p.x,y:1.61+(s.levelY||0),z:p.z},{x:s.x,y:1.6+(s.levelY||0),z:s.z},.005)<.94)continue
       r=d;best=s
    }
    if(this.tray?.carry){
       const chair=this.chair()
       if(chair&&(!best||dist(p,chair.chair)<r))return chair
    }
    if(best)return hand('station',best.label,{station:best})
    if(room.floor)return null
    return this.chair()||(room.doorDirectory?null:exit)
 }
 fountain(){
   const g=this.g,p=g.player,f=g.world.g.fountain
   if(!f||!this.allowed||p.y>.54)return null
   const x=p.x-f.pos.x,z=p.z-f.pos.z,c=Math.cos(f.angle),s=Math.sin(f.angle)
   const dx=Math.max(0,Math.abs(x*c-z*s)-f.w/2),dz=Math.max(0,Math.abs(x*s+z*c)-f.d/2)
   if(dx*dx+dz*dz>2.26**2)return null
   return hand('fountain',['喷泉 · 切换为波浪','喷泉 · 关闭水柱','喷泉 · 开启水柱'][f.mode])
 }
 wish(){
   const g=this.g,p=g.player,tree=g.plan.wishTree
   if(!tree||!this.allowed||g.room||this.current||this.seat||p.y>.47||p.z<tree.z-.53||dist(p,tree)>2.029)return null
   return hand('wish',g.catalog.wish?'同心树 · 查看或重写心愿卡':'同心树 · 挂一张心愿卡')
 }
 locker(){
   const g=this.g,p=g.player,pt=g.plan.locker,store=g.world.g.cloakroom
   if(!pt||!store||p.y>.47||!p.grounded||dist(pt,p)>2.31||g.t-store.time<1.82)return null
   if(g.space.probe(p,pt,.093,true)<.984)return null
   return hand('locker',store.stored?'取回背包':'寄存背包', {pt})
 }
 outdoor(){
   const g=this.g,p=g.player
   if(!this.allowed||this.seat||p.y>1.08)return null
   if(this.current?.trainer)return hand('finishWheels','停止转轮')
   for(const pt of g.world.g.wheels||[]){
      if(p.y>.27||dist(p,pt)>1.775||g.space.probe(p,pt,.28,true)<.99)continue
      return hand('startWheels','转动双轮 · 肩部练习',{pt})
   }
   return null
 }
 use(action){
    const g=this.g,j=action.station
    if(action.type==='finishWheels'){this.stop();return true}
    if(action.type==='startWheels'){
       const v=action.pt,p=g.player
       if(!this.allowed||!g.space.free(v,.34))return true
       Object.assign(p,stationary,{x:v.x,z:v.z,y:g.space.floor(v.x,v.z),yaw:v.yaw})
       this.stop()
       g.cam.yaw=p.yaw
       this.start('wheels')
       this.current.trainer=v
       g.cam.yaw=wrap(v.yaw+1.03);g.cam.pitch=.179
       g.note('肩部转轮','双手跟着圆环往返 · E 或移动结束','person')
       return true
    }
    if(action.type==='wish'){openWish(g.ui);return true}
    if(action.type==='fountain'){
       const f=g.world.g.fountain
       if(!f||!this.allowed)return true
       f.mode=(f.mode+1)%3;f.on=f.mode!==2
       g.cam.yaw=aim(g.player,f.pos)
       this.start(f.on?'point':'wave')
       g.cam.yaw=wrap(aim(g.player,f.pos)-.228);g.cam.pitch=.163
       g.note(['喷泉 · 齐喷','喷泉 · 波浪','喷泉 · 已关闭'][f.mode],'游戏互动 · 再按 E 切换水型','check')
       g.audio.noise(861,.126,.063)
       return true
    }
    if(action.type==='locker'){
       if(!this.allowed)return true
       const p=g.player,v=action.pt,store=g.world.g.cloakroom
       if(!g.space.free(v,.34)){g.note('存包柜前有障碍','腾出柜门前的空间再试');return true}
       Object.assign(p,stationary,{x:v.x,z:v.z,y:.061,yaw:v.yaw})
       g.cam.yaw=v.yaw
       this.start('locker')
       g.cam.yaw=wrap(v.yaw-1.393);g.cam.pitch=.11
       store.stored=!store.stored;store.time=g.t
       g.audio.noise(873,.139,.122)
       g.note(store.stored?'已寄存背包':'已取回背包',store.stored?'研考临时柜 · 原处按 E 取回，换校区自动取回':'可以出发了','parcel')
       return true
    }
    if(action.type==='sit'){this.sit(action.chair);return true}
    if(action.type==='stand'){this.stand();return true}
    if(action.type==='greet'){this.start(action.kind,action.partner);return true}
    if(!j)return false
    this.stop()
    switch(j.kind){
       case 'stampPack':case 'stampDesign':case 'stampColor':case 'stampPress':usePress(g,j);break
       case 'robotKick':startMatch(g);break
       case 'robotDemo':{
          const unit=g.room.g.demonstrators[j.index]
          unit.demoAt=g.t
          g.cam.yaw=Math.atan2(unit.root.position.x-g.player.x,g.player.z-unit.root.position.z)
          const range=Math.hypot(g.player.x-unit.root.position.x,g.player.z-unit.root.position.z)
          g.cam.pitch=g.fp?Math.atan2(1.636-.53*unit.height,range):.162
          g.note(unit.type+' · 加速进化公开动作',j.index?'T2 步法演示 · t2_dance':'K1 抬腿演示 · k1_fight_001')
          break
       }
       case 'slides':{
          const name=nextSlide(g.room)
          const screen=g.room.g.studio.screen
          g.cam.yaw=screen?aim(g.player,screen):0
          g.cam.pitch=screen?-.05:-.118
          g.player.yaw=g.cam.yaw
          g.audio.noise(479,.067,.038)
          g.note(name+'校区 · 游戏实机照片','再按 E 切换下一张投影','camera')
          break
       }
       case 'ring':g.note('补光灯 · '+lightMode(g.room),'再按 E 在冷光、暖光和关闭之间切换','camera');break
       case 'write':g.ui.board();break
       case 'boothSeat':this.sit(j.seat);break
       case 'book':g.ui.readBook(j);break
       case 'act':case 'curtain':case 'lightDesk':desk(g,j.kind);break
       case 'chain':case 'tiles':g.ui.study(j.kind);break
       case 'dots':openDots(g.ui);break
       case 'cupPair':cupStart(g);break
       case 'campusQuiz':quizStart(g);break
       case 'tray':case 'fifth':openMeal(g.ui,j);break
       case 'rinse':{
          if(this.tray){g.note('手里端着餐点','用餐后可以空手洗手','person');break}
          this.start('rinse')
          if(!this.current)break
          const q=g.space.place(j,.321)
          Object.assign(g.player,{x:q.x,z:q.z,yaw:HALF})
          this.current.tap=j.tap
          this.angle(HALF,true)
          g.audio.noise(1154,.339,.084)
          break
       }
       case 'milkTea':getTea(g.ui);break
       case 'quiz':g.ui.quiz();break
       case 'meal':case 'drink':
          this.tray={kind:j.kind,name:j.name,toGo:j.toGo,carry:j.carry}
          g.note('已取'+j.name,j.toGo?'按 Y 品尝或带到室外':'找空座按 E 坐下享用，或按 Y 直接品尝','check')
          g.audio.success()
          break
       case 'stairs':g.ui.floors(j);break
       case 'windowDrape':j.toggle();g.audio.noise(560,.14,.055);break
       case 'classroom':g.nextRoom(j);break
       case 'exit':g.leaveRoom(true,true,j.side);break
    }
    return true
 }
 // A person beside the player can join a group photo. No NPC is moved
 // from their route. The camera frames the pair or falls back to a solo.
 portrait(on){
    const g=this.g,p=g.player,c=g.cam
    if(this.friend){
       const {l,yaw,shown,shadow}=this.friend
       l.a.root.rotation.y=yaw;l.a.root.visible=shown;l.shadow.visible=shadow
       this.friend=null
    }
    if(!on){p.yaw=g.poseYaw??p.yaw;return}
    this.poseForPhoto=this.current?.partner||this.current?.trainer?'selfie':(this.current?.kind||'selfie')
    this.poseStart=g.t
    const spot=!g.room&&g.nearSpot(16,p)
    c.yaw=this.seat?wrap(p.yaw+PI):spot?aim(p,{x:spot.tx,z:spot.tz}):g.beforePhoto.yaw
    c.pitch=.055
    this.composition=spot&&!this.seat?1:0
    const l=!this.seat&&this.nearby(2.62,false)
    if(l&&dist(l,p)>.59){
       const dir=aim(p,l)
       let yaw=wrap(dir+HALF)
       if(Math.abs(wrap(yaw-c.yaw))>HALF)yaw=wrap(yaw+PI)
       if(!spot||Math.abs(wrap(yaw-c.yaw))<.58){
          this.friend={l,yaw:l.a.root.rotation.y,shown:l.a.root.visible,shadow:l.shadow.visible}
          c.yaw=yaw
          this.composition=0
          l.a.root.visible=l.shadow.visible=true
       }
    }
    if(!this.seat&&!this.friend){
       const base={x:p.x,z:p.z,y:p.y+1.42}
       for(const da of [0,.52,-.52,1.04,-1.04,1.58,-1.58,2.35,-2.35,PI]){
          const t={...walk(p,c.yaw+da,-2.47),y:base.y+.25}
          if(g.space.probe(base,t,.12,true,true)>.64){c.yaw=wrap(c.yaw+da);break}
       }
    }
 }
 portraitCamera(){
    const g=this.g,p=g.player,c=g.cam,l=this.friend?.l
    c.pitch=clamp(c.pitch,-.49,.76)
    const base={x:l?(l.x+p.x)/2:p.x,z:l?(l.z+p.z)/2:p.z,y:p.y+(this.seat?1.126:this.poseForPhoto==='squat'?.902:1.041)}
    const len=l?2.32+dist(l,p)*.319:2.52
    const off=this.composition*(l?.53:1)*Math.min(1.2,len*.383*g.stage.camera.aspect*Math.tan(g.photoFov*PI/360))
    const far=walk(walk(base,c.yaw,-len*Math.cos(c.pitch)),c.yaw+HALF,off)
    far.y=base.y+len*Math.sin(c.pitch)
    const ratio=clamp(g.space.probe(base,far,.085,true,true)-.024,.075,1)
    const pos={x:base.x+(far.x-base.x)*ratio,y:base.y+(far.y-base.y)*ratio,z:base.z+(far.z-base.z)*ratio}
    if(!this.seat)p.yaw=aim(p,pos)
    if(l){
       l.a.root.rotation.y=-aim(l,pos)
       pose(l.a,l.phase,0,g.t+l.time)
       waveNPC(l.a,g.t%1.35+.48,'wave')
    }
    g.hero.root.rotation.y=-p.yaw
    return pos
 }
}
