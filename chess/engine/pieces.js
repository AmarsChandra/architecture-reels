// Chess piece characters, drawn in the same flat, thick-outline peg-doll style as the Worst Lives cast.
// A piece is a normal actor with `piece` set, so it gets the usual poses, expressions, fx, talk flaps
// and caption face-tracking. The head sits exactly where a human head does (0,-390).
//
//   { piece: 'Q', side: 'b', expr: 'smug', pose: 'hips', talk: true }
//   piece: P N B R Q K     side: 'w' | 'b'
//   mini: true -> simplified drawing for the small pieces on the board (no arms, cheaper)

const PIECE_PAL = {
  w: { body: '#f7e9cc', dark: '#d2bb92', ink: '#4a3424', trim: '#e3cfa6', eye: '#4a2c19' },
  b: { body: '#5a4756', dark: '#3c2e3a', ink: '#1a1016', trim: '#6e5a6b', eye: '#1a1016' },
};
const GOLD = '#f2c230', GOLD_D = '#b88a12';

function piecePal(o) { return { ...PIECE_PAL[o.side || 'w'], ...(o.pal || {}) }; }

// --- head-top pieces (in head space: head circle r=100 at 0,0)
function pieceTopBack(o, P) {
  if (o.piece !== 'N') return '';
  // mane down the back of the head
  let s = '';
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (1.08 + i * .13), x = Math.cos(a) * 92, y = Math.sin(a) * 92;
    s += circ(x - 6, y, 34, P.dark, `stroke="${P.ink}" stroke-width="6"`);
  }
  return s;
}

function pieceTop(o, P) {
  const lw = `stroke="${P.ink}" stroke-width="7" stroke-linejoin="round"`;
  switch (o.piece) {
    case 'R': { // battlements
      let s = path('M-96,-52 L-92,-128 L96,-128 L96,-52 Q0,-84 -96,-52Z', P.body, lw);
      for (const x of [-96, -26, 44]) s += rect(x, -170, 52, 50, P.body, `rx="6" ${lw}`);
      s += rect(-92, -134, 188, 20, P.dark, `rx="6" ${lw}`);
      return s;
    }
    case 'B': { // mitre with the diagonal slit
      let s = path('M-74,-58 Q-96,-150 0,-228 Q96,-150 74,-58 Q0,-86 -74,-58Z', P.body, lw);
      s += stroke('M18,-196 L-36,-112', P.ink, 10);
      s += rect(-80, -82, 160, 26, P.dark, `rx="10" ${lw}`);
      s += circ(0, -240, 18, P.body, lw);
      return s;
    }
    case 'Q': { // golden coronet
      const pts = [-80, -40, 0, 40, 80];
      let s = path('M-84,-58 L-96,-150 L-52,-98 L-24,-168 L0,-104 L24,-168 L52,-98 L96,-150 L84,-58 Q0,-84 -84,-58Z', GOLD, `stroke="${GOLD_D}" stroke-width="7" stroke-linejoin="round"`);
      for (const [x, y] of [[-96, -150], [-24, -168], [24, -168], [96, -150]]) s += circ(x, y - 4, 13, GOLD, `stroke="${GOLD_D}" stroke-width="5"`);
      s += circ(0, -78, 13, '#e8253a', 'stroke="#8e1f1b" stroke-width="4"') + circ(-50, -74, 8, '#3f8ad6') + circ(50, -74, 8, '#3f8ad6');
      return s;
    }
    case 'K': { // crown + cross
      let s = path('M-84,-58 L-92,-136 Q-46,-104 -30,-150 Q0,-118 30,-150 Q46,-104 92,-136 L84,-58 Q0,-84 -84,-58Z', GOLD, `stroke="${GOLD_D}" stroke-width="7" stroke-linejoin="round"`);
      s += rect(-11, -232, 22, 88, GOLD, `rx="5" stroke="${GOLD_D}" stroke-width="5"`) + rect(-34, -208, 68, 22, GOLD, `rx="5" stroke="${GOLD_D}" stroke-width="5"`);
      s += circ(0, -80, 12, '#e8253a', 'stroke="#8e1f1b" stroke-width="4"');
      return s;
    }
    case 'N': { // ears + forelock
      let s = '';
      for (const sd of [-1, 1]) s += g(path('M-26,0 Q-18,-80 6,-104 Q30,-70 26,0Z', P.body, lw) + path('M-12,-6 Q-8,-62 6,-80 Q18,-52 14,-6Z', '#f0a3a0', 'opacity=".8"'), `translate(${sd * 52},-70) rotate(${sd * 16})`);
      s += path('M-44,-86 Q-30,-128 6,-112 Q40,-140 52,-92 Q30,-74 0,-80 Q-24,-72 -44,-86Z', P.dark, lw);
      return s;
    }
    default: return '';
  }
}

