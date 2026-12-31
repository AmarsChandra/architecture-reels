"""Procedural clay-toy 3D scenes rendered with Blender (bpy as a Python module).

Everything is built from primitives (spheres, capsules, beveled boxes, curves) with
matte "clay" materials, to mimic the chunky toy look of the reference videos.

Entry point: render_shot(shot, cast, out_path, mouth_open_for=None, res=(720, 1280))
"""
import math
import bpy
from mathutils import Vector

# ----------------------------------------------------------------- materials
_MATS = {}


def clay(name, rgb, rough=0.55, emit=0.0, spec=0.35):
    key = (name, tuple(rgb), rough, emit)
    if key in _MATS:
        return _MATS[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    if emit:
        b.inputs["Emission Color"].default_value = (*rgb, 1)
        b.inputs["Emission Strength"].default_value = emit
    _MATS[key] = m
    return m


def hexrgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # sRGB -> linear
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


# ---------------------------------------------------------------- primitives
def _finish(ob, mat, parent, smooth=True, subdiv=0):
    if mat:
        ob.data.materials.append(mat)
    if smooth and ob.type == "MESH":
        for p in ob.data.polygons:
            p.use_smooth = True
    if subdiv:
        mod = ob.modifiers.new("sub", "SUBSURF")
        mod.levels = mod.render_levels = subdiv
    if parent:
        ob.parent = parent
    return ob


def sphere(loc, scale, mat, parent=None, seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    ob = bpy.context.object
    ob.scale = scale if isinstance(scale, (tuple, list)) else (scale,) * 3
    return _finish(ob, mat, parent)


def box(loc, size, mat, parent=None, bevel=0.08, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    ob = bpy.context.object
    ob.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        m = ob.modifiers.new("bev", "BEVEL")
        m.width = bevel
        m.segments = 4
    return _finish(ob, mat, parent)


def cyl(loc, radius, depth, mat, parent=None, rot=(0, 0, 0), bevel=0.04, verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    ob = bpy.context.object
    if bevel:
        m = ob.modifiers.new("bev", "BEVEL")
        m.width = bevel
        m.segments = 3
    return _finish(ob, mat, parent)


def tube(points, radius, mat, parent=None):
    """A rounded tube along points (used for dreads, arms, legs, mustaches)."""
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.order_u = min(4, len(points))
    sp.use_endpoint_u = True
    ob = bpy.data.objects.new("tube", cu)
    bpy.context.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    if parent:
        ob.parent = parent
    return ob


def empty(name, loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    e.rotation_euler = rot
    if parent:
        e.parent = parent
    return e


def text3d(s, loc, size, mat, parent=None, rot=(math.pi / 2, 0, 0), extrude=0.02):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    ob = bpy.context.object
    ob.data.body = s
    ob.data.size = size
    ob.data.extrude = extrude
    ob.data.align_x = "CENTER"
    ob.data.align_y = "CENTER"
    return _finish(ob, mat, parent, smooth=False)


# ---------------------------------------------------------------- characters
# Characters face -Y (towards a camera placed at negative Y).
SKINS = {"tan": "#C8875A", "light": "#E8B48F", "brown": "#8A5232", "deep": "#5E3722"}


ARM_PRESETS = {  # shoulder pivot rotations (deg) for L and R arms
    "idle": {"L": (0, -12, 0), "R": (0, 12, 0)},
    "hold": {"L": (0, -12, 0), "R": (-70, 10, 0)},      # right forearm forward with prop
    "hold2": {"L": (-70, -10, 0), "R": (-70, 10, 0)},   # both hands forward
    "phone_ear": {"L": (0, -12, 0), "R": (-150, 35, 0)},
    "drink": {"L": (0, -12, 0), "R": (-140, 25, 0)},
    "shrug": {"L": (0, -55, 0), "R": (0, 55, 0)},
    "shout": {"L": (0, -70, 0), "R": (0, 70, 0)},
    "point": {"L": (0, -12, 0), "R": (-85, 0, 0)},
    "run": {"L": (-50, -15, 0), "R": (40, 15, 0)},
    "hug": {"L": (-80, 40, 0), "R": (-80, -40, 0)},
    "hands_head": {"L": (-150, -60, 0), "R": (-150, 60, 0)},
    "wave": {"L": (0, -12, 0), "R": (-20, 150, 0)},
}


def build_character(spec, loc=(0, 0, 0), rot_deg=0, pose=None, mouth_open=False):
    """Builds a rigged clay character. Returns a dict of handles that anim.py moves:
    root (feet), body (hips pivot), legs L/R, arms L/R (shoulder pivots), head, eye_look[2],
    blink[2], mouth_open / mouth_closed groups, hood / dreads_back groups."""
    pose = dict(pose or {})
    root = empty("char", (0, 0, 0))
    skin = clay("skin", hexrgb(SKINS.get(spec.get("skin", "tan"), spec.get("skin", "#C8875A"))), 0.5)
    top = clay("top", hexrgb(spec.get("top", "#2F8F83")), 0.7)
    pants = clay("pants", hexrgb(spec.get("pants", "#3A3F5C")), 0.7)
    shoe = clay("shoe", hexrgb("#F2F0EA"), 0.6)
    hairc = clay("hair", hexrgb(spec.get("hair_color", "#2A1A14")), 0.6)
    dark = clay("dark", hexrgb("#1B1414"), 0.4)
    rig = {"root": root, "spec": spec}

    # legs: pivots at the hips, swing about X for walking
    rig["legs"] = {}
    for side, sx in (("L", 1), ("R", -1)):
        lp = empty("leg" + side, (0.17 * sx, 0, 0.57), root)
        cyl((0, 0, -0.25), 0.15, 0.5, pants, lp)
        sphere((0, -0.06, -0.5), (0.17, 0.24, 0.1), shoe, lp)
        rig["legs"][side] = lp

    body = empty("body", (0, 0, 0.57), root)
    rig["body"] = body
    sphere((0, 0, 0.25), (0.46, 0.36, 0.42), top, body)
    cyl((0, 0, 0.03), 0.42, 0.22, top, body, bevel=0.1)  # hem
    if spec.get("hoodie_strings", True) and spec.get("outfit") != "police":
        w = clay("string", hexrgb("#EDEDED"), 0.5)
        for sx in (-1, 1):
            tube([(0.07 * sx, -0.33, 0.55), (0.08 * sx, -0.36, 0.38), (0.08 * sx, -0.35, 0.29)], 0.018, w, body)
    if spec.get("outfit") == "police":
        badge = clay("badge", hexrgb("#F4F1E6"), 0.5)
        box((0.17, -0.355, 0.38), (0.16, 0.03, 0.08), badge, body, bevel=0.01)
        text3d("POLICE", (0.17, -0.375, 0.38), 0.032, dark, body, extrude=0.002)
        box((0, -0.34, 0.11), (0.22, 0.04, 0.1), clay("belt", hexrgb("#4C2E7A")), body, bevel=0.02)

    rig["arms"] = {}
    for side, sx in (("L", 1), ("R", -1)):
        piv = empty("arm" + side, (0.43 * sx, 0, 0.51), body)
        tube([(0, 0, 0), (0.02 * sx, 0, -0.22), (0.03 * sx, 0, -0.42)], 0.1, top, piv)
        hand = sphere((0.03 * sx, 0, -0.5), 0.1, skin, piv)
        rig["arms"][side] = (piv, hand)

    head = empty("head", (0, 0, 0.68), body)
    rig["head"] = head
    R = 0.58
    sphere((0, 0, 0.5), (R, R * 0.95, R * 0.98), skin, head)
    sphere((0, -0.56, 0.42), (0.085, 0.07, 0.07), skin, head)  # nose
    for sx in (-1, 1):
        sphere((0.57 * sx, 0, 0.47), (0.07, 0.05, 0.1), skin, head)  # ears

    eyes = pose.get("eyes", spec.get("eyes", "normal"))  # normal | fried | wide | closed
    white = clay("eyewhite", hexrgb("#FBF7F2") if eyes != "fried" else hexrgb("#F6D8D3"), 0.25)
    rim = clay("eyerim", hexrgb("#E0727A"), 0.5)
    iris = clay("iris", hexrgb(spec.get("iris", "#3B2418")), 0.2)
    shine = clay("shine", (1, 1, 1), 0.1, emit=2.0)
    rig["eye_look"], rig["blink"] = [], []
    for sx in (-1, 1):
        ex, ez = 0.21 * sx, 0.58
        if eyes == "fried":
            sphere((ex, -0.47, ez - 0.01), (0.175, 0.1, 0.15), rim, head)
        sphere((ex, -0.49, ez), (0.15, 0.09, 0.15 if eyes != "wide" else 0.17), white, head)
        look = empty("look", (ex, 0, ez), head)
        if eyes != "closed":
            sphere((0, -0.565, -0.02), (0.065, 0.03, 0.075), iris, look)
            sphere((0.025, -0.585, 0.015), 0.018, shine, look)
        rig["eye_look"].append(look)
        if eyes == "fried":
            sphere((ex, -0.505, ez + 0.07), (0.165, 0.1, 0.12), skin, head)
            tube([(ex - 0.15, -0.585, ez + 0.03), (ex, -0.61, ez + 0.01), (ex + 0.15, -0.585, ez + 0.03)],
                 0.012, clay("lidline", hexrgb("#7A3B2A")), head)
        elif eyes == "closed":
            sphere((ex, -0.5, ez), (0.165, 0.1, 0.165), skin, head)
            tube([(ex - 0.13, -0.6, ez - 0.01), (ex, -0.615, ez - 0.04), (ex + 0.13, -0.6, ez - 0.01)],
                 0.014, dark, head)
        # blink lid: pivot at the top of the eye, scaled in Z from ~0 (open) to 1 (closed)
        bl = empty("blink", (ex, -0.505, ez + 0.17), head)
        sphere((0, 0, -0.17), (0.168, 0.1, 0.168), skin, bl)
        bl.scale = (1, 1, 0.001)
        rig["blink"].append(bl)
        brow = pose.get("brows", spec.get("brows"))
        if brow:
            tilt = {"angry": 0.06, "worried": -0.05, "flat": 0.0}.get(brow, 0)
            tube([(ex - 0.12 * sx, -0.52, ez + 0.22 + tilt), (ex + 0.1 * sx, -0.52, ez + 0.2 - tilt)],
                 0.035, hairc, head)

    # mouth: an "open" group scaled by speech volume, and the resting mouth shape
    mo = empty("mouth_open", (0, -0.535, 0.2), head)
    sphere((0, 0, 0), (0.075, 0.04, 0.06), clay("mouth", hexrgb("#4A1A1E"), 0.4), mo)
    sphere((0, -0.01, -0.03), (0.045, 0.03, 0.022), clay("tongue", hexrgb("#E2747C"), 0.4), mo)
    mo.scale = (1, 1, 0.001)
    mc = empty("mouth_closed", (0, 0, 0), head)
    mood = pose.get("mouth", "flat")
    if mood == "smile":
        tube([(-0.09, -0.545, 0.22), (0, -0.565, 0.18), (0.09, -0.545, 0.22)], 0.016, dark, mc)
    elif mood == "o":
        sphere((0, -0.54, 0.2), (0.04, 0.03, 0.045), clay("mouth", hexrgb("#4A1A1E"), 0.4), mc)
    else:
        tube([(-0.06, -0.55, 0.2), (0, -0.555, 0.195), (0.06, -0.55, 0.2)], 0.015, dark, mc)
    rig["mouth_open"], rig["mouth_closed"] = mo, mc
    if mouth_open:
        mo.scale = (1, 1, 1)
        mc.scale = (0.001,) * 3

    if spec.get("mustache"):
        for sx in (-1, 1):
            tube([(0.0, -0.585, 0.33), (0.09 * sx, -0.57, 0.31), (0.15 * sx, -0.54, 0.26)], 0.035, hairc, head)
    if spec.get("glasses"):
        gm = clay("glasses", hexrgb("#2B2B2B"), 0.3)
        for sx in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(location=(0.21 * sx, -0.6, 0.58), rotation=(math.pi / 2, 0, 0),
                                             major_radius=0.15, minor_radius=0.018)
            _finish(bpy.context.object, gm, head)
        tube([(-0.07, -0.61, 0.6), (0.07, -0.61, 0.6)], 0.015, gm, head)

    hs = spec.get("hair", "short")
    hood_up = pose.get("hood_up", spec.get("hood_up", False))
    hood = empty("hood", (0, 0, 0), head)
    sphere((0, 0.25, 0.6), (0.7, 0.66, 0.74), top, hood)  # shell behind the face
    bpy.ops.mesh.primitive_torus_add(location=(0, -0.3, 0.56), rotation=(math.radians(80), 0, 0),
                                     major_radius=0.58, minor_radius=0.09)
    _finish(bpy.context.object, top, hood)  # rim around the face
    dreads_back = empty("dreads_back", (0, 0, 0), head)
    rig["hood"], rig["dreads_back"] = hood, dreads_back
    if hs == "dreads":
        sphere((0, 0.04, 0.66), (0.6, 0.58, 0.48), hairc, head)
        import random
        rnd = random.Random(7)
        n = 30
        for i in range(n):
            a = -math.pi * 0.95 + (i / (n - 1)) * math.pi * 1.9  # around the head, gap at the face
            front = abs(a) < 0.75
            if abs(a) < 0.12:
                continue  # part in the middle so the eyes stay visible
            r0 = 0.5
            x0, y0 = r0 * math.sin(a), -r0 * math.cos(a) * 0.9
            z0 = 1.02 + rnd.uniform(-0.03, 0.03)
            ln = (0.2 if front else 0.62) + rnd.uniform(-0.06, 0.06)
            out = 1.18 if not front else 1.25
            pts = [(x0 * 0.4, y0 * 0.4 + 0.05, z0 + 0.06),
                   (x0 * out, y0 * out - (0.05 if front else 0), z0 - 0.05),
                   (x0 * (out + 0.05), y0 * (out + 0.05) - (0.12 if front else 0), z0 - ln * 0.6),
                   (x0 * (out + 0.02), y0 * (out + 0.02) - (0.12 if front else 0), z0 - ln)]
            tube(pts, 0.06, hairc, head if front else dreads_back)
    elif hs == "bun":
        sphere((0, 0.04, 0.62), (0.61, 0.6, 0.5), hairc, head)
        sphere((0, 0.15, 1.1), 0.22, hairc, head)
    elif hs == "curly":
        sphere((0, 0.04, 0.68), (0.62, 0.6, 0.5), hairc, head)
        import random
        rnd = random.Random(3)
        for i in range(40):
            th, ph = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.0, 1.2)
            x, y, z = 0.6 * math.sin(ph) * math.cos(th), 0.58 * math.sin(ph) * math.sin(th), 0.6 * math.cos(ph)
            if y < -0.3 and z < 0.4:
                continue
            sphere((x, y + 0.02, 0.6 + z * 0.75), 0.12, hairc, head, seg=16)
    elif hs == "short":
        sphere((0, 0.05, 0.66), (0.61, 0.59, 0.47), hairc, head)
    if spec.get("hat") == "police":
        navy = clay("cap", hexrgb("#2C3A78"), 0.6)
        cyl((0, 0.02, 0.98), 0.6, 0.28, navy, head, bevel=0.1)
        sphere((0, 0.02, 1.08), (0.66, 0.66, 0.16), navy, head)
        sphere((0, -0.45, 0.88), (0.42, 0.28, 0.05), clay("brim", hexrgb("#1D2550"), 0.4), head)
        sphere((0, -0.6, 1.02), 0.06, clay("gold", hexrgb("#E9B84A"), 0.3), head)
    if hood_up:
        dreads_back.scale = (0.001,) * 3
    else:
        hood.scale = (0.001,) * 3

    for prop in pose.get("props", []):
        _attach_prop(prop, rig["arms"]["R"][1] if prop != "can_L" else rig["arms"]["L"][1], root)

    # static pose (anim.py overrides these per frame)
    arm_pose = ARM_PRESETS.get(pose.get("arms", "idle"), ARM_PRESETS["idle"])
    for side in ("L", "R"):
        rig["arms"][side][0].rotation_euler = tuple(math.radians(a) for a in arm_pose[side])
    head.rotation_euler = tuple(math.radians(a) for a in pose.get("head", (0, 0, 0)))
    lk = pose.get("look", (0, 0))
    for e in rig["eye_look"]:
        e.location.x += lk[0]
        e.location.z += lk[1]
    root.location = loc
    root.rotation_euler = (0, 0, math.radians(rot_deg))
    rig["rest_look"] = [(e.location.x, e.location.z) for e in rig["eye_look"]]
    return rig


def _attach_prop(prop, hand, root):
    hp = hand.parent
    loc = hand.location.copy()
    if prop in ("can", "can_L"):
        can_obj(Vector((loc.x, loc.y - 0.05, loc.z + 0.12)), hp, scale=0.8)
    elif prop == "cans2":
        can_obj(Vector((loc.x - 0.05, loc.y - 0.05, loc.z + 0.12)), hp, scale=0.8)
        can_obj(Vector((loc.x + 0.1, loc.y - 0.1, loc.z + 0.12)), hp, scale=0.8)
    elif prop == "flashlight":
        body = clay("flash", hexrgb("#2D2D33"), 0.4)
        cyl((loc.x, loc.y - 0.15, loc.z), 0.05, 0.32, body, hp, rot=(math.pi / 2, 0, 0))
        sphere((loc.x, loc.y - 0.31, loc.z), (0.06, 0.02, 0.06), clay("bulb", hexrgb("#FFF2B0"), 0.2, emit=8), hp)
    elif prop == "phone":
        box((loc.x, loc.y - 0.08, loc.z + 0.15), (0.2, 0.03, 0.36), clay("phone", hexrgb("#16161C"), 0.25), hp, bevel=0.03)
    elif prop == "bag":
        box((loc.x, loc.y, loc.z - 0.2), (0.3, 0.18, 0.32), clay("bag", hexrgb("#E85C8B"), 0.6), hp, bevel=0.04)
    elif prop == "poster":
        box((loc.x, loc.y - 0.1, loc.z + 0.25), (0.42, 0.02, 0.56), clay("paper", hexrgb("#F4F1EA"), 0.8), hp, bevel=0.005)


def can_obj(loc, parent=None, scale=1.0):
    teal = clay("can", hexrgb("#5FD6C8"), 0.35)
    pink = clay("candot", hexrgb("#E0457B"), 0.4)
    c = cyl(tuple(loc), 0.1 * scale, 0.32 * scale, teal, parent, bevel=0.02)
    for i in range(5):
        a = -math.pi / 2 + (i - 2) * 0.33
        z = loc.z + (0.05 if i % 2 else -0.02) * scale
        sphere((loc.x + 0.1 * scale * math.cos(a), loc.y + 0.1 * scale * math.sin(a), z), 0.03 * scale, pink, parent, seg=12)
    return c


# ---------------------------------------------------------------- sets
def world(rgb, strength=1.0):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*rgb, 1)
    bg.inputs[1].default_value = strength


def tree(x, y, s=1.0):
    g = clay("tree", hexrgb("#1F5E5A"), 0.8)
    g2 = clay("tree2", hexrgb("#26706A"), 0.8)
    cyl((x, y, 0.4 * s), 0.08 * s, 0.8 * s, clay("trunk", hexrgb("#4A3326")), None)
    for i, (dx, dz, r) in enumerate([(0, 1.1, 0.7), (-0.3, 0.9, 0.5), (0.35, 0.95, 0.5), (0, 1.6, 0.5), (0.1, 2.0, 0.3)]):
        sphere((x + dx * s, y, dz * s * 1.4), r * s, g if i % 2 else g2, None, seg=20)


def house(x, y, w=4.0, h=2.6, color="#3B4C8F"):
    wall = clay("wall" + color, hexrgb(color), 0.8)
    roof = clay("roof", hexrgb("#23284D"), 0.8)
    win = clay("window", hexrgb("#FFD27A"), 0.4, emit=3.0)
    box((x, y, h / 2), (w, 2.5, h), wall, bevel=0.05)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=w * 0.78, depth=1.4, location=(x, y, h + 0.7),
                                    rotation=(0, 0, math.pi / 4))
    ob = bpy.context.object
    ob.scale = (1, 0.62, 1)
    _finish(ob, roof, None, smooth=False)
    for wx in (-w * 0.28, w * 0.28):
        box((x + wx, y - 1.26, h * 0.55), (0.7, 0.05, 0.8), win, bevel=0.03)


def set_street(extras=None):
    world(hexrgb("#3E2B6E"), 1.2)
    box((0, 6, -0.05), (60, 40, 0.1), clay("grass", hexrgb("#2A5A54"), 0.9), bevel=0)
    box((0, -1.2, 0.0), (60, 3.2, 0.06), clay("sidewalk", hexrgb("#5E6787"), 0.8), bevel=0.02)
    box((0, -6.0, -0.02), (60, 6.5, 0.06), clay("road", hexrgb("#3A3F60"), 0.8), bevel=0)
    box((0, 0.5, 0.1), (60, 0.25, 0.2), clay("curb", hexrgb("#C9CCD8"), 0.6), bevel=0.05)
    for i, x in enumerate(range(-24, 25, 6)):
        house(x, 9, color=["#3B4C8F", "#4E3F86", "#2F5574"][i % 3])
    for x in range(-22, 23, 4):
        tree(x + 1.3 * ((x // 4) % 2), 4.5 + ((x // 4) % 2) * 1.2, 1.0)
    for i, x in enumerate([-7, -3.5, 2.5, 6]):  # bushes
        for dx in (-0.5, 0, 0.5):
            sphere((x + dx, 1.6, 0.4), (0.6, 0.5, 0.55), clay("bush", hexrgb("#24675F"), 0.85), None, seg=20)
    sphere((-6, 30, 16), 1.6, clay("moon", hexrgb("#F2EBD6"), 0.5, emit=2.5), None)
    for x, y in (extras or {}).get("flash_pools", []):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.55, depth=0.01, location=(x, y, 0.05))
        ob = bpy.context.object
        ob.scale = (1.0, 0.6, 1)
        _finish(ob, clay("pool", hexrgb("#FFD98A"), 0.3, emit=2.0), None)
    if (extras or {}).get("bench"):
        bench(*(extras["bench"]))


def bench(x, y, with_can=True):
    wood = clay("wood", hexrgb("#8A5A36"), 0.7)
    metal = clay("metal", hexrgb("#2D2F3A"), 0.5)
    box((x, y, 0.55), (2.2, 0.6, 0.1), wood, bevel=0.03)
    box((x, y + 0.33, 0.95), (2.2, 0.1, 0.45), wood, bevel=0.03)
    for dx in (-0.9, 0.9):
        box((x + dx, y, 0.27), (0.08, 0.5, 0.55), metal, bevel=0.02)
    if with_can:
        can_obj(Vector((x + 0.35, y - 0.05, 0.76)), None, scale=1.0)


def set_gas_station(extras=None):
    world(hexrgb("#3E2B6E"), 0.9)
    box((0, 6, -0.05), (60, 40, 0.1), clay("lot", hexrgb("#4A5070"), 0.9), bevel=0)
    glass = clay("glass", hexrgb("#2F7BEA"), 0.2, emit=0.6)
    frame = clay("frame", hexrgb("#1E2C66"), 0.5)
    orange = clay("orange", hexrgb("#F2803A"), 0.6)
    box((0, 3.5, 1.6), (9, 3, 3.2), frame, bevel=0.05)
    for x in (-3, 0, 3):
        box((x, 1.98, 1.25), (2.6, 0.06, 2.3), glass, bevel=0.02)
    box((0, 1.9, 3.0), (9.4, 0.4, 0.8), orange, bevel=0.08)
    text3d("24 / 7   GAS", (0, 1.65, 3.0), 0.55, clay("white", hexrgb("#FFFFFF"), 0.4, emit=0.6))
    sphere((-7, 30, 16), 1.6, clay("moon", hexrgb("#F2EBD6"), 0.5, emit=2.5), None)
    for x in (-8, 8):
        tree(x, 4, 1.0)


SETS = {"street": set_street, "gas_station": set_gas_station}


# ---------------------------------------------------------------- camera / light
def lights(key_dir=(-0.6, -1, 0.9)):
    bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
    sun = bpy.context.object
    sun.data.energy = 3.2
    sun.data.angle = math.radians(25)
    sun.data.color = (1.0, 0.93, 0.85)
    d = Vector(key_dir).normalized()
    sun.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
    rim = bpy.context.object
    rim.data.energy = 1.2
    rim.data.color = (0.7, 0.6, 1.0)
    rim.rotation_euler = (Vector((0.6, 1, 0.5)).normalized() * -1).to_track_quat("-Z", "Y").to_euler()


FRAMING = {  # distance, height offset relative to head, lens
    "extreme_close": (2.0, 0.0, 50),
    "close": (2.4, -0.1, 45),
    "medium": (3.8, -0.45, 40),
    "wide": (6.0, -0.35, 35),
    "xwide": (11.0, -0.8, 28),
    "insert": (1.4, 0.0, 50),
    "low": (3.0, -1.1, 30),
}


def camera(target, framing="close", yaw_deg=0, height=None, side=0.0):
    dist, dz, lens = FRAMING[framing]
    t = Vector(target)
    yaw = math.radians(yaw_deg)
    pos = t + Vector((math.sin(yaw) * dist + side, -math.cos(yaw) * dist, dz + (height or 0) + 0.1))
    bpy.ops.object.camera_add(location=pos)
    cam = bpy.context.object
    cam.data.lens = lens
    look = t + Vector((side * 0.6, 0, 0))
    cam.rotation_euler = (look - pos).to_track_quat("-Z", "Y").to_euler()
    cam.data.dof.use_dof = framing in ("close", "extreme_close", "insert", "medium")
    cam.data.dof.focus_distance = (look - pos).length
    cam.data.dof.aperture_fstop = 2.8
    bpy.context.scene.camera = cam
    return cam


# ---------------------------------------------------------------- render
def render_shot(shot, cast, out_path, mouth_open_for=None, res=(720, 1280), samples=20):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _MATS.clear()
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.image_settings.file_format = "PNG"

    SETS[shot.get("set", "street")](shot.get("set_extras"))
    lights()
    positions = {}
    for name, inst in shot.get("chars", {}).items():
        spec = dict(cast[inst.get("as", name)])
        x, y = inst.get("pos", (0, 0))
        s = spec.get("scale", 1.0)
        rig = build_character(spec, (x, y, 0), inst.get("rot", 0), inst, mouth_open=(mouth_open_for == name))
        rig["root"].scale = (s, s, s)
        positions[name] = (x, y, 1.85 * s)
    for p in shot.get("props", []):
        if p["type"] == "can":
            can_obj(Vector(p["pos"]), None, p.get("scale", 1.0))
    cam = shot.get("cam", {})
    tgt = cam.get("target")
    if isinstance(tgt, str):
        target = positions[tgt]
    elif tgt:
        target = tgt
    else:
        target = (0, 0, 1.6)
    target = (target[0] + cam.get("dx", 0), target[1], target[2] + cam.get("dz", 0))
    camera(target, cam.get("framing", "close"), cam.get("yaw", 0), cam.get("height"), cam.get("side", 0))
    sc.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
