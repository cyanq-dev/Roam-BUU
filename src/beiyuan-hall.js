import * as T from 'three'
import {canvasTexture,planeGeo} from './geometry.js'
import {PI,HALF,clamp,random} from './math.js'

// Relative to the back of the stage, not to an unverified exterior shell.
// Camera correspondences and fitted section: tools/beiyuan-hall.py.
const X=7.134,H=4.341,L=15.622,flat=3.862,angleDepth=2.605
const stone=0xb8a994,edge=0x977e68,metal=0x787777,black=0x202225,chair=0x274b7e,wood=0xc99654
const plinth=.201,wall=0xeae4dd
function wing(g,s,callback){
 const a=X-flat
 const len=Math.hypot(a,angleDepth)
 g.at(s*(X+flat)/2,angleDepth/2,-s*Math.atan2(angleDepth,a),()=>callback(len))
}
function shell(g){
 g.plan.bounds={x:0,z:L/2,w:X*2-.171,d:L-.18}
 g.tile(0,L*.5,2*X,L,stone,'pave',.038)
 g.box(0,H+plinth,L*.5,2*X,.12,L,0xf5efdf)
 g.box(0,2.256,0,2*X,4.52,.173,wall,'wall')
 g.box(0,2.253,L,X*2,4.52,.144,wall,'wall')
 for(let s of [-1,1]){
    g.box(X*s,2.244,L/2,.13,4.53,L,wall,'wall')
    wing(g,s,len=>{
       g.box(0,2.277,0,len+.093,4.552,.201,wall,'wall')
       g.block(0,0,len,.214,4.51,'wall')
       for(let i=1;i<=5;i++)g.box(0,.84*i,.118,len,.007,.023,0xb5a99f)
       if(s<0){
          g.box(.941,1.317,.149,.95,2.221,.081,0x9a9088)
          g.box(.943,1.326,.209,.872,2.164,.037,0xf1f1ed)
          g.box(.596,1.381,.258,.027,.246,.064,edge)
       }else{
          for(let i=-1;i<2;i+=2){
             g.box(i*.967,.748,.124,1.262,.758,.058,0xf0efea)
             for(let k=-4;k<=4;k++)g.box(i*.967,.749+k*.068,.169,1.187,.023,.048,0x989993)
          }
       }
       g.box(1.671*-s,3.938,.161,.581,.958,.414,black)
    })
    g.at(s*X,12.804,-s*HALF,()=>{
       for(let i of [-1,1]){
          g.box(i*1.245,2.956,.109,2.009,2.981,.055,0xc7dfdf,'bright')
          g.box(i*1.245,2.925,.161,2.056,.071,.086,white)
          g.box(i*1.245,2.266,.169,.066,1.523,.083,white)
       }
       for(let i=0;i<12;i++){
          const x=(i-5.5)*.071-1.695*s
          g.box(x,2.992,.211+.078*Math.cos(i*PI),.129,2.883,.119,i%2?0x977e68:0xb69a7e)
       }
       g.box(0,2.564,.196,.787,2.8,.37,0xf1f0eb)
       for(let i=0;i<11;i++)g.box(0,3.329+i*.041,.394,.659,.018,.027,slate)
    })
    g.box(s*5.486,2.718,L-.091,2.926,3.714,.167,white)
    g.box(s*5.484,2.674,L-.178,2.338,2.764,.156,0x9dafb2,'bright')
    for(let j=0;j<17;j++)g.box(s*5.486+(j-8)*.147,2.733,L-.296+.073*(j%2),.178,3.611,.159,j%2?0x997e62:0xc4aa8b)
    for(let z of [4.87,9.772,14.117])g.box(s*(X-.276),4.096,z,.404,.592,.591,0x252429,'solid',.278*s)
 }
 g.box(0,3.092,L-.157,1.453,1.228,.167,white)
 g.box(0,3.087,L-.278,1.316,1.092,.111,0x526572,'glass')
 for(const s of [-1,1]){
    g.box(s*3.177,2.314,L-.145,1.379,2.268,.129,0x957963)
    g.box(s*3.177,2.321,L-.224,1.291,2.167,.064,0xc3b198)
    g.sign('出口',s*3.177,3.693,L-.221,.631,.228,{bg:'#326848'},PI)
 }
 for(let i=0;i<10;i++)for(let j=0;j<5;j++){
    const x=(j-2)*2.762,z=.784+i*1.574
    if((i+1)%2===0)continue
    g.box(x,H+.109,z,.911,.069,.674,metal)
    g.box(x,H+.067,z,.875,.018,.627,0xfffae5,'bright')
    for(let k=-2;k<=2;k++)g.box(x+.162*k,H+.054,z,.019,.017,.624,0xb4af95)
 }
}
const white=0xeae8df,slate=0x545455
function audience(g){
 const n=9,step=.117,first=4.733,span=1.09
 const woodPale=0xd7a964
 for(let i=0;i<n;i++){
    const z=first+i*span,h=step*(i+1),d=i===n-1?L-z:span
    g.box(0,h/2+.03,z+d/2,X*2-.14,h,d,stone,'stone')
    g.tile(0,z+d/2,X*2-.15,d-.002,0xc9b29e,'pave',h+.037)
    g.plan.terraces.push({x:0,z,h,d,half:X,kind:'podium',angle:0})
    g.box(0,h+.037,z+.037,X*2-.182,.021,.074,edge)
    for(const s of [-1,1]){
       const tx=3.421*s,w=5.647
       g.box(tx,h+.821,z+.246,w,.057,.437,woodPale)
       g.box(tx,h+.493,z+.047,w,.633,.086,wood)
       g.block(tx,z+.228,w,.459,h+.843,'desk')
       for(let k=0;k<=8;k++){
          const x=s*(.606+k*.701)
          g.box(x,h+.489,z+.04,.024,.627,.112,edge)
          if(k%2===0)g.box(x,h+.446,z+.311,.094,.837,.249,metal)
          if(k===8)break
          const cx=x+.348*s,v=z+.731
          g.box(cx,h+.267,v,.137,.414,.206,slate)
          g.box(cx,h+.498,v,.555,.113,.453,chair)
          g.box(cx,h+.807,v+.179,.55,.618,.117,chair)
          for(let f of [-1,1])g.pole(cx+f*.289,h+.667,v+.178,.029,.894,metal,'trim')
          g.block(cx,v,.593,.443,h+1.144,'chair')
          g.seats.push({x:cx,y:h+.54,z:v,angle:PI,kind:'北苑报告厅 · 第 '+(i+1)+' 排'})
       }
    }
 }
}
function beamRig(g){
 for(let s of [-1,1]){
    for(let i=0;i<2;i++){
       const x=s*(i?2.329:2.441),z=i?6.729:3.392,y=i?4.009:3.728
       const col=i?0xefece2:0x25272a
       g.pole(x,(y+4.489)/2,z,.032,4.492-y,black)
       g.box(x,y,z,.536,.192,.382,col)
       g.oval(x+.131*s,y,z-.198,.054,.055,.033,0xcbe0fa,'light')
    }
    for(let i=0;i<6;i++){
       const x=s*(.325+i*.677)
       g.beam(x,4.142,6.642,x,4.031,6.898,.123,steel,'trim')
       g.oval(x,4.139,6.634,.083,.081,.029,black)
       g.box(x,4.333,6.779,.038,.311,.041,slate)
    }
 }
}
const steel=0x9b9a96

