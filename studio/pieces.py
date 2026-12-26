"""NOIRÉ studio: the five pieces the house drew itself. One Blender unit is one centimetre.

blender -b --factory-startup -P studio/pieces.py -- stills [piece[:finish[:shot]] ...] [--preview]
blender -b --factory-startup -P studio/pieces.py -- scenes [name ...] [--preview]
blender -b --factory-startup -P studio/pieces.py -- glb [piece ...]
"""
import bpy, math, os, sys, time
from mathutils import Vector, Matrix, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K
from kit import lin, mat, nodes, obj, fix_normals, tube, rounded, dense

OUT = os.path.join(K.HERE, "out"); V = Vector
args = sys.argv[sys.argv.index("--") + 1:]; mode = args[0]; PREVIEW = "--preview" in args; targets = [a for a in args[1:] if not a.startswith("--")]
CHROME, INK = "#cfd2d6", "#1b1b1f"


def metal(name, color, rough=.06): return K.polished(name, color, rough)


def brushed(name, color, axis=0, rough=.28):
    """Steel with fine lines along one axis."""
    m = mat(name, color, 1, rough)
    if K.WEB or m.get("done"): return m
    m["done"] = True; n, l, b = nodes(m); co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); s = [60, 60, 60]; s[axis] = .6; mp.inputs["Scale"].default_value = s; t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 3; t.inputs["Detail"].default_value = 4
    l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], t.inputs["Vector"]); r = n.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = rough - .1; r.inputs["To Max"].default_value = rough + .16; l.new(t.outputs[0], r.inputs["Value"]); l.new(r.outputs[0], b.inputs["Roughness"])
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .06; bp.inputs["Distance"].default_value = .01; l.new(t.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"]); return m


def bevel(o, w, seg=3, angle=30):
    v = o.modifiers.new("Edge", "BEVEL"); v.width = w; v.segments = seg; v.limit_method = "ANGLE"; v.angle_limit = math.radians(angle); v.harden_normals = True; return o


def cut(o, tool, how="DIFFERENCE"):
    m = o.modifiers.new("Cut", "BOOLEAN"); m.object = tool; m.operation = how; m.solver = "EXACT"; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="Cut"); bpy.data.objects.remove(tool); return o


def prism(name, face, y0, y1, m):
    n = len(face); return fix_normals(obj(name, [V((p[0], y, p[1])) for y in (y0, y1) for p in face], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, None, False))


