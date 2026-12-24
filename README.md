# Architecture Reels

Short "you are the architect" videos about famous and weird buildings. Each one is a 60–90 s square reel: low-poly 3D animation, a fast voiceover, word-by-word captions, and Gus the pigeon. The building's name is only revealed at the end.

Everything here is made automatically by the code in `factory/`.

## Where things are

| Folder | What's inside |
|---|---|
| **[`VIDEOS.md`](VIDEOS.md)** | **Start here.** A list of every finished video, with links. |
| [`videos/`](videos/) | The finished videos (`<building>.mp4`) and a ready-to-post caption for each (`<building>.caption.txt`). |
| [`buildings/`](buildings/) | One folder per building: the research (`facts.json`), the script (`script.json`) and the 3D scene (`scene.js`) that the video was made from. |
| [`factory/`](factory/) | The code that turns a building folder into a video. |
| [`docs/`](docs/) | How the factory works, the format rules, and the brief used to research a new building. |
| [`branding/`](branding/) | Profile picture for the account. |

## Posting a video

1. Open `VIDEOS.md` and pick a building.
2. Upload `videos/<building>.mp4`.
3. Paste the text from `videos/<building>.caption.txt` as the caption.

## Making a new video

```bash
python3 factory/make.py <building>
```

This needs a `buildings/<building>/` folder with `facts.json`, `script.json` and `scene.js`. It writes `videos/<building>.mp4` and checks the result. Setup, every pipeline stage and the quality rules are in [`docs/how-it-works.md`](docs/how-it-works.md).
