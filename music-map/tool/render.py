#!/usr/bin/env python3
"""music map — render a 'spin the globe' vertical video for one track.

    python3 render.py tracks/<slug>            # -> tracks/<slug>/video.mp4 + caption.txt
    python3 render.py tracks/<slug> --preview  # fast low-fps draft
    python3 render.py tracks/<slug> --still 10 # single PNG frame at t=10s

See STYLE_GUIDE.md for the timeline this reproduces.
"""
import argparse, hashlib, json, math, os, random, subprocess, sys, time
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT_DIR = os.path.join(ROOT, "assets", "fonts")
CACHE = os.path.join(ROOT, "cache")
WW, WH = 8000, 4000          # world size in tiles (x wraps around the globe)
TAU = 2 * math.pi


def hex2rgb(h):
    h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def stable_int(s):
    return int(hashlib.md5(s.encode("utf-8")).hexdigest()[:8], 16)


# --------------------------------------------------------------------------- easing
def clamp01(x): return max(0.0, min(1.0, x))
def ease_io(x): x = clamp01(x); return x * x * (3 - 2 * x)
def ease_out(x): x = clamp01(x); return 1 - (1 - x) ** 3
def ease_in(x): x = clamp01(x); return x ** 3
def ease_out_back(x, k=1.6):
    x = clamp01(x); return 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2
def lerp(a, b, u): return a + (b - a) * u
def seg(t, a, b): return clamp01((t - a) / (b - a))


# --------------------------------------------------------------------------- world
def periodic_noise(rng, cell):
    """Value noise with period WW in x, resized smoothly with PIL bicubic."""
    gw, gh = WW // cell, WH // cell
    g = rng.random((gh + 4, gw), dtype=np.float32)
    g = np.concatenate([g[:, -2:], g, g[:, :2]], axis=1)          # wrap in x
    img = Image.fromarray(g, "F").resize(((gw + 4) * cell, (gh + 4) * cell), Image.BICUBIC)
    a = np.asarray(img)[2 * cell:2 * cell + WH, 2 * cell:2 * cell + WW]
    return a


def fbm(rng, cells, persistence=0.55):
    out = np.zeros((WH, WW), np.float32); amp = 1.0; tot = 0
    for c in cells:
        out += amp * (periodic_noise(rng, c) - 0.5); tot += amp; amp *= persistence
    return out / tot


def genre_centers(cfg, seed):
    rng = random.Random(seed * 101 + 3)
    pts = {}
    for g in cfg["genres"]:
        for _ in range(200):
            x, y = rng.uniform(0, WW), rng.uniform(0.25 * WH, 0.75 * WH)
            if all(min(abs(x - px), WW - abs(x - px)) ** 2 + (y - py) ** 2 > 700 ** 2 for px, py in pts.values()):
                break
        pts[g] = (x, y)
    return pts


def build_world(cfg):
    seed = cfg["world_seed"]
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, f"world_{seed}_{len(cfg['genres'])}.npz")
    centers = genre_centers(cfg, seed)
    if os.path.exists(path):
        d = np.load(path)
        return d["color"], d["kind"], centers
    t0 = time.time(); print("building world map (one-time, cached)…")
    rng = np.random.default_rng(seed)
    h = fbm(rng, [400, 200, 100, 50, 32, 16, 8], 0.62)
    # archipelagos around every genre centre
    yy = np.arange(WH, dtype=np.float32)[:, None]
    xx = np.arange(WW, dtype=np.float32)[None, :]
    bump = np.zeros((WH, WW), np.float32)
    for (cx, cy) in centers.values():
        dx = np.minimum(np.abs(xx - cx), WW - np.abs(xx - cx))
        bump = np.maximum(bump, np.exp(-(dx ** 2 + (yy - cy) ** 2) / (2 * 300.0 ** 2)))
    lat = np.abs(yy / WH - 0.5) * 2
    h = h + 0.09 * bump - 0.25 * np.clip(lat - 0.7, 0, 1)
    sub = h[::7, ::7].ravel()
    h -= np.quantile(sub, 1 - cfg.get("land_fraction", 0.2))   # sea level -> target land share
    detail = fbm(rng, [64, 32, 16, 8, 4], 0.6)
    shade = fbm(rng, [32, 8, 4], 0.5)
    jitter = rng.random((WH, WW), dtype=np.float32) - 0.5

    kind = np.zeros((WH, WW), np.uint8)          # 0 sea 1 grass 2 sand 3 rock
    land = h >= 0
    coast = land & (h < 0.012)
    kind[land] = 1
    kind[coast & (detail < 0.06)] = 2
    kind[coast & (detail >= 0.06)] = 3
    kind[land & ~coast & (detail > 0.24)] = 3
    C = cfg["colors"]
    pal = np.stack([hex2rgb(C["ocean"]), hex2rgb(C["grass"]), hex2rgb(C["sand"]), hex2rgb(C["rock"])])
    color = pal[kind]
    var = (shade * 120 + jitter * 22)[..., None]
    var = np.where((kind == 0)[..., None], jitter[..., None] * 3, var)
    tint = np.array([[0, 0, 0], [0.55, 1.0, 0.45], [0.6, 0.6, 0.6], [0.5, 0.5, 0.5]], np.float32)[kind]
    color = np.clip(color + var * tint, 0, 255).astype(np.uint8)
    np.savez(path, color=color, kind=kind)
    print(f"  done in {time.time() - t0:.0f}s")
    return color, kind, centers


