import * as T from 'three'
import {PI,HALF,clamp} from './math.js'
import {boxGeo,ballGeo,canvasTexture,planeGeo} from './geometry.js'
import {shooterAt,targetAt,sampleKick,resultOf} from './kick-model.js'

// This removable activity table is a game prop. Photographs of the
// Robotic College's humanoid soccer demonstrations informed the silhouettes.
const fieldY=.846,center=-3.683
const trim=0x1f393f,ivory=0xf3eee1,black=0x212834,orange=0xff8b29
const node=(parent,x,y,z)=>{
 const m=new T.Group()
 parent.add(m);m.position.set(x,y,z)
 return m
}
function models(g,origin){
 const materials=new Map()
 function part(group,x,y,z,w,h,d,color,round=false){
    if(!materials.has(color))materials.set(color,g.own(new T.MeshStandardMaterial({color,roughness:.49,metalness:.127})))
    const obj=new T.Mesh(round?ballGeo:boxGeo,materials.get(color))
    group.add(obj);obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    obj.castShadow=obj.receiveShadow=true
    return obj
 }
 function player(attack){
    const root=node(origin,0,0,0),vest=attack?orange:0xa5dedb
    const torso=node(root,0,.252,0)
    part(torso,0,.081,0,.152,.162,.095,vest)
    part(torso,0,.025,.003,.161,.021,.103,ivory)
    part(torso,0,.112,.05,.048,.044,.009,black)
    part(torso,0,.163,0,.06,.068,.066,black)
    part(torso,0,.223,0,.061,.067,.058,black,true)
    part(torso,0,.225,-.043,.057,.034,.023,0x101926,true)
    for(const i of [-1,1])part(torso,i*.021,.227,-.067,.018,.006,.004,0x67dce8)
    const arms=[],legs=[]
    for(const s of [-1,1]){
       const arm=node(torso,s*.094,.135,0)
       part(arm,0,0,0,.031,.032,.033,black,true)
       part(arm,0,-.047,0,.044,.082,.049,black)
       part(arm,0,-.081,0,.025,.026,.023,0x686977,true)
       const fore=node(arm,0,-.085,0)
       part(fore,0,-.043,0,.039,.088,.044,black)
       part(fore,0,-.092,0,.022,.027,.026,ivory,true)
       fore.rotation.x=attack?.594:1.287
       arms.push(arm)
       const leg=node(root,s*.047,.253,0)
       part(leg,0,-.051,0,.061,.106,.082,black)
       part(leg,0,-.101,0,.037,.039,.037,0x555c61,true)
       const shin=node(leg,0,-.107,0)
       part(shin,0,-.047,0,.052,.111,.063,black)
       part(shin,0,-.071,0,.056,.018,.067,vest)
       part(shin,0,-.124,-.027,.072,.042,.124,0x212c32)
       legs.push({leg,shin})
    }
    return {root,torso,legs,arms}
 }
 const shooter=player(true),goalie=player(false)
 const ball=node(origin,0,0,0)
 part(ball,0,0,0,.056,.056,.056,0xfff4db,true)
 for(let j=0;j<11;j++){
    const b=node(ball,0,0,0)
    b.rotation.set(Math.asin((j-5)/5),j*2.39996,0,'YXZ')
    part(b,0,0,.0513,.017,.016,.006,j%3?0x224c79:orange,true)
 }
 const guide=node(origin,0,.016,0)
 for(let j=0;j<11;j++)part(guide,0,0,-.212-j*.141,.016,.007,.069,0xffdf78)
 const cross=node(origin,0,.06,-1.2)
 part(cross,0,0,0,.191,.018,.019,0xffdb56)
 part(cross,0,0,0,.017,.13,.019,0xffdb56)
 const blob=g.own(new T.CircleGeometry(1,18))
 const shade=g.own(new T.MeshBasicMaterial({color:0x16231d,transparent:true,opacity:.293,depthWrite:false}))
 const shadows=[shooter,goalie,ball].map(()=>{
    const m=new T.Mesh(blob,shade)
    origin.add(m);m.rotation.x=-HALF
    return m
 })
 return {shooter,goalie,ball,guide,cross,shadows}
}
function move(r,s,t){
 const {shooter:a,goalie:b,ball,guide,cross,shadows}=r
 const {x,y,z,age,keeper,angle,cock,follow}=sampleKick(s,t)
 const x0=shooterAt(s.i),sn=Math.sin(angle),cs=Math.cos(angle)
 // The shooting foot is on the player's right. Its toe reaches the
 // ball after the wind-up. The support foot stays planted.
 a.root.position.set(x0-.047*cs-.231*sn,0,.843-.047*sn+.231*cs)
 a.root.rotation.y=-angle
 a.torso.rotation.x=-.13*follow+.175*cock
 a.torso.rotation.z=.128*(cock+follow)
 a.legs[1].leg.rotation.x=-.472*cock+1.263*follow
 a.legs[1].shin.rotation.x=-.757*cock-.22*follow
 b.root.position.set(keeper,.002+.016*Math.abs(Math.sin(4.56*t)),-1.023)
 b.root.rotation.y=PI
 b.torso.rotation.z=.117*Math.cos(3.27*t)
 for(const i of [0,1]){
    const sign=i?1:-1
    a.arms[i].rotation.set(sign*(.61*cock-.735*follow),0,sign*(.39+.455*follow))
    b.arms[i].rotation.set(.044,0,sign*(1.214+.237*Math.sin(5*t)))
    b.legs[i].leg.rotation.z=sign*.296
 }
 ball.position.set(x,y,z);ball.rotation.x=-(.843-z)*8.8
 guide.position.set(x0,.013,.843);guide.rotation.y=-angle
 guide.visible=cross.visible=s.active&&!s.shot&&!s.done
 cross.position.x=targetAt(s.k)
 for(let i=0;i<3;i++){
    const pos=[a.root.position,b.root.position,ball.position][i]
    shadows[i].position.set(pos.x,.008,pos.z)
    shadows[i].scale.setScalar(i===2?.072:.151)
 }
}
function score(screen,s){
 const c=screen.image.getContext('2d')
 c.fillStyle='#112c3d';c.fillRect(0,0,1100,580)
 c.textAlign='center';c.fillStyle='#85cfc4';c.font='600 36px "Microsoft YaHei"'
 c.fillText('机 器 人 足 球　/　五 球 挑 战',550,106)
 c.fillStyle='#fff6df';c.font='bold 132px "Microsoft YaHei"'
 c.fillText(s.active||s.done?s.scored+'  /  5':'点球演示',550,308)
 for(let i=0;i<5;i++){
    c.beginPath();c.arc(362+94*i,401,22,0,PI*2)
    c.fillStyle=s.history[i]===true?'#89e5bb':s.history[i]===false?'#fa846a':'#506777'
    c.fill()
 }
 c.fillStyle='#ffcc82';c.font='bold 36px "Microsoft YaHei"'
 c.fillText(s.done?'挑战结束':s.status||'走近球桌，按 E 开始',550,515)
 screen.needsUpdate=true
}
const fresh=()=>({active:false,k:0,i:0,shot:null,history:[],scored:0,done:false,status:''})
export function installMatch(g){
 const z=center,white=0xf4ecd7
 g.box(0,.776,z,2.276,.115,3.165,trim)
 for(const s of [-1,1]){
    for(const m of [-1,1])g.box(.942*s,.388,z+m*1.283,.097,.727,.095,trim)
    g.box(1.114*s,.913,z,.045,.202,3.164,trim)
    g.box(0,.913,z+s*1.558,2.21,.202,.041,trim)
    g.box(1.072*s,fieldY+.001,z,.021,.003,2.894,white)
    g.box(0,fieldY+.001,z+s*1.233,2.133,.003,.018,white)
    g.box(0,fieldY+.001,z+s*.739,1.538,.003,.018,white)
    for(const a of [-1,1])g.box(.766*a,fieldY+.001,z+s*.991,.018,.003,.49,white)
 }
 for(let i=0;i<12;i++)g.box(0,.838,z+(i-5.5)*.255,2.179,.015,.255,i%2?0x37875c:0x419260)
 g.box(0,fieldY+.001,z,2.161,.003,.018,white)
 const ring=g.own(new T.TorusGeometry(.313,.008,5,52).rotateX(HALF))
 g.shape(ring,0,fieldY+.004,z,1,1,1,white)
 for(let i=0;i<=20;i++){
    const x=(i-10)*.07
    g.beam(x,fieldY,z-1.466,x,fieldY+.539,z-1.226,.0028,ivory)
    if(i%20===0){
       g.beam(x,fieldY,z-1.219,x,fieldY+.54,z-1.219,.018,white)
       g.beam(x,fieldY,z-1.471,x,fieldY+.54,z-1.219,.012,white)
    }
 }
 for(let j=0;j<=10;j++)g.beam(-.701,fieldY+.054*j,z-1.466+.024*j,.701,fieldY+.054*j,z-1.466+.024*j,j===10?.017:.0028,white)
 g.block(0,z,2.277,3.16,1.426,'table')
 g.stations.push({x:0,z:z+2.037,r:1.933,kind:'robotKick',label:'机器人点球 · 五次射门'})
 const screen=g.own(canvasTexture(1100,580,()=>{}))
 const mat=g.own(new T.MeshBasicMaterial({map:screen,toneMapped:false}))
 g.simple(planeGeo,mat,0,1.871,-7.124).scale.set(4.79,2.542,1)
 const rig=models(g,node(g.group,0,fieldY,z))
 const idle=fresh()
 score(screen,idle)
 g.match={screen,rig,idle}
 g.tickers.push((dt,t)=>move(rig,g.match.game||idle,t))
}
export function startMatch(g){
 const r=g.room
 if(!r?.g.match||!g.life.allowed)return
 g.life.cancel()
 g.noHud=false
 g.ui.notes.replaceChildren()
 const s=r.match={...fresh(),active:true,restore:{yaw:g.cam.yaw,pitch:g.cam.pitch}}
 r.g.match.game=s
 s.status='等待射门'
 score(r.g.match.screen,s)
 g.resetKeys()
}
export function matchKey(g,code){
 const r=g.room,s=r.match
 if(code==='Escape'||code==='Backspace'||s.done&&(code==='KeyE'||code==='Enter')){
    Object.assign(g.cam,s.restore)
    g.resetKeys()
    r.g.match.game=r.match=null
    score(r.g.match.screen,r.g.match.idle)
    return
 }
 if(s.shot)return
 if(s.done){
    if(code==='KeyR'){
       Object.assign(g.cam,s.restore)
       startMatch(g)
    }
    return
 }
 if(['KeyA','ArrowLeft','KeyD','ArrowRight'].includes(code)){
    const step=code==='KeyA'||code==='ArrowLeft'?-1:1
    s.k=clamp(s.k+step,-4,4)
 }else if(code==='Space'||code==='Enter'||code==='KeyE'){
    s.shot={start:g.t,...resultOf(s.k,s.i,g.t)}
    s.status='摆腿'
 }
}
export function matchTick(g){
 const r=g.room,s=r.match
 if(!s.shot)return
 const sample=sampleKick(s,g.t)
 if(sample.age>.35&&!s.shot.kicked){
    s.status='射门';s.shot.kicked=true
    g.audio.noise(283,.146,.122)
 }
 if(sample.resolved&&!s.shot.resolved){
    s.shot.resolved=true
    s.history.push(!s.shot.saved)
    if(!s.shot.saved){s.scored++;s.status='球进了';g.audio.success()}
    else{s.status='被扑出';g.audio.noise(176,.228,.094)}
    score(r.g.match.screen,s)
 }
 if(!sample.ready)return
 if(s.i===4){
    s.done=true;s.active=false;s.shot=null
    const key='gtbl:penalty'
    const best=g.catalog.records[key]??-1
    s.newBest=s.scored>best
    if(s.newBest){g.catalog.records[key]=s.scored;g.book.save()}
 }else{
    s.i++;s.shot=null;s.status='等待射门';s.k=0
 }
 score(r.g.match.screen,s)
}
export function matchHUD(g,K,btn){
 const s=g.room.match
 if(s.done)return '<span class="callTitle">射进 '+s.scored+' 球　·　'+(s.newBest?'个人新纪录':'最好 '+g.catalog.records['gtbl:penalty']+' 球')+'</span><div class="callButtons">'+btn('key:KeyR','再来一局',K('R')+'再来一局','actNow')+btn('key:KeyE','结束',K('E')+'回到报告厅')+'</div>'
 return '<span class="callTitle">第 '+(s.i+1)+' / 5 球　 已进 '+s.scored+'　·　'+(s.shot?s.status:'观察门将，选择落点')+'</span><div class="callButtons">'+
    btn('key:KeyA','左移',K('A')+'向左')+btn('key:KeyD','右移',K('D')+'向右')+btn('key:Space','射门',K('空格')+'射门','actNow')+btn('key:Escape','退出',K('Esc')+'退出')+'</div>'
}

