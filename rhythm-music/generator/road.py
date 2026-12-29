"""
"Road" style: notes ride a perspective highway toward the feet through
scenery zones that change every level.

Used by generate.py when a config has  "style": "road".
All art is drawn here procedurally (our own zones, props and layout).
"""
import math, random

import numpy as np
from PIL import Image, ImageDraw

g = None                    # the generate module (set by bind)
Z = {}                      # road-style state

HY, HIT, CX, RW = 640, 1290, 540, 420      # horizon y, hit-line y, centre x, road half-width at the hit line
DMAX = 14.0                                # farthest visible depth (road units)
TRAVEL = 2.1                               # horizon->hit time = lead_time * TRAVEL
LANE_U = (-0.5, 0.5)

# ───────────────────────────── zones ─────────────────────────────
# tier 0 = calm, 1 = busy, 2 = final level
ZONES = {
    "buttercup": dict(name="BUTTERCUP HILLS", tier=0, sky=("#62bdf7", "#dff4ff"), sun=("#fff3c4", 820, 380, 62),
                      far="hills", far_cols=("#9bd690", "#6cbc63"), ground=("#76c463", "#3f8f3b"),
                      road=("#cfae70", "#c09f62"), edge="#fff6dc", fog="#dff4ff",
                      props=("tree", "flower"), prop_cols=("#3f9b48", "#7a4a2a", "#ffd34d"), fx="petals", night=False),
    "palm": dict(name="PALM BEACH", tier=0, sky=("#ff8f6b", "#ffd98a"), sun=("#fff0b8", 540, 600, 120),
                 far="sea", far_cols=("#2f8fb5", "#57b5d6"), ground=("#f5d9a0", "#d6ad6a"),
                 road=("#b98252", "#a87446"), edge="#ffffff", fog="#ffd98a",
                 props=("palm",), prop_cols=("#2f7d4f", "#8a5a33", "#ffb35c"), fx="sparkle", night=False),
    "maple": dict(name="MAPLE ROAD", tier=0, sky=("#e8724a", "#ffd08f"), sun=("#fff1c9", 280, 470, 70),
                  far="mountains", far_cols=("#a35a40", "#7c3f2e"), ground=("#c06a2e", "#7a3b1a"),
                  road=("#8c6e5c", "#7c6150"), edge="#ffe0b0", fog="#ffd08f",
                  props=("tree",), prop_cols=("#ff8c2b", "#5a3420", "#e0561f"), fx="leaves", night=False),
    "frost": dict(name="FROSTBITE PINES", tier=0, sky=("#0d1838", "#3b5d90"), sun=("#eef6ff", 300, 360, 52),
                  far="snowpeaks", far_cols=("#2c4470", "#1f3358"), ground=("#e4edf7", "#a7bcd6"),
                  road=("#6f86a8", "#627a9c"), edge="#bfe9ff", fog="#3b5d90",
                  props=("pine",), prop_cols=("#1e5a4a", "#4a3226", "#ffffff"), fx="snow", night=True),
    "dune": dict(name="DUNE DRIFT", tier=0, sky=("#ffc65a", "#fff0c2"), sun=("#ffffff", 760, 330, 58),
                 far="dunes", far_cols=("#eab865", "#d49a45"), ground=("#f2c372", "#c98f3a"),
                 road=("#a8794a", "#9a6c40"), edge="#fff3d1", fog="#fff0c2",
                 props=("cactus",), prop_cols=("#3f9a5a", "#2b6e40", "#ff6fa0"), fx="dust", night=False),
    "neon": dict(name="NEON DISTRICT", tier=1, sky=("#12002b", "#5a1270"), sun=("synth", 540, 520, 160),
                 far="city", far_cols=("#1d0840", "#2b0d55"), ground=("#1f0942", "#07010f"),
                 road=("#24104c", "#1b0b3c"), edge="#ff3ea5", fog="#5a1270",
                 props=("neonpost",), prop_cols=("#2a1450", "#ff3ea5", "#3ef0ff"), fx="stars", night=True),
    "crystal": dict(name="CRYSTAL CAVERN", tier=1, sky=("#03161f", "#0b3d4f"), sun=None,
                    far="stalactites", far_cols=("#06222c", "#0a2f3c"), ground=("#0e3a48", "#04151b"),
                    road=("#145063", "#0f4152"), edge="#5ff6ff", fog="#0b3d4f",
                    props=("crystal",), prop_cols=("#5ff6ff", "#b07cff", "#e9fdff"), fx="sparkle", night=True),
    "gumdrop": dict(name="GUMDROP LANE", tier=1, sky=("#ffb0d8", "#fff0f8"), sun=("#ffffff", 760, 360, 48),
                    far="hills", far_cols=("#ff9ccc", "#c99cff"), ground=("#ffc6e2", "#ff94c8"),
                    road=("#b9a3e8", "#ab93de"), edge="#ff4fa0", fog="#fff0f8",
                    props=("lollipop", "gumdrop"), prop_cols=("#ff4fa0", "#5fd0ff", "#ffe35c"), fx="sprinkles", night=False),
    "magma": dict(name="MAGMA MILE", tier=2, sky=("#1f0303", "#a3260f"), sun=None,
                  far="volcano", far_cols=("#1c0606", "#2e0a07"), ground=("#3a0d07", "#140402"),
                  road=("#4a1f1a", "#3c1814"), edge="#ff6a1f", fog="#a3260f",
                  props=("spike",), prop_cols=("#1a0605", "#ff6a1f", "#ffd34d"), fx="embers", night=True),
    "space": dict(name="ZERO GRAVITY", tier=2, sky=("#04010d", "#1d0c45"), sun=("planet", 780, 330, 92),
                  far="craters", far_cols=("#2b2b40", "#3a3a55"), ground=("#34344a", "#121220"),
                  road=("#40405f", "#353550"), edge="#a08cff", fog="#1d0c45",
                  props=("asteroid",), prop_cols=("#6d6d8a", "#4a4a63", "#a08cff"), fx="warp", night=True),
    "storm": dict(name="STORM SUMMIT", tier=2, sky=("#141824", "#4a5170"), sun=None,
                  far="mountains", far_cols=("#262b3d", "#1c2030"), ground=("#2f3547", "#12151d"),
                  road=("#4a5268", "#3f465a"), edge="#ffe14d", fog="#4a5170",
                  props=("deadtree",), prop_cols=("#151822", "#2a2f40", "#ffe14d"), fx="rain", night=True),
}
WINTER = ("frost",)

