// Animated chessboard for the chess format. Pure function of time, like the rest of the engine.
//
// STORY.chess = {
//   games: { immortal: '1.e4 e5 2.f4 ...' },     // PGN / SAN move lists (checked by chessrules.js)
//   game: 'immortal',                             // default game for CB.board()
//   track: [                                      // which ply the game is at, anchored to script phrases
//     { at: 'London', ply: 0 },                   // instant set
//     { at: 'charge straight out', ply: 6, step: .5 },   // play plies 1..6, one every .5 s
//     { at: 'You just ate', from: 36, ply: 38 },  // jump to ply 36, then animate to 38 (flash-forwards)
//     { at: { p: 'Check', after: 'move three' }, ply: 6 },  // 'after' picks the occurrence after a phrase
//   ],
// }
// In a shot:  back: (t, lt, sh) => CB.board(t, sh, { x: 540, y: 900, size: 960, arrows: [...], ... })
//
// CB.board options
//   x, y, size          board centre + outer size of the playing area (default 540, 900, 960)
//   game                game name (default STORY.chess.game)
//   ply                 pin a fixed ply instead of following the track
//   arrows  [{from:'d8', to:'h4', col:'r'|'y'|'g'|'b', at, until, under}]   drawn over the pieces (under:true = under them); at/until: phrase or seconds in shot
//   hl      [{sq:'a1', col:'#e8253a', at, until, pulse:true}]          square highlights
//   faces   {id: expr} or (id, piece, t) => expr                       ids = starting squares ('d8' = black queen)
//   talk    id (mouth flaps), hide [ids], big {id: scale}             scale a piece up (the hero)
//   lastMove (default true), notation (default true): move chip above the board
//   trophies 'w' | 'b': captured-material row for that side under the board
//   dim     0..1 darkens every piece except `focus` ids
//   coords  (default true) a-h / 1-8 on the frame

const CB = { games: {}, _tl: {} };
const BOARD_COL = { light: '#f1ecd2', dark: '#7a9e5a', frame: '#6b3f22', frameHi: '#8a5530', hl: '#ffd84a', ink: '#2a1a10' };
const ARROW_COL = { y: '#ffc629', r: '#ff3b4e', g: '#5fd35a', b: '#4aa8ff', w: '#ffffff' };

CB.game = name => {
  name = name || STORY.chess.game;
  if (!CB.games[name]) CB.games[name] = ChessGame(STORY.chess.games[name]);
  return CB.games[name];
};

function cbResolve(spec) {
  if (typeof spec === 'number') return spec;
  if (spec && typeof spec === 'object' && spec.after !== undefined) {
    const i = findPhrase(spec.after, 0);
    return resolveAt(spec.p, i).t + (spec.off || 0);
  }
  return resolveAt(spec, 0).t;
}

// timeline of keyframes for a game: [{t, k, anim, t1}]   (k = plies played after this key)
CB.timeline = (name) => {
  name = name || STORY.chess.game;
  if (CB._tl[name]) return CB._tl[name];
  const track = (STORY.chess.tracks && STORY.chess.tracks[name]) || (name === STORY.chess.game ? STORY.chess.track : []) || [];
  const G = CB.game(name);
  const keys = [];
  let cur = 0;
  const entries = track.map(e => ({ ...e, t: cbResolve(e.at) })).sort((a, b) => a.t - b.t);
  for (const e of entries) {
    if (e.from !== undefined) { cur = e.from; keys.push({ t: e.t, k: cur, anim: false }); }
    if (e.ply < cur || e.instant) { cur = e.ply; keys.push({ t: e.t, k: cur, anim: false }); continue; }
    const step = e.step ?? .5, dur = e.dur ?? Math.min(.42, step * .85);
    const t0 = e.t + (e.delay || 0);
    for (let k = cur + 1, i = 0; k <= e.ply; k++, i++) keys.push({ t: t0 + i * step, t1: t0 + i * step + dur, k, anim: true, sfx: e.sfx !== false });
    cur = e.ply;
  }
  if (cur > G.plies.length) throw new Error('track goes past the end of game ' + name);
  keys.sort((a, b) => a.t - b.t);
  return (CB._tl[name] = keys);
};

