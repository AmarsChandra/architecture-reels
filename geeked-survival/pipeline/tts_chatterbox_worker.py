"""Chatterbox TTS worker. Runs inside the Python 3.11 venv (see setup.sh), one model load per batch.

usage: <venv>/bin/python tts_chatterbox_worker.py jobs.json
jobs.json: [{"text", "prompt", "exaggeration", "cfg", "seed", "temperature", "out"}, ...]
Writes 24 kHz mono WAVs. Output carries Chatterbox's built-in Perth audio watermark.
"""
import json, sys, time
import torch
import torchaudio as ta
from chatterbox.tts import ChatterboxTTS


def main():
    jobs = json.load(open(sys.argv[1]))
    torch.set_num_threads(4)
    model = ChatterboxTTS.from_pretrained(device="cpu")
    for j in jobs:
        t = time.time()
        torch.manual_seed(j.get("seed", 0))
        wav = model.generate(j["text"], audio_prompt_path=j["prompt"], exaggeration=j.get("exaggeration", 0.6),
                             cfg_weight=j.get("cfg", 0.4), temperature=j.get("temperature", 0.8))
        ta.save(j["out"], wav, model.sr)
        print(f"[cb] {wav.shape[-1] / model.sr:5.1f}s in {time.time() - t:4.0f}s  {j['text'][:60]}", flush=True)


if __name__ == "__main__":
    main()
