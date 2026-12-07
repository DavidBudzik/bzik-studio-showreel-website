import bpy, sys
out=sys.argv[sys.argv.index('--')+1]
for name in ['ENV_Ceiling','CAMERAS','LIGHTS']:
    c=bpy.data.collections.get(name)
    if c:
        for o in c.all_objects: o.select_set(False); o.hide_render=True; o.hide_set(True)
        c.hide_render=True
lc=bpy.context.view_layer.layer_collection
def excl(l):
    if l.name in ('ENV_Ceiling','CAMERAS','LIGHTS'): l.exclude=True
    for ch in l.children: excl(ch)
excl(lc)
sc=bpy.context.scene
for me in list(bpy.data.meshes):
    if me.users and len(me.vertices)>6000:
        tmp=bpy.data.objects.new('_dec_tmp',me); sc.collection.objects.link(tmp)
        md=tmp.modifiers.new('d','DECIMATE'); md.ratio=max(0.12,5000/len(me.vertices))
        bpy.context.view_layer.update()
        dg=bpy.context.evaluated_depsgraph_get()
        nm=bpy.data.meshes.new_from_object(tmp.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
        bpy.data.objects.remove(tmp)
        me.user_remap(nm)
for im in bpy.data.images:
    if im.size[0]>0 and im.source=='FILE':
        big=('floor' in im.name or 'veneer' in im.name or 'deck' in im.name or 'slate' in im.name or 'marble' in im.name)
        t=1024 if big else 512
        if 'disp' in im.name: t=64
        if im.size[0]>t:
            r=t/im.size[0]; im.scale(int(im.size[0]*r),int(im.size[1]*r))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_visible=True, export_apply=True,
    export_cameras=False, export_lights=False, export_yup=True, export_image_format='JPEG',
    export_jpeg_quality=72, export_texcoords=True, export_normals=True, export_materials='EXPORT')
print("DONE",out)
