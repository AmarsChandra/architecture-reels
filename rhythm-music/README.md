# rhythm-music

"Follow along" rhythm-game reels: two lanes of notes fall into hit zones, and the viewer moves a body part on every hit, left lane for the left side and right lane for the right. Each video has 5 levels of about 11 seconds each (100 → 190 BPM, with more notes, holds and both-at-once notes each level). The color theme flashes and changes at every level, a combo counter keeps climbing, and the video ends on a "WHAT LEVEL BROKE YOU? / COMMENT IT" prompt to get comments.

All art and music are generated from code (no samples, no copyrighted audio). The format came from a reference TikTok; the art is original.

## Videos

| File | Body | Hook |
|---|---|---|
| `videos/feet-01.mp4` | feet | CURL YOUR TOES / IT GETS FASTER |
| `videos/feet-02.mp4` | feet | TAP YOUR TOES / DON'T MISS ONE |
| `videos/cheeks-01.mp4` | face cheeks | PUFF YOUR CHEEKS / IT GETS FASTER |
| `videos/cheeks-02.mp4` | face cheeks | PUFF YOUR CHEEKS / LEFT... RIGHT... BOTH! |
| `videos/butt-01.mp4` | butt cheeks | SQUEEZE YOUR CHEEKS / THE OTHER CHEEKS |
| `videos/butt-02.mp4` | butt cheeks | CLENCH ON THE BEAT / YES, THOSE CHEEKS |

All are 62 s, 1080×1920 (9:16), 30 fps, H.264 + AAC. Each has a ready-to-post `.caption.txt` next to it.

## Making one

Needs Python 3 with `numpy` and `Pillow`, and `ffmpeg` with libx264.

```bash
cd rhythm-music/generator
python3 generate.py configs/butt-01.json -o out/butt-03.mp4      # about 40-60 s
python3 generate.py configs/cheeks-01.json -o out/x.mp4 --preview 2,20,45   # PNG stills only
```

To make a new video, copy a config and change `seed` (a new chart and layout), `body` (`feet` / `cheeks` / `butt`), the hook and outro text, lane colors and level themes. See `generator/WORKFLOW.md` for how the reference video works, how the pipeline works, and every config field.

## Posting

1. Watch it once while playing along. If a level is unplayable in a fun way, keep it; if it is just noise, raise that level's `lead_time` or lower its `difficulty`.
2. Paste the `.caption.txt` text as the caption.
3. Pin a comment with your own result ("level 4 got me 💀") to start replies.
4. Post the body types in rotation (feet → cheeks → butt) so the series has variety.
