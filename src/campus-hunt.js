import {aim,clamp,dist,walk,wrap} from './math.js'
import {Challenge} from './action-scene.js'
import {freeMode,recordTime,seconds} from './free-modes.js'
import {visible,inReach,huntSite,hideProps,legalSite,PREP,HIDE_RADIUS,point,direction,wayTo} from './hunt-plan.js'
import {HuntLink} from './hunt-link.js'
import {HuntRival} from './hunt-rival.js'
import {forms,disguise,hideZone} from './hunt-art.js'
import {pose} from './people.js'
import {tag,ribbon} from './play-art.js'
import {discard} from './sculpt.js'
import {hoop} from './sports-base.js'
import {spawnVehicle,refreshVehicle} from './vehicles.js'
import {drive} from './physics.js'
import {riderPose} from './riding.js'

export class CampusHunt extends Challenge{
 constructor(g,kind){
    super(g,kind,freeMode(kind))
    this.freeMotion=true;this.blockMove=true
    this.line=[];this.hide=kind==='hide';this.match=g.duo?.match
    this.slot=this.match?.slot||0;this.scores=[0,0]
    this.back={...point(g.player),yaw:g.cam.yaw,y:g.player.y}
    this.body=this.athlete(318,this.match?g.duo.peerStyle:null)
    this.hash=0
    if(this.hide){
       this.prop=disguise(this.root);this.bait=disguise(this.root)
       this.pulse=hoop(this.root,1,.045,0xffdb66,.81)
       this.pulse.visible=false
    }else{
       const bike=(color,style)=>spawnVehicle({...point(g.player),type:'scooter',yaw:0,color},this.root,g.stage,false,style)
       this.bike=bike(0x20aea4,g.style.scooter)
       this.enemy=bike(0xff6546,this.match?g.duo.peerStyle?.scooter:null)
       this.mark=tag(this.root,'对手','#ffac63',1,.097)
       this.ring=hoop(this.root,1,.083,0xff9c5e,.87)
       this.track=ribbon(this.root,0x4df6d2)
    }
    this.setup(huntSite(g))
 }
 setup(site){
    this.site=site
    if(this.hide){
       if(this.zone)discard(this.zone)
       this.props=hideProps(this.game,site.start)
       this.zone=hideZone(this.root,site.start,this.props)
    }
    this.startRound(0)
 }
 layout(site){
    if(this.match.host)return this.site
    if(!legalSite(this.game,site))return false
    this.setup(site)
    return true
 }
 pairStart(m){return this.link=new HuntLink(this,m)}
 get preparing(){return this.hide&&this.clock<PREP}
 get elapsed(){return clamp(this.clock-(this.hide?PREP:0),0,this.challenge.time)}
 get canTag(){return !this.preparing&&(!this.match||this.received&&this.ageOfPose<.72)&&
    inReach(this.game.space,{...this.game.player,bike:!!this.game.player.ride},this.other,this.hide)}
 get disguised(){return !!this.form}
 get activeRound(){return this.clock>=0&&!this.interlude&&!this.done}
 startRound(n){
    const g=this.game
    this.round=n;this.seeker=n!==this.slot
    const {start,away}=this.site
    const here=this.seeker?start:away,there=this.seeker?away:start
    if(g.player.ride===this.bike)g.player.ride=null
    g.teleport(here)
    this.other={...there,y:g.space.floor(there.x,there.z),speed:0,steer:0,bike:!this.hide,phase:0,form:0,blocked:0}
    this.clock=-2.5;this.left=this.challenge.time;this.interlude=0;this.contact=0
    this.received=false;this.ageOfPose=0;this.blockMove=true;this.replan=0
    this.message='';this.until=0;this.next=0;this.boost=0;this.nextCheck=0
    this.lastBait=-30;this.scanAt=-30;this.form=0;this.decoy=null;this.line=[]
    this.lastLegal={...point(g.player),y:g.player.y}
    if(!this.hide)this.mount(true)
    if(!this.match)this.ai=new HuntRival(this)
    this.visual(0)
 }
 mount(on){
    const g=this.game,p=g.player,v=this.bike
    if(on){
       Object.assign(v,point(p),{yaw:p.yaw,speed:0,steer:0,braking:false})
       p.ride=v;refreshVehicle(v,0)
    }else p.ride=null
    v.root.visible=on
    p.speed=p.vx=p.vz=0
    g.cam.pitch=on?.19:.137
 }
 setDecoy(p,form){
    this.decoy={...point(p),y:p.y,form}
    this.lastBait=this.clock
 }
 key(code){
    if(!this.activeRound||this.seeker&&this.preparing)return
    const g=this.game,p=g.player
    if(!this.hide){
       if(code==='KeyE'){
          if(p.ride&&Math.abs(p.ride.speed)>4.25){this.signal('先刹车减速再收车');return}
          if(!p.ride&&(!g.space.free(p,.89)||Math.abs(p.y-.06)>.26)){this.signal('前往平坦开阔处放车');return}
          this.mount(!p.ride);this.signal(p.ride?'电动车已展开':'已收车 · 可徒步穿行',.74,490)
       }
       if(code==='KeyQ'&&this.next<=0){
          this.next=6.5;this.boost=1.3
          this.signal('加速突围',.82,765)
       }
       return
    }
    if(code==='KeyE'){
       if(!this.seeker){
          if(p.speed>1.3){this.signal('停下来再伪装',.75);return}
          this.form=this.form%3+1
          this.signal('伪装成'+forms[this.form],.82,565)
          this.link?.send(true)
       }else if(this.nextCheck<=0){
          this.nextCheck=1.12
          if(this.canTag){
             if(this.match&&!this.match.host)this.link.act('tag')
             else this.closeRound()
          }else this.signal('这里没有对手',.98,202)
       }
    }else if(code==='Space'&&this.next<=0){
       if(this.seeker){
          this.scanAt=this.clock;this.next=7.2
          this.link?.act('scan')
          g.audio.tone(396,1150,.29,.065)
       }else{
          this.next=10
          this.setDecoy(p,this.form||1)
          this.signal('已留诱饵 · 趁机换个位置',1.21,611)
          this.link?.act('bait')
       }
    }
 }
 announce(){
    const g=this.game,q=this.other
    this.fx.emit(q.x,q.y+.5,q.z,0xffcc56)
    g.audio.tone(616,955,.25,.051)
    g.resetKeys()
 }
 closeRound(){
    if(this.interlude||this.done||this.match&&!this.match.host||this.preparing)return
    this.scores[this.round]=this.elapsed
    this.interlude=2
    this.announce()
    this.link?.send(true)
 }
 ride(dt,m){
    const g=this.game,p=g.player,v=p.ride
    const cap=(this.seeker?12.4:10.62)+(this.boost>0?3.03:0)
    v.braking=!!m.brake
    if(this.boost>0&&!m.brake&&m.forward>=0)v.speed=Math.min(cap,v.speed+dt*9)
    v.speed=Math.min(v.speed,cap)
    drive(v,m.forward,m.x,v.braking,dt,g.space,false,g.climate.grip,g.climate.snow)
    v.speed=Math.min(v.speed,cap)
    if(g.t>g.cam.lockedUntil&&Math.abs(v.speed)>.04)g.cam.yaw+=wrap(v.yaw-g.cam.yaw)*(1-Math.exp(-dt*5.5))
    Object.assign(p,point(v),{y:.062,yaw:v.yaw,speed:Math.abs(v.speed),vx:0,vz:0})
    refreshVehicle(v,dt)
 }
 update(dt,m){
    const g=this.game,p=g.player,host=!this.match||this.match.host
    this.blockMove=true
    if(this.interlude){
       this.fx.update(dt)
       if(host&&(this.interlude=Math.max(0,this.interlude-dt))===0){
          if(this.round===1)this.done=true
          else{this.startRound(1);this.link?.send(true)}
       }
       return
    }
    const active=this.tick(dt)
    this.left=this.preparing?PREP-Math.max(0,this.clock):this.challenge.time-this.elapsed
    this.link?.update(dt)
    if(!active){this.visual(dt);return}
    if(!this.match)this.ai.update(dt)
    if(this.interlude)return
    this.next=Math.max(0,this.next-dt);this.nextCheck=Math.max(0,this.nextCheck-dt)
    this.boost=Math.max(0,this.boost-dt)
    if(this.decoy&&this.clock-this.lastBait>8.4)this.decoy=null
    if(this.seeker&&this.preparing){
       p.speed=p.vx=p.vz=0
    }else if(p.ride)this.ride(dt,m)
    else{
       this.blockMove=false
       if(Math.hypot(m.x,m.forward)>.08)this.form=0
    }
    if(!this.hide){
       if(host){
          this.contact=clamp(this.contact+(this.canTag?dt:-dt*2.9),0,.5)
          if(this.contact>=.5)this.closeRound()
       }
       if(this.seeker&&(this.replan-=dt)<=0){
          this.replan=.37
          this.line=wayTo(g,p,this.other)
       }
       this.track(dt,p,p.yaw,p.y+.23,this.boost>0,.124)
    }
    if(host&&this.left<=0&&!this.preparing)this.closeRound()
    this.visual(dt)
 }
 pose(){
    if(!this.hide)return
    const p=this.game.player
    if(dist(p,this.site.start)>HIDE_RADIUS){
       Object.assign(p,this.lastLegal,{vx:0,vz:0,speed:0})
       this.game.hero.root.position.set(p.x,p.y,p.z)
       if(!this.feedback)this.signal('已到边界 · 请在黄圈内活动',.78)
    }else this.lastLegal={...point(p),y:p.y}
    if(!this.seeker)this.prop(p,this.form)
 }
 visual(dt){
    const g=this.game,p=g.player,a=this.other,b=this.body
    const show=!(this.seeker&&this.preparing)&&!a.form&&dist(g.stage.camera.position,a)>.64
    b.model.root.visible=show;b.shadow.visible=show&&!a.bike
    if(show){
       this.stand(b,a.x,a.z,a.y,a.yaw)
       b.shadow.position.y=a.y+.018
       pose(b.model,a.phase,a.speed,g.t,a.bike?'ride':'walk',a.steer)
    }
    if(this.hide){
       if(this.seeker)this.prop(a,!this.preparing&&a.form)
       this.bait(this.decoy,!(this.seeker&&this.preparing)&&this.decoy?.form)
       const scan=this.clock-this.scanAt
       this.pulse.visible=scan>=0&&scan<1.16
       if(this.pulse.visible){
          const start=this.seeker?p:a
          this.pulse.position.set(start.x,start.y+.051,start.z)
          this.pulse.scale.setScalar(1+scan*27)
          this.pulse.material.opacity=(1-scan/1.16)*.82
       }
       return
    }
    this.enemy.root.visible=show&&a.bike
    if(a.bike){
       Object.assign(this.enemy,point(a),{yaw:a.yaw,speed:a.speed,steer:a.steer})
       refreshVehicle(this.enemy,dt)
       riderPose({hero:b.model},this.enemy)
    }
    this.mark.visible=this.ring.visible=show
    if(show){
       this.mark.face(g.stage.camera,a.x,a.y+2.24,a.z)
       this.ring.position.set(a.x,a.y+.056,a.z)
       this.ring.scale.setScalar(.72+.065*Math.sin(this.age*6)+this.contact*.71)
    }
 }
 hud(){
    const p=this.game.player,a=this.other,h=this.seeker,d=dist(p,a)
    const role=this.hide?(h?'搜寻':'躲藏'):(h?'追击':'逃脱')
    const first=(this.round+1)+'/2　'+role,side=this.round?'目标 '+seconds(this.scores[0]):'首轮'
    const title=h?'追上对手，贴近半秒':'甩开追击，坚持 40 秒'
    const prep=(h?'等待对方藏好':'找个位置，停下伪装')
    const ready=this.next<=0
    const skill=(s)=>s+(ready?'就绪':' '+Math.ceil(this.next)+'s')
    if(this.interlude)return {a:first,b:seconds(this.scores[this.round]),bar:this.scores[this.round]/this.challenge.time,
       tip:(this.scores[this.round]>=this.challenge.time?'成功逃脱':'已被找到')+'　·　'+(this.round?'即将结算':'双方换边'),ready:true}
    const compass=direction(p,a,this.game.cam.yaw)
    if(!this.hide){
       return {a:first,b:compass+' '+Math.round(d)+' 米',bar:1-this.next/6.5,bar2:this.contact*2,alarm:d<4.2,
          goal:title,tip:this.feedback||(this.contact>0?'抓捕 '+Math.round(this.contact*200)+'%':skill('冲刺')+'　·　'+side)}
    }
    if(this.preparing)return {a:first,b:'准备期',bar:clamp(this.clock/PREP,0,1),tip:this.feedback||prep,goal:prep}
    const scan=this.clock-this.scanAt<3.36
    const clue=d<2.75?'近在身边':d<8?'很近':d<19?'附近':d<32?'较远':'远处'
    const hint=h?(scan?'信号 '+compass+'　'+clue:skill('扫描')+'　·　'+clue):
       (scan?'正在被扫描':skill('诱饵')+'　·　'+(d<6?'搜寻者靠近':side))
    return {a:first,b:h?(this.nextCheck>0?'辨认中':side):forms[this.form],bar:1-this.next/(h?7.2:10),
       alarm:!h&&(scan||d<6),ready:h&&scan,tip:this.feedback||hint}
 }
 result(){
    const [a,b]=this.scores
    const best=recordTime(this.game,this.kind,a)
    return {title:a===b?'势均力敌':a>b?'你赢了':'对手获胜',caption:this.title+'　·　两轮换边',
       icon:a>b?'trophy':this.challenge.icon,text:'你坚持了 '+seconds(a)+'　·　对手 '+seconds(b)+(best?'　·　本校新纪录':'')}
 }
 dispose(){
    if(this.game.player.ride===this.bike)this.game.player.ride=null
    this.game.teleport(this.back)
    super.dispose()
 }
}
