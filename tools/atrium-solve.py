"""Register atrium openings against the west wall of the humanities library.
Window coordinates use tools/library-solve.py. The frame at 34.65 s is
1570 x 904 including the letterbox of the public video player. South,
up, west in local metres. Relative depth is less constrained than width.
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

def fitA(v):
 a=v[:9]
 L,R,Z,C,D,W,H,T,B,rails,slab,ceil,win=v[9:22]
 r=[]
 pref(r,a,{0:(0,6),1:(15.21,.52),2:(-8.9,5),3:(3.01,.38),4:(-.077,.2),5:(0,.019),6:(1380,302),7:(785,7),8:(452,7)})
 pref(r,v,{9:(11.38,2.5),10:(-11.38,2.5),11:(14.47,2.54),12:(4.2,2.76),13:(-3.4,2.76),14:(1.18,.219),15:(7.024,.219),16:(13.589,.239),17:(19.37,.445),18:(1.309,.235),19:(1.446,.292),20:(.29,.435),21:(25.847,.46)})
 # one set of fixed anchors per floor. Blinds cover the 2nd-floor windows
 edge(r,a,[-13.287,7,win],[-13.287,13,win],[[1406,707],[1415,601]],9)
 edge(r,a,[-6.994,7,win],[-6.994,13,win],[[1064,693],[1068,586]],9)
 edge(r,a,[-13.287,7.8,win],[-6.994,7.8,win],[[1064,697],[1404,714]],9)
 edge(r,a,[-6.156,13.8,win],[-6.156,19.65,win],[[1039,167],[1036,358]],7)
 edge(r,a,[.225,13.8,win],[.225,19.65,win],[[722,174],[718,363]],7)
 edge(r,a,[13.224,13.8,win],[13.224,19.65,win],[[175,188],[193,331]],13)
 edge(r,a,[13.224,19.19,win],[-6.156,19.19,win],[[179,185],[724,168],[1040,159]],15)
 # other window on the 2nd floor at +6.882..+13.224
 edge(r,a,[13.224,7,win],[13.224,13,win],[[201,628],[196,531]],14)
 assess(r,a,[[L,T,Z],[R,T,Z],[L,T-slab,Z],[R,T-slab,Z],[R,B,Z]],
    [[28,419],[1403,462],[29,522],[1398,596],[1426,75]],[[7,6],[6,6],[9,4],[7,4],[17,8]])
 for y,pts,err in [(T+rails,[[132,332],[587,334],[1386,342]],3.2),(H+rails,[[60,693],[410,727],[1365,824]],6),(H,[[65,777],[390,822],[887,888]],9),(B,[[97,130],[643,102],[1340,79]],6)]:
    edge(r,a,[L,y,Z],[R,y,Z],pts,err)
 for center,pairs in [(C,[[[291,122],[299,425],[322,796]],[[359,97],[372,526],[391,759]]]),(D,[[[895,104],[889,548],[880,827]],[[989,88],[974,583],[968,789]]])]:
    for j,pix in enumerate(pairs):
       x=center+W*(.5-j)
       edge(r,a,[x,0,Z-ceil],[x,24,Z-ceil],pix,5)
 # panel towers are aligned approximately to the exterior column spacing
 r.extend([(C-D-7.632)/.85,(a[1]-T-1.648)/.22])
 return r
q=fit(fitA,[0,15.23,-8.43,3.012,-.045,0,1460,785,452,11.48,-11.48,14.532,4.11,-3.52,1.233,7.1,13.73,19.429,1.311,1.484,.312,25.86])
print('deviations',[(i,round(float(x),1)) for i,x in enumerate(fitA(q)) if abs(x)>2.42])
for a,b in [(135,657),(248,710),(617,690),(768,728),(1064,754),(1240,770),(808,752),(1052,821)]:
 print('desk',a,b,unproj([a,b],q[:9],1,q[15]+.774).round(3))

# North side from the opposite balcony, scale transferred using both
# visible levels and the trim below. The west edge fixes translation.
L,R,Z,C,D,W,H,T,B,rails,slab,depth,win=q[9:]
# The side assignment uses a right-handed model. The video alone does
# not confirm the opposite wall's cardinal direction.
def side(v):
 a=v[:9]
 U,S0,S1,S2=v[9:13]
 r=[]
 pref(r,a,{0:(11.7,3),1:(H+1.54,.25),2:(12.6,5),3:(-1.59,.427),4:(.0,.2),5:(0,.027),6:(1280,312),7:(785,6),8:(452,7)})
 pref(r,v,{9:(3.1,2.96),10:(18.19,1.28),11:(10.62,1.75),12:(3.39,1.48)})
 assess(r,a,[[R,H,Z],[R,H,U],[R,T,Z],[R,T,U],[R,T-slab,Z],[R,T-slab,U],[R,H-slab,Z],[R,H-slab,U]],
     [[112,654],[879,655],[138,304],[879,356],[133,393],[877,434],[115,757],[879,740]],[[6,5],[6,5],[4,4],[4,4],[5,4],[5,4],[5,6],[5,6]])
 edge(r,a,[R,H+rails,Z],[R,H+rails,U],[[138,568],[820,584]],4)
 edge(r,a,[R,T+rails,Z],[R,T+rails,U],[[169,225],[803,284]],6)
 edge(r,a,[R,B,Z],[R,B,U],[[158,56],[879,148]],8)
 edge(r,a,[R,H,Z],[L,H,Z],[[22,678],[40,673]],5)
 edge(r,a,[R,H,U],[L,H,U],[[992,672],[951,665]],5)
 edge(r,a,[R,T,U],[L,T,U],[[985,306],[918,335]],5)
 for z,px in [(S0,[[148,515],[170,168]]),(S1,[[461,482],[481,207]]),(S2,[[846,492],[856,246]])]:
    edge(r,a,[R,0,z],[R,18,z],px,7)
 return r
w=fit(side,[12.5,8.75,12.7,-1.64,-.14,0,1240,785,452,3,18.2,10.57,3.9])
print('normalized residuals',[(i,round(float(x),2)) for i,x in enumerate(side(w)) if abs(x)>2.5])
for u in [[87,777],[388,779],[583,767],[745,756],[789,756],[938,793],[523,522],[709,522]]:
 print('N',u,unproj(u,w[:9],0,R-.42).round(2))

# South-west stair. The south balcony, window reveal and corner column
# can be seen simultaneously from ground level.
def steps(v):
 a=v[:9];x0,z0,zw,st,hs,sd,x2=v[9:]
 r=[]
 pref(r,a,{0:(-5,7),1:(3.08,.229),2:(6,5),3:(2.13,.44),4:(0,.095),5:(0,.014),6:(1100,390),7:(675,7),8:(388,7)})
 pref(r,v,{9:(L,.92),10:(20,1.21),11:(23.33,2.35),12:(14.19,2.51),13:(4.429,.24),14:(7.66,3),15:(L+3.71,3)})
 assess(r,a,[[L,H,Z],[L,H-slab,Z],[x0,1.6,st],[x0,H-slab,st],[x2,hs,zw-.55],[x2,H-slab,zw-.55],[x2,hs,z0],[C,H,Z-.58]],
        [[695,34],[700,149],[279,467],[293,147],[569,276],[589,164],[536,279],[981,-2]],[[7,7],[4,3],[11,11],[12,8],[12,9],[21,20],[16,11],[55,53]])
 edge(r,a,[C,0,Z-.58],[C,10,Z-.58],[[980,15],[975,226]],12)
 edge(r,a,[L,H,Z],[L,H,2],[[496,12],[614,23]],5)
 edge(r,a,[L,H-slab,Z],[L,H-slab,2],[[200,144],[324,151],[648,153]],9)
 edge(r,a,[L,H-slab,Z],[0,H-slab,Z],[[1027,80],[1112,61]],8)
 edge(r,a,[L,H-slab-.235,25.38],[0,H-slab-.235,25.38],[[681,182],[922,152]],22)
 edge(r,a,[x2,hs,zw-.55],[x2,6.94,zw-.55-sd],[[454,203],[503,230]],8)
 return r
s=fit(steps,[-4.9,3.21,10.36,2.221,.019,0,1211,675,388,L,20.4,21.83,13.63,4.4,5.33,14.68])
for pt in [[558,291],[306,403],[585,242],[157,307],[250,339],[214,146],[425,185]]:
 print('STAIRS',pt,unproj(pt,s[:9],0,s[15]).round(3),unproj(pt,s[:9],0,L).round(3))

