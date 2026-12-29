"""Fit the west facade of the humanities building from four views.
Run with numpy and scipy. Height in the program is a rendering constraint,
not a survey. The planar fit is constrained by OSM way 1294957976.
Input views (BUU): gallery wall image of 2026-06-04 (f=15 mm, wide, 1380
x 920), admission panorama (1500 x 450), graduate exam 2027 PDF p.11 left
(1598 x 2131) and the management college front view (500 x 298).
Pixel pairs mark feature corners in that order. Some views are cropped.
The fits on the vertical plane do not determine absolute ground height.
"""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from scipy.optimize import least_squares
from math import cos,sin,atan
W=54.31
# world x points south along the west wall, depth is west
def rot(a,b,c):
 R=np.array([cos(a),0,sin(a)])
 D=np.array([sin(a)*sin(b),-cos(b),-cos(a)*sin(b)])
 Z=np.array([sin(a)*cos(b),sin(b),-cos(a)*cos(b)])
 return np.stack([R*cos(c)+D*sin(c),-R*sin(c)+D*cos(c),Z])
def cam(v):
 return v[0:3],rot(*v[3:6]),v[6],v[7:9]
def proj(P,v):
 pos,R,f,c=cam(v)
 uvw=(P-pos)@R.T
 return f*uvw[:,:2]/uvw[:,2:]+c
def unproj(uv,v,plane=1,height=0):
 pos,R,f,c=cam(v)
 r=np.append((np.array(uv)-c)/f,1.)@R
 return pos+r*(height-pos[plane])/r[plane]
# camera x y z yaw elevation roll focal horizontal/vertical offsets
start=np.array([[1.8,.29,77,0,.386,0,575,690,460],
                [-54,1.67,73,.54,.14,-.012,1060,750,225],
                [-38,1.58,19,1,.212,0,1480,799,1065.5],
                [-4,1.56,75,.02,.221,.001,489,250,149.]])
prior=np.array([[np.inf,.35,np.inf,1,.5,.12,16,7,7],
                [np.inf,.45,np.inf,1,.5,.12,520,55,145],
                [np.inf,.45,np.inf,1,.5,.12,275,12,12],
                [np.inf,.55,np.inf,1,.5,.12,355,25,49]])
names=['wall','roof','slab','eave','towers','towerN','towerS','letters',
       'N','n','a','b','c','d','e','f','g','h','i','j',
       'up','low','top2','base2','full','char1','char2','char3']
first=[-W/2,W/2,6.32,21,24.98,-23.3,-13.56,-22.54,
       -18.37,-15.01,-14.27,-7.05,-7.19,-.34,5.3,12.,12.61,16.04,16.88,20.27,
       20.11,13.98,13.38,7.18,20.18,19,17,15]
data=[
 ('wall','slab', (488,667),(656,292),(31,1074),(98,235)),
 ('wall','eave',(499,567),(664,79),(97,335),(101,143)),
 ('roof','slab',(865,664),(1248,325),(1268,1241),(457,235)),
 ('roof','eave',(853,564),(1232,159),(1246,954),(454,133)),
 ('towerN','towers',(525,539),None,(284,218),(123,118)),
 ('towerS','towers',(590,538),(840,48),(622,441),(184,116)),
 ('towerS','eave',(590,566),(841,102),(623,588),(184,142)),
 ('letters','char1',(529,579),(730,111),(317,519),(128,156)),
 ('letters','char2',(528,591),(730,135),(313,594),(128,167)),
 ('letters','char3',(527,603),(730,161),(309,675),(127,179)),
 ('N','up',(562,576),(793,114),(500,587),(159,152)),
 ('n','up',(583,576),(832,120),(600,635),(179,152)),
 ('N','low',(560,615),(793,193),(490,822),(159,188)),
 ('n','low',(581,615),(833,197),(597,858),(178,188)),
 ('N','top2',(560,621),(793,207),(490,864),(159,194)),
 ('n','base2',(579,661),(833,291),(591,1131),(178,230)),
 ('a','top2',(587,621),(843,210),(618,906),(183,193)),
 ('b','top2',(630,620),(916,218),(780,951),(223,193)),
 ('a','base2',(585,662),(844,292),(614,1137),(183,230)),
 ('b','base2',(629,662),(918,297),(779,1161),(223,230)),
 ('c','up',(636,575),(924,133),(797,732),(229,150)),
 ('d','up',(679,575),(991,142),(920,799),(269,149)),
 ('c','low',(635,614),(927,207),(795,931),(229,187)),
 ('d','low',(679,614),(996,215),(922,972),(269,186)),
 ('e','full',(723,575),(1056,154),(1024,854),(312,147)),
 ('f','full',(765,574),(1113,160),(1105,893),(356,147)),
 ('e','low',(724,614),(1062,223),(1030,1021),(312,186)),
 ('f','low',(768,614),(1121,230),(1109,1045),(356,186)),
 ('e','top2',(725,620),(1063,233),(1031,1053),(313,191)),
 ('f','base2',(769,660),(1129,309),(1115,1201),(357,229)),
 ('g','full',(770,574),(1123,162),(1117,902),(362,146)),
 ('h','low',(794,613),(1158,232),(1159,1059),(384,185)),
 ('i','top2',(800,619),(1167,245),(1167,1090),(391,191)),
 ('j','base2',(824,659),(1201,314),(1214,1229),(414,229))]
