import * as T from 'three'
import {group,Sculpt} from './sculpt.js'
import {canvasTexture} from './geometry.js'
import {clamp,walk,dist,aim,wrap,damp,TAU} from './math.js'
import {pose} from './people.js'
import {skillPose} from './skill-poses.js'
import {moves} from './skills.js'
import {tag,ribbon} from './play-art.js'
import {basic,hoop,lightPaint} from './sports-base.js'
import {Challenge} from './action-scene.js'
import {campusRoute,routeAt,pathLength,hintPoint} from './challenge-plan.js'

const clear=(g,a,b,pad=.08)=>g.space.probe({x:a.x,z:a.z,y:(a.y??.06)+.79},{x:b.x,z:b.z,y:(b.y??.06)+.79},pad,true)>.999
const horizontal=p=>({x:p.x,z:p.z})
function way(g,a,b){
   const line=clear(g,a,b,.36)?[horizontal(a),horizontal(b)]:g.world.routes.route(a,b,9)
   return line.length>=2?line:[horizontal(a),horizontal(b)]
}
function advanceRoll(game,dt){
 const g=game.game,p=g.player
 const a=game.roll
 const prev=a.phase
 a.t+=dt;a.phase=clamp(a.t/a.m.time,0,1)
 const stride=6.18*(a.phase-prev)
 p.yaw=a.yaw;p.vx=p.vz=0;p.speed=0
 g.space.move(p,Math.sin(p.yaw)*stride,-Math.cos(p.yaw)*stride,.329,0,p.y,1.69)
 p.y=g.space.floor(p.x,p.z,p.y)
 game.blockMove=true
 if(a.phase>=1)game.roll=null
}
function lineUp(g,goal){
 const h=aim(g.player,goal),side=g.duo.host?-1:1
 for(const d of [.73,.59,.43]){
    const q=walk(g.player,h+Math.PI/2*side,d)
    if(!g.space.free(q,.4)||!clear(g,g.player,q,.31))continue
    Object.assign(g.player,q,{y:g.space.floor(q.x,q.z)})
    return
 }
}
class Pursuit extends Challenge{
 constructor(g,kind){
    super(g,kind)
    this.freeMotion=true;this.blockMove=true
    this.path=campusRoute(g.world,g.player,150)
    this.length=pathLength(this.path)
    this.line=[];this.target=null;this.replan=0;this.turn=0;this.heading=0
    this.next=0;this.pulse=0
    this.track=ribbon(this.root,kind==='flag'?0x36ffdf:0xffd145)
    g.cam.pitch=kind==='flag'?.286:.192
 }
 follow(point,dt,move,snap=false){
    const g=this.game,p=g.player
    this.target=point?{x:point.x,z:point.z,name:point.name||this.title}:null
    if(!point){this.turn=0;this.line=[];return}
    if(snap||!this.line.length||this.replan<=this.clock||dist(point,this.line.at(-1))>1.75){
       this.line=way(g,p,point)
       this.replan=this.clock+.19
    }
    this.line[0]=horizontal(p)
    while(this.line.length>2&&(dist(p,this.line[1])<.57||clear(g,p,this.line[2],.35)))this.line.splice(1,1)
    const q=hintPoint(g.space,this.line)
    this.heading=aim(p,q)
    if(snap){g.cam.yaw=p.yaw=this.heading;g.cam.lockedUntil=0}
    this.turn=wrap(this.heading-g.cam.yaw)
    if(move.forward>.35&&Math.abs(move.x)<.18&&g.cam.lockedUntil<=g.t&&!this.roll&&dist(p,point)>.65){
       g.cam.yaw+=this.turn*(1-Math.exp(-dt*(Math.abs(this.turn)>.62?10:5)))
    }
 }
 common(dt){
    const g=this.game,p=g.player
    this.track(dt,p,p.yaw,p.y+.18,p.speed>5.3||!!this.roll,.091)
    this.next=Math.max(0,this.next-dt)
    this.pulse=Math.max(0,this.pulse-dt)
    this.blockMove=!this.tick(dt)
    return !this.blockMove
 }
 guide(){
    const a=this.turn
    if(Math.abs(a)<.29)return '↑'
    if(Math.abs(a)>2.47)return '↓'
    return a<0?(a<-.91?'←':'↖'):(a>.91?'→':'↗')
 }
}
function coin(parent){
 const base=group(parent)
 new Sculpt(1).hoop(0,0,0,.548,.067,0x8e4b1e,[0,0,0],30)
    .hoop(0,0,.035,.529,.055,0xffc438,[0,0,0],32)
    .hoop(0,0,.087,.523,.019,0xffface,[0,0,0],30)
    .finish(base,lightPaint(),false)
 const shape=new T.Shape()
 shape.moveTo(.124,.405);shape.lineTo(-.257,-.019);shape.lineTo(-.041,-.019)
 shape.lineTo(-.132,-.40);shape.lineTo(.26,.065);shape.lineTo(.043,.065);shape.closePath()
 const flash=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.05,bevelEnabled:false}),basic(0xffee98))
 base.add(flash)
 const disk=new T.Mesh(new T.CircleGeometry(.49,32),basic(0x854313,.73))
 disk.position.z=-.028
 base.add(disk)
 return base
}
export class LightHunt extends Pursuit{
 constructor(g){
    super(g,'lights')
    this.items=Array.from({length:12},(_,i)=>{
       const pos=routeAt(this.path,8.5+i*9.35)
       const q=g.space.place(pos,.435)
       q.y=g.space.floor(q.x,q.z)
       const base=coin(this.root)
       const ring=hoop(this.root,.934,.068,0xffdb6b,.91)
       ring.position.set(q.x,q.y+.047,q.z)
       return {q,base,ring}
    })
    this.magnet=hoop(this.root,1,.051,0xffe788,.83)
    this.mark=tag(this.root,'追光','#ffdd65',.98,.087)
    this.count=this.combo=this.best=this.score=this.perfect=0;this.last=-10
    if(g.duo?.match)lineUp(g,this.items[0].q)
    this.follow(this.items[0].q,0,{},true)
    this.update(0,{})
 }
 key(code){
    if(this.done||this.clock<0)return
    if(code==='KeyE')this.follow(this.items[this.count].q,0,{},true)
    if(code==='Space'&&!this.next){
       this.next=4.2;this.pulse=.92;this.signal('吸附开启',.86,435)
    }
 }
 update(dt,move){
    const g=this.game,p=g.player,now=this.common(dt)
    if(this.count>=this.items.length){this.done=true;return}
    const pt=this.items[this.count].q
    if(this.clock-this.last>2.6)this.combo=0
    if(now&&dist(p,pt)<(this.pulse?4.7:1.51)&&Math.abs(p.y-pt.y)<1.9&&clear(g,p,pt)){
       this.count++;this.combo++;this.last=this.clock
       this.best=Math.max(this.best,this.combo)
       const precise=this.pulse>.85&&dist(p,pt)>=2
       if(precise)this.perfect++
       const points=90+this.combo*15+(precise?130:0)
       this.score+=points
       this.fx.emit(pt.x,pt.y+.57,pt.z,0xffd64f)
       this.signal((precise?'完美吸附！':this.combo+' 连击')+'　+'+points,.74,441+this.combo*39)
       this.replan=-1
    }
    this.done=this.left<=0||this.count>=this.items.length
    this.magnet.visible=this.pulse>0
    if(this.pulse){
       this.magnet.position.set(p.x,p.y+.078,p.z)
       this.magnet.scale.setScalar(4.7*(1-.44*this.pulse))
       this.magnet.material.opacity=.84*this.pulse
    }
    this.items.forEach(({q,base,ring},i)=>{
       if(!(base.visible=ring.visible=i>=this.count&&i<this.count+4))return
       const active=i===this.count
       base.scale.setScalar(active?1:.58)
       base.position.set(q.x,q.y+1.11+.156*Math.sin(this.age*3.7+i),q.z)
       base.rotation.y=-g.cam.yaw+.39*Math.sin(this.age*3.1)
       ring.material.opacity=active?.88:.43
       ring.scale.setScalar((active?1:.64)+.14*Math.sin(this.age*4.2+i))
    })
    if(!this.done){
       const q=this.items[this.count].q
       this.mark.face(g.stage.camera,q.x,q.y+2.17,q.z)
       this.follow(q,dt,move)
    }
 }
 hud(){
    const d=dist(this.game.player,this.target)
    const ready=!this.next&&d>=2&&d<4.7
    return {a:this.count+' / 12 枚',b:this.combo+' 连击',bar:this.combo?clamp(1-(this.clock-this.last)/2.6,0,1):0,
       tip:this.guide()+' '+d.toFixed(1)+' m　'+(ready?'现在吸附！':this.feedback||(this.next?'吸附 '+this.next.toFixed(1)+' 秒':this.perfect>=2?'完美 '+this.perfect+' 次':'完美 '+this.perfect+' / 2')),alarm:this.left<=6,ready}
 }
 result(){
    const win=this.count===12
    return this.summary(win?'集齐光标':'收集 '+this.count+' / 12','最高 '+this.best+' 连击　完美吸附 '+this.perfect+' 次',
       win?(this.best>=8&&this.perfect>=2?3:2):this.count>=6?1:0,this.score+(win?10*this.left:0))
 }
}
function pennant(parent){
 const root=group(parent)
 new Sculpt(1).rod(0,0,0,0,1.58,0,.025,0xe7f9ff).orb(0,1.59,0,.06,.06,.06,0xffcc50).finish(root,lightPaint(),false)
 const ink=basic(0xffffff)
 ink.map=canvasTexture(256,160,(ctx,w,h)=>{
    ctx.fillStyle='#ffcb36';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#102640'
    for(const x of [65,115]){
       ctx.beginPath();ctx.moveTo(x,32);ctx.lineTo(x+54,80);ctx.lineTo(x,128);ctx.lineTo(x+30,128)
       ctx.lineTo(x+84,80);ctx.lineTo(x+30,32);ctx.closePath();ctx.fill()
    }
    ctx.fillRect(0,0,13,h)
 })
 const cloth=new T.Mesh(new T.PlaneGeometry(.82,.52,12,2),ink)
 cloth.position.set(.41,1.276,0)
 root.add(cloth)
 const attr=cloth.geometry.attributes.position
 return (p,yaw,t)=>{
    const back=walk(p,p.yaw,-.176)
    root.position.set(back.x+.132*Math.cos(p.yaw),p.y+.826,back.z+.132*Math.sin(p.yaw))
    root.rotation.y=-yaw
    for(let i=0;i<attr.count;i++){
       const u=attr.getX(i)+.41
       attr.setZ(i,.174*u*Math.sin(9*u-t*9))
    }
    attr.needsUpdate=true
 }
}

