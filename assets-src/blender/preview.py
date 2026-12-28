"""Private reflection check on the periodic studio cage used by the site."""
import bpy
from math import pi
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from curves import studio

out = Path.cwd() / '.cache' / 'blender'
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
studio(out)
from light import bake
bake(out)
scene = bpy.context.scene
for obj in scene.objects:
    obj.hide_render = obj.name != 'Porcelain'
    if obj.name == 'Porcelain':
        obj.data.shape_keys.key_blocks[1].value = 0.
bpy.ops.object.camera_add(location=(0, -7, 0), rotation=(pi/2, 0, 0))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 3.6
scene.render.engine = 'BLENDER_WORKBENCH'
scene.render.resolution_x = 768
scene.render.resolution_y = 432
scene.render.resolution_percentage = 100
scene.display.render_aa = '8'
display = scene.display.shading
display.light = 'MATCAP'
display.studio_light = 'fullmetal.exr'
display.color_type = 'SINGLE'
display.single_color = (.55, .76, .88)
display.show_cavity = True
scene.render.film_transparent = True
scene.render.filepath = str(out / 'reflection.png')
bpy.ops.render.render(write_still=True)
