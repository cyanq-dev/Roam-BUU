import {rideStyle} from './style-book.js'
import {readWear} from './crash-physics.js'

// Compact, validated metadata. No driver name, picture, saves or private
// invitation data is needed to transfer an occupied vehicle.
export function packRide(v,seat,free){
 const s=JSON.parse(v.paint),d=v.drift
 const a=[free&&v.speed===0&&!d?seat:-seat,v.unit||0,v.stock,s.kit,s.paint,s.trim,s.stripe,
    ...v.wear||[0,0,0,0],Math.round(v.x*1000),Math.round(v.z*1000)]
 if(d)a.push(Math.round(v.root.position.y*1000),Math.round(d.pitch*1000),Math.round(d.roll*1000))
 return a
}
export function readRide(a,x,z){
 if(!Array.isArray(a)||a.length!==13&&a.length!==16||!a.every(Number.isSafeInteger))return null
 const [seat,unit,stock,kit,paint,trim,stripe]=a,levels=readWear(a.slice(7,11))
 if(!seat||Math.abs(seat)>2147483647||unit< -3||unit>10000000||stock<0||stock>0xffffff||!levels||
   Math.hypot(a[11]/1000-x,a[12]/1000-z)>.652)return null
 const style=rideStyle({kit,paint,trim,stripe})
 if(style.kit!==kit||style.paint!==paint||style.trim!==trim||style.stripe!==stripe)return null
 const drift=a.length===16?{height:a[13]/1000,pitch:a[14]/1000,roll:a[15]/1000}:null
 if(drift&&(seat>0||drift.height<0||drift.height>4||Math.abs(drift.roll)>1.6||Math.abs(drift.pitch)>1.6))return null
 return {seat,unit,stock,style,levels,x:a[11]/1000,z:a[12]/1000,drift}
}
