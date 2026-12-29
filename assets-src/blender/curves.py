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


def studio(out):
    from optical import bake
    loop = [(-.374*cos(a), .183*sin(2*a)-.129*cos(a), .186*sin(a),
             .038+.012*cos(2*a)+.006*sin(3*a)) for a in [tau*j/20 for j in range(20)]]
    bake(out, profile('Return',loop))


def chase(out):
    result = []
    for narrow in [False, True]:
        bpy.ops.object.camera_add()
        camera = bpy.context.object
        camera.name = 'Follow portrait' if narrow else 'Follow'
        # Stay on the outside of the bend while the vehicle passes us.
        # The far sweep is wide, the rear angle tightens toward wheel height.
        path = [(-7.61,4.08,-18.97),(1.81,4.12,-12.42),(8.07,3.39,-5.39),
                (8.36,2.84,3.72),(5.05,2.41,10.96),(4.29,1.44,8.45),
                (7.11,1.23,5.21),(8.02,1.55,1.23)] if narrow else [
                (-6.21,4.08,-17.86),(2.40,3.79,-11.16),(7.35,3.08,-4.57),
                (7.41,2.72,2.74),(4.33,1.93,7.17),(3.37,1.02,5.61),
                (5.73,1.17,3.32),(6.86,1.57,.12)]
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
