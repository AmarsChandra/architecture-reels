#!/usr/bin/env bash
# Build a chess episode end-to-end (same pipeline as worst-lives/make.sh, chess engine page + chess SFX).
#   ./make.sh <episode>            voice -> render -> mix -> episodes/<episode>/<episode>.mp4
#   ./make.sh <episode> preview    voice + contact sheet (fast storyboard check)
#   ./make.sh <episode> stills     contact sheet only, reusing the voice (after storyboard edits)
#   ./make.sh <episode> video      re-render + re-mix only (keeps the voice)
#   ./make.sh <episode> check      validate the game's moves (and print every ply with check/mate flags)
set -euo pipefail
cd "$(dirname "$0")"
HERE="$(pwd)"; WL="$HERE/../worst-lives"
EP="$1"; MODE="${2:-full}"; DIR="$HERE/episodes/$EP"
[ -f "$DIR/script.txt" ] || { echo "missing $DIR/script.txt"; exit 1; }
if [ "$MODE" = "check" ]; then node pipeline/check_games.js "$DIR"; exit 0; fi
node pipeline/check_games.js "$DIR" --quiet
if [ "$MODE" != "video" ] && [ "$MODE" != "stills" ]; then
  python3 "$WL/pipeline/pronounce.py" "$DIR" 2>&1 | grep -v -i warn
  python3 pipeline/voice.py "$DIR" 2>&1 | grep -v -i warn
fi
if [ "$MODE" = "preview" ] || [ "$MODE" = "stills" ]; then
  DUR=$(python3 -c "import json;print(json.load(open('$DIR/build/words.json'))['duration'])")
  TS=$(python3 -c "print(','.join(f'{t:.2f}' for t in [x*2.0+0.6 for x in range(int($DUR/2.0)+1)]))")
  rm -rf "$DIR/build/stills"; (cd "$WL/engine" && node render.js "$DIR" --html "$HERE/engine/index.html" --still "$TS")
  python3 - "$DIR" <<'PY'
import sys,glob,re,subprocess
d=sys.argv[1]; fs=sorted(glob.glob(d+"/build/stills/t*.jpg"),key=lambda f:float(re.findall(r"t([\d.]+)\.jpg",f)[0]))
inp=sum([["-i",f] for f in fs],[]); n=len(fs); cols=10
lay="|".join(f"{(i%cols)*216}_{(i//cols)*384}" for i in range(n))
flt="".join(f"[{i}]scale=216:-1[v{i}];" for i in range(n))+"".join(f"[v{i}]" for i in range(n))+f"xstack=inputs={n}:layout={lay}:fill=black"
subprocess.run(["ffmpeg","-v","error","-y",*inp,"-filter_complex",flt,d+"/build/preview_sheet.jpg"],check=True)
print("preview ->",d+"/build/preview_sheet.jpg")
PY
  exit 0
fi
echo "waiting for render slot..."
( flock 9; echo "rendering $EP"; cd "$WL/engine" && node render.js "$DIR" --html "$HERE/engine/index.html" --fps "${FPS:-30}" --workers "${WORKERS:-4}" ) 9>/tmp/worstlives_render.lock
python3 pipeline/mix.py "$DIR" 2>&1 | grep -v -i warn
