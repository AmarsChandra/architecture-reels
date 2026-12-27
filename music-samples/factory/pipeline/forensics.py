"""Sample forensics: how exactly was the sample processed and chopped?

usage: forensics.py <episode_dir>
reads  raw/sample.wav, raw/song.wav, stems/{sample,song}/*.wav
writes forensics.json  with:
  tempo        sample/song BPM and beat grids
  speed        time ratio song/sample (e.g. 0.840 = slowed to 84%)
  pitch_st     measured pitch shift (independent of speed)
  linked_st    12*log2(speed) = pitch if speed and pitch were linked (record-style varispeed)
  mode         "varispeed" | "stretch+pitch"
  beats        per song beat: best source position in sample, score
  chops        contiguous runs: song span, source span, label (A1, A2, ... same label = same source)
  skips        jumps inside a run (source jumps ahead by a small amount)
"""
import sys, json, numpy as np, librosa

SR = 22050; HOP = 256; BPO = 36; NB = BPO * 5; FMIN = librosa.note_to_hz('C2')
import argparse
ap = argparse.ArgumentParser(); ap.add_argument("ep"); ap.add_argument("--speed", type=float); ap.add_argument("--pitch", type=float)
ap.add_argument("--div", type=int, default=1, help="beat subdivision for the chop map (2 = half beats)")
ap.add_argument("--sample-stems", default="vocals,other"); ap.add_argument("--song-stems", default="vocals,other")
ap.add_argument("--song-range", default=None, help="t0,t1 seconds of the song to map")
ap.add_argument("--viterbi", type=float, default=None, help="jump penalty; smooths the chop map into continuous runs")
ARGS = ap.parse_args(); E = ARGS.ep

def load_mix(who, stems=('vocals', 'other')):
    ys = [librosa.load(f"{E}/stems/{who}/{s}.wav", sr=SR)[0] for s in stems]
    n = min(len(y) for y in ys); return sum(y[:n] for y in ys)

def cqt(y):
    C = np.abs(librosa.cqt(y, sr=SR, hop_length=HOP, n_bins=NB, bins_per_octave=BPO, fmin=FMIN))
    C = np.log1p(30 * C / (C.max() + 1e-9))
    return C

def prep(C):
    """per-frame centring + normalisation, silent frames zeroed"""
    e = C.sum(0); loud = e > np.percentile(e, 95) * 0.15
    X = C - C.mean(0, keepdims=True)
    X /= (np.linalg.norm(X, axis=0, keepdims=True) + 1e-9)
    X[:, ~loud] = 0
    return X

def transform(Cs, speed, pitch_st):
    """make the sample look like the song: time-scale by 1/speed, pitch shift by pitch_st (CQT bin shift)"""
    n = Cs.shape[1]; m = int(round(n / speed))
    idx = np.linspace(0, n - 1, m)
    lo = np.floor(idx).astype(int); hi = np.minimum(lo + 1, n - 1); w = idx - lo
    T = Cs[:, lo] * (1 - w) + Cs[:, hi] * w
    k = int(round(pitch_st * BPO / 12))
    out = np.zeros_like(T)
    if k >= 0: out[k:] = T[:NB - k]
    else: out[:NB + k] = T[-k:]
    return out

def slide(P, S):
    """mean frame-correlation of window P at every offset of S"""
    w = P.shape[1]; n = S.shape[1] - w
    if n <= 0: return np.zeros(1)
    D = P.T @ S; sc = np.zeros(n)
    for k in range(w): sc += D[k, k:k + n]
    return sc / w

