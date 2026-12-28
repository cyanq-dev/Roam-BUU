import {perimeter,relative} from './outlines.js'
import {clamp,local} from './math.js'

// Registration of the stair on the west side of 09. Control lines on the
// BUU general plan are the long west wall and both end walls. The landing
// heights are image fits (tools/sports-solve.py), not surveyed spot levels.
export function gymStair(p,b){
 const e=perimeter(b.ring)[b.front]
 const at=(402-395.5)*e.len/635
 // Joint fit: the diagram understates the width. The ground image also
 // shows the flight at about .20 of the building length.
 const t={...local(e,at,0),angle:e.angle,offset:at,kind:'gym',half:12.687,outer:17.585,
     top:6.038,landing:11.086,middle:12.817,h:5.035,hm:2.58}
 p.terraces.push(t)
 b.stairs=t
 // The visible two banks run along the north/south passage below the steps.
 // A game object, separate from the permanent location of the building.
 const slot=.868-t.half+(4.5/35)*15.45
 p.locker={...local(t,slot,8.586),yaw:-t.angle,t,slot,kind:'locker',caption:'体育中心 · 临时存包处'}
 return t
}
export function gymRise(t,d){
 if(d<=t.top)return t.h
 if(d<t.landing)return t.h-(t.h-t.hm)*(d-t.top)/(t.landing-t.top)
 if(d<t.middle)return t.hm
 return t.hm*clamp((t.outer-d)/(t.outer-t.middle),0,1)
}
// Blue concrete tiers, and two flights sharing a turning landing. Use
// the same section for tread geometry, camera collision and foot height.
export const bleacher={platform:2.73534,walkway:2.06987,top:4.60981,
  end:24.17536,portal:4.3288,bank:5.78979,back:4.63172,rows:7,aisle:1.071,
  landing:2.339,turn:3.244,lip:4.217,
  col:7.403,centre:14.671,last:22.249}
export function standStep(a,d,round=false){
 const {platform,walkway,top,end,portal,bank,back,rows,aisle,landing,turn,lip,col,centre,last}=bleacher
 if(d<0||d>back+.06||a>end+.01)return
 const up=(t,n)=>round?Math.ceil(t*n)/n:t
 if(a<portal)return platform
 if(a<bank)return d<landing?.061+(walkway-.061)*up(d/landing,12):
          walkway+(platform-walkway)*up(clamp((d-turn)/(lip-turn),0,1),4)
 if(a<col)return walkway
 const t=clamp((d-aisle)/(back-aisle),0,1)
 return walkway+(top-walkway)*up(t,rows*(a>last||Math.abs(a-centre)<.655?2:1))
}
export function stairHeight(t,x,z,feet=0){
 const a=relative({x,z},t)
 if(t.kind==='stand')return standStep(Math.abs(a.x),-a.z)
 if(t.kind==='podium')return Math.abs(a.x)<=t.half&&a.z>=0&&a.z<=t.d ? .061+t.h : undefined
 if(t.kind==='gym'){
    if(Math.abs(a.x)>t.half+.06||a.z<-.01||a.z>t.outer)return
    const h=gymRise(t,a.z)
    // A runner already on the flight follows its treads. Below the riser,
    // the same X/Z pair belongs to the covered passage at ground level.
    return feet+1.29<h ? .061 : h+.061
 }
 if(t.kind==='science'||t.kind==='flight'){
    if(Math.abs(a.x)>t.half+.1||a.z<0||a.z>t.d)return
    if(t.landing){
        const u=(t.d-t.lip-t.landing)/2,q=t.d-a.z
        const rise=clamp(q,0,u)+clamp(q-u-t.landing,0,u)
        return .061+t.h*rise/(2*u)
     }
     return .061+t.h*clamp((t.d-a.z)/(t.d-t.lip),0,1)
 }
 if(t.kind==='meal'){
    if(a.z>t.d||a.z<0||Math.abs(a.x)>t.span*.5)return
    const u=a.x+t.span*.5
    return .061+t.h*(t.split*clamp(u/t.first,0,1)+(1-t.split)*clamp((u-t.second)/t.final,0,1))
 }
}

// Narrow approach to the photographed stair: its lower guard and AC
// cage leave less space than the route grid spacing. Link the two sides
// explicitly and still test each link for parked vehicles and walls.
export function stairLink(plan,q){
 for(const t of plan.terraces||[]){
    if(t.topTurn){
       const v=relative(q,t)
       const inFlight=Math.abs(v.x)<t.half+.09&&v.z>=0&&v.z<=t.d
       const turning=v.x*t.topTurn>=t.half&&v.x*t.topTurn<5.619&&v.z>=0&&v.z<t.lip
       if(!inFlight&&!turning)continue
       return {t,inside:local(t,0,t.lip*.5),mouth:local(t,0,t.d+.451),exit:local(t,0,t.d+1.442)}
    }
    if(t.kind!=='meal')continue
    const a=relative(q,t)
    if(a.x< -t.span*.5-.085||a.x>t.span*.5||a.z<0||a.z>t.d)continue
    const lo=-t.span*.5
    return {t,inside:local(t,lo+.735,2.059),mouth:local(t,lo-.641,2.059),exit:local(t,lo-1.083,3.628)}
 }
}

