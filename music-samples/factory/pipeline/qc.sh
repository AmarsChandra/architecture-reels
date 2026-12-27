#!/usr/bin/env bash
# usage: qc.sh out/<slug>.mp4   -> prints checks, writes out/<slug>_sheet.jpg
set -euo pipefail
F=$1; B=${F%.mp4}
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate,channels:format=duration,size -of compact "$F"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F")
python3 -c "d=float('$D'); print('duration', round(d,1), 'OK' if 55<=d<=75 else 'WARN: outside 55-75s')"
ffmpeg -nostats -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:" | sed 's/^ */  /'
ffmpeg -v error -y -i "$F" -vf "fps=1/3,scale=270:-1,tile=6x4" -frames:v 1 "${B}_sheet.jpg" && echo "sheet ${B}_sheet.jpg"
