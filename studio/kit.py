"""NOIRÉ studio: shared materials and mesh helpers for Blender.

One Blender unit is one centimetre for the pieces, and one metre for the house.
"""
import bpy, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = False            # True while exporting models for the site: procedural detail is left out there


# ------------------------------------------------------------------ materials
def lin(h):
    v = [int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)


def mat(name, color, metal=0., rough=.4, coat=0., glass=0., ior=1.5, sheen=0., spec=.5, sss=0.):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    for k, v in {"Base Color": (*lin(color), 1), "Metallic": metal, "Roughness": rough, "Coat Weight": coat, "Coat Roughness": .08, "Transmission Weight": glass, "IOR": ior, "Sheen Weight": sheen, "Specular IOR Level": spec, "Subsurface Weight": sss}.items():
        b.inputs[k].default_value = v
    if sss: b.inputs["Subsurface Radius"].default_value = (1, .8, .6); b.inputs["Subsurface Scale"].default_value = .15
    return m


def nodes(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]


def leather(name, color, rough=.4):
    """Pebbled calf: two sizes of cell for the grain, a slow drift in polish, and pores."""
    m = mat(name, color, 0, rough, coat=.12, spec=.45)
    if WEB or m.get("done"): return m
    m["done"] = True; n, l, b = nodes(m)
    co = n.new("ShaderNodeTexCoord")
    wob = n.new("ShaderNodeTexNoise"); wob.inputs["Scale"].default_value = 3; l.new(co.outputs["Object"], wob.inputs["Vector"])
    add = n.new("ShaderNodeVectorMath"); add.operation = "MULTIPLY_ADD"; add.inputs[1].default_value = (.12,) * 3
    l.new(wob.outputs["Color"], add.inputs[0]); l.new(co.outputs["Object"], add.inputs[2])
    v = n.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = 7.5; l.new(add.outputs[0], v.inputs["Vector"])
    r = n.new("ShaderNodeMapRange"); r.inputs["From Max"].default_value = .16; r.interpolation_type = "SMOOTHSTEP"; l.new(v.outputs[0], r.inputs["Value"])
    f = n.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = 42; f.inputs["Detail"].default_value = 4; l.new(co.outputs["Object"], f.inputs["Vector"])
    mx = n.new("ShaderNodeMath"); mx.operation = "MULTIPLY_ADD"; mx.inputs[1].default_value = .25; l.new(f.outputs[0], mx.inputs[0]); l.new(r.outputs[0], mx.inputs[2])
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .32; bp.inputs["Distance"].default_value = .018; l.new(mx.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    s = n.new("ShaderNodeTexNoise"); s.inputs["Scale"].default_value = .35; s.inputs["Detail"].default_value = 5; l.new(co.outputs["Object"], s.inputs["Vector"])
    q = n.new("ShaderNodeMapRange"); q.inputs["To Min"].default_value = rough - .1; q.inputs["To Max"].default_value = rough + .14; l.new(s.outputs[0], q.inputs["Value"]); l.new(q.outputs[0], b.inputs["Roughness"])
    # The dye sits a little deeper in the creases.
    c = n.new("ShaderNodeMix"); c.data_type = "RGBA"; dark = tuple(x * .55 for x in lin(color)); c.inputs[6].default_value = (*dark, 1); c.inputs[7].default_value = (*lin(color), 1); l.new(r.outputs[0], c.inputs[0]); l.new(c.outputs[2], b.inputs["Base Color"])
    return m


def polished(name, color, rough=.13):
    m = mat(name, color, 1, rough)
    if WEB or m.get("done"): return m
    m["done"] = True; n, l, b = nodes(m); co = n.new("ShaderNodeTexCoord")
    s = n.new("ShaderNodeTexNoise"); s.inputs["Scale"].default_value = 1.4; s.inputs["Detail"].default_value = 8; l.new(co.outputs["Object"], s.inputs["Vector"])
    q = n.new("ShaderNodeMapRange"); q.inputs["To Min"].default_value = max(.03, rough - .07); q.inputs["To Max"].default_value = rough + .09; l.new(s.outputs[0], q.inputs["Value"]); l.new(q.outputs[0], b.inputs["Roughness"])
    return m


def clear(m, dye=None):
    """Glass that lets light through to what stands behind it (caustics are off)."""
    if WEB: return m
    n, l, b = nodes(m); out = n["Material Output"]
    lp = n.new("ShaderNodeLightPath"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader")
    tr.inputs[0].default_value = b.inputs["Base Color"].default_value
    if dye:      # colour comes from depth of liquid, not from its surface, so long light paths stay red instead of going black
        b.inputs["Base Color"].default_value = (1, 1, 1, 1); a = n.new("ShaderNodeVolumeAbsorption"); a.inputs[0].default_value = (*lin(dye), 1); a.inputs[1].default_value = .95; l.new(a.outputs[0], out.inputs[1])
    l.new(lp.outputs["Is Shadow Ray"], mx.inputs[0]); l.new(b.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
    return m


# ------------------------------------------------------------------ mesh helpers
def obj(name, vs, fs, m, uv=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.validate(); me.update()
    for p in me.polygons: p.use_smooth = smooth
    if uv:
        lay = me.uv_layers.new(name="UV")
        for lp in me.loops: lay.data[lp.index].uv = uv[lp.vertex_index]
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    return o


def fix_normals(o):
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o


def rounded(pts, r, n=8):
    """A closed outline with its corners rounded. `r` may be one radius or one per corner."""
    out = []; k = len(pts); rs = r if isinstance(r, (list, tuple)) else [r] * k
    for i, p in enumerate(pts):
        p = Vector(p); a = (Vector(pts[i - 1]) - p).normalized(); b = (Vector(pts[(i + 1) % k]) - p).normalized()
        half = a.angle(b) / 2; d = rs[i] / math.tan(half); c = p + (a + b).normalized() * (rs[i] / math.sin(half))
        s, e = p + a * d - c, p + b * d - c; sweep = s.angle(e)
        sign = 1 if s.x * e.y - s.y * e.x > 0 else -1
        for j in range(n + 1):
            t = sign * sweep * j / n; out.append(c + Vector((s.x * math.cos(t) - s.y * math.sin(t), s.x * math.sin(t) + s.y * math.cos(t))))
    return out


def dense(loop, step=.45):
    out = []
    for i, p in enumerate(loop):
        q = loop[(i + 1) % len(loop)]; k = max(1, int((q - p).length / step)); out += [p.lerp(q, j / k) for j in range(k)]
    return out


def sheet(name, outline, surf, t, m, roll=.12, off=0.):
    """A piece of leather: a flat outline laid on a surface, given thickness and a turned edge.
    `surf(u, v)` returns a point and the outward normal there."""
    ol = dense(outline); n = len(ol); c = sum(ol, Vector((0, 0))) / n
    nor = []
    for i in range(n):
        d = (ol[(i + 1) % n] - ol[i - 1]).normalized(); v = Vector((d.y, -d.x)); nor.append(v if v.dot(ol[i] - c) > 0 else -v)
    rows = [([ol[i] - nor[i] * (roll * (1 - math.sin(a))) for i in range(n)], t - roll * (1 - math.cos(a))) for a in [math.pi / 2 * k / 5 for k in range(6)]] + [(ol, 0.)]
    inner = rows[0][0]; vs, fs, uv = [], [], []
    def put(q, h):
        p, nn = surf(q.x, q.y); vs.append(p + nn * (h + off)); uv.append((q.x / 6, q.y / 6))
    ks = [k / 44 for k in range(44)] + [.99]        # close rings, so a sheet can follow a tight fold
    put(c, t)
    for k in ks[1:]:
        for q in inner: put(c.lerp(q, k), t)
    for ring, h in rows:
        for q in ring: put(q, h)
    for i in range(n): fs.append((0, 1 + i, 1 + (i + 1) % n))
    for r in range(len(ks) - 1 + len(rows) - 1):
        a, b = 1 + r * n, 1 + (r + 1) * n
        for i in range(n): j = (i + 1) % n; fs.append((a + i, b + i, b + j, a + j))
    return fix_normals(obj(name, vs, fs, m, uv))


def loft(name, rings, m, cap=True):
    n = len(rings[0]); vs = [v for r in rings for v in r]; fs = []
    for r in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; fs.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
    if cap: fs += [tuple(range(n)), tuple((len(rings) - 1) * n + i for i in range(n))]
    return fix_normals(obj(name, vs, fs, m, [(v[0] / 6 + v[1] / 6, v[2] / 6) for v in vs]))


def tube(name, path, radius, m, sides=20, closed=False):
    """A round bar along a path. `radius` is a number or a function of 0..1."""
    n = len(path); f = radius if callable(radius) else (lambda t: radius); rings = []
    tan = [((path[(i + 1) % n] if closed or i < n - 1 else path[i]) - (path[i - 1] if closed or i else path[i])).normalized() for i in range(n)]
    up = tan[0].orthogonal().normalized()
    for i in range(n):
        up = (up - tan[i] * up.dot(tan[i])).normalized(); side = tan[i].cross(up); r = f(i / (n - 1))
        rings.append([path[i] + (up * math.cos(a) + side * math.sin(a)) * r for a in [2 * math.pi * k / sides for k in range(sides)]])
    if closed: rings.append(rings[0]) if False else None
    vs = [v for r in rings for v in r]; fs = []; rows = n if closed else n - 1
    for r in range(rows):
        a, b = r * sides, ((r + 1) % n) * sides
        for i in range(sides): j = (i + 1) % sides; fs.append((a + i, a + j, b + j, b + i))
    if not closed: fs += [tuple(range(sides)), tuple((n - 1) * sides + i for i in range(sides))]
    return fix_normals(obj(name, vs, fs, m, [(k % sides / sides, k // sides * .08) for k in range(len(vs))]))


def turned(name, profile, m, seg=96, cap=True):
    """Turned on a lathe: (radius, z) pairs around the Z axis."""
    return fix_normals(loft(name, [[Vector((r * math.cos(a), r * math.sin(a), z)) for a in [2 * math.pi * k / seg for k in range(seg)]] for r, z in profile], m, cap))


def bevel_profile(r, z0, z1, e, n=6):
    q = [math.pi / 2 * k / n for k in range(n + 1)]
    return [(r - e + e * math.sin(a), z0 + e - e * math.cos(a)) for a in q] + [(r - e + e * math.cos(a), z1 - e + e * math.sin(a)) for a in q]


def ball(name, r, at, m, squash=1.):
    n = 14; return_ = turned(name, [(max(1e-4, r * math.sin(math.pi * k / n)), -r * squash * math.cos(math.pi * k / n)) for k in range(n + 1)], m, 32); return_.location = at; return return_


def stitches(name, pts, nors, m, special=None, length=.34, gap=.14, r=.042):
    """Saddle stitches along a line of points. `special` = (index, material) marks the red one."""
    d = [0.]
    for a, b in zip(pts, pts[1:]): d.append(d[-1] + (b - a).length)
    count = int(d[-1] / (length + gap)); pitch = d[-1] / count; made = []; i = 0
    def at(s):
        nonlocal i
        while i < len(d) - 2 and d[i + 1] < s: i += 1
        while i > 0 and d[i] > s: i -= 1
        t = (s - d[i]) / max(1e-6, d[i + 1] - d[i]); return pts[i].lerp(pts[i + 1], t), nors[i].lerp(nors[i + 1], t).normalized()
    groups = {}
    for k in range(count):
        a, na = at(k * pitch + gap / 2); b, _ = at((k + 1) * pitch - gap / 2); mid = (a + b) / 2 + na * .02
        path = [a.lerp(b, t) + na * (.05 * math.sin(math.pi * t) - .02) for t in [j / 6 for j in range(7)]]
        groups.setdefault("red" if special and k == special[0] else "main", []).append(path)
    for g, paths in groups.items():
        vs, fs = [], []; sides = 8
        for path in paths:
            base = len(vs); ax = (path[-1] - path[0]).normalized(); up = ax.orthogonal().normalized(); sd = ax.cross(up)
            for j, p in enumerate(path):
                rr = r * (1.35 if g == "red" else 1) * (.35 + .65 * math.sin(math.pi * (j + .6) / 7.2)); vs += [p + (up * math.cos(a) + sd * math.sin(a)) * rr for a in [2 * math.pi * q / sides for q in range(sides)]]
            for j in range(6):
                for q in range(sides): w = (q + 1) % sides; fs.append((base + j * sides + q, base + j * sides + w, base + (j + 1) * sides + w, base + (j + 1) * sides + q))
            fs += [tuple(base + q for q in range(sides)), tuple(base + 6 * sides + q for q in range(sides))]
        made.append(fix_normals(obj(name + g, vs, fs, special[1] if g == "red" else m)))
    return made
