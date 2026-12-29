import * as T from 'three'
import {group,Sculpt} from './sculpt.js'
import {dist} from './math.js'
import {tag,ribbon,burst} from './play-art.js'
import {hoop,lightPaint} from './sports-base.js'
import {definition,landmarks,trails,shardCount,cityShards} from './challenge-plan.js'
import {FlagRush,LightHunt,PairFlagRush} from './street-games.js'
import {AirTrial} from './air-trial.js'
import {SparArena} from './spar-arena.js'

function model(parent,q){
 const root=group(parent,q.x,.08,q.z),color=new T.Color(q.color).getHex()
 const ring=hoop(root,1.26,.073,color,.87)
 hoop(root,.95,.034,0xf4fbff,.86)
 const b=new Sculpt(1),body=group(root),white=0xfcffff
 if(q.kind==='flag'){
    b.rod(-.29,-.46,0,-.29,.47,0,.033,white)
    b.box(-.01,.23,0,.55,.36,.062,color,.018)
    b.box(.25,.1,.048,.33,.34,.07,color,.02)
 }else if(q.kind==='air'){
    b.box(0,0,0,.32,.22,.5,white,.04)
    for(const x of [-1,1])for(const z of [-1,1]){
       b.rod(0,0,0,x*.39,.09,z*.33,.032,color)
       b.hoop(x*.39,.107,z*.33,.17,.036,color,[Math.PI/2,0,0])
    }
    body.rotation.x=.41
 }else if(q.kind==='spar'){
    for(const s of [-1,1]){
       b.box(.212*s,-.214,0,.31,.17,.29,white,.04,[0,0,s*.31])
       b.box(.15*s,.066,0,.38,.46,.38,color,.15,[0,0,s*.31])
       b.orb(s*.342,-.014,.092,.089,.127,.12,color)
    }
 }else{
    b.rod(.12,.493,0,-.154,-.052,0,.031,color,.134)
    b.rod(-.178,-.026,0,.177,.044,0,.102,color)
    b.rod(.157,.07,0,-.176,-.484,0,.128,color,.024)
 }
 b.finish(body,lightPaint(),false)
 const name=tag(parent,q.name,q.color,1.51,.1)
 return {root,ring,body,name,q}
}
function gem(root,q){
 const node=group(root,q.x,q.y,q.z)
 const shape=group(node)
 const b=new Sculpt(1)
 b.hoop(0,0,0,.538,.024,0xffed91,[0,0,0],28)
 for(let i=0;i<5;i++){
    const a=Math.PI*2*i/5
    b.rod(0,0,0,.457*Math.sin(a),.457*Math.cos(a),0,.182,i%2?0xffc130:0xffe072,.017)
 }
 b.orb(0,0,0,.185,.185,.17,0xfff3a6).finish(shape,lightPaint(),false)
 hoop(node,.68,.045,0xffda53,.91).position.y=.048
 return {q,node,shape,label:tag(root,'漫游星片','#ffd861',1.18,.081)}
}
export class OpenWorld{
 constructor(w){
   this.spots=landmarks(w)
   this.root=group(w.moving,0,0,0,'campus-challenges')
   this.markers=this.spots.map(q=>model(this.root,q))
   this.shards=cityShards(w,this.spots).map(q=>gem(this.root,q))
   this.flash=burst(this.root)
   this.tracks=new Map()
   this.root.visible=false
 }
 spot(kind){return this.spots.find(p=>p.kind===kind)}
 nearest(g){
    const p=g.room?.prev||g.player
    return this.shards.map(s=>s.q).filter(q=>!g.catalog.records[q.key]).sort((a,b)=>dist(a,p)-dist(b,p))[0]
 }
 collect(g,dt){
    const p=g.player,r=g.catalog.records
    this.flash.update(dt)
    for(const item of this.shards){
       const {q,node,shape,label}=item
       const d=dist(p,q)
       node.visible=!r[q.key]&&d<47
       label.visible=node.visible&&d>1.7&&d<16
       if(!node.visible)continue
       if(d<(p.ride?2.38:1.65)&&Math.abs(p.y-q.y)<2&&
          g.space.probe({...q,y:q.y+.8},{x:p.x,z:p.z,y:p.y+.8},.045)>.998){
          node.visible=label.visible=false
          r[q.key]=1
          const n=shardCount(r,g.plan.id)
          if(g.guide?.key===q.key)g.nav(null)
          if(n===5&&g.settings.trail==null)g.settings.trail=1
          this.flash.emit(q.x,q.y+.94,q.z,0xffce44)
          g.audio.tone(703+n*50,1082+n*60,.18,.063)
          g.note('漫游星片　'+n+' / 5',n===5?'本校集齐 · 已解锁双光轨':g.plan.name+'校区　·　集齐 5 枚解锁双光轨','bolt')
          g.book.save()
       }else{
          shape.position.y=1.22+.147*Math.cos(g.t*3.36+q.x)
          shape.rotation.y=-g.cam.yaw+Math.sin(g.t*2.3+q.z)*.66
          if(label.visible)label.face(g.stage.camera,q.x,q.y+2.21,q.z)
       }
    }
 }
 entry(g){
    if(g.job||g.guide&&g.guide.type!=='place')return
    const p=g.player,q=this.spots.find(s=>dist(s,p)<2.08)
    if(q&&g.space.probe({x:p.x,z:p.z},{x:q.x,z:q.z},.09)>.999){
       return {type:'challenge',kind:q.kind,text:q.name+' · 挑战',key:p.ride?'Enter':'E'}
    }
 }
 update(g,dt){
    const p=g.player
    const active=!g.room&&!g.inPhoto&&!g.flying&&!g.noHud&&!g.hoops&&!g.sport&&!g.race&&!g.job&&!g.push
    this.root.visible=active
    if(!active){this.last=null;return}
    this.collect(g,dt)
    for(const {root,ring,body,name,q} of this.markers){
       const d=dist(q,p)
       root.visible=d<36&&(!g.guide||dist(g.guide,q)<4)
       name.visible=root.visible&&d<17&&d>2.1
       if(!root.visible)continue
       body.visible=d>1.97
       body.position.y=1.48+Math.sin(g.t*2.9+q.x)*.137
       body.rotation.y=g.t*1.25
       ring.scale.setScalar(1+.078*Math.sin(g.t*3.2))
       if(name.visible)name.face(g.stage.camera,q.x,2.44,q.z)
    }
    const n=g.settings.trail,t=trails[n]
    const dual=shardCount(g.catalog.records,g.plan.id)===5
    if(n&&t&&!this.tracks.has(n))this.tracks.set(n,[ribbon(this.root,new T.Color(t.color).getHex(),23),ribbon(this.root,new T.Color(t.color).getHex(),23)])
    const fast=p.speed>(p.ride?5.8:5.22)
    const skip=!this.last||dist(p,this.last)>2.8
    for(const [i,lines] of this.tracks){
       for(const [j,draw] of lines.entries()){
          const d=dual?(j?1:-1)*(p.ride?.31:.128):0
          const pt={x:p.x+d*Math.cos(p.yaw),z:p.z+d*Math.sin(p.yaw)}
          draw(dt,pt,p.yaw,p.y+(p.ride?.23:.152),!skip&&fast&&n===i&&(!j||dual),p.ride?.15:.083,skip||n!==i)
       }
    }
    this.last={x:p.x,z:p.z}
 }
}

export function createChallenge(g,kind){
 const spot=g.world.street.spot(kind)
 if(kind==='spar'){
    const courts=g.plan.sports.filter(q=>q.kind==='basket')
    const court=courts.find(q=>g.space.free(q,4.68))||courts.find(q=>g.space.free(q,4.68,false))||courts[0]
    g.teleport({...court,yaw:Math.PI/2})
    return new SparArena(g,court)
 }
 g.teleport(spot)
 if(kind==='air')return new AirTrial(g)
 if(kind==='lights')return new LightHunt(g)
 return g.duo?.match?new PairFlagRush(g):new FlagRush(g)
}
export function openVenues(w){
 return w.street.spots.map(q=>({...q,sport:q.kind,venue:0,text:definition(q.kind).text}))
}