// The same flag is visible in both worlds. Only the host decides possession
// and time, using the last received position and the campus collision index.
export class PairFlagRush extends Pursuit{
 constructor(g){
    super(g,'flag')
    this.duel=g.duo.match
    this.slot=this.duel.slot
    this.flag=pennant(this.root)
    this.band=hoop(this.root,.72,.092,0xffc035)
    this.home=routeAt(this.path,7.4)
    this.home.y=g.space.floor(this.home.x,this.home.z)
    this.owner=-1;this.scores=[0,0];this.grace=this.swipe=0
    this.evade=[0,0];this.roll=null;this.ready=[0,0]
    this.serial=0;this.seen=-1;this.nextSend=0
    lineUp(g,this.home)
    this.follow(this.home,0,{},true)
    this.update(0,{})
 }
 get mine(){return this.owner===this.slot}
 get holder(){return this.owner<0?this.home:this.mine?this.game.player:this.duel.duo.peer||this.home}
 pairStart(){
    return {network:true,tick:()=>this.snapshot(),message:p=>this.receive(p),status:()=>this.scores[1-this.slot].toFixed(1)+' s',
        complete:()=>{if(this.duel.host)this.duel.finish(this.scores)}}
 }
 snapshot(reliable=false){
    if(!this.duel.host||!this.duel.active||!reliable&&this.nextSend>performance.now())return
    this.nextSend=performance.now()+58
    const v=[this.clock,this.owner,...this.scores,this.grace,this.home.x,this.home.z].map(n=>Math.round(n*1000)/1000)
    this.duel.send('flag',{n:++this.serial,v},!reliable)
 }
 receive(p){
    if(this.duel.paused)return false
    if(this.duel.host&&p.k==='grip'){
       if(p.roll){if(this.clock>=this.ready[1]){this.ready[1]=this.clock+2.8;this.evade[1]=this.clock+.69}}
       else this.take(1)
       return true
    }
    const a=p.v
    if(!this.duel.host&&p.k==='flag'&&Number.isSafeInteger(p.n)&&p.n>this.seen&&Array.isArray(a)&&a.length===7&&
          a.every(n=>Number.isFinite(n)&&Math.abs(n)<2000)&&[-1,0,1].includes(a[1])){
       this.seen=p.n
       this.clock=clamp(a[0],-2.5,50);this.left=50-Math.max(0,this.clock)
       this.scores=[clamp(a[2],0,15),clamp(a[3],0,15)]
       this.grace=clamp(a[4],0,3)
       if(Math.hypot(this.home.x-a[5],this.home.z-a[6])<20){
          this.home.x=a[5];this.home.z=a[6];this.home.y=this.game.space.floor(a[5],a[6])
       }
       if(this.owner!==a[1])this.change(a[1])
       return true
    }
    return false
 }
 change(slot){
    this.owner=slot
    const h=this.holder
    this.fx.emit(h.x,h.y+1.42,h.z,this.mine?0x37fada:0xfbb659)
    this.signal(this.mine?'夺旗成功，快跑！':'好友拿到了旗！',.82,this.mine?684:247)
    this.replan=-1
 }
 take(slot){
    if(this.owner===slot||this.clock<0||this.grace||this.evade[slot]>this.clock||this.evade[this.owner]>this.clock)return
    const g=this.game,p=slot?this.duel.duo.peer:g.player,h=this.holder
    if(!p||dist(p,h)>2.17||Math.abs(p.y-h.y)>1.77||!clear(g,p,h))return
    this.grace=2.2
    this.change(slot)
    this.snapshot(true)
 }
 key(code){
    if(this.clock<0||this.done)return
    const p=this.game.player
    if(code==='KeyE'&&!this.swipe&&!this.mine&&!this.roll){
       this.swipe=.38
       if(this.grace>0){this.signal('持旗保护中',.4);return}
       if(dist(p,this.holder)>2.23){this.signal('再靠近一点',.42);return}
       if(this.duel.host)this.take(0)
       else this.duel.send('grip',{roll:false})
    }
    if(code==='Space'&&!this.next){
       this.next=2.8;this.evade[this.slot]=this.clock+.69
       this.roll={m:moves[8],phase:0,t:0,side:1,yaw:p.speed>1?p.yaw:this.game.cam.yaw,lift:0}
       if(!this.duel.host)this.duel.send('grip',{roll:true})
       this.signal('翻滚',.4,295)
    }
 }
 update(dt,move){
    const g=this.game,p=g.player,active=this.common(dt)
    if(active){
       this.grace=Math.max(0,this.grace-dt);this.swipe=Math.max(0,this.swipe-dt)
       if(this.roll)advanceRoll(this,dt)
       if(this.owner!==-1&&this.duel.host)this.scores[this.owner]=Math.min(15,this.scores[this.owner]+dt)
    }
    const h=this.holder
    this.flag(h,g.cam.yaw,this.age)
    this.band.position.set(h.x,h.y+.038,h.z)
    this.band.material.color.setHex(this.grace>0?0x7bcaff:0xffc035)
    this.follow(this.mine?null:h,dt,move)
    this.done=this.duel.host&&(this.left<=0||Math.max(...this.scores)>=15)
 }
 pose(){
    const g=this.game
    if(this.roll)skillPose(g,this.roll)
    else if(this.mine)g.hero.limbs[1].arm.rotation.x=1.05
    else if(this.swipe>0)g.hero.limbs[0].arm.rotation.x=1.5
 }
 hud(){
    const g=this.game,d=dist(g.player,this.holder),key=g.ui.touch?'点「夺旗」':'按 E 夺旗'
    const can=d<2.17&&!this.grace&&!this.mine,near=this.duel.duo.peer&&dist(g.player,this.duel.duo.peer)<3.2
    const tip=this.feedback||(this.grace?'持旗保护 '+this.grace.toFixed(1)+' 秒':this.mine?
      (near?'好友靠近！翻滚躲开':'守住旗子 · '+(this.next?'翻滚 '+this.next.toFixed(1)+' 秒':'翻滚就绪')):
      can?key:this.guide()+' '+(this.owner===-1?'去拿旗':'追赶好友')+'　'+Math.ceil(d)+' m')
    const a=this.scores[this.slot],b=this.scores[1-this.slot]
    return {a:'我 '+a.toFixed(1)+' s',b:'好友 '+b.toFixed(1)+' s',bar:a/15,bar2:b/15,tip,alarm:this.mine&&near&&!this.grace,ready:can}
 }
}

