#!/usr/bin/env python3
"""Story JSON -> finished 1080x1920 TikTok MP4 (animated).

usage: python3 pipeline/make_video.py stories/<story>.json [--preview] [--music file.mp3] [--only-renders]

Steps: 1) TTS every line  2) build timeline  3) render each shot as an animated image sequence
       (Blender/Cycles, 15 fps "on twos"; mouths follow each speaker's audio)
       4) composite at 30 fps (punch-ins / shake, phone & poster cards, captions)  5) mix + encode.
Shot renders and TTS lines are cached by content hash; an interrupted render resumes where it stopped.
"""
import argparse, hashlib, json, math, os, subprocess, sys, time
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import tts, compose, music  # noqa: E402

GAP_SAME = 0.10   # pause between lines by the same speaker
GAP_SWITCH = 0.22  # pause when the speaker changes
TAIL = 0.9


def h(obj):
    return hashlib.md5(json.dumps(obj, sort_keys=True).encode()).hexdigest()[:12]


def build_timeline(story, clips):
    lines, t, prev = [], 0.0, None
    for si, li, path, dur in clips:
        spk = story["shots"][si]["lines"][li]["spk"]
        if prev is not None:
            t += GAP_SAME if spk == prev else GAP_SWITCH
        lines.append({"shot": si, "line": li, "spk": spk, "path": path, "start": t, "dur": dur,
                      "text": story["shots"][si]["lines"][li]["text"]})
        t += dur
        prev = spk
    total = t + TAIL
    shot_start = {}
    for L in lines:
        shot_start.setdefault(L["shot"], L["start"])
    starts = [shot_start[i] for i in range(len(story["shots"]))]
    starts[0] = 0.0
    ends = starts[1:] + [total]
    return lines, starts, ends, total


def speech_amps(shot, si, lines, start, n, rfps):
    """Per render frame, 0..1 loudness of each on-screen character's own lines."""
    amps = {}
    for L in lines:
        if L["shot"] != si or L["spk"] not in shot.get("chars", {}):
            continue
        x, sr = tts.read_wav(L["path"])
        win = int(sr / rfps)
        rms = np.array([np.sqrt(np.mean(x[i:i + win] ** 2)) for i in range(0, max(1, len(x) - win), win)] or [0])
        ref = np.percentile(rms, 90) + 1e-6
        a = amps.setdefault(L["spk"], [0.0] * n)
        for k in range(n):
            t = start + k / rfps - L["start"]
            if 0 <= t < L["dur"]:
                i = min(int(t * rfps), len(rms) - 1)
                a[k] = float(min(1.0, max(0.0, (rms[i] / ref - 0.15) / 0.85)))
    return amps


