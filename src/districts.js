import {HALF,PI,dist,local,rotate,vec} from './math.js'

import {fit,perimeter,section,nearestEdge,atEdge,extents} from './outlines.js'

// Each site has its own local east/south origin. Render axes, ball physics
// and stop locations use the same metric coordinates.
function xy([x,z]){return {x,z}}
function pair({x,z}){return [x,z]}
function polygon(raw){return raw.map(xy)}
function crossing(p,a,b,value,axis=0){
 const q=(value-p[a][axis])/(p[b][axis]-p[a][axis])
 return p[a].map((v,i)=>v+q*(p[b][i]-v))
}
function blend(a,b,f){return a.map((v,i)=>v+(b[i]-v)*f)}
function middle(a,b){return blend(a,b,.5)}
function atCourt(q,u,v){return pair(local(q,(u-.5)*q.w,(v-.5)*q.d))}

export function xueyuan({p,raw,spawn,building,path,area,sport,field,yard,prop,trees,row,stop,spot,ride,lane,loop,race}){
 p.street='北土城西路'
 yard(412323507,[[11773779599,15.6,'南门'],[11773779601,9.3,'西门']])
 path(175210693,4.38,'drive')
 path(227668230,8.36,'street','北土城西路')
 path(144929519,8.36,'street')
 path(144929520,4.54,'drive')
 path(1286866150,6,'street','学院路')
 path(1463404362,6,'street')
 path(136702241,6,'street')
 path(26679432,8.2,'street')
 path(120492004,8.2,'street')
 lane(144929519,1.38,9,5)
 lane(227668230,-1.38,9,5)
 path(1267712270,6.33)
 // OSM way 1267712271 and the northern return of the U overlap in plan.
 // Retain the part up to the courtyard access, then follow the free frontage.
 const west=raw(1267712271),u=raw(1468560734)
 const junction=crossing(west,1,0,(u[13][0]+u[8][0])/2)
 path([west[2],west[1],junction],3.8)
 path([junction,[u[8][0],u[8][1]-2.38],[u[7][0],u[7][1]-2.38],west[0]],3.71)
 path([junction,[-47.17,9.64]],4.15,'pave')
 // OSM way 1468560734. The corner classroom photographed from the main
 // drive has one white-tiled east return. Cut along that wall, not a diagonal
 // over the corner. The south frontage is all windows (gallery 1,2,5).
 const wing=ix=>ix.map(i=>u[i])
 const opt=i=>({baseKey:'w1468560734',heightKey:'g'+i,uncertain:true})
 const eastJoin=crossing(u,6,7,u[12][1],1)
 const book=building(wing([0,1,2,3,4,12,13,14,15]),'图书馆',4,'ribbed','e',{...opt(79),indoors:'library',facade:'artsLibrary',photo:'garden12',
    height:20.331,heightSource:'photo',measure:'根据校方景观 6 和 2025 年文化周合照的竖向遮阳板与教学楼交角拟合。屋顶和地面高程未实测，遥感高度约 17 米。'})
 const edu=building([u[4],u[5],u[6],eastJoin,u[11],u[12]],'教学楼',6,'office','e',{...opt(80),indoors:'class',facade:'liberal',photo:'garden13',
    height:23.97,heightSource:'photo',measure:'海淀区批复六层。按学院景观 1、5、6 中窗带、东南角和内院立面拟合。遥感高度约 18 米，东入口包含五级台阶。'})
 building([eastJoin,u[7],u[10],u[11]],'办公楼',6,'brick','w',{...opt(82),photo:'garden13',facade:'artsOffice',
    height:23.21,heightSource:'photo',measure:'学院景观 5 的连排窗组和西侧校园照片中的低层白色外墙。北侧退台层数和分段仍不清晰。'})
 building(wing([7,8,9,10]),'实验楼',5,'blush','s',{...opt(82),measure:'学院路校图标名。按连体建筑北翼分段，西侧凸出部分边界缺少室外近照。'})
 const stair=(b,pt,angle,half,h,d,lip,n)=>{
   const loc={x:p.offset.x+pt[0],z:p.offset.z+pt[1]}
   b.stairs={...loc,kind:'flight',angle,half,h,d,lip,n}
   p.terraces.push(b.stairs)
   return b.stairs
 }
 stair(edu,[-5.12,46.86],HALF,5.28,.815,4.15,2.274,5)
 stair(book,[-57.96,21.05],HALF,5.46,.6,3.75,2.43,4)
 area(-36.94,18.62,40.52,40.72,'warm')
 area(-47.95,-2.15,17.12,6.87)
 // The photographed stone bed is much nearer to the photographer than
 // the centre of the court. See tools/arts-solve.py, on the floor plane.
 prop('gardenRock',-29.64,11.27,1.998)
 prop('pergola',-39.261,31.53,'s')
 trees('plane',.72,[-32.05,17.71],[-42.32,21.71],[-54.86,12.96])
 // The two northern footprints exist in the CBMF layer. The upper storey
 // count on the western wing needs verification, so leave the roof unlabelled.
 building('b54','西北侧楼基',0,'spire','s',{flat:true,measure:'西北角公开轮廓与校方插图的层次不一致，仅显示轮廓。'})
 building('b18','融创大厦',8,'office','s',{heightKey:'g75',entrance:true,uncertain:true,measure:'北侧大厦的两块轮廓在公开数据中分开，图示连接关系与分层待核。'})
 building('g192','研究生一号公寓',1,'dorm','s',{trim:['x',1.52,47.69],flat:true,measure:'校图显示公寓，遥感层在这条轮廓内的最高值只有约 2 米，暂不拉高。'})
 building('b65','研究生二号公寓',2,'silver','w',{photo:'garden10',facade:'athleticWall',height:6.96,heightSource:'photo',uncertain:true,measure:'球场北侧的东西向矮楼。按校方景观 8 的西墙檐线拟合约 7 米，2025 年文化周照片可见两排窗。CBMF 估计 13.36 米。'})
 building('b50','后勤楼与浴室',2,'warm','w',{sample:'P95'})
 // The south and west returns of CMAB record c88 match the court in
 // 1468560734. Register the theatre only by translation using these two corners.
 const westFoot=raw('c88')
 const dx=u[0][0]-westFoot[0][0],dz=u[12][1]-westFoot[16][1]
 const c=raw('c119').map(([x,z])=>[x+dx,z+dz])
 const record={baseKey:'c119',matched:'w1468560734',shift:[dx,dz]}
 // In the two views the tall dormitory is behind the north annexe,
 // and the low white return of 致远楼 is contiguous with the south end.
 // Break the shared outline at the two *inside* corners of c119.
 const turn=crossing(c,24,25,c[4][1],1),other=crossing(c,16,17,c[8][1],1)
 const theater=building([c[0],c[1],c[2],c[3],c[4],turn,c[25]],'文理剧场',4,'theatre','w',
   {...record,height:17.877,uncertain:true,heightSource:'photo',photo:'garden14',facade:'theatre',indoors:'theatre',
    measure:'球场与主路两个视角的檐线交会约 17.9 米。北端能看到架空柱列、学知书院题字和风管。剧场入口平台约 2.7 米。'})
 const east=raw(412323507)
 const north=building([...c.slice(8,17),other],'学知楼',11,'warm','n',
    {...record,height:36.1,heightSource:'photo',photo:'garden10',uncertain:true,trim:['x',0,east[4][0]],
     measure:'学院球场原图的西北屋角与北立面相交约 36 米，宿舍介绍称 11 层。遥感栅格约 19 米，不能反映整栋楼高。'})
 building([...c.slice(4,9),other,...c.slice(17,25),turn],'致远楼',7,'dorm','s',{...record,heightKey:'g93',trim:['x',0,east[4][0]],
    height:21.326,heightSource:'photo',photo:'garden10',facade:'artsDorm',uncertain:true,measure:'球场照片西侧白瓷砖端墙可辨楼名、窄对窗和水平腰线。与文理剧场共用屋角拟合。'})
 const westAngle=Math.atan2(c[0][1]-turn[1],turn[0]-c[0][0])
 const show=stair(theater,[crossing([turn,c[0]],0,1,35.69,1)[0]-.44,35.69],westAngle,3.52,2.73,8.32,2.8,17)
 path([[.12,16.5],[30.4,15.5],[33.61,8.43],[63.14,7.91],[69.58,14.39],[86.2,12.3]],3.32,'pave')
 area(15.98,47.15,26.9,62.31,'pave')
 area(-28.06,67.83,68.3,16.3,'warm')
 path([[-79.7,-11.82],[-77.55,64.61],[-62.06,64.53],[-1.12,65.82]],4.14,'pave')
 // The OSM sports object covers the whole strip. Its shorter northern
 // courts share the long axis, with the separate green field to the south.
 const multi=fit(polygon(raw(751770690)),'s')
 const unit={sourceKey:'w751770690',basis:'plan'}
 for(const [i,kind] of ['basket','tennis'].entries())sport(...atCourt(multi,.25+.5*i,.224),multi.w/2,multi.d*.448,kind,multi.angle,unit)
 sport(...atCourt(multi,.5,.724),multi.w,multi.d*.552,'football',multi.angle,{...unit,fw:multi.w-3.8,fd:multi.d*.552-5.83})
 // Common scale from the low flagpole base and the three roof edges
 // in gallery 4. There is a single inscribed stone, not a university gate.
 trees('pine',1.234,[9.46,34.41])
 Object.assign(p.trees.at(-1),{layered:true,referenceH:11.77,radius:4.65})
 prop('flag',12.31,39.56,'s','',{short:true})
 prop('artsStone',15.15,39.35,-.48)
 trees('plane',.961,[-15.02,62.31],[-7.14,62.41],[-2.48,53.2],[-2.6,29.5],[-2.62,24.5],[-2.56,19.1],[-2.61,13.1],[-2.65,7.14],[-2.61,2.13])
 row([-58.04,60.72],[-13.46,60.87],13,'green',.75)
 spawn(.47,88.63,-.22)
 ride('car',-13.86,65.94,HALF,0x435477)
 ride('scooter',5.4,57.82,0,0xeba739)
 loop([.37,76.5],[-.42,-18.38],[-38.51,-18.48],junction,[-77.8,-14.38],junction,[-38.51,-18.48],[-.42,-18.38])
 loop([-47.03,-12.6],[-47.2,8.89],[-48.7,27.72],[-29.94,28.18],[-29.74,5.97],[-47.1,6.23])
 loop([.31,81.59],[8.97,63.23],[10.3,43.67],[4.91,17.5],[30.4,15.5],[33.61,8.43],[61.91,8.11],[33.61,8.43],[30.4,15.5],[4.91,17.5],[.3,29.74])
 stop(.32,76.32,.52,83.8)
 stop(22.64,35.48,show.x-p.offset.x,show.z-p.offset.z)
 stop(-46.87,-15.67,-52.21,-40.59)
 stop(-49.73,21.05,-57.96,21.05)
 stop(2.91,46.86,-5.12,46.86)
 stop(67.95,14.59,74.8,27.53)
 race('文理小环线',72,[.4,78.1],[-.49,-18.29],[-38.56,-18.32],junction,[-46.25,23.1],junction,[-38.56,-18.32],[-.49,-18.29],[.31,65.8])
}

