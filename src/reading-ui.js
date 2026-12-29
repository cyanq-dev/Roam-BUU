import {newChain,selectWord,newTiles,touchTile} from './reading-play.js'
import {ico as I,keycap as K} from './icons.js'
import {CAMPUSES} from './places.js'
const button=(name,text,attr='')=>`<button type="button" data-do="study:${name}" ${attr}>${text}</button>`
const close=`<button class="lessonClose" data-do="close" title="回到书屋 · Esc" aria-label="回到书屋">${I('close',20)}</button>`
const books=`<div class="studyStamp">${I('book',18)}<span>知行书屋</span><small>阅 · 心畅读</small></div>`
const main=x=>button('new',x+K('R'),'class="studyMain"')
const foot=()=>`<button data-do="close">回到书屋 ${K('Esc')}</button>`

function displayChain(ui){
 const v=ui.play,q=v.line.at(-1),n=v.line.length-1
 const used=new Set(v.used)
 const hidden=Array.from({length:6-n},(_,i)=>`<span class="pending">${n+i+1}</span>`)
 const mark=v.over?'接龙完成':v.error>=0?'再试一次':'首尾相接'
 const hint=v.over?(v.misses?'本轮最长连对 '+v.best+' 个':'一气呵成，六次全对！'):v.error>=0?
    '“'+v.words[v.error]+'”从“'+v.words[v.error][0]+'”开始，找一张以“'+q.at(-1)+'”开头的词卡。':'选一个以“'+q.at(-1)+'”开头的成语。'
 ui.panel.innerHTML=`<div class="studyGame idiomGame">${close}${books}
   <div class="studyTitle"><h2>成语接龙</h2><p>${mark}　 <strong>${n} / 6</strong></p></div>
   <div class="idiomPaper">
      <div class="idiomTrail">${v.line.slice(0,-1).map(k=>'<span>'+k+'</span>').concat(hidden).join('')}</div>
      <h3>${q.slice(0,3)}<em>${q.at(-1)}</em></h3>
      <div class="idiomHint" aria-live="polite">${hint}</div>
   </div>
   ${v.over?`<div class="studySolved">${I('check',20)}<span>本次连对 ${v.best} 个　　最佳连对 ${ui.G.catalog.records['bsh:chain']} 个</span></div>`:
    `<div class="idiomDeck">${v.words.map((word,i)=>button('i'+i,K(String(i+1))+word,
      used.has(i)?'disabled':v.error===i?'class="incorrect"':'' )).join('')}</div>`}
   <div class="studyActions"><span>${v.over?foot():'点击词卡或按 '+K('1–8')+'　 /　 当前连对 '+v.streak+' 个'}</span>${main(v.over?'再接一组':'换一组')}</div>
 </div>`
}

