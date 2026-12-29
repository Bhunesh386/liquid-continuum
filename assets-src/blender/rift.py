"""SB04-05. The calving face and its optical fault are authored in metres.
UV (0.5,0.5) crosses the dark trough, directly on the final rail target.
"""
from math import sin,cos,exp
from random import Random
import numpy as np
import bpy


def pressure_ridge(paint):
    rand=Random(2728)
    # The left edge clears the right tires over the whole bend. A broad
    # lip catches the sun above the fault. A second lip rolls into the lens.
    levels=[(32.91,-.45),(33.29,.12),(33.61,.58),(33.87,1.06),
            (34.16,1.348),(34.48,1.392),(34.77,1.506),(34.96,1.668),
            (35.38,2.085),(35.79,2.207),(36.17,2.242),(36.53,2.01),
            (37.29,1.64),(38.21,1.073),(39.68,.819),(41.33,.29),(42.66,-.34)]
    cols=[0,.09,.181,.34,.61,.789,.981,1.12,1.295,1.537,1.763,1.993,
          2.242,2.61,2.963,3.294,3.98,4.92,6.243,8.267]
    pts,polys=[],[]
    for j,(y,z) in enumerate(levels):
        for i,r in enumerate(cols):
            sidestep=.1*sin(r*7+y*2.389)+.092*cos(r*3-y*6.62)+.173*sin(2.371*r)
            depth=y+sidestep*.5+rand.uniform(-.067,.067)
            foot=1.7*(1-cos(depth/17))+1.827
            x=foot+r+(rand.uniform(-.05,.05) if i>2 else 0)
            shear=(x-5.60)*(.716+.093*sin(y*1.72))+.272*max(0.,r-2.5)
            crown=.05*sin(11*r-y*6.57)+.085*cos(4.7*r+y*3.54)
            q=z+shear*min(1.,(y-32.01)*.45,(42.-y)*.374)
            edge=.982*min(1.,r*3.77)**.56
            height=(q+.34+crown+rand.uniform(-.06,.06))*edge-.34
            pts.append((x,depth,height))
            if i*j:
                k=j*len(cols)+i
                a,b,c,d=k-len(cols)-1,k-len(cols),k,k-1
                if rand.random()<.5:
                    polys.extend([(a,b,c),(a,c,d)])
                else:
                    polys.extend([(a,b,d),(b,c,d)])
    # The same face feathers into a forward shelf along the tires.
    # Offset new rows behind the old start so the fracture stays registered.
    prev=0
    for j,(depth,lift) in enumerate(((32.06,.518),(31.29,.361),(29.81,.22),(28.021,-.36))):
        base=len(pts)
        for i,r in enumerate(cols):
            x=1.7*(1-cos(depth/17))+1.807+r
            y=depth+rand.uniform(-.213,.21)+.16*sin(.73*x+j)
            z=lift-.64*exp(-r*1.7)+.077*sin(r*9.53+depth)+rand.uniform(-.071,.071)
            if not j:
                a,b,h=pts[i]
                pts[i]=(a,b,max(-.26,.52-.74*exp(-r*2.1)+.13*cos(5*r)))
            pts.append((x,y,z))
            if i:
                polys.extend([(base+i-1,base+i,prev+i),(base+i-1,prev+i,prev+i-1)])
        prev=base
    geo=bpy.data.meshes.new('Pressure ridge at shear line')
    geo.from_pydata(pts,[],polys)
    obj=bpy.data.objects.new('THAWLINE | moraine mouth',geo)
    bpy.context.collection.objects.link(obj)
    paint(obj,'31607D')
    uv=geo.uv_layers.new()
    for f in geo.polygons:
        f.use_smooth=True
    for l in geo.loops:
        x,d,_=pts[l.vertex_index]
        uv.data[l.index].uv=(.5+(x-5.6)/5,.5+(d-34.9)/4)


