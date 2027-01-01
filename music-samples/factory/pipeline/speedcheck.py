#!/usr/bin/env python3
"""One-command draft episode: stems -> tempo -> speed/pitch search (+ controls) -> locate -> analysis/clips/episode/caption.

usage: auto.py <episode_dir>      reads <episode_dir>/meta.json:
  {"song":   {"title", "artist", "year", "audio": "raw/<file>", "cover": "raw/<file>.jpg", "color": "#c4512a"},
   "sample": {"title", "artist", "year", "audio": "raw/<file>", "cover": "raw/<file>.jpg", "color": "#2f5f8f"},
   "speed_hint": optional float, "pitch_range": optional [lo, hi]}
Writes raw/{song,sample}.wav, stems/, analysis.json (with evidence + controls), clips.json, episode.json, caption.txt,
public/img/{song,sample}_cover.jpg. Prints a report: read it before rendering. Nothing is claimed that the
controls don't support: if the best transform doesn't beat the controls clearly, it says so and stops.
"""
import os, sys, json, shutil, subprocess, numpy as np, librosa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scan import SR, HOP, cqt, prep, transform, slide

poss = lambda n: n + ("'" if n.startswith('The ') and n.endswith('s') else "'s")   # The Moments' / Etta James's
E = os.path.abspath(sys.argv[1]); M = json.load(open(f'{E}/meta.json')); fps = SR / HOP

def sh(*a): subprocess.run(a, check=True)

# ---------------------------------------------------------------- 1. audio + stems
os.makedirs(f'{E}/public/img', exist_ok=True)
for who in ('song', 'sample'):
    src = f"{E}/{M[who]['audio']}"
    if not os.path.exists(f'{E}/raw/{who}.wav'):
        sh('ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-ac', '2', '-ar', '44100', f'{E}/raw/{who}.wav')
if not all(os.path.exists(f'{E}/stems/{w}/drums.wav') for w in ('song', 'sample')):
    tmp = f'{E}/stems/_demucs'
    sh('demucs', '-n', 'htdemucs', '-o', tmp, f'{E}/raw/sample.wav', f'{E}/raw/song.wav')
    for w in ('sample', 'song'):
        os.makedirs(f'{E}/stems/{w}', exist_ok=True)
        for f in os.listdir(f'{tmp}/htdemucs/{w}'): shutil.move(f'{tmp}/htdemucs/{w}/{f}', f'{E}/stems/{w}/{f}')
    shutil.rmtree(tmp)

def stem(who, names):
    ys = [librosa.load(f'{E}/stems/{who}/{n}.wav', sr=SR)[0] for n in names]; n = min(map(len, ys)); return sum(y[:n] for y in ys)

# ---------------------------------------------------------------- 2. tempo (comb fit on the drum stem)
def tempo(who):
    y = stem(who, ['drums']);
    if np.abs(y).mean() < 1e-3: y = librosa.load(f'{E}/raw/{who}.wav', sr=SR)[0]
    o = librosa.onset.onset_strength(y=y, sr=SR, hop_length=128); f = SR / 128
    def score(b):
        P = f * 60 / b; n = int(len(o) / P) - 1
        return max(np.mean(o[np.round(ph + np.arange(n) * P).astype(int)]) for ph in np.arange(0, P, 1.0))
    coarse = max(np.arange(70, 180, 0.5), key=score)
    return float(max(np.arange(coarse - 0.6, coarse + 0.6, 0.05), key=score))
ts, tg = tempo('sample'), tempo('song')

# ---------------------------------------------------------------- 3. speed / pitch search
# Producers lift a short section, so score by the best-matching 4 s pieces of the sample, not the whole excerpt.
Cs = {k: cqt(stem('sample', v)) for k, v in (('vocals', ['vocals']), ('mix', ['vocals', 'other', 'bass']))}
Xg = {k: prep(cqt(stem('song', v))) for k, v in (('vocals', ['vocals']), ('music', ['other']), ('mixg', ['other', 'bass', 'vocals']))}
PIECE, HOPP = 4.0, 1.0
def pieces(sp, p, ks, kg, dec=1):
    """best song match for every sample piece: [(score, sample_t, song_t)]"""
    Xs = prep(transform(Cs[ks], sp, p))[:, ::dec]; X = Xg[kg][:, ::dec]; f = fps / dec; w = int(PIECE * f); out = []
    for a in np.arange(0, Xs.shape[1] / f - PIECE, HOPP):
        P = Xs[:, int(a * f):int(a * f) + w]
        if np.abs(P).sum() == 0 or P.shape[1] >= X.shape[1]: continue
        sc = slide(P, X); g = int(sc.argmax()); out.append((float(sc[g]), a * sp, g / f))
    return out
def score(sp, p, ks, kg, dec=1):
    v = sorted((x[0] for x in pieces(sp, p, ks, kg, dec)), reverse=True); return float(np.mean(v[:3])) if v else 0.0

# ---------------------------------------------------------------- speed check (speedcheck.py <episode>): how clearly does the
# chosen speed beat the other tempo-related speeds? Each candidate gets its own best pitch (coarse 1 st, then 1/6 st).
A = json.load(open(f'{E}/analysis.json')); SP0 = A['varispeed']
KS, KG = A['evidence']['search'].split('[')[1].split(']')[0].replace(' vs song ', ' ').split()
base = tg / ts
cands = sorted({round(base * k, 4) for k in (0.5, 2 / 3, 1, 1.5, 2) if 0.5 <= base * k <= 2.0} | {round(SP0, 4)})
res = []
for sp in cands:
    c = max((score(sp, p, KS, KG, dec=2), p) for p in np.arange(-9, 9.01, 1.0))
    f = max((score(sp, p, KS, KG), p) for p in np.arange(c[1] - 1, c[1] + 1.01, 1 / 6))
    res.append((f[0], sp, f[1]))
    print(f'  speed {sp:.4f} ({sp / base:.3f} x tempo ratio)  best pitch {f[1]:+.2f}  score {f[0]:.3f}' + ('   <- chosen' if abs(sp - SP0) < 0.002 else ''))
ch = max(r for r in res if abs(r[1] - SP0) < 0.002); oth = max((r for r in res if abs(r[1] / SP0 - 1) > 0.1), default=(0,))
print(f'SPEEDCHECK {os.path.basename(E)} chosen {SP0:.3f} score {ch[0]:.3f}  best other {oth[0]:.3f}' + (f' at {oth[1]:.3f}' if len(oth) > 1 else '') + f'  gap {ch[0] - oth[0]:+.3f}')