function imageSource(ui,i){
  const rows=ui.G.album.rows
  if(i<8)return {label:CAMPUSES[i].name+'校区',url:window.PLACES[i]}
  const pic=rows[i-8]
  return {label:'我的相册 · '+CAMPUSES[pic.campus].name+' '+(i-7),url:ui.url(pic)}
}
function displayPuzzle(ui){
 const v=ui.play
 const src=imageSource(ui,v.source)
 ui.panel.innerHTML=`<div class="studyGame puzzleGame">${books}${close}
    <div class="studyTitle"><h2>校园拼图</h2><div class="puzzleNav">
      ${button('prev',I('arrow',16),'aria-label="上一张" title="上一张 · A"')}<span>${src.label}</span>
      ${button('next',I('arrow',16),'aria-label="下一张" title="下一张 · D"')}
    </div></div>
    <div class="puzzleBody">
      <div class="tileGrid" aria-label="拼图，方向键选择位置，空格选择或交换"></div>
      <div class="tileSide">
        <div class="tileOriginal"><img alt="完整的拼图参考画面"></div>
        <div class="tileScores"><div><span>已归位</span><strong class="matchCount"></strong></div><div><span>交换次数</span><strong class="moveCount"></strong></div></div>
        <p class="puzzleFeedback" aria-live="polite"></p>
        ${button('preview','查看原图 '+K('H'),'class="showOriginal"')}
      </div>
    </div>
    <div class="studyActions"><div class="puzzleFoot">方向键移动　${K('空格')} 选择　${K('A / D')} 换图</div>${main('重新打乱')}</div>
 </div>`
 const pic=ui.panel.querySelector('.tileOriginal img'),grid=ui.panel.querySelector('.tileGrid')
 pic.src=src.url
 pic.onload=()=>{
    if(pic.naturalHeight&&pic.naturalWidth)grid.style.setProperty('--ratio',String(Math.max(.75,Math.min(2.35,pic.naturalWidth/pic.naturalHeight))))
 }
 for(let id=0;id<12;id++){
    const tile=document.createElement('button')
    tile.dataset.do='study:p'+id
    tile.style.backgroundImage='url("'+src.url+'")'
    tile.style.backgroundPosition=(id%4)*(100/3)+'% '+Math.floor(id/4)*50+'%'
    tile.ondragstart=e=>e.preventDefault()
    grid.append(tile)
 }
 paintPuzzle(ui)
}
function paintPuzzle(ui){
 const v=ui.play,el=k=>ui.panel.querySelector(k),board=el('.tileGrid')
 const correct=v.tiles.filter((id,j)=>id===j).length
 board.classList.toggle('together',v.over||v.preview)
 board.classList.toggle('picked',v.picked>=0&&!v.preview)
 for(let id=0;id<v.tiles.length;id++){
    const tile=board.children[id],k=v.preview?id:v.tiles.indexOf(id)
    tile.style.transform='translate('+(k%4)*100+'%,'+Math.floor(k/4)*100+'%)'
    tile.dataset.do='study:p'+k
    tile.setAttribute('aria-label','第 '+(Math.floor(k/4)+1)+' 行第 '+(k%4+1)+' 列'+(id===k?'，已归位':''))
    tile.setAttribute('aria-pressed',String(k===v.picked))
    tile.className=(k===v.focus?'focusTile ':'')+(k===v.picked?'raised ':'')+(k===id?'tileCorrect':'')
 }
 el('.matchCount').textContent=correct+' / 12'
 el('.moveCount').textContent=v.steps
 const btn=el('.showOriginal')
 btn.innerHTML=v.over?'回到书屋 '+K('Esc'):v.preview?'继续拼图 '+K('H'):'查看原图 '+K('H')
 el('.puzzleFeedback').textContent=v.over?
    (v.least===v.steps?'恰好用了最少步数！':'拼好了！')+' 本局最少可用 '+v.least+' 步。':
    v.preview?'这是完整的照片。按 H 回到刚才的排列。':v.picked===-1?'点选两块即可交换。小圆点标出已归位的图块。':'选中另一块来交换。再点一次原位可以取消。'
 if(v.over)el('.puzzleFoot').textContent='本局 '+v.steps+' 步　·　最少 '+v.least+' 步　·　完成 '+ui.G.catalog.records['bsh:tiles']+' 张'
}
function complete(ui,key){
 const g=ui.G,c=g.catalog.records
 if(key==='tiles')c['bsh:tiles']=Math.min((c['bsh:tiles']||0)+1,1000000)
 else c['bsh:chain']=Math.max(c['bsh:chain']||0,ui.play.best)
 g.book.save()
 g.audio.success()
}
export function playStudy(ui,kind,source){
 ui.pause('study')
 if(kind==='chain'){
    const round=ui.chapter||0
    ui.chapter=round+1
    ui.play=newChain(round);displayChain(ui)
 }else{
    const n=8+ui.G.album.rows.length
    const which=source??(n>8?8:0)
    ui.play=newTiles((which+n)%n)
    displayPuzzle(ui)
 }
}
export function playSelect(ui,id){
 if(ui.G.panel!=='study')return
 const v=ui.play
 if(id==='new')return playStudy(ui,v.type,v.source)
 if(v.type==='chain'){
    if(!/^i[0-7]$/.test(id)||v.over)return
    const ok=selectWord(v,Number(id.slice(1)))
    if(v.over)complete(ui,'chain')
    else if(ok)ui.G.audio.noise(1108,.089,.11)
    displayChain(ui)
    return
 }
 if(id==='next'||id==='prev')return playStudy(ui,'tiles',v.source+(id==='prev'?-1:1))
 if(v.over){
    if(id==='preview')ui.close()
    return
 }
 if(id==='preview')v.preview=!v.preview
 else if(/^p\d+$/.test(id)){
    touchTile(v,Number(id.slice(1)))
    if(v.over)complete(ui,'tiles')
 }
 paintPuzzle(ui)
}
export function studyKey(ui,code){
 const v=ui.play
 if(code==='Escape')return ui.close()
 if(code==='KeyR')return playSelect(ui,'new')
 if(v.type==='chain'){
    if(/^Digit[1-8]$/.test(code))playSelect(ui,'i'+(Number(code.at(-1))-1))
    else if(v.over&&code==='Enter')playSelect(ui,'new')
    return
 }
 if(code==='KeyA'||code==='KeyD')return playSelect(ui,code==='KeyA'?'prev':'next')
 if(v.over&&code==='Enter')return playSelect(ui,'new')
 if(code==='KeyH')return playSelect(ui,'preview')
 if(v.preview||v.over)return
 if(code==='Space'||code==='Enter')return playSelect(ui,'p'+v.focus)
 if(code.startsWith('Arrow')){
    const i=v.focus
    if(code==='ArrowLeft'||code==='ArrowRight')v.focus=i-i%4+(i+(code==='ArrowLeft'?3:1))%4
    else v.focus=(i+(code==='ArrowUp'?8:4))%12
    paintPuzzle(ui)
 }
}

