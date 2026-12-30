"""Look at the production lofts from their actual route before compression.
Run after npm run assets with --background --python .../check.py -- gorge.
These Workbench stills stay in the local Blender output directory.
"""
from pathlib import Path
import bpy
from mathutils import Vector
import sys

out = Path.cwd() / '.cache' / 'blender'
subject = sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def add(name, at=(0,0,0),opposite=False):
    bpy.ops.import_scene.gltf(filepath=str(out/(name+'.glb')))
    for obj in bpy.context.selected_objects:
        if obj.parent is None:
            obj.location += Vector(at)
            if opposite:
                obj.rotation_euler.z+=3.14159265


if subject == 'whorl':
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    sys.dont_write_bytecode=True
    from whorl import whorl
    whorl()
    eye,aim=(0.,-5.,0.),(0.,0.,0.)
elif subject == 'heath':
    for part in ['heath','aerie']:
        add(part)
    add('holm',(11.86,19.8,2.11))
    add('sails',(11.86,19.36,3.47))
    eye,aim=(0.,.0,0.),(2.,22.,1.82)
elif subject == 'aerie':
    add(subject)
    add('heath')
    eye,aim=(1.616,14.021,5.619),(4.861,24.721,4.881)
elif subject == 'junction':
    add('synapse')
    eye,aim=(.37,-1.672,1.608),(.22,.112,1.71)
elif subject == 'synapse':
    add('synapse')
    add('axon')
    eye,aim=(1.18,-10.94,.66),(1.18,0,.66)
elif subject == 'crystal':
    add(subject)
    eye,aim=(1.48,24.31,5.1),(7.5,35.6,2.)
elif subject == 'gorge':
    add(subject)
    eye, aim = (-8,18,4.74), (0,0,3.55)
elif subject == 'chassis':
    add(subject,(0,0,1.04))
    for x in (-1.22,1.22):
        for y in (-1.568,1.568):
            add('wheel',(x,y,.665),x<0)
            add('wishbone',(x*.5,y,.9),x<0)
    eye, aim = (-5,7.8,3.2), (0,0,1.31)
else:
    add(subject)
    eye, aim = (4,7,3.8), (0,0,1.75)
bpy.ops.object.camera_add(location=eye)
camera=scene.camera=bpy.context.object
camera.rotation_euler=(Vector(aim)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
camera.data.lens = 25 if subject in ['gorge','heath'] else 43
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=832
scene.render.resolution_y=468
if subject == 'whorl':
    camera.data.type='ORTHO'
    camera.data.ortho_scale=2.24
    scene.render.resolution_x=scene.render.resolution_y=612
scene.render.resolution_percentage=100
scene.display.render_aa='8'
display=scene.display.shading
display.color_type='MATERIAL'
display.light='STUDIO'
display.show_cavity=True
display.cavity_type='BOTH'
display.show_specular_highlight=True
scene.render.filepath=str(out/(subject+'.png'))
bpy.ops.render.render(write_still=True)