def bake(out,w=1152,h=896):
    rng=Random(3956)
    atlas=np.zeros((h,w,4),np.float32)
    atlas[:,:,3]=1
    def write(a,b,size,delay):
        # Piecewise distance to a tapered junction, with time of arrival
        # carried in blue for a single coherent outward-moving pulse.
        ax,ay=a
        bx,by=b
        rx,ry=(ax/5+.5)*w,(ay/4+.5)*h
        sx,sy=(bx/5+.5)*w,(by/4+.5)*h
        pad=.112*size
        x0,x1=max(0,int(min(rx,sx)-pad*240)),min(w,int(max(rx,sx)+pad*240)+1)
        y0,y1=max(0,int(min(ry,sy)-pad*240)),min(h,int(max(ry,sy)+pad*240)+1)
        if x1<=x0 or y1<=y0: return
        x,y=np.meshgrid((np.arange(x0,x1)-rx)*5/w,(np.arange(y0,y1)-ry)*4/h)
        u,v=bx-ax,by-ay
        t=np.clip((x*u+y*v)/(u*u+v*v),0,1)
        d=np.sqrt((x-u*t)**2+(y-v*t)**2)
        dist=np.sqrt((x+ax)**2+(y+ay)**2)
        intensity=np.exp(-d/(.014*size))*.57+.43*np.exp(-d/(.0046*size))
        area=atlas[y0:y1,x0:x1]
        area[:,:,2]=np.where(intensity>area[:,:,0],np.minimum(1.,delay+.319*dist),area[:,:,2])
        area[:,:,0]=np.maximum(area[:,:,0],intensity)
        area[:,:,1]=np.maximum(area[:,:,1],np.exp(-d/(.049*size))*min(1.,size))
    def crack(a,b,r,delay):
        if (a[0]-b[0])**2+(a[1]-b[1])**2>.0059:
            f=rng.uniform(-.134,.134)
            tip=((a[0]+b[0])*.5+f*(b[1]-a[1]),(a[1]+b[1])*.5+f*(a[0]-b[0]))
            crack(a,tip,r,delay)
            crack(tip,b,r*.963,delay)
        else:
            write(a,b,r,delay)
    # The descending sweep's diagonal doubles as the branching signal.
    paths=[
        (1.83,[(-1.68,-1.13),(-1.07,-.736),(-.796,-.302),(-.407,-.134),
               (-.183,-.147),(0,0),(.394,.031),(.584,.264),(.811,.529),(1.04,.663),(1.73,1.36)]),
        (1.08,[(-.796,-.302),(-.889,-.009),(-.753,.236),(-.832,.518)]),
        (.91,[(-.796,-.302),(-1.23,-.322),(-1.518,-.551)]),
        (1.2,[(0,0),(-.258,.254),(-.615,.246),(-.99,.481)]),
        (.76,[(-.258,.254),(-.225,.419),(-.369,.697)]),
        (1.12,[(.394,.031),(.898,-.231),(1.302,-.203),(1.771,-.662)]),
        (1.15,[(.584,.264),(.541,.57),(.771,.982)]),
        (.813,[(.811,.529),(1.37,.48),(1.671,.512)]),
        (.849,[(.394,.031),(.321,-.443),(.576,-.793)]),
        (.59,[(-.889,-.009),(-1.36,.073),(-1.55,.187)]),
        (.672,[(-.615,.246),(-.813,.94)]),
        (.913,[(.541,.57),(.241,1.307)]),
        # The lower return fork is visible before the camera banks up the fault.
        (1.39,[(.576,-.793),(.471,-.922),(.675,-1.193),(.784,-1.561),(1.44,-1.931)]),
        (1.16,[(.675,-1.193),(1.197,-1.291),(1.474,-1.118),(1.834,-1.16)]),
        (.812,[(.784,-1.561),(.632,-1.658),(.645,-1.87)]),
        (.618,[(1.197,-1.291),(1.46,-1.535)])]
    for j,(r,points) in enumerate(paths):
        for a,b in zip(points,points[1:]):
            crack(a,b,r,0 if j==0 else .081)
            if rng.random()<.76:
                crack(b,(b[0]+rng.choice([-.29,.269]),b[1]+rng.uniform(-.36,.36)),r*.29,.185)
    image=bpy.data.images.new('Ice | crack propagation',w,h,alpha=False)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(atlas.ravel())
    image.filepath_raw=str(out/'fault.webp')
    image.file_format='WEBP'
    image.save()
    bpy.data.images.remove(image)
