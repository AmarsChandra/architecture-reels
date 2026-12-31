// THE PEARL DIVER — storyboard (Lucayan child, Bahamas 1509 -> Cubagua pearl beds).
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).
// Tone: the victims keep their dignity; the colonizers' greed is the target. Violence is implied only.

// =====================================================================
// Episode art (Step 3b): Lucayan + Spanish outfits, hats, props, Caribbean backgrounds
// =====================================================================
const PD_SKIN = '#a8714a', PD_HAIR = '#1f1a1c', PD_ORANGE = '#d9822b';
const PD_WATER = '#0e5a86';

// ---------- outfits ----------
OUTFITS.lucayan = { robe: PD_SKIN, belt: '#7a4a22' };
OUTFITS.doublet = { robe: '#8e2a2a', belt: '#3a2416', collar: '#efe6d2' };
function pdArms(o, col) {
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, top = -300;
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  const hands = handPositions(o);
  return arm([-sw + 8, top + 34], hands[0], col, skin) + arm([sw - 8, top + 34], hands[1], col, skin);
}
const _pdBody = body;
body = o => {
  if (o.outfit === 'lucayan') {
    const skin = o.skin || SKIN, sk = o.skirt || '#2f9c95', belt = o.belt || '#7a4a22';
    let s = _pdBody({ ...o, outfit: 'tunic', robe: skin, sleeve: skin, belt, pattern: 'none' });
    s += path('M-86,-152 L86,-152 L99,-14 Q99,-6 90,-6 L-90,-6 Q-99,-6 -99,-14Z', sk, `stroke="${shade(sk, -.3)}" stroke-width="5"`);
    let z = 'M-93,-62'; for (let i = 1; i <= 12; i++) z += ` L${-93 + i * 15.5},${i % 2 ? -44 : -62}`;
    s += stroke(z, '#f4efe0', 5, 'opacity=".9"');
    s += rect(-92, -168, 184, 22, belt, `rx="9" stroke="${shade(belt, -.3)}" stroke-width="4"`);
    // shell necklace
    s += stroke('M-42,-298 Q0,-232 42,-298', '#f4efe0', 4);
    s += g(path('M0,-16 Q18,-4 11,15 Q0,21 -11,15 Q-18,-4 0,-16Z', '#f7dcc8', 'stroke="#b88a70" stroke-width="3"') + stroke('M0,-11 L0,13 M-7,-4 L-3,13 M7,-4 L3,13', '#c99a80', 2), 'translate(0,-250)');
    return s + pdArms(o, skin);
  }
  let s = _pdBody(o);
  if (o.outfit === 'doublet') {
    const robe = o.robe || OUTFITS.doublet.robe;
    // buttons + white shirt collar
    s += path('M-30,-300 L0,-276 L30,-300Z', '#efe6d2');
    if (o.plate) {
      s += path('M-66,-292 Q0,-306 66,-292 L60,-176 Q0,-150 -60,-176Z', '#b9c2cc', 'stroke="#5f6a76" stroke-width="5"');
      s += stroke('M0,-296 L0,-164', '#8f99a5', 4) + path('M-46,-280 Q-30,-286 -20,-282 L-26,-200 Q-40,-204 -48,-210Z', '#fff', 'opacity=".35"');
      s += pdArms(o, o.sleeve || robe);
    } else {
      for (let i = 0; i < 4; i++) s += circ(0, -270 + i * 28, 6, '#e4b33d');
      if (o.sleeve) s += pdArms(o, o.sleeve);
    }
  }
  return s;
};

// ---------- hats + beards ----------
const _pdHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'cabasset': // early-1500s Spanish steel helmet (no morion crest, that came later)
      return path(`M${-r * .98},${-r * .38} Q${-r * .98},${-r * 1.3} 0,${-r * 1.42} Q${r * .98},${-r * 1.3} ${r * .98},${-r * .38}Z`, '#b9c2cc', 'stroke="#5f6a76" stroke-width="5"')
        + ell(0, -r * .38, r * 1.35, r * .15, '#a3adb8', 'stroke="#5f6a76" stroke-width="5"')
        + path(`M${-r * .5},${-r * 1.05} Q${-r * .35},${-r * 1.3} ${-r * .1},${-r * 1.34}`, 'none', 'stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".5"')
        + path(`M-${r * .1},${-r * 1.4} L0,${-r * 1.62} L${r * .1},${-r * 1.4}Z`, '#8f99a5', 'stroke="#5f6a76" stroke-width="3"');
    case 'brimhat': {
      const c = o.hatCol || '#2a2328';
      return ell(0, -r * .58, r * 1.45, r * .22, c, `stroke="${shade(c, -.4)}" stroke-width="5"`)
        + path(`M${-r * .72},${-r * .6} Q${-r * .75},${-r * 1.38} 0,${-r * 1.38} Q${r * .75},${-r * 1.38} ${r * .72},${-r * .6}Z`, c, `stroke="${shade(c, -.4)}" stroke-width="5"`)
        + rect(-r * .74, -r * .82, r * 1.48, r * .18, '#b8302b')
        + path(`M${r * .55},${-r * .9} Q${r * 1.3},${-r * 1.6} ${r * 1.55},${-r * 1.2} Q${r * 1.2},${-r * 1.25} ${r * .6},${-r * .78}Z`, '#f4efe0', 'stroke="#c9c1b2" stroke-width="3"');
    }
    case 'hibiscus':
      return g([0, 72, 144, 216, 288].map(a => ell(0, -r * .2, r * .14, r * .22, '#e8434f', `transform="rotate(${a})" stroke="#a82a35" stroke-width="2.5"`)).join('') + circ(0, 0, r * .07, '#f7d046'), `translate(${r * .78},${-r * .55})`);
  }
  return _pdHat(o, r);
};
const _pdBeard = beard;
beard = (o, r) => {
  if (o.beard === 'goatee') {
    const c = o.hairColor || '#2a1d17';
    return path(`M0,${r * .3} Q${-r * .3},${r * .18} ${-r * .62},${r * .42} Q${-r * .72},${r * .26} ${-r * .58},${r * .2} Q${-r * .3},${r * .3} 0,${r * .38} Q${r * .3},${r * .3} ${r * .58},${r * .2} Q${r * .72},${r * .26} ${r * .62},${r * .42} Q${r * .3},${r * .18} 0,${r * .3}Z`, c)
      + path(`M${-r * .16},${r * .7} L0,${r * 1.08} L${r * .16},${r * .7} Q0,${r * .78} ${-r * .16},${r * .7}Z`, c);
  }
  return _pdBeard(o, r);
};

