"""South face of BUU Teachers College, calibrated from the 1919 x 1279
official photo published 9 Sep 2024. Frame at
https://news.buu.edu.cn/picture/0/2409090813040234133.jpg
x=0 on the west return, +z towards Huangsi Street. No image input needed.
The estimated sill is NOT a field survey. The tops of the 3 portions of
the parapet differ. Report the uppermost one, not the letters.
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

W=87.259
# window centres on floors 9 and 8, including a wider lattice in column 9
A=np.array([141,201,262,323,383,443,508,569,639,709,775,840,909,976,1045,1114,1183,1251,1320,1391,1457,1528,1598,1668,1738,1806])
B=np.array([118,178,242,301,365,431,496,563,630,699,768,836,905,976,1046,1116,1187,1260,1329,1403,1472,1548,1619,1691,1766,1836])
def solve(x):
 v=x[:9]
 h,step,first,dx,over,fy,drop=x[9:]
 r=[]
 pref(r,v,{1:(1.72,.235),6:(1350,317),7:(959.5,9),8:(639.5,9),5:(0,.019)})
 pref(r,x,{9:(38.44,3),10:(3.57,.533),11:(1.78,.61),12:(3.304,.285),13:(.661,.396),14:(5.38,.696),15:(2.72,.5)})
 def wall(a,b):return (a,b,0)
 def row(j):return h-fy-(9-j)*step
 def col(i):return first+i*dx+(0 if i<8 else over if i>8 else over*.5)
 edge(r,v,wall(0,0),wall(0,h),[[145,217],[112,302],[58,420],[12,539]],2.86)
 edge(r,v,wall(W,0),wall(W,h-drop),[[1850,261],[1867,300],[1891,361],[1918,421]],2.9)
 edge(r,v,wall(0,h),wall(W,h),[[498,209],[876,205],[1138,203],[1600,201]],2.69)
 edge(r,v,wall(0,h-drop),wall(W,h-drop),[[1627,262],[1850,262]],3.31)
 edge(r,v,wall(0,0),wall(W,0),[[745,1003],[948,1007],[1010,1009]],10.83)
 for i,arr in enumerate([A,B]):
    pix=np.column_stack((arr,np.full(26,316+i*59.6)))
    assess(r,v,[wall(col(j),row(9-i)) for j in range(26)],pix,[4.186,3.29])
 for j,(xx,yy) in enumerate([(643,316),(627,381),(614,448),(607,509),(587,587),(574,659),(558,752),(546,836)]):
    assess(r,v,[wall(col(8),row(9-j))],[[xx,yy]],[6.69,5.42])
 for j,y in enumerate([316,375,441,509,587,664,751,842]):
    edge(r,v,wall(0,row(9-j)),wall(W,row(9-j)),[[853,y],[1422,y+1]],5.45)
 return r
x=fit(solve,[46,1.58,59,-.026,.258,0,1350,959.5,639.5,38.44,3.68,1.541,3.305,.547,5.4,2.78])
v=x[:9]
print('first, step, shaft extra, and last bay: ',x[11:14],x[11]+25*x[12]+x[13])
def report(pix,z=0):
 for px in pix:
    u=unproj(px,v,2,z)
    print(px,' z',z,' ',np.round(u[:2],3))
report([[144,219],[498,208],[1600,204],[1850,264],[1616,261],[697,202],[1390,202],[1008,180],[602,504],[611,534],[1098,540],[1137,753],[558,755],[170,846],[1032,859],[1258,862]])
report([[626,540],[1101,543],[585,808],[1111,806],[676,850],[1019,850],[831,998],[854,611],[730,707],[851,542]],2)
report([[846,511],[841,568],[835,635],[834,679],[826,734],[827,802]],4)
report([[1019,851],[1031,858],[1258,858],[612,899],[638,763],[532,855],[595,1017]],7.8)

