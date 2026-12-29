"""North quadrangle, main BUU campus. Compare the 12.86 s video frame
(1920 x 1080) against roof divisions in CBMF and edge controls from OSM.
The fit distinguishes the different rooflines from the median pixel height.
Coordinates in local metres. Principal point, camera height, storey heights
and portal scale are soft priors. This view cannot establish the back wall.
See docs/复原依据.md for sources and scope. Requires NumPy and SciPy.
"""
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

# 13. South corners and diagonal direction from CBMF 711603 & 711543.
A=np.array([-25.272,-38.997])
B=np.array([-3.966,-38.756])
C=np.array([4.947,-47.420])
i13=(B-A)/np.linalg.norm(B-A);j13=np.array([-i13[1],i13[0]])
k13=(C-B)/np.linalg.norm(C-B)
def pt(xz,h):
 return [xz[0],h,xz[1]]
def along(h,u,t=0):return pt(B+u*i13+j13*t,h)
def nextwall(h,u):return pt(B+k13*u,h)
W=np.linalg.norm(B-A)
def data(x):
 r=[];v=x[:9]
 H,H1,H2,hg,turn,dz,g0,gt,gz,u14=x[9:]
 # corner of main block, division of brick/upper section
 assess(r,v,[along(H,-W+1.13),along(H,0),along(H2,0),along(H2,-W+1.13),along(H1,-W),along(0,-W)],[ [626,20],[1281,12],[1279,271],[618,274],[584,139],[568,688]],8)
 edge(r,v,along(H,-W),along(0,-W),[[588,39],[578,295],[570,573]],3)
 edge(r,v,along(H,0),along(0,0),[[1286,17],[1291,246],[1294,405]],3)
 edge(r,v,along(H,0),nextwall(H,12),[[1307,26],[1346,41],[1507,108]],6)
 edge(r,v,nextwall(H1,8),nextwall(H1,28),[[1508,197],[1600,235],[1681,262]],6)
 edge(r,v,along(H1,-W),along(H1,-W-20),[[181,144],[470,141]],5)
 edge(r,v,along(0,-W-16),along(0,-W),[[505,690],[350,687]],9)
 edge(r,v,along(hg,-13.862,-dz),along(hg,-5.718,-dz),[[820,584],[952,585]],7)
 # Hospital return. East extremity, edge of photographed sign wall, height of the barrier.
 edge(r,v,[-22.687,0,-.389],[-22.687,10,-.389],[[171,34],[165,169]],82)
 assess(r,v,[[g0,0,gz],[g0,gt,gz]],[[1076,808],[1074,408]],10)
 edge(r,v,[g0,gt,gz],[g0+10,gt,gz-.17],[[1293,408],[1910,410]],3)
 edge(r,v,[g0,0,gz],[g0+10,0,gz-.17],[[1296,815],[1912,812]],7)
 # First turnstile. Scale prior, not a measured dimension.
 assess(r,v,[[turn,0,gz-.89],[turn,1.15,gz-.89]],[[453,787],[451,671]],20)
 edge(r,v,[u14,0,-32.843],[u14,20,-32.843],[[1668,7],[1684,329]],21)
 pref(r,x,{0:(-19.957,3.45),1:(1.595,.18),2:(22,4.27),3:(0,.098),5:(0,.025),7:(960,9),8:(540,9),
      9:(19.11,1.08),10:(15.64,.88),11:(12.37,.64),12:(3.414,.38),13:(-19.957,1),14:(3.59,1),
      15:(-13.9,2),16:(3.6,.56),17:(6.33,1.08),18:(8.088,3.3)})
 return np.array(r)
s0=[-15,1.585,25,0,.057,0,2140,960,540,19.2,15.9,12.66,3.5,-20,3.8,-14,3.67,6.34,7.7]
s=fit(data,s0)
v=s[:9]
print('fov',np.arctan(540/v[6])*360/np.pi)

def view(uv,depth):
 # Local coordinates along the edge on the upper elevation
 pos,R,f,c=cam(v)
 r=np.r_[(np.array(uv)-c)/f,1.]@R
 p=pos+r*(depth-np.dot(pos[[0,2]]-B,j13))/np.dot(r[[0,2]],j13)
 return np.round([np.dot(p[[0,2]]-B,i13),p[1]],3)
for depth,pixels in [
 (0,[(685,169),(793,215),(1155,164),(1252,217),(745,86),(745,123),(1210,102),(1023,273)]),
 (-.5,[(541,185),(486,247),(384,286),(452,345),(512,392),(469,452),(509,498),(468,556),(366,607),(545,661)]),
 (-3.64,[(705,330),(758,328),(793,338),(815,345),(1017,341),(1039,316),(1075,316),(766,308),(760,395),(764,457),(760,496),(760,558),(891,571),(796,585),(1032,605),(1148,302)])]:
 print(depth,' m',[(p,list(map(float,view(p,depth)))) for p in pixels])
for uv,plane,t in [([1300,500],2,s[17]),([1418,590],2,s[17]),([431,782],2,s[17]-.89),([971,786],2,s[17]-.89),([807,731],2,s[17]-.89),([157,278],0,-20.92),([219,455],0,-20.92),([229,365],0,-20.92),([34,106],0,-20.92)]:
 print(uv,np.round(unproj(uv,v,plane,t),3))

