"""Joint registration of BUU's December 2026 entrance exam guide (page 6)
and two photos of 11 April 2025 looking east at the front (both 24 mm).
References https://news.buu.edu.cn/art/2025/4/14/art_38207_802959.html
https://news.buu.edu.cn/picture/0/2504141651094243220.jpg
https://news.buu.edu.cn/picture/0/2504141651101505301.jpg
Scale is conditional on camera priors, the OSM footprint, plan proportions
and a range for pedestrian height. Fit values printed in metres. The 2nd
array begins with the camera (9 params), then half-width, three landings,
outer limit, two heights and the wall/door controls. Last two values in
third array are the west facade crown and top of glass.
Photograph 1639 x 2185, looking south. Inferred values assume a scale from
the footprint and a lens prior. Visibility of the lower landing is limited.
All lengths are illustrative, and do not determine structural levels.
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

# Local x points south from the photographed north parapet. Local z points west.
# Plan outer limit z=19.52 m, top and landings by BUU plan. Controls on a single
# plane constrain ratios, not absolute building elevation.
def northern(v):
 x,y,z,a,b,c,f,cx,cy,top,mid,lo,h,hm,L,M,pz,pw,px,lk,lk2,lw,lh,off=v
 def P(dx,dy,dz):return [dx,dy,dz]
 pts=[]
 def put(q,u,i=6):pts.append((q,u,i))
 def E(height,xy0,xy1):
  # projected mitre with sloped section
  k=(h-hm)/(mid-top);delta=(height-L)*(np.sqrt(1+k*k)-1)/k
  put(P(0,h+height,top+delta),xy0,7)
  put(P(0,hm+height,mid+delta),xy1,7)
 E(L,(402,732),(1258,1074))
 E((L-M)/2,(373,870),(1234,1240))
 E(-M,(338,1003),(1202,1411))
 put(P(0,hm+L,lo),(1597,1053),10)
 for sx,xy0,xy1 in [(-1,(267,1780),(336,1005)),(1,(354,1783),(408,1024))]:
  put(P(px,0,pz+sx*pw*.5),xy0)
  put(P(px,h-M-.027,pz+sx*pw*.5),xy1,14)
 put(P(px+pw,0,pz+pw*.5),(397,1771))
 # 2 locker banks. Left bank's far corner is visible.
 for q,x1,x2 in [(lk,[(555,1766),(564,1457)],[(687,1772),(692,1451)]),
                 (lk2,[(985,1784),(985,1456)],[(1140,1789),(1129,1449)])]:
  for s,qpts in [(-1,x1),(1,x2)]:
   for d,u in enumerate(qpts):put(P(off,d*lh,q+s*lw*.5),u,7)
 put(P(off+15,0,lk+lw*.5),(935,1647),21)
 # End of image constraints.
 pts2=np.array([q for q,_,_ in pts])
 dd=(proj(pts2,v)-np.array([p for _,p,_ in pts]))/np.array([sigma for _,_,sigma in pts])[:,None]
 return np.r_[dd.ravel(),(v-start1)/sigma1]
start1=np.array([-10,1.68,6.93,1.57,.164,0,2011,819,1093,5.32,10.53,12.585,5.471,2.737,1.05,.47,4.48,.49,.22,6.9,9.5,.721,1.8,.6])
sigma1=np.array([6,.168,3,.39,.22,.01,556,20,18,1.55,1.61,1.51,.487,.338,.169,.112,.67,.136,.247,1.33,1.33,.155,.151,.47])


# 2025-04-11, 24 mm, 6000x4000. origin west wall t=-0.0 X south, Z west
# crop (.331*(u-2480), .331*(v-7))
def slanted(v,prnt=False):
 x,y,z,a,b,c,f,cx,cy,hw,hi,mid,lo,outer,h,hm,H,w,zd,cl,ax,ay,az,bx,by,bz=v
 pts=[]
 def P(x,y,z):return [x,y,z]
 def put(q,u,i=4):pts.append((q,u,i))
 for d,y0,px,py,ux,uy in [
     (.53,h,419,157,None,None),(hi,h,331,184,1197,213),
     (mid,hm,252,283,1146,349),(lo,hm,216,298,1114,377),
     (outer,0,132,404,1056,568)]:
    put(P(-hw,y0,d),(px,py),3)
    if ux!=None:put(P(hw,y0,d),(ux,uy),6)
 # end of rail top above the tread
 put(P(-hw,h+H,hi),(326,149))
 put(P(-hw,hm+H,mid),(246,253))
 put(P(-hw,hm+H,lo),(216,260))
 put(P(-hw,H,outer),(122,373))
 put(P(hw,H,outer),(1071,511))
 # height and centre of door frame in wall glass modules
 for x1,top,bottom in [(-1,(693,97),(689,163)),(1,(820,95),(814,166)),(3,(965,93),(961,169)),(5,(1119,89),(1115,171))]:
    put(P(cl+x1*w,h,.456),bottom)
    put(P(cl+x1*w,h+zd,.456),top)
 # student pair at top flight, feet and head to approximate scale
 for x1,z1,h1,top,bottom in [(ax,az,ay,(543,209),(544,260)),(bx,bz,by,(567,212),(567,263))]:
    y1=h-(h-hm)*(z1-hi)/(mid-hi)
    put(P(x1,y1,z1),bottom)
    put(P(x1,y1+h1,z1),top)

 pt=np.array([q for q,_,_ in pts])
 dd=(proj(pt,v)-np.array([u for _,u,_ in pts]))/np.array([i for _,_,i in pts])[:,None]
 if prnt:
  print('residual',dd.round(2).T)
 reg=(v-start2)/sigma2
 return np.r_[dd.ravel(),reg]
start2=np.array([14,12.2,49,-.73,-.46,.081,1324,172,659,12,5.05,10.45,12.29,19.52,5.318,2.683,1.25,1.77,2.2,0,-5.4,1.64,8,-4.6,1.65,8])
sigma2=np.array([15,3.6,8,.5,.37,.045,31,14,14,1.53,.767,.839,.963,.986,.383,.271,.149,.262,.227,.252,5,.097,2.43,5,.097,2.43])

# Near-normal view from the west, BUU news 2025-04-14, 6000x4000.
# Pixel coordinates in crop (.28*(u-920),.28*(v-735)).
start3=np.array([-2,5.06,61,.03,.03,0,1120,582,354,19.5,13.2])
sigma3=np.array([5,4,6,.3,.3,.02,31,10,10,2.01,2.02])
def frontal(v,w,prnt=False):
 x,y,z,a,b,c,f,cx,cy,top,edge=w
 hw,hi,mid,lo,outer,h,hm,H,u,zd,cl=v[9:20]
 pts=[]
 def put(u0,ht,dep,q,st=4):
    pts.append(([u0,ht,dep],q,st))
 put(-hw,h+H,hi,(308,371))
 put(hw,h+H,hi,(848,371))
 put(-hw,h,hi,(312,394))
 put(hw,h,hi,(842,395),6)
 for i,r in [(-10,195),(-6,346),(-1,540),(1,616),(3,694),(5,775),(10,968),(17,1238)]:
    put(cl+i*u,h,.44,(r,398),3.34)
    put(cl+i*u,edge,.45,(r+.6,208),5.8)
 for i,r in [(-6,348),(-2,501),(2,660),(6,808),(10,964),(14,1111)]:
    put(cl+i*u,top,.715,(r,83),6)
 for i,r in [(-1,540),(1,616),(3,694),(5,775)]:
    put(cl+i*u,h+zd,.558,(r,356),3.8)
 dd=(proj(np.array([q for q,_,_ in pts]),w)-np.array([p for _,p,_ in pts]))/np.array([k for _,_,k in pts])[:,None]
 if prnt:print('front',dd.T.round(2))
 return np.r_[dd.ravel(),(w-start3)/sigma3]
def use(a):
 p,q,r=np.array(a[:24]),a[24:50],a[50:]
 p[9:12]=q[10:13]
 p[12:15]=q[14:17]
 return p,q,r
def joint(a):
 p,q,r=use(a)
 return np.r_[northern(p),slanted(q),frontal(q,r),a[9:15]-start1[9:15]]
output=least_squares(joint,np.r_[start1,start2,start3],loss='soft_l1')
pa,pb,pc=use(output.x)
for i in [pa,pb,pc]:print(i.round(3))
print('error',np.linalg.norm(output.fun))
for uv in [(222,1943),(298,1816),(1017,1806),(988,1883),(1440,1820),(939,1827),(1439,1777)]:
 print(uv,unproj(uv,pa,1,0).round(3))


