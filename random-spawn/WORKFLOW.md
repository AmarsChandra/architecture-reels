# "What if you wake up in…" — video workflow

## What the reference account does (@randomplaceee, 95 videos analyzed)
- **Views:** median ~500K, top ~4.3M (Argentina). The strongest are Argentina, Monaco, Albania, Rwanda, Mexico and Croatia.
- **Length:** 72–87s. 9:16, 30fps.
- **Fixed opening (0–4.5s):** a spinning globe with a pin, and the line "Where do you wake up / **this time?**" (2nd line in orange). Then a hard cut: the globe goes dark, the country lights up red with pulse rings, and the big name appears, sometimes with a year in orange.
- **Script formula (2nd person, present tense, short sentences):**
  1. Place + era in one line.
  2. "You're **7** and…" sets an unsettling rule or situation.
  3. Concrete, visual details, one per sentence.
  4. "You're **15**…" escalates.
  5. "You're **25** now…" leads to a **twist delivered as a whisper or quote** (the last line lands like a punch).
  6. "**And the worst part? This is real.**" Then 2–3 hard facts with numbers.
  7. A grim irony closer when one exists ("Today, tourists come here to swim").
  8. "**Search '…'**" with a phone search bar and a pointing hand.
- **Visuals:** flat 2D cartoon, thick dark outlines, muted palette. Characters have big round eyes with heavy dark circles, long necks and big ears. Snowy triangle mountains. A **new image every 1.5–3s**, a slow push on every shot, and occasional infographics (counters, grids of icons).
- **Captions:** 1–4 words at a time, white bold serif with a dark shadow, centered at ~60% height (over the face).
- **Voice:** calm, deep male narrator (~94 Hz), tight gaps, no filler.

## Pipeline (all offline, in `tool/`)
1. **Pick a story.** Choose a country the account hasn't used, a real event that's searchable, a child's POV that can span ages 7, 15 and 25, and a twist plus an irony closer. Check the facts.
2. **Write `script.json`.** Each line has the spoken text (`say`), the caption text (`cap`, with numerals), the pause after it (`gap`), and the shots it shows. A shot can start mid-line at word index `w`.
3. **Draw scenes** in `engine/scenes.js`. Each shot is a function of time returning SVG, built from `lib.js` (people, houses, mountains, fences, hands, phone, globe…).
4. **Run `tool/make.sh tool/stories/<nn-country>` (output: `video.mp4` in that folder; copy to `videos/`):**
   - `tts.py` uses Kokoro TTS (a 70% onyx / 30% michael voice blend) and Whisper word timings to write `timeline.json`.
   - `audio.py` synthesizes a drone score, a music-box motif and timed SFX (whoosh, booms, heartbeat, clicks), ducks them under the voice and mixes everything.
   - `render.js` renders each frame in headless Chromium, in 3 parallel workers, through ffmpeg. Loudness is normalized to -14 LUFS.
5. **QA** with `preview.js`, which saves a still of each shot for a contact sheet, before the full render (~4 min).

## Retention rules used
- Never hold a static frame for more than ~2.5s. Every shot has camera motion, and most have one animated detail (a blink, a flicker, a sweep, a counter).
- Put a hit or boom under every reveal. Drop all music for ~1s right at "And the worst part?"
- Captions pop in (scale punch) on each chunk. Never leave a lone function word on screen.
- Keep the voice continuous. The only gaps over 0.6s are deliberate, after a twist line.
