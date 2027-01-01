// MOVES THAT SHOCKED #1: Levitsky vs Marshall, Breslau 1912, 23...Qg3!! (Wikipedia, "Levitsky versus Marshall").
// Checked with python-chess + Stockfish: after 23.Rc5 the queen on c3 is attacked; Qg3 can be taken by f2, h2 and the Qg5;
// 24.hxg3 Ne2#; 24.fxg3 Ne2+ 25.Kh1 Rxf1#; 24.Qxg3 Ne2+ 25.Kh1 Nxg3+ (Black wins easily, about -5); a passive move (24.a3) allows Qxh2#.
// The gold coins: Marshall claimed it, his wife Caroline denied it (Horowitz), so the script says "They say" / "Marshall swore".
// Plies: 45 = 23.Rc5, 46 = 23...Qg3. Piece ids: d8 black queen, c6 black knight (now d4), f8 black rook (now h3).

const BD = { x: 540, y: 840, size: 940 };
const B = (o = {}) => (t, lt, sh) => CB.board(t, sh, { ...BD, ...o });
const camSq = (sq, z0, z1, dx = 0, dy = 0) => CB.cam(sq, z0, z1, BD, dx, dy);
const blackHappy = (id, pc) => pc.c === 'b' ? 'smug' : 'worried';

// falling gold coins (episode-only effect)
function coins(t, t0, n = 46) {
  if (t < t0) return '';
  const R = rng(77); let s = '';
  for (let i = 0; i < n; i++) {
    const x = R() * 1080, d = R() * 1.2, sp = 900 + R() * 700, lt = t - t0 - d;
    if (lt < 0) continue;
    const y = -80 + lt * sp, spin = Math.abs(Math.cos(lt * (6 + R() * 6) + i));
    if (y > 2000) continue;
    s += g(ell(0, 0, 34, 34 * Math.max(.15, spin), '#f2c230', 'stroke="#b88a12" stroke-width="6"') + ell(0, 0, 20, 20 * Math.max(.15, spin), 'none', 'stroke="#fff3a8" stroke-width="4" opacity=".7"'), `translate(${x},${y}) rotate(${R() * 60 - 30})`);
  }
  return s;
}

