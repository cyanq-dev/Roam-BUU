import {Sculpt,group} from './sculpt.js'
import {hoop} from './sports-base.js'
import {HIDE_RADIUS} from './hunt-plan.js'

export const forms=['未伪装','路锥','纸箱','垃圾桶']
function prop(s,type,x,y,z){
 if(type===1){
   s.box(x,y+.041,z,.48,.082,.48,0x272e37,.033)
   for(const [a,b,r,t,c] of [[.07,.29,.19,.135,0xff5418],[.29,.39,.135,.11,0xf8f3dc],[.39,.52,.11,.078,0xff5715],[.52,.59,.078,.06,0xf8f3dc],[.59,.68,.06,.037,0xf55013]])
      s.rod(x,y+a,z,x,y+b,z,r,c,t)
 }else if(type===2){
   s.box(x,y+.28,z,.708,.56,.58,0xc28a56,.013)
    .box(x,y+.562,z,.105,.008,.572,0xffda97)
   for(const side of [-1,1]){
     s.box(x,y+.482,z+.291*side,.105,.15,.005,0xebbb80)
      .box(x+.167*side,y+.286,z+.292*side,.202,.139,.006,0xfff4d7)
     for(let i=0;i<6;i++)s.box(x+(.102+i*.021)*side,y+.286,z+.296*side,i%2?.013:.008,.069,.005,0x493c35)
   }
 }else{
   s.box(x,y+.46,z,.603,.816,.56,0x227e6d,.042)
    .box(x,y+.901,z,.678,.101,.63,0x36a58d,.035)
    .box(x,y+.837,z,.656,.029,.601,0x143f37)
    .box(x,y+.982,z-.13,.264,.058,.071,0x105145,.012)
   for(const side of [-1,1]){
      s.box(x,y+.545,z+.282*side,.25,.206,.01,0xe2f0dc,.009)
       .orb(x,y+.548,z+.29*side,.074,.071,.011,0x267666)
       .rod(x+.23*side,y+.086,z+.158,x+.33*side,y+.086,z+.158,.086,0x263333)
   }
 }
}
export function disguise(parent){
 const root=group(parent),list=[null]
 for(let i=1;i<=3;i++){const s=new Sculpt();prop(s,i,0,0,0);list.push(s.finish(root))}
 root.visible=false
 return (p,form)=>{
    root.visible=!!form
    if(!form)return
    root.position.set(p.x,p.y??.061,p.z)
    for(let i=1;i<=3;i++)list[i].visible=i===form
 }
}
export function hideZone(parent,center,props){
 const root=group(parent),s=new Sculpt()
 for(const p of props)prop(s,p.form,p.x,.061,p.z)
 if(props.length)s.finish(root)
 const line=hoop(root,HIDE_RADIUS,.17,0xffd064,.82)
 line.position.set(center.x,.115,center.z)
 return root
}
