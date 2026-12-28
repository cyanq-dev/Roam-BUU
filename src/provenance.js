import {pointInside,nearestEdge} from './outlines.js'
import {segmentDistance} from './math.js'

export const roofLabel=b=>b.code?b.code+' · '+b.name:b.name
export function sourceNote(b){
 const label={osm:'OpenStreetMap',atlas:'GBA 建筑轮廓',cmab:'CMAB 2023',cbmf:'CBMF 2026',plan:'校方平面图配准',photo:'校图与影像定位'}[b.evidence]
 const id=b.cmabID??b.cbmfID??(b.evidence==='plan'?'':b.sourceKey)
 return [label,String(id??'').replace(/\.0$/,''),b.shift?'局部平移校准':''].filter(Boolean).join(' · ')
}
export function heightNote(b){
 if(b.flat)return '高度存疑，仅保留平面位置'
 const selected={P50:'中位数',P75:'上四分位',P95:'95 分位',max:'最高像元'}[b.sample]
 const source={project:'公开工程资料',photo:'照片比例推算',cbmf:'3D-GloBFP 估值',sample:'GBA 栅格'+selected,record:'公开记录',osm:'地图属性'}[b.heightSource]||'GBA 遥感估值'
 return source+'约 '+Number(b.height.toFixed(1))+' 米'+(b.uncertain?'，待核':'')
}
export function buildingSummary(b){
 const details=b.photo?'立面有影像参照':b.heightSource==='photo'?'部分高度参考照片，立面细节待核':'立面细节未核实'
 return [sourceNote(b),heightNote(b),b.flat?'':details].filter(Boolean).join('。')+'。'
}
export function districtAt(plan,q){
 const campus=plan.yards.find(v=>v.name&&pointInside(v.ring,q.x,q.z))
 if(campus)return campus.name
 const street=plan.roads.find(r=>r.name&&r.type==='street'&&segmentDistance(q.x,q.z,r.a,r.b)<r.w*.72)
 if(street)return street.name
 return '北京联合大学'
}
export function nearbyLabel(plan,q){
 let nearest=28,label='校园漫步'
 for(const b of plan.buildings){
   if(!b.name||!b.ring)continue
   const f=b.foot
   if(Math.abs(q.x-f.x)>f.w*.5+nearest||Math.abs(q.z-f.z)>f.d*.5+nearest)continue
   const d=nearestEdge(b.ring,q).distance
   if(d<nearest){nearest=d;label=b.name}
 }
 return label
}
