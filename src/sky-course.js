import {clamp,TAU,damp,random,approach} from './math.js'

// Curvilinear coordinates make acceleration independent of campus size.
// The height envelope includes every solid object under the flight corridor.
export class SkyCourse{
 constructor(bounds,index=0,blocks=[]){
    this.center=bounds
    this.radius=clamp(Math.min(bounds.w,bounds.d)*.257,35,92)
    this.turn=index%2?-1:1
    this.angle=.54+index*.81
    this.length=TAU*this.radius
    this.spacing=this.length/10
    this.base=14
    for(const b of blocks){
       const d=Math.hypot(b.x-bounds.x,b.z-bounds.z)
       if(Math.abs(d-this.radius)>Math.hypot(b.ex,b.ez)+16)continue
       this.base=Math.max(this.base,b.h+10)
    }
    const rand=random(11077+index*19)
    this.gates=Array.from({length:10},(_,i)=>({
       m:this.spacing*(i+.86),side:i?Math.round(rand(2.3,5.3))*(i%3===0||i%3===1?-1:1)*this.turn:0,
       height:i?Math.round(rand(1.3,3.9))*(i%4<2?1:-1):0
    }))
    this.speed=this.vx=this.vy=this.side=this.height=this.metres=0
    this.passed=this.centres=this.missed=this.streak=this.best=this.score=0
    this.cool=0;this.event='';this.id=0;this.time=0
 }
 get next(){return this.gates[this.passed]}
 get gap(){return this.next?this.next.m-this.metres:0}
 get error(){return this.next?Math.hypot(this.next.side-this.side,this.next.height-this.height):0}
 at(m=this.metres,side=this.side,height=this.height){
    const a=this.angle+this.turn*m/this.radius,r=this.radius-side*this.turn
    return {x:this.center.x+Math.cos(a)*r,z:this.center.z+Math.sin(a)*r,y:this.base+height,
       yaw:a+(this.turn>0?Math.PI:0)}
 }
 step(dt,move){
    if(!this.next)return
    this.time+=dt
    this.cool=Math.max(0,this.cool-dt)
    const max=this.spacing*(move.fast?.64:.415)
    const desired=this.cool?0:clamp(move.forward||0,0,1)*max
    this.speed=approach(this.speed,desired,dt*this.spacing*(desired>=this.speed?.61:1.33))
    this.vx=damp(this.vx,(move.x||0)*6.64,10,dt)
    this.vy=damp(this.vy,((move.brake||0)-(move.down||0))*5.48,12,dt)
    this.side=clamp(this.side+dt*this.vx,-8.4,8.4)
    this.height=clamp(this.height+dt*this.vy,-6,6)
    this.metres+=dt*this.speed
    if(this.gap>0)return
    this.id++
    if(this.error>2.78){
       this.metres=this.next.m-Math.min(18,this.spacing*.68)
       this.cool=.53;this.speed=this.streak=0;this.missed++
       this.event='miss'
       return
    }
    const exact=this.error<=1.18
    if(exact)this.centres++
    this.event=exact?'center':'through'
    this.streak++;this.best=Math.max(this.best,this.streak)
    this.score+=100+(exact?90:0)+12*(this.streak-1)
    this.passed++
 }
 advance(dt,move={}){
    while(dt>1e-8&&this.next){
       const h=Math.min(1/120,dt)
       this.step(h,move)
       dt-=h
    }
 }
}
