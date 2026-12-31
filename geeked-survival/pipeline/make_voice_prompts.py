#!/usr/bin/env python3
"""Builds the ~10 s voice-timbre prompts Chatterbox conditions on, from synthetic Kokoro voices.

usage: python3 pipeline/make_voice_prompts.py   (needs assets/kokoro/kokoro-v1.0.onnx + voices-v1.0.bin)
Add a cast member: add a (name, kokoro_voice) pair below and use "prompt": name in the story.
Only use synthetic voices or a voice you own/have permission for - never clone a real person.
"""
import os
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KDIR = os.path.join(ROOT, "assets", "kokoro")
OUT = os.path.join(ROOT, "assets", "voice_prompts")
TEXT = ("Okay so here's the thing. I was just walking home from the store, minding my business, "
        "and then out of nowhere this whole crowd shows up. Honestly? It was crazy.")
VOICES = [("narrator", "am_fenrir"), ("kai", "am_puck"), ("officer", "am_onyx"), ("mom", "af_bella"),
          ("guy", "am_echo"), ("girl", "af_nicole")]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    k = Kokoro(os.path.join(KDIR, "kokoro-v1.0.onnx"), os.path.join(KDIR, "voices-v1.0.bin"))
    for name, v in VOICES:
        a, sr = k.create(TEXT, voice=v, speed=1.05, lang="en-us")
        sf.write(os.path.join(OUT, name + ".wav"), a, sr)
        print(name, v, f"{len(a) / sr:.1f}s")
