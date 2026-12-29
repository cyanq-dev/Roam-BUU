import {surfacePoint} from './viewport.js'
import * as T from 'three'
import {canvasTexture,planeGeo} from './geometry.js'
import {PI,HALF,random,smooth} from './math.js'

// An original memory game inspired by the public TC competition photos,
// with clues designed for play. It isn't a reproduction of an exam.
const notes=[
   ['柚子','清新，带一点柑橘皮的微苦','#da9635'],
   ['榛果','烘烤后的坚果，尾韵柔和','#946046'],
   ['茉莉','轻盈的白花香，有一点茶感','#408373'],
   ['蓝莓','柔和的浆果酸甜，接近果酱','#635891'],
   ['可可','微苦，像黑巧克力','#693c2e'],
   ['蜜桃','淡淡的蜜香，像成熟的桃子','#b44758'],
   ['焦糖','像烤化的糖，收尾有甜感','#9f6125']
]
const recordKey='north:cupping'
const base=.841,step=.204,depth=.136
const xCup=i=>(i%4-1.5)*step
const zCup=i=>i<4?-.196:.076
const profiles=[[0,0],[.032,0],[.033,.005],[.038,.007],[.045,.012],[.051,.026],[.058,.059],[.062,.076],[.064,.081],[.063,.084],[.059,.084],[.058,.081],[.056,.067],[.051,.044],[.044,.024],[.037,.016],[.029,.012],[0,.012]]

