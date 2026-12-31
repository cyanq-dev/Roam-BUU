import {menuPointer} from './display.js'
import {screenBox} from './viewport.js'

// The view consumes relative motion. Keep desktop mouse buttons available
// for actions. A file: page can receive motion before it has permission to
// capture the pointer, so give that state a usable view controller too.
const motionKeys=/^(Key[WASDFGNVRCPXZ]|Space|ShiftLeft|ShiftRight|Arrow(?:Left|Right|Up|Down)|(?:Digit|Numpad)[1-9])$/
export function needsPointer(g){
 const r=g.room
 return !!(g.hoops||g.sport&&!g.sport.freeMotion&&g.sport.kind!=='track'||r?.cupping||r?.match||r?.show||r?.visualQuiz)
}
export class MouseLook{
 constructor(ui,canvas){
    this.ui=ui
    this.g=ui.G
    this.canvas=canvas
    this.alt=false
    this.pending=false
    this.locked=false
    this.expectedExit=false
    this.cooldown=0
    this.want=false
    this.focused=!document.hidden
    this.activeBefore=false
    this.resetMotion()
    document.addEventListener('mousemove',e=>this.move(e))
    document.addEventListener('pointerlockchange',()=>this.changed())
    document.addEventListener('pointerlockerror',()=>this.denied())
    canvas.addEventListener('mouseleave',()=>this.resetMotion())
    addEventListener('resize',()=>this.resetMotion())
    addEventListener('blur',()=>{
       this.focused=false;this.alt=false;this.want=false
       this.suspend()
       if(!this.g.panel)menuPointer(false)
    })
    addEventListener('focus',()=>{
       this.focused=true
       this.resetMotion()
    })
    document.addEventListener('visibilitychange',()=>{
       if(document.hidden){this.want=false;this.suspend()}
       this.resetMotion()
    })
 }
 get captured(){return document.pointerLockElement===this.canvas}
 get enabled(){
    const g=this.g
    return !!(!screenBox.touch&&g.world&&g.active&&!g.taking&&!this.alt&&this.focused&&!document.hidden&&!needsPointer(g))
 }
 resetMotion(){
    this.last=null;this.edgeX=0;this.edgeY=0
 }
 suspend(){
    this.resetMotion()
    this.activeBefore=false
    if(this.captured&&!this.expectedExit){
       this.expectedExit=true
       document.exitPointerLock()
    }
 }
 // This runs before requestFullscreen: the latter consumes user activation.
 engageKey(e){
    if(!e.isTrusted||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
    if(motionKeys.test(e.code)||this.g.skills.canKick&&['KeyQ','KeyE'].includes(e.code))this.engage()
 }
 engage(manual=false){
    if(!this.enabled||this.pending||this.captured||this.expectedExit)return
    this.want=true
    if(!manual&&performance.now()<this.cooldown)return
    this.pending=true
    try{
       const result=this.canvas.requestPointerLock()
       result?.catch(()=>this.denied())
    }catch{this.denied()}
 }
 denied(){
    if(!this.pending||this.captured)return
    this.pending=false
    const now=performance.now()
    if(this.enabled&&now>=this.cooldown)this.ui.toast('移动鼠标转动视角','移到边缘可连续转向，点一下画面重试锁定','eye')
    this.cooldown=now+2000
 }
 changed(){
    const next=this.captured
    const released=this.locked&&!next&&!this.expectedExit
    this.expectedExit=false
    this.pending=false
    this.locked=next
    this.resetMotion()
    document.documentElement.classList.toggle('mouse-locked',next)
    if(next){
       this.cooldown=0
       this.ui.releaseDrag()
       if(!this.enabled){this.suspend();return}
       this.want=true
       // Do not clear held WASD keys on first acquisition.
       // The viewfinder and driving controls already explain their own
       // inputs. Leave the target and the score unobstructed.
       if(!this.explained&&!this.g.lensGame&&!this.g.player?.ride){
          this.explained=true
          this.ui.toast('鼠标跟随已开启','移动鼠标转向 · 按住 Alt 显示光标 · H 暂停','eye')
       }
       return
    }
    if(this.g.panel||this.alt){menuPointer(true);return}
    if(released&&this.enabled&&document.hasFocus()){
       // Esc can be consumed by the browser before the page sees keydown.
       this.want=false
       this.g.resetKeys()
       requestAnimationFrame(()=>{
          if(this.enabled&&!this.captured&&document.hasFocus()){
             this.g.key('Escape')
          }
       })
    }else if(this.enabled&&this.want)this.engage()
 }
 showCursor(show){
    if(show===this.alt)return
    this.alt=show
    if(show){
       this.suspend()
       this.ui.releaseDrag()
       menuPointer(true)
    }else if(!this.g.panel){
       menuPointer(false)
       this.resetMotion()
       this.engage()
    }
 }
 sync(){
    const active=this.enabled
    if(!active){
       if(this.activeBefore||this.captured)this.suspend()
       return
    }
    if(!this.activeBefore){
       this.activeBefore=true
       this.resetMotion()
       if(this.want)this.engage()
    }
 }
 move(e){
    if(!this.enabled)return
    if(this.captured){
       if(this.locked&&!this.expectedExit&&(e.movementX||e.movementY))this.g.rotate(e.movementX,e.movementY)
       return
    }
    if(e.target!==this.canvas||e.sourceCapabilities?.firesTouchEvents){this.resetMotion();return}
    const last=this.last
    this.last={x:e.clientX,y:e.clientY}
    if(!last)return
    const dx=e.clientX-last.x,dy=e.clientY-last.y
    if(!dx&&!dy)return
    this.g.rotate(dx,dy)
    // Only use an edge while a browser has left the real pointer visible to
    // the window. Moving inward, entering a menu or leaving cancels it.
    this.edgeX=e.clientX<=2&&dx<=0?-1:e.clientX>=innerWidth-3&&dx>=0?1:0
    this.edgeY=e.clientY<=2&&dy<=0?-1:e.clientY>=innerHeight-3&&dy>=0?1:0
 }
 step(dt){
    if(!(this.edgeX||this.edgeY)||this.captured||!this.enabled)return
    this.g.rotate(this.edgeX*dt*530,this.edgeY*dt*338)
 }
}
