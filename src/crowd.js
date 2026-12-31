import {PI,aim,dist,wrap,smooth,lerp} from './math.js'

const lerpYaw=(l,yaw,dt)=>l.yaw+=wrap(yaw-l.yaw)*(1-Math.exp(-dt*10))
const pedestrian=l=>l.host==null&&!l.displaced&&!l.indoor
const available=g=>!g.room&&!g.inPhoto&&!g.flying&&!g.push&&!g.sport&&!g.race&&!g.hoops&&!g.takeover.locked&&!g.duo?.match&&!g.duo?.passenger?.aboard
const clear=(space,l,p)=>Math.abs(space.floor(l.x,l.z)-p.y)<.48&&space.probe({...l,y:p.y+.93},{...p,y:p.y+.93},.11,true)>=.998
function stride(l,space,yaw,speed,dt){
 const x=l.x,z=l.z
 space.move(l,Math.sin(yaw)*speed*dt,-Math.cos(yaw)*speed*dt,.285)
 const moved=Math.hypot(l.x-x,l.z-z)
 l.phase+=moved*3.48;l.energy=dt>0?moved/dt:0
 l.checkAt=0
 lerpYaw(l,yaw,dt)
}

// Time to the front bumper matters more than distance to the car's centre.
// Never side-step into the path of a reversing car, or react through a wall.
export function giveWay(l,v,space,dt){
 if(!v||!dt||Math.abs(v.speed)<4.2||!pedestrian(l))return false
 const dx=l.x-v.x,dz=l.z-v.z
 if(dx*dx+dz*dz>550)return false
 const yaw=v.yaw+(v.slip||0),s=Math.sin(yaw),c=Math.cos(yaw),car=v.type==='car'
 const range=(dx*s-dz*c)*Math.sign(v.speed)-(car?2.18:.95)
 const side=dx*c+dz*s
 if(range<-.35||range>Math.abs(v.speed)*.66||Math.abs(side)>(car?1.78:1.09))return false
 if(space.probe({...l,y:.93},{...v,y:.93},.05,true)<.99)return false
 const across=side>.015?1:side<-.015?-1:l.dir||1
 stride(l,space,yaw+across*PI*.5,3.75,dt)
 l.evade=.38
 return true
}

export function schedule(minute){
 const hour=minute/60
 if(hour>=11.4&&hour<13.4||hour>=17.3&&hour<19.1)return ['去吃饭',/食堂|餐|美食|咖啡/]
 if(hour>=7.2&&hour<11.4||hour>=13.4&&hour<16.7)return ['去上课',/教学|学院|实验|楼/]
 if(hour>=19.1&&hour<22.3)return ['去自习',/图书|阅览|教学/]
 if(hour>=22.3||hour<5.8)return ['回宿舍',/宿舍|公寓|生活/]
 return ['去运动',/操场|体育|球场|运动/]
}

