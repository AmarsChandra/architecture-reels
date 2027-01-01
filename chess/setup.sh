#!/usr/bin/env bash
# One-time setup for the chess format: the shared Worst Lives dependencies + chess extras.
set -e
cd "$(dirname "$0")"
bash ../worst-lives/setup.sh              # fluidsynth + soundfont, ffmpeg, Kokoro models, Whisper, fonts, Playwright, SFX
pip3 install chess                        # python-chess: independent move validation in ./make.sh <ep> check
# optional: apt-get install -y stockfish   # engine checks for puzzles / refutations (see WORKFLOW §0)
python3 pipeline/chess_sfx.py             # clack / lift / capture / check / checkmate SFX -> assets/audio
echo "chess setup done"
