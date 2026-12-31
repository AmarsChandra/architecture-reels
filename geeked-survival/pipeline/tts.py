"""Voiceover for every line of a story.

Engines (per speaker, in the story's "voices" block):
  chatterbox (default, expressive): {"engine": "chatterbox", "prompt": "narrator", "exaggeration": 0.75,
                                     "cfg": 0.35, "tempo": 1.08}
      "prompt" names assets/voice_prompts/<name>.wav: a ~10 s clip that sets the voice timbre
      (the bundled prompts are synthetic Kokoro voices; see make_voice_prompts.py).
  piper (fast fallback):             {"engine": "piper", "model": "en_US-ryan-medium", "speed": 1.12}

Every chatterbox line is transcribed with Whisper and regenerated (new seed) if words are
missing/garbled or it runs long. Output: 44.1 kHz mono WAV per line.
"""
import json, os, re, subprocess, wave, hashlib, tempfile
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(ROOT, "assets", "voices")
PROMPT_DIR = os.path.join(ROOT, "assets", "voice_prompts")
_CANDIDATES = [os.environ.get("TTS_VENV_PY", ""), os.path.join(ROOT, ".venv-tts", "bin", "python"),
               os.path.join(os.path.expanduser("~"), ".venv-tts", "bin", "python"), "/home/user/.venv-tts/bin/python"]
VENV_PY = next((c for c in _CANDIDATES if c and os.path.exists(c)), _CANDIDATES[1])
SR = 44100
MAX_TRIES = 5

SAY_AS = {  # spellings that read better aloud
    r"\b24/7\b": "twenty four seven",
    r"\b47\b": "forty-seven",
}


def spoken(text):
    t = text.replace("*", "")
    for pat, rep in SAY_AS.items():
        t = re.sub(pat, rep, t, flags=re.I)
    return t


def read_wav(path):
    with wave.open(path) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        if w.getnchannels() > 1:
            a = a.reshape(-1, w.getnchannels()).mean(axis=1)
        return a, w.getframerate()


