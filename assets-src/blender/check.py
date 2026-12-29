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


def add(name, at=(0,0,0)):
    bpy.ops.import_scene.gltf(filepath=str(out/(name+'.glb')))
    for obj in bpy.context.selected_objects:
        if obj.parent is None:
            obj.location += Vector(at)


if subject == 'gorge':
    add(subject)
    eye, aim = (-8,18,4.74), (0,0,3.55)
elif subject == 'chassis':
    add(subject,(0,0,1.04))
    for x in (-1.22,1.22):
        for y in (-1.36,1.36):
            add('wheel',(x,y,.605))
    eye, aim = (-5,7.8,3.2), (0,0,1.31)
else:
    add(subject)
    eye, aim = (4,7,3.8), (0,0,1.75)
bpy.ops.object.camera_add(location=eye)
camera=scene.camera=bpy.context.object
camera.rotation_euler=(Vector(aim)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
camera.data.lens = 25 if subject=='gorge' else 43
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=832
scene.render.resolution_y=468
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
