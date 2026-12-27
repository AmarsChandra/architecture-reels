#!/usr/bin/env python3
"""Warhol-style silkscreen tiles: posterize a cover into 3 tones and map them to flat colours.
usage: pop_art.py <public_dir>      reads img/*.jpg, writes img/pop/<name>_<k>.png for k = 0..3"""
import sys, os, glob, numpy as np
from PIL import Image, ImageFilter, ImageOps

PALETTES = [  # (shadow, mid, highlight): flat inks, no gradients
    ('#111111', '#ff4f9a', '#f5c800'),
    ('#1e3c8c', '#2ec4b6', '#f4f1e8'),
    ('#d7261e', '#ff8c1a', '#ffe8a3'),
    ('#111111', '#7b2cbf', '#7ce577'),
]
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def tiles(path, outdir, size=720):
    im = ImageOps.fit(Image.open(path).convert('L'), (size, size))
    im = ImageOps.autocontrast(im.filter(ImageFilter.GaussianBlur(1.6)), cutoff=2)
    a = np.asarray(im, dtype=np.float32)
    if (a > 200).mean() > 0.45:                     # mostly-white artwork: fixed cuts keep paper grain flat
        t1, t2 = 70.0, 215.0
    else:
        t1, t2 = np.percentile(a, [38, 72])         # photos: three tones with roughly balanced areas
    lvl = (a > t1).astype(int) + (a > t2).astype(int)
    name = os.path.splitext(os.path.basename(path))[0]
    for k, pal in enumerate(PALETTES):
        cols = np.array([hexrgb(c) for c in pal], dtype=np.uint8)
        Image.fromarray(cols[lvl]).save(f'{outdir}/{name}_{k}.png')

if __name__ == '__main__':
    pub = sys.argv[1]; out = f'{pub}/img/pop'; os.makedirs(out, exist_ok=True)
    for p in glob.glob(f'{pub}/img/*.jpg'):
        tiles(p, out)
