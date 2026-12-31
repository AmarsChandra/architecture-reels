"""Voiceover: script.txt -> vo.wav + words.json (word-level timings).

Engines:
  kokoro      (default) local, Apache-2.0 model, voice am_puck
  elevenlabs  set ELEVENLABS_API_KEY (+ optional ELEVENLABS_VOICE_ID)
  chatterbox  local, expressive; uses .venv-cb and a Kokoro prompt voice

Each script line is synthesized separately (so lines can get their own pace),
silence-trimmed, then joined with tight, natural gaps. Whisper then gives the
word timings, which are mapped back onto the script's own words so captions
are always spelled exactly as written.
"""
import os, sys, re, json, subprocess, argparse, difflib
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000


PAUSES = {}


def lines_of(script_path):
    out = []
    for ln in open(script_path, encoding="utf-8"):
        ln = ln.strip()
        if not ln or ln.startswith("#"):
            continue
        # optional per-line speed: "[1.2] text"
        pause = None
        pm = re.search(r"\{pause=(\d*\.?\d+)\}\s*$", ln)
        if pm:
            pause = float(pm.group(1)); ln = ln[:pm.start()].strip()
        m = re.match(r"^\[(\d*\.?\d+)\]\s*(.*)$", ln)
        spd, text = (float(m.group(1)), m.group(2)) if m else (None, ln)
        PAUSES[len(out)] = pause
        out.append((spd, text))
    return out


def tts_kokoro(text, voice="am_puck", speed=1.12, lex=None):
    from kokoro_onnx import Kokoro
    from pronounce import phonemize_line
    global _K
    if "_K" not in globals():
        _K = Kokoro(os.path.join(ROOT, "models/kokoro-v1.0.onnx"), os.path.join(ROOT, "models/voices-v1.0.bin"))
    ph = phonemize_line(text, _K.tokenizer, lex or {})
    a, sr = _K.create(ph, voice=voice, speed=speed, lang="en-us", is_phonemes=True)
    return a.astype(np.float32), sr


def tts_elevenlabs(text, voice_id=None):
    import urllib.request
    key = os.environ["ELEVENLABS_API_KEY"]
    voice_id = voice_id or os.environ.get("ELEVENLABS_VOICE_ID", "pNInz6obpgDQGcFmaJgB")  # "Adam" stock voice
    body = json.dumps({"text": text, "model_id": "eleven_multilingual_v2",
                       "voice_settings": {"stability": 0.35, "similarity_boost": 0.8, "style": 0.45, "use_speaker_boost": True}}).encode()
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=pcm_24000",
                                 data=body, headers={"xi-api-key": key, "Content-Type": "application/json"})
    pcm = urllib.request.urlopen(req).read()
    return np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768, 24000


def tts_chatterbox_batch(texts, out_dir):
    py = os.path.join(ROOT, ".venv-cb/bin/python")
    job = os.path.join(out_dir, "cb_job.json")
    json.dump({"texts": texts, "out_dir": out_dir, "prompt": os.path.join(ROOT, "assets/voice/prompt_am_puck.wav")}, open(job, "w"))
    code = r'''
import json,sys,torch,soundfile as sf
torch.set_num_threads(4)
from chatterbox.tts import ChatterboxTTS
j=json.load(open(sys.argv[1])); m=ChatterboxTTS.from_pretrained(device="cpu")
for i,t in enumerate(j["texts"]):
    w=m.generate(t,audio_prompt_path=j["prompt"],exaggeration=0.7,cfg_weight=0.35)
    sf.write(f'{j["out_dir"]}/line_{i:03d}.wav', w.squeeze().numpy(), m.sr)
'''
    subprocess.run([py, "-c", code, job], check=True)


def trim(a, sr, thresh_db=-40, pad=0.06):
    env = np.abs(a)
    k = max(1, int(0.01 * sr))
    env = np.convolve(env, np.ones(k) / k, mode="same")
    idx = np.where(env > 10 ** (thresh_db / 20) * np.max(env))[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(pad * sr)); e = min(len(a), idx[-1] + int(pad * sr))
    return a[s:e]


def resample(a, sr, to=SR):
    if sr == to:
        return a
    import librosa
    return librosa.resample(a, orig_sr=sr, target_sr=to)


