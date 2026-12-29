# Rhythm "Follow-Along" Reel — Workflow

## 1. What the reference video does (@historyonbeat7, 65 s, 1080×1920 @ 60 fps)

| Time | Beat | What's on screen |
|---|---|---|
| 0–2 s | **Hook** | Countdown "3…2…1" + the instruction **"CURL YOUR TOES / IT GETS FASTER"**. You know the rules in under 2 seconds. |
| 2–15 s | **Level 1 – WARM UP** (~112 BPM) | Purple theme. Two lanes (pink = left foot, green = right foot). Notes fall into hit zones, the cartoon foot curls its toes on every hit. |
| 15–26 s | **Level 2 – FASTER** (~130 BPM) | Teal theme, white flash on the change. Adds off-beats, **HOLD** notes and doubles (both feet, joined by a line). |
| 26–38 s | **Level 3 – TROLL SPEED** | Magenta theme, denser charts. |
| 38–51 s | **Level 4 – PANIC** (~150 BPM) | Orange theme, lots of doubles. |
| 51–57 s | **Level 5 – IMPOSSIBLE** | Red theme, fastest. |
| 57–65 s | **CTA** | "WHAT LEVEL **BROKE YOU?** / COMMENT IT" → drives comments. |

Things that make the format work:
- **Participation**: the viewer moves their own body along with the video, so they keep watching.
- **Escalation**: each level is ~11 s, BPM and density go up, and the color theme changes with a flash so you feel the jump.
- **Progress UI**: level dots (1–5) at the top and a combo counter that keeps climbing.
- **Comment-bait ending**: "what level broke you?" gets easy replies, which helps the algorithm.
- **Audio follows the chart**: every note makes a sound, so you can play along by ear too.
- **Safe zone**: the bottom ~25% is plain floor so TikTok/Reels captions and buttons don't cover anything.

## 2. The pipeline (`generate.py`)

```
config.json ──► timeline ──► chart (notes) ──► soundtrack.wav ──┐
                    │              └──────► frames (Pillow) ─────┴─► ffmpeg ─► reel.mp4
```

1. **Timeline**: 4-beat countdown, then each level runs `bars × 4` beats at its own BPM, then the outro.
2. **Chart**: for each level, a 2-bar pattern is generated (seeded, so the same config always gives the same video) and repeated so viewers can learn it. Difficulty controls on-beat and off-beat density, doubles, holds and 16th-note bursts. Levels 4–5 swap the lanes halfway through.
3. **Audio**: synthesized from code (no copyright issues): kick, clap, hats, bass, an Am–F–C–G progression that goes up in key each level, a riser before each level change, and a pluck **on every note** (left lane plays lower notes, right lane higher).
4. **Frames**: per-level gradient background with spikes, a speaker that pulses on the beat, drifting crystal shards, translucent lanes, falling notes and hold tails, hit particles, feet that curl, a combo pop, level dots, banners with a flash, and the CTA.
5. **Encoding**: H.264 CRF 19 + AAC 192k, 1080×1920, 30 fps, faststart.

### Road style (`"style": "road"`, `road.py`)
A second renderer that uses the same timeline, chart and audio. It draws a perspective road (horizon y=640, hit line y=1290, depth d → scale 1/(1+d)) and moves each note toward the hit line at a speed set by its level's `lead_time` (× 2.1 horizon-to-hit). Each level gets a scenery zone. Pass `"zones": ["frost", "neon", ...]` to choose them yourself; otherwise they are picked by seed, calm zones first and an intense one last, with Christmas songs starting in Frostbite Pines. Optional fields: `header_title`, `header_sub`, `counter_word` (default `CURLS`). `factory.py render --style road NAME` re-skins an existing config into `videos/<body>-road/` without changing the config.

## 3. Making a new reel

```bash
cd rhythm-reel
python3 generate.py configs/feet-01.json -o out/feet-01.mp4   # ~40 s render
python3 generate.py configs/cheeks-01.json -o out/cheeks-01.mp4
python3 generate.py --preview 3,20,45        # PNG stills only, for quick design checks
```

What to change in a config (`configs/*.json`):
- `body`: `"feet"` (toes curl), `"cheeks"` (a face puffs its left/right cheek) or `"eyes"` (one eyeball per lane blinks). (`"butt"` still exists but is on hold.)
- `song` (optional): `{"title", "artist", "bpm", "offset"}` switches to song mode: one constant tempo, a guide-click soundtrack, and each level's `bpm` is ignored. `--audio FILE --start SECONDS` charts from tracked beats of your own copy instead. Normally made with `factory.py song`.
- `caption`: post text that `factory.py render` writes to the `.caption.txt`. Extra colors: `skin` for cheeks, `shorts` for butt.
- `seed`: a new chart and a new background layout. Change it for each upload so every video is unique.
- `hook_title` / `hook_subtitle` / `outro_*`: the text, e.g. "TAP YOUR FEET", "BLINK ON THE BEAT", "WHAT LEVEL GOT YOU?".
- `lanes[].color`: the two foot colors.
- `levels[]`: `name`, `subtitle`, `bpm`, `bars` (length), `difficulty` 0–4, `lead_time` (how many seconds a note is visible before it hits; lower = faster scroll), and the theme colors.

Dependencies: Python 3, `numpy`, `Pillow`, `ffmpeg` with libx264.

## 4. Posting checklist
1. Render, then watch it once while playing along. If a level is unplayable in a *fun* way, keep it; if it is just noise, raise `lead_time` or lower `difficulty`.
2. Caption: `<instruction> 🦶 What level broke you? #rhythmgame #challenge #footrhythm #rhythm`
3. Pin a comment with your own result ("level 4 got me 💀") to start the replies.
4. Series ideas: change the body part (hands/clap, blink, nod), the theme (holiday colors), or add a "level 6 – NOBODY PASSES" bonus level.
