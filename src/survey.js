// Object ids, source heights and campus-specific observations are separate. No
// scale factor is applied at scene load. All dynamic locations use the same origin.
import osm from './survey-osm.js'
import atlas from './survey-atlas.js'
import cmab from './survey-cmab.js'
import cbmf from './survey-cbmf.js'
import stories from './stories.js'
import samples from './survey-height.js'
import {aim,angleOf,vec,dist,local,rotate,PI,HALF,clamp} from './math.js'
import {clockwise,fit,perimeter,extents,nearestEdge,atEdge,sideName,section,projection} from './outlines.js'

export function sitePlan(campus,index){
 const p={...campus,index,seed:10999+index*6143,buildings:[],roads:[],areas:[],sports:[],yards:[],gates:[],trees:[],extras:[],stops:[],vehicles:[],loops:[],outside:[],walls:[],planted:[],races:[],errands:[],lanes:[],terraces:[],beds:[],isSurvey:true}
 const source=osm[index],volumes=atlas[index]
 const [X,Z,w,d]=source.size
 Object.assign(p,{w,d,offset:{x:X,z:Z},bounds:{x:w/2,z:d/2,w:w+32,d:d+32}})
 const at=(x,z)=>vec(x+X,z+Z)
 const toPt=([x,z])=>at(x,z)
 function raw(ref){
   if(Array.isArray(ref))return ref
   const key=typeof ref==='number'?'w'+ref:ref
   const r=source.shapes[key]||volumes.surfaces[key]?.[2]||cmab[index][key]?.[1]||cbmf[index][key]?.[4]
   if(!r)throw Error(p.name+' 缺少几何来源 '+key)
   return r
 }
 const ring=ref=>clockwise(raw(ref).map(toPt))
 const baseKey=ref=>typeof ref==='number'?'w'+ref:typeof ref==='string'?ref:null
 function spawn(x,z,yaw){p.spawn={...at(x,z),yaw}}
 function building(ref,name,floors,style='ivory',face='s',props={}){
   const sourceKey=baseKey(ref)||props.baseKey||null
   const facts=volumes.surfaces[props.heightKey||sourceKey]
   const surveyKey=props.heightKey||sourceKey
   const independent=cbmf[index][surveyKey]
   const profile=samples[index][name]
   const stat=props.sample&&[, 'P50','P75','P95','max'].indexOf(props.sample)
   if(props.sample&&(!profile||stat<1))throw Error('缺少栅格统计 '+name)
   const height=props.flat?0:props.height??(stat?profile[stat]:facts?.[0]??independent?.[2])
   let outline=ring(ref)
   if(props.trim){
     const [axis,a,b]=props.trim,off=axis==='x'?X:Z
     outline=section(outline,axis,a+off,b+off)
   }
   const b={...fit(outline,face,props.front),name,style,floors,sourceKey,height:height||0,
     heightKey:surveyKey,profile,cmabID:cmab[index][sourceKey]?.[0],cbmfID:cbmf[index][sourceKey]?.[1],heightSource:stat?'sample':independent&&!props.height?'cbmf':null,variance:facts?.[1],evidence:sourceKey?.startsWith('w')?'osm':sourceKey?.startsWith('b')?'cbmf':sourceKey?.startsWith('c')?'cmab':sourceKey?'atlas':'plan',...props}
   if(!height&&!b.flat)throw Error('未给出高度依据 '+p.name+' '+name)
   p.buildings.push(b)
   return b
 }
 // Independent LoD1 context layer. The source contains the selected records
 // only. No repeated stand-ins, hidden random towers or invented street grid.
 for(const key of volumes.surroundings){
   const shape=ring(key),h=volumes.surfaces[key][0]
   p.outside.push({...extents(shape),ring:shape,height:h,sourceKey:key})
 }
 function path(ref,width,type='road',name='',note){
   const points=raw(ref).map(toPt),key=baseKey(ref)
   let longest=null
   for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i]
     if(dist(a,b)<.04)continue
     const item={a,b,w:width,name:'',type,sourceKey:key,note}
     p.roads.push(item)
     if(!longest||dist(a,b)>dist(longest.a,longest.b))longest=item
   }
   if(longest)longest.name=name
   return points
 }
 function zone(ref,type='pave'){
   const pts=ring(ref)
   const ob={...extents(pts),type,ring:pts,sourceKey:baseKey(ref)}
   p.areas.push(ob)
   return ob
 }
 function area(x,z,w,d,type='pave',angle=0){
   const center={...at(x,z),angle}
   const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>local(center,a*w/2,b*d/2))
   const item={...center,w,d,type,ring:pts}
   p.areas.push(item)
   return item
 }
 function sport(x,z,w,d,kind='track',angle=0,props={}){
   const item={...at(x,z),w,d,kind,angle,...props}
   p.sports.push(item)
   return item
 }
 function field(ref,kind='track',props={}){
   const edges=ring(ref),r=fit(edges,'s',props.front)
   return sport(r.x-X,r.z-Z,r.w,r.d,kind,r.angle,{ring:edges,sourceKey:baseKey(ref),...props})
 }
 // A mapped gate can coincide with a vertex. Clip every incident wall by
 // projecting its opening onto the segment, including the previous segment.
 function gate(pos,width,name,face,extra={}){
   const pt=typeof pos==='number'?toPt(raw('n'+pos)[0]):toPt(pos)
   const angle=angleOf(face)
   const g={...pt,angle,w:width,side:sideName(angle),name,sourceKey:typeof pos==='number'?'n'+pos:null,...extra}
   p.gates.push(g)
   return g
 }
 function boundary(ring,doors,style='fence'){
   for(const e of perimeter(ring)){
     const cuts=[]
     for(const g of doors){
       const t=projection(e,g)
       if(dist(atEdge(e,t),g)>g.w/2+.25)continue
       const dot=(g.x-e.a.x)*(e.b.x-e.a.x)/e.len+(g.z-e.a.z)*(e.b.z-e.a.z)/e.len
       // A photographed plaza or solid return can occupy more of a
       // boundary than the actual opening in the gate.
       const half=(g.forecourt??g.w)/2
       const east=g.forecourtEast??half
       const reverse=e.a.x>e.b.x
       cuts.push([clamp(dot-(reverse?east:half),0,e.len),clamp(dot+(reverse?half:east),0,e.len)])
     }
     let prev=0
     for(const [a,b] of [...cuts.sort((a,b)=>a[0]-b[0]),[e.len,e.len]]){
       if(a-prev>.12){
         const midpoint=atEdge(e,(a+prev)/2)
         p.walls.push({...midpoint,len:a-prev,angle:e.angle,style})
       }
       prev=Math.max(b,prev)
     }
   }
 }
 function yard(ref,exits=[],name='',fenced=true){
   const r=ring(ref)
   const y={...extents(r),ring:r,sourceKey:baseKey(ref),name}
   p.yards.push(y)
   const doors=exits.map(([pos,width,label,side,props])=>{
     const pt=typeof pos==='number'?raw('n'+pos)[0]:pos
     const q=nearestEdge(r,toPt(pt))
     return gate([q.x-X,q.z-Z],width,label,side||q.edge.angle,{sourceKey:typeof pos==='number'?'n'+pos:null,...props})
   })
   if(fenced)boundary(r,doors)
   return doors
 }
 function prop(type,x,z,face='s',detail='',data={}){
   const e={type,...at(x,z),angle:angleOf(face),detail,...data}
   p.extras.push(e)
   return e
 }
 function trees(kind,scale,...pts){
   for(const pair of pts)p.trees.push({...toPt(pair),kind,scale:pair[2]??scale})
 }
 function row(a,b,count,kind='plane',scale=1){
   const pts=[]
   for(let i=0;i<count;i++){
     const f=count===1?0:i/(count-1)
     pts.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])
   }
   trees(kind,scale,...pts)
 }
 function stop(x,z,tx,tz,props={}){
   const n=p.stops.length, [name,kind,text]=stories[index].visits[n]
   const a=at(x,z),b=at(tx,tz)
   const v={id:p.id+'-'+n,name,kind,text,...a,tx:b.x,tz:b.z,yaw:aim(a,b),...props}
   p.stops.push(v)
   return v
 }
 function spot(b,gap=9,offset=0,props={}){
   const side=perimeter(b.ring)[b.front]
   const pt=local(side,offset,gap)
   return stop(pt.x-X,pt.z-Z,side.x-X,side.z-Z,props)
 }
 function ride(type,x,z,yaw=0,color){p.vehicles.push({type,...at(x,z),yaw,color})}
 function lane(ref,offset,speed=7,count=4){
   const route=raw(ref).map(toPt)
   if(route[0].x>route.at(-1).x)route.reverse()
   p.lanes.push({route,offset,speed,count})
 }
 function loop(...points){p.loops.push(points.map(toPt))}
 function race(name,time,...points){p.races.push({name,time,points:points.map(toPt)})}
 function circuit(name,time,s,trackLane=.5){
   const r=s.w*.5-trackLane,straight=(s.d-s.w)*.5
   const pts=[]
   for(const k of [-1,1]){
     for(let j=0;j<=6;j++){
       const phi=j*PI/6
       pts.push(local(s,k*r*Math.cos(phi),k*(straight+r*Math.sin(phi))))
     }
     pts.push(local(s,-k*r,0))
   }
   pts.unshift(pts.at(-1))
   p.races.push({name,time,points:pts})
 }
 p.errands=stories[index].errands.map(v=>({...v}))
 campus.build({p,source,volumes,at,ring,raw,spawn,building,path,zone,area,sport,field,gate,yard,prop,trees,row,stop,spot,ride,lane,loop,race,circuit})
 if(p.stops.length!==stories[index].visits.length)throw Error(p.name+'打卡点数量与存档不符')
 return p
}
