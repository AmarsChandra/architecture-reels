// THE UNKILLABLE MAN (nail_sandwich) — storyboard.
// Michael Malloy, "Mike the Durable": a homeless man in the Bronx, 1933, whom a speakeasy
// gang insured and then failed to kill again and again (antifreeze, turpentine, rat poison,
// a sardine-and-tack sandwich, a snowy night, a taxi) until a gas hose finally did it.
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const NS_GOLD = '#f2c230', NS_GOLD_D = '#b88a12';

// ---- hats ----
const _hatNS = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'fedora': {
      const c = o.hatCol || '#6b4a2e', d = shade(c, -.35);
      let s = ell(0, -r * .62, r * 1.38, r * .24, c, `stroke="${d}" stroke-width="5"`);
      s += path(`M${-r * .82},${-r * .64} L${-r * .74},${-r * 1.42} Q${-r * .4},${-r * 1.6} 0,${-r * 1.34} Q${r * .4},${-r * 1.6} ${r * .74},${-r * 1.42} L${r * .82},${-r * .64} Q0,${-r * .5} ${-r * .82},${-r * .64}Z`, c, `stroke="${d}" stroke-width="5"`);
      s += path(`M${-r * .8},${-r * .78} Q0,${-r * .66} ${r * .8},${-r * .78} L${r * .79},${-r * .96} Q0,${-r * .84} ${-r * .79},${-r * .96}Z`, o.bandCol || '#2a1d17');
      s += stroke(`M${-r * .25},${-r * 1.45} Q0,${-r * 1.3} ${r * .25},${-r * 1.45}`, d, 4, 'opacity=".7"');
      if (o.patch) s += g(rect(-r * .2, -r * .2, r * .4, r * .36, '#4f8a5b', `stroke="#2f5e3b" stroke-width="4"`) + stroke(`M${-r * .14},${-r * .2} L${-r * .14},${-r * .26} M0,${-r * .2} L0,${-r * .26} M${r * .14},${-r * .2} L${r * .14},${-r * .26}`, '#2f5e3b', 3), `translate(${r * .32},${-r * 1.16}) rotate(12)`);
      if (o.frost) s += [-1.1, -.7, -.3, .2, .6, 1.0].map((k, i) => path(`M${r * k - 10},${-r * .5} L${r * k + 10},${-r * .5} L${r * k},${-r * .5 + 26 + (i % 2) * 18}Z`, '#e8f6ff', 'stroke="#9fc6e0" stroke-width="2"')).join('') + path(`M${-r * .74},${-r * 1.42} Q${-r * .4},${-r * 1.6} 0,${-r * 1.34} Q${r * .4},${-r * 1.6} ${r * .74},${-r * 1.42} L${r * .7},${-r * 1.25} Q0,${-r * 1.2} ${-r * .7},${-r * 1.25}Z`, '#ffffff', 'opacity=".9"');
      return s;
    }
    case 'bowler': {
      const c = o.hatCol || '#26232c';
      return ell(0, -r * .72, r * 1.12, r * .17, c) + path(`M${-r * .78},${-r * .72} Q${-r * .82},${-r * 1.62} 0,${-r * 1.62} Q${r * .82},${-r * 1.62} ${r * .78},${-r * .72}Z`, c, `stroke="${shade(c, -.4)}" stroke-width="5"`) + rect(-r * .78, -r * .92, r * 1.56, r * .14, '#111') + rect(-r * .5, -r * 1.45, r * .14, r * .5, '#fff', 'opacity=".12"');
    }
    case 'tophat':
      return rect(-r * 1.05, -r * .78, r * 2.1, r * .18, '#1d1b22', 'rx="8"') + rect(-r * .66, -r * 1.95, r * 1.32, r * 1.22, '#26232c', `stroke="#111" stroke-width="5"`) + rect(-r * .66, -r * 1.0, r * 1.32, r * .2, '#6a4a3a') + rect(-r * .5, -r * 1.85, r * .16, r * .8, '#fff', 'opacity=".12"');
    case 'flatcap': {
      const c = o.hatCol || '#6a6a5a';
      return path(`M${-r * 1.02},${-r * .45} Q${-r * 1.08},${-r * 1.22} ${-r * .1},${-r * 1.22} Q${r * 1.0},${-r * 1.2} ${r * 1.08},${-r * .58} Q${r * .2},${-r * .62} ${-r * 1.02},${-r * .45}Z`, c, `stroke="${shade(c, -.35)}" stroke-width="5"`)
        + path(`M${-r * .4},${-r * .55} Q${r * .5},${-r * .78} ${r * 1.25},${-r * .48} Q${r * .5},${-r * .36} ${-r * .4},${-r * .55}Z`, shade(c, -.25)) + circ(-r * .1, -r * 1.2, r * .08, shade(c, -.3));
    }
    case 'cop': { // 1930s NYPD peaked cap
      const c = '#1f2a4a';
      return path(`M${-r * .86},${-r * .6} L${-r * 1.18},${-r * 1.2} Q0,${-r * 1.42} ${r * 1.18},${-r * 1.2} L${r * .86},${-r * .6}Z`, c, `stroke="#111a33" stroke-width="5"`)
        + rect(-r * .88, -r * .82, r * 1.76, r * .24, '#111827')
        + path(`M${-r * .9},${-r * .6} Q0,${-r * .72} ${r * .9},${-r * .6} Q${r * .7},${-r * .36} 0,${-r * .38} Q${-r * .7},${-r * .36} ${-r * .9},${-r * .6}Z`, '#0b0b10')
        + path(`M0,${-r * 1.18} L${r * .16},${-r * 1.02} L0,${-r * .86} L${-r * .16},${-r * 1.02}Z`, NS_GOLD, `stroke="${NS_GOLD_D}" stroke-width="3"`);
    }
    default: return _hatNS(o, r);
  }
};

// ---- beards ----
const _beardNS = beard;
beard = (o, r) => {
  const hc = o.stacheCol || o.hairColor || '#3b2a1e';
  if (o.beard === 'mustache') return path(`M0,${r * .3} Q${-r * .25},${r * .18} ${-r * .5},${r * .32} Q${-r * .72},${r * .42} ${-r * .66},${r * .2} Q${-r * .74},${r * .5} ${-r * .4},${r * .44} Q${-r * .2},${r * .42} 0,${r * .38} Q${r * .2},${r * .42} ${r * .4},${r * .44} Q${r * .74},${r * .5} ${r * .66},${r * .2} Q${r * .72},${r * .42} ${r * .5},${r * .32} Q${r * .25},${r * .18} 0,${r * .3}Z`, hc);
  if (o.beard === 'walrus') { // big droopy white mustache
    let s = path(`M0,${r * .26} Q${-r * .35},${r * .12} ${-r * .62},${r * .3} Q${-r * .8},${r * .5} ${-r * .7},${r * .7} Q${-r * .58},${r * .5} ${-r * .38},${r * .48} Q${-r * .15},${r * .5} 0,${r * .4} Q${r * .15},${r * .5} ${r * .38},${r * .48} Q${r * .58},${r * .5} ${r * .7},${r * .7} Q${r * .8},${r * .5} ${r * .62},${r * .3} Q${r * .35},${r * .12} 0,${r * .26}Z`, hc, `stroke="${shade(hc, -.25)}" stroke-width="4"`);
    if (o.frost) s += [-.55, -.3, .3, .55].map(k => path(`M${r * k - 7},${r * .45} L${r * k + 7},${r * .45} L${r * k},${r * .45 + 24}Z`, '#e8f6ff', 'stroke="#9fc6e0" stroke-width="2"')).join('');
    return s;
  }
  return _beardNS(o, r);
};

// ---- mouth: licking tongue; walrus moustache keeps the mouth just below it ----
const _mouthNS = mouth;
mouth = (o, r) => {
  if (o.lick) { const y = r * .5, w = Math.sin((o.t || 0) * 14) * 8; return ell(0, y, 22, 14, '#5a1f14', 'stroke="#3a2416" stroke-width="4"') + path(`M-18,${y + 2} Q${-20 + w},${y + 60} 0,${y + 62} Q${20 + w},${y + 60} 18,${y + 2}Z`, '#e8708a', 'stroke="#a8405a" stroke-width="4"') + stroke(`M0,${y + 10} L${w * .5},${y + 46}`, '#a8405a', 3); }
  if (o.burp) { const y = r * .5; return ell(0, y + 6, 24, 26, '#5a1f14', 'stroke="#3a2416" stroke-width="4.5"'); }
  if (o.beard === 'walrus') return g(_mouthNS(o, r), `translate(0,${r * .14})`);
  return _mouthNS(o, r);
};

// ---- head extras: red nose, bandages ----
const _headNS = head;
head = o => {
  let s = _headNS(o);
  const r = 100;
  if (o.redNose) s += circ(0, r * .2, 15, '#e0605a', 'stroke="#b8403a" stroke-width="3"') + circ(-4, r * .16, 4, '#fff', 'opacity=".6"');
  if (o.bandage) {
    s += path(`M${-r * .99},${-r * .36} Q0,${-r * .5} ${r * .99},${-r * .36} L${r * .97},${-r * .14} Q0,${-r * .28} ${-r * .97},${-r * .14}Z`, '#f6f2e8', 'stroke="#c9c1b0" stroke-width="4"');
    s += circ(r * .62, -r * .25, 10, '#d9534f', 'opacity=".55"');
    s += g(rect(-26, -9, 52, 18, '#f4dcb0', 'stroke="#c9a878" stroke-width="3" rx="3"') + rect(-9, -26, 18, 52, '#f4dcb0', 'stroke="#c9a878" stroke-width="3" rx="3"'), `translate(${-r * .6},${r * .35}) rotate(20)`);
  }
  return s;
};