// -> { k: plies done, moving: {ply, q} | null, lastPly, flying: [{ply, q}] }
CB.stateAt = (t, name, pinned) => {
  if (pinned !== undefined) return { k: pinned, moving: null, flying: [] };
  const keys = CB.timeline(name);
  let kf = null;
  for (const x of keys) if (x.t <= t) kf = x;
  const flying = [];
  for (const x of keys) if (x.anim && t >= x.t1 && t < x.t1 + .75) flying.push({ k: x.k, q: (t - x.t1) / .75 });
  if (!kf) return { k: keys.length ? (keys[0].anim ? keys[0].k - 1 : keys[0].k) : 0, moving: null, flying };
  if (kf.anim && t < kf.t1) return { k: kf.k - 1, moving: { k: kf.k, q: (t - kf.t) / (kf.t1 - kf.t) }, flying };
  return { k: kf.k, moving: null, flying };
};

CB.geom = (o = {}) => {
  const size = o.size ?? 960, sq = size / 8, x0 = (o.x ?? 540) - size / 2, y0 = (o.y ?? 900) - size / 2;
  return { size, sq, x0, y0 };
};
// centre of a square in world space
CB.sq = (s, o = {}) => {
  const G = CB.geom(o), [f, r] = sqFR(s);
  const ff = o.flip ? 7 - f : f, rr = o.flip ? r : 7 - r;
  return { x: G.x0 + (ff + .5) * G.sq, y: G.y0 + (rr + .5) * G.sq };
};
// camera that centres square/point `s` on screen at zoom s0 -> s1
CB.cam = (s, z0 = 1.6, z1, o = {}, dx = 0, dy = 0) => {
  const p = typeof s === 'string' ? CB.sq(s, o) : s;
  const cx = 540 + dx, cy = 960 + dy;
  return { ox: p.x, oy: p.y, x0: cx - p.x, x1: cx - p.x, y0: cy - p.y, y1: cy - p.y, s0: z0, s1: z1 ?? z0 * 1.06 };
};

function cbTime(spec, sh, def) {
  if (spec === undefined) return def;
  if (typeof spec === 'number') return sh.t0 + spec;
  sh._cbT = sh._cbT || {};
  const key = JSON.stringify(spec);
  if (!(key in sh._cbT)) sh._cbT[key] = sh.R(spec);
  return sh._cbT[key];
}

const PIECE_VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };

function cbArrow(x1, y1, x2, y2, col, k, w = 30) {
  const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const len = Math.max(1, L * k), hl = Math.min(74, len * .6), hw = w * 1.35;
  const body = `M0,${-w / 2} L${len - hl},${-w / 2} L${len - hl},${-hw} L${len},0 L${len - hl},${hw} L${len - hl},${w / 2} L0,${w / 2} Q${-w / 2},0 0,${-w / 2}Z`;
  return g(path(body, '#1d1210', `stroke="#1d1210" stroke-width="16" stroke-linejoin="round" opacity=".9" transform="translate(4,7)"`)
    + path(body, col, `stroke="#1d1210" stroke-width="10" stroke-linejoin="round"`)
    + path(`M6,${-w / 2 + 7} L${len - hl - 4},${-w / 2 + 7}`, 'none', 'stroke="#fff" stroke-width="6" opacity=".45" stroke-linecap="round"'), `translate(${x1},${y1}) rotate(${a})`);
}