def render_all(story, lines, starts, ends, renders_dir, res, samples, rfps):
    import anim, scene3d
    os.makedirs(renders_dir, exist_ok=True)
    cast = story["cast"]
    seqs, photos = {}, {}
    total_frames = 0
    jobs = []
    for si, shot in enumerate(story["shots"]):
        n = int(math.ceil((ends[si] - starts[si]) * rfps)) + 1
        line_starts = [L["start"] - starts[si] for L in lines if L["shot"] == si]
        amps = speech_amps(shot, si, lines, starts[si], n, rfps)
        spec = {k: shot[k] for k in ("set", "set_extras", "chars", "cam", "props", "anim", "motion") if k in shot}
        involved = {shot["chars"][c].get("as", c) for c in shot.get("chars", {})}
        key = h([spec, {c: cast[c] for c in involved}, res, samples, rfps, n,
                 {k: [round(v, 2) for v in a] for k, a in amps.items()}, [round(x, 2) for x in line_starts]])
        d = os.path.join(renders_dir, f"s{si:02d}_{key}")
        seqs[si] = (d, n)
        total_frames += n
        jobs.append((si, shot, d, n, amps, line_starts))
        card = shot.get("card") or {}
        if card.get("photo"):
            p = card["photo"]
            pkey = h([p, {c: cast[c] for c in p.get("chars", {})}, res, samples])
            photos[si] = os.path.join(renders_dir, f"{pkey}_photo.png")
    print(f"[render] {len(jobs)} shots, {total_frames} frames at {rfps} fps", flush=True)
    for si, shot, d, n, amps, line_starts in jobs:
        have = len([f for f in os.listdir(d) if f.startswith("f_")]) if os.path.isdir(d) else 0
        if have >= n:
            continue
        t = time.time()
        anim.render_shot_anim(shot, cast, d, n, rfps, amps, line_starts, res=res, samples=samples, seed=si)
        print(f"[render] shot {si + 1}/{len(jobs)} ({shot.get('id', '')}) {n} frames {time.time() - t:.0f}s", flush=True)
    for si, path in photos.items():
        if not os.path.exists(path):
            scene3d.render_shot(story["shots"][si]["card"]["photo"], cast, path, res=(720, 1280), samples=16)
    return seqs, photos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("story")
    ap.add_argument("--preview", action="store_true", help="low-res fast renders")
    ap.add_argument("--music", help="audio file to use as background bed instead of the generated one")
    ap.add_argument("--music-db", type=float, default=-21.0)
    ap.add_argument("--only-renders", action="store_true")
    ap.add_argument("--only-tts", action="store_true", help="generate + QC the voiceover, then stop")
    a = ap.parse_args()

    story = json.load(open(a.story))
    name = os.path.splitext(os.path.basename(a.story))[0]
    out_dir = os.path.join(ROOT, "output", name)
    os.makedirs(out_dir, exist_ok=True)
    # final matches the reference accounts: 720x1280 rendered at a true 30 fps (upscaled to 1080x1920)
    res, samples, rfps = ((270, 480), 3, 10) if a.preview else ((720, 1280), 10, 30)

    # 1) voices
    clips = tts.synth_story(story, os.path.join(out_dir, "tts"))
    lines, starts, ends, total = build_timeline(story, clips)
    print(f"[tts] {len(lines)} lines, {total:.1f}s total", flush=True)
    if a.only_tts:
        return

    # 2) animated renders
    seqs, photos = render_all(story, lines, starts, ends, os.path.join(out_dir, "renders"), res, samples, rfps)
    if a.only_renders:
        return

    # 3) audio mix
    sr = tts.SR
    speech = np.zeros(int(total * sr) + sr)
    for L in lines:
        x, _ = tts.read_wav(L["path"])
        s = int(L["start"] * sr)
        speech[s:s + len(x)] += x
    if a.music:
        tmp = os.path.join(out_dir, "music_in.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.music, "-ac", "1", "-ar", str(sr), tmp], check=True)
        bed, _ = tts.read_wav(tmp)
        bed = np.tile(bed, int(np.ceil(len(speech) / len(bed))))[: len(speech)]
    else:
        bed = music.music_bed(len(speech) / sr)
        bed = np.pad(bed, (0, max(0, len(speech) - len(bed))))[: len(speech)]
    bed = bed / (np.sqrt(np.mean(bed ** 2)) + 1e-9) * 0.1 * 10 ** (a.music_db / 20)
    mix = speech + bed
    mix = mix / max(1.0, np.max(np.abs(mix)) / 0.97)
    wav_path = os.path.join(out_dir, "mix.wav")
    tts.write_wav(wav_path, mix)

    # 4) captions
    events = []
    for L in lines:
        dialogue = L["spk"] != "narrator"
        for ev in compose.caption_events(L["text"], L["start"], L["dur"], dialogue):
            ev["line_end"] = L["start"] + L["dur"]
            events.append(ev)
    for i, ev in enumerate(events):
        nxt = events[i + 1]["start"] if i + 1 < len(events) else total
        ev["end"] = min(nxt, ev["line_end"] + 0.35)
    write_srt(events, os.path.join(out_dir, f"{name}.srt"))

    # 5) frames -> ffmpeg
    cards = {}
    for si, shot in enumerate(story["shots"]):
        if shot.get("card"):
            assets = {}
            if si in photos:
                assets["photo"] = Image.open(photos[si]).convert("RGB")
            cards[si] = compose.card_image(shot["card"], assets)

    last = {"key": None, "img": None}

    def base(si, k):
        d, n = seqs[si]
        k = min(max(k, 0), n - 1)
        if last["key"] != (si, k):
            im = Image.open(os.path.join(d, f"f_{k + 1:04d}.jpg")).convert("RGB")
            im = im.resize((compose.W, compose.H), Image.LANCZOS)
            if si in cards:
                im = compose.dim_blur(im, 0.25, 6)
            last["key"], last["img"] = (si, k), im
        return last["img"]

    fps = compose.FPS
    nframes = int(total * fps)
    out_mp4 = os.path.join(out_dir, f"{name}.mp4")
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{compose.W}x{compose.H}", "-r", str(fps), "-i", "-", "-i", wav_path,
                           "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-ac", "2", "-shortest",
                           "-movflags", "+faststart", out_mp4],
                          stdin=subprocess.PIPE)
    t0 = time.time()
    si = 0
    ei = 0
    for f in range(nframes):
        t = f / fps
        while si + 1 < len(starts) and t >= starts[si + 1]:
            si += 1
        shot = story["shots"][si]
        k = int((t - starts[si]) * rfps)
        motion = dict(shot.get("motion", {}))
        if motion.get("type") in (None, "push", "pull"):
            motion["type"] = "hold"  # dolly/push now happens in 3D
        im = compose.moving_frame(base(si, k), t - starts[si], ends[si] - starts[si], motion).convert("RGBA")
        if si in cards:
            compose.place_card(im, cards[si], t - starts[si], shot["card"])
        while ei + 1 < len(events) and t >= events[ei + 1]["start"]:
            ei += 1
        ev = events[ei] if events else None
        if ev and ev["start"] <= t < ev["end"]:
            compose.place_caption(im, ev, t)
        ff.stdin.write(im.convert("RGB").tobytes())
        if f % 300 == 0:
            print(f"[frames] {f}/{nframes} ({time.time() - t0:.0f}s)", flush=True)
    ff.stdin.close()
    ff.wait()
    print(f"[done] {out_mp4}  {total:.1f}s", flush=True)
    if story.get("post"):
        with open(os.path.join(out_dir, "post_caption.txt"), "w") as fh:
            fh.write(story["post"].get("caption", "") + "\n")


def write_srt(events, path):
    def ts(x):
        ms = int(round(x * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    with open(path, "w") as fh:
        for i, ev in enumerate(events, 1):
            fh.write(f"{i}\n{ts(ev['start'])} --> {ts(ev['end'])}\n{ev['text'].replace('*', '')}\n\n")


if __name__ == "__main__":
    main()
