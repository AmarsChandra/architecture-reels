#!/usr/bin/env python3
"""
Rhythm-reel factory.

  python3 factory.py song "Last Christmas" "Wham!" 107 --body feet --theme xmas
        -> writes configs/song-last-christmas-feet.json (chart locked to the song's BPM)
  python3 factory.py pd jingle-bells --body feet
        -> configs/pd-jingle-bells-feet.json (public-domain melody, own arrangement, song in the video)
  python3 factory.py pd all            -> feet + cheeks configs for every song in pd_songs.py
  python3 factory.py render            -> renders every config that has no video yet
  python3 factory.py render NAME ...   -> (re)renders just those configs
  python3 factory.py list              -> configs and whether each has a video

Videos land in ../videos/BODY/NAME.mp4 (BODY = feet, cheeks, eyes) and, for licensed-song
reels, NAME.sound.txt (which official sound to add and how to line it up).
Song reels contain only a guide click, never the song itself.
"""
import argparse, copy, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CONFIGS = os.path.join(HERE, "configs")
VIDEOS = os.path.join(HERE, "..", "videos")

# level themes: (bg_top, bg_bottom, accent) per level
THEMES = {
    "neon":  [("#2b1157", "#0e0620", "#7fe7ff"), ("#0c4450", "#04161b", "#5effc8"), ("#561060", "#1a0420", "#ff8af0"),
              ("#6a3008", "#1e0b02", "#ffc14a"), ("#6a0a16", "#1c0205", "#ffd34a")],
    "ice":   [("#123a6b", "#050f20", "#9fd8ff"), ("#1f2f7a", "#080b24", "#b6a6ff"), ("#0b5a6e", "#021820", "#6ff5ff"),
              ("#3d1a7a", "#0e0522", "#e59bff"), ("#7a0f3d", "#22030f", "#ff9ec7")],
    "candy": [("#7a1f5c", "#24061a", "#ffb3e6"), ("#1f5f7a", "#061c24", "#9af2ff"), ("#5f7a1f", "#18200a", "#e3ff8a"),
              ("#7a4a1f", "#241606", "#ffd08a"), ("#7a1f1f", "#240606", "#ff8a8a")],
    "xmas":  [("#0f4a2a", "#03160c", "#bfffd6"), ("#123a6b", "#050f20", "#cfe8ff"), ("#6a0f1a", "#1c0306", "#ffd34a"),
              ("#0f4a2a", "#03160c", "#ffd34a"), ("#7a0a12", "#1c0205", "#fff1b0")],
}
LANE_COLORS = {
    "neon": ("#ff3d9a", "#7dff4f"), "ice": ("#ffa62b", "#2be4ff"),
    "candy": ("#ff5fd2", "#4fffb0"), "xmas": ("#ff4545", "#4dff88"),
}
HOOKS = {
    "feet": ("CURL YOUR TOES", "TAP YOUR TOES"),
    "cheeks": ("PUFF YOUR CHEEKS", "PUFF YOUR CHEEKS"),
    "eyes": ("BLINK ON THE BEAT", "WINK ON THE BEAT"),
}
EMOJI = {"feet": "🦶", "cheeks": "🐹", "eyes": "👀"}
LEVEL_NAMES = ["WARM UP", "GETTING HARDER", "TROLL MODE", "PANIC", "IMPOSSIBLE"]
LEAD = [1.35, 1.15, 1.0, 0.88, 0.78]


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def cmd_song(a):
    spb = 60.0 / a.bpm
    bar = 4 * spb
    # 5 levels, as close to the target length as whole bars allow
    total_bars = max(5, round((a.length - 4 * spb) / bar))
    base, extra = divmod(total_bars, 5)
    bars = [base + (1 if i < extra else 0) for i in range(5)]
    theme = THEMES[a.theme]
    hook = HOOKS[a.body][0 if a.variant % 2 else 1] if a.hook is None else a.hook
    levels = []
    for i in range(5):
        top, bot, acc = theme[i]
        diff = i if a.bpm < 135 else max(0, i - 1) if i < 4 else 3   # fast songs: cap density
        levels.append(dict(name=f"LEVEL {i + 1}", subtitle=LEVEL_NAMES[i], bpm=a.bpm, bars=bars[i],
                           difficulty=diff, lead_time=LEAD[i], bg_top=top, bg_bottom=bot,
                           accent=acc, subtitle_color=acc))
    base = f"{slug(a.artist)}-{slug(a.title)}" if a.audio else slug(a.title)
    name = a.name or f"song-{base}-{a.body}" + (f"-{a.variant}" if a.variant > 1 else "")
    cfg = dict(
        seed=a.seed if a.seed is not None else sum(map(ord, name)) % 1000,
        fps=30, width=1080, height=1920,
        font="/usr/share/fonts/opentype/inter/InterDisplay-Black.otf",
        body=a.body, skin=a.skin,
        hook_title=hook, hook_subtitle=f"TO {a.title.upper()}",
        outro_title=["WHAT LEVEL", "BROKE YOU?"], outro_subtitle="COMMENT IT", outro_seconds=4.0,
        lanes=[{"name": "left", "color": LANE_COLORS[a.theme][0]},
               {"name": "right", "color": LANE_COLORS[a.theme][1]}],
        song=dict(title=a.title, artist=a.artist, bpm=a.bpm, offset=0.0,
                  **({"audio": {"branch": a.branch, "path": a.audio, "start": a.start}} if a.audio else {})),
        **({"song_label": f"{a.artist.upper()} - {a.title.upper()}"} if a.audio else {}),
        **({"style": a.style} if a.style else {}),
        levels=levels,
    )
    path = os.path.join(CONFIGS, name + ".json")
    if os.path.exists(path) and not a.force:
        sys.exit(f"{path} exists (use --force)")
    json.dump(cfg, open(path, "w"), indent=2, ensure_ascii=False)
    secs = 4 * spb + sum(bars) * bar + 4
    print(f"wrote {path}  ({sum(bars)} bars, ~{secs:.0f} s)")


