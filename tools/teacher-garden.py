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

# View through the gate to the south edge of the garden. Uses the local
# reference frame and basketball measurements of teacher-yard.py.
V=np.array([[27,1.58,54.3,-.05,-.139,0,474,255.5,454.5],
[27,1.55,52.7,-.04,-.148,0,475,255.5,454.5],
[27,1.52,51,-.02,-.28,0,438,235,419],
[27,1.54,47.9,0,-.199,0,474,255.5,454.5],
[27,1.54,45.47,-.385,-.077,0,438,235,419]])
S=[27.354,5.65,5.24,27.48,4.12,2.026,1.43,11.85,22.26,32.731,32.6,32.3,1.65]
def f(x,pr=False):
 ox,w,h,X,W,H,sep,hf,q,b,u,d,a=x[:13]
 A,B,C,D,E=x[13:].reshape((-1,9))
 r=[]
 pref(r,x,{i:(num,std) for i,(num,std) in enumerate(zip(S,[.454,1.12,.39,1.45,.542,.268,.57,2.69,1.04,1.37,1.56,1.8,.429]))})
 for i,v in enumerate([A,B,C,D,E]):
    c=V[i]
    pref(r,v,{0:(27,1.782),1:(1.63,.17),2:(c[2],2.36),5:(0,.025),6:(c[6],19),7:(c[7],3),8:(c[8],3)})
    if i:r.append((v[1]-A[1])/.085)
 def pt(v,p,q,s=2.6):assess(r,v,[p],[q],s)
 def line(v,z,uv):edge(r,v,[16,0,z],[38,0,z],uv,1.78)
 z0=47.955
 for v,t in [(A,[[109,491],[496,486],[89,86],[512,73]]),(B,[[64,514]])]:
    for j,xy in enumerate(t):pt(v,[ox+(1 if j%2 else -1)*w*.5,h if j>1 else 0,z0],xy,4.95)
 for v,arr in [
   (A,[[226,424],[331,422],[314,374],[255,404],[275,124],[116,417],[406,410],[403,369]]),
   (B,[[222,422],[339,420],[322,365],[255,399],[277,86],[102,414],[421,406],[416,361]]),
   (C,[[177,332],[309,327],[288,265],[210,304],None,[39,331],[397,311],[398,257]]),
   (D,[[182,427],[354,422],[324,342],[226,390],None,[14,420],[462,401],[462,335]])]:
    for p,y in zip([[X-W/2,0,35.635],[X+W/2,0,35.635],[X+.338*W,H,35.635],[X-.236*W,.392*H,35.635],[X,hf,35.635-sep],[q,0,b],[u,0,d],[u,a,d]],arr):
       if y:pt(v,p,y,3.6 if p[0] in [q,u] else 1.91)
 line(A,38.102,[[108,432],[453,427]])
 line(B,38.102,[[58,435],[510,424]])
 line(C,38.102,[[0,353],[467,329]])
 line(D,38.102,[[0,448],[510,433]])
 for v,x0,p1,p2 in [(A,122,334,395),(B,93,325,392),(C,37,230,305),(D,29,304,386)]:
    edge(r,v,[2,7.49,0],[19.7,7.49,0],[[x0,p1]],2.28)
    edge(r,v,[2,0,0],[19.7,0,0],[[x0,p2]],2.28)
 for v,x0,x1 in [(A,58,394),(B,62,395),(C,23,305),(D,18,387)]:
    pt(v,[11.172,0,2.902],[x0,x1],4.58)
 for p,px in [([11.172,0,2.902],[255,410]),([-10.529,0,2.902],[105,409]),([-19.706,7.49,0],[67,356]),([-19.706,0,0],[67,412]),([q,0,b],[253,441]),([X-W/2,0,35.63],[418,457]),([X-.236*W,.392*H,35.635],[464,416])]:pt(E,p,px,3.3)
 line(E,35.635,[[30,447],[418,458]])
 line(E,38.102,[[33,458],[466,479]])
 return r
if __name__=="__main__":
 np.set_printoptions(suppress=True)
 v=fit(f,np.r_[S,V.ravel()])
 for i,pose in enumerate(v[13:].reshape((-1,9))):
    print(i,np.round(pose,3),round(np.degrees(2*np.arctan2(pose[8],pose[6])),3))
 for v,p in [(v[22:31],[[103,414],[55,514],[236,536],[309,473],[443,422],[442,403]]),(v[40:49],[[90,426],[471,422],[311,677],[172,715]])]:
    print([np.round(unproj(q,v),2) for q in p])
