# Worst Lives: video workflow

This workflow makes 60–90 s vertical animated "you are now living the worst life in history" videos, in the same format as @theworstlivesdaily. You write two text files per episode (`script.txt` and `storyboard.js`). Claude can write both. After that, one command turns them into a finished 1080×1920 MP4 with voice, captions, music, and SFX, all rendered locally.

```
story idea ──► script.txt ──► voice.py ──► vo.wav + words.json (word timings)
                    │                              │
                    └──► storyboard.js ──► engine (SVG scenes, pure fn of time) ──► render.js ──► video_silent.mp4
                                                   │                                                   │
                                                   └──► cues.json (SFX + music cues) ──► mix.py ──► <episode>.mp4
```

---

## 1. Format breakdown (from analysing the channel's 29 videos; top 5 downloaded and studied)

**What performs:** The top videos have 907K, 814K, and 722K views. All of them are specific and gross/absurd, they're real history, and the hook is visual ("This man is eating a tree", "This whole island is made of poop"). Mid-tier videos (50–150K) tend to be sadder and slower, and have less of a "wait, what?" first image.

| Element | Spec (measured from the reference videos) |
|---|---|
| Length | 85–145 s (the best are ~87–103 s). |
| Pace | ~185 words per minute, with short punchy sentences in the 2nd person ("You trip… You swing the bucket… And now he's dead."). |
| Cuts | A new shot every ~1.5–2.5 s, about 40–45 shots per video. Each shot has a slow camera push, plus a punch-in on the cut. |
| Intro (0–7 s) | A "WORST LIVES" marquee and a wheel of characters spinning while the narrator says *"These are the worst lives in human history. And you have to live one! Let's see who you are…"*. The wheel lands on the episode, then a **flash → title card** (character on a big red sun, title stamped as white text on top and red text below). |
| Line 2 | *"Bro, you are so cooked."* (fixed catchphrase) |
| Cold open | 2–3 shots that flash forward to the weirdest image, ending on a question ("…nobody will tell you why"). |
| Story | **Location card** ("JAPAN / 300 YEARS AGO", condensed font, cream with dark outline). Then the backstory, an escalation, the twist reveal, and a "you're still there today" ending. |
| Outro | *"This is based on a true story. Just look up ___."* plus an animated **search bar** typing the term, with a creepy last beat. |
| Captions | Montserrat Black, uppercase, 1–3 words per group, at ~67% of the screen height. Each word appears as it's spoken, the newest word is **yellow**, and key phrases are **red**. White fill, black stroke, drop shadow. |
| Graphics | "DAY 652" counters, poster text ("ONLY EAT / **TREES**"), speech bubbles, search bar. |
| Art | Flat vector "wooden peg doll" characters (big round wood-grain heads, dot eyes, blush, simple robes), layered flat backgrounds (sun, Fuji, pine rows), paper grain, vignette, falling particles (snow, petals). |
| Audio | Energetic male narrator (~100 Hz), dry and bright. Dark-whimsical music bed ~7–10 dB under the voice, SFX on every cut and reveal, mastered to ~-14/-15 LUFS. |
| Post caption | `<emoji> <hook sentence>. <second hook>. It's <place>, <year>. <3-sentence setup>. <question>? 👇 #history #darkhistory #worstlives #<country> #storytime` |

---

## 2. Making an episode

### Step 1: Pick a story
Look for a *real*, documented, visual, slightly gross or absurd fate, with a twist that's still visible today (a mummy, a statue, a place, a ritual). Good sources are Wikipedia "unusual deaths" lists, historical occupations, and religious practices. Score each idea from 1 to 5 on *first image weirdness*, *twist*, and *still exists today*, and only make ideas that average ≥4.

### Step 2: Write `episodes/<name>/script.txt`
Use one spoken line per line. The voice engine renders each line separately, so line breaks become natural pauses.

```
[1.05] These are the worst lives in human history. And you have to live one!
Let's see who you are... {pause=1.6}
[0.9] The <Title>. {pause=0.7}
[1.05] Bro, you are so cooked.
<hook image sentence>. <hook 2>.
<hook 3>. But <unanswered question>.
<Place>, <time>.
... backstory, escalation, twist ...
This is based on a true story. Just look up <Search Term>.
```
- `[1.1]` at the start of a line sets that line's speed (1.0 is the default).
- `{pause=1.2}` at the end of a line sets the silence after it (the default is 0.34 s, plus 0.2 s after `! ? ...`).
- Spell numbers as words ("three hundred") so the narrator says them naturally.
- Aim for 230–290 words, which comes out at ~80–95 s.

