import {clamp} from './math.js'

export const fixed=v=>Math.round(v*1000)/1000
export const nums=(a,count,bound=1000000)=>Array.isArray(a)&&a.length===count&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=bound)
const stick=n=>Math.round(clamp(n||0,-1,1)*100)
function controls(i={}){
 return [stick(i.x),stick(i.forward),(i.fast?1:0)|(i.brake?2:0)|(i.down?4:0)]
}
function unpack(a){
 if(!nums(a,3,100))return null
 return {x:a[0]*.01,forward:a[1]*.01,fast:!!(a[2]&1),brake:!!(a[2]&2),down:!!(a[2]&4)}
}
// Analogue state is refreshed even when stationary, so a lost release packet
// cannot keep a player moving. One-off actions use the ordered channel.
export class PairControls{
 constructor(m){
    this.m=m;this.host=m.host;this.slot=m.slot;this.network=true
    this.g=m.g;this.scene=m.scene;this.remote={};this.local={}
    this.seq=0;this.seen=-1;this.sentAt=-1e4;this.inputAt=-1e4
 }
 reset(){
    this.remote={};this.local={}
    this.lastKeys=null;this.sentAt=-1e4
 }
 read(input={}){
    this.local=input
    const t=performance.now()
    if(t-this.inputAt>800)this.remote={}
    if(!this.host&&this.m.active&&!this.m.paused){
       const a=controls(input),signature=a.join('/')
       if(t-this.sentAt>90||this.lastKeys!==signature&&t-this.sentAt>17){
          this.lastKeys=signature;this.sentAt=t
          this.m.send('pad',{n:++this.seq,a},true)
       }
    }
    return this.host?[input,this.remote]:[this.remote,input]
 }
 button(key){
    if(!this.m.active||this.m.paused)return false
    if(this.host)this.press?.(0,key)
    else this.m.send('button',{key})
    return true
 }
 tick(dt){
    if(!this.host||!this.m.active||this.m.paused)return
    const t=performance.now()
    if(t-this.sentAt<(this.interval||46))return
    this.sentAt=t
    this.m.send('state',{n:++this.seq,a:controls(this.local),v:this.pack()},true)
 }
 message(p){
    if(p.k==='button'&&this.host&&typeof p.key==='string'&&p.key.length<=20){
       if(!this.m.paused)this.press?.(1,p.key)
       return true
    }
    if(p.k!==(this.host?'pad':'state')||!Number.isSafeInteger(p.n)||p.n<=this.seen||this.m.paused)return false
    const remote=unpack(p.a)
    if(!remote)return false
    if(!this.host&&!this.unpack(p.v))return false
    this.inputAt=performance.now();this.seen=p.n
    this.remote=remote
    return true
 }
}
