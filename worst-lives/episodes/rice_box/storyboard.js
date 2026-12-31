// THE RICE BOX PRINCE (Crown Prince Sado of Joseon Korea, 1735-1762) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode-specific art (Joseon Korea, 18th century)
// =====================================================================
const RB_INK = '#1d1a22';

// ---------- hats: ikseongwan (royal cap), samo (official), gat, jeollip (guard) ----------
const _rb_hat = hat;
hat = (o, r) => {
  const dome = (y0 = -.38) => path(`M${-r * .94},${r * y0} Q${-r * .98},${-r * 1.12} 0,${-r * 1.15} Q${r * .98},${-r * 1.12} ${r * .94},${r * y0} Z`, RB_INK, 'stroke="#000" stroke-width="5"')
    + path(`M${-r * .6},${-r * .85} Q${-r * .2},${-r * 1.05} ${r * .2},${-r * 1.02}`, 'none', 'stroke="#fff" stroke-width="7" opacity=".15" stroke-linecap="round"');
  if (o.hat === 'ikseon') { // royal cap: rounded crown, raised back, two upright round "wings"
    return g(ell(0, 0, r * .3, r * .22, RB_INK, 'stroke="#000" stroke-width="4"'), `translate(${-r * .5},${-r * 1.48}) rotate(-18)`)
      + g(ell(0, 0, r * .3, r * .22, RB_INK, 'stroke="#000" stroke-width="4"'), `translate(${r * .5},${-r * 1.48}) rotate(18)`)
      + rect(-r * .58, -r * 1.42, r * 1.16, r * .6, RB_INK, 'rx="18" stroke="#000" stroke-width="4"')
      + dome() + rect(-r * .96, -r * .5, r * 1.92, r * .13, '#3b3542', 'rx="5"')
      + circ(0, -r * .9, r * .1, '#e8b730', 'stroke="#a8780f" stroke-width="3"');
  }
  if (o.hat === 'samo') { // official's cap: flat side wings
    return ell(-r * 1.25, -r * .98, r * .5, r * .13, RB_INK, 'stroke="#000" stroke-width="4"') + ell(r * 1.25, -r * .98, r * .5, r * .13, RB_INK, 'stroke="#000" stroke-width="4"')
      + rect(-r * .55, -r * 1.42, r * 1.1, r * .6, RB_INK, 'rx="20" stroke="#000" stroke-width="4"') + dome();
  }
  if (o.hat === 'gat') { // wide translucent horsehair hat + bead chin string
    return stroke(`M${-r * .98},${-r * .55} Q${-r * 1.05},${r * .5} ${-r * .45},${r * 1.05} M${r * .98},${-r * .55} Q${r * 1.05},${r * .5} ${r * .45},${r * 1.05}`, '#7a4a2a', 9, 'stroke-dasharray="1 13"')
      + ell(0, -r * .62, r * 1.7, r * .26, RB_INK, 'opacity=".82" stroke="#000" stroke-width="4"')
      + path(`M${-r * .5},${-r * .66} L${-r * .44},${-r * 1.55} Q0,${-r * 1.66} ${r * .44},${-r * 1.55} L${r * .5},${-r * .66} Z`, RB_INK, 'opacity=".9" stroke="#000" stroke-width="4"')
      + stroke(`M${-r * .47},${-r * .82} L${r * .47},${-r * .82}`, '#000', 8)
      + stroke(`M${-r * 1.3},${-r * .66} Q0,${-r * .52} ${r * 1.3},${-r * .66}`, '#fff', 4, 'opacity=".15"');
  }
  if (o.hat === 'jeollip') { // guard's felt hat: round crown, wide brim, red tassel, feather
    return stroke(`M${-r * .98},${-r * .5} Q${-r * 1.05},${r * .5} ${-r * .45},${r * 1.05} M${r * .98},${-r * .5} Q${r * 1.05},${r * .5} ${r * .45},${r * 1.05}`, '#c9302c', 6)
      + ell(0, -r * .6, r * 1.6, r * .27, RB_INK, 'stroke="#000" stroke-width="4"')
      + path(`M${-r * .62},${-r * .66} Q${-r * .66},${-r * 1.42} 0,${-r * 1.44} Q${r * .66},${-r * 1.42} ${r * .62},${-r * .66} Z`, RB_INK, 'stroke="#000" stroke-width="4"')
      + path(`M${r * .1},${-r * 1.42} Q${r * .7},${-r * 2.0} ${r * 1.0},${-r * 1.75} Q${r * .6},${-r * 1.7} ${r * .2},${-r * 1.36}Z`, '#e8b730', 'stroke="#a8780f" stroke-width="3"')
      + ell(0, -r * 1.48, r * .26, r * .14, '#d63a2f') + path(`M${-r * .24},${-r * 1.46} Q0,${-r * 1.1} ${r * .24},${-r * 1.46}Z`, '#d63a2f');
  }
  return _rb_hat(o, r);
};

// ---------- hair: sangtu (plain topknot), jjok (low bun + binyeo pin) ----------
const _rb_hairB = hairBack, _rb_hairF = hairFront;
const rbCap = (r, depth, c) => path(`M${-r * 1.02},${r * depth} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.02},${r * depth} Q${r * .6},${-r * .45} 0,${-r * .5} Q${-r * .6},${-r * .45} ${-r * 1.02},${r * depth} Z`, c);
hairBack = (o, r) => {
  if (o.hair === 'jjok') { const c = o.hairColor || '#1f1a1c'; return circ(r * .82, r * .62, r * .34, c) + stroke(`M${r * .45},${r * .72} L${r * 1.42},${r * .5}`, '#e8b730', 10) + circ(r * 1.44, r * .5, r * .09, '#d63a2f'); }
  return _rb_hairB(o, r);
};
hairFront = (o, r) => {
  const c = o.hairColor || '#1f1a1c';
  if (o.hair === 'sangtu') return rbCap(r, -.2, c) + ell(0, -r * 1.1, r * .2, r * .24, c) + rect(-r * .16, -r * .94, r * .32, r * .08, '#3b3542', 'rx="3"');
  if (o.hair === 'jjok') return rbCap(r, .05, c) + stroke(`M0,${-r * .98} L0,${-r * .5}`, shade(c, .35), 5);
  return _rb_hairF(o, r);
};

// ---------- beards ----------
const _rb_beard = beard;
beard = (o, r) => {
  const c = o.beardColor || '#1f1a1c';
  if (o.beard === 'royal') // long goatee + mustache
    return path(`M${-r * .42},${r * .62} Q${-r * .3},${r * 1.5} 0,${r * 1.85} Q${r * .3},${r * 1.5} ${r * .42},${r * .62} Q0,${r * .8} ${-r * .42},${r * .62}Z`, c, `stroke="${shade(c, -.2)}" stroke-width="4"`)
      + path(`M0,${r * .3} Q${-r * .45},${r * .18} ${-r * .72},${r * .62} Q${-r * .38},${r * .4} 0,${r * .42} Q${r * .38},${r * .4} ${r * .72},${r * .62} Q${r * .45},${r * .18} 0,${r * .3}Z`, c, `stroke="${shade(c, -.2)}" stroke-width="3"`);
  if (o.beard === 'stache')
    return path(`M0,${r * .3} Q${-r * .35},${r * .22} ${-r * .6},${r * .62} Q${-r * .3},${r * .38} 0,${r * .4} Q${r * .3},${r * .38} ${r * .6},${r * .62} Q${r * .35},${r * .22} 0,${r * .3}Z`, c);
  return _rb_beard(o, r);
};

