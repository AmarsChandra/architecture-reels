"""Audio toolkit: code-composed music stems + SFX library + final mixer.

Everything is rendered locally:
  * Music is written as MIDI by code and rendered through the FluidR3 GM
    orchestral soundfont (real sampled instruments), then reverb/EQ'd with
    Spotify's pedalboard.
  * SFX are either soundfont hits (orchestra hit, timpani, crash, bells,
    woodblock...) or synthesized (whooshes, pops, swishes, clicks).
"""
import os, subprocess, tempfile, random
import numpy as np
import mido
import soundfile as sf
from pedalboard import Pedalboard, Reverb, Compressor, HighpassFilter, LowpassFilter, Gain, Limiter, LowShelfFilter, HighShelfFilter, PeakFilter

SR = 44100
SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(os.path.dirname(HERE), "assets", "audio")


# --------------------------------------------------------------------------
# MIDI rendering
# --------------------------------------------------------------------------
class Song:
    """Tiny sequencer: add notes in beats, render through fluidsynth."""

    def __init__(self, bpm=110):
        self.bpm = bpm
        self.tracks = {}  # ch -> (program, [(start_beat, dur_beat, note, vel)])

    def inst(self, ch, program):
        self.tracks.setdefault(ch, [program, []])[0] = program
        return ch

    def note(self, ch, start, dur, note, vel=90):
        self.tracks[ch][1].append((start, dur, note, vel))

    def chord(self, ch, start, dur, notes, vel=80):
        for n in notes:
            self.note(ch, start, dur, n, vel)

    def render(self, out_wav, gain=0.6):
        tpb = 480
        mid = mido.MidiFile(ticks_per_beat=tpb)
        meta = mido.MidiTrack(); mid.tracks.append(meta)
        meta.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm)))
        for ch, (prog, notes) in self.tracks.items():
            tr = mido.MidiTrack(); mid.tracks.append(tr)
            if ch != 9:
                tr.append(mido.Message("program_change", channel=ch, program=prog, time=0))
            ev = []
            for s, d, n, v in notes:
                ev.append((int(s * tpb), 1, n, v))
                ev.append((int((s + d) * tpb), 0, n, 0))
            ev.sort(key=lambda e: (e[0], e[1]))
            last = 0
            for t, on, n, v in ev:
                msg = "note_on" if on else "note_off"
                tr.append(mido.Message(msg, channel=ch, note=int(n), velocity=int(v), time=t - last))
                last = t
        with tempfile.NamedTemporaryFile(suffix=".mid", delete=False) as f:
            mid.save(f.name)
            subprocess.run(["fluidsynth", "-ni", "-g", str(gain), "-r", str(SR), "-F", out_wav, SF2, f.name],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        a, _ = sf.read(out_wav, dtype="float32", always_2d=True)
        return a


def beats(bpm, sec):
    return sec * bpm / 60.0


# GM programs
PIZZ, STRINGS, TREM, BASSOON, CLARINET, CELESTA, GLOCK, MUSICBOX, TIMP, CHOIR, ORCHHIT, TUBBELL, OBOE, HARP, CELLO, CONTRABASS, BRASS, FLUTE, MARIMBA, KOTO, SHAKU = \
    45, 48, 44, 70, 71, 8, 9, 10, 47, 52, 55, 14, 68, 46, 42, 43, 61, 73, 12, 107, 77
# Drum keys (channel 9)
KICK, SNARE, CLHAT, CRASH, RIDE, WOODLO, WOODHI, SHAKER, TRIANGLE, TAMB = 36, 38, 42, 49, 51, 77, 76, 70, 81, 54

D = 62  # D4


def _scale(root, minor=True):
    steps = [0, 2, 3, 5, 7, 8, 10] if minor else [0, 2, 4, 5, 7, 9, 11]
    return [root + s for s in steps]


# Chord roots relative to D minor: i, VI, iv, V
PROG = [(0, "m"), (0, "m"), (-4, "M"), (-5, "7"), (0, "m"), (-7, "m"), (-5, "7"), (0, "m")]


def _triad(root, kind):
    if kind == "m":
        return [root, root + 3, root + 7]
    if kind == "M":
        return [root, root + 4, root + 7]
    return [root, root + 4, root + 7, root + 10]  # dominant 7


def stem_mischief(seconds, bpm=112, seed=1, flavor="generic"):
    """Sneaky, bouncy pizzicato + bassoon groove (the main 'story' bed)."""
    rnd = random.Random(seed)
    s = Song(bpm)
    pz = s.inst(0, PIZZ); bn = s.inst(1, BASSOON); cel = s.inst(2, CELESTA); dr = 9
    gl = s.inst(5, GLOCK)
    s.tracks[9] = [0, []]
    lead2 = s.inst(3, {"japan": SHAKU, "china": KOTO}.get(flavor, CLARINET))
    harp = s.inst(4, {"japan": KOTO}.get(flavor, HARP))
    nb = int(beats(bpm, seconds)) + 4
    # sneaky bassoon motif (scale degrees in D minor) - two 2-bar phrases
    sc = _scale(50)  # D3 bassoon register
    motifs = [
        [(0, 0, .5), (.5, 2, .5), (1, 3, .5), (1.5, 4, .5), (2, 3, .5), (3, 1, .5), (3.5, 0, .5)],
        [(0, 4, .5), (1, 3, .25), (1.25, 2, .25), (1.5, 1, .5), (2, 0, .5), (2.5, -1, .5), (3, 0, 1)],
        [(0, 0, .5), (1, 0, .5), (1.5, 2, .5), (2, 4, .75), (3, 5, .5), (3.5, 4, .5)],
        [(0, 3, .5), (0.5, 4, .5), (1, 3, .5), (1.5, 2, .5), (2, 1, 1), (3.5, -1, .5)],
    ]

    def deg(d, base_sc):
        o, i = divmod(d, 7)
        return base_sc[i] + 12 * o

    for bar in range(nb // 4):
        b0 = bar * 4
        root, kind = PROG[bar % 8]
        tri = _triad(50 + root, kind)
        # oom-pah pizzicato
        s.note(pz, b0, .4, tri[0] - 12, 100)
        s.chord(pz, b0 + 1, .3, [tri[1], tri[2]], 72)
        s.note(pz, b0 + 2, .4, tri[0] - 5 if kind != "M" else tri[0] - 12, 95)
        s.chord(pz, b0 + 3, .3, [tri[1], tri[2]], 72)
        section = (bar // 8) % 3
        # bassoon melody bars 0-3 of each 8, lead2 answers in 4-7
        m = motifs[(bar % 8) // 2 % 4] if bar % 2 == 0 else None
        if m:
            tgt = bn if (bar % 8) < 4 else lead2
            off = 0 if tgt == bn else 12
            for st, d, du in m:
                s.note(tgt, b0 + st, du * .8, deg(d, sc) + off, 88 if tgt == bn else 70)
                s.note(gl, b0 + st, du * .5, deg(d, sc) + 36, 42)  # glock sparkle doubling
        # celesta sparkle on top in sections 1,2
        if section > 0 and bar % 2 == 1:
            for i, n in enumerate([tri[2] + 24, tri[1] + 24, tri[0] + 24, tri[1] + 24]):
                s.note(cel, b0 + 2 + i * .5, .4, n, 55)
        # harp / koto rolls at phrase starts
        if bar % 8 == 0:
            for i, n in enumerate(tri + [tri[0] + 12, tri[1] + 12]):
                s.note(harp, b0 + i * .12, 1.5, n + 12, 60)
        # light percussion
        for k in range(4):
            s.note(dr, b0 + k + .5, .1, SHAKER, 38 + rnd.randint(0, 10))
        s.note(dr, b0, .1, WOODLO, 60)
        if bar % 2 == 1:
            s.note(dr, b0 + 3.5, .1, WOODHI, 55)
        if bar % 8 == 0:
            s.note(dr, b0, .5, KICK, 70)
    return s


def stem_dark(seconds, bpm=112, seed=2):
    """Ominous low strings + music box: for creepy / sad beats."""
    s = Song(bpm)
    st = s.inst(0, STRINGS); vc = s.inst(1, CONTRABASS); mb = s.inst(2, CELESTA); tp = s.inst(3, TIMP); ch = s.inst(4, CHOIR)
    s.tracks[9] = [0, []]
    nb = int(beats(bpm, seconds)) + 8
    prog = [(0, "m"), (-4, "M"), (-7, "m"), (-5, "7")]
    tune = [69, 65, 67, 64, 65, 62, 64, 61]
    for bar in range(nb // 8):
        b0 = bar * 8
        root, kind = prog[bar % 4]
        tri = _triad(50 + root, kind)
        s.chord(st, b0, 7.8, [tri[0], tri[1] + 12, tri[2]], 62)
        s.note(vc, b0, 7.8, tri[0] - 12, 80)
        s.note(tp, b0, 1, tri[0] - 12, 70)
        if bar % 2 == 1:
            s.chord(ch, b0, 7.5, [tri[0] + 12, tri[2] + 12], 40)
        for i in range(4):
            s.note(mb, b0 + i * 2, 1.8, tune[(bar * 4 + i) % 8] + 12, 50)
        s.note(9, b0 + 4, .2, KICK, 55)
    return s


def stem_wonder(seconds, bpm=112, seed=3):
    """Eerie-grand: choir + strings + celesta arps for the reveal/ending."""
    s = Song(bpm)
    st = s.inst(0, STRINGS); ch = s.inst(1, CHOIR); cel = s.inst(2, CELESTA); hp = s.inst(3, HARP); tp = s.inst(4, TIMP)
    s.tracks[9] = [0, []]
    nb = int(beats(bpm, seconds)) + 8
    prog = [(0, "m"), (-2, "M"), (-4, "M"), (-5, "M")]  # Dm  C  Bb  A
    for bar in range(nb // 4):
        b0 = bar * 4
        root, kind = prog[(bar // 2) % 4]
        tri = _triad(50 + root, kind)
        if bar % 2 == 0:
            s.chord(st, b0, 7.9, [tri[0] - 12, tri[0], tri[1], tri[2]], 70)
            s.chord(ch, b0, 7.9, [tri[0] + 12, tri[1] + 12, tri[2] + 12], 55)
            s.note(tp, b0, 1, tri[0] - 12, 80)
            s.note(9, b0, 2, CRASH, 35) if bar % 8 == 0 else None
        for i in range(8):
            s.note(cel, b0 + i * .5, .45, [tri[0], tri[1], tri[2], tri[1]][i % 4] + 24 + (12 if i >= 4 else 0), 52)
        s.note(hp, b0, 2, tri[0], 60)
    return s


def stem_drumroll(seconds, bpm=112):
    """Snare roll building into the wheel landing."""
    s = Song(bpm)
    s.tracks[9] = [0, []]
    n = int(beats(bpm, seconds) * 8)
    for i in range(n):
        v = int(30 + 80 * (i / n) ** 1.5)
        s.note(9, i / 8, .1, SNARE, v)
    tp = s.inst(0, TIMP)
    for i in range(int(beats(bpm, seconds))):
        s.note(tp, i, .9, 38, 40 + i * 3)
    st = s.inst(1, TREM)
    s.chord(st, 0, beats(bpm, seconds), [50, 53, 57], 55)
    return s


def fx_post(a, kind="music"):
    if kind == "music":
        board = Pedalboard([HighpassFilter(60), Reverb(room_size=0.45, wet_level=0.18, dry_level=0.85, width=1.0),
                            LowShelfFilter(cutoff_frequency_hz=150, gain_db=1.5), HighShelfFilter(cutoff_frequency_hz=2500, gain_db=8), PeakFilter(cutoff_frequency_hz=300, gain_db=-3, q=0.8),
                            Compressor(threshold_db=-18, ratio=2.5, attack_ms=10, release_ms=200)])
    else:
        board = Pedalboard([Reverb(room_size=0.3, wet_level=0.12, dry_level=0.95)])
    return board(a.T, SR).T


def build_music_stems(seconds, out_dir, flavor="generic", bpm=112):
    os.makedirs(out_dir, exist_ok=True)
    out = {}
    for name, fn in [("mischief", lambda: stem_mischief(seconds, bpm, flavor=flavor)), ("dark", lambda: stem_dark(seconds, bpm)),
                     ("wonder", lambda: stem_wonder(seconds, bpm)), ("drumroll", lambda: stem_drumroll(8, bpm))]:
        p = os.path.join(out_dir, f"{name}.wav")
        a = fn().render(p)
        a = fx_post(a)
        a = a / (np.max(np.abs(a)) + 1e-9) * 0.8
        sf.write(p, a, SR)
        out[name] = p
    return out


# --------------------------------------------------------------------------
# SFX
# --------------------------------------------------------------------------
def _env(n, a=0.005, r=0.2, curve=3.0):
    t = np.arange(n) / SR
    att = np.clip(t / max(a, 1e-4), 0, 1)
    dec = np.exp(-curve * np.clip(t - a, 0, None) / max(r, 1e-4))
    return att * dec


def _st(x):
    return np.stack([x, x], 1).astype(np.float32)


def _bandnoise(n, f0, f1, q=2.0, seed=0):
    """Noise through a time-varying band-pass (sweep f0->f1)."""
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    out = np.zeros(n)
    hop = 1024
    win = np.hanning(2 * hop)
    for i in range(0, n - 2 * hop, hop):
        seg = x[i:i + 2 * hop] * win
        fr = i / n
        fc = f0 * (f1 / f0) ** fr
        S = np.fft.rfft(seg)
        freqs = np.fft.rfftfreq(2 * hop, 1 / SR)
        H = 1 / (1 + ((freqs - fc) / (fc / q)) ** 2)
        out[i:i + 2 * hop] += np.fft.irfft(S * H, 2 * hop)
    return out / (np.max(np.abs(out)) + 1e-9)


def sfx_whoosh(dur=0.45, f0=300, f1=3000, seed=0):
    n = int(dur * SR)
    x = _bandnoise(n, f0, f1, q=1.5, seed=seed)
    t = np.linspace(0, 1, n)
    env = np.sin(np.pi * np.clip(t, 0, 1)) ** 1.5
    x = x * env
    L = x; R = np.roll(x, int(0.004 * SR))
    return np.stack([L, R], 1).astype(np.float32) * 0.8


def sfx_pop(f0=900, f1=300, dur=0.09):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(n, .002, dur * .5, 4)
    return _st(x * 0.7)


def sfx_click(dur=0.03, f=2500, seed=1):
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    x = (rng.standard_normal(n) * 0.5 + np.sin(2 * np.pi * f * np.arange(n) / SR)) * _env(n, .0005, .008, 5)
    return _st(x * 0.6)


def sfx_boom(dur=1.2, f0=90, f1=35):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(n, .003, .35, 3)
    rng = np.random.default_rng(3)
    x += rng.standard_normal(n) * _env(n, .001, .03, 5) * 0.3
    return _st(np.tanh(x * 1.6) * 0.8)


def sfx_slash(dur=0.35):
    a = sfx_whoosh(dur, 2500, 9000, seed=7)
    n = a.shape[0]; t = np.arange(n) / SR
    ring = np.sin(2 * np.pi * 3200 * t) * _env(n, .1, .25, 3) * 0.25 + np.sin(2 * np.pi * 4700 * t) * _env(n, .1, .2, 3) * 0.15
    return a + _st(ring)


def sfx_squish(dur=0.35, seed=4):
    n = int(dur * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    f = 180 + 120 * np.sin(2 * np.pi * 9 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * rng.standard_normal(n) * 0.3)
    x = np.tanh(x * 3) * _env(n, .01, .2, 2)
    return _st(x * 0.6)


def sfx_type(n_keys=10, gap=0.085, seed=5):
    rng = np.random.default_rng(seed)
    out = np.zeros((int((n_keys * gap + .2) * SR), 2), np.float32)
    for i in range(n_keys):
        c = sfx_click(0.025, 1800 + rng.integers(0, 1500), seed=i) * (0.6 + 0.4 * rng.random())
        s = int((i * gap + rng.random() * 0.02) * SR)
        out[s:s + len(c)] += c
    return out


def sfx_dig(n=3, seed=6):
    out = np.zeros((int(n * 0.45 * SR + SR * .3), 2), np.float32)
    for i in range(n):
        x = _bandnoise(int(.25 * SR), 600, 200, q=1, seed=seed + i) * _env(int(.25 * SR), .005, .1, 3)
        s = int(i * .45 * SR)
        out[s:s + len(x)] += _st(x * .6)
    return out


def _gm_hit(name, build, seconds=3.0):
    s = Song(120)
    build(s)
    p = os.path.join(tempfile.gettempdir(), f"_sfx_{name}.wav")
    a = s.render(p, gain=0.9)
    return a[: int(seconds * SR)]


def build_sfx_library(out_dir=ASSETS):
    os.makedirs(out_dir, exist_ok=True)
    lib = {
        "whoosh": sfx_whoosh(0.45, 250, 3500, 0),
        "whoosh_fast": sfx_whoosh(0.28, 500, 6000, 1),
        "whoosh_big": sfx_whoosh(0.8, 150, 2500, 2),
        "pop": sfx_pop(),
        "pop_hi": sfx_pop(1400, 600, .07),
        "tick": sfx_click(0.03, 2600, 1),
        "boom": sfx_boom(),
        "slash": sfx_slash(),
        "squish": sfx_squish(),
        "typing": sfx_type(10),
        "dig": sfx_dig(3),
    }

    def hit(s):
        s.inst(0, ORCHHIT); s.chord(0, 0, 1.5, [50, 57, 62], 127)
        s.inst(1, TIMP); s.note(1, 0, 2, 38, 127)
        s.tracks[9] = [0, []]; s.note(9, 0, 3, CRASH, 110); s.note(9, 0, .5, KICK, 127)
    lib["reveal_hit"] = _gm_hit("reveal", hit, 3.5)

    def ding(s):
        s.inst(0, TUBBELL); s.note(0, 0, 3, 76, 110)
        s.inst(1, GLOCK); s.note(1, 0, 2, 88, 90)
    lib["ding"] = _gm_hit("ding", ding, 3)

    def bell(s):
        s.inst(0, GLOCK)
        for i in range(3):
            s.note(0, i * .25, .3, 93, 100)
    lib["little_bell"] = _gm_hit("lbell", bell, 2)

    def gong(s):
        s.inst(0, TUBBELL); s.chord(0, 0, 4, [38, 45, 50], 127)
        s.tracks[9] = [0, []]; s.note(9, 0, 4, 52, 127); s.note(9, 0, 4, 57, 110)
    lib["gong"] = _gm_hit("gong", gong, 4)

    def thud(s):
        s.inst(0, TIMP); s.note(0, 0, 1, 33, 127)
        s.tracks[9] = [0, []]; s.note(9, 0, .5, KICK, 127)
    lib["thud"] = _gm_hit("thud", thud, 1.5)

    def stab(s):  # comedic "uh-oh" two-note
        s.inst(0, BASSOON); s.note(0, 0, .35, 50, 120); s.note(0, .5, .8, 49, 120)
        s.inst(1, PIZZ); s.note(1, 0, .3, 38, 120); s.note(1, .5, .3, 37, 120)
    lib["uhoh"] = _gm_hit("uhoh", stab, 2)

    def sparkle(s):
        s.inst(0, CELESTA)
        for i, n in enumerate([74, 78, 81, 86, 90, 93]):
            s.note(0, i * .08, .6, n, 90)
    lib["sparkle"] = _gm_hit("sparkle", sparkle, 2.5)

    def sad(s):  # sad trombone-ish descending
        s.inst(0, 57)
        for i, n in enumerate([55, 54, 53]):
            s.note(0, i * .45, .45, n, 100)
        s.note(0, 1.35, 1.2, 52, 100)
    lib["sad"] = _gm_hit("sad", sad, 3)

    def riser(s):
        s.inst(0, 119); s.note(0, 0, 2.5, 60, 110)
    lib["riser"] = _gm_hit("riser", riser, 3)

    def wtick(s):
        s.tracks[9] = [0, []]; s.note(9, 0, .1, WOODHI, 120)
    lib["wheel_tick"] = _gm_hit("wtick", wtick, .25)

    def cheer(s):
        s.inst(0, BRASS); s.chord(0, 0, .3, [62, 66, 69], 110); s.chord(0, .35, 1.2, [62, 66, 69, 74], 120)
        s.tracks[9] = [0, []]; s.note(9, .35, 2, CRASH, 100)
    lib["fanfare"] = _gm_hit("fanfare", cheer, 3)

    for k, a in lib.items():
        a = a / (np.max(np.abs(a)) + 1e-9) * 0.9
        sf.write(os.path.join(out_dir, f"{k}.wav"), a.astype(np.float32), SR)
    return sorted(lib)


# --------------------------------------------------------------------------
# Mixer
# --------------------------------------------------------------------------
def load(p):
    a, sr = sf.read(p, dtype="float32", always_2d=True)
    if a.shape[1] == 1:
        a = np.repeat(a, 2, 1)
    if sr != SR:
        import librosa
        a = librosa.resample(a.T, orig_sr=sr, target_sr=SR).T
    return a


def db(x):
    return 10 ** (x / 20)


def peak_limit(x, ceiling, look_ms=5.0, release_ms=60.0):
    """Look-ahead brickwall limiter (no makeup gain)."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    pk = np.max(np.abs(x), axis=1) + 1e-12
    need = np.minimum(1.0, ceiling / pk)
    w = max(1, int(look_ms / 1000 * SR))
    gmin = minimum_filter1d(need, size=2 * w + 1, mode="nearest")
    gsm = uniform_filter1d(gmin, size=w, mode="nearest")
    gsm = np.minimum(gsm, minimum_filter1d(need, size=w, mode="nearest"))
    # release smoothing (only lets gain rise slowly)
    a = np.exp(-1.0 / (release_ms / 1000 * SR))
    out = np.empty_like(gsm); g = 1.0
    for i, v in enumerate(gsm):
        g = v if v < g else a * g + (1 - a) * v
        out[i] = g
    return (x * out[:, None]).astype(np.float32)


def mix(total_sec, vo_path, music_stems, music_cues, sfx_cues, out_path, vo_offset=0.0, target_lufs=-14.0):
    """music_cues: list of {t, stem, gain_db}; crossfades between stems.
       sfx_cues: list of {t, name, gain_db}."""
    import pyloudnorm as pyln
    N = int(total_sec * SR)
    bus = np.zeros((N, 2), np.float32)

    # --- voice
    vo = load(vo_path)
    vo_chain = Pedalboard([HighpassFilter(80), PeakFilter(250, -2.5, 1.0), PeakFilter(3000, 7, 0.8), HighShelfFilter(4500, 12), PeakFilter(7500, -4, 2.0),
                           Compressor(threshold_db=-20, ratio=3.5, attack_ms=5, release_ms=80), Gain(4)])
    vo = vo_chain(vo.T, SR).T
    s = int(vo_offset * SR)
    vo_full = np.zeros((N, 2), np.float32)
    vo_full[s:s + len(vo)] = vo[: N - s]
    meter = pyln.Meter(SR)
    vo_full *= db(-16 - meter.integrated_loudness(vo_full + 1e-9))

    # --- voice envelope for ducking
    env = np.abs(vo_full[:, 0])
    k = int(0.05 * SR)
    env = np.convolve(env, np.ones(k) / k, mode="same")
    duck = 1 - 0.45 * np.clip(env / (np.percentile(env, 90) + 1e-9), 0, 1)
    duck = np.convolve(duck, np.ones(int(.12 * SR)) / int(.12 * SR), mode="same")

    # --- music (crossfaded stems)
    stems = {k: load(v) for k, v in music_stems.items()}
    cues = []
    for c in sorted(music_cues, key=lambda c: c["t"]):  # merge repeats so a stem keeps playing
        if cues and cues[-1]["stem"] == c["stem"]:
            continue
        if cues and abs(cues[-1]["t"] - c["t"]) < 1e-3:
            cues[-1] = c; continue
        cues.append(c)
    mus = np.zeros((N, 2), np.float32)
    fade = int(0.6 * SR)
    for i, c in enumerate(cues):
        t0 = int(c["t"] * SR); t1 = int(cues[i + 1]["t"] * SR) if i + 1 < len(cues) else N
        if c["stem"] is None:
            continue
        st = stems[c["stem"]]
        off = int(c.get("offset", 0) * SR)  # each cue starts its stem from the top (on the downbeat)
        a0 = max(t0 - fade // 2, 0); a1 = min(t1 + fade // 2, N)
        src0 = off - (t0 - a0)
        idx = (np.arange(a1 - a0) + max(src0, 0)) % len(st)
        seg = st[idx]
        w = np.ones(a1 - a0, np.float32)
        fi = min(fade, a1 - a0)
        w[:fi] = np.linspace(0, 1, fi)
        if i + 1 < len(cues):
            w[-fi:] = np.minimum(w[-fi:], np.linspace(1, 0, fi))
        mus[a0:a1] += seg * w[:, None] * db(c.get("gain_db", 0))
    mus *= duck[:, None]
    mus *= db(-27 - meter.integrated_loudness(mus + 1e-9)) if np.any(mus) else 1

    # --- sfx
    fx = np.zeros((N, 2), np.float32)
    cache = {}
    for c in sfx_cues:
        name = c["name"]
        if name not in cache:
            cache[name] = load(os.path.join(ASSETS, f"{name}.wav"))
        a = cache[name] * db(c.get("gain_db", 0) - 8)
        t0 = int(c["t"] * SR)
        if t0 >= N:
            continue
        a = a[: N - t0]
        fx[t0:t0 + len(a)] += a
    fx = fx_post(fx, "sfx") if np.any(fx) else fx
    fx *= (0.45 + 0.55 * duck)[:, None]   # SFX tails (cymbals, reverb) step back under the voice so consonants stay clear

    bus = vo_full + mus + fx
    # master: gentle "smile" tone curve (matched against reference channel's spectrum) + glue compression
    bus = Pedalboard([LowShelfFilter(cutoff_frequency_hz=180, gain_db=2.5), PeakFilter(cutoff_frequency_hz=1100, gain_db=-4, q=0.6),
                      HighShelfFilter(cutoff_frequency_hz=3200, gain_db=3), PeakFilter(cutoff_frequency_hz=8500, gain_db=-5, q=0.7), Compressor(threshold_db=-16, ratio=2, attack_ms=15, release_ms=150)])(bus.T, SR).T
    for _ in range(3):  # loudness-normalize, then brickwall; iterate since limiting lowers loudness slightly
        bus *= db(target_lufs - meter.integrated_loudness(bus))
        bus = peak_limit(bus, db(-2.5))
    sf.write(out_path, bus.astype(np.float32), SR)
    return out_path


if __name__ == "__main__":
    print(build_sfx_library())
