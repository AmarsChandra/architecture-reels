// THE DEAD OUTLAW (dead_outlaw) — storyboard.
// Elmer McCurdy: train robber shot in Oklahoma in 1911, embalmed and exhibited for 65 years,
// found in 1976 in a Long Beach funhouse during a TV shoot, buried in Guthrie in 1977 under concrete.
// All episode-only art (backgrounds, props, hats, outfits) lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;

// ---- hats: cowboy, top hat, bowler ----
const _hatDO = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'cowboy': {
      const c = o.hatCol || '#8a5a2b', d = shade(c, -.38);
      return path(`M${-r * .74},${-r * .6} L${-r * .62},${-r * 1.42} Q${-r * .3},${-r * 1.62} 0,${-r * 1.4} Q${r * .3},${-r * 1.62} ${r * .62},${-r * 1.42} L${r * .74},${-r * .6}Z`, c, `stroke="${d}" stroke-width="5"`)
        + rect(-r * .72, -r * .84, r * 1.44, r * .17, d)
        + stroke(`M0,${-r * 1.4} L0,${-r * 1.12}`, d, 4, 'opacity=".6"')
        + path(`M${-r * 1.62},${-r * .86} Q${-r * 1.45},${-r * .5} ${-r * .8},${-r * .52} Q0,${-r * .42} ${r * .8},${-r * .52} Q${r * 1.45},${-r * .5} ${r * 1.62},${-r * .86} Q${r * 1.3},${-r * .64} ${r * .75},${-r * .7} Q0,${-r * .62} ${-r * .75},${-r * .7} Q${-r * 1.3},${-r * .64} ${-r * 1.62},${-r * .86}Z`, c, `stroke="${d}" stroke-width="5"`)
        + path(`M${-r * .5},${-r * 1.3} L${-r * .44},${-r * .9}`, 'none', `stroke="#fff" stroke-width="6" opacity=".15" stroke-linecap="round"`);
    }
    case 'tophat':
      return rect(-r * 1.05, -r * .78, r * 2.1, r * .18, '#1d1b22', 'rx="8"') + rect(-r * .66, -r * 1.95, r * 1.32, r * 1.22, '#26232c', `stroke="#111" stroke-width="5"`) + rect(-r * .66, -r * 1.0, r * 1.32, r * .2, o.band || '#5a2a2a') + rect(-r * .5, -r * 1.85, r * .16, r * .8, '#fff', 'opacity=".12"');
    case 'bowler': {
      const c = o.hatCol || '#3a2e28';
      return ell(0, -r * .72, r * 1.12, r * .17, c) + path(`M${-r * .78},${-r * .72} Q${-r * .82},${-r * 1.62} 0,${-r * 1.62} Q${r * .82},${-r * 1.62} ${r * .78},${-r * .72}Z`, c, `stroke="${shade(c, -.4)}" stroke-width="5"`) + rect(-r * .78, -r * .92, r * 1.56, r * .14, '#1d1b22');
    }
    case 'straw70': { // 1970s trucker-ish cap
      const c = o.capColor || '#d9392f';
      return path(`M${-r * .95},${-r * .35} A${r * .95},${r * .95} 0 0 1 ${r * .95},${-r * .35}Z`, c, `stroke="${shade(c, -.35)}" stroke-width="5"`) + rect(-r * .95, -r * .5, r * 1.9, r * .16, '#fff') + path(`M${r * .2},${-r * .4} Q${r * 1.2},${-r * .5} ${r * 1.5},${-r * .3} L${r * .9},${-r * .25}Z`, shade(c, -.2));
    }
    default: return _hatDO(o, r);
  }
};

// ---- beards: mustache; bandana mask over the lower face ----
const _beardDO = beard;
beard = (o, r) => {
  let s = '';
  const hc = o.stacheCol || o.hairColor || '#3b2a1e';
  const stache = path(`M0,${r * .3} Q${-r * .25},${r * .18} ${-r * .5},${r * .32} Q${-r * .72},${r * .42} ${-r * .66},${r * .2} Q${-r * .74},${r * .5} ${-r * .4},${r * .44} Q${-r * .2},${r * .42} 0,${r * .38} Q${r * .2},${r * .42} ${r * .4},${r * .44} Q${r * .74},${r * .5} ${r * .66},${r * .2} Q${r * .72},${r * .42} ${r * .5},${r * .32} Q${r * .25},${r * .18} 0,${r * .3}Z`, hc);
  if (o.beard === 'mustache') s += stache; else s += _beardDO(o, r);
  if (o.mask) {
    const c = o.bandana || '#c9302c';
    s += path(`M${-r * .99},${r * .08} Q0,${r * .26} ${r * .99},${r * .08} Q${r * .85},${r * .75} 0,${r * 1.05} Q${-r * .85},${r * .75} ${-r * .99},${r * .08}Z`, c, `stroke="${shade(c, -.35)}" stroke-width="5"`);
    for (const [x, y] of [[-50, 40], [-10, 60], [35, 45], [0, 85], [55, 70], [-45, 72]]) s += circ(x * r / 100, y * r / 100, 5, '#fff', 'opacity=".8"');
  }
  return s;
};
const _mouthDO = mouth;
mouth = (o, r) => o.mask ? '' : _mouthDO(o, r);

