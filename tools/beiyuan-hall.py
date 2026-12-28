# Indoor coordinate system independent of the disputed footprint/roof.
# U, S = 2026-01-09 stage audience photographs, F = college homepage
# (autumn 2026). Rear geometry visible in May event K. Interior scale uses
# room furniture and door-size priors. These are not absolute dimensions.
import runpy,os
s=runpy.run_path(os.path.join(os.path.dirname(__file__),'beiyuan-solve.py'))
np,fit,assess,pref,proj,unproj,local,edge=[s[k] for k in ('np','fit','assess','pref','proj','unproj','local','edge')]
S=[-.199,1.997,10.64,-.017,.033,.002,588,400,266.5]
F=[-.06,1.941,11.094,-.019,.028,.0,406,300,200]
U=[.238,1.694,2.5,-3.117,.012,.0,355,400,266.5]
K=[.074,1.773,2.04,-3.142,.11,.0,631,450,300]
Y=[6.621,4.386,3.694,1.696,6.31,1.916,3.737,2.528,2.074,4.019,3.497,2.472,5.126,.183,.147,15.63,2.766,.416,.964,3.438,2.511,2.603,5.12,.82,5.83]
def res(V,diag=False):
 r=[]
 v,w,u,k=V[:36].reshape((-1,9))
 x,h,a,t,wide,sm,smt,side,sd,st,p1,p2,z1,dy,lip,L,re,rs,aisle,stage,ls,zs,X,table,pos=V[36:]
 pref(r,V[36:],{0:(6.54,.596),1:(4.324,.414),2:(3.817,.558),3:(1.683,.438),4:(6.423,.836),5:(1.948,.385),6:(3.687,.597),7:(2.653,.276),8:(2.059,.236),9:(3.93,.431),10:(3.574,.246),11:(2.437,.414),12:(4.718,.857),13:(.167,.017),14:(.163,.047),15:(15.586,.859),16:(2.844,.407),17:(.418,.26),18:(.987,.135),19:(3.663,.495),20:(2.487,.614),21:(2.633,.556),22:(5.322,.783),23:(.804,.083),24:(5.566,.761)})
 r.extend([(h-st-.374)/.25,(h-smt-.643)/.261,(h-p1-.711)/.143,(h-p2-1.063)/.414,(L-pos-9.365)/1.321,(pos-stage-1.392)/.493,(a-wide*.5-.611)/.46])
 for cam,base in [(v,S),(w,F),(u,U),(k,K)]:
    pref(r,cam,{0:(base[0],.67),1:(base[1],.361),2:(base[2],1.471),3:(base[3],.056),4:(base[4],.125),5:(0,.023),6:(base[6],base[6]*(.043 if base is S or base is U else .126)),7:(base[7],5.276),8:(base[8],6.773)})
 def coords(s):
    at=lambda m,y:[s*(a+(x-a)*m),y,t*m]
    F=(t*t+(x-a)**2)**.5
    q=side*.5/F
    return [[s*wide*.5,smt,0],[s*wide*.5,smt-sm,0],[s*a,h,0],[s*a,0,0],
       at(.5-q,st),at(.5+q,st),at(.5-q,st-sd),at(.5+q,st-sd),
       [s*ls,p1,zs],[s*ls,p1+.52,zs],[s*X*.61,p1+.149,z1],[s*X,h-.402,z1],
       at(.183,2.064),at(.311,2.064)]
 left,right=[coords(s) for s in [-1,1]]
 def img(cam,M,pts):
    for j,d,xy in pts:assess(r,cam,[M[j]],[xy],d)
 img(v,left,[(0,2,[232,171]),(1,2,[233,278]),(2,4,[219,130]),(3,8,[218,334]),(4,4,[183,118]),(5,4,[15,109]),(6,4,[184,240]),(7,4,[21,246]),(8,7,[227,125]),(10,7,[145,46]),(12,5,[179,237]),(13,5,[139,241])])
 img(v,right,[(0,2,[587,177]),(1,2,[585,282]),(2,4,[602,134]),(3,8,[592,336]),(4,4,[634,132]),(6,4,[635,246]),(8,7,[589,122]),(10,7,[682,48])])
 img(w,left,[(0,2,[188,151]),(1,2,[189,221]),(2,4,[177,116]),(3,6,[178,263]),(4,3,[154,120]),(5,3,[42,110]),(6,3,[155,196]),(7,3,[45,200]),(8,5,[198,118]),(10,6,[139,75]),(11,8,[65,74]),(12,4,[157,194]),(13,4,[120,196])])
 img(w,right,[(0,2,[426,151]),(1,2,[425,222]),(2,4,[434,117]),(3,6,[433,264]),(4,3,[463,119]),(5,3,[583,108]),(6,3,[463,196]),(7,3,[580,199]),(8,5,[417,118]),(10,6,[474,75]),(11,8,[577,73])])
 for c,pts in [(w,[[270,293],[329,293]]),(v,[[333,389],[486,389]])]:
    edge(r,c,[-x,0,stage],[x,0,stage],pts,5.062)
    if c is w:assess(r,c,[[-aisle/2,-lip,pos],[aisle/2,-lip,pos]],[[259,303],[322,303]],8.14)
 # Camera on stage, looking back at the audience.
 for c,pts in [(u,[[123,158],[678,155],[312,164],[509,162],[328,158],[498,155],[140,91],[682,91],[235,71],[585,71]]),
               (k,[[168,74],[732,76],[339,84],[565,86],[370,65],[523,68]])]:
    N=[]
    for d in [(x,L-re),(re,L),(ls,2*zs+z1),(X,z1),(X*.61,z1)]:
      j=len(N)//2
      height=[h,h,p1,h-.402,p1+.149][j]
      N.extend([[s*d[0],height,d[1]] for s in [1,-1]])
    assess(r,c,N[:len(pts)],pts,9.043)
 for c,pts in [(u,[[407,353],[489,356],[406,433],[489,431]]),(k,[[420,350],[482,350],[419,443],[486,442]])]:
    assess(r,c,[[s*aisle*.5,y,pos] for y in [table+dy-lip,dy-lip] for s in [1,-1]],pts,14.1)
 for j,z in enumerate([459,416,385,355,331,310,292]):
    edge(r,k,[-aisle*.5,dy*(j+1)-lip,pos+j*1.091],[aisle*.5,dy*(j+1)-lip,pos+j*1.091],[[449,z]],5.86)
 if diag:print(np.round(r,1))
 return r
if __name__=='__main__':
 from scipy.optimize import least_squares
 x=np.array(S+F+U+K+Y)
 lo=np.full(len(x),-np.inf)
 hi=np.full(len(x),np.inf)
 for j,m,b in [(0,5.1,7.386),(1,3.488,5.468),(13,.117,.193),(14,.107,.201),(15,12.788,17.425),(16,2.18,3.34),(18,.918,1.31),(19,2.837,4.836),(23,.693,.912),(24,4.15,6.426)]:
    lo[j+36]=m;hi[j+36]=b
 for j in [18,27]:
    lo[j+2]=.469;lo[j+1]=1.079;hi[j+1]=2.094
 v=least_squares(res,x,bounds=(lo,hi),x_scale='jac',loss='soft_l1',f_scale=2.25,max_nfev=500).x
 print(np.round(v,5))
 if os.environ.get('DETAIL'):res(v,True)
 for cam,height in zip(v[:36].reshape(-1,9),[533,400,533,600]):
    print('camera',np.round([*cam[:4],-cam[4],np.arctan(.5*height/cam[6])*360/np.pi],6))
