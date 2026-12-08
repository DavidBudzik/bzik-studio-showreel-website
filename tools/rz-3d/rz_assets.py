"""Load David's supplied models as single joined meshes: base centred at the origin, front facing -Y, in metres."""
import bpy, os, math
from mathutils import Vector, Matrix
A = os.path.expanduser('~/Documents/img2-interior/rz-plan/assets/models')

def _new_objs(before):
    return [o for o in bpy.context.scene.objects if o.name not in before]

def _join(objs, name, keep=None):
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    ms = []
    for o in objs:
        if o.type == 'MESH' and (keep is None or keep(o)):
            me = o.data.copy(); me.transform(o.matrix_world)
            n = bpy.data.objects.new(name, me); sc.collection.objects.link(n); ms.append(n)
    for o in objs:
        if o.name in bpy.data.objects: bpy.data.objects.remove(o, do_unlink=True)
    if not ms: raise RuntimeError('no meshes for ' + name)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active; j.name = name
    return j

def _normalise(o, yaw=0.0, size=None, axis=0):
    me = o.data
    if yaw: me.transform(Matrix.Rotation(yaw, 4, 'Z'))
    xs = [v.co for v in me.vertices]
    lo = Vector([min(c[i] for c in xs) for i in range(3)]); hi = Vector([max(c[i] for c in xs) for i in range(3)])
    me.transform(Matrix.Translation(Vector(((lo.x + hi.x) / -2, (lo.y + hi.y) / -2, -lo.z))))
    if size:
        s = size / (hi - lo)[axis]; me.transform(Matrix.Scale(s, 4))
    o.matrix_world = Matrix.Identity(4)
    return o

def dims(o):
    xs = [v.co for v in o.data.vertices]
    return [round(max(c[i] for c in xs) - min(c[i] for c in xs), 3) for i in range(3)]

def obj(path, name, **kw):
    before = {o.name for o in bpy.context.scene.objects}
    bpy.ops.wm.obj_import(filepath=os.path.join(A, path))
    return _join(_new_objs(before), name, kw.pop('keep', None))

def gltf(path, name):
    before = {o.name for o in bpy.context.scene.objects}
    bpy.ops.import_scene.gltf(filepath=os.path.join(A, path))
    return _join(_new_objs(before), name)

def blend(path, name):
    with bpy.data.libraries.load(os.path.join(A, path), link=False) as (src, dst):
        dst.objects = list(src.objects)
    objs = [o for o in dst.objects if o is not None]
    for o in objs: bpy.context.scene.collection.objects.link(o)
    for im in bpy.data.images:
        if im.packed_file is None and im.filepath and not os.path.exists(bpy.path.abspath(im.filepath)): pass
    return _join(objs, name)

def lightpack(name, x0, x1):
    before = {o.name for o in bpy.context.scene.objects}
    bpy.ops.wm.obj_import(filepath=os.path.join(A, 'lightpack/Light Pack.obj'))
    new = _new_objs(before); bpy.context.view_layer.update()
    def keep(o):
        xs = [(o.matrix_world @ Vector(c)).x for c in o.bound_box]
        return x0 <= (min(xs) + max(xs)) / 2 <= x1
    return _join(new, name, keep)

def place(o, x, y, yaw=0.0, z=0.0):
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z')
    return o

def instance(src, name, x, y, yaw=0.0, z=0.0):
    o = bpy.data.objects.new(name, src.data); bpy.context.scene.collection.objects.link(o)
    return place(o, x, y, yaw, z)