PD_SPEED = [1.0, 1.12, 1.25, 1.38, 1.52]        # tempo multiplier per level
PD_SECONDS = [8.5, 12.5, 11.5, 10.5, 10.0]     # target length per level


def cmd_pd(a):
    sys.path.insert(0, HERE)
    from pd_songs import SONGS
    ids = sorted(SONGS) if a.song == "all" else [a.song]
    bodies = [a.body or "feet"]                      # feet is the default format
    for sid in ids:
        song = SONGS[sid]
        for body in bodies:
            name = f"pd-{sid}-{body}"
            path = os.path.join(CONFIGS, name + ".json")
            if os.path.exists(path) and not a.force:
                print(f"skip {name} (exists)")
                continue
            theme_name = a.theme or song.get("theme", "xmas")
            theme = THEMES[theme_name]
            levels = []
            for i in range(5):
                bpm = round(song["bpm"] * PD_SPEED[i])
                bars = max(2, round(PD_SECONDS[i] * bpm / 60 / song["meter"]))
                top, bot, acc = theme[i]
                levels.append(dict(name=f"LEVEL {i + 1}", subtitle=["WARM UP", "FASTER", "TROLL SPEED", "PANIC",
                                                                    "IMPOSSIBLE"][i],
                                   bpm=bpm, bars=bars, difficulty=i, lead_time=LEAD[i],
                                   bg_top=top, bg_bottom=bot, accent=acc, subtitle_color=acc))
            hook = HOOKS[body][0]
            cfg = dict(
                seed=sum(map(ord, name)) % 1000, fps=30, width=1080, height=1920,
                font="/usr/share/fonts/opentype/inter/InterDisplay-Black.otf",
                body=body, skin=a.skin or ("#ffd6b0" if theme_name != "candy" else "#c9b6ff"),
                hook_title=hook, hook_subtitle="IT GETS FASTER",
                song_label=song["title"].upper(),
                outro_title=["WHAT LEVEL", "BROKE YOU?"], outro_subtitle="COMMENT IT", outro_seconds=4.0,
                lanes=[{"name": "left", "color": LANE_COLORS[theme_name][0]},
                       {"name": "right", "color": LANE_COLORS[theme_name][1]}],
                pd_song=sid,
                levels=levels,
            )
            json.dump(cfg, open(path, "w"), indent=2, ensure_ascii=False)
            print(f"wrote {path}")


def sound_note(cfg):
    s = cfg["song"]
    return (f"Sound: \"{s['title']}\" by {s['artist']} (official sound from the TikTok/Reels library)\n"
            f"Chart tempo: {s['bpm']} BPM, constant.\n\n"
            "This video only has a guide track (countdown beeps + a click on every beat).\n"
            "1. Upload the video, tap 'Add sound' and pick the official sound above.\n"
            "2. Turn the original (guide) volume down to 0 when it lines up, or keep it low while you align.\n"
            "3. Trim/drag the sound so a strong downbeat lands exactly on 'GO!'. The clicks should then sit on the drum hits.\n"
            "4. Watch the last level: if the notes drift off the beat, nudge \"bpm\" in the config by 0.2-0.5 and re-render,\n"
            "   or chart from your own copy of the song for exact sync:\n"
            "   python3 generate.py configs/NAME.json --audio song.mp3 --start 45 -o out/NAME-synced.mp4\n")


AUDIO_CACHE = os.path.join(HERE, "out", "audio")      # git-ignored


