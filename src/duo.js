import {idleKey} from './motion-buffer.js'
import {Passenger} from './passenger.js'
import {SharedPitches} from './pair-pitch.js'
import {PeerWire,codeIn,lanURL} from './peer-wire.js'
import {Partner,nickname,snapshot,readPose,meet,rendezvous,friendArrow,place} from './partner.js'
import {styleOf} from './style-book.js'
import {CAMPUSES} from './places.js'
import {friendPanel} from './friend-ui.js'
import {PairMatch,requestFor,roundTitle} from './paired.js'

const sayings=['跟我来','等我一下','去操场吧','来合个影','漂亮！','再来一局','我到啦','一起找星片']
const now=()=>performance.now()
const key='roam-buu-nickname'
const saved=()=>{try{return localStorage.getItem(key)||''}catch{return ''}}
export class Duo{
 constructor(g){
    this.g=g;g.duo=this
    this.passenger=new Passenger(this)
    this.net=new PeerWire((type,data)=>this.transport(type,data))
    this.connected=false;this.name=saved()?nickname(saved()):'';this.peerName='好友'
    this.last=0;this.ping=0;this.sent=0;this.seq=0;this.seen=-1
    this.sayings=sayings;this.preset={};this.wins=[0,0]
    this.lan=lanURL(location)
    this.notice='';this.dialog='';this.epoch=0;this.onSite=false
    const t=document.createElement('button')
    t.id='partnerHUD';t.hidden=true;t.dataset.do='friends'
    document.getElementById('inGame').append(t)
    this.badge=t
    window.addEventListener('pagehide',()=>this.stop(true))
    document.addEventListener('visibilitychange',()=>{
       if(this.match&&document.hidden&&!this.match.localPause)this.open('match')
    })
 }
 get host(){return this.net.host}
 get slot(){return this.host?0:1}
 get ui(){return this.g.ui}
 get peer(){return this.actor?.latest}
 get playing(){return this.connected&&this.match?.active}
 start(fragment=location.hash){
   const hash=codeIn(fragment)
   if(hash&&/^BUU2[ARL]/.test(hash)){
      this.importCode=hash
      if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
      this.open(hash.startsWith('BUU2A')?'accept':'relayJoin')
   }else if(this.lan){this.open('lan');this.net.lan()}
 }
 open(page){
    const g=this.g
    if(g.room?.match&&!this.match){g.note('请先结束当前机器人比赛');return}
    if(g.inPhoto)g.stopPhoto()
    if(this.match&&this.match.active)this.match.pause(true)
    if(g.panel!=='friends')this.ui.pause('friends')
    this.dialog=page||(this.pending?'invite':this.match?'match':this.connected?'connected':this.ticket?'ticket':this.net.kind?'wait':'home')
    friendPanel(this)
 }
 refresh(){if(this.g.panel==='friends')friendPanel(this)}
 rename(input){
    this.name=nickname(input)
    try{localStorage.setItem(key,this.name)}catch{}
    this.introduce()
 }
 introduce(){
    if(this.net.ready)this.send({t:'identity',name:this.name|| (this.host?'领队':'搭档'),style:styleOf(this.g.style)})
 }
 send(data,fast=false){return this.net.send(data,fast)}
 transport(type,data){
    const g=this.g
    if(type==='interrupted'){
       this.passenger.leave(false)
       g.takeover.link.abort(false)
       this.interruptedMatch=!!(this.match||this.opening)
       if(this.interruptedMatch)this.end()
       this.pending=null;this.result=null
       this.notice='网络中断 · 正在自动重连，保留座位 '+(this.net.viaRelay?32:16)+' 秒'
       this.dialog='connected';this.refresh()
       g.resetKeys()
       this.badge.hidden=false;this.badge.textContent='正在重连　·　保留座位'
       if(this.actor){this.actor.root.visible=false;this.actor.clearRide()}
       return
    }
    if(type==='restored'){
       this.notice='';this.pingAt=this.ping=this.sharedAt=0;this.last=now()
       g.resetKeys();g.clock=now()
       if(this.actor)this.actor.fresh=true
       this.introduce();this.sendPose(true);g.climate?.share();this.refresh()
       if(!this.connected)this.hello()
       g.note('已恢复双人漫游',this.interruptedMatch?'本局中断，保留此前的胜场':'已回到原来的房间','friends')
       return
    }
    if(type==='route'){
       if(!this.connected||data==='idle')return
       this.ping=this.pingAt=0
       this.net.flow.probes.length=0
       if(this.dialog==='connected')this.refresh()
       if(!g.panel){
          if(data==='invited')g.note('好友想尝试直连',this.ui.touch?'点联机选择是否同意':'按 F2 选择是否同意','friends')
          else if(data==='direct')g.note('已切到直连','中转房间保持待命','friends')
          else if(data==='failed'||data==='off')g.note('仍在原房间','继续使用临时中转','friends')
       }
    }else if(type==='retry'){
       this.notice=data===2?'线路暂时不通，正在最后一次自动重试…':'首次连接未接通，正在重试同一房间…'
       this.refresh()
    }else if(type==='seat'){
       this.notice=data?'你是房主，等待好友加入':'已找到房间'
       this.dialog='wait';this.refresh()
    }else if(type==='open'){
       this.epoch++;this.notice='正在与好友同步…'
       this.dialog='wait';this.refresh()
       this.last=now();this.lastHello=0;this.sent=0;this.seen=-1;this.canRest=false;this.sharedAt=0
       this.hello()
    }else if(type==='end'){
       const retry=!this.connected&&(data.kind==='rtc'||data.kind==='relay')
       const pending=retry&&data.kind==='relay'?this.importCode:null
       this.clear()
       this.importCode=pending
       this.notice=data.reason;this.dialog=retry?'recover':'home'
       if(g.panel==='friends')this.refresh()
       else g.note('联机已结束',data.reason,'friends')
    }else if(type==='packet')this.packet(data)
 }
 hello(){
    this.lastHello=now()
    this.send({t:'hello',v:2,packed:1,still:1,campus:this.g.plan.index,light:this.g.settings.light,name:this.name||(this.host?'领队':'搭档'),style:styleOf(this.g.style)})
 }
 identity(p){
    const name=nickname(p.name),style=styleOf(p.style)
    if(this.actor&&name===this.peerName&&JSON.stringify(style)===JSON.stringify(this.peerStyle))return
    this.peerName=name;this.peerStyle=style
    const latest=this.peer
    this.actor?.dispose()
    this.actor=new Partner(this.g,name,style)
    if(latest)this.actor.push(latest)
 }
 async sync(p){
    const g=this.g,ticket=this.epoch
    if(this.connecting||this.connected||g.busy)return
    this.connecting=true
    this.identity(p)
    if(!this.host){
       g.cancelActivity()
       if(g.room)g.leaveRoom(false,true)
       if(g.plan.index!==p.campus)await g.visit(p.campus)
       if(ticket!==this.epoch)return
       if(g.plan.index!==p.campus){this.net.stop('校区加载失败');return}
       // Room weather is independent of saved solo preferences.
       this.onSite=false
    }
    this.fields=new SharedPitches(this)
    this.connected=true;this.connecting=false;this.ticket='';this.importCode=''
    this.notice='';this.dialog='connected';this.seq=0;this.wins=[0,0]
    this.send({t:'ready'})
    this.sendPose()
    if(g.panel==='friends')this.ui.close()
    g.note(this.peerName+' 已加入',(this.ui.touch?'点联机':'F2')+' · 邀请比赛、集合或换校区','friends')
 }
 packet(p){
    const g=this.g
    this.last=now()
    if(p.t==='hello'){
       if(p.v!==2||!Number.isInteger(p.campus)||!CAMPUSES[p.campus]){this.net.stop('版本不一致，请双方刷新到最新版');return}
       if(!this.connected){
          this.net.fastPose=p.packed===1
          this.canRest=p.still===1
          // The WebSocket room already sends a reliable hello at #GO.
          if(!this.gotHello&&this.net.kind==='rtc')this.hello()
          this.gotHello=true
          this.sync(p).catch(()=>this.net.stop('同步校区失败，请重新连接'))
       }else this.send({t:'ready'})
       return
    }
    if(p.t==='ready'){this.gotReady=true;return}
    if(p.t==='ping'){if(Number.isFinite(p.at))this.send({t:'pong',at:p.at});return}
    if(p.t==='pong'){
       const measured=this.net.flow.reply(p.at,now())
       if(measured){
          this.ping=measured
          const label=document.getElementById('roomLatency')
          if(label)label.textContent=this.net.linkName+' · '+measured+' ms'
       }
       return
    }
    if(!this.connected)return
    if(p.t==='seat'){this.passenger.receive(p);return}
    if(p.t==='climate'){g.climate?.receive(p);return}
    if(p.t==='ride'){g.takeover.link.receive(p);return}
    if(p.t==='field'){this.fields?.receive(p);return}
    if(p.t==='identity'){
       this.nextIdentity={name:nickname(p.name),style:styleOf(p.style)}
    }else if(p.t==='still'&&this.canRest&&this.net.viaRelay&&p.n===this.seen&&this.peer?.speed===0){
       // Only extend the most recent stationary pose. Never revive a dropped
       // vehicle, advance a moving pose, or accept an earlier seat generation.
       if(!this.match&&now()-this.actor.at<4300&&this.peer.r===place(g))this.actor.at=now()
    }else if(p.t==='move'&&Number.isSafeInteger(p.n)&&p.n>this.seen){
       const pose=readPose(p)
       if(!pose)return
       this.seen=p.n;this.actor.push(pose)
       g.takeover.link.observe(pose)
       if(!this.host&&!this.onSite&&!g.busy&&!this.match&&pose.r===place(g)){
          this.onSite=meet(g,pose)
       }else if(!this.host&&this.separate&&!this.match&&!this.opening&&!g.busy){
          this.separate=false
          if(!g.player.ride&&pose.r===place(g)&&Math.hypot(g.player.x-pose.x,g.player.z-pose.z)<1.2)meet(g,pose)
       }
    }else if(p.t==='say'&&Number.isInteger(p.i)&&sayings[p.i]&&(!this.heard||now()-this.heard>630)){
       this.heard=now();g.note(this.peerName,sayings[p.i],'friends')
    }else if(p.t==='invite'){
       const offer=requestFor(g,p.data)
       if(!offer||g.takeover.locked||this.pending||this.match||g.busy||g.room?.match||g.inPhoto||g.panel==='studio'||g.panel==='board'||this.opening||
         typeof p.id!=='string'||!/^[AB]\d{1,10}$/.test(p.id)){
          this.send({t:'decline',id:typeof p.id==='string'?p.id.slice(0,11):''});return
       }
       this.pending={id:p.id,data:offer,mine:false,at:now()}
       this.result=null;this.notice='';this.open('invite')
    }else if(p.t==='decline'&&this.pending&&this.pending.id===p.id){
       this.pending=null;this.notice='邀请已结束，可以重新邀请';this.dialog='connected';this.refresh()
    }else if(p.t==='accept'&&this.pending?.mine&&this.pending.id===p.id){
       this.launch(this.pending)
    }else if(p.t==='loaded'&&p.id===this.session){
       this.remoteLoaded=true;this.go()
    }else if(p.t==='go'&&!this.host&&p.id===this.session&&this.localLoaded&&!this.running){
       if(this.match&&!this.match.layout(p.layout)){this.fail('场地不一致，请重新邀请');return}
       this.begin()
    }else if(p.t==='abort'&&p.id===this.session&&this.session){
       this.end('好友退出了本局')
    }else if(p.t==='match'&&this.match&&p.id===this.session){
       this.match.receive(p)
    }
 }
 moveToFriend(guide=false){
    const g=this.g,p=this.peer
    if(!p||this.match||g.busy)return
    if(this.passenger.session){this.ui.close();g.note('正在同乘','停车后按 F 下车再集合','friends');return}
    this.ui.close()
    if(!rendezvous(g,p,guide))g.note('此处不方便集合','请结束当前任务，或让好友先走到附近空地')
 }
 say(i){
    if(this.connected&&sayings[i]){this.send({t:'say',i});this.ui.close();this.g.note('我',sayings[i],'friends')}
 }
 propose(data){
    const option=requestFor(this.g,data)
    if(this.net.returning||!this.connected||!option||this.g.takeover.locked||this.match||this.pending||this.opening)return false
    const id=(this.host?'A':'B')+(++this.seq)
    this.pending={id,data:option,mine:true,at:now()}
    this.result=null;this.notice=''
    this.open('invite')
    this.send({t:'invite',data:option,id})
    return true
 }
 reply(yes){
    const p=this.pending
    if(!p)return
    if(!yes){
       this.send({t:'decline',id:p.id})
       this.pending=null;this.notice='';this.open('connected')
    }else if(!p.mine){
       this.send({t:'accept',id:p.id})
       this.launch(p)
    }
 }
 async launch(p){
    this.passenger.leave(false)
    const g=this.g,option=p.data
    this.pending=null;this.session=p.id;this.opening=true;this.running=false
    this.remoteLoaded=false;this.localLoaded=false;this.started=now()
    try{
       if(g.panel)this.ui.close()
       g.cancelActivity()
       if(g.inPhoto)g.stopPhoto()
       if(g.room)g.leaveRoom(false,true)
       if(g.plan.index!==option.campus||option.kind==='travel')await g.visit(option.campus)
       if(this.session!==p.id)return
       if(option.campus!==g.plan.index)throw Error('campus load')
       if(option.kind!=='travel'){
          this.match=new PairMatch(this,option)
          await this.match.prepare()
          if(this.session!==p.id)return
       }
       this.notice='正在等待好友准备…';this.open('loading')
       this.localLoaded=true;this.send({t:'loaded',id:p.id});this.go()
    }catch(e){if(window.dev)console.error(e);this.fail('双方未能载入同一场地，请重新选择')}
 }
 go(){
    if(!this.host||!this.localLoaded||!this.remoteLoaded||this.running)return
    this.send({t:'go',id:this.session,layout:this.match?.layout()})
    this.begin()
 }
 begin(){
    this.running=true;this.opening=false;this.notice=''
    this.ui.close()
    if(this.match)this.match.begin()
    else{
       this.session=null;this.onSite=false;this.sendPose()
       this.g.note('一起出发',this.g.plan.name+'校区','friends')
    }
 }
 fail(message='已结束本局'){
    if(this.session)this.send({t:'abort',id:this.session})
    this.end(message)
 }
 end(message='',summary=null){
    const g=this.g,match=this.match
    this.match=null;this.opening=false;this.session=null;this.running=false
    this.localLoaded=this.remoteLoaded=false
    if(match){
       match.dispose();this.separate=true
       if(this.connected&&!this.net.returning)this.sendPose(true)
    }
    if(g.panel==='friends')this.ui.close()
    if(summary){
       this.result=summary
       if(summary.winner===0||summary.winner===1)this.wins[summary.winner]++
       this.open('result')
    }else if(message)g.note(message,'已回到校园漫游','friends')
 }
 clear(){
    this.passenger.leave(false);this.passenger.seen=0
    this.g.climate?.leave()
    this.g.takeover.link.clear()
    this.epoch++
    this.connected=this.connecting=this.gotHello=this.gotReady=false
    if(this.match||this.opening)this.end()
    this.nextIdentity=null;this.separate=false
    this.lastIdentity=0;this.ping=0;this.pingAt=0;this.lastIdle='';this.lastMoveAt=0
    this.pending=this.result=this.ticket=this.importCode=null
    this.actor?.dispose();this.actor=null;this.fields=null
    this.badge.hidden=true
    document.getElementById('openFriends')?.classList.remove('active')
    document.getElementById('inGame')?.classList.remove('duoRound')
 }
 stop(silent=false){
    this.net.stop('',true);this.clear()
    if(!silent){this.ui.close();this.g.note('已返回单人漫游')}
 }
 sendPose(reliable=false){
    const t=this.sent=now(),key=idleKey(this.g)
    const relay=this.net.viaRelay&&!this.net.trial?.active
    if(!reliable&&key&&this.lastIdle===key){
       if(t-this.lastMoveAt<(relay?840:380))return
       // Once idle animations settle, refresh a parked player without
       // repeatedly resending all 64 joint components on the same WSS stream.
       if(relay&&this.canRest&&this.g.player.speed===0&&t-this.restAt>1250&&t-this.fullAt<4700){
          if(this.send({t:'still',n:this.fullNumber}))this.lastMoveAt=t
          return
       }
    }
    if(this.send({t:'move',n:++this.motion,ms:Math.round(t),...snapshot(this.g)},!reliable)){
       if(key!==this.lastIdle)this.restAt=t
       this.fullAt=t;this.fullNumber=this.motion
       this.lastIdle=key;this.lastMoveAt=t
    }
 }
 motion=0
 tick(dt){
    if(!this.net.ready||this.net.returning)return
    const t=now(),g=this.g
    if(t-this.last>30000||this.net.disconnectedAt&&t-this.net.disconnectedAt>18000){
       this.net.stop('长时间未收到好友消息，已恢复单人');return
    }
    if((!this.gotReady||!this.connected)&&t-this.lastHello>(this.net.viaRelay?8900:1100))this.hello()
    if(!this.pingAt||t-this.pingAt>2400){
       this.pingAt=t;this.net.flow.probe(t);this.send({t:'ping',at:t})
    }
    if(!this.connected||g.busy)return
    if(this.host&&this.gotReady&&(!this.sharedAt||t-this.sharedAt>6400))g.climate?.share()
    g.takeover.link.watch()
    if(g.takeover.link.ticket)return
    if(this.pending&&t-this.pending.at>60000)this.reply(false)
    if(this.opening&&t-this.started>50000){this.fail('等待好友超时');return}
    const m=this.match
    if(!m&&this.nextIdentity&&(!this.lastIdentity||t-this.lastIdentity>440)){
       this.lastIdentity=t;this.identity(this.nextIdentity);this.nextIdentity=null
       if(this.dialog==='connected')this.refresh()
    }
    if(!m)this.fields?.tick(dt)
    if(m?.active)m.tick(dt)
    const relay=this.net.viaRelay&&!this.net.trial?.active
    const every=relay&&m?.play?.remotePosition?1200:g.panel?370:relay?74:56
    // The match referee owns all visible avatars in these rounds.
    if(!m?.ownsActors&&t-this.sent>every)this.sendPose()
    this.actor?.tick(Math.min(.15,dt),!!m?.ownsActors)
    this.passenger.watch()
    if(this.lastBadge&&t-this.lastBadge<95)return
    this.lastBadge=t
    const btn=document.getElementById('openFriends')
    btn.classList.add('active')
    this.badge.hidden=!!(g.inPhoto||g.noHud||g.flying||g.room?.match&&!m)
    this.badge.classList.toggle('duoGame',!!m)
    this.badge.classList.toggle('partnerWaiting',!!(m?.remotePause||m?.localFinal!=null))
    const text=m?m.status():this.passenger.status()||this.peerName+'　'+friendArrow(g,this.peer)+'　‹ 联机'
    if(this.badge.textContent!==text)this.badge.textContent=text
 }
}