// ---------- tears ----------
const _rb_head = head;
head = (o) => {
  let s = _rb_head(o);
  if (o.tears) { const t = o.t || 0; for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const q = ((t * 1.6 + i * .5 + (sx > 0 ? .25 : 0)) % 1); s += path('M0,-12 Q9,2 0,10 Q-9,2 0,-12Z', '#8fd3ff', `transform="translate(${sx * 38 + sx * q * 14},${-2 + q * 110}) scale(1.4)" opacity="${1 - q * .6}"`); } }
  return s;
};

// ---------- outfits: gonryongpo (royal dragon robe), danryeong (official), hanbok (woman) ----------
OUTFITS.gonryong = { robe: '#c9302c', belt: RB_INK };
OUTFITS.official = { robe: '#2c5a8a', belt: RB_INK };
OUTFITS.hanbok = { robe: '#6b4a8a', belt: '#6b4a8a' };
const _rb_body = body;
body = o => {
  const out = o.outfit;
  const top = -300;
  if (out === 'gonryong' || out === 'official') {
    const robe = o.robe || OUTFITS[out].robe;
    let s = _rb_body({ ...o, outfit: 'tunic', robe, belt: o.belt || RB_INK, pattern: 'none' });
    // round collar with white inner band
    s += stroke(`M-46,${top + 2} Q0,${top + 52} 46,${top + 2}`, shade(robe, -.35), 12) + stroke(`M-34,${top + 4} Q0,${top + 38} 34,${top + 4}`, '#f3efe6', 6);
    if (out === 'gonryong') { // gold dragon roundels on chest + shoulders
      const roundel = (x, y, rr) => circ(x, y, rr, '#e8b730', `stroke="#a8780f" stroke-width="4"`) + stroke(`M${x - rr * .5},${y + rr * .3} Q${x - rr * .6},${y - rr * .5} ${x},${y - rr * .45} Q${x + rr * .55},${y - rr * .4} ${x + rr * .3},${y + rr * .1} Q${x},${y + rr * .45} ${x - rr * .1},${y}`, '#c9302c', 4);
      s += roundel(0, top + 92, 38) + roundel(-56, top + 26, 18) + roundel(56, top + 26, 18);
    } else { // square rank badge
      s += rect(-40, top + 56, 80, 72, '#1d2a4a', 'stroke="#e8b730" stroke-width="5" rx="4"') + path(`M-20,${top + 104} Q0,${top + 70} 22,${top + 84} Q6,${top + 92} 0,${top + 112}Z`, '#f4f1ea') + circ(22, top + 80, 5, '#d63a2f');
    }
    // jade belt studs
    for (const x of [-60, -30, 0, 30, 60]) s += rect(x - 8, top + 140, 16, 14, '#e8b730', 'rx="3"');
    return s;
  }
  if (out === 'hanbok') {
    const chima = o.robe || OUTFITS.hanbok.robe, jeo = o.jeogori || '#f3e2b8';
    let s = _rb_body({ ...o, outfit: 'tunic', robe: chima, belt: chima, sleeve: jeo, pattern: 'none' });
    // short jacket over a high-waisted skirt
    s += path(`M-70,${top + 18} Q-70,${top} -50,${top} L50,${top} Q70,${top} 70,${top + 18} L76,${top + 96} Q0,${top + 112} -76,${top + 96}Z`, jeo, `stroke="${shade(jeo, -.25)}" stroke-width="5"`);
    s += stroke(`M-30,${top + 2} L14,${top + 74} M30,${top + 2} L4,${top + 44}`, '#f8f6f0', 12);
    s += path(`M10,${top + 74} Q-14,${top + 60} -10,${top + 82} Q-4,${top + 92} 10,${top + 74}Z`, o.goreum || '#c9302c') + stroke(`M10,${top + 76} L0,${top + 160} M12,${top + 76} L24,${top + 150}`, o.goreum || '#c9302c', 9);
    return s;
  }
  return _rb_body(o);
};

// ---------- hand props: spear, book, brush ----------
const _rb_props = propsSvg;
propsSvg = (o, front) => {
  let s = _rb_props(o, front);
  if (!front) return s;
  const P = o.props || [], hand = handPositions(o)[1];
  const H0 = o.pose === 'seated' ? -112 : -180;
  if (P.includes('spear')) s += g(stroke('M0,150 L0,-360', '#7a4a2a', 13) + path('M-16,-350 L0,-450 L16,-350Z', '#c8ced6', 'stroke="#6b7682" stroke-width="4"') + path('M-26,-346 Q0,-320 26,-346 Q14,-290 0,-280 Q-14,-290 -26,-346Z', '#d63a2f'), `translate(${hand[0]},${hand[1]})`);
  if (P.includes('book')) s += g(rect(-76, -54, 152, 108, '#d9c79a', 'rx="4" stroke="#8a6a35" stroke-width="4"') + rect(-72, -58, 144, 104, '#c9a35a', 'rx="4"') + rect(-70, -62, 140, 100, '#2c4a7a', 'rx="4" stroke="#1a2c4a" stroke-width="4"') + [-44, -18, 8, 34].map(y => circ(56, y, 4, '#f3efe6')).join('') + rect(-50, -48, 34, 70, '#f3efe6', 'rx="3"'), `translate(0,${H0 - 10})`);
  if (P.includes('brush')) s += g(stroke('M0,0 L0,-120', '#8a5a2b', 10) + ell(0, -130, 12, 22, '#1c1820'), `translate(${hand[0]},${hand[1]}) rotate(-35)`);
  return s;
};

