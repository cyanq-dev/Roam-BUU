import {clamp,smooth} from './math.js'
import {ROBOT_SPEED} from './robot-field.js'

// Local coordinates of the five-shot challenge, projected onto the M-field.
// Evaluate the same contact time analytically
// regardless of frame rate. One cycle includes wind-up, flight and rebound.
const mark=[0,-.466,.553,-.274,.167],goal=-1.219,save=-.933,ballZ=.843
const duration=.492,wind=.436,gravity=9.81
const hitAt=wind+(ballZ-save)/(ballZ-goal)*duration
const keeperPhase=(t,i)=>t*(1.891+i*.412)*ROBOT_SPEED+i*.977
export const keeperAt=(t,i)=>.484*Math.sin(keeperPhase(t,i))
export const keeperMovingLeft=(t,i)=>Math.cos(keeperPhase(t,i))<0
export const shooterAt=i=>mark[i]??0
export const targetAt=k=>k*.151
export function resultOf(k,i,release){
 const ratio=(hitAt-wind)/duration
 const x=mark[i]*(1-ratio)+targetAt(k)*ratio
 const keeper=keeperAt(release+hitAt,i)
 return {saved:Math.abs(x-keeper)<.223,hitAt,x,keeper}
}
export function sampleKick(s,t){
 const x0=mark[s.i],x1=targetAt(s.k),a=s.shot
 const age=a?t-a.start:-1
 let x=x0,y=.056,z=ballZ
 if(a&&age>wind){
    const last=a.saved?hitAt:wind+duration
    const u=clamp((age-wind)/duration,0,(last-wind)/duration)
    x=x0+(x1-x0)*u
    z=ballZ+(goal-ballZ)*u
    y+=.5*gravity*(duration**2)*u*(1-u)
    if(age>last){
       const dt=age-last
       if(a.saved){
          z+=.865*(1-Math.exp(-3.741*dt))
          x+=(x-a.keeper)*1.524*(1-Math.exp(-6.5*dt))
          const h0=y-.056,v0=.374,impact=(v0+Math.sqrt(v0*v0+2*gravity*h0))/gravity
          y=.056+Math.max(0,dt<=impact?h0+dt*(v0-.5*gravity*dt):(dt-impact)*(.568-.5*gravity*(dt-impact)))
       }else{
          z-=.169*(1-Math.exp(-18*dt))
          y+=Math.max(0,dt*(.867-.5*gravity*dt))
       }
    }
 }
 return {x,y,z,age,keeper:keeperAt(t,s.i),angle:Math.atan2(x1-x0,ballZ-goal),
    cock:smooth(0,.281,age)-smooth(.281,.435,age),
    follow:smooth(.298,.533,age)-smooth(.54,.844,age),
    resolved:!!a&&age>=(a.saved?hitAt:wind+duration),ready:age>=1.736}
}
