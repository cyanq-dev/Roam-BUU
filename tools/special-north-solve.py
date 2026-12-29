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

# The two northern elevations: a frontal view (N, Dec 2026),
# an oblique (E, Oct 2026) and a longer lens (S, June 2026).
# All positions follow the local tangent frame of our 673534380/381
# service plan, before the game offset.
def npart(x):return [-14.503-x,-118.508+.0260*x]
def epart(x):return [-2.772+x,-119.918-.01568*x]
def pt(pair,y):
 return [pair[0],y,pair[1]]
def loss(p):
 N,E,S=np.r_[p[:7],450,299.5],np.r_[p[7:14],450,337.5],np.r_[p[14:21],450,300]
 h,rise,top,first,space,firstE,delta,rest,step,statX,statZ,radius,cen,blue,side=p[21:]
 r=[]
 for v,f,err in [(N,750,34),(E,556,37),(S,1750,48)]:
    pref(r,v,{1:(1.59,.251),3:(0,.13 if f>730 else .73),4:(0,.109),5:(0,.025),6:(f,err)})
 pref(r,p[21:],{0:(14.12,1.677),1:(3.41,.396),2:(1.98,.452),3:(2.41,.491),4:(3.17,.422),5:(2.33,.464),6:(4.082,.54),7:(3.28,.371),8:(3.17,.521),
   9:(-11.69,3.231),10:(-96.519,2.42),11:(2.744,1.684),12:(3.669,.883),13:(16.712,2.744),14:(40.086,4.815)})
 r.append((h-top-3*rise-1.749)/.319)
 def w(i,j):return pt(npart(first+i*space),h-top-j*rise)
 def e(i,j):return pt(epart(firstE+(delta if i>=1 else 0)+(rest if i>=2 else 0)+max(i-2,0)*step),h-top-j*rise)
 def ends(v,uv,s):
    assess(r,v,[pt(npart(0),h),pt(epart(0),h),[-14.93,h,-134.397],[-2.911,h,-135.613]],np.array(uv).reshape(-1,2),s)
 ends(N,[346,94,535,94,372,156,508,153],3.193)
 ends(E,[80,115,272,122,157,170,277,174],4.873)
 assess(r,E,[pt(epart(side),h)],[[758,136]],6.577)
 assess(r,N,[pt(npart(blue),h+1.635)],[[60,63]],4.004)
 for j,y in enumerate([122,182,241,302]):
    first4=5 if j<=1 else 3
    assess(r,N,[w(i,j) for i in range(first4)],[[303-i*50,y] for i in range(first4)],2.734)
    for i,px in [(0,574),(2,694),(3,739),(4,781),(5,827),(6,873)]:
       assess(r,N,[e(i,j)],[[px,y-1]],4.121)
 assess(r,N,[e(1,0)],[[636,124]],4.911)
 assess(r,E,[w(0,0),w(1,0)],[[34,141],[-20,140]],6.78)
 for j,y in enumerate([149,206,260,316]):
    assess(r,E,[e(0,j)],[[310+j*1.754,y]],3.771)
 assess(r,E,[e(2,0),e(3,0),e(4,0)],[[419,151],[459,152],[496,153]],3.327)
 assess(r,E,[pt(epart(0),0)],[[278,349]],4.)
 assess(r,S,[w(0,2),w(1,2),w(2,2),w(0,3),w(1,3)],[[350,34],[241,32],[134,32],[351,164],[245,164]],4.185)
 assess(r,S,[pt(npart(0),0)],[[443,248]],12.8)
 edge(r,S,pt(npart(0),0),pt(npart(0),h),[[428,102],[430,151]],11.)
 # Differential burial of the plinth is unknown. Use the visible steel rim.
 def sculpture(v,xy,weights):
    pts=np.asarray([[statX,cen+radius,statZ],[statX+radius,cen,statZ],[statX-radius,cen,statZ],[statX,cen-radius,statZ]])
    for uv,q,wt in zip(xy,pts,weights):
       if wt:assess(r,v,[q],[uv],wt)
 sculpture(N,[[450,171],[533,253],[369,253],[449,338]],[3.211,3.184,3.184,8.154])
 sculpture(E,[[6,178],[89,250],[0,0],[2,322]],[12.539,8.531,0,14.338])
 sculpture(S,[[0,0],[776,74],[411,74],[585,248]],[0,12.539,12.88,10.53])
 return r
x=[-9.42,1.498,-71.282,0,.034,0,748,
  -8.3,1.595,-82.263,.419,.058,0,573,
  -8.955,1.569,-68.25,-.11,-.002,0,1751,
  14.581,3.511,1.942,2.347,3.129,2.241,3.769,3.321,3.195,-10.077,-96.193,2.672,3.635,16.941,39.41]
if __name__=='__main__':p=fit(loss,x)

