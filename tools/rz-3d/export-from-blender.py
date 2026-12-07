"""RZ apartment -> web GLB.
Run: Blender -b RZ_apartment_v002_styleguide.blend --python build.py -- out.glb
Never saves the .blend; everything happens in memory.
"""
import bpy, bmesh, sys, os
import numpy as np
from mathutils import Vector, Matrix

OUT = sys.argv[sys.argv.index('--') + 1]
CUT = 1.45
TEX = os.path.expanduser('~/Documents/img2-interior/rz-plan/assets/textures')
sc = bpy.context.scene

# ---------- 0. hide ceiling, cameras, lights ----------
def excl(l):
    if l.name in ('ENV_Ceiling', 'CAMERAS', 'LIGHTS', 'TERRACE_Plants'): l.exclude = True
    for ch in l.children: excl(ch)
excl(bpy.context.view_layer.layer_collection)

# ---------- 1. remove terrace plants ----------
gone = 0
for o in list(bpy.data.objects):
    if o.name == 'plant_monstera_69' or o.name.startswith('plant_terrace') or any(c.name == 'TERRACE_Plants' for c in o.users_collection):
        bpy.data.objects.remove(o); gone += 1
print('TERRACE_PLANTS_REMOVED', gone)
# ---------- 1b. lounge terrace: outdoor kitchen to the west balustrade, lounge set mirrored to the east ----------
XC = (-2.92 + 2.40) / 2                     # between the west glass balustrade and the east parapet
MX = Matrix(((-1, 0, 0, 2 * XC), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
NORTH = Matrix.Translation((0, 0.30, 0))   # clears the stepped south parapet
DY = -10.29 - (-8.70)                        # south end of the east parapet, away from the terrace door
for name in ['OK_Base', 'OK_Top', 'OK_Sink']:
    o = bpy.data.objects.get(name)
    if o: o.matrix_world = Matrix.Translation((0, DY, 0)) @ o.matrix_world
print('COUNTER_MOVED')

# ---------- 1c. lounge terrace: replace the indoor-style set with a teak outdoor set ----------
import math
def kill(o):
    for ch in list(o.children): kill(ch)
    bpy.data.objects.remove(o)
for n in ['T_Rug', 'terrace_sofa_proc_60', 'terrace_sofa_side_proc_72', 'terrace_coffee_proc_82', 'terrace_coffee2_proc_86',
          'terrace_chair_78', 'terrace_chair_79', 'terrace_chair_80', 'terrace_chair_81']:
    o = bpy.data.objects.get(n)
    if o: kill(o)
def mat(n):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True; return m
MIRROR = True
OUT_COL = bpy.data.collections.new('TERRACE_OutdoorSet'); sc.collection.children.link(OUT_COL)
def rbox(name, frame, c, d, m, r=.008, seg=2, tilt=0.0, smooth=False, cyl=False, pitch=0.0):
    """c = local centre, d = size, frame = (ox, oy, yaw); front of every piece faces local -y."""
    if MIRROR:   # mirror the layout across the terrace without negative scale
        c = (-c[0], c[1], c[2]); frame = (2 * XC - frame[0], frame[1], -frame[2]); pitch = -pitch
    bm = bmesh.new()
    if cyl:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=.5, radius2=.5, depth=1)
    else:
        bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))
    if r > 0:
        edges = [e for e in bm.edges if not cyl or abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=edges, offset=min(r, min(d) / 2.2), segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth or cyl:
        for p in me.polygons: p.use_smooth = True
    me.materials.append(mat(m))
    o = bpy.data.objects.new(name, me); OUT_COL.objects.link(o)
    ox, oy, yaw = frame; cs, sn = math.cos(yaw), math.sin(yaw)
    o.location = (ox + c[0] * cs - c[1] * sn, oy + c[0] * sn + c[1] * cs, c[2])
    o.rotation_euler = (tilt, pitch, yaw)
    return o

def lounge_chair(tag, frame):
    W, D = .78, .82
    for sx in (-1, 1):
        rbox(f'{tag}_arm{sx}', frame, (sx * (W / 2 - .035), 0, .29), (.07, D, .58), 'M_Teak', r=.012, seg=3)
    for sy in (-1, 1):
        rbox(f'{tag}_rail{sy}', frame, (0, sy * (D / 2 - .03), .20), (W - .14, .05, .10), 'M_Teak')
    rbox(f'{tag}_backframe', frame, (0, D / 2 - .05, .47), (W - .14, .04, .44), 'M_Teak', tilt=-.14)
    rbox(f'{tag}_seat', frame, (0, -.04, .33), (W - .15, D - .12, .14), 'M_Outdoor_Fabric', r=.045, seg=4, smooth=True)
    rbox(f'{tag}_back', frame, (0, D / 2 - .15, .58), (W - .16, .15, .42), 'M_Outdoor_Fabric', r=.05, seg=4, smooth=True, tilt=-.16)

def sofa(tag, frame, W, arm_lo, arm_hi, pillows=()):
    D = .90
    rbox(f'{tag}_plinth', frame, (0, 0, .14), (W, D, .10), 'M_Teak', r=.01)
    for fx in (-W / 2 + .06, W / 2 - .06):
        for fy in (-D / 2 + .06, D / 2 - .06):
            rbox(f'{tag}_foot', frame, (fx, fy, .045), (.07, .07, .09), 'M_Teak', r=.006)
    rbox(f'{tag}_backrail', frame, (0, D / 2 - .035, .36), (W, .07, .34), 'M_Teak', r=.01)
    x0, x1 = -W / 2 + (.08 if arm_lo else 0), W / 2 - (.08 if arm_hi else 0)
    if arm_lo: rbox(f'{tag}_armL', frame, (-W / 2 + .04, 0, .33), (.08, D, .50), 'M_Teak', r=.012, seg=3)
    if arm_hi: rbox(f'{tag}_armR', frame, (W / 2 - .04, 0, .33), (.08, D, .50), 'M_Teak', r=.012, seg=3)
    n = max(1, round((x1 - x0) / .82)); w = (x1 - x0) / n
    for i in range(n):
        cx = x0 + w * (i + .5)
        rbox(f'{tag}_seat{i}', frame, (cx, -.03, .28), (w - .015, D - .10, .18), 'M_Outdoor_Fabric', r=.05, seg=4, smooth=True)
        rbox(f'{tag}_back{i}', frame, (cx, D / 2 - .17, .58), (w - .03, .20, .42), 'M_Outdoor_Fabric', r=.06, seg=4, smooth=True, tilt=-.15)
    for i, (px, m) in enumerate(pillows):
        rbox(f'{tag}_pillow{i}', frame, (px, D / 2 - .32, .56), (.46, .13, .44), m, r=.06, seg=4, smooth=True, tilt=-.28)

R90 = math.pi / 2
# L-shaped sofa: long run against the east parapet, short return along the south edge
sofa('OS_SofaLong', (1.86, -8.55, -R90), 2.70, True, False, [(-.95, 'M_Linen_Sand'), (-.45, 'M_Linen_Charcoal'), (.55, 'M_Linen_Sand')])
sofa('OS_SofaReturn', (0.61, -9.46, math.pi), 1.62, False, True, [(.30, 'M_Linen_Charcoal')])
# two teak lounge chairs facing the sofa
lounge_chair('OS_Chair1', (-0.25, -7.40, R90))
lounge_chair('OS_Chair2', (-0.25, -8.35, R90))
# coffee table: travertine top on a teak base
ct = (0.80, -8.05, 0)
rbox('OS_Coffee_top', ct, (0, 0, .325), (.62, 1.10, .045), 'M_Stone_Pale', r=.008)
for sy in (-1, 1):
    rbox('OS_Coffee_leg', ct, (0, sy * .42, .15), (.50, .06, .30), 'M_Teak', r=.006)
rbox('OS_Coffee_shelf', ct, (0, 0, .07), (.50, .84, .025), 'M_Teak', r=.004)
rbox('OS_Coffee_bowl', ct, (.08, .22, .38), (.24, .24, .07), 'M_Ceramic_White', r=.03, seg=3, cyl=True)
# round concrete side table at the open end of the sofa
rbox('OS_Side', (1.86, -6.92, 0), (0, 0, .22), (.42, .42, .44), 'M_Outdoor_Concrete', r=.01, cyl=True)
# flat-woven jute rug
rbox('OS_Rug', (0.78, -8.35, 0), (0, 0, .006), (3.05, 3.15, .012), 'M_Rug_Jute', r=0)
MIRROR = False
print('OUTDOOR_SET', len(OUT_COL.objects))

# ---------- 1d. north terrace: sun loungers along the balustrade, bench with a side table ----------
for n in ['terrace_chaise_proc_15', 'terrace_chaise_proc_22', 'terrace_side_proc_29',
          'terrace_chair_13', 'terrace_chair_14', 'terrace_table_proc_9']:
    o = bpy.data.objects.get(n)
    if o: kill(o)
def lounger(tag, frame):
    """Teak sun lounger lying along local x, backrest raised at the +x end."""
    L, W = 1.95, .70
    for sy in (-1, 1):
        rbox(f'{tag}_rail', frame, (0, sy * (W / 2 - .025), .25), (L, .05, .11), 'M_Teak', r=.008)
        for sx in (-1, 1):
            rbox(f'{tag}_leg', frame, (sx * (L / 2 - .06), sy * (W / 2 - .05), .10), (.06, .06, .20), 'M_Teak', r=.006)
    flat_len = L - .74; fx = -L / 2 + .04 + flat_len / 2
    rbox(f'{tag}_deck', frame, (fx, 0, .315), (flat_len, W - .08, .03), 'M_Teak', r=.004)
    rbox(f'{tag}_mat', frame, (fx, 0, .37), (flat_len, W - .10, .08), 'M_Outdoor_Fabric', r=.03, seg=3, smooth=True)
    a = .6; hx = L / 2 - .70
    cx, cz = hx + .35 * math.cos(a), .37 + .35 * math.sin(a)
    rbox(f'{tag}_backmat', frame, (cx, 0, cz), (.70, W - .10, .08), 'M_Outdoor_Fabric', r=.03, seg=3, smooth=True, pitch=-a)
    rbox(f'{tag}_backslab', frame, (cx + .031, 0, cz - .045), (.70, W - .08, .03), 'M_Teak', r=.004, pitch=-a)
    rbox(f'{tag}_pillow', frame, (cx + .12, 0, cz + .14), (.16, .42, .28), 'M_Linen_Sand', r=.05, seg=3, smooth=True, pitch=-a)
lounger('OS_Lounger1', (12.72, 0.86, 0))
lounger('OS_Lounger2', (15.22, 0.86, math.pi))
rbox('OS_LoungerTable', (13.97, 0.86, 0), (0, 0, .21), (.42, .42, .42), 'M_Outdoor_Concrete', r=.01, cyl=True)
# teak bench against the facade between the two doors, facing the view, small coffee table beside it
bf = (5.65, 0.16, math.pi)
rbox('OS_Bench_seat', bf, (0, 0, .41), (1.10, .44, .05), 'M_Teak', r=.008)
for sx in (-1, 1):
    rbox('OS_Bench_leg', bf, (sx * .48, 0, .195), (.06, .40, .39), 'M_Teak', r=.006)
rbox('OS_Bench_stretch', bf, (0, 0, .10), (.92, .05, .05), 'M_Teak', r=.004)
rbox('OS_Bench_cush', bf, (0, .01, .465), (1.06, .40, .06), 'M_Outdoor_Fabric', r=.025, seg=3, smooth=True)
rbox('OS_Bench_pillow1', bf, (-.25, .15, .62), (.42, .12, .34), 'M_Linen_Sand', r=.05, seg=3, smooth=True, tilt=-.2)
rbox('OS_Bench_pillow2', bf, (.28, .15, .62), (.40, .12, .32), 'M_Linen_Charcoal', r=.05, seg=3, smooth=True, tilt=-.2)
st = (4.80, 0.32, 0)
rbox('OS_BTable_top', st, (0, 0, .43), (.46, .46, .03), 'M_Teak', r=.006, cyl=True)
rbox('OS_BTable_stem', st, (0, 0, .215), (.05, .05, .40), 'M_Metal_Black', r=0, cyl=True)
rbox('OS_BTable_base', st, (0, 0, .01), (.30, .30, .02), 'M_Metal_Black', r=.004, cyl=True)
rbox('OS_BTable_cup', st, (.08, -.05, .49), (.08, .08, .09), 'M_Ceramic_White', r=0, cyl=True)
print('NORTH_TERRACE', len(OUT_COL.objects))

# ---------- 1e. dining: new oak table and upholstered oak chairs, pulled in to the table ----------
for n in ['dining_proc_49'] + [f'dining_chair_{i}' for i in range(53, 59)]:
    o = bpy.data.objects.get(n)
    if o: kill(o)
TX, TY = 5.57, -2.10
tf = (TX, TY, 0)
rbox('DN_Table_top', tf, (0, 0, .74), (1.00, 2.30, .04), 'M_Oak_Light', r=.012, seg=3)
rbox('DN_Table_apron', tf, (0, 0, .695), (.84, 2.00, .05), 'M_Oak_Light', r=.004)
for sy in (-1, 1):
    rbox('DN_Table_leg', tf, (0, sy * .82, .35), (.72, .07, .67), 'M_Oak_Smoked', r=.01, seg=2)
rbox('DN_Table_stretch', tf, (0, 0, .16), (.07, 1.58, .07), 'M_Oak_Smoked', r=.008)
def dining_chair(tag, frame):
    for sx in (-1, 1):
        rbox(f'{tag}_legF', frame, (sx * .19, -.19, .215), (.04, .04, .43), 'M_Oak_Light', r=0, cyl=True)
        rbox(f'{tag}_post', frame, (sx * .19, .20, .40), (.04, .04, .80), 'M_Oak_Light', r=0, cyl=True, tilt=-.07)
    rbox(f'{tag}_frame', frame, (0, 0, .425), (.44, .44, .04), 'M_Oak_Light', r=.006)
    rbox(f'{tag}_seat', frame, (0, -.01, .47), (.44, .44, .055), 'M_Woven_WarmGrey', r=.022, seg=3, smooth=True)
    rbox(f'{tag}_back', frame, (0, .225, .70), (.44, .03, .16), 'M_Oak_Light', r=.012, seg=2, tilt=-.10)
    rbox(f'{tag}_rail', frame, (0, .21, .55), (.40, .02, .03), 'M_Oak_Light', r=.004, tilt=-.07)
GAP = .50 + .26 - .14          # chair centre from the table axis: seat front tucked 14 cm under the top
for k, dy in enumerate((-.80, 0, .80)):
    dining_chair(f'DN_ChairW{k}', (TX - GAP, TY + dy, -math.pi / 2 + math.pi))
    dining_chair(f'DN_ChairE{k}', (TX + GAP, TY + dy, -math.pi / 2))
print('DINING_SET')

# ---------- 1f. David's supplied models replace the procedural pieces ----------
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rz_assets as RA
def kill_prefix(p):
    for o in [o for o in sc.objects if o.name.startswith(p)]:
        if o.name in bpy.data.objects: kill(o)
def link_out(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    OUT_COL.objects.link(o); return o
def remap(o, table):
    for s in o.material_slots:
        for k, v in table.items():
            if s.material and s.material.name.startswith(k): s.material = mat(v) if isinstance(v, str) else v

# living sofa: leather L-sectional (sofa-8) in the old sofa's upholstery, coffee tables nudged clear of the chaise
seat_m = bpy.data.objects['DC_Sofa_seat_0'].active_material
pil_m = bpy.data.objects['DC_Sofa_cushion_blush_a'].active_material
print('SOFA_MATS', seat_m.name, pil_m.name)
for o in [o for o in sc.objects if o.name.startswith('DC_Sofa_') and 'cushion' not in o.name]: kill(o)
sofa = RA._normalise(RA.obj('sofa8/sofa-8.obj', 'LV_Sofa'))
sofa.data.transform(Matrix.Scale(1.40, 4))
remap(sofa, {'Black_grain': seat_m, 'Dark_brown': seat_m, 'Plain_Gold': seat_m, 'Polished_Walnut': 'M_Oak_Smoked', 'Polished_Black': 'M_Metal_Black'})
d = RA.dims(sofa); RA.place(sofa, 2.49, -0.39 - d[1] / 2); link_out(sofa)
for n in ['coffee_a_proc_17', 'coffee_b_proc_21', 'DC_Books_coffee', 'DC_Vase_coffee', 'DC_Bowl_yellow']:
    o = bpy.data.objects.get(n)
    if o: o.location.x -= .45; o.location.y -= .15
# lounge armchair (glTF, own PBR textures) facing the sofa across the coffee tables
arm = RA._normalise(RA.gltf('lounge_armchair/scene.gltf', 'LV_Armchair'), size=.76)
RA.place(arm, 3.62, -3.30, math.pi + .45); link_out(arm)
# floor lamp at the open end of the sofa
fl = RA._normalise(RA.lightpack('LV_FloorLamp', 3.15, 3.67)); RA.place(fl, 0.80, -0.75); link_out(fl)

# dining: six shell chairs at the same places as before
kill_prefix('DN_Chair')
shell = RA._normalise(RA.blend('chairs/chair-69210_frame_black_grey.blend', 'DN_Shell')); link_out(shell)
# style guide: blush chairs on black legs. Faces below the seat become black metal, the shell blush.
sm = shell.data; sm.materials.clear(); sm.materials.append(mat('M_Fabric_Blush')); sm.materials.append(mat('M_Metal_Black'))
for p in sm.polygons: p.material_index = 1 if p.center.z < .38 else 0
for k, dy in enumerate((-.80, 0, .80)):
    for side, x, yaw in (('W', TX - GAP, math.pi / 2), ('E', TX + GAP, -math.pi / 2)):
        link_out(RA.instance(shell, f'DN_Chair{side}{k}', x, TY + dy, yaw))
bpy.data.objects.remove(shell)

# pendants: dome lamps over the dining table and the island, corded to the ceiling
for n in ['pendant_dining_proc_30', 'pendant_island_proc_56', 'pendant_island_proc_60', 'pendant_island_proc_64']:
    o = bpy.data.objects.get(n)
    if o: kill(o)
dome = RA._normalise(RA.lightpack('PD_Dome', -12.05, -11.5)); link_out(dome)
CEIL = 3.5
def pendant(name, x, y, z, s):
    o = link_out(RA.instance(dome, name, x, y, 0, z)); o.scale = (s, s, s)
    top = z + RA.dims(dome)[2] * s
    if top < CEIL - .01:
        rbox(name + '_cord', (x, y, 0), (0, 0, (top + CEIL) / 2), (.008, .008, CEIL - top), 'M_Metal_Black', r=0, cyl=True)
globe = RA._normalise(RA.lightpack('PD_Globe', -8.35, -7.95)); link_out(globe)
print('GLOBE', RA.dims(globe), [m.name for m in globe.data.materials])
gs = .50 / max(RA.dims(globe)[0], .01)          # style guide: one soft white globe over the dining table
globe.scale = (gs, gs, gs); RA.place(globe, TX, TY, 0, 1.55); globe.scale = (gs, gs, gs)
gtop = 1.55 + RA.dims(globe)[2] * gs
rbox('PD_Globe_cord', (TX, TY, 0), (0, 0, (gtop + 3.5) / 2), (.008, .008, 3.5 - gtop), 'M_Metal_Black', r=0, cyl=True)
for s_ in globe.material_slots: s_.material = mat('M_Ceramic_White')
for i, y in enumerate((-1.54, -2.25, -2.96)): pendant(f'PD_Island{i}', 7.83, y, 1.72, .72)
bpy.data.objects.remove(dome)

# study and hall desks: swivel office armchairs
for n in ['office_chair_proc_108', 'office_chair_proc_117']:
    o = bpy.data.objects.get(n)
    if o: kill(o)
off = RA._normalise(RA.blend('chairs/chair-54418_Brown.blend', 'OF_Chair')); link_out(off)
RA.place(off, 11.88, -7.665, -math.pi / 2)
link_out(RA.instance(off, 'OF_Chair2', 11.88, -9.865, -math.pi / 2))

# lounge terrace: butterfly chairs instead of the teak lounge chairs (both sides of the terrace)
kill_prefix('OS_Chair')
bf_ch = RA._normalise(RA.blend('chairs/chair-116426_Frame_LightGray.blend', 'OS_Butterfly')); link_out(bf_ch)
for i, (x, y, yaw) in enumerate(((-0.25, -7.40, R90), (-0.25, -8.35, R90))):
    # same mirrored frames the lounge set uses
    link_out(RA.instance(bf_ch, f'OS_Butterfly{i}', 2 * XC - x, y, -yaw))
bpy.data.objects.remove(bf_ch)

# north terrace: Nelson slatted bench (in the terrace teak) instead of the cushioned bench
kill_prefix('OS_Bench_')
nb = RA._normalise(RA.obj('nelson_bench/Nelson Bench OBJ.obj', 'OS_NelsonBench'))
nb.data.transform(Matrix.Diagonal((1.20 / RA.dims(nb)[0], 1, 1, 1)))
remap(nb, {'Wood': 'M_Teak', 'Metallic_black': 'M_Metal_Black'})
RA.place(nb, bf[0], bf[1], bf[2]); link_out(nb)
print('SUPPLIED_MODELS', len(OUT_COL.objects))

# ---------- 1h. floor zones (style guide): pale stone 120 x 120 in living, kitchen, dining and baths; oak herringbone elsewhere ----------
def rect_of(names):
    pts = [bpy.data.objects[n].matrix_world @ Vector(c) for n in names if n in bpy.data.objects for c in bpy.data.objects[n].bound_box]
    return (min(p.x for p in pts), min(p.y for p in pts), max(p.x for p in pts), max(p.y for p in pts))
STONE = [(-.5, -4.06, 9.97, .5), (-.5, -5.91, 7.46, .5),
         (10.08, -2.05, 13.36, -.26),                            # master bath
         (13.67, -6.32, 16.39, -4.71), (15.02, -7.26, 16.19, -6.32),  # guest bath and its shower
         (7.46, -7.36, 9.32, -5.91)]                             # guest WC
print('STONE_ZONES', [tuple(round(v, 2) for v in r) for r in STONE])
fl = bpy.data.objects['Floor_Tile']; fm = fl.data
bm = bmesh.new(); bm.from_mesh(fm); imw = fl.matrix_world.inverted()
for (x0, y0, x1, y1) in STONE:
    for co, no in (((x0, 0, 0), (1, 0, 0)), ((x1, 0, 0), (1, 0, 0)), ((0, y0, 0), (0, 1, 0)), ((0, y1, 0), (0, 1, 0))):
        g = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=g, plane_co=imw @ Vector(co), plane_no=imw.to_3x3() @ Vector(no), clear_inner=False, clear_outer=False)
bm.to_mesh(fm); bm.free()
if 'M_Floor_Stone' not in fm.materials: fm.materials.append(mat('M_Floor_Stone'))
si = list(fm.materials).index(bpy.data.materials['M_Floor_Stone']); ns = 0
for p in fm.polygons:
    c = fl.matrix_world @ p.center
    if any(x0 + 1e-3 < c.x < x1 - 1e-3 and y0 + 1e-3 < c.y < y1 - 1e-3 for (x0, y0, x1, y1) in STONE):
        p.material_index = si; ns += 1
print('FLOOR_STONE_FACES', ns, len(fm.polygons))

# ---------- 1g. full-height joinery: top faces read as wall (white paint) when the walls are shown up to the ceiling ----------
paint = bpy.data.materials['M_Paint_White']; tops = 0
bpy.context.view_layer.update()
for o in list(sc.objects):
    if o.type != 'MESH' or not o.visible_get(): continue
    ms = {s.material.name for s in o.material_slots if s.material}
    if not ms & {'M_Oak_Light', 'M_Oak_Smoked', 'M_Lacquer_Greige', 'M_Gap'}: continue
    mw = o.matrix_world
    if max((mw @ Vector(c)).z for c in o.bound_box) < 3.3: continue
    if o.data.users > 1: o.data = o.data.copy()
    me = o.data; nm = mw.to_3x3().inverted().transposed()
    idx = None
    for p in me.polygons:
        n = (nm @ p.normal).normalized()
        if abs(n.z) > .9 and (mw @ p.center).z > 3.3:   # some boxes are modelled with inward normals
            if idx is None:
                if 'M_Paint_White' not in me.materials: me.materials.append(paint)
                idx = list(me.materials).index(paint)
            p.material_index = idx; tops += 1
print('JOINERY_TOPS', tops)


# ---------- 2. decimate heavy shared meshes (plants, books) ----------
for me in list(bpy.data.meshes):
    if me.users and len(me.vertices) > 6000:
        tmp = bpy.data.objects.new('_dec', me); sc.collection.objects.link(tmp)
        md = tmp.modifiers.new('d', 'DECIMATE'); md.ratio = max(0.12, 5000 / len(me.vertices))
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        nm = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        bpy.data.objects.remove(tmp); me.user_remap(nm)

# ---------- 3. cap material ----------
cap = bpy.data.materials.new('M_CutCap'); cap.use_nodes = True
b = cap.node_tree.nodes['Principled BSDF']
b.inputs['Roughness'].default_value = 0.95
# architectural section hatch: thin 45-degree lines on a warm off-white ground, tiles seamlessly
N, step = 256, 32
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
d = np.mod(xx + yy, step); d = np.minimum(d, step - d)          # distance to nearest diagonal line, px
ink = np.clip(2.0 - d, 0, 1)                                     # ~1.5 px antialiased line
ground = np.array([.93, .91, .87], np.float32); line = np.array([.24, .23, .21], np.float32)
rgb = ground[None, None, :] * (1 - ink[..., None]) + line[None, None, :] * ink[..., None]
px = np.concatenate([rgb, np.ones((N, N, 1), np.float32)], 2)[::-1].ravel()
hatch = bpy.data.images.new('section_hatch', N, N); hatch.pixels.foreach_set(px); hatch.file_format = 'PNG'; hatch.pack()
ht = cap.node_tree.nodes.new('ShaderNodeTexImage'); ht.image = hatch; ht.interpolation = 'Linear'
cap.node_tree.links.new(ht.outputs['Color'], b.inputs['Base Color'])

# ---------- 4. (no baked cut: the viewer clips live and caps the section with a stencil hatch) ----------

# ---------- 5. PBR textures ----------
def load(name):
    for root, _, files in os.walk(TEX):
        for f in files:
            if f.startswith(name): return bpy.data.images.load(os.path.join(root, f), check_existing=True)
    raise FileNotFoundError(name)

def tinted(src_name, tint, contrast=1.0, size=1024, tag=''):
    src = load(src_name)
    im = src.copy(); im.name = f'{src_name}_{tag}'
    if im.size[0] > size: im.scale(size, int(im.size[1] * size / im.size[0]))
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, 4)
    if tint is not None:
        lum = a[:, :3] @ np.array([.2126, .7152, .0722], np.float32); m = lum.mean() + 1e-4
        a[:, :3] = np.clip(np.array(tint, np.float32)[None, :] * (1 + contrast * (lum / m - 1))[:, None], 0, 1)
    out = bpy.data.images.new(im.name + '_t', w, h); out.pixels.foreach_set(a.ravel())
    out.file_format = 'JPEG'; out.pack(); bpy.data.images.remove(im)
    return out

