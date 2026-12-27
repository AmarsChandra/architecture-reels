"""Chop map for a passage with no drums: a fixed grid (eighth notes at the song tempo) + Viterbi smoothing.
usage: chopgrid.py <episode_dir> --speed 1.293 --pitch 4.67 --bpm 181 [--t0 0 --t1 10.8 --lam 0.6 --out chops_intro.json]
Compares stems/song/vocals.wav against stems/sample/vocals.wav after the given speed/pitch transform.
Writes [{t, t1, src, src1, score, active}] (song seconds <- sample seconds). Control: rerun with --pitch 0; the
mean path score should drop clearly (Crush: 0.525 vs 0.294)."""
import os, sys, json, argparse, numpy as np, librosa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scan import SR, HOP, cqt, prep, transform, slide

ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--speed', type=float, required=True)
ap.add_argument('--pitch', type=float, required=True); ap.add_argument('--bpm', type=float, required=True)
ap.add_argument('--t0', type=float, default=0.0); ap.add_argument('--t1', type=float, default=10.8)
ap.add_argument('--lam', type=float, default=0.6, help='jump penalty'); ap.add_argument('--out', default='chops_intro.json')
A = ap.parse_args(); E = A.ep; STEP = 60 / A.bpm / 2

ys = librosa.load(f'{E}/stems/sample/vocals.wav', sr=SR)[0]
yv = librosa.load(f'{E}/stems/song/vocals.wav', sr=SR, duration=A.t1 + 1.5)[0]
Xg = prep(cqt(yv)); Xs = prep(transform(cqt(ys), A.speed, A.pitch))
fps = SR / HOP; w = int(round(2 * STEP * fps)); grid = np.arange(A.t0, A.t1 - 2 * STEP, STEP)
SC = np.array([slide(Xg[:, int(t * fps):int(t * fps) + w], Xs) for t in grid])
n = SC.shape[1]; adv = int(round(STEP * fps))
V = SC[0].copy(); back = []                       # Viterbi: continuing (o -> o+adv) is free, a jump costs lam
for i in range(1, len(grid)):
    cont = np.full(n, -1e9); cont[adv:] = V[:-adv]; jbest = V.max(); jarg = int(V.argmax())
    choose = cont >= jbest - A.lam; back.append(np.where(choose, np.arange(n) - adv, jarg))
    V = np.where(choose, cont, jbest - A.lam) + SC[i]
path = [int(V.argmax())]
for bk in reversed(back): path.append(int(bk[path[-1]]))
path = path[::-1]
src = [p / fps * A.speed for p in path]; scr = [float(SC[i, p]) for i, p in enumerate(path)]
rms = librosa.feature.rms(y=yv, hop_length=HOP)[0]; act = [rms[int(t * fps):int((t + STEP) * fps)].mean() > 0.02 for t in grid]
runs = []
for i, (t, s) in enumerate(zip(grid, src)):
    if runs and abs(s - runs[-1]['src1']) < 0.08 and act[i] == runs[-1]['act']:
        runs[-1]['t1'] = t + STEP; runs[-1]['src1'] = s + STEP * A.speed; runs[-1]['sc'].append(scr[i])
    else:
        runs.append(dict(t=t, t1=t + STEP, src=s, src1=s + STEP * A.speed, sc=[scr[i]], act=act[i]))
print(f'pitch {A.pitch} lam {A.lam}: mean path score {np.mean(scr):.3f}, chops {len(runs)}')
for r in runs:
    print(f"  song {r['t']:5.2f}-{r['t1']:5.2f}  <- sample {r['src']:6.2f}-{r['src1']:6.2f}  score {np.mean(r['sc']):.3f}{'' if r['act'] else ' (quiet)'}")
json.dump([dict(t=round(r['t'], 3), t1=round(r['t1'], 3), src=round(r['src'], 3), src1=round(r['src1'], 3),
                score=round(float(np.mean(r['sc'])), 3), active=bool(r['act'])) for r in runs], open(f'{E}/{A.out}', 'w'), indent=1)
