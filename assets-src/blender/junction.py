"""A continuous travelling fork. Skin a sparse volume, fair shoulders in
Catmull-Clark and transfer the branch distance field onto the smooth walls."""
import bpy
import numpy as np
from loft import measure


class Fork:
    def __init__(self):
        self.coords=[]
        self.labels=[]
        self.edges=[]
        self.anchors={}

    def append(self,name,anchor,path,knots,offset,tip):
        d=measure(path)
        # Each vertex around the split must share the original stem. Bracket
        # the widened Y with two shoulder rings before the next station.
        previous=self.anchors[anchor] if anchor else None
        for i,(point,r) in enumerate(path):
            if i==0 and anchor:
                self.anchors[name+'0']=previous
                continue
            if i not in knots and i<knots[-1]:
                if i%2 or (name=='a' and min(abs(i-knots[3]),abs(i-knots[2]))<4):
                    continue
                if anchor and d[i]<.195:
                    continue
                # Protect the thin shoulders at the interpolation keys.
                if min(abs(d[k]-d[i]) for k in knots)<.086:
                    continue
            if i>knots[-1] and i-knots[-1] not in (2,4,6,8):
                continue
            k=len(self.coords)
            if i in knots:
                self.anchors[name+str(knots.index(i))]=k
            self.coords.append((point.x,-point.z,point.y))
            self.labels.append((offset+d[i],r))
            if previous is not None:
                self.edges.append((previous,k))
            previous=k

    def export(self,paint,compact=False):
        data=bpy.data.meshes.new('Signal | shared wall')
        data.from_pydata(self.coords,self.edges,[])
        obj=bpy.data.objects.new(data.name,data)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active=obj
        skin=obj.modifiers.new('Pressure at the forks','SKIN')
        skin.use_smooth_shade=True
        skin.branch_smoothing=.67
        for i,(_,r) in enumerate(self.labels):
            v=data.skin_vertices[0].data[i]
            v.radius=(r*1.12,r*1.03)
            v.use_root=i==0
        sub=obj.modifiers.new('Continuous neck and shoulder','SUBSURF')
        sub.levels=sub.render_levels=2
        for m in (skin,sub):
            bpy.ops.object.modifier_apply(modifier=m.name)
        # Skin inserts many redundant stations in long, narrow stems.
        # Preserve the curved seat and spend the triangles near the split.
        obj.data.calc_loop_triangles()
        dec=obj.modifiers.new('Retain shoulder curvature','DECIMATE')
        dec.ratio=min(1.,(2912 if compact else 6672)/len(obj.data.loop_triangles))
        dec.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=dec.name)
        geo=obj.data
        paint(obj,'A9E7FF')
        xyz=np.array([v.co[:] for v in geo.vertices])
        best=np.full(len(xyz),np.inf)
        uv=np.zeros((len(xyz),2))
        for i,j in self.edges:
            a,b=np.array(self.coords[i]),np.array(self.coords[j])
            v=b-a
            delta=xyz-a
            t=np.clip(np.sum(delta*v,axis=1)/np.dot(v,v),0,1)
            distance=np.sum((delta-t[:,None]*v)**2,axis=1)
            mask=distance<best
            best[mask]=distance[mask]
            s,r=self.labels[i]
            e,w=self.labels[j]
            uv[mask,0]=(s+(e-s)*t[mask])/12.
            uv[mask,1]=1-(r+(w-r)*t[mask])/.22
        tex=geo.uv_layers.new()
        for loop in geo.loops:
            tex.data[loop.index].uv=uv[loop.vertex_index]
        for f in geo.polygons:
            f.use_smooth=True
        geo.update()
