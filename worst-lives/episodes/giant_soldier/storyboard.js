// THE STOLEN GIANT (the Potsdam Giants, Frederick William I of Prussia, 1730s) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).
// Tone note: the joke is the king's obsession, never the men he collected.

// =====================================================================
// Episode-specific art (Georgian London, Prussia under Frederick William I)
// =====================================================================
const GS_GOLD = '#f2c230', GS_GOLD_D = '#b88a12', PR_BLUE = '#28408a', PR_RED = '#c9302c', GS_WHITE = '#f4f1ea', GS_WHITE_D = '#c9c1b0';
const TX = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;

// ---------- hats ----------
const _hatGS = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'grenadier': { // tall Potsdam grenadier mitre: red cloth back, brass front plate with the Prussian eagle
      let s = path(`M${-r * .82},${-r * .5} L${-r * .26},${-r * 2.3} Q0,${-r * 2.5} ${r * .26},${-r * 2.3} L${r * .82},${-r * .5} Z`, PR_RED, 'stroke="#6e1a16" stroke-width="5"');
      s += path(`M${-r * .78},${-r * .52} L${-r * .24},${-r * 2.24} Q0,${-r * 2.42} ${r * .24},${-r * 2.24} L${r * .78},${-r * .52} Q0,${-r * .68} ${-r * .78},${-r * .52}Z`, GS_GOLD, `stroke="${GS_GOLD_D}" stroke-width="5"`);
      s += path(`M${-r * .5},${-r * .75} L${-r * .14},${-r * 2.0} Q0,${-r * 2.12} ${r * .14},${-r * 2.0} L${r * .5},${-r * .75}Z`, PR_RED, 'opacity=".9"');
      s += circ(0, -r * 1.35, r * .3, GS_GOLD, `stroke="${GS_GOLD_D}" stroke-width="4"`);
      s += path(`M0,${-r * 1.5} l${-r * .22},${-r * .08} l${r * .1},${r * .14} l${-r * .14},${r * .06} l${r * .2},${r * .04} l${r * .06},${r * .18} l${r * .06},${-r * .18} l${r * .2},${-r * .04} l${-r * .14},${-r * .06} l${r * .1},${-r * .14}Z`, '#1d1b22');
      s += circ(0, -r * 2.38, r * .17, GS_WHITE, `stroke="${GS_GOLD_D}" stroke-width="4"`);
      s += rect(-r * .86, -r * .64, r * 1.72, r * .18, '#1d1b22', 'rx="6"');
      return s;
    }
    case 'tricorn':
      return path(`M${-r * 1.25},${-r * .55} Q${-r * .6},${-r * .45} 0,${-r * .4} Q${r * .6},${-r * .45} ${r * 1.25},${-r * .55} Q${r * .95},${-r * 1.45} 0,${-r * 1.5} Q${-r * .95},${-r * 1.45} ${-r * 1.25},${-r * .55}Z`, o.hatCol || '#22202a', 'stroke="#0e0d12" stroke-width="5"')
        + stroke(`M${-r * 1.2},${-r * .57} Q0,${-r * .36} ${r * 1.2},${-r * .57}`, o.hatTrim || GS_GOLD, 7)
        + (o.cockade ? circ(r * .55, -r * .78, r * .16, '#1d1b22', `stroke="${GS_WHITE}" stroke-width="4"`) : '');
    case 'bonnet':
      return path(`M${-r * 1.08},${r * .05} Q${-r * 1.2},${-r * 1.25} 0,${-r * 1.25} Q${r * 1.2},${-r * 1.25} ${r * 1.08},${r * .05} Q${r * .9},${-r * .7} 0,${-r * .75} Q${-r * .9},${-r * .7} ${-r * 1.08},${r * .05}Z`, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="5"`)
        + stroke(`M${-r * .95},${-r * .5} Q0,${-r * .9} ${r * .95},${-r * .5}`, '#d8d0c0', 4);
    default: return _hatGS(o, r);
  }
};

// ---------- hair: powdered wig with a queue ----------
const _hairFGS = hairFront, _hairBGS = hairBack;
hairFront = (o, r) => {
  if (o.hair !== 'wig') return _hairFGS(o, r);
  const c = '#f2efe8', l = '#cfc8ba';
  let s = path(`M${-r * 1.0},${r * .0} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.0},${r * .0} Q${r * .6},${-r * .55} 0,${-r * .6} Q${-r * .6},${-r * .55} ${-r * 1.0},${r * .0} Z`, c, `stroke="${l}" stroke-width="4"`);
  for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) s += ell(sx * r * 1.0, r * (.05 + i * .3), r * .26, r * .15, c, `stroke="${l}" stroke-width="4"`);
  return s;
};
hairBack = (o, r) => {
  if (o.hair !== 'wig') return _hairBGS(o, r);
  return path(`M${-r * .3},${r * .3} L${-r * .2},${r * 1.3} L${r * .2},${r * 1.3} L${r * .3},${r * .3}Z`, '#f2efe8') + rect(-r * .3, r * .55, r * .6, r * .2, '#1d1b22', 'rx="6"');
};

// ---------- moustache ----------
const _beardGS = beard;
beard = (o, r) => {
  if (o.beard === 'stache') return path(`M0,${r * .3} Q${-r * .3},${r * .14} ${-r * .62},${r * .36} Q${-r * .3},${r * .44} 0,${r * .38} Q${r * .3},${r * .44} ${r * .62},${r * .36} Q${r * .3},${r * .14} 0,${r * .3}Z`, o.hairColor || '#3b2a1e');
  return _beardGS(o, r);
};

// ---------- head extras: tears, bump ----------
const _headGS = head;
head = (o) => {
  let s = _headGS(o);
  if (o.tears) { const t = o.t || 0; for (const sx of [-1, 1]) { const k = (t * 1.6 + (sx > 0 ? .5 : 0)) % 1; s += path('M0,-12 Q9,2 0,10 Q-9,2 0,-12Z', '#8fd3ff', `transform="translate(${sx * 40},${20 + k * 70}) scale(1.3)" opacity="${1 - k * .6}"`) + stroke(`M${sx * 40},${4} L${sx * 40},${20 + k * 60}`, '#8fd3ff', 6, 'opacity=".5"'); } }
  if (o.bump) s += ell(10, -96, 34, 22, '#e8906a', 'stroke="#b8603a" stroke-width="4"');
  return s;
};

// ---------- outfits: 18th-century coats ----------
OUTFITS.prussian = { robe: PR_BLUE, vest: '#f0dfa8', lapel: PR_RED, collar: GS_WHITE };
OUTFITS.livery = { robe: '#e3b23c', vest: GS_WHITE, lapel: '#b8302b', collar: GS_WHITE };
OUTFITS.frock = { robe: '#6a3f8f', vest: '#f2e6c8', lapel: GS_GOLD, collar: GS_WHITE };
OUTFITS.poorcoat = { robe: '#7a5c3e', vest: '#9b9488', collar: '#e8e0cc' };
OUTFITS.gown = { robe: '#4f8a5b', belt: GS_WHITE };
OUTFITS.shirt = { robe: '#efe6d2', belt: '#6b4423' };
const GS_COATS = ['prussian', 'livery', 'frock', 'poorcoat'];
const _bodyGS = body;
body = o => {
  const out = o.outfit, top = -300, bot = -14;
  if (![...GS_COATS, 'gown', 'shirt'].includes(out)) return _bodyGS(o);
  const def = OUTFITS[out];
  const robe = o.robe || def.robe;
  const sw = 72 * (1 - (o.thin || 0) * .22), hw = 98 * (1 - (o.thin || 0) * .22);
  let pre = '';
  if (out === 'gown') pre += path(`M${-sw},${top + 150} L${-hw * 1.4},${bot + 4} Q0,${bot + 24} ${hw * 1.4},${bot + 4} L${sw},${top + 150}Z`, shade(robe, -.08), `stroke="${shade(robe, -.3)}" stroke-width="5"`);
  let s = pre + _bodyGS({ ...o, outfit: GS_COATS.includes(out) ? 'suit' : 'tunic', robe, belt: o.belt || def.belt || robe, collar: def.collar });
  if (GS_COATS.includes(out)) {
    s += path(`M-34,${top + 4} L34,${top + 4} L38,${bot - 40} L-38,${bot - 40}Z`, def.vest, `stroke="${shade(def.vest, -.3)}" stroke-width="4"`);
    for (let i = 0; i < 5; i++) s += circ(0, top + 50 + i * 40, 6, out === 'poorcoat' ? '#5e4a36' : GS_GOLD_D);
    if (def.lapel) {
      s += path(`M-34,${top + 4} L-8,${top + 4} L-30,${top + 180} L-48,${top + 160}Z`, def.lapel) + path(`M34,${top + 4} L8,${top + 4} L30,${top + 180} L48,${top + 160}Z`, def.lapel);
      if (out === 'prussian') for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) s += stroke(`M${sd * (24 + i * 4)},${top + 36 + i * 36} L${sd * (44 + i * 3)},${top + 36 + i * 36}`, GS_GOLD, 6);
    }
    s += path(`M-26,${top - 4} Q0,${top + 36} 26,${top - 4} L16,${top + 44} Q0,${top + 60} -16,${top + 44}Z`, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="4"`); // cravat
    if (out === 'prussian' && o.belts !== false) s += stroke(`M${-sw + 6},${top + 16} L${sw - 8},${top + 230}`, GS_WHITE, 15, 'opacity=".95"');
    if (out === 'poorcoat') s += rect(-64, top + 200, 34, 30, '#9b7a52', 'stroke="#4e3a26" stroke-width="3"') + rect(34, top + 110, 30, 28, '#5e4a36', 'stroke="#3e2c1c" stroke-width="3"');
    if (o.epaulets) for (const sd of [-1, 1]) s += ell(sd * 70, top + 12, 40, 18, GS_GOLD, `stroke="${GS_GOLD_D}" stroke-width="4"`) + stroke(`M${sd * 50},${top + 26} L${sd * 52},${top + 50} M${sd * 70},${top + 28} L${sd * 72},${top + 54} M${sd * 90},${top + 26} L${sd * 92},${top + 50}`, GS_GOLD, 6);
    if (o.star) s += g(path('M0,-26 L7,-8 L26,-8 L11,4 L17,24 L0,12 L-17,24 L-11,4 L-26,-8 L-7,-8Z', '#f6efdc', `stroke="${GS_GOLD_D}" stroke-width="3"`) + circ(0, 0, 8, '#1d1b22'), `translate(-46,${top + 110})`);
  }
  if (out === 'gown') {
    s += path(`M-56,${top + 150} L56,${top + 150} L78,${bot - 4} L-78,${bot - 4}Z`, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="4"`);
    s += path(`M-40,${top + 4} Q0,${top + 40} 40,${top + 4} L30,${top + 60} Q0,${top + 76} -30,${top + 60}Z`, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="4"`);
  }
  if (o.scarf) s += path(`M-50,${top - 2} L50,${top - 2} L0,${top + 74}Z`, PR_RED, 'stroke="#7e1a16" stroke-width="5"') + path(`M-12,${top + 30} L-30,${top + 92} L-4,${top + 74}Z`, PR_RED, 'stroke="#7e1a16" stroke-width="4"');
  if (o.giftBow) s += g(path('M0,0 L-52,-30 L-52,30Z M0,0 L52,-30 L52,30Z', '#e8253a', 'stroke="#8e1f1b" stroke-width="5"') + circ(0, 0, 16, '#e8253a', 'stroke="#8e1f1b" stroke-width="5"') + rect(30, 20, 90, 54, '#f6efdc', 'stroke="#b8ad94" stroke-width="4" transform="rotate(14)"') + TX(76, 66, 30, '#3a2416', 'RUSSIA', 'transform="rotate(14)"'), `translate(0,${top + 100})`);
  return s;
};

