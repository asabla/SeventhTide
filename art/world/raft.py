"""Build the launch in metres. XY faces the camera, Z points toward the viewer.
Run blender -b --factory-startup --python art/world/raft.py from the root.
"""
import bpy
import math
import random
from pathlib import Path
from math import sin, cos, pi

out = Path(__file__).resolve().parents[2] / "web/assets/launch.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(1898)
materials = {}


def material(name, color, metal=0, rough=.62):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.metallic = metal
    m.roughness = rough
    materials[name] = m


material('Timber', (.15, .075, .032))
material('Iron', (.077, .081, .079), .52, .43)
material('Copper', (.44, .197, .055), .58, .36)
material('Brass', (.76, .44, .125), .58, .33)
material('Twine', (.36, .22, .095))
material('Tar', (.044, .026, .012))
material('Flame', (1, .6, .12))
material('Glass', (.017, .05, .047))
material('Red', (.68, .055, .022))
objects = []


def part(mat, bevel=0):
    ob = bpy.context.object
    ob.data.materials.append(materials[mat])
    if bevel:
        b = ob.modifiers.new('Worn edges', 'BEVEL')
        b.width = bevel
        b.segments = 2
        bpy.ops.object.modifier_apply(modifier=b.name)
    objects.append(ob)
    return ob


