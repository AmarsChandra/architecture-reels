# rhythm-music

"Follow along" rhythm-game reels: two lanes of notes fall into hit zones, and the viewer moves a body part on every hit, left lane for the left side and right lane for the right. Each video has 5 levels of about 11 seconds each (100 → 190 BPM, with more notes, holds and both-at-once notes each level). The color theme flashes and changes at every level, a combo counter keeps climbing, and the video ends on a "WHAT LEVEL BROKE YOU? / COMMENT IT" prompt to get comments.

All art and music are generated from code (no samples, no copyrighted audio). The format came from a reference TikTok; the art is original.

## Videos

Feet is the main format: new videos are foot videos unless decided otherwise.

```
videos/
  feet-road/  29 videos  <- the same 29 foot videos in the "road" style (newest look)
  feet/     29 videos  <- the main series (classic falling-lanes look)
  cheeks/   12 videos  (paused)
  eyes/      1 video   (paused)
  butt/      2 videos  (dropped)
```

**Foot videos (`videos/feet/`)**

| Kind | Files |
|---|---|
| Original music, tempo rises each level | `feet-01` … `feet-06` (03–06 are foot remakes of cheeks-01, cheeks-02, butt-01, butt-02) |
| Public-domain songs, my own arrangement built in | `pd-jingle-bells-feet`, `pd-deck-the-halls-feet`, `pd-we-wish-you-a-merry-christmas-feet`, `pd-carol-of-the-bells-feet`, `pd-god-rest-ye-merry-gentlemen-feet`, `pd-auld-lang-syne-feet`, `pd-ode-to-joy-feet` |
| Licensed songs with the song in the video (audio from the `audio-files` branch, notes on the song's tracked beats) | `song-fakemink-baklava-feet`, `song-fakemink-blow-the-speaker-feet`, `song-fakemink-pony-ave-feet`, `song-fakemink-loser-monologue-feet`, plus the 9 songs from @blink_sync's videos: `song-jhene-aiko-mirrors-feet`, `song-jodeci-come-talk-to-me-feet`, `song-pinkpantheress-attracted-to-you-feet`, `song-bryson-tiller-sorrows-feet`, `song-bobby-v-slow-down-feet`, `song-mella-tang-feet` (title from hashtags, unconfirmed), `song-santana-maria-maria-feet`, `song-cuffem-wazzam-feet`, `song-jjrisks-pay-attention-feet` |
| Licensed songs, add the official sound when posting (see the `.sound.txt`) | `song-last-christmas-feet`, `song-all-i-want-for-christmas-is-you-feet`, `song-gonna-make-you-sweat-feet` |

For the public-domain videos, every falling note is a melody note (pitch up = right lane, down = left) and the tempo rises each level. Carol of the Bells is Leontovych's "Shchedryk" (1916); Auld Lang Syne is for New Year's Eve.

**Road style (`videos/feet-road/`)**: the same 29 foot videos, with the same notes and audio, re-skinned. The notes ride a 3D road toward the feet, and the scenery changes every level. There are 11 zones: Buttercup Hills, Palm Beach, Maple Road, Frostbite Pines, Dune Drift, Neon District, Crystal Cavern, Gumdrop Lane, Magma Mile, Zero Gravity and Storm Summit. Calm zones come first and an intense zone closes level 5, where the feet catch fire. The header shows the song, a progress bar with a tick at each level, the level name with a difficulty rating, and the zone name followed by a joke line ("MY TOES HURT", "CALL A DOCTOR"). A "CURLS" counter sits between the feet. The intro asks viewers to comment their score, and the end card shows the total ("142 CURLS / HOW MANY DID YOU HIT?"). The perspective-road layout comes from reference reels; the art, zones and names are original. The code is in `generator/road.py`.

Every video is about 60 s, 1080×1920 (9:16), 30 fps, H.264 + AAC. New videos come without caption files; older ones still have a `.caption.txt`.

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
python3 factory.py pd my-song-id     # feet by default; or: python3 factory.py pd all
python3 factory.py render
```

Only use tunes that are clearly out of copyright (traditional, or the composer died more than 70 years ago), and write the melody yourself rather than copying a modern arrangement.

## Songs from the audio branch

Audio files live on the repo's `audio-files` branch (audio only, separate history). To make a foot video with the song in it:

```bash
python3 factory.py song "Pony Ave" "fakemink" 95.7 --audio "fakemink/fakemink - Pony Ave (full).wav" --start 0.07
python3 factory.py render
```

`--audio` is the file's path on that branch (the factory fetches it into `generator/out/audio/`), `--start` is where the clip starts in the song, and the BPM guides the beat tracker (it also handles double-time grids). Get the BPM and a good start point by analyzing the track first. Slow R&B and trap often have a half-time or triplet feel, so test a few tempo candidates against the audio: the true beat lines up with hits while the half-beats don't. Start the clip at the first beat so the countdown isn't left waiting; a 60 s TikTok sound can use `--start 0 --length 54`.

## The factory

Needs Python 3 with `numpy` and `Pillow` (plus `librosa` for `--audio`), and `ffmpeg` with libx264. Run from `generator/`:

```bash
# 1. add a song (look up its BPM; songs with a drum machine or click track stay in sync best)
python3 factory.py song "Song Title" "Artist" 120 --body feet   --theme neon
python3 factory.py song "Song Title" "Artist" 120 --body cheeks --theme candy --skin "#c9b6ff"

# 2. render every config that has no video yet (about 40 s each) into videos/<body>/
python3 factory.py render

python3 factory.py render --style road   # road-style versions of every foot video, into videos/feet-road/
python3 factory.py list                  # which configs have videos
python3 factory.py render NAME           # re-render one, e.g. after nudging its bpm
```

Options: `--body feet|cheeks|eyes` (default feet), `--theme neon|ice|candy|xmas`, `--length` (seconds, default 56), `--hook "TAP YOUR TOES"`, `--variant 2` (a second version of the same song), `--seed`.
Song reels keep one tempo, so each level gets harder by adding notes and scrolling faster. Fast songs (135+ BPM) get capped density so level 5 stays possible to follow.

See `generator/WORKFLOW.md` for how the reference video works, the pipeline, and every config field.

## Posting

1. Song reels: follow the steps in the video's `.sound.txt` (add the official sound, line a strong downbeat up with "GO!", set the original volume to 0).
2. Watch it once while playing along. If a level is unplayable in a fun way, keep it; if it is just noise, raise that level's `lead_time` or lower its `difficulty`.
3. Write a caption (older videos have one in `.caption.txt`).
4. Pin a comment with your own result ("level 4 got me 💀") to start replies.
5. Lean on seasonal or trending songs (check a TikTok chart such as tokchart.com for what's trending).
