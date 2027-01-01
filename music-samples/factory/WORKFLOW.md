# Sample-Breakdown Reel Factory — Master Workflow

Reference account: **@fliptrace** (9 videos, all posted in about 2 days, Dec 2026).
Contact sheets of every video (one frame every 3 s) are in `reference/`.

---

## 1. What the format actually is

**It's a music explainer made entirely of animated graphics. Nobody is on camera and nobody speaks.**
Every frame is a rendered UI (dark "audio app" look). The only audio is the music: the sample, then the sample
sped up or pitched, then the finished song. The on-screen text does all the narrating. That makes it ideal
for an automated pipeline: everything is data → template → render.

### Performance on the account
| Video | Views | Likes | Saves | Template |
|---|---|---|---|---|
| Kanye "White Dress" → fakemink "Celebrity Deathmatch" | **166k** | 28k | 4.6k | Flip + interpolation |
| "Night, Blooming Jasmine": "5 sounds" | **54k** | 8k | 1.1k | Beat rebuild |
| Michael Jackson sample → "Young Millionaire" | 27k | 4.8k | 675 | Flip |
| The Hellp "Caustic" → "Crush" (12 chops) | 18k | 3k | 465 | Chop |
| Moderat + Seba → "Loser Monologue" | 7.8k | 1k | 172 | Multi-sample |
| Others | 1–9k | | | Flip |

Patterns worth copying: about 17% like rate and high saves (people save these to study them). It focuses on one niche artist
(fakemink / UK underground, `#9090gate`). The big hits pair a **famous source** (Kanye, MJ) with the niche artist,
or make a **counter-intuitive claim** ("0% sampled", "just 5 sounds").

