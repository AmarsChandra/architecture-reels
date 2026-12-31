#!/usr/bin/env bash
# One-time setup: Python deps + Piper voice models (~60 MB each, not committed).
set -e
cd "$(dirname "$0")"
pip install -q bpy piper-tts numpy pillow
mkdir -p assets/voices
for v in ryan joe hfc_male kristin amy bryce norman; do
  base="https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/$v/medium/en_US-$v-medium"
  for ext in onnx onnx.json; do
    f="assets/voices/en_US-$v-medium.$ext"
    [ -s "$f" ] || curl -sfL -o "$f" "$base.$ext"
  done
done
echo "ready: python3 pipeline/make_video.py stories/search_party.json --preview"
