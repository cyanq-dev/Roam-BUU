import {TAU,dist,clamp} from './math.js'
import {HIDE_RADIUS} from './hunt-plan.js'

// Only the position of the local hider/seeker is ever plotted in hide mode.
export function radar(canvas,s){
 if(!canvas||s.age<canvas.nextPaint)return
 canvas.nextPaint=s.age+.043
 const c=canvas.getContext('2d'),hunt=s.kind!=='derby',hide=s.kind==='hide',p=s.game.player
 const center=hunt?(hide?s.site.start:p):s.arena.center
 const extent=hunt?(hide?HIDE_RADIUS:clamp(dist(p,s.other)+8,22,86)):center.r
 const yaw=hunt?s.game.cam.yaw:s.heading,cs=Math.cos(yaw),sn=Math.sin(yaw)
 const point=(v)=>{
    const dx=(v.x-center.x)*95/extent,dz=(v.z-center.z)*95/extent
    return [cs*dx+sn*dz,cs*dz-sn*dx]
 }
 const ring=(r,colour,width,inside)=>{
    c.beginPath();c.arc(0,0,r,0,TAU)
    if(inside){c.fillStyle=inside;c.fill()}
    if(width){c.strokeStyle=colour;c.lineWidth=width;c.stroke()}
 }
 const unit=(v,color,me)=>{
    c.save()
    const [x,z]=point(v),k=Math.min(1,99/(Math.hypot(x,z)||1))
    c.translate(x*k,z*k);c.rotate(v.yaw-yaw)
    if(v.shield>0)ring(17,'#65eaff',3,'#39c4f944')
    c.beginPath();c.moveTo(0,-15);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);c.closePath()
    c.strokeStyle='#071624';c.lineWidth=4;c.stroke()
    c.fillStyle=color;c.fill()
    if(me){c.strokeStyle='white';c.lineWidth=1.9;c.stroke()}
    c.restore()
 }
 c.clearRect(0,0,224,224);c.save();c.translate(112,112)
 ring(109,'#c7eaff9c',2.4,'#0a1a2dd9')
 c.clip()
 const r=hide?95:hunt?67:95*s.arena.radius/extent
 ring(r,hide?'#ffcf78':'#66fbe0',2.8,'#58dcc31c')
 if(hunt&&!hide){
    ring(35,'#c2e8ff47',1.8)
    if(s.line.length>1){
       c.beginPath()
       for(const q of s.line)c.lineTo(...point(q))
       c.strokeStyle='#d3f9ee95';c.lineWidth=3;c.setLineDash([7,7]);c.stroke()
    }
    unit(s.other,'#ff926b',false)
 }else if(!hide){
    for(const v of s.vehicles)if(v!==s.mine&&v.hp>0)unit(v,v.idx<s.players?'#ffde6b':'#ff886b',false)
 }
 if(hunt||s.mine.hp>0)unit(hunt?p:s.mine,'#30edcf',true)
 c.restore()
}
