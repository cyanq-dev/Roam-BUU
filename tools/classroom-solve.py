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

# 2024-09-08, ILCE-9, 16 mm. Work in a 1200x675 copy of the frame.
desks=[(0,0,583,389,677,389,573,398,689,398),(0,1,566,407,689,407,557,420,700,420),(0,2,565,434,721,434,552,455,738,455),(0,3,549,483,775,483,533,525,811,525),
 (-1,2,333,431,491,433,294,451,462,453),(-1,3,230,471,442,475,164,504,397,511),(1,2,817,437,983,438,862,458,1044,461),(1,3,893,486,1125,487,956,531,1237,531),(2,1,967,408,1121,408,1008,419,1158,419),
 (-2,2,83,428,236,431,25,445,178,449),(-2,1,183,406,306,406,154,415,270,418)]
def loss(p):
 x,y,z,a,b,c,f,w,h,d,fx,pz,tw,td,dx,dz=p
 v=np.r_[p[:7],600.,337.5];r=[]
 pref(r,p,{6:(540,18),1:(1.57,.198),9:(.209,.04),8:(3.507,.523),12:(.985,.147),13:(.588,.14)})
 assess(r,v,[[-w/2,h,0],[w/2,h,0] ],[[346,133],[952,119]],3.3)
 # actual stage top + front edge differ in depth
 assess(r,v,[[.97,d,0],[.97,d,1.49],[.97,0,1.49]],[[721,413],[740,432],[740,454]],12.)
 edge(r,v,[0,d,1.49],[2,d,1.49],[[533,435],[737,431]],4)
 edge(r,v,[0,0,1.49],[2,0,1.49],[[535,459],[741,454]],4)
 for i,j,*uv in desks:
   cen=[fx+dx*i,.758,pz+dz*j]
   pts=np.array([[u*tw/2,0,t*td/2] for t in [-1,1] for u in [-1,1]])+cen
   assess(r,v,pts,np.array(uv).reshape(4,2),5+max(0,uv[-1]-430)*.089)
 edge(r,v,[-w/2,.83,0],[-w/2,.83,4],[[0,396],[349,351]],11)
 edge(r,v,[w/2,h,0],[w/2,h,4],[[1090,44],[1005,90]],5)
 for i,j,side,u0,v0 in [(-1,2,1,458,577),(-1,1,1,501,510),(1,0,-1,767,477),(-1,3,1,397,671),(1,2,-1,851,586),(1,1,-1,810,521)]:
   cen=[fx+dx*i,.021,pz+dz*j]
   pt=np.array([side*(tw/2-.064),0,td*.5])+cen
   assess(r,v,[pt],[[u0,v0]],11.)
 pref(r,p,{12:(.998,.087),13:(.499,.065)})

 return r
p=fit(loss,[-.344,1.54,6.43,-.051,.03,0,550,7.432,3.35,.22,-.084,2.01,.87,.441,1.509,1.123])
v=np.r_[p[:7],600.,337.5]
for pt in [(612,198),(840,344),(456,252),(613,338),(1006,219),(956,231),(347,285)]:
 print(pt,unproj(pt,v,2,.082))
for pt in [(190,389),(316,363),(242,376)]:
 print(pt,unproj(pt,v,0,-p[7]/2))
for pt in [(425,339),(532,370),(619,340),(696,339),(754,430)]:
 print(pt,unproj(pt,v,2,1.094))

# Backproject the two head corners of the door in the right-hand wall.
for pt in [(1006,219),(956,231)]: print(pt,unproj(pt,v,0,p[7]/2))
# Desk height is a scale constraint. Do not infer the depth behind
# the photograph or place this classroom in a particular numbered room.