function pieceFace(o, P) {
  const r = 100, ink = P.ink;
  let s = '';
  s += pieceTopBack(o, P);
  s += circ(0, 0, r, P.body, `stroke="${ink}" stroke-width="6"`);
  s += path(`M${-r * .55},${-r * .7} Q${-r * .2},${-r * .92} ${r * .15},${-r * .85}`, 'none', `stroke="#fff" stroke-width="9" opacity="${o.side === 'b' ? .16 : .45}" stroke-linecap="round"`);
  const knight = o.piece === 'N';
  const oo = { ...o, skin: P.body, browColor: ink };
  if (!o.noBlush && o.expr !== 'dead') s += ell(-r * .62, r * .25, 19, 13, '#f07a8a', `opacity="${o.side === 'b' ? .55 : .5}"`) + ell(r * .62, r * .25, 19, 13, '#f07a8a', `opacity="${o.side === 'b' ? .55 : .5}"`);
  let ey = eyes(oo, r).split(INK).join(ink).split('#4a2c19').join(P.eye);
  s += ey;
  if (o.piece === 'Q' && o.expr !== 'dead') { // lashes
    for (const sd of [-1, 1]) s += stroke(`M${sd * 58},-24 L${sd * 70},-34 M${sd * 62},-14 L${sd * 76},-18`, ink, 4.5);
  }
  if (knight) { // muzzle with nostrils, mouth sits on it
    s += ell(0, 52, 62, 42, P.trim, `stroke="${ink}" stroke-width="6"`);
    s += ell(-22, 40, 8, 6, ink) + ell(22, 40, 8, 6, ink);
    s += g(mouth(oo, r).split(INK).join(ink), 'translate(0,26)');
  } else {
    s += circ(0, r * .18, 7, shade(P.body, -.2));
    s += mouth(oo, r).split(INK).join(ink);
  }
  if (o.piece === 'K' && !o.noStache) s += path('M0,34 Q-30,22 -52,44 Q-26,40 0,46 Q26,40 52,44 Q30,22 0,34Z', o.side === 'b' ? '#2a1d26' : '#8a6a44');
  if (o.sweat) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${r * .95},${-r * .35}) scale(1.3)"`);
  if (o.tear) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(-44,${20 + ((o.t || 0) * 40) % 34}) scale(1.2)"`);
  s += pieceTop(o, P);
  return s;
}

