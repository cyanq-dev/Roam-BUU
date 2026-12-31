import * as T from 'three'
import {PI,TAU,HALF,clamp,lerp,damp,wrap,dist,vec,dir,aim,pad,formatTime,walk} from './math.js'
import {bagPrompt,newTrolley,pickBags,returnBags,pushStep} from './trolley.js'
import {strike,advanceImpact,impactPose} from './impact.js'
import {Skills,shortcuts} from './skills.js'
import {skillPose} from './skill-poses.js'
import {StrikeEffects} from './skill-effects.js'
import {bodyView,eyes,bodyPose} from './body-view.js'
import {pushHandles} from './poses.js'
import {riderPose,twoWheels} from './riding.js'
import {cupKey,cupTick} from './cupping.js'
import {quizKey} from './beiyuan-hall.js'
import {matchKey,matchTick,releaseMatch,cancelStrike} from './robot-match.js'
import {robotCamera} from './robot-view.js'
import {performKey,performTick} from './theatre.js'
import {nearestCourt,playingCourt} from './basketball.js'
import {ballModel,newMatch,courtPose,courtCamera} from './court.js'
import {frameFor} from './cameras.js'
import {Cabin,driverEye} from './cabin.js'
import {Takeover} from './takeover.js'
import {CrashWorld} from './crashes.js'
import {wear} from './crash-physics.js'
import {makePitches,playPitches,kicking} from './pitch.js'
import {SkidTrails} from './skid-trails.js'
import {Climate} from './climate.js'
import {skies} from './stage.js'
import {makePlan,CAMPUSES} from './places.js'
import {sportsFor} from './sports-plan.js'
import {beginEvent,leaveEvent,sportEntry,positionForRace} from './events.js'
import {OpenWorld} from './open-world.js'
import {buildHeightField,useHeightField} from './shading.js'
import {Brush} from './geometry.js'
import {grounds} from './grounds.js'
import {architecture} from './architecture.js'
import {landscape,skyline,canopy} from './landscape.js'
import {student,pose,pedestrians,shadowShape} from './people.js'
import {styleOf,loadStyle,storeStyle,portraitData} from './style-book.js'
import {spawnVehicle,refreshVehicle,traffic,equipRide} from './vehicles.js'
import {discard} from './sculpt.js'
import {burst} from './play-art.js'
import {Collision,Routes,drive,lengthOf} from './physics.js'
import {outfit} from './maker.js'
import {CampusCrowd} from './crowd.js'
import {CampusLife} from './life.js'
import {makeRoom} from './rooms.js'
import {Album,CampusSound} from './progress.js'

const delayFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
const closest=(list,pt,allowed=Infinity)=>{
   let found=null
   for(const q of list){
     const d=dist(pt,q)
     if(d<=allowed){allowed=d;found=q}
   }
   return found
}
function releaseWorld(w){
 if(!w)return
 w.g.dispose()
 discard(w.moving)
}
function createWorld(stage,index){
 const p=makePlan(index),g=new Brush(stage,p)
 grounds(g);architecture(g);landscape(g);skyline(g);canopy(g)
 buildHeightField(g)
 g.flush()
 const moving=new T.Group()
 const cars=p.vehicles.map((v,i)=>spawnVehicle({...v,unit:i+1},moving,stage))
 const space=new Collision(p,g.blocks)
 space.setVehicles(cars)
 const roadCars=traffic(stage,p,moving,space,g.doors)
 space.traffic=roadCars.blocks
 const routes=new Routes(space)
 const people=pedestrians(p,space,routes,moving)
 const pitches=makePitches(p,moving)
 const trolley=newTrolley(p,space,moving)
 const world={p,g,space,routes,cars,people,roadCars,moving,pitches,trolley,sports:sportsFor(p)}
 world.street=new OpenWorld(world)
 world.crashes=new CrashWorld(world)
 world.skids=new SkidTrails(moving)
 world.crowd=new CampusCrowd(world)
 return world
}
export class Game{
 constructor(stage,notebook){
    this.stage=stage;this.book=notebook;this.honors=notebook.honors
    this.settings=notebook.settings
    this.album=new Album()
    this.audio=new CampusSound(this.settings.sound)
    this.world=null;this.room=null
    this.style=loadStyle(this.settings.look)
    this.portrait=portraitData()
    this.hero=student({hero:true,look:this.settings.look,style:this.style,photo:this.portrait})
    outfit(this.hero,this.settings.pin)
    this.shadow=shadowShape(1.28,.85,.68)
    stage.scene.add(this.hero.root,this.shadow)
    stage.weather(this.settings.light,true)
    this.climate=new Climate(this)
    this.player={x:0,z:0,y:.06,yaw:0,speed:0,phase:0,ride:null,vx:0,vz:0,vy:0,grounded:true}
    this.cam={yaw:0,pitch:.116,first:false,dist:5.22,pull:5.22,lockedUntil:0}
    this.panel='';this.inPhoto=false;this.flying=null;this.noHud=false
    this.keys=new Set()
    this.race=null;this.job=null;this.guide=null;this.line=[]
    this.hoops=null;this.ball=null;this.sport=null
    this.life=new CampusLife(this);this.selfie=false
    this.takeover=new Takeover(this)
    this.skills=new Skills(this)
    this.skills.fx=new StrikeEffects(stage)
    this.busy=false;this.t=0;this.frame=0;this.taking=false;this.clock=0
    this.savingAt=0;this.lastRoute=0;this.hidden=document.hidden
    this.ui=null
    this.pins=new T.Group()
    this.stage.scene.add(this.pins)
    this.initPins()
 }
 get plan(){return this.world.p}
 get lensGame(){return this.snowRange||this.grove}
 get focus(){return this.flying||this.player}
 get space(){return this.room?.space||this.world.space}
 get active(){return !this.duo?.net?.returning&&!this.busy&&!this.panel&&!this.hidden&&!this.duo?.match?.blocked}
 get seatedRide(){return this.player.ride||this.duo?.passenger?.vehicle}
 get fp(){
   if(this.sport)return false
   if(this.room&&(!this.life.third||this.life.low))return !this.room.follow
   return this.cam.first
 }
 get selected(){return this.nearSpot(22)||this.nearSpot()}
 get catalog(){return this.book.data}
 get light(){return this.stage.currentLight||skies[this.settings.light]}
 parkingSpot(v){
   const space=this.world.space,car=v.type==='car'
   const places=[-HALF,HALF,PI,0].map((a,i)=>walk(v,v.yaw+a,car?(i<2?1.83:3.13):(i<2?1.24:1.74)))
   const pos=places.find(p=>space.free(p,.46)&&space.probe(p,v,.1)>.98)||space.place(v,.48)
   return {x:pos.x,z:pos.z,yaw:aim(pos,v),parked:this.world.cars.indexOf(v),
     name:v.label,text:this.ui.touch?'抵达后点下方按钮上车，右上角眼睛按钮切换视角。':car?'走近后按 F 上车。按 V 进入驾驶座，空格刹车。':'按 F 骑行，Q 左踹，E 右踹。空地按 '+(v.type==='bicycle'?'N':'G')+' 叫车。'}
 }
 nearSpot(r=Infinity,pt=this.focus){return closest(this.plan.stops,pt,r)}
 get count(){return this.book.count(this.plan.id)}
 get recordKey(){return this.plan.id+':race:'+(this.race?.index||0)+(this.race?.mode?':'+this.race.mode:'')}
 get visibleTask(){
    if(this.sport)return this.sport.title
    if(this.push)return '迎新志愿者'
    if(this.hoops)return '五点投篮'
    if(this.race)return this.race.title
    if(this.job)return this.job.name
    if(this.guide)return this.guide.name
    return this.count===this.plan.stops.length?'自由漫游':'校园留影'
 }
 note(text,sub='',tone='info'){this.ui?.toast(text,sub,tone)}
 resetKeys(){
    this.keys.clear()
    cancelStrike(this)
    this.ui?.touch?.reset()
    this.sport?.cancelHold?.()
    if(this.hoops?.phase==='hold')this.hoops.ready()
    this.ui?.releaseDrag()
 }
 setLook(i){
   this.dress({...this.style,shirt:i,frame:i%2,cut:i%2},this.portrait)
 }
 dress(choice,portrait=''){
   const old=this.hero,applied=styleOf(choice)
   this.hero=student({hero:true,style:applied,photo:portrait})
   this.style=applied;this.portrait=portrait
   this.settings.look=applied.shirt<6?applied.shirt:applied.frame
   this.stage.scene.add(this.hero.root)
   outfit(this.hero,this.settings.pin)
   this.sport?.outfit?.()
   if(old)discard(old.root)
   const ride=this.player.ride||this.world?.called?.v
   if(ride)equipRide(ride,this.stage,applied[ride.type])
   this.syncPlayer(0)
   this.panelDirty=true
   this.book.save()
   this.duo?.introduce()
   return storeStyle(applied,portrait)
 }
 setLight(i){
   if(!this.climate.change('light',i%skies.length))return
   this.note(this.light.label+'  '+this.light.time,'','sun')
 }
 remember(){
    if(this.honors?.dirty)this.book.save()
    const s=this.player
    if(!this.world||this.room||this.race||this.push||this.hoops||this.sport||this.busy||this.life.seat||this.inPhoto||this.takeover.locked||this.duo?.passenger?.aboard)return
    // Position saves happen only on valid ground, outside vehicles and timed activities.
    const pt=this.world.space.place(s,.38)
    this.catalog.positions[this.plan.id]={x:pt.x,z:pt.z,y:this.world.space.floor(pt.x,pt.z,s.y),yaw:this.cam.yaw,survey:2}
    this.book.save()
 }
 teleport(pt,{remember=false,radius=.4}={}){
   this.duo?.passenger?.leave()
   this.takeover.abort()
   this.world.crowd.recoil=0
   this.world.crashes.plots.cancel(this)
   this.world.crashes.plots.view=null
   if(this.push)returnBags(this)
   if(this.inPhoto)this.stopPhoto()
   this.life.cancel(true)
   if(this.room)this.leaveRoom(false)
   if(this.flying)this.flight()
   if(this.player.ride)this.offVehicle(true)
   this.world.called=null
   const v=this.space.place(pt,radius)
   Object.assign(this.player,{duck:false,x:v.x,z:v.z,y:this.space.floor(v.x,v.z,pt.y),yaw:pt.yaw||0,vx:0,vy:0,vz:0,speed:0,grounded:true,ride:null})
   Object.assign(this.cam,{yaw:this.player.yaw,pitch:.116,pull:this.cam.dist,lockedUntil:0})
   this.resetKeys()
   this.world.roadCars.refocus(this.focus)
   this.takeover.tick(true)
   this.syncPlayer(0)
   this.updateCamera(.2)
   if(remember)this.remember()
 }
 async visit(index,mode='gate'){
   if(this.busy||!CAMPUSES[index])return
   this.takeover.abort()
   if(this.duo?.connected&&!this.duo.opening){this.duo.propose({kind:'travel',campus:index});return}
   if(this.world?.p.index===index&&mode!=='resume'){
     this.cancelActivity()
     this.ui.close()
     this.teleport(this.plan.spawn)
     this.note(this.plan.name+'校区','已回到出发点','pin')
     return
   }
   this.remember()
   this.busy=true
   this.resetKeys()
   this.ui.close()
   this.ui.loading(true,'正在进入'+CAMPUSES[index].name+'校区',.57)
   await delayFrame()
   const old=this.world
   let next
   try{
     next=createWorld(this.stage,index)
     this.ui.loading(true,'正在整理地标与路线',.88)
     this.cancelActivity()
     if(this.inPhoto)this.stopPhoto()
     this.life.cancel(true)
     if(this.room)this.leaveRoom(false)
     if(this.player.ride)this.offVehicle(true)
     this.flying=null;this.inPhoto=false;this.noHud=false;this.availableFrame=this.postcard=null
     this.world=next
     this.stage.scene.add(next.g.group,next.moving)
     const saved=this.catalog.positions[this.plan.id]
     let pt=mode==='resume'&&saved?.survey===2&&[saved.x,saved.z,saved.yaw].every(Number.isFinite)&&next.space.free(saved,.35)?saved:this.plan.spawn
     this.teleport(pt)
     this.ui.prepare()
     if(old){old.g.group.visible=false;old.moving.visible=false}
     this.draw(.016)
     this.book.visit(index)
     releaseWorld(old)
     this.ui.loading(true,'即将抵达',1)
     await delayFrame()
     this.ui.loading(false)
     this.busy=false
     this.savingAt=this.t+8
     if(old)this.note(this.plan.name+'校区',this.plan.feature,'pin')
     if(!this.book.local)this.note('浏览器限制了本地存档','本次游戏仍然可以正常游玩')
   }catch(e){
     this.busy=false
     if(old&&old.g.group.parent){
       if(next)releaseWorld(next)
       this.world=old
       old.g.group.visible=true;old.moving.visible=true
       this.teleport(old.p.spawn);this.ui.prepare()
       this.ui.loading(false);this.note('校区载入失败','请重试或切换至节能画质')
       console.error(e)
     }else throw e
   }
 }
 changeView(){
   if(this.flying||this.inPhoto)return
   if(this.room&&(!this.life.third||this.life.low))this.room.follow=!this.room.follow
   else this.cam.first=!this.cam.first
   if(this.fp&&this.life.third)this.cam.yaw=this.player.yaw
   this.cam.pitch=this.fp?(this.seatedRide?.type==='car'?.152:this.life.seat?.72:.018):.116
   this.note(this.fp?'第一人称':'第三人称',this.fp&&!this.player.ride?(this.ui.touch?'下滑画面看身体':'鼠标下移或按 ↓ 看身体'):'','eye')
 }
 rotate(dx,dy){
    if(this.room?.match)return
    if(!this.active||this.hoops||this.sport&&!this.sport.freeMotion&&this.sport.kind!=='track')return
    const k=.00365*this.settings.sensitivity*(this.inPhoto?.62:1)
    this.cam.yaw=wrap(this.cam.yaw+dx*k)
    this.cam.pitch=clamp(this.cam.pitch+dy*k,this.fp||this.inPhoto? -1.25:-.75,bodyView(this)?1.536:1.43)
    this.snowRange?.constrain()
    this.cam.lockedUntil=this.t+1.3
 }
 zoom(delta){
    if(this.snowRange)return
    if(this.room?.match)return
    if(this.hoops||this.sport&&!this.sport.freeMotion&&this.sport.kind!=='track')return
    if(this.inPhoto)this.photoFov=clamp(this.photoFov+delta*.039,this.postcard?.buildingTitle?7:24,87)
    else if(this.flying)this.flying.y=clamp(this.flying.y-delta*.065,7,315)
    else this.cam.dist=clamp(this.cam.dist+delta*.004,2.74,9.8)
 }
 flight(){
    if(this.push){this.note('推车时请留在地面','按 Esc 结束送行李任务');return}
    if(this.hoops||this.race||this.room||this.inPhoto)return
    if(this.flying){
       const old=this.flying
       this.flying=null
       this.cam.yaw=old.yawBefore;this.cam.pitch=old.pitchBefore
       this.note('已返回地面','','person')
    }else{
       if(this.player.ride&&Math.abs(this.player.ride.speed)>.6){this.note('先停稳车辆再起飞');return}
       this.life.cancel()
       this.flying={...walk(this.player,this.cam.yaw,-48),y:59,yawBefore:this.cam.yaw,pitchBefore:this.cam.pitch}
       this.cam.pitch=.57
       this.note('航拍模式','空格升高 · Ctrl 降低 · I 认楼 · C 返回','drone')
    }
    this.resetKeys()
 }
 updateCamera(dt){
   if(this.takeover.scene){this.takeover.camera();return}
   const first=bodyView(this)
   this.hero.head.visible=this.hero.chest.neck.visible=!first;this.hero.shadowHead.visible=first
   if(this.sport&&!this.sport.freeMotion){this.sport.camera();return}
   if(this.room?.match){robotCamera(this,dt);return}
   if(this.hoops){courtCamera(this);return}
   const {stage,player:p,cam:c}=this
   const camera=stage.camera
   if(this.snowRange?.stage==='play')this.snowRange.constrain()
   const riding=this.seatedRide,car=riding?.type==='car'
   let pos,fov=56,viewYaw=c.yaw,framing
   if(this.room?.cupping){
      const {x,z}=this.room.g.samples
      pos={x,y:1.647,z:z+.407}
      c.pitch=1.184;c.yaw=0;fov=Math.max(52.4,2*Math.atan(.61/camera.aspect)*180/PI)
   }else if(this.room?.visualQuiz){
      pos={x:0,y:2.34,z:6.833}
      c.pitch=.104;c.yaw=0;fov=Math.max(35.33,2*Math.atan(.674/camera.aspect)*180/PI)
   }else if(this.room?.show){
      const t=this.t-this.room.show.started
      const w=.57*Math.sin(t*.46)
      pos={x:w,y:2.186,z:-.016+.157*Math.sin(t*.56)}
      c.pitch=.068;c.yaw=-Math.atan2(w,5.128+pos.z);fov=43
   }else if(this.flying){
      pos=this.flying;fov=62
   }else if(this.inPhoto){
      pos=this.selfie?this.life.portraitCamera():this.postcard?.pos||{x:p.x,y:p.y+(car?1.89:1.677)+this.life.height,z:p.z}
   }else if(this.fp){
      const v=riding||p
      pos=car?driverEye(v,this.duo?.passenger?.aboard):this.duo?.passenger?.aboard?{...walk(p,c.yaw,.11),y:p.y+1.66}:eyes(this)
      fov=car?78:68
   }else{
      const act=this.life.third,seat=!!this.life.seat,t=this.life.current?.partner
      const base={x:t?(p.x+t.x)/2:p.x,y:p.y+(this.sport?.disguised?.69:car?1.27:seat?1.139:1.316+this.life.height),z:t?(p.z+t.z)/2:p.z}
      // Ease off the central backpack silhouette while keeping the actual
      // aim, mouse sensitivity and walk direction unchanged.
      const mix=(!act&&!riding&&!this.push)?this.skills.framing:0
      if(mix){
         const center={...walk(p,c.yaw,.49*mix),y:base.y}
         const clear=this.space.probe(base,center,.214,true,true)
         base.x=lerp(p.x,center.x,clear);base.z=lerp(p.z,center.z,clear)
         viewYaw-=.696*mix
      }
      framing=this.world.crashes.plots.frame(this,base,dt)
      if(framing)viewYaw=framing.yaw
      const pitch=clamp((framing?.pitch??c.pitch)+(car?.26:act&&!this.life.low?-.052:.127),-.127,1.485)
      let len=(this.life.third?Math.min(seat?2.729:3.24,c.dist):c.dist)+(riding?(car?2.65:1.06)+Math.abs(riding.speed)*.04:0)
      if(this.sport?.kind==='flag'||this.sport?.kind==='hide')len+=1.12
      len=lerp(len,Math.min(len,4.01),mix)
      const delta={x:-Math.sin(viewYaw)*Math.cos(pitch),y:Math.sin(pitch),z:Math.cos(viewYaw)*Math.cos(pitch)}
      if(this.push){
         delta.x+=.223*Math.cos(c.yaw)
         delta.z+=.223*Math.sin(c.yaw)
      }
      const low=Math.min(0,p.y-.061)
      const reach={x:base.x+len*delta.x,y:Math.max(low+.35,base.y+len*delta.y),z:base.z+len*delta.z}
      const hit=this.space.probe(base,reach,act?.087:.21,true,true)
      const d=Math.max(.145,len*hit-(hit<1?.153:0))
      c.pull=d<c.pull?d:damp(c.pull,d,9.6,dt)
      pos={x:base.x+delta.x*c.pull,y:Math.max(low+.37,base.y+delta.y*c.pull),z:base.z+delta.z*c.pull}
      fov+=riding?Math.min(7,Math.abs(riding.speed)*.38):clamp(p.speed-3,0,3)*.9
   }
   if(car&&riding.crash&&!this.inPhoto&&!this.flying){
      const q=(this.t-riding.crash.at)/.26
      if(q>=0&&q<1)fov+=riding.crash.power*Math.sin(PI*q)*(1-q)*4
   }
   if(this.inPhoto)fov=this.photoFov
   if(camera.aspect<1)fov+=this.inPhoto?0:10
   const attack=this.skills.current
   let tilt=0
   if(attack&&first){
      // Hold a level horizon through a spin. Anticipate the foot instead
      // of whipping the player's view around with the torso.
      const w=Math.sin(attack.phase*PI)**2
      const low=attack.m.id==='sweep'||attack.m.id==='roll'
      pos.y+=attack.lift*.76-(low?.43:0)*w
      tilt=(low?.37:attack.m.part==='foot'?.186:.081)*w*clamp(1-c.pitch/.96,0,1)
   }
   camera.position.set(pos.x,pos.y,pos.z)
   camera.rotation.set(-(framing?.pitch??c.pitch)-tilt,-viewYaw,0,'YXZ')
   if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
   camera.updateMatrixWorld()
   const show=first||this.room?.show||this.selfie||this.flying||(!this.inPhoto&&!this.fp&&c.pull>.86)
   this.hero.root.visible=!!show&&!car&&!this.room?.cupping&&!this.sport?.disguised
   this.shadow.visible=this.hero.root.visible&&!riding&&!this.life.seat
   if(riding)riding.root.visible=!!this.flying||!this.inPhoto&&(!this.fp||!car)
   const fog=stage.scene.fog
   fog.density=this.light.density*(this.flying?.52:1)
 }
 goRoom(door){
   if(this.room||this.flying||this.player.ride||this.race||this.push)return
   this.life.cancel(true)
   if(door.directory)return this.ui.directory(door)
   this.enterSpace(door)
 }
 enterSpace(door){
   const room=makeRoom(this.stage,door,this.plan.index)
   room.prev={x:this.player.x,z:this.player.z,y:this.player.y,yaw:this.cam.yaw}
   this.installRoom(room)
 }
 installRoom(room,target=room.spawn){
   this.life.cancel(true)
   if(this.room){
      room.prev=this.room.prev;room.follow=this.room.follow
      this.room.g.dispose()
   }
   this.room=room
   this.world.g.group.visible=this.world.moving.visible=false
   this.stage.scene.add(room.g.group)
   const pt=room.space.place(target,.34)
   Object.assign(this.player,{duck:false,x:pt.x,z:pt.z,y:room.space.floor(pt.x,pt.z),yaw:pt.yaw||0,vy:0,vx:0,vz:0,speed:0,grounded:true})
   this.cam.pitch=.012;this.cam.yaw=this.player.yaw
   this.note(room.title||room.door.caption||room.door.name,room.welcome||'靠近互动点按 E','door')
   this.resetKeys();this.syncPlayer(0);this.updateCamera(.1)
 }
 changeFloor(level,station){
   const old=this.room
   if(!old?.floor||level===old.floor||!Number.isInteger(level)||level<1||level>5)return
   const room=makeRoom(this.stage,old.door,this.plan.index,{level})
   const stairs=room.g.stations.filter(s=>s.kind==='stairs')
   const t=stairs.find(s=>s.key===station.key)||stairs.find(s=>s.key==='m')
   const yaw=wrap(PI-t.angle)
   this.installRoom(room,{...walk(t,yaw,1.46),yaw})
 }
 nextRoom(classroom){
   const old=this.room
   if(!old?.floor||!classroom)return
   const yaw=wrap(PI-classroom.angle),pos={...walk(classroom,yaw,1.18),yaw}
   const parent={level:old.floor,pos,number:classroom.number}
   const room=makeRoom(this.stage,old.door,this.plan.index,{parent,classroom,campus:this.plan})
   this.installRoom(room)
 }
 leaveRoom(notice=true,outer=false,side=null){
   if(!this.room)return
   const takeaway=notice&&this.life.tray?.toGo?this.life.tray:null
   if(this.inPhoto)this.stopPhoto()
   this.life.cancel(true)
   const old=this.room
   if(old.parent&&!outer&&notice){
      const room=makeRoom(this.stage,old.door,this.plan.index,{level:old.parent.level})
      this.installRoom(room,old.parent.pos)
      return
   }
   if(side){
      const target=this.world.g.doors.find(v=>v.roomPlan===old.door.roomPlan&&v.side===side)
      if(target)old.prev={...target,yaw:wrap(target.yaw+PI)}
   }
   if(old.door.area==='congyou')old.prev.yaw=wrap(PI-old.door.angle)
   old.g.dispose();this.room=null
   this.world.g.group.visible=this.world.moving.visible=true
   this.teleport(old.prev)
   if(takeaway)this.life.tray=takeaway
   if(notice)this.note('回到室外',old.door.caption||old.door.name,'door')
 }
 nearVehicle(radius=5.6){
    const {called,cars}=this.world
    if(called&&!called.v.away&&!called.v.drift&&dist(called,this.player)<1.17&&dist(called.v,this.player)<=radius)return called.v
    return closest(cars.filter(v=>!v.away&&!v.drift),this.player,radius)
 }
 vehicle(){
    if(this.room||this.flying||this.inPhoto||this.race||this.sport||this.hoops||this.takeover.locked||this.duo?.passenger?.aboard)return
    const p=this.player
    if(p.ride){this.offVehicle();return}
    if(this.takeover.request())return
    const v=this.nearVehicle()
    if(!v){this.note('没有靠近的车辆',this.ui.touch?'点右上角「•••」叫车，或在地图上找车':'G 呼叫电动车 · N 呼叫自行车','car');return}
    if(this.space.probe(p,v,.05)<.97){this.note('请走到车辆旁边');return}
    this.mount(v)
 }
 mount(v,transferred=false){
    const p=this.player
    this.life.cancel()
    this.world.called=null
    if(!transferred)equipRide(v,this.stage,this.style[v.type])
    else if(!this.world.cars.includes(v))this.world.cars.push(v)
    p.ride=v
    this.takeover.link.board(v)
    v.speed=0;v.steer=0;v.slip=0;v.braking=false;v.crash=null
    this.world.space.setVehicles(this.world.cars,v)
    Object.assign(p,{x:v.x,z:v.z,y:.06,yaw:v.yaw,vx:0,vz:0,vy:0,speed:0,grounded:true,duck:false})
    this.cam.yaw=v.yaw;this.cam.pitch=this.cam.first?.152:.142
    this.resetKeys()
    this.audio.noise(530,.16,.24)
    if(transferred)this.honors?.add('take')
    if(transferred)this.note('已接管 · '+v.label,this.ui.touch?'摇杆控制方向 · 点下车返回步行':'W 加速 · Shift 转弯漂移 · 空格刹车 · F 下车',v.type)
    else if(twoWheels(v))this.note('正在骑行 · '+v.label,this.ui.touch?'摇杆控制骑行 · 点右侧按键向两边踹':'Q 左踹 · E 右踹 · 锁定鼠标后也可按左右键',v.type)
    else if(this.climate.snow>.5)this.note('雪地行车 · '+v.label,'转弯自动漂移，反打方向续分，提前刹车','snow')
    else this.note('已上车 · '+v.label,this.ui.touch?'摇杆前推加速，后拉刹车或倒车':'W 加速 · S 刹车或倒车 · F 下车','car')
 }
 offVehicle(force=false){
    const p=this.player,v=p.ride
    if(!v)return
    if(!force&&(v.drift||Math.abs(v.speed)>2.3)){this.note('请先减速',this.ui.touch?'长按右下角刹车':'按住空格刹车','car');return}
    this.duo?.passenger?.leave()
    this.world.crashes.cancelRepair(this)
    this.world.skids?.settle(this)
    this.world.crashes.stop(v)
    this.skills.reset()
    v.speed=v.steer=v.slip=0;v.root.visible=true;refreshVehicle(v,0)
    p.ride=null
    this.space.setVehicles(this.world.cars)
    const side=v.type==='car'?1.72:1.06
    const pts=[-1,1].map(s=>walk(v,v.yaw+s*HALF,side))
    const pos=pts.find(pt=>this.space.free(pt,.42))||this.space.place(pts[0],.44)
    Object.assign(p,{x:pos.x,z:pos.z,y:this.space.floor(pos.x,pos.z,v.y),yaw:v.yaw,vx:0,vz:0,vy:0,speed:0,grounded:true})
    this.cam.pitch=.118;this.cam.yaw=v.yaw
    this.resetKeys()
    if(!force){this.audio.noise(450,.15,.33);this.note('已下车','','person')}
 }
 summon(type='scooter'){
   if(this.player.ride||this.room||this.flying||this.race||this.inPhoto||this.hoops||this.push)return
   if(type!=='scooter'&&type!=='bicycle')return
   this.life.cancel()
   const p=this.player,w=this.world
   let v=closest(w.cars.filter(v=>!v.away&&!v.drift&&v.type===type),p)
   if(!v&&type!=='bicycle')return
   w.called=null
   this.space.setVehicles(w.cars,v)
   let pt
   for(const angle of [0,.65,-.65,1.15,-1.15,HALF,-HALF,PI]){
     const q=walk(p,this.cam.yaw+angle,2.83)
     if(!this.space.free(q,1.17)||this.space.probe(p,q,.18,true)<.999)continue
     if(Math.abs(this.space.floor(q.x,q.z)-.061)>.25||w.people.list.some(l=>dist(q,l)<1.08))continue
     pt=q;break
   }
   if(pt){
     if(!v){
        v=spawnVehicle({type,...pt,yaw:this.cam.yaw,color:0x19b8ae},w.moving,this.stage)
        w.cars.push(v)
     }
     equipRide(v,this.stage,this.style[v.type])
     Object.assign(v,pt,{yaw:this.cam.yaw,speed:0,steer:0,braking:false})
     w.called={x:p.x,z:p.z,v}
     refreshVehicle(v,0);this.note(v.label+'已到身边',this.ui.touch?'轻触「骑行」上车': '按 F 骑行 · Q 左踹 · E 右踹',v.type)
   }else this.note('这里空间较小','走到空地再试一次')
   this.space.setVehicles(w.cars)
 }
 reset(){
   if(this.sport){this.startSport(this.sport.retry);return}
   if(this.hoops){this.startHoops(this.hoops.court);return}
   if(this.race){this.startRace(this.race.index);return}
   if(this.room){this.leaveRoom(true,true);return}
   if(this.job){this.guide=null;this.job=null}
   this.guide=null;this.line=[]
   this.teleport(this.plan.spawn)
   this.note('已回到出发点',this.plan.name+'校区','pin')
 }


