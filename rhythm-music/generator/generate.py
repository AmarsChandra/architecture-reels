#!/usr/bin/env python3
"""
Rhythm "follow-along" reel generator.

Pipeline:  config.json -> timeline (levels, beats) -> chart (notes)
           -> synthesized soundtrack (wav, locked to the chart)
           -> rendered frames (Pillow) -> ffmpeg (H.264 + AAC, 1080x1920)

Usage:
  python3 generate.py [config.json] [-o out.mp4] [--preview 3.5,20,45]
"""
import argparse, json, math, os, random, subprocess, sys, wave
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SR = 44100


# ───────────────────────────── helpers ─────────────────────────────
def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, k):
    return tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3))


def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def ease_out_back(x):
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2


# ───────────────────────────── timeline + chart ─────────────────────────────
def even_bt(start, spb, n):
    return start + spb * np.arange(n + 1)


def build_timeline(cfg, beat_times=None):
    """Synthetic mode: each level has its own BPM.
    Song mode (cfg["song"]): one constant BPM, or tracked beat_times from an audio file;
    levels then ramp difficulty and scroll speed instead of tempo."""
    if "song" in cfg:
        return build_song_timeline(cfg, beat_times)
    lv0 = cfg["levels"][0]
    spb0 = 60.0 / lv0["bpm"]
    intro = dict(start=0.0, end=4 * spb0, spb=spb0, bt=even_bt(0.0, spb0, 4))   # "3, 2, 1, GO"
    t = intro["end"]
    segs = []
    for i, lv in enumerate(cfg["levels"]):
        spb = 60.0 / lv["bpm"]
        n = lv["bars"] * 4
        segs.append(dict(idx=i, lv=lv, start=t, end=t + n * spb, spb=spb, beats=n, bt=even_bt(t, spb, n)))
        t += n * spb
    outro_start = t
    total = t + cfg["outro_seconds"]
    return intro, segs, outro_start, total


def build_song_timeline(cfg, beat_times=None):
    song = cfg["song"]
    if beat_times is None:
        spb = 60.0 / song["bpm"]
        need = 4 + sum(lv["bars"] * 4 for lv in cfg["levels"]) + 1
        beat_times = song.get("offset", 0.0) + spb * np.arange(need)
    bt = np.asarray(beat_times, dtype=float)
    need = 4 + sum(lv["bars"] * 4 for lv in cfg["levels"]) + 1
    if len(bt) < need:
        raise SystemExit(f"audio clip has {len(bt)} beats, config needs {need}: use fewer bars or a longer clip")
    intro = dict(start=float(bt[0]), end=float(bt[4]), spb=float(bt[1] - bt[0]), bt=bt[:5])
    segs, i = [], 4
    for k, lv in enumerate(cfg["levels"]):
        n = lv["bars"] * 4
        b = bt[i:i + n + 1]
        segs.append(dict(idx=k, lv=lv, start=float(b[0]), end=float(b[-1]),
                         spb=float((b[-1] - b[0]) / n), beats=n, bt=b))
        i += n
    outro_start = segs[-1]["end"]
    return intro, segs, outro_start, outro_start + cfg["outro_seconds"]


def beat_time(seg, pos):
    return float(np.interp(pos, np.arange(len(seg["bt"])), seg["bt"]))


# per-difficulty knobs:   on-beat p, off-beat p, double p, hold p, 16th-burst p
DIFF = [
    (0.80, 0.00, 0.00, 0.10, 0.00),
    (0.90, 0.25, 0.08, 0.14, 0.00),
    (0.95, 0.50, 0.12, 0.16, 0.00),
    (1.00, 0.65, 0.18, 0.16, 0.06),
    (1.00, 0.85, 0.22, 0.14, 0.12),
]


def make_pattern(diff, rng):
    """A 2-bar (8-beat) pattern: list of (beat_pos, lane, hold_beats)."""
    p_on, p_off, p_dbl, p_hold, p_burst = DIFF[min(diff, 4)]
    step = 1.0 if diff == 0 else 0.5
    out, busy, last = [], [-1.0, -1.0], 1
    s = 0.0
    while s < 8 - 1e-6:
        on_beat = abs(s - round(s)) < 1e-6
        if rng.random() < (p_on if on_beat else p_off):
            if rng.random() < p_dbl:
                lanes = [0, 1]
            else:
                lane = 1 - last if rng.random() < 0.72 else last
                lanes = [lane]
            hold = 0.0
            if on_beat and s <= 5 and rng.random() < p_hold:
                hold = rng.choice([1.0, 1.5, 2.0])
            for ln in lanes:
                if busy[ln] > s - 1e-6:
                    continue
                out.append((s, ln, hold))
                busy[ln] = s + hold + (step if hold else 0)
                last = ln
            # 16th-note burst (alternating feet)
            if not hold and p_burst and rng.random() < p_burst and s + 0.5 < 8:
                ln = 1 - last
                if busy[ln] <= s + 0.25:
                    out.append((s + 0.25, ln, 0.0))
                    busy[ln] = s + 0.5
        s += step
    if not any(abs(b) < 1e-6 for b, _, _ in out):     # always land on the downbeat
        out.append((0.0, 0, 0.0))
    return sorted(out)


def build_chart(cfg, segs, hit_y, spawn_y):
    rng = random.Random(cfg["seed"])
    notes = []
    for seg in segs:
        lv = seg["lv"]
        speed = (hit_y - spawn_y) / lv["lead_time"]
        base = make_pattern(lv["difficulty"], rng)
        alt = make_pattern(lv["difficulty"], rng)
        blocks = seg["beats"] // 8 + (1 if seg["beats"] % 8 else 0)
        for b in range(blocks):
            pat = base if b % 2 == 0 else (alt if lv["difficulty"] >= 2 else base)
            mirror = lv["difficulty"] >= 3 and b % 4 >= 2
            for pos, lane, hold in pat:
                beat = b * 8 + pos
                if beat >= seg["beats"] - (0.5 if hold == 0 else hold + 0.5):
                    continue
                notes.append(dict(
                    t=beat_time(seg, beat),
                    dur=beat_time(seg, beat + hold) - beat_time(seg, beat),
                    lane=(1 - lane) if mirror else lane,
                    level=seg["idx"], speed=speed))
    notes.sort(key=lambda n: (n["t"], n["lane"]))
    # mark doubles (both lanes, same instant)
    for i in range(len(notes) - 1):
        a, b = notes[i], notes[i + 1]
        if abs(a["t"] - b["t"]) < 1e-4 and a["lane"] != b["lane"]:
            a["pair"] = b["pair"] = True
    return notes


