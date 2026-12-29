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
 par=least_squares(f,x,x_scale='jac',loss='linear',f_scale=2.5,max_nfev=400)
 show(f,par.x,s)
 return par.x

# Compare the OSM boxes with CBMF b35+b37+b41 and court centres.
# Joint alignment in local coordinates. South elevation span 88.92 m via CBMF end wings.
# A: 2024-09-11 BUU Robotics, 16mm ILCE-9 1380x776.
# B: 2026-04-30 BUU Robotics, scaled 1000x750.
def courtValues(t):
 a=t[0:9]; b=t[9:18]; cx,cz,w,d,g,tau=t[18:24]
 def p(i,x,z,h=0):
  X=x*w/2+i*g; Z=z*d/2
  return [cx+cos(tau)*X-sin(tau)*Z,h,cz+sin(tau)*X+cos(tau)*Z]
 return a,b,p
def courts(t):
 a,b,p=courtValues(t); r=[]
 pref(r,t,{6:(617,28),7:(690,6),8:(388,6),15:(745,120),16:(500,8),17:(375,9),18:(7.65,.69),19:(39.01,.61),20:(15,.41),21:(28,.65),22:(18.39,.57),23:(-.0025,.009)})
 # Outer boundary and centre lines, avoid turning an image trace into a
 # dimensioned sports plan. B uses the same two circles and stripes.
 for i,xy,z in [(0,[[644,425],[785,462],[203,439],[201,513],[501,452]],[[483,425],[732,459],[178,587],[529,506]]),(1,[[830,475],[1147,558],[199,540],[712,554]],[[191,448]])]:
  assess(r,a,[p(i,-1,-1),p(i,1,-1),p(i,-1,1)]+([p(i,1,1)] if i==0 else [])+[p(i,0,0)],xy,2.65)
  assess(r,b,([p(i,1,1),p(i,-1,1),p(i,1,-1)] if i==0 else [])+[p(i,0,0)],z,6.5 if i==0 else 2.7)
 edge(r,a,p(1,1,-1),p(1,1,1),[[1146,558],[561,775]],3.5)
 edge(r,a,p(1,-1,1),p(1,1,1),[[196,659],[192,773]],1.7)
 edge(r,a,p(1,-1,0),p(1,1,0),[[598,499],[747,571]],2.7)
 edge(r,a,p(0,-1,0),p(0,1,0),[[462,432],[556,482]],2)
 edge(r,b,p(0,1,1),p(0,1,-1),[[483,425],[364,479],[228,549]],3)
 edge(r,b,p(0,-1,0),p(0,1,0),[[376,479],[647,527]],3)
 edge(r,b,p(0,1,-1),p(0,-1,-1),[[240,609],[329,632]],22)
 edge(r,b,p(1,-1,1),p(1,-1,-1),[[434,416],[315,468],[124,555]],2)
 edge(r,b,p(1,-1,0),p(1,1,0),[[86,430],[318,468]],2)
 # B foreground: backboard, centre of hoop and fence line
 assess(r,b,[p(0,0,-1+2*1.2/t[21],3.425)],[[391,522]],7)
 assess(r,b,[p(0,0,1-2*1.2/t[21],3.425)],[[604,385]],5)
 # Key painted free-throw lines and corner of the key
 for i,k,h,uv in [(0,1,1,(351,471)),(0,-1,1,(332,451)),(1,1,1,(494,637)),(1,-1,1,(436,568)),(1,-1,-1,(831,509)),(0,-1,-1,(610,438))]:
  assess(r,a,[p(i,k*4.9/t[20],h*(1-2*5.8/t[21]))],[uv],4)
 assess(r,b,[p(0,1*4.9/t[20],-1+2*5.8/t[21]),p(0,-4.9/t[20],-1+2*5.8/t[21])],[[389,564],[519,590]],4)
 for v,uv in [(a,[(707,258),(695,775)]),(a,[(1111,310),(1065,719)]),(a,[(1259,333),(1218,628)]),(b,[(155,271),(155,394)]),(b,[(221,304),(224,385)])]:
  # vertical line vanishing point
  X=unproj(uv[1],v);edge(r,v,X,X+[0,6,0],[uv[0]],3.)
 return r
