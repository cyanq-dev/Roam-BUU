import {travelToRobots,openRobotGame,closeRobotGame} from './robot-match.js'
import {PairRobot} from './pair-robot.js'
import {beginEvent,leaveEvent} from './events.js'
import {CAMPUSES} from './places.js'
import {modes} from './sports-plan.js'
import {playingCourt} from './basketball.js'
import {clamp} from './math.js'
import {freeModes} from './free-modes.js'

const titles={...Object.fromEntries(freeModes.map(m=>[m.kind,m.name])),football:'球场 1 对 1',hoops:'五点投篮',route:'校园环游赛',robot:'机器人足球',track:'操场竞速',badminton:'羽毛球单打',shootout:'五球点射',air:'穿环飞行',spar:'擂台切磋',flag:'校园夺旗',lights:'追光连击'}
const validIndex=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit
const validScore=x=>Number.isFinite(x)&&x>=0&&x<=1000000
const quant=n=>Math.round(n*100)/100

export function requestFor(g,p){
 if(!p||typeof p.kind!=='string'||!(p.kind==='travel'||Object.hasOwn(titles,p.kind)))return null
 const kind=p.kind
 const campus=kind==='robot'?5:p.campus??(['football','shootout'].includes(kind)&&!g.world.pitches.length?0:g.plan.index)
 if(!validIndex(campus,CAMPUSES.length)||!validIndex(p.venue??0,40))return null
 const data={kind,campus,venue:p.venue??0}
 if(kind==='robot'){
    data.home=p.home==='T2'?'T2':'K1'
    data.away=p.away==='K1'?'K1':'T2'
    data.size=p.size===5?5:3
    data.duration=[90,180,300].includes(p.duration)?p.duration:90
 }
 if(kind==='track'||kind==='route'){
    data.mode=modes.find(m=>m.id===p.mode)?.id||'foot'
    data.difficulty=['classic','duel','expert'].includes(p.difficulty)?p.difficulty:'duel'
 }
 return data
}
export function roundTitle(p){
 if(!p)return '好友联机'
 const site=CAMPUSES[p.campus]?.name||''
 if(p.kind==='route')return '校园环游赛 · '+(modes.find(m=>m.id===p.mode)?.label||'徒步')
 if(p.kind==='robot')return '机器人足球 · '+p.size+'v'+p.size+' · '+p.duration+' 秒'
 if(p.kind==='travel')return '一起去'+site+'校区'
 const mode=modes.find(m=>m.id===p.mode)
 const extra=mode?mode.label+(p.difficulty==='classic'||!['bicycle','scooter'].includes(p.mode)?'竞速':p.difficulty==='expert'?'极限对抗':'对抗'):''
 return site+' · '+(extra||titles[p.kind])
}
export function activities(g){
 const list=[]
 const add=(kind,hint,icon,mode)=>list.push({kind,hint,icon,mode,title:kind==='route'?titles[kind]:mode?modes.find(m=>m.id===mode).label+(mode==='bicycle'||mode==='scooter'?'对抗':'竞速'):titles[kind]})
 if(g.world.sports.courses.length){
   add('track','并排时左右侧踹','bicycle','bicycle')
   add('track','提速、变道与反击','scooter','scooter')
 }
 add('robot','工体六楼 · K1 / T2 · 3v3 或 5v5','soccer')
 add('spar','格挡反击 · 先拿 12 分','hand')
 add('flag','抢到旗并累计持有 15 秒','flag')
 for(const m of freeModes)add(m.kind,m.goal,m.icon)
 if(g.world.sports.courts.length)add('badminton','隔网对打 · 争夺赛点','racket')
 if(playingCourt(g.plan).length)add('hoops','同一球场 · 五次投篮比命中数','ball')
 add('football',(g.world.pitches.length?'本校区':'北四环')+' · 同一颗球，先得 3 球','soccer')
 add('shootout',(g.world.pitches.length?'本校区':'北四环')+' · 各踢五球比进球数','soccer')
 add('air','同场穿越 10 环比积分','drone')
 add('lights','在相同路线比连击积分','bolt')
 if(g.world.sports.courses.length){
   add('track','同一赛道比拼用时','runner','foot')
   add('track','驾驶自选涂装的汽车','car','car')
 }
 if(g.plan.races.length)add('route','沿校园路线骑车打卡','timer','bicycle')
 return list
}

