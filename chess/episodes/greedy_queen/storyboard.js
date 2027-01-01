// THE GREEDY QUEEN: Chess Lives. You are Black's queen in the Immortal Game (Anderssen vs Kieseritzky, London 1851).
// Times are anchored to words in script.txt. The board follows STORY.chess.track (ply numbers = half-moves played).
// Ply map (validated by `./make.sh greedy_queen check`):
//   6 = 3...Qh4+   7 = 4.Kf1   11 = 6.Nf3   23 = 12.h4   25 = 13.h5   29 = 15.Bxf4   30 = 15...Qf6   33 = 17.Nd5
//   34 = 17...Qxb2   35 = 18.Bd6   36 = 18...Bxg1   37 = 19.e5   38 = 19...Qxa1+   39 = 20.Ke2   40 = 20...Na6
//   41 = 21.Nxg7+    42 = 21...Kd8  43 = 22.Qf6+  44 = 22...Nxf6  45 = 23.Be7#
// Piece ids are starting squares: d8 = you (black queen), e8 = your king, g8 = your knight, f8 = your bishop.

const BD = { x: 540, y: 820, size: 940 };
const B = (o = {}) => (t, lt, sh) => CB.board(t, sh, { ...BD, ...o });
const camSq = (sq, z0, z1, dx = 0, dy = 0) => CB.cam(sq, z0, z1, BD, dx, dy);
const whiteMean = (id, pc) => pc.c === 'w' ? 'angry' : undefined;
const QUEEN = { piece: 'Q', side: 'b' };

// ---- episode-only art (WORKFLOW Step 3b) ----
// Neon future city for the Blade Runner beat
BG.neon = (t, o = {}) => {
  let s = sky([[0, '#0b0620'], [.6, '#2a0f4a'], [1, '#52195e']]);
  const R = rng(31);
  for (let i = 0; i < 14; i++) {
    const x = -60 + i * 85 + (R() - .5) * 30, h = 500 + R() * 700, w = 70 + R() * 60;
    s += rect(x, 1500 - h, w, h + 600, i % 2 ? '#150a2a' : '#1d0e38');
    for (let y = 1520 - h; y < 1500; y += 46) for (let xx = x + 12; xx < x + w - 14; xx += 24) if (R() < .35) s += rect(xx, y, 12, 20, R() < .5 ? '#3ff0ff' : '#ff4fd8', `opacity="${.35 + .4 * Math.abs(Math.sin(t * 1.5 + xx))}"`);
  }
  s += rect(-200, 1500, W + 400, 600, '#0d0618');
  for (let i = 0; i < 70; i++) { const x = R() * W, y = ((R() * H + t * 1700) % H); s += stroke(`M${x},${y} l-10,46`, '#9fd8ff', 2, 'opacity=".35"'); }
  return s;
};
// open chess book with the final diagram (the queen is still in the corner)
function bookSvg(t, sh, o = {}) {
  let s = g(path('M-470,40 Q-240,0 0,40 Q240,0 470,40 L470,760 Q240,720 0,760 Q-240,720 -470,760Z', '#5a2f1a', 'stroke="#2a1a10" stroke-width="10"'), 'translate(540,650)');
  s += g(path('M-440,20 Q-220,-14 0,20 L0,720 Q-220,690 -440,720Z', '#fbf3df', 'stroke="#2a1a10" stroke-width="7"') + path('M440,20 Q220,-14 0,20 L0,720 Q220,690 440,720Z', '#fbf3df', 'stroke="#2a1a10" stroke-width="7"'), 'translate(540,650)');
  const tx = (y, txt, sz, col = '#2a1a10') => `<text x="320" y="${y}" text-anchor="middle" font-family="Anton" font-size="${sz}" fill="${col}">${txt}</text>`;
  s += tx(790, 'THE IMMORTAL', 56) + tx(850, 'GAME', 56, '#b8302b') + tx(915, 'ANDERSSEN', 34) + tx(955, 'KIESERITZKY', 34) + tx(1000, 'LONDON 1851', 30, '#8a6a44');
  for (let i = 0; i < 8; i++) s += rect(150, 1040 + i * 38, 340 - (i % 3) * 40, 12, '#c9b896', 'rx="6"');
  s += CB.board(t, sh, { x: 762, y: 1010, size: 380, ply: 45, coords: false, notation: false, lastMove: false, faces: { d8: 'sad' }, big: { d8: 1.25 } });
  return s;
}

