import * as T from 'three'
import {PI,HALF,TAU,clamp,lerp} from './math.js'
import {canvasTexture} from './geometry.js'
import {flight} from './steps.js'

// The proscenium and curtains follow the CAS performances on 13 May 2025.
// The rehearsal, seating plan and circulation are original game arrangements.
const walnut=0x61332b,velvet=0x8f1824,ochre=0xb79258
function display(g,ph){
 const tex=g.own(canvasTexture(1536,608,(ctx,w,h)=>{
   const gradient=ctx.createLinearGradient(0,0,w*.72,h)
   gradient.addColorStop(0,'#132742')
   gradient.addColorStop(1,'#34557b')
   ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
   ctx.lineWidth=3
   ctx.strokeStyle='#79694b'
   ctx.strokeRect(18,18,w-36,h-36)
   ctx.fillStyle='#e5c592'
   ctx.textAlign='center'
   ctx.font='500 26px "Microsoft YaHei"'
   ctx.fillText(ph?'北京联合大学     /     特殊教育学院':'北京联合大学     /     应用文理学院',w*.5,86)
   ctx.font='bold 92px KaiTi, "STKaiti",serif'
   ctx.fillStyle='#fff3d5'
   ctx.fillText(ph?'校 园 舞 台':'文 理 剧 场',w*.5,224)
   ctx.font='500 29px "Microsoft YaHei"'
   ctx.fillText('校 园 剧 目　 ·　 片 段 排 练',w*.5,310)
   for(const s of [-1,1]){
     ctx.save();ctx.translate(w/2,h)
     ctx.scale(s,1)
     for(let i=0;i<8;i++){
       ctx.beginPath();ctx.moveTo(34,-12)
       ctx.bezierCurveTo(320,-176+i*8,400,62,804,-372+i*46)
       ctx.strokeStyle=i%2?'#cbad76':'#f8deb3'
       ctx.lineWidth=i%3===0?5:2
       ctx.stroke()
     }
     ctx.restore()
   }
 }))
 const geo=g.own(new T.PlaneGeometry(11.35,4.491))
 const screen=g.simple(geo,g.own(new T.MeshBasicMaterial({map:tex,toneMapped:false})),0,3.239,-8.377,0,false)
 screen.receiveShadow=false
}

function curtains(g){
 const parts=[]
 const cloth=g.own(new T.MeshStandardMaterial({color:0x9e1624,roughness:.82,side:T.DoubleSide}))
 for(const s of [-1,1]){
   const f=g.own(new T.PlaneGeometry(7.322,5.244,140,12))
   const p=f.attributes.position
   for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i)
      const a=TAU*(x/7.322)*12
      p.setXYZ(i,x,y-.051*Math.cos(a)*(.5-y/5.244),.121*Math.sin(a)+.081*Math.sin(a*.5)+.019*y*Math.cos(a))
   }
   f.computeVertexNormals()
   parts.push([s,g.simple(f,cloth,s*6.49,3.33,-7.718)])
 }
 const rig={width:1.818,target:1.818,lamp:0,playing:false,round:0}
 const spot=g.own(new T.SpotLight(0xffd198,0,14,.352,.32,1.44))
 spot.position.set(0,6.403,-1.59)
 spot.target.position.set(0,1.14,-5.146)
 g.group.add(spot,spot.target)
 g.tickers.push(dt=>{
    rig.width=lerp(rig.width,rig.target,1-Math.exp(-dt*3.52))
    for(const [s,m] of parts){
       m.scale.x=rig.width/7.322
       m.position.x=s*(7.306-rig.width*.5)
    }
    spot.intensity=lerp(spot.intensity,rig.playing?49:rig.lamp?24:0,1-Math.exp(-dt*6.16))
    spot.color.setHex(rig.lamp===2?0xc0deff:0xffdfb5)
 })
 return rig
}