// ---- outfits ----
OUTFITS.overcoat = { robe: '#8a6a44', belt: '#5e4630', collar: '#6e5236' };
OUTFITS.barman = { robe: '#f4f1ea', belt: '#2a2530', collar: '#f4f1ea' };
OUTFITS.police = { robe: '#1f2a4a', belt: '#14141c', collar: '#1f2a4a' };
OUTFITS.doctor = { robe: '#f4f6f8', belt: '#f4f6f8', collar: '#f4f6f8' };
const _bodyNS = body;
body = o => {
  const out = o.outfit, top = -300;
  if (out === 'overcoat' || out === 'police' || out === 'doctor') {
    // a long coat: draw it as a plain suit-shaped robe, then decorate
    let s = _bodyNS({ ...o, outfit: 'suit', collar: out === 'doctor' ? '#cfe0ee' : (out === 'police' ? '#1f2a4a' : '#d8cdb8') });
    const robe = o.robe || OUTFITS[out].robe;
    s = s.replace(/<path d="M-8,-280[^>]*\/>/, ''); // drop the suit's red tie
    if (out === 'overcoat') {
      s += stroke(`M-30,${top} L-6,${top + 150} M30,${top} L6,${top + 150}`, shade(robe, -.3), 8);
      for (let i = 0; i < 3; i++) s += circ(16, top + 170 + i * 46, 8, '#3a2a1e');
      s += g(rect(-24, -20, 48, 40, '#5a7a9a', 'stroke="#3a5a7a" stroke-width="4"') + stroke('M-18,-20 L-18,20 M18,-20 L18,20', '#2a4a6a', 2, 'stroke-dasharray="5 5"'), `translate(-52,${top + 210}) rotate(-8)`);
      s += g(rect(-20, -18, 40, 36, '#b87a4a', 'stroke="#8a5a2a" stroke-width="4"'), `translate(58,${top + 120}) rotate(10)`);
      s += path(`M-70,-40 L-60,-14 L-48,-34 L-36,-14 L-26,-40Z`, shade(robe, -.15));
      if (o.scarf) {
        s += path(`M-60,${top - 6} Q0,${top + 26} 60,${top - 6} L58,${top + 22} Q0,${top + 52} -58,${top + 22}Z`, o.scarf, `stroke="${shade(o.scarf, -.3)}" stroke-width="4"`);
        s += path(`M28,${top + 20} L58,${top + 20} L66,${top + 140} L34,${top + 136}Z`, o.scarf, `stroke="${shade(o.scarf, -.3)}" stroke-width="4"`);
        for (let i = 0; i < 4; i++) s += stroke(`M${38 + i * 8},${top + 138} L${38 + i * 8},${top + 154}`, o.scarf, 4);
      }
    }
    if (out === 'police') {
      for (let i = 0; i < 5; i++) s += circ(0, top + 40 + i * 48, 8, NS_GOLD, `stroke="${NS_GOLD_D}" stroke-width="3"`);
      s += path(`M-46,${top + 60} L-30,${top + 52} L-14,${top + 60} L-18,${top + 86} L-30,${top + 96} L-42,${top + 86}Z`, NS_GOLD, `stroke="${NS_GOLD_D}" stroke-width="3"`);
      s += rect(-100, top + 160, 200, 22, '#14141c');
    }
    if (out === 'doctor') {
      s += stroke(`M-30,${top + 10} Q-50,${top + 120} -10,${top + 150} Q30,${top + 160} 34,${top + 120}`, '#2a2530', 6) + circ(34, top + 120, 12, '#9aa5b1', 'stroke="#5a6570" stroke-width="3"');
      if (o.cash) s += g(rect(-30, -14, 60, 28, '#7ab86a', 'stroke="#3f7a3a" stroke-width="3"') + `<text x="0" y="9" text-anchor="middle" font-family="Anton" font-size="22" fill="#2f5e2a">$</text>`, `translate(44,${top + 70}) rotate(-24)`) + g(rect(-30, -14, 60, 28, '#8ac87a', 'stroke="#3f7a3a" stroke-width="3"'), `translate(50,${top + 58}) rotate(-8)`) + rect(14, top + 70, 70, 34, '#e8ecf0', 'stroke="#b8c0c8" stroke-width="3"');
    }
    return s;
  }
  let s = _bodyNS(o);
  if (out === 'barman') {
    const v = o.vest || '#3a2a3a';
    s = s.replace(/<path d="M-34,-298[^>]*\/>/, '');
    s += path(`M-72,${top + 20} Q-72,${top} -52,${top} L-22,${top} L0,${top + 90} L22,${top} L52,${top} Q72,${top} 72,${top + 20} L84,${top + 150} L-84,${top + 150}Z`, v, `stroke="${shade(v, -.3)}" stroke-width="4"`);
    for (let i = 0; i < 3; i++) s += circ(0, top + 104 + i * 18, 5, NS_GOLD);
    s += path(`M-26,${top + 4} L0,${top + 16} L26,${top + 4} L26,${top + 30} L0,${top + 18} L-26,${top + 30}Z`, '#b8302b', 'stroke="#7a1f1b" stroke-width="3"');
    s += path(`M-84,${top + 160} L84,${top + 160} L96,-20 L-96,-20Z`, '#f8f6ee', 'stroke="#c9c1b0" stroke-width="5"');
  }
  if (out === 'suit' && o.pinstripe) for (let i = -3; i <= 3; i++) s += stroke(`M${i * 22},${top + 10} L${i * 28},-20`, '#fff', 2, 'opacity=".18"');
  return s;
};

// ---- held props ----
function sandwichSvg(o = {}) { // origin = centre, ~260 wide
  let s = '';
  // nails sticking out (behind the bread)
  const nails = [[-110, -10, -60], [-60, -40, -20], [10, -48, 8], [80, -34, 30], [118, 0, 70], [40, 12, 160], [-90, 20, -130]];
  for (const [x, y, a] of nails) s += g(stroke('M0,0 L0,-62', '#8f99a4', 9) + stroke('M0,0 L0,-62', '#c9d1da', 4) + rect(-13, -66, 26, 8, '#6f7984', 'rx="3"'), `translate(${x},${y}) rotate(${a})`);
  s += path('M-130,10 Q-134,44 -100,46 L100,46 Q134,44 130,10Z', '#d9a05a', 'stroke="#9a6a2a" stroke-width="5"');
  s += path('M-134,8 Q-110,-14 -84,6 Q-60,-14 -34,6 Q-10,-14 16,6 Q40,-14 66,6 Q92,-14 118,6 Q132,-4 136,10 L-136,12Z', '#6ac04f', 'stroke="#3b7a2e" stroke-width="4"');
  s += g(ell(0, 0, 110, 18, '#9aa5b1', 'stroke="#5f6a76" stroke-width="4"') + path('M104,0 L140,-20 L140,20Z', '#9aa5b1', 'stroke="#5f6a76" stroke-width="4"') + circ(-80, -4, 5, '#2a1a10') + stroke('M-40,-6 Q-30,6 -20,-6 M0,-6 Q10,6 20,-6 M40,-6 Q50,6 60,-6', '#5f6a76', 3), 'translate(-6,-2)');
  s += path('M-128,-6 Q-126,-82 0,-86 Q126,-82 128,-6Z', '#e0a860', 'stroke="#9a6a2a" stroke-width="5"');
  for (const [x, y] of [[-70, -50], [-20, -66], [30, -58], [76, -40], [-6, -36], [50, -28]]) s += ell(x, y, 7, 4, '#fff6dc');
  // nails through the top
  for (const [x, y, a] of [[-40, -70, -10], [56, -66, 18]]) s += g(stroke('M0,0 L0,-50', '#8f99a4', 9) + stroke('M0,0 L0,-50', '#c9d1da', 4) + rect(-13, -54, 26, 8, '#6f7984', 'rx="3"'), `translate(${x},${y}) rotate(${a})`);
  return s;
}
function glassSvg(col = '#e0a040', fill = .7) { // tumbler, origin = bottom centre
  let s = path('M-30,-90 L30,-90 L24,0 L-24,0Z', '#e8f4fa', 'opacity=".55" stroke="#9fc6d8" stroke-width="5"');
  if (fill > 0) s += path(`M${-24 - 6 * fill},${-90 * fill} L${24 + 6 * fill},${-90 * fill} L24,0 L-24,0Z`, col, 'opacity=".9"');
  s += stroke('M-16,-80 L-14,-14', '#fff', 5, 'opacity=".6"');
  return s;
}
function paperSvg(o = {}) { // insurance form, origin = centre, 300 x 400
  let s = rect(-150, -200, 300, 400, '#fbf7ec', 'stroke="#b8ad94" stroke-width="6"');
  s += `<text x="0" y="-150" text-anchor="middle" font-family="Anton" font-size="${o.big ? 44 : 34}" fill="#2a2530">${o.head || 'LIFE INSURANCE'}</text>`;
  s += stroke('M-120,-130 L120,-130', '#2a2530', 3);
  for (let i = 0; i < 7; i++) s += rect(-120, -110 + i * 26, 240 - (i % 3) * 40, 9, '#cfc6b0');
  if (o.payout) s += `<text x="0" y="110" text-anchor="middle" font-family="Anton" font-size="34" fill="#b8302b">PAYS IF YOU DIE</text>`;
  s += `<text x="-118" y="160" font-family="Anton" font-size="24" fill="#b8302b">SIGN HERE ✗</text>` + stroke('M10,170 L130,170', '#2a2530', 3);
  const k = clamp(o.sign ?? 0);
  if (k > 0) s += `<path d="M14,162 q12,-30 22,0 t22,0 q10,-24 20,-2 t26,-6 q8,-10 18,4" fill="none" stroke="#1d3a8a" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 - k * 100).toFixed(1)}"/>`;
  return s;
}
function canSvg(label = 'ANTIFREEZE', col = '#2e8b57', skull = false) { // metal can, origin = centre, ~170 x 230
  let s = rect(-80, -110, 160, 220, '#c9ced6', 'rx="12" stroke="#6f7984" stroke-width="6"') + path('M40,-110 L56,-160 L78,-154 L66,-110Z', '#9aa5b1', 'stroke="#6f7984" stroke-width="5"');
  s += rect(-80, -60, 160, 110, col, `stroke="${shade(col, -.35)}" stroke-width="4"`);
  s += `<text x="0" y="${skull ? -14 : 10}" text-anchor="middle" font-family="Anton" font-size="${label.length > 9 ? 25 : 32}" fill="#fff">${label}</text>`;
  if (skull) s += circ(0, 22, 16, '#fff') + rect(-9, 30, 18, 12, '#fff') + circ(-6, 20, 4, col) + circ(6, 20, 4, col);
  return s;
}
function plateSvg(o = {}) { // origin = centre
  let s = ell(0, 0, 120, 30, '#f4f1ea', 'stroke="#b8b0a2" stroke-width="5"') + ell(0, -2, 86, 18, '#e8e2d4');
  if (o.sardines) for (let i = 0; i < 3; i++) s += g(ell(0, 0, 50, 12, '#8a9a8a', 'stroke="#4f5a4f" stroke-width="3"') + path('M46,0 L66,-12 L66,12Z', '#8a9a8a', 'stroke="#4f5a4f" stroke-width="3"') + stroke('M-30,-2 l6,-6', '#2a1a10', 3), `translate(${-40 + i * 36},${-10 - (i % 2) * 10}) rotate(${-10 + i * 8})`) + path('M-50,-40 q8,-20 0,-40 M0,-46 q8,-20 0,-40 M50,-40 q8,-20 0,-40', 'none', 'stroke="#9bd05a" stroke-width="6" stroke-linecap="round" opacity=".7"');
  if (o.tacks) for (let i = 0; i < 8; i++) s += g(stroke('M0,0 L0,-22', '#8f99a4', 6) + rect(-10, -24, 20, 6, '#6f7984', 'rx="2"'), `translate(${-60 + i * 17},${-16 - (i % 3) * 6}) rotate(${-40 + i * 13})`);
  return s;
}
function crutchSvg() { return stroke('M0,0 L0,-300', '#a87a4a', 14) + stroke('M-30,-300 L30,-300', '#7a5a3a', 18) + rect(-8, -160, 16, 20, '#7a5a3a'); }

const _propsNS = propsSvg;
propsSvg = (o, front) => {
  let s = _propsNS(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [lx, ly] = handPositions(o)[0], [hx, hy] = handPositions(o)[1];
  if (P.includes('sandwich')) s += g(sandwichSvg(), `translate(${(lx + hx) / 2},${(ly + hy) / 2 - 10}) rotate(${o.sandRot ?? -4}) scale(${o.sandS ?? .95})`);
  if (P.includes('glass')) s += g(glassSvg(o.drink || '#e0a040', o.fill ?? .7), `translate(${hx},${hy + 30}) rotate(${o.glassRot ?? 0})`);
  if (P.includes('glassL')) s += g(glassSvg(o.drink || '#e0a040', o.fill ?? .7), `translate(${lx},${ly + 30}) rotate(${o.glassRot ?? 0})`);
  if (P.includes('paper')) s += g(paperSvg(o.paperOpt || {}), `translate(0,-190) scale(.6)`) + circ(-82, -175, 21, o.skin || SKIN) + circ(82, -175, 21, o.skin || SKIN);
  if (P.includes('pen')) s += g(stroke('M0,0 L40,-90', '#1d1d24', 10) + path('M0,0 L-6,14 L8,6Z', NS_GOLD), `translate(${hx},${hy})`);
  if (P.includes('plate')) s += g(plateSvg(o.plateOpt || {}), `translate(${(lx + hx) / 2},${(ly + hy) / 2 - 20}) rotate(${o.plateRot ?? 0})`);
  if (P.includes('can')) s += g(canSvg(o.canLabel, o.canCol, o.canSkull), `translate(${hx + 30},${hy - 40}) rotate(${o.canRot ?? 0}) scale(.8)`);
  if (P.includes('crutch')) s += g(crutchSvg(), `translate(${lx - 10},${-14}) rotate(-6)`);
  if (P.includes('shovel')) s += g(stroke('M0,60 L0,-240', '#8a5a2b', 14) + path('M-40,60 L40,60 L30,140 Q0,170 -30,140Z', '#9aa5b1', 'stroke="#6b7682" stroke-width="5"'), `translate(${hx},${hy}) rotate(${o.shovelRot ?? 30})`);
  if (P.includes('lamp')) { const fl = .85 + .15 * Math.sin((o.t || 0) * 13); s += g(stroke('M0,0 L0,-30', '#2a2a30', 5) + rect(-24, 0, 48, 64, '#ffe08a', 'stroke="#2a2a30" stroke-width="6" rx="6"') + circ(0, 32, 120 * fl, '#ffd36b', 'opacity=".22"'), `translate(${hx},${hy})`); }
  if (P.includes('pencil')) s += g(stroke('M0,0 L30,-80', '#e0b040', 10) + path('M0,0 L-4,12 L6,4Z', '#2a2530'), `translate(${hx},${hy})`);
  return s;
};

// ---- scenery helpers ----
function brickWall(x0, y0, w, h, col = '#8e3f2e', seed = 4) {
  let s = rect(x0, y0, w, h, col);
  const R = rng(seed);
  for (let r = 0; r * 44 < h; r++) for (let c = -1; c * 110 < w; c++) { if (R() > .72) s += rect(x0 + c * 110 + (r % 2) * 55, y0 + r * 44 + 4, 100, 36, shade(col, R() > .5 ? .08 : -.1), 'rx="3"'); }
  for (let r = 1; r * 44 < h; r++) s += rect(x0, y0 + r * 44, w, 4, shade(col, -.3), 'opacity=".5"');
  return s;
}
function tenement(x, y, w, h, col, o = {}) { // flat-front brick tenement with lit windows + fire escape
  const R = rng(o.seed || 3);
  let s = brickWall(x, y - h, w, h, col, o.seed || 3) + rect(x - 10, y - h - 30, w + 20, 34, shade(col, -.35));
  const cols = Math.max(2, Math.floor(w / 120)), rows = Math.floor((h - 120) / 170);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x + 40 + c * (w - 80) / cols + ((w - 80) / cols - 70) / 2, wy = y - h + 70 + r * 170;
    const lit = o.night ? R() > .45 : false;
    s += rect(wx - 6, wy - 6, 82, 112, shade(col, -.4)) + rect(wx, wy, 70, 100, lit ? '#ffd56b' : (o.night ? '#22284a' : '#9fc0d8')) + stroke(`M${wx + 35},${wy} L${wx + 35},${wy + 100} M${wx},${wy + 50} L${wx + 70},${wy + 50}`, shade(col, -.45), 5);
    if (lit) s += rect(wx - 20, wy - 20, 110, 140, '#ffd56b', 'opacity=".1"');
  }
  if (o.fire) for (let r = 0; r < rows; r++) { const fy = y - h + 190 + r * 170; s += rect(x + 30, fy, w * .55, 10, '#1d1b22') + stroke(`M${x + 30},${fy - 50} L${x + 30 + w * .55},${fy - 50}`, '#1d1b22', 4) + stroke(`M${x + 40},${fy} L${x + 40 + w * .4},${fy - 160}`, '#1d1b22', 6); }
  if (o.snow) s += path(`M${x - 14},${y - h - 30} Q${x + w / 2},${y - h - 56} ${x + w + 14},${y - h - 30}Z`, '#f4f8ff');
  return s;
}
function streetLamp(x, y, s = 1, lit = true, t = 0) {
  let l = rect(-12, -560, 24, 560, '#1d1b22') + rect(-30, -24, 60, 24, '#1d1b22') + stroke('M0,-560 Q0,-620 60,-620', '#1d1b22', 12);
  l += path('M36,-620 L84,-620 L74,-560 L46,-560Z', lit ? '#ffe08a' : '#9a9a8a', 'stroke="#1d1b22" stroke-width="6"');
  if (lit) l += circ(60, -580, 160, '#ffd36b', `opacity="${.14 + .03 * Math.sin(t * 5)}"`) + circ(60, -580, 60, '#fff1b8', 'opacity=".3"');
  return g(l, `translate(${x},${y}) scale(${s})`);
}
function skyline(y, col, o = {}) { // 1930s Manhattan silhouette (Empire State + Chrysler)
  let s = '';
  const R = rng(o.seed || 9);
  for (let i = 0; i < 16; i++) { const w = 60 + R() * 70, h = 120 + R() * 220, x = -150 + i * 90; s += rect(x, y - h, w, h, col); if (o.lit) for (let k = 0; k < 6; k++) if (R() > .5) s += rect(x + 10 + R() * (w - 24), y - h + 20 + R() * (h - 30), 8, 10, '#ffd56b', 'opacity=".7"'); }
  // Empire State
  const ex = o.ex ?? 700;
  s += rect(ex - 70, y - 420, 140, 420, col) + rect(ex - 50, y - 520, 100, 100, col) + rect(ex - 30, y - 600, 60, 80, col) + rect(ex - 14, y - 660, 28, 60, col) + rect(ex - 4, y - 720, 8, 60, col);
  // Chrysler
  const cx = o.cx ?? 330;
  s += rect(cx - 50, y - 380, 100, 380, col) + path(`M${cx - 50},${y - 380} Q${cx - 50},${y - 470} ${cx},${y - 540} Q${cx + 50},${y - 470} ${cx + 50},${y - 380}Z`, col) + rect(cx - 3, y - 610, 6, 80, col);
  return s;
}
function elTrack(y, t = 0, o = {}) { // elevated railway across the street
  let s = rect(-200, y, W + 400, 46, '#2a2a34') + rect(-200, y + 46, W + 400, 12, '#1a1a22');
  for (let i = -2; i < 14; i++) s += stroke(`M${i * 100},${y + 4} L${i * 100 + 50},${y + 42} M${i * 100 + 50},${y + 4} L${i * 100},${y + 42}`, '#4a4a56', 5);
  for (const px of [60, 540, 1020]) s += rect(px - 16, y + 56, 32, 1000, '#2a2a34');
  if (o.train !== undefined) { const tx = -1400 + ((t * 700 + o.train) % 3400); for (let k = 0; k < 3; k++) { const cx = tx + k * 430; s += rect(cx, y - 150, 410, 150, '#7a2a24', 'rx="14" stroke="#4a1a14" stroke-width="5"'); for (let j = 0; j < 5; j++) s += rect(cx + 24 + j * 78, y - 124, 56, 56, '#ffd56b', 'rx="6"'); } }
  return s;
}
function bench(x, y, s = 1, snow = false) {
  let b = rect(-260, -120, 520, 26, '#7a4a22', 'stroke="#4a2d14" stroke-width="5"') + rect(-260, -200, 520, 26, '#7a4a22', 'stroke="#4a2d14" stroke-width="5"') + rect(-260, -60, 520, 30, '#8a5a2b', 'stroke="#4a2d14" stroke-width="5"');
  for (const lx of [-220, 220]) b += rect(lx - 12, -210, 24, 210, '#1d1b22');
  if (snow) b += path('M-268,-60 Q0,-86 268,-60 L268,-52 L-268,-52Z', '#f4f8ff') + path('M-268,-200 Q0,-220 268,-200 L268,-194 L-268,-194Z', '#f4f8ff');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function bareTree(x, y, s = 1, col = '#2a2030') {
  return g(stroke('M0,0 L0,-420 M0,-200 L-120,-380 M0,-260 L110,-430 M-120,-380 L-170,-460 M-120,-380 L-60,-480 M110,-430 L170,-500 M0,-420 L-30,-540 M0,-420 L50,-560', col, 22) + stroke('M-170,-460 L-200,-500 M170,-500 L200,-560 M-60,-480 L-50,-540', col, 10) + path('M-150,-386 Q-110,-400 -96,-376 M80,-436 Q120,-446 130,-424', 'none', 'stroke="#f4f8ff" stroke-width="12" stroke-linecap="round"'), `translate(${x},${y}) scale(${s})`);
}
function barCounter(y, o = {}) { // counter front (top edge at y); drawn in front of bartenders
  let s = rect(-200, y, W + 400, 34, '#a8703a', 'stroke="#5e3517" stroke-width="5"') + rect(-200, y + 34, W + 400, 380, '#6e4228');
  for (let i = 0; i < 7; i++) s += rect(-130 + i * 200, y + 70, 160, 220, '#5e3820', 'stroke="#3a2416" stroke-width="6" rx="8"');
  s += stroke(`M-200,${y + 330} L1280,${y + 330}`, '#c9a227', 12);
  return s;
}
function taxiSvg(o = {}) { // 1930s yellow cab facing left, origin = bottom centre
  let s = '';
  s += path('M-300,-70 L-300,-150 Q-290,-180 -240,-186 L-160,-190 L-110,-300 Q-100,-320 -70,-320 L130,-320 Q160,-320 170,-300 L210,-190 L290,-180 Q320,-170 320,-130 L320,-70Z', '#f2c230', 'stroke="#8a6a12" stroke-width="7"');
  s += path('M-96,-200 L-60,-290 L20,-290 L20,-200Z', '#9fd0e8', 'stroke="#8a6a12" stroke-width="5"') + path('M40,-200 L40,-290 L130,-290 L170,-200Z', '#9fd0e8', 'stroke="#8a6a12" stroke-width="5"');
  for (let i = 0; i < 8; i++) s += rect(-290 + i * 76, -110, 38, 20, i % 2 ? '#1d1b22' : '#f4f1ea');
  s += rect(-40, -350, 110, 34, '#f4f1ea', 'rx="6" stroke="#1d1b22" stroke-width="4"') + `<text x="15" y="-324" text-anchor="middle" font-family="Anton" font-size="26" fill="#1d1b22">TAXI</text>`;
  s += ell(-300, -130, 26, 30, '#fff6c8', 'stroke="#8a6a12" stroke-width="5"');
  if (o.lights) s += path('M-310,-150 L-900,-260 L-900,40 L-310,-110Z', '#fff6c8', 'opacity=".3"');
  for (const wx of [-190, 200]) s += circ(wx, -60, 62, '#1d1b22') + circ(wx, -60, 28, '#9aa5b1');
  s += path('M-280,-70 Q-190,-150 -100,-70Z', '#d9a820', 'stroke="#8a6a12" stroke-width="5"') + path('M110,-70 Q200,-150 290,-70Z', '#d9a820', 'stroke="#8a6a12" stroke-width="5"');
  return s;
}
function thermometer(x, y, s, k) {
  const lvl = lerp(260, 20, clamp(k));
  let b = rect(-40, -330, 80, 330, '#f4f1ea', 'rx="40" stroke="#2a2530" stroke-width="8"') + circ(0, 10, 60, '#f4f1ea', 'stroke="#2a2530" stroke-width="8"');
  b += rect(-16, -300 + (260 - lvl) + 260 - 260, 32, 0, '#e8253a');
  b += rect(-16, -lvl, 32, lvl, k > .6 ? '#3fa0e8' : '#e8253a', 'rx="12"') + circ(0, 10, 44, k > .6 ? '#3fa0e8' : '#e8253a');
  for (let i = 0; i < 7; i++) b += stroke(`M24,${-280 + i * 40} L40,${-280 + i * 40}`, '#2a2530', 5);
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function headstone(x, y, s = 1, text = '', snow = true) {
  let b = path('M-110,0 L-110,-240 Q-110,-320 0,-320 Q110,-320 110,-240 L110,0Z', '#9a9aa6', 'stroke="#5a5a66" stroke-width="7"');
  if (text) b += text.split('|').map((ln, i) => `<text x="0" y="${-230 + i * 56}" text-anchor="middle" font-family="Anton" font-size="${i ? 40 : 46}" fill="#4a4a56">${ln}</text>`).join('');
  if (snow) b += path('M-112,-250 Q-110,-336 0,-334 Q110,-336 112,-250 Q60,-280 0,-276 Q-60,-280 -112,-250Z', '#f4f8ff');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function coffin(x, y, s = 1, rot = 0) {
  return g(path('M-200,-60 L-120,-90 L200,-80 L220,0 L200,80 L-120,90 L-200,60Z', '#5a3420', 'stroke="#2a1a10" stroke-width="7"') + stroke('M-120,-90 L-120,90', '#3a2416', 5) + rect(-20, -50, 12, 100, '#c9a227') + rect(-50, -6, 72, 12, '#c9a227'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function newspaperBig(x, y, s = 1, o = {}) {
  let b = rect(-300, -400, 600, 800, '#f4eedc', 'stroke="#a8997a" stroke-width="8"');
  b += `<text x="0" y="-320" text-anchor="middle" font-family="Anton" font-size="64" fill="#2a2530">THE DAILY NEWS</text>` + stroke('M-270,-296 L270,-296 M-270,-284 L270,-284', '#2a2530', 4);
  b += (o.lines || ['MIKE THE', 'DURABLE']).map((ln, i) => `<text x="0" y="${-196 + i * 100}" text-anchor="middle" font-family="Anton" font-size="104" fill="${i ? '#b8302b' : '#2a2530'}">${ln}</text>`).join('');
  b += rect(-260, 20, 230, 300, '#d9cfb6', 'stroke="#8a7d62" stroke-width="5"');
  for (let i = 0; i < 12; i++) b += rect(0, 30 + i * 24, 250, 10, '#b8ad94');
  return g(b, `translate(${x},${y}) scale(${s})`);
}

// ---- backgrounds ----
BG.blank = () => '';
BG.speakeasy = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#2f6a4f');
  for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) s += path(`M${-60 + c * 140 + (r % 2) * 70},${r * 110} l26,40 l-26,40 l-26,-40Z`, '#3f7f5f', 'opacity=".7"');
  s += rect(-200, -200, W + 400, 140, '#5e3517') + rect(-200, -64, W + 400, 14, '#c9a227');
  // back bar with bottle shelves
  s += rect(-30, 250, 760, 860, '#5a3420', 'stroke="#3a2416" stroke-width="10"');
  const R = rng(17), bc = ['#2e8b57', '#b8302b', '#e0a040', '#7e4fb0', '#3f6fb5', '#c9a227', '#8a4a2a'];
  for (const sy of [500, 760, 1020]) {
    s += rect(-30, sy, 760, 26, '#8a5a34', 'stroke="#3a2416" stroke-width="5"');
    for (let x = 10; x < 700; x += 62 + R() * 14) {
      const h = 110 + R() * 70, c = bc[Math.floor(R() * bc.length)];
      s += rect(x, sy - h, 40, h, c, 'rx="10" stroke="#1d1b22" stroke-width="4"') + rect(x + 12, sy - h - 34, 16, 40, c, 'stroke="#1d1b22" stroke-width="4"') + rect(x + 6, sy - h * .6, 28, 36, '#f4eedc') + rect(x + 6, sy - h + 10, 8, h * .5, '#fff', 'opacity=".25"');
    }
  }
  // window onto the snowy night street
  s += rect(780, 300, 260, 600, '#16203a', 'stroke="#5e3517" stroke-width="20"');
  s += '<defs><clipPath id="spkwin"><rect x="780" y="300" width="260" height="600"/></clipPath></defs>';
  s += g(skyline(900, '#2a3458', { lit: true, ex: 960, cx: 830, seed: 5 }) + particles(t, 'snow', 40, 11), '', 'clip-path="url(#spkwin)"');
  s += rect(780, 300, 260, 600, 'none', 'stroke="#5e3517" stroke-width="20"') + stroke('M910,300 L910,900 M780,600 L1040,600', '#5e3517', 12);
  // hanging lamps
  for (const lx of [180, 540, 900]) s += stroke(`M${lx},-60 L${lx},90`, '#1d1b22', 5) + path(`M${lx - 80},150 Q${lx},40 ${lx + 80},150Z`, '#c9302c', 'stroke="#7a1f1b" stroke-width="5"') + ell(lx, 150, 80, 12, '#ffe08a') + circ(lx, 170, 160, '#ffd36b', 'opacity=".1"');
  // counter
  const cy = o.counterY ?? 1150;
  if (o.counter !== false) {
    s += barCounter(cy);
    for (const sx of [90, 330, 570, 810, 1050]) s += rect(sx - 8, cy + 330, 16, 200, '#9aa5b1') + ell(sx, cy + 330, 70, 26, '#c9302c', 'stroke="#7a1f1b" stroke-width="5"');
  }
  s += rect(-200, 1520, W + 400, 600, '#3a2a22');
  for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) if ((r + c) % 2) s += rect(-200 + c * 160, 1520 + r * 80, 160, 80, '#4e3a2e');
  return s;
};

BG.bar_door = (t, o = {}) => { // inside the bar, looking at the front door
  let s = rect(-200, -200, W + 400, H + 400, '#2f6a4f');
  for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) s += path(`M${-60 + c * 140 + (r % 2) * 70},${r * 110} l26,40 l-26,40 l-26,-40Z`, '#3f7f5f', 'opacity=".7"');
  s += rect(-200, -200, W + 400, 140, '#5e3517') + rect(-200, -64, W + 400, 14, '#c9a227');
  for (const lx of [150, 930]) s += stroke(`M${lx},-60 L${lx},90`, '#1d1b22', 5) + path(`M${lx - 80},150 Q${lx},40 ${lx + 80},150Z`, '#c9302c', 'stroke="#7a1f1b" stroke-width="5"') + ell(lx, 150, 80, 12, '#ffe08a');
  // coat hooks
  for (const hx of [120, 220]) s += circ(hx, 620, 12, NS_GOLD_D);
  s += path('M100,630 Q90,760 120,820 L170,820 Q150,700 130,630Z', '#4a4a56');
  // door frame + opening
  const k = clamp(o.open ?? 0), morning = o.morning;
  s += rect(330, 420, 420, 1100, '#3a2416');
  s += '<defs><clipPath id="doorclip"><rect x="350" y="440" width="380" height="1080"/></clipPath></defs>';
  s += g(rect(350, 440, 380, 1080, morning ? '#ffe9c4' : '#22305a') + (morning ? sun(540, 900, 160, '#ffd36b') + skyline(1300, '#d9b890', { seed: 2, ex: 640, cx: 420 }) : skyline(1300, '#16203a', { lit: true, seed: 2, ex: 640, cx: 420 })) + rect(350, 1300, 380, 220, '#f4f8ff') + particles(t, 'snow', 30, 8), '', 'clip-path="url(#doorclip)"');
  if (k > 0) s += path(`M350,1520 L730,1520 L${730 + 400 * k},1920 L${350 - 300 * k},1920Z`, morning ? '#fff2c4' : '#cfe0ff', `opacity="${.35 * k}"`);
  // the door itself swings inward (shrinks horizontally toward the hinge on the left)
  const dw = 380 * (1 - k * .82);
  s += rect(350, 440, dw, 1080, '#6e4228', 'stroke="#3a2416" stroke-width="8"');
  if (dw > 120) s += rect(350 + dw * .2, 520, dw * .6, 70, '#2a1a10', 'rx="6"') + rect(350 + dw * .15, 700, dw * .7, 300, 'none', 'stroke="#4a2d1a" stroke-width="8"') + rect(350 + dw * .15, 1080, dw * .7, 340, 'none', 'stroke="#4a2d1a" stroke-width="8"') + circ(350 + dw * .86, 1000, 16, NS_GOLD);
  s += rect(-200, 1520, W + 400, 600, '#3a2a22');
  for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) if ((r + c) % 2) s += rect(-200 + c * 160, 1520 + r * 80, 160, 80, '#4e3a2e');
  if (k > 0) s += path(`M350,1520 L730,1520 L${730 + 400 * k},1920 L${350 - 300 * k},1920Z`, morning ? '#fff2c4' : '#cfe0ff', `opacity="${.25 * k}"`);
  return s;
};

BG.ny_street = (t, o = {}) => {
  const px = o.px || 0, night = !o.day;
  let s = night ? sky([[0, '#0e1430'], [.6, '#26305a'], [1, '#3a4070']]) : sky([[0, '#9fb8d0'], [.6, '#d6e2ec'], [1, '#eef2f4']]);
  if (night) s += moon(860, 260, 80);
  s += skyline(1000, night ? '#1d2546' : '#9aa8bc', { lit: night, seed: 4 });
  s += tenement(-140 + px * .5, 1300, 480, 1000, '#8e3f2e', { night, fire: true, seed: 3, snow: true });
  s += tenement(760 + px * .5, 1300, 480, 1100, '#6e4a3a', { night, fire: true, seed: 8, snow: true });
  if (o.door) { // speakeasy door with a peephole slot in the middle building
    s += rect(340, 520, 420, 800, '#5a2e24') + brickWall(340, 520, 420, 800, '#7a3a2c', 12);
    const k = clamp(o.doorOpen ?? 0);
    s += rect(430, 900, 240, 400, k > 0 ? '#ffd56b' : '#3a2416', 'stroke="#1d1b22" stroke-width="8"');
    if (k > 0) s += rect(430, 900, 240 * (1 - k * .8), 400, '#4a2d1a', 'stroke="#1d1b22" stroke-width="6"') + path(`M430,1300 L670,1300 L${670 + 200 * k},1700 L${430 - 160 * k},1700Z`, '#ffd56b', `opacity="${.3 * k}"`);
    else s += rect(500, 970, 100, 30, '#ffd56b', 'stroke="#1d1b22" stroke-width="4"') + circ(530, 985, 7, '#2a1a10') + circ(570, 985, 7, '#2a1a10');
    s += path('M400,880 L700,880 L680,840 L420,840Z', '#2e8b57', 'stroke="#1f5e3b" stroke-width="5"');
  }
  if (o.el !== false) s += elTrack(560, t, { train: o.train });
  s += rect(-200, 1300, W + 400, 30, '#9aa5b1') + rect(-200, 1330, W + 400, 800, night ? '#3a3a48' : '#8a8a96');
  s += rect(-200, 1300, W + 400, 70, '#f4f8ff') + path('M-200,1370 Q300,1400 600,1380 Q900,1360 1280,1390 L1280,1420 L-200,1420Z', '#e4ecf6');
  const R = rng(19); for (let i = 0; i < 14; i++) s += ell(R() * W, 1500 + R() * 400, 60 + R() * 80, 10 + R() * 8, '#e4ecf6', 'opacity=".6"');
  if (o.lamp !== false) s += streetLamp(o.lampX ?? 130, 1320, 1, night, t);
  if (o.snow !== false) s += particles(t, 'snow', 50, 7);
  return s;
};

BG.park = (t, o = {}) => {
  let s = sky([[0, '#0a1030'], [.6, '#1f2c5a'], [1, '#34497a']]);
  s += moon(800, 320, 100);
  const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += skyline(1050, '#18204a', { lit: true, seed: 6, ex: 760, cx: 260 });
  s += path('M-200,1080 Q300,1000 700,1060 Q1000,1100 1280,1040 L1280,1920 L-200,1920Z', '#dfe8f6') + path('M-200,1200 Q400,1140 1280,1220 L1280,1920 L-200,1920Z', '#eef3fb');
  s += bareTree(100, 1150, 1.1, '#1d1a30') + bareTree(960, 1120, 1.0, '#1d1a30');
  if (o.bench !== false) s += bench(o.benchX ?? 540, o.benchY ?? 1560, 1.1, true);
  s += streetLamp(o.lampX ?? 880, 1300, .9, true, t);
  s += particles(t, 'snow', o.blizzard ? 110 : 55, 5);
  return s;
};

BG.flophouse = (t, o = {}) => {
  const dim = o.dim ?? 0;
  let s = rect(-200, -200, W + 400, H + 400, '#a8955a');
  for (let i = 0; i < 12; i++) s += rect(-200 + i * 120, -200, 40, 1600, '#9a8650', 'opacity=".6"');
  s += path('M120,300 Q160,360 140,420 Q100,380 120,300Z', '#7a6a40') + path('M760,900 q40,30 20,80 q-40,-30 -20,-80Z', '#7a6a40');
  // window with moon
  s += rect(380, 240, 320, 420, '#0e1430', 'stroke="#5a4a2a" stroke-width="18"') + moon(600, 360, 60) + stroke('M540,240 L540,660 M380,450 L700,450', '#5a4a2a', 10);
  // gas pipe + valve on the wall
  s += stroke('M940,-200 L940,820 Q940,860 900,860 L860,860', '#7a7a86', 22) + stroke('M940,-200 L940,820', '#9aa0aa', 8, 'opacity=".6"');
  const vr = o.valve ?? 0;
  s += g(rect(-14, -50, 28, 50, '#c9a227', 'stroke="#7a5a12" stroke-width="4"') + rect(-46, -64, 92, 22, '#b8302b', 'rx="10" stroke="#7a1f1b" stroke-width="4"'), `translate(940,760) rotate(${vr})`);
  s += rect(-200, 1360, W + 400, 700, '#5a4030') + rect(-200, 1350, W + 400, 20, '#3a2416');
  for (let i = 0; i < 8; i++) s += stroke(`M${-200 + i * 180},1370 L${-200 + i * 180},1920`, '#4a3020', 5);
  if (o.bed !== false) { // iron bed, headboard on the left
    s += rect(60, 1180, 30, 380, '#2a2a30') + circ(75, 1170, 22, '#2a2a30') + rect(60, 1240, 220, 16, '#2a2a30') + rect(60, 1300, 220, 16, '#2a2a30');
    s += rect(80, 1400, 880, 90, '#c9c1b0', 'stroke="#7a7266" stroke-width="6"') + rect(80, 1480, 880, 80, '#2a2a30');
    s += ell(200, 1390, 110, 44, '#f4f1ea', 'stroke="#c9c1b0" stroke-width="5"');
    s += rect(940, 1260, 30, 300, '#2a2a30') + circ(955, 1250, 20, '#2a2a30');
  }
  if (dim > 0) s += rect(-200, -200, W + 400, H + 400, '#05060f', `opacity="${dim}"`);
  return s;
};

BG.cemetery = (t, o = {}) => {
  let s = sky([[0, '#0a1030'], [.6, '#1f2c5a'], [1, '#34497a']]);
  s += moon(260, 300, 90);
  s += skyline(1060, '#18204a', { lit: true, seed: 12, ex: 820, cx: 520 });
  s += path('M-200,1060 Q400,1010 1280,1070 L1280,1920 L-200,1920Z', '#dfe8f6');
  for (let i = 0; i < 14; i++) s += rect(-180 + i * 100, 1000, 14, 120, '#1d1b22') + path(`M${-187 + i * 100},1000 L${-173 + i * 100},1000 L${-180 + i * 100},975Z`, '#1d1b22');
  s += rect(-200, 1030, W + 400, 10, '#1d1b22') + rect(-200, 1090, W + 400, 10, '#1d1b22');
  s += headstone(140, 1300, .7, '', true) + headstone(930, 1280, .6, '', true) + headstone(760, 1220, .45, '', true);
  s += bareTree(1000, 1150, .9, '#1d1a30');
  if (o.hole) s += ell(540, 1620, 300, 80, '#3a2416') + ell(540, 1610, 270, 60, '#1d120a') + path('M180,1600 Q240,1500 360,1560 L320,1640Z', '#6b4027') + path('M900,1600 Q840,1500 720,1560 L760,1640Z', '#6b4027');
  if (o.grave) s += path('M300,1700 Q540,1600 780,1700Z', '#e4ecf6') + headstone(540, 1640, 1.15, o.grave, true);
  s += particles(t, 'snow', 40, 13);
  return s;
};

BG.doc_office = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#c9b88a');
  for (let i = 0; i < 10; i++) s += rect(-200 + i * 150, -200, 6, 1600, '#b8a878');
  s += rect(150, 300, 300, 230, '#7a5a2a', 'stroke="#4a3418" stroke-width="10"') + rect(175, 325, 250, 180, '#f4eedc') + `<text x="300" y="400" text-anchor="middle" font-family="Anton" font-size="40" fill="#2a2530">DOCTOR</text>` + circ(300, 460, 26, '#b8302b');
  s += rect(640, 260, 300, 400, '#d9cfb6', 'stroke="#8a7d62" stroke-width="8"') + `<text x="790" y="330" text-anchor="middle" font-family="Anton" font-size="34" fill="#4a3418">EYE CHART</text>` + ['E', 'F P', 'T O Z', 'L P E D'].map((l, i) => `<text x="790" y="${400 + i * 66}" text-anchor="middle" font-family="Anton" font-size="${70 - i * 12}" fill="#2a2530">${l}</text>`).join('');
  s += rect(-200, 1360, W + 400, 700, '#6e4228');
  return s;
};

BG.prison = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#55524c');
  const R = rng(8);
  for (let r = 0; r < 18; r++) for (let c = 0; c < 6; c++) s += rect(-200 + c * 260 + (r % 2) * 130, -200 + r * 90, 250, 82, R() > .5 ? '#6e6a64' : '#66625c', 'stroke="#3a3832" stroke-width="5" rx="4"');
  // flickering bulb
  const fl = o.flicker ? (Math.sin(t * 47) > .2 ? 1 : .25) : 1;
  s += stroke('M540,-200 L540,240', '#1d1b22', 6) + rect(522, 230, 36, 30, '#2a2a30') + circ(540, 290, 40, '#fff6c8') + circ(540, 290, 260, '#ffe9a0', `opacity="${.16 * fl}"`);
  s += path('M440,300 L640,300 L1000,1600 L80,1600Z', '#fff6c8', `opacity="${.1 * fl}"`);
  s += rect(-200, 1500, W + 400, 700, '#3a3832');
  if (fl < 1) s += rect(-200, -200, W + 400, H + 400, '#000', 'opacity=".35"');
  return s;
};

// ---- title card: smaller type so "THE UNKILLABLE" fits on one line ----
const _titleNS = OVERLAY.title;
OVERLAY.title = (o, t) => _titleNS(o, t).replace('<div class="title" style="', '<div class="title" style="font-size:104px;').replace('<div class="red">', '<div class="red" style="font-size:150px">');

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'overcoat', robe: '#8a6a44', hair: 'short', hairColor: '#d8d2c6', stacheCol: '#f1ede4', hat: 'fedora', hatCol: '#6b4a2e', patch: true, beard: 'walrus', redNose: true, scarf: '#c9302c', skin: '#e6bf98' };
const MARINO = { outfit: 'suit', robe: '#3a3550', pinstripe: true, hair: 'short', hairColor: '#1a1416', beard: 'mustache', skin: '#d4a272' };
const MURPHY = { outfit: 'barman', hair: 'short', hairColor: '#b5562a', skin: '#e8c09a', vest: '#3a2a3a' };
const PASQUA = { outfit: 'suit', robe: '#1f1d24', hat: 'bowler', hair: 'short', hairColor: '#2a1d17', skin: '#d9ae7f' };
const KRIES = { outfit: 'tunic', robe: '#4a6a8a', belt: '#2a3a4a', pattern: 'none', hat: 'flatcap', hatCol: '#5a5a4a', hair: 'short', hairColor: '#3b2a1e', skin: '#e0b48a' };
const GREEN = { outfit: 'tunic', robe: '#7a5a3a', belt: '#3e2c1c', pattern: 'none', hat: 'flatcap', hatCol: '#2f4a3a', hair: 'short', beard: 'mustache', hairColor: '#1f1a1c', skin: '#c99a6a' };

