import {Vector3} from 'three'
import {aim,clamp,dist,lerp,smooth,wrap} from './math.js'
import {meleeImpact} from './impact.js'
import {twoWheels,kickTime} from './riding.js'

// Times in seconds. start/end delimit actual contact, not the whole clip.
// stride controls the planted step, never the length of a bone.
export const moves=[
 {key:1,id:'punch',name:'直拳',tip:'连按交替出拳',time:.374,start:.101,end:.226,stride:.39,gap:.81,range:1.52,part:'fist',force:1.65},
 {key:2,id:'kick',name:'正踢',tip:'抬膝向前蹬出',time:.589,start:.172,end:.347,stride:.4,gap:.94,range:1.77,part:'foot',force:4.1},
 {key:3,id:'spin',name:'回旋踢',tip:'转身横扫多人',time:.864,start:.297,end:.589,stride:.414,gap:.99,range:1.88,part:'foot',force:4.36,launch:2.68,sweep:true},
 {key:4,id:'fly',name:'飞踢',tip:'助跑跃起踢出',time:.866,start:.234,end:.557,stride:1.684,gap:.961,range:2.91,part:'foot',force:5.68,launch:3.42,air:[.117,.72,.48]},
 {key:5,id:'upper',name:'上勾拳',tip:'下沉后向上勾起',time:.554,start:.174,end:.317,stride:.408,gap:.576,range:1.353,part:'fist',force:2.29,launch:3.63},
 {key:6,id:'elbow',name:'横肘',tip:'近身快速横击',time:.423,start:.098,end:.262,stride:.376,gap:.525,range:1.279,part:'elbow',force:2.719},
 {key:7,id:'sweep',name:'扫堂腿',tip:'俯身扫向脚下',time:.869,start:.208,end:.621,stride:.284,gap:.94,range:1.76,part:'foot',force:1.97,launch:1.31,sweep:true},
 {key:8,id:'knee',name:'飞膝',tip:'短距离腾空顶膝',time:.715,start:.194,end:.444,stride:1.14,gap:.586,range:2.12,part:'knee',force:3.514,launch:2.796,air:[.111,.579,.334]},
 {key:9,id:'roll',name:'翻滚',tip:'配合 WASD 闪避',time:.717,start:0,end:0,stride:2.621}
]
export const shortcuts=Object.fromEntries(moves.flatMap(m=>[['Digit'+m.key,m.key],['Numpad'+m.key,m.key]]))
const targets=g=>g.room?(g.room.g.guests||[]):g.world.people.list
const canTouch=l=>(!l.impact||l.impact.stage==='stagger'&&l.impact.time>.128)&&!(l.grace>0)
const floorOf=(g,l)=>l.indoor?l.a.root.position.y:g.space.floor(l.x,l.z)
function clear(g,l,floor,h){
 const p=g.player
 if(Math.abs(p.y-floor)>.48)return false
 // Check both the limb and the lower line of approach. A raised foot
 // may clear a parked scooter while the player's torso cannot pass it.
 const path=y=>g.space.probe({x:p.x,z:p.z,y},{x:l.x,z:l.z,y},.051,true)>.998
 return path(p.y+h)&&(h<1.041||path(p.y+.962))
}
function direction(g,m){
 const c=g.cam.yaw
 if(m.id==='roll'){
    const k=key=>Number(g.keys.has('Key'+key))
    const pad=g.ui?.touch
    const x=clamp(k('D')-k('A')+(pad?.x||0),-1,1),z=clamp(k('W')-k('S')+(pad?.forward||0),-1,1)
    return x||z?wrap(c+Math.atan2(x,z)):c
 }
 // A slight assist inside the view cone. The attack stays on its chosen
 // heading after windup, so a runner can still slip out of reach.
 let best=Infinity,yaw=c
 for(const l of targets(g)){
    if(!canTouch(l))continue
    const d=dist(g.player,l)
    if(d>m.range||d<.086)continue
    const a=aim(g.player,l),delta=wrap(a-c)
    if(Math.abs(delta)>(g.fp?.485:.738))continue
    const score=d+.85*Math.abs(delta)
    if(score<best&&clear(g,l,floorOf(g,l),m.id==='sweep'?.268:1.088)){
       best=score;yaw=a
    }
 }
 return yaw
}
export function advanceSkill(g,a,dt){
 const {m,yaw}=a,p=g.player,space=g.space
 const roll=m.id==='roll'
 const from=roll?0:m.air?.[0]??0,to=roll?1:m.air?.[1]??m.end
 const step=t=>smooth(roll?.083:from,roll?.914:to,roll?t/m.time:t)
 const prev=a.t
 a.t=Math.min(m.time,a.t+dt)
 a.phase=a.t/m.time
 const fx=Math.sin(yaw),fz=-Math.cos(yaw)
 let stride=m.stride*(step(a.t)-step(prev))
 if(m.air){
    const [start,end,height]=m.air,u=clamp((a.t-start)/(end-start),0,1)
    // Clamp BEFORE horizontal collision resolution. A player who started
    // below a low canopy must never be pushed out of its full footprint.
    a.lift=clamp(4*height*u*(1-u),0,Math.max(0,space.ceiling(p,.33)-p.y-1.78))
    if(prev<end&&a.t>=end)g.audio.step()
 }
 if(stride>0){
    for(const l of targets(g)){
       if(l.impact&&l.impact.stage!=='stagger')continue
       const x=l.x-p.x,z=l.z-p.z,front=x*fx+z*fz
       if(front<=0||front>stride+1.36)continue
       const side=Math.abs(x*fz-z*fx)
       const limit=roll?.53:m.gap
       if(side<limit*.89&&Math.abs(p.y-floorOf(g,l))<.54){
          stride=Math.min(stride,Math.max(0,front-Math.sqrt(limit*limit-side*side)))
       }
    }
    const oldX=p.x,oldZ=p.z
    space.move(p,fx*stride,fz*stride,.329,0,p.y,1.773+a.lift)
    const level=space.floor(p.x,p.z,p.y)
    if(Math.abs(level-p.y)>.365){p.x=oldX;p.z=oldZ}
    else p.y=level
 }
 if(m.air)a.lift=Math.max(0,Math.min(a.lift,space.ceiling(p,.33)-p.y-1.78))
 if(!a.sound&&a.t>=Math.max(.042,m.start-.03)){
    a.sound=true
    g.audio.noise(roll?750:m.part==='fist'?1860:1300,roll?.373:m.sweep?.321:.186,roll?.176:.144)
 }
}