def plain(name, size=1024, data=False):
    im = load(name)
    if im.size[0] > size: im.scale(size, int(im.size[1] * size / im.size[0])); im.pack()
    if data: im.colorspace_settings.name = 'Non-Color'
    return im

TILE = {'M_CutCap': 1.0}
def pbr(mat_name, diff, tint=None, rough=None, nor=None, tile=1.0, contrast=1.0, metallic=0.0, size=1024, rough_val=None, nstr=.7):
    m = bpy.data.materials.get(mat_name)
    if not m: print('NOMAT', mat_name); return
    nt = m.node_tree; nt.nodes.clear(); nt.links.clear()
    outp = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bs.outputs[0], outp.inputs[0])
    bs.inputs['Metallic'].default_value = metallic
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = tinted(diff, tint, contrast, size, mat_name)
    nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
    if rough:
        r = nt.nodes.new('ShaderNodeTexImage'); r.image = plain(rough, 512, True)
        nt.links.new(r.outputs['Color'], bs.inputs['Roughness'])
    else:
        bs.inputs['Roughness'].default_value = rough_val if rough_val is not None else .7
    if nor:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = plain(nor, 512, True)
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr
        nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
    TILE[mat_name] = tile

def flat(mat_name, color=None, rough=.6, metallic=0.0, alpha=1.0):
    m = bpy.data.materials.get(mat_name)
    if not m: return
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    outp = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bs.outputs[0], outp.inputs[0])
    if color: bs.inputs['Base Color'].default_value = (*color, 1)
    bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metallic
    if alpha < 1:
        bs.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'

