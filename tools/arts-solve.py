"""Reproject school gallery images to check elevations at 学院路.
Run from a checkout with Numpy and SciPy. No image downloads required.
Gallery 1, 4, 5, 6, 8 at https://www.cas.buu.edu.cn/col/col20700/index.html
2025 courtyard https://news.buu.edu.cn/picture/0/2505171413090418793.jpg
All observations are in pixels at sizes documented below. No ground
control survey. Depth on the courtyard floor is particularly sensitive to
eye height. These measurements are for this game only.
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
# College gallery 8; observation coordinates for 0.457 * (original-(0,1140)).
# Gallery 4 at its 600x400 published size. Measured lines in common.
def theatre(x):
 a=x[:9];b=x[9:18];H,dh,ch,stair,lintel,low,high,ext=x[18:]
 r=[]
 pref(r,a,{1:(1.62,.215),6:(1213.8,27),7:(910.34,4),8:(85.916,4)})
 pref(r,b,{1:(1.61,.201),6:(399.82,24),7:(300,2),8:(200,2),5:(0,.03)})
 pref(r,x[18:],{0:(13.11,3),1:(19.24,2.3),2:(5.47,.84),3:(3.12,.36),4:(6.34,.86),5:(36,3),6:(45,3),7:(18,2.1)})
 # c119 matched plan, axis from recorded west corners:
 def w(t,h=0):return (34.19+.016*(t-11.4),h,t)
 n=11.4;end=61.7
 outer=[w(n,H),(56.8,H,11.7),w(end,H),w(end,dh),w(76.3,dh)]
 assess(r,a,outer,[[661,289],[331,313],[1028,465],[1035,423],[1090,453]],[[3,3],[12,6],[4,5],[5,4],[6,6]])
 assess(r,a,[w(n,ch),w(n,0)],[ [622,545],[600,695] ],[[6,5],[8,21]])
 edge(r,a,w(n,H),w(n),[[646,386],[635,459]],3)
 edge(r,a,w(end,dh),w(end),[[1022,628],[1021,666]],4)
 edge(r,a,w(n,H),w(end,H),[[860,385],[943,423]],4)
 # western flight and curtain
 def place(t,h):return (w(t,h)[0]-.37,h,t)
 assess(r,a,[place(ext,lintel),place(ext+5.1,lintel),place(ext,H-2.418),place(ext+5.1,H-2.418)],
          [[750,563],[797,579],[769,391],[810,408]],5)
 edge(r,a,w(n,lintel),w(end,lintel),[[821,583],[955,602],[1020,612]],6)
 assess(r,a,[place(low,stair),place(high,stair)],[[854,660],[973,686]],[[12,11],[19,12]])
 assess(r,b,[w(n,H),w(n,0),w(n,ch)],[[247,124],[247,254],[248,202]],[[2,2],[2,3],[4,5]])
 edge(r,b,w(n,H),w(end,H),[[453,56],[598,7]],1.8)
 edge(r,b,w(n,0),w(end,0),[[344,256],[533,258]],2.2)
 edge(r,b,w(n,lintel),w(end,lintel),[[322,199],[398,187],[597,169]],2.1)
 edge(r,b,w(n,stair),w(end,stair),[[391,231],[592,217]],3)
 assess(r,b,[place(ext,H-2.418),place(ext+5.1,H-2.418)],[[294,131],[317,124]],2.9)
 assess(r,b,[place(low,stair),place(high,stair)],[[355,231],[402,229]],[[7,4],[6,4]])
 return r
# Gallery 1, 32 mm; gallery 5, eastern glazed teaching entrance.
def teaching(x):
 h=x[0];a=x[1:10];b=x[10:19];dep,cell,roof=x[19:]
 r=[]
 pref(r,a,{1:(1.52,.276),5:(0,.025),6:(622,12),7:(350,1.96),8:(233.5,1.96)})
 pref(r,b,{1:(1.461,.214),5:(0,.025),6:(400,33),7:(300,2),8:(200,2)})
 pref(r,x,{0:(22,2.0),19:(1,.622),20:(7.56,.63),21:(.68,.24)})
 east=-5.1;s=57.33
 def w(u,v):return (east-u,v,s)
 def side(d,h):return (east,h,s-d)
 for i,pt in enumerate([[548,212],[450,214],[386,215],[321,217],[259,218],[195,219],[132,221],[70,222]]):
    x=0 if not i else dep+(i+.285)*cell
    assess(r,a,[w(x,h)],[pt],[[1.623,1.42]])
 edge(r,a,w(0,h),w(0,0),[[558,290],[565,350]],2.6)
 edge(r,a,w(57.6,h),w(57.6,0),[[63,286],[53,368]],2.6)
 for j in range(5):
    edge(r,a,w(0,h-2.284-j*(h-roof)/6),w(57,h-2.284-j*(h-roof)/6),
      [[101,250+j*30.8],[355,243+j*31.3],[483,241+j*31.3]],3.9)
 edge(r,b,w(0,h),w(0,0),[[249,0],[236,279],[232,338]],2.4)
 assess(r,b,[w(0,0),side(17.91,0)],[[232,339],[426,323]],[[4,5],[13,5]])
 edge(r,b,side(0,h),side(17.9,h),[[392,28],[412,39]],8.1)
 edge(r,b,w(0,h),w(57.6,h),[[127,40],[101,72],[55,115]],8.5)
 for j in range(5):
    y=(h-.51)*(j+1.56)/6
    edge(r,b,w(0,y),w(57,y),[[213,225-j*43],[87,262-j*37]],6)
    edge(r,b,side(0,y),side(18,y),[[399,256-j*45]],5)
 return r
# Gallery 6 courtyard and the library view published by BUU May 17, 2025
# North of the courtyard looking to SW, then facing W. Corner at OSM node.
def books(x):
 a=x[:9];b=x[9:18];h,H,dep,m,w=x[18:]
 preferr={1:(1.55,.18),5:(0,.014),7:(300,1.46),8:(200,1.46)}
 r=[]
 pref(r,a,{**preferr,6:(400,64)})
 pref(r,b,{**preferr,6:(284,28)})
 pref(r,x[18:],{0:(16.94,2.37),1:(23.64,1.27),2:(.91,.15),3:(3.7,.54),4:(2.1,.456)})
 J=[-57.936,0,39.407]
 def t(s,h):return (J[0]+s,h,J[2])
 def e(s,h,u=0):return (J[0]+u,h,J[2]-s)
 # 6 storeys rose wall. Fine material changes are not assumed to be floors.
 assess(r,a,[e(0,h),t(0,H),t(0,0)],[[302,97],[307,73],[302,278]],[[8,4],[3,2],[5,4]])
 edge(r,a,t(0,H),t(39,H),[[186,0],[247,35]],3.5)
 edge(r,a,t(0,0),t(39,0),[[4,281],[170,280]],3)
 for j,pix in enumerate([[[44,242],[167,243],[234,243]],[[44,190],[168,203],[220,209]],[[45,135],[169,159],[223,170]],[[49,79],[170,121],[224,132]],[[48,28],[171,77],[221,95]],[[180,39],[220,59]]]):
   edge(r,a,t(0,(H-.71)/6*(j+.535)),t(40,(H-.71)/6*(j+.535)),pix,4.3)
 edge(r,a,e(0,h),e(36,h),[[448,60],[395,73]],2)
 edge(r,a,e(0,m,dep),e(36,m,dep),[[467,224],[545,223]],3.2)
 edge(r,a,e(0,0),e(36,0),[[526,284],[581,286]],3.8)
 edge(r,b,e(0,h),e(36,h),[[134,37],[241,37],[432,37]],2)
 edge(r,b,t(0,H),t(39,H),[[43,20],[132,1]],13)
 # Fin tips counted back from the right return at z=4.3.
 for j,k in enumerate([416,393,370,346,324,302,279,255,232,208,185,161,138]):
   uv=e(35.1-w*(j+.51),h-.904,dep)
   assess(r,b,[uv],[[k,48]],[[2.58,5]])
 return r

def court(x):
 r=teaching(x[:22])+books(x[22:])
 r.append((x[0]-x[22+19])/.16)
 return r
u=fit(theatre,[12,1.5,-20,2.54,.3,0,1214,910,86,
  4,1.6,58,.614,.12,0,400,300,200,16,19,5.6,2.55,6.35,31,40,19.5])
p=fit(court,[22,-28,1.62,126,-.04,.202,0,622,350,233.5,12,1.58,76,-.704,.213,0,400,300,200,1,7.73,.78,
 -31,1.54,10,-2.46,.137,-.01,380,300,200,-27,1.62,19,-1.56,0,0,284,300,200,19,23.64,1.1,4.2,2.46])
# height of north-west corner of 学知楼, intersection at CMAB north face
print('学知楼',np.round(unproj([427,118],u[:9],2,22.1),2))
for px in [[0,424],[198,466],[254,470]]:
 print('球场东楼',px,np.round(unproj(px,u[:9],0,39.2),2))
# Main axis pine/flag/stone. Canopy moves in wind. Lower edge of stone bed used.
for pix in [[147,272],[202,267],[238,265],[244,244]]:
 print('flag',pix,np.round(unproj(pix,u[9:18],height=0 if pix[1]>250 else 1.54),2))
for pix in [[296,302],[438,330],[320,324],[560,337],[111,288],[183,289],[244,289],[359,285],[320,281],[568,286]]:
 print('court',pix,np.round(unproj(pix,p[22:]),2))
for pix in [[238,247],[354,302],[410,285],[427,76],[511,115],[499,211]]:
 print('entrance',pix,np.round(unproj(pix,p[10:19],plane=0,height=-5.1),2))

