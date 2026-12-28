import * as T from 'three'
import {gymRise} from './levels.js'
import {PI,HALF,clamp} from './math.js'
import {boxGeo} from './geometry.js'

const top=0xb7ada9,edge=0xb59b8e,line=0x9d827b,silver=0xc9c9c3
function lockers(g,t){
 const pt=g.plan.locker,span=15.45,doors=35,d=span/doors,H=.57
 const metal=0xb8b5af,dark=0x484644
 let hatch,signal
 const bank=(interactive)=>{
    g.box(0,.924,-.092,span,1.744,.799,metal,'trim')
    g.block(0,-.092,span,.806,1.79,'locker')
    g.mark(0,0,span*1.47,1.634)
    g.box(0,.09,.306,span,.092,.027,dark)
    for(let j=0;j<3;j++){
       const y=.354+H*j
       g.box(0,y+.284,.306,span,.012,.016,dark)
       for(let i=0;i<doors;i++){
          const x=(i+.5-doors*.5)*d
          g.box(x-d/2,y,.305,.011,H,.012,dark,'solid',0,false)
          if(interactive&&i===4&&j===2){
             pt.slot=x
             const v=g.point(x,1.042)
             Object.assign(pt,v)
             g.box(x,y,.312,d-.016,H-.019,.024,0x3f403f)
             const mat=g.own(new T.MeshStandardMaterial({color:0xb1b1ab,roughness:.72}))
             const light=g.own(new T.MeshBasicMaterial({color:0xffb32e}))
             const make=(geo,mat,x,y,z,w,h,d)=>{
                const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d)
                return m
             }
             const at=g.point(x-d*.5+.012,.329)
             const pivot=new T.Group()
             pivot.position.set(at.x,y,at.z)
             pivot.rotation.y=g.origin.angle
             const leaf=make(boxGeo,mat,d*.466,0,0,d-.024,H-.021,.024)
             signal=make(boxGeo,light,d*.722,.022,.023,.058,.116,.019)
             pivot.add(leaf,signal)
             g.group.add(pivot)
             hatch=pivot
             continue
          }
          g.box(x+.137,y,.324,.046,.09,.036,0x554e4a,'solid',0,false)
          g.box(x+.121,y-.009,.345,.064,.019,.037,silver,'solid',0,false)
          g.box(x-.079,y+.156,.317,.117,.034,.031,0xdedfd9,'solid',0,false)
          for(let k=-1;k<=1;k++)g.box(x-.043,y-.142+k*.021,.311,.126,.008,.014,0x77736e,'solid',0,false)
       }
    }
 }
 const start=.868-t.half+span*.5
 g.at(start,7.426,0,()=>bank(true))
 g.at(start,9.787,PI,()=>bank(false))
 const state=g.cloakroom={time:-10,stored:false}
 g.tickers.push((dt,clock)=>{
    const v=clamp((clock-state.time)/1.82,0,1)
    const open=Math.min(1,Math.sin(PI*v)*1.5)
    hatch.rotation.y=t.angle-1.65*open
    signal.material.color.setHex(state.stored?0x61e392:0xffb131)
 })
}

