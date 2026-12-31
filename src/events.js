import {PitchDuel} from './pair-pitch.js'
import {TrackRace} from './track-race.js'
import {Badminton} from './badminton.js'
import {Shootout} from './shootout.js'
import {modes,nearBadminton} from './sports-plan.js'
import {dist,local,rotate} from './math.js'
import {spawnVehicle,refreshVehicle,equipRide} from './vehicles.js'
import {movePlayer} from './sports-base.js'
import {definition} from './challenge-plan.js'
import {createChallenge} from './open-world.js'
import {freeMode} from './free-modes.js'
import {CampusHunt} from './campus-hunt.js'
import {SurvivalDerby} from './survival-derby.js'

export function sportEntry(g){
   if(g.room||g.race||g.job||g.hoops||g.sport||g.push||g.flying||g.inPhoto)return
   const p=g.player,{courses,courts}=g.world.sports
   const course=courses.find(c=>dist(p,c.start)<Math.max(4.46,c.width*.69))
   if(course)return {type:'sports',kind:'track',venue:course.index,key:p.ride?'Enter':'E',text:(p.ride?'驾车参赛':'操场竞速')+' · '+course.name}
   if(p.ride)return
   const court=nearBadminton(courts,p)
   if(court&&(court.native||dist(p,court)>4.83)){
      // Keep the existing basketball entry at centre court.
      return {type:'sports',kind:'badminton',venue:court.index,key:'E',text:court.native?'羽毛球单打 · '+court.name:'架网打羽毛球'}
   }
   for(const [i,{ball:b}] of g.world.pitches.entries()){
      if(b.available(p)||b.release>0)continue
      const q=rotate(p.x-b.track.x,p.z-b.track.z,-b.track.angle)
      if(Math.abs(q.x)<b.fw*.5&&Math.abs(q.z)<b.fd*.5)return {type:'sports',kind:'shootout',venue:i,key:'E',text:'五球点射'}
   }
}
export function fieldSigns(g,add){
   if(g.room||g.hoops||g.flying||g.guide||g.job||g.race||g.sport||g.push)return
   const p=g.player,sports=g.world.sports
   for(const c of sports.courses){
      if(dist(p,c.start)<34)add(c.start,2.06,'flag','竞速起点','sport')
   }
   if(p.ride)return
   const near=sports.courts.filter(c=>dist(c,p)<14).sort((a,b)=>dist(a,p)-dist(b,p))[0]
   if(near)add(near,1.64,'racket',near.native?'羽毛球':'临时羽毛球网','sport')
   for(const {ball:b} of g.world.pitches){
      const pt=local(b.track,0,-b.fd/2+Math.min(11,b.fd*.29))
      if(dist(p,pt)<24)add(pt,1.42,'soccer','点射','sport')
   }
}
export function positionForRace(g,at,mode){
 const {cars,moving,space}=g.world
 const previous=g.player.ride
 const ride=previous?.type===mode?previous:cars.find(v=>!v.away&&!v.drift&&v.type===mode)
 g.teleport(at)
 if(mode==='foot')return
 let v=ride
 if(!v){
    v=spawnVehicle({type:mode,...at,color:0x19b8ae},moving,g.stage)
    // Loan bikes should not acquire a parking space on the start line.
    v.home=space.place(cars.find(c=>c.type==='scooter')?.home||g.plan.spawn,1.18)
    cars.push(v)
 }
 Object.assign(v,at,{speed:0,steer:0,slip:0,braking:false,contact:null})
 v.root.visible=true
 equipRide(v,g.stage,g.style?.[mode])
 g.player.ride=v
 g.takeover?.link.board(v)
 space.setVehicles(cars,v)
 refreshVehicle(v,0)
 movePlayer(g,v,v.yaw)
 g.cam.yaw=v.yaw;g.cam.pitch=.142
}
function clearVenue(g,kind,field,mode){
 // Changing disciplines does not leave the previous bike or car on the
 // course. Keep the chosen vehicle, including its identity and paintwork.
 const {cars,space}=g.world
 const prior=g.player.ride
 const keep=kind==='track'?(prior?.type===mode?prior:cars.find(v=>!v.away&&!v.drift&&v.type===mode)):null
 if(prior&&prior!==keep)g.offVehicle(true)
 const obstructs=v=>{
    const r=v.type==='car'?2.43:1.16
    if(kind==='track'){
       for(let m=0;m<field.length+2;m+=2){
          if(dist(field.at(Math.min(m,field.length)),v)<field.width*.5+r+1)return true
       }
       return false
    }
    if(kind==='badminton')return dist(v,field)<9.8+r
    const b=field.ball
    return dist(v,local(b.track,0,-b.fd/2+Math.min(7,b.fd*.16)))<12+r
 }
 for(const v of cars){
    if(v===keep||v.away||v.drift||!obstructs(v))continue
    space.setVehicles(cars,v)
    const source=obstructs(v.home)?g.plan.spawn:v.home
    const q=space.place(source,v.type==='car'?2.24:1.1)
    Object.assign(v,{x:q.x,z:q.z,yaw:q.yaw||0,speed:0,steer:0,braking:false,pedalling:false})
    refreshVehicle(v,0)
 }
 space.setVehicles(cars,g.player.ride)
}
export function beginEvent(g,{kind,venue=0,mode=g.player.ride?.type||'foot',difficulty='duel'}){
 if(!g.world||g.busy)return
 if(g.duo?.connected&&!g.duo.opening){g.duo.propose({kind,venue,mode,difficulty});return}
 const {courses,courts}=g.world.sports
 const field=kind==='track'?courses[venue]:['football','shootout'].includes(kind)?g.world.pitches[venue]:kind==='badminton'?courts[venue]:null
 const free=freeMode(kind),challenge=free||definition(kind)
 if(!challenge&&(!field||!modes.some(m=>m.id===mode)))return
 g.ui.close()
 g.cancelActivity()
 g.skills.reset()
 g.life.cancel(true)
 if(g.inPhoto)g.stopPhoto()
 if(g.flying)g.flight()
 if(g.room)g.leaveRoom(false,true)
 g.noHud=false
 if(challenge){
   if(g.player.ride)g.offVehicle(true)
   g.sport=!free?createChallenge(g,kind):kind==='derby'?new SurvivalDerby(g):new CampusHunt(g,kind)
 }else clearVenue(g,kind,field,mode)
 if(kind==='track'){
   positionForRace(g,field.start,mode)
   g.sport=new TrackRace(g,field,mode,difficulty)
 }else if(kind==='football'&&g.duo?.match){
   g.sport=new PitchDuel(g,field)
 }else if(kind==='shootout'){
   field.ball.reset(true)
   g.teleport(field.ball.spawn)
   g.sport=new Shootout(g,field)
 }else if(kind==='badminton'){
   g.teleport({...local(field,0,4.05),yaw:-field.angle})
   g.sport=new Badminton(g,field)
 }
 g.resetKeys()
 g.ui.notes.replaceChildren()
 g.cam.lockedUntil=0
 g.ui.look.suspend()
 g.world.street.update(g,0)
 g.syncPlayer(0);g.updateCamera(0);g.ui.tick()
 g.audio.click()
}
export function leaveEvent(g,finished=false){
 const a=g.sport
 if(!a)return
 if(finished&&!g.duo?.match)g.honors?.solo(a)
 const result=finished?a.result():null
 const retry=a.retry
 g.sport=null
 g.ui.touch?.reset()
 a.dispose()
 g.resetKeys()
 g.cam.pitch=g.fp?.018:.116
 g.cam.yaw=g.player.yaw
 g.cam.lockedUntil=0
 g.syncPlayer(0);g.updateCamera(.01)
 if(finished){
    g.audio.success()
    g.ui.dialog({...result,ok:'再来一局',cancel:'继续漫游',done:()=>beginEvent(g,retry)})
 }
}
