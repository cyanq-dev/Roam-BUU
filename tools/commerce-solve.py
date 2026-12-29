"""Visual registration in metres of the north court of Beijing Union University,
Business College campus. Requires NumPy and SciPy. See docs/空间数据.md.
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
 par=least_squares(f,x,x_scale='jac',loss='linear',max_nfev=34,ftol=2.e-6)
 print(np.round(par.x,3).tolist(),round(np.linalg.norm(f(par.x))/np.sqrt(len(f(par.x))),2))
 return par.x

# Beijing Union University Business College, public gallery, 2018
# /col/col30815/index.html   art_30815_{509696,509700,509690,509691}
# J, I, K, L = ground, low angle, running lane and basketball court.
# Local +x points west from NE corner of OSM 764438346, +z north.
W,D=49.3572,17.43347
J0=[6,1.47,37,.425,.361,0,388,355,209]
I0=[21,.65,23,.10,.51,0,324,397,220.5]
K0=[-48,1.65,-81,2.37,.115,0,475,399.5,221]
L0=[-36,1.15,-57,2.345,.189,0,351,396.5,218.5]
# roof parapet, eave step, rise, first glazed ribbon centre, window height;
# tower width/projection, northeast annex span/height/depth/recess; dorm height,
# south face recess, first bay, width and last bay
M0=[33.8,2.99,3.45,5.98,1.73,6.1,1.25,11,11.25,10.8,4.6,22.74,1.22,6.71,8.1,47.9]
def fA(a,mode=0):
 J,I,K,L=a[:36].reshape((4,9));m=a[36:]
 h,b,u,y,r,t,d,w,e,f,g,h2,df,x0,cell,x1=m
 H=h+b;Y=h-7*u
 rlist=[]
 for v,q in zip((J,I,K,L),(J0,I0,K0,L0)):
    pref(rlist,v,{1:(q[1],.16),5:(0,.047),6:(q[6],135),7:(q[7],14),8:(q[8],13)})
 pref(rlist,m,{0:(32,4.1),1:(2.8,.77),2:(3.5,.39),3:(6,.61),4:(1.71,.36),5:(5.7,1),6:(.73,.56),7:(10.4,2),8:(11,1),9:(11.7,2),10:(4,2.1),11:(22.9,2.37),12:(.6,1.15),13:(t+.16,.56),14:(8.35,.54),15:(W-1.24,.52)})
 rlist.append((x1-x0-5*cell)/.65)
 if mode==1:return rlist
 # The two front views share the roof step and the same five glazed bays.
 for v,top in [(J,[[208,49],[268,60],[575,152],[61,263]]),(I,[[166,39],[214,38],[571,77],[-38,272]])]:
    pts=[[0,H,d],[t,H,d],[W,h,0],[-w,e,-g]]
    n=(4 if v is J else 3)
    assess(rlist,v,pts[:n],top[:n],1.99)
    if v is J:
      edge(rlist,v,[0,0,d],[0,H,d],[[178,344],[198,153]],1.13)
      edge(rlist,v,[t,0,d],[t,H,d],[[255,338],[265,158]],1.09)
      edge(rlist,v,[W,0,0],[W,h,0],[[608,342],[596,262]],1.51)
      edge(rlist,v,[-w,e,-g],[-w,0,-g],[[50,320]],1.51)
      edge(rlist,v,[0,0,0],[W,0,0],[[203,389],[305,385],[405,381]],2.17)
      edge(rlist,v,[t,h,0],[W,h,0],[[279,88],[441,121]],1.48)
      edge(rlist,v,[0,e,-g],[-w,e,-g],[[182,269]],1.2)
      edge(rlist,v,[x0,y,0],[x0,y+7*u,0],[[263,318],[274,122]],1.59)
      edge(rlist,v,[x1,y,0],[x1,y+7*u,0],[[580,317],[560,167]],1.69)
      for j,(west,mid) in enumerate(zip([320,287,256,226,199,172,146,121],[319,289,260,233,205,180,155,132])):
         edge(rlist,v,[x0,y+j*u,0],[x1,y+j*u,0],[[286,west],[377,mid]],1.78)
      edge(rlist,v,[x0,y+6*u,0],[x1,y+6*u,0],[[542,184]],1.71)
      for j,p,q in [(1,339,337),(2,405,410),(3,464,479),(4,516,534)]:
         x=x0+cell*j
         edge(rlist,v,[x,0,0],[x,h,0],[[p,152],[q,319]],2.23)
    else:
      edge(rlist,v,[0,0,d],[0,H,d],[[19,370],[93,205]],1.15)
      edge(rlist,v,[t,0,d],[t,H,d],[[137,268],[172,162]],1.49)
      edge(rlist,v,[W,0,0],[W,h,0],[[627,265],[596,161]],1.8)
      edge(rlist,v,[t,h,0],[W,h,0],[[231,72],[512,71]],1.31)
      for j,cy in enumerate([335,286,245,209,177,147,119,94]):
         edge(rlist,v,[x0,y+j*u,0],[x1,y+j*u,0],[[258,cy],[367,cy-1]],1.39)
      for j,p,q in [(1,272,229),(2,344,325),(3,413,420),(4,480,521)]:
         x=x0+cell*j
         edge(rlist,v,[x,0,0],[x,h,0],[[p,93],[q,287]],2.07)
      for j,(lo,hi) in enumerate([(317,353),(275,298),(236,254),(200,217),(167,184),(139,154),(112,125),(89,99)]):
         for k,uv in [(1,lo),(-1,hi)]:edge(rlist,v,[x0,y+j*u+k*r/2,0],[x1,y+j*u+k*r/2,0],[[340,uv]],1.82)
 # East and south returns. Roof step at both ends of the tower.
 for v,pts,base in [(K,[[426,69],[467,95],[290,119],[424,194],[473,191],[502,198]],[[471,256],[505,256]]),(L,[[439,81],[498,114],[300,160],[442,233],[505,222],[548,232]],[[510,321],[555,318]])]:
    assess(rlist,v,[[0,H,-D],[0,H,d],[W,h,-D-df],[0,e,-g-f],[-w,e,-g-f],[-w,e,-g]],pts,2.19)
    assess(rlist,v,[[-w,0,-g-f],[-w,0,-g]],base,3.2)
    if v is K:
       edge(rlist,v,[0,0,-D],[0,H,-D],[[424,191],[425,122]],1.01)
       edge(rlist,v,[0,0,d],[0,H,d],[[466,190]],1.07)
       edge(rlist,v,[0,H,-D],[t,H,-D],[[390,80]],1.44)
       edge(rlist,v,[t,h,-D-df],[W,h,-D-df],[[333,108],[404,92]],1.4)
       for j,cy in [(2,187),(3,171),(4,155),(5,139),(6,124),(7,111)]:
          edge(rlist,v,[t,y+j*u,-D-df],[W,y+j*u,-D-df],[[392,cy]],1.92)
       # South-west and south-east corners of the residential block
       assess(rlist,v,[[2.89,h2,31.62],[-44.29,h2,30.95],[-44.29,0,30.95]],[[498,167],[692,147],[710,264]],3.6)
    else:
       edge(rlist,v,[0,0,-D],[0,H,-D],[[440,270],[439,136]],1.31)
       edge(rlist,v,[0,0,d],[0,H,d],[[501,222]],1.04)
       edge(rlist,v,[0,H,-D],[t,H,-D],[[411,96]],1.3)
       edge(rlist,v,[t,h,-D-df],[W,h,-D-df],[[411,106],[352,134]],1.4)
       assess(rlist,v,[[2.89,h2,31.62]],[[546,207]],4.4)
       for j,cy in [(3,217),(4,194),(5,174),(6,152),(7,132)]:
          edge(rlist,v,[t,y+j*u,-D-df],[W,y+j*u,-D-df],[[400,cy]],1.77)
 return rlist

# B. Matching 2024-03 flag raising and 2021-11-07 snow pictures.
# D 2207171448587818329.png, C 2111080945367317549.jpg, F flag photo 6
D0=[18.5,1.1,20.2,1.46,.15,0,708,623,347]
C0=[14,1.38,21,1.423,.172,0,520,390,260]
F0=[10,1.55,32,.90,.01,0,1270,640,426.5]
G0=[21.3,17,.725,10,.225,.231,.183,42,9,19,9,4.15,17.8,23.53,14]
def signpts(m):
    x,z,az,w,g,s,dx=m[:7]
    u=np.array([cos(az),0,sin(az)])*w
    n=np.array([-sin(az),0,cos(az)])*w
    start=np.array([x,0,z])
    def p(t=0,h=0,b=0):return start+t*u+np.array([0,h*w,0])+n*b
    # points on the plinth, globe, blue B, text and cheek
    return np.array([p(0,0,.065),p(1,0,.065),p(dx,s,g-.23),p(-.054,.338),p(.455,.174,.031),p(.989,.174,.031),p(.023,.34),p(1,0,-.065),p(0,0,-.065)])
def fB(a):
 r=fA(a[:52])
 pref(r,a[18:36],{0:(-47,2.3),2:(-79,3.6),9:(-39,4.5),11:(-60,6)})
 pref(r,a[36:52],{4:(1.89,.19),6:(.61,.44),7:(10.76,1.28),9:(12.4,1.35),11:(23.5,1.72),12:(.98,.73)})
 J,I=a[:18].reshape((2,9))
 y,rh,u=a[39],a[40],a[38]
 Dv,Cv,F=a[52:79].reshape((3,9));m=a[79:]
 for v,q in zip((Dv,Cv,F),(D0,C0,F0)):
    pref(r,v,{1:(q[1],.241),5:(0,.024),6:(q[6],[155,7,600][0 if v is Dv else 1 if v is Cv else 2]),7:(q[7],9),8:(q[8],9)})
 x,z,az,w,o,s,dx,mx,mz,mw,h,h1,xp,zp,hp=m
 pref(r,m,{3:(10,1.5),4:(.227,.023),5:(.211,.02),6:(.193,.018),7:(34.15,.36),8:(21.88,.36),9:(21.1,.39),10:(8.4,1.),11:(3.77,.49),14:(14.,2.)})
 for v,P,a1,a2 in [(J,[[426,387.4],[607,379.6],[456.5,356],[420,344.6],[495,361],[604.5,357]],17.37,2.78),
                   (I,[None,None,[123,333],None,[182,363],[727,246]],65.4,8.9),
                   (Dv,[[57,627],[713,454],[309,390],[3,272],[509,425],[688,414]],96.7,7.3),
                   (Cv,[[154,442],[390,423],[229,379],[151,342],[278,393],[385,391]],27.45,4.78),
                   (F,[[503,552],[1224,542],[642,398],[458,317],[820,440],[1203,439]],84.1,6.21)]:
    pts=signpts(m)
    for p,pt in zip(pts,P):
        if pt:assess(r,v,[p],[pt],a2)
    dd=np.linalg.norm(pts[2]-v[:3])
    radius=w*.1126*v[6]/np.sqrt(dd**2-(w*.1126)**2)
    r.append((radius-a1)/(a2*.58))
 # East elevation of mission wall, linked to NW wing.
 for v,Q,divs,sd in [(Dv,[[431,175],[1089,176],[1113,440],[425,440]],[[438,330],[1087,325]],4.6),
                     (Cv,[[251,219],[660,217],[676,420],[243,417]],[[251,333],[662,333]],3.2)]:
    assess(r,v,[[mx,h,mz],[mx,h,mz+mw],[mx,0,mz+mw],[mx,0,mz]],Q,sd)
    edge(r,v,[mx,h1,mz],[mx,h1,mz+mw],divs,sd*.64)
 assess(r,J,[[mx,h,mz],[mx,0,mz]],[[600,251],[621,371]],3.72)
 edge(r,J,[mx,h,mz],[mx,h,mz+mw],[[695,192]],2.57)
 edge(r,J,[mx,h1,mz],[mx,h1,mz+mw],[[613,319],[701,299]],2.36)
 for v,wall,corp in [(F,[[912,13],[917,439]],[[528,203],[530,319]]),(Dv,[],[[103,254],[134,16]])]:
    if wall:edge(r,v,[mx,0,mz],[mx,h,mz],wall,3.77)
    edge(r,v,[W,0,0],[W,33,0],corp,4.21)
 edge(r,F,[mx,h1,mz],[mx,h1,mz+mw],[[916,279],[1221,247]],4.17)
 edge(r,F,[W,0,0],[W,32,0],[[527,3]],3.94)
 for uv,j,k in [([[278,213],[449,226]],0,-1),([[287,138],[438,150]],0,1),([[306,88],[455,100]],1,-1)]:
   edge(r,F,[0,y+j*u+k*.5*rh,0],[W,y+j*u+k*.5*rh,0],uv,7.8)
 # Ground contact at the base of the flagpole, top-of-pole finial and axis
 assess(r,J,[[xp,0,zp],[xp,hp,zp]],[[342,395],[340,58]],2.51)
 assess(r,Cv,[[xp,0,zp]],[[312,455]],2.2)
 edge(r,Cv,[xp,0,zp],[xp,hp,zp],[[314,223]],1.72)
 assess(r,F,[[xp,0,zp]],[[578,606]],4.4)
 edge(r,F,[xp,0,zp],[xp,hp,zp],[[582,14]],2.61)
 # Local image spacings tied to calibrated entrance
 return r
# Saved initialization avoids the local minima of the partially cropped
# gallery images. No raster files or downloads are needed to run this fit.
if __name__=="__main__":
 start=np.array([
    21.124,1.004,39.391,.313,.173,.065,307.811,498.2,310.132,
    26.868,.866,30.891,.009,.503,-.005,373.229,383.405,212.203,
    -47.573,1.689,-84.272,2.434,.12,-.043,387.768,388.222,197.807,
    -42.816,1.242,-66.072,2.347,.203,-.016,403.099,410.752,223.945,
    36.87,3.811,3.74,6.915,2.05,6.205,.591,11.323,13.513,14.367,1.772,
    27.018,.822,6.361,8.034,46.502,
    18.422,1.552,28.462,1.611,.09,.01,539.741,641.161,346.359,
    9.233,1.406,30.243,1.563,.22,.004,526.135,394.346,261.309,
    8.69,1.874,37.875,.88,-.028,.002,1831.32,636.589,425.029,
    22.654,24.397,.77,7.668,.273,.21,.194,34.243,22.656,20.475,
    8.533,3.506,19.282,28.584,12.697])
 a=fit(fB,start)
 print("Globe and base",np.round(signpts(a[79:]),2))
 print("Heights: regular eave, raised tower, wing, dormitory",
       np.round([a[36],a[36]+a[37],a[44],a[47]],2))
 # These are relative visual estimates. In particular J has substantial
 # cropping, unknown vertical shift, and residuals on the far roof edge.
 # Changing the centre prior can change the main eave by several metres.

