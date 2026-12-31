#!/usr/bin/env bash
# One-time setup (~8 GB): Blender-as-module + Piper/Kokoro (main Python 3.13),
# Chatterbox TTS in its own Python 3.11 venv (.venv-tts), model files (not committed).
set -e
cd "$(dirname "$0")"
pip install -q bpy piper-tts kokoro-onnx soundfile librosa faster-whisper numpy pillow
# Chatterbox needs Python 3.11 + torch; keep it isolated
if [ ! -x .venv-tts/bin/python ]; then
  uv venv -q -p 3.11 .venv-tts
  VIRTUAL_ENV=$PWD/.venv-tts uv pip install -q chatterbox-tts "setuptools<81"   # setuptools: Perth watermarker
fi
mkdir -p assets/voices assets/kokoro
for v in ryan joe hfc_male kristin amy bryce norman; do
  base="https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/$v/medium/en_US-$v-medium"
  for ext in onnx onnx.json; do
    f="assets/voices/en_US-$v-medium.$ext"; [ -s "$f" ] || curl -sfL -o "$f" "$base.$ext"
  done
done
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "assets/kokoro/$f" ] || curl -sfL -o "assets/kokoro/$f" \
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
[ -s assets/voice_prompts/narrator.wav ] || python3 pipeline/make_voice_prompts.py
echo "ready: python3 pipeline/make_video.py stories/search_party.json --preview"
