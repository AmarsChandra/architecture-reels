"""Rebuild VIDEOS.md: one row per finished reel in videos/. Usage: python3 factory/make_index.py"""
import json, os, subprocess, glob
R = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
rows = []
for v in sorted(glob.glob(f"{R}/videos/*.mp4")):
    s = os.path.basename(v)[:-4]
    try: f = json.load(open(f"{R}/buildings/{s}/facts.json"))
    except Exception: f = {}
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", v], capture_output=True, text=True).stdout.strip()
    name = f.get("building") or s.replace("-", " ").title()
    city = str(f.get("city", "")).replace("|", "/")
    year = str(f.get("year", "") or "").replace("|", "/")
    rows.append((name[4:].lower() if name.startswith("The ") else name.lower(), f"| [{name}](videos/{s}.mp4) | {city} | {year} | {float(d or 0):.0f} s | [source](buildings/{s}/) |"))
rows.sort()
out = ["# All videos", "", f"{len(rows)} finished reels, A–Z. Click a name to open the video. Each one has a ready-to-post caption next to it in `videos/<name>.caption.txt`.", "",
       "| Building | Where | Year | Length | Files |", "|---|---|---|---|---|"] + [r for _, r in rows]
open(f"{R}/VIDEOS.md", "w").write("\n".join(out) + "\n")
print(f"VIDEOS.md: {len(rows)} reels")
