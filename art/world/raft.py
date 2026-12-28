"""Model the foreground and bake the same orthographic view for Canvas.
Run blender -b --factory-startup --python art/world/raft.py from the root.
"""
import math
from pathlib import Path
import random

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
art = Path(__file__).resolve().parents[1]
out = art.parent / "web/assets"
rng = random.Random(1898)
scene = bpy.context.scene
width, height = 16.4, 5.68
timber = bpy.data.materials.new("Timber")
timber.use_nodes = True
iron = bpy.data.materials.new("WroughtIron")
iron.diffuse_color = (.055, .045, .032, 1)
iron.metallic = .65
iron.roughness = .58


def board(index, start, end):
    # The long axes follow the grain and fissures in the painted oak.
    # Roll the edges down into each caulk seam, with a higher lip at sea.
    mesh = bpy.data.meshes.new("Strake")
    columns = 161
    points = []
    quads = []
    for i in range(columns):
        u = i / (columns - 1)
        wear = rng.uniform(-.002, .002)
        for t, bevel in [(0, -.064), (.004, -.026), (.015, -.002),
                         (.12, 0), (.48, .007), (.83, 0),
                         (.985, -.004), (.996, -.026), (1, -.063)]:
            v = start + (end - start) * t
            ripple = math.sin(42*u + index) * .0016 + wear
            edge = (.016 * math.cos(8*u) + ripple) if index == 0 else ripple
            x = (u - .5) * width
            y = (.5 - v + (edge * (1-t) + wear*t)) * height
            z = .15 * v + bevel + .008 * math.cos(25 * u) + wear
            points.append((x, y, z))
        if i:
            for j in range((i-1)*9, i*9-1):
                quads.append((j, j+1, j+10, j+9))
    mesh.from_pydata(points, [], quads)
    mesh.update()
    uv = mesh.uv_layers.new(name="Grain")
    for loop in mesh.loops:
        p = mesh.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (p.x/width + .5, max(0, min(1, p.y/height + .5)))
    obj = bpy.data.objects.new(f"Strake{index}", mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(timber)
    return obj


for number, (a, b) in enumerate([(0, .275), (.277, .633), (.635, 1)]):
    board(number, a, b)

# The studs are part of the near rim. Keep the centre clear for the hand.
for x in (-7.15, -6.94, 6.94, 7.15):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8,
        radius=.063, location=(x, 2.67, .002))
    nail = bpy.context.object
    nail.scale.z = .56
    nail.data.materials.append(iron)

bpy.ops.export_scene.gltf(filepath=str(out/"launch.glb"), export_format="GLB",
                         export_yup=False, export_texcoords=True)

# Bake the low raking light for devices without WebGL 2.
tree = timber.node_tree
shader = tree.nodes.get("Principled BSDF")
image = tree.nodes.new("ShaderNodeTexImage")
image.image = bpy.data.images.load(str(art/"tarred-oak.png"))
tree.links.new(image.outputs["Color"], shader.inputs["Base Color"])
bump = tree.nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value = .35
bump.inputs["Distance"].default_value = .038
tree.links.new(image.outputs["Color"], bump.inputs["Height"])
tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
shader.inputs["Roughness"].default_value = .74
shader.inputs["Specular IOR Level"].default_value = .085
bpy.ops.object.camera_add(location=(0, 0, 10))
scene.camera = bpy.context.object
scene.camera.data.type = "ORTHO"
scene.camera.data.ortho_scale = width
scene.world = bpy.data.worlds.new("Sea fog")
scene.world.color = (.36, .42, .46)
for pos, color, energy in [((2, 4, 4), (.48, .83, 1), 510),
                           ((-7, 1, 3), (1, .52, .23), 340)]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object.data
    lamp.color = color
    lamp.energy = energy
    lamp.size = 5
scene.render.engine = "CYCLES"
scene.cycles.samples = 18
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x = 2048
scene.render.resolution_y = 710
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 94
scene.render.filepath = str(out/"oak-launch.webp")
bpy.ops.render.render(write_still=True)
