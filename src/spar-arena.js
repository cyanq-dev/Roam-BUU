import * as T from 'three'
import {group,Sculpt} from './sculpt.js'
import {student,shadowShape,pose} from './people.js'
import {shortcuts} from './skills.js'
import {skillPose} from './skill-poses.js'
import {clamp,damp,TAU} from './math.js'
import {movePlayer,basic,hoop,lightPaint} from './sports-base.js'
import {tag} from './play-art.js'
import {Challenge} from './action-scene.js'
import {PairSpar} from './pair-spar.js'
import {Sparring} from './sparring.js'

const mint=0x4cf1ce,orange=0xff865a
function arena(parent,q){
 const base=group(parent,q.x,.088,q.z)
 const mat=new T.Mesh(new T.CircleGeometry(4.51,80),basic(0x1d344b,.96))
 mat.rotation.x=-Math.PI/2
 base.add(mat)
 hoop(base,4.51,.14,0xf8f1d5).position.y=.007
 hoop(base,4.27,.042,0x7699ab).position.y=.012
 hoop(base,1.16,.044,0x7093a8).position.y=.012
 hoop(base,.97,.014,0x7093a8).position.y=.013
 const b=new Sculpt(0)
 for(let j=0;j<64;j++){
    const a=TAU*(j+.5)/64,x=Math.cos(a),z=Math.sin(a)
    b.box(x*4.08,.016,z*4.08,.31,.009,j%4?.058:.17,x<0?mint:orange,0,[0,-a,0])
 }
 for(const s of [-1,1]){
    const color=s<0?mint:orange
    b.box(s*1.88,.012,0,.094,.012,1.62,color)
    for(const z of [-1,1]){
       b.rod(s*.23,.015,z*.39,0,.015,0,.047,color)
       b.box(s*1.88,.014,z*.81,.38,.012,.058,color)
       b.box(s*3.13,.063,z*3.13,.48,.12,.48,0x092239,.04)
       b.rod(s*3.13,.1,z*3.13,s*3.13,.56,z*3.13,.104,color,.071)
    }
 }
 b.finish(base,lightPaint(),false)
}
function ready(h,a,warning){
 if(a.action){skillPose({hero:h},a.action);return}
 const guard=!!a.guard,hit=clamp(a.stun*4,0,1)
 h.chest.rotation.x=hit*.29-(guard?.32:warning?.24:.13)
 h.hips.position.y-=guard?.093:warning?.061:.034
 h.head.rotation.x=.13-hit*.15
 for(const l of h.limbs){
    l.arm.rotation.x=guard?.9:warning&&l.s===1?-.13:.53
    l.arm.rotation.z=l.s*(guard?.09:.23)
    l.fore.rotation.x=guard?2.14:1.87
    l.fore.rotation.z=l.s*(guard?-.41:-.27)
    l.wrist.fist.visible=true;l.wrist.relaxed.visible=false
    l.thigh.rotation.x+=l.s*.24+.19
    l.shin.rotation.x-=.45
 }
}
export class SparArena extends Challenge{
 constructor(g,court){
    super(g,'spar')
    this.frame=court
    this.match=new Sparring(g.plan.index)
    this.cpu={model:student({hero:true,look:g.settings.look===1?0:1,seed:51,style:g.duo?.match?g.duo.peerStyle:undefined}),shadow:shadowShape(1.16,.82,.68)}
    this.root.add(this.cpu.model.root,this.cpu.shadow)
    arena(this.root,court)
    this.labels=[tag(this.root,'我方','#57e4c8',.83),tag(this.root,g.duo?.match?g.duo.peerName:'对手','#ff955c',g.duo?.match?1.19:.83)]
    this.shields=[mint,orange].map(c=>{
       const shield=new T.Mesh(new T.RingGeometry(.38,.458,36),basic(c,.91))
       this.root.add(shield)
       return shield
    })
    this.follow=0;this.range=5.6;this.shake=0;this.id=0
    this.update(0,{})
 }
 pairStart(m){return this.duel=new PairSpar(m)}
 key(code){
    const key=code==='Space'?9:code==='KeyQ'?10:shortcuts[code]||0
    if(this.duel){if(key)this.duel.button(String(key));return}
    this.match.input(key)
 }
 update(dt,move){
    const m=this.match,g=this.game,q=this.frame
    this.tick(dt)
    if(this.duel)this.duel.advance(dt,move)
    else m.advance(dt,move)
    this.clock=m.elapsed;this.left=m.left
    const [a,c]=m.players
    movePlayer(g,{x:q.x+a.x,z:q.z},Math.PI/2,Math.abs(a.speed))
    g.player.y=.104;g.player.phase=a.steps
    this.stand(this.cpu,q.x+c.x,q.z,.104,-Math.PI/2)
    this.cpu.shadow.position.y=.12
    pose(this.cpu.model,c.steps,c.speed,g.t)
    ready(this.cpu.model,c,m.wind>0)
    this.shake=Math.max(0,this.shake-dt)
    if(m.id!==this.id){
       this.id=m.id
       const hit=m.players[m.target]
       if(m.event==='hit'||m.event==='lost'||m.event==='block'){
          const block=m.event==='block'
          this.fx.emit(q.x+hit.x+hit.dir*.22,1.1,q.z+.24,block?0xffffff:m.target?mint:orange)
          this.shake=block?.06:.13
          g.audio.noise(block?1630:460,.105,.16)
          g.audio.tone(block?560:187,block?780:63,.17,.062)
       }else if(m.event==='warn')g.audio.tone(325,425,.102,.03)
    }
    this.follow=damp(this.follow,(a.x+c.x)*.5,7.3,dt)
    this.range=damp(this.range,clamp(3.61+m.gap*.54,4.32,8.7),6.4,dt)
    this.done=m.ended
 }
 pose(){
    const g=this.game
    g.shadow.position.y=.12
    ready(g.hero,this.match.players[0],false)
 }
 camera(){
    const g=this.game,c=g.stage.camera,q=this.frame,m=this.match
    const centre={x:q.x+this.follow,y:1.17,z:q.z}
    const span=Math.max(this.range,(m.gap+2.23)/(2*Math.tan(.375)*c.aspect))
    const zoom={x:centre.x,y:2.07+span*.152,z:q.z+span}
    const scale=g.space.probe(centre,zoom,.235,true,true)
    if(scale<1){
       zoom.z=q.z+span*Math.max(.55,scale-.03)
       zoom.y+=Math.min(1.9,span*(1-scale))
    }
    centre.x+=Math.sin(g.t*143)*this.shake*.38
    this.view(zoom,centre,scale<.88?54:43)
    for(const [i,p] of m.players.entries()){
       this.labels[i].face(c,q.x+p.x,2.206+(p.action?.lift||0),q.z)
       const shield=this.shields[i]
       shield.visible=!!p.guard||i===1&&!!m.wind
       shield.position.set(q.x+p.x+.28*p.dir,1.31,q.z+.25)
       shield.material.color.setHex(p.guard?mint:orange)
       shield.scale.setScalar(p.guard?.99:.51+.6*m.wind)
    }
 }
 hud(){
    const m=this.match,[a,c]=m.players,threat=m.threat
    return {a:'我方 '+a.points,b:'对手 '+c.points,bar:a.energy/100,bar2:c.energy/100,
       tip:a.guard?'格挡中':threat?(threat.time>.45?'蓄力 · '+threat.m.name:threat.m.name+'　'+(this.game.ui.touch?'现在格挡':'按 Q 格挡')):
       m.prompt>m.elapsed&&m.message?m.message:a.guard?'格挡中':a.perfect?'现在反击！':a.energy<14?'体力恢复中':m.gap>2.46?'向右靠近对手':'先得 12 分 · 连招消耗体力',
       alarm:!!threat&&threat.time<=.45||m.event==='lost'&&m.prompt>m.elapsed}
 }
 result(){
    const m=this.match,[a,b]=m.players,lead=a.points-b.points
    return this.summary((lead>0?'胜出':lead<0?'惜败':'平局')+'　'+a.points+' ∶ '+b.points,
       '最高 '+m.bestCombo+' 连击　格挡 '+m.blocks+'　反击 '+m.counters,lead>=5?3:lead>0?2:a.points>=4?1:0,
       100*a.points+35*m.blocks+35*m.dodges+80*m.counters+20*m.bestCombo+(lead>0?250+5*m.left:0))
 }
}
