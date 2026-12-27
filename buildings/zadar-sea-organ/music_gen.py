"""Writes music.wav for this project: a soft beat bed plus breathy, organ-like wave chords.
audio.py picks music.wav up automatically, so no shared file has to change.
Usage: python3 -I buildings/zadar-sea-organ/music_gen.py   (rerun after the voice step changes timing.json)"""
import json, os, numpy as np, soundfile as sf
P = os.path.dirname(os.path.abspath(__file__)); SR = 48000
tm = json.load(open(f"{P}/timing.json")); dur = tm["duration"]; T0 = [s["t0"] for s in tm["sentences"]]
n = int(dur * SR); out = np.zeros(n + SR * 4); rs = np.random.default_rng(35)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(sig, t):
    i = int(t * SR); j = min(len(out), i + len(sig)); out[i:j] += sig[: j - i]

def organ(freqs, L, att=0.6, rel=1.2, amp=0.1, breath=0.25):
    """Pipe-like tone: a few partials, slow tremolo, soft attack and release, plus filtered breath noise."""
    t = np.arange(int(L * SR)) / SR
    env = np.minimum(1, t / att) * np.minimum(1, np.maximum(0, (L - t) / rel))
    trem = 1 + 0.06 * np.sin(2 * np.pi * 5.2 * t)
    x = sum(sum(a * np.sin(2 * np.pi * f * k * t + k) for k, a in ((1, 1), (2, .45), (3, .2), (4, .08))) for f in freqs) / len(freqs)
    nz = np.convolve(rs.standard_normal(len(t)), np.ones(30) / 30, "same") * breath
    return amp * env * trem * (x + nz)

# soft beat bed for the whole video (keeps pace; ducked under the voice by audio.py)
bpm = 100; beat = 60 / bpm
bass = [48, 45, 41, 43]                      # C  A  F  G
for b in range(int(dur / beat) + 1):
    t0 = b * beat; L = int(SR * 0.25); t = np.arange(L) / SR
    add(0.30 * np.sin(2 * np.pi * (50 + 80 * np.exp(-t * 30)) * t) * np.exp(-t * 14), t0)
    if b % 4 == 0:
        bt = np.arange(int(SR * beat * 4)) / SR
        add(0.10 * np.sin(2 * np.pi * hz(bass[(b // 4) % 4] - 12) * bt) * np.exp(-bt * 0.9), t0)
    Lh = int(SR * 0.04); add(0.03 * rs.standard_normal(Lh) * np.exp(-np.arange(Lh) / SR * 90), t0 + beat / 2)

# the sea organ itself: five-pipe chords from one major scale, swelling like waves (from the "starts to sing" sentence on)
CH = [[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]]
start = T0[8] + 2.0; t = start; k = 0
while t < dur - 1.0:
    clash = T0[10] <= t < T0[11]
    rough = 1.6 if T0[13] <= t < T0[14] else 1.0
    L = 2.2 + rs.random() * 1.4
    if clash:   # random pipes, out of tune: the "broken kettle" sentence
        f = [hz(m) * (1 + rs.uniform(-0.04, 0.04)) for m in rs.integers(60, 80, 5)]
        add(organ(f, 1.2, 0.05, 0.4, 0.09, 0.5), t); t += 0.5 + rs.random() * 0.4; continue
    ch = CH[k % 4] if t >= T0[11] else CH[k % 2]
    add(organ([hz(m + 12) for m in ch], L, 0.7, 1.3, 0.11 * rough), t)
    t += L * 0.65; k += 1

out = out[:n]; out /= np.abs(out).max() + 1e-9; out *= 0.8
sf.write(f"{P}/music.wav", out.astype(np.float32), SR)
print("wrote", f"{P}/music.wav", f"{dur:.1f}s")
