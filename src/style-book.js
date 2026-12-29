// Only these numeric choices can travel to another player. A portrait belongs
// to this browser, outside the passport, multiplayer data and preset slots.
export const atlasKey='roam-buu-style-1',portraitKey='roam-buu-face-1'
export const paints=[0x1653a6,0xbd4830,0x215c55,0x3a3648,0x966c37,0x61759e,0x0dab9c,0xf2b628,0xe574ac,0xe4ede6,0x202732,0xef6330]
export const darks=[0x263041,0x456685,0x24342a,0x4d395a,0x896a46,0x51555b,0x151823,0xd3c6b2,0x65868b,0x7c3e3d]
export const faces=[0xe5ae8b,0xf4c8af,0xd99571,0xc18160,0xa56b48,0x774932,0x51342c,0xf2bc92]
export const hairs=[0x201d1b,0x59322a,0xa66e38,0x3e354e,0xbcbcaf,0x8a3c4d,0x24515b,0x15171e]
export const shoes=[0xf1eee3,0x161d27,0x7392bc,0x008677,0xb64138,0xf7b242,0x994a88,0x4b493f]
export const eyeColors=[0x62402b,0x202122,0x89683e,0x42685b,0x467598,0x65507c]
export const rides=['bicycle','scooter','car']
export const kits={
 bicycle:['校园通勤','公路破风','林道越野','城市邮差'],
 scooter:['轻便踏板','复古巡游','外送快线','双灯街跑'],
 car:['城市两厢','赛道套件','远行旅行车','拉力越野']
}
export const vehicleNames={bicycle:'自行车',scooter:'电动车',car:'汽车'}
export const gearOptions={cut:['碎发','马尾','短寸','双丸子','侧分'],glasses:['无','细框','墨镜'],cap:['无','棒球帽','毛线帽','耳机'],
 top:['棒球衫','连帽卫衣','运动短袖','骑行夹克'],pants:['工装裤','运动裤','五分裤'],bag:['书包','轻装','斜挎包']}
export const sliders={width:'脸宽',jaw:'下颌',length:'脸长',eyes:'眼睛大小',gap:'眼距',brow:'眉形',nose:'鼻梁',mouth:'嘴宽',smile:'嘴角'}
export const liveries=['原色','双线','竞赛格','脉冲']
export const bodyKeys={skin:faces,hair:hairs,iris:eyeColors,shirt:paints,sleeve:paints,denim:darks,shoe:shoes,...gearOptions}
export const series=[
 {name:'校队蓝',shirt:0,sleeve:9,denim:0,shoe:0,bag:0,top:0,pants:0},
 {name:'薄荷街头',shirt:6,sleeve:6,denim:6,shoe:3,bag:2,top:1,pants:0},
 {name:'田径社',shirt:9,sleeve:1,denim:1,shoe:4,bag:1,top:2,pants:2},
 {name:'夜骑',shirt:10,sleeve:7,denim:6,shoe:5,bag:1,top:3,pants:1},
 {name:'落日紫',shirt:5,sleeve:8,denim:3,shoe:6,bag:0,top:1,pants:1}
]
export const garagePacks=[
 {name:'薄荷白',paint:6,trim:9,stripe:1},
 {name:'赤焰',paint:1,trim:7,stripe:2},
 {name:'赛博紫',paint:5,trim:8,stripe:3},
 {name:'黑金',paint:10,trim:7,stripe:1},
 {name:'青花蓝',paint:9,trim:0,stripe:2}
]
const int=(n,l,hi,fallback=0)=>Number.isInteger(n)&&n>=l&&n<=hi?n:fallback
export function rideStyle(raw){
 return {kit:int(raw?.kit,0,3),paint:int(raw?.paint,-1,paints.length-1,-1),trim:int(raw?.trim,0,paints.length-1,7),stripe:int(raw?.stripe,0,liveries.length-1)}
}
export function styleOf(raw,look=0){
 const n=int(look,0,5),d={...series[0],shirt:n,cut:n%2,frame:n%2},s={frame:int(raw?.frame,0,1,d.frame)}
 for(const [key,list] of Object.entries(bodyKeys))s[key]=int(raw?.[key],0,list.length-1,d[key]||0)
 for(const key of Object.keys(sliders))s[key]=int(raw?.[key],-10,10)
 for(const kind of rides)s[kind]=rideStyle(raw?.[kind])
 return s
}
export function loadStyle(look){
 try{return styleOf(JSON.parse(localStorage.getItem(atlasKey)),look)}catch{return styleOf(null,look)}
}
const favoritesKey='roam-buu-closet-1'
export function savedLooks(){
 let list
 try{list=JSON.parse(localStorage.getItem(favoritesKey))}catch{}
 return Array.from({length:3},(_,i)=>Array.isArray(list)&&list[i]&&typeof list[i]==='object'?styleOf(list[i]):null)
}
export function saveLook(index,value){
 if(!Number.isInteger(index)||index<0||index>2)return false
 const list=savedLooks()
 list[index]=styleOf(value)
 try{localStorage.setItem(favoritesKey,JSON.stringify(list));return true}catch{return false}
}
export function portraitData(){
 try{
   const p=localStorage.getItem(portraitKey)
   if(p&&p.length<320000&&p.startsWith('data:image/jpeg;base64,'))return p
 }catch{}
 return ''
}
export function storeStyle(value,portrait){
 const data=styleOf(value)
 try{
   if(portrait&&portrait.length<320000&&portrait.startsWith('data:image/jpeg;base64,'))localStorage.setItem(portraitKey,portrait)
   else localStorage.removeItem(portraitKey)
   localStorage.setItem(atlasKey,JSON.stringify(data))
   return true
 }catch{return false}
}
export const colorCSS=color=>'#'+color.toString(16).padStart(6,'0')
export const shade=(c,t=.74)=>(((c>>16)*t|0)<<16)|(((c>>8&255)*t|0)<<8)|((c&255)*t|0)