# ───────────────────────────── audio ─────────────────────────────
def env_t(dur):
    return np.arange(int(dur * SR)) / SR


def s_kick():
    t = env_t(0.35)
    f = 48 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)


def s_clap(rng):
    t = env_t(0.22)
    n = rng.standard_normal(len(t))
    n = np.diff(n, prepend=0)
    return n * np.exp(-t * 22) * 0.35


def s_hat(rng, length=0.05):
    t = env_t(length)
    n = np.diff(rng.standard_normal(len(t)), prepend=0)
    return n * np.exp(-t * 90) * 0.18


def s_bass(freq, dur):
    t = env_t(dur)
    ph = 2 * np.pi * freq * t
    sig = 0.6 * np.sin(ph) + 0.25 * np.sign(np.sin(ph)) + 0.15 * np.sin(2 * ph)
    k = 12
    sig = np.convolve(sig, np.ones(k) / k, mode="same")
    return sig * np.minimum(1, t * 200) * np.exp(-t * 4) * 0.5


def s_pluck(freq, dur):
    dur = max(dur, 0.25)
    t = env_t(dur + 0.15)
    ph = 2 * np.pi * freq * t * (1 + 0.004 * np.sin(2 * np.pi * 6 * t))
    sig = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    decay = np.exp(-t * (3.0 if dur > 0.3 else 9.0))
    rel = np.clip((dur + 0.15 - t) / 0.15, 0, 1)
    return sig * decay * rel * np.minimum(1, t * 400) * 0.32


def s_riser(dur, rng):
    t = env_t(dur)
    n = rng.standard_normal(len(t))
    k = np.linspace(40, 2, len(t)).astype(int)
    out = np.zeros_like(n)
    cs = np.cumsum(n)
    for i in range(len(n)):                      # sweeping low-pass (moving average)
        j = max(0, i - k[i]); out[i] = (cs[i] - cs[j]) / max(1, i - j)
    sweep = np.sin(2 * np.pi * np.cumsum(np.linspace(200, 1400, len(t))) / SR)
    return (out * 2.0 + 0.15 * sweep) * (t / dur) ** 2 * 0.5


def s_beep(freq, dur=0.18):
    t = env_t(dur)
    return np.sin(2 * np.pi * freq * t) * np.exp(-t * 10) * 0.4


