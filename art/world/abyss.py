"""Orthographic creature components. Run with Blender 4.3 from the root."""
import bpy
from math import sin, cos, pi
from random import Random
from pathlib import Path

dest=Path(__file__).resolve().parents[2]/"web/assets"
rng=Random(1898)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.max_bounces=2
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=93
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.render.resolution_x=scene.render.resolution_y=680
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Depth")
scene.world.color=(.04,.12,.14)
bpy.ops.object.camera_add(location=(0,0,9))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=6
for pos,energy,color in [((2,2,2),570,(.44,.85,1)),((-2,0,2.4),225,(1,.68,.38)),((0,-3,.4),150,(.14,.65,.61))]:
    bpy.ops.object.light_add(type='POINT',location=pos)
    lamp=bpy.context.object.data
    lamp.energy=energy
    lamp.color=color
    lamp.shadow_soft_size=1


def material(name,color,glow=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1)
    shader.inputs['Roughness'].default_value=.31
    shader.inputs['Emission Color'].default_value=(*color,1)
    shader.inputs['Emission Strength'].default_value=glow
    nodes=m.node_tree.nodes
    noise=nodes.new("ShaderNodeTexNoise")
    noise.inputs['Scale'].default_value=26
    noise.inputs['Detail'].default_value=4
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.42
    bump.inputs['Distance'].default_value=.036
    m.node_tree.links.new(noise.outputs[0],bump.inputs["Height"])
    m.node_tree.links.new(bump.outputs[0],shader.inputs["Normal"])
    return m


skin=material('Eel hide',(.021,.071,.079))
bone=material('Whalebone',(.72,.58,.34))
iron=material('Oxide',(.148,.065,.037))
black=material('Throat',(.001,.003,.006))
ghost=material('Medusa',(.11,.29,.32),.34)
eye=material('Lure',(1,.34,.036),6)
frost=material('Teeth',(.39,.89,.84),1)
objects=[]


def ball(pos,scale,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=14,location=pos)
    ob=bpy.context.object
    ob.scale=scale
    ob.data.materials.append(m)
    objects.append(ob)


def tendon(path,r,m):
    curve=bpy.data.curves.new("Spine","CURVE")
    curve.dimensions='3D'
    curve.bevel_depth=r
    curve.bevel_resolution=2
    spline=curve.splines.new('POLY')
    spline.points.add(len(path)-1)
    for i,(p,v) in enumerate(zip(spline.points,path)):
        p.co=(*v,1)
        p.radius=max(.012,(1-i/(len(path)-1))**.61)
    ob=bpy.data.objects.new("Spine",curve)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(m)
    objects.append(ob)


def render(name):
    scene.render.filepath=str(dest/("abyss-"+name+".webp"))
    bpy.ops.render.render(write_still=True)
    for ob in objects:
        ob.hide_render=True
    objects.clear()


# The paired jaws rotate around the same point in the water.
ball((0,1.35,-.3),(2.87,1.48,.46),skin)
ball((0,.82,.16),(2.62,.92,.35),black)
for row in range(3):
    for i in range(27):
        a=(i+.5)*pi/27
        x=(2.51+.12*row)*cos(a)
        y=.2+(1.15+.22*row)*sin(a)
        length=rng.uniform(.25,.68)*(.6+row*.36)
        tendon([(x-.14*x*t,y-length*t-.11*sin(t*pi),.64+.1*row+.25*t)
                for t in (0,.15,.4,.7,1)],rng.uniform(.047,.132),bone if row else iron)
for i in range(56):
    a=pi*(i+.5)/56
    x,y=2.64*cos(a),.15+1.67*sin(a)
    ball((x,y,.9),(.21,.16,.17),skin if i%4 else iron)
    if i%5==1:
        ball((x*.97,y+.17,1.01),(.052,.053,.04),eye)
render("jaw")

# An angler with a suspended false light and long articulated streamers.
for i in range(61):
    a=i*2*pi/61
    reach=rng.uniform(.65,1.45)
    tendon([((.84+reach*t)*cos(a+.38*t)+.18*sin(12*t+i)*t,
             (.87+reach*t)*sin(a+.38*t)-t*.54,.2*sin(7*t+i))
            for t in [k/40 for k in range(41)]],rng.uniform(.014,.089),ghost if i%5 else bone)
ball((0,0,0),(1.05,1.18,.5),skin)
for i in range(17):
    a=2*pi*i/17
    tendon([(cos(a)*r,sin(a)*r,.63-r*r*.32) for r in (.4,.6,.85,1,1.3)],.091,ghost)
ball((0,0,.62),(.38,.47,.21),eye)
for x in [-.29,-.15,.15,.29]:
    tendon([(x*1.35,-.51,.84),(x,0,.9),(x*1.35,.51,.84)],.045,iron)
render("lure")

# Each bell carries a dark resonating cavity. Stagger separate swimmers.
for i in range(42):
    x=rng.uniform(-.68,.68)
    length=rng.uniform(1,3)
    tendon([(x+.46*sin(t*5+x*4)+.09*sin(i+t*13),.71-length*t,.2*cos(t*5+i))
            for t in [j/40 for j in range(41)]],rng.uniform(.017,.097),ghost)
ball((0,1.02,0),(1.09,1.34,.66),ghost)
ball((0,.8,.44),(.64,.88,.39),black)
for i in range(23):
    a=pi*(i+.5)/23
    tendon([(.85*cos(a),.76+1.15*sin(a),.46),
            (.55*cos(a),.64+.82*sin(a),.77),
            (.43*cos(a),.59+.69*sin(a),.82)],.035,frost)
render("chorister")
