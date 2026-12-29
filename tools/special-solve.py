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
 par=least_squares(f,x,x_scale='jac',loss='soft_l1',f_scale=2.5,max_nfev=83)
 show(f,par.x,s)
 return par.x

# Survey of the two-storey south entrance, College of Special Education.
# A: 2026-09-06, Canon 5D Mark IV 24 mm. B: college photo gallery.
# C: admissions wide photo. W, V: 2022-03-09 Wikimedia views 43s and 56s.
# Work on the front plane, z towards the street and x increasing east.
# No plans available for the interior. A common scale is constrained
# by the clear west corner, street, GPS of both cameras, and main approach.
west=-49.3
yaw=.03721
def ground(x,z):
 return x*cos(yaw)-z*sin(yaw),x*sin(yaw)+z*cos(yaw)
def spatial(x,z):
 return -6+x*cos(yaw)+z*sin(yaw),95.34-x*sin(yaw)+z*cos(yaw)
def cam4(v,c):
 return np.r_[v,c]
cx=[(450,300),(600,400),(532,315.5),(864,576),(400,267.5)]

# Window numbering from the top left, beginning at zero. Record
# cell centres as well as the visible glazing edges.
def objective(p):
 w,ox,h,ah,y7,step,wh,cl,clr,pdepth,top,roof,gate,inner,low,csx,csy,sw,gx,gz,gangle,gw,gh,slab,top2,side,hd,door,hh,hw=p[35:]
 A,B,C,W,V=[cam4(p[i*7:(i+1)*7],c) for i,c in enumerate(cx)]
 r=[]
 for v,f,ff,eye in [(A,600,12,1.26),(B,525,117,1.267),(C,512,133,1.354),(W,624,27,1.59),(V,422.222,19,1.59)]:
   pref(r,v,{6:(f,ff),1:(eye,.246),5:(0,.034)})
   r.append(max(0,.85-v[1])/.034)
 for v,x,z in [(W,-27.42,145.23),(V,-29.31,140.898)]:
   a,b=ground(x+6,z-95.34)
   pref(r,v,{0:(a,4.2),2:(b,5.76)})
 pref(r,p[35:],{0:(3.9,.3),1:(0,1.56),2:(25,3),3:(1.37,.481),4:(22.73,3.32),5:(3.38,.52),6:(2.06,.413),7:(.794,.057),
 8:(8.37,1.613),9:(9.36,1.24),10:(8.408,1.315),11:(.91,.27),12:(.983,.217),13:(.644,.277),14:(2.017,.76),
 15:(0,.474),16:(2.013,.57),17:(2.65,.569),18:(-17.53,4.48),19:(43.546,4.32),20:(.213,.126),21:(7.814,1.23),22:(4.65,1.17),23:(4.19,.97),
 24:(2.89,.643),25:(7.959,1.176),26:(9.94,1.065),27:(1.801,.63),28:(9.981,1.51),29:(12.839,1.06)})
 # front plane of the long classroom block
 r.append((ox-11*w-.07*w+43.376)/1.305)
 r.append((h-y7-wh/2-ah)/.101)
 r.append((y7-step*6-low)/.324)
 def u(i):return ox+(i-10.5)*w
 def points(v,j,i,pix,scale):
   obs=np.array(pix).reshape(-1,2)
   assess(r,v,[[u(i+k),y7-step*j,0] for k in range(len(obs))],obs,scale)
 def win(v,j,i,xy,s=3.3):
   assess(r,v,[[u(i)+sx*w*cl/2,y7-step*j+sy*wh/2,0] for sx,sy in [(-1,1),(1,1),(1,-1),(-1,-1)]],np.array(xy).reshape(4,2),s)
 def line(v,z,y,xy,s=3.1):
   edge(r,v,[-45,y,z],[32,y,z],np.array(xy).reshape(-1,2),s)
 def sign(v,xy,s=3.9):
   assess(r,v,[[ox+csx+(j-5.5)*sw,h+csy,-.227] for j in range(12)],np.array(xy).reshape(12,2),s)
 def porch(v,xy,s=3.9):
   left=clr/2+gate
   m=[[-left,top], [left,top],[-clr/2,top-roof],[clr/2,top-roof],[-left,0],[left,0]]
   xy=np.array(xy).reshape(-1,2)
   assess(r,v,[[x,y,pdepth] for x,y in m[:len(xy)]],xy,s)
 def exterior(v,xy,s=3.6):
   assess(r,v,[[-clr/2+inner,top-roof-.08,door],[clr/2-inner,top-roof-.08,door],[-clr/2+inner,0,door],[clr/2-inner,0,door]],np.array(xy).reshape(-1,2),s)
 points(A,0,6,[332,168,385,161,441,155,498,147,558,139,621,130,691,119,758,112],3.24)
 points(A,1,6,[329,218,382,211,437,204,496,197,556,189,623,182],3.14)
 points(A,2,6,[326,268,379,259,436,253,497,247,562,242,631,236],3.1)
 points(A,3,6,[321,322,375,315,435,310,498,306,566,301],3.1)
 points(A,4,7,[371,376,432,372],3.4)
 points(A,5,13,[811,426],6.31)
 win(A,0,10,[533,125,582,119,583,145,533,151])
 win(A,2,8,[413,245,461,240,459,266,413,272])
 win(A,3,10,[536,286,594,282,594,316,537,320])
 line(A,0,h,[325,136,472,116,670,89,800,68])
 sign(A,[369,106,405,102,441,96,481,89,517,84,554,78,596,70,637,65,683,58,728,50,779,46,825,36],5.6)
 porch(A,[472,343,712,332,500,368,685,357,472,553,732,551],5)
 exterior(A,[533,406,679,398,535,547,686,541],8.34)
 points(B,0,8,[382,322,442,333,502,341,563,349,615,353,667,362,714,369,763,374,808,380],3.3)
 points(B,1,8,[377,373,433,380,504,385,558,391],4.93)
 points(B,2,7,[292,412,362,415,427,422,491,427,557,431],4.19)
 points(B,3,8,[347,466,416,471,488,476],3.3)
 points(B,3,13,[677,495,736,499,786,505],4.63)
 win(B,0,8,[362,308,411,314,405,337,355,331])
 win(B,3,10,[463,460,519,467,515,497,460,492])
 line(B,0,h,[329,284,480,302,631,325,750,346,825,356],4.11)
 sign(B,[312,257,353,267,396,273,435,278,474,284,512,289,548,298,581,301,617,305,653,314,686,319,721,322],4.52)
 porch(B,[440,512,663,529,462,534,641,544,412,723,678,721])
 exterior(B,[458,579,576,582,448,710,590,708],6.2)
 points(C,0,6,[259,183,316,184,379,184,445,185,507,186,570,186,633,188,694,187,757,191],3.02)
 points(C,1,6,[248,239,310,238,375,237,442,238,506,239,571,240],3.14)
 points(C,2,6,[238,295,302,294,371,293,437,296,505,296,571,296],2.95)
 points(C,3,6,[222,355,293,355,363,354,435,354,504,356],2.95)
 points(C,4,6,[218,418,286,420,355,421],4.33)
 win(C,0,10,[482,171,533,171,533,201,481,201])
 win(C,3,9,[407,337,461,337,461,373,405,373])
 win(C,3,10,[477,338,531,338,531,374,476,374])
 line(C,0,h,[209,148,538,150,822,154])
 sign(C,[303,120,345,122,388,121,431,121,469,121,510,122,550,124,594,125,639,124,678,126,720,128,761,128])
 porch(C,[427,402,664,403,453,424,640,425,413,622,674,625])
 exterior(C,[471,470,608,472,462,610,614,610])
 points(W,0,0,[374,393,439,401,503,405,563,411,621,418,678,422,732,429,785,433,836,438,885,443],2.57)
 points(W,0,12,[1022,456,1065,461,1107,465,1148,470,1188,473,1226,475],2.72)
 points(W,1,0,[368,445,432,452,498,457,561,461,619,464,675,469,731,477,784,481,837,484],2.834)
 points(W,2,5,[674,521,731,525,785,528],3.256)
 win(W,0,0,[351,376,402,382,399,410,346,407])
 win(W,0,8,[815,424,856,428,856,451,815,448])
 win(W,0,12,[1005,444,1039,448,1041,469,1005,466])
 line(W,0,h,[341,354,555,377,833,403,1111,438,1295,454],3.2)
 sign(W,[763,373,799,379,834,380,871,386,901,389,929,393,963,398,991,402,1024,405,1053,407,1082,411,1110,414])
 points(V,0,0,[75,146,119,151,160,154,199,158,237,162,272,165,307,169,340,173,371,175,403,179,432,181,461,184,488,187,514,189,540,192,565,194,588,197,610,200],1.393)
 points(V,1,0,[70,179,115,182,156,186,197,191,235,193,270,197,307,199,339,202,370,205],1.743)
 line(V,0,h,[52,120,212,136,373,152,522,168,666,183],1.88)
 sign(V,[325,134,349,137,370,140,392,142,412,145,430,147,452,150,469,153,488,156,506,157,523,159,539,161],1.663)
 for v,corner,s in [(W,[[341,354]],3.783),(V,[[52,120]],1.828)]:assess(r,v,[[ox-11*w-.07*w,h,0]],corner,s)
 # Black stone entrance gate. Clock the 2022 wall separately from
 # the detailed OSM footprint. No building is referenced to fence posts.
 def g(t,y,z=0):
   return gx+cos(gangle)*t+sin(gangle)*z,y,gz-sin(gangle)*t+cos(gangle)*z
 def portal(v,pix,s=4):
   m=gw*.5
   trip=[g(-m,top2),g(-m,0),g(m,0),g(m,gh),g(m+side,top2),g(m+side,0)]
   assess(r,v,trip[:6],np.array(pix[:12]).reshape(6,2),s)
   if len(pix)>12:edge(r,v,g(m,1.51),g(-m,1.51),np.array(pix[12:]).reshape(-1,2),s*2.)
 portal(W,[518,657,501,853,970,833,954,538,1305,665,1329,814,560,747,931,740],6.33)
 portal(V,[236,316,228,431,491,413,480,244,676,315,689,401,238,369,467,364],3.457)
 r.append((slab-3.9)/1.44)
 # Assembly hall high parapet on the left. Fit the bottom of the handrail
 # where it follows the surveyed curved perimeter. Allow for overhang.
 def circle(v,xy,s):
   a=np.linspace(-np.pi/2,np.pi/2,181)
   curve=proj(np.column_stack([-30.92+hw*np.sin(a),hh+0*a,16.33+hd*np.cos(a)]),v)
   for q in xy:
     r.append(np.min(np.linalg.norm(curve-q,axis=1))/s)
 circle(W,[[75,462],[215,449],[385,465],[579,509],[673,549],[698,580]],17.)
 circle(V,[[12,187],[133,196],[222,219],[276,246],[296,267]],7.652)
 return r
