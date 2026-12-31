#!/usr/bin/env bash
# Usage: make.sh <video_dir containing script.json> ; scenes for that video live in engine/scenes.js
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); VID=$(cd "$1" && pwd); W=${WORK:-/tmp/vidwork}; mkdir -p $W/seg $W/tts
cp $HERE/engine/* $W/; cd $W
[ -d node_modules ] || npm i -s d3-geo d3-array world-atlas topojson-client @fontsource/eb-garamond @fontsource/delius
[ -f world.js ] || echo "window.WORLD_TOPO=$(cat node_modules/world-atlas/countries-50m.json);" > world.js
[ -f tts/kokoro-v1.0.onnx ] || for f in kokoro-v1.0.onnx voices-v1.0.bin; do curl -sSL -o tts/$f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f; done
python3 -I $HERE/tts.py $VID/script.json $W/tts $W 1.0
python3 -c "import json;open('timeline.js','w').write('window.TL='+json.dumps(json.load(open('timeline.json')))+';')"
python3 -I $HERE/audio.py $W
export NODE_PATH=$(npm root -g)
N=$(python3 -c "import json;print(int((json.load(open('timeline.json'))['duration']+0.4)*30)+1)"); A=$((N/3)); B=$((2*N/3))
node $HERE/render.js $W seg/a.mp4 0 $A & node $HERE/render.js $W seg/b.mp4 $A $B & node $HERE/render.js $W seg/c.mp4 $B $N & wait
printf "file 'a.mp4'\nfile 'b.mp4'\nfile 'c.mp4'\n" > seg/list.txt
ffmpeg -v error -y -f concat -safe 0 -i seg/list.txt -i mix.wav -map 0:v -map 1:a -c:v copy -af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 192k -shortest -movflags +faststart $VID/video.mp4
echo "done -> $VID/video.mp4"