t0=[41,7.4,58,-.91,-.225,0,614,690,388,-6,9,11,2.72,-.31,0,745,500,375,7.8,38.6,15,28,18.45,.0117]
def check(t):
 a,b,p=courtValues(t)
 for v in [a,b]:
  print('A' if v is a else 'B')
  for i in [0,1]:
   print(np.round(proj(np.array([p(i,-1,-1),p(i,1,-1),p(i,-1,1),p(i,1,1),p(i,0,0)]),v),1))
 for v,pts in [(a,[(749,427),(886,451),(1299,539),(1284,583),(1310,596),(953,489),(203,513),(200,540),(708,507),(350,423),(557,419)]),(b,[(326,467),(433,417),(124,557),(838,685),(246,342)])]:
  print('ground',np.round([unproj(p0,v) for p0 in pts],2))
 print('face',np.round([unproj(p0,a,2,9) for p0 in [(622,194),(680,179),(835,138),(1044,84),(1379,0),(762,360),(872,378),(631,345)]],2))
 print('dorm',np.round([unproj(p0,b,2,76.4) for p0 in [(367,192),(780,207),(436,224),(499,302)]],2))

# C: 2025-03-13 from the sapling. D: 2023-11-16 from western courts.
# CBMF corner returns mirror both end wings. Roof setback and effective unit
# widths are estimated from the views, independently of the level heights.
def classroom(u,z=0,h=0):
 # Plane of the CBMF southern wings with fitted translation
 c,s=.999995,-.003127
 return np.array([Gx+u*c-z*s,h,Gz+u*s+z*c])
def common(t):
 global Gx,Gz
 Gx,Gz=t[53:55]
 a,b,p=courtValues(t)
 c,d=t[24:33],t[33:42]
 off,pitch,back,h,rise,high,mid,fins,tower,dorm=t[42:52]
 def W(k,j=0,z=0):return classroom(off+(k-10)*pitch+(-1 if k==0 else 1 if k==20 else 0)*t[52],-back+z,high-j*rise)
 def L(k,j=0,z=0):return classroom(-38.925+(k-1)*pitch,z,high-(j+1)*rise)
 return a,b,c,d,W,L
