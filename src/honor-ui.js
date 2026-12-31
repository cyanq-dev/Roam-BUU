import {ico as I,keycap as K} from './icons.js'
import {honors,categories,honorById,grades,gradeColors,totalMedals,titleOf,targetOf,quantity,repeatStars,repeating} from './honor-list.js'
import {medal,insignia,awardCard} from './honor-art.js'
import {dist} from './math.js'

const $=id=>document.getElementById(id)
const button=(id,txt,attr='')=>`<button type="button" data-do="award:${id}" ${attr}>${txt}</button>`
const bar=n=>`<span class="honorMeter"><i style="width:${Math.min(100,Math.floor(n*1000)/10)}%"></i></span>`
const tally=(value,target)=>target?value+' / '+target:'已满级'
const pinLabel=on=>I('locate',16)+(on?'取消追踪':'追踪')
const names={car:'地图找车',driver:'找驾驶员',bike:'叫自行车',roam:'返回漫游',campus:'换校区',stamps:'找地标',
   missions:'看委托',shard:'找星片',challenge:'开放挑战',battle:'骑行对抗',basket:'五点投篮',robot:'工体六楼',
   stump:'寻找树桩',grove:'树影寻拍',camera:'打开相机',skills:'查看招式',today:'今日目标',friends:'好友联机',track:'操场竞速',shootout:'五球点射',badminton:'羽毛球'}
const arrow=I('next',15)
function item(a,m){
 const n=a.value(m.id),rank=a.rank(m.id),next=targetOf(m,n),stars=repeatStars(m,n),pin=a.pin===m.id,active=a.worn===m.id
 const progress=next?n/next:1
 const state=pin?I('locate',15):active?I('check',15):stars?stars+'★':grades[rank]
 return button('item-'+m.id,`${medal(m.icon,rank)}<span class="honorBody">
    <span class="honorFirst"><strong>${m.name}</strong><em>${state}</em></span>
    <span class="honorAim">${m.goal}</span>
    <span class="honorLine">${bar(progress)}<b>${tally(n,next)}</b></span>
    </span>`,`class="honorItem${rank?' earned':''}${pin?' pinned':''}" data-honor="${m.id}" data-tier="${rank}" style="--h:${gradeColors[rank||3]}" aria-label="${m.name}，${m.goal}，${n}${m.unit}，${grades[rank]}${pin?'，追踪中':''}${active?'，称号已佩戴':''}"`)
}

