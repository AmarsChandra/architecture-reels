"""
Public-domain song mode: the chart IS the melody, and the soundtrack is a fresh synthesized
arrangement of it (bell lead, chords, bass, drums, sleigh bells). Tempo rises every level.

Config: {"pd_song": "<id from pd_songs.SONGS>", "levels": [{"bpm", "bars", "difficulty", ...}]}
"""
import wave

import numpy as np

from generate import (SR, add, beat_time, even_bt, hz, s_beep, s_clap, s_hat, s_kick, s_riser)
from pd_songs import SONGS, parse

KEY_SHIFT = [0, 0, 1, 2, 3]       # semitones up per level, for lift


def load(cfg):
    song = SONGS[cfg["pd_song"]]
    events, chords, loop = parse(song)
    return song, events, chords, loop


def build_pd_timeline(cfg):
    song, events, chords, loop = load(cfg)
    meter = song["meter"]
    lv0 = cfg["levels"][0]
    spb0 = 60.0 / lv0["bpm"]
    intro = dict(start=0.0, end=4 * spb0, spb=spb0, bt=even_bt(0.0, spb0, 4))
    t, g = intro["end"], 0.0
    segs = []
    for i, lv in enumerate(cfg["levels"]):
        spb = 60.0 / lv["bpm"]
        n = lv["bars"] * meter
        segs.append(dict(idx=i, lv=lv, start=t, end=t + n * spb, spb=spb, beats=n,
                         bt=even_bt(t, spb, n), g0=g))
        t += n * spb
        g += n
    return intro, segs, t, t + cfg["outro_seconds"]


def melody_in(events, loop, g0, n):
    """Melody events whose start falls in song beats [g0, g0+n), as (local_pos, midi, beats)."""
    out = []
    k = int(g0 // loop)
    while k * loop < g0 + n:
        for s, m, d in events:
            gs = k * loop + s
            if g0 - 1e-6 <= gs < g0 + n - 1e-6:
                out.append((gs - g0, m, d))
        k += 1
    return out


def build_pd_chart(cfg, segs, hit_y, spawn_y):
    song, events, chords, loop = load(cfg)
    meter = song["meter"]
    notes, last_m, last_lane = [], None, 1
    for seg in segs:
        lv = seg["lv"]
        d = lv["difficulty"]
        speed = (hit_y - spawn_y) / lv["lead_time"]
        busy = [-1.0, -1.0]                                    # beat until which a lane is held

        def place(pos, lane, hold):
            if busy[lane] > pos + 1e-6:
                lane = 1 - lane
                if busy[lane] > pos + 1e-6:
                    return None
            notes.append(dict(t=beat_time(seg, pos), dur=beat_time(seg, pos + hold) - beat_time(seg, pos),
                              lane=lane, level=seg["idx"], speed=speed))
            busy[lane] = pos + max(hold, 0.25) + (0.25 if hold else 0)
            return lane

        mel = [e for e in melody_in(events, loop, seg["g0"], seg["beats"]) if e[1] is not None]
        if d == 0:
            mel = [e for e in mel if abs(e[0] - round(e[0])) < 1e-6]
        elif d == 1:
            mel = [e for e in mel if abs(e[0] * 2 - round(e[0] * 2)) < 1e-6]
        for i, (pos, m, beats) in enumerate(mel):
            if pos > seg["beats"] - 0.5:
                continue
            # pitch up -> right lane, down -> left, repeated -> alternate
            if last_m is None or m == last_m:
                lane = 1 - last_lane
            else:
                lane = 1 if m > last_m else 0
            last_m = m
            hold = beats - 0.5 if beats >= 2 and pos + beats <= seg["beats"] else 0.0
            got = place(pos, lane, hold)
            if got is None:
                continue
            last_lane = got
            # doubles on strong beats at higher levels
            strong = abs(pos % meter) < 1e-6 if d == 3 else (d >= 4 and abs(pos - round(pos)) < 1e-6
                                                              and round(pos) % (2 if meter == 4 else 3) == 0)
            if strong and not hold:
                place(pos, 1 - got, 0.0)
            # level 5: eighth-note fills inside long notes
            if d >= 4 and beats >= 1.5:
                f = pos + 0.5
                while f < pos + beats - 0.25 and f < seg["beats"] - 0.5:
                    place(f, 1 - got if int((f - pos) * 2) % 2 else got, 0.0)
                    f += 0.5
    notes.sort(key=lambda n: (n["t"], n["lane"]))
    for i in range(len(notes) - 1):
        a, b = notes[i], notes[i + 1]
        if abs(a["t"] - b["t"]) < 1e-4 and a["lane"] != b["lane"]:
            a["pair"] = b["pair"] = True
    return notes


# ───────────── arrangement ─────────────
def t_(dur):
    return np.arange(max(1, int(dur * SR))) / SR


def s_bell(freq, dur):
    """Bright bell/glock lead with a little body for long notes."""
    tt = t_(dur + 0.35)
    sig = (np.sin(2 * np.pi * freq * tt) + 0.45 * np.sin(2 * np.pi * 2 * freq * tt) * np.exp(-tt * 6)
           + 0.25 * np.sin(2 * np.pi * 3.01 * freq * tt) * np.exp(-tt * 9)
           + 0.12 * np.sin(2 * np.pi * 4.2 * freq * tt) * np.exp(-tt * 14))
    body = np.exp(-tt * 2.2) * 0.65 + 0.35 * np.exp(-tt * 0.6)
    rel = np.clip((dur + 0.35 - tt) / 0.35, 0, 1)
    return sig * body * rel * np.minimum(1, tt * 600) * 0.30


def s_pad(midis, dur):
    tt = t_(dur)
    sig = sum(np.sin(2 * np.pi * hz(m) * tt) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.003 * tt) for m in midis)
    env = np.minimum(1, tt / 0.08) * np.clip((dur - tt) / 0.15, 0, 1)
    return sig * env * 0.045


