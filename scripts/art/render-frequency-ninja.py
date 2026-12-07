"""Blender source for the transparent studio portrait. Run with blender -b -P this_file."""
import bpy
from math import sin, cos, pi, exp, copysign
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def material(name, color, roughness, weave=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    if weave:
        shader.inputs["Specular IOR Level"].default_value = .22
        grain = tree.nodes.new("ShaderNodeTexNoise")
        grain.inputs["Scale"].default_value = 100
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .16
        bump.inputs["Distance"].default_value = .020
        tree.links.new(grain.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return mat

hood = material("Woven obsidian", (.022,.024,.031), .55, True)
trim = material("Graphite folded edge", (.042,.044,.052), .43, True)
visor = material("Smoked ceramic", (.012,.014,.019), .29)
lining = material("Oxblood silk", (.087,.008,.016), .48, True)

def surface(name, point, mat, rows=32, cols=120, wrap=True):
    vertices = [point(i/cols, j/rows) for j in range(rows+1) for i in range(cols + (not wrap))]
    stride = cols + (not wrap)
    faces = []
    for j in range(rows):
        for i in range(cols):
            k = (i+1)%stride
            n = j*stride
            faces.append((n+i,n+k,n+k+stride,n+i+stride))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = True
    return obj

def spow(x,n):
    return copysign(abs(x)**n,x)

def head(t,h,offset=0):
    # h is the vertical fraction of a softly squared hood.
    a = 2*pi*t
    r = max(.00001, 1-abs(h)**2.2)**.45
    return ((1.10*r+offset)*spow(sin(a),.86),
            -(.83*r+offset)*spow(cos(a),.86), .47+h)

surface("Hood",lambda t,v:head(t,2*v-1), hood,64)

def wrap_layer(name, lower, upper, mat, lift):
    def shape(t,v):
        a=2*pi*t
        h=lower(a)*(1-v)+upper(a)*v
        return head(t,h,.019+lift*sin(pi*v)**.65)
    surface(name,shape,mat,18)

wrap_layer("Eye recess",lambda a:-.27+.035*cos(2*a),lambda a:.21+.06*sin(a),visor,.018)
wrap_layer("Knotted brow wrap",lambda a:.145+.105*sin(a)+.026*cos(2*a),lambda a:.43+.15*sin(a),hood,.068)
wrap_layer("Crown fold",lambda a:.44+.15*sin(a),lambda a:.53+.15*sin(a),trim,.023)
wrap_layer("Face veil",lambda a:-.84+.06*sin(a),lambda a:-.22+.12*exp(-13*sin(a)**2)+.04*sin(a),hood,.085)
wrap_layer("Diagonal veil fold",lambda a:-.67+.13*sin(a),lambda a:-.53+.14*sin(a),trim,.075)

def cowl(t,v):
    a=2*pi*t
    z=-1.7+1.55*v
    r=(.02+sin(pi*(.013+.958*v))**.67)*(2.1-1.10*v)
    return (r*sin(a),-.64*r*cos(a),z+.20*sin(a)*sin(pi*v)-.14*abs(sin(a)))
surface("Rounded shoulders",cowl,hood,54)

def collar(name, z, angle, radius, mat):
    def shape(t,v):
        a=2*pi*t
        r=radius-.21*v+.035*sin(pi*v)
        return (r*sin(a),-.79*r*cos(a),z+.49*v+angle*sin(a)+.12*(1-cos(a)))
    surface(name,shape,mat,20)
collar("Outer crossed collar",-.99,-.39,1.16,trim)
collar("Inner crossed collar",-.79,.31,.98,hood)

def tail(name, start, end, width, bend, mat):
    def shape(t,v):
        x=start[0]+(end[0]-start[0])*t
        z=start[1]+(end[1]-start[1])*t+bend*sin(t*pi*1.65)
        w=width*(.14+sin(pi*(.07+.91*t))**.7)
        return (x,.25-.24*sin(t*pi*2)+.12*(v-.5)**2,z+w*(v-.5))
    obj=surface(name,shape,mat,8,64,False)
    mod=obj.modifiers.new("Woven thickness","SOLIDIFY")
    mod.thickness=.027
tail("Lower tie",(-.92,.77),(-1.51,-.11),.23,.14,hood)
tail("Upper tie",(-.94,.76),(-1.72,.41),.26,.14,lining)

def area(name, pos, energy, color, size):
    bpy.ops.object.light_add(type='AREA', location=pos)
    lamp=bpy.context.object
    lamp.name=name
    lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy=energy
    lamp.data.color=color
    lamp.data.shape='DISK'
    lamp.data.size=size
area("Cool softbox",(-3,-3.2,4.4),390,(.8,.85,1),3.1)
area("Crimson rim",(2.4,.8,2),420,(1,.065,.095),2)
area("Soft fill",(2,-4,1),60,(.78,.83,1),3.5)
area("Shoulder rim",(-2.8,1,.8),170,(.82,.49,.48),2)
bpy.ops.object.camera_add(location=(0,-9,0))
camera=bpy.context.object
camera.rotation_euler=Vector((0,1,0)).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO'
camera.data.ortho_scale=5.25
scene.camera=camera
scene.render.engine='CYCLES'
scene.cycles.samples=64
scene.cycles.use_denoising=False
scene.render.resolution_x=scene.render.resolution_y=704
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=94
scene.render.filepath=str(Path(__file__).resolve().parents[2]/"public/images/frequency/shadow-ninja.webp")
bpy.ops.render.render(write_still=True)
