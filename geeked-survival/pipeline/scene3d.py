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
    "idle": {"L": (0, -10, 0), "R": (0, 10, 0)},
    "hold": {"L": (0, -10, 0), "R": (-70, 10, 0)},      # right forearm forward with prop
    "hold2": {"L": (-70, -10, 0), "R": (-70, 10, 0)},   # both hands forward
    "phone_ear": {"L": (0, -10, 0), "R": (-150, 35, 0)},
    "drink": {"L": (0, -10, 0), "R": (-140, 25, 0)},
    "shrug": {"L": (-20, -55, 0), "R": (-20, 55, 0)},
    "shout": {"L": (-10, -70, 0), "R": (-10, 70, 0)},
    "point": {"L": (0, -10, 0), "R": (-85, 0, 0)},
    "run": {"L": (-50, -15, 0), "R": (40, 15, 0)},
    "hug": {"L": (-80, 40, 0), "R": (-80, -40, 0)},
    "hands_head": {"L": (-150, -60, 0), "R": (-150, 60, 0)},
    "wave": {"L": (0, -10, 0), "R": (-20, 150, 0)},
    "hips": {"L": (10, -35, 0), "R": (10, 35, 0)},
}


def vein_eye_mat(name, base="#F2A9AA", vein="#B3202E"):
    """Bloodshot sclera: pink-white base with thin red Voronoi-edge veins."""
    key = (name, base, vein)
    if key in _MATS:
        return _MATS[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.22
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = 3.2
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.0
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "VECTOR"
    mix.inputs["Factor"].default_value = 0.25
    nt.links.new(tc.outputs["Object"], mix.inputs[4])
    nt.links.new(noise.outputs["Color"], mix.inputs[5])
    nt.links.new(mix.outputs[1], vor.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*hexrgb(vein), 1)
    ramp.color_ramp.elements[1].position = 0.035
    ramp.color_ramp.elements[1].color = (*hexrgb(base), 1)
    nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    _MATS[key] = m
    return m


def build_character(spec, loc=(0, 0, 0), rot_deg=0, pose=None, mouth_open=False):
    """Rigged clay character modelled on the reference style. Returns handles that anim.py moves:
    root, body, legs L/R, arms L/R (shoulder pivots), head, eye_look[2], blink[2], brows[2],
    mouth_open / mouth_closed groups, hood (hood up) / hood_down / dreads_back groups."""
    pose = dict(pose or {})
    root = empty("char", (0, 0, 0))
    skin_hex = SKINS.get(spec.get("skin", "tan"), spec.get("skin", "#C8875A"))
    skin = clay("skin", hexrgb(skin_hex), 0.45, spec=0.3)
    top = clay("top", hexrgb(spec.get("top", "#2F8F83")), 0.75)
    trim = clay("trim", hexrgb(spec.get("trim", spec.get("top", "#2F8F83"))), 0.75)
    pants = clay("pants", hexrgb(spec.get("pants", "#3A3F5C")), 0.75)
    shoe = clay("shoe", hexrgb("#F4F2EC"), 0.55)
    sole = clay("sole", hexrgb("#D9D6CF"), 0.6)
    hairc = clay("hair", hexrgb(spec.get("hair_color", "#24150F")), 0.38, spec=0.5)
    dark = clay("dark", hexrgb("#17110F"), 0.4)
    browc = clay("brow", hexrgb(spec.get("brow_color", "#2A1A12")), 0.5)
    rig = {"root": root, "spec": spec}

    # ---- legs + chunky sneakers
    rig["legs"] = {}
    for side, sx in (("L", 1), ("R", -1)):
        lp = empty("leg" + side, (0.2 * sx, 0, 0.55), root)
        cyl((0, 0, -0.24), 0.17, 0.48, pants, lp, bevel=0.06)
        sphere((0, -0.08, -0.47), (0.2, 0.28, 0.13), shoe, lp)
        box((0, -0.08, -0.53), (0.38, 0.54, 0.08), sole, lp, bevel=0.035)
        rig["legs"][side] = lp

    # ---- body: hoodie with kangaroo pocket
    body = empty("body", (0, 0, 0.55), root)
    rig["body"] = body
    sphere((0, 0, 0.3), (0.5, 0.4, 0.47), top, body)
    cyl((0, 0, 0.04), 0.46, 0.2, trim, body, bevel=0.09)           # waistband
    pocket = clay("pocket", hexrgb(spec.get("pocket", spec.get("top", "#2F8F83"))), 0.8)
    box((0, -0.36, 0.17), (0.46, 0.1, 0.24), pocket, body, bevel=0.06)
    if spec.get("outfit") == "police":
        badge = clay("badge", hexrgb("#F4F1E6"), 0.5)
        box((0.2, -0.38, 0.52), (0.2, 0.04, 0.09), badge, body, bevel=0.015)
        text3d("POLICE", (0.2, -0.405, 0.52), 0.035, dark, body, extrude=0.002)
        bpy.ops.mesh.primitive_torus_add(location=(0, 0, 0.74), major_radius=0.3, minor_radius=0.07)
        _finish(bpy.context.object, trim, body)  # collar
    else:
        w = clay("string", hexrgb("#EDEDED"), 0.5)
        for sx in (-1, 1):
            tube([(0.07 * sx, -0.36, 0.66), (0.08 * sx, -0.4, 0.5), (0.085 * sx, -0.39, 0.42)], 0.017, w, body)
    hood_down = empty("hood_down", (0, 0, 0), body)  # hood resting behind the neck
    sphere((0, 0.22, 0.72), (0.4, 0.22, 0.17), top, hood_down)
    bpy.ops.mesh.primitive_torus_add(location=(0, 0.02, 0.72), major_radius=0.3, minor_radius=0.085)
    _finish(bpy.context.object, top, hood_down)
    rig["hood_down"] = hood_down

    # ---- arms: sleeve + cuff + mitten hand
    rig["arms"] = {}
    for side, sx in (("L", 1), ("R", -1)):
        piv = empty("arm" + side, (0.46 * sx, 0, 0.56), body)
        tube([(0, 0, 0), (0.02 * sx, 0, -0.2), (0.03 * sx, 0, -0.38)], 0.11, top, piv)
        cyl((0.03 * sx, 0, -0.42), 0.1, 0.07, trim, piv, bevel=0.03)
        hand = sphere((0.03 * sx, 0, -0.51), (0.1, 0.09, 0.11), skin, piv)
        rig["arms"][side] = (piv, hand)

    # ---- head
    head = empty("head", (0, 0, 0.74), body)
    rig["head"] = head
    R = 0.62
    sphere((0, 0, 0.5), (R, R * 0.94, R * 0.97), skin, head, seg=48)
    sphere((0, -0.6, 0.36), (0.09, 0.06, 0.065), clay("nose", hexrgb(spec.get("nose", skin_hex)), 0.4), head)
    for sx in (-1, 1):
        sphere((0.61 * sx, 0.02, 0.45), (0.06, 0.05, 0.1), skin, head)

    eyes = pose.get("eyes", spec.get("eyes", "normal"))  # normal | fried | wide | closed
    if eyes == "fried":
        white = vein_eye_mat("vein")
    else:
        white = clay("eyewhite", hexrgb("#FAF7F2"), 0.22)
    pupil = clay("pupil", hexrgb("#0E0B0B"), 0.15, spec=0.6)
    shine = clay("shine", (1, 1, 1), 0.1, emit=3.0)
    lidline = clay("lidline", hexrgb("#141010"), 0.4)
    lid_drop = {"fried": 0.085, "normal": 0.035, "wide": -0.03, "closed": 0.2}.get(eyes, 0.035)
    lid_drop = pose.get("lid", spec.get("lid", lid_drop))
    rig["eye_look"], rig["blink"], rig["brows"] = [], [], []
    for sx in (-1, 1):
        ex, ez = 0.245 * sx, 0.55
        ew, eh = 0.2, 0.19 if eyes != "wide" else 0.21
        sphere((ex, -0.5, ez), (ew, 0.12, eh), white, head, seg=40)
        look = empty("look", (ex, 0, ez), head)
        if eyes != "closed":
            sphere((0, -0.612, -0.01), (0.055, 0.02, 0.06), pupil, look)
            sphere((0.02, -0.63, 0.018), 0.016, shine, look)
        rig["eye_look"].append(look)
        # upper lid = skin shell over the eye, cut flat by a hidden box whose height sets how
        # open the eye is (anim.py moves the cutter down to blink / up to widen)
        lz = ez + eh - 0.07 - lid_drop
        lid = sphere((ex, -0.5, ez), (ew + 0.013, 0.13, eh + 0.013), skin, head, seg=48)
        cut = empty("lidcut", (ex, -0.5, lz), head)
        bpy.ops.mesh.primitive_cube_add(location=(0, 0, -0.5))
        cb = bpy.context.object
        cb.scale = (0.5, 0.5, 0.5)
        cb.parent = cut
        cb.hide_render = True
        cb.display_type = "WIRE"
        mod = lid.modifiers.new("cut", "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.object = cb
        mod.solver = "EXACT"
        # thick black lash line riding on the lid edge (moves with the cutter)
        r_e = ew + 0.013
        pts = []
        for k in range(9):
            u = -1 + 2 * k / 8
            xx = u * r_e * 0.97
            dz = lz - ez
            # point on the lid ellipsoid surface at height lz
            inside = max(0.0, 1 - (xx / r_e) ** 2 - (dz / (eh + 0.013)) ** 2)
            yy = -0.13 * math.sqrt(inside)
            pts.append((xx, yy - 0.006, 0.0))
        lash = tube(pts, 0.017, lidline, cut)
        lash.location = (0, 0, 0)
        rig.setdefault("lid_cut", []).append((cut, lz))
        bl = cut  # blink == move the cutter
        rig["blink"].append(bl)
        # brows: thick dark arcs, pivot so anim can raise/tilt them
        bw = empty("brow", (ex, -0.6, ez + eh + 0.045), head)
        brow = pose.get("brows", spec.get("brows", "flat"))
        tilt = {"angry": -0.05, "worried": 0.05, "flat": 0.0, "raised": 0.0}.get(brow, 0)
        lift = 0.05 if brow == "raised" else 0.0
        tube([(-0.15 * sx, 0.03, -0.02 + lift - tilt * sx * sx), (-0.05 * sx, -0.01, 0.025 + lift),
              (0.07 * sx, -0.005, 0.03 + lift), (0.16 * sx, 0.03, -0.01 + lift + tilt)], 0.026, browc, bw)
        rig["brows"].append(bw)

    # ---- mouth: small dark oval that opens with speech; resting mouth shape
    mo = empty("mouth_open", (0, -0.585, 0.2), head)
    sphere((0, 0, 0), (0.07, 0.035, 0.055), clay("mouth", hexrgb("#2A0F12"), 0.4), mo)
    sphere((0, -0.006, -0.028), (0.042, 0.028, 0.018), clay("tongue", hexrgb("#D96A72"), 0.4), mo)
    mo.scale = (1, 1, 0.001)
    mc = empty("mouth_closed", (0, 0, 0), head)
    mood = pose.get("mouth", spec.get("mouth", "flat"))
    if mood == "smile":
        tube([(-0.08, -0.588, 0.22), (0, -0.607, 0.185), (0.08, -0.588, 0.22)], 0.016, dark, mc)
    elif mood == "o":
        sphere((0, -0.585, 0.2), (0.035, 0.025, 0.04), clay("mouth", hexrgb("#2A0F12"), 0.4), mc)
    else:
        tube([(-0.055, -0.592, 0.205), (0, -0.598, 0.2), (0.055, -0.592, 0.205)], 0.016, dark, mc)
    rig["mouth_open"], rig["mouth_closed"] = mo, mc
    if mouth_open:
        mo.scale = (1, 1, 1)
        mc.scale = (0.001,) * 3

    if spec.get("mustache"):
        for sx in (-1, 1):
            tube([(0.0, -0.625, 0.31), (0.08 * sx, -0.615, 0.3), (0.14 * sx, -0.59, 0.27), (0.17 * sx, -0.56, 0.23)],
                 0.038, hairc, head)
    if spec.get("glasses"):
        gm = clay("glasses", hexrgb("#262626"), 0.3)
        for sx in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(location=(0.245 * sx, -0.66, 0.55), rotation=(math.pi / 2, 0, 0),
                                             major_radius=0.21, minor_radius=0.02)
            _finish(bpy.context.object, gm, head)
        tube([(-0.04, -0.68, 0.58), (0.04, -0.68, 0.58)], 0.018, gm, head)

    # ---- hair / hood
    hs = spec.get("hair", "short")
    hood = empty("hood", (0, 0, 0), head)
    sphere((0, 0.25, 0.6), (0.76, 0.7, 0.78), top, hood)
    bpy.ops.mesh.primitive_torus_add(location=(0, -0.3, 0.56), rotation=(math.radians(80), 0, 0),
                                     major_radius=0.64, minor_radius=0.1)
    _finish(bpy.context.object, top, hood)
    dreads_back = empty("dreads_back", (0, 0, 0), head)
    dreads_front = empty("dreads_front", (0, 0, 0), head)   # crown arcs + fringe (hood down)
    fringe_hood = empty("fringe_hood", (0, 0, 0), head)     # short dreads under the hood rim (hood up)
    rig["dreads_front"], rig["fringe_hood"] = dreads_front, fringe_hood
    rig["hood"], rig["dreads_back"] = hood, dreads_back
    import random
    if hs == "dreads":
        sphere((0, 0.06, 0.72), (0.6, 0.58, 0.44), hairc, dreads_front)
        rnd = random.Random(11)
        tipc = clay("hairtip", hexrgb("#3A2418"), 0.4, spec=0.5)
        n = 19
        for i in range(n):
            a = -math.pi + (i + 0.5) / n * 2 * math.pi + rnd.uniform(-0.06, 0.06)  # 0 = front (-Y)
            fa = abs(a)
            front = fa < 0.9
            r_top = 0.3
            x0, y0 = r_top * math.sin(a), -r_top * math.cos(a)
            z0 = 1.12 + rnd.uniform(-0.02, 0.03)
            out = 0.68 if front else 0.72
            x1, y1 = out * math.sin(a), -out * math.cos(a)
            if front:
                # fringe: arcs over the forehead and stops just above the brows
                end_z = 0.93 + 0.08 * (fa / 0.9) + rnd.uniform(-0.03, 0.03)
                pts = [(x0, y0, z0), (x1 * 0.85, y1 * 0.85 - 0.02, 1.08), (x1 * 1.02, y1 * 1.02 - 0.03, 0.98),
                       (x1 * 1.0, y1 * 1.0 - 0.04, end_z)]
                par = dreads_front
            else:
                end_z = 0.35 - 0.25 * ((fa - 0.9) / (math.pi - 0.9)) + rnd.uniform(-0.05, 0.05)
                pts = [(x0, y0, z0), (x1 * 0.9, y1 * 0.9, 1.04), (x1 * 1.05, y1 * 1.05, 0.8),
                       (x1 * 1.08, y1 * 1.08 + 0.02, (0.8 + end_z) / 2), (x1 * 1.04, y1 * 1.04 + 0.03, end_z)]
                par = dreads_front if fa < 1.6 else dreads_back
            rad = 0.072 + rnd.uniform(-0.008, 0.01)
            tube(pts, rad, hairc, par)
            sphere(pts[-1], rad * 0.98, tipc, par, seg=16)
        # hood up: dreads spilling out from under the rim over the forehead and cheeks
        rnd = random.Random(23)
        sphere((0, -0.05, 0.92), (0.5, 0.45, 0.2), hairc, fringe_hood)
        for i in range(11):
            a = -1.05 + 2.1 * i / 10 + rnd.uniform(-0.04, 0.04)
            side = abs(a)
            r0, r1 = 0.5, 0.66
            z0 = 1.0 - 0.12 * side
            end_z = (0.9 if side < 0.45 else 0.62 - 0.1 * side) + rnd.uniform(-0.03, 0.03)
            pts = [(r0 * math.sin(a), -r0 * math.cos(a) * 0.95, z0),
                   (r1 * math.sin(a), -r1 * math.cos(a) * 0.98 - 0.02, z0 - 0.04),
                   (r1 * 1.03 * math.sin(a), -r1 * math.cos(a) - 0.04, (z0 + end_z) / 2),
                   (r1 * 1.02 * math.sin(a), -r1 * math.cos(a) - 0.03, end_z)]
            rad = 0.07 + rnd.uniform(-0.006, 0.008)
            tube(pts, rad, hairc, fringe_hood)
            sphere(pts[-1], rad * 0.98, tipc, fringe_hood, seg=16)
    elif hs == "bun":
        sphere((0, 0.05, 0.64), (0.65, 0.63, 0.52), hairc, head)
        sphere((0, 0.18, 1.16), 0.24, hairc, head)
    elif hs == "curly":
        sphere((0, 0.04, 0.7), (0.66, 0.64, 0.52), hairc, head)
        rnd = random.Random(3)
        for i in range(46):
            th, ph = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.0, 1.25)
            x, y, z = 0.64 * math.sin(ph) * math.cos(th), 0.62 * math.sin(ph) * math.sin(th), 0.64 * math.cos(ph)
            if y < -0.3 and z < 0.45:
                continue
            sphere((x, y + 0.02, 0.62 + z * 0.75), 0.13, hairc, head, seg=16)
    elif hs == "short":
        sphere((0, 0.06, 0.68), (0.65, 0.63, 0.5), hairc, head)
    if spec.get("hat") == "police":
        navy = clay("cap", hexrgb("#2E3B7E"), 0.6)
        cyl((0, 0.03, 1.0), 0.64, 0.3, navy, head, bevel=0.12)
        sphere((0, 0.0, 1.12), (0.72, 0.72, 0.18), navy, head)
        sphere((0, -0.48, 0.88), (0.5, 0.32, 0.055), clay("brim", hexrgb("#222B5C"), 0.4), head)
        sphere((0, -0.66, 1.08), (0.075, 0.03, 0.09), clay("gold", hexrgb("#F2B33D"), 0.3, spec=0.6), head)
    hood_up = pose.get("hood_up", spec.get("hood_up", False))
    if hood_up:
        dreads_back.scale = (0.001,) * 3
        dreads_front.scale = (0.001,) * 3
        hood_down.scale = (0.001,) * 3
    else:
        hood.scale = (0.001,) * 3
        fringe_hood.scale = (0.001,) * 3

    for prop in pose.get("props", []):
        _attach_prop(prop, rig["arms"]["R"][1] if prop != "can_L" else rig["arms"]["L"][1], root)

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
    for wx in (-w * 0.3, w * 0.3):
        box((x + wx, y - 1.26, h * 0.58), (0.75, 0.05, 0.75), win, bevel=0.03)
    box((x, y - 1.26, 0.6), (0.7, 0.06, 1.2), clay("door", hexrgb("#C9773B"), 0.6), bevel=0.03)


def set_street(extras=None):
    world(hexrgb("#4A3480"), 1.5)
    stars()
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
    world(hexrgb("#4A3480"), 1.5)
    stars()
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
def lights(key_dir=(-0.5, -1, 0.8)):
    """Soft, bright, low-contrast toy lighting (big soft key + front fill + cool rim)."""
    def sun(direction, energy, color, angle):
        bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
        L = bpy.context.object
        L.data.energy = energy
        L.data.color = color
        L.data.angle = math.radians(angle)
        L.rotation_euler = (-Vector(direction).normalized()).to_track_quat("-Z", "Y").to_euler()
        return L
    sun(key_dir, 3.0, (1.0, 0.95, 0.9), 40)          # key
    sun((0.4, -1, 0.3), 1.3, (0.95, 0.92, 1.0), 60)   # front fill
    sun((0.6, 1, 0.5), 1.4, (0.75, 0.65, 1.0), 20)    # rim from behind


def stars(n=140, seed=5):
    import random
    r = random.Random(seed)
    m = clay("star", (1, 1, 0.95), 0.5, emit=4.0)
    for _ in range(n):
        x, z = r.uniform(-60, 60), r.uniform(8, 45)
        sphere((x, 70, z), r.uniform(0.06, 0.14), m, None, seg=8)


FRAMING = {  # distance, height offset relative to head, lens
    "extreme_close": (2.9, 0.05, 50),
    "close": (3.3, -0.15, 45),
    "medium": (4.6, -0.5, 40),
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
    sc.view_settings.look = "AgX - Base Contrast"
    sc.view_settings.exposure = 0.35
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
