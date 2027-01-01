"""Voiceover for chess episodes: the shared worst-lives/pipeline/voice.py (Kokoro + lexicon), with a
more robust word alignment.

Whisper run over the whole track with the full script as a prompt can hallucinate on the intro
(seen here: the first ~30 s came back as "You're all dead..." and every word there collapsed onto one
timestamp). voice.py joins the lines with *exact digital silence*, so the line boundaries are known.
This aligner cuts the track at those gaps and runs Whisper per line (prompted with just that line),
then maps the words back onto the script's own spelling. If a line still comes back wrong, its words
are spread across the line by syllable weight instead of collapsing.
usage: python3 chess/pipeline/voice.py chess/episodes/<ep>
"""
import os, sys, re, json, difflib
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "worst-lives", "pipeline"))
import voice as V

_M = None


def line_spans(a, sr, n_lines, min_gap=0.2):
    """Start/end sample of each voiced line, split at runs of exact zeros."""
    z = (a == 0).astype(np.int8)
    d = np.diff(np.concatenate([[0], z, [0]]))
    starts, ends = np.where(d == 1)[0], np.where(d == -1)[0]
    gaps = [(s, e) for s, e in zip(starts, ends) if e - s >= min_gap * sr]
    spans, cur = [], 0
    for s, e in gaps:
        if s > cur:
            spans.append((cur, s))
        cur = e
    if cur < len(a):
        spans.append((cur, len(a)))
    spans = [sp for sp in spans if sp[1] - sp[0] > 0.05 * sr]
    if len(spans) != n_lines:
        raise RuntimeError(f"found {len(spans)} voiced spans for {n_lines} lines")
    return spans


def syl(w):
    return max(1, len(re.findall(r"[aeiouy]+", w.lower())))


def align(vo_path, lines, out_json):
    global _M
    from faster_whisper import WhisperModel
    import librosa
    a, sr = sf.read(vo_path, dtype="float32")
    if _M is None:
        _M = WhisperModel("small.en", device="cpu", compute_type="int8")
    spans = line_spans(a, sr, len(lines))
    words = []
    for li, ((_, text), (s0, s1)) in enumerate(zip(lines, spans)):
        seg = librosa.resample(a[s0:s1], orig_sr=sr, target_sr=16000)
        seg = np.concatenate([np.zeros(3200, np.float32), seg, np.zeros(3200, np.float32)])  # 0.2 s pads
        off = s0 / sr - 0.2
        sw = text.split()
        segs, _ = _M.transcribe(seg, word_timestamps=True, initial_prompt=text, language="en", condition_on_previous_text=False)
        hyp = [(w.start + off, w.end + off, w.word.strip()) for s in segs for w in s.words]
        A = [V.norm_word(w) for w in sw]; B = [V.norm_word(h[2]) for h in hyp]
        times = [None] * len(sw)
        sm = difflib.SequenceMatcher(a=A, b=B, autojunk=False)
        for tag, i1, i2, j1, j2 in sm.get_opcodes():
            if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
                for k in range(i2 - i1):
                    times[i1 + k] = (hyp[j1 + k][0], hyp[j1 + k][1])
            elif tag == "replace":
                t0, t1 = hyp[j1][0], hyp[j2 - 1][1]; n = i2 - i1
                for k in range(n):
                    times[i1 + k] = (t0 + (t1 - t0) * k / n, t0 + (t1 - t0) * (k + 1) / n)
        matched = sum(t is not None for t in times)
        L0, L1 = s0 / sr, s1 / sr
        if matched < 0.6 * len(sw):  # Whisper failed on this line: syllable-weighted spread
            wts = np.array([syl(w) for w in sw], float); c = np.concatenate([[0], np.cumsum(wts)]) / wts.sum()
            times = [(L0 + (L1 - L0) * c[k], L0 + (L1 - L0) * c[k + 1]) for k in range(len(sw))]
            print(f"  line {li:02d}: whisper mismatch, spread by syllables")
        for i in range(len(times)):  # fill gaps inside the line
            if times[i] is None:
                prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), L0)
                nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), L1)
                times[i] = (prev, max(prev + 0.05, min(nxt, prev + 0.3)))
        for w, t in zip(sw, times):
            st = min(max(t[0], L0 - .05), L1); en = max(min(t[1], L1 + .05), st + .04)
            words.append({"w": w, "line": li, "start": round(st, 3), "end": round(en, 3)})
    for i in range(1, len(words)):  # keep monotonic
        if words[i]["start"] < words[i - 1]["start"]:
            words[i]["start"] = words[i - 1]["start"]
    json.dump({"duration": len(a) / sr, "words": words}, open(out_json, "w"), indent=1)
    return words


V.align = align

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(); ap.add_argument("episode"); ap.add_argument("--align-only", action="store_true")
    ap.add_argument("--engine", default=os.environ.get("TTS_ENGINE", "elevenlabs" if os.environ.get("ELEVENLABS_API_KEY") else "kokoro"))
    x = ap.parse_args()
    ep = os.path.abspath(x.episode)
    if x.align_only:
        lines = V.lines_of(os.path.join(ep, "script.txt"))
        ws = align(os.path.join(ep, "build", "vo.wav"), lines, os.path.join(ep, "build", "words.json"))
        print(f"aligned {len(ws)} words")
    else:
        V.build(ep, x.engine)
