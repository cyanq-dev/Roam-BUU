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

# Teacher's College court. The origin of this reduced system is the midpoint
# of the south wall of OSM w631912897, yaw .052139. North is negative z.
# Reported dimensions are a fit, not construction drawings.
# Two western views, then the NW views from the gate and court, and a view
# towards the canteen. Samples in px. Sources in docs/复原依据.md.
S=(-10.61,9.42,18.23,28.03,15,35.94,3.03,-23.75,8.21,23.5,12.34,26.3,7.33,11.36,1.04,3.1,2.616,1.95,3.97,36.153,-24.447,6.02)
# x west/east, cz, depth, width, lane centre and width
# canteen: plane x, z-north, span, h; lab height, office height, dorm ridge
# backboard to baseline, offset of the 2 columns, shield height,
# post to board, post height
V=[[17.65,1.66,35.92,-1.52,.04,0,440,255.5,454.5],
[14.5,1.61,36.42,-1.53,.047,0,440,255.5,454.5],
[23.4,1.62,42.024,-.658,.102,0,440,255.5,454.5],
[19.8,1.54,36.53,-.66,.127,0,682,512,288],
[-9.65,1.64,22.62,-1.48,.2,0,440,255.5,454.5]]
def residual(x,mode=0):
 W,E,z,d,w,lane,lw,X,Z,span,H,L,U,D,bd,co,hd,off,top,zlab,xdor,zdor=x[:len(S)]
 A,B,C,F,M=x[len(S):].reshape((-1,9))
 r=[]
 pref(r,x,{k:(y,t) for k,(y,t) in enumerate(zip(S,[1.1,1.2,1.03,.56,.44,1.23,.79,2.3,2.1,2.48,1.59,4.57,1.14,1.8,.29,.55,.34,.38,.33,1.18,2.11,1.79]))})
 for i,v in enumerate([A,B,C,F,M]):
    pref(r,v,{1:(1.66,.18),5:(0,.026),6:(V[i][6],94),7:(V[i][7],3),8:(V[i][8],5)})
    if i<=2 or i==4:r.append((v[6]-A[6])/11)
    if i==1:r.append((v[0]-A[0]+2.28)/1.56)
 def f(u,h=0):return [X,h,Z+u*span]
 def pillar(i,h=0):return [X,h,Z+span*.5+i*co]
 def post(xx,s=1,h=0):return [xx,h,z+s*(d*.5-bd+off)]
 def board(xx,s,h=3.05):return [xx,h,z+s*(d*.5-bd)]
 def office(u,h=0):return [u,h,0]
 def sleeping(u,h=0):return [xdor,h,u]
 def lab(h=0,z=zlab):return [-27.267+(z-36.153)*.0278,h,z]
 def side(v,p,q,s=2.3):
    assess(r,v,[p],[q],s)
 def point(v,p,q,s=2.3):
    side(v,p,q,s)
    if mode and np.linalg.norm(proj(np.array([p]),v)-q)/s>1.9:print('off',next(i for i,k in enumerate([A,B,C,F,M]) if k is v),np.round(p,2),q,np.round(proj(np.array([p]),v),2))
 def ln(v,p,q,pts,s=1.7):edge(r,v,p,q,pts,s)
 def run(v,z,pts,s=2.):ln(v,[-23,0,z],[10,0,z],pts,s)
 # views at 28.7 and 30.2, 511 x 909. Roof and two sides of high lab.
 for v,quad,corner,cant,ed,libside in [
    (A,[[60,210],[205,218],[204,490],[60,213]],[[260,366],[485,369],[484,486],[260,490]],[[317,367],[436,370]],[[344,405],[382,403]],[[60,209],[59,402]]),
    (B,[[141,226],[286,220],[292,500],[142,225]],[[351,365],[0,0],[0,0],[353,497]],[[412,364],[0,0]],[[446,405],[0,0]],[[139,90],[143,398]])]:
    point(v,lab(L),quad[1],2.85)
    point(v,lab(),quad[2],3.4)
    ln(v,lab(L),lab(L,51),[quad[0]],2)
    ln(v,[-13.874,0,47.369],[-13.874,33,47.369],libside,3.6)
    for i,pt in enumerate(corner):
        if sum(pt):point(v,f(int(i in [0,3]),H if i<2 else 0),pt,3.1)
    # four uprights divide the glass face into 1:2:1
    for s,pt in zip([1,-1],cant):
        if sum(pt):point(v,pillar(s*2,H),pt,2.4)
    point(v,pillar(1,H*.674),ed[0],2.36)
    if v is A:point(v,pillar(0,H*.674),ed[1],3.6)
 run(A,lane,[[216,491],[252,567],[340,716],[440,891]],2.3)
 run(A,lane+lw*.5,[[207,491],[202,535]],2.6)
 run(B,lane,[[305,500],[337,571],[382,652],[406,701]],2.72)
 run(B,lane+lw*.5,[[290,502],[276,551],[258,615],[232,704]],2.38)
 run(B,lane-lw*.5,[[341,512],[451,597],[508,644]],2.43)
 for xx,y,px,py,m in [(E,0,405,588,2.2),(E,hd,405,445,3.7),(E,top,406,295,2.9),(W,0,250,495,3)]:
    point(A,post(xx,1,y),[px,py],m)
 point(B,post(W,1),[342,508])
 point(B,post(W,1,top),[341,431])
 # 26s
 point(C,f(0,H),[163,350],2.8)
 point(C,f(0),[164,442],2.8)
 for s,pt in [(1,[55,342]),(-1,[104,345]),(-2,[129,346])]:
    point(C,pillar(s,H),pt,2.8)
 point(C,office(-19.706,U),[261,378],2.7)
 point(C,office(-19.706),[261,438],2.7)
 ln(C,office(-19,U),office(18,U),[[358,367],[470,353],[510,349]])
 ln(C,office(-19),office(18),[[357,438],[468,438]])
 point(C,sleeping(zdor,D-1.02),[241,357],4)
 point(C,sleeping(zdor,0),[241,439],4)
 point(C,sleeping(zdor-1.897,D),[247,349],8)
 run(C,lane,[[60,467],[201,487],[494,526]],1.64)
 run(C,lane+lw*.5,[[56,477],[251,508],[501,553]],1.66)
 run(C,lane-lw*.5,[[150,469],[310,489],[510,508]],2.03)
 point(C,post(E),[138,467],1.95)
 point(C,post(E,1,top),[135,354],3.1)
 for xx,u in [(W,296),(E,486)]:
    point(C,post(xx,-1),[u,438])
    if xx==E:point(C,board(xx,-1),[478,405],3)
 # 2024 outdoor assembly at 1024 x 576
 point(F,f(0,H),[186,96],3)
 point(F,pillar(-2,H),[126,86],4.4)
 point(F,office(-19.706,U),[353,158],2.35)
 ln(F,office(-19,U),office(18,U),[[500,146],[675,134],[762,126]],1.97)
 point(F,sleeping(zdor,D-.94),[320,122],4)
 point(F,sleeping(zdor-1.897,D),[332,110],4)
 point(F,board(E,1,3.39),[107,132],4.4)
 for xx,u,yy in [(W,392,198),(E,680,192)]:
    point(F,board(xx,-1,3.41),[u,yy],3.)
 run(F,lane-lw*.5,[[6,346],[262,428],[451,487],[743,576]],2.25)
 ln(F,[E+w/2,0,3],[E+w/2,0,31],[[342,377],[456,344]],4)
 # 36.8
 for i,t,b in [(2,[94,136],[101,545]),(1,[212,143],[214,545]),(-1,[403,158],[411,534]),(-2,[499,165],[511,531])]:
    point(M,pillar(i,H),t,3.8)
    if abs(i)==2:point(M,pillar(i,.4),b,4.8)
 point(M,pillar(1,H*.675),[214,277],4)
 point(M,pillar(-1,H*.675),[404,289],4)
 ln(M,f(1,.45),f(0,.45),[[0,551],[129,546],[487,531]],2.6)
 ln(M,[W-w/2,0,3],[W-w/2,0,31],[[0,633],[252,619],[509,600]],2.3)
 if mode:
    print('poses and vertical FOV')
    for v in [A,B,C,F,M]:print(np.round(v,4),round(np.degrees(2*np.arctan2(v[8],v[6])),3))
    print('posts',np.round(post(E),3),np.round(post(W,-1),3))
    for v,pts in [(C,[[469,469],[303,489],[356,500],[160,443]]),(F,[[262,428],[417,475],[769,324],[597,410]]),(M,[[442,548],[69,561]])]:
       for pt in pts:print(pt,np.round(unproj(pt,v),3))
    for pt in [[54,545],[98,533],[215,393],[250,421],[433,454]]:
       print('front',pt,np.round(unproj(pt,M,0,X),3))
    print('dorm')
    for v,pts in [(C,[[168,399],[203,437],[207,360],[233,355],[247,349],[260,411]]),(F,[[186,129],[320,120],[332,110],[355,156],[405,139]])]:
       for pt in pts:print(pt,np.round(unproj(pt,v,2,zdor),2),np.round(unproj(pt,v,0,xdor),2))
    print('lab')
    for pt in [[189,262],[189,302],[189,338],[189,381],[189,423],[213,416],[289,467],[252,250],[252,399]]:
       print(pt,np.round(unproj(pt,B,0,-27.21),3))
 return r
if __name__=="__main__":
 np.set_printoptions(suppress=True)
 v=fit(residual,np.r_[S,np.array(V).ravel()],0)
 residual(v,1)

