// THE POOP SPY (Tarrare, France, 1780s-1790s) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode-specific art (revolutionary France / Prussian lines)
// =====================================================================
const FR_BLUE = '#2c4a9c', FR_RED = '#c9302c', GOLD = '#f2c230', GOLD_D = '#b88a12', PR_BLUE = '#1f2742';
const BLOND = '#e8c35a';

// ---------- hats ----------
const _hatPS = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'bicorne': { // black bicorne worn side-to-side, tricolour cockade (+ optional plume)
      let s = '';
      if (o.plume) s += path(`M${r * .2},${-r * 1.25} Q${r * .1},${-r * 2.1} ${r * .45},${-r * 2.35} Q${r * .55},${-r * 1.7} ${r * .42},${-r * 1.2}Z`, FR_RED, 'stroke="#7e1a16" stroke-width="4"')
        + path(`M${r * .22},${-r * 1.25} Q${r * .18},${-r * 1.75} ${r * .4},${-r * 1.95} Q${r * .44},${-r * 1.5} ${r * .38},${-r * 1.2}Z`, '#fff');
      s += path(`M${-r * 1.35},${-r * .45} Q${-r * .9},${-r * 1.75} 0,${-r * 1.62} Q${r * .9},${-r * 1.75} ${r * 1.35},${-r * .45} Q0,${-r * .95} ${-r * 1.35},${-r * .45}Z`, '#1d1b22', 'stroke="#0c0b10" stroke-width="5"');
      s += stroke(`M${-r * 1.3},${-r * .5} Q0,${-r * .98} ${r * 1.3},${-r * .5}`, o.general ? GOLD : '#3a3644', o.general ? 9 : 5);
      s += circ(r * .42, -r * 1.12, r * .26, FR_BLUE) + circ(r * .42, -r * 1.12, r * .17, '#fff') + circ(r * .42, -r * 1.12, r * .08, FR_RED);
      return s;
    }
    case 'grenadier': // Prussian brass-fronted mitre cap
      return path(`M${-r * .78},${-r * .5} L${-r * .42},${-r * 1.95} Q0,${-r * 2.12} ${r * .42},${-r * 1.95} L${r * .78},${-r * .5} Z`, '#c9302c', 'stroke="#6e1a16" stroke-width="5"')
        + path(`M${-r * .74},${-r * .52} L${-r * .4},${-r * 1.9} Q0,${-r * 2.05} ${r * .4},${-r * 1.9} L${r * .74},${-r * .52} Q0,${-r * .66} ${-r * .74},${-r * .52}Z`, GOLD, `stroke="${GOLD_D}" stroke-width="5"`)
        + circ(0, -r * 1.15, r * .26, '#1d1b22') + path(`M${-r * .2},${-r * 1.2} L0,${-r * 1.0} L${r * .2},${-r * 1.2} L0,${-r * 1.32}Z`, GOLD)
        + circ(0, -r * 2.02, r * .14, '#fff', `stroke="${GOLD_D}" stroke-width="4"`)
        + rect(-r * .82, -r * .62, r * 1.64, r * .16, '#1d1b22', 'rx="6"');
    case 'felt': // floppy brown farmer's hat
      return ell(0, -r * .62, r * 1.3, r * .26, o.hatCol || '#7a5a36', `stroke="${shade(o.hatCol || '#7a5a36', -.35)}" stroke-width="5"`)
        + path(`M${-r * .72},${-r * .66} Q${-r * .78},${-r * 1.55} 0,${-r * 1.55} Q${r * .78},${-r * 1.55} ${r * .72},${-r * .66}Z`, o.hatCol || '#7a5a36', `stroke="${shade(o.hatCol || '#7a5a36', -.35)}" stroke-width="5"`)
        + rect(-r * .72, -r * .9, r * 1.44, r * .16, '#c9302c');
    case 'tricorn':
      return path(`M${-r * 1.2},${-r * .6} Q${-r * .6},${-r * .5} 0,${-r * .45} Q${r * .6},${-r * .5} ${r * 1.2},${-r * .6} Q${r * .9},${-r * 1.4} 0,${-r * 1.45} Q${-r * .9},${-r * 1.4} ${-r * 1.2},${-r * .6}Z`, o.hatCol || '#2a2530', 'stroke="#111" stroke-width="5"')
        + stroke(`M${-r * 1.15},${-r * .62} Q0,${-r * .4} ${r * 1.15},${-r * .62}`, '#d9c48a', 5);
    case 'bonnet': // white cotton cap (nurse / woman)
      return path(`M${-r * 1.08},${r * .05} Q${-r * 1.2},${-r * 1.25} 0,${-r * 1.25} Q${r * 1.2},${-r * 1.25} ${r * 1.08},${r * .05} Q${r * .9},${-r * .7} 0,${-r * .75} Q${-r * .9},${-r * .7} ${-r * 1.08},${r * .05}Z`, '#f6f2e8', 'stroke="#c9c1b0" stroke-width="5"')
        + stroke(`M${-r * .95},${-r * .5} Q0,${-r * .9} ${r * .95},${-r * .5}`, '#d8d0c0', 4);
    default: return _hatPS(o, r);
  }
};

// ---------- hair: powdered wig ----------
const _hairFPS = hairFront, _hairBPS = hairBack;
hairFront = (o, r) => {
  if (o.hair !== 'wig') return _hairFPS(o, r);
  const c = '#f2efe8', l = '#cfc8ba';
  let s = path(`M${-r * 1.0},${r * .0} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.0},${r * .0} Q${r * .6},${-r * .55} 0,${-r * .6} Q${-r * .6},${-r * .55} ${-r * 1.0},${r * .0} Z`, c, `stroke="${l}" stroke-width="4"`);
  for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) s += ell(sx * r * 1.0, r * (.05 + i * .3), r * .26, r * .15, c, `stroke="${l}" stroke-width="4"`);
  return s;
};
hairBack = (o, r) => {
  if (o.hair !== 'wig') return _hairBPS(o, r);
  return path(`M${-r * .3},${r * .3} L${-r * .2},${r * 1.3} L${r * .2},${r * 1.3} L${r * .3},${r * .3}Z`, '#f2efe8') + rect(-r * .3, r * .55, r * .6, r * .2, '#1d1b22', 'rx="6"');
};

// ---------- moustache ----------
const _beardPS = beard;
beard = (o, r) => {
  if (o.beard === 'stache') return path(`M0,${r * .3} Q${-r * .3},${r * .14} ${-r * .62},${r * .36} Q${-r * .3},${r * .44} 0,${r * .38} Q${r * .3},${r * .44} ${r * .62},${r * .36} Q${r * .3},${r * .14} 0,${r * .3}Z`, o.hairColor || '#3b2a1e');
  return _beardPS(o, r);
};

// ---------- head extras: bandage, black eye, sweat ----------
const _headPS = head;
head = (o) => {
  let s = _headPS(o);
  if (o.bruise) s += ell(-38, -8, 34, 30, '#7a4aa8', 'opacity=".55"');
  if (o.bandage) s += g(rect(-70, -16, 140, 32, '#f6f2e8', 'rx="6" stroke="#c9c1b0" stroke-width="4"') + stroke('M-20,-16 L-20,16 M20,-16 L20,16', '#c9c1b0', 3), 'translate(30,-62) rotate(-22)');
  return s;
};

// ---------- outfits ----------
OUTFITS.frcoat = { robe: FR_BLUE, belt: '#f4f1ea', collar: FR_RED };
OUTFITS.prussian = { robe: PR_BLUE, belt: '#f4f1ea', collar: FR_RED };
OUTFITS.doccoat = { robe: '#2f7a5e', belt: '#2f7a5e', collar: '#f4f1ea' };
OUTFITS.peasant = { robe: '#6a8a3e', belt: '#5a3a22', collar: '#f4f1ea' };
const _bodyPS = body;
body = o => {
  const out = o.outfit, top = -300;
  if (!['frcoat', 'prussian', 'doccoat', 'peasant'].includes(out)) return _bodyPS(o);
  // draw base tunic (no belt for coats) then decorate
  let s = _bodyPS({ ...o, outfit: out === 'peasant' ? 'tunic' : 'suit', collar: out === 'peasant' ? '#f4f1ea' : (o.collar || OUTFITS[out].collar) });
  const sw = 72 * (1 - (o.thin || 0) * .22);
  if (out === 'frcoat' || out === 'prussian') {
    s += path(`M-34,${top + 4} L34,${top + 4} L40,-18 L-40,-18Z`, '#f4f1ea', 'stroke="#c9c1b0" stroke-width="4"');      // white waistcoat
    const lap = out === 'frcoat' ? FR_RED : '#c9302c';
    s += path(`M-34,${top + 4} L-6,${top + 4} L-30,${top + 170} L-46,${top + 150}Z`, lap) + path(`M34,${top + 4} L6,${top + 4} L30,${top + 170} L46,${top + 150}Z`, lap);
    s += rect(-44, top - 6, 88, 24, lap, 'rx="8"');
    s += stroke(`M${-sw + 6},${top + 14} L${sw - 6},${top + 210}`, '#f4f1ea', 16) + stroke(`M${sw - 6},${top + 14} L${-sw + 6},${top + 210}`, '#f4f1ea', 16, 'opacity=".9"');
    for (let i = 0; i < 4; i++) s += circ(0, top + 40 + i * 50, 7, GOLD, `stroke="${GOLD_D}" stroke-width="2"`);
    if (o.epaulets) for (const sd of [-1, 1]) s += ell(sd * 70, top + 12, 40, 18, GOLD, `stroke="${GOLD_D}" stroke-width="4"`) + stroke(`M${sd * 50},${top + 26} L${sd * 52},${top + 50} M${sd * 70},${top + 28} L${sd * 72},${top + 54} M${sd * 90},${top + 26} L${sd * 92},${top + 50}`, GOLD, 6);
  }
  if (out === 'doccoat') {
    s += path(`M-26,${top + 4} L26,${top + 4} L32,-18 L-32,-18Z`, '#f0d9a8', 'stroke="#b89a5a" stroke-width="4"');
    s += path(`M-30,${top} Q0,${top + 60} 30,${top} L20,${top + 70} Q0,${top + 90} -20,${top + 70}Z`, '#f6f2e8', 'stroke="#c9c1b0" stroke-width="4"');
    for (let i = 0; i < 4; i++) s += circ(-40, top + 90 + i * 45, 6, GOLD) + circ(40, top + 90 + i * 45, 6, GOLD);
  }
  if (out === 'peasant' || o.kerchief) s += path(`M-46,${top + 2} L46,${top + 2} L0,${top + 70}Z`, o.kerchief || FR_RED, `stroke="${shade(o.kerchief || FR_RED, -.3)}" stroke-width="4"`);
  if (o.patches) s += rect(-60, top + 200, 34, 30, '#b89a6a', 'stroke="#6b5a44" stroke-width="3"') + rect(30, top + 90, 30, 28, '#8a7a5a', 'stroke="#6b5a44" stroke-width="3"');
  return s;
};