 initPins(){
   const geo=new T.RingGeometry(.85,1,64)
   this.targetRing=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffc22c,transparent:true,opacity:.88,side:T.DoubleSide,toneMapped:false,depthWrite:false}))
   this.targetRing.rotation.x=-HALF
   this.pins.add(this.targetRing)
   this.arch=new T.Mesh(new T.TorusGeometry(1,.034,6,44,PI),new T.MeshBasicMaterial({color:0xffcb40,transparent:true,opacity:.68,toneMapped:false}))
   this.pins.add(this.arch)
   this.roadDots=new T.InstancedMesh(new T.CircleGeometry(1,8).rotateX(-HALF),new T.MeshBasicMaterial({color:0xffd15c,toneMapped:false,transparent:true,opacity:.81,depthWrite:false}),40)
   this.roadDots.frustumCulled=false
   this.pins.add(this.roadDots)
 }
 get activeStop(){return this.sport?.target||(this.race?this.race.points[this.race.point]:this.guide)}
 updatePins(){
   const target=this.activeStop
   this.pins.visible=!!target&&!this.room&&!this.inPhoto&&!this.noHud
   if(!this.pins.visible)return
   const ring=this.targetRing
   const r=this.race?this.race.radius:1.49
   ring.position.set(target.x,this.space.floor(target.x,target.z)+.047,target.z)
   ring.scale.setScalar(r*(1+.053*Math.sin(this.t*3.5)))
   ring.material.opacity=.72+.14*Math.sin(this.t*3.8)
   const now=!!this.race
   this.arch.visible=now
   if(now){
     this.arch.position.copy(ring.position)
     this.arch.scale.setScalar(r)
     this.arch.rotation.y=-this.cam.yaw
   }
   const tmp=new T.Matrix4()
   const trail=this.line
   let count=0
   for(let i=1;i<trail.length&&count<40;i++){
     const a=trail[i-1],b=trail[i],L=dist(a,b)
     for(let t=1.31;t<L&&count<40;t+=1.97){
       const x=lerp(a.x,b.x,t/L),z=lerp(a.z,b.z,t/L)
       if(Math.hypot(this.player.x-x,this.player.z-z)>77)continue
       tmp.makeScale(.119,1,.119);tmp.setPosition(x,this.space.floor(x,z)+.049,z)
       this.roadDots.setMatrixAt(count++,tmp)
     }
   }
   this.roadDots.count=count
   this.roadDots.instanceMatrix.needsUpdate=true
 }
 nav(pt,type='place',show=true){
   this.guide=pt?{...pt,type}:null
   this.line=[]
   this.lastRoute=0
   this.path()
   if(show&&pt)this.note('导航至'+pt.name,'地面光点和小地图会显示路线','route')
 }
 path(){
   if(this.sport?.freeMotion){this.line=this.sport.line;return}
   if(!this.activeStop||this.room){this.line=[];return}
   if(this.guide?.type==='host'){
      const host=this.world.people.hosts[this.guide.hostIndex]
      if(host){this.guide.x=host.x;this.guide.z=host.z}
   }
   const p=this.player
   if(this.t<this.lastRoute&&this.line.length>1){
     this.line[0]=vec(p.x,p.z)
     return
   }
   const q=this.activeStop
   this.line=this.world.routes.route(p,q)
   if(!this.line.length)this.line=[vec(p.x,p.z),vec(q.x,q.z)]
   this.lastRoute=this.t+(p.ride?.56:1.11)
 }
 fastTravel(pt){
   this.cancelActivity()
   this.ui.close()
   this.teleport(pt,{remember:true})
   this.note('抵达'+pt.name,this.plan.name+'校区','pin')
 }
 setDestination(pt){
   if(!this.canNavigate())return
   if(this.room)this.leaveRoom(false)
   if(this.flying)this.flight()
   this.ui.close()
   this.nav(pt,pt.key?.includes(':roam:shard:')?'shard':'place')
 }
 canNavigate(){
   if(this.push||this.hoops||this.sport||this.race||this.job){this.note('活动进行中','在任务面板结束当前活动后可更改路线');return false}
   return true
 }
 jobDone(i){return !!this.catalog.jobs[this.plan.id+'-'+i]}
 guideHost(i,teleport=false){
    const host=this.world.people.hosts[i]
    const pt={x:host.x,z:host.z,name:host.name,yaw:aim(this.player,host),hostIndex:i}
    this.cancelActivity()
    this.ui.close()
    if(this.room)this.leaveRoom(false)
    if(this.flying)this.flight()
    if(teleport){
       const target=this.plan.stops[this.plan.errands[i].from]
       const q=walk(pt,aim(pt,target),2.73)
       this.teleport({...q,yaw:aim(q,pt)})
    }
    this.nav(pt,'host',!teleport)
 }
 startJob(i){
   const job=this.plan.errands[i]
   if(!job)return
   this.ui.close()
   this.job={...job,index:i}
   this.nav(this.plan.stops[job.to],'drop',false)
   this.note(job.name,'前往'+this.guide.name+'，按 E 交付','parcel')
   this.audio.success()
 }
 finishJob(){
   const j=this.job
   if(!j)return
   const key=this.plan.id+'-'+j.index
   this.catalog.jobs[key]=Date.now()
   this.book.save()
   this.job=null
   this.nav(null)
   this.audio.success()
   this.ui.dialog({icon:'check',caption:'委托完成',title:j.name,text:j.end,ok:'继续漫游',done:()=>this.ui.close()})
 }
 cancelActivity(show=false){
   if(this.duo?.match&&!this.duo.opening){this.duo.fail();return}
   leaveEvent(this)
   if(this.push)returnBags(this)
   this.stopHoops()
   this.race=null;this.job=null;this.nav(null)
   if(show)this.note('已结束引导','可以继续自由漫游','route')
 }
 get hoopKey(){return this.plan.id+':hoops'}
 startSport(options){beginEvent(this,options)}
 practice(){
   const pitches=this.world.pitches
   if(!pitches.length)return
   const origin=this.room?.prev||this.player
   const pitch=[...pitches].sort((a,b)=>dist(origin,a.track)-dist(origin,b.track))[0]
   this.ui.close()
   this.cancelActivity()
   if(this.duo?.connected){
      const b=pitch.ball
      this.teleport({...walk(b.pos,-b.track.angle,-1.1),yaw:-b.track.angle});return
   }
   pitch.ball.reset(true)
   this.teleport(pitch.ball.spawn)
   this.cam.pitch=this.fp?.42:.174
   this.noHud=false
   this.note('自由射门',this.ui.touch?'走近足球带球 · 对准球门点射门':'靠近球按空格射门 · Shift + 空格强射','soccer')
 }
 shoot(ball,strong=false){
   if(!ball.available(this.player))return
   const hard=strong||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')
   this.player.yaw=this.cam.yaw
   this.kickAt=this.t
   if(this.duo?.connected)this.duo.fields.shot(ball,!!hard)
   else ball.strike(this.cam.yaw,hard)
   this.audio.noise(370,.146,.68)
   this.audio.tone(148,47,.123,.113)
 }
 startHoops(court=nearestCourt(this.plan,this.player)){
   if(!court)return
   if(this.duo?.connected&&!this.duo.opening){this.duo.propose({kind:'hoops',venue:Math.max(0,playingCourt(this.plan).indexOf(court))});return}
   this.ui.close()
   this.cancelActivity()
   if(this.room)this.leaveRoom(false)
   if(this.flying)this.flight()
   if(this.player.ride)this.offVehicle(true)
   if(!this.ball)this.ball=ballModel(this.stage)
   this.hoops=newMatch(this,court)
   this.teleport(this.hoops.setup.pt)
   this.noHud=false
   this.audio.click()
 }
 stopHoops(){
   if(!this.hoops)return
   this.hoops=null;this.ball.root.visible=false
   this.cam.pitch=this.cam.first?.018:.116
   this.resetKeys();this.syncPlayer(0)
 }
 playHoops(dt){
   const m=this.hoops,action=m.update(dt)
   if(action==='next')this.teleport(m.setup.pt)
   if(action!=='end')return
   if(this.duo?.match?.data.kind==='hoops'){this.duo.match.done();return}
   this.honors?.round('hoops',{points:m.points})
   const best=this.catalog.records[this.hoopKey]
   const newBest=best==null||m.points>best
   if(newBest){this.catalog.records[this.hoopKey]=m.points;this.book.save()}
   this.stopHoops()
   this.ui.dialog({icon:'ball',caption:this.plan.name+'校区　/　五点投篮',title:'投中 '+m.points+' 球',
     text:'五次出手 · '+(m.points===5?'全中！':'')+(newBest?'刷新了本校区的最好成绩。':'本校区最佳 '+best+' / 5。'),
     ok:'再来一局',cancel:'继续漫游',done:()=>this.startHoops(m.court)})
 }
 startRace(index,chosen=this.player.ride?.type||'foot'){
   if(this.duo?.connected&&!this.duo.opening){this.duo.propose({kind:'route',venue:index,mode:chosen});return}
   const event=this.plan.races[index]
   if(!event)return
   this.ui.close()
   this.cancelActivity()
   const route=event.points
   const mode=chosen==='foot'?null:chosen
   let start={...route[0],yaw:aim(route[0],route[1])}
   if(this.duo?.match){
      const offset=walk(start,start.yaw+(this.duo.host?-HALF:HALF),mode==='car'?1.38:.74)
      if(this.space.free(offset,mode==='car'?2.27:.6,false))start={...start,x:offset.x,z:offset.z}
   }
   if(mode){
      const q=this.space.place(start,mode==='car'?2.27:1.04,false)
      positionForRace(this,{...q,yaw:start.yaw},mode)
   }else this.teleport(start)
   this.race={...event,index,mode,title:event.name,point:1,elapsed:-3,radius:index===0&&this.plan.index===0?5.7:4.4,limit:event.time}
   this.cam.pitch=.15
   this.lastRoute=0;this.path()
   this.audio.click()
 }
 raceUpdate(dt){
    const a=this.race
    if(!a)return
    const old=a.elapsed
    a.elapsed+=dt
    if(old<0&&Math.floor(old)<Math.floor(a.elapsed))this.audio.tone(a.elapsed>0?980:545,440,.13,.16)
    const reached=dist(this.player,this.activeStop)<a.radius
    if(a.elapsed<0||!reached)return
    this.audio.click()
    a.point++
    if(a.point>=a.points.length){
       if(this.duo?.match?.data.kind==='route'){
          if(this.player.ride)this.player.ride.slip=this.player.ride.speed=this.player.speed=0
          this.race=null;this.nav(null);this.duo.match.done()
          return
       }
        this.honors?.round('route')
       const best=this.catalog.records[this.recordKey]
       const newBest=!best||a.elapsed<best
       if(newBest)this.catalog.records[this.recordKey]=a.elapsed
       this.book.save()
       const rank=a.elapsed<=a.limit?'达成目标':'完成全程'
       if(this.player.ride)this.player.ride.slip=this.player.ride.speed=this.player.speed=0
       this.race=null;this.nav(null)
       this.audio.success()
       this.ui.dialog({icon:'timer',caption:rank,title:formatTime(a.elapsed),text:a.name+'全程用时。'+(newBest?'这是你的新纪录！':'个人最佳 '+formatTime(best))+'  目标 '+formatTime(a.limit),
         ok:'再跑一次',cancel:'继续漫游',done:()=>this.startRace(a.index)})
    }else {this.lastRoute=0;this.path()}
 }
 context(){
   if(this.inPhoto||this.flying||this.race||this.hoops||this.sport||this.takeover.locked)return null
   if(this.push)return bagPrompt(this)
   if(this.life.seat)return {type:'stand',text:'起身',key:'E'}
   if(this.room)return this.life.roomAction()
   const p=this.player
   if(this.job&&dist(this.guide,p)<6.1)return {type:'drop',text:'交付物品',key:twoWheels(p.ride)?'Enter':'E'}
   if(this.duo?.passenger?.aboard)return null
   const driver=this.takeover.prompt(),rideAlong=this.duo?.passenger?.prompt()
   if(driver)return rideAlong?{...driver,rideAlong}:driver
   if(rideAlong)return rideAlong
   const plant=this.world.crashes.plots.prompt(this)
   if(plant)return plant
   const entry=sportEntry(this)
   if(entry)return entry
   const challenge=this.world.street.entry(this)
   if(challenge)return challenge
   if(p.ride)return {type:'off',text:'下车',key:'F'}
   const storage=bagPrompt(this)||this.life.wish()||this.life.locker()||this.life.fountain()||this.life.outdoor()
   if(storage)return storage
   const door=closest(this.world.g.doors.filter(b=>b.floor==null||Math.abs(b.floor-p.y)<1.26),p,5.22)
   const enter=door&&Math.abs((door.floor??this.space.floor(door.x,door.z))-p.y)<1.26&&this.space.probe({...p,y:p.y+1.13},{...door,y:(door.floor??this.space.floor(door.x,door.z))+1.13},.05)>.94?{type:'enter',door,text:'进入'+(door.caption||door.name),key:'E'}:null
   if(enter&&dist(door,p)<1.98&&this.guide?.type!=='host')return enter
   if(!this.job){
     for(const {ball} of this.world.pitches){
       if(ball.available(p))return {type:'kick',ball,text:this.ui.touch?'射门':'射门　Shift + 空格强射',key:this.ui.touch?'E':'空格'}
     }
     const host=closest(this.world.people.hosts,p,4.38)
     if(host&&!host.impact&&this.space.probe(p,host,.05)>.97)return {type:'talk',index:host.host,text:'与'+host.name+'交谈',key:'E'}
   }
   if(enter)return enter
   const chair=this.life.chair()
   if(chair)return chair
   const v=this.nearVehicle(4.51)
   if(v&&this.space.probe(p,v,.05)>.95)return {type:'vehicle',text:(twoWheels(v)?'骑行':'驾驶')+v.label,key:'F'}
   const race=this.plan.races.findIndex(a=>dist(a.points[0],p)<5)
   if(!this.job&&race>=0)return {type:'race',index:race,text:'挑战「'+this.plan.races[race].name+'」',key:'E'}
   const court=!this.job&&nearestCourt(this.plan,p,true)
   if(court)return {type:'basket',court,text:'挑战五点投篮',key:'E'}
   const other=this.life.greet()
   if(other)return other
   const nearby=this.nearSpot(12,p)
   if(nearby&&!this.catalog.stamps[nearby.id])return {type:'camera',key:'P',text:nearby.name+'留影'}
   return null
 }
 action(){
   const q=this.context()
   if(q?.type==='rideAlong'||q?.rideAlong){this.duo.passenger.request();return}
   if(q?.type==='plant'){this.world.crashes.plots.press(this,q.block);return}
   if(q?.type==='kick'&&!this.ui.touch)return
   if(q&&this.life.use(q))return
   if(q&&q.type!=='camera')this.life.stop()
   if(q)switch(q.type){
     case 'sports':this.ui.sports(q.kind,q.venue);return
     case 'challenge':this.ui.challenges(q.kind);return
     case 'bags':pickBags(this);return
     case 'dropBags':returnBags(this,true);return
     case 'talk':{
       const j=this.plan.errands[q.index]
       this.ui.dialog({caption:'校园委托  /  '+j.npc,title:j.name,text:j.brief,icon:'parcel',ok:'接受委托',cancel:'先逛一会儿',done:()=>this.startJob(q.index)})
       return
     }
     case 'drop':this.finishJob();return
     case 'leave':this.leaveRoom();return
     case 'enter':this.goRoom(q.door);return
     case 'takeover':
     case 'off':
     case 'vehicle':this.vehicle();return
     case 'race':this.startRace(q.index);return
     case 'basket':this.startHoops(q.court);return
     case 'kick':this.shoot(q.ball);return
     case 'camera':this.photo();return
   }
   if(this.push){this.note('前往男生宿舍楼前','进入地面光圈后按 E 交接');return}
   if(this.race||this.flying||this.inPhoto)return
   if(this.guide?.type==='host'&&dist(this.guide,this.player)>5)this.note('再靠近一些','跟随金色路线走到同学身边')
   else this.note('附近暂无互动','靠近同学、楼门或车辆，或按 J 查看活动')
 }
 photo(portrait=false,elevation=null){
   if(this.hoops||this.race||this.inPhoto)return
   this.world.crashes.plots.cancel(this)
   if(this.player.ride&&Math.abs(this.player.ride.speed)>1){this.note('停稳后再拍照');return}
   if(this.player.ride)this.player.ride.slip=this.player.ride.speed=0
   if(portrait&&!this.life.available())return
   this.skills.reset()
   this.inPhoto=true
   this.poseYaw=this.player.yaw
   this.beforePhoto={yaw:this.cam.yaw,pitch:this.cam.pitch}
   this.availableFrame=elevation||this.room?.lens?.(this.player)||(!this.room&&!this.flying?frameFor(this.nearSpot(16,this.player)):null)
   this.resetKeys()
   this.framePhoto(!!this.availableFrame&&!portrait,portrait)
   this.ui.photoUI()
 }
 framePhoto(framed,portrait=false){
   this.selfie=portrait
   this.life.portrait(false)
   this.postcard=framed?this.availableFrame:null
   const preset=this.postcard||this.beforePhoto
   this.photoFov=this.postcard?.fov||57
   this.cam.yaw=preset.yaw
   this.cam.pitch=preset.pitch
   if(this.selfie)this.life.portrait(true)
   this.syncPlayer(0)
   this.updateCamera(.1)
   if(!this.room){
     const cam=this.stage.camera
     this.world.people.tick(0,this.t,cam,this.player,this.stage.level===0)
     // Keep the lens clear while simulation time is paused in the viewfinder.
     for(const a of this.world.people.list)if(this.life.friend?.l!==a&&dist(a,cam.position)<(framed?6.5:1.35)){
        a.a.root.visible=a.shadow.visible=false
     }
   }
 }
 stopPhoto(){
   if(!this.inPhoto)return
   this.lensGame?.dispose();this.grove=null
   this.life.portrait(false)
   this.selfie=false;this.inPhoto=false
   this.syncPlayer(0)
   this.postcard=this.availableFrame=null
   Object.assign(this.cam,this.beforePhoto)
   this.ui.photoUI()
   this.resetKeys()
 }
 photoSpot(){
   if(this.flying||this.room||this.postcard?.buildingTitle)return null
   const stop=this.nearSpot(16,this.player)
   if(!stop)return null
   const t={x:stop.tx,z:stop.tz}
   const ideal=this.postcard?.yaw??aim(this.player,t)
   if(Math.abs(wrap(ideal-this.cam.yaw))>this.photoFov*.0099+.13||Math.abs(this.cam.pitch-(this.postcard?.pitch||-.12))>.62)return null
   return stop
 }
 async capture(){
   if(!this.inPhoto||this.taking)return
   if(this.lensGame){this.lensGame.snap();return}
   this.taking=true
   const spot=this.photoSpot(),id=this.plan.index,name=this.postcard?.buildingTitle||spot?.name||this.room?.title||this.room?.door.name||(this.flying?'校园航拍':'自由取景')
   try{
     this.audio.shutter()
     this.ui.flash()
     this.draw(0)
     const blob=await new Promise(resolve=>this.stage.renderer.domElement.toBlob(resolve,'image/jpeg',.95))
     if(!blob)throw Error('浏览器没有返回画面')
     const row=await this.album.add(blob,id,name)
     this.honors?.add('photos')
     const saved=spot&&this.book.stamp(spot.id)
     this.taking=false
     if(this.plan.index!==id)return
     this.stopPhoto()
     this.ui.picture(row,saved)
   }catch(e){
     console.error(e)
     this.taking=false;this.note('未能保存照片','请检查浏览器本地存储是否可用')
   }
 }
 keyUp(code){
   this.keys.delete(code)
   if(!this.active)return
   if(this.room?.match){releaseMatch(this,code);return}
   if(this.hoops&&code==='Space')this.hoops.release()
   this.sport?.release?.(code)
 }
 key(code){
   if(this.busy||this.taking)return
   if(this.duo?.net?.returning&&!this.panel&&code!=='F2'&&code!=='Escape')return
   this.audio.start()
   if(this.panel){this.ui.panelKey(code);return}
   if(this.lensGame){this.lensGame.key(code);return}
   if(this.takeover.locked){
      if(code==='Escape'||code==='KeyH'){this.takeover.abort();this.ui.open('settings')}
      return
   }
   if(this.duo?.passenger?.aboard){
      if(code==='KeyF'){this.duo.passenger.dismount();return}
      if(!['KeyV','KeyH','Escape','F1','F2','KeyL','KeyU','KeyT','KeyM'].includes(code))return
   }
   if(code==='ControlLeft'||code==='ControlRight'){
      // The flight controller reads the held key directly for descent.
      if(!this.life.allowed||this.inPhoto||this.room?.cupping||this.room?.visualQuiz||this.room?.match||this.room?.show||this.duo?.match)return
      if(!this.keys.has(code==='ControlLeft'?'ControlRight':'ControlLeft'))this.life.start('squat')
      return
   }
   if(code==='F2'){this.duo?.open();return}
   if(this.duo?.match&&['Escape','Digit0','Numpad0','KeyH','KeyO','KeyR','Tab','F1','F3','F4','KeyM','KeyJ','KeyB'].includes(code)){this.duo.open('match');return}
   if(this.duo?.match?.blocked)return
   if(this.duo?.match?.data.kind==='route'&&!['Space','KeyV','KeyQ','KeyE','KeyL','KeyT'].includes(code))return
   if(this.room?.cupping){cupKey(this,code);return}
   if(this.room?.visualQuiz){quizKey(this,code);return}
   if(this.room?.match){matchKey(this,code);return}
   if(this.room?.show){performKey(this,code);return}
   if(this.inPhoto){
      if(code==='Escape')this.stopPhoto()
      else if(code==='KeyJ')this.ui.handle('grove')
      else if(['Space','Enter','KeyP'].includes(code))void this.capture()
      else if(this.selfie&&(code==='KeyA'||code==='KeyD'))this.life.composition=clamp(this.life.composition+(code==='KeyA'?1:-1),-1,1)
      else if(code==='KeyX'&&this.life.allowed)this.framePhoto(false,!this.selfie)
      else if(code==='KeyQ'&&this.life.allowed)this.ui.actions()
      else if(code==='KeyV'&&this.availableFrame)this.framePhoto(!this.postcard)
      else if(code==='KeyT')this.setLight(this.settings.light+1)
      return
   }
   if(code==='F1'){this.ui.handle('honors');return}
   if(code==='F4'){this.ui.handle('freeGames');return}
   if(code==='F3'){this.ui.handle('studio');return}
   if(code==='KeyO'){this.ui.sports();return}
   if(code==='Digit0'||code==='Numpad0'){this.ui.challenges();return}
   const panelKeys={Tab:'campus',KeyM:'map',KeyJ:'missions',KeyB:'album',KeyH:'settings'}
   if(code in panelKeys){this.ui.open(panelKeys[code]);return}
   if(this.sport){
      if(code==='Escape'){this.cancelActivity();this.note('已退出比赛','','flag')}
      else if(code==='KeyR')this.reset()
      else if(code==='KeyT')this.setLight(this.settings.light+1)
      else if(code==='KeyL')this.ui.toggleSound()
      else this.sport.key?.(code)
      return
   }
   if(code==='Enter'&&['sports','challenge'].includes(this.context()?.type)){this.action();return}
   if(this.push){
      if(code==='Escape'){this.cancelActivity(true);return}
      if(code==='KeyR'){pickBags(this);return}
      if(!['KeyT','KeyL','KeyE','KeyV','KeyU','KeyP'].includes(code)){
         this.note('双手正在推车','按 Esc 停止推车，或按 R 从南门重新开始')
         return
      }
   }
   if(this.hoops){
      if(code==='Space')this.hoops.hold()
      else if(code==='Escape'){this.stopHoops();this.note('已退出投篮','','ball')}
      else if(!['KeyR','KeyT','KeyL'].includes(code))return
   }
   if(this.skills.canKick){
      if(code==='KeyQ'||code==='KeyE'){this.skills.kick(code==='KeyQ'?-1:1);return}
      if(code==='Enter'&&this.context()?.type==='drop'){this.finishJob();return}
      if(code==='KeyK'){this.note('骑行侧踹','Q 左踹 · E 右踹 · 也可用锁定后的鼠标左右键',this.player.ride.type);return}
   }
   if(code in shortcuts){this.skills.press(shortcuts[code]);return}
   if(code==='KeyK'){if(this.skills.free)this.ui.skills();return}
   if(this.skills.current&&['KeyE','KeyX','KeyZ','KeyQ','KeyY','KeyP','KeyC','KeyF','KeyG','Space','Backspace'].includes(code))this.skills.reset()
   switch(code){
     case 'Escape':
       if(this.world.crashes.plots.cancel(this))break
       if(this.noHud)this.noHud=false
       else if(this.race)this.cancelActivity(true)
       else if(this.life.third)this.life.cancel()
       else if(this.flying)this.flight()
       else this.ui.open('settings')
       break
     case 'KeyI':{
       if(this.player.ride&&!this.flying){this.world.crashes.repair(this);break}
       const desk=this.life.seat?.target?.lamp
       if(desk){
          const on=desk.tile.visible=!desk.tile.visible
          desk.lamp.color.set(on?0xffefb2:0xb1b5b1)
          this.audio.click()
          this.note(on?'阅读灯已打开':'阅读灯已关闭','I 开关阅读灯 · E 起身','book')
       }else if(!this.room)this.ui.inspectBuilding()
       break
     }
     case 'KeyQ':if(this.life.available())this.ui.actions();break
     case 'KeyZ':this.life.start('squat');break
     case 'KeyX':this.photo(true);break
     case 'KeyY':this.life.consume();break
     case 'Backspace':if(this.room)this.leaveRoom();break
     case 'KeyP':this.photo();break
     case 'KeyF':if(this.room?.door.directory)this.ui.directory(this.room.door);else this.vehicle();break
     case 'KeyE':this.action();break
     case 'KeyG':this.summon();break
     case 'KeyN':this.summon('bicycle');break
     case 'KeyV':this.changeView();break
     case 'KeyC':this.flight();break
     case 'KeyT':this.setLight(this.settings.light+1);break
     case 'KeyR':this.reset();break
     case 'KeyU':this.noHud=!this.noHud;break
     case 'KeyL':this.ui.toggleSound();break
     case 'Space':{
       const s=this.player
       if(this.life.seat){this.life.stand();break}
       if(s.duck)break
       if(!this.ui.touch&&!s.ride&&!this.room&&!this.flying&&this.world.pitches.length){
          const q=this.context()
          if(q?.type==='kick'){this.life.stop();this.shoot(q.ball);break}
       }
       this.life.stop()
       if(!s.ride&&!this.flying&&s.grounded&&(!this.race||this.race.elapsed>=0)){
         s.vy=5.43;s.grounded=false;this.audio.noise(1300,.18,.115)
       }
       break
     }
   }
 }


 movement(dt){
   if(this.duo?.passenger?.aboard){this.duo.passenger.follow(dt);return}
   if(this.duo?.passenger?.carrying&&!this.duo.passenger.session.ok)return
   if(this.takeover.locked){this.takeover.advance(dt);return}
   if(this.room?.cupping){cupTick(this);return}
   if(this.room?.visualQuiz)return
   if(this.room?.match){matchTick(this,dt);return}
   if(this.room?.show){performTick(this);return}
   if(this.hoops){this.playHoops(dt);return}
   const p=this.player,c=this.cam
   this.ui?.look.step(dt)
   const down=key=>Number(this.keys.has(key))
   const pad=this.ui?.touch
   const dx=clamp(down('KeyD')-down('KeyA')+(pad?.x||0),-1,1),forward=clamp(down('KeyW')-down('KeyS')+(pad?.forward||0),-1,1)
   const fast=down('ShiftLeft')||down('ShiftRight')||pad?.fast
   const xAngle=down('ArrowRight')-down('ArrowLeft'),yAngle=down('ArrowDown')-down('ArrowUp')
   if(this.lensGame){
      const speed=fast?174:342
      if(dx||forward||xAngle||yAngle)this.rotate((xAngle+dx)*dt*speed,(yAngle-forward)*dt*speed)
      return
   }
   if(xAngle||yAngle)this.rotate(xAngle*dt*505,yAngle*dt*342)
   if(this.inPhoto)return
   if(this.sport){
      this.sport.update(dt,{x:dx,forward,fast,brake:down('Space'),down:down('KeyE')})
      if(!this.sport.freeMotion||this.sport.blockMove||this.sport.done)return
   }
   if(this.push){pushStep(this,dt,dx,forward,fast);return}
   if(this.world.crowd.stepPlayer(this,dt))return
   if(this.skills.tick(dt))return
   if(this.life.step(dx||forward))return
   if(this.flying){
      const speed=(fast?53:21)*dt,f=this.flying
      f.x=clamp(f.x+speed*(dx*Math.cos(c.yaw)+forward*Math.sin(c.yaw)),-48,this.plan.w+48)
      f.z=clamp(f.z+speed*(dx*Math.sin(c.yaw)-forward*Math.cos(c.yaw)),-48,this.plan.d+48)
      f.y=clamp(f.y+(down('Space')-Math.max(down('ControlLeft'),down('ControlRight')))*speed,7,315)
      return
   }
   if(this.race?.elapsed<0)return
   if(p.ride){
     const v=p.ride
     if(v.drift)return
     const slide=v.type==='car'&&fast&&v.speed>5
     v.braking=!!(down('Space')||slide||v.speed*forward<0)
     const before={x:v.x,z:v.z,yaw:v.yaw,speed:v.speed}
     const hp=100-wear(v)
     const collision=drive(v,hp?forward:0,dx,!hp||down('Space'),dt,this.space,slide,this.climate.grip,this.climate.snow)
     if(dt>0&&v.contact?.impact>=1.24)this.world.crashes.hit(this,v,v.contact)
     if(hp<20)v.speed=clamp(v.speed,-4,Math.min(v.type==='car'?11.1:5,Math.abs(v.speed)))
     if(!this.race&&!this.sport)this.honors?.drive(v,before,dt)
     const bump=strike(this.world.people.list,before,v,dt,this.space)
     if(bump>=2.35&&this.t>(this.lastBump??-1)+.21){
        this.audio.noise(578,.177,.174+.013*bump)
        this.audio.tone(117,53,.136,.099)
        this.lastBump=this.t
     }
     if(collision&&this.t>(this.lastThump||0)+.52){
       this.lastThump=this.t
       if(v.type==='car'&&v.contact){
          const h=v.contact,power=clamp(h.impact/24,.2,1)
          v.crash={at:this.t,power,kind:h.tag==='tree'?'树干':h.tag==='vehicle'?'车辆':h.tag==='building'?'建筑':'障碍物'}
          this.audio.noise(h.tag==='tree'?323:645,.17+power*.11,.22+power*.32)
          this.audio.tone(97,45,.19,.085*power)
          this.world.bumper??=burst(this.world.moving)
          this.world.bumper.emit(h.x,.46,h.z,h.tag==='tree'?0xf1c579:0xff943e)
       }else this.audio.noise(550,.28,.55)
     }
     if(this.t>c.lockedUntil&&Math.abs(v.speed)>.03)c.yaw+=wrap(v.yaw-c.yaw)*(1-Math.exp(-dt*(c.first?15:5.2)))
     Object.assign(p,{x:v.x,z:v.z,y:.062,yaw:v.yaw,speed:Math.abs(v.speed),vx:0,vz:0})
     refreshVehicle(v,dt)
     return
   }
   const m=Math.hypot(dx,forward)
   const speed=this.life.low?1.35:this.room?(fast?4.3:2.55):(this.sport?.boost>0?9.15:fast?7.54:3.23)
   const factor=m?speed/Math.max(1,m):0
   const vx=(Math.cos(c.yaw)*dx+Math.sin(c.yaw)*forward)*factor,vz=(Math.sin(c.yaw)*dx-Math.cos(c.yaw)*forward)*factor
   // Outdoor running can coast on snow. Leave indoor floors, careful
   // walking, the crouch, precision sports and task positions alone.
   const ice=p.grounded&&!this.room&&!this.sport&&!this.race&&!this.life.low?
      this.climate.snow*clamp((Math.hypot(p.vx,p.vz)-2.9)/3.2,0,1):0
   const k=p.grounded?(m?12:17)*(1-.66*ice):4.3
   p.vx=damp(p.vx,vx,k,dt);p.vz=damp(p.vz,vz,k,dt)
   if(bodyView(this))p.yaw=c.yaw
   else if(m)p.yaw+=wrap(Math.atan2(vx,-vz)-p.yaw)*(1-Math.exp(-dt*15))
   const x=p.x,z=p.z
   const canDuck=p.grounded&&!this.room&&this.plan.index===0&&
       this.space.lowCover({x:p.x+p.vx*dt,z:p.z+p.vz*dt,y:p.y},.38)
   this.space.move(p,p.vx*dt,p.vz*dt,.329,0,p.y,canDuck?1.289:1.69)
   p.duck=canDuck&&this.space.lowCover(p,.35)
   const d=Math.hypot(p.x-x,p.z-z)
   p.speed=dt?d/dt:0
   if(!this.race&&!this.sport&&m&&p.speed<11)this.honors?.metres('walk',d)
   p.phase+=d*lerp(3.42,2.04,clamp((p.speed-2)/5,0,1))
   const ceiling=p.vy>0?this.space.ceiling(p):Infinity
   p.vy-=15.7*dt;p.y+=p.vy*dt
   if(p.y+1.772>ceiling){p.y=ceiling-1.772;p.vy=0}
   const floor=this.space.floor(p.x,p.z,p.y)
   if(p.y<=floor||p.grounded&&p.y-floor<.42){
      if(!p.grounded&&p.vy< -3)this.audio.step()
      p.vy=0;p.grounded=true;p.y=floor
   }
 }
 syncPlayer(dt){
    if(this.takeover.scene){this.takeover.frame();return}
    const p=this.player,hero=this.hero,v=p.ride
    hero.root.position.set(p.x,p.y,p.z)
    hero.root.rotation.set(0,-p.yaw,0,'YXZ')
    pose(hero,p.phase,p.speed,this.t,v?'ride':p.grounded?'walk':'jump',v?.steer||0)
    this.life.pose()
    if(hero.noPack)hero.backpack.visible=false
    if(twoWheels(v))riderPose(this,v,this.sport?.sim?.battle?.riders[0]?.kick||this.skills.rideKick)
    else if(this.push)pushHandles(hero)
    else if(this.hoops)courtPose(this,dt)
    else if(!this.sport)kicking(this)
    if(bodyView(this))bodyPose(this)
    if(this.skills.current)skillPose(this,this.skills.current)
    this.world.crowd.posePlayer(this)
    if(this.world.crashes.plots.task)this.world.crashes.plots.hands(this)
    this.shadow.position.set(p.x,this.space.floor(p.x,p.z,p.y)+.024,p.z)
    this.shadow.material.opacity=.71-clamp((p.y-this.shadow.position.y)*.42,0,.52)
    this.sport?.pose?.()
 }
 update(dt){
    if(!this.world||!this.active)return
    this.t+=dt
    this.movement(dt)
    if(!this.room&&!this.inPhoto)this.world.crashes.update(this,dt)
    const framing=this.skills.current?.m.part&&!this.fp?1:0
    this.skills.framing=damp(this.skills.framing,framing,framing?7.42:5.7,dt)
    if(!framing&&this.skills.framing<.001)this.skills.framing=0
    this.syncPlayer(dt)
    if(this.skills.current||this.skills.rideKick)this.skills.contact()
    this.updateCamera(dt)
    this.world.street.update(this,dt)
    this.world.bumper?.update(dt)
    this.world.skids.update(this,dt)
    if(this.sport?.done){if(this.duo?.match)this.duo.match.done();else leaveEvent(this,true);return}
    this.raceUpdate(dt)
    this.room?.lunch?.(this.t,this)
    if(this.room?.g.guests)for(const l of this.room.g.guests){
       if(!l.impact)continue
       advanceImpact(l,this.space,dt)
       if(l.impact)impactPose(l.a,l.impact)
    }
    if(!this.room){
       if(!this.inPhoto){
         if(!this.sport&&!this.duo?.connected)playPitches(this,dt)
         this.world.crowd.prepare(this,dt)
         this.world.people.tick(dt,this.t,this.stage.camera,this.player,this.stage.level===0,this.takeover.scene,this)
         this.sport?.clearGround()
         this.world.roadCars.update(dt,this.flying||this.player,this.world.people.list,this.space.vehicles,this.player,this.takeover.scene?.guard)
         this.takeover.tick()
       }
       this.path()
       if(this.guide&&this.guide.type==='place'&&!this.flying&&dist(this.player,this.guide)<4){
           this.note('已到达'+this.guide.name,'','pin')
           this.nav(null)
       }
    }
    this.audio.update(this.player,this.stage.shared.night.value,!!this.room)
    if(this.t>this.savingAt){this.remember();this.savingAt=this.t+9}
 }
 draw(dt){
   if(!this.world)return
   this.updatePins()
   const g=this.room?.g||this.world.g
   const ride=this.seatedRide
   this.duo?.passenger?.render()
   g.classView?.render(this)
   useHeightField(this.stage,g)
   this.climate.render()
   this.stage.beam(ride)
   g.scenePlayer=this.player
   g.sceneWish=this.catalog.wish
   g.update(dt,this.t,this.stage.camera)
   if(ride?.type==='car'&&this.fp&&!this.flying&&!this.inPhoto&&!this.takeover.scene){
      this.cabin??=new Cabin(this.stage)
      this.cabin.sync(this,ride)
   }else if(this.cabin)this.cabin.root.visible=false
   this.skills.fx.draw(this.t,this.inPhoto||!!this.flying,this.fp)
   const distant=this.room||this.inPhoto?null:this.world.people.distant
   distant?.begin(this.stage.camera,this.stage.level)
   try{this.stage.draw(dt,this.postcard?.pos||this.flying||this.player)}
   finally{distant?.end()}
   this.frame++
 }
 loop(now){
    let elapsed=Math.max(0,(now-(this.clock||now))/1000)
    this.clock=now
    if(!this.world||this.busy||this.hidden)return
    this.honors?.tick(now)
    if(this.panel==='honors'&&this.ui.hall.day!==this.honors.today.day)this.ui.hall.refresh()
    this.duo?.tick(Math.min(.15,elapsed))
    if(this.active){
      this.climate.tick(Math.min(elapsed,.5))
      this.stage.frameSample(elapsed,!this.inPhoto&&!this.flying&&!this.room)
      let remaining=Math.min(.135,elapsed)
      if(!remaining)this.update(0)
      while(remaining>0&&this.active){
        const dt=Math.min(.025,remaining)
        this.update(dt)
        remaining-=dt
      }
      // Physics caps work on slow frames. A stationary repair still takes
      // five seconds in the foreground, even below eight frames per second.
      if(elapsed>.135&&this.world.crashes.service)this.world.crashes.advanceRepair(this,elapsed-.135)
      this.lensGame?.update(elapsed)
      this.draw(Math.min(.08,elapsed))
      this.ui.tick()
    }else if(this.panelDirty){
      // While paused, refresh only when the preview or viewport changes.
      this.panelDirty=false
      this.syncPlayer(0)
      this.updateCamera(.05)
      this.draw(.064)
    }
 }
}