x=[-7.42,1.247,34,.06,.31,0,600,
   3.747,1.23,30,-.267,.466,0,488,
  -.356,1.49,29,-.016,.47,0,483,
 -23.7,1.582,51,.264,.287,0,624,
 -26.9,1.6,48,.264,.266,0,421,
 3.91,.12,26.76,1.246,24.46,3.583,1.916,.797,8.35,9.45,8.24,.882,.973,.857,2.857,.14,1.688,2.66,
 -17.3,42.2,.199,8.42,4.97,4.18,2.958,7.13,11.6,1.24,9.98,12.469]
if __name__=='__main__':
 p=fit(objective,x)
 r=np.array(objective(p))
 print(len(r),np.where(abs(r)>3.1)[0],r[abs(r)>3.1].round(2))
 print('cameras',[(spatial(p[i],p[i+2]),p[i+3]-yaw) for i in range(0,35,7)])
 print('gate',spatial(p[53],p[54]),p[55]+yaw)

# Foliage and occlusion make individual tree and lamp estimates less precise.
def objects(p):
 A,B,C,W,V=[cam4(p[i*7:(i+1)*7],c) for i,c in enumerate(cx)]
 def locate(x,z,h,s,d):
   def loss(a):
     x0,z0,ht=a
     r=[(x0-x)/s,(z0-z)/s,(ht-h)/(.42 if h<4 else 3.)]
     for v,px,py,px2,py2,k in d:
        b,t=proj(np.asarray([[x0,0,z0],[x0,ht,z0]]),v)
        r.append((b[0]-px)/k)
        if py:r.append((b[1]-py)/k)
        if px2:r.append((t[0]-px2)/k)
        if py2:r.append((t[1]-py2)/k)
     return r
   a=fit(loss,[x,z,h])
   print('world',np.round(spatial(a[0],a[1]),3))
 locate(-9,9,3.12,3,[(A,418,0,414,470,5),(B,293,716,300,637,7),(C,292,609,None,None,10)])
 locate(9,9,3.12,3,[(A,873,557,857,455,4),(B,776,718,763,631,5),(C,799,623,786,524,4)])
 locate(-9,15,3.12,3,[(A,59,580,86,381,18),(B,216,744,245,621,8),(C,234,624,249,513,7)])
 locate(9,15,3.12,3,[(B,860,730,837,622,7),(C,868,632,846,511,8)])
 locate(-11.326,11,17.544,3.1,[(A,191,545,211,90,24),(B,166,711,193,202,35),(C,165,611,188,85,24),(W,864,789,959,420,60)])
 locate(-11.3,20.1,16.72,3.1,[(A,18,532,65,None,24),(W,727,774,768,525,35)])
 locate(14.4,10.4,16.8,3.4,[(B,964,703,905,255,41),(C,913,610,825,31,44),(W,1312,765,1266,465,63)])
 locate(14.7,18.8,17,3.35,[(B,1071,710,None,None,47),(C,1027,606,None,45,57),(W,1377,737,1290,447,110)])
if __name__=='__main__':
 objects(p)

