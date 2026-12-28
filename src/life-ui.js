import {gestures} from './life.js'
import {ico as I,keycap as K} from './icons.js'

const icons=[
 'M16 13v9m-5 10 5-10 5 10M16 13l-6 3-3 7m9-10 6 1 4-9M24 2l-2 3m8 1-1 4',
 'M15 13v9m-4 10 4-10 6 10M15 13l-5 2-1 8m6-10 7 1 9-3',
 'M16 13v9m-5 10 5-10 5 10M9 16l-1 6 7-6m8 0 1 6-7-6M6 9l2 2m16 0 2-2',
 'M16 13v9m-6 10 6-10 6 10M16 13l-6 2-6-11m12 9 7 2 4-11',
 'M16 13v9m-6 10 6-10 6 10M16 14l-6-1-1-7 5-4m2 12 6-1 1-7-5-4',
 'M16 13v9M7 32l9-10 9 10M16 13l-6-1-5-9m11 10 6-1 5-9',
 'M16 17l-4 10 10-1-5 6H9m1-11 8-1 8 3m-13-5 7-1 5 1',
 'M16 21v2m-5 9 5-9 5 9M7 14l-1 5 7 2m12-7 1 5-7 2M16 21l-6-3v-7l6 3 6-3v7z'
]
function glyph(j){
   const [x,y]=j===6?[18,11]:j===1?[15,7]:[16,7]
   return `<svg viewBox="0 0 32 35" width="35" height="35" fill="none" stroke="currentColor" stroke-width="2.55" stroke-linecap="round" stroke-linejoin="round"><circle cx="${x}" cy="${y}" r="3.7" stroke="none" fill="currentColor"/><path d="${icons[j]}"/></svg>`
}
const polar=(r,a)=>[r*Math.sin(a)+250,250-r*Math.cos(a)]
const slice=(i)=>{
  const a=i*Math.PI/4,outer=244,inner=122
  const start=a-Math.PI/8+.009,finish=a+Math.PI/8-.009
  return `M${polar(outer,start)}A${outer} ${outer} 0 0 1 ${polar(outer,finish)} L${polar(inner,finish-.006)} A${inner} ${inner} 0 0 0 ${polar(inner,start+.006)} Z`
}
export function actions(ui){
  const g=ui.G,view=g.inPhoto
  ui.pause('wheel')
  const choice=gestures.findIndex(s=>s[0]===(view?g.life.poseForPhoto:g.life.current?.kind))
  ui.gesture=Math.max(0,choice)
  const scene=ui.panel
  scene.innerHTML=`<div class="moves">
    <div class="moveDial">
      <svg viewBox="0 0 500 500" class="pie">${gestures.map((_,i)=>`<path d="${slice(i)}" data-do="gesture:${i}" />`).join('')}</svg>
      ${gestures.map(([,name],i)=>{
         const [x,y]=polar(180,i*Math.PI/4)
         return `<button style="left:${x/5}%;top:${y/5}%" class="moveOpt" aria-label="${name}" data-do="gesture:${i}">${glyph(i)}<span><em>${i+1}</em> ${name}</span></button>`
      }).join('')}
      <div class="dialHub"><small>${view?'合影姿势':'校园动作'}</small><b></b><p></p></div>
    </div>
    <div class="moveFooter">${!view?`<button data-do="toSelfie">${K('X')} 自拍</button><button data-do="skills">${K('K')} 招式</button>`:''}<span>${K('1–8')} 选择</span><button data-do="close">${K('Q')} 收起</button></div>
  </div>`
  const track=e=>{
     const el=e.target.closest('[data-do^="gesture"]')
     if(!el)return
     focusMove(ui,Number(el.dataset.do.split(':')[1]))
  }
  const moves=scene.firstElementChild
  moves.onpointermove=track;moves.onfocusin=track
  focusMove(ui,ui.gesture)
}
function focusMove(ui,i){
  ui.gesture=i=(8+i)%8
  const sel=ui.panel
  for(const e of sel.querySelectorAll('[data-do^="gesture"]'))e.classList.toggle('chosen',e.dataset.do==='gesture:'+i)
  const [kind,name,,hint]=gestures[i]
  const extra=ui.G.life.seat&&['squat','jacks','stretch'].includes(kind)
  sel.querySelector('.dialHub b').textContent=name
  sel.querySelector('.dialHub p').textContent=extra?(ui.G.inPhoto?'需要先退出相机起身':'先起身，再做动作'):hint
}
export function wheelKey(ui,code){
  if(['KeyQ','Escape'].includes(code))ui.close()
  else if(code==='KeyK'&&!ui.G.inPhoto)ui.skills()
  else if(code==='KeyX')ui.handle('toSelfie')
  else if(code==='Enter'||code==='Space')ui.handle('gesture:'+ui.gesture)
  else if(/^Digit[1-8]$/.test(code))ui.handle('gesture:'+(Number(code.at(-1))-1))
  else if(code.startsWith('Arrow'))focusMove(ui,ui.gesture+(['ArrowLeft','ArrowUp'].includes(code)?-1:1))
}
export function move(ui,i){
  const g=ui.G,key=gestures[i]?.[0]
  if(!key)return
  if(g.inPhoto&&g.life.seat&&['squat','jacks','stretch'].includes(key)){
    ui.panel.querySelector('.dialHub p').textContent='请先退出相机起身'
    return
  }
  ui.close()
  g.life.start(key)
}

