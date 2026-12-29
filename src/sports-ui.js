import {ico as I,keycap as K} from './icons.js'
import {modes,trackKey,sportPoints} from './sports-plan.js'
import {challengeHUD} from './challenge-ui.js'
import {racingBike,rideModes} from './bike-battle.js'
import {CAMPUSES} from './places.js'
import {dist,formatTime,clamp} from './math.js'
const sports=[
   ['track','操场竞速','flag','RACE'],
   ['shootout','五球点射','soccer','FOOTBALL'],
   ['badminton','羽毛球单打','racket','BADMINTON']
]
const selector=(act,value,label,active,icon='')=>'<button data-do="'+act+':'+value+'" aria-pressed="'+!!active+'">'+(icon?I(icon,18):'')+label+'</button>'
const nearIndex=(list,p)=>list.reduce((i,s,k)=>dist(s.start||s,p)<dist(list[i].start||list[i],p)?k:i,0)
const formatRecord=(n,fn)=>n==null?'暂无纪录':fn(n)
const campusPitches=[0,1,4,6,7]
function record(icon,label,value){
 return '<div class="sportsRecord">'+I(icon,18)+'<span>'+label+'</span><strong>'+value+'</strong></div>'
}
export function openSports(ui,kind,venue){
 const g=ui.G,{courses,courts}=g.world.sports,prev=g.sport?.challenge?null:g.sport?.retry
 ui.pause('sports')
 const p=g.room?.prev||g.player
 const same=(!kind&&prev)||kind===prev?.kind
 ui.eventPick={kind:kind||prev?.kind||'track',mode:g.player.ride?.type||'foot',
   difficulty:prev?.kind==='track'&&racingBike(prev.mode)?prev.difficulty:g.rideDifficulty||'duel',
   track:kind==='track'&&venue!=null?venue:same&&prev?.kind==='track'?prev.venue:nearIndex(courses,p),
   badminton:kind==='badminton'&&venue!=null?venue:same&&prev?.kind==='badminton'?prev.venue:nearIndex(courts,p),
   shootout:0,campus:g.world.pitches.length?g.plan.index:0}
 ui.panel.innerHTML='<section class="sportsDesk"><header><div class="sportsHeading">'+I('flag',25)+'<h1>校园运动场</h1><span>'+g.plan.name+'校区</span></div>'+
   '<button class="robotTravel" data-do="robot:travel">'+I('soccer',18)+'机器人足球'+I('next',15)+'</button>'+
   '<button data-do="close" class="sportsClose" aria-label="关闭运动场">'+I('close',21)+'</button></header>'+
   '<div class="sportsBody"><nav class="sportsTabs">'+sports.map(([id,title,icon,sub],i)=>
     '<button data-do="sportTab:'+id+'">'+I(icon,32)+'<span><small>0'+(i+1)+'　'+sub+'</small><b>'+title+'</b></span>'+I('next',17)+'</button>').join('')+
   '</nav><div id="eventSheet"></div></div></section>'
 fill(ui)
}
function fill(ui){
 const g=ui.G,p=g.plan,{courses,courts}=g.world.sports,d=ui.eventPick,r=g.catalog.records
 const touch=ui.touch
 let detail='',rules='',summary='',title='',label='开始比赛',info='',place=true
 const current=d.kind,away=current==='shootout'&&!g.world.pitches.length
 for(const tab of ui.panel.querySelectorAll('.sportsTabs button')){
    tab.setAttribute('aria-pressed',String(tab.dataset.do==='sportTab:'+current))
 }
 const picks=(list,key='venue')=>'<div class="sportsPicks '+key+'">'+list.map(([id,word,icon])=>selector('sport'+key,id,word,d[key==='venue'?current:key]===id,icon)).join('')+'</div>'
 if(current==='track'){
    const c=courses[d.track],mode=modes.find(t=>t.id===d.mode)
    title=c.name
    info=(c.oval?'环跑一圈':'直道冲刺')+'　·　约 '+Math.round(c.length)+' 米'
    if(courses.length>1)detail+=picks(courses.map((c,k)=>[k,c.name]))
    detail+=picks(modes.map(m=>[m.id,m.label,m.icon]),'mode')
    const bike=racingBike(d.mode)
    const level=rideModes.find(m=>m.id===d.difficulty)
    if(bike)detail+=picks(rideModes.map(m=>[m.id,m.label]),'difficulty')
    const score=r[trackKey(p,d.track,d.mode,d.difficulty)]
    summary=record('timer',mode.label+(bike?' · '+level.label:'')+'最佳',formatRecord(score,formatTime))
    rules=touch?'按住前进或上推摇杆，左右换道。按住闪电键提速，冲过青色箭头补充能量。':'按住 W 前进，A / D 换道，Shift 提速，S 减速。自动跟随弯道，踩过青色箭头补充能量。'
    if(d.mode==='car')info+='　·　计时影车　120 km/h'
    if(bike){
       info+='　·　'+level.tip
       if(d.difficulty!=='classic')rules=touch?'推摇杆换道，按闪电提速。看到来袭提示，点同侧踹键反击。跟车可以回能。':'W 前进，A / D 换道，Shift 提速。Q 左踹，E 右踹。看到来袭提示，按同侧键反击。跟车回能。'
    }
    label=g.player.ride?.type===d.mode?'驾驶当前载具参赛':'到起点参赛'
 }else if(current==='shootout'){
    title=away?'选择足球场':p.name+'足球场'
    info=away?'本校区没有已标注的足球场，选择下方校区直接参赛。':'五次射门　·　门将扑救'
    if(away)detail+=picks(campusPitches.map(i=>[i,CAMPUSES[i].name]),'campus')
    const campus=CAMPUSES[d.campus]
    summary=record('soccer',campus.name+'最佳',formatRecord(r[campus.id+':shootout'],v=>v+' / 5'))
    rules=touch?'左摇杆或滑动画面瞄准，按住蓄力，指针到金色区松开。注意门将站位。':'移动鼠标或用 WASD 瞄准，按住左键或空格，指针到金色区松开。注意门将站位。'
    label=away?'去'+campus.name+'点射':'开始点射'
    place=!away
 }else{
    const c=courts[d.badminton]
    title=c.native?'北院小操场':'临时羽毛球场'
    info=c.native?'选择场地　·　先得 5 分获胜':'在现有球场铺设临时场地　·　先得 5 分获胜'
    if(courts.length>1)detail+=picks(courts.map((_,i)=>[i,(i+1)+' 号']))
    summary=record('trophy','获胜 '+(r[p.id+':shuttleWins']||0)+' 场','最长 '+(r[p.id+':rally']||0)+' 拍')
    rules=touch?'点挥拍发球。松开摇杆会自动跑位，绿圈亮时挥拍或吊球，高球可扣杀。':'空格发球或高远球，E 吊球，Q 扣杀。WASD 移动，松开自动跑位，绿圈亮时击球。'
    label='上场单打'
 }
 const busy=g.sport||g.hoops||g.race||g.job||g.push
 const action=(action,text,main)=>'<button class="action '+(main?'primary':'')+'" data-do="'+action+'">'+text+I(main?'arrow':'pin',17)+'</button>'
 const box=document.getElementById('eventSheet')
 box.innerHTML='<div><h2>'+title+'</h2><p>'+info+'</p></div>'+detail+'<p class="rules">'+rules+'</p>'+summary+
    '<div class="sportsLaunch">'+(busy?action('cancelAct','结束当前活动',false):place?action('toField','去场边',false):'')+action('startSport',label,true)+'</div>'
}
export function pickSport(ui,code,id){
 if(ui.G.panel!=='sports')return
 const d=ui.eventPick
 if(code==='sportTab')d.kind=id
 else if(code==='sportvenue')d[d.kind]=Number(id)
 else if(code==='sportmode')d.mode=id
 else if(code==='sportdifficulty'&&rideModes.some(m=>m.id===id))d.difficulty=id
 else if(code==='sportcampus')d.campus=Number(id)
 fill(ui)
}
export function sportsKey(ui,code){
 if(code==='Digit0'||code==='Numpad0'){ui.challenges();return}
  if(code==='Digit4'){ui.handle('robot:travel');return}
 if(code==='Escape'||code==='KeyO'){ui.close();return}
 if(code==='Enter'){void launchSport(ui);return}
 const n=sports.findIndex(t=>t[0]===ui.eventPick.kind)
 const dir={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1}[code]
 if(dir)pickSport(ui,'sportTab',sports[(n+dir+sports.length)%sports.length][0])
 else if(/^Digit[1-3]$/.test(code))pickSport(ui,'sportTab',sports[Number(code.slice(-1))-1][0])
}
export async function launchSport(ui,visit=false){
 const g=ui.G,d=ui.eventPick
 if(g.panel!=='sports'||g.busy)return
 const kind=d.kind,venue=d[kind]
 if(g.duo?.connected&&!visit){
    g.duo.propose({kind,venue,campus:kind==='shootout'?d.campus:g.plan.index,mode:d.mode,difficulty:d.difficulty})
    return
 }
 if(kind==='shootout'&&d.campus!==g.plan.index){
    await g.visit(d.campus)
    if(d.campus!==g.plan.index)return
 }
 if(visit){
    const pt=sportPoints(g.world).find(p=>p.sport===kind&&p.venue===venue)
    if(pt)g.fastTravel(pt)
    return
 }
 if(kind==='track'&&racingBike(d.mode))g.rideDifficulty=d.difficulty
 g.startSport({kind,venue,mode:d.mode,difficulty:d.difficulty})
}
const digits=n=>String(n).padStart(2,'0')
const paint=(id,value)=>{
 const node=document.getElementById(id)
 if(node.textContent!==value)node.textContent=value
}
export function eventHUD(ui){
 const el=document.getElementById('sportHUD'),g=ui.G,s=g.sport
 if(!s){
    if(ui.currentMatch){
       ui.currentMatch=null;el.hidden=true;el.replaceChildren()
       document.getElementById('inGame').classList.remove('withSport','bikeDuel','challengePlaying')
    }
    return
 }
 if(s.challenge){challengeHUD(ui,s,el);return}
 const track=s.kind==='track',shot=s.kind==='shootout',touch=!!ui.touch
 if(ui.currentMatch!==s){
    document.getElementById('inGame').classList.remove('challengePlaying')
    ui.currentMatch=s
    el.hidden=false;el.className='board-'+s.kind
    document.getElementById('inGame').classList.add('withSport')
    const meter=track?'<div class="runLine"><i id="runProgress"></i><i id="runnerA"></i><i id="runnerB"></i><b id="paceDot"></b></div>':
     shot?'<div id="goalDots">'+Array.from({length:5},()=>'<i></i>').join('')+'</div>':''
    const power=track?'<div id="boostBar"><i></i></div>':shot?'<div id="kickBar"><i></i><b></b></div>':''
    let guide=track?'W 前进　A / D 换道　Shift 提速　S 减速':shot?'移动鼠标瞄准　按住左键或空格蓄力':'WASD 移动　空格挥拍　E 吊球　Q 扣杀'
    const duel=!!s.sim?.battle
    document.getElementById('inGame').classList.toggle('bikeDuel',duel)
    if(duel)guide='W 前进　A / D 换道　Shift 提速　Q 左踹　E 右踹　S 刹车'
    el.innerHTML='<div class="sportScore"><span id="scoreLeft"></span><b id="scoreMain"></b><span id="scoreRight"></span>'+meter+'</div>'+
      (duel?'<div id="rideSignal" hidden><span></span><i></i></div>':'')+
      '<div class="sportFeed">'+power+'<div id="sportsHint"></div></div>'+
      (touch?'':'<div class="eventKeys">'+guide+'　'+(g.duo?.match?K('Esc')+' 双人暂停':K('R')+' 重试　'+K('Esc')+' 退出')+'</div>')
 }
 const hint=document.getElementById('sportsHint')
 if(track){
    const a=s.sim,c=s.course
    paint('scoreLeft','第 '+a.rank+' 名')
    paint('scoreMain',formatTime(Math.max(0,a.elapsed+1e-8)))
    paint('scoreRight',(a.mode.id==='car'?Math.round(a.speed*3.6)+' km/h · ':'')+Math.ceil(c.length-a.metres)+' m')
    const pct=a.metres/c.length*100+'%'
    document.getElementById('runProgress').style.width=pct
    document.getElementById('paceDot').style.left=pct
    for(const [i,r] of a.rivals.entries())document.getElementById(i?'runnerB':'runnerA').style.left=Math.max(0,r.m)/c.length*100+'%'
    const bar=document.getElementById('boostBar')
    bar.firstChild.style.transform='scaleX('+a.energy.toFixed(3)+')'
    bar.classList.toggle('active',a.boosting)
    const boost=a.elapsed-a.flash<.79
    hint.classList.toggle('live',boost)
    if(a.battle){
       const b=a.battle,warning=b.alert,hero=b.riders[0],signal=document.getElementById('rideSignal')
       const notice=b.noticeUntil>a.elapsed?b.notice:''
       const left=warning?.side===-1
       const side=left?'左':'右',key=touch?side+'踹':left?'Q':'E'
       signal.hidden=!warning||a.finished
       if(warning){
          signal.classList.toggle('fromLeft',left)
          signal.firstChild.textContent=side+'侧来袭　'+(hero.cool?'换道躲闪':key+' 反击')
          signal.lastChild.style.transform='scaleX('+Math.min(1,warning.ratio)+')'
       }
       for(const [i,code] of ['KeyQ','KeyE'].entries()){
          const btn=touch&&document.querySelector('#touchActions [data-pad="'+code+'"]')
          if(btn){
             btn.classList.toggle('returnKick',!!warning&&left===(i===0)&&!hero.cool)
             btn.classList.toggle('reloading',!!hero.cool)
          }
       }
       hint.classList.toggle('live',!!notice||boost||b.drafting)
       hint.classList.toggle('knock',!!hero.stun)
       paint('sportsHint',a.finished?'冲线！':a.elapsed<0?s.modeName+' · 同侧反击':notice||
         (boost?'加速带 · 回能 24%':b.drafting?'跟车回能':a.speed<.1?(touch?'上推摇杆前进':'按住 W 前进'):hero.cool?'收腿 '+hero.cool.toFixed(1)+' s':
           '命中 '+hero.hits+'　反击 '+hero.counters))
    }else paint('sportsHint',a.finished?'冲线！':boost?'能量补充 +24%':a.speed<.1?(touch?'按住前进 · 左右换道':'按住 W 起跑'):a.cool>0?'提速冷却中':(a.boosting?'正在提速':'加速带 '+a.hits+' / '+a.pads.length))
 }else if(shot){
    const a=s.series
    paint('scoreLeft','第 '+a.attempt+' / 5 球')
    paint('scoreMain',digits(a.points))
    paint('scoreRight','进球')
    const dots=document.getElementById('goalDots')
    for(const [i,d] of Array.from(dots.children).entries())d.className=a.history[i]?(a.history[i]==='goal'?'made':'miss'):i+1===a.attempt?'next':''
    const bar=document.getElementById('kickBar')
    bar.lastChild.style.left=clamp(a.power,0,1)*100+'%'
    bar.hidden=a.phase!=='aim'&&a.phase!=='hold'
    hint.classList.toggle('live',a.message==='进球！')
    paint('sportsHint',a.message||(a.phase==='hold'?'金色区域松开':a.phase==='aim'?(touch?'滑动瞄准 · 按住蓄力':'观察门将，瞄准空当'):'射门'))
 }else{
    const m=s.match
    paint('scoreLeft','你　'+m.you)
    paint('scoreMain',m.rally+' 拍')
    paint('scoreRight',m.them+'　对手')
    hint.classList.toggle('live',m.canHit)
    const serve=m.server===1?(touch?'点「挥拍」发球':'按空格发球'):'对方发球'
    const play=m.canHit?(m.canSmash?'高球 · 可扣杀':'现在挥拍'):m.incoming?'准备接球':'对方回合'
    paint('sportsHint',m.message||(m.phase==='serve'?serve:play))
 }
}