DIFF_NAMES = ["EASY", "MEDIUM", "HARD", "EXPERT", "IMPOSSIBLE"]
TAGS = [
    ["EASY SO FAR", "TOO EASY?", "SMOOTH START", "NICE AND SLOW"],
    ["OK WAIT", "PICKING UP", "STILL EASY?", "STAY WITH IT"],
    ["MY TOES HURT", "WHO MADE THIS", "FOCUS UP", "TOE CRAMP INCOMING"],
    ["CALL A DOCTOR", "TOES ARE SCREAMING", "SEND HELP", "THIS IS ILLEGAL"],
    ["TOES ON FIRE", "GOODBYE TOES", "NOBODY PASSES THIS", "NO WAY"],
]


def bind(mod):
    global g
    g = mod


# ───────────────────────────── geometry ─────────────────────────────
def P(d):
    return 1.0 / (1.0 + max(d, -0.62))


def Y(d):
    return HY + (HIT - HY) * P(d)


def X(u, d):
    return CX + u * RW * P(d)


def quad(u0, u1, d0, d1):
    return [(X(u0, d0), Y(d0)), (X(u1, d0), Y(d0)), (X(u1, d1), Y(d1)), (X(u0, d1), Y(d1))]


def C(h):
    return g.rgb(h)


def fogged(col, fog, d):
    return g.mix(col, fog, g.clamp((d - 5.0) / 9.0) * 0.85)


# ───────────────────────────── init ─────────────────────────────
def pick_zones(cfg, n):
    if cfg.get("zones"):
        z = list(cfg["zones"])
        return (z * n)[:n]
    rng = random.Random(cfg["seed"] * 7 + 1)
    t0 = [k for k, v in ZONES.items() if v["tier"] == 0]
    t1 = [k for k, v in ZONES.items() if v["tier"] == 1]
    t2 = [k for k, v in ZONES.items() if v["tier"] == 2]
    xmas = cfg.get("theme") == "xmas" or "pd_song" in cfg and any(
        w in cfg.get("song_label", "").upper() for w in ("BELL", "CHRISTMAS", "DECK", "MERRY", "GOD REST", "CAROL"))
    first = ["frost"] if xmas else []
    rng.shuffle(t0); rng.shuffle(t1)
    early = first + [z for z in t0 if z not in first]
    order = early[:2] + [rng.choice([early[2], t1[0]])] + [t1[1] if t1[0] in early[:3] else t1[0]] + [rng.choice(t2)]
    if n <= len(order):
        return order[:n]
    return order + [rng.choice(list(ZONES)) for _ in range(n - len(order))]


def header_text(cfg):
    if cfg.get("header_title"):
        return cfg["header_title"], cfg.get("header_sub", "")
    s = cfg.get("song")
    if s and s.get("title"):
        return s["title"].upper(), s.get("artist", "").upper()
    lab = cfg.get("song_label", "")
    if " - " in lab:
        a, b = lab.split(" - ", 1)
        return b, a
    if lab:
        return lab, "PUBLIC DOMAIN CLASSIC" if "pd_song" in cfg else ""
    return cfg.get("hook_title", "CURL YOUR TOES"), "ORIGINAL BEAT"


def init(cfg, segs, intro, notes, outro_start, total):
    G = g.G
    g.FOOT_Y, g.FLOOR_Y = 1555, 1770
    n = len(segs)
    keys = pick_zones(cfg, n)
    Z["zones"] = [ZONES[k] for k in keys]
    Z["bgs"] = [make_bg(z, cfg["seed"] + i) for i, z in enumerate(Z["zones"])]
    rng = random.Random(cfg["seed"] * 11)
    Z["tags"] = [rng.choice(TAGS[min(s["lv"]["difficulty"], 4)]) for s in segs]
    Z["title"], Z["sub"] = header_text(cfg)
    Z["word"] = cfg.get("counter_word", "CURLS")
    # per-level road speed (units / s), cumulative distance S(t)
    Z["v"] = [DMAX / (s["lv"]["lead_time"] * TRAVEL) for s in segs]
    ts = np.arange(0, total + 1.0, 0.01)
    v = np.full_like(ts, Z["v"][0])
    for i, s in enumerate(segs):
        v[ts >= s["start"]] = Z["v"][i]
    Z["ts"], Z["S"] = ts, np.concatenate([[0.0], np.cumsum(v[:-1] * 0.01)])
    for nt in notes:
        nt["v"] = DMAX / ((g.HIT_Y - g.SPAWN_Y) / nt["speed"] * TRAVEL)
    # roadside props: world position s, side, lateral u, kind index, jitter
    props = []
    S_end = Z["S"][-1] + DMAX + 2
    k = 0
    s = -2.0
    while s < S_end:
        for side in (-1, 1):
            r = random.Random(cfg["seed"] * 101 + k * 2 + (side > 0))
            props.append(dict(s=s + r.uniform(-0.25, 0.25), u=side * r.uniform(1.35, 2.1), side=side,
                              kind=r.random(), j=r.random(), j2=r.random()))
        s += 1.25
        k += 1
    tk = np.interp([p["s"] for p in props], Z["S"], ts)
    for p, t_ in zip(props, tk):
        zi = 0
        for i, sg in enumerate(segs):
            if t_ >= sg["start"]:
                zi = i
        p["z"] = zi
    Z["props"] = props
    Z["prop_s"] = np.array([p["s"] for p in props])
    r = random.Random(cfg["seed"] * 13)
    Z["fx"] = [dict(x=r.uniform(0, 1080), y=r.uniform(0, 1920), v=r.uniform(0.6, 1.4), s=r.uniform(0.6, 1.4),
                    ph=r.uniform(0, 6.28)) for _ in range(70)]


