import {Sculpt} from './sculpt.js'
import {kits,paints,shade} from './style-book.js'
const alloy=0xbccad3,black=0x1a242d,glass=0x415868,light=0xf8f3d4
const sides=[-1,1]

function bicycleKit(a,v,k,t){
 const c=v.color
 if(k===1){
   // Deep rims, a carbon rear disc, aero bars and a frame fairing.
   a.rod(0,.736,.138,0,.817,-.462,.047,c,.056)
   a.rod(0,.308,.03,0,.793,-.48,.066,c,.081)
   a.rod(.039,.342,.552,-.039,.342,.552,.295,black)
   for(const s of sides){
     a.hoop(.043*s,.342,.552,.221,.012,t)
     a.rod(.134*s,1.12,-.489,.134*s,1.144,-.797,.015,black)
     a.rod(.134*s,1.144,-.797,.134*s,1.195,-.837,.017,t)
     a.rod(.28*s,1.119,-.38,.27*s,1.072,-.589,.013,c)
     a.rod(.27*s,1.072,-.589,.27*s,.998,-.585,.016,black)
   }
 }else if(k===2){
   for(const s of sides){
     a.rod(s*.069,.347,-.565,s*.057,.705,-.497,.034,shade(c))
     a.rod(s*.057,.696,-.497,s*.051,.834,-.467,.024,t)
     a.rod(s*.03,.49,.082,s*.05,.52,-.178,.031,alloy)
     for(let i=0;i<6;i++)a.rod(s*.03,.489,.076-.022*i,s*.044,.50,-.003-.022*i,.038,i%2?black:t)
     a.rod(s*.204,1.122,-.382,s*.352,1.174,-.411,.019,t)
     a.rod(s*.352,1.174,-.411,s*.352,1.196,-.473,.024,black)
   }
   a.box(0,.722,-.629,.144,.025,.35,c,.011,[-.1,0,0])
 }else if(k===3){
   a.box(0,.855,-.734,.354,.046,.277,black,.017)
   for(const s of sides){
     const x=s*.149
     a.rod(s*.045,.34,-.566,x,.87,-.721,.009,alloy)
     a.box(s*.146,.618,.561,.154,.351,.341,c,.046,[0,0,s*.136])
     a.box(s*.161,.763,.56,.184,.074,.366,shade(c),.028)
     a.box(s*.231,.64,.554,.02,.143,.035,t,.008)
     a.box(s*.151,.611,.742,.116,.024,.014,light,.005)
   }
   for(let i=0;i<3;i++){
      const y=.883+i*.078
      for(const s of sides){
         a.box(s*.179,y,-.725,.012,.044,.301,0xbd8958)
         a.box(0,y,-.725+s*.146,.357,.044,.013,0xe2ac75)
      }
   }
   for(const s of sides)for(const q of sides)a.rod(.168*s,.855,-.727+.126*q,.168*s,1.066,-.727+.126*q,.01,black)
 }
}
function scooterKit(a,v,k,t){
 const c=v.color
 if(k===1){
    a.orb(0,.581,-.611,.279,.344,.118,c,[.246,0,0])
    a.orb(0,.587,-.699,.233,.297,.039,light,[.246,0,0])
    a.orb(0,.491,.451,.298,.245,.414,c)
    a.rod(0,1.15,-.638,0,1.15,-.768,.136,alloy,.121)
    a.orb(0,1.15,-.768,.105,.103,.036,light)
    a.box(0,.819,.693,.326,.098,.208,0x94512f,.035)
    for(const s of sides){
       a.orb(s*.198,.479,.471,.104,.133,.279,light)
       a.rod(.301*s,.498,.322,.301*s,.514,.616,.013,alloy)
       a.orb(.221*s,1.134,-.60,.044,.044,.033,t)
    }
 }else if(k===2){
    a.box(0,.832,.651,.526,.052,.51,black,.018)
    a.box(0,1.051,.695,.535,.429,.483,c,.049)
    a.box(0,1.243,.695,.551,.091,.51,shade(c),.031)
    a.box(0,.954,.695,.54,.063,.491,t,.011)
    a.box(0,1.083,.94,.328,.131,.023,black,.01)
    for(let i=0;i<3;i++)a.box((i-1)*.062,1.086,.956,.034,.086,.012,t,.004,[0,0,-.414])
    for(const s of sides)a.rod(s*.196,.576,.516,s*.203,.823,.845,.026,black)
 }else if(k===3){
    a.loft([[.563,.249,.164,-.56],[.81,.295,.19,-.584],[.965,.236,.171,-.598],[1.14,.193,.147,-.585]],c,{power:.58})
    a.box(0,1.212,-.674,.332,.29,.064,glass,.03,[-.342,0,0])
    a.box(0,.527,-.793,.182,.076,.22,c,.024,[-.23,0,0])
    for(const s of sides){
       a.box(.126*s,.889,-.747,.196,.096,.098,black,.026,[.1,-s*.32,s*.26])
       a.box(.126*s,.902,-.791,.158,.039,.057,light,.019,[.1,-s*.32,s*.26])
       a.rod(.182*s,.612,.603,.266*s,.722,.929,.023,t)
       a.box(.236*s,.497,.373,.063,.178,.498,shade(c),.023,[-.18,0,0])
    }
 }
}
function carKit(a,v,k,t){
 const c=v.color
 if(k===1){
   for(const s of sides){
     a.box(s*.576,1.094,1.875,.072,.721,.189,black,.025,[-.24,0,0])
     a.box(s*.886,1.436,1.983,.038,.193,.473,c,.018,[.03,0,0])
     a.box(s*.889,.224,0,.119,.146,2.11,black,.035)
     a.box(s*.939,.235,0,.02,.044,2.114,t,.008)
     a.box(s*.584,.463,-2.104,.364,.174,.086,black,.025,[0,-s*.214,0])
   }
   a.box(0,1.448,1.994,1.758,.091,.338,c,.026,[.08,0,0])
   a.box(0,1.486,2.115,1.737,.03,.088,t,.011)
   a.box(0,.193,-2.064,1.741,.073,.298,black,.025)
   a.box(0,.203,2.04,1.654,.175,.19,black,.025)
   for(let i=-2;i<=2;i++)a.box(i*.243,.21,2.118,.023,.181,.102,t,.009)
 }else if(k===2){
   a.loft([[.885,.793,.806,1.008],[1.26,.715,.656,1.053],[1.449,.624,.581,1.065]],0x2a3d4d,{power:.38,n:32})
   a.box(0,1.426,1.012,1.289,.14,1.172,c,.059)
   a.box(0,1.644,.385,1.074,.282,1.763,black,.127)
   a.box(0,1.712,.379,1.094,.175,1.768,shade(c),.084)
   for(const s of sides){
     a.rod(.555*s,1.503,-.486,.555*s,1.503,1.358,.037,alloy)
     a.rod(.67*s,1.442,1.537,.739*s,.836,1.706,.069,c)
     a.box(0,1.556,.412+s*.501,1.323,.047,.084,alloy,.024)
     a.box(.544*s,1.673,.295,.023,.032,1.296,t,.011)
   }
 }else if(k===3){
   for(const s of sides){
     a.box(s*.544,1.553,.185,.059,.103,1.44,black,.025)
     a.box(0,1.567,.137+s*.572,1.412,.076,.074,black,.026)
     for(const z of [-1.328,1.319])a.hoop(s*.862,.327,z,.346,.064,black)
     a.rod(s*.577,.231,-2.152,s*.577,.589,-2.152,.041,black)
     a.rod(s*.827,.403,-2.069,s*.538,.462,-2.191,.04,black)
     a.rod(s*.191,1.644,-.432,s*.191,1.644,-.542,.103,black)
     a.rod(s*.191,1.644,-.542,s*.191,1.644,-.554,.084,light)
     a.rod(s*.444,1.644,-.432,s*.444,1.644,-.542,.103,black)
     a.rod(s*.444,1.644,-.542,s*.444,1.644,-.554,.084,light)
   }
   a.rod(-.577,.588,-2.152,.577,.588,-2.152,.041,black)
   a.rod(0,.827,1.856,0,.827,2.114,.302,black)
   a.rod(0,.827,2.113,0,.827,2.135,.184,alloy)
   a.rod(0,.827,2.135,0,.827,2.148,.069,t)
 }
}
export function addKit(v,style){
 const {kit:k,stripe,trim}=style,c=paints[trim],bike=v.type==='bicycle',car=v.type==='car'
 if(k)v.label=kits[v.type][k]
 if(!k&&!stripe)return
 const a=new Sculpt(1)
 if(bike)bicycleKit(a,v,k,c)
 else if(car)carKit(a,v,k,c)
 else scooterKit(a,v,k,c)
 if(stripe){
    for(const side of sides){
       if(car){
          const x=side*.904
          a.box(x,.534,0,.027,.146,1.812,shade(v.color,.68),.009)
          if(stripe===1){
             a.box(x,.489,0,.031,.077,1.812,c)
             a.box(x,.579,0,.031,.022,1.812,c)
          }else if(stripe===2){
             for(let i=0;i<18;i++)a.box(x,.514+(i%2)*.066,(i-8.5)*.099,.031,.068,.1,c)
          }else{
             for(let i=0;i<6;i++)a.box(x,.542,-.69+i*.265,.031,.138,.135,c,0,[-.53,0,0])
          }
          a.box(.155*side,.859,-1.734,.147,.025,.435,c,.012,[.23,0,0])
          a.box(.155*side,1.514,.227,.147,.018,1.336,c,.007)
          a.box(.155*side,1.52,.227,.048,.022,1.334,stripe===1?c:black,.005)
          a.box(.8*side,.273,2.11,.18,.04,.038,c)
       }else if(bike){
          a.rod(side*.044,.335,-.033,side*.044,.699,-.388,.011,c)
          for(let j=0;j<stripe+1;j++)a.rod(0,.774,-.087-j*.079,0,.778,-.127-j*.079,.049,c)
       }else{
          a.box(side*(k===1?.303:k===3?.273:.247),.504,.373,.022,.091,.474,c,.011)
          for(let i=0;i<stripe;i++)a.box(side*(k===1?.319:k===3?.284:.26),.499,.251+i*.094,.018,.11,.041,black,0,[-.43,0,0])
          a.box(side*.076,.413,.81,.036,.14,.029,c,.009)
       }
    }
 }
 a.finish(v.root,v.mat)
 for(const w of v.wheels){
    if(!stripe&&!(bike&&k))continue
    const b=new Sculpt(1),side=car?Math.sign(w.fork.position.x):0
    const r=bike?.307:car?.212:.147
    for(const s of side?[side]:sides){
       const x=(bike?.025:car?.106:.056)*s
       b.hoop(x,0,0,r,bike?.009:.012,c,undefined,38)
       if(bike&&k===1)b.hoop(.007*s,0,0,.285,.027,black,undefined,36)
       if(bike&&k===2)b.hoop(.005*s,0,0,.303,.039,black,undefined,38)
       for(let j=0;j<3;j++){
          const u=j*2.094,v=(j+.21)*2.094
          b.rod(x,Math.sin(u)*r*.44,Math.cos(u)*r*.44,x,Math.sin(v)*r*.965,Math.cos(v)*r*.965,bike?.008:.016,c)
       }
    }
    b.finish(w.spin,v.mat)
 }
}
