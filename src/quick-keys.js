import {screenBox,surfacePoint} from './viewport.js'
import {moves} from './skills.js'
import {sign,comboName,names} from './skill-ui.js'
import {ico} from './icons.js'
import {combos,maxKeys,defaultKeys,readKeys,keySpace,keyPositions,snapKey} from './quick-layout.js'

const entries=[...moves.map(m=>String(m.key)),...combos]
const title=k=>k.length===1?moves[k-1].name:comboName(k)
const icon=k=>k.length===1?sign(moves[k-1]):ico('bolt',22)
const option=(id,label,symbol='',cls='')=>'<button class="'+cls+'" data-do="quick:'+id+'">'+(symbol?ico(symbol,17):'')+label+'</button>'
const pos=(el,p)=>{
 el.hidden=!p
 if(p){el.style.left=p.x+'px';el.style.top=p.y+'px'}
}
const spaceFor=el=>keySpace(el.clientWidth,el.clientHeight,screenBox.width,screenBox.height)

function buttons(keys,edit){
 return keys.map(({key},i)=>{
   const cmd=edit?'data-do="quick:slot'+i+'"':'data-pad="skill'+key+'"'
   return '<button class="quickSkill'+(key.length>1?' chainKey':'')+'" data-skill="'+key+'" '+cmd+
     ' aria-label="'+(edit?'编辑':'')+title(key)+'">'+icon(key)+'<span>'+title(key)+'</span></button>'
 }).join('')
}
function place(el,space,keys){
 const positions=keyPositions(space,keys)
 el.style.setProperty('--key-size',space.r*2+'px')
 Array.from(el.children).forEach((e,i)=>pos(e,positions[i]))
 return positions
}
const ghosts=[['jump','跳跃'],['gesture','动作'],['bolt','招式'],['camera','相机']]
function guide(space){
 const circle=(p,r,content,cls='')=>'<div class="fixedControl '+cls+'" style="left:'+p.x+'px;top:'+p.y+'px;width:'+2*r+'px;height:'+2*r+'px">'+content+'</div>'
 return circle(space.stick,space.pad/2,'<i></i>','fixedStick')+
    space.fixed.map((p,i)=>circle(p,p.r,ico(ghosts[i][0],18)+ghosts[i][1])).join('')
}

