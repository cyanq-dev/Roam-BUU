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

import json
from pathlib import Path
site=Path('src/survey-cbmf.js')
if site.exists():
    data=json.loads(site.read_text('utf8').split("export default ")[1])[2]

def pts(ids):
 p=np.array([pt for i in ids for pt in data['b'+str(i)][4]])
 x=p[:,0]+3.7245
 z=p[:,1]+33.172
 co,si=cos(.052139),sin(.052139)
 return np.stack([x*co-z*si,x*si+z*co],axis=1)
C=[27.155,1.4432,43.5415,-.8324,-.06109,.02295,471.37,256.015,454.776]
G=[26.906,1.598,53.546,.07987,-.15922,.011,480.795,255.175,455.037]
F=[24.556,1.694,38.826,-.61889,-.09241,-.01156,660.806,511.537,287.877]
P=[27.294,1.585,46.323,-.412,-.057,.03,417.763,235.039,418.795]
W=pts([33,51])
T=pts([21])
E=pts([62])
def roof(p,h,v):
 return proj(np.column_stack([p[:,0],np.full(len(p),h),p[:,1]]),v)

# The edge positions of neighbouring tower roofs are much less certain
# than the court. Keep CBMF XY fixed and compare visible eave elevations only.
def solve(x):
 w,e=x
 r=[]
 for p,q,i,h,uv in [(W,C,8,w,148),(W,C,9,w,192),(W,C,6,w,181),(W,C,5,w,198),
                     (T,G,3,e,22),(T,G,4,e,21),(T,P,3,e,35),(T,P,4,e,71),(E,G,6,e,48)]:
    r.append((roof(p,h,q)[i][1]-uv)/13.)
 return r
if __name__=='__main__':
 v=fit(solve,[54,54],1)