export function waiguan({p,raw,at,ring,prop,spawn,building,path,zone,area,sport,field,yard,trees,row,stop,spot,ride,lane,loop,race}){
 p.street='黄寺大街'
 // Four parts of the western silhouette share edges. The same vertex
 // sequence can be audited directly from the three source rings.
 p.outside=p.outside.filter(a=>!['w631912908','w631912909'].includes(a.sourceKey))
 const outline=ring('b33'),edge=ring('b51')
 for(const [sourceKey,points,h] of [
    ['b33',[outline[0],edge[2],edge[3],...outline.slice(5)],53.265],
    ['b21',ring('b21'),55.134],['b62',ring('b62'),55.134]
 ]){
    p.outside.push({...extents(points),ring:points,sourceKey,height:h,redEstate:true})
 }
 const main=raw(631912899),w=polygon(main)
 // South face, from the western return. The photographic solution places
 // the passage at 40.5 m along the face, below the three-storey bow.
 const westEnd=perimeter(fit(w).ring)[fit(w).front]
 const axis=westEnd.b.x+40.5*Math.cos(westEnd.angle)
 const room=fit(w),r=raw(956330721),gatePt=crossing(r,1,2,axis)
 yard(956330721,[[gatePt,13.1,'南门',null,{underTower:true,forecourt:53.12}]])
 path(1081193429,12.21,'street','黄寺大街')
 path(60110713,5.3,'drive','外馆后身')
 path(631912910,5.2,'drive')
 lane(1081193429,2.72,7,3)
 const portal={axis,width:9.84,clearance:5.404}
 const hall=building(631912899,'教学办公楼',10,'teacher','s',{code:'02',photo:'wgr4',portal,indoors:'class',insideLibrary:true,
   height:room.w*38.558/87.259,heightSource:'photo',passColor:0xb8aa92,uncertain:true,
   measure:'2 号楼南面按校方 1919 像素原图重投影。开口中线距西端约 40.5 米，东段少一层。北侧通道柱间约 5.9 米。图书馆位于 3 至 5 层，具体入口路径未核实。'})
 building(631912901,'教学办公楼东翼',5,'teacher','s',{uncertain:true,measure:'东端另有独立轮廓，屋顶落差据遥感资料，背面门窗待核。'})
 building(631912894,'男生宿舍',3,'teacher','n',{code:'05',photo:'tc-2026',measure:'北面 5 号楼标识与育师苑可见，照片没有覆盖全部窗格和室内。'})
 const inner=raw(631912897),a=middle(inner[3],inner[2])
 const sep=Math.atan2(inner[3][1]-inner[2][1],inner[2][0]-inner[3][0])
 const court={...xy(a),angle:sep}
 const cp=(x,z)=>pair(local(court,x,z))
 p.teacherYard={...at(...a),angle:sep}
 const measured={photo:'tc-2026',heightSource:'photo',uncertain:true}
 const lab=building(631912895,'实验楼',7,'cream','e',{...measured,code:'01',height:25.626,
    measure:'教师教育实验中心正面依据视频第 28、30 秒。保留 OSM 轮廓，东北角在照片中的投影内缩约 1.8 米。'})
 building(631912896,'食堂',3,'canteen','e',{uncertain:true,measure:'校图食堂西部，东侧入口在临球场的玻璃立面。西部外墙待核。'})
 // The east face is visible from the two courts. Keep the existing western
 // survey polygon. Its neighbour g115 supplies the western edge of this part.
 const rear=raw('g115')
 const food=building([cp(-23.46,12.354),cp(-23.46,32.901),cp(-46.19,32.901),rear[1],rear[2],rear[3],rear[0]],'食堂东侧',3,'canteen','e',
   {...measured,baseKey:'g115',front:0,evidence:'photo',height:10.884,indoors:'canteen',
    measure:'第十五食堂。玻璃正面按球场和合影反算。后部接到 GBA 分段，两个轮廓之间的连接和室内净深未核实。'})
 const east=perimeter(food.ring)[food.front]
 const north=perimeter(hall.ring).find(e=>e.len>70&&Math.cos(e.angle)<0)
 p.terraces.push({...east,kind:'flight',half:5.547,d:2.134,h:.417,lip:1.114,n:3},
   {...local(north,(p.offset.x+axis+.651-north.x)/Math.cos(north.angle)+14.133,0),angle:north.angle,kind:'flight',half:1.71,d:1.43,h:.323,lip:.656,n:2})
 building(631912897,'办公楼',2,'teacher','s',{...measured,height:7.488,code:'04',measure:'2023 年操场照片和 2026 年探校能核对两层窗带、中央屏、门、外机及两侧绿植。'})
 building(631912898,'宿舍楼',3,'warm','s',{...measured,height:11.293,code:'03',measure:'屋脊由升旗照片和球场视角对照。台阶及外廊后方的住宿区域不开放。'})
 const room6=building('g121','实训基地',2,'silver','w',{code:'06',trim:['z',r[4][1],0],entrance:true,uncertain:true,photo:'tc-2024',
    measure:'树后可见深灰竖格栅与蜂巢展示墙，轮廓取遥感交集。入口和背面待核。'})
 // Two courts separated by the aisle, a blue lane running behind their south posts.
 area(...cp(.3215,18.944),40.492,33.499,'sprint',sep)
 for(const x of [-10.529,11.172])sport(...cp(x,18.944),18.79,33.499,'basket',sep,{basis:'photo',fw:15.027,fd:29.086})
 const drive=crossing(raw(1081193429),1,2,axis)
 path([drive,gatePt],7.39)
 path([gatePt,[axis,3.65]],8.07,'pave')
 area(axis,39.17,49.87,10.44,'pave',room.angle)
 area(...cp(-.4,18.83),47.15,37.34,'pave',sep)
 path([cp(-26.47,39.95),cp(28.12,41.12),[89,1.7]],6.174,'pave')
 path([cp(-21.61,42.25),cp(-21.63,2.81)],3.52,'pave')
 path([cp(-21.37,1.303),cp(19.11,1.303)],2.45,'pave')
 path([cp(19.85,1.03),cp(20.56,36.1)],3.15,'pave')
 path([[-57.81,3.82],[-26.02,1.02]],3.45,'pave')
 path([[-26.48,24.43],[-21.74,24.37],[-22.8,5.53]],3.35,'pave')
 area(...cp(37.89,19.75),32.227,31.667,'grass',sep)
 area(...cp(-.875,45.392),22.05,4.392,'grass',room.angle)
 area(...cp(18.621,45.45),6.516,5.468,'grass',room.angle)
 area(...cp(41.84,46.357),16.302,3.31,'grass',room.angle)
 prop('flag',...cp(29.364,34.432),sep,'',{slim:true,top:11.975})
 trees('green',1.04,cp(25.91,30.274),cp(31.11,22.24),cp(36.68,23.05),cp(44.79,19.63),cp(24.18,12.71))
 trees('plane',1.52,cp(24.24,24.62),cp(36.43,18.01),cp(40.16,10.27))
 trees('green',.715,cp(-9.347,44.18),cp(-3.35,44.82),cp(5.9,45.75),cp(9.173,45.144))
 trees('plane',.51,cp(19.922,43.922),cp(38.22,46.08))
 trees('plane',1.09,[49.28,41.71])
 trees('green',.614,[38.92,40.313])
 row([61.12,42.1],[88.51,40.38],5,'plane',1.02)
 row([-53,45.41],[-20.75,43.83],6,'green',.81)
 spawn(axis+1.45,62.41,-.077)
 ride('car',6.18,46.14,HALF-.041,0xb0b4af)
 ride('scooter',...cp(11.182,42.961),0,0xf3b237)
 loop([axis,44],[axis,3.72],cp(-19.03,40.88),cp(-21.11,38.95),cp(-19.03,40.88),[axis,3.72])
 loop(cp(-21.15,39.82),cp(-21.31,2.082),cp(19.56,1.86),cp(20.71,39.74))
 loop(cp(-21.11,40.41),cp(-31.95,34.64),cp(-45.935,34.76),cp(-31.95,34.64),cp(-21.11,40.41),[-23.04,22.71])
 stop(axis,41.66,axis,26)
 stop(...cp(.82,38.421),...cp(.82,18.944))
 stop(...cp(48.48,27.093),57.66,-13.23)
 spot(food,4.28)
 spot(lab,6.08)
 race('穿过教学楼',49,[axis,41.6],cp(27.25,40.68),cp(-21.13,40.25),cp(-21.48,2.14),cp(20.61,1.97),cp(20.54,39.65),cp(27.25,40.68),[axis,41.6])
}

