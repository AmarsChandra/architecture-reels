"""Pronunciation control for the voiceover.

Lexicon files (later ones win):
  assets/pronounce.txt              global fixes (e.g. samurai)
  episodes/<ep>/pronounce.txt       per-episode fixes (heteronyms, names)
Line formats:
  word = <IPA phonemes>             exact phonemes (Kokoro/espeak IPA, stress marks allowed)
  word ~ sound alike spelling       respelling, phonemized normally ("Shinnyokai ~ shin yo kai")
Matching is case-insensitive on the bare word; punctuation around it is kept.

`python3 pipeline/pronounce.py episodes/<ep>` prints a review report: every heteronym
(bow, live, read, tear, wind...) and every capitalized name, with the phonemes the voice
will use, so they can be checked before rendering.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Words whose pronunciation depends on meaning. Always reviewed.
HETERONYMS = set("""bow bows bowed bass close closes desert deserts does dove lead leads live lives minute minutes object objects
present presents produce read record records refuse row rows sow sows tear tears wind winds wound use used content contents
polish invalid number entrance console compact conduct conflict contract convict digest perfect permit permits rebel subject
wound moped resume separate graduate estimate excuse house houses mouth sewer bowing""".split())


def load_lexicon(ep_dir=None):
    lex = {}
    for p in [os.path.join(ROOT, "assets", "pronounce.txt")] + ([os.path.join(ep_dir, "pronounce.txt")] if ep_dir else []):
        if not os.path.exists(p):
            continue
        for ln in open(p, encoding="utf-8"):
            ln = ln.split("#", 1)[0].strip()
            m = re.match(r"^(\S+)\s*([=~])\s*(.+)$", ln)
            if m:
                lex[m.group(1).lower()] = (m.group(2), m.group(3).strip())
    return lex


def phonemize_line(text, tokenizer, lex, lang="en-us"):
    """Phonemize a line, splicing in lexicon overrides word by word."""
    parts, buf = [], []
    for tok in re.findall(r"\S+", text):
        core = re.sub(r"^[^\w']+|[^\w']+$", "", tok)
        if core.lower() in lex:
            if buf:
                parts.append(tokenizer.phonemize(" ".join(buf), lang)); buf = []
            kind, val = lex[core.lower()]
            ph = val if kind == "=" else tokenizer.phonemize(val, lang).rstrip(".!?, ")
            pre, post = tok[:tok.find(core)], tok[tok.find(core) + len(core):]
            parts.append(ph + post.replace("'", ""))
        else:
            buf.append(tok)
    if buf:
        parts.append(tokenizer.phonemize(" ".join(buf), lang))
    return " ".join(p.strip() for p in parts if p.strip())


def report(ep_dir):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import voice
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(ROOT, "models/kokoro-v1.0.onnx"), os.path.join(ROOT, "models/voices-v1.0.bin"))
    lex = load_lexicon(ep_dir)
    print("Pronunciation review (✎ = overridden by lexicon)\n")
    for i, (_, text) in enumerate(voice.lines_of(os.path.join(ep_dir, "script.txt"))):
        words = re.findall(r"\S+", text)
        full = phonemize_line(text, k.tokenizer, lex).split()
        aligned = len(full) == len(words)
        for j, tok in enumerate(words):
            core = re.sub(r"^[^\w']+|[^\w']+$", "", tok)
            prev = words[j - 1] if j else ""
            is_name = core[:1].isupper() and j > 0 and not re.search(r"[.!?]$", prev) and core not in ("I",)
            if core.lower() in HETERONYMS or is_name or core.lower() in lex:
                ph = full[j].strip(".,!?") if aligned else phonemize_line(core, k.tokenizer, lex) + " (isolated)"
                tag = "✎" if core.lower() in lex else ("heteronym" if core.lower() in HETERONYMS else "name")
                print(f"  line {i:02d}  {core:14s} /{ph}/  [{tag}]   …{text[max(0, text.find(tok) - 25):text.find(tok) + len(tok) + 15]}…")


if __name__ == "__main__":
    report(os.path.abspath(sys.argv[1]))
