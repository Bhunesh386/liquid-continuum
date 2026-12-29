"""THAWLINE. Two cutbanks on the driving rail, and the distant divide.
Axes in the loft are site-space until the final conversion to Blender Z-up.
Only the distant, inaccessible massif goes into the cylindrical light plate.
"""
from math import cos, sin, exp
from random import Random

import bpy
import numpy as np
from atmosphere import noise


def gorge(paint):
    verts, faces, st = [], [], []
    # Spillway, talus, overhang, shelves under the snow, then a broken crest.
    slope = [(0.,-4.9),(.053,-3.6),(.098,-1.11),(.117,-.76),
             (.214,-.29),(.264,.88),(.294,1.12),(.475,.94),
             (.501,1.37),(.591,3.38),(.711,4.26),(.821,4.36),
             (.861,5.18),(.882,8.29),(.953,8.76),(1,10.06)]
    for side in (1,-1):
        rand = Random(128+side)
        start = len(verts)
        count = 142
        for i in range(count+1):
            # Concentrate edge loops around the reach the camera passes.
            t = i/count*2-1
            z = 50*t+64*t**3-17
            foot = 12.7+.91*sin(z*.14+side)+.47*cos(z*.37+1.4*side)
            foot += .072*max(0,abs(z+18)-37)
            foot -= min(1.,max(0,(z+5)/18))*2.19 if side==1 else 0.
            brow = 18+6.57*sin(.087*z+1.24*side)+3.71*cos(.236*z-side)
            brow *= 1.+.33*exp(-((z-3)/15)**2) if side==1 else .76
            brow *= 1.-.73*min(1.,(max(0,abs(z+18)-32)/69)**2)
            crest = max(5.6,brow)+1.35*cos(1.217*z)+rand.uniform(-.9,.9)
            cut = .68*sin(z*.741-.3*side)+.51*sin(z*2.435)+rand.uniform(-.21,.21)
            fault = .78*sin(z*.13+side)+.91*cos(z*.36)
            for j,(q,x) in enumerate(slope):
                r = q+.037*sin(q*9.1+z*.43)+q*.053*sin(.827*z-side)
                shelf = 1.65*sin(.117*z+side+1.21*q)
                X = foot+x+cut*(.32+.64*r)+r*shelf+rand.uniform(-.33,.33)
                Y = -.735+crest*r+rand.uniform(-.11,.12)
                Z = z+fault*(q-.47)+.11*rand.uniform(-1,1)
                verts.append((side*X,-Z,Y))
                st.append((Z*.043,1-q))
                if i*j:
                    k = start+i*len(slope)+j
                    f = (k-len(slope)-1,k-1,k,k-len(slope))
                    faces.append(f if side==1 else f[::-1])
        # The dive looks down behind the crest. Carry each ridge into
        # several receding hanging valleys instead of leaving its back open.
        loft=len(verts)
        for i in range(0,count+1,2):
            X,Y,H=verts[start+(i+1)*len(slope)-1]
            for j,(width,fall) in enumerate(((0,-1.),(3,1),(9,-2),(15,-3),(26,9),(42,13),(62,8))):
                split=rand.uniform(-1.36,1.36)
                crest=sin(Y*.21+side+j*.32)+.42*cos(Y*.7+.4*j)+.4*sin(2.31*Y-.84)
                height=H*(1-j*.146)+fall+(.62+j*.67)*crest+split
                verts.append((X+side*(width-.61),Y,max(.2,height)))
                st.append((-Y*.043,1-j*.2))
                if i and not j:
                    end=start+(i+1)*len(slope)-1
                    k=loft+(i//2)*7
                    for f in [(k-7,end-2,end-1),(k-7,end-1,k),(end-1,end,k)]:
                        faces.append(f if side==1 else f[::-1])
                if i*j:
                    k=loft+(i//2)*7+j
                    f=(k-8,k-1,k,k-7)
                    faces.append(f if side==1 else f[::-1])
    mesh = bpy.data.meshes.new('Ablation shelves')
    mesh.from_pydata(verts,[],faces)
    mesh.validate()
    obj = bpy.data.objects.new('Windward and leeward banks',mesh)
    bpy.context.collection.objects.link(obj)
    paint(obj,'427591')
    uv=mesh.uv_layers.new()
    for loop in mesh.loops:
        uv.data[loop.index].uv = st[loop.vertex_index]
    for f in mesh.polygons:
        f.use_smooth = True


def divide(out, width=3072, height=322):
    # Parallel-profile rasterisation of three overlapping alpine ridges.
    # Erode toward each valley with increasingly fine ridged noise. Each row
    # carries real slope light, snow accumulation and a back-scattered edge.
    atlas=np.zeros((height,width,4),np.float32)
    x,y=np.meshgrid(np.arange(width,dtype=np.float32)/width,
                    np.linspace(0,.138,153,dtype=np.float32))
    column=np.arange(width)
    for i in range(3):
        u=x+.007*(noise(x,y,37,47+i)-.5)+.002*(noise(x,y,92,31+i)-.5)
        v=y+.004*(noise(y,x,56,63+i)-.5)
        rock=np.zeros_like(x)
        for j in range(7):
            f=1-abs(2*noise(u,v,13*(2**j),41+11*i+j)-1)
            rock+=f*(.557**j)
            u+=.0011*(f-.5)
        span=np.exp(-((y-.038)/.063)**2)
        mass=(.086+.261*noise(x,y,8,5+i)+.158*rock)*span
        scale=(.92,.755,.55)[i]
        h=(mass-.105)*scale-.058*i
        dy,dx=np.gradient(h,.138/152,1/width)
        slope=np.sqrt(dx*dx+dy*dy)
        key=np.clip((.97*dx-.41*dy+3)/np.sqrt(16+slope**2),0,1)
        snow=np.clip(.68+.46*key+1.15*h-.053*slope+.173*dy,0,1)
        brightness=np.clip(.012+.68*key+.55*snow+.15*rock,0,1)
        blue=np.stack([.07+.94*brightness,.217+.822*brightness,.316+.734*brightness],axis=-1)
        depth=(.544-.193*i)+(.15+.051*i)*np.clip(1-h/.17,0,1)
        lit=blue+(np.array([.818,.923,.992],np.float32)-blue)*depth[:,:,None]
        row=np.clip(np.rint((h+.074)*height/.59).astype(np.int32),0,height-1)
        for j in range(len(y)):
            last=row[j-1] if j else np.zeros(width,dtype=np.int32)
            span=row[j]-last
            # A slab faces the lens on descending slopes. Skip occluded backs.
            for d in range(max(1,int(np.max(-span)+1))):
                ids=column[-span>=d]
                if not ids.size:
                    continue
                q=row[j,ids]+d
                atlas[q,ids,:3]=lit[j,ids]
                atlas[q,ids,3]=1
    # Extend the lit boundary through transparent texels before WebP
    # compression to avoid a dark matte around the skyline.
    for j in range(1,height):
        empty=atlas[j,:,3]==0
        atlas[j,empty,:3]=atlas[j-1,empty,:3]
    img=bpy.data.images.new('Cylindrical light | distant divide',width,height,alpha=True)
    img.colorspace_settings.name='Non-Color'
    img.pixels.foreach_set(atlas.ravel())
    img.filepath_raw=str(out/'divide.webp')
    img.file_format='WEBP'
    img.save()
    bpy.data.images.remove(img)


def ablation(out,n=896):
    """Pack wall aspect, slope and eroded depth. Periodic in both axes."""
    v=(np.arange(n,dtype=np.float32)+.5)/n
    x,y=np.meshgrid(v,v)
    # Inclusions undercut the grain. Runnels flow over several adjoining beds.
    u=x+.096*(noise(x,y,4,153)-.5)+.018*(noise(x*2,y,12,3)-.5)
    v=y+.109*(noise(y,x,4,511)-.5)+.021*(noise(x,y,14,1)-.5)
    trough=np.zeros_like(x)
    bench=np.zeros_like(x)
    for j in range(6):
        step=4*2**j
        cut=noise(3*u,v,step,917+j)
        wall=np.abs(2.*cut-1.)**.57
        trough+=wall*(.56**j)
        bench+=noise(u,2*v,step,13+j)*(.648**j)
        u+=.0017*(wall-.5)
        v+=.0013*(cut-.5)
    dust=noise(x,y,299,37)
    field=.67*trough+.46*bench+.037*dust
    across=np.roll(field,1,1)-np.roll(field,-1,1)
    down=np.roll(field,-1,0)-np.roll(field,1,0)
    pixel=np.ones((n,n,4),np.float32)
    pixel[:,:,0]=.5+.39*np.tanh(4.12*across)
    pixel[:,:,1]=.5+.39*np.tanh(5.27*down)
    pixel[:,:,2]=np.clip(.84*field-.58+.09*(dust-.5),0,1)
    image=bpy.data.images.new('Ablation | normals and occlusion',n,n,alpha=False)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(pixel.ravel())
    image.filepath_raw=str(out/'ablation.webp')
    image.file_format='WEBP'
    image.save()
    bpy.data.images.remove(image)
