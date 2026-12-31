"""Generate narration: per-line Kokoro TTS -> trimmed, gapped narration.wav + timeline.json with word times."""
import json, sys, numpy as np, soundfile as sf
from scipy import signal
from scipy.linalg import solve_toeplitz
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


BREATH = 0.22      # whisper layer under normal narration
WHISPER_VOICE = 0.28  # voiced level kept in whispered lines
_rng = np.random.default_rng(3)
def whisperize(x, sr=24000, order=30, frame=0.03, hop=0.015):
    """LPC vocoder with noise excitation: same words/formants, breath instead of vocal folds."""
    N, Hh = int(frame * sr), int(hop * sr); win = np.hanning(N)
    xp = signal.lfilter([1, -0.95], 1, x); out = np.zeros(len(x) + N)
    for i in range(0, len(x) - N, Hh):
        seg = xp[i:i + N] * win
        r = np.correlate(seg, seg, 'full')[N - 1:N + order]
        if r[0] < 1e-7: continue
        r[0] *= 1.0001
        a = solve_toeplitz(r[:order], -r[1:order + 1])
        err = max(r[0] + np.dot(a, r[1:order + 1]), 0)
        y = signal.lfilter([np.sqrt(err / N)], np.r_[1, a], _rng.standard_normal(N))
        out[i:i + N] += y * win
    out = signal.lfilter([1], [1, -0.95], out[:len(x)])
    out = signal.lfilter(*signal.butter(2, 300 / (sr / 2), 'high'), out)
    return out * (np.sqrt((x ** 2).mean()) / (np.sqrt((out ** 2).mean()) + 1e-9))
def voice_fx(a, mode):
    w = whisperize(a)
    if mode == "whisper": y = w * 1.0 + a * WHISPER_VOICE
    else: y = a + w * BREATH
    return y / (np.abs(y).max() + 1e-9) * 0.9
def room(x, sr=24000, wet=0.16):
    n = int(1.1 * sr); t = np.arange(n) / sr
    ir = np.random.default_rng(5).standard_normal(n) * np.exp(-t / 0.28)
    ir = signal.lfilter(*signal.butter(2, 3500 / (sr / 2)), ir); ir[:int(.018 * sr)] = 0
    ir /= np.sqrt((ir ** 2).sum())
    w = signal.fftconvolve(x, ir)[:len(x)]
    y = x + w * wet * (np.abs(x).max() / (np.abs(w).max() + 1e-9))
    return y / np.abs(y).max() * 0.95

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
    out.append(voice_fx(a, L.get("fx", "normal")))
    gap = L.get("gap", DEFAULT_GAP)
    out.append(np.zeros(int(gap * SR), np.float32))
    t += dur + gap

audio = room(np.concatenate(out))
sf.write(f"{out_dir}/narration.wav", audio, SR)
json.dump({"duration": round(t, 3), "lines": timeline}, open(f"{out_dir}/timeline.json", "w"), indent=1)
print("TOTAL", round(t, 2))