function daily(a){
 const rows=a.goals.map((q,i)=>{
    const n=a.today.steps[i],done=n>=q.limit
    return button('daily-'+i,`<i>${I(done?'check':q.icon,17)}</i><span><b>${q.label}</b>${bar(n/q.limit)}</span><em>${done?'达成':n+'/'+q.limit}</em>${arrow}`,
      `class="todayTask${done?' done':''}" aria-label="${q.label} ${n} / ${q.limit}"`)
 }).join('')
 return `<section class="todayBox"><div><h2>今日目标 <b>${a.progress}/3</b></h2>${button('pinDay',pinLabel(a.pin==='today'),`aria-pressed="${a.pin==='today'}"`)}</div>
    ${rows}<small>${a.complete?'今日已全部达成，累计 '+a.value('days')+' 天。':'全部达成记 1 天，零点更新。'}</small></section>`
}
function profile(a){
 const s=insignia(a)
 return `<section class="medalProfile" style="--h:${s.color}">
    <div class="honorBackdrop" aria-hidden="true"></div>
    <div class="profileContent">${medal(s.icon,s.rank,96)}
    <div><small>${s.default?'我的称号':'<span>已佩戴 · </span>'+s.grade}</small><h2>${s.title}</h2>
    <b>${a.medals} <em>/ ${totalMedals} 枚奖章</em></b></div></div>
    ${bar(a.medals/totalMedals)}
    </section>`
}
function detail(a,m){
 const n=a.value(m.id),rank=a.rank(m.id),next=targetOf(m,n),stars=repeatStars(m,n)
 const pos=m.levels.map((k,i)=>`<div class="${rank>i?'complete':''}" style="--coin:${gradeColors[i+1]}">
    <i>${rank>i?I('check',15):i+1}</i><span>${grades[i+1]}</span><strong>${k}</strong>${repeating(m)?'<small>'+titleOf(m,i+1)+'</small>':''}</div>`).join('')
 const active=a.worn===m.id
 return `<section class="honorDialog" role="dialog" aria-modal="true" aria-label="${m.name}" style="--h:${gradeColors[rank||3]}">
   ${button('back',I('close',18),'class="honorX" aria-label="返回荣誉"')}
   <div class="honorFocus">${medal(m.icon,rank,100)}<div><small>${categories[m.group]}　/　${grades[rank]}${stars?' · '+stars+'★':''}</small>
   <h2>${m.name}</h2><p>${m.goal}　<b>${quantity(m,n)}</b></p></div></div>
   <div class="honorRanks">${pos}</div>
   <p class="honorTip">${m.tip}</p>
   <div class="honorTarget">${next?'距'+(rank<5?grades[rank+1]:'下一星')+'还差 '+quantity(m,next-n):'已获全部五档奖章'}${repeating(m)?'　·　每满 100 '+m.unit+'添一星':''}</div>
   <div class="honorFoot">${button('pin',pinLabel(a.pin===m.id),`aria-pressed="${a.pin===m.id}"`)}
   ${button('wear',active?'卸下称号':rank?'佩戴称号':'铜章解锁称号',rank?`aria-pressed="${active}"`:'disabled')}
   ${button('go',(names[m.link]||'去挑战')+arrow,'class="honorMain"')}</div>
   </section>`
}
function track(a){
 const id=a.pin
 if(id==='today'){
    const i=a.next,t=a.goals[i]
    return t?{title:t.label,n:a.today.steps[i]+'/'+t.limit,icon:t.icon,sub:'今日目标　'+a.progress+' / 3',pct:a.today.steps[i]/t.limit}:
     {title:'今日全勤',icon:'sun',n:'3 / 3',sub:'已达成 · 明天再来',pct:1}
 }
 const m=honorById.get(id)
 if(!m)return
 const n=a.value(id),next=targetOf(m,n)
 return {title:m.name,n:tally(n,next),icon:m.icon,sub:m.goal+' · '+quantity(m,n),pct:next?n/next:1}
}
function jump(ui,link){
 const g=ui.G
 if(link==='today'){ui.hall.back();ui.hall.paint(-1);return}
 if(link==='roam'){ui.close();return}
 if(g.duo?.match||g.duo?.passenger?.aboard||g.duo?.opening||g.sport||g.hoops||g.race||g.job||g.push||g.takeover.locked){
    g.note('请先结束当前活动或下车','追踪目标会保留','info');return
 }
 if(link==='stump'){
    const stump=g.world.crashes.plots.nearest(g.room?.prev||g.player)
    if(!stump){g.note('本校区暂无树桩','树倒下后，可以步行靠近补栽','sprout');return}
    g.setDestination({...stump,name:'待补栽的树桩',type:'stump'})
    g.note('已标记最近的树桩','步行到树桩旁，按 E 或点补栽','sprout')
 }else if(link==='grove')ui.handle('grove')
 else if(link==='car'||link==='driver'){
    ui.open('map')
    if(link==='driver')ui.map.findDriver()
    else ui.map.findCar()
 }else if(link==='stamps'||link==='shard'){
    const target=link==='shard'?g.world.street.nearest(g):g.plan.stops.filter(p=>!g.catalog.stamps[p.id])
       .sort((p,q)=>dist(p,g.room?.prev||g.player)-dist(q,g.room?.prev||g.player))[0]
    if(!target){ui.open('campus');g.note('本校区已集齐','换个校区继续收集','trophy');return}
    if(link==='shard'){g.setDestination(target);g.note('寻找漫游星片','沿导航路线前往','compass')}
    else{ui.open('map');ui.map.select(target,true)}
 }else if(link==='bike'){
    if(g.room||g.flying||g.player.ride){g.note('请先到室外空地步行','再按 N 或用更多操作叫车','bicycle');return}
    ui.close();g.key('KeyN')
 }else if(link==='skills'){
    if(!g.skills.free){g.note('请先下车到空地','步行状态下可以查看招式','hand');return}
    ui.skills()
 }else if(link==='camera'){
    if(g.player.ride){g.note('请下车后再打开相机','','camera');return}
    ui.close();g.key('KeyP')
 }else if(link==='battle'){ui.handle('challengeBike');ui.handle('sportdifficulty:duel')}
 else if(link==='robot')ui.handle('robot:travel')
 else if(['track','shootout','badminton'].includes(link))ui.sports(link)
 else if(['hide','derby','chase','lights','flag','spar','air'].includes(link))ui.challenges(link)
 else ui.handle(link==='challenge'?'challenges':link)
}

