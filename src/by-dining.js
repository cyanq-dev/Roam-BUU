import * as T from 'three'
import {student,pose} from './people.js'
import {roomGuest} from './impact.js'
import {perform} from './poses.js'
import {keycap as K} from './icons.js'
import {PI,HALF} from './math.js'

// Facing east from the yellow door. The serving windows, seats and
// washbasins are in the order visible on the walk, at gameplay scale.
const white=0xeff0e9,amber=0xe9d9a1,alum=0x9b9893,steel=0xc3c3bf,ink=0x545657,black=0x36393a
const colors=[0xf1d1ac,0x95b744,0xea8d34,0xd8ca82,0xab6b37,0xad4630]
const stalls=[
 ['面食窗口',['自选手擀面','水饺','煎饼卷菜']],
 ['盖饭窗口',['番茄鸡蛋饭','香菇肉片饭','素什锦饭']],
 ['炒菜窗口',['小炒时蔬','木耳鸡蛋','土豆牛肉']],
 ['民族风味窗口',['牛肉面','素拌面','土豆盖饭']]
]
const sides=['黄瓜丝','香葱','胡萝卜丝']
const W=11.76,D=16.512,H=4.09
export function diningSeats(g,x,z){
 g.at(x,z,0,()=>{
    g.box(0,.803,0,1.438,.079,.757,amber)
    g.box(0,.742,0,1.424,.047,.738,alum)
    g.box(0,.282,0,.09,.485,.338,alum)
    g.box(0,.079,0,.158,.049,.851,alum)
    g.block(0,0,1.448,.772,.86,'desk')
    g.mark(0,0,2.551,2.539)
    for(const s of [-1,1]){
       g.box(s*.468,.415,0,.071,.729,.094,alum)
       g.box(s*.468,.23,0,.074,.097,1.389,alum)
       for(const j of [-1,1]){
          const x=s*.421,z=j*.654
          g.box(x,.282,z,.071,.348,.091,alum)
          g.box(x,.104,z,.13,.086,.14,ink)
          g.box(x,.478,z,.546,.064,.493,amber)
          g.box(x,.434,z,.435,.039,.397,alum)
          g.slopeBox(x,.721,z+j*.248,.552,.047,.078,.532*j,amber,'solid')
          g.box(x,.971,z+j*.286,.533,.068,.046,amber)
          g.block(x,z,.541,.517,.992,'chair')
          g.seats.push({...g.point(x,z),y:.514,angle:j>0?PI:0,kind:'餐椅'})
       }
    }
 })
}
function windowRow(g,x,j){
 g.at(x,-5.38,0,()=>{
   const span=2.494
   g.box(0,.521,0,span,.924,1.051,steel,'trim')
   g.box(0,.086,.548,span,.096,.082,alum)
   g.box(0,.986,.073,span,.064,1.14,steel,'trim')
   g.box(0,1.415,-.348,span,.064,.469,steel,'trim')
   g.box(0,1.727,-.59,span,.827,.014,0xd4e4e9,g.materials.caseGlass,0,false)
   for(let k=-2;k<=2;k++){
      const cx=k*.483
      g.box(cx,1.022,.157,.456,.029,.616,0x74716d,'trim')
      g.box(cx,1.043,.157,.389,.031,.573,colors[(k+j+2)%6])
      for(let a=0;a<14;a++){
         const zz=g.rand(-.098,.399)
         g.oval(cx+g.rand(-.16,.16),1.071,zz,.045,.027,.039,colors[(k+j+2+(a%6===0?1:0))%6])
      }
      g.box(cx,1.939,-.506,.229,.319,.02,j===3?0xd0ddbd:0xf2ac7c)
      for(let l=0;l<4;l++)g.box(cx,2.029-l*.057,-.488,.124,.015,.012,0x704536)
   }
   g.box(0,1.367,.511,span,.036,.051,alum)
   g.box(0,1.382,.15,span,.017,.749,0xccedf2,g.materials.caseGlass,0,false)
   g.box(0,1.184,.526,span,.349,.027,0xbaccce,g.materials.caseGlass,0,false)
   for(const side of [-1,1]){
      g.box(side*span*.497,1.189,.54,.023,.422,.037,alum)
      g.box(side*span*.497,2.479,-.388,.044,2.151,.069,alum)
   }
   g.box(.809,1.472,-.236,.074,.716,.071,alum)
   g.box(.81,1.739,-.196,.343,.188,.124,black)
   g.box(.81,1.739,-.129,.242,.089,.012,0x42819b,'bright')
   g.box(-.791,1.559,-.248,.469,.219,.428,steel,'trim')
   g.box(-.791,1.684,-.248,.48,.037,.437,black)
   g.box(0,2.588,-.448,span,.796,.109,j===3?0x3a8050:0xf1ce88)
   g.sign(stalls[j][0],0,2.571,-.358,2.017,.369,{color:j===3?'#f3fcf6':'#9d3524',spacing:.035})
   for(const x of [-.791,.587])g.sign(stalls[j][1][x<0?0:2],x,1.931,-.437,.517,.158,{color:'#462d2a',bg:'#eda882'})
   g.stations.push({...g.point(0,1.101),r:1.544,kind:'fifth',slot:j,label:stalls[j][0]+' · 选餐'})
 })
}
function plaza(g){
 const z=-5.737
 g.box(0,1.91,z-2.253,10.089,3.83,.103,0xded9cf)
 g.box(0,.781,z-2.014,10.06,1.38,.389,steel)
 for(let j=0;j<8;j++){
    const x=(j-3.5)*1.24
    g.box(x,1.157,z-1.782,1.194,.637,.139,alum)
    g.box(x,2.17,z-1.847,1.185,.854,.177,0xbfc3c2)
    g.box(x,2.083,z-1.741,.716,.051,.084,ink)
 }
 g.box(0,3.517,z+.61,10.088,.688,.058,0x9d2730)
 g.sign('厉行节约　反对浪费　光盘一族你我同行',0,3.51,z+.651,9.614,.426,{weight:700,spacing:.089})
 g.box(0,3.959,z+.853,9.96,.069,.318,alum)
 for(let i=0;i<6;i++)g.box((i-2.5)*1.657,3.896,z+.913,1.581,.067,.105,0xfff7de,'bright')
 for(let i=0;i<4;i++)windowRow(g,(i-1.5)*2.494,i)
 g.block(0,z-.91,W,3.831,4.1,'counter')
 g.box(5.481,1.002,-4.317,.786,1.921,1.054,white)
 for(let i=0;i<9;i++)g.box(5.467,1.819-i*.043,-3.773,.593,.019,.041,alum)
 g.block(5.436,-4.262,.888,1.177,1.96,'desk')
}
function basins(g){
 g.at(W/2-.642,-2.523,-HALF,()=>{
    g.box(0,.93,0,1.937,.114,.897,ink,'stone')
    for(let s of [-1,1]){
       const x=s*.492
       g.pole(x,.568,-.21,.073,.737,steel)
       g.oval(x,.988,.112,.287,.05,.242,white)
       g.oval(x,1.014,.112,.226,.032,.194,0xc2cbca)
       g.pole(x,1.128,-.138,.022,.268,steel,'trim')
       g.box(x,1.267,-.031,.043,.036,.236,steel,'trim')
       g.pole(x,1.234,.136,.018,.064,steel,'trim')
       const tap=g.simple(g.own(new T.CylinderGeometry(.009,.015,.187,7)),g.own(new T.MeshBasicMaterial({color:0x98edfa,transparent:true,opacity:.79})),x,1.114,.133,0,false)
       tap.visible=false
       g.stations.push({...g.point(x,.772),r:.981,kind:'rinse',tap,label:'洗手池 · 洗手'})
    }
    g.box(0,1.284,-.414,1.93,.619,.062,alum)
    g.block(0,0,1.934,.942,1.283,'desk')
    g.box(-1.315,.491,.101,.596,.889,.578,black)
    g.box(-1.315,.939,.101,.622,.121,.598,ink)
    g.block(-1.315,0,.632,.782,1.002,'desk')
    g.box(2.003,.82,0,1.971,.065,.811,amber)
    for(let j of [1.225,2.813])g.box(j,.45,0,.052,.693,.627,alum)
    g.block(2.022,0,2.012,.887,1.304,'desk')
    g.box(1.619,1.082,0,.772,.451,.459,white)
    g.box(1.553,1.09,.243,.513,.317,.021,0x565857)
    for(let j=-1;j<=1;j++)g.oval(1.913,1.097+.095*j,.238,.036,.037,.015,steel)
    g.pole(2.504,1.029,-.094,.173,.338,white)
    for(let j=-5;j<=5;j++){
       const angle=j*.63
       const x=2.504+.259*Math.cos(angle),z=-.094+.22*Math.sin(angle)
       g.beam(2.504,1.152,-.094,x,1.719+.129*Math.sin(j),z,.024,0x417237)
       g.beam(x,1.719+.129*Math.sin(j),z,x+.17*Math.cos(angle),1.433,z+.174*Math.sin(angle),.032,0x648f43)
    }
 })
}