function readPoints(s){
 if(s.kind==='hoops')return s.points
 if(s.kind==='route')return Math.max(0,s.elapsed)
 if(s.kind==='shootout')return s.series.points
 if(s.kind==='air')return Math.round(s.air.score+(!s.air.next?8*s.left:0))
 if(s.kind==='lights')return Math.round(s.score+(s.count===12?10*s.left:0))
 return 0
}
function valueString(p,n){
 switch(p.kind){
    case 'route':case 'track':return n>=99999?'未完赛':n.toFixed(2)+' 秒'
    case 'hide':case 'chase':case 'flag':return n.toFixed(1)+' 秒'
    case 'derby':return n>100?'存活 · '+Math.round(n-100)+'%':n.toFixed(1)+' 秒'
    case 'football':case 'hoops':case 'robot':case 'shootout':return n+' 球'
    default:return n+' 分'
 }
}

// Both peers have to finish loading before either can move. A two-sided pause
// also freezes countdowns and disarms held buttons. Match IDs reject stale input
// from a previous game. Results use host/guest order, regardless of inviter.
export class PairMatch{
 constructor(d,data){
    this.duo=d;this.g=d.g;this.data=data;this.host=d.host;this.slot=d.slot
    this.active=false;this.localPause=this.remotePause=false
    this.sent=0;this.number=0;this.seen=-1
    this.localFinal=this.remoteFinal=null
    this.peerScore=0;this.limit=0
    this.ownsActors=['hoops','robot','air','shootout','spar','badminton','chase','hide','derby'].includes(data.kind)
 }
 get paused(){return this.localPause||this.remotePause}
 get blocked(){return !this.active||this.paused||this.localFinal!==null}
 get timed(){return this.data.kind==='track'||this.data.kind==='route'}
 async prepare(){
    const {kind,venue,mode}=this.data,g=this.g
    if(kind==='hoops'||kind==='route'){
       if(kind==='hoops')g.startHoops(playingCourt(g.plan)[venue])
       else g.startRace(venue,mode)
       this.scene=kind==='hoops'?g.hoops:g.race
       if(!this.scene)throw Error('missing venue')
       this.scene.kind=kind
       return
    }
    if(this.data.kind==='robot'){
       const g=this.g,{home,away,size,duration}=this.data
       await travelToRobots(g)
       if(g.duo.match!==this)return
       g.robotOptions={home:this.host?home:away,away:this.host?away:home,size,duration}
       openRobotGame(g,false)
       if(!g.room?.match?.sim)throw Error('robot pitch')
       this.scene=g.room.match
       this.play=this.scene.duel=new PairRobot(this)
       return
    }
    beginEvent(this.g,this.data)
    const s=this.scene=this.g.sport
    if(!s||s.kind!==this.data.kind)throw Error('venue')
    this.play=s.pairStart?.(this)
 }
 layout(points){
    if(this.scene?.layout&&['chase','hide','derby'].includes(this.data.kind))return this.scene.layout(points)
    if(this.data.kind!=='lights')return this.host?undefined:true
    const s=this.scene,items=s.items
    if(this.host)return items.map(({q})=>[q.x,q.z])
    const b=this.g.plan.bounds
    if(!Array.isArray(points)||points.length!==items.length||!points.every(q=>Array.isArray(q)&&q.length===2&&
       q.every(Number.isFinite)&&Math.abs(q[0]-b.x)<b.w/2&&Math.abs(q[1]-b.z)<b.d/2))return false
    for(const [i,[x,z]] of points.entries()){
       const item=items[i],y=this.g.space.floor(x,z)
       Object.assign(item.q,{x,z,y});item.ring.position.set(x,y+.047,z)
    }
    s.follow(items[0].q,0,{},true)
    return true
 }
 begin(){
    this.active=true
    document.getElementById('inGame').classList.add('duoRound')
    this.g.resetKeys()
    this.play?.start?.()
 }
 send(k,payload={},fast=false){
    return this.duo.send({t:'match',id:this.duo.session,k,...payload},fast)
 }
 pause(value){
    if(!this.active||value===this.localPause)return
    this.localPause=value;this.play?.reset?.()
    this.g.resetKeys()
    this.send('pause',{on:value})
 }
 status(){
    if(this.paused)return this.localPause?'已暂停 · 双方准备好后继续':'好友暂停中 · 等待继续'
    if(this.localFinal!==null)return '已完成 · 等待好友'+(this.limit?' '+Math.ceil(this.limit)+' 秒':'')
    const other=this.duo.peerName
    return other+'　'+(this.play?.status?.()??valueString(this.data,this.peerScore))+'　Ⅱ'
 }
 tick(dt){
    if(!this.active||this.paused)return
    if(this.play?.tick)this.play.tick(dt)
    if(!this.active)return
    if(this.host&&this.limit>0){
       this.limit=Math.max(0,this.limit-dt)
       if(this.limit===0){this.settle();return}
    }
    if(this.play?.network)return
    const now=performance.now()
    if(now-this.sent<64||this.localFinal!==null)return
    this.sent=now
    const a=this.scene.air
    this.send('progress',{n:++this.number,points:readPoints(this.scene),
       air:a?[quant(a.metres),quant(a.side),quant(a.height)]:undefined},true)
 }
 receive(p){
    if(!this.active)return
    if(p.k==='pause'&&typeof p.on==='boolean'){
       this.remotePause=p.on;this.play?.reset?.();this.g.resetKeys()
       if(this.localPause)this.duo.refresh()
       return
    }
    if(p.k==='final'&&!this.host&&Array.isArray(p.v)&&p.v.length===2&&p.v.every(validScore)){this.result(p.v);return}
    if(this.play?.message?.(p))return
    if(p.k==='finished'&&validScore(p.points)&&this.remoteFinal===null){
       this.remoteFinal=this.peerScore=p.points
       if(this.host)this.check()
       return
    }
    if(p.k==='progress'&&this.remoteFinal===null&&validScore(p.points)&&Number.isSafeInteger(p.n)&&p.n>this.seen){
       this.seen=p.n;this.peerScore=p.points
       if(this.scene.air&&Array.isArray(p.air)&&p.air.length===3&&p.air.every(Number.isFinite)){
          const [m,x,h]=p.air
          this.scene.otherFlight?.(clamp(m,0,this.scene.air.length),clamp(x,-8.4,8.4),clamp(h,-6,6))
       }
    }
 }
 done(){
    if(!this.active||this.localFinal!==null)return
    if(this.play?.complete){this.play.complete();return}
    const points=this.play?.score?.()??readPoints(this.scene)
    this.localFinal=points
    this.g.resetKeys()
    this.send('finished',{points})
    if(this.host)this.check()
 }
 check(){
    if(this.localFinal!==null&&this.remoteFinal!==null){this.settle();return}
    if(!this.limit)this.limit=this.timed?25:['shootout','hoops'].includes(this.data.kind)?45:30
 }
 settle(){
    const fallback=this.timed?99999:0
    this.finish([this.localFinal??(this.timed?fallback:readPoints(this.scene)),this.remoteFinal??(this.timed?fallback:this.peerScore)])
 }
 finish(v){
    if(!this.host||!this.active||v.length!==2||!v.every(validScore))return
    v=v.map(quant)
    this.send('final',{v})
    this.result(v)
 }
 result(v){
    const smaller=this.timed
    const winner=v[0]===v[1]?-1:((v[0]<v[1])===smaller?0:1)
    if(this.active)this.g.honors?.paired(this,v,winner)
    this.g.audio.success()
    this.duo.end('',{data:this.data,winner,values:v.map(x=>valueString(this.data,x))})
 }
 dispose(){
    this.active=false
    this.play?.dispose?.()
    document.getElementById('inGame').classList.remove('duoRound')
    if(this.data.kind==='robot')closeRobotGame(this.g)
    else if(this.data.kind==='route'||this.data.kind==='hoops')this.g.cancelActivity()
    else leaveEvent(this.g,false)
    this.g.ui.tick()
 }
}
