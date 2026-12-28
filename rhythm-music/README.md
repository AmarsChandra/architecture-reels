# rhythm-music

"Follow along" rhythm-game reels: two lanes of notes fall into hit zones, and the viewer moves a body part on every hit, left lane for the left side and right lane for the right. Each video has 5 levels of about 11 seconds each (100 → 190 BPM, with more notes, holds and both-at-once notes each level). The color theme flashes and changes at every level, a combo counter keeps climbing, and the video ends on a "WHAT LEVEL BROKE YOU? / COMMENT IT" prompt to get comments.

All art and music are generated from code (no samples, no copyrighted audio). The format came from a reference TikTok; the art is original.

## Videos

**Public-domain song reels** (the song is in the video: my own arrangement of an out-of-copyright tune; every falling note is a melody note, and the tempo rises each level):

| Song | Files |
|---|---|
| Jingle Bells | `pd-jingle-bells-feet.mp4`, `pd-jingle-bells-cheeks.mp4` |
| Deck the Halls | `pd-deck-the-halls-feet.mp4`, `pd-deck-the-halls-cheeks.mp4` |
| We Wish You a Merry Christmas | `pd-we-wish-you-a-merry-christmas-feet.mp4`, `-cheeks.mp4` |
| Carol of the Bells (Shchedryk, Leontovych 1916) | `pd-carol-of-the-bells-feet.mp4`, `-cheeks.mp4` |
| God Rest Ye Merry Gentlemen | `pd-god-rest-ye-merry-gentlemen-feet.mp4`, `-cheeks.mp4` |
| Auld Lang Syne (for New Year's Eve) | `pd-auld-lang-syne-feet.mp4`, `-cheeks.mp4` |
| Ode to Joy (Beethoven) | `pd-ode-to-joy-feet.mp4`, `-cheeks.mp4` |

These are ready to post as-is, with no sound to add.

**New format, eyes (test):** `pd-jingle-bells-eyes.mp4`. One cartoon eyeball stands under each lane, like the feet. Its lane-colored lid closes on each note, stays shut through hold notes, and both eyes close on double notes. Make one for any song with `--body eyes`.

**Licensed-song reels** (chart locked to a real song's BPM; add the official sound when posting, see below):

| File | Body | Song | BPM |
|---|---|---|---|
| `videos/song-last-christmas-feet.mp4` | feet | Last Christmas – Wham! | 107 |
| `videos/song-last-christmas-cheeks.mp4` | cheeks | Last Christmas – Wham! | 107 |
| `videos/song-all-i-want-for-christmas-is-you-feet.mp4` | feet | All I Want for Christmas Is You – Mariah Carey | 150 |
| `videos/song-all-i-want-for-christmas-is-you-cheeks.mp4` | cheeks | All I Want for Christmas Is You – Mariah Carey | 150 |
| `videos/song-gonna-make-you-sweat-feet.mp4` | feet | Gonna Make You Sweat – C+C Music Factory | 114.7 |
| `videos/song-gonna-make-you-sweat-cheeks.mp4` | cheeks | Gonna Make You Sweat – C+C Music Factory | 114.7 |

**Original-music reels** (built-in synth soundtrack, tempo rises every level): `feet-01`, `feet-02`, `cheeks-01`, `cheeks-02`.
`butt-01` and `butt-02` are on hold: the format didn't land, so the factory doesn't make new ones.

Every video is about 60 s, 1080×1920 (9:16), 30 fps, H.264 + AAC, with a ready-to-post `.caption.txt`.
Song reels also have a `.sound.txt` that says which sound to add and how to line it up.

## Song reels and copyright

The repo never contains the songs themselves. A song reel's chart is built on the song's tempo (a fact, looked up from tempo databases), and its audio is only a quiet guide track: countdown beeps and a click on every beat. When posting, you add the official sound from the TikTok/Reels library, which those platforms license, and turn the guide track down to 0.

For exact sync you can chart from your own copy of a song. The generator beat-tracks the file (tested to within about 15 ms, and it follows tempo drift), and the output includes that audio, so it is written to `generator/out/`, which git ignores:

```bash
python3 generate.py configs/song-last-christmas-feet.json --audio ~/Music/last-christmas.mp3 --start 45 -o out/last-christmas-synced.mp4
```

`--start` is the second in the song where the clip begins (say, just before the chorus).

## Adding a public-domain song

Write the tune into `generator/pd_songs.py`: one `NOTE:BEATS` token per note, bars split by `|`, one chord per bar, plus meter, base BPM, octave and color theme. `python3 pd_songs.py` checks that every bar adds up. Then:

```bash
python3 factory.py pd my-song-id --body feet     # or: python3 factory.py pd all
python3 factory.py render
```

Only use tunes that are clearly out of copyright (traditional, or the composer died more than 70 years ago), and write the melody yourself rather than copying a modern arrangement.

## The factory

Needs Python 3 with `numpy` and `Pillow` (plus `librosa` for `--audio`), and `ffmpeg` with libx264. Run from `generator/`:

```bash
# 1. add a song (look up its BPM; songs with a drum machine or click track stay in sync best)
python3 factory.py song "Song Title" "Artist" 120 --body feet   --theme neon
python3 factory.py song "Song Title" "Artist" 120 --body cheeks --theme candy --skin "#c9b6ff"

# 2. render every config that has no video yet (about 40 s each); writes the mp4, caption and sound note
python3 factory.py render

python3 factory.py list                  # which configs have videos
python3 factory.py render NAME           # re-render one, e.g. after nudging its bpm
```

Options: `--body feet|cheeks|eyes`, `--theme neon|ice|candy|xmas`, `--length` (seconds, default 56), `--hook "TAP YOUR TOES"`, `--variant 2` (a second version of the same song), `--seed`.
Song reels keep one tempo, so each level gets harder by adding notes and scrolling faster. Fast songs (135+ BPM) get capped density so level 5 stays possible to follow.

See `generator/WORKFLOW.md` for how the reference video works, the pipeline, and every config field.

## Posting

1. Song reels: follow the steps in the video's `.sound.txt` (add the official sound, line a strong downbeat up with "GO!", set the original volume to 0).
2. Watch it once while playing along. If a level is unplayable in a fun way, keep it; if it is just noise, raise that level's `lead_time` or lower its `difficulty`.
3. Paste the `.caption.txt` text as the caption.
4. Pin a comment with your own result ("level 4 got me 💀") to start replies.
5. Alternate feet and cheeks, and lean on seasonal or trending songs (check a TikTok chart such as tokchart.com for what's trending).
