"""Validate a chop map by rebuilding the song part from sample pieces, vs. a shuffled control.
usage: rebuild.py <episode> [--stem other] [--sample-stem vocals] [--out rebuilt.wav] [--range t0,t1]
Prints per-step spectral similarity: real map vs. shuffled map (same pieces, random order) vs. random positions.
"""
import sys, json, argparse, numpy as np, librosa, soundfile as sf
ap = argparse.ArgumentParser(); ap.add_argument("ep"); ap.add_argument("--stem", default="other"); ap.add_argument("--sample-stem", default="vocals")
ap.add_argument("--out", default=None); ap.add_argument("--range", default=None); ap.add_argument("--seed", type=int, default=0)
A = ap.parse_args(); E = A.ep; SR = 22050
F = json.load(open(f"{E}/forensics.json")); s = F["speed"]
ys = librosa.load(f"{E}/stems/sample/{A.sample_stem}.wav", sr=SR)[0]
yp = librosa.resample(ys, orig_sr=SR, target_sr=SR / s, res_type="soxr_hq")       # varispeed-processed sample
yg = librosa.load(f"{E}/stems/song/{A.stem}.wav", sr=SR)[0]
steps = [b for b in F["beats"] if b["active"]]
if A.range:
    r0, r1 = map(float, A.range.split(',')); steps = [b for b in steps if r0 <= b["t"] <= r1]
def piece(src, dur):
    a = int(src / s * SR); n = int(dur * SR); x = yp[a:a + n]; return np.pad(x, (0, n - len(x)))
def sim(x, y):
    X = np.log1p(np.abs(librosa.stft(x, n_fft=1024, hop_length=256))); Y = np.log1p(np.abs(librosa.stft(y, n_fft=1024, hop_length=256)))
    X -= X.mean(); Y -= Y.mean(); return float((X * Y).sum() / (np.linalg.norm(X) * np.linalg.norm(Y) + 1e-9))
rng = np.random.default_rng(A.seed)
srcs = [b["src"] for b in steps]; shuf = rng.permutation(srcs); rand = rng.uniform(0, len(ys) / SR - 1, len(srcs))
real, sh, rn = [], [], []
out = np.zeros_like(yg)
for b, s_sh, s_rn in zip(steps, shuf, rand):
    d = b["t1"] - b["t"]; a = int(b["t"] * SR); seg = yg[a:a + int(d * SR)]
    if len(seg) < 512: continue
    p = piece(b["src"], d)[:len(seg)]
    real.append(sim(p, seg)); sh.append(sim(piece(s_sh, d)[:len(seg)], seg)); rn.append(sim(piece(s_rn, d)[:len(seg)], seg))
    f = min(len(p), int(0.004 * SR)); p = p.copy(); p[:f] *= np.linspace(0, 1, f); p[-f:] *= np.linspace(1, 0, f)
    out[a:a + len(p)] += p
real, sh, rn = map(np.array, (real, sh, rn))
print(f"steps {len(real)}   similarity  real map {real.mean():.3f}   shuffled {sh.mean():.3f}   random {rn.mean():.3f}")
print(f"real beats shuffled on {np.mean(real > sh) * 100:.0f}% of steps, random on {np.mean(real > rn) * 100:.0f}%")
if A.out:
    sf.write(A.out, out, SR); print("wrote", A.out)
