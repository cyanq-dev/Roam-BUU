import {CAMPUSES} from './places.js'
import {ico as I,keycap as K} from './icons.js'
import {clamp,pad,wrap} from './math.js'
import {composition,findShots,checkFrame,groveTime,groveKey} from './grove-plan.js'

const $=id=>document.getElementById(id)
const btn=(action,label,body,cls='')=>`<button type="button" data-do="grove:${action}" class="${cls}" aria-label="${label}" title="${label}">${body}</button>`
const exit=()=>btn('exit','返回漫游',I('close',20),'groveExit')
const best=g=>g.catalog.records[groveKey(g.plan.id)]||0
const text=(el,s)=>{if(el.textContent!==s)el.textContent=s}
const meter=g=>CAMPUSES.filter(a=>g.catalog.records[groveKey(a.id)]>0).length
const primary=(k,v)=>btn(k,v,v+I('next',17),'grovePrimary')

export function groveEntry(ui){
 const g=ui.G
 if(g.duo?.connected||g.duo?.opening||g.duo?.match){
    g.note('树影寻拍是单人项目','结束联机后可在校园活动中参加','focus')
    return
 }
 if(g.sport||g.race||g.hoops||g.job||g.push||g.room||g.player.ride||g.flying||g.takeover.locked){
    g.note('请在室外步行时参加','先结束活动，再打开树影寻拍','focus')
    return
 }
 const shots=findShots(g.world)
 if(shots.length<3){
    g.note('暂时没有足够的取景点','请补栽倒下的树，或等车辆驶离机位','sprout')
    return
 }
 if(g.inPhoto)g.stopPhoto()
 if(g.panel)ui.close()
 g.life.cancel()
 g.noHud=false
 const hunt=g.grove=new Grove(g,shots)
 hunt.open()
}

