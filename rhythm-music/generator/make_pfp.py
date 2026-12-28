#!/usr/bin/env python3
"""
Profile pictures: the reel's cartoon foot on a colored background (1080x1080 PNG).

  python3 make_pfp.py                       -> ../brand/pfp-foot-*.png, one per preset
  python3 make_pfp.py --foot "#ff3d9a" --bg "#3a1a78" --bg2 "#1c0b40" --name custom
"""
import argparse, os

import numpy as np
from PIL import Image, ImageDraw

import generate as g

HERE = os.path.dirname(os.path.abspath(__file__))
PRESETS = {
    "purple": ("#ff3d9a", "#3a1a78", "#1c0b40"),
    "yellow": ("#ff3d9a", "#ffd23f", "#ffb01f"),
    "teal": ("#ff3d9a", "#14b8a6", "#0b6f66"),
    "green-on-pink": ("#7dff4f", "#ff5fa8", "#c2185b"),
}


class Scaled:
    """Wraps ImageDraw so draw_foot's fixed video coordinates render large and crisp."""

    def __init__(self, d, k, ox, oy):
        self.d, self.k, self.ox, self.oy = d, k, ox, oy

    def _xy(self, xy):
        pts = xy if isinstance(xy[0], (tuple, list)) else [xy[i:i + 2] for i in range(0, len(xy), 2)]
        out = []
        for x, y in pts:
            out += [(x - self.ox) * self.k, (y - self.oy) * self.k]
        return out

    def _kw(self, kw):
        kw = dict(kw)
        if "width" in kw:
            kw["width"] = max(1, int(kw["width"] * self.k))
        return kw

    def ellipse(self, xy, **kw): self.d.ellipse(self._xy(xy), **self._kw(kw))
    def rectangle(self, xy, **kw): self.d.rectangle(self._xy(xy), **self._kw(kw))
    def rounded_rectangle(self, xy, r, **kw): self.d.rounded_rectangle(self._xy(xy), r * self.k, **self._kw(kw))
    def line(self, xy, **kw): self.d.line(self._xy(xy), **self._kw(kw))
    def arc(self, xy, a, b, **kw): self.d.arc(self._xy(xy), a, b, **self._kw(kw))

    def polygon(self, xy, **kw):
        p = self._xy(xy)
        self.d.polygon([(p[i], p[i + 1]) for i in range(0, len(p), 2)], **self._kw(kw))


def make(foot, c1, c2, path, size=1080, zoom=2.4, ss=2):
    n = size * ss
    yy, xx = np.mgrid[0:n, 0:n] / n
    r = np.clip(np.sqrt((xx - 0.5) ** 2 + (yy - 0.42) ** 2) / 0.75, 0, 1)
    a, b = np.array(g.rgb(c1)), np.array(g.rgb(c2))
    bg = (a[None, None] * (1 - r[..., None]) + b[None, None] * r[..., None]).astype(np.uint8)
    img = Image.fromarray(bg).convert("RGBA")
    k = zoom * ss * size / 1080
    span = n / k
    cx = g.LANE_X[0]
    oy = 1268 - span / 2
    g.draw_foot(Scaled(ImageDraw.Draw(img), k, cx - span / 2, oy), cx, 0, 0.0, g.rgb(foot), 0.0,
                leg_to=oy + span + 60)                    # ankle runs off the bottom edge
    img.convert("RGB").resize((size, size), Image.LANCZOS).save(path)
    print("wrote", path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--foot"); ap.add_argument("--bg"); ap.add_argument("--bg2")
    ap.add_argument("--name", default="custom"); ap.add_argument("--zoom", type=float, default=2.4)
    a = ap.parse_args()
    out = os.path.join(HERE, "..", "brand")
    os.makedirs(out, exist_ok=True)
    if a.foot and a.bg:
        make(a.foot, a.bg, a.bg2 or a.bg, os.path.join(out, f"pfp-foot-{a.name}.png"), zoom=a.zoom)
    else:
        for name, (f, c1, c2) in PRESETS.items():
            make(f, c1, c2, os.path.join(out, f"pfp-foot-{name}.png"), zoom=a.zoom)


if __name__ == "__main__":
    main()
