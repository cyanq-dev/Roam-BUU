import {PI,HALF,walk,local,dist,aim,wrap,clamp} from './math.js'

// The same dimensions drive the painted lines, running paths and goal planes.
export function trackMetrics(w,d,survey={}){
  const r=w*.5,st=d-w,n=survey.lanes??(w>65?8:w>42?5:3)
  const lane=survey.laneWidth??(w>65?1.22:w>42?1:.86)
  const fw=(r-lane*n-2.5)*1.82,fd=Math.min(d*.67,fw*1.74)
  const goalW=Math.min(7.32,fw*.29),gh=Math.min(2.44,goalW*.4)
  return {r,st,n,lane,fw:survey.fw??fw,fd:survey.fd??fd,goalW:survey.goalW??goalW,gh:survey.gh??gh}
}
export function runningLane(track,no){
  const p={...track,angle:(track.angle||0)+(track.d<track.w?HALF:0)}
  const {r,st,lane}=trackMetrics(Math.min(p.w,p.d),Math.max(p.w,p.d),p)
  const radius=r-.33-(no+.5)*lane
  const points=[]
  for(let side of [-1,1]){
    for(let i=0;i<=24;i++){
       const a=PI*i/24
       points.push(local(p,side*radius*Math.cos(a),side*(st*.5+radius*Math.sin(a))))
    }
  }
  return points
}

// Follow a closed path. A shoulder-width gap and predictable right-hand passing
// keep two people from steering back into each other. Only statically blocked
// sections need to be re-routed when the player parks a vehicle across a path.
export function walkAgent(l,list,focus,space,nav,dt,time){
  const path=l.route
  let dest=l.detour?.[0]||path[l.next]
  if(!dt)return
  if(dist(l,dest)<(l.runner?.35:.22)){
     if(l.detour?.length)l.detour.shift()
     else l.next=(l.next+l.dir+path.length)%path.length
     dest=l.detour?.[0]||path[l.next]
  }
  if(l.checkAt==null||time>=l.checkAt){
    l.checkAt=time+.52+(l.time%1)*.35
    const end=dist(l,dest)>6?walk(l,aim(l,dest),6):dest
    if(space.probe(l,end,.29,true)<1){
       if(!space.free(path[l.next],.31))l.next=(l.next+l.dir+path.length)%path.length
       const points=nav.route(l,path[l.next])
       if(points.length>=2){
          l.detour=points.slice(1,-1)
          dest=l.detour[0]||path[l.next]
       }
    }
  }
  const goal=aim(l,dest),sx=Math.sin(goal),cz=Math.cos(goal)
  let side=0,speed=1,nx=0,nz=0
  const car=focus.ride?.type==='car',ride=!!focus.ride
  const ahead=1.65+Math.min(l.speed,3.1)*.67
  for(let i=-1;i<list.length;i++){
     const o=i<0?focus:list[i]
     if(o===l)continue
     const dx=o.x-l.x,dz=o.z-l.z
     if(dx>6||dx< -6||dz>6||dz< -6)continue
     const along=dx*sx-dz*cz,cross=dx*cz+dz*sx
     const gap=i<0?(car?2.5:ride?1.47:1.046):.83
     if(along>0&&along<ahead+gap&&Math.abs(cross)<gap){
        const risk=(1-Math.abs(cross)/gap)*clamp((ahead+gap-along)/(ahead*.9),0,1)
        side+=(cross>.041?-1:1)*risk*1.63
        speed=Math.min(speed,1-.78*risk)
     }
     const min=gap*.78,ds=dx*dx+dz*dz
     if(ds<min*min&&ds>.00001){
        const d=Math.sqrt(ds),f=Math.min(1.47,(min-d)*4.6)/d
        nx-=dx*f;nz-=dz*f
     }
  }
  const turn=clamp(side,-1.12,1.12)
  const step=Math.min(l.speed*dt/Math.hypot(speed,turn),dist(l,dest))
  const dx=(sx*speed+cz*turn)*step+nx*dt,dz=(-cz*speed+sx*turn)*step+nz*dt
  const x=l.x,z=l.z
  if(space.move(l,dx,dz,.279))l.checkAt=Math.min(l.checkAt,time+.18)
  const delta=Math.hypot(l.x-x,l.z-z)
  if(delta>.05*dt)l.yaw+=wrap(Math.atan2(l.x-x,z-l.z)-l.yaw)*(1-Math.exp(-dt*8.9))
  l.phase+=delta*(l.runner?2.91:4.41)
  l.energy=delta/dt
}

// One-way lane, metres and seconds. Braking distance also accounts for the
// orientation of a parked or occupied vehicle and people about to step across.
export function laneStep(v,cars,people,parked,player,dt){
  let gap=1e4
  for(const o of cars){
    if(o===v||Math.abs(v.z-o.z)>2.12)continue
    const ahead=(o.x-v.x)*v.sign
    if(ahead>0)gap=Math.min(gap,ahead-5.92)
  }
  for(const b of parked){
    const ahead=(b.x-v.x)*v.sign
    if(ahead>0&&Math.abs(v.z-b.z)<1.14+b.ez)gap=Math.min(gap,ahead-3.47-b.ex)
  }
  for(let i=-1;i<people.length;i++){
    const person=i<0?player:people[i]
    const dx=(person.x-v.x)*v.sign,dz=Math.abs(person.z-v.z)
    if(dx<=0||dx>27||dz>5.44)continue
    const driving=person.ride?.type==='car',limit=driving?3.36:person.ride?2.42:1.78
    const nearZ=person.z-v.z
    const approaching=nearZ*(person.vz??(-Math.cos(person.yaw)*(person.energy||0)))<-.1
    if(dz<=limit+(approaching?2.01:0))gap=Math.min(gap,dx-(driving?5.51:person.ride?4.52:3.59))
  }
  const prev=v.speed
  const wanted=Math.min(v.max,Math.sqrt(Math.max(0,12*gap)),Math.max(0,1.68*gap))
  v.speed=Math.min(prev+clamp(wanted-prev,-13*dt,3.64*dt),Math.max(0,gap/(dt||.001)))
  if(v.speed<.02&&wanted<.024)v.speed=0
  v.braking=prev>v.speed+.003||v.speed<.28
  v.x+=v.speed*dt*v.sign
}