// Track the striking joint on the same animated mesh that is drawn to screen.
// No invisible sector or proximity-only damage. Test the segment between
// samples against a vertical capsule to avoid misses on low frame rates.
export function sampleContact(hero,a,pt){
 const l=hero.limbs[a.side===1?1:0],part=a.m.part
 if(part==='foot')return l.foot.localToWorld(pt.set(0,-.062,-.111))
 if(part==='knee')return l.shin.localToWorld(pt.set(0,0,-.064))
 if(part==='elbow')return l.fore.localToWorld(pt.set(0,0,0))
 return l.wrist.localToWorld(pt.set(0,-.091,0))
}
export function sweepContact(from,to,l,floor,radius,scale=1){
 const x=from.x-l.x,z=from.z-l.z,dx=to.x-from.x,dz=to.z-from.z
 const w=clamp(-(dx*x+dz*z)/(dx*dx+dz*dz||1),0,1)
 const y=lerp(from.y,to.y,w)
 const lo=floor+(l.seated?.47:.145)*scale,hi=floor+(l.seated?1.34:1.632)*scale
 const dy=y-clamp(y,lo,hi)
 return (x+dx*w)**2+(z+dz*w)**2+dy*dy<=(radius*scale)**2
}
export class Skills{
 constructor(game){
    this.g=game
    this.pt=new Vector3();this.knee=new Vector3()
    this.reset()
 }
 reset(){
    this.current=null;this.queue=[];this.streak=0;this.lastHit=-Infinity
    this.rideKick=null;this.nextKick=0
    this.lastEnd=-Infinity;this.lastMove=0;this.lastSide=-1
    this.feedback=null;this.framing=0;this.fx?.clear()
 }
 get canKick(){
    const g=this.g
    return !g.takeover?.locked&&twoWheels(g.player.ride)&&!g.flying&&!g.room&&!g.inPhoto&&!g.hoops&&!g.sport&&!g.push&&!g.race&&!g.taking
 }
 kick(side){
    const g=this.g
    if(!this.canKick||!g.active||Math.abs(side)!==1)return
    if(this.rideKick){
       if(!this.nextKick)this.nextKick=side
       return
    }
    const m={id:side<0?'rideLeft':'rideRight',name:side<0?'左侧踹':'右侧踹',part:'foot',
             riding:true,side,start:.156,end:.422,time:kickTime,force:4.3,launch:2.13}
    this.rideKick={m,side,vehicle:g.player.ride,t:0,phase:0,hit:new Set(),prev:new Vector3(),sampled:false}
 }
 tickKick(dt){
    const a=this.rideKick,g=this.g
    if(!a)return
    if(!this.canKick||a.vehicle!==g.player.ride){this.reset();return}
    const prev=a.t
    a.t=Math.min(a.m.time,a.t+dt)
    a.phase=a.t/a.m.time
    if(prev<.126&&a.t>=.126)g.audio.noise(1560,.213,.176)
    if(a.t>=a.m.time){
       const next=this.nextKick
       this.rideKick=null;this.nextKick=0
       if(next)this.kick(next)
    }
 }
 contactKick(){
    const a=this.rideKick,g=this.g
    if(!a||a.t<a.m.start-.035||a.t>a.m.end+.024||!this.canKick)return
    const {vehicle:v,m,side}=a,pt=sampleContact(g.hero,a,this.pt)
    if(!a.sampled){a.prev.copy(pt);a.sampled=true}
    if(a.t>=m.start&&a.t<=m.end){
       this.fx?.sample(pt,g.t,m)
       const knee=g.hero.limbs[side===1?1:0].shin.getWorldPosition(this.knee)
       const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
       let nearest=Infinity,one=null
       // Only the side of the chosen leg may register. Bumper contacts
       // have already run this step. They cannot also count as side kicks.
       if(!a.hit.size)for(const l of g.world.people.list){
          if(l.impact||l.grace>0)continue
          const dx=l.x-v.x,dz=l.z-v.z,across=(dx*c+dz*s)*side
          if(across<.435||across>1.78||Math.abs(dx*s-dz*c)>1.27)continue
          const floor=floorOf(g,l),scale=l.a.root.scale.x
          if(!sweepContact(a.prev,pt,l,floor,.343,scale)&&!sweepContact(knee,pt,l,floor,.279,scale))continue
          if(!clear(g,l,floor,Math.max(.22,pt.y-g.player.y)))continue
          const d=(pt.x-l.x)**2+(pt.z-l.z)**2
          if(d<nearest){nearest=d;one=l}
       }
       if(one){
          const speed=clamp(v.speed,-5,13.6)
          m.force+=Math.abs(speed)*.153
          m.launch+=Math.abs(speed)*.083
          // The impulse points away from the saddle with a little inherited
          // travel velocity. Looking behind does not swap the kicking leg.
          const angle=v.yaw+side*(Math.PI/2-Math.atan2(speed*.21,m.force))
          this.hit(one,a,pt,angle)
       }
    }
    a.prev.copy(pt)
 }
 // Number keys in lessons, cameras, sports and menus retain their own meaning.
 get free(){
    const g=this.g,r=g.room
    return g.life.allowed&&!g.inPhoto&&!r?.cupping&&!r?.visualQuiz&&!r?.match&&!r?.show&&!g.player.duck
 }
 press(key){
    const m=moves[key-1],g=this.g
    if(!m||!this.free)return
    if(g.life.seat||g.life.tray){
       g.note(g.life.seat?'按 E 起身后再用招式':'手里还有餐饮',g.life.seat?'':'按 Y 享用后再试','person')
       return
    }
    if(this.current){
       if(this.queue.length<2)this.queue.push(key)
       return
    }
    if(g.life.current)g.life.stop()
    this.begin(m)
 }
 begin(m){
    const g=this.g,p=g.player
    const link=g.t-this.lastEnd<.53
    const side=m.id==='punch'&&this.lastMove===1&&link?-this.lastSide:1
    this.lastMove=m.key;this.lastSide=side
    const yaw=direction(g,m)
    this.current={m,yaw,t:0,phase:0,lift:0,side,hit:new Set(),prev:new Vector3(),sampled:false,sound:false}
    Object.assign(p,{yaw,vx:0,vy:0,vz:0,speed:0})
    g.kickAt=undefined
 }
 tick(dt){
    if(this.rideKick)this.tickKick(dt)
    const a=this.current
    if(!a)return false
    if(!this.free){this.reset();return false}
    advanceSkill(this.g,a,dt)
    if(a.t>=a.m.time){
       this.lastEnd=this.g.t;this.current=null
       if(this.queue.length)this.begin(moves[this.queue.shift()-1])
    }
    return true
 }
 contact(){
    if(this.rideKick){this.contactKick();return}
    const a=this.current,g=this.g
    if(!a?.m.part||a.t<a.m.start-.026||a.t>a.m.end+.034)return
    const {m}=a,pt=sampleContact(g.hero,a,this.pt)
    if(!a.sampled){a.prev.copy(pt);a.sampled=true}
    if(a.t>=m.start&&a.t<=m.end){
       this.fx?.sample(pt,g.t,m)
       if(!a.hit.size||m.sweep){
          const radius=m.part==='foot'?.352:m.part==='fist'?.321:.348
          let nearest=Infinity,one=null
          for(const l of targets(g)){
             if(a.hit.has(l)||!canTouch(l))continue
             const d=dist(l,g.player)
             if(d>1.582||d<.055)continue
             const floor=floorOf(g,l)
             if(!sweepContact(a.prev,pt,l,floor,radius,l.a.root.scale.x)){
                if(!m.sweep)continue
                // A person inside the arc can also meet the shin.
                const knee=g.hero.limbs[1].shin.getWorldPosition(this.knee)
                if(!sweepContact(knee,pt,l,floor,.279,l.a.root.scale.x))continue
             }
             if(!m.sweep&&Math.abs(wrap(aim(g.player,l)-a.yaw))>1.17)continue
             if(!clear(g,l,floor,Math.max(.14,pt.y-g.player.y)))continue
             if(m.sweep)this.hit(l,a,pt)
             else if(d<nearest){nearest=d;one=l}
          }
          if(one)this.hit(one,a,pt)
       }
    }
    a.prev.copy(pt)
 }
 hit(l,a,pt,angle){
    const g=this.g,m=a.m
    a.hit.add(l)
    if(!l.indoor&&g.world.crowd?.blocks(g,l,m)){
       g.audio.noise(630,.088,.163)
       g.note('对方格挡','可以拉开距离，或用扫堂腿','bolt')
       return
    }
    if(!l.indoor)g.world.crowd?.provoke(g,l,m)
    this.streak=g.t-this.lastHit<1.39?this.streak+1:1
    this.lastHit=g.t
    this.feedback={m,streak:this.streak}
    const yaw=angle??aim(g.player,l)
    meleeImpact(l,m,floorOf(g,l),yaw,a.side)
    g.honors?.add('strikes')
    this.fx?.flash(pt,g.t,yaw,!!m.launch)
    if(a.hit.size===1){
       g.audio.noise(m.launch?760:1080,.146,m.launch?.44:.323)
       g.audio.tone(m.launch?129:166,54,m.launch?.175:.117,.115)
    }
 }
}