def cameraEval(t):
 a,b,c,d,W,L=common(t)
 off,pitch,back,h,rise,high,mid,fins,tower,dorm=t[42:52]
 r=courts(t)
 pref(r,t,{52:(.7,.48),53:(3.05,2.85),54:(10.89,1.21)})
 r.append((off+pitch*10+t[52]+1.93+fins-44.47)/.5)
 r.append((off-pitch*10-t[52]-1.93-fins+44.47)/.5)
 pref(r,c,{1:(1.55,.28),2:(59,3),7:(400,6),8:(266,6)})
 pref(r,d,{1:(1.65,.23),2:(42,8),6:(612,18),7:(500,5),8:(333,6)})
 pref(r,t,{42:(0,.83),43:(3.08,.15),44:(2.78,.42),45:(20,3.05),46:(4.1,.52),47:(18,.95),48:(4.75,.55),49:(11.08,.32),50:(19.66,2.4),51:(13.75,1.75),0:(43.78,1.3),2:(55.2,3.1),11:(7.1,2.4)})
 # A, window centres clicked at native 3000x1687, crop offset x=1180.
 def lower(points):return .46*(np.array(points)+[1180,0])
 for row,xy in [(0,[(208,473),(246,465),(281,457),(317,451),(354,443),(393,438),(437,429),(484,420),(533,411),(588,402),(647,391),(712,378),(781,366),(858,351),(944,334),(1037,318),(1141,298),(1258,278),(1391,252),(1543,223),(1766,181)]),(2,[(208,632),(246,631),(279,630),(314,629),None,(392,626),(431,625),(478,624),(528,623),(581,622),(641,620),(701,618),(771,617),(844,615),(928,613),(1016,610),(1119,607),(1234,605),(1359,603),(1501,598),(1714,591)]),(3,[(208,710),(246,711),(278,712),(313,712),None,None,(430,720),(474,722),(523,724),(578,729),(633,730),(696,733),(762,735),(838,739),None,None,None,(1215,761),(1344,768),(1479,775),(1685,788)])]:
  good=[j for j,x in enumerate(xy) if x!=None]
  assess(r,a,[W(j,row) for j in good],lower([xy[j] for j in good]),4.1 if row<3 else 5.5)
 for v,px,den in [(a,lower([(168,417),(738,269),(1332,112),(1820,-12)]),2.45),(c,[[52,32],[695,32]],2.55)]:
  edge(r,v,classroom(-30,-back+.73,h),classroom(30,-back+.73,h),px,den)
 assess(r,a,[classroom(-44.47+fins,-back+.73,h),classroom(-44.47,0,tower),classroom(-44.47+fins,0,tower)],lower([(168,417),(58,455),(151,432)]),3.9)
 assess(r,a,[classroom(44.47-fins,0),classroom(-44.47+fins,0)],lower([(1651,1182),(189,851)]),21)
 # Windows on the long span and left shoulder
 for j,(u0,um,u1) in enumerate([([84,67],[365,67],[662,68]),([84,109],[365,111],[662,113]),([84,151],[365,154],[662,158]),([84,195],[365,198],[662,202])]):
  assess(r,c,[W(0,j),W(10,j),W(20,j)],[u0,um,u1],3.)
 assess(r,c,[W(i) for i in range(1,20)],[[x,67] for x in [117,144,169,198,221,251,280,307,336,365,391,420,450,478,506,537,568,597,628]],2.55)
 assess(r,c,[classroom(-44.47+fins,-back+.73,h),classroom(44.47-fins,-back+.73,h),classroom(-44.47+fins,0,tower),classroom(44.47-fins,0,tower)],[[52,32],[695,32],[52,38],[697,38]],5.1)
 for j,xy in enumerate([[(410,78),(455,74),(503,69)],[(413,146),(457,141),(505,138)],[(415,218),(459,215),(505,211)]]):assess(r,d,[L(i,j) for i in range(3)],xy,2.8)
 for j,xy in [(2,[(582,148),(640,143),(691,137),(738,135),(792,131),(849,129)]),(3,[(584,216),(644,213),(693,207),(741,207),(793,202),(846,198)])]:assess(r,d,[W(i,j) for i in range(6)],xy,3.8)
 assess(r,d,[classroom(-44.47,0,mid+3*rise),classroom(-44.47+fins,0,mid+3*rise),classroom(-44.47,0),classroom(-44.47+fins,0)],[[367,34],[554,8],[381,338],[555,333]],6)
 assess(r,a,[classroom(-44.47,0,mid+3*rise),classroom(-44.47+fins,0,mid+3*rise)],lower([(55,512),(151,492)]),4.25)
 # opposite residential façade
 assess(r,b,[[38.31,dorm,76.448]],[[347,191]],23)
 edge(r,b,[38.31,dorm,76.448],[-31.7,dorm,76.292],[[526,195],[780,205]],3.5)
 return r
u=fit(courts,t0)
T=[*u,2,1.55,59,-.013,.203,0,510,400,266,-33,1.65,43,-.168,.053,0,612,500,333,0,2.76,2.38,22.2,4.1,18,4.75,10.35,20.8,14.25,.57,3.05,10.89]
t=fit(cameraEval,T,0)
errs=cameraEval(t);print("standardized residuals >2.5:",[(i,round(float(y),1)) for i,y in enumerate(errs) if abs(y)>2.5])
check(t)
def report(t):
 a,b,c,d,W,L=common(t)
 def xyuv(v,pts,key='',func=lambda x:x):
  print(key, np.round([unproj(func(p0),v) for p0 in pts],2)[:,[0,2]].tolist())
 def AO(p):
  return ([1180,530]+np.array(p))*.46
 for label,pts in [
 ('door',[(453,374),(545,400),(623,408),(756,452),(412,374),(785,456)]),
 ('retaining',[(122,318),(276,338),(755,456),(1628,639)]),
 ('trees',[(33,380),(377,371),(991,514),(1145,559),(1353,587),(1596,643)]),
 ('gate',[(121,378),(236,376),(547,458),(600,463),(683,487),(788,507),(1024,565),(1174,607),(1350,648)]),
 ('track',[(811,483),(811,499),(811,516),(1203,566),(1203,583),(1203,613),(1387,628)])]:
   xyuv(a,pts,label,AO)
 xyuv(a,[(1064,721),(1210,634),(1281,583),(1357,604),(1170,537),(525,418),(444,419),(348,422),(320,392),(492,393),(531,413)],'courts')
 xyuv(b,[(830,684),(800,736),(159,682),(300,705),(607,430),(480,413),(344,396),(239,379),(145,395),(2,415),(182,560)],'B')
 Axy=np.array([[0,300],[131,255],[270,279],[449,247],[758,302],[1611,396],[725,273],[1639,665]])
 for z in [11.4,14.5,15.2]:
  print(z, np.round([unproj(AO(u),a,2,z) for u in Axy],2)[:,:2])
 for x in [43.5,44.1,45.1]:
  print('wall',x, np.round([unproj(u,b,0,x) for u in [[0,251],[155,252],[250,253],[200,350],[246,349],[155,396],[2,418]]],2)[:,1:].tolist())
 for z in [61,59,57]:
  print('C-Z',z, np.round([unproj(u,c,2,z) for u in [[115,196],[184,140],[654,141],[634,124],[735,156]]],2)[:,:2].tolist())
