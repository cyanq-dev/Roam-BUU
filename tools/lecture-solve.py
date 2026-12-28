"""Repeat the single-view check for north campus 7A (numpy + scipy).

Photo https://www.buu.edu.cn/picture/0/2609021618313255139.jpg
Photo date 2026-03-23. Image coordinates below are on the unmodified
5997 x 4000 picture fitted into a 1510 x 1010 viewport with centre padding.
Extracted features are the projected levels of the window strips and poles.
The optimizer derives a facade-relative camera and height in window units.

The first scale estimate used the full way. The graduate school plan shows nine bays
and a transverse end, width 10.576 classroom modules. The building length
is the southern edge of OpenStreetMap way 1294957986 in the local grid.
Two window groups per classroom, level ground. There are no calibrated
intrinsics or as-built dimensions. Fitting errors in pixels are not accuracy
estimates in metres. Do not use the result as a surveyed building height.

Source plan p.4 https://graduate.buu.edu.cn/module/download/downfile.jsp?classid=0&filename=c1b41bbaaf764f7ab3fb9016d974d13f.pdf
Running this file prints the parameters only. The game works without Python.
"""
import numpy as np
from scipy.optimize import least_squares
from math import cos,sin
pixels=[[30,188,221,262,297,332,367,402,437],[68,177,213,253,289,325,361,397,434,470],[110,164,200,243,280,317,355,392,430],[155,150,188,232,270,309,348,386,426,465,504],[203,135,174,220,260,300,341,380,421,461,503],[255,119,159,207,249,290,332,374,415,458],[312,101,143,193,237,279,323,366,411,454,498],[373,82,125,177,224,268,314,359,405,450,497],[441,60,107,160,208,255,302,350,397],[516,37,83,141,192,241,291,341,391],[598,12,61,121,174,225,278,330,383,437],[688,None,35,98,155,208,264,318,374,430,485],[788,None,6,74,132,189,248,305,366,422],[901,None,None,46,109,168,229,292,354,416],[1026,None,None,14,81,145,211,276,341,409],[1167,None,None,None,50,118,188,258,328],[1322,None,None,None,15,89,164]]
cx,cy=755,505
f=1510*33/36
def rotation(a,b,c):
 R=np.array([cos(a),0,sin(a)])
 D=np.array([sin(a)*sin(b),-cos(b),-cos(a)*sin(b)])
 Z=np.array([sin(a)*cos(b),sin(b),-cos(a)*cos(b)])
 return np.stack([R*cos(c)+D*sin(c),-R*sin(c)+D*cos(c),Z])
def unproj(x,y,arg,ground=False):
 rot=rotation(*arg[3:6])
 v=np.array([(x-cx)/f,(y-cy)/f,1])@rot
 i=1 if ground else 2
 return -v*arg[i]/v[i]+np.array(arg[:3])
def err(arg):
 x,y,z,a,b,c,dy,hw,top,bottom=arg
 q=rotation(a,b,c)
 e=[]
 for j,vals in enumerate(pixels):
  for i,v in enumerate(vals[1:]):
   if v is None:continue
   w=unproj(vals[0],v,arg)
   expected=y+(bottom-(i//2))*dy+hw*((0.478 if i<2 else .5) if i%2==0 else -.5)
   dist=(q@(w-np.array([x,y,z])))[2]
   e.append((w[1]-expected)*f/dist)
  # At row 4 the line of measured bay centers has the smallest uncertainty
  u=unproj(vals[0],vals[7] if len(vals)>7 else 235,arg)
  e.append((u[0]-(j-1))*42)
 for u,v in [(13,146),(147,99),(346,25)]:
  e.append((unproj(u,v,arg)[1]-top)*70)
 for u,v in [(926,786),(1010,800),(1344,834)]:
  e.append(unproj(u,v,arg)[1]*68)
 # Vertical drainpipe positions in image above and below mid height
 for u,v,k,l in [(134,129,128,473),(345,65,333,546),(838,2,830,431),(1390,4,1397,657)]:
  e.append((unproj(u,v,arg)[0]-unproj(k,l,arg)[0])*48)
 return np.array(e)
start=[17.3,1.77,8.15,-.94,.03,.0,.92,.48,7,4.7]
# origin at centre of first full bay (u ~ 68). Solve fractional floor index too.

r=least_squares(err,start,loss="soft_l1",f_scale=1.)
print(r.x,'median',np.median(np.abs(r.fun)), 'RMS',np.std(r.fun))
print('plan-only estimate, superseded by the joint check:', 92.90867473/10.576/2*r.x[8])
# The 2023 wide view sees 06, 07A and part of the 09 stair simultaneously.
# These are the joint unit scale and first full bay from science-solve.py.
sc=3.9165156823641007
def site(v):
 return np.array([-65.02170133848492+v[0]*sc,v[1]*sc,98.30+v[2]*sc])

print('roof',round(sc*r.x[8],2),'camera',site(r.x),'window height',round(r.x[7]*sc,2))
print('Ground intersections of visible features (local X/Z, before rotation)')
features=[(105,828,.50),(264,867,.50),(481,925,.50),(767,994,.50),
          (158,984,.50),(0,944,.50),(1316,954,0),(1424,849,0),(978,800,0),
          (1245,826,0),(490,835,0)]
for u,v,y in features:
 cam=site(r.x)
 p=site(unproj(u,v,r.x,True))
 p=p+(cam-p)*y/cam[1]
 print(u,v,np.round(p[[0,2]],2))

