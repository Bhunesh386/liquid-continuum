"""Local density fields for a bent storm front and broken snow cloud.
Use two values of the same texture at an offset for relief and eclipsing.
"""
import bpy
import numpy as np


def mix(a,b,k):
    return a+(b-a)*k


def noise(x,y,n,seed):
    grid = np.random.default_rng(seed).random((n,n),dtype=np.float32)
    i,j = np.floor(x*n).astype(np.int32), np.floor(y*n).astype(np.int32)
    u,v = x*n-i,y*n-j
    u,v = u*u*(3-2*u),v*v*(3-2*v)
    return mix(mix(grid[j%n,i%n],grid[j%n,(i+1)%n],u),
               mix(grid[(j+1)%n,i%n],grid[(j+1)%n,(i+1)%n],u),v)


def cloud(x,y,rough=0.57):
    a,b,s=0,1,0
    for k in range(8):
        a += b*noise(x,y,5*2**k,26+k)
        s += b
        b *= rough
        x,y=.8*x-.6*y,.6*x+.8*y
    return a/s


def sky(x,y):
    x=x-.5
    y=y-.5
    x+=.065*(noise(x,y,8,16)-.5)+.021*(noise(x,y,24,19)-.5)
    y+=.051*(noise(x,y,6,32)-.5)+.018*(noise(x,y,32,4)-.5)
    r=np.sqrt(x*x+y*y)
    angle=np.arctan2(y,x)
    twist=6.5*np.exp(-4.3*r)+.22*(noise(x,y,8,13)-.5)
    u,v=np.cos(angle+twist)*r,np.sin(angle+twist)*r
    stratum=cloud(u*2,v*1.6,.71)
    swirls=.5+.5*np.cos(5*(angle+twist)+2.1*stratum+np.sin(11*angle+8*twist))
    outer=.5+.5*np.cos(13*(angle+twist)+3.6*stratum)
    wall=(.42+.33*swirls+.19*outer)*np.exp(-6*r)
    froth=cloud(5*x,5*y,.68)
    density=(stratum-.46)*2.72+wall+.64*(froth-.45)
    density+=.082*np.cos(angle*37+twist*38+3.5*froth)
    density*=np.clip((.51-r)*6.,0.,1.)*np.clip((r-.012)*47,0,1)
    return np.clip(density,0,1)


def bake(out,n=640):
    x,y=np.meshgrid(np.linspace(0,1,n,dtype=np.float32),np.linspace(0,1,n,dtype=np.float32))
    pixels = np.ones((n,n*2,4),np.float32)
    pixels[:,:n,:3] = sky(x,y)[:,:,None]
    # A second layer with open pockets and fine rims for the close pass.
    u=x+.133*(cloud(x,y)-.5)
    v=y+.127*(cloud(y,x)-.5)
    a=cloud(u,v*1.25,.68)
    b=cloud(u*3.6,v*3.2,.66)
    slab=np.clip(.34+1.76*(a-.411)+.69*(b-.51),0,1)
    pixels[:,n:,:3] = slab[:,:,None]
    image = bpy.data.images.new('Troposphere | eye and bank', n*2, n, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw = str(out/'atmosphere.webp')
    image.file_format = 'WEBP'
    image.save()
    bpy.data.images.remove(image)