def score(Xg, Xs_t, wins):
    return float(np.mean(sorted([slide(Xg[:, a:b], Xs_t).max() for a, b in wins])[len(wins) // 3:]))  # robust: drop worst third

def beats_of(who):
    yd = librosa.load(f"{E}/stems/{who}/drums.wav", sr=SR)[0]
    oenv = librosa.onset.onset_strength(y=yd, sr=SR, hop_length=HOP)
    tempo, b = librosa.beat.beat_track(onset_envelope=oenv, sr=SR, hop_length=HOP, tightness=300)
    return float(np.atleast_1d(tempo)[0]), librosa.frames_to_time(b, sr=SR, hop_length=HOP)

if __name__ == "__main__":
    ts, bs = beats_of('sample'); tg, bg = beats_of('song')
    Cs = cqt(load_mix('sample', ARGS.sample_stems.split(','))); Cg = cqt(load_mix('song', ARGS.song_stems.split(','))); Xg = prep(Cg)
    fpb = 60 / tg * SR / HOP                      # frames per song beat
    # 2-beat windows every 2 beats for the global search
    wins = [(int(t * SR / HOP), int(t * SR / HOP + 2 * fpb)) for t in bg[::2] if t * SR / HOP + 2 * fpb < Cg.shape[1]]
    s0 = tg / ts
    # coordinate search: pitch at s0, then speed, then pitch again
    def ev(s, p): return score(Xg, prep(transform(Cs, s, p)), wins)
    if ARGS.speed:
        s1 = ARGS.speed; p2 = ARGS.pitch if ARGS.pitch is not None else 12 * np.log2(s1); best = ev(s1, p2); sp = [(best, p2)]
    else:
        ps = np.arange(-7, 3.01, 1 / 3)
        sp = [(ev(s0, p), p) for p in ps]; p1 = max(sp)[1]
        ss = np.arange(s0 * 0.97, s0 * 1.03, 0.0025)
        sv = [(ev(s, p1), s) for s in ss]; s1 = max(sv)[1]
        sp2 = [(ev(s1, p), p) for p in np.arange(p1 - 1, p1 + 1.01, 1 / 6)]; best, p2 = max(sp2)
    linked = 12 * np.log2(s1)
    mode = "varispeed" if abs(p2 - linked) < 0.4 else "stretch+pitch"
    print(f"tempo sample {ts:.2f} song {tg:.2f} -> ratio {s0:.4f}")
    print(f"speed {s1:.4f}  pitch {p2:+.2f} st  linked {linked:+.2f} st  -> {mode}  (score {best:.3f})")
    print("pitch curve:", " ".join(f"{p:+.1f}:{v:.2f}" for v, p in sp[::3]))

    # ---- beat-level chop map ------------------------------------------------------------
    Xs = prep(transform(Cs, s1, p2))
    grid = np.concatenate([np.linspace(bg[i], bg[i + 1], ARGS.div, endpoint=False) for i in range(len(bg) - 1)] + [bg[-1:]])
    if ARGS.song_range:
        r0, r1 = map(float, ARGS.song_range.split(',')); grid = grid[(grid >= r0) & (grid <= r1)]
    bg = grid
    beats = []
    steps = [(i, t, int(t * SR / HOP), int(bg[i + 1] * SR / HOP)) for i, t in enumerate(bg[:-1])]
    steps = [x for x in steps if x[3] - x[2] >= 4 and x[3] <= Xg.shape[1]]
    L = min(Xs.shape[1] - (x[3] - x[2]) for x in steps)
    SC = np.stack([slide(Xg[:, a:b], Xs)[:L] for _, _, a, b in steps])          # steps x source offsets
    if ARGS.viterbi is not None:
        lam = ARGS.viterbi; V = SC[0].copy(); back = []
        for k in range(1, len(steps)):
            d = steps[k][2] - steps[k - 1][2]                                       # frames between steps
            cont = np.full(L, -1e9); cont[d:] = V[:L - d]
            jmp = V.max() - lam; jarg = int(V.argmax())
            choose_cont = cont >= jmp
            back.append(np.where(choose_cont, np.arange(L) - d, jarg))
            V = SC[k] + np.maximum(cont, jmp)
        path = [int(V.argmax())]
        for bk in reversed(back): path.append(int(bk[path[-1]]))
        path = path[::-1]
    else:
        path = [int(r.argmax()) for r in SC]
    for (i, t, a, b), o, row in zip(steps, path, SC):
        sc = row; src = o * HOP / SR * s1      # position in ORIGINAL sample time
        beats.append({"i": i, "t": round(float(t), 3), "t1": round(float(bg[i + 1]), 3), "src": round(src, 3), "score": round(float(row[o]), 3),
                      "active": bool(row[o] > 0.25)})
    # segment into runs where source advances ~ one sample-beat per song-beat
    spb_src = 60 / ts / ARGS.div                       # one grid step in sample time
    chops = []; cur = None
    for b in beats:
        if not b["active"]:
            cur = None; continue
        if cur and abs((b["src"] - cur["_last"]) - (b["t"] - cur["_lt"]) * s1) < 0.12 * spb_src:
            cur["t1"] = b["t1"]; cur["src1"] = round(b["src"] + (b["t1"] - b["t"]) * s1, 3); cur["_last"] = b["src"]; cur["_lt"] = b["t"]; cur["n"] += 1
        else:
            cur = {"t0": b["t"], "t1": b["t1"], "src0": b["src"], "src1": round(b["src"] + (b["t1"] - b["t"]) * s1, 3), "_last": b["src"], "_lt": b["t"], "n": 1}
            chops.append(cur)
    # label by source start (same source start within half a beat -> same label)
    labels = []
    for c in chops:
        for lab, s in labels:
            if abs(s - c["src0"]) < 0.5 * spb_src: c["label"] = lab; break
        else:
            lab = f"A{len(labels) + 1}"; labels.append((lab, c["src0"])); c["label"] = lab
        c.pop("_last"); c.pop("_lt")
    out = {"tempo": {"sample": round(ts, 2), "song": round(tg, 2), "sample_beats": [round(float(x), 3) for x in bs], "song_beats": [round(float(x), 3) for x in bg]},
           "speed": round(float(s1), 4), "pitch_st": round(float(p2), 2), "linked_st": round(float(linked), 2), "mode": mode, "match_score": round(best, 3),
           "beats": beats, "chops": chops}
    json.dump(out, open(f"{E}/forensics.json", "w"), indent=1)
    print(f"{len(beats)} beats, {sum(b['active'] for b in beats)} matched, {len(chops)} chops")
    for c in chops: print(f"  {c['label']:4s} song {c['t0']:6.2f}-{c['t1']:6.2f} ({c['n']:2d} beats)  <- sample {c['src0']:6.2f}-{c['src1']:6.2f}")