export function honglingjin({p,raw,at,spawn,building,path,zone,area,sport,yard,prop,trees,row,stop,spot,ride,lane,loop,race}){
 p.street='滨河路'
 // There is no OSM area for this site. Use the campus map for the courtyard
 // limits, northern gap and southern axis, without claiming a cadastral fence.
 const west=raw(764438348),back=raw('g317')
 const south=middle(back[1],back[2])[0]
 const front=raw(764438345)
 const passage=(front[3][0]+front[2][0])*.5
 const north=-155.8
 const hard={uncertain:true,heightSource:'photo'}
 const nw=building(764438348,'创业孵化基地与食堂',2,'blue','e',{...hard,height:8.533,code:'01 / 03',indoors:'canteen',photo:'bcD1',
    measure:'西北角两项功能合用一条轮廓。学院使命墙朝东，四个拱口见学院相册。室内分界与餐厅入口仍待核。'})
 building(764438347,'学生公寓',7,'dorm','s',{...hard,height:27.018,code:'02',photo:'bcK1',
    measure:'朝球场的南面按两张球场照和升旗照片调整。低层被遮挡，楼高与 GBA 估值差别较大，尚无工程记录核对。'})
 const hall=building(764438346,'教学楼',9,'business','n',{...hard,code:'04',indoors:'class',photo:'bcJ1',eave:36.87,height:40.681,
    measure:'球场照与主入口照对应同一东侧竖塔。入口在北面，首层上方八排窗，主檐约 37 米，东端更高。GBA 高度约 21 米，照片比例受裁切影响。'})
 const lib=building(764438345,'图书馆',2,'olive','n',{...hard,height:8.972,indoors:'library',portal:{width:3.36,clearance:3.314,axis:passage},photo:'bcE1',
    measure:'按图书馆和学院简介两张照片，外楼梯在西，水池在东。门洞中线取自公开轮廓中段，两层的互动入口用于游戏。'})
 building('g317','简易楼',2,'cottage','s',{portal:{width:11.73,clearance:3.58,axis:south},arched:true,uncertain:true,
    measure:'校图示有中间通道，朝向滨河路。开口宽高及南侧门房没有测绘依据。'})
 for(const [k,n] of [[764438349,1],[764438343,1],[764438344,2]])building(k,'',n,'warm','e',{measure:'沿西侧道路的附属轮廓，仅按底图保留。对应校图楼名仍待核。'})
 const toRaw=a=>[a.x-p.offset.x,a.z-p.offset.z]
 const edge=perimeter(hall.ring)[hall.front]
 const ne={...edge.b,angle:edge.angle}
 const pt=(x,z)=>toRaw(local(ne,x,z))
 const corner=pt(19.282,28.584)
 // The red north gate in the flag-raising view stands slightly east of
 // the pole. The north driveway and its west grass edge share this axis.
 const cx=corner[0]+4.69
 yard([[west[0][0],north],[99.9,north],[102.6,0],[west[3][0],-3.6]],[[[cx,north],8.1,'北门'],[[south,0],14.6,'南门']],'',false)
 building([pt(-11.323,-1.772),pt(0,-1.772),pt(0,-16.139),pt(-11.323,-16.139)],'教学楼东侧附楼',3,'business','n',{...hard,wingOf:'04',height:13.513,evidence:'photo',photo:'bcL1',
   measure:'东侧三层附楼在球场视角完整可见，外墙位置由教学楼东北角和球场照片反推。没有独立地图编号。'})
 const stair=(b,q,angle,half,h,d,lip,n,fields={})=>{
   const t={...q,kind:'flight',angle,half,h,d,lip,n,...fields}
   b.stairs=t;p.terraces.push(t)
   return t
 }
 stair(hall,local(ne,10.025,1.072),edge.angle,4.496,.596,3.251,1.873,4)
 const m=perimeter(nw.ring)[nw.front]
 stair(nw,local(m,m.len/2+1.741,0),m.angle,1.642,3.51,7.918,1.733,20)
 const la=perimeter(lib.ring)[lib.front],lc={...local(la,(p.offset.x+passage-la.x)/Math.cos(la.angle),0),angle:la.angle}
 stair(lib,local(lc,13.844,5.505),la.angle-HALF,1.989,3.469,8.061,2.099,20,{topTurn:-1})
 p.terraces.push({angle:la.angle,half:1.085,kind:'podium',h:3.469,d:3.95,...local(lc,12.816,.032)})
 path(1270308085,8.7,'street','朝阳北路')
 path(150595802,8.7,'street')
 path(169067051,5.4,'street')
 lane(1270308085,-1.24,9,4)
 lane(150595802,1.24,9,4)
 const river=raw(233211716)
 p.river={center:river.map(a=>at(...a)),width:19,sourceKey:'w233211716'}
 path(river.map(([x,z])=>[x,z-12.5]),3.2,'pave','二道沟')
 path(river.map(([x,z])=>[x,z-18.7]),4.7,'drive','滨河路')
 path([[cx,-173],[cx,-113.2]],8.06)
 path([[-30.83,-113.2],[59.37,-113.2]],5.21)
 path([[-30.83,-113.2],[-29.46,-76.71],[-27.3,-34.6]],5.6)
 path([[59.31,-124],[59.32,-88],[55.68,-79.1],[55.4,-35.41]],3.19,'pave')
 path([[-29.46,-76.71],[passage,-76.88],[55.56,-77.17]],5.88,'pave')
 path([[-27,-34.62],[south,-34.95],[54.4,-35.4]],3.98,'pave')
 path([[passage,-77.03],[passage,-43.5],[south,-35.1],[south,5.4]],3.24,'pave')
 path([[-32.7,-9.2],[94.4,-8.37]],5.2)
 path([[-8.25,-113.21],[-7.89,-76.59]],4.2,'pave')
 area(21.7,-115.11,68.6,20.48,'pave')
 area(24.17,-68.69,59.89,14.427,'warm')
 area(2.8,-6.45,69.8,9.46)
 area(34.61,-42.49,32.6,8.9,'grass')
 area(-6.1,-43.32,28.47,9.12,'grass')
 area(-17.91,-94.26,13.61,31.51,'grass')
 area(...pt(26.66,28.222),14.24,18.399,'grass',ne.angle)
 area(44.621,-126.942,35.79,14.511,'pave')
 prop('earth',...pt(22.654+3.834*Math.cos(.77),24.397+3.834*Math.sin(.77)),ne.angle-.77)
 prop('flag',...corner,ne.angle-1.295,'',{slim:true,top:12.697})
 prop('commercialSign',...pt(30.48,11.276),ne.angle)
 prop('vineWalk',-17.442,-92.38,HALF)
 prop('sprintLanes',96.065,-73.79,0)
 // Shrub border and the line of trees behind the outdoor stair in the two library views.
 row([-1.74,-63.46],[-17.643,-64.21],4,'green',.858)
 trees('plane',.894,[37.832,-61.76],[44.573,-62.29])
 row([56.76,-82.43],[57.33,-64.44],4,'green',.916)
 row([39.56,-147.46],[39.73,-134.12],3,'plane',.963)
 area(23.478,-82.714,50.69,5.613,'grass')
 // Four courts, three fenced net courts and the three straight lanes
 // visible on the east side. There is no oval track around this site.
 zone([[56.7,-128],[98.24,-128.7],[100.99,-19.19],[56.7,-18.69]],'sprint')
 for(let i=0;i<4;i++)sport(76.4,-78.25+16.59*i,32.5,16.31,'basket',.001,{basis:'plan'})
 for(let i=0;i<3;i++)sport(78.63,-120.55+12.16*i,27.8,12.1,'tennis',.001,{basis:'plan'})
 row([40.39,-107.57],[42.91,-107.57],2,'green',.528)
 row([27.58,-106.46],[2.45,-106.29],5,'green',.554)
 row([-22.81,-107.73],[-21.5,-80.86],6,'green',.91)
 row([-5.32,-108.4],[-5.43,-84.65],5,'plane',.952)
 trees('pine',1.161,[-11.83,-80.91]);p.trees.at(-1).layered=true
 row([-20.8,-31.4],[3.1,-31.4],5,'green',.83)
 row([17.93,-31.5],[47.3,-31.5],6,'green',.75)
 row([-32.41,4.8],[-2.5,5.6],5,'plane',.84)
 row([20,6.8],[89.4,8.11],10,'plane',.84)
 for(let i=0;i<8;i++){
    const x=45.13-i*6.168
    trees('plane',1.193,[x,-81.36]);p.trees.at(-1).ginkgo=true
    prop('parkSeat',x,-80.13,0)
    if(i%2===0)prop('parkLamp',x-2.95,-80.213,0)
 }
 spawn(cx-.68,-159.56,PI+.08)
 ride('car',-24.93,-106.61,PI,0xbe482f)
 ride('scooter',2.7,-7.17,0,0x63bea9)
 // Clear the existing tree at the bend with the walk and race lines.
 const turn=[59.31,-84.24],northEast=[59.31,-113.59],southEast=[55.53,-77.13]
 loop([south,-4],[south,-34.98],[passage,-43.5],[passage,-76.73],[-29.46,-76.68],[-27.2,-34.65],[south,-34.98])
 loop([cx,-151],[cx,-113.45],northEast,turn,southEast,[-29.46,-76.86],[-30.83,-113.52],[cx,-113.45])
 loop([51.75,-35.06],[55.43,-35.16],southEast,[passage,-76.76],[passage,-43.4],[south,-34.99])
 stop(south,3.13,south,-8)
 stop(35.32,-77.01,16.31,-58.1)
 stop(...pt(10.025,10.82),...pt(10.025,0))
 stop(...pt(11.98,33.19),...pt(34.38,33.23))
 stop(...pt(30.16,40.32),...pt(34.38,40.42))
 stop(44.3,6,44.5,19.45)
 race('二道沟折返跑',76,[south,-8.15],[south,-35.1],[passage,-43.5],[passage,-76.74],southEast,turn,northEast,[cx,-113.32],[cx,-140.2],[cx,-113.32],[-30.83,-113.2],[-29.65,-76.74],[passage,-76.74])
}

