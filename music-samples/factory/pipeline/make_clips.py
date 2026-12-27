"""Render all audio clips + waveform peaks for an episode from analysis.json + clips spec.
usage: make_clips.py <episode_dir>"""
import sys, json, subprocess, numpy as np, soundfile as sf, librosa, pyloudnorm as pyln
E = sys.argv[1]; A = json.load(open(f"{E}/analysis.json")); SR = 44100
r = A["varispeed"]; m = A["map"]
def load(rel, t0, t1):
    y, _ = librosa.load(f"{E}/{rel}", sr=SR, mono=False, offset=t0, duration=t1 - t0)
    return y if y.ndim == 2 else np.stack([y, y])
def varispeed(y):  # record-style: speed and pitch together
    return librosa.resample(y, orig_sr=SR, target_sr=SR / r, res_type="soxr_hq")
def timestretch(y):  # faster, same key
    import tempfile, os
    a = tempfile.mktemp(suffix=".wav"); b = tempfile.mktemp(suffix=".wav")
    sf.write(a, y.T, SR); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a, "-af", f"atempo={r}", b], check=True)
    out, _ = sf.read(b); os.remove(a); os.remove(b); return out.T
def rb(y, tempo, pitch_st=0.0):  # rubberband: time-stretch and pitch-shift independently
    import tempfile, os
    a = tempfile.mktemp(suffix=".wav"); b = tempfile.mktemp(suffix=".wav")
    sf.write(a, y.T, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a, "-af", f"rubberband=tempo={tempo}:pitch={2 ** (pitch_st / 12)}:pitchq=quality", b], check=True)
    out, _ = sf.read(b); os.remove(a); os.remove(b); return out.T
P_ST = A.get("pitch_st", 12 * np.log2(r))
def song_t(sample_t): return m["song_t0"] + (sample_t - m["sample_t0"]) / r
def fit(y, dur):
    n = int(dur * SR); y = y[:, :n]
    return np.pad(y, ((0, 0), (0, n - y.shape[1])))
meter = pyln.Meter(SR)
def finish(name, y, dur):
    y = fit(y, dur)
    lufs = meter.integrated_loudness(y.T)
    if np.isfinite(lufs): y = pyln.normalize.loudness(y.T, lufs, -14.0).T
    peak = np.abs(y).max()
    if peak > 0.98: y *= 0.98 / peak
    f = int(0.06 * SR); ramp = np.linspace(0, 1, f)
    y[:, :f] *= ramp; y[:, -f:] *= ramp[::-1]
    sf.write(f"{E}/public/clips/{name}.wav", y.T, SR)
    mono = np.abs(y).mean(0); bins = np.array_split(mono, 160)
    pk = np.array([b.max() for b in bins]); pk = (pk / (pk.max() + 1e-9)).round(3).tolist()
    peaks[name] = {"dur": dur, "peaks": pk}
    print(f"{name:14s} {dur:5.2f}s  {lufs:6.1f} LUFS -> -14")
