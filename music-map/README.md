# music map

20-second vertical (1080×1920, 9:16) music-discovery reels. Each one spins a pixel-art globe and lands on a single song.

1. A small globe spins while a label shuffles through `Genre / from Country / Year`.
2. The label settles on the song's real genre, country and year.
3. The camera dives through the globe into a pixel tile map. The album cover grows to fill one tile, with a gold border and "◇ N gems".
4. The song plays while the cover holds.
5. The outro reads "Discover music by navigating / Follow for more !", zooms back out to the globe and shows the **music map** wordmark.

The world map is generated from a seed. Each genre is an archipelago, and each song always lands on the same tile,
so the coordinates in the caption also work on the companion website (`tool/site/`).
`STYLE_GUIDE.md` has the shot-by-shot breakdown of the format.

## Layout
| Path | What |
|------|------|
| `videos/` | Finished reels (`.mp4`), each with its `.caption.txt` |
| `tool/render.py` | Renders a reel from a track folder |
| `tool/fetch_track.py` | Fetches a 30-second preview, cover art and metadata for a song |
| `tool/export_site.py` | Builds the website data from all tracks |
| `tool/config.json` | Brand, domain, colours, fps, duration, genre list, world seed |
| `tool/tracks/<slug>/track.json` | Per-song metadata. Audio and covers are re-fetched, not committed |
| `tool/site/index.html` | Companion website: an explorable map with spin-the-globe and coordinate search |

## Make a reel
Needs Python 3 with `numpy` and `pillow`, plus `ffmpeg`. Run from `tool/`:
```bash
python3 fetch_track.py "Taeko Ohnuki 4:00 A.M." --genre "City Pop" --country Japan --year 1978
# edit tracks/<slug>/track.json: original release year (services often show reissue years), label,
# country, audio_start, and an optional "blurb" (a one-line poetic caption)
python3 render.py tracks/<slug> --preview     # quick draft
python3 render.py tracks/<slug>               # final → tracks/<slug>/video.mp4 + caption.txt
```
- Search and preview audio come from `api.deezer.com`. Covers come from Apple (`itunes.apple.com` lookup, served from `mzstatic.com`), with Deezer's `cdn-images.dzcdn.net` as a fallback.
- If no cover is found, save any square image as `tracks/<slug>/cover.jpg`.
- The first render builds the world map once (about 15 s) and caches it in `tool/cache/`.
- The track folders committed here have only `track.json`. Re-run `fetch_track.py` with the same query to restore the audio and cover; existing edits in `track.json` are kept.

## Post a reel
1. Copy `tracks/<slug>/video.mp4` to `videos/<slug>.mp4` and `caption.txt` to `videos/<slug>.caption.txt`.
2. Post it to TikTok or Reels with the caption as written. The format is `Title ~ Artist Released on Label in Year coordinates: x, y`, with the blurb in front if there is one.
3. Put the post's URL in `track.json` as `"video_url"`, then run `python3 export_site.py`. The website then shows a "Watch the video" button for that song.

## Continuous production
`tool/pipeline/worker.sh` runs reel production without stopping. It takes songs from `tool/pipeline/queue.txt`, which is local and not committed. For each song it fetches the track, renders the reel, and pushes `videos/<slug>.mp4` with its caption and `track.json`.
```bash
cd tool && pipeline/supervise.sh 3 105   # run as a tracked background task; restart it when it exits
```
- Queue line format: `Artist|Title|Genre|Country|Year|Label|Album hint|Blurb`. The last two fields are optional.
- The fetcher only accepts a Deezer result by that artist with that title. It skips live, karaoke and cover versions, and songs already on the map.
- The log in `tool/pipeline/worker.log` records each song as PUSHED, SKIP or FAIL.
- An hourly scheduled check in the Claude session refills the queue, restarts workers if needed, and spot-checks a recent reel.

## Website
Run `python3 export_site.py`, then `cd site && python3 -m http.server`. The site is plain static files, ready to host at musicmap.fm.
Set `"domain"` in `config.json` once the domain is live; it then appears on the outro and in the site footer.

## Rights
The reels contain song clips and album art owned by their rights holders. The repo leaves out the downloaded previews and covers.
