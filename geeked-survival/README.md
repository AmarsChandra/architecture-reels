# Geeked Survival — "you're so fried…" animated POV reels

A local, fully scripted factory for 9:16 animated comedy shorts in the style of
`@geeked.survival` / `@nicosfried`: clay-toy 3D characters, a deadpan second-person
narrator, bouncy two-or-three-word captions, ~1–2.5 minutes.

```
story JSON  ─►  Chatterbox TTS (expressive; one voice per character, Whisper-checked, auto re-takes)
            ─►  Blender (bpy) animates + renders every shot (rigged clay characters, 720x1280 @ 30 fps,
                matching the reference accounts' delivery spec):
                walk/run cycles, gestures, blinks, head motion, lip-flap from each voice's loudness,
                3D camera dollies / follows / orbits with handheld shake
            ─►  compositor (30 fps): punch-ins / impact shake, phone & poster cards, captions
            ─►  music bed + mix  ─►  1080×1920 H.264 MP4 + .srt + post caption
```

Everything runs offline on CPU. No API keys. Final render of an ~85 s video: ~25 min voiceover
+ ~4.5 h animation on 4 cores (everything is cached and resumable).

## Quick start

```bash
./setup.sh        # pip deps (bpy = Blender 5.x as a module, Python 3.13) + downloads Piper voices
python3 pipeline/make_video.py stories/search_party.json --only-tts  # voiceover first (~25 min) - listen!
python3 pipeline/make_video.py stories/search_party.json --preview   # ~20 min, low-res 10 fps check
python3 pipeline/make_video.py stories/search_party.json             # ~4.5 h, final
# -> output/search_party/search_party.mp4, .srt, post_caption.txt
```

Optional: `--music your_track.mp3 --music-db -20` to use a licensed track instead of the
generated electro bed.

Renders and voice lines are cached by content hash, so you can edit one line or one
shot and re-run: only that piece is redone.

## The batch workflow (how to make a bunch)

1. **Pick premises.** Use `ideas.md` (a starter bank) or brainstorm more with the formula
   in `STYLE_GUIDE.md`. A premise is one sentence: *"You're so f\*\*\*ing fried you
   ___."* The ___ must be an escalating misunderstanding with a twist that loops back
   to the protagonist.
2. **Write the story JSON.** Give Claude `prompts/write_story.md` and the premise. It returns
   a complete `stories/<slug>.json` (beats, shot list, cast, voices, post caption).
   Aim for 25–40 shots and 70–150 seconds.
3. **Preview.** `make_video.py stories/<slug>.json --preview`. Scrub the contact sheet
   (`ffmpeg -i out.mp4 -vf "fps=1/3,scale=180:-1,tile=8x5" -frames:v 1 sheet.jpg`)
   and check the QA list below.
4. **Final render** without `--preview`. Several stories can run back-to-back:
   `for s in stories/*.json; do python3 pipeline/make_video.py "$s"; done`
5. **Post.** Use `output/<slug>/post_caption.txt`. Post 1–3 a day. Keep the same lead
   character so the account builds a recurring guy.

### QA checklist
- The hook line lands in under 5 s and states the whole absurd premise.
- No caption covers a face or card text. Captions show at most 3 words at a time.
- Every dialogue line shows the speaker's face, and their mouth flaps.
- The cut rate is about one shot per line (2–4 s per shot).
- The ending is a callback or a deadpan reveal, with no outro.

## Story JSON cheat-sheet