export class CampusCrowd{
 constructor(world){
   this.w=world
   this.active=0;this.next=0;this.id=0
   this.recoil=0;this.guardUntil=0
   world.people.list.forEach((l,i)=>{
     l.personality=(i+world.p.index)%3
     l.traveller=!!(pedestrian(l)&&!l.runner&&l.route&&i%3===1)
   })
 }
 // Schedule one route at a time. Every excursion begins and ends on the
 // walker's original path. Never relocate an NPC to a distant landmark.
 prepare(g,dt){
   const {people:{list},space,p,routes}=this.w
   this.warning=null;this.walker=null
   if(!available(g)){this.recoil=0;return}
   if(g.t<this.next||!list.length)return
   this.next=g.t+1.42
   for(let i=0;i<list.length;i++){
      const l=list[this.id++%list.length]
      if(!l.traveller||l.excursion||l.impact||l.react||l.reaction||l.grace>0||g.t<l.restUntil)continue
      const [activity,pattern]=schedule(g.climate.clock.minute)
      const anchors=p.stops.filter(s=>pattern.test(s.name)&&dist(s,l)>5)
      const spots=anchors.length?anchors:p.stops
      if(!spots.length)return
      const s=spots[(this.id+Math.floor(g.t/15))%spots.length]
      const side=l.time*3.8
      const target=space.place({x:s.x+2.5*Math.sin(side),z:s.z+2.5*Math.cos(side)},.66)
      if(dist(target,l)<4)return
      const path=routes.route(l,target)
      if(path.length<2)return
      l.excursion={route:l.route,next:l.next,dir:l.dir,speed:l.speed,activity:anchors.length?activity:'散步',returning:false,
        dest:path.at(-1),home:path[0],path,deadline:g.t+155}
      l.route=path;l.dir=1;l.next=1;l.checkAt=0;l.detour=null
      l.speed=activity==='去上课'?1.94:1.56
      return
   }
 }
 outing(l,g,dt){
   const plan=l.excursion
   if(!plan)return false
   if(g.t>plan.deadline||plan.returning&&dist(l,plan.home)<.62){
     l.route=plan.route;l.next=plan.next;l.dir=plan.dir;l.speed=plan.speed
     l.excursion=null;l.restUntil=g.t+17;l.detour=null;l.checkAt=0
     return false
   }
   if(!plan.returning&&(dist(l,plan.dest)<.62||plan.rest)){
     plan.rest??=g.t+4.6+l.time*.56
     if(g.t<plan.rest){l.energy=0;lerpYaw(l,l.time,dt*.36);return true}
     plan.returning=true
     l.route=plan.path.slice().reverse();l.next=1;l.checkAt=0;l.detour=null
   }
   return false
 }
 provoke(g,l,m){
    if(!available(g)||!pedestrian(l))return
    // Only one short defensive response per incident. No chain aggro.
    l.react={mode:l.personality===0||g.player.ride?'flee':l.personality===1?'guard':'answer',expires:g.t+4.4,t:0}
    l.reaction=null;l.detour=null
 }
 blocks(g,l,m){
    const r=l.react
    if(!r||r.mode==='flee'||l.impact||!available(g)||r.t<.135||r.t>.86||m.id==='sweep'||m.id==='kick')return false
    return Math.abs(wrap(aim(l,g.player)-l.yaw))<1.2
 }
 step(l,g,dt){
   l.evade=Math.max(0,(l.evade||0)-dt)
   if(!pedestrian(l)||!available(g))return false
   const p=g.player,d=dist(l,p),space=this.w.space
   if(giveWay(l,p.ride,space,dt))return true
   const r=l.react
   if(r){
      r.t+=dt
      if(g.t>r.expires||d>6.6||r.t>(r.mode==='answer'?1.86:1.47)){
        l.react=null;l.checkAt=0
      }else{
        const yaw=aim(l,p)
        if(r.mode==='flee'||p.ride){stride(l,space,yaw+PI,3.65,dt);return true}
        lerpYaw(l,yaw,dt)
        l.energy=0
        if(r.mode==='guard'){
          if(d<1.27)stride(l,space,yaw,-1.15,dt)
          return true
        }
        if(d<3.35&&r.t<.93&&clear(space,l,p)){
           if(d>1.01)stride(l,space,yaw,Math.min(2.8,(d-.85)/Math.max(.05,dt)),dt)
           this.warning=l
        }
        if(r.t>=.94&&!r.hit){
           r.hit=true
           const roll=g.skills.current?.m.id==='roll'
           if(d<=1.38&&p.grounded&&!g.life.seat&&!roll&&g.t>=this.guardUntil&&clear(space,l,p)&&Math.abs(wrap(yaw-l.yaw))<.71){
             this.recoil=.39;this.yaw=yaw;this.guardUntil=g.t+1.8
             g.skills.reset();g.audio.noise(420,.13,.21)
             g.note('受到反击','向侧面移动或翻滚可以躲开','bolt')
           }
        }
        return true
      }
   }
   if(l.excursion&&d<4.3&&!p.ride&&!this.walker)this.walker=l
   if(this.outing(l,g,dt))return true
   return false
 }
 stepPlayer(g,dt){
    if(!this.recoil)return false
    const p=g.player
    if(p.ride||!available(g)||!p.grounded){this.recoil=0;return false}
    const amount=3.4*dt*this.recoil/.39
    const x=p.x,z=p.z
    g.space.move(p,Math.sin(this.yaw)*amount,-Math.cos(this.yaw)*amount,.329,0,p.y)
    const h=g.space.floor(p.x,p.z,p.y)
    if(Math.abs(h-p.y)>.35){p.x=x;p.z=z}else p.y=h
    p.vx=p.vz=p.speed=0
    this.recoil=Math.max(0,this.recoil-dt)
    return true
 }
 posePlayer(g){
    if(!this.recoil||g.player.ride||!available(g))return
    const a=g.hero,w=Math.sin(PI*this.recoil/.39)
    a.chest.rotation.x+=.39*w;a.head.rotation.x-=.21*w
    for(const {arm,fore,s} of a.limbs){arm.rotation.z+=s*.5*w;fore.rotation.x+=.86*w}
 }
 markers(g,add){
    const l=this.warning||this.walker
    if(!l||!available(g)||l.impact)return
    const warn=!!this.warning
    add(l,this.w.space.floor(l.x,l.z)+2.14,warn?'bolt':'person',warn?'反击 · 快闪开':l.excursion?.activity||'散步',warn?'host':'walk')
 }
}
export function defencePose(l){
 const a=l.a,r=l.react
 if(l.evade>0){
    a.head.rotation.y=.8*(l.dir||1);a.chest.rotation.x-=.08
    return
 }
 if(!r||r.mode==='flee')return
 const w=smooth(0,.18,r.t)*(1-smooth(1.24,1.47,r.t))
 const jab=r.mode==='answer'?smooth(.69,.94,r.t)*(1-smooth(.96,1.24,r.t)):0
 a.chest.rotation.y+=w*.28-.57*jab
 for(const {arm,fore,s} of a.limbs){
    const hit=s===1?jab:0
    arm.rotation.x=lerp(arm.rotation.x,.92+.69*hit,w)
    arm.rotation.z=lerp(arm.rotation.z,s*(.31-.24*hit),w)
    fore.rotation.x=lerp(fore.rotation.x,1.86-1.78*hit,w)
    fore.rotation.z=lerp(fore.rotation.z,-s*.32,w)
 }
}
