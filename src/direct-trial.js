// A private relay can carry a single exchange of WebRTC descriptions.
// Only start ICE after BOTH players opt in. The room stays connected while
// the faster path is tested and remains responsible for membership and exit.
const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(16).padStart(8,'0')).join('')
const valid=k=>typeof k==='string'&&/^[\da-f]{16}$/.test(k)
export class DirectTrial{
 constructor(room,make){
    this.room=room;this.make=make
    this.state='idle';this.number=0;this.received=0;this.pending=new Map()
 }
 get active(){return this.state==='direct'}
 signal(op,extra={}){
    return this.room.base({t:'route',op,from:this.own,to:this.peer,...extra})
 }
 status(state){
    if(state===this.state)return
    this.state=state
    this.room.notify('route',state)
 }
 cancel(state='idle',tell=true){
    // Replay unacknowledged actions in order on fallback. The other
    // end ignores anything already applied before the break.
    const retry=Array.from(this.pending.values())
    this.pending.clear()
    if(state!=='idle'&&this.room.ready)for(const msg of retry)this.room.base(msg)
    if(tell&&(this.own||this.peer))this.signal('end')
    clearTimeout(this.timeout);clearInterval(this.timer)
    const path=this.path
    this.path=null;this.own=this.peer=''
    path?.stop('',true)
    this.status(state)
 }
 expire(ms){
    clearTimeout(this.timeout)
    this.timeout=setTimeout(()=>this.cancel('failed'),ms)
 }
 request(){
    if(this.own||!this.room.ready)return
    this.own=id()
    if(!this.signal('ask')){this.cancel('failed',false);return}
    if(this.peer)this.start()
    else{this.status('waiting');this.expire(62000)}
 }
 send(data,fast){
    if(fast||data.t==='ping'||data.t==='pong')return this.path.send(data,fast)
    if(this.pending.size>=32){this.cancel('failed');return this.room.base(data)}
    const msg={...data,wireId:++this.number}
    this.pending.set(msg.wireId,msg)
    if(!this.path.send(msg)&&this.active)this.cancel('failed')
    return this.room.ready
 }
 deliver(data,ack=false){
    const n=data.wireId
    if(n!==undefined){
       if(!Number.isSafeInteger(n)||n<1)return
       if(ack)this.path?.send({t:'route',op:'got',n})
       if(n<=this.received)return
       this.received=n
    }
    this.room.notify('packet',data)
 }
 receive(p){
    if(p.op==='end'){
       if(p.to&&this.own===p.to||p.from&&this.peer===p.from)this.cancel('off',false)
       return
    }
    if(p.op==='ask'){
       if(!valid(p.from)||this.peer||p.to&&p.to!==this.own)return
       this.peer=p.from
       if(this.own)this.start()
       else{this.status('invited');this.expire(65000)}
       return
    }
    if(!this.path||this.own!==p.to||this.peer!==p.from||p.op!=='sdp'||this.gotCode||this.active)return
    this.gotCode=true
    if(typeof p.code==='string')this.exchange(this.path,p.code)
 }
 start(){
    this.status('trying');this.expire(65000)
    this.gotCode=false
    const path=this.path=this.make((type,data)=>{
       if(this.path!==path)return
       if(type==='end')this.cancel('failed')
       else if(type==='open'){
          this.heard=performance.now()
          path.send({t:'route',op:'ready',to:this.peer})
          this.timer=setInterval(()=>{
             if(performance.now()-this.heard>4500||path.disconnectedAt&&performance.now()-path.disconnectedAt>1550){
                this.cancel('failed');return
             }
             path.send({t:'route',op:'check',to:this.peer})
             if(performance.now()-this.keep>9000){this.keep=performance.now();this.signal('keep')}
          },1050)
          this.keep=performance.now()
       }else if(type==='packet'){
          this.heard=performance.now()
          if(data.t==='route'){
             if(data.op==='got'){this.pending.delete(data.n);return}
             if(data.to===this.own&&['check','ready'].includes(data.op)){
                clearTimeout(this.timeout)
                this.status('direct')
             }
          }else if(this.active)this.deliver(data,true)
       }
    })
    if(this.room.host)this.exchange(path,null)
 }
 async exchange(path,description){
    try{
       if(description===null&&!this.room.host)throw Error()
       if(description!==null&&(typeof description!=='string'||description.length>11800))throw Error()
       if(this.room.host&&description!==null){
          await path.confirm(description)
          return
       }
       const code=await path.code(this.room.host,true,description||'')
       if(this.path===path&&(!code||code.length>11800||!this.signal('sdp',{code})))this.cancel('failed')
    }catch{if(this.path===path)this.cancel('failed')}
 }
}