export class HonorHall{
 constructor(ui){
    this.ui=ui;this.g=ui.G;this.a=this.g.honors
    this.feed=document.createElement('div')
    this.feed.id='honorNotice';this.feed.hidden=true
    this.feed.setAttribute('role','status')
    $('inGame').append(this.feed)
 }
 open(){
    const a=this.a
    a.refreshDay()
    if(a.dirty)this.g.book.save()
    this.ui.pause('honors')
    this.selected=null;this.filter=false
    this.ui.panel.innerHTML=`<section id="honorHall" aria-label="校园荣誉">
      <div id="honorDock"></div><div class="honorCurtain" hidden></div></section>`
    this.paint(-1)
 }
 paint(group=this.group,keep=false){
    const a=this.a
    this.group=group
    const old=keep?$('honorList')?.scrollTop||0:0
    const tabs=['全部',...categories].map((name,i)=>button('tab-'+i,name,`aria-pressed="${group===i-1}"`)).join('')
    const filtered=honors.filter(m=>(group<0||group===m.group)&&(!this.filter||a.rank(m.id)))
    if(this.filter)filtered.sort((x,y)=>{
       const recent=id=>a.recent.includes(id)?a.recent.indexOf(id):100
       return recent(x.id)-recent(y.id)
    })
    const cells=filtered.map(m=>item(a,m)).join('')
    $('honorDock').innerHTML=`<div class="hallTop">
       <div>${I('trophy',26)}<h1>校园荣誉</h1><em>ROAM BUU</em></div>
       ${button('passport',I('book',17)+'漫游护照')}
       ${button('card',I('download',17)+'荣誉卡','class="honorMain"')}
       ${button('close',I('close',20),'aria-label="继续漫游" class="hallExit"')}</div>
       <div class="hallBody">
       <div class="hallLeft">${profile(a)}${daily(a)}</div>
       <section class="hallRight">
       <div class="honorTabs">${tabs}${button('only',I('check',15)+'已获得',`class="onlyEarned" aria-pressed="${this.filter}"`)}</div>
       <div id="honorList">${cells||'<div class="honorEmpty">这组还没有奖章。关闭「已获得」查看目标。</div>'}</div>
       <div class="hallHelp">${I('info',15)}${this.g.book.local?'选奖章查看条件、追踪目标或佩戴称号。':'本地存档受限，请在漫游护照中导出进度。'}<span>${K('F1')} 返回漫游</span></div></section></div>`
    if(window.PLACES?.[0])$('honorDock').querySelector('.honorBackdrop').style.backgroundImage='url("'+window.PLACES[0]+'")'
    $('honorList').scrollTop=old
    this.day=a.today.day
 }
 refresh(){
    // Keep the current group, scroll and details when an allied tab earns a medal.
    this.paint(this.group,true)
    if(this.selected)this.popup(detail(this.a,this.selected))
 }
 get overlay(){return $('honorHall')?.querySelector('.honorCurtain')}
 popup(html){
    const layer=this.overlay
    if(!layer)return
    $('honorDock').inert=true
    layer.hidden=false;layer.innerHTML=html
    layer.querySelector('.honorX')?.focus({preventScroll:true})
 }
 back(){
    const layer=this.overlay
    if(!layer)return
    layer.hidden=true;layer.replaceChildren()
    $('honorDock').inert=false
    const ref=this.selected?.id
    this.selected=null
    if(ref)$('honorList').querySelector('[data-honor="'+ref+'"]')?.focus({preventScroll:true})
 }
 async card(){
    this.popup(`<div class="honorPoster" role="dialog" aria-modal="true" aria-label="校园荣誉卡"><div data-preview>正在制作荣誉卡…</div><div class="honorFoot">
     ${button('back','返回','class="honorX"')}<a class="honorMain" download="联大漫游-校园荣誉卡.png" hidden>${I('download',16)}保存图片</a></div></div>`)
    const box=this.overlay.querySelector('.honorPoster'),preview=box.querySelector('[data-preview]')
    try{
       const url=await awardCard(this.a)
       if(!box.isConnected)return
       const img=new Image()
       img.alt='我的校园荣誉卡';img.src=url;preview.replaceChildren(img)
       const a=box.querySelector('a')
       a.href=url;a.hidden=false
    }catch{preview.textContent='制作失败，请返回后重试。'}
 }
 act(id){
    if(this.g.panel!=='honors')return
    const a=this.a,m=this.selected
    a.refreshDay()
    if(this.day!==a.today.day){this.back();this.paint();return}
    if(id==='close'){this.ui.close();return}
    if(id==='back'){this.back();return}
    if(id==='passport'){this.ui.open('passport');return}
    if(id==='card'){void this.card();return}
    if(id==='only'){this.filter=!this.filter;this.paint();return}
    if(id.startsWith('tab-')){this.paint(Number(id.slice(4))-1);return}
    if(id==='pinDay'){a.select('pin',a.pin==='today'?'':'today');this.paint(this.group,true);return}
    if(id.startsWith('daily-')){jump(this.ui,a.goals[Number(id.slice(6))].link);return}
    if(id.startsWith('item-')){
       const choice=honorById.get(id.slice(5))
       if(choice){this.selected=choice;this.popup(detail(a,choice))}
       return
    }
    if(!m)return
    if(id==='go'){jump(this.ui,m.link);return}
    if(id==='pin'||id==='wear'){
       const key=id==='pin'?'pin':'worn'
       a.select(key,a[key]===m.id?'':m.id)
       this.paint(this.group,true)
       this.popup(detail(a,m))
    }
 }
 focusNext(event){
    const scope=this.overlay?.hidden?$('honorDock'):this.overlay
    if(!scope)return
    const targets=[...scope.querySelectorAll('button:enabled,a[href]')].filter(el=>el.getClientRects().length)
    if(!targets.length)return
    event.preventDefault()
    const i=targets.indexOf(document.activeElement),n=targets.length
    const k=i<0?(event.shiftKey?n-1:0):(i+(event.shiftKey?-1:1)+n)%n
    targets[k].focus({preventScroll:true})
    targets[k].scrollIntoView({block:'nearest',inline:'nearest'})
 }
 key(code){
    if(code==='F1'){this.ui.close();return}
    if(!this.overlay?.hidden){if(code==='Escape'||code==='Backspace')this.back();return}
    if(code==='Escape'||code==='Backspace')this.ui.close()
    else if(/^Digit[0-5]$/.test(code))this.paint(Number(code.slice(-1))-1)
    else if(code==='ArrowRight'||code==='ArrowLeft')this.paint(((this.group+(code==='ArrowRight'?2:6))%6)-1)
    else if(code==='ArrowDown'||code==='ArrowUp')$('honorList').scrollTop+=code==='ArrowDown'?108:-108
 }
 get tracking(){
    if(this.a.version!==this.cache){
       this.tracked=track(this.a)
       this.cache=this.a.version
    }
    return this.tracked
 }
 get label(){
    const a=this.a
    if(!a.worn)return ''
    const m=honorById.get(a.worn),rank=a.rank(m.id)
    return `<span class="wornTitle" style="color:${gradeColors[rank]}">${titleOf(m,rank)}</span>`
 }
 hud(){
    const g=this.g,a=this.a,el=this.feed
    if(g.panel||g.noHud||g.inPhoto||g.busy||g.hoops||g.sport||g.race||g.duo?.match||g.takeover.locked||g.room?.match||g.room?.show||g.room?.cupping||g.room?.visualQuiz){
       el.hidden=true;return
    }
    let q
    // Show a single, current count through a multi-person hit. Delay new
    // awards while the combo readout is active, keeping all controls clear.
    if(this.until>g.t){
       const i=repeating(this.active)?a.notices.findIndex(item=>item.id===this.active.id):-1
       if(i<0){el.hidden=false;return}
       q=a.notices.splice(i,1)[0]
       q.upgraded||=this.active.upgraded
    }else{
       el.hidden=true
       if(!a.notices.length||!$('skillHUD').hidden)return
       q=a.notices.shift()
    }
    this.active=q
    const m=honorById.get(q.id)
    let title,info,icon,rank
    if(!m){
       if(q.day!==a.today.day)return
       rank=3;icon='sun'
       title=q.done?'今日目标全达成':'完成今日目标'
       info=q.done?'已完成 '+a.value('days')+' 天':a.goals[q.i].label
    }else{
       rank=a.rank(m.id);icon=m.icon
       const n=a.value(m.id),next=targetOf(m,n)
       const stars=repeatStars(m,n)
       title=q.upgraded?titleOf(m,rank):(m.id==='logger'?'撞倒树木':'撞飞同学')+' · '+quantity(m,n)
       info=q.upgraded?grades[rank]+(stars?' '+stars+'★':'')+' · '+(repeating(m)?'累计 '+quantity(m,n):'解锁荣誉'):
          '下一档 '+quantity(m,next)
    }
    this.until=g.t+(q.upgraded||!m?3.15:1.6)
    el.style.setProperty('--h',gradeColors[rank||3])
    el.innerHTML=medal(icon,rank,45)+'<div><b>'+title+'</b><small>'+info+'</small></div>'
    el.hidden=false
 }
}
