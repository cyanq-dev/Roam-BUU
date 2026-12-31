import test from 'node:test'
import assert from 'node:assert/strict'
import {styleOf,rides,kits,sliders,liveries,savedLooks,saveLook} from '../src/style-book.js'
import {lanURL,codeIn,encodePair,parsePair,internetPage} from '../src/peer-wire.js'
import {nickname,readPose,place} from '../src/partner.js'
import {requestFor,activities,PairMatch} from '../src/paired.js'
import {bicycleContact} from '../src/pair-race.js'

test('Wardrobe whitelists only numeric controls, including all twelve vehicle kits',()=>{
  let n=0
  assert.equal(Object.keys(sliders).length,9)
  for(const name of rides){
    for(const [kit] of kits[name].entries()){
      const look=styleOf({skin:4,shirt:11,photo:'test',portrait:'test',nose:-8,mouth:1.2,eyes:11,
        [name]:{kit,paint:11,stripe:liveries.length-1,trim:5,url:'test'}})
      assert.deepEqual(look[name],{kit,paint:11,stripe:3,trim:5})
      assert.equal(look.nose,-8)
      assert.equal(look.mouth,0)
      assert.equal(look.eyes,0)
      assert.equal(JSON.stringify(look).includes('test'),false)
      assert.deepEqual(look,styleOf(look));n++
    }
  }
  assert.equal(n,12)
})
test('Local outfit slots retain only whitelisted selections and round-trip independently',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let storage=''
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(_,s)=>storage=s,getItem:()=>storage}})
  try{
    assert.deepEqual(savedLooks(),[null,null,null])
    const look={smile:9,car:{kit:3},portrait:'data:image'}
    assert.ok(saveLook(0,look))
    assert.ok(saveLook(2,{shirt:6}))
    assert.equal(saveLook(-1,{}),false)
    assert.equal(saveLook(3,{}),false)
    assert.equal(storage.includes('data:image'),false)
    assert.deepEqual(savedLooks(),[styleOf(look),null,styleOf({shirt:6})])
    storage='invalid'
    assert.deepEqual(savedLooks(),[null,null,null])
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else delete globalThis.localStorage
  }
})
test('LAN connections require a local address and a correctly scoped room URL',()=>{
  const path='/0123456789ABCDEabcd_'
  for(const host of ['127.0.0.1:8123','10.0.0.22','172.16.5.1','172.31.255.1','192.168.2.4']){
    assert.equal(lanURL(new URL('http://'+host+path+'?duo=1')),'ws://'+host+path+'/pair')
  }
  for(const url of ['https://192.168.0.1'+path+'?duo=1','http://10.0.0.1'+path,
     'http://10.0.0.1/?duo=1','http://172.32.0.1'+path+'?duo=1',internetPage+'?duo=1']){
     assert.equal(lanURL(new URL(url)),'')
  }
})
test('Manual invitations round-trip without external signaling and reject invalid receipts or media',async()=>{
  const base='v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=fingerprint:placeholder\r\n'
  for(const type of ['offer','answer']){
    const code=await encodePair({sdp:base,type})
    assert.equal(codeIn(internetPage+'#buu='+code),code)
    assert.deepEqual(await parsePair(code,type==='offer'),{type,sdp:base})
    await assert.rejects(parsePair(code,type==='answer'))
  }
  await assert.rejects(parsePair(await encodePair({type:'offer',sdp:base+'m=audio 0 UDP 1\r\n'}),true))
  await assert.rejects(parsePair('invalid',false))
  await assert.rejects(encodePair({type:'offer',sdp:base+'1'.repeat(17000)}))
  assert.equal(codeIn('BUU2AZ.'+'a'.repeat(26000)),'')
})
test('Network display names and poses are bounded, with joint poses required',()=>{
  assert.equal(nickname('<a onclick="">★</a>'),'a onclicka')
  assert.equal(nickname('😀'), '同学')
  assert.equal(nickname('中文昵称 1234567890'),'中文昵称 12345')
  const p=Array(77).fill(0);p[0]=151;p[5]=3
  assert.equal(readPose({p,r:'0'}).x,.151)
  assert.equal(readPose({p,r:'0'}).type,'car')
  assert.equal(readPose({p,r:'0',door:['1',1,2,3]}).door,null)
  assert.equal(readPose({p:p.slice(1),r:'0'}),null)
  assert.equal(readPose({p,r:'A'.repeat(91)}),null)
  p[43]=NaN
  assert.equal(readPose({p,r:'0'}),null)
})
test('Classrooms, campuses and independent room layouts remain distinct',()=>{
  const key=(index,x=2,z=3,number=0,doorDirectory='')=>place({plan:{index},room:{door:{x,z},parent:{level:2,number},doorDirectory}})
  assert.notEqual(key(0),key(1))
  assert.notEqual(key(0,1,1),key(0,2,2))
  assert.notEqual(key(0,1,1,204),key(0,1,1,205))
})
const game={plan:{index:0,sports:[{kind:'basket'}],races:[{}]},world:{pitches:[{}],sports:{courses:[{}],courts:[{}]}}}
test('17 activities route to validated locations, sizes, modes and K1/T2 teams',()=>{
  assert.equal(activities(game).length,17)
  for(const id of ['chase','hide','derby'])assert.equal(activities(game).filter(x=>x.kind===id).length,1)
  for(const item of activities(game))assert.ok(requestFor(game,item))
  assert.deepEqual(requestFor(game,{kind:'robot',size:8,duration:-1,away:'x',campus:1}),{kind:'robot',campus:5,venue:0,home:'K1',away:'T2',size:3,duration:90})
  const full=requestFor(game,{kind:'robot',size:5,duration:300,home:'T2',away:'K1'})
  assert.equal(full.home,'T2');assert.equal(full.away,'K1');assert.equal(full.size,5)
  for(const invalid of [{kind:'toString'},{kind:'unknown'},{kind:'travel',campus:8},{kind:'track',venue:-3}])assert.equal(requestFor(game,invalid),null)
  assert.equal(requestFor(game,{kind:'track',mode:'bad'}).mode,'foot')
  assert.equal(requestFor(game,{kind:'travel',campus:7}).campus,7)
})
test('Race standings reward lower time, field games higher points, ties split',()=>{
  for(const kind of ['track','route','hoops','spar','football','air']){
    let result
    const m=new PairMatch({g:{audio:{success(){}}},host:true,slot:0,end(_,r){result=r}},{kind})
    m.result([5,6])
    assert.equal(result.winner,['track','route'].includes(kind)?0:1)
    m.result([6,6]);assert.equal(result.winner,-1)
  }
})
function rider(side,dir){
 const kick=dir?{t:.23,side:dir,landed:false}:null
 return {battle:{serial:0,draftTime:0,riders:[{kick,cool:0,stun:0,lean:0,grace:0,shove:0,hits:0,taken:0,counters:0}]},edge:2,elapsed:1,metres:15,speed:10,energy:.3,side}
}
test('Bicycle contact resolves both seats symmetrically and blocks equal-time kicks',()=>{
 for(const dir of [-1,1]){
   const a=rider(-.5*dir,dir),b=rider(.5*dir,0)
   bicycleContact(a,b,.01)
   assert.equal(a.battle.riders[0].hits,1)
   assert.equal(b.battle.riders[0].taken,1)
   assert.ok(b.speed<10)
   bicycleContact(a,b,.01)
   assert.equal(a.battle.riders[0].hits,1)
 }
 const a=rider(-.5,1),b=rider(.5,-1)
 bicycleContact(a,b,.01)
 for(const s of [a,b]){
   assert.equal(s.speed,10);assert.equal(s.battle.signal,'counter')
 }
})
test('Bike contact requires proximity and a clear path',()=>{
 for(const skip of ['distance','farSide','obstacle','afterFinish']){
    const a=rider(-.5,1),b=rider(.5,0)
    if(skip==='distance')b.metres+=4
    if(skip==='farSide')b.side=1.65
    if(skip==='obstacle')a.clearShot=()=>false
    if(skip==='afterFinish')b.finished=true
    bicycleContact(a,b,.01)
    assert.equal(b.battle.riders[0].taken,0)
 }
})
