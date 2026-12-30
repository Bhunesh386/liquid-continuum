"""Depth and illumination maps, painted in the local frame of each cloud bank.

Union of generationally smaller billows followed by two independent curl
warps. March the density field toward a low western sun. A single RGB
texture stores multiple lighting terms so sun glancing along the edges can
vary as the camera passes below. No image sources or external libraries.
"""
import bpy
from math import sin,cos,pi
import numpy as np
from atmosphere import noise, mix


def pack(out, name, array):
    rows,cols,channels = array.shape
    alpha = channels == 4
    if not alpha:
        array=np.dstack((array,np.ones_like(array[:,:,0])))
    image=bpy.data.images.new(name,cols,rows,alpha=alpha)
    image.colorspace_settings.name='Non-Color'
    image.alpha_mode='STRAIGHT'
    image.pixels.foreach_set(np.asarray(array[::-1],dtype=np.float32).ravel())
    image.filepath_raw = str(out/(name+'.webp'))
    image.file_format='WEBP'
    image.save()
    bpy.data.images.remove(image)


def clamp(v):
    return np.clip(v,0,1)


def bank(n,index):
    # March from the shadow side to the camera. Transport direct solar
    # irradiance diagonally one depth interval at a time, so a high billow
    # casts its penumbra on smaller puffs below. Only one slab is resident.
    rng=np.random.default_rng(811+index)
    y,x=np.mgrid[:n,:n].astype(np.float32)/n
    balls=[]
    def puff(a,b,c,r,k):
        if not .04+r<a<.96-r or not .05+r<b<.95-r:
            return
        balls.append((a,b,c,r))
        if not k:
            return
        for j in range(8):
            ang=rng.uniform(0,pi*2)
            d=rng.uniform(.562,.978)*r
            puff(a+cos(ang)*d,b+sin(ang)*d,c+rng.uniform(-.21,.641)*r,r*rng.uniform(.27,.596),k-1)
    if index:
        puff(.438,.404,.419,.197,3)
        puff(.687,.621,.453,.17,3)
        puff(.349,.618,.491,.218,3)
    else:
        for j in range(6):
            puff(.19+j*.126,.486+.065*sin(j*1.25),.476+rng.uniform(-.09,.075),rng.uniform(.114,.155),3)
    # A separable 3D turbulence field with independent depth frequencies.
    warpX,warpY=x.copy(),y.copy()
    for j,amp in enumerate([.089,.051,.022,.012,.007,.003]):
        warpX+=amp*(noise(x,y,7*2**j,index*21+j*2)-.5)
        warpY+=amp*(noise(x,y,7*2**j,index*21+j*2+1)-.5)
    def field(j,k):
        return noise(x,y,7*2**j,41278+181*j+k).astype(np.float32)-.5
    layers=[(field(j,0),field(j,1),0) for j in range(5)]
    solar=np.ones_like(x)
    light=np.zeros_like(x)
    rim=np.zeros_like(x)
    alpha=np.zeros_like(x)
    steps=96
    for step in range(steps):
        z=step/steps
        density=np.full_like(x,-.27)
        for a,b,c,r in balls:
            if abs(z-c)>r+.032:continue
            d=r+.088
            box=np.s_[int(n*max(0.,b-d)):int((b+d)*n)+1,int(n*max(.0,a-d)):int((a+d)*n)+1]
            dist2=(warpX[box]-a)**2+(warpY[box]-b)**2+(z-c)**2
            density[box]=np.maximum(density[box],(r*r-dist2)/max(.08,2*r))
        for j,(prev,nxt,k) in enumerate(layers):
            t=z*(6*2**j)
            if int(t)!=k:
                k=int(t)
                prev,nxt=nxt,field(j,k+1)
                layers[j]=(prev,nxt,k)
            density+=.071*(.57**j)*mix(prev,nxt,t-k)
        density=clamp((density+.014)*17.8)*clamp(28*(.482-np.maximum(abs(x-.5),abs(y-.5))))
        turbidity=1.-np.exp(-density*.56)
        dx=7 if step%2 else 6
        solar=np.roll(solar,(5,dx),(0,1))
        solar[:5]=1.
        solar[:,:dx]=1.
        solar=.6*solar+.1*(np.roll(solar,-2,0)+np.roll(solar,2,0)+np.roll(solar,-2,1)+np.roll(solar,2,1))
        glow=clamp(.31+.34*(.5-y)+.42*(z-.563)+.74*solar**.57)
        light=mix(light,glow,turbidity)
        rim=mix(rim,solar,turbidity)
        alpha=mix(alpha,1.,turbidity)
        solar*=np.exp(-density*.547)
    return np.dstack((light/np.maximum(.007,alpha),rim/np.maximum(.007,alpha),alpha))


def bake(out):
    pack(out,'nimbus',np.hstack((bank(512,0),bank(512,1))))
