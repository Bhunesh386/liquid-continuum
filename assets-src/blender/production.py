"""Z-up modelling, +Y forward. glTF supplies the Three.js Y-up conversion."""
from math import sin, cos, tau, pi
from pathlib import Path
import bpy
import sys

out = Path(sys.argv[sys.argv.index('--')+1]).resolve()
materials = {}


def paint(obj, color):
    if color not in materials:
        mat = bpy.data.materials.new(color)
        mat.diffuse_color = (*[(c/255/12.92 if c <= 10 else ((c/255+.055)/1.055)**2.4)
                               for c in bytes.fromhex(color)], 1)
        mat.metallic = .35
        mat.roughness = .28
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = mat.diffuse_color
        shader.inputs['Roughness'].default_value = .28
        shader.inputs['Metallic'].default_value = .35
        materials[color] = mat
    obj.data.materials.append(materials[color])


def block(size, at, color, bevel=0, pitch=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.x = pitch
    if bevel:
        mod = obj.modifiers.new('Machined edge', 'BEVEL')
        mod.width = bevel
        mod.segments = 1
    paint(obj, color)


def lathe(name, rings, sides, colors, axle=False, fracture=False):
    verts, faces = [], []
    for j, (z, r) in enumerate(rings):
        for i in range(sides):
            a = i*tau/sides
            x, y, h = r*cos(a), r*sin(a), z
            if fracture:
                x += .16*sin(z*.81)
                y *= .84+.14*cos(3*a)
                if j not in (0,len(rings)-1):
                    h += .19*sin(2*a+j)
            verts.append((h,x,y) if axle else (x,y,h))
            if j:
                k, m = j*sides+i, j*sides+(i+1)%sides
                faces.append((k-sides,m-sides,m,k))
    faces += [tuple(reversed(range(sides))),tuple(range(len(verts)-sides,len(verts)))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for color in dict.fromkeys(colors):
        paint(obj, color)
    for f in mesh.polygons:
        idx = f.index//sides if f.index < len(faces)-2 else (0 if f.index==len(faces)-2 else -1)
        f.material_index = mesh.materials.find(materials[colors[idx]].name)
    # Cylindrical coordinates also drive the glass pulse at the crystal macro.
    uv = mesh.uv_layers.new()
    for loop in mesh.loops:
        j,i = divmod(loop.vertex_index,sides)
        u = 1 if i==0 and loop.index//4%sides==sides-1 else i/sides
        uv.data[loop.index].uv = (j/(len(rings)-1),u)


def chassis():
    steel, shell, dark, visor = '859DAE','DBE6EA','142733','082033'
    block((2,4.16,.33),(0,0,-.29),dark,.102)
    block((2.13,3.91,.81),(0,0,.02),shell,.146)
    block((1.82,2.29,.91),(0,.33,.76),visor,.195)
    block((1.9,2.34,.195),(0,.33,1.24),shell,.081)
    block((1.86,1.02,.72),(0,-1.24,.52),dark,.106)
    block((1.91,1.12,.16),(0,-1.25,.896),steel,.066)
    block((1.83,.5,.2),(0,1.65,.44),steel,.07)
    block((1.92,.19,.33),(0,1.943,.17),dark,.063)
    block((1.93,.17,.35),(0,-1.913,.145),dark,.057)
    for side in [-1,1]:
        block((.086,.19,.84),(side*.783,1.393,.786),shell,.028,-.23)
        block((.12,.24,.81),(side*.82,-.761,.75),shell,.028,.12)
        block((.23,.44,.27),(side*1.008,1.08,.93),dark,.045)
        block((.1,3.33,.15),(side*1.038,0,.37),steel,.035)
        for j in range(3):
            block((.044,.29,.104),(side*1.066,.77-j*.77,.168),dark)
        for j in range(4):
            block((.29,.045,.08),(side*.63,-1.756,.44+.108*j),steel)
    block((.782,.08,.66),(0,-1.793,.59),shell,.031)
    block((.5,.052,.315),(0,-1.85,.639),visor,.022)
    for i in range(6):
        block((.07,.06,.24),((i-2.5)*.129,2.036,.144),steel)
    lathe('Survey head',[(1.316,.29),(1.433,.285),(1.47,.19)],12,[dark,steel])


def wheel():
    rubber, rim, hub = '0A151C','253744','98AEBD'
    contour = [(0,.578),(.23,.578),(.284,.522),(.292,.42),(.28,.367),
               (.305,.347),(.311,.291),(.288,.264),(.294,.167),(.347,.147),(.36,.086)]
    colors=[rubber,rubber,rubber,rim,rim,hub,rim,hub,rim,hub]
    lathe('Beadlock',[(-x,r) for x,r in contour[:0:-1]]+contour,16,colors[::-1]+colors,True)


def crystal():
    lathe('Rift',[(0,.59),(.71,.612),(2.47,.533),(3.13,.39),(3.88,.017)],7,
          ['3BB8DD','54D6ED','8AE9FD','DAFAFF'], fracture=True)


def tower():
    stone,gold,roof='ECC27B','BF873A','145753'
    lathe('Belfry',[(0,.567),(.36,.54),(.43,.436),(2.07,.376),(2.17,.53),
                    (2.33,.5),(2.38,.38),(2.64,.37),(2.68,.564),(3.22,.211),
                    (3.91,.048),(4.23,.009)],7,
          [stone,gold,stone,gold,stone,gold,stone,gold,roof,roof,gold])


def crag():
    lathe('Split buttress',[(-1,.6),(-.04,1),(.59,.72),(1.1,.15)],5,
          ['447586','8DBCD1','DFEEF2'],fracture=True)


def cedar():
    lathe('Windbreak',[(0,.085),(.46,.061)],4,['443629'])
    lathe('Crown',[(.22,.34),(.59,.198),(.51,.276),(.95,.125),(.91,.184),(1.31,.004)],5,
          ['324C25','4E762D','507326','749D34','96AF43'],fracture=True)


sys.path.insert(0, str(Path(__file__).parent))
sys.dont_write_bytecode = True
import glacier


def gorge():
    glacier.gorge(paint)


for build in (crystal, chassis, wheel, tower, crag, cedar, gorge):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    build()
    bpy.ops.export_scene.gltf(filepath=str(out/(build.__name__+'.glb')),
        export_format='GLB',export_apply=True,export_animations=False,export_cameras=False,
        export_yup=True,export_extras=False)


from curves import studio
studio(out)
from light import bake
bake(out)
from atmosphere import bake as weather
weather(out)
from cleavage import bake as freeze
freeze(out)
glacier.divide(out)
glacier.ablation(out)
from curves import chase, network
chase(out)
network(out)
