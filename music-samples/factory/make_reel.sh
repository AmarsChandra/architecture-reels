#!/usr/bin/env bash
# usage: ./make_reel.sh episodes/<slug> [--stills]
# env: TEMPLATE (Map default|Forensic|Card|Episode|Pop), EPISODE (episode json name), OUT_SUFFIX, STILL_FRAMES
set -euo pipefail
ROOT=$(cd "$(dirname "$0")" && pwd); EP=$(cd "$1" && pwd); SLUG=$(basename "$EP")
mkdir -p "$EP/public/clips" "$EP/public/img"; cp "$ROOT/renderer/assets/globe.png" "$EP/public/img/"; cd "$EP" && python3 -I "$ROOT/pipeline/make_clips.py" "$EP"
python3 -I "$ROOT/pipeline/pop_art.py" "$EP/public"   # Warhol tiles for the Pop template
mkdir -p "$EP/public/img/glow"   # pre-blurred backgrounds (CSS blur is very slow to render)
for f in "$EP"/public/img/*.jpg; do ffmpeg -v error -y -i "$f" -vf "scale=160:-1,gblur=sigma=12,eq=saturation=1.4,scale=740:-1" "$EP/public/img/glow/$(basename "$f")"; done
python3 -I -c "import json,sys;json.dump({'ep':json.load(open('$EP/${EPISODE:-episode.json}')),'peaks':json.load(open('$EP/public/clips/peaks.json'))},open('$EP/props.json','w'))"
cd "$ROOT/renderer"; mkdir -p "$ROOT/out"
if [ "${2:-}" = "--stills" ]; then
  for f in ${STILL_FRAMES:-60 300 520 760 1000 1250 1500 1750 1950 2050}; do
    npx remotion still src/index.jsx ${TEMPLATE:-Map} "$ROOT/out/${SLUG}${OUT_SUFFIX:-}_f$f.png" --frame=$f --props="$EP/props.json" --public-dir="$EP/public" --browser-executable=/opt/pw-browsers/chromium --log=error
  done
else
  npx remotion render src/index.jsx ${TEMPLATE:-Map} "$ROOT/out/$SLUG${OUT_SUFFIX:-}.mp4" --props="$EP/props.json" --public-dir="$EP/public" \
    --browser-executable=/opt/pw-browsers/chromium --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=192k --log=error
  echo "rendered $ROOT/out/$SLUG${OUT_SUFFIX:-}.mp4"
fi
