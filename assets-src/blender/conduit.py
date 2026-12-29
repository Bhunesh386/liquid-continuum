"""SB05-06. Optical cell and arbor. Controls measured on the 980 x 536
composition, with independent depth, weight and parent for each fork.
"""
from math import sin,cos,tau,ceil
import json
from loft import Loft,curve,measure
from junction import Fork


def register(control):
    x,y,z,w=control
    scale=1-z/6.75
    return ((x-490)*9.6/980*scale,(268-y)*5.4/536*scale,z,w*.01*scale)


def braid(paint,compact=False):
    controls=[
      (293,205,.06,28),(302,244,.31,27),(340,277,.54,28),
      (410,293,.71,32),(486,282,.75,35),(552,249,.69,32),
      (612,204,.55,30),(672,148,.42,29),(739,102,.24,25),
      (805,79,.09,24),(855,82,-.07,21),(898,106,-.16,19),
      (920,146,-.23,20),(908,185,-.284,21),(870,215,-.309,18),
      (812,229,-.353,14),(751,218,-.42,11),(675,197,-.53,8),
      (607,174,-.54,8),(546,150,-.43,11),(476,128,-.25,13),
      (418,120,-.117,14),(361,129,-.075,18),(314,160,-.02,24)]
    path,_=curve([register(c) for c in controls],lambda i,d: 5 if compact else 8,True)
    def face(a,t):
        # Unequal shoulders, a slowly turning lip, two subtle longitudinal
        # flutes. Carry the thicker leading fold across the bright front wall.
        tilt=.51*sin(t*tau*2-.34)+.177*cos(t*tau*3)
        lobe=1+.054*sin(3*a+tau*4*t)+.029*cos(4*a-3*tau*t)
        u=(1.005+.104*cos(tau*t-1.69))*cos(a)
        v=(.87+.122*sin(tau*t*3))*sin(a)+.051*cos(a*2-tau*t)
        return lobe*(u*cos(tilt)-v*sin(tilt)),lobe*(u*sin(tilt)+v*cos(tilt))
    result=Loft()
    result.add(path,16 if compact else 24,face,lambda t,u,i,d:(t,u),True)
    result.export('Orchestrator | return through the focus',paint,'C8E5F2')


