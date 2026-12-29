import os
os.environ["OPENBLAS_NUM_THREADS"]="1"
import numpy as np
from scipy.optimize import least_squares
from math import cos,sin
np.set_printoptions(suppress=True,linewidth=140)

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

# W = N509FZ / 21 Aug 2023 (1728 x 1152).
# G, H, L, D = gate, centre, east, long view of the south facade
# using the public 31 Aug 2026 campus visit (511 x 909 view).
# Fit each camera separately including roll. Do not hard-lock to EXIF GPS.
# Per-image residuals in pixels. The gauge here comes from the footprint,
# camera/door-height priors and the two distinct planes either side of the street.
def local(x,z,a):
 c,s=cos(a),sin(a)
 def P(u,y,v=0):
  return [x+c*u+s*v,y,z-s*u+c*v]
 return P
gx0=[-5.557,123.4,-.0534,5.6,1.23,5.,3.91,1.3]
bx0=[-5.3,98.99,.008,11.4,.82,3.36,2.68,2.12,2.86,16.9,20.2,3.25,1.43,1.98,3.22]
wc=[-3.8,1.63,135.,.071,.188,0,1248,864,576]
gc=[-.7,1.55,130.,-.51,.27,.014,503,255.5,454.5]
hc=[.7,1.8,110,-.507,.204,0,483,255.5,454.5]
lc=[.64,1.85,109.1,.137,.213,.005,485,255.5,454.5]
dc=[2,1.76,109,1.12,.19,0,483,255.5,454.5]

def setup(V):
 gx,gz,ga,width,post,Y,y,dep=V[:8]
 cx,cz,ca,M,O,pw,pe,wa,h,dh,H,B,ww,ee,st=V[8:23]
 G=local(gx,gz,ga)
 P=local(cx,cz,ca)
 def F(i,k,d=0,extra=0,z=0):
    u=(M*.5+(ee if i>0 else ww)+(pw if i<0 else pe)*(abs(i)-1))*(1 if i>0 else -1)
    return P(u+d,h+B*(k-1)+extra,z)
 return G,P,F