# ------------------------------------------------------------------ the pieces
def monolith(finish):
    """A block cut like the letters of the house. The lid meets the body along the slant of the accent."""
    shell = {"obsidian": "#050506", "crimson": "#9a0014", "steel": "#a9acb1"}[finish]; sm = mat("Shell", shell, .0, .035, coat=1, spec=.7) if finish != "steel" else brushed("Shell", shell, 0, .3)
    steel = brushed("Steel", "#202124" if finish == "steel" else "#c9ccd1", 0, .22); red = mat("Slash", "#08080a" if finish == "crimson" else "#c8001e", 0, .12, coat=1)
    W, H, D = 11.5, 17, 4.1
    # Front outline: vertical at the left, leaning at the right, with a chamfered foot.
    out = [(-W, 1.2), (-W + 1.2, 0), (W - 1.0, 0), (W, 1.4), (W - 1.7, H), (-W + .6, H)]
    body = prism("Body", out, -D, D, sm)
    wedge = lambda s: [V((x, s * (D + .01), z)) for x, z in ((-W - 1, -1), (W + 1, -1), (W + 1, H + 1), (-W - 1, H + 1))]
    # Facets: the front and back lean in toward the top, and one corner is sliced off.
    for s in (-1, 1):
        a = [V((-14, s * (D - .1), 2)), V((14, s * (D - .1), 2)), V((14, s * (D - 1.5), 18)), V((-14, s * (D - 1.5), 18))]; b = [p + V((0, s * 4, 0)) for p in a]; vs = a + b
        cut(body, fix_normals(obj("T", vs, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], None, None, False)))
    c = [V((W - 6.5, -D - .3, -1)), V((W + 1.8, -D - .3, -1)), V((W + 1.8, -.4, -1))]; top = [V((W - 3.0, -D - .3, 18)), V((W + 1.8, -D - .3, 18)), V((W + 1.8, -1.9, 18))]; cut(body, fix_normals(obj("T", c + top, [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], None, None, False)))
    # The seam of the lid: a thin slanted groove all the way round, and a slash of colour inside it.
    x0, x1, z0, z1, g = -W - 1, W + 1, 8.6, 13.9, .2
    groove = prism("T", [(x0, z0 - g), (x1, z1 - g), (x1, z1 + g), (x0, z0 + g)], -D - 1, D + 1, None); core = body.copy(); core.data = body.data.copy(); bpy.context.collection.objects.link(core); core.name = "Core"; cut(body, groove)
    bevel(body, .07, 3); core.scale = (.988, .97, .992); core.location = (0, 0, .07); core.data.materials.clear(); core.data.materials.append(red)
    # Handle: one square bar, bent twice, let into the top.
    bar = lambda x, z: V((x, 0, z)); r = 1.15; pts = [bar(-7.0, H - 1.2), bar(-7.0, H + 5.6 - r)]; pts += [bar(-7.0 + r - r * math.cos(a), H + 5.6 - r + r * math.sin(a)) for a in [math.pi / 2 * k / 10 for k in range(1, 11)]]; pts += [bar(6.2 - r, H + 5.6)]; pts += [bar(6.2 - r + r * math.sin(a), H + 5.6 - r + r * math.cos(a)) for a in [math.pi / 2 * k / 10 for k in range(1, 11)]]; pts += [bar(6.2, H - 1.2)]
    rings = []; n = len(pts)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized(); u = V((0, 1, 0)); s = t.cross(u); q = rounded([(-.42, -.55), (.42, -.55), (.42, .55), (-.42, .55)], .1, 4); rings.append([p + s * a.x + u * a.y for a in q])
    K.loft("Handle", rings, steel); [o for o in bpy.data.objects if o.name == "Handle"][0].data.shade_smooth(); bevel(bpy.data.objects["Handle"], .01, 1, 50)
    # The accent: a small steel slash set into the lid.
    s = [(-8.7, 13.4), (-8.05, 14.55), (-7.25, 14.55), (-7.9, 13.4)]; k = (D - .1) - (14 - 2) / 16 * 1.4; e = prism("Accent", s, -k - .16, -k + .3, steel); bevel(e, .03, 2); e.rotation_euler.x = 0


def visor(finish):
    """One lens swept around the face, thicker at the brow, with steel arms that meet it at a slant."""
    lens = mat("Lens", "#c9ccd2" if finish == "chrome" else "#c40018", 1, .035, coat=1); arm = brushed("Arm", "#b9bcc2" if finish == "chrome" else "#111114", 1, .2)
    n, m_ = 120, 26; R = 8.6; span = math.radians(66); vs = []
    def edge(t):       # half-heights above and below the centre line at t in -1..1
        a = abs(t); return 2.15 - .75 * a ** 3 - .18 * math.cos(a * 6) * (a < .5), 2.35 - 1.5 * a ** 2.2 - 1.25 * math.exp(-(t / .13) ** 2)
    def at(t, v, off):
        th = t * span; up, dn = edge(t); z = v * up if v > 0 else v * dn; rr = R + off - .05 * z * z; return V((rr * math.sin(th) * .93, -rr * math.cos(th) * (1.0) + .07 * z, z + .35 * (abs(t) ** 2)))
    for off in (0, .22):
        for j in range(m_ + 1):
            for i in range(n + 1): vs.append(at(i / n * 2 - 1, j / m_ * 2 - 1, off))
    w = n + 1; q = lambda k, j, i: k * w * (m_ + 1) + j * w + i; fs = [(q(k, j, i), q(k, j, i + 1), q(k, j + 1, i + 1), q(k, j + 1, i)) for k in (0, 1) for j in range(m_) for i in range(n)]
    fs += [(q(0, j, i), q(0, j, i + 1), q(1, j, i + 1), q(1, j, i)) for j in (0, m_) for i in range(n)] + [(q(0, j, i), q(0, j + 1, i), q(1, j + 1, i), q(1, j, i)) for i in (0, n) for j in range(m_)]
    bevel(fix_normals(obj("Lens", vs, fs, lens)), .05, 3, 50)
    for s in (-1, 1):
        a = at(s * .985, .1, .1); path = [a + V((s * .02, .1, 0)), a + V((s * .32, 1.0, .02)), a + V((s * .38, 3.5, .05)), a + V((s * .3, 8.0, .02)), a + V((s * .05, 10.6, -.35)), a + V((-s * .3, 12.6, -1.6)), a + V((-s * .5, 13.6, -2.7))]
        pts = bez(path, 60); rings = []
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, 59)] - pts[max(i - 1, 0)]).normalized(); x = V((1, 0, 0)); u = t.cross(x).normalized(); x = u.cross(t); k = i / 59; h = (.75 - .45 * min(1, k * 1.6)) if k < .62 else .3 + .12 * (k - .62) / .38; q2 = rounded([(-.09, -h), (.09, -h), (.09, h), (-.09, h)], .05, 3); rings.append([p + x * b.x + u * b.y for b in q2])
        K.loft("Arm", rings, arm)


