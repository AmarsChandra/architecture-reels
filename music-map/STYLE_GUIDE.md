# Style breakdown — "music globe" discovery videos

Reference account: @zig_zag.fm (TikTok). I analysed 4 videos: 7723187165416525095 (Kit Chan, 826k views),
7723406200657759521, 7722886590917365025 (Yoshiko Sai) and 7723353654882782497 (a "guide" video).

## Concept
A fictional pixel-art **world map of music**. Every song is a tile on a continent/archipelago, and each genre is a
region. A video "spins the globe" to a random song, flies down to its tile, and plays it.
The hook: *"what random obscure gem will the globe land on?"*

## Format A — single-song drop (main format, ~20 s, 1080×1920)
| t (s)   | What happens |
|---------|--------------|
| 0 – 2   | Light grey bg (#EEEEEE). Small spinning globe (blue ocean, green blobby islands, motion-blurred) pops in and grows. Above it a 3-line label **shuffles** like a slot machine: `<Genre>` / `from <Country>` / `Year <YYYY>`, all in grey. |
| 2 – 3   | Spin slows, label settles. Genre turns red-orange, country & year turn bold black. Genre names float on the globe at their regions. |
| 3 – 4   | Label gets a white box with thin black border (rounded corners). |
| 4 – 5   | Globe zooms in until it fills and overflows the screen. |
| 5 – 8   | Cut to flat map: smooth islands, then pixel tiles (green grass, sand, grey-brown rock, blue sea) with thin grid lines. Zoom is exponential onto one tile. A tiny album cover sits on the tile and grows until it fills the tile (~610 px wide), with a 3 px gold border. |
| 8 – 15  | Hold: label box in the tile above, cover in the centre, `◇ N gems` in gold under it. The song plays. |
| 15 – 16 | Label box fades/greys out. |
| 16 – 20 | Label is replaced by two white highlighted lines: `Discover music by navigating` and `Follow for more !`. Zoom back out: tiles → islands → globe on grey, which keeps spinning. |

Audio: the track itself (no voiceover), cut to ~20 s.

**Caption template**
`<Title> ~ <Artist> Released on <Label> in <Year> coordinates: <x>, <y>`
or, poetic variant: `<one evocative sentence about the song> Voyage: <Title> ~ <Artist> Released on <Label> in <Year> coordinates: <x>, <y>`

## Format B — "guide to… the X archipelago" (~45 s)
Globe with all genre labels → title card `ZIG~ZAG GUIDE TO...` → `THE <GENRE> ARCHIPELAGO` card over islands →
it hops tile to tile through 5 songs (each one: song title in a typewriter box, artist small caps, cover, `Country, Year`, `◇ N gems`)
→ same outro. The caption is a little story that strings the five titles together, then lists each `Voyage:` entry.

## Visual tokens
- Background #EEEEEE. Ocean #86C3DF. Grass #4E7F45 to #5E8C4C (each tile a slightly different shade). Sand #D9C99A. Rock #7A7465. Grid lines are dark at about 35% opacity.
- Label font: chunky slab serif (≈ Rockwell). Genre in red-orange #E2573B; "from" / "Year" in grey #8A8A8A; values in bold black.
- Guide-format title font: Courier-style typewriter, bold.
- Album cover: square, gold #E6B422 border, one tile wide.

## What makes it work
- Obscure, international, era-specific picks (City Pop, Taiwanese lounge, French indie pop, Mexican trip-hop).
- The roulette label creates suspense in the first 2 seconds.
- The coordinates in the caption make it feel like a real, explorable world.
- The format repeats exactly: only the song, label and cover change, so you can post daily.

## How this workflow differs
- Branding, colours and fonts are configurable. Ours is branded **music map**: a wordmark on the outro globe, plus the domain once you have it. The guide format will read `MUSIC MAP GUIDE TO...`.
- The world map is generated procedurally from a seed, and genres are placed on it automatically.
