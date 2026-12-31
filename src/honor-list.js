// The stable English ids are the only identifiers stored in a passport.
// Thresholds are integer counts, including whole metres for travel.
export const categories=['驾驶','探索','运动','对抗','趣玩']
export const grades=['未获得','铜章','银章','金章','铂金章','星耀章']
export const gradeColors=['#8ba2b5','#f5ac75','#d4dfed','#ffcf61','#76e5dc','#bfacff']
const wins=[1,3,10,25,50],hits=[1,5,20,50,100]
const catalog=[
 [
  ['launch','一飞冲天','jump','驾驶载具撞飞同学','人次',hits,'car','开车或骑行撞到同学，双脚离地才算。轻擦、侧踹和落地反弹不计。'],
  ['drive','环校车手','car','驾驶汽车','米',[100,500,2000,5000,15000],'car','在漫游中开汽车，按实际行驶路线累计里程。'],
  ['drift','弯道艺术家','brake','汽车漂移','米',[5,25,100,300,1000],'car','自由漫游中汽车超过 18 km/h、侧滑角超过 12° 时计距离。飘雪时转弯自然甩尾，按 Shift 或点「漂移」可加大角度。'],
  ['ride','风从耳边过','bicycle','骑自行车或电动车','米',[50,300,1000,3000,10000],'bike','骑自己的自行车或电动车。电脑按 N 或 G 叫车，手机在更多操作里叫车。'],
  ['repair','妙手回春','wrench','完整修好受损载具','次',[1,3,8,20,50],'car','车辆受损后停稳，按 I 或点车况条。坚持 5 秒修好才算，中断不计。'],
  ['logger','伐木工','timber','驾驶载具撞倒树木','棵',hits,'car','在自由漫游中驾驶载具，把树撞倒才计一次。轻擦、重复碰树桩、好友撞倒的树均不计。'],
  ['take','临时司机','swap','成功接管停稳的载具','次',wins,'driver','靠近完全停稳的驾驶位，按 F 或点接管提示。普通上车和中途取消不计。']
 ],[
  ['sites','八校区常客','campus','到访不同校区','处',[1,2,4,6,8],'campus','到访新的校区。回到同一校区不会重复计算。'],
  ['walk','步履不停','runner','徒步漫游','米',[50,300,1000,3000,10000],'roam','在校园和楼内步行或奔跑。快速抵达、航拍和比赛位移不计。'],
  ['stamps','取景专家','camera','收集地标印章','枚',[1,5,15,32,57],'stamps','在地标附近按 P，使用推荐机位拍照。每处地标只盖一次章。'],
  ['jobs','有求必应','parcel','完成不同校园委托','件',[1,2,4,7,10],'missions','找委托人接任务，带物品到指定地点交付。重复委托只算一件。'],
  ['shards','寻星旅人','compass','找到漫游星片','枚',[1,5,12,24,40],'shard','每个校区有 5 枚星片。漫游中走近发光的星片即可收集。'],
  ['plant','绿荫守护者','sprout','给树桩补栽新树','棵',[1,3,10,20,50],'stump','步行到倒树留下的树桩旁，按 E 或点补栽。看准绿区完成松土、栽苗和浇水，让树冠重新长好。'],
  ['stars','满天星','trophy','获得开放挑战星级','星',[1,6,18,48,96],'challenge','挑战夺旗、切磋、穿环或追光。每个校区的每个项目最多 3 星，保留最好成绩。']
 ],[
  ['race','冲线选手','flag','完成操场竞速或环游赛','场',[1,3,8,20,50],'track','任选交通方式跑完全程。退出比赛或超时未冲线不计。'],
  ['bikeWin','车把上的冠军','scooter','骑行对抗夺冠','场',[1,3,6,12,30],'battle','骑自行车或电动车参加操场对抗或极限对抗并获胜。'],
  ['goals','破门高手','soccer','足球进球','球',hits,'shootout','自由足球、五球点射和联机球场对决的进球。双人自由足球算给最后触球者，机器人足球另计。'],
  ['baskets','手感火热','ball','五点投篮进球','球',hits,'basket','完成五点投篮，按结算时你的进球数累计。'],
  ['badminton','羽场高手','racket','赢下羽毛球单打','场',wins,'badminton','在场上先得 5 分，战胜电脑或联机好友。'],
  ['robot','钢铁前锋','soccer','机器人足球本队进球','球',[1,5,15,30,60],'robot','去工体北路六层，使用 K1 或 T2 完成 3v3、5v5 比赛。结算时计入本队进球，点球训练不计。']
 ],[
  ['chase','追风捕手','bolt','赢下校园追逐战','场',wins,'chase','轮流追与逃，两轮结束时逃脱时间更长。平局不计。'],
  ['hide','伪装大师','eye','赢下校园躲猫猫','场',wins,'hide','利用伪装、诱饵和扫描，在换边后取得更长的藏匿时间。'],
  ['derby','最后一辆车','car','赢下车辆生存赛','场',wins,'derby','单人争取四车第一名，双人按双方结算胜负计算。'],
  ['spar','擂台新星','hand','赢下擂台切磋','场',wins,'spar','在擂台上战胜电脑或好友。平手、暂停和退出不计。'],
  ['flag','护旗先锋','flag','赢下校园夺旗','场',wins,'flag','争取先持旗满 15 秒，或在终场时领先。'],
  ['strikes','身手不凡','gesture','漫游招式命中','次',[1,10,30,75,150],'skills','在漫游中用拳脚或骑行侧踹命中。被格挡、落空和载具碰撞不计。']
 ],[
  ['days','日课全勤','sun','完成整套今日目标','天',[1,3,7,15,30],'today','每天完成全部三项目标。无需连续签到，按设备本地日期更新。'],
  ['grove','树影猎手','focus','完成树影寻拍','组',[1,3,8,16,32],'grove','在树影寻拍中依次对准三棵树，调好焦距并按下快门。三张都拍成才计一组，各校区分别保留最高分。'],
  ['photos','校园摄影师','album','拍下游戏照片','张',[1,5,12,30,80],'camera','使用相机或自拍成功拍下画面。只记次数，导入的照片和荣誉卡不计。'],
  ['air','穿云飞手','drone','穿过无人机光环','环',[1,10,30,80,150],'air','完成穿环飞行，按实际穿过的光环数累计。'],
  ['lights','流光猎手','bolt','收集追光光标','枚',[1,12,36,96,180],'lights','完成追光连击，按本场收集的光标数累计。'],
  ['pillion','最佳搭档','friends','与好友同乘','次',[1,3,8,15,30],'friends','双人房间里，停稳后由好友按 E 上车。司机和乘客各记一次，切换视角不重复计数。'],
  ['duo','并肩作战','trophy','与好友打完比赛','场',[1,3,8,20,50],'friends','任意联机游戏正常结算即可。胜、平、负都算，取消或中断的比赛不计。']
 ]
]
export const honors=catalog.flatMap((rows,group)=>rows.map(([id,name,icon,goal,unit,levels,link,tip])=>({id,name,icon,goal,unit,levels,link,tip,group})))
export const honorById=new Map(honors.map(m=>[m.id,m]))
export const totalMedals=honors.reduce((n,m)=>n+m.levels.length,0)
export const gradeOf=(m,value)=>m.levels.filter(n=>n<=value).length
const flightNames=['一飞冲天','起飞体验官','腾空助教','空中接力手','低空飞行家','联大航空队长']
const timberNames=['伐木工','伐木工','伐木熟手','林场领班','伐木大师','传奇伐木工']
export const repeating=m=>m?.id==='launch'||m?.id==='logger'
export const titleOf=(m,rank)=>m.id==='launch'?flightNames[rank]:m.id==='logger'?timberNames[rank]:m.name
export const repeatStars=(m,n)=>repeating(m)?Math.floor(n/100):0
export function targetOf(m,n){
  return m.levels.find(k=>k>n)??(repeating(m)?100*(1+repeatStars(m,n)):0)
}
export function quantity(m,n){
  return m.unit==='米'&&n>=1000?(Math.floor(n/10)/100).toFixed(2)+' km':n.toLocaleString('zh-CN')+(m.unit==='米'?' m':' '+m.unit)
}

// All campuses support these goals without an internet connection.
// Derive the local calendar day independently of DST or a time-zone offset.
export function localDay(d=new Date()){
  return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)
}
const dailyPool=[
 [['walk',120,'徒步漫游 120 米'],['ride',200,'骑行 200 米'],['drive',300,'开车 300 米']],
 [['photos',1,'拍一张校园照'],['air',3,'穿过 3 个光环'],['lights',5,'拾取 5 枚光标'],['baskets',1,'投进 1 球']],
 [['chase',1,'完成一场追逐战'],['hide',1,'完成一场躲猫猫'],['derby',1,'完成一场生存赛'],['race',1,'完成一场竞速'],['spar',1,'完成一场切磋']]
]
export function todayGoals(day){
  return dailyPool.map((list,i)=>{
    const [id,limit,label]=list[(day+i)%list.length],m=honorById.get(id)
    return {id,limit,label,icon:m.icon,link:m.link,finish:i===2}
  })
}
