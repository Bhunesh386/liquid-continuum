"""Periodic glacial fracture plates for the lip, canyon and crystal macro.
Red records the facet slope, green the sharp breaks, blue the internal frost.
"""
import bpy
import numpy as np
from atmosphere import noise


def facets(x,y,n,seed):
    rng=np.random.default_rng(seed)
    cells=rng.random((n,n,3),dtype=np.float32)
    px,py=x*n,y*n
    i,j=np.floor(px).astype(np.int32),np.floor(py).astype(np.int32)
    f=px*0+9
    g=f.copy()
    shade=0.
    for u in (-1,0,1):
        for v in (-1,0,1):
            sample=cells[(j+v)%n,(i+u)%n]
            dx=i+u+.08+.84*sample[:,:,0]-px
            dy=j+v+.08+.84*sample[:,:,1]-py
            d=dx*dx+dy*dy
            g=np.minimum(g,np.maximum(f,d))
            shade=np.where(d<f,.73*sample[:,:,2]+.14+.25*dx+.12*dy,shade)
            f=np.minimum(f,d)
    return shade,np.sqrt(g)-np.sqrt(f)


def bake(out,n=768):
    a=(np.arange(n,dtype=np.float32)+.5)/n
    x,y=np.meshgrid(a,a)
    # Periodic, slightly sheared cuts with a hierarchy of physical scales.
    u=x+.02*np.sin(y*12.566)+.017*(noise(x,y,14,3)-.5)+.002*(noise(x,y,87,8)-.5)
    v=y+.018*(noise(y,x,9,5)-.5)
    primary,split=facets(u,v,6,54)
    minor,chip=facets(v,-u,17,79)
    flakes,dust=facets(u,v,39,123)
    g=noise(x,y,7,610)
    s=noise(x,y,223,710)
    pixels=np.ones((n,n,4),np.float32)
    pixels[:,:,0]=np.clip(.62*primary+.29*minor+.09*flakes,0.,1.)
    pixels[:,:,1]=np.clip(np.exp(-split*81.)+.58*np.exp(-chip*38.)+.31*np.exp(-dust*12.)*g,0,1)
    pixels[:,:,2]=np.clip((1.-split)*.23+.14*(1.-chip)+g*.49+.20*(s-.5)+s*s*.23,0,1)
    image=bpy.data.images.new('Frozen | cleavage', n,n,alpha=False)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw=str(out/'cleavage.webp')
    image.file_format='WEBP'
    image.save()
    bpy.data.images.remove(image)