def bez(pts, n):
    """A smooth curve through points."""
    out = []; k = len(pts) - 1
    for a in range(n):
        t = a / (n - 1) * k; i = min(int(t), k - 1); s = t - i; p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, k)]
        out.append(.5 * ((2 * p1) + (p2 - p0) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (3 * p1 - p0 - 3 * p2 + p3) * s ** 3))
    return out


def ripple(finish):
    """An open cuff whose surface moves like water: two displaced skins, joined by a soft rolled edge."""
    m = metal("Metal", CHROME if finish == "chrome" else INK, .05); n, j_ = 420, 90; vs = []; gap = math.radians(26); half = 1.9
    wave = lambda th, z: .2 * math.sin(z * 2.6 + 2.2 * noise.noise(V((math.cos(th) * 1.3, math.sin(th) * 1.3, z * .22))) + th * 1.5) + .34 * noise.noise(V((math.cos(th) * 1.7, math.sin(th) * 1.7, z * .5 + 4)))
    for i in range(n + 1):
        t = i / n; th = gap + (2 * math.pi - 2 * gap) * t; end = min(t, 1 - t) * (2 * math.pi - 2 * gap) * 3; k = math.sqrt(max(0., 1 - max(0., 1 - end / .7) ** 2)); h = half * (.35 + .65 * k) * (1 + .1 * noise.noise(V((th * 1.4, 0, 9))))
        for j in range(j_):
            a = 2 * math.pi * j / j_; ca, sa = math.cos(a), math.sin(a); z = h * math.copysign(abs(sa) ** .75, sa); out = ca > 0; e = .19 * math.copysign(abs(ca) ** .5, ca) * (.25 + .75 * k); r = 1 + (.0 if not out else 0); rx, ry = 3.15, 2.62; d = e + (wave(th, z) if out else .3 * wave(th, z)) * k * (1 - (abs(z) / half) ** 6)
            vs.append(V(((rx + d) * math.sin(th), -(ry + d) * -math.cos(th), z)))
    fs = [(i * j_ + j, i * j_ + (j + 1) % j_, (i + 1) * j_ + (j + 1) % j_, (i + 1) * j_ + j) for i in range(n) for j in range(j_)] + [tuple(range(j_)), tuple(n * j_ + j for j in range(j_))]
    fix_normals(obj("Cuff", vs, fs, m))


