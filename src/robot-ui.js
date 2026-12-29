import {ico as I,keycap as K} from './icons.js'
import {pad,clamp} from './math.js'
import {passTarget} from './robot-soccer.js'
import {plays,teamName,isIndirect} from './robot-rules.js'

// The stage releases its large embedded texture table after startup.
const portraits=Object.fromEntries(Object.entries(globalThis.EMBEDDED||{}).filter(([k])=>k.startsWith('lineup-')))
const clock=n=>pad(Math.floor(Math.ceil(n)/60))+':'+pad(Math.ceil(n)%60)
const pick=(id,value,name,current)=>'<button data-do="robot:'+id+value+'" aria-pressed="'+(value===current)+'">'+name+'</button>'
const action=(id,word,cls='')=>'<button class="'+cls+'" data-do="robot:'+id+'">'+word+'</button>'
const close=(id='exit')=>'<button class="botClose" aria-label="关闭" data-do="robot:'+id+'">'+I('close',23)+'</button>'
function lineup(d,team,paired){
 const side=team===1?'home':'away',type=d[side]
 const src=portraits['lineup-'+type+'-'+team+'.webp']
 return '<article class="botTeam team'+team+'"><img draggable="false" alt="" src="'+src+'"><div>'+
    '<b>'+(team===1?'蓝方 · 你':paired?'红方 · 好友':'红方 · 电脑')+'</b><h3>'+type+'</h3>'+
    '<small>'+ (type==='K1'?'22 关节 · 灵活':'31 关节 · 长步幅')+'</small>'+
    '<div class="botSwitch">'+pick(side,'K1','K1',type)+pick(side,'T2','T2',type)+'</div></div></article>'
}
export function setup(g){
 const ui=g.ui,d=g.robotOptions
 if(g.panel!=='robotSetup')ui.pause('robotSetup')
 ui.panel.innerHTML='<section class="botDesk"><header><div><small>工体北路　/　综合楼 6F　 ·　14 × 9 m</small><h1>机器人足球</h1></div>'+
    '<div class="botFormat"><span>每队含门将</span><div class="botSwitch">'+pick('size',3,'3 v 3',d.size)+pick('size',5,'5 v 5',d.size)+'</div></div>'+close()+'</header>'+
    '<div class="botDuel">'+lineup(d,1,g.duo?.connected)+'<i>VS</i>'+lineup(d,2,g.duo?.connected)+'</div>'+
    '<div class="botTiming"><b>比赛时长</b><div class="botSwitch">'+pick('duration',90,'90 秒',d.duration)+pick('duration',180,'3 分钟',d.duration)+pick('duration',300,'5 分钟',d.duration)+'</div><span>开球先传队友 · 接球自动换人</span></div>'+
    '<div class="botHelp">'+(ui.touch?'推满摇杆冲刺，点蓝方队员换人。按住射门蓄力，松开出脚，防守时点抢断。':'WASD 移动　Shift 冲刺　Q 或点队友换人　E 传球 / 抢断　F 直塞　空格蓄力射门')+'</div>'+
    '<p class="botCredit">加速进化公开机体、步态策略与展示动作。传射、抢断和扑救为游戏动画。</p>'+
    '<footer>'+action('practice',I('soccer',19)+'五球挑战','alt')+action('start',(g.duo?.connected?'邀请好友':'开始比赛')+(ui.touch?'':K('Enter'))+I('arrow',21),'go')+'</footer></section>'
}
function stat(title,a,b){
 return '<div class="botStat"><b>'+a+'</b><span>'+title+'</span><b>'+b+'</b></div>'
}
export function pauseMatch(g){
 const s=g.room?.match
 if(!s)return
 const m=s.sim,done=s.done,ui=g.ui
 ui.pause('robotPause')
 const title=!done?'比赛暂停':m?m.score[0]===m.score[1]?'双方战平':m.score[0]>m.score[1]?'蓝方获胜':'红方获胜':'挑战结束'
 let score,table=''
 if(m){
    const [a,b]=m.stats,total=a.poss+b.poss,rate=total?Math.round(a.poss*100/total):50
    score='<div class="botBig"><strong>蓝方 '+s.home+'</strong><b>'+m.score[0]+' <i>∶</i> '+m.score[1]+'</b><strong>'+s.away+' 红方</strong></div>'
    table=stat('控球',rate+'%',(100-rate)+'%')+stat('射门',a.shots,b.shots)+stat('传球成功 / 尝试',a.completed+' / '+a.passes,b.completed+' / '+b.passes)+stat('抢断',a.tackles,b.tackles)+stat('扑救',a.saves,b.saves)
 }else{
    score='<div class="botBig"><strong>'+s.home+' 主罚</strong><b>'+s.scored+' / 5</b><strong>'+s.away+' 守门</strong></div>'
    table='<div class="botHistory">'+[0,1,2,3,4].map(i=>'<span class="'+(s.history[i]===undefined?'':s.history[i]?'in':'miss')+'">'+(s.history[i]===undefined?'—':s.history[i]?'进球':'扑出')+'</span>').join('')+'</div>'
 }
 ui.panel.innerHTML='<section class="botDesk botBreak"><header><div><small>机器人足球　 /　'+(m?s.size+' v '+s.size+'　'+clock(m.remaining):'五球挑战')+'</small><h1>'+title+'</h1></div>'+(s.goalClip?action('review',I('repeat',16)+'进球回放','botReview'):'')+close(done?'exit':'resume')+'</header>'+
    score+'<div class="botStats">'+table+'</div><p class="botCredit">'+(done?(s.newBest?'本模式首次记录或新高　·　':'')+'本组最佳 '+s.best+' 球':m?'换人不会暂停比赛，防守时靠近持球者再抢断。':'观察门将，瞄准空当后射门。')+'</p>'+
    '<footer>'+action('exit','回到场边','alt')+action('pick','重新选队','alt')+
    (done?'':action('again','重开','alt'))+action(done?'again':'resume',done?'再来一局':'继续比赛','go')+'</footer></section>'
}
const node=id=>document.getElementById(id)
const change=(id,txt)=>{const a=node(id);if(a.textContent!==txt)a.textContent=txt}
function buildHud(g,s){
 const m=s.sim
 const strip='<b class="blueScore">'+s.home+'</b><strong id="botGoals"></strong><b class="redScore">'+s.away+'</b><em id="botClock"></em>'
 const keys=m?'WASD 移动　 Shift 冲刺　 Q 换人　 E 传球 / 抢断　 F 直塞　 空格蓄力射门　 V 镜头　 Esc 暂停':'A / D 瞄准　 空格射门　 Esc 暂停'
 node('robotHud').innerHTML='<div class="botScore">'+strip+'</div><div class="botButtons">'+
    (m?action('view',I('eye',19)+'<span id="botView"></span>'):'')+action('pause','<b>Ⅱ</b> 暂停')+'</div>'+
    '<div id="botCall" hidden><b></b><span></span><em></em></div><div id="botNotice"></div><div id="botPilot"><b id="botWho"></b><span id="botState"></span>'+
    '<div><i id="botStamina"></i></div></div><div id="botPower"><b>射门</b><div><i></i></div></div>'+
    (g.ui.touch?'':'<div class="botKeyHint">'+keys+'</div>')
 s.hud=true
 s.liveHint=keys
}
function restartHint(m,touch){
 const k=m.setPlay,r=m.restriction,call=node('botCall')
 const tell=k||r&&r.id!==null&&isIndirect(r.kind)
 call.hidden=!tell
 if(!tell)return
 const team=(k||r).team
 const title=teamName(team)+(k?plays[k.kind].name:'进球条件')
 let tip,seconds=''
 if(k){
    seconds=Math.max(1,Math.ceil(m.wait-1e-8))+' s'
    if(k.reason&&k.limit-m.wait<1.7)tip=k.reason+' · 不计进球'
    else if(team)tip=k.kind==='kickoff'?'等待开球 · 留在本方半场':k.kind==='goalKick'?'等球发出 · 退出罚球区':'等球发出 · 退开 1.5 米'
    else{
       const send=touch?'点发球':'E 发球'
       if(k.kind==='kickoff')tip=(touch?'点发球传给队友':'E 传给队友')+' · 需两人触球'
       else if(k.kind==='goalKick')tip=send+' · 对手退出罚球区'
       else tip=send+(isIndirect(k.kind)?' · 不能直接得分':' · 可直接得分')
    }
 }else tip='还需另一台机器人触球'
 if(k?.reason==='二次触球'&&k.limit-m.wait<1.7)tip='二次触球违例'
 if(k?.reason==='未发入场内'&&k.limit-m.wait<1.7)tip='球未入场 · 交换球权'
 call.querySelector('b').className=team?'redScore':'blueScore'
 for(const [i,t] of [title,tip,seconds].entries()){
    const part=call.children[i]
    if(part.textContent!==t)part.textContent=t
 }
}
export function robotHUD(ui){
 const g=ui.G,s=g.room?.match,screen=node('robotHud')
 if(!s){
    if(!screen.hidden){screen.hidden=true;screen.replaceChildren();node('inGame').classList.remove('robotPlaying','robotReview')}
    return false
 }
 if(!s.hud){
    node('inGame').classList.add('robotPlaying');screen.hidden=false
    node('inGame').classList.toggle('robotReview',!!s.replay)
    if(s.replay){
       screen.innerHTML='<div class="botScore"><b class="blueScore">进球回放</b><em>0.55 ×</em></div><div class="botButtons">'+action('endReview','结束回放')+'</div>'
       s.hud=true
    }else buildHud(g,s)
 }
 if(s.replay)return true
 ui.touch?.update(null)
 const m=s.sim
 let text=''
 if(m){
    const k=m.setPlay,selected=m.players[m.control],has=(k?.taker??m.owner)===m.control
    restartHint(m,!!ui.touch)
    if(!ui.touch){
       const row=screen.querySelector('.botKeyHint')
       const text=k&&!k.team?(k.kind==='kickoff'?'方向键轻推':'方向键瞄准')+'　 E 发球　 F 直塞　 Q 选接球队员　 空格蓄力射门　 Esc 暂停':s.liveHint
       if(row.textContent!==text)row.textContent=text
    }
    change('botGoals',m.score.join('  –  '))
    change('botClock',clock(m.remaining))
    change('botView',s.camera?'跟随':'全场')
    change('botWho','#'+selected.number+'  '+s.home)
    let prompt
    if(has)prompt=(k?'主罚':'持球')+'  →  #'+passTarget(m).number
    else if(k)prompt=k.team?'等待发球':'接应发球'
    else if(m.owner===null)prompt=m.ball.target===selected.id?'接应传球':'争球'
    else prompt=m.players[m.owner].team===1?'防守':'跑位 · 要球'
    change('botState',prompt)
    node('botStamina').style.transform='scaleX('+selected.stamina+')'
    const power=node('botPower')
    power.hidden=m.charge===null
    if(!power.hidden)power.querySelector('i').style.transform='scaleX('+clamp(.13+m.charge/.87,0,1)+')'
    if(ui.touch){
       const el=node('touchActions').querySelector('[data-pad="KeyE"] span')
       const name=k?k.team?'等待':'发球':has?'传球':m.owner!==null&&!m.players[m.owner].team?'要球':'抢断'
       if(el&&el.textContent!==name)el.textContent=name
    }
    if(!k&&m.messageTime>0)text=m.text
    if(s.duel?.m.remotePause)text='好友已暂停 · 等待继续'
 }else{
    change('botGoals',s.scored+' / 5')
    change('botClock','第 '+(s.i+1)+' 球')
    change('botWho','五球挑战')
    change('botState',s.shot?s.status:'瞄准空当')
    node('botStamina').style.transform='scaleX('+(s.history.length/5)+')'
    node('botPower').hidden=true
    if(s.shot?.resolved)text=s.status
 }
 node('botNotice').hidden=!text
 if(text)change('botNotice',text)
 return true
}
