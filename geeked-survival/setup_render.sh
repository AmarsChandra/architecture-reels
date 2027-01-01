#!/usr/bin/env bash
# Render-machine setup: only what make_video.py needs (Blender module, Whisper QC,
# Chatterbox venv + model weights). Voice prompts are committed, so Kokoro/Piper are skipped.
set -e
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:$PATH"
pip install -q bpy soundfile librosa faster-whisper numpy pillow
if [ ! -x .venv-tts/bin/python ]; then
  uv venv -q -p 3.11 .venv-tts
  VIRTUAL_ENV=$PWD/.venv-tts uv pip install -q chatterbox-tts "setuptools<81"
fi
.venv-tts/bin/python -c "from chatterbox.tts import ChatterboxTTS; ChatterboxTTS.from_pretrained(device='cpu')"
python3 -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8')"
echo "render machine ready"