def shard(finish):
    """A smooth band that breaks into cut facets on top."""
    m = metal("Metal", CHROME if finish == "chrome" else INK, .04); n = 96; prof = rounded([(-.11, -.3), (.09, -.3), (.09, .3), (-.11, .3)], .08, 5); R = .94
    rings = [[V(((R + p.x) * math.sin(a), p.y, (R + p.x) * math.cos(a))) for p in prof] for a in [2 * math.pi * k / n for k in range(n)]]; k = len(prof); vs = [v for r in rings for v in r]
    fix_normals(obj("Band", vs, [(i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j) for i in range(n) for j in range(k)], m))
    # Seven crystals, each a six-sided spike with its point off centre.
    for ang, lean, r, h, tw in ((-2, .02, .36, 1.12, 8), (24, .2, .27, .8, 40), (-27, -.16, .29, .9, 70), (47, .1, .2, .5, 15), (-50, .06, .21, .52, 33), (9, -.28, .22, .72, 55), (-12, .3, .2, .62, 5)):
        a = math.radians(ang); up = V((math.sin(a), 0, math.cos(a))); base = up * (R - .1) + V((0, lean, 0)); x = V((0, 1, 0)); y = up.cross(x); six = [math.radians(tw + 60 * q) for q in range(6)]; tip = base + (up + V((0, lean * .6, 0))).normalized() * h + (x * math.cos(tw) + y * math.sin(tw)) * r * .35
        vs = [base + (x * math.cos(q) * .82 + y * math.sin(q)) * r * .8 for q in six] + [base + up * h * .52 + (x * math.cos(q) * .82 + y * math.sin(q)) * r for q in six] + [tip]
        bevel(fix_normals(obj("Shard", vs, [tuple(range(6))] + [(q, (q + 1) % 6, 6 + (q + 1) % 6, 6 + q) for q in range(6)] + [(6 + q, 6 + (q + 1) % 6, 12) for q in range(6)], m, None, False)), .012, 2, 15)


def spine(_):
    """Thirty-one links, copied from a backbone: a body, two wings and a rising spur, each a little smaller toward the clasp."""
    m = metal("Metal", CHROME, .07); links = 36; rx, ry = 6.7, 5.9; made = None
    def link():
        rings = []
        for t in [k / 26 for k in range(27)]:      # wing to wing
            x = (t * 2 - 1); ax = abs(x); w = .40 + .17 * math.exp(-(x / .3) ** 2) - .27 * ax ** 2.2; h = .36 + .26 * math.exp(-(x / .24) ** 2) - .26 * ax ** 1.6; c = V((0, 0, 0)) + V((-.42 * ax ** 1.7, 0, x * 1.05)); s = 20
            rings.append([c + V((h * math.cos(2 * math.pi * q / s), w * math.sin(2 * math.pi * q / s), 0)) for q in range(s)])
        o = K.loft("Link", rings, m); spur = []
        for t in [k / 16 for k in range(17)]: r = .3 * (1 - t) ** .75 + .04; spur.append([V((.18 + .8 * t, 0, .5 * t * t)) + V((-.25 * math.cos(a), math.sin(a), math.cos(a))) * r for a in [2 * math.pi * q / 16 for q in range(16)]])
        s = K.loft("Spur", spur, m); bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); s.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); return o
    base = link()
    for i in range(links):
        a = 2 * math.pi * (i + .5) / links; o = base if i == 0 else base.copy()
        if i: bpy.context.collection.objects.link(o)
        size = .74 + .36 * (1 - abs(1 - a / math.pi)) ** .7; o.location = (rx * math.sin(a), ry * math.cos(a), .25 * math.cos(a)); o.rotation_euler = (0, 0, math.atan2(ry * math.cos(a), rx * math.sin(a))); o.scale = (size,) * 3
    tube("Cord", [V((rx * math.sin(a) * .985, ry * math.cos(a) * .985, .25 * math.cos(a))) for a in [2 * math.pi * k / 160 for k in range(160)]], .16, m, 12, True)


PIECES = {"monolith": (monolith, ["obsidian", "crimson", "steel"], "monolith-bag"), "visor": (visor, ["chrome", "crimson"], "visor"), "ripple": (ripple, ["chrome", "black"], "ripple-cuff"), "shard": (shard, ["chrome", "black"], "shard-ring"), "spine": (spine, ["chrome"], "spine-collar")}


