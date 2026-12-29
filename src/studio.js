import {Fitting,Crop} from './fitting.js'
import {ico as I} from './icons.js'
import {pointerXY,screenBox} from './viewport.js'
import {gearOptions,sliders,bodyKeys,series,paints,garagePacks,kits,rides,vehicleNames,liveries,colorCSS,styleOf,rideStyle,savedLooks,saveLook} from './style-book.js'

const tabs=['捏脸','发型配饰','穿搭','车库','导入照片']
const names={skin:'肤色',hair:'发色',cut:'发型',frame:'身形',glasses:'眼镜',cap:'头部配饰',iris:'瞳色',shirt:'上衣主色',sleeve:'袖口与装饰',denim:'下装颜色',shoe:'鞋子',top:'上衣',pants:'下装',bag:'随身包',ride:'车型',kit:'车身造型',paint:'主漆',stripe:'图案',trim:'点缀色'}
const B=(id,txt,active=false,cls='')=>'<button class="'+cls+'" data-fit="'+id+'" aria-pressed="'+active+'">'+txt+'</button>'
const rangeUI=(key,label,v,min=-10,max=10)=>'<label class="fitRange"><span>'+label+'</span><input type="range" min="'+min+'" max="'+max+'" step="1" value="'+v+'" data-slider="'+key+'" aria-label="'+label+'"><output>'+v+'</output></label>'
const chips=(key,choices,selected)=>'<div class="fitGroup"><strong>'+names[key]+'</strong><div class="fitChips">'+choices.map((x,i)=>B(key+':'+i,x,i===selected)).join('')+'</div></div>'
const palette=(key,colors,selected)=>'<div class="fitGroup"><strong>'+names[key]+'</strong><div class="fitPalette">'+colors.map((x,i)=>'<button style="--chip:'+colorCSS(x)+'" aria-label="'+names[key]+(i+1)+'" aria-pressed="'+(selected===i)+'" data-fit="'+key+':'+i+'">'+(i===selected?I('check',16):'')+'</button>').join('')+'</div></div>'
function sets(list,kind){
 return '<div class="fitSets">'+list.map(({name,shirt,shoe,sleeve,paint,trim},i)=>B(kind+':'+i,'<i style="--a:'+colorCSS(paints[shirt??paint])+';--b:'+colorCSS(paints[sleeve??trim])+'"></i>'+name)).join('')+'</div>'
}
export function openStudio(ui){
 const g=ui.G
 if(g.room?.match||g.sport||g.inPhoto||g.duo?.match){g.note('先结束当前活动再更换造型');return}
 ui.pause('studio')
 let tab=g.player.ride?3:0,ride=g.player.ride?.type||'bicycle',cropped=null,photo=g.portrait,draft=styleOf(g.style)
 let slots=savedLooks(),replace=-1,expanded=false
 const root=document.createElement('section')
 root.id='studio'
 root.innerHTML='<header><h1>'+I('person',25)+'造型工坊</h1><nav></nav><button class="studioExit" aria-label="取消修改" data-do="close">'+I('close',21)+'</button></header>'+
 '<div class="fitLayout"><div class="fitSpace"><div class="fitBadge"></div><div id="fitPoint"></div><div class="fitTools">'+B('turn:-1',I('prev',19))+B('focus','查看全身',false,'fitCenter')+B('turn:1',I('next',19))+'</div></div>'+
 '<div class="fitPage"><div class="fitOptions"></div></div></div>'+
 '<footer><small id="fitAlert">仅保存在本机</small>'+B('reset','重置本页')+B('save','保存并穿戴',false,'fitSave')+'</footer>'
 ui.panel.replaceChildren(root)
 const $=s=>root.querySelector(s),view=$('#fitPoint'),info=$('#fitAlert'),lane=$('.fitPage'),options=$('.fitOptions')
 const studio=ui.fitting??=new Fitting(g.stage)
 studio.bind(view)
 let rebuild=0
 const paint=(immediate=true)=>{
    clearTimeout(rebuild)
    const draw=()=>{
       if(root.isConnected)studio.show(draft,photo,tab===3?ride:null)
    }
    if(immediate)draw()
    else rebuild=setTimeout(draw,54)
 }
 ui.endStudio=()=>{
    clearTimeout(rebuild);studio.end();ui.endStudio=null;cropped=null;photo=''
 }
 function resetView(){
    studio.frame(tab===3?'ride':tab===2?'body':'portrait')
    $('.fitCenter').textContent=tab===3?'复位':tab===2?'面部特写':'查看全身'
 }
 function fitPhoto(){
    const c=cropped
    return '<div class="fitPhoto"><p>选择本人或已获许可的正脸照。只保存裁剪后的脸部贴图，联机时好友看到捏脸造型。</p>'+
    '<div class="fitChips"><label for="studioFile">'+(photo?'重新选择':'选择本机照片')+'</label><input hidden id="studioFile" type="file" accept="image/jpeg,image/png,image/webp">'+(photo?B('remove','停用照片'):'')+'</div>'+
    (c?'<div class="cropRow"><div id="cropPad"><i></i></div><div>'+
       rangeUI('zoom','缩放',c.zoom,90,560)+rangeUI('x','左右',c.x,-100,100)+rangeUI('y','上下',c.y,-100,100)+rangeUI('roll','转正',c.roll,-35,35)+'</div></div><p>把眼睛对准横线，可直接拖动照片。保存前可转动左边的模型检查。</p>':
       photo?'<p>已使用本机面部贴图。要调整取景，请重新选择原图。</p>':'<p>支持 JPG、PNG、WebP，最大 16 MB。原照片不会写入存档或发送到房间。</p>')+'</div>'
 }
 function favorites(){
   const slotsUI=slots.map((v,i)=>{
      const label='方案 '+(i+1)
      return '<div class="fitSlot">'+(v?
        B('load:'+i,'<i style="--a:'+colorCSS(paints[v.shirt])+';--b:'+colorCSS(paints[v.sleeve])+'"></i>'+label,JSON.stringify(v)===JSON.stringify(draft))+
        B('store:'+i,replace===i?'确认覆盖':'更新',replace===i):
        B('store:'+i,'＋ 存入'+label))+'</div>'
   }).join('')
   return '<details class="fitShelf" '+(expanded?'open':'')+'><summary>我的造型　'+slots.filter(Boolean).length+' / 3</summary><p>每套包括捏脸、穿搭和三辆车，不含照片。点击方案试穿，更新会保存当前预览。</p><div class="fitSets">'+slotsUI+'</div></details>'
 }
 function drawPanel(full=true){
    const top=full?0:lane.scrollTop
    $('nav').innerHTML=tabs.map((n,i)=>B('tab:'+i,n,tab===i)).join('')
    $('.fitBadge').innerHTML='<b>'+(tab===3?kits[ride][draft[ride].kit]:tab===2?gearOptions.top[draft.top]:photo?'本机面部贴图':'人物预览')+'</b><small>拖动模型旋转</small>'
    info.textContent=tab===3?'骑乘、竞赛时生效':'保存后在本机生效'
    const swatch=k=>palette(k,bodyKeys[k],draft[k]),group=k=>chips(k,bodyKeys[k],draft[k])
    if(tab===0)options.innerHTML=(photo?'<p>已贴照片，停用后可看清眼鼻和嘴形变化。</p>':'')+chips('frame',['标准','纤窄'],draft.frame)+swatch('skin')+swatch('iris')+'<section>'+Object.entries(sliders).map(([k,t])=>rangeUI(k,t,draft[k])).join('')+'</section>'
    if(tab===1)options.innerHTML=group('cut')+swatch('hair')+group('glasses')+group('cap')
    if(tab===2)options.innerHTML=sets(series,'preset')+group('top')+swatch('shirt')+swatch('sleeve')+group('pants')+swatch('denim')+swatch('shoe')+group('bag')
    if(tab===3){
       const pack=draft[ride]
       options.innerHTML=chips('ride',rides.map(k=>I(k,17)+vehicleNames[k]),rides.indexOf(ride))+chips('kit',kits[ride],pack.kit)+sets(garagePacks,'wrap')+palette('paint',paints,pack.paint)+chips('stripe',liveries,pack.stripe)+palette('trim',paints,pack.trim)
    }
    if(tab===2||tab===3){
       options.insertAdjacentHTML('beforeend',favorites())
       const panel=$('.fitShelf')
       panel.ontoggle=()=>{
          if(!panel.isConnected)return
          expanded=panel.open
          if(expanded&&!full)return
          if(expanded)lane.scrollTop=lane.scrollHeight
       }
    }
    if(tab===4){
       options.innerHTML=fitPhoto()
       if(cropped)$('#cropPad').prepend(cropped.node)
       $('#studioFile').onchange=async e=>{
         const file=e.target.files?.[0]
         if(!file)return
         info.textContent='正在本机读取…'
         const field=e.target
         try{
            const c=await Crop.open(file)
            if(!field.isConnected)return
            cropped=c;photo=c.draw()
            drawPanel(true)
         }catch{if(field.isConnected)info.textContent='请选 16 MB 内的 JPG、PNG 或 WebP'}
       }
    }
    lane.scrollTop=top
    if(full)resetView()
    paint()
 }
 function slide(input,n){
    const key=input.dataset.slider
    input.value=String(n)
    const value=Number(input.value)
    input.nextElementSibling.textContent=value
    if(tab===4&&cropped){
       cropped[key]=value;photo=cropped.draw()
    }else if(Object.hasOwn(sliders,key))draft[key]=value
    paint(false)
 }
 root.oninput=e=>{if(e.target.dataset.slider)slide(e.target,e.target.value)}
 let drag
 root.onpointerdown=e=>{
   const input=e.target.closest('input[data-slider]'),p=pointerXY(e)
   if(e.target.closest('#cropPad')&&cropped){
      drag={p,x:cropped.x,y:cropped.y}
   }else if(input&&screenBox.turned)drag={input}
   else return
   e.preventDefault();root.setPointerCapture(e.pointerId)
   root.onpointermove(e)
 }
 root.onpointermove=e=>{
    if(!drag||!root.hasPointerCapture(e.pointerId))return
    if(drag.input){
       const el=drag.input,r=el.getBoundingClientRect()
       slide(el,Math.round(+el.min+(e.clientY-r.top)/r.height*(el.max-el.min)))
    }else if(cropped){
       const q=pointerXY(e),w=200/cropped.node.clientWidth
       slide($('[data-slider=x]'),Math.round(drag.x+w*(q.x-drag.p.x)))
       slide($('[data-slider=y]'),Math.round(drag.y+w*(q.y-drag.p.y)))
    }
 }
 root.onlostpointercapture=()=>drag=null
 root.onclick=e=>{
    const id=e.target.closest('[data-fit]')?.dataset.fit
    if(!id)return
    const [k,num]=id.split(':'),value=Number(num)
    g.audio.click()
    if(k!=='store')replace=-1
    if(k==='load'&&slots[value])draft=styleOf(slots[value])
    if(k==='store'){
       expanded=true
       if(slots[value]&&replace!==value){replace=value;drawPanel(false);return}
       const ok=saveLook(value,draft)
       replace=-1;slots=savedLooks()
       drawPanel(false)
       info.textContent=ok?'已收藏方案 '+(value+1):'本机空间不足，未收藏'
       return
    }
    if(k==='save'){
       const saved=g.dress(draft,photo)
       ui.close();g.note('新造型已穿戴',saved?'服饰与车库已保存到本机':'本机存储空间不足，本次有效','person')
       return
    }
    if(k==='turn'){studio.turn(value*.66);return}
    if(k==='focus'){
       const mode=tab===3?'ride':studio.mode==='body'?'portrait':'body'
       studio.frame(mode)
       $('.fitCenter').textContent=mode==='ride'?'复位':mode==='body'?'面部特写':'查看全身'
       studio.repaint();return
    }
    if(k==='tab'){tab=value;expanded=false;drawPanel();return}
    if(k==='reset'){
        const orig=styleOf(null)
        if(tab===3)draft[ride]=rideStyle(null)
        else if(tab===4){cropped=null;photo=''}
        else for(const key of [['frame','skin','iris',...Object.keys(sliders)],['cap','glasses','hair','cut'],['top','shirt','sleeve','pants','denim','shoe','bag']][tab])draft[key]=orig[key]
    }
    if(k==='remove'){photo='';cropped=null}
    if(k==='ride')ride=rides[value]
    if(k==='wrap')draft[ride]=rideStyle({...draft[ride],...garagePacks[value]})
    if(k==='preset')draft=styleOf({...draft,...series[value]})
    if(['kit','paint','stripe','trim'].includes(k))draft[ride][k]=value
    if(k==='frame'||Object.hasOwn(bodyKeys,k))draft[k]=value
    drawPanel(k==='ride'||k==='reset')
 }
 drawPanel()
}
