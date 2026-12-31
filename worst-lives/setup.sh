#!/usr/bin/env bash
# One-time setup (Ubuntu/Debian + Python 3.11+ + Node 18+). Chromium/Playwright must be available to node.
set -e
cd "$(dirname "$0")"
sudo apt-get install -y fluidsynth fluid-soundfont-gm ffmpeg || apt-get install -y fluidsynth fluid-soundfont-gm ffmpeg
pip3 install kokoro-onnx soundfile faster-whisper librosa mido pedalboard pyloudnorm scipy
npm ls playwright >/dev/null 2>&1 || npm i playwright && npx playwright install chromium
mkdir -p models assets/fonts
[ -f models/kokoro-v1.0.onnx ] || curl -L -o models/kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
[ -f models/voices-v1.0.bin ]  || curl -L -o models/voices-v1.0.bin  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
[ -f assets/fonts/Montserrat.ttf ] || curl -L -o assets/fonts/Montserrat.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf"
[ -f assets/fonts/Anton.ttf ] || curl -L -o assets/fonts/Anton.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf"
python3 pipeline/audio_lib.py   # builds the SFX library into assets/audio
echo "setup done"
