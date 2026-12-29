import {HALF,clamp,dist,rotate,local} from './math.js'
import {trackMetrics} from './mobility.js'

export const radius=.111
const grass=.05,rest=radius+grass,frameRadius=.056
// Coordinates inside the pitch are lateral x, lengthwise z and height y.
export class Football {
 constructor(track){
    this.track={...track,angle:(track.angle||0)+(track.w>track.d?HALF:0)}
    if(track.pitch)Object.assign(this.track,track.pitch)
    Object.assign(this,trackMetrics(Math.min(track.w,track.d),Math.max(track.w,track.d),track))
    this.reset()
 }
 reset(penalty=false){
    this.penalty=penalty
    const z=penalty?-this.fd*.5+Math.min(11,this.fd*.29):0
    this.p={x:0,y:rest,z}
    this.v={x:0,y:0,z:0}
    this.spawn={...local(this.track,-.423,z+1.04),yaw:-this.track.angle}
    this.resetIn=0;this.touch=0;this.release=0;this.goal=false;this.shot=null
 }
 get pos(){
    const p=this.p
    return {...local(this.track,p.x,p.z),y:p.y}
 }
 available(player){
    return !this.resetIn&&!this.release&&this.p.y<.94&&dist(player,this.pos)<1.67
 }
 strike(yaw,strong=false){
    if(this.resetIn)return
    const pace=Math.min(1,.55+this.fd*.012)
    const speed=(strong?25.5:16.7)*pace
    this.shot={...this.p}
    const vel=rotate(Math.sin(yaw)*speed,-Math.cos(yaw)*speed,-this.track.angle)
    this.v={...vel,y:(strong?5.03:3.24)*Math.min(1,this.gh*.43+.23)}
    this.touch=.46;this.release=.34
 }
 dribble(actor){
    if(this.touch>0||!actor?.grounded||actor.ride||actor.speed<.13||this.p.y>.36)return
    const w=this.pos,dx=w.x-actor.x,dz=w.z-actor.z
    if(dx*dx+dz*dz>.98)return
    let ax=Math.sin(actor.yaw),az=-Math.cos(actor.yaw)
    if(ax*dx+az*dz<-.21)return
    if(dx*dx+dz*dz>.13){
       ax=1.23*ax-.28*dx
       az=1.23*az-.28*dz
    }
    const f=(actor.speed+1.04)/Math.hypot(ax,az)
    const vel=rotate(ax*f,az*f,-this.track.angle)
    this.v={...vel,y:Math.min(1.16,.23+actor.speed*.145)}
    this.shot={...this.p};this.touch=.178
 }
 // Aim at a point on the goal plane. A faster shot reaches the keeper
 // sooner. Vertical speed compensates for the flight time and gravity.
 placeKick(side,height,power){
    this.shot={...this.p}
    const depth=this.p.z+this.fd*.5
    const length=Math.hypot(side,depth)
    const speed=11.9+15.8*power
    const t=(Math.exp(.012*length)-1)/(.012*speed)
    const time=t*(1+.024*t)
    this.v={x:side*speed/length,z:-depth*speed/length,y:(height-this.p.y)/time+4.905*time}
    this.touch=this.release=1.7
    return time
 }
 // Resolve sphere vs. post/crossbar in the plane perpendicular to its axis.
 hit(axis,center,line){
    const a=this.p[axis]-center,b=this.p.z-line
    const gap=Math.hypot(a,b),reach=radius+frameRadius
    if(gap>=reach||gap<1e-6)return
    const u=a/gap,v=b/gap
    this.p[axis]=center+u*reach
    this.p.z=line+v*reach
    const vn=this.v[axis]*u+this.v.z*v
    if(vn<0){this.v[axis]-=1.62*vn*u;this.v.z-=1.62*vn*v}
 }
 step(dt,actor=null){
    const p=this.p
    if(!dt)return
    if(this.resetIn>0){
       this.resetIn-=dt
       if(this.resetIn<=0){this.reset(this.penalty);return {reset:true}}
    }
    this.touch=Math.max(0,this.touch-dt)
    this.release=Math.max(0,this.release-dt)
    if(!this.resetIn)this.dribble(actor)
    if(!this.v.x&&!this.v.z&&!this.v.y&&p.y===rest)return
    const h=this.fd*.5,w=this.fw*.5,g=this.goalW*.5
    const parts=Math.ceil(dt*240),step=dt/parts
    let result
    for(let k=0;k<parts;k++){
      const old=p.z,speed=Math.hypot(this.v.x,this.v.z)
      const drag=Math.max(0,1-step*(.012*speed+.042))
      const decel=p.y<=rest&&Math.abs(this.v.y)<.28?2.36*step/Math.max(speed,.0001):0
      const f=Math.max(0,drag-decel)
      this.v.x*=f;this.v.z*=f
      this.v.y-=9.81*step
      p.x+=this.v.x*step;p.y+=this.v.y*step;p.z+=this.v.z*step
      if(p.y<rest){
        p.y=rest
        this.v.y=this.v.y<-.78?-this.v.y*.499:0
        if(this.v.y){this.v.x*=.92;this.v.z*=.92}
      }
      const s=p.z<0?-1:1
      if(Math.abs(p.z)>h-.5&&!this.resetIn){
        if(p.y<this.gh+frameRadius)this.hit('x',p.x<0?-g:g,s*h)
        if(Math.abs(p.x)<=g+frameRadius)this.hit('y',this.gh,s*h)
        if(s*old<h+radius&&s*p.z>=h+radius&&Math.abs(p.x)<g-radius&&p.y<this.gh-radius){
           this.goal=true
           this.resetIn=1.64
           result={goal:true,metres:dist(this.shot||{x:0,z:0},p)}
        }
      }
      if(this.goal){
        // The net slopes back from the crossbar towards the turf.
        const net=h+.16+1.45*clamp(1-p.y/this.gh,0,1)
        if(s*p.z>net){
           p.z=s*net
           this.v.z=-s*Math.abs(this.v.z)*.086
           this.v.y=Math.min(-.13,this.v.y*.31)
           this.v.x*=.13
        }
        p.x=clamp(p.x,-g+radius,g-radius)
      }else if(!this.resetIn&&(Math.abs(p.z)>h+.45||Math.abs(p.x)>w+.45)){
         this.resetIn=1.09
         this.v.x*=.16;this.v.z*=.16
         result={out:true}
      }
    }
    return result
 }
}
