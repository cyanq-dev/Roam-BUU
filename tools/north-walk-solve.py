"""Cross-check north campus paving details from BUU's public gallery.

Run in tools with numpy and scipy. Uses only manually read pixel locations.
Images 2609021610432483733.jpg and 2609021604300669760.jpg in
https://www.buu.edu.cn/picture/0/ are fitted to 1500 x 540. The third
image is referenced by lecture-solve.py (1510 x 1010). Output in the same
local grid as north.js. These are constrained single-view projections,
NOT a survey. In particular, depth close to the horizon is ill-conditioned.
"""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import contextlib
import io
from pathlib import Path
import runpy
import numpy as np
from scipy.optimize import least_squares

def script(name):
    with contextlib.redirect_stdout(io.StringIO()):
        return runpy.run_path(str(Path(__file__).with_name(name+'-solve.py')))

lib=script('library')
A=lib['split'](least_squares(lib['err'],np.r_[lib['start'].flatten(),lib['first'][2:]],
             loss='soft_l1',max_nfev=420,x_scale='jac',f_scale=1.6).x)[1]
points=lib['pts'](A)
# wall, tower, 3 characters, glazing corners as in library-solve.
road=[
    (478,345),(481,216),(856,356),(854,258),(515,181),(599,193),(599,232),
    (525,235),(525,250),(524,266),
    (566,236),(593,239),(565,284),(592,286),(565,293),(591,341),
    (598,294),(647,297),(598,342),(646,344),
    (654,246),(698,251),(653,291),(698,294),
    (741,256),(780,261),(741,298),(780,301),
    (741,305),(780,348),(785,261),(803,302),(808,310),(825,349)]
garden=[
    (430,335),(431,230),(818,335),(817,231),(457,200),(529,200),(529,230),
    (466,244),(466,257),(466,270),
    (501,240),(524,241),(501,282),(524,282),(500,288),(523,329),
    (529,288),(575,288),(529,329),(575,329),
    (581,241),(627,241),(581,282),(627,282),
    (674,241),(720,241),(674,282),(720,282),
    (674,288),(720,329),(726,241),(749,282),(753,288),(776,329)]
# West wall of OSM 1294957976. Local south, up, west -> east/south.
dx,dz=.460/54.31,54.307/54.31
def site(p):
    return np.array([-163.327+dx*p[0]-dz*p[2],117.4025+dz*p[0]+dx*p[2]])
grade=-.64 # testing the same vertical offset as library-solve.py
def project(v,x,z):
    p=site([0,0,0])
    X,Z=x-p[0],z-p[1]
    return lib['proj'](np.array([[dx*X+dz*Z,grade,-dz*X+dx*Z]]),v)[0]
def solve(observed,start,anchors=(),edge=()):
    def residual(v):
        pixels=(lib['proj'](points,v)-observed).ravel()
        e=np.r_[pixels,(v[1]-start[1])/.5,(v[3]-start[3])/.16,v[5]/.031,
                (v[6]-start[6])/32,(v[7]-750)/11,(v[8]-270)/124]
        for x,z,u,y,sd in anchors:
            e=np.r_[e,(project(v,x,z)-[u,y])/sd]
        if edge:
            a=project(v,-257.946,84.942)
            b=project(v,-189.127,85.119)
            d=(b-a)/np.linalg.norm(b-a)
            for p in edge:
                e=np.r_[e, np.dot(p-a,[-d[1],d[0]])/2]
        return e
    r=least_squares(residual,start,loss='soft_l1',x_scale='jac',f_scale=1.45)
    v=r.x
    print('median facade error (px)',round(np.median(np.linalg.norm(lib['proj'](points,v)-observed,axis=1)),2))
    print('pose',np.round(v,4),'campus XZ',np.round(site(v[:3]),2))
    return v

if __name__=='__main__':
    v=solve(road,[-38,1.35,83,.44,.16,0,667,750,270],
            # Retain the two existing planters as *soft* registration
            # controls, not as independent measurements of those planters.
            anchors=[(-231.35,84.73,642,501,8),(-196.4,84.73,416,423,9)],
            edge=[(796,539),(543,455),(460,431)])
    def check(v,name,samples,height=0):
        print(name,np.round([site(lib['unproj'](p,v,1,grade+height)) for p in samples],2).tolist())
    check(v,'curb',[(484,539),(407,462),(378,436),(359,418)],-.085)
    check(v,'ribbed centre',[(625,539),(462,455),(397,430),(372,418)])
    check(v,'lawn edge',[(796,539),(539,454),(462,431),(390,418)])
    check(v,'tactile at lower edge',[(585,539),(657,539)])
    check(v,'storm drains',[(397,466),(366,429)],-.085)
    check(v,'ribbed turn',[(465,459),(501,459)])
    check(v,'planters',[(642,501),(416,423)])
    check(v,'marker',[(508,433)])
    check(v,'railing silhouette (check only)',[(757,423),(911,435),(992,428)])
    # 7A return. Its north corner and stair strip are visible beyond 05.
    # Use normalised image offsets only: the crop is not a second survey,
    # and the transverse end in the exam plan is deeper than OSM 1294957986.
    # The occlusion starts at u~424. The hidden south edge is not mirrored.
    axis=385
    half=axis-274
    print('west window centres / existing face width',
          [round((u-axis)/(2*half),4) for u in (291,304,317,330,342,355,414)])
    print('west lower sill / height',
          [round((base-sill)/(base-roof),3)
           for roof,sill,base in ((295,368,404),(300,377,406))])
    print('west transverse depth conflict, plan and OSM',
          round(20.234*304/171,2),20.234)
    for x,z in [(-231.35,84.73),(-196.4,84.73),(-246.9,85),(-209.76,85),(-219.12,95.27),(-201.76,99.22)]:
        print('from existing plan',x,z,np.round(project(v,x,z),2))
    g=solve(garden,[17,1.38,96,-.02,.14,0,684,750,270],
            anchors=[(-244.75,133.19,722,471,5),(-244.75,137.05,899,471,5),
                     (-248.93,133.19,715,507,5),(-248.93,137.05,981,507,5)])
    check(g,'west garden crossing',[(722,471),(899,471),(715,507),(981,507)])
    check(g,'lawn signs',[(931,467)])
    check(g,'path lights',[(259,462),(705,421),(843,421)])
    lec=script('lecture')
    arg=lec['r'].x
    def paving(label,samples,height=0):
        def readpoint(u,y):
            p=lec['site'](lec['unproj'](u,y,arg,True))
            cam=lec['site'](arg)
            return (p+(cam-p)*height/cam[1])[[0,2]]
        print(label,np.round([readpoint(*uv) for uv in samples],2).tolist())
    paving('grass border',[(480,816),(591,837),(880,889),(1316,954)])
    paving('light stripe',[(520,948),(649,980),(745,1005)])
    paving('dark inset on walk',[(130,800),(170,793)])
    paving('whitewashed trunks',[(1275,906),(1314,884)])
    for px,y,z in [(109,555,115.45),(264,510,115.61),(481,306,115.98),(764,346,116.06),
                   (1276,400,105.27),(1314,190,103.2),(1420,270,99.21)]:
        p=lec['site'](lec['unproj'](px,y,arg,True))
        eye=lec['site'](arg)
        q=eye+(p-eye)*(z-eye[2])/(p[2]-eye[2])
        print('canopy silhouette at trunk depth',np.round(q,2))
    for u,y in [(134,129),(345,65),(838,2),(1390,4)]:
        print('downpipe X',round(lec['site'](lec['unproj'](u,y,arg))[0],2))
