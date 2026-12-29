// Generate the offline reading copy from the same plan and door definitions as M.
import {fileURLToPath} from 'node:url'
import {writeFileSync} from 'node:fs'
import {layout} from '../tests/layout.mjs'
import {catalogFor,doorsAt} from '../src/map-index.js'
import {elevationFor} from '../src/cameras.js'
import {sourceNote,heightNote} from '../src/provenance.js'
import {CAMPUSES} from '../src/places.js'
const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const parts=['# 联大漫游 · 建筑索引','',
 '在游戏内按 M，选择「建筑」，可以用下表中的楼名或楼号搜索。按 C 航拍时，把中心圆点对准建筑，按 I 查资料。楼号是校内编号，和宿舍名中的数字可能不同。校内同名部分按校图编号或方位区分。','',
 '本表由游戏数据生成。一个条目可能是独立楼、楼翼、门厅或一段可确认的墙面。高度指游戏采用的公开值或模型估值，各建筑的屋顶、檐口和顶架标高含义不同。轮廓号便于查回原始资料，部分原图经过裁切、配准或拼接。详见[空间数据](空间数据.md)和[复原依据](复原依据.md)。','',
 '「可取景」代表有独立游戏镜头。「有影像」只说明有局部影像参照。其余墙面、侧窗、背面或远景可能仍为示意。入口指游戏交互点，不指示实际开放情况。','']
const total={entries:0,photos:0,frames:0,flat:0,doors:0}
for(let index=0;index<CAMPUSES.length;index++){
 const world=layout(index),p=world.p,game={world,plan:p}
 const items=catalogFor(game)
 const photos=items.filter(({b})=>b.photo).length
 const frames=items.filter(({b})=>elevationFor(p,b)).length
 total.entries+=items.length;total.photos+=photos;total.frames+=frames
 total.doors+=world.g.doors.length;total.flat+=items.filter(({b})=>b.flat).length
 parts.push('## '+p.name+'校区','',items.length+' 条具名记录，'+photos+' 条有影像，'+frames+' 个取景机位，'+world.g.doors.length+' 个游戏入口。','',
 '| 楼名 | 轮廓与高度 | 立面与取景 | 核对说明 |','| --- | --- | --- | --- |')
 for(const {b,title} of items){
   const door=[...new Set(doorsAt(game,b).map(d=>d.caption||d.name))]
   const tags=[b.flat?'仅平面':b.photo?'有影像':'待核',elevationFor(p,b)?'可取景':'',door.length?'可进入':''].filter(Boolean).join(' · ')
   const details=[b.measure||b.trace||(b.flat?'高度信息不足。':'外窗与墙面为程序示意。'),door.length?'游戏入口在'+door.join('、')+'。':''].filter(Boolean).join(' ')
   parts.push('| '+title+' | '+sourceNote(b)+'<br>'+heightNote(b)+' | '+tags+' | '+details+' |')
 }
 parts.push('')
 if(p.id==='bsh')parts.push('另有下沉广场餐厅入口，位于知行楼与人文馆之间。按 J 后选「去下沉广场吃饭」。','')
 if(p.id==='wgxj')parts.push('食堂和食堂东侧为同一餐厅的两个关联轮廓，使用同一个游戏入口。','')
}
writeFileSync('docs/建筑索引.md',parts.join('\n')+'\n')
console.log(total)