class Grove{
 constructor(g,shots){
    this.g=g
    this.ui=g.ui
    this.places=shots
    this.frames=[]
    this.stage='intro'
    this.round=0
    this.root=document.createElement('div')
    this.root.id='groveHUD'
    this.root.hidden=true
    // A browser may drop compatibility clicks during several short taps
    // after a pan. Apply each touch once and keep native keyboard clicks.
    let lastTouch=-Infinity
    const lens=e=>e.target.closest?.('.groveLens button[data-do]')
    this.root.addEventListener('pointerdown',e=>{
       const b=lens(e)
       if(!b||this.stage!=='aim')return
       if(e.pointerType!=='touch'){lastTouch=-Infinity;return}
       e.preventDefault()
       lastTouch=performance.now()
       const action=b.dataset.do.slice(6)
       this.control(action)
       if(action!=='snap')this.g.audio.click()
       this.paint()
    })
    this.root.addEventListener('click',e=>{
       if(lens(e)&&e.detail&&performance.now()-lastTouch<800){
          e.preventDefault();e.stopPropagation()
       }
    })
    this.ui.hud.append(this.root)
 }
 get i(){return this.frames.length}
 get shot(){return this.series[this.i]}
 get aspect(){return this.g.stage.camera.aspect}
 open(){
    const g=this.g,t=this.places[0],ideal=composition(t,1,this.aspect)
    // The lens stays on the same campus. No teleport, loading screen, or
    // changes to the avatar's saved position and heading.
    g.photo(false,{...ideal,pos:t.pos,yaw:2*t.bearing-ideal.yaw,fov:Math.min(76,t.fov+9)})
    this.ui.pause('grove')
    this.ui.panel.innerHTML=`<section class="groveStart">
       <article>
         <div class="groveKicker">${I('focus',23)} 校园摄影 <em> / </em> ${g.plan.name}</div>
         <h1>树影寻拍</h1><strong>${groveTime} 秒，拍下三处校园树影</strong>
         <ol>
           <li><b>1</b>${this.ui.touch?'滑动取景':'移动鼠标或按方向键'}，把叶片移进方框</li>
           <li><b>2</b>${this.ui.touch?'双指缩放或点 ＋ / －':'滚轮变焦或按 Q / E'}，让刻度对准绿区</li>
           <li><b>3</b>取景框变绿，${this.ui.touch?'点快门':'按空格或点左键'}拍照</li>
         </ol>
         <div class="groveStartRow">${primary('start','开始寻拍')}<span>${best(g)?'本校最佳 '+best(g)+' 分':'完成后制作明信片'}</span></div>
       </article>
       <aside><span>${I('pin',17)} ${t.name}</span><b>${meter(g)} / 8 校区</b></aside>${exit()}
    </section>`
    g.panelDirty=true
 }
 start(){
    this.saved=null;this.saving=false
    this.stage='aim';this.frames=[];this.score=0
    this.left=groveTime
    this.series=this.places.slice(0,3)
    // Offer a second set of compositions on an immediate replay.
    if(this.round++%2&&this.places.length>=6)this.series=this.places.slice(3,6)
    this.root.hidden=false
    this.root.innerHTML=`<div class="groveHead"><span>${I('focus',22)}<b>树影寻拍</b> <i>/</i> ${this.g.plan.name}</span><em id="groveName"></em></div>
      <div class="groveTime">${I('timer',19)} <span id="groveClock"></span></div>${exit()}
      <div id="groveBox"><i></i><i></i><i></i><i></i><b></b></div>
      <div id="groveLeaf">${I('sprout',20)}<i></i></div>
      <div id="groveFilm"><div>01</div><div>02</div><div>03</div></div>
      <div class="groveHint"><span id="groveTip"></span><small id="groveHelp"></small></div>
      <div class="groveLens">
        <div>${btn('wide','缩小','−')}<small><b id="groveFov"></b><i><em></em><u></u></i></small>${btn('zoom','放大','＋')}</div>
        ${btn('snap','快门',I('camera',28),'groveShutter')}
      </div>`
    this.nodes=Object.fromEntries(['Name','Clock','Box','Leaf','Film','Tip','Help','Fov'].map(k=>[k,$('grove'+k)]))
    this.frame()
    this.ui.close()
    this.paint()
 }
 frame(){
    const shot=this.shot,g=this.g,index=this.i
    const target=composition(shot,index,this.aspect)
    const alt=this.round%2===1?1:-1
    const opening={pos:shot.pos,yaw:wrap(target.yaw+alt*[.258,-.28,.345][index]),
       pitch:target.pitch+[.10,-.136,.163][index],fov:target.fov+[0,14,-11][index]}
    this.shake=0
    this.steady=0
    this.stage='aim'
    g.availableFrame=opening
    g.framePhoto(true)
    text(this.nodes.Name,shot.name)
    this.nodes.Film.dataset.frame=index
    this.root.style.setProperty('--wanted',((87-target.fov)/63*100)+'%')
 }
 aim(){
    const g=this.g
    return checkFrame(this.shot,this.i,this.aspect,g.cam.yaw,g.cam.pitch,g.photoFov)
 }
 update(elapsed){
    if(this.stage==='change'){
       this.settle-=elapsed
       if(this.settle<=0){
          if(this.i===3){this.finish(true);return}
          this.frame()
       }
       return
    }
    if(this.stage!=='aim')return
    this.left=Math.max(0,this.left-elapsed)
    if(!this.left){this.finish(false);return}
    this.shake=Math.max(0,this.shake-elapsed)
    this.steady=this.aim().ready?Math.min(.24,this.steady+Math.min(.1,elapsed)):0
 }
 paint(){
    if(this.stage!=='aim')return
    const ui=this.nodes,m=this.aim(),fov=this.g.photoFov,ok=this.steady>=.24&&m.ready
    const showClock=Math.ceil(this.left)
    text(ui.Clock,Math.floor(showClock/60)+':'+pad(showClock%60))
    this.root.classList.toggle('urgent',this.left<=10)
    this.root.classList.toggle('focused',ok)
    const x=clamp(m.px,.075,.925),y=clamp(m.py,.216,.76)
    const far=x!==m.px||y!==m.py
    ui.Leaf.style.left=(100*x)+'%';ui.Leaf.style.top=(100*y)+'%'
    ui.Leaf.classList.toggle('off',far)
    if(far)ui.Leaf.style.setProperty('--bearing',Math.atan2(m.py-y,(m.px-x)*this.aspect)+'rad')
    ui.Box.style.left=(m.ideal.x*100)+'%'
    this.root.style.setProperty('--scale',((87-fov)/63*100)+'%')
    text(ui.Fov,Math.round(fov)+'°')
    const side=Math.abs(m.px-m.ideal.x)*this.aspect>Math.abs(m.py-.5)?(m.px<m.ideal.x?'向左':'向右'):(m.py<.5?'向上':'向下')
    text(ui.Tip,ok?'已对焦 · 按下快门':!m.aim?side+'转动镜头':!m.zoom?(m.diff>0?'放大画面 ＋':'缩小画面 −'):'稳住镜头')
    const help=this.ui.touch?'点相机拍摄':'空格拍摄　Alt 光标'
    text(ui.Help,this.shake>0&&!ok?'还没对焦，再试一次':!m.aim?'把黄色叶片移进白框':!m.zoom?
       (this.ui.touch?'双指缩放 · 刻度对准绿区':'滚轮或 Q / E · 刻度对准绿区'):help)
 }
 snap(){
    if(this.stage!=='aim')return
    const m=this.aim(),g=this.g
    if(!m.ready||this.steady<.24){this.shake=.8;return}
    const frame=document.createElement('canvas')
    frame.width=640;frame.height=668
    const ctx=frame.getContext('2d'),source=g.stage.renderer.domElement
    g.updateCamera(0);g.draw(0)
    const height=Math.min(source.height,source.width*668/640)
    const width=height*640/668
    const cx=clamp(m.ideal.x*source.width-width*.5,0,source.width-width)
    ctx.drawImage(source,cx,(source.height-height)/2,width,height,0,0,640,668)
    this.nodes.Film.children[this.i].replaceChildren(frame)
    this.frames.push({frame,points:m.points,name:this.shot.name})
    this.score+=m.points
    this.stage='change';this.settle=.64
    text(this.nodes.Tip,'好构图　+'+m.points)
    text(this.nodes.Help,this.i===3?'正在冲印明信片':'已拍摄 '+this.i+' / 3')
    g.audio.shutter()
    this.ui.flash()
 }
 finish(done){
    if(this.stage==='result')return
    this.stage='result'
    this.root.replaceChildren();this.nodes=null
    const g=this.g,bonus=Math.floor(this.left),points=this.score+bonus,old=best(g)
    if(done){
       g.catalog.records[groveKey(g.plan.id)]=Math.max(old,points)
       g.honors?.add('grove')
       g.book.save()
       g.audio.success()
    }
    this.ui.pause('grove')
    this.ui.panel.innerHTML=`<section class="groveResult${done?'':' late'}">
       <header><h1>${done?'树影寻拍':'时间到'}</h1>
         <strong>${done?points+' 分':this.i+' / 3 张'}</strong>
         <b>${done&&points>old?'本校新纪录':done?'本校最佳 '+old+' 分':'再试一次'}</b></header>
       ${done?'<div id="grovePrint"></div>':'<p>把叶片移进方框，再调节变焦。框变绿时按下快门。</p>'}
       <footer><span>${done?'构图 '+this.score+'　时间奖励 +'+bonus+'　·　已拍 '+meter(g)+'/8 校区':'这一组不计入成绩'}</span>
         ${done?btn('keep','存入相册',I('album',17)+'存入相册','groveKeep'):''}
         ${primary('start','再拍一组')}</footer>
       ${exit()}
    </section>`
    if(done){
       this.card=postcard(this.frames,g.plan.name,points)
       $('grovePrint').append(this.card)
    }
 }
 async save(){
    if(this.stage!=='result'||!this.card||this.i!==3||this.saving)return
    if(this.saved){this.g.album.download(this.saved);return}
    const button=this.ui.panel.querySelector('.groveKeep')
    this.saving=true;button.disabled=true
    try{
       const campus=this.g.plan.index
       const jpg=await new Promise(resolve=>this.card.toBlob(resolve,'image/jpeg',.94))
       if(!jpg)throw Error('no picture')
       this.saved=await this.g.album.add(jpg,campus,'树影寻拍')
       button.innerHTML=I('check',16)+'另存图片'
       button.title=this.g.album.saved?'已存入本地相册，点此另存为图片':'仅本次会话可用，点此另存为图片'
       button.setAttribute('aria-label',button.title)
       if(this.g.grove===this)this.g.note(this.g.album.saved?'已存入游戏相册':'已放入临时相册',this.g.album.saved?'漫游时按 B 或打开相册查看':'关闭页面前请另存图片','album')
    }catch{
       if(this.g.grove===this)this.g.note('保存未完成','请检查本地存储后重试','album')
    }finally{button.disabled=false;this.saving=false}
 }
 control(action){
    if(action==='exit'){
       this.g.stopPhoto()
       if(this.g.panel==='grove')this.ui.close()
       return
    }
    if(action==='start'&&(this.stage==='intro'||this.stage==='result')&&!this.saving){this.card=null;this.start();return}
    if(action==='keep'){void this.save();return}
    if(this.stage!=='aim')return
    if(action==='snap')this.snap()
    if(action==='wide'||action==='zoom')this.g.zoom((action==='zoom'?-1:1)*5/.039)
 }
 key(code){
    if(code==='Escape')this.control('exit')
    else if(this.g.panel==='grove'){if(code==='Enter'||code==='Space')this.control('start')}
    else if(['Space','Enter','KeyP'].includes(code))this.snap()
    else if(code==='KeyE'||code==='KeyQ')this.control(code==='KeyE'?'zoom':'wide')
    else if(code==='KeyT')this.g.setLight(this.g.settings.light+1)
 }
 dispose(){this.root.remove();this.frames=[];this.card=null}
}

