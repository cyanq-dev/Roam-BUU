"""BUU 03. Register the B tower, long A wing and public walk opposite the lawn.
September 2026 photograph, rescaled coordinates 3886 x 2592. The nominal
focal length is a weak prior because the publication can crop images.
A single shot cannot resolve the unobserved walls or absolute heights.
Coordinates in metres, local east, height and south, before game offset.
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

def south(x,y):return [x,y,66.886-.00102*(x+229.072)]
R=-229.072
def tower(x,y,z=0):return [R+x,y,66.886+z]
def fit03(p):
 cam=p[:9]
 r=[]
 pref(r,cam,{0:(-182.12,3.63),1:(1.58,.14),2:(116,15),3:(-.785,.35),4:(-.037,.10),5:(0,.008),6:(1943,115),7:(1943,9),8:(1296,9)})
 H,U,W,D,V,B,E,h,x0,step=p[9:]
 pref(r,p,{9:(25.47,2.183),10:(18.21,1.847),11:(15.025,1.392),12:(12.658,2.16),13:(1.641,.68),14:(21.683,1.823),15:(23.898,1.837),16:(3.252,.42),17:(1.32,.67),18:(3.657,.48)})
 # A. Vertical ground-to-parapet and the unbroken roof edge
 edge(r,cam,south(R,0),south(R,20),[[1932,749],[1923,1174]],11)
 edge(r,cam,south(R,U),south(R+58,U),[[1937,755],[2195,701],[2313,680],[2529,629],[2810,565],[3045,520],[3147,502],[3588,401],[3884,334]],12)
 edge(r,cam,south(R,0),south(R+55,0),[[1645,1243],[1941,1247],[2417,1250],[2714,1251],[3362,1277]],16)
 # Roof and two raised-floor edges. Outer eave projected beyond the glazing.
 for y,z,uv in [(H,V,[[1650,592],[1907,511],[2137,608]]),(E,V,[[1659,638],[1910,559],[2135,661]]),(B,V,[[1653,681],[1910,610],[2136,706]])]:
    assess(r,cam,[tower(-W,y,z),tower(0,y,z),tower(0,y,z-D)],uv,10)
 # The tower is set forward of the A facade.
 edge(r,cam,tower(-W,0,V),tower(-W,H,V),[[1628,762],[1626,1091],[1624,1234]],8)
 edge(r,cam,tower(0,0,V),tower(0,H,V),[[1909,686],[1904,993],[1903,1210]],9)
 # Horizontal runs measured with the original occlusions retained.
 for j,u in enumerate([1981,2071,2157,2264,2361,2494,2611,2754,2891,3070,3261,3482,3705]):
    x=R+x0+step*j
    edge(r,cam,south(x,0),south(x,U),[[u,[826,807,785,771,758,741,716,692,666,629,598,562,519][j]]],10)
 for j,y in enumerate([1209,1115,1015,918,821]):
    edge(r,cam,south(R,2.017+j*h),south(R+55,2.017+j*h),[[1982,y]],14)
 edge(r,cam,south(R,2.017+4*h),south(R+55,2.017+4*h),[[2757,688],[3491,559],[3705,516]],14)
 # East edge of the lawn, and west gate bearing. Neither defines a height.
 edge(r,cam,[-189.1,0,85.12],[-188.95,0,160.168],[[517,1716],[1237,1591],[2613,1368]],66)
 edge(r,cam,[-301.28,0,96.1],[-301.28,5,96.1],[[670,1201]],78)
 return np.array(r)
p=fit(fit03,[-182,1.57,115,-.79,-.04,0,1943,1943,1296,25.77,18.4,15.025,12.544,1,20.83,23.42,3.283,1.72,3.663],0)
v=p[:9]
def test(plane,s,points):
 for pt in points:print(pt,np.round(unproj(pt,v,plane,s),3))
print('FoV',np.arctan(1296/v[6])*360/np.pi)
test(2,66.899,[(1928,759),(1981,826),(2011,781),(2039,825),(2250,777),(1956,912),(2821,664),(2458,862),(2496,942),(2558,678),(2686,774),(3139,585),(3163,585),(3722,524),(3885,337),(2454,466),(3486,426),(3702,415)])
test(2,66.89+p[13],[(1626,1240),(1651,1221),(1800,1175),(1701,1141),(1699,1097),(1695,1059),(1703,1015),(1759,954),(1763,863),(1769,774),(1759,718),(1909,694),(1913,515)])
test(1,0,[(2074,1251),(2334,1267),(545,1663),(1545,1547),(2390,1455),(2605,1457),(1664,1242),(2048,1245),(843,1248)])

