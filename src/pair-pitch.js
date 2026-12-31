import {dist,local,aim,clamp,wrap} from './math.js'
import {EventScene} from './sports-base.js'
import {refreshPitch,kicking,recordGoal} from './pitch.js'
import {tag} from './play-art.js'
import {nums,fixed} from './pair-controls.js'

const pack=b=>[b.p.x,b.p.y,b.p.z,b.v.x,b.v.y,b.v.z,b.touch,b.release,b.resetIn,+b.goal].map(fixed)
function read(b,v){
 if(!nums(v,10,200)||Math.abs(v[0])>b.fw/2+15||Math.abs(v[2])>b.fd/2+15)return false
 const [x,y,z,vx,vy,vz,touch,release,resetIn,goal]=v
 b.p={x,y,z};b.v={x:vx,y:vy,z:vz}
 Object.assign(b,{touch,release,resetIn,goal:!!goal})
 return true
}
function friend(d){
 const p=d.peer
 if(!p||p.type||p.r!==String(d.g.plan.index)||performance.now()-d.actor.at>(d.net.viaRelay&&!p.speed?1750:490)||p.y>.68)return null
 return {...p,grounded:true,speed:clamp(p.speed,0,10)}
}
function kickFromFriend(d,b,p){
 const a=friend(d)
 if(!a||!Number.isFinite(p.yaw)||Math.abs(p.yaw)>7||!b.available(a))return false
 b.strike(p.yaw,p.hard===true)
 d.g.audio.noise(370,.14,.42)
 return true
}
function step(d,b,dt){
 const g=d.g
 const p=g.panel||g.room||g.hoops||g.race||g.job||g.flying||g.inPhoto?null:g.player
 const q=friend(d)
 const actor=q&&(!p||dist(q,b.pos)<dist(p,b.pos))?q:p
 const prev=b.shot,event=b.step(dt,actor)
 if(b.shot&&b.shot!==prev)b.shot.owner=actor===q?1:0
 return event
}

// Ordinary campus football also has a single ball per pitch. While a match
// is open its own referee takes over, so free play never alters a shootout.
export class SharedPitches{
 constructor(d){this.d=d;this.number=0;this.seen=-1;this.sent=0;this.lastGoal=-1}
 shot(ball,hard){
    const d=this.d,g=d.g
    if(d.host){ball.strike(g.cam.yaw,hard);if(ball.shot)ball.shot.owner=0}
    else d.send({t:'field',i:g.world.pitches.findIndex(p=>p.ball===ball),campus:g.plan.index,yaw:wrap(g.cam.yaw),hard})
 }
 receive(p){
    const d=this.d,g=d.g
    if(g.busy||d.match||d.opening||p.campus!==g.plan.index||!Number.isInteger(p.i))return
    const b=g.world.pitches[p.i]?.ball
    if(!b)return
    if(d.host){if(kickFromFriend(d,b,p))b.shot.owner=1;return}
    if(!Number.isSafeInteger(p.n)||p.n<0)return
    // A reliable goal may arrive after a newer position. Count it once,
    // without rewinding that position or assuming either player scored.
    if(p.n>this.seen){
       if(!read(b,p.v))return
       this.seen=p.n
    }
    if(p.event==='goal'&&p.n>this.lastGoal&&nums(p.v,10,200)&&p.v[9]===1&&p.v[8]>0){
       this.lastGoal=p.n
       this.goal(b,p.scorer)
    }
 }
 goal(ball,scorer){
    const d=this.d,g=d.g,mine=scorer===(d.host?0:1)
    if(mine)recordGoal(g)
    if(dist(g.player,ball.track)<ball.fd){
       g.audio.success()
       g.note(mine?'你进球了！':scorer===0||scorer===1?'好友进球！':'球进了！','稍后自动归位','soccer')
    }
 }
 tick(dt){
    const d=this.d,g=d.g
    if(d.match||d.opening||g.busy)return
    const t=performance.now()
    const send=t-this.sent>60
    for(const [i,pitch] of g.world.pitches.entries()){
       const b=pitch.ball
       if(d.host){
          const event=step(d,b,dt)
          const scorer=event?.goal?b.shot?.owner:undefined
          if(event?.goal)this.goal(b,scorer)
          if(send||event)d.send({t:'field',campus:g.plan.index,i,n:++this.number,v:pack(b),event:event?.goal?'goal':'',scorer},!event)
       }else b.step(dt)
       refreshPitch(pitch,dt)
    }
    if(send)this.sent=t
 }
}

