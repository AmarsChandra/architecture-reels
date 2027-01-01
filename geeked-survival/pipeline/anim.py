"""Animated shots: builds a scene with rigged clay characters, keyframes every frame, and
renders an image sequence with Cycles.

Shot fields used here (all optional except chars/cam):
  "chars": {name: {"pos", "rot", "arms", "head", "look", "props", "eyes", "sweep": bool, ...}}
  "anim":  [{"do": ACTION, "who": name, "t": [start, end], ...}, ...]   (times in s from shot start,
            or "L1" = start of the shot's 2nd line, "L1+0.4", "end", "end-0.5")
     walk / run   {"to": [x, y]} (or "from": [x, y]); "face": "move" (default) | "keep"; "end_rot": deg
     turn         {"to": deg}
     arms         {"pose": preset}             head {"rot": [pitch, roll, yaw]}
     look         {"to": [dx, dz]}             hop {}          nod {}        shake_head {}
     sweep        {} (flashlight sweep)        drink {}        hood_off {}   lean {"deg": 12}
  "cam":   {"target", "framing", "yaw", "height",
            "move": {"dolly": 0.25, "truck": 1.0, "orbit": 15, "rise": 0.2, "follow": name,
                     "to_target": [x,y,z], "handheld": 1.0}}
Automatic on every character: breathing, sway, blinks, eye darts, head drift, talk nods,
mouth driven by that character's speech volume.
"""
import math, os, random, re
import bpy
from mathutils import Vector, Euler
import scene3d
from scene3d import ARM_PRESETS

D = math.radians


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def lerp(a, b, k):
    return a + (b - a) * k


def lerpv(a, b, k):
    return [lerp(x, y, k) for x, y in zip(a, b)]


def resolve_t(v, line_starts, dur):
    if isinstance(v, (int, float)):
        return float(v)
    m = re.match(r"^(L(\d+)|end)\s*([+-]\s*[\d.]+)?$", str(v).strip())
    if not m:
        raise ValueError(f"bad time {v!r}")
    base = dur if m.group(1) == "end" else line_starts[int(m.group(2))]
    off = float(m.group(3).replace(" ", "")) if m.group(3) else 0.0
    return min(max(base + off, 0.0), dur)


class Noise:
    """Cheap smooth 1D noise (sum of sines with random phases)."""

    def __init__(self, seed):
        r = random.Random(seed)
        self.p = [(r.uniform(0.15, 0.5), r.uniform(0, 6.28)) for _ in range(3)]

    def __call__(self, t):
        return sum(math.sin(2 * math.pi * f * t + ph) for f, ph in self.p) / 3


