// Validate every game in an episode's storyboard (STORY.chess.games).
// usage: node chess/pipeline/check_games.js chess/episodes/<ep> [--quiet]
//  1. replays it with chessrules.js (the renderer's own rules): fails on an illegal/ambiguous move
//     or a +/# flag that doesn't match the position
//  2. if python-chess is installed (pip install chess), replays it there too and confirms a final '#' is really mate
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const dir = path.resolve(process.argv[2]), quiet = process.argv.includes('--quiet');
const { ChessGame } = require('../engine/chessrules.js');
const src = fs.readFileSync(path.join(dir, 'storyboard.js'), 'utf8');
const m = src.match(/games\s*:\s*(\{[\s\S]*?\n\s*\})/);   // the `games: { name: 'pgn', ... }` literal
if (!m) { if (!quiet) console.log('no STORY.chess.games in storyboard'); process.exit(0); }
const games = vm.runInNewContext('(' + m[1] + ')', {});
let bad = false;
const log = console.log; console.log = (...a) => { if (String(a[0]).startsWith('WARN')) bad = true; log(...a); };
for (const [name, spec] of Object.entries(games)) {
  const pgn = typeof spec === 'object' ? spec.pgn || '' : spec, fen = typeof spec === 'object' ? spec.fen || '' : '';
  let G; try { G = ChessGame(pgn, fen || undefined); } catch (e) { log(`${name}: ${e.message}`); process.exit(1); }
  const last = G.plies[G.plies.length - 1] || { mate: false };
  let py = '';
  const r = spawnSync('python3', ['-c', `
import sys
try: import chess
except ImportError: print("skip"); sys.exit()
b=chess.Board(sys.argv[2]) if sys.argv[2] else chess.Board()
for s in sys.argv[1].split(): b.push_san(s)
print("mate" if b.is_checkmate() else "ok")`, G.plies.map(p => p.san).join(' '), fen], { encoding: 'utf8' });
  py = (r.stdout || '').trim();
  if (r.status !== 0) { log(`${name}: python-chess rejected the game:\n${r.stderr}`); process.exit(1); }
  if (last.mate && py === 'ok') { log(`${name}: last move is marked # but python-chess says it is not mate`); process.exit(1); }
  log(`${name}: ${G.plies.length} plies legal${last.mate ? ', ends in checkmate' : ''}${py === 'skip' ? ' (python-chess not installed: cross-check skipped)' : ' (cross-checked with python-chess)'}`);
  if (!quiet) G.plies.forEach((p, k) => log(`  ply ${String(k + 1).padStart(3)}  ${(p.no + (p.c === 'w' ? '.' : '...') + p.san).padEnd(12)} ${p.from}-${p.to}${p.cap ? '  takes ' + p.cap.t + ' on ' + p.cap.sq : ''}${p.check ? '  CHECK' : ''}`));
}
if (bad) { log('game check failed'); process.exit(1); }
