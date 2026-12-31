// Keep rendering, pointer hits and DOM overlays in the same landscape space.
// No browser globals are read when the geometry helpers are imported in Node.
export const screenBox={width:0,height:0,touch:false,turned:false}
export function dimensions(width,height,touch){
 const turned=!!touch&&width<height
 return {touch,turned,width:turned?height:width,height:turned?width:height}
}
export function surfacePoint(e,el,turned=screenBox.turned){
 const b=el.getBoundingClientRect()
 return turned?{x:e.clientY-b.top,y:b.right-e.clientX,width:b.height,height:b.width}
              :{x:e.clientX-b.left,y:e.clientY-b.top,width:b.width,height:b.height}
}
export function pointerXY(e){
 return screenBox.turned?{x:e.clientY,y:screenBox.height-e.clientX}:{x:e.clientX,y:e.clientY}
}
export function measure(){
 const root=document.documentElement
 const w=window.innerWidth,h=window.innerHeight
 const next=dimensions(w,h,screenBox.touch)
 const changed=next.width!==screenBox.width||next.height!==screenBox.height||next.turned!==screenBox.turned
 Object.assign(screenBox,next)
 root.classList.toggle('turned',next.turned)
 root.classList.toggle('short-screen',next.height<358)
 root.classList.toggle('compact-height',next.height<318)
 root.classList.toggle('narrow-screen',next.width<705)
 root.classList.toggle('compact-toolbar',next.width<828)
 root.classList.toggle('tiny-toolbar',next.width<665)
 root.style.setProperty('--game-w',next.width+'px')
 root.style.setProperty('--game-h',next.height+'px')
 root.style.setProperty('--gvw',next.width*.01+'px')
 root.style.setProperty('--gvh',next.height*.01+'px')
 return changed
}
export function installViewport(){
 const force=new URLSearchParams(location.search).get('touch')
 const auto=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&
    (matchMedia('(hover: none)').matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))
 screenBox.touch=!window.buuDesktop&&(force==='1'||force!=='0'&&auto)
 const root=document.documentElement
 root.classList.add('ready-view')
 root.classList.toggle('touch-play',screenBox.touch)
 measure()
 window.addEventListener('resize',measure)
 if(!screenBox.touch)return
 const instruction=document.getElementById('autoFull')
 if(instruction)instruction.textContent='横向握持手机 · 轻触尝试全屏'
 const refresh=()=>{if(measure())window.dispatchEvent(new Event('resize'))}
 window.visualViewport?.addEventListener('resize',refresh)
 window.screen.orientation?.addEventListener?.('change',()=>requestAnimationFrame(refresh))
 window.addEventListener('pageshow',refresh)
 // Some browsers allow this on launch. Others need a trusted tap and
 // fullscreen first. The rotated play surface never waits for a decision.
 lockLandscape()
}
export function lockLandscape(){
 if(!screenBox.touch)return
 try{window.screen.orientation?.lock?.('landscape')?.catch(()=>{})}catch{}
}
