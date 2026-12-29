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

# Wikimedia Commons · N509FZ · 27 Nov 2024. Measurements at 1728x1152.
# The recorded iPhone GPS and heading are soft constraints. Principal
# axis also referenced to the two long elevations and the site plan.
def residual(t):
 v=t[:9]
 xf,zf,width,h,rise,apex,hip,lip,hgt,xgt,zgt,span,barh,name=t[9:23]
 r=[]
 pref(r,v,{0:(-57.792,3.4),1:(1.589,.18),2:(-34.088,3.9),3:(1.68988,.129),5:(0,.014),6:(1248,67),7:(864,10),8:(576,10)})
 pref(r,t,{9:(24.864,1.133),10:(-27.05,1.33),11:(30.22,1.34),12:(3.69,.25),13:(3.54,.22),14:(23.31,1.61),15:(1.26,.55),16:(1.286,.722),17:(22.794,1.11),18:(-45.34,1.05),19:(-31.97,1.58),20:(8.997,.76),21:(1.603,.086),22:(2.635,.165)})
 def q(x,y,z):return [xf-x,y,zf+z]
 W=width/2
 r.append((zf+W+11.68)/.55)
 # Office facade west elevation and the band of glazing on five floors.
 assess(r,v,[q(0,apex-hip,-W),q(0,apex,0),q(0,apex-hip,W)],[[740,324],[985,295],[1234,314]],3.4)
 for j,(u1,u2,v0,v1) in enumerate([(744,1106,601,599),(757,1090,535,533),(759,1079,479,477),(757,1110,422,418),(759,1112,365,361)]):
    y=h+1.781+rise*j
    edge(r,v,q(0,y,-W),q(0,y,W),[[u1,v0],[u2,v1]],2.61)
 for j,(x,z,xy) in enumerate([(lip,-W,[[715,622],[737,623]]),(lip,W,[[1266,621]]),(lip,-3.334,[[935,624]]),(lip,3.334,[[1042,623]])]):
    assess(r,v,[q(x,h,z)],[xy[0]],7.15 if j<2 else 4.19)
 edge(r,v,q(0,h,-W),q(0,h,W),[[736,627],[915,626],[1236,621]],3.8)
 edge(r,v,[28,hgt,-11.82],[-20,hgt,-11.82],[[1237,329],[1526,1]],9.25)
 edge(r,v,[28,20.616,-11.66],[-20,20.616,-11.66],[[1269,353],[1363,287],[1487,177]],15.5)
 # Top and ground line of opening. Screen coordinates of bollard, gate
 # motors and name plate are further back-projected, independent of site art.
 edge(r,v,[xgt,0,zgt-4.5],[xgt,0,zgt+4.5],[[256,817],[593,827],[967,827],[1261,825]],5.93)
 edge(r,v,[xgt,barh,zgt-4.5],[xgt,barh,zgt+4.5],[[578,645],[962,647],[1251,652]],4.64)
 assess(r,v,[[xgt,0,zgt-span*.5],[xgt,0,zgt+span*.5],[xgt,name,zgt+span*.5+.29]],[[251,815],[1282,825],[1318,542]],8.2)
 return r
v0=[-57.792,1.59,-34.08,1.624,.062,0,1248,864,576,24.854,-27,30.228,3.69,3.54,23.31,1.26,1.2,22.794,-45.34,-31.97,8.997,1.603,2.635]
t=fit(residual,v0,1)
v=t[:9]
for axis,pos,xy in [(0,t[9],[(741,324),(836,316),(860,357),(1112,358),(1234,314),(757,367),(787,367),(800,366),(832,365),(742,627),(935,624),(1043,624),(1268,623),(853,596),(1113,580),(759,575),(989,601)]),(0,t[18],[(0,551),(253,550),(264,695),(367,700),(454,696),(562,646),(1274,650),(1317,545),(1531,626),(1647,703)]),(2,-11.68,[(1249,337),(1259,347),(1292,337),(1319,320),(1359,293),(1386,271),(1414,243),(1454,213),(1490,176),(1532,142),(1585,98),(1663,36)])]:
 print('axis',axis,np.round([unproj(p,v,axis,pos) for p in xy],2))
print('ground controls',np.round([unproj(p,v) for p in [(475,741),(600,722),(688,710),(1071,704),(1200,712),(1156,885),(1681,887),(1139,916)]],2))

