"""Vertical registrations at BUU Fatou.
Run with numpy and scipy. Image URLs and interpretation in docs/空间数据.md.
Coordinates in metres in the local WGS84 tangent frame, vertical up. Source
photos and public outlines are not survey control points. Aperture depths,
principal points and several covered edges can move by metres. Do not use
the last displayed decimals as evidence of measurement precision.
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

# BUU admissions 202612161044100186.jpg, outdoors looking north.
# Coordinates in this file use 28 % of the original 4752 px, minus 1090
# px of empty sky at original size. 24 mm lens, camera/sensor unknown.
# Baselines: OSM ways 1267707499, 1267707508, 173183467; roof break
# in CMAB c49. Court positions are allowed to move within the enclosing
# sports polygon so the projected white lines can be compared directly.
v0=[60,16.7,344,-.295,-.04,0,1427,665.28,138.32]
m0=[26.24,2,3.65,1.94,17.1,2.98,8.41,4.32,
    6.77,241,28.24,48.1,.015,30.5,41.12,206.67,31.27,14.65,26.4]
# From the upper bleacher-free end of the sports photo.
def apts(p):return np.array(p)*(.28/.426)+[336.,207.2]
def fA(a):
    v=a[:9]; m=a[9:]
    h,step,u,cap,tech,ctr,block,ext,x,z,w,d,ang,fence,cx,cz,dz,cw,cd=m
    r=[]
    pref(r,v,{0:(60,18),1:(17.2,4),2:(344.9,5.8),5:(0,.016),6:(1428,261),7:(665.28,3),8:(138.32,3)})
    pref(r,m,{0:(26.2,4.),1:(2,1.2),2:(3.65,.43),3:(1.94,.7),4:(16.84,2),5:(3,1.25),6:(8.41,1.17),7:(4.32,.672),8:(7.77,1.1),9:(241,1.4),10:(28.2,1.3),11:(48.6,1.41),12:(.007,.012),13:(29.6,1.12),14:(40.82,1.25),15:(206.74,1.53),16:(31.27,1),17:(14.6,.499),18:(26.4,1.5)})
    def lab(t,y):return [-33.982+94.743*t,y,103.751+1.81*t]
    assess(r,v,[lab(0,h),lab(1,h)],[[584,47],[1191,35]],3.7)
    edge(r,v,lab(0,h),lab(1,h),[[686,45],[852,42],[1027,38]],1.7)
    edge(r,v,lab(0,h+step),lab(1,h+step),[[1030,13],[1165,10]],1.68)
    for k,cy in enumerate([32,56,79,102,125,147]):
       edge(r,v,lab(0,h+step-cap-k*u),lab(1,h+step-cap-k*u),[[1056,cy],[1127,cy-.84]],1.411)
    for k,cy in enumerate([59,81,104,126]):
       edge(r,v,lab(0,h-cap-.31-k*u),lab(1,h-cap-.31-k*u),[[744,cy+1.5],[1004,cy-2.52]],1.643)
    assess(r,v,[[-15.124,0,184.645],[-15.124,tech,184.645],[-14.9,tech,155.9]],[[455,248],[452,109],[558.6,102]],3.652)
    edge(r,v,[-34.1,tech,184],[-15.1,tech,184.6],[[385,111],[449,109]],2.24)
    edge(r,v,[-14.9,tech+ctr,155.9],[-15.1,tech+ctr,184.6],[[420,82],[510,80]],3.81)
    assess(r,v,[[15.4,block,173.7],[33.2,block,173.7],[33.2,0,173.7]],[[729.7,171.6],[883,174.5],[883,256]],4.71)
    edge(r,v,[33.93,ext,169.3],[63.27,ext,169.18],[[917,210],[1044,214]],2.889)
    edge(r,v,[33.93,0,169.3],[63.27,0,169.18],[[921,241],[1044,246]],4.31)
    # The centre circle is projected from the turf plane.
    def p(u,j,y=0):
       return [x+cos(ang)*u-sin(ang)*j,y,z+sin(ang)*u+cos(ang)*j]
    assess(r,v,[p(0,-d/2),p(0,d/2),p(0,0)],[[513.44,290],[121,432],[357,343]],7.1)
    edge(r,v,p(-w/2,d/2),p(-w/2,-d/2),[[0,391],[191,342],[350,311]],4)
    # RED perimeter, three north-south fences
    edge(r,v,[-16.6,0,189.1],[-15.1,0,278],[[2,349],[241,281],[387,245]],3.882)
    edge(r,v,[fence,0,190],[fence,0,259],apts([[441,232],[529,179],[638,122],[689,97]]),3.114)
    def c(u,j):return [cx+u,0,cz+j]
    assess(r,v,[c(0,0),c(0,dz)],apts([[796,130],[633,237]]),2.816)
    assess(r,v,[c(-cw/2,-cd/2),c(cw/2,-cd/2),c(cw/2,cd/2),c(cw/2,dz-cd/2),c(-cw/2,dz-cd/2)],
          apts([[731,91],[962,99],[864,178],[848,190],[585,177]]),4.13)
    edge(r,v,c(-cw/2,dz-cd/2),c(-cw/2,dz+cd/2),apts([[552,199],[500,244]]),3.285)
    edge(r,v,c(cw/2,dz-cd/2),c(cw/2,dz+cd/2),apts([[829,208],[778,250]]),3.225)
    assess(r,v,[p(w/2,-d/4),p(-w/2,-d/4),p(-w/2,d/4)],[[588,330],[292,309],[101,361]],9.7)
    return r
a=fit(fA,np.r_[v0,m0])
V=a[:9]
print([(i,round(float(q),2)) for i,q in enumerate(fA(a)) if abs(q)>2.2])
def corners(uv,z):
    print(np.round([unproj(p,V,2,z) for p in uv],2))
corners([[584,47],[692,43],[696,26],[729,26],[733,46],[1029,41],[1030,13],[1164,10],[1190,35],[261,.1],[785,32],[959,31]],105.12)
corners([[687,64],[714,85],[745,59],[765,59],[783,59],[808,59],[1005,58],[1044,27],[1068,27],[1084,27],[1104,27],[1115,27],[1141,27]],105.13)
corners([[729,171],[884,172],[887,241],[744,198],[777,199],[821,201],[861,201],[998,216],[1044,216]],173.68)
corners([[447,110],[450,244],[415,130],[400,158],[417,216]],184.53)

print("maker", [np.round(unproj(np.array(p)*(.28/.656)+[278.6,53.2],V,0,-14.98),2) for p in [[397,136],[652,115],[441,163],[462,160],[493,158],[515,155],[485,342],[577,337],[570,414],[545,190],[586,202]]])

# Stabilised gallery image B, che.buu.edu.cn 2026-11-16, t=68.3s
# (frame 1280 by 960, transitions retain the black margins).
# Gallery image C, zsks.buu.edu.cn 202612161044094186.jpg at 30%.
# Principal points weakly constrained as publication crops are unknown.
# Use the 49.78m front and angled side of OSM 173183428 as controls.
def front(x,y,z=0):
    return [x-z*.021875,y,362.762+(x-40.382)*.02188+z]
def west(p,y):
    return [40.382-8.177*p,y,362.762-8.15*p]
def east(p,y):
    return [90.154+16.713*p,y,363.851+17.032*p]
b0=[70.5,1.54,418.3,.00,.306,-.004,792,640,480]
c0=[61.5,1.23,384.6,.477,.329,-.018,761.2,605,434]
n0=[24.7,3.576,3.39,71.67,9.14,4.4,1.41,18.6,4.76,6.74,20.6,2.08,12.04,6.04,2.8,10.84,1.76,393.71,70.84,8.76,8.96,11.96,8.06,1.8,1.36]
def fB(x):
    b=x[:9];c=x[9:18];n=x[18:]
    h,u,cap,center,height,over,level,span,lip,d,wing,rim,bar,door,dh,bay,wh,az,ax,rad,rw,flag,tw,sh,back=n
    r=[]
    pref(r,b,{0:(69.7,3),1:(1.6,.44),2:(420,6.5),5:(0,.02),6:(790,114),7:(640,13),8:(480,25)})
    pref(r,c,{0:(64,6),1:(1.5,.42),2:(383,2.),5:(0,.018),6:(880,205),7:(605,14),8:(434,19)})
    for j,(a,s) in enumerate(zip(n0,[4.,.43,.83,2,1.3,1.3,.31,2.9,1.17,1.07,2.18,.73,1.8,1.05,.313,1.1,.235,1.88,1.023,.73,1.5,2.9,1.077,.4,.98])):
       pref(r,n,{j:(a,s)})
    assess(r,b,[front(40.382,h),front(90.154,h)],[[224,328],[905,304]],3.14)
    edge(r,b,west(0,h+1.53),west(1,h),[[229,306],[176,356]],8.14)
    edge(r,b,front(40.382,h+1.53),front(40.382,0),[[223,319],[211,420]],4)
    edge(r,b,front(90.154,h),front(90.154,0),[[906,305],[938,510]],3.4)
    edge(r,b,east(0,h),east(1,h),[[909,304],[1210,190],[1274,164]],3.3)
    edge(r,c,front(90.154,h),front(90.154,0),[[888,283],[901,431],[916,529]],4.352)
    edge(r,c,east(0,h),east(1,h),[[978,164],[1138,112],[1207,92]],3.6)
    for i,ab in enumerate([[[235,374],[610,364],[872,352]],[[229,421],[597,412],[861,402]],[[226,468],[589,460],[863,454]],[[445,518],[681,511],[874,505]],[[486,567],[533,566]]]):
       y=h-cap-u*i
       edge(r,b,front(40.382,y),front(90.154,y),ab,2.12)
       if i<4:edge(r,b,east(0,y),east(1,y),[[[952,342],[1247,243]],[[947,391],[1186,327]],[[971,429],[1179,384]],[[1001,481],[1096,461]]][i],3.27)
       if i<4:
          if i>0:edge(r,c,front(40.382,y),front(90.154,y),[[],[[800,298],[839,306]],[[745,357],[871,378]],[[624,415],[760,434],[888,449]]][i],5.1)
          edge(r,c,east(0,y),east(1,y),[[[1059,202],[1178,174]],[[1050,274],[1190,249]],[[962,367],[1182,324]],[[976,442],[1085,426]]][i],5.35)
    r.extend([(h-cap-6*u-level-1.75)/.32,(h-cap-4*u-height-rim-.998)/.625,(lip-over+.275)/.83,(d-lip-2.64)/.28,(span-1.98*bay)/2.88,(wing-2*bay)/2.62])
    # The bays visible in both views next to the east wing.
    for j,(ub,uc) in enumerate([([857,901],[848,896]),([790,838],[742,808]),([750,777],[676,716]),([680,729],[589,650])]):
       xend=[89.824,85.41,81.075,77.96][j]
       spanx=[3.242,3.369,1.94,3.273][j]
       for l in [0,1]:
          p=front(xend+(l-1)*spanx,h-cap-3*u)
          r.extend([(proj(np.array([p]),b)[0][0]-ub[l])/10.24,(proj(np.array([p]),c)[0][0]-uc[l])/8.04])
    for s in [-1,1]:
       def col(y):return front(center+s*bay/2,y,over-1.226)
       assess(r,b,[col(height)],[[[611,611],[752,607]][(s+1)//2]],4.73)
       assess(r,c,[col(height),col(level)],[[[417,568],[401,775]],[[665,583],[672,771]]][(s+1)//2],5.6)
       assess(r,c,[front(center+s*span/2,level,lip),front(center+s*span/2,0,d)],[[[288,779],[280,844]],[[790,770],[871,828]]][(s+1)//2],5.7)
       assess(r,c,[front(center+s*door/2,level+dh),front(center+s*door/2,level)],[[[449,692],[441,774]],[[612,695],[611,774]]][(s+1)//2],3.82)
       assess(r,b,[front(center+s*door/2,level+dh)],[[[636,678],[724,677]][(s+1)//2]],3.74)
       assess(r,c,[front(center+s*bar/2,height+rim+1.04,over-1.42)],[[[408,438],[764,473]][(s+1)//2]],9.44)
       assess(r,b,[front(center+s*bar/2,height+rim+1.04,over-.49)],[[[560,550],[761,546]][(s+1)//2]],8.24)
    edge(r,c,front(50,height,over),front(90,height,over),[[341,523],[554,540],[831,567],[923,572]],3.36)
    edge(r,b,front(50,height,over),front(90,height,over),[[551,605],[744,602]],3.25)
    edge(r,c,front(50,height+rim,over),front(90,height+rim,over),[[375,457],[754,492],[868,507]],4.7)
    assess(r,c,[front(center+wing/2,height,over),front(center+wing/2,height+rim,over)],[[912,569],[908,514]],8.44)
    assess(r,c,[front(center+7.02,level,0),front(center+7.02,height,0)],[[710,772],[699,603]],7.8)
    # Axis of the round end of the planted bed, visible rim and flag.
    assess(r,b,[[ax,flag,az-1],[ax,sh,az+back],[ax-rad,.14,az],[ax+rad,.14,az],[ax,.14,az+rad],[ax-rw/2,sh,az+back-1.5],[ax+rw/2,sh,az+back-1.5]],
       [[659,445],[661,721],[237,802],[1053,795],[653,821],[482,724],[818,722]],8.3)
    return r
y=fit(fB,np.r_[b0,c0,n0])
B=y[:9];C=y[9:18];M=y[18:]
print([(i,round(float(q),2)) for i,q in enumerate(fB(y)) if abs(q)>3.0])
def unpack(v,points,z=363.31):
    print(np.round([unproj(p,v,2,z) for p in points],3))
unpack(B,[[224,328],[905,304],[612,611],[754,610],[638,678],[724,678],[483,722],[810,722],[551,606],[755,602]])
unpack(C,[[403,777],[672,773],[699,603],[708,769],[320,775],[448,694],[613,694],[824,365],[874,378],[831,435],[896,451],[546,413],[784,563]])


# D, 202612161043569985.jpg x .39 cropped at 1835px on left
d0=[58.1,1.67,432,.05,.113,0,2034,33.15,499.2,63.1,422,2.,6.01,.52,1.76]
def fD(x):
  h,u,cap,center,height,over,level,span,lip,d,wing,rim,bar,door,dh,bay=M[:16]
  v=x[:9];k=x[9:]
  X,Z,w,H,p,m=k
  r=[]
  pref(r,v,{0:(60,6),1:(1.58,.27),2:(432,6),5:(0,.019),6:(2158,245),7:(33.15,13),8:(499.2,19)})
  pref(r,k,{0:(63.3,1.9),1:(421.02,2.6),2:(1.77,.54),3:(5.77,1.5),4:(.57,.21),5:(1.65,.21)})
  edge(r,v,front(40,h),front(90,h),[[84,82],[229,72],[433,53],[642,33],[779,26]],2.72)
  for i in range(5):
    y=h-cap-u*i
    edge(r,v,front(40,y),front(90,y),[[[159,167],[262,162],[583,133],[702,128]],[[602,235],[747,230]],[[602,336],[705,335]],[[607,446],[682,446]],[[598,546]]][i],4.22)
  assess(r,v,[front(center-bar/2,height+rim+1.04,over-1.42),front(center-bay/2,height,over-1.226)],[[661,518],[745,632]],9.8)
  assess(r,v,[[X-w,H,Z],[X,H-p,Z],[X,0,Z],[X-w,0,Z],[X,m,Z]],[[294,22],[536,86],[552,995],[295,992],[549,746]],3)
  return r
e=fit(fD,d0)
print(np.round(fD(e),2))
print([np.round(unproj(p,e,2,363.84),2) for p in [[123,166],[229,163],[641,129],[768,339]]])

