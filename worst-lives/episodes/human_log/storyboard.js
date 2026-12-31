// THE HUMAN LOG (human_log) — the channel's "???" special. Unit 731, Pingfang (near Harbin), China, 1940-1945.
// Solemn episode: nothing graphic is ever shown. Everything is implied: numbers, empty beds, a door, the smokestack.
// Episode-only art (backgrounds, props, hats, outfits) is defined at the top (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
const HL_INK = '#2a1a10';
const KHAKI = '#7b7348', PRISON = '#8a98ad';

function star5(x, y, r, col, line) {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ',' + (y + Math.sin(a) * rr).toFixed(1); }
  return path(d + 'Z', col, line ? `stroke="${line}" stroke-width="3"` : '');
}

// ---------------- wheel: segment 0 is the mystery, with a halo ----------------
const _CharHL = Char;
Char = o => {
  if (o.mysteryShape) { // same shadow figure as the engine's '???' wedge
    return ell(0, -230, 150, 190, '#0b0508', 'opacity=".92"') + ell(-40, -280, 16, 9, '#ff2a2a') + ell(40, -280, 16, 9, '#ff2a2a') + ell(-40, -280, 34, 20, '#ff2a2a', 'opacity=".25"') + ell(40, -280, 34, 20, '#ff2a2a', 'opacity=".25"');
  }
  if (o.sil) { // full silhouette of a character + glowing red eyes
    const body = _CharHL({ ...o, sil: false, tag: null });
    const eyesG = [-42.6, 42.6].map(x => ell(x, -399, 18, 11, '#ff2a2a') + ell(x, -399, 40, 24, '#ff2a2a', 'opacity=".22"')).join('');
    return `<defs><filter id="silF"><feColorMatrix type="matrix" values="0 0 0 0 .05  0 0 0 0 .02  0 0 0 0 .03  0 0 0 1 0"/></filter></defs>` + g(body, '', 'filter="url(#silF)"') + (o.redEyes ? eyesG : '');
  }
  return _CharHL(o);
};
const _marqueeHL = marquee;
marquee = (t, text) => _marqueeHL(t, (typeof INTRO_T !== 'undefined' && INTRO_T && t > INTRO_T.land + .35) ? '???' : text);

