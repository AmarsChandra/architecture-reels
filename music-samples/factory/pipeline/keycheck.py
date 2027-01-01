"""keycheck.py <episode dir> : independent key estimate of song and sample (Krumhansl-Schmuckler on chroma of the mix),
compared with the pitch shift auto.py chose. Prints KEYCHECK <slug> song <key> sample <key> diff <st> chosen <st> agree|relative|DISAGREE"""
import sys, json, os, numpy as np, librosa
E = sys.argv[1].rstrip('/'); slug = os.path.basename(E)
M = json.load(open(f'{E}/meta.json')); A = json.load(open(f'{E}/analysis.json'))
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
N = 'C C# D D# E F F# G G# A A# B'.split()
def key(path, off=0, dur=90):
    y, sr = librosa.load(f'{E}/{path}', sr=22050, mono=True, offset=off, duration=dur)
    yh = librosa.effects.harmonic(y)
    c = librosa.feature.chroma_cqt(y=yh, sr=sr).mean(1)
    sc = [(np.corrcoef(np.roll(P, k), c)[0, 1], k, m) for m, P in (('maj', MAJ), ('min', MIN)) for k in range(12)]
    sc.sort(reverse=True); return sc
pick = lambda r, a: f'raw/{r}.wav' if os.path.exists(f'{E}/raw/{r}.wav') else a
ks, kg = key(pick('sample', M['sample']['audio'])), key(pick('song', M['song']['audio']))
ch = A['pitch_st']
def rel(k, m): return k if m == 'maj' else (k + 3) % 12   # compare on the relative-major tonic
d = (rel(kg[0][1], kg[0][2]) - rel(ks[0][1], ks[0][2])) % 12
dd = ((d - round(ch)) % 12)
alt = any((rel(g[1], g[2]) - rel(a[1], a[2]) - round(ch)) % 12 == 0 for g in kg[:2] for a in ks[:2])
tonic = any(abs(((g[1] - a[1] - ch + 6) % 12) - 6) <= 0.5 for g in kg[:1] for a in ks[:1])
ok = 'agree' if dd == 0 or tonic else ('agree-2nd' if alt else ('fifth/fourth' if dd in (5, 7) else 'DISAGREE'))
f = lambda s: f'{N[s[0][1]]}{"m" if s[0][2] == "min" else ""}({s[0][0]:.2f}, next {N[s[1][1]]}{"m" if s[1][2] == "min" else ""} {s[1][0]:.2f})'
print(f'KEYCHECK {slug} song {f(kg)} sample {f(ks)} diff {d if d <= 6 else d - 12:+d} chosen {ch:+.2f} {ok}')