# The stations are also the anchors of the camera, propagation and caustic.
# A child inherits its parent's travelled distance at that exact station.
def arbor(paint=None,out=None,compact=False):
    tree=Loft()
    core=Fork()
    stations={}
    caustics=[]
    def vein(name,anchor,rows,tip=0,detail=0):
        offset=0
        controls=[register(c) for c in rows]
        if anchor:
            pt,offset=stations[anchor]
            # Ring inside the parent wall opens into a thinner stem.
            controls.insert(0,(*pt,max(controls[0][3]*1.58,.006)))
        def steps(i,d):
            if compact and name not in ('a','b','e'):
                return max(3,min(7,ceil(d/(.168 if detail else .214))))
            return max(3,min(12,ceil(d/(.069 if detail==2 else .113 if detail else .163))))
        path,knots=curve(controls,steps,False)
        travel=measure(path)
        for i,k in enumerate(knots):
            stations[name+str(i)]=(path[k][0],offset+travel[k])
        if tip:
            # Draw the cap from the stem itself. Stretch, then round over a
            # small reservoir. Its first and last rings stay on the same axis.
            head,r=path[-1]
            axis=(head-path[-2][0]).normalized()
            b=.01*tip
            for dx,w in [(.149,.449),(.41,.769),(.754,.951),(1.,1.),(1.37,.914),
                         (1.687,.716),(1.871,.464),(1.972,.23),(1.999,.046)]:
                if compact and name not in ('a','b','e') and dx in (.149,.754,1.37,1.871,1.972):
                    continue
                path.append((head+axis*(dx*b),r*.57*(1.-dx/.5)+b*w if dx<.5 else b*w))
            if tip>=4.4:
                caustics.append([*(head+axis*b),b,offset+travel[-1]+b])
        if name in ('a','b','e'):
            core.append(name,anchor,path,knots,offset,tip)
            return
        # Capillary pressure gathers a small lens at selected branch points.
        # Insert the extra rings on the parent before lofting the entire vein.
        reservoirs={'g2':.053,'aa4':.087,'aa7':.103,'af2':.053,
                    's2':.047,'y3':.054,'l2':.039,'w2':.031,'q1':.023,
                    'p2':.042,'v2':.03,'v3':.043,'d1':.024,'j1':.031}
        for i,k in reversed(list(enumerate(knots[1:-1],1))):
            key=name+str(i)
            if key not in reservoirs or (compact and reservoirs[key]<.037):
                continue
            pos,base=path[k]
            size=reservoirs[key]
            span=min((pos-path[k-1][0]).length,(pos-path[k+1][0]).length)
            axis=(path[k+1][0]-path[k-1][0]).normalized()
            path[k:k+1]=[(pos+axis*(x*min(size,.92*span)),
                base+(size-base)*w) for x,w in
                [(-1,.07),(-.83,.32),(-.59,.68),(-.32,.915),(0,1.),
                 (.32,.915),(.59,.68),(.83,.32),(1,.07)]]
        def wall(a,t):
            r=1+.056*cos(tau*t*1.4+2*a)+.021*sin(3*a-tau*t*2)
            return cos(a)*r,sin(a)*r
        def labels(t,u,i,d):
            return ((offset+t*d)/12,path[i][1]/.22)
        tree.add(path,([5,6,8] if compact else [6,8,12])[detail],wall,labels)

    # The entry fork. Its lower right shoulder carries the original ice
    # fracture into the long upper-left branches of the settled composition.
    vein('a',None,[(648,192,-.55,7.8),(600,160,-.451,4.73),(538,111,-.149,5.53),
        (512,101,-.112,5.52),(481,93,-.114,1.89),(452,91,-.109,2.32),
        (392,98,-.19,1.53),(358,72,-.255,3.6),(310,62,-.123,1.59),
        (247,32,.032,2.33)],11,2)
    vein('b','a2',[(519,83,-.192,2.15),(495,44,-.221,1.504),(436,22,-.04,.92),
        (399,6,-.19,1.1)],3.25,2)
    vein('c','a7',[(349,49,-.27,1.2),(320,28,-.221,1.2)],4.71,1)
    vein('d','a5',[(435,71,-.122,1.38),(397,48,-.26,.85),(385,24,-.37,.77)],2.8)
    vein('e','a3',[(492,118,-.153,3.31),(450,138,-.106,1.61),
        (398,135,-.18,1.09),(336,141,-.034,1.2),(254,131,.017,1.53)],5.46,1)
    vein('f','e2',[(434,157,-.241,1.03),(417,164,-.322,.831),(390,177,-.332,.719)],2.37)
    vein('g','a1',[(537,178,-.39,3.25),(479,193,-.48,2.665),(426,199,-.427,1.6),
        (376,213,-.388,.91),(347,225,-.224,.929)],4.27,1)
    vein('h','g2',[(454,224,-.63,1.2),(436,269,-.978,.74),(397,297,-1.07,.7)],2.19)
    vein('i','g1',[(525,164,-.107,1.12),(507,144,-.079,1.21),(466,138,-.074,.59)],3.34)
    vein('j','a1',[(570,90,-.774,2.18),(497,42,-.895,1.86),(460,1,-.97,1.7),
        (457,-93,-.763,.7)],0,1)
    vein('k','j1',[(545,31,-.947,.73),(527,3,-.879,.69)],2.68)
    vein('l','a0',[(639,125,-.397,4.63),(618,74,-.175,2.9),(580,46,-.144,1.48),
        (547,17,-.02,1.313),(530,-2,.014,1.654)],7.72,1)
    vein('m','l1',[(607,111,-.108,1.35),(581,97,-.015,.87)],3.33)
    vein('n','l2',[(630,38,-.445,1.23),(599,-15,-.72,1.14)],0,1)
    vein('o','l2',[(573,68,-.32,1.25),(541,75,-.18,.72)],2.66)
    # Upper and far-right returns. Several continue beyond the framing.
    vein('p','a0',[(714,132,-.79,4.8),(768,84,-1.04,3.6),(778,40,-.91,2.65),
        (756,-24,-.8,1.31)],0,1)
    vein('q','p2',[(793,44,-.704,1.26),(828,11,-.901,1.3),(838,-28,-.69,.59)])
    vein('r','p3',[(747,9,-1.06,1.51),(718,4,-1.088,1.85)],7.07)
    vein('s','p1',[(770,134,-.84,1.72),(831,98,-.777,2.69),(872,52,-.57,2.13),
        (906,-18,-.26,1.24)],0,1)
    vein('t','s2',[(866,83,-.624,2.136),(924,26,-.38,.91),(987,-33,-.04,1.18)])
    vein('u','s2',[(839,69,-.737,.91),(873,13,-.988,.89)],3.6)
    vein('v','a0',[(736,207,-.67,5.69),(792,199,-.81,2.73),(855,184,-.72,2.35),
        (988,105,-1.08,3.47),(1078,82,-1.26,2.31)],0,1)
    vein('w','v2',[(839,155,-.907,.88),(887,146,-.62,.91),(955,71,-.786,.71)],2.64)
    vein('x','v3',[(899,168,-.684,1.28),(947,147,-.457,.84),(1005,122,-.447,.637)])
    vein('y','v1',[(803,226,-.52,4.32),(856,240,-.112,2.38),(915,232,.067,2.07),
        (968,252,.118,1.76)],8.79,1)
    vein('z','y2',[(902,263,-.271,1.15),(950,282,-.21,.97),(1006,283,-.153,1.13)])
    # Closer water channels. The lower branch curves around the type area.
    vein('aa','a0',[(680,224,-.449,4.3),(759,251,-.391,4.18),(797,283,-.337,3.04),
        (853,325,-.066,5.31),(918,381,.36,3.73),(945,432,.827,3.58),
        (937,456,1.261,4.92),(1000,548,1.55,8.97)],0,1)
    vein('ab','aa2',[(774,279,-.452,2.19),(777,297,-.563,1.49),(793,331,-.827,.61)],3.01)
    vein('ac','aa4',[(879,373,-.205,1.95),(886,405,-.25,1.53),(882,435,-.114,1.52)],6.71,1)
    vein('ad','aa4',[(915,354,.167,2.04),(960,365,.066,1.16)],4.18)
    vein('ae','aa2',[(831,253,-.284,2.89),(880,285,-.308,1.27),(988,329,-.137,1.31)],3.41,1)
    vein('af','aa1',[(693,260,-.013,1.71),(732,289,.099,2.3),(755,328,.371,.98)],3.7,1)
    vein('ag','aa1',[(676,260,.061,1.811)],8.36,1)
    vein('ah','a0',[(619,209,-.369,4.01),(621,248,-.049,2.44),(609,297,.026,2.44)],5.93,1)
    vein('ai','ah1',[(607,233,-.931,1.85),(570,265,-.714,1.39),(538,319,-.476,.78)],3.15)
    vein('aj','ah2',[(656,273,-.333,1.7),(665,299,-.57,1.166),(692,329,-.573,.99)],2.92)
    vein('ak','ah2',[(583,261,-.543,1.64),(541,291,-.825,.72)],2.96)
    if paint:
        tree.export('Orchestrator | branching network',paint,'A9E7FF')
        core.export(paint,compact)
    if out:
        for name,size in [('a5',.039),('a7',.044),('g2',.058),('aa4',.101),
                          ('aa7',.112),('af2',.052),('s2',.057),('y3',.056),('l2',.03)]:
            pt,d=stations[name]
            caustics.append([*pt,size,d])
        data={name:list(stations[key][0]) for name,key in
              [('entry','a3'),('root','a0'),('top','a1'),('fibre','ah2')]}
        data['nodes']=caustics
        (out/'signal.json').write_text(json.dumps(data,separators=(',',':'),
          default=float)+'\n')
