# Sep 2025 A7 IV 16mm, 30 Oct 2024 27mm, 09 Nov 2023 26mm.
# Local lateral coordinate points north, the spectators face east.
import runpy,os
s=runpy.run_path(os.path.join(os.path.dirname(__file__),'beiyuan-solve.py'))
np,fit,assess,pref,proj,unproj,local,edge=[s[k] for k in ('np','fit','assess','pref','proj','unproj','local','edge')]
F=[.6,1.73,19.1,-.02,.02,0,400,450,300]
S=[-11.2,1.6,9.756,.955,.127,0,1568,1013.76,581.13]
T=[-9.4,1.6,9.18,.706,.106,0,1277,850,528.28]
Z=[8.88,2.79,1.88,4.584,9.274,.58,6.89,.592,3.983,5.37,21.5,1.94,1.112,24.2,4.71,1.22,.185]
def res(Y,detail=False):
 f,s,t=Y[:27].reshape(-1,9)
 w,h,a,b,r,lip,H,m,depth,d,end,gap,rail,u,dif,rim,push=Y[27:]
 x=w/2;A=r/2
 q=x+gap
 # Start of the central platform and of the lateral stepped banks.
 pts=[[-x,h,0],[x,h,0],[-x,h+rail,0],[x,h+rail,0],[-x,0,0],[x,0,0],[-q,a,-push],[q,a,-push],[-q,0,-push],[q,0,-push]]
 roof=[[-A,H,lip],[A,H,lip],[-A,H-m,lip],[A,H-m,lip],[-A,H,-depth],[A,H,-depth],[-A,H-m,-depth],[A,H-m,-depth]]
 backs=[[-q,b+rail,-d],[q,b+rail,-d],[-end,b+rail,-d],[end,b+rail,-d],[-q,b,-d],[q,b,-d],[-end,b,-d],[end,b,-d]]
 def obs(v,A,p,k,s):assess(resid,v,[A[j] for j in k],p,s)
 resid=[]
 pref(resid,Y[27:],{0:(8.7,1.17),1:(2.81,.39),2:(1.99,.364),3:(4.49,.574),4:(9.52,1.1),5:(.43,.386),6:(7.05,.67),7:(.535,.115),8:(3.818,.69),9:(5.37,.816),10:(22.894,2.641),11:(1.838,.371),12:(1.15,.127),13:(24.19,1.413),14:(4.71,1.47),15:(1.22,.066),16:(.14,.231)})
 for v,V0 in zip([f,s,t],[F,S,T]):
    pref(resid,v,{1:(1.625,.196),5:(0,.018),6:(V0[6],.041*V0[6]),7:(V0[7],.012*V0[6]),8:(V0[8],.012*V0[6])})
 obs(f,pts,[[364,277],[548,277],[364,257],[548,257],[350,338],[554,338],[331,290],[582,290]],[0,1,2,3,4,5,6,7],4.28)
 obs(f,roof,[[351,185],[561,184],[351,197],[561,197]],[0,1,2,3],2.335)
 obs(f,backs,[[343,229],[568,229],[35,232],[890,230],[343,246],[568,247],[35,250],[890,249]],range(8),3.483)
 edge(resid,f,[-dif,.049,u-14.26],[12,.049,u-14.26],[[5,405],[402,405],[881,407]],3.37)
 edge(resid,f,[-dif,.053,u-14.26],[-dif,.053,u+14.26],[[395,405],[302,596]],4.16)
 obs(s,pts,[[358,514],[757,551],[357,426],[753,482],[359,792],[759,727],[249,579],[803,597],[250,807],[801,726]],range(10),5.29)
 obs(s,roof,[[358,88],[790,284],[358,144],[790,317],[58,130],[539,339]],[0,1,2,3,4,7],5.419)
 obs(s,backs,[[536,391],[926,475],[539,456],[926,516]],[1,3,5,7],8.443)
 # Sideline and all five visible stripes in a 980px wide copy of the same frame.
 v2=np.array([*s[:6],s[6]*980/4096/.495,s[7]*980/4096/.495,(s[8]+362*.495)*980/4096/.495])
 for j,marks in enumerate([[[0,568],[362,482],[550,436]],[[0,641],[321,539],[463,488]],[[4,733],[238,617],[405,532]],[[277,733],[396,631],[569,485]],[[548,734],[601,609],[656,499]]]):
    edge(resid,v2,[-25,.06,u-15.27-(4-j)*rim],[25,.06,u-15.27-(4-j)*rim],marks,5.41)
 edge(resid,v2,[-25,.061,u-14.26],[25,.061,u-14.26],[[765,733],[758,586],[747,457]],10.7)
 obs(t,pts,[[232,467],[762,491],[235,391],[759,435],[234,705],[756,658],[100,524],[811,537],[98,716],[816,654]],range(10),4.541)
 obs(t,roof,[[211,101],[786,246],[212,149],[784,283],[2,217],[616,355]],[0,1,2,3,4,7],6.716)
 obs(t,backs,[[642,358],[1114,429],[642,418],[1113,459]],[1,3,5,7],5.972)
 # Rows, landings, and the first step are separately constrained.
 edge(resid,t,[-25,.06,u-15.27-4*rim],[25,.06,u-15.27-4*rim],[[505,749],[910,693]],13.41)
 if detail:print(np.round(resid,2))
 return resid
if __name__=='__main__':
 v=fit(res,np.array(F+S+T+Z))
 if os.environ.get('DETAIL'):res(v,1)
 u,dif=v[40:42]
 a=.106229
 x,z=-57.313,-19.32
 P=local(x,z,a)
 stand=P(-u,0,-dif)
 Q=local(stand[0],stand[2],a+np.pi/2)
 print("coordinate",np.round(stand,4),'angle',a+np.pi/2)
 for c,cy in zip(v[:27].reshape((-1,9)),[300,1536*.495,1500*.425]):
    print(np.round([*Q(*c[:3]),c[3]-a-np.pi/2,-c[4],np.arctan(cy/c[6])*360/np.pi],6))