export function fifthDining(g){
 g.materials.caseGlass=g.own(new T.MeshPhongMaterial({transparent:true,opacity:.235,shininess:90,depthWrite:false}))
 g.plan.bounds={x:0,z:0,w:W-.146,d:D-.183}
 g.tile(0,0,W,D,0xc9bdae,'pave',.046)
 g.box(0,H+.061,0,W,.122,D,0xf8f6f0)
 for(let side of [-1,1]){
    g.box(0,H/2,side*D/2,W,H,.135,white,'wall')
    g.box(side*W/2,H/2,0,.121,H,D,white,'wall')
    g.box(side*(W/2-.064),.13,0,.032,.129,D,ink)
    for(let j=-2;j<3;j++){
       const z=j*3.475+.405
       g.at(side*W*.5,z,-side*HALF,()=>{
          g.box(0,H*.5,.128,.449,H,.377,0xe8e7df)
          if(j===2||j===1&&side===1)return
          g.box(1.765,2.191,.142,1.869,2.353,.064,steel)
          g.box(1.765,2.191,.191,1.738,2.276,.043,0xd5e5e3,'bright')
          g.box(1.765,2.191,.241,.064,2.29,.086,white)
          g.box(1.765,2.81,.241,1.769,.047,.092,white)
          g.box(1.765,1.041,.193,1.917,.084,.412,0xe9e8e4)
       })
    }
 }
 for(let i=-8;i<=8;i++){
    const x=.698*i
    g.box(x,H-.009,0,.018,.012,D,0xcac6c1)
    g.tile(x,0,.008,D,0x847f77,'solid',.049)
 }
 for(let i=-11;i<=11;i++){
    g.box(0,H-.009,i*.696,W,.012,.018,0xcac6c1)
    g.tile(0,i*.696,W,.008,0x847f77,'solid',.049)
 }
 for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++){
    const x=3.494*j+.349,z=i*3.476+.349
    g.box(x,H-.043,z,.655,.056,.659,steel)
    for(let m=-1;m<=1;m++)g.box(x+m*.201,H-.082,z,.151,.026,.582,0xfff9df,'bright')
 }
 g.at(W*.5,5.609,-HALF,()=>{
    g.box(0,1.612,.154,3,3.191,.147,alum)
    for(let i=0;i<4;i++){
       const x=(i-1.5)*.701
       g.box(x,1.541,.229,.655,2.794,.048,0xc8d2c9,'bright')
       g.box(x,2.284,.272,.682,.072,.04,steel)
       g.box(x,1.101,.286,.048,.638,.085,steel)
    }
    g.sign('安全出口',0,3.324,.227,.928,.229,{bg:'#246858'})
 })
 plaza(g)
 basins(g)
 for(const x of [-4.054,-1.48,1.198]){
    for(let j=0;j<4;j++)diningSeats(g,x,-1.868+j*2.646)
 }
 const lunch=diningStudents(g)
 return {lunch,spawn:{x:4.151,z:5.319,yaw:-.238},title:'饮食中心第五食堂',hint:'室内示意 · 洗手、选餐、就座',task:'去窗口自选配菜',welcome:'沿右侧过道往前走，水池旁按 E 洗手，到窗口按 E 选餐。'}
}

