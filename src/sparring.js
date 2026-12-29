import {clamp,approach,lerp,PI} from './math.js'
import {moves} from './skills.js'

// A tagged point is resolved once per move. Ring-outs are avoided by
// shortening steps at the boundary. A timed guard opens a counter window.
// Forward reach of the animated wrist, elbow, foot or knee plus the
// opponent's body radius. A spinning leg crosses the front late in its arc.
const reach=[1.04,1.19,1.23,1.27,.85,.86,1.26,.86]
const strikePhase=[.35,.358,.527,.379,.429,.369,.532,.331]
const score=[1,2,3,3,2,1,2,2]
const advance=[.34,.47,.43,1.54,.4,.27,.29,.88,1.76]
const cost=[13,21,32,37,19,12,25,23,20]
const fighter=(x,dir)=>({x,dir,speed:0,recoil:0,stun:0,energy:100,points:0,guard:0,
 perfect:0,action:null,queue:0,cool:0,grace:0,last:0,repeat:0,steps:0})
const evading=a=>a.action?.m.key===9&&a.action.phase<.79
export class Sparring{
 constructor(index=0){
   this.players=[fighter(-1.88,1),fighter(1.88,-1)]
   this.left=60;this.elapsed=-2.5;this.ended=false;this.turn=index
   this.message='';this.delay=.96;this.wind=0;this.telegraph=0;this.id=0;this.prompt=0
   this.blocks=0;this.dodges=0;this.counters=0;this.combo=0;this.bestCombo=0;this.comboUntil=0
   this.accumulator=0;this.freeze=0;this.press=0;this.lastGuard=-5
 }
 get gap(){return this.players[1].x-this.players[0].x}
 get threat(){
    const a=this.players[1].action
    const m=this.telegraph?moves[this.telegraph-1]:a?.m
    if(!m||a?.hit)return null
    const time=this.wind+strikePhase[m.key-1]*m.time-(a?.t||0)
    return time>0?{m,time}:null
 }
 signal(kind,message,index=0,duration=.71){
    this.id++;this.event=kind;this.message=message;this.target=index
    this.prompt=this.elapsed+duration
 }
 input(key,slot=0){
    const a=this.players[slot],guard=slot?'lastGuard2':'lastGuard'
    if(this.ended||this.elapsed<0||key<1||key>10)return
    if(key===10){
       if(this.elapsed-this[guard]<.73||a.energy<12||a.action||a.stun)return
       a.guard=.48;a.energy-=12;this[guard]=this.elapsed
       return
    }
    if(a.action&&a.action.phase<.48||a.stun>.26)return
    a.queue=key;this[slot?'press2':'press']=this.elapsed+.52
 }
 attack(p,key){
    if(p.stun||p.cool||p.action||p.energy<cost[key-1])return false
    const m=moves[key-1]
    p.guard=0;p.queue=0;p.energy-=cost[key-1];p.speed=0
    p.repeat=p.last===key?p.repeat+1:1;p.last=key
    p.action={m,t:0,phase:0,side:p.repeat%2?1:-1,yaw:p.dir*PI/2,lift:0,hit:false,start:p.x}
    return true
 }
 cpu(dt){
    const [p,a]=this.players,gap=this.gap
    if(a.action||a.stun)return
    this.delay=Math.max(0,this.delay-dt)
    if(a.guard)return
    if(this.wind>0){
       this.wind=Math.max(0,this.wind-dt)
       if(!this.wind){
          this.attack(a,this.telegraph)
          this.delay=.54+.14*((this.turn+1)%4)
          this.telegraph=0
       }
       return
    }
    if(p.action&&p.repeat>2&&p.action.m.key!==9&&p.action.phase<.24&&gap<2.1&&a.energy>=10&&a.cool===0){
       a.guard=.59;a.energy-=10
       return
    }
    const want=gap>(a.energy<18?2.53:1.21)?-1:gap<.86?1:0
    a.speed=approach(a.speed,want*(this.left<24?2.67:2.15),dt*12)
    if(!this.delay&&!a.cool&&gap<2.28&&a.energy>=20){
       const key=[2,3,1,8,7,2,4,5][this.turn++%8]
       this.telegraph=a.energy<cost[key-1]?1:gap>1.88?4:key
       if(a.energy<cost[this.telegraph-1])this.telegraph=1
       this.wind=this.left<24?.416:.56
       a.speed=0
       this.signal('warn','',1)
    }
 }
 touch(i){
    const a=this.players[i],q=this.players[1-i],m=a.action?.m
    if(!m||m.key===9||a.action.hit||a.action.phase<strikePhase[m.key-1]||
       a.action.t>m.end||this.gap>reach[m.key-1])return
    a.action.hit=true
    if(q.grace>0||evading(q)){
       if(!i||!evading(q))return
       this.dodges++;this.signal('evade','闪避成功')
       return
    }
    if(q.guard>0){
       const perfect=q.guard>.185
       q.guard=0
       a.recoil=-a.dir*2.18;a.stun=perfect?.59:.28;a.action=null
       if(perfect){q.perfect=1.18;q.energy=Math.min(100,q.energy+18)}
       if(i){this.blocks++;this.signal('block',perfect?'完美格挡 · 反击得分 +1':'挡住了',1)}
       else{this.combo=0;this.signal('block','对手看穿了 · 换一招')}
       return
    }
    const counter=!!a.perfect
    const value=score[m.key-1]+Number(counter)
    a.perfect=0;a.points=Math.min(12,a.points+value)
    q.action=null;q.guard=q.queue=q.perfect=0
    q.stun=.26+.032*value;q.grace=.34;q.recoil=a.dir*(2.75+.92*value)
    if(i){
       this.combo=0
       this.signal('lost','对方 '+m.name+'　+'+value,0)
    }else{
       this.wind=this.telegraph=0
       this.delay=.28
       if(counter)this.counters++
       this.combo=this.comboUntil>this.elapsed?this.combo+1:1
       this.bestCombo=Math.max(this.bestCombo,this.combo);this.comboUntil=this.elapsed+1.04
       this.signal('hit',(counter?'反击 · ':this.combo>1?this.combo+' 连击 · ':'')+m.name+'　+'+value,1)
    }
    this.freeze=.051
 }
 step(dt,input){
    this.elapsed+=dt
    if(this.elapsed<0)return
    if(this.freeze>0){this.freeze-=dt;return}
    this.left=Math.max(0,this.left-dt)
    const [p,c]=this.players
    if(this.elapsed>this.press)p.queue=0
    if(p.queue)this.attack(p,p.queue)
    if(this.paired){
       if(this.elapsed>this.press2)c.queue=0
       if(c.queue)this.attack(c,c.queue)
    }else this.cpu(dt)
    for(const a of this.players){
       for(const k of ['cool','stun','guard','grace','perfect'])a[k]=Math.max(0,a[k]-dt)
       if(!a.action)a.energy=clamp(a.energy+dt*(a.guard?6:24),0,100)
       if(a.stun||a.guard||a.action)a.speed=0
       else if(a===p||this.paired){
          const move=a===p?input:input.rival||{}
          a.speed=approach(a.speed,a.dir*clamp((move.x||0)+(move.forward||0),-1,1)*3.74,dt*23)
       }
       a.x+=(a.speed+a.recoil)*dt
       a.steps+=Math.abs(a.speed)*dt*2.25;a.recoil*=Math.exp(-6*dt)
       const k=a.action
       if(!k)continue
       const m=k.m
       k.t+=dt
       const old=k.phase;k.phase=clamp(k.t/m.time,0,1)
       const f=t=>(1-Math.cos(PI*Math.min(1,t/(m.key===9?.95:.455))))*.5
       const dir=m.key===9?-a.dir:a.dir
       a.x+=dir*advance[m.key-1]*(f(k.phase)-f(old))
       if(m.key===9)k.yaw=-a.dir*PI/2
       if(m.air){
          const t=clamp((k.t-m.air[0])/(m.air[1]-m.air[0]),0,1)
          k.lift=4*m.air[2]*t*(1-t)
       }
       if(k.phase>=1){a.action=null;a.cool=.045}
    }
    p.x=clamp(p.x,-3.82,3.05);c.x=clamp(c.x,-3.05,3.82)
    if(this.gap<.77){
       const center=clamp(lerp(p.x,c.x,.5),-3.435,3.435)
       p.x=center-.385;c.x=center+.385
    }
    // Resolve a simultaneous contact by the move that crossed its hit phase first.
    const arrival=a=>a.action?a.action.t-a.action.m.time*strikePhase[a.action.m.key-1]:-1
    if(this.paired&&arrival(c)>arrival(p)){this.touch(1);this.touch(0)}
    else{this.touch(0);this.touch(1)}
    this.ended=this.left<=0||p.points>=12||c.points>=12
 }
 advance(dt,input={}){
    this.accumulator+=dt
    while(this.accumulator>=1/120-1e-10&&!this.ended){
       this.accumulator-=1/120
       this.step(1/120,input)
    }
 }
}