peaks = {}
S, G = A["sample"]["audio"], A["song"]["audio"]
spec = json.load(open(f"{E}/clips.json"))
for c in spec:
    k, d = c["kind"], c["dur"]
    if k == "song":   y = load(G, c["t0"], c["t0"] + d)
    elif k == "sample": y = load(S, c["t0"], c["t0"] + d)
    elif k == "stem":   y = load(c["stem"], c["t0"], c["t0"] + d)
    elif k == "sample_fast": y = timestretch(load(S, c["t0"], c["t0"] + d * r + 0.1))
    elif k == "sample_vari": y = varispeed(load(S, c["t0"], c["t0"] + d * r + 0.1))
    elif k == "sample_stretch": y = rb(load(S, c["t0"], c["t0"] + d * r + 0.1), r)            # faster, same key
    elif k == "sample_proc":    y = rb(load(S, c["t0"], c["t0"] + d * r + 0.1), r, P_ST)      # faster + independent pitch
    elif k == "chop_rebuild":   # chops [{t,t1,src,active}] (song time <- sample time), pieces from the processed sample;
        # first rebuild_for s = rebuild, then the real song from real_t0
        C = json.load(open(f"{E}/{c['chops']}")); g0 = c["t0"]; rf = c["rebuild_for"]; n = int(rf * SR)
        yp = rb(load(c.get("sample_stem", S), 0, 1e4), r, P_ST); reb = np.zeros((2, n))
        for ch in C:
            if not ch.get("active", True) or not (g0 <= ch["t"] < g0 + rf): continue
            a = int((ch["t"] - g0) * SR); mm = int((ch["t1"] - ch["t"]) * SR); sa = int(ch["src"] / r * SR)
            piece = yp[:, sa:sa + mm].copy(); f = min(piece.shape[1] // 2, int(0.008 * SR))
            if f: piece[:, :f] *= np.linspace(0, 1, f); piece[:, -f:] *= np.linspace(1, 0, f)
            piece = piece[:, :max(0, n - a)]; reb[:, a:a + piece.shape[1]] += piece
        if c.get("with_stem"): reb += 0.9 * fit(load(c["with_stem"], g0, g0 + rf), rf)
        real = fit(load(G, c["real_t0"], c["real_t0"] + d - rf), d - rf)
        lr = meter.integrated_loudness(reb.T); lq = meter.integrated_loudness(real.T)
        if np.isfinite(lr) and np.isfinite(lq): reb *= 10 ** ((lq - lr) / 20)       # match levels before the switch
        y = np.concatenate([reb, real], axis=1); xf = int(0.03 * SR)
        y[:, n - xf:n + xf] *= np.abs(np.linspace(-1, 1, 2 * xf))
    elif k == "glide":   # record slowing/speeding: rate ramps 1.0 -> r over c["ramp"] s, then holds
        src = load(S, c["t0"], c["t0"] + d * max(1.0, r) + 0.5)
        n = int(d * SR); tt = np.arange(n) / SR
        rate = np.where(tt < c["ramp"], 1 + (r - 1) * tt / c["ramp"], r)
        pos = np.cumsum(rate); pos = pos[pos < src.shape[1] - 1]
        y = np.stack([np.interp(pos, np.arange(src.shape[1]), ch) for ch in src])
    elif k == "rebuild":  # place sample pieces at song positions from forensics.json, + optional song drums, then the real song
        F = json.load(open(f"{E}/forensics.json")); g0 = c["t0"]; n = int(d * SR)
        yp = varispeed(load(S if not c.get("sample_stem") else c["sample_stem"], 0, 1e4))
        reb = np.zeros((2, n))
        for b in F["beats"]:
            if not b["active"] or not (g0 <= b["t"] < g0 + c["rebuild_for"]): continue
            a = int((b["t"] - g0) * SR); m = int((b["t1"] - b["t"]) * SR); sa = int(b["src"] / F["speed"] * SR)
            piece = yp[:, sa:sa + m].copy(); f = min(piece.shape[1] // 2, int(0.005 * SR))
            if f: piece[:, :f] *= np.linspace(0, 1, f); piece[:, -f:] *= np.linspace(1, 0, f)
            reb[:, a:a + piece.shape[1]] += piece[:, :max(0, n - a)]
        if c.get("with_drums"): reb += 0.9 * fit(load("stems/song/drums.wav", g0, g0 + d), d)
        song = fit(load(G, g0, g0 + d), d); cut = int(c["rebuild_for"] * SR); xf = int(0.03 * SR)
        y = song.copy(); y[:, :cut] = reb[:, :cut] * 1.6
        y[:, cut - xf:cut + xf] *= np.abs(np.linspace(-1, 1, 2 * xf))
    elif k in ("build", "ab"):
        seg = c["seg"]; s0 = c["t0"]; g0 = song_t(s0)
        vari = fit((rb(load(S, s0, s0 + d * r + 0.1), r, P_ST) if A.get("mode") == "stretch+pitch" else varispeed(load(S, s0, s0 + d * r + 0.1))), d)
        song = fit(load(G, g0, g0 + d), d)
        drums = fit(load(f"stems/song/drums.wav", g0, g0 + d), d)
        y = np.zeros_like(song); n = int(seg * SR); xf = int(0.015 * SR)
        for i in range(0, y.shape[1], n):
            j = i // n
            if k == "build": src = [vari, vari + drums, song][min(j, 2)]
            else: src = [vari, song][j % 2]
            y[:, i:i + n] = src[:, i:i + n]
        # tiny crossfades at switch points to avoid clicks
        for i in range(n, y.shape[1] - xf, n):
            y[:, i - xf:i + xf] *= np.abs(np.linspace(-1, 1, 2 * xf))
    finish(c["name"], y, d)
json.dump(peaks, open(f"{E}/public/clips/peaks.json", "w"))