function pieceBody(o, P) {
  const lw = `stroke="${P.ink}" stroke-width="7" stroke-linejoin="round"`;
  const rook = o.piece === 'R', pawn = o.piece === 'P';
  let s = '';
  // base
  s += path('M-122,-14 Q-124,-58 -104,-66 L104,-66 Q124,-58 122,-14 Q0,6 -122,-14Z', P.body, lw);
  s += path('M-104,-66 Q0,-50 104,-66', 'none', `stroke="${P.ink}" stroke-width="5" opacity=".5"`);
  s += rect(-96, -92, 192, 30, P.dark, `rx="14" ${lw}`);
  // body (concave sides; straight tower for the rook)
  const waist = pawn ? 44 : 52;
  const bodyP = rook ? 'M-88,-90 L-74,-262 L74,-262 L88,-90Z' : `M-90,-90 Q-${waist - 6},-170 -${waist},-262 L${waist},-262 Q${waist - 6},-170 90,-90Z`;
  s += path(bodyP, P.body, lw);
  s += path(rook ? 'M30,-262 L74,-262 L88,-90 L40,-90Z' : `M18,-262 L${waist},-262 Q${waist - 6},-170 90,-90 L40,-90Z`, '#000', 'opacity=".08"');
  if (rook) s += stroke('M-60,-140 L60,-140 M-66,-200 L66,-200 M-10,-140 L-10,-200 M30,-200 L30,-262 M-40,-200 L-40,-262 M20,-90 L20,-140', P.ink, 4, 'opacity=".35"');
  if (o.piece === 'Q' || o.piece === 'K') s += path(`M-24,-262 L24,-262 L40,-96 L-40,-96Z`, o.side === 'b' ? '#7a2b3a' : '#c9302c', 'opacity=".85"') + stroke('M-30,-200 L30,-200 M-36,-150 L36,-150', GOLD, 6);
  if (o.piece === 'B') s += stroke('M-46,-250 L40,-100', o.side === 'b' ? '#7a2b3a' : '#c9302c', 14, 'opacity=".8"');
  // collar ring under the head
  s += ell(0, -270, 88, 22, P.dark, lw);
  if (!o.mini) {
    const hands = handPositions({ ...o, thin: 0 });
    const shL = [-54, -236], shR = [54, -236];
    s += arm(shL, hands[0], P.body, P.body, 30).split('stroke-width="3"').join(`stroke-width="5"`) + arm(shR, hands[1], P.body, P.body, 30).split('stroke-width="3"').join(`stroke-width="5"`);
  }
  return s;
}

function PieceChar(o) {
  const P = piecePal(o);
  const HS = 1.12, headY = -390;
  const headTf = `translate(${o.headX || 0},${headY + (o.headDY || 0)}) rotate(${o.headRot || 0}) scale(${HS})`;
  let s = '';
  if (o.shadow !== false) s += ell(0, 0, 130, 20, '#000', 'opacity=".2"');
  s += pieceBody(o, P);
  s += g(pieceFace(o, P), headTf);
  return s;
}

// every actor with `piece` set is drawn as a chess piece (wheel segments included)
const _CharHuman = Char;
Char = function (o) { return o.piece ? PieceChar(o) : _CharHuman(o); };

// --- extra human wardrobe for chess history stories (Victorian players, etc.)
const _hatChess = hat;
hat = (o, r) => {
  if (o.hat === 'tophat') return rect(-r * .72, -r * 1.9, r * 1.44, r * 1.2, o.hatColor || '#1d1a22', `rx="8" stroke="#000" stroke-width="4"`) + rect(-r * .72, -r * .95, r * 1.44, r * .2, '#7a1f2a') + rect(-r * 1.15, -r * .78, r * 2.3, r * .16, o.hatColor || '#1d1a22', 'rx="8"');
  return _hatChess(o, r);
};
const _beardChess = beard;
beard = (o, r) => {
  if (o.beard === 'stache') return path(`M0,${r * .36} Q${-r * .3},${r * .22} ${-r * .6},${r * .46} Q${-r * .3},${r * .42} 0,${r * .46} Q${r * .3},${r * .42} ${r * .6},${r * .46} Q${r * .3},${r * .22} 0,${r * .36}Z`, o.hairColor || '#3b2a1e');
  if (o.beard === 'chops') return path(`M${-r * .98},${-r * .1} Q${-r * 1.0},${r * .6} ${-r * .5},${r * .72} L${-r * .55},${r * .3} Q${-r * .8},${r * .2} ${-r * .8},${-r * .1}Z M${r * .98},${-r * .1} Q${r * 1.0},${r * .6} ${r * .5},${r * .72} L${r * .55},${r * .3} Q${r * .8},${r * .2} ${r * .8},${-r * .1}Z`, o.hairColor || '#3b2a1e')
    + path(`M0,${r * .36} Q${-r * .3},${r * .22} ${-r * .55},${r * .44} Q${-r * .3},${r * .4} 0,${r * .44} Q${r * .3},${r * .4} ${r * .55},${r * .44} Q${r * .3},${r * .22} 0,${r * .36}Z`, o.hairColor || '#3b2a1e');
  return _beardChess(o, r);
};
