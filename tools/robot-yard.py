import os
os.environ["OPENBLAS_NUM_THREADS"]="1"
import numpy as np
from scipy.optimize import least_squares
from math import cos,sin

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

# Campus coordinates are east, height, south, before the game offset.
# Camera convention principal point & focal length in pixels.
def assess(r,v,P,xy,s=1):
 r.extend(((proj(np.array(P),v)-xy)/s).flatten())
def pref(r,v,d):
 for i,(a,w) in d.items():r.append((v[i]-a)/w)
def edge(r,v,p,q,uv,s=1.):
 line=proj(np.array([p,q]),v)
 d=line[1]-line[0]
 r.extend((np.array(uv)-line[0])@([d[1],-d[0]]/np.linalg.norm(d))/s)
def show(f,v,s=0):
 print(np.round(v,5),' rms',round(np.mean(np.array(f(v))**2)**.5,2))
 if s:print(np.round(f(v),2))
def fit(f,x,s=0):
 par=least_squares(f,x,x_scale='jac',loss='soft_l1',f_scale=2.5,max_nfev=400)
 show(f,par.x,s)
 return par.x

# The north side of the teaching building. Origin at plaque in photos
# H (img 2) and J (img 5), K faces east (img 0). Axes x west, z north.
def solve(t):
 h,j,k=t[:9],t[9:18],t[18:27]
 dw,dh,lim,h0,h1,step,base,side,delta,x0,rise,bh,bw,E,L,aw,ah,N=t[27:45]
 r=[]
 for v,w,H,f,df in [(h,1000,750,752,42),(j,1920,1080,1450,220),(k,1920,1080,1450,220)]:
  pref(r,v,{6:(f,df),7:(w/2,10),8:(H/2,10),5:(0,.034)})
 pref(r,h,{1:(1.2,.37),2:(9,3)})
 pref(r,j,{1:(2.75,.42),2:(11,3)})
 pref(r,k,{1:(1.52,.2),3:(-1.6,.18)})
 pref(r,t,{27:(1.84,.15),28:(2.21,.116),29:(3.81,.35),30:(2.95,.31),31:(4.23,.28),32:(.294,.009),33:(1.78,.33),34:(2.8,.26),35:(3.043,.112),36:(6.069,.48),37:(1.25,.31),38:(1.45,.3),39:(2.72,.42),40:(15.6,3),41:(12.4,1.37),42:(4.94,.63),43:(3.88,.31),44:(2.6,.44)})
 for v,xy,d in [(h,[(180,164),(337,166),(186,357),(335,351)],4.8),(j,[(499,192),(632,195),(501,422),(620,408)],7.6)]:
  assess(r,v,[[-dw/2,dh+step,.087],[dw/2,dh+step,.087],[-dw/2,step,.087],[dw/2,step,.087]],xy,d)
 for v,xy in [(h,[(82,-4),(414,12),(85,112),(414,120)]),(j,[(404,0),(708,42),(413,137),(707,155)])]:
  assess(r,v,[[-lim/2,h1,.25],[lim/2,h1,.25],[-lim/2,h0,.25],[lim/2,h0,.25]],xy,6)
 edge(r,h,[0,0,base],[10,0,base],[[0,405],[338,391],[557,379]],4.1)
 edge(r,j,[0,0,base],[10,0,base],[[302,476],[620,443],[819,427]],7.1)
 for v,xy in [(j,[[297,147],[761,187]]),(h,[[26,162],[487,154]])]:
  assess(r,v,[[-side,2.416,0],[side,2.416,0]],xy,12)
 # Window sequence, six return bays and service bay on the right (west).
 for v,xy in [(j,[[928,172],[1039,176],[1124,175],[1201,181],[1264,183],[1318,184],[1378,185]]),(h,[[654,151],[778,155],[934,158]])]:
  assess(r,v,[[x0+i*delta,2.385,-rise] for i in range(len(xy))],xy,7.1 if v is j else 26.)
 # cabinet and wing of planting bed (shared ground controls)
 for v,xy in [(h,[[102,364],[99,188]]),(j,[[456,418],[452,227]])]:
  assess(r,v,[[-1.71,step,.796],[-1.71,step+1.984,.796]],xy,8.3)
 # View K from just off the red mat
 assess(r,k,[[-4.26,0,base],[-4.26,.543,base]],[[1251,679],[1255,563]],10.4)
 assess(r,k,[[-4.26,step,.62],[-4.26,step+1.984,.62]],[[1569,620],[1578,141]],37.7)
 # Cross-hatching. Closest line runs W-E, other edge N-S.
 edge(r,j,[-3.65,0,2],[-3.65,0,12],[[333,485],[593,561]],20)
 edge(r,k,[-3.65,0,2],[-3.65,0,9],[[321,741],[1129,706]],10.)
 edge(r,k,[-3.65,0,2.461],[3,0,2.461],[[1129,706],[1293,889]],14.)
 # ceiling and two sectional shutters below the deck facing west.
 assess(r,k,[[-E+.98,ah,L+.9],[-E+.98,ah,0],[-E+.98,ah+1.042,L+.9],[-E+.98,ah+1.042,0]],[[98,123],[1262,133],[86,21],[1250,57]],12)
 assess(r,k,[[-E,0,N+aw/2],[-E,2.235,N+aw/2],[-E,2.235,N+1.5*aw+1.18]],[[836,434],[836,268],[362,264]],9)
 r.append((L-N-2*aw-.2)/.28)
 r.append((j[0]+E-6.288)/.729)
 r.append((j[2]-L-2.052)/.62)
 return r
v0=[-1.4,1.05,9,.486,-.21,0,752,500,375,-8,3,10,.904,-.267,0,1450,960,540,3,1.55,4.9,-1.62,-.17,0,1450,960,540,1.88,2.21,3.81,2.96,4.26,.31,1.78,2.8,3.047,4.6,1.25,1.45,2.72,16,13,4.9,3.89,2.6]
t=fit(solve,v0)
print("railing J", np.round([unproj(p,t[9:18],1,t[10]-.553) for p in [(30,848),(390,888)]],2))
for v,px in [(t[:9],[(220,422),(958,574),(557,416),(265,384),(69,438)]),(t[9:18],[(333,485),(593,561),(1274,770),(609,435),(270,483),(838,417)]),(t[18:27],[(319,742),(1129,705),(1293,889),(1268,681)])]:
 print('yellow,step',np.round([unproj(p,v) for p in px],2)[:,[0,2]])
print('N5 wall', np.round([unproj(p,t[9:18],2,-t[37]) for p in [(1213,117),(1449,225),(1480,114),(1544,139),(1623,105)]],2))

