# How the factory works

Makes 60–90 s "you are the architect" explainer reels: low-poly 3D, a fast voiceover, 1–3 word captions and a delayed reveal of the building.
The whole thing runs headless: Python, Node, ffmpeg and headless Chromium. No GPU and no paid APIs.

## One command
```bash
python3 factory/make.py habitat-67                 # lint → voice → captions → render → audio → assemble → qa
python3 factory/make.py habitat-67 --from render   # re-run from a stage after editing scene.js
python3 factory/make.py habitat-67 --handle @you   # adds the corner watermark
```
Output: `videos/<slug>.mp4` (1080×1920 vertical 9:16, 30 fps, −15 LUFS) and `videos/<slug>.caption.txt` (caption + hashtags).

## Batch rendering

Append jobs to `queue.txt` (`<slug> <from-stage>`, e.g. `markthal render`) and start workers. One render uses about 1.2 cores, so run about cores−1 workers (3 on a 4-core box):

```bash
for i in 1 2 3; do setsid nohup python3 factory/tools/render_queue.py > /dev/null 2>&1 & done
```

Workers claim jobs with lock files, log per job to `buildings/<slug>/make.log`, and summarise PASS/FAIL lines in `queue.log`. To re-run a finished job, add a tag so the line is new: `markthal render #2`.

## A project = 3 files in `buildings/<slug>/`
| File | What | Who writes it |
|---|---|---|
| `facts.json` | Every claim, each with a source URL. Derived numbers are marked `"derived": true`. | Claude (research step) |
| `script.json` | One entry per sentence: `{text, visual}` | Claude, checked by `factory/tools/lint_script.py` |
| `scene.js` | Builds the 3D world from the kit, plus one camera shot and one set of actions per sentence | Claude, checked by `--stills` previews |

Everything else (`vo.wav`, `timing.json`, `words.json`, `captions.ass`, `video.mp4`, `mix.wav`, `qa_sheet.jpg`) is generated.

## Stages
1. **lint**: word count, at least 3 problem beats, a visual for every sentence, and none of the other creator's signature phrases.
2. **voice** (`factory/tools/voice.py`): Kokoro TTS (local, free), generated sentence by sentence. This gives exact sentence timings, which drive the animation. Then Whisper word timestamps, used for the captions and as a pronunciation check.
3. **captions** (`factory/tools/captions.py`): 1–3 word chunks, Poppins Bold, centred, with a pop-in.
4. **render** (`factory/tools/render.js`): three.js in headless Chromium, deterministic, about 0.3 s per frame, so about 12 min for a 74 s video on 4 cores.
   - Preview single frames fast: `node factory/tools/render.js <slug> --stills 3,10.5,22 --size 540`
5. **audio** (`factory/tools/audio.py`): a procedural music bed and SFX (whoosh on cuts, pop on labels, ding, thud), ducked under the voice. Drop a licensed `music.wav` into the project folder to use real music instead.
6. **assemble** (`factory/tools/assemble.py`): burns in the captions, adds the optional watermark, and muxes AAC audio.
7. **qa** (`factory/factory/tools/qa.py`): checks duration, black frames, loudness and true peak, and that **every spoken number appears in facts.json**. It also writes a contact sheet for a visual pass.

## Retention rules (measured, not guessed)
These come from measuring all 26 reference videos. The top 14 have ≥1.5M views; the bottom 11 have <400K.
- **On-screen motion is the strongest predictor of views** (rank correlation 0.49). Top videos average 5.2 motion units with about 2% "dead" seconds; the bottom ones average 3.0. QA fails a video below 4.0 mean, above 6% dead seconds, or below 4.0 in the first 3 seconds.
- **Motion comes from the camera being close to detailed things**, not from fast moves over flat surfaces. Flat water or ground registers almost no motion even when the camera flies over it fast.
- **Don't cut more to compensate.** Top videos cut about 13 times a minute and keep the camera moving within each shot.
- The `Director` adds this by default:
  - `push` (dolly-in toward the subject) and `drift` (orbit around it) on every shot
  - `cruise` easing, so the camera never stops before a cut
  - `punch()` zooms on punchlines and numbers
- **Voice:** speech starts on frame 1 and the video ends about 0.7 s after the last word, for a quick loop. Faster narration did *not* correlate with more views (−0.23), so don't speed it up.
- Script features (number of beats, hook length, CTA) showed no reliable correlation with views across 22 transcripts. Keep the format, but don't over-tune it.
- **Labels and bubbles must stay fully in frame.** `render.js` logs any overlay sprite that crosses the frame edge to `clipped.json`, and QA fails a video with more than 3 such seconds. As a safety net, `factory/engine/main.js` slides (and if needed shrinks) any label or bubble that would cross the edge back inside the frame each frame, so the check should come up clean. If an overlay still looks oversized or detached from its object, fix it in the scene.
- Preview motion cheaply before a full render:
  ```bash
  node factory/tools/render.js <slug> --size 360 --out /tmp/prev.mp4
  ```
  Then run the motion part of `factory/factory/tools/qa.py` on it.

## Engine (`factory/engine/`)
- `style.js`: palette, sky, fog, soft shadows, and the golden-hour blend. Change the house look here.
- `kit.js`: the parametric parts:
  - basic geometry: boxes, water, city filler
  - props and characters: people, crowds, cars, trees, crane, cables (`rod` / `growRod`), and the mascot **Gus the pigeon**
  - overlays: labels, speech bubbles, pop-in
  - framing: `isClear()`, a raycast check that keeps cameras from being blocked
- `anim.js`: easing, seeded RNG, and the `Director` camera (hard cuts on sentences, eased moves or orbits inside a shot).

## Making the next video
1. Pick a building with one obvious visual trick. Strange modern buildings beat textbook classics.
2. Research 8–12 problem→solution pairs, each with a number and a source, into `facts.json`.
3. Write `script.json` (about 250–300 words). Hook = the constraint; middle = "Small problem / Trouble is / Easy fix / Here's the twist"; end = "Now the fun part", a Gus gag, "To top it all off", then the reveal.
4. Copy `buildings/habitat-67/scene.js` as a template. Replace the massing generator and the per-sentence beats.
5. `python3 factory/make.py <slug>`, then check `qa_sheet.jpg`, fix the shots that don't read, and re-run `--from render`.

## Environment notes
- Network hosts this needed: github.com (fonts and the TTS model), huggingface.co plus its CDN hosts (the Whisper model). After the first run everything works offline.
- Voices: `am_michael` (default), `am_puck`, `am_fenrir`, `bm_george`, … Using your own recorded voice isn't wired up yet. It needs a small change to `voice.py`: skip the TTS step and derive sentence timings from the Whisper word timestamps.

## Setup (fresh machine)

Needs Node 18+, Python 3.10+, ffmpeg (with libass) and a Chromium that Playwright can launch.

```bash
cd factory && npm install         # three.js
npm install playwright           # if not installed globally
pip install kokoro-onnx faster-whisper soundfile numpy opencv-python-headless
mkdir -p assets/tts && cd assets/tts   # i.e. factory/assets/tts
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
```

faster-whisper downloads its `small.en` model from Hugging Face on first run (then `make.py` runs with `HF_HUB_OFFLINE=1`).

Finished videos are committed in `videos/`. Not in git (regenerable): `factory/node_modules/`, the TTS model files, intermediate renders (`buildings/*/video.mp4`), audio (`*.wav`) and framing stills. Rebuild any video with `python3 factory/make.py <slug> --from voice`.
