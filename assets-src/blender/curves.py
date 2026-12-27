"""Studio aspect profiles and the rig's distance-indexed camera controls.
Bake cyclic Bezier spans to normalized coordinates for the runtime sweep.
"""
import json
from math import pi, cos, sin, tau
from mathutils.geometry import interpolate_bezier
from mathutils import Vector
import bpy


def profile(name, knots, cyclic=True):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.resolution_u = 12
    curve.bevel_depth = 1
    curve.bevel_resolution = 4
    spline = curve.splines.new('BEZIER')
    spline.use_cyclic_u = cyclic
    spline.bezier_points.add(len(knots)-1)
    pts = spline.bezier_points
    for pt, (x,y,z,r) in zip(pts, knots):
        pt.co = (x*3.5,-z,y*2)
        pt.radius = r*2.6
        pt.handle_left_type = pt.handle_right_type = 'AUTO'
    obj = bpy.data.objects.new(name,curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    result = []
    for i,a in enumerate(pts):
        if i == len(pts)-1 and not cyclic:
            result.append(list(knots[-1]))
            break
        b = pts[(i+1)%len(pts)]
        for j,v in enumerate(interpolate_bezier(a.co,a.handle_right,b.handle_left,b.co,3)[:-1]):
            result.append([round(n,5) for n in
                           (v.x/3.5,v.z/2,-v.y,(a.radius+(b.radius-a.radius)*j/2)/2.6)])
    return result


def vessel(name, cage, aspect):
    """Periodic cubic sections. X/Y from top left, depth, half width, relief, shear.
    The minor axis stays on the sight line so the silhouette is independent of
    the forward throw at the two overpasses. Keep the control cage editable.
    """
    def section(t):
        i = int(t)
        u = t-i
        weights = ((1-u)**3, 4-6*u*u+3*u**3, 1+3*u+3*u*u-3*u**3, u**3)
        x,y,z,w,h,s = [sum(weights[j]*cage[(i+j-1) % len(cage)][k]
                            for j in range(4))/6 for k in range(6)]
        return (x-.5,.5-y,z,w,h,s)

    # Bake a compact rail for live re-tessellation at the device's quality level.
    samples = [[round(v,6) for v in section(i/3)] for i in range(len(cage)*3)]
    n, m = len(cage)*14, 48
    vertices, faces = [], []
    unit = min(aspect*1.7,2.6)
    for i in range(n):
        t = i/14
        x,y,z,w,h,s = section(t)
        a,b = section(t-.001), section(t+.001)
        normal = Vector((a[1]-b[1],aspect*(b[0]-a[0]))).normalized()
        for j in range(m):
            angle = tau*j/m
            u,v = cos(angle),sin(angle)
            lateral = w*unit*u
            # A crest travelling around the perimeter, flattened on the return.
            phase = tau*i/n
            flute = .09+.07*cos(phase*4)
            depth = h*unit*(v*(1+.25*u-.32*u*u) + s*u + .11*(2*u*u-1)
                            + flute*(u*u-1)*(1-4*u*u+2*sin(phase*3+1)*u))
            vertices.append((2*x*aspect+normal.x*lateral, depth-z,2*y+normal.y*lateral))
            k, l = i*m, (i+1)%n*m
            q = (j+1)%m
            faces.append((k+j,l+j,l+q,k+q))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.polygons.foreach_set('use_smooth', [True]*len(faces))
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    return samples


def studio(out):
    wide = [
        (.092,.718,.16,.046,.052,-.7), (.130,.569,.20,.046,.061,-.22),
        (.245,.453,.23,.031,.037,.54), (.353,.464,.26,.014,.021,.83),
        (.509,.48,.29,.014,.032,.29), (.677,.485,.27,.031,.056,-.66),
        (.826,.4,.22,.063,.084,-.93), (.90,.251,.12,.046,.051,.46),
        (.853,.112,-.02,.044,.059,.84), (.774,.074,-.086,.027,.051,.34),
        (.678,.172,-.143,.037,.041,-.26), (.578,.352,-.166,.046,.042,-.55),
        (.480,.480,-.175,.016,.021,.06), (.316,.458,-.158,.018,.026,.83),
        (.194,.521,-.136,.032,.037,.57), (.142,.686,-.137,.061,.053,-.36),
        (.293,.855,-.144,.073,.105,-.89), (.424,.77,-.129,.047,.048,.53),
        (.557,.849,-.043,.012,.022,.65), (.626,.766,.076,.014,.018,.32),
        (.504,.662,.219,.029,.046,-.23), (.397,.701,.271,.041,.072,-.38),
        (.271,.828,.253,.022,.049,.74), (.139,.812,.21,.033,.036,.22)]
    portrait = [
        (.064,.567,.025,.073,.091,-.35),(.124,.493,-.052,.061,.078,.31),
        (.274,.488,-.116,.043,.068,.64),(.482,.542,-.144,.026,.036,.06),
        (.678,.556,-.15,.019,.029,-.73),(.869,.457,-.132,.027,.036,-.21),
        (.955,.323,-.084,.052,.079,.28),(.891,.22,.09,.082,.093,.79),
        (.703,.278,.133,.052,.064,.28),(.529,.413,.189,.031,.046,-.41),
        (.379,.55,.198,.038,.056,-.68),(.248,.624,.169,.065,.097,-.24),
        (.104,.621,.11,.089,.098,.41)]
    loop = [(-.374*cos(a), .183*sin(2*a)-.129*cos(a), .186*sin(a),
             .038+.012*cos(2*a)+.006*sin(3*a)) for a in [tau*j/20 for j in range(20)]]
    forms = dict(anchors=vessel('Porcelain',wide,16/9),portrait=vessel('Narrow',portrait,390/844),
                 closure=profile('Return',loop))
    (out/'studio.json').write_text(json.dumps(forms,separators=(',',':'))+'\n')



def chase(out):
    result = []
    for narrow in [False, True]:
        bpy.ops.object.camera_add()
        camera = bpy.context.object
        camera.name = 'Follow portrait' if narrow else 'Follow'
        r = 13.4 if narrow else 16.5
        path = [(sin(2.75)*r,2.76,cos(2.75)*r),
                (8.05 if narrow else 7.23,3.5,-7.43),
                (9.31 if narrow else 7.86,2.73,.67),
                (6.03,1.77,9.05 if narrow else 5.54),
                (2.19,1.25,10.45 if narrow else 5.95),
                (-3.74,.95,9.86 if narrow else 5.44),
                (-9.92 if narrow else -6.25,1.15,2.94),
                (-10.01 if narrow else -6.34,1.52,-.56)]
        for i,(x,y,z) in enumerate(path):
            camera.location = (x,-z,y)
            camera.keyframe_insert(data_path='location',frame=i*12)
        positions = []
        for frame in range(0,85,4):
            bpy.context.scene.frame_set(frame)
            x,y,z = camera.location
            positions.append([round(v,5) for v in (x,z,-y)])
        result.append(positions)
    (out/'chase.json').write_text(json.dumps(result,separators=(',',':'))+'\n')


def network(out):
    # An open filament folds through the projected origin at two different depths.
    trace = [(3.85,-5.34,0,.06),(.14,-2.23,.19,.32),(-.62,-.37,.32,.41),
             (-.37,.45,.24,.31),(.4,.72,.16,.27),(1.52,.51,.03,.074),
             (2.89,.97,.32,.18),(3.79,2.01,.18,.31),(3.36,2.55,-.24,.26),
             (2.44,2.06,-.32,.21),(1.52,.55,.4,.095),(.34,-.55,.72,.23),
             (.41,-1.68,.41,.32),(2.47,-3.4,.3,.11)]
    samples = profile('Signal path',trace,False)
    (out/'signal.json').write_text(json.dumps(samples,separators=(',',':'))+'\n')
