import {aim,dist,walk} from './math.js'
import {point,visible,steerTo,PREP} from './hunt-plan.js'
import {campusRoute,pathLength,routeAt} from './challenge-plan.js'

export class HuntRival{
 constructor(s){
   this.s=s
   const g=s.game,a=s.other
   this.last=point(a)
   if(s.hide){
     // A hidden prop should be reachable before the search begins. Artefacts
     // on the far side of the campus are never used as a hiding spot.
     const start=s.site.start
     this.sites=s.props.map(q=>g.space.place(walk(q,aim(q,start)+.91,1.48),.44))
         .filter(q=>dist(q,start)<31&&dist(q,start)>11)
     const offsets=this.sites.filter(q=>visible(g.space,a,q,.39))
     const choices=offsets.length?offsets:this.sites
     this.dest=choices[Math.floor(Math.random()*choices.length)]||a
     this.form=1+Math.floor(Math.random()*3)
     this.inspect=0;this.nextScan=1.9;this.seen=0;this.cool=0
   }else if(s.seeker){
     this.route=campusRoute(g.world,a,260)
     this.m=0;this.len=pathLength(this.route)
     this.next=0;this.stuck=0
   }
 }
 update(dt){
   const s=this.s,p=s.game.player,a=s.other,d=dist(a,p),g=s.game
   if(s.hide){
     if(s.seeker){
       if(a.form)return
       if(dist(a,this.dest)<.72||s.clock>PREP-1.15){
          a.speed=0;a.form=this.form
       }else steerTo(g,a,this.dest,dt,5.81)
       return
     }
     if(s.preparing)return
     const seen=d<(s.form?5.8:19)&&visible(g.space,a,p)
     // React to a moving player, otherwise investigate the last audible
     // position. A fake prop draws this opponent away from the player.
     this.cool-=dt;this.nextScan-=dt
     if(s.decoy&&this.fake!==s.decoy&&dist(a,s.decoy)<26){
       this.fake=s.decoy;this.dest=point(s.decoy);this.cool=4.5;this.inspect=0
     }
     if(seen&&(!s.form||d<4.8&&this.cool<=0)){
       this.seen=Math.min(3,this.seen+dt)
       if(this.seen>.38)this.dest=point(p)
       if(s.canTag&&this.seen>.42)this.inspect+=dt
       else this.inspect=0
       if(this.inspect>(s.form?1.81:.67)){s.closeRound();return}
     }else{this.seen=Math.max(0,this.seen-dt);this.inspect=0}
     if(this.nextScan<=0&&this.cool<=0){
       const radius=s.form?Math.min(10,1.2+s.left*.273):2
       this.dest=g.space.place(walk(p,Math.random()*6.28,radius),.43)
       this.nextScan=5.86
       s.scanAt=s.clock
     }else if(dist(a,this.dest)<.86&&!seen){
       this.dest=this.sites[Math.floor(Math.random()*this.sites.length)]||s.site.start
     }
     steerTo(g,a,this.dest,dt,s.canTag&&seen?1.32:5.66)
   }else if(!s.seeker){
     const lead=walk(p,p.yaw,Math.min(3.45,d*.16)*Math.min(1,p.speed/4))
     const where=visible(g.space,p,lead,.42)?lead:p
     // Acceleration and braking still matter when the AI turns a corner.
     steerTo(g,a,where,dt,d>26?13.5:d>8?12.75:11.98)
   }else{
     // Follow connected routes, with a short look-ahead to cut a corner.
     const dest=routeAt(this.route,this.m)
     if(dist(dest,a)<2.88||this.stuck>1.36){
       this.m+=4.15
       if(this.m>=this.len&&this.len>2){
         this.route.reverse();this.m=3
       }
       this.stuck=0
     }
     const goal=routeAt(this.route,this.m)
     steerTo(g,a,goal,dt,d<6?10.28:8.78)
     this.stuck=dist(a,this.last)<dt*.86?this.stuck+dt:0
     this.last=point(a)
   }
 }
}
