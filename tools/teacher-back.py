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

# North side of the through passage. Local coordinates face south, u west.
def solve(x):
 A,B=x[:18].reshape((-1,9))
 offset,step,h,y,ox,w,z=x[18:]
 r=[]
 pref(r,x,{18:(3.7,1.25),19:(3.305,.214),20:(3.636,.092),21:(6.093,.26),22:(0,.12),23:(5.903,.15),24:(.41,.27)})
 for i,v in enumerate([A,B]):
    pref(r,v,{1:(1.638,.154),5:(0,.023),6:((473 if i==0 else 438),18),7:((255.5 if i==0 else 235),3),8:((454.5 if i==0 else 419),3)})
 def p(i,j):return [offset+i*step,y+h*j+(h*.5 if i==1 else 0),0]
 for v,sets in [
    (A,[(-3,0,12,333),(-2,0,57,310),(-1,0,111,294),(0,0,168,266),(1,0,247,290),(3,0,503,287),(1,-1,247,405),
        (1,1,247,173),(0,1,171,169),(-1,1,111,203),(1,2,246,68)]),
    (B,[(-3,0,129,321),(-2,0,159,298),(-1,0,205,282),(0,0,260,249),(1,0,330,260),(1,-1,330,371),
        (1,1,331,146),(0,1,261,149),(-1,1,208,186),(-2,1,167,218),(1,2,329,46)])]:
    # The heads of the windows are all within one band. For the rows
    # partly covered by white slatted AC housings only constrain lines.
    for i,j,u,t in sets:
       q=p(i,j)
       if i!=1 and i!=3:edge(r,v,q,q+np.array([0,3,0]),[[u,t]],2.3)
       else:assess(r,v,[q],[[u,t]],4.9)
 for v,pt in [(A,[[51,408],[52,543],[129,559],[128,392]]),(B,[[161,385],[161,490],[225,501],[225,363]])]:
    for i,(u,t) in enumerate(pt):
       k=1 if i>1 else -1
       if v is A and i>1:continue
       assess(r,v,[[ox+k*w*.5,5.22 if i in [0,3] else 0,z]],[[u,t]],[5.83,5.29])
 return r
if __name__=="__main__":
 np.set_printoptions(suppress=True)
 x=fit(solve,[11.7,1.6,14,-.46,.216,0,473,255,454,14,1.6,13,-.79,.166,0,438,235,419,3.71,3.305,3.636,6.093,0,5.903,.41],0)
 for i,v in enumerate(x[:18].reshape((-1,9))):
   for p in ([[164,576],[124,611],[496,564],[43,546],[202,548],[258,526]] if i==0 else [[219,559],[264,512],[136,603],[108,493],[284,509]]):
      print(p,np.round(unproj(p,v),3),np.round(unproj(p,v,2,0),3))