const names=['我方','橙队','蓝队']
export class FlagRush extends Pursuit{
 constructor(g){
    super(g,'flag')
    this.runners=[7.4,3.95].map((d,i)=>{
       const p=routeAt(this.path,d)
       if(i){
          const s=walk(p,p.yaw+Math.PI/2,1.77)
          if(g.space.free(s,.45)&&clear(g,p,s,.32))Object.assign(p,s)
       }
       return {...p,y:g.space.floor(p.x,p.z),age:0,step:0,model:this.athlete(i?48:37),nextPath:0,slow:0,
          line:[],mark:tag(this.root,names[i+1],i?'#75c9ff':'#ff996d',.95,.079)}
    })
    this.flag=pennant(this.root)
    this.band=hoop(this.root,.72,.092,0xffc035)
    this.scores=[0,0,0];this.owner=1;this.stolen=0;this.grace=0
    this.tail=14;this.direction=1;this.warn=0;this.swipe=0;this.roll=null;this.lunges=0;this.dodges=0;this.cpuWait=0
    this.follow(this.runners[0],0,{},true)
    this.update(0,{})
 }
 get holder(){return this.owner?this.runners[this.owner-1]:this.game.player}
 grab(i){
    const old=this.owner
    if(old)this.runners[old-1].slow=.85
    this.owner=i;this.grace=2.32;this.warn=0;this.lunges=0
    this.cpuWait=this.grace+.72
    this.swipe=0
    if(!i)this.stolen++
    this.signal(i?names[i]+' 抢到旗！':'拿到了！快跑',1.05,i?239:682)
    const p=this.holder
    this.fx.emit(p.x,p.y+1.48,p.z,i?0xffaa36:0x38f5d4)
    for(const r of this.runners)r.nextPath=-1
    this.replan=-1
    // Pick the nearest escape lane on the real walking route, then keep
    // advancing along it while pursued. No teleport on possession changes.
    if(i){
       let best=Infinity
       for(let m=0;m<this.length;m+=2){
          const q=routeAt(this.path,m),d=dist(q,p)
          if(d<best){best=d;this.tail=m}
       }
       const rival=old?this.runners[old-1]:this.game.player
       this.direction=dist(routeAt(this.path,this.tail+6),rival)>=dist(routeAt(this.path,this.tail-6),rival)?1:-1
       this.tail=clamp(this.tail+this.direction*7,0,this.length)
    }
 }
 key(code){
    if(this.clock<0||this.done)return
    const g=this.game,p=g.player
    if(code==='KeyE'&&!this.swipe&&this.owner&&!this.roll){
       this.swipe=.43
       if(this.grace>0){this.signal('持旗保护中',.4);return}
       if(dist(p,this.holder)<2.17&&clear(g,p,this.holder))this.grab(0)
       else this.signal('再靠近一点',.38)
    }
    if(code==='Space'&&!this.next){
       this.next=2.8
       this.roll={m:moves[8],phase:0,t:0,side:1,yaw:p.speed>1?p.yaw:g.cam.yaw,lift:0}
       this.signal('翻滚',.4,295)
    }
 }
 chase(r,i,dt){
    const g=this.game,holder=i===this.owner
    const chasingMe=!this.owner
    r.slow=Math.max(0,r.slow-dt)
    let to=this.holder
    if(holder){
       to=routeAt(this.path,this.tail)
       if(dist(r,to)<2.1){
          if(this.tail>=this.length-.1||this.tail<.1)this.direction*=-1
          this.tail=clamp(this.tail+this.direction*7,0,this.length)
          to=routeAt(this.path,this.tail)
          r.nextPath=-1
       }
    }
    if(!holder&&dist(to,r)<6.1){
       const side=walk(to,to.yaw+Math.PI/2,(i===1?-1:1)*(chasingMe?1.05:.74))
       if(g.space.free(side,.39)&&clear(g,to,side,.343))to=side
    }
    if(!r.line.length||r.nextPath<=this.clock){
       r.line=way(g,r,to)
       r.nextPath=this.clock+.23+(i-1)*.05
    }
    r.line[0]=horizontal(r)
    const q=clear(g,r,to,.325)?to:hintPoint(g.space,r.line)
    const d=dist(q,r),gap=dist(to,r),angle=aim(r,q)
    const pace=r.slow?1.25:holder?4.33:chasingMe?7.79:5.29
    const speed=d>.08&&(holder||gap>(chasingMe?.55:.44))?Math.min(pace,d/dt):0
    if(speed>.06)r.yaw+=wrap(angle-r.yaw)*(1-Math.exp(-dt*14))
    const was=horizontal(r)
    g.space.move(r,Math.sin(angle)*speed*dt,-Math.cos(angle)*speed*dt,.309,0,r.y,1.69)
    r.y=g.space.floor(r.x,r.z,r.y)
    const steps=dist(r,was)
    r.step+=steps*2.29
    this.stand(r.model,r.x,r.z,r.y,r.yaw)
    r.model.shadow.position.y=r.y+.018
    pose(r.model.model,r.step,dt?steps/dt:0,g.t)
    if(holder)r.model.model.limbs[1].arm.rotation.x=.99
    if(chasingMe&&this.lunges===i&&this.warn>0)r.model.model.limbs[0].arm.rotation.x=1.51
    const inFront=(r.x-g.player.x)*Math.sin(g.cam.yaw)-(r.z-g.player.z)*Math.cos(g.cam.yaw)
    r.mark.visible=holder||inFront>1.15&&dist(r,g.player)>2.1
    if(r.mark.visible)r.mark.face(g.stage.camera,r.x,r.y+(holder?2.84:2.17),r.z)
    r.model.model.root.visible=r.model.shadow.visible=dist(r,g.stage.camera.position)>.88
 }
 update(dt,move){
    const g=this.game,p=g.player,active=this.common(dt)
    if(active){
       this.grace=Math.max(0,this.grace-dt);this.swipe=Math.max(0,this.swipe-dt)
       this.cpuWait=Math.max(0,this.cpuWait-dt)
       if(this.roll)advanceRoll(this,dt)
       this.scores[this.owner]=Math.min(15,this.scores[this.owner]+dt)
    }
    for(const [j,r] of this.runners.entries())this.chase(r,j+1,active?dt:0)
    if(active&&!this.grace){
       if(this.owner){
          const i=this.owner===1?2:1,r=this.runners[i-1]
          if(!r.slow&&!this.cpuWait&&dist(r,this.holder)<1.28&&clear(g,r,this.holder))this.grab(i)
       }else if(this.warn>0){
          this.warn=Math.max(0,this.warn-dt)
          if(!this.warn){
             const r=this.runners[this.lunges-1]
             if(!this.roll&&dist(p,r)<1.86&&clear(g,p,r))this.grab(this.lunges)
             else{
                this.dodges++;r.slow=1.05;this.grace=.58
                this.signal('成功甩开！',.71,643)
             }
          }
       }else{
          const i=this.runners.findIndex(r=>!r.slow&&dist(p,r)<2.47&&clear(g,p,r))
          if(i>=0){
             this.warn=.51;this.lunges=i+1;g.audio.tone(360,272,.154,.042)
          }
       }
    }
    const h=this.holder
    this.flag(h,g.cam.yaw,this.age)
    this.band.position.set(h.x,h.y+.038,h.z)
    this.band.material.color.setHex(this.grace>0?0x7bcaff:0xffc035)
    this.follow(this.owner?h:null,dt,move)
    this.done=this.left<=0||Math.max(...this.scores)>=15
 }
 pose(){
    const g=this.game
    if(this.roll)skillPose(g,this.roll)
    else if(!this.owner)g.hero.limbs[1].arm.rotation.x=1.05
    else if(this.swipe>0)g.hero.limbs[0].arm.rotation.x=1.5
 }
 hud(){
    const p=this.game.player,d=dist(p,this.holder),can=d<2.17&&!this.grace
    const tip=this.warn?'对方要抢旗 · 立即翻滚！':this.feedback||
       (this.owner?(this.grace?'保护 '+this.grace.toFixed(1)+' 秒':can?'现在夺旗！':this.guide()+' 追赶'+names[this.owner]+'　'+Math.ceil(d)+' m'):
       (this.grace?'保护 '+this.grace.toFixed(1)+' 秒 · 快跑':this.next?'翻滚 '+this.next.toFixed(1)+' 秒':'守住旗子 · 翻滚就绪'))
    return {a:'我 '+this.scores[0].toFixed(1)+' s',b:'橙 '+this.scores[1].toFixed(1)+'　蓝 '+this.scores[2].toFixed(1),
       bar:this.scores[0]/15,bar2:Math.max(...this.scores.slice(1))/15,tip,alarm:this.warn>0}
 }
 result(){
    const score=this.scores[0],win=score>Math.max(...this.scores.slice(1))
    return this.summary(win?'夺旗胜利！':'终场 · '+names[this.scores.indexOf(Math.max(...this.scores))]+'领先',
       '持旗 '+score.toFixed(1)+' 秒　抢旗 '+this.stolen+' 次　躲过 '+this.dodges+' 次',
       win?3:score>=9?2:this.stolen?1:0,100*score+this.stolen*64+this.dodges*40+(win?150+this.left*4:0))
 }
}
