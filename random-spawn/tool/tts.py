"""Generate narration: per-line Kokoro TTS -> trimmed, gapped narration.wav + timeline.json with word times."""
import json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel

script_path, model_dir, out_dir = sys.argv[1:4]
VOICE_MIX = {"am_onyx": 0.7, "am_michael": 0.3}
SPEED = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
DEFAULT_GAP = 0.22

S = json.load(open(script_path))
k = Kokoro(f"{model_dir}/kokoro-v1.0.onnx", f"{model_dir}/voices-v1.0.bin")
style = sum(k.get_voice_style(v) * w for v, w in VOICE_MIX.items())
wm = WhisperModel("small", device="cpu", compute_type="int8")
SR = 24000

def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    return a[max(0, idx[0] - 240): idx[-1] + 1200]

out, t, timeline = [], 0.0, []
for i, L in enumerate(S["lines"]):
    a, sr = k.create(L["say"], voice=style, speed=L.get("speed", SPEED), lang="en-us")
    assert sr == SR
    a = trim(a)
    # word timestamps via whisper on 16k resample
    a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
    segs, _ = wm.transcribe(a16, word_timestamps=True, language="en")
    ww = [w for s in segs for w in s.words]
    say_words = L["say"].split()
    cap = L.get("cap", L["say"])
    cap_words = cap.split() if cap else []
    n = len(say_words); m = max(1, len(ww)); dur = len(a) / SR
    words = []
    for j, sw in enumerate(say_words):
        if ww:
            wj = ww[min(m - 1, int(j * m / n))]
            ws, we = wj.start, wj.end
        else:
            ws, we = dur * j / n, dur * (j + 1) / n
        words.append({"say": sw, "start": round(t + ws, 3), "end": round(t + we, 3)})
    if cap_words and len(cap_words) != n:
        print("WARN caption/say word count mismatch line", i, file=sys.stderr)
    for j, w in enumerate(words):
        w["cap"] = cap_words[j] if j < len(cap_words) else ""
    heard = " ".join(w.word.strip() for w in ww)
    print(f"{i:2d} {t:6.2f} {dur:5.2f}s | {L['say']}\n          heard: {heard}")
    timeline.append({"i": i, "start": round(t, 3), "end": round(t + dur, 3), "words": words,
                     "shots": L["shots"], "say": L["say"]})
    out.append(a)
    gap = L.get("gap", DEFAULT_GAP)
    out.append(np.zeros(int(gap * SR), np.float32))
    t += dur + gap

audio = np.concatenate(out)
sf.write(f"{out_dir}/narration.wav", audio, SR)
json.dump({"duration": round(t, 3), "lines": timeline}, open(f"{out_dir}/timeline.json", "w"), indent=1)
print("TOTAL", round(t, 2))
