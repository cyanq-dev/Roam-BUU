# Southeast-facing row seen from across the track (U), curve at 74.2,
# roadside camera 79.5 and two views from the entrance 115.0 and 116.5.
import runpy,os
s=runpy.run_path(os.path.join(os.path.dirname(__file__),'beiyuan-north.py'))
np,fit,assess,pref,proj,unproj,local,edge,P=[s[k] for k in ('np','fit','assess','pref','proj','unproj','local','edge','P')]
U=np.array([-73.42793,1.09249,-13.38689,.6105,-.00769,.02161,550.79437,440.01096,300.25964])
Y=[-11.668,-27.066,14.77,-.004,1.925,3.105,1.596,3.437,1.495,1.586,19.573,20.86,6.371,1.512,3.721,6.193,2.368,.596,3.714,1.552]
v0=[-43.6,1.612,8.32,.681,.105,.01,445,228.5,406.5]
g0=[-15.71,1.56,-10.63,.078,.134,.013,443,228.5,406.5]
d0=[-14.232,1.686,-20.682,.655,.686,.006,449,228.5,406.5]
e0=[-13.561,1.668,-21.448,.784,.691,.01,448,228.5,406.5]
def res(y,detail=False):
 v,g,d,e=y[20:].reshape(-1,9)
 x,z,L,a,H,dh,X,p,W,h,top,peak,ww,depth,ramp,door,dw,st,can,cd=y[:20]
 r=[]
 pref(r,y,{0:(-11.96,.832),1:(-26.926,.62),2:(14.77,.588),3:(0,.0072),4:(2.016,.26),5:(3.169,.19),6:(1.72,.336),7:(3.421,.34),8:(1.519,.173),9:(1.492,.161),10:(19.398,1.15),11:(20.685,1.369),12:(6.14,1.036),13:(1.241,.424),14:(4.412,1.167),15:(5.391,.793),16:(2.268,.418),17:(.648,.163),18:(3.649,.332),19:(1.658,.44)})
 r.extend([(peak-top-1.414)/.34,(top-H-dh*5-1.74)/.24,(p*12+2*X-44.04)/1.261])
 for b in (v,g,d,e):
    pref(r,b,{1:(1.599,.171),5:(0,.026),6:((665,165) if b is v or b is g else (434,35)),7:(228.5,6.1),8:(406.5,7.1)})
    r.append((b[6]-(v[6] if b is g or b is v else d[6]))/51)
 pref(r,v,{0:(-46,8),2:(9.,6.3)})
 pref(r,g,{0:(-15.71,1.086),2:(7.1,6.96)})
 pref(r,d,{0:(-15.142,1.171),2:(-20.92,2.133)})
 pref(r,e,{0:(-14.201,1.416),2:(-21.905,2.586)})
 B=local(x,z,a)
 F=lambda i,j,u=0,k=0:B(X+i*p+u,H+j*dh+k)
 # White west end, parapet above the south row, the projecting winter garden.
 assess(r,U,[B(0,peak,-L),B(0,top,-L),B(-depth,H+5*dh,-ramp-ww),B(-depth,H+5*dh,-ramp)],[[759,108],[760,126],[794,131],[859,125]],11.26)
 assess(r,v,[B(0,top),B(0,peak),B(0,peak-.372,-L),B(0,top,-L)],[[257,198],[258,150],[144,199],[144,222]],5.441)
 # Levels in the projection across the north pitch.
 for j,pts in [(5,[[281,222],[320,230],[357,235],[395,239],[429,246]]),
               (4,[[281,269],[320,272],[360,275],[395,280],[431,286]]),
               (3,[[281,316],[319,316],[357,317],[395,322],[431,326]]),
               (2,[[281,365],[319,364],[357,365],[395,368],[430,366]])]:
    assess(r,v,[F(i,j) for i in range(len(pts))],pts,3.423)
 # North-to-south limits of the shallow curved window bank.
 def bay(cam,marks,sig):
    assess(r,cam,[B(-depth,H+5*dh+h*.61,-ramp-ww),B(-depth,H+5*dh+h*.61,-ramp),B(-depth,H+dh-h*.76,-ramp-ww),B(-depth,H+dh-h*.76,-ramp)],marks,sig)
 bay(v,[[154,224],[206,209],[156,441],[206,440]],7.29)
 bay(g,[[247,94],[275,91],[254,351],[282,355]],7.58)
 # Screen near home pitch exterior and athletics lamps.
 edge(r,v,P(21.588,3.862,-30),P(21.588,3.862,47),[[10,389],[294,362],[439,345]],6.41)
 edge(r,v,P(21.588,.083,-30),P(21.588,.083,47),[[22,503],[190,513],[398,527]],7.8)
 for i,pts in enumerate([[[329,62],[331,124],[332,183],[334,247],[338,304]],[[396,58],[397,120],[398,181],[398,242],[401,303]]]):
    assess(r,g,[F(i,j) for j in range(5,0,-1)],pts,4.07)
 edge(r,g,B(0,0),B(0,top),[[290,31],[293,229],[301,381]],4.25)
 edge(r,g,P(38.382,3.861,-22),P(38.382,3.861,26),[[8,249],[117,319],[151,351]],11.741)
 # Door jambs, offsets and a common six-by-N array of windows. Both local
 # close-ups have perspective distortion from a steep pitch.
 for cam,pts1,pts2,west,win,doorPts,bayPts in [
    (d,[[240,102],[243,148],[246,210],[251,291],[262,397],[274,554]],[[320,137],[332,180],[346,237],[360,304],[384,405]],[[191,28],[178,339],[163,699]],[[237,507],[309,510],[237,597],[318,598]],[[376,511],[395,650]],[[116,175],[55,541],[108,531]]),
    (e,[[219,55],[217,104],[216,171],[221,249],[226,367],[234,521]],[[293,102],[308,146],[316,191],[332,262],[348,379]],[[163,-7],[139,302],[116,686]],[[196,481],[269,485],[196,568],[273,570]],[[326,483],[343,620],[407,488],[430,607]],[[82,126],[5,507],[61,506]])]:
    assess(r,cam,[F(0,j) for j in range(5,-1,-1)],pts1,4.287)
    assess(r,cam,[F(1,j) for j in range(5,0,-1)],pts2,8.381)
    edge(r,cam,B(0,0),B(0,peak),west,3.52)
    assess(r,cam,[F(0,0,-W/2,h/2),F(0,0,W/2,h/2),F(0,0,-W/2,-h/2),F(0,0,W/2,-h/2)],win,3.373)
    assess(r,cam,[B(door-dw/2,can-.402),B(door-dw/2,st),B(door+dw/2,can-.402),B(door+dw/2,st)][:len(doorPts)],doorPts,5.132)
    assess(r,cam,[B(-depth,H+5*dh+h*.61,-ramp),B(-depth,H+dh-h,-ramp),B(0,H+dh-h,-ramp)],bayPts,7.934)
 assess(r,d,[B(0,peak),B(0,.061) ],[[191,27],[161,706]],5.011)
 assess(r,e,[B(0,.061) ],[[115,686]],5.431)
 assess(r,e,[B(door-dw/2-.321,can,cd),B(door-dw/2-.321,can,0)],[[353,431],[308,458]],7.45)
 if detail:print(np.round(r,1))
 return r
if __name__=='__main__':
 v=fit(res,np.array(Y+v0+g0+d0+e0))
 if os.environ.get('DETAIL'):res(v,True)
 for cam in v[20:].reshape(-1,9):
    print('camera',np.round([*cam[:4],-cam[4],np.arctan(406.5/cam[6])*360/np.pi],6))