export function fatou({p,spawn,raw,building,path,zone,area,sport,field,yard,prop,trees,row,stop,spot,ride,lane,loop,race,circuit}){
 p.street='金蝉南路'
 const south=raw(1267707507),ay=raw(630722171)
 yard(630722170,[[11773755107,10.7,'北院南门']],'北院')
 yard(630722171,[[11773755106,10.31,'南院北门'],[south[1],14.54,'南院南门']],'南院')
 path(1052210051,6.84,'street','金蝉南路')
 path(33615559,6.84,'street')
 lane(1052210051,1.57,5.88,3)
 path(1058131114,7.32,'street','垡头路')
 path(33615638,7.32,'street')
 path(1058131116,8.23,'street')
 path(1322065049,8.23,'street')
 path(173053057,4.76,'drive')
 path(253784666,4.76,'drive')
 for(const n of [1267707505,1267707506,1267707507])path(n,5)
 lane(1058131114,1.86,7.88,4)
 // North. The quadrangle, auditorium and L-shaped administrative block
 // come from three different public ways. The west wing is not a detached block.
 const hard={uncertain:true,heightSource:'photo'}
 const lab=building(1267707499,'综合楼',7,'red','s',{...hard,indoors:'class',photo:'ftfull2',height:26.213,eave:22.913,
    measure:'从南院拍摄的高处照片可见红色长墙、两段加高体量与楼顶校名。正面按六排窗和东端加高一层处理。树后的门位和背面待核。'})
 const auditorium=building(1267707504,'北院报告厅',2,'blush','n')
 const food=building(1267707500,'北院食堂',3,'blush','w',{indoors:'canteen'})
 building(1329825178,'行政楼',5,'red','s',{heightKey:'g94',entrance:true})
 building(173183389,'3 号学生公寓',5,'blush')
 building('g337','北院南平房',1,'warm','n',{sample:'P50'})
 building('g364','北院北平房',1,'warm','s')
 const small=field(173183464,'track',{noBall:true})
 path([[49.2,121.6],[72.13,116.21],[69.47,66.77],[54.34,6.93],[43.25,-15.7]],5.8)
 path([[-28.68,115.96],[18.73,117.55],[49.2,121.6]],4.54)
 path([[69.47,66.77],[67.44,56.32],[43.5,56.79],[15.2,56.11],[15.66,67.19]],3.72,'pave')
 path([[44.87,4.7],[115.91,7.14]],4.24)
 path([[70.23,69.42],[106.49,67.39]],3.6,'pave')
 path([[60.87,118.5],[100.23,116.21]],3.34,'pave')
 area(23.71,116.2,99.32,17.53)
 area(48.58,126.13,12.81,15.4,'warm')
 area(17.54,69.44,46.1,26.78)
 row([-12.12,-19.14],[-13.8,48.38],11,'plane',1.08)
 row([-30.53,-21.73],[-30.1,51.8],11,'plane')
 row([41.82,-15.54],[44.21,51],9,'plane',.85)
 row([68,15.64],[77.96,56.86],6,'green')
 row([-26.3,121.14],[30.42,121.65],8,'green',.86)
 row([2.33,135.53],[35.57,136.08],5,'green',.68)
 row([85.11,137.26],[117.67,138.24],6,'green',.84)
 // OSM control 173183428, south front x 40.382–90.154. The door is east
 // of the mid-point. Solve against the two photographs and the autumn film.
 const teaching=building(173183428,'南院教学楼',7,'ivory','s',{...hard,indoors:'class',height:29.413,photo:'ftfull1',
    measure:'南侧主立面有五排连窗，门廊占下部两层。楼高按招生照及秋景视频推算，明显高于轮廓库的 16 米。侧后方、室内和台阶进深仍有偏差。'})
 const e=perimeter(teaching.ring)[teaching.front]
 teaching.stairs={...local(e,7.877,0),angle:e.angle,kind:'flight',half:7.181,h:1.397,lip:4.836,d:7.83,n:9}
 p.terraces.push(teaching.stairs)
 const dining=building(1267707501,'南院食堂',3,'canteen','w',{indoors:'canteen'})
 building(1267707502,'2 号学生公寓',5,'silver','w')
 building(1267707503,'1 号学生公寓',5,'mint','w')
 building(1267707508,'工艺楼',4,'ivory','e',{...hard,height:18.664,eave:15.465,indoors:'maker',photo:'ftfull2',
    measure:'招生俯拍与秋景视频中可以对上橙色窗间板、四排窗和东面创格空间入口。平台、屋顶小间根据斜视比例恢复，室内为互动布景。'})
 building('c49','南院北平房',2,'ivory','s',{...hard,heightKey:'g105',height:7.895,eave:3.492,photo:'ftfull2',
    measure:'操场北侧为两端低、中段高的连排房。校图统称平房，照片可见中段两排窗，未把整排都建成两层。'})
 building('g300','南院西平房',1,'warm','e')
 // A single outline encircles the track, the west straightaway and all
 // six small courts. Colours and the clear gaps follow the sports photo.
 zone(173183467,'sprint')
 const left=sport(8.734,241.36,41.5,89.12,'track',-.01325,{fw:27.273,fd:49.324,goalW:4.54,gh:2.03,sourceKey:'w173183467',basis:'photo',fatou:true})
 for(let x of [38.903,58.58]){
    for(let z of [207.654,238.412])sport(x,z,18.87,30.721,'basket',0,{sourceKey:'w173183467',basis:'photo',fw:14.023,fd:26.678})
    sport(x,273.512,18.87,33.553,'tennis',0,{sourceKey:'w173183467',basis:'photo'})
 }
 path([[68.2,172.9],[68.98,181.07],[77.72,186.15],[78.14,295.52],[70.57,303.18]],6.25)
 path([[-19.93,187.69],[23.66,181.62],[68.98,181.07]],4.2)
 path([[-7.65,188.17],[-6.8,175.97]],3.17,'pave')
 path([[-20.64,187.43],[-18.61,301.11],[20.86,303.67],[70.57,303.18],[96.11,303.7]],4.32,'pave')
 path([[96.11,303.7],[103.45,283.49]],4.19)
 path([[20.86,303.67],[21.21,354.73],[26.32,374.79],[31.4,411.63],[69.55,416.4]],5.32)
 path([[26.32,374.79],[66.68,379.76],[87.17,379.71]],4.44)
 area(70.93,390.26,39.84,52.1,'warm',teaching.angle)
 area(69.48,426.91,21.6,27.38,'pave')
 area(14.66,309.52,40.11,23.38)
 area(105.8,233.31,34.41,12.19)
 area(73.95,179.07,14.42,15.12)
 // The boundary opening and the freestanding masonry pillar are not
 // co-located. OSM 1267707507 continues down to the kerb.
 p.gates.find(g=>g.name==='南院南门').underTower=true
 prop('fatouGate',63.609,420.733,'s')
 prop('fatouMotto',71.295,396.832,'s')
 prop('flag',71.295,395.832,'s','',{top:8.987,slim:true,short:true})
 const radius=9.754,ax=71.295,az=396.832
 const island=[[ax-radius,384.271],[ax+radius,384.271]]
 for(let k=0;k<=32;k++)island.push([ax+radius*Math.cos(PI*k/32),az+radius*Math.sin(PI*k/32)])
 zone(island,'grass')
 // Trees are groups anchored on the published images. Only landmark
 // trees are distinguished. Other trunk positions are not surveyed.
 const special=(x,z,kind,scale,extra)=>p.trees.push({x:x+p.offset.x,z:z+p.offset.z,kind,scale,...extra})
 for(const side of [-1,1]){
   special(73.14+side*11.39,369.15,'pine',1.11,{layered:true})
   special(73.14+side*14.22,372.051,'pine',.969,{layered:true})
   special(ax+side*5.45,386.39,side<0?'bloom':'pink',1.08,{radius:2.877,referenceH:6.649})
   special(ax+side*6.4,392.68,'green',.743,{maroon:true})
   special(ax+side*4.26,395.83,'green',.749)
 }
 special(52.46,388.36,'green',1.45,{ginkgo:true})
 special(92.31,388.75,'green',1.21,{ginkgo:true})
 special(54.83,401.56,'green',1.14,{ginkgo:true})
 row([44.67,376.21],[51.39,421.76],8,'green',1.2)
 row([94.26,396.14],[93.29,417.76],5,'pine',1.15)
 row([-14.78,384.84],[-13.11,427.57],7,'plane',1.2)
 row([-7.02,371.42],[1.74,421.79],9,'plane')
 trees('pink',.99,[54.37,423.32],[57.62,424.85],[49.54,427.81])
 row([85.17,306.83],[91.03,337.63],6,'green',1.2)
 row([30.66,307.71],[31.41,337.56],6,'plane')
 row([-22.78,201.16],[-21.7,278.5],12,'plane',1.28)
 row([74.15,195.45],[74.95,280.8],11,'plane',1.264)
 row([81.2,196.42],[81.47,281.82],11,'plane',1.05)
 for(let k=0;k<6;k++)prop('fatouLight',81.12,200.72+k*16.63,'w')
 row([5.37,154.63],[53.3,155.77],7,'green',.74)
 // Inverting the line of sight from ftfull2 at the south edge of the
 // tennis courts gives x 30.71–63.24, y 7.98–12.19. No surveyed tree points.
 for(const [x,referenceH] of [[30.71,7.98],[38.8,10.33],[46.34,10.86],[50.18,12.19],[57.61,11.58],[63.24,11.18]]){
   special(x,296.42,'green',1.11,{willow:true,referenceH,radius:4.181})
 }
 special(-10.92,184.01,'green',.841,{ginkgo:true})
 spawn(69.47,435.37,-.049)
 ride('scooter',76.87,417.51,0,0x56aaa8)
 ride('car',38.1,415.15,HALF,0xa1c2c6)
 ride('scooter',40.65,126.31,-HALF,0xbd6d45)
 const westLoop=[[69.29,439.46],[69.46,416.12],[64.14,409.52],[60.32,404.64],[57.82,397.73],[57.64,381.34],[66,378.74]]
 loop(...westLoop,[81.93,377.74],[84.29,383.84],[84.76,400.46],[80.68,406.91],[74.39,412.33],[70.81,417.19])
 loop([58.71,377.34],[29.09,375.76],[31.41,411.67],[60.27,415.4],[62.03,409.63],[57.32,400.43])
 loop([73.49,299.65],[21.2,302.91],[-18.6,301.1],[-19.47,188.51],[22.47,181.83],[68.98,181.27],[77.36,185.75],[78.11,295.52])
 loop([68.51,160.72],[68.08,182.46],[76.97,186.08],[77.91,262.32],[76.97,186.08],[68.08,182.46])
 loop([49.23,136.05],[49.27,121.47],[-19.32,114.96],[40.7,116.56],[71.83,116.17],[68.67,65.9],[71.83,116.17],[49.27,121.47])
 loop([60.1,9.2],[72.16,63.63],[42.58,56.92],[43.44,8.38])
 stop(72.97,378.543,73.14,363.48,{text:'面向七层教学楼，可以看到东侧斜翼。身后是旗杆、绿篱和弧形校训墙。'})
 stop(8.39,296.56,7.92,245,{text:'南院西侧是足球场与跑道，篮球和网球场排在东面。'})
 stop(68.52,158.71,49.61,141.26)
 spot(lab,10.27,7.68,{name:'北院综合楼'})
 spot(auditorium,5.41,0,{name:'北院报告厅',text:'小操场和综合楼之间，能看到这栋独立的报告厅。'})
 spot(dining,5.46)
 spot(food,9.11)
 circuit('南院弯道',62,left,3.117)
}