# ------------------------------------------------------------------ per character state
class Actor:
    def __init__(self, name, inst, rig, actions, dur, amp, seed):
        self.name, self.inst, self.rig, self.dur = name, inst, rig, dur
        self.acts = [a for a in actions if a.get("who") == name]
        self.amp = amp  # per-frame speech amplitude 0..1 (or None)
        self.start_pos = list(inst.get("pos", (0, 0)))
        self.start_rot = inst.get("rot", 0)
        self.n = [Noise(seed * 13 + i) for i in range(8)]
        r = random.Random(seed)
        self.blinks, t = [], r.uniform(0.4, 1.8)
        while t < dur + 1:
            self.blinks.append(t)
            t += r.uniform(1.8, 3.8)
        self.darts, t = [], r.uniform(0.8, 1.6)
        while t < dur + 1:
            self.darts.append((t, r.uniform(-0.03, 0.03), r.uniform(-0.015, 0.02)))
            t += r.uniform(0.9, 2.2)
        self.rest_look = rig["rest_look"]
        self.brow_rest = [b.location.z for b in rig["brows"]]
        self._precompute_path()

    # path & gait: integrate position over time so gait phase follows distance travelled
    def _precompute_path(self):
        moves = [a for a in self.acts if a["do"] in ("walk", "run")]
        segs = []
        pos = list(self.start_pos)
        for a in sorted(moves, key=lambda a: a["_t"][0]):
            t0, t1 = a["_t"]
            if "from" in a:
                src = list(a["from"])
                dst = list(a.get("to", pos))
                if not segs and t0 > 0:  # waits at the "from" point until t0
                    self.start_pos = src
            else:
                src, dst = list(pos), list(a["to"])
            segs.append((t0, t1, src, dst, a))
            pos = dst
        self.segs = segs
        if segs and "from" in segs[0][4]:
            self.start_pos = segs[0][2]

    def pos_at(self, t):
        p = list(self.start_pos)
        moving = None
        for t0, t1, src, dst, a in self.segs:
            if t >= t1:
                p = list(dst)
            elif t >= t0:
                k = (t - t0) / max(t1 - t0, 1e-3)
                k = k if a.get("linear", True) else ease(k)
                p = lerpv(src, dst, k)
                moving = (a, src, dst, t0, t1)
                break
            else:
                break
        return p, moving

    def value(self, kind, t, base):
        """Generic keyed channel: walk the action list for `kind`, easing between targets."""
        v = base
        for a in self.acts:
            if a["do"] != kind:
                continue
            t0, t1 = a["_t"]
            target = a["_target"]
            if t >= t1:
                v = target
            elif t >= t0:
                v = lerpv(v, target, ease((t - t0) / max(t1 - t0, 1e-3))) if isinstance(v, list) else \
                    lerp(v, target, ease((t - t0) / max(t1 - t0, 1e-3)))
        return v

    def active(self, kind, t):
        for a in self.acts:
            if a["do"] == kind and a["_t"][0] <= t < a["_t"][1]:
                return a, (t - a["_t"][0]) / max(a["_t"][1] - a["_t"][0], 1e-3)
        return None, 0.0

    def apply(self, f, t):
        rig, inst = self.rig, self.inst
        s = rig["spec"].get("scale", 1.0)
        # ---- root position / facing
        p, moving = self.pos_at(t)
        rot = self.value("turn", t, self.start_rot)
        gait = 0.0
        run = False
        if moving:
            a, src, dst, t0, t1 = moving
            run = a["do"] == "run"
            dx, dy = dst[0] - src[0], dst[1] - src[1]
            dist = math.hypot(dx, dy)
            if a.get("face", "move") == "move" and dist > 1e-3:
                heading = math.degrees(math.atan2(dx, -dy))
                k = ease((t - t0) / 0.2)
                rot = lerp(rot, heading, k)
            stride = 0.9 if run else 0.55
            gait = (math.hypot(p[0] - src[0], p[1] - src[1]) / stride) * math.pi
            if a.get("face") == "keep" and dist > 1e-3:
                # walking backwards etc: gait still runs
                pass
        else:
            # after a move, optionally turn to end_rot
            for t0, t1, src, dst, a in self.segs:
                if t >= t1:
                    if "end_rot" in a:
                        rot = lerp(math.degrees(math.atan2(dst[0] - src[0], -(dst[1] - src[1]))) if a.get("face", "move") == "move" else rot,
                                   a["end_rot"], ease((t - t1) / 0.3))
                    elif a.get("face", "move") == "move":
                        rot = math.degrees(math.atan2(dst[0] - src[0], -(dst[1] - src[1])))
        hop_a, hk = self.active("hop", t)
        hop_z = 0.0
        squash = 1.0
        if hop_a:
            hop_z = 0.35 * math.sin(math.pi * hk)
            squash = 1.0 + 0.08 * math.sin(math.pi * hk) - (0.1 if hk > 0.9 or hk < 0.1 else 0)
        rig["root"].location = (p[0], p[1], hop_z)
        rig["root"].rotation_euler = (0, 0, D(rot))
        rig["root"].scale = (s, s, s * squash)

        # ---- legs, body bob
        swing = (45 if run else 28) * math.sin(gait) if moving else 0
        rig["legs"]["L"].rotation_euler = (D(swing), 0, 0)
        rig["legs"]["R"].rotation_euler = (D(-swing), 0, 0)
        bob = abs(math.sin(gait)) * (0.07 if run else 0.04) if moving else 0
        breathe = 1 + 0.014 * math.sin(2 * math.pi * 0.45 * t + self.n[0].p[0][1])
        lean = self.value("lean", t, 0.0) + ((14 if run else 3) if moving else 0)
        sway = 1.5 * self.n[1](t)
        body = rig["body"]
        body.location = (0, 0, 0.57 + bob)
        body.rotation_euler = (D(lean), D(sway), D(4 * math.sin(gait)) if moving else 0)
        body.scale = (1 / math.sqrt(breathe), 1 / math.sqrt(breathe), breathe)

        # ---- arms
        pose = inst.get("arms", "idle")
        cur = {sd: list(ARM_PRESETS.get(pose, ARM_PRESETS["idle"])[sd]) for sd in ("L", "R")}
        for a in self.acts:
            if a["do"] not in ("arms", "drink"):
                continue
            t0, t1 = a["_t"]
            tgt_name = a.get("pose", "drink")
            tgt = ARM_PRESETS[tgt_name]
            if a["do"] == "drink":
                # raise -> hold -> lower within [t0, t1]
                ph = (t - t0) / max(t1 - t0, 1e-3)
                k = ease(ph / 0.3) if ph < 0.3 else (1.0 if ph < 0.75 else 1 - ease((ph - 0.75) / 0.25))
                if t0 <= t < t1:
                    cur = {sd: lerpv(cur[sd], tgt[sd], k) for sd in cur}
                continue
            if t >= t1:
                cur = {sd: list(tgt[sd]) for sd in cur}
            elif t >= t0:
                k = ease((t - t0) / max(t1 - t0, 1e-3))
                cur = {sd: lerpv(cur[sd], tgt[sd], k) for sd in cur}
        talk = self.amp[f] if self.amp is not None and f < len(self.amp) else 0.0
        if moving and pose in ("idle", "run") and not any(a["do"] == "arms" and a["_t"][0] <= t for a in self.acts):
            arm_sw = (50 if run else 25) * math.sin(gait)
            cur["L"][0] += -arm_sw
            cur["R"][0] += arm_sw
            if run:
                cur["L"][0] -= 20
                cur["R"][0] -= 20
        sweep_a, sk = self.active("sweep", t)
        if sweep_a or (inst.get("sweep") and not moving):
            cur["R"][2] += 28 * math.sin(2 * math.pi * 0.55 * t)
            cur["R"][0] += 8 * math.sin(2 * math.pi * 1.1 * t)
        # gesture while talking
        if talk > 0.05:
            g = self.n[2](t * 3)
            cur["R"][0] += -12 * talk + 8 * g
            cur["L"][1] += -6 * talk * self.n[3](t * 3)
        idle_n = self.n[4](t)
        for sd, sx in (("L", 1), ("R", -1)):
            rx, ry, rz = cur[sd]
            ry += 2 * idle_n * sx
            rig["arms"][sd][0].rotation_euler = (D(rx), D(ry), D(rz))

        # ---- head
        hb = list(inst.get("head", (0, 0, 0)))
        hv = self.value("head", t, hb)
        pitch, roll, yaw = hv
        pitch += 2.0 * self.n[5](t) - 7 * talk * (0.5 + 0.5 * math.sin(t * 9))
        yaw += 4.0 * self.n[6](t * 0.8)
        roll += 1.5 * self.n[7](t)
        nod_a, nk = self.active("nod", t)
        if nod_a:
            pitch += 12 * math.sin(nk * math.pi * 4) * (1 - nk)
        sh_a, shk = self.active("shake_head", t)
        if sh_a:
            yaw += 18 * math.sin(shk * math.pi * 5) * (1 - shk * 0.5)
        dr_a, drk = self.active("drink", t)
        if dr_a and 0.3 < drk < 0.8:
            pitch -= 14
        if moving:
            pitch += 3 * math.sin(gait * 2)
        rig["head"].rotation_euler = (D(pitch), D(roll), D(yaw))

        # ---- eyes: look target + small darts, blinks
        lk = self.value("look", t, list(inst.get("look", (0, 0))))
        dx = dz = 0.0
        for (tt, ddx, ddz) in self.darts:
            if tt <= t:
                dx, dz = ddx, ddz
        if self.acts and any(a["do"] == "look" and a["_t"][0] <= t for a in self.acts):
            dx *= 0.3
            dz *= 0.3
        for e, (rx, rz) in zip(rig["eye_look"], self.rest_look):
            base_x = rx - inst.get("look", (0, 0))[0]
            base_z = rz - inst.get("look", (0, 0))[1]
            e.location.x = base_x + lk[0] + dx
            e.location.z = base_z + lk[1] + dz
        bl = 0.0
        for bt in self.blinks:
            d = t - bt
            if 0 <= d < 0.2:
                bl = max(bl, 1 - abs(d - 0.08) / 0.12)
        lid = self.value("lid", t, 0.0)  # + = sleepier / more closed, - = wider
        for cut, lz in rig["lid_cut"]:
            cut.location.z = lz - lid - bl * 0.45
        # brows: lift with emphasis while talking, plus "brows" action (+ = raised)
        braise = self.value("brows", t, 0.0) + 0.035 * talk
        for b, z0 in zip(rig["brows"], self.brow_rest):
            b.location.z = z0 + braise

        # ---- mouth
        if talk > 0.06:
            rig["mouth_open"].scale = (0.8 + 0.35 * talk, 1, 0.25 + 0.95 * talk)
            rig["mouth_closed"].scale = (0.001,) * 3
        else:
            rig["mouth_open"].scale = (1, 1, 0.001)
            rig["mouth_closed"].scale = (1, 1, 1)

        # ---- hood
        ho, hk2 = self.active("hood_off", t)
        done = any(a["do"] == "hood_off" and t >= a["_t"][1] for a in self.acts)
        if ho or done:
            k = 1.0 if done else ease(hk2)
            sc = max(0.001, 1 - k)
            rig["hood"].scale = (1, 1 - 0.3 * k, sc)
            rig["hood"].location = (0, 0.35 * k, -0.2 * k)
            rig["dreads_back"].scale = (max(0.001, k),) * 3
            rig["hood_down"].scale = (max(0.001, k),) * 3
            rig["dreads_front"].scale = (max(0.001, k),) * 3
            rig["fringe_hood"].scale = (max(0.001, 1 - k),) * 3

    def keyframe(self, f):
        rig = self.rig
        objs = [rig["root"], rig["body"], rig["head"], rig["legs"]["L"], rig["legs"]["R"],
                rig["arms"]["L"][0], rig["arms"]["R"][0]]
        for ob in objs:
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("rotation_euler", frame=f)
            ob.keyframe_insert("scale", frame=f)
        for e in rig["eye_look"]:
            e.keyframe_insert("location", frame=f)
        for cut, _ in rig["lid_cut"]:
            cut.keyframe_insert("location", frame=f)
        for b in rig["brows"]:
            b.keyframe_insert("location", frame=f)
        for ob in [rig["mouth_open"], rig["mouth_closed"], rig["dreads_back"], rig["hood_down"],
                   rig["dreads_front"], rig["fringe_hood"]]:
            ob.keyframe_insert("scale", frame=f)
        rig["hood"].keyframe_insert("scale", frame=f)
        rig["hood"].keyframe_insert("location", frame=f)


