"""Z-up modelling, +Y forward. glTF supplies the Three.js Y-up conversion."""
from math import sin, cos, tau, pi
from pathlib import Path
import bpy
import sys

out = Path(sys.argv[sys.argv.index('--')+1]).resolve()
selection = set(sys.argv[sys.argv.index('--')+2:])


def selected(key):
    return not selection or key in selection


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
    vehicle.cabin(paint)


def wheel():
    vehicle.tire(paint)


def wishbone():
    vehicle.rocker(paint)


def carriage():
    vehicle.cabin(paint,low=True)


def snowtire():
    vehicle.tire(paint,low=True)


def crystal():
    rift.pressure_ridge(paint)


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
import vehicle
import rift
import conduit
import vale


def heath():
    vale.summits(paint)


def grove():
    vale.summits(paint,green=True)


def aerie():
    vale.fort(paint)


def holm():
    vale.holm(paint)


def sails():
    vale.wind(paint)


def oak():
    vale.canopy(paint)


def spur():
    vale.refuge(paint)



def axon():
    conduit.braid(paint)


def synapse():
    conduit.arbor(paint=paint)


def fibre():
    conduit.arbor(paint=paint,compact=True)


def coil():
    conduit.braid(paint,compact=True)


def gorge():
    glacier.gorge(paint)


for build in (crystal, chassis, wheel, wishbone, carriage, snowtire, tower, crag, cedar, gorge, axon, synapse, fibre, coil,
              heath, aerie, grove, holm, sails, oak, spur):
    if not selected(build.__name__):
        continue
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    build()
    bpy.ops.export_scene.gltf(filepath=str(out/(build.__name__+'.glb')),
        export_format='GLB',export_apply=True,export_animations=False,export_cameras=False,
        export_yup=True,export_extras=False)


from curves import studio, chase
if selected('studio'):
    from light import bake
    studio(out)
    bake(out)
if selected('atmosphere'):
    from atmosphere import bake as weather
    weather(out)
if selected('cleavage'):
    from cleavage import bake as freeze
    freeze(out)
if selected('divide'):
    glacier.divide(out)
if selected('ablation'):
    glacier.ablation(out)
if selected('chase'):
    chase(out)
if selected('whorl'):
    from whorl import whorl
    whorl(out)
if selected('signal'):
    conduit.arbor(out=out)
if selected('nimbus'):
    from nimbus import bake as cumulus
    cumulus(out)
if selected('bough'):
    from bough import bake as hedges
    hedges(out)
if selected('fault'):
    rift.bake(out)