// stacks of chess books popping in on "every chess book on earth"
function bookStacks(t, t0) {
  const cols = ['#b8302b', '#2f5e9b', '#2e8b57', '#c9a227', '#7e57c2', '#d9622b'];
  let s = '';
  for (let i = 0; i < 8; i++) {
    const side = i % 2, row = Math.floor(i / 2), k = popScale(t, t0 + i * .07, .25);
    if (t < t0 + i * .07) continue;
    const x = side ? 870 : 210, y = 1860 - row * 72;
    s += g(rect(-170, -39, 340, 78, cols[(i * 5) % 6], 'rx="10" stroke="#2a1a10" stroke-width="7"') + rect(-140, -10, 190, 12, '#fff', 'rx="6" opacity=".55"') + rect(120, -39, 18, 78, '#000', 'opacity=".15"'),
      `translate(${x + (row % 2 ? 14 : -10) * (side ? -1 : 1)},${y}) scale(${k})`);
  }
  return s;
}

window.STORY = {
  title: 'The Greedy Queen',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE CHESS LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    queen: { ...QUEEN },
    wking: { piece: 'K', side: 'w' },
    wrook: { piece: 'R', side: 'w' },
    wknight: { piece: 'N', side: 'w' },
    wpawn: { piece: 'P', side: 'w' },
    wbishop: { piece: 'B', side: 'w' },
    kies: { outfit: 'suit', hair: 'curly', hairColor: '#3b2a1e', beard: 'chops', robe: '#2f3240' },
    anders: { outfit: 'suit', hair: 'short', hairColor: '#4a3020', beard: 'stache', robe: '#3d2f4a', collar: '#f5f5f5' },
  },
  chess: {
    game: 'immortal',
    games: {
      // Anderssen vs Kieseritzky, London 1851 (as published; the final moves were announced, then Black resigned)
      immortal: '1.e4 e5 2.f4 exf4 3.Bc4 Qh4+ 4.Kf1 b5 5.Bxb5 Nf6 6.Nf3 Qh6 7.d3 Nh5 8.Nh4 Qg5 9.Nf5 c6 10.g4 Nf6 11.Rg1 cxb5 12.h4 Qg6 13.h5 Qg5 14.Qf3 Ng8 15.Bxf4 Qf6 16.Nc3 Bc5 17.Nd5 Qxb2 18.Bd6 Bxg1 19.e5 Qxa1+ 20.Ke2 Na6 21.Nxg7+ Kd8 22.Qf6+ Nxf6 23.Be7# 1-0',
    },
    track: [
      { at: 'You just ate', from: 35, ply: 38, step: .42 },           // flash-forward: Bxg1, e5, Qxa1+
      { at: 'But four moves later', ply: 45, step: .27 },             // ...and the mate, fast
      { at: 'London', ply: 0 },                                       // back to the start
      { at: 'And on move three', ply: 5, step: .19 },
      { at: 'charge', ply: 6, delay: .1 },                            // 3...Qh4+
      { at: 'step aside', ply: 7 },                                   // 4.Kf1
      { at: 'knight.', from: 10, ply: 11, step: .3 },                 // 6.Nf3 hits the queen
      { at: 'A pawn', from: 22, ply: 23, step: .3 },                  // 12.h4
      { at: 'Another pawn', from: 24, ply: 25, step: .3 },            // 13.h5
      { at: 'A bishop', from: 28, ply: 29, step: .3 },                // 15.Bxf4
      { at: "while you're running", ply: 33, step: .42 },             // Qf6 Nc3 Bc5 Nd5
      { at: 'You eat it', ply: 34 },                                  // 17...Qxb2
      { at: 'A free rook', ply: 35 },                                 // 18.Bd6
      { at: 'grabs', ply: 36 },                                       // 18...Bxg1
      { at: 'And another rook', ply: 37, step: .35 },                 // 19.e5
      { at: 'corner', ply: 38 },                                      // 19...Qxa1+
      { at: 'White has no rooks', ply: 40, step: .5 },                // 20.Ke2 Na6
      { at: 'knight jumps', ply: 41 },                                // 21.Nxg7+
      { at: 'king runs', ply: 42 },                                   // 21...Kd8
      { at: 'gives away', ply: 43 },                                  // 22.Qf6+
      { at: 'take it', ply: 44 },                                     // 22...Nxf6
      { at: 'slides', ply: 45 },                                      // 23.Be7#
    ],
  },
  captions: {
    skip: ['The Greedy Queen'],
    red: ['you have to live one', 'so cooked', 'two rooks', 'king is dead', 'strongest piece', { p: 'Check', all: true }, 'never castle', 'unstoppable',
      'chasing you', 'free pawn', 'free rook', 'two rooks and a bishop', 'Alone', 'own queen', 'Checkmate', 'lost anyway', 'gave up', { p: 'Immortal Game', all: true }, 'Blade Runner', 'every chess book'],
  },

  intro: {
    marquee: 'CHESS LIVES',
    land: 'which piece you are$+0.5',
    title: 'The Greedy Queen-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE GREEDY QUEEN', halo: true, bg: '#6e1a1a', char: { ...QUEEN, expr: 'smug', pose: 'hips' } },
      { label: 'THE POISONED PAWN', char: { piece: 'P', side: 'b', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE LONELY KING', char: { piece: 'K', side: 'w', expr: 'sad' } },
      { label: 'THE GOLD COIN QUEEN', char: { piece: 'Q', side: 'w', expr: 'happy' } },
      { label: 'THE LAST KNIGHT', char: { piece: 'N', side: 'b', expr: 'scared' } },
      { label: 'THE TRAPPED BISHOP', char: { piece: 'B', side: 'w', expr: 'worried' } },
      { label: 'THE CORNER ROOK', char: { piece: 'R', side: 'b', expr: 'sleep' } },
      { label: 'THE DEEP BLUE KING', char: { piece: 'K', side: 'b', expr: 'shocked' } },
      { label: 'THE OPERA BISHOP', char: { piece: 'B', side: 'b', expr: 'smug' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Greedy Queen-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'queen', x: 540, y: 1170, s: 1.1, expr: 'smug', pose: 'hips',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace', sweat: true }] }],
      overlays: [{ type: 'title', lines: ['THE GREEDY', 'QUEEN'], y: 1240, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN: the flash-forward ----------------
    { at: 'You just ate', bg: 'table', music: 'mischief', capY: 1560,
      cam: camSq('c2', 1.35, 1.45, 0, -40),
      back: B({ faces: { d8: 'happy', f8: 'happy' }, trophies: 'b' }),
      sfx: [{ at: 'rooks', name: 'pop', gain: -6 }],
    },
    { at: "You're winning", bg: 'chessworld', bgo: { mood: 'day', spot: { x: 540, y: 1760 } },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [
        { id: 'queen', x: 560, y: 1780, s: 1.3, expr: 'smug', pose: 'hips', z: 5, keys: [{ at: 'mile', fx: 'hop', dur: .35 }] },
        { id: 'wrook', x: 230, y: 1800, s: .62, rot: -84, expr: 'dead', z: 6 },
        { id: 'wrook', x: 860, y: 1810, s: .62, rot: 86, expr: 'dead', z: 6 },
        { id: 'wbishop', x: 250, y: 1620, s: .5, rot: -80, expr: 'dead', z: 1 },
      ],
      sfx: [{ at: 'mile', name: 'sparkle', gain: -6 }],
    },
    { at: 'But four moves later', bg: 'table', bgo: { glow: '#ff8a7a' }, music: 'dark', capY: 1560,
      cam: camSq('e7', 1.55, 1.65, 0, 60),
      back: B({ faces: whiteMean }),
      overlays: [{ type: 'stamp', text: 'CHECKMATE', at: 'dead', size: 150, y: 330 }],
      sfx: [{ at: 'dead', name: 'checkmate', gain: -2 }],
      shakes: [{ at: 'dead', amp: 14, dur: .35 }],
    },
    { at: "And you can't do a thing", bg: 'table', bgo: { red: .12 }, capY: 1560,
      cam: camSq('a1', 2.6, 2.9, 40, -60),
      back: B({ faces: { d8: 'shocked' }, dim: .6, focus: ['d8'], notation: false, hl: [{ sq: 'a1', col: '#ff2d4b', ring: true }] }),
      sfx: [{ at: 'thing', name: 'uhoh', gain: -6 }],
    },

    // ---------------- LONDON 1851 ----------------
    { at: 'London', bg: 'london1851', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.07 },
      overlays: [{ type: 'location', title: 'LONDON', sub: '1851', y: 170 }],
      particles: [{ kind: 'dust', n: 20 }],
    },
    { at: "You're the black queen", bg: 'table', capY: 1560,
      cam: camSq('d8', 2.3, 2.5, 0, 80),
      back: B({ faces: { d8: 'smug' }, hl: [{ sq: 'd8', col: '#ffd21f', ring: true, at: 'black queen' }], notation: false }),
      sfx: [{ at: 'queen', name: 'sparkle', gain: -8 }],
    },
    { at: 'The strongest piece', bg: 'chessworld', bgo: { mood: 'day', spot: { x: 540, y: 1770 } },
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      actors: [{ id: 'queen', x: 540, y: 1790, s: 1.35, expr: 'smug', pose: 'hips', keys: [{ at: 'strongest', fx: 'squash', dur: .3 }, { at: 'board', expr: 'happy' }] }],
      overlays: [{ type: 'poster', lines: [['STRONGEST', 'w'], ['PIECE', 'y']], at: 'strongest', y: 140 }],
      particles: [{ kind: 'sparkles', n: 14 }],
    },
    { at: 'And on move three', bg: 'table', capY: 1560,
      cam: { s0: 1.0, s1: 1.05, oy: 820 },
      back: B({ faces: { d8: 'angry' }, arrows: [{ from: 'd8', to: 'h4', col: 'r', at: 'charge', until: 'Check+0.2' }] }),
      overlays: [{ type: 'stamp', text: 'CHECK!', at: 'Check', y: 330 }],
      sfx: [{ at: 'charge', name: 'whoosh', gain: -4 }, { at: 'Check', name: 'check', gain: -3 }],
      shakes: [{ at: 'Check', amp: 10, dur: .3 }],
    },
    { at: 'The white king', bg: 'table', capY: 1560,
      cam: camSq('f1', 2.1, 2.3, -60, -40),
      back: B({ faces: { e1: 'scared', d8: 'smug' } }),
    },
    { at: 'Now he can never castle', bg: 'chessworld', bgo: { mood: 'dusk' },
      cam: { s0: 1.0, s1: 1.08, oy: 1250 },
      actors: [
        { id: 'wrook', x: 830, y: 1600, s: .8, expr: 'sad', z: 1, keys: [{ at: 'castle', x: 1250, dur: .8, ease: 'in' }] },
        { id: 'wking', x: 480, y: 1790, s: 1.3, expr: 'worried', pose: 'point', z: 5, keys: [{ at: 'never', expr: 'sad', pose: 'stand' }] },
      ],
      overlays: [{ type: 'poster', lines: [['NO MORE', 'w'], ['CASTLING', 'r']], at: 'never', y: 140 }],
      sfx: [{ at: 'castle', name: 'sad', gain: -8 }],
    },
    { at: 'You feel unstoppable', bg: 'chessworld', bgo: { mood: 'day', spot: { x: 540, y: 1770 } },
      cam: { s0: 1.1, s1: 1.25, oy: 1200 },
      actors: [{ id: 'queen', x: 540, y: 1790, s: 1.35, expr: 'happy', pose: 'armsUp', keys: [{ at: 'unstoppable', fx: 'hop', dur: .4, amp: 90 }] }],
      particles: [{ kind: 'sparkles', n: 22 }],
      sfx: [{ at: 'unstoppable', name: 'fanfare', gain: -8 }],
    },
    { at: 'But then the little pieces', bg: 'chessworld', bgo: { mood: 'dusk' },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'queen', x: 760, y: 1800, s: 1.2, expr: 'shocked', pose: 'armsUp', z: 5, sweat: true, keys: [{ at: 'chasing', x: 820, expr: 'scared', dur: .3 }, { at: 'chasing', fx: 'shiver', dur: 1.2, amp: 6 }] },
        { id: 'wknight', x: 240, y: 1640, s: .78, expr: 'angry', pose: 'point', z: 2, keys: [{ at: 'little', fx: 'hop', dur: .35 }, { at: 'start', x: 330, dur: .8 }] },
        { id: 'wpawn', x: 80, y: 1560, s: .62, expr: 'angry', z: 1, keys: [{ at: 'pieces', fx: 'hop', dur: .35 }, { at: 'start', x: 160, dur: .8 }] },
        { id: 'wpawn', x: 420, y: 1520, s: .58, expr: 'angry', z: 0, keys: [{ at: 'start', fx: 'hop', dur: .35 }, { at: 'start', x: 480, dur: .8 }] },
      ],
      sfx: [{ at: 'chasing', name: 'uhoh', gain: -6 }],
    },
    { at: 'A knight.', bg: 'table', capY: 1620,
      cam: camSq('f5', 1.8, 1.9, 0, -40),
      back: B({ faces: (id, pc) => id === 'd8' ? 'scared' : pc.c === 'w' ? 'angry' : undefined,
        arrows: [{ from: 'f3', to: 'h4', col: 'r', at: 'knight$', until: 'A pawn-0.05' }, { from: 'h4', to: 'g5', col: 'r', at: 'A pawn+0.3', until: 'Another-0.05' },
          { from: 'h5', to: 'g6', col: 'r', at: 'Another pawn$', until: 'A bishop-0.05' }, { from: 'f4', to: 'g5', col: 'r', at: 'bishop$' }] }),
    },
    { at: 'You run, and you run', bg: 'chessworld', bgo: { mood: 'dusk' },
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      actors: [{ id: 'queen', x: 250, y: 1790, s: 1.2, expr: 'scared', pose: 'armsUp', sweat: true,
        keys: [{ at: 'run', x: 830, dur: .45, ease: 'inOut' }, { at: 'run', flip: true }, { at: 'you run', x: 300, dur: .45 }, { at: 'you run', flip: false }, { at: 'run,', fx: 'tilt', dur: .4 }] }],
      sfx: [{ at: 'run', name: 'whoosh', gain: -6 }, { at: 'you run', name: 'whoosh', gain: -6 }],
    },
    { at: "And while you're running", bg: 'table', capY: 1560,
      cam: { s0: 1.0, s1: 1.06, oy: 820 },
      back: B({ faces: (id, pc) => id === 'd8' ? 'worried' : pc.c === 'w' ? 'angry' : undefined }),
      overlays: [{ type: 'label', text: 'WHITE BUILDS', at: 'builds', size: 110, y: 110, sfx: false }],
    },
    { at: 'Then you see it', bg: 'table', capY: 1620,
      cam: camSq('d4', 1.45, 1.55, 0, -30),
      back: B({ faces: { d8: 'happy' }, arrows: [{ from: 'f6', to: 'b2', col: 'y', at: 'see it', until: 'You eat' }] }),
      sfx: [{ at: 'free pawn', name: 'ding', gain: -8 }],
    },
    { at: 'A free rook', bg: 'table', capY: 1620,
      cam: camSq('e3', 1.5, 1.6, 0, -30),
      back: B({ faces: { f8: 'happy', d8: 'happy' }, arrows: [{ from: 'c5', to: 'g1', col: 'y', at: 'Your bishop', until: 'grabs' }] }),
      sfx: [{ at: 'rook', name: 'ding', gain: -8 }],
    },
    { at: 'And another rook', bg: 'table', capY: 1620,
      cam: camSq('b2', 1.9, 2.1, 0, -40),
      back: B({ faces: { d8: 'smug' }, arrows: [{ from: 'b2', to: 'a1', col: 'y', at: 'another rook', until: 'corner' }] }),
      overlays: [{ type: 'stamp', text: 'CHECK!', at: 'Check', y: 330 }],
      sfx: [{ at: 'Check', name: 'check', gain: -3 }],
      shakes: [{ at: 'Check', amp: 10, dur: .3 }],
    },
    { at: "You're up two rooks", bg: 'chessworld', bgo: { mood: 'day', spot: { x: 540, y: 1770 } },
      cam: { s0: 1.0, s1: 1.07, oy: 1300 },
      actors: [
        { id: 'queen', x: 540, y: 1790, s: 1.3, expr: 'happy', pose: 'armsUp', z: 5, keys: [{ at: 'bishop', fx: 'hop', dur: .35 }] },
        { id: 'wrook', x: 150, y: 1800, s: .62, rot: -84, expr: 'dead', z: 6, keys: [{ at: 'two rooks', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'wrook', x: 920, y: 1800, s: .62, rot: 86, expr: 'dead', z: 6, keys: [{ at: 'rooks', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'wbishop', x: 800, y: 1600, s: .5, rot: 80, expr: 'dead', z: 1, opacity: 0, keys: [{ at: 'bishop', opacity: 1, dur: .15 }] },
        { id: 'wpawn', x: 250, y: 1590, s: .45, rot: -82, expr: 'dead', z: 1 },
      ],
      overlays: [{ type: 'poster', lines: [['MATERIAL', 'w'], ['+13', 'y']], at: 'two rooks', y: 130 }],
    },
    { at: 'Nobody comes back', bg: 'chessworld', bgo: { mood: 'day' },
      cam: { s0: 1.55, s1: 1.7, ox: 540, oy: 1200, y0: -150, y1: -150 },
      actors: [{ id: 'queen', x: 540, y: 1790, s: 1.3, expr: 'smug', pose: 'hips', talk: true, keys: [{ at: 'that', talk: false }] }],
    },

    // ---------------- THE TRAP ----------------
    { at: 'But look where you are', bg: 'table', music: 'dark', capY: 1600,
      cam: camSq('a1', 2.6, 2.6, 0, -40),
      camKeys: [{ at: 'Alone', s: 1.0, x: 0, y: 0, dur: 1.0, ease: 'inOut' }],
      back: B({ faces: { d8: 'worried' }, dim: .5, focus: ['d8'], hl: [{ sq: 'a1', col: '#ff2d4b', ring: true, at: 'Alone' }] }),
      sfx: [{ at: 'Alone', name: 'whoosh_big', gain: -6 }, { at: 'corner', name: 'sad', gain: -10 }],
    },
    { at: 'White has no rooks', bg: 'table', capY: 1560,
      cam: { s0: 1.0, s1: 1.06, oy: 820 },
      back: B({ faces: (id, pc) => pc.c === 'w' ? 'angry' : id === 'd8' ? 'worried' : undefined,
        hl: [{ sq: 'f3', col: '#ffd21f', ring: true, at: 'queen' }, { sq: 'f5', col: '#ffd21f', ring: true, at: 'three' }, { sq: 'd5', col: '#ffd21f', ring: true, at: 'little' }, { sq: 'd6', col: '#ffd21f', ring: true, at: 'pieces' }] }),
      sfx: [{ at: 'queen', name: 'pop', gain: -6 }, { at: 'three', name: 'pop', gain: -6 }, { at: 'little', name: 'pop', gain: -6 }, { at: 'pieces', name: 'pop_hi', gain: -6 }],
    },
    { at: 'A knight jumps in', bg: 'table', capY: 1620,
      cam: camSq('f7', 1.9, 2.0, 0, -20),
      back: B({ faces: whiteMean, arrows: [{ from: 'f5', to: 'g7', col: 'r', at: 'knight', until: 'Check' }] }),
      overlays: [{ type: 'stamp', text: 'CHECK!', at: 'Check', y: 330 }],
      sfx: [{ at: 'Check', name: 'check', gain: -3 }],
      shakes: [{ at: 'Check', amp: 10, dur: .3 }],
    },
    { at: 'Then white gives away', bg: 'table', capY: 1620,
      cam: camSq('e6', 1.7, 1.85, 0, -20),
      back: B({ faces: (id, pc) => id === 'd1' ? 'happy' : pc.c === 'w' ? 'angry' : undefined, arrows: [{ from: 'f3', to: 'f6', col: 'r', at: 'gives', until: 'Check' }] }),
      overlays: [{ type: 'stamp', text: 'CHECK!', at: 'Check', y: 330 }],
      sfx: [{ at: 'Check', name: 'check', gain: -3 }, { at: 'own queen', name: 'uhoh', gain: -8 }],
      shakes: [{ at: 'Check', amp: 10, dur: .3 }],
    },
    { at: 'Your knight has to', bg: 'table', capY: 1620,
      cam: camSq('f7', 2.2, 2.35, 0, -20),
      back: B({ faces: { g8: 'sad', d1: 'happy' } }),
    },
    { at: 'And a tiny bishop', bg: 'table', bgo: { glow: '#ff8a7a' }, capY: 1620,
      cam: camSq('d7', 1.75, 1.9, 0, -20),
      back: B({ faces: whiteMean, arrows: [{ from: 'd6', to: 'e7', col: 'r', at: 'tiny', until: 'Checkmate' }] }),
      overlays: [{ type: 'stamp', text: 'CHECKMATE', at: 'Checkmate', size: 150, y: 330 }],
      sfx: [{ at: 'Checkmate', name: 'checkmate', gain: -1 }],
      shakes: [{ at: 'Checkmate', amp: 18, dur: .45 }],
    },
    { at: 'You ate everything', bg: 'chessworld', bgo: { mood: 'dark' },
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'queen', x: 540, y: 1790, s: 1.3, expr: 'sad', pose: 'stand', z: 5, keys: [{ at: 'lost', expr: 'grimace', tear: true }, { at: 'lost', fx: 'shake', dur: .4 }] },
        { id: 'wrook', x: 150, y: 1800, s: .62, rot: -84, expr: 'dead', z: 6 },
        { id: 'wrook', x: 920, y: 1800, s: .62, rot: 86, expr: 'dead', z: 6 },
        { id: 'wbishop', x: 800, y: 1600, s: .5, rot: 80, expr: 'dead', z: 1 },
        { id: 'wpawn', x: 250, y: 1590, s: .45, rot: -82, expr: 'dead', z: 1 },
      ],
      sfx: [{ at: 'lost anyway', name: 'sad', gain: -6 }],
    },

    // ---------------- THE TWIST + LEGACY ----------------
    { at: 'The craziest part', bg: 'divan', trans: 'whip', capY: 1720,
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'kies', x: 300, y: 1640, s: 1.1, expr: 'worried', look: .8, z: 1, keys: [{ at: 'saw it', expr: 'scared' }, { at: 'gave up', expr: 'sad', pose: 'cover' }] },
        { id: 'anders', x: 790, y: 1640, s: 1.1, expr: 'neutral', look: -.8, z: 1, keys: [{ at: 'gave up', expr: 'smug' }] },
      ],
      front: (t) => rect(-100, 1480, 1280, 700, '#6b3f22', 'stroke="#2a1a10" stroke-width="10"') + rect(-100, 1480, 1280, 28, '#8a5530')
        + g(path('M-250,0 L250,0 L300,120 L-300,120Z', '#2a1a10') + [...Array(8)].map((_, r) => [...Array(8)].map((_, c) => (r + c) % 2 ? '' : path(`M${-250 - r * 50 / 8 + c * (500 + r * 100 / 8) / 8},${r * 15} l${(500 + r * 100 / 8) / 8},0 l${100 / 64},15 l${-(500 + (r + 1) * 100 / 8) / 8},0Z`, '#f1ecd2')).join('')).join(''), 'translate(540,1500)'),
      overlays: [{ type: 'bubble', text: 'I RESIGN.', x: 360, y: 1000, at: 'gave up' }],
    },
    { at: 'They call it', bg: 'table', music: 'wonder', capY: 1560,
      cam: { s0: 1.0, s1: 1.08, oy: 820 },
      back: B({ ply: 45, faces: { d8: 'sad' }, notation: false }),
      overlays: [{ type: 'poster', lines: [['THE IMMORTAL', 'w'], ['GAME', 'y']], at: 'Immortal', y: 80, sizes: [110, 150] }],
      particles: [{ kind: 'sparkles', n: 16 }],
      sfx: [{ at: 'Immortal', name: 'reveal_hit', gain: -8 }],
    },
    { at: 'Even Blade Runner', bg: 'neon', capY: 1560,
      cam: { s0: 1.0, s1: 1.07 },
      back: (t, lt, sh) => rect(170, 480, 740, 740, '#3ff0ff', 'rx="30" opacity=".18"') + rect(200, 510, 680, 680, '#0b0620', 'rx="20" stroke="#3ff0ff" stroke-width="10"')
        + g(CB.board(t, sh, { x: 540, y: 850, size: 560, ply: 45, coords: false, notation: false, lastMove: false, faces: { d8: 'sad' } }), '', 'opacity=".92"'),
      overlays: [{ type: 'location', title: 'BLADE RUNNER', sub: '1982', y: 150 }],
    },
    { at: "And you're still stuck", bg: 'table', capY: 1520,
      cam: { s0: 1.7, s1: 1.85, ox: 762, oy: 1010, x0: -222, x1: -222, y0: -50, y1: -50 },
      camKeys: [{ at: 'every', s: 1.0, x: 0, y: 0, dur: .8 }],
      front: (t, lt, sh) => bookSvg(t, sh) + bookStacks(t, sh.R('every')),
      sfx: [{ at: 'every', name: 'whoosh', gain: -6 }],
    },
    { at: 'This game really happened', bg: 'table', music: 'dark', capY: 1560,
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => bookSvg(t, sh),
      overlays: [{ type: 'search', text: 'The Immortal Game', at: 'look up', y: 300 }],
    },
  ],
};
