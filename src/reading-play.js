// Two in-room activities, described at lib.buu.edu.cn/home/ServiceDetail/23559.
// The word decks are original. Tiles use bundled screenshots or a photo
// already in this browser's album. No file picker or network permission.
export const decks=[
 ['学以致用','用心良苦','苦尽甘来','来日方长','长驱直入','入木三分','分秒必争'],
 ['开卷有益','益寿延年','年富力强','强词夺理','理直气壮','壮志凌云','云开见日'],
 ['温故知新','新陈代谢','谢天谢地','地久天长','长年累月','月白风清','清风明月'],
 ['高山流水','水到渠成','成竹在胸','胸有成竹','竹报平安','安居乐业','业精于勤']
]
const extras=['学富五车','同舟共济','书香门第','乘风破浪','脚踏实地','日积月累','精益求精']
export function shuffle(a,rand=Math.random){
 const p=a.slice()
 for(let i=p.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    const q=p[i];p[i]=p[j];p[j]=q
 }
 return p
}
export function newChain(round,rand=Math.random){
 const deck=decks[round%decks.length]
 const remove=new Set(deck.map(q=>q.at(-1)))
 const decoys=shuffle(extras.filter(q=>!remove.has(q[0])),rand).slice(0,2)
 return {type:'chain',round,words:shuffle(deck.slice(1).concat(decoys),rand),line:[deck[0]],used:[],misses:0,streak:0,best:0,error:-1,over:false}
}
export function selectWord(v,id){
 if(v.over||!v.words[id]||v.used.includes(id))return false
 const k=v.words[id]
 if(k[0]!==v.line.at(-1).at(-1)){
   v.streak=0;v.misses++;v.error=id
   return false
 }
 v.used.push(id)
 v.line.push(k)
 v.best=Math.max(v.best,++v.streak)
 v.error=-1
 v.over=v.line.length===7
 return true
}
// Every deal admits a solution. Exchange any two cells and count swaps,
// optionally measuring against the exact minimum computed from cycles.
export function minSwaps(tiles){
 const seen=new Set()
 let n=0
 for(let i=0;i<tiles.length;i++){
   if(seen.has(i))continue
   let j=i
   while(!seen.has(j)){
      seen.add(j);j=tiles[j]
      if(!seen.has(j))n++
   }
 }
 return n
}
export function newTiles(source=0,rand=Math.random){
 let tiles
 for(let k=0;k<15;k++){
    tiles=shuffle(Array.from({length:12},(_,j)=>j),rand)
    if(minSwaps(tiles)>=7)break
 }
 if(minSwaps(tiles)<7)tiles=[7,10,1,0,5,4,11,9,3,8,6,2]
 return {type:'tiles',source,tiles,least:minSwaps(tiles),steps:0,picked:-1,focus:0,preview:false,over:false}
}
export function touchTile(v,i){
 if(v.over||!Number.isInteger(i)||i<0||i>=v.tiles.length)return false
 v.focus=i
 if(v.preview){v.preview=false;return false}
 if(v.picked<0||v.picked===i){
    v.picked=v.picked===i?-1:i
    return false
 }
 const cell=v.tiles[i]
 v.tiles[i]=v.tiles[v.picked];v.tiles[v.picked]=cell
 v.picked=-1;v.steps++
 v.over=v.tiles.every((q,k)=>q===k)
 return true
}