report(t)

# E and F: 2025-03-13 looking in opposite directions along the south lanes.
a,b,c,d,W,L=common(t)
def EF(v):
 e,f=v[:9],v[9:18]
 tx,tz,sz,Fz,Fh,W,dw=v[18:]
 r=[]
 pref(r,e,{1:(1.55,.25),2:(59.51,.72),3:(1.57,.1),6:(494,64),7:(400,4),8:(300,5)})
 pref(r,f,{1:(1.55,.25),2:(59.51,.72),3:(-1.57,.1),6:(494,64),7:(400,4),8:(300,5)})
 pref(r,v,{18:(13.79,1.44),19:(56.91,.49),20:(59.1,.65),21:(55.64,.49),22:(2.58,.41),23:(1.22,.13),24:(9.24,.58)})
 r.extend([e[5]/.045,f[5]/.045])
 for V,xy,k,L,M in [(e,[(88,611),(102,388)],1,[[(350,417),(210,566)],[(383,408),(370,596)],[(413,413),(447,470)]],[[(343,414),(278,455),(180,502),(0,537)],[(3,209),(184,293),(274,328)]]),(f,[(601,562),(641,367)],-1,[[(334,364),(314,406)],[(353,364),(374,597)],[(375,364),(479,505)]],[[(390,366),(749,556)],[(387,333),(618,270),(798,224)]])]:
  assess(r,V,[[tx,0,tz]],[xy[0]],4.8)
  top=[tx,1.53,tz]
  edge(r,V,[tx,0,tz],top,[xy[1]],27)
  for l in range(3):edge(r,V,[V[0]+k*3,0,sz+k*(l-1)*W],[V[0]+k*19,0,sz+k*(l-1)*W],L[l],4.25)
  for y,pix in zip([0,Fh],M):edge(r,V,[V[0]+k*4,y,Fz],[V[0]+k*20,y,Fz],pix,11)
  X=7.264
  if k<0:assess(r,V,[[X,0,54.54]],[[665,488]],13)
 # crest of east wall, door lower, upper
 edge(r,e,[44.13,dw,38],[44.41,dw,69],[[12,227],[491,257]],13)
 edge(r,e,[44.13,0,38],[44.41,0,69],[[155,399],[408,410]],6.8)
 assess(r,e,[[44.41,dw,69.18]],[[503,261]],17.)
 edge(r,c,[8,Fh,Fz],[27,Fh,Fz],[[180,139],[630,143]],4)
 # main hoop with blue strut
 assess(r,c,[[7.265,3.379,51.819],[7.865,3.379,26.43]],[[207,174],[379,232]],33)
 return r
s=fit(EF,[10.55,1.6,59,1.57,0,0,472,400,300,17.2,1.6,59,-1.571,.1,0,472,400,300,13.5,56.86,59.5,55.73,2.6,1.22,9.21],1)
for V,px in [(s[:9],[(283,457),(268,445),(311,439),(324,427),(336,414),(178,502),(130,546)]),(s[9:18],[(432,407),(405,388),(396,378),(387,375),(722,536),(686,509)])]:
 print(np.round([unproj(q,V) for q in px],2)[:,[0,2]])
print('C', np.round([unproj(p,c,2,s[21]) for p in [[16,142],[186,138],[640,140],[525,206],[637,207]]],2)[:,:2])

