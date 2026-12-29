// Fullscreen needs a real user gesture on normal file: origins. Keep it
// separate from pointer lock so movement keys and HUD clicks retain focus.
// Esc and F11 are always the browser's and are never used for auto-entry.
import {lockLandscape,screenBox} from './viewport.js'
const root=document.documentElement
const mode=matchMedia('(display-mode: fullscreen)')
export const desktop=window.buuDesktop&&window.chrome?.webview
const native=()=>!document.fullscreenElement&&mode.matches
let tried=false,entering=false
let ui=null
const label=()=>desktop?(window.buuDesktop.full?'切到窗口':'切到全屏'):document.fullscreenElement?'退出全屏':native()?'全屏中 · F11':'进入全屏'
function sync(){
  if(desktop||document.fullscreenElement||native())tried=true
  document.getElementById('autoFull').hidden=tried
  const b=document.querySelector('#panels [data-do="full"]')
  if(b){
    const value=label()
    b.title=value
    b.setAttribute('aria-label',value)
    if(b.lastChild?.nodeType===3)b.lastChild.nodeValue=value
  }
}
function fallback(){
  if(screenBox.touch){lockLandscape();return}
  ui?.toast('可按 F11 切换全屏','浏览器未允许网页全屏，游戏仍可正常操作')
}
async function enter(){
  tried=true
  if(entering||document.fullscreenElement||native())return
  sync()
  if(!root.requestFullscreen||document.fullscreenEnabled===false){fallback();return}
  entering=true
  try{
    await root.requestFullscreen({navigationUI:'hide'})
    lockLandscape()
  }catch{fallback()}
  finally{entering=false;sync()}
}
export function toggleDisplay(){
  if(desktop){desktop.postMessage('screen');return}
  tried=true
  if(document.fullscreenElement){
    document.exitFullscreen().catch(fallback)
  }else if(native())ui?.toast('按 F11 可退出浏览器全屏')
  else void enter()
}
export function displayLabel(){return label()}
export function attachUI(instance){ui=instance}
export function installDisplay(){
  if(desktop){
    desktop.addEventListener('message',e=>{
      if(!['full','window'].includes(e.data))return
      window.buuDesktop.full=e.data==='full'
      sync()
    })
    addEventListener('keydown',e=>{
      if(e.code!=='F11')return
      e.preventDefault()
      if(!e.repeat)toggleDisplay()
    },true)
  }
  // Install before loading textures so a click on the loading screen also
  // counts. Use click, not mousedown, to avoid losing the original button.
  const onInteraction=e=>{
    if(e.type==='keydown')ui?.look.engageKey(e)
    if(tried||!e.isTrusted||e.defaultPrevented||document.hidden)return
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.repeat)return
    if(e.target?.closest?.('input,textarea,[contenteditable=true],[data-do="full"],[data-do="import"],[data-do="export"],[data-do="download"]'))return
    if(e.type==='keydown'){
      if(e.code==='F11'){tried=true;sync();return}
      if(e.code==='Escape')return
      if(!/^(Enter|Space|Tab|ShiftLeft|ShiftRight|Arrow(?:Up|Down|Left|Right)|Key[WASDEPFXZGQCVMJHBRTLUIYKNO]|Digit[1-9]|Numpad[1-9])$/.test(e.code))return
    }else if(e.button!==0)return
    if(navigator.userActivation?.isActive===false)return
    void enter()
  }
  addEventListener('keydown',onInteraction,true)
  addEventListener('click',onInteraction,true)
  if(screenBox.touch){
    // A touch may be consumed by the joystick before it produces a click.
    addEventListener('pointerup',e=>{
       if(e.pointerType==='touch'&&!tried)onInteraction(e)
    },true)
    if(native())lockLandscape()
  }
  document.addEventListener('fullscreenchange',sync)
  mode.addEventListener?.('change',sync)
  sync()

  // The moving camera, not an OS pointer, is the focus while roaming. HUD
  // buttons can still be used by mouse. Never hide controls on dialogs.
  let idle
  const hide=()=>root.classList.remove('pointing')
  addEventListener('pointermove',e=>{
    if(document.pointerLockElement||e.buttons||!e.target?.closest?.('#hud button'))return
    root.classList.add('pointing')
    clearTimeout(idle)
    idle=setTimeout(hide,1450)
  },{capture:true,passive:true})
  addEventListener('keydown',hide,true)
  addEventListener('blur',hide)
  document.addEventListener('pointerlockchange',hide)
}
export function displayCursor(game){
  // A few in-world minigames use actual screen coordinates to select
  // objects. Restore their pointer even when the player started locked.
  const room=game.room
  const select=!!(room&&(room.cupping||room.show||room.match||room.visualQuiz)||game.sport?.kind==='shootout')
  const canvas=document.getElementById('scene')
  if(canvas.classList.contains('selecting')!==select){
    canvas.classList.toggle('selecting',select)
    if(select)game.ui.look.suspend()
  }
}

// Track the hot spot even when the OS hides its pointer while typing or
// a remote display omits the hardware cursor. The ring never takes clicks.
let x,y,mouse=true
const halo=()=>document.getElementById('menuPointer')
function positionRing(){
  const dot=halo()
  if(!dot||dot.hidden)return
  const a=Math.max(0,Math.min(innerWidth,x??innerWidth/2))
  const b=Math.max(0,Math.min(innerHeight,y??innerHeight/2))
  dot.style.transform='translate3d('+a+'px,'+b+'px,0)'
}
function rememberPointer(e){
  if(document.pointerLockElement)return
  x=e.clientX;y=e.clientY;mouse=e.pointerType!=='touch'
  if(root.classList.contains('in-menu')){
     halo().hidden=!mouse
     positionRing()
  }
}
addEventListener('pointerdown',rememberPointer,true)
addEventListener('pointermove',rememberPointer,true)
addEventListener('resize',positionRing)
addEventListener('blur',()=>{halo().hidden=true})
addEventListener('focus',()=>{if(root.classList.contains('in-menu'))menuPointer(true)})
export function menuPointer(open){
   root.classList.toggle('in-menu',open)
   halo().hidden=!open||!mouse||screenBox.touch
   if(!open)return
   root.classList.remove('pointing')
   positionRing()
}
