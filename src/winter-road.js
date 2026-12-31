import {clamp,lerp,smooth} from './math.js'

// The angle is signed: chassis yaw plus slip gives the direction of travel.
// Keep the longitudinal speed as the magnitude used by the swept collider.
export const driftAngle=12*Math.PI/180
export const driftKey=id=>id+':snowDrift'
export const driftCap=999999
export function isSliding(v){
 return !!v&&v.type==='car'&&v.speed>5&&!v.contact&&!v.drift&&Math.abs(v.slip)>driftAngle
}
export function roadSlip(v,delta,dt,manual,braking,grip,snow){
 const car=v.type==='car',bike=v.type==='bicycle'
 if(v.speed<=(car?2:1.8)||dt<=0||(!car&&snow<=0))return 0
 const prev=v.slip||0
 const load=snow*smooth(car?3.6:2.8,car?10:bike?6.6:9,v.speed)
 // At parking speed there is virtually no rear breakaway. On snow the
 // rear wheels follow the nose with a delay, even without the handbrake.
 const rear=manual?1:car?lerp((1-grip)*1.45,braking?1:.94,load):load*(bike?.29:.41)
 const recovery=manual?2.36*grip:car?lerp(7.9*grip,braking?1.94:2.38,load):4.15
 // Integrate constant yaw rate and exponential re-grip over this step.
 const returning=!manual&&(delta*prev>=0||Math.abs(delta)<.1*dt)
 const lambda=returning?Math.max(recovery,4.55):recovery
 const loss=-Math.expm1(-lambda*dt)
 const max=manual?.97:car?lerp(.32,.71,load):bike?.117:.172
 const cap=manual||Math.abs(prev)<=max?max:Math.max(max,Math.abs(prev)*(1-loss))
 const next=clamp(prev*(1-loss)-delta*rear*loss/(lambda*dt),-cap,cap)
 return Math.abs(next)<.001?0:next
}

// A turn must cover real ground before it earns a multiplier. Countersteer
// is allowed for a short interval. Hint taps and teleports earn nothing.
export class DriftChain{
 constructor(){this.clear()}
 clear(){this.ride=null;this.summary=null;this.points=this.metres=this.gap=this.side=this.run=this.lastTurn=0;this.mult=1}
 end(bump=false){
    const points=Math.min(driftCap,Math.floor(this.points))
    const result=points>=10?{points,mult:this.mult,metres:Math.round(this.metres),bump,ttl:1.9}:null
    this.clear()
    this.summary=result
    return result
 }
 step(v,d,dt){
    if(this.summary&&(this.summary.ttl-=dt)<=0)this.summary=null
    if(this.ride&&this.ride!==v)this.clear()
    if(!v||v.type!=='car'||dt<=0)return
    if(!Number.isFinite(d)||d>34*dt+.018){this.clear();return}
    if(v.drift||v.contact&&v.contact.impact>1.24)return this.ride?this.end(true):undefined
    if(!isSliding(v)||d<=0){
       if(this.ride&&((this.gap+=dt)>=1.4||v.speed<1.4))return this.end()
       return
    }
    if(!this.ride){this.ride=v;this.summary=null}
    this.gap=0
    const side=Math.sign(v.slip)
    if(side!==this.side){this.run=0;this.side=side}
    this.run+=d
    if(this.run>=2.5&&side!==this.lastTurn){
       if(this.lastTurn)this.mult=Math.min(5,this.mult+1)
       this.lastTurn=side
    }
    this.metres+=d
    this.points=Math.min(driftCap,this.points+d*(2+Math.min(1,Math.abs(v.slip))*6)*this.mult)
 }
}
