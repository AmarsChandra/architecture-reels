"""Build music stems, mix VO + music + SFX from build/cues.json, and mux the final MP4.
usage: python3 pipeline/mix.py episodes/<ep> [--video build/video_silent.mp4]"""
import os, sys, json, subprocess, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audio_lib as A

ap = argparse.ArgumentParser(); ap.add_argument("episode"); ap.add_argument("--video"); ap.add_argument("--out")
a = ap.parse_args()
ep = os.path.abspath(a.episode); b = os.path.join(ep, "build")
cues = json.load(open(os.path.join(b, "cues.json")))
dur = cues["duration"]
if not os.path.exists(os.path.join(A.ASSETS, "whoosh.wav")):
    A.build_sfx_library()
stems = A.build_music_stems(dur + 4, os.path.join(b, "music"), flavor=cues.get("flavor", "generic"), bpm=cues.get("bpm", 112))
mix_path = A.mix(dur, os.path.join(b, "vo.wav"), stems, cues["music"], cues["sfx"], os.path.join(b, "mix.wav"))
print("mix ->", mix_path, f"({len(cues['sfx'])} sfx cues, {len(cues['music'])} music cues)")
video = a.video or os.path.join(b, "video_silent.mp4")
if os.path.exists(video):
    out = a.out or os.path.join(ep, os.path.basename(ep) + ".mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-i", mix_path, "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "44100", "-shortest", "-movflags", "+faststart", out], check=True)
    print("final ->", out)