def fetch_audio(spec):
    """Pull a track from the repo's audio branch into the local cache, as WAV."""
    os.makedirs(AUDIO_CACHE, exist_ok=True)
    wav = os.path.join(AUDIO_CACHE, slug(spec["path"]) + ".wav")
    if not os.path.exists(wav):
        repo = os.path.abspath(os.path.join(HERE, "..", ".."))
        subprocess.run(["git", "-C", repo, "fetch", "-q", "origin", spec["branch"]], check=True)
        raw = subprocess.run(["git", "-C", repo, "show", f"origin/{spec['branch']}:{spec['path']}"],
                             capture_output=True, check=True).stdout
        tmp = wav + ".src"
        open(tmp, "wb").write(raw)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-ar", "44100", wav], check=True)
        os.remove(tmp)
    return wav


def render(name, style=None):
    cfg_path = os.path.join(CONFIGS, name + ".json")
    cfg = json.load(open(cfg_path))
    out = video_path(name, style)
    if style:                                   # re-skin an existing config without touching it
        cfg["style"] = style
        os.makedirs(AUDIO_CACHE, exist_ok=True)
        cfg_path = os.path.join(AUDIO_CACHE, f"{name}.{style}.json")
        json.dump(cfg, open(cfg_path, "w"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cmd = [sys.executable, os.path.join(HERE, "generate.py"), cfg_path, "-o", out]
    audio = cfg.get("song", {}).get("audio")
    if audio:                                   # the song itself goes in the video
        cmd += ["--audio", fetch_audio(audio), "--start", str(audio["start"])]
    subprocess.run(cmd, check=True)
    wav = out.replace(".mp4", ".wav")
    if os.path.exists(wav):
        os.remove(wav)
    if "song" in cfg and not audio:
        open(out.replace(".mp4", ".sound.txt"), "w").write(sound_note(cfg))
    mb = os.path.getsize(out) / 1e6
    if mb > 95:
        print(f"WARNING: {out} is {mb:.0f} MB, over the repo's 95 MB limit")
    print(f"done {name}  ({mb:.0f} MB)")


def video_path(name, style=None):
    cfg = json.load(open(os.path.join(CONFIGS, name + ".json")))
    style = style or cfg.get("style")
    folder = cfg.get("body", "feet") + (f"-{style}" if style and style != "classic" else "")
    return os.path.join(VIDEOS, folder, name + ".mp4")


def all_configs():
    return sorted(f[:-5] for f in os.listdir(CONFIGS) if f.endswith(".json"))


def cmd_render(a):
    names = a.names or [n for n in all_configs() if not os.path.exists(video_path(n, a.style))
                        and (not a.style or json.load(open(os.path.join(CONFIGS, n + ".json"))).get("body", "feet") == "feet")]
    if not names:
        print("nothing to render: every config has a video")
    for n in names:
        render(n, a.style)


def cmd_list(a):
    for n in all_configs():
        has = os.path.exists(video_path(n))
        print(f"{'✓' if has else '·'} {n}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("song", help="create a config locked to a song's BPM")
    s.add_argument("title"); s.add_argument("artist"); s.add_argument("bpm", type=float)
    s.add_argument("--body", choices=sorted(HOOKS), default="feet")
    s.add_argument("--theme", choices=sorted(THEMES), default="neon")
    s.add_argument("--length", type=float, default=56, help="target seconds before the outro")
    s.add_argument("--hook", default=None); s.add_argument("--skin", default="#ffd6b0")
    s.add_argument("--variant", type=int, default=1); s.add_argument("--seed", type=int, default=None)
    s.add_argument("--name", default=None); s.add_argument("--force", action="store_true")
    s.add_argument("--audio", default=None, help="path of the track on the audio branch: puts the song in the video")
    s.add_argument("--branch", default="audio-files"); s.add_argument("--start", type=float, default=0.0)
    s.add_argument("--style", default=None, help="road: perspective-road look (videos go to videos/<body>-road/)")
    s.set_defaults(fn=cmd_song)
    p = sub.add_parser("pd", help="config(s) for public-domain songs with built-in arrangement")
    p.add_argument("song", help="song id from pd_songs.py, or 'all'")
    p.add_argument("--body", choices=sorted(HOOKS), default=None, help="feet, cheeks or eyes")
    p.add_argument("--theme", choices=sorted(THEMES), default=None)
    p.add_argument("--skin", default=None); p.add_argument("--force", action="store_true")
    p.set_defaults(fn=cmd_pd)
    r = sub.add_parser("render", help="render configs that have no video yet (or the named ones)")
    r.add_argument("names", nargs="*")
    r.add_argument("--style", default=None, help="road: re-render in the perspective-road look into videos/<body>-road/")
    r.set_defaults(fn=cmd_render)
    l = sub.add_parser("list"); l.set_defaults(fn=cmd_list)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