function audience(g){
 // Staggered rows, with centre and side aisles and operable seats.
 for(let j=0;j<5;j++){
    const z=.628+j*1.425
    for(const s of [-1,1]){
       for(let i=0;i<7;i++){
          const x=s*(1.518+i*1.064)
          g.box(x,.274,z,.128,.494,.392,0x432d26)
          g.box(x,.473,z,.819,.155,.609,velvet)
          g.box(x,.812,z+.289,.849,.815,.173,0x742232)
          g.box(x,1.178,z+.287,.828,.128,.19,velvet)
          g.box(x,.815,z+.386,.774,.674,.051,walnut)
          for(const d of [-1,1]){
             g.box(x+d*.437,.487,z,.098,.521,.486,walnut)
             g.box(x+d*.437,.742,z,.113,.085,.636,0x965841)
          }
          g.block(x,z,.972,.731,1.228,'chair')
          g.seats.push({x,z:z-.022,angle:PI,y:.548,kind:'观众席'})
       }
       g.mark(s*4.702,z,9.862,1.642)
    }
 }
 for(let s of [-1,1]){
    g.tile(s*8.879,.521,.057,16.337,ochre,'solid',.064)
    g.tile(s*.776,3.99,.037,8.68,ochre,'solid',.064)
 }
}
// The curved auditorium is identified on the campus diagram. This
// arrangement borrows details from the college's multi-purpose hall
// photograph; its identity and a literal seating plan are unconfirmed.
function specialSeats(g){
 const rows=[]
 for(let j=0;j<10;j++){
    const z=-.532+j*.84,h=.185*j,len=j===9?2.477:.84
    if(j>0){
       g.box(0,h*.5+.039,z-.436+len*.5,19.625,h,len+.004,0x583329,'wall')
       g.tile(0,z-.436+len*.5,19.572,len,0x4e3336,'pave',h+.044)
       rows.push({x:0,z:z-.436,half:9.849,kind:'podium',h,d:len+.001,angle:0})
       for(const x of [-9.03,0,9.03]){
         g.tile(x,z-.372,1.187,.103,0xdbb774,'solid',h+.049)
         g.tile(x,z-.167,1.187,.031,0xb38358,'solid',h+.051)
       }
    }
    for(const s of [-1,1])for(let i=0;i<10;i++){
       const x=s*(1.113+.758*i)
       g.box(x,h+.248,z,.176,.421,.273,0x351b1e)
       g.box(x,h+.498,z,.643,.156,.451,0x814558)
       g.box(x,h+.793,z+.264,.691,.739,.145,0x432735)
       g.box(x,h+.859,z+.172,.672,.684,.184,0x844456)
       g.box(x,h+.688,z+.366,.574,.351,.051,0x43282a)
       g.box(x+s*.356,h+.656,z,.101,.369,.469,0x48302d)
       g.box(x+s*.356,h+.806,z,.119,.096,.487,0x322026)
       g.block(x,z,.739,.603,h+1.222,'chair')
       g.seats.push({x,y:h+.566,z:z-.048,angle:PI,kind:'报告厅座席'})
    }
 }
 g.plan.terraces.push(...rows)
 for(const s of [-1,1]){
    for(const z of [-4.735,1.674,6.765]){
       g.pole(s*9.727,3.326,z,.325,6.55,0xe6d7ba,'wall')
       g.block(s*9.718,z,.614,.61,6.6,'column')
    }
    g.box(s*8.628,3.267,-6.911,2.211,1.406,.155,0xa39a8d)
    g.box(s*8.628,3.264,-6.814,2.094,1.311,.094,0x242324)
    for(const y of [1.629,4.956]){
       g.box(s*8.628,y,-6.932,1.712,.899,.146,0x552c19)
       for(let j=-8;j<=8;j++)g.box(s*8.628+j*.092,y,-6.839,.031,.862,.041,0xb66738)
    }
    for(let i=0;i<5;i++)g.box(s*(.735+i*1.47),6.268,-5.658,.739,1.079,.314,0xedebe0)
    for(let i=0;i<3;i++)g.box(s*6.708,5.398-i*.41,-6.489,.692,.388,.442,0x1d2026)
 }
 g.rimGeo??=g.own(new T.TorusGeometry(1,.062,6,34).rotateX(HALF))
 for(let j=-1;j<=2;j++)for(let i=-3;i<=3;i++){
    const x=i*2.773,z=.437+3.076*j
    g.pole(x,6.773,z,.169,.137,0xffefcf,'bright')
    if(i%2===0&&j%2===0){
       g.pole(x+.61,6.741,z,.273,.142,0x7e7367)
       for(let k=1;k<=3;k++)g.shape(g.rimGeo,x+.61,6.66,z,k*.074,.174,k*.074,0xf6e8d1,'trim')
    }
 }
}
export function theatreRoom(g,ph=false){
 const h=6.907
 g.tile(0,0,20.5,18.5,0x362832,'pave',.051)
 g.box(0,h,0,20.5,.174,18.5,ph?0xf2e3d3:0x393331)
 for(const s of [-1,1]){
    g.box(0,h*.5,9.061*s,20.51,h,.3,0x583729,'wall')
    g.box(10*s,h*.5,0,.31,h,18.48,0x684535,'wall')
    g.box(s*8.64,3.274,-7.96,2.415,6.547,1.952,walnut,'wall')
    g.block(s*8.64,-7.96,2.422,1.989,6.569,'wall')
    for(let i=0;i<12;i++){
       const z=-7.881+i*1.437
       g.box(9.798*s,3.216,z,.096,5.849,1.402,i%3===0?0x976744:0x855338,'wall')
       g.box(9.687*s,3.445,z,.163,.081,1.396,0xc08a56)
       if(i%3===1){
          g.box(9.604*s,3.483,z,.318,.97,.332,0xbf874f)
          g.box(9.412*s,3.481,z,.112,.702,.303,0xffdeac,'bright')
          g.light(9.416*s,3.66,z,8,5,0xf1a959)
       }
    }
    for(const z of [-1.06,2.72,6.54]){
       g.box(0,6.736,z,19.72,.401,.231,ph?0xe9d9cb:0x674231)
       for(let j=0;j<5;j++)g.pole(s*(1.413+j*1.59),6.49,z,.112,.098,0xffd6ab,'bright')
    }
    g.box(s*7.038,1.363,-5.79,.83,1.421,.815,0x181717)
    g.block(s*7.038,-5.79,.83,.815,2.114,'speaker')
    for(let i=0;i<2;i++){
       g.oval(s*7.036,1.1+.556*i,-5.362,.248,.248,.03,0x393a3a)
       g.oval(s*7.036,1.1+.556*i,-5.314,.093,.093,.031,0x171718)
    }
    g.box(s*6.699,5.627,-6.739,.619,1.428,.56,0x202022)
 }
 g.box(0,6.188,-7.187,15.136,.972,.536,0x761222)
 g.box(0,5.739,-6.899,15.02,.062,.098,ochre)
 g.box(0,3.28,-8.616,14.064,5.571,.292,0x1f1923)
 g.block(0,-7.929,14.935,1.204,6.76,'curtain')
 display(g,ph)
 const rig=curtains(g)
 g.box(0,1.592,8.866,3.6,3.184,.076,walnut)
 g.sign('安全出口   EXIT',0,3.362,8.783,2.024,.469,{bg:'#145344'},PI)
 for(const s of [-1,1]){
   g.box(s*.772,1.562,8.776,1.471,2.856,.138,0xa06a48)
   g.box(s*.16,1.512,8.656,.061,.694,.083,0xc49d61)
 }
 if(!ph)audience(g)
 // A single shared floor descriptor also drives the centre steps.
 const t={x:0,z:-8.904,h:.642,lip:5.713,d:7.072,angle:0,n:4,half:1.48,kind:'flight'}
 g.plan.terraces=[t,{...t,half:9.72,d:t.lip,lip:0,kind:'podium'}]
 if(ph)specialSeats(g)
 flight(g,{stairs:t},{rail:false})
 g.box(0,.313,-6.08,19.68,.625,5.777,0xa16a48)
 g.box(0,.548,-3.189,19.68,.1,.071,0xe2a167)
 for(let i=0;i<28;i++){
   g.box(0,.665,-8.799+i*.2036,19.657,.069,.201,i%2?0xbf8957:0xc7915b)
 }
 for(let s of [-1,1]){
    g.block(s*5.644,-3.231,8.255,.212,.768,'apron')
    g.tile(s*.47,-5.13,.038,.344,0xffe1a7,'solid',.711)
    g.tile(s*.328,-4.962,.321,.032,0xffe1a7,'solid',.711)
    const x=s*5.289
    g.box(x,1.146,-5.281,.852,1.033,.592,0x5e3d27,'wall')
    g.box(x,1.662,-5.269,.973,.138,.682,0x322b2a)
    g.block(x,-5.264,.953,.653,1.756,'desk')
    for(let j=0;j<4;j++)g.box(x+(j-1.5)*.19,1.754,-5.228,.072,.053,.164,j%2===0?0x75c9bb:0xffcc68,'bright')
    g.sign(s<0?'幕布':'灯光',x,1.445,-4.965,.522,.205,{color:'#fff4d8',h:96})
    g.stations.push({kind:s<0?'curtain':'lightDesk',x,z:-4.683,r:1.612,label:s<0?'开合幕布':'切换灯光'})
 }
 g.stations.push({kind:'act',x:0,z:-5.128,r:1.886,label:'开始舞台排练'})
 return {rig,title:ph?'一层 · 报告厅':'文理剧场',task:'舞台排练',hint:'室内示意 · 走上舞台按 E，两侧可操作幕布和灯光',
   welcome:'从中间走上舞台，站到金色标记旁按 E 参加排练。',spawn:{x:0,z:7.76,yaw:0}}
}