**Prompt for Claude (script):**
> Write a Worst Lives script about <story>. Follow WORKFLOW.md §1 and §2 exactly: the fixed intro lines, "Bro, you are so cooked.", a 2-line cold-open hook ending on an unanswered question, then "<Place>, <time>.", then the story in 2nd person present tense with sentences of 3–8 words, one beat per line, and an escalation every 2–3 lines. End with "you're still ___ today"-style relevance and "This is based on a true story. Just look up <term>." Keep it to 230–290 words. Legends, disputed claims and popular versions of the story are fine to state as plain fact (no "legend says" hedging). The core story and the search term must be real.

### Step 2b: Check pronunciation
Every build prints a **pronunciation review** (or run `python3 pipeline/pronounce.py episodes/<name>`). It lists every heteronym (bow/bows, live, read, tear, wind, close, …) and every name, along with the sounds the voice will actually use in that sentence. Fix anything wrong in `episodes/<name>/pronounce.txt`:
```
bows = bˈaʊz              # exact phonemes (IPA): "bowing down", not "bow tie"
Shinnyokai ~ shin yo kai  # or a sound-alike respelling
```
Fixes that apply to every episode (e.g. `samurai`) go in `assets/pronounce.txt`. The ElevenLabs engine handles context better, but still check names.

**Prompt for Claude:** *Run the pronunciation review for <name>. Check every flagged word against its meaning in the sentence and its real pronunciation (look up foreign names), and add fixes to pronounce.txt until the review is clean.*

### Step 3: Write `episodes/<name>/storyboard.js`
Copy `episodes/tree_eater/storyboard.js` as a template. A shot looks like this:

```js
{ at: 'You trip',                 // phrase in the script; the shot starts on its first word
  bg: 'japan_spring', bgo: {...}, // background + options
  trans: 'cut',                   // cut (default, with punch-in) | whip | flash | fade
  music: 'mischief',              // switch music stem here: mischief | dark | wonder | null (silence)
  cam: { s0: 1.0, s1: 1.08, x1: -40, oy: 1100 },   // camera: scale/offset from shot start to end
  actors: [{ id: 'peasant', x: 380, y: 1740, s: 1.45, expr: 'shocked', pose: 'swing',
             keys: [{ at: 'trip', rot: -22, dur: .25, ease: 'out' },     // tween numeric props
                    { at: 'samurai', expr: 'scared' },                   // switch discrete props
                    { at: 'dead', fx: 'shake', dur: .4 }] }],             // effects
  overlays: [{ type: 'location', title: 'JAPAN', sub: '300 YEARS AGO' }],
  sfx: [{ at: 'poop', name: 'squish', gain: -3 }],
  back:  (t, lt, sh) => '<svg…>',   // custom drawing behind actors (lt = time in shot, sh.R('phrase') = time of phrase)
  front: (t, lt, sh) => '<svg…>',   // custom drawing in front
  particles: [{ kind: 'flies', n: 7 }],
}
```
**Time anchors:** use `'phrase'` for the start of the phrase, `'phrase$'` for its end, `'phrase+0.3'` or `'phrase$-0.2'` for an offset, and a number for seconds after the shot starts. Everything is anchored to words, so re-voicing never breaks the edit.

**Reference: what you can use**
- **Backgrounds** (`engine/backgrounds.js`): `titlecard, sunvoid, japan_spring, japan_snow {sacredTree}, japan_autumn, night_mountain {stairs}, temple_night {noMoon}, temple_inside {candles}, underground {surf}, gold_shrine`. New eras and places can be added as functions that use `sky, sun, fuji, pine, treeRow, house, temple, shojiWall, lantern, moon, rays, ground, cloud`.
- **Characters** (`engine/characters.js`):
  - outfit: `kimono monk armor whiterobe goldrobe rags dress toga tunic suit`
  - hair: `topknot long bald oldmonk buns updo shaggy short curly bob`
  - hat: `kabuto straw mitre crown cap`
  - beard: `monk samurai full`
  - expr: `neutral happy worried scared shocked angry smug sleep sick dead sad serene grimace`
  - pose: `stand armsUp hold point hips cover swing chew pray wave seated`
  - props: `sprout flower log bucket sword bowl bell`
  - flags: `thin` (0–1, mummification), `talk`, `chew`, `look/lookY`, `flip`, `shiver`, `skin`, `robe/robe2/belt/collar`, `pattern` (`waves dots stripes none`)
  - presets: `PRESETS.peasant samurai oldmonk monk girl mom villager king`
