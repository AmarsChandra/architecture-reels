#!/usr/bin/env python3
"""Story JSON -> finished 1080x1920 TikTok MP4.

usage: python3 pipeline/make_video.py stories/<story>.json [--preview] [--music file.mp3] [--only-renders]

Steps: 1) TTS every line  2) build timeline  3) render each shot's 3D still(s) with Blender
       4) composite frames (motion, mouth flaps, cards, captions)  5) mix audio + encode.
Renders and TTS are cached by content hash, so editing one line only redoes that line.
"""
import argparse, hashlib, json, os, subprocess, sys, time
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


def render_all(story, renders_dir, res, samples):
    """Render every (shot, variant) still not already cached. Variants: base + mouth-open per speaker."""
    import scene3d
    os.makedirs(renders_dir, exist_ok=True)
    cast = story["cast"]
    jobs = []
    for si, shot in enumerate(story["shots"]):
        spec = {k: shot[k] for k in ("set", "set_extras", "chars", "cam", "props") if k in shot}
        involved = {shot["chars"][c].get("as", c) for c in shot.get("chars", {})}
        key = h([spec, {c: cast[c] for c in involved}, res, samples])
        variants = [None] + sorted({L["spk"] for L in shot["lines"] if L["spk"] in shot.get("chars", {})})
        for v in variants:
            jobs.append((si, v, spec, os.path.join(renders_dir, f"{key}_{v or 'base'}.png")))
        card = shot.get("card") or {}
        if card.get("photo"):
            p = card["photo"]
            pkey = h([p, {c: cast[c] for c in p.get("chars", {})}, res, samples])
            jobs.append((si, "photo", p, os.path.join(renders_dir, f"{pkey}_photo.png")))
    todo = [j for j in jobs if not os.path.exists(j[3])]
    print(f"[render] {len(jobs)} stills, {len(todo)} to render", flush=True)
    for n, (si, v, spec, path) in enumerate(todo, 1):
        t = time.time()
        scene3d.render_shot(spec, cast, path, mouth_open_for=(v if v not in (None, "photo") else None),
                            res=res, samples=samples)
        print(f"[render] {n}/{len(todo)} shot {si} {v or 'base'} {time.time() - t:.1f}s", flush=True)
    out = {}
    for si, v, spec, path in jobs:
        out[(si, v)] = path
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("story")
    ap.add_argument("--preview", action="store_true", help="low-res fast renders")
    ap.add_argument("--music", help="audio file to use as background bed instead of the generated one")
    ap.add_argument("--music-db", type=float, default=-21.0)
    ap.add_argument("--only-renders", action="store_true")
    a = ap.parse_args()

    story = json.load(open(a.story))
    name = os.path.splitext(os.path.basename(a.story))[0]
    out_dir = os.path.join(ROOT, "output", name)
    os.makedirs(out_dir, exist_ok=True)
    res, samples = ((360, 640), 8) if a.preview else ((720, 1280), 20)

    # 1) voices
    clips = tts.synth_story(story, os.path.join(out_dir, "tts"))
    lines, starts, ends, total = build_timeline(story, clips)
    print(f"[tts] {len(lines)} lines, {total:.1f}s total", flush=True)

    # 2) renders
    stills = render_all(story, os.path.join(out_dir, "renders"), res, samples)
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

    # per-frame speech envelope (for mouth flaps)
    fps = compose.FPS
    nframes = int(total * fps)
    hop = sr // fps
    env = np.array([np.sqrt(np.mean(speech[i * hop:(i + 1) * hop] ** 2)) for i in range(nframes)])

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
    cache = {}

    def base(si, v):
        k = (si, v)
        if k not in cache:
            p = stills.get(k) or stills[(si, None)]
            im = Image.open(p).convert("RGB").resize((compose.W, compose.H), Image.LANCZOS)
            card = story["shots"][si].get("card")
            if card and v != "photo":
                im = compose.dim_blur(im, 0.25, 6)
            cache[k] = im
        return cache[k]

    cards = {}
    for si, shot in enumerate(story["shots"]):
        if shot.get("card"):
            assets = {}
            if (si, "photo") in stills:
                assets["photo"] = Image.open(stills[(si, "photo")]).convert("RGB")
            cards[si] = compose.card_image(shot["card"], assets)

    out_mp4 = os.path.join(out_dir, f"{name}.mp4")
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{compose.W}x{compose.H}", "-r", str(fps), "-i", "-", "-i", wav_path,
                           "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-ac", "2", "-shortest", "-movflags", "+faststart", out_mp4],
                          stdin=subprocess.PIPE)
    t0 = time.time()
    si = 0
    ei = 0
    for f in range(nframes):
        t = f / fps
        while si + 1 < len(starts) and t >= starts[si + 1]:
            si += 1
        shot = story["shots"][si]
        # who is talking right now?
        cur = next((L for L in lines if L["start"] <= t < L["start"] + L["dur"]), None)
        variant = None
        if cur and cur["shot"] == si and cur["spk"] in shot.get("chars", {}) and env[f] > 0.035:
            variant = cur["spk"]
        im = compose.moving_frame(base(si, variant), t - starts[si], ends[si] - starts[si],
                                  shot.get("motion", {})).convert("RGBA")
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
