// Transport only. No public room directory, analytics, remote scripts or photo upload.
// RTC uses two manually shared descriptions. LAN uses the opt-in Windows host.
import {RelayFlow,compactPose,expandPose} from './relay-flow.js'
import {DirectTrial} from './direct-trial.js'
const maxPacket=12288
const pairPath=/^\/[A-Za-z0-9_-]{20}$/
export const internetPage='https://cyanq-dev.github.io/Roam-BUU/join.html'
export function lanURL(loc){
 if(loc.protocol!=='http:'||!pairPath.test(loc.pathname)||!new URLSearchParams(loc.search).has('duo'))return ''
 const a=loc.hostname.split('.').map(Number)
 if(a.length!==4||a.some(n=>n<0||n>255||!Number.isInteger(n)))return ''
 if(!(a[0]===127||a[0]===10||(a[0]===192&&a[1]===168)||(a[0]===172&&a[1]>=16&&a[1]<32)))return ''
 return 'ws://'+loc.host+loc.pathname+'/pair'
}
const selector=/^BUU2([AB])([DZ])\.([\w-]{50,25000})$/
export function codeIn(input){
 const full=String(input||'').trim()
 if(full.length>33000)return ''
 const raw=full.split('#buu=').at(-1).replace(/[\s\u200b\u200e\ufeff]/g,'')
 return selector.test(raw)||relayPattern.test(raw)||alternatePattern.test(raw)?raw:''
}
const relayPattern=/^BUU2R\.([a-z0-9][a-z0-9-]{1,61}[a-z0-9])\.([\w-]{32})$/
const alternatePattern=/^BUU2L\.([a-z0-9][a-z0-9-]{4,61}[a-z0-9](?:\.[a-z0-9]{2,12})?)\.([\w-]{32})$/
export function relayTarget(input){
 const code=codeIn(input),alt=alternatePattern.exec(code)
 const m=alt||relayPattern.exec(code)
 if(!m)return null
 const suffix=alt?'.lhr.life':'.trycloudflare.com'
 return {url:'wss://'+m[1]+suffix+'/roam-buu/pair',protocol:'roam.'+m[2],provider:alt?'localhost.run':'Cloudflare'}
}
// Keep only counts for the UI. Candidate addresses stay in the WebRTC offer.
export function iceProfile(sdp){
 const p={local:0,public:0,relay:0}
 for(const line of String(sdp||'').split(/\r?\n/)){
    if(!line.startsWith('a=candidate:'))continue
    const f=line.split(/\s+/),typ=f[f.indexOf('typ')+1],ip=f[4]||''
    if(typ==='relay')p.relay++
    else if(typ==='srflx'||typ==='prflx'||typ==='host'&&/^[23][0-9a-f]{3}:/i.test(ip))p.public++
    else if(typ==='host')p.local++
 }
 return p
}
export function iceHelp(p,stun){
 if(!p?.local&&!p?.public&&!p?.relay)return '没有可用的网络地址。请允许浏览器联网，或由 Windows 端开启临时中转。'
 if(p.public||p.relay)return '已找到公网候选地址，仍需双方确认后才能验证连通。'
 if(!stun)return '已关闭公网地址查询，跨网建议开启 STUN 后重新邀请。'
 return '仅找到本地地址。若双方不在同一网络，建议改用临时中转或换热点。'
}
function convert(data,kind){
 const reader=new Blob([data]).stream().pipeThrough(kind).getReader()
 return (async()=>{
   const blocks=[];let size=0
   for(;;){
      const {done,value}=await reader.read()
      if(done)break
      size+=value.length
      if(size>24576){await reader.cancel();throw Error('邀请太长，请重新建立房间')}
      blocks.push(value)
   }
   return new Uint8Array(await new Blob(blocks).arrayBuffer())
 })()
}
export async function encodePair(desc){
 let bytes=new TextEncoder().encode(desc.sdp),format='D'
 if(bytes.length>16640)throw Error('网络接口过多，请切到单一网络重试')
 if(typeof CompressionStream!=='undefined'){
    try{bytes=await convert(bytes,new CompressionStream('deflate'));format='Z'}catch{}
 }
 const body=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 return 'BUU2'+(desc.type==='offer'?'A':'B')+format+'.'+body
}
export async function parsePair(text,offer){
 const m=selector.exec(codeIn(text))
 if(!m||m[1]!== (offer?'A':'B'))throw Error(offer?'请粘贴房主发来的完整邀请':'请粘贴好友生成的回执')
 try{
    let bytes=Uint8Array.from(atob(m[3].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
    if(m[2]==='Z')bytes=await convert(bytes,new DecompressionStream('deflate'))
    const sdp=new TextDecoder().decode(bytes)
    if(!sdp.startsWith('v=0')||sdp.length>16640||!/^m=application .*SCTP.*webrtc-datachannel/m.test(sdp)||
       (sdp.match(/^m=/gm)||[]).length!==1||!/^a=fingerprint:/m.test(sdp))throw Error()
    return {type:offer?'offer':'answer',sdp}
 }catch{throw Error('邀请损坏或浏览器不支持解码，请用新版系统浏览器重试')}
}
// A manual exchange cannot trickle later candidates. Once a usable route
// appears, allow slower adapters to finish without waiting on a blocked STUN
// server for the entire timeout. A local address is not proof of WAN access.
function gather(pc,stun){
 if(pc.iceGatheringState==='complete')return Promise.resolve()
 return new Promise(resolve=>{
   let settle
   const finish=()=>{
     pc.removeEventListener('icegatheringstatechange',check)
     pc.removeEventListener('icecandidate',check)
     clearTimeout(timer);clearTimeout(settle);resolve()
   }
   const check=()=>{
     if(pc.iceGatheringState==='complete'||pc.signalingState==='closed'){finish();return}
     const p=iceProfile(pc.localDescription?.sdp)
     if(stun&&p.public){
        clearTimeout(settle)
        settle=setTimeout(finish,1650)
     }
   }
   const timer=setTimeout(finish,stun?10200:4800)
   pc.addEventListener('icegatheringstatechange',check)
   pc.addEventListener('icecandidate',check);check()
 })
}
export class PeerWire{
 constructor(notify,desktop=true){
    this.flow=new RelayFlow()
    this.notify=notify;this.epoch=0;this.kind='';this.ready=false
    this.native=e=>{if(typeof e.data==='string'&&e.data.startsWith('room:')&&this.kind==='native')this.lanMessage(e.data.slice(5))}
    if(desktop)window.chrome?.webview?.addEventListener('message',this.native)
 }
 stop(reason='',silent=false){
    this.epoch++
    const {ws,pc,channel,fast,kind}=this
    if(ws?.readyState===1)try{ws.send?.('#QUIT')}catch{}
    this.returning=false;this.resumePass='';this.fastPose=false
    clearTimeout(this.returnDeadline)
    this.trial?.cancel('idle',false);this.trial=null
    this.ws=this.pc=this.channel=this.fast=null
    this.flow=new RelayFlow()
    this.kind='';this.ready=false;this.host=false;this.disconnectedAt=0;this.tunnel=false;this.routeHint='';this.localIce=null;this.farIce=null;this.expires=0
    clearTimeout(this.timeout);clearInterval(this.keepAlive)
    if(kind==='native')window.chrome?.webview?.postMessage('room-quit')
    try{ws?.close();channel?.close();fast?.close();pc?.close()}catch{}
    if(!silent&&kind)this.notify('end',{kind,reason:reason||'房间已关闭'})
 }
 enter(host){
    if(this.ready)return
    this.ready=true;this.host=!!host;this.expires=0
    clearTimeout(this.timeout);clearInterval(this.keepAlive)
    if(this.viaRelay)this.trial=new DirectTrial(this,notify=>new PeerWire(notify,false))
    this.notify('open',this.host)
 }
 packet(str){
    if(!this.ready||typeof str!=='string'||str.length>maxPacket)return
    try{
       let data=JSON.parse(str)
       if((this.viaRelay||this.fastPose)&&data?.t==='move'&&data.q!==undefined)data=expandPose(data)
       if(!data||typeof data!=='object'||Array.isArray(data)||typeof data.t!=='string')return
       if(this.trial){
          if(data.t==='route')this.trial.receive(data)
          else this.trial.deliver(data)
       }else this.notify('packet',data)
    }catch(err){
       if(!(err instanceof SyntaxError)){
          if(window.dev)console.error(err)
          this.stop('数据不兼容，已返回单人模式')
       }
    }
 }
 send(data,fast=false){
    if(this.returning)return false
    if(this.trial?.active)return this.trial.send(data,fast)
    return this.base(data,fast)
 }
 base(data,fast=false){
    if(!this.ready||this.returning)return false
    if((this.viaRelay||this.fastPose)&&data.t==='move')data=compactPose(data)
    const str=JSON.stringify(data)
    if(str.length>maxPacket)return false
    if(this.viaRelay&&fast&&!this.flow.take(data,str.length,performance.now()))return false
    try{
       if(this.kind==='native'){window.chrome.webview.postMessage('room-send:'+str);return true}
       const c=this.ws||(fast&&this.fast?.readyState==='open'?this.fast:this.channel)
       if(!c||c.readyState!==(this.ws?1:'open'))return false
       if(fast&&c.bufferedAmount>(this.viaRelay?3072:49152))return false
       if(c.bufferedAmount>393216){this.stop('网络拥堵，请重新连接');return false}
       c.send(str);return true
    }catch{this.stop('连接已中断');return false}
 }
 interrupted(){
    if(this.returning||!this.ready)return
    this.returning=true
    this.trial?.cancel('idle',false)
    this.returnDeadline=setTimeout(()=>this.stop('重连超时，已恢复单人漫游'),this.viaRelay?35500:17000)
    this.notify('interrupted')
 }
 lanMessage(s){
    if(typeof s!=='string')return
    switch(s){
      case '#A':case '#B':
         this.host=s==='#A'
         this.notify('seat',this.host)
         break
      case '#WAIT':this.interrupted();break
       case '#RESTORED':
          if(!this.ready||!this.returning)return
          clearTimeout(this.returnDeadline);this.returning=false;this.flow=new RelayFlow()
          this.notify('restored');break
       case '#GO':this.enter(this.host);break
      case '#LEFT':this.stop('好友已离开，已恢复单人模式');break
      case '#END':this.stop(this.viaRelay?'已关闭临时中转':'已关闭同网房间');break
      case '#FULL':this.stop('房间已有两人，请换一个房间');break
      default:if(s[0]==='{')this.packet(s)
    }
 }
 lan(){
    const url=lanURL(location)
    if(!url)throw Error('请通过同网二维码或同网链接打开')
    this.socket(url)
 }
 relay(invitation){
    const r=relayTarget(invitation)
    if(!r)throw Error('请粘贴好友发来的完整临时中转链接')
    if(location.protocol!=='file:'&&location.origin!=='https://cyanq-dev.github.io')throw Error('请在游戏官网或本地游戏内打开中转邀请')
    this.socket(r.url,r.protocol)
 }
 socket(url,protocol){
    this.stop('',true)
    this.kind=protocol?'relay':'lan'
    const why=protocol?'没有接通临时房间。请让房主保持窗口开启，检查邀请是否失效，或换用另一条中转线路。':'同网连接失败，检查热点或重新扫码'
    const epoch=this.epoch
    const started=performance.now()
    let attempt=0,seated=false,retries=0
    const connect=()=>{
       if(epoch!==this.epoch)return
       let ws
       try{ws=this.ws=protocol?new WebSocket(url,protocol):new WebSocket(url)}
       catch{this.stop(why);return}
       const current=()=>epoch===this.epoch&&this.ws===ws
       const lost=()=>{
          if(!current())return
          this.ws=null
          clearTimeout(this.timeout)
          try{ws.close()}catch{}
          // Only retry the original endpoint. A seat token is held in memory.
          if(this.resumePass&&this.ready){
             this.interrupted()
             this.timeout=setTimeout(connect,Math.min(2400,390*Math.pow(1.54,retries++)))
             return
          }
          // A newly registered tunnel sometimes fails its first handshakes.
          // If both failures arrived quickly, allow one last delayed attempt.
          // Once a seat exists, only the in-memory resume path may be used.
          if(protocol&&!seated&&!this.ready&&(attempt===0||attempt===1&&performance.now()-started<13000)){
             this.notify('retry',++attempt)
             this.timeout=setTimeout(connect,attempt===1?1450:3600)
             return
          }
          this.stop(seated||this.ready?'房间已关闭或网络已断开':why)
       }
       let returned=false
       const reclaim=()=>{
          if(!current()||returned||!this.returning||!this.resumePass||ws.readyState!==1)return
          if(protocol&&ws.protocol!==protocol){this.stop(why);return}
          try{ws.send('#BACK:'+this.resumePass);returned=true}catch{lost()}
       }
       // Send as soon as the *same* room and subprotocol are open. On a
       // high-latency tunnel waiting for the server prompt costs a round trip.
       ws.onopen=reclaim
       this.timeout=setTimeout(lost,protocol?19500:15000)
       ws.onmessage=e=>{
          if(!current())return
          if(protocol&&ws.protocol!==protocol){this.stop(why);return}
          if(typeof e.data!=='string')return
          if(e.data==='#RESUME?'){
             if(!this.returning||!this.resumePass){this.stop('房间在等待原来的好友重连');return}
             reclaim();return
          }
          if(this.returning&&e.data==='#FULL'&&retries<(protocol?10:5)){lost();return}
          if(e.data==='#A'||e.data==='#B'){
             if(this.returning){this.stop('原房间已结束，请重新邀请');return}
             clearTimeout(this.timeout);seated=true;ws.send?.('#KEEP')
          }
          if(/^#PASS:[a-zA-Z0-9_-]{32}$/.test(e.data)){
             if(seated&&!this.returning)this.resumePass=e.data.slice(6)
             return
          }
          if(e.data==='#RESTORED'){clearTimeout(this.timeout);retries=0}
          if(this.returning&&e.data.charAt(0)!=='#')return
          this.lanMessage(e.data)
       }
       ws.onclose=lost;ws.onerror=lost
    }
    this.keepAlive=setInterval(()=>{
       if(this.ws?.readyState===1&&!this.ready)this.ws.send('{}')
    },14000)
    connect()
 }
 desk(remote=false){
    if(!window.buuDesktop||!window.chrome?.webview)return
    if(this.kind!=='native'){this.stop('',true);this.kind='native'}
    this.tunnel=remote
    window.chrome.webview.postMessage(remote?'room-relay-open':'room-open')
 }
 get viaRelay(){return this.kind==='relay'||this.kind==='native'&&this.tunnel}
 get linkName(){return this.trial?.active?'直连 · 中转待命':this.viaRelay?'临时中转':this.kind==='rtc'?'异地直连':'同网'}
 rtc(host,stun){
    this.stop('',true)
    if(!globalThis.RTCPeerConnection)throw Error('当前浏览器不支持直连，请用 Chrome、Edge 或 Safari')
    const servers=['stun:stun.cloudflare.com:3478','stun:global.stun.twilio.com:3478','stun:stun.l.google.com:19302']
    const pc=new RTCPeerConnection({iceServers:stun?servers.map(urls=>({urls})):[]})
    this.pc=pc;this.host=host;this.kind='rtc'
    const isCurrent=()=>this.pc===pc
    const lost=()=>{if(isCurrent())this.directFailure()}
    const bind=c=>{
       if(!isCurrent())return
       if(c.label==='campus'&&!this.channel){
          this.channel=c;c.onclose=lost;c.onerror=lost
          c.onopen=()=>{if(isCurrent())this.enter(host)}
          if(c.readyState==='open')this.enter(host)
       }else if(c.label==='motion'&&!this.fast)this.fast=c
       else{c.close();return}
       c.onmessage=e=>{if(isCurrent())this.packet(e.data)}
    }
    pc.oniceconnectionstatechange=()=>{
       if(!isCurrent())return
       if(pc.iceConnectionState==='failed')lost()
       else if(pc.iceConnectionState==='disconnected')this.disconnectedAt||=performance.now()
       else if(['connected','completed'].includes(pc.iceConnectionState))this.disconnectedAt=0
    }
    pc.onconnectionstatechange=()=>{
       if(!isCurrent())return
       if(['failed','closed'].includes(pc.connectionState)){lost();return}
       if(pc.connectionState==='disconnected'){
          if(!this.disconnectedAt)this.disconnectedAt=performance.now()
       }else this.disconnectedAt=0
    }
    if(host){
       bind(pc.createDataChannel('campus'))
       bind(pc.createDataChannel('motion',{ordered:false,maxRetransmits:0}))
    }else pc.ondatachannel=e=>bind(e.channel)
    return pc
 }
 directFailure(){
    const blocked=p=>p&&!p.public&&!p.relay
    this.stop(this.ready?'直连已中断。可换用临时中转或重新邀请。':
      blocked(this.localIce)||blocked(this.farIce)?'一方只有本地地址。打开 STUN 重新邀请，或改用临时中转。':
      '两端未能建立直连，可能受网络或防火墙限制。请改用临时中转或换热点。')
 }
 async code(host,stun,invitation=''){
    const pc=this.rtc(host,stun)
    if(!host){
       const remote=await parsePair(invitation,true)
       if(this.pc!==pc)return ''
       this.farIce=iceProfile(remote.sdp)
       await pc.setRemoteDescription(remote)
    }
    await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer())
    await gather(pc,stun)
    if(pc!==this.pc)return ''
    this.localIce=iceProfile(pc.localDescription.sdp)
    this.routeHint=iceHelp(this.localIce,stun)
    const code=await encodePair(pc.localDescription)
    if(pc!==this.pc)return ''
    if(!this.ready){
       this.expires=Date.now()+300000
       this.timeout=setTimeout(()=>{if(this.pc===pc)this.stop('邀请超时，请生成一份新邀请')},300000)
    }
    return code
 }
 async confirm(response){
    const pc=this.pc
    if(!pc||!this.host||pc.signalingState!=='have-local-offer')throw Error('请先创建邀请，或等待当前连接')
    const remote=await parsePair(response,false)
    if(this.pc!==pc)return
    this.farIce=iceProfile(remote.sdp)
    await pc.setRemoteDescription(remote)
    if(this.pc!==pc||this.ready)return
    clearTimeout(this.timeout)
    this.expires=0
    this.timeout=setTimeout(()=>{if(this.pc===pc)this.directFailure()},34000)
 }
}
