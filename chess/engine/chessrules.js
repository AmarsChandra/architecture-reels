// Minimal chess rules for the renderer: SAN / PGN -> ply list + board after every ply.
// Handles disambiguation, pins (a move may not leave its own king in check), castling,
// en passant and promotion. Pieces keep an id (their starting square, e.g. 'd8' = black queen)
// so the renderer can follow one piece through the whole game.
//
//   const G = ChessGame('1.e4 e5 2.f4 exf4 ...');
//   G.plies[k]  = { san, c, t, id, from, to, cap: {id, sq} | null, rook: {id, from, to} | null, promo, check, mate, no }
//   G.boards[k] = position after k plies (boards[0] = start): { 'e2': {t:'P', c:'w', id:'e2'}, ... }

const FILES = 'abcdefgh';
const sqName = (f, r) => FILES[f] + (r + 1);
const sqFR = s => [FILES.indexOf(s[0]), +s[1] - 1];

function startBoard() {
  const b = {}, back = 'RNBQKBNR';
  for (let f = 0; f < 8; f++) {
    b[sqName(f, 0)] = { t: back[f], c: 'w', id: sqName(f, 0) };
    b[sqName(f, 1)] = { t: 'P', c: 'w', id: sqName(f, 1) };
    b[sqName(f, 6)] = { t: 'P', c: 'b', id: sqName(f, 6) };
    b[sqName(f, 7)] = { t: back[f], c: 'b', id: sqName(f, 7) };
  }
  return b;
}

const DIRS = { R: [[1, 0], [-1, 0], [0, 1], [0, -1]], B: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
DIRS.Q = DIRS.R.concat(DIRS.B); DIRS.K = DIRS.Q;
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

// can the piece on `from` (type t, colour c) attack/reach `to` (ignoring pins)?
function reaches(b, from, to, t, c) {
  const [f0, r0] = sqFR(from), [f1, r1] = sqFR(to), df = f1 - f0, dr = r1 - r0;
  if (t === 'N') return KNIGHT.some(([a, q]) => a === df && q === dr);
  if (t === 'K') return Math.max(Math.abs(df), Math.abs(dr)) === 1;
  if (t === 'P') { const dir = c === 'w' ? 1 : -1; return dr === dir && Math.abs(df) === 1; } // captures only
  const ok = (t === 'R' && (df === 0 || dr === 0)) || (t === 'B' && Math.abs(df) === Math.abs(dr)) || (t === 'Q' && (df === 0 || dr === 0 || Math.abs(df) === Math.abs(dr)));
  if (!ok || (df === 0 && dr === 0)) return false;
  const sf = Math.sign(df), sr = Math.sign(dr);
  for (let f = f0 + sf, r = r0 + sr; f !== f1 || r !== r1; f += sf, r += sr) if (b[sqName(f, r)]) return false;
  return true;
}

function inCheck(b, c) {
  const k = Object.keys(b).find(s => b[s].t === 'K' && b[s].c === c);
  return Object.keys(b).some(s => b[s].c !== c && reaches(b, s, k, b[s].t, b[s].c));
}

// FEN (piece placement + side to move + move number) -> board with ids = starting squares
function fenBoard(fen) {
  const [place, side = 'w', , , , full = '1'] = fen.trim().split(/\s+/);
  const b = {};
  place.split('/').forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += +ch; continue; }
      const sq = sqName(f, 7 - i);
      b[sq] = { t: ch.toUpperCase(), c: ch === ch.toUpperCase() ? 'w' : 'b', id: sq }; f++;
    }
  });
  return { b, side, full: +full };
}

// ChessGame(pgn) from the start position, or ChessGame(pgn, fen) / ChessGame({pgn, fen}) from any position
function ChessGame(pgn, fen) {
  if (pgn && typeof pgn === 'object') { fen = pgn.fen; pgn = pgn.pgn || ''; }
  const start = fen ? fenBoard(fen) : { b: startBoard(), side: 'w', full: 1 };
  const toks = pgn.replace(/\{[^}]*\}/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').split(/\s+/)
    .filter(x => x && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(x));
  let b = start.b, ep = null;
  const boards = [b], plies = [], off = start.side === 'b' ? 1 : 0;
  toks.forEach((san, k) => {
    const c = (k + off) % 2 ? 'b' : 'w', no = start.full + Math.floor((k + off) / 2);
    const nb = { ...b };
    const clean = san.replace(/[+#!?]/g, '');
    const ply = { san, c, no, check: /[+#]/.test(san), mate: san.includes('#'), cap: null, rook: null, promo: null };
    if (/^O-O(-O)?$/.test(clean)) {
      const r = c === 'w' ? 0 : 7, long = clean === 'O-O-O';
      const kf = sqName(4, r), kt = sqName(long ? 2 : 6, r), rf = sqName(long ? 0 : 7, r), rt = sqName(long ? 3 : 5, r);
      Object.assign(ply, { t: 'K', id: b[kf].id, from: kf, to: kt, rook: { id: b[rf].id, from: rf, to: rt } });
      nb[kt] = b[kf]; nb[rt] = b[rf]; delete nb[kf]; delete nb[rf]; ep = null;
    } else {
      const m = clean.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(=?([QRBN]))?$/);
      if (!m) throw new Error(`Bad SAN "${san}" at ply ${k}`);
      const t = m[1] || 'P', to = m[5], cap = !!m[4];
      let cands = Object.keys(b).filter(s => b[s].c === c && b[s].t === t);
      if (m[2]) cands = cands.filter(s => s[0] === m[2]);
      if (m[3]) cands = cands.filter(s => s[1] === m[3]);
      cands = cands.filter(s => {
        if (t === 'P') {
          const [f0, r0] = sqFR(s), [f1, r1] = sqFR(to), dir = c === 'w' ? 1 : -1;
          if (cap) return reaches(b, s, to, 'P', c) && (b[to] || to === ep);
          if (f0 !== f1 || b[to]) return false;
          if (r1 - r0 === dir) return true;
          return r1 - r0 === 2 * dir && r0 === (c === 'w' ? 1 : 6) && !b[sqName(f0, r0 + dir)];
        }
        if (b[to] && b[to].c === c) return false;
        return reaches(b, s, to, t, c);
      });
      cands = cands.filter(s => { const tb = { ...b }; tb[to] = tb[s]; delete tb[s]; return !inCheck(tb, c); });
      if (cands.length !== 1) throw new Error(`SAN "${san}" at ply ${k} matches ${cands.length} pieces`);
      const from = cands[0];
      Object.assign(ply, { t, id: b[from].id, from, to });
      if (b[to]) ply.cap = { id: b[to].id, sq: to, t: b[to].t, c: b[to].c };
      else if (t === 'P' && cap) { const s2 = to[0] + from[1]; ply.cap = { id: b[s2].id, sq: s2, t: 'P', c: b[s2].c }; delete nb[s2]; }
      nb[to] = { ...b[from] }; delete nb[from];
      if (m[7]) { nb[to].t = m[7]; ply.promo = m[7]; }
      ep = t === 'P' && Math.abs(+to[1] - +from[1]) === 2 ? from[0] + ((+from[1] + +to[1]) / 2) : null;
    }
    const chk = inCheck(nb, c === 'w' ? 'b' : 'w');
    if (chk !== ply.check) console.log(`WARN ply ${k} ${san}: check flag ${ply.check} but position says ${chk}`);
    ply.check = chk;
    plies.push(ply); boards.push(nb); b = nb;
  });
  return { plies, boards, pgn, fen: fen || null };
}

if (typeof module !== 'undefined') module.exports = { ChessGame, startBoard, inCheck, fenBoard };
