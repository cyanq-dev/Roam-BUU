import {keycap as K,ico as I} from './icons.js'

// A directory selects a documented destination, without inventing connecting
// staircases or claiming an exact circulation plan. Each page is an activity.
export const lists={
 humanities:{
   name:'北四环　 /　 人文馆',
   note:'三层相通。地上各层用途据图书馆馆藏布局，中庭参照影像推算，书架和座位为游戏布置。这里的快速前往不会预约真实座位。',
   cards:[
     ['1 层','中庭与服务台','借阅校园读本，参观新书展台','library','lobby',.39,23.779,-.079,0],
     ['1 层','藏书阁','走进格门，向西侧可找到折返楼梯','library','rare',7.137,8.797,1.417,0],
     ['2 层','临窗阅览区','分隔长桌，靠近空座按 E 坐下','library','window',-4.278,20.206,2.386,5.617],
     ['2 层','自习区与电子阅览','靠近自习桌入座，按 I 开关阅读灯','library','desk',-12.754,8.698,-.928,5.617],
     ['2 层','语言、文学与历史地理','沿书架找到单人自习间，靠近玻璃门按 E','library','booth',9.237,-2.364,.017,5.617],
     ['3 层','社科开架区','沿书架按 E，换一本游戏短篇','library','shelves',-2.865,-2.035,-1.449,12.109],
     ['3 层','中庭观景','按 P 伸出镜头，俯看二层长桌和一层入口','library','view',-6.022,3.704,2.924,12.109]
   ]
 },
 special:{
   name:'蒲黄榆　 /　 综合楼',
   note:'三个阅览室的门牌与馆藏据图书馆蒲黄榆分部。210 教室据学院讲座照片。报告厅借鉴学院多功能厅的舞台样式，两个厅是否为同一处待核。室内布局与互动为游戏示意。',
   cards:[
     ['1 层','110　明文图书阅览室','普通图书、大字本与本校教师著作','library','general'],
     ['2 层','204　期刊报纸阅览室','专业期刊、报纸和装订过刊','library','news'],
     ['3 层','304　盲文阅览室','医学、音乐和文学读物 · 体验六点排列','library','braille'],
     ['1 层','报告厅','登台、灯光与谢幕','hall','specialHall'],
     ['2 层','210　阶梯教室','综合楼讲座教室 · 黑板书写与课堂答题','class','exercise210']
   ]
 },
 robot:{
   name:'工体北路　 /　 综合楼',
   note:'二、三层按图书馆公开示意图排布。六层按场地照片及 14 × 9 米中型场布置，室内外围尺寸为游戏示意。',
   cards:[
     ['2 层','综 206　借阅厅','借书服务台、开放书库与自习座位','library','lending2'],
     ['3 层','科技阅览室与期刊阅览室','综 305、303、308 与 304 学术中心','library','reading3'],
     ['6 层','机器人足球场','场边调试 · K1 / T2 · 3 对 3、5 对 5 与点球','hall','hall6']
   ]
 },
 environment:{
    name:'垡头　 /　 北院综合楼',
    note:'综合楼二层阅览室见学校复试安排。馆藏分区依图书馆指引。一层密集书库为闭架。实训内容和家具布局为游戏示意。',
    cards:[
       ['二层','期刊阅览室','报刊、艺术图书和科研用书','library','news'],
       ['三层','自然科学书库','自然科学类图书','library','natural'],
       ['四层','社会科学书库','人文社科类图书','library','social'],
       ['五层','语言文学书库','语言和文学读物','library','fiction'],
       ['六层','综合阅览室','考研自习区','library','study'],
       ['实训','课堂练习','在黑板上写字或参加小测','class','exercise']
    ]
 },
 teacher:{
   name:'外馆斜街　 /　 2 号教学办公楼',
   note:'馆藏分布按图书馆楼层指引。学校报道两类教室在 9、10 层，未明确每间教室的门牌。通道和室内布局为游戏示意。',
   cards:[
    ['3 层','2309　综合阅览室','新书、文学读本与综合阅览','library','general'],
    ['4 层','2415　报刊阅览室','报刊与社科资料','library','news'],
    ['5 层','2517　电子阅览室','多媒体查阅与研习','library','terminal'],
    ['9–10 层','微格教室','六边形灯、电子板书与随堂小测','class','micro'],
    ['9–10 层','智慧教室','分组研讨、板书与随堂小测','class','smart']
   ]
 },
 arts:{
   name:'学院路　 /　 图书馆',
   note:'分区据学院路分部书架位导航。家具和读本为游戏演示，每层仅展示部分阅览区。',
   cards:[
    ['1 层','新书阅览区','黄色书架 · 近一年入藏新书','library','newBooks'],
    ['2 层','南北书库','北侧为 G、J、T、V、Z 类，南侧为其余类别','library','types'],
    ['3 层','特藏区域','北京学、三山五园等专题','library','archive']
   ]
 }
}
export function browse(ui,d){
 const q=lists[d.directory]
 if(!q)return
 ui.place=d
 ui.pause('lesson')
 ui.panel.innerHTML=`<div class="lessonCard directory">
   <button data-do="close" class="lessonClose" title="关闭" aria-label="关闭">${I('close',22)}</button>
   <div class="lessonTop">${q.name}</div>
   <h2>选择目的地</h2>
   <div class="directoryRows">${q.cards.map(([level,title,desc],i)=>`<button data-do="roomChoice:${i}" class="${ui.G.room?.door.page===i?'here':''}"><b>${level}</b><span><strong>${title}</strong><small>${desc}</small></span>${K(i+1)}</button>`).join('')}</div>
   <p>${q.note}</p><div class="lessonFoot">${ui.G.room?'<button data-do="roomExit">返回室外</button>':'<button data-do="close">取消</button>'}<span>${K('1–'+q.cards.length)} 前往　 ${K('Esc')} 返回</span></div>
 </div>`
}
export function selectRoom(ui,i){
 if(ui.G.panel!=='lesson'||!ui.panel.querySelector('.directory'))return
 const d=ui.place,q=lists[d.directory],item=q.cards[i]
 if(!item)return
 ui.close()
 if(d.directory==='humanities'&&ui.G.room?.doorDirectory==='humanities'){
    const g=ui.G,[level,title,,,,x,z,yaw,y]=item
    g.life.cancel()
    const pt=g.space.place({x,z,y:y+.061},.347)
    Object.assign(g.player,{x:pt.x,z:pt.z,y:g.space.floor(pt.x,pt.z,y),yaw,vx:0,vy:0,vz:0,speed:0,grounded:true,duck:false})
    g.room.door.page=i
    g.cam.yaw=yaw;g.cam.pitch=i===6?.1143:.057
    g.syncPlayer(.02);g.updateCamera(.05)
    g.note(level+' · '+title,item[2],'book')
    g.resetKeys()
    return
 }
 const [level,title,,kind,area]=item
 ui.G.enterSpace({...d,kind,level,title,area,page:i})
}
