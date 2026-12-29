import {moves,shortcuts} from './skills.js'
import {ico as I,keycap as K} from './icons.js'
import {combos} from './quick-layout.js'

// Small original pictograms of the different contact poses.
const symbols=[
 [31,10,'M28 18l-6 14-11 12H5m17-12 11 3 6 11h5M25 21l-9 3 5-10m8 4h19','M42 9h8m-6 4h10'],
 [18,9,'M20 17l6 15-5 13h6m-1-13 13-7 12-4-1-5M21 19l10 3 5-8m-16 6-9 6 4 5','M45 32q8-5 9-13'],
 [18,9,'M21 17l8 14-1 14h6m-5-14 11-6 12-5v-5M22 19l-9 7-6-3m18-3 6 6 6-2','M5 19C3 9 43 6 51 13m-7-1 7 1-3-6'],
 [14,10,'M18 17l14 11 19-6 1-5M32 28l-3 10H15m6-17L9 22 5 30m17-12 9-2 4-9','M6 37h6M1 43h19'],
 [25,9,'M25 17l1 16-12 11H8m18-11 10 3 3 10h6M24 19l10 4 5-13m-14 9-10 5 2-10','M42 28q8-8 5-21l5 4m-5-4-3 6'],
 [31,10,'M28 18l-6 14-11 12H6m16-12 12 3 6 10h5M28 19l16 3-11 5m-8-7-10 5 4-12','M36 15q11 0 17 8l-6-1m6 1-1-6'],
 [12,18,'M18 23l9 13-13-2 6 11h7m0-9 23 4 3-4M20 25l-10 6-3 12m16-16 6-8 9 2','M34 47q22-1 18-15l-4 3m4-3 3 2'],
 [26,8,'M27 16l-5 15 5 8-12 3m7-11 16-5-6 11M27 17l10 2 3-8m-14 8-7 5 3-10','M6 40l6-7m-1 14 3-3M45 30l4-10 3 6m-3-6-6 3'],
 [38,35,'M32 39l-12-2-5-11 11-7 6 9M20 37l3-10 10 1m-1 10 7-12-3-7','M6 30C-1 3 46-5 50 26l3-8m-3 8-6-6']
]
export function sign(m){
 if(m.riding)return '<svg class="motion" viewBox="0 0 56 51" aria-hidden="true" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="'+(m.side<0?'translate(56 0) scale(-1 1)':'')+'"><path d="M19 33v13m-9-25h19" stroke-width="3"/><circle cx="17" cy="9" r="5" fill="currentColor" stroke="none"/><path d="M17 18l4 11-7 5v6M19 28l28 2v-5M16 17l-6 5m9-5 10 5" stroke-width="4.4"/><path d="M37 17h16l-4-4m4 4-4 4m-11 16h8" stroke-width="2.2"/></g></svg>'
 const [x,y,bone,path]=symbols[m.key-1]
 return '<svg class="motion" viewBox="0 0 56 51" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'" stroke="currentColor" stroke-width="2.1" opacity=".72"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="currentColor"/><path d="'+bone+'" stroke="currentColor" stroke-width="4.9"/></svg>'
}
export const names=keys=>Array.from(keys,k=>moves[k-1].name).join('、')
export const comboName=keys=>'连招'+'一二三'[combos.indexOf(keys)]
export function openSkills(ui){
 const g=ui.G
 if(!g.skills.free)return
 ui.pause('skills')
 ui.skill=g.skills.lastMove||1
 const cards=moves.map(m=>'<button class="skillChoice" aria-label="'+m.name+'" data-do="strike:'+m.key+'">'+
     sign(m)+'<span><b>'+m.name+'</b><small>'+(ui.touch&&m.key===9?'配合摇杆闪避':m.tip)+'</small></span>'+(ui.touch?'':K(m.key))+'</button>').join('')
 const chains=combos.map(keys=>'<button data-do="chain:'+keys+'" title="'+names(keys)+'" aria-label="连招'+names(keys)+'">'+
    (ui.touch?comboName(keys)+'<small>'+names(keys)+'</small>':Array.from(keys,k=>K(k)).join('<i>›</i>'))+'</button>').join('')
 ui.panel.innerHTML='<section class="skillBook"><header><div><small>角色动作　/　徒步</small><h1>近身招式</h1></div>'+
    (ui.touch?'<button data-do="quick:edit" class="keySetup">'+I('settings',17)+'自定义按键</button>':'')+
    '<button data-do="close" class="skillClose">'+(ui.touch?'':K('K'))+' 收起 '+I('close',17)+'</button></header>'+
    '<div class="skillGrid">'+cards+'</div><footer><strong>快捷连招</strong>'+chains+'</footer>'+
    '<p>'+(g.life.seat?'按 E 起身后可用招式':g.life.tray?'按 Y 享用餐饮后可用招式':'漫游时直接按 1–9 出招，或点击上方招式和连招。锁定鼠标后，左键出拳，右键正踢。')+'</p></section>'
 ui.panel.firstElementChild.onpointermove=e=>{
    const target=e.target.closest('.skillChoice')
    if(target)focus(ui,Number(target.dataset.do.at(-1)))
 }
 focus(ui,ui.skill)
}
function focus(ui,i){
 ui.skill=i
 for(const b of ui.panel.querySelectorAll('.skillChoice'))b.classList.toggle('chosen',b.dataset.do==='strike:'+i)
}
export function skillKey(ui,code){
 if(['Escape','KeyK'].includes(code))ui.close()
 else if(code in shortcuts)ui.handle('strike:'+shortcuts[code])
 else if(code==='Enter'||code==='Space')ui.handle('strike:'+ui.skill)
 else if(code.startsWith('Arrow'))focus(ui,1+(ui.skill+8+({ArrowUp:-3,ArrowRight:1,ArrowLeft:-1,ArrowDown:3}[code]||0))%9)
}
export function performSkills(ui,keys){
 const g=ui.G
 if(g.panel!=='skills'||!(/^[1-9]$/.test(keys)||combos.includes(keys)))return
 ui.close()
 playSequence(g,keys)
}
export function playSequence(g,keys){
 if(!g.active||!g.skills.free)return
 if(keys.length>1)g.skills.reset()
 for(const k of keys)g.skills.press(Number(k))
}
export function skillHUD(g,hud){
 const u=g.skills,age=g.t-u.lastHit
 if(u.canKick){
    const a=u.rideKick,m=a?.m||u.feedback?.m
    hud.hidden=!(m?.riding&&(a||age<.88))
    if(hud.hidden)return
    const hit=a?a.hit.size:age<.88
    const status=hit?(u.streak>1?u.streak+' 连击':'命中'):a.t<m.start?'抬膝':a.t<m.end?'出腿':'收腿'
    const hint=u.nextKick?(u.nextKick<0?'接左踹':'接右踹'):'Q 左踹　E 右踹'
    const key=[m.id,hint,status].join('|')
    if(hud._strike!==key){
       hud._strike=key
       hud.innerHTML=sign(m)+'<div><b>'+m.name+'</b><small>'+hint+'</small></div><strong>'+status+'</strong><i></i>'
    }
    hud.classList.toggle('contact',!!hit&&age<.2)
    hud.lastElementChild.style.transform='scaleX('+(a?1-a.phase:0)+')'
    hud.style.opacity=String(a?1:Math.min(1,(.88-age)/.18))
    return
 }
 const a=u.current
 const hit=age<.86&&u.feedback
 hud.hidden=!(u.free&&(a||hit))
 if(hud.hidden)return
 const m=a?.m||hit.m,side=m.key===1?(u.lastSide<0?'左':'右'):''
 const text=hit?(u.streak===1?'命中':u.streak+' 连击'):m.key===9?'闪避':'出招'
 const pending=u.queue.map(k=>moves[k-1].name).join(' · ')
 const key=[m.key,side,text,pending].join('|')
 if(key!==hud._strike){
    hud._strike=key
    hud.innerHTML=sign(m)+'<div><b>'+side+m.name+'</b><small>'+(pending?'接 '+pending:'K　招式表')+'</small></div><strong>'+text+'</strong><i></i>'
 }
 hud.classList.toggle('contact',age<.20)
 hud.lastElementChild.style.transform='scaleX('+(a?1-a.phase:0)+')'
 hud.style.opacity=String(a?1:Math.min(1,(.86-age)/.177))
}
