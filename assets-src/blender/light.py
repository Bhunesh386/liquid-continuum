"""A studio radiance probe and a focused floor, baked together as linear data.
No external maps or rendered site frames. Blender ships NumPy, so the same
source can regenerate the atlas with Blender in the background.
"""
import bpy
import numpy as np


def smooth(x, a, b):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def lighting(n):
    # Octahedral map. Put its seam on the wall facing the lens, outside
    # the banks of strip lights. Rectangular sources share an architectural tilt.
    a = np.linspace(-1+1/n, 1-1/n, n, dtype=np.float32)
    x, y = np.meshgrid(a, a)
    z = 1-np.abs(x)-np.abs(y)
    x, y = (np.where(z < 0, np.sign(x)*(1-np.abs(y)), x),
            np.where(z < 0, np.sign(y)*(1-np.abs(x)), y))
    scale = 1/np.sqrt(x*x+y*y+z*z)
    x, y, z = x*scale, y*scale, z*scale
    h = -.295*x+.906*y+.304*z
    w = .927*x+.342*y-.103*z
    s = .358*x-.241*y+.903*z

    def lamp(t, centre, width, fall):
        return 1-smooth(np.abs(t-centre), width-fall, width+fall)

    def col(rgb, v):
        return np.array(rgb, np.float32)*v[:,:,None]

    # Long upper windows and their lower bounce. Use dark intervening flags
    # so that refraction reads against the white cyclorama.
    rgb = col((.012,.033,.055), 1+.58*w)
    rgb += col((.22,.28,.33), smooth(h, .07, .8))
    rgb += col((1.84,1.96,2.05), lamp(h,.645,.169,.098)*(.83+.47*w))
    rgb += col((.56,.64,.72), lamp(h,-.548,.273,.171))
    rgb += col((.47,.51,.54), lamp(s,.331,.152,.13)*smooth(w,-.41,.32))
    rgb *= 1-.94*lamp(s,-.56,.13,.067)[:,:,None]
    rgb *= 1-.87*lamp(w,.44,.174,.104)[:,:,None]
    rgb += col((2.93,3.1,3.26), lamp(h,.37,.026,.025)*(.68-.45*w))
    rgb += col((.34,.42,.48), lamp(h,.26,.055,.044))
    rgb += col((2.2,2.4,2.6), lamp(w,.76,.048,.045)*(.66+.45*h))
    rgb += col((.13,.73,1.0), lamp(w,.64,.038,.035)*smooth(-h,-.47,.17))
    rgb += col((2.8,3.,3.29), lamp(s,-.26,.033,.02)*smooth(-w,-.37,.63))
    rgb += col((.16,.79,1.06), lamp(s,-.174,.059,.052)*smooth(h,-.36,.51))
    rgb += col((1.56,1.77,1.86), lamp(h,-.78,.072,.063))
    rgb += col((.11,1.37,2.04), lamp(h,-.36,.042,.026)*smooth(w,-.16,.69))
    # A second, perpendicular softbox provides the silver at the short end.
    rgb += col((.89,.98,1.05),lamp(w,-.63,.105,.046)*smooth(s,.09,.44))
    return .5*np.sqrt(rgb)


def caustic(n):
    # Ray density of shallow crossed capillary waves on a receiver seen at
    # grazing incidence. Accumulate by tiles so no full ray buffer is needed.
    h = n//2
    result = np.zeros((h,n),np.float32)
    for tile in range(20):
        a = np.linspace(-.2,1.2,n*7,dtype=np.float32)
        b = np.linspace(-.4+tile*.09,-.31+tile*.09,h//2,endpoint=False,dtype=np.float32)
        x,y = np.meshgrid(a,b)
        rx,ry = x.copy(),y.copy()
        for u,v,amp,offset in [(22,9,.047,1.3),(-8,14,.065,1.1),(13,21,.022,.74),
                                (27,-18,.017,1.8),(39,12,.008,.53)]:
            ray = amp*np.cos(x*u+y*v+offset)
            rx += ray*u/22
            ry += ray*v/11
        px = np.int32(rx*n)
        py = np.int32(ry*h)
        valid = (px>=0)&(px<n)&(py>=0)&(py<h)
        result += np.bincount(py[valid]*n+px[valid], minlength=h*n).reshape(h,n)
    def blur(x,n):
        for _ in range(n):
            x = (.4*x+.15*(np.roll(x,1,0)+np.roll(x,-1,0)+np.roll(x,1,1)+np.roll(x,-1,1)))
        return x
    a = blur(result/result.mean(),3)
    b = blur(a,19)
    # Light, penumbra, and irradiance of the wider pool.
    return np.stack((np.clip((a-.55)*.298,0,1),np.clip((b-.44)*.5,0,1),
                     np.clip(.33*blur(b,45),0,1)),axis=2)


def bake(out):
    n = 512
    pixels = np.ones((n+n//2,n,4),np.float32)
    pixels[:n,:,:3] = lighting(n)
    pixels[n:,:,:3] = caustic(n)
    image = bpy.data.images.new('Studio | back and floor', n, n+n//2, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw = str(out/'studio.webp')
    image.file_format = 'WEBP'
    image.save()
    bpy.data.images.remove(image)