export function gongti({p,at,spawn,raw,building,path,zone,area,sport,yard,prop,trees,row,stop,spot,ride,loop,race}){
 p.street='白家庄西里'
 const wall=raw(671353179),street=raw(344021855)
 const west=crossing(wall,0,1,-33.535,1)
 // The official 2023 plan labels the east exit. The OSM polygon
 // cuts across the east wing and excludes the southern residence.
 const east=crossing(wall,2,3,raw('b41')[3][1]+3.495-4.1,1)
 yard(671353179,[[west,9.49,'西门',-HALF],[east,6.55,'东门']],'',false)
 path(344021855,5.26,'drive','白家庄西里')
 path(344021853,4.32,'drive')
 path(344021856,4.4,'drive')
 path(345411622,5.77,'drive')
 // Trim the two OSM service segments where they cut the GBA g89 outline.
 const left=raw('g89')[2],way=raw(345411623)
 path([way[0],crossing(way,0,1,left[1]+2.1,1)],4.44,'drive')
 path([crossing(raw(514347566),1,2,left[0]+1.17),raw(514347566)[2]],4.08,'drive')
 const lab=building(347403590,'实验楼',6,'mint','s',{photo:'labCourt',
    measure:'实验楼以校图和公开轮廓定位。2024 年改造后，学院将其中四层划为学生宿舍区。下部窗型取自庭院照片，六层及双入口参照校图。被树冠遮挡的上部开间没有逐窗资料。'})
 // b35 has the entire recessed middle. b37 + a piece of b41 are its
 // returns. Use the end planes of this same set for the teaching and
 // office blocks. The OSM box alone has neither return. See robot-solve.py.
 const dx=4.03294-(-32.808+56.109)*.5,dz=11.42483-(7.912+7.93)*.5
 const aligned=key=>raw(key).map(([x,z])=>[x+dx,z+dz])
 const m=aligned('b35'),w=aligned('b37'),e=aligned('b41')
 const front=[w[3],w[4],m[2],m[3],m[4],e[3],e[4],e[5],e[6],e[7],m[0],m[1],w[1],w[2]]
 const ed=building(front,'教学楼',5,'teaching','s',{baseKey:'b35',shift:[dx,dz],height:24.095,heightSource:'photo',
   photo:'robotTeaching',indoors:'class',measure:'CBMF 窗间段和东西翼拼合。2023 至 2025 年照片可见中段 21 个窗位、前伸的两翼和南北两个入口。OSM 外框偏短，两侧屋顶细节仍待核。'})
 ed.central=m.map(([x,z])=>at(x,z))
 // The November 2024 west gate photograph resolves the entire western
 // frontage, including the extra pair of shuttered bays to the north.
 const office=building([[24.538,-44.054],[41.039,-44.054],e[3],m[4],m[3]],'综合楼',6,'robot','w',{
    baseKey:'b41',shift:[dx,dz],height:24.916,heightSource:'photo',indoors:'library',photo:'robotCourt',
    measure:'CBMF 仅覆部分，依据西门正面照校正北端、浅坡屋顶、楼梯和四组卷帘门。图书馆楼层据馆方指引，六层按室内照片和 14 × 9 米机器人足球场布置。背面未核实。'})
 const labCorner=raw(347403590)[2],lx=labCorner[0]-41.893,lz=labCorner[1]+56.74
 building(raw('b50').map(([x,z])=>[x+lx,z+lz]),'实验楼西翼',4,'warm','s',{baseKey:'b50',shift:[lx,lz],trim:['x',wall[0][0],-32.968],measure:'西侧红顶附楼只保留有公开轮廓的部分。航片屋顶还向南延伸，未将延伸段当成已核实墙面。'})
 const dorm=building(351854069,'宿舍楼',4,'dorm','n',{height:15.271,heightSource:'photo',photo:'robotDorm',
    measure:'朝向运动场的棕色外墙和楼层按 2025 年篮球赛与 2026 年春招照片定位。仅有公共区域外观。'})
 building('g103','西南附房',1,'warm','n',{measure:'校图注明食堂方向，2022 年校方报道写明食堂在校外。该处小楼用途未证实，未将其标为食堂。'})
 building('g89','球场东侧白楼',3,'lab','w',{photo:'robotSide',height:10.026,heightSource:'photo',
    measure:'使用东侧狭长的 GBA 轮廓。2025 年植树和 2026 年春招照片可见三排窗。这里只描述位置，楼名和北端延伸范围待核。'})
 const back=perimeter(office.ring)[office.front],ox=back.x-p.offset.x,doorX=ox-15.283
 const porch=m[3][1]-1.096
 function stair(x,z,angle,half,h,d,lip,n,data={}){
    const t={...at(x,z),angle,half,h,d,lip,n,kind:'flight',...data}
    p.terraces.push(t)
    return t
 }
 ed.north=stair(doorX,porch,PI,4.218,.282,2.002,1.33,2)
 ed.stairs=stair(5.722,8.649,.003127,5.347,.971,5.217,3.223,6)
 office.stairs=stair(ox,-28.28,-HALF,3.334,3.8,9.744,1.516,24,{landing:1.123})
 // Northern paved courtyard. The bulletin cases face the parked cars.
 area(.33,-32.86,87.92,42.25,'pave')
 path([[street[3][0]+1.84,west[1]],west,[ox-office.stairs.d,-32.02]],9.54,'pave')
 path([[-14.87,-53.8],[-15.15,-32.13]],4.83,'pave')
 path([[-43.04,-32.1],[-43.42,-14.63],[-44.51,16.17],[-44.61,57.87],[-42.18,72.17]],4.29,'pave')
 // Keep a verified view corridor between the classrooms and the track.
 area(.6,14.26,89.51,11.18,'pave')
 path([[42.24,17.56],[42.24,62.61],[40.33,70.83],[-42.18,72.17]],3.51,'pave')
 area(1.58,65.412,78.736,10.361,'grass')
 area(-.46,38.819,84.119,43.87,'sprint')
 const src={sourceKey:'w351854070',basis:'photo'}
 sport(-27.644,38.745,12.08,25.68,'tennis',.0034,{...src,fw:10.96,fd:23.78})
 sport(-13.724,38.566,11.37,20.02,'volley',.0034,src)
 for(let i=0;i<2;i++)sport(7.538+i*19.06,39.055+i*.371,17.77,31.196,'basket',-.01947,{...src,fw:15.606,fd:28.057})
 // Individual pits triangulated from matched views. Clearance on the
 // southern side is deliberately narrow. The wish tree has its own mesh.
 p.wishTree={...at(10.644,57.052),kind:'wish',caption:'同心树 · 海棠'}
 trees('plane',.94,[-4.17,29.49],[-4.92,43.87],[-12.39,57.16],[-4.81,57],[.85,56.86],[17.19,56.97],[20.39,57.03],[23.95,56.93],[30.91,56.66])
 trees('green',.77,[-2.49,15.6],[12.925,15.77],[24.652,17.38],[28.91,17.49,.45],[32.35,17.12])
 trees('plane',.99,[-44.11,-40.213],[-38.39,-40.612],[-34.19,-40.673],[-27.37,-41.42],[-20.338,-41.17],[2.722,-42.577],[9.573,-41.937])
 for(const x of [-19.161,-12.954,-7.763,-2.027,3.45])p.trees.push({...at(x,-25.091),kind:'green',scale:.674,referenceH:7.36,radius:3.475,willow:true})
 row([-29.51,67.2],[30.25,68.1],8,'plane',1.02)
 row([-44.69,17.14],[-44.71,47.61],5,'plane',.82)
 spawn(-56.926,-31.983,1.521)
 ride('scooter',-11.74,-25.54,-HALF,0x42acae)
 ride('car',-28.85,-20.16,PI,0x98a9b1)
 loop([-43.267,-32.235],[-18.05,-32.81],[-17.71,-45.01],[-17.97,-32.25],[10.95,-32.4],[11.03,-18.39],[1.72,-17.68],[.55,-31.64])
 loop([-44.41,-31.45],[-43.47,-12.98],[-43.48,16.14],[-24.38,19.91],[32.51,20.41],[-24.38,19.91],[-43.48,16.14],[-43.47,-12.98])
 loop([41.84,17.194],[42.62,69.81],[-38.54,72.11],[-42.69,59.03],[-42.71,17.09])
 stop(8.717,-32.174,ox,office.stairs.z-p.offset.z)
 spot(lab,9.81)
 stop(doorX,porch-6.12,doorX,porch)
 stop(16.713,38.55,7.52,24.51,{text:'球场在教学楼南面，两片篮球场在东侧。沿南边的双道跑道可以找到同心树。'})
 stop(-42.18,71.59,-45.54,82.53)
 race('实验楼接力',68,[-15.31,-33.51],[-42.71,-31.83],[-43.59,-14.22],[-43.59,16.42],[-35.73,19.24],[37.79,20.04],[40.88,24.62],[41.27,54.35],[41.25,71.13],[-36.14,72.05])
}