def group(name, origin=(0, 0, 0)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    ob = bpy.context.object
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    ob.name = name
    objects.clear()


def disk(loc, radius, height, mat, top=None, axis=False, segments=32):
    bpy.ops.mesh.primitive_cone_add(vertices=segments, location=loc, depth=height,
                                   radius1=radius, radius2=radius if top is None else top,
                                   rotation=(-pi/2 if axis else 0, 0, 0))
    return part(mat, min(.009, height/5, radius/6))


def plank(loc, size, angle):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.object
    ob.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for v in ob.data.vertices:
        v.co.x += rng.uniform(-.053, .053)
        v.co.z += rng.uniform(-.014, .014)
    ob.rotation_euler.z = angle
    part('Timber', .036)


def cord(points, radius, mat, resolution=1):
    curve = bpy.data.curves.new('Strand', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = resolution
    line = curve.splines.new('POLY')
    line.points.add(len(points)-1)
    for p, xyz in zip(line.points, points):
        p.co = (*xyz, 1)
    ob = bpy.data.objects.new('Strand', curve)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    part(mat)


def circle(loc, r, thickness, mat):
    x, y, z = loc
    cord([(x+r*cos(k*pi/24), y+r*sin(k*pi/24), z) for k in range(49)], thickness, mat)


for side in [-1, 1]:
    plank((side*5.5, 0, -.34), (.46, 7.24, .33), side*.007)
group("Keel")
for i in range(11):
    y = (i-5)*.615
    plank((rng.uniform(-.15,.15), y, -.12), (rng.uniform(12.12,12.76), .59, .25),
          rng.uniform(-.002,.002))
    for side in [-1, 1]:
        x = side*5.22 + rng.uniform(-.05,.05)
        disk((x, y+.1, .029), .046, .022, 'Iron', segments=8)
        disk((x, y-.1, .029), .035, .022, 'Iron', segments=8)
        for k in range(2):
            # Two passes of tarred lashing over each plank.
            pts = [(side*(5.6-.32*t+k*.09), y+.35-.7*t, .04+.046*sin(t*pi))
                   for t in (0, .1, .3, .7, .9, 1)]
            cord(pts, .052, 'Tar')
            for n in range(2):
                strand = []
                for j in range(36):
                    t = j/35
                    twist = 13*pi*t+n*pi
                    strand.append((side*(5.6-.32*t+k*.09+.022*sin(twist)),
                                   y+.35-.7*t, .065+.046*sin(t*pi)+.022*cos(twist)))
                cord(strand, .027, 'Twine', 0)
    group(f'Plank{i:02}', (0,y,0))

# Ship lamp. Bands, pressed tin cap, wire guards and carry loop.
x, y = -5.34, 2.21
circle((x,y+.69,.55),.255,.033,'Copper')
for dy, r, h, metal, top in [
    (-.59,.41,.09,'Brass',.41),(-.49,.4,.14,'Copper',.31),
    (-.38,.36,.065,'Brass',.36),(-.31,.29,.12,'Iron',.23),
    (-.06,.253,.5,'Flame',.28),(.227,.34,.07,'Copper',.37),
    (.29,.39,.062,'Brass',.39),(.39,.37,.14,'Iron',.19),
    (.495,.21,.08,'Copper',.21),(.555,.23,.05,'Brass',.23)]:
    disk((x,y+dy,.56),r,h,metal,top,True)
for sign in [-1,1]:
    cord([(x+sign*dx,y+dy,.56) for dx,dy in
          [(.3,-.48),(.44,-.26),(.44,.24),(.2,.48)]],.048,'Copper')
for j in range(8):
    a=j*pi/4
    cord([(x+r*cos(a),y+dy,.56+r*sin(a)) for r,dy in
          [(.28,-.35),(.323,-.18),(.323,.15),(.3,.24)]],.014,'Iron')
group('Lantern',(x,y+.68,.55))

# Gimballed dry compass. Live dial and markings are a separate texture.
x,y=5.31,2.1
for z,r,h,m in [(.15,.64,.19,'Iron'),(.27,.615,.07,'Brass'),(.32,.578,.045,'Copper'),
                (.35,.52,.025,'Glass')]:
    disk((x,y,z),r,h,m,segments=64)
circle((x,y,.38),.535,.023,'Brass')
for i in range(8):
    a = i*pi/4
    disk((x+.57*cos(a),y+.57*sin(a),.37),.023,.024,'Brass',segments=8)
group('Binnacle',(x,y,0))
for s,mat in [(1,'Red'),(-1,'Brass')]:
    disk((x,y+s*.19,.444),.065,.39,mat,0,True,6).rotation_euler.x *= s
disk((x,y,.49),.071,.07,'Brass',segments=16)
group('Needle',(x,y,.44))
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=False,
                          export_texcoords=False, export_animations=False)

# Orthographic passes for machines without hardware acceleration.
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 2
scene.render.film_transparent = True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=93
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Sky")
scene.world.color=(.14,.19,.25)
scene.view_settings.look="AgX - Medium High Contrast"
bpy.ops.object.camera_add(location=(0,0,10))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
for xyz,energy,color,size in [((4,5,7),1100,(.59,.78,1),4),
                             ((-5.06,2.1,1.08),146,(1,.39,.09),.55),
                             ((-5,0,7),480,(.92,.62,.44),3)]:
    bpy.ops.object.light_add(type='POINT', location=xyz)
    light=bpy.context.object.data
    light.energy=energy
    light.color=color
    light.shadow_soft_size=size
for m in materials.values():
    rgb,rough,metal=tuple(m.diffuse_color),m.roughness,m.metallic
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs["Base Color"].default_value=rgb
    shader.inputs["Metallic"].default_value=metal
    shader.inputs["Roughness"].default_value=rough
    if m.name=='Flame':
        shader.inputs['Emission Color'].default_value=(1,.37,.045,1)
        shader.inputs['Emission Strength'].default_value=7
    if m.name!='Timber':
        continue
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    pattern=nodes.new("ShaderNodeTexNoise")
    pattern.inputs["Scale"].default_value=5.5
    pattern.inputs["Detail"].default_value=5
    pattern.inputs["Roughness"].default_value=.69
    pattern.inputs["Distortion"].default_value=.26
    scale=nodes.new("ShaderNodeVectorMath")
    scale.operation="MULTIPLY"
    scale.inputs[1].default_value=(.51,12,10)
    xyz=nodes.new("ShaderNodeTexCoord")
    link(xyz.outputs["Object"],scale.inputs[0])
    link(scale.outputs[0],pattern.inputs[0])
    tint=nodes.new("ShaderNodeValToRGB")
    tint.color_ramp.elements[0].position=.25
    tint.color_ramp.elements[0].color=(.018,.012,.009,1)
    tint.color_ramp.elements[1].position=.78
    tint.color_ramp.elements[1].color=(.38,.22,.11,1)
    link(pattern.outputs[0],tint.inputs[0])
    link(tint.outputs[0],shader.inputs["Base Color"])
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.46
    bump.inputs['Distance'].default_value=.041
    link(pattern.outputs[0],bump.inputs["Height"])
    link(bump.outputs[0],shader.inputs["Normal"])


def render(name, center, width, w, h, visible):
    for ob in scene.objects:
        if ob.type=='MESH':
            ob.hide_render=not visible(ob.name)
    scene.camera.data.ortho_scale=width
    scene.camera.location=(*center,10)
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.render.filepath=str(out.parent/(name+'.webp'))
    bpy.ops.render.render(write_still=True)


render('storm-lamp',(-5.34,2.31),1.92,288,288,lambda n:n=='Lantern')
render('oak-launch',(0,0),13.6,2040,1140,lambda n:n not in ['Lantern','Needle'])