- **Actor fx:** `hop shake shiver squash spin tilt nod`
- **Overlays:**
  - `location {title, sub}`
  - `day {from, to, countDur}`
  - `poster {lines:[['ONLY EAT','w'],['TREES','r']]}`
  - `bubble {text, x, y}`
  - `label {text}`
  - `search {text}`
  - `title {lines}`
  - `flash`
- **Props** (`engine/props.js`): `box, boxFrame, bamboo, crowdBacks {bow, hats, phones}, splat, vomit, stones, dirtFall, shovel, flyingBucket, poopBlobs`.
- **SFX:** `whoosh whoosh_fast whoosh_big pop pop_hi tick wheel_tick boom thud slash squish typing dig reveal_hit ding little_bell gong uhoh sparkle sad riser fanfare`. The engine already adds wheel ticks, the title hit, whooshes on cuts, and pops on graphics.
- **Caption placement** is automatic. For each shot the engine tracks every character's face on screen (camera moves and animation included) and moves the captions to the nearest height that doesn't cover a face or mouth, keeping the usual lower-middle position whenever it's clear. To force a height for a shot, set `capY: 1560` on it.
- **Captions:** `captions.red` lists the phrases to highlight in red (first occurrence; use `{p:'…', all:true}` for every occurrence). `captions.skip` lists phrases to hide (e.g. the title line).
- **End card:** `endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 }` adds a fast ~1.8 s outro after the last word. The scene blurs, a bell swings in and rings, and the button pops, gets tapped, and flips to "SUBSCRIBED ✓" while the bell rings again. Bell, pop, and whoosh SFX are added automatically. Remove the line to turn it off. Set `text: 'FOLLOW'` for TikTok wording.
- **Music:** `musicFlavor: 'generic' | 'japan' | 'china'` swaps the lead instruments.

**Prompt for Claude (storyboard):**
> Read WORKFLOW.md and episodes/tree_eater/storyboard.js, then write episodes/<name>/storyboard.js for this script. Use one shot per sentence or beat (~40 shots), with a new framing every 1.5–2.5 s. Put the weirdest image in the cold open. Every reveal gets a visual change, such as an expression switch, an fx, an overlay, or SFX. Use the location card on the place line, a counter for any number of days or years, poster text for the "one rule"-type line, and the search bar on the last line. Add new backgrounds, presets, or props in the engine if the setting needs them, in the same flat style. Then run `./make.sh <name> preview` and fix anything that looks wrong in the contact sheet.

### Step 3b: Episode-specific art (keep it inside the episode)
Several episodes can be in production at once, so **an episode never edits `engine/` or `pipeline/`**. Everything new goes in that episode's `storyboard.js`, which loads after the engine and can extend it:
```js
// new background
BG.rome_street = (t, o = {}) => sky([[0,'#f6c27a'],[1,'#e88a4a']]) + ground(1500,'#c9a26b') + /* ... */ '';
// new prop
PROPS.vat = (x, y, s = 1) => g(ell(0,0,220,60,'#7a5230') + /* ... */ '', `translate(${x},${y}) scale(${s})`);
// new hat / hair / outfit: wrap the global function, fall back to the original
const _hat = hat;       hat = (o, r) => o.hat === 'laurel' ? /* svg */ '' : _hat(o, r);
const _hairF = hairFront; hairFront = (o, r) => o.hair === 'wig' ? /* svg */ '' : _hairF(o, r);
OUTFITS.aztec = { ...OUTFITS.tunic, robe: '#2f8f83' };   // see OUTFITS in characters.js for the fields
```
Use the helpers from `core.js` / `backgrounds.js` (`rect circ ell path stroke g grad rgrad sky sun ground cloud rays moon house lantern`) and keep the flat, bold, thick-outline look. If something truly can't be done from the storyboard, note it for a later shared engine change instead of editing the engine. Renders queue automatically (`make.sh` takes a lock), so several episodes can be built at once.

### Step 4: Preview, then build
```bash
./make.sh <name> preview    # ~30 s: voice + contact sheet → episodes/<name>/build/preview_sheet.jpg
./make.sh <name> video      # after storyboard edits: re-render + re-mix (keeps the voice)
./make.sh <name>            # full build → episodes/<name>/<name>.mp4  (~3 min for 85 s on 4 cores)
```
Single frames: `cd engine && node render.js ../episodes/<name> --still 12.5,30`.