def norm_word(w):
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def align(vo_path, lines, out_json):
    """Whisper word timings mapped onto the script's own words."""
    from faster_whisper import WhisperModel
    a, sr = sf.read(vo_path, dtype="float32")
    import librosa
    a16 = librosa.resample(a, orig_sr=sr, target_sr=16000)
    m = WhisperModel("small.en", device="cpu", compute_type="int8")
    script_words = []
    for li, (_, text) in enumerate(lines):
        for w in text.split():
            script_words.append({"w": w, "line": li})
    prompt = " ".join(t for _, t in lines)
    segs, _ = m.transcribe(a16, word_timestamps=True, initial_prompt=prompt[:800])
    hyp = [(w.start, w.end, w.word.strip()) for s in segs for w in s.words]
    A = [norm_word(x["w"]) for x in script_words]
    B = [norm_word(h[2]) for h in hyp]
    sm = difflib.SequenceMatcher(a=A, b=B, autojunk=False)
    times = [None] * len(A)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                times[i1 + k] = (hyp[j1 + k][0], hyp[j1 + k][1])
        elif tag == "replace":  # spread script words across the hyp span
            t0, t1 = hyp[j1][0], hyp[j2 - 1][1]
            n = i2 - i1
            for k in range(n):
                times[i1 + k] = (t0 + (t1 - t0) * k / n, t0 + (t1 - t0) * (k + 1) / n)
    # interpolate any gaps
    for i in range(len(times)):
        if times[i] is None:
            prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev + 0.3)
            times[i] = (prev, max(prev + 0.05, min(nxt, prev + 0.3)))
    words = [{"w": sw["w"], "line": sw["line"], "start": round(t[0], 3), "end": round(t[1], 3)} for sw, t in zip(script_words, times)]
    json.dump({"duration": len(a) / sr, "words": words}, open(out_json, "w"), indent=1)
    return words


def build(ep_dir, engine="kokoro", voice="am_puck", speed=1.0, gap=0.34):
    lines = lines_of(os.path.join(ep_dir, "script.txt"))
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from pronounce import load_lexicon
    lex = load_lexicon(ep_dir)
    wdir = os.path.join(ep_dir, "build", "vo_lines"); os.makedirs(wdir, exist_ok=True)
    if engine == "chatterbox":
        tts_chatterbox_batch([t for _, t in lines], wdir)
    clips = []
    for i, (spd, text) in enumerate(lines):
        if engine == "kokoro":
            a, sr = tts_kokoro(text, voice, spd or speed, lex)
        elif engine == "elevenlabs":
            a, sr = tts_elevenlabs(text)
        else:
            a, sr = sf.read(os.path.join(wdir, f"line_{i:03d}.wav"), dtype="float32")
        a = trim(resample(a, sr), SR)
        clips.append(a)
        print(f"  [{i:02d}] {len(a)/SR:5.2f}s  {text}")
    out = []
    for i, c in enumerate(clips):
        out.append(c)
        g = gap
        if lines[i][1].rstrip().endswith(("...", "!", "?")):
            g = gap + 0.2  # dramatic beat after reveals / exclamations
        if PAUSES.get(i) is not None:
            g = PAUSES[i]
        out.append(np.zeros(int(g * SR), np.float32))
    vo = np.concatenate(out)
    vo = vo / (np.max(np.abs(vo)) + 1e-9) * 0.9
    vo_path = os.path.join(ep_dir, "build", "vo.wav")
    sf.write(vo_path, vo, SR)
    words = align(vo_path, lines, os.path.join(ep_dir, "build", "words.json"))
    print(f"VO {len(vo)/SR:.1f}s, {len(words)} words, {len(words)/(len(vo)/SR)*60:.0f} wpm")
    return vo_path


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--engine", default=os.environ.get("TTS_ENGINE", "elevenlabs" if os.environ.get("ELEVENLABS_API_KEY") else "kokoro"))
    ap.add_argument("--voice", default="am_puck")
    ap.add_argument("--speed", type=float, default=1.0)
    a = ap.parse_args()
    build(a.episode, a.engine, a.voice, a.speed)
