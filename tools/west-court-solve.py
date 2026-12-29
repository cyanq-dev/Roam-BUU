"""02 C facade and courtyard. OSM 1294957977 wall positions and the
published height of the connected second phase. Compare two independent
views, a May 2023 BUU open day and a fall 2026 campus walk. The walk pan
is a single viewpoint for depth, regardless of the number of frames used.
Reference sizes and sources in docs/复原依据.md.
Partial occlusion, image stabilization, an inherited height datum and
resampling limit precision. Never treat the three frames of the same
pan as a triangulated depth. The other anchor is the May 2023 photograph. Units are local metres.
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

# North face of the west wing: seen from the lawn, along the gallery
# below the canopies. Outer corners in 2023 are partly occluded.
def west(u,y):return [-163.34+.00847*u,y,117.41+u]
def lib(r,v):
 pref(r,v,{0:(-268,7.5),1:(1.625,.159),2:(115,18),3:(1.63,.36),5:(0,.016),6:(925,170),7:(419,7),8:(744,8)})
 assess(r,v,[west(x,y) for x,y in [
    (-27.155,6.554),(-27.155,21.071),(27.155,6.554),(27.155,21.071),
    (-23.572,25.394),(-13.411,25.394),(-13.411,21.071),
    (-17.351,19.632),(-14.139,13.804),(-6.994,13.804),(.225,19.632),(.225,13.804),(6.882,19.612),(13.224,7.222),
    (14.133,19.612),(17.277,13.804),(18.184,12.91),(21.274,7.222)]],[[108,683],[108,552],[562,685],[548,568],[141,508],[235,513],[235,555],[199,565],[226,616],[299,618],[351,569],[351,617],[405,573],[456,676],[462,576],[486,623],[492,633],[514,676]],3.8)
 return r
H=44.7
def W(x,y,z):return [x,y,z]
def fitwalk(v):
 a,b,c,d=v[0:9],v[9:18],v[18:27],v[27:36]
 N,S,F,E,U,X,Z,R,T,Q,I,J=v[36:48]
 L,FF,P,xa,za=v[73:78]
 e=v[48:57]
 rotCam=v[57:66]
 ns,nz,nw,nh,nb,j0,j1=v[66:73]
 r=[]
 pref(r,a,{0:(-204,23),1:(1.58,.4),2:(78.67,3.65),3:(-2.65,.28),4:(-.119,.21),5:(0,.045),6:(1440,313),7:(948,12),8:(559,14)})
 pref(r,v,{36:(137.54,2.61),37:(166,1.12),38:(-260.8,2.87),39:(-249.7,2.6),40:(-233,4.52),41:(-270,3.3),42:(117,4.64),43:(1.05,.485),44:(9.4,1.4),45:(10.42,1.02),46:(3.48,1.22),47:(1.49,.455)})
 for u in [b,c,d]:
    pref(r,u,{0:(-260,7.81),1:(1.563,.175),2:(100,10),5:(0,.027),6:(633,107),7:(267,5),8:(474,5)})
 for u in [c,d]:
    r.extend(((u[:3]-b[:3])/[.36,.27,.46]).tolist())
    r.append((u[6]-b[6])/16)
 # F=NE corner x, N=z, S=rear joint z
 pref(r,v,{73:(-283.88,1.73),74:(-261.11,3.29),75:(5.866,1.02),76:(-239.2,3.5),77:(166,3.3)})
 r.append((F-L-22.4)/1.93)
 r.append((FF-F)/.5)
 # Open-day photograph, crop from 4160x2773, resized 0.456
 assess(r,a,[[U,0,S],[U,Q,S],[E,0,S],[E,Q,S],[FF,0,S],[F,0,N],[L,0,N]],
     [[889,326],[890,178],[1027,326],[1025,182],[1223,328],[1493,333],[1768,334]],[[3,6],[3,3],[3,6],[3,3],[12,5],[12,6],[15,7]])
 edge(r,a,[F,0,N],[F,18,N],[[1515,104],[1506,193]],6)
 edge(r,a,[L,0,N],[L,18,N],[[1795,194],[1804,103]],6)
 edge(r,a,[F,8.6,N],[L,8.6,N],[[1516,190],[1789,198]],7)
 edge(r,a,[E,8.6,S],[F,8.6,S],[[1025,218],[1209,220]],6)
 # Pan 12.5 s
 assess(r,d,[[U,0,S],[U,Q,S],[E,0,S],[E,Q,S],[FF,0,S],[xa,H,za],[xa,24.39,za]],[[272,527],[273,441],[359,527],[359,439],[482,529],[422,182],[421,337]],[[2.1,3.6],[2.1,3.2],[2.1,3.6],[2.1,3.2],[4,4],[11,9],[11,7]])
 # Pan 13.1s and 14s, frontal edges and slab corner.
 for j,u in enumerate([b,c]):
    pts=[[F,0,N],[L,0,N-.455],[F,H,N],[L,H,N-.455],[FF,.35,S],[F,H,S],[xa,H,za],[xa,24.39,za],[E,0,S]]
    pix=[[[226,627],[490,622],[228,92],[456,129],[183,617],[202,230],[135,283],[131,427],[120,617]],
       [[143,716],[413,712],[160,182],[373,234],[95,704],[131,311],[61,357],[45,500],[24,704]]][j]
    assess(r,u,pts,pix,[[3,3.6],[3.8,4.1],[2.8,2.9],[2.7,2.7],[6,4],[11,14],[7,5],[7,4],[8,5]])
    ped=[[X+I,0,Z-J],[X-I,0,Z-J],[X+I,R,Z-J],[X-I,R,Z-J]]
    tab=[[[278,639],[388,636],[274,614],[386,611]],[[192,728],[305,724],[189,703],[306,700]]][j]
    assess(r,u,ped,tab,[[4,3.1]]*4)
    assess(r,u,[[X+P,T,Z],[X,1.172,Z]],[[200,488],[333,612]] if not j else [[115,568],[250,700]],[[11,3.7],[7,3.1]])
 # Visible tip and curved back seen on opposite sides of the campus garden.
 assess(r,a,[[X+P,T,Z]],[[1797,192]],[[12,7]])
 lib(r,e)
 for zi,y in [(e,[[567,470],[657,424],[567,589],[661,561],[664,700]]),(rotCam,[[17,308],[77,286],[17,387],[78,381],[78,466]])]:
    assess(r,zi,[[-106.4,H,165.65],[-132.4,H,165.76],[-106.4,24.38,165.65],[-132.4,24.38,165.76],[-132.4,0,165.76]],y,[[11,7],[11,7],[11,7],[11,7],[16,18]] )
 pref(r,rotCam,{5:(0,.026),7:(267,8),8:(474,8)})
 scaled=np.array([e[0],e[1],e[2],0,0,0,e[6]*534/838,0,0])
 for j,u in enumerate([d,rotCam]):
    r.extend(((u[[0,1,2,6]]-scaled[[0,1,2,6]])/[.28,.18,.28,20]).tolist())
 pref(r,v,{66:(-257.12,1.19),67:(101,14),68:(9.5,1.62),69:(2.05,.31),70:(.173,.074),71:(-192,4),72:(-153,5)})
 assess(r,e,[[ns,nh,nz+nw*.454],[ns,nb,nz+nw/2],[ns,nh,nz-nw*.454],[ns,(nh+nb)*.51,nz+nw*.294],[ns,(nh+nb)*.51,nz-nw*.284]],[[784,697],[832,853],[-70,692],[682,774],[142,792]],[[4,4],[4,4],[27,6],[9,13],[17,12]])
 assess(r,rotCam,[[ns,nh,nz+nw*.454],[ns,nb,nz+nw/2]],[[143,461],[169,555]],4)
 assess(r,rotCam,[[j1,H,166],[j0,H,166],[j1,24.38,166],[j0,24.38,166],[j1,0,166],[j0,0,166]],[[132,267],[282,214],[132,345],[283,318],[184,487],[310,489]],[[7,8],[8,7],[8,8],[8,8],[42,12],[35,12]])
 # Manhole visible between the camera and the courtyard.
 xa1,ya1=unproj([464,664],rotCam)[[0,2]]
 xa2,ya2=unproj([143,704],d)[[0,2]]
 r.extend([(xa1-xa2)/.176,(ya1-ya2)/.176])
 # Nearby light wells and grass lights at the open day, off the facade plane.
 assess(r,a,[[-219.12,0,95.27],[-236.45,0,95.27]],[[618,400],[1620,381]],[[108,31],[135,28]])
 # The treads are three risers above the path by the side entrance.
 assess(r,a,[[F,.5,N+(S-N)*.469]],[[1347,323]],[[26,11]])
 return r
q=fit(fitwalk,[-203,1.6,78,-2.65,-.17,0,1400,948,559,-265.1,1.68,98,-2.93,.21,.005,632,267,474,-263,1.68,95,-2.795,.315,.019,632,267,474,-263,1.68,95,2.91,.058,.01,631,267,474,134.5,166,-260.8,-249.7,-233,-269,124,1.15,8.134,10.975,3.4,1.9,-265,1.7,94,1.88,-.017,.011,901,419,744,-265,1.7,94,2.346,.007,.004,624,267,474,-257,97,9,1.91,.16,-190,-154,-284,-261.1,6.633,-240,166],0)
r=np.array(fitwalk(q));print('largest normalized residuals',[(k,round(float(v),1)) for k,v in enumerate(r) if abs(v)>3.5])
print("door",unproj([1344,323],q[:9],0,q[38]).round(2))
print('east plinth',unproj([144,704],q[27:36],1,0).round(2))
print('rel',q[36:48].round(2),q[66:].round(2))
for k in [0,9,18,27,48,57]:
 x=q[k:k+9];print('Angle',k,np.arctan(([559,474,474,474,745,474][[0,9,18,27,48,57].index(k)])/x[6])*360/np.pi)
for pix in [[115,567],[250,623],[290,674],[234,702],[195,725],[218,583]]:
 print(pix,unproj(pix,q[18:27],2,q[42]).round(2))


# The west tower does not rise directly from the west portal. Check a
# pair of independent elevations against the two adjacent frames before
# using the median offsets. Untied corners remain estimates.
for v,pts in [(q[27:36],[(96,212),(288,189),(422,182),(97,350),(289,340),(419,339)]),
              (q[57:66],[(382,180),(281,215),(132,267),(382,310),(281,314),(132,345)])]:
 for i,pt in enumerate(pts):
    print('upper',pt,unproj(pt,v,1,44.7 if i<3 else 24.38).round(2),
                     'at reference facade',unproj(pt,v,2,166).round(2))
for pt in [(291,296),(421,289),(359,385),(273,391),(310,318),(409,332),(410,354),(317,412),(356,420)]:
 print('high panels',pt,unproj(pt,q[27:36],2,q[77]).round(2))
for pt in [(323,546),(371,547),(418,548)]:
 print('bollards',pt,unproj(pt,q[27:36]).round(2))