# floors and stone
pbr('M_Floor_Zoned', 'herringbone_parquet_diff', (.72, .56, .41), 'herringbone_parquet_rough', 'herringbone_parquet_nor', tile=3.4, contrast=1.0, size=2048, nstr=.5)
semimatte = bpy.data.materials['M_Floor_Zoned'].node_tree
for n in semimatte.nodes:
    if n.type == 'BSDF_PRINCIPLED': n.inputs['Specular IOR Level'].default_value = .35
pbr('M_Floor_Stone', 'smooth_concrete_floor_diff', (.73, .68, .63), 'smooth_concrete_floor_rough', None, tile=1.2, contrast=.45, size=1024)
def joints(mat_name, px=3, dark=.80):   # 2 mm grout at the edge of every 120 cm tile (one texture repeat = one tile)
    im = next(n.image for n in bpy.data.materials[mat_name].node_tree.nodes if n.type == 'TEX_IMAGE')
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)
    a[:px, :, :3] *= dark; a[:, :px, :3] *= dark; im.pixels.foreach_set(a.ravel()); im.pack()
joints('M_Floor_Stone')
pbr('M_FloorTile_Pale', 'slate_floor_03_diff', (.76, .73, .68), 'slate_floor_03_rough', 'slate_floor_03_nor', tile=1.4, contrast=.7)
pbr('M_Deck_Wood', 'rectangular_paving_diff', (.55, .47, .37), 'rectangular_paving_rough', 'rectangular_paving_nor', tile=2.0, contrast=.85, size=1024)
pbr('M_Stone_Pale', 'marble_01_diff', (.86, .83, .78), 'marble_01_rough', 'marble_01_nor', tile=1.6, contrast=.9)
pbr('M_Marble_Dark', 'marble_01_diff', (.16, .15, .14), 'marble_01_rough', 'marble_01_nor', tile=1.6, contrast=1.4)
pbr('M_Tile_Wall', 'long_white_tiles_diff', None, 'long_white_tiles_rough', 'long_white_tiles_nor', tile=1.0)
pbr('M_Concrete_Dark', 'smooth_concrete_floor_diff', (.13, .12, .11), 'smooth_concrete_floor_rough', None, tile=2.5)
# walls: plaster-like, low contrast
pbr('M_Paint_White', 'smooth_concrete_floor_diff', (.91, .88, .83), 'smooth_concrete_floor_rough', None, tile=3.0, contrast=.1, size=512)
pbr('M_Parapet', 'smooth_concrete_floor_diff', (.89, .86, .81), 'smooth_concrete_floor_rough', None, tile=3.0, contrast=.15, size=512)
# wood
pbr('M_Oak_Light', 'white_oak_veneer_diff', None, 'white_oak_veneer_rough', None, tile=1.2)
pbr('M_Oak_Smoked', 'oak_veneer_01_diff', (.26, .18, .12), 'oak_veneer_01_rough', 'oak_veneer_01_nor', tile=1.2, contrast=1.2)
# textiles
lin = ('rough_linen_diff', 'rough_linen_rough', 'rough_linen_nor')
for name, col in [('M_Linen_Sand', (.79, .72, .60)), ('M_Linen_White', (.90, .88, .84)), ('M_Linen_Charcoal', (.20, .20, .20)),
                  ('M_Woven_WarmGrey', (.50, .47, .43)), ('M_Outdoor_Fabric', (.84, .81, .75)), ('M_Linen_Sheer', (.92, .89, .83)),
                  ('M_BathMat_Oat', (.80, .75, .66))]:
    pbr(name, lin[0], col, lin[1], lin[2], tile=.5, size=512)

