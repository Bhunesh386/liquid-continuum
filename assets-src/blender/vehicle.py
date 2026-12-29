"""Profile lofts for the SB04 expedition vehicle. X is the axle, +Y forward.
The sprung cabin, stub axles and individual wheels have different pivots.
All dimensions in metres. Near and distance meshes share all hard points.
"""
from math import sin, cos, tau, pi
from mathutils import Vector
import bpy
import bmesh

frost = 'D6E2E6'
alloy = '8FADB9'
brushed = 'A4BBC5'
slate = '405562'
edge = '223441'
void = '101C26'
visor = '092839'
rubber = '111D24'
tread = '172832'
machined = '677D86'
amber = 'E5A344'
blue = '70F5FF'
red = 'FB463B'


class Mill:
    def __init__(self, paint, name, origin=0., low=False):
        self.vertices, self.faces, self.styles = [], [], []
        self.paint, self.name, self.origin, self.low = paint, name, origin, low

    def finish(self):
        geo = bpy.data.meshes.new(self.name)
        geo.from_pydata(self.vertices, [], self.faces)
        obj = bpy.data.objects.new(self.name, geo)
        bpy.context.collection.objects.link(obj)
        colors = list(dict.fromkeys(c for c,_ in self.styles))
        for c in colors:
            self.paint(obj,c)
        for f,(color,smooth) in zip(geo.polygons,self.styles):
            f.material_index = colors.index(color)
            f.use_smooth = smooth
        # Multiple disconnected parts, all built as closed manifolds.
        bm = bmesh.new()
        bm.from_mesh(geo)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(geo)
        bm.free()
        geo.update()
        uv = geo.uv_layers.new()
        for face in geo.polygons:
            axis=max(range(3),key=lambda i: abs(face.normal[i]))
            for j in face.loop_indices:
                point=geo.vertices[geo.loops[j].vertex_index].co
                uv.data[j].uv=(point[(axis+1)%3],point[(axis+2)%3])
        if geo.validate():
            raise RuntimeError('Invalid mesh: '+self.name)

    def loft(self, rings, colors, caps=None, smooth=()):
        count = len(rings[0])
        start = len(self.vertices)
        if isinstance(colors,str):
            colors=[colors]*(len(rings)-1)
        for j,ring in enumerate(rings):
            assert len(ring)==count
            self.vertices.extend((x,y,z-self.origin) for x,y,z in ring)
            if j:
                k=start+j*count
                for i in range(count):
                    h=(i+1)%count
                    self.faces.append((k-count+i,k-count+h,k+h,k+i))
                    self.styles.append((colors[j-1],j-1 in smooth))
        if caps is None:
            caps=[colors[0],colors[-1]]
        for base,c in ((start,caps[0]),(start+count*(len(rings)-1),caps[1])):
            self.faces.append(tuple(range(base,base+count)))
            self.styles.append((c,False))

    def press(self, outline, axis, a, b, color, lip=0., trim=None):
        """Press and bevel an arbitrary clipped perimeter."""
        def ring(z,scale=1):
            u0=sum(p[0] for p in outline)/len(outline)
            v0=sum(p[1] for p in outline)/len(outline)
            s=[]
            for u,v in outline:
                p=[u0+(u-u0)*scale,v0+(v-v0)*scale]
                p.insert(axis,z)
                s.append(tuple(p))
            return s
        if not lip or self.low:
            self.loft([ring(a),ring(b)],color)
        else:
            self.loft([ring(a),ring(b+(a-b)*.28),ring(b,1.-lip)],
                      [trim or color,color],[color,color])

    def cuboid(self,x,y,z,w,l,h,color,c=0):
        self.loft([outline(x,w*.5,y-l*.5,y+l*.5,z+d*h*.5,c)
                   for d in (-1,1)],color)

    def post(self,p,q,ra,color,rb=None,n=7):
        a,b=Vector(p),Vector(q)
        v=(b-a).normalized()
        x=v.orthogonal().normalized()
        y=v.cross(x)
        circle=[x*cos(i*tau/n)+y*sin(i*tau/n) for i in range(n)]
        self.loft([[k+r*c for c in circle] for k,r in ((a,ra),(b,rb or ra))],color)


