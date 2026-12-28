import {local,clamp} from './math.js'
import {perimeter,relative} from './outlines.js'

// West façade coordinate frame. x points south on the site, z points west.
// Four camera calibration in tools/library-solve.py. The terrace + stairs are
// shared by the site plan, collision mesh, navigator and exterior renderer.
// The part below the visible flight is playable level design, not survey data.
export function westTerrace(p,lib){
 const face=perimeter(lib.ring)[lib.front]
 const t={x:face.x,z:face.z,angle:face.angle,kind:'portico',
   apron:4.4,end:14.08,width:13.36,outer:17.47,rise:1.57,stairs:10,
   rim:21.18,ramp:23.54,wall:26.51,rampEnd:17.35,lower:-2.46,steps:16}
 const {apron,end,width,rim}=t
 p.terraces.push(t)
 p.depressions=[-1,1].map(side=>{
    const ring=[[width,apron],[rim,apron],[rim,end],[width,end]].map(([u,z])=>local(t,u*side,z))
    return {ring,side,lower:t.lower,portal:side<0?'下沉广场餐厅':''}
 })
 return t
}
export function terraceHeight(t,x,z){
 const localPoint=relative({x,z},t)
 const d=localPoint.z,u=Math.abs(localPoint.x)
 if(t.kind==='landing'){
   if(d<.55||d>2.62||!t.both&&localPoint.x< -t.half||u>t.half+t.length)return
   return .061+.249*clamp(1-(u-t.half)/t.length,0,1)
 }
 if(u>t.wall+.04||d< -1.88||d>t.outer+.01)return
 const level=.061
 if(u<=t.width){
    return level+t.rise*clamp((t.outer-d)/(t.outer-t.end),0,1)
 }
 if(d<=t.apron)return level+t.rise
 if(u<=t.rim&&d<=t.end)return level+t.lower*clamp((t.rim-u-.38)/5.0,0,1)
 if(u>=t.ramp&&d<t.rampEnd)return level+t.rise*(t.rampEnd-d)/(t.rampEnd-t.apron)
}
