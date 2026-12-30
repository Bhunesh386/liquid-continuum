"""Six original botanical studies for crossed, wind-bound foliage planes.

Baked in Blender from branching stems and individual folded leaf strokes.
Coordinates in the local canopy are sun-facing. Runtime applies distance,
rock contact, moving shadows and the secondary response to the wind.
"""
from random import Random
from math import pi,cos,sin
import numpy as np
from nimbus import pack

def panel(species,n=384):
    rng=Random(563+species)
    u=rng.uniform
    pixels=np.zeros((n,n,4),dtype=np.float32)
    y,x=np.mgrid[:n,:n].astype(np.float32)/n
    bark=(.251,.207,.119)
    def blade(a,b,angle,L,W,col,stem=False):
        d=L+W
        span=np.s_[max(0,int((b-d)*n)):min(n,int((b+d)*n)+1),max(0,int((a-d)*n)):min(n,int((a+d)*n)+1)]
        dx=x[span]-a
        dy=y[span]-b
        t=(dx*cos(angle)+dy*sin(angle))/L
        f=(dx*sin(angle)-dy*cos(angle))/W
        bound=(1.06-.58*t) if stem else np.power(np.maximum(0,t*(1.-t)*4.),.708)*(1.077-.362*t)
        keep=(t>=0)&(t<=1)&(np.abs(f)<bound)
        pts=pixels[span]
        gain=(.89+.178*t+.16*(f>0)+.1*(np.abs(f)<.087))[keep]
        pts[keep]=np.column_stack((gain*col[0],gain*col[1],gain*col[2],np.ones_like(gain)))
    def limb(a,b,h,d,width):
        th=np.arctan2(d-b,h-a)
        blade(a,b,th,np.hypot(d-b,h-a),width,bark,True)
    def leaf(a,b,ang,size,l,fat=.288):
        l=min(1,max(.01,l))
        tint=(.041+.772*l**1.6,.122+.797*l,.058+.079*l+.168*l**3)
        blade(a,b,ang,size,size*fat,tint)
    if species in [0,1]:
        # A branching outline with deep interior shadows. Each separate
        # crown gets its own lit rim and smaller groups of secondary leaves.
        limb(.51,.926,.466,.49,.023)
        for j in range(8):
            s=1 if j%2 else -1
            t=j/8.
            a=.5+s*u(.18,.295)
            b=.592-t*.32
            limb(.493,.811-t*.21,a,b,.012)
        crowns=[]
        for j in range(70):
            t=u(.0,2*pi)
            d=u(.0,1)**.64
            a=.5+cos(t)*d*.321
            b=.494+sin(t)*d*(.249 if species else .288)
            r=u(.065,.139)
            crowns.append((b+.163*u(-1,1),a,b,r))
        for order,a,b,r in sorted(crowns,reverse=True):
            exposure=(1.22-1.149*b-.431*a)*u(.45,1.13)
            for k in range(118):
                t=u(.0,2*pi)
                d=u(.0,1)**.422
                dx,dy=cos(t)*d,sin(t)*d
                gain=exposure-.179*dx-.36*dy+u(-.195,.207)+.058*species
                leaf(a+dx*r,b+dy*r*.85,t+u(-.7,.7),u(.009,.034),gain,.473)
    if species==2:
        # Open twigs against the sun.
        def twig(a,b,t,h,k):
            c,d=a+h*cos(t),b+h*sin(t)
            limb(a,b,c,d,.0026+.014*k*k/9)
            if k:
                for s in [-1,1]:
                    ang=t+s*u(.281,.897)
                    twig(c,d,ang,h*u(.59,.82),k-1)
            if k<2:
                for f in range(6):
                    for s in [-1,1]:
                        ang=t+s*u(.58,1.751)
                        l=u(.041,.105)*(.89+.19*k)
                        frac=(f+1)/6
                        leaf(a+(c-a)*frac,b+(d-b)*frac,ang,l,u(.087,.86)+.28*(.4-d),.226)
        twig(.48,.947,-1.59,.286,3)
        twig(.45,.834,-2.35,.167,3)
        twig(.478,.831,-.82,.192,3)
    if species==3:
        # Trailing runners for the aqueduct and the rim of the overhang.
        for k in range(18):
            a=.122+.724*k/17
            h=u(.27,.935)
            for i in range(int(43*h)):
                b=.097+i*.021
                c=a+.014*cos(.291*i+k)
                limb(a,b,c,b+.03,.003)
                for s in [-1,1]:
                    leaf(a,b,1.586+s*u(.639,2.062),u(.021,.068),u(.02,.621)+.252*cos(9*a+k*.6)-.144*b,.401)
                a=c
    if species==4:
        for k in range(105):
            a=u(.15,.85)
            leaf(a,.913,-1.58+u(-.54,.52),u(.072,.337),u(.01,.58),.062)
        for j in range(8):
            a=u(.17,.829)
            b=u(.209,.584)
            limb(.5+a*.17,.93,a,b,.006)
            for k in range(5):
                f=k/5
                leaf(a*(1-f)+(.5+a*.17)*f,b*(1-f)+.93*f,-.38 if k%2 else -2.63,.159,u(.12,.827))
            for i in range(12):
                t=i*pi/6
                blade(a,b,t,u(.054,.084)*(.614+.388*abs(cos(t))),.012,(.961,.976,.899))
            for i in range(8):
                blade(a,b,i*pi/4,.024,.013,(.921,.673,.098))
    if species==5:
        for j in [0,1,2]:
            h=[.569,.868,.486][j]
            a=[.243,.493,.719][j]
            limb(a,.934,a,.98-h,.017)
            for k in range(int(h*27)):
                b=.873-.03*k
                d=1.-k/(h*27)
                for i in range(76):
                    v=u(-1,1)
                    leaf(a+v*(.113*d**.528),b+u(-.037,.049),-1.586+v*1.29,u(.018,.069),.209+.247*(1.-d)-.177*v+u(-.217,.253))
    fade=np.minimum(np.minimum(x,y),np.minimum(1.-x,1.-y))
    pixels[:,:,3]*=np.clip(42*(fade-.015),0,1)
    # Colour bleed under the coverage border avoids dark fringes as mip
    # levels take over. Only the RGB plane travels.
    known=pixels[:,:,3]>.001
    for k in range(6):
        accum=np.zeros((n,n,3),np.float32)
        weight=np.zeros_like(x)
        for offset in ((1,0),(-1,0),(0,1),(0,-1)):
            accum+=np.roll(pixels[:,:,:3],offset,(0,1))
            weight+=np.roll(known,offset,(0,1))
        mask=(~known)&(weight>0)
        pixels[mask,:3]=accum[mask]/weight[mask,None]
        known=known|mask
    return np.clip(pixels,0,1)


def bake(out):
    pack(out,'bough',np.vstack([np.hstack([panel(i+j) for i in range(3)]) for j in [0,3]]))