CB.board = (t, sh, o = {}) => {
  const name = o.game || STORY.chess.game, G = CB.game(name), geo = CB.geom(o), Q = geo.sq;
  const st = CB.stateAt(t, name, o.ply);
  const board = G.boards[st.k];
  const P = id => o.flip ? id : id;
  let s = '';
  // frame + squares
  const fr = Q * .42;
  s += rect(geo.x0 - fr + 10, geo.y0 - fr + 22, geo.size + fr * 2, geo.size + fr * 2, '#000', 'rx="34" opacity=".35"');
  s += rect(geo.x0 - fr, geo.y0 - fr, geo.size + fr * 2, geo.size + fr * 2, BOARD_COL.frame, `rx="34" stroke="${BOARD_COL.ink}" stroke-width="10"`);
  s += rect(geo.x0 - fr + 14, geo.y0 - fr + 14, geo.size + fr * 2 - 28, geo.size + fr * 2 - 28, 'none', `rx="24" stroke="${BOARD_COL.frameHi}" stroke-width="6"`);
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) s += rect(geo.x0 + f * Q, geo.y0 + r * Q, Q + .5, Q + .5, (f + r) % 2 ? BOARD_COL.dark : BOARD_COL.light);
  s += rect(geo.x0, geo.y0, geo.size, geo.size, 'none', `stroke="${BOARD_COL.ink}" stroke-width="8"`);
  if (o.coords !== false) for (let i = 0; i < 8; i++) {
    const fl = o.flip ? 7 - i : i;
    s += `<text x="${geo.x0 + (i + .5) * Q}" y="${geo.y0 + geo.size + fr * .72}" text-anchor="middle" font-family="Anton" font-size="${Q * .28}" fill="#f3dcb4">${FILES[fl]}</text>`;
    s += `<text x="${geo.x0 - fr * .5}" y="${geo.y0 + (i + .5) * Q + Q * .1}" text-anchor="middle" font-family="Anton" font-size="${Q * .28}" fill="#f3dcb4">${o.flip ? i + 1 : 8 - i}</text>`;
  }
  const rectOf = sqn => { const c = CB.sq(sqn, o); return [c.x - Q / 2, c.y - Q / 2]; };
  // last move highlight
  const lastK = st.moving ? st.moving.k : st.k;
  const lastPly = lastK > 0 ? G.plies[lastK - 1] : null;
  if (o.lastMove !== false && lastPly) for (const sqn of [lastPly.from, lastPly.to]) { const [x, y] = rectOf(sqn); s += rect(x, y, Q, Q, BOARD_COL.hl, 'opacity=".55"'); }
  // highlights
  for (const h of o.hl || []) {
    const a = cbTime(h.at, sh, -1e9), b = cbTime(h.until, sh, 1e9);
    if (t < a || t > b) continue;
    const [x, y] = rectOf(h.sq), k = clamp((t - a) / .2);
    const pulse = h.pulse === false ? 1 : .75 + .25 * Math.sin(t * 9);
    s += rect(x, y, Q, Q, h.col || '#e8253a', `opacity="${(.6 * k * pulse).toFixed(2)}"`);
    if (h.ring) s += circ(x + Q / 2, y + Q / 2, Q * .46, 'none', `stroke="${h.col || '#e8253a'}" stroke-width="10" opacity="${k}"`);
  }
  // king in check / mate glow
  const inChk = lastPly && lastPly.check && !st.moving ? (lastPly.c === 'w' ? 'b' : 'w') : null;
  let kingSq = null;
  if (inChk) {
    kingSq = Object.keys(board).find(x => board[x].t === 'K' && board[x].c === inChk);
    const c = CB.sq(kingSq, o);
    s += rgrad('chkG', [[0, '#ff1f3a', .95], [.55, '#ff1f3a', .6], [1, '#ff1f3a', 0]]) + circ(c.x, c.y, Q * (.62 + .06 * Math.sin(t * 10)), 'url(#chkG)');
  }
  // arrows drawn on the board under the pieces
  const arrowSvg = [];
  for (const ar of o.arrows || []) {
    const a = cbTime(ar.at, sh, sh.t0), b = cbTime(ar.until, sh, 1e9);
    if (t < a || t > b + .2) continue;
    const k = Ease.out(clamp((t - a) / (ar.dur ?? .3))), fade = 1 - clamp((t - b) / .2);
    const p1 = CB.sq(ar.from, o), p2 = CB.sq(ar.to, o);
    const svg = g(cbArrow(p1.x, p1.y, p2.x, p2.y, ARROW_COL[ar.col || 'y'] || ar.col, k, Q * .24), '', `opacity="${(fade * (ar.under ? 1 : .88)).toFixed(2)}"`);
    if (ar.under) s += svg; else arrowSvg.push(svg);
  }
  // pieces (back rank first so front pieces overlap)
  const ms = (o.pieceScale ?? 1) * Q / 400;
  const mv = st.moving ? G.plies[st.moving.k - 1] : null;
  const faceOf = (id, pc) => {
    let e = typeof o.faces === 'function' ? o.faces(id, pc, t) : (o.faces || {})[id];
    if (pc.t === 'K' && pc.c === inChk) e = lastPly.mate ? 'dead' : (e && e !== 'neutral' ? e : 'scared');
    return e || 'neutral';
  };
  const drawn = [];
  for (const [sqn, pc] of Object.entries(board)) {
    if ((o.hide || []).includes(pc.id)) continue;
    let c = CB.sq(sqn, o), rot = 0, extra = {}, lift = 0;
    if (mv && (pc.id === mv.id || (mv.rook && pc.id === mv.rook.id))) {
      const from = pc.id === mv.id ? mv.from : mv.rook.from, to = pc.id === mv.id ? mv.to : mv.rook.to;
      const a = CB.sq(from, o), b = CB.sq(to, o), q = Ease.inOut(clamp(st.moving.q));
      const hop = (pc.t === 'N' ? .9 : .45) * Q * Math.sin(q * Math.PI);
      c = { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q) }; lift = hop; extra.z = 99;
    }
    if (mv && mv.cap && pc.id === mv.cap.id && st.moving.q > .8) continue;
    const mate = lastPly && lastPly.mate && pc.t === 'K' && pc.c === inChk;
    if (mate) { const kk = o.ply === undefined ? CB.timeline(name).find(x => x.k === st.k && x.anim) : null; rot = 78 * Ease.out(clamp((t - (kk ? kk.t1 + .15 : -1e9)) / .45)); }
    drawn.push({ id: pc.id, pc, x: c.x, y: c.y + Q * .33 - lift, z: extra.z ?? c.y, rot });
  }
  for (const f of st.flying) { // captured pieces get knocked off the board
    const ply = G.plies[f.k - 1]; if (!ply.cap) continue;
    const c = CB.sq(ply.cap.sq, o), a = CB.sq(ply.from, o), dir = Math.sign((c.x - a.x) || 1);
    const q = f.q;
    drawn.push({ id: ply.cap.id, pc: { t: ply.cap.t, c: ply.cap.c }, x: c.x + dir * q * Q * 3.2, y: c.y + Q * .33 - Math.sin(q * Math.PI * .85) * Q * 2.2 + q * q * Q * 1.5, z: 1e4, rot: dir * q * 540, op: 1 - clamp((q - .6) / .4), expr: 'shocked' });
  }
  drawn.sort((a, b) => a.z - b.z);
  for (const d of drawn) {
    const big = (o.big || {})[d.id] || 1;
    const dim = o.dim && !(o.focus || []).includes(d.id) ? o.dim : 0;
    const expr = d.expr || faceOf(d.id, d.pc);
    let svg = CharSvg({ piece: d.pc.t, side: d.pc.c, mini: true, expr, t, seed: hash(d.id) % 7, x: d.x, y: d.y, s: ms * big, rot: d.rot, talk: o.talk === d.id, noBob: true, opacity: d.op, look: (o.look || {})[d.id] || 0 });
    if (dim) svg = g(svg, '', `opacity="${(1 - dim * .6).toFixed(2)}" filter="url(#cbDim)"`);
    s += svg;
  }
  if (o.dim) s = `<defs><filter id="cbDim"><feColorMatrix type="saturate" values="${1 - o.dim}"/></filter></defs>` + s;
  s += arrowSvg.join('');
  // move chip
  if (o.notation !== false && lastPly) {
    const txt = `${lastPly.no}${lastPly.c === 'w' ? '.' : '...'} ${lastPly.san}`;
    const w = 60 + txt.length * Q * .19, cy = geo.y0 - fr - Q * .55;
    s += g(rect(-w / 2 + 6, -Q * .3 + 8, w, Q * .6, '#000', 'rx="30" opacity=".35"') + rect(-w / 2, -Q * .3, w, Q * .6, lastPly.c === 'w' ? '#f7e9cc' : '#3c2e3a', `rx="30" stroke="${BOARD_COL.ink}" stroke-width="7"`)
      + `<text x="0" y="${Q * .13}" text-anchor="middle" font-family="Mont" font-weight="900" font-size="${Q * .36}" fill="${lastPly.c === 'w' ? '#2a1a10' : '#fff'}">${txt}</text>`, `translate(${o.chipX ?? (o.x ?? 540)},${o.chipY ?? cy})`);
  }
  // captured material
  if (o.trophies) {
    const side = o.trophies, caps = [];
    for (let k = 0; k < st.k; k++) { const p = G.plies[k]; if (p.cap && p.c === side) caps.push(p.cap); }
    let diff = 0; for (const pc of Object.values(board)) diff += PIECE_VAL[pc.t] * (pc.c === side ? 1 : -1);
    caps.sort((a, b) => PIECE_VAL[b.t] - PIECE_VAL[a.t]);
    const y = geo.y0 + geo.size + fr + Q * .95, step = Q * .62;
    let tr = ''; caps.forEach((c, i) => { tr += CharSvg({ piece: c.t, side: c.c, mini: true, expr: 'dead', t, x: i * step, y: 0, s: Q / 900, noBob: true, shadow: false }); });
    const wTot = Math.max(0, caps.length - 1) * step;
    s += g(tr + (diff > 0 ? `<text x="${wTot + step * .9}" y="${-Q * .22}" font-family="Anton" font-size="${Q * .62}" fill="#fff" stroke="#2a1a10" stroke-width="10" paint-order="stroke">+${diff}</text>` : ''), `translate(${(o.x ?? 540) - wTot / 2 - step * .4},${y})`);
  }
  return s;
};

