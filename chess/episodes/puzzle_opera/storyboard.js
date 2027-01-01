// FIND THE MOVE #1: Morphy's Opera Game (Paris, 1858), position after 15...Nxd7. White to play, mate in two.
// Checked with Stockfish: 16.Qb8+ is the ONLY move that mates in two; after it, 16...Nxb8 is Black's only legal reply; 17.Rd8#.
// Facts (Wikipedia, "Opera Game"): played in the Duke of Brunswick's box during an opera in Paris, 1858; Morphy vs the Duke
// and Count Isouard consulting together. Which opera it was is disputed, so the script doesn't name it.
// Piece ids = squares in the FEN: b3 white queen, d1 white rook, g5 white bishop, c1 white king; e8 black king, d7 knight, e6 queen.

const BD = { x: 540, y: 880, size: 920 };
const B = (o = {}) => (t, lt, sh) => CB.board(t, sh, { ...BD, ...o });
const camSq = (sq, z0, z1, dx = 0, dy = 0) => CB.cam(sq, z0, z1, BD, dx, dy);
const nervous = (id, pc) => pc.c === 'w' ? 'worried' : 'smug';

// opera house box (episode-only background): the curtain from the intro wheel + stage + box rail
BG.opera = (t, o = {}) => {
  let s = curtain(t);
  s += rect(-200, 1250, W + 400, 800, '#5a1a1a') + rect(-200, 1250, W + 400, 20, '#d9a441');
  s += path('M-200,-50 Q540,260 1280,-50 L1280,-200 L-200,-200Z', '#8e1a22', 'stroke="#d9a441" stroke-width="12"');
  for (let i = 0; i < 7; i++) s += path(`M${i * 180 - 60},-40 Q${i * 180 + 30},120 ${i * 180 + 120},-40`, 'none', 'stroke="#d9a441" stroke-width="8"');
  s += rays(540, -100, '#fff2c4', 6, .05, 0, 2400);
  return s;
};
const boxRail = () => rect(-100, 1500, 1280, 60, '#d9a441', 'stroke="#7a4a12" stroke-width="8"') + rect(-100, 1560, 1280, 500, '#7a1f1f') + [...Array(9)].map((_, i) => rect(i * 140 - 30, 1580, 90, 300, '#6a1818', 'rx="40"')).join('');

