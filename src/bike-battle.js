// Fixed-step two-wheeler races. All distances are in track metres, with
// positive side to the rider's right. Finishing and immunity use race time.
import {clamp,approach} from './math.js'
import {kickTime} from './riding.js'

export const rideModes=[
 {id:'classic',label:'计时',tip:'固定配速，无接触'},
 {id:'duel',label:'对抗',tip:'对手变道，侧踹减速'},
 {id:'expert',label:'高手',tip:'抢加速带，反击更快'}
]
export const racingBike=id=>id==='bicycle'||id==='scooter'
export const difficultyOf=(mode,d)=>racingBike(mode)&&rideModes.some(m=>m.id===d)?d:'classic'
export const racerNames=['你','小满','阿澈']
const laneCache=new WeakMap()
// Test both margins of the actual track against the permanent campus
// collision index. Extend obstacles along the course for the wheelbase and
// taper each pinch point so the pack starts moving over before a fence.
export function bikeBounds(course,edge,space){
 if(laneCache.has(course))return laneCache.get(course)
 const steps=Math.ceil((course.length+10)*4)+1
 const margins=[-1,1].map(sign=>{
    const raw=new Float32Array(steps),limit=new Float32Array(steps)
    for(let i=0;i<steps;i++){
       let side=edge
       while(side>0&&!space.free(course.at(i*.25-3,side*sign),.41,false))side=Math.max(0,side-.055)
       raw[i]=side
    }
    for(let i=0;i<steps;i++){
       let width=edge
       for(let j=Math.max(i-3,0);j<=Math.min(steps-1,i+3);j++)width=Math.min(width,raw[j])
       limit[i]=i?Math.min(width,limit[i-1]+.034):width
    }
    for(let i=steps-2;i>=0;i--)limit[i]=Math.min(limit[i],limit[i+1]+.034)
    return limit
 })
 const trim=(m,side)=>{
    const i=clamp(Math.round(4*(m+3)),0,steps-1)
    return clamp(side,-margins[0][i],margins[1][i])
 }
 laneCache.set(course,trim)
 return trim
}
const state=(id,side,m=0)=>({
 id,side,m,speed:0,lateral:0,finish:0,shove:0,grace:0,cool:0,stun:0,warn:null,kick:null,
    delay:.69+id*.41,hits:0,taken:0,counters:0,pad:0,flash:-3,lean:0,attacks:0
})
export function startBattle(s){
 const narrow=s.edge<.94,slot=Math.min(1.16,s.edge*.92)
 s.side=narrow?-slot*.83:0
 const riders=[state(0,s.side),state(1,narrow?slot*.83:-slot),state(2,narrow?0:slot,narrow?-1.95:0)]
 s.rivals=riders.slice(1)
 s.battle={riders,hard:s.difficulty==='expert',notice:'',noticeUntil:0,alert:null,
    drafting:false,draftTime:0,serial:0,signal:'',mutual:0,warningAt:-3}
}
function notify(s,word,message='',duration=.85){
 const b=s.battle
 b.serial++;b.signal=word
 if(message){b.notice=message;b.noticeUntil=s.elapsed+duration}
}
function beginKick(a,side){
 a.kick={side,t:0,landed:false}
 a.attacks++
 a.cool=.92
 a.warn=null
}
export function requestKick(s,side){
 if(!s.battle||s.finished||s.elapsed<0||Math.abs(side)!==1)return false
 const a=s.battle.riders[0]
 if(a.stun||a.cool||a.kick||a.finish)return false
 beginKick(a,side)
 notify(s,'kick')
 return true
}
const rel=(a,q)=>Math.sign(q.side-a.side)
const beside=(a,q)=>!q.finish&&Math.abs(q.m-a.m)<.89&&Math.abs(q.side-a.side)<=1.31&&Math.abs(q.side-a.side)>.46
function challenger(s,a){
 let closest=null,best=Infinity
 for(const q of s.battle.riders){
    if(q===a||q.finish||q.grace||q.stun||q.speed<1.15||a.speed<1.15)continue
    const gap=Math.abs(a.m-q.m),across=Math.abs(a.side-q.side)
    if(gap>1.12||across>1.56||across<.49)continue
    if(!q.id&&(s.elapsed-s.battle.warningAt<1.44||s.rivals.some(r=>r!==a&&(r.warn?.target===0||r.kick&&!r.kick.landed))))continue
    const d=gap+.43*across+(q.id?.17:0)
    if(d<best){best=d;closest=q}
 }
 return closest
}
function ai(s,r,dt){
 const {riders,hard}=s.battle,me=riders[0],edge=s.edge,i=r.id-1
 if(r.finish)return
 const {speed,accel,boost}=s.mode
 const u=r.m/s.course.length
 const pad=s.pads[r.pad]
 const gap=me.m-r.m
 const same=Math.abs(gap)<2.8&&me.speed>1&&!r.stun
 const window=hard?.55:.76
 if(!r.delay&&!r.stun&&!r.cool&&!r.kick&&!r.warn){
    const other=challenger(s,r)
    if(other){
       r.warn={target:other.id,left:window,duration:window,side:rel(r,other)}
       if(!other.id){s.battle.warningAt=s.elapsed;notify(s,'warning')}
    }
 }
 let aim=clamp((i?1:-1)*(1.14+.71*Math.sin(13*u+2*i)),-edge,edge)
 const nearPad=pad&&pad.metres-r.m<speed*(hard?1.68:1.16)
 const hunts=nearPad&&(hard||(r.pad+i)%3!==1)
 if(hunts)aim=pad.side
 if((same&&!r.delay&&(!hunts||Math.abs(gap)<1.1))||r.warn){
    const q=r.warn?riders[r.warn.target]:me
    let side=r.warn?.side||rel(r,q)||(i?1:-1)
    if(!r.warn&&Math.abs(q.side-side*1.04)>edge)side=-side
    aim=clamp(q.side-side*1.04,-edge,edge)
 }else if(Math.abs(gap)<1.45&&Math.abs(aim-me.side)<.62){
    aim=clamp(me.side+(rel(me,r)||(i?1:-1))*.96,-edge,edge)
 }
 if(r.warn){
    const w=r.warn,q=riders[w.target]
    w.left-=dt
    if(!q||q.finish||q.grace||Math.abs(q.m-r.m)>2.36||rel(r,q)!==w.side){
       r.warn=null;r.delay=1.2
    }else if(w.left<=0){
       beginKick(r,w.side)
       r.delay=hard?1.78+i*.48:2.62+i*.35
    }
 }
 // The chase has a finite top speed and acceleration. Riders never jump
 // to the leader, even if the player stops or gets an early break.
 const tempo=(hard?1.16:1.045)-.023*i+.049*Math.sin(13*u+3*i)
 const sprint=u>.78?(hard?.134:.096):(hard&&u<.21?.087:0)
 const catchup=gap>1.6?Math.min(hard?.152:.112,gap*.022):0
 let pace=tempo+sprint+catchup
 if(r.warn)pace=clamp((riders[r.warn.target].speed+(riders[r.warn.target].m-r.m)*1.7)/speed,.65,pace+.064)
 const prior=r.speed
 const acceleration=hard?(s.course.length<42&&i?1.135:1.24):1.11
 r.speed=approach(prior,r.stun?prior*.95:speed*pace,accel*dt*(r.stun?.71:acceleration))
 r.m+=(prior+r.speed)*dt*.5
 if(s.trimSide)aim=s.trimSide(r.m+Math.min(2,r.speed*.2),aim)
 const lateral=clamp(3.78*(aim-r.side),-2.55,2.55)
 r.lateral=approach(r.lateral,r.stun?0:lateral,dt*10)
 r.side=clamp(r.side+r.lateral*dt,-edge,edge)
 if(pad&&r.m>=pad.metres){
    r.pad++
    if(Math.abs(r.side-pad.side)<=pad.width){
       r.speed=Math.min(speed*boost*(hard?1.12:1),r.speed+speed*(hard?.255:.165))
       r.flash=s.elapsed
    }
 }
 if(r.m>=s.course.length){
    r.finish=s.elapsed-(r.m-s.course.length)/Math.max(.01,r.speed)
    r.m=s.course.length;r.kick=r.warn=null
 }
}
function separate(s,a,q){
 if(a.finish||q.finish)return
 const longitudinal=Math.abs(a.m-q.m)
 if(longitudinal>=1.62)return
 const need=.815*Math.sqrt(Math.max(0,1-(longitudinal/1.62)**2))
 const overlap=need-Math.abs(a.side-q.side)
 if(overlap<=0)return
 const d=rel(a,q)||1,edge=s.edge
 // The rider at the edge has priority. Bias the AI away from a player
 // steering past, without allowing its wheels to occupy the same line.
 let push=clamp(overlap*(!a.id?.18:.5),0,edge+d*a.side)
 const other=clamp(overlap-push,0,edge-d*q.side)
 push=Math.min(overlap-other,edge+d*a.side)
 a.side-=d*push;q.side+=d*other
}
function contact(s,a,q){
 const k=a.kick
 if(!k||k.landed||k.t<.203||k.t>.393||q.grace||!beside(a,q)||rel(a,q)!==k.side)return
 if(s.clearShot&&!s.clearShot(a,q))return
 const counter=q.warn?.target===a.id||q.kick&&!q.kick.landed&&q.kick.side===-k.side
 k.landed=true
 a.hits++
 q.taken++
 if(counter)a.counters++
 q.grace=1.62;q.stun=.31
 q.shove=k.side*3.26;q.lean=k.side
 q.speed*=counter?.49:.62
 q.kick=q.warn=null;q.cool=.58;q.delay=2.13
 if(!q.id){
    notify(s,'hit',(k.side>0?'左':'右')+'侧受击 · 稳住车头',.92)
 }else if(!a.id){
    s.energy=Math.min(1,s.energy+(counter?.26:.14));s.cool=0
    notify(s,counter?'counter':'land',counter?'反击成功 · 回能 26%':'侧踹命中 · 回能 14%',.95)
 }else s.battle.mutual++
}
export function battleStep(s,dt){
 const b=s.battle,{riders}=b,p=riders[0]
 p.m=s.metres;p.side=s.side;p.speed=s.speed
 for(const a of riders){
    if(a.finish)continue
    for(const k of ['cool','grace','stun','delay'])a[k]=Math.max(0,a[k]-dt)
    a.shove*=Math.exp(-dt*4.82)
    a.lean*=Math.exp(-dt*4.29)
    a.side=clamp(a.side+a.shove*dt,-s.edge,s.edge)
    if(a.kick){
       a.kick.t+=dt
       if(a.kick.t>=kickTime)a.kick=null
    }
 }
 for(const r of s.rivals)ai(s,r,dt)
 if(p.m>=s.course.length){p.finish=s.elapsed;p.kick=null}
 for(let n=0;n<3;n++){
    separate(s,p,riders[1]);separate(s,p,riders[2]);separate(s,riders[1],riders[2])
    if(s.trimSide)for(const a of riders)a.side=s.trimSide(a.m,a.side)
 }
 for(const a of riders)if(a.kick)for(const q of riders)if(q!==a)contact(s,a,q)
 s.speed=p.speed;s.side=p.side
 const alarm=s.rivals.find(r=>r.warn?.target===0)
 b.alert=alarm?{side:-alarm.warn.side,left:alarm.warn.left,ratio:alarm.warn.left/alarm.warn.duration,id:alarm.id}:null
 b.drafting=!p.stun&&!s.finished&&p.speed>1&&s.rivals.some(r=>!r.finish&&r.m-p.m>1.65&&r.m-p.m<7.5&&Math.abs(r.side-p.side)<.7)
 if(b.drafting){
    b.draftTime+=dt
    s.energy=Math.min(1,s.energy+dt*.113)
 }
}
