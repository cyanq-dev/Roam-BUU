import {EventScene,lightPaint,movePlayer,scoreBest} from './sports-base.js'
import {fitTrackCar,ghostPose,raceBody,raceYaw} from './car-race.js'
import {footprintOverlap} from './car-body.js'
import {PairRace} from './pair-race.js'
import {RaceSim,trackKey} from './sports-plan.js'
import {group,Sculpt} from './sculpt.js'
import {pose} from './people.js'
import {spawnVehicle,refreshVehicle} from './vehicles.js'
import {riderPose} from './riding.js'
import {rideModes,racerNames,bikeBounds} from './bike-battle.js'
import {tag,burst,ribbon} from './play-art.js'
import {clamp,wrap,dist,formatTime,walk} from './math.js'

function anchor(root,c,m){
 const v=c.at(m),a=group(root,v.x,0,v.z)
 a.rotation.y=-v.yaw
 return a
}
function makeMarkers(scene){
 const {course:c,sim,root}=scene
 const white=0xfff9e5,gold=0xffba27,ink=0x122034,mint=0x27e5cc
 const gate=anchor(root,c,c.length)
 const finish=new Sculpt(0),w=c.width+.12,count=Math.max(8,2*Math.round(w/.58)),unit=w/count
 for(let j=0;j<2;j++)for(let k=0;k<count;k++)finish.box((k+.5-count/2)*unit,.079,(j-.5)*unit,unit+.002,.009,unit+.001,(k+j)%2?white:ink)
 for(const s of [-1,1]){
    const x=(w/2+.03)*s
    finish.box(x,1.56,0,.11,3.04,.09,ink)
    finish.box(x,2.27,0,.14,1.47,.12,gold)
    finish.box(x,.576,0,.14,.145,.12,mint)
    finish.box(x,.23,0,.14,.1,.12,white)
 }
 const overhead=new Sculpt(0)
 scene.banner=group(gate)
 overhead.box(0,3.03,0,w+.2,.39,.09,ink)
 overhead.box(0,2.832,0,w+.2,.053,.09,gold)
 for(let k=0;k<count;k++){
    overhead.box((k+.5-count/2)*unit,3.033+(k%2?1:-1)*.072,.05,unit,.144,.014,white)
 }
 overhead.finish(scene.banner,lightPaint(),false)
 finish.finish(gate,lightPaint(),false)
 if(!c.oval)new Sculpt(0).box(0,.08,0,w,.014,.13,white).finish(anchor(root,c,0),lightPaint(),false)
 const stripes=new Sculpt(0)
 for(let m=2;m<c.length-3;m+=5){
    for(const dir of [-1,1]){
       const p=c.at(m,dir*(c.width*.5-.075))
       stripes.box(p.x,.078,p.z,.115,.008,1.81,dir>0?gold:white,0,[0,-p.yaw,0])
    }
 }
 stripes.finish(root,lightPaint(),false)
 scene.tiles=sim.pads.map(p=>{
    const tile=anchor(root,c,p.metres)
    const pad=new Sculpt(0)
    const side=p.side,r=p.width
    pad.box(side,.083,0,2*r,.014,2.94,0x127b7a)
    for(const d of [-1,1]){
       pad.box(side+d*r,.096,0,.056,.017,2.94,mint)
       for(const z of [-.93,0,.93]){
          pad.rod(side,.117,z-.316,side+d*r*.88,.117,z+.198,.107,z===0?white:mint)
       }
    }
    pad.finish(tile,lightPaint(),false)
    return tile
 })
}
function raceOpponent(session,i){
 const {root,game:g,sim}=session
 const type=sim.mode.id
 const racer=type==='car'?null:session.athlete([6,47][i])
 const v=type==='foot'?null:spawnVehicle({type,x:0,z:0,yaw:0,color:i?0xef723a:0x0db4a6},root,g.stage,true)
 if(racer&&v)racer.shadow.visible=false
 return {racer,v}
}
export class TrackRace extends EventScene{
 constructor(g,course,type,difficulty){
   super(g,'track',course.name+'竞速')
   this.course=course
   this.sim=new RaceSim(course,type,difficulty)
   if(type==='car'){
      this.sim.clipCar=(s,m)=>fitTrackCar(s,g.space,m)
      this.sim.clipCar(this.sim)
   }
   this.retry={kind:this.kind,venue:course.index,mode:this.sim.mode.id,difficulty:this.sim.difficulty}
   this.keyName=trackKey(g.plan,course.index,type,this.sim.difficulty)
   this.opponents=g.duo?.match?[]:[0,1].map(i=>raceOpponent(this,i))
   if(this.sim.battle){
      this.sim.trimSide=bikeBounds(course,this.sim.edge,g.space)
      this.modeName=rideModes.find(x=>x.id===this.sim.difficulty).label
      this.trail=ribbon(this.root,0x36ffde)
      this.burst=burst(this.root)
      for(const [i,o] of this.opponents.entries()){
         o.name=tag(this.root,racerNames[1+i],i?'#ff9964':'#4ef1de',1.13,.088)
         o.warning=tag(this.root,'出腿','#ff7745',1.25,.10)
      }
      this.sim.clearShot=(a,b)=>{
         const from=course.at(a.m,a.side),to=course.at(b.m,b.side)
         from.y=to.y=.928
         return g.space.probe(from,to,.055,false)>.99
      }
   }
   this.line=Array.from({length:Math.ceil(course.length/3)+1},(_,i)=>course.at(Math.min(i*3,course.length)))
   makeMarkers(this)
   this.update(0,{})
 }
 pairStart(m){return new PairRace(m)}
 key(code){
    if(this.duel){
       if(this.sim.battle&&['KeyQ','KeyE'].includes(code)&&this.duel.button(code))this.game.audio.noise(1400,.22,.154)
       return
    }
    if((code==='KeyQ'||code==='KeyE')&&this.sim.kick(code==='KeyQ'?-1:1)){
       this.game.audio.noise(1400,.22,.154)
    }
 }
 update(dt,input){
   const g=this.game,sim=this.sim,c=this.course
   const old=sim.chime,hits=sim.hits,b=sim.battle,serial=b?.serial
   sim.snow=g.climate?.snow||0
   if(this.duel)this.duel.advance(dt,input)
   else if(!sim.finished)sim.advance(dt,input)
   if(b&&serial!==b.serial){
      if(b.signal==='warning')g.audio.tone(760,488,.14,.15)
      else if(['hit','land','counter'].includes(b.signal)){
         const hero=b.riders[0],at=c.at(sim.metres,sim.side+(hero.kick?.side||-hero.lean)*.39)
         this.burst.emit(at.x,1.03,at.z,b.signal==='hit'?0xff6134:0x4cffe2)
         g.audio.noise(513,.18,.25)
         if(b.signal!=='hit')g.audio.tone(590,b.signal==='counter'?1280:890,.19,.13)
      }
   }
   this.burst?.update(dt)
   if(sim.chime!==old)g.audio.tone(sim.elapsed>=0?970:520,430,.16,.19)
   if(hits!==sim.hits){
      g.audio.tone(440,1380,.165,.127)
      g.audio.noise(2350,.255,.113)
   }
   // On a loop the start and finish coincide. The crossbar would pass
   // between the chase camera and the rider during the first overtake.
   this.banner.visible=!c.oval||sim.metres>13
   for(const [i,p] of sim.pads.entries())this.tiles[i].visible=p.hit===null||sim.metres<p.metres+2
   const p=g.player,v=p.ride
   const car=v?.type==='car'
   let pos=c.at(sim.metres,sim.side)
   if(!car){
      const free=q=>g.space.free(q,.34,false)
      const clear=q=>free(q)&&(!v||[1,-1].every(sign=>free(walk(q,q.yaw,sign*.586))))
      while(Math.abs(sim.side)>.001&&!clear(pos)){
         sim.side*=.76
         pos=c.at(sim.metres,sim.side)
      }
   }
   const yaw=pos.yaw+raceYaw(sim)
   if(sim.finished)this.after=(this.after||0)+dt
   const speed=sim.finished?0:sim.speed
   if(v){
      const steer=clamp(wrap(yaw-v.yaw)*9+sim.lateral*.21,-1,1)
      Object.assign(v,pos,{yaw,speed,steer,slip:sim.finished?0:-(sim.bend||0),pedalling:speed>0&&!input.brake,braking:!!input.brake||sim.finished})
      refreshVehicle(v,dt)
      if(b){
         v.root.rotation.z+=b.riders[0].lean*.21
         this.trail(dt,walk(pos,yaw,-.76),yaw,.148,!sim.finished&&(sim.boosting||sim.elapsed-sim.flash<.66))
      }
   }
   movePlayer(g,pos,yaw,speed)
   p.phase+=speed*dt*2.16
   const cam=g.cam
   if(!dt){cam.yaw=pos.yaw;cam.pitch=.161}
   if(g.t>cam.lockedUntil)cam.yaw+=wrap(pos.yaw-cam.yaw)*(1-Math.exp(-dt*8.6))
   let displayedCar
   for(const [i,o] of this.opponents.entries()){
      const r=sim.rivals[i],offset=(i?1:-1)*Math.min(car?2.65:1.91,c.width*.346)
      const past=r.finish?Math.max(0,sim.elapsed-r.finish):0
      const travel=r.m+(b?Math.min(4.6,past*r.speed):0)
      const pt=car?ghostPose(sim,travel,offset,g.space):c.at(travel,b?sim.trimSide(travel,r.side):offset)
      if(car&&!pt){o.v.root.visible=false;continue}
      // Time-trial pacers are non-colliding. On very narrow lanes hide
      // overlapping ghosts while side by side, including across the line.
      const shell=car&&raceBody(pt)
      const visible=car?!footprintOverlap(shell,raceBody(v))&&(!displayedCar||!footprintOverlap(shell,displayedCar)):b||dist(pt,p)>(v?1:.59)
      const show=visible&&dist(pt,p)<94&&(!r.finish||past<(b?.48:1.4))
      if(car&&show)displayedCar=shell
      if(b){
         pt.yaw+=clamp(Math.atan2(r.lateral,r.speed||1),-.24,.24)
         const danger=r.warn?.target===0
         const visible=show&&dist(p,pt)<16&&(!r.finish||past<.1)
         o.name.visible=visible&&!danger;o.warning.visible=visible&&danger
         o.here=pt
      }
      if(o.v){
         o.v.root.visible=show
         Object.assign(o.v,pt,{speed:r.finish&&!b?0:r.speed,pedalling:!r.stun,steer:b?clamp(r.lateral*.24,-1,1):0})
         refreshVehicle(o.v,dt)
         if(b)o.v.root.rotation.z+=r.lean*.21
      }
      if(o.racer){
         const {model:a,shadow}=o.racer
         a.root.visible=show;shadow.visible=show&&!o.v
         if(!show)continue
         this.stand(o.racer,pt.x,pt.z,.064,pt.yaw)
         pose(a,r.m*2.16+i*2,r.finish?0:r.speed,g.t,o.v?'ride':'walk')
         if(o.v)riderPose({hero:a,space:g.space},o.v,r.kick)
      }
   }
   if(!this.duel&&this.after>.62)this.done=true
 }
 camera(){
    const {game:g,sim,course:c}=this,v=g.player.ride
    const lead=1.98+sim.speed*.115
    const follow=walk(g.player,g.cam.yaw,lead)
    const future=c.at(sim.metres+lead,sim.side)
    const curved=g.cam.lockedUntil<g.t?.58:0
    const target={x:follow.x+(future.x-follow.x)*curved,z:follow.z+(future.z-follow.z)*curved,y:v?.type==='car'?1.15:1.27}
    const d=clamp(g.cam.dist+(v?.type==='car'?2.27:v?1.23:0)+sim.speed*.035,4.22,10.82)
    const pitch=clamp(g.cam.pitch+.17,.095,1.03)
    const base={...g.player,y:target.y}
    const camera={...walk(g.player,g.cam.yaw,-d*Math.cos(pitch)),y:1.25+Math.sin(pitch)*d}
    const safe=g.space.probe(base,camera,.13,false,true)
    if(safe<1){
       camera.x=base.x+(camera.x-base.x)*safe*.95
       camera.z=base.z+(camera.z-base.z)*safe*.95
       camera.y=Math.max(camera.y,2.84)
    }
    const fov=54+Math.min(9,sim.speed*.39)+clamp(1-(sim.elapsed-sim.flash)*1.4,0,1)*5
    if(sim.battle)camera.y+=.22
    this.view(camera,target,fov)
    if(sim.battle)for(const o of this.opponents){
       const sign=o.warning.visible?o.warning:o.name
       if(sign.visible)sign.face(g.stage.camera,o.here.x,2.24,o.here.z)
    }
 }
 result(){
   const s=this.sim,t=s.elapsed
   const {best,changed}=scoreBest(this.game,this.keyName,t,true)
   if(s.battle){
      const a=s.battle.riders[0]
      const trail='加速带 '+s.hits+' / '+s.pads.length+'　跟车 '+s.battle.draftTime.toFixed(1)+' 秒'
      const hits='命中 '+a.hits+'　反击 '+a.counters+'　受击 '+a.taken
      return {icon:s.rank===1?'trophy':'flag',caption:this.course.name+'  /  '+s.mode.label+' · '+this.modeName,
        title:'第 '+s.rank+' 名　'+formatTime(t),text:hits+'\n'+trail+'\n'+(changed?'刷新本组最佳！':'本组最佳 '+formatTime(best))}
   }
   return {icon:'flag',caption:this.course.name+'  /  '+s.mode.label+'  ·  第 '+s.rank+' 名',title:formatTime(t),
     text:'赛程 '+Math.round(this.course.length)+' 米，命中 '+s.hits+' / '+s.pads.length+' 块加速带。'+(changed?'刷新个人最佳！':'个人最佳 '+formatTime(best))+'\n同赛道、同类载具单独计时。'}
 }
 dispose(){
   const p=this.game.player
   if(p.ride){p.ride.speed=p.ride.steer=p.ride.slip=0;p.ride.braking=false;refreshVehicle(p.ride,0)}
   p.speed=0
   super.dispose()
 }
}
