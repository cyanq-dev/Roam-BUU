import * as T from 'three'
import {canvasTexture,planeGeo,v3} from './geometry.js'
import {smooth,dist} from './math.js'
import {ico,keycap} from './icons.js'

// March 12, 2025 planting photographs, south edge of the playing field.
// A small forked crabapple in its own pit. The interactive card belongs to
// the current local game and is deliberately excluded from passport exports.
const papers=['#ffe0dd','#ffefc9','#e0efdb','#e2ebfb']
const samples=['愿每一次尝试都有收获','和朋友一起走遍八个校区','春天再来这里看海棠']
const trim=text=>Array.from(text.replace(/[\u0000-\u001f\u007f]/g,'').trim()).slice(0,12).join('')
const fill=(c,w,h,color,text)=>{
 c.clearRect(0,0,w,h)
 c.fillStyle=papers[color]
 c.beginPath()
 if(c.roundRect)c.roundRect(2,2,w-4,h-4,24)
 else c.rect(2,2,w-4,h-4)
 c.fill()
 c.strokeStyle='#be8b6b';c.lineWidth=3
 c.beginPath();(c.roundRect||c.rect).call(c,10,10,w-20,h-20,17);c.stroke()
 c.fillStyle='#a95850'
 c.beginPath();c.arc(w/2,30,10,0,Math.PI*2);c.fill()
 const chars=Array.from(text),length=Math.min(6,chars.length)
 const step=42,cols=Math.ceil(chars.length/6)
 c.textAlign='center';c.textBaseline='middle';c.font='bold 38px "KaiTi","Microsoft YaHei UI",serif'
 chars.forEach((ch,i)=>c.fillText(ch,w/2+((cols-1)*.5-Math.floor(i/6))*59,h/2+(i%6-(length-1)*.5)*step,43))
 c.fillStyle='#ae5a54';c.font='600 20px "Microsoft YaHei UI",sans-serif'
 c.fillText('同 心 树',w/2,h-32)
}
export function wishTree(g,tree){
 const {x,z}=tree
 g.at(x,z,0,()=>{
   const brown=0x725340,red=0xba3743
   g.tile(0,0,1.025,.875,0x80604a,'stone',.092)
   for(const i of [-1,1]){
      g.box(0,.085,.464*i,1.14,.086,.067,0xbdb4a7,'stone')
      g.box(.539*i,.085,0,.062,.086,.886,0xc5baac,'stone')
   }
   g.block(0,0,.163,.164,2,'tree')
   g.mark(0,0,.779,.62,0,0x422e1e,.096)
   const stem=(a,b,r)=>g.beam(...a,...b,r,brown,'solid',true)
   const fork=[-.031,.867,.012]
   stem([0,.07,0],fork,.052)
   stem(fork,[.022,1.594,-.014],.029)
   stem([.022,1.594,-.014],[-.042,2.203,.021],.016)
   for(const [px,py,pz,i] of [[.15,1.733,.238,0],[-.29,1.623,.102,1],[.359,1.553,-.068,2],[-.164,1.918,-.164,3],[.084,2.087,-.197,4],[-.348,1.27,-.124,5],[.257,1.118,.055,6]]){
      const elbow=[px*.828,py*.663+.201,pz*.57]
      stem(i===3||i===4?[.018,1.368,0]:fork,elbow,.022)
      stem(elbow,[px,py,pz],.015)
      for(let t=0;t<3;t++){
         const a=i*2.41+t*2.094,ux=px+.139*Math.cos(a),uz=pz+.129*Math.sin(a),uy=py+.207+.05*Math.sin(i*3+t+.5)
         stem([px,py,pz],[ux,uy,uz],.0064)
         g.oval(ux,uy,uz,.009,.014,.008,0xbf7968)
         if(t===1)stem([ux,uy,uz],[ux+.042,uy+.119,uz-.067],.0039)
      }
      if(!i)continue
      const len=.045+.094*(i%3)*.5
      g.beam(px,py,pz,px,py-len,pz,.0037,red)
      g.box(px,py-len-.074,pz,.091,.151,.004,i%2?0xffdacd:0xfff4ea,'solid',.63*Math.sin(i*1.14))
      for(const s of [-1,1])g.beam(px,py-len,pz-.008,px+.047*s,py-len-.24+.022*s,pz-.03,.005,red)
   }
 })
 const state=g.wish={time:-20,hero:null,last:null}
 const map=g.own(canvasTexture(198,354,()=>{}))
 const mat=g.own(new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.47}))
 const twine=g.own(new T.MeshLambertMaterial({color:0xbc3c4c,side:T.DoubleSide}))
 const rig=new T.Group()
 const page=new T.Mesh(planeGeo,mat)
 page.scale.set(.141,.252,1);page.position.y=-.204
 rig.add(page);g.group.add(rig)
 for(const s of [-1,1]){
    const strap=new T.Mesh(planeGeo,twine)
    strap.scale.set(.008,.101,1);strap.position.set(s*.011,-.048,0)
    strap.rotation.z=s*.186;rig.add(strap)
 }
 const end=v3(x+.15,1.733,z+.238),hand=v3(0,0,0)
 rig.visible=false
 g.tickers.push((dt,time)=>{
    const item=g.sceneWish
    rig.visible=!!item
    if(!item)return
    if(state.last!==item){
       const el=map.image
       fill(el.getContext('2d'),el.width,el.height,item.color,item.text)
       map.needsUpdate=true;state.last=item
    }
    const t=time-state.time
    const f=smooth(.79,1.43,t)
    if(t<1.43&&state.hero&&dist(g.scenePlayer,tree)<1.05){
       hand.set(0,-.342,0)
       state.hero.limbs[1].fore.localToWorld(hand)
       rig.position.lerpVectors(hand,end,f)
       rig.scale.setScalar(.64+.36*smooth(0,.48,t))
    }else{
       rig.position.copy(end);rig.scale.setScalar(1);state.hero=null
    }
    rig.rotation.set(.061*Math.cos(time*1.41),.128+.169*Math.sin(time*1.617),.058*Math.cos(time*2.185)+.179*Math.sin(11*t)*Math.exp(-Math.max(0,t-1.4)*2.187))
 })
}