// ---------------- hats + glasses ----------------
const _hatHL = hat;
hat = (o, r) => {
  let s = '';
  if (o.glasses) s += circ(-r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2a2a" stroke-width="7"') + circ(r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2a2a" stroke-width="7"') + stroke(`M${-r * .1},${-r * .12} L${r * .1},${-r * .12}`, '#2a2a2a', 6);
  if (o.mustache) s += path(`M0,${r * .3} Q${-r * .3},${r * .2} ${-r * .42},${r * .4} Q${-r * .2},${r * .36} 0,${r * .38} Q${r * .2},${r * .36} ${r * .42},${r * .4} Q${r * .3},${r * .2} 0,${r * .3}Z`, '#1f1a1c');
  switch (o.hat) {
    case 'fieldcap': { // Imperial Japanese Army field cap: khaki, small brim, yellow star
      const c = o.capColor || KHAKI, d = shade(c, -.32);
      return s + path(`M${-r * .98},${-r * .32} Q${-r * 1.02},${-r * 1.22} 0,${-r * 1.24} Q${r * 1.02},${-r * 1.22} ${r * .98},${-r * .32}Z`, c, `stroke="${d}" stroke-width="5"`)
        + rect(-r * 1.0, -r * .46, r * 2.0, r * .16, d, 'rx="5"')
        + path(`M${-r * .8},${-r * .36} Q0,${-r * .12} ${r * .8},${-r * .36} Q0,${-r * .26} ${-r * .8},${-r * .36}Z`, shade(c, -.5))
        + stroke(`M${-r * .3},${-r * 1.18} L${-r * .2},${-r * .5} M${r * .3},${-r * 1.18} L${r * .2},${-r * .5}`, d, 3, 'opacity=".5"')
        + star5(0, -r * .78, r * .17, '#f2c230', '#b88a12');
    }
    case 'peaked': { // US officer's peaked cap
      const c = o.capColor || '#6e6a48', d = shade(c, -.35);
      return s + path(`M${-r * 1.18},${-r * .78} Q0,${-r * 1.32} ${r * 1.18},${-r * .78} L${r * .92},${-r * .52} L${-r * .92},${-r * .52}Z`, c, `stroke="${d}" stroke-width="5"`)
        + rect(-r * .94, -r * .66, r * 1.88, r * .2, d, 'rx="4"')
        + path(`M${-r * .9},${-r * .5} Q0,${-r * .22} ${r * .9},${-r * .5} Q0,${-r * .4} ${-r * .9},${-r * .5}Z`, '#2a2622')
        + circ(0, -r * .82, r * .13, '#e2b33c', 'stroke="#a8801a" stroke-width="3"');
    }
    case 'fedora': {
      const c = o.capColor || '#4a3e36', d = shade(c, -.35);
      return s + path(`M${-r * .8},${-r * .55} Q${-r * .82},${-r * 1.38} 0,${-r * 1.22} Q${r * .82},${-r * 1.38} ${r * .8},${-r * .55}Z`, c, `stroke="${d}" stroke-width="5"`)
        + rect(-r * .82, -r * .74, r * 1.64, r * .18, d)
        + ell(0, -r * .56, r * 1.28, r * .17, c, `stroke="${d}" stroke-width="5"`);
    }
    default: return s + _hatHL(o, r);
  }
};

// ---------------- outfits ----------------
OUTFITS.prison = { robe: PRISON, belt: '#6f7c90', collar: '#a7b4c6' };
OUTFITS.jacket = { robe: '#2e5d7a', belt: '#2e5d7a', collar: '#2e5d7a' };
OUTFITS.ija = { robe: KHAKI, belt: '#5a3d22', collar: KHAKI };
OUTFITS.labcoat = { robe: '#f2f1ea', belt: '#f2f1ea', collar: '#cfdbe6' };
OUTFITS.usarmy = { robe: '#6e6a48', belt: '#5a4a2e', collar: '#d8c79a' };
OUTFITS.overcoat = { robe: '#5b4b40', belt: '#5b4b40', collar: '#e9e2d0' };
const HL_BASE = { prison: 'tunic', jacket: 'tunic', ija: 'tunic', labcoat: 'suit', usarmy: 'suit', overcoat: 'suit' };

function tagSvg(txt, x = 0, y = -217, s = 1) {
  return g(rect(-48, -30, 96, 60, '#f6f2e4', `rx="5" stroke="${HL_INK}" stroke-width="5"`) + TXT(0, 18, 46, HL_INK, txt), `translate(${x},${y}) scale(${s})`);
}

const _bodyHL = body;
body = o => {
  const out = o.outfit;
  if (!HL_BASE[out]) return _bodyHL(o);
  const def = OUTFITS[out], robe = o.robe || def.robe;
  let s = _bodyHL({ ...o, outfit: HL_BASE[out], robe, belt: o.belt || def.belt, collar: o.collar || def.collar, pattern: 'none' });
  const top = -300, d = shade(robe, -.32);
  if (out === 'prison') {
    s += stroke(`M0,${top + 8} L0,${top + 128}`, d, 4) + [0, 1, 2].map(i => circ(10, top + 30 + i * 34, 5, d)).join('');
    s += path(`M-34,${top + 2} L0,${top + 36} L34,${top + 2}Z`, shade(robe, -.18));
  }
  if (out === 'jacket') {
    s += rect(-42, top - 8, 84, 24, d, 'rx="8"');
    for (let i = 0; i < 4; i++) s += stroke(`M-22,${top + 34 + i * 26} L22,${top + 34 + i * 26}`, '#e3d3a8', 6) + circ(0, top + 34 + i * 26, 6, '#e3d3a8');
  }
  if (out === 'ija') {
    s += rect(-44, top - 10, 88, 28, d, 'rx="6"') + rect(-40, top - 6, 24, 20, '#c9302c', 'rx="3"') + rect(16, top - 6, 24, 20, '#c9302c', 'rx="3"');
    s += [0, 1, 2, 3].map(i => circ(0, top + 36 + i * 28, 6, '#c9a227')).join('');
    s += rect(-62, top + 44, 40, 30, 'none', `stroke="${d}" stroke-width="4"`) + rect(22, top + 44, 40, 30, 'none', `stroke="${d}" stroke-width="4"`);
  }
  if (out === 'labcoat') s += rect(-62, -150, 34, 30, '#e2e0d6', 'rx="4"') + stroke('M-58,-150 L-34,-150', '#4a7cc0', 4) + [0, 1, 2].map(i => circ(36, -250 + i * 50, 6, '#c9c5b8')).join('');
  if (out === 'usarmy') s += path(`M-8,${top + 20} L8,${top + 20} L12,${top + 110} L0,${top + 126} L-12,${top + 110}Z`, '#4f4b30') + rect(-62, top + 50, 40, 30, 'none', `stroke="${d}" stroke-width="4"`) + rect(22, top + 50, 40, 30, 'none', `stroke="${d}" stroke-width="4"`) + [0, 1, 2].map(i => circ(30, top + 140 + i * 40, 6, '#c9a227')).join('');
  if (out === 'overcoat') s += path(`M-30,${top} L-64,${top + 60} L-20,${top + 140}Z M30,${top} L64,${top + 60} L20,${top + 140}Z`, d) + [0, 1].map(i => circ(-36, top + 170 + i * 50, 7, d) + circ(36, top + 170 + i * 50, 7, d)).join('');
  if (o.scarf) s += rect(-58, top - 14, 116, 34, '#b8302b', 'rx="14" stroke="#7e1a16" stroke-width="4"') + path(`M22,${top + 14} L52,${top + 110} L24,${top + 104} L6,${top + 16}Z`, '#b8302b', 'stroke="#7e1a16" stroke-width="4"');
  if (o.tag) s += tagSvg(o.tag);
  return s;
};

// ---------------- hand props ----------------
function riceBowl(t) {
  return path('M-70,-6 Q0,80 70,-6Z', '#eef3f6', 'stroke="#5a7da0" stroke-width="5"') + stroke('M-56,22 Q0,44 56,22', '#5a7da0', 4)
    + path('M-62,-6 Q-40,-50 0,-52 Q40,-50 62,-6Z', '#fbfaf3', 'stroke="#d8d2c0" stroke-width="3"')
    + [0, 1, 2].map(i => stroke(`M${-25 + i * 25},-60 Q${-35 + i * 25 + Math.sin(t * 3 + i) * 10},-95 ${-25 + i * 25},-130`, '#ffffff', 5, 'opacity=".55"')).join('');
}
function clipboardSvg(k = 1) {
  return rect(-58, -78, 116, 156, '#8a5a2b', 'rx="8" stroke="#5e3517" stroke-width="5"') + rect(-46, -62, 92, 130, '#f6f2e4') + rect(-24, -88, 48, 22, '#b8c0c8', 'rx="5" stroke="#6b7682" stroke-width="3"')
    + [0, 1, 2, 3, 4].map(i => stroke(`M-34,${-40 + i * 22} L${22 - (i % 2) * 16},${-40 + i * 22}`, '#5a6a7a', 4, `opacity="${clamp(k * 5 - i)}"`)).join('');
}
function paperStack(n = 6, col = '#f3ead6') {
  let s = '';
  for (let i = 0; i < n; i++) s += rect(-90 + (i % 2) * 6, -i * 14, 180, 16, i % 3 === 2 ? '#e6dcc2' : col, `rx="3" stroke="#a8977a" stroke-width="3"`);
  return s + rect(-70, -n * 14 - 6, 140, 12, '#b8302b', 'rx="3"');
}
const _propsHL = propsSvg;
propsSvg = (o, front) => {
  let s = _propsHL(o, front);
  if (!front) return s;
  const P = o.props || [], [hx, hy] = handPositions(o)[1], t = o.t || 0;
  if (P.includes('stetho')) s += stroke('M-40,-296 Q-64,-210 -12,-196', '#2a2a2a', 7) + stroke('M40,-296 Q64,-210 12,-196', '#2a2a2a', 7) + circ(0, -192, 15, '#b8c0c8', 'stroke="#2a2a2a" stroke-width="5"');
  if (P.includes('rice')) s += g(riceBowl(t), `translate(0,${o.pose === 'seated' ? -100 : -170})`);
  if (P.includes('clipboard')) s += g(clipboardSvg(o.write ?? 1), `translate(${hx - 30},${hy - 40}) rotate(-6)`);
  if (P.includes('suitcase')) s += g(rect(-62, 0, 124, 92, '#7a4a2a', 'rx="10" stroke="#4a2a14" stroke-width="6"') + stroke('M-22,2 Q0,-28 22,2', '#4a2a14', 7) + rect(-62, 40, 124, 10, '#4a2a14'), `translate(${hx},${hy + 8})`);
  if (P.includes('papers')) s += g(paperStack(7), `translate(0,-160)`);
  if (P.includes('pen')) s += g(rect(-5, -60, 10, 70, '#2a2a2a', 'rx="4"') + path('M-5,10 L5,10 L0,24Z', '#c9a227'), `translate(${hx},${hy}) rotate(${20 + Math.sin(t * 14) * 8})`);
  if (P.includes('callsheet')) s += g(rect(-60, -80, 120, 150, '#f3ead6', `stroke="#a8977a" stroke-width="4"`) + [0, 1, 2, 3].map(i => stroke(`M-40,${-50 + i * 30} L40,${-50 + i * 30}`, '#7a6a52', 5)).join(''), `translate(${hx - 6},${hy - 70}) rotate(-4)`);
  return s;
};

// ---------------- props ----------------
PROPS.cot = (x, y, s = 1, o = {}) => { // low wooden bed, origin = floor centre
  let b = rect(-170, -26, 14, 26, '#5e3f28') + rect(156, -26, 14, 26, '#5e3f28');
  b += rect(-180, -64, 360, 40, '#8a6a4a', 'rx="6" stroke="#5e3f28" stroke-width="5"');
  b += rect(-170, -84, 340, 24, '#cfc7ae', 'rx="10" stroke="#a89e84" stroke-width="4"');
  if (o.empty) b += rect(40, -112, 110, 30, '#6f7a5a', 'rx="6" stroke="#4e5740" stroke-width="4"') + rect(40, -138, 110, 28, '#7c8766', 'rx="6" stroke="#4e5740" stroke-width="4"');
  else b += path('M-160,-80 Q-40,-116 160,-84 L160,-70 L-160,-70Z', '#6f7a5a', 'stroke="#4e5740" stroke-width="4"');
  b += ell(-120, -96, 44, 16, '#e8e2d0', 'stroke="#b8b09a" stroke-width="3"');
  return g(b, `translate(${x},${y}) scale(${s})`);
};
PROPS.table = (x, y, s = 1) => g(rect(-260, -20, 520, 34, '#8a6a4a', 'rx="6" stroke="#5e3f28" stroke-width="6"') + rect(-230, 14, 22, 200, '#6e5038') + rect(208, 14, 22, 200, '#6e5038'), `translate(${x},${y}) scale(${s})`);
PROPS.meal = (x, y, s = 1, t = 0) => g(
  g(riceBowl(t), 'translate(-110,0) scale(1.1)')
  + g(ell(0, 0, 120, 30, '#f4f1e6', 'stroke="#b8b09a" stroke-width="5"') + path('M-80,-14 Q-20,-58 50,-20 L90,-42 L86,0 L50,-6 Q-20,26 -80,-14Z', '#9fb4c4', 'stroke="#5d7484" stroke-width="5"') + circ(-56, -16, 6, HL_INK), 'translate(130,0)')
  + g(ell(0, 0, 60, 18, '#c9302c', 'stroke="#8e1f1b" stroke-width="4"') + ell(0, -12, 40, 14, '#d98a4a'), 'translate(20,40)'), `translate(${x},${y}) scale(${s})`);
PROPS.scale = (x, y, s = 1, k = 0) => g(rect(-120, -40, 240, 40, '#9aa5b1', 'rx="8" stroke="#5c6670" stroke-width="5"') + rect(90, -320, 20, 290, '#9aa5b1', 'stroke="#5c6670" stroke-width="4"') + circ(100, -350, 56, '#f6f2e4', 'stroke="#5c6670" stroke-width="7"') + stroke(`M100,-350 L${100 + Math.cos(-2.4 + k * 2.6) * 40},${-350 + Math.sin(-2.4 + k * 2.6) * 40}`, '#c9302c', 6), `translate(${x},${y}) scale(${s})`);
PROPS.desk = (x, y, s = 1) => g(rect(-330, -40, 660, 50, '#6e4a2e', 'rx="6" stroke="#4a2e1a" stroke-width="6"') + rect(-310, 10, 620, 320, '#5e3f28', 'stroke="#4a2e1a" stroke-width="6"') + rect(-280, 40, 240, 90, 'none', 'stroke="#4a2e1a" stroke-width="5"') + rect(40, 40, 240, 90, 'none', 'stroke="#4a2e1a" stroke-width="5"') + circ(-160, 85, 8, '#c9a227') + circ(160, 85, 8, '#c9a227'), `translate(${x},${y}) scale(${s})`);
PROPS.deal = (x, y, s = 1, stampK = 0) => { // a signed paper with a red stamp
  let p = rect(-120, -160, 240, 320, '#f6f2e4', 'stroke="#a8977a" stroke-width="5"') + TXT(0, -100, 44, HL_INK, 'IMMUNITY');
  for (let i = 0; i < 5; i++) p += stroke(`M-90,${-50 + i * 34} L${90 - (i % 2) * 30},${-50 + i * 34}`, '#8a7a62', 5);
  if (stampK > 0) p += g(circ(0, 0, 58, 'none', 'stroke="#c9302c" stroke-width="9"') + TXT(0, 16, 40, '#c9302c', 'FREE'), `translate(50,110) rotate(-14) scale(${lerp(1.8, 1, Ease.out(stampK))})`, `opacity="${clamp(stampK * 3)}"`);
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.nameplate = (x, y, s = 1) => g(path('M-200,0 L200,0 L170,-90 L-170,-90Z', '#5e3f28') + rect(-170, -84, 340, 70, '#e2b33c', 'rx="6" stroke="#a8801a" stroke-width="5"') + TXT(-104, -34, 44, HL_INK, 'DR.') + stroke('M-60,-52 Q-30,-66 0,-50 Q30,-36 60,-54 Q90,-66 130,-50', HL_INK, 7), `translate(${x},${y}) scale(${s})`);
PROPS.portrait = (x, y, s, ch, plaque, t) => { // gold frame + bust + plaque
  const id = 'pf' + Math.round(x);
  let p = rect(-150, -190, 300, 380, '#c9a227', 'rx="8" stroke="#8a6a12" stroke-width="8"') + rect(-122, -162, 244, 324, '#3e5a6e');
  p += `<defs><clipPath id="${id}"><rect x="-122" y="-162" width="244" height="324"/></clipPath></defs>` + g(CharSvg({ ...ch, t, x: 0, y: 330, s: .62, noBob: true, shadow: false }), '', `clip-path="url(#${id})"`);
  p += rect(-110, 200, 220, 54, '#e2b33c', 'rx="6" stroke="#8a6a12" stroke-width="5"') + TXT(0, 240, 38, HL_INK, plaque);
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.tagOnSnow = (x, y, s = 1, txt = '209') => g(ell(0, 40, 110, 22, '#000', 'opacity=".12"') + stroke('M-40,-30 Q-90,-80 -60,-120', '#8a8070', 5) + g(rect(-60, -38, 120, 76, '#f1ece0', `rx="6" stroke="${HL_INK}" stroke-width="6"`) + TXT(0, 22, 58, HL_INK, txt), 'rotate(-8)'), `translate(${x},${y}) scale(${s})`);
PROPS.flowers = (x, y, s = 1) => {
  let f = '';
  [[-40, '#f4f1ea'], [0, '#f6e7a6'], [40, '#f4f1ea'], [-20, '#e9d8f0'], [22, '#f4f1ea']].forEach(([dx, c], i) => { f += stroke(`M0,0 L${dx},-${90 + i * 8}`, '#4a7a3a', 5) + circ(dx, -(90 + i * 8), 18, c, 'stroke="#b8b09a" stroke-width="3"') + circ(dx, -(90 + i * 8), 6, '#e2b33c'); });
  return g(f + path('M-30,0 L30,0 L18,-40 L-18,-40Z', '#f6f2e4', 'stroke="#b8b09a" stroke-width="3"'), `translate(${x},${y}) scale(${s})`);
};
PROPS.candle = (x, y, s, t) => g(candle(0, 0, t), `translate(${x},${y}) scale(${s})`);
PROPS.truck = (x, y, s = 1) => g( // canvas-covered army truck, facing left
  rect(-80, -330, 420, 250, '#5e5a3a', 'rx="16" stroke="#3a3822" stroke-width="7"') + [0, 1, 2].map(i => stroke(`M${-20 + i * 130},-330 L${-20 + i * 130},-80`, '#3a3822', 5, 'opacity=".6"')).join('')
  + path('M-80,-80 L-80,-240 L-200,-240 L-250,-160 L-260,-80Z', '#6e6a46', 'stroke="#3a3822" stroke-width="7"') + rect(-190, -228, 80, 60, '#1d2433', 'rx="6"')
  + rect(-270, -96, 620, 30, '#3a3822', 'rx="8"') + [-170, 230].map(wx => circ(wx, -40, 56, '#1f1f22', 'stroke="#3a3a3e" stroke-width="8"') + circ(wx, -40, 20, '#6b6b70')).join(''), `translate(${x},${y}) scale(${s})`);
PROPS.smoke = (x, y, t, o = {}) => { // rising puffs (no ground hit) from a chimney top
  let s = ''; const n = o.n ?? 9, col = o.col || '#5a5860';
  for (let i = 0; i < n; i++) { const q = ((t * (o.speed ?? .18) + i / n) % 1); s += circ(x + q * (o.drift ?? 160) + Math.sin(t + i) * 10, y - q * (o.rise ?? 520), (o.r ?? 34) + q * (o.grow ?? 70), col, `opacity="${((1 - q) * (o.op ?? .55)).toFixed(2)}"`); }
  return s;
};
PROPS.blast = (x, y, t, t0, s = 1) => { // big cartoon explosion over a building: flash, fireball, smoke, flying bricks
  const lt = t - t0; if (lt < 0) return '';
  const k = Ease.out(clamp(lt / .6));
  let b = '';
  const R = rng(19);
  for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, d = (120 + R() * 260) * k; b += circ(Math.cos(a) * d * 1.3, Math.sin(a) * d * .7 - 160 * k, (90 + R() * 90) * (.4 + k), '#3a3640', `opacity="${(.8 - clamp(lt - 1.2) * .3).toFixed(2)}"`); }
  const fire = 1 - clamp((lt - .3) / 1.2);
  b += circ(0, -120 * k, 280 * k, '#e8452f', `opacity="${(.9 * fire).toFixed(2)}"`) + circ(0, -110 * k, 190 * k, '#f29a2e', `opacity="${(.95 * fire).toFixed(2)}"`) + circ(0, -100 * k, 100 * k, '#ffe08a', `opacity="${fire.toFixed(2)}"`);
  for (let i = 0; i < 12; i++) { const a = -Math.PI * (.1 + R() * .8), v = 600 + R() * 700; const bx = Math.cos(a) * v * lt, by = Math.sin(a) * v * lt + 900 * lt * lt; if (lt < 1.6) b += g(rect(-22, -12, 44, 24, '#8c4a35', 'stroke="#5a2a1a" stroke-width="4"'), `translate(${bx},${by}) rotate(${lt * 400 + i * 40})`); }
  return g(b, `translate(${x},${y}) scale(${s})`);
};

// wall of number tags (the reference's most solemn image, redrawn in our style)
function tagWall(t, k = 1, o = {}) {
  let s = '';
  const R = rng(o.seed || 41), cols = 7, rows = 13, w = 128, h = 82, x0 = 540 - cols * w / 2 + w / 2, y0 = o.y0 ?? 300;
  let i = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
    const n = 100 + Math.floor(R() * 900), appear = R() * .9;
    if (appear > k) continue;
    const x = x0 + c * w + (r % 2) * 18 - 9, y = y0 + r * (h + 26), rot = (R() - .5) * 8;
    s += g(stroke('M0,-44 L0,-30', '#6b6250', 3) + circ(0, -46, 5, '#6b6250') + rect(-52, -30, 104, 64, '#e9e2cf', `rx="5" stroke="#3a3224" stroke-width="4"`) + TXT(0, 16, 42, '#3a3224', n), `translate(${x},${y}) rotate(${rot})`);
  }
  return s;
}

// ---------------- buildings ----------------
function cnHouse(x, y, s = 1, lit = true) { // northern Chinese brick house, curved grey tile roof
  let h = rect(-210, -200, 420, 200, '#8b8578', 'stroke="#5e594f" stroke-width="5"');
  for (let r = 0; r < 6; r++) h += stroke(`M-210,${-34 * r - 10} L210,${-34 * r - 10}`, '#6e695e', 2, 'opacity=".5"');
  h += rect(-160, -150, 110, 90, lit ? '#f6c768' : '#3a3f52', 'stroke="#4a2e1a" stroke-width="6"') + stroke('M-105,-150 L-105,-60 M-160,-105 L-50,-105', '#4a2e1a', 4);
  h += rect(40, -160, 100, 160, '#7a2a22', 'stroke="#4a1a14" stroke-width="5"') + rect(30, -172, 120, 14, '#c9302c');
  h += path('M-260,-190 Q-150,-215 -130,-300 L130,-300 Q150,-215 260,-190Z', '#3d4252', 'stroke="#262a36" stroke-width="6"');
  for (let i = -5; i <= 5; i++) h += stroke(`M${i * 40},-200 L${i * 24},-296`, '#262a36', 3, 'opacity=".55"');
  h += path('M-250,-196 Q-150,-222 -128,-306 L128,-306 Q150,-222 250,-196 Q150,-232 0,-236 Q-150,-232 -250,-196Z', '#f4f6fb', 'opacity=".95"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function chimney(x, y, w, h, col = '#7a3b2b', broken = 0) {
  let c = path(`M${x - w / 2},${y} L${x - w / 2 + 6},${y - h} L${x + w / 2 - 6},${y - h} L${x + w / 2},${y}Z`, col, `stroke="${shade(col, -.35)}" stroke-width="5"`);
  for (let i = 1; i < 6; i++) c += stroke(`M${x - w / 2 + 4},${y - h * i / 6} L${x + w / 2 - 4},${y - h * i / 6}`, shade(col, -.3), 3, 'opacity=".5"');
  if (!broken) c += rect(x - w / 2 - 6, y - h - 18, w + 12, 22, shade(col, -.25));
  else c += path(`M${x - w / 2 + 6},${y - h} L${x - 6},${y - h - 26} L${x + 4},${y - h + 8} L${x + w / 2 - 6},${y - h - 14} L${x + w / 2 - 6},${y - h + 2}Z`, shade(col, -.15));
  return c;
}
function barbed(y, x0 = -200, x1 = W + 200) {
  let s = '';
  for (let x = x0; x < x1; x += 120) s += rect(x, y - 80, 10, 90, '#4a4036');
  s += stroke(`M${x0},${y - 70} L${x1},${y - 70} M${x0},${y - 40} L${x1},${y - 40}`, '#3a3a3e', 3);
  for (let x = x0; x < x1; x += 30) s += stroke(`M${x},${y - 78} l10,14 M${x + 10},${y - 78} l-10,14 M${x + 14},${y - 48} l10,14 M${x + 24},${y - 48} l-10,14`, '#3a3a3e', 3);
  return s;
}
function watchtower(x, y, s = 1) {
  return g(stroke('M-60,0 L-40,-380 M60,0 L40,-380 M-55,-120 L50,-260 M55,-120 L-50,-260', '#4a3a2a', 12) + rect(-80, -470, 160, 100, '#5e4a36', 'stroke="#3a2a1a" stroke-width="6"') + rect(-60, -450, 120, 40, '#1f2330') + path('M-100,-470 L0,-540 L100,-470Z', '#3d4252', 'stroke="#262a36" stroke-width="6"'), `translate(${x},${y}) scale(${s})`);
}
function mainBlock(x, y, s = 1, lit = false, t = 0) { // the big square brick block
  let b = rect(-470, -300, 940, 300, '#8c4a35', 'stroke="#5a2a1a" stroke-width="7"') + rect(-470, -320, 940, 26, '#6e3626');
  const R = rng(5);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) { const on = lit && R() < .25; b += rect(-440 + c * 76, -270 + r * 86, 40, 56, on ? '#f6c768' : '#2a2f3d', 'stroke="#5a2a1a" stroke-width="4"'); }
  b += rect(-90, -400, 180, 400, '#9a5440', 'stroke="#5a2a1a" stroke-width="7"') + rect(-50, -110, 100, 110, '#2a2f3d') + rect(-110, -420, 220, 26, '#6e3626');
  return g(b, `translate(${x},${y}) scale(${s})`);
}

// ---------------- backgrounds ----------------
BG.harbin_night = (t, o = {}) => {
  let s = sky([[0, '#0f1a36'], [.6, '#22345e'], [1, '#3a4f7d']]);
  s += moon(820, 330, 90);
  const R = rng(4); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .4 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += path('M-200,1040 L200,990 L520,1030 L900,980 L1280,1030 L1280,1100 L-200,1100Z', '#1b2747');
  s += cnHouse(170, 1190, .95) + cnHouse(960, 1200, 1.05, false);
  s += ground(1190, '#d8e0ef', '#eef2fa');
  if (o.truck) s += PROPS.truck(o.truck, 1420, .9);
  s += particles(t, 'snow', 45, 4);
  return s;
};
BG.compound = (t, o = {}) => {
  const night = o.night;
  let s = night ? sky([[0, '#0c1226'], [.7, '#1e2a48'], [1, '#2c3a5c']]) : sky([[0, '#6d7486'], [.6, '#aaa79c'], [1, '#d1cabb']]);
  if (o.dusk) s = sky([[0, '#3a2a4a'], [.55, '#a0586a'], [1, '#e09a70']]);
  s += path('M-200,1000 L300,960 L700,990 L1280,950 L1280,1100 L-200,1100Z', night ? '#1a2238' : '#8e8b84');
  s += chimney(780, 800, 74, 470, night ? '#4e2a22' : '#7a3b2b') + chimney(890, 820, 60, 380, night ? '#4e2a22' : '#7a3b2b');
  if (o.smoke !== false) s += PROPS.smoke(780, 330, t, { col: night ? '#2a2a34' : '#55535c', op: .6 }) + PROPS.smoke(890, 440, t + 1.7, { col: night ? '#2a2a34' : '#55535c', op: .5, r: 26 });
  s += mainBlock(470, 1130, .95, night, t);
  s += watchtower(60, 1220, .9);
  s += rect(-200, 1100, W + 400, 140, night ? '#4a4a52' : '#9a9384', `stroke="${night ? '#33333a' : '#6e685c'}" stroke-width="6"`) + barbed(1100);
  if (o.gate) {
    s += rect(240, 900, 90, 340, '#7a7466', 'stroke="#4e4a40" stroke-width="6"') + rect(750, 900, 90, 340, '#7a7466', 'stroke="#4e4a40" stroke-width="6"');
    s += rect(330, 1000, 420, 240, '#2e3038', 'stroke="#1a1b20" stroke-width="6"') + [0, 1, 2, 3, 4, 5].map(i => rect(350 + i * 68, 1010, 12, 220, '#45474f')).join('');
    if (o.sign) s += rect(200, 880, 680, 140, '#efe6cc', `rx="8" stroke="${HL_INK}" stroke-width="8"`) + TXT(540, 960, 66, HL_INK, o.sign) + TXT(540, 1004, 34, '#8a2a20', o.sign2 || '');
  }
  s += ground(1240, night ? '#c4cbe0' : '#eef1f6', night ? '#d6dcec' : '#ffffff');
  if (o.prints) for (let i = 0; i < 14; i++) { const q = i / 13, x = 540 + Math.sin(i * 1.3) * 30 * (1 - q) + (i % 2 ? 22 : -22) * (1 - q * .6), y = 1880 - q * 600; s += ell(x, y, 16 * (1 - q * .55), 8 * (1 - q * .55), '#a9b3c8'); }
  s += particles(t, 'snow', o.snowN ?? 40, 6);
  return s;
};
BG.ruins = (t, o = {}) => {
  let s = o.dusk ? sky([[0, '#2a2440'], [.6, '#7a4a5a'], [1, '#c88a6a']]) : sky([[0, '#8fa3bf'], [.6, '#cdd5df'], [1, '#eef0f2']]);
  if (o.dusk) s += circ(250, 820, 120, '#f2b27a', 'opacity=".8"');
  s += path('M-200,1050 L400,1010 L1280,1040 L1280,1120 L-200,1120Z', o.dusk ? '#4a3a4a' : '#a7adb5');
  const brick = o.dusk ? '#6a3a30' : '#8c4a35';
  s += chimney(380, 1140, 110, 640, brick, 1) + chimney(640, 1140, 96, 560, brick, 1);
  s += path(`M-40,1140 L-40,860 L60,840 L120,900 L180,830 L260,880 L260,1140Z`, brick, `stroke="${shade(brick, -.35)}" stroke-width="6"`);
  s += path(`M760,1140 L760,900 L830,930 L900,860 L980,910 L1100,880 L1100,1140Z`, brick, `stroke="${shade(brick, -.35)}" stroke-width="6"`);
  s += rect(20, 950, 60, 80, '#2a2028') + rect(150, 960, 60, 80, '#2a2028') + rect(820, 980, 60, 80, '#2a2028') + rect(950, 990, 60, 80, '#2a2028');
  const R = rng(8); for (let i = 0; i < 26; i++) s += rect(R() * W - 40, 1110 + R() * 40, 40 + R() * 40, 22, shade(brick, -.1 - R() * .2), `transform="rotate(${(R() - .5) * 40} ${R() * W} 1130)"`);
  s += ground(1150, o.dusk ? '#cfc6d2' : '#eef1f6', o.dusk ? '#ddd4de' : '#fff');
  if (o.flowers) s += PROPS.flowers(470, 1220, 1.1) + PROPS.flowers(560, 1230, .9) + PROPS.candle(330, 1260, .7, t) + PROPS.candle(720, 1260, .7, t);
  s += particles(t, 'snow', o.snowN ?? 30, 12);
  return s;
};
BG.cell = (t, o = {}) => {
  const night = o.night;
  let s = rect(-200, -200, W + 400, H + 400, night ? '#262c3a' : '#4d5566');
  for (let r = 0; r < 14; r++) for (let c = 0; c < 8; c++) s += rect(-100 + c * 180 + (r % 2) * 90, r * 100, 176, 96, 'none', `stroke="${night ? '#1e2330' : '#434a5a'}" stroke-width="4"`);
  const wx = o.winX ?? 540;
  s += rect(wx - 130, 300, 260, 200, night ? '#6a86b8' : '#c9d6e4', `stroke="#22262f" stroke-width="12"`);
  if (night) s += circ(wx + 50, 360, 40, '#f7f1d0', 'opacity=".9"');
  for (let i = 1; i < 5; i++) s += rect(wx - 130 + i * 52 - 6, 300, 12, 200, '#22262f');
  s += path(`M${wx - 130},500 L${wx + 130},500 L${wx + 420},1900 L${wx - 300},1900Z`, night ? '#9fb7e0' : '#f2f4f8', `opacity="${night ? .1 : .12}"`);
  s += rect(-200, 1420, W + 400, 600, night ? '#1c212c' : '#3a404d') + rect(-200, 1420, W + 400, 14, '#22262f');
  if (o.door) s += rect(o.door - 120, 1000, 240, 430, '#5a6270', 'stroke="#22262f" stroke-width="10"') + rect(o.door - 50, 1060, 100, 40, '#22262f') + circ(o.door + 80, 1230, 12, '#22262f');
  return s;
};
BG.hall = (t, o = {}) => {
  const vx = 540, vy = 880;
  let s = rect(-200, -200, W + 400, H + 400, '#3a404d');
  s += path(`M-200,-200 L${vx - 150},${vy - 220} L${vx + 150},${vy - 220} L1280,-200Z`, '#2c313c'); // ceiling
  s += path(`M-200,2100 L${vx - 150},${vy + 230} L${vx + 150},${vy + 230} L1280,2100Z`, '#4a4f58'); // floor
  s += path(`M-200,-200 L${vx - 150},${vy - 220} L${vx - 150},${vy + 230} L-200,2100Z`, '#55606e'); // left wall
  s += path(`M1280,-200 L${vx + 150},${vy - 220} L${vx + 150},${vy + 230} L1280,2100Z`, '#4f5968'); // right wall
  for (const k of [.12, .38, .62]) { // side doors
    const lx = lerp(-200, vx - 150, k), lx2 = lerp(-200, vx - 150, k + .14), ty = (x) => lerp(-200, vy - 220, (x + 200) / (vx + 50)), by = (x) => lerp(2100, vy + 230, (x + 200) / (vx + 50));
    s += path(`M${lx},${lerp(ty(lx), by(lx), .35)} L${lx2},${lerp(ty(lx2), by(lx2), .35)} L${lx2},${by(lx2) - 10} L${lx},${by(lx) - 10}Z`, '#3a4250', 'stroke="#22262f" stroke-width="6"');
    const rx = W - lx, rx2 = W - lx2;
    s += path(`M${rx},${lerp(ty(lx), by(lx), .35)} L${rx2},${lerp(ty(lx2), by(lx2), .35)} L${rx2},${by(lx2) - 10} L${rx},${by(lx) - 10}Z`, '#36404c', 'stroke="#22262f" stroke-width="6"');
  }
  s += rect(vx - 150, vy - 220, 300, 450, '#2a2f38') + rect(vx - 80, vy - 120, 160, 350, '#4a5260', 'stroke="#1a1d24" stroke-width="6"');
  if (o.red) s += circ(vx, vy - 160, 18, '#ff3a2a') + circ(vx, vy - 160, 60, '#ff3a2a', `opacity="${.2 + .1 * Math.sin(t * 4)}"`);
  for (const k of [.25, .6]) { const y = lerp(-200, vy - 220, k); s += circ(vx, y + 20, 26 * (1.4 - k), '#fff3c4') + path(`M${vx - 40},${y + 30} L${vx + 40},${y + 30} L${vx + 300 * (1.2 - k)},${y + 900 * (1.2 - k)} L${vx - 300 * (1.2 - k)},${y + 900 * (1.2 - k)}Z`, '#fff3c4', 'opacity=".06"'); }
  return s;
};
BG.clinic = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#dfe9e4');
  for (let x = -200; x < W + 200; x += 90) s += rect(x, 0, 4, 1400, '#c5d4cd');
  for (let y = 0; y < 1400; y += 90) s += rect(-200, y, W + 400, 4, '#c5d4cd');
  s += rect(-200, 1000, W + 400, 400, '#b9cfc6') + rect(-200, 1000, W + 400, 12, '#9ab4aa');
  s += rect(700, 560, 300, 460, '#e8eef0', 'stroke="#8aa0a8" stroke-width="8"') + [0, 1, 2].map(i => rect(720, 590 + i * 140, 260, 8, '#8aa0a8')).join('');
  for (let i = 0; i < 6; i++) s += rect(740 + i * 40, 650 + (i % 2) * 140, 26, 60, ['#c9e2f0', '#f0d9a8', '#d8e8c8'][i % 3], 'rx="6" stroke="#6a8088" stroke-width="3"');
  s += rect(-200, 1400, W + 400, 600, '#a8b8b2') + rect(-200, 1400, W + 400, 12, '#869a92');
  s += circ(280, 180, 60, '#fff9d8', 'stroke="#8aa0a8" stroke-width="8"') + circ(280, 180, 150, '#fff9d8', 'opacity=".25"');
  return s;
};
BG.steeldoor = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#2e3a3a');
  for (let r = 0; r < 20; r++) s += rect(-200, r * 100, W + 400, 4, '#263030');
  s += rect(190, 520, 700, 980, '#5e6a6c', 'stroke="#1c2222" stroke-width="14"') + rect(535, 520, 10, 980, '#1c2222');
  for (const dx of [0, 355]) { s += circ(370 + dx - 30, 760, 70, '#1c2222', 'stroke="#8a9698" stroke-width="10"'); for (let i = 0; i < 8; i++) s += circ(220 + dx, 560 + i * 120, 8, '#8a9698') + circ(510 + dx, 560 + i * 120, 8, '#8a9698'); }
  const glow = .55 + .35 * Math.sin(t * 3.4);
  s += rect(470, 410, 140, 70, '#3a1010', 'rx="16" stroke="#1c2222" stroke-width="8"') + rect(484, 422, 112, 46, '#ff3a2a', `rx="10" opacity="${glow.toFixed(2)}"`) + circ(540, 445, 260, '#ff3a2a', `opacity="${(glow * .12).toFixed(2)}"`);
  s += rect(-200, 1500, W + 400, 600, '#1f2828') + path('M190,1500 L890,1500 L1100,1920 L-20,1920Z', '#ff3a2a', `opacity="${(glow * .06).toFixed(2)}"`);
  return s;
};
BG.tags = (t, o = {}) => rect(-200, -200, W + 400, H + 400, '#16181e') + rgrad('tgv', [[.3, '#2a2420', 1], [1, '#0c0d10', 1]]) + rect(-200, -200, W + 400, H + 400, 'url(#tgv)');
BG.office = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#d9c9a0');
  for (let x = -200; x < W + 200; x += 120) s += rect(x, 0, 6, 1100, '#c4b288');
  s += rect(-200, 1100, W + 400, 900, '#8a6a4a') + rect(-200, 1100, W + 400, 16, '#6e5038');
  s += rect(80, 300, 340, 420, '#a8c8e8', 'stroke="#6e5038" stroke-width="16"') + stroke('M250,300 L250,720 M80,510 L420,510', '#6e5038', 10);
  // flag on a pole (simplified stars and stripes)
  const wave = (yy, k) => Math.sin(t * 2 + k * 3) * 10;
  s += rect(840, 220, 14, 900, '#c9a227') + circ(847, 210, 18, '#c9a227');
  let f = '';
  for (let i = 0; i < 7; i++) f += rect(0, i * 46, 300, 23, '#b8302b') + rect(0, i * 46 + 23, 300, 23, '#f4f1ea');
  f += rect(0, 0, 130, 138, '#2a3f7a');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) f += circ(18 + c * 32, 18 + r * 32, 6, '#f4f1ea');
  s += g(f, `translate(855,260) skewY(${Math.sin(t * 2) * 4})`);
  return s;
};
BG.darkvoid = (t, o = {}) => sky([[0, '#0c0b10'], [1, '#1c1820']]) + particles(t, 'snow', o.snowN ?? 50, 21);

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'prison', hair: 'short', tag: '209' };
const HERO_CIV = { outfit: 'jacket', hair: 'short', scarf: true };
const DOC = { outfit: 'labcoat', hair: 'short', glasses: true, skin: '#e0b88a' };
const DOC2 = { outfit: 'labcoat', hair: 'bald', glasses: true, mustache: true, skin: '#dcb284' };
const GUARD = { outfit: 'ija', hair: 'short', hat: 'fieldcap', skin: '#dcb284' };

