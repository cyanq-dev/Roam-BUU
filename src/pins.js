// Reserve the north marker, zoom buttons, legend and the player before placing pins.
// A compact spiral resolves clusters. Each button has its own label hit region.
export function layoutPins(locations,selection,project,hero,w,h){
 const rects=[{x:hero.x,y:hero.z,w:29,h:31},{x:w-126,y:h-23,w:252,h:45},{x:w-37,y:94,w:64,h:186},
    {x:30,y:30,w:46,h:64},{x:57,y:h-20,w:113,h:44}]
 const hit=(q,a)=>Math.abs(q.x-a.x)<(q.w+a.w)/2+2&&Math.abs(q.y-a.y)<(q.h+a.h)/2+2
 const within=q=>q.x>=q.w/2+5&&q.y>=q.h/2+5&&q.x<w-q.w/2-5&&q.y<h-q.h/2-5
 const available=q=>within(q)&&!rects.some(a=>hit(q,a))
 const points=[]
 for(const stop of [selection,...locations.filter(s=>s!==selection)]){
    if(!stop)continue
    const {x,z:y}=project(stop),focus=stop===selection
    if(x< -9||y< -9||x>w+9||y>h+9)continue
    const size=focus?26:19
    let q={x,y,w:size,h:size}
    if(!available(q)){
       let ok=false
       for(let rad=4;rad<=78&&!ok;rad+=3.75)for(let k=0;k<24;k++){
          const a=k*Math.PI/12
          q.x=x+Math.cos(a)*rad
          q.y=y+Math.sin(a)*rad
          if(available(q)){ok=true;break}
       }
       if(!ok)continue
    }
    rects.push(q)
    points.push({...q,origin:{x,z:y},focus,stop})
 }
 for(const pt of points){
    const font=pt.focus?14:12
    const label={x:0,y:0,w:pt.stop.name.length*font+4,h:font+3}
    const gap=pt.w*.5+4,l=label.w*.5
    const offsets=[[0,-gap-8],[gap+l,0],[-gap-l,0],[0,gap+8],[l,-gap-9],[-l,-gap-9],[l,gap+9],[-l,gap+9],
       [gap+l,-14],[-gap-l,-14],[gap+l,14],[-gap-l,14],[0,-gap-23],[0,gap+23]]
    for(const [dx,dy] of offsets){
       label.x=pt.x+dx;label.y=pt.y+dy
       if(!available(label))continue
       rects.push(label)
       pt.label=label;break
    }
 }
 return {points,reserve(x,y,width,height){
   const q={x,y,w:width,h:height}
   if(available(q)){rects.push(q);return true}
   return false
 }}
}
export function findPin(list,x,y){
 let best=14,choice=null
 for(const pin of list){
   const d=Math.hypot(pin.x-x,pin.y-y)
   if(d<best){best=d;choice=pin}
 }
 if(choice)return choice
 return list.find(({label:q})=>q&&Math.abs(x-q.x)<q.w/2+1&&Math.abs(y-q.y)<q.h/2+1)
}