def write_wav(path, a, sr=SR):
    a = np.clip(a, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


def ffmpeg_filter(src, dst, af):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", af, "-ar", str(SR), "-ac", "1", dst], check=True)


def trim(a, sr, thresh=0.01, pad=0.04):
    idx = np.where(np.abs(a) > thresh)[0]
    if not len(idx):
        return a
    p = int(pad * sr)
    return a[max(0, idx[0] - p): idx[-1] + p]


def max_gap(a, sr, thresh=0.01):
    """Longest internal silence (s): catches stalls/garbage pauses."""
    env = np.convolve(np.abs(a) > thresh, np.ones(int(0.02 * sr)), "same") > 0
    gaps, run = [], 0
    for v in env:
        run = 0 if v else run + 1
        gaps.append(run)
    return max(gaps) / sr if gaps else 0


def finish(raw_path, out_path, voice, text):
    """Tempo, trim, loudness. Returns duration."""
    tmp = out_path + ".tmp.wav"
    af = []
    tempo = voice.get("tempo", 1.0)
    if abs(tempo - 1.0) > 1e-3:
        af.append(f"atempo={tempo}")
    af += ["highpass=f=70", "acompressor=threshold=-20dB:ratio=3:attack=5:release=80"]
    ffmpeg_filter(raw_path, tmp, ",".join(af))
    a, sr = read_wav(tmp)
    os.remove(tmp)
    a = trim(a, sr)
    rms = np.sqrt(np.mean(a ** 2)) + 1e-9
    a = a * (0.1 / rms) * 10 ** (voice.get("gain_db", 0) / 20)
    if text.strip().endswith("!"):
        a *= 1.2
    write_wav(out_path, a)
    return len(a) / SR


# --------------------------------------------------------------- piper
def synth_piper(text, voice, out_path):
    model = os.path.join(VOICE_DIR, voice["model"] + ".onnx")
    raw = out_path + ".raw.wav"
    subprocess.run(["python3", "-m", "piper", "-m", model, "-f", raw, "--length-scale", str(1.0 / voice.get("speed", 1.0)),
                    "--sentence-silence", "0.05"], input=spoken(text).encode(), check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    d = finish(raw, out_path, voice, text)
    os.remove(raw)
    return d


# --------------------------------------------------------------- chatterbox + QC
_WHISPER = None


def whisper():
    global _WHISPER
    if _WHISPER is None:
        from faster_whisper import WhisperModel
        _WHISPER = WhisperModel("small", device="cpu", compute_type="int8")
    return _WHISPER


def norm_words(s):
    s = s.lower().replace("-", " ")
    s = re.sub(r"[^a-z0-9' ]", " ", s)
    return [w for w in s.split() if w]


def wer(ref, hyp):
    r, h = norm_words(ref), norm_words(hyp)
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            cur = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev, d[j] = d[j], cur
    return d[len(h)] / max(1, len(r))


def check_line(path, text):
    a, sr = read_wav(path)
    y = a if sr == 16000 else np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32)
    segs, _ = whisper().transcribe(y, language="en", beam_size=1)
    hyp = " ".join(s.text for s in segs)
    words = len(norm_words(spoken(text)))
    dur = len(a) / sr
    err = min(wer(spoken(text), hyp), wer(text.replace("*", ""), hyp))  # "47" vs "forty-seven"
    return err, dur, words, max_gap(a, sr), hyp


def synth_chatterbox(jobs, work_dir):
    """jobs: list of (text, voice, out_path). Generates, QCs and retries; returns {out_path: duration}."""
    results = {}
    pending = [(t, v, o, 0) for t, v, o in jobs]
    best = {}
    while pending:
        batch = []
        for text, voice, out, tries in pending:
            prompt = voice.get("prompt", "narrator")
            prompt = prompt if os.path.isabs(prompt) else os.path.join(PROMPT_DIR, prompt + ".wav")
            batch.append({"text": spoken(text), "prompt": prompt, "exaggeration": voice.get("exaggeration", 0.7),
                          "cfg": voice.get("cfg", 0.35), "temperature": voice.get("temperature", 0.8),
                          "seed": 1000 * tries + 7, "out": out + f".try{tries}.wav"})
        jf = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, dir=work_dir)
        json.dump(batch, jf)
        jf.close()
        subprocess.run([VENV_PY, os.path.join(HERE, "tts_chatterbox_worker.py"), jf.name], check=True)
        os.remove(jf.name)
        nxt = []
        for (text, voice, out, tries), job in zip(pending, batch):
            tmp_out = out + f".tmp{tries}.wav"
            dur = finish(job["out"], tmp_out, voice, text)
            os.remove(job["out"])
            err, dur, nwords, gap, hyp = check_line(tmp_out, text)
            too_long = dur > 0.8 + nwords / 2.2
            score = err + (0.5 if too_long else 0) + (0.5 if gap > 0.7 else 0)
            prev = best.get(out)
            if prev is None or score < prev[0]:
                if prev:
                    os.remove(prev[1])
                best[out] = (score, tmp_out, dur)
            else:
                os.remove(tmp_out)
            ok = err <= 0.15 and not too_long and gap <= 0.7
            print(f"[tts] {'ok ' if ok else 'RETRY' if tries + 1 < MAX_TRIES else 'best'} wer={err:.2f} "
                  f"{dur:4.1f}s gap={gap:.2f} | {text[:50]} | heard: {hyp.strip()[:50]}", flush=True)
            if not ok and tries + 1 < MAX_TRIES:
                nxt.append((text, voice, out, tries + 1))
        pending = nxt
    for out, (score, tmp, dur) in best.items():
        os.replace(tmp, out)
        results[out] = dur
    return results


def synth_story(story, work_dir):
    """Returns list of (shot_index, line_index, wav_path, duration)."""
    os.makedirs(work_dir, exist_ok=True)
    plan, cb_jobs = [], []
    for si, shot in enumerate(story["shots"]):
        for li, line in enumerate(shot["lines"]):
            voice = dict(story["voices"][line["spk"]])
            voice.update(line.get("voice", {}))  # per-line overrides (e.g. more exaggeration for a shout)
            h = hashlib.md5(json.dumps([line["text"], voice, SR], sort_keys=True).encode()).hexdigest()[:10]
            path = os.path.join(work_dir, f"{si:03d}_{li}_{line['spk']}_{h}.wav")
            plan.append((si, li, path))
            if os.path.exists(path):
                continue
            if voice.get("engine", "chatterbox") == "piper":
                synth_piper(line["text"], voice, path)
            else:
                cb_jobs.append((line["text"], voice, path))
    if cb_jobs:
        print(f"[tts] chatterbox: {len(cb_jobs)} lines to generate", flush=True)
        synth_chatterbox(cb_jobs, work_dir)
    out = []
    for si, li, path in plan:
        a, sr = read_wav(path)
        out.append((si, li, path, len(a) / sr))
    return out
