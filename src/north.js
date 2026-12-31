import {gymStair} from './levels.js'
import {perimeter} from './outlines.js'
import {westTerrace} from './humanities-site.js'
import {PI,HALF,dist,local} from './math.js'

// Local east/south coordinates. See docs/空间数据.md for source records, date
// conflicts and limitations. There is no global rescaling of the university plan.
export function mainCampus({p,spawn,raw,building,path,area,zone,sport,field,yard,prop,row,trees,stop,spot,ride,lane,loop,race,circuit}){
 p.street='北四环东路'
 spawn(-267.3,95.8,1.858)
 yard(412476321,[
   [11773683990,18,'南院西门'],[11773683992,23,'南院南门',null,{forecourt:34.16}],
   [11773683988,12,'南院北1门'],[4138950081,12,'南院北2门']
 ],'南院')
 yard(1267682441,[[11773541541,18,'北院南门',null,{forecourtEast:17.16}],[11773683994,9,'北院北门']],'北院')
 yard(1218498580,[[11773541536,9,'东院东门'],[11773529218,6,'东院南口']],'东院')

 // 02. The site polygon records the connected structure as one envelope.
 // Breaks in its upper floors and the recessed links are read off the official
 // south elevation plan. The projecting west wing is retained as its own ring.
 const zx=1294957977,zp=raw(zx),west=zp[0][0],east=zp[3][0]
 const xAtColumn=u=>u===179?-253.537:u===210?-242.882:west+(east-west)*(u-116)/(443-116)
 const cut=(u,v)=>['x',u?xAtColumn(u):-Infinity,v?xAtColumn(v):Infinity]
 const zxHeight={height:44.7,heightSource:'project',measure:'综合实训楼二期施工监理文件转载，檐高 44.7 米。一期共用照片中连续的檐口基线。'}
 const solid=(name,col,u,v,opt={})=>building(zx,name,11,'zhixing','n',
  {...zxHeight,trim:cut(u,v),code:col,photo:'zx',...opt})
 // The survey outline gives one long envelope. The north return, opening,
 // and steps of the C wing have independent photo constraints. Keep both
 // the measured and the original corners available in the data.
 const L=-288.997,F=-268.205,N=137.239,FF=-267.629,S=167.45
 const wing=[[L,N-.455],[F,N],[FF,S],[L,S]]
 const entry=building(wing,'知行楼西翼',11,'zhixing','e',{...zxHeight,baseKey:'w'+zx,photo:'zxC',code:'02 C',wing:true,
   evidence:'photo',uncertain:true,trace:'西端北墙和东墙按旅游学院开放日照片与广场视频联合校准。与公开地图轮廓相差约 3 至 7 米。'})
 const ew=perimeter(entry.ring)[entry.front]
 entry.stairs={...local(ew,(ew.z-p.offset.z-150.35)/Math.sin(ew.angle),0),angle:ew.angle,kind:'flight',d:3.317,lip:2.464,h:.442,n:3,half:4.187}
 entry.indoors='cafe'
 p.terraces.push(entry.stairs)
 const south=[[L,S],[FF,S],zp[3],zp[4],[L,zp[5][1]]]
 building(south,'知行楼 C 座',11,'zhixing','n',{...zxHeight,baseKey:'w'+zx,trim:cut(0,179),photo:'zxC',code:'02 C',towerBounds:[L,-259.32],courtWing:true})
 function link(u,v,kind,towerBounds){
   const a=xAtColumn(u),b=xAtColumn(v)
   const pos=(x,q,r)=>q[1]+(r[1]-q[1])*((x-q[0])/(r[0]-q[0]))
   function node(x,f){
     const north=pos(x,zp[2],zp[3]),south=pos(x,zp[5],zp[4])
     return [x,north+(south-north)*f]
   }
   building([node(a,5/53),node(b,5/53),node(b,47/53),node(a,47/53)],'',6,'bridge','n',
     {...zxHeight,baseKey:'w'+zx,photo:'zx',rise:u===179?10.491:44.7*3/11,westPass:u===179,towerBounds,link:kind,evidence:'plan'})
 }
 link(179,210,'pass',[-259.32,-243.74])
 solid('','',210,256,{secondary:true,towerBounds:[-243.74,-216.89]})
 link(256,292,'inner',[-216.89,-200.594])
 const zB=solid('知行楼 B 座','02 B',292,360,{passageIndex:1,passageSide:'B',photo:'zxB',towerBounds:[-200.594,-158.319]})
 link(360,395,'pass',[-158.319,-132.42])
 const zA=solid('知行楼 A 座','02 A',395,0,{passageIndex:3,passageSide:'A',photo:'zxA'})
 for(const [b,half,length] of [[zA,1.841,4.06],[zB,2.486,4.84]]){
   const e=perimeter(b.ring)[b.passageIndex]
   b.entryPoint={...local(e,0,3.65),yaw:-e.angle,caption:b.passageSide==='A'?'管理学院':'知行楼 B 座'}
   p.terraces.push({x:e.x,z:e.z,angle:e.angle,kind:'landing',half,length,both:b===zA})
 }
 const linkZ=(zB.entryPoint.z+zA.entryPoint.z)/2-p.offset.z
 const linkX=(zB.entryPoint.x+zA.entryPoint.x)/2-p.offset.x
 area(linkX,linkZ,zA.entryPoint.x-zB.entryPoint.x+7.34,32.33,'warm')
 const lib=building(1294957976,'人文馆',3,'library','w',{code:'05',indoors:'library',photo:'renwen',height:25.394,heightSource:'photo',eave:21.071,lowerSlab:6.554,measure:'西立面四视角拟合，主体上缘约 21.1 米，顶架约 25.4 米。项目文件转载记载檐高 22.5 米，基准不明，未作为顶架标高。'})
 const oldLib=building(1294957987,'理工与艺术馆',5,'science','e',{code:'06',photo:'science',indoors:'reading',
    height:24.76,eave:19.994,heightSource:'photo',uncertain:true,measure:'体育中心向西拍摄的广场全景。主体上缘约 20 米，弧形顶板约 24.8 米，遥感值约 15 米。馆方有五层电子阅览室的活动记录。'})
 const bookWall=perimeter(oldLib.ring)[oldLib.front]
 oldLib.stairs={...local(bookWall,.356,0),angle:bookWall.angle,kind:'science',d:6.86,lip:3.68,h:1.71,half:5.68}
 p.terraces.push(oldLib.stairs)
 // Scale from the March window photo AND the 17 mm courtyard view.
 // OSM includes a lower western section which made the old one-view
 // fit overestimate the bay width. See tools/science-solve.py.
 const unit=3.91651568,axis7=-65.02170134+7.5*unit
 const lecture=building(1294957986,'教学楼',7,'teaching','s',{code:'07 A',indoors:'class',photo:'lecture',
   height:27.5,unit,axis7,upperLeft:-70.463,lowerRoof:20.593,heightSource:'photo',uncertain:true,
   measure:'以春季立面照片拟合窗带，再用广场全景中的连续窗心和对面楼梯定比例。估计窗组间距约 3.92 米，七层主体上缘约 27.5 米。西端按低部处理。西面可见窗列按照片比例贴合原楼廓，横翼进深和窗后房号待核。'})
 building(1294957991,'教学楼 B 座',4,'teaching','e',{code:'07 B',passage:1294957992,height:20.593,clearance:6.419,
   heightSource:'photo',uncertain:true,measure:'2017 年校训石近景可见通道上方三层窗列。根据墙角和窗列换算，顶缘及通道高度仍需实测。'})
 gymStair(p,building(1294957985,'体育中心',3,'arena','w',{code:'09',photo:'sport',eave:16.414,height:21.522,heightSource:'photo',uncertain:true,
   measure:'西立面三张照片联合拟合，金属屏顶约 21.5 米，台阶宽约 25.4 米。遥感高度约 16.4 米，保留为主体参考，未将金属屏高度套用于东侧。'}))
 const lab=building(1294957995,'实验楼',11,'lab','s',{code:'01 A',photo:'lab',
   height:48.102,unit:3.616,axis:-33.574,heightSource:'photo',uncertain:true,
   measure:'南立面双视角联算。正面 24 个开间，柱距约 3.62 米，中央两开间连窗。顶缘推算约 48.1 米，遥感中位数约 30.3 米。'})
 const face=perimeter(lab.ring)[lab.front]
 lab.stairs={...local(face,(-33.904+p.offset.x-face.x)/Math.cos(face.angle),0),angle:face.angle,kind:'flight',h:1.065,half:8.03,lip:5.91,d:8.39,n:7}
 p.terraces.push(lab.stairs)
 // The auditorium extends south of the laboratory. The aerial view also
 // shows the circular cap that is visible above the low eastern side wall.
 building(1294957996,'报告厅',2,'southAnnex','e',{code:'01 B',photo:'lab',
   height:(raw(1294957996)[2][0]-raw(1294957996)[1][0])*(58/148),
   heightSource:'photo',uncertain:true,measure:'侧墙与墙长之比按南门、田径场两张照片校核，圆顶仅按俯视图和东立面露出部分表达。'})
 // 01T and 02T share a wall. CBMF separates them where GBA has one
 // envelope. The seam is retained rather than overlaying that envelope.
 building('b191','继续教育学院南楼',2,'office','n',{code:'01 T',uncertain:true})
 const wing2=raw('b186'),r2=raw('b198')
 building([wing2[0],wing2[1],r2[1],r2[2],r2[3],r2[0]],'继续教育学院北楼',2,'office','n',{code:'02 T',baseKey:'b186',joined:['b198'],uncertain:true})
 // The photogrammetric reference is the 01A south wall. Translate the
 // separate CBMF footprints onto the setback at the two ends of the gate,
 // keeping the offsets available for inspection in the map.
 const sideBuilding=(key,name,code,dx,dz,floors)=>{
   const ring=raw(key).map(([x,z])=>[x+dx,z+dz])
   return building(ring,name,floors,'gatehouse','s',{code,baseKey:key,photo:'southGate',uncertain:true,shift:[dx,dz],
     trace:'校方总图标出 03T 与 04T。两张南门照片联合校准，门侧附房定位误差可达数米。'})
 }
 const eastGate=sideBuilding('b92','南门东侧用房','03 T',2.06,4.505,2)
 const westGate=sideBuilding('b94','南门西侧用房','04 T',-.034,3.61,1)
 const tablet=prop('southName',-34.773,251.062,.048682,'',{w:7.509,h:2.33,photo:'southGate'})
 p.southEntrance={tablet,eastGate,westGate}
 p.terraces.push({...local(tablet,15.994,1.301),angle:tablet.angle,kind:'podium',half:2.0765,d:5.723,h:.1215})
 building(1267681279,'知远楼',6,'dorm','n',{code:'20 A',photo:'east'})
 building(1267681280,'外专公寓',6,'dorm','w',{code:'20 B'})
 building(1267681281,'',3,'dorm','e')
 // 03. One OSM polygon combines two different structures, making the
 // eight-storey west building disappear. Use the separate B and A records
 // and keep the north return of A stepped. See tools/office-solve.py.
 const officeWest=raw('b39')
 const tower=[
   [officeWest[0][0],officeWest[0][1]+1.679],
   [officeWest[1][0],officeWest[1][1]+1.679],
   officeWest[2],officeWest[3],officeWest[0]
 ]
 building(tower,'办公楼 B 座',8,'office','s',{code:'03 B',photo:'staff',baseKey:'b39',height:26.862,heightSource:'photo',uncertain:true,
   facade:'officeB',trace:'CBMF 708578 与校方平面图分出西端独立高楼。南沿按迎新照片加前伸部分。',
   measure:'研究生院列有八层办公室。迎新照片能辨出下方六排大窗、顶层玻璃带和两道窄窗。顶檐推算约 26.9 米。'})
 building('b55','办公楼 A 座',5,'office','s',{code:'03 A',photo:'staff',facade:'officeA',height:18.542,heightSource:'photo',uncertain:true,
   measure:'五排窗组、成对空调隔板和水平栏线分别取自迎新照片及开学视频。南沿上缘约 18.5 米，东端开间与背面未核。'})
 building(1294957989,'8 号宿舍楼',4,'dorm','s',{code:'03 C / D'})
 // 04. The school's photo looks along the inside of the L. Its viewpoint
 // is constrained to the paving north of 05. See tools/boya-solve.py.
 const academy=building(1294958000,'博雅书院',6,'silver','s',{code:'04',photo:'boya',facade:'boya',uncertain:true,
   measure:'又称 3 号宿舍楼。书院入口贴着楼翼内转角。2026 年月季照片能定位入口、台阶、花池东端和垂枝树的大致关系。上层及背面窗数、花池全长待核。'})
 const edge04=perimeter(academy.ring)[3]
 const gate04={...academy.ring[3],angle:edge04.angle}
 const polar04=(x,z)=>local(gate04,x,z)
 const plan04=(x,z)=>{const q=polar04(x,z);return [q.x-p.offset.x,q.z-p.offset.z]}
 const step04={...polar04(-2.15,0),kind:'podium',angle:gate04.angle,half:2.146,h:.15208,d:22.615}
 academy.gate04=gate04
 p.terraces.push(step04)
 const garden=[[-14.431,5.014],[-5.951,5.014],[-4.979,6.018],[-4.872,21.409],[-5.681,22.357],[-14.437,22.316]]
 // Hard paving is visible between the entrance stair, lawn and raised roses.
 zone([plan04(-16.51,.16),plan04(-.04,.16),plan04(-.04,25.98),plan04(-16.51,25.98)],'walk')
 zone(garden.map(([x,z])=>plan04(x,z)),'grass')
 trees('green',.49,plan04(-.643,16.327))
 Object.assign(p.trees.at(-1),{willow:true,photo:'boya',referenceH:3.344,radius:1.127})
 trees('plane',.736,plan04(-6.134,15.373))
 Object.assign(p.trees.at(-1),{referenceH:7.4,photo:'boya'})

 building(1294958001,'求是楼',7,'office','s',{code:'08 B'})
 building(1294958002,'2 号宿舍楼',6,'dorm','s',{code:'08 A'})
 // OSM omits the radius visible on both the BUU plan and the orthoview.
 // Replace only that corner, with its tangent ends on the original walls.
 const hallBoundary=raw(1294958004),sw=hallBoundary[1],se=hallBoundary[2],ne=hallBoundary[3]
 const rdx=(se[0]-sw[0])*.114,rdz=(se[1]-ne[1])*.165
 const rounded=Array.from({length:8},(_,j)=>{
    const a=HALF*j/7,k=1-Math.cos(a),v=1-Math.sin(a)
    return [se[0]-rdx*k+(ne[0]-se[0])*.165*v,se[1]-rdz*v+(sw[1]-se[1])*.114*k]
 })
 const dining=building([hallBoundary[0],sw,...rounded.reverse(),ne],'南院食堂',3,'dining','s',{
    code:'10',indoors:'canteen',photo:'dining',baseKey:'w1294958004',height:17.59,eave:16,
    heightSource:'photo',uncertain:true,measure:'西南角檐口和侧塔分开拟合。南墙开间比例取自俯视影像，主体上缘约 16 米，角部约 17.6 米。遥感约 12.9 米，二者有差异。',
    trace:'按学校总图与俯视影像修正东南弧角'
 })
 const wall=perimeter(dining.ring)[dining.front]
 const flight={...local(wall,-wall.len*.5+11.41,0),angle:wall.angle,kind:'meal',span:8.69,d:2.46,h:3.065,
    first:3.03,second:3.919,final:1.715,split:12/18}
 dining.stairs=flight
 p.terraces.push(flight)
 building(1294958005,'1 号宿舍楼',5,'dorm','s',{code:'11'})

 // North courtyard. Building 13 has an indented western return and a
 // bevelled NE end. Building 14 has two non-parallel wings.
 building(1294958008,'校医院',3,'clinic','s',{code:'12',heightKey:'g218',photo:'clinicReturn',
   measure:'校方 2023 年 2 月视频在北院门内左侧可见校医院侧墙、外梯和蓝绿色雨篷，梯段进深受遮挡。'})
 // The step in the roof and clear break at the 13/14 diagonal contradict
 // the single traced polygon. Use the three touching records on the front,
 // keeping the west return from OSM. See tools/north-square-solve.py.
 const old13=raw(968745952),west13=raw('b83'),head13=raw('b110'),east13=raw('b81')
 const axis13=[old13[0],...head13.slice(3),...east13.slice(2),...head13.slice(0,3),west13[1],...old13.slice(7)]
 const main13=building(axis13,'5 号宿舍楼',5,'mint','s',{code:'13',front:8,baseKey:'b110',joined:['b81','b83','w968745952'],facade:'studentCourt',photo:'studentCourt',uncertain:true,height:20.141,heightSource:'photo',
   measure:'校图 13 号楼。平面由 CBMF 711603、711543、711545 和 OSM 968745952 分段拼接。校方视频中上部有带拱栏的第六层高区，主体檐口约 16.4 米，门厅上方约 20.1 米。遥感高度明显偏低，校方照片的层数和顶缘优先。'})
 main13.side13={left:main13.ring[9],right:main13.ring[8]}
 const tip14=raw('b221')[4],old14=raw(1294958009)
 const edge14=[...old14]
 // In this camera, tracing the OSM corner alone loses the whole right wing.
 // Only shift the first visible corner toward the backprojected bearing.
 edge14[1]=[5.584,tip14[1]]
 building(edge14,'4 号宿舍楼',5,'silver','s',{code:'14',baseKey:'w1294958009',joined:['b221'],photo:'opposite',evidence:'photo',
   measure:'西端转角按校图与 2023 校方镜头调整，纵向参考 CBMF 714490。照片只显示局部窗口和空调，其他面待核。'})
 building(1294958010,'北院食堂',3,'canteen','w',{code:'15',indoors:'canteen'})
 building('g534','6 号宿舍楼',4,'warm','s',{code:'16'})
 building(909252470,'7 号宿舍楼',11,'brick','e',{code:'19'})
 // The 2026 plan shows two perpendicular parts at the NW end of the courtyard.
 // Control lines are the site edge, the gate and the north refectory.
 const refWest=raw(1267682441)[4][0],refEast=raw(1294958010)[0][0]
 const xNorth=u=>refWest+(u-439)*(refEast-refWest)/(625-439)
 const zNorth=v=>raw(1294958010)[0][1]+(v-355)*(raw(1294958010)[1][1]-raw(1294958010)[0][1])/(449-355)
 const fromMap=pts=>pts.map(([u,v])=>[xNorth(u),zNorth(v)])
 const north=fromMap([[451,400],[497,400],[497,460],[486,460],[486,455],[462,455],[462,460],[451,460]])
 building(north,'北院西楼',3,'plainHall','e',{sample:'P95',evidence:'plan',trace:'西侧院界与 15 号楼控制线'})
 building(fromMap([[471,356],[504,356],[504,364],[510,364],[510,354],[594,354],[594,386],[519,386],[510,380],[497,400],[477,400],[477,396],[471,396]]),
   '',4,'office','s',{heightKey:'g180',evidence:'plan'})
 building('g518','后勤服务用房',1,'market','n',{code:'22 T'})

 // Roads. The only model attributes shared by unmeasured road sections are
 // rendering widths. Centre lines, compound entrances and corners retain their ids.
 for(const [k,width,n] of [[178927667,10,'怡慧街'],[41656993,6.8,'小营路'],[1052625908,6.4],
    [169620647,9,'育慧北路'],[169620674,8,'小营东路'],[42355292,8],[169616159,14,'北四环东路'],
    [169616146,10,'北四环东路辅路'],[176576440,14],[169616131,14],[169616128,14],[187027105,8],[1268099011,8],[176576427,6]])path(k,width,'street',n)
 lane(178927667,2.24,8,7)
 lane(169616159,-3.15,12,6)
 lane(169616146,1.94,7,8)
 lane(176576440,2.34,11,7)
 for(const [id,w,t] of [
   [864024332,7.8,'road'],[1267709064,10,'drive'],[1267709063,7,'drive'],
   [1267682442,6.4,'pave'],[1294957978,6.5,'road'],[1294957980,7.4,'pave'],
   [1294957981,6.2,'pave'],[1294957982,7.1,'pave'],[1294957983,6.5,'pave'],[1294957984,5.7,'road'],
   [1294957990,5.6,'pave'],[1294957992,5.6,'pave'],[1294957993,5.6,'pave'],
   [1294957998,6.6,'drive'],[1294958006,4.2,'pave'],[1294958007,7.4,'road'],
   [1267682443,7.2,'drive'],[1267709065,6.4,'road'],[1267681276,4.5,'road']
 ])path(id,w,t)
 // Pale stone paving and grass strips in the 9.5 s westward view.
 zone([[-252.45,74.21],[-159.11,74.5],[-103.13,75.09],[-102.89,85.12],[-251.92,84.182]],'walk')
 zone(1294957979);zone(1294957997);zone(1294958011)
 // Calibrated links visible on plan 2026-06-04, between named junctions.
 path([[-258.8,111.6],[-258.6,77.8],[-258.3,43.0]],5.8,'pave')
 path([[-258.6,77.8],[-258.1,54.5],[-244.11,54.5]],5.1,'pave')
 path([[-195.2,67.1],[-195.2,79.2]],6,'pave')
 path([[-272.4,-1.5],[-272.6,14.3]],5,'road')
 path([[-17.4,-147.1],[-17.6,-84.4],[-85.4,-83.7],[-85.5,-19.6],[-20,-18.9]],6.2,'road')
 path([[-17.6,-84.4],[27,-84],[27.8,-139.5],[66,-140.4]],5.4,'road')
 path([[-17.6,-95.6],[27,-95.6]],4.3,'pave')
 path([[-85,-83.7],[-108,-83.5]],5,'pave')
 path([[-85,-117.4],[-72,-117.4],[-72,-84.1]],5,'pave')
 path([[-72,-117.4],[-17.5,-117.4]],5,'pave')
 path([[27,-84],[27.4,-63.1],[-12.6,-23.1],[-20,-20]],5.6,'pave')
 path([[27.4,-63.1],[41.1,-49.5],[67.7,-49]],4,'pave')
 path([[-15.3,-19.4],[5.8,-9.4],[61.9,-8.8]],4,'pave')
 zone([[-79,-25.3],[-24.6,-24.8],[-11,-23.7],[10,-40.5],[19.1,-15],[11,-10],[-9,3],[-21,3],[-21,-19.9],[-79,-19.8]])
 zone([[-66,-111],[-24,-111],[-24,-89],[-66,-89]],'grass')
 // Garden polygons from the north quadrangle plan, controlled by the west
 // section of 13, the western edge of 14 and their adjacent paths.
 zone([[-62.91,-39.11],[-25.65,-38.69],[-25.65,-26.29],[-27.19,-24.41],[-61.64,-24.52]],'grass')
 zone([[-46.91,-73.84],[-22.31,-73.74],[-22.31,-67.31],[-46.91,-67.31]],'grass')
 zone([[6.94,-28.14],[17.549,-16.98],[13.58,-15.82],[8.54,-16.36],[4.45,-19.71],[2.91,-24.67]],'grass')
 trees('pine',.652,[-26.004,-26.701])
 Object.assign(p.trees.at(-1),{photo:'studentCourt',referenceH:6.756,radius:2.717,layered:true})
 trees('green',.622,[-27.507,-35.449])
 
 zone([[-18,83],[-5,82],[-5,171],[-91,173],[-92,100],[-19,99]])
 zone(1294957994)
 zone([[-56,209],[5,209],[5,254],[-56,254]])
 zone([[-291,77],[-98,81],[-101,163.7],[-259.4,164],[-259,133],[-291,132]])
 const lawn=zone(1294957999,'grass')
 // West garden. Register the four visible path intersections to the outline,
 // never to the illustrative school map. Inverse projection against the
 // library wall in gallery 18 also puts the SW corner on the south walk.
 const turf=raw(1294957999),midZ=(turf[0][1]+turf[1][1])*.5,midX=(turf[0][0]+turf[3][0])*.5
 const paving=[],wells=[]
 const pathAt=(x,z,w,d,type,angle=0)=>{
   const patch=area(x,z,w,d,type,angle)
   if(type==='walk')paving.push(patch)
 }
 const crosses=[-246.9,-209.76],runs=[103.97,135.14]
 for(const x of crosses){
   pathAt(x,midZ,4.17,75.12,'walk',.006)
   pathAt(x,midZ,3.79,74.93,'turf',.006)
 }
 for(const z of runs){
   pathAt(midX+.22,z,68.68,3.86,'walk',-.006)
   pathAt(midX+.22,z,68.54,3.58,'turf',-.006)
 }
 for(const x of crosses)for(const z of runs){
   area(x,z,9.22,3.89,'cross',-.006)
   area(x,z,4.18,8.04,'cross',.006)
 }
 const marker=prop('nameStone',-256.625,97.496,'w','',{photo:'lawn',w:7.766,h:1.694,plinth:.215})
 p.terraces.push({...local(marker,0,1.251),angle:marker.angle,kind:'podium',half:4.238,d:1.966,h:.154})
 p.wingArt=prop('wingArt',-270.505,119.052,'n','',{photo:'zxC',span:5.32,h:6.182,rise:1.039})
 zone([[-287.17,116.442],[-266.994,116.383],[-266.992,134.86],[-287.22,134.86]],'grass')
 // Three stone balls at the junction by the C passage.
 for(let i=0;i<3;i++)prop('stoneBall',-257.99-i*2.216,124.29+i*.596,'s','',{photo:'zxC'})
 // Same cover in two overlapping frames of the pan.
 prop('courtCover',-261.4,100.22,'s','',{photo:'zxC'})
 // Light wells and vents visible from above AND in the lawn photographs.
 // Keep the different covers distinct. Details below the grates are unknown.
 const fixture=(x,z,w,d,cover)=>{
   const well=prop('lightWell',x,z,'s','',{w,d,cover,photo:'lawn'})
   wells.push(well)
 }
 fixture(-236.45,95.27,7.12,4.12,'vent')
 fixture(-219.12,95.27,8.33,4.22,'rail')
 fixture(-201.76,99.22,7.82,3.94,'glass')
 fixture(-236.66,143.58,7.32,4.41,'vent')
 fixture(-218.59,143.44,8.19,4.28,'rail')
 fixture(-201.78,140.75,7.64,3.8,'glass')
 fixture(-252.85,140.69,7.78,3.91,'glass')
 fixture(-252.82,117.03,7.84,3.85,'glass')
 // Low fixtures visibly lining the approaches and the east-west path.
 for(const [x,z] of [[-241.99,123.1],[-232,132.38],[-232,137.96],[-194,132.39],[-194,137.93],[-251.73,93.96],[-200,86.19],[-225.4,156.22]])prop('lawnLight',x,z)
 p.lawn={...lawn,paving,wells,marker}
 prop('flag',-34.11,229.081,'s','',{top:16.192,photo:'southGate',south:true})
 // Tree groups visible in both south views and on either side of the
 // entrance in the aerial view. Heights refer to the upper silhouette.
 for(const [x,z,h,r] of [[-48.91,211.77,12.34,3.9],[-56.63,214.15,10.54,3.56],[-20.48,217.22,12.49,4.25],[-15.308,221.26,14.3,4.31]]){
   trees('pine',h/10.1,[x,z])
   Object.assign(p.trees.at(-1),{layered:true,radius:r,referenceH:h,photo:'southGate'})
 }
 zone([[-59.45,206.2],[-43.2,206.4],[-43.38,214.32],[-52,214.65],[-55.4,218.3],[-59.4,218.3]],'grass')
 zone([[-25.094,206.6],[.11,206.83],[-.12,214.13],[-11.63,214.23],[-12.9,222.9],[-17.99,222.7],[-18.96,219.12],[-25.2,219.17]],'grass')
 p.motto=prop('motto',-46.714,111.966,'e','',{photo:'bloom',trace:'校训石，招生网 2017 年近景、2023 年广场全景与俯视影像，位置有数米误差'})
 // Lawn between 7B and the eastern opening, leaving the mapped through
 // route clear south of the stone. Crown groups are visual approximations.
 zone([[-63.72,99.28],[-40.04,99.55],[-39.68,111.48],[-44,113.19],[-56.3,112.51],[-63.86,112.31]],'grass')
 zone([[-65.69,118.91],[-42.65,118.57],[-38.19,121.057],[-37.4,126.014],[-47.76,129.081],[-47.85,124.13],[-65.74,123.41]],'grass')
 zone([[-47.44,128.22],[-38.577,125.72],[-34.1,128.53],[-35.43,134.21],[-47.42,137.08]],'grass')
 zone([[-47.83,150.43],[-40.52,150.63],[-38.16,154.63],[-39.21,162.34],[-47.91,161.72]],'grass')
 path([[-64.819,115.599],[-42.7,115.85],[-35.26,116.29]],4.08,'pave')
 trees('pink',.73,[-40.21,118.56],[-51.94,119.53],[-44.16,105.03])
 trees('bloom',.724,[-49.62,105.33])
 trees('green',.91,[-59.06,107.41],[-36.27,134.48],[-42.71,155.21])
 trees('pine',1.22,[-40.69,132.7],[-43.81,151.34])
 trees('green',.59,[-37.33,126.26],[-54.02,102.78])

 // Planting groups are confined to photographed beds / mapped rows.
 // Individual stems and foliage are visual instances, not surveyed tree positions.
 // The two strips break where the general plan shows the cross-walk.
 // The south-west tower has a paved apron and a separate west-side lawn.
 zone([[-239.3,68.69],[-230.3,68.69],[-225.97,73.97],[-225.94,76.711],[-247.61,76.41]],'walk')
 zone([[-252.21,55.51],[-244.436,55.62],[-244.3,68.43],[-248.84,74.833],[-252.13,74.833]],'grass')
 zone([[-228.55,67.5],[-200.69,67.36],[-200.64,74.03],[-225.89,73.87]],'grass')
 zone([[-188.38,67.26],[-159.12,67.38],[-159.28,74.74],[-188.64,74.31]],'grass')
 row([-223.78,72.6],[-206.4,72.95],4,'green',1.03)
 row([-184.88,72.6],[-161.24,73.2],5,'plane',1.06)
 // The north access road and the grass beside the accessible ramp
 zone([[-181.2,85.4],[-165,85.5],[-164.9,90.4],[-179.9,90.4],[-181.2,89.3]],'grass')
 row([-292,117],[-292,129],3,'plane',1.21)
 row([-286.7,73.5],[-269,73.8],4,'green',1.18)
 row([-90,173.2],[-62,173.2],5,'green')
 // The previous extra flower row was inside the 7B footprint.
 // East half of the 7A elevation. The grass strip, individual trunks
 // and planters in the photograph are reprojected against the facade.
 const facade=(x,z)=>[x,z+(x-3.16)*.010032]
 zone([facade(-32.53,98.31),facade(-4.32,98.31),facade(-4.29,107.91),facade(-32.53,109.42)],'grass')
 const planter=(x,z,kind,scale,height,radius,rim='stone')=>{
    trees(kind,scale,facade(x,z));Object.assign(p.trees.at(-1),{planter:'square',rim,photo:'gallery0',
       silhouette:{height,radius,buds:kind==='pink',wash:false}})
 }
 // Raised containers, read at the soil line rather than at the pavement.
 // Heights and crown spread in the March view are silhouettes, not
 // botanical measurements. Keep all six existing seat centres and rims.
 planter(-30.2,115.45,'bloom',.94,6.7,2.71)
 planter(-23.55,115.61,'bloom',.91,7.64,2.94)
 planter(-16.5,115.98,'bloom',1.1,10.79,3.67)
 planter(-10.14,116.06,'bloom',.99,9.83,2.617,'wood')
 planter(-18.37,121.02,'pink',.94,5.12,2.37)
 planter(-22.68,121.42,'pink',.84,4.95,2.29)
 const washed=(x,z,height,radius,kind='bloom')=>{
    trees(kind,1.03,facade(x,z))
    p.trees.at(-1).silhouette={height,radius,wash:true,buds:false}
 }
 washed(-15.27,99.68,7.15,2.31)
 washed(-8.33,99.45,10.96,2.63)
 washed(-4.27,99.21,12.9,2.42)
 zone([[axis7-3.5,98],[axis7+3.5,98],[axis7+3.5,115],[axis7-3.5,115]])
 zone([[-50,69],[-21,69],[-21,78.4],[-50,78.4]])
 zone([[3.1,75],[11.7,75],[12,98.6],[3.1,98.6]])
 trees('pink',1.2,facade(axis7+4.11,102.04),facade(axis7-3.84,102.07))
 trees('pine',.87,[4.61,92.03])
 for(const x of [-231.35,-196.4])prop('flowers',x,84.73,'n','',{tiered:true})
 prop('flowers',-257.611,143.54,'w','',{tiered:true})
 // Seating pods bordering the photographed blossom beds.
 for(const t of p.trees)if(!t.photo&&(t.kind==='pink'||t.kind==='bloom')){
   if(t.z-p.offset.z>=125)t.planter='bed'
   t.photo='bloom'
 }
 row([-278,254],[-119,251],22,'green',1.09)
 row([-92,260],[-58,259],6,'green',1.08)
 trees('pine',1.296,[-14.18,258.14])
 Object.assign(p.trees.at(-1),{layered:true,photo:'southGate'})
 row([-9.75,257.625],[48,255],8,'green',1.18)
 row([62,252],[135,248],12,'green',1.12)
 row([144,83],[145,231],22,'plane',1.09)
 const edgeTrees=raw(1267681278)
 row(edgeTrees[0],edgeTrees[1],9,'plane',1.14)
 // The foreground stems near (-5.5,103) overlap a 6 m CHM peak.
 // Keep that tree's single collision and ID. See canopy() in landscape.js.

 // Centres and axes are derived from the mapped playing surfaces, not from a
 // generic field scale. The north-south hundred-metre straight is on the west.
 const pitch=raw(412476322)
 const cx=pitch.reduce((a,v)=>a+v[0]/4,0),cz=pitch.reduce((a,v)=>a+v[1]/4,0)
 const track=sport(cx,cz,92.52,176.91,'track',Math.atan2(pitch[1][0]-pitch[0][0],pitch[1][1]-pitch[0][1]),
  {sourceKey:'w864024318',pitchKey:'w412476322',fw:Math.abs(pitch[2][0]-pitch[1][0]),fd:Math.abs(pitch[1][1]-pitch[0][1])})
 for(const id of [322,323,326,327,328,325,324])field(864024000+id,'basket')
 for(const id of [321,320,319])field(864024000+id,'tennis')
 // Three blue tennis courts in the BUU oblique photo supersede the older
 // 'badminton' category. Their four exterior coordinates remain unchanged.
 for(const z of [92,164,229])prop('flood',52.8,z,'e')
 for(const z of [94,165,228])prop('flood',146.2,z,'w')

 p.library=lib
 westTerrace(p,lib)
 // Everything below is game state and therefore deliberately independent of
 // the survey layers. Saved photos and story completions retain their old keys.
 ride('scooter',-273.63,100.32,0,0xffac22)
 ride('car',-279.3,93,HALF,0x2976bc)
 ride('car',-20.4,232.4,0,0x454e5c)
 ride('scooter',-181.4,147.6,0,0x65c9b5)
 ride('scooter',-7.4,169,HALF,0xf9aa25)
 ride('scooter',4.6,54.7,PI,0xf6f2d2)
 ride('car',.491,-15.111,-.904,0x203348)
 ride('scooter',-25.6,-21.9,HALF,0xffac22)
 ride('scooter',70,74,HALF,0x56c2b9)
 ride('car',-267,-7,PI,0x98aabb)
 loop([-295,98],[-290,98],[-290,111],[-261.24,111],[-261.24,148],[-257.217,148],[-257.217,161.9],[-186.7,161.9],[-186.7,82.5],[-272.1,81],[-272.1,98])
 loop([-247.05,103.97],[-209.84,103.97],[-209.67,135.14],[-246.87,135.14])
 loop([-262.3,117],[-262.3,108.2],[-274.7,108.2],[-274.7,88],[-182.4,88],[-182.4,156],[-255.65,156],[-260.21,145],[-262.3,130])
 loop([-97.9,73],[10.65,72.9],[10.64,174.1],[-97.9,174.2])
 loop([-58.1,115.4],[-34,116.1],[-29.6,121.3],[-26.3,124.16],[-6.67,124.41],[-9.22,168],[-45,168],[-34.65,138.7],[-31.2,126.41],[-38.7,115.41])
 loop([-42.53,260],[-42.53,240.9],[-3.4,241.2],[-3,219],[5.4,217],[5.8,179.2],[-99,180],[-100.2,243.3],[-42.53,241])
 loop([12.1,73.7],[137,73.5],[136,79],[56,79],[53.5,74],[12.1,73.7])
 loop([11.5,67],[11.8,18],[-22.6,18],[-22.1,-19.8],[23.1,-62],[-22.1,-19.7],[-22.6,18],[11.5,18])
 loop([-130.45,65],[-130.28,47.76],[-131.11,47.73],[-131.45,66.37],[-131.51,79.71],[-145.22,79.31],[-145.42,69.06],[-130.38,69.14])
 loop([ -17.1,-147],[-17.1,-86.5],[-87.3,-85.7],[-87.3,-22.2],[-20,-21.5],[25,-63.4],[26,-85.4],[-17.1,-86.5])
 stop(-267.3,95.8,-256.625,97.496)
 stop(-183.6,117.5,-137,117)
 stop(-216,158.6,-207,185)
 stop(-38.63,111.92,-46.714,111.966)
 stop(-42,102.4,-43,77.7)
 stop(-10.4,144.91,31,144.91)
 stop(cx,cz+21,cx,cz-21)
 stop(-29.126,256.93,-34.8,230.5)
 stop(44.8,69.8,44.1,44)
 stop(-16.22,-16.88,-15.33,-42.12,{text:'怡慧街北侧的校名墙后是北广场。正对校门的 13 号楼中段抬高，两侧楼翼向北折转。'})
 stop(-16.9,-126.2,1,-125)
 stop(-43.5,144,-70,144)
 stop(-295,96.1,-301,96.1)
 stop(-78,-99,-97,-99,{name:'北院西楼',text:'沿北院的西侧小路，能看到北广场以北的这组建筑。'})
 stop(196,220.7,192,237)
 stop(-178,206,-178,226)
 circuit('风过跑道',90,track,5.38)
 race('两院穿行',170,[-292,96],[-291.4,77],[-185,79.5],[-100,81.2],[-101.7,177.4],[10.64,176.9],[10.67,70],[9.4,14.8],[-20,15.2],[-20,-21],[-85,-22],[-85.4,-83.7],[-17.6,-84.4],[-17.4,-126])
}
