import {rotate,dist,aim,walk,clamp,lerp,TAU,HALF} from './math.js'

export const SHOTS=[[0,4.43],[-2.12,4.56],[2.68,5.19],[-2.79,6.42],[1.32,7.1]]
export const RIM_Y=3.05,RIM_R=.239,BALL_R=.119
const GRAVITY=9.81
export const playingCourt=p=>p.sports.filter(s=>s.kind==='basket')
export function nearestCourt(plan,p,inside=false){
 let found=null,d=Infinity
 for(const c of playingCourt(plan)){
    if(inside){
      const q=rotate(p.x-c.x,p.z-c.z,-(c.angle||0))
      if(Math.abs(q.x)>c.w/2+1.15||Math.abs(q.z)>c.d/2+1.15)continue
    }
    const gap=dist(p,c)
    if(gap<d){d=gap;found=c}
 }
 return found
}
export function courtAxes(court){
 const across=court.w>court.d
 const n=rotate(across?-1:0,across?0:-1,court.angle||0)
 const right={x:-n.z,z:n.x}
 const offset=(court.fd??Math.min(Math.max(court.w,court.d)-2.3,28))*.5-1.19
 const rim={x:court.x+n.x*offset,y:RIM_Y,z:court.z+n.z*offset}
 return {n,right,rim}
}
export function shotSetup(court,index,place=pt=>pt){
 const {n,right,rim}=courtAxes(court)
 const [offset,depth]=SHOTS[index]
 const pt=place({x:rim.x-depth*n.x+offset*right.x,z:rim.z-depth*n.z+offset*right.z})
 const yaw=aim(pt,rim)
 const launch={...walk(pt,yaw,.42),y:2.09}
 const range=dist(launch,rim)
 return {court,rim,n,right,index,pt:{...pt,yaw},launch,range,
   goal:clamp(.438+range*.046,.48,.816),window:.067-index*.004,
   rate:.758+index*.063}
}
export function launchBall(setup,power){
 const {launch:a,rim:b,range}=setup
 const err=(power-setup.goal)/setup.window
 // Power alters range, with finer control close to the ideal release. All contacts
 // and the crossing of the hoop plane are resolved by the flight simulation below.
 const miss=clamp(.0335*err+.014*err*Math.abs(err),-range*.81,2.12)
 const time=.983+.048*range
 const speed=(range+miss)/time
 return {...a,vx:(b.x-a.x)*speed/range,vy:(b.y-a.y)/time+.5*GRAVITY*time,vz:(b.z-a.z)*speed/range,
    score:false,board:false,rim:false,landed:false,clock:0}
}
function reflect(b,x,y,z,amount){
 const vn=b.vx*x+b.vy*y+b.vz*z
 if(vn>=0)return false
 b.vx-=(1+amount)*vn*x;b.vy-=(1+amount)*vn*y;b.vz-=(1+amount)*vn*z
 return true
}
export function integrate(b,s,dt,sound=()=>{}){
 const {rim,n,right}=s
 // Variable frame rates use short analytical ballistic substeps for the thin rim.
 let left=dt
 while(left>0){
   const t=Math.min(1/320,left)
   left-=t
   const prev=b.y
   b.clock+=t
   b.x+=t*b.vx;b.z+=t*b.vz;b.y+=t*(b.vy-GRAVITY*t*.5);b.vy-=GRAVITY*t
   const dx=b.x-rim.x,dz=b.z-rim.z
   const side=dx*right.x+dz*right.z,depth=dx*n.x+dz*n.z
   // The board is 1.85 m across, set 0.275 m behind the centre of the hoop.
   const stop=.275-BALL_R
   if(depth>stop&&depth<.35&&Math.abs(side)<.925+BALL_R&&b.y>2.876-BALL_R&&b.y<3.944+BALL_R){
     b.x-=(depth-stop)*n.x;b.z-=(depth-stop)*n.z
     if(reflect(b,-n.x,0,-n.z,.65)){b.board=true;sound('board')}
   }
   const qx=b.x-rim.x,qz=b.z-rim.z
   const radius=Math.max(.0001,Math.hypot(qx,qz))
   const py=b.y-RIM_Y
   const hoop=Math.hypot(radius-RIM_R,py)
   if(hoop<BALL_R+.017&&hoop>.00001){
     const k=(1-RIM_R/radius)/hoop
     const nx=qx*k,nz=qz*k,ny=py/hoop
     const push=BALL_R+.0172-hoop
     b.x+=nx*push;b.y+=ny*push;b.z+=nz*push
     if(reflect(b,nx,ny,nz,.56)){
       if(!b.rim)sound('rim')
       b.rim=true
     }
   }
   if(!b.score&&prev>=RIM_Y&&b.y<RIM_Y&&dist(b,rim)<RIM_R-.053&&!b.landed){
     b.score=true
     sound('swish')
     b.vx*=.54;b.vz*=.54
   }
   if(b.score&&b.y<RIM_Y&&b.y>2.66&&b.vy<0){
     b.vx*=Math.exp(-11.2*t);b.vz*=Math.exp(-11.2*t)
     b.vy*=Math.exp(-2.62*t)
   }
   if(b.y<BALL_R+.064){
     b.y=BALL_R+.064
     if(b.vy<-.8)sound('bounce')
     b.landed=true;b.vy=Math.abs(b.vy)*.643;b.vx*=.783;b.vz*=.783
   }
 }
 return b
}
export class FiveShots{
 constructor(court,place,sound){
   this.court=court
   this.place=place
   this.sound=sound
   this.results=[]
   this.ready()
 }
 get points(){return this.results.reduce((n,t)=>n+Number(t),0)}
 get attempt(){return this.setup.index+1}
 ready(){
   this.setup=shotSetup(this.court,this.results.length,this.place)
   this.phase='ready'
   this.pulse=0;this.elapsed=0;this.power=0;this.ball=null
   this.message=''
 }
 hold(){
   if(this.phase==='ready'){
     this.phase='hold'
     this.pulse=0
   }
 }
 release(){
   if(this.phase!=='hold')return
   this.phase='release'
   this.elapsed=0
 }
 update(dt){
    this.elapsed+=dt
    if(this.phase==='hold'){
      this.pulse+=dt*this.setup.rate
      this.power=1-Math.abs(this.pulse%2-1)
    }else if(this.phase==='release'&&this.elapsed>=.233){
      this.phase='air'
      this.ball=launchBall(this.setup,this.power)
      this.elapsed=0
      this.sound('shoot')
    }else if(this.ball){
      integrate(this.ball,this.setup,dt,this.sound)
      const b=this.ball
      if(this.phase==='air'&&(b.score||b.landed||b.clock>3.1)){
        this.results.push(b.score)
        this.message=b.score?(b.board?'打板得分':b.rim?'弹框入网':'空心入网'):this.power>this.setup.goal?'力度偏大':'力度偏小'
        this.elapsed=0;this.phase='result'
      }
      if(this.phase==='result'&&this.elapsed>.99){
        if(this.results.length>=SHOTS.length)return 'end'
        this.ready()
        return 'next'
      }
    }
    return ''
 }
}
