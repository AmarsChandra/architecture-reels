# Random Spawn

"What if you wake up in…" story reels: a spinning globe picks a country, then a second-person story jumps from age 7 to 15 to 25, ends on a twist, and closes with "And the worst part? This is real." plus real facts. Flat 2D cartoon art, deep narrator, ~80s. The format is modeled on TikTok's @randomplaceee. See [WORKFLOW.md](WORKFLOW.md) for the breakdown and the full pipeline.

## Videos
| Video | Story | Length |
|---|---|---|
| [chile-colonia-dignidad.mp4](videos/chile-colonia-dignidad.mp4) | Chile 1966, Colonia Dignidad | 81s |

## Posting one
Upload the `.mp4` from `videos/` and paste the matching `.caption.txt`.

## Making one
1. Add `tool/stories/<nn-country>/script.json` (spoken lines, captions, shots).
2. Add any new scenes to `tool/engine/scenes.js`. The drawing helpers are in `lib.js`.
3. Run `tool/make.sh tool/stories/<nn-country>`. Everything runs offline: Kokoro TTS, a synthesized score and SFX, and frames rendered in headless Chromium (~4 min).