# ------------------------------------------------------------------ sets, light, camera
def aim(o, look): o.rotation_euler = (V(look) - o.location).to_track_quat("-Z", "Y").to_euler()


def box(at, look, w, h, power, color="#ffffff", seen=True):
    """`power` is brightness, independent of size and distance."""
    d = bpy.data.lights.new("Box", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y = w, h; d.energy = power * w * h * 3.1; d.color = lin(color); o = bpy.data.objects.new("Box", d); bpy.context.collection.objects.link(o); o.location = at; aim(o, look); o.visible_camera = False; return o


def world(low=.02, high=1., split=.5):
    """What polished things reflect: a pale ceiling, a hard dark horizon and a softly lit floor. The camera itself sees black."""
    w = bpy.data.worlds.new("W"); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; b = n["Background"]
    co = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(co.outputs["Generated"], sp.inputs[0]); mr = n.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1; l.new(sp.outputs[2], mr.inputs[0]); r = n.new("ShaderNodeValToRGB"); l.new(mr.outputs[0], r.inputs[0]); e = r.color_ramp.elements
    e[0].position, e[0].color = .3, (.28 * high, .28 * high, .29 * high, 1); e[1].position, e[1].color = 1, (.25 * high,) * 3 + (1,)
    for at, v in ((split - .03, .3 * high), (split, low), (split + .09, low), (split + .16, .95 * high), (split + .3, .55 * high)): q = r.color_ramp.elements.new(at); q.color = (v, v, v * 1.01, 1)
    lp = n.new("ShaderNodeLightPath"); m = n.new("ShaderNodeMix"); m.data_type = "RGBA"; m.inputs[7].default_value = (0, 0, 0, 1); l.new(lp.outputs["Is Camera Ray"], m.inputs[0]); l.new(r.outputs[0], m.inputs[6]); l.new(m.outputs[2], b.inputs[0])


def slab(s, kind="black"):
    """Wet black stone, or a crimson or silver floor that curves up into its wall."""
    name, color, rough = {"black": ("Stone", "#08080a", .16), "red": ("Red", "#b30015", .5), "silver": ("Silver", "#a4a7ac", .38)}[kind]; m = mat(name, color, 0, rough, spec=.5, coat=.3 if kind == "black" else 0)
    if kind == "black" and not m.get("done"):
        m["done"] = True; n, l, b = nodes(m); co = n.new("ShaderNodeTexCoord"); t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 1.1 / s; t.inputs["Detail"].default_value = 9; l.new(co.outputs["Object"], t.inputs["Vector"]); r = n.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; r.inputs["From Min"].default_value = .42; r.inputs["From Max"].default_value = .62; r.inputs["To Min"].default_value = .05; r.inputs["To Max"].default_value = .34; l.new(t.outputs[0], r.inputs["Value"]); l.new(r.outputs[0], b.inputs["Roughness"])
    if kind == "black": obj("Floor", [V((x, y, 0)) for y in (-14 * s, 40 * s) for x in (-40 * s, 40 * s)], [(0, 1, 3, 2)], m); return
    k = 24; back, rad = 5 * s, 2.6 * s; pts = [(-14 * s, 0)] + [(back - rad + rad * math.sin(math.pi / 2 * i / k), rad - rad * math.cos(math.pi / 2 * i / k)) for i in range(k + 1)] + [(back, 16 * s)]
    obj("Sweep", [V((x, y, z)) for y, z in pts for x in (-20 * s, 20 * s)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)], m)


def camera(at, look, lens, focus=None, stop=8):
    c = bpy.data.cameras.new("Eye"); o = bpy.data.objects.new("Eye", c); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; o.location = at; aim(o, look); c.lens = lens; c.sensor_width = 36; c.clip_end = 3000; c.dof.use_dof = True; c.dof.focus_distance = (V(focus or look) - V(at)).length; c.dof.aperture_fstop = stop