def s_stab(midis, dur):
    tt = t_(dur)
    sig = sum(np.sign(np.sin(2 * np.pi * hz(m) * tt)) * 0.4 + np.sin(2 * np.pi * hz(m) * tt) for m in midis)
    k = 10
    sig = np.convolve(sig, np.ones(k) / k, mode="same")
    return sig * np.exp(-tt * 14) * 0.05


def s_sub(freq, dur):
    tt = t_(dur)
    ph = 2 * np.pi * freq * tt
    sig = np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sign(np.sin(ph))
    return sig * np.minimum(1, tt * 300) * np.clip((dur - tt) / 0.05, 0, 1) * np.exp(-tt * 2.5) * 0.42


def s_jingle(rng):
    tt = t_(0.09)
    n = np.diff(rng.standard_normal(len(tt)), prepend=0)
    ring = sum(np.sin(2 * np.pi * f * tt + rng.uniform(0, 6)) for f in (5400, 6650, 7900, 9300))
    return (n * 0.5 + ring * 0.25) * np.exp(-tt * 45) * 0.10


def render_pd_audio(cfg, intro, segs, notes, outro_start, total, path):
    song, events, chords, loop = load(cfg)
    meter = song["meter"]
    nbars = len(chords)
    rng = np.random.default_rng(cfg["seed"])
    buf = np.zeros(int((total + 2) * SR))
    kick = s_kick()
    for k in range(4):
        add(buf, k * intro["spb"], s_beep(880 if k < 3 else 1320, 0.25 if k == 3 else 0.18), 0.8)
        add(buf, k * intro["spb"], s_jingle(rng), 1.2)
    for seg in segs:
        d = seg["lv"]["difficulty"]
        spb = seg["spb"]
        sh = KEY_SHIFT[min(seg["idx"], 4)]
        # melody
        for pos, m, beats in melody_in(events, loop, seg["g0"], seg["beats"]):
            if m is None:
                continue
            dur = min(beats, seg["beats"] - pos) * spb * 0.95
            add(buf, beat_time(seg, pos), s_bell(hz(m + sh), dur), 1.0)
            add(buf, beat_time(seg, pos), s_bell(hz(m + sh - 12), dur), 0.35)
        # harmony + rhythm section, bar by bar
        for b in range(seg["beats"] // meter):
            gbar = int(round((seg["g0"] + b * meter) / meter)) % nbars
            root, ints = chords[gbar]
            triad = [60 + root + sh + i for i in ints]
            bt = seg["start"] + b * meter * spb
            add(buf, bt, s_pad(triad, meter * spb), 1.0)
            bass = 36 + (root + sh) % 12
            for beat in range(meter):
                t = bt + beat * spb
                strong = beat == 0 or (meter == 4 and beat == 2)
                # bass: root on strong beats, fifth otherwise; eighths from level 3
                bn = bass if strong else bass + 7
                add(buf, t, s_sub(hz(bn), spb * (0.5 if d >= 2 else 0.9)), 1.0)
                if d >= 2:
                    add(buf, t + spb / 2, s_sub(hz(bass + 12), spb * 0.45), 0.6)
                # drums
                if strong or (d >= 3 and meter == 3):
                    add(buf, t, kick, 0.85 if strong else 0.5)
                if (meter == 4 and beat in (1, 3)) or (meter == 3 and beat in (1, 2)):
                    if d >= 1:
                        add(buf, t, s_clap(rng), 0.9 if meter == 4 else 0.55)
                    add(buf, t, s_stab(triad, spb * 0.5), 1.0)
                subdiv = 1 if d == 0 else 2 if d < 3 else 4
                for h in range(subdiv):
                    add(buf, t + h * spb / subdiv, s_hat(rng), 0.5 if h % 2 else 0.8)
                    if d >= 1:
                        add(buf, t + h * spb / subdiv, s_jingle(rng), 0.7 if h % 2 else 1.0)
        rdur = min(4 * spb, 2.2)
        add(buf, seg["end"] - rdur, s_riser(rdur, rng), 0.45)
        add(buf, seg["start"], s_clap(rng), 1.6)
    # outro: big final chord on the tonic
    root, ints = chords[-1]
    sh = KEY_SHIFT[min(len(segs) - 1, 4)]
    add(buf, outro_start, kick, 1.0)
    for i in ints:
        add(buf, outro_start, s_bell(hz(72 + root + sh + i), 2.5), 0.6)
    add(buf, outro_start, s_pad([60 + root + sh + i for i in ints], 3.0), 2.0)
    buf = np.tanh(buf * 1.1)
    buf = buf / (np.max(np.abs(buf)) + 1e-9) * 0.95
    buf = buf[: int(total * SR)]
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((buf * 32767).astype(np.int16).tobytes())