# patterned rugs: drawn in numpy over a linen weave, mapped once across each rug (border fits the edge)
weave_src = load('rough_linen_diff'); weave_src.scale(256, 256)
wa = np.empty(256 * 256 * 4, np.float32); weave_src.pixels.foreach_get(wa)
wl = (wa.reshape(256, 256, 4)[:, :, :3] @ np.array([.2126, .7152, .0722], np.float32)); wl = wl / wl.mean()
RUG_N = 1024
weave = np.tile(wl, (RUG_N // 256 * 2, RUG_N // 256 * 2))[::2, ::2][:RUG_N, :RUG_N]
weave = 1 + .55 * (weave - 1)
vv, uu = (np.mgrid[0:RUG_N, 0:RUG_N].astype(np.float32) + .5) / RUG_N
def band(a, b):  # mask for border ring between insets a and b
    d = np.minimum(np.minimum(uu, 1 - uu), np.minimum(vv, 1 - vv)); return (d >= a) & (d < b)
def rug(mat_name, kind, base, c1, c2):
    m = bpy.data.materials.get(mat_name)
    if not m: return
    img = np.empty((RUG_N, RUG_N, 3), np.float32); img[:] = base
    d = np.minimum(np.minimum(uu, 1 - uu), np.minimum(vv, 1 - vv))
    if kind == 'border':      # modern: fringe-free field, double border, soft tone-on-tone bands
        img[(np.floor(vv * 9) % 2 == 0) & (d > .09)] = np.array(base) * .88
        img[band(.035, .05)] = c1; img[band(.07, .078)] = c2
    elif kind == 'lattice':   # thin diagonal lattice
        g = np.abs(((uu + vv) * 7) % 1 - .5) < .03
        g |= np.abs(((uu - vv) * 7) % 1 - .5) < .03
        img[g & (d > .06)] = c1; img[band(.03, .045)] = c2
    elif kind == 'kilim':     # stepped diamonds in bands
        cu, cv = (uu * 5) % 1 - .5, (vv * 3) % 1 - .5
        dm = np.abs(cu) + np.abs(cv)
        img[(dm < .38) & (d > .1)] = c1; img[(dm < .22) & (d > .1)] = c2; img[(dm < .08) & (d > .1)] = base
        img[band(.02, .07)] = c2
        img[band(.035, .055) & ((np.floor(uu * 60) + np.floor(vv * 60)) % 2 == 0)] = c1
    elif kind == 'pin':       # fine grid with a charcoal border
        g = (np.abs((uu * 14) % 1 - .5) > .47) | (np.abs((vv * 14) % 1 - .5) > .47)
        img[g & (d > .06)] = c1; img[band(.025, .045)] = c2
    img = np.clip(img * weave[:, :, None], 0, 1)
    out = bpy.data.images.new(mat_name + '_pat', RUG_N, RUG_N)
    rgba = np.concatenate([img, np.ones((RUG_N, RUG_N, 1), np.float32)], 2)
    out.pixels.foreach_set(rgba.ravel()); out.file_format = 'JPEG'; out.pack()
    nt = m.node_tree; nt.nodes.clear()
    o_ = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bs.outputs[0], o_.inputs[0]); bs.inputs['Roughness'].default_value = .95
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = out; nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
    TILE[mat_name] = 'fit'
rug('M_Rug_Indigo', 'border', (.20, .25, .34), (.84, .80, .72), (.66, .52, .38))
rug('M_Rug_Indigo_Study', 'lattice', (.24, .29, .38), (.70, .66, .58), (.84, .80, .72))
rug('M_Rug_Kilim', 'kilim', (.62, .38, .27), (.86, .80, .70), (.20, .17, .15))
rug('M_Rug_Oatmeal', 'pin', (.76, .70, .61), (.62, .56, .48), (.22, .20, .18))
rug('M_Rug_Wool', 'border', (.49, .42, .35), (.80, .75, .66), (.20, .18, .16))
rug('M_Rug_Jute', 'border', (.66, .57, .43), (.24, .21, .18), (.24, .21, .18))
rug('M_Rug_Wool_Dark', 'lattice', (.17, .15, .13), (.45, .40, .34), (.62, .56, .48))
pbr('M_Teak', 'oak_veneer_01_diff', (.47, .31, .18), 'oak_veneer_01_rough', 'oak_veneer_01_nor', tile=.7, contrast=1.1, size=512)
pass  # jute rug: see rug() below
pbr('M_Outdoor_Concrete', 'smooth_concrete_floor_diff', (.60, .57, .53), 'smooth_concrete_floor_rough', None, tile=.8, contrast=.6, size=512)
pbr('M_Leather_Cognac', 'fabric_leather_02_diff', (.42, .21, .10), 'fabric_leather_02_rough', 'fabric_leather_02_nor', tile=.6, size=512)
pbr('M_Fabric_Blush', 'velour_velvet_diff', (.74, .55, .50), 'velour_velvet_rough', 'velour_velvet_nor', tile=.4, size=512)
pbr('M_Fabric_Indigo', 'velour_velvet_diff', (.16, .21, .33), 'velour_velvet_rough', 'velour_velvet_nor', tile=.4, size=512)
# flat PBR values
flat('M_Metal_Black', (.03, .03, .03), .38, .6)
flat('M_Klil_OnyxBlack', (.025, .025, .025), .35, .5)
flat('M_Brass_Brushed', (.62, .45, .22), .28, 1.0)
flat('M_Sink_Steel', (.55, .55, .55), .22, 1.0)
flat('M_Mirror', (.92, .93, .93), .03, 1.0)
flat('M_Ceramic_White', (.92, .92, .90), .12)
flat('M_BasinIn', (.86, .86, .84), .12)
flat('M_Lacquer_Greige', (.69, .63, .56), .35)
flat('M_Appliance_White', (.86, .86, .84), .25)
flat('M_Glass', (.80, .88, .88), .05, 0, .22)

# ---------- 6. box-mapped UVs in metres, scaled per material ----------
def box_uv(o):
    me = o.data
    if me.users > 1: me = o.data = me.copy()
    s = o.matrix_world.to_scale(); mw = o.matrix_world
    uvl = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    me.uv_layers.active = uvl
    for i, l in enumerate(me.uv_layers):
        pass
    mats = me.materials
    nrm_m = mw.to_3x3().inverted().transposed()
    wco = [mw @ v.co for v in me.vertices]
    lo = [min(c[k] for c in wco) for k in range(3)]; hi = [max(c[k] for c in wco) for k in range(3)]
    for p in me.polygons:
        mat = mats[p.material_index] if p.material_index < len(mats) else None
        tile = TILE.get(mat.name, 1.0) if mat else 1.0
        n = (nrm_m @ p.normal); ax = max(range(3), key=lambda k: abs(n[k]))
        for li in p.loop_indices:
            co = mw @ me.vertices[me.loops[li].vertex_index].co
            if tile == 'fit':
                uvl.data[li].uv = ((co.x - lo[0]) / max(hi[0] - lo[0], 1e-6), (co.y - lo[1]) / max(hi[1] - lo[1], 1e-6))
                continue
            u, v = ((co.y, co.z) if ax == 0 else (co.x, co.z) if ax == 1 else (co.x, co.y))
            uvl.data[li].uv = (u / tile, v / tile)
    # make UVMap the one the exporter uses
    while me.uv_layers[0] != uvl and len(me.uv_layers) > 1:
        me.uv_layers.remove(me.uv_layers[0])

uv_n = 0
bpy.context.view_layer.update()
for o in [x for x in sc.objects if x is not None]:
    if o.type != 'MESH': continue
    if any(s.material and s.material.name in TILE for s in o.material_slots):
        # keep authored UVs only on imported Poly Haven pieces (their mats are not in TILE)
        for md in o.modifiers:
            pass
        box_uv(o); uv_n += 1
print('UV', uv_n)

# ---------- 7. shrink remaining (imported asset) textures ----------
for im in list(bpy.data.images):
    if im.size[0] == 0: continue
    big = any(k in im.name for k in ('floor', 'veneer', 'deck', 'marble', 'slate', 'paving', '_pat'))
    lim = 2048 if 'herringbone_parquet_diff' in im.name else 1024 if big else 512
    if im.size[0] > lim:
        im.scale(lim, int(im.size[1] * lim / im.size[0]))
        if im.source == 'FILE': im.pack()

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_visible=True, export_apply=True,
    export_cameras=False, export_lights=False, export_yup=True, export_image_format='JPEG',
    export_jpeg_quality=74, export_texcoords=True, export_normals=True, export_materials='EXPORT')
print('DONE', OUT)