// ---- outfits: cowboy vest + jeans + neck bandana; lab coat ----
OUTFITS.vest = { robe: '#efe4c8', belt: '#3e2c1c', collar: '#efe4c8' };
OUTFITS.labcoat = { robe: '#f4f4f0', belt: '#f4f4f0', collar: '#cfe0f0' };
OUTFITS.shirt70 = { robe: '#e07a2a', belt: '#5a3a22' };
let _armN = 0, _curO = null;
function vestLayer(o) {
  const sw = 72 * (1 - (o.thin || 0) * .22), hw = 98 * (1 - (o.thin || 0) * .22), top = -300, bot = -14;
  const ex = y => sw + (hw - sw) * (y - top - 20) / (bot - top - 20);
  const pants = o.pants || '#3d4f73';
  let s = path(`M${-ex(top + 160)},${top + 160} L${ex(top + 160)},${top + 160} L${hw},${bot} Q${hw},${bot + 6} ${hw - 10},${bot + 6} L${-hw + 10},${bot + 6} Q${-hw},${bot + 6} ${-hw},${bot}Z`, pants, `stroke="${shade(pants, -.3)}" stroke-width="5"`);
  s += stroke(`M0,${top + 190} L0,${bot}`, shade(pants, -.3), 5);
  const v = o.vest || '#6b4226';
  s += path(`M${-sw + 4},${top + 14} L-20,${top + 30} L-24,${top + 168} L${-ex(top + 168) - 2},${top + 168}Z`, v, `stroke="${shade(v, -.35)}" stroke-width="4"`);
  s += path(`M${sw - 4},${top + 14} L20,${top + 30} L24,${top + 168} L${ex(top + 168) + 2},${top + 168}Z`, v, `stroke="${shade(v, -.35)}" stroke-width="4"`);
  s += rect(-ex(top + 150) - 4, top + 148, 2 * ex(top + 150) + 8, 26, o.belt || '#3e2c1c', 'rx="6"') + rect(-16, top + 146, 32, 30, '#d9b24a', 'rx="5" stroke="#8a6a1a" stroke-width="4"');
  if (o.badge) s += star5(-44, top + 80, 20, '#f2c230', '#b88a12');
  const b = o.bandana || '#c9302c';
  if (!o.mask && o.neckerchief !== false) s += path(`M-52,${top - 4} L52,${top - 4} L0,${top + 64}Z`, b, `stroke="${shade(b, -.35)}" stroke-width="4"`) + circ(-14, top + 14, 4, '#fff') + circ(14, top + 22, 4, '#fff') + circ(0, top + 42, 4, '#fff');
  return s;
}
function star5(x, y, r, col, line) {
  let p = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)} `; }
  return path(p + 'Z', col, `stroke="${line}" stroke-width="3"`);
}
function boneSvg(len = 90, rot = 0) {
  return g(rect(-12, -len, 24, len, '#f6f1e2', 'stroke="#3a2416" stroke-width="4"') + circ(-12, -len, 15, '#f6f1e2', 'stroke="#3a2416" stroke-width="4"') + circ(12, -len, 15, '#f6f1e2', 'stroke="#3a2416" stroke-width="4"') + rect(-10, -len, 20, 20, '#f6f1e2'), `rotate(${rot})`);
}
const _armDO = arm;
arm = (from, to, col, handCol, w = 34) => {
  _armN++;
  let pre = '';
  if (_armN === 1 && _curO && _curO.outfit === 'vest') pre = vestLayer(_curO);
  if (_armN === 1 && _curO && _curO.outfit === 'labcoat') pre = stroke('M-30,-200 L-30,-30 M30,-200 L30,-30', '#d9d9d2', 4) + rect(-60, -230, 36, 8, '#3a8ac9');
  if (_armN === 2 && _curO && _curO.armOff) return pre + circ(from[0], from[1], 22, shade(col, -.15), `stroke="${shade(col, -.4)}" stroke-width="4"`) + g(boneSvg(46, 60), `translate(${from[0]},${from[1]})`);
  return pre + _armDO(from, to, col, handCol, w);
};
const _bodyDO = body;
body = o => {
  _armN = 0; _curO = o;
  let s = _bodyDO(o);
  _curO = null;
  if (o.outfit === 'labcoat') s += path(`M-26,-300 L0,-210 L26,-300Z`, '#cfe0f0');
  return s;
};
const _handsDO = handPositions;
handPositions = o => {
  if (o.pose === 'grab' && !o.hands) return [[-90, -125], [210, -260]];
  if (o.pose === 'chin' && !o.hands) return [[-90, -125], [30, -330]];
  if (o.pose === 'cry' && !o.hands) return [[-40, -370], [40, -370]];
  if (o.pose === 'present' && !o.hands) return [[-90, -125], [200, -330]];
  return _handsDO(o);
};

// ---- props ----
PROPS.coffin = (x, y, s = 1, o = {}) => { // upright open coffin, origin bottom centre (fits a s=1 character)
  const wood = o.wood || '#8a5530';
  let c = '';
  if (o.glow) c += ell(0, -360, 330, 430, o.glow, 'opacity=".22"') + ell(0, -360, 250, 360, o.glow, 'opacity=".25"');
  c += path('M-120,-700 L120,-700 L185,-500 L112,0 L-112,0 L-185,-500Z', wood, 'stroke="#3a2010" stroke-width="12" stroke-linejoin="round"');
  c += path('M-98,-674 L98,-674 L156,-498 L90,-24 L-90,-24 L-156,-498Z', o.satin || '#efe3cc', 'stroke="#5a3418" stroke-width="5"');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c += circ(-60 + j * 60, -600 + i * 140, 6, shade(o.satin || '#efe3cc', -.2));
  c += stroke('M-120,-700 L-185,-500 L-112,0', '#fff', 6, 'opacity=".12"');
  if (o.sign) c += g(stroke('M-80,-40 L0,-110 L80,-40', '#3a2010', 5) + rect(-120, -40, 240, 80, o.signCol || '#f6e7c4', 'rx="8" stroke="#3a2010" stroke-width="6"') + TXT(0, 24, o.signSize || 54, o.signTxt || '#b8302b', o.sign), `translate(0,${o.signY ?? -760})`);
  return g(c, `translate(${x},${y}) scale(${s})`);
};
PROPS.coffinFlat = (x, y, s = 1, o = {}) => { // closed coffin lying down, side view, origin bottom centre
  let c = path('M-300,-120 L240,-120 L300,-70 L300,0 L-300,0Z', o.wood || '#7a4a2a', 'stroke="#3a2010" stroke-width="10" stroke-linejoin="round"');
  c += rect(-300, -132, 540, 22, shade(o.wood || '#7a4a2a', .15), 'stroke="#3a2010" stroke-width="6"') + [-200, 0, 180].map(hx => rect(hx - 30, -66, 60, 16, '#d9b24a', 'rx="6"')).join('');
  if (o.flowers) for (let i = 0; i < 7; i++) c += circ(-120 + i * 34, -142 - (i % 2) * 14, 18, ['#e05a7a', '#f2c230', '#f4f1ea'][i % 3], 'stroke="#3a2416" stroke-width="3"');
  return g(c, `translate(${x},${y}) scale(${s})`);
};
PROPS.train = (x, y, s = 1, t = 0, o = {}) => { // locomotive facing left + one car, origin rails at locomotive front
  let tr = '';
  const wheel = (cx, r) => g(circ(0, 0, r, '#c9302c', 'stroke="#2a1a10" stroke-width="7"') + circ(0, 0, r * .25, '#2a1a10') + [0, 60, 120].map(a => stroke(`M${-r * .85},0 L${r * .85},0`, '#2a1a10', 5, `transform="rotate(${a})"`)).join(''), `translate(${cx},${-r}) rotate(${(o.spin ?? 1) * t * -300})`);
  // passenger car
  tr += rect(640, -330, 560, 260, o.car || '#2f6b4f', 'rx="10" stroke="#1d2a1d" stroke-width="8"') + rect(620, -360, 600, 40, '#3a2416', 'rx="10"');
  for (let i = 0; i < 5; i++) tr += rect(668 + i * 104, -300, 74, 90, '#f6d98a', 'rx="8" stroke="#1d2a1d" stroke-width="5"');
  tr += rect(640, -150, 560, 22, '#d9b24a');
  // locomotive
  tr += rect(330, -440, 230, 330, '#26232c', 'rx="8" stroke="#111" stroke-width="8"') + rect(360, -400, 80, 90, '#f6d98a', 'stroke="#111" stroke-width="5"') + rect(310, -470, 270, 44, '#b8302b', 'rx="8"');
  tr += rect(20, -330, 330, 210, '#2f2c36', 'rx="40" stroke="#111" stroke-width="8"') + [100, 200, 290].map(bx => rect(bx, -334, 16, 214, '#d9b24a')).join('');
  tr += path('M60,-330 L50,-480 L130,-480 L120,-330Z', '#26232c', 'stroke="#111" stroke-width="7"') + rect(36, -500, 108, 30, '#26232c', 'rx="6" stroke="#111" stroke-width="6"');
  tr += circ(30, -280, 34, '#f6e7a0', 'stroke="#111" stroke-width="6"') + path('M20,-120 L-60,-30 L20,-30Z', '#b8302b', 'stroke="#111" stroke-width="6"');
  tr += rect(-40, -130, 1260, 40, '#1d1b22');
  tr += wheel(110, 60) + wheel(250, 90) + wheel(450, 90) + wheel(720, 60) + wheel(1120, 60);
  if (o.smoke !== false) for (let i = 0; i < 5; i++) { const q = ((t * .9 + i / 5) % 1); tr += circ(90 + q * 260, -520 - q * 380, 40 + q * 70, '#eae3d6', `opacity="${(1 - q) * .85}"`); }
  return g(tr, `translate(${x},${y}) scale(${s})`);
};
PROPS.rails = (y, px = 0) => {
  let s = '';
  for (let x = -260 + ((px % 90) + 90) % 90; x < W + 260; x += 90) s += rect(x, y - 8, 46, 34, '#6b4027');
  return s + rect(-200, y - 14, W + 400, 12, '#5a5f6a') + rect(-200, y + 12, W + 400, 10, '#7a808c');
};
PROPS.jug = (x, y, s = 1, rot = 0) => g(path('M-50,0 Q-70,-80 -40,-110 L-20,-130 L-20,-160 L20,-160 L20,-130 L40,-110 Q70,-80 50,0Z', '#b8834a', 'stroke="#3a2416" stroke-width="6"') + rect(-26, -172, 52, 18, '#7a4a2a', 'rx="5"') + stroke('M20,-140 Q70,-130 52,-90', '#3a2416', 7) + TXT(0, -40, 50, '#3a2416', 'XXX'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
PROPS.bulb = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(rays(0, 0, '#fff3a0', 12, .35 * k, 0, 150) + circ(0, 0, 54, '#ffe45a', 'stroke="#3a2416" stroke-width="6"') + rect(-26, 46, 52, 40, '#9aa5b1', 'rx="6" stroke="#3a2416" stroke-width="5"') + stroke('M-14,10 L0,-12 L14,10', '#c99512', 5), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);
PROPS.penny = (x, y, s = 1) => g(circ(0, 0, 150, '#c8743a', 'stroke="#6b3412" stroke-width="10"') + circ(0, 0, 120, 'none', 'stroke="#e39a5e" stroke-width="5"') + TXT(0, -30, 54, '#6b3412', 'ONE CENT') + TXT(0, 60, 84, '#6b3412', '1924') + path('M-90,-90 Q-40,-130 0,-128', 'none', 'stroke="#fff" stroke-width="10" opacity=".25" stroke-linecap="round"'), `translate(${x},${y}) scale(${s})`);
PROPS.ticket = (x, y, s = 1, rot = 0) => g(path('M-230,-110 L230,-110 L230,-30 A30,30 0 0 0 230,30 L230,110 L-230,110 L-230,30 A30,30 0 0 0 -230,-30Z', '#f3dc8a', 'stroke="#6b4a12" stroke-width="8"') + rect(-200, -84, 400, 168, 'none', 'stroke="#b8302b" stroke-width="4" stroke-dasharray="12 8"') + TXT(0, -30, 46, '#b8302b', 'MUSEUM OF CRIME') + TXT(0, 50, 62, '#3a2416', 'ADMIT ONE'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
PROPS.tvcam = (x, y, s = 1) => g(stroke('M0,0 L-80,260 M0,0 L80,260 M0,0 L0,260', '#2a2a30', 12) + rect(-120, -120, 240, 130, '#3a3a44', 'rx="14" stroke="#15151a" stroke-width="7"') + rect(-170, -100, 60, 90, '#26262c', 'rx="8"') + circ(-180, -55, 40, '#6ac0e8', 'stroke="#15151a" stroke-width="7"') + rect(-60, -160, 120, 40, '#26262c', 'rx="6"') + circ(80, -95, 10, '#e8352b') + rect(40, -40, 60, 26, '#f2c230', 'rx="4"'), `translate(${x},${y}) scale(${s})`);
PROPS.filmLight = (x, y, s = 1, flip = false, beam = true) => g((beam ? path('M0,-300 L-520,700 L240,700Z', '#fff7d0', 'opacity=".13"') : '') + stroke('M0,-300 L-60,0 M0,-300 L60,0 M0,-300 L0,0', '#2a2a30', 9) + rect(-70, -400, 140, 110, '#2a2a30', 'rx="10"') + ell(0, -345, 50, 42, '#fff6c2', 'stroke="#15151a" stroke-width="6"'), `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
PROPS.armOff = (x, y, rot = 0, s = 1, col = '#ff7a4a', hand = '#ff5a3c') => g(boneSvg(80, 0).replace('rotate(0)', 'translate(0,-100) rotate(0)') + stroke('M0,-100 Q-10,-40 0,40', shade(col, -.25), 40) + stroke('M0,-100 Q-10,-40 0,40', col, 34) + circ(0, 50, 21, hand, `stroke="${shade(hand, -.25)}" stroke-width="3"`), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
PROPS.tears = (x, y, t, s = 1) => { let o = ''; for (let i = 0; i < 2; i++) for (const side of [-1, 1]) { const q = ((t * 1.6 + i * .5) % 1); o += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${x + side * 42 * s},${y + q * 90 * s}) scale(${s * 1.3})" opacity="${1 - q}"`); } return o; };
PROPS.ghost = (x, y, s = 1, t = 0) => g(path('M-60,40 L-60,-30 Q-60,-90 0,-90 Q60,-90 60,-30 L60,40 L40,25 L20,40 L0,25 L-20,40 L-40,25Z', '#eef0ff', 'stroke="#2a1a40" stroke-width="6" opacity=".9"') + ell(-20, -35, 9, 13, '#2a1a40') + ell(20, -35, 9, 13, '#2a1a40') + ell(0, -5, 10, 13, '#2a1a40'), `translate(${x},${y + Math.sin(t * 2 + x) * 14}) scale(${s})`);
PROPS.web = (x, y, s = 1, flip = false) => { let w = ''; for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI / 2; w += stroke(`M0,0 L${Math.cos(a) * 260},${Math.sin(a) * 260}`, '#d9d0f0', 3, 'opacity=".5"'); } for (let r = 60; r <= 240; r += 60) w += stroke(`M${r},0 ${[1, 2, 3, 4, 5].map(i => { const a = i / 5 * Math.PI / 2; return `Q${Math.cos(a - .15) * r * .85},${Math.sin(a - .15) * r * .85} ${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(' ')}`, '#d9d0f0', 3, 'opacity=".5"'); return g(w, `translate(${x},${y}) scale(${flip ? -s : s},${s})`); };
PROPS.ropes = (x, y, w = 700) => stroke(`M${x - w / 2},${y - 150} Q${x - w / 4},${y - 90} ${x},${y - 150} Q${x + w / 4},${y - 90} ${x + w / 2},${y - 150}`, '#b8302b', 14) + [-1, 0, 1].map(k => rect(x + k * w / 2 - 12, y - 170, 24, 170, '#d9b24a', 'rx="6" stroke="#8a6a1a" stroke-width="4"') + circ(x + k * w / 2, y - 176, 20, '#d9b24a', 'stroke="#8a6a1a" stroke-width="4"')).join('');
PROPS.wantedSign = (x, y, s = 1, lines = ['WANTED']) => g(rect(-170, -220, 340, 440, '#efdcae', 'stroke="#8a6a3a" stroke-width="8"') + TXT(0, -140, 80, '#3a2416', lines[0]) + rect(-100, -110, 200, 190, '#d9c08a', 'stroke="#8a6a3a" stroke-width="5"') + circ(0, -10, 60, '#c9a27a') + path('M-80,-40 L80,-40 L60,-60 L40,-110 L-40,-110 L-60,-60Z', '#6a4a2a') + TXT(0, 160, 56, '#b8302b', lines[1] || ''), `translate(${x},${y}) scale(${s})`);
function glowFx(x, y, s = 1, t = 0, col = '#ff5a3c') { const p = 1 + .06 * Math.sin(t * 5); return ell(x, y - 330 * s, 300 * s * p, 400 * s * p, col, 'opacity=".16"') + ell(x, y - 330 * s, 220 * s * p, 320 * s * p, col, 'opacity=".2"'); }

// ---- backgrounds ----
function grassTufts(y0, y1, n, seed, col) { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = R() * W, y = y0 + R() * (y1 - y0), k = .6 + R() * .8; s += stroke(`M${x - 14 * k},${y} L${x - 20 * k},${y - 30 * k} M${x},${y} L${x},${y - 40 * k} M${x + 14 * k},${y} L${x + 22 * k},${y - 28 * k}`, col, 5); } return s; }
function mesa(x, y, s, col) { return g(path('M-300,0 L-220,-160 Q-200,-180 -170,-180 L170,-180 Q200,-180 220,-160 L300,0Z', col) + rect(-200, -150, 400, 14, '#000', 'opacity=".08"'), `translate(${x},${y}) scale(${s})`); }
function windmill(x, y, s, t) { let w = stroke('M-50,0 L0,-420 L50,0 M-36,-120 L36,-120 M-22,-260 L22,-260', '#5a3a22', 10); let b = ''; for (let i = 0; i < 8; i++) b += path('M0,0 L-14,-120 L14,-120Z', '#c9c2b0', `transform="rotate(${i * 45 + t * 60})" stroke="#5a3a22" stroke-width="3"`); return g(w + g(b, 'translate(0,-430)') + circ(0, -430, 14, '#5a3a22'), `translate(${x},${y}) scale(${s})`); }
function plankWall(y0, y1, col, w = 120) { let s = rect(-200, y0, W + 400, y1 - y0, col); for (let x = -200; x < W + 200; x += w) s += rect(x, y0, 6, y1 - y0, shade(col, -.3)) + rect(x + 10, y0, 4, y1 - y0, shade(col, .12), 'opacity=".5"'); return s; }
function floorBoards(y, col) { let s = rect(-200, y, W + 400, H - y + 300, col); for (let i = 0; i < 9; i++) s += stroke(`M${-200 + i * 190},${y} L${-700 + i * 300},${H + 100}`, shade(col, -.25), 5, 'opacity=".7"'); return s; }
function bunting(y, t, cols = ['#d9392f', '#f2c230', '#2f7ab8', '#2e8b57']) { let s = stroke(`M-100,${y} Q270,${y + 70} 540,${y} Q810,${y + 70} 1180,${y}`, '#3a2416', 4); for (let i = 0; i < 14; i++) { const x = -60 + i * 90, yy = y + 30 * Math.sin((i % 7) / 6.5 * Math.PI) * .9; s += path(`M${x - 28},${yy} L${x + 28},${yy} L${x},${yy + 56}Z`, cols[i % cols.length], `transform="rotate(${Math.sin(t * 2 + i) * 4},${x},${yy})"`); } return s; }
function bulbsRow(x0, x1, y, t, n = 12) { let s = ''; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / (n - 1)), on = (Math.floor(t * 5) + i) % 3 !== 0; s += circ(x, y, 9, on ? '#fff3b0' : '#8a6a2a') + (on ? circ(x, y, 18, '#ffd76b', 'opacity=".3"') : ''); } return s; }
function curtainSide(x, h, col, flip) { let s = ''; for (let i = 0; i < 5; i++) s += path(`M${i * 46},0 Q${i * 46 + 30},${h / 2} ${i * 46 + 10},${h} L${i * 46 + 50},${h} Q${i * 46 + 60},${h / 2} ${i * 46 + 46},0Z`, i % 2 ? col : shade(col, -.15)); return g(s, `translate(${x},0) scale(${flip ? -1 : 1},1)`); }

BG.okla_plains = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#f0a35a'], [.55, '#f7cf86'], [1, '#fbe6b5']]);
  s += sun(780 + px * .1, 720, 210, '#ef7f3a', { stripes: true, stripeCol: '#f7c08a' });
  s += cloud(230 + px * .15, 420, 1, '#fff1d8') + cloud(860 + px * .15, 300, .8, '#fff1d8');
  s += mesa(260 + px * .2, 1110, 1.1, '#c9835d') + mesa(900 + px * .2, 1120, .8, '#b8714f');
  s += ground(1100, '#d9b26a', '#e6c47e');
  s += windmill(130 + px * .5, 1150, .8, t);
  for (const px2 of [380, 1020]) s += stroke(`M${px2 + px * .5},1160 L${px2 + px * .5},880 M${px2 - 50 + px * .5},910 L${px2 + 50 + px * .5},910`, '#5a3a22', 9);
  s += stroke(`M${-200 + px * .5},905 Q${700 + px * .5},960 ${1300 + px * .5},905`, '#3a2416', 3, 'opacity=".6"');
  if (o.tracks) s += PROPS.rails(o.trackY ?? 1300, px);
  s += grassTufts(1150, 1900, 40, 4, '#b8903e');
  return s;
};
BG.barn = (t, o = {}) => {
  let s = plankWall(-200, 1350, '#8a4b2b');
  s += rect(-200, 200, W + 400, 50, '#5e2f1a') + stroke('M-200,240 L1280,900', '#5e2f1a', 44) + stroke('M1280,240 L-200,900', '#5e2f1a', 44, 'opacity=".9"');
  s += rect(700, 360, 260, 260, '#1d2a4f', 'stroke="#3a1d10" stroke-width="18"') + moon(830, 470, 55) + stroke('M830,360 L830,620 M700,490 L960,490', '#3a1d10', 12);
  s += floorBoards(1350, '#a86a3a');
  s += ell(540, 1600, 900, 220, '#e3c06a') + ell(540, 1560, 700, 150, '#edd07c');
  for (let i = 0; i < 30; i++) { const R = rng(i + 3); s += stroke(`M${R() * W},${1400 + R() * 400} l${(R() - .5) * 60},-20`, '#c9a24a', 4); }
  s += g(rect(-170, -200, 340, 200, '#e0b85a', 'rx="16" stroke="#a8823a" stroke-width="6"') + stroke('M-170,-130 L170,-130 M-170,-70 L170,-70', '#a8823a', 6), 'translate(170,1420)');
  s += g(rect(-170, -200, 340, 200, '#e0b85a', 'rx="16" stroke="#a8823a" stroke-width="6"') + stroke('M-170,-130 L170,-130 M-170,-70 L170,-70', '#a8823a', 6), 'translate(930,1440)');
  if (o.lamp !== false) s += g(stroke('M0,-200 L0,-60', '#2a1a10', 5) + rect(-34, -60, 68, 110, '#f6d98a', 'rx="12" stroke="#2a1a10" stroke-width="7"') + circ(0, 0, 160, '#ffcc66', `opacity="${.14 + .03 * Math.sin(t * 9)}"`), 'translate(330,520)');
  s += particles(t, 'dust', 26, 7);
  return s;
};
BG.parlor = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#3f7f73');
  for (let x = -200; x < W + 200; x += 70) s += rect(x, -200, 26, 1500, '#4a8d80');
  s += rect(-200, 1080, W + 400, 280, '#6b3f22') + rect(-200, 1080, W + 400, 26, '#8a5530');
  for (let x = -120; x < W + 200; x += 220) s += rect(x, 1140, 170, 170, 'none', 'stroke="#4e2c17" stroke-width="6"');
  // window with curtains
  s += rect(60, 260, 330, 470, '#bfe3f0', 'stroke="#5a3418" stroke-width="18"') + rect(60, 560, 330, 170, '#9ccf8a') + stroke('M225,260 L225,730 M60,495 L390,495', '#5a3418', 10);
  s += path('M20,230 L150,230 Q110,500 160,760 L20,760Z', '#b8302b') + path('M430,230 L300,230 Q340,500 290,760 L430,760Z', '#b8302b') + rect(0, 210, 450, 34, '#d9b24a', 'rx="10"');
  // framed portrait
  s += rect(700, 330, 230, 280, '#e9dcbc', 'stroke="#c99512" stroke-width="16"') + circ(815, 440, 55, '#c9a27a') + path('M745,600 Q815,500 885,600Z', '#3a3a4a');
  s += floorBoards(1350, '#8a5a32');
  if (o.clock !== false) s += g(rect(-60, -520, 120, 520, '#5a3418', 'rx="10" stroke="#2a1a10" stroke-width="6"') + circ(0, -430, 44, '#f6efd8', 'stroke="#2a1a10" stroke-width="5"') + stroke(`M0,-430 L0,-462 M0,-430 L${Math.cos(t) * 26},${-430 + Math.sin(t) * 26}`, '#2a1a10', 4) + stroke(`M0,-360 L${Math.sin(t * 3) * 30},-140`, '#c99512', 5) + circ(Math.sin(t * 3) * 30, -130, 16, '#d9b24a'), 'translate(990,1360)');
  return s;
};
BG.carnival = (t, o = {}) => {
  let s = sky([[0, '#2b1d4f'], [.6, '#9a4a7a'], [1, '#f08a6a']]);
  const R = rng(4); for (let i = 0; i < 30; i++) s += circ(R() * W, R() * 600, 2 + R() * 2, '#fff', `opacity="${.3 + .4 * Math.abs(Math.sin(t * 2 + i))}"`);
  // ferris wheel
  let fw = circ(0, 0, 330, 'none', 'stroke="#3a2a5a" stroke-width="14"') + circ(0, 0, 40, '#3a2a5a');
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * .15; fw += stroke(`M0,0 L${Math.cos(a) * 330},${Math.sin(a) * 330}`, '#3a2a5a', 6) + rect(Math.cos(a) * 330 - 24, Math.sin(a) * 330, 48, 40, ['#e05a7a', '#f2c230', '#2f7ab8'][i % 3], 'rx="8"'); }
  s += g(fw + stroke('M0,0 L-200,620 M0,0 L200,620', '#3a2a5a', 16), 'translate(860,560)');
  // tent
  let tent = '';
  for (let i = 0; i < 8; i++) tent += path(`M0,-430 L${-440 + i * 110},0 L${-330 + i * 110},0Z`, i % 2 ? '#f4ead8' : '#d9392f', 'stroke="#7a1a1a" stroke-width="3"');
  tent += path('M-440,0 L-440,230 L440,230 L440,0Z', '#d9392f') + [...Array(8)].map((_, i) => rect(-440 + i * 110, 0, 55, 230, '#f4ead8')).join('') + path('M-90,230 L-90,60 Q0,20 90,60 L90,230Z', '#2a1020') + stroke('M0,-430 L0,-520', '#3a2416', 8) + path('M0,-520 L70,-495 L0,-470Z', '#f2c230');
  s += g(tent, 'translate(360,1050)');
  s += bunting(140, t) + bulbsRow(-40, 1120, 1300 - 1080 + 220, t, 14);
  if (o.sign !== false) s += g(rect(-280, -70, 560, 140, '#6e1119', 'rx="14" stroke="#d9a441" stroke-width="8"') + bulbsRow(-260, 260, -78, t, 10).replace(/cy="-78"/g, 'cy="-78"') + TXT(0, 38, 100, '#FFF1D2', o.sign || 'CARNIVAL', 'stroke="#3a0a0f" stroke-width="3" letter-spacing="4"'), 'translate(360,560)');
  s += ground(1280, '#c9925a', '#d9a46a');
  s += grassTufts(1300, 1900, 20, 9, '#a8743a');
  return s;
};
BG.museum = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5a1f24');
  for (let x = -200; x < W + 200; x += 180) s += rect(x, -200, 8, 1500, '#4a171b');
  s += rect(-200, 1050, W + 400, 300, '#3a2416') + rect(-200, 1050, W + 400, 22, '#6b4027');
  s += g(rect(-380, -80, 760, 160, '#f6e7c4', 'rx="12" stroke="#2a1a10" stroke-width="10"') + TXT(0, 40, 84, '#b8302b', o.sign || 'MUSEUM OF CRIME', 'letter-spacing="2"'), 'translate(540,230) scale(.82)');
  s += PROPS.wantedSign(150, 640, .75, ['WANTED', '$500']) + PROPS.wantedSign(930, 640, .75, ['WANTED', 'REWARD']);
  let fl = rect(-200, 1350, W + 400, H, '#2a2a30');
  for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) fl += rect(-200 + i * 110, 1350 + j * 110, 110, 110, '#d9d0c0');
  s += fl;
  return s;
};
BG.theater = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#3a0f1a');
  s += curtainSide(-60, 1400, '#a8202e', false) + curtainSide(1140, 1400, '#a8202e', true);
  s += g(rect(-330, -110, 660, 220, '#1d1018', 'rx="16" stroke="#d9a441" stroke-width="10"') + bulbsRow(-300, 300, -90, t, 12) + bulbsRow(-300, 300, 90, t, 12) + TXT(0, -6, 64, '#FFD21F', 'NOW SHOWING') + TXT(0, 64, 46, '#FFF1D2', 'CRIME DOESN\'T PAY'), 'translate(540,260)');
  for (const px of [230, 850]) s += g(rect(-120, -170, 240, 340, '#f2c230', 'stroke="#d9a441" stroke-width="12"') + rect(-100, -150, 200, 300, '#2f4a7a') + circ(0, -40, 50, '#d9ae7f') + path('M-80,150 Q0,10 80,150Z', '#b8302b') + TXT(0, 120, 36, '#fff', 'THRILLS!'), `translate(${px},720)`);
  s += rect(-200, 1300, W + 400, H, '#8a1a26');
  for (let i = 0; i < 12; i++) s += stroke(`M${-200 + i * 140},1300 L${-500 + i * 200},${H + 100}`, '#a8283a', 8, 'opacity=".6"');
  return s;
};
BG.funhouse = (t, o = {}) => {
  let s = sky([[0, '#2a1440'], [1, '#120a20']]);
  for (let x = -200; x < W + 200; x += 160) s += rect(x, -200, 80, 1500, '#341a50', 'opacity=".6"');
  s += PROPS.web(-20, -20, 1.4) + PROPS.web(1100, -20, 1.4, true);
  s += PROPS.ghost(170, 640, 1.2, t) + PROPS.ghost(900, 820, 1, t + 2) + PROPS.ghost(780, 420, .8, t + 4);
  if (o.sign !== false) { const fl = (Math.floor(t * 8) % 11) ? 1 : .4; s += g(TXT(0, 0, 120, '#ff7ad0', 'FUN HOUSE', `opacity="${fl}" stroke="#ffd0f0" stroke-width="4" letter-spacing="6"`) + ell(0, -40, 360, 90, '#ff7ad0', `opacity="${.15 * fl}"`), 'translate(540,280)'); }
  let fl2 = rect(-200, 1320, W + 400, H, '#1a1028');
  for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) fl2 += rect(-200 + i * 110, 1320 + j * 110, 110, 110, '#3a2058');
  s += fl2 + rect(-200, 1310, W + 400, 20, '#ff7ad0', 'opacity=".5"');
  if (o.lights) s += PROPS.filmLight(70, 1300, 1, false, true) + PROPS.filmLight(1010, 1300, 1, true, true);
  return s;
};
BG.pike = (t, o = {}) => {
  let s = sky([[0, '#f08a5a'], [.5, '#f7b77a'], [1, '#ffe0a8']]);
  s += sun(540, 980, 200, '#f25c3a', { stripes: true, stripeCol: '#ffc49a' });
  s += rect(-200, 960, W + 400, 160, '#3d7fa8') + [...Array(6)].map((_, i) => stroke(`M${-100 + ((i * 230 + t * 40) % 1400)},${990 + i * 22} l90,0`, '#a8d8f0', 5, 'opacity=".7"')).join('');
  // roller coaster lattice
  let rc = stroke('M-200,700 Q100,400 300,700 Q480,960 640,560 Q760,300 900,620 L1300,620', '#f4ead8', 14);
  for (let x = -180; x < 1300; x += 70) rc += stroke(`M${x},1000 L${x},${x < 300 ? 650 : x < 640 ? 760 : 620}`, '#f4ead8', 6, 'opacity=".8"');
  s += g(rc, '', 'opacity=".85"');
  // funhouse facade
  s += rect(140, 640, 800, 620, '#5a2a7a', 'stroke="#2a1440" stroke-width="12"') + path('M120,660 L540,420 L960,660Z', '#7a3aa0', 'stroke="#2a1440" stroke-width="12"');
  s += circ(540, 560, 70, '#f4ead8', 'stroke="#2a1440" stroke-width="8"') + circ(515, 545, 10, '#2a1440') + circ(565, 545, 10, '#2a1440') + circ(540, 575, 16, '#e8352b') + path('M500,595 Q540,630 580,595', 'none', 'stroke="#2a1440" stroke-width="6"');
  s += g(rect(-300, -60, 600, 120, '#1d1018', 'rx="14" stroke="#ff7ad0" stroke-width="8"') + TXT(0, 38, 96, '#ff7ad0', 'FUN HOUSE', 'letter-spacing="5"'), 'translate(540,760)');
  s += path('M380,1260 L380,960 Q540,880 700,960 L700,1260Z', '#140a20', 'stroke="#2a1440" stroke-width="10"');
  s += bulbsRow(150, 930, 650, t, 16);
  s += floorBoards(1260, '#b88a5a');
  return s;
};
BG.morgue = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#cfe2e4');
  for (let x = -200; x < W + 200; x += 90) s += rect(x, -200, 4, 1500, '#a9c4c8');
  for (let y = -200; y < 1300; y += 90) s += rect(-200, y, W + 400, 4, '#a9c4c8');
  s += rect(-200, 1300, W + 400, H, '#8fa3a8') + rect(-200, 1300, W + 400, 18, '#6f8388');
  s += g(stroke('M0,-200 L0,-30', '#3a3a44', 8) + path('M-120,40 L-70,-30 L70,-30 L120,40Z', '#4a5a66', 'stroke="#2a3440" stroke-width="6"') + path('M-120,40 L-520,1200 L520,1200 L120,40Z', '#fffbe0', 'opacity=".18"'), 'translate(540,200)');
  s += rect(80, 420, 240, 300, '#e9f2f2', 'stroke="#6f8388" stroke-width="10"') + rect(120, 470, 160, 60, '#3a8ac9') + stroke('M120,580 L280,580 M120,620 L250,620 M120,660 L270,660', '#6f8388', 6);
  return s;
};
BG.cemetery = (t, o = {}) => {
  let s = sky([[0, '#6fa8d8'], [.6, '#bfe0f0'], [1, '#f6e7c4']]);
  s += cloud(260, 360, 1.1, '#fff') + cloud(860, 520, .9, '#fff');
  s += path('M-200,1150 Q300,980 700,1080 Q1000,1150 1300,1050 L1300,1920 L-200,1920Z', '#7fb35a');
  s += path('M-200,1300 Q400,1200 1300,1290 L1300,1920 L-200,1920Z', '#6aa04a');
  s += g(rect(-28, -520, 56, 520, '#6b4027') + circ(0, -560, 170, '#4f8a3a') + circ(-110, -480, 120, '#5a9a42') + circ(110, -470, 120, '#4a823a'), 'translate(940,1180)');
  const stone = (x, y, sc) => g(path('M-60,0 L-60,-130 Q-60,-180 0,-180 Q60,-180 60,-130 L60,0Z', '#b8b4ac', 'stroke="#6a6660" stroke-width="6"') + stroke('M-30,-120 L30,-120 M-24,-90 L24,-90', '#8a8680', 5), `translate(${x},${y}) scale(${sc})`);
  s += stone(120, 1150, .7) + stone(330, 1120, .6) + stone(700, 1110, .55) + stone(80, 1330, 1);
  for (let x = -100; x < 1200; x += 60) s += rect(x, 1080, 10, 90, '#3a3a40', 'opacity=".5"');
  s += grassTufts(1300, 1900, 30, 12, '#4f8a3a');
  return s;
};
BG.grave_cut = (t, o = {}) => {
  const surf = o.surf ?? 720;
  let s = sky([[0, '#6fa8d8'], [1, '#f6e7c4']]);
  s += g(rect(-60, -160, 120, 160, '#b8b4ac', 'stroke="#6a6660" stroke-width="6"') + path('M-60,-160 Q0,-230 60,-160Z', '#b8b4ac', 'stroke="#6a6660" stroke-width="6"'), `translate(540,${surf})`);
  s += rect(-200, surf - 10, W + 400, 40, '#6aa04a') + rect(-200, surf + 30, W + 400, H, '#6b4027') + rect(-200, surf + 30, W + 400, 30, '#55321e');
  const R = rng(11); for (let i = 0; i < 30; i++) s += ell(R() * W, surf + 100 + R() * (H - surf), 10 + R() * 14, 7 + R() * 8, '#4e2e1b', 'opacity=".8"');
  return s;
};
BG.mapbg = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#c9a46a');
  s += rect(60, 260, 960, 1300, '#f1e2bc', 'stroke="#8a6a3a" stroke-width="10"');
  // simplified western/central USA outline + coastline
  s += path('M120,420 L560,420 L560,700 L960,700 L960,1300 L820,1360 L700,1300 L560,1330 L430,1260 L300,1210 L230,1120 L180,980 L140,820 L110,640Z', '#e7d29e', 'stroke="#8a6a3a" stroke-width="6"');
  s += path('M120,420 L110,640 L140,820 L180,980 L230,1120 L300,1210', 'none', 'stroke="#3d7fa8" stroke-width="10" stroke-linecap="round"');
  s += rect(60, 260, 70, 1300, '#9cc6d8', 'opacity=".5"');
  s += path('M600,960 L900,960 L900,1070 L860,1120 L760,1110 L680,1090 L600,1060 L600,1000 L520,1000 L520,960Z', '#e9b36a', 'stroke="#8a6a3a" stroke-width="5"');
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'vest', hair: 'short', hairColor: '#5a3a22', hat: 'cowboy', hatCol: '#8a5a2b', robe: '#efe4c8', vest: '#6b4226', pants: '#3d4f73', bandana: '#c9302c', belt: '#3e2c1c' };
const DEAD = { ...HERO, skin: '#aebc94', noBlush: true, expr: 'sleep', blink: false };
const GLOW = { ...DEAD, skin: '#ff6a48', robe: '#ff8a5a', vest: '#e0402a', pants: '#c8302a', hatCol: '#ff4a3a', bandana: '#ffd23f', belt: '#9a1f1a' };

window.STORY = {
  title: 'The Dead Outlaw',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    dead: DEAD,
    glow: GLOW,
    bud1: { ...HERO, hatCol: '#4a3a2a', vest: '#3a4a3a', robe: '#d9cfb0', bandana: '#2f5a9a', mask: true, hairColor: '#2a1a10' },
    bud2: { ...HERO, hatCol: '#c9a06a', vest: '#7a2f2f', robe: '#e9dcc0', bandana: '#2e8b57', mask: true, hairColor: '#a86a3a' },
    posse1: { ...HERO, hatCol: '#3a2e28', vest: '#2f2f36', robe: '#d9cfb0', bandana: '#6b4226', badge: true, beard: 'mustache', expr: 'angry' },
    posse2: { ...HERO, hatCol: '#e0c9a0', vest: '#5a3a22', robe: '#c9d6e0', bandana: '#b8302b', badge: true, beard: 'mustache', hairColor: '#7a5a3a', expr: 'angry' },
    undertaker: { outfit: 'suit', robe: '#22202a', hair: 'short', hairColor: '#8a8a90', hat: 'tophat', beard: 'mustache', stacheCol: '#9a9aa0' },
    carny1: { outfit: 'suit', robe: '#7a2f3a', pattern: 'stripes', hair: 'short', hat: 'bowler', beard: 'mustache', hairColor: '#3b2a1e' },
    carny2: { outfit: 'suit', robe: '#2f4a7a', pattern: 'stripes', hair: 'short', hat: 'bowler', hatCol: '#5a3a22', beard: 'mustache', hairColor: '#a86a3a' },
    lady: { ...PRESETS.mom, robe: '#5a7ab0', expr: 'shocked' },
    kid: { ...PRESETS.girl, expr: 'happy' },
    gent: { outfit: 'suit', robe: '#5a4a3a', hair: 'short', hat: 'bowler', hatCol: '#2a2a30', beard: 'mustache' },
    crew: { outfit: 'shirt70', robe: '#e07a2a', hair: 'shaggy', hairColor: '#6a4a2a', beard: 'mustache' },
    crew2: { outfit: 'shirt70', robe: '#3a8a9a', hair: 'curly', hat: 'straw70', capColor: '#d9392f', skin: '#b98a5e' },
    coroner: { outfit: 'labcoat', hair: 'short', hairColor: '#222' },
  },
  captions: { skip: ['The Dead Outlaw'], red: ['you have to live one', 'so cooked', "you're dead", 'sixty-five years', 'wrong train', 'forty-six dollars', 'the end of you', 'gets an idea', 'nickel', "that's our brother", 'carnival', 'sold again', 'dummy', 'snaps off', 'bone inside', 'nineteen twenty-four', 'your name', 'concrete', 'on tour again', 'Elmer McCurdy'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who+1.6',
    title: 'The Dead Outlaw-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE DEAD OUTLAW', halo: true, bg: '#6e1a1a', char: { ...DEAD, expr: 'sleep' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE BROKE EMPEROR', char: { outfit: 'suit', hair: 'short', hat: 'tophat', beard: 'full', expr: 'smug' } },
      { label: 'THE SNOW EATER', char: { outfit: 'rags', hair: 'bob', expr: 'happy', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Dead Outlaw-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => PROPS.coffin(540, 1180, 1.05),
      actors: [{ id: 'dead', x: 540, y: 1160, s: 1.05, keys: [{ at: 'cooked', expr: 'worried', blink: true }, { at: 'cooked', fx: 'shake', dur: .5, amp: 18 }] }],
      overlays: [{ type: 'title', lines: ['THE DEAD', 'OUTLAW'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're dead", bg: 'funhouse', music: 'mischief', bgo: { sign: false },
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      back: (t) => glowFx(540, 1720, 1.35, t, '#9be05a') + PROPS.coffin(540, 1740, 1.35),
      actors: [{ id: 'dead', x: 540, y: 1720, s: 1.35 }],
      sfx: [{ at: 'dead', name: 'gong', gain: -8 }],
    },
    { at: "And you're still on tour", bg: 'carnival', bgo: { sign: false },
      cam: { s0: 1.0, s1: 1.07 },
      back: (t) => PROPS.coffin(560, 1700, 1.1, { sign: 'SEE THE OUTLAW!', signSize: 40 }) + g(rect(-330, 0, 660, 60, '#7a4a2a', 'stroke="#3a2010" stroke-width="8"') + circ(-230, 90, 60, '#c9302c', 'stroke="#2a1a10" stroke-width="8"') + circ(230, 90, 60, '#c9302c', 'stroke="#2a1a10" stroke-width="8"'), 'translate(560,1700)'),
      actors: [{ id: 'dead', x: 560, y: 1690, s: 1.1, keys: [{ at: 'tour', fx: 'shake', dur: .3, amp: 6 }] }],
      overlays: [{ type: 'label', at: 'sixty-five', text: '65 YEARS', size: 150, y: 170 }],
      sfx: [{ at: 'tour', name: 'fanfare', gain: -10 }],
    },
    { at: 'Strangers pay to stare', bg: 'museum',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: (t) => PROPS.coffin(540, 1560, 1.0) + PROPS.ropes(540, 1650, 760),
      actors: [{ id: 'dead', x: 540, y: 1550, s: 1.0, keys: [{ at: 'remembers', expr: 'worried', blink: true }] }],
      front: (t, lt, sh) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1800, s: 1.05, seed: 3 }) + (t > sh.R('your name') ? g(rect(-170, -50, 340, 100, '#f6e7c4', 'rx="8" stroke="#2a1a10" stroke-width="6"') + TXT(0, 32, 76, '#b8302b', 'NAME: ???'), `translate(540,${1120}) scale(${Ease.back(clamp((t - sh.R('your name')) / .3))})`) : ''),
      sfx: [{ at: 'your name', name: 'pop' }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Oklahoma', bg: 'okla_plains', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1740, s: 1.5, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'location', title: 'OKLAHOMA', sub: '1911', y: 170 }],
    },
    { at: 'You and two buddies', bg: 'okla_plains', bgo: { tracks: true, trackY: 1240 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'bud1', x: 220, y: 1760, s: 1.15, pose: 'hips', expr: 'smug' },
        { id: 'bud2', x: 860, y: 1760, s: 1.15, pose: 'hips', expr: 'smug' },
        { id: 'hero', x: 540, y: 1800, s: 1.3, mask: true, pose: 'point', expr: 'smug', z: 3, keys: [{ at: 'cash', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'full of cash', text: '$$$', size: 170, y: 170 }],
      sfx: [{ at: 'cash', name: 'ding', gain: -6 }],
    },
    { at: 'But you stop the wrong train', bg: 'okla_plains', bgo: { tracks: true, trackY: 1240 },
      cam: { s0: 1.0, s1: 1.04 },
      back: (t, lt) => PROPS.train(lerp(1300, 80, Ease.out(clamp(lt / 1.0))), 1250, .7, t, { spin: lt < 1 ? 1 : 0, car: '#8a2f3a' }),
      actors: [
        { id: 'hero', x: 300, y: 1780, s: 1.25, mask: true, pose: 'armsUp', expr: 'happy', keys: [{ at: 'wrong', expr: 'shocked' }, { at: 'wrong', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'bud1', x: 760, y: 1820, s: 1.2, pose: 'point', expr: 'happy', keys: [{ at: 'wrong', expr: 'shocked' }] }],
      sfx: [{ at: 'stop', name: 'whoosh_big', gain: -4 }, { at: 'wrong', name: 'uhoh', gain: -6 }],
    },
    { at: 'You get forty-six dollars', bg: 'okla_plains', bgo: { tracks: true, trackY: 1240 },
      cam: { s0: 1.15, s1: 1.2, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.5, pose: 'hold', expr: 'sad', hands: [[-150, -240], [150, -240]] }],
      front: (t, lt, sh) => {
        const k = clamp((t - sh.R('two jugs')) / .3);
        return (k > 0 ? PROPS.jug(540 - 225, 1780 - 1.5 * 200, 1.3 * Ease.back(k), -8) + PROPS.jug(540 + 225, 1780 - 1.5 * 200, 1.3 * Ease.back(k), 8) : '');
      },
      overlays: [{ type: 'label', at: 'forty-six', text: '$46', size: 180, y: 160, until: 'two jugs' }],
      sfx: [{ at: 'whiskey', name: 'pop', gain: -3 }],
    },
    { at: 'Three days later', bg: 'barn', music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [
        { id: 'posse1', x: 760, y: 1500, s: .9, pose: 'point', z: 1 },
        { id: 'posse2', x: 950, y: 1520, s: .9, pose: 'hips', z: 1 },
        { id: 'hero', x: 300, y: 1800, s: 1.3, expr: 'scared', shiver: 2, z: 3, look: 1, keys: [{ at: 'finds you', expr: 'shocked' }] }],
      front: (t) => g(rect(-260, -260, 520, 260, '#e0b85a', 'rx="20" stroke="#a8823a" stroke-width="8"') + stroke('M-260,-170 L260,-170 M-260,-80 L260,-80', '#a8823a', 7), 'translate(300,1880)'),
      sfx: [{ at: 'posse', name: 'riser', gain: -8 }],
    },
    { at: 'Bang', bg: 'barn', trans: 'flash', bgo: { lamp: false },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.4, expr: 'shocked', keys: [{ at: "And that's", rot: -88, x: 760, y: 1760, dur: .4, ease: 'bounce' }, { at: "And that's", expr: 'dead' }] }],
      shakes: [{ at: 'Bang', amp: 30, dur: .4 }],
      particles: [{ kind: 'dust', n: 30, seed: 2 }],
      sfx: [{ at: "that's", name: 'thud' }, { at: 'end of you', name: 'sad', gain: -6 }],
    },
    { at: 'Nobody claims your body', bg: 'parlor',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => g(rect(-260, -30, 520, 40, '#5a3418', 'stroke="#2a1a10" stroke-width="6"') + rect(-240, 0, 24, 230, '#5a3418') + rect(216, 0, 24, 230, '#5a3418') + rect(-260, -50, 520, 24, '#f4f1ea'), 'translate(360,1560)'),
      actors: [
        { id: 'dead', x: 560, y: 1450, s: .95, rot: -90, z: 1 },
        { id: 'undertaker', x: 840, y: 1820, s: 1.3, pose: 'chin', expr: 'neutral', z: 2, keys: [{ at: 'idea', expr: 'smug' }, { at: 'idea', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t, lt, sh) => PROPS.bulb(840, 1820 - 1.3 * 720, 1, (t - sh.R('idea')) / .3),
      sfx: [{ at: 'idea', name: 'ding', gain: -4 }],
    },
    { at: 'He embalms you', bg: 'parlor',
      cam: { s0: 1.0, s1: 1.07, oy: 1200 },
      back: (t) => PROPS.coffin(380, 1700, 1.2),
      actors: [
        { id: 'dead', x: 380, y: 1690, s: 1.2, opacity: 0, keys: [{ at: 'stands', opacity: 1, dur: .25 }] },
        { id: 'undertaker', x: 860, y: 1800, s: 1.3, pose: 'present', expr: 'happy' }],
      sfx: [{ at: 'embalms', name: 'squish', gain: -8 }, { at: 'stands', name: 'thud', gain: -4 }],
    },
    { at: 'A nickel a peek', bg: 'parlor',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      back: (t) => PROPS.coffin(540, 1600, 1.05),
      actors: [
        { id: 'dead', x: 540, y: 1590, s: 1.05 },
        { id: 'lady', x: 170, y: 1880, s: 1.15, z: 3 },
        { id: 'gent', x: 920, y: 1880, s: 1.15, expr: 'shocked', z: 3 }],
      overlays: [{ type: 'poster', at: 'nickel', lines: [['A NICKEL', 'w'], ['A PEEK', 'r']], y: 110 }],
      sfx: [{ at: 'peek', name: 'ding', gain: -4 }],
    },
    { at: 'Five years later', bg: 'parlor', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'carny1', x: 300, y: 1800, s: 1.3, pose: 'cry', expr: 'sad' },
        { id: 'carny2', x: 780, y: 1800, s: 1.3, pose: 'cry', expr: 'sad' }],
      front: (t) => PROPS.tears(300, 1800 - 1.3 * 390, t, 1.3) + PROPS.tears(780, 1800 - 1.3 * 390, t + .3, 1.3),
      overlays: [{ type: 'label', at: 'Five', text: '1916', size: 140, y: 170 }],
      sfx: [{ at: 'crying', name: 'sad', gain: -8 }],
    },
    { at: 'They say', bg: 'parlor',
      cam: { s0: 1.2, s1: 1.26, oy: 1000 },
      back: (t) => PROPS.coffin(180, 1880, 1.1),
      actors: [
        { id: 'dead', x: 180, y: 1870, s: 1.1, z: 1 },
        { id: 'carny1', x: 640, y: 1880, s: 1.4, pose: 'point', expr: 'sad', talk: true, z: 2, hands: [[-90, -125], [-200, -300]], keys: [{ at: 'brother$', talk: false }] }],
      front: (t) => PROPS.tears(640, 1880 - 1.4 * 390, t, 1.4),
      overlays: [{ type: 'bubble', at: "that's our", text: "THAT'S OUR<br>BROTHER!", x: 650, y: 700 }],
    },
    { at: "They're not", bg: 'parlor',
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [
        { id: 'carny1', x: 330, y: 1840, s: 1.35, expr: 'smug', pose: 'hips' },
        { id: 'carny2', x: 760, y: 1840, s: 1.35, expr: 'smug', pose: 'hips' }],
      sfx: [{ at: 'not', name: 'uhoh', gain: -8 }],
    },
    { at: 'They run a carnival', bg: 'carnival', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'carny1', x: 240, y: 1820, s: 1.25, expr: 'happy', pose: 'armsUp', keys: [{ at: 'carnival', fx: 'hop', dur: .35, amp: 40 }] },
        { id: 'carny2', x: 840, y: 1820, s: 1.25, expr: 'happy', pose: 'armsUp', keys: [{ at: 'carnival', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'carnival', name: 'fanfare', gain: -6 }],
    },
    { at: "Now you're the star", bg: 'carnival', bgo: { sign: false },
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t) => rays(540, 1150, '#fff3c4', 18, .14, t) + PROPS.coffin(540, 1560, 1.0, { sign: '★ STAR ★', signSize: 60 }),
      actors: [{ id: 'dead', x: 540, y: 1550, s: 1.0 }],
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1800, s: 1.05, seed: 6 }),
      particles: [{ kind: 'sparkles', n: 18, seed: 5 }],
      sfx: [{ at: 'star', name: 'sparkle', gain: -4 }],
    },
    { at: 'Then you get sold', bg: 'carnival', bgo: { sign: false },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => PROPS.coffin(380, 1700, 1.15),
      actors: [
        { id: 'dead', x: 380, y: 1690, s: 1.15, keys: [{ at: 'sold', fx: 'shake', dur: .3 }, { at: 'sold again', fx: 'shake', dur: .3 }] },
        { id: 'carny1', x: 850, y: 1800, s: 1.25, pose: 'present', expr: 'happy',
          keys: [{ at: 'sold again', hat: 'tophat', robe: '#2f5a3a', pattern: 'none', beard: null, hair: 'bald' }] }],
      overlays: [
        { type: 'label', at: 'sold', text: 'SOLD!', size: 170, y: 170, until: 'And sold' },
        { type: 'label', at: 'sold again', text: 'SOLD AGAIN!', size: 150, y: 170 }],
      sfx: [{ at: 'sold', name: 'thud', gain: -3 }, { at: 'sold again', name: 'thud', gain: -3 }],
    },
    { at: 'Carnivals', bg: 'carnival', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: (t) => PROPS.coffin(540, 1640, 1.1),
      actors: [{ id: 'dead', x: 540, y: 1630, s: 1.1 }],
    },
    { at: 'Crime museums', bg: 'museum', trans: 'whip', dir: -1,
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t) => PROPS.coffin(540, 1600, 1.05) + PROPS.ropes(540, 1700, 760),
      actors: [{ id: 'dead', x: 540, y: 1590, s: 1.05 }],
    },
    { at: 'Movie theater lobbies', bg: 'theater', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t) => PROPS.coffin(540, 1640, 1.05),
      actors: [{ id: 'dead', x: 540, y: 1630, s: 1.05 }],
    },
    { at: 'Every new owner', bg: 'theater',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => PROPS.coffin(300, 1700, 1.1),
      actors: [
        { id: 'dead', x: 300, y: 1690, s: 1.1 },
        { id: 'gent', x: 800, y: 1800, s: 1.3, pose: 'chin', expr: 'worried', look: -1, keys: [{ at: 'less', fx: 'tilt', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'bubble', at: 'less', text: "WHO'S<br>THIS GUY?", x: 800, y: 780 }],
    },
    { at: 'Until everybody thinks', bg: 'theater',
      cam: { s0: 1.0, s1: 1.07, oy: 1200 },
      back: (t) => PROPS.coffin(540, 1600, 1.05),
      actors: [
        { id: 'dead', x: 540, y: 1590, s: 1.05 },
        { id: 'kid', x: 880, y: 1820, s: .95, pose: 'point', look: -1, hands: [[-90, -125], [-200, -300]], keys: [{ at: 'dummy', fx: 'hop', dur: .3, amp: 25 }] }],
      front: (t, lt, sh) => t > sh.R('dummy') ? g(stroke('M0,-80 L-40,0', '#3a2416', 4) + rect(-130, 0, 260, 110, '#f6e7c4', 'rx="10" stroke="#3a2416" stroke-width="6"') + TXT(0, 80, 74, '#b8302b', 'DUMMY'), `translate(420,${1590 - 1.05 * 260}) rotate(-8) scale(${Ease.back(clamp((t - sh.R('dummy')) / .3))})`) : '',
      sfx: [{ at: 'dummy', name: 'pop_hi', gain: -3 }],
    },
    { at: 'So they cover you', bg: 'funhouse', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t, lt, sh) => (t > sh.R('paint') ? glowFx(400, 1700, 1.2, t) : '') + PROPS.coffin(400, 1710, 1.2, { satin: '#3a2058' }),
      actors: [
        { id: 'dead', x: 400, y: 1700, s: 1.2, keys: [{ at: 'paint', ...GLOW }] },
        { id: 'crew', x: 880, y: 1820, s: 1.2, robe: '#6a5a8a', outfit: 'tunic', beard: 'mustache', hair: 'short', pose: 'swing', expr: 'happy', z: 3 }],
      front: (t) => g(stroke('M0,0 L-160,-140', '#8a5a2b', 14) + rect(-200, -190, 70, 70, '#ff5a3c', 'rx="10" transform="rotate(-40,-165,-155)"'), `translate(${880 + 1.2 * 162},${1820 - 1.2 * 410}) rotate(${Math.sin(t * 10) * 10})`),
      sfx: [{ at: 'paint', name: 'sparkle', gain: -3 }, { at: 'cover', name: 'squish', gain: -8 }],
    },
    { at: 'And hang you up', bg: 'pike',
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      back: (t) => glowFx(540, 1250, .7, t),
      actors: [{ id: 'glow', x: 540, y: 1250, s: .7, shadow: false }],
      sfx: [{ at: 'by the sea', name: 'whoosh', gain: -8 }],
    },

    // ---------------- 1976 ----------------
    { at: 'Nineteen seventy-six', bg: 'funhouse', bgo: { lights: true, sign: false }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => glowFx(800, 1600, 1.0, t) + PROPS.coffin(800, 1610, 1.0, { satin: '#3a2058' }),
      actors: [
        { id: 'glow', x: 800, y: 1600, s: 1.0 },
        { id: 'crew2', x: 330, y: 1840, s: 1.25, expr: 'happy', pose: 'hold', z: 3 }],
      front: (t) => PROPS.tvcam(520, 1560, .9),
      overlays: [{ type: 'label', at: 'Nineteen', text: '1976', size: 160, y: 160 }],
    },
    { at: 'A guy grabs', bg: 'funhouse', bgo: { lights: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      back: (t) => glowFx(380, 1780, 1.3, t) + PROPS.coffin(380, 1790, 1.3, { satin: '#3a2058' }),
      actors: [
        { id: 'glow', x: 380, y: 1780, s: 1.3, keys: [{ at: 'snaps', armOff: true }, { at: 'snaps', fx: 'shake', dur: .35 }] },
        { id: 'crew', x: 900, y: 1820, s: 1.3, pose: 'grab', flip: true, expr: 'neutral', hands: [[-90, -125], [250, -250]],
          keys: [{ at: 'move', expr: 'grimace' }, { at: 'snaps', x: 960, hands: [[-90, -125], [180, -300]], expr: 'shocked', dur: .2 }] }],
      front: (t, lt, sh) => t > sh.R('snaps') ? PROPS.armOff(960 - 1.3 * 180, 1820 - 1.3 * 300 + 20, -110, 1.3, GLOW.robe, GLOW.skin) : '',
      shakes: [{ at: 'snaps', amp: 16, dur: .3 }],
      sfx: [{ at: 'grabs', name: 'whoosh_fast', gain: -6 }, { at: 'snaps off', name: 'slash', gain: -2 }],
    },
    { at: "There's a bone inside", bg: 'funhouse', bgo: { sign: false }, music: 'dark',
      cam: { s0: 1.0, s1: 1.1, oy: 900 },
      actors: [{ id: 'crew', x: 330, y: 1950, s: 1.5, expr: 'scared', shiver: 3, hands: [[-90, -125], [260, -420]] }],
      front: (t) => PROPS.armOff(720, 1320 - 95, 0, 1.9, GLOW.robe, GLOW.skin),
      sfx: [{ at: 'bone', name: 'boom', gain: -4 }],
    },
    { at: 'So the coroner', bg: 'morgue',
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      back: (t) => g(rect(-260, -30, 520, 40, '#9aa5b1', 'stroke="#5a6470" stroke-width="6"') + rect(-240, 0, 24, 330, '#9aa5b1') + rect(216, 0, 24, 330, '#9aa5b1'), 'translate(400,1620)'),
      actors: [
        { id: 'glow', x: 260, y: 1600, s: 1.05, z: 1, armOff: true, keys: [{ at: 'mouth', expr: 'shocked' }] },
        { id: 'coroner', x: 820, y: 1860, s: 1.4, pose: 'point', expr: 'neutral', look: -1, flip: true, z: 2 }],
      front: (t, lt, sh) => t > sh.R('checks') ? path(`M${820 - 1.4 * 190},${1860 - 1.4 * 340} L300,${1600 - 1.05 * 300} L300,${1600 - 1.05 * 420}Z`, '#fffbe0', 'opacity=".35"') : '',
      sfx: [{ at: 'checks', name: 'pop', gain: -6 }],
    },
    { at: 'He finds a penny', bg: 'sunvoid', music: 'wonder', capY: 1600,
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => {
        const k1 = clamp((t - sh.R('penny')) / .35), k2 = clamp((t - sh.R('ticket')) / .35);
        return (k1 > 0 ? PROPS.penny(540, k2 > 0 ? lerp(820, 620, Ease.out(k2)) : 820, 1.6 * Ease.back(k1)) : '') + (k2 > 0 ? PROPS.ticket(540, 1180, 1.6 * Ease.back(k2), -6) : '');
      },
      sfx: [{ at: 'penny', name: 'ding', gain: -4 }, { at: 'ticket', name: 'pop', gain: -2 }],
    },
    { at: 'They follow that ticket', bg: 'mapbg',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => {
        const k = Ease.inOut(clamp(lt / 1.8));
        const P = q => [lerp(200, 750, q), 1090 - Math.sin(q * Math.PI) * 220 + lerp(0, -60, q)];
        let d = ''; for (let i = 0; i <= 40; i++) { const q = i / 40 * k; const [x, y] = P(q); d += (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); }
        const [hx, hy] = P(k);
        return stroke(d, '#b8302b', 12, 'stroke-dasharray="26 18"') + circ(200, 1090, 20, '#2a1a10') + TXT(240, 1170, 54, '#2a1a10', 'LONG BEACH') + circ(750, 1030, 20, '#b8302b') + TXT(760, 960, 60, '#b8302b', 'OKLAHOMA') + PROPS.ticket(hx, hy - 60, .45, -8);
      },
      sfx: [{ at: 'follow', name: 'whoosh', gain: -6 }, { at: 'Oklahoma', name: 'ding', gain: -4 }],
    },
    { at: 'And back to your name', bg: 'okla_plains',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => rays(540, 1100, '#fff3c4', 18, .18, t),
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.5, expr: 'happy', pose: 'hips' }],
      overlays: [{ type: 'label', at: 'name', text: 'ELMER McCURDY', size: 120, y: 170 }],
      sfx: [{ at: 'name', name: 'sparkle', gain: -4 }],
    },
    { at: 'Three hundred people', bg: 'cemetery', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => PROPS.coffinFlat(540, 1480, 1.0, { flowers: true }),
      front: (t) => PROPS.crowdBacks(t, { rows: 2, per: 5, y: 1680, s: .95, seed: 11 }),
      overlays: [{ type: 'label', at: 'Three hundred', text: '300 PEOPLE', size: 130, y: 170 }],
    },
    { at: 'Then they pour', bg: 'grave_cut', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => PROPS.coffinFlat(540, 1700, 1.0),
      front: (t, lt, sh) => {
        const k = clamp((t - sh.R('concrete')) / 1.0);
        const top = lerp(1560, 1180, Ease.out(k));
        return g(stroke(`M700,${740} L560,${top}`, '#9a9aa0', 60, `opacity="${k > 0 && k < 1 ? 1 : 0}"`) + rect(-200, top, W + 400, 1560 - top, '#9a9aa0') + rect(-200, top, W + 400, 14, '#c9c9cf'), '', k > 0 ? '' : 'opacity="0"')
          + g(rect(-60, -250, 120, 250, '#e0b85a', 'stroke="#2a1a10" stroke-width="6"') + path('M-80,-250 L80,-250 L60,-310 L-60,-310Z', '#e0b85a', 'stroke="#2a1a10" stroke-width="6"') + rect(-90, -20, 180, 40, '#2a2a30', 'rx="16"') + circ(-50, 20, 26, '#2a2a30') + circ(50, 20, 26, '#2a2a30'), 'translate(760,700) scale(.9)');
      },
      overlays: [{ type: 'label', at: 'two feet', text: '2 FEET THICK', size: 120, y: 150 }],
      sfx: [{ at: 'pour', name: 'dig', gain: -2 }, { at: 'concrete', name: 'boom', gain: -6 }],
    },
    { at: 'So nobody can ever', bg: 'grave_cut',
      cam: { s0: 1.1, s1: 1.18, oy: 1500 },
      back: (t) => rect(-200, 1180, W + 400, 380, '#9a9aa0') + rect(-200, 1180, W + 400, 14, '#c9c9cf') + rect(220, 1590, 640, 150, '#3a2315', 'stroke="#3a2010" stroke-width="10"'),
      actors: [{ id: 'dead', x: 790, y: 1700, s: .9, rot: -90, expr: 'serene', shadow: false }],
      front: (t) => rect(220, 1720, 640, 40, '#7a4a2a', 'stroke="#3a2010" stroke-width="8"'),
      capY: 1050,
      sfx: [{ at: 'tour again', name: 'little_bell', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'cemetery', music: 'wonder', capY: 1750,
      cam: { s0: 1.0, s1: 1.2, oy: 1200 },
      front: (t) => g(rect(-170, -340, 340, 340, '#b8b4ac', 'stroke="#6a6660" stroke-width="8"') + path('M-170,-340 Q0,-480 170,-340Z', '#b8b4ac', 'stroke="#6a6660" stroke-width="8"') + TXT(0, -250, 52, '#3a3a40', 'ELMER') + TXT(0, -180, 52, '#3a3a40', 'McCURDY') + TXT(0, -100, 44, '#5a5a60', '1880 - 1911') + rect(-210, -10, 420, 40, '#9a9aa0'), 'translate(540,1500)'),
    },
    { at: 'Just look up', bg: 'funhouse', bgo: { sign: false },
      cam: { s0: 1.2, s1: 1.35, oy: 1000 },
      back: (t) => glowFx(540, 1800, 1.4, t) + PROPS.coffin(540, 1810, 1.4, { satin: '#3a2058' }),
      actors: [{ id: 'glow', x: 540, y: 1800, s: 1.4, keys: [{ at: 'McCurdy$+0.35', expr: 'scared', blink: true }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'ELMER MCCURDY', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'McCurdy$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
