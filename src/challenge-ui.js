import {ico as I,keycap as K} from './icons.js'
import {actionKey,allStars,challenges,definition,starTotal,trails,shardCount} from './challenge-plan.js'
import {clamp} from './math.js'
import {freeMode} from './free-modes.js'
import {openFree,actionCover} from './free-ui.js'
import {radar} from './round-radar.js'

const $=id=>document.getElementById(id)
const paint=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v}
const stars=n=>'<i class="medals" aria-label="'+n+' 星">'+'★'.repeat(n)+'<em>'+'★'.repeat(3-n)+'</em></i>'
const selected=ui=>definition(ui.kindPicked)||challenges[0]
const memory=(g,m,k)=>g.catalog.records[actionKey(g.plan.id,m.kind,k)]||0
function drawDetail(ui){
 const m=selected(ui),g=ui.G
 const header=$('actionDesk'),index=challenges.indexOf(m)
 header.style.setProperty('--accent',m.color)
 for(const [i,b] of header.querySelectorAll('[data-choice]').entries())b.setAttribute('aria-pressed',String(i===index))
 const src=actionCover(m.kind)
 const cover=$('actionCover')
 if(src){cover.src=src;cover.hidden=false}else cover.hidden=true
 const switching=g.sport||g.job||g.race||g.hoops||g.push
 const resume=g.sport?.kind===m.kind
 $('actionCard').innerHTML='<div class="actionTitle"><span>'+I('timer',15)+m.time+' 秒</span><h2>'+m.name+'</h2><b>'+m.goal+'</b></div>'+
   '<div class="actionInfo"><p>'+m.text+'</p><div class="actionGoals">'+I('trophy',17)+'<span>'+m.stars+'</span></div>'+
   '<div class="actionHelp">'+(ui.touch?m.pad:m.keys)+'</div></div>'+
   '<div class="actionCTA"><span>'+(resume?'已暂停 · 剩余 '+Math.ceil(g.sport.left)+' 秒':switching?'将结束当前活动':'本校最佳 <b>'+memory(g,m,'best')+'</b> 分')+'</span>'+
   (switching?'':'<button data-do="seeAction">'+I('route',17)+'导航</button>')+
   '<button data-do="beginAction">'+(resume?'继续挑战':switching?'切换挑战':'开始挑战')+(ui.touch?I('next',18):K('Enter'))+'</button></div>'
}
function drawRewards(ui){
 const g=ui.G,n=allStars(g.catalog.records),value=g.settings.trail||0
 const next=trails.find(t=>t.cost>n),shards=shardCount(g.catalog.records,g.plan.id)
 $('actionRewards').innerHTML='<b>漫游光轨</b><div>'+trails.map((t,i)=>{
   const hint=t.name+(n<t.cost?' · '+t.cost+' 星解锁':'')
   return '<button title="'+hint+'" aria-label="'+hint+'" data-do="pickTrail:'+i+'" style="--swatch:'+t.color+'" aria-pressed="'+(i===value)+'">'+
     (n<t.cost?'<small>'+t.cost+'</small>':i===value?I('check',16):i===0?I('close',14):'')+'</button>'
 }).join('')+'</div><span id="trailHelp">'+(next?'再得 '+(next.cost-n)+' 星解锁「'+next.name+'」':'全部光轨已解锁')+'</span>'+
 '<button data-do="findShard" id="findShard" title="自由漫游中收集 5 枚星片，解锁本校双光轨">'+I('locate',17)+(shards<5?'找星片 '+shards+'/5':'双轨已解锁')+'</button>'
}
export function openChallenges(ui,kind){
 const g=ui.G
 if(!g.world||g.busy)return
 if(freeMode(kind)||!kind&&freeMode(g.sport?.kind)){openFree(ui,kind);return}
 ui.pause('challenges')
 ui.kindPicked=definition(kind)?.kind||g.sport?.challenge?.kind||ui.kindPicked||'flag'
 ui.panel.innerHTML='<section id="actionDesk"><header><h1>'+I('bolt',25)+'开放挑战</h1><span>'+g.plan.name+'校区</span>'+
   '<b class="starCount">★ '+allStars(g.catalog.records)+' <i>/ 96</i></b>'+
   '<button class="freeLink" data-do="freeGames">'+I('friends',18)+'自由对抗</button>'+
   '<button class="rideLink" data-do="challengeBike">'+I('bicycle',19)+'骑行对抗'+I('next',14)+'</button>'+
   '<button class="actionClose" data-do="close" aria-label="返回游戏">'+I('close',21)+'</button></header>'+
   '<div class="actionBody"><nav><div>本校进度 <b>'+starTotal(g.catalog.records,g.plan.id)+' / 12</b></div>'+
   challenges.map((a,i)=>'<button data-choice="'+a.kind+'" data-do="pickAction:'+a.kind+'"><i>'+I(a.icon,25)+'</i>'+
    '<span><b>'+a.name+'</b>'+stars(memory(g,a,'stars'))+'</span>'+K(String(i+1))+'</button>').join('')+
   '</nav><article><img id="actionCover" alt="" hidden><div id="actionCard"></div></article></div>'+
   '<footer id="actionRewards"></footer></section>'
 drawDetail(ui);drawRewards(ui)
}
export function chooseAction(ui,a,id){
 const g=ui.G
 if(g.panel!=='challenges')return
 if(a==='pickAction'&&definition(id)){
    ui.kindPicked=id;drawDetail(ui)
 }else if(a==='pickTrail'){
    const n=Number(id),t=trails[n]
    if(!t)return
    if(allStars(g.catalog.records)<t.cost){paint('trailHelp',t.name+' · '+t.cost+' 星解锁');return}
    g.settings.trail=n;g.book.save();drawRewards(ui)
    paint('trailHelp',n?'已装备「'+t.name+'」':'已关闭光轨')
 }else if(a==='findShard'){
    if(g.sport||g.race||g.job||g.hoops||g.push){paint('trailHelp','请先退出当前活动');return}
    const q=g.world.street.nearest(g)
    if(!q){paint('trailHelp','本校星片已集齐');return}
    g.setDestination(q)
    g.note('寻找漫游星片','跑步或骑车经过即可收集 · 本校集齐 5 枚解锁双光轨','bolt')
 }else if(a==='seeAction'){
    g.setDestination(g.world.street.spot(selected(ui).kind))
 }else if(a==='beginAction'){
    if(g.sport?.kind===selected(ui).kind)ui.close()
    else g.startSport({kind:selected(ui).kind})
 }
}
export function challengeKey(ui,code){
 if(['Escape','Digit0','Numpad0','Backspace'].includes(code)){ui.close();return}
 if(code==='Enter'){chooseAction(ui,'beginAction');return}
 if(code==='KeyO'){ui.handle('challengeBike');return}
 if(code==='F4'){openFree(ui);return}
 const i=challenges.indexOf(selected(ui))
 const step={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[code]
 const n=step?(i+step+4)%4:/^(Digit|Numpad)[1-4]$/.test(code)?Number(code.slice(-1))-1:-1
 if(n>=0)chooseAction(ui,'pickAction',challenges[n].kind)
}
export function challengeHUD(ui,s,el){
 const m=s.challenge
 if(ui.currentMatch!==s){
    ui.currentMatch=s
    $('inGame').classList.add('withSport','challengePlaying')
    $('inGame').classList.remove('bikeDuel')
    el.hidden=false;el.className='board-'+s.kind
    el.innerHTML='<div class="actionScore" style="--accent:'+m.color+'"><span id="actionLeft"></span><strong id="actionTime"></strong><span id="actionRight"></span>'+
      '<div><i id="actionGauge"></i></div><div id="secondaryBar"><i id="rivalGauge"></i></div></div>'+
      '<div id="actionCount"></div><div id="actionPrompt"></div>'+
      (freeMode(s.kind)?'<canvas id="roundRadar" width="224" height="224" aria-label="场地雷达"></canvas>':'')+
      (s.kind==='air'?'<div id="skyAim"><i></i><b></b></div>':'')+
      '<div class="actionTools"><button aria-label="暂停挑战" data-do="challenges">'+I('pause',17)+'</button>'+
      '<button aria-label="重新挑战" data-do="key:KeyR">'+I('repeat',18)+'</button>'+
      '<button aria-label="退出挑战" data-do="key:Escape">'+I('close',19)+'</button></div>'+
      (!ui.touch?'<div class="actionKeys">'+m.keys+(ui.G.duo?.match?'　·　Esc 双人暂停':'　·　R 重来　Esc 退出')+'</div>':'')
 }
 const h=s.hud(),count=s.clock<0
 paint('actionLeft',h.a);paint('actionRight',h.b)
 paint('actionTime',(s.left<10?s.left.toFixed(1):Math.ceil(s.left))+'s')
 $('actionTime').classList.toggle('timeOut',s.left<7)
 $('actionGauge').style.transform='scaleX('+clamp(h.bar,0,1)+')'
 $('secondaryBar').hidden=h.bar2==null
 if(h.bar2!=null)$('rivalGauge').style.transform='scaleX('+clamp(h.bar2,0,1)+')'
 $('actionCount').hidden=s.clock>.38
 if(s.clock<=.38)paint('actionCount',count?String(Math.ceil(-s.clock)):'开始')
 paint('actionPrompt',count?h.goal||m.goal:h.tip)
 $('actionPrompt').classList.toggle('alarm',!count&&!!h.alarm)
 $('actionPrompt').classList.toggle('perfect',!count&&!!h.ready)
 if(freeMode(s.kind))radar($('roundRadar'),s)
 if(h.aim){
    const e=$('skyAim')
    e.lastElementChild.style.transform='translate('+clamp(h.aim.x*6,-31,31)+'px,'+clamp(-h.aim.y*6,-31,31)+'px)'
    e.classList.toggle('centered',Math.hypot(h.aim.x,h.aim.y)<=1.18)
 }
}
