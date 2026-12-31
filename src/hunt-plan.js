import {aim,clamp,dist,walk,wrap} from './math.js'

export const HIDE_RADIUS=34,PREP=12
export const point=p=>({x:p.x,z:p.z})
export function visible(space,a,b,pad=.085){
 if(Math.abs((a.y??.06)-(b.y??.06))>1.47)return false
 const eye=p=>({...point(p),y:(p.y??.06)+.76})
 return space.probe(eye(a),eye(b),pad,true)>.999
}
export function inReach(space,a,b,hide){
 return dist(a,b)<=(hide?2.75:a.bike||b.bike?2.42:1.82)&&visible(space,a,b)
}
export function direction(a,b,yaw){
 return ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(wrap(aim(a,b)-yaw)*4/Math.PI)+8)%8]
}
// Both roles originate on the same outdoor campus paths. The walkable test
// rules out points on terraces behind a building or across a blocked gate.
export function huntSite(g){
 const {p,space}=g.world
 const origins=[g.world.street.spot('flag'),...p.races[0].points,p.spawn].filter(Boolean)
 let best=0,site
 for(const a of origins){
    if(!space.free(a,1.15)||Math.abs(space.floor(a.x,a.z)-.06)>.15)continue
    for(let n=0;n<16;n++){
       const yaw=n*Math.PI/8
       const b=walk(a,yaw,47),t=space.probe(a,b,1.14,true)
       const clear=t*47-1.52
       const d=clamp(clear,0,12)
       if(d<6||clear<=best)continue
       const q=walk(a,yaw,d)
       if(space.free(q,1.19)&&Math.abs(space.floor(q.x,q.z)-.06)<.16){
          best=clear;site={start:{...point(a),yaw},away:{...q,yaw}}
          if(clear>=45)return site
       }
    }
 }
 if(site)return site
 const a=space.place(p.spawn,.73),yaw=a.yaw||0
 return {start:{...point(a),yaw},away:{...point(space.place(walk(a,yaw,9),.73)),yaw}}
}
export function hideProps(g,center){
 const {space}=g,spots=[]
 for(let i=1;i<=160&&spots.length<28;i++){
    const d=5+((i*23)%28),q=walk(center,i*2.399963,d)
    if(!space.free(q,.51)||Math.abs(space.floor(q.x,q.z)-.06)>.18||
       spots.some(s=>dist(s,q)<2.67)||g.world.g.doors.some(k=>dist(q,k)<2))continue
    spots.push({...q,form:1+spots.length%3})
 }
 return spots
}
export function wayTo(g,p,q){
 if(visible(g.space,p,q,.39))return [point(p),point(q)]
 const line=g.world.routes.route(p,q,8)
 return line.length>=2?line:[point(p),point(q)]
}
export function steerTo(g,a,goal,dt,limit){
 if(!a.line?.length||a.replan<=0||dist(a.line.at(-1),goal)>3){
    a.line=wayTo(g,a,goal);a.replan=.38
 }
 a.replan-=dt
 const path=a.line
 while(path.length>2&&(dist(a,path[1])<.76||visible(g.space,a,path[2],.37)))path.splice(1,1)
 const q=path[1],d=dist(a,q),yaw=aim(a,q)
 const rad=wrap(yaw-a.yaw)
 a.yaw+=clamp(rad,-dt*(a.bike?3.1:6.6),dt*(a.bike?3.1:6.6))
 const target=Math.abs(rad)>1.02?.67:Math.min(limit,d*3.35)
 a.speed+=clamp(target-a.speed,-dt*20,dt*(a.bike?7.7:18))
 const old=point(a),u=walk(a,a.yaw,Math.min(d,a.speed*dt))
 g.space.move(a,u.x-a.x,u.z-a.z,.347,0,a.y,1.69)
 const moved=dist(a,old)
 a.y=g.space.floor(a.x,a.z,a.y)
 if(moved<.32*dt&&a.speed>1){a.blocked+=dt;a.speed*=.65}else a.blocked=0
 if(a.blocked>.28){a.replan=0;a.yaw+=.96;a.blocked=0}
 a.phase+=moved*2.34
 a.steer=clamp(rad,-1,1)
}
export function legalSite(g,site){
 const check=q=>q&&[q.x,q.z,q.yaw].every(Number.isFinite)&&Math.abs(q.yaw)<10&&
   Math.abs(q.x-g.plan.bounds.x)<=g.plan.bounds.w*.5&&Math.abs(q.z-g.plan.bounds.z)<=g.plan.bounds.d*.5&&g.space.free(q,.32,false)
 return !!(site&&check(site.start)&&check(site.away)&&dist(site.start,site.away)<60)
}