export function puhuangyu({p,at,spawn,raw,building,path,area,zone,sport,field,yard,prop,row,trees,stop,spot,ride,lane,loop,race,circuit}){
 p.street='蒲黄榆二巷'
 spawn(-23.47,139.35,.181)
 const north=raw(673534389),east=raw(673534387)
 const doors=yard(673517662,[[[-23.32,134],7.102,'南门','s',{forecourt:29.02}],[crossing(north,0,1,-139.04,1),7,'北门'],[east.at(-1),4.2,'东北口']])
 Object.assign(doors[0],at(-23.321,133.994),{angle:.061249})
 // The university boundary is not a wall survey. The two southern
 // segments cross the paved entry. Keep them off the ground.
 p.walls=p.walls.filter(v=>v.z-p.offset.z<130)
 for(let n of [386,387,388,389,390,393,394,395,396,397,398,400,401,402,403,404,405,406,407,408,409,410]){
   path(673534000+n,n<394?5.6:n===396?5:2.55,n<394?'road':'pave')
 }
 path(1244102253,2.45,'pave');path(1385522625,2.61,'pave')
 path(104129567,8.9,'street')
 path(107135869,5.72,'street')
 path(764592178,5.48,'street','蒲黄榆二巷')
 for(const id of [382,383,384,385])zone(673534000+id,'grass')
 zone(673747148,'grass')
 zone(673534391)
 // Control plane from the three faculty photos and the two public
 // obliques of the entrance. Preserve the outline behind this plane.
 const axis={x:-6,z:95.34,angle:.03721}
 const frontPoint=(x,z=0)=>pair(local(axis,x,z))
 const pts=raw(673534377),key='w673534377'
 const west=frontPoint(-43.37),corner=frontPoint(-17.66),joint=frontPoint(39.3)
 const rear=crossing(pts,21,22,joint[0]-.827)
 // The mapped polygon wraps the canopy. The projection above the
 // pavement is a 2-storey portico. No upper storey projects with it.
 const center=[pts[0],west,corner,joint,rear,...pts.slice(22)]
 const front=[west,...pts.slice(1,12),corner]
 const wing=[joint,pts[20],pts[21],rear]
 const site=p.special={...at(axis.x,axis.z),angle:axis.angle}
 const main=building(center,'综合楼',7,'cream','s',{code:'01',baseKey:key,photo:'special',indoors:'class',facade:'puhuangyu',
   height:26.151,heightSource:'photo',entrance:true,passage:673534397,clearance:3.11,measure:'综合楼与西南弧厅、东翼在 OSM 中是同一轮廓。按学院正面照、2026 迎新及两张街景照分离门廊，南侧可辨 21 个开间。OSM 标有隧道步道，按两个端点打通，净宽、净高与地坪为游戏通行设置。东侧分界和北面待核。'})
 building(front,'弧形报告厅',2,'hall','s',{baseKey:key,facade:'curve',height:9.086,heightSource:'photo',measure:'弧形平面来自 OSM 西南端。南门照片可见底层玻璃、上部实体墙和屋顶栏杆。内部活动以多功能厅照片为参考。'})
 building(wing,'培训楼',4,'office','s',{baseKey:key,code:'04',sample:'P50',uncertain:true,measure:'校图标为 4 号培训楼。与 1 号楼共用外轮廓，分界和层高仍待核对。'})
 building(673534376,'实验楼',5,'mint','s',{code:'02'})
 const gym=building(673534379,'食堂与体育馆',2,'canteen','e',{code:'03',indoors:'canteen',photo:'gym',height:17.798,heightSource:'photo',
   measure:'学院照片中，3 号楼在短边开双门。东面可见两条红腰线、三角山墙、凸窗和坡道，南侧有高窗。建筑两层，北侧开窗、长墙西段和背面屋顶待核。'})
 const end=perimeter(gym.ring)[0]
 const corner3=gym.corner={...end.b,angle:end.angle}
 // The OSM mass includes the hall and low wings. The stepped podium
 // and the parallel ramp meet in the same landing below both doors.
 gym.stairs={...local(corner3,13.952,0),angle:end.angle,kind:'flight',h:.479,half:2.107,lip:1.183,d:2.144,n:3}
 gym.access={...local(corner3,9.19,.803),angle:end.angle-HALF,kind:'flight',h:.479,half:.783,d:10.248,lip:0}
 p.terraces.push(gym.stairs,gym.access,{...local(corner3,10.518,0),kind:'podium',angle:end.angle,h:.479,d:1.57,half:1.328})
 // D/T/U registration. The measured interval of the west and east
 // walls in CBMF also falls west of OSM. Keep the OSM L outline.
 const dorm=raw(673534378).map(([x,z])=>[x-8.822,z+1.479])
 building(dorm,'第一宿舍楼',8,'dorm','n',{code:'05',baseKey:'w673534378',photo:'dormNorth',height:29.312,heightSource:'photo',
    measure:'学院球场和两场消防演练照片可见北面八层、七列阳台、两端玻璃楼梯。按三机位与球场边线校正，OSM 轮廓西移约 8.8 米、南移约 1.5 米，与 CBMF 分段相近。东侧折翼高度仍待核。'})
 building(673534380,'第二宿舍楼',4,'warm','s',{code:'06',photo:'northPair',height:15.204,heightSource:'photo',
    measure:'按 2026 年 6、10、12 月广场照片拟合。南面东段四层，入口旁有深色玻璃竖带。西段被树木遮挡，窗位未逐扇核对。'})
 building(673534381,'科技楼',4,'cream','s',{code:'07',photo:'northPair',height:15.204,heightSource:'photo',
    measure:'西南角可见四排窗与错层楼梯小窗。按 2026 年广场照片和 2025 年活动照片拟合。东北附翼缺少完整立面。'})
 // The broad plaza lies between the east edge of 673534392 and the
 // long western side of 673534382. Keep the OSM paths in the garden.
 const plaza=raw(673534382),courtWest=raw(673534392)
 const edge=fit(polygon(courtWest),'s')
 zone([pair(local(edge,edge.w/2,-edge.d/2)),plaza[6],plaza[3],plaza[2]],'walk')
 p.hoopGarden={...at(-7.549,-96.031),radius:2.484,h:3.376}
 // The flanking evergreens and the two rows of ginkgo trees are
 // visible from several directions. Trunks within a row are interpolated.
 for(const [x,z,h,r] of [[-22.02,-108.48,11.42,3.494],[-25.86,-107.01,12.54,3.939]]){
    p.trees.push({...at(x,z),kind:'pine',referenceH:h,radius:r,layered:true,scale:h/10.1})
 }
 const autumn=(x,z,h=9.212,r=2.592)=>p.trees.push({...at(x,z),kind:'plane',ginkgo:true,referenceH:h,radius:r,scale:.701})
 for(const [x,z,h] of [[12.17,-106.25,12.415],[12.83,-98.3,11.687],[-2.54,-28.48,9.283],[3.58,-27.38,8.17],[10.89,-28.95,9.61]])autumn(x,z,h)
 for(const z of [-90.4,-82.6,-74.8,-67,-59.2,-51.4,-43.6]){
    // West of the mesh, skip both mapped access paths.
    if(z>=-87&&Math.min(Math.abs(z+73.11),Math.abs(z+51.62))<2.74)continue
    autumn(8.34+(z+73.11)*.021+1.354,z)
 }
 // Both 674561449 and the inner 674561451 pitch are measured. The sports
 // surface includes an extended sprint strip on the east side.
 for(const z of [-100.874,-94.125,-87.121,-80.832,-74.264,-63.772,-56.491,-49.682,-42.581]){
    autumn(-27.487+(z+104.5)*.0356+1.577,z,8.834,2.177)
 }
 const track=raw(674561449),pitch=fit(polygon(raw(674561451)))
 const mid=middle(track[0],track[12])
 const ground=sport(mid[0],mid[1],track[5][0]-track[19][0],track[12][1]-track[0][1],'track',
    Math.atan2(track[12][0]-track[0][0],track[12][1]-track[0][1]),{sourceKey:'w674561449',pitchKey:'w674561451',
    fw:pitch.w,fd:pitch.d,goalW:4.086,gh:2.134,pitch:{x:pitch.x+p.offset.x,z:pitch.z+p.offset.z,angle:pitch.angle}})
 zone(track.slice(4,8),'sprint')
 const bb=fit(polygon(raw(673534392)),'s')
 for(const k of [0,1]){
   const q=local(bb,0,(k-.5)*bb.d*.5)
   sport(q.x,q.z,bb.w,bb.d/2,'basket',bb.angle,{sourceKey:'w673534392',section:k+1})
 }
 // Camera fit in the local façade frame. Tree heights and branch
 // extents are less certain than the photo-aligned ground locations.
 for(const [x,z,h,r] of [[-11.462,16.033,17.022,5.783],[-17.127,19.027,11.462,4.658],[11.565,15.888,19.042,5.784],[12.37,18.428,17.348,4.476]]){
    p.trees.push({...local(site,x,z),kind:'pine',scale:h/10.1,referenceH:h,radius:r,layered:true})
 }
 zone([frontPoint(-7.933,2),frontPoint(8.154,2),frontPoint(8.78,32.88),frontPoint(-7.716,33.28)],'walk')
 ride('car',38.1,126,-HALF,0x517eae)
 ride('scooter',-14.2,130.8,0,0xc9372a)
 loop([-23.3,136.4],[-22.12,129.2],[-4.27,129],[-5.77,101.38],[-4.41,128.8],[65.2,125.3],[65.5,96.6],[64.2,65.6],[65.6,96.6],[65.2,125.3],[-4.1,129])
 loop([-57.9,128.4],[-60.8,60.9],[-62.7,22.8],[6.3,17.9],[7.2,57.6],[-60.8,60.9])
 loop([-53.8,-106.8],[-54.2,-47.3],[-58.4,-32.4],[-39.5,-30.7],[-5.7,-32.2],[-3.75,-41.71],[2.84,-81.9],[2.97,-110.3],[-16.91,-110.32])
 loop([-.5,16.2],[13.4,15.2],[12,-18.5],[-4.3,-8.34],[-2.3,16.2])
 stop(-5.16,124.24,-5.92,97.81)
 stop(-37.4,130.6,-37.2,108.2,{text:'综合楼西南端伸出一段弧形外墙。校方公告把一层报告厅列在这座楼内。'})
 stop(11.746,50.561,2.122,41.25,{text:'3 号楼东边的台阶和坡道通往一层食堂，二层是体育馆。'})
 stop(38,1.6,38,-77)
 stop(3.54,-103.967,7.6,-119.93,{text:'广场环形雕塑后方，左边是第二宿舍楼，右边是科技楼。可从这里向东穿过银杏树旁的入口，到达运动场。'})
 circuit('北场小环线',68,ground,3.87)
}