window.STORY = {
  title: 'The Human Log',
  musicFlavor: 'china',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    civ: HERO_CIV,
    p208: { outfit: 'prison', hair: 'shaggy', hairColor: '#1f1a1c', tag: '208', skin: '#cfa070' },
    p231: { outfit: 'prison', hair: 'bald', tag: '231', skin: '#c99a6e' },
    p215: { outfit: 'prison', hair: 'bob', tag: '215', skin: '#d8a878' },
    guard: GUARD,
    guard2: { ...GUARD, mustache: true, skin: '#d4a676' },
    doc: DOC,
    doc2: DOC2,
    docA: { outfit: 'overcoat', hat: 'fedora', glasses: true, hair: 'short', skin: '#e0b88a' },
    docB: { outfit: 'overcoat', hat: 'fedora', hair: 'short', mustache: true, robe: '#4a4a52', capColor: '#2f3038', skin: '#dcb284' },
    docC: { outfit: 'overcoat', hat: 'fedora', hair: 'short', glasses: true, robe: '#6a5440', capColor: '#5a4232', skin: '#d4a676' },
    yank: { outfit: 'usarmy', hat: 'peaked', hair: 'short', hairColor: '#8a5a2b', skin: '#f0c8a0' },
    townA: { outfit: 'jacket', hair: 'short', robe: '#5a4a3a', skin: '#d4a676' },
    townB: { outfit: 'jacket', hair: 'bob', robe: '#8a3a3a', skin: '#e0b88a' },
  },
  captions: {
    skip: ['The Human Log'],
    red: ['so sorry', 'a number', 'nobody comes back', 'keep feeding you', 'lumber mill', 'any wood', 'too good', 'still empty', 'Another empty bed', 'how many logs fell today', "You're the log", 'experiments', 'three thousand', 'walked back out', 'blow the whole place up', 'you go free', 'keep their names', 'never got yours back', 'Unit seven thirty one'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Human Log-0.35',
    end: "I'm so sorry",
    turns: 3.3,
    segments: [
      { label: '???', halo: true, bg: '#120808', char: { mysteryShape: true } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', expr: 'scared', thin: .3 } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pattern: 'none' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'curly', expr: 'shocked' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'short', expr: 'grimace' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE SNOW EATER', char: { outfit: 'dress', hair: 'long', expr: 'worried', skin: '#a8744a', robe: '#3f8aa8' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Human Log-0.35', bg: 'titlecard', bgo: { sunCol: '#7d1d1a' }, trans: 'flash', music: 'dark', autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'hero', x: 540, y: 1150, s: 1.15, sil: true, redEyes: true, expr: 'sad', keys: [{ at: 'sorry', opacity: 0, dur: .6 }] },
        { id: 'hero', x: 540, y: 1150, s: 1.15, expr: 'sad', opacity: 0, keys: [{ at: 'sorry', opacity: 1, dur: .6 }] }],
      overlays: [{ type: 'title', lines: ['THE HUMAN', 'LOG'], y: 1210, sfx: false }],
      sfx: [{ at: 'sorry', name: 'gong', gain: -10 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'They take your name', bg: 'clinic', trans: 'fade', cam: { s0: 1.05, s1: 1.12, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'worried', tag: null, pose: 'stand',
        keys: [{ at: 'number', tag: '209' }, { at: 'number', fx: 'squash', dur: .3 }, { at: 'number', expr: 'scared' }] }],
      front: (t, lt, sh) => { // the paper with his name is pulled out of frame
        const q = Ease.in(clamp((t - sh.R('name')) / .7));
        return g(rect(-110, -70, 220, 140, '#f3ead6', 'stroke="#a8977a" stroke-width="5"') + stroke('M-70,-20 Q-40,-40 -10,-18 Q20,4 50,-22 M-70,24 Q-30,8 10,26 Q40,40 70,18', '#3a3224', 7), `translate(${540 + q * 700},${880 - q * 120}) rotate(${-6 + q * 30})`);
      },
      sfx: [{ at: 'name', name: 'whoosh', gain: -8 }, { at: 'number', name: 'thud', gain: -6 }],
    },
    { at: 'They feed you well', bg: 'cell', cam: { s0: 1.15, s1: 1.22, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.35, expr: 'worried', pose: 'hold', look: -1 }],
      front: (t) => PROPS.table(540, 1640, 1.15) + PROPS.meal(540, 1600, 1.05, t),
    },
    { at: 'A doctor checks your heart', bg: 'clinic', cam: { s0: 1.0, s1: 1.07, oy: 1150 },
      actors: [
        { id: 'hero', x: 330, y: 1800, s: 1.35, expr: 'worried', look: 1, z: 1 },
        { id: 'doc', x: 790, y: 1800, s: 1.4, flip: true, pose: 'point', props: ['stetho'], hands: [[-90, -125], [210, -200]], expr: 'neutral', z: 2,
          keys: [{ at: 'smiles', expr: 'happy' }, { at: 'smiles', fx: 'nod', dur: .6 }] }],
      front: (t, lt, sh) => { // chest-piece on the hero's chest
        return stroke('M790,1500 Q600,1420 410,1520', '#2a2a2a', 8) + circ(410, 1520, 20, '#b8c0c8', 'stroke="#2a2a2a" stroke-width="6"');
      },
      sfx: [{ at: 'heart', name: 'tick', gain: -6 }, { at: 'heart+0.45', name: 'tick', gain: -8 }],
    },
    { at: 'Every morning, someone walks out', bg: 'cell', bgo: { door: 920 }, music: 'dark', cam: { s0: 1.0, s1: 1.06 },
      back: (t) => PROPS.cot(240, 1500, 1) ,
      actors: [
        { id: 'p208', x: 300, y: 1740, s: 1.15, expr: 'worried', keys: [{ at: 'walks', x: 900, y: 1440, s: .75, dur: 1.3, ease: 'inOut' }, { at: 'nobody', opacity: 0, dur: .3 }] },
        { id: 'hero', x: 560, y: 1820, s: 1.3, expr: 'worried', look: 1, z: 5, keys: [{ at: 'nobody', expr: 'scared' }] }],
      sfx: [{ at: 'nobody', name: 'thud', gain: -4 }],
    },
    { at: 'So why do they keep feeding you', bg: 'cell', bgo: { night: true }, cam: { s0: 1.25, s1: 1.38, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.5, expr: 'scared', pose: 'hold', props: ['rice'], look: -.6, lookY: .5 }],
    },

    // ---------------- STORY ----------------
    { at: 'China', bg: 'harbin_night', trans: 'fade', music: 'wonder', cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'civ', x: 540, y: 1760, s: 1.4, expr: 'neutral', pose: 'stand' }],
      overlays: [{ type: 'location', title: 'CHINA', sub: '1940', y: 170, sfx: false }],
      sfx: [{ at: 'China', name: 'gong', gain: -10 }],
    },
    { at: 'Soldiers bring you', bg: 'harbin_night', bgo: { truck: 760 }, music: 'dark', cam: { s0: 1.05, s1: 1.1, x1: -30 },
      actors: [
        { id: 'guard', x: 200, y: 1780, s: 1.3, expr: 'angry', z: 1 },
        { id: 'civ', x: 470, y: 1790, s: 1.3, expr: 'scared', z: 2, keys: [{ at: 'bring', fx: 'shake', dur: .4, amp: 8 }] },
        { id: 'guard2', x: 740, y: 1780, s: 1.3, expr: 'neutral', flip: true, z: 1 }],
      sfx: [{ at: 'Soldiers', name: 'thud', gain: -6 }],
    },
    { at: 'to a huge compound', bg: 'compound', trans: 'whip', cam: { s0: 1.0, s1: 1.1, oy: 900 },
      overlays: [{ type: 'label', at: 'near Harbin', text: 'NEAR HARBIN', size: 110, y: 170, sfx: false }],
      sfx: [{ at: 'compound', name: 'boom', gain: -10 }],
    },
    { at: 'The sign says', bg: 'compound', bgo: { gate: true, sign: 'WATER PURIFICATION', sign2: 'EPIDEMIC PREVENTION DEPARTMENT' }, cam: { s0: 1.25, s1: 1.32, oy: 1000 },
      actors: [{ id: 'civ', x: 540, y: 1900, s: 1.1, expr: 'worried', lookY: -1, z: 5 }],
    },
    { at: 'The town is told', bg: 'harbin_night', cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'townA', x: 300, y: 1780, s: 1.3, expr: 'neutral', talk: true, keys: [{ at: 'mill$', talk: false }] },
        { id: 'townB', x: 780, y: 1780, s: 1.3, flip: true, expr: 'worried' }],
      overlays: [{ type: 'bubble', at: 'lumber mill', text: 'JUST A<br>LUMBER MILL', x: 330, y: 820, sfx: false }],
    },
    { at: 'But you never see any wood', bg: 'compound', bgo: { snowN: 30 }, cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'civ', x: 540, y: 1800, s: 1.35, expr: 'worried', look: -1, keys: [{ at: 'see', look: 1, dur: .4 }, { at: 'wood', look: 0, lookY: -1 }] }],
      front: (t, lt, sh) => { const k = popScale(t, sh.R('wood'), .3); if (t < sh.R('wood')) return ''; return g(circ(0, 0, 120, '#fff', 'stroke="#2a1a10" stroke-width="8"') + g(rect(-80, -20, 160, 40, '#8b4a2b', 'rx="10" stroke="#5e2f1a" stroke-width="5"') + ell(-80, 0, 10, 20, '#c98a5a'), 'rotate(-10)') + stroke('M-70,-70 L70,70', '#c9302c', 16), `translate(800,820) scale(${k})`); },
    },
    { at: 'Your cell is clean', bg: 'cell', cam: { s0: 1.0, s1: 1.06 },
      back: (t) => PROPS.cot(540, 1560, 1.3),
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.3, expr: 'worried', look: -.5 }],
    },
    { at: 'The food is good', bg: 'cell', cam: { s0: 1.3, s1: 1.4, oy: 1500 },
      front: (t) => PROPS.table(540, 1600, 1.4) + PROPS.meal(540, 1560, 1.5, t),
      actors: [{ id: 'hero', x: 540, y: 1540, s: 1.1, expr: 'worried', z: -1, keys: [{ at: 'too good', expr: 'scared' }] }],
    },
    { at: 'The doctors write everything down', bg: 'clinic', cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 360, y: 1740, s: 1.3, expr: 'worried', z: 2 },
        { id: 'doc2', x: 820, y: 1800, s: 1.3, flip: true, pose: 'hold', props: ['clipboard'], expr: 'neutral', z: 1 }],
      back: (t, lt, sh) => PROPS.scale(360, 1760, 1.25, clamp((t - sh.R('weight')) / .5)),
      overlays: [
        { type: 'label', at: 'Your weight', text: 'WEIGHT: CHECKED', size: 100, y: 190 },
        { type: 'label', at: 'Your heartbeat', text: 'HEARTBEAT: CHECKED', size: 100, y: 330 }],
      sfx: [{ at: 'write', name: 'typing', gain: -14 }],
    },
    { at: 'One morning, a guard calls a number', bg: 'hall', cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'guard', x: 540, y: 1820, s: 1.45, pose: 'hold', props: ['callsheet'], expr: 'neutral', talk: true, keys: [{ at: 'number$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'number', until: 'man', text: '208', x: 760, y: 760, sfx: false }],
    },
    { at: 'The man next to you stands up', bg: 'cell', cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'p208', x: 330, y: 1800, s: 1.3, expr: 'scared', keys: [{ at: 'stands', fx: 'hop', dur: .35, amp: 30 }] },
        { id: 'hero', x: 760, y: 1820, s: 1.3, expr: 'worried', look: -1 }],
    },
    { at: 'That night, his bed is still empty', bg: 'cell', bgo: { night: true }, music: 'dark', cam: { s0: 1.0, s1: 1.1, x1: 40 },
      back: (t) => PROPS.cot(300, 1640, 1.25, { empty: true }) + PROPS.cot(820, 1640, 1.25),
      actors: [{ id: 'hero', x: 820, y: 1700, s: 1.1, expr: 'sad', look: -1 }],
    },
    { at: 'Next morning, another number', bg: 'hall', cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [{ id: 'guard2', x: 540, y: 1820, s: 1.45, pose: 'hold', props: ['callsheet'], expr: 'neutral', talk: true, keys: [{ at: 'number$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'another number', text: '231', x: 330, y: 760, sfx: false }],
    },
    { at: 'Another empty bed', bg: 'cell', bgo: { night: true }, cam: { s0: 1.05, s1: 1.0 },
      back: (t) => PROPS.cot(200, 1600, 1.0, { empty: true }) + PROPS.cot(540, 1600, 1.0, { empty: true }) + PROPS.cot(880, 1600, 1.0),
      actors: [{ id: 'hero', x: 880, y: 1640, s: .95, expr: 'scared', look: -1 }],
    },
    { at: 'Then you hear two guards', bg: 'cell', bgo: { night: true, door: 780 }, cam: { s0: 1.1, s1: 1.18, oy: 1200 },
      actors: [{ id: 'hero', x: 560, y: 1780, s: 1.35, expr: 'scared', look: 1, headRot: 8 }],
      front: (t) => [0, 1, 2].map(i => { const q = ((t * .8 + i / 3) % 1); return stroke(`M${700 - q * 60},${1100 - 40} q-30,40 0,80`, '#f6e7b8', 6, `opacity="${(1 - q) * .8}"`); }).join(''),
    },
    { at: 'One asks', bg: 'hall', bgo: { red: true }, cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'guard', x: 300, y: 1800, s: 1.3, expr: 'smug', talk: true, keys: [{ at: 'today$', talk: false }] },
        { id: 'guard2', x: 780, y: 1800, s: 1.3, flip: true, expr: 'neutral', keys: [{ at: 'today', expr: 'smug' }] }],
      overlays: [{ type: 'bubble', at: 'how many', text: 'HOW MANY LOGS<br>FELL TODAY?', x: 360, y: 860, sfx: false }],
    },
    { at: "But there's no wood here", bg: 'cell', bgo: { night: true }, cam: { s0: 1.2, s1: 1.28, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.45, expr: 'worried', look: -1, keys: [{ at: 'wood', look: 1, dur: .5 }] }],
    },
    { at: 'And then you understand', bg: 'darkvoid', bgo: { snowN: 0 }, music: null, cam: { s0: 1.0, s1: 1.18, oy: 1150 },
      back: (t) => rays(540, 1000, '#5a1a1a', 14, .25, t),
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.5, expr: 'scared', keys: [{ at: "You're the log", fx: 'shake', dur: .5, amp: 10 }] }],
      overlays: [{ type: 'poster', at: "You're the log", lines: [["YOU'RE", 'w'], ['THE LOG', 'r']], y: 150, sfx: false }],
      sfx: [{ at: "You're the log", name: 'boom', gain: -8 }],
    },
    { at: 'They need you healthy', bg: 'steeldoor', music: 'dark', cam: { s0: 1.0, s1: 1.1, oy: 900 },
      sfx: [{ at: 'experiments', name: 'thud', gain: -4 }],
    },
    { at: 'At least three thousand', bg: 'tags', trans: 'fade', cam: { s0: 1.15, s1: 1.0, oy: 900 },
      back: (t, lt) => tagWall(t, clamp(lt / 2.2)),
      overlays: [{ type: 'label', at: 'three thousand', text: '3,000+', size: 170, y: 140, sfx: false }],
      sfx: [{ at: 'three thousand', name: 'gong', gain: -8 }],
    },
    { at: 'No prisoner is known', bg: 'compound', bgo: { gate: true, prints: true, snowN: 60 }, cam: { s0: 1.05, s1: 1.15, oy: 1200 },
    },
    { at: 'Then the war ends', bg: 'compound', bgo: { night: true }, cam: { s0: 1.0, s1: 1.04 },
      overlays: [{ type: 'label', at: 'war ends', text: 'AUGUST 1945', size: 110, y: 170, sfx: false }],
    },
    { at: 'And they blow the whole place up', bg: 'compound', bgo: { night: true, smoke: false }, cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => PROPS.blast(470, 1000, t, sh.R('blow'), 1.3) + PROPS.blast(830, 820, t, sh.R('place'), .9),
      overlays: [{ type: 'flash', at: 'blow', dur: .3, color: '#ffd9a0' }],
      shakes: [{ at: 'blow', amp: 26, dur: .5 }, { at: 'place', amp: 18, dur: .4 }],
      sfx: [{ at: 'blow', name: 'boom', gain: -4 }, { at: 'up', name: 'boom', gain: -9 }],
    },
    { at: 'So what happens to the doctors', bg: 'compound', bgo: { night: true, smoke: false }, cam: { s0: 1.0, s1: 1.06 },
      back: (t) => PROPS.smoke(470, 900, t, { n: 12, col: '#2a2830', r: 90, grow: 160, rise: 700, op: .7, speed: .1 }),
      actors: [
        { id: 'docA', x: 230, y: 1800, s: 1.15, pose: 'stand', props: ['suitcase'], expr: 'neutral', z: 1 },
        { id: 'docB', x: 540, y: 1840, s: 1.25, pose: 'stand', props: ['suitcase'], expr: 'neutral', z: 2 },
        { id: 'docC', x: 850, y: 1800, s: 1.15, pose: 'stand', props: ['suitcase'], expr: 'neutral', z: 1 }],
    },
    { at: 'America offers them a deal', bg: 'office', cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'docA', x: 260, y: 1620, s: 1.2, hat: null, expr: 'worried', pose: 'hold', props: ['papers'], z: 1 },
        { id: 'yank', x: 800, y: 1620, s: 1.2, flip: true, expr: 'neutral', z: 1, keys: [{ at: 'free', expr: 'smug' }] }],
      front: (t, lt, sh) => PROPS.desk(540, 1500, 1.25) + (t > sh.R('research') ? PROPS.deal(560, 1320, .9, clamp((t - sh.R('free')) / .3)) : ''),
      sfx: [{ at: 'free', name: 'thud', gain: -2 }],
    },
    { at: 'So they go home', bg: 'japan_spring', music: 'wonder', cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'docA', x: 540, y: 1780, s: 1.35, expr: 'happy', props: ['suitcase'] }],
    },
    { at: 'Some become professors', bg: 'office', cam: { s0: 1.0, s1: 1.05, oy: 1000 },
      front: (t, lt, sh) => PROPS.portrait(190, 980, 1.1, { ...DOC, expr: 'smug' }, 'PROFESSOR', t) + PROPS.portrait(540, 980, 1.1, { ...DOC2, expr: 'smug' }, 'DIRECTOR', t) + PROPS.portrait(890, 980, 1.1, { outfit: 'suit', hair: 'short', glasses: true, skin: '#d4a676', expr: 'smug' }, 'DOCTOR', t),
      capY: 1560,
    },
    { at: 'They keep their names', bg: 'office', cam: { s0: 1.35, s1: 1.45, oy: 1500 },
      front: (t) => PROPS.desk(540, 1600, 1.3) + PROPS.nameplate(540, 1560, 1.25),
      capY: 1180,
    },
    { at: 'You never got yours back', bg: 'darkvoid', trans: 'fade', cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t) => ground(1250, '#d6dcec', '#e8ecf6') + PROPS.tagOnSnow(540, 1420, 2.2),
      sfx: [{ at: 'back', name: 'sad', gain: -12 }],
      capY: 900,
    },
    { at: 'The ruins are still standing', bg: 'ruins', bgo: { flowers: true }, trans: 'fade', cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'label', at: 'today', text: 'TODAY', size: 120, y: 170, sfx: false }],
    },
    { at: 'This is based on a true story', bg: 'tags', cam: { s0: 1.0, s1: 1.08, oy: 900 },
      back: (t) => tagWall(t, 1, { seed: 77 }),
      front: (t) => PROPS.candle(200, 1800, 1.2, t) + PROPS.candle(400, 1820, 1.2, t) + PROPS.candle(680, 1820, 1.2, t) + PROPS.candle(880, 1800, 1.2, t),
    },
    { at: 'Just look up', bg: 'ruins', bgo: { dusk: true, flowers: true }, cam: { s0: 1.05, s1: 1.15, oy: 1200 },
      overlays: [{ type: 'search', at: 'Just look', text: 'UNIT 731', typeDur: .8, y: 150 }],
    },
  ],
};