// SFX: a wooden clack for every animated move, plus a capture knock
const _cuesChess = window.cues;
window.cues = cues = function () {
  const c = _cuesChess();
  if (STORY.chess) for (const name of Object.keys(STORY.chess.games)) {
    let keys; try { keys = CB.timeline(name); } catch (e) { continue; }
    const G = CB.game(name);
    for (const k of keys) if (k.anim && k.sfx) {
      const ply = G.plies[k.k - 1];
      c.sfx.push({ t: k.t + .02, name: 'lift', gain_db: -10 });
      c.sfx.push({ t: k.t1 - .02, name: ply.cap ? 'capture' : 'clack', gain_db: ply.cap ? -2 : -4 });
    }
  }
  for (const sh of SHOTS) for (const o of sh.ovs) if (o.type === 'countdown') {
    const n = o.from ?? 5;
    for (let i = 0; i < n; i++) c.sfx.push({ t: o.t0 + i, name: 'tick', gain_db: i >= n - 2 ? 0 : -3 });
    c.sfx.push({ t: o.t0 + n, name: 'boom', gain_db: -4 });
  }
  c.sfx.sort((a, b) => a.t - b.t);
  return c;
};

// ---------------------------------------------------------------------------------------------
// Backgrounds for chess stories
// ---------------------------------------------------------------------------------------------
function checkerFloor(hz, o = {}) {
  const L = o.light || '#e9e4c6', D = o.dark || '#6f9452', F = 1250, cw = 250, vx = 540 + (o.px || 0) * .2;
  let s = rect(-200, hz, W + 400, H - hz + 300, D);
  const zs = []; for (let j = 0; j < 40; j++) zs.push(1 + j * .42 + j * j * .02);
  for (let j = 0; j < zs.length - 1; j++) {
    const ya = hz + F / zs[j], yb = hz + F / zs[j + 1];
    if (ya < hz + 2) break;
    for (let c = -14; c < 14; c++) {
      if ((c + j) % 2 === 0) continue;
      const xa1 = vx + c * cw / zs[j], xa2 = vx + (c + 1) * cw / zs[j], xb1 = vx + c * cw / zs[j + 1], xb2 = vx + (c + 1) * cw / zs[j + 1];
      s += path(`M${xa1},${ya} L${xa2},${ya} L${xb2},${yb} L${xb1},${yb}Z`, L);
    }
  }
  s += rect(-200, hz - 2, W + 400, 30, '#000', 'opacity=".12"');
  s += `<defs><linearGradient id="cfFog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.fog || '#f4d9c6'}" stop-opacity=".9"/><stop offset="1" stop-color="${o.fog || '#f4d9c6'}" stop-opacity="0"/></linearGradient></defs>` + rect(-200, hz, W + 400, 260, 'url(#cfFog)');
  return s;
}