window.STORY = {
  title: 'Find the Move #1',
  musicFlavor: 'generic',
  tail: 1.0,
  endCard: { text: 'FOLLOW', sub: 'FOR A NEW PUZZLE EVERY DAY', delay: .5, dur: 1.8, tapAt: .85 },
  globalOverlays: [{ type: 'badge', text: 'FIND THE MOVE', num: '#1', icon: '♛', at: 'White to play', until: 'comments$' }],
  cast: {
    morphy: { outfit: 'suit', hair: 'short', hairColor: '#2a1d17', robe: '#2f3240' },
    duke: { outfit: 'suit', hair: 'short', hairColor: '#8a6a44', beard: 'chops', hat: 'tophat', robe: '#3d2f4a' },
    count: { outfit: 'suit', hair: 'curly', hairColor: '#3b2a1e', beard: 'stache', robe: '#2f4a3a' },
    singer: { outfit: 'dress', hair: 'updo', robe: '#c2342b', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c' },
    wqueen: { piece: 'Q', side: 'w' },
  },
  chess: {
    game: 'opera',
    games: {
      opera: { fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16', pgn: '16.Qb8+ Nxb8 17.Rd8# 1-0' },
    },
    track: [
      { at: 'Queen b8', ply: 1 },
      { at: 'has to take', ply: 2 },
      { at: 'rook d8', ply: 3 },
    ],
  },
  captions: { red: ['checkmate in two', 'Only one move', 'five seconds', "Time's up", 'check', 'give the queen away', 'Checkmate', 'eighteen fifty eight', 'Paris opera', 'During the show'] },

  shots: [
    // ---- HOOK: the puzzle
    { at: 'White to play', bg: 'table', music: 'mischief', capY: 1580,
      cam: { s0: 1.0, s1: 1.04, oy: 880 },
      back: B({ faces: nervous, lastMove: false }),
      overlays: [{ type: 'poster', lines: [['WHITE TO PLAY', 'w'], ['MATE IN 2', 'y']], sizes: [64, 104], at: 0, y: 185, sfx: false }],
    },
    // ---- COUNTDOWN
    { at: 'You have five seconds', bg: 'table', music: 'dark', capY: 1580,
      cam: { s0: 1.0, s1: 1.12, oy: 880 },
      back: B({ faces: (id, pc) => pc.c === 'w' ? ((Math.floor(id.charCodeAt(0) + id.charCodeAt(1)) % 2) ? 'worried' : 'scared') : 'smug', lastMove: false,
        look: { b3: -1, d1: 1, g5: -1, c1: 1 } }),
      overlays: [{ type: 'countdown', from: 5, at: 'seconds$+0.15', y: 285 }],
    },
    { at: "Time's up", bg: 'table', trans: 'flash', music: 'mischief', capY: 1580,
      cam: { s0: 1.04, s1: 1.08, oy: 880 },
      back: B({ faces: nervous, lastMove: false }),
    },
    // ---- THE SOLUTION
    { at: 'Queen b8', bg: 'table', capY: 1600,
      cam: camSq('c6', 1.45, 1.55, 0, -30),
      back: B({ faces: (id, pc) => id === 'b3' ? 'happy' : pc.c === 'b' ? 'shocked' : undefined, arrows: [{ from: 'b3', to: 'b8', col: 'r', at: 0, until: 'check' }] }),
      overlays: [{ type: 'stamp', text: 'CHECK!', at: 'check', y: 330 }],
      sfx: [{ at: 'check', name: 'check', gain: -3 }],
      shakes: [{ at: 'check', amp: 10, dur: .3 }],
    },
    { at: 'The knight has to', bg: 'table', capY: 1600,
      cam: camSq('c7', 1.75, 1.85, 0, -30),
      back: B({ faces: { d7: 'sad', b3: 'happy' }, arrows: [{ from: 'd7', to: 'b8', col: 'y', at: 0, until: 'take' }] }),
    },
    { at: 'And rook d8', bg: 'table', bgo: { glow: '#ff8a7a' }, capY: 1600,
      cam: camSq('d6', 1.45, 1.6, 0, -30),
      back: B({ faces: (id, pc) => pc.c === 'w' ? 'happy' : 'worried', arrows: [{ from: 'd1', to: 'd8', col: 'r', at: 0, until: 'Checkmate' }] }),
      overlays: [{ type: 'stamp', text: 'CHECKMATE', at: 'Checkmate', size: 150, y: 330 }],
      sfx: [{ at: 'Checkmate', name: 'checkmate', gain: -1 }],
      shakes: [{ at: 'Checkmate', amp: 16, dur: .4 }],
    },
    // ---- THE STORY
    { at: 'Paul Morphy', bg: 'opera', trans: 'whip', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'duke', x: 200, y: 1660, s: .95, expr: 'worried', look: 1, z: 1, keys: [{ at: 'duke', fx: 'hop', dur: .3 }] },
        { id: 'count', x: 880, y: 1660, s: .95, expr: 'worried', look: -1, z: 1, keys: [{ at: 'count', fx: 'hop', dur: .3 }] },
        { id: 'morphy', x: 540, y: 1700, s: 1.1, expr: 'smug', z: 2 },
      ],
      front: () => boxRail(),
      overlays: [{ type: 'location', title: 'PARIS', sub: '1858', y: 185 }],
    },
    { at: 'During the show', bg: 'opera',
      cam: { s0: 1.15, s1: 1.25, oy: 1200 },
      actors: [{ id: 'singer', x: 540, y: 1560, s: 1.1, expr: 'happy', pose: 'armsUp', talk: true }],
      front: () => boxRail(),
      particles: [{ kind: 'sparkles', n: 14 }],
    },
    { at: 'Did you get it', bg: 'table', capY: 1580,
      cam: { s0: 1.0, s1: 1.05, oy: 880 },
      back: B({ faces: (id, pc) => pc.c === 'w' ? 'happy' : 'sad', notation: false }),
      overlays: [{ type: 'poster', lines: [['DID YOU', 'w'], ['GET IT?', 'y']], sizes: [80, 120], y: 185 }],
    },
  ],
};