// Double flight with a walkable landing, spanning the storage area shown in
// the exam guide. Supports, underside and treads have separate colliders.
export function gymSteps(g,b){
 const t=b.stairs
 const w=2*t.half
 g.at(t.x,t.z,t.angle,()=>{
   pavement(g,t);guards(g,t)
   const {top:hi,landing:mid,middle:lo,outer}=t
   for(const [from,to,steps] of [[.05,hi,0],[hi,mid,16],[mid,lo,0],[lo,outer,16]]){
      const y0=.038+gymRise(t,from),y1=.038+gymRise(t,to)
      const d=to-from,delta=y1-y0,avg=(y0+y1)*.5,z=(from+to)/2
      g.slopeBox(0,avg-.273,z,w,.426,d+.075,delta,0xbcb5b0,'wall')
      if(!steps){
         g.box(0,y0-.044,z,w,.093,d+.034,0xc9c1b6,'stone')
      }
      const n=steps||1
      for(let j=0;j<n;j++){
         const u=from+(j+.5)*d/n,y=y0+delta*j/n
         if(steps){
           g.box(0,y-.105,u,w,.215,d/n+.008,top,'stone')
           g.box(0,y-.02,u+.493*d/n,w,.053,.033,0xe1d8cf,'solid',0,false)
         }
         // Thin beam overhead, so people can come in from either open end.
         g.block(0,u,w,d/n+.008,y-.34,'stair',0,y-.565)
      }
      for(const s of [-1,1]){
         const x=s*t.half
         const n=Math.ceil(d/.786)
         for(let i=0;i<n;i++){
            const v=from+(i+.5)*d/n,y=y0+delta*(i+.5)/n
            g.block(x,v,.276,d/n+.076,y+1.213,'rail',0,y-.588)
         }
      }
   }
   for(const x of [-t.half+.452,0,t.half-.452])for(const z of [5.77,mid+.484]){
      const h=gymRise(t,z),dim=z<hi?.527:.426
      g.box(x,h/2-.132,z,dim,h-.224,dim,z<hi?0xd9d3ce:0x747476,'wall')
      g.block(x,z,dim,dim,h-.371,'column')
   }
   for(let j=-2;j<=2;j++){
      const x=(t.half-.28)*j*.5
      g.box(x,t.h-.496,2.493,.237,.317,4.94,0xb5ada8,'wall')
      g.box(x,t.hm-.481,(lo+mid)*.5,.201,.213,lo-mid+.076,0xaaa196,'wall')
      for(const v of [1.877,3.626]){
         g.pole(x+.66,t.h-.467,v,.119,.063,0xa9a39f,'solid')
         g.pole(x+.66,t.h-.51,v,.093,.041,0xffe8c6,'light')
      }
   }
   const f=t.h
   // Two groups of swing doors in the photograph, one at the stair
   // centre, the other four glass panels farther south. No event banner.
   for(const c of [0,4*2.015]){
      g.box(c,f+1.116,.556,4.081,2.22,.206,0x3d4e55,'clearGlass')
      for(let j=-2;j<=2;j++){
        const x=c+j*1.0075
        g.box(x,f+1.113,.708,.074,2.215,.108,0xa7a69d,'trim')
        if(j%2===0)for(const s of [-1,1])g.pole(x+s*.114,f+1.123,.819,.019,.47,silver,'trim')
      }
      g.box(c,f+1.09,.691,4.036,.054,.062,0xad7c73)
   }
   g.box(0,f+2.839,1.117,24.61,.132,1.518,0x8d9fa0,'clearGlass')
   for(let i=-9;i<=9;i++)g.box(i*1.305,f+2.894,1.183,.072,.084,1.644,silver,'trim')
   g.block(0,.404,w,.876,f+2.17,'glazing',0,f-.083)
   g.block(0,outer,w,.033,2,'noDrive')
   lockers(g,t)
 })
}
// Three tiers visible in the public photograph, with a narrow warm return
// at the very top. Register the horizontal break at the first landing.
export function sportsWall(g,b,w){
 const t=b.stairs,u=2.015,span=u*27,base=t.h,top=b.height,jamb=0x929697
 const mid=t.offset+u*3.5
 // Ground level continues under the upper terrace.
 g.at(mid,0,0,()=>{
    g.box(0,base*.496,.163,span,base-.33,.268,0x364651,'clearGlass')
    g.box(0,.182,.133,span,.343,.453,0xa59a8d,'stone')
    for(let j=0;j<=27;j++){
       const x=j*u-span/2,pillar=j%4===0
       g.box(x,base*.501,.311,pillar?.425:.07,base,pillar?.364:.091,pillar?0x817f7f:0x979b9a,'trim')
    }
    for(const y of [.76,2.03,3.754,4.86])g.box(0,y,.34,span,.063,.098,jamb,'trim')
    const z=.427,lo=14.961,hi=top-2.743
    const row=(lo-base)/13
    g.box(0,(lo+base)*.5,.203,span,lo-base,.294,0x8292a0,'clearGlass')
    for(let i=0;i<=13;i++)g.box(0,base+i*row,z,span,.054,.113,jamb,'trim')
    for(let j=0;j<=27;j++)g.box(j*u-span/2,(lo+base)*.5,z,.058,lo-base,.118,0xbfc3c4,'trim')
    for(const i of [2,6,7,12,15,18,21,25]){
       const x=(i-13)*u,cy=base+11.52*row
       g.box(x,cy,.536,u*.48,row,.084,0x6b808a,'clearGlass')
       g.box(x,cy+row*.47,.651,u*.514,.053,.428,0x8d9090,'trim')
       g.box(x,cy-row*.471,.731,u*.512,.042,.262,0x989995,'trim')
    }
    g.box(0,(lo+hi)*.5,.09,span,hi-lo,.22,0x57636b,'clearGlass')
    const repeats=27*7
    for(let j=0;j<=repeats;j++){
       const x=(j/repeats-.5)*span
       g.box(x,(lo+hi)*.5,.279,.099,hi-lo,.241,0xb4b8bd,'trim')
    }
    g.box(0,lo,z,span,.103,.177,0xa8a9ab,'trim')
    g.box(0,hi,z,span,.186,.256,0x9d665a)
 })
 // Back and return to the metal screen at the roof line.
 const hi=top-2.743
 g.box(0,(hi+b.eave)*.5,-.008,w,hi-b.eave,.31,0x899091,'wall')
 g.box(0,(hi+top)*.5,.14,w,top-hi,.291,0xc1c1bf,'trim')
 g.box(0,(hi+top)*.5,.307,w,.049,.117,0x797877)
 for(let j=-34;j<=34;j++)g.box(w*j/68,(hi+top)*.5,.339,.051,top-hi-.178,.171,jamb,'trim')
 for(let j=-6;j<=7;j++){
    const x=t.offset+(4*j-2)*u
    g.box(x,hi+.364,1.018,.685,.968,1.722,0x97989b,'trim')
 }
 g.box(0,top-.592,1.738,w,.629,.474,0xbebdba,'trim')
 for(let j=-37;j<=37;j++)g.box(j*w/74,top-.592,1.983,.021,.626,.013,0x777774,'solid',0,false)
}
function pavement(g,t){
 const w=2*t.half
 g.tile(0,t.outer/2,54.02,t.outer+.81,0xb5b2af,'pave',.0321)
 g.tile(0,5.442,w,11.99,0x9d9b95,'pave',.0345)
 g.tile(-t.half-3.123,5.937,6.33,5.395,0xa4a09c,'pave',.0342)
 g.tile(-t.half-.298,6.414,.669,5.325,0xc6bfb8,'stone',.036)
 // Drainage channel and two visible manhole covers at the north end.
 g.tile(-t.half-2.635,9.32,5.34,.139,0x69615b,'stone',.038)
 g.tile(-t.half-2.681,9.04,5.43,.488,0xc0bcb7,'stone',.0361)
 g.tile(-t.half-.728,9.64,1.98,.061,0xd79f41,'solid',.044)
 for(const x of [.179,-1.6])g.tile(-t.half+x,10.69,.056,2.17,0xd79f41,'solid',.043)
 for(const [x,z] of [[-3.031,7.05],[-.752,6.171]]){
   const u=x-t.half
   g.pole(u,.044,z,.333,.025,0x75675c,'solid')
   g.pole(u,.052,z,.304,.017,0x63504d,'trim')
   for(let j=-5;j<=5;j++)g.box(u+j*.046,.063,z,.017,.014,2*Math.sqrt(.29**2-(j*.046)**2),0x877670,'solid',0,false)
 }
}
// The stair has mitred corners. Lift at a sloped section is measured
// perpendicular to the pitch. A continuous extruded profile avoids cracks.
function guards(g,t){
 const {top,landing,middle,outer,h,hm}=t
 const links=[[.06,h],[top,h],[landing,hm],[middle,hm],[outer,0]]
 const slope=i=>{
   if(i<0||i>=links.length-1)return 0
   const [z,y]=links[i],[x,w]=links[i+1]
   return Math.atan2(y-w,x-z)
 }
 const edgeAt=r=>links.map(([z,y],i)=>{
    const a=slope(i-1),b=slope(i),k=(a+b)*.5,n=r/Math.cos((a-b)*.5)
    return [z+n*Math.sin(k),y+.052+n*Math.cos(k)]
 })
 const part=(a,b,d,c)=>{
    const profile=new T.Shape([...edgeAt(b),...edgeAt(a).reverse()].map(u=>new T.Vector2(...u)))
    const geo=g.own(new T.ExtrudeGeometry(profile,{depth:d,bevelEnabled:false}))
    for(const s of [-1,1])g.shape(geo,t.half*s+d/2,0,0,1,1,1,c,'stone',-HALF)
 }
 part(-.574,1.131,.256,edge)
 part(1.131,1.183,.296,0xcbb8af)
 part(.299,.318,.265,line)
 const high=edgeAt(1.131),low=edgeAt(-.574)
 for(const s of [-1,1]){
   const x=s*(t.half+.129)
   for(let i=0;i<links.length-1;i++){
      const [z,y]=links[i],[w,v]=links[i+1],len=Math.hypot(w-z,v-y),n=Math.ceil(len/.738)
      for(let j=0;j<n;j++){
         const f=j/n
         const p=(a,k)=>a[i][k]+f*(a[i+1][k]-a[i][k])
         g.beam(x,p(low,1),p(low,0),x,p(high,1),p(high,0),.009,line,'solid',false,false)
      }
   }
 }
}

