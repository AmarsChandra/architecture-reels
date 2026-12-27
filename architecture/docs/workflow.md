# Reels Factory: master workflow for "How [building] was designed" reels

Based on a frame-by-frame and transcript teardown of all 26 videos on @architecturetimmy (Oct 27 – Dec 18, 2026).

---

## 1. What the format actually is

### The numbers
| Attribute | Measured value |
|---|---|
| Length | 60–91 s (most are 70–85 s) |
| Aspect ratio | **1080×1920 vertical 9:16** (YouTube Shorts), 30 fps. Reels made before Dec 27 were square and were converted: square centred with a blurred fill |
| Voiceover | 235–325 words at **~205–225 wpm**. That is fast, with almost no pauses. |
| Average shot length | **~4.4 s** median. The camera is always moving, and cuts land on beats. |
| Captions | **1–3 words** per caption, centred, small white bold rounded sans (Poppins Bold style) with a soft shadow |
| Audio | Voice at about −15 LUFS. A quiet music bed sits about 10 dB below it. Light sound effects. |
| Ending | The video ends about 1.7 s after the last word, so it loops cleanly. |
| Post caption | `How [Building] was designed #architecture #design #3danimation #engineering #learnontiktok` |
| Cadence | About 1 post per day |
| Watermark | `@handle` in the bottom-left corner, low opacity |

### The script formula
Every script is the same game: **"You are the architect. Here's a problem. Solve it."** The building's name is held back until the last line.

```
HOOK (0–4s)      "Your boss told you to build [X] [in a hard place]."  /  "Imagine [doing X]..."
                 Start with the dumbest possible version: "So you start simple, with a really tall box."
LOOP ×6–9        PROBLEM  → "Trouble is, ..." / "But ..." / "However, ..." / "There's a catch, though."
                 SOLUTION → "No problem!" / "Being the clever one you are, ..." / "So you ..."
                 (each solution = one real design feature of the building, with one real number)
ESCALATE (~60%)  "Then, you take it up a notch."
GAG (1–2×)       The kid character gets hurt or complains ("falls off", "gets seasick", "wakes up face to face with traffic"),
                 and that motivates the next fix. There's sometimes a meme aside ("I'm just kidding").
CAPPER           "To top it all off, you ..." (the most visual feature)
REVEAL           "Congratulations! You've just designed [Building] in [City]."
(optional CTA)   "Follow so [character] can ..."
```

Why it works: each loop opens a question ("how do you fix that?") and closes it about 7 seconds later. The viewer builds the building in their head. The reveal rewards them for watching to the end, so completion rate and rewatches go up.

### The visual style
- **Simple low-poly 3D** made from untextured primitives with flat pastel colours. There's a soft sky gradient, soft shadows and distance fog. It looks like a clean game engine, not photoreal.
- **People are faceless black mannequins.** The recurring kid character is a small black figure.
- **Every sentence gets its own visual action:** pieces build up, extrude, rotate, split apart or get hoisted by a crane. Cutaways show cross-sections, x-rays and top-down plans.
- **Visual metaphors for numbers**, for example "≈ 5,000 cars" stacked on a dome, or 3 football fields on a screen.
- **Speech bubbles** ("Hello!" / "¡Hola!", a smiley), dimension lines with labels ("43 m", "OCULUS 9 m"), and occasional big hand-drawn numerals ("1100").
- The finished building is only shown at the reveal, usually in a golden-hour or night "hero" shot.

### What performs
| Top (≥ 3.4M views) | Bottom (< 110K views) |
|---|---|
| The Sphere 6.8M, Raffles City Chongqing 6.2M, Atlantis The Royal 6.2M, Guangzhou Circle 6.1M, Vancouver House 4.0M, Mountain Dwellings 3.8M, Gateshead Millennium Bridge 3.4M | Pantheon 14K, Halley VI 21K, Burj Khalifa 62K, USS Gerald R. Ford 68K, Taipei 101 103K |

**Pattern:** buildings that look strange and have one obvious visual gimmick win: a sky bridge on its side, a twist, a hole, a giant screen. Famous "textbook" buildings whose story people already know (Burj, Pantheon, Taipei 101) flop, and so do off-niche subjects (an aircraft carrier). The **topic choice matters more than the execution.** The bottom group is spread across the whole timeline, so this isn't just older videos having fewer views.

---

## 2. The factory: end-to-end pipeline

Everything below runs headless in a cloud container: Linux, ffmpeg, headless Chromium, Python and Node. Each stage writes a file the next stage reads, so any stage can be re-run on its own.

