"""Cubic centreline lofts for transparent strands in a Three.js camera.
Author in X right, Y up, Z toward camera. The closed seam carries the same
normal on both sides, since the mesh is welded before per-loop UVs are set.
"""
from math import tau, sin, cos, atan2
import bpy
from mathutils import Vector, Quaternion


def curve(points, density, cyclic):
    """Interpolate the controls including scalar section radii, without
    overshooting a taper. Return exact ring indices at control stations."""
    curves=[Vector(p[:3]) for p in points]
    widths=[p[3] for p in points]
    n=len(points)
    def at(i):
        return i%n if cyclic else max(0,min(i,n-1))
    def tangent(i):
        v=curves[i]
        incoming=v-curves[at(i-1)]
        outgoing=curves[at(i+1)]-v
        return (incoming.normalized()+outgoing.normalized()).normalized()
    def slope(i):
        a=widths[i]-widths[at(i-1)]
        b=widths[at(i+1)]-widths[i]
        return 2*a*b/(a+b) if a*b>0 else 0.
    path,knots=[],[]
    for i,a in enumerate(curves):
        knots.append(len(path))
        if i==n-1 and not cyclic:
            path.append((a,widths[i]))
            break
        j=at(i+1)
        b=curves[j]
        length=(b-a).length
        steps=density(i,length)
        for k in range(steps):
            t=k/steps
            q=t*t*(3-2*t)
            p=a.lerp(b,q)+t*(1-t)*length*((1-t)*tangent(i)-t*tangent(j))
            w=widths[i]*(1-q)+widths[j]*q+t*(1-t)*((1-t)*slope(i)-t*slope(j))
            path.append((p,w))
    return path,knots


def measure(path):
    distances=[0.]
    for (a,_),(b,_) in zip(path,path[1:]):
        distances.append(distances[-1]+(b-a).length)
    return distances


def frames(path,distances,length,cyclic):
    # Transport the section rather than solving a Frenet frame again at
    # inflections. Spread the residual angle in proportion to arc length.
    tangents=[]
    for i,(p,_) in enumerate(path):
        a=path[i-1][0] if i or cyclic else p
        b=path[(i+1)%len(path)][0] if i+1<len(path) or cyclic else p
        tangents.append(((p-a).normalized()+(b-p).normalized()).normalized())
    normal=Vector((0,0,1)) if abs(tangents[0].z)<.94 else Vector((1,0,0))
    axes=[normal.cross(tangents[0]).normalized()]
    for a,b in zip(tangents,tangents[1:]):
        axes.append((a.rotation_difference(b) @ axes[-1]).normalized())
    if cyclic:
        closing=tangents[-1].rotation_difference(tangents[0]) @ axes[-1]
        correct=atan2(tangents[0].dot(closing.cross(axes[0])),closing.dot(axes[0]))
        axes=[Quaternion(t,correct*d/length) @ x
              for x,t,d in zip(axes,tangents,distances)]
    return [(x,t.cross(x)) for t,x in zip(tangents,axes)]


class Loft:
    def __init__(self):
        self.verts=[]
        self.polys=[]
        self.channels=[]

    def add(self,path,segments,profile,channel,cyclic=False):
        start=len(self.verts)
        distance=measure(path)
        length=distance[-1]+((path[0][0]-path[-1][0]).length if cyclic else 0)
        assert length>0 and min(r for _,r in path)>0
        sections=frames(path,distance,length,cyclic)
        for i,((p,r),(x,y)) in enumerate(zip(path,sections)):
            v=distance[i]/length
            for k in range(segments):
                u=k/segments
                a,b=profile(tau*u,v)
                xyz=p+r*(x*a+y*b)
                self.verts.append((xyz.x,-xyz.z,xyz.y))
            if not i and not cyclic:
                continue
            current=start+i*segments
            prior=start+(i-1)%len(path)*segments
            j=(i-1)%len(path)
            for k in range(segments):
                m=(k+1)%segments
                self.polys.append((prior+k,prior+m,current+m,current+k))
                a=k/segments
                b=(k+1)/segments
                self.channels.extend((channel(distance[j]/length,a,j,length),
                                      channel(distance[j]/length,b,j,length),
                                      channel(v if i else 1,b,i,length),
                                      channel(v if i else 1,a,i,length)))
        if not cyclic:
            for i,indices in [(0,reversed(range(segments))),(len(path)-1,range(segments))]:
                self.polys.append(tuple(start+i*segments+k for k in indices))
                self.channels.extend([channel(distance[i]/length,.5,i,length)]*segments)
        return distance

    def export(self,name,paint,tint):
        geo=bpy.data.meshes.new(name)
        geo.from_pydata(self.verts,[],self.polys)
        assert not geo.validate()
        obj=bpy.data.objects.new(name,geo)
        bpy.context.collection.objects.link(obj)
        paint(obj,tint)
        for f in geo.polygons:
            f.use_smooth=True
        uv=geo.uv_layers.new()
        assert len(uv.data)==len(self.channels)
        for i,(u,v) in enumerate(self.channels):
            # Blender's exporter reflects V when converting to glTF space.
            uv.data[i].uv=(u,1-v)
        geo.update()
        return obj


def section(a,t):
    return cos(a),sin(a)
