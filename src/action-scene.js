import {EventScene} from './sports-base.js'
import {definition,recordRun} from './challenge-plan.js'
import {burst} from './play-art.js'

export class Challenge extends EventScene{
 constructor(g,kind){
    const m=definition(kind)
    super(g,kind,m.name)
    this.challenge=m
    this.retry={kind}
    this.clock=-2.5;this.left=m.time;this.done=false
    this.fx=burst(this.root)
    this.message='';this.until=0
 }
 tick(dt){
    const old=this.clock
    this.age+=dt;this.clock+=dt;this.fx.update(dt)
    if(old<0&&Math.floor(old)!==Math.floor(this.clock)){
       const f=this.clock<0?480:865
       this.game.audio.tone(f,f*1.32,.119,.04)
    }
    this.left=Math.max(0,this.challenge.time-Math.max(0,this.clock))
    return this.clock>=0
 }
 signal(message,duration=1,f=0){
    this.message=message;this.until=this.clock+duration
    if(f)this.game.audio.tone(f,f*1.54,.12,.047)
 }
 get feedback(){return this.clock<this.until?this.message:''}
 summary(title,stats,stars,points){
    const {icon,caption,footer}=recordRun(this.game,this.kind,stars,points)
    return {title,icon,caption,text:stats+'　·　'+footer}
 }
 dispose(){
    this.game.line=[]
    super.dispose()
 }
}