def outline(x,r,rear,nose,z,c):
    c=min(c,r*.92,(nose-rear)*.48)
    if c==0:
        return [(x-r,rear,z),(x+r,rear,z),(x+r,nose,z),(x-r,nose,z)]
    return [(x-r+c,rear,z),(x+r-c,rear,z),(x+r,rear+c,z),(x+r,nose-c,z),
            (x+r-c,nose,z),(x-r+c,nose,z),(x-r,nose-c,z),(x-r,rear+c,z)]


def cabin(paint,low=False):
    m=Mill(paint,'Expedition | sprung cell',1.04,low)
    # Chamfered pressure hull loft, sill and continuous glazing belt.
    rings=[(.617,-1.93,1.98,.702,.15),(.779,-2.18,2.17,.914,.146),
           (.826,-2.289,2.31,1.067,.22),(.872,-2.346,2.326,1.29,.193),
           (.935,-2.317,2.303,1.385,.179),(.946,-2.241,2.08,1.613,.138),
           (.934,-2.213,1.96,1.684,.125),(.857,-1.824,1.456,2.056,.167),
           (.834,-1.686,1.303,2.141,.161),(.775,-1.51,1.213,2.198,.14)]
    m.loft([outline(0,*p) for p in rings],
           [void,edge,void,slate,brushed,frost,visor,frost,brushed])
    # Sloping windscreen mullions and armored sill. Windshield faces +Y.
    for s in [-1,1]:
        def side(outline,x,w,color,lip=0.,trim=None):
            m.press(outline,0,x*s,(x+w)*s,color,lip,trim)

        m.post((.816*s,1.967,1.664),(.707*s,1.433,2.065),.043,brushed,.036,6)
        # The wheel arches bridge the two cheeks and leave room for real travel.
        back=[(-2.455,1.254),(-2.297,1.72),(-1.693,1.858),(-.887,1.68),
              (-.485,1.032),(-.632,1.008),(-.998,1.486),(-2.187,1.496),(-2.364,1.188)]
        front=[(.519,1.026),(.904,1.586),(1.908,1.58),(2.371,1.444),
               (2.387,1.247),(2.224,1.258),(1.964,1.437),(1.043,1.424),(.729,.976)]
        for f in [front,back]:
            side([(y,z-.084) for y,z in f],.763,.616,void)
            side(f,.813,.653,frost,.034,brushed)
        # Door cutlines and small perimeter rebates, boot hatch and sill.
        side([(-1.004,1.68),(-.623,.895),(.686,.895),(1.114,1.596)],
             .812,.147,slate)
        side([(-.982,1.66),(-.636,.979),(-.234,.986),(-.234,1.628)],.938,.031,brushed,.071,frost)
        side([(-.211,1.628),(-.211,.975),(.611,.964),(.99,1.624)],.943,.037,frost,.046,alloy)
        side([(-1.311,1.645),(-2.243,1.71),(-1.658,2.074),(-1.082,2.064)],.794,.148,frost,.056)
        side([(-1.642,1.768),(-1.72,1.936),(-1.421,1.946),(-1.338,1.76)],.939,.024,void)
        for y in (-1.094,-.565,.045,.91):
            m.post((s*.934,y,1.666),(s*.854,y-.102,2.091),.037,alloy if y<0 else edge,n=5)
        m.cuboid(s*.862,-.012,.912,.156,1.315,.085,edge)
        m.cuboid(s*.939,-.462,1.659,.035,1.442,.057,brushed)
        # Suspension pick-ups on the load frame.
        for y in [-1.568,1.568]:
            m.cuboid(s*.658,y,.865,.172,.46,.262,void)
        if not low:
            # A floating access fascia over each flared rear wheel.
            side([(-2.289,1.575),(-2.218,1.675),(-1.692,1.781),
                  (-.994,1.646),(-1.049,1.553),(-2.239,1.551)],1.461,.02,alloy,.044)
            for y,z in [(-2.266,1.595),(-1.998,1.64),(-1.439,1.696),
                        (-1.096,1.598),(-.769,1.355),(.862,1.327),
                        (1.144,1.503),(1.762,1.507),(2.202,1.422)]:
                m.post((s*1.462,y,z),(s*1.488,y,z),.016,slate,n=5)
            # Side vent cartridge, running board, hatch seals and recovery eye.
            side([(-1.48,1.788),(-1.485,1.998),(-1.208,2.013),
                  (-1.163,1.797)],.94,.035,edge)
            for j in range(4):
                m.cuboid(.984*s,-1.332,1.813+j*.047,.021,.242,.021,machined)
            m.cuboid(.983*s,-.027,.886,.172,1.202,.066,machined,.022)
            for y in (-.318,.157):
                m.cuboid(.988*s,y,1.099,.024,.095,.068,alloy)
                m.cuboid(.988*s,y,1.473,.024,.095,.068,alloy)
            for j in [-1,1]:
                m.post((s*.94,j*.57,.856),(s*.66,j*.747,.714),.033,machined,n=5)
            m.post((s*1.301,-2.416,1.294),(s*1.301,-2.453,1.294),.053,amber,n=7)
            # Louver blades, door catches, rivets, recessed mirrors.
            for j in range(4):
                m.cuboid(s*.971,-1.507-j*.012,1.791+j*.041,.025,.251,.015,slate)
            for y in [-.472,-.069]:
                m.cuboid(.988*s,y,1.538,.023,.138,.032,edge)
            for y in (-.82,-.284,-.151,.578,.759):
                for z in (1.149,1.523):
                    if z<1.24 and abs(y)>.6: continue
                    m.post((s*.962,y,z),(s*.993,y,z),.022,slate,n=5)
            m.cuboid(s*.951,.978,1.74,.118,.204,.087,edge,.038)
            m.cuboid(s*1.01,.967,1.731,.044,.153,.067,visor,.019)
            m.cuboid(s*.878,-2.263,1.643,.094,.126,.052,amber)
            m.cuboid(s*.897,-.155,2.078,.035,1.668,.032,brushed)
        # Vertical rear strips and recessed lamps.
        m.cuboid(.757*s,-2.355,1.41,.327,.135,.258,slate,.059)
        m.cuboid(.75*s,-2.438,1.393,.269,.065,.066,red,.023)
        m.cuboid(.577*s,2.286,1.292,.346,.159,.224,edge,.063)
        m.cuboid(.577*s,2.366,1.313,.258,.063,.06,blue,.026)
        if not low:
            m.cuboid(.574*s,2.357,1.23,.228,.046,.027,blue)
            m.post((.576*s,-1.557,2.173),(.574*s,1.129,2.227),.03,slate,n=6)
            m.cuboid(.431*s,-2.326,1.108,.145,.126,.064,machined)
    # Nose grille, armored kick plate and the rear service door.
    m.cuboid(0,2.307,1.209,.823,.091,.274,void,.042)
    m.cuboid(0,2.353,1.302,.649,.036,.034,blue)
    if not low:
        for j in range(4):
            m.cuboid(0,2.364,1.097+.048*j,.678,.021,.014,slate)
        m.post((0,1.96,1.677),(0,1.45,2.061),.016,edge,n=5)
    m.press([(-.68,1.334),(.68,1.334),(.62,1.86),(-.62,1.86)],1,-2.12,-2.349,brushed,.067,edge)
    m.cuboid(0,-2.362,1.705,1.145,.097,.209,void,.037)
    if not low:
        for s in (-1,1):
            m.cuboid(s*.46,-2.368,1.46,.138,.061,.062,slate,.022)
            m.cuboid(s*1.09,-2.377,1.363,.307,.074,.114,edge,.031)
            m.cuboid(s*1.082,-2.42,1.374,.242,.064,.054,slate,.019)
            for j in range(3):
                x=s*(.145+j*.17)
                m.post((x,-2.31,1.587),(x,-2.376,1.587),.022,slate,n=5)
        m.cuboid(0,-2.371,1.335,1.14,.058,.057,slate)
        for j in range(7):
            m.cuboid(0,-2.401,1.771-j*.016,1.02,.024,.006,edge)
    m.cuboid(0,-2.398,1.716,.962,.041,.127,visor,.019)
    m.cuboid(0,-2.297,1.152,1.47,.17,.164,void,.032)
    # Roof instrument base and an asymmetric ranging mast.
    m.cuboid(0,-.299,2.194,1.457,1.8,.12,edge,.104)
    m.cuboid(0,-.752,2.29,1.122,.526,.227,frost,.131)
    m.cuboid(0,-.752,2.312,1.141,.354,.061,slate)
    m.cuboid(0,.209,2.257,.909,.501,.148,slate,.085)
    for x,y,h in ((-.219,.105,.62),(.31,.214,.329)):
        m.post((x,y,2.298),(x,y,2.401),.101,void,.074,n=8)
        m.post((x,y,2.37),(x,y,2.34+h),.052,edge,.051,n=7)
        m.post((x,y,2.32+h*.67),(x,y,2.332+h),.082,visor,.075,n=8)
        m.post((x,y,2.332+h),(x,y,2.355+h),.087,alloy,.057,n=8)
    if not low:
        m.post((0,1.919,1.641),(0,2.266,1.392),.026,slate,n=6)
        m.cuboid(0,.37,2.365,.562,.303,.086,alloy,.072)
        m.cuboid(0,-.745,2.407,1.081,.38,.038,brushed,.104)
        for s in [-1,1]:
            m.cuboid(.601*s,-.66,2.301,.164,.811,.114,slate,.062)
            m.cuboid(.675*s,-.689,2.309,.059,.677,.043,visor)
            m.cuboid(.829*s,.491,2.074,.072,.538,.046,edge)
            for j in range(4):
                m.cuboid(.704*s,-.978+j*.163,2.311,.009,.03,.068,frost)
        for i in range(5):
            m.cuboid(0,.259+i*.053,2.413,.454,.025,.015,slate)
        for i in range(5):
            m.cuboid(0,-1.235-.089*i,2.168,1.331,.047,.061,slate)
    m.finish()