def res(V,nw=10,ne=15,report=False):
 w,g,u,l,d=V[23:].reshape((-1,9))
 gx,gz,ga,width,post,Y,y,dep=V[:8]
 cx,cz,ca,M,O,pw,pe,wa,h,dh,H,B,ww,ee,st=V[8:23]
 G,P,F=setup(V)
 r=[]
 pref(r,V,{0:(-5.557,1.35),1:(122.849+.63,1.5),2:(-.053,.03),3:(5.6,1.),4:(1.26,.26),5:(5.21,.65),6:(4.1,.5),7:(1.25,.26),
  8:(-5.9,2.42),9:(99.,1.22),10:(.008,.023),11:(11.4,2.0),12:(.83,.45),13:(3.48,.49),14:(2.7,.4),15:(2.1,.5),16:(2.55,.48),17:(16.6,1.9),18:(20.04,1.96),19:(3.3,.42),20:(1.56,.57),21:(1.43,.49),22:(3.38,.44)})
 pref(r,w,{0:(-2.216,4.75),1:(1.575,.133),2:(128.91,5.2),5:(0,.018),6:(1248,40),7:(864,10),8:(576,10)})
 for cam0 in [g,u,l,d]:
  pref(r,cam0,{1:((1.6 if cam0 is g else 1.97),.235),5:(0,.027),6:(477,63),7:(255.5,7),8:(454.5,8)})
  r.append((cam0[6]-g[6])/9.5)
 r.extend([(cx-M/2-ww-pw*(nw-.5)+47.12)/1.35,(cx+M/2+ee+pe*(ne-.5)-43.64)/1.35])
 a=width*.5;b=a+post;m=M*.5
 r.append((l[0]-G(b+1.74,0,-13.66)[0])/.78)
 r.append((l[2]-109.12)/1.45)
 r.append((u[2]-l[2])/.4)
 r.append((u[0]-l[0])/.46)
 r.append((d[0]-l[0]-.36)/.87)
 r.append((d[2]-l[2])/.7)
 # W front. Lintel and back of opening.
 assess(r,w,[G(-b,Y),G(b,Y),G(-b,0),G(b,0),G(-a,y),G(a,y),G(-a,0),G(a,0),G(-a,y,-dep),G(a,y,-dep)],
  [[320,509],[1105,507],[277,1013],[1126,1011],[436,614],[984,613],[410,1012],[992,1013],[476,636],[975,635]],3.6)
 # Oblique G. Right side mostly out of frame.
 assess(r,g,[G(-b,Y),G(-b,0),G(-a,y),G(a,y),G(-a,0),G(a,0),G(-a,y,-dep),G(-a,0,-dep)],
  [[131,374],[116,628],[163,443],[401,385],[158,636],[409,678],[211,450],[210,625]],4.0)
 edge(r,g,G(-b,Y),G(b,Y),[[400,292]],4.)
 if report:print('gates',np.round(r[-37:],2))
 # The wing cornice, taller centre, and central aperture are independently sampled.
 assess(r,w,[P(-m,H,O+.129),P(m,H,O+.129),P(-m,H-1.42,O+.129),P(m,H-1.42,O+.129),P(-m,st,O),P(m,st,O)],
   [[544,152],[956,175],[542,204],[956,225],[508,794],[950,793]],4.1)
 edge(r,w,P(-m,dh,.66),P(m,dh,.66),[[160,251],[540,268],[956,291],[1728,318]],6.4)
 for k,v1,v2 in [(6,243,260),(5,349,364),(4,461,474),(2,698,703)]:
    edge(r,w,P(-m,h+(k-1)*B,O-.12),P(m,h+(k-1)*B,O-.12),[[554,v1],[941,v2]],5.2)
 for k,pts in [(5,[[476,358],[353,353],[224,346],[87,346]]),(4,[[466,468],[342,461],[216,455]])]:
    assess(r,w,[F(-j-1,k) for j in range(len(pts))],pts,5.2)
 for k,pts in [(5,[[1003,377],[1097,379],[1190,384],[1281,386],[1370,388],[1455,390],[1536,393],[1630,395],[1711,398]]),(4,[[1004,482],[1099,484],[1193,486],[1286,487],[1375,489],[1466,490],[1550,493],[1645,495]])]:
    assess(r,w,[F(j+1,k) for j in range(len(pts))],pts,5.1)
 edge(r,w,P(-m,.385,O),P(m,.385,O),[[510,902],[945,900]],3.7)
 if report:print('W',np.round(r[-80:],2))
 # The same centre from the east pedestrian portal, H and L.
 assess(r,u,[P(-m,st,O),P(m,st,O),P(-m,.0,O+.49),P(m,0,O+.49)],[[-3,516],[367,495],[-10,623],[378,648]],4.8)
 for k,row in [(2,[[23,441],[344,393]]),(3,[[30,360],[334,268]]),(4,[[37,279],[325,149]]),(5,[[43,207],[315,18]])]:
    edge(r,u,P(-m,h+(k-1)*B,O-.12),P(m,h+(k-1)*B,O-.12),row,5)
 edge(r,u,P(m,st,O),P(m,H,O),[[357,320],[331,7]],4.5)
 assess(r,u,[F(1,1),F(1,2),F(1,3),F(1,4)],[[454,535],[430,394],[422,268],[399,155]],10)
 assess(r,l,[P(m,st,O),P(m,0,O+.49),P(m,dh,.56)],[[152,481],[158,627],[156,0]],6.2)
 for k,pts in [(1,[[226,518],[331,514],[429,506]]),(2,[[222,394],[317,390],[412,391],[499,389]]),(3,[[217,282],[309,283],[399,286],[487,288]]),(4,[[211,181],[303,188],[391,192],[475,196]]),(5,[[206,94],[296,99],[381,104],[460,109]])]:
    assess(r,l,[F(j+1,k) for j in range(len(pts))],pts,4.9)
 for k,z in [(1,[[195,489],[254,547]]),(2,[[194,363],[248,422]]),(3,[[189,255],[241,309]])]:
    assess(r,l,[F(1,k,-wa/2,.876),F(1,k,wa/2,-.876)],z,4)
 if report:print('HL',np.round(r[-80:],2))
 # View along the east wing. Indices in the cropped view are solved by trial.
 for k,pts in [(1,[[137,544],[214,540],[278,535],[319,533]]),(2,[[135,424],[208,435],[266,445],[312,451],[357,455]]),(3,[[132,323],[206,345],[260,361],[306,375]]),(4,[[132,224],[200,261],[254,298]]),(5,[[132,130],[198,179],[250,221]])]:
    assess(r,d,[F(j+J,k) for j in range(len(pts))],pts,6.7)
 edge(r,d,P(-m,dh,.66),P(m,dh,.66),[[122,61],[489,357]],7.7)
 assess(r,d,[P(43.64-cx,dh,.66)],[[489,357]],7.5)
 if report:print('D',np.round(r[-40:],2))
 return r

if __name__=='__main__':
 import sys
 J=int(sys.argv[1]) if len(sys.argv)>1 else 4
 nw=int(sys.argv[2]) if len(sys.argv)>2 else 10
 ne=int(sys.argv[3]) if len(sys.argv)>3 else 15
 x=np.array(gx0+bx0+wc+gc+hc+lc+dc)
 v=fit(lambda v:res(v,nw,ne),x)
 g,p,f=setup(v)
 for q in v[23:].reshape(-1,9):
  print(np.round([*q[:4],-q[4],np.arctan(q[8]/q[6])*360/np.pi],5))
 if len(sys.argv)>4:res(v,nw,ne,True)

 if len(sys.argv)>4:
    for i in range(1,20):
        print(i,np.round(proj(np.array([f(i,4),f(i,2),f(i,1)]),v[-9:]),1).ravel())
    for uv,t in [([1165,933],.617),([1463,933],.617),([1621,947],.556),([1620,1028],.08),([1282,1023],.08),([1395,1084],.08),([1543,1140],.08),([275,1018],0),([223,976],.31)]:
        q=unproj(uv,v[23:32],height=t)
        print(uv,t,np.round(q,3),'G',np.round(rot(v[2],0,0)@(q-g(0,0)),3))
    for i,uv,t in [(1,[242,618],0),(1,[275,613],0),(1,[345,609],0),(1,[347,588],0),(1,[153,704],0),(1,[226,749],0),(2,[302,758],0),(3,[326,662],0),(3,[149,635],0),(3,[462,733],0),(4,[0,700],0),(4,[335,604],0)]:
        q=unproj(uv,v[23+i*9:32+i*9],height=t)
        print(uv,t,np.round(q,3),'P',np.round(rot(v[10],0,0)@(q-p(0,0)),3))
