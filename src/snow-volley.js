import {clamp,local,HALF} from './math.js'

// This court is selected from the same measured footprints as basketball.
// Everything in the throwing range lives in its own frame and is temporary.
export const snowKey=id=>id+':snowball'
export const snowDuration=45,snowThrows=15,snowLimit=snowThrows*50*2*3
export const eyeHeight=1.62,boardHeight=1.04,targetRadius=.49
const arc=9.81/2,speed=15.5,zero=7.64
export const lanes=[{x:-2.76,d:6.84},{x:0,d:8.25},{x:2.97,d:7.16}]
export const snowBoards=['定点','滑行','加速']
export function snowCourt(p,space){
 for(const s of p.sports){
    if(s.kind!=='basket')continue
    const angle=s.angle+(s.w>s.d?HALF:0)
    for(const sign of [1,-1]){
       const frame={...s,angle:angle+(sign===1?0:Math.PI)}
       const center={...local(frame,0,5.38),angle:frame.angle}
       // A parked vehicle can temporarily occupy one side of a court.
       let clear=true
       if(space)for(let x=-4.5;x<=4.5&&clear;x+=1.5)for(let d=0;d<=9.1;d+=1.5){
          if(!space.free(local(center,x,-d),1.08)){clear=false;break}
       }
       if(clear)return center
    }
 }
 return null
}
export function boardAt(i,stage,t){
 const p=lanes[i]
 const speed=stage===2?1.94:1.14
 const a=t*speed*(1+.098*i)+i*2.07
 const w=stage===2?.86:stage===1?.55:0
 return {x:p.x+w*Math.sin(a),y:boardHeight+(stage===2?.082*Math.sin(2*a+i):0),d:p.d}
}
// A shot is zeroed at the middle lane. Gravity is applied for the entire
// flight. Evaluate at the exact swept plane time, even on a slow frame.
export function throwPath(yaw,pitch){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const x=.212*c,d=.25-.212*s,y=eyeHeight-.287
 return {x,y,d,vx:s*speed-x*speed/zero,vd:c*speed,vy:-Math.tan(pitch)*speed+arc*zero/speed+(eyeHeight-y)*speed/zero}
}
export function atTime(shot,t){
 return {x:shot.x+shot.vx*t,d:shot.d+shot.vd*t,y:shot.y+shot.vy*t-arc*t*t}
}
export class SnowVolley{
 constructor(seed=0){
    this.clock=0;this.stage=0;this.change=0;this.shots=0;this.hits=0;this.perfect=0
    this.streak=0;this.bestRun=0;this.score=0;this.goldHits=0;this.mult=1
    this.phase=seed%3;this.gold=1;this.last=-1;this.flight=null
    this.notice=null;this.until=0;this.over=false
 }
 get left(){return Math.max(0,snowDuration-this.clock)}
 get ready(){return !this.over&&!this.flight&&this.shots<snowThrows&&this.left>0&&this.clock>=this.until}
 position(i,t=this.clock){return boardAt(i,this.stage,t-this.change)}
 fire(yaw,pitch){
    if(!this.ready||![yaw,pitch].every(Number.isFinite))return false
    this.flight={...throwPath(clamp(yaw,-.88,.88),clamp(pitch,-.39,.53)),start:this.clock,gold:this.gold}
    this.shots++
    return true
 }
 settle(index,ratio,p,when){
    this.flight=null
    const gold=index===this.gold
    const bull=ratio<=.34,base=bull?50:ratio<=.69?30:15
    const hit=index>=0
    if(hit){
       this.hits++
       if(bull)this.perfect++
       if(gold)this.goldHits++
       this.streak++;this.bestRun=Math.max(this.bestRun,this.streak)
       this.mult=this.last>=0&&this.last!==index?Math.min(3,this.mult+1):1
    }else{
       this.mult=1;this.streak=0
    }
    this.last=index
    const gained=hit?base*this.mult*(gold?2:1):0
    this.score+=gained
    this.notice={index,gold,bull:hit&&bull,gained,pos:p,when,mult:this.mult,stage:this.stage}
    // The highlighted target always changes, a hit is never required to
    // unlock the next five shots. Switch lanes to build the multiplier.
    this.gold=(this.gold+1+((this.shots*7+Math.floor(this.shots/3)+this.phase)%2))%3
    this.until=when+(this.shots%5?.39:.77)
 }
 step(dt){
    if(this.over||!Number.isFinite(dt)||dt<=0)return null
    const shot=this.flight,from=this.clock
    this.clock+=dt
    let event=null
    if(shot){
       const a=from-shot.start,b=this.clock-shot.start
       let best=null
       for(let i=0;i<lanes.length;i++){
          const t=(lanes[i].d-shot.d)/shot.vd
          if(t<=a||t>b)continue
          const q=this.position(i,shot.start+t),p=atTime(shot,t)
          const radius=Math.hypot(p.x-q.x,p.y-q.y)
          if(radius<=targetRadius+.052&&(!best||t<best.t))best={t,i,p,r:radius/targetRadius}
       }
       if(best)this.settle(best.i,best.r,best.p,shot.start+best.t)
       else{
          const floor=(shot.vy+Math.sqrt(shot.vy**2+4*arc*(shot.y-.16)))/(2*arc)
          const t=Math.min(floor,(10.5-shot.d)/shot.vd)
          if(b>=t)this.settle(-1,Infinity,atTime(shot,t),shot.start+t)
       }
       if(!this.flight)event=this.notice
    }
    if(!this.flight){
       if((this.shots>=snowThrows||this.left<=0)&&(!this.notice||this.clock>=this.notice.when+.83))this.over=true
       if(this.shots<snowThrows&&this.shots>=(this.stage+1)*5&&this.clock>=this.until-.34){
          this.stage++;this.change=this.clock
       }
    }
    return event
 }
}