### Structure (all videos): 60–72 s, 7–10 scenes of 6–9 s each
1. **Hook card (0–8 s):** a two-line headline at the top. Line 1 is white caps; line 2 is huge pink (#ff68be) or green.
   Examples: "PRODUCER OK CHOPPED / THE HELLP", "THIS FAKEMINK BEAT IS JUST / 5 SOUNDS", "A 2013 TECHNO CRY + A 2003 D&B BREAK".
   Then comes a music-video still or album art in a rounded card, a tilted polaroid of the source cover, and a red circular **sticker**
   ("12 CHOPS", "0% SAMPLED", "71% SLOWED"). After that, "...and turned it into **CRUSH** by fakemink", plus a waveform with a green
   progress bar. The finished song's best 6 s plays underneath.
2. **"The sample" card:** title, artist, mono "Album · Year", BPM in the corner. Album art next to a **spinning vinyl**
   that slides out. Green caption ("It's Tina Dico.") plus a 1–2 line grey explanation. The waveform shows the source timestamp
   ("0:02 – 0:07"), and the **original sample plays**.
3. **Transform steps** ("SPEED + PITCH"): three segmented tabs (`1 Original | 2 Speed 140% | 3 Pitch +5.8 st`), a loop-length
   waveform with a "shorter" arrow, a vertical pitch slider, and two stat tiles (`140%` / `+5.8 st`). Audio: the sample at each stage.
   Variants: **chop it up** (colored slices mapped from source to new order), **hit reverse**, **slowed like a record**.
4. **"Add the drums / Bring in the beat":** three stacked waveforms (SAMPLE · DRUMS · = THE SONG) with a playhead.
   Caption: "= Celebrity Deathmatch."
5. **Optional extras:** "Now the chorus / same trick"; **Sample vs song** A/B toggle that flips every bar; **lyric
   interpolation** with karaoke-style red word highlights, original lyric first, then the new one.
6. **Recap / CTA:** source cover ▶ new cover, "Artist – Sample **into** Artist – Song", then pill chips summarizing every
   step (`4-bar loop from 0:02` `140% speed` `+5.8 st` `71 → 99 BPM`), "PRODUCED BY fakemink", and a CTA:
   "Which sample should I break down next? Follow so you don't miss it."

### Persistent chrome (every frame)
- 1080×1920, 30 fps, background navy `#08111c` with a soft blurred color glow taken from the current album art.
- Top: a segmented progress bar (one segment per scene, green fill), mono micro-labels: left "SAMPLE BREAKDOWN", right the
  chapter ("THE STORY", "THE SAMPLE", "SPEED + PITCH", "THE BEAT", "THE CHORUS", "A / B", "RECAP").
- Bottom: a logo and "SAMPLE BREAKDOWN … VINYL / LP" (or "BEAT BREAKDOWN … 107 BPM").
- Type: a geometric sans (Inter-style) bold for titles, a mono for labels. Green `#5be584` for headline captions, grey for body.
- Animations are subtle: text fades or slides up, the vinyl spins, waveforms fill with the playhead, a sticker pops.

### The four templates seen
| Template | Hook | Middle scenes | Extra |
|---|---|---|---|
| **A. Flip** (most common) | "How X turned Y into Z" | sample → speed → pitch → drums → chorus | A/B toggle |
| **B. Chop** | "Producer CHOPPED ___" + "12 CHOPS" | tempo → key → chop map → reverse → beat | |
| **C. Multi-sample** | "A [year] [genre] + a [year] [genre]" | sample 1 → transform → sample 2 → layer | |
| **D. Beat rebuild** | "THIS BEAT IS JUST N SOUNDS" + "0% SAMPLED" | one piano-roll/step-grid per sound, inventory slots unlock (`? ? ?` → BASS SYNTH KICK…) → stack all | "The real thing" |
| (+) **Interpolation** add-on | — | lyric cards with red word highlights | |

---

## 2. The factory: pipeline

```
 topic ─► research ─► acquire audio ─► analyze ─► script (JSON) ─► render ─► QC ─► caption + post
  (1)        (2)           (3)            (4)          (5)           (6)      (7)       (8)
```
Everything between "acquire audio" and "QC" is code I run without help. The single source of truth for each video is
`episodes/<slug>/episode.json`; the renderer only reads that file.

### Stage 1: Topic queue
- Keep `topics.csv` with columns `artist, song, suspected_sample, template, priority, status`.
- Generate ideas by taking a niche artist (or a few) and listing every song with a documented sample or interpolation.
  Prioritize (a) famous source + niche artist, (b) claims that sound surprising (huge speed change, "0 samples",
  "12 chops", two genres colliding), and (c) songs trending right now.
- Mine the comments: every CTA asks "which should I break down next?", so the comments refill the queue.

### Stage 2: Research (web search)
For each topic, gather and record with source links:
sample title, artist, album, year, label; which part is used; context (who the artist is, one fun fact, which is the "story"
hook). Write the cover art URLs. **Rule: never invent a sample.** If it isn't confirmed by a credible source *and* by the
audio match in Stage 4, the topic is dropped or labeled "rumored".

### Stage 3: Acquire audio and visuals
- `yt-dlp -x --audio-format wav` for the sample and the song (official uploads); cover art from search results;
  an optional music-video still pulled from the video with ffmpeg.
- Store in `episodes/<slug>/raw/`.

### Stage 4: Automated analysis (Python: librosa, demucs, numpy)
All the numbers on screen come from measurement, not guesswork:
1. **BPM and beat grid** for both tracks (`librosa.beat`). These give "71 → 99 BPM".
2. **Find the sample in the song:** compute chroma/CQT features of the song, then cross-correlate them against the sample
   resampled at speed factors from 0.6× to 1.6× (with the pitch moving along, as on a record). The best peak gives:
   - **speed** (e.g. 1.40 → "140%"),
   - **pitch** in semitones. With record-style speed it is `12·log2(speed)`; if that disagrees with a key shift found by key
     detection, show speed and pitch as two separate steps, like the account does,
   - **timestamps** in both tracks ("from 0:02", "chorus flip at 0:36").
3. **Stem separation** with `demucs` (drums / bass / vocals / other). That gives the "Add the drums" scene and the A/B demo.
4. **Chop detection** (template B): find onsets inside the matched region, then map each slice of the song back to the
   source position. That gives the colored slice map and "7 slices, 12 hits".
5. **Beat rebuild** (template D): separate stems, transcribe notes (`basic-pitch` or librosa pYIN for monophonic lines), and
   quantize to the grid. Kick and clap get a step grid from onset detection on the drum stem. Re-synthesize each part
   (simple square/saw/sine synths + drum one-shots) so the "unlocking" audio really plays each sound alone.
6. Render **every audio clip** the script needs: original excerpt, sped-up excerpt, pitched excerpt, chopped/reversed
   versions, drums layered on top, song excerpts, and A/B alternating every bar (aligned to the beat grid). Normalize loudness to
   −14 LUFS and add 30 ms fades.
7. Waveform peaks for each clip go to JSON for the renderer.
8. **Confidence gate:** if the correlation peak is weak, stop and flag the episode for a human check.

### Stage 5: Script (episode.json)
I write the scenes from the analysis plus research, following the template. Copy rules taken from the account:
- Title: 2–4 words ("Faster, same key." "Up it goes." "Hold on… now.").
- Body: ≤ 2 short lines and one concrete fact (a number, a year, or a timestamp).
- Each scene is 6–9 s, 7–10 scenes, total 60–72 s. Scene audio and caption change together.
- The hook claim must be literal and checkable.
- Always end with the recap chips and a CTA question.

```json
{
  "template": "flip",
  "hook": {"line1": "HOW FAKEMINK TURNED", "line2": "A KANYE GEM", "sticker": "140% SPED UP"},
  "tracks": {"sample": {...meta, "cover": "..."}, "song": {...}},
  "scenes": [
    {"type": "sample_intro", "chapter": "THE SAMPLE", "title": "It's Tina Dico.",
     "body": "A Danish singer-songwriter's 2007 song, at its original speed.",
     "audio": "clips/sample_orig.wav", "range": "0:02 – 0:07", "dur": 7},
    {"type": "speed", "chapter": "SPEED + PITCH", "speed": 1.40, "pitch": 0, ...},
    ...
  ],
  "recap": {"chips": ["4-bar loop from 0:02", "140% speed", "+5.8 st", "71 → 99 BPM"], "cta": "Which sample should I break down next?"}
}
```

### Stage 6: Render (Remotion = React → MP4, headless Chromium)
One Remotion project with:
- **Chrome components:** `ProgressBar`, `ChapterLabel`, `Footer`, `GlowBackground(coverArt)`.
- **Scene components:** `HookCard`, `SampleIntro` (cover + spinning vinyl + waveform), `SpeedPitch` (tabs, loop bar,
  pitch slider, stat tiles), `StackedWaves`, `ChopMap`, `Reverse`, `ABToggle`, `LyricHighlight`, `PianoRoll`,
  `StepGrid`, `InventorySlots`, `Recap`.
- Each scene reads its block in `episode.json`, plays its audio clip with `<Audio>`, and drives the playhead and animations from
  `useCurrentFrame()`. Waveforms are drawn from the peak JSON.
- `npx remotion render Episode out.mp4 --props=episode.json` gives a 1080×1920 30 fps H.264 file with AAC audio.

*(I verified Remotion renders headless in this environment.)*

### Stage 7: Automated QC
- ffprobe: resolution, fps, duration of 55–75 s, audio present, loudness about −14 LUFS, no clipping.
- A contact sheet (1 frame every 3 s) that I look at myself: no text overflow, nothing in the TikTok UI safe zones
  (keep the bottom ~350 px and right ~140 px for captions and buttons; the reference account mostly ignores this, so we can do better).
- Every number on screen matches `analysis.json`.

### Stage 8: Caption, hashtags, posting
- Caption template: `How {artist} sampled {sample_artist} to make {song} #{artist} #samplebreakdown #producer #{scene_tag}`.
- I produce `out.mp4`, `caption.txt`, a cover frame (the hook card), and a posting checklist.
- Cadence like the reference: 3–5 per day during launch, then daily. Track views and saves in `topics.csv` and feed the winners back into
  Stage 1 (same artist, same template).

---

## 3. What I can do alone vs. what needs you

| Step | Fully autonomous? | Notes |
|---|---|---|
| Topic ideas, research, script | ✅ | Web search; I flag anything unconfirmed |
| Analysis, stems, clips, rendering, QC | ✅ | Tested: librosa, demucs, ffmpeg, Remotion all run here |
| **Downloading audio** | ⚠️ | **In this cloud sandbox, YouTube/Spotify aren't on the network allowlist.** Options: (a) allow `youtube.com` / `googlevideo.com` in the environment settings, (b) run the factory on your own machine, (c) drop WAV/MP3s into `episodes/<slug>/raw/` |
| **Posting to TikTok/IG** | ❌ | No posting API access from here. I output a ready-to-upload package; you press post (or use a scheduler like Buffer/Later) |
| Final taste check | Recommended | Takes 30 s: watch the MP4 before posting |

### Risks to know about
- **Copyright:** these reels play copyrighted songs. Commentary and education help, but TikTok can mute or flag clips. Keep each
  excerpt short (≤ 8 s), keep it transformative (the graphics do the explaining), and expect occasional mutes. Reels on IG are stricter.
- **Accuracy:** sample-breakdown audiences are nerds who will correct you in the comments. The audio-match confidence gate is
  what protects the account.
- **Don't clone the look 1:1.** Use your own name, logo, palette accent, and footer so it reads as your channel, not a knockoff
  of @fliptrace. The *format* is free to use; the branding isn't.

---

## 4. Build plan (if you want me to build it)
1. **Day 1:** Remotion project with the chrome and the Flip template (HookCard, SampleIntro, SpeedPitch, StackedWaves, Recap).
   Hand-built `episode.json` for one known example, then render.
2. **Day 2:** Analysis pipeline (BPM, sample matching, speed/pitch, stems, clip generation) so episode.json is generated, not handwritten.
3. **Day 3:** Chop, Multi-sample, and A/B / lyric add-ons; QC script; one command:
   `./make_reel.sh "fakemink" "Crush"` → `out/crush.mp4 + caption.txt`.
4. **Later:** Beat-rebuild template (transcription + re-synthesis), the hardest of the four.

---

## 5. Status: first episode built end to end (Through the Wire)

```
reel-factory/
  pipeline/match.py      coarse search: where the sample sits in the song + varispeed ratio
  pipeline/align.py      fine search: exact ratio + song offset (CQT correlation)
  pipeline/locate.py     map every sample window to song positions
  pipeline/make_clips.py all scene audio (orig / time-stretched / varispeed / build / A-B), -14 LUFS, waveform peaks
  pipeline/qc.sh         ffprobe + loudness + contact sheet
  renderer/              Remotion project (scenes: hook, track, speedpitch, stack, ab, lyric, recap)
  make_reel.sh           ./make_reel.sh episodes/<slug> [--stills]  -> out/<slug>.mp4
  episodes/<slug>/       raw/, stems/, analysis.json, clips.json, episode.json, caption.txt, public/
```

**Audio from TikTok:**
- Official sound (best, 60 s at 128 kbps): open any video page that uses the sound, read `itemStruct.music.playUrl`,
  then curl it. This needs `sf16/sf19.tiktokcdn-us.com` allowed (now allowed).
- Fallback: `yt-dlp` the video and take its audio track (64 kbps; sometimes the full song, sometimes a live or cover version).
- Always verify the recording before you trust it: Whisper transcript + the alignment score.

---

## 6. v2: "Card" template (default) and lessons learned

**Format (after @beatopsy):** one fixed layout for the whole video. Header + `03 / 09` counter → track card
(title, artist, one meta line, cover + spinning vinyl) → mono step label → **one headline + one short line** →
one waveform → track switcher (which song you're hearing; BAR 1–3 during the build). The card stays still
and only animates when the track changes. Copy budget per scene: a headline of ≤ 32 characters and a line of ≤ 45 characters.
`TEMPLATE=Card` (default) or `TEMPLATE=Episode` (v1, dense) in `make_reel.sh`.

**Scene pattern:** INTRO "Can you name this sample?" (on the song) → SAMPLE SOURCE → SPEED → PITCH →
ADD THE DRUMS (bars) → A–B → THE LYRIC / THE FLIP (karaoke highlight) → OUTRO (the two numbers + CTA).

**Lessons from episode 1:**
- **Check the speed of every source.** Chaka's own music-video upload runs about 3% fast (68 vs 66.3 BPM, same tuning),
  so v1 said 123% / +3.6 st. Measured against the official record: 1.2575× / +3.9 st, with 12·log2(r) = +3.97 st.
  Rule: measure against the official TikTok sound (the studio master), and when tempo ratio, pitch shift and
  alignment disagree, the source is suspect.
- Official TikTok sounds are 60 s excerpts (128 kbps). They may not contain the part you need (the Kanye sound
  covers 1:05–2:05, not the 3:18 outro). In that case, fall back to the audio of a full-song upload and verify it.
- Cover art: `music.coverLarge` from the video page JSON works when it's served from p16-common (the URL is signed and
  sometimes points at other hosts). Otherwise crop a still from a video.
- Render time: the CSS blur filter cost about 18 minutes per video. The Card template has no blur and renders much faster.

## 7. v3: the "Forensic" template (after @camvicious)

**Format:** an in-depth breakdown. Dark background tinted with the active track's color (sample = cyan, song = pink).
Each scene has a header (`A  STEP 1 · THE GLIDE` + counter + progress rule), a condensed headline and one line, a tilted cover
thumbnail, and **two stacked waveform panels** (`ARTIST / STATE` + range). Below the panels sit either animated speed/pitch
sliders or a three-number stats row, then a note line. The footer has a year+source clock and a **crossfader** (sample ↔ song)
that shows whose audio you're hearing and moves during the rebuild switch. Card scenes (cover + vinyl) open each track.
`TEMPLATE=Forensic`. Panels can show whole-record minimaps with **region boxes**, marking where the chops come from.

**Scene pattern:** THE SONG → THE SAMPLE → A1 GLIDE (1.000×→r, sliders) → A2 NUMBERS (speed / pitch / if-linked)
→ B SOURCE POINTS (minimaps + boxes + match stats) → B REBUILT (reconstruction, then the real record) → THE HOOK → RECAP + CTA.

**Forensic engine** (`pipeline/forensics.py`, `pipeline/rebuild.py`):
1. Tempo from drum-stem beat tracking on both tracks, and key from Krumhansl chroma. If the tempo ratio r gives 12·log2(r) ≈ the key shift,
   the sample was varispeeded. Fix the transform rather than searching freely (the free search drifted to 0.81 / +2 st on Stronger).
2. Compare the song's *non-vocal* stem ("other") to the sample's *vocal* stem. Map each half-beat to the best sample offset
   (CQT with 36 bins per octave), then smooth with Viterbi (a jump costs λ≈1).
3. **Validate before claiming anything:** (a) rebuild similarity of the real map vs shuffled vs random;
   (b) **wrong-transform control**: the true transform must clearly win (Stronger: 0.617 vs ≤0.54);
   (c) **band test**: how often a song region's best match falls inside a sample band, vs chance, and vs the same words sung elsewhere.
4. Only state what passes. Show chop maps as a *reconstruction* (sample pieces + the song's drums, then crossfade to the real record),
   not as word-by-word claims. Vocoder sustains match broadly, so per-word labels are low confidence.

## 8. Music sources (tested Dec 2026)

`python3 -I pipeline/fetch.py "<artist>" "<title>" episodes/<slug>/raw <sample|song>` tries all of these and writes
`<role>_sources.json` recording what each source returned.

| Source | What you get | Works for | Notes |
|---|---|---|---|
| **TikTok official sound** | 60 s, 128 kbps, studio master | most charting songs | Primary source. The excerpt may miss the section you need (WORKFLOW §5). |
| **SoundCloud** (yt-dlp) | **full track**, AAC 160 kbps | indie, producer uploads, remixes, some official accounts | Most major-label tracks are **DRM-protected** (HBFS, Stronger, Through the Fire) or **30 s preview-only** (Through the Wire, Accordion). Never bypass DRM. Preview streams are skipped (`bestaudio[format_id!*=preview]`). |
| **Apple iTunes Search API** | 30 s preview, AAC ~256 kbps, from the master | most catalogue | No key needed. Rate-limited to about 20 requests/min (retries built in). Also gives **3000×3000 cover art**, the best cover source. |
| **Deezer API** | 30 s preview, 128 kbps MP3 + ISRC | catalogue, incl. some tracks missing on Apple | No key needed. A second independent excerpt, useful for cross-checking tempo, key and speed. The `bpm` field is usually 0. |
| YouTube / Bandcamp / archive.org | full tracks | everything / indie / old LPs | **Not enabled.** Their media hosts are wildcards (`*.googlevideo.com`, `<artist>.bandcamp.com`, `ia*.us.archive.org`), which only Settings can allow. YouTube also often bot-blocks cloud IPs. |

Rule: take the master-derived excerpts (TikTok, Apple, Deezer) as the reference for speed and pitch. A full-length upload is only
used once its tempo and key match those excerpts (the lesson of the 3%-fast Chaka music video).

## 9. Episode 4 lessons (fakemink "Crush" ← The Hellp "Caustic")

- **The TikTok sound name is not the sample.** fliptrace's Crush video was tagged "Didn't Cha Know Smooth". The real sample was in the on-screen text.
- **Find the right excerpt with Whisper.** Two 30 s previews from the same official master covered different parts. Deezer's contained the hook lines, Apple's didn't.
- **Use the tempo for speed and a fine pitch scan for pitch.** On a chopped intro with no drums, CQT matching can't pin down speed (held vowels match at any speed), but pitch comes out sharp. Use 1/6-semitone bins (BPO=72) to tell varispeed apart from independent pitch when they differ by less than 0.5 st.
- **Grid chop map for intros with no drums:** eighth notes at the song's tempo + Viterbi (`chops_intro.json`). Control: the same map at the wrong pitch.
- **New clip kinds:** `sample_stretch`, `sample_proc` (rubberband, independent pitch, from `analysis.pitch_st`) and `chop_rebuild` (chops JSON → rebuild, then the real song, levels matched).
- **Not verifiable with this method:** reversal. CQT frame matching is time-symmetric on sustained notes.

---

## 10. The fakemink batch (auto.py) — lessons

`pipeline/auto.py episodes/<slug>` drafts a whole episode from `meta.json`. Results this batch:

| Episode | Result | What it took |
|---|---|---|
| Young Millionaire ← MJ "Give In to Me" | 120%, +3.2 st, varispeed, margin +0.22 | auto.py as is (after switching the search to 4 s sample pieces) |
| Baklava ← Camera Can't Lie "Losing You" | 119%, +3.5 st stretch+pitch; loop drops 4.2 st at 1:14 | Apple preview was the wrong section (WEAK); Deezer preview worked. Drop found by per-second pitch tracking |
| Loser Monologue ← Moderat "Therapy" | 72%, −5.7 st, varispeed | Sustained "ahh" barely constrains speed: the tempo-ratio candidates missed it; `speed_hint` at the linked speed scored higher (0.701 vs 0.670) |
| Blow the Speaker ← you lost "Scheming" | −7 st (pitch class of fliptrace's +5); speed not claimed | 808 masks the sample in every preview; measured only in the bass-free intro of the TikTok sound; `fixed` + `speed_unverified` in meta.json |
| 51 Ttashpel Pony Ave ← Julia Wolf "Now" | **not made** | The line fakemink loops is outside the only available 30 s preview (Deezer); Apple rate-limited |

Lessons:
- **The WEAK guard earns its keep.** It stopped three wrong drafts (wrong preview section, wrong speed candidates, masked sample).
- **Pitch classes a 4th/5th apart tie on harmonic material.** Separate 0 from ±5/±7 with an octave-aware CQT and chroma, on sections without bass.
- **Pads and drones give no speed information.** Show speed only when tempo or a varispeed link supports it. auto.py only shows BPM when the tempo ratio matches the speed (`tempo_ok`).
- **Store titles differ** ("51 Ttashpel Pony Ave .", "Scheming (Instrumental Slowed)"). If fetch.py finds nothing, search Deezer loosely and read the result list.
- **The TikTok official sound** (60 s, from any video using it; `itemStruct.music.playUrl`) is a second source when previews miss.
- **Covers:** prefer the artist's own art (Apple album search, SoundCloud artwork of the artist's upload) over compilations; with none, use a type-only cover, never a fan upload's art.
- meta.json options: `speed_hint`, `pitch_range`, `fixed: {speed, pitch, evidence, map}`, `speed_unverified`.

---

## 11. Map template (current house style) and the Kanye batch

**Map template** (`renderer/src/map.jsx`, now the default in `make_reel.sh`). It's the Forensic layout in the music-map look, so both series sit on one page:
- Light grey `#EEEEEE`, Arvo slab serif. Grey regular for words, bold black for values.
- Song is red-orange `#E2573B`, sample is map-grass green `#56803F`.
- Titles sit in white boxes with a 2 px black border and 10 px radius. Covers get a gold `#E9B93A` border.
- A spinning pixel-map globe (`renderer/assets/globe.png`, copied into each episode's `public/img`) replaces the vinyl.
- A 4 s outro is added automatically: "Discover music by navigating" / "Follow for more !" on white strips, big globe, "music map" wordmark. The original sample fades out under it.
- Same scene JSON as Forensic. The old Card-format episode (Through the Wire) was redrafted with auto.py.

**Source vetting (big lesson).** SoundCloud search returned fan uploads and different songs that shared a title:
- "Otis the Season", an 11-minute P.Y.T. upload, "Lost In The World (Extended)", an "Unreleased Version" of Famous.
- fetch.py now runs Deezer/Apple first and rejects any SoundCloud upload more than 6 s off the store length, or whose title adds words like unreleased/version/extended/remix.
- Good Life had been published at −5 st from the fan upload. Both store previews give −1 st, so it was corrected.

**Publishing bar.** auto.py's WEAK guard is a margin of 0.04. Publish only at a margin of at least 0.06, or when two independent sources agree. Skipped:
- Otis (0.046–0.050)
- Spaceship (half-speed vs 125% unresolved)

**Half-speed ambiguity.** On loops, the CQT search can lock to half speed. auto.py now checks 2× and 0.5× when the pitch equals that speed's varispeed pitch. Trust the drum-stem tempo ratio only when it's backed by the spectral scores too.

## 12. Sample Surgeon branding, record, pacing (Dec 31)
- Name: **Sample Surgeon** (music map is a separate project). The outro wordmark says "Sample Surgeon"; the lines are
  "Find the songs behind your songs" / "Follow for more!". Outro is a centred column with even 72 px gaps, biased upward
  so TikTok's bottom UI doesn't cover the wordmark.
- The globe is replaced by a flat spinning vinyl (`Record` in map.jsx): ink disc, groove rings, cover as the centre label
  with a gold ring, clockwise at 33 1/3 rpm. On cards it slides out from behind the cover like a sleeve.
- Pacing (`pipeline/pace.py`, run automatically at the end of auto.py): intro 4.5 s, sample card 5 s, stretch/proc 5/speed,
  side by side 8 s, in the song 6 s, recap 5.5 s, outro 4 s -> about 38-50 s. Older chop-map episodes (crush, stronger)
  use `pace.py --light` (intro / in the song / recap only). qc.sh's length window is now 38-60 s.
- Pre-pacing timings are kept as episode_slow.json / clips_slow.json.

## 13. Other artists batch (Rihanna, Drake, Beyoncé, JAY-Z ...): source lessons
- fetch.py matcher: accents are folded before comparing (Deezer spells JAŸ-Z; Beyoncé), harmless tags like
  "(Album Version)", "(Remastered)", "(feat. ...)" are stripped before the bad-word check (SOS's album version was being
  rejected for "version" and a 7-min "Glam Club Mix" won), "mix/club/dub/acoustic/medley..." are now blocked, and an exact
  title match is preferred. Deezer album art is the last cover fallback.
- Watch for re-recordings: Deezer gave "Blue Monday '88" for Shut Up and Drive; re-checked on the 1983 original (Apple).
- Use the official title (Rihanna's song is "Don't Stop the Music"); band names that start with "The" and end in s take
  a bare apostrophe in captions (The Moments').
- Held back as unverified even though the margin passed: Super Rich Kids (only Deezer previews, 59% contradicts the
  tempo ratio of 90%), Anaconda (previews agree on ~102% speed but not on pitch: +0.5 vs +2.8 st).
- Cross-check helper: scratchpad kanye/xcheck.sh <slug> <song file> <sample file>.

## 14. Speed audit and the tempo-consistent search (Jan 1)
- **What went wrong.** auto.py searched speeds of base × {0.5, 2/3, 1, 3/2, 2} (base = the drum-stem tempo ratio). The
  CQT piece matcher pins the *pitch* well but barely separates *speeds*. 2/3 and 3/2 factors kept winning by hairline
  leads (often under 0.01) that no second source confirmed. `pipeline/speedcheck.py <ep>` scores the best pitch at
  every candidate speed and prints the gap between the chosen speed and the best other one. An audit of the 42
  published episodes found 12 whose speed was not ×0.5/×1/×2 of the tempo ratio and did not clearly win.
- **Policy now.**
  1. auto.py only tries speeds that agree with the measured tempo ratio (×0.5, ×1, ×2). The 2/3 and 3/2 candidates are gone.
  2. A published speed must be ×0.5/×1/×2 of the tempo ratio (review prints `FACTOR ... OK`). An exception needs
     independent support, e.g. the pitch equalling that speed's varispeed pitch (Loser Monologue: 72% and −5.7 st,
     12·log2 0.72 = −5.69).
  3. Rubato samples (ballads, Strange Fruit, My Funny Valentine) have no reliable tempo. Be sceptical of their speed
     even when the factor looks fine, and of any claim like "slowed to 68% but pitched up" that contradicts the known technique.
- **Outcome of the audit.** 10 were taken off the branch (commit bfc04a63) and re-analysed with the new search (cached
  stems, `kanye/rerun.sh`). Republished: Drive Slow, Blood on the Leaves, Addiction, Hey Mama, New Slaves, POWER. Still unverified:
  Diamonds, Hotline Bling, I Wonder, Teenage Fever. Kept: Blow the Speaker (no speed claimed) and Loser Monologue (varispeed-consistent).
- **Key check (second source for pitch).** `pipeline/keycheck.py <ep>` estimates each track's key from its full mix
  (Krumhansl profiles on harmonic chroma) and compares the difference with the chosen pitch. It accepts a match on
  either the relative-major or the tonic; runner-up keys give "agree-2nd". Song-side estimates are often weak (rap
  vocals and drums: confidence 0.3–0.5), so the check is evidence, not a veto, except:
  - when both estimates are confident (≥ 0.7) and still disagree: reject;
  - **±5 / ±7 st claims** (a fourth or a fifth, the classic chroma confusion) need the *primary* keys to agree.
    Rejected this way: Hung Up (Dm/Dm vs −5), Whatcha Say, Teenage Fever, Blue World.
- **Sources.** Watch album names for re-recordings and soundtrack licences: "Vanilla Ice Is Back! – Hip Hop Classics"
  is a 2008 re-recording (Ice Ice Baby was re-run on the original via the Apple preview); "StreetDance 2" (Apache).
  fetch.py now treats a cover under 1 KB as missing (an interrupted Apple download left an empty cover that broke the render).
- **Captions.** poss() also leaves plural band names with a bare apostrophe (Fugees', Boom Clap Bachelors', Beastie Boys' ...).
- **Paused at 84 published (Jan 1).** To resume: delete `kanye/STOP` and restart the runners (runner.sh: list5 forwards,
  runner2.sh: list5 backwards, runner3.sh: list6, chain7.sh: fetch + run list7; all skip slugs already RENDERED/FAILED).
  Left undone: about 15 from list5, about 17 from list6, all 33 of list7 (already downloaded). The Next Episode is rendered but held: margin
  0.381, but the as-is speed is 4.4% off the tempo ratio (91.2 to 95.35 BPM); check the tempo before publishing.
