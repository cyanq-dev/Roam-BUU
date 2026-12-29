import {clamp,dist,lerp} from './math.js'

export const courtSize={half:3.05,line:6.69,net:1.55}
const AIR=1.3,GRAVITY=9.81,FLOOR=.11
const damped=t=>(1-Math.exp(-t*AIR))/AIR
// Integrate dv/dt = -k*v - g analytically. Horizontal drag makes a lob
// slow down above its landing marker and fall almost straight down.
export function shuttleAt(f,t){
 const u=damped(t),k=Math.exp(-AIR*t),g=GRAVITY/AIR
 return {x:f.start.x+f.vx*u,z:f.start.z+f.vz*u,y:f.start.y+(f.vy+g)*u-g*t,
         vx:f.vx*k,vz:f.vz*k,vy:(f.vy+g)*k-g}
}
export function flight(start,end,type,side){
 const length=dist(start,end)
 let time=type==='smash'?.33+length*.026:type==='drop'?.67+length*.049:type==='serve'?1+length*.043:1.21+length*.045
 const clearance=type==='clear'?2.76:type==='serve'?2.06:type==='drop'?1.73:1.68
 let f
 for(let i=0;i<25;i++){
    const u=damped(time)
    f={start:{x:start.x,y:start.y,z:start.z},end,side,type,time,t:0,
       vx:(end.x-start.x)/u,vz:(end.z-start.z)/u,vy:(FLOOR-start.y+GRAVITY*time/AIR)/u-GRAVITY/AIR}
    // Estimate the crossing, then give a legal shot enough lift. A rushed
    // attempt taken too low or too close to the tape can still hit the net.
    const t=-Math.log(1+AIR*start.z/f.vz)/AIR
    if(shuttleAt(f,t).y>=clearance||type==='smash'&&start.y<1.81)break
    time+=.038
 }
 let meet=f.time
 while(meet>.06&&shuttleAt(f,meet).y<1.45)meet-=.015
 f.meet=shuttleAt(f,meet)
 return f
}
function athlete(z){
 return {x:0,z,pace:0,stride:0,swing:-10,high:false,hand:1,shot:'',last:null}
}
function move(a,point,dt,speed){
 const d=dist(a,point),step=Math.min(d,dt*speed)
 if(step>.00001){
   a.x+=(point.x-a.x)*step/d
   a.z+=(point.z-a.z)*step/d
   a.stride+=step*2.59
 }
 a.pace=dt?step/dt:0
}
const readySpot={x:.51,y:1.02,z:3.61}
export class ShuttleMatch{
 constructor(){
    this.you=0;this.them=0;this.best=0;this.t=0;this.message=''
    this.left=0
    this.next(1)
 }
 next(side){
    this.server=side;this.player=athlete(4.05);this.cpu=athlete(-4.05)
    this.phase='serve';this.age=0;this.rally=0;this.message=''
    this.flight=null;this.queued=this.otherQueue=null
    this.ball={...readySpot,x:readySpot.x*side,z:readySpot.z*side,vx:0,vy:1,vz:0}
 }
 get incoming(){return this.phase==='play'&&this.flight.side<0}
 reachable(a,side){
    const b=this.ball
    const height=Math.max(0,b.y-1.61,1.17-b.y)
    return side*b.z>.17&&b.y>.29&&b.y<2.45&&Math.hypot(dist(a,b),height)<1.26&&side*(a.z-b.z)>-.75
 }
 get canHit(){return this.incoming&&this.reachable(this.player,1)}
 get canSmash(){return this.canHit&&this.ball.y>1.78}
 command(kind,side=1){
    if(side===-1&&this.paired){
       if(this.phase==='serve'&&this.server===-1)this.otherQueue={kind:'serve',until:this.t+1}
       else if(this.phase==='play'&&!this.incoming)this.otherQueue={kind,until:this.t+.37}
       return
    }
    if(this.phase==='serve'&&this.server===1){
       this.queued={kind:'serve',until:this.t+1}
    }else if(this.incoming)this.queued={kind,until:this.t+.37}
 }
 hit(side,kind,aim=0){
    const own=side===1
    const a=own?this.player:this.cpu
    this.queued=this.otherQueue=null
    if(kind==='smash'&&this.ball.y<1.79)kind='clear'
    a.shot=kind;a.swing=this.t
    a.hand=side*(this.ball.x-a.x)<-.06?-1:1
    a.high=this.ball.y>1.68
    a.last={x:this.ball.x-a.x,y:this.ball.y,z:this.ball.z-a.z}
    const index=this.you*3+this.them*2+this.rally
    // Vary depth as well as side. Aim with the movement stick at contact.
    let x
    if(own||this.paired){
       const other=own?this.cpu:this.player
       x=Math.abs(aim)>.16?side*Math.sign(aim)*2.54:side*(other.x*side>=0?-1.85:1.85)
       if(kind==='serve')x=side*(aim?Math.sign(aim)*1.74:-1.04)
    }else x=[1.65,-1.74,-2.39,2.28,.43,1.91,-2.26][index%7]
    let z=kind==='drop'?1.47:kind==='smash'?3.65:kind==='serve'?4.89:5.93
    if(kind!=='serve'&&dist(a,this.ball)>1.14){
       x*=1.15
       z*=1.09
       if(!own&&!this.paired&&this.rally>5&&kind==='clear')z+=.53
    }
    this.flight=flight(this.ball,{x,z:-side*z},kind,side)
    this.phase='play'
    this.rally++
    this.best=Math.max(this.best,this.rally)
    this.age=0;this.message=''
    return kind
 }
 score(who,why){
    if(who===1)this.you++
    else this.them++
    this.server=who
    this.phase='point';this.age=0
    this.player.pace=this.cpu.pace=0
    this.queued=null
    this.message=why+' · '+(who===1?'你得分':'对方得分')
    return who===1?'win':'loss'
 }
 update(dt,{x=0,forward=0,rival={}}={}){
    this.t+=dt;this.age+=dt
    if(this.phase==='point'){
       if(this.age<1.23)return
       if(Math.max(this.you,this.them)===5){this.phase='done';return 'end'}
       this.next(this.server)
    }
    if(this.phase==='done')return
    if(this.phase==='serve'){
       if(this.server===1&&this.queued)return this.hit(1,'serve',x)
       if(this.server===-1&&(this.paired?this.otherQueue:this.age>.94))return this.hit(-1,'serve',rival.x||0)
       if(this.paired&&this.age>15)return this.score(-this.server,'发球超时')
       return
    }
    const f=this.flight,a=this.player,b=this.cpu
    const previous=this.ball
    f.t=Math.min(f.t+dt,f.time)
    this.ball=shuttleAt(f,f.t)
    const p=this.ball
    if(previous.z*f.side>0&&p.z*f.side<=0){
       const k=previous.z/(previous.z-p.z)
       const height=lerp(previous.y,p.y,k)
       if(height<1.645&&Math.abs(p.x)<courtSize.half+.03){
         p.z=0
         return this.score(-f.side,'触网')
       }
    }
    // Leave room for the forehand instead of running into the shuttle.
    const at={x:clamp(f.meet.x+f.side*.37,-2.82,2.82),z:f.meet.z-f.side*.38}
    const manual=Math.hypot(x,forward)>.13
    const help=this.incoming&&f.t>.142
    const dst=manual?{x:clamp(a.x+x,-3.32,3.32),z:clamp(a.z-forward,.51,6.96)}
                :help?at:{x:0,z:3.79}
    move(a,dst,dt,manual?5.42:help?4.68:2.08)
    const fatigue=clamp((this.rally-3)/10,0,1)
    const react=.215+.032*((this.you+this.them+this.rally)%4)+.24*fatigue
    const defend=!this.incoming
    const chase=defend&&f.t>react
    if(this.paired){
       const dx=rival.x||0,dz=rival.forward||0,manual=Math.hypot(dx,dz)>.13,auto=defend&&f.t>.142
       const dst=manual?{x:clamp(b.x-dx,-3.32,3.32),z:clamp(b.z+dz,-6.96,-.51)}:auto?at:{x:0,z:-3.79}
       move(b,dst,dt,manual?5.42:auto?4.68:2.08)
    }else move(b,chase?at:{x:0,z:-3.81},dt,chase?3.43-2.38*fatigue:1.83-.75*fatigue)
    if(this.incoming){
       if(this.queued&&this.t<=this.queued.until&&this.canHit){
          return this.hit(1,this.queued.kind,x)
       }
    }else if(this.paired){
       if(this.otherQueue&&this.t<=this.otherQueue.until&&this.reachable(b,-1)){
          return this.hit(-1,this.otherQueue.kind,rival.x||0)
       }
    }else if(chase&&p.vy<0&&p.y<1.92&&this.reachable(b,-1)){
       const pattern=(this.rally+this.you+this.them*3)%9
       const kind=pattern===4||pattern===7?'drop':pattern===6&&p.y>1.8?'smash':'clear'
       return this.hit(-1,kind)
    }
    if(f.t>=f.time){
       const inside=Math.abs(p.x)<=courtSize.half+.026&&Math.abs(p.z)<=courtSize.line+.026&&p.z*f.side<0
       return this.score(inside?f.side:-f.side,inside?'落地':'出界')
    }
 }
}