def S_at(t):
    return float(np.interp(t, Z["ts"], Z["S"]))


# ───────────────────────────── backgrounds ─────────────────────────────
def make_bg(z, seed):
    W, H = g.W, g.H
    rng = random.Random(seed)
    arr = np.zeros((H, W, 3), dtype=np.float32)
    a, b = np.array(C(z["sky"][0])), np.array(C(z["sky"][1]))
    k = np.linspace(0, 1, HY)[:, None] ** 1.2
    arr[:HY] = (a * (1 - k) + b * k)[:, None, :]
    ga, gb = np.array(C(z["ground"][0])), np.array(C(z["ground"][1]))
    k = np.linspace(0, 1, H - HY)[:, None] ** 0.7
    arr[HY:] = (ga * (1 - k) + gb * k)[:, None, :]
    img = Image.fromarray(arr.astype(np.uint8)).convert("RGBA")
    d = ImageDraw.Draw(img)
    fog = C(z["fog"])
    if z["night"]:
        for _ in range(140):
            x, y = rng.uniform(0, W), rng.uniform(0, HY - 30)
            s = rng.choice([2, 2, 3, 4])
            d.rectangle([x, y, x + s, y + s], fill=g.mix((255, 255, 255), C(z["sky"][1]), y / HY * 0.7))
    sun = z["sun"]
    if sun:
        kind, sx, sy, sr = sun
        if kind == "synth":
            for yy in range(int(sy - sr), int(min(sy + sr, HY))):
                dy = yy - sy
                w = math.sqrt(max(0.0, sr * sr - dy * dy))
                if dy > 0 and ((yy - sy) // 14) % 2 == 1:
                    continue
                d.line([sx - w, yy, sx + w, yy], fill=g.mix(C("#ffd34d"), C("#ff3ea5"), (yy - sy + sr) / (2 * sr)))
        elif kind == "planet":
            for rr in range(int(sr * 2.2), int(sr), -6):
                d.ellipse([sx - rr, sy - rr, sx + rr, sy + rr], fill=g.mix(C(z["sky"][1]), C("#a08cff"), 0.08 * (sr * 2.2 - rr) / sr))
            d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=C("#ff9b6b"))
            for i in range(5):
                yy = sy - sr + (i + 0.5) * 2 * sr / 5
                hw = math.sqrt(max(0, sr * sr - (yy - sy) ** 2))
                d.line([sx - hw, yy, sx + hw, yy], fill=C("#e0704a"), width=8)
            d.arc([sx - sr * 1.9, sy - sr * 0.45, sx + sr * 1.9, sy + sr * 0.45], -10, 190, fill=C("#ffe0b0"), width=10)
        else:
            col = C(kind)
            for rr in range(int(sr * 2.6), int(sr), -8):
                k = (sr * 2.6 - rr) / (sr * 1.6)
                d.ellipse([sx - rr, sy - rr, sx + rr, sy + rr], fill=g.mix(tuple(int(v) for v in arr[int(min(HY - 1, max(0, sy)))][0]), col, 0.1 * k))
            d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=col)
    draw_far(d, z, rng)
    # ground haze at the horizon
    for i in range(40):
        d.line([0, HY + i, W, HY + i], fill=g.mix(fog, C(z["ground"][0]), i / 40))
    if z["far"] == "city":                                  # neon floor grid
        for u in np.linspace(-9, 9, 19):
            d.line([X(u * 0.6, DMAX), Y(DMAX), X(u * 0.6, -0.6), Y(-0.6)], fill=C("#5a1a8a"), width=2)
    # road base (static); tiles scroll on top each frame
    d.polygon(quad(-1, 1, DMAX, -0.62), fill=C(z["road"][1]))
    return img


def ridge(d, rng, base, amp, step, col, sharp=False, caps=None):
    W = g.W
    pts = [(0, HY + 2)]
    x = -20
    y = base
    while x < W + 60:
        y = base - rng.uniform(0.2, 1.0) * amp
        if sharp:
            pts.append((x, y))
            if caps:
                d.polygon([(x - 26, y + 34), (x, y), (x + 26, y + 34)], fill=caps)
            pts.append((x + step / 2, base - rng.uniform(0, 0.25) * amp))
        else:
            pts.append((x, y))
        x += step
    pts += [(W, HY + 2)]
    if sharp:
        d.polygon(pts, fill=col)
        if caps:
            for i in range(1, len(pts) - 1, 2):
                px, py = pts[i]
                d.polygon([(px - 30, py + 40), (px, py), (px + 30, py + 40), (px + 12, py + 30), (px - 10, py + 42)], fill=caps)
    else:
        # smooth: cosine interpolation between control points
        xs = [p[0] for p in pts[1:-1]]
        ys = [p[1] for p in pts[1:-1]]
        sm = [(0, HY + 2)]
        for i in range(len(xs) - 1):
            for k in range(0, 21):
                f = k / 20
                f2 = (1 - math.cos(f * math.pi)) / 2
                sm.append((xs[i] + (xs[i + 1] - xs[i]) * f, ys[i] + (ys[i + 1] - ys[i]) * f2))
        sm.append((W, HY + 2))
        d.polygon(sm, fill=col)


