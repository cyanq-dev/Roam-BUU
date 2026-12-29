"""Check 01A and the main campus south entrance. All inputs below are
measurements from the two 1728 x 1152 reference views at Wikimedia Commons.
Sources in docs/复原依据.md. OSM 1294957995, 1294957996. Height is derived,
not a building survey. Fit shared dimensions from corresponding corners.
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


def lab(x,y,d=0):return np.array([x,y,205.126+.0138*(x+59.958)+d])
def gate(x,y,z):return np.array([x,y,z-.04872*(x+36)])
def solve(q):
 a,b=q[:9],q[9:18]
 h,base,step,c,pitch,margin,poleX,poleZ,poleH,signX,signZ,signW,signH,prX,prZ,prW,prH=q[18:]
 r=[]
 for v,z in [(a,273.5),(b,265.6)]:
    pref(r,v,{1:(1.77,.55),2:(z,5.7),5:(0,.024),6:(1248,88),7:(864,6),8:(576,6)})
 pref(r,b,{0:(-26,7.5)})
 pref(r,q,{18:(47,6),19:(4.1,1),20:(4,.39),21:(-34.6,1.65),22:(3.6,.14),23:(4.8,.82),24:(-37.5,2.2),25:(224,4),27:(-37,2.5),28:(246,4)})
 # Roof corners, rake and the two ends of the front plane
 l,t=lab(-85.271,h),lab(2.797,h)
 assess(r,a,[t],[[1033,211]],2.7)
 assess(r,b,[l,t],[[216,173],[1594,63]],2.7)
 edge(r,a,l,t,[[216,116],[633,164]],2.7)
 edge(r,b,l,t,[[700,139],[1243,94]],3.)
 edge(r,a,t,lab(2.797,0),[[1038,450],[1041,625]],2.6)
 edge(r,b,t,lab(2.797,0),[[1616,294],[1634,462]],2.6)
 edge(r,b,l,lab(-85.271,0),[[195,307],[172,458]],3.6)
 # Glazing columns: x at either side of the paired central bay
 # Outer bays derived from rectified repetitions. Storey 11 is taller.
 def windows(v,j,rel,xy):
    y=base+step*j if j<10 else h-margin
    assess(r,v,[lab(c+pitch*i,y) for i in rel],xy,3.2)
 windows(a,10,[-6.5,-5.5,-4.5,-3.5,-2.5,-1.5,0,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5,9.5],[[117,167],[178,173],[241,180],[305,187],[367,193],[428,198],[514,207],[597,217],[654,223],[710,228],[763,234],[814,238],[867,243],[910,248],[958,252],[1004,257]])
 windows(b,10,[-13.5,-11.5,-9.5,-7.5,-5.5,-3.5,-2.5,-1.5,0,1.5,2.5,4.5,6.5,8.5,9.5],[[242,232],[340,224],[441,219],[543,211],[649,201],[754,197],[808,192],[867,190],[955,185],[1043,180],[1106,173],[1229,164],[1355,154],[1492,145],[1561,139]])
 windows(a,4,[-3.5,-1.5,0,1.5,2.5,5.5,8.5],[[281,571],[409,579],[499,578],[588,580],[650,581],[811,583],[962,584]])
 windows(a,1,[-3.5,-2.5,2.5,3.5,5.5,6.5,7.5],[[270,772],[334,773],[648,772],[707,772],[818,771],[868,774],[920,773]])
 windows(a,7,[-2.5,0,2.5,4.5,6.5,9.5],[[354,384],[510,396],[655,410],[765,419],[865,424],[1012,431]])
 windows(b,1,[-7.5,-6.5,-5.5,-4.5,-3.5,-2.5,2.5],[[484,777],[543,777],[602,775],[661,775],[723,777],[783,777],[1110,779]])
 windows(b,3,[-7.5,-5.5,-3.5,-2.5,0,2.5,4.5,6.5],[[501,640],[617,639],[734,638],[793,638],[946,637],[1110,634],[1244,634],[1384,630]])
 windows(b,5,[-12.5,-10.5,-8.5,-6.5,-4.5,-2.5,0,2.5,4.5,6.5,8.5],[[249,516],[352,513],[459,512],[567,506],[678,506],[794,501],[947,500],[1108,496],[1239,492],[1379,486],[1524,481]])
 # Intersect photos at the stone tablet, the flag and overhang.
 corners=[gate(signX+s*signW/2,y,signZ) for y in [0,signH] for s in [-1,1]]
 assess(r,a,corners,[[361,964],[635,958],[369,878],[636,876]],2.5)
 assess(r,b,corners,[[431,957],[807,968],[446,836],[816,844]],3.5)
 pole=[lab(poleX,0),lab(poleX,poleH)]
 for x in pole:x[2]=poleZ
 edge(r,a,*pole,[[499,870],[507,629]],2)
 edge(r,b,*pole,[[855,899],[866,510]],2)
 assess(r,a,[pole[1]],[[509,553]],2)
 frame=[lab(prX+s*prW/2,prH,prZ) for s in [-1,1]]
 assess(r,a,frame,[[364,784],[617,784]],2.1)
 assess(r,b,frame,[[789,784],[1059,787]],2.1)
 # Street level at the base of the two projected pavilions.
 assess(r,b,[lab(prX+prW/2,0,prZ)],[[1060,926]],5.6)
 pref(r,q,{31:(c,.47),32:(5,2.4),33:(14.3,1.4)})
 return r
q=fit(solve,[-38,2.1,275,.207,.235,0,1250,864,576,-29,1.68,267,-.113,.233,0,1248,864,576,48.2,4.2,4.1,-34,3.6,4,-37,223,14,-37,246,6.4,2.14,-34,5.5,13.7,7.1])

def match(u,v):
 def diff(x):
    r=[]
    assess(r,q[:9],[x],[u])
    assess(r,q[9:18],[x],[v])
    return r
 p=least_squares(diff,[-35,2,248]).x
 print(u,v,np.round(p,3),' residuals (px)',np.round(diff(p),1))
for u,v in [
 ([366,877],[446,836]),([636,876],[816,844]),
 ([365,784],[789,784]),([617,784],[1059,787]),
 ([352,682],[792,681]),([632,689],[1087,682]),
 ([608,877],[1066,900]),([985,671],[1453,500]),
 ([207,676],[646,667]),([742,682],[1211,637]),
 ([865,664],[1382,565])]: match(u,v)
print('fovy',np.arctan(576/q[[6,15]])*360/np.pi)