// Render only the pixels captured by the player. No real-world camera,
// imported portrait, score export or room data is read here.
function postcard(frames,site,score){
 const out=document.createElement('canvas'),w=1800,h=828
 out.width=w;out.height=h;out.setAttribute('aria-label',site+'校区树影寻拍明信片')
 const c=out.getContext('2d')
 c.fillStyle='#f9f6e9';c.fillRect(0,0,w,h)
 function line(label,x,y,size,color,weight=600,align='left'){
    c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif'
    c.fillText(label,x,y)
 }
 c.fillStyle='#134a3a';c.fillRect(0,0,15,h)
 c.fillStyle='#df6839';c.beginPath();c.arc(72,68,16,0,Math.PI*2);c.fill()
 line('漫游联大',106,83,42,'#133b32',850)
 line('树影寻拍    /    '+site+'校区',321,82,32,'#356456')
 const today=new Date()
 line(today.getFullYear()+'.'+pad(today.getMonth()+1)+'.'+pad(today.getDate()),w-50,79,29,'#486356',600,'right')
 for(const [i,f] of frames.entries()){
    const x=57+i*569
    c.drawImage(f.frame,x,132,552,576)
    line('0'+(i+1),x,773,38,'#d76e43',760)
    line(f.name,x+72,771,29,'#183e34')
 }
 line('ROAM BUU   /   '+score,w-50,775,22,'#476856',700,'right')
 return out
}
