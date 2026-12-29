// Locations for J use the interaction points produced by the scene builders.
// Multiple experiences may share a floor directory. Never infer a building centroid.
export function experiences(g){
  const {plan:p,world:{g:site},catalog:{records:r}}=g
  const entries=[]
  const by=(kind,idx=0)=>site.doors.filter(d=>d.kind===kind)[idx]
  const add=(target,icon,title,label,detail,record='',outdoor=false)=>{
    if(!target)return
    const {x,z,yaw,floor}=target
    entries.push({target:{x,z,yaw,y:floor,name:title},icon,title,label,detail,record,outdoor})
  }
  const best=(key,unit,prefix='最佳 ')=>(r[key]==null?'':prefix+r[key]+unit)
  switch(p.id){
    case 'bsh':
      add(by('library'),'book','中庭与自习间','人文馆','进馆按 F 选楼层。二层可以入座、按 I 开关阅读灯，三层可以俯拍中庭。')
      add(by('cafe'),'cup','风味配对','知行楼 C 座 · 从游咖啡厅','走到长桌的白瓷杯前按 E。每轮翻两杯，找出四组相同风味。吧台可取饮品。',best('north:cupping',' 次','最少 '))
      add(by('class'),'campus','找教室，写板书','教学楼 7A 座','在楼梯口按 E 换层。推门走进教室，讲台正前方答题，两侧可以写板书。')
      add(by('reading'),'tiles','成语接龙与拼图','理工与艺术馆 · 知行书屋','左侧活动桌开始接龙，右侧活动桌拼图。书架上有校园读本。',best('bsh:chain',' 个','连对 '))
      add(by('canteen'),'food','去下沉广场吃饭','下沉广场餐厅','靠近窗口按 E 取餐。找一把空椅子坐下，按 Y 品尝。')
      add(p.locker,'parcel','寄存背包','体育中心','走到临时存包处按 E 放下背包。回到这里可以取回。','',true)
      break
    case 'xyl':
      add(by('theatre'),'stage','舞台排练','文理剧场','登上舞台，在金色标记处按 E。幕布和灯光分别由两侧的控制台操作。')
      add(by('library'),'book','新书与特藏','图书馆','用数字键选择分区，靠近书架按 E 读书。按 F 切换楼层。')
      add(by('class'),'campus','答题与板书','教学楼','到讲台正前方回答问题，靠近黑板可以自己写字。')
      break
    case 'wgxj':
      add(by('class'),'campus','智慧教室试讲','2 号教学办公楼','在导览中选微格教室或智慧教室。左侧写板书，讲台前答题。')
      add(by('canteen'),'food','窗口点餐','第十五食堂','在煎饼、盖饭和自选菜窗口挑一份午饭。按 E 入座，按 Y 用餐。')
      add(by('class',2),'book','读校园短篇','2 号楼 · 电子阅览室','打开楼层导览按 3 去 2517，靠近电脑按 E 阅读。')
      break
    case 'hljq': {
      add(by('class'),'camera','影像课堂','教学楼 · 305','到补光灯架旁按 E 试灯，也可以在讲台前更换投影或答题。')
      const f=site.fountain
      if(f)add({x:f.pos.x,z:f.pos.z-f.d*.5-1.164,yaw:Math.PI},'sun','喷泉与水花','图书馆前','靠近水池按 E，切换喷泉的出水方式。','',true)
      add(by('library',1),'book','楼上阅览','图书馆 · 二层','从二层入口进入阅览区，找一本书坐下读。')
      break
    }
    case 'ft':
      add(by('maker'),'tiles','制作背包徽章','工艺楼 · 创格空间','从左往右依次走到工作台前按 E。选择图案和颜色，压制后佩戴。')
      add(by('class'),'book','书库与课堂','北院综合楼','开门选择书库或实训课堂，按 F 重新打开导览。')
      add(by('class',1),'campus','随堂练习','南院教学楼','在黑板前写字，讲台正面参加小测。')
      break
    case 'gtbl':{
      add(by('library'),'soccer','机器人足球','综合楼 · 六层机器人足球场','在导览按 3 去六层，按 E 选 K1 或 T2，参加三人、五人比赛或五球挑战。',best('gtbl:penalty',' / 5'))
      const tree=p.wishTree
      if(tree)add({x:tree.x,z:tree.z+1.5,yaw:0},'wish','挂一张心愿卡','同心树','按 E 写下心愿，选一种颜色挂到树上。文字只保存在本机浏览器。','',true)
      add(by('library'),'book','借阅与自习','综合楼 · 二至三层','选 1 前往借阅厅，选 2 参观阅览室。进入后按 F 换层。')
      break
    }
    case 'phy':
      add(by('class'),'dots','六点排列练习','综合楼 · 304 盲文阅览室','打开导览选 3，在绿色标识桌旁按 E 试试六点排列。')
      add(by('class'),'stage','登台与谢幕','综合楼 · 一层报告厅','在导览中选 4，到舞台中央按 E 开始排练。')
      add(by('class'),'campus','阶梯教室小测','综合楼 · 210','在导览中选 5，沿着台阶走下去，在讲台旁答题。')
      break
    case 'by':
      add(by('byHall'),'camera','看图猜校区','报告厅 · 室内体验','外部轮廓高度待核。按 E 进入示意内景，在中间过道开始八题挑战。',best('by:quiz',' / 8'))
      add(by('market'),'cup','调一杯茶饮','小卖部','到绿色窗口选择搭配，也可以从冰柜拿冷饮。带到室外按 Y 品尝。')
      add(site.wheels?.[0],'sun','双轮肩部练习','健身区','在器材前按 E 转动双轮，移动或再按一次 E 结束。','',true)
      add(by('canteen'),'food','洗手与自选配菜','第五食堂','先去右侧洗手池，再选窗口搭配饭菜。找空位坐下，按 Y 用餐。')
      add(by('class',1),'campus','课堂练习','北教学区','靠近讲台按 E 答题，也可以在黑板前写字。')
      add(by('cafe'),'cup','咖啡时间','咖啡馆','走到吧台点单，找个地方坐下，按 Y 喝咖啡。')
      break
  }
  return entries
}