def rig(s, power=1.):
    """Long strips of light, because what you see in polished things is the room."""
    box((-4.2 * s, -2.6 * s, 3.4 * s), (0, 0, .6 * s), .7 * s, 6 * s, 5.5 * power); box((4.4 * s, 1.0 * s, 2.6 * s), (0, 0, .7 * s), .5 * s, 6 * s, 7 * power); box((0, .6 * s, 5.4 * s), (0, 0, 0), 4.5 * s, 1.1 * s, 3.4 * power); box((1.8 * s, -6 * s, 1.2 * s), (0, 0, .6 * s), .35 * s, 3 * s, 1.6 * power)
    box((0, 1.6 * s, 6 * s), (0, 4.4 * s, 2.4 * s), 6 * s, 1.5 * s, 2.2 * power)


def stage(pid, finish, shot):
    """Pale metal stands on silver, black things on crimson, crimson things and details on wet black stone."""
    PIECES[pid][0](finish); kind = "black" if shot == "detail" or finish == "crimson" or finish == "steel" else "red" if finish in ("obsidian", "black") else "silver"
    parts = [o for o in bpy.data.objects if o.type == "MESH"]; root = bpy.data.objects.new("Root", None); bpy.context.collection.objects.link(root); power = {"black": 1., "red": 1.25, "silver": .62}[kind]
    for o in parts: o.parent = root
    size = {"monolith": 9, "visor": 5.6, "ripple": 2.6, "shard": 1.05, "spine": 5}[pid]; slab(size, kind); rig(size, power); world(.02, .55 if kind == "black" else .8)
    if finish in ("crimson", "steel"): box((-1.5 * size, -9 * size, 3 * size), (0, 0, .8 * size), 3 * size, 3 * size, .5)
    turn, lift, tilt = {("monolith", "angle"): (-28, 0, 0), ("monolith", "front"): (0, 0, 0), ("monolith", "detail"): (-34, 0, 0), ("visor", "angle"): (-32, 2.75, 4), ("visor", "front"): (0, 2.75, 4), ("ripple", "angle"): (30, 2.0, 0), ("ripple", "front"): (180, 2.0, 0), ("shard", "angle"): (36, 1.02, -12), ("shard", "front"): (4, 1.02, -8), ("spine", "angle"): (8, 1.25, 4), ("spine", "front"): (0, 1.25, 4), ("spine", "detail"): (8, 1.25, 4)}[pid, shot]
    root.rotation_euler = (math.radians(tilt), 0, math.radians(turn)); root.location.z = lift
    at, look, lens, focus, stop = {("monolith", "angle"): ((0, -96, 17), (0, 0, 10.4), 74, None, 11), ("monolith", "front"): ((0, -100, 12), (0, 0, 10.6), 78, None, 11), ("monolith", "detail"): ((6, -60, 26), (-1.0, 0, 13.6), 84, (0, -4, 13), 11),
        ("visor", "angle"): ((0, -58, 13), (-.6, 0, 3.0), 76, (0, -8, 3), 16), ("visor", "front"): ((0, -60, 7), (0, -4, 3.1), 88, (0, -8, 3), 16), ("ripple", "angle"): ((0, -30, 11), (0, 0, 1.75), 98, (0, -2.4, 2), 18), ("ripple", "front"): ((0, -32, 4.5), (0, 0, 1.9), 104, (0, -2.4, 2), 18),
        ("shard", "angle"): ((0, -13, 3.6), (0, 0, 1.2), 100, (0, -.3, 1.6), 20), ("shard", "front"): ((0, -13, 2.4), (0, 0, 1.3), 104, (0, -.3, 1.6), 20), ("spine", "angle"): ((0, -46, 22), (0, -.4, .9), 82, (0, -3, 1), 20), ("spine", "front"): ((0, -14, 50), (0, 0, .5), 84, (0, -3, 1), 20), ("spine", "detail"): ((7, -24, 8), (1.2, -5.0, 1.3), 100, (1, -5.6, 1.4), 11)}[pid, shot]
    camera(at, look, lens, focus, stop)


def shots_of(pid, finish): return ["angle", "front"] + (["detail"] if (pid, finish) in {("monolith", "obsidian"), ("spine", "chrome")} else [])