def draw_far(d, z, rng):
    W = g.W
    c0, c1 = C(z["far_cols"][0]), C(z["far_cols"][1])
    f = z["far"]
    if f in ("hills", "dunes"):
        ridge(d, rng, HY - 40, 150, 240, c0)
        ridge(d, rng, HY + 2, 90, 200, c1)
    elif f in ("mountains", "snowpeaks"):
        caps = (240, 246, 255) if f == "snowpeaks" else None
        ridge(d, rng, HY - 30, 260, 210, c0, sharp=True, caps=caps)
        ridge(d, rng, HY + 2, 140, 170, c1, sharp=True)
    elif f == "sea":
        d.rectangle([0, HY - 70, W, HY + 2], fill=c0)
        for i in range(18):
            y = HY - 66 + i * 4
            x = rng.uniform(0, W)
            d.line([x, y, x + rng.uniform(40, 160), y], fill=c1, width=2)
        ridge(d, rng, HY - 60, 40, 300, g.mix(c0, (40, 60, 90), 0.4))
    elif f == "city":
        x = -10
        while x < W:
            w = rng.randint(50, 120)
            h = rng.randint(90, 330)
            d.rectangle([x, HY - h, x + w, HY + 2], fill=c0, outline=c1, width=3)
            for wy in range(int(HY - h + 14), HY - 10, 22):
                for wx in range(x + 10, x + w - 10, 18):
                    if rng.random() < 0.35:
                        d.rectangle([wx, wy, wx + 8, wy + 10], fill=rng.choice([C("#ff3ea5"), C("#3ef0ff"), C("#ffd34d")]))
            x += w + rng.randint(4, 20)
    elif f == "stalactites":
        x = -20
        while x < W + 20:
            w = rng.randint(40, 110)
            h = rng.randint(80, 300)
            d.polygon([(x, 0), (x + w, 0), (x + w / 2, h)], fill=c0)
            x += w * 0.7
        ridge(d, rng, HY + 2, 160, 120, c1, sharp=True)
        for _ in range(26):
            x, y = rng.uniform(0, W), rng.uniform(HY - 140, HY - 10)
            s = rng.uniform(10, 26)
            d.polygon([(x, y - s * 2), (x + s * 0.5, y), (x, y + s * 0.3), (x - s * 0.5, y)],
                      fill=g.mix(C("#5ff6ff"), C("#b07cff"), rng.random()))
    elif f == "volcano":
        d.polygon([(120, HY + 2), (430, HY - 330), (650, HY - 330), (960, HY + 2)], fill=c0)
        d.polygon([(430, HY - 330), (650, HY - 330), (600, HY - 300), (540, HY - 318), (480, HY - 296)], fill=C("#ff6a1f"))
        for i in range(5):
            x0 = rng.uniform(450, 630)
            pts = [(x0, HY - 320)]
            for k in range(6):
                pts.append((pts[-1][0] + rng.uniform(-40, 40), pts[-1][1] + 55))
            d.line(pts, fill=C("#ff6a1f"), width=6)
        ridge(d, rng, HY + 2, 90, 180, c1, sharp=True)
    elif f == "craters":
        ridge(d, rng, HY + 2, 60, 260, c1)
        for _ in range(8):
            x = rng.uniform(0, W)
            w = rng.uniform(60, 160)
            d.ellipse([x - w, HY - 16, x + w, HY + 10], fill=c0)


