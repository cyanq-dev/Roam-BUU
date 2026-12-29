"""The square basin and stair are derived solely from the two campus images.
The dimensions, riser count and aperture centre are estimates. Requires NumPy and SciPy.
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

# North face of the Honglingjin Bridge library. Positive x points west.
# Image 1 is the 'Library' item in the campus gallery. Image 2 is the
# 1280 x 300 photo crop on the official college profile, lens unknown.
A0=[-14,1.7,18,.67,.09,0,374,300,200]
B0=[-14,.95,10,1.15,.04,0,747,640,150]
M0=[7.86,3.48,2.64,7.89,1.2,5.4,3.54,
 2.,6.09,14.5,7.4,.89,4.54,2.22,
 7.47,5.3,4.22,3.28]
def res(a):
 A,B=a[:18].reshape((2,9))
 h,y,w,s,y1,med,st,fx,fz,fw,fd,fh,top,dx,x0,run,wide,z0=a[18:]
 r=[]
 for v,q in zip((A,B),(A0,B0)):
    pref(r,v,{1:(q[1],.387),5:(0,.021),6:(q[6],.21*q[6]),7:(q[7],6),8:(q[8],27 if v is B else 5)})
 pref(r,a[18:],{0:(7.86,1.),1:(3.48,.29),2:(2.86,.69),3:(7.94,1.54),4:(1.1,.35),5:(5.45,.48),6:(3.54,.27),9:(14.5,4),10:(7.4,1.9),11:(.85,.18),12:(4.45,.92),13:(2.3,.86),15:(5.31,.95),16:(4.6,1.05),17:(2.94,.72)})
 for v,cent,cover,sc in [(A,[[277,240],[311,242],[276,164],[311,172],[195,145],[359,186]],[[294,209]],1.64),(B,[[122,144],[199,154]],[[156,59]],2.61)]:
    pts=[[-w/2,y,0],[w/2,y,0],[-w/2,h,0],[w/2,h,0],[-s,h,0],[s,h,0]]
    assess(r,v,pts[:len(cent)],cent,sc)
    assess(r,v,[[0,med,0]],cover,sc*2)
    if v is A:
       edge(r,v,[-w/2,h-y1,0],[w/2,h-y1,0],[[279,184],[310,188]],1.1)
       edge(r,v,[-s,0,0],[-s,h,0],[[195,287]],1.46)
       edge(r,v,[s,0,0],[s,h,0],[[359,266]],1.43)
       edge(r,v,[-w/2,0,0],[-w/2,h,0],[[277,287]],1.4)
       edge(r,v,[w/2,0,0],[w/2,h,0],[[311,288]],1.4)
       edge(r,v,[-s,h,0],[s,h,0],[[90,120]],2.48)
       edge(r,v,[-w/2,0,0],[w/2,0,0],[[102,300],[165,296],[325,289]],3.63)
       # Projecting frames and parapet are constrained by the front wall.
    else:
       edge(r,v,[-w/2,0,0],[-w/2,y,0],[[128,259]],2.46)
       edge(r,v,[w/2,0,0],[w/2,y,0],[[201,199]],3.54)
       edge(r,v,[s,0,0],[s,h,0],[[305,79],[307,196]],4.1)
       edge(r,v,[-s,0,0],[s,0,0],[[46,265],[126,258]],5.17)
    F=[fx,0,fz]
    def fountain(x,y,z):return [fx+x,y,fz+z]
    points=[fountain(0,top,0),fountain(0,fh+.01,0),fountain(dx,fh+.62,0),fountain(-dx,fh+.62,0)]
    uv=[[241,186],[240,298],[288,287],[177,296]] if v is A else [[271,-20],[261,253],[350,228],[177,222]]
    if v is A:
       assess(r,v,points,uv,3.6)
       assess(r,v,[fountain(-fw/2,fh,-fd/2),fountain(-fw/2,fh,fd/2),fountain(fw/2,fh,fd/2),fountain(-fw/2,0,fd/2)],[[20,310],[143,346],[469,300],[145,376]],3.82)
    else:
       assess(r,v,points[1:],uv[1:],7.45)
       assess(r,v,[fountain(fw/2,fh,fd/2),fountain(fw/2,0,fd/2)],[[664,244],[665,277]],5.4)
       edge(r,v,fountain(-fw/2,fh,fd/2),fountain(fw/2,fh,fd/2),[[395,258]],2.33)
    # Rising westward, parallel to the facade, not towards its middle opening
    stair=[[x0,0,z0-wide/2],[x0,0,z0+wide/2],[x0+run,st,z0-wide/2],[x0+run,st,z0+wide/2]]
    first=[[372,293],[423,296],[414,247],[458,246]] if v is A else [[392,248],[499,246],[461,161],[574,157]]
    assess(r,v,stair,first,6.96 if v is A else 12.55)
 return r
if __name__=='__main__':
 a=fit(res,np.r_[A0,B0,M0])
 print('normalized errors',np.round(res(a),1))

