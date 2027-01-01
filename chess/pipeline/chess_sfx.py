"""Chess SFX, synthesized in code (no samples): wooden piece clack, lift/slide, capture knock, check sting.
Written to chess/assets/audio. The mixer looks there after worst-lives/assets/audio.
usage: python3 chess/pipeline/chess_sfx.py"""
import os, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "worst-lives", "pipeline"))
import audio_lib as A

SR = A.SR
OUT = os.path.join(HERE, "..", "assets", "audio")


def knock(dur=0.22, modes=((1850, 1.0, .030), (2950, .55, .020), (720, .7, .045), (4300, .25, .010)), noise=.35, seed=0):
    """Damped modal resonances + a short noise transient = wood hitting wood."""
    n = int(dur * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    x = np.zeros(n)
    for f, a, d in modes:
        f = f * (1 + rng.uniform(-.03, .03))
        x += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / d)
    click = rng.standard_normal(n) * np.exp(-t / .004) * noise
    body = np.sin(2 * np.pi * 180 * t) * np.exp(-t / .03) * .6          # the board's thump
    x = x + click + body
    return x / (np.max(np.abs(x)) + 1e-9)


def st(x, w=.0008):
    return np.stack([x, np.roll(x, int(w * SR))], 1).astype(np.float32)


def build():
    os.makedirs(OUT, exist_ok=True)
    lib = {}
    lib["clack"] = st(knock(seed=1)) * .9
    # lift: soft felt slide off the square
    n = int(.18 * SR); t = np.arange(n) / SR
    sl = A._bandnoise(n, 900, 2600, q=1.2, seed=3) * np.sin(np.pi * t / t[-1]) ** 2
    lib["lift"] = st(sl * .5)
    # capture: hard double knock + the taken piece clattering away
    a = knock(.35, ((1600, 1, .035), (2500, .7, .025), (600, .9, .06), (3900, .3, .012)), .5, 5)
    b = np.zeros(int(.6 * SR)); b[:len(a)] += a
    for i, (dt, g) in enumerate([(.09, .45), (.17, .28), (.23, .16)]):
        k = knock(.2, seed=10 + i) * g; s = int(dt * SR); b[s:s + len(k)] += k
    lib["capture"] = st(b / np.max(np.abs(b)))
    # check sting: orchestra stab + timpani (GM soundfont)
    def sting(s):
        s.inst(0, A.ORCHHIT); s.chord(0, 0, .6, [57, 64, 69], 120)
        s.inst(1, A.TIMP); s.note(1, 0, 1.2, 45, 120)
        s.inst(2, A.BRASS); s.chord(2, 0, .5, [69, 72, 76], 100)
    lib["check"] = A._gm_hit("check", sting, 1.8)
    def mate(s):
        s.inst(0, A.ORCHHIT); s.chord(0, 0, 1.5, [38, 45, 50], 127)
        s.inst(1, A.TIMP); s.note(1, 0, 2, 38, 127); s.note(1, .25, 2, 38, 110)
        s.inst(2, A.TUBBELL); s.chord(2, 0, 3, [50, 57], 110)
        s.tracks[9] = [0, []]; s.note(9, 0, 3, A.CRASH, 120); s.note(9, 0, .5, A.KICK, 127)
    lib["checkmate"] = A._gm_hit("mate", mate, 3.5)
    for k, a in lib.items():
        a = a / (np.max(np.abs(a)) + 1e-9) * 0.9
        sf.write(os.path.join(OUT, f"{k}.wav"), a.astype(np.float32), SR)
    return sorted(lib)


if __name__ == "__main__":
    print(build())