window.STORY = {
  title: 'The Unkillable Man',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    marino: MARINO,
    murphy: MURPHY,
    pasqua: PASQUA,
    kries: KRIES,
    green: GREEN,
    doctor: { outfit: 'doctor', hair: 'bald', beard: 'mustache', hairColor: '#8a8a8a', skin: '#e8c09a' },
    cop: { outfit: 'police', hat: 'cop', hair: 'short', beard: 'mustache', hairColor: '#5a3a22', skin: '#e0b48a' },
    cop2: { outfit: 'police', hat: 'cop', hair: 'short', hairColor: '#1f1a1c', skin: '#c99a6a' },
    lady: { outfit: 'dress', hair: 'bob', hairColor: '#8a5a2b', robe: '#3f6fb5', pattern: 'dots', belt: '#f4f1ea', collar: '#f4f1ea' },
    lady2: { outfit: 'dress', hair: 'updo', robe: '#b8302b', pattern: 'none', belt: '#f2c94c', collar: '#f2c94c', skin: '#c99a6a' },
    gent: { outfit: 'suit', robe: '#5a4030', hair: 'short', hat: 'fedora', hatCol: '#3a3a44', beard: 'mustache', skin: '#e0b48a' },
  },
  captions: { skip: ['The Unkillable Man'], red: ['you have to live one', 'so cooked', 'full of nails', 'tell you why', 'free drinks', 'life insurance', 'they get paid', 'antifreeze', 'ask for another', 'rat poison', 'thirstier', 'metal tacks', 'lick the plate', 'coldest night', 'caught a cold', 'taxi', 'finally did it', 'so thirsty', 'gas hose', "don't wake up", 'pneumonia', "wouldn't die", 'electric chair', 'Mike the Durable', 'Michael Malloy'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Unkillable Man-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE UNKILLABLE MAN', halo: true, bg: '#6e1a1a', char: { ...HERO, pose: 'hold', props: ['sandwich'], expr: 'happy' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, expr: 'grimace' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'], skin: '#b98a5e' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE BROKE EMPEROR', char: { outfit: 'suit', hair: 'short', beard: 'full', hat: 'tophat', expr: 'smug' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'mustache', expr: 'dead' } },
      { label: 'THE POOP SPY', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'worried' } },
      { label: 'THE SNOW EATER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#b98a5e' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Unkillable Man-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.1, pose: 'hold', props: ['sandwich'], expr: 'happy',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'shocked' }] }],
      overlays: [{ type: 'title', lines: ['THE UNKILLABLE', 'MAN'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're eating a sandwich", bg: 'speakeasy', music: 'mischief',
      cam: { s0: 1.25, s1: 1.34, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.5, pose: 'hold', hands: [[-80, -205], [80, -205]], props: ['sandwich'], sandS: 1.05, chew: true, expr: 'happy',
        keys: [{ at: 'seconds', chew: false }, { at: 'seconds', expr: 'happy' }, { at: 'seconds', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'bubble', at: 'seconds', text: 'MORE?', x: 760, y: 560 }],
      sfx: [{ at: 'sandwich', name: 'squish', gain: -6 }, { at: 'nails', name: 'slash', gain: -10 }],
    },
    { at: 'Five guys watch you chew', bg: 'speakeasy',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [
        { id: 'pasqua', x: 120, y: 1420, s: 1.0, expr: 'neutral', z: 1 },
        { id: 'kries', x: 330, y: 1420, s: 1.0, expr: 'neutral', z: 1 },
        { id: 'marino', x: 540, y: 1420, s: 1.0, expr: 'neutral', pose: 'hips', z: 1 },
        { id: 'murphy', x: 750, y: 1420, s: 1.0, expr: 'neutral', z: 1 },
        { id: 'green', x: 960, y: 1420, s: 1.0, expr: 'neutral', z: 1 }].map(a => ({ ...a, keys: [{ at: 'disappointed', expr: 'sad' }, { at: 'disappointed', fx: 'nod', dur: .4 }] })),
      front: (t) => barCounter(1260),
      sfx: [{ at: 'disappointed', name: 'sad', gain: -8 }],
    },
    { at: 'But nobody will tell you why', bg: 'speakeasy',
      cam: { s0: 1.15, s1: 1.25, oy: 1100 },
      actors: [
        { id: 'marino', x: 860, y: 1720, s: 1.3, expr: 'smug', look: -1, z: 1 },
        { id: 'hero', x: 400, y: 1860, s: 1.5, pose: 'hold', hands: [[-80, -205], [80, -205]], props: ['sandwich'], chew: true, expr: 'happy', z: 2,
          keys: [{ at: 'why', chew: false }, { at: 'why', expr: 'worried', look: 1 }] }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'New York', bg: 'ny_street', bgo: { train: 300 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 560, y: 1700, s: 1.1, expr: 'sad', shiver: 3 }],
      overlays: [{ type: 'location', title: 'NEW YORK', sub: '1933', y: 150 }],
      sfx: [{ at: 'nineteen', name: 'whoosh', gain: -10 }],
    },
    { at: "You're broke", bg: 'ny_street', bgo: { el: false, lampX: 900 },
      cam: { s0: 1.2, s1: 1.28, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'sad', pose: 'stand', hands: [[-120, -170], [120, -170]], shiver: 2,
        keys: [{ at: 'homeless', expr: 'worried' }, { at: 'freezing', expr: 'grimace' }, { at: 'freezing', shiver: 7 }] }],
      front: (t, lt, sh) => t > sh.R('broke') ? [[-150, -180], [150, -180]].map(([dx, dy], i) => g(path('M-30,-20 L30,-20 L24,30 L-24,30Z', '#c9b48a', 'stroke="#8a7a5a" stroke-width="4"') + circ((i ? 6 : -8), 8, 6, '#8a7a5a'), `translate(${540 + dx * 1.5},${1860 + dy * 1.5})`)).join('') : '',
      particles: [{ kind: 'snow', n: 40, seed: 21 }],
      sfx: [{ at: 'broke', name: 'pop', gain: -8 }, { at: 'freezing', name: 'whoosh', gain: -8 }],
    },
    { at: 'But one secret bar', bg: 'blank', back: (t, lt, sh) => BG.ny_street(t, { door: true, el: false, lampX: 130, doorOpen: clamp((t - sh.R('free drinks')) / .35) }),
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      actors: [{ id: 'hero', x: 820, y: 1760, s: 1.2, expr: 'worried', look: -1, keys: [{ at: 'free drinks', expr: 'happy' }, { at: 'free drinks', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'free', name: 'ding', gain: -6 }],
    },
    { at: 'Forever', bg: 'speakeasy',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [
        { id: 'murphy', x: 760, y: 1420, s: 1.0, expr: 'happy', pose: 'hold', props: ['glass'], fill: .8, z: 1 }],
      front: (t) => barCounter(1260) + CharSvg({ ...HERO, t, x: 330, y: 1900, s: 1.3, expr: 'happy', pose: 'armsUp' }),
      capY: 1080,
      overlays: [{ type: 'poster', at: 'Forever', lines: [['FREE DRINKS', 'w'], ['FOREVER', 'y']], y: 120 }],
    },
    { at: 'You just sign one paper', bg: 'speakeasy',
      cam: { s0: 1.25, s1: 1.32, oy: 1250 },
      actors: [
        { id: 'marino', x: 820, y: 1700, s: 1.25, expr: 'smug', pose: 'point', z: 1 },
        { id: 'hero', x: 320, y: 1900, s: 1.45, expr: 'happy', pose: 'hold', props: ['pen'], hands: [[-90, -170], [140, -200]], z: 2,
          keys: [{ at: "don't read", expr: 'serene' }] }],
      front: (t, lt, sh) => g(paperSvg({ sign: (t - sh.R('sign')) / 1.0 }), 'translate(560,1640) rotate(-8) scale(.9)'),
      sfx: [{ at: 'paper', name: 'pop', gain: -6 }, { at: 'sign', name: 'typing', gain: -10 }],
    },
    { at: "It's life insurance", bg: 'speakeasy',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [
        { id: 'kries', x: 220, y: 1420, s: 1.0, expr: 'neutral', z: 1, keys: [{ at: 'die', expr: 'smug' }] },
        { id: 'marino', x: 540, y: 1420, s: 1.0, expr: 'smug', pose: 'hold', props: ['paper'], paperOpt: { sign: 1, payout: true }, z: 1 },
        { id: 'pasqua', x: 860, y: 1420, s: 1.0, expr: 'neutral', z: 1, keys: [{ at: 'die', expr: 'smug' }] }],
      front: (t) => barCounter(1260),
      overlays: [{ type: 'poster', at: 'If you die', lines: [['IF YOU DIE', 'w'], ['THEY GET PAID', 'r']], sizes: [110, 130], y: 110 }],
      particles: [{ kind: 'sparkles', n: 14, seed: 4 }],
      sfx: [{ at: 'paid', name: 'ding' }],
    },
    { at: 'So they pour you a glass', bg: 'speakeasy', music: 'mischief',
      cam: { s0: 1.25, s1: 1.33, oy: 1150 },
      actors: [{ id: 'murphy', x: 560, y: 1520, s: 1.3, expr: 'smug', pose: 'hold', hands: [[-90, -125], [110, -230]], props: ['can'], canLabel: 'ANTIFREEZE', canCol: '#2e8b57', canRot: -70 }],
      front: (t, lt, sh) => {
        const k = clamp((t - sh.R('pour')) / .3);
        return barCounter(1300) + g(glassSvg('#5fd35f', clamp((t - sh.R('pour') - .3) / 1.4) * .85), 'translate(420,1306) scale(1.5)') + (k > 0 ? stroke('M500,1162 Q460,1200 440,1230', '#5fd35f', 12 * k, 'opacity=".9"') : '');
      },
      sfx: [{ at: 'antifreeze', name: 'squish', gain: -8 }],
    },
    { at: 'You drink it', bg: 'speakeasy',
      cam: { s0: 1.2, s1: 1.28, oy: 1100 },
      actors: [
        { id: 'pasqua', x: 160, y: 1480, s: 1.05, expr: 'smug', z: 0, keys: [{ at: 'another', expr: 'shocked' }] },
        { id: 'marino', x: 920, y: 1480, s: 1.05, expr: 'smug', z: 0, keys: [{ at: 'another', expr: 'shocked' }] },
        { id: 'hero', x: 540, y: 1880, s: 1.45, expr: 'happy', pose: 'hold', hands: [[-90, -125], [40, -340]], props: ['glass'], drink: '#5fd35f', fill: .8, glassRot: -150, z: 2,
          keys: [{ at: 'drink', fill: 0, dur: .6 }, { at: 'You burp', burp: true, glassRot: 0, hands: [[-90, -125], [150, -200]] }, { at: 'You burp', fx: 'squash', dur: .3 }, { at: 'And you ask', burp: false, expr: 'happy' }, { at: 'another', hands: [[-90, -125], [170, -380]] }, { at: 'another', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'bubble', at: 'burp', until: 'And you ask', text: 'BURP!', x: 790, y: 700 }],
      sfx: [{ at: 'drink', name: 'squish', gain: -6 }, { at: 'another', name: 'pop_hi', gain: -4 }],
    },
    { at: 'So they try turpentine', bg: 'speakeasy',
      cam: { s0: 1.1, s1: 1.16, oy: 1150 },
      actors: [
        { id: 'murphy', x: 760, y: 1520, s: 1.2, expr: 'angry', pose: 'hold', hands: [[-90, -125], [110, -230]], props: ['can'], canLabel: 'TURPENTINE', canCol: '#c9302c', canRot: -60,
          keys: [{ at: 'rat poison', canLabel: 'RAT POISON', canCol: '#5a3a6a', canSkull: true }] },
      ],
      front: (t, lt, sh) => {
        const rp = t >= sh.R('rat poison'), fill = t < sh.R('turpentine') ? .3 : t < sh.R('Then') ? .9 : rp ? .9 : .1;
        const hop = rp ? Math.max(0, Math.sin(clamp((t - sh.R('rat poison$')) / .3) * Math.PI)) * 30 : 0;
        return barCounter(1340) + CharSvg({ ...HERO, t, x: 300, y: 1900 - hop, s: 1.4, expr: 'happy', pose: 'hold', hands: [[-90, -125], [120, -200]], props: ['glass'], drink: rp ? '#a070d0' : '#d9a040', fill });
      },
      capY: 1150,
      sfx: [{ at: 'turpentine', name: 'squish', gain: -8 }, { at: 'rat poison', name: 'squish', gain: -6 }],
    },
    { at: 'And every morning', bg: 'blank', back: (t, lt, sh) => BG.bar_door(t, { morning: true, open: clamp((t - sh.R('morning')) / .35) }),
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 540, y: 1540, s: .95, expr: 'happy', pose: 'wave', opacity: 0, z: 0, keys: [{ at: 'morning$', opacity: 1, dur: .2 }, { at: 'thirstier', fx: 'hop', dur: .35, amp: 30 }] },
        { id: 'murphy', x: 130, y: 1950, s: 1.3, expr: 'neutral', flip: true, z: 2, keys: [{ at: 'thirstier', expr: 'grimace' }] },
        { id: 'green', x: 960, y: 1950, s: 1.3, expr: 'neutral', z: 2, keys: [{ at: 'thirstier', expr: 'grimace' }] }],
      sfx: [{ at: 'morning', name: 'little_bell', gain: -6 }],
    },
    { at: 'So they make you lunch', bg: 'speakeasy', bgo: { counter: false },
      cam: { s0: 1.15, s1: 1.25, oy: 1200 },
      actors: [{ id: 'murphy', x: 540, y: 1700, s: 1.3, expr: 'smug', pose: 'hold', hands: [[-120, -160], [120, -160]] }],
      front: (t, lt, sh) => {
        const k1 = t > sh.R('sardines') ? 1 : 0, k2 = clamp((t - sh.R('metal tacks')) / .5);
        let s = rect(-200, 1500, W + 400, 40, '#a8703a', 'stroke="#5e3517" stroke-width="5"') + rect(-200, 1540, W + 400, 400, '#6e4228');
        s += g(plateSvg({ sardines: k1, tacks: k2 > .9 }), 'translate(540,1490) scale(1.6)');
        if (k2 > 0 && k2 < 1) for (let i = 0; i < 7; i++) { const y = 1150 + k2 * 320 - i * 30; s += g(stroke('M0,0 L0,-22', '#8f99a4', 6) + rect(-10, -24, 20, 6, '#6f7984'), `translate(${470 + i * 22},${y}) rotate(${i * 40})`); }
        return s;
      },
      particles: [{ kind: 'flies', n: 5, cx: 540, cy: 1300, spread: 400, seed: 3 }],
      sfx: [{ at: 'sardines', name: 'squish', gain: -4 }, { at: 'tacks', name: 'tick', gain: -2 }, { at: 'tacks+0.15', name: 'tick', gain: -2 }, { at: 'tacks+0.3', name: 'tick', gain: -2 }],
    },
    { at: 'You eat the whole thing', bg: 'speakeasy',
      cam: { s0: 1.2, s1: 1.3, oy: 1150 },
      actors: [
        { id: 'kries', x: 170, y: 1500, s: 1.1, expr: 'smug', z: 0, keys: [{ at: 'lick', expr: 'disgust' }] },
        { id: 'murphy', x: 910, y: 1500, s: 1.1, expr: 'smug', z: 0, keys: [{ at: 'lick', expr: 'shocked' }] },
        { id: 'hero', x: 540, y: 1880, s: 1.5, pose: 'hold', hands: [[-80, -205], [80, -205]], props: ['sandwich'], chew: true, expr: 'happy', z: 2,
          keys: [{ at: 'lick', props: ['plate'], hands: [[40, -420], [170, -290]], plateRot: -60, chew: false, lick: true }] }],
      sfx: [{ at: 'eat', name: 'squish', gain: -6 }, { at: 'whole', name: 'squish', gain: -6 }, { at: 'lick', name: 'squish', gain: -4 }],
    },

    // ---------------- THE COLD NIGHT ----------------
    { at: 'So they wait for the coldest night', bg: 'park', bgo: { blizzard: true }, trans: 'whip', music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      front: (t, lt, sh) => thermometer(540, 1250, 2.0, (t - sh.R('coldest')) / 1.2),
      sfx: [{ at: 'coldest', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'They drag you to the park', bg: 'park', bgo: { bench: false },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'green', x: 1300, y: 1720, s: 1.1, expr: 'angry', pose: 'armsUp', keys: [{ at: 0, x: 1300, dur: 0 }, { at: 1.5, x: 330, dur: 1.5, ease: 'linear' }] },
        { id: 'hero', x: 1790, y: 1250, s: 1.0, rot: -90, shadow: false, expr: 'sleep', keys: [{ at: 0, x: 1790, dur: 0 }, { at: 1.5, x: 820, dur: 1.5, ease: 'linear' }] },
        { id: 'kries', x: 1900, y: 1720, s: 1.1, expr: 'angry', pose: 'armsUp', flip: true, keys: [{ at: 0, x: 1730, dur: 0 }, { at: 1.5, x: 760, dur: 1.5, ease: 'linear' }] }],
      sfx: [{ at: 'drag', name: 'whoosh', gain: -6 }],
    },
    { at: 'soak you with water', bg: 'park', bgo: { benchY: 1700 },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'hero', x: 780, y: 1540, s: .95, rot: -90, shadow: false, expr: 'sleep', keys: [{ at: 'water', shiver: 4 }, { at: 'water', frost: true }] },
        { id: 'green', x: 270, y: 1780, s: 1.3, expr: 'smug', pose: 'swing', props: ['bucket'], bucketRot: 0, keys: [{ at: 'water', bucketRot: 120, dur: .25 }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('water')) / .8); if (q <= 0 || q >= 1) return ''; let s = ''; for (let i = 0; i < 12; i++) { const k = clamp(q * 1.6 - i * .05); s += circ(420 + k * 280 + i * 8, 1060 + k * 260 + Math.sin(i) * 30, 16, '#8fd3ff', 'opacity=".85"'); } return s; },
      sfx: [{ at: 'soak', name: 'whoosh' }, { at: 'water', name: 'squish', gain: -2 }],
    },
    { at: 'and leave you in the snow', bg: 'park', bgo: { blizzard: true, bench: false },
      cam: { s0: 1.0, s1: 1.12, oy: 1300 },
      actors: [{ id: 'hero', x: 700, y: 1560, s: .9, rot: -90, shadow: false, expr: 'sleep', frost: true, skin: '#c8d2e0' }],
      front: (t, lt) => path(`M150,1580 Q540,${1540 - lt * 30} 900,1580 L900,1620 L150,1620Z`, '#f4f8ff'),
      sfx: [{ at: 'snow', name: 'sad', gain: -6 }],
    },
    { at: 'Next morning, the door opens', bg: 'blank', back: (t, lt, sh) => BG.bar_door(t, { morning: true, open: clamp((t - sh.R('opens')) / .35) }), music: 'mischief', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 540, y: 1540, s: .95, expr: 'happy', frost: true, skin: '#d0dae6', opacity: 0, keys: [{ at: 'opens$', opacity: 1, dur: .2 }, { at: "It's you", fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'marino', x: 150, y: 1960, s: 1.35, expr: 'smug', flip: true, z: 2, keys: [{ at: "It's you", expr: 'shocked' }] },
        { id: 'pasqua', x: 940, y: 1960, s: 1.35, expr: 'smug', z: 2, keys: [{ at: "It's you", expr: 'shocked' }] }],
      sfx: [{ at: 'opens', name: 'little_bell', gain: -6 }, { at: "It's you", name: 'boom', gain: -6 }],
    },
    { at: 'You say, I think', bg: 'speakeasy',
      cam: { s0: 1.3, s1: 1.38, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.55, expr: 'happy', frost: true, skin: '#d0dae6', shiver: 2, talk: true, keys: [{ at: 'cold', talk: false }, { at: 'cold$', fx: 'squash', dur: .3 }, { at: 'cold$', expr: 'shocked' }] }],
      overlays: [{ type: 'bubble', at: 'cold$', text: 'ACHOO!', x: 790, y: 640 }],
      sfx: [{ at: 'cold$', name: 'pop_hi' }],
    },
    { at: 'So they hit you with a taxi', bg: 'ny_street', bgo: { el: true, lampX: 900 }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 420, y: 1720, s: 1.1, expr: 'happy', keys: [{ at: 'taxi', expr: 'shocked' }, { at: 'taxi$', rot: -300, x: -300, y: 1200, dur: .5, ease: 'out' }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.t0) / (sh.R('taxi$') - sh.t0)); return g(taxiSvg({ lights: true }), `translate(${lerp(1800, 790, Ease.in(k)) + (t > sh.R('taxi$') ? (t - sh.R('taxi$')) * -1400 : 0)},1800) scale(1.1)`); },
      shakes: [{ at: 'taxi$', amp: 30, dur: .4 }],
      overlays: [{ type: 'flash', at: 'taxi$', dur: .25 }],
      sfx: [{ at: 'hit', name: 'whoosh_big', gain: -4 }, { at: 'taxi$', name: 'boom', gain: -6 }],
    },
    { at: 'Three weeks', bg: 'speakeasy', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05, oy: 1100 },
      actors: [
        { id: 'pasqua', x: 160, y: 1420, s: 1.0, expr: 'worried', z: 1 },
        { id: 'kries', x: 380, y: 1420, s: 1.0, expr: 'worried', z: 1 },
        { id: 'marino', x: 600, y: 1420, s: 1.0, expr: 'worried', z: 1 },
        { id: 'murphy', x: 820, y: 1420, s: 1.0, expr: 'worried', z: 1 }].map(a => ({ ...a, keys: [{ at: 'finally', expr: 'happy', pose: 'armsUp', props: ['glass'], fill: .8 }, { at: 'finally', fx: 'hop', dur: .4, amp: 40 }] })),
      front: (t) => barCounter(1260),
      overlays: [{ type: 'label', at: 'Three', until: 'finally', text: '3 WEEKS', size: 150, y: 150 }],
      particles: [{ kind: 'sparkles', n: 10, seed: 7 }],
      sfx: [{ at: 'Nothing', name: 'tick', gain: -6 }, { at: 'finally', name: 'fanfare', gain: -6 }],
    },
    { at: 'Then the door opens', bg: 'blank', back: (t, lt, sh) => BG.bar_door(t, { morning: false, open: clamp((t - sh.R('opens')) / .35) }),
      cam: { s0: 1.0, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'hero', x: 540, y: 1540, s: .95, expr: 'happy', bandage: true, pose: 'stand', props: ['crutch'], opacity: 0, keys: [{ at: 'opens$', opacity: 1, dur: .2 }] },
        { id: 'marino', x: 150, y: 1960, s: 1.35, expr: 'happy', pose: 'armsUp', props: ['glass'], flip: true, z: 2, keys: [{ at: 'opens$', expr: 'shocked' }, { at: 'bandages', fx: 'shake', dur: .4, amp: 10 }] },
        { id: 'murphy', x: 940, y: 1960, s: 1.35, expr: 'happy', z: 2, keys: [{ at: 'opens$', expr: 'shocked' }, { at: 'bandages', fx: 'shake', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'opens', name: 'little_bell', gain: -6 }, { at: 'bandages', name: 'boom', gain: -6 }],
    },
    { at: "You say, I'm so thirsty", bg: 'speakeasy',
      cam: { s0: 1.3, s1: 1.38, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.55, expr: 'happy', bandage: true, pose: 'hold', hands: [[-90, -125], [150, -330]], props: ['glass'], fill: 0, talk: true, keys: [{ at: 'thirsty$', talk: false }] }],
      sfx: [{ at: 'thirsty', name: 'pop_hi', gain: -6 }],
    },

    // ---------------- THE END ----------------
    { at: 'So that night', bg: 'flophouse', music: 'dark', trans: 'fade',
      cam: { s0: 1.0, s1: 1.06, oy: 1150 },
      actors: [{ id: 'hero', x: 640, y: 1330, s: .9, rot: -90, shadow: false, expr: 'sleep', hat: null, z: 1 }],
      front: (t) => path('M400,1290 Q640,1260 940,1320 L960,1480 L380,1480Z', '#7a5a8a', 'stroke="#4a3a5a" stroke-width="6"') + g(hat({ hat: 'fedora', hatCol: '#6b4a2e', patch: true }, 100), 'translate(955,1300) scale(.6)'),
      sfx: [{ at: 'sleep', name: 'little_bell', gain: -14 }],
    },
    { at: 'they put a gas hose', bg: 'flophouse', bgo: { bed: false },
      cam: { s0: 1.3, s1: 1.45, oy: 900 },
      front: (t, lt, sh) => {
        const k = clamp((t - sh.R('gas')) / .5), hiss = clamp((t - sh.R('mouth')) / .4);
        let s = stroke(`M860,860 Q${700},${1000} ${lerp(860, 200, k)},${lerp(860, 1500, k)}`, '#3a3a44', 26) + stroke(`M860,860 Q${700},${1000} ${lerp(860, 200, k)},${lerp(860, 1500, k)}`, '#5a5a66', 12);
        if (hiss > 0) for (let i = 0; i < 6; i++) { const q = ((t * 1.4 + i / 6) % 1); s += circ(860 - q * 120, 860 - q * 200, 20 + q * 40, '#c9e8c0', `opacity="${(1 - q) * .35 * hiss}"`); }
        return s;
      },
      sfx: [{ at: 'gas', name: 'whoosh', gain: -10 }, { at: 'mouth', name: 'whoosh_big', gain: -12 }],
    },
    { at: 'And this time', bg: 'flophouse', music: null,
      cam: { s0: 1.0, s1: 1.1, oy: 1150 },
      actors: [{ id: 'hero', x: 640, y: 1330, s: .9, rot: -90, shadow: false, expr: 'sleep', hat: null, z: 1 }],
      front: (t, lt, sh) => path('M400,1290 Q640,1260 940,1320 L960,1480 L380,1480Z', '#7a5a8a', 'stroke="#4a3a5a" stroke-width="6"') + g(hat({ hat: 'fedora', hatCol: '#6b4a2e', patch: true }, 100), 'translate(955,1300) scale(.6)') + rect(-200, -200, W + 400, H + 400, '#05060f', `opacity="${clamp((t - sh.R('wake')) / 1.2) * .6}"`),
      sfx: [{ at: 'wake', name: 'sad', gain: -4 }],
    },
    { at: 'A bribed doctor', bg: 'doc_office', music: 'mischief',
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [{ id: 'doctor', x: 400, y: 1700, s: 1.3, expr: 'smug', cash: true, pose: 'hold', hands: [[-90, -125], [150, -150]], props: ['pencil'] }],
      front: (t, lt, sh) => {
        const k = clamp((t - sh.R('writes')) / .7), n = Math.round(k * 9);
        return rect(-200, 1540, W + 400, 40, '#8a5a34', 'stroke="#4a2d14" stroke-width="5"') + rect(-200, 1580, W + 400, 400, '#6e4228')
          + g(rect(-170, -120, 340, 240, '#fbf7ec', 'stroke="#b8ad94" stroke-width="6"') + `<text x="0" y="-70" text-anchor="middle" font-family="Anton" font-size="34" fill="#2a2530">CAUSE OF DEATH</text>` + stroke('M-140,-50 L140,-50', '#2a2530', 3) + `<text x="0" y="20" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="bold" font-size="46" fill="#1d3a8a">${'Pneumonia'.slice(0, n)}</text>` + stroke('M-140,40 L140,40', '#cfc6b0', 3), 'translate(720,1440) rotate(-6) scale(1.15)');
      },
      sfx: [{ at: 'bribed', name: 'ding', gain: -6 }, { at: 'writes', name: 'typing', gain: -10 }],
    },
    { at: 'And they bury you fast', bg: 'cemetery', bgo: { hole: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'pasqua', x: 190, y: 1720, s: 1.15, expr: 'grimace', pose: 'swing', props: ['shovel'], shovelRot: 40, keys: [{ at: .2, fx: 'hop', dur: .25, amp: 25 }, { at: .6, fx: 'hop', dur: .25, amp: 25 }, { at: 1.0, fx: 'hop', dur: .25, amp: 25 }] },
        { id: 'kries', x: 890, y: 1720, s: 1.15, expr: 'grimace', pose: 'swing', props: ['shovel'], shovelRot: -40, flip: true, keys: [{ at: .4, fx: 'hop', dur: .25, amp: 25 }, { at: .8, fx: 'hop', dur: .25, amp: 25 }] }],
      front: (t) => PROPS.dirtFall(t * 1.8, 540, 1300, 360),
      sfx: [{ at: 'bury', name: 'dig' }, { at: 'fast', name: 'dig', gain: -3 }],
    },
    { at: 'But the whole city is gossiping', bg: 'ny_street', bgo: { day: true, el: true, snow: false, lampX: 960 },
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [
        { id: 'lady', x: 210, y: 1760, s: 1.15, expr: 'shocked', talk: true, look: 1, keys: [{ at: 'gossiping$', talk: false }] },
        { id: 'lady2', x: 450, y: 1780, s: 1.15, expr: 'shocked', pose: 'cover', hands: [[-90, -125], [20, -330]], look: -1 },
        { id: 'gent', x: 700, y: 1770, s: 1.2, expr: 'worried', talk: true, keys: [{ at: 'man who', talk: false }] },
        { id: 'cop', x: 930, y: 1760, s: 1.2, expr: 'neutral', look: -1, keys: [{ at: "wouldn't die", expr: 'shocked' }, { at: "wouldn't die", fx: 'hop', dur: .3, amp: 25 }] }],
      overlays: [{ type: 'bubble', at: 'man who', text: "HE WOULDN'T<br>DIE!", x: 340, y: 860 }],
      sfx: [{ at: 'gossiping', name: 'pop', gain: -8 }],
    },
    { at: 'So the police dig you up', bg: 'cemetery', bgo: { hole: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'cop', x: 220, y: 1760, s: 1.15, expr: 'angry', pose: 'hold', hands: [[-90, -125], [120, -260]], props: ['lamp'] },
        { id: 'cop2', x: 880, y: 1760, s: 1.15, expr: 'neutral', pose: 'swing', props: ['shovel'], shovelRot: -30, flip: true }],
      front: (t, lt) => coffin(540, 1640 - Ease.out(clamp(lt / 1.2)) * 140, .9, -4),
      sfx: [{ at: 'dig', name: 'dig' }],
    },
    { at: 'And four of them', bg: 'prison', bgo: { flicker: false },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'marino', x: 180, y: 1700, s: 1.05, expr: 'sad' },
        { id: 'murphy', x: 420, y: 1700, s: 1.05, expr: 'sad' },
        { id: 'pasqua', x: 660, y: 1700, s: 1.05, expr: 'sad' },
        { id: 'kries', x: 900, y: 1700, s: 1.05, expr: 'sad' }].map(a => ({ ...a, keys: [{ at: 'electric', expr: 'scared' }, { at: 'chair', fx: 'shiver', dur: .6 }] })),
      front: (t, lt, sh) => { let s = rect(-200, 820, W + 400, 30, '#2a2a30') + rect(-200, 1700, W + 400, 30, '#2a2a30'); for (let i = 0; i < 12; i++) s += rect(-160 + i * 115, 820, 22, 900, '#3a3a44', 'stroke="#1d1b22" stroke-width="4"'); const fl = t > sh.R('chair') && Math.sin(t * 47) > .2; return s + (fl ? rect(-200, -200, W + 400, H + 400, '#000', 'opacity=".4"') : ''); },
      sfx: [{ at: 'four', name: 'thud', gain: -4 }, { at: 'chair', name: 'boom', gain: -4 }],
    },
    { at: 'And today', bg: 'sunvoid', bgo: { top: '#2a1d4c', bot: '#140b28', sunCol: '#e8664a' }, music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1600, s: 1.25, expr: 'happy', pose: 'hold', hands: [[-90, -125], [160, -360]], props: ['glass'], fill: .8, keys: [{ at: 'Durable', fx: 'hop', dur: .35, amp: 40 }] }],
      overlays: [{ type: 'poster', at: 'Mike', lines: [['MIKE THE', 'w'], ['DURABLE', 'y']], y: 110 }],
      particles: [{ kind: 'sparkles', n: 18, seed: 5 }],
      sfx: [{ at: 'Durable', name: 'sparkle' }],
    },
    { at: 'This is based on a true story', bg: 'cemetery', bgo: { grave: 'M. MALLOY|1933' },
      cam: { s0: 1.0, s1: 1.2, oy: 1350 },
      front: (t) => g(hat({ hat: 'fedora', hatCol: '#6b4a2e', patch: true }, 100), 'translate(540,1325) scale(.85)') + g(glassSvg('#e0a040', 0), 'translate(720,1700) scale(1.2)'),
    },
    { at: 'Just look up', bg: 'speakeasy',
      cam: { s0: 1.25, s1: 1.38, oy: 1050 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.45, expr: 'sleep', pose: 'hold', hands: [[-90, -125], [140, -200]], props: ['glass'], fill: .8, opacity: .85,
        keys: [{ at: 'Malloy$+0.35', expr: 'smug' }, { at: 'Malloy$+0.35', hands: [[-90, -125], [170, -380]] }, { at: 'Malloy$+0.35', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'MICHAEL MALLOY', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Malloy$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