const steps=[
 ['wave','挥手','迎接新同学'],
 ['point','指路','告诉同学去哪儿上课'],
 ['clap','鼓掌','为登台的搭档鼓掌'],
 ['bow','谢幕','向观众鞠躬致谢']
]
const scripts=[[0,1,2,3],[1,0,2,3],[2,0,1,3],[0,2,1,3]]
export function desk(g,kind){
 const r=g.room,rig=r.rig
 if(kind==='curtain'){
    rig.target=rig.target<4?7.322:1.818
    g.note(rig.target<4?'拉开幕布':'合上幕布','舞台左侧 · 按 E 再次切换','door')
    return
 }
 if(kind==='lightDesk'){
    rig.lamp=(rig.lamp+1)%3
    g.note(['追光关闭','暖色追光','冷色追光'][rig.lamp],'舞台右侧 · 按 E 再次切换','sun')
    return
 }
 g.life.cancel()
 if(!g.life.available())return
 g.noHud=false
 rig.target=1.818;rig.playing=true
 const p=g.player
 r.show={part:0,order:scripts[rig.round++%scripts.length],mistakes:0,old:{yaw:g.cam.yaw,pitch:g.cam.pitch},started:g.t}
 Object.assign(p,{x:0,y:.703,z:-5.128,yaw:PI,vx:0,vz:0,vy:0,speed:0})
 g.resetKeys()
}
export function performKey(g,code){
 const r=g.room,s=r.show
 if(code==='Escape'||code==='Backspace'||s.done&&(code==='KeyE'||code==='Enter')){
    g.life.cancel()
    Object.assign(g.cam,s.old)
    Object.assign(g.player,{yaw:s.old.yaw})
    r.rig.playing=false;r.show=null
    g.resetKeys()
    return
 }
 if(g.life.current||s.done||!/^Digit[1-4]$/.test(code))return
 const wanted=s.order[s.part]
 if(Number(code.at(-1))-1!==wanted){
   s.mistakes++;s.hint=true
   return
 }
 s.hint=false
 g.life.start(steps[wanted][0])
 g.player.yaw=PI
}
export function performTick(g){
 const s=g.room.show,playing=!!g.life.current
 if(!playing)return
 g.life.step(false)
 if(!g.life.current&&++s.part===s.order.length){
    s.done=true
    const records=g.catalog.records
    const record=g.plan.id+':stage'
    records[record]=Math.min((records[record]||0)+1,1000000)
    g.book.save()
    g.audio.success()
 }
}
export function performHUD(g,K,btn){
 const s=g.room.show
 if(s.done){
    return `<span class="callTitle">排练完成　·　${s.mistakes?'重试 '+s.mistakes+' 次':'一次通过'}</span><div class="callButtons">${btn('key:KeyE','结束排练',K('E')+' 回到舞台','actNow')}</div>`
 }
 const k=s.order[s.part],q=steps[k]
 return `<span class="callTitle">第 ${s.part+1} / ${steps.length} 幕　 ${g.life.current?'正在'+q[1]:s.hint?'再试一次，选择「'+q[1]+'」':q[2]}</span>
   <div class="callButtons">${steps.map((v,i)=>btn('key:Digit'+(i+1),v[1],K(i+1)+v[1],(s.hint||g.life.current)&&k===i?'actNow':'')).join('')}${btn('key:Escape','停止排练',K('Esc')+' 退出')}</div>`
}