# ───────────────────────────── props ─────────────────────────────
def draw_prop(d, z, p, x, y, s, fog_k):
    """s = pixels per road unit at this depth."""
    c0, c1, c2 = (g.mix(C(c), C(z["fog"]), fog_k) for c in z["prop_cols"])
    kinds = z["props"]
    kind = kinds[int(p["kind"] * len(kinds)) % len(kinds)]
    j = p["j"]
    if kind == "tree":
        h = s * (0.9 + 0.5 * j)
        tw = s * 0.08
        d.rectangle([x - tw, y - h * 0.45, x + tw, y], fill=c1)
        r = h * 0.32
        for dx, dy, rr in ((0, -h * 0.72, 1.0), (-r * 0.6, -h * 0.55, 0.75), (r * 0.6, -h * 0.55, 0.75)):
            d.ellipse([x + dx - r * rr, y + dy - r * rr, x + dx + r * rr, y + dy + r * rr], fill=c0)
        d.ellipse([x - r * 0.5, y - h * 0.9, x - r * 0.05, y - h * 0.78], fill=g.mix(c0, (255, 255, 255), 0.25))
    elif kind == "flower":
        h = s * 0.25
        d.line([x, y, x, y - h], fill=C("#2f7a36"), width=max(1, int(s * 0.02)))
        r = s * 0.06
        for a in range(5):
            ang = a * 1.2566 + j
            d.ellipse([x + math.cos(ang) * r - r, y - h + math.sin(ang) * r - r,
                       x + math.cos(ang) * r + r, y - h + math.sin(ang) * r + r], fill=g.mix(c2, (255, 255, 255), j * 0.6))
        d.ellipse([x - r * 0.7, y - h - r * 0.7, x + r * 0.7, y - h + r * 0.7], fill=C("#ff8a3d"))
    elif kind == "palm":
        h = s * (1.1 + 0.4 * j)
        lean = (1 if p["side"] < 0 else -1) * s * 0.15
        pts = [(x + lean * (k / 6) ** 2, y - h * k / 6) for k in range(7)]
        d.line(pts, fill=c1, width=max(2, int(s * 0.07)))
        tx, ty = pts[-1]
        for a in range(7):
            ang = -math.pi / 2 + (a - 3) * 0.55
            fx, fy = tx + math.cos(ang) * s * 0.5, ty + math.sin(ang) * s * 0.35 + s * 0.18
            d.line([tx, ty, (tx + fx) / 2, min(ty, fy) - s * 0.08, fx, fy], fill=c0, width=max(2, int(s * 0.06)), joint="curve")
        d.ellipse([tx - s * 0.06, ty - s * 0.02, tx + s * 0.06, ty + s * 0.1], fill=c2)
    elif kind == "pine":
        h = s * (1.0 + 0.6 * j)
        d.rectangle([x - s * 0.05, y - h * 0.2, x + s * 0.05, y], fill=c1)
        for k in range(3):
            yb = y - h * (0.15 + 0.27 * k)
            w = s * (0.42 - 0.1 * k)
            d.polygon([(x - w, yb), (x + w, yb), (x, yb - h * 0.42)], fill=c0)
            d.polygon([(x - w * 0.45, yb - h * 0.24), (x + w * 0.45, yb - h * 0.24), (x, yb - h * 0.42)], fill=c2)
    elif kind == "cactus":
        h = s * (0.7 + 0.4 * j)
        w = s * 0.11
        d.rounded_rectangle([x - w, y - h, x + w, y], int(w), fill=c0)
        for side, hh in ((-1, 0.55), (1, 0.4)):
            ax = x + side * w * 2.6
            d.rounded_rectangle([min(x, ax), y - h * hh, max(x, ax), y - h * hh + w * 1.4], int(w * 0.6), fill=c0)
            d.rounded_rectangle([ax - w * 0.8, y - h * hh - h * 0.3, ax + w * 0.8, y - h * hh + w * 1.4], int(w * 0.8), fill=c0)
        if j > 0.6:
            d.ellipse([x - w * 0.8, y - h - w * 0.6, x + w * 0.8, y - h + w * 0.6], fill=c2)
    elif kind == "neonpost":
        h = s * 1.3
        d.rectangle([x - s * 0.04, y - h, x + s * 0.04, y], fill=c0)
        col = c1 if j < 0.5 else c2
        for gw, a in ((s * 0.16, 0.25), (s * 0.1, 0.5), (s * 0.05, 1.0)):
            d.rounded_rectangle([x - gw, y - h * 0.98, x + gw, y - h * 0.55], int(gw), fill=g.mix(C(z["sky"][1]), col, a))
    elif kind == "crystal":
        h = s * (0.6 + 0.7 * j)
        col = c0 if j < 0.5 else c1
        for k, (dx, hh, w) in enumerate(((0, 1.0, 0.16), (-0.18, 0.6, 0.11), (0.17, 0.7, 0.1))):
            cx = x + dx * s
            top = y - h * hh
            d.polygon([(cx - w * s, y), (cx - w * s, top + w * s), (cx, top), (cx + w * s, top + w * s), (cx + w * s, y)],
                      fill=g.mix(col, (0, 0, 0), 0.15 * k))
            d.polygon([(cx, top), (cx + w * s, top + w * s), (cx + w * s, y), (cx, y)], fill=g.mix(col, (255, 255, 255), 0.35))
    elif kind == "lollipop":
        h = s * (0.9 + 0.4 * j)
        d.line([x, y, x, y - h], fill=(255, 255, 255), width=max(2, int(s * 0.04)))
        r = s * 0.24
        col = c0 if j < 0.5 else c1
        d.ellipse([x - r, y - h - r, x + r, y - h + r], fill=col)
        for k in range(3):
            rr = r * (0.75 - 0.25 * k)
            d.arc([x - rr, y - h - rr, x + rr, y - h + rr], 20 + 60 * k, 220 + 60 * k, fill=(255, 255, 255), width=max(1, int(s * 0.03)))
    elif kind == "gumdrop":
        r = s * (0.2 + 0.1 * j)
        col = [c0, c1, c2][int(j * 3) % 3]
        d.chord([x - r, y - r * 2, x + r, y + r * 0.2], 180, 360, fill=col)
        d.rectangle([x - r, y - r * 0.9, x + r, y], fill=col)
        d.ellipse([x - r * 0.5, y - r * 1.6, x - r * 0.1, y - r * 1.2], fill=(255, 255, 255))
    elif kind == "spike":
        h = s * (0.6 + 0.8 * j)
        w = s * 0.28
        d.polygon([(x - w, y), (x - w * 0.2, y - h), (x + w * 0.3, y - h * 0.7), (x + w, y)], fill=c0)
        d.line([x - w * 0.3, y, x - w * 0.15, y - h * 0.5, x + w * 0.1, y - h * 0.75], fill=c1, width=max(2, int(s * 0.03)))
    elif kind == "asteroid":
        r = s * (0.18 + 0.2 * j)
        cy = y - s * (0.6 + 0.8 * p["j2"]) + math.sin(p["s"] * 3) * s * 0.1
        d.ellipse([x - r, cy - r, x + r, cy + r], fill=c0)
        d.ellipse([x - r * 0.4, cy - r * 0.5, x + r * 0.1, cy], fill=c1)
        d.ellipse([x + r * 0.2, cy + r * 0.1, x + r * 0.55, cy + r * 0.45], fill=c1)
    elif kind == "deadtree":
        h = s * (0.9 + 0.5 * j)
        d.line([x, y, x, y - h], fill=c0, width=max(2, int(s * 0.07)))
        for k in range(4):
            yb = y - h * (0.4 + 0.15 * k)
            sd = 1 if k % 2 else -1
            d.line([x, yb, x + sd * s * 0.3, yb - s * 0.25], fill=c0, width=max(1, int(s * 0.04)))


# ───────────────────────────── frame ─────────────────────────────
def lane_note_poly(lane, d0, d1, inset=0.06):
    u = LANE_U[lane]
    return quad(u - 0.5 + inset, u + 0.5 - inset, d0, d1)


def panel(img, box, fill, outline, width=6, radius=26):
    l, t, r, b = [int(v) for v in box]
    lay = Image.new("RGBA", (r - l, b - t), (0, 0, 0, 0))
    ImageDraw.Draw(lay).rounded_rectangle([0, 0, r - l - 1, b - t - 1], radius, fill=fill, outline=outline, width=width)
    img.alpha_composite(lay, dest=(l, t))


