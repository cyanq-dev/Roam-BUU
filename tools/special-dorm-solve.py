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

# North face of the L-shaped first dormitory. The field photo D (500px)
# resolves one small bay at a time. Two plaza views constrain the west end.
def place(v):
 return [np.r_[v[i:i+7],x,y] for i,x,y in [(0,250,187.5),(7,400,300),(14,450,337.5)]]
def evaluate(v):
 d,t,u=place(v)
 # dx, dz are fitted relative to w673534378. A prior near -9 on
 # dx comes from the west/east extent of CBMF 106 and 62 vs OSM.
 # A fit with zero prior offset, before adding the end fence as a constraint,
 # gave dx = -9.06 m. This difference is well above pixel noise.
 H,first,pitch,W,s,b,g,step,Y,goal,fb,off,dx,dz,fence=v[21:]
 def p(x,h,z=0):return [62.313-x+dx,h,17.207+x*.0033+z+dz]
 r=[]
 pref(r,d,{0:(30,11),1:(1.394,.235),2:(-53,11),4:(.185,.147),5:(0,.028),6:(414,62)})
 pref(r,t,{0:(-12,13.3),1:(1.662,.229),2:(-52.81,14.4),5:(0,.0193),6:(524,28)})
 pref(r,u,{0:(-1,8.62),1:(1.458,.202),2:(-51,12.8),5:(0,.0218),6:(560,27)})
 pref(r,v[21:],{0:(27.823,1.827),1:(3.145,.499),2:(3.47,.463),3:(2.48,.404),4:(7.236,1.727),5:(3.336,.487),6:(17.5,1.475),7:(3.042,.486),8:(1.689,.47),9:(4.83,1.32),10:(2.198,.258),11:(.05,1.),12:(-8.685,2.66),13:(1,2.21),14:(5.72,.75)})
 r.append((H-first-7*pitch-Y)/.139)
 # corners, parapet and verticals
 assess(r,d,[p(0,H),p(43.345,H),p(0,0),p(43.345,0)],[[35.1,91.6],[284.3,105],[20.88,268.7],[289,264]],1.65)
 assess(r,t,[p(0,H),p(43.345,H),p(43.345,H,16.29)],[[430,101],[658,66],[674,86]],2.682)
 assess(r,u,[p(0,H),p(43.345,H),p(43.345,H,16.29)],[[221,178],[514,135],[534,172]],3.246)
 edge(r,t,p(43.345,H),p(43.345,0),[[654,227]],1.993)
 edge(r,u,p(43.345,H),p(43.345,0),[[523,323]],2.761)
 # The two stairwell screens, the first solid wall and seven open loggias
 def sills(i):return H-first-i*pitch
 for i,y in enumerate([112,132,152,172,193,214,235,255]):
    assess(r,d,[p(s+j*b,sills(i)) for j in range(3)],[[83.2+19.88*j-i*.95,y+.707*j] for j in range(3)],1.172)
 for j in [0,1,2,3,4,5,6]:
    assess(r,d,[p(g+j*step,sills(0),1.113),p(g+j*step,sills(4),1.113)],[[142+j*18.964,116.1+.835*j],[139+j*19.042,195.63+.183*j]],1.32)
 assess(r,d,[p(W,H-1.418),p(43.345-W,H-1.418)],[[46,99],[276,112]],1.597)
 assess(r,t,[p(W,H-1.418),p(43.345-W,H-1.418)],[[437,107],[645,76]],2.132)
 assess(r,u,[p(W,H-1.418),p(43.345-W,H-1.418)],[[232,186],[500,147]],2.762)
 for q,x1,x2 in [(t,502,635),(u,300,489)]:
    edge(r,q,p(g-.5*step,0),p(g-.5*step,H),[[x1,101 if q is t else 190]],2.72 if q is t else 6.361)
    edge(r,q,p(g+6.5*step,0),p(g+6.5*step,H),[[x2,99 if q is t else 197]],1.933)
 # centre line and width belong only to this southern net
 a=38.81+off
 for k,x in [(1,17),(-1,67)]:assess(r,d,[[a+k*goal/2,fb,-15.752],[a+k*goal/2,0,-15.752]],[[x,251.54],[x-1,279]],2.237)
 # Visible features of Gymnasium and main building in D.
 assess(r,d,[[1.59,14.025,28.63],[-5.196,17.798,28.811],[1.957,17.085,41.25],[-11.,26.15,62.16]],[[308,208],[345,191],[324,190],[343,172]],6.545)
 edge(r,d,[-17,26.151,64.2],[26,26.151,64.2],[[305,171],[363,173],[405,174]],4.844)
 # Both visible sides of the perimeter net
 edge(r,d,[14.382,fence,12.86],[12.86,fence,-38],[[312,226],[500,164]],4.318)
 edge(r,d,[14.382,fence,12.86],[65.18,fence,12.51],[[3,234.1],[134,231.2],[220,230]],1.44)
 edge(r,d,[14.382,0,12.86],[12.86,0,-38],[[310,268],[499,282]],3.927)
 # The small white sideline in front belongs to a game marking, not necessarily the pitch boundary.
 edge(r,d,[22.35,0,-15.752],[22.317,0,-42],[[566/2.048,650/2.048],[686/2.048,766/2.048]],16.305)
 return r
ini=[24,1.32,-54,3.06,.169,.005,437,-13,1.45,-51,2.266,.105,.005,531,-3.056,1.555,-45,2.643,.063,.008,581,
    28,3.19,3.3,1.712,7.519,3.406,17.747,3.006,1.95,4.555,2.273,0,-8,1.328,5.81]
if __name__=='__main__':
 v=fit(evaluate,ini)
 print('camera poses (D, T, U), then height and window parameters, width/height of goal, goal offset, shift x/z, fence')
 for q in place(v):
    print(np.round(proj(np.array([[1.59,14.025,28.63],[-5.196,17.798,28.811],[1.957,17.085,41.25],[53.33,0,17.282],[9.956,0,17.33],[14.382,v[-1],12.86]]),q),1))