export function tastingTable(g,x,z){
 const ceramic=g.own(new T.LatheGeometry(profiles.map(p=>new T.Vector2(...p)),42))
 const body=g.own(new T.MeshStandardMaterial({color:0xfff2db,roughness:.22,side:T.DoubleSide}))
 const coffee=g.own(new T.CylinderGeometry(.055,.049,.028,44))
 const liquid=g.own(new T.MeshPhysicalMaterial({color:0x402013,roughness:.237,clearcoat:.76}))
 const film=g.own(new T.TorusGeometry(.0528,.00154,6,48))
 const cream=g.own(new T.MeshStandardMaterial({color:0x9f663e}))
 const cups=[]
 // Each cup, liquid and rim stays attached to a common pivot. Numbered
 // cards lie on the table and remain readable while the cups move.
 for(let i=0;i<8;i++){
    const u=x+xCup(i),v=z+zCup(i)
    const root=new T.Group()
    root.position.set(u,base,v)
    g.group.add(root)
    const china=new T.Mesh(ceramic,body),drink=new T.Mesh(coffee,liquid),ring=new T.Mesh(film,cream)
    drink.position.y=.049;ring.position.y=.0633;ring.rotation.x=HALF
    for(const m of [china,drink,ring]){root.add(m);m.receiveShadow=true}
    china.castShadow=true
    g.mark(u,v,.183,.176,0,0x280f05,base+.0004)
    const map=g.own(canvasTexture(384,120,()=>{}))
    const mat=g.own(new T.MeshBasicMaterial({map,toneMapped:false}))
    const tag=g.simple(planeGeo,mat,u,base+.001,v+.118,0,false)
    tag.rotation.x=-HALF
    tag.scale.set(.184,.0575,1)
    cups.push({root,u,v,drink,ring,map,time:-8})
 }
 // Menu at the near edge is outside the tasting camera's field.
 g.box(x-.981,base+.153,z+.315,.421,.307,.035,0x184c3c)
 g.sign('风味配对',x-.981,base+.198,z+.337,.361,.091,{color:'#fff1c6'})
 g.sign('CUPPING',x-.981,base+.098,z+.337,.266,.062,{font:'latin',spacing:.096,color:'#ebb669'})
 g.box(x-.981,base+.022,z+.312,.438,.044,.162,0x402a1d)
 g.tile(x+.736,z,.328,.48,0xfff0d6,'solid',base+.0007,-.14)
 for(let i=0;i<9;i++)g.tile(x+.736,z-.136+i*.031,.236,.002,0xb9a88e,'solid',base+.0018,-.14)
 g.box(x+.829,base+.008,z-.064,.018,.016,.191,0x293c38,'trim',-.18)
 g.stations.push({kind:'cupPair',label:'试饮 · 风味配对',r:1.572,x,z:z+.662})
 g.samples={x,z,cups}
 cards(g.samples)
}
function cards(station,t){
 for(let [i,cup] of station.cups.entries()){
    const c=cup.map.image.getContext('2d'),a=t?.order[i]
    const hit=t?.hits.has(i),shown=hit||t?.turn.includes(i)
    const bg=hit?notes[a][2]:shown?'#325b55':'#faecd2'
    c.fillStyle=bg;c.fillRect(0,0,384,120)
    c.fillStyle=shown?'#fff7e9':'#352217'
    c.font='bold 77px Arial';c.textAlign='center';c.textBaseline='middle'
    c.fillText(String(i+1),shown?72:192,66)
    if(shown){
       c.font='600 62px "Microsoft YaHei"';c.fillText(notes[a][0],229,65)
    }else{
       c.fillStyle='#8e6c41';c.fillRect(45,60,71,4);c.fillRect(268,60,71,4)
    }
    cup.map.needsUpdate=true
 }
}
export function cupStart(g){
 const r=g.room
 if(!r?.g.samples||!g.life.allowed)return
 if(g.life.tray){g.note('先腾出手来','按 Y 享用手中的餐点，再来配对','person');return}
 g.life.cancel()
 g.noHud=false
 g.ui.notes.replaceChildren()
 g.ui.look.suspend()
 const rng=random(345+Math.floor(g.t*1000))
 function shuffle(v){
   for(let i=v.length-1;i>0;i--){
     const j=Math.floor(rng(0,i+1)),a=v[j]
     v[j]=v[i];v[i]=a
   }
   return v
 }
 const a=shuffle(notes.map((_,i)=>i)).slice(0,4)
 r.cupping={order:shuffle([...a,...a]),hits:new Set(),turn:[],tries:0,restore:r.cupping?.restore||{pitch:g.cam.pitch,yaw:g.cam.yaw}}
 cards(r.g.samples,r.cupping)
 for(const c of r.g.samples.cups)c.time=-8
 g.resetKeys()
}
export function cupKey(g,code){
 const r=g.room,t=r.cupping,station=r.g.samples
 if(code==='Escape'||code==='Backspace'||code==='KeyE'&&t.done){
   Object.assign(g.cam,t.restore)
   r.cupping=null
   for(const c of station.cups)c.time=-8
   cupTick(g)
   cards(station)
   g.resetKeys()
   return
 }
 if(code==='KeyR'&&t.done){cupStart(g);return}
 if(t.done||!/^Digit[1-8]$/.test(code))return
 const i=Number(code.at(-1))-1
 if(t.hits.has(i)||t.turn.length===1&&t.turn[0]===i)return
 if(t.turn.length===2)t.turn=[]
 t.turn.push(i)
 station.cups[i].time=g.t
 if(t.turn.length===2){
    const j=t.turn[0]
    t.tries++
    if(t.order[i]===t.order[j]){
       t.hits.add(i);t.hits.add(j)
       g.audio.success()
       if(t.hits.size===8){
          t.done=true
          const id=g.catalog.records
          id[recordKey]=Math.min(id[recordKey]||Infinity,t.tries)
          g.book.save()
       }
    }else g.audio.noise(318,.112,.034)
 }else g.audio.click()
 cards(station,t)
}
export function cupPick(g,event,canvas){
 const {x,z}=g.room.g.samples
 const rect=surfacePoint(event,canvas),u=2*rect.x/rect.width-1,v=1-2*rect.y/rect.height
 const p=new T.Vector3(u,v,.45).unproject(g.stage.camera),eye=g.stage.camera.position
 const point=p.sub(eye).multiplyScalar((base+.054-eye.y)/p.y).add(eye)
 // Allow a click on the card, bowl or drink. Work in metres on the
 // horizontal table, independent of canvas scale or display pixel ratio.
 for(let i=0;i<8;i++){
    const dz=point.z-z-zCup(i)
    if(Math.abs(point.x-x-xCup(i))<step*.493&&dz>-.099&&dz<depth+.055){
       cupKey(g,'Digit'+(i+1))
       return
    }
 }
}
export function cupTick(g){
 const t=g.room.cupping
 for(let [i,c] of g.room.g.samples.cups.entries()){
    const dt=g.t-c.time
    const a=smooth(0,.251,dt)*(1-smooth(.383,.803,dt))
    const b=t?.turn.includes(i)&&!t.hits.has(i)?.015:0
    c.root.position.set(c.u,base+.092*a+b,c.v+.024*a)
    c.root.rotation.x=.144*a
    const level=-.119*a+.031*Math.sin(dt*34)*a
    c.drink.rotation.x=level
    c.ring.rotation.x=HALF+level
 }
}
export function cupHUD(g,K,btn){
 const t=g.room.cupping
 const exit=btn('key:Escape','退出',K('Esc')+'退出')
 const [a,b]=t.turn
 const prefix='风味配对　'+t.hits.size/2+' / 4　·　'
 let title=prefix+'点击两杯，找出相同的风味',buttons=''
 if(t.done){
    title='配对完成　·　共试 '+t.tries+' 次　·　最佳 '+g.catalog.records[recordKey]+' 次'
    buttons=btn('key:KeyE','回到咖啡厅',K('E')+'回到咖啡厅','actNow')+btn('key:KeyR','再来一局',K('R')+'再来一局')
 }else{
    if(t.turn.length===1)title=prefix+notes[t.order[a]][0]+'，'+notes[t.order[a]][1]
    if(t.turn.length===2)title=prefix+(t.order[a]===t.order[b]?'配成一对'+notes[t.order[a]][0]+'！':'风味不同，再选两杯')+'　已试 '+t.tries+' 次'
    buttons=t.order.map((_,i)=>t.hits.has(i)?'':btn('key:Digit'+(i+1),'试饮第'+(i+1)+'杯',K(String(i+1)),t.turn.includes(i)?'actNow':'')).join('')+exit
 }
 return '<span class="callTitle">'+title+'</span><div class="callButtons cupButtons">'+buttons+'</div>'
}
