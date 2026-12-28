import {sitePlan} from './survey.js'
import {mainCampus} from './north.js'
import {xueyuan,waiguan,honglingjin,fatou,gongti,puhuangyu,beiyuan} from './districts.js'

export const CAMPUSES=[
 {id:'bsh',name:'北四环',district:'朝阳',address:'北四环东路 97 号',feature:'青春广场 · 海棠广场 · 怡慧街',build:mainCampus},
 {id:'xyl',name:'学院路',district:'海淀',address:'北土城西路 197 号',feature:'文理剧场 · 融创大厦',build:xueyuan},
 {id:'wgxj',name:'外馆斜街',district:'朝阳',address:'外馆斜街 5 号',feature:'穿楼门洞 · 双球场',build:waiguan},
 {id:'hljq',name:'红领巾桥',district:'朝阳',address:'延静东里甲 3 号',feature:'使命墙 · 银杏道 · 图书馆水池',build:honglingjin},
 {id:'ft',name:'垡头',district:'朝阳',address:'垡头西里三区 18 号',feature:'金蝉南路 · 南北两院',build:fatou},
 {id:'gtbl',name:'工体北路',district:'朝阳',address:'白家庄西里 12 号',feature:'实验楼 · 四联球场',build:gongti},
 {id:'phy',name:'蒲黄榆',district:'丰台',address:'蒲黄榆二巷甲 1 号',feature:'弧形报告厅 · 科技楼',build:puhuangyu},
 {id:'by',name:'北苑',district:'朝阳',address:'北苑路 6 号院甲 1 号',feature:'双营路 · 南北教学区',build:beiyuan},
]
export function makePlan(index){return sitePlan(CAMPUSES[index],index)}
