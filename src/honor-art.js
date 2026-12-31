import {ico} from './icons.js'
import {gradeColors,grades,honorById,titleOf,totalMedals,repeatStars,quantity} from './honor-list.js'

// The same faceted enamel badge is used on screen and on the local PNG.
export function medal(icon,rank,size=64){
 const hue=gradeColors[rank],edge=rank?'#fffcee':'#b1c1ce'
 const mark=ico(icon,32).replace('<svg ','<svg x="24" y="20" ').replaceAll('currentColor',hue)
 let gems=''
 for(let i=0;i<5;i++){
    const x=40+(i-2)*8,y=62-Math.abs(i-2)*1.9
    gems+='<path fill="'+(i<rank?hue:'#415666')+'" d="M'+x+' '+(y-3)+'l2.7 3-2.7 3-2.7-3Z"/>'
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" class="honorSeal" viewBox="0 0 80 84" width="'+size+'" height="'+Math.round(size*1.05)+'" aria-hidden="true">'+
    '<path d="m21 44-8 36 13-7 8 10 6-33 7 33 8-10 13 7-9-36Z" fill="'+hue+'"/>'+
    '<path d="m22 48-5 26 9-5 5 6 5-27m9 0 4 27 6-6 9 5-6-26" fill="#071b31" opacity=".63"/>'+
    '<path fill="'+hue+'" d="M40 1 66 12l11 25-11 25-26 11-26-11L3 37l11-25Z"/>'+
    '<path d="M3 37 14 62l26 11 26-11 11-25-37 17Z" fill="#06152b" opacity=".32"/>'+
    '<path d="M14 12 40 1 66 12 40 17Z" fill="'+edge+'" opacity=".55"/>'+
    '<path fill="#0b2030" stroke="'+edge+'" stroke-width="1.1" d="M40 6 62 15 72 37 62 59 40 68 18 59 8 37 18 15Z"/>'+
    '<circle cx="40" cy="36.5" r="21.7" fill="'+hue+'" fill-opacity=".12" stroke="'+hue+'" stroke-opacity=".42"/>'+
    '<path stroke="'+hue+'" stroke-width="2" stroke-linecap="round" fill="none" d="M18 31l5-11 11-5m12 0 10 5 6 11"/>'+
    mark+gems+'</svg>'
}
export function insignia(a){
 const m=honorById.get(a.worn),rank=m?a.rank(m.id):0
 if(!m||!rank)return {title:'校园漫游者',icon:'brand',rank:1,color:'#80e3d5',grade:'初始称号',default:true}
 const stars=repeatStars(m,a.value(m.id))
 return {title:titleOf(m,rank),icon:m.icon,rank,color:gradeColors[rank],grade:grades[rank]+(stars?' · '+stars+'★':'')}
}
function load(src){
 return new Promise((yes,no)=>{
    const im=new Image()
    im.onload=()=>yes(im);im.onerror=no;im.src=src
 })
}
function label(ctx,text,x,y,size,color,align='left',max=1200,weight=700,latin=false){
 ctx.fillStyle=color;ctx.textAlign=align
 ctx.font=weight+' '+size+'px '+(latin?'Consolas, monospace':'"Microsoft YaHei UI", "PingFang SC", sans-serif')
 ctx.fillText(text,x,y,max)
}
function polygon(ctx,points,fill){
 ctx.beginPath()
 for(const [x,y] of points)ctx.lineTo(x,y)
 ctx.closePath();ctx.fillStyle=fill;ctx.fill()
}
// Render solely from bundled campus art and a whitelist of aggregate numbers.
// The scene, photo album, nickname, portrait, location and room are never read.
export async function awardCard(a){
 const {title,icon,rank,color,grade}=insignia(a)
 const svg='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(medal(icon,rank,500))
 const [medalImage,bg]=await Promise.all([load(svg),window.PLACES?.[0]?load(window.PLACES[0]).catch(()=>null):null])
 const card=document.createElement('canvas')
 card.width=1440;card.height=840
 const c=card.getContext('2d')
 c.fillStyle='#081c2c';c.fillRect(0,0,1440,840)
 if(bg){
    const scale=Math.max(1440/bg.width,840/bg.height)
    c.drawImage(bg,(1440-bg.width*scale)/2,(840-bg.height*scale)/2,bg.width*scale,bg.height*scale)
 }
 const wash=c.createLinearGradient(80,200,1392,550)
 wash.addColorStop(0,'#071c2dfc');wash.addColorStop(.48,'#0a2238df');wash.addColorStop(1,'#0d3b4b66')
 c.fillStyle=wash;c.fillRect(0,0,1440,840)
 polygon(c,[[0,606],[850,606],[1440,436],[1440,840],[0,840]],'#081c2cf6')
 polygon(c,[[0,589],[840,589],[1440,417],[1440,424],[840,596],[0,596]],color)
 for(let i=0;i<4;i++){
    c.beginPath();c.arc(1108,320,226+i*24,-2.39,2.55)
    c.strokeStyle=color+(i===0?'9d':'52');c.lineWidth=i===0?3:1.8;c.stroke()
 }
 for(let i=0;i<12;i++){
    const x=91+i*18
    polygon(c,[[x,84],[x+11,84],[x+1,106],[x-10,106]],i<5?color:'#f2fbff40')
 }
 label(c,'ROAM BUU   /   2.2',326,106,30,'#effbff','left',650,700,true)
 label(c,'联大漫游    /    校园荣誉卡',84,193,35,'#d1e9f2')
 label(c,title,79,340,102,'#ffffff','left',770,900)
 const worn=honorById.get(a.worn)
 label(c,worn?grade+'   /   '+quantity(worn,a.value(worn.id)):grade,87,419,40,color,'left',730)
 label(c,'已获得 '+a.medals+' / '+totalMedals+' 枚奖章',89,533,36,'#effbff')
 c.drawImage(medalImage,921,116,374,393)
 const stats=[['sites','到访校区'],['stamps','地标印章'],['stars','挑战星级'],['duo','好友对局'],['days','全勤天数']]
 stats.forEach(([id,name],i)=>{
    const x=184+i*268
    if(i){c.fillStyle='#d8edff36';c.fillRect(x-134,665,2,100)}
    label(c,a.value(id).toLocaleString('zh-CN'),x,710,60,'#f1fcff','center',223,700,true)
    label(c,name,x,765,28,'#b2cddc','center',238,600)
 })
 return card.toDataURL('image/png')
}
