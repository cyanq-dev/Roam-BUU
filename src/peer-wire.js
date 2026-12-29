// Transport only. No public room directory, analytics, remote scripts or photo upload.
// RTC uses two manually shared descriptions. LAN uses the opt-in Windows host.
const maxPacket=12288
const pairPath=/^\/[A-Za-z0-9_-]{20}$/
export const internetPage='https://cyanq-dev.github.io/Roam-BUU/'
export function lanURL(loc){
 if(loc.protocol!=='http:'||!pairPath.test(loc.pathname)||!new URLSearchParams(loc.search).has('duo'))return ''
 const a=loc.hostname.split('.').map(Number)
 if(a.length!==4||a.some(n=>n<0||n>255||!Number.isInteger(n)))return ''
 if(!(a[0]===127||a[0]===10||(a[0]===192&&a[1]===168)||(a[0]===172&&a[1]>=16&&a[1]<32)))return ''
 return 'ws://'+loc.host+loc.pathname+'/pair'
}
const selector=/^BUU2([AB])([DZ])\.([\w-]{50,25000})$/
export function codeIn(input){
 const raw=String(input||'').trim().split('#buu=').at(-1)
 return selector.test(raw)?raw:''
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
function gather(pc){
 if(pc.iceGatheringState==='complete')return Promise.resolve()
 return new Promise(resolve=>{
   const finish=()=>{
     pc.removeEventListener('icegatheringstatechange',check)
     clearTimeout(timer);resolve()
   }
   const check=()=>{if(pc.iceGatheringState==='complete'||pc.signalingState==='closed')finish()}
   const timer=setTimeout(finish,7800)
   pc.addEventListener('icegatheringstatechange',check);check()
 })
}
export class PeerWire{
 constructor(notify){
    this.notify=notify;this.epoch=0;this.kind='';this.ready=false
    this.native=e=>{if(typeof e.data==='string'&&e.data.startsWith('room:')&&this.kind==='native')this.lanMessage(e.data.slice(5))}
    window.chrome?.webview?.addEventListener('message',this.native)
 }
 stop(reason='',silent=false){
    this.epoch++
    const {ws,pc,channel,fast,kind}=this
    this.ws=this.pc=this.channel=this.fast=null
    this.kind='';this.ready=false;this.host=false;this.disconnectedAt=0
    clearTimeout(this.timeout);clearInterval(this.keepAlive)
    if(kind==='native')window.chrome?.webview?.postMessage('room-quit')
    try{ws?.close();channel?.close();fast?.close();pc?.close()}catch{}
    if(!silent&&kind)this.notify('end',reason||'房间已关闭')
 }
 enter(host){
    if(this.ready)return
    this.ready=true;this.host=!!host
    clearTimeout(this.timeout);clearInterval(this.keepAlive)
    this.notify('open',this.host)
 }
 packet(str){
    if(!this.ready||typeof str!=='string'||str.length>maxPacket)return
    try{
       const data=JSON.parse(str)
       if(data&&typeof data==='object'&&!Array.isArray(data)&&typeof data.t==='string')this.notify('packet',data)
    }catch(err){
       if(!(err instanceof SyntaxError)){
          if(window.dev)console.error(err)
          this.stop('数据不兼容，已返回单人模式')
       }
    }
 }
 send(data,fast=false){
    if(!this.ready)return false
    const str=JSON.stringify(data)
    if(str.length>maxPacket)return false
    try{
       if(this.kind==='native'){window.chrome.webview.postMessage('room-send:'+str);return true}
       const c=this.ws||(fast&&this.fast?.readyState==='open'?this.fast:this.channel)
       if(!c||c.readyState!==(this.ws?1:'open'))return false
       if(fast&&c.bufferedAmount>49152)return false
       if(c.bufferedAmount>393216){this.stop('网络拥堵，请重新连接');return false}
       c.send(str);return true
    }catch{this.stop('连接已中断');return false}
 }
 lanMessage(s){
    if(typeof s!=='string')return
    switch(s){
      case '#A':case '#B':
         this.host=s==='#A'
         this.notify('seat',this.host)
         break
      case '#GO':this.enter(this.host);break
      case '#LEFT':this.stop('好友已离开，已恢复单人模式');break
      case '#END':this.stop('已关闭同网房间');break
      case '#FULL':this.stop('房间已有两人，请换一个房间');break
      default:if(s[0]==='{')this.packet(s)
    }
 }
 lan(){
    const url=lanURL(location)
    this.stop('',true)
    if(!url)throw Error('请通过同网二维码或同网链接打开')
    this.kind='lan'
    const epoch=this.epoch,ws=this.ws=new WebSocket(url)
    this.keepAlive=setInterval(()=>{
       if(ws.readyState===1&&this.ws===ws&&!this.ready)ws.send('{}')
    },14000)
    ws.onmessage=e=>{if(epoch===this.epoch)this.lanMessage(e.data)}
    ws.onclose=()=>{if(epoch===this.epoch)this.stop('电脑房间已关闭或网络已断开')}
    ws.onerror=()=>{if(epoch===this.epoch)this.stop('同网连接失败，检查热点或重新扫码')}
 }
 desk(){
    if(!window.buuDesktop||!window.chrome?.webview)return
    if(this.kind!=='native'){this.stop('',true);this.kind='native'}
    window.chrome.webview.postMessage('room-open')
 }
 rtc(host,stun){
    this.stop('',true)
    if(!globalThis.RTCPeerConnection)throw Error('当前浏览器不支持直连，请用 Chrome、Edge 或 Safari')
    const pc=new RTCPeerConnection({iceServers:stun?[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}]:[]})
    this.pc=pc;this.host=host;this.kind='rtc'
    const isCurrent=()=>this.pc===pc
    const lost=()=>{if(isCurrent())this.stop('没能保持直连，试试切换手机热点或同网扫码')}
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
 async code(host,stun,invitation=''){
    const pc=this.rtc(host,stun)
    if(!host)await pc.setRemoteDescription(await parsePair(invitation,true))
    await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer())
    await gather(pc)
    if(pc!==this.pc)return ''
    const code=await encodePair(pc.localDescription)
    if(pc!==this.pc)return ''
    if(!this.ready)this.timeout=setTimeout(()=>this.stop('邀请超时，请生成一份新邀请'),300000)
    return code
 }
 async confirm(response){
    const pc=this.pc
    if(!pc||!this.host||pc.signalingState!=='have-local-offer')throw Error('请先创建邀请，或等待当前连接')
    await pc.setRemoteDescription(await parsePair(response,false))
    if(this.pc!==pc||this.ready)return
    clearTimeout(this.timeout)
    this.timeout=setTimeout(()=>this.stop('未能直连。双方换用手机热点后再试，或改用同网扫码'),36000)
 }
}
