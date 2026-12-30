"""Draw and sample the SB09 kilned glass ridges.

The drawing plane is authored in a local 686 x 780 grid. Each station has
its own radius. Blender's automatic Bezier handles shape the centreline.
Export arc-length samples instead of a baked tube: in the browser each tip
must be able to grow back along this same curve and continue into SB10.
"""
from math import sin, cos, pi
from mathutils.geometry import interpolate_bezier
from mathutils import Vector
import json
import bpy


RAILS = [
    [(326,62,7),(367,64,10),(429,81,11),(482,108,10),(513,134,6)],
    [(237,94,10),(297,85,13),(369,91,13),(452,115,14),(512,149,12),(547,185,6)],
    [(175,130,12),(244,112,14),(317,110,15),(402,126,15),(481,152,14),(546,191,12),(576,224,6)],
    [(104,198,11),(153,168,15),(243,142,16),(345,137,16),(446,156,15),(524,191,14),(588,256,7)],
    [(77,262,14),(134,220,16),(211,186,15),(308,163,15),(403,163,17),(495,188,16),(567,236,15),(610,301,8)],
    [(59,327,16),(134,295,17),(218,233,16),(312,193,16),(406,184,15),(484,199,14),(572,257,15),(632,359,8)],
    [(37,420,14),(75,382,19),(159,332,18),(242,260,16),(328,217,16),(416,212,16),(507,241,16),(594,318,16),(646,422,8)],
    [(43,499,14),(81,450,18),(185,372,19),(263,294,17),(348,248,17),(427,243,16),(509,276,16),(586,353,16),(651,471,9)],
    [(82,589,18),(92,546,21),(149,486,20),(245,400,19),(301,324,18),(368,279,17),(449,276,17),(535,336,16),(614,456,16),(648,535,9)],
    [(140,677,14),(141,625,20),(189,569,21),(263,509,20),(303,459,20),(329,373,19),(369,322,17),(428,304,17),(510,346,18),(575,437,17),(621,591,12)],
    [(194,703,17),(201,641,21),(259,583,21),(320,539,21),(350,474,19),(367,389,17),(414,346,17),(472,349,18),(541,432,18),(577,545,17),(572,618,15),(551,656,10)],
    [(252,726,15),(269,663,20),(329,605,22),(379,558,22),(395,509,19),(395,427,18),(423,386,17),(468,381,16),(518,440,16),(546,535,17),(520,646,17),(457,704,16),(382,742,10)],
    [(313,743,18),(338,691,20),(392,654,21),(443,610,22),(454,553,21),(431,473,19),(430,433,17),(460,416,15),(487,443,14),(511,517,14),(509,585,12),(476,636,8)],
]


def whorl(out=None):
    result = []
    for i, rail in enumerate(RAILS):
        data = bpy.data.curves.new(f'Ridge {i+1:02d}', 'CURVE')
        data.dimensions = '3D'
        data.twist_mode = 'MINIMUM'
        data.resolution_u = 12
        data.bevel_depth = 1.
        data.bevel_resolution = 4
        data.use_fill_caps = True
        spline = data.splines.new('BEZIER')
        spline.bezier_points.add(len(rail)-1)
        points = spline.bezier_points
        for j, (point, (x, y, radius)) in enumerate(zip(points, rail)):
            a = (x-346)/362
            b = (416-y)/362
            t = j/(len(rail)-1)
            # Offset neighbouring shoulders in depth. The top curls away
            # while the left lobes roll towards the observer.
            depth = .318*(1-a*a-.814*b*b) - .082*a - .139*b
            depth += .051*cos(2.36*i+3.34*t)+.026*sin(9*t+i)
            point.co = (a, -depth, b)
            point.radius = radius/362
            point.handle_left_type = 'AUTO'
            point.handle_right_type = 'AUTO'
        obj = bpy.data.objects.new(data.name, data)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.update()
        samples = []
        for j in range(len(rail)-1):
            p, q = points[j], points[j+1]
            segment = interpolate_bezier(p.co,p.handle_right,q.handle_left,q.co,25)
            for k, v in enumerate(segment):
                if j and k == 0:
                    continue
                length = samples[-1][0]+(v-samples[-1][1]).length if samples else 0.
                u = k/24
                weight = u*u*(3-2*u)
                samples.append((length,v,p.radius*(1-weight)+q.radius*weight))
        # Quantize the editable tracks in 1/10000 of the studio half-height.
        count = max(13, round(samples[-1][0]*14))
        section = []
        k = 1
        for j in range(count+1):
            at = j*samples[-1][0]/count
            while k < len(samples)-1 and samples[k][0] < at:
                k += 1
            s, p, a = samples[k-1]
            e, q, b = samples[k]
            t = (at-s)/(e-s)
            v = p.lerp(q,t)
            section += [round(u*10000) for u in (v.x,v.z,-v.y,a+t*(b-a))]
        result.append(section)
    if out is not None:
        (out/'whorl.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf8')