# ------------------------------------------------------------------ camera
def cam_pose(cam_spec, positions, t, dur, actors, shot_motion):
    dist, dz, lens = scene3d.FRAMING[cam_spec.get("framing", "close")]
    tgt = cam_spec.get("target")
    mv = dict(cam_spec.get("move", {}))
    if not mv:  # default: slow real push-in (or pull) instead of a 2D zoom
        m = shot_motion or {}
        amt = m.get("amount", 0.07) * 2.2
        mv = {"dolly": -amt if m.get("type") == "pull" else amt}
    k = ease(t / max(dur, 1e-3)) if mv.get("ease", True) else t / max(dur, 1e-3)

    def target_at(name_or_pt):
        if isinstance(name_or_pt, str):
            a = actors[name_or_pt]
            p, _ = a.pos_at(t)
            s = a.rig["spec"].get("scale", 1.0)
            return Vector((p[0], p[1], 1.85 * s))
        return Vector(name_or_pt if name_or_pt else (0, 0, 1.6))

    target = target_at(tgt)
    if "follow" in mv:
        ft = target_at(mv["follow"])
        target = Vector((ft.x, target.y if not isinstance(tgt, str) else ft.y, target.z))
    if "to_target" in mv:
        target = target.lerp(Vector(mv["to_target"]), k)
    target += Vector((cam_spec.get("dx", 0), 0, cam_spec.get("dz", 0)))
    yaw = D(cam_spec.get("yaw", 0) + mv.get("orbit", 0) * k)
    d = dist * (1 - mv.get("dolly", 0) * k)
    pos = target + Vector((math.sin(yaw) * d, -math.cos(yaw) * d, dz + (cam_spec.get("height") or 0) + 0.1 + mv.get("rise", 0) * k))
    pos.x += mv.get("truck", 0) * k
    target.x += mv.get("truck", 0) * k * 0.6
    if "from" in cam_spec:  # fixed camera position (e.g. street level looking up at the moon)
        pos = Vector(cam_spec["from"]) + Vector((mv.get("truck", 0) * k, 0, mv.get("rise", 0) * k))
        pos = pos.lerp(target, mv.get("dolly", 0) * k * 0.3)
    lens = cam_spec.get("lens", lens)
    hh = mv.get("handheld", 1.0)
    pos += Vector((0.012 * hh * math.sin(t * 2.1) + 0.008 * hh * math.sin(t * 5.3),
                   0.0, 0.01 * hh * math.sin(t * 1.7 + 1) + 0.006 * hh * math.sin(t * 4.1)))
    return pos, target, lens


