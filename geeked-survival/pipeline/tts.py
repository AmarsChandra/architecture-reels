"""Text-to-speech for every line of a story, using local Piper voices.

Each speaker in the story's "voices" block maps to a Piper model plus options:
  "narrator": {"model": "en_US-ryan-medium", "speed": 1.12, "gain_db": 0}
speed > 1 = faster. Output: one 24-bit-free mono 22.05 kHz WAV per line, plus durations.
"""
import json, os, re, subprocess, wave, hashlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE_DIR = os.path.join(ROOT, "assets", "voices")
SR = 22050

# Words the TTS mispronounces or that read better spelled out.
SAY_AS = {
    r"\b24/7\b": "twenty four seven",
    r"\bmotherfucker\b": "mother fucker",
}


def spoken(text):
    t = text.replace("*", "")
    for pat, rep in SAY_AS.items():
        t = re.sub(pat, rep, t, flags=re.I)
    return t


def read_wav(path):
    with wave.open(path) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        return a, w.getframerate()


def write_wav(path, a, sr=SR):
    a = np.clip(a, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


def trim(a, thresh=0.012, pad=0.03):
    idx = np.where(np.abs(a) > thresh)[0]
    if not len(idx):
        return a
    p = int(pad * SR)
    return a[max(0, idx[0] - p): idx[-1] + p]


def synth_line(text, voice, out_path):
    model = os.path.join(VOICE_DIR, voice["model"] + ".onnx")
    length_scale = 1.0 / voice.get("speed", 1.0)
    raw = out_path + ".raw.wav"
    subprocess.run(["python3", "-m", "piper", "-m", model, "-f", raw, "--length-scale", str(length_scale),
                    "--sentence-silence", "0.05"], input=spoken(text).encode(), check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a, sr = read_wav(raw)
    os.remove(raw)
    assert sr == SR, sr
    a = trim(a)
    # normalise loudness, then optional per-voice gain and shout boost
    rms = np.sqrt(np.mean(a ** 2)) + 1e-9
    a = a * (0.1 / rms) * 10 ** (voice.get("gain_db", 0) / 20)
    if text.strip().endswith("!"):
        a *= 1.25
    write_wav(out_path, a)
    return len(a) / SR


def synth_story(story, work_dir):
    """Returns list of (shot_index, line_index, wav_path, duration)."""
    os.makedirs(work_dir, exist_ok=True)
    out = []
    for si, shot in enumerate(story["shots"]):
        for li, line in enumerate(shot["lines"]):
            voice = story["voices"][line["spk"]]
            h = hashlib.md5(json.dumps([line["text"], voice], sort_keys=True).encode()).hexdigest()[:10]
            path = os.path.join(work_dir, f"{si:03d}_{li}_{line['spk']}_{h}.wav")
            if os.path.exists(path):
                a, _ = read_wav(path)
                dur = len(a) / SR
            else:
                dur = synth_line(line["text"], voice, path)
            out.append((si, li, path, dur))
    return out