def tire(paint,low=False):
    # One exterior face per wheel, so the inner liner can stay light.
    m=Mill(paint,'Arctic | beadlock and chevrons',low=low)
    n=18 if low else 28
    contour=[(-.316,.211),(-.306,.48),(-.249,.616),(.217,.615),
             (.284,.589),(.331,.516),(.338,.452),(.311,.393),
             (.353,.389),(.352,.362),(.333,.345),(.297,.323),
             (.277,.198),(.31,.171),(.318,.119),(.356,.091)]
    colors=[rubber,rubber,tread,tread,rubber,rubber,rubber,edge,slate,void,edge,void,slate,edge,machined]
    if low:
        contour=contour[:5]+[contour[6],contour[8],contour[11],contour[-1]]
        colors=[rubber,rubber,tread,tread,rubber,slate,edge,void]
    m.loft([[(x,r*cos(i*tau/n),r*sin(i*tau/n)) for i in range(n)] for x,r in contour],
           colors,[rubber,slate],list(range(len(colors))))
    # Self-cleaning alternating shoulders. End facets are beveled inward.
    count=14 if low else 24
    for j in range(count):
        theta=j*tau/count
        if low:
            pairs=[(-.287,.287)]
        else:
            pairs=[(-.317,.012),(.02,.317)]
        for l,r in pairs:
            sign=-1 if l<0 else 1
            rings=[]
            for k,radius in enumerate((.563,.673)):
                lug=[]
                for x,a in [(l,-1),(r,-1),(r,1),(l,1)]:
                    outer=abs(x)>.21
                    tilt=(a*(.081 if k else .126)+(.067 if outer else -.061)
                          +sign*(.032 if j%2 else -.032))
                    q=theta+tilt
                    h=radius-(.036 if outer else .0)
                    lug.append((x*(.972 if k else 1.037),h*cos(q),h*sin(q)))
                rings.append(lug)
            m.loft(rings,tread)
    if not low:
        for j in range(9):
            y,z=.296*cos(tau*j/9),.296*sin(tau*j/9)
            m.post((.288,y,z),(.324,y,z),.021,machined,n=5)
        for j in range(6):
            y,z=.142*cos(tau*j/6),.142*sin(tau*j/6)
            m.post((.307,y,z),(.328,y,z),.019,slate,n=5)
    m.finish()


def rocker(paint):
    # Inner pivots at the origin. +X is the direction toward the tire.
    m=Mill(paint,'Corner | wishbones and damper')
    for y in [-.198,.198]:
        m.post((0,y,-.072),(.619,0,-.29),.058,slate,.045,n=5)
        m.post((.0,y,.073),(.617,0,-.181),.046,edge,.034,n=5)
    m.post((.29,0,.212),(.488,0,-.043),.078,slate,n=7)
    m.post((.48,0,-.045),(.625,0,-.235),.046,brushed,n=7)
    m.post((0,0,0),(.608,0,-.235),.061,void,.085,n=7)
    m.finish()
