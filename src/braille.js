import {keycap as K,ico as I} from './icons.js'

// Uncontracted English lower-case letters, reading face.
// https://www.brailleauthority.org/sites/default/files/2023-09/alphabet.pdf
const alphabet=['1','12','14','145','15','124','1245','125','24','245',
    '13','123','134','1345','135','1234','12345','1235','234','2345',
    '136','1236','2456','1346','13456','1356']
const units=[['buu','校园缩写'],['bus','巴士'],['map','地图'],['cup','杯子'],['sun','太阳'],['read','阅读']]
const dots=[1,2,3,4,5,6]
const positions=['左上','左中','左下','右上','右中','右下']
export const brailleFor=letter=>/^[a-z]$/.test(letter)?alphabet[letter.charCodeAt(0)-97]:null
export function diffDots(need,picked){
 const digits=s=>dots.filter(i=>s.includes(i+''))
 return [digits(need).filter(i=>!picked.includes(i+'')),digits(picked).filter(i=>!need.includes(i+''))]
}
const pin=(i,up)=>`<i class="dotBit ${up?'up':''}">${i}</i>`
function face(need,hide=false){
 return `<span class="dotFace" aria-hidden="true">${dots.map(i=>pin(i,!hide&&need.includes(i+''))).join('')}</span>`
}
function update(ui,restore=false){
 const state=ui.dotState,[word,meaning]=units[state.unit],at=state.at,done=at>=word.length
 const letter=word[at],need=brailleFor(letter)??'',picked=state.picked
 const focus=restore&&document.activeElement?.dataset.do
 const read=done?'这一组完成了':state.hint?'目标点位 '+need.split('').join('、'):'请凭记忆选点'
 ui.panel.innerHTML=`<div class="lessonCard dotLesson" role="dialog" aria-modal="true" aria-labelledby="dotTitle">
  <button data-do="close" aria-label="退出六点练习" class="lessonClose">${I('close',22)}</button>
  <div class="lessonTop">蒲黄榆　 /　 304　 ·　 英语盲文小写字母</div>
  <h2 id="dotTitle">六点练习 <small>${meaning}　 ${state.unit+1} / ${units.length}</small></h2>
  <div class="dotWord" aria-label="本组字母 ${word.split('').join(' ')}">${Array.from(word,(c,j)=>`<span class="${j<at?'solved':j===at?'working':''}" ${j===at?'aria-current="step"':''}>${c}${j<at?face(brailleFor(c)):''}</span>`).join('')}</div>
  <p class="dotLead">${done?'完成 '+word.length+' 个字母。'+(state.errors?'改正了 '+state.errors+' 次。':'全部一次正确。'):'按阅读面排列，左列从上到下为 1、2、3，右列为 4、5、6。'}</p>
  ${done?'':`<div class="dotSteps"><div>
    <b>${letter}</b><strong>${read}</strong>
    <button data-do="six:hint" aria-pressed="${state.hint}">${state.hint?'隐藏提示':'查看提示'} ${K('H')}</button>
   </div><section role="group" aria-label="选择凸点">${dots.map(i=>`<button data-do="six:${i}" aria-label="${i} 点 ${positions[i-1]}" aria-pressed="${picked.includes(i+'')}">${i}</button>`).join('')}</section></div>`}
  <div class="dotMsg" role="status">${done?'本机已完成 '+ui.G.catalog.records['phy:dots']+' 组':state.msg||('已选点位　'+(picked.split('').join('、')||'无'))}</div>
  <div class="lessonFoot">
   ${done?`<button data-do="close">回到阅览室 ${K('Esc')}</button>`:`<button data-do="six:clear">清空 ${K('⌫')}</button>`}
   <button class="inkButton" data-do="six:check">${done?'练下一组':'确认'} ${K('Enter')}</button>
  </div></div>`
 const dialog=ui.panel.firstElementChild
 dialog.tabIndex=-1
 const el=focus&&Array.from(dialog.querySelectorAll('button')).find(el=>el.dataset.do===focus)
 if(el)el.focus({preventScroll:true});else dialog.focus({preventScroll:true})
}
export function openDots(ui,unit=0){
 ui.dotTab=false
 ui.pause('lesson')
 ui.dotState={at:0,unit:unit%units.length,hint:true,picked:'',errors:0,msg:''}
 update(ui)
}
export function handleDots(ui,cmd){
 if(!ui.panel.querySelector('.dotLesson'))return
 const s=ui.dotState,[word]=units[s.unit]
 if(s.at>=word.length){
    if(cmd==='check')openDots(ui,s.unit+1)
    return
 }
 const need=brailleFor(word[s.at])
 s.msg=''
 if(/^[1-6]$/.test(cmd)){
   s.picked=s.picked.includes(cmd)?s.picked.replace(cmd,''):(s.picked+cmd).split('').sort().join('')
 }else if(cmd==='clear')s.picked=''
 else if(cmd==='hint')s.hint=!s.hint
 else if(cmd==='check'){
    const [miss,extra]=diffDots(need,s.picked)
    if(miss.length||extra.length){
       s.errors++
       s.msg=[miss.length?'漏选 '+miss.join('、'):'',extra.length?'多选 '+extra.join('、'):''].filter(Boolean).join('　')+'　请再试一次'
    }else{
       s.at++;s.picked=''
       s.msg=s.at<word.length?'正确，继续拼 '+word[s.at]:''
       if(s.at===word.length){
          const g=ui.G
          g.catalog.records['phy:dots']=Math.min(1000000,(g.catalog.records['phy:dots']||0)+1)
          g.book.save();g.audio.success()
       }
    }
 }else return
 update(ui,true)
}
export function dotsKey(ui,code){
 if(code==='Escape'){ui.close();return}
 const key=code.match(/^(?:Digit|Numpad)([1-6])$/)?.[1]
 const cmd=key||({KeyH:'hint',Backspace:'clear',Enter:'check',NumpadEnter:'check',KeyE:'check',Space:'check'})[code]
 if(cmd)handleDots(ui,cmd)
}