export function diningStudents(g,occupied=[6,14,20,21,27,38,43],at=[[ -3.741,-6.334],[-1.247,-6.334],[1.247,-6.334],[3.741,-6.334]],cafe=false){
 const guests=[],servers=[]
 function make(conf,x,z,a,s){
    const person=student(conf)
    person.root.traverse(o=>{if(o.geometry)g.own(o.geometry)})
    g.group.add(person.root)
    person.root.scale.setScalar(s)
    person.root.rotation.y=a
    person.root.position.set(x,cafe?.036:.058,z)
    roomGuest(g,person,!!conf.seated)
    return person
 }
 for(const id of occupied){
    const q=g.seats[id]
    q.taken=true
    guests.push(make({seed:743+id*13,seated:true},q.x,q.z,q.angle-PI,.938))
 }
 for(const [i,[x,z]] of at.entries())servers.push(make({seed:132+i*87,staff:true},x,z,cafe?0:PI,.959+i*.016))
 const seated={elapsed:2}
 const tick=t=>{
    for(const [i,a] of guests.entries()){
       const s=t+i*3.47
       pose(a,0,0,s)
       perform(a,cafe&&i%2===0?'drink':'meal',s%5.251+.416,Infinity,seated)
       a.head.rotation.y=.182*Math.sin(s*.776)
    }
    for(const [i,a] of servers.entries()){
       const s=t*1.172+i*4.724
       pose(a,0,0,s)
       a.limbs[1].arm.rotation.x=.858+.268*Math.sin(2*s)
       a.limbs[1].fore.rotation.x=.559+.168*Math.cos(2*s)
       a.chest.rotation.y=.482*Math.sin(s)
       a.chest.rotation.x=-.13+.114*Math.cos(2*s)
       a.head.rotation.x=-.22+.113*Math.cos(2*s)
    }
 }
 tick(0)
 return tick
}
function render(ui){
 const {stall,food,extras}=ui.picking
 const {service}=ui.picking
 const [name,menu]=service.stalls[stall]
 const button=(s,i,picked)=>`<button class="${picked?'selected':''}" data-do="dish:${i}" aria-pressed="${picked}">${i+1}　${s}</button>`
 const section=(key,values,choice,base)=>`<h3>${key}</h3><div class="teaOptions">${values.map((v,i)=>button(v,i+base,choice(i))).join('')}</div>`
 const chips=extras.map((yes,i)=>yes?`<g fill="${['#92a838','#2b7436','#ed7637'][i]}">${Array.from({length:8},(_,k)=>`<rect x="${18+19*i+5*(k%2)}" y="${20+2.75*k}" width="9" height="2.8" rx="1" transform="rotate(${i===1?30:-28} ${18+19*i} 30)"/>`).join('')}</g>`:'').join('')
 ui.panel.innerHTML=`<section class="marketMenu foodMenu">
  <header><span>${service.name}　/　${name}</span><button data-do="close">关闭 ${K('Esc')}</button></header>
  <div class="teaIntro"><div><h2>${menu[food]}</h2><p>按 1–3 选一份餐，4–6 添加或去掉配菜。</p></div>
  <svg width="100" height="98" viewBox="0 0 88 80" aria-hidden="true"><ellipse cx="44" cy="58" rx="24" ry="8" fill="#dce0d4"/><path d="M7 30Q12 62 43 62Q74 62 81 30Z" fill="#2c6471"/><ellipse cx="44" cy="30" rx="39" ry="17" fill="#5496a5"/><ellipse cx="44" cy="30" rx="35" ry="14" fill="${['#e7bd7b','#f8f4dd','#e3a253'][food]}"/>${chips}<path d="M12 42Q44 60 76 42" stroke="#d9eaea" stroke-width="2" fill="none"/></svg></div>
  ${section('选餐',menu,i=>i===food,0)}
  ${section('自选配菜 · 可多选',service.sides,i=>extras[i],3)}
  <button class="orderTea" data-do="dish:6">取餐　${K('Enter')}</button>
  <p>游戏菜单 · 走到餐椅旁按 E 入座用餐</p>
 </section>`
}
export function openMeal(ui,j){
 ui.picking={service:j.service||{name:'第五食堂',stalls,sides},stall:j.slot,food:0,extras:[false,false,false]}
 ui.pause('lesson')
 render(ui)
}
export function dish(ui,i){
 const g=ui.G,o=ui.picking
 if(!o||!g.room||g.room.door.kind!=='canteen')return
 if(i===6){
    const name=o.service.stalls[o.stall][1][o.food],extra=o.service.sides.filter((_,i)=>o.extras[i]).join('、')
    g.life.tray={name,extra,kind:'meal',carry:true}
    g.room.onServe?.(o.stall,o.food,o.extras)
    ui.picking=null
    ui.close()
    g.note(name+(extra?' 配'+extra:''),'靠近空位按 E 坐下享用，或按 Y 直接品尝','check')
    g.audio.success()
    return
 }
 if(i<3)o.food=i
 else o.extras[i-3]=!o.extras[i-3]
 render(ui)
 ui.panel.querySelector('[data-do="dish:'+i+'"]')?.focus({preventScroll:true})
}
export function chooseMeal(ui,code){
 if(code==='Escape')ui.close()
 else if(/^Digit[1-6]$/.test(code))dish(ui,Number(code.slice(-1))-1)
 else if(code==='KeyE'||code==='Enter')dish(ui,6)
}

