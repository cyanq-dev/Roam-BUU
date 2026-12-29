"""04 courtyard. A constrained single-view construction at the inside return
on the 2026 plan. 1080 x 720. June 2026 gallery. Axes follow the inner wall
of the L-shaped building. Unknown focal length and tree depth. The camera is constrained to be on
the outdoor walk north of the library. Unconstrained solutions can put
it inside that building. The side bay alignment and the leading edge of
the planter are more useful than its absolute depth. The step
is registered to the southern edge of the court, not placed at a guessed
geographic centre. The eye height, openings, and size of the granite curb
are scale priors. The lower edge of the rose bed is only visible at right.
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

def gate04(v):
 r=[]
 a=v[:9]
 wide,y0,gate,project,sign,side,foot=v[9:]
 pref(r,a,{0:(-6.1,3.97),1:(1.522,.33),2:(41.84,2.23),3:(.08,.079),4:(0,.08),5:(0,.011),6:(4000,1531),7:(540,7),8:(360,7)})
 pref(r,v,{9:(1.684,.27),10:(.164,.036),11:(2.244,.256),12:(1.173,.58),13:(.621,.152),14:(1.19,.295),15:(23.27,1.08)})
 # Ground is hidden by the gate. Use the canopy bottom, the right jamb
 # and the continuous step visible against the street.
 assess(r,a,[[-side+.5*wide,gate+y0,0],[-side-.5*wide,gate+y0,0],[-side+.5*wide,y0,0]],[[453,315],[273,319],[452,565]],6)
 edge(r,a,[0,0,0],[0,3,0],[[486,282],[487,348]],5)
 edge(r,a,[0,y0,foot],[-5,y0,foot],[[379,651],[1020,656]],5)
 edge(r,a,[0,0,foot],[-5,0,foot],[[512,684],[855,686]],6)
 base=y0+gate+.342
 assess(r,a,[[-side,base,project],[-side,base+sign,project],[-side,base+.5*sign,project]],[[361,279],[361,206],[363,242]],7)
 # Top and bottom edges of the soffit which returns at a right angle.
 edge(r,a,[-.565,base,project],[-.565,base,13],[[483,276],[607,243]],10)
 edge(r,a,[-.565,base+sign,project],[-.565,base+sign,13],[[483,209],[605,158]],12)
 return np.array(r)
p=fit(gate04,[-6,1.56,40,.09,.004,0,4230,540,360,1.715,.153,2.28,1.1,.59,1.25,23.672])
v=p[:9]
print('FoV',np.arctan(360/v[6])*360/np.pi)
for uv,plane,y in [([356,696],1,0),([356,696],2,p[-1]),([356,547],2,p[-1]),([337,334],2,p[-1]),([878,587],1,p[10]),([891,75],0,-1),([619,244],0,-.565),([282,217],2,p[12]),([401,566],1,p[10]),([356,564],1,p[10]),([470,232],2,p[12])]:
 print(uv,np.round(unproj(uv,v,plane,y),3))
