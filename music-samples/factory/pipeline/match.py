"""Find where a sample appears in a song, and at what varispeed (speed+pitch together, like a record).
usage: python match.py sample.wav song.wav [rmin rmax]
"""
import sys, numpy as np, librosa
SR = 22050; HOP = 512
def feat(y):
    C = np.abs(librosa.cqt(y, sr=SR, hop_length=HOP, n_bins=72, bins_per_octave=12, fmin=librosa.note_to_hz('C2')))
    rms = librosa.feature.rms(y=y, hop_length=HOP)[0][:C.shape[1]]
    loud = rms > (np.percentile(rms, 95) * 0.1)          # gate out quiet frames (> -20 dB re. loud)
    C = librosa.amplitude_to_db(C, ref=np.max)
    C = C - C.mean(axis=1, keepdims=True)
    C /= (np.linalg.norm(C, axis=0, keepdims=True) + 1e-6)
    C[:, ~loud[:C.shape[1]]] = 0
    return C
def best_offset(Fs, Fg, win):
    """Slide every window of sample (len win frames) over the song; return best (score, s_idx, g_idx)."""
    best = (-1, 0, 0)
    L = Fg.shape[1]
    for s0 in range(0, Fs.shape[1] - win, max(1, win // 4)):
        P = Fs[:, s0:s0 + win]
        # correlation over all song offsets via sum of per-frame dot products
        D = P.T @ Fg            # win x L
        n = L - win
        sc = np.zeros(n)
        for k in range(win): sc += D[k, k:k + n]
        sc /= win
        g0 = int(sc.argmax())
        if sc[g0] > best[0]: best = (float(sc[g0]), s0, g0)
    return best
if __name__ == "__main__":
    ys, _ = librosa.load(sys.argv[1], sr=SR, mono=True)
    yg, _ = librosa.load(sys.argv[2], sr=SR, mono=True)
    rmin, rmax = (float(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 4 else (0.6, 1.6)
    Fg = feat(yg)
    win = int(4.0 * SR / HOP)  # 4 s window in song frames
    res = []
    for r in np.arange(rmin, rmax + 1e-9, 0.01):
        # varispeed: play sample r x faster => resample so it lasts 1/r as long at same SR
        yr = librosa.resample(ys, orig_sr=SR, target_sr=SR / r, res_type="soxr_hq")
        sc, s0, g0 = best_offset(feat(yr), Fg, win)
        res.append((sc, r, s0 * HOP / SR * r, g0 * HOP / SR))
        print(f"r={r:.2f} score={sc:.3f} sample@{s0*HOP/SR*r:6.2f}s song@{g0*HOP/SR:6.2f}s", flush=True)
    res.sort(reverse=True)
    print("BEST", res[:3])