function screen(g,map,x,y,z,w,h){
 g.box(x,y,z-.057,w+.086,h+.077,.098,black)
 const mat=g.own(new T.MeshBasicMaterial({map,toneMapped:false}))
 g.simple(planeGeo,mat,x,y,z,.0,false).scale.set(w,h,1)
}
function stage(g){
 g.box(0,plinth*.5+.025,1.716,14.124,plinth,3.432,0x932933,'wall')
 g.tile(0,1.716,14.07,3.423,0x9e2d35,'solid',plinth+.041)
 g.plan.terraces.push({x:0,z:0,half:7.081,d:3.436,kind:'podium',h:plinth,angle:0})
 g.box(-4.054,.789,2.796,.499,1.066,.421,0xc4c6c1)
 g.box(-4.054,1.35,2.796,.844,.095,.616,edge)
 g.sign('北京联合大学',-4.054,.904,3.021,.429,.084,{color:'#143861',font:'kai'})
 g.beam(-4.155,1.388,2.976,-4.145,1.677,2.78,.017,black)
 g.oval(-4.155,1.672,2.771,.043,.05,.069,black)
 g.block(-4.054,2.796,.841,.633,1.617,'desk')
 const main=g.own(canvasTexture(1536,454,()=>{}))
 const sides=[]
 screen(g,main,0,2.542,.155,7.127,2.132)
 for(const s of [-1,1])wing(g,s,()=>{
    const map=g.own(canvasTexture(700,550,()=>{}))
    sides.push(map)
    screen(g,map,0,3.331,.221,2.791,2.225)
 })
 const photos=window.PLACES.map(src=>{const img=new Image();img.src=src;return img})
 g.screenQuiz={main,sides,photos}
}
function titleTex(map,tag,heading,small,c='#123d45'){
 const el=map.image,ctx=el.getContext('2d'),w=el.width,h=el.height
 ctx.fillStyle=c;ctx.fillRect(0,0,w,h)
 ctx.fillStyle='rgba(253,239,202,.05)'
 for(let j=0;j<12;j++){
    ctx.beginPath()
    ctx.arc(w*.865,h*.901,(j+1)*h*.071,0,2*PI)
    ctx.fill()
 }
 ctx.textAlign='center';ctx.textBaseline='middle'
 for(const [text,size,y,color] of [[tag,.078,.221,'#f6c469'],[heading,Math.min(.199,.92*w/h/(heading.length||1)),.498,'#fffcf1'],[small,.071,.789,'#efdfbd']]){
    ctx.fillStyle=color;ctx.font='600 '+h*size+'px "Microsoft YaHei"'
    ctx.fillText(text,w*.5,h*y,w*.861)
 }
 map.needsUpdate=true
}
function reset(g){
 const {main,sides}=g.screenQuiz
 titleTex(main,'联 大 漫 游   /   校 园 影 像','认得这是哪一校区吗？','在中间过道按 E 参加看图挑战')
 titleTex(sides[0],'北 苑','报告厅','北京联合大学')
 titleTex(sides[1],'游 戏','八校区','影像挑战')
}
export function byHall(g,names){
 g.plan.terraces=[]
 shell(g)
 audience(g)
 beamRig(g)
 stage(g)
 reset(g)
 g.screenQuiz.names=names
 for(const z of [3.869,6.04,8.21,10.381,12.552,14.013])
    g.stations.push({x:0,z,r:1.188,kind:'campusQuiz',label:'看图猜校区 · 八题挑战'})
 return {title:'北苑报告厅',task:'看图猜校区',hint:'室内示意 · 中间过道按 E 开始',welcome:'沿中间过道往前走，按 E 开始看图挑战。',spawn:{x:0,z:14.983,yaw:0}}
}