export function openWish(ui){
 const g=ui.G,prev=g.catalog.wish
 let color=prev?.color??0
 const initial=prev?.text||samples[0]
 ui.pause('wish')
 ui.panel.innerHTML=`<div class="lessonCard wishSheet">
   <button class="lessonClose" data-do="close" title="关闭" aria-label="关闭">${ico('close',21)}</button>
   <div class="lessonTop">工体北路　/　运动场南侧</div>
   <h2>给同心树挂一张心愿卡</h2>
   <div class="wishContent">
     <canvas width="198" height="354" aria-label="心愿卡预览"></canvas>
     <div><label for="myWish">写下心愿 <small>最多 12 个字</small></label>
        <input type="text" autocomplete="off" id="myWish" placeholder="写点什么吧" maxlength="24">
        <div class="paperChoices">${papers.map((paper,i)=>`<button data-color="${i}" style="--paper:${paper}" aria-label="${['海棠粉','杏黄','新绿','天蓝'][i]}"></button>`).join('')}</div>
        <div class="wishWords">${samples.map(t=>`<button>${t}</button>`).join('')}</div>
     </div>
   </div>
   <div class="lessonFoot"><p>${g.book.local?'卡片仅保存在本机浏览器':'卡片仅保留到本次退出'}，不随进度导出。<br>重新挂卡会替换你的上一张卡片。</p>
   <button class="action primary" id="hangWish">${keycap('↵')} 挂上枝头</button></div>
 </div>`
 const el=ui.panel,input=el.querySelector('#myWish'),buttons=el.querySelectorAll('[data-color]')
 const go=el.querySelector('#hangWish'),paper=el.querySelector('canvas')
 function preview(){
   const text=trim(input.value)
   fill(paper.getContext('2d'),paper.width,paper.height,color,text)
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===color))
   go.disabled=!text
 }
 input.value=initial
 input.oninput=e=>{
    if(e.isComposing)return
    if(Array.from(input.value).length>12)input.value=trim(input.value)
    preview()
 }
 input.oncompositionend=()=>input.oninput({isComposing:false})
 buttons.forEach((b,i)=>b.onclick=()=>{color=i;preview()})
 el.querySelectorAll('.wishWords button').forEach(b=>b.onclick=()=>{input.value=b.textContent;preview()})
 go.onclick=()=>{
   const text=trim(input.value),tree=g.plan.wishTree,state=g.world.g.wish
   if(g.panel!=='wish'||!tree||!text||!state)return
   const pt={x:tree.x,z:tree.z+.755}
   ui.close()
   if(!g.space.free(pt,.343)){
      g.note('树前有障碍','请先把车移开，再来挂卡。')
      return
   }
   g.catalog.wish={text,color};g.book.save()
   state.hero=g.hero;state.time=g.t
   Object.assign(g.player,pt,{y:g.space.floor(pt.x,pt.z)})
   g.cam.yaw=0
   g.life.start('wish')
   g.cam.yaw=1.201;g.cam.pitch=.158
   g.audio.noise(871,.14,.056)
   g.note('心愿卡已挂好','靠近同心树按 E 可以重写','check')
 }
 preview()
 input.focus();input.select()
}