```jsonc
{
  "voices": {"narrator": {"engine": "chatterbox", "prompt": "narrator", "exaggeration": 0.7,
                           "cfg": 0.35, "tempo": 1.08}, "kai": {...}},
  // per line: {"spk": "kai", "text": "...!", "voice": {"exaggeration": 1.1}} for shouts
  "cast":   {"kai": {"skin": "tan", "top": "#2F8F83", "hair": "dreads", "eyes": "fried", "hood_up": true}},
  "shots": [{
    "set": "street" | "gas_station",              // add more in scene3d.SETS
    "set_extras": {"flash_pools": [[x,y]], "bench": [x, y, with_can]},
    "chars": {"kai": {"pos": [x,y], "rot": deg, "arms": "idle|hold|hold2|phone_ear|shrug|shout|point|run|hug",
                      "props": ["can","cans2","flashlight","phone","bag","poster"],
                      "eyes": "normal|fried|wide|closed", "brows": "angry|worried|flat",
                      "mouth": "flat|smile|o", "look": [dx,dz], "head": [pitch,roll,yaw], "hood_up": bool}},
    "cam":    {"target": "kai" | [x,y,z], "framing": "extreme_close|close|medium|wide|xwide|insert|low", "yaw": deg},
    "anim":   [{"do": "walk|run", "who": "kai", "from": [x,y], "to": [x,y], "t": [0, "end-0.5"],
                "face": "move|keep", "end_rot": deg},
               {"do": "arms", "who": "kai", "pose": "shrug", "t": [0.2, 0.5]},
               {"do": "turn|head|look|lean|hop|nod|shake_head|sweep|drink|hood_off", ...}],
               // times: seconds from shot start, "L1" (= start of the shot's 2nd line), "L1+0.3", "end-0.5"
    "cam":    {..., "move": {"dolly": 0.25, "truck": 1.0, "orbit": 10, "rise": 0.2,
                             "follow": "kai", "to_target": [x,y,z], "handheld": 1.0}},
    "motion": {"type": "punch|hold", "shake": bool},   // 2D impact accents on top of the 3D camera
    "card":   {"type": "missing_poster|phone_missed|phone_map|phone_text", ...},
    "lines":  [{"spk": "narrator", "text": "... *yellow words* ..."}]
  }]
}
```
Automatic on every character: breathing, sway, blinks, eye darts, head drift, talking nods and
hand gestures. Mouths open with that speaker's audio volume. If a shot has no `cam.move`, the
camera does a slow 3D push-in.
Lines from a speaker who is in the shot get mouth flaps. Non-narrator lines are captioned in
yellow with quote marks. `*word*` highlights narration words in yellow.

Character options: `skin` (tan/light/brown/deep or hex), `top`, `pants`, `hair`
(dreads/short/curly/bun), `hair_color`, `hat: "police"`, `outfit: "police"`, `mustache`,
`glasses`, `scale`.

## Files
| path | what |
|---|---|
| `STYLE_GUIDE.md` | breakdown of the reference videos: structure, pacing, writing rules |
| `ideas.md` | premise bank |
| `prompts/write_story.md` | prompt that turns a premise into a story JSON |
| `pipeline/scene3d.py` | Blender clay characters (rigged), sets, cameras |
| `pipeline/anim.py` | per-frame animation: actions, gait, blinks, lip-flap, camera moves |
| `pipeline/tts.py` | voiceover: Chatterbox (default) or Piper; Whisper QC + automatic re-takes |
| `pipeline/tts_chatterbox_worker.py` | Chatterbox generation (runs in `.venv-tts`) |
| `pipeline/make_voice_prompts.py` | builds the synthetic voice-timbre prompts in `assets/voice_prompts/` |
| `pipeline/compose.py` | cards, captions, camera motion |
| `pipeline/music.py` | generated royalty-free electro bed |
| `pipeline/make_video.py` | orchestrator |
| `assets/voices/` | Piper voice models (from huggingface `rhasspy/piper-voices`) |

## Upgrade path (higher fidelity)
The reference accounts use real character animation and better voices. Swap in one stage at a time:
- **Voice:** ElevenLabs is a drop-in alternative engine if you want an even more natural read.
  Avoid one-word dialogue lines (Chatterbox can garble them); "His name's Kai." beats "Kai.".
- **Motion:** for richer acting (cloth, facial expressions, fluid hand motion), run a shot's
  first frame through an image-to-video model (Kling, Runway, Veo) and drop the clip into the
  shot's render folder.
- **Sets:** add new set builders to `scene3d.SETS`, e.g. an airplane cabin, a classroom, a party or a fast-food counter.