const key='by:quiz'
function project(g){
 const r=g.room,{main,sides,names,photos}=r.g.screenQuiz,t=r.visualQuiz,k=t.order[t.round]
 const img=photos[k]
 if(t.done){
    titleTex(main,'联大漫游   /   校园影像','答对 '+t.score+' 题','最好成绩　'+g.catalog.records[key]+' / 8')
    titleTex(sides[0],'回顾','八个校区','挑战结束')
    titleTex(sides[1],'本轮','答对 '+t.score+' 题','共 8 题')
    return
 }
 const show=()=>{
    if(g.room!==r||r.visualQuiz!==t||t.order[t.round]!==k||t.done)return
    const c=main.image.getContext('2d'),w=1536,h=454
    c.fillStyle='#153941';c.fillRect(0,0,w,h)
    if(img.naturalWidth){
       const width=h*img.naturalWidth/img.naturalHeight
       c.drawImage(img,(w-width)*.5,0,width,h)
    }
    c.textAlign='center';c.fillStyle='#ffefce'
    c.font='bold 78px "Microsoft YaHei"'
    c.fillText(String(t.round+1).padStart(2,'0'),159,241)
    c.font='500 41px "Microsoft YaHei"'
    c.fillText(' / 08',155,311)
    c.fillText('答对 '+t.score+' 题',w-165,249)
    main.needsUpdate=true
    t.ready=true
 }
 if(img.complete)show()
 else img.onload=show
 const reveal=t.answer!==null
 const good=t.answer===k
 for(let j=0;j<2;j++){
    if(reveal)titleTex(sides[j],good?'答对了':'正确答案',names[k],'北京联合大学',good?'#156353':'#8b4e2e')
    else titleTex(sides[j],j?'联大漫游':'看图挑战',j?'答对 '+t.score+' 题':'第 '+(t.round+1)+' 题',j?'共 8 题':'认出画面中的校区')
 }
}
export function quizStart(g){
 const r=g.room
 if(!r?.g.screenQuiz||!g.life.allowed)return
 g.life.cancel()
 g.noHud=false
 g.ui.notes.replaceChildren()
 const order=[0,1,2,3,4,5,6,7],rng=random(4708+Math.floor(g.t*1000))
 for(let i=order.length-1;i>=1;i--){
    const j=Math.floor(rng(0,i+1)),v=order[i]
    order[i]=order[j];order[j]=v
 }
 r.visualQuiz={restore:r.visualQuiz?.restore||{pitch:g.cam.pitch,yaw:g.cam.yaw},order,round:0,answer:null,score:0,ready:false}
 g.resetKeys()
 project(g)
}
export function quizKey(g,code){
 const r=g.room,t=r.visualQuiz
 const next=code==='Enter'||code==='KeyE'||code==='Space'
 if(code==='Escape'||code==='Backspace'||t.done&&next){
    Object.assign(g.cam,t.restore)
    r.visualQuiz=null
    reset(r.g)
    g.resetKeys()
    return
 }
 if(t.done){
    if(code==='KeyR')quizStart(g)
    return
 }
 if(!t.ready)return
 if(t.answer===null){
    if(!/^Digit[1-8]$/.test(code))return
    t.answer=Number(code.at(-1))-1
    if(t.answer===t.order[t.round]){t.score++;g.audio.success()}
    else g.audio.noise(342,.084,.047)
 }else if(next){
    t.round++
    t.ready=false;t.answer=null
    if(t.round===t.order.length){
       t.done=true
       const id=g.catalog.records
       id[key]=Math.max(t.score,id[key]||0)
       g.book.save()
    }
 }else return
 project(g)
}
export function quizHUD(g,K,btn){
 const r=g.room,t=r.visualQuiz,names=r.g.screenQuiz.names
 const next=btn('key:KeyE','下一步',K('E')+(t.done?'返回报告厅':t.round===7?'查看成绩':'下一张'),'actNow')
 const exit=btn('key:Escape','结束',K('Esc')+'退出')
 let title='看图猜校区　·　'+(t.round+1)+' / 8',buttons=''
 if(t.done){
    title='本轮答对 '+t.score+' 题　·　最好 '+g.catalog.records[key]+' 题'
    buttons=next+btn('key:KeyR','再来一局',K('R')+'再来一局')
 }else if(t.answer!==null){
    const k=t.order[t.round]
    title=(t.answer===k?'答对了！':'这是')+names[k]+'校区　·　已答对 '+t.score+' 题'
    buttons=next+exit
 }else {
    buttons=names.map((n,i)=>btn('key:Digit'+(i+1),n,K(String(i+1))+n)).join('')+exit
 }
 return '<span class="callTitle">'+title+'</span><div class="callButtons quizOptions">'+buttons+'</div>'
}
