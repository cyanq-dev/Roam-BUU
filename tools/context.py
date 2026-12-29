"""Build the distant, non-playable scenery from the two original local sources.
Requires pyogrio, Shapely 2 and NumPy; pyosmium for uncut OpenStreetMap extracts.
Usage: python tools/context.py --gdb PATH/Beijing.gdb --pbf PATH/beijing.osm.pbf
The shipped, separate files are sufficient for running and rebuilding the game.
"""
from pathlib import Path
import argparse,json,math
import numpy as np
import pyogrio
import shapely
from shapely.geometry import Polygon,LineString,box
from shapely.ops import unary_union
root=Path(__file__).resolve().parents[1]
def source(name):
 return json.loads((root/'src'/name).read_text('utf-8').split('export default ')[1].strip().rstrip(';'))
sites=source('survey-osm.js')
atlas=source('survey-atlas.js')
parser=argparse.ArgumentParser()
parser.add_argument('--gdb',required=True,type=Path)
mode=parser.add_mutually_exclusive_group(required=True)
mode.add_argument('--pbf',type=Path)
mode.add_argument('--slices',type=Path)
args=parser.parse_args()
def local(s):
 lon,lat=s['ref']
 return lon,lat,111320*math.cos(math.radians(lat)),111035.
if args.slices:
 streets=[json.loads((args.slices/f'xslice{i}.json').read_text('utf-8'))['items'] for i in range(8)]
else:
 import osmium
 streets=[{} for s in sites]
 class RoadSource(osmium.SimpleHandler):
  def way(self,w):
   if not len(w.nodes) or not w.nodes[0].location.valid():return
   if not ('highway' in w.tags or 'natural' in w.tags or 'leisure' in w.tags or 'landuse' in w.tags):return
   for s,g in zip(sites,streets):
    x,z,dx,dz=local(s)
    if abs(w.nodes[0].lon-x)>.009 or abs(w.nodes[0].lat-z)>.007:continue
    g['w'+str(w.id)]=[dict(w.tags),[[round(dx*(n.lon-x),3),round(dz*(z-n.lat),3)] for n in w.nodes if n.location.valid()]]
 RoadSource().apply_file(str(args.pbf),locations=True)
def coords(points):
 return np.round(np.array(points)[:,:2],2).tolist()
def parts(g,tp):
 if g.is_empty:return
 if g.geom_type==tp:yield g
 elif hasattr(g,'geoms'):
  for q in g.geoms:yield from parts(q,tp)
def select(i):
 s=sites[i];art=atlas[i]
 cx,cz,dx,dz=local(s)
 X,Z,W,D=s['size']
 # The outer edge of the playable bounds is sixteen metres beyond the base map.
 core=box(-X-18,-Z-18,W-X+18,D-Z+18)
 outer=box(-X,-Z,W-X,D-Z).buffer(442 if not i else 360,quad_segs=5)
 margin=outer.difference(core)
 occupied=[]
 for key in art['surroundings']:
  xy=s['shapes'][key] if key in s['shapes'] else art['surfaces'][key][2]
  occupied.append(Polygon(xy).buffer(.75))
 lines=[];paint=[];lots=[]
 excluded=[]
 for key,(tags,pts) in streets[i].items():
  if len(pts)<2:continue
  typ=tags.get('highway','')
  if tags.get('tunnel') in ('yes','building_passage') or tags.get('layer','0').startswith('-'):continue
  width={'trunk':11,'primary':10,'secondary':8,'tertiary':7,'trunk_link':6,'primary_link':6,'secondary_link':6,'tertiary_link':5,
   'unclassified':5,'residential':5,'service':3.8,'living_street':4,'motorway':13,'motorway_link':6}.get(typ)
  if width:
   for road in parts(LineString(pts).intersection(margin),'LineString'):
    if road.length<2:continue
    lines.append([int(key[1:]),width,coords(road.coords)])
    excluded.append(road.buffer(width*.37))
  elif len(pts)>3 and pts[0]==pts[-1]:
   water=tags.get('natural')=='water'
   if not (water or tags.get('leisure')=='park' or tags.get('landuse') in ('grass','forest') or tags.get('natural') in ('wood','grassland')):continue
   for patch in parts(Polygon(pts).buffer(0).intersection(margin),'Polygon'):
    if patch.area<85 or patch.interiors:continue
    paint.append([int(key[1:]),int(water),coords(patch.exterior.coords[:-1])])
    if water:excluded.append(patch)
 l,t,r,bt=outer.bounds
 meta,fids,geometry,field=pyogrio.raw.read(args.gdb,bbox=(cx+l/dx,cz-bt/dz,cx+r/dx,cz-t/dz),return_fids=True)
 height,ids=field[:2]
 reject=unary_union([core]+occupied)
 roads=unary_union(excluded)
 shapely.prepare(reject);shapely.prepare(roads)
 for j,geom in enumerate(shapely.from_wkb(geometry)):
  h=round(float(height[j]),2)
  if not (5.8<=h<170):continue
  for a in parts(geom,'Polygon'):
   if a.interiors:continue
   arr=(np.array(a.exterior.coords)[:-1,:2]-[cx,cz])*[dx,-dz]
   pts=coords(arr)
   p=Polygon(pts)
   if not p.is_valid or p.area<132 or not outer.intersects(p) or reject.intersects(p):continue
   if p.area<260 and h<12:continue
   if roads.intersects(p) and roads.intersection(p).area>p.area*.03:continue
   if np.max(np.ptp(arr,axis=0))>205:continue
   lots.append((p,[int(fids[j]),str(ids[j]).removesuffix('.0'),h,pts]))
 lots.sort(key=lambda q:(q[0].distance(core),q[1][0]))
 accepted=[]
 if lots:
  tree=shapely.STRtree([a for a,b in lots]);taken=set()
  for j,(q,rec) in enumerate(lots):
   if any(k in taken and q.intersection(lots[k][0]).area>1 for k in tree.query(q)):continue
   accepted.append(rec);taken.add(j)
 print(i,len(accepted),'buildings',len(lines),'lines',len(paint),'parks/water',flush=True)
 return accepted,[lines,paint]
def export(name,notice,data):
 text='// '+notice+'\nexport default [\n'+',\n'.join(json.dumps(v,ensure_ascii=False,separators=(',',':')) for v in data)+'\n]\n'
 (root/'src'/name).write_text(text,'utf8')
lots,ways=zip(*(select(i) for i in range(8)))
export('context-buildings.js','Zheng et al. (2026), CBMF, CC BY 4.0. FID, ID, height, local east/south. See docs/空间数据.md',lots)
export('context-ways.js','© OpenStreetMap contributors · 2026-12-26 · ODbL 1.0 · openstreetmap.org/copyright. Clipped ways; widths for display.',ways)
print(sum(map(len,lots)),sum(len(w[0]) for w in ways),sum(len(w[1]) for w in ways))