```
topics.csv → [1 Pick] → [2 Research] → [3 Script] → [4 Voice] → [5 Timing] → [6 Storyboard]
          → [7 Scene code] → [8 Render] → [9 Captions+Mix] → [10 QA] → videos/<slug>.mp4 + caption.txt
```

### Stage 1: Topic selection (automatic)
- Keep a backlog in `topics.csv` with columns: building, city, architect, year, "gimmick" (one line), and a score.
- **Score** = visual oddness (0–5) + how many clear problem→solution beats it has (0–5) + low saturation (avoid buildings everyone already knows the story of) + region variety.
- Seed list (fits the winning profile, not yet covered by that account): Habitat 67, The Shard, Bosco Verticale, Turning Torso, Absolute Towers, Beijing CCTV HQ, The Edge Amsterdam, Jewel Changi, Kingdom Centre Riyadh, Burj Al Arab, Dancing House, Lotus Temple, Sydney Opera House, Falkirk Wheel, Eden Project, Cube Houses Rotterdam, Galaxy SOHO, Heydar Aliyev Center, Apple Park, The Vessel, 30 St Mary Axe (done), Bahrain WTC (wind turbines), Kunsthaus Graz, Hanging Gardens of One Central Park.

### Stage 2: Research and fact sheet (automatic, with sources)
- Use web search plus 3–5 sources per building: the architect's project page, a structural engineer's write-up, ArchDaily or Dezeen, and Wikipedia.
- Output `facts.json`: 8–12 design decisions, each as `{problem, solution, number, source_url}`.
- **Rule:** every number in the script must trace back to a source URL. Anything unverifiable gets cut, not guessed.

### Stage 3: Script (automatic)
- Generate from the formula in section 1, using the existing transcripts as style examples, but **with your own character and catchphrases** (see section 4).
- Hard constraints, checked by a linter script:
  - 260–310 words, which comes to 70–85 s at 215 wpm
  - first sentence ≤ 15 words, and it names a constraint ("boss", "imagine", "but")
  - 6–9 problem→solution pairs, each solution is one sentence and contains one concrete visual
  - exactly one "take it up a notch", one "to top it all off", 1–2 character gags, and the reveal is the last sentence
  - every sentence must be something you can show on screen (no abstract sentences)
- Output `script.json`, with one entry per sentence and a `visual` field: what the viewer should see.

### Stage 4: Voiceover (automatic)
- **Default (free, local):** Kokoro-82M TTS, an open-weights model that runs fast on CPU. Use an energetic narrator voice at speed 1.1–1.15 to hit about 215 wpm.
- **Better:** ElevenLabs (or similar) with a cloned voice. That needs an API key (see section 3).
- **Best for growth:** your own voice. You read `script.txt` into your phone (2 minutes), and the rest stays automatic.
- Normalise with ffmpeg `loudnorm` to −14 LUFS and trim the silences.

### Stage 5: Word timing (automatic)
- faster-whisper (`small.en`, already working in this environment) gives word-level timestamps for the voiceover.
- Map each script sentence to its start and end time. That timeline drives both the animation and the captions.

### Stage 6: Storyboard (automatic)
- For each sentence, choose a **shot**: camera move + a build action + optional overlays. The shots come from a fixed library:
  - `build_up(obj)`: pieces rise from the ground
  - `extrude(obj)`, `split(obj, n)`, `rotate_floors(obj, deg)`, `lean(a, b)`
  - `hoist(obj, height)`: crane lift
  - `xray(obj)`: walls go translucent
  - `section(obj)`: cut-away view
  - `topdown()`, `orbit(target)`, `dolly_in(target)`, `flyover(path)`
  - `scale_metaphor(n, unit)`: N cars, buses or football fields
  - `dimension(a, b, label)`, `bubble(actor, text)`, `character_gag(type)`: fall, sway or complain
  - `hero_shot(time="sunset"|"night")`: used for the reveal
- Output `storyboard.json`: an ordered list of `{t0, t1, shot, params}`, about 15–20 shots for 75 s.

### Stage 7: Scene code (automatic)
- **Engine:** three.js, rendered frame by frame in headless Chromium, which is proven in this environment (see section 5).
- The building is built procedurally from a **kit of parametric parts**: box towers, slabs, cylinders, domes, shells, trusses, glass curtain walls, piles, cables, terraces, plus filler like city blocks, roads, trees, water, cars, boats, planes and mannequin people.
- For each video, generate one `building.js` that composes the kit into a simplified massing of the real building. Simplification is the point of the style; it doesn't need to be accurate CAD.
- Optional add-ons: CC0 low-poly model packs (Kenney, Quaternius) in glTF for cars, trees and furniture.
- Style lock lives in one shared `style.js`: palette, lighting, fog, soft shadows (PCFSoft), field of view 50, and eased camera moves (no linear motion).