def add(buf, t, sig, gain=1.0):
    i = int(t * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def render_song_audio(cfg, intro, segs, notes, outro_start, total, path, audio=None, start=0.0):
    """Song mode. With `audio`: the user's own file (clip from `start`), faded out over the outro.
    Without: a quiet guide track (countdown beeps + beat clicks) for lining up the official
    sound in TikTok/Reels; set the original-audio volume to 0 when posting."""
    n = int(total * SR)
    if audio:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-i", audio, "-t", str(total),
                              "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
        buf = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768
        buf = np.pad(buf, (0, max(0, n - len(buf))))[:n]
        fade = np.clip((total - np.arange(n) / SR) / max(0.1, total - outro_start - 0.5), 0, 1)
        buf = buf * np.minimum(1, fade)
    else:
        buf = np.zeros(n + SR)
        for k in range(4):
            add(buf, float(intro["bt"][k]), s_beep(880 if k < 3 else 1320, 0.25 if k == 3 else 0.18), 0.8)
        for seg in segs:
            for b, t in enumerate(seg["bt"][:-1]):
                add(buf, float(t), s_hat(np.random.default_rng(b), 0.04), 2.5 if b % 4 == 0 else 1.2)
        buf = buf[:n]
    pcm = (np.clip(buf, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def track_beats(audio, start, seconds, bpm=None):
    """Beat-track a clip of a user-supplied song; returns beat times relative to the clip start.
    With `bpm` (the config's tempo) the tracker is guided to that pulse: it tries the tempo and
    double the tempo, keeps whichever grid is steadier, and halves a double-time grid by keeping
    the stronger of its two phases."""
    import librosa
    y, sr = librosa.load(audio, sr=22050, mono=True, offset=start, duration=seconds)
    oe = librosa.onset.onset_strength(y=y, sr=sr)
    if bpm is None:
        tempo, beats = librosa.beat.beat_track(onset_envelope=oe, sr=sr, units="time")
    else:
        best = None
        for mult in (1, 2):
            _, bt = librosa.beat.beat_track(onset_envelope=oe, sr=sr, start_bpm=bpm * mult, tightness=300,
                                            units="time")
            if len(bt) < 8:
                continue
            iv = np.diff(bt)
            got = 60 / np.median(iv)
            if mult == 2 and got > bpm * 1.6:              # double-time grid: keep the stronger phase
                frames = librosa.time_to_frames(bt, sr=sr)
                frames = np.clip(frames, 0, len(oe) - 1)
                ph = max((0, 1), key=lambda p: oe[frames[p::2]].mean())
                bt = bt[ph::2]
                iv = np.diff(bt)
            cv = iv.std() / iv.mean()
            if abs(60 / np.median(iv) / bpm - 1) < 0.15 and (best is None or cv < best[0]):
                best = (cv, bt)
        if best is None:
            raise SystemExit(f"could not lock onto ~{bpm} BPM in this clip; check the config's bpm")
        beats = best[1]
        tempo = 60 / np.median(np.diff(beats))
    print(f"tracked {len(beats)} beats, ~{float(np.atleast_1d(tempo)[0]):.1f} BPM")
    # librosa reports beats about one analysis hop late (measured +25 ms on a known drum track)
    return np.maximum(0.0, beats - 512 / sr)


def render_audio(cfg, intro, segs, notes, outro_start, total, path):
    rng = np.random.default_rng(cfg["seed"])
    buf = np.zeros(int((total + 1) * SR))
    kick, prog = s_kick(), [(45, [57, 60, 64]), (41, [57, 60, 65]),   # Am  F
                            (48, [55, 60, 64]), (43, [55, 59, 62])]   # C   G
    # countdown beeps
    for k in range(4):
        add(buf, intro["start"] + k * intro["spb"], s_beep(880 if k < 3 else 1320, 0.25 if k == 3 else 0.18))
    for seg in segs:
        shift = [0, 1, 2, 3, 5][min(seg["idx"], 4)]
        d = seg["lv"]["difficulty"]
        for b in range(seg["beats"]):
            t = seg["start"] + b * seg["spb"]
            root = prog[(b // 4) % 4][0] + shift
            add(buf, t, kick, 0.9)
            if b % 2 == 1:
                add(buf, t, s_clap(rng), 1.0)
            for h in range(2 if d < 3 else 4):
                add(buf, t + h * seg["spb"] / (2 if d < 3 else 4), s_hat(rng), 1.0 if h % 2 else 0.6)
            for e in range(2):
                add(buf, t + e * seg["spb"] / 2, s_bass(hz(root - 12 + (12 if e else 0)), seg["spb"] / 2), 0.8)
        # riser into the next level + impact on downbeat
        rdur = min(4 * seg["spb"], 2.2)
        add(buf, seg["end"] - rdur, s_riser(rdur, rng), 0.6)
        add(buf, seg["start"], kick, 0.8)
        add(buf, seg["start"], s_clap(rng), 2.0)
    # melodic "hit" sounds that follow the notes
    for n in notes:
        seg = segs[n["level"]]
        b = int((n["t"] - seg["start"]) / seg["spb"])
        shift = [0, 1, 2, 3, 5][min(n["level"], 4)]
        tones = prog[(b // 4) % 4][1]
        m = tones[0 if n["lane"] == 0 else 2] + shift + (12 if n["lane"] == 1 else 0)
        add(buf, n["t"], s_pluck(hz(m), n["dur"]), 0.9 if not n.get("pair") else 0.65)
    # outro: final hit and a fade tail
    add(buf, outro_start, kick, 1.0)
    add(buf, outro_start, s_pluck(hz(57 + 5), 1.6), 0.8)
    add(buf, outro_start, s_pluck(hz(64 + 5), 1.6), 0.6)
    buf = np.tanh(buf * 0.9)
    buf = buf / (np.max(np.abs(buf)) + 1e-9) * 0.95
    buf = buf[: int(total * SR)]
    pcm = (buf * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# ───────────────────────────── video ─────────────────────────────
W = H = 0
G = {}           # per-process globals (set in init_worker)

LANE_W, HIT_Y, NOTE_H, SPAWN_Y, FLOOR_Y = 330, 1030, 64, -90, 1450
LANE_X = (330, 750)            # lane centers
FOOT_Y = 1250


@lru_cache(maxsize=256)
def font(size):
    return ImageFont.truetype(G["cfg"]["font"], max(8, int(size)))


def text_c(img, draw, txt, cx, cy, size, fill, stroke=0, stroke_fill=(0, 0, 0), alpha=1.0):
    f = font(size)
    tw = draw.textlength(txt, font=f) + 2 * stroke
    if tw > W - 70:                                  # auto-fit long lines
        f = font(size * (W - 70) / tw)
    if alpha >= 0.999:
        draw.text((cx, cy), txt, font=f, fill=fill, anchor="mm",
                  stroke_width=stroke, stroke_fill=stroke_fill)
        return
    if alpha <= 0.01:
        return
    l, t, r, b = draw.textbbox((cx, cy), txt, font=f, anchor="mm", stroke_width=stroke)
    pad = 4
    layer = Image.new("RGBA", (r - l + 2 * pad, b - t + 2 * pad), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    a = int(255 * alpha)
    ld.text((cx - l + pad, cy - t + pad), txt, font=f, fill=fill + (a,), anchor="mm",
            stroke_width=stroke, stroke_fill=stroke_fill + (a,))
    img.alpha_composite(layer, dest=(max(0, l - pad), max(0, t - pad)))


def make_bg(lv, seed):
    top, bot, acc = rgb(lv["bg_top"]), rgb(lv["bg_bottom"]), rgb(lv["accent"])
    g = np.linspace(0, 1, FLOOR_Y)[:, None]
    grad = (np.array(top)[None, :] * (1 - g) + np.array(bot)[None, :] * g)
    arr = np.zeros((H, W, 3), dtype=np.uint8)
    arr[:FLOOR_Y] = grad[:, None, :].astype(np.uint8)
    arr[FLOOR_Y:] = np.array(mix(bot, (0, 0, 0), 0.45), dtype=np.uint8)
    img = Image.fromarray(arr).convert("RGBA")
    d = ImageDraw.Draw(img)
    rng = random.Random(seed)
    # hanging spikes (top) + ground spikes (behind feet)
    dark = mix(top, (0, 0, 0), 0.45)
    x = -40
    while x < W + 40:
        w = rng.randint(50, 110); h = rng.randint(90, 260)
        d.polygon([(x, 0), (x + w, 0), (x + w / 2, h)], fill=dark)
        x += w * 0.7
    dark2 = mix(bot, (0, 0, 0), 0.25)
    x = -40
    while x < W + 40:
        w = rng.randint(60, 130); h = rng.randint(120, 320)
        d.polygon([(x, FLOOR_Y), (x + w, FLOOR_Y), (x + w / 2, FLOOR_Y - h)], fill=dark2)
        x += w * 0.65
    d.rectangle([0, FLOOR_Y, W, FLOOR_Y + 4], fill=mix(acc, bot, 0.35))
    return img


def init_worker(cfg, segs, intro, notes, outro_start, total):
    global W, H
    W, H = cfg["width"], cfg["height"]
    G.update(cfg=cfg, segs=segs, intro=intro, notes=notes, outro=outro_start, total=total)
    G["bgs"] = [make_bg(s["lv"], cfg["seed"] + i) for i, s in enumerate(segs)]
    G["lane_cols"] = [rgb(l["color"]) for l in cfg["lanes"]]
    G["note_t"] = np.array([n["t"] for n in notes])
    G["grid"] = np.unique(np.concatenate([intro["bt"]] + [s["bt"] for s in segs]))
    rng = random.Random(cfg["seed"] * 3)
    G["shards"] = []
    for i in range(34):
        side = rng.choice([0, 1])
        x = rng.uniform(-30, 170) if side == 0 else rng.uniform(910, W + 30)
        G["shards"].append(dict(x=x, y0=rng.uniform(0, FLOOR_Y), v=rng.uniform(25, 70),
                                s=rng.uniform(18, 46), rot=rng.uniform(0, 6.28),
                                vr=rng.uniform(-1.2, 1.2), k=rng.uniform(0.55, 1.0)))


def seg_at(t):
    segs = G["segs"]
    if t < segs[0]["start"]:
        return segs[0]
    for s in segs:
        if t < s["end"]:
            return s
    return segs[-1]


def beat_phase(t):
    if t >= G["outro"]:
        return 1.0
    g = G["grid"]
    i = int(np.searchsorted(g, t, side="right")) - 1
    if i < 0:
        return ((t - g[0]) / (g[1] - g[0])) % 1.0
    if i >= len(g) - 1:
        return 1.0
    return (t - g[i]) / (g[i + 1] - g[i])


def curl_amount(lane, t):
    """0 = relaxed, 1 = toes fully curled."""
    c = 0.0
    nt = G["note_t"]
    i0 = max(0, np.searchsorted(nt, t - 3.0))
    i1 = np.searchsorted(nt, t + 0.06)
    for n in G["notes"][i0:i1]:
        if n["lane"] != lane:
            continue
        dt = t - n["t"]
        hold = max(n["dur"], 0.09)
        if -0.05 <= dt < 0:
            c = max(c, 1 + dt / 0.05)
        elif 0 <= dt <= hold:
            c = 1.0
        elif hold < dt < hold + 0.14:
            c = max(c, 1 - (dt - hold) / 0.14)
    return c


def draw_foot(d, cx, lane, c, col, t, leg_to=None):
    """Cartoon foot seen from above: sole + 5 toes. Curling pulls the toes down/in."""
    outline = mix(col, (0, 0, 0), 0.55)
    light = mix(col, (255, 255, 255), 0.45)
    dark = mix(col, (0, 0, 0), 0.25)
    bob = 4 * math.sin(t * 3 + lane)              # idle breathing
    top = FOOT_Y - 70 + 30 * c + bob
    bw, bh = 250, 250 - 30 * c
    # ankle cuff
    bottom = FLOOR_Y + 10 if leg_to is None else leg_to       # leg_to: run the ankle off-frame
    d.rounded_rectangle([cx - 95, FLOOR_Y - 40, cx + 95, bottom], 22, fill=outline)
    d.rounded_rectangle([cx - 88, FLOOR_Y - 34, cx + 88, bottom - 8], 18, fill=dark)
    # sole
    d.rounded_rectangle([cx - bw / 2 - 7, top - 7, cx + bw / 2 + 7, top + bh + 7], 110, fill=outline)
    d.rounded_rectangle([cx - bw / 2, top, cx + bw / 2, top + bh], 104, fill=col)
    d.ellipse([cx - 80, top + 70, cx + 80, top + 70 + 90 - 15 * c], fill=light)   # pad
    # face on the sole: eyes squeeze shut when curled
    ey = top + 40
    for ex in (cx - 45, cx + 45):
        if c > 0.5:
            d.line([ex - 14, ey, ex, ey + 8, ex + 14, ey], fill=outline, width=6, joint="curve")
        else:
            d.ellipse([ex - 9, ey - 11, ex + 9, ey + 11], fill=outline)
    mo = top + 120 - 10 * c
    if c > 0.5:
        d.ellipse([cx - 16, mo - 4, cx + 16, mo + 22], fill=outline)
    else:
        d.arc([cx - 26, mo - 22, cx + 26, mo + 12], 20, 160, fill=outline, width=6)
    # toes: big toe on the inner side
    sizes = [76, 64, 58, 54, 46]
    order = sizes if lane == 1 else sizes[::-1]
    xs = np.linspace(cx - 102, cx + 102, 5)
    for i, (x, r) in enumerate(zip(xs, order)):
        arc = abs(i - 2) * 9
        rr = r * (1 - 0.18 * c) / 2
        ty = top - rr * 0.65 + arc + 46 * c + (3 * math.sin(t * 7 + i) if c < 0.1 else 0)
        d.ellipse([x - rr - 5, ty - rr - 5, x + rr + 5, ty + rr + 5], fill=outline)
        d.ellipse([x - rr, ty - rr, x + rr, ty + rr], fill=col)
        nail = rr * 0.45
        d.ellipse([x - nail, ty - rr * 0.75, x + nail, ty - rr * 0.75 + nail * 1.3], fill=light)
        if c > 0.6:                                   # toe-claws pop out when curled
            d.polygon([(x - 6, ty - rr - 2), (x + 6, ty - rr - 2), (x, ty - rr - 16)], fill=(255, 255, 255))


def draw_face(d, curls, cols, skin, t):
    """Big cartoon face spanning both lanes; each cheek puffs out on its lane's notes."""
    outline = mix(skin, (0, 0, 0), 0.6)
    shade = mix(skin, (0, 0, 0), 0.12)
    cx, cy = W // 2, 1265 + 4 * math.sin(t * 2.5)
    fw, fh = 330, 215
    # ears
    for sx in (-1, 1):
        ex = cx + sx * (fw - 10)
        d.ellipse([ex - 48, cy - 70, ex + 48, cy + 40], fill=outline)
        d.ellipse([ex - 40, cy - 62, ex + 40, cy + 32], fill=shade)
    d.ellipse([cx - fw - 8, cy - fh - 8, cx + fw + 8, cy + fh + 8], fill=outline)
    d.ellipse([cx - fw, cy - fh, cx + fw, cy + fh], fill=skin)
    # hair tuft
    for k in range(-2, 3):
        hx = cx + k * 46
        d.polygon([(hx - 40, cy - fh + 22), (hx + 40, cy - fh + 22), (hx + 10 * k, cy - fh - 55 - 12 * (2 - abs(k)))],
                  fill=outline)
    # cheeks (balloon outward past the face edge when puffed)
    for lane, sx in enumerate((-1, 1)):
        c = curls[lane]
        r = 82 + 62 * c
        px = cx + sx * (205 + 70 * c)
        py = cy + 55
        col = mix(skin, cols[lane], 0.35 + 0.5 * c)
        d.ellipse([px - r - 8, py - r - 8, px + r + 8, py + r + 8], fill=outline)
        d.ellipse([px - r, py - r, px + r, py + r], fill=col)
        hl = r * 0.35
        d.ellipse([px - sx * r * 0.35 - hl, py - r * 0.55 - hl * 0.6, px - sx * r * 0.35 + hl, py - r * 0.55 + hl * 0.6],
                  fill=mix(col, (255, 255, 255), 0.6))
        if c > 0.6:                                   # strain lines
            for k in (-1, 0, 1):
                ang = k * 0.5
                x0 = px + sx * (r + 16) * math.cos(ang); y0 = py + (r + 16) * math.sin(ang)
                d.line([x0, y0, x0 + sx * 30 * math.cos(ang), y0 + 30 * math.sin(ang)], fill=(255, 255, 255), width=7)
    any_c = max(curls)
    # eyes
    ey = cy - 75
    for sx in (-1, 1):
        ex = cx + sx * 105
        if any_c > 0.5:
            d.line([ex - 30, ey - 10, ex, ey + 6, ex + 30, ey - 10], fill=outline, width=10, joint="curve")
        else:
            d.ellipse([ex - 34, ey - 38, ex + 34, ey + 38], fill=(255, 255, 255), outline=outline, width=6)
            d.ellipse([ex - 16, ey - 12, ex + 16, ey + 20], fill=outline)
        d.line([ex - 40, ey - 62 + 10 * any_c, ex + 34, ey - 68], fill=outline, width=10)   # brows
    # mouth: smile -> pursed "o" when puffing
    my = cy + 95
    if any_c > 0.3:
        d.ellipse([cx - 22, my - 26, cx + 22, my + 26], fill=outline)
        d.ellipse([cx - 12, my - 14, cx + 12, my + 14], fill=mix(skin, (190, 40, 70), 0.7))
    else:
        d.arc([cx - 70, my - 70, cx + 70, my + 30], 25, 155, fill=outline, width=10)


def draw_eyes(d, curls, cols, skin, t):
    """Two standalone cartoon eyeballs, one under each lane (like the feet).
    The lane-colored lid closes on that lane's notes and stays shut through holds."""
    for lane, ex in enumerate(LANE_X):
        c = curls[lane]
        col = cols[lane]
        outline = mix(col, (0, 0, 0), 0.55)
        dark = mix(col, (0, 0, 0), 0.25)
        light = mix(col, (255, 255, 255), 0.45)
        bob = 5 * math.sin(t * 3 + lane * 1.3)
        rx, ry = 122, 118
        ey = FOOT_Y - 10 + bob + 10 * c
        # stand / cuff on the floor, like the feet's ankle
        d.rounded_rectangle([ex - 70, FLOOR_Y - 40, ex + 70, FLOOR_Y + 10], 22, fill=outline)
        d.rounded_rectangle([ex - 63, FLOOR_Y - 34, ex + 63, FLOOR_Y + 2], 18, fill=dark)
        d.rectangle([ex - 26, ey + ry - 10, ex + 26, FLOOR_Y - 34], fill=outline)
        d.rectangle([ex - 18, ey + ry - 10, ex + 18, FLOOR_Y - 34], fill=dark)
        box = [ex - rx, ey - ry, ex + rx, ey + ry]
        d.ellipse([box[0] - 9, box[1] - 9, box[2] + 9, box[3] + 9], fill=outline)
        d.ellipse(box, fill=(255, 255, 255))
        # iris + pupil (drift a little, look up toward the notes)
        lx = 10 * math.sin(t * 1.3 + lane)
        ly = -18 + 6 * math.sin(t * 1.7)
        ir = 62
        d.ellipse([ex + lx - ir - 6, ey + ly - ir - 6, ex + lx + ir + 6, ey + ly + ir + 6], fill=outline)
        d.ellipse([ex + lx - ir, ey + ly - ir, ex + lx + ir, ey + ly + ir], fill=mix(col, (255, 255, 255), 0.15))
        d.ellipse([ex + lx - 30, ey + ly - 30, ex + lx + 30, ey + ly + 30], fill=(20, 12, 25))
        d.ellipse([ex + lx - 34, ey + ly - 44, ex + lx - 10, ey + ly - 20], fill=(255, 255, 255))
        d.ellipse([ex + lx + 16, ey + ly + 12, ex + lx + 27, ey + ly + 23], fill=(255, 255, 255))
        # bottom shading on the eyeball
        d.chord(box, 30, 150, fill=(228, 232, 240))
        # lid: lane-colored chord from the top down; rests slightly open (sleepy-cute)
        lid = 0.12 + 0.88 * c
        sv = clamp(-1 + 2 * lid, -1, 1)
        a = math.degrees(math.asin(sv))
        d.chord(box, 180 - a, 360 + a, fill=col)
        hl = [box[0] + 30, box[1] + 12, box[2] - 30, box[1] + 12 + 50 * lid]
        if lid > 0.2:
            d.chord(hl, 180, 360, fill=light)
        ly2 = ey + ry * sv
        half = rx * math.sqrt(max(0.0, 1 - sv * sv))
        if c < 0.97:
            d.line([ex - half, ly2, ex + half, ly2], fill=outline, width=9)
            for k in (-1, 0, 1):                                # lashes on the lid edge
                lx2 = ex + k * half * 0.6
                d.line([lx2, ly2, lx2 + k * 12, ly2 + 22], fill=outline, width=7)
        else:                                                    # fully shut: lash curve
            d.arc([ex - rx + 10, ey - 30, ex + rx - 10, ey + 50], 15, 165, fill=outline, width=11)
            for k in (-1, 0, 1):
                bx = ex + k * 62
                by = ey + 48 - 9 * (1 - abs(k))
                d.line([bx, by, bx + k * 18, by + 30], fill=outline, width=8)
            sx = ex + (-1 if lane == 0 else 1) * (rx + 34)
            for dx, dy in ((0, -24), (0, 24), (-24, 0), (24, 0)):
                d.line([sx, ey - 80, sx + dx, ey - 80 + dy], fill=(255, 255, 255), width=6)
        d.ellipse([box[0] - 9, box[1] - 9, box[2] + 9, box[3] + 9], outline=outline, width=9)
        # floating brow, drops when the eye closes
        by = ey - ry - 58 + 30 * c
        tilt = (10 if lane == 0 else -10) * c
        d.line([ex - 85, by - tilt, ex + 85, by + tilt], fill=outline, width=20)
        d.line([ex - 80, by - tilt, ex + 80, by + tilt], fill=dark, width=10)


def draw_butt(d, curls, cols, shorts, t):
    """Cartoon peach-style butt: one cheek per lane, clenches on its lane's notes."""
    base_y, cy = FLOOR_Y + 10, 1285
    wob = 5 * math.sin(t * 3)
    # shorts / waistband
    band = [118, 1075 + wob, W - 118, 1150 + wob]
    d.rounded_rectangle([band[0] - 8, band[1] - 8, band[2] + 8, band[3] + 8], 30, fill=mix(shorts, (0, 0, 0), 0.5))
    d.rounded_rectangle(band, 26, fill=shorts)
    for x in range(150, W - 150, 46):
        d.line([x, band[1] + 14, x + 18, band[1] + 14], fill=mix(shorts, (255, 255, 255), 0.3), width=5)
    for lane, sx in enumerate((-1, 1)):
        c = curls[lane]
        col = cols[lane]
        outline = mix(col, (0, 0, 0), 0.55)
        w = 215 * (1 - 0.22 * c)
        h = 175 * (1 + 0.06 * c)
        inner = W // 2 - sx * 6                        # cheeks meet in the middle
        x0, x1 = (inner - 2 * w, inner) if sx < 0 else (inner, inner + 2 * w)
        y0, y1 = cy - h + wob - 18 * c, cy + h + wob - 18 * c
        col = mix(col, (255, 255, 255), 0.18 * c)
        d.ellipse([x0 - 8, y0 - 8, x1 + 8, y1 + 8], fill=outline)
        d.ellipse([x0, y0, x1, y1], fill=col)
        # underside smile-crease
        d.arc([x0 + 40, y1 - 90, x1 - 40, y1 - 10], 30, 150, fill=mix(col, (0, 0, 0), 0.3), width=6)
        # shine + blush
        mx = (x0 + x1) / 2
        d.ellipse([mx - 60 - sx * 40, y0 + 45, mx + 10 - sx * 40, y0 + 95], fill=mix(col, (255, 255, 255), 0.6))
        d.ellipse([mx - 55 + sx * 30, y1 - 120, mx + 55 + sx * 30, y1 - 60], fill=mix(col, (255, 80, 120), 0.25))
        # squeeze marks on the outer side when clenched
        if c > 0.5:
            ox = x0 - 30 if sx < 0 else x1 + 30
            for k in (-1, 0, 1):
                yy = cy + k * 70 + wob
                d.arc([ox - 40, yy - 30, ox + 40, yy + 30], 100 if sx < 0 else -80,
                      260 if sx < 0 else 80, fill=(255, 255, 255), width=8)
    # crease in the middle
    d.line([W // 2, 1150 + wob, W // 2, cy + 40 + wob], fill=mix(cols[0], (0, 0, 0), 0.6), width=10)
    # waistband over the top of the cheeks
    d.rounded_rectangle(band, 26, fill=shorts)
    for x in range(150, W - 150, 46):
        d.line([x, band[1] + 14, x + 18, band[1] + 14], fill=mix(shorts, (255, 255, 255), 0.3), width=5)


def render_frame(fi):
    cfg = G["cfg"]
    t = fi / cfg["fps"]
    seg = seg_at(t)
    li = seg["idx"]
    in_intro = t < G["intro"]["end"]
    in_outro = t >= G["outro"]

    img = G["bgs"][li].copy()
    if 0 < li and t - seg["start"] < 0.25:            # crossfade backgrounds
        img = Image.blend(G["bgs"][li - 1], img, (t - seg["start"]) / 0.25)
    d = ImageDraw.Draw(img)
    lv = seg["lv"]
    top, acc = rgb(lv["bg_top"]), rgb(lv["accent"])
    ph = beat_phase(t)
    pulse = math.exp(-ph * 6) if not in_outro else 0.0

    # big pulsing speaker behind the lanes
    sx, sy = W // 2, 560
    R = 330
    d.ellipse([sx - R, sy - R, sx + R, sy + R], fill=mix(top, (0, 0, 0), 0.5))
    r2 = 285 * (1 + 0.04 * pulse)
    d.ellipse([sx - r2, sy - r2, sx + r2, sy + r2], fill=mix(top, acc, 0.12 + 0.1 * pulse))
    r3 = 230 * (1 + 0.06 * pulse)
    d.ellipse([sx - r3, sy - r3, sx + r3, sy + r3], fill=mix(top, (0, 0, 0), 0.6))
    r4 = 100 * (1 + 0.12 * pulse)
    d.ellipse([sx - r4, sy - r4, sx + r4, sy + r4], fill=mix(top, acc, 0.3 + 0.35 * pulse))
    for a in range(4):                                # mounting screws
        ang = a * math.pi / 2 + math.pi / 4
        bx, by = sx + 308 * math.cos(ang), sy + 308 * math.sin(ang)
        d.ellipse([bx - 10, by - 10, bx + 10, by + 10], fill=mix(top, acc, 0.35))

    # drifting crystal shards
    for s in G["shards"]:
        y = (s["y0"] - s["v"] * t) % (FLOOR_Y + 120) - 60
        a = s["rot"] + s["vr"] * t
        sz = s["s"] * (1 + 0.15 * pulse)
        pts = [(s["x"] + math.cos(a + k * math.pi / 2) * sz * (1.6 if k % 2 == 0 else 0.55),
                y + math.sin(a + k * math.pi / 2) * sz * (1.6 if k % 2 == 0 else 0.55)) for k in range(4)]
        d.polygon(pts, fill=mix(top, acc, clamp(s["k"] * (0.6 + 0.4 * pulse))))

    # lanes (translucent) + glow when pressed
    curls = [curl_amount(0, t), curl_amount(1, t)]
    for lane, cx in enumerate(LANE_X):
        col = G["lane_cols"][lane]
        lay = Image.new("RGBA", (LANE_W, HIT_Y + 60), (8, 4, 14, 150))
        if curls[lane] > 0:
            ld = ImageDraw.Draw(lay)
            for k in range(0, HIT_Y + 60, 20):
                a = int(90 * curls[lane] * (k / (HIT_Y + 60)) ** 2)
                ld.rectangle([0, k, LANE_W, k + 20], fill=col + (a,))
        img.alpha_composite(lay, dest=(cx - LANE_W // 2, 0))
        x0, x1 = cx - LANE_W // 2, cx + LANE_W // 2
        lc = mix(col, top, 0.35)
        d.line([x0, 0, x0, HIT_Y + 60], fill=lc, width=4)
        d.line([x1, 0, x1, HIT_Y + 60], fill=lc, width=4)

    # hit zones
    for lane, cx in enumerate(LANE_X):
        col = G["lane_cols"][lane]
        c = curls[lane]
        grow = 8 * c
        box = [cx - LANE_W // 2 + 12 - grow, HIT_Y - 38 - grow, cx + LANE_W // 2 - 12 + grow, HIT_Y + 38 + grow]
        d.rounded_rectangle(box, 30, fill=mix((20, 16, 30), col, 0.15 + 0.6 * c), outline=col, width=7)

    # notes
    nt = G["note_t"]
    i0 = max(0, np.searchsorted(nt, t - 3.0))
    i1 = np.searchsorted(nt, t + 1.6)
    heads = []
    for n in G["notes"][i0:i1]:
        cx = LANE_X[n["lane"]]
        col = G["lane_cols"][n["lane"]]
        dt = n["t"] - t
        end_dt = dt + n["dur"]
        if end_dt < -0.02 or (n["dur"] == 0 and dt < -0.02):
            continue
        hy = HIT_Y - dt * n["speed"]
        if hy < SPAWN_Y - NOTE_H:
            continue
        hw = LANE_W // 2 - 18
        if n["dur"] > 0:
            ty = HIT_Y - end_dt * n["speed"]
            hy_c = min(hy, HIT_Y)
            tw = int(hw * 0.55)
            if ty < hy_c:
                d.rectangle([cx - tw, ty, cx + tw, hy_c], fill=mix(col, (0, 0, 0), 0.35))
            d.rounded_rectangle([cx - tw, ty - 14, cx + tw, ty + 14], 12, fill=mix(col, (0, 0, 0), 0.2))
            hy = hy_c
        d.rounded_rectangle([cx - hw, hy - NOTE_H / 2, cx + hw, hy + NOTE_H / 2], 22,
                            fill=col, outline=mix(col, (255, 255, 255), 0.5), width=3)
        d.rounded_rectangle([cx - hw + 14, hy - NOTE_H / 2 + 8, cx + hw - 14, hy - NOTE_H / 2 + 18], 6,
                            fill=mix(col, (255, 255, 255), 0.45))
        if n["dur"] > 0:
            text_c(img, d, "HOLD", cx, hy + 6, 30, (25, 10, 25))
        if n.get("pair"):
            heads.append(hy)
    for hy in set(round(h) for h in heads):
        d.line([LANE_X[0] + LANE_W // 2 - 18, hy, LANE_X[1] - LANE_W // 2 + 18, hy], fill=(255, 255, 255), width=6)

    # hit particles
    i0p = max(0, np.searchsorted(nt, t - 0.45))
    i1p = np.searchsorted(nt, t + 1e-6)
    for k, n in enumerate(G["notes"][i0p:i1p]):
        age = t - n["t"]
        rng = random.Random(int(n["t"] * 1000) + n["lane"])
        col = G["lane_cols"][n["lane"]]
        for p in range(12):
            ang = rng.uniform(math.pi * 1.05, math.pi * 1.95)
            sp = rng.uniform(300, 900)
            px = LANE_X[n["lane"]] + rng.uniform(-120, 120) + math.cos(ang) * sp * age
            py = HIT_Y + math.sin(ang) * sp * age + 900 * age * age
            sz = 10 * (1 - age / 0.45)
            if sz > 0:
                d.rectangle([px - sz, py - sz, px + sz, py + sz],
                            fill=(255, 255, 255) if p % 3 == 0 else mix(col, (255, 255, 255), 0.3))

    # body (feet / cheeks / butt)
    body = cfg.get("body", "feet")
    if body == "eyes":
        draw_eyes(d, curls, G["lane_cols"], rgb(cfg.get("skin", "#ffd6b0")), t)
        combo_y = FOOT_Y - 10
    elif body == "cheeks":
        draw_face(d, curls, G["lane_cols"], rgb(cfg.get("skin", "#ffd6b0")), t)
        combo_y = 1530
    elif body == "butt":
        draw_butt(d, curls, G["lane_cols"], rgb(cfg.get("shorts", "#2b2f45")), t)
        combo_y = 1530
    else:
        for lane, cx in enumerate(LANE_X):
            draw_foot(d, cx, lane, curls[lane], G["lane_cols"][lane], t)
        combo_y = FOOT_Y - 10

    # combo counter
    combo = int(np.searchsorted(nt, t + 1e-6))
    if combo > 0:
        last = nt[combo - 1]
        pop = 1 + 0.25 * math.exp(-(t - last) * 14)
        text_c(img, d, str(combo), W // 2, combo_y, 84 * pop, (255, 255, 255), 6, (10, 5, 15))
        text_c(img, d, "COMBO", W // 2, combo_y + 60, 30, acc, 4, (10, 5, 15))

    # level dots
    n_lv = len(G["segs"])
    for i in range(n_lv):
        x = W // 2 + (i - (n_lv - 1) / 2) * 64
        y = 96
        cur = i == li and not in_intro
        done = i < li
        r = 25 if cur else 20
        dc = rgb(G["segs"][i]["lv"]["accent"])
        if cur:
            d.ellipse([x - r - 6, y - r - 6, x + r + 6, y + r + 6], fill=mix(dc, top, 0.6))
        d.ellipse([x - r, y - r, x + r, y + r], fill=dc if (cur or done) else mix(top, (0, 0, 0), 0.4),
                  outline=dc, width=3)
        text_c(img, d, str(i + 1), x, y + 1, 30 if cur else 24, (15, 8, 20) if (cur or done) else dc)

    # song name under the level dots
    if cfg.get("song_label"):
        text_c(img, d, cfg["song_label"], W // 2, 162, 36, (255, 255, 255), 5, (10, 5, 15), 0.9)

    # ── overlays: intro countdown / level banner / outro ──
    yellow = (255, 211, 74)
    if in_intro:
        ib = G["intro"]["bt"]
        k = max(0, int(np.searchsorted(ib, t, side="right")) - 1)
        lt = beat_phase(t) if t >= ib[0] else 0.0
        num = ["3", "2", "1", "GO!"][min(k, 3)]
        sc = ease_out_back(clamp(lt / 0.35))
        text_c(img, d, num, W // 2, 380, 260 * max(0.2, sc), (255, 255, 255), 12, (10, 5, 15))
        text_c(img, d, cfg["hook_title"], W // 2, 600, 92, (255, 255, 255), 9, (10, 5, 15))
        text_c(img, d, cfg["hook_subtitle"], W // 2, 700, 66, yellow, 8, (10, 5, 15))
    elif not in_outro:
        dt = t - seg["start"]
        if dt < 1.8:
            sc = ease_out_back(clamp(dt / 0.3))
            alpha = 1.0 if dt < 1.35 else 1 - (dt - 1.35) / 0.45
            text_c(img, d, lv["name"], W // 2, 470, 150 * max(0.1, sc), (255, 255, 255), 10, (10, 5, 15), alpha)
            text_c(img, d, lv["subtitle"], W // 2, 600, 104 * max(0.1, sc), rgb(lv["subtitle_color"]),
                   9, (10, 5, 15), alpha)
        if dt < 0.3 and li > 0:                         # white flash on level change
            fl = Image.new("RGBA", (W, H), (255, 255, 255, int(170 * (1 - dt / 0.3))))
            img.alpha_composite(fl)
    else:
        dt = t - G["outro"]
        sc = ease_out_back(clamp(dt / 0.35))
        a, b = cfg["outro_title"]
        text_c(img, d, a, W // 2, 430, 124 * max(0.1, sc), (255, 255, 255), 10, (10, 5, 15))
        text_c(img, d, b, W // 2, 560, 124 * max(0.1, sc), yellow, 10, (10, 5, 15))
        if dt > 0.6:
            sc2 = ease_out_back(clamp((dt - 0.6) / 0.3))
            text_c(img, d, cfg["outro_subtitle"], W // 2, 690, 64 * max(0.1, sc2), (255, 255, 255), 7, (10, 5, 15))

    return img.convert("RGB").tobytes()


# ───────────────────────────── main ─────────────────────────────
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("config", nargs="?", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "configs", "feet-01.json"))
    ap.add_argument("-o", "--out", default=None)
    ap.add_argument("--preview", default=None, help="comma-separated seconds; writes PNG stills only")
    ap.add_argument("--audio", default=None, help="song mode: your own audio file to chart from (output stays local)")
    ap.add_argument("--start", type=float, default=0.0, help="song mode: seconds into --audio where the clip starts")
    args = ap.parse_args()

    cfg = json.load(open(args.config))
    out = args.out or os.path.join(os.path.dirname(os.path.abspath(args.config)), "output", "reel.mp4")
    os.makedirs(os.path.dirname(out), exist_ok=True)

    beat_times = None
    if args.audio:
        if "song" not in cfg:
            raise SystemExit("--audio needs a song-mode config (one with a \"song\" block)")
        beat_times = track_beats(args.audio, args.start, 120, cfg["song"].get("bpm"))
    if "pd_song" in cfg:                               # public-domain melody mode
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import pd_engine
        intro, segs, outro_start, total = pd_engine.build_pd_timeline(cfg)
        notes = pd_engine.build_pd_chart(cfg, segs, HIT_Y, SPAWN_Y)
    else:
        intro, segs, outro_start, total = build_timeline(cfg, beat_times)
        notes = build_chart(cfg, segs, HIT_Y, SPAWN_Y)
    print(f"duration {total:.1f}s  notes {len(notes)}  levels "
          + ", ".join(f"{60 / s['spb']:.0f}bpm@{s['start']:.1f}s" for s in segs))
    init_args = (cfg, segs, intro, notes, outro_start, total)
    frame_fn = render_frame
    if cfg.get("style") == "road":                     # perspective-highway look (road.py)
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import road
        road.bind(sys.modules[__name__])
        frame_fn = road.render_frame
        _init = init_worker
        def init_road(*a):
            _init(*a)
            road.init(*a)
        init_worker_fn = init_road
    else:
        init_worker_fn = init_worker

    if args.preview:
        init_worker_fn(*init_args)
        for s in args.preview.split(","):
            fi = int(float(s) * cfg["fps"])
            Image.frombytes("RGB", (W, H), frame_fn(fi)).save(out.replace(".mp4", f"_{float(s):05.1f}s.png"))
        print("previews written next to", out)
        return

    wav = out.replace(".mp4", ".wav")
    if "pd_song" in cfg:
        pd_engine.render_pd_audio(cfg, intro, segs, notes, outro_start, total, wav)
    elif "song" in cfg:
        render_song_audio(cfg, intro, segs, notes, outro_start, total, wav, args.audio, args.start)
    else:
        render_audio(cfg, intro, segs, notes, outro_start, total, wav)
    print("audio ->", wav)

    nframes = int(total * cfg["fps"])
    ff = subprocess.Popen([
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{cfg['width']}x{cfg['height']}", "-r", str(cfg["fps"]), "-i", "-",
        "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    init_worker_fn(*init_args)
    for i in range(nframes):
        ff.stdin.write(frame_fn(i))
        if i % 300 == 0:
            print(f"  frame {i}/{nframes}", flush=True)
    ff.stdin.close()
    ff.wait()
    print("video ->", out)


if __name__ == "__main__":
    main()
