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

# Canon EOS 5D Mark II, 28 mm, 2020-04-03. Faculty gallery.
# Local origin is the SE corner of OSM 673534379. North along local X.
length=25.282
def loss(p):
 x,y,z,a,b,c,f,h,peak,u,v,l,projA,step,rim,ch,eh=p
 v1=np.r_[p[:7],600.,400.]
 r=[]
 pref(r,p,{1:(1.584,.279),6:(933.33,21),7:(14.541,2.252),8:(16.6,1.803),9:(8.743,1.12),10:(5.985,1.194),11:(.508,.153),12:(6.618,1.379),13:(3.217,.873),14:(.095,.13),15:(12.66,1.1),16:(1.266,.19)})
 def pt(x,y,u,v,s=5.7,z=0):assess(r,v1,[[x,y,z]],[[u,v]],s)
 pt(0,h,430,68,4.5)
 pt(length,h,1033,318,5.87)
 pt(0,0,399,766,10.812)
 pt(length,0,1082,683,14.443)
 pt(length/2,peak,814,135,9.621)
 pt(length/2-projA*.5,h+.609,710,161,13.667)
 pt(length/2+projA*.5,h+.538,905,253,12.466)
 for yy,xi in [(u,[[417,308],[610,353],[780,396],[1043,460]]),(v,[[412,432],[760,485],[1035,523]])]:
   edge(r,v1,[0,yy,0],[length,yy,0],xi,4.14)
 for yy,xi in [(u,[[417,308],[193,455],[65,546]]),(v,[[412,432],[205,530],[96,579]])]:
   edge(r,v1,[0,yy,0],[0,yy,-44],xi,6.41)
 edge(r,v1,[0,0,0],[0,0,-42],[[397,769],[214,708],[28,655]],7.92)
 edge(r,v1,[0,l,0],[length,l,0],[[762,709],[917,693]],4.838)
 pt(ch,l,848,703,7.31)
 pt(ch-2.565,l+3.128,754,580,10.14)
 pt(ch+2.565,l+3.128,927,596,10.15)
 # Axial openings of the upper gym, corner and roof step
 edge(r,v1,[0,h+step,-3],[0,h+step,-50],[[331,73],[97,389]],14.21)
 pt(0,h+step,331,73,13.402,z=-6.812)
 return r
start=[-11,1.65,15,.7961,.248,0,933,14.48,16.45,9.221,6.675,.375,7.5,1.337,.116,12.632,1.204]
p=fit(loss,start)
V=np.r_[p[:7],600.,400.]
def back(plane,pts,height=0):
 for u,v in pts:
    q=unproj((u,v),V,plane,height)
    print((u,v),np.round(q,3))
back(2,[(430,67),(1033,318),(415,433),(707,172),(907,262),(811,136),(491,175),(544,265),(585,210),(633,294),(778,293),(859,379),(969,345),(989,411),(1008,357),(1024,413),(507,372),(549,417),(605,391),(647,399),(685,406),(720,441),(779,428),(796,496),(874,444),(887,505),(944,464),(960,518),(479,567),(666,642),(690,579),(734,674),(752,580),(831,703),(859,585),(928,691),(955,579),(980,695)])
back(0,[(328,73),(243,238),(309,223),(301,310),(247,356),(199,303),(239,286),(167,374),(198,351),(131,411),(158,384),(96,453),(121,424),(109,468),(81,489),(307,590),(390,570)])
back(1,[(357,774),(836,727),(938,716),(1025,694),(1085,684),(944,755),(298,718),(147,715)])