window.STORY = {
  title: 'Moves That Shocked #1',
  musicFlavor: 'generic',
  tail: 1.0,
  endCard: { text: 'FOLLOW', sub: 'FOR MORE LEGENDARY MOVES', delay: .5, dur: 1.8, tapAt: .85 },
  globalOverlays: [{ type: 'badge', text: 'MOVES THAT SHOCKED', num: '#1', icon: '♚', at: 'They say', until: 'ever played$' }],
  cast: {
    marshall: { outfit: 'suit', hair: 'short', hairColor: '#2a1d17', robe: '#2f3240' },
    levitsky: { outfit: 'suit', hair: 'curly', hairColor: '#4a3020', beard: 'full', robe: '#3d2f4a' },
    wife: { outfit: 'dress', hair: 'updo', robe: '#7e4fb0', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c' },
    bqueen: { piece: 'Q', side: 'b' },
  },
  chess: {
    game: 'main',
    games: {
      main: '1.d4 e6 2.e4 d5 3.Nc3 c5 4.Nf3 Nc6 5.exd5 exd5 6.Be2 Nf6 7.O-O Be7 8.Bg5 O-O 9.dxc5 Be6 10.Nd4 Bxc5 11.Nxe6 fxe6 12.Bg4 Qd6 13.Bh3 Rae8 14.Qd2 Bb4 15.Bxf6 Rxf6 16.Rad1 Qc5 17.Qe2 Bxc3 18.bxc3 Qxc3 19.Rxd5 Nd4 20.Qh5 Ref8 21.Re5 Rh6 22.Qg5 Rxh3 23.Rc5 Qg3 0-1',
      hx: '1.d4 e6 2.e4 d5 3.Nc3 c5 4.Nf3 Nc6 5.exd5 exd5 6.Be2 Nf6 7.O-O Be7 8.Bg5 O-O 9.dxc5 Be6 10.Nd4 Bxc5 11.Nxe6 fxe6 12.Bg4 Qd6 13.Bh3 Rae8 14.Qd2 Bb4 15.Bxf6 Rxf6 16.Rad1 Qc5 17.Qe2 Bxc3 18.bxc3 Qxc3 19.Rxd5 Nd4 20.Qh5 Ref8 21.Re5 Rh6 22.Qg5 Rxh3 23.Rc5 Qg3 24.hxg3 Ne2#',
      fx: '1.d4 e6 2.e4 d5 3.Nc3 c5 4.Nf3 Nc6 5.exd5 exd5 6.Be2 Nf6 7.O-O Be7 8.Bg5 O-O 9.dxc5 Be6 10.Nd4 Bxc5 11.Nxe6 fxe6 12.Bg4 Qd6 13.Bh3 Rae8 14.Qd2 Bb4 15.Bxf6 Rxf6 16.Rad1 Qc5 17.Qe2 Bxc3 18.bxc3 Qxc3 19.Rxd5 Nd4 20.Qh5 Ref8 21.Re5 Rh6 22.Qg5 Rxh3 23.Rc5 Qg3 24.fxg3 Ne2+ 25.Kh1 Rxf1#',
      qx: '1.d4 e6 2.e4 d5 3.Nc3 c5 4.Nf3 Nc6 5.exd5 exd5 6.Be2 Nf6 7.O-O Be7 8.Bg5 O-O 9.dxc5 Be6 10.Nd4 Bxc5 11.Nxe6 fxe6 12.Bg4 Qd6 13.Bh3 Rae8 14.Qd2 Bb4 15.Bxf6 Rxf6 16.Rad1 Qc5 17.Qe2 Bxc3 18.bxc3 Qxc3 19.Rxd5 Nd4 20.Qh5 Ref8 21.Re5 Rh6 22.Qg5 Rxh3 23.Rc5 Qg3 24.Qxg3 Ne2+ 25.Kh1 Nxg3+',
      ig: '1.d4 e6 2.e4 d5 3.Nc3 c5 4.Nf3 Nc6 5.exd5 exd5 6.Be2 Nf6 7.O-O Be7 8.Bg5 O-O 9.dxc5 Be6 10.Nd4 Bxc5 11.Nxe6 fxe6 12.Bg4 Qd6 13.Bh3 Rae8 14.Qd2 Bb4 15.Bxf6 Rxf6 16.Rad1 Qc5 17.Qe2 Bxc3 18.bxc3 Qxc3 19.Rxd5 Nd4 20.Qh5 Ref8 21.Re5 Rh6 22.Qg5 Rxh3 23.Rc5 Qg3 24.a3 Qxh2#',
    },
    track: [
      { at: 'They say', from: 45, ply: 45 },
      { at: 'this move', ply: 46 },                       // hook: Qg3 lands on "this move"
      { at: 'His queen', from: 44, ply: 45 },             // 23.Rc5 attacks the queen
      { at: 'Queen g3', ply: 46 },
    ],
    tracks: {
      hx: [{ at: 'this pawn', from: 46, ply: 47 }, { at: { p: 'Knight e2', after: 'this pawn' }, ply: 48 }],
      fx: [{ at: 'that pawn', from: 46, ply: 47 }, { at: { p: 'Knight e2', after: 'that pawn' }, ply: 48 }, { at: { p: 'check', after: 'that pawn' }, ply: 49 }, { at: 'Rook takes', ply: 50 }],
      qx: [{ at: 'with the queen', from: 46, ply: 47 }, { at: { p: 'Knight e2', after: 'with the queen' }, ply: 48 }, { at: { p: 'check', after: 'with the queen' }, ply: 49 }, { at: 'takes your queen back', ply: 50 }],
      ig: [{ at: 'Ignore', from: 46, ply: 47 }, { at: 'Queen takes h2', ply: 48 }],
    },
  },
  captions: { red: ['gold coins', 'under attack', 'Queen g3', 'every single one loses', { p: 'Checkmate', all: true }, 'wins easily', 'resigned', 'gold.', 'never happened', 'greatest move'] },

  shots: [
    // ---- HOOK
    { at: 'They say', bg: 'table', music: 'mischief', capY: 1570,
      cam: { s0: 1.0, s1: 1.06, oy: 840 },
      back: B({ faces: blackHappy, arrows: [{ from: 'c3', to: 'g3', col: 'y', at: 'board', until: 'move$' }] }),
      front: (t, lt, sh) => coins(t, sh.R('gold')),
      overlays: [{ type: 'stamp', text: '!!', at: 'move', size: 220, y: 300, col: '#FFD21F' }],
      sfx: [{ at: 'gold', name: 'sparkle', gain: -4 }, { at: 'move', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'Breslau', bg: 'divan', trans: 'whip', capY: 1720,
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'levitsky', x: 290, y: 1640, s: 1.1, expr: 'smug', look: .8 },
        { id: 'marshall', x: 790, y: 1640, s: 1.1, expr: 'neutral', look: -.8, keys: [{ at: 'Marshall', expr: 'worried' }] },
      ],
      front: () => rect(-100, 1480, 1280, 700, '#6b3f22', 'stroke="#2a1a10" stroke-width="10"') + rect(-100, 1480, 1280, 28, '#8a5530'),
      overlays: [{ type: 'location', title: 'BRESLAU', sub: '1912', y: 185 }],
    },
    { at: 'His queen is under', bg: 'table', capY: 1570,
      cam: camSq('e4', 1.35, 1.45, 0, -40),
      back: B({ faces: (id, pc) => id === 'd8' ? 'scared' : pc.c === 'w' ? 'angry' : undefined, arrows: [{ from: 'c5', to: 'c3', col: 'r', at: 'attack' }] }),
      sfx: [{ at: 'attack', name: 'uhoh', gain: -8 }],
    },
    { at: 'Any normal player', bg: 'chessworld', bgo: { mood: 'dusk' },
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      actors: [{ id: 'bqueen', x: 300, y: 1790, s: 1.25, expr: 'scared', pose: 'armsUp', sweat: true, keys: [{ at: 'run', x: 1300, dur: .5, ease: 'in' }, { at: 'run', flip: true }] }],
      sfx: [{ at: 'run', name: 'whoosh', gain: -5 }],
    },
    { at: 'Marshall does this', bg: 'table', capY: 1570,
      cam: camSq('e3', 1.35, 1.5, 0, -40),
      back: B({ faces: (id, pc) => id === 'd8' ? 'smug' : pc.c === 'w' ? 'shocked' : undefined, arrows: [{ from: 'c3', to: 'g3', col: 'y', at: 'this', until: 'g3$' }] }),
      overlays: [{ type: 'stamp', text: '!!', at: 'g3', size: 220, y: 300, col: '#FFD21F' }],
      sfx: [{ at: 'g3', name: 'reveal_hit', gain: -5 }],
      shakes: [{ at: 'g3', amp: 12, dur: .35 }],
    },
    { at: 'Three white pieces', bg: 'table', capY: 1600,
      cam: camSq('g4', 1.8, 1.9, -40, -60),
      back: B({ faces: (id, pc) => id === 'd8' ? 'smug' : pc.c === 'w' ? 'worried' : undefined,
        hl: [{ sq: 'f2', col: '#ffd21f', ring: true, at: 'Three' }, { sq: 'h2', col: '#ffd21f', ring: true, at: 'white' }, { sq: 'g5', col: '#ffd21f', ring: true, at: 'pieces' }],
        arrows: [{ from: 'f2', to: 'g3', col: 'r', at: 'every' }, { from: 'h2', to: 'g3', col: 'r', at: 'single' }, { from: 'g5', to: 'g3', col: 'r', at: 'one loses' }] }),
      sfx: [{ at: 'Three', name: 'pop', gain: -6 }, { at: 'white', name: 'pop', gain: -6 }, { at: 'pieces', name: 'pop_hi', gain: -6 }],
    },
    { at: 'Take it with this pawn', bg: 'table', capY: 1600,
      cam: camSq('f3', 1.6, 1.7, 0, -60),
      back: B({ game: 'hx', faces: blackHappy, arrows: [{ from: 'd4', to: 'e2', col: 'r', at: 'Knight', until: 'Checkmate' }] }),
      overlays: [{ type: 'stamp', text: 'CHECKMATE', at: 'Checkmate', size: 140, y: 330 }],
      sfx: [{ at: 'Checkmate', name: 'checkmate', gain: -3 }],
    },
    { at: 'Take it with that pawn', bg: 'table', capY: 1600,
      cam: camSq('f3', 1.6, 1.7, 0, -60),
      back: B({ game: 'fx', faces: blackHappy, arrows: [{ from: 'f8', to: 'f1', col: 'r', at: 'Rook', until: 'Checkmate' }] }),
      overlays: [{ type: 'stamp', text: 'CHECKMATE', at: 'Checkmate', size: 140, y: 330 }],
      sfx: [{ at: 'check', name: 'check', gain: -8 }, { at: 'Checkmate', name: 'checkmate', gain: -3 }],
    },
    { at: 'Take it with the queen', bg: 'table', capY: 1600,
      cam: camSq('f3', 1.6, 1.7, 0, -60),
      back: B({ game: 'qx', faces: blackHappy }),
      overlays: [{ type: 'note', text: 'BLACK WINS', at: 'wins easily', y: 330 }],
      sfx: [{ at: 'check', name: 'check', gain: -8 }],
    },
    { at: 'Ignore it', bg: 'table', bgo: { glow: '#ff8a7a' }, capY: 1600,
      cam: camSq('g3', 1.7, 1.8, 0, -60),
      back: B({ game: 'ig', faces: blackHappy, arrows: [{ from: 'g3', to: 'h2', col: 'r', at: 'Queen takes', until: 'Checkmate' }] }),
      overlays: [{ type: 'stamp', text: 'CHECKMATE', at: 'Checkmate', size: 140, y: 330 }],
      sfx: [{ at: 'Checkmate', name: 'checkmate', gain: -2 }],
      shakes: [{ at: 'Checkmate', amp: 14, dur: .4 }],
    },
    // ---- AFTERMATH
    { at: 'White resigned', bg: 'divan', music: 'wonder', capY: 1720,
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'levitsky', x: 290, y: 1640, s: 1.1, expr: 'sad', pose: 'cover' },
        { id: 'marshall', x: 790, y: 1640, s: 1.1, expr: 'happy' },
      ],
      front: () => rect(-100, 1480, 1280, 700, '#6b3f22', 'stroke="#2a1a10" stroke-width="10"') + rect(-100, 1480, 1280, 28, '#8a5530'),
      overlays: [{ type: 'bubble', text: 'I RESIGN.', x: 330, y: 1000, at: 'resigned' }],
    },
    { at: 'Marshall swore', bg: 'divan', capY: 1720,
      cam: { s0: 1.1, s1: 1.18, oy: 1300 },
      actors: [{ id: 'marshall', x: 540, y: 1700, s: 1.25, expr: 'happy', pose: 'armsUp', keys: [{ at: 'gold', fx: 'hop', dur: .35 }] }],
      front: (t, lt, sh) => coins(t, sh.R('showered'), 60),
      sfx: [{ at: 'showered', name: 'sparkle', gain: -3 }],
    },
    { at: 'His wife said', bg: 'divan', capY: 1720,
      cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      actors: [{ id: 'wife', x: 540, y: 1700, s: 1.25, expr: 'smug', pose: 'hips', keys: [{ at: 'never', fx: 'nod', dur: .6 }] }],
      overlays: [{ type: 'bubble', text: 'NOPE.', x: 700, y: 980, at: 'never' }],
      sfx: [{ at: 'never', name: 'uhoh', gain: -8 }],
    },
    { at: 'Look up Levitsky', bg: 'table', capY: 1570,
      cam: { s0: 1.0, s1: 1.06, oy: 840 },
      back: B({ faces: blackHappy, ply: 46, notation: false }),
      overlays: [{ type: 'search', text: 'Levitsky vs Marshall', at: 'Look up', y: 230 }, { type: 'stamp', text: '!!', at: 'greatest', size: 200, y: 1380, col: '#FFD21F' }],
    },
  ],
};
