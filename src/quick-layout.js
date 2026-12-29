// Positions are fractions of the unobstructed landscape area. Never save
// browser pixels, DOM ids or markup to the notebook.
export const combos=['113','165','124']
export const maxKeys=6
export const defaultKeys=()=>['1','2','3'].map(key=>({key}))
export function readKeys(value){
 if(!Array.isArray(value))return defaultKeys()
 const out=[]
 for(const item of value){
    const key=item?.key
    if(typeof key!=='string'||(!/^[1-9]$/.test(key)&&!combos.includes(key))||out.some(k=>k.key===key))continue
    const {x,y}=item
    out.push(Number.isFinite(x)&&x>=0&&x<=1&&Number.isFinite(y)&&y>=0&&y<=1?{key,x,y}:{key})
    if(out.length===maxKeys)break
 }
 return value.length&&!out.length?defaultKeys():out
}

// Match the four fixed buttons and the oversized thumb-stick hit area in
// touch.css. Editor and game share this geometry, even in rotated portrait.
export function keySpace(w,h,viewW,viewH){
 const b=viewH<358?43:Math.max(45,Math.min(60,viewH*.13))
 const pad=viewH<358?99:Math.max(109,Math.min(147,viewH*.31))
 const X=w-.03*viewW,Y=h-.03*viewH
 const fixed=[[.7224,.8576,.64],[2.1578,.5,.5],[.5,2.22,.5],[1.9934,1.8664,.5]]
    .map(([dx,dy,rad])=>({x:X-b*dx,y:Y-b*dy,r:b*rad}))
 const stick={x:.04*viewW+pad/2,y:h-.04*viewH-pad/2,r:.64*pad}
 const r=Math.min(b/2,Math.max(19,Math.min(w/23,h/10)))
 const map=Math.max(73,Math.min(viewH*.22,108))
 const zones=[
    [0,0,map+8,map+5], [0,0,map+viewW*.25+14,82],
    [w/2-.195*viewW,h-46,w/2+.195*viewW,h]
 ]
 return {w,h,r,b,X,Y,stick,pad,fixed,zones}
}
export function fitsKey(space,x,y,others=[]){
 const {w,h,r,fixed,stick,zones}=space
 if(x<r+1||x>w-r-1||y<r+46||y>h-r-1)return false
 for(const [l,t,right,bottom] of zones){
    if(x+r>l&&x-r<right&&y+r>t&&y-r<bottom)return false
 }
 const overlaps=p=>(x-p.x)**2+(y-p.y)**2<(r+(p.r??r)+4)**2
 return !overlaps(stick)&&!fixed.some(overlaps)&&!others.some(overlaps)
}
export function snapKey(space,x,y,others){
 const {w,h,r}=space
 x=Math.min(w-r-1,Math.max(r+1,x))
 y=Math.min(h-r-1,Math.max(r+46,y))
 if(fitsKey(space,x,y,others))return {x,y}
 // Check nearby candidates first, so a drag along the edge of a fixed
 // button can glide around it without reflowing any other buttons.
 const step=Math.max(4,r/4)
 for(let d=step;d<=Math.max(w,h);d+=step){
    let best=null,cost=Infinity
    const check=(dx,dy)=>{
       const c=dx*dx+dy*dy
       if(c>=cost||!fitsKey(space,x+dx,y+dy,others))return
       cost=c;best={x:x+dx,y:y+dy}
    }
    for(let i=-d;i<=d+.01;i+=step){
       check(i,d);check(i,-d);check(-d,i);check(d,i)
    }
    if(best)return best
 }
 return null
}
const slots=[[3.36,1.48],[2.68,3.01],[1.21,3.37],[4,2.68],[3.9,.35],[3.76,3.94]]
export function keyPositions(space,keys){
 const {X,Y,b,w,h}=space
 const positions=[]
 // Give the player's manually placed keys priority over automatic slots.
 for(const manual of [true,false])keys.forEach((k,i)=>{
    if((k.x!=null)!==manual)return
    const [dx,dy]=slots[i]
    const x=manual?k.x*w:X-dx*b,y=manual?k.y*h:Y-dy*b
    positions[i]=snapKey(space,x,y,positions.filter(Boolean))
 })
 return positions
}
