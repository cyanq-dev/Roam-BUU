import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PeerWire,relayTarget,codeIn,iceProfile,iceHelp,internetPage} from '../src/peer-wire.js'
import {DirectTrial} from '../src/direct-trial.js'
import {RelayFlow,compactPose,expandPose} from '../src/relay-flow.js'

const fake='T'.repeat(32)
const ticket='BUU2L.test-only-lab.ab.'+fake
const base='BUU2R.test-only.'+fake
test('relay invitation accepts the two providers only, with secret in protocol not URL',()=>{
 for(const s of [base,ticket]){
    const pasted=internetPage+'#buu='+s.slice(0,9)+'\n\u200b'+s.slice(9)
    const target=relayTarget(pasted)
    assert.equal(codeIn(pasted),s)
    assert.equal(target.protocol,'roam.'+fake)
    assert.equal(target.url,s===ticket?'wss://test-only-lab.ab.lhr.life/roam-buu/pair':'wss://test-only.trycloudflare.com/roam-buu/pair')
    assert.ok(!target.url.includes(fake))
 }
 for(const s of ['',ticket+'a',base.slice(1),base+'?other=1',base.replace('test-only','bad.name'),ticket.replace('test-only','bad@name'),ticket.replace('.ab.','.ab.xx.'),ticket.replace('lab','lab:9000'),ticket.replace('lab','bad/path'),ticket.repeat(1600)]){
    assert.equal(relayTarget(s),null)
 }
})
test('candidate hints disclose counts only, distinguish disabled STUN, public IPs and IPv6',()=>{
 const candidate=(k,typ)=>'a=candidate:0 1 udp 1 '+k+' 1234 typ '+typ
 const local=iceProfile(candidate('guest.local','host'))
 assert.deepEqual(local,{local:1,public:0,relay:0})
 assert.match(iceHelp(local,false),/STUN/)
 assert.match(iceHelp(local,true),/中转/)
 const pub=iceProfile([candidate('2001:db8::1','host'),candidate('example.invalid','srflx'),candidate('guest.local','host'),candidate('relay.invalid','relay')].join('\r\n'))
 assert.deepEqual(pub,{local:1,public:2,relay:1})
 assert.doesNotMatch(iceHelp(pub,true),/invalid|2001|guest/)
})
test('relay rotations round trip within five thousandths, all world coordinates remain exact',()=>{
 const a={p:Array.from({length:77},(_,i)=>i<13?i*710:Math.round(1000*Math.sin(i))),n:17,r:'6',t:'move'}
 const b=compactPose(a),c=expandPose(b)
 assert.ok(JSON.stringify(b).length<JSON.stringify(a).length)
 assert.deepEqual(c.p.slice(0,13),a.p.slice(0,13))
 assert.ok(a.p.every((v,i)=>Math.abs(v-c.p[i])<=4))
 for(const q of [null,4,'','*'.repeat(88),'a'.repeat(90)])assert.equal(expandPose({...b,q}),null)
})
test('slow probes are matched independently of the latest ping and discarded once acknowledged',()=>{
 const f=new RelayFlow()
 f.probe(10);f.probe(2410);f.probe(4810)
 assert.equal(f.reply(10,5380),5370)
 assert.equal(f.reply(10,5800),0)
 assert.equal(f.reply(-1,6000),0)
 assert.equal(f.reply(4810,6700),1890)
 assert.equal(f.reply(2410,7100),0)
 for(let i=0;i<500;i++)f.probe(i*20)
 assert.ok(f.probes.length<=14)
})
test('old poses are dropped under load while an input change and release are immediate',()=>{
 const f=new RelayFlow(),pad={t:'match',id:1,k:'pad',a:[0,1,1]},pose={t:'move',p:[10,9,8],r:'0'}
 assert.equal(f.take(pad,79,10),true)
 assert.equal(f.take(pad,79,21),false)
 assert.equal(f.take({...pad,a:[0,0,0]},76,21),true)
 assert.equal(f.take({...pad,id:2},76,22),true)
 assert.ok(f.take(pose,190,100))
 assert.ok(!f.take(pose,190,220))
 assert.ok(f.take({...pose,r:'1'},190,221))
 assert.ok(f.take(pose,190,3000))
 const tick=lag=>{
    const e=new RelayFlow()
    e.rtt=lag
    return Array.from({length:100},(_,i)=>e.take({...pose,p:[i,0,0]},188,60*i)).filter(Boolean).length
 }
 assert.ok(tick(130)>tick(4700))
})
test('only a two-way request starts negotiation, old requests cannot control a later session',()=>{
 let attempts=0
 const messages=[],room={host:false,ready:true,notify(){},base(s){messages.push(s);return true}}
 const trial=new DirectTrial(room,()=>{attempts++;return {stop(){}}})
 try{
    trial.receive({op:'ask',from:'0'.repeat(16)})
    trial.receive({op:'sdp',code:'ignored'})
    assert.equal(trial.state,'invited')
    assert.equal(attempts,0)
    trial.cancel('off')
    assert.equal(messages.at(-1).op,'end')
    trial.request()
    assert.equal(attempts,0)
    trial.receive({op:'ask',from:'1'.repeat(16),to:'nope'})
    assert.equal(attempts,0)
    trial.receive({op:'ask',from:'1'.repeat(16),to:trial.own})
    assert.equal(attempts,1)
    trial.receive({op:'end',from:'0'.repeat(16)})
    assert.equal(trial.state,'trying')
 }finally{trial.cancel()}
})
test('fallback replays outstanding button but receiver never counts an action twice',()=>{
 const replay=[],game=[]
 const room={ready:true,base(v){replay.push(v);return true},notify(k,v){if(k==='packet')game.push(v)}}
 const trial=new DirectTrial(room,()=>{})
 trial.path={send(){return true},stop(){}}
 trial.state='direct'
 trial.send({t:'match',k:'button'},false)
 trial.send({t:'match',k:'state'},true)
 trial.cancel('failed',false)
 assert.equal(replay.length,1)
 trial.deliver(replay[0]);trial.deliver(replay[0])
 assert.equal(game.length,1)
 assert.equal(trial.pending.size,0)
})
test('transport ignores late events and never reconnects to a full room',()=>{
 const old=globalThis.WebSocket
 const logs=[]
 class Socket{
    constructor(url,protocol){Object.assign(this,{url,protocol,bufferedAmount:0,readyState:1})}
    push(data){this.onmessage({data})}
    close(){this.readyState=3}
 }
 globalThis.WebSocket=Socket
 const wire=new PeerWire((k,v)=>logs.push([k,v]),false)
 const start=()=>{const remote=relayTarget(ticket);wire.socket(remote.url,remote.protocol);return wire.ws}
 try{
    const a=start()
    a.onerror()
    assert.equal(logs[0][0],'retry')
    const b=start()
    a.push('#GO');a.onclose()
    assert.ok(!wire.ready&&wire.ws===b)
    b.push('#FULL')
    assert.match(logs.at(-1)[1].reason,/已有两人/)
    assert.equal(wire.kind,'')
    const c=start()
    c.push('#A');c.push('#GO')
    assert.ok(wire.trial&&!wire.trial.active&&wire.ready)
    c.onclose()
    assert.ok(!wire.ready&&!wire.trial)
    assert.equal(logs.filter(([k])=>k==='retry').length,1)
 }finally{wire.stop('',true);globalThis.WebSocket=old}
})
