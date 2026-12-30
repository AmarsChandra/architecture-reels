#!/usr/bin/env python3
"""
Turn every new song on the audio branch into a road-style foot video.

For each track without a config yet:
  1. pick the file (full track > TikTok sound > 30 s preview)
  2. find the tempo: try the tracker's tempo, half and double; keep the one whose beats land
     on hits in the audio while the half-beats don't (and that is comfortable to tap)
  3. pick the clip: previews use the whole clip; full tracks use the loudest ~50 s stretch
  4. write the config (factory.py song ... --style road), render, then measure sync on the
     rendered video; if sync is poor, try the next tempo candidate
  5. optional --push: commit the config + video and push

Usage:  python3 auto_songs.py [--push] [--only SUBSTRING] [--dry]
"""
import argparse, json, os, re, subprocess, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import factory as fa          # noqa: E402
import generate as g          # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
BRANCH = "audio-files"
PREF = {"full": 0, "TikTok sound": 1, "preview": 2}
THEMES = ["neon", "ice", "candy"]


def branch_tracks():
    subprocess.run(["git", "-C", REPO, "fetch", "-q", "origin", BRANCH], check=True)
    files = subprocess.run(["git", "-C", REPO, "ls-tree", "-r", "--name-only", f"origin/{BRANCH}"],
                           capture_output=True, text=True, check=True).stdout.split("\n")
    songs = {}
    for f in files:
        m = re.match(r"^[^/]+/(.+?) - (.+) \((full|preview|TikTok sound)\)\.(mp3|m4a|wav|flac|ogg)$", f)
        if not m:
            continue
        artist, title, kind = m.group(1), m.group(2), m.group(3)
        clean = re.sub(r"\s*[\(\[].*?[\)\]]", "", title).strip() or title
        key = (sl(artist), sl(clean))
        if key not in songs or PREF[kind] < PREF[songs[key]["kind"]]:
            songs[key] = dict(artist=artist, title=clean, kind=kind, path=f)
    return songs


def sl(x):
    return fa.slug(re.sub(r"['’]", "", x))


def config_name(s):
    return f"song-{sl(s['artist'])}-{sl(s['title'])}-feet"


def onset_times(wav, start, dur):
    import librosa
    y, sr = librosa.load(wav, sr=22050, offset=start, duration=dur)
    return librosa.onset.onset_detect(y=y, sr=sr, units="time") - 512 / sr, y, sr


def score_tempo(wav, start, dur, bpm, on):
    try:
        bt = g.track_beats(wav, start, dur, bpm)
    except SystemExit:
        return None
    if len(bt) < 16:
        return None
    d = np.array([np.min(np.abs(on - t)) for t in bt])
    half = (bt[:-1] + bt[1:]) / 2
    dh = np.array([np.min(np.abs(on - t)) for t in half])
    real = 60 / np.median(np.diff(bt))
    on_p, half_p = np.mean(d < 0.05) * 100, np.mean(dh < 0.05) * 100
    comfy = 0 if 72 <= real <= 150 else 25
    return dict(bpm=round(float(real), 1), on=on_p, half=half_p, score=on_p - 0.3 * half_p - comfy)


def tempo_candidates(wav, start, dur):
    import librosa
    on, y, sr = onset_times(wav, start, dur)
    t0 = float(np.atleast_1d(librosa.beat.beat_track(y=y, sr=sr)[0])[0])
    cands = []
    for b in {t0, t0 / 2, t0 * 2}:
        if 60 <= b <= 190:
            r = score_tempo(wav, start, dur, b, on)
            if r and all(abs(r["bpm"] - c["bpm"]) > 2 for c in cands):
                cands.append(r)
    return sorted(cands, key=lambda c: -c["score"])


def pick_start(wav, dur_total, want):
    """Full tracks: the loudest `want`-second window, snapped to a whole second; previews: 0."""
    if dur_total < want + 15:
        return 0.0
    import librosa
    y, sr = librosa.load(wav, sr=11025, mono=True)
    rms = librosa.feature.rms(y=y, hop_length=1024)[0]
    fps = sr / 1024
    best, bs = 0.0, -1
    for s in np.arange(max(8.0, dur_total * 0.12), max(10.0, min(dur_total * 0.55, dur_total - want - 2)), 2.0):
        v = rms[int(s * fps):int((s + want) * fps)].mean()
        if v > bs:
            best, bs = float(s), v
    return best