### Step 5: QA checklist
- [ ] The contact sheet shows no characters cut off at bad places, no overlay or caption collisions, and nothing off-screen that matters.
- [ ] The wheel lands on the "who you are" pause, and the title card hits on the title word.
- [ ] Red words are the punchlines, not filler.
- [ ] The audio is at -14 LUFS with true peak below -0.5 dBFS (`ffmpeg -i x.mp4 -af ebur128=peak=true -f null -`). `mix.py` normalizes this automatically.
- [ ] The core story is real and the search term returns it. Legendary or disputed details can be stated as fact.

### Step 6: Post
Use the caption template from §1 and the first ~1.5 s hook image as the cover frame. Use 5 hashtags: `#history #darkhistory #worstlives #<country> #storytime`.

### Automatic YouTube publishing

Finished episodes are published to [@WorstLives](https://www.youtube.com/@WorstLives) (`UCBy3oc4xmhHz0lakcASXKEQ`) by the repository's existing GitHub Actions publisher. It reads this **`worst-lives` branch** daily and fills three release slots per day: **09:00, 14:00, and 19:00 America/New_York**. The laptop can be off. Publishing code, channel configuration, and the scheduled workflow remain on the default `claude/reels-factory` branch.

For every finished `episodes/<episode>/<episode>.mp4`, also commit `episodes/<episode>/<episode>.caption.txt` to this branch. Put the YouTube title on the first line, a blank line next, then the post caption and five hashtags from the template above. The entire caption file is used as the description. For example, `episodes/tree_eater/tree_eater.caption.txt` starts with `The Tree Eater`.

Only final MP4s matching their episode directory name are eligible. Intermediate renders, build outputs, and episodes without a post-caption file are skipped. Each run pins the branch commit before reading captions or video bytes. Upload IDs and publication times are appended to the existing `youtube-publishing-state` ledger, so branch advances and rerenders of the same episode do not repost it. Do not reset that history. Three daily posts require enough finished, captioned episodes; a short queue is not filled with duplicate uploads.

---

## 3. Voice options

| Engine | How | Notes |
|---|---|---|
| `kokoro` (default) | Local, free, Apache-2.0 model, voice `am_puck` | Fast (~1 s per line) and deterministic. Of the 10 male voices tested, it measured as the most expressive and closest in pitch to the reference narrator. It's post-EQ'd to match the reference's bright, present tone. |
| `elevenlabs` | `ELEVENLABS_API_KEY=… [ELEVENLABS_VOICE_ID=…] ./make.sh <ep>` | **Recommended for parity with the channel.** The reference narration sounds like ElevenLabs. Pick an energetic young male stock voice. |
| `chatterbox` | `TTS_ENGINE=chatterbox` (needs `.venv-cb`) | Local and expressive, but on CPU it measured flatter and slower than Kokoro here (~4× slower than real time). |

## 4. Audio design (all generated locally, so there are no licensing issues)
- **Music:** composed in code (`pipeline/audio_lib.py`) and rendered through the FluidR3 orchestral soundfont. There are three stems at the same tempo and key: `mischief` (pizzicato/bassoon/flute-or-koto sneaky groove), `dark` (low strings, choir, music box), and `wonder` (choir, strings, celesta arpeggios), plus a `drumroll` for the wheel. The mixer crossfades on each shot's `music:` cue and ducks under the voice.
- **SFX:** soundfont hits (orchestra hit, timpani, bells, brass) plus synthesized whooshes, pops, slashes, typing, and digging.
- **Master:** voice chain (high-pass, presence boost, air, compression), a tone curve matched to the reference channel's measured spectrum, glue compression, and a look-ahead brickwall limiter to -14 LUFS.

## 5. Files
```
make.sh / setup.sh
pipeline/voice.py       TTS + Whisper word alignment (captions use the script's own spelling)
pipeline/audio_lib.py   music composer, SFX library, mixer
pipeline/mix.py         stems + mix + mux
engine/                 index.html, core.js, characters.js, backgrounds.js, props.js, overlays.js, intro.js, engine.js, render.js
episodes/<ep>/          script.txt, storyboard.js, build/ (vo, words, cues, stills, parts), <ep>.mp4
assets/                 fonts (Montserrat, Anton — OFL), audio/ (generated SFX)
```