function bigPieceSilhouette(x, y, s, type, col) {
  // simple distant piece shapes on the horizon
  const base = path('M-60,0 L60,0 L48,-30 L-48,-30Z', col) + path('M-40,-30 Q-26,-90 -30,-150 L30,-150 Q26,-90 40,-30Z', col) + ell(0, -155, 44, 12, col);
  const tops = { P: circ(0, -200, 48, col), R: rect(-44, -240, 88, 90, col) + rect(-44, -262, 22, 26, col) + rect(-11, -262, 22, 26, col) + rect(22, -262, 22, 26, col),
    B: path('M-40,-160 Q-50,-230 0,-290 Q50,-230 40,-160Z', col) + circ(0, -300, 12, col), Q: circ(0, -200, 50, col) + path('M-50,-220 L-56,-290 L-20,-250 L0,-300 L20,-250 L56,-290 L50,-220Z', col),
    K: circ(0, -200, 50, col) + rect(-8, -320, 16, 80, col) + rect(-28, -300, 56, 16, col), N: path('M-40,-160 Q-50,-260 10,-300 Q70,-280 60,-220 L20,-220 Q40,-180 40,-160Z', col) };
  return g(base + (tops[type] || ''), `translate(${x},${y}) scale(${s})`);
}

BG.chessworld = (t, o = {}) => {
  const px = o.px || 0, mood = o.mood || 'day';
  const M = {
    day: { sky: [[0, '#8fb7e8'], [.6, '#f6d3c0'], [1, '#fbe6cf']], sun: '#ffb347', sil: '#b8a2c8', fog: '#fbe6cf', L: '#eeeacb', D: '#759a56' },
    dusk: { sky: [[0, '#3a2a63'], [.55, '#c05a6e'], [1, '#f4a77c']], sun: '#ffd27a', sil: '#6a3f6e', fog: '#f4a77c', L: '#e6d8b8', D: '#5f7f48' },
    dark: { sky: [[0, '#0d0b1e'], [.6, '#2a1838'], [1, '#4a2238']], sun: '#c0392b', sil: '#2a1430', fog: '#4a2238', L: '#8d8772', D: '#3c4f33' },
    red: { sky: [[0, '#3a0812'], [.6, '#8e1a22'], [1, '#e0523a']], sun: '#ffcf66', sil: '#5a0f1a', fog: '#e0523a', L: '#c9b08a', D: '#5c3a2a' },
  }[mood];
  let s = sky(M.sky);
  const hz = o.hz ?? 1020;
  s += sun(540 + px * .1, hz - 120, 300, M.sun);
  if (mood === 'dark') { const R = rng(4); for (let i = 0; i < 60; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += cloud(180 + px * .15, 360, 1, mood === 'day' ? '#fff5ea' : '#f6b8a0') + cloud(880 + px * .15, 250, .8, mood === 'day' ? '#fff5ea' : '#f6b8a0');
  const sils = o.sil ?? 'RNBKQBNR';
  for (let i = 0; i < sils.length; i++) s += bigPieceSilhouette(70 + i * 135 + px * .3, hz + 4, .7 + (i % 2) * .08, sils[i], M.sil);
  s += checkerFloor(hz, { light: M.L, dark: M.D, fog: M.fog, px });
  if (o.spot) { const sp = o.spot; s += ell(sp.x ?? 540, sp.y ?? 1700, sp.rx ?? 330, sp.ry ?? 80, '#fff6c8', `opacity="${sp.op ?? .35}"`); }
  return s;
};

// the board lying on a table, seen from above (board shots sit on this)
BG.table = (t, o = {}) => {
  let s = sky([[0, o.top || '#3a2216'], [1, o.bot || '#1f120c']]);
  for (let i = 0; i < 12; i++) s += rect(-200, i * 175 - 40, W + 400, 6, '#000', 'opacity=".14"') + rect(-200, i * 175 + 60, W + 400, 3, '#ffcf99', 'opacity=".05"');
  s += rgrad('tblL', [[0, o.glow || '#ffd9a0', .28], [1, '#000', 0]], .5, .45, .55) + rect(-200, -200, W + 400, H + 400, 'url(#tblL)');
  if (o.red) s += rect(-200, -200, W + 400, H + 400, '#c0142a', `opacity="${o.red}"`);
  return s;
};

// London, 1851: the Crystal Palace (Great Exhibition) behind Hyde Park
BG.london1851 = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#9cc6e6'], [.55, '#e7dcc8'], [1, '#f1d9b0']]);
  s += sun(840 + px * .1, 330, 150, '#f6b24a');
  s += cloud(220 + px * .15, 300, 1, '#fff7ee') + cloud(760 + px * .15, 520, .7, '#fff7ee');
  // St Paul's dome far away
  s += g(rect(-70, -120, 140, 120, '#b8aec2') + ell(0, -120, 80, 70, '#a99fb6') + rect(-10, -230, 20, 50, '#a99fb6') + circ(0, -240, 12, '#a99fb6'), `translate(${150 + px * .2},880)`);
  // Crystal Palace
  const cp = (x, y, sc) => {
    let c = rect(-520, -230, 1040, 230, '#cfe8f5', 'stroke="#5d7f96" stroke-width="6"');
    c += rect(-520, -300, 1040, 70, '#bfe0f0', 'stroke="#5d7f96" stroke-width="6"');
    for (let i = -520; i <= 520; i += 40) c += rect(i, -300, 3, 300, '#ffffff', 'opacity=".9"');
    for (const yy of [-250, -180, -110, -50]) c += rect(-520, yy, 1040, 3, '#ffffff', 'opacity=".9"');
    c += path('M-170,-300 L-170,-380 A170,150 0 0 1 170,-380 L170,-300Z', '#d8eef8', 'stroke="#5d7f96" stroke-width="6"');
    for (let i = -160; i <= 160; i += 32) c += stroke(`M${i},-300 L${i},${-380 - Math.sqrt(Math.max(0, 1 - (i / 170) ** 2)) * 150 + 6}`, '#fff', 3);
    c += stroke('M-170,-380 A170,150 0 0 1 170,-380', '#5d7f96', 6, 'fill="none"');
    for (const fx of [-440, 0, 440]) { const yy = fx === 0 ? -530 : -300; c += stroke(`M${fx},${yy} L${fx},${yy - 70}`, '#5d4a3a', 5) + path(`M${fx},${yy - 70} L${fx + 50 + Math.sin(t * 4 + fx) * 6},${yy - 58} L${fx},${yy - 44}Z`, '#d63a2f'); }
    return g(c, `translate(${x},${y}) scale(${sc})`);
  };
  s += cp(560 + px * .3, 1010, .95);
  // Hyde Park trees + lawn
  s += ground(1000, '#8dbd62', '#a3cf77');
  const R = rng(9); for (let i = 0; i < 9; i++) { const x = -40 + i * 145 + (R() - .5) * 40 + px * .5, y = 1040 + R() * 20; s += rect(x - 10, y - 60, 20, 70, '#6b4423') + circ(x, y - 110, 70 + R() * 20, i % 2 ? '#4f8a4a' : '#5f9e50') + circ(x - 30, y - 90, 50, '#4a8044'); }
  s += path(`M${380 + px * .6},1920 L${470 + px * .6},1060 L${610 + px * .6},1060 L${700 + px * .6},1920Z`, '#e8d3a6');
  for (const lx of [300, 780]) s += g(rect(-7, -260, 14, 260, '#2c2a30') + rect(-26, -300, 52, 44, '#f6d77a', 'stroke="#2c2a30" stroke-width="6"') + path('M-30,-300 L0,-330 L30,-300Z', '#2c2a30'), `translate(${lx + px * .7},1500) scale(1.3)`);
  return s;
};

// Victorian chess café interior (the "Divan")
BG.divan = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#2f4a3a');
  for (let x = -200; x < W + 200; x += 60) s += rect(x, -200, 26, 1500, '#3a5a46', 'opacity=".7"');
  s += rect(-200, 1250, W + 400, 800, '#5a341e') + rect(-200, 1250, W + 400, 22, '#8a5530');
  for (let x = -160; x < W + 200; x += 230) s += rect(x, 1300, 190, 220, '#4a2a16', 'rx="10" stroke="#7a4a2a" stroke-width="6"');
  // paintings
  for (const [x, y, w, h] of [[160, 520, 220, 280], [760, 470, 260, 200]]) s += rect(x - w / 2 - 20, y - h / 2 - 20, w + 40, h + 40, '#c9a227', 'stroke="#7a5a12" stroke-width="6"') + rect(x - w / 2, y - h / 2, w, h, '#4a5a7a') + ell(x, y + h * .2, w * .35, h * .12, '#6b8a5a') + circ(x + w * .2, y - h * .2, 24, '#f6d77a');
  // gas wall sconces
  for (const x of [320, 760]) { const gl = .22 + .05 * Math.sin(t * 5 + x); s += circ(x, 860, 120, '#ffd58a', `opacity="${gl * .6}"`) + circ(x, 860, 60, '#ffe6a8', `opacity="${gl}"`) + stroke(`M${x},960 L${x},905 M${x - 40},960 L${x + 40},960`, '#c9a227', 10) + ell(x, 870, 34, 42, '#fff4cc', 'stroke="#c9a227" stroke-width="6"') + rect(x - 22, 906, 44, 14, '#c9a227', 'rx="5"'); }
  s += particles(t, 'dust', 30, 6);
  return s;
};

