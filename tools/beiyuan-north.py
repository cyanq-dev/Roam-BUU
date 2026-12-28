# North shed: camera U = ILCE-7M4 2025-09-10 24 mm, Z = 2023-11-09 26 mm.
# Field sidelines and lane paint rather than the trees establish the view.
import runpy,os
s=runpy.run_path(os.path.join(os.path.dirname(__file__),'beiyuan-solve.py'))
np,fit,assess,pref,proj,unproj,local,edge=[s[k] for k in ('np','fit','assess','pref','proj','unproj','local','edge')]
P=local(-57.31255,-19.32047,.1062295)
# OSM 1294959337 and CBMF 32 agree on the two front corners. A visible
# ridge runs parallel to the front. The rear bay is not visible.
S=[-76.382,-79.671,.107,53.345,21.87,5.8,7.72,3.24,3.8,5.44,2]
U=[-74.971,1.55,-10.2,.6,.009,0,600,450,300]
Z=[-71.145,1.68,-8.22,.41,.066,0,952,640,480]
def res(Y,detail=False):
 x,z,a,L,D,h,H,wh,step,ph,x0=Y[:11]
 u,v=Y[11:].reshape(-1,9)
 r=[]
 pref(r,Y,{0:(-76.383,.52),1:(-79.67,.801),2:(.1069,.013),3:(53.345,.826),4:(21.87,.71),5:(5.85,1.31),6:(7.726,1.34),7:(3.12,.97),8:(4.456,.531),9:(4.98,1.03),10:(2.09,.933)})
 r.append((H-h-2.082)/.813)
 B=local(x,z,a)
 for cam,init in ((u,U),(v,Z)):
    pref(r,cam,{0:(init[0],4.),1:(1.647,.245),2:(init[2],13.6),5:(0,.025),6:(init[6],init[6]*.058),7:(init[7],init[6]*.015),8:(init[8],init[6]*.015)})
    r.append((cam[2]+24)/24.)
 def front(cam,marks,sky,base,windows):
    assess(r,cam,[B(0,h),B(0,H,-D*.5),B(L,H,-D*.5),B(L,h)],marks,[5.64,4.02])
    edge(r,cam,B(0,h),B(L,h),sky,2.85)
    edge(r,cam,B(0,.082),B(L,.082),base,3.05)
    assess(r,cam,[B(x0+step*i,wh) for i in range(len(windows))],windows,2.83)
 front(u,[[34,269],[23,253],[398,266],[422,273]],[[96,271],[326,273]],[[17,312],[240,311]],[[69,291],[110,291],[148,291],[187,290],[218,291],[247,291],[290,291]])
 front(v,[[203,513],[195,490],[711,501],[737,518]],[[292,515],[590,517]],[[209,570],[316,568]],[[246,541],[305,541]])
 # Lane 1 and west sideline. Use the centre line in U.
 for cam,side,lane,width in [(u,[[47,327],[139,359],[342,418],[660,516],[895,587]],[[1,343],[182,430],[514,599]],3.16),
    (v,[[212,613],[291,679],[476,837],[631,958]],[[155,577],[197,685],[311,959]],4.2)]:
    edge(r,cam,P(-14.256,.062,-27),P(-14.256,.062,22),side,width)
    edge(r,cam,P(-15.27,.063,-27),P(-15.27,.063,24),lane,width)
 edge(r,u,P(-14.256,.06,0),P(14.256,.06,0),[[344,417]],6.57)
 edge(r,v,P(-16.479,.062,-27),P(-16.479,.062,21),[[125,575],[77,719],[6,883]],8.3)
 edge(r,v,P(-17.688,.062,-27),P(-17.688,.062,24),[[93,572],[0,656]],11)
 for cam in [u,v]:
    assess(r,cam,[P(-14.25,.05,-27.91)],[[45,327]] if cam is u else [[180,589]],9.2)
 edge(r,u,P(21.588,ph,-54.731),P(21.588,ph,47),[[443,272],[659,265]],4.1)
 # Western edge of the dormitory wall and stacks of protruding galleries.
 assess(r,u,[[-11.472,19.673,-41.97]],[[761,107]],9.533)
 edge(r,u,[-11.472,19.673,-27.204],[-11.472,19.673,-41.97],[[781,105],[895,75]],7.4)
 edge(r,u,[-11.472,0,-41.971],[-11.472,20,-41.971],[[759,112],[759,271]],7.4)
 if detail:print(np.round(r,2))
 return r
if __name__=='__main__':
 v=fit(res,np.array(S+U+Z))
 if os.environ.get('DETAIL'):res(v,1)
 for cam,half in zip(v[11:].reshape(-1,9),[300,480]):
    print('camera',np.round([*cam[:4],-cam[4],np.arctan(half/cam[6])*360/np.pi],6))
    print('dorm SW & NW',np.round(proj(np.array([[-11.472,y,z] for y in [0,19.673] for z in [-27.204,-41.971]]),cam),1))