// ---------- scenery ----------
function krRoof(w, h, o = {}) { // Korean hip-and-gable roof, origin = eave line centre
  const col = o.col || '#4d5361', edge = o.edge || '#2c3039';
  let s = path(`M${-w / 2 - 80},-46 Q${-w / 2 - 20},2 ${-w / 2 + 40},-14 Q${-w * .3},${-h * .5} ${-w * .33},${-h} L${w * .33},${-h} Q${w * .3},${-h * .5} ${w / 2 - 40},-14 Q${w / 2 + 20},2 ${w / 2 + 80},-46 Q${w / 2 + 40},18 ${w / 2},18 L${-w / 2},18 Q${-w / 2 - 40},18 ${-w / 2 - 80},-46Z`, col, `stroke="${edge}" stroke-width="6"`);
  for (let i = -9; i <= 9; i++) s += stroke(`M${i * w / 19},12 L${i * w * .033},${-h + 8}`, edge, 3, 'opacity=".45"');
  if (!o.noRidge) {
    s += stroke(`M${-w * .33},${-h} L${-w / 2 - 70},-40 M${w * .33},${-h} L${w / 2 + 70},-40`, '#e8e4dc', 12);
    s += rect(-w * .35, -h - 26, w * .7, 30, '#e8e4dc', `rx="6" stroke="${edge}" stroke-width="5"`);
    s += path(`M${-w * .35},${-h - 24} q-34,-10 -30,-50 q14,24 34,22Z`, edge) + path(`M${w * .35},${-h - 24} q34,-10 30,-50 q-14,24 -34,22Z`, edge);
  }
  // dancheong (painted eave band)
  s += rect(-w / 2 + 10, 18, w - 20, 30, '#2f8a6e', `stroke="#1d5a48" stroke-width="3"`);
  for (let x = -w / 2 + 30; x < w / 2 - 10; x += 36) s += circ(x, 33, 8, ['#d63a2f', '#f3efe6', '#3f6fb5'][Math.abs(Math.round(x / 36)) % 3]);
  return s;
}
function krHall(x, y, s = 1, o = {}) { // palace hall on a stone terrace, origin = bottom centre
  let h = '';
  if (o.double) {
    h += rect(-240, -720, 480, 240, '#e9dcc2');
    for (let i = 0; i < 4; i++) h += rect(-220 + i * 112, -700, 96, 150, '#f1e4c8', 'stroke="#9a3b2a" stroke-width="5"') + [1, 2, 3, 4, 5].map(k => stroke(`M${-220 + i * 112 + k * 16},-700 L${-220 + i * 112 + k * 16},-550`, '#9a3b2a', 2)).join('');
    h += g(krRoof(600, 170), 'translate(0,-720)');
  }
  h += rect(-400, -60, 800, 60, '#bdb6a8', 'stroke="#8f887a" stroke-width="5"') + rect(-360, -110, 720, 54, '#cfc8ba', 'stroke="#8f887a" stroke-width="5"');
  for (let i = 0; i < 4; i++) h += rect(-70, -110 + i * 28, 140, 28, '#e0d9cb', 'stroke="#8f887a" stroke-width="3"');
  h += rect(-310, -430, 620, 320, '#e9dcc2');
  for (let i = 0; i < 5; i++) {
    const bx = -296 + i * 120;
    h += rect(bx, -400, 108, 270, o.glow ? '#ffd88a' : '#f1e4c8', 'stroke="#9a3b2a" stroke-width="6"');
    for (let k = 1; k < 7; k++) h += stroke(`M${bx + k * 15.4},-400 L${bx + k * 15.4},-130`, '#9a3b2a', 2.5);
    h += stroke(`M${bx},-360 L${bx + 108},-360 M${bx},-170 L${bx + 108},-170`, '#9a3b2a', 3);
  }
  for (let i = 0; i < 6; i++) h += rect(-312 + i * 120, -440, 24, 330, '#b8302b', 'stroke="#7e1f1b" stroke-width="4"');
  h += g(krRoof(720, 200, { noRidge: !!o.double }), 'translate(0,-460)');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function krMountains(y, col = '#7d8fa0', col2 = '#93a5b4') {
  return path(`M-200,${y} Q20,${y - 380} 220,${y - 300} Q360,${y - 520} 560,${y - 360} Q740,${y - 470} 900,${y - 260} Q1060,${y - 330} 1280,${y}Z`, col2)
    + path(`M-200,${y} Q100,${y - 220} 300,${y - 170} Q520,${y - 300} 700,${y - 160} Q900,${y - 240} 1280,${y}Z`, col);
}
function krWall(y, h = 110) { return rect(-200, y - h, W + 400, h, '#c99a6a') + rect(-200, y - h, W + 400, 20, '#8a6a4a') + rect(-200, y - h - 26, W + 400, 30, '#4d5361', 'stroke="#2c3039" stroke-width="4"'); }
function krPine(x, y, s = 1) {
  return g(stroke('M0,0 Q-20,-120 10,-240 Q30,-320 0,-380', '#a8442a', 22) + stroke('M5,-220 Q60,-250 110,-240 M0,-300 Q-60,-320 -100,-300', '#a8442a', 12)
    + ell(110, -250, 80, 32, '#2f6b4f') + ell(-100, -310, 80, 30, '#2f6b4f') + ell(0, -390, 100, 40, '#2f6b4f') + ell(0, -400, 70, 20, '#3f8a5f'), `translate(${x},${y}) scale(${s})`);
}
function irworo(x0, y0, w, h) { // Irworobongdo: sun, moon and five peaks screen behind the throne
  let s = rect(x0 - 18, y0 - 18, w + 36, h + 36, '#e8b730', 'stroke="#8a5a12" stroke-width="6"') + rect(x0, y0, w, h, '#3c5e8a');
  const P = (cx, base, pw, ph) => path(`M${cx - pw},${base} C${cx - pw * .55},${base - ph * .55} ${cx - pw * .5},${base - ph} ${cx},${base - ph} C${cx + pw * .5},${base - ph} ${cx + pw * .55},${base - ph * .55} ${cx + pw},${base}Z`, '#3d8a62', 'stroke="#1f5a3e" stroke-width="5"') + path(`M${cx},${base - ph} Q${cx + pw * .4},${base - ph * .7} ${cx + pw},${base} L${cx + pw * .3},${base}Z`, '#000', 'opacity=".12"');
  const b = y0 + h * .8;
  s += P(x0 + w * .08, b, w * .14, h * .3) + P(x0 + w * .92, b, w * .14, h * .3) + P(x0 + w * .27, b, w * .2, h * .45) + P(x0 + w * .73, b, w * .2, h * .45) + P(x0 + w * .5, b, w * .25, h * .62);
  s += circ(x0 + w * .78, y0 + h * .2, w * .07, '#d63a2f') + circ(x0 + w * .22, y0 + h * .2, w * .07, '#f4f1ea');
  s += stroke(`M${x0 + w * .37},${y0 + h * .55} L${x0 + w * .37},${b}  M${x0 + w * .63},${y0 + h * .55} L${x0 + w * .63},${b}`, '#e6f1ff', 8);
  s += rect(x0, b, w, h * .2, '#2c4a7a');
  for (let i = 0; i < 8; i++) s += stroke(`M${x0 + i * w / 8 + 10},${b + h * .12} q${w / 32},-${h * .08} ${w / 16},0 q-${w / 64},-${h * .03} -${w / 40},0`, '#f4f1ea', 5);
  s += g(krPine(0, 0, .5), `translate(${x0 + 50},${b})`) + g(krPine(0, 0, .5), `translate(${x0 + w - 50},${b}) scale(-1,1)`);
  return s;
}
function throne(x, y, s = 1) {
  return g(rect(-300, -60, 600, 60, '#8e1f1b') + rect(-240, -120, 480, 60, '#a8302b') + rect(-300, -64, 600, 10, '#e8b730') + rect(-240, -124, 480, 10, '#e8b730')
    + path('M-130,-120 L-130,-420 Q0,-470 130,-420 L130,-120Z', '#c9302c', 'stroke="#7e1f1b" stroke-width="6"') + path('M-100,-150 L-100,-390 Q0,-430 100,-390 L100,-150Z', '#e0503a')
    + circ(0, -300, 40, '#e8b730', 'stroke="#a8780f" stroke-width="5"') + rect(-170, -230, 340, 50, '#a8302b', 'rx="10" stroke="#7e1f1b" stroke-width="5"'), `translate(${x},${y}) scale(${s})`);
}
function latticeWall(y0, y1, o = {}) {
  let s = rect(-200, y0, W + 400, y1 - y0, o.paper || '#f1e4c8');
  for (let x = -200; x < W + 200; x += 240) {
    s += rect(x, y0, 18, y1 - y0, '#6e3a22');
    for (let k = 1; k < 10; k++) s += rect(x + 18 + k * 22.2, y0, 4, y1 - y0, '#8a5a3a', 'opacity=".7"');
  }
  s += rect(-200, y0, W + 400, 22, '#6e3a22') + rect(-200, y0 + 120, W + 400, 5, '#8a5a3a') + rect(-200, y1 - 140, W + 400, 5, '#8a5a3a');
  return s;
}
function krBooks(x, y, s = 1) {
  let b = rect(-130, -520, 260, 520, '#7a4a2a', 'stroke="#4a2a14" stroke-width="6"');
  for (let r = 0; r < 4; r++) { b += rect(-114, -500 + r * 125, 228, 105, '#4a2a14'); const R = rng(r + 3); for (let i = 0; i < 4; i++) b += rect(-108, -470 + r * 125 - i * 18, 200 + (R() - .5) * 20, 18, ['#2c4a7a', '#c9a35a', '#8e1f1b', '#3d8a62'][Math.floor(R() * 4)], 'stroke="#2a1a10" stroke-width="2"'); }
  return g(b, `translate(${x},${y}) scale(${s})`);
}

BG.palace = (t, o = {}) => {
  const hot = o.hot, night = o.night;
  let s = sky(hot ? [[0, '#f2a65a'], [1, '#fbe3a4']] : night ? [[0, '#0f1838'], [1, '#2c3f6e']] : o.dusk ? [[0, '#7b6aa8'], [.6, '#e9a08c'], [1, '#f6d6b0']] : [[0, '#a9cfe6'], [1, '#f4ead2']]);
  if (hot) s += sun(820, 330, 210, '#f26b2b', { rays: true, t, rayCol: '#fff3c4', rayOp: .18 }) + circ(820, 330, 260, '#ffd27a', 'opacity=".25"');
  else if (night) { s += moon(830, 300, 90); const R = rng(4); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += cloud(220, 330, .9, '#fbf4e6') + cloud(860, 450, .7, '#fbf4e6');
  s += krMountains(1000, night ? '#26345a' : '#7d8fa0', night ? '#33446e' : '#93a5b4');
  s += krWall(1080);
  s += krPine(60, 1090, 1.0) + krPine(1030, 1090, .9);
  s += krHall(540, 1090, o.hallS ?? .95, { double: true, glow: night });
  s += ground(1080, night ? '#7d7f92' : hot ? '#dccaa4' : '#d3cbbb');
  s += path('M470,1080 L610,1080 L860,1920 L220,1920Z', night ? '#8e90a2' : hot ? '#e8d8b6' : '#e3dccd');
  for (let i = 0; i < 6; i++) { const y = 1110 + i * i * 26; s += stroke(`M-200,${y} L1280,${y}`, '#000', 3, 'opacity=".06"'); }
  if (hot) for (let i = 0; i < 6; i++) s += stroke(`M${100 + i * 170},${1300 + Math.sin(t * 3 + i) * 20} q30,-30 60,0 q30,30 60,0`, '#fff', 5, 'opacity=".3"');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0a1030', 'opacity=".25"');
  return s;
};
BG.throne_room = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5a1f1a');
  s += rect(-200, 0, W + 400, 160, '#2f8a6e') + [...Array(16)].map((_, i) => circ(-160 + i * 90, 80, 22, ['#d63a2f', '#f3efe6', '#3f6fb5', '#e8b730'][i % 4])).join('');
  s += rect(-200, 160, W + 400, 30, '#1d5a48');
  s += irworo(130, 330, 820, 760);
  s += rect(-200, 1250, W + 400, 700, '#a99c86') + [...Array(8)].map((_, i) => stroke(`M${-200 + i * 220},1250 L${-500 + i * 300},1920`, '#8a7e6a', 4)).join('') + stroke('M-200,1250 L1280,1250', '#6e624e', 8);
  if (!o.noThrone) s += throne(540, 1290, 1.05);
  s += rect(-60, 160, 90, 1100, '#b8302b', 'stroke="#7e1f1b" stroke-width="6"') + rect(1050, 160, 90, 1100, '#b8302b', 'stroke="#7e1f1b" stroke-width="6"');
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#0a0614', `opacity="${o.dark}"`);
  return s;
};
BG.kr_room = (t, o = {}) => {
  const night = o.night;
  let s = rect(-200, -200, W + 400, H + 400, '#5a2e1c');
  s += rect(-200, 0, W + 400, 260, '#6e3a22') + rect(-200, 240, W + 400, 30, '#4a2a14');
  s += latticeWall(270, 1300, { paper: night ? '#3a4466' : '#f1e4c8' });
  if (o.window !== false) { // window to the outside (lightning shows through it)
    s += rect(110, 420, 360, 420, night ? '#141d3a' : '#bcd6e6', 'stroke="#6e3a22" stroke-width="20"') + stroke('M290,420 L290,840 M110,630 L470,630', '#6e3a22', 12);
  }
  if (o.books !== false) s += krBooks(860, 1300, 1);
  s += ground(1300, night ? '#8a6a3a' : '#d9a256') + stroke('M-200,1300 L1280,1300', '#8a5a2a', 10);
  for (let i = 0; i < 6; i++) s += stroke(`M${-100 + i * 260},1300 L${-400 + i * 360},1920`, '#b8803a', 5, 'opacity=".6"');
  if (o.candles) s += candle(170, 1260, t) + candle(700, 1260, t);
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0a1030', 'opacity=".3"');
  return s;
};

// ---------- props ----------
PROPS.riceChest = (x, y, s = 1, o = {}) => { // wooden rice chest (dwiju), origin = bottom centre
  let c = rect(-210, -34, 46, 34, '#5e3517') + rect(164, -34, 46, 34, '#5e3517');
  c += rect(-220, -340, 440, 310, '#b07a45', 'stroke="#5e3517" stroke-width="7"');
  for (let i = 1; i < 6; i++) c += stroke(`M${-220 + i * 73},-330 L${-220 + i * 73},-40`, '#8a5a2f', 3, 'opacity=".5"');
  c += rect(-220, -340, 34, 310, '#8a5a2f') + rect(186, -340, 34, 310, '#8a5a2f') + rect(-220, -80, 440, 34, '#8a5a2f');
  c += rect(-130, -320, 260, 110, '#c58c52', 'stroke="#6e4220" stroke-width="5"');
  for (const [cx, cy, sx, sy] of [[-220, -340, 1, 1], [220, -340, -1, 1], [-220, -46, 1, -1], [220, -46, -1, -1]]) c += path(`M${cx},${cy} l${44 * sx},0 l0,${10 * sy} l${-34 * sx},0 l0,${34 * sy} l${-10 * sx},0Z`, '#d9b24a', 'stroke="#8a6a12" stroke-width="3"');
  c += rect(-112, -330, 30, 16, '#d9b24a', 'stroke="#8a6a12" stroke-width="3"') + rect(82, -330, 30, 16, '#d9b24a', 'stroke="#8a6a12" stroke-width="3"');
  c += path('M-26,-232 Q0,-262 26,-232 L22,-196 L-22,-196Z', '#d9b24a', 'stroke="#8a6a12" stroke-width="4"') + circ(0, -222, 6, '#5e3517');
  if (!o.noLid) c += rect(-234, -360, 468, 26, '#8a5a2f', 'rx="5" stroke="#5e3517" stroke-width="5"');
  if (o.ropes) {
    const rp = d => stroke(d, '#a8823a', 16) + stroke(d, '#d9b863', 10) + stroke(d, '#a8823a', 3, 'stroke-dasharray="6 10"');
    c += rp('M-150,-366 L-150,-30') + rp('M150,-366 L150,-30') + rp('M-232,-150 L232,-150');
    c += circ(150, -150, 16, '#c9a35a', 'stroke="#a8823a" stroke-width="4"') + stroke('M150,-150 q30,40 10,80 M150,-150 q-10,50 20,90', '#c9a35a', 8);
  }
  return g(c, `translate(${x},${y}) scale(${s})`);
};
PROPS.riceLid = (x, y, s = 1, open = 1) => { const h = 280 * open; return open <= 0 ? '' : g(rect(-234, -350 - h, 468, h + 10, '#9a6738', 'stroke="#5e3517" stroke-width="6"') + [1, 2, 3, 4, 5].map(i => stroke(`M${-234 + i * 78},${-350 - h} L${-234 + i * 78},-345`, '#7a4a25', 3, 'opacity=".6"')).join('') + rect(-234, -350 - h, 468, 16, '#8a5a2f'), `translate(${x},${y}) scale(${s})`); };
PROPS.flames = (x, y, s = 1, t = 0) => {
  let f = '';
  const fl = (dx, h, w, col, ph) => { const k = 1 + .12 * Math.sin(t * 13 + ph) + .08 * Math.sin(t * 23 + ph); return path(`M${dx - w},0 Q${dx - w * 1.1},${-h * .5 * k} ${dx + Math.sin(t * 7 + ph) * 14},${-h * k} Q${dx + w * 1.1},${-h * .5 * k} ${dx + w},0Z`, col); };
  f += fl(-70, 200, 60, '#e8452b', 1) + fl(70, 220, 60, '#e8452b', 2) + fl(0, 300, 80, '#f26b2b', 3) + fl(-30, 180, 40, '#ffb347', 4) + fl(40, 200, 40, '#ffb347', 5) + fl(0, 120, 30, '#fff1a8', 6);
  return g(ell(0, -100, 260, 220, '#ffb347', 'opacity=".15"') + f, `translate(${x},${y}) scale(${s})`);
};
PROPS.clothesPile = (x, y, s = 1) => g(ell(-80, -30, 140, 50, '#2c3e74', 'stroke="#1a2650" stroke-width="5"') + ell(90, -40, 130, 55, '#c9302c', 'stroke="#7e1f1b" stroke-width="5"') + ell(0, -80, 120, 50, '#3d8a62', 'stroke="#1f5a3e" stroke-width="5"') + ell(-40, -120, 90, 40, '#f3efe6', 'stroke="#c9c0b0" stroke-width="5"') + circ(60, -95, 18, '#e8b730'), `translate(${x},${y}) scale(${s})`);
PROPS.bolt = (x, y, s = 1, op = 1) => g(path('M20,-200 L-60,10 L0,10 L-40,200 L80,-40 L16,-40 L60,-200Z', '#fff36a', 'stroke="#f2c230" stroke-width="6"'), `translate(${x},${y}) scale(${s})`, `opacity="${op}"`);
PROPS.xMark = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(stroke('M-90,-90 L90,90 M90,-90 L-90,90', '#fff', 46) + stroke('M-90,-90 L90,90 M90,-90 L-90,90', '#e8253a', 30), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);
PROPS.krSword = (x, y, s = 1, rot = -30) => g(path('M-10,-30 L-10,-330 Q0,-370 12,-330 L10,-30Z', '#dfe6ee', 'stroke="#6b7682" stroke-width="4"') + rect(-34, -34, 68, 16, '#e8b730', 'rx="6"') + rect(-10, -18, 20, 90, '#5e3517', 'rx="6"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
PROPS.poisonBowl = (x, y, s = 1, t = 0) => g(path('M-90,-10 Q-80,70 0,76 Q80,70 90,-10Z', '#f4f1ea', 'stroke="#3a3a46" stroke-width="6"') + stroke('M-60,30 Q0,46 60,30', '#3f6fb5', 6) + ell(0, -10, 90, 18, '#2a3a1a', 'stroke="#3a3a46" stroke-width="5"') + [0, 1, 2].map(i => stroke(`M${-30 + i * 30},-30 Q${-44 + i * 30 + Math.sin(t * 3 + i) * 10},-70 ${-30 + i * 30},-110`, '#8bd14f', 6, 'opacity=".7"')).join(''), `translate(${x},${y}) scale(${s})`);
PROPS.krCrowd = (t, o = {}) => { // officials in samo hats, seen from behind
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 1, per = o.per || 5, y0 = o.y ?? 1700;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
    const y = y0 + r * 150 + (R() - .5) * 20, sc = (o.s ?? 1) * (1 + r * .18);
    const bow = o.bow ? clamp((t - (o.bowT || 0)) * 3 - i * .1) * 60 : 0;
    const col = ['#2c5a8a', '#3d8a62', '#b8302b', '#6b4a8a', '#2c3e74'][Math.floor(R() * 5)];
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col) + rect(-40, 40, 80, 70, '#1d2a4a', 'opacity=".5"');
    const hy = -70 + bow;
    p += circ(0, hy, 78, '#1f1a1c') + ell(-110, hy - 40, 60, 15, RB_INK) + ell(110, hy - 40, 60, 15, RB_INK) + path(`M-80,${hy - 10} Q-84,${hy - 110} 0,${hy - 112} Q84,${hy - 110} 80,${hy - 10}Z`, RB_INK) + rect(-56, hy - 150, 112, 70, RB_INK, 'rx="22"');
    s += g(p, `translate(${x},${y}) scale(${sc})`);
  }
  return s;
};
const RB_SIL = '<defs><filter id="rbsil"><feColorMatrix type="matrix" values="0 0 0 0 0.18  0 0 0 0 0.08  0 0 0 0 0.05  0 0 0 0.9 0"/></filter></defs>';

// =====================================================================
// Cast
// =====================================================================
const PRINCE = { outfit: 'gonryong', robe: '#2c3e74', hair: 'short', hat: 'ikseon' };
const PRINCE_W = { outfit: 'whiterobe', hair: 'sangtu', pattern: 'none', robe: '#f1ece1', belt: '#c9c0b0', collar: '#ffffff' };
const KING = { outfit: 'gonryong', robe: '#c9302c', hair: 'short', hat: 'ikseon', beard: 'royal', beardColor: '#d9d4cc', browColor: '#d9d4cc' };
const BOY = { outfit: 'gonryong', robe: '#3d8a62', hair: 'short', hat: 'ikseon' };
const BOYKING = { outfit: 'gonryong', robe: '#c9302c', hair: 'short', hat: 'ikseon', beard: 'stache' };
const MOTHER = { outfit: 'hanbok', robe: '#6b4a8a', jeogori: '#f3e2b8', hair: 'jjok', hairColor: '#6e6a70', goreum: '#8e1f1b' };
const GUARD = { outfit: 'kimono', pattern: 'none', robe: '#2f4f8f', belt: '#c9302c', collar: '#c9302c', hair: 'short', hat: 'jeollip', props: ['spear'], beard: 'stache' };
const OFFICIAL = { outfit: 'official', robe: '#2c5a8a', hair: 'short', hat: 'samo', beard: 'stache' };
const YANGBAN = { outfit: 'kimono', pattern: 'none', robe: '#e6eef2', belt: '#c9302c', collar: '#ffffff', hair: 'sangtu', hat: 'gat' };
const SERVANT = { outfit: 'kimono', pattern: 'none', robe: '#8a9a6a', belt: '#5a6a3a', collar: '#f3efe6', hair: 'sangtu' };

// chest positions used by several shots
const knockDx = (t, t0) => { let d = 0; for (const k of [0, .32, .64]) { const q = t - t0 - k; if (q > 0 && q < .2) d += Math.sin(q * 90) * 10 * (1 - q / .2); } return d; };

window.STORY = {
  title: 'The Rice Box Prince',
  musicFlavor: 'china',   // closest East Asian palette
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: PRINCE, heroW: PRINCE_W, king: KING, boy: BOY, boyking: BOYKING, mother: MOTHER,
    guardA: GUARD, guardB: { ...GUARD, beard: null, robe: '#2a4680' }, guardC: { ...GUARD }, guardD: { ...GUARD, beard: null },
    offA: OFFICIAL, offB: { ...OFFICIAL, robe: '#3d8a62', beard: null }, yangA: YANGBAN, yangB: { ...YANGBAN, robe: '#d9e4f0', beard: 'stache' }, servant: SERVANT,
  },
  captions: {
    skip: ['The Rice Box Prince'],
    red: ['you have to live one', 'so cooked', 'no rice', 'is knocking', 'your fault', 'make the king angry', 'pile after pile', 'turns dark', 'never loved me', 'an illness', 'nobody helped',
      'kill the king', 'Save my grandson', 'dies too', 'get in', 'let my dad live', 'tie the lid shut', "That's you", 'No water', 'nobody answers', 'with sorrow', { p: 'Prince Sado', all: true }],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Rice Box Prince-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE RICE BOX PRINCE', halo: true, bg: '#6e1a1a', char: { ...PRINCE, expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, outfit: 'kimono', pattern: 'none', robe: '#2e8b7a', hat: null, hair: 'topknot', expr: 'grimace' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'] } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Rice Box Prince-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => PROPS.riceChest(540, 1260, .9, { ropes: true }),
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.1, expr: 'scared', pose: 'stand',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE RICE BOX', 'PRINCE'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'A rice box sits', bg: 'palace', music: 'dark',
      cam: { s0: 1.0, s1: 1.12, oy: 1600 },
      front: (t) => PROPS.riceChest(540, 1720, 1.25),
      sfx: [{ at: 'rice box', name: 'thud', gain: -6 }, { at: 'no rice', name: 'tick', gain: -4 }],
    },
    { at: 'Guards surround it', bg: 'palace',
      cam: { s0: 1.05, s1: 1.14, oy: 1500 },
      actors: [
        { id: 'guardC', x: 330, y: 1400, s: .7, expr: 'neutral', z: 1 },
        { id: 'guardD', x: 750, y: 1400, s: .7, expr: 'neutral', flip: true, z: 1, keys: [{ at: 'knocking', expr: 'shocked' }] },
        { id: 'guardA', x: 150, y: 1800, s: 1.2, expr: 'neutral', look: 1, z: 5, keys: [{ at: 'knocking', expr: 'scared' }, { at: 'knocking', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'guardB', x: 930, y: 1800, s: 1.2, expr: 'neutral', look: -1, flip: true, z: 5, keys: [{ at: 'knocking', expr: 'scared' }] }],
      front: (t, lt, sh) => PROPS.riceChest(540 + knockDx(t, sh.R('knocking')), 1700, 1.0, { ropes: true }),
      sfx: [{ at: 'knocking', name: 'thud', gain: -2 }, { at: 'knocking+0.32', name: 'thud', gain: -4 }, { at: 'knocking+0.64', name: 'thud', gain: -3 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Korea', bg: 'palace', bgo: { hallS: 1.0 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'offA', x: 380, y: 1560, s: .7, expr: 'neutral', pose: 'pray' },
        { id: 'offB', x: 700, y: 1560, s: .7, expr: 'neutral', pose: 'pray' }],
      overlays: [{ type: 'location', title: 'KOREA', sub: '1735', y: 170 }],
    },
    { at: "You're a prince", bg: 'throne_room',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.5, expr: 'happy', keys: [{ at: 'prince', fx: 'hop', dur: .35, amp: 40 }] }],
      particles: [{ kind: 'sparkles', n: 14, seed: 4 }],
      sfx: [{ at: 'prince', name: 'sparkle', gain: -6 }],
    },
    { at: 'Your dad is the king', bg: 'throne_room',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'king', x: 600, y: 1300, s: 1.05, expr: 'neutral', z: 1 },
        { id: 'hero', x: 290, y: 1820, s: 1.2, expr: 'happy', lookY: -1, look: 1, z: 5, keys: [{ at: 'proud', fx: 'hop', dur: .35, amp: 30 }] }],
      sfx: [{ at: 'king', name: 'gong', gain: -10 }],
    },
    { at: 'But you read too slow', bg: 'kr_room', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 520, y: 1780, s: 1.5, pose: 'hold', props: ['book'], expr: 'worried', look: -1 }],
      sfx: [{ at: 'slow', name: 'tick', gain: -6 }],
    },
    { at: 'You answer wrong', bg: 'kr_room',
      cam: { s0: 1.2, s1: 1.26, oy: 950 },
      actors: [{ id: 'king', x: 560, y: 1860, s: 1.55, expr: 'angry', pose: 'point', flip: true, keys: [{ at: 'wrong', fx: 'shake', dur: .35, amp: 10 }] }],
      overlays: [{ type: 'poster', at: 'wrong', lines: [['WRONG!', 'r']], sizes: [190], y: 140 }],
      sfx: [{ at: 'wrong$', name: 'boom', gain: -6 }],
    },
    { at: 'Even a storm', bg: 'kr_room', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'king', x: 760, y: 1780, s: 1.3, expr: 'angry', pose: 'point', flip: true, z: 2 },
        { id: 'hero', x: 280, y: 1800, s: 1.25, expr: 'shocked', z: 3, keys: [{ at: 'fault', expr: 'scared' }] }],
      front: (t, lt, sh) => { const k = t - sh.R('storm'); return k > 0 && k < .5 ? PROPS.bolt(290, 630, .9, 1 - k * 2) : ''; },
      overlays: [{ type: 'flash', at: 'storm', dur: .3, color: '#fff' }],
      sfx: [{ at: 'storm$', name: 'boom', gain: -4 }],
    },
    { at: 'He yells at you', bg: 'throne_room', trans: 'whip',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [
        { id: 'king', x: 540, y: 1330, s: 1.0, expr: 'angry', pose: 'point', talk: true, keys: [{ at: 'public$', talk: false }] },
        { id: 'hero', x: 540, y: 1600, s: .8, expr: 'sad', pose: 'seated', z: 3 }],
      front: (t) => PROPS.krCrowd(t, { per: 5, y: 1760, s: .95, seed: 3 }),
      shakes: [{ at: 'yells', amp: 8, dur: .3 }],
      sfx: [{ at: 'yells$', name: 'boom', gain: -8 }],
    },
    { at: "So there's one rule", bg: 'kr_room',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, expr: 'worried', keys: [{ at: 'Never', expr: 'scared' }, { at: 'Never', fx: 'hop', dur: .3, amp: 25 }] }],
      overlays: [{ type: 'poster', at: 'Never', lines: [['NEVER MAKE', 'w'], ['THE KING', 'w'], ['ANGRY', 'r']], sizes: [110, 110, 170], y: 110 }],
    },
    { at: 'But the fear gets', bg: 'sunvoid', bgo: { top: '#24123a', bot: '#0e0818', sunCol: '#5a2a6e' }, music: 'dark',
      cam: { s0: 1.15, s1: 1.3, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.55, expr: 'scared', shiver: 2, keys: [{ at: 'head', fx: 'shiver', dur: 1.2, amp: 6 }] }],
      sfx: [{ at: 'head', name: 'riser', gain: -10 }],
    },
    { at: 'When it thunders', bg: 'kr_room', bgo: { night: true, candles: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 820, y: 1720, s: 1.15, rot: -90, expr: 'scared', shiver: 3, noBob: true }],
      front: (t, lt, sh) => { const k = t - sh.R('thunders'); return k > 0 && k < .6 ? PROPS.bolt(290, 630, .9, 1 - k / .6) : ''; },
      overlays: [{ type: 'flash', at: 'thunders', dur: .35, color: '#fff' }],
      sfx: [{ at: 'thunders$', name: 'boom', gain: -3 }],
    },
    { at: 'Even clothes scare you', bg: 'kr_room',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'heroW', x: 330, y: 1800, s: 1.3, expr: 'scared', look: 1 }],
      back: (t) => { // royal robe on a stand
        return g(stroke('M0,0 L0,-760 M-250,-720 L250,-720', '#6e3a22', 16) + path('M-230,-720 L230,-720 L250,-560 L130,-560 L140,-160 L-140,-160 L-130,-560 L-250,-560Z', '#2c3e74', 'stroke="#1a2650" stroke-width="6"') + circ(0, -560, 46, '#e8b730', 'stroke="#a8780f" stroke-width="4"'), 'translate(780,1760)');
      },
      sfx: [{ at: 'clothes', name: 'uhoh', gain: -8 }],
    },
    { at: 'You burn pile after pile', bg: 'kr_room', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'heroW', x: 260, y: 1800, s: 1.2, expr: 'sad', look: 1 }],
      front: (t) => PROPS.clothesPile(720, 1780, 1.2) + PROPS.flames(720, 1720, 1.1, t),
      particles: [{ kind: 'embers', n: 30, seed: 5 }],
      sfx: [{ at: 'burn', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'The fear turns dark', bg: 'sunvoid', bgo: { top: '#3a0c12', bot: '#12040a', sunCol: '#7a1a1a' },
      cam: { s0: 1.25, s1: 1.4, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.6, expr: 'grimace', shiver: 1 }],
      overlays: [{ type: 'fadeblack', at: 'dark', out: true, dur: 1.6 }],
      sfx: [{ at: 'dark', name: 'riser', gain: -8 }],
    },
    { at: 'You start hurting people', bg: 'kr_room', bgo: { night: true, window: false, books: false },
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => {
        const hit = clamp((t - sh.R('hurting')) / .25);
        let s = rect(90, 420, 900, 1000, '#ffc66a') + rect(90, 420, 900, 1000, '#fff2c0', `opacity="${.25 + .08 * Math.sin(t * 9)}"`);
        s += RB_SIL + g(CharSvg({ ...PRINCE, x: 400, y: 1400, s: 1.05, pose: 'swing', t, rot: -6 * hit }) + CharSvg({ ...SERVANT, x: 730, y: 1400, s: .95, pose: 'cover', flip: true, t, rot: 10 * hit }), '', 'filter="url(#rbsil)"');
        for (let x = 90; x <= 990; x += 75) s += rect(x - 4, 420, 8, 1000, '#6e3a22');
        s += rect(90, 680, 900, 8, '#6e3a22') + rect(90, 1160, 900, 8, '#6e3a22') + rect(80, 410, 920, 1020, 'none', 'stroke="#4a2a14" stroke-width="26"');
        return s;
      },
      sfx: [{ at: 'hurting', name: 'thud', gain: -10 }],
    },
    { at: 'Your dad asks why', bg: 'throne_room', bgo: { dark: .2 },
      cam: { s0: 1.15, s1: 1.2, oy: 1000 },
      actors: [
        { id: 'king', x: 260, y: 1880, s: 1.4, expr: 'worried', talk: true, keys: [{ at: 'why$', talk: false }, { at: 'loved', expr: 'shocked' }] },
        { id: 'hero', x: 820, y: 1880, s: 1.4, expr: 'sad', flip: true, look: -1, keys: [{ at: 'You say', talk: true, tears: true }, { at: 'loved me$', talk: false }] }],
      sfx: [{ at: 'loved', name: 'sad', gain: -8 }],
    },
    { at: "Today, we'd call it", bg: 'sunvoid', bgo: { top: '#2a3a6a', bot: '#141c3a', sunCol: '#4a6aa8' }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'heroW', x: 540, y: 1700, s: 1.3, pose: 'seated', expr: 'sad', tears: true }],
      particles: [{ kind: 'dust', n: 30, seed: 6 }],
    },
    { at: 'Back then, nobody helped', bg: 'throne_room', bgo: { dark: .45 },
      cam: { s0: 1.0, s1: .94, oy: 1300 },
      actors: [{ id: 'heroW', x: 540, y: 1560, s: .7, pose: 'seated', expr: 'sad' }],
      front: (t) => PROPS.krCrowd(t, { per: 5, y: 1790, s: .95, seed: 8 }),
    },
    { at: 'Then a rumor spreads', bg: 'palace', bgo: { night: true }, music: 'dark', trans: 'whip',
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [
        { id: 'yangA', x: 330, y: 1840, s: 1.35, expr: 'smug', look: 1, talk: true, keys: [{ at: 'spreads$', talk: false }] },
        { id: 'yangB', x: 760, y: 1840, s: 1.35, expr: 'shocked', flip: true, look: -1 }],
      overlays: [{ type: 'bubble', at: 'rumor', until: 'The prince', text: 'PSST...', x: 360, y: 880 }],
    },
    { at: 'The prince wants', bg: 'throne_room', bgo: { dark: .3 },
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      actors: [{ id: 'king', x: 540, y: 1880, s: 1.6, expr: 'neutral', keys: [{ at: 'kill', expr: 'shocked' }, { at: 'kill', fx: 'shake', dur: .4, amp: 12 }] }],
      shakes: [{ at: 'kill', amp: 12, dur: .3 }],
      sfx: [{ at: 'kill$', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'Your own mother', bg: 'throne_room', bgo: { dark: .2 },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'king', x: 800, y: 1780, s: 1.25, expr: 'worried', flip: true, look: -1 },
        { id: 'mother', x: 300, y: 1800, s: 1.25, expr: 'sad', pose: 'pray', look: 1, talk: true, keys: [{ at: 'grandson$', talk: false }] },
        { id: 'boy', x: 540, y: 1840, s: .8, expr: 'worried', opacity: 0, z: 9, keys: [{ at: 'grandson', opacity: 1, dur: .25 }, { at: 'grandson', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'grandson', name: 'pop', gain: -6 }],
    },
    { at: 'But if you die', bg: 'sunvoid', bgo: { top: '#3a0c12', bot: '#1a0608', sunCol: '#8e1f1b' },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 380, y: 1780, s: 1.35, expr: 'worried', look: 1, keys: [{ at: 'dies too', expr: 'scared' }] },
        { id: 'boy', x: 720, y: 1800, s: .95, expr: 'happy', look: -1, lookY: -1, keys: [{ at: 'dies too', expr: 'scared' }, { at: 'dies too', fx: 'hop', dur: .3, amp: 20 }] }],
      sfx: [{ at: 'dies too$', name: 'boom', gain: -6 }],
    },
    { at: 'So no sword', bg: 'throne_room', bgo: { dark: .25 },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'guardA', x: 200, y: 1800, s: 1.15, expr: 'neutral', props: [], look: 1, keys: [{ at: 'Nobody', pose: 'armsUp', expr: 'scared' }] },
        { id: 'guardB', x: 880, y: 1800, s: 1.15, expr: 'neutral', props: [], flip: true, look: -1, keys: [{ at: 'Nobody', pose: 'armsUp', expr: 'scared' }] },
        { id: 'hero', x: 540, y: 1760, s: 1.2, expr: 'worried', z: 3 }],
      front: (t, lt, sh) => {
        const a = sh.R('sword'), b = sh.R('poison');
        let s = '';
        if (t > a - .1) s += PROPS.krSword(300, 760, 1.1 * Ease.back(clamp((t - a + .1) / .25)), -40) + PROPS.xMark(300, 600, 1.2, (t - a) / .25);
        if (t > b - .1) s += PROPS.poisonBowl(790, 640, 1.4 * Ease.back(clamp((t - b + .1) / .25)), t) + PROPS.xMark(790, 600, 1.2, (t - b) / .25);
        return s;
      },
      sfx: [{ at: 'sword', name: 'slash', gain: -4 }, { at: 'poison', name: 'pop' }],
    },
    { at: 'Instead, they bring', bg: 'palace',
      cam: { s0: 1.0, s1: 1.06, oy: 1500 },
      actors: [
        { id: 'hero', x: 170, y: 1800, s: 1.15, expr: 'scared', look: 1 },
        { id: 'guardC', x: 1300, y: 1740, s: 1.0, props: [], pose: 'hold', expr: 'neutral', flip: true, z: 1, keys: [{ at: 0, x: 1300 }, { at: 1.0, x: 900, dur: 1.0, ease: 'out' }] }],
      front: (t, lt) => PROPS.riceChest(lerp(1100, 680, Ease.out(clamp(lt / 1.0))), 1760, .9),
      sfx: [{ at: 'rice box', name: 'thud', gain: -4 }],
    },
    { at: 'And your dad says', bg: 'palace',
      cam: { s0: 1.25, s1: 1.3, oy: 950 },
      actors: [{ id: 'king', x: 540, y: 1880, s: 1.6, expr: 'angry', pose: 'point', talk: true, keys: [{ at: 'get in$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'get in', text: 'GET IN.', x: 760, y: 700 }],
      sfx: [{ at: 'get in$', name: 'boom', gain: -4 }],
    },
    { at: 'Your son is nine', bg: 'palace',
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'boy', x: 540, y: 1840, s: 1.35, expr: 'sad', tears: true, pose: 'pray', keys: [{ at: 'He begs', pose: 'armsUp', expr: 'scared' }, { at: 'please', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'nine', until: 'He begs', text: '9 YEARS OLD', size: 120, y: 170 }, { type: 'bubble', at: 'please', text: 'PLEASE!', x: 760, y: 760 }],
      sfx: [{ at: 'nine', name: 'pop', gain: -6 }],
    },
    { at: 'You climb in', bg: 'palace', music: 'dark',
      cam: { s0: 1.05, s1: 1.12, oy: 1500 },
      back: (t, lt, sh) => { const k = clamp((t - sh.R('tie')) / .35); return PROPS.riceLid(540, 1760, 1.1, 1 - k); },
      actors: [{ id: 'heroW', x: 540, y: 1700, s: 1.2, expr: 'scared', lookY: -1, z: 1, shadow: false, keys: [{ at: 'tie', y: 1980, dur: .3 }, { at: 'tie$', opacity: 0, dur: .1 }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('tie')) / .35), r = t > sh.R('shut'); return PROPS.riceChest(540, 1760, 1.1, { noLid: k < 1, ropes: r }) + (k >= 1 ? '' : ''); },
      shakes: [{ at: 'tie+0.3', amp: 14, dur: .3 }],
      sfx: [{ at: 'tie+0.3', name: 'thud' }, { at: 'shut', name: 'whoosh', gain: -6 }],
    },
    { at: 'That knocking', bg: 'palace', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.15, oy: 1500 },
      actors: [
        { id: 'guardA', x: 150, y: 1800, s: 1.2, expr: 'scared', look: 1, z: 5 },
        { id: 'guardB', x: 930, y: 1800, s: 1.2, expr: 'scared', look: -1, flip: true, z: 5 }],
      front: (t, lt, sh) => PROPS.riceChest(540 + knockDx(t, sh.R('knocking')) + knockDx(t, sh.R("That's you")), 1700, 1.0, { ropes: true }),
      sfx: [{ at: 'knocking', name: 'thud', gain: -4 }, { at: 'knocking+0.32', name: 'thud', gain: -6 }, { at: "That's you", name: 'reveal_hit', gain: -5 }],
    },
    { at: "It's July", bg: 'palace', bgo: { hot: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1500 },
      actors: [
        { id: 'guardC', x: 160, y: 1800, s: 1.1, expr: 'sick', sweat: true, z: 5 },
        { id: 'guardD', x: 920, y: 1800, s: 1.1, expr: 'sick', sweat: true, flip: true, z: 5 }],
      front: (t) => PROPS.riceChest(540, 1700, 1.0, { ropes: true }),
      sfx: [{ at: 'hot', name: 'whoosh', gain: -10 }],
    },
    { at: 'Every day, they call', bg: 'palace', bgo: { hot: true },
      cam: { s0: 1.1, s1: 1.15, oy: 1400 },
      actors: [{ id: 'guardA', x: 220, y: 1800, s: 1.2, expr: 'neutral', look: 1, talk: true, keys: [{ at: 'name$', talk: false }] }],
      front: (t, lt, sh) => PROPS.riceChest(680 + knockDx(t, sh.R('You answer')), 1720, 1.0, { ropes: true }),
      overlays: [{ type: 'bubble', at: 'call', until: 'You answer', text: 'PRINCE?', x: 360, y: 820 }, { type: 'day', at: 'Every', from: 1, to: 7, countDur: 2.0, y: 140 }],
      sfx: [{ at: 'You answer', name: 'thud', gain: -4 }, { at: 'You answer+0.32', name: 'thud', gain: -6 }],
    },
    { at: 'On day eight', bg: 'palace', bgo: { night: true }, music: null,
      cam: { s0: 1.0, s1: 1.1, oy: 1500 },
      actors: [{ id: 'guardA', x: 220, y: 1800, s: 1.2, expr: 'neutral', look: 1, keys: [{ at: 'nobody', expr: 'sad' }] }],
      front: (t) => PROPS.riceChest(680, 1720, 1.0, { ropes: true }),
      overlays: [{ type: 'day', at: 'day eight', from: 8, to: 8, countDur: .1, y: 140 }, { type: 'bubble', at: 'day eight$', until: 'nobody', text: 'PRINCE?', x: 360, y: 820 }],
      sfx: [{ at: 'answers$', name: 'sad', gain: -6 }],
    },
    { at: 'Your dad gives you', bg: 'kr_room', bgo: { night: true, candles: true }, music: 'dark',
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [{ id: 'king', x: 540, y: 1840, s: 1.45, expr: 'sad', props: ['brush'], keys: [{ at: 'sorrow', tears: true }] }],
      overlays: [{ type: 'label', at: 'Sado', text: 'SADO', size: 170, y: 170 }],
      sfx: [{ at: 'Sado', name: 'gong', gain: -6 }],
    },
    { at: 'Fourteen years later', bg: 'throne_room', music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [{ id: 'boyking', x: 540, y: 1320, s: 1.0, expr: 'serene' }],
      front: (t, lt, sh) => PROPS.krCrowd(t, { per: 5, y: 1780, s: .95, seed: 12, bow: true, bowT: sh.R('becomes king') }),
      overlays: [{ type: 'label', at: 'Fourteen', text: '14 YEARS LATER', size: 110, y: 170 }],
      sfx: [{ at: 'becomes king', name: 'fanfare', gain: -6 }],
    },
    { at: 'And he tells everyone', bg: 'throne_room',
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .1, t),
      actors: [{ id: 'boyking', x: 540, y: 1880, s: 1.6, expr: 'neutral', talk: true, keys: [{ at: 'Sado$', talk: false }, { at: 'Sado$', expr: 'serene', tears: true }] }],
      sfx: [{ at: 'son of', name: 'sparkle', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'palace', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.15, oy: 1500 },
      front: (t) => PROPS.riceChest(540, 1700, .9),
    },
    { at: 'Just look up', bg: 'palace', bgo: { night: true },
      cam: { s0: 1.2, s1: 1.32, oy: 1500 },
      front: (t, lt, sh) => PROPS.riceChest(540 + knockDx(t, sh.R('Sado$+0.45')), 1720, 1.0),
      overlays: [{ type: 'search', at: 'Just look', text: 'PRINCE SADO', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Sado$+0.45', name: 'thud', gain: -2 }, { at: 'Sado$+0.77', name: 'thud', gain: -3 }],
    },
  ],
};
