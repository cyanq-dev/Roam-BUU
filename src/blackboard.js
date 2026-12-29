import {surfacePoint} from './viewport.js'
import * as T from 'three'
import {canvasTexture,planeGeo} from './geometry.js'
import {ico as I,keycap as K} from './icons.js'
import {clamp} from './math.js'

// Store strokes, not screenshots. Room keys live only in this tab, and
// aren't shared with the progress file, the photo album or the network.
const boards=new Map()
const colors=['#ffffea','#ffdb71','#ff9999','#80e4fb']
const paper='#123c36'
function stroke(ctx,a){
 if(a.type==='empty'){
    ctx.fillStyle=paper;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);return
 }
 const points=a.points
 ctx.lineCap='round'
 ctx.lineJoin='round'
 ctx.strokeStyle=a.color
 ctx.lineWidth=a.width
 ctx.beginPath()
 ctx.moveTo(points[0],points[1])
 if(points.length===2)ctx.lineTo(points[0]+.01,points[1]+.01)
 for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
 ctx.stroke()
}
function repaint(b){
 const {past}=b.state
 const ctx=b.map.image.getContext('2d')
 stroke(ctx,{type:'empty'})
 if(!past.length){
    ctx.fillStyle='#e9ede1';ctx.textAlign='center'
    const h=ctx.canvas.height,w=ctx.canvas.width
    ctx.font='600 '+Math.round(h*.193)+'px KaiTi,STKaiti,serif'
    ctx.fillText('学 以 致 用',w/2,h*.437)
    ctx.fillStyle='#f5e9af'
    ctx.font='400 '+Math.round(h*.078)+'px "Microsoft YaHei"'
    ctx.fillText('靠近黑板按 E 写字',w/2,h*.726)
 }else for(const a of past)stroke(ctx,a)
 b.map.needsUpdate=true
}
export function installBoard(g,name,x,y,z,w,h,point){
 const b={state:boards.get(name)||{past:[],future:[],color:0,width:6},name}
 boards.set(name,b.state)
 b.map=g.own(canvasTexture(1536,Math.round(1536*h/w),()=>{}))
 repaint(b)
 const material=g.own(new T.MeshBasicMaterial({map:b.map,toneMapped:false}))
 g.simple(planeGeo,material,x,y,z,0,false).scale.set(w,h,1)
 g.board=b
 g.stations.push({...point,kind:'write',label:'在黑板上写字'})
}
function commit(b,a){
 const s=b.state
 s.past.push(a)
 s.future=[]
 repaint(b)
}
function updatePanel(ui){
 const b=ui.G.room?.g.board
 if(!b||ui.G.panel!=='board')return
 const s=b.state
 const btns=['white','yellow','pink','blue','eraser']
 for(const [i,name] of btns.entries()){
    const active=i===s.color
    const el=ui.panel.querySelector('[data-do="board:'+name+'"]')
    el.classList.toggle('isActive',active)
    el.setAttribute('aria-pressed',String(active))
 }
 for(const [k,stack] of [['undo',s.past],['redo',s.future],['clear',s.past]]){
    ui.panel.querySelector('[data-do="board:'+k+'"]').disabled=stack.length===0
 }
}
export function boardAction(ui,id){
 const b=ui.G.room?.g.board
 if(!b||ui.G.panel!=='board')return
 const s=b.state
 if(id==='undo'&&s.past.length)s.future.push(s.past.pop())
 else if(id==='redo'&&s.future.length)s.past.push(s.future.pop())
 else if(id==='clear'&&s.past.length)commit(b,{type:'empty'})
 else if(id==='thick')s.width=s.width===6?12:6
 else if(['white','yellow','pink','blue','eraser'].includes(id))s.color=['white','yellow','pink','blue','eraser'].indexOf(id)
 ui.panel.querySelector('[data-do="board:thick"]').textContent=s.width===6?'细笔':'粗笔'
 repaint(b)
 updatePanel(ui)
}
export function boardKey(ui,code){
 if(code==='Escape'||code==='Enter'||code==='KeyE')return ui.close()
 const id=({Digit1:'white',Digit2:'yellow',Digit3:'pink',Digit4:'blue',Digit5:'eraser',KeyZ:'undo',KeyY:'redo',KeyB:'thick'})[code]
 if(id)boardAction(ui,id)
}
export function write(ui){
 const b=ui.G.room.g.board
 if(!b)return
 const v=b.state
 ui.pause('board')
 const button=(id,txt)=>`<button data-do="board:${id}">${txt}</button>`
 ui.panel.innerHTML=`<section class="boardFrame">
    <header><div><small>课堂板书</small><strong>${b.name}</strong></div>
      <button class="boardDone" data-do="close">${I('check',16)}回到教室 ${K('E')}</button></header>
    <div class="blackSurface"></div>
    <div class="chalkTray">
      <div class="chalks">${['white','yellow','pink','blue'].map((k,i)=>`<button aria-label="${'白黄粉蓝'[i]}色粉笔" title="${'白黄粉蓝'[i]}色 · ${i+1}" data-do="board:${k}"><i style="background:${colors[i]}"></i></button>`).join('')}
      ${button('thick',v.width===6?'细笔':'粗笔')}${button('eraser','板擦 '+K('5'))}</div>
      <div>${button('undo','撤销 '+K('Z'))}${button('redo','重做 '+K('Y'))}${button('clear','清空')}</div>
    </div>
    <p>按住左键写画，右键擦除　·　1–4 换色，B 换粗细　·　板书只保留在当前页面，退出板书可按 P 拍照</p>
  </section>`
 const c=b.map.image,ctx=c.getContext('2d')
 c.setAttribute('aria-label','可使用鼠标或触控笔书写的黑板')
 ui.panel.querySelector('.blackSurface').appendChild(c)
 updatePanel(ui)
 let active=null,a=null
 const addPoint=e=>{
    const r=surfacePoint(e,c)
    const x=clamp(Math.round(r.x*c.width/r.width),0,c.width)
    const y=clamp(Math.round(r.y*c.height/r.height),0,c.height)
    const q=a.points,L=q.length
    if(!L&&v.past.length===0)stroke(ctx,{type:'empty'})
    if(L&&q[L-2]===x&&q[L-1]===y)return
    q.push(x,y)
    stroke(ctx,{...a,points:q.slice(-4)})
    b.map.needsUpdate=true
 }
 c.oncontextmenu=e=>e.preventDefault()
 c.onpointerdown=e=>{
    if(active!==null||(e.button!==0&&e.button!==2))return
    c.setPointerCapture(e.pointerId)
    const eraser=e.button===2||v.color===4
    active=e.pointerId
    a={width:eraser?57:v.width,color:eraser?paper:colors[v.color],points:[]}
    addPoint(e)
 }
 c.onpointermove=e=>{
    if(active!==e.pointerId)return
    for(const pt of e.getCoalescedEvents?.()||[])addPoint(pt)
    addPoint(e)
 }
 const finish=e=>{
    if(e&&active!==e.pointerId||!a)return
    active=null
    commit(b,a)
    a=null
    updatePanel(ui)
 }
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=finish
 ui.endBoard=()=>{
    finish()
    c.onpointerdown=c.onpointermove=c.onpointerup=c.onpointercancel=c.onlostpointercapture=c.oncontextmenu=null
 }
}