// Original short readings and a campus orientation quiz. No downloaded pages
// or copyrighted school publications are embedded in the game.
const books=[
 ['春天的慢门','散文','一棵花树，能让赶早课的人多停半分钟。花开满树的那几天，抬起手机，屏幕里全是花。退几步才发现，最喜欢的那张照片里，还有一个骑车从树下经过的人。','等到花瓣落在路面上，树下又有了另一种取景法。把镜头放低，抬高一点角度，让近处的花瓣和远处的楼一起入画。'],
 ['从西门到球场','校本部手记','在北四环校区，从南院西门走进学校，沿着青春广场向东看。人文馆屋顶有一圈留空的格架，阳光从格子里穿过去，西立面的明暗会随着时间变化。','再看广场南边的知行楼。试着从相连的楼座下走过去，回头望一眼。楼间的空隙像一扇取景框，把经过的人、天空和远处的树都装在里面。'],
 ['跑道上的数学','运动观察','在直道上并排跑，大家跑过的距离相同。到了弯道上，如果继续保持并排，外道的人就要多跑一段。','把一圈的两段半圆弯道拼起来，恰好是一个整圆。半径每增加一米，绕完一周就会多跑约六点二八米。'],
 ['看懂一张平面图','空间阅读','读图先找指北针。图纸为了排版，可能把北方画在下方。这时面向纸面，东在左，西在右。','北四环校区的七号教学楼 A 座有一份这样的考场平面图。站在一层南入口面朝北，东侧走廊在你的右手边。']
]
const questions=[
 ['青春广场东侧带顶架的图书馆是哪座馆舍？',['知行楼','人文馆','求是楼'],1,'从青春广场往东看，带有屋顶格架的是人文馆。'],
 ['校本部哪一座建筑有 A、B、C 座和架空连廊？',['体育中心','报告厅','知行楼'],2,'在广场南侧，楼座之间用连廊连接。'],
 ['7A 楼考场图的指北针朝下，图纸左侧朝哪个方向？',['东','西','南'],0,'把图纸旋转半圈，北朝上时，原来的左侧会在右边。'],
 ['去北院找同学，从南院往北走会穿过哪条街？',['北四环东路','怡慧街','育慧北路'],1,'怡慧街位于北院和南院之间。'],
 ['如果操场上一圈的两个半圆半径各增大一米，一圈会多出多长？',['约 3.14 米','约 6.28 米','约 12.56 米'],1,'两段半圆拼起来是一整圈，周长的差就是 2π 米。'],
 ['走出校本部南院南门，门前是哪条主路？',['北四环东路','学院路','外馆斜街'],0,'校园地图上南院紧邻北四环东路。'],
 ['学校校园地图中，哪个校区有南、北两座相对独立的院落？',['工体北路','外馆斜街','垡头'],2,'在游戏中打开垡头校区地图，能看到南北两院各自的教学和生活区。']
]
const close=`<button data-do="close" class="lessonClose" title="关闭" aria-label="关闭">${I('close',22)}</button>`
export function readBook(ui,j,index=j.book??0){
   ui.pause('lesson')
   const [title,category,a,b]=books[index]
   ui.reading=index
   if(ui.bigPrint===undefined&&ui.G.room?.door.directory==='special'&&ui.G.room?.door.page===0)ui.bigPrint=true
   ui.panel.innerHTML=`<div class="lessonCard reader${ui.bigPrint?' bigPrint':''}">${close}
    <section><div class="lessonTop">联大漫游　 /　 自习室　 ·　 0${index+1}</div>
    <h2>${title}</h2><small>${category}　 /　 游戏原创短篇</small>
    <article><p>${a}</p><p>${b}</p></article></section>
    <div class="lessonFoot"><button data-do="bookNext">${I('book',18)} 换一本</button><button data-do="bookSize" aria-pressed="${!!ui.bigPrint}">${ui.bigPrint?'标准字号':'大字阅读'} ${K('B')}</button><button class="inkButton" data-do="holdBook">拿在手里 ${K('E')}</button></div></div>`
}
export function bookSize(ui){
  ui.bigPrint=!ui.bigPrint
  readBook(ui,{},ui.reading)
}
export function nextBook(ui){readBook(ui,{},(ui.reading+1)%books.length)}
export function quiz(ui,reset=true){
  if(reset){
     const start=(ui.round??ui.G.plan.index)%questions.length
     ui.round=start+3
     ui.test={at:0,score:0,deck:[0,1,2].map(i=>questions[(i+start)%questions.length]),answer:null}
  }
  ui.pause('lesson')
  const q=ui.test
  const over=q.at>=q.deck.length
  const [title,choices,which,hint]=q.deck[q.at]||[]
  const solved=q.answer!==null
  ui.panel.innerHTML=`<div class="lessonCard blackboard">${close}
    <div class="lessonTop">随堂小测　　 /　　 ${over?'本次成绩':'第 '+(q.at+1)+' 题　·　共 3 题'}</div>
    ${over?`<h2>答对 ${q.score} / 3 题</h2><p>${q.score===3?'全部答对，恭喜下课！':'去校园里走走，留心观察地图上的线索吧。'}</p>
     <div class="lessonFoot"><button data-do="quizAgain">再来一组</button><button class="action primary" data-do="close">下课 ${K('Esc')}</button></div>`:
     `<h2>${title}</h2><div class="answers">${choices.map((v,i)=>`<button ${solved?'disabled':''} data-do="answer:${i}" class="${!solved?'':which===i?'good':q.answer===i?'bad':''}">${K(String(i+1))}${v}</button>`).join('')}</div>
     <div class="lessonFoot">${solved?`<p>${hint}</p><button data-do="quizNext" class="action primary">${q.at===2?'看成绩':'下一题'} ${K('E')}</button>`:'按数字键或点击作答'}</div>`}
  </div>`
}
export function answer(ui,i){
  const q=ui.test
  if(!q||q.at>=3||q.answer!==null||i<0||i>2)return
  q.answer=i
  if(q.deck[q.at][2]===i){q.score++;ui.G.audio.success()}
  quiz(ui,false)
}
export function lessonKey(ui,code){
  if(code==='Escape'){ui.close();return}
  const ok=['KeyE','Enter','Space'].includes(code)
  if(ui.panel.querySelector('.reader')){
     if(code==='KeyB')bookSize(ui)
     else if(ok)ui.handle('holdBook')
     else if(code==='ArrowRight'||code==='KeyD')nextBook(ui)
  }else if(ui.panel.querySelector('.blackboard')){
     if(ok&&ui.test.at>=3)ui.close()
     else if(ok&&ui.test.answer!==null)ui.handle('quizNext')
     else if(/^Digit[1-3]$/.test(code))answer(ui,Number(code.at(-1))-1)
  }else if(ui.panel.querySelector('.levelList')&&/^Digit[1-5]$/.test(code))ui.handle('floor:'+code.slice(-1))
}
export function floors(ui,station){
  const g=ui.G
  ui.stair=station
  ui.pause('lesson')
  ui.panel.innerHTML=`<div class="lessonCard landing">${close}<div class="lessonTop">北四环　 /　 教学楼 7A 座</div><h2>前往哪一层？</h2>
   <div class="levelList">${[1,2,3,4,5].map(f=>`<button class="${f===g.room.floor?'active':''}" data-do="floor:${f}"><b>${f}</b><span>${f===g.room.floor?'所在楼层':'层'}</span></button>`).join('')}</div>
   <p>楼层和门牌顺序依照学校 2026 年 12 月公布的考场图。图示范围为一至五层，室内陈设为游戏演示。</p>
   <div class="lessonFoot"><button data-do="roomExit">返回室外</button><span>${K('1–5')} 选楼层</span></div></div>`
}