def renderer(w, h, samples, thr):
    s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; pref = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try: pref.compute_device_type = kind; pref.get_devices(); break
        except TypeError: pass
    for d in pref.devices: d.use = d.type != "CPU"
    c.device = "GPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = thr; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 10; c.glossy_bounces = 8; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - High Contrast"; s.render.image_settings.file_format = "PNG"


def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)


def stills():
    os.makedirs(OUT, exist_ok=True); jobs = []
    for tg in targets or PIECES:
        pid, f, sh = (tg.split(":") + ["", ""])[:3]; jobs += [(pid, c, s) for c in ([f] if f else PIECES[pid][1]) for s in ([sh] if sh else shots_of(pid, c))]
    for pid, c, s in jobs:
        t = time.time(); reset(); stage(pid, c, s); renderer(*((450, 600, 48, .06) if PREVIEW else (1350, 1800, 180, .015))); bpy.context.scene.render.filepath = os.path.join(OUT, ("preview-" if PREVIEW else "") + f"{pid}-{c}-{s}.png"); bpy.ops.render.render(write_still=True); print(f"NOIRE {pid} {c} {s} {time.time() - t:.0f}s", flush=True)


def group(build, *a):
    """Builds a piece and returns one handle for it, with materials of its own."""
    before, ms = set(bpy.data.objects), set(bpy.data.materials); build(*a); e = bpy.data.objects.new("Group", None); bpy.context.collection.objects.link(e)
    for o in set(bpy.data.objects) - before - {e}: o.parent = e
    for m in set(bpy.data.materials) - ms: m.name = f"{build.__name__}{len(bpy.data.materials)}{m.name}"
    return e


def scene_alloy():
    a, b, c = group(spine, None), group(ripple, "chrome"), group(shard, "chrome"); a.location = (-4.6, 3.0, 1.25); a.rotation_euler = (math.radians(4), 0, math.radians(18)); b.location = (6.4, -2.6, 2.0); b.rotation_euler.z = math.radians(24); c.location = (1.4, -13.2, 1.02); c.rotation_euler = (math.radians(-12), 0, math.radians(30))
    slab(8); rig(8); world(.02, .5); camera((4, -58, 19), (.6, -2.5, 1.5), 92, (4, -8, 1.8), 16)


def scene_spine(): e = group(spine, None); e.location.z = 1.25; e.rotation_euler = (math.radians(4), 0, math.radians(-12)); slab(5); rig(5); world(.02, .5); camera((-9, -30, 9), (-.6, -3.6, 1.0), 84, (-1.4, -5.6, 1.4), 5.6)


def scene_object(): e = group(monolith, "obsidian"); e.rotation_euler.z = math.radians(-30); slab(10); rig(9); world(.02, .5); camera((-26, -92, 13), (3.5, 0, 9.6), 62, (0, -4, 10), 6)


SCENES = {"alloy": scene_alloy, "spine": scene_spine, "object": scene_object}


def scenes():
    for k in targets or SCENES: t = time.time(); reset(); SCENES[k](); renderer(*((720, 450, 48, .06) if PREVIEW else (2400, 1500, 180, .015))); bpy.context.scene.render.filepath = os.path.join(OUT, ("preview-" if PREVIEW else "") + f"scene-{k}.png"); bpy.ops.render.render(write_still=True); print(f"NOIRE scene {k} {time.time() - t:.0f}s", flush=True)


def glb():
    K.WEB = True; out = os.path.join(OUT, "glb"); os.makedirs(out, exist_ok=True)
    for k in targets or PIECES:
        reset(); f, fin, pid = PIECES[k]; f(fin[0])
        if k == "shard": [setattr(o, "rotation_euler", (math.radians(-14), 0, 0)) for o in bpy.data.objects]
        bpy.ops.export_scene.gltf(filepath=os.path.join(out, pid + ".glb"), export_format="GLB", export_apply=True, export_yup=True, export_animations=False, export_lights=False, export_cameras=False, export_texcoords=False); print("NOIRE glb", pid, flush=True)


{"stills": stills, "scenes": scenes, "glb": glb}[mode]()
