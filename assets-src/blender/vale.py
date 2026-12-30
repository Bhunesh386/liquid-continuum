"""The hanging valley from SB06. All sets share the camera's Y-up space.

The lower bailey and the orchard meet at the stone spring. The two weirs
are kept clear of trees. Longitudinal faults split off from the escarpment
below them; both the centre fold and the wet ledge follow those faults.
"""
from math import cos, sin, pi, tau, hypot, sqrt
from random import Random
import bpy
from loft import Loft,curve

STONE='D8CCB5'
LIMESTONE='B6AD93'
TRIM='FFE6AA'
COPPER='386277'
OAK='704428'
FLAG='CA4D20'
LEAF='ACBC64'
CLIFF='806D57'


class Yard:
    def __init__(self):
        self.xyz=[]
        self.faces=[]
        self.uv=[]
        self.surfaces=[]

    def add(self,x,y,z):
        self.xyz.append((x,-z,y))
        return len(self.xyz)-1

    def panel(self,ids,col,uv=None,smooth=False):
        self.faces.append(ids)
        self.surfaces.append((col,smooth))
        self.uv.extend(uv if uv else [(0,0)]*len(ids))

    def export(self,name,paint):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.xyz,[],self.faces)
        assert not mesh.validate()
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        index={}
        for f,(color,smooth) in zip(mesh.polygons,self.surfaces):
            if color not in index:
                index[color]=len(index)
                paint(obj,color)
            f.material_index=index[color]
            f.use_smooth=smooth
        uv=mesh.uv_layers.new()
        assert len(self.uv)==len(uv.data)
        for i,(u,v) in enumerate(self.uv):
            uv.data[i].uv=u,1.-v
        mesh.update()

    def courses(self,x,z,profile,n,theta=0.,depth=1.,smooth=False):
        # Each block is UV'd around its perimeter. Frames, setbacks and
        # sloped eaves occupy their own stone or copper material.
        for j,(h,r,col) in enumerate(profile):
            ring=[self.add(x+r*cos(theta-tau*i/n),h,z+r*depth*sin(theta-tau*i/n)) for i in range(n)]
            if j:
                for i in range(n):
                    k=(i+1)%n
                    uv=[(i/n,0.),((i+1)/n,0.),((i+1)/n,1.),(i/n,1.)]
                    self.panel([last[i],last[k],ring[k],ring[i]],base,uv,smooth)
            else:
                self.panel(list(reversed(ring)),col)
            base,last=col,ring
        self.panel(ring,col)

    def slab(self,x,y,z,w,h,d,col):
        self.courses(x,z,[(y,w*.70711,col),(y+h,w*.70711,col)],4,pi/4,d/w)

    def sprout(self,x,y,z,w,h,index,turn=0,rotation=0.,depth=0.,tone='FFFFFF'):
        # Map this clump to its own cell, independent of UV quantization.
        ids=[]
        coords=[]
        for i,j in [(0,1),(1,1),(1,0),(0,0)]:
            a,b=(i-.5)*w,(.5-j)*h
            dx=a*cos(rotation)-b*sin(rotation)
            dy=a*sin(rotation)+b*cos(rotation)
            ids.append(self.add(x+dx*cos(turn),y+dy,z+dx*sin(turn)+b*depth))
            coords.append(((index%3+.012+.976*i)/3,(index//3+.011+.978*j)/2))
        self.panel(ids,tone,coords)


def island(turf,leaves,seed,x,y,z,w,d,h,n,flutes,orchard,step=0.):
    random=Random(19561+seed)
    u=random.uniform
    shape=[(.001,1.,.012),(.34,.849,.032),(.631,.663,.029),(.786,.562,.038),
           (.915,.312,.091),(.981,.142,.137),(1.,.065,.11),(.974,.031,.068),
           (.921,.006,.047),(.768,-.018,.026),(.322,-.029,.013)]
    if n<24:
        shape=[shape[i] for i in [0,2,4,5,6,8,10]]
    def shore(a):
        return 1+.078*sin(5*a+seed)+.061*cos(3*a+2*seed)+.036*cos(11*a+seed)
    section=[u(-1.,1.) for i in range(n)]
    for j,(r,v,q) in enumerate(shape):
        ring=[]
        detail=[]
        for i in range(n):
            a=-tau*i/n
            wane=.041*sin(11*a+seed+v)+.117*section[i]
            extent=r*(shore(a)+.357*wane+q*u(-.73,.82))
            dx,dz=extent*w*cos(a)-.137*w*v,extent*d*sin(a)
            if seed==0 and dz>1.09 and abs(dx)<1.92:
                dz=min(dz,1.893-.149*max(.0,v))
            py=y-h*(v+(q+v*.116)*(.756*cos(5*a+seed)+.32*section[i]+u(-.42,.42)))
            py+=step*max(-.81,min(.81,-dz/d))+.023*h*sin(a*3.+seed)*r
            if seed==0 and dz>.95 and abs(dx)<2.01:
                py=y-h*v
            ring.append(turf.add(x+dx,py,z+dz))
            detail.append((max(.0,min(1.,(.117-v)*9.4+wane)),max(.06,min(1.,.85-.547*v+1.2*wane))))
        if j:
            for i in range(n):
                k=(i+1)%n
                turf.panel([last[i],last[k],ring[k],ring[i]],CLIFF,
                           [prev[i],prev[k],detail[k],detail[i]],v<.069)
        else:
            turf.panel(list(reversed(ring)),CLIFF,detail)
        last,prev=ring,detail
    turf.panel(ring,CLIFF,detail,True)
    for i in range(flutes):
        a=(i+u(-.26,.26))*tau/flutes
        r=shore(a)*u(.844,.99)
        dx=w*cos(a)*r
        dz=d*sin(a)*r
        if seed==0 and dz>0 and abs(dx)<1.89:
            continue
        # Vertical columns contain a heel, overhang and forward fractured
        # brow. Avoid a regular spun cone at the base of each formation.
        sx,sz=w*u(.042,.147),d*u(.076,.192)
        length=u(.27,.88)*h
        top=y+step*(-dz/d)+u(-.061,.027)*h
        sides=5
        for j,(size,fall,cover) in enumerate(((.12,1.,0.),(.69,.359,.06),(1.,.091,.339),(.731,.0,.94))):
            ring=[]
            detail=[]
            for k in range(sides):
                angle=-(k*tau/sides+.294*i)
                wid=size*u(.79,1.213)
                ring.append(turf.add(x+dx+sx*wid*cos(angle)-fall*.57*sx,
                        top-fall*length+u(-.083,.087)*sz,z+dz+sz*wid*sin(angle)))
                detail.append((cover*u(.67,1.),u(.64,.99)-.38*fall))
            if j:
                for p in range(sides):
                    k=(p+1)%sides
                    turf.panel([last[p],last[k],ring[k],ring[p]],CLIFF,
                               [prev[p],prev[k],detail[k],detail[p]])
            last,prev=ring,detail
        turf.panel(ring,CLIFF,detail)
    for i in range(orchard):
        a=u(.0,tau)
        r=shore(a)*u(.681,1.016)
        dx,dz=w*cos(a)*r,d*sin(a)*r
        if seed==0 and dz>.34 and abs(dx)<1.896:
            continue
        crown=u(.27,.875)*min(1.,.257*w)
        top=y+step*(-dz/d)+.023*h*sin(a*3.+seed)*r
        if i%5==0 and dz>-.2:
            b=u(.1,.47)*h
            leaves.sprout(x+dx*1.067,top-b*.254,z+dz*1.072,crown*1.144,b,3,u(-.53,.59))
        if i%11==4:
            crown*=1.63
        height=crown*u(.69,1.37)
        leaves.sprout(x+dx,top+height*.254,z+dz,crown,height,5 if i%13==1 else i%2,u(-1.,1.),u(-.19,.19))


def summits(paint,green=False):
    turf,leaves=Yard(),Yard()
    terra=[
      # Spring meadow, ascending orchard, keep and lookout.
      (1.75,1.298,-18.34,4.91,2.275,6.47,47,27,166,.487),
      (3.84,2.237,-21.68,5.79,2.876,5.67,38,24,143,.451),
      (4.96,3.667,-25.53,4.28,3.486,6.93,31,16,97,.189),
      (-1.2,2.297,-25.16,3.93,3.,4.53,25,11,79,.249),
      (-2.251,.41,-17.3,2.56,2.201,4.56,19,10,73,.476),
      (-9.54,1.44,-5.03,2.55,2.516,7.65,22,12,90,.946),
      # Low skerries keep separate silhouettes in front of the cloud sea.
      (-2.08,-1.874,-9.238,2.079,1.481,3.92,20,9,78,.31),
      (6.496,-1.034,-10.843,1.53,1.143,3.76,18,9,57,-.135),
      (3.277,-1.561,-14.324,.991,.82,2.44,14,4,28,.07)]
    for i,row in enumerate(terra):
        island(turf,leaves,i,*row)
    if green:
        bridge(None,leaves)
        leaves.export('Orchard, ferns and tendrils',paint)
    else:
        turf.export('Escarpments of the hanging valley',paint)


def refuge(paint):
    rock=Yard()
    island(rock,Yard(),16,0,0,0,1,.75,1.34,14,3,0)
    rock.export('Mist outcrop',paint)

def bridge(yard,ivy,x=-8.896,z=-4.887,X=-1.73,Z=-18.31,y=1.93,Y=.715,count=8):
    dx,dz=X-x,Z-z
    length=hypot(dx,dz)
    span=length/count
    u=Random(3041).uniform
    def xyz(a,drop,w):
        return x+a*dx/count-w*dz*span/length,y+(Y-y)*a/count+drop*span,z+a*dz/count+w*dx*span/length
    if ivy:
        for i in range(47):
            a=u(.06,count-.129)
            ivy.sprout(*xyz(a,.036,.0),u(.141,.559),u(.131,.408),i%2,u(-.576,.452))
            if i%3==0:
                h=u(.853,1.993)
                ivy.sprout(*xyz(round(a),-.321*h/span,.161),u(.426,.621),h,3,-.729)
        return
    def quad(row,col):
        yard.panel([yard.add(*xyz(*p)) for p in row],col)
    def strip(a,b,v,w,f,g,col):
        for side in (-1,1):
            quad([(a,v,f*side),(b,v,f*side),(b,w,g*side),(a,w,g*side)],col)
        quad([(a,w,g),(b,w,g),(b,w,-g),(a,w,-g)],col)
    strip(0.,count,-.107,-.054,.136,.151,TRIM)
    strip(0.,count,-.054,-.028,.159,.16,LIMESTONE)
    strip(0.,count,-.028,0.,.149,.153,STONE)
    for j in range(count+1):
        strip(j-.115,j+.115,-3.789,-.579,.162,.126,LIMESTONE)
        strip(j-.135,j+.135,-.676,-.641,.14,.147,TRIM)
        strip(j-.136,j+.136,-.641,-.569,.153,.152,STONE)
        if j==count:
            break
        strip(j-.115,j+.115,-.593,-.101,.126,.136,LIMESTONE)
        def arch(i,r):
            t=i*pi/10
            return (j+.5-r*cos(t),-.591+r*sin(t))
        for i in range(10):
            a,b=arch(i,.386),arch(i+1,.386)
            quad([(*a,.128),(*b,.128),(*b,-.128),(*a,-.128)],LIMESTONE)
            for side in [1,-1]:
                e,f=arch(i,.433),arch(i+1,.433)
                quad([(*a,.133*side),(*b,.133*side),(*f,.133*side),(*e,.133*side)],TRIM if i%3==1 else STONE)
                quad([(*e,.131*side),(*f,.131*side),(f[0],-.106,.131*side),(e[0],-.106,.131*side)],LIMESTONE)


def fort(paint):
    tower=Yard()
    u=Random(310).uniform
    bridge(tower,None)
    bridge(tower,None,-.73,-22.241,4.82,-20.12,3.197,3.251,5)
    # Western gatehouse, the high choir, two cloisters and curtain walls.
    for x,y,z,w,h,d in [
        (4.944,3.462,-25.25,3.09,2.316,1.67),(3.591,3.527,-25.09,1.05,1.663,3.721),
        (5.816,3.328,-24.516,1.79,1.219,2.08),(4.672,3.709,-24.578,1.616,2.36,1.191),
        (3.981,3.416,-23.147,3.45,1.377,.362),(4.57,2.261,-22.51,5.182,1.699,.413),
        (7.106,2.102,-22.91,3.783,1.015,.774),(.73,2.11,-23.767,2.38,.992,.567)]:
        tower.slab(x,y,z,w,h,d,STONE)
        tower.slab(x,y+h-.124,z,w+.091,.125,d+.096,TRIM)
        if d>.8:
            tower.courses(x,z,[(y+h,.74*w,COPPER),(y+h+.526,.221*w,COPPER)],4,pi*.25,d/w)
        else:
            for i in range(round(w/.246)):
                tower.slab(x-w*.5+.113+i*.246,y+h,z,.123,.207,d,STONE)
    for index,(x,y,z,h,r) in enumerate([
        (4.94,4.193,-25.645,4.754,.502),(4.39,5.144,-25.42,2.273,.207),
        (5.617,5.296,-25.307,2.111,.212),(5.899,4.194,-24.653,2.61,.328),
        (3.591,4.726,-24.977,2.768,.302),(4.316,4.651,-23.867,2.04,.219),
        (6.871,3.572,-25.71,2.706,.332),(2.644,3.013,-24.786,3.566,.362),
        (2.21,3.036,-23.291,2.233,.256),(5.67,3.901,-23.153,1.936,.245),
        (6.762,2.423,-22.319,1.981,.264),(1.731,2.346,-22.242,1.916,.308),
        (4.7,2.521,-22.196,1.975,.243),(3.073,3.13,-22.061,1.773,.238),
        (8.147,2.576,-22.893,2.021,.317),(-.045,2.069,-24.216,1.631,.241)]):
        series=[(.0,1.12,STONE),(.529,.934,TRIM),(.554,1.182,LIMESTONE),(.619,1.164,TRIM),
                (.644,1.274,COPPER),(.756,.738,COPPER),(.956,.146,TRIM),(1.,.02,TRIM)]
        if index==0:
            series=[(.0,1.,STONE),(.462,.965,TRIM),(.48,1.191,STONE),(.623,1.132,TRIM),
                    (.633,1.223,COPPER),(.711,.725,COPPER),(.757,.621,TRIM),(.773,.57,COPPER),
                    (.994,.064,TRIM),(1.,.015,TRIM)]
        tower.courses(x,z,[(y+a*h,b*r,c) for a,b,c in series],8 if index<9 else 6,u(.0,.47))
    for i in range(9):
        x,z=u(.7,3.1),u(-25.71,-24.672)
        h=u(.54,1.546)
        tower.courses(x,z,[(2.287,.33,LIMESTONE),(2.287+h,.32,COPPER),(2.728+h,.045,COPPER)],4,pi/4)
    tower.export('Great hall, belfries and the two viaducts',paint)


def holm(paint):
    land,mill,leaves=Yard(),Yard(),Yard()
    island(land,leaves,73,0,0,0,2.736,2.096,5.596,26,13,91,.155)
    land.export('Mill headland',paint)
    mill.courses(.0,.0,[(-.129,.49,LIMESTONE),(.141,.477,STONE),(1.311,.253,TRIM),
                          (1.454,.394,OAK),(1.496,.473,COPPER),(1.893,.026,COPPER)],9,.328)
    mill.slab(-.791,-.143,-.213,.528,.651,.784,STONE)
    mill.courses(-.791,-.213,[(.499,.614,OAK),(.823,.106,OAK)],4,pi/4)
    mill.export('Miller’s house',paint)


def wind(paint):
    sail=Yard()
    for i in range(4):
        a=pi*.5*i
        def vertex(x,y,z):
            return sail.add(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)
        for w,h,L,z,col in [(-.034,.046,1.292,.0,OAK),(.049,.244,1.261,.39,TRIM),
                            (.215,.252,1.3,.356,OAK)]:
            sail.panel([vertex(w,z,.0),vertex(h,z,.029),vertex(h,L,.029),vertex(w,L,.0)],col)
        for j in range(6):
            p=.372+.174*j
            sail.panel([vertex(-.036,p,.041),vertex(.259,p,.041),vertex(.259,p+.017,.041),vertex(-.036,p+.017,.041)],OAK)
    sail.export('Sailcloth and battens',paint)


def canopy(paint):
    path=Loft()
    # The split trunk, roots and two leaders have independent inclinations.
    # A shallow fluting follows each branch as it twists.
    paths=[
      [(-2.33,-.51,-3.27,.451),(-2.347,.06,-3.44,.302),(-2.284,.454,-3.38,.203),(-1.975,.907,-3.436,.135),(-1.512,1.267,-3.3,.091),(-.962,1.331,-3.278,.064),(-.476,1.437,-3.19,.039),(.25,1.418,-3.13,.009)],
      [(-2.306,.389,-3.381,.153),(-2.217,.829,-3.278,.117),(-2.283,1.309,-3.046,.068),(-2.021,1.633,-3.258,.026)],
      [(-2.304,.072,-3.319,.228),(-1.971,-.124,-3.187,.103),(-1.661,-.185,-3.177,.058),(-1.332,-.403,-3.273,.022)],
      [(-1.826,1.047,-3.472,.083),(-1.623,1.248,-3.624,.056),(-1.223,1.328,-3.913,.03),(-.693,1.642,-3.86,.009)],
      [(-1.232,1.288,-3.261,.061),(-.803,1.219,-3.28,.027),(-.627,1.25,-3.374,.018),(-.427,1.182,-3.244,.006)]]
    for i,row in enumerate(paths):
        controls,_=curve(row,lambda j,d:4 if i==0 else 3,False)
        def grooves(a,t):
            r=.892+.115*sin(3*a+8*t)+.142*cos(5*a+6*t)
            return cos(a)*r,sin(a)*r
        path.add(controls,13 if i==0 else 7,grooves,lambda t,u,j,length:(u,t))
    path.export('Split oak',paint,'563718')