export class QuickKeys{
 constructor(ui,dock){
    this.ui=ui;this.g=ui.G
    dock.insertAdjacentHTML('beforeend','<div id="quickSkills" class="keyArea" hidden></div><output id="touchHit" hidden></output>')
    this.area=dock.querySelector('#quickSkills')
    this.hit=dock.querySelector('#touchHit')
    this.actions=dock.querySelector('#touchActions')
    this.dirty=true
    this.observer=new ResizeObserver(()=>this.resize())
    this.observer.observe(this.area)
    addEventListener('resize',()=>{
       this.dirty=true
       if(this.g.panel==='quickEditor')this.reposition()
    })
 }
 setMode(visible){
    this.area.hidden=!visible
    this.hit.hidden=true
    for(const b of this.area.children)b.classList.remove('doing','pending','pressed')
    this.dirty=true;this.lastFeedback=''
    this.left=this.actions.querySelector('[data-pad="KeyQ"]')
    this.right=this.actions.querySelector('[data-pad="KeyE"]')
 }
 resize(){
    if(this.area.hidden||!this.area.clientWidth||!this.area.clientHeight)return
    const keys=this.g.settings.touchSkills
    if(this.shown!==keys){
       this.shown=keys
       this.area.innerHTML=buttons(keys,false)
       this.lastFeedback=''
    }
    place(this.area,spaceFor(this.area),keys)
    this.dirty=false
 }
 update(){
    const g=this.g,u=g.skills
    if(!this.area.hidden&&this.dirty)this.resize()
    // Only the buttons and a small, transparent hit counter react to a move.
    // There is deliberately no HTML panel in front of the character.
    const current=u.current?.m.key||0,ride=u.rideKick?.side||0
    const hit=(u.canKick||!this.area.hidden)&&g.t-u.lastHit<.86&&u.feedback?u.streak:0
    if(!current&&!ride&&!hit&&!this.lastFeedback)return
    const id=current||ride||hit?[current,ride,u.nextKick,u.queue.join(''),hit].join('|'):''
    if(this.lastFeedback===id)return
    this.lastFeedback=id
    for(const b of this.area.children){
       const code=b.dataset.skill
       b.classList.toggle('doing',code===String(current)||code.length>1&&code===current+u.queue.join(''))
       b.classList.toggle('pending',u.queue.includes(Number(code)))
    }
    for(const [el,side] of [[this.left,-1],[this.right,1]])if(el){
       el.classList.toggle('doing',ride===side)
       el.classList.toggle('pending',u.nextKick===side)
    }
    this.hit.hidden=!hit
    if(hit)this.hit.textContent=hit>1?hit+' 连击':'命中'
 }
 handle(id){
    const ui=this.ui,g=this.g
    if(id==='edit'){
       this.source=g.panel
       this.draft=readKeys(g.settings.touchSkills)
       ui.pause('quickEditor')
       this.editor()
       return
    }
    if(g.panel!=='quickEditor')return
    if(id==='back'){
       if(this.picker!=null)this.editor()
       else if(this.source==='settings')ui.open('settings')
       else ui.skills()
       return
    }
    if(id==='add'&&this.draft.length<maxKeys)return this.pick(this.draft.length)
    if(id.startsWith('slot')){
       const i=Number(id.slice(4))
       if(this.draft[i])this.pick(i)
       return
    }
    if(id==='save'){
       g.settings.touchSkills=readKeys(this.draft)
       this.dirty=true
       const saved=g.book.save()
       ui.close()
       if(!saved)g.note('按键已应用','本机存储不可用，本次游戏内有效','info')
       return
    }
    if(id==='default')this.draft=defaultKeys()
    else if(this.picker!=null){
       const i=this.picker
       if(id==='remove')this.draft.splice(i,1)
       else if(id.startsWith('set')){
          const key=id.slice(3)
          if(!entries.includes(key)||this.draft.some(k=>k.key===key))return
          this.draft[i]={...this.draft[i],key}
       }
    }
    this.editor()
 }
 editor(){
    this.picker=null
    this.drag=null
    const panel=this.ui.panel,n=this.draft.length
    panel.innerHTML='<section class="keyArea keyEditor" aria-label="自定义招式按键">'+
      '<div class="keyTools"><h1>招式按键 <small>'+n+' / '+maxKeys+'</small></h1>'+
      (n<maxKeys?option('add','添加','plus','keyAdd'):'')+option('default','恢复默认','repeat')+
      option('back','取消')+option('save','保存','check','keySave')+'</div>'+
      '<div class="keyGuide" aria-hidden="true"></div><div class="keyDraft">'+buttons(this.draft,true)+'</div>'+
      '<p class="keyHelp">'+(n?'拖动调整位置　·　点按更换或移除':'点「添加」选择常用招式')+'</p></section>'
    this.reposition()
    for(const [i,b] of panel.querySelectorAll('.keyDraft button').entries()){
       let moved=false
       b.onpointerdown=e=>{
          if(e.button!==0||this.drag||!e.isPrimary)return
          e.preventDefault()
          b.setPointerCapture(e.pointerId)
          moved=false
          const p=surfacePoint(e,this.canvas)
          this.drag={id:e.pointerId,i,p,origin:this.positions[i]}
       }
       b.onpointermove=e=>{
          const d=this.drag
          if(!d||d.id!==e.pointerId||!d.origin)return
          const p=surfacePoint(e,this.canvas),dx=p.x-d.p.x,dy=p.y-d.p.y
          if(!moved&&Math.hypot(dx,dy)<5)return
          moved=true
          b.classList.add('moving')
          const others=this.positions.filter((p,i)=>p&&i!==d.i)
          d.next=snapKey(this.space,d.origin.x+dx,d.origin.y+dy,others)
          pos(b,d.next||d.origin)
       }
       const finish=e=>{
          const d=this.drag
          if(!d||d.id!==e.pointerId)return
          this.drag=null
          b.classList.remove('moving')
          if(!moved&&e.type==='pointerup'){
             this.pick(d.i)
          }else if(moved&&d.next&&e.type==='pointerup'){
             const k=this.draft[d.i]
             k.x=d.next.x/this.space.w;k.y=d.next.y/this.space.h
             this.positions[d.i]=d.next
          }else pos(b,d.origin)
       }
       b.onpointerup=b.onpointercancel=b.onlostpointercapture=finish
       b.oncontextmenu=e=>e.preventDefault()
    }
 }
 reposition(){
    if(this.picker!=null)return
    this.canvas=this.ui.panel.querySelector('.keyDraft')
    if(!this.canvas)return
    this.drag=null
    this.space=spaceFor(this.canvas)
    for(const b of this.canvas.children)b.classList.remove('moving')
    this.positions=place(this.canvas,this.space,this.draft)
    this.ui.panel.querySelector('.keyGuide').innerHTML=guide(this.space)
 }
 pick(index){
    this.picker=index
    const field=this.draft[index]
    const list=entries.map(k=>{
       const active=field?.key===k,used=this.draft.some(p=>p.key===k)
       const hint=k.length>1?names(k):k==='9'?'配合摇杆闪避':moves[k-1].tip
       return '<button class="keyChoice'+(active?' selected':'')+'" data-do="quick:set'+k+'"'+(used?' disabled':'')+'>'+
         icon(k)+'<span><b>'+title(k)+'</b><small>'+hint+'</small></span>'+(used?ico('check',16):'')+'</button>'
    }).join('')
    this.ui.panel.innerHTML='<section class="keyPicker"><div class="keyTools"><h1>'+(field?'更换「'+title(field.key)+'」':'添加招式')+'</h1>'+
       (field?option('remove','移除','minus','keyRemove'):'')+option('back','返回','prev')+
       '</div><div class="keyOptions">'+list+'</div></section>'
 }
}
