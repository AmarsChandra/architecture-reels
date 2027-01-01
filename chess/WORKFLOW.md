# Chess videos: workflow (Chess Shorts + Chess Lives)

**Chess Lives** is a 60–100 s vertical (1080×1920) chess format built on the Worst Lives pipeline. Each episode makes **you a chess piece** in a real, famous game, and the story follows what happens to that piece: *"These are the worst lives on a chessboard. And you have to live one!"* It uses the same art, voice, captions, wheel intro, title card, music, SFX, -14 LUFS master and subscribe end card as Worst Lives. On top of that it adds an animated chessboard whose moves come from real PGN, piece characters with faces, move arrows, square highlights, CHECK! / CHECKMATE stamps and a notation chip.

Example: `episodes/greedy_queen/greedy_queen.mp4`. You are Black's queen in the Immortal Game (Anderssen vs Kieseritzky, London 1851).

```
story idea ──► script.txt ──► pipeline/voice.py (Kokoro + per-line Whisper alignment) ──► vo.wav + words.json
                   │
                   └──► storyboard.js (shots + STORY.chess.games/track) ──► check_games.js (move validation)
                                  │
    worst-lives/engine/*.js + chess/engine/{chessrules,pieces,board}.js ──► render.js --html chess/engine/index.html ──► video_silent.mp4
                                  │                                                                                          │
                                  └──► cues.json (+ a clack/capture cue for every animated move) ──► pipeline/mix.py ──► <ep>.mp4
```

---

## 0. Chess Shorts (the current format)

**Chess Shorts** are straight chess videos, 30–50 s long, with no Worst Lives story. They keep the same art style, voice, captions, music, SFX and end card, but have **no wheel intro**. The series badge sits at the top for the whole video, and the first line is the hook. There are four series, with one example each:

