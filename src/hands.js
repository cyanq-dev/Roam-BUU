import {Sculpt,group} from './sculpt.js'

// Wrist origin is the end of the uniform cuff. Finger segments and knuckles
// curve towards the palm, independently of the elbow's reach solution.
export function hand(fore,s,skin,mat){
 const wrist=group(fore,0,-.269,0,'wrist')
 const h=new Sculpt(1),nail=0xf7c9af,tan=0xd69978
 h.loft([[-.092,.017,.035,.004,0,.78],[-.079,.024,.042,0,0,.97],[-.058,.025,.044,-.001,0,1.01],[-.03,.023,.037,-.003,0,.93],[0,.027,.034,-.001,0,.8],[.022,.028,.036,0,0,.66]],skin,{n:18})
 for(let i=0;i<4;i++){
    const L=[.072,.078,.071,.053][i],rad=[.0114,.0117,.0106,.0096][i]
    const x=0,y=-.073+(i===3?.009:0),z=-.031+.021*i
    const k=-s*(.009+.003*i),tip=-s*(.043+.002*i)
    const z1=z+(i-1.6)*.0019
    const m=y-L*.48,f=y-L*.79
    h.orb(.01*s,y+.006,z,.016,.016,rad+.001,skin)
    h.rod(x,y,z,k,m,z1,rad,skin,rad*.9)
    h.orb(k,m,z1,rad*.984,rad,rad*.93,tan)
    h.rod(k,m,z1,k*2,f,z1,rad*.945,skin,rad*.79)
    h.orb(2*k,f,z1,.009,.009,rad*.83,tan)
    h.rod(k*2,f,z1,tip,f+.004,z,rad*.811,skin,rad*.69)
    h.orb(tip,f+.004,z,rad*.77,.008,rad*.68,skin)
    h.orb(tip+s*.002,f-.003,z,.006,.0016,.005,nail)
    h.rod(s*.021,-.04,z*.77,s*.024,y,z,.00136,0xf2bda0,.0022)
 }
 h.orb(-s*.015,-.047,-.024,.018,.036,.021,skin,[.244,0,-s*.32])
 h.rod(-s*.012,-.038,-.026,-s*.03,-.066,-.047,.018,skin,.013)
 h.orb(-s*.03,-.066,-.047,.013,.016,.014,tan)
 h.rod(-s*.03,-.064,-.047,-s*.036,-.094,-.039,.013,skin,.011)
 h.orb(-s*.036,-.095,-.039,.011,.012,.011,skin)
 h.orb(-s*.036,-.091,-.049,.007,.009,.002,nail,[-.31,0,0])
 wrist.relaxed=h.finish(wrist,mat)
 // Folded fingers form a separate rigid silhouette, sharing the same cuff.
 const fist=new Sculpt(2)
 fist.loft([[-.097,.021,.038,0],[ -.081,.033,.045,0],[ -.052,.031,.045,-.001],[ -.021,.026,.039,-.002],[.02,.026,.035,0]],skin,{n:18})
 for(let i=0;i<4;i++){
    const z=-.033+.022*i,t=.086-.004*Math.abs(i-1)
    fist.orb(.008*s,-t,z,.019,.022,.013,skin)
    fist.rod(.013*s,-t-.002,z,-s*.024,-t-.008,z,.0129,skin,.0117)
    fist.rod(-s*.024,-t-.008,z,-s*.035,-t+.02,z,.012,tan,.011)
    fist.rod(s*.023,-.038,z*.73,s*.025,-t,z,.0016,0xf2bda0,.002)
 }
 fist.orb(-.022*s,-.052,-.036,.023,.033,.018,skin,[.44,.1,-s*.36])
 fist.rod(-s*.038,-.06,-.042,-s*.046,-.076,-.012,.016,skin,.013)
 fist.orb(-s*.046,-.076,-.011,.013,.015,.014,skin)
 fist.orb(-s*.058,-.076,-.012,.002,.009,.007,nail)
 wrist.fist=fist.finish(wrist,mat)
 wrist.fist.visible=false
 return wrist
}

export function watch(a){
 a.loft([[-.249,.058,.062,0,0,.8],[-.245,.06,.066],[-.216,.064,.067],[-.213,.064,.063,0,0,.79]],0x29303c,{n:22})
 a.box(0,-.232,-.065,.049,.052,.014,0x636c74,.006)
 a.box(0,-.232,-.073,.045,.048,.008,0x121e29,.004)
 a.box(-.006,-.23,-.078,.023,.003,.001,0x8fe4ce)
 a.box(-.012,-.222,-.078,.011,.003,.001,0xe6e4d5)
 a.box(-.006,-.24,-.078,.023,.003,.001,0x39414c)
 a.box(-.011,-.24,-.078,.013,.003,.001,0xf5ad42)
 a.orb(.024,-.227,-.068,.0036,.005,.004,0xb1b7bc)
}
