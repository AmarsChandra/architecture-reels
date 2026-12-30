# Brief for a building agent (fill in BUILDING and SLUG)

You are building one reel project in an existing video factory at /home/user/reels-factory. Building: **BUILDING**. Slug: `SLUG`.

**First, check for duplicates:** if `buildings/` already has this same building under another name (e.g. `casa-mila` vs `la-pedrera`), stop immediately and report that instead of building it.

## Context
The factory makes 60–80 s vertical 9:16 (1080×1920, YouTube Shorts) "you are the architect" explainer reels in low-poly 3D: fast TTS voiceover, 1–3 word captions, the building revealed only at the end. Read these first, closely:
- `docs/how-it-works.md`: pipeline, retention rules, how to make the next video.
- Example projects (copy their structure: world setup, per-sentence beats via `T0(i)`, Director shot list, punches, sfx): `buildings/habitat-67/` (reference), `buildings/morpheus-hotel/`, `buildings/the-interlace/`, `buildings/copenhill/`, `buildings/louvre-pyramid/`. Their `lib.js` files have helpers you may copy.
- `factory/engine/kit.js`, `factory/engine/anim.js`, `factory/engine/style.js`: parts, camera, house style.

## Your job
Create `buildings/SLUG/` with `facts.json`, `script.json`, `scene.js` (+ optional `lib.js`) and get it to a preview that passes the motion targets. **Do NOT run the final 1080p render or `factory/make.py`.** The coordinator renders.

1. **Research** (WebSearch; WebFetch is mostly blocked): 8–12 real design problem→solution pairs with sources, plus numbers. Write `facts.json` in Habitat's shape. Every number you will speak must appear there; mark derived comparisons `"derived": true`. If you speak a rounded number (e.g. "about 85" for 84.6), add a fact entry containing the rounded number itself (e.g. `"value": 85, "derived": true`), or QA fails. Leave out anything uncertain.
2. **Script** (`script.json`): 230–290 words, 16–22 sentences, each with a `visual`. Aim for 72–80 s of voice.
   - Hook: sentence 1 states the brief or constraint in second person, ≤ 20 words.
   - Naive version first, then 4+ problem beats using our vocabulary: "Small problem.", "Trouble is,", "But", "Here's the twist.", "Easy fix.", "Now the fun part.", "For the grand finale,".
   - If the voice mispronounces a foreign or unusual word, add a "say" field to that sentence in script.json with a phonetic respelling (e.g. "kuh-naht" for qanat). voice.py speaks "say"; captions still show "text".
   - Exactly one gag with our mascot **Gus the pigeon**.
   - Second-to-last sentence: "And that, my friend, is how you design <Name> in <City>."
   - Last sentence: "Follow, and Gus picks the next building."
   - Write it originally, from your own research and angle. Do not copy or paraphrase any other creator's scripts.
   - Never use: "Being the clever one you are", "Congratulations", "you've just designed", "Timmy", "take it up a notch", "to top it all off", "no problem for you".
   - Write numbers as words. Must pass `python3 -I factory/tools/lint_script.py buildings/SLUG`.
   - **Engagement (must do; the user asked for every reel to be captivating):**
     - Frame 1 is already mid-action on the most striking image (a collapse, a giant reveal or something absurd), never a calm establishing shot. Sentence 1 states a concrete, near-impossible challenge, ideally with a number or a vivid constraint.
     - Open a loop early: by sentence 2–4, tease the surprising twist without explaining it (vary the wording; no stock phrase), and pay it off later.
     - The naive version must visibly fail on screen: it topples, floods, cracks or overflows. Every problem beat raises the stakes.
     - Re-hook at least every 2 sentences with a visual surprise: a transformation, cutaway, pop-in, scale jump or reveal. Never two calm shots in a row and no talking over empty landscape.
     - Turn big numbers into visual scale comparisons with familiar things (buses, people, football pitches) so they land.
     - Put the Gus gag at about 50–65% of the runtime, where viewers tend to drop off, and make the payoff a clear visual punchline.
     - The final golden shot should visually echo the opening image so the loop feels seamless.
3. **Voice and captions**: `cd /home/user/reels-factory && HF_HUB_OFFLINE=1 python3 -I factory/tools/voice.py buildings/SLUG am_michael 1.25 && python3 -I factory/tools/captions.py buildings/SLUG`
4. **Scene** (`scene.js`): same signature as the examples, `export default async function build({ THREE, kit, anim, style, stage, timing, words })` returning `{ director, update, sfx }`.
   - Build it procedurally with real context: the city, people, vehicles.
   - One visual action per sentence; the Gus gag uses `kit.pigeon`; golden-hour reveal (`setGolden`) with a title label.
   - Retention rules:
     - the camera always moves, close to detailed things;
     - 13–17 shots, hard cuts on sentence starts;
     - a strong moving hook in the first 3 s;
     - animated props;
     - `dir.punch()` on punchlines and numbers;
     - a moving last shot.
   - Use `kit.isClear()` so close shots aren't blocked.
   - Labels and bubbles must stay inside the frame and readable. The engine slides overlays back in, but oversized or detached labels are your problem; `render.js` warns about clipping.
   - Labels must never be hidden behind geometry or overlap each other. After building the scene, run `scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; })` so labels draw on top, and give any two labels that are visible at the same time at least one label-height of vertical gap. Check every label moment in your stills.
   - **Frame is 9:16 portrait (1080×1920).** The fov you set (Director shots, `cam.fov`) is the HORIZONTAL field of view; the engine widens the vertical view to fill the tall frame. So a framing that worked in a square is fully visible, with extra sky above and ground below. Use that height: tall subjects, towers and vertical camera moves read best. Make sure sets don't show unfinished edges or empty voids above or below (extend ground/dioramas, keep the sky clean), and put labels in the upper part of the frame (about 12–35% height).
   - The final render burns captions into a band across the middle of the frame (about 45–55% of the height). Keep titles, subtitles, labels and speech bubbles out of that band, above or below it. The reveal subtitle especially must not sit on the caption line. The same goes for Gus in the final shot (from "Follow" to the end): keep him large (18–30% of frame width, body centre at about 58–72% of frame height, feet visible) and with his head below the band, with the camera moving toward or alongside him, never pulling away, and the "Next?" bubble beside his head.
   - Don't edit `factory/` or other projects. Don't import across projects. Prefix shared-scratchpad files with `SLUG-`.
5. **Check**
   - Framing stills: `node factory/tools/render.js SLUG --stills <times> --size 540` (gives 540×960 portrait stills). Tile them with ffmpeg and look with Read; fix anything off-screen, blocked, tiny or unreadable.
   - Motion preview: `node factory/tools/render.js SLUG --size 360 --out /tmp/claude-0/s/133926855684/scratchpad/prev-SLUG.mp4`, then `python3 -I factory/tools/preview_qa.py SLUG <that file>`.
   - Targets: mean ≥ 5.0, dead ≤ 6%, first 3 s ≥ 12 (the 1080 render measures lower than 360 previews), no sentence flagged, no clip warnings.
   - At most 3 preview rounds, and only one render at a time.

## Report back (concise)
Report:
- slug and duration;
- final preview stats;
- a one-paragraph story summary;
- known visual issues;
- confirmation that lint passes and that no shared files were touched.
