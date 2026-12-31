// Only the opt-in relay is metered. Free tunnels can accept TCP writes
// faster than they deliver them. Do not build a queue of old game states.
export class RelayFlow{
 constructor(){
    this.last=new Map()
    this.probes=[]
    this.rtt=0
 }
 probe(at){
    this.probes.push(at)
    if(this.probes.length>14)this.probes.shift()
 }
 reply(at,now){
    const i=this.probes.indexOf(at)
    if(i<0)return 0
    this.probes.splice(0,i+1)
    const sample=Math.max(1,Math.round(now-at))
    this.rtt=this.rtt?.65*this.rtt+.35*sample:sample
    return sample
 }
 take(data,size,now){
    const field=data.t==='field',pose=data.t==='move'
    const kind=field?'field'+data.i:pose?'move':data.t==='match'?data.k:data.t
    const prev=this.last.get(kind)
    const age=prev?now-prev.at:Infinity
    // A missing reply for several seconds also means congestion. Use a
    // conservative initial rate until the first round trip has returned.
    const lag=this.probes.length>1?Math.max(this.rtt,now-this.probes[0]):this.rtt||1400
    const budget=lag>5000?560:lag>1150?860:lag>480?1350:lag>260?2650:6200
    const room=pose?data.r:data.id??data.campus
    let signature
    if(kind==='pad'||kind==='wheel'){
       signature=(kind==='pad'?data.a:data.u).join(',')
       // Never suppress an input transition, especially the release.
       if(prev?.room===room&&signature===prev.signature&&age<Math.min(305,200000/budget))return false
    }else{
       if(field)signature=data.v?.join(',')
       if(pose)signature=data.p.slice(0,7).join(',')+'|'+(data.ride?.slice(0,2).join(',')||'')
       if(prev?.room===room){
          const idle=signature!==undefined&&signature===prev.signature
          const step=(prev.size+14)*1000/budget
          const interval=idle?(field?2250:Math.min(790,step*3.1)):
             field?Math.min(300,step*1.9):Math.min(1190,step)
          const change=pose&&((data.p[4]===0)!==prev.stopped||prev.seat!==data.ride?.[0])
          if(!change&&age<interval)return false
       }
    }
    this.last.set(kind,{at:now,size,room,signature,stopped:pose&&data.p[4]===0,seat:pose?data.ride?.[0]:null})
    return true
 }
}
// At most half a degree of extra joint rotation per component. Preserve
// millimetre positions, velocities and heading exactly as in the LAN packet.
export function compactPose(data){
 const p=data.p
 if(!Array.isArray(p)||p.length!==77)return data
 let q=''
 for(let i=13;i<77;i++)q+=String.fromCharCode(128+Math.round(p[i]*.127))
 return {...data,p:p.slice(0,13),q:btoa(q)}
}
export function expandPose(data){
 if(!Array.isArray(data.p)||data.p.length!==13||typeof data.q!=='string'||data.q.length!==88)return null
 let binary
 try{binary=atob(data.q)}catch{return null}
 if(binary.length!==64)return null
 const p=data.p.slice()
 for(let i=0;i<64;i++)p.push(Math.round((binary.charCodeAt(i)-128)/.127))
 return {...data,p}
}