idx=[[names.index(x),names.index(y)] for x,y,*_ in data]
views=np.float64([[list(e) if e else [np.nan]*2 for e in t[2:]] for t in data]).transpose(1,0,2)
def split(V):
 return V[:36].reshape(4,9),np.r_[first[:2],V[36:]]
def pts(U):
 return np.c_[U[idx],np.zeros(len(idx))]
def err(V,detail=False):
 cams,U=split(V)
 P=pts(U)
 raw=np.array([proj(P,v) for v in cams])-views
 if detail:return raw
 e=np.nan_to_num(raw/np.array([1,1.93,4.6,.93])[:,None,None]).ravel()
 e=np.r_[e,((cams-start)/prior).ravel()]
 # At near-ground point of view, grass obscures bottom of the library.
 # Model eave height supported by construction document, with scope for
 # difference in datum and attribution to other top edges.
 e=np.r_[e,(U[3]-22.5)/1.15,(U[2]-6.48)/.87]
 return e
if __name__=='__main__':
 r=least_squares(err,np.r_[start.flatten(),first[2:]],loss='soft_l1',max_nfev=420,x_scale='jac',f_scale=1.6)
 cams,U=split(r.x)
 print('x,y,z,yaw,el,rot,fx,cx,cy\n',np.round(cams,3))
 print(dict(zip(names,np.round(U,3).tolist())))
 errs=np.linalg.norm(err(r.x,True),axis=-1)
 print('median pixels',np.round(np.nanmedian(errs,axis=1),2),'max',np.round(np.nanmax(errs,axis=1),2))
 print('Triangulated features (x south, y up, z west)')
 for name,p,q in [
  ('N canopy front corner',(952,314),(945,1188)),
  ('S canopy front corner',(1183,329),(1295,1250)),
  ('N wall corners over plaza',(876,390),(749,1400)),
  ('N wall rail return',(876,369),(750,1342)),
  ('N wall stair rail corner',(971.5,369.5),(1169,1338)),
  ('N wall stair left',(971.5,390),(1169,1401)),
  ('N street rail top',(876,399),(1010,1480)),
  ('N street rail base',(876,424),(1016,1618)),
  ('N street ramp rail top',(803,399),(653,1488)),
  ('N street ramp rail base',(803,424),(647,1650)),
  ('N corner railing over ramp',(683,378),(164,1395)),
  ('N canopy vertical steel',(975,390),(947,1394)),
  ('N canopy pillar top',(975,330),(947,1252)),
  ('S stair outer',(1314,395),(1571,1397)),
  ('S stair rail',(1314,379),(1569,1357)),
  ('N upper first panel',(817,307),(505,1152))]:
  def residual(pt):
   return np.r_[proj(pt[None],cams[1]).ravel()-list(p),(proj(pt[None],cams[2]).ravel()-list(q))*.414]
  fit=least_squares(residual,[-10,1,5])
  print(name,np.round(fit.x,2),'error px',round(np.linalg.norm(fit.fun),2))
 for i in [1,2]:
  print('underground and surface unprojection, y=−.64')
  for uv in ([(804,425),(877,424),(1027,424),(1375,424),(688,399),(1253,425)] if i==1 else [(1016,1618),(647,1650),(1325,1559),(1367,1539),(1594,1477)]):
   print(uv,np.round(unproj(uv,cams[i],1,-.64),3))

