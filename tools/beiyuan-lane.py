# South track gate, two flanking buildings and the gym lane.
# N camera in beiyuan-back.py, G/P/Q/R from the public 2026 visit.
import runpy,os
s=runpy.run_path(os.path.join(os.path.dirname(__file__),'beiyuan-solve.py'))
np,fit,assess,pref,proj,unproj,local,edge=[s[k] for k in ('np','fit','assess','pref','proj','unproj','local','edge')]
N=np.array([-77.41167,1.56794,-20.27317,2.3756,.04044,.00222,1753.4481,480.93573,258.15659])
# Recover in the cropped image, including the principal-point correction.
s0=[-52.2,39.3,9.1,16.2,6.32,.042,-61.4,34.1,3.82,.079,-55.1,34.4,4.78,3.72,-54.49,-59.31,-60.89,93.3]
P=[-56.3,1.6,66.34,.13,.055,0,452,255.5,454.5]
Q=[-56.23,1.6,86,.12,-.015,0,459,255.5,454.5]
R=[-54.37,1.51,96,-.095,-.066,0,452,255.5,454.5]
def res(V,report=False):
 p,q,t=V[18:].reshape(-1,9)
 X,Z,W,L,H,A,U,D,J,F,gx,gz,gw,gh,re,rw,bx,bz=V[:18]
 B=local(X,Z,A)
 C=local(U,D,F)
 M=local(gx,gz,.106)
 r=[]
 pref(r,V,{0:(-53.3,2.1),1:(38.8,1.6),2:(9.224,1.28),3:(16.1,2.14),4:(6.3,.62),5:(.03,.041),6:(-62.921,1.67),7:(33.48,1.49),8:(3.84,.67),9:(.079,.019),
   10:(-55.364,2.64),11:(32.93,1.28),12:(5.379,1.04),13:(3.78,.7),14:(-53.92,1.4),15:(-59.28,1.46),16:(-59.057,2.13),17:(87.,7.24)})
 for c in [p,q,t]:
    pref(r,c,{1:(1.62,.139),5:(0,.018),6:(456,24),7:(255.5,5.5),8:(454.5,6.8)})
    r.extend([(c[6]-p[6])/15.38,(c[1]-p[1])/.164])
 pref(r,p,{0:(-56.3,1.38),2:(64.31,4.84)})
 pref(r,q,{0:(-56.11,1.53),2:(86.5,4.85)})
 pref(r,t,{0:(-55.7,1.63),2:(96.12,2.4)})
 r.append((re-rw-5.45)/.77)
 r.append((X-re-2.16)/1.)
 r.append((rw-U-.86)/.63)
 # Roofing, white western wall, northern entrance.
 assess(r,N,[B(W,H),B(0,H),B(0,H,L)],[[931,205],[1152,190],[1328,211]],3.26)
 assess(r,N,[C(0,J),C(-4.612,J+.65)],[[1378,229],[1576,198]],7.56)
 # Outer edges in N: crop pixel origin (1230,1086) at 0.59.
 assess(r,N,[M(gw*.5,gh),M(-gw*.5,gh)],[[1111,240],[1324,234]],3.
 )
 assess(r,N,[M(gw*.5,.06),M(-gw*.5,.06)],[[1111,378],[1324,378]],6.2)
 # P, entering the square, and Q from beside the stair.
 assess(r,p,[B(0,H,L),B(0,H),B(0,.088,L),B(0,.088)],[[389,242],[316,346],[391,536],[315,518]],4.4)
 assess(r,q,[B(0,H,L),B(0,H),B(0,.073,L)],[[220,375],[199,408],[220,468]],4.1)
 edge(r,q,B(W,H,L),B(0,H,L),[[257,375],[336,372]],3.89)
 edge(r,t,B(0,H,L),B(W,H,L),[[337,357],[405,354]],4.67)
 assess(r,t,[B(0,H,L),B(0,H)],[[332,357],[312,391]],8.33)
 # The gate and the fixed mesh. Crossbar could extend beyond the opening.
 for cam,uv,sg in [(p,[[116,421],[243,421],[116,509],[243,510]],4.1),(q,[[122,431],[173,430],[122,467],[173,467]],4.1),(t,[[249,411],[294,411],[249,445],[294,445]],3.6)]:
   assess(r,cam,[M(-gw*.5,gh),M(gw*.5,gh),M(-gw*.5,.08),M(gw*.5,.08)],uv,sg)
 # Kerb paint. Fit a line along the OSM side road, allowing local offsets.
 def curb(v,cam,uv):edge(r,cam,[v,.06,36.16],[v+2.971,.06,102.75],uv,4.11)
 curb(re,p,[[241,521],[487,822]])
 curb(rw,p,[[0,572],[105,525]])
 curb(re,q,[[179,470],[394,889]])
 curb(rw,q,[[12,502],[116,470]])
 curb(re,t,[[298,449],[311,572]])
 curb(rw,t,[[57,507],[242,449]])
 # Low east wall of the western strip.
 for cam,points in [(p,[[5,356],[108,421]]),(q,[[4,389],[121,431]]),(t,[[50,343],[248,413]])]:
   edge(r,cam,C(0,J),C(0,J,82),points,6.23)
 assess(r,p,[C(0,J),C(0,.1)],[[107,423],[104,519]],4.8)
 assess(r,t,[[bx,J,bz],[bx,.046,bz]],[[50,343],[50,495]],6.98)
 r.append((C(0,0,bz-D)[0]-bx)/.55)
 if report:print(np.round(r,2))
 return r
if __name__=='__main__':
 v=fit(res,np.array(s0+P+Q+R))
 if os.environ.get('DETAIL'):res(v,True)
 for c,pts in zip(v[18:].reshape((-1,9)),[[(313,526),(348,576),(465,645),(261,557),(273,524),(267,517),(102,522)],[(246,516),(211,489),(251,487),(287,487),(322,515),(404,534),(59,485)],[(170,473),(335,480),(456,502),(416,479),(291,460),(119,538)]]):
   print(np.round([*c[:4],-c[4],360/np.pi*np.arctan(454.5/c[6])],5))
   print([tuple(np.round(unproj(uv,c,1,.083)[[0,2]],3).tolist()) for uv in pts])

