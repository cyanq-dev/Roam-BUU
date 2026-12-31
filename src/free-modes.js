// Free play has its own records. The existing 96-star passport is unchanged.
export const freeModes=[
 {kind:'chase',name:'校园追逐战',icon:'scooter',color:'#4de7cb',time:40,rounds:2,goal:'两轮换边，逃脱时间长的一方胜',
  text:'电动车起步，急转弯前先刹车。可以收车抄小路，再到开阔处上车。追击者贴近对手半秒就能抓住对方。',
  keys:'WASD 移动　E 收放车　Q 冲刺　空格刹车　Shift 跑',pad:'摇杆移动 · 收放车 · 闪电冲刺 · 刹车急转'},
 {kind:'hide',name:'校园躲猫猫',icon:'parcel',color:'#ffd576',time:45,rounds:2,goal:'轮流伪装和搜寻，比谁藏得久',
  text:'先用 12 秒找藏身处。路锥、纸箱、垃圾桶都能伪装，移动会现形。搜寻者可扫描方向，靠近后辨认目标。',
  keys:'WASD 移动　Shift 跑　E 伪装 / 辨认　空格诱饵 / 扫描',pad:'外推摇杆跑 · 伪装或辨认 · 留下诱饵或扫描'},
 {kind:'derby',name:'车辆生存赛',icon:'car',color:'#ff966f',time:75,rounds:1,goal:'四车同场，在缩小的安全圈内坚持到最后',
  text:'用车头撞对手的侧面，避免出圈掉耐久。短暂护盾能扛住撞击。淘汰后按生存时间排名，终场比剩余耐久。',
  keys:'W / S 油门倒车　A / D 转向　E 护盾　空格刹车　Shift 漂移',pad:'摇杆转向和前后 · 护盾挡撞击 · 刹车 · 漂移'}
]
export const freeMode=kind=>freeModes.find(m=>m.kind===kind)
export const freeRecord=(id,kind)=>id+':free:'+kind
export const seconds=n=>n.toFixed(1)+' 秒'
export const recordTime=(g,kind,n)=>{
 const r=g.catalog.records,k=freeRecord(g.plan.id,kind),value=Math.round(n*100)
 if(value>(r[k]||0)){r[k]=value;g.book.save();return true}
 return false
}
