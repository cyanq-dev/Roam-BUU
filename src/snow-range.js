import {ico as icon} from './icons.js'
import {clamp,dist,wrap,local} from './math.js'
import {SnowArt} from './snow-art.js'
import {snowKey,snowDuration,snowThrows,snowCourt,SnowVolley,eyeHeight,boardHeight,lanes,snowBoards} from './snow-volley.js'

const button=(action,label,body=label,cls='')=>`<button data-do="snow:${action}" aria-label="${label}" class="${cls}" type="button">${body}</button>`
const close=()=>button('exit','返回漫游',icon('close',21),'flurryClose')
const text=(el,s)=>{if(el.textContent!==s)el.textContent=s}
const blank=()=>document.createElement('div')
export function snowEntry(ui){
 const g=ui.G
 if(g.duo?.connected||g.duo?.opening||g.duo?.match){
    g.note('雪球投靶是单人项目','结束联机后可在校园活动中参加','snow')
    return
 }
 if(g.sport||g.race||g.hoops||g.job||g.push||g.room||g.player.ride||g.flying||g.takeover.locked||g.inPhoto){
    g.note('请在室外步行时参加','先结束活动或下车，再打开雪球投靶','snow')
    return
 }
 const field=snowCourt(g.plan,g.space)
 if(!field){g.note('球场暂时被占用','挪开球场内的载具后再试','snow');return}
 if(g.panel)ui.close()
 g.life.cancel()
 g.noHud=false
 const range=g.snowRange=new SnowRange(g,field)
 range.open()
}

