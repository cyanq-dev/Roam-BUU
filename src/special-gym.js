import * as T from 'three'
import {HALF} from './math.js'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {cooling} from './facades.js'
import {shrub} from './shrub.js'

const wall=0xf1dfba,red=0x972f22,dark=0x292b32,frame=0x485059,steel=0xbec1bf,white=0xf1eeea
function opening(g,u,y,w,h,glazing=0x3b5162,sections=2,z=0){
 g.box(u,y,z+.044,w+.053,h+.053,.101,0x997856,'wall')
 g.box(u,y,z+.105,w,h,.067,dark,'solid',0,false)
 g.box(u,y,z+.152,w-.094,h-.127,.033,glazing,'glass',0,false)
 for(let j=1;j<sections;j++)g.box(u+(j/sections-.5)*w,y,z+.173,.047,h,.047,frame)
 if(h>1.121)g.box(u,y+h*.233,z+.173,w,.067,.048,frame)
}
function apron(g,b){
 const {h,lip,n,d,half}=b.stairs,start=9.19,end=16.059
 const a=b.access.d
 g.mark(12.628,1.521,14.197,4.029)
 g.box((start+end)*.5,h*.5,.59,end-start,h,1.18,0xb5a89c,'stone')
 g.box(10.518,h*.5,1.344,2.662,h,.459,0xbeb09b,'stone')
 g.box(12.624,h+.026,.591,end-start,.052,lip,0xdbd7ce,'pave')
 g.box(10.518,h+.023,1.362,2.662,.052,.397,0xdbd7ce,'pave')
 const run=(d-lip)/n
 for(let j=0;j<n;j++){
    const v=h*(n-j)/n,z=lip+(j+.5)*run
    g.box(13.952,v*.5,z,half*2,v,run+.004,0xb6a18c,'stone')
    g.box(13.952,v+.029,z,half*2+.02,.047,run+.025,0xe6dfd3,'pave')
 }
 g.at(start,.802,-HALF,()=>{
    g.slopeBox(0,h*.5-.007,a*.5,1.568,.114,a,-h,0xbcb7ad)
    g.incline(0,a*.5,1.57,a,h+.056,.056,0xe8dcd0,'pave')
    for(let j=0;j<24;j++){
       const step=a/24,y=h*(1-(j+1)/24)
       g.box(0,y*.5,(j+.5)*step,1.54,y+.022,step+.012,0xad9e8a,'stone')
    }
 })
 for(const y of [.207,.682,.967]){
    g.beam(start-a,y,1.581,start,y+h,1.581,.032,steel,'trim')
    g.beam(start,y+h,1.581,11.827,y+h,1.581,.032,steel,'trim')
 }
 for(let j=0;j<=66;j++){
    const u=start-a+j*(a+2.634)/66,base=h*Math.min(1,j*(a+2.634)/(66*a))
    g.pole(u,base+.548,1.581,j%6===0?.031:.017,j%6===0?.928:.491,0xa2a39e,'trim')
 }
 g.block(5.396,1.581,12.87,.097,1.48,'rail')
 g.block(7.724,.687,17.042,1.496,1.195,'noDrive')
 for(const [u,w] of [[10.469,2.447],[14.633,2.597]]){
    opening(g,u,1.949,w,2.922,0x374a51,3)
    for(const s of [-1,1]){
       g.box(u+s*.49,1.692,.221,.923,2.243,.091,frame)
       g.box(u+s*.49,1.707,.273,.783,1.974,.039,0x536571,'glass',0,false)
       g.box(u+s*.114,1.731,.333,.034,.622,.073,steel,'trim')
       g.box(u+s*.49,1.538,.305,.826,.087,.022,red)
    }
    g.doors.push({...g.point(u,.804),floor:h+.061,kind:'canteen',caption:'3 号楼 · 一层食堂',name:b.name,angle:g.origin.angle,yaw:-g.origin.angle})
 }
}
function sideStair(g){
 // The upper landing is screened off in the source. No invented doorway.
 g.box(22.864,1.452,.816,2.831,2.892,1.63,dark)
 for(let j=0;j<16;j++){
    const y=.212+j*.179,z=5.257-j*.237
    g.box(22.864,y,z,2.238,.079,.252,0x695042)
    for(const s of [-1,1])if(j%3===0)g.pole(22.864+s*1.136,y+.537,z,.033,1.064,steel)
 }
 for(const s of [-1,1]){
    const x=22.864+1.136*s
    for(const h of [.135,.651,1.217,3.252])g.beam(x,h,5.42,x,h+2.89,1.641,.048,frame)
    for(let j=0;j<5;j++)g.pole(x,1.68+j*.717,5.252-j*.907,.043,3.184,frame)
    g.pole(x,4.229,.543,.061,2.34,frame)
 }
 g.slopeBox(22.864,4.688,3.44,2.321,.07,3.888,-2.917,0x638493,'glass')
 g.block(22.864,2.583,2.403,5.54,5.737,'staircase')
}
function signpost(g,x,z){
 g.pole(x,1.929,z,.09,3.822,0xebebe4)
 g.box(x,3.892,z,.553,.392,.422,0xe8e6e3)
 g.sign('特 教',x,3.89,z+.226,.397,.164,{color:'#294870'})
 for(const [i,label] of ['学生第一宿舍楼　→','←　食堂　体育馆','←　综合楼　实验楼'].entries()){
    const dir=i?-1:1
    g.at(x,z,dir*.247,()=>{
       g.box(1.268*dir,3.579-.437*i,0,2.369,.4,.093,0x205ca4)
       g.sign(label,1.268*dir,3.581-.437*i,.055,2.122,.238)
    })
 }
 g.block(x,z,.228,.232,3.718,'post')
}
export function canteenGym(g,b){
 const edge=perimeter(b.ring),a=b.corner,h=14.025
 mass(g,b.ring,0,h,wall,0xbdb9a9)
 obstacle(g,b.ring,h)
 g.at(a.x,a.z,a.angle,()=>{
    const d=edge[0].len
    g.box(.612,7.763,.057,.748,.78,.093,0xf4f1dc)
    g.sign('3',.614,7.837,.112,.337,.478,{color:'#24598c',font:'latin'})
    g.sign('食堂　体育馆',.615,7.452,.113,.713,.156,{bg:'#204d84'})
    for(const y of [8.437,5.87,h-.055])g.box(d/2,y,.021,d,.123,.071,red)
    const triangle=new T.Shape()
    triangle.moveTo(-4.384,0);triangle.lineTo(-4.384,.467);triangle.lineTo(-4.123,.467)
    triangle.lineTo(-4.123,.787);triangle.lineTo(0,3.06);triangle.lineTo(4.123,.787)
    triangle.lineTo(4.123,.467);triangle.lineTo(4.384,.467);triangle.lineTo(4.384,0);triangle.closePath()
    const shape=g.own(new T.ExtrudeGeometry(triangle,{depth:1.632,bevelEnabled:false}))
    g.shape(shape,12.64,h,-1.591,1,1,1,wall,'wall')
    for(const s of [-1,1]){
       g.beam(12.64,h+3.06,.073,12.64+s*4.123,h+.787,.073,.078,red)
       g.beam(12.64+s*4.123,h+.791,.073,12.64+s*4.123,h+.457,.073,.076,red)
       g.beam(12.64+s*4.123,h+.459,.073,12.64+s*4.381,h+.459,.073,.076,red)
       g.beam(12.64+s*4.381,h+.461,.073,12.64+s*4.381,h-.022,.073,.078,red)
    }
    // Main roof step over the high windows on the long side.
    g.box(d/2,(h+b.height)*.5,-25.344,d,b.height-h,37.073,wall,'wall')
    g.box(d/2,h+2.516,-6.74,d,.161,.143,red)
    for(const s of [-1,1])g.box((s+1)*d/2,h+2.516,-25.338,.158,.138,37.157,red)
    g.box(12.436,10.587,.422,3.047,2.451,.831,0xcab598)
    opening(g,12.467,10.578,2.972,2.086,0x2e3b49,3,.816)
    for(const [u,w,wy] of [[2.294,1.433,1.791],[4.862,1.424,1.79],[20.711,.775,2.14],[23.162,.737,2.08]])opening(g,u,11.043,w,wy)
    for(const u of [2.688,5.292,7.732])opening(g,u,7.07,1.12,.816)
    for(const u of [10.7,14.719,18.271])opening(g,u,6.588,.59,1.742,0x496077,1)
    for(const u of [7.711,20.688]){
       g.box(u,5.896,.438,1.563,.994,.888,0xe6e6de)
       for(let i=0;i<8;i++)g.box(u,5.536+.101*i,.893,1.424,.023,.016,0x687273)
    }
    cooling(g,5.927,6.361,.477)
    g.box(3.984,2.67,.092,4.873,1.422,.162,0x363438)
    opening(g,7.811,2.28,1.207,2.078)
    opening(g,18.247,2.09,.772,2.26)
    g.pole(.407,7.034,.124,.067,13.215,white)
    g.box(.407,13.337,.157,.238,.261,.237,white)
    apron(g,b)
    sideStair(g)
    signpost(g,7.927,5.612)
 })
 // Only a short stretch is visible between the ginkgos on the
 // north side in the field and plaza images. Retain the two red cast
 // bands. Leave the obscured long wall unfenestrated.
 const north=edge[3]
 g.at(north.x,north.z,north.angle,()=>{
    for(const y of [8.437,5.87])g.box(0,y,.017,north.len,.125,.073,red)
    g.box(0,.417,.031,north.len,.725,.107,0x998b77,'stone')
    g.box(0,h-.111,.059,north.len,.183,.238,0xbba885,'wall')
 })
 const south=edge[1]
 g.at(south.x,south.z,south.angle,()=>{
    const w=south.len
    for(const y of [8.437,5.87])g.box(0,y,.017,w,.125,.073,red)
    for(const [i,u] of [9.65,16.07,22.281,29.341,36.848,42.074].entries()){
       const x=w/2-u
       opening(g,x,11.873,i===5?3.41:4.811,2.531,0x4e6068,4)
       g.pole(x+2.81,7.749,.208,.067,15.46,white)
    }
    for(let k=0;k<24;k++)opening(g,w/2-1.14-1.827*k,2.868,.812,.821)
    for(const x of [w/2-4.686,w/2-8.771,w/2-26.069,w/2-31.365]){
       shrub(g,x,1.216,1.52,2.213,1.85,1.51,0x709039)
       g.block(x,1.393,3.931,2.47,2.584,'bush')
    }
    opening(g,w/2-2.682,6.96,.762,.922)
 })
}