# ------------------------------------------------------------------ render one shot
def render_shot_anim(shot, cast, out_dir, n_frames, fps, amps, line_starts, res=(540, 960), samples=6, seed=0):
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene3d._MATS.clear()
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    c = sc.cycles  # lean light paths: clay toys need little bounce light, and it halves render time
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 3, 1, 1
    c.transmission_bounces = c.transparent_max_bounces = c.volume_bounces = 0
    c.caustics_reflective = c.caustics_refractive = False
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.03
    c.denoising_prefilter = "FAST"
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Base Contrast"
    sc.view_settings.exposure = 0.35
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 94
    sc.render.fps = fps
    sc.render.use_overwrite = False  # resume: skip frames already on disk
    sc.render.use_placeholder = False

    scene3d.SETS[shot.get("set", "street")](shot.get("set_extras"))
    scene3d.lights()
    dur = n_frames / fps
    actions = []
    for a in shot.get("anim", []):
        a = dict(a)
        tt = a.get("t", [0, dur])
        a["_t"] = [resolve_t(tt[0], line_starts, dur), resolve_t(tt[1], line_starts, dur)]
        if a["do"] == "turn":
            a["_target"] = a["to"]
        elif a["do"] == "head":
            a["_target"] = list(a["rot"])
        elif a["do"] == "look":
            a["_target"] = list(a["to"])
        elif a["do"] in ("lid", "brows"):
            a["_target"] = a.get("to", 0.0)
        elif a["do"] == "lean":
            a["_target"] = a.get("deg", 12)
        actions.append(a)

    actors = {}
    for i, (name, inst) in enumerate(shot.get("chars", {}).items()):
        spec = dict(cast[inst.get("as", name)])
        rig = scene3d.build_character(spec, tuple(inst.get("pos", (0, 0))) + (0,), inst.get("rot", 0), inst)
        actors[name] = Actor(name, inst, rig, actions, dur, amps.get(name), seed * 31 + i)
    for p in shot.get("props", []):
        if p["type"] == "can":
            scene3d.can_obj(Vector(p["pos"]), None, p.get("scale", 1.0))

    bpy.ops.object.camera_add()
    cam = bpy.context.object
    sc.camera = cam
    cs = shot.get("cam", {})
    cam.data.dof.use_dof = cs.get("framing", "close") in ("close", "extreme_close", "insert", "medium")
    cam.data.dof.aperture_fstop = 2.8

    for f in range(n_frames):
        t = f / fps
        for a in actors.values():
            a.apply(f, t)
            a.keyframe(f + 1)
        pos, target, lens = cam_pose(cs, None, t, dur, actors, shot.get("motion"))
        cam.location = pos
        cam.rotation_euler = (target - pos).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        cam.data.dof.focus_distance = (target - pos).length
        cam.keyframe_insert("location", frame=f + 1)
        cam.keyframe_insert("rotation_euler", frame=f + 1)
        cam.data.keyframe_insert("dof.focus_distance", frame=f + 1)
    # dense keys: make them linear so nothing overshoots between frames
    for ob in bpy.data.objects:
        ad = ob.animation_data
        if ad and ad.action:
            for fc in _fcurves(ad.action):
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"
    sc.frame_start, sc.frame_end = 1, n_frames
    sc.render.filepath = os.path.join(out_dir, "f_")
    bpy.ops.render.render(animation=True)


def _fcurves(action):
    if hasattr(action, "fcurves") and action.fcurves is not None:
        try:
            return list(action.fcurves)
        except Exception:
            pass
    out = []  # Blender 4.4+/5.x layered actions
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out.extend(bag.fcurves)
    return out