def sync_check(name, cfg):
    import librosa
    a = cfg["song"]["audio"]
    wav = fa.fetch_audio(a)
    bt = g.track_beats(wav, a["start"], 120, cfg["song"]["bpm"])
    intro, segs, _, _ = g.build_timeline(cfg, bt)
    notes = g.build_chart(cfg, segs, g.HIT_Y, g.SPAWN_Y)
    tmp = os.path.join(fa.AUDIO_CACHE, "sync.wav")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", fa.video_path(name), "-ac", "1", "-ar", "22050", tmp],
                   check=True)
    y, sr = librosa.load(tmp, sr=22050)
    on = librosa.onset.onset_detect(y=y, sr=sr, units="time") - 512 / sr
    nt = np.array(sorted(set(round(n["t"], 3) for n in notes)))
    d = np.array([np.min(np.abs(on - t)) for t in nt])
    rb = np.random.default_rng(0).uniform(nt.min(), nt.max(), 2000)
    dr = np.array([np.min(np.abs(on - t)) for t in rb])
    return np.mean(d < 0.05) * 100, np.mean(dr < 0.05) * 100, np.median(d) * 1000


def make(s, push=False):
    name = config_name(s)
    spec = {"branch": BRANCH, "path": s["path"], "start": 0.0}
    wav = fa.fetch_audio(spec)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav],
                               capture_output=True, text=True).stdout)
    full = dur > 60
    start = pick_start(wav, dur, 50) if full else 0.0
    clip = min(dur - start, 60)
    cands = tempo_candidates(wav, start, clip)
    if not cands:
        print(f"SKIP {name}: no steady beat found")
        return None
    print(f"{name}: {s['kind']} {dur:.0f}s start {start:.1f}  tempo candidates " +
          ", ".join(f"{c['bpm']}({c['on']:.0f}/{c['half']:.0f})" for c in cands))
    theme = THEMES[sum(map(ord, name)) % 3]
    best = None
    for c in cands[:3]:
        length = 46.0 if full else clip - 2.5
        while length > 12:
            subprocess.run([sys.executable, os.path.join(HERE, "factory.py"), "song", s["title"], s["artist"], str(c["bpm"]),
                            "--audio", s["path"], "--start", f"{start:.2f}", "--length", f"{length:.1f}",
                            "--theme", theme, "--style", "road", "--force", "--name", name],
                           check=True, capture_output=True)
            r = subprocess.run([sys.executable, os.path.join(HERE, "factory.py"), "render", name],
                               capture_output=True, text=True)
            if r.returncode == 0:
                break
            if "audio clip has" in r.stderr + r.stdout:
                length -= 2.5
                continue
            print(r.stdout[-400:], r.stderr[-800:])
            length = 0
        if length <= 12:
            continue
        cfg = json.load(open(os.path.join(fa.CONFIGS, name + ".json")))
        hit, rnd, med = sync_check(name, cfg)
        print(f"   bpm {c['bpm']}: sync {hit:.0f}% vs random {rnd:.0f}%, median {med:.0f} ms")
        res = (hit - rnd, c["bpm"], hit, rnd, med)
        if best is None or res[0] > best[0]:
            best = res
            keep = open(fa.video_path(name), "rb").read(), json.dumps(cfg, indent=2, ensure_ascii=False)
        if hit - rnd >= 25 and med <= 40:
            break
    if best is None:
        print(f"SKIP {name}: could not render")
        return None
    open(fa.video_path(name), "wb").write(keep[0])           # restore the best attempt
    open(os.path.join(fa.CONFIGS, name + ".json"), "w").write(keep[1])
    print(f"DONE {name} bpm {best[1]} sync {best[2]:.0f}/{best[3]:.0f} median {best[4]:.0f} ms")
    if push:
        git_push(name, f"rhythm-music: road-style foot video, {s['artist']} - {s['title']}")
    return name


def git_push(name, msg):
    cfg_rel = os.path.relpath(os.path.join(fa.CONFIGS, name + ".json"), REPO)
    vid_rel = os.path.relpath(fa.video_path(name), REPO)
    run = lambda *a: subprocess.run(["git", "-C", REPO, *a], capture_output=True, text=True)
    run("add", cfg_rel, vid_rel)
    run("commit", "-q", "-m", msg + "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n"
        "Claude-Session: https://claude.ai/code/session_01QH9MzyxAUvCeyeV9A1WR6s")
    for i in range(5):
        if run("pull", "-q", "--rebase", "--autostash", "origin", "claude/reels-factory").returncode == 0 and \
                run("push", "-q", "origin", "claude/reels-factory").returncode == 0:
            print("   pushed", name)
            return
        import time
        time.sleep(2 ** (i + 1))
    print("   PUSH FAILED", name)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--push", action="store_true")
    ap.add_argument("--only", default=None)
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    songs = branch_tracks()
    todo = [s for s in songs.values() if not os.path.exists(os.path.join(fa.CONFIGS, config_name(s) + ".json"))
            and (a.only is None or a.only in config_name(s))]
    print(f"{len(todo)} new songs on {BRANCH}")
    for s in sorted(todo, key=lambda s: (PREF[s["kind"]], config_name(s))):
        if a.dry:
            print("  ", config_name(s), s["kind"])
            continue
        try:
            make(s, a.push)
        except Exception as e:                       # keep going with the next song
            print(f"FAIL {config_name(s)}: {e}")


if __name__ == "__main__":
    main()