// ---------- hand props ----------
function pdPearl(x, y, r, t = 0, glow = 1) {
  return circ(x, y, r * 2.4, '#fff6dc', `opacity="${.18 * glow}"`) + circ(x, y, r * 1.6, '#fff6dc', `opacity="${.22 * glow}"`)
    + circ(x, y, r, '#f6eef0', 'stroke="#b8a9b4" stroke-width="4"') + circ(x + r * .25, y + r * .25, r * .62, '#e6d6e2', 'opacity=".7"')
    + circ(x - r * .32, y - r * .32, r * .26, '#fff') + circ(x - r * .1, y - r * .45, r * .08, '#fff');
}
const _pdProps = propsSvg;
propsSvg = (o, front) => {
  let s = _pdProps(o, front);
  if (!front) return s;
  const P = o.props || [], hand = handPositions(o)[1], h0 = handPositions(o)[0];
  if (P.includes('pearl')) s += pdPearl(hand[0], hand[1] - 34, o.pearlR || 26, o.t);
  if (P.includes('bigpearl')) s += pdPearl((h0[0] + hand[0]) / 2, hand[1] - 50, 52, o.t);
  if (P.includes('netbag')) s += g(path('M-34,0 Q-44,70 0,86 Q44,70 34,0Z', '#c9a35a', 'opacity=".35"') + stroke('M-34,0 Q-44,70 0,86 Q44,70 34,0 M-20,4 L10,80 M0,0 L-18,78 M20,4 L30,60 M-38,30 L38,30 M-36,58 L36,58', '#8a6a35', 4) + stroke('M-34,0 L34,0', '#6b4a22', 7) + stroke('M-30,0 Q-70,-120 -10,-230', '#8a6a35', 4), `translate(-70,-150)`);
  if (P.includes('coins')) s += g([0, 1, 2, 3].map(i => ell(0, -i * 12, 30, 10, '#f2c230', 'stroke="#b88a12" stroke-width="3"')).join(''), `translate(${hand[0]},${hand[1] - 18})`);
  if (P.includes('pole')) s += stroke(`M${hand[0] - 30},${hand[1] - 60} L${hand[0] - 150},${hand[1] + 900}`, '#8a5a2b', 16);
  return s;
};

