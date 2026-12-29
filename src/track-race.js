import {EventScene,lightPaint,movePlayer,scoreBest} from './sports-base.js'
import {RaceSim,trackKey} from './sports-plan.js'
import {group,Sculpt} from './sculpt.js'
import {pose} from './people.js'
import {spawnVehicle,refreshVehicle} from './vehicles.js'
import {riderPose} from './riding.js'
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
 finish.box(0,3.03,0,w+.2,.39,.09,ink)
 finish.box(0,2.832,0,w+.2,.053,.09,gold)
 for(let k=0;k<count;k++){
    finish.box((k+.5-count/2)*unit,3.033+(k%2?1:-1)*.072,.05,unit,.144,.014,white)
 }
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
 constructor(g,course,type){
   super(g,'track',course.name+'竞速')
   this.course=course
   this.sim=new RaceSim(course,type)
   this.retry={kind:this.kind,venue:course.index,mode:this.sim.mode.id}
   this.keyName=trackKey(g.plan,course.index,type)
   this.opponents=[0,1].map(i=>raceOpponent(this,i))
   this.line=Array.from({length:Math.ceil(course.length/3)+1},(_,i)=>course.at(Math.min(i*3,course.length)))
   makeMarkers(this)
   this.update(0,{})
 }
 update(dt,input){
   const g=this.game,sim=this.sim,c=this.course
   const old=sim.chime,hits=sim.hits
   if(!sim.finished)sim.advance(dt,input)
   if(sim.chime!==old)g.audio.tone(sim.elapsed>=0?970:520,430,.16,.19)
   if(hits!==sim.hits){
      g.audio.tone(440,1380,.165,.127)
      g.audio.noise(2350,.255,.113)
   }
   for(const [i,p] of sim.pads.entries())this.tiles[i].visible=p.hit===null||sim.metres<p.metres+2
   const p=g.player,v=p.ride
   const car=v?.type==='car'
   // The monument and fence on two narrow straights get near the edge.
   // Test the same three discs as normal driving and stay on the free side.
   let pos=c.at(sim.metres,sim.side)
   const free=q=>g.space.free(q,car?.93:.34,false)
   const clear=q=>free(q)&&(!v||[1,-1].every(sign=>free(walk(q,q.yaw,sign*(car?1.17:.586)))))
   while(Math.abs(sim.side)>.001&&!clear(pos)){
      sim.side*=.76
      pos=c.at(sim.metres,sim.side)
   }
   const yaw=pos.yaw+clamp(Math.atan2(sim.lateral,sim.speed||1),-.39,.39)
   if(sim.finished)this.after=(this.after||0)+dt
   const speed=sim.finished?0:sim.speed
   if(v){
      const steer=clamp(wrap(yaw-v.yaw)*9+sim.lateral*.21,-1,1)
      Object.assign(v,pos,{yaw,speed,steer,pedalling:speed>0&&!input.brake,braking:!!input.brake||sim.finished})
      refreshVehicle(v,dt)
   }
   movePlayer(g,pos,yaw,speed)
   p.phase+=speed*dt*2.16
   const cam=g.cam
   if(!dt){cam.yaw=pos.yaw;cam.pitch=.161}
   if(g.t>cam.lockedUntil)cam.yaw+=wrap(pos.yaw-cam.yaw)*(1-Math.exp(-dt*8.6))
   for(const [i,o] of this.opponents.entries()){
      const r=sim.rivals[i],offset=(i?1:-1)*Math.min(car?2.65:1.91,c.width*.346)
      const pt=c.at(r.m,offset)
      // Time-trial pacers are non-colliding. On very narrow lanes hide
      // overlapping ghosts while side by side, including across the line.
      const show=dist(pt,p)>(car?2.02:v?1:.59)&&dist(pt,p)<94&&(!r.finish||sim.elapsed-r.finish<1.4)
      if(o.v){
         o.v.root.visible=show
         Object.assign(o.v,pt,{speed:r.finish?0:r.speed,pedalling:true})
         refreshVehicle(o.v,dt)
      }
      if(o.racer){
         const {model:a,shadow}=o.racer
         a.root.visible=show;shadow.visible=show&&!o.v
         if(!show)continue
         this.stand(o.racer,pt.x,pt.z,.064,pt.yaw)
         pose(a,r.m*2.16+i*2,r.finish?0:r.speed,g.t,o.v?'ride':'walk')
         if(o.v)riderPose({hero:a},o.v,null)
      }
   }
   if(this.after>.62)this.done=true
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
    this.view(camera,target,fov)
 }
 result(){
   const s=this.sim,t=s.elapsed
   const {best,changed}=scoreBest(this.game,this.keyName,t,true)
   return {icon:'flag',caption:this.course.name+'  /  '+s.mode.label+'  ·  第 '+s.rank+' 名',title:formatTime(t),
     text:'赛程 '+Math.round(this.course.length)+' 米，命中 '+s.hits+' / '+s.pads.length+' 块加速带。'+(changed?'刷新个人最佳！':'个人最佳 '+formatTime(best))+'\n同赛道、同类载具单独计时。'}
 }
 dispose(){
   const p=this.game.player
   if(p.ride){p.ride.speed=p.ride.steer=0;p.ride.braking=false;refreshVehicle(p.ride,0)}
   p.speed=0
   super.dispose()
 }
}
