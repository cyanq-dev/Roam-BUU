import {CAMPUSES,makePlan} from './places.js'
import {competitionRecords} from './sports-plan.js'
import {pad,clamp} from './math.js'
import {defaultKeys,readKeys} from './quick-layout.js'
import {Honors} from './honors.js'

export const STORAGE_KEY='buu-open-campus-v1'
const defaults=()=>({v:1,campus:0,visited:[],stamps:{},jobs:{},records:{},positions:{},settings:{light:1,cycle:true,climate:0,look:0,pin:0,lastPin:0,quality:2,autoQuality:true,sound:true,sensitivity:1,minimap:true,touchSkills:defaultKeys()}})
// Build this read-only index once when bundling, so the first goal or stamp
// never has to construct the other seven campus plans on the render thread.
export function makeHandbook(){
 return CAMPUSES.map((c,index)=>{
    const p=makePlan(index)
    return {id:c.id,name:c.name,index,competitions:competitionRecords(p),
            stamps:p.stops.map(s=>s.id),
            jobs:p.errands.map((_,i)=>c.id+'-'+i),
            races:p.races.map((_,i)=>c.id+':race:'+i),
            hoops:c.id+':hoops',goals:p.sports.some(s=>!s.noBall&&(s.kind==='track'||s.kind==='football'))?c.id+':goals':null}
 })
}
let handbook=typeof __BUU_PROGRESS_INDEX__==='undefined'?null:__BUU_PROGRESS_INDEX__
function known(){return handbook??=makeHandbook()}
const kind='buu-campus-passport'
function saveFile(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),15000)
}
// Whitelist only in-game achievements. Movement, preferences and personal images
// never leave this browser through a progress backup.
function combine(data,incoming){
 if(!Array.isArray(incoming.visited)||['jobs','stamps','records'].some(k=>!incoming[k]||typeof incoming[k]!=='object'||Array.isArray(incoming[k])))throw Error('format')
 let changed=0
 const add=(o,id,v)=>{
   if(v!==o[id]){o[id]=v;changed++}
 }
 for(const c of known()){
    if(incoming.visited.includes(c.index)&&!data.visited.includes(c.index)){
       data.visited.push(c.index)
       changed++
    }
    for(const k of ['jobs','stamps'])for(const id of c[k]){
       const time=incoming[k][id]
       if(Number.isSafeInteger(time)&&time>0&&time<=8640000000000000&&!data[k][id])add(data[k],id,time)
    }
    for(const id of [...c.races,...c.competitions.times]){
       const n=incoming.records[id]
       if(Number.isFinite(n)&&n>0&&n<86400)add(data.records,id,Math.min(n,data.records[id]??Infinity))
    }
    for(const [id,limit] of c.competitions.scores){
       const value=incoming.records[id]
       if(Number.isSafeInteger(value)&&value>=0&&value<=limit)add(data.records,id,Math.max(value,data.records[id]??0))
    }
    const score=incoming.records[c.hoops]
    if(Number.isInteger(score)&&score>=0&&score<=5)add(data.records,c.hoops,Math.max(score,data.records[c.hoops]??0))
    if(c.goals){
       const hits=incoming.records[c.goals]
       if(Number.isSafeInteger(hits)&&hits>0)add(data.records,c.goals,Math.max(hits,data.records[c.goals]??0))
    }
 }
 for(const [k,limit] of [['bsh:chain',6],['bsh:tiles',1000000],['xyl:stage',1000000],['phy:stage',1000000],['phy:dots',1000000]]){
    const val=incoming.records[k]
    if(Number.isInteger(val)&&val>0&&val<=limit)add(data.records,k,Math.max(val,data.records[k]||0))
 }
 const cups=incoming.records['north:cupping']
 if(Number.isSafeInteger(cups)&&cups>=4&&cups<=1000000)add(data.records,'north:cupping',Math.min(cups,data.records['north:cupping']??Infinity))
 const delivery=incoming.records['by:trolley']
 if(Number.isFinite(delivery)&&delivery>0&&delivery<86400)add(data.records,'by:trolley',Math.min(delivery,data.records['by:trolley']??Infinity))
 const quiz=incoming.records['by:quiz']
 if(Number.isInteger(quiz)&&quiz>=0&&quiz<=8)add(data.records,'by:quiz',Math.max(quiz,data.records['by:quiz']??-1))
 const penalty=incoming.records['gtbl:penalty']
 if(Number.isInteger(penalty)&&penalty>=0&&penalty<=5)add(data.records,'gtbl:penalty',Math.max(penalty,data.records['gtbl:penalty']??-1))
  for(const size of [3,5])for(const home of ['K1','T2'])for(const away of ['K1','T2'])for(const seconds of [90,180,300]){
     const key=['gtbl','robots',size,home,away,seconds].join(':'),goals=incoming.records[key]
     if(Number.isSafeInteger(goals)&&goals>=0&&goals<=seconds)add(data.records,key,Math.max(goals,data.records[key]??-1))
  }
 for(let id=1;id<=12;id++){
    const key='ft:pin:'+id
    if(incoming.records[key]===1)add(data.records,key,1)
 }
 return changed
}
export class Notebook{
 constructor(){
   this.local=true
   const seed=defaults()
   let savedHonors
   try{
      const saved=JSON.parse(localStorage.getItem(STORAGE_KEY))
      if(saved&&saved.v===1){
        savedHonors=saved.honors
        for(const k of ['stamps','jobs','records','positions']){
          if(saved[k]&&typeof saved[k]==='object'&&!Array.isArray(saved[k]))seed[k]=saved[k]
        }
        if(Array.isArray(saved.visited))seed.visited=[...new Set(saved.visited.filter(k=>Number.isInteger(k)&&CAMPUSES[k]))]
        if(Number.isInteger(saved.campus)&&CAMPUSES[saved.campus])seed.campus=saved.campus
        const item=saved.wish
        if(item&&typeof item.text==='string'&&Number.isInteger(item.color)&&item.color>=0&&item.color<4){
           const text=Array.from(item.text.slice(0,24).replace(/[\u0000-\u001f\u007f]/g,'').trim()).slice(0,12).join('')
           if(text)seed.wish={text,color:item.color}
        }
        const s=saved.settings||{}
        if(Number.isInteger(s.trail))seed.settings.trail=clamp(s.trail,0,6)
        for(const [k,max] of [['light',4],['climate',4],['quality',2],['look',5],['pin',12],['lastPin',12]])if(Number.isInteger(s[k]))seed.settings[k]=clamp(s[k],0,max)
        if(s.autoQuality==null&&s.quality<2)seed.settings.autoQuality=false
        for(const k of ['sound','minimap','autoQuality','cycle'])if(typeof s[k]==='boolean')seed.settings[k]=s[k]
        if(!seed.settings.cycle&&Number.isInteger(s.fixedMinute))seed.settings.fixedMinute=clamp(s.fixedMinute,0,1439)
        if(Number.isFinite(s.sensitivity))seed.settings.sensitivity=clamp(s.sensitivity,.35,2.5)
        seed.settings.touchSkills=readKeys(s.touchSkills)
      }
   }catch{this.local=false}
   this.data=seed
   this.settings=seed.settings
   this.honors=new Honors(this,known,savedHonors)
 }
 visit(index){
   this.data.campus=index
   if(!this.data.visited.includes(index))this.data.visited.push(index)
   this.save()
 }
 stamp(id){if(this.data.stamps[id])return false;this.data.stamps[id]=Date.now();this.save();return true}
 count(id){return Object.keys(this.data.stamps).filter(k=>k.startsWith(id+'-')).length}
 passport(){
   const d=this.data
   return known().map(k=>({
     ...k,visited:d.visited.includes(k.index),
     photos:k.stamps.filter(id=>d.stamps[id]).length,
     done:k.jobs.filter(id=>d.jobs[id]).length,
     runs:k.races.filter(id=>[id,...k.competitions.times.filter(key=>key.startsWith(id+':'))].some(key=>d.records[key]>0)).length,
     score:d.records[k.hoops]??null
   }))
 }
 backup(){
    const {visited,stamps,jobs,records}=this.data
    const obj={type:kind,v:1,visited:[],stamps:{},jobs:{},records:{}}
    combine(obj,{visited,stamps,jobs,records})
    this.honors.refreshDay()
    obj.honors=this.honors.state()
    return JSON.stringify(obj,null,2)
 }
 download(){
    saveFile(new Blob([this.backup()],{type:'application/json'}),'联大漫游_进度_'+new Date().toISOString().slice(0,10)+'.json')
 }
 // Another local tab can complete a challenge while this one is paused.
 // Merge only portable records. Camera, room, preferences and appearance stay local.
 sync(text){
    if(!text||text.length>131072)return 0
    try{
       const incoming=JSON.parse(text)
       if(incoming?.v!==1)return 0
       const n=combine(this.data,incoming)+this.honors.merge(incoming.honors)
       if(n)this.honors.dirty=true
       return n
    }catch{return 0}
 }
 merge(text){
    if(typeof text!=='string'||text.length>131072)throw Error('size')
    const incoming=JSON.parse(text)
    if(incoming?.type!==kind||incoming.v!==1)throw Error('format')
    const count=combine(this.data,incoming)+this.honors.merge(incoming.honors)
    this.save()
    return count
 }
 save(){
   this.honors.reconcile()
   this.honors.dirty=false
   try{localStorage.setItem(STORAGE_KEY,JSON.stringify({...this.data,honors:this.honors.state(true)}));this.local=true}
   catch{this.local=false}
   return this.local
 }
}
export class Album{
 constructor(){
    this.rows=[]
    this.saved=true
    this.opening=new Promise(resolve=>{
       const fallback=()=>{this.saved=false;resolve(null)}
       try{
          const req=indexedDB.open('buu-photo-album',1)
          req.onupgradeneeded=()=>req.result.createObjectStore('images',{keyPath:'id'})
          req.onerror=fallback;req.onblocked=fallback
          req.onsuccess=()=>{
            const db=req.result
            this.db=db
            const all=db.transaction('images').objectStore('images').getAll()
            all.onsuccess=()=>{this.rows.push(...all.result);this.rows.sort((a,b)=>b.id-a.id);resolve(db)}
            all.onerror=fallback
          }
       }catch{fallback()}
    })
 }
 async add(blob,campus,name){
    const db=await this.opening
    const row={id:Date.now(),campus,name,blob}
    this.rows.unshift(row)
    if(db){
      this.saved=await new Promise(resolve=>{
        try{
          const t=db.transaction('images','readwrite')
          t.objectStore('images').put(row)
          t.oncomplete=()=>resolve(true)
          t.onerror=t.onabort=()=>resolve(false)
        }catch{resolve(false)}
      })
    }
    return row
 }
 download(item){
   const d=new Date(item.id),stamp=[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate()),pad(d.getHours()),pad(d.getMinutes()),pad(d.getSeconds())].join('')
   saveFile(item.blob,'联大漫游_'+CAMPUSES[item.campus].name+'_'+item.name+'_'+stamp+'.jpg')
 }
}

