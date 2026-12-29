"""Photographic check of the eastern library and the 7A window pitch.
Python, numpy and scipy. Original view at
https://news.buu.edu.cn/picture/0/2605111752241607309.jpg
Canon EOS-1D X, 17 mm, 2023-08-29, first published here in May 2026.
The site is tied to OSM ways 1294957987, 1294957986, 1294957985. A model
unit for 7A is constrained by both the wall ratio (lecture-solve.py) and
the wide view. This releases the assumption that the floor-plan diagram
and the OSM outer walls have the very same extent. Height and position
depend on the model, especially lens, terrain and unobserved recesses.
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

# east face of 06 and southwest corner of 07A, BUU news 2026-05-11 image 16
# x is north and z east; origin (x,z)=( -48,143.56) in game raw coordinates.
def err(v):
 x,y,z,a,b,c,f,cx,cy,h,roof,hw,rlift,sp,gl,port,ps,deck,d,L,t,axis,xfirst=v
 def P(dx,dy,dz=0):return [dx+(axis if abs(dx)<17 else 0),dy,dz]
 pts=[]
 def put(q,u,i=3):pts.append((q,u,i))
 # main shoulder and canopy
 put(P(-19.37,h),(198,139))
 put(P(19.37,h),(495,164),4)
 put(P(-sp,h),(337,147))
 put(P(sp,h),(398,152))
 put(P(0,1.47,.2),(366,291),4)
 put(P(-port,ps,d),(323,251))
 put(P(port,ps,d),(424,251))
 put(P(0,ps-1.338,d),(373,262))
 put(P(0,0,d+3.4),(373,308),5)
 put(P(-hw,roof+rlift,1.4),(254,96),4)
 put(P(hw,roof+rlift,1.4),(468,123),4)
 put(P(0,roof,1.4),(367,144),4)
 # stone window bays
 for sign,center in [(-1,295),(1,437)]:
   for j in range(3):
     put(P(sign*gl,deck+L*j),(center+(j-1)*sign*.4,([236,203,169] if sign<0 else [240,211,179])[j]),3)
 # South face: first partial window and its neighbours, left edge of
 # gallery 0 (photo of March 2026) also visible in the wide news image
 unit=t/7.02148184
 i0=xfirst-unit*1.389
 def wall7(x,y):return [45.26+(3.16-x)*.010032,y,x+48]
 put(wall7(i0,t),(558,157),4)
 def A(i,j):
    q=xfirst+(i-1)*unit
    return wall7(q,(.588+.914927*(6-j))*unit)
 for i,(u,v0) in enumerate([(563,173),(575,170),(588,167),(603,163),(619,158),(636,154),(654,149),(675.5,143),(696,137),(720,130),(746,123),(776,115),(811,105),(848,95),(892,82)]):
    put(A(i,0),(u,v0),3.9)
 for i,(u,v0) in enumerate([(561,244),(573,243),(584,243),(599,243),(614,242),(631,242),(651,240),(672,239),(694,239),(717,239),(746,239),(771,237),(805,236),(843,235),(887,235)]):
    put(A(i,4),(u,v0),5.5)

 pts2=np.array([q for q,_,_ in pts])
 dd=(proj(pts2,v)-np.array([p for _,p,_ in pts]))/np.array([sigma for _,_,sigma in pts])[:,None]
 return np.r_[dd.ravel(),(v-start)/sigma]
start=np.array([-10.7,6.66,59.06,.348,-.088,0,425,450,300,20,21,13.48,4.027,4.3,9.28,6.5,6.42,8.99,4.575,4.21,29.22,-.02,-66.4])
sigma=np.array([2.51,.27,1.07,1,.44,.022,15.5,7,10,4,4,2.82,1.066,.762,1.12,.95,.8,1,1.22,.352,2.22,1.24,4.45])
res=least_squares(err,start,loss='soft_l1')
V=res.x
print('params',V.round(3),'norm',np.linalg.norm(res.fun).round(2))
print('rmse',np.std(res.fun))
for uv in [(198,139),(235,156),(249,180),(286,158),(305,180),(285,192),(304,246),(473,189),(320,250),(368,291),(371,307),(557,158),(566,270),(573,275)]:
 print(uv,unproj(uv,V,2,0).round(2))
for uv in [(225,437),(412,339),(810,402),(368,310),(20,475),(601,357),(437,312),(287,312),(710,391)]:
 print(uv,unproj(uv,V,1,0).round(2))


print('07A upper wall height',V[20], 'window-group pitch',V[20]/7.02148184, 'first full bay',V[-1])

# Independent east-facing stone check against two photographs. 2017 photograph
# is a 48 mm-equivalent image published by BUU admissions. The 2023 view is the
# one solved above. Orthoview controls are approximate. A partial silhouette /
# time mismatch reduces confidence in absolute location.
V1=V[:9]
start=np.array([30,1.74,35,.05,.134,0,666,250,166,5.82,31.69,5.42,-1.14,4.16,25.7,3.49])
sigma=np.array([7,.395,4,.106,.04,.009,24,6,5,.622,3,1.12,2.31,.63,2,1.17])
def err(v):
 x,y,z,a,b,c,f,cx,cy,rise,u,h,w,pitch,sub,interval=v
 pts=[];locs=[]
 def put(q,e,d=3):pts.append((q,e,d))
 # The upper corner of the north wall of 06 and the opposite wall of 7A
 for sign,loc in [(1,45.936),(-1,19.28)]:
    def P(yy):return [loc,yy,-17.84]
    uv=proj(np.array([P(1.),P(20.)]),v)
    k=np.diff(uv[:,0])[0]/np.diff(uv[:,1])[0]
    for py,px in ([(45,386),(148,392)] if sign==1 else [(44,64),(132,61)]):
      zt=uv[0,0]+(py-uv[0,1])*k
      locs.append((zt-px)/3.3)
 # East face of 7B
 for j,uv in enumerate([(153,178),(154,119),(155,64)]):
    put([sub,rise+(j+.57)*pitch,-17.747],uv)
    put([sub+interval,rise+(j+.57)*pitch,-17.65],[(195,178),(196,119),(197,64)][j],3.7)
 put([sub+interval*1.06,rise,-17.58],(199,212),5)
 put([u,h,w],(176,182))
 put([u,.001,w],(176,314),4)
 put([u-1.035,1.1,w],(149,286),7.8)
 tip=(proj(np.array([[u,h,w]]),V1)-[570.52,269.52])/[2.62,5.41]
 # Nearly parallel north gallery bands converge close to the centre line.
 vp=proj(np.array([[0.,0.,-1e5]]),v)[0]
 for x0,y0,x1,y1,t in [(1,-9,64,48,7),(1,26,63,78,3.52),(1,49,62,100,3.26),(1,81,59,128,5.7)]:
    pred=y0+(x1-x0)*(vp[1]-y0)/(vp[0]-x0)
    locs.append((pred-y1)/t)
 dd=(proj(np.array([q for q,_,_ in pts]),v)-np.array([q for _,q,_ in pts]))/np.array([d for _,_,d in pts])[:,None]
 return np.r_[dd.ravel(),locs,tip.ravel(),(v-start)/sigma]

r=least_squares(err,start,loss='soft_l1')
V=r.x
print('pose',V.round(3),'norm',np.linalg.norm(r.fun))
print('res',r.fun[:-len(start)].round(2))
print('site',V[12]-48,143.56-V[10])
for uv in [(147,311),(211,311),(156,210),(175,182),(198,201),(169,213),(170,275),(156,274),(148,250),(32,322),(123,308),(140,308)]:
 print(uv,unproj(uv,V,2,V[12]).round(3))