def mip_pyramid(color, levels=6):
    pyr = [color]
    for _ in range(levels):
        c = pyr[-1].astype(np.float32)
        h, w = c.shape[0] // 2 * 2, c.shape[1] // 2 * 2
        c = c[:h, :w].reshape(h // 2, 2, w // 2, 2, 3).mean(axis=(1, 3))
        pyr.append(c.astype(np.uint8))
    return pyr


def pick_target(kind, centers, genre, key):
    rng = random.Random(stable_int(key))
    if genre in centers:
        cx, cy = centers[genre]
    else:
        cx, cy = rng.uniform(0, WW), rng.uniform(0.3 * WH, 0.7 * WH)
    for r in range(60, 3000, 40):
        for _ in range(400):
            x = int(cx + rng.uniform(-r, r)) % WW
            y = int(min(WH - 3, max(2, cy + rng.uniform(-r, r))))
            blk = kind[y - 1:y + 2, (np.arange(x - 1, x + 2)) % WW]
            if kind[y, x] == 1 and (blk == 1).all():
                near = kind[max(0, y - 7):y + 8, (np.arange(x - 7, x + 8)) % WW]
                if (near != 1).any() or r > 1500:      # prefer tiles near a coastline
                    return x, y
    return int(cx) % WW, int(cy)


def taken_targets(tracks_dir, skip=None):
    """Landing tiles already used by other reels (stored as "target" in their track.json)."""
    out = []
    for d in os.listdir(tracks_dir) if os.path.isdir(tracks_dir) else []:
        p = os.path.join(tracks_dir, d, "track.json")
        if d == skip or not os.path.exists(p):
            continue
        try:
            t = json.load(open(p, encoding="utf-8")).get("target")
        except Exception:
            continue
        if t:
            out.append((int(t[0]), int(t[1])))
    return out


def nearest_genre(centers, x, y):
    def d2(c):
        dx = abs(c[0] - x); dx = min(dx, WW - dx)
        return dx ** 2 + (c[1] - y) ** 2
    return min(centers, key=lambda g: d2(centers[g]))


def pick_spread(kind, centers, genre, key, taken, rmax=700.0):
    """Pick a grass tile anywhere in the genre's archipelago (uniform over a disc around the genre
    centre, inside the genre's own territory), preferring coastlines and staying clear of tiles
    other reels already landed on. Constraints relax in stages for genres with little land."""
    if genre not in centers:
        return pick_target(kind, centers, genre, key)
    rng = random.Random(stable_int("spread:" + key))
    cx, cy = centers[genre]
    tk = np.array(taken, np.float64).reshape(-1, 2)
    #          attempts, own territory, coast, min gap, radius
    stages = [(12000, True, True, 60, rmax), (10000, True, False, 40, rmax),
              (10000, False, True, 40, rmax * 1.4), (6000, False, False, 15, rmax * 1.4)]
    for n, own, coast, min_d, rad in stages:
        for _ in range(n):
            r = rad * math.sqrt(rng.random())
            a = rng.uniform(0, TAU)
            x = int(cx + r * math.cos(a)) % WW
            y = int(cy + r * math.sin(a))
            if not 2 <= y <= WH - 3:
                continue
            blk = kind[y - 1:y + 2, (np.arange(x - 1, x + 2)) % WW]
            if kind[y, x] != 1 or not (blk == 1).all():
                continue
            if coast:
                near = kind[max(0, y - 7):y + 8, (np.arange(x - 7, x + 8)) % WW]
                if not (near != 1).any():
                    continue
            if len(tk):
                dx = np.abs(tk[:, 0] - x); dx = np.minimum(dx, WW - dx)
                if (dx ** 2 + (tk[:, 1] - y) ** 2).min() < min_d ** 2:
                    continue
            if own and nearest_genre(centers, x, y) != genre:
                continue
            return x, y
    return pick_target(kind, centers, genre, key)


# --------------------------------------------------------------------------- renderers
class Scene:
    def __init__(self, cfg, track, tdir):
        self.cfg, self.track, self.tdir = cfg, track, tdir
        self.W, self.H = cfg["width"], cfg["height"]
        C = cfg["colors"]
        self.bg = hex2rgb(C["bg"])
        color, self.kind, self.centers = build_world(cfg)
        self.pyr = mip_pyramid(color)
        if track.get("target"):                        # published reels keep their landing spot
            self.tx, self.ty = int(track["target"][0]), int(track["target"][1])
        else:
            self.tx, self.ty = pick_spread(self.kind, self.centers, track["genre"],
                                           track["title"] + track["artist"],
                                           taken_targets(os.path.dirname(tdir), os.path.basename(tdir)))
        self.tlon = (self.tx + 0.5) / WW * TAU
        self.tlat = (0.5 - (self.ty + 0.5) / WH) * math.pi
        self.fonts = {}
        self.cover_src = Image.open(os.path.join(tdir, track.get("cover", "cover.jpg"))).convert("RGB")
        self.cover_cache = {}
        self.gems = track.get("gems") or random.Random(stable_int(track["title"])).randint(6, 42)
        self._build_text()

    # ---- fonts / text sprites ----------------------------------------------
    def font(self, name, size):
        k = (name, size)
        if k not in self.fonts:
            self.fonts[k] = ImageFont.truetype(os.path.join(FONT_DIR, name), size)
        return self.fonts[k]

    def text_runs(self, lines, size, box=False, align="center", pad=(36, 18), line_gap=1.12):
        """lines = [[(text, color, bold), ...], ...] -> RGBA sprite. Rendered at 1/pixel_text then
        upscaled with nearest-neighbour for the chunky retro look."""
        ps = max(1, int(self.cfg.get("pixel_text", 1)))
        fs = max(8, size // ps)
        reg, bold = self.font("Arvo-Regular.ttf", fs), self.font("Arvo-Bold.ttf", fs)
        lh = int(fs * line_gap)
        widths = []
        for ln in lines:
            widths.append(sum((bold if b else reg).getlength(t) for t, _, b in ln))
        tw = int(max(widths)) + 2
        px, py = pad[0] // ps, pad[1] // ps
        w, h = tw + 2 * px, lh * len(lines) + 2 * py
        im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        if box:
            d.rounded_rectangle([0, 0, w - 1, h - 1], radius=max(2, 6 // ps), fill=(255, 255, 255, 255),
                                outline=(0, 0, 0, 255), width=1)
        for i, ln in enumerate(lines):
            x = px + ((tw - widths[i]) / 2 if align == "center" else 0)
            y = py + i * lh - int(fs * 0.12)
            for t, col, b in ln:
                f = bold if b else reg
                d.text((x, y), t, font=f, fill=col)
                x += f.getlength(t)
        if ps > 1:
            im = im.resize((w * ps, h * ps), Image.NEAREST)
        return im

    def label_sprite(self, genre, country, year, final, box):
        C = self.cfg["colors"]
        muted, ink, red = C["muted"], C["ink"], C["genre"]
        lines = [[(genre, red if final else muted, False)],
                 [("from ", muted, False), (country, ink if final else muted, final)],
                 [("Year ", muted, False), (str(year), ink if final else muted, final)]]
        return self.text_runs(lines, 68, box=box, pad=(34, 22))

    def _build_text(self):
        tr, cfg = self.track, self.cfg
        rng = random.Random(stable_int(tr["title"] + "shuffle"))
        self.shuffle = []
        for _ in range(14):
            self.shuffle.append(self.label_sprite(rng.choice(cfg["genres"]), rng.choice(cfg["shuffle_countries"]),
                                                  rng.randint(1955, 2022), False, False))
        self.lab_final = self.label_sprite(tr["genre"], tr["country"], tr["year"], True, False)
        self.lab_box = self.label_sprite(tr["genre"], tr["country"], tr["year"], True, True)
        self.outro = [self.text_runs([[(s, "#111111", False)]], 50, box=False, align="left", pad=(10, 4))
                      for s in cfg["outro_lines"]]
        brand = cfg.get("brand", "music map"); dom = (cfg.get("domain") or "").strip()
        lines = [[(brand, "#111111", True)]] + ([[(dom, cfg["colors"]["muted"], False)]] if dom else [])
        self.brand_sprite = self.text_runs(lines, 54, pad=(10, 4))
        for i, im in enumerate(self.outro):   # white highlight behind each line
            bgim = Image.new("RGBA", im.size, (255, 255, 255, 255)); bgim.alpha_composite(im); self.outro[i] = bgim
        # gems line
        gold = self.cfg["colors"]["gold"]
        g = self.text_runs([[("     " + f"{self.gems} gems", gold, True)]], 30, pad=(8, 6))
        gg = Image.new("RGBA", g.size, (0, 0, 0, 0))
        sh = Image.new("RGBA", g.size, (0, 0, 0, 0))
        a = np.asarray(g)[..., 3]
        sh.putalpha(Image.fromarray((a * 0.55).astype(np.uint8)))
        gg.alpha_composite(sh, (2, 2)); gg.alpha_composite(g)
        d = ImageDraw.Draw(gg)
        cx, cy, r = 22, g.size[1] // 2 - 1, 8
        d.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], outline=gold, width=3)
        self.gems_sprite = gg
        # small genre names floating on the globe
        self.globe_names = {}
        for gname in cfg["genres"] + [tr["genre"]]:
            im = self.text_runs([[(gname, "#FFFFFF", False)]], 30, pad=(6, 2))
            a = np.asarray(im)[..., 3]
            sh = Image.new("RGBA", im.size, (40, 50, 60, 0)); sh.putalpha(Image.fromarray((a * 0.6).astype(np.uint8)))
            out = Image.new("RGBA", (im.size[0] + 2, im.size[1] + 2), (0, 0, 0, 0))
            out.alpha_composite(sh, (2, 2)); out.alpha_composite(im)
            self.globe_names[gname] = out

    # ---- compositing helpers ----------------------------------------------
    @staticmethod
    def paste(frame, sprite, x, y, alpha=1.0):
        """alpha-composite RGBA PIL sprite onto float32 frame at top-left (x,y)."""
        if alpha <= 0.003: return
        s = np.asarray(sprite, dtype=np.float32)
        H, W = frame.shape[:2]
        x, y = int(round(x)), int(round(y))
        x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + s.shape[1]), min(H, y + s.shape[0])
        if x0 >= x1 or y0 >= y1: return
        s = s[y0 - y:y1 - y, x0 - x:x1 - x]
        a = s[..., 3:4] / 255.0 * alpha
        frame[y0:y1, x0:x1] = frame[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a

    def cover_img(self, size):
        size = max(2, int(size))
        if size not in self.cover_cache:
            if len(self.cover_cache) > 64: self.cover_cache.clear()
            self.cover_cache[size] = np.asarray(self.cover_src.resize((size, size), Image.LANCZOS), np.float32)
        return self.cover_cache[size]


    # ---- texture sampling ---------------------------------------------------
    def _bilinear(self, lvl, u, v, sharp=None):
        """Bilinear lookup in mip level `lvl` at tile coords (u, v) (level-0 units).
        sharp=p (px per texel) gives 'sharp bilinear': crisp pixel-art tiles with 1-px anti-aliased edges."""
        tex = self.pyr[lvl]; th, tw = tex.shape[:2]; f = float(2 ** lvl)
        uu = u / f - 0.5; vv = v / f - 0.5
        iu = np.floor(uu); iv = np.floor(vv)
        fu = (uu - iu).astype(np.float32); fv = (vv - iv).astype(np.float32)
        if sharp is not None and sharp > 1:
            fu = np.clip((fu - 0.5) * sharp + 0.5, 0, 1); fv = np.clip((fv - 0.5) * sharp + 0.5, 0, 1)
        iu = iu.astype(np.int64) % tw; iu1 = (iu + 1) % tw
        iv = iv.astype(np.int64); iv0 = np.clip(iv, 0, th - 1); iv1 = np.clip(iv + 1, 0, th - 1)
        fu = fu[..., None]; fv = fv[..., None]
        a = tex[iv0, iu].astype(np.float32); b = tex[iv0, iu1]
        top = a + (b - a) * fu
        c = tex[iv1, iu].astype(np.float32); d = tex[iv1, iu1]
        bot = c + (d - c) * fu
        return top + (bot - top) * fv

    def sample(self, u, v, p, trilinear=True):
        """Colour of the world at tile coords (u, v) seen at p screen px per tile."""
        if p >= 1:
            return self._bilinear(0, u, v, sharp=p)
        L = min(len(self.pyr) - 1.001, math.log2(1 / p))
        l0 = int(L); fl = L - l0
        if not trilinear:
            return self._bilinear(int(round(L)), u, v)
        a = self._bilinear(l0, u, v)
        if fl < 0.02: return a
        return a + (self._bilinear(l0 + 1, u, v) - a) * fl

    # ---- globe ------------------------------------------------------------
    def draw_globe(self, frame, cx, cy, R, lon0, lat0, blur=0.0):
        H, W = frame.shape[:2]
        x0, x1 = max(0, int(cx - R - 2)), min(W, int(cx + R + 3))
        y0, y1 = max(0, int(cy - R - 2)), min(H, int(cy + R + 3))
        if x0 >= x1 or y0 >= y1: return
        X = (np.arange(x0, x1, dtype=np.float32) + 0.5 - cx) / R
        Y = (np.arange(y0, y1, dtype=np.float32) + 0.5 - cy) / R
        dx, dy = np.meshgrid(X, Y)
        r2 = dx * dx + dy * dy
        inside = r2 < 1.0 + 4.0 / R
        z = np.sqrt(np.clip(1 - r2, 0, 1))
        vy = -dy
        cl, sl = math.cos(lat0), math.sin(lat0)
        yw = vy * cl + z * sl
        zw = -vy * sl + z * cl
        lat = np.arcsin(np.clip(yw, -1, 1))
        lon = np.arctan2(dx, zw)
        if blur < 0.01: lon = lon + lon0
        # texture coords in tile units; footprint p = screen px per tile at the disc centre
        u = (lon / TAU) % 1.0 * WW
        v = (0.5 - lat / math.pi) * WH
        p = R * TAU / WW
        if blur < 0.01:
            col = self.sample(u, v, p)
        else:   # fast spin: average several bilinear samples along the motion
            n = int(min(8, 2 + blur * 30))
            col = np.zeros(dx.shape + (3,), np.float32)
            for k in range(n):
                off = (lon0 - blur * (k / max(1, n - 1))) / TAU * WW
                col += self.sample(u + off, v, p, trilinear=False)
            col /= n
        # lighting: soft key light from the upper left + subtle rim darkening
        L = np.array([-0.35, 0.45, 0.82], np.float32); L /= np.linalg.norm(L)
        nd = dx * L[0] + vy * L[1] + z * L[2]
        shade = 0.80 + 0.26 * np.clip(nd, -1, 1) - 0.10 * (r2 ** 4)
        col = col * shade[..., None]
        alpha = np.clip((1 - np.sqrt(r2)) * R + 0.5, 0, 1)[..., None] * inside[..., None]
        sub = frame[y0:y1, x0:x1]
        frame[y0:y1, x0:x1] = sub * (1 - alpha) + col * alpha

    def globe_labels(self, frame, cx, cy, R, lon0, lat0, max_n=4, alpha=1.0):
        cl, sl = math.cos(lat0), math.sin(lat0)
        cand = []
        for g, (gx, gy) in self.centers.items():
            lon = (gx / WW) * TAU - lon0
            lat = (0.5 - gy / WH) * math.pi
            # world -> view
            xw, yw, zw = math.cos(lat) * math.sin(lon), math.sin(lat), math.cos(lat) * math.cos(lon)
            vy = yw * cl - zw * sl
            z = yw * sl + zw * cl
            if z > 0.35:
                cand.append((z, g, xw, vy))
        cand.sort(reverse=True)
        for z, g, xw, vy in cand[:max_n]:
            sp = self.globe_names[g]
            self.paste(frame, sp, cx + xw * R - sp.size[0] / 2, cy - vy * R - sp.size[1] / 2,
                       alpha * clamp01((z - 0.35) * 4))

    # ---- flat tile map -----------------------------------------------------
    def draw_map(self, frame, s, ax, ay):
        """s = pixels per tile; target tile centre sits at screen (ax, ay)."""
        key = (round(s, 6), ax, ay)
        if getattr(self, "_map_key", None) == key:
            frame[:] = self._map_img; return
        H, W = frame.shape[:2]
        wx = (self.tx + 0.5 + (np.arange(W, dtype=np.float64) + 0.5 - ax) / s)[None, :]
        wy = (self.ty + 0.5 + (np.arange(H, dtype=np.float64) + 0.5 - ay) / s)[:, None]
        img = self.sample(wx, wy, s)
        if s > 8:   # thin dark grid lines between tiles, faded in as tiles grow
            g = clamp01((s - 8) / 25)
            lw = max(1.0, s / 300)
            fx = (wx - np.floor(wx)) * s; fy = (wy - np.floor(wy)) * s
            lx = np.clip(lw - fx + 0.5, 0, 1); ly = np.clip(lw - fy + 0.5, 0, 1)   # anti-aliased
            line = np.maximum(lx, ly) * (0.32 * g)
            img *= (1 - line[..., None])
        frame[:] = img
        self._map_key, self._map_img = key, img

    def draw_cover(self, frame, s, ax, ay, k, gems_alpha):
        size = s * k
        if size < 2: return
        H, W = frame.shape[:2]
        xa_f, ya_f = ax - size / 2, ay - size / 2
        X0, Y0 = int(round(xa_f)), int(round(ya_f))
        X1, Y1 = int(round(xa_f + size)), int(round(ya_f + size))
        n = max(2, X1 - X0)
        im = self.cover_img(n)
        bw = max(1, int(round(3 * min(1.0, s / 600))))
        gold = hex2rgb(self.cfg["colors"]["gold"])
        a = clamp01((size - 2) / 4)          # fade in tiny covers instead of popping
        def put(x0, y0, x1, y1, src):
            xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
            if xa >= xb or ya >= yb: return
            blk = src if np.ndim(src) == 1 else src[ya - y0:yb - y0, xa - x0:xb - x0]
            frame[ya:yb, xa:xb] = frame[ya:yb, xa:xb] * (1 - a) + blk * a
        put(X0 - bw, Y0 - bw, X0 + n + bw, Y0 + n + bw, gold)
        put(X0, Y0, X0 + n, Y0 + n, im)
        if gems_alpha > 0:
            sp = self.gems_sprite
            self.paste(frame, sp, ax - sp.size[0] / 2, ay + size / 2 + 14, gems_alpha)

    # ---- timeline ----------------------------------------------------------
    def frame(self, t):
        W, H = self.W, self.H
        D = self.cfg["duration"]; sc = D / 20.0        # timeline is authored for 20 s, scales with duration
        T = lambda x: x * sc
        fr = np.empty((H, W, 3), np.float32); fr[:] = self.bg
        AX, AY = W / 2, 940.0              # where the target tile sits on screen
        S_TILE = 608.0                     # px per tile when the cover fills its tile
        P_HAND = 6.0                       # px per tile where globe and flat map swap (cross-faded)
        R_IN, R_OUT = 470.0, 320.0
        p_of = lambda R: R * TAU / WW      # globe radius -> px per tile at the disc centre
        # spin: fast -> settles on target at t_settle
        t_settle = T(2.6)
        A = 5 * TAU
        if t < t_settle:
            u = t / t_settle
            lon0 = self.tlon - A * (1 - u) ** 3
            spin_speed = 3 * A * (1 - u) ** 2 / t_settle
        else:
            lon0 = self.tlon + 0.02 * (t - t_settle)
            spin_speed = 0.02
        blur = min(0.5, spin_speed / self.cfg["fps"])
        lat0 = self.tlat * ease_io(seg(t, 0, t_settle))

        label_y = 270
        cover_k = 0.0; gems_a = 0.0

        # ---- one continuous camera: p = screen px per tile at the target ---------
        smooth = lambda x: (lambda y: y * y * y * (y * (6 * y - 15) + 10))(clamp01(x))   # smootherstep
        if t < T(3.7):                                         # intro: globe pops in and grows
            R = lerp(335, R_IN, ease_out(seg(t, 0, T(2.0))))
            R *= 0.85 + 0.15 * ease_out_back(seg(t, 0, T(0.35)))
            p = p_of(R); cy = 605.0 + R; lon, lat = lon0, lat0; phase = "in"
        elif t < T(16.0):                                      # dive in, then hold on the cover
            u = smooth(seg(t, T(3.7), T(8.0)))
            p = math.exp(lerp(math.log(p_of(R_IN)), math.log(S_TILE), u))
            cy = lerp(605.0 + R_IN, AY, smooth(seg(t, T(3.7), T(4.7))))
            drift = 0.02 * (T(3.7) - t_settle)          # settle the idle drift so the target is dead centre
            lon = self.tlon + drift * (1 - smooth(seg(t, T(3.7), T(4.4)))); lat = self.tlat; phase = "in"
        else:                                                  # pull back out to a small globe
            u = ease_io(seg(t, T(16.0), T(19.5)))      # gentler peak speed than smootherstep
            p = math.exp(lerp(math.log(S_TILE), math.log(p_of(R_OUT)), u))
            cy = lerp(AY, 930.0, smooth(seg(t, T(17.8), T(19.4))))
            # globe starts turning gently once it is small: angular speed ramps up, never jumps
            t0, t1, vmax = T(18.5), T(19.6), 0.45
            if t <= t0: dl = 0.0
            elif t <= t1: x = (t - t0) / (t1 - t0); dl = vmax * (t1 - t0) * (x ** 3 - x ** 4 / 2)
            else: dl = vmax * (t1 - t0) * 0.5 + vmax * (t - t1)
            lon = self.tlon + dl
            lat = self.tlat * (1 - smooth(seg(t, T(18.6), D)))
            phase = "out"
        R = p * WW / TAU
        # globe <-> map cross-fade, in log-zoom so it is symmetric and brief
        w_map = smooth((math.log(p) - math.log(P_HAND / 1.5)) / (math.log(P_HAND * 1.5) - math.log(P_HAND / 1.5)))
        if w_map < 1:
            self.draw_globe(fr, W / 2, cy, R, lon, lat, blur if phase == "in" and t < T(3.7) else 0.0)
        if w_map > 0:
            mp = np.empty_like(fr)
            self.draw_map(mp, p, AX, cy)
            fr[:] = mp if w_map >= 1 else fr * (1 - w_map) + mp * w_map
        # genre names on the globe while it's small enough to read
        la = clamp01((900 - R) / 300)
        if phase == "in": la *= clamp01((t - T(1.6)) * 2)
        else: la *= clamp01((t - T(18.6)) * 3)
        if la > 0:
            self.globe_labels(fr, W / 2, cy, R, lon, lat, 3, la)
        # album cover sits on the target tile the whole time
        if phase == "in":
            cover_k = lerp(0.34, 1.0, ease_out_back(seg(t, T(6.5), T(7.2)), 1.2))
            gems_a = clamp01((t - T(7.4)) / 0.3) * (1 - clamp01((t - T(15.5)) / 0.3))
        else:
            cover_k, gems_a = 1.0, 0.0
        if t > T(4.0):
            self.draw_cover(fr, p, AX, cy, max(cover_k, 3 / p), gems_a)

        # ---- overlay text
        if t < t_settle:                                       # slot-machine shuffle
            # intervals grow as the globe slows
            u = t / t_settle
            idx = int(14 * (1 - (1 - u) ** 1.6))
            sp = self.shuffle[min(idx, len(self.shuffle) - 1)]
            self.paste(fr, sp, W / 2 - sp.size[0] / 2, label_y)
        elif t < T(15.6):
            fin = self.lab_box if t >= T(3.0) else self.lab_final
            a = 1.0 if t < T(15.0) else lerp(1.0, 0.55, seg(t, T(15.0), T(15.4)))
            if t >= T(15.4): a *= 1 - seg(t, T(15.4), T(15.6))
            self.paste(fr, fin, W / 2 - fin.size[0] / 2, label_y, a)
        if t >= T(15.75):
            a = clamp01((t - T(15.75)) / 0.15)
            y = 372
            for im in self.outro:
                self.paste(fr, im, 75, y, a); y += im.size[1] + 22
        if t >= T(18.6):                                       # brand wordmark under the final globe
            sp = self.brand_sprite
            ba = clamp01((t - T(19.1)) / 0.4)
            self.paste(fr, sp, W / 2 - sp.size[0] / 2, 1320 + 12 * (1 - smooth(ba)), ba)
        return fr


# --------------------------------------------------------------------------- main
def caption(track, scene):
    base = f"{track['title']} ~ {track['artist']} Released on {track.get('label') or 'an unknown label'} in {track['year']} coordinates: {scene.tx}, {scene.ty}"
    if track.get("blurb"):
        return f"{track['blurb'].strip()} Voyage: {base}"
    return base


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("track_dir")
    ap.add_argument("--config", default=os.path.join(ROOT, "config.json"))
    ap.add_argument("--preview", action="store_true", help="15 fps, half resolution draft")
    ap.add_argument("--still", type=float, default=None, help="render one frame at this time (s) to PNG")
    ap.add_argument("--sheet", action="store_true", help="also write a 1-fps contact sheet")
    ap.add_argument("--out", default=None)
    a = ap.parse_args()

    cfg = json.load(open(a.config, encoding="utf-8"))
    tdir = os.path.abspath(a.track_dir)
    track = json.load(open(os.path.join(tdir, "track.json"), encoding="utf-8"))
    for k in ("title", "artist", "year", "genre", "country"):
        if not str(track.get(k, "")).strip() or track.get(k) == "FILL ME IN":
            sys.exit(f"track.json: please fill in '{k}'")
    if not os.path.exists(os.path.join(tdir, track.get("cover", "cover.jpg"))):
        sys.exit("cover image missing — put a square cover.jpg in " + tdir)

    sc = Scene(cfg, track, tdir)
    if not track.get("target"):                        # remember the landing spot (site + re-renders)
        track["target"] = [sc.tx, sc.ty]
        json.dump(track, open(os.path.join(tdir, "track.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    cap = caption(track, sc)
    open(os.path.join(tdir, "caption.txt"), "w", encoding="utf-8").write(cap + "\n")
    print("caption:", cap)

    if a.still is not None:
        out = a.out or os.path.join(tdir, f"still_{a.still:05.2f}.png")
        Image.fromarray(np.clip(sc.frame(a.still), 0, 255).astype(np.uint8)).save(out)
        print("wrote", out); return

    fps = 15 if a.preview else cfg["fps"]
    D = cfg["duration"]
    W, H = cfg["width"], cfg["height"]
    ow, oh = (W // 2, H // 2) if a.preview else (W, H)
    out = a.out or os.path.join(tdir, "preview.mp4" if a.preview else "video.mp4")
    audio = os.path.join(tdir, track.get("audio", "audio.mp3"))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(fps), "-i", "-"]
    if os.path.exists(audio):
        cmd += ["-ss", str(track.get("audio_start", 0)), "-t", str(D), "-i", audio,
                "-af", f"afade=t=in:d=0.25,afade=t=out:st={D - 1.2}:d=1.2", "-c:a", "aac", "-b:a", "192k",
                "-map", "0:v", "-map", "1:a"]
    else:
        print("(no audio file found — rendering silent)")
    cmd += ["-vf", f"scale={ow}:{oh}:flags=area", "-c:v", "libx264", "-preset", "medium",
            "-crf", "26" if a.preview else "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            "-t", str(D), out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(round(D * fps)); t0 = time.time()
    sheet = []
    for i in range(n):
        t = i / fps
        f = np.clip(sc.frame(t), 0, 255).astype(np.uint8)
        p.stdin.write(f.tobytes())
        if a.sheet and i % fps == 0:
            sheet.append(Image.fromarray(f).resize((W // 4, H // 4), Image.LANCZOS))
        if i % fps == 0:
            el = time.time() - t0
            print(f"\r  frame {i}/{n}  {el:.0f}s elapsed, ~{el / max(1, i) * (n - i):.0f}s left", end="", flush=True)
    p.stdin.close(); p.wait()
    print(f"\nwrote {out}  ({time.time() - t0:.0f}s)")
    if sheet:
        cols = 5; rows = math.ceil(len(sheet) / cols)
        cs = Image.new("RGB", (cols * sheet[0].size[0], rows * sheet[0].size[1]), "white")
        for i, im in enumerate(sheet):
            cs.paste(im, ((i % cols) * im.size[0], (i // cols) * im.size[1]))
        cs.save(os.path.join(tdir, "contact_sheet.jpg"), quality=85)


if __name__ == "__main__":
    main()