// Original non-musical effects synthesized locally, with a gentle wind bed.
export class CampusSound{
 constructor(enabled){
   this.enabled=enabled
   this.nextStep=0;this.nextBird=0;this.last=0
 }
 start(){
   if(!this.enabled||!window.AudioContext)return
   if(this.ctx){
     if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
     return
   }
   try{
     const c=this.ctx=new AudioContext()
     this.master=c.createGain()
     this.master.gain.value=.42
     this.master.connect(c.destination)
     this.buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
     const samples=this.buffer.getChannelData(0)
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
     const wind=c.createBufferSource();wind.buffer=this.buffer;wind.loop=true
     const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=510
     this.air=c.createGain();this.air.gain.value=.056
     wind.connect(f).connect(this.air).connect(this.master);wind.start()
     this.engine=c.createOscillator();this.engine.type='triangle'
     this.thrum=c.createGain();this.thrum.gain.value=0;this.engine.connect(this.thrum).connect(this.master);this.engine.start()
   }catch{this.enabled=false}
 }
 set(value){
   this.enabled=value
   if(value)this.start()
   this.volume(value)
 }
 volume(active){
   if(this.ctx&&this.master)this.master.gain.setTargetAtTime(active&&this.enabled?.42:0,this.ctx.currentTime,.03)
 }
 tone(f,to,l,gain,delay=0,type='sine'){
   if(!this.ctx||!this.enabled)return
   const c=this.ctx,t=c.currentTime+delay
   const o=c.createOscillator(),v=c.createGain()
   o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+l)
   v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+l)
   o.connect(v).connect(this.master);o.start(t);o.stop(t+l+.02)
 }
 noise(hz,duration,gain,delay=0){
   if(!this.ctx||!this.enabled)return
   const c=this.ctx,t=c.currentTime+delay,f=c.createBiquadFilter(),v=c.createGain()
   const s=c.createBufferSource();s.buffer=this.buffer
   f.frequency.value=hz;f.type='lowpass'
   v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration)
   s.connect(f).connect(v).connect(this.master);s.start(t,Math.random()*1.9);s.stop(t+duration+.02)
 }
 click(){this.tone(610,320,.053,.074)}
 success(){this.tone(900,1540,.21,.085)}
 shutter(){this.noise(5800,.076,.35);this.noise(2900,.123,.4,.095);this.tone(115,67,.09,.19)}
 step(){this.noise(540+Math.random()*440,.14,.26);this.tone(140,57,.11,.113)}
 update(move,night,indoor){
   if(!this.ctx||!this.enabled)return
   const time=this.ctx.currentTime
   this.thrum.gain.setTargetAtTime(move.ride?(move.ride.type==='car'?.119:move.ride.type==='bicycle'?0:.045):0,time,.078)
   this.engine.frequency.setTargetAtTime(move.ride?61+Math.abs(move.ride.speed)*6:40,time,.08)
   this.air.gain.setTargetAtTime(indoor?.012:.043+.0032*Math.abs(move.ride?.speed||0),time,.38)
   if(!move.ride&&move.speed>.65&&move.grounded&&time>=this.nextStep){
     this.step()
     this.nextStep=time+clamp(.88/move.speed,.22,.5)
   }
   if(time>this.nextBird&&!indoor&&night<.6){
     this.nextBird=time+3.6+Math.random()*8
     const f=Math.random()*850+1900
     this.tone(f,f*1.53,.16,.018)
     this.tone(f*1.25,f*.93,.124,.016,.21)
   }
 }
}