### Stage 8: Render (automatic)
- 1080×1920, 30 fps, and the renderer is deterministic (time is passed in, not taken from the clock), so renders are repeatable.
- Measured speed: **about 0.2 s per frame**, so an 80 s video takes about 8 minutes on this machine's 4 CPU cores.
- Stitch the frames with ffmpeg: `-c:v libx264 -crf 18 -pix_fmt yuv420p`.

### Stage 9: Captions, sound and final mix (automatic)
- **Captions:** chunk the whisper words into 1–3 word groups (break at commas and every 3 words), then render them as ASS subtitles: Poppins Bold, white, a soft dark shadow, centred at about 40% of the height, and a small pop-in scale animation.
- **Overlays:** dimension labels, numerals and speech bubbles are drawn in the 3D scene, so they move with the camera.
- **Music:** a royalty-free bed (lo-fi or upbeat ambient) at about −26 LUFS, ducked under the voice with ffmpeg `sidechaincompress`.
- **Sound effects:** whoosh on cuts, pop on build actions and a ding on "No problem!". The SFX library is CC0.
- Add the `@yourhandle` watermark bottom-left at 50% opacity, and end 1.5 s after the last word so it loops.

### Stage 10: QA (automatic, then you approve)
Automatic checks:
- duration is 60–90 s
- no black or empty frames (histogram check)
- captions stay in the safe area
- audio peaks are below −1 dBTP
- every number in the script appears in `facts.json` with a source

I also look at a contact sheet of the video, the same way I inspected this account, and re-render any shot where the object is off-screen or the camera clips through it.

Output: `videos/<slug>.mp4`, `videos/<slug>.caption.txt` (caption + hashtags) and `sources.md`.

**Throughput:** about 15–25 minutes of compute per video, most of it rendering. Several videos can run in parallel overnight. Producing a week of daily posts in one batch is realistic.

---

## 3. What I need from you (one time)
1. **Voice choice:** free local TTS, an ElevenLabs-style API key, or you record yourself. Your own voice usually performs best and is the most defensible.
2. **Music:** 3–5 royalty-free tracks you have rights to, or a stock-music subscription. Alternatively, upload silent and add a trending sound in the TikTok app, which also helps reach.
3. **Your identity:** handle, mascot character and sign-off (see section 4).
4. **Posting:** keep it manual at first, about 1 minute per video. Fully automatic posting needs TikTok's Content Posting API, which requires an approved developer app, or a scheduler like Buffer or Later.
5. **Network access**, if the factory runs in this cloud environment: Wikipedia, Google Fonts' GitHub mirror and the TTS provider's host would need to be allowed.

## 4. Make it yours, not a clone
The *format* is fair game: second-person design puzzles, low-poly 3D, a delayed reveal. The creator's **identity is not**: the "Timmy" character, the handle style, and the signature lines ("Being the clever one you are", "Congratulations! You've just designed…"). Copying those would look like impersonation, could get reported, and gives viewers no reason to follow you over the original. So the factory uses:
- **your own mascot:** a different character with a running bit. For example, a pigeon who keeps landing on everything, or a client who keeps changing the brief
- **your own catchphrase set**, rotated so it doesn't sound robotic
- **one visual signature of your own:** a colour accent, a blueprint-grid transition, or a "before/after" split at the reveal
- optional differentiation: native 9:16 to fill the phone (the original is square), and a part-2 hook for long stories

## 5. Feasibility, tested in this session
- ✅ Downloaded and analysed all 26 videos (yt-dlp, ffmpeg, OpenCV shot detection)
- ✅ Transcribed the voiceovers with word timestamps (faster-whisper `small.en` on CPU)
- ✅ three.js scenes render headless with soft shadows and fog at 1080×1080, about 0.2 s per frame
- ⏳ Not built yet: the parametric kit, shot library, caption renderer, TTS stage and QA script. Those are the build plan for a first pilot video.

## 6. Build plan
1. **Day 1:** kit + `style.js` + 6 core shots, then a 20-second test scene so you can sign off on the look.
2. **Day 2:** the full pipeline on one pilot building, ideally a visual-gimmick building like Habitat 67 or Turning Torso.
3. **Day 3:** fix what you didn't like, then batch-produce 7 videos.
4. **Ongoing:** log views, completion and shares per video in `topics.csv` and re-weight the topic score weekly.