class SnowRange{
 constructor(g,field){
    this.g=g;this.ui=g.ui;this.field=field
    this.round=0;this.demo=new SnowVolley()
    this.stage='intro';this.keyName=snowKey(g.plan.id)
    this.art=new SnowArt(g,field)
    this.root=blank();this.root.id='snowHUD';this.root.hidden=true
    this.ui.hud.append(this.root)
    this.root.innerHTML=`<div class="snowBoard">
       <span>${icon('snow',21)} <b id="iceName"></b></span>
       <div class="snowPoints"><b id="icePoints">0</b> 分</div>
       <strong id="iceMult"></strong>
    </div>
    <div class="snowTime">${icon('timer',20)}<b id="iceClock"></b><i></i></div>
    ${button('pause','暂停', '<i></i><i></i>','snowPause')}
    <div class="snowAim"><i></i><i></i><i></i><i></i><b></b></div>
    <div id="iceEvent"></div>
    <div class="snowSupply"><span id="iceStock"></span><div>${'<i></i>'.repeat(snowThrows)}</div></div>
    <div class="snowInstructions">${this.ui.touch?'滑动瞄准 · 轻触投掷':'鼠标或方向键瞄准 · 左键或空格投掷'}<em>金环双倍 · 换靶连击</em></div>
    ${button('throw','投掷雪球',icon('snow',31)+'<span>投掷</span>','snowThrow')}`
    this.el=Object.fromEntries(['Name','Points','Mult','Clock','Event','Stock'].map(k=>[k,this.root.querySelector('#ice'+k)]))
    this.fireButton=this.root.querySelector('.snowThrow')
    // Fire on touch-down, so a held aiming finger does not suppress a tap.
    let last=-Infinity
    this.fireButton.addEventListener('pointerdown',e=>{
       if(e.pointerType!=='touch'){last=-Infinity;return}
       e.preventDefault();last=performance.now();this.snap()
    })
    this.fireButton.addEventListener('click',e=>{
       if(e.detail&&performance.now()-last<800){e.preventDefault();e.stopPropagation()}
    })
 }
 get best(){return this.g.catalog.records[this.keyName]||0}
 get pitch(){return Math.atan2(eyeHeight-boardHeight,lanes[1].d)}
 frame(intro=false){
    const aspect=this.g.stage.camera.aspect
    const width=intro?.87:.684
    const fov=clamp(2*Math.atan(width/aspect)*180/Math.PI,intro?38:39,76)
    // For the title only, frame the characters to the right of the rules.
    // A lateral offset avoids a perspective stretch on the outside skier.
    const p=intro?local(this.field,-4.52,5.93):this.field
    const yaw=-this.field.angle-(intro?.048:0)
    return {pos:{x:p.x,z:p.z,y:eyeHeight},yaw,pitch:intro?.041:this.pitch,fov}
 }
 open(){
    const g=this.g
    g.climate.sample(true)
    this.art.paint(this.demo)
    g.photo(false,this.frame(true))
    this.clearCourt()
    this.panel('intro')
 }
 clearCourt(){
    for(const a of this.g.world.people.list)if(dist(a,this.field)<14)a.a.root.visible=a.shadow.visible=false
 }
 panel(mode){
    const g=this.g,play=this.play
    this.stage=mode
    this.ui.pause('snow')
    this.root.hidden=true
    const result=mode==='result',pause=mode==='pause'
    const eyebrow=g.plan.name+'校区　/　'+(result?'本轮成绩':pause?'已暂停':'冬季挑战')
    const h=result?play.score+' <small>分</small>':'雪球投靶'
    const hint=this.ui.touch?'在空白处滑动瞄准，按右下角投掷。':'移动鼠标或用方向键瞄准，按左键或空格投掷。'
    const details=result?`<p class="snowStats"><span>命中<b>${play.hits}/${play.shots}</b></span><span>靶心<b>${play.perfect}</b></span><span>金靶<b>${play.goldHits}</b></span><span>连中<b>${play.bestRun}</b></span></p>`:
      `<p class="snowRules"><b>${pause?'剩余 '+Math.ceil(play.left)+' 秒 · '+(snowThrows-play.shots)+' 颗雪球':snowDuration+' 秒 · '+snowThrows+' 颗雪球 · 三段难度'}</b>
      <span>${hint}</span><span>靶心 50 分，金环双倍。换靶连击最高 3 倍，每 5 球提速一次。</span></p>`
    const action=pause?'继续挑战':result?'再来一局':'开始投靶'
    this.ui.panel.innerHTML=`<section class="snowSheet">
       <div class="snowKicker">${icon('snow',22)} ${eyebrow}</div>
       <h1>${h}</h1>${details}
       <div class="snowActions">${button(pause?'resume':'start',action,action+icon('next',18),'flurryPrimary')}${button('exit','返回漫游')}</div>
       <div class="snowBest">${this.best?(result&&this.newBest?'刷新纪录　':'本校最佳　')+this.best+' 分':'仅本局飘雪 · 结束后回到原地'}</div>
    </section>${close()}`
    g.panelDirty=true
 }
 start(){
    this.play=new SnowVolley(this.round++)
    this.newBest=false
    this.g.availableFrame=this.frame()
    this.g.framePhoto(true)
    this.clearCourt()
    this.resume()
 }
 resume(){
    this.stage='play';this.root.hidden=false
    this.ui.notes.replaceChildren()
    this.art.paint(this.play)
    this.ui.close()
    this.paint()
 }
 control(action){
    if(action==='exit'){
       this.g.stopPhoto()
       if(this.g.panel==='snow')this.ui.close()
       return
    }
    if(action==='pause'&&this.stage==='play'){this.panel('pause');return}
    if(action==='resume'&&this.stage==='pause'){this.resume();return}
    if(action==='start'&&['intro','result'].includes(this.stage)){this.start();return}
    if(action==='throw')this.snap()
 }
 key(code){
    if(code==='Escape')this.control(this.stage==='play'?'pause':'exit')
    else if(code==='Space'||code==='Enter')this.control(this.stage==='play'?'throw':this.stage==='pause'?'resume':'start')
 }
 constrain(){
    const g=this.g,c=g.cam
    c.yaw=wrap(clamp(wrap(c.yaw+this.field.angle),-.73,.73)-this.field.angle)
    c.pitch=clamp(c.pitch,-.26,.39)
    if(this.aspect!==g.stage.camera.aspect){this.aspect=g.stage.camera.aspect;g.photoFov=this.frame().fov}
 }
 snap(){
    if(this.stage!=='play'||!this.g.active)return
    const c=this.g.cam
    if(this.play.fire(wrap(c.yaw+this.field.angle),c.pitch)){
       this.g.audio.noise(720,.133,.17)
       this.paint()
    }
 }
 update(dt){
    if(this.stage!=='play')return
    const play=this.play,g=this.g
    const hit=play.step(dt)
    if(hit){
       if(hit.gained)g.audio.tone(hit.bull?990:610,hit.gold?1500:990,.142,.108)
       g.audio.noise(hit.gained?413:236,.133,.19)
    }
    this.art.paint(play)
    if(play.over){
       this.newBest=play.score>this.best
       if(this.newBest){g.catalog.records[this.keyName]=play.score;g.book.save();g.audio.success()}
       this.panel('result')
    }
 }
 paint(){
    if(this.stage!=='play')return
    const s=this.play,e=this.el,left=snowThrows-s.shots
    const hit=s.notice,age=hit?s.clock-hit.when:Infinity
    text(e.Name,snowBoards[s.stage]+'靶')
    text(e.Points,String(s.score))
    text(e.Mult,'×'+s.mult)
    text(e.Clock,String(Math.ceil(s.left)).padStart(2,'0'))
    e.Clock.parentElement.classList.toggle('urgent',s.left<=8)
    e.Clock.nextElementSibling.style.transform='scaleX('+(s.left/snowDuration)+')'
    this.fireButton.disabled=!s.ready
    this.root.classList.toggle('iceFlight',!s.ready)
    this.root.classList.toggle('iceHit',!!hit?.gained&&age<.29)
    text(e.Stock,'雪球 '+left+' / '+snowThrows)
    const strip=e.Stock.nextElementSibling
    if(strip.dataset.n!==String(left)){
       strip.dataset.n=left
       for(let i=0;i<snowThrows;i++)strip.children[i].classList.toggle('spent',i>=left)
    }
    const msg=age<=.63?hit.gained?(hit.gold?'金靶 ':'')+(hit.bull?'正中靶心 ':'')+'+'+hit.gained:'擦肩而过':
       s.stage>0&&s.clock-s.change<1.32?snowBoards[s.stage]+'靶！':''
    e.Event.hidden=!msg
    text(e.Event,msg)
 }
 dispose(){
    this.root.remove()
    this.art.dispose()
    this.g.snowRange=null
    this.g.climate.sample(true)
 }
}