export class PitchDuel extends EventScene{
 constructor(g,pitch){
    super(g,'football','球场 1 对 1')
    this.pitch=pitch;this.ball=pitch.ball
    this.duel=g.duo.match;this.mine=this.duel.slot
    this.line=[];this.freeMotion=true;this.blockMove=true
    this.clock=-2.5;this.left=90;this.score=[0,0];this.round=0
    this.seen=-1;this.number=0;this.at=0
    this.challenge={name:this.title,goal:'射入金色球门 · 先得 3 球或 90 秒领先',color:'#4ce6c7',
       keys:'WASD 带球　空格射门　E 强射　Q 看向球门'}
    this.destination=local(this.ball.track,0,(this.mine?1:-1)*this.ball.fd*.5)
    this.label=tag(this.root,'进攻门','#ffc55e',1.59,.1)
    this.ball.reset()
    this.starting()
 }
 starting(){
    const b=this.ball,p=local(b.track,0,this.mine?-2.3:2.3)
    this.game.teleport({...p,yaw:aim(p,b.pos)})
 }
 pairStart(){
    return {network:true,tick:()=>this.transmit(),message:p=>this.receive(p),status:()=>this.score[1-this.mine]+' 球',
       complete:()=>{if(this.duel.host)this.duel.finish(this.score)}}
 }
 transmit(reliable=false){
    if(!this.duel.host||!this.duel.active||!reliable&&performance.now()-this.at<47)return
    this.at=performance.now()
    this.duel.send('pitch',{n:++this.number,v:pack(this.ball),x:[fixed(this.clock),...this.score,this.round]},!reliable)
 }
 receive(p){
    if(this.duel.paused)return false
    if(p.k==='shoot'&&this.duel.host){
       if(this.clock>0&&kickFromFriend(this.duel.duo,this.ball,p))this.transmit(true)
       return true
    }
    if(!this.duel.host&&p.k==='pitch'&&Number.isSafeInteger(p.n)&&p.n>this.seen&&nums(p.x,4,120)&&read(this.ball,p.v)){
       this.seen=p.n
       const [t,a,b,r]=p.x
       if(a+b>this.score[0]+this.score[1])this.game.audio.success()
       this.clock=t;this.score=[a,b]
       if(r!==this.round){this.round=r;this.starting()}
       return true
    }
    return false
 }
 key(code){
    const g=this.game,b=this.ball
    if(code==='KeyQ'){
       g.cam.yaw=g.player.yaw=aim(g.player,this.destination)
       g.cam.lockedUntil=0;return
    }
    if(!['Space','KeyE'].includes(code)||this.clock<0||!b.available(g.player))return
    const hard=code==='KeyE'||g.keys.has('ShiftLeft')||g.keys.has('ShiftRight')
    g.kickAt=g.t;g.player.yaw=g.cam.yaw
    if(this.duel.host)b.strike(g.cam.yaw,hard)
    else this.duel.send('shoot',{yaw:wrap(g.cam.yaw),hard})
    g.audio.noise(370,.146,.68)
 }
 update(dt){
    const b=this.ball,g=this.game
    this.clock+=dt;this.age+=dt
    this.left=Math.max(0,90-Math.max(0,this.clock))
    this.blockMove=this.clock<0||!!b.resetIn
    if(this.clock>=0){
       if(this.duel.host){
          const event=step(this.duel.duo,b,dt)
          if(event?.goal){
             this.score[b.p.z<0?0:1]++
             g.audio.success()
             this.transmit(true)
          }
          if(event?.reset){this.round++;this.starting();this.transmit(true)}
          this.done=this.left<=0||Math.max(...this.score)>=3&&b.resetIn<.5
       }else if(!b.resetIn)b.step(dt)
    }
    refreshPitch(this.pitch,dt)
    this.label.face(g.stage.camera,this.destination.x,b.gh+.72,this.destination.z)
 }
 pose(){kicking(this.game)}
 hud(){
    const g=this.game,b=this.ball,can=b.available(g.player)
    const d=dist(g.player,b.pos),turn=wrap(aim(g.player,b.pos)-g.cam.yaw)
    const arrow=['↑','↗','→','↘','↓','↙','←','↖'][Math.round(turn*4/Math.PI+8)%8]
    const mine=this.score[this.mine],other=this.score[1-this.mine]
    return {a:'我方 '+mine,b:'好友 '+other,bar:mine/3,bar2:other/3,ready:can,
       tip:b.resetIn?b.goal?'进球！':'出界 · 中圈重开':can?g.ui.touch?'对准金色球门 · 点射门':'空格射门 · E 强射 · Q 对准球门':arrow+' 足球 '+d.toFixed(1)+' m'}
 }
 dispose(){
    this.ball.reset();refreshPitch(this.pitch,0)
    super.dispose()
 }
}