// ---------------------------------------------------------------------------------------------
// Overlays: big chess stamps ("CHECK!", "CHECKMATE") and a notation card
// ---------------------------------------------------------------------------------------------
OVERLAY.stamp = function (o, t) { // {text, col, y, rot}
  const op = fadeOut(t, o.t1, .15); if (op <= 0 || t < o.t0) return '';
  const k = clamp((t - o.t0) / .22), sc = lerp(2.6, 1, Ease.out(k)) * (1 + .04 * Math.sin((t - o.t0) * 14) * (1 - clamp((t - o.t0) / .6)));
  return `<div class="stamp" style="top:${o.y ?? 330}px;color:${o.col || '#FF2D4B'};font-size:${o.size ?? 170}px;transform:translateX(-50%) rotate(${o.rot ?? -7}deg) scale(${sc.toFixed(3)});opacity:${op * clamp(k * 3)}">${o.text}</div>`;
};
OVERLAY.note = function (o, t) { // small notation card, e.g. {text:'3...Qh4+'}
  const op = fadeOut(t, o.t1); if (op <= 0 || t < o.t0) return '';
  const s = popScale(t, o.t0, .3);
  return `<div class="note" style="top:${o.y ?? 190}px;left:${o.x ?? 540}px;transform:translateX(-50%) scale(${s});opacity:${op}">${o.text}</div>`;
};
OVERLAY.badge = function (o, t) { // series pill, e.g. {text:'OPENING TRAPS', num:'#1'} (use in STORY.globalOverlays)
  if (t < o.t0 || t > o.t1) return '';
  const s = popScale(t, o.t0, .35);
  return `<div class="badge" style="top:${o.y ?? 40}px;transform:translateX(-50%) scale(${s.toFixed(3)})"><span class="bk">${o.icon || '♞'}</span>${o.text}${o.num ? `<span class="bn">${o.num}</span>` : ''}</div>`;
};
OVERLAY.countdown = function (o, t) { // {from: 5, y}: ring timer for puzzles (ticks + buzzer added to the SFX cues)
  const n = o.from ?? 5, lt = t - o.t0;
  if (lt < 0 || t > o.t1 + .3) return '';
  const left = Math.max(0, n - lt), k = left / n, num = Math.ceil(left - 1e-6);
  const col = left > n * .4 ? '#FFD21F' : '#FF2D4B';
  const R = 96, C = 2 * Math.PI * R, beat = 1 + .12 * Math.max(0, 1 - (lt % 1) / .18);
  const inner = left > 0 ? `<text x="0" y="40" text-anchor="middle" font-family="Anton" font-size="118" fill="#fff" stroke="#1d1210" stroke-width="12" paint-order="stroke">${num}</text>`
    : `<text x="0" y="30" text-anchor="middle" font-family="Anton" font-size="74" fill="#FF2D4B" stroke="#fff" stroke-width="12" paint-order="stroke">TIME!</text>`;
  return `<div style="position:absolute;left:50%;top:${o.y ?? 250}px;transform:translate(-50%,-50%) scale(${(popScale(t, o.t0, .3) * (left > 0 ? beat : 1.1)).toFixed(3)})">
    <svg width="260" height="260" viewBox="-130 -130 260 260" style="overflow:visible;filter:drop-shadow(0 10px 0 rgba(0,0,0,.4))">
    <circle r="${R + 16}" fill="#1d1210"/><circle r="${R}" fill="#3c2e3a"/>
    <circle r="${R}" fill="none" stroke="${col}" stroke-width="22" stroke-dasharray="${(C * k).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)" stroke-linecap="round"/>${inner}</svg></div>`;
};
const CHESS_CSS = `
.badge{position:absolute;left:50%;display:flex;align-items:center;gap:14px;white-space:nowrap;font-family:Anton;font-size:50px;letter-spacing:1px;color:#fff;background:#2a1a10;border:6px solid #FFD21F;border-radius:999px;padding:6px 30px 6px 18px;box-shadow:0 8px 0 rgba(0,0,0,.35);transform-origin:50% 50%}
.badge .bk{font-size:46px;color:#FFD21F}.badge .bn{color:#FFD21F}
.stamp{position:absolute;left:50%;font-family:Anton;line-height:1;white-space:nowrap;-webkit-text-stroke:16px #fff;paint-order:stroke fill;filter:drop-shadow(0 10px 0 rgba(0,0,0,.45));transform-origin:50% 50%}
.note{position:absolute;font-family:Mont;font-weight:900;font-size:64px;color:#2a1a10;background:#f7e9cc;border:8px solid #2a1a10;border-radius:999px;padding:10px 40px;white-space:nowrap;box-shadow:0 10px 0 rgba(0,0,0,.35);transform-origin:50% 50%}
`;
