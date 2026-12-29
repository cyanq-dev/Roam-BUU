export const PI=Math.PI, TAU=PI*2, HALF=PI/2
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const smooth=(lo,hi,x)=>{const u=clamp((x-lo)/(hi-lo),0,1);return u*u*(3-2*u)}
export const approach=(a,b,step)=>a+clamp(b-a,-step,step)
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt))
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const aim=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const vec=(x,z)=>({x,z})
export const dir=yaw=>vec(Math.sin(yaw),-Math.cos(yaw))
export const walk=(pt,angle,d)=>vec(pt.x+Math.sin(angle)*d,pt.z-Math.cos(angle)*d)
export const rotate=(x,z,angle)=>vec(x*Math.cos(angle)+z*Math.sin(angle),z*Math.cos(angle)-x*Math.sin(angle))
export const local=(pt,x,z)=>{const p=rotate(x,z,pt.angle||0);return vec(pt.x+p.x,pt.z+p.z)}
export const pad=n=>String(n).padStart(2,'0')
export const formatTime=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60)+'.'+Math.floor(t*10)%10
export const angleOf=side=>({s:0,w:-HALF,n:PI,e:HALF})[side]??side
export function random(seed) {
 let a=seed|0
 return (lo=0,hi=1)=>{
   let t=a=(a+0x6D2B79F5)|0
   t=Math.imul(t^t>>>15,t|1)
   t^=t+Math.imul(t^t>>>7,t|61)
   return lo+(hi-lo)*((t^t>>>14)>>>0)/4294967296
 }
}
export const pick=(a,rand)=>a[Math.floor(rand(0,a.length))]
export function footprint(b){
 let w=Math.abs(Math.cos(b.angle)),d=Math.abs(Math.sin(b.angle))
 return {x:b.x,z:b.z,w:b.w*w+b.d*d,d:b.w*d+b.d*w}
}
export const contains=(b,x,z,pad=0)=>Math.abs(x-b.x)<b.w/2+pad && Math.abs(z-b.z)<b.d/2+pad
export function segmentDistance(x,z,a,b){
 const dx=b.x-a.x, dz=b.z-a.z, f=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
 return Math.hypot(x-a.x-f*dx,z-a.z-f*dz)
}
