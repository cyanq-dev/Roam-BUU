# Teaching block. Read the SE corner in OSM, with the football sideline
# giving the angle of the south face. Left-hand fence fixes the scale in
# the oblique approach. The side path ends in a short flight. The east
# wall runs behind the white trunks; only the north end can be located.
import runpy,os
s=runpy.run_path(os.path.join(os.path.dirname(__file__),'beiyuan-north.py'))
np,fit,assess,pref,proj,unproj,local,edge,P=[s[k] for k in ('np','fit','assess','pref','proj','unproj','local','edge','P')]
A=local(-23.34,-85.36,.10693)
F=P(38.382,.076,-55.314)
# 92.4, 94.08, 95.13, 97.23, 102.39, 104.0. Last crop 457 x 813.
S=[4.538,2.376,1.51,1.683,3.465,6.472,3.354,.76,13.935,1.774,2.548,.445,
5.923,4.711,5.137,3.092,2.23,8.284,4.378,-3.274,1.19,4.267,7.616,11.647,4.133]
cams=[
[-19.982,1.613,-72.893,-.183,.014,.01,465,255.5,454.5],
[-19.819,1.621,-74.121,-.251,-.033,0,456,255.5,454.5],
[-19.813,1.61,-75.033,-.387,-.043,0,455,255.5,454.5],
[-19.966,1.595,-77.171,-.57,-.098,0,463,255.5,454.5],
[-23.412,1.631,-81.582,-1.081,-.037,0,451,255.5,454.5],
[-24.911,1.617,-81.106,-1.118,-.028,0,408,228.5,406.5],[-17.11,1.585,-68.947,-.061,.028,0,502,255.5,454.5],[-17.15,1.578,-68.792,.143,.031,.016,508,255.5,454.5]]
def f(y,more=False):
 h,wy,wh,ww,x0,R,g,H,xm,w,d,t,L,h2,k,dx,turn,wall,top,start,u1,u2,u3,u4,door=y[:25]
 a,b,c,q,u,v,aa,bb=y[25:].reshape(-1,9)
 r=[]
 pref(r,y,{0:(4.538,.246),1:(2.35,.151),2:(1.421,.157),3:(1.698,.137),4:(3.16,.332),5:(6.431,.616),6:(3.4,.383),7:(.736,.124),8:(14.361,1.191),9:(1.763,.303),10:(2.496,.168),11:(.456,.062),12:(6.673,2.149),13:(5.433,.674),14:(5.841,1.079),15:(2.678,.386),16:(2.187,.233),17:(8.465,.847)})
 for i,m in enumerate([a,b,c,q,u,v,aa,bb]):
    scale=cams[i][7]/255.5
    pref(r,m,{0:(cams[i][0],1.512),1:(1.61,.142),2:(cams[i][2],1.464),3:(cams[i][3],.336),5:(0,.032),6:(464*scale,64),7:(255.5*scale,5.67),8:(454.5*scale,5.67)})
    r.extend([(m[6]/scale-a[6])/23,(m[1]-a[1])/.104])
    if i>0 and i<=3:r.append((m[2]-a[2]-cams[i][2]+cams[0][2])/.689)
 B=lambda u,j,l=0:A(-u,j,l)
 def win(x):
    return [B(x-j*ww/2,wy+s*wh/2) for s in (1,-1) for j in (-1,1)]
 # Recess to right of the east end, plaster piers at edge of mural bands.
 for m,corner,roof,base,w1,pier,returnWall,steps in [
  (a,[[151,389],[155,551]],[[14,402],[153,389]],[[3,551],[152,551]],[[15,448],[77,447],[18,501],[78,499]],[],[[234,391],[341,394],[349,526]],[[228,513],[295,513],[226,528],[296,528]]),
  (b,[[205,361],[211,541]],[[2,380],[207,361]],[[18,542],[200,541]],[[57,427],[126,425],[62,481],[128,482]],[[0,376],[5,537]],[[302,366],[422,361],[433,515]],[[296,498],[373,499],[293,515],[374,516]]),
  (c,[[272,326],[281,529]],[[26,369],[274,325]],[[34,530],[257,531]],[[122,407],[189,400],[124,467],[191,466]],[[53,366],[62,526]],[[377,330]],[[376,479],[459,477],[373,495],[466,495]]),
  (q,[[329,274],[341,547]],[[11,330],[338,271]],[[18,531],[324,545]],[[130,383],[213,377],[133,458],[216,457]],[[52,326],[56,535]],[[441,303]],[[442,481],[537,477],[442,501],[547,500]])]:
    assess(r,m,[B(0,h),B(0,.061)],corner,3.031)
    edge(r,m,B(0,h),B(15,h),roof,2.988)
    edge(r,m,B(0,.064),B(15,.064),base,3.178)
    assess(r,m,win(x0),w1,3.38)
    if pier:assess(r,m,[B(R,h),B(R,.061)],pier,4.351)
    assess(r,m,[B(.125,h,-L),B(-k,h2,-L),B(-k,.112,-L)][:len(returnWall)],returnWall,5.387)
    assess(r,m,[B(-i,z,-L+j) for z,j in [(t+.087,.882),(.061,1.656)] for i in (0,dx)],steps,5.116)
 assess(r,c,[F],[[31,582]],19.267)
 assess(r,q,[F],[[76,641]],33.521)
 for m,curb,tree in [(a,[[382,565],[460,751],[506,841]],[[403,543],[427,554],[452,597]]),(b,[[473,553],[507,601]],[[496,531]])]:
    edge(r,m,B(-wall+turn,.087,16),B(-wall+turn,.087,-4),curb,4.272)
 # Frame 102: second and third bay, side entrance, western limit.
 for m,end,sides,wins,entry,plinth in [
   (u,[[74,455],[77,502]],[[457,234,480,608],[259,352,266,552],[186,396,192,535],[145,421,148,523]],[[[400,369],[459,351],[403,483],[460,483]],[[287,405],[340,392],[289,483],[341,482]]],[[232,428],[260,421],[234,525],[261,527]],[[265,520],[473,548]]),
   (v,[[23,411],[26,462]],[[523,140,529,594],[233,310,236,519],[141,354,144,495],[99,382,101,488]],[[[405,332],[503,308],[408,448],[513,448]],[[261,364],[332,347],[263,444],[331,445]]],[[196,394],[231,387],[196,494],[232,496]],[[226,481],[452,505]])]:
    assess(r,m,[B(53.345,h),B(53.345,.061)],end,5.99)
    for i,(j,o,l,p) in enumerate(sides):
       if i==0 and m is v:continue
       assess(r,m,[B(R+2*g*i,h),B(R+2*g*i,.061)],[[j,o],[l,p]],6.224)
    for i,window in enumerate(wins):
       if m is v and i==0:continue
       assess(r,m,win(R+g*(i+.5)),window,6.233)
    assess(r,m,[B(xm+s*w/2,z) for z in (d+t,t) for s in (1,-1)],entry,4.824)
    edge(r,m,B(0,H),B(24,H),plinth,9.631)
 # The northernmost jamb, curb and second facade are continuous across
 # frames 89.7 and 90.3. The west edge of the bath block is missing from
 # CMAB, but its northern return appears in the oblique view.
 pref(r,y,{18:(4.352,.497),19:(-3.591,2.443),20:(1.746,3),21:(4.746,2.),22:(7.715,2.),23:(11.548,2.),24:(3.724,.624)})
 for m,corner,end,step,curb,trees,side,jamb in [
    (aa,[[31,409],[36,551]],[[99,409],[198,408],[203,527]],[[96,518],[159,518]],[[219,541],[264,728],[309,909]],[[245,543],[263,553],[296,585],[398,684]],[[302,397],[305,536],[509,605]],[[336,390],[348,543]]),
    (bb,[],[],[],[[132,527],[162,699],[178,883]],[[153,532],[167,544],[193,565],[269,631]],[[206,392],[208,524],[507,618]],[[216,414],[225,532]])]:
    if m is aa:
       assess(r,m,[B(0,h),B(0,.061)],corner,4.411)
       assess(r,m,[B(.125,h,-L),B(-k,h2,-L),B(-k,.112,-L)],end,4.166)
       assess(r,m,[B(0,t+.087,-L+.882),B(-dx,t+.087,-L+.882)],step,4.191)
    edge(r,m,B(-wall+turn,.075,18),B(-wall+turn,.075,-4),curb,4.854)
    assess(r,m,[B(-wall,top,start),B(-wall,.07,start)],side[:2],4.137)
    edge(r,m,B(-wall,.059,start),B(-wall,.059,16),side[1:],4.266)
    assess(r,m,[B(-wall,3.151,start+door),B(-wall,.069,start+door)],jamb,10.524)
    assess(r,m,[B(-wall+turn*.591,.054,j) for j in [u1,u2,u3,u4]],trees,10.181)
 r.extend([(bb[0]-aa[0])/.226,(bb[2]-aa[2]-.712)/.461,(B(-wall+turn,0,11)[0]+17.382)/.641,(B(-k,0,-L)[0]+17.602)/1.1])
 for i,j in [(u1,u2),(u2,u3),(u3,u4)]:r.append((j-i-3.714)/1.112)
 if more:print(np.round(r,1))
 return r
if __name__=='__main__':
 y=fit(f,np.array(S+sum(cams,[])))
 if os.environ.get('DETAIL'):f(y,True)
 print('door',A(-y[8],y[11]),'end',A(y[14],0,-y[12]))
 for m in y[25:].reshape(-1,9):print('camera',np.round([*m[:4],-m[4],np.arctan(m[8]/m[6])*360/np.pi],5))