// ---------- held props ----------
function msgBox(s = 1, open = 0) { // small wooden capsule-box with brass clasp; origin centre
  let b = rect(-46, -30, 92, 60, '#a0703f', 'rx="10" stroke="#5e3517" stroke-width="6"') + rect(-46, -8, 92, 10, '#7a4a22') + rect(-10, -14, 20, 24, GOLD, `rx="4" stroke="${GOLD_D}" stroke-width="3"`);
  if (open) b += g(rect(-30, -60, 60, 50, '#f6efdc', 'stroke="#b8ad94" stroke-width="4"') + stroke('M-20,-46 L20,-46 M-20,-32 L14,-32', '#8a7a5a', 4), `translate(0,${-open * 20})`);
  return g(b, `scale(${s})`);
}
function beefLeg(s = 1) { // drumstick-style beef leg, origin = bone end
  return g(stroke('M0,0 L70,0', '#f4ecd8', 26) + circ(-6, -12, 16, '#f4ecd8', 'stroke="#c9bfa4" stroke-width="4"') + circ(-6, 12, 16, '#f4ecd8', 'stroke="#c9bfa4" stroke-width="4"')
    + path('M60,-50 Q200,-90 250,0 Q200,90 60,50 Q40,0 60,-50Z', '#b8502a', 'stroke="#6e2a14" stroke-width="6"') + path('M90,-36 Q190,-60 220,-10', 'none', 'stroke="#e07a4a" stroke-width="10" stroke-linecap="round" opacity=".7"'), `scale(${s})`);
}
function rock(s = 1) { return g(path('M-26,-8 Q-20,-30 4,-28 Q28,-24 26,0 Q24,22 0,24 Q-28,22 -26,-8Z', '#9b9488', 'stroke="#5e5a52" stroke-width="5"') + ell(-6, -10, 8, 5, '#c4bdb0'), `scale(${s})`); }
function goldFork(s = 1, glow = 0) {
  let f = '';
  if (glow) f += circ(0, -120, 260, '#ffd76b', `opacity="${.18 * glow}"`) + circ(0, -120, 160, '#fff1b0', `opacity="${.2 * glow}"`);
  f += rect(-14, -60, 28, 300, GOLD, `rx="12" stroke="${GOLD_D}" stroke-width="6"`) + path('M-60,-60 Q0,-20 60,-60 L60,-90 L-60,-90Z', GOLD, `stroke="${GOLD_D}" stroke-width="6"`);
  for (const x of [-52, -18, 18, 52]) f += rect(x - 9, -260, 18, 180, GOLD, `rx="9" stroke="${GOLD_D}" stroke-width="5"`);
  f += rect(-6, -40, 8, 260, '#fff6c8', 'opacity=".5" rx="4"');
  return g(f, `scale(${s})`);
}
function bottle(s = 1, col = '#5a8a3a', label = '#f6efdc') {
  return g(rect(-12, -120, 24, 40, col, 'stroke="#2a3a1a" stroke-width="4"') + rect(-16, -132, 32, 16, '#8a5a2b') + path('M-34,-80 Q-36,-96 -12,-96 L12,-96 Q36,-96 34,-80 L34,0 Q34,8 26,8 L-26,8 Q-34,8 -34,0Z', col, 'stroke="#2a3a1a" stroke-width="5"') + rect(-26, -60, 52, 40, label, 'stroke="#8a7a5a" stroke-width="3"'), `scale(${s})`);
}
const _propsPS = propsSvg;
propsSvg = (o, front) => {
  let s = _propsPS(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0;
  const [hx, hy] = handPositions(o)[1];
  if (P.includes('msgbox')) s += g(msgBox(1, o.boxOpen || 0), `translate(${hx},${hy - 30}) rotate(${o.boxRot ?? -8})`);
  if (P.includes('beef')) s += g(beefLeg(1.05), `translate(${o.pose === 'chew' ? -350 : hx - 10},${o.pose === 'chew' ? -390 : hy}) rotate(${o.beefRot ?? (o.pose === 'chew' ? 0 : -60)})`);
  if (P.includes('rock')) s += g(rock(1.1), `translate(${hx},${hy - 26})`);
  if (P.includes('fork')) s += g(goldFork(.45), `translate(${hx},${hy}) rotate(${o.forkRot ?? 10})`);
  if (P.includes('bottle')) s += g(bottle(1.1), `translate(${hx},${hy + 20}) rotate(${o.bottleRot ?? 0})`);
  if (P.includes('egg')) s += ell(hx, hy - 40, 26, 34, '#fbf4e4', 'stroke="#c9bfa4" stroke-width="5"');
  if (P.includes('letter')) s += g(rect(-60, -80, 120, 150, '#f6efdc', 'stroke="#b8ad94" stroke-width="5"') + [0, 1, 2, 3].map(i => stroke(`M-40,${-50 + i * 28} L40,${-50 + i * 28}`, '#8a7a5a', 5)).join(''), `translate(0,-200)`) + circ(-62, -170, 21, o.skin || SKIN) + circ(62, -170, 21, o.skin || SKIN);
  return s;
};

// ---------- scene pieces ----------
function frHouse(x, y, s = 1, o = {}) { // half-timbered French village house, origin = bottom centre
  const wall = o.wall || '#f3e6c4', beam = '#6b4423', roof = o.roof || '#b8502a';
  let h = rect(-150, -330, 300, 330, wall, `stroke="${beam}" stroke-width="8"`);
  h += stroke('M-150,-170 L150,-170 M-75,-330 L-75,0 M75,-330 L75,0 M-150,-330 L-75,-170 M150,-330 L75,-170', beam, 8);
  const win = o.lit ? '#ffd56b' : '#9fc6d8';
  h += rect(-125, -290, 40, 60, win, `stroke="${beam}" stroke-width="5"`) + rect(85, -290, 40, 60, win, `stroke="${beam}" stroke-width="5"`);
  h += rect(-35, -300, 70, 80, win, `stroke="${beam}" stroke-width="6"`) + stroke('M0,-300 L0,-220', beam, 4);
  h += rect(-40, -130, 80, 130, '#5a3a22', 'stroke="#2a1a10" stroke-width="5"') + circ(22, -64, 6, GOLD);
  h += rect(-125, -120, 50, 50, win, `stroke="${beam}" stroke-width="5"`) + rect(75, -120, 50, 50, win, `stroke="${beam}" stroke-width="5"`);
  h += path('M-185,-320 L0,-500 L185,-320Z', roof, `stroke="${shade(roof, -.35)}" stroke-width="7"`);
  for (let i = 1; i < 5; i++) h += stroke(`M${-185 + i * 37},${-320 - i * 36} L${185 - i * 37},${-320 - i * 36}`, shade(roof, -.25), 4, 'opacity=".6"');
  h += rect(80, -470, 36, 90, '#8a7a6a', 'stroke="#4a4038" stroke-width="5"');
  if (o.lit) h += rect(-200, -520, 400, 520, '#0a0f2a', 'opacity=".35"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function church(x, y, s = 1, o = {}) {
  let c = rect(-110, -420, 220, 420, o.night ? '#8a8aa0' : '#e8dcc0', 'stroke="#8a7e68" stroke-width="7"');
  c += path('M-130,-420 L0,-860 L130,-420Z', o.night ? '#3a4466' : '#5a6aa0', 'stroke="#2a3050" stroke-width="7"');
  c += stroke('M0,-860 L0,-940 M-26,-910 L26,-910', '#d9b45a', 9);
  c += circ(0, -320, 50, '#f6efdc', 'stroke="#5e5a52" stroke-width="6"') + stroke('M0,-320 L0,-350 M0,-320 L22,-310', '#3a3644', 6);
  c += path('M-50,0 L-50,-130 Q0,-190 50,-130 L50,0Z', '#5a3a22', 'stroke="#2a1a10" stroke-width="5"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function cobblesPS(y0, y1, base = '#c9b48a', stone = '#b39c72') {
  let s = rect(-200, y0, W + 400, y1 - y0, base);
  const R = rng(17);
  for (let r = 0; r < 14; r++) for (let i = 0; i < 9; i++) s += ell(-60 + i * 150 + (r % 2) * 75 + (R() - .5) * 20, y0 + 30 + r * 55, 52 + r * 2, 16 + r, stone, 'opacity=".75"');
  return s;
}
function hillsPS(y, col, col2) { return path(`M-200,${y} Q100,${y - 180} 420,${y - 60} Q700,${y - 200} 1280,${y - 40} L1280,${y + 300} L-200,${y + 300}Z`, col) + path(`M-200,${y + 40} Q300,${y - 70} 640,${y + 10} Q900,${y - 60} 1280,${y + 30} L1280,${y + 300} L-200,${y + 300}Z`, col2); }
function tent(x, y, s = 1, col = '#f4f1ea', stripe = '#c9c1b0') {
  return g(path('M-170,0 L0,-260 L170,0Z', col, `stroke="${shade(col, -.35)}" stroke-width="6"`) + path('M-40,0 L0,-160 L40,0Z', shade(col, -.45)) + stroke('M0,-260 L0,-300', '#5e3517', 8) + stroke(`M-120,-60 L120,-60`, stripe, 6, 'opacity=".6"'), `translate(${x},${y}) scale(${s})`);
}
function flagPS(x, y, s, t, cols, eagle) { // waving flag on a pole, origin = pole base
  const w = (k) => Math.sin(t * 4 + k * 3) * 14 * k;
  let f = stroke('M0,0 L0,-520', '#5e3517', 12) + circ(0, -524, 12, GOLD);
  const fw = 240, fh = 160, top = -510;
  if (cols.length === 3) for (let i = 0; i < 3; i++) { const k0 = i / 3, k1 = (i + 1) / 3; f += path(`M${k0 * fw},${top + w(k0)} L${k1 * fw},${top + w(k1)} L${k1 * fw},${top + fh + w(k1)} L${k0 * fw},${top + fh + w(k0)}Z`, cols[i]); }
  else f += path(`M0,${top} Q${fw / 2},${top + w(.5) * 2} ${fw},${top + w(1)} L${fw},${top + fh + w(1)} Q${fw / 2},${top + fh + w(.5) * 2} 0,${top + fh}Z`, cols[0], 'stroke="#aaa" stroke-width="3"');
  if (eagle) f += path(`M${fw / 2},${top + 40} l-50,-10 l20,30 l-30,10 l40,10 l20,40 l20,-40 l40,-10 l-30,-10 l20,-30Z`, '#1d1b22', `transform="translate(0,${w(.5)})"`);
  return g(f, `translate(${x},${y}) scale(${s})`);
}
function fence(y, h = 420, col = '#8a5a2b') { // wooden palisade
  let s = '';
  for (let x = -120; x < W + 120; x += 92) s += path(`M${x},${y} L${x},${y - h} L${x + 40},${y - h - 50} L${x + 80},${y - h} L${x + 80},${y}Z`, col, `stroke="${shade(col, -.4)}" stroke-width="6"`) + rect(x + 14, y - h + 20, 10, h - 40, '#fff', 'opacity=".1"');
  return s + rect(-200, y - h + 60, W + 400, 24, shade(col, -.25)) + rect(-200, y - 110, W + 400, 24, shade(col, -.25));
}
function tablePS(x, y, w = 700, o = {}) { // table top edge at y
  let s = rect(x - w / 2, y, w, 30, '#8a5a2b', 'stroke="#4a2d1a" stroke-width="6"');
  s += path(`M${x - w / 2 - 10},${y - 10} L${x + w / 2 + 10},${y - 10} L${x + w / 2 + 10},${y + 110} L${x - w / 2 - 10},${y + 110}Z`, o.cloth || '#f4f1ea', 'stroke="#c9c1b0" stroke-width="5"');
  if (o.check !== false) for (let i = 0; i < Math.floor(w / 50); i++) for (let r = 0; r < 2; r++) if ((i + r) % 2) s += rect(x - w / 2 - 10 + i * 50 + 10, y - 10 + r * 60, 50, 60, '#d6334a', 'opacity=".75"');
  s += rect(x - w / 2 + 20, y + 110, 26, 400, '#6b4423') + rect(x + w / 2 - 46, y + 110, 26, 400, '#6b4423');
  return s;
}
function plate(x, y, s = 1, full = 1) {
  let p = ell(0, 0, 80, 22, '#f4f1ea', 'stroke="#b8b0a2" stroke-width="5"');
  if (full) p += ell(-6, -14, 46, 22, '#a8522a', 'stroke="#6e3418" stroke-width="4"') + ell(34, -10, 20, 12, '#6aae52');
  else p += ell(10, -6, 12, 5, '#c9a46a');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function beefPile(x, y, s = 1) {
  let b = ''; const pos = [[-120, 0], [0, 0], [120, 0], [-60, -90], [60, -90], [0, -180], [-120, -180], [120, -180], [-60, -270], [60, -270], [0, -360]];
  pos.forEach(([px, py], i) => b += g(beefLeg(.8), `translate(${px - 100},${py}) rotate(${i % 2 ? 8 : -6})`));
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function coinPS(x, y, s = 1, t = 0) { const w = Math.abs(Math.cos(t * 6)); return g(ell(0, 0, 26 * w + 4, 26, GOLD, `stroke="${GOLD_D}" stroke-width="5"`), `translate(${x},${y}) scale(${s})`); }
function hatOnGround(x, y, s = 1) { return g(ell(0, 0, 110, 26, '#3a2e28') + path('M-70,0 Q-70,-70 0,-70 Q70,-70 70,0Z', '#2a2026'), `translate(${x},${y}) scale(${s})`); }
function frCrowd(t, o = {}) { // crowd from behind: tricorns, bonnets, caps
  const R = rng(o.seed || 5); let s = '';
  const per = o.per || 5, y0 = o.y ?? 1650;
  for (let r = 0; r < (o.rows || 1); r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30, y = y0 + r * 150 + (R() - .5) * 20, sc = (o.s ?? 1) * (1 + r * .18);
    const col = ['#3f6fb5', '#6a8a3e', '#c2342b', '#7a5c3e', '#e0a92e', '#4a7c8c'][Math.floor(R() * 6)];
    const hair = ['#1f1a1c', '#6b4423', '#3b2a1e', '#c9a46a'][Math.floor(R() * 4)];
    const bob = o.cheer ? Math.abs(Math.sin(t * 5 + i)) * -20 : 0;
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col) + circ(0, -70 + bob, 78, hair);
    const kind = Math.floor(R() * 3);
    if (kind === 0) p += path(`M-110,${-90 + bob} Q0,${-60 + bob} 110,${-90 + bob} Q70,${-170 + bob} 0,${-172 + bob} Q-70,${-170 + bob} -110,${-90 + bob}Z`, '#2a2530');
    else if (kind === 1) p += path(`M-86,${-60 + bob} Q-90,${-160 + bob} 0,${-162 + bob} Q90,${-160 + bob} 86,${-60 + bob} Q0,${-110 + bob} -86,${-60 + bob}Z`, '#f6f2e8', 'stroke="#c9c1b0" stroke-width="5"');
    if (o.arms) { const up = Math.sin(t * 6 + i * 2) * 20; p += stroke(`M${i % 2 ? 80 : -80},40 L${i % 2 ? 120 : -120},${-120 + up}`, col, 30) + circ(i % 2 ? 120 : -120, -130 + up, 22, '#d9ae7f'); }
    s += g(p, `translate(${x},${y}) scale(${sc})`);
  }
  return s;
}
function dogPS(x, y, s = 1, t = 0, flip = false, angry = true) {
  const wag = Math.sin(t * 14) * 18;
  let d = g(stroke('M0,0 Q20,-40 10,-70', '#6e4a2a', 14), `translate(-90,-90) rotate(${wag})`);
  d += ell(0, -80, 100, 46, '#8a6a48', 'stroke="#4e3420" stroke-width="5"');
  for (const lx of [-70, -40, 40, 70]) d += rect(lx - 11, -60, 22, 60, '#8a6a48', 'rx="8" stroke="#4e3420" stroke-width="4"');
  d += circ(90, -130, 46, '#8a6a48', 'stroke="#4e3420" stroke-width="5"') + ell(130, -116, 30, 18, '#a8876a') + circ(150, -124, 8, '#2a1a10');
  d += path('M60,-170 L76,-210 L96,-168Z', '#4e3420') + circ(98, -142, 7, '#2a1a10');
  if (angry) d += stroke('M84,-156 L108,-148', '#2a1a10', 5) + path('M112,-102 L150,-102 L146,-94 L140,-102 L134,-94 L128,-102 L122,-94 L116,-102Z', '#fff');
  return g(d, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
}
function bonePS(x, y, s = 1, rot = 0) { return g(rect(-70, -10, 140, 20, '#f4ecd8', 'stroke="#c9bfa4" stroke-width="4"') + [-70, 70].map(bx => circ(bx, -12, 16, '#f4ecd8', 'stroke="#c9bfa4" stroke-width="4"') + circ(bx, 12, 16, '#f4ecd8', 'stroke="#c9bfa4" stroke-width="4"')).join(''), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function bedPS(x, y, s = 1, o = {}) { // hospital bed seen from the side, origin = floor under centre
  let b = rect(-300, -200, 600, 60, '#8a5a2b', 'stroke="#4a2d1a" stroke-width="6"') + rect(-310, -360, 30, 360, '#6b4423') + rect(280, -260, 30, 260, '#6b4423');
  b += rect(-290, -250, 580, 60, '#f6f2e8', 'stroke="#c9c1b0" stroke-width="5" rx="20"') + ell(-220, -265, 70, 32, '#fff', 'stroke="#c9c1b0" stroke-width="5"');
  if (o.sheet) b += path('M-280,-240 Q-260,-330 -180,-340 Q-100,-350 -60,-310 Q60,-330 200,-300 Q290,-290 290,-240Z', '#f4f1ea', 'stroke="#b8b0a2" stroke-width="6"');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function blanketPS(x, y, w = 420, col = '#a8c0d8') { return path(`M${x - w / 2},${y} Q${x},${y - 80} ${x + w / 2},${y} L${x + w / 2 + 10},${y + 70} L${x - w / 2 - 10},${y + 70}Z`, col, `stroke="${shade(col, -.35)}" stroke-width="6"`); }
function cradle(x, y, s = 1) {
  return g(path('M-150,-160 Q-150,0 0,0 Q150,0 150,-160Z', '#a0703f', 'stroke="#5e3517" stroke-width="7"') + path('M-140,-150 Q0,-130 140,-150', 'none', 'stroke="#f6f2e8" stroke-width="14"')
    + path('M-170,30 Q0,-40 170,30', 'none', 'stroke="#6b4423" stroke-width="14"') + ell(-60, -150, 40, 16, '#f6f2e8'), `translate(${x},${y}) scale(${s})`);
}
function shelvesPS(x, y, w = 420, rows = 3) {
  let s = ''; const cols = ['#5a8a3a', '#c9302c', '#3f6fb5', '#e0a92e', '#7e57c2'];
  for (let r = 0; r < rows; r++) {
    const yy = y + r * 150; s += rect(x, yy, w, 18, '#6b4423');
    for (let i = 0; i < Math.floor(w / 60); i++) s += g(bottle(.62, cols[(i + r * 2) % cols.length]), `translate(${x + 34 + i * 60},${yy - 4})`);
  }
  return s;
}
function archWindow(x, y, w, h, night = false) {
  const glass = night ? '#2a3a6a' : '#cfe8f2';
  let s = path(`M${x - w / 2},${y} L${x - w / 2},${y - h + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w / 2},${y - h + w / 2} L${x + w / 2},${y}Z`, glass, 'stroke="#6b5a44" stroke-width="12"');
  s += stroke(`M${x},${y} L${x},${y - h} M${x - w / 2},${y - h * .45} L${x + w / 2},${y - h * .45}`, '#6b5a44', 7);
  if (night) s += circ(x + w * .2, y - h * .7, 26, '#f7f1d0');
  return s;
}
function latrineSeat(x, y, s = 1) { // wooden latrine box the hero sits on
  return g(rect(-150, -150, 300, 150, '#8a5a2b', 'stroke="#4a2d1a" stroke-width="7"') + stroke('M-150,-100 L150,-100 M-150,-50 L150,-50', '#5e3517', 4, 'opacity=".6"') + rect(-160, -168, 320, 26, '#a0703f', 'stroke="#4a2d1a" stroke-width="6" rx="6"'), `translate(${x},${y}) scale(${s})`);
}
function chainPS(x1, y1, x2, y2, sag = 60) {
  let s = ''; const n = 14;
  for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(x1, x2, k), y = lerp(y1, y2, k) + Math.sin(k * Math.PI) * sag; s += ell(x, y, 14, 9, 'none', `stroke="#7a7f88" stroke-width="6" transform="rotate(${i % 2 ? 0 : 90} ${x} ${y})"`); }
  return s + circ(x1, y1, 22, 'none', 'stroke="#5a5f68" stroke-width="9"') + rect(x2 - 26, y2 - 14, 52, 28, '#5a5f68', 'rx="8"');
}
function stinkPS(x, y, t, n = 3, col = '#8fc24a', h = 200) {
  let s = ''; for (let i = 0; i < n; i++) { const ph = t * 3 + i * 2, xx = x + (i - (n - 1) / 2) * 50; s += stroke(`M${xx},${y} Q${xx - 16 + Math.sin(ph) * 10},${y - h * .35} ${xx},${y - h * .6} Q${xx + 16 + Math.sin(ph) * 10},${y - h * .8} ${xx},${y - h}`, col, 8, 'opacity=".75"'); }
  return s;
}
function letterBig(x, y, s, txt1, txt2) { // big unfolded letter, origin centre
  let l = rect(-300, -220, 600, 440, '#f6efdc', 'stroke="#b8ad94" stroke-width="8"') + stroke('M-300,-70 L300,-70 M-300,80 L300,80', '#e2d6b8', 4);
  l += `<text x="0" y="-40" text-anchor="middle" font-family="Anton" font-size="110" fill="#3a2416">${txt1}</text><text x="0" y="110" text-anchor="middle" font-family="Anton" font-size="110" fill="#c9302c">${txt2}</text>`;
  l += circ(220, 160, 34, '#b8302b', 'stroke="#7e1a16" stroke-width="5"');
  return g(l, `translate(${x},${y}) scale(${s})`);
}
function fightCloud(x, y, s, t) {
  let c = ''; const R = rng(4);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, rr = 200 + Math.sin(t * 9 + i) * 20; c += circ(Math.cos(a) * rr * 1.1, Math.sin(a) * rr * .8, 110 + R() * 30, '#e8dcc4', 'stroke="#b8a888" stroke-width="6"'); }
  c += ell(0, 0, 260, 200, '#e8dcc4');
  for (let i = 0; i < 5; i++) { const a = t * 5 + i * 1.3; c += g(path('M0,-40 L10,-10 L40,0 L10,10 L0,40 L-10,10 L-40,0 L-10,-10Z', GOLD, `stroke="${GOLD_D}" stroke-width="4"`), `translate(${Math.cos(a) * 160},${Math.sin(a * 1.3) * 120})`); }
  // flailing limbs
  for (let i = 0; i < 4; i++) { const a = t * 7 + i * 1.6; c += stroke(`M${Math.cos(a) * 120},${Math.sin(a) * 90} L${Math.cos(a) * 250},${Math.sin(a) * 200}`, i % 2 ? PR_BLUE : '#6a8a3e', 30) + circ(Math.cos(a) * 250, Math.sin(a) * 200, 24, '#d9ae7f'); }
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function stomachChart(x, y, s, t, k = 1) { // anatomy chart: body outline with a gigantic stomach
  let c = rect(-380, -620, 760, 1140, '#f3e6c4', 'stroke="#8a6a3a" stroke-width="10"') + rect(-360, -600, 720, 1100, 'none', 'stroke="#c9a46a" stroke-width="4"');
  c += circ(0, -430, 100, 'none', 'stroke="#8a3a2a" stroke-width="9"') + stroke('M-34,-430 L-34,-424 M34,-430 L34,-424', '#8a3a2a', 12) + stroke('M-30,-390 Q0,-370 30,-390', '#8a3a2a', 7);
  c += stroke('M-40,-330 L-40,-290 Q-260,-270 -260,-120 L-260,440 M40,-330 L40,-290 Q260,-270 260,-120 L260,440', '#8a3a2a', 9);
  c += stroke('M0,-320 L0,-200', '#c0504a', 22);
  const r = 90 + 150 * k, pulse = 1 + .02 * Math.sin(t * 6);
  c += g(path(`M-60,-210 Q${-r * 1.1},-200 ${-r},${60} Q${-r * .8},${r * 1.2} 0,${r * 1.1} Q${r * 1.05},${r * .9} ${r},0 Q${r * .9},-200 60,-200 Q20,-180 0,-200 Z`, '#e8806a', 'stroke="#a8322a" stroke-width="9"') + stroke(`M${-r * .5},${-40} Q0,${r * .4} ${r * .5},-60`, '#c0504a', 8, 'opacity=".6"'), `scale(${pulse})`);
  c += `<text x="0" y="470" text-anchor="middle" font-family="Anton" font-size="56" fill="#8a3a2a">FIG. 1 — STOMACH</text>`;
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function xrayBelly(x, y, r, t, k) { // round "x-ray" lens over the belly showing the box inside
  if (k <= 0) return '';
  return g(circ(0, 0, r, '#16324a', 'opacity=".9"') + circ(0, 0, r, 'none', `stroke="#8fd3ff" stroke-width="10"`) + g(msgBox(1.3), `rotate(${Math.sin(t * 3) * 8})`) + stroke(`M${-r * .7},${-r * .2} Q0,${-r * .6} ${r * .7},${-r * .2}`, '#8fd3ff', 4, 'opacity=".4"') + circ(0, 0, r + 40, '#8fd3ff', 'opacity=".12"'), `translate(${x},${y}) scale(${k})`);
}
function questionMarks(t, n = 6, seed = 3) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const x = 120 + R() * 840, y = 300 + R() * 700, ph = R() * 6; s += `<text x="${x}" y="${y + Math.sin(t * 2 + ph) * 20}" text-anchor="middle" font-family="Anton" font-size="${90 + R() * 60}" fill="#fff6c8" opacity=".75" transform="rotate(${Math.sin(t + ph) * 12} ${x} ${y})">?</text>`; }
  return s;
}

// ---------- backgrounds ----------
BG.fr_village = (t, o = {}) => {
  const px = o.px || 0, night = o.night;
  let s = night ? sky([[0, '#0f1734'], [.6, '#26305a'], [1, '#3e3a5e']]) : sky([[0, '#86bde2'], [.6, '#d6ecf2'], [1, '#f6e7c8']]);
  if (night) { s += moon(820, 300, 90); const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += sun(830 + px * .1, 300, 120, '#ffe08a') + cloud(240 + px * .15, 330, 1, '#ffffff') + cloud(900 + px * .15, 560, .7, '#ffffff');
  s += hillsPS(1000, night ? '#26304e' : '#8fb86a', night ? '#2e3a5a' : '#a3c97a');
  s += church(540 + px * .3, 1060, .8, { night });
  s += frHouse(250 + px * .45, 1090, .7, { wall: '#efd9b0', roof: '#3f6fb5', lit: night }) + frHouse(830 + px * .45, 1090, .7, { wall: '#f3e6c4', roof: '#b8502a', lit: night });
  s += frHouse(60 + px * .6, 1200, 1.0, { wall: '#f6e2c0', roof: '#c2603a', lit: night }) + frHouse(1020 + px * .6, 1200, 1.0, { wall: '#ead2a2', roof: '#6a4a8a', lit: night });
  s += cobblesPS(1200, 2000, night ? '#4a4450' : '#c9b48a', night ? '#3a3440' : '#b39c72');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0a0f2a', 'opacity=".25"');
  return s;
};
BG.cottage = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#8a6a4a');
  const R = rng(5);
  for (let r = 0; r < 14; r++) for (let c = 0; c < 6; c++) s += rect(-200 + c * 240 + (r % 2) * 120, -100 + r * 100, 230, 92, R() > .5 ? '#b89a72' : '#a88a64', 'rx="20" stroke="#7a5e40" stroke-width="5"');
  s += rect(-200, 160, W + 400, 40, '#5e3517');
  // fireplace
  s += rect(620, 560, 420, 600, '#8a7a6a', 'stroke="#4a4038" stroke-width="8"') + path('M680,1160 L680,820 Q830,700 980,820 L980,1160Z', '#2a1a10');
  const f = 1 + .1 * Math.sin(t * 14);
  s += path(`M740,1150 Q760,${1010 - 40 * f} 800,${960 * f > 960 ? 960 : 960} Q830,1040 860,${930} Q890,1040 930,1150Z`, '#ff8a2a') + path('M780,1150 Q800,1060 830,1030 Q860,1080 880,1150Z', '#ffd36b');
  s += circ(830, 1050, 220, '#ffb347', 'opacity=".12"');
  // window
  s += rect(120, 420, 300, 300, '#9fd0ea', 'stroke="#5e3517" stroke-width="16"') + stroke('M270,420 L270,720 M120,570 L420,570', '#5e3517', 10);
  s += ground(1160, '#7a5434') + stroke('M-200,1160 L1280,1160', '#4a2d1a', 10);
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1240 + i * 100} L1280,${1240 + i * 100}`, '#5e3a22', 5, 'opacity=".6"');
  return s;
};
BG.army_camp = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#86bde2'], [.6, '#d6ecf2'], [1, '#f6e7c8']]);
  s += sun(240 + px * .1, 320, 110, '#ffe08a') + cloud(800 + px * .15, 380, 1, '#fff');
  s += hillsPS(1000, '#8fb86a', '#a3c97a');
  s += tent(160 + px * .4, 1100, .8) + tent(520 + px * .4, 1080, .7) + tent(900 + px * .4, 1110, .85);
  s += flagPS(700 + px * .5, 1140, 1, t, [FR_BLUE, '#ffffff', FR_RED]);
  s += ground(1130, '#9cc46e', '#b0d47e');
  if (o.table) s += tablePS(540, 1420, 1000, { cloth: '#f4f1ea' });
  return s;
};
BG.enemy_camp = (t, o = {}) => {
  const px = o.px || 0, night = o.night;
  let s = night ? sky([[0, '#141a33'], [.6, '#2a3050'], [1, '#4a3a4a']]) : sky([[0, '#8a7aa8'], [.55, '#e8a08a'], [1, '#f2c68a']]);
  if (night) s += moon(220, 300, 80); else s += sun(820, 420, 150, '#e8664a');
  s += hillsPS(1000, night ? '#26304e' : '#7a6a8a', night ? '#2e3a5a' : '#8a7a8a');
  s += tent(250 + px * .4, 1060, .7, '#e8e0d0') + tent(820 + px * .4, 1060, .7, '#e8e0d0');
  s += flagPS(560 + px * .5, 1000, .9, t, ['#f6f2e8'], true);
  s += fence(1180, 380, night ? '#5a3a22' : '#8a5a2b');
  s += ground(1180, night ? '#3a3a3a' : '#8a7a5a', night ? '#444' : '#9a8a6a');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0a0f2a', 'opacity=".2"');
  return s;
};
BG.shed = (t, o = {}) => { // plank shed where the latrine is
  let s = rect(-200, -200, W + 400, H + 400, '#6b4423');
  for (let x = -200; x < W + 200; x += 110) s += rect(x, -200, 104, 1600, x % 220 ? '#7a5030' : '#73492b', 'stroke="#3e2414" stroke-width="5"') + circ(x + 30, 300 + (x % 7) * 40, 6, '#3e2414') + circ(x + 70, 900 + (x % 5) * 30, 6, '#3e2414');
  const night = (o.time ?? 0);
  const sk = ['#9fd0ea', '#e8a06a', '#1a2448'][Math.min(2, Math.floor(night))];
  s += rect(400, 300, 280, 220, sk, 'stroke="#3e2414" stroke-width="14"') + stroke('M540,300 L540,520 M400,410 L680,410', '#3e2414', 8);
  if (night >= 2) s += circ(600, 360, 30, '#f7f1d0');
  if (o.lamp !== false) s += g(rect(-30, -60, 60, 80, '#ffe08a', 'stroke="#2a2a30" stroke-width="6"') + circ(0, -20, 120, '#ffd36b', `opacity="${.14 + .04 * Math.sin(t * 5)}"`), 'translate(220,700)');
  s += ground(1380, '#c9a35a') + stroke('M-200,1380 L1280,1380', '#7a5a2a', 10);
  const R = rng(9); for (let i = 0; i < 40; i++) { const x = R() * W, y = 1400 + R() * 500; s += stroke(`M${x},${y} l${30 + R() * 30},${-6 + R() * 12}`, '#e8c873', 5, 'opacity=".8"'); }
  return s;
};
BG.hospital = (t, o = {}) => {
  const night = o.night;
  let s = rect(-200, -200, W + 400, H + 400, night ? '#3a4a5a' : '#9cc2b4');
  s += rect(-200, 1080, W + 400, 60, night ? '#2a3440' : '#6e9a8a');
  s += archWindow(780, 980, 300, 620, night);
  if (o.shelves !== false) s += shelvesPS(40, 360, 480, 3);
  s += ground(1140, night ? '#4a3a2a' : '#a8784a') + stroke('M-200,1140 L1280,1140', '#5e3a22', 10);
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1220 + i * 100} L1280,${1220 + i * 100}`, '#7a5030', 5, 'opacity=".6"');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0a0f2a', 'opacity=".25"') + path('M640,1140 L920,1140 L1100,1920 L460,1920Z', '#cfe0ff', 'opacity=".12"');
  if (o.candles) s += candle(120, 1120, t) + candle(960, 1120, t);
  return s;
};
BG.parchment = (t, o = {}) => {
  let s = sky([[0, '#5a2a1a'], [1, '#2a120c']]);
  s += rays(540, 900, '#ffd9a0', 18, .06, t);
  return s;
};

// ---------- search bar: no wrap, slightly smaller (wrapper, engine untouched) ----------
const _searchPS = OVERLAY.search;
OVERLAY.search = (o, t) => _searchPS(o, t).replace('<div class="search" style="', '<div class="search" style="white-space:nowrap;');

// =====================================================================
// Cast
// =====================================================================
const HERO = { outfit: 'peasant', hair: 'shaggy', hairColor: BLOND, robe: '#6a8a3e', belt: '#5a3a22', kerchief: FR_RED, pattern: 'none' };
const HERO_RAGS = { ...HERO, outfit: 'peasant', robe: '#9b8466', patches: true };
const HERO_ARMY = { outfit: 'frcoat', robe: FR_BLUE, kerchief: null, belt: '#f4f1ea', hair: 'shaggy', hairColor: BLOND, hat: 'bicorne', pattern: 'none' };
const HERO_SPY = { ...HERO, robe: '#8a6a44', hat: 'felt', kerchief: '#3f6fb5' };
const HERO_HOSP = { ...HERO_RAGS, kerchief: null, robe: '#e8e0d0', belt: '#b8ad94' };
const DOC = { outfit: 'doccoat', hair: 'wig', skin: '#e6bf94' };
const GENERAL = { outfit: 'frcoat', hair: 'short', hairColor: '#4a3426', hat: 'bicorne', plume: true, general: true, epaulets: true, beard: 'stache' };
const PRUSS = { outfit: 'prussian', hair: 'short', hairColor: '#3b2a1e', hat: 'grenadier', beard: 'stache', expr: 'angry' };
const NURSE = { outfit: 'dress', hair: 'bob', hairColor: '#6b4423', hat: 'bonnet', robe: '#5a7ab0', belt: '#f6f2e8', collar: '#f6f2e8', pattern: 'none' };
const MOM = { outfit: 'dress', hair: 'updo', hairColor: '#6b4423', hat: 'bonnet', robe: '#a84a3a', belt: '#f6f2e8', collar: '#f6f2e8', pattern: 'none' };
const DAD = { outfit: 'tunic', hair: 'short', hairColor: '#6b4423', beard: 'full', robe: '#7a5c3e', belt: '#3e2c1c', hat: 'tricorn', pattern: 'none' };

const BOX_HOLD = { pose: 'hold', props: ['msgbox'] };

window.STORY = {
  title: 'The Poop Spy',
  musicFlavor: 'generic',
  tail: 1.4,
  // whisper stretches "are..." to the title, so its caption would linger on the title card
  hideCaptions: (t) => t > 6.68 && t < 8.75,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO, doc: DOC, general: GENERAL, pr1: PRUSS, pr2: { ...PRUSS, hairColor: '#6b4423', skin: '#c99a6a' }, pr3: { ...PRUSS, beard: 'full' },
    nurse: NURSE, mom: MOM, dad: DAD, doc2: { ...DOC, skin: '#d9ae7f', outfit: 'suit', robe: '#3a3a52' },
    sold1: { ...HERO_ARMY, hairColor: '#3b2a1e', hair: 'short', beard: 'stache', skin: '#c99a6a' },
  },
  captions: {
    skip: ['The Poop Spy'],
    red: ['you have to live one', 'so cooked', 'other end', 'toilet', 'own weight in beef', 'throw you out', 'swallow rocks', { p: 'still hungry', all: true }, 'fifteen men',
      'swallow it', 'still read it', "can't speak German", 'right away', 'did you get this', 'only a test', 'beat you up', 'fix me', 'street dogs', 'looks at you', 'golden fork', 'No fork', 'biggest stomach', 'figured out why', 'Tarrare'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who+1.6',          // whisper stretches "are..." across the pause
    title: 'The Poop Spy-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE POOP SPY', halo: true, bg: '#6e1a1a', char: { ...HERO, ...BOX_HOLD, expr: 'grimace' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pose: 'hold', props: ['bowl'] } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', pose: 'armsUp' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE POOP MINER', char: { outfit: 'tunic', hair: 'short', robe: '#3f6fb5', expr: 'scared', pattern: 'dots' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Poop Spy-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, ...BOX_HOLD, expr: 'grimace',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'scared' }] }],
      overlays: [{ type: 'title', lines: ['THE POOP', 'SPY'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're a spy", bg: 'enemy_camp', music: 'mischief',
      cam: { s0: 1.05, s1: 1.14, oy: 1250 },
      actors: [{ id: 'hero', ...HERO_SPY, x: 540, y: 1760, s: 1.5, expr: 'smug', look: -1,
        keys: [{ at: 'spy$', look: 1, dur: .2 }, { at: 'secret message', expr: 'worried' }, { at: 'other end', expr: 'grimace' }, { at: 'other end', fx: 'squash', dur: .4 }] }],
      front: (t, lt, sh) => xrayBelly(540, 1640, 120, t, Ease.back(clamp((t - sh.R('secret message')) / .3))),
      sfx: [{ at: 'secret', name: 'sparkle', gain: -6 }, { at: 'end$', name: 'squish', gain: -6 }],
      capY: 1440,
    },
    { at: 'The enemy chains you', bg: 'shed', bgo: { time: 2 },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      back: () => latrineSeat(540, 1620, 1.2),
      actors: [
        { id: 'pr1', x: 150, y: 1860, s: 1.25, expr: 'angry', pose: 'hips', z: 3 },
        { id: 'pr2', x: 930, y: 1860, s: 1.25, expr: 'smug', pose: 'hips', flip: true, z: 3 },
        { id: 'hero', ...HERO_SPY, hat: null, x: 540, y: 1430, s: 1.05, pose: 'seated', expr: 'scared', shiver: 2, z: 1, keys: [{ at: 'what does', expr: 'worried', lookY: -1 }] }],
      front: (t) => chainPS(660, 1560, 1100, 1420, 50) + stinkPS(540, 1180, t, 3, '#8fc24a', 160),
      sfx: [{ at: 'chains', name: 'thud', gain: -3 }, { at: 'toilet$', name: 'boom', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'France', bg: 'fr_village', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.45, expr: 'happy', pose: 'wave' }],
      overlays: [{ type: 'location', title: 'FRANCE', sub: 'THE 1780s', y: 170 }],
    },
    { at: 'As a teen', bg: 'cottage',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.3, expr: 'happy', pose: 'chew', props: ['beef'], chew: true }],
      front: () => tablePS(540, 1500, 900) + plate(320, 1490, 1.2, 1) + plate(760, 1490, 1.2, 1),
      sfx: [{ at: 'eat', name: 'squish', gain: -8 }],
    },
    { at: 'own weight in beef', bg: 'cottage',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => beefPile(760, 1700, 1.0),
      actors: [{ id: 'hero', x: 320, y: 1760, s: 1.25, expr: 'smug', pose: 'point', look: 1 }],
      overlays: [{ type: 'label', at: 'Every day', text: 'EVERY. DAY.', size: 130, y: 170 }],
      sfx: [{ at: 'beef', name: 'thud', gain: -4 }],
    },
    { at: 'So your parents throw you out', bg: 'fr_village',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'mom', x: 200, y: 1740, s: 1.2, expr: 'angry', pose: 'point', z: 1 },
        { id: 'dad', x: 420, y: 1760, s: 1.25, expr: 'angry', pose: 'point', z: 1 },
        { id: 'hero', x: 560, y: 1720, s: 1.2, expr: 'worried', look: -1, z: 2,
          keys: [{ at: 'throw', x: 900, y: 1820, rot: 60, dur: .45, ease: 'out' }, { at: 'throw', expr: 'shocked' }] }],
      sfx: [{ at: 'throw', name: 'whoosh' }, { at: 'out', name: 'thud' }],
    },
    { at: 'Now you swallow rocks', bg: 'fr_village',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: () => hatOnGround(820, 1700, 1),
      actors: [{ id: 'hero', ...HERO_RAGS, x: 480, y: 1700, s: 1.3, expr: 'happy', pose: 'swing', props: ['rock'],
        keys: [{ at: 'rocks$', expr: 'grimace' }, { at: 'rocks$', props: [] }, { at: 'rocks$', fx: 'squash', dur: .35 }] }],
      front: (t, lt, sh) => {
        let s = frCrowd(t, { per: 5, y: 1820, s: .95, cheer: true, seed: 7 });
        const t0 = sh.R('coins');
        for (let i = 0; i < 5; i++) { const q = clamp((t - t0 - i * .12) / .5); if (q > 0 && q < 1) s += coinPS(lerp(300 + i * 90, 820, q), 1300 - 300 * Math.sin(q * Math.PI) + q * 380, 1, t); }
        return s;
      },
      sfx: [{ at: 'swallow', name: 'pop', gain: -4 }, { at: 'coins', name: 'ding', gain: -8 }],
    },
    { at: "And you're still hungry", bg: 'fr_village',
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'hero', ...HERO_RAGS, x: 540, y: 1820, s: 1.5, expr: 'sad', pose: 'hold', hands: [[-60, -170], [60, -170]], keys: [{ at: 'hungry', fx: 'shake', dur: .4, amp: 8 }] }],
      overlays: [{ type: 'poster', at: 'still', lines: [['STILL', 'w'], ['HUNGRY', 'r']], y: 130, sizes: [110, 150] }],
      sfx: [{ at: 'hungry', name: 'squish', gain: -6 }],
    },

    // ---------------- ARMY ----------------
    { at: 'So you join the army', bg: 'army_camp', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'sold1', x: 190, y: 1780, s: 1.15, expr: 'neutral', z: 1 },
        { id: 'hero', ...HERO_ARMY, x: 560, y: 1780, s: 1.35, expr: 'happy', pose: 'armsUp', z: 2, keys: [{ at: 'army', fx: 'hop', dur: .35, amp: 40 }] },
        { id: 'sold1', hair: 'curly', hairColor: '#1f1a1c', skin: '#e0b48a', beard: null, x: 900, y: 1780, s: 1.15, expr: 'neutral', flip: true, z: 1 }],
      sfx: [{ at: 'army', name: 'fanfare', gain: -8 }],
    },
    { at: 'You get four times the food', bg: 'army_camp', bgo: { table: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'hero', ...HERO_ARMY, x: 540, y: 1660, s: 1.25, expr: 'happy', pose: 'hold', props: ['beef'], beefRot: -15, z: 1 }],
      front: (t, lt, sh) => { let s = ''; const xs = [150, 330, 750, 930]; xs.forEach((x, i) => { if (t > sh.R('four') + i * .12) s += plate(x, 1405, 1.1, 1); }); return s; },
      overlays: [{ type: 'label', at: 'four', text: 'x4', size: 170, y: 170 }],
      sfx: [{ at: 'four', name: 'pop' }, { at: 'times', name: 'pop_hi', gain: -4 }],
    },
    { at: "And you're still hungry", bg: 'army_camp', bgo: { table: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [{ id: 'hero', ...HERO_ARMY, x: 540, y: 1660, s: 1.3, expr: 'sad', pose: 'stand', z: 1, keys: [{ at: 'hungry', fx: 'shake', dur: .4, amp: 8 }] }],
      front: () => [150, 330, 750, 930].map(x => plate(x, 1405, 1.1, 0)).join(''),
      overlays: [{ type: 'poster', at: 'still', lines: [['STILL', 'w'], ['HUNGRY', 'r']], y: 130, sizes: [110, 150] }],
    },
    { at: 'You eat a dinner', bg: 'hospital',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'doc', x: 150, y: 1820, s: 1.15, expr: 'neutral', z: 3, keys: [{ at: 'fifteen', expr: 'shocked' }] },
        { id: 'hero', ...HERO_ARMY, hat: null, x: 560, y: 1600, s: 1.15, expr: 'happy', pose: 'chew', props: ['beef'], chew: true, z: 1 },
        { id: 'doc2', x: 940, y: 1820, s: 1.15, expr: 'neutral', flip: true, z: 3, keys: [{ at: 'one sitting', expr: 'shocked' }] }],
      front: (t, lt, sh) => { let s = tablePS(560, 1420, 760, { cloth: '#f4f1ea' }); for (let i = 0; i < 7; i++) s += plate(250 + i * 104, 1412 - (i % 2) * 18, .75, t < sh.R('one sitting') ? 1 : 0); return s; },
      overlays: [{ type: 'label', at: 'fifteen', text: 'DINNER FOR 15', size: 110, y: 170 }],
      sfx: [{ at: 'fifteen', name: 'pop' }, { at: 'sitting', name: 'squish', gain: -6 }],
    },

    // ---------------- THE BOX ----------------
    { at: 'Then the army gets an idea', bg: 'army_camp',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'general', x: 540, y: 1880, s: 1.55, expr: 'neutral', pose: 'stand', keys: [{ at: 'idea', expr: 'smug' }, { at: 'idea', pose: 'point' }, { at: 'idea', fx: 'hop', dur: .3, amp: 30 }] }],
      particles: [{ kind: 'sparkles', n: 10, seed: 5 }],
      sfx: [{ at: 'idea', name: 'ding', gain: -4 }],
    },
    { at: 'They hide a letter', bg: 'hospital',
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [
        { id: 'general', x: 790, y: 1820, s: 1.35, expr: 'smug', pose: 'stand', hands: [[-90, -125], [-160, -260]], props: ['msgbox'], flip: true, boxOpen: 1, keys: [{ at: 'box', boxOpen: 0 }] },
        { id: 'hero', ...HERO_ARMY, hat: null, x: 280, y: 1800, s: 1.3, expr: 'neutral', look: 1, keys: [{ at: 'swallow', expr: 'shocked' }, { at: 'swallow', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'poster', at: 'swallow', lines: [['SWALLOW', 'w'], ['IT.', 'r']], y: 130 }],
      sfx: [{ at: 'box', name: 'pop' }],
    },
    { at: 'Two days later', bg: 'hospital',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'doc', x: 360, y: 1820, s: 1.35, expr: 'disgust', pose: 'cover', hands: [[150, -280], [30, -330]], z: 2 },
        { id: 'hero', ...HERO_ARMY, hat: null, x: 860, y: 1780, s: 1.2, expr: 'smug', z: 1 }],
      front: (t, lt, sh) => {
        const k = Ease.back(clamp((t - sh.R('comes out')) / .35));
        // doctor holds the box out with long tongs
        return k > 0 ? g(stroke('M0,0 L150,-70', '#6a6f78', 12) + stroke('M0,10 L150,-56', '#6a6f78', 12) + g(msgBox(1.2), 'translate(190,-80) rotate(-10)') + stinkPS(190, -140, t, 3, '#8fc24a', 180), `translate(${360 + 150 * 1.35},${1820 - 280 * 1.35}) scale(${k})`) : '';
      },
      overlays: [{ type: 'label', at: 'Two days', text: '2 DAYS LATER', size: 110, y: 170 }],
      sfx: [{ at: 'comes out', name: 'squish' }, { at: 'out$', name: 'pop', gain: -4 }],
    },
    { at: 'And you can still read it', bg: 'hospital',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'doc', x: 540, y: 1900, s: 1.6, expr: 'happy', props: ['letter'], pose: 'hold', keys: [{ at: 'read', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'read', name: 'ding', gain: -6 }],
    },
    { at: "So now you're a spy", bg: 'fr_village', bgo: { night: true }, trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .1, t),
      actors: [{ id: 'hero', ...HERO_SPY, x: 540, y: 1780, s: 1.5, expr: 'smug', pose: 'hips', keys: [{ at: 'spy', fx: 'spin', dur: .45 }] }],
      particles: [{ kind: 'sparkles', n: 18, seed: 12 }],
      sfx: [{ at: 'spy', name: 'fanfare', gain: -5 }],
    },

    // ---------------- MISSION ----------------
    { at: 'You dress up as a German farmer', bg: 'enemy_camp',
      cam: { s0: 1.0, s1: 1.06, oy: 1250 },
      actors: [
        { id: 'hero', ...HERO_SPY, x: 330, y: 1780, s: 1.35, expr: 'smug', pose: 'wave', z: 2, keys: [{ at: "can't speak", expr: 'scared' }, { at: "can't speak", pose: 'stand' }] },
        { id: 'pr1', x: 820, y: 1780, s: 1.35, expr: 'neutral', flip: true, talk: true, z: 1, keys: [{ at: 'But you', talk: false }, { at: 'German$', expr: 'angry' }] }],
      overlays: [{ type: 'bubble', at: 'farmer', until: 'But you', text: 'HALT! WER<br>IST DA?', x: 800, y: 900 },
                 { type: 'bubble', at: "can't speak", text: 'UHHH...<br>BONJOUR?', x: 330, y: 900 }],
    },
    { at: 'So they catch you right away', bg: 'enemy_camp', trans: 'whip',
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      actors: [
        { id: 'pr1', x: 220, y: 1800, s: 1.3, expr: 'angry', pose: 'armsUp', z: 1 },
        { id: 'pr3', x: 860, y: 1800, s: 1.3, expr: 'angry', pose: 'armsUp', flip: true, z: 1 },
        { id: 'hero', ...HERO_SPY, x: 540, y: 1840, s: 1.35, expr: 'shocked', pose: 'armsUp', z: 2, keys: [{ at: 'catch', fx: 'shake', dur: .5, amp: 16 }, { at: 'catch', y: 1700, dur: .3, ease: 'back' }] }],
      shakes: [{ at: 'catch', amp: 18, dur: .3 }],
      sfx: [{ at: 'away$', name: 'boom', gain: -6 }],
    },
    { at: 'They chain you to a toilet', bg: 'shed', bgo: { time: 0 },
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      back: () => latrineSeat(540, 1620, 1.2),
      actors: [{ id: 'hero', ...HERO_SPY, hat: null, x: 540, y: 1430, s: 1.05, pose: 'seated', expr: 'scared', keys: [{ at: 'toilet', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => chainPS(660, 1560, 1100, 1420, 50),
      sfx: [{ at: 'chain', name: 'thud', gain: -2 }],
    },
    { at: 'And everybody waits', bg: 'shed', bgo: { time: 0 },
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      back: () => latrineSeat(540, 1620, 1.2),
      actors: [
        { id: 'pr1', x: 140, y: 1880, s: 1.2, expr: 'neutral', pose: 'hips', z: 3 },
        { id: 'pr2', x: 330, y: 1940, s: 1.25, expr: 'neutral', z: 3 },
        { id: 'pr3', x: 940, y: 1880, s: 1.2, expr: 'neutral', pose: 'hips', flip: true, z: 3 },
        { id: 'hero', ...HERO_SPY, hat: null, x: 540, y: 1430, s: 1.05, pose: 'seated', expr: 'grimace', z: 1 }],
      front: (t) => chainPS(660, 1560, 1100, 1420, 50),
      sfx: [{ at: 'waits', name: 'tick', gain: -4 }],
    },
    { at: 'Ten hours', bg: 'shed', bgo: { time: 1 },
      cam: { s0: 1.15, s1: 1.18, oy: 1200 },
      back: () => latrineSeat(540, 1620, 1.2),
      actors: [
        { id: 'pr1', x: 200, y: 1880, s: 1.2, expr: 'sleep', z: 3 },
        { id: 'hero', ...HERO_SPY, hat: null, x: 540, y: 1430, s: 1.05, pose: 'seated', expr: 'grimace', sweat: true, z: 1 }],
      overlays: [{ type: 'label', at: 'Ten', until: 'Twenty', text: '10 HOURS', size: 140, y: 170 }],
      sfx: [{ at: 'Ten', name: 'tick' }],
    },
    { at: 'Twenty hours', bg: 'shed', bgo: { time: 2 },
      cam: { s0: 1.25, s1: 1.28, oy: 1200, x0: 30 },
      back: () => latrineSeat(540, 1620, 1.2),
      actors: [{ id: 'hero', ...HERO_SPY, hat: null, x: 540, y: 1430, s: 1.05, pose: 'seated', expr: 'sick', sweat: true, shiver: 2 }],
      overlays: [{ type: 'label', at: 'Twenty', until: 'Thirty', text: '20 HOURS', size: 140, y: 170 }],
      sfx: [{ at: 'Twenty', name: 'tick' }],
    },
    { at: 'Thirty hours', bg: 'shed', bgo: { time: 1 },
      cam: { s0: 1.35, s1: 1.42, oy: 1150 },
      back: () => latrineSeat(540, 1620, 1.2),
      actors: [{ id: 'hero', ...HERO_SPY, hat: null, x: 540, y: 1430, s: 1.05, pose: 'seated', expr: 'grimace', sweat: true, keys: [{ at: 'hours$', expr: 'shocked' }, { at: 'hours$', fx: 'squash', dur: .4 }] }],
      overlays: [{ type: 'label', at: 'Thirty', text: '30 HOURS', size: 140, y: 170 }],
      sfx: [{ at: 'Thirty', name: 'tick' }, { at: 'hours$+0.05', name: 'squish', gain: -2 }],
    },
    { at: 'They open the box', bg: 'enemy_camp', bgo: { night: true }, trans: 'flash', music: null,
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'pr3', x: 230, y: 1820, s: 1.3, expr: 'disgust', pose: 'hold', props: ['msgbox'], boxOpen: 0, z: 1, keys: [{ at: 'open', boxOpen: 1, dur: .3 }] },
        { id: 'pr1', x: 850, y: 1820, s: 1.3, expr: 'neutral', flip: true, z: 1, keys: [{ at: 'letter says', expr: 'shocked' }] }],
      front: (t, lt, sh) => { const k = Ease.back(clamp((t - sh.R('did you')) / .3)); return stinkPS(230, 1820 - 1.3 * 260, t, 3, '#8fc24a', 160) + (k > 0 ? letterBig(540, 820, k * 1.1, 'DID YOU', 'GET THIS?') : ''); },
      sfx: [{ at: 'open', name: 'pop' }, { at: 'says$-0.15', name: 'reveal_hit', gain: -10 }],
    },
    { at: 'It was only a test', bg: 'sunvoid', music: 'dark',
      cam: { s0: 1.05, s1: 1.15, oy: 1100 },
      actors: [{ id: 'hero', ...HERO_SPY, hat: null, x: 540, y: 1800, s: 1.5, expr: 'dead', keys: [{ at: 'test', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'poster', at: 'only', lines: [['ONLY A', 'w'], ['TEST', 'r']], y: 130 }],
      sfx: [{ at: 'test', name: 'sad', gain: -4 }],
    },
    { at: 'They beat you up', bg: 'enemy_camp',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'hero', ...HERO_SPY, hat: null, bruise: true, bandage: true, x: 540, y: 1800, s: 1.25, expr: 'sad', opacity: 0, keys: [{ at: 'send', opacity: 1, dur: .1 }, { at: 'send', x: 1200, dur: .7, ease: 'in' }] }],
      front: (t, lt, sh) => t < sh.R('send') ? fightCloud(540, 1200, 1, t) : '',
      shakes: [{ at: 'beat', amp: 16, dur: .5 }],
      sfx: [{ at: 'beat', name: 'thud' }, { at: 'up', name: 'thud', gain: -3 }, { at: 'send', name: 'whoosh_fast' }],
    },

    // ---------------- BACK HOME ----------------
    { at: 'You beg the doctor', bg: 'hospital',
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [
        { id: 'hero', ...HERO_HOSP, bruise: true, bandage: true, x: 330, y: 1820, s: 1.25, expr: 'sad', pose: 'pray', look: 1, keys: [{ at: 'please', fx: 'hop', dur: .3, amp: 20 }] },
        { id: 'doc', x: 800, y: 1800, s: 1.35, expr: 'worried', flip: true }],
      overlays: [{ type: 'bubble', at: 'please', text: 'PLEASE,<br>FIX ME!', x: 330, y: 960 }],
    },
    { at: 'He tries vinegar', bg: 'hospital',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'doc', x: 270, y: 1800, s: 1.3, expr: 'neutral', pose: 'point', props: ['bottle'], z: 2, keys: [{ at: 'tobacco', props: [] }, { at: 'eggs', props: ['egg'] }, { at: 'eggs', expr: 'worried' }] },
        { id: 'hero', ...HERO_HOSP, x: 790, y: 1780, s: 1.3, expr: 'grimace', look: -1, z: 1, keys: [{ at: 'still', expr: 'sad' }] }],
      front: (t, lt, sh) => {
        let s = '';
        const ke = clamp((t - sh.R('eggs')) / .5);
        if (ke > 0) for (let i = 0; i < 12; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : i < 11 ? 2 : 3, col = i < 5 ? i : i < 9 ? i - 5 : i < 11 ? i - 9 : 0, n = [5, 4, 2, 1][row]; if (ke * 12 > i) s += ell(540 + (col - (n - 1) / 2) * 62, 1840 - row * 64, 30, 38, '#fbf4e4', 'stroke="#c9bfa4" stroke-width="5"'); }
        return s;
      },
      overlays: [{ type: 'label', at: 'vinegar', until: 'tobacco', text: 'VINEGAR', size: 110, y: 170 },
                 { type: 'label', at: 'tobacco', until: 'and tons', text: 'TOBACCO', size: 110, y: 170 },
                 { type: 'label', at: 'tons', until: 'still', text: 'EGGS. EGGS. EGGS.', size: 100, y: 170 },
                 { type: 'poster', at: 'still', lines: [['STILL', 'w'], ['HUNGRY', 'r']], y: 130, sizes: [110, 150] }],
      sfx: [{ at: 'vinegar', name: 'pop_hi', gain: -4 }, { at: 'tobacco', name: 'pop_hi', gain: -4 }, { at: 'eggs', name: 'pop', gain: -4 }],
    },
    { at: 'So at night', bg: 'fr_village', bgo: { night: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [{ id: 'hero', ...HERO_RAGS, x: 330, y: 1800, s: 1.25, expr: 'angry', pose: 'swing', hands: [[-90, -125], [190, -150]], keys: [{ at: 'fight', fx: 'shake', dur: 1.2, amp: 8 }] }],
      front: (t) => { const tug = Math.sin(t * 7) * 18; return bonePS(620 + tug, 1640, 1, 8) + dogPS(860 + tug, 1800, 1.15, t, true); },
      sfx: [{ at: 'fight', name: 'slash', gain: -6 }, { at: 'dogs', name: 'whoosh_fast', gain: -4 }],
    },
    { at: 'Then a toddler goes missing', bg: 'hospital', bgo: { night: true, shelves: false }, music: 'dark',
      cam: { s0: 1.0, s1: 1.1, oy: 1400 },
      back: () => cradle(540, 1560, 1.3),
      sfx: [{ at: 'missing$', name: 'uhoh', gain: -6 }],
    },
    { at: 'Everybody looks at you', bg: 'hospital', bgo: { night: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      actors: [
        { id: 'nurse', x: 160, y: 1860, s: 1.2, expr: 'angry', look: 1, z: 2 },
        { id: 'doc', x: 380, y: 1900, s: 1.25, expr: 'worried', look: 1, z: 3 },
        { id: 'mom', x: 960, y: 1860, s: 1.2, expr: 'sad', look: -1, z: 2 },
        { id: 'hero', ...HERO_HOSP, x: 700, y: 1720, s: 1.15, expr: 'scared', sweat: true, z: 1, keys: [{ at: 'looks', fx: 'shiver', dur: 1.2, amp: 4 }] }],
      sfx: [{ at: 'looks', name: 'boom', gain: -8 }],
    },
    { at: 'And they chase you out', bg: 'fr_village', bgo: { night: true }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', ...HERO_RAGS, x: 760, y: 1780, s: 1.2, expr: 'scared', pose: 'armsUp', keys: [{ at: 0, x: 1250, dur: 1.2, ease: 'in' }, { at: .1, fx: 'hop', dur: .3, amp: 40 }, { at: .45, fx: 'hop', dur: .3, amp: 40 }, { at: .8, fx: 'hop', dur: .3, amp: 40 }] }],
      front: (t) => frCrowd(t, { per: 4, y: 1800, s: 1.0, arms: true, seed: 3 }),
      sfx: [{ at: 'chase', name: 'whoosh' }],
    },

    // ---------------- THE END ----------------
    { at: 'Years later', bg: 'hospital', bgo: { candles: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      back: () => bedPS(560, 1700, 1.3),
      actors: [{ id: 'hero', ...HERO_HOSP, x: 400, y: 1430, s: .95, thin: .5, expr: 'sick', pose: 'seated', z: 1, keys: [{ at: 'I swallowed', talk: true }, { at: 'fork$', talk: false }] }],
      front: () => blanketPS(520, 1390, 700, '#a8c0d8'),
      overlays: [{ type: 'label', at: 'Years', until: 'And you say', text: 'YEARS LATER', size: 110, y: 170 },
                 { type: 'bubble', at: 'I swallowed', text: 'I SWALLOWED<br>A GOLDEN FORK', x: 600, y: 860 }],
      capY: 1560,
    },
    { at: 'golden fork', bg: 'parchment',
      cam: { s0: 1.0, s1: 1.1 },
      front: (t, lt) => g(goldFork(1.6, 1), `translate(540,${1000 + Math.sin(t * 2) * 15}) rotate(${Math.sin(t * 1.5) * 8})`),
      particles: [{ kind: 'sparkles', n: 18, seed: 7 }],
      sfx: [{ at: 'golden', name: 'sparkle' }],
    },
    { at: 'So when you die', bg: 'hospital', bgo: { candles: true, night: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      back: () => bedPS(540, 1720, 1.3, { sheet: true }),
      actors: [
        { id: 'doc', x: 230, y: 1560, s: 1.1, expr: 'neutral', look: 1, z: 0, keys: [{ at: 'open', expr: 'worried' }] },
        { id: 'doc2', x: 850, y: 1560, s: 1.1, expr: 'neutral', look: -1, flip: true, z: 0, keys: [{ at: 'open', expr: 'worried' }] }],
      front: (t) => bedPS(540, 1720, 1.3, { sheet: true }),
      sfx: [{ at: 'die', name: 'sad', gain: -6 }],
    },
    { at: 'No fork', bg: 'hospital', bgo: { candles: true, night: true },
      cam: { s0: 1.2, s1: 1.25, oy: 1100 },
      actors: [
        { id: 'doc', x: 330, y: 1860, s: 1.4, expr: 'shocked', pose: 'hips', z: 1 },
        { id: 'doc2', x: 760, y: 1860, s: 1.4, expr: 'shocked', pose: 'hips', flip: true, z: 1 }],
      overlays: [{ type: 'label', at: 'No fork', text: 'NO FORK', size: 150, y: 170 }],
      sfx: [{ at: 'fork$', name: 'boom', gain: -8 }],
    },
    { at: 'Just the biggest stomach', bg: 'parchment', music: 'wonder',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => stomachChart(540, 1020, 1.05, t, Ease.out(clamp((t - sh.R('biggest')) / 1.0))),
      sfx: [{ at: 'biggest', name: 'whoosh_big', gain: -4 }, { at: 'seen', name: 'reveal_hit', gain: -6 }],
      capY: 1700,
    },
    { at: 'And nobody ever figured out why', bg: 'sunvoid',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1760, s: 1.45, expr: 'worried', pose: 'hold', hands: [[-60, -170], [60, -170]], lookY: -1 }],
      front: (t) => questionMarks(t, 7, 5),
    },
    { at: 'This is based on a true story', bg: 'fr_village', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.25, oy: 1300 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1420, s: .5, expr: 'neutral', pose: 'stand', shadow: false }],
    },
    { at: 'Just look up', bg: 'cottage',
      cam: { s0: 1.25, s1: 1.4, oy: 1000 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1880, s: 1.5, expr: 'happy', pose: 'chew', props: ['beef'], chew: true,
        keys: [{ at: 'Tarrare$+0.35', expr: 'scared' }, { at: 'Tarrare$+0.35', chew: false }, { at: 'Tarrare$+0.35', look: 1, lookY: 1 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'TARRARE', typeDur: .8, y: 140 }],
      sfx: [{ at: 'Tarrare$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