// ---------- scene pieces ----------
function pdPalm(x, y, s = 1, flip = false, t = 0) {
  let p = '';
  for (let i = 0; i < 8; i++) { const k = i / 8; p += ell(-k * k * 120, -i * 70, 30 - i * 1.5, 40, i % 2 ? '#9a6a3c' : '#8a5a30', 'stroke="#5e3a1c" stroke-width="4"'); }
  const tx = -120 * .9, ty = -560, sw = Math.sin(t * 1.4 + x) * 3;
  const leaf = (a, L) => g(path(`M0,0 Q${L * .5},${-L * .28} ${L},${L * .12} Q${L * .5},${-L * .05} 0,0Z`, '#3f9a55', 'stroke="#256b38" stroke-width="5"') + stroke(`M0,0 Q${L * .5},${-L * .18} ${L},${L * .12}`, '#256b38', 3), `rotate(${a + sw})`);
  p += g([-170, -140, -100, -40, -10, 20, 200].map((a, i) => leaf(a, 230 + (i % 3) * 30)).join('') + circ(0, 10, 22, '#6b4a22') + circ(22, 18, 18, '#6b4a22'), `translate(${tx},${ty})`);
  return g(p, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
}
function pdHut(x, y, s = 1, o = {}) {
  let h = rect(-150, -190, 300, 190, '#c9a46a', 'stroke="#8a6a35" stroke-width="5"');
  for (let i = -5; i <= 5; i++) h += stroke(`M${i * 27},-190 L${i * 27},0`, '#a8854c', 4);
  h += path('M-45,0 L-45,-120 Q0,-150 45,-120 L45,0Z', o.empty ? '#2a1a10' : '#3a2315');
  h += path('M-210,-180 L0,-420 L210,-180 Q0,-150 -210,-180Z', '#d9b25e', 'stroke="#9c7a34" stroke-width="6"');
  for (let i = -4; i <= 4; i++) h += stroke(`M${i * 10},-410 L${i * 46},-175`, '#b89040', 4, 'opacity=".7"');
  h += stroke('M-200,-190 Q0,-160 200,-190', '#9c7a34', 5);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function pdCaravel(x, y, s = 1, t = 0, o = {}) {
  const bob = Math.sin(t * 1.5) * 8, rk = Math.sin(t * 1.2) * 2;
  let p = path('M-420,-80 L420,-80 Q440,-150 470,-170 L480,-60 Q400,70 260,90 L-250,90 Q-400,60 -450,-40 L-460,-170 Q-430,-150 -420,-80Z', '#7a4a22', 'stroke="#3a2010" stroke-width="8"');
  p += rect(-430, -100, 860, 26, '#5e3517') + stroke('M-400,0 L400,0', '#5e3517', 6) + stroke('M-380,40 L360,40', '#5e3517', 4, 'opacity=".6"');
  p += path('M-460,-170 L-330,-170 L-330,-80 L-440,-80Z', '#8a5a2b', 'stroke="#3a2010" stroke-width="6"');
  p += stroke('M440,-120 L620,-220', '#5e3517', 12);
  for (const [mx, h, w] of [[-260, 470, 150], [20, 600, 200], [270, 440, 140]]) {
    p += rect(mx - 11, -90 - h, 22, h, '#5e3517');
    const top = -h + 10, bot = -170;
    p += path(`M${mx - w},${top} Q${mx},${top + 30} ${mx + w},${top} Q${mx + w + 28},${(top + bot) / 2} ${mx + w},${bot} Q${mx},${bot + 26} ${mx - w},${bot} Q${mx - w + 28},${(top + bot) / 2} ${mx - w},${top}Z`, '#f4efe4', 'stroke="#c9bfa8" stroke-width="6"');
    const cy = (top + bot) / 2 + 10, cw = w * .22;
    p += rect(mx - cw / 2, cy - w * .55, cw, w * 1.1, '#c9302c') + rect(mx - w * .55, cy - cw / 2, w * 1.1, cw, '#c9302c');
  }
  p += path(`M20,-690 L${150 + Math.sin(t * 6) * 8},-670 L20,-648Z`, '#c9302c');
  return g(p, `translate(${x},${y + bob}) rotate(${rk}) scale(${o.flip ? -s : s},${s})`);
}
function pdBoat(x, y, s = 1, t = 0) { // waterline at y
  const bob = Math.sin(t * 1.8) * 6, rk = Math.sin(t * 1.4) * 1.5;
  const p = path('M-330,-70 L330,-70 Q320,30 220,60 L-220,60 Q-320,30 -330,-70Z', '#8a5a2b', 'stroke="#4a2a14" stroke-width="8"') + rect(-340, -84, 680, 22, '#5e3517', 'rx="8"') + stroke('M-300,-20 L300,-20', '#5e3517', 5, 'opacity=".7"') + stroke('M-260,20 L260,20', '#5e3517', 4, 'opacity=".5"');
  return g(p, `translate(${x},${y + bob}) rotate(${rk}) scale(${s})`);
}
function pdOyster(x, y, s = 1, open = 0, t = 0, pearl = 0) {
  let o = ell(0, 0, 120, 50, '#8a8f9a', 'stroke="#4e535e" stroke-width="6"') + ell(0, -4, 96, 34, '#e9e1ea');
  if (pearl) o += pdPearl(0, -18, 34 * pearl, t);
  const lid = g(path('M-120,0 Q-110,-110 0,-120 Q110,-110 120,0 Q0,-30 -120,0Z', '#9aa0ab', 'stroke="#4e535e" stroke-width="6"') + [-70, -35, 0, 35, 70].map(a => stroke(`M${a * .3},-110 Q${a},-60 ${a * 1.5},-12`, '#6e7480', 4)).join(''), `rotate(${-open * 70} -120 0)`);
  return g(o + lid, `translate(${x},${y}) scale(${s})`);
}
function pdShark(x, y, s = 1, t = 0) {
  const w = Math.sin(t * 6) * 8;
  const p = path(`M-420,0 Q-200,-120 120,-70 Q300,-50 420,0 Q300,50 120,60 Q-200,90 -420,0Z`, '#1d3448', 'opacity=".92"')
    + path(`M-40,-90 L40,-230 L110,-75Z`, '#1d3448', 'opacity=".92"')
    + path(`M-400,0 L${-560},${-130 + w} L-500,0 L${-560},${120 + w}Z`, '#1d3448', 'opacity=".92"')
    + path('M60,50 L120,140 L160,55Z', '#1d3448', 'opacity=".92"') + circ(330, -16, 9, '#0c1824');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function pdBubbles(t, x, y, n = 8, seed = 3, spread = 60) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const sp = 120 + R() * 140, ph = R(), q = ((t * sp / 600 + ph) % 1); const bx = x + (R() - .5) * spread + Math.sin(t * 4 + i) * 10, by = y - q * 600, r = 6 + R() * 12; s += circ(bx, by, r, 'none', `stroke="#e9f7ff" stroke-width="3.5" opacity="${(1 - q) * .9}"`) + circ(bx - r * .3, by - r * .3, r * .25, '#fff', `opacity="${(1 - q) * .8}"`); }
  return s;
}
function pdTint(surf, t, op = .3) { // translucent water over everything below the surface + bright surface line
  let d = `M-200,${surf}`; for (let i = 0; i <= 16; i++) d += ` q40,${Math.sin(t * 2.5 + i) * 10} 80,0`;
  return rect(-200, surf, W + 400, H + 200, PD_WATER, `opacity="${op}"`) + stroke(d, '#dff6ff', 7, 'opacity=".8"');
}
function pdTag(x, y, txt, s = 1, rot = 0, col = '#f4e3b8') {
  return g(path('M-150,-70 L120,-70 L190,0 L120,70 L-150,70Z', col, 'stroke="#6b4a22" stroke-width="7"') + circ(130, 0, 14, '#6b4a22') + stroke('M144,0 Q220,-90 200,-170', '#6b4a22', 5)
    + `<text x="-15" y="34" text-anchor="middle" font-family="Anton" font-size="96" fill="#2a1a10">${txt}</text>`, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function pdCoinsFly(t, t0, x, y) { let s = ''; if (t < t0) return s; for (let i = 0; i < 9; i++) { const q = clamp((t - t0) * 1.1 - i * .04); if (q <= 0 || q >= 1) continue; const a = -Math.PI / 2 + (i - 4) * .22; s += ell(x + Math.cos(a) * q * 700, y + Math.sin(a) * q * 500 + q * q * 900, 26, 9 + 8 * Math.abs(Math.sin(q * 12 + i)), '#f2c230', 'stroke="#b88a12" stroke-width="3"'); } return s; }
function pdNecklace(x, y, s = 1) { return g(stroke('M-80,0 Q0,60 80,0 Q0,-20 -80,0', '#f4efe0', 6) + g(path('M0,-16 Q18,-4 11,15 Q0,21 -11,15 Q-18,-4 0,-16Z', '#f7dcc8', 'stroke="#b88a70" stroke-width="3"'), 'translate(0,46)'), `translate(${x},${y}) scale(${s})`); }
function pdCactus(x, y, s = 1) { return g(rect(-22, -200, 44, 200, '#5f8a48', 'rx="22" stroke="#3e6030" stroke-width="5"') + path('M-22,-90 L-60,-90 Q-70,-90 -70,-100 L-70,-150', 'none', 'stroke="#5f8a48" stroke-width="30" stroke-linecap="round"') + path('M22,-120 L56,-120 L56,-170', 'none', 'stroke="#5f8a48" stroke-width="28" stroke-linecap="round"'), `translate(${x},${y}) scale(${s})`); }

// ---------- backgrounds ----------
function pdSeaBand(y0, y1, t, c1 = '#2bb3c0', c2 = '#7fd8d6') {
  let s = rect(-200, y0, W + 400, y1 - y0, c1) + rect(-200, y0, W + 400, 30, c2, 'opacity=".6"');
  for (let r = 0; r < 4; r++) { let d = `M-200,${y0 + 40 + r * 55}`; for (let i = 0; i <= 14; i++) d += ` q45,${-14 + Math.sin(t * 2 + i + r) * 5} 90,0`; s += stroke(d, '#e8fbfa', 5, `opacity="${.55 - r * .1}" transform="translate(${(t * 30 * (r % 2 ? 1 : -1)) % 90},0)"`); }
  return s;
}
BG.bahama_beach = (t, o = {}) => {
  const px = o.px || 0, dusk = o.dusk;
  let s = sky(dusk ? [[0, '#5a3a78'], [.55, '#e8826a'], [1, '#f8cf96']] : [[0, '#6fc3e6'], [.6, '#bfe9f0'], [1, '#f2f6e8']]);
  s += sun(dusk ? 540 : 820 + px * .1, dusk ? 900 : 300, dusk ? 200 : 140, dusk ? '#f0603a' : '#fff1a8');
  if (!dusk) s += cloud(250 + px * .15, 380, .9, '#fff') + cloud(780 + px * .15, 560, .6, '#fff');
  s += pdSeaBand(900, 1160, t, dusk ? '#c0607a' : '#2bb3c0', dusk ? '#f0a090' : '#7fd8d6');
  if (o.ship) { const k = o.ship.arrive ?? 1; s += pdCaravel((o.ship.x ?? 560) + (1 - Ease.out(k)) * 900 + px * .2, o.ship.y ?? 960, o.ship.s ?? .55, t); }
  s += path('M-200,1160 Q540,1120 1280,1160 L1280,2200 L-200,2200Z', dusk ? '#e6b98e' : '#f2dfae') + path('M-200,1160 Q540,1120 1280,1160 L1280,1185 Q540,1150 -200,1185Z', '#fff', 'opacity=".7"');
  const R = rng(4); for (let i = 0; i < 30; i++) s += ell(R() * W, 1220 + R() * 700, 5 + R() * 6, 3, '#d9c08a', 'opacity=".8"');
  if (o.huts !== false) s += pdHut(150 + px * .5, 1240, .75, { empty: o.empty }) + pdHut(930 + px * .5, 1200, .6, { empty: o.empty });
  if (o.palms !== false) s += pdPalm(-40 + px * .6, 1340, 1.3, true, t) + pdPalm(1110 + px * .6, 1300, 1.2, false, t);
  return s;
};
BG.sea_split = (t, o = {}) => { // above + below the surface; o.surf = surface y, o.skyK 0 day -> 1 sunrise -> 2 sunset
  const S = o.surf ?? 700, deep = o.deep || 0;
  let s = '';
  if (o.dusk) s += sky([[0, '#5a3a78'], [.6, '#e8826a'], [1, '#f8cf96']]); else if (o.dawn) s += sky([[0, '#f0a35a'], [.7, '#f9d9a0'], [1, '#fff1d0']]); else s += sky([[0, '#6fc3e6'], [1, '#e8f6f2']]);
  if (o.sunY !== undefined) s += sun(o.sunX ?? 800, o.sunY, 110, o.dusk ? '#f0603a' : '#fff1a8');
  if (o.island) s += path(`M300,${S} Q520,${S - 90} 760,${S - 70} Q900,${S - 40} 1000,${S}Z`, '#c9a46a') + pdCactus(620, S - 70, .5) + pdCactus(820, S - 55, .4);
  const id = 'pdw' + Math.round(S) + (deep ? 'd' : '');
  s += grad(id, deep ? [[0, '#1c5c86'], [1, '#06182c']] : [[0, '#2aa6c4'], [.5, '#1a6fa0'], [1, '#0c3658']]) + rect(-200, S, W + 400, H - S + 300, `url(#${id})`);
  s += rays(540, S - 300, '#e9fbff', 10, deep ? .04 : .07, t * .3, 1900).replace(/<path /g, `<path clip-path="url(#pdclip${id})" `);
  s += `<defs><clipPath id="pdclip${id}"><rect x="-200" y="${S}" width="1480" height="2400"/></clipPath></defs>`;
  if (o.bed !== false) {
    const by = o.bedY ?? 1760;
    s += path(`M-200,${by} Q200,${by - 60} 540,${by - 20} Q860,${by + 10} 1280,${by - 50} L1280,2200 L-200,2200Z`, deep ? '#3a4a5a' : '#c9b98a');
    const R = rng(11);
    for (let i = 0; i < 14; i++) { const x = R() * W, h = 80 + R() * 160, c = ['#3f9a6a', '#2f7f5a', '#d9625a', '#e88a4a', '#a855a8'][i % 5]; s += stroke(`M${x},${by + 30} Q${x + Math.sin(t * 1.5 + i) * 25},${by - h / 2} ${x + Math.sin(t * 1.2 + i) * 30},${by - h}`, deep ? shade(c, -.55) : c, 14); }
    if (o.oysters !== false) for (const [x, sc] of [[160, .5], [400, .38], [760, .45], [960, .36]]) s += pdOyster(x, by + 40, sc, 0, t);
  }
  if (o.fish && !deep) { const R = rng(5); for (let i = 0; i < 7; i++) { const fx = ((R() * W + t * (60 + R() * 60)) % (W + 200)) - 100, fy = S + 250 + R() * 700; s += g(ell(0, 0, 26, 12, ['#f2c230', '#e86a4a', '#7fd8d6'][i % 3]) + path('M-24,0 L-44,-14 L-44,14Z', ['#f2c230', '#e86a4a', '#7fd8d6'][i % 3]) + circ(14, -3, 3, '#1d1b22'), `translate(${fx},${fy})`); } }
  return s;
};
BG.hold = (t, o = {}) => {
  const rock = Math.sin(t * 1.1) * 1.4, k = o.open || 0;
  let inner = rect(-200, -200, W + 400, H + 400, '#24160e');
  for (let i = 0; i < 12; i++) inner += rect(-200 + i * 130, -200, 124, 1700, i % 2 ? '#3e281a' : '#382417') + rect(-200 + i * 130 + 124, -200, 6, 1700, '#170e08');
  for (let i = 0; i < 4; i++) inner += rect(-200, 120 + i * 360, W + 400, 46, '#2a1b11');
  inner += rect(-200, 1500, W + 400, 600, '#4a3020') + rect(-200, 1500, W + 400, 16, '#170e08');
  if (k) inner += rect(340, -200, 400, 320, '#fff7d6', `opacity="${k}"`) + path('M340,120 L740,120 L1080,1700 L0,1700Z', '#fff3c4', `opacity="${.3 * k}"`) + rays(540, 0, '#fff8d8', 14, .12 * k, t, 2000);
  let s = g(inner, `rotate(${rock} 540 960)`);
  s += rgrad('pdholdv', [[0, '#000', 0], [1, '#000', .7]], .5, .45, .7) + rect(-200, -200, W + 400, H + 400, 'url(#pdholdv)');
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#000', `opacity="${o.dark}"`);
  return s;
};
BG.colony = (t, o = {}) => { // Spanish colonial harbor town (Hispaniola)
  const px = o.px || 0;
  let s = sky([[0, '#7cc4e4'], [1, '#f1efe0']]) + sun(880, 260, 120, '#fff1a8') + cloud(260, 330, .8, '#fff');
  s += pdSeaBand(820, 1000, t);
  s += pdCaravel(820 + px * .2, 900, .42, t);
  const bld = (x, y, w, h, roof = '#b8502b') => rect(x, y - h, w, h, '#f1e6cf', 'stroke="#c9b48a" stroke-width="5"') + path(`M${x - 25},${y - h} L${x + w / 2},${y - h - 90} L${x + w + 25},${y - h}Z`, roof, `stroke="${shade(roof, -.3)}" stroke-width="5"`) + rect(x + w / 2 - 35, y - 130, 70, 130, '#5e3517', 'rx="30"') + rect(x + 25, y - h + 40, 50, 60, '#3a2a1e') + rect(x + w - 75, y - h + 40, 50, 60, '#3a2a1e');
  s += bld(-60 + px * .5, 1150, 330, 330) + bld(700 + px * .5, 1150, 360, 380, '#a8452a');
  s += rect(-200, 1150, W + 400, 900, '#d8c28e') + rect(-200, 1150, W + 400, 18, '#bfa66e');
  for (let i = 0; i < 8; i++) s += stroke(`M${-200 + i * 220},1168 L${-400 + i * 300},1920`, '#c4ad78', 5);
  s += pdPalm(380 + px * .5, 1190, .8, false, t);
  if (o.stall) s += g(rect(-260, -40, 520, 40, '#8a5a2b', 'stroke="#4a2a14" stroke-width="6"') + rect(-240, 0, 24, 140, '#6b4423') + rect(216, 0, 24, 140, '#6b4423'), 'translate(540,1640)');
  return s;
};
BG.cubagua = (t, o = {}) => {
  const px = o.px || 0, ruins = o.ruins;
  let s = sky(o.dusk ? [[0, '#5a3a78'], [.6, '#e8826a'], [1, '#f8cf96']] : [[0, '#8cc9e6'], [.6, '#f3e7c4'], [1, '#f6d9a0']]);
  s += sun(o.dusk ? 300 : 830, o.dusk ? 760 : 280, 150, o.dusk ? '#f0603a' : '#fff0a0');
  s += pdSeaBand(880, 1060, t, o.dusk ? '#b0607a' : '#2aa0bc', o.dusk ? '#e8a090' : '#7fd2dc');
  if (!ruins) for (const [x, sc] of [[220, .22], [760, .18]]) s += pdBoat(x + px * .2, 940, sc, t);
  s += path('M-200,1060 Q300,1010 640,1040 Q900,1060 1280,1030 L1280,2200 L-200,2200Z', '#d9b878') + path('M-200,1060 Q300,1010 640,1040 Q900,1060 1280,1030 L1280,1060 Q900,1090 640,1070 Q300,1040 -200,1090Z', '#c49f5c');
  const R = rng(9); for (let i = 0; i < 26; i++) s += ell(R() * W, 1100 + R() * 800, 18 + R() * 20, 5, '#b89458', 'opacity=".7"');
  if (ruins) {
    const wall = (x, y, w, h, notch) => { let p = path(`M${x},${y} L${x},${y - h} L${x + w * .3},${y - h} L${x + w * .35},${y - h + notch} L${x + w * .6},${y - h + notch * .6} L${x + w * .7},${y - h * .8} L${x + w},${y - h * .8} L${x + w},${y}Z`, '#c8b8a0', 'stroke="#7d6c56" stroke-width="6"'); for (let r = 1; r < 6; r++) p += stroke(`M${x + 6},${y - r * h / 6} L${x + w - 6},${y - r * h / 6}`, '#a8977e', 3, 'opacity=".7"'); return p; };
    s += wall(60 + px * .5, 1240, 300, 300, 70) + wall(620 + px * .5, 1220, 380, 240, 90) + rect(420 + px * .5, 1240 - 260, 70, 260, '#c8b8a0', 'stroke="#7d6c56" stroke-width="6"');
    for (const [x, y] of [[200, 1380], [880, 1330], [560, 1420]]) s += ell(x, y, 50, 18, '#b5a690', 'stroke="#7d6c56" stroke-width="4"');
  } else {
    s += pdCactus(120 + px * .5, 1250, 1.1) + pdCactus(960 + px * .5, 1200, .9) + pdCactus(780 + px * .5, 1130, .5);
  }
  s += particles(t, 'dust', 30, 8);
  return s;
};

// ---------- cast ----------
const HERO = { outfit: 'lucayan', hair: 'bob', skin: PD_SKIN, skirt: '#2f9c95', hairColor: PD_HAIR };
const HERO_ORANGE = { ...HERO, hairColor: PD_ORANGE };
const MOM = { outfit: 'lucayan', hair: 'long', skin: '#9c6640', skirt: '#c2547a', hat: 'hibiscus', belt: '#5e3517' };
const LUC = (skirt, hair = 'short', skin = '#a06a44', extra = {}) => ({ outfit: 'lucayan', hair, skin, skirt, ...extra });
const BOSS = { outfit: 'doublet', robe: '#6e1f2e', sleeve: '#efe6d2', hat: 'brimhat', beard: 'goatee', hair: 'short', hairColor: '#2a1d17' };
// small diver for crowds in boats
const miniDiver = (x, y, s, i, op = 1) => CharSvg({ ...HERO, skirt: ['#2f9c95', '#c2547a', '#e0a92e', '#7e57c2'][i % 4], hair: ['bob', 'short', 'long'][i % 3], skin: ['#a8714a', '#9c6640', '#b07a50'][i % 3], x, y, s, expr: 'worried', seed: i, t: 0, opacity: op, shadow: false });

window.STORY = {
  title: 'The Pearl Diver',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    mom: MOM,
    boss: BOSS,
    spanA: { outfit: 'doublet', robe: '#8e2a2a', hat: 'cabasset', beard: 'goatee', plate: true, hair: 'short', hairColor: '#2a1d17' },
    spanB: { outfit: 'doublet', robe: '#3d5a80', hat: 'cabasset', beard: 'full', plate: true, hair: 'short', hairColor: '#3b2a1e' },
    buyer: { outfit: 'doublet', robe: '#2f3240', sleeve: '#2f3240', hat: 'brimhat', hatCol: '#5e3517', beard: 'full', hairColor: '#4a3020', hair: 'short' },
    lucA: LUC('#e0a92e', 'short', '#9c6640'),
    lucB: LUC('#7e57c2', 'long', '#b07a50', { hat: 'hibiscus' }),
    lucC: LUC('#2f7fb8', 'curly', '#8e5c3a'),
  },
  captions: { skip: ['The Pearl Diver'], red: ['you have to live one', 'so cooked', 'pushes you back down', 'last diver left', 'land of the dead', "it's a market", 'Four pesos', 'hundred and fifty', 'Pearls', 'empty bag', 'orange', 'just you', 'again', 'see your mom', 'are gone', 'ruins', 'Lucayan people'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Pearl Diver-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE PEARL DIVER', halo: true, bg: '#6e1a1a', char: { ...HERO, pose: 'hold', props: ['pearl'], expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'] } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'grimace', props: ['bowl'], pose: 'hold' } },
      { label: 'THE POOP MINER', char: { outfit: 'kimono', hair: 'topknot', expr: 'worried', robe: '#3f6fb5' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Pearl Diver-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['pearl'], expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE PEARL', 'DIVER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're holding your breath", bg: 'sea_split', bgo: { surf: -200, fish: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.14 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.3, pose: 'armsUp', expr: 'worried', noBob: true, sx: 1,
        keys: [{ at: "You're seven", expr: 'scared' }, { at: 'breath', fx: 'squash', dur: .4 }] }],
      front: (t) => pdTint(-200, t, .22) + pdBubbles(t, 560, 1000, 6, 2, 50),
      overlays: [{ type: 'label', at: "You're seven", text: 'AGE 7', size: 120, y: 200 }],
      sfx: [{ at: 'breath', name: 'whoosh', gain: -8 }],
    },
    { at: 'You swim up for air', bg: 'sea_split', bgo: { surf: 700, sunY: 260 },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'boss', x: 760, y: 720, s: .95, pose: 'stand', expr: 'neutral', hands: [[-90, -125], [-40, -330]], z: 0,
          keys: [{ at: 'pushes', expr: 'angry' }] },
        { id: 'hero', x: 520, y: 1750, s: .95, pose: 'armsUp', expr: 'worried', noBob: true, z: 2,
          keys: [{ at: 0, y: 1750 }, { at: 'swim', y: 1190, dur: 1.0, ease: 'out' }, { at: 'pushes', y: 1580, dur: .4, ease: 'out' }, { at: 'pushes', expr: 'scared' }] }],
      front: (t, lt, sh) => {
        const tp = sh.R('pushes'), q = Ease.out(clamp((t - tp) / .4));
        const tipY = t < tp ? lerp(560, 760, clamp(lt / 1.0)) : lerp(780, 1110, q);
        return pdTint(700, t, .3) + stroke(`M700,330 L540,${tipY}`, '#8a5a2b', 18) + pdBoat(760, 720, .95, t) + pdBubbles(t, 540, 1100, 7, 4, 80);
      },
      sfx: [{ at: 'air', name: 'whoosh_fast', gain: -6 }, { at: 'pushes', name: 'thud' }, { at: 'back down', name: 'whoosh', gain: -4 }],
    },
    { at: "He doesn't want you dead", bg: 'sea_split', bgo: { surf: 1500, sunY: 380, bed: false },
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'boss', x: 520, y: 1560, s: 1.4, pose: 'hold', props: ['coins'], expr: 'smug', talk: true, keys: [{ at: 'too much$', talk: false }] }],
      front: (t, lt, sh) => pdTint(1500, t, .3) + pdBoat(540, 1540, 1.3, t) + (t > sh.R('cost') ? pdTag(820, 560 + 10 * Math.sin(t * 3), '$$$', .9 * Ease.back(clamp((t - sh.R('cost')) / .3)), 8) : ''),
      sfx: [{ at: 'cost', name: 'ding', gain: -6 }],
    },
    { at: 'So why are you the last diver left', bg: 'sea_split', bgo: { surf: -200, deep: 1 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.1 },
      back: (t) => [180, 380, 720, 900].map((x, i) => stroke(`M${x},-200 L${x + Math.sin(t + i) * 20},${900 + i * 120}`, '#c9a35a', 6, 'opacity=".7"') + g(stroke('M-30,0 Q-40,60 0,74 Q40,60 30,0 M-30,0 L30,0 M-34,30 L34,30', '#8a6a35', 4), `translate(${x + Math.sin(t + i) * 20},${900 + i * 120})`)).join(''),
      actors: [{ id: 'hero', x: 540, y: 1600, s: 1.15, pose: 'armsUp', expr: 'scared', noBob: true, keys: [{ at: 'last', look: -1, dur: .2 }, { at: 'left', look: 1, dur: .2 }] }],
      front: (t) => pdTint(-200, t, .25) + pdBubbles(t, 560, 1100, 5, 6, 50),
      sfx: [{ at: 'left', name: 'uhoh', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'The Bahamas', bg: 'bahama_beach', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'lucA', x: 210, y: 1700, s: 1.1, expr: 'happy', pose: 'wave' },
        { id: 'hero', x: 540, y: 1780, s: 1.2, expr: 'happy', z: 3 },
        { id: 'lucB', x: 880, y: 1690, s: 1.15, expr: 'happy' }],
      overlays: [{ type: 'location', title: 'THE BAHAMAS', sub: '1509', y: 170 }],
    },
    { at: "You're a Lucayan kid", bg: 'sea_split', bgo: { surf: 520, sunY: 240, fish: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 1300, y: 1300, s: 1.05, pose: 'armsUp', expr: 'happy', rot: -80, noBob: true,
        keys: [{ at: 0, x: 1300 }, { at: 'swim', x: 700, dur: 1.3, ease: 'out' }] }],
      front: (t, lt) => pdTint(520, t, .22) + pdBubbles(t, 700, 1000, 8, 9, 260),
      sfx: [{ at: 'swim', name: 'whoosh', gain: -4 }, { at: 'fish', name: 'pop_hi', gain: -8 }],
    },
    { at: 'Your mom just died', bg: 'bahama_beach', bgo: { dusk: true, huts: false }, music: 'dark',
      cam: { s0: 1.05, s1: 1.12 },
      back: (t) => stroke('M690,1700 Q740,1660 800,1700', '#5e3517', 6) + g([0, 72, 144, 216, 288].map(a => ell(0, -16, 12, 18, '#e8434f', `transform="rotate(${a})"`)).join('') + circ(0, 0, 7, '#f7d046'), 'translate(745,1676)') + ell(745, 1712, 90, 18, '#000', 'opacity=".12"'),
      actors: [{ id: 'hero', x: 430, y: 1780, s: 1.35, pose: 'pray', expr: 'sad', look: 1, headRot: 8 }],
      front: () => '',
      sfx: [{ at: 'died', name: 'sad', gain: -8 }],
    },
    { at: 'Then a giant ship shows up', bg: 'bahama_beach', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1000 },
      back: (t, lt) => pdCaravel(560 + (1 - Ease.out(clamp(lt / 1.2))) * 900, 980, .6, t),
      bgo: { huts: true },
      actors: [
        { id: 'lucC', x: 200, y: 1720, s: 1.1, expr: 'neutral', keys: [{ at: 'ship', expr: 'shocked' }, { at: 'ship', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'hero', x: 540, y: 1800, s: 1.2, expr: 'neutral', keys: [{ at: 'ship', expr: 'shocked' }, { at: 'ship', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'lucB', x: 880, y: 1720, s: 1.1, expr: 'neutral', keys: [{ at: 'ship', expr: 'shocked' }] }],
      sfx: [{ at: 'ship', name: 'boom', gain: -6 }],
    },
    { at: 'Men in metal hats', bg: 'bahama_beach', bgo: { ship: { x: 700, s: .5 } },
      cam: { s0: 1.0, s1: 1.07 },
      back: (t) => rays(540, 700, '#fff6c8', 16, .12, t),
      actors: [
        { id: 'spanA', x: 300, y: 1760, s: 1.3, expr: 'happy', pose: 'point', hands: [[-90, -125], [150, -420]], talk: true, keys: [{ at: 'dead$', talk: false }, { at: 'dead$', expr: 'smug' }] },
        { id: 'spanB', x: 800, y: 1760, s: 1.3, expr: 'happy', pose: 'armsUp', keys: [{ at: 'dead$', expr: 'smug' }] }],
      sfx: [{ at: 'metal', name: 'little_bell', gain: -8 }, { at: 'land of the dead', name: 'sparkle', gain: -6 }],
    },
    { at: 'Your mom is there', bg: 'bahama_beach', bgo: { ship: { x: 780, s: .45 } },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 330, y: 1780, s: 1.3, expr: 'sad', look: 1, keys: [{ at: 'mom', expr: 'shocked' }, { at: 'see her', expr: 'happy' }, { at: 'see her', fx: 'hop', dur: .35, amp: 40 }] },
        { id: 'spanA', x: 850, y: 1780, s: 1.35, expr: 'smug', pose: 'point', hands: [[-90, -125], [-200, -200]], flip: true }],
      front: (t, lt, sh) => {
        const k = Ease.back(clamp((t - sh.R('mom')) / .35));
        if (k <= 0) return '';
        return g(circ(0, 0, 220, '#fff') + `<defs><clipPath id="pdthought"><circle cx="0" cy="0" r="200"/></clipPath></defs>` + g(g(sky([[0, '#ffe7b0'], [1, '#fff6dc']], 'pdth') + rays(0, -50, '#fff', 12, .3, t, 400) + CharSvg({ ...MOM, x: 0, y: 270, s: .75, expr: 'happy', t, pose: 'wave' }), ''), '', 'clip-path="url(#pdthought)"') + circ(0, 0, 200, 'none', 'stroke="#fff" stroke-width="16"') + circ(-150, 250, 34, '#fff') + circ(-200, 320, 20, '#fff'), `translate(560,560) scale(${k})`);
      },
      sfx: [{ at: 'mom', name: 'sparkle', gain: -4 }],
    },
    { at: 'So you run on board', bg: 'bahama_beach', bgo: { huts: false },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => pdCaravel(620, 1060, 1.0, t) + stroke('M220,1300 L520,1000', '#8a5a2b', 22) + stroke('M220,1300 L520,1000', '#6b4423', 6, 'stroke-dasharray="20 30"'),
      actors: [{ id: 'hero', x: 120, y: 1760, s: 1.0, expr: 'happy', pose: 'armsUp',
        keys: [{ at: 0.1, x: 480, y: 1060, s: .55, dur: 1.0, ease: 'in' }, { at: 0.15, fx: 'hop', dur: .3, amp: 40 }, { at: 0.5, fx: 'hop', dur: .3, amp: 40 }, { at: 'shut', opacity: 0, dur: .05 }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('shut')) / .15); return k > 0 ? rect(-200, -200, W + 400, H + 400, '#000', `opacity="${k}"`) : ''; },
      sfx: [{ at: 'run', name: 'whoosh_fast' }, { at: 'shut', name: 'thud', gain: 2 }],
    },
    { at: "It's dark for days", bg: 'hold', bgo: { dark: .25 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'lucA', x: 200, y: 1740, s: 1.1, expr: 'scared', pose: 'pray' },
        { id: 'lucB', x: 880, y: 1740, s: 1.1, expr: 'sad', pose: 'pray' },
        { id: 'hero', x: 540, y: 1800, s: 1.25, expr: 'scared', pose: 'pray', z: 3,
          keys: [{ at: 'door opens', expr: 'shocked' }, { at: 'Mom', expr: 'happy' }, { at: 'yell', pose: 'armsUp' }] }],
      back: (t, lt, sh) => { const k = clamp((t - sh.R('door opens')) / .4); return k > 0 ? rect(340, -200, 400, 320, '#fff7d6', `opacity="${k}"`) + path('M340,120 L740,120 L1080,1700 L0,1700Z', '#fff3c4', `opacity="${.3 * k}"`) + rays(540, 0, '#fff8d8', 14, .12 * k, t, 2000) : ''; },
      overlays: [{ type: 'bubble', at: 'Mom', text: 'MOM!', x: 540, y: 980 }],
      sfx: [{ at: 'door opens', name: 'reveal_hit', gain: -6 }],
    },
    { at: "But it's not your mom", bg: 'colony', bgo: { stall: true }, music: 'mischief', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'buyer', x: 250, y: 1760, s: 1.3, expr: 'smug', pose: 'hold', props: ['coins'] },
        { id: 'hero', x: 560, y: 1640, s: 1.05, expr: 'shocked', z: 3 },
        { id: 'spanB', x: 860, y: 1760, s: 1.3, expr: 'smug', pose: 'hips' }],
      sfx: [{ at: 'market', name: 'boom', gain: -6 }],
    },
    { at: 'A man squeezes your arm', bg: 'colony', bgo: { stall: true },
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [
        { id: 'hero', x: 360, y: 1760, s: 1.3, expr: 'scared', z: 2 },
        { id: 'buyer', x: 790, y: 1780, s: 1.4, expr: 'smug', flip: true, hands: [[-90, -125], [180, -140]], keys: [{ at: 'squeezes', fx: 'tilt', dur: .4, amp: 6 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('Four'); return t > t0 ? pdTag(560, 640, '4 PESOS', .9 * Ease.back(clamp((t - t0) / .3)), -8) : ''; },
      sfx: [{ at: 'squeezes', name: 'squish', gain: -6 }, { at: 'Four', name: 'pop' }],
    },
    { at: 'Then they see you swim', bg: 'sea_split', bgo: { surf: 820, fish: true },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => rect(-200, 700, 760, 70, '#8a5a2b', 'stroke="#4a2a14" stroke-width="6"') + [60, 300, 520].map(x => rect(x, 760, 30, 300, '#6b4423')).join(''),
      actors: [
        { id: 'buyer', x: 160, y: 720, s: .75, expr: 'neutral', z: 0, keys: [{ at: 'swim', expr: 'shocked' }, { at: 'Now you cost', expr: 'happy' }] },
        { id: 'spanA', x: 400, y: 720, s: .75, expr: 'neutral', pose: 'point', z: 0, keys: [{ at: 'swim', expr: 'shocked' }, { at: 'Now you cost', expr: 'happy' }] },
        { id: 'hero', x: -200, y: 1450, s: .95, pose: 'armsUp', rot: 80, expr: 'neutral', noBob: true, z: 3,
          keys: [{ at: 'swim', x: 1300, dur: 1.4, ease: 'inOut' }] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('hundred'), k = clamp((t - t0) / .3);
        return pdTint(820, t, .28) + pdBubbles(t, 600, 1300, 6, 3, 500) + (k > 0 ? pdTag(700, 420, k < .5 ? '4' : '150', 1.0 * (1 + .25 * Math.sin(k * Math.PI)), 6) : '');
      },
      sfx: [{ at: 'swim', name: 'whoosh' }, { at: 'hundred', name: 'ding' }, { at: 'fifty', name: 'pop_hi', gain: -4 }],
    },
    { at: 'Why? Pearls.', bg: 'sunvoid', bgo: { top: '#0e4a6a', bot: '#06182c', sunCol: '#1a86a8' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.1 },
      front: (t, lt, sh) => { const k = Ease.back(clamp((t - sh.R('Pearls')) / .35)); return k > 0 ? pdOyster(540, 1050, 2.4 * k, 1, t, 1.3) : pdOyster(540, 1050, 2.0, 0, t); },
      particles: [{ kind: 'sparkles', n: 22, seed: 4 }],
      sfx: [{ at: 'Pearls', name: 'sparkle' }],
    },
    { at: 'They ship you to Cubagua', bg: 'cubagua',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 420, y: 1760, s: 1.25, expr: 'worried', look: 1 },
        { id: 'boss', x: 800, y: 1760, s: 1.3, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'location', at: 'Cubagua', title: 'CUBAGUA', sub: 'OFF VENEZUELA', y: 170 }],
    },
    { at: 'One rule', bg: 'cubagua',
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'worried', props: ['netbag'], keys: [{ at: 'empty bag', expr: 'scared' }, { at: 'Never', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'poster', at: 'Never', lines: [['NEVER COME UP', 'w'], ['EMPTY', 'r']], sizes: [100, 170], y: 130 }],
    },
    { at: 'You dive from sunrise', bg: 'sea_split', bgo: { surf: 660, dawn: true, sunY: 520, sunX: 200, island: true },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => { const k = clamp(lt / Math.max(.5, sh.R('sunset$') - sh.t0)); return rect(-200, -200, W + 400, 860, '#5a3a78', `opacity="${k * .55}"`) + circ(lerp(200, 900, k), 520 - Math.sin(k * Math.PI) * 300, 100, '#f0703a', `opacity="${k}"`); },
      actors: [{ id: 'hero', x: 540, y: 1600, s: .9, pose: 'armsUp', expr: 'worried', noBob: true, props: ['netbag'],
        keys: [{ at: 0, y: 1000 }, { at: 0.1, y: 1650, dur: .6 }, { at: 0.75, y: 1000, dur: .5 }, { at: 1.3, y: 1650, dur: .6 }, { at: 'sunset', expr: 'sick' }] }],
      front: (t) => pdTint(660, t, .3) + pdBoat(820, 660, .6, t) + pdBubbles(t, 560, 1200, 6, 8, 60),
      sfx: [{ at: 'dive', name: 'whoosh' }, { at: 'sunset', name: 'whoosh', gain: -4 }],
    },
    { at: 'The salt turns your black hair', bg: 'cubagua', bgo: { dusk: true }, capY: 1700,
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'sad', keys: [{ at: 'orange', hairColor: PD_ORANGE }, { at: 'orange', fx: 'squash', dur: .35 }, { at: 'orange', expr: 'shocked' }] }],
      particles: [{ kind: 'sparkles', n: 10, seed: 6 }],
      sfx: [{ at: 'salt', name: 'sparkle', gain: -8 }, { at: 'orange', name: 'pop' }],
    },
    { at: 'Twelve divers', bg: 'sea_split', bgo: { surf: 1250, bed: false, dusk: true, sunY: 700 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      front: (t, lt, sh) => {
        const n = t < sh.R('eight') ? 12 : t < sh.R('three') ? 8 : t < sh.R('just you') ? 3 : 1;
        const seats = [7, 2, 10, 4, 0, 11, 5, 8, 1, 9, 3, 6];   // order in which seats empty
        let s = '';
        for (let i = 0; i < 12; i++) { const keep = seats.indexOf(i) >= 12 - n || (n === 1 && i === 6); if (!keep) continue; s += miniDiver(110 + i * 78, 1260 - (i % 2) * 30, .42, i); }
        return s + pdTint(1250, t, .3) + pdBoat(540, 1250, 1.55, t);
      },
      overlays: [
        { type: 'label', at: 'Twelve', until: 'Then eight', text: '12', size: 200, y: 260 },
        { type: 'label', at: 'Then eight', until: 'Then three', text: '8', size: 200, y: 260 },
        { type: 'label', at: 'Then three', until: 'just you', text: '3', size: 200, y: 260 },
        { type: 'label', at: 'just you', text: '1', size: 200, y: 260 }],
      sfx: [{ at: 'eight', name: 'thud', gain: -6 }, { at: 'three', name: 'thud', gain: -4 }, { at: 'just you', name: 'sad', gain: -4 }],
    },
    { at: 'One day, you open a shell', bg: 'sea_split', bgo: { surf: -200, fish: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      actors: [{ id: 'hero', ...HERO_ORANGE, x: 300, y: 1680, s: 1.15, pose: 'hold', expr: 'worried', noBob: true, keys: [{ at: 'biggest', expr: 'shocked' }, { at: 'biggest', fx: 'hop', dur: .35, amp: 30 }] }],
      front: (t, lt, sh) => { const k = Ease.out(clamp((t - sh.R('open')) / .5)); const p = clamp((t - sh.R('biggest')) / .4); return pdOyster(720, 1640, 1.3, k, t, .6 + p * .9) + pdTint(-200, t, .18) + (p > 0 ? rays(720, 1600, '#fff6c8', 14, .12 * p, t, 900) : ''); },
      particles: [{ kind: 'sparkles', n: 12, seed: 3 }],
      sfx: [{ at: 'open', name: 'pop' }, { at: 'biggest', name: 'sparkle' }],
    },
    { at: 'You ask, now can I go home', bg: 'sea_split', bgo: { surf: 1200, bed: false, sunY: 420 }, capY: 1820,
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [
        { id: 'boss', x: 820, y: 1240, s: 1.25, expr: 'neutral', z: 0 },
        { id: 'hero', ...HERO_ORANGE, x: 230, y: 1640, s: 1.0, pose: 'armsUp', props: ['pearl'], pearlR: 34, hands: [[-90, -170], [150, -330]], expr: 'happy', noBob: true, z: 2 }],
      front: (t) => pdBoat(860, 1220, 1.1, t) + pdTint(1200, t, .3),
      overlays: [{ type: 'bubble', at: 'now can', text: 'NOW CAN I<br>GO HOME?', x: 300, y: 700 }],
    },
    { at: 'He pockets it', bg: 'sea_split', bgo: { surf: 1500, bed: false, sunY: 400 },
      cam: { s0: 1.2, s1: 1.25, oy: 1000 },
      actors: [{ id: 'boss', x: 540, y: 1540, s: 1.45, expr: 'smug', props: ['pearl'], pearlR: 30, pose: 'hold',
        keys: [{ at: 'pockets', props: [], hands: [[-90, -125], [60, -170]] }, { at: 'again', pose: 'point', hands: [[-90, -125], [170, -40]], expr: 'angry' }, { at: 'again', fx: 'nod', dur: .5 }] }],
      front: (t) => pdTint(1500, t, .3) + pdBoat(540, 1520, 1.4, t),
      overlays: [{ type: 'bubble', at: 'again', text: 'AGAIN.', x: 540, y: 600 }],
      sfx: [{ at: 'pockets', name: 'pop' }, { at: 'again', name: 'thud' }],
    },
    { at: 'You go back down', bg: 'sea_split', bgo: { surf: -200, deep: 1 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.12 },
      actors: [{ id: 'hero', ...HERO_ORANGE, x: 540, y: 1200, s: 1.1, pose: 'armsUp', expr: 'sad', noBob: true,
        keys: [{ at: 0.1, y: 1650, dur: 1.4, ease: 'out' }, { at: 'Something big', expr: 'scared', lookY: -1 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('Something big'); const q = clamp((t - t0) / 2.0); return pdTint(-200, t, .25) + (t > t0 ? pdShark(lerp(1700, -700, q), 520, 1.3, t) + rect(-200, -200, W + 400, H + 400, '#000', `opacity="${.25 * Math.sin(q * Math.PI)}"`) : '') + pdBubbles(t, 540, 1100, 4, 2, 40); },
      sfx: [{ at: 'Something big', name: 'riser', gain: -8 }],
    },
    { at: 'Then, you see your mom', bg: 'sea_split', bgo: { surf: -200, bed: false }, music: 'wonder', trans: 'fade', transDur: .6,
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => rays(540, 300, '#fff6dc', 18, .2, t) + circ(540, 600, 520, '#fff6dc', 'opacity=".25"'),
      actors: [
        { id: 'mom', x: 640, y: 1500, s: 1.25, expr: 'serene', pose: 'wave', opacity: 0, noBob: true, keys: [{ at: 'mom', opacity: 1, dur: .8 }] },
        { id: 'hero', ...HERO_ORANGE, x: 360, y: 1700, s: 1.05, expr: 'serene', pose: 'armsUp', noBob: true }],
      front: (t) => pdTint(-200, t, .12),
      particles: [{ kind: 'sparkles', n: 18, seed: 11 }],
      sfx: [{ at: 'mom', name: 'sparkle', gain: -6 }],
    },
    { at: 'The man in the boat sighs', bg: 'sea_split', bgo: { surf: 1500, bed: false, dusk: true, sunY: 760 }, music: 'mischief',
      cam: { s0: 1.15, s1: 1.2, oy: 1000 },
      actors: [{ id: 'boss', x: 540, y: 1540, s: 1.45, expr: 'neutral', keys: [{ at: 'sighs', expr: 'sleep' }, { at: 'There goes', expr: 'smug' }] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('There goes'), k = Ease.back(clamp((t - t0) / .3)), x = clamp((t - sh.R('pesos')) / .25);
        return pdTint(1500, t, .3) + pdBoat(540, 1520, 1.4, t) + (k > 0 ? pdTag(560, 560, '150', k, -6) + (x > 0 ? stroke('M420,470 L700,660 M700,470 L420,660', '#e8253a', 26, `opacity="${x}"`) : '') : '');
      },
      sfx: [{ at: 'sighs', name: 'whoosh', gain: -10 }, { at: 'pesos', name: 'slash', gain: -4 }],
    },

    // ---------------- AFTERMATH ----------------
    { at: 'Within twenty years', bg: 'bahama_beach', bgo: { empty: true, dusk: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => pdNecklace(540, 1640, 1.2),
      overlays: [{ type: 'label', at: 'twenty', text: '20 YEARS LATER', size: 110, y: 200 }],
      sfx: [{ at: 'gone', name: 'sad', gain: -6 }],
    },
    { at: 'The pearls go to Spain', bg: 'sunvoid', bgo: { top: '#5a3a78', bot: '#2a1a40', sunCol: '#e8664a' },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => pdCaravel(lerp(560, 900, clamp(lt / 2.5)), 1250, .8, t) + [[-60, 0], [0, -30], [60, 0], [30, 30], [-30, 30]].map(([x, y]) => pdPearl(lerp(560, 900, clamp(lt / 2.5)) + x - 120, 900 + y, 22, t, .6)).join(''),
      particles: [{ kind: 'sparkles', n: 16, seed: 9 }],
      sfx: [{ at: 'Spain', name: 'sparkle', gain: -6 }],
    },
    { at: 'And their pearl town', bg: 'cubagua', bgo: { ruins: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.08 },
      overlays: [{ type: 'location', at: 'still there', title: 'NUEVA CADIZ', sub: 'TODAY', y: 170 }],
      sfx: [{ at: 'ruins', name: 'thud', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'bahama_beach', bgo: { dusk: true, empty: true },
      cam: { s0: 1.0, s1: 1.2, oy: 1500 },
      back: (t) => pdNecklace(540, 1640, 1.2),
    },
    { at: 'Just look up', bg: 'bahama_beach', bgo: { huts: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1000 },
      back: (t, lt, sh) => { const t0 = sh.R('people$+0.2'); const k = clamp((t - t0) / .9); return t > t0 ? pdCaravel(560 + (1 - Ease.out(k)) * 900, 980, .5, t) : ''; },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.25, expr: 'happy', skirt: '#e0a92e', hair: 'short', skin: '#9c6640',
        keys: [{ at: 'people$+0.35', expr: 'shocked' }, { at: 'people$+0.35', look: 1 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'LUCAYAN PEOPLE', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'people$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