| Series | Badge | Example | Shape |
|---|---|---|---|
| Opening Traps | `OPENING TRAPS #n` ♞ | `episodes/trap_legal` (Légal's Mate) | Hook flash-forward to the mate → name the trap → play the moves from move 1 with arrows → the mistake → the mate → "how to avoid it" (an alternative line from the same game) → follow. |
| Find the Move | `FIND THE MOVE #n` ♛ | `episodes/puzzle_opera` (Morphy, Opera 1858) | Position from a FEN → "White to play, mate in 2" → 5 s `countdown` overlay (ticks + buzzer are added automatically) → solution → the story behind it → "Did you get it?" |
| Moves That Shocked | `MOVES THAT SHOCKED #n` ♚ | `episodes/shock_marshall` (Levitsky vs Marshall, 23...Qg3!!) | Hook on the move → place/time → why the move is crazy → each capture refuted in turn (one alternative game per refutation) → the legend → "look it up". |
| Rules Nobody Knows | `RULES NOBODY KNOWS #n` ♜ | `episodes/rules_three` (en passant, castling past an attacked rook, flag-fall against a lone king) | Three numbered rules (`RULE #1` label), each with a small FEN position and a stamp → "which one did you not know?" |

**Tools that Chess Shorts use:**
- `games: { name: {fen:'…', pgn:'16.Qb8+ Nxb8 17.Rd8#'} }`: start from any position. Side to move and move numbers come from the FEN, and piece ids are the FEN squares. `pgn:''` gives a static position.
- Alternative games: write each variation as its own game, either the full PGN on one line or a FEN plus moves. Drive it with `STORY.chess.tracks.<name>` and draw it with `B({game:'<name>'})`.
- Track entries can be anchored after a phrase: `{at:{p:'Knight e2', after:'this pawn'}, ply:47}`.
- `STORY.globalOverlays: [{type:'badge', text, num, icon, at, until}]` for the series pill (top 40 px). Keep posters and labels at y ≥ 185 so they clear it.
- `{type:'countdown', from:5, at:'seconds$+0.15', y:285}` for the puzzle timer.
- `endCard: {text:'FOLLOW', sub:'FOR A NEW TRAP EVERY DAY'}`.

**Accuracy:** `./make.sh <ep> check` validates every game (including FEN games) with our rules *and* python-chess, and a final `#` must be real mate. For puzzles and "shocking move" refutations, also check with Stockfish (`apt-get install stockfish`, optional) that the claimed move is the only solution and that every refutation really wins. Rules claims must match the FIDE Laws of Chess, and history facts must match a reliable source. When a story is a legend (Marshall's gold coins), say so ("they say…").

**Prompt for Claude (new short):**
> Read chess/WORKFLOW.md §0 and the example episode for <series>. Make <series> #<n> about <topic>. Put the moves or position in `STORY.chess.games`, then run `./make.sh <ep> check` and verify the claims (Stockfish for puzzles and refutations, FIDE for rules). Write a 30–50 s script that opens with the hook, then the storyboard with the series badge, changing the framing every 1.5–2.5 s. Then run preview, inspect the contact sheet and fix problems, and finally do the full build.

The original **Chess Lives** story format (below) still works. `greedy_queen` is its example.

---

## 1. Why this format (and the alternatives considered)

| Idea | Hook | Verdict |
|---|---|---|
| **Chess Lives: you are the piece** (chosen) | "You just ate two rooks. Four moves later, your king is dead." | Maps 1:1 onto what already works on Worst Lives: 2nd-person doom, a wheel of fates, a cold-open flash-forward, a twist, and "you're still there today". Every famous game supplies a piece with a dramatic fate (sacrificed queen, poisoned pawn, trapped bishop, the king hunted across the board), so the supply is effectively endless. The board animation *is* the proof, which adds retention and credibility with chess viewers, and the pieces-with-faces make it watchable for people who don't play chess. |
| Worst Blunders in History | "This grandmaster had a won game. Then he touched this piece." | Strong for chess fans, but the hero is a real person (weaker cartoon hook, more likeness and accuracy risk), and it narrows to one genre of story. Use it as a Chess Lives sub-series ("THE BLUNDERED ROOK"). |
| Puzzle countdown | "White to play and win in 10 seconds." | High comments and rewatches, but it's a different production (no story and no voice arc), and it doesn't reuse the Worst Lives storytelling engine. It would work as a later spin-off using `CB.board` alone. |

Other ideas for the wheel (future episodes): THE GOLD COIN QUEEN (Levitsky vs Marshall 1912, 23...Qg3!!), THE OPERA BISHOP (Morphy 1858), THE POISONED PAWN, THE HUNTED KING (Ed. Lasker vs Thomas, London 1912: a queen sacrifice drags the black king all the way to g1), THE DEEP BLUE KING (Kasparov vs Deep Blue 1997 game 6), THE EVERGREEN ROOK (Anderssen vs Dufresne 1852), THE GAME OF THE CENTURY QUEEN (Byrne vs Fischer 1956).

## 2. Episode structure (fixed beats)

| Beat | Spec |
|---|---|
| Intro (0–7 s) | Wheel with marquee **CHESS LIVES**, spinning while the narrator says *"These are the worst lives on a chessboard. And you have to live one! Let's see which piece you are..."* It lands on the hero piece, then **flash → title card** (the piece on the red sun, `THE GREEDY / QUEEN`). |
| Line 2 | *"Bro, you are so cooked."* |
| Cold open | A flash-forward on the board to the worst moment (jump the track with `from:`), ending on "...and you can't do a thing." |
| Place/time | Location card on a period background (`LONDON / 1851`). |
| Story | Mix **board shots** (the real moves: arrows, highlights, zooms on the squares that matter) and **character shots** (the piece as a big actor on the `chessworld` checkerboard floor, reacting). Change the framing every 1.5–2.5 s. Each check gets a `CHECK!` stamp and the `check` sting. The twist gets `CHECKMATE` and the king topples. |
| Twist / legacy | A real detail that reframes it (here: Kieseritzky resigned before the mate was played), then the "still today" line. |
| Outro | *"This game really happened. Just look up ___."* with the search bar, then the end card `FOR MORE CHESS LIVES`. |

Script rules are as in `worst-lives/WORKFLOW.md` §2: short 2nd-person sentences, one beat per line, 230–290 words, numbers spelled out.

**Accuracy rule:** Every move shown comes from the real game score, and `make.sh` refuses to build if the game isn't legal. Every spoken claim about the game (which piece takes what, checks, material, who resigned) must match the game score. Check history facts against Wikipedia. When sources disagree, say the popular version but don't state something false (see `greedy_queen`: the mate is shown, and the script admits the loser resigned first).

## 3. Making an episode

```bash
./setup.sh                          # once (runs worst-lives/setup.sh + python-chess + chess SFX)
mkdir episodes/<ep>                 # script.txt, storyboard.js, pronounce.txt, <ep>.caption.txt
./make.sh <ep> check                # validate the game, and print every ply with its number (use these in the track)
./make.sh <ep> preview              # voice + contact sheet -> episodes/<ep>/build/preview_sheet.jpg
./make.sh <ep> stills               # contact sheet again after storyboard edits (keeps the voice)
./make.sh <ep> video                # render + mix (keeps the voice) -> episodes/<ep>/<ep>.mp4
./make.sh <ep>                      # everything
```
Single frames: `cd ../worst-lives/engine && node render.js ../../chess/episodes/<ep> --html ../../chess/engine/index.html --still 12.5,30`.

**Prompt for Claude (new episode):**
> Read chess/WORKFLOW.md and chess/episodes/greedy_queen. Make a Chess Lives episode where I am <piece> in <game>. Get the game score from a reliable source, put it in `STORY.chess.games`, and run `./make.sh <ep> check`. Write the script to §2 and make every chess claim match the game score. Write the storyboard with the board track anchored to the script, a board or character shot every 1.5–2.5 s, and CHECK!/CHECKMATE stamps. Then run preview, inspect the contact sheet and fix problems, and finally do the full build.

### storyboard.js: the chess parts
Storyboards work exactly like Worst Lives (shots, actors, overlays, camera, captions, intro, endCard). Chess adds:

```js
chess: {
  game: 'immortal',
  games: { immortal: '1.e4 e5 2.f4 exf4 ... 23.Be7# 1-0' },   // SAN / PGN text (comments {..} are ignored)
  track: [                                                  // ply = half-moves played (see `make.sh <ep> check`)
    { at: 'You just ate', from: 35, ply: 38, step: .42 },   // jump to ply 35, then animate 36..38 one every .42 s
    { at: 'London', ply: 0 },                               // a lower ply = instant reset
    { at: 'charge', ply: 6, delay: .1 },                    // animate one move, starting .1 s after the word
    { at: { p: 'Check', after: 'move three' }, ply: 7 },    // `after` picks an occurrence of a repeated word
  ],
},
```
Each animated move gets a `lift` + `clack` (or `capture`) SFX automatically. Put track entries only where a board is on screen.

In a shot, draw the board from `back:` (helpers from greedy_queen: `const B = o => (t, lt, sh) => CB.board(t, sh, { ...BD, ...o })`):

| `CB.board` option | What it does |
|---|---|
| `x, y, size` | Board centre and size (default 540, 900, 960; the example uses `{x:540, y:820, size:940}` with `capY: 1560`). |
| `ply` | Pin a fixed position instead of following the track. |
| `arrows: [{from, to, col, at, until, under}]` | Move arrows (`col`: r y g b w). Drawn over the pieces at 88% unless `under:true`. |
| `hl: [{sq, col, ring, pulse, at, until}]` | Square highlights or rings. |
| `faces: {id: expr}` or `(id, pc, t) => expr` | Piece expressions. Ids are starting squares (`d8` = black queen). A king in check is automatically `scared`, and a mated king is `dead` and topples over. |
| `big: {id: scale}`, `talk: id`, `hide: [ids]`, `look` | Hero emphasis. |
| `dim, focus: [ids]` | Desaturate every piece except the focus ones. |
| `trophies: 'w'\|'b'` | Row of captured pieces and the material lead (+13) under the board. |
| `notation` (chip "19... Qxa1+"), `lastMove`, `coords`, `flip` | Default on (flip off). |

- **Camera on a square:** `cam: CB.cam('a1', 2.6, 2.9, BD, dx, dy)` (use the storyboard helper `camSq`). It centres the square and zooms from s0 to s1. `camKeys: [{at, s:1, x:0, y:0}]` zooms back out to the whole board.
- **Piece characters as actors:** any actor with `piece: 'P'|'N'|'B'|'R'|'Q'|'K'` and `side: 'w'|'b'` is a chess piece. All poses, expressions, `talk`, `sweat`, `tear`, fx and caption face-tracking work. Piece actors work in the wheel segments too.
- **Backgrounds:** `chessworld {mood: day|dusk|dark|red, spot}` (a giant checkerboard floor to the horizon, for character shots), `table {glow, red}` (board shots), `london1851` (Crystal Palace and Hyde Park), `divan` (Victorian chess café). Worst Lives backgrounds all still work. New eras go in the episode's storyboard (see `BG.neon` in greedy_queen).
- **Overlays:** `stamp {text:'CHECK!', size, y, rot, col}` and `note {text}`, plus all the Worst Lives overlays (location, poster, label, bubble, search, title...).
- **Wardrobe for the players:** `hat: 'tophat'`, `beard: 'stache' | 'chops'`.
- **SFX added for chess:** `clack lift capture check checkmate` (synthesized in `pipeline/chess_sfx.py`).

### QA checklist
- [ ] `./make.sh <ep> check` passes (the renderer's own rules and python-chess agree, and a final `#` is really mate).
- [ ] Every move claim in the script matches the plies shown at that moment (compare the contact sheet's notation chip with the words).
- [ ] No caption covers the square the line is about (set `capY` on board shots; the actor face-tracking does the rest).
- [ ] Each CHECK!/CHECKMATE stamp lands on the spoken word, and the arrows appear before the move they announce.
- [ ] Audio is at -14 LUFS with true peak below -1 dBTP (`ffmpeg -i x.mp4 -af ebur128=peak=true -f null -`).

## 4. Files
```
make.sh / setup.sh
engine/index.html        shared worst-lives/engine/*.js + the chess modules below
engine/chessrules.js     SAN/PGN -> plies + positions (pins, castling, en passant, promotion), piece ids
engine/pieces.js         piece characters (Char wrapper), top hat / moustache / mutton chops
engine/board.js          CB.board, track/timeline, camera helpers, move SFX cues, chess backgrounds + overlays
engine/dev/pieces.html   piece line-up test page (node ../../worst-lives/engine/dev/snap.js dev/pieces.html out.png)
pipeline/voice.py        worst-lives voice.py + per-line Whisper alignment (fixes intro hallucinations)
pipeline/mix.py          worst-lives mixer + chess SFX lookup
pipeline/chess_sfx.py    synthesized clack / lift / capture / check / checkmate
pipeline/check_games.js  move validation (used by make.sh)
episodes/<ep>/           script.txt, storyboard.js, pronounce.txt, <ep>.caption.txt, build/, <ep>.mp4
```
**Shared-engine change:** `worst-lives/engine/render.js` gained an optional `--html <page>` flag (default unchanged), so the same renderer drives both formats.

**Note for Worst Lives:** `worst-lives/pipeline/voice.py` aligns the whole track in one Whisper pass. On this script that hallucinated the first ~30 s. The chess `pipeline/voice.py` aligner (per line, split at the exact-silence gaps voice.py already inserts) is a drop-in fix if it ever happens there.