def render_frame(fi):
    G = g.G
    cfg = G["cfg"]
    W, H = g.W, g.H
    t = fi / cfg["fps"]
    seg = g.seg_at(t)
    li = seg["idx"]
    in_intro = t < G["intro"]["end"]
    in_outro = t >= G["outro"]
    z = Z["zones"][li]
    img = Z["bgs"][li].copy()
    blend = 1.0
    if li > 0 and t - seg["start"] < 0.5:
        blend = (t - seg["start"]) / 0.5
        img = Image.blend(Z["bgs"][li - 1], img, blend)
        zp = Z["zones"][li - 1]
    d = ImageDraw.Draw(img)
    def zc(key, idx=None):                       # zone colour, cross-faded at level changes
        a = z[key] if idx is None else z[key][idx]
        if blend >= 1.0:
            return C(a)
        b = zp[key] if idx is None else zp[key][idx]
        return g.mix(C(b), C(a), blend)
    fog = zc("fog")
    ph = g.beat_phase(t)
    pulse = math.exp(-ph * 6) if not in_outro else 0.0
    S = S_at(t)
    lane_cols = G["lane_cols"]
    curls = [g.curl_amount(0, t), g.curl_amount(1, t)]

    # sky effects
    if z["name"] == "STORM SUMMIT":
        k = int(np.searchsorted(G["grid"], t, side="right"))
        if k % 8 == 0 and ph < 0.25:
            rr = random.Random(k)
            x0 = rr.uniform(150, 930)
            pts = [(x0, 0)]
            while pts[-1][1] < HY - 60:
                pts.append((pts[-1][0] + rr.uniform(-50, 50), pts[-1][1] + rr.uniform(50, 90)))
            d.line(pts, fill=(255, 250, 210), width=7)
            d.line(pts, fill=(255, 255, 255), width=3)

    # road tiles (alternating bands, scroll with S)
    ra, rb = zc("road", 0), zc("road", 1)
    k0 = math.floor(S)
    for k in range(int(DMAX) + 2, -2, -1):
        w0 = k0 + k
        if w0 % 2:
            continue
        da, db = w0 - S, w0 + 1 - S
        if db < -0.62 or da > DMAX:
            continue
        da, db = max(da, -0.62), min(db, DMAX)
        d.polygon(quad(-1, 1, da, db), fill=fogged(ra, fog, (da + db) / 2))
    # cross seams + lane divider + edges
    for k in range(int(DMAX) + 2, -2, -1):
        dd = k0 + k - S
        if -0.62 < dd < DMAX:
            d.line([X(-1, dd), Y(dd), X(1, dd), Y(dd)], fill=fogged(g.mix(rb, (0, 0, 0), 0.18), fog, dd), width=max(1, int(4 * P(dd))))
    d.line([X(0, DMAX), Y(DMAX), X(0, -0.62), Y(-0.62)], fill=g.mix(rb, (0, 0, 0), 0.3), width=5)
    edge = zc("edge")
    for u in (-1, 1):
        for wdt, a in ((26, 0.25), (14, 0.55), (6, 1.0)):
            col = g.mix(fog, edge, a * (0.75 + 0.25 * pulse))
            d.line([X(u, DMAX), Y(DMAX), X(u, -0.62), Y(-0.62)], fill=col, width=wdt)

    # lane glow when pressed
    if max(curls) > 0.01:
        lay = Image.new("RGBA", (W, H - HY), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        for lane in (0, 1):
            if curls[lane] > 0.01:
                col = lane_cols[lane]
                for k in range(8):
                    d0, d1 = k * 0.9, (k + 1) * 0.9
                    a = int(110 * curls[lane] * (1 - k / 8) ** 2)
                    pts = [(x, y - HY) for x, y in lane_note_poly(lane, d0, d1, 0.0)]
                    ld.polygon(pts, fill=col + (a,))
        img.alpha_composite(lay, dest=(0, HY))

    # props (far -> near)
    i0 = int(np.searchsorted(Z["prop_s"], S - 0.8))
    i1 = int(np.searchsorted(Z["prop_s"], S + DMAX))
    for p in reversed(Z["props"][i0:i1]):
        dd = p["s"] - S
        if dd <= -0.6:
            continue
        x, y = X(p["u"], dd), Y(dd)
        s = RW * P(dd)
        if x < -s * 1.5 or x > W + s * 1.5:
            continue
        draw_prop(d, Z["zones"][p["z"]], p, x, y, s, g.clamp((dd - 5.0) / 9.0) * 0.8)

    # hit pads
    for lane in (0, 1):
        col = lane_cols[lane]
        c = curls[lane]
        pts = lane_note_poly(lane, -0.15 - 0.03 * c, 0.15 + 0.03 * c, 0.03)
        d.polygon(pts, fill=g.mix(rb, col, 0.15 + 0.55 * c))
        d.line(pts + [pts[0]], fill=col, width=8, joint="curve")
        d.line(pts + [pts[0]], fill=g.mix(col, (255, 255, 255), 0.5), width=2)

    # notes (far -> near)
    nt = G["note_t"]
    j0 = max(0, int(np.searchsorted(nt, t - 3.0)))
    j1 = int(np.searchsorted(nt, t + 4.0))
    vis = []
    for n in G["notes"][j0:j1]:
        dt = n["t"] - t
        dd = dt * n["v"]
        de = (dt + n["dur"]) * n["v"]
        if de < -0.02 * n["v"] or (n["dur"] == 0 and dt < -0.02) or dd > DMAX:
            continue
        vis.append((dd, n, de))
    vis.sort(key=lambda a: -a[0])
    pairs = {}
    for dd, n, de in vis:
        col = lane_cols[n["lane"]]
        if n["dur"] > 0:
            dh = max(dd, 0.0)
            de_c = min(de, DMAX)
            if de_c > dh:
                d.polygon(lane_note_poly(n["lane"], dh, de_c, 0.17), fill=fogged(g.mix(col, (0, 0, 0), 0.3), fog, (dh + de_c) / 2))
                d.polygon(lane_note_poly(n["lane"], dh, de_c, 0.3), fill=fogged(g.mix(col, (255, 255, 255), 0.15), fog, (dh + de_c) / 2))
            dd = dh
        a, b = dd - 0.11, dd + 0.11
        top = lane_note_poly(n["lane"], a, b, 0.08)
        thick = 26 * P(a)
        front = [top[0], top[1], (top[1][0], top[1][1] + thick), (top[0][0], top[0][1] + thick)]
        cf = fogged(col, fog, dd)
        d.polygon(front, fill=g.mix(cf, (0, 0, 0), 0.4))
        d.polygon(top, fill=cf)
        inner = lane_note_poly(n["lane"], a + 0.04, b - 0.04, 0.17)
        d.line(inner + [inner[0]], fill=g.mix(cf, (255, 255, 255), 0.55), width=max(1, int(5 * P(dd))))
        if n.get("pair"):
            pairs.setdefault(round(n["t"], 3), dd)
    for key, dd in pairs.items():
        y = Y(dd) + 13 * P(dd)
        d.line([X(-0.5 + 0.42, dd), y, X(0.5 - 0.42, dd), y], fill=(255, 255, 255), width=max(2, int(10 * P(dd))))

    # hit ripples + sparks
    p0 = max(0, int(np.searchsorted(nt, t - 0.5)))
    p1 = int(np.searchsorted(nt, t + 1e-6))
    for n in G["notes"][p0:p1]:
        age = t - n["t"]
        col = lane_cols[n["lane"]]
        x = X(LANE_U[n["lane"]], 0)
        for k in range(2):
            ag = age - k * 0.08
            if 0 <= ag < 0.42:
                rx = 70 + 520 * ag
                ry = rx * 0.32
                wdt = max(1, int(9 * (1 - ag / 0.42)))
                d.ellipse([x - rx, HIT - ry, x + rx, HIT + ry], outline=g.mix(col, (255, 255, 255), 0.4 + 0.3 * k), width=wdt)
        rng = random.Random(int(n["t"] * 1000) + n["lane"])
        for q in range(10):
            ang = rng.uniform(math.pi * 1.1, math.pi * 1.9)
            sp = rng.uniform(300, 850)
            px = x + rng.uniform(-90, 90) + math.cos(ang) * sp * age
            py = HIT + math.sin(ang) * sp * age + 900 * age * age
            sz = 10 * (1 - age / 0.5)
            if sz > 0:
                d.rectangle([px - sz, py - sz, px + sz, py + sz], fill=(255, 255, 255) if q % 3 == 0 else col)

    # weather / particles (screen space)
    draw_fx(d, z, t, pulse)

    # feet (legs run off the bottom)
    for lane in (0, 1):
        g.draw_foot(d, g.LANE_X[lane], lane, curls[lane], lane_cols[lane], t, leg_to=H + 30)
    if seg["lv"]["difficulty"] >= 4 and not in_intro:              # feet on fire in the last level
        for lane in (0, 1):
            for q in range(14):
                r = random.Random(q * 31 + lane)
                life = (t * r.uniform(0.9, 1.5) + r.random()) % 1.0
                fx = g.LANE_X[lane] + r.uniform(-120, 120) + math.sin(t * 5 + q) * 12
                fy = g.FOOT_Y - 120 - life * 260
                sz = 14 * (1 - life)
                d.rectangle([fx - sz, fy - sz, fx + sz, fy + sz], fill=g.mix((255, 220, 80), (255, 60, 20), life))

    # step counter between the feet
    count = int(np.searchsorted(nt, t + 1e-6))
    pop = 1 + 0.25 * math.exp(-(t - nt[count - 1]) * 14) if count else 1.0
    g.text_c(img, d, str(count), W // 2, 1560, 78 * pop, (255, 230, 90), 6, (10, 5, 15))
    g.text_c(img, d, Z["word"], W // 2, 1622, 30, (255, 255, 255), 4, (10, 5, 15))

    draw_header(img, d, t, seg, li, in_intro, in_outro, pulse)
    draw_overlays(img, d, t, seg, li, in_intro, in_outro, count)
    return img.convert("RGB").tobytes()


def draw_fx(d, z, t, pulse):
    W, H = g.W, g.H
    fx = z["fx"]
    for k, p in enumerate(Z["fx"]):
        if fx == "snow":
            x = (p["x"] + math.sin(t * p["v"] + p["ph"]) * 30) % W
            y = (p["y"] + t * 120 * p["v"]) % H
            r = 5 * p["s"]
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255))
        elif fx == "rain":
            x = (p["x"] - t * 200) % W
            y = (p["y"] + t * 1500 * p["v"]) % H
            d.line([x, y, x - 8, y + 40 * p["s"]], fill=(170, 185, 220), width=2)
        elif fx == "embers":
            x = (p["x"] + math.sin(t * 2 * p["v"] + p["ph"]) * 40) % W
            y = (p["y"] - t * 220 * p["v"]) % H
            r = 4 * p["s"]
            d.rectangle([x - r, y - r, x + r, y + r], fill=(255, int(120 + 100 * p["s"] / 1.4), 40))
        elif fx in ("petals", "leaves", "sprinkles"):
            if k > 40:
                continue
            x = (p["x"] + t * 60 * p["v"] + math.sin(t * 2 + p["ph"]) * 40) % W
            y = (p["y"] + t * 140 * p["v"]) % H
            r = 7 * p["s"]
            col = {"petals": (255, 214, 232), "leaves": (255, 140, 50) if k % 2 else (230, 90, 40),
                   "sprinkles": [(255, 80, 160), (80, 210, 255), (255, 227, 92), (140, 255, 160)][k % 4]}[fx]
            a = t * 3 + p["ph"]
            d.polygon([(x + math.cos(a) * r, y + math.sin(a) * r * 0.5), (x + math.cos(a + 2.1) * r * 0.6, y + math.sin(a + 2.1) * r),
                       (x + math.cos(a + 3.14) * r, y + math.sin(a + 3.14) * r * 0.5), (x + math.cos(a + 4.2) * r * 0.6, y + math.sin(a + 4.2) * r)], fill=col)
        elif fx == "dust":
            if k > 30:
                continue
            x = (p["x"] + t * 260 * p["v"]) % W
            y = HY - 40 + (p["y"] % 500)
            d.line([x, y, x + 40 * p["s"], y], fill=(255, 236, 196), width=2)
        elif fx in ("sparkle", "stars"):
            if k > 35:
                continue
            tw = (math.sin(t * 4 * p["v"] + p["ph"]) + 1) / 2
            x, y = p["x"], HY * 0.1 + (p["y"] % (HY * 0.85))
            r = (3 + 7 * tw) * p["s"]
            col = (255, 255, 255)
            d.polygon([(x, y - r * 2), (x + r * 0.45, y), (x, y + r * 2), (x - r * 0.45, y)], fill=col)
            d.polygon([(x - r * 2, y), (x, y - r * 0.45), (x + r * 2, y), (x, y + r * 0.45)], fill=col)
        elif fx == "warp":
            ang = p["ph"]
            dist = ((p["y"] / H) + t * 0.5 * p["v"]) % 1.0
            r0 = 30 + dist ** 2 * 900
            x0, y0 = CX + math.cos(ang) * r0, HY - 40 + math.sin(ang) * r0 * 0.6
            if y0 > HY + 40:
                continue
            ln = 10 + dist * 60
            d.line([x0, y0, x0 + math.cos(ang) * ln, y0 + math.sin(ang) * ln * 0.6], fill=(220, 215, 255), width=2)


def draw_header(img, d, t, seg, li, in_intro, in_outro, pulse):
    G = g.G
    W = g.W
    white, ink = (255, 255, 255), (10, 5, 15)
    yellow = (255, 211, 74)
    g.text_c(img, d, Z["title"], W // 2, 92, 86, white, 8, ink)
    if Z["sub"]:
        g.text_c(img, d, Z["sub"], W // 2, 152, 34, (235, 235, 245), 5, ink)
    # progress bar with a tick per level
    x0, x1, y = 130, 950, 208
    t0, t1 = G["intro"]["end"], G["outro"]
    f = g.clamp((t - t0) / (t1 - t0))
    d.rounded_rectangle([x0 - 4, y - 14, x1 + 4, y + 14], 14, fill=ink)
    d.rounded_rectangle([x0, y - 10, x1, y + 10], 10, fill=(60, 55, 80))
    if f > 0.01:
        cl, cr = G["lane_cols"]
        steps = 24
        fx = x0 + (x1 - x0) * f
        for k in range(steps):
            a, b = x0 + (fx - x0) * k / steps, x0 + (fx - x0) * (k + 1) / steps
            d.rectangle([a, y - 10, b + 1, y + 10], fill=g.mix(cl, cr, k / steps))
    for s in G["segs"][1:]:
        xs = x0 + (x1 - x0) * (s["start"] - t0) / (t1 - t0)
        d.rectangle([xs - 3, y - 16, xs + 3, y + 16], fill=white)
    fx = x0 + (x1 - x0) * f
    r = 17 * (1 + 0.15 * pulse)
    d.ellipse([fx - r, y - r, fx + r, y + r], fill=white, outline=ink, width=4)
    # level + difficulty dots
    diff = min(seg["lv"]["difficulty"], 4)
    lvl = f"LEVEL {li + 1}  {DIFF_NAMES[diff]}" if not in_intro else "GET READY"
    lc = g.mix((255, 120, 120), yellow, 1 - diff / 4) if not in_intro else white
    g.text_c(img, d, lvl, W // 2 - 70, 262, 38, lc, 5, ink)
    fnt = g.font(38)
    tw = d.textlength(lvl, font=fnt)
    dx = W // 2 - 70 + tw / 2 + 30
    for k in range(5):
        cx = dx + k * 30
        on = k <= diff and not in_intro
        d.ellipse([cx - 10, 252, cx + 10, 272], fill=lc if on else (60, 55, 80), outline=ink, width=3)
    # zone name, then tagline
    if not in_intro and not in_outro:
        dt = t - seg["start"]
        txt = Z["zones"][li]["name"] if dt < 2.6 else Z["tags"][li]
        col = g.rgb(Z["zones"][li]["edge"]) if dt < 2.6 else white
        sc = g.ease_out_back(g.clamp((dt if dt < 2.6 else dt - 2.6) / 0.3))
        g.text_c(img, d, txt, W // 2, 322, 50 * max(0.3, sc), col, 6, ink)


def draw_overlays(img, d, t, seg, li, in_intro, in_outro, count):
    G = g.G
    cfg = G["cfg"]
    W = g.W
    white, ink, yellow = (255, 255, 255), (10, 5, 15), (255, 211, 74)
    cl, cr = G["lane_cols"]
    if in_intro:
        ib = G["intro"]["bt"]
        k = max(0, int(np.searchsorted(ib, t, side="right")) - 1)
        lt = g.beat_phase(t) if t >= ib[0] else 0.0
        panel(img, (110, 380, 970, 610), (12, 8, 24, 215), cl + (255,))
        g.text_c(img, d, cfg.get("hook_title", "CURL YOUR TOES"), W // 2, 440, 70, white, 6, ink)
        g.text_c(img, d, "ON EVERY BEAT", W // 2, 510, 58, yellow, 6, ink)
        g.text_c(img, d, "COMMENT YOUR SCORE", W // 2, 572, 36, cr, 4, ink)
        num = ["3", "2", "1", "GO!"][min(k, 3)]
        sc = g.ease_out_back(g.clamp(lt / 0.35))
        g.text_c(img, d, num, W // 2, 860, 230 * max(0.2, sc), white, 12, ink)
    elif not in_outro:
        dt = t - seg["start"]
        if li > 0 and dt < 1.3:
            sc = g.ease_out_back(g.clamp(dt / 0.3))
            a = 1.0 if dt < 0.9 else 1 - (dt - 0.9) / 0.4
            g.text_c(img, d, "SPEED UP!", W // 2, 470, 110 * max(0.1, sc), white, 9, ink, a)
            g.text_c(img, d, f"LEVEL {li + 1}", W // 2, 575, 64 * max(0.1, sc), yellow, 7, ink, a)
    else:
        dt = t - G["outro"]
        sc = g.ease_out_back(g.clamp(dt / 0.35))
        total = len(G["notes"])
        if sc > 0.05:
            panel(img, (90, 390, 990, 820), (12, 8, 24, int(225 * min(1, sc))), cr + (255,))
            g.text_c(img, d, "YOU MADE IT!", W // 2, 460, 76 * max(0.1, sc), white, 7, ink)
            g.text_c(img, d, f"{total} {Z['word']}", W // 2, 575, 120 * max(0.1, sc), yellow, 9, ink)
            if dt > 0.5:
                sc2 = g.ease_out_back(g.clamp((dt - 0.5) / 0.3))
                g.text_c(img, d, "HOW MANY DID YOU HIT?", W // 2, 690, 56 * max(0.1, sc2), white, 6, ink)
                g.text_c(img, d, "COMMENT YOUR SCORE", W // 2, 765, 42 * max(0.1, sc2), cl, 5, ink)