export function beiyuan({p,at,prop,spawn,raw,building,path,zone,area,sport,field,yard,trees,row,stop,spot,ride,lane,loop,race}){
 p.street='双营路'
 // Gate 12000669229 and 1294959333 meet south of the ring road.
 const axis=raw(1294959333),exit=raw('n12000669229')[0]
 const [mapped]=yard(682594082,[[12000669229,5.719,'南门','s',{forecourt:52}]])
 // The compound's cadastral edge and the front face of the freestanding
 // portal are not coincident. Keep the former on the plan. The latter is
 // tied to the adjacent building and the five views in beiyuan-solve.py.
 const gate={x:-5.70525,z:121.44629,angle:-.06855}
 const P=(x,z)=>pair(local(gate,x,z))
 const G=p.byGate={...at(gate.x,gate.z),angle:gate.angle,w:mapped.w}
 Object.assign(mapped,G)
 const centre={x:-6.02043,z:99.00851,angle:.02147}
 const B=p.byCentre={...at(centre.x,centre.z),angle:centre.angle}
 const Z=(u,v)=>pair(local(centre,u,v))
 function step(a,x,z,half,d,h,lip=0,turn=0){
   p.terraces.push({...local(a,x,z),angle:a.angle+turn,kind:'flight',half,d,h,lip})
 }
 step(G,6.326,-10.647,1.585,14.238,.634,11.241)
 p.terraces.push({...local(G,6.65,-12.647),angle:G.angle,kind:'podium',d:2.013,h:.634,half:1.801})
 step(G,4.871,-11.631,1.012,1.204,.634,.033,-HALF)
 step(G,8.449,-11.631,1.016,4.818,.634,1.593,HALF)
 step(G,11,-.76,2.618,3.78,.634,2.563)
 step(G,18.242,-10.646,1.228,1.343,.405,.751,PI)
 step(B,0,.133,5.986,2.022,.367,.956)
 path([P(6.326,4.872),P(6.326,-11.631),P(12.911,-11.631)],2.057,'pave')
 path([P(6.326,-11.631),[2.05,103.2]],2.54,'pave')
 area(-5.65,115.9,9.605,36.84,'pave',gate.angle)
 path(33532710,13,'street','双营路')
 path(816852173,10,'street')
 lane(33532710,3.17,7,3)
 path(1294959333,5.45)
 path([axis[0],exit,raw(33532710)[1]],5.1)
 path(1294959336,4.7)
 for(const k of [1294959339,1294959340,1294959341,1294959342])path(k,2.21,'pave')
 for(const k of [1294959343,1294959344,1294959345])zone(k,'grass')
 zone(1294959334)
 zone(1294959335)
 const mainRing=raw(1294959338)
 const gen=building([mainRing[0],Z(-41.139,0),Z(-5.981,0),Z(-5.981,.957),Z(5.981,.957),Z(5.981,0),Z(49.672,0),[42.947,77.27],[30.99,77.46],[31.018,78.968]],'综合楼',6,'ivory','s',
   {indoors:'class',front:3,baseKey:'w1294959338',height:21.228,measure:'OSM 端墙与五视角联合校核。两翼五层，中间六层，檐口与高段屋顶由影像推算。',facade:'beiyuan',photo:'beiyuan',heightSource:'photo'})
 const teach=building(1294959337,'北教学区',0,'silver','s',{indoors:'class',height:6.894,facade:'northShed',photo:'northShed',heightSource:'photo',measure:'2023、2025 操场照片和 2026 校访共同定位临场教室门。按 OSM 四角建模，墙绘为原创图形，背坡和教室内部为示意。'})
 const dorm=building(277745329,'男生宿舍',6,'dorm','s',{height:20.978,facade:'northDorm',photo:'northDorm',heightSource:'photo',
    measure:'宿舍西侧、南立面与入口对照 2026 年实景和操场照片，保留 OSM 四角。西侧玻璃窗突出在二层以上，背面窗距为示意。'})
 const ds=perimeter(dorm.ring)[2]
 p.byDorm={...local(ds,5.1827-ds.len/2,0),angle:ds.angle}
 step(p.byDorm,0,0,1.34,1.612,.58,.682)
 // The two south rows and dining footprint are separate features in CMAB.
 // The two easternmost rows have a match in GBA, with a coarser outline.
 const eastRow=raw('c98'),split=19.232
 const segment=section(polygon(eastRow),'x',split,Infinity).map(pair)
 for(const v of segment)if(Math.abs(v[0]-split)<.01&&v[1]<110)v[1]=P(24.32,-10.646)[1]
 building(segment,'南教学区',2,'warm','n',{baseKey:'c98',heightKey:'g36'})
 // The row has a single-storey section by the pedestrian gate. Preserve
 // the change of direction in the CMAB outline at the end of that section.
 const cut=section(polygon(eastRow),'x',-Infinity,split).map(pair).filter(v=>v[0]>19.2).sort((a,b)=>a[1]-b[1])
 cut[0]=[split,P(24.32,-10.646)[1]]
 building([P(7.89,-10.646),...cut,P(7.89,-.676)],'超市与茶饮',1,'market','n',
   {baseKey:'c98',height:4.633,indoors:'market',facade:'byShop',photo:'byShop',heightSource:'photo',uncertain:true,measure:'校图标出超市。2026 年 8 月校访可见低檐、内窗和校外门面，仅确定连通关系和入口路段。'})
 const cafe=building('c99','咖啡馆',1,'market','n',{sample:'P50',indoors:'cafe',facade:'byCafe',photo:'byCafe',trim:['x',-Infinity,-9.68],measure:'校图为咖啡馆，东端门窗、台阶按 2026 年校访。北侧门位与室内陈设为玩法示意。'})
 // Front of w1294959337, in metres from its southeast corner. The 2026
 // approach shows two entrances. The return is set back from the path.
 const nr=perimeter(teach.ring)[teach.front]
 const N=p.byTeach={x:nr.a.x,z:nr.a.z,angle:nr.angle}
 const T=(u,v)=>{const q=local(N,u,v);return [q.x-p.offset.x,q.z-p.offset.z]}
 step(N,-14.032,0,1.311,1.184,.432,.419)
 p.byNorthDoor={...local(N,-14.032,0),angle:N.angle}
 building([...[[.255,-9.676],[5.098,-9.676],[5.05,-20.966]].map(a=>T(...a)),[teach.ring[0].x-p.offset.x,teach.ring[0].z-p.offset.z],T(.235,-10.911)],'北教学区东门厅',1,'cream','s',{
    baseKey:'w1294959337',height:5.849,heightSource:'photo',evidence:'photo',facade:'byEnd',photo:'byEnd',
    measure:'2026 校访可见的折角、门厅和台阶。方位由北教学区东墙与场地围网校准，顶高与进深不确定。'})
 step(N,1.446,-9.676,1.446,1.692,.466,.837)
 zone([T(-53.329,0),T(-53.248,6.712),T(1.112,6.712),T(.173,-2.037)],'walk')
 zone([T(.24,-9.765),T(.02,4.872),T(5.84,4.792),T(5.768,-9.062)],'pave')
 // Only the west face of the bath block is seen. The height raster drops
 // south of -63 m. The mapped walk to its east and the tree row bound it.
 building([[8.656,.089],[16.271,.089],[16.241,22.984],[8.656,22.984]].map(a=>T(...a)),'浴室西墙',0,'cream','w',{
    height:4.544,heightSource:'photo',evidence:'photo',facade:'bath',photo:'bath',uncertain:true,
    measure:'约 90 秒位置能看到壁画、高窗和北端转角。临路墙面按影像定位，东边按步道限位，南端参照高度栅格下降处。背面轮廓待核。'})
 for(const v of [.261,4.154,8.373,12.966]){
    const [x,z]=T(6.983,v)
    p.trees.push({...at(x,z),kind:'plane',scale:1.47,whiteBark:true})
 }
 building('c111','北区实训室一带',0,'warm','w',{heightKey:'g41',sample:'P50',uncertain:true,facade:'byBlock',
    measure:'沿用 CMAB 不规则轮廓，多个相邻屋面有合并。未能逐栋定位，以原轮廓的高度栅格中位数表示，仅展示体量。'})
 // The height grid merges the white end wall, the metal roof and trees.
 // Keep the measured arc of CBMF 698725. Use the entrance sightline,
 // steps and dormitory to locate the west edge of the separate low wing.
 const food=raw('b26')
 const frontDoor=p.byKitchen={...at(24.019,-2.142),angle:0}
 building([...food.slice(0,2),[41.034,-2.142],[17.824,-2.142],...food.slice(6)],'食堂',1,'canteen','s',{
    baseKey:'b26',height:6.766,heightSource:'photo',facade:'byDining',photo:'byDining',indoors:'canteen',
    measure:'视频可见饮食中心第五食堂的玻璃门、三级台阶和西侧弧墙方向。西端保留 CBMF 折线，南墙与地面标高取自多视角反算。后部待核。'})
 step(frontDoor,0,0,2.14,2.042,.377,.982)
 const panel=p.byPanel={...at(26.545,16.907),angle:0}
 building([[26.545,3.361],[43.369,3.361],[44.127,16.907],[26.545,16.907]],'食堂南侧平房',1,'silver','w',{
    baseKey:'b26',height:5.479,heightSource:'photo',facade:'byPanel',photo:'byPanel',
    measure:'2026 年 8 月校访六帧校核西面外墙与低坡屋顶。南墙可见三组窗，东缘结合校界裁切，用途未核。'})
 step(panel,0,-6.773,6.773,.789,.484,.16,-HALF)
 path([[24.292,26.381],[24.292,-.893]],2.66,'pave','', '第五食堂前步行通道按 2026 年校访镜头校核')
 area(24.35,-.953,4.684,2.76,'pave')
 zone([[25.641,16.935],[36.949,16.925],[36.943,21.722],[27.714,22.927],[27.706,23.331],[25.641,23.439]],'grass')
 area(21.171,11.715,3.176,24.538,'grass')
 trees('plane',1.02,[20.58,14.39],[20.61,5.13])
 // The NE recess in OSM parking 1294959335 and an independent footprint
 // both match this location, east of the southern courtyard.
 const theatre=building('b53','报告厅',0,'ivory','w',{flat:true,indoors:'byHall',measure:'位置按校图、停车区缺口和 CBMF 交叉比对。两种模型的屋顶高度为 4.0 和 15.8 米，仍待确认。'})
 // Ring and field aligned to OSM goal lines. The straight is parallel to the
 // tennis court. East edge constrained by the adjoining basketball courts.
 // Two roofs and the gate share control points in the 2026 athletics
 // photo and the visit from the opposite side. One of the older outlines
 // crosses the lane in the newer views, so we retain it as provenance only.
 const whiteBlock={x:-51.682,z:40.745,angle:-.03518},westBlock={x:-61.336,z:33.883,angle:.01012}
 building([[0,0],[0,12.215],[8.924,12.215],[8.924,0]].map(v=>pair(local(whiteBlock,...v))),'操场南侧白楼',0,'ivory','w',
    {baseKey:'b28',height:6.361,facade:'byWhite',photo:'byWhite',heightSource:'photo',measure:'2026 年操场照片与探校镜头联合定位。旧轮廓越过通道，采用重拟合轮廓。楼层与用途未确认。'})
 building([[0,0],[0,50.524],[-5.721,50.524],[-5.322,0]].map(v=>pair(local(westBlock,...v))),'西侧平房',1,'cream','e',
    {baseKey:'b22',height:4.326,facade:'byLow',photo:'byLow',heightSource:'photo',measure:'探校画面可辨认的临路部分，背面进深参考 CBMF 原有宽度。南端的形状仍不确定。'})
 const pitch=fit(polygon(raw(1423289400)),'s')
 prop('flag',-43.162,28.53,'s','',{top:11.991,slim:true})
 p.byLane={x:at(-57.447,31.326).x,z:at(-57.447,31.326).z,angle:pitch.angle}
 p.byWhite={...at(whiteBlock.x,whiteBlock.z),angle:whiteBlock.angle}
 p.byLow={...at(westBlock.x,westBlock.z),angle:westBlock.angle}
 trees('plane',1.13,[-59.909,67.694])
 
 const east=fit(polygon(raw(1423289397)),'s')
 const r=rotate(east.x-pitch.x,east.z-pitch.z,-pitch.angle).x-east.w/2
 const hr=rotate(east.x-pitch.x,east.z-pitch.z,-pitch.angle)
 const end=fit(polygon(raw(1423289399)),'s')
 const tail=rotate(end.x-pitch.x,end.z-pitch.z,-pitch.angle).z+end.d/2
 const start=hr.z-east.d/2,span=Math.min(tail,-start)*2
 const laneWidth=1.20916,oval=15.27+4*laneWidth+.33
 sport(pitch.x,pitch.z,oval*2,span-2*(r-oval),'track',pitch.angle,{fw:pitch.w,fd:pitch.d,lanes:4,laneWidth,goalW:7.32,gh:2.44,sourceKey:'w1423289400'})
 const stand={x:-82.5371,z:-17.6996,angle:HALF+pitch.angle}
 p.byStand={...at(stand.x,stand.z),angle:stand.angle,kind:'stand'}
 p.terraces.push(p.byStand)
 building([[-24.175,-4.632],[-24.175,0],[24.175,0],[24.175,-4.632]].map(v=>pair(local(stand,...v))),'西看台',0,'blue','e',
    {baseKey:'b17',height:6.845,facade:'stand',photo:'stand',heightSource:'photo',measure:'CBMF 西侧长条、三幅校方图片和球场中线校准，顶棚高度为影像反算值。'})
 field(1423289397,'basket')
 field(1423289398,'basket')
 field(1423289399,'tennis')
 trees('green',1.12,[2.2,-19],[-6,18.3],[1,19],[2.6,10.5],[-4.6,5.23],[-5.7,-5.9])
 row([-95.2,-97],[-93.7,-83.5],3,'plane',.85)
 row([54,100.4],[92.6,100.2],7,'green',.91)
 row([-96.1,-63.6],[-86.51,26.3],12,'plane',.98)
 p.bags={start:{...at(-7.35,114.5),yaw:-gate.angle},goal:{...at(-10.247,-25.244),name:'男生宿舍楼前'}}
 spawn(-5.53,129.763,.012)
 ride('car',24.4,68.9,PI,0x374b7c)
 ride('scooter',-11.5,105.5,HALF,0xfaba45)
 loop([-6.2,119.8],[-7,103.4],[45.8,103],[46.63,69.8],[45.86,56.4],[42,37],[38.3,25.2],[-12.7,30.65],[-55.9,36.53],[-53.6,102.9],[-7,103.4])
 loop([-12.1,30.65],[-16.9,-24.81],[-18.36,-46.3],[-21.2,-92.4],[-6,-93.32],[-1.45,-47.32],[-17.9,-46.3],[-16.42,-24.8],[10.4,-24.9],[10.3,28])
 loop([-6.62,121.1],[-7.5,103],[-46.34,103.468],[-53.4,103.47],[-56.1,37],[-53.4,103.47],[-46,103.463],[-7.5,103])
 stop(-6.56,116.5,-5.6,123)
 spot(cafe,6.75)
 stop(-5.921,106.43,centre.x,centre.z)
 spot(theatre,6.78)
 stop(-15.4,-15.8,-58,-20)
 stop(...T(-14.032,5.317),...T(-14.032,0))
 stop(24.292,5.105,24.019,-2.142)
 race('从咖啡到操场',81,[-20,103.8],[-44,103.1],[-53.5,102.6],[-55.7,62],[-56.2,36.3],pair(local(pitch,41.513,54.033)),[-16.65,-24.6],pair(local(pitch,42.147,-57.31)),pair(local(pitch,23.571,-57.31)))
}

