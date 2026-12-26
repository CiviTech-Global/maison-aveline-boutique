"""The house: five letters as a building, and the walk through the O.

blender -b --factory-startup -P studio/house.py -- figures                     drape the veiled figure (cloth simulation), once
blender -b --factory-startup -P studio/house.py -- still <0..1> [name] [--tall] [--draft]
blender -b --factory-startup -P studio/house.py -- walk <from> <to> <count> [--tall]   frames from..to of a walk of <count>
"""
import bpy, json, math, os, sys, time
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K

OUT = os.path.join(K.HERE, "out"); FIG = os.path.join(OUT, "figures.blend")
args = sys.argv[sys.argv.index("--") + 1:]; mode = args[0]; TALL, DRAFT = "--tall" in args, "--draft" in args
W = json.load(open(os.path.join(K.HERE, "wordmark.json")))
DEEP = 3.4                       # how thick the letters are, in metres


def aim(o, look): o.rotation_euler = (Vector(look) - o.location).to_track_quat("-Z", "Y").to_euler()


def area(at, look, w, h, power, color="#ffffff"):
    d = bpy.data.lights.new("Area", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y = w, h; d.energy = power; d.color = K.lin(color)
    o = bpy.data.objects.new("Area", d); bpy.context.collection.objects.link(o); o.location = at; aim(o, look); return o


# ------------------------------------------------------------------ the figures
def body():
    rings = [(0, .34, .34), (.45, .29, .28), (.95, .235, .2), (1.12, .19, .16), (1.24, .15, .125), (1.42, .2, .15), (1.56, .255, .135), (1.63, .285, .105), (1.675, .2, .085), (1.7, .085, .07), (1.75, .068, .07), (1.8, .084, .094), (1.87, .1, .118), (1.95, .103, .124), (2.03, .08, .098), (2.07, .04, .05), (2.08, .008, .01)]
    n = 64; return K.loft("Body", [[Vector((rx * math.cos(a), ry * math.sin(a) - (.02 if z > 1.72 else 0), z)) for a in [2 * math.pi * k / n for k in range(n)]] for z, rx, ry in rings], K.mat("Body", "#101010"))


def drape(name, size, shift, seed, frames=80):
    """A sheet of heavy silk let fall over a standing form."""
    bpy.ops.wm.read_factory_settings(use_empty=True); b = body(); s = b.modifiers.new("Sub", "SUBSURF"); s.levels = 1
    c = b.modifiers.new("Hit", "COLLISION"); b.collision.thickness_outer = .028; b.collision.cloth_friction = 22
    f = K.obj("Floor", [Vector(p) for p in ((-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0))], [(0, 1, 2, 3)], None); f.modifiers.new("Hit", "COLLISION"); f.collision.thickness_outer = .012; f.collision.cloth_friction = 30
    n = 210; vs = []
    for j in range(n):
        for i in range(n):
            u, v = i / (n - 1) * 2 - 1, j / (n - 1) * 2 - 1; x, y = u * math.sqrt(1 - v * v / 2), v * math.sqrt(1 - u * u / 2)      # a round sheet
            vs.append(Vector((x * size + shift[0], y * size + shift[1], 2.16 + .015 * noise.noise(Vector((x * 3, y * 3, seed))))))
    cl = K.obj("Cloth", vs, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)], None)
    m = cl.modifiers.new("Cloth", "CLOTH"); q = m.settings; q.quality = 12; q.mass = .16; q.tension_stiffness = q.compression_stiffness = 22; q.shear_stiffness = 9; q.bending_stiffness = .2; q.air_damping = 1.4
    k = m.collision_settings; k.collision_quality = 6; k.distance_min = .016; k.use_self_collision = True; k.self_distance_min = .006
    sc = bpy.context.scene; sc.frame_end = frames; m.point_cache.frame_end = frames
    for fr in range(1, frames + 1): sc.frame_set(fr)
    me = bpy.data.meshes.new_from_object(cl.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.name = name
    for p in me.polygons: p.use_smooth = True
    return me


def figures():
    os.makedirs(OUT, exist_ok=True); kept = []
    for name, a in {"Inside": (3.1, (0, .75), 5)}.items():
        if len(args) > 1 and args[1] != name: continue
        t = time.time(); me = drape(name, *a); path = os.path.join(OUT, f"{name}.blend"); bpy.data.libraries.write(path, {me}); kept.append(path); print(f"NOIRE draped {name} in {time.time() - t:.0f}s, {len(me.vertices)} points, top at {max(v.co.z for v in me.vertices):.2f} m", flush=True)


def figure(name, at, turn, color, rough=.42, scale=1., tag=""):
    with bpy.data.libraries.load(os.path.join(OUT, f"{name}.blend")) as (src, dst): dst.meshes = [name]
    me = dst.meshes[0]; o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler.z = math.radians(turn); o.scale = (scale,) * 3
    m = K.mat("Silk" + name + tag, color, 0, rough, sheen=.35, spec=.5); n, l, b = K.nodes(m); b.inputs["Anisotropic"].default_value = .5; b.inputs["Sheen Roughness"].default_value = .4
    co = n.new("ShaderNodeTexCoord"); t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 160; t.inputs["Detail"].default_value = 2; bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .12; bp.inputs["Distance"].default_value = .002
    l.new(co.outputs["Object"], t.inputs["Vector"]); l.new(t.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"]); me.materials.clear(); me.materials.append(m)
    so = o.modifiers.new("T", "SOLIDIFY"); so.thickness = .004; su = o.modifiers.new("S", "SUBSURF"); su.levels = 0; su.render_levels = 1; return o


# ------------------------------------------------------------------ the building
def concrete(name, color, rough, wet=0., cloud=1.):
    """Cast in lifts: a line every 2.5 m, tie holes, clouding, and a polish that comes and goes."""
    m = K.mat(name, color, 0, rough, coat=wet, spec=.5)
    if m.get("done"): return m
    m["done"] = True; n, l, b = K.nodes(m); co = n.new("ShaderNodeTexCoord"); big = n.new("ShaderNodeTexNoise"); big.inputs["Scale"].default_value = .55; big.inputs["Detail"].default_value = 12; big.inputs["Roughness"].default_value = .66; l.new(co.outputs["Object"], big.inputs["Vector"])
    r = n.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .35; r.inputs["From Max"].default_value = .68; r.inputs["To Min"].default_value = max(.03, rough - .16); r.inputs["To Max"].default_value = rough + .2; l.new(big.outputs[0], r.inputs["Value"]); l.new(r.outputs[0], b.inputs["Roughness"])
    ramp = n.new("ShaderNodeValToRGB"); c = K.lin(color); ramp.color_ramp.elements[0].position = .3; ramp.color_ramp.elements[0].color = (*[x * (1 - .45 * cloud) for x in c], 1); ramp.color_ramp.elements[1].position = .72; ramp.color_ramp.elements[1].color = (*[min(1, x * (1 + .7 * cloud)) for x in c], 1); l.new(big.outputs[0], ramp.inputs[0]); l.new(ramp.outputs[0], b.inputs["Base Color"])
    fine = n.new("ShaderNodeTexNoise"); fine.inputs["Scale"].default_value = 14; fine.inputs["Detail"].default_value = 8; l.new(co.outputs["Object"], fine.inputs["Vector"])
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(co.outputs["Object"], sep.inputs[0]); saw = n.new("ShaderNodeMath"); saw.operation = "PINGPONG"; saw.inputs[1].default_value = 1.25; l.new(sep.outputs[2], saw.inputs[0])
    seam = n.new("ShaderNodeMapRange"); seam.inputs["From Max"].default_value = .018; l.new(saw.outputs[0], seam.inputs["Value"]); mix = n.new("ShaderNodeMath"); mix.operation = "MULTIPLY_ADD"; mix.inputs[1].default_value = .22; l.new(fine.outputs[0], mix.inputs[0]); l.new(seam.outputs[0], mix.inputs[2])
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .35; bp.inputs["Distance"].default_value = .012; l.new(mix.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"]); return m


def floor_mat():
    """Black stone with water standing on it."""
    m = K.mat("Floor", "#070708", 0, .2, spec=.6); n, l, b = K.nodes(m); co = n.new("ShaderNodeTexCoord"); t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = .28; t.inputs["Detail"].default_value = 7; t.inputs["Roughness"].default_value = .55; l.new(co.outputs["Object"], t.inputs["Vector"])
    r = n.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; r.inputs["From Min"].default_value = .43; r.inputs["From Max"].default_value = .6; r.inputs["To Min"].default_value = .025; r.inputs["To Max"].default_value = .3; l.new(t.outputs[0], r.inputs["Value"]); l.new(r.outputs[0], b.inputs["Roughness"])
    f = n.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = 26; f.inputs["Detail"].default_value = 6; l.new(co.outputs["Object"], f.inputs["Vector"]); s = n.new("ShaderNodeMapRange"); s.inputs["From Min"].default_value = .025; s.inputs["From Max"].default_value = .3; s.inputs["To Max"].default_value = .22; l.new(r.outputs[0], s.inputs["Value"])
    bp = n.new("ShaderNodeBump"); bp.inputs["Distance"].default_value = .012; l.new(s.outputs[0], bp.inputs["Strength"]); l.new(f.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"]); return m


def prism(name, out, holes, x, y0, y1, m, bevel=.035):
    """A letter cut from one block: the counters are true boolean cuts."""
    def block(ps, a, b):
        n = len(ps); return K.fix_normals(K.obj(name, [Vector((x + p[0], y, p[1])) for y in (a, b) for p in ps], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, None, False))
    o = block(out, y0, y1)
    for h in holes:
        c = block(h, y0 - 1, y1 + 1); mod = o.modifiers.new("Cut", "BOOLEAN"); mod.object = c; mod.solver = "EXACT"; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="Cut"); bpy.data.objects.remove(c)
    if bevel: v = o.modifiers.new("Edge", "BEVEL"); v.width = bevel; v.segments = 2; v.limit_method = "ANGLE"; v.angle_limit = math.radians(38); v.harden_normals = True
    return o


def glow(name, color, power):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (0, 0, 0, 1); b.inputs["Emission Color"].default_value = (*K.lin(color), 1); b.inputs["Emission Strength"].default_value = power; return m


def house():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    total = sum(l["w"] for l in W["letters"].values()) + W["gap"] * 4; x = -total / 2; at = {}
    black = concrete("Black", "#0c0c0e", .3, .25)
    for k, l in W["letters"].items():
        at[k] = x
        for o in l["out"]: prism(k, o, l["holes"], x, 0, DEEP, black)
        x += l["w"] + W["gap"]
    prism("Accent", W["slash"], [], at["E"], .5, DEEP - .5, glow("Accent", "#e00012", .95), 0)
    K.obj("Floor", [Vector(p) for p in ((-90, -70, 0), (90, -70, 0), (90, 60, 0), (-90, 60, 0))], [(0, 1, 2, 3)], floor_mat())
    # Behind the letters: a wall of pale haze that the name stands dark against.
    far = bpy.data.materials.new("Haze"); far.use_nodes = True; n, l = far.node_tree.nodes, far.node_tree.links; b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (0, 0, 0, 1); co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (0, 0, -.12); mp.inputs["Scale"].default_value = (.0165, 1, .038); g = n.new("ShaderNodeTexGradient"); g.gradient_type = "SPHERICAL"
    e = n.new("ShaderNodeMath"); e.operation = "POWER"; e.inputs[1].default_value = 2.1; k = n.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = .95; l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], g.inputs[0]); l.new(g.outputs[1], e.inputs[0]); l.new(e.outputs[0], k.inputs[0]); l.new(k.outputs[0], b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = (.62, .68, .74, 1)
    K.obj("Haze", [Vector(p) for p in ((-90, 0, -2), (90, 0, -2), (90, 0, 140), (-90, 0, 140))], [(0, 1, 2, 3)], far).location = (0, 34, 0)
    # Behind the O: a crimson room, open to the sky at the far end.
    ox = at["O"] + W["letters"]["O"]["w"] / 2; hw, hh, y0, y1 = 2.32, 9.6, DEEP + .02, DEEP + 21
    red = concrete("Crimson", "#a80012", .55, 0, .3)
    q = lambda ps, m: K.obj("Room", [Vector(p) for p in ps], [(0, 1, 2, 3)], m, None, False)
    for w in (ox - hw, ox + hw): q(((w, y0, 0), (w, y1, 0), (w, y1, hh), (w, y0, hh)), red); q(((w, y1 - 7.5, hh), (w, y1, hh), (w, y1, hh + 3.6), (w, y1 - 7.5, hh + 3.6)), red)
    q(((ox - hw, y1, 0), (ox + hw, y1, 0), (ox + hw, y1, hh + 3.6), (ox - hw, y1, hh + 3.6)), red)
    q(((ox - hw, y0, hh), (ox + hw, y0, hh), (ox + hw, y1 - 7.5, hh), (ox - hw, y1 - 7.5, hh)), red); rf = concrete("CrimsonFloor", "#8a000f", .2, .4, .4); q(((ox - hw, y0, .012), (ox + hw, y0, .012), (ox + hw, y1, .012), (ox - hw, y1, .012)), rf)
    area((ox, y1 - 3.6, hh + 5), (ox, y1 - 4.2, 0), 4, 6.5, 2300, "#fff1ec"); area((ox, y0 + 7, hh - .15), (ox, y0 + 7, 0), 2.6, 9, 230, "#ffd9d2")
    figure("Inside", (ox, y1 - 5.4, 0), 180, "#0b0a0b", .36, 1.18)
    # In front: one figure in red, one hard light from the side to find the edges of the blocks.
    figure("Inside", (at["R"] + 1.2, -5.6, 0), 32, "#c1001b", .4, .98, "Red")
    area((at["R"] - 5, -13, 11), (at["R"] + 1.2, -5.6, 1), 1.4, 1.4, 1500, "#fff3ea"); area((-24, -9, 13), (0, 0, 5), 3, 14, 5200, "#cfdcec"); area((27, -5, 8), (4, 0, 5), 2, 12, 2400, "#cfdcec")
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.012, .014, .017, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1
    return ox


def smooth(t): return t * t * (3 - 2 * t)


def path(ox, t):
    """Where the eye is at time t: far off, low and to the right, then straight through the O, then up to the figure in black."""
    end = DEEP + 21 - 5.4
    keys = [(0, (0, -28.5, 1.5), (0, 0, 5.5), 31), (.22, (ox * .35, -23, 1.6), (ox * .3, 0, 4.9), 31), (.45, (ox, -9.5, 2.3), (ox, 4, 4.1), 30), (.62, (ox, -.6, 2.75), (ox, 14, 3.2), 27), (.74, (ox, DEEP + 1.4, 2.5), (ox, end, 2.4), 25), (1, (ox, end - 4.9, 1.75), (ox, end, 1.62), 36)]
    if TALL: keys = [(0, (ox * .3, -37, 1.6), (ox * .06, 0, 6.2), 24), (.24, (ox * .8, -26, 1.6), (ox * .8, 0, 5.6), 24), (.45, (ox, -10.5, 2.2), (ox, 4, 4.4), 24), (.62, (ox, -.6, 2.7), (ox, 14, 3.4), 24), (.74, (ox, DEEP + 1.4, 2.5), (ox, end, 2.6), 24), (1, (ox, end - 6.4, 1.7), (ox, end, 1.75), 34)]
    i = max(j for j in range(len(keys)) if keys[j][0] <= t); i = min(i, len(keys) - 2)
    def cat(get):          # a smooth curve through every key
        P = [keys[min(max(j, 0), len(keys) - 1)] for j in (i - 1, i, i + 1, i + 2)]; a, b = P[1], P[2]; h = b[0] - a[0]; s = (t - a[0]) / h; va, vb = get(a), get(b)
        slope = lambda p, q, r: (get(r) - get(p)) / max(1e-6, r[0] - p[0]) if r[0] != p[0] else 0; ma, mb = slope(P[0], a, b), slope(a, b, P[3])
        if i == 0: ma = 0
        if i == len(keys) - 2: mb = 0
        return (2 * s ** 3 - 3 * s ** 2 + 1) * va + (s ** 3 - 2 * s ** 2 + s) * h * ma + (-2 * s ** 3 + 3 * s ** 2) * vb + (s ** 3 - s ** 2) * h * mb
    return Vector([cat(lambda k, c=c: k[1][c]) for c in range(3)]), Vector([cat(lambda k, c=c: k[2][c]) for c in range(3)]), cat(lambda k: k[3])


def camera(ox, frames):
    c = bpy.data.cameras.new("Eye"); o = bpy.data.objects.new("Eye", c); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; c.sensor_width = 36; c.sensor_fit = "VERTICAL" if TALL else "HORIZONTAL"; c.sensor_height = 36; c.dof.use_dof = True; c.dof.aperture_fstop = 1.4; c.dof.aperture_blades = 9; c.clip_end = 400
    end = DEEP + 21 - 5.4
    for f, t in frames:
        eye, look, lens = path(ox, t); o.location = eye; aim(o, look); c.lens = lens; near = -5.6 - eye.y if t < .28 else end - eye.y; k = smooth(min(1, max(0, (t - .3) / .3))); c.dof.focus_distance = max(1.5, (0 - eye.y) * (1 - k) + (end - eye.y) * k)
        for d, p in ((o, "location"), (o, "rotation_euler"), (c, "lens"), (c.dof, "focus_distance")): d.keyframe_insert(p, frame=f)


def renderer(w, h, samples, blur=False):
    s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; pref = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try: pref.compute_device_type = kind; pref.get_devices(); break
        except TypeError: pass
    for d in pref.devices: d.use = d.type != "CPU"
    c.device = "GPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = "OPTIX" if mode == "walk" or DRAFT else "OPENIMAGEDENOISE"
    c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 4; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; s.render.use_persistent_data = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - High Contrast"; s.view_settings.exposure = .15; s.render.image_settings.file_format = "PNG"; s.render.use_motion_blur = blur; s.render.motion_blur_shutter = .35


if mode == "figures": figures()
elif mode == "still":
    t = float(args[1]); name = args[2] if len(args) > 2 and not args[2].startswith("--") else "still"; a = time.time(); ox = house(); camera(ox, [(1, t)]); w, h = (1080, 1920) if TALL else (2400, 1350)
    if DRAFT: w, h = w // 3, h // 3
    renderer(w, h, 48 if DRAFT else 220); bpy.context.scene.render.filepath = os.path.join(OUT, f"house-{name}.png"); bpy.ops.render.render(write_still=True); print(f"NOIRE still {name} {time.time() - a:.0f}s", flush=True)
elif mode == "walk":
    a, b, n = map(int, args[1:4]); ox = house(); camera(ox, [(i, i / (n - 1)) for i in range(n)]); renderer(*((720, 1280) if TALL else (1600, 900)), 72, True); d = os.path.join(OUT, "walk-tall" if TALL else "walk"); os.makedirs(d, exist_ok=True)
    for i in range(a, b + 1):
        p = os.path.join(d, f"{i:03d}.png")
        if os.path.exists(p): continue
        t = time.time(); bpy.context.scene.frame_set(i); bpy.context.scene.render.filepath = p; bpy.ops.render.render(write_still=True); print(f"NOIRE walk {i} {time.time() - t:.0f}s", flush=True)
