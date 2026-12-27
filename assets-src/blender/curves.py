"""Studio aspect profiles and the rig's distance-indexed camera controls.
Bake cyclic Bezier spans to normalized coordinates for the runtime sweep.
"""
import json
from math import pi, cos, sin, tau
from mathutils.geometry import interpolate_bezier
from mathutils import Vector
import bpy


def profile(name, knots):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.resolution_u = 12
    curve.bevel_depth = 1
    curve.bevel_resolution = 4
    spline = curve.splines.new('BEZIER')
    spline.use_cyclic_u = True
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
        b = pts[(i+1)%len(pts)]
        for j,v in enumerate(interpolate_bezier(a.co,a.handle_right,b.handle_left,b.co,3)[:-1]):
            result.append([round(n,5) for n in
                           (v.x/3.5,v.z/2,-v.y,(a.radius+(b.radius-a.radius)*j/2)/2.6)])
    return result


def studio(out):
    wide = [
        (-.368,-.117,.16,.054),(-.306,-.008,.19,.044),(-.21,.025,.20,.023),
        (-.041,.012,.18,.012),(.116,.022,.19,.009),(.286,.114,.14,.019),
        (.389,.222,.09,.047),(.354,.342,.015,.045),(.276,.368,-.095,.037),
        (.18,.273,-.19,.055),(.151,.09,-.21,.052),(-.091,-.109,-.202,.031),
        (-.202,-.246,-.012,.024),(-.149,-.257,.153,.028),(-.02,-.17,.204,.041),
        (.066,-.201,.17,.029),(.082,-.277,.118,.014),(-.036,-.279,.061,.019),
        (-.237,-.341,.034,.052),(-.386,-.257,.097,.047)]
    portrait = [
        (-.39,-.066,.11,.067),(-.31,.01,.16,.05),(-.155,.018,.18,.029),
        (.007,.025,.21,.017),(.182,.095,.19,.012),(.338,.182,.114,.026),
        (.4,.266,.062,.053),(.315,.33,-.042,.052),(.191,.322,-.141,.039),
        (.112,.263,-.166,.05),(.071,.172,-.17,.058),(.018,.066,-.16,.036),
        (-.042,-.03,-.125,.023),(-.123,-.112,-.012,.025),(-.173,-.166,.132,.05),
        (-.247,-.201,.15,.067),(-.335,-.205,.16,.055),(-.398,-.183,.15,.043),
        (-.426,-.146,.155,.033),(-.417,-.105,.138,.04)]
    loop = [(-.374*cos(a), .183*sin(2*a)-.129*cos(a), .186*sin(a),
             .038+.012*cos(2*a)+.006*sin(3*a)) for a in [tau*j/20 for j in range(20)]]
    forms = dict(anchors=profile('Porcelain',wide),portrait=profile('Narrow',portrait),
                 closure=profile('Return',loop))
    (out/'studio.json').write_text(json.dumps(forms,separators=(',',':'))+'\n')

