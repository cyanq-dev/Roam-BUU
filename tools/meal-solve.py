"""Projection of the SW entrance of the south canteen, for visual checks.
Units are inferred. The roof bay occupies about .16 of the OSM south wall.
The scale references 6.96 m from that ratio. Height values are sensitive
to the roof registration and lens distortion. Do not use this as a survey.
Photo from p.11 of the 2027 guide, shown at 590 x 787. Uses numpy and scipy.
"""
import numpy as np
from scipy.optimize import least_squares
from math import sin,cos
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

# southwest corner of south refectory, in p11 of BUU 2027 graduate exam notice
# Width from coloured corner group ~17% of south wall, free top of wall
def err(v):
 x,y,z,a,b,c,f,cx,cy,w,ht,band,upper,p1,p2,p3,p4,dep,ax,hi,lo=v
 def P(dx,dy,dz=0):return [dx,dy,dz]
 pts=[
  [P(0,ht),(116,18)],[P(w,ht),(323,113)],
  [P(w,upper),(323,147)],
  [P(0,band),(97,113)],[P(w,band),(326,192)],
  [P(w,p2),(328,313)],[P(0,p2),(68,247)],
  [P(0,p3),(52,348)],[P(w,p3),(331,396)],
  [P(0,p4),(46,398)],[P(w,p4),(332,451)],
  [P(0,0),(3,698)],[P(w,0),(319,690)],
  [P(ax,0,dep),(133,719)],[P(ax,hi,dep),(149,529)],
  [P(ax+2.69,0,dep),(273,699)],[P(ax+2.69,hi,dep),(287,538)],
  [P(ax,lo,dep),(136,599)],[P(ax+1.731,lo,dep),(223,602)]]
 d=np.array([q for _,q in pts])
 dd=(proj(np.array([q for q,_ in pts]),v)-d)/np.array([(3,3)]*6+[(4,4),(8,7),(2,2),(8,7),(3,3),(18,16),(8,7)]+[(3,2)]*6)
 return np.r_[dd.ravel(),(v-start)/[6,.256,5,.9,.3,.01,174,9,9,.175,2.7,3,2.5,100,2,3,2,.497,1,.53,.213]]
start=np.array([-3,1.62,10,.532,.281,.0,600,295,393.5,6.96,16,13.5,15.44,10,8.8,7.2,5.4,1.72,2.329,3.716,2.309])
r=least_squares(err,start,loss='soft_l1')
V=r.x
print('camera',V.round(2),'median',np.median(abs(r.fun)))
for dep in [0,2.56]:
 print('offset',dep)
 for uv in [(342,681),(404,692),(405,659),(490,583),(548,548),(551,455),(486,462),(482,450),(462,249),(569,289),(329,323),(450,229)]:
  print(uv,unproj(uv,V,2,dep).round(2))
