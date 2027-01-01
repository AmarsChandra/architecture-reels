// RULES NOBODY KNOWS #1: en passant, castling with an attacked rook, and flag-fall vs a lone king.
// Rules checked against FIDE Laws: en passant only on the very next move (3.7.3); castling is illegal if the king is in check,
// crosses or lands on an attacked square (3.8.2), and nothing forbids the rook being attacked; a flag-fall is a draw if the
// opponent cannot checkmate by any legal sequence, e.g. a lone king (6.9).
// Positions: en passant from a real opening (Alekhine: 1.e4 Nf6 2.e5 d5 3.exd6 e.p.); the castling position is checked with
// python-chess (O-O legal, rook h1 attacked by the bishop on e4, king not in check).

const BD = { x: 540, y: 840, size: 940 };
const B = (o = {}) => (t, lt, sh) => CB.board(t, sh, { ...BD, ...o });
const camSq = (sq, z0, z1, dx = 0, dy = 0) => CB.cam(sq, z0, z1, BD, dx, dy);

// chess clock prop (episode-only): white's time runs out on cue
function chessClock(x, y, s, secs, t) {
  const fmt = v => `0:${String(Math.max(0, Math.ceil(v))).padStart(2, '0')}`;
  const out = secs <= 0;
  let c = rect(-300, -40, 600, 230, '#6b3f22', 'rx="30" stroke="#2a1a10" stroke-width="10"');
  c += rect(-200, -70, 60, 34, '#c9a227', 'rx="8" stroke="#2a1a10" stroke-width="6"') + rect(140, -60, 60, 24, '#c9a227', 'rx="8" stroke="#2a1a10" stroke-width="6"');
  for (const [cx, txt, red] of [[-150, fmt(secs), out], [150, '4:12', false]]) {
    c += rect(cx - 120, 10, 240, 130, red ? '#ff2d4b' : '#f7e9cc', `rx="16" stroke="#2a1a10" stroke-width="8" opacity="${red ? .6 + .4 * Math.abs(Math.sin(t * 10)) : 1}"`);
    c += `<text x="${cx}" y="102" text-anchor="middle" font-family="Anton" font-size="84" fill="#2a1a10">${txt}</text>`;
  }
  if (out) c += path('M-230,10 L-230,-60 L-180,-40 L-230,-20', '#ff2d4b', 'stroke="#2a1a10" stroke-width="5"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}

window.STORY = {
  title: 'Rules Nobody Knows #1',
  musicFlavor: 'generic',
  tail: 1.0,
  endCard: { text: 'FOLLOW', sub: 'FOR MORE CHESS SECRETS', delay: .5, dur: 1.8, tapAt: .85 },
  globalOverlays: [{ type: 'badge', text: 'RULES NOBODY KNOWS', num: '#1', icon: '♜', at: 'Three chess rules', until: 'not know$' }],
  cast: {
    wpawn: { piece: 'P', side: 'w' }, bpawn: { piece: 'P', side: 'b' }, wking: { piece: 'K', side: 'w' },
    wrook: { piece: 'R', side: 'w' }, bking: { piece: 'K', side: 'b' },
  },
  chess: {
    game: 'ep',
    games: {
      ep: '1.e4 Nf6 2.e5 d5 3.exd6',
      castle: { fen: 'r3k2r/ppp2ppp/2n5/8/4b3/6P1/PPP2P1P/RN2K2R w KQkq - 0 12', pgn: '12.O-O' },
      clock: { fen: '8/8/8/3k4/8/8/2Q5/R3K3 w - - 0 60', pgn: '' },
    },
    track: [
      { at: 'Number one', from: 3, ply: 3 },
      { at: 'jumped', ply: 4 },                  // 2...d5: jumps past the e5 pawn
      { at: 'take it', ply: 5 },                 // 3.exd6 en passant
      { at: 'But only right now', ply: 4 },      // rewind: the chance exists only now
    ],
    tracks: { castle: [{ at: 'Number two', from: 0, ply: 0 }, { at: 'Yes', ply: 1 }] },
  },
  captions: { red: ['get wrong', 'two squares', 'en passant', 'right now', 'gone forever', 'under attack', 'Yes', "doesn't care", 'hits zero', 'only has a king', 'draw'] },

  shots: [
    // ---- HOOK
    { at: 'Three chess rules', bg: 'chessworld', bgo: { mood: 'day', spot: { x: 540, y: 1760 } }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.07, oy: 1300 },
      actors: [
        { id: 'wpawn', x: 250, y: 1760, s: 1.0, expr: 'angry', pose: 'point', z: 2 },
        { id: 'bpawn', x: 800, y: 1760, s: 1.0, expr: 'shocked', flip: true, z: 2, keys: [{ at: 'wrong', fx: 'shake', dur: .4 }] },
        { id: 'wking', x: 540, y: 1640, s: .8, expr: 'worried', z: 1, keys: [{ at: 'wrong', expr: 'shocked' }] },
      ],
      overlays: [{ type: 'poster', lines: [['3 RULES', 'y'], ['YOU GET WRONG', 'w']], sizes: [150, 84], at: 0, y: 185, sfx: false }],
    },
    // ---- RULE 1: en passant
    { at: 'Number one', bg: 'table', trans: 'whip', capY: 1570,
      cam: camSq('d5', 1.12, 1.18, 0, 40),
      back: B({ faces: { e2: 'worried', d7: 'smug' }, lastMove: true, arrows: [{ from: 'd7', to: 'd5', col: 'y', at: 'jumped', until: 'yours$' }] }),
      overlays: [{ type: 'label', text: 'RULE #1', size: 120, y: 185, at: 0 }],
    },
    { at: 'You can still take it', bg: 'table', capY: 1600,
      cam: camSq('d5', 1.2, 1.26, 0, 40),
      back: B({ faces: { e2: 'happy', d7: 'shocked' }, arrows: [{ from: 'e5', to: 'd6', col: 'g', at: 0, until: 'take it$' }], hl: [{ sq: 'd6', col: '#5fd35a', at: 'as if', until: 'en passant$' }] }),
      overlays: [{ type: 'stamp', text: 'EN PASSANT', at: 'en passant', size: 130, y: 330, col: '#FFD21F' }],
      sfx: [{ at: 'en passant', name: 'reveal_hit', gain: -8 }],
    },
    { at: 'But only right now', bg: 'table', capY: 1600,
      cam: camSq('d5', 1.2, 1.26, 0, 40),
      back: B({ faces: { e2: 'worried', d7: 'smug' }, notation: false, arrows: [{ from: 'e5', to: 'd6', col: 'g', at: 0, until: 'gone' }, { from: 'e5', to: 'd6', col: 'r', at: 'gone' }] }),
      overlays: [{ type: 'stamp', text: 'NEXT MOVE ONLY', at: 'right now', size: 110, y: 330, col: '#FFD21F', until: 'gone' }, { type: 'stamp', text: 'TOO LATE', at: 'gone', size: 130, y: 330 }],
      sfx: [{ at: 'gone', name: 'sad', gain: -8 }],
    },
    // ---- RULE 2: castling with an attacked rook
    { at: 'Number two', bg: 'table', trans: 'whip', capY: 1570,
      cam: camSq('e4', 1.0, 1.06, 0, 40),
      back: B({ game: 'castle', faces: { h1: 'scared', e4: 'angry', e1: 'worried' }, lastMove: false, notation: false, arrows: [{ from: 'e4', to: 'h1', col: 'r', at: 'attack' }], hl: [{ sq: 'h1', col: '#ff2d4b', at: 'attack' }] }),
      overlays: [{ type: 'label', text: 'RULE #2', size: 120, y: 185, at: 0 }],
    },
    { at: 'Yes!', bg: 'table', capY: 1570,
      cam: camSq('e4', 1.0, 1.06, 0, 40),
      back: B({ game: 'castle', faces: { h1: 'happy', e1: 'happy', e4: 'shocked' }, notation: false, arrows: [{ from: 'e4', to: 'h1', col: 'r', at: 0, until: 'Yes$' }] }),
      overlays: [{ type: 'stamp', text: 'LEGAL!', at: 'Yes', size: 160, y: 330, col: '#5fd35a' }],
      sfx: [{ at: 'Yes', name: 'ding', gain: -6 }],
    },
    { at: "But the rook doesn't care", bg: 'chessworld', bgo: { mood: 'day' },
      cam: { s0: 1.15, s1: 1.25, oy: 1250 },
      actors: [{ id: 'wrook', x: 540, y: 1790, s: 1.3, expr: 'smug', pose: 'hips', talk: true, keys: [{ at: 'care', talk: false, fx: 'nod', dur: .5 }] }],
    },
    // ---- RULE 3: flag-fall vs a lone king
    { at: 'Number three', bg: 'table', trans: 'whip', capY: 1620,
      cam: { s0: 1.0, s1: 1.05, oy: 900 },
      back: (t, lt, sh) => CB.board(t, sh, { x: 540, y: 740, size: 740, game: 'clock', ply: 0, notation: false, faces: { d5: 'worried', e1: 'smug', c2: 'smug', a1: 'smug' } })
        + chessClock(540, 1300, .95, lerp(3, 0, clamp((t - sh.R('clock')) / (sh.R('zero') - sh.R('clock')))), t),
      overlays: [{ type: 'label', text: 'RULE #3', size: 120, y: 185, at: 0 }],
      sfx: [{ at: 'clock', name: 'tick', gain: -4 }, { at: 'hits', name: 'tick', gain: -4 }, { at: 'zero', name: 'boom', gain: -6 }],
    },
    { at: 'Not if your opponent', bg: 'table', capY: 1620,
      cam: { s0: 1.0, s1: 1.05, oy: 900 },
      back: (t, lt, sh) => CB.board(t, sh, { x: 540, y: 740, size: 740, game: 'clock', ply: 0, notation: false, faces: { d5: 'happy', e1: 'shocked', c2: 'shocked', a1: 'shocked' }, hl: [{ sq: 'd5', col: '#ffd21f', ring: true, at: 'king' }] })
        + chessClock(540, 1300, .95, 0, t),
      overlays: [{ type: 'stamp', text: 'DRAW', at: 'draw', size: 200, y: 330, col: '#FFD21F' }],
      sfx: [{ at: 'draw', name: 'reveal_hit', gain: -6 }],
    },
    // ---- OUTRO
    { at: 'Which one', bg: 'chessworld', bgo: { mood: 'day', spot: { x: 540, y: 1760 } },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'wpawn', x: 230, y: 1760, s: .95, expr: 'happy', pose: 'wave', z: 2 },
        { id: 'wrook', x: 540, y: 1800, s: 1.05, expr: 'smug', pose: 'hips', z: 3 },
        { id: 'bking', x: 850, y: 1760, s: .95, expr: 'happy', pose: 'wave', flip: true, z: 2 },
      ],
      overlays: [{ type: 'poster', lines: [['1, 2', 'w'], ['OR 3?', 'y']], sizes: [110, 150], y: 185 }],
    },
  ],
};
