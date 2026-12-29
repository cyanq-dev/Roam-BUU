import {aim,clamp,dist,lerp,walk,rotate} from './math.js'

// All props are temporary. Ground events reuse the pedestrian graph,
// surveyed race stops and existing court centres of the current campus.
export const challenges=[
 {kind:'flag',name:'校园夺旗',icon:'flag',color:'#55ead4',time:50,goal:'抢到旗，累计持旗 15 秒',stars:'夺旗一次 · 持旗 9 秒 · 抢先达标',
  text:'追上持旗人，近身夺旗。持旗时躲开另外两位选手。翻滚能躲过夺旗，也能快速拉近距离。',
  keys:'WASD 移动　Shift 跑　E 夺旗　空格翻滚',pad:'上推摇杆奔跑 · 靠近点夺旗 · 翻滚闪避'},
 {kind:'spar',name:'擂台切磋',icon:'hand',color:'#ff986b',time:60,goal:'先拿 12 分，防住反击',stars:'拿到 4 分 · 获胜 · 净胜 5 分',
  text:'站进训练场，与社团队员切磋。轻击快，重踢远，连用同一招会被看穿。对手蓄力时可格挡或翻滚。',
  keys:'A/D 走位　1–8 出招　Q 格挡　空格闪避',pad:'左右走位 · 拳、踢、回旋踢 · 格挡或闪避'},
 {kind:'air',name:'穿环飞行',icon:'drone',color:'#8acaff',time:65,goal:'驾驶无人机连穿 10 环',stars:'穿过 5 环 · 完赛 · 至少 6 次正中',
  text:'沿校园上空的航线穿过亮环。自动沿航线转向，自己控制横移和高度。瞄准中心得额外分，错过会回到环前。',
  keys:'W 前进　A/D 横移　空格升　E 降　Shift 提速',pad:'上推前进 · 左右横移 · 升降调高度 · 闪电提速'},
 {kind:'lights',name:'追光连击',icon:'bolt',color:'#ffda73',time:36,goal:'限时穿过 12 枚光标',stars:'收集 6 枚 · 完赛 · 8 连击并完美吸附 2 次',
  text:'沿光点连续收集，间隔超过 2.6 秒会断连。在距离光标 2 至 4.7 米时按吸附，触发完美吸附。',
  keys:'WASD 移动　Shift 跑　空格吸附　E 对准',pad:'上推摇杆奔跑 · 点吸附扩大范围 · 对准找路'}
]
export const definition=kind=>challenges.find(a=>a.kind===kind)
export const actionKey=(id,kind,stat)=>id+':action:'+kind+':'+stat
export const shardKey=(id,i)=>id+':roam:shard:'+i
export const shardCount=(records,id)=>[0,1,2,3,4].reduce((sum,i)=>sum+Number(records[shardKey(id,i)]===1),0)
export function cityShards(w,spots){
 const {p,space}=w
 const candidates=[]
 const near=[...spots,p.spawn,...w.g.doors,...w.sports.courses.map(c=>c.start)]
 for(const a of [...p.races[0].points,...p.stops]){
    const pt=space.place(a,.71,false)
    if(Math.abs(space.floor(pt.x,pt.z)-.061)>.25)continue
    const vacancy=Math.min(...near.map(n=>dist(pt,n)))
    if(vacancy>2.2)candidates.push({pt,vacancy})
 }
 // Choose well-separated stops, independent of which ride is currently parked.
 const selected=[]
 for(let i=0;i<5;i++){
    let best=null,weight=-Infinity
    for(const {pt,vacancy} of candidates){
       const d=Math.min(vacancy*2.7,...selected.map(s=>dist(pt,s)))
       if(d>weight){weight=d;best=pt}
    }
    const q=space.place(best||p.races[0].points[i],.57)
    selected.push({x:q.x,z:q.z,y:space.floor(q.x,q.z),key:shardKey(p.id,i),name:'漫游星片 '+(i+1),index:i})
 }
 return selected
}
export const starTotal=(records,id)=>challenges.reduce((n,a)=>n+(records[actionKey(id,a.kind,'stars')]||0),0)
export const allStars=records=>Object.entries(records).reduce((n,[k,v])=>n+(/^[a-z]+:action:(flag|spar|air|lights):stars$/.test(k)?clamp(v,0,3):0),0)
export const trails=[
 {name:'关闭',cost:0,color:'#b2c1ce'},
 {name:'薄荷',cost:1,color:'#52f4d4'},
 {name:'焰橙',cost:6,color:'#ff884d'},
 {name:'星蓝',cost:16,color:'#62bcff'},
 {name:'霓紫',cost:32,color:'#d098ff'},
 {name:'鎏金',cost:64,color:'#ffd35c'},
 {name:'极光',cost:96,color:'#fffde9'}
]
export function recordRun(g,kind,stars,points){
 const m=definition(kind),r=g.catalog.records
 const k=actionKey(g.plan.id,kind,'stars'),best=actionKey(g.plan.id,kind,'best')
 const prev=r[k]||0,old=r[best]||0,total=allStars(r)
 const score=Math.max(0,Math.round(points))
 r[k]=Math.max(prev,clamp(Math.floor(stars),0,3))
 r[best]=Math.max(score,old)
 const now=total+r[k]-prev
 const unlock=trails.filter(t=>t.cost>total&&t.cost<=now).at(-1)
 if(unlock&&total===0&&g.settings.trail==null)g.settings.trail=1
 g.book.save()
 return {icon:stars>=2?'trophy':m.icon,caption:g.plan.name+'  /  '+m.name+'　'+('★'.repeat(stars))+('☆'.repeat(3-stars)),
    footer:(score>old?'新纪录 '+score:'本校最佳 '+r[best])+' 分　'+(unlock?'解锁「'+unlock.name+'」光轨':'挑战星 '+now+' / 96')}
}
export function landmarks(world){
 const {space,p}=world
 const spawn=p.spawn,sequence=p.races[0].points
 const court=p.sports.find(s=>s.kind==='basket'&&space.free(s,4.7,false))||p.sports.find(s=>s.kind==='basket')
 const spots=[]
 for(const [i,m] of challenges.entries()){
    const source=[sequence[Math.floor(sequence.length*.38)],court,sequence[Math.floor(sequence.length*.7)],spawn][i]||spawn
    const ref=i===3?spawn.yaw-.37:i===1?(court.angle||0)+Math.PI/2:aim(source,spawn)
    let best=null
    search:for(const radius of (i===3?[9,7,12,15]:i===1?[5.7,6.4,7.8]:[2.1,4.2,6,8])){
       for(const side of [0,.68,-.68,1.27,-1.27,1.88,-1.88,2.64,-2.64,Math.PI]){
          const v=walk(source,ref+side,radius)
          if(!space.free(v,.92)||Math.abs(space.floor(v.x,v.z)-.06)>.25||
             dist(v,spawn)<5||spots.some(s=>dist(s,v)<7)||world.g.doors.some(d=>dist(d,v)<5.8)||
             world.sports.courses.some(c=>dist(c.start,v)<Math.max(5.6,c.width*.69+1))||
             world.sports.courts.some(c=>{
                const r=rotate(v.x-c.x,v.z-c.z,-c.angle)
                return Math.abs(r.x)<3.52&&Math.abs(r.z)<7.18
             })||space.probe(source,v,.31,true)<.998)continue
          best=v;break search
       }
    }
    const q=best||space.place(source,.82)
    spots.push({x:q.x,z:q.z,yaw:ref,kind:m.kind,name:m.name,icon:m.icon,color:m.color})
 }
 return spots
}
export function routeAt(path,m){
 for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],d=dist(p,q)
    if(m<=d||i===path.length-1){
       const t=clamp(m/(d||1),0,1)
       return {x:lerp(p.x,q.x,t),z:lerp(p.z,q.z,t),yaw:aim(p,q)}
    }
    m-=d
 }
 return {...path[0],yaw:0}
}
export const pathLength=line=>line.reduce((sum,v,i)=>sum+(i?dist(line[i-1],v):0),0)
export function campusRoute(w,origin,required=116){
 const {routes,p,space}=w
 const pts=p.races[0].points.map(q=>space.place(q,.47))
 const start=pts.reduce((j,t,i)=>dist(origin,t)<dist(origin,pts[j])?i:j,0)
 const path=[{x:origin.x,z:origin.z}]
 for(let n=0;n<pts.length*2&&pathLength(path)<required;n++){
    const next=pts[(start+n)%pts.length],at=path.at(-1)
    if(dist(at,next)<1)continue
    const part=routes.route(at,next,8)
    if(part.length<2)continue
    if(part.slice(1).every((q,i)=>space.probe(part[i],q,.29,true)>.998))path.push(...part.slice(1))
 }
 if(path.length===1){
    const pts=w.sports.courses[0]
    const away=routes.route(origin,pts.at(9),8)
    if(away.length>1)path.push(...away.slice(1))
 }
 if(path.length>1){
    const leg=path.slice()
    while(pathLength(path)<required)path.push(...leg.reverse().slice(1))
 }
 return path
}
export function hintPoint(space,path){
 if(path.length<2)return path[0]
 let i=1
 while(i+1<path.length&&space.probe(path[0],path[i+1],.35,true)>.998)i++
 return path[i]
}
