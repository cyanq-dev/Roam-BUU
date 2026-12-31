import {screenBox,pointerXY,surfacePoint} from './viewport.js'
import {clamp} from './math.js'
import {ico} from './icons.js'
import {QuickKeys} from './quick-keys.js'
import {playSequence} from './skill-ui.js'

const node=id=>document.getElementById(id)
const control=(code,icon,label,cls='')=>'<button class="pad-button '+cls+'" data-pad="'+code+'" aria-label="'+label+'">'+ico(icon,22)+'<span>'+label+'</span></button>'
const item=(code,icon,label)=>'<button data-do="hand:'+code+'">'+ico(icon,22)+label+'</button>'
const hasTable=r=>r?.cupping||r?.visualQuiz||r?.show
const trigger=q=>({E:'KeyE',F:'KeyF',P:'KeyP',Enter:'Enter'}[q?.key]||'KeyE')
const held=new Set(['Space','ControlLeft','ShiftLeft','KeyW','KeyS','KeyA','KeyD','KeyE'])

// One pointer moves, one looks around, and independent fingers hold action
// buttons. Captures live on the persistent layer, never on replaceable text.
export class TouchControls{
 constructor(ui){
   this.ui=ui;this.g=ui.G
   this.view=new Map();this.holds=new Map()
   this.x=this.forward=0;this.fast=false
   this.stick=null;this.state=''
   const dock=document.createElement('div')
   dock.id='touchControls'
   dock.innerHTML='<div id="stick" role="group" aria-label="移动摇杆"><div class="stickTrack"><b></b><i></i><em></em><strong></strong></div><div id="knob"></div><span id="stickHint"></span></div>'+
     '<div id="touchActions"></div><div id="touchPrompt"></div>'
   node('inGame').appendChild(dock)
   this.layer=dock;this.pad=node('stick');this.knob=node('knob')
   this.quick=new QuickKeys(ui,dock)
   // Pads and draggable keys handle pointer events. Some browsers target the subsequent
   // compatibility click at a newly opened menu under that same finger.
   let padPress=false
   document.addEventListener('pointerdown',e=>{
      if(e.isPrimary)padPress=!!e.target.closest?.('#touchControls [data-pad],.keyDraft [data-skill]')
   },true)
   document.addEventListener('click',e=>{
      if(!padPress||!e.detail||!e.isTrusted)return
      padPress=false
      e.preventDefault();e.stopImmediatePropagation()
   },true)
   dock.addEventListener('pointerdown',e=>this.down(e))
   dock.addEventListener('pointermove',e=>{
      if(this.stick===e.pointerId)this.slide(e)
   })
   for(const type of ['pointerup','pointercancel','lostpointercapture'])dock.addEventListener(type,e=>this.up(e.pointerId,type!=='pointerup'))
   dock.oncontextmenu=e=>e.preventDefault()
   // Lay the map and the tools out together. Text, safe-area insets and
   // conditional buttons can all change the room left for the place label.
   const toolbar=node('toolbar'),row=document.createElement('div')
   row.id='touchTop'
   toolbar.before(row)
   row.append(node('place'),toolbar)
   toolbar.insertAdjacentHTML('beforeend',
     '<button data-do="key:KeyV" id="touchView" aria-label="切换视角">'+ico('eye',20)+'</button>'+
     '<button data-do="more" id="touchMore" aria-label="更多操作">'+ico('more',21)+'</button>')
   addEventListener('resize',()=>this.reset())
   addEventListener('pagehide',()=>this.reset())
   // A transformed vertical pane on iOS can still try to scroll along the
   // physical y-axis. Handle drags in landscape coordinates in that case.
   this.panelScroll(ui.panel)
 }
 get driving(){return !!(this.g.player.ride||this.g.push||this.g.sport?.kind==='derby')}
 down(e){
   if(!this.g.active||e.button!==0)return
   const id=e.pointerId
   const b=e.target.closest('[data-pad]')
   if(!b&&!this.pad.contains(e.target))return
   if(!b&&this.stick!=null)return
   this.layer.setPointerCapture(id);e.preventDefault()
   this.g.audio.start()
   if(!b){this.stick=id;this.slide(e);return}
   const code=b.dataset.pad
   b.classList.add('pressed')
   if(code==='more'){this.more();return}
   if(code==='strongShot'){
      const q=this.g.context()
      if(q?.type==='kick')this.g.shoot(q.ball,true)
      b.classList.remove('pressed')
      return
   }
   this.holds.set(id,{b,code})
   if(b.dataset.skill){playSequence(this.g,b.dataset.skill);return}
   if(held.has(code))this.g.keys.add(code)
   this.g.key(code)
 }
 slide(e){
   const p=surfacePoint(e,this.pad)
   const radius=p.width*.325
   let x=(p.x-p.width/2)/radius,z=(p.height/2-p.y)/radius
   const length=Math.hypot(x,z)
   const amount=clamp((length-.105)/.895,0,1)
   x/=Math.max(length,1);z/=Math.max(length,1)
   this.knob.style.transform='translate('+Math.round(radius*x)+'px,'+Math.round(-radius*z)+'px)'
   const factor=amount/(Math.hypot(x,z)||1)
   this.x=x*factor;this.forward=z*factor
   this.fast=!this.driving&&(!this.g.sport||this.g.sport.freeMotion)&&length>.82
   if(this.driving){
     this.x=Math.sign(x)*clamp((Math.abs(x)-.12)/.7,0,1)
     this.forward=Math.abs(z)<.17?0:Math.sign(z)
   }
   this.pad.classList.toggle('sprinting',this.fast)
   this.pad.classList.add('held')
 }
 up(id,cancel){
   if(id===this.stick)this.resetStick()
   const p=this.holds.get(id)
   if(!p)return
   this.holds.delete(id);p.b.classList.remove('pressed')
   if(!Array.from(this.holds.values()).some(b=>b.code===p.code)){
      if(held.has(p.code))this.g.keys.delete(p.code)
      if(!cancel&&this.g.active&&!p.b.dataset.skill)this.g.keyUp(p.code)
      if(cancel&&p.code==='Space'&&this.g.hoops?.phase==='hold')this.g.hoops.ready()
      if(cancel&&p.code==='Space')this.g.sport?.cancelHold?.()
      if(cancel&&p.code==='Space'&&this.g.room?.match?.sim)this.g.room.match.sim.charge=null
   }
 }
 resetStick(){
   this.stick=null;this.x=this.forward=0;this.fast=false
   this.knob.style.transform=''
   this.pad.classList.remove('sprinting','held')
 }
 reset(){
   this.resetStick()
   for(const id of this.holds.keys())this.up(id,true)
   this.view.clear()
 }
 lookStart(e){
   const g=this.g
   if(hasTable(g.room)||g.hoops||g.room?.match)return
   if(g.sport?.kind==='badminton')return
   if(e.pointerType!=='mouse')e.preventDefault()
   e.currentTarget.setPointerCapture(e.pointerId)
   this.view.set(e.pointerId,pointerXY(e))
 }
 lookMove(e){
   const last=this.view.get(e.pointerId),g=this.g
   if(!last||!g.active)return
   const p=pointerXY(e)
   this.view.set(e.pointerId,p)
   const dx=p.x-last.x,dy=p.y-last.y
   if(this.view.size>1){
      const other=[...this.view.values()].find(t=>t!==p)
      const change=Math.hypot(last.x-other.x,last.y-other.y)-Math.hypot(p.x-other.x,p.y-other.y)
      if(!g.sport||g.sport.freeMotion)g.zoom(change*(g.inPhoto?6:4))
   }else if(g.sport?.drag)g.sport.drag(dx,dy)
   else{
      const speed=clamp(1120/screenBox.width,1.2,2.24)
      g.rotate(dx*speed,dy*speed)
   }
 }
 lookEnd(e){this.view.delete(e.pointerId)}
 update(q){
    const g=this.g,v=g.player.ride,r=g.room,s=g.sport
    const mode=g.duo?.passenger?.aboard?'passenger':r?.match?(r.match.sim?'robot':'robotPen'):hasTable(r)?'table':s?s.kind:g.hoops?'hoops':g.race?'race':g.push?'trolley':g.flying?'drone':v?v.type:'foot'
    const state=[mode,s?.seeker,!!v,!!r,g.life.low,!!g.life.seat,!!g.life.tray,!!r?.door.directory,g.skills.canKick,!!s,!!s?.sim?.battle,!!g.duo?.match].join('|')
    if(this.state!==state){
      this.state=state
      node('inGame').dataset.mode=mode
      this.layer.hidden=mode==='table'
      this.pad.hidden=!!g.hoops||mode==='table'||mode==='robotPen'||mode==='passenger'
      node('touchView').hidden=!!(g.hoops||s||g.flying||mode==='table')
      node('stickHint').textContent=s?.kind==='track'?'左右换道':this.driving?'方向':s?.kind==='shootout'?'瞄准':s?'移动':'外推奔跑'
      let list=''
      const add=(code,icon,label,css)=>{
         if(g.duo?.match&&code==='KeyR')return
         if(g.duo?.match&&code==='Escape'){icon='pause';label='暂停'}
         list+=control(code,icon,label,css)
      }
      if(mode==='passenger'){
        add('KeyF','door','下车','main')
      }else if(mode==='robot'){
        add('Space','soccer','射门','main')
        add('KeyE','arrow','传球','side')
        add('KeyQ','swap','换人','high')
        add('KeyF','next','直塞','top')
      }else if(mode==='robotPen'){
        add('Space','soccer','射门','main')
        add('KeyA','prev','向左','aimLeft')
        add('KeyD','next','向右','aimRight')
      }else if(g.hoops){
        add('Space','ball','蓄力','main')
        add('Escape','close','退出','high')
        add('KeyR','repeat','重试','side')
      }else if(s?.kind==='football'){
        add('Space','soccer','射门','main')
        add('KeyE','bolt','强射','side')
        add('KeyQ','locate','看球门','high')
        add('ShiftLeft','runner','跑','top')
      }else if(s?.kind==='shootout'){
        add('Space','soccer','蓄力','main')
        add('Escape','close','退出','high')
        add('KeyR','repeat','重试','side')
      }else if(s?.kind==='badminton'){
        add('Space','racket','挥拍','main')
        add('KeyE','feather','吊球','side')
        add('KeyQ','bolt','扣杀','high')
        add('Escape','close','退出','top')
      }else if(mode==='chase'){
        add('KeyQ','bolt','冲刺','main')
        add('KeyE','scooter',v?'收车':'放车','side')
        if(v){add('Space','brake','刹车','high');add('KeyW','gas','前进','top')}
        else add('ShiftLeft','runner','跑','high')
      }else if(mode==='hide'){
        add('KeyE',s.seeker?'eye':'parcel',s.seeker?'辨认':'伪装','main')
        add('Space',s.seeker?'locate':'tiles',s.seeker?'扫描':'诱饵','side')
        add('ShiftLeft','runner','跑','high')
      }else if(mode==='derby'){
        add('KeyE','bolt','护盾','main')
        add('Space','brake','刹车','side')
        add('ShiftLeft','repeat','漂移','high')
        add('KeyW','gas','油门','top')
      }else if(s?.kind==='flag'||s?.kind==='lights'){
        const hunt=s.kind==='lights'
        add(hunt?'Space':'KeyE',hunt?'bolt':'flag',hunt?'吸附':'夺旗','main')
        add(hunt?'KeyE':'Space',hunt?'locate':'repeat',hunt?'对准':'翻滚','side')
        add('ShiftLeft','runner','跑','high')
      }else if(s?.kind==='spar'){
        add('Digit1','hand','直拳','main')
        add('Digit2','runner','正踢','side')
        add('Digit3','repeat','回旋','top')
        add('KeyQ','hand','格挡','high')
        add('Space','arrow','闪避','rideExit')
      }else if(s?.kind==='air'){
        add('Space','up','上升','main')
        add('KeyE','down','下降','side')
        add('ShiftLeft','bolt','提速','high')
        add('KeyW','arrow','前进','top')
      }else if(s?.kind==='track'){
        add('ShiftLeft','bolt',v?'提速':'冲刺','main')
        add('KeyW',v?'gas':'runner','前进','side')
        if(s.sim.battle){
           add('KeyQ','prev','左踹','top')
           add('KeyE','next','右踹','high')
           add('Escape','close','退出','rideExit')
        }else{
           add('KeyR','repeat','重试','high')
           add('Escape','close','退出','top')
        }
      }else if(g.race||g.push){
        add(g.push?'ShiftLeft':'Space',g.push?'bolt':v?'brake':'jump',g.push?'加速':v?'刹车':'跳跃','main')
        add('KeyR','repeat','重试','high')
        add('Escape','close','退出','side')
      }else if(g.flying){
        add('Space','up','上升','main');add('ControlLeft','down','下降','side')
        add('KeyC','person','返回','high');add('KeyI','locate','认楼','top')
      }else if(v){
        add('Space','brake','刹车','main')
        add('KeyF','door','下车','high')
        if(g.skills.canKick){
          add('KeyQ','prev','左踹','side');add('KeyE','next','右踹','top')
        }else {
          add('KeyW','gas','加速','side')
          if(v.type==='car')add('ShiftLeft','repeat','漂移','top')
        }
      }else{
        add(g.life.low?'KeyZ':'Space',g.life.low?'person':'jump',g.life.low||g.life.seat?'起身':'跳跃','main')
        add('KeyQ','gesture','动作','side')
        if(r)add('Backspace','door','离开','high')
        else add('KeyK','bolt','招式','high')
        if(g.life.tray)add('KeyY','cup','品尝','top')
        else if(r?.door.directory)add('KeyF','book','导览','top')
        else add('KeyP','camera','相机','top')
      }
      node('touchActions').innerHTML=list
      this.quick.setMode(mode==='foot'&&!g.life.seat&&!g.life.tray&&!g.life.low)
    }
    this.quick.update()
    const show=q&&q.type!=='off'&&q.type!=='camera'&&!g.skills.current&&!s
    const prm=show?q.type==='kick'?'射门':q.text:''
    const prompt=node('touchPrompt'),code=trigger(q)
    const hint=prm+code+(q?.rideAlong?.text||'')
    if(this.prompt!==hint){
       this.prompt=hint
       prompt.hidden=!show
       if(show){
          const icon=({plant:'sprout',sports:'flag',race:'timer',track:'timer',racket:'racket',football:'soccer',kick:'soccer',vehicle:'car',takeover:'car',talk:'talk',enter:'door',basket:'ball'})[q.type]||'hand'
          prompt.innerHTML=control(code,icon,prm,'primary-pad')+(q.type==='kick'?control('strongShot','bolt','强射'):q.rideAlong?control('KeyE','friends',q.rideAlong.text,'primary-pad'):'')
       }
    }
 }
 more(){
   const g=this.g
   this.ui.pause('more')
   const menu=[['KeyM','map','地图'],['KeyJ','missions','活动'],['KeyB','album','相册'],['F1','trophy','荣誉'],['KeyT','sun','时段'],['KeyL','sound','音效'],['KeyR','repeat',g.race||g.hoops||g.sport||g.push?'重试':'回到起点']]
   if(!g.hoops&&!g.sport&&!g.race&&!g.push){
     menu.push(['KeyP','camera','相机'])
     if(!g.room){
       const action=g.player.ride&&!g.flying?['KeyI','wrench','车辆维修']:['KeyI','locate','认楼']
       menu.push(['KeyC','drone',g.flying?'回到地面':'航拍'],action)
     }
     if(!g.flying&&!g.player.ride){
       if(!g.room)menu.push(['KeyG','scooter','叫电动车'],['KeyN','bicycle','叫自行车'],['findCar','car','找汽车'])
       menu.push(['KeyK','bolt','招式'],['KeyZ','person',g.life.low?'起身':'蹲下'],['KeyX','camera','自拍'])
       if(g.life.seat?.target?.lamp)menu.push(['KeyI','sun','阅读灯'])
     }
   }else menu.push(['quitMatch','close','退出活动'])
   this.ui.panel.innerHTML='<section class="handMenu"><div><b>快捷操作</b><button data-do="close" aria-label="关闭">'+ico('close')+'</button></div><nav>'+menu.map(t=>item(...t)).join('')+'</nav></section>'
 }
 choose(code){
   this.ui.close()
   if(code==='findCar'){this.ui.open('map');this.ui.map.findCar()}
   else if(code==='quitMatch')this.g.cancelActivity(true)
   else this.g.key(code)
 }
 panelScroll(panel){
   let drag=null,suppress=0
   panel.addEventListener('pointerdown',e=>{
      if(!screenBox.turned||e.pointerType!=='touch'||e.target.closest('canvas,input,textarea'))return
      const boxes=[]
      for(let el=e.target;el&&el!==panel.parentNode;el=el.parentElement){
         if(el.clientHeight+1<el.scrollHeight&&/auto|scroll/.test(getComputedStyle(el).overflowY))boxes.push(el)
      }
      if(!boxes.length)return
      drag={id:e.pointerId,y:pointerXY(e).y,boxes}
   },true)
   panel.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return
      const y=pointerXY(e).y,d=drag.y-y
      if(!drag.dragging&&Math.abs(d)<5)return
      if(!drag.dragging)panel.setPointerCapture(e.pointerId)
      drag.y=y;drag.dragging=true
      for(const el of drag.boxes){
         const old=el.scrollTop
         el.scrollTop+=d
         if(el.scrollTop!==old)break
      }
   },true)
   const end=e=>{
      if(e.pointerId!==drag?.id)return
      if(drag.dragging)suppress=performance.now()+130
      drag=null
   }
   panel.addEventListener('pointerup',end,true);panel.addEventListener('pointercancel',end,true)
   panel.addEventListener('click',e=>{
      if(performance.now()<suppress&&e.detail){e.preventDefault();e.stopPropagation()}
   },true)
 }
}
