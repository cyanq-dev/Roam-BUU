import {ico as I,keycap as K} from './icons.js'
import {freeModes,freeMode,freeRecord,seconds} from './free-modes.js'

// The stage frees the full texture table after loading. Keep only challenge covers.
const covers=Object.fromEntries(Object.entries(globalThis.EMBEDDED||{}).filter(([k])=>k.startsWith('action-')))
export const actionCover=kind=>covers['action-'+kind+'.jpg']

function pick(ui,id){
 const m=freeMode(id),g=ui.G
 if(!m||g.panel!=='freeGames')return
 ui.freePick=m.kind
 const desk=ui.panel.querySelector('#freeDesk')
 desk.style.setProperty('--tone',m.color)
 for(const b of desk.querySelectorAll('[data-mode-id]'))b.setAttribute('aria-pressed',String(b.dataset.modeId===id))
 const resume=g.sport?.kind===m.kind
 const active=g.sport||g.hoops||g.race||g.job||g.push
 const label=resume?'继续对局':g.duo?.connected?'邀请好友':active?'切换比赛':'开始比赛'
 desk.querySelector('article').innerHTML='<div><b>'+m.goal+'</b><p>'+m.text+'</p></div><footer>'+
    '<span>'+I(ui.touch?'hand':'info',16)+(ui.touch?m.pad:m.keys)+'</span>'+
    '<button data-do="freeStart">'+label+(ui.touch?I('next',15):K('Enter'))+'</button></footer>'
}
export function openFree(ui,id){
 const g=ui.G
 if(!g.world||g.busy)return
 ui.pause('freeGames')
 ui.panel.innerHTML='<section id="freeDesk"><header><button data-do="backActions" aria-label="回到开放挑战">'+I('prev',18)+'挑战</button>'+
   '<h1>自由对抗</h1><span>'+g.plan.name+'校区</span><b>'+I(g.duo?.connected?'friends':'person',16)+(g.duo?.connected?'双人联机':'单人对战')+'</b>'+
   '<button data-do="close" aria-label="返回游戏">'+I('close',22)+'</button></header>'+
   '<nav>'+freeModes.map((m,i)=>{
     const k=g.catalog.records[freeRecord(g.plan.id,m.kind)]
     const cover=actionCover(m.kind)
     return '<button style="--mode:'+m.color+'" data-mode-id="'+m.kind+'" data-do="freePick:'+m.kind+'">'+
      (cover?'<img src="'+cover+'" alt="">':I(m.icon,55))+
      '<small>'+I('timer',14)+m.time+' 秒'+(m.rounds===2?' × 2':' · 4 车')+'</small>'+
      '<div><strong>'+m.name+'</strong><span>'+(k?'最长坚持 '+seconds(k/100):['收放电动车 · 轮流追逃','变身藏匿 · 扫描辨认','撞击反弹 · 动态缩圈'][i])+'</span></div>'+
      (ui.touch?'':K(i+1))+'</button>'
   }).join('')+'</nav><article></article></section>'
 pick(ui,(freeMode(id)||freeMode(g.sport?.kind)||freeMode(ui.freePick)||freeModes[0]).kind)
}
export function chooseFree(ui,action,id){
 if(ui.G.panel!=='freeGames')return
 if(action==='backActions'){ui.challenges('flag');return}
 if(action==='freePick'){pick(ui,id);return}
 if(action==='freeStart'){
    if(ui.G.sport?.kind===ui.freePick)ui.close()
    else ui.G.startSport({kind:ui.freePick})
 }
}
export function freeKey(ui,code){
 if(code==='Escape'||code==='F4'){ui.close();return}
 if(code==='Enter'){chooseFree(ui,'freeStart');return}
 if(['Backspace','Digit0','Numpad0'].includes(code)){chooseFree(ui,'backActions');return}
 const n=freeModes.indexOf(freeMode(ui.freePick))
 const step={ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1}[code]
 const i=step?(n+step+3)%3:/^(Digit|Numpad)[1-3]$/.test(code)?+code.slice(-1)-1:-1
 if(i>=0)pick(ui,freeModes[i].kind)
}
