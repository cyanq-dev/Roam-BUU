// In-game photography locations, not survey observations. Each line holds
// [title, treeX, treeZ, lensX, lensZ, vertical field of view].
export const compositions={
 bsh:[
   ["海棠广场 · 花窗",305.32,339.16,305.32,348.26,46],
   ["北院 · 草坪疏影",268.4,119.2,275.74,133.19,51],
   ["青春广场 · 列树",59,291.8,67.46,307.92,51],
   ["南门 · 双松",312.69,439.26,307.29,461.19,51],
   ["食堂 · 球场边",393.8,220.5,387.89,244.48,43],
   ["海棠广场 · 白花",317.86,333.93,320.04,342.76,50],
 ],
 xyl:[
   ["图书馆 · 廊架",63.68,107.71,55.16,98.09,51],
   ["图书馆 · 窗边",21.7,86.5,26.99,107.98,51],
   ["文理剧场 · 旗影",115.46,120.41,132.85,127.01,51],
   ["图书馆 · 石旁",73.95,103.71,79.35,114.01,51],
   ["教学楼 · 树荫",103.52,139.2,118.19,149.33,51],
   ["南门 · 远街",88.5,167.7,75.95,166.18,51],
 ],
 wgxj:[
   ["实训基地 · 春色",125.92,28.99,120.08,5.31,51],
   ["实验楼 · 转角",20.3,81.2,20.3,90.3,45],
   ["双球场 · 绿茵",110.09,32.26,121.9,33.69,59],
   ["实验楼 · 晴空",19.4,94.9,30.18,102.34,59],
   ["双球场 · 长椅",107.46,63.65,113.27,52.58,43],
   ["教学办公楼 · 小路",152.2,91.2,162,87.48,59],
 ],
 hljq:[
   ["图书馆 · 金秋",56.95,92.64,44.63,106.55,51],
   ["教学楼 · 绿廊",44,76.9,40.98,89.17,51],
   ["滨河步道 · 水色",128.98,181.82,117.97,169.39,51],
   ["图书馆 · 常青",43.17,93.09,35.89,106.97,59],
   ["南门 · 蓝窗",72.93,142.5,72.93,128.99,43],
   ["图书馆 · 银杏",100.13,92.64,104.56,110.61,59],
 ],
 ft:[
   ["南院 · 垂柳",89.71,340.42,79.33,333.26,51],
   ["北院 · 红墙",173.1,56.4,164.29,73.19,51],
   ["南院 · 花影",108.54,471.81,106.27,481.02,51],
   ["综合楼 · 银杏",48.08,228.01,57.35,238.47,51],
   ["北院 · 窗前",126.3,71.9,119.69,84.49,51],
   ["教学楼 · 白花",124.85,430.39,117.88,438.26,51],
 ],
 gtbl:[
   ["综合楼 · 柳荫",48.24,57.91,38.67,64.52,51],
   ["四联球场 · 篮架",73.19,139.97,58.33,129.71,51],
   ["四联球场 · 绿篱",56.4,148.8,58.59,139.9,59],
   ["食堂 · 跑道边",11.31,107.76,11.31,94.59,59],
   ["实验楼 · 柳影",36.84,57.91,36.84,69.54,51],
   ["实验楼 · 窗格",65.57,41.06,50.38,42.91,51],
 ],
 phy:[
   ["北操场 · 银杏",89.31,106.4,74.87,108.15,51],
   ["体育馆 · 草坪",24.7,166.6,18,153.84,59],
   ["科技楼 · 松影",56.98,41.52,65.36,57.49,51],
   ["综合楼 · 绿篱",87,268.1,74.43,282.29,51],
   ["科技楼 · 金叶",91.17,43.75,82.05,61.12,51],
   ["综合楼 · 长街",141.1,282.7,131.69,281.56,51],
 ],
 by:[
   ["食堂 · 红雕塑",139.58,142.39,128.82,154.53,59],
   ["北教学区 · 彩墙",105.7,69.4,101,88.48,59],
   ["北教学区 · 红楼",25.3,44.5,38.54,39.48,51],
   ["咖啡馆 · 栏边",66.4,246.3,56.85,228.11,51],
   ["报告厅 · 草坪",211.6,228.2,217.04,238.56,51],
   ["北区跑道 · 列树",32.49,154.3,36.46,170.42,59],
 ],
}

export const groveKey=id=>id+':grove:best'
export const groveTime=75
export const groveMax=300+groveTime
const rad=Math.PI/180
export function findShots(world){
 const {p,space,crashes}=world
 const stopped=new Set()
 for(const b of space.blocks)if(b.tag==='tree'&&(b.broken||crashes.plots.growing.has(b)))stopped.add(b.treeIndex)
 const out=[]
 for(const [name,x,z,cx,cz,fov] of compositions[p.id]){
    const index=p.planted.findIndex(t=>Math.hypot(t.x-x,t.z-z)<.012)
    if(index<0||stopped.has(index))continue
    const tree=p.planted[index]
    const pos={x:cx,y:2.38,z:cz},height=tree.actual.height*.53
    const d=Math.hypot(tree.x-cx,tree.z-cz)
    if(space.occupied(pos,.56)||space.probe(pos,{x,z,y:height},.18,true)<1-1.22/d)continue
    out.push({name,index,pos,fov,d,dy:height-pos.y,bearing:Math.atan2(tree.x-cx,cz-tree.z)})
 }
 return out
}

// Place the subject on a third of the real camera frame. A portrait display
// rotated in CSS has the same virtual axes as a landscape WebGL viewport.
export function composition(shot,i,aspect){
 const dx=[0,-1,1][i]*Math.min(.15,.265/aspect)
 const ratio=shot.dy/shot.d,tan=2*dx*aspect*Math.tan(shot.fov*rad/2)
 const offset=Math.asin(tan*Math.hypot(1,ratio)/Math.hypot(1,tan))
 const yaw=shot.bearing-offset,pitch=Math.atan2(-ratio,Math.cos(offset))
 return {x:.5+dx,y:.5,yaw,pitch,fov:shot.fov}
}

// Project the real crown, including yaw wrap and the rear hemisphere. A
// subject behind the camera cannot earn points for a mirrored projection.
export function checkFrame(shot,i,aspect,yaw,pitch,fov){
 const ideal=composition(shot,i,aspect)
 const a=shot.bearing-yaw,z=shot.d*Math.cos(a),x=shot.d*Math.sin(a)
 const depth=z*Math.cos(pitch)-shot.dy*Math.sin(pitch)
 const up=z*Math.sin(pitch)+shot.dy*Math.cos(pitch)
 const unit=Math.max(.01,depth)*2*Math.tan(fov*rad/2)
 let px=.5+x/(aspect*unit),py=.5-up/unit
 if(depth<=0){
    px=x<0?-1:2
    py=.5+Math.max(-.33,Math.min(.33,ideal.pitch-pitch))
 }
 const error=Math.hypot((px-ideal.x)*aspect,py-ideal.y)
 const diff=fov-ideal.fov
 const aim=depth>0&&error<=.087,zoom=Math.abs(diff)<=4
 return {ideal,px,py,error,diff,aim,zoom,ready:aim&&zoom,
    points:aim&&zoom?Math.round(100-180*error-2*Math.abs(diff)):0}
}
