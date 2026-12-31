import {clamp,wrap} from './math.js'
import {sampleKick,resultOf} from './kick-model.js'
import {createSoccer,advanceSoccer,soccerInput} from './robot-soccer.js'
import {changeRoster} from './robot-view.js'
import {setup,pauseMatch} from './robot-ui.js'
import {recordAction,beginReview,advanceReview} from './robot-replay.js'

export function startMatch(g){
 if(!g.room?.g.match||!g.life.allowed)return
 g.life.cancel()
 g.noHud=false
 g.robotOptions??={home:'K1',away:'T2',size:3,duration:90}
 setup(g)
}
// One path for the sports menu on every campus and the physical sixth floor.
export async function travelToRobots(g){
 if(g.busy)return
 if(!g.room?.g.match){
    g.cancelActivity()
    if(g.inPhoto)g.stopPhoto()
    if(g.room)g.leaveRoom(false)
    if(g.player.ride)g.offVehicle(true)
    g.flying=null
    if(g.plan.index!==5)await g.visit(5)
    const door=g.world.g.doors.find(d=>d.directory==='robot')
    if(!door){g.ui.close();g.note('请从工体北路校区综合楼进入六层');return}
    g.teleport({...door,y:door.floor,yaw:wrap(Math.PI-(door.angle||0))})
    g.ui.directory(door)
    g.ui.handle('roomChoice:2')
    g.draw(.016)
 }
 startMatch(g)
}
export function openRobotGame(g,penalties){
 if(g.duo?.connected&&!g.duo.opening&&!penalties){
    const {size,duration,home,away}=g.robotOptions
    g.duo.propose({kind:'robot',size,duration,home:g.duo.host?home:away,away:g.duo.host?away:home})
    return
 }
 const r=g.room
 if(!r?.g.match||!g.robotOptions)return
 const options={...g.robotOptions}
 const restore=r.match?.restore||{yaw:g.cam.yaw,pitch:g.cam.pitch}
 const game={...options,active:true,done:false,restore,camera:0,
    ...(penalties?{k:0,i:0,shot:null,history:[],scored:0,status:'等待射门'}:{sim:createSoccer({...options,paired:!!g.duo?.match&&g.duo.host})})}
 r.match=game
 changeRoster(r.g,game)
 g.ui.close()
 g.ui.notes.replaceChildren()
}
export function closeRobotGame(g,pick=false){
 const r=g.room
 if(r?.match){
    Object.assign(g.cam,r.match.restore)
    changeRoster(r.g,null)
    r.match=null
 }
 g.ui.close()
 if(pick)startMatch(g)
}
function finishReview(g){
 const s=g.room.match
 s.replay=null;s.hud=false
 pauseMatch(g)
 g.panelDirty=true
}
export function robotButton(g,id){
 if(id==='travel'){if(g.duo?.connected)g.duo.open('robot');else void travelToRobots(g);return}
 if(g.duo?.match&&['pause','exit','pick','again'].includes(id)){g.duo.open('match');return}
 if(!g.room?.g.match)return
 switch(id){
    case 'start':openRobotGame(g,false);break
    case 'practice':openRobotGame(g,true);break
    case 'again':openRobotGame(g,!g.room.match.sim);break
    case 'pick':closeRobotGame(g,true);break
    case 'resume':g.ui.close();break
    case 'exit':closeRobotGame(g);break
    case 'pause':pauseMatch(g);break
    case 'review':if(beginReview(g.room.match))g.ui.close();break
    case 'endReview':finishReview(g);break
    case 'view':matchKey(g,'KeyV');break
    default:{
       const found=/^(home|away|size|duration)(K1|T2|3|5|90|180|300)$/.exec(id)
       if(found&&g.panel==='robotSetup'){
          g.robotOptions[found[1]]=Number(found[2])||found[2]
          setup(g)
       }
    }
 }
}
export function robotPanelKey(g,code){
 if(g.panel==='robotSetup'){
    if(code==='Enter'||code==='Space')openRobotGame(g,false)
    if(code==='Digit1'||code==='Digit2')robotButton(g,code==='Digit1'?'size3':'size5')
    if(code==='Digit3')openRobotGame(g,true)
    if(code==='Escape'||code==='Backspace')g.ui.close()
    return
 }
 const s=g.room?.match
 if(!s)return
 if(code==='KeyP'&&s.goalClip){robotButton(g,'review');return}
 if(code==='KeyR'||s.done&&code==='Enter')openRobotGame(g,!s.sim)
 else if(code==='Backspace'||code==='Escape'&&s.done)closeRobotGame(g)
 else if(code==='KeyF')closeRobotGame(g,true)
 else if(code==='Escape'||code==='Enter')g.ui.close()
}
function controls(g){
 const have=(a,b)=>g.keys.has(a)||g.keys.has(b)?1:0
 const pad=g.ui.touch
 return {x:clamp(have('KeyD','ArrowRight')-have('KeyA','ArrowLeft')+(pad?.x||0),-1,1),
   z:clamp(have('KeyS','ArrowDown')-have('KeyW','ArrowUp')-(pad?.forward||0),-1,1),
   fast:!!(have('ShiftLeft','ShiftRight')||pad?.fast)}
}
export function matchKey(g,code){
 const s=g.room.match
 if(s.replay){
    if(['Escape','Backspace','Space','KeyP','Enter'].includes(code))finishReview(g)
    return
 }
 if(code==='Backspace'){if(s.duel)g.duo.open('match');else closeRobotGame(g);return}
 if(code==='Escape'){pauseMatch(g);return}
 if(s.sim){
    if(code==='KeyV')s.camera=1-s.camera
    else if(s.duel)s.duel.action(code,true,controls(g))
    else soccerInput(s.sim,code,true,controls(g))
    return
 }
 if(s.shot||s.done)return
 if(['KeyA','ArrowLeft','KeyD','ArrowRight'].includes(code)){
    s.k=clamp(s.k+(code==='KeyA'||code==='ArrowLeft'?-1:1),-4,4)
 }else if(code==='Space'||code==='Enter'||code==='KeyE'){
    s.shot={start:g.t,...resultOf(s.k,s.i,g.t)}
    s.status='摆腿'
 }
}
export function releaseMatch(g,code){
 const sim=g.room?.match?.sim
 if(g.room?.match?.duel)g.room.match.duel.action(code,false,controls(g))
 else if(sim)soccerInput(sim,code,false,controls(g))
}
export function cancelStrike(g){
 const sim=g.room?.match?.sim
 if(sim){sim.charge=null;sim.command=null}
}
function endGame(g,s){
 if(s.resultShown)return
 s.done=true;s.active=false;s.resultShown=true
 if(s.sim){
    const m=s.sim,key=['gtbl','robots',s.size,s.home,s.away,s.duration].join(':')
    g.honors?.round('robot',{points:m.score[0]})
    const best=g.catalog.records[key]??-1
    s.newBest=m.score[0]>best
    if(s.newBest){g.catalog.records[key]=m.score[0];g.book.save()}
    s.best=g.catalog.records[key]
 }
 if(g.ui)pauseMatch(g)
}
export function matchTick(g,dt){
 const s=g.room.match
 if(s.replay){if(advanceReview(s,dt))finishReview(g);return}
 if(s.done)return
 if(s.sim){
    const m=s.sim
    if(s.duel)s.duel.advance(dt,controls(g))
    else{
       advanceSoccer(m,dt,controls(g))
       recordAction(s)
    }
    for(const e of m.events){
       if(e.event==='goal')g.audio.success()
       if(e.event==='pass'||e.event==='shot')g.audio.noise(e.event==='shot'?283:380,.124,.107)
       if(e.event==='save'||e.event==='tackle')g.audio.noise(186,.16,.089)
       if(e.event==='switch')g.audio.click()
    }
    m.events.length=0
    if(m.phase==='done'){if(s.duel)s.duel.complete();else endGame(g,s)}
    return
 }
 if(!s.shot)return
 const sample=sampleKick(s,g.t)
 if(sample.age>.433&&!s.shot.kicked){
    s.status='射门';s.shot.kicked=true
    g.audio.noise(283,.146,.122)
 }
 if(sample.resolved&&!s.shot.resolved){
    s.shot.resolved=true
    s.history.push(!s.shot.saved)
    if(!s.shot.saved){s.scored++;s.status='球进了';g.audio.success()}
    else{s.status='被扑出';g.audio.noise(176,.228,.094)}
 }
 if(!sample.ready)return
 if(s.i===4){
    s.shot=null
    const key='gtbl:penalty'
    const best=g.catalog.records[key]??-1
    s.newBest=s.scored>best
    if(s.newBest){g.catalog.records[key]=s.scored;g.book.save()}
    s.best=g.catalog.records[key]
    endGame(g,s)
 }else{
    s.i++;s.shot=null;s.status='等待射门';s.k=0
 }
}