// ---------- held props ----------
function gsLetter(s = 1) { return g(rect(-60, -40, 120, 80, '#f6efdc', 'stroke="#b8ad94" stroke-width="5"') + stroke('M-60,-40 L0,4 L60,-40', '#b8ad94', 5) + circ(0, 4, 14, PR_RED, 'stroke="#7e1a16" stroke-width="3"'), `scale(${s})`); }
function gsMusket(s = 1) { return g(rect(-8, -360, 16, 330, '#3b3f48', 'rx="6"') + path('M-4,-360 L0,-470 L4,-360Z', '#dfe6ee', 'stroke="#9aa5b1" stroke-width="3"') + path('M-14,-40 L14,-40 L22,60 L-22,60Z', '#7a4a22', 'stroke="#3a2010" stroke-width="5"'), `scale(${s})`); }
function gsStick(s = 1) { let p = rect(-10, -520, 20, 540, '#c98a3e', 'rx="6" stroke="#6b4423" stroke-width="5"'); for (let i = 0; i < 12; i++) p += stroke(`M-10,${-500 + i * 42} L${i % 3 ? 2 : 10},${-500 + i * 42}`, '#3a2416', 4); return g(p, `scale(${s})`); }
function gsBaby(s = 1, t = 0, o = {}) {
  let b = ell(0, 0, 70, 46, '#f6efdc', 'stroke="#c9c1b0" stroke-width="5"') + stroke('M-40,-20 Q0,10 40,-24', '#d8d0c0', 4);
  b += circ(-52, -18, 34, SKIN, `stroke="${shade(SKIN, -.25)}" stroke-width="4"`) + stroke('M-62,-22 Q-58,-18 -54,-22 M-46,-22 Q-42,-18 -38,-22', INK, 3.5) + ell(-60, -6, 6, 4, '#f08a8a', 'opacity=".6"');
  if (o.scarf) b += path('M-80,0 L-20,0 L-50,36Z', PR_RED, 'stroke="#7e1a16" stroke-width="4"');
  return g(b, `scale(${s}) rotate(${Math.sin(t * 2) * 3})`);
}
function gsBag(s = 1) { return g(path('M-60,0 Q-70,-80 -30,-100 L30,-100 Q70,-80 60,0Z', '#a0703f', 'stroke="#5e3517" stroke-width="6"') + stroke('M-30,-100 Q0,-140 30,-100', '#5e3517', 6) + stroke('M-36,-60 L36,-60', '#5e3517', 4, 'opacity=".5"'), `scale(${s})`); }
const _propsGS = propsSvg;
propsSvg = (o, front) => {
  let s = _propsGS(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0;
  const [hx, hy] = handPositions(o)[1];
  const [lx, ly] = handPositions(o)[0];
  if (P.includes('letter')) s += g(gsLetter(o.letterS || 1), `translate(${hx},${hy - 20}) rotate(${o.letterRot ?? -10})`);
  if (P.includes('musket')) s += g(gsMusket(1), `translate(${hx},${hy + 10}) rotate(${o.musketRot ?? 4})`);
  if (P.includes('stick')) s += g(gsStick(1), `translate(${hx},${hy + 40}) rotate(${o.stickRot ?? 0})`);
  if (P.includes('baby')) s += g(gsBaby(1, t, { scarf: o.babyScarf }), `translate(0,${-200})`);
  if (P.includes('bag')) s += g(gsBag(1.1), `translate(${lx},${ly + 90})`);
  if (P.includes('purse')) s += g(path('M-40,0 Q-50,-60 0,-66 Q50,-60 40,0 Q0,20 -40,0Z', '#7a4a22', 'stroke="#3a2010" stroke-width="5"') + stroke('M-20,-62 L20,-62', GS_GOLD, 6), `translate(${hx},${hy + 30})`);
  return s;
};

// ---------- scene pieces ----------
function georgian(x, y, s = 1, o = {}) { // brick townhouse, origin = bottom centre
  const brick = o.brick || '#a8553a', night = o.night;
  let h = rect(-160, -560, 320, 560, night ? shade(brick, -.55) : brick, `stroke="${shade(brick, -.4)}" stroke-width="6"`);
  if (!night) for (let r = 0; r < 18; r++) h += stroke(`M-160,${-30 - r * 30} L160,${-30 - r * 30}`, shade(brick, -.15), 2, 'opacity=".5"');
  const win = night ? (o.lit ? '#ffd56b' : '#22305a') : '#cfe3ec';
  for (const wy of [-500, -360]) for (const wx of [-110, -20, 70]) h += rect(wx, wy, 52, 90, win, `stroke="${GS_WHITE}" stroke-width="7"`) + stroke(`M${wx + 26},${wy} L${wx + 26},${wy + 90} M${wx},${wy + 45} L${wx + 52},${wy + 45}`, GS_WHITE, 4);
  h += rect(-50, -170, 100, 170, o.door || '#2a2a36', 'stroke="#14141c" stroke-width="5"') + path('M-56,-170 A56,56 0 0 1 56,-170Z', night ? '#22305a' : '#cfe3ec', `stroke="${GS_WHITE}" stroke-width="6"`);
  h += rect(-140, -200, 70, 90, win, `stroke="${GS_WHITE}" stroke-width="7"`) + rect(70, -200, 70, 90, win, `stroke="${GS_WHITE}" stroke-width="7"`);
  h += rect(-176, -590, 352, 34, night ? '#3a3a48' : '#e8dcc0') + rect(-150, -650, 300, 60, night ? '#1e2030' : '#4a4a5a');
  h += rect(80, -720, 50, 110, shade(brick, -.3)) + rect(-130, -700, 40, 90, shade(brick, -.3));
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function stPauls(x, y, s = 1, col = '#b9a98f') {
  return g(rect(-200, -160, 400, 160, col) + rect(-120, -300, 240, 140, col) + path('M-130,-300 Q-130,-480 0,-490 Q130,-480 130,-300Z', col) + rect(-20, -560, 40, 80, col) + circ(0, -575, 18, col)
    + rect(-280, -260, 60, 260, col) + path('M-280,-260 L-250,-330 L-220,-260Z', col) + rect(220, -260, 60, 260, col) + path('M220,-260 L250,-330 L280,-260Z', col), `translate(${x},${y}) scale(${s})`);
}
function cobbles(y0, base = '#b8a27a', stone = '#a08a62') {
  let s = rect(-200, y0, W + 400, H - y0 + 300, base);
  const R = rng(17);
  for (let r = 0; r < 14; r++) for (let i = 0; i < 9; i++) s += ell(-60 + i * 150 + (r % 2) * 75 + (R() - .5) * 20, y0 + 30 + r * 55, 52 + r * 2, 16 + r, stone, 'opacity=".75"');
  return s;
}
function checkerFloor(y, c1 = '#efe6d2', c2 = '#2f2a33') {
  let s = rect(-200, y, W + 400, H - y + 300, c1);
  const vx = 540, vy = y - 700; const ys = [y]; let step = 40; while (ys[ys.length - 1] < H + 100) { ys.push(ys[ys.length - 1] + step); step *= 1.35; }
  for (let r = 0; r < ys.length - 1; r++) for (let c = -10; c < 10; c++) { if ((r + c) % 2 === 0) continue; const xa = (yy, cc) => vx + (cc * 160) * (yy - vy) / (y + 700 - vy); const y0 = ys[r], y1 = ys[r + 1]; s += path(`M${xa(y0, c)},${y0} L${xa(y0, c + 1)},${y0} L${xa(y1, c + 1)},${y1} L${xa(y1, c)},${y1}Z`, c2, 'opacity=".85"'); }
  return s + rect(-200, y - 6, W + 400, 14, '#5e3517');
}
function tallWindow(x, y, w, h, glass = '#e9f6f8', frame = '#f4f1ea') { // round-topped window, origin = bottom centre
  return g(path(`M${-w / 2},0 L${-w / 2},${-h + w / 2} A${w / 2},${w / 2} 0 0 1 ${w / 2},${-h + w / 2} L${w / 2},0Z`, glass, `stroke="${frame}" stroke-width="18"`) + stroke(`M0,0 L0,${-h} M${-w / 2},${-h * .45} L${w / 2},${-h * .45}`, frame, 8) + path(`M${-w / 2 + 20},-20 L${-w / 2 + 20},${-h + w / 2} L${-w / 2 + 50},${-h + w / 2 - 20} L${-w / 2 + 50},-20Z`, '#fff', 'opacity=".35"'), `translate(${x},${y})`);
}
function prFlag(x, y, s, t) { // white Prussian flag with a black eagle on a pole, origin = pole base
  const w = k => Math.sin(t * 4 + k * 3) * 14 * k, fw = 260, fh = 180, top = -560;
  let f = stroke('M0,0 L0,-580', '#5e3517', 12) + circ(0, -584, 14, GS_GOLD);
  f += path(`M0,${top} Q${fw / 2},${top + w(.5) * 2} ${fw},${top + w(1)} L${fw},${top + fh + w(1)} Q${fw / 2},${top + fh + w(.5) * 2} 0,${top + fh}Z`, GS_WHITE, 'stroke="#b8b0a2" stroke-width="4"');
  f += g(path('M0,-50 l-70,-20 l30,40 l-46,14 l56,16 l30,56 l30,-56 l56,-16 l-46,-14 l30,-40Z', '#1d1b22') + circ(0, -40, 14, '#1d1b22'), `translate(${fw / 2},${top + fh / 2 + w(.5)}) scale(.8)`);
  return g(f, `translate(${x},${y}) scale(${s})`);
}
function palaceFacade(x, y, s = 1, o = {}) { // Potsdam-style baroque palace, origin = bottom centre
  const wall = o.night ? '#6a6a7a' : '#f0d79a', trim = o.night ? '#8a8aa0' : GS_WHITE;
  let p = rect(-700, -420, 1400, 420, wall, `stroke="${shade(wall, -.3)}" stroke-width="6"`);
  p += rect(-220, -560, 440, 560, wall, `stroke="${shade(wall, -.3)}" stroke-width="6"`) + path('M-250,-560 L0,-700 L250,-560Z', trim, `stroke="${shade(trim, -.3)}" stroke-width="6"`);
  p += rect(-720, -440, 1440, 30, trim) + rect(-240, -580, 480, 26, trim);
  for (let i = -6; i <= 6; i++) { const wx = i * 105; if (Math.abs(wx) < 200) continue; p += rect(wx - 30, -350, 60, 120, o.night ? '#22305a' : '#9fc6d8', `stroke="${trim}" stroke-width="6"`) + rect(wx - 30, -180, 60, 120, o.night ? '#22305a' : '#9fc6d8', `stroke="${trim}" stroke-width="6"`); }
  for (const cx of [-160, -60, 60, 160]) p += rect(cx - 18, -540, 36, 540, trim, `stroke="${shade(trim, -.2)}" stroke-width="4"`);
  p += path('M-70,0 L-70,-200 Q0,-280 70,-200 L70,0Z', '#5e3517', 'stroke="#2a1a10" stroke-width="5"');
  p += path('M-140,-700 Q0,-860 140,-700Z', o.night ? '#3a4466' : '#5f8a8a', 'stroke="#2a4a4a" stroke-width="6"') + circ(0, -870, 16, GS_GOLD);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function waves(y, t, col = '#2f6fa8', col2 = '#4a8cc2') { let s = rect(-200, y, W + 400, H - y + 300, col); for (let r = 0; r < 4; r++) { let d = `M-200,${y + r * 90}`; for (let i = 0; i <= 14; i++) d += ` q45,${-30 + Math.sin(t * 2 + i + r) * 8} 90,0`; s += stroke(d, r % 2 ? col2 : '#cfe6f6', 8, `opacity="${.8 - r * .15}" transform="translate(${(t * 40 * (r % 2 ? 1 : -1)) % 90},0)"`); } return s; }
function ship(x, y, s = 1, t = 0, o = {}) {
  const bob = Math.sin(t * 1.6) * 10, rk = Math.sin(t * 1.3) * 2.5, sail = '#f4efe4', sd = shade(sail, -.3);
  let p = path('M-380,-60 L380,-60 Q360,60 250,90 L-260,90 Q-360,60 -380,-60Z', '#7a4a22', 'stroke="#3a2010" stroke-width="8"') + rect(-370, -70, 740, 24, '#5e3517') + stroke('M-330,0 L330,0', '#5e3517', 6);
  for (let i = -3; i <= 3; i++) p += circ(i * 85, 30, 14, '#2a1a10');
  p += path('M260,-60 L460,-120 L470,-104 L290,-40Z', '#5e3517');
  for (const [mx, h, w] of [[-130, 520, 170], [120, 600, 190]]) {
    p += rect(mx - 10, -60 - h, 20, h, '#5e3517');
    p += path(`M${mx - w},${-h + 40} Q${mx},${-h + 70} ${mx + w},${-h + 40} Q${mx + w + 30},${-h / 2} ${mx + w},${-200} Q${mx},${-170} ${mx - w},${-200} Q${mx - w + 30},${-h / 2} ${mx - w},${-h + 40}Z`, sail, `stroke="${sd}" stroke-width="6"`);
  }
  p += path(`M120,-660 L${250 + Math.sin(t * 6) * 8},-630 L120,-600Z`, '#1d1b22') + path(`M120,-655 L${235 + Math.sin(t * 6) * 8},-630 L120,-605Z`, GS_WHITE, 'opacity=".9"');
  return g(p, `translate(${x},${y + bob}) rotate(${rk}) scale(${o.flip ? -s : s},${s})`);
}
function carriage(x, y, s = 1, t = 0, o = {}) { // horse + coach facing right, origin = ground under coach centre
  const spin = (o.moving ? t * 300 : 0), trot = o.moving ? Math.sin(t * 14) * 14 : 0;
  const wheel = (wx, r) => g(circ(0, 0, r, 'none', 'stroke="#3a2010" stroke-width="12"') + [0, 45, 90, 135].map(a => stroke(`M${-r},0 L${r},0`, '#5e3517', 6, `transform="rotate(${a})"`)).join('') + circ(0, 0, 14, GS_GOLD), `translate(${wx},${-r}) rotate(${spin})`);
  let c = '';
  // horse
  const hx = 420;
  c += g(ell(0, -230, 150, 70, '#7a4a2a', 'stroke="#3e2414" stroke-width="6"')
    + rect(-110 - trot / 2, -190, 26, 190, '#6a3e22', 'rx="10"') + rect(-60 + trot / 2, -190, 26, 190, '#6a3e22', 'rx="10"') + rect(70 - trot / 2, -190, 26, 190, '#6a3e22', 'rx="10"') + rect(115 + trot / 2, -190, 26, 190, '#6a3e22', 'rx="10"')
    + path('M90,-270 L170,-400 L230,-380 L160,-240Z', '#7a4a2a', 'stroke="#3e2414" stroke-width="6"') + ell(215, -385, 70, 34, '#7a4a2a', 'stroke="#3e2414" stroke-width="6" transform="rotate(25 215 -385)"')
    + path('M150,-400 L170,-450 L185,-398Z', '#5a3420') + circ(215, -400, 8, '#1d1b22') + path('M100,-280 Q120,-380 165,-420 L150,-380 Q130,-320 120,-270Z', '#2a1a10')
    + path(`M-150,-240 Q-210,-200 -190,-120 Q-170,-190 -140,-220Z`, '#2a1a10') + stroke('M-30,-260 L-40,-200 L80,-200 L90,-270', '#b8302b', 10), `translate(${hx},0)`);
  c += stroke('M180,-200 L330,-220', '#5e3517', 10);
  // coach
  c += path('M-220,-150 L200,-150 L230,-420 Q0,-460 -250,-420Z', '#8e1f2e', 'stroke="#4a0f18" stroke-width="8"');
  c += rect(-240, -440, 480, 26, '#2a1a10', 'rx="10"') + stroke('M-210,-170 L190,-170', GS_GOLD, 8) + stroke('M-235,-410 L225,-410', GS_GOLD, 6);
  c += rect(-150, -380, 170, 150, '#f6e7b8', 'stroke="#c9a227" stroke-width="8" rx="10"');
  c += circ(110, -290, 40, GS_GOLD, `stroke="${GS_GOLD_D}" stroke-width="5"`);
  c += wheel(-150, 110) + wheel(130, 90);
  return g(c, `translate(${x},${y}) scale(${o.flip ? -s : s},${s})`);
}
function chair(x, y, s = 1) { return g(rect(-90, -200, 180, 28, '#8a5a2b', 'stroke="#4a2d1a" stroke-width="6" rx="6"') + rect(-80, -172, 22, 172, '#6b4423') + rect(58, -172, 22, 172, '#6b4423') + rect(-90, -420, 24, 230, '#6b4423') + rect(-90, -420, 120, 24, '#6b4423') + rect(-86, -360, 90, 18, '#8a5a2b'), `translate(${x},${y}) scale(${s})`); }
function canopyBed(x, y, s = 1, o = {}) { // back half (posts, curtains, pillow); front blanket drawn with bedFront
  let b = rect(-330, -900, 24, 900, '#4a2d1a') + rect(306, -900, 24, 900, '#4a2d1a');
  b += path('M-360,-920 L360,-920 L360,-820 Q0,-760 -360,-820Z', '#b8302b', 'stroke="#6e1a16" stroke-width="7"') + stroke('M-350,-900 L350,-900', GS_GOLD, 8);
  b += path('M-330,-820 Q-250,-500 -300,-260 L-200,-260 Q-220,-560 -230,-800Z', '#b8302b', 'stroke="#6e1a16" stroke-width="6"') + path('M330,-820 Q250,-500 300,-260 L200,-260 Q220,-560 230,-800Z', '#b8302b', 'stroke="#6e1a16" stroke-width="6"');
  b += rect(-300, -560, 600, 300, '#6b4423', 'stroke="#3a2010" stroke-width="6" rx="20"') + ell(0, -300, 220, 60, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="5"`);
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function bedFront(x, y, s = 1, col = '#c9302c') {
  return g(path('M-320,-280 Q-200,-330 0,-320 Q200,-330 320,-280 L330,0 L-330,0Z', col, `stroke="${shade(col, -.35)}" stroke-width="7"`) + stroke('M-320,-250 Q0,-290 320,-250', GS_WHITE, 18) + rect(-340, -40, 680, 40, '#4a2d1a'), `translate(${x},${y}) scale(${s})`);
}
function giantRows(t, o = {}) { // ranks of grenadiers seen from the front
  let s = ''; const rows = o.rows || 3, per = o.per || 6, march = o.march;
  for (let r = rows - 1; r >= 0; r--) {
    const sc = (o.s ?? .55) * (1 + r * -.18), y = (o.y ?? 1500) - r * (o.gap ?? 150);
    for (let i = 0; i < per; i++) {
      const x = (o.x0 ?? 90) + (i + (r % 2) * .5) * (o.dx ?? 180) + (march ? ((t * 160) % 180) : 0);
      const hop = march ? -Math.abs(Math.sin(t * 6 + i * .3)) * 16 : 0;
      s += CharSvg({ ...GIANT, x, y: y + hop, s: sc, t, seed: i + r * 7, expr: o.expr || ['neutral', 'worried', 'neutral', 'sad'][(i + r) % 4], props: ['musket'], pose: 'stand', hairColor: ['#3b2a1e', '#6b4423', '#1f1a1c', '#c9a46a'][(i * 3 + r) % 4] });
    }
  }
  return s;
}
function grassFront(y, t, col = '#4f8a3a', col2 = '#6aae52') {
  let s = rect(-200, y + 60, W + 400, H, col);
  for (let i = 0; i < 40; i++) { const x = -100 + i * 32, h = 140 + ((i * 37) % 60), sway = Math.sin(t * 2 + i) * 10; s += path(`M${x - 18},${y + 80} Q${x + sway},${y - h * .5} ${x + sway * 2},${y - h + 80} Q${x + 6},${y} ${x + 18},${y + 80}Z`, i % 2 ? col : col2); }
  return s;
}
function smoke(x, y, s, t, ph = 0) { const k = (t * .4 + ph) % 1; return g([[-60, 0, 70], [10, -30, 90], [80, 10, 60], [20, 40, 70]].map(([a, b, r]) => circ(a, b, r, '#e8e2d6', `opacity="${.85 - k * .5}"`)).join(''), `translate(${x + k * 80},${y - k * 40}) scale(${s * (1 + k * .5)})`); }
function whizz(t, y, ph, dir = 1) { const k = ((t * 2.2 + ph) % 1); const x = dir > 0 ? lerp(-200, 1300, k) : lerp(1300, -200, k); return stroke(`M${x},${y} L${x - dir * 160},${y}`, '#fff6c8', 6, 'opacity=".8"') + circ(x, y, 9, '#3a3644'); }
function bigLetter(x, y, s, t1, t2) { // unfolded letter, origin centre
  let l = rect(-300, -220, 600, 440, '#f6efdc', 'stroke="#b8ad94" stroke-width="8"') + stroke('M-300,-70 L300,-70 M-300,80 L300,80', '#e2d6b8', 4);
  l += TX(0, -50, 100, '#3a2416', t1) + TX(0, 120, 130, '#c9302c', t2);
  l += circ(230, 170, 34, PR_RED, 'stroke="#7e1a16" stroke-width="5"');
  return g(l, `translate(${x},${y}) scale(${s})`);
}
function qmarks(t, n = 5, seed = 3) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const x = 140 + R() * 800, y = 280 + R() * 500, ph = R() * 6; s += TX(x, y + Math.sin(t * 2 + ph) * 20, 100 + R() * 60, '#fff6c8', '?', `opacity=".8" transform="rotate(${Math.sin(t + ph) * 12} ${x} ${y})"`); }
  return s;
}
function roast(x, y, s = 1) { return g(ell(0, 0, 160, 40, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="6"`) + ell(0, -40, 110, 60, '#b8602a', 'stroke="#6e3418" stroke-width="6"') + ell(-30, -62, 40, 16, '#e08a4a', 'opacity=".7"') + stroke('M90,-60 L150,-110', '#f4ecd8', 18) + circ(155, -115, 14, '#f4ecd8'), `translate(${x},${y}) scale(${s})`); }
function bush(x, y, s = 1) { return g(circ(-70, -60, 80, '#3f7a3a', 'stroke="#24502a" stroke-width="6"') + circ(60, -60, 80, '#3f7a3a', 'stroke="#24502a" stroke-width="6"') + circ(0, -110, 90, '#4a8a44', 'stroke="#24502a" stroke-width="6"'), `translate(${x},${y}) scale(${s})`); }

// ---------- backgrounds ----------
BG.london = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#f2c98a'], [.55, '#f6e0b0'], [1, '#f3ead2']]);
  s += sun(820 + px * .1, 360, 130, '#fff0b8') + cloud(240 + px * .15, 320, 1, '#fff8ea') + cloud(900 + px * .15, 520, .7, '#fff8ea');
  s += stPauls(540 + px * .2, 1020, 1.0);
  s += rect(-200, 960, W + 400, 80, '#c9b08a', 'opacity=".6"');
  s += georgian(120 + px * .5, 1200, .95, { brick: '#a8553a' }) + georgian(960 + px * .5, 1200, .95, { brick: '#8e4a36', door: '#2e5a3a' });
  s += cobbles(1190);
  return s;
};
BG.mansion = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#e8dcc0');
  for (let r = 0; r < 26; r++) s += stroke(`M-200,${r * 80} L1280,${r * 80}`, '#d6c8a6', 4);
  s += rect(250, 300, 580, 80, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="6"`) + path('M230,300 L540,130 L850,300Z', GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="6"`);
  for (const cx of [300, 780]) s += rect(cx - 40, 380, 80, 1060, GS_WHITE, `stroke="${GS_WHITE_D}" stroke-width="6"`) + stroke(`M${cx - 15},400 L${cx - 15},1420 M${cx + 15},400 L${cx + 15},1420`, GS_WHITE_D, 4);
  s += rect(380, 560, 320, 880, '#1f2a22', 'stroke="#0e140f" stroke-width="10"') + rect(400, 600, 130, 360, '#26342a', 'stroke="#0e140f" stroke-width="5"') + rect(550, 600, 130, 360, '#26342a', 'stroke="#0e140f" stroke-width="5"');
  s += path('M380,560 A160,160 0 0 1 700,560Z', '#cfe3ec', `stroke="${GS_WHITE}" stroke-width="10"`) + circ(540, 1000, 26, 'none', `stroke="${GS_GOLD}" stroke-width="9"`);
  s += rect(-200, 1440, W + 400, 50, '#cfc6b4', 'stroke="#a89f8c" stroke-width="5"') + rect(-200, 1490, W + 400, 50, '#bdb4a2');
  s += cobbles(1540, '#a8987a', '#968668');
  return s;
};
BG.dock = (t, o = {}) => {
  let s = sky([[0, '#8fb8d8'], [.6, '#d6e6ee'], [1, '#f3ead2']]);
  s += cloud(200, 300, 1, '#ffffff') + cloud(840, 460, .8, '#ffffff');
  s += waves(1150, t);
  if (o.ship) s += ship(o.ship.x ?? 600, o.ship.y ?? 1180, o.ship.s ?? 1, t, o.ship);
  s += rect(-200, 1500, W + 400, 600, '#8a5a2b');
  for (let i = 0; i < 12; i++) s += stroke(`M${-200 + i * 120},1500 L${-200 + i * 120},2000`, '#5e3517', 5);
  s += rect(-200, 1490, W + 400, 24, '#6b4423');
  return s;
};
BG.hold = (t, o = {}) => {
  const rk = Math.sin(t * 1.4) * (o.rock ?? 2.5);
  let s = rect(-400, -400, W + 800, H + 800, '#4a2d1a');
  for (let i = 0; i < 24; i++) s += rect(-400, -400 + i * 110, W + 800, 104, i % 2 ? '#5e3a22' : '#553420', 'stroke="#2a180c" stroke-width="5"');
  for (const bx of [-60, 540, 1140]) s += rect(bx - 40, -400, 80, H + 800, '#3a2416');
  s += rect(-400, 360, W + 800, 90, '#3a2416');
  s += stroke('M780,450 L780,560', '#2a1a10', 5) + rect(750, 560, 60, 90, '#f2c230', 'opacity=".9" stroke="#3a2416" stroke-width="6"') + circ(780, 605, 160, '#ffcc66', `opacity="${.14 + .04 * Math.sin(t * 6)}"`);
  s += rect(-400, 1520, W + 800, 800, '#3a2416');
  for (let i = 0; i < 10; i++) s += stroke(`M${-200 + i * 160},1520 L${-200 + i * 160},2200`, '#2a180c', 5);
  return g(s, `rotate(${rk} 540 960)`);
};
BG.hall = (t, o = {}) => {
  const wall = o.night ? '#2c3e6e' : '#a9d1d8';
  let s = rect(-200, -200, W + 400, H + 400, wall);
  s += rect(-200, 60, W + 400, 30, GS_WHITE, 'opacity=".9"');
  for (const wx of [200, 880]) s += tallWindow(wx, 1180, 200, 900, o.night ? '#22305a' : '#f2fbfc');
  for (const cx of [20, 540, 1060]) s += rect(cx - 34, 90, 68, 1220, shade(wall, .25), `stroke="${shade(wall, -.15)}" stroke-width="5"`) + rect(cx - 46, 90, 92, 40, GS_WHITE) + rect(cx - 46, 1270, 92, 40, GS_WHITE);
  if (o.portrait) s += g(rect(-110, -150, 220, 300, GS_GOLD, `stroke="${GS_GOLD_D}" stroke-width="10"`) + rect(-90, -130, 180, 260, '#3a3a52') + CharSvg({ ...KING, x: 0, y: 130, s: .36, t: 0, shadow: false, blink: false }), `translate(540,620) scale(${o.portrait})`);
  s += rect(-200, 1200, W + 400, 110, shade(wall, .3), `stroke="${shade(wall, -.15)}" stroke-width="5"`);
  s += checkerFloor(1310);
  if (o.night) s += rect(-200, -200, W + 400, H + 400, '#0a0f2a', 'opacity=".3"');
  return s;
};
BG.parade = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#7fb8e0'], [.6, '#cfe6ef'], [1, '#f6ecd0']]);
  s += sun(860 + px * .1, 260, 120, '#fff0b8', { rays: true, t, rayCol: '#fff6c8', rayOp: .1 }) + cloud(220 + px * .15, 300, 1, '#ffffff');
  s += palaceFacade(540 + px * .3, 1080, .75);
  if (o.flags !== false) s += prFlag(70 + px * .4, 1120, .8, t) + prFlag(820 + px * .4, 1120, .8, t);
  s += ground(1080, '#e3cf9a', '#d6bf86');
  for (let i = 0; i < 8; i++) s += ell(100 + i * 140, 1300 + (i % 3) * 150, 60, 10, '#c9b07a', 'opacity=".5"');
  return s;
};
BG.bedroom = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#2a3466');
  for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) s += path(`M${i * 110 - 60},${j * 100 + 50} l14,-24 l14,24 l-14,24Z`, '#3a4680', 'opacity=".55"');
  s += tallWindow(540, 900, 260, 620, '#1a2550');
  s += moon(600, 520, 60);
  s += checkerFloor(1250, '#3a3a5a', '#1c1c30');
  s += rect(-200, -200, W + 400, H + 400, '#0a0f2a', 'opacity=".2"');
  return s;
};
BG.nighttown = (t, o = {}) => {
  let s = sky([[0, '#0f1734'], [.6, '#26305a'], [1, '#3e3a5e']]);
  s += moon(820, 300, 90);
  const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += georgian(100, 1200, .9, { night: true, lit: true, brick: '#8e4a36' }) + georgian(980, 1200, .9, { night: true, brick: '#a8553a' });
  s += georgian(540, 1150, .6, { night: true, lit: true, brick: '#8e4a36' });
  s += cobbles(1190, '#4a4450', '#3a3440');
  return s;
};
BG.cottage = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#efe2c4');
  for (const bx of [80, 1000]) s += rect(bx - 22, -200, 44, 1600, '#6b4423');
  s += rect(-200, 180, W + 400, 40, '#6b4423') + stroke('M80,600 L360,220 M1000,600 L720,220', '#6b4423', 30);
  s += rect(220, 520, 260, 320, '#9fc6d8', 'stroke="#6b4423" stroke-width="16"') + stroke('M350,520 L350,840 M220,680 L480,680', '#6b4423', 10);
  if (o.dusk) s += rect(220, 520, 260, 320, '#f6a86a', 'opacity=".5"');
  s += rect(660, 560, 280, 780, o.doorOpen ? '#2a1a10' : '#7a4a22', 'stroke="#3a2010" stroke-width="12"');
  if (!o.doorOpen) s += stroke('M800,560 L800,1340 M660,800 L940,800 M660,1100 L940,1100', '#5e3517', 8) + circ(900, 960, 14, GS_GOLD);
  s += rect(-200, 1330, W + 400, 700, '#8a5a2b');
  for (let i = 0; i < 9; i++) s += stroke(`M${-200 + i * 170},1330 L${-200 + i * 170},2000`, '#6b4423', 6);
  return s;
};
BG.battle = (t, o = {}) => {
  let s = sky([[0, '#5a2a4a'], [.45, '#e8664a'], [1, '#f6c27a']]);
  s += sun(540, 900, 230, '#ffdf8a') + rect(-200, 860, W + 400, 20, '#f6c27a', 'opacity=".4"');
  s += path('M-200,1000 Q200,880 560,980 Q860,1050 1280,930 L1280,1300 L-200,1300Z', '#6a5a3a');
  s += smoke(160, 960, 1.2, t, 0) + smoke(780, 940, 1.4, t, .5) + smoke(460, 1000, 1, t, .25);
  s += ground(1060, '#5a8a3a', '#6a9a46');
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const POOR = { outfit: 'poorcoat', hair: 'short', hairColor: '#6b4423' };
const FOOTMAN = { outfit: 'livery', hair: 'short', hairColor: '#6b4423' };
const GIANT = { outfit: 'prussian', hair: 'short', hairColor: '#6b4423', hat: 'grenadier' };
const KING = { outfit: 'prussian', hair: 'wig', hat: 'tricorn', epaulets: true, star: true, belts: false, cockade: true };
const BIG = 1.5;    // the hero's scale next to normal people at 1.0

window.STORY = {
  title: 'The Stolen Giant',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: GIANT,
    poor: POOR,
    footman: FOOTMAN,
    rich: { outfit: 'frock', hair: 'wig', hat: 'tricorn' },
    king: KING,
    newking: { outfit: 'prussian', hair: 'wig', hairColor: '#f2efe8', hat: 'tricorn', epaulets: true, belts: false, robe: '#2e4c9a' },
    russian: { ...GIANT, hairColor: '#e0c060', beard: 'stache', giftBow: true },
    officer: { outfit: 'prussian', hair: 'short', hairColor: '#3b2a1e', hat: 'tricorn', beard: 'stache', belts: false },
    soldier: { outfit: 'prussian', hair: 'short', hairColor: '#1f1a1c', hat: 'tricorn', hatTrim: GS_WHITE },
    wife: { outfit: 'gown', hair: 'bob', hairColor: '#c9a46a', hat: 'bonnet' },
    boy: { outfit: 'shirt', hair: 'short', hairColor: '#6b4423', scarf: true },
    shop: { outfit: 'tunic', hair: 'short', hairColor: '#3b2a1e', hat: 'cap', capColor: '#5a4a3a', robe: '#7a5c3e' },
    lady: { outfit: 'gown', hair: 'updo', robe: '#c96a8a' },
  },
  captions: {
    skip: ['The Stolen Giant'],
    red: ['you have to live one', 'so cooked', 'only tall ones', 'never go home', 'seven feet', 'look tall', 'delivery', 'You were', 'Mine', 'thousands', 'gift from Russia',
      'his bedroom', 'seven foot man', 'a wife', 'crying', 'red scarf', 'tell you why', 'too expensive', 'real war', "You can't duck", 'army too', 'Potsdam Giants'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Stolen Giant-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE STOLEN GIANT', halo: true, bg: '#6e1a1a', char: { ...GIANT, expr: 'worried' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pose: 'hold', props: ['bowl'] } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', pose: 'armsUp' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE POOP SPY', char: { ...KING, hat: 'cap', star: false, epaulets: false, hair: 'short', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Stolen Giant-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1580,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1200, s: 1.12, expr: 'worried', pose: 'stand', props: ['musket'],
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE STOLEN', 'GIANT'], y: 1250, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'A king is collecting', bg: 'parade', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [
        { id: 'hero', x: 250, y: 1640, s: 1.15, expr: 'worried', props: ['musket'] },
        { id: 'russian', x: 540, y: 1640, s: 1.15, expr: 'neutral', props: ['musket'], giftBow: false },
        { id: 'soldier', ...GIANT, x: 830, y: 1640, s: 1.15, expr: 'sad', props: ['musket'], hairColor: '#1f1a1c' },
        { id: 'king', x: 1250, y: 1800, s: .78, expr: 'smug', pose: 'point', z: 5,
          keys: [{ at: 0.1, x: 760, dur: 1.2, ease: 'out' }, { at: 'tall ones', expr: 'happy' }, { at: 'tall ones', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'tall ones', name: 'pop_hi', gain: -6 }],
    },
    { at: 'And they never go home', bg: 'hall', bgo: { night: true },
      cam: { s0: 1.05, s1: 1.14, oy: 1100 },
      actors: [{ id: 'hero', x: 680, y: 1800, s: BIG, expr: 'sad', look: -1, lookY: -1 }],
      sfx: [{ at: 'home', name: 'sad', gain: -8 }],
    },
    { at: 'So what does he want', bg: 'hall', bgo: { portrait: 1.7 },
      cam: { s0: 1.15, s1: 1.3, oy: 620 },
      front: (t) => qmarks(t, 5, 4),
      sfx: [{ at: 'want', name: 'uhoh', gain: -8 }],
    },

    // ---------------- LONDON ----------------
    { at: 'London', bg: 'london', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'poor', x: 540, y: 1800, s: BIG, expr: 'neutral' },
        { id: 'lady', x: 180, y: 1660, s: .75, expr: 'shocked', lookY: -1, look: 1 },
        { id: 'shop', x: 900, y: 1660, s: .75, expr: 'shocked', lookY: -1, look: -1 }],
      overlays: [{ type: 'location', title: 'LONDON', sub: '~300 YEARS AGO', y: 150 }],
    },
    { at: "You're nearly seven feet", bg: 'london',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'poor', x: 420, y: 1800, s: BIG, expr: 'happy', keys: [{ at: 'tall', expr: 'shocked' }] }],
      back: (t, lt, sh) => g(gsStick(1.6), 'translate(800,1800)'),
      overlays: [{ type: 'label', at: 'seven feet', text: '7 FEET', size: 150, y: 170 }],
    },
    { at: 'And nobody will hire you', bg: 'london',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'poor', x: 300, y: 1800, s: BIG, expr: 'worried', look: 1, lookY: 1 },
        { id: 'shop', x: 820, y: 1800, s: 1.0, expr: 'angry', pose: 'hips', look: -1, lookY: -1, keys: [{ at: 'hire', fx: 'shake', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'bubble', at: 'hire', text: 'TOO BIG!', x: 820, y: 1100 }],
    },
    { at: 'Then a rich man stops', bg: 'london', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'poor', x: 180, y: 1800, s: 1.25, expr: 'neutral', look: 1, keys: [{ at: 'carriage', expr: 'shocked' }] }],
      front: (t, lt, sh) => {
        const k = Ease.out(clamp((t - sh.t0) / 1.1));
        return carriage(lerp(1500, 620, k), 1800, .95, t, { moving: k < 1 }) + (k > .9 ? CharSvg({ ...STORY.cast.rich, x: 560, y: 1530, s: .55, t, expr: 'smug', shadow: false }) : '');
      },
      sfx: [{ at: 'stops', name: 'whoosh', gain: -4 }, { at: 'carriage', name: 'thud', gain: -6 }],
    },
    { at: 'He says, come work', bg: 'london',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [
        { id: 'rich', x: 380, y: 1880, s: 1.3, expr: 'smug', pose: 'point', talk: true, keys: [{ at: 'me$', talk: false }] },
        { id: 'poor', x: 900, y: 2000, s: 1.7, expr: 'happy', look: -1 }],
    },
    { at: 'Fancy coat', bg: 'mansion',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'footman', x: 540, y: 1800, s: BIG, expr: 'happy', pose: 'armsUp', keys: [{ at: 'Fancy', fx: 'hop', dur: .35, amp: 50 }, { at: 'Big dinners', pose: 'hold' }] }],
      front: (t, lt, sh) => t > sh.R('Big dinners') ? g(roast(0, 0, 1.4), `translate(540,1520) scale(${Ease.back(clamp((t - sh.R('Big dinners')) / .3))})`) : '',
      particles: [{ kind: 'sparkles', n: 18 }],
      sfx: [{ at: 'Fancy', name: 'sparkle', gain: -4 }, { at: 'Big dinners', name: 'pop' }],
    },
    { at: 'Just stand by the door', bg: 'mansion',
      cam: { s0: 1.0, s1: 1.04, oy: 1200 },
      actors: [
        { id: 'footman', x: 210, y: 1560, s: 1.35, expr: 'neutral', keys: [{ at: 'look tall', expr: 'smug' }, { at: 'look tall', sy: 1.06, dur: .3 }] },
        { id: 'rich', x: 880, y: 1740, s: .95, expr: 'happy', look: -1 }],
      sfx: [{ at: 'look tall', name: 'ding', gain: -6 }],
    },
    { at: 'One day, he says', bg: 'mansion', music: 'dark',
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [
        { id: 'rich', x: 330, y: 1860, s: 1.3, expr: 'smug', pose: 'point', props: ['letter'], letterRot: 10, talk: true, keys: [{ at: 'ship$', talk: false }] },
        { id: 'footman', x: 860, y: 2000, s: 1.7, expr: 'neutral', look: -1 }],
      sfx: [{ at: 'letter', name: 'pop', gain: -6 }],
    },
    { at: 'You duck inside', bg: 'hold',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'footman', x: 540, y: 1700, s: 1.3, expr: 'worried', pose: 'hold', props: ['letter'], hands: [[-48, -200], [48, -200]], rot: 0, headDY: 0,
        keys: [{ at: 'duck', headDY: 40, rot: -6, dur: .3 }] }],
      sfx: [{ at: 'duck', name: 'thud', gain: -8 }],
    },
    { at: 'And the ship starts sailing', bg: 'dock',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt) => ship(lerp(560, 1150, Ease.in(clamp(lt / 2.2))), 1200, .9, t),
      actors: [{ id: 'rich', x: 240, y: 1740, s: 1.0, expr: 'smug', pose: 'wave' }],
      sfx: [{ at: 'sailing', name: 'whoosh_big', gain: -4 }],
    },
    { at: "The letter wasn't the delivery", bg: 'hold', bgo: { rock: 4 },
      cam: { s0: 1.0, s1: 1.1, oy: 900 },
      actors: [{ id: 'footman', x: 540, y: 2050, s: 1.4, expr: 'worried', lookY: 1, keys: [{ at: 'You were', expr: 'shocked' }] }],
      front: (t, lt, sh) => bigLetter(540, 760, 1.15 * Ease.back(clamp(lt / .3)), 'TO THE KING:', '1 GIANT'),
      shakes: [{ at: 'You were', amp: 14, dur: .35 }],
      sfx: [{ at: 'delivery', name: 'pop' }, { at: 'You were', name: 'boom', gain: -4 }],
    },

    // ---------------- PRUSSIA ----------------
    { at: 'You wake up in Prussia', bg: 'parade', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'footman', x: 540, y: 1800, s: BIG, expr: 'sleep', keys: [{ at: 'wake', expr: 'shocked' }, { at: 'wake', fx: 'hop', dur: .3, amp: 40 }] }],
      overlays: [{ type: 'location', at: 'Prussia', title: 'PRUSSIA', sub: 'NOW GERMANY', y: 150 }],
    },
    { at: 'A tiny king climbs', bg: 'hall',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t) => chair(760, 1800, 1.0),
      actors: [
        { id: 'footman', x: 330, y: 1800, s: BIG, expr: 'worried', look: 1 },
        { id: 'king', x: 980, y: 1820, s: .85, expr: 'neutral', look: -1, pose: 'stand',
          keys: [{ at: 'climbs', x: 770, y: 1630, dur: .5, ease: 'out' }, { at: 'climbs', fx: 'hop', dur: .5, amp: 80 }, { at: 'measures', pose: 'point', props: ['stick'], stickRot: -8 }, { at: 'Mine', expr: 'happy' }] }],
      sfx: [{ at: 'climbs', name: 'pop' }, { at: 'measures', name: 'tick' }],
    },
    { at: 'Mine', bg: 'titlecard', bgo: { sunCol: '#2a408a' },
      cam: { s0: 1.25, s1: 1.4, oy: 800 },
      actors: [{ id: 'king', x: 540, y: 1700, s: 1.5, expr: 'smug', pose: 'hips', keys: [{ at: 'Mine', fx: 'shake', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'poster', at: 'Mine', lines: [['MINE!', 'r']], sizes: [230], y: 120 }],
      sfx: [{ at: 'Mine', name: 'reveal_hit', gain: -4 }],
    },
    { at: "There's one rule", bg: 'hall',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.35, expr: 'worried', props: ['musket'], keys: [{ at: 'never go', expr: 'scared' }] }],
      overlays: [{ type: 'poster', at: 'Giants never', lines: [['GIANTS NEVER', 'w'], ['GO HOME', 'r']], y: 120 }],
    },
    { at: 'And there are thousands', bg: 'parade', bgo: { flags: false },
      cam: { s0: 1.3, s1: 1.0, oy: 1500 },
      front: (t) => giantRows(t, { rows: 4, per: 7, y: 1820, gap: 120, s: .6, dx: 170, x0: 30 }),
      sfx: [{ at: 'thousands', name: 'boom', gain: -8 }],
    },
    { at: 'The guy next to you', bg: 'parade',
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      actors: [
        { id: 'hero', x: 300, y: 1850, s: 1.3, expr: 'neutral', look: 1, props: ['musket'] },
        { id: 'russian', x: 760, y: 1850, s: 1.3, expr: 'sad', props: ['musket'], keys: [{ at: 'Russia', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'gift', name: 'little_bell', gain: -4 }],
    },
    { at: 'You get a giant red hat', bg: 'hall',
      cam: { s0: 1.25, s1: 1.3, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.45, expr: 'worried', hat: null, keys: [{ at: 'red hat', hat: 'grenadier' }, { at: 'red hat', fx: 'squash', dur: .3 }, { at: 'red hat+0.1', expr: 'grimace' }] }],
      sfx: [{ at: 'red hat', name: 'pop' }],
    },
    { at: 'And you march', bg: 'parade',
      cam: { s0: 1.0, s1: 1.06, oy: 1400 },
      front: (t) => giantRows(t, { rows: 2, per: 6, y: 1780, gap: 160, s: .75, dx: 220, x0: -260, march: true, expr: 'neutral' }),
      overlays: [{ type: 'day', at: 'Every day', from: 1, to: 2000, countDur: .7, y: 150 }],
      sfx: [{ at: 'march', name: 'thud', gain: -8 }, { at: 'march+0.35', name: 'thud', gain: -8 }],
    },
    { at: 'When the king is sick', bg: 'bedroom', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => canopyBed(540, 1560, .9),
      actors: [{ id: 'king', x: 540, y: 1380, s: .95, pose: 'seated', expr: 'sick', hat: null }],
      front: (t, lt, sh) => {
        let s = bedFront(540, 1560, .9);
        const t0 = sh.R('march');
        for (let i = 0; i < 4; i++) { const x = lerp(-300, 1500, clamp((t - t0 + i * .45) / 2.4)); if (x > -280 && x < 1400) s += CharSvg({ ...GIANT, x, y: 2060 + Math.abs(Math.sin(t * 6 + i)) * -14, s: .95, t, seed: i, expr: 'neutral', props: ['musket'] }); }
        return s;
      },
      sfx: [{ at: 'march', name: 'thud', gain: -8 }, { at: 'bedroom', name: 'thud', gain: -8 }],
    },

    // ---------------- ESCAPE ----------------
    { at: 'So one night', bg: 'nighttown', music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 200, y: 1820, s: 1.3, expr: 'scared', pose: 'armsUp',
        keys: [{ at: 'run', x: 900, dur: 1.2, ease: 'linear' }, { at: 'run', fx: 'hop', dur: .3, amp: 40 }, { at: 'run+0.3', fx: 'hop', dur: .3, amp: 40 }, { at: 'run+0.6', fx: 'hop', dur: .3, amp: 40 }, { at: 'run+0.9', fx: 'hop', dur: .3, amp: 40 }] }],
      sfx: [{ at: 'run', name: 'whoosh_fast' }],
    },
    { at: 'But where does a seven', bg: 'nighttown',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 540, y: 1750, s: 1.3, expr: 'scared', pose: 'cover', look: -1 }],
      front: (t) => bush(540, 1820, 1.7),
      sfx: [{ at: 'hide', name: 'uhoh', gain: -6 }],
    },
    { at: 'They drag you back', bg: 'hall',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 560, y: 1780, s: 1.3, expr: 'grimace', rot: -14 },
        { id: 'soldier', x: 230, y: 1800, s: .95, expr: 'angry', pose: 'point', keys: [{ at: 0, fx: 'shake', dur: .6, amp: 6 }] },
        { id: 'officer', x: 880, y: 1800, s: .95, expr: 'angry', pose: 'point', flip: true }],
      sfx: [{ at: 'drag', name: 'whoosh' }],
    },
    { at: 'And the king picks you a wife', bg: 'hall', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [
        { id: 'hero', x: 220, y: 1800, s: 1.3, expr: 'worried', look: 1 },
        { id: 'king', x: 560, y: 1820, s: .8, expr: 'happy', pose: 'point' },
        { id: 'wife', x: 880, y: 1800, s: 1.25, expr: 'sad', look: -1, opacity: 0, keys: [{ at: 'wife', opacity: 1, dur: .2 }, { at: 'wife', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'wife', name: 'little_bell', gain: -4 }],
    },
    { at: "She's crying", bg: 'hall',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [
        { id: 'wife', x: 360, y: 1900, s: 1.45, expr: 'sad', tears: true },
        { id: 'hero', x: 820, y: 1900, s: 1.45, expr: 'worried', look: -1, keys: [{ at: 'tall', expr: 'grimace' }] }],
      sfx: [{ at: 'tall', name: 'pop_hi', gain: -6 }],
    },
    { at: 'You have a baby boy', bg: 'cottage',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'hero', x: 380, y: 1880, s: 1.3, expr: 'happy', pose: 'hold', props: ['baby'], hat: null },
        { id: 'wife', x: 120, y: 1880, s: 1.2, expr: 'happy', look: 1 }],
      sfx: [{ at: 'baby', name: 'sparkle', gain: -6 }, { at: 'knocks', name: 'thud', gain: -2 }, { at: 'knocks+0.25', name: 'thud', gain: -2 }],
      shakes: [{ at: 'knocks', amp: 8, dur: .2 }, { at: 'knocks+0.25', amp: 8, dur: .2 }],
    },
    { at: 'They tie a red scarf', bg: 'cottage', bgo: { doorOpen: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [
        { id: 'hero', x: 360, y: 1900, s: 1.35, expr: 'worried', pose: 'hold', props: ['baby'], hat: null, babyScarf: false,
          keys: [{ at: 'neck', babyScarf: true }, { at: 'tell you why', expr: 'scared' }] },
        { id: 'officer', x: 800, y: 1880, s: 1.0, expr: 'smug', pose: 'point', look: -1 }],
      sfx: [{ at: 'neck', name: 'pop' }, { at: 'why', name: 'uhoh', gain: -6 }],
    },

    // ---------------- THE KING DIES ----------------
    { at: 'Years later', bg: 'bedroom', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => canopyBed(540, 1560, .9),
      actors: [{ id: 'king', x: 540, y: 1380, s: .8, pose: 'seated', expr: 'sick', hat: null, keys: [{ at: 'dies', expr: 'dead' }] }],
      front: (t) => bedFront(540, 1560, .9, '#3a3a52'),
      sfx: [{ at: 'dies', name: 'gong', gain: -6 }],
    },
    { at: 'Now you can go home', bg: 'parade',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: BIG, expr: 'happy', pose: 'hips', props: ['bag'], keys: [{ at: 'home', fx: 'hop', dur: .4, amp: 60 }] }],
      particles: [{ kind: 'sparkles', n: 18 }],
      sfx: [{ at: 'home', name: 'fanfare', gain: -6 }],
    },
    { at: 'But the new king says', bg: 'hall',
      cam: { s0: 1.15, s1: 1.25, oy: 1000 },
      actors: [{ id: 'newking', x: 540, y: 1880, s: 1.3, expr: 'angry', pose: 'point', props: ['purse'], talk: true, keys: [{ at: 'expensive$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'too expensive', text: 'TOO<br>EXPENSIVE!', x: 540, y: 520 }],
      sfx: [{ at: 'expensive', name: 'ding', gain: -6 }],
    },
    { at: 'So he sends you to a real war', bg: 'battle', trans: 'whip', music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: BIG, expr: 'scared', props: ['musket'] }],
      overlays: [{ type: 'flash', at: 'war', dur: .2, color: '#fff' }],
      shakes: [{ at: 'war', amp: 18, dur: .4 }],
      sfx: [{ at: 'war', name: 'boom', gain: -3 }],
    },
    { at: 'Everyone ducks in the grass', bg: 'battle',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'soldier', x: 180, y: 1700, s: .9, expr: 'scared', z: 1, keys: [{ at: 'ducks', y: 1900, dur: .3 }] },
        { id: 'officer', x: 880, y: 1700, s: .9, expr: 'scared', z: 1, keys: [{ at: 'ducks', y: 1900, dur: .3 }] },
        { id: 'hero', x: 540, y: 1700, s: 1.35, expr: 'scared', props: ['musket'], z: 2, keys: [{ at: "can't duck", fx: 'shiver', dur: 1.2, amp: 5 }] }],
      front: (t, lt, sh) => grassFront(1620, t) + (t > sh.R("can't duck") ? whizz(t, 900, 0) + whizz(t, 1080, .4, -1) + whizz(t, 760, .7) : ''),
      sfx: [{ at: 'ducks', name: 'whoosh_fast' }, { at: "can't duck", name: 'slash', gain: -6 }],
    },

    // ---------------- THE BOY ----------------
    { at: 'And back home', bg: 'cottage', bgo: { dusk: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'wife', x: 220, y: 1860, s: 1.2, expr: 'worried', look: 1 },
        { id: 'boy', x: 600, y: 1860, s: .7, expr: 'happy', keys: [{ at: 'taller', s: 1.05, dur: 1.0 }] }],
      sfx: [{ at: 'taller', name: 'riser', gain: -10 }],
    },
    { at: "He's still wearing that red scarf", bg: 'cottage', bgo: { dusk: true },
      cam: { s0: 1.35, s1: 1.45, oy: 900 },
      actors: [{ id: 'boy', x: 540, y: 1800, s: 1.3, expr: 'neutral' }],
    },
    { at: 'It means he belongs', bg: 'cottage', bgo: { doorOpen: true, dusk: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [
        { id: 'boy', x: 340, y: 1860, s: 1.05, expr: 'worried', look: 1, keys: [{ at: 'army', expr: 'scared' }] },
        { id: 'officer', x: 800, y: 1860, s: 1.0, expr: 'smug', pose: 'point', props: ['stick'], stickRot: -6, look: -1 }],
      sfx: [{ at: 'army', name: 'boom', gain: -6 }],
    },

    // ---------------- OUTRO ----------------
    { at: 'This is based on a true story', bg: 'parade', music: 'wonder',
      cam: { s0: 1.0, s1: 1.12, oy: 1300 },
      front: (t) => giantRows(t, { rows: 3, per: 7, y: 1800, gap: 140, s: .65, dx: 170, x0: 30 }),
    },
    { at: 'Just look up', bg: 'parade', bgo: { flags: false },
      cam: { s0: 1.15, s1: 1.3, oy: 1100 },
      actors: [{ id: 'boy', ...GIANT, scarf: true, x: 540, y: 1860, s: 1.35, expr: 'neutral', props: ['musket'], keys: [{ at: 'Giants$+0.35', expr: 'scared' }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'POTSDAM GIANTS', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Giants$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
