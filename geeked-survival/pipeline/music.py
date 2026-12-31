"""Original, royalty-free background bed: a dreamy synth-pop/electro loop (numpy synthesis).

The reference accounts sit a catchy electro track very low under the narration. Swap
in your own licensed track with --music path/to/file when posting for real.
"""
import numpy as np

SR = 44100


def _note(f, dur, sr=SR, kind="saw", amp=0.2, attack=0.01, release=0.15):
    t = np.arange(int(dur * sr)) / sr
    if kind == "saw":
        sig = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 8))
    elif kind == "square":
        sig = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 9, 2))
    else:
        sig = np.sin(2 * np.pi * f * t)
    env = np.minimum(1, t / attack) * np.exp(-np.maximum(0, t - attack) / release)
    return sig * env * amp


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


def music_bed(seconds, bpm=124, seed=1):
    beat = 60 / bpm
    n = int(seconds * SR) + SR
    out = np.zeros(n)
    # i - vi - IV - V style loop in A minor: Am F C G
    chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    bass = [45, 41, 48, 43]
    arp_pat = [0, 1, 2, 1, 2, 0, 1, 2]
    bar = 4 * beat
    t = 0.0
    i = 0
    while t < seconds + bar:
        ch, b = chords[i % 4], bass[i % 4]
        s = int(t * SR)
        # pad
        for m in ch:
            pad = _note(midi(m), bar, kind="saw", amp=0.025, attack=0.3, release=3.0)
            out[s:s + len(pad)] += pad[: max(0, n - s)]
        # bass on 8ths
        for k in range(8):
            ss = int((t + k * beat / 2) * SR)
            x = _note(midi(b - 12), beat / 2, kind="square", amp=0.06, release=0.12)
            out[ss:ss + len(x)] += x[: max(0, n - ss)]
        # arp on 16ths
        for k in range(16):
            ss = int((t + k * beat / 4) * SR)
            m = ch[arp_pat[k % 8]] + 12
            x = _note(midi(m), beat / 4, kind="saw", amp=0.03, release=0.07)
            out[ss:ss + len(x)] += x[: max(0, n - ss)]
        # kick on every beat, hat on off-beats
        for k in range(4):
            ss = int((t + k * beat) * SR)
            kt = np.arange(int(0.25 * SR)) / SR
            kick = np.sin(2 * np.pi * (50 + 90 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 14) * 0.25
            out[ss:ss + len(kick)] += kick[: max(0, n - ss)]
            hs = int((t + k * beat + beat / 2) * SR)
            rng = np.random.default_rng(seed + k)
            ht = np.arange(int(0.05 * SR)) / SR
            hat = rng.standard_normal(len(ht)) * np.exp(-ht * 90) * 0.035
            hat = np.diff(hat, prepend=0)  # crude high-pass
            out[hs:hs + len(hat)] += hat[: max(0, n - hs)]
        t += bar
        i += 1
    out = out[: int(seconds * SR)]
    # gentle fade in/out
    f = int(0.5 * SR)
    out[:f] *= np.linspace(0, 1, f)
    out[-f:] *= np.linspace(1, 0, f)
    return out / (np.max(np.abs(out)) + 1e-9)
