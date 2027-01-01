// THE GONG FARMER (gong_farmer) — storyboard.
// Tudor London "gong farmers" (gongfermors, later "nightmen") emptied privy cesspits ("gong" = human waste) by hand.
// By city rule they could only work at night and were kept off the streets by day. One man worked down in the pit,
// others hauled the tubs up and carted the waste out past the city walls (to laystalls / the river). The work paid
// well (often quoted as about three times a labourer's wage) but they were shunned, and the fumes (suffocation) and
// drowning were real dangers. In 1326 "Richard the Raker" fell through the rotten boards of a privy and drowned in it.
// Henry VIII's Hampton Court had the "Great House of Easement", a 28-seat communal toilet, whose drains were scoured
// by "gong scourers". Today archaeologists excavate Tudor cesspits as rich finds of everyday objects.
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART (Tudor London)
// =====================================================================
const GF = {
  timber: '#3a2618', timberL: '#5a3a22', plaster: '#eadfc4', plasterD: '#c9b994',
  mud: '#6a5234', mudD: '#4a3822', gong: '#87601c', gongD: '#4e3410', gongL: '#b08a3a', scum: '#9aa02c',
  brick: '#9a4a36', brickD: '#5a2618', stone: '#8e8a80', stoneD: '#5a564e',
  wood: '#7a4e2a', woodD: '#4a2c14', woodL: '#a8743e', stink: '#a6c93a',
};
const GTXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
let _gfId = 0;
function gfBricks(x, y, w, h, col, o = {}) {
  const id = 'gfb' + (_gfId++), bw = o.bw || 64, bh = o.bh || 28, m = o.mortar || shade(col, -.4);
  return `<defs><pattern id="${id}" width="${bw}" height="${bh * 2}" patternUnits="userSpaceOnUse" x="${o.px ?? x}" y="${o.py ?? y}"><rect width="${bw}" height="${bh * 2}" fill="${col}"/>`
    + `<rect x="3" y="3" width="${bw / 2 - 6}" height="${bh - 8}" fill="${shade(col, .07)}" opacity=".5"/><rect x="${bw / 2 + 3}" y="${bh + 3}" width="${bw / 2 - 6}" height="${bh - 8}" fill="${shade(col, -.06)}" opacity=".5"/>`
    + `<path d="M0,${bh} L${bw},${bh} M0,${bh * 2} L${bw},${bh * 2} M${bw / 2},0 L${bw / 2},${bh} M0,${bh} L0,${bh * 2} M${bw},${bh} L${bw},${bh * 2}" stroke="${m}" stroke-width="${o.mw || 4}" opacity="${o.mo ?? .75}"/></pattern></defs>`
    + rect(x, y, w, h, `url(#${id})`);
}
function gfVig(op = .55) { const id = 'gfv' + (_gfId++); return rgrad(id, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${op})`]]) + rect(-200, -200, W + 400, H + 400, `url(#${id})`); }
function gfNight(op = .35) { return rect(-200, -200, W + 400, H + 400, '#0a0c24', `opacity="${op}"`); }

// the liquid: opaque, wavy-topped, with bubbles, lumps and scum. Drawn IN FRONT of actors so they sink into it.
function gong(level, t, o = {}) {
  const x0 = o.x0 ?? -220, w = o.w ?? W + 440, col = o.col || GF.gong, n = 26, amp = o.amp ?? 9;
  const yy = x => level + Math.sin(x * .018 + t * 2.1) * amp + Math.sin(x * .041 - t * 1.3) * amp * .4;
  let d = `M${x0},${yy(x0)}`;
  for (let i = 1; i <= n; i++) { const x = x0 + w * i / n; d += ` L${x.toFixed(1)},${yy(x).toFixed(1)}`; }
  let top = d;
  d += ` L${x0 + w},${o.bot ?? H + 400} L${x0},${o.bot ?? H + 400}Z`;
  let s = path(d, col) + stroke(top, GF.gongD, 8) + g(stroke(top, GF.gongL, 10, 'opacity=".55"'), 'translate(0,16)');
  const R = rng(o.seed || 5);
  for (let i = 0; i < (o.lumps ?? 7); i++) { const x = x0 + 60 + ((R() * w + t * 18 * (R() - .3)) % (w - 120)); s += ell(x, yy(x) + 10, 26 + R() * 20, 11, i % 3 ? GF.gongD : GF.scum, 'opacity=".85"'); }
  for (let i = 0; i < (o.bubbles ?? 6); i++) {
    const x = (o.cx ?? x0 + w / 2) + (R() - .5) * (o.spread ?? w * .8), ph = R(), q = ((t * (.5 + R() * .5) + ph) % 1);
    if (q < .8) s += circ(x, yy(x) - 6 * q, 8 + 22 * q, shade(col, .12), `stroke="${GF.gongD}" stroke-width="4" opacity="${.95}"`);
    else { const k = (q - .8) / .2; for (let j = 0; j < 4; j++) s += circ(x + Math.cos(j * 1.6) * 40 * k, yy(x) - 20 - 30 * k + j * 4, 6 * (1 - k), GF.gongL); }
  }
  for (let i = 0; i < (o.scum ?? 3); i++) { const x = x0 + R() * w; s += ell(x, yy(x) + 30, 70 + R() * 50, 14, GF.scum, 'opacity=".45"'); }
  return s;
}
function stink(x, y, s = 1, t = 0, op = 1, col = GF.stink) { // rising wavy stink lines
  let o = '';
  for (let i = 0; i < 3; i++) {
    const q = ((t * .55 + i / 3) % 1), xx = (i - 1) * 70;
    o += stroke(`M${xx},0 Q${xx + 26},-40 ${xx},-80 Q${xx - 26},-120 ${xx},-160`, col, 14, `opacity="${op * Math.sin(q * Math.PI)}" transform="translate(0,${-q * 120})"`);
  }
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function stinkCloud(x, y, s = 1, t = 0, k = 1) {
  if (k <= 0) return ''; let o = ''; const R = rng(9);
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + t * .5; o += circ(Math.cos(a) * 190 * k + (R() - .5) * 60, Math.sin(a) * 110 * k, (80 + 24 * Math.sin(t * 3 + i)) * k, i % 2 ? '#9cbf3a' : '#7f9e2a', `opacity="${.45}"`); }
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function gfFlame(x, y, s = 1, t = 0) {
  const f = 1 + Math.sin(t * 13) * .12 + Math.sin(t * 7.7) * .08;
  return g(circ(0, -10, 90, '#ffd36b', 'opacity=".16"') + path(`M0,${-56 * f} Q22,-18 14,0 Q0,12 -14,0 Q-22,-18 0,${-56 * f}Z`, '#ff9a2a', 'stroke="#b8541a" stroke-width="4"') + path(`M0,${-34 * f} Q10,-10 6,0 Q0,6 -6,0 Q-10,-10 0,${-34 * f}Z`, '#ffe27a'), `translate(${x},${y}) scale(${s})`);
}
function candleSvg(t, out = 0) { // candle in a tin holder, origin = hand
  let s = ell(0, 20, 46, 12, '#8a8a80', 'stroke="#4a4a44" stroke-width="4"') + rect(-16, -60, 32, 80, '#f1e6c8', 'stroke="#a8986a" stroke-width="4"') + stroke('M0,-60 L0,-72', '#2a2420', 4);
  if (out < 1) s += g(gfFlame(0, -70, 1, t), '', `opacity="${1 - out}"`);
  if (out > 0) for (let i = 0; i < 3; i++) { const q = ((t * .6 + i / 3) % 1); s += circ(Math.sin(t * 3 + i) * 14 * q, -80 - q * 140, 8 + q * 16, '#8a8a8a', `opacity="${.6 * (1 - q) * out}"`); }
  return s;
}
function tudorHouse(x, y, s = 1, o = {}) { // jettied timber-framed house, origin = ground centre
  const T = GF.timber, P = o.col || GF.plaster, lit = o.lit;
  const win = (wx, wy, ww, wh, on) => { let h = rect(wx, wy, ww, wh, on ? '#ffcf5a' : '#4a5462', `stroke="${T}" stroke-width="8"`); for (let i = -3; i < 6; i++) h += stroke(`M${wx + i * 24},${wy} L${wx + i * 24 + wh * .6},${wy + wh}`, on ? '#c89a2a' : '#2a323c', 3, `clip-path="none" opacity=".8"`); return h; };
  let h = '';
  // gable + roof
  h += path('M-200,-600 L0,-880 L200,-600Z', P, `stroke="${T}" stroke-width="10"`) + stroke('M0,-860 L0,-600 M-100,-740 L100,-740', T, 12) + stroke('M-226,-582 L0,-900 L226,-582', o.roof || '#5a3a2e', 26);
  h += win(-50, -720, 100, 90, lit && o.seed % 2);
  // upper storey (jetty)
  h += rect(-190, -600, 380, 290, P, `stroke="${T}" stroke-width="10"`);
  h += stroke('M-190,-600 L-190,-310 M-95,-600 L-95,-310 M95,-600 L95,-310 M190,-600 L190,-310 M-190,-460 L190,-460 M-190,-600 L-95,-460 M190,-600 L95,-460', T, 12);
  h += win(-70, -560, 140, 90, lit);
  h += rect(-205, -318, 410, 28, T);
  // ground storey
  h += rect(-165, -290, 330, 290, shade(P, -.05), `stroke="${T}" stroke-width="10"`);
  h += stroke('M-165,-290 L-165,0 M165,-290 L165,0 M-165,-150 L-80,-150 M-165,-290 L-80,-150', T, 12);
  h += path('M-60,0 L-60,-170 Q-5,-230 50,-170 L50,0Z', o.door || '#5a3a22', `stroke="${T}" stroke-width="8"`) + circ(30, -80, 7, '#c9a227');
  h += win(80, -240, 70, 80, lit && (o.seed || 0) % 3 === 0);
  if (o.sign) { // hanging shop sign
    h += stroke('M165,-270 L280,-270', T, 10) + stroke('M210,-270 L210,-240 M260,-270 L260,-240', '#2a2a2a', 4) + rect(190, -240, 92, 80, '#e8d8a8', `stroke="${T}" stroke-width="6"`);
    if (o.sign === 'bread') h += ell(236, -198, 34, 20, '#c98a3a', 'stroke="#7a4a1a" stroke-width="4"') + stroke('M218,-206 L226,-192 M236,-210 L244,-194 M252,-206 L258,-194', '#7a4a1a', 3);
    if (o.sign === 'ale') h += rect(218, -226, 38, 52, '#c98a3a', 'stroke="#7a4a1a" stroke-width="4"') + path('M256,-216 Q276,-206 256,-190', 'none', 'stroke="#7a4a1a" stroke-width="5"') + ell(237, -226, 22, 8, '#fff6e2');
  }
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function oldStPauls(x, y, s = 1, col = '#8a8070') { // pre-1561 St Paul's with its tall spire
  let h = rect(-420, -200, 840, 200, col) + path('M-420,-200 L-420,-260 L420,-260 L420,-200Z', shade(col, -.08));
  for (let i = -6; i <= 6; i++) h += path(`M${i * 60 - 14},-60 L${i * 60 - 14},-140 Q${i * 60},-166 ${i * 60 + 14},-140 L${i * 60 + 14},-60Z`, shade(col, -.2));
  h += rect(-90, -480, 180, 280, col) + path('M-90,-480 L-60,-520 L60,-520 L90,-480Z', col) + path('M-56,-520 L0,-1050 L56,-520Z', col) + stroke('M0,-1050 L0,-1100 M-16,-1080 L16,-1080', col, 8);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function gableRow(y, col, seed = 3) {
  const R = rng(seed); let h = '', x = -220;
  while (x < W + 220) { const w = 110 + R() * 120, top = y - 120 - R() * 160; h += path(`M${x},${y} L${x},${top + 60} L${x + w / 2},${top - 20} L${x + w},${top + 60} L${x + w},${y}Z`, col); if (R() > .5) h += rect(x + w * .7, top - 20, 24, 70, col); x += w - 6; }
  return h + rect(-220, y - 2, W + 440, 800, col);
}
function street(o, t) { // muddy Tudor street with an open gutter ("kennel") of sewage down the middle
  let s = rect(-200, 1470, W + 400, 700, GF.mud) + stroke('M-200,1470 L1300,1470', GF.mudD, 8);
  const R = rng(4); for (let i = 0; i < 26; i++) s += ell(R() * W, 1520 + R() * 400, 40 + R() * 50, 10 + R() * 8, shade(GF.mud, (R() - .5) * .3), 'opacity=".8"');
  s += path('M-200,1700 Q540,1660 1300,1700 L1300,1760 Q540,1720 -200,1760Z', GF.gong) + stroke('M-200,1700 Q540,1660 1300,1700', GF.gongD, 5);
  for (let i = 0; i < 6; i++) { const x = ((i * 220 + t * 40) % 1500) - 200; s += ell(x, 1720, 24, 7, GF.gongD); }
  return s;
}
function wallWithGate(y, o = {}) { // London Wall with an arched gate
  const col = o.col || '#7a766c'; let s = '';
  s += rect(-200, y - 520, W + 400, 520, col, `stroke="${shade(col, -.35)}" stroke-width="8"`);
  for (let i = 0; i < 40; i++) { const R = rng(i + 3); s += rect(-200 + (i % 10) * 160 + (Math.floor(i / 10) % 2) * 80, y - 500 + Math.floor(i / 10) * 120, 140, 100, shade(col, (R() - .5) * .15), `stroke="${shade(col, -.3)}" stroke-width="4"`); }
  for (let i = 0; i < 12; i++) s += rect(-200 + i * 130, y - 590, 80, 80, col, `stroke="${shade(col, -.35)}" stroke-width="6"`);
  s += rect(300, y - 760, 480, 760, shade(col, .05), `stroke="${shade(col, -.35)}" stroke-width="8"`);
  for (let i = 0; i < 4; i++) s += rect(300 + i * 130, y - 830, 90, 80, shade(col, .05), `stroke="${shade(col, -.35)}" stroke-width="6"`);
  s += path(`M400,${y} L400,${y - 330} Q540,${y - 470} 680,${y - 330} L680,${y}Z`, o.through || '#1a1c2e', `stroke="${shade(col, -.4)}" stroke-width="10"`);
  return s;
}
function dungHeap(x, y, s = 1, t = 0) {
  let h = path('M-260,0 Q-200,-150 -60,-200 Q40,-250 120,-180 Q250,-120 270,0Z', GF.gong, `stroke="${GF.gongD}" stroke-width="8"`) + ell(-60, -140, 60, 20, GF.gongL, 'opacity=".6"') + ell(100, -90, 50, 14, GF.scum, 'opacity=".6"');
  return g(h + stink(0, -220, 1.2, t, .8), `translate(${x},${y}) scale(${s})`);
}

// ---------- backgrounds ----------
function gfSky(tm) {
  if (tm === 'night') return sky([[0, '#0c0f24'], [.6, '#1e2442'], [1, '#2e2e46']]);
  if (tm === 'dawn') return sky([[0, '#3a2c4a'], [.6, '#b0705a'], [1, '#e8a870']]);
  if (tm === 'modern') return sky([[0, '#6ab0e8'], [1, '#d6ecf6']]);
  return sky([[0, '#a8b0a8'], [.6, '#d0ccb0'], [1, '#e8dfc0']]); // hazy, smoky Tudor day
}
BG.tudor_street = (t, o = {}) => {
  const tm = o.time || 'day', n = tm === 'night', px = o.px || 0;
  let s = gfSky(tm);
  if (n) { const R = rng(3); for (let i = 0; i < 30; i++) s += circ(R() * W, R() * 800, 2 + R() * 3, '#fff8d8', `opacity="${.4 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); s += moon(820, 300, 70); }
  else s += circ(780, 330, 90, '#f4e6b8', 'opacity=".8"');
  s += oldStPauls(300 + px * .15, 1000, .8, n ? '#242640' : '#9a9280');
  s += gableRow(1120, n ? '#1c1e34' : '#8a8270', 7);
  const houses = [[-30, '#eadfc4', '#5a3a2e'], [350, '#e6d2a8', '#4a3a3a'], [730, '#efe4cc', '#5a3a2e'], [1110, '#e0d0b0', '#4a3a3a']];
  houses.forEach(([hx, c, r], i) => { s += tudorHouse(hx + px * .3, 1480, 1.0, { col: n ? shade(c, -.45) : c, roof: r, lit: n && i % 2 === 0, seed: i + 1, sign: o.sign && i === (o.signAt ?? 1) ? o.sign : null }); });
  s += street(o, t);
  if (n) s += gfNight(.3);
  return s;
};
BG.privy_room = (t, o = {}) => { // plank-walled privy closet; o.open = floorboards ripped up
  let s = rect(-200, -200, W + 400, H + 400, '#7a5a3a');
  for (let i = 0; i < 16; i++) s += stroke(`M${-200 + i * 100},-200 L${-200 + i * 100},1460`, '#5a3e24', 6);
  const R = rng(5); for (let i = 0; i < 20; i++) s += ell(R() * W, R() * 1400, 6, 12, '#4a3018', 'opacity=".6"');
  s += rect(-200, 1440, W + 400, 700, '#6a4a2a') + stroke('M-200,1440 L1300,1440', '#3a2414', 10);
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1480 + i * 60} L1300,${1480 + i * 60}`, '#4a3018', 5);
  if (o.open) {
    s += path('M280,1520 L800,1520 L860,1800 L220,1800Z', '#140c06', 'stroke="#3a2414" stroke-width="10"') + ell(540, 1700, 240, 40, GF.gongD, 'opacity=".8"') + ell(500, 1690, 80, 10, GF.gongL, 'opacity=".5"');
    s += g(rect(-180, -20, 360, 44, '#8a6238', 'stroke="#3a2414" stroke-width="6"'), 'translate(150,1860) rotate(-14)') + g(rect(-180, -20, 360, 44, '#8a6238', 'stroke="#3a2414" stroke-width="6"'), 'translate(950,1840) rotate(18)');
  }
  s += rect(780, 500, 160, 180, '#2a3a4a', 'stroke="#3a2414" stroke-width="14"') + stroke('M860,500 L860,680 M780,590 L940,590', '#3a2414', 8);
  if (o.moon) s += circ(900, 540, 26, '#f7f1d0');
  if (o.candle) s += rect(120, 880, 90, 20, '#3a2414') + g(candleSvg(t), 'translate(165,860) scale(1.1)') + circ(165, 800, 320, '#ffcf6a', 'opacity=".12"');
  if (o.night) s += gfNight(.35);
  return s + gfVig(.55);
};
function privyBench(x, y, s = 1, o = {}) { // front of a wooden privy seat (drawn in front of a sitter), origin = top front centre
  let h = rect(-260, 0, 520, 300, '#8a6238', `stroke="${GF.woodD}" stroke-width="8"`) + rect(-280, -26, 560, 40, '#a8743e', `stroke="${GF.woodD}" stroke-width="8"`);
  for (let i = 1; i < 5; i++) h += stroke(`M${-260 + i * 104},0 L${-260 + i * 104},300`, GF.woodD, 4, 'opacity=".6"');
  if (o.broken) h = path('M-280,-26 L-40,-26 L-10,40 L-60,300 L-260,300Z', '#8a6238', `stroke="${GF.woodD}" stroke-width="8"`) + path('M280,-26 L60,-26 L20,60 L80,300 L260,300Z', '#8a6238', `stroke="${GF.woodD}" stroke-width="8"`);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
BG.privy_cut = (t, o = {}) => { // cross-section: privy room above, the pit in the ground below
  const gy = o.gy ?? 900, px = 540;
  let s = rect(-200, -200, W + 400, gy + 200, '#7a5a3a');
  for (let i = 0; i < 16; i++) s += stroke(`M${-200 + i * 100},-200 L${-200 + i * 100},${gy}`, '#5a3e24', 6);
  s += rect(700, 200, 150, 170, '#2a3a4a', 'stroke="#3a2414" stroke-width="12"');
  // soil
  s += rect(-200, gy, W + 400, H, '#5a4026') + rect(-200, gy, W + 400, 40, '#3a2414');
  const R = rng(6); for (let i = 0; i < 40; i++) s += ell(R() * W, gy + 80 + R() * 1000, 14 + R() * 24, 9 + R() * 10, i % 3 ? '#6e5234' : '#8a8274', 'opacity=".9"');
  // shaft (brick-lined)
  s += gfBricks(px - 230, gy + 40, 460, 1100, '#6a3a2a', { bw: 60, bh: 26 }) + rect(px - 190, gy + 40, 380, 1100, '#1a100a');
  s += rect(px - 230, gy + 40, 40, 1100, '#000', 'opacity=".25"') + rect(px + 190, gy + 40, 40, 1100, '#000', 'opacity=".25"');
  if (o.night) s += gfNight(.35);
  return s + gfVig(.5);
};
BG.cesspit = (t, o = {}) => { // inside the pit, looking at the brick wall; light from the hole above
  let s = gfBricks(-200, -200, W + 400, H + 400, '#3e3834', { bw: 90, bh: 36, mortar: '#1a1614' });
  s += grad('gfPitShade', [[0, 'rgba(0,0,0,.15)'], [.5, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,.75)']]) + rect(-200, -200, W + 400, H + 400, 'url(#gfPitShade)');
  const hx = o.holeX ?? 540, hy = o.holeY ?? -40;
  if (o.hole !== false) s += rect(hx - 230, hy - 200, 460, 300, o.holeCol || '#2a2a48') + (o.moon ? moon(hx + 100, hy - 40, 40) : '') + rect(hx - 250, hy + 90, 500, 30, GF.woodD) + path(`M${hx - 230},${hy + 120} L${hx + 230},${hy + 120} L${hx + 420},${H} L${hx - 420},${H}Z`, '#ffe6a0', `opacity="${o.beam ?? .07}"`);
  const R = rng(3); for (let i = 0; i < 14; i++) { const x = R() * W, y = 200 + R() * 1200; s += path(`M${x},${y} q6,40 0,${60 + R() * 60}`, 'none', `stroke="${GF.gongD}" stroke-width="10" opacity=".7"`); }
  for (let i = 0; i < 4; i++) { const q = ((t * .8 + i / 4) % 1), x = 120 + i * 260; s += circ(x, 300 + q * 900, 8, '#5a4420', `opacity="${1 - q}"`); }
  if (o.glow) s += circ(o.glowX ?? 700, o.glowY ?? 900, 520, '#ffcf6a', `opacity="${o.glow}"`);
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#000', `opacity="${o.dark}"`);
  return s + gfVig(.6);
};
BG.pit_top = (t, o = {}) => { // looking DOWN into the hole from the privy floor
  let s = rect(-200, -200, W + 400, H + 400, '#6a4a2a');
  for (let i = 0; i < 24; i++) s += stroke(`M-200,${-200 + i * 100} L1300,${-200 + i * 100}`, '#4a3018', 6);
  s += path('M240,520 L840,520 L900,1400 L180,1400Z', '#4a2e22', 'stroke="#2a1810" stroke-width="14"') + path('M300,600 L780,600 L820,1320 L260,1320Z', '#0c0604');
  if (!o.empty) s += ell(540, 1100, 200, 90, o.liquid || GF.gongD) + ell(500, 1080, 80, 20, GF.gongL, 'opacity=".5"');
  if (o.bubbles) for (let i = 0; i < 3; i++) { const q = ((t * .7 + i / 3) % 1); s += circ(480 + i * 50, 1100, 8 + 24 * q, GF.gongL, `opacity="${1 - q}"`); }
  if (o.candle) s += circ(540, 600, 700, '#ffcf6a', 'opacity=".1"');
  return s + gfVig(.6);
};
BG.city_wall = (t, o = {}) => {
  let s = gfSky('night'); const R = rng(8); for (let i = 0; i < 30; i++) s += circ(R() * W, R() * 700, 2 + R() * 3, '#fff8d8', `opacity="${.4 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += moon(200, 280, 70);
  s += wallWithGate(1440, { col: '#5a5850', through: '#1e2436' });
  s += g(dungHeap(0, 0, .45, t), 'translate(540,1430)');
  s += rect(430, 720, 20, 80, '#3a2414') + gfFlame(440, 720, 1.2, t) + rect(630, 720, 20, 80, '#3a2414') + gfFlame(640, 720, 1.2, t);
  s += rect(-200, 1440, W + 400, 700, GF.mud);
  s += path('M400,1440 L680,1440 L900,1920 L180,1920Z', shade(GF.mud, .1));
  for (let i = 0; i < 10; i++) { const y = 1480 + i * 48; s += ell(500 + i * 10 + Math.sin(i) * 30, y, 14, 6, GF.gongD, 'opacity=".9"'); }
  return s + gfNight(.15) + gfVig(.5);
};
BG.hovel = (t, o = {}) => { // one-room home: wattle walls, straw, a tub
  let s = rect(-200, -200, W + 400, H + 400, '#8a7050');
  const R = rng(4); for (let i = 0; i < 60; i++) s += ell(R() * W, R() * 1500, 50 + R() * 40, 8, '#6e5838', 'opacity=".6"');
  s += stroke('M-200,300 L1300,300 M-200,900 L1300,900', GF.timber, 22) + stroke('M150,-200 L150,1500 M900,-200 L900,1500', GF.timber, 26);
  s += rect(640, 440, 180, 180, o.night ? '#1e2442' : '#b8c8c8', `stroke="${GF.timber}" stroke-width="12"`) + stroke('M730,440 L730,620', GF.timber, 8);
  s += rect(-200, 1480, W + 400, 700, '#5a4630');
  for (let i = 0; i < 18; i++) { const x = R() * W; s += stroke(`M${x},${1500 + R() * 300} l${(R() - .5) * 60},-20`, '#c9a043', 5); }
  s += path('M-100,1500 Q-80,1400 40,1390 L300,1390 Q360,1420 340,1500Z', '#c9a043', 'stroke="#8a6a22" stroke-width="6"');
  if (o.night) s += gfNight(.4) + circ(540, 1200, 500, '#ffcf6a', 'opacity=".08"');
  return s + gfVig(.6);
};
BG.palace = (t, o = {}) => { // Hampton Court-style red-brick Tudor gatehouse
  let s = gfSky(o.time || 'day'); s += cloud(200, 300, 1, '#f1ece1') + cloud(880, 420, .8, '#f1ece1');
  const B = '#a0483a', D = '#5a2218';
  const diaper = (x, y, w, h) => { let h2 = gfBricks(x, y, w, h, B, { bw: 40, bh: 16, mw: 2, mo: .5 }); const R = rng(x | 0); for (let r = 0; r < h / 90; r++) for (let c = 0; c < w / 90; c++) if ((r + c) % 2 === 0) h2 += path(`M${x + 45 + c * 90},${y + 20 + r * 90} l26,34 l-26,34 l-26,-34Z`, 'none', `stroke="#3a1a2a" stroke-width="8" opacity=".55"`); return h2; };
  s += diaper(-200, 820, W + 400, 700) + rect(-200, 820, W + 400, 700, 'none', `stroke="${D}" stroke-width="8"`);
  for (let i = 0; i < 14; i++) s += rect(-200 + i * 110, 770, 70, 60, B, `stroke="${D}" stroke-width="5"`);
  s += diaper(330, 560, 420, 960) + rect(330, 560, 420, 960, 'none', `stroke="${D}" stroke-width="8"`);
  for (const tx of [300, 780]) { s += diaper(tx - 70, 400, 140, 1120) + rect(tx - 70, 400, 140, 1120, 'none', `stroke="${D}" stroke-width="8"`) + path(`M${tx - 80},400 Q${tx - 80},330 ${tx},280 Q${tx + 80},330 ${tx + 80},400Z`, '#5a6270', `stroke="#2e343e" stroke-width="6"`) + stroke(`M${tx},280 L${tx},220`, '#c9a227', 8) + circ(tx, 212, 14, '#c9a227'); }
  for (const cx of [60, 160, 920, 1020]) { s += rect(cx - 22, 600, 44, 220, B, `stroke="${D}" stroke-width="5"`); for (let k = 0; k < 6; k++) s += stroke(`M${cx - 20},${610 + k * 36} L${cx + 20},${640 + k * 36}`, D, 5, 'opacity=".7"'); s += rect(cx - 30, 590, 60, 20, D); }
  s += rect(430, 700, 220, 160, '#e8e0c8', `stroke="#8a806e" stroke-width="8"`) + stroke('M485,700 L485,860 M540,700 L540,860 M595,700 L595,860 M430,780 L650,780', '#8a806e', 6);
  s += path('M440,1520 L440,1130 Q540,1020 640,1130 L640,1520Z', '#2a1a12', `stroke="#e0d8c0" stroke-width="12"`);
  s += rect(-200, 1520, W + 400, 700, '#6a9a4a') + path('M420,1520 L660,1520 L860,1920 L220,1920Z', '#c8b890');
  if (o.time === 'night') s += gfNight(.4);
  return s;
};
BG.easement = (t, o = {}) => { // the "Great House of Easement": a long communal bench of seats
  let s = gfBricks(-200, -200, W + 400, 1500, '#8a4a38', { bw: 70, bh: 28 }) + rect(-200, -200, W + 400, 1500, '#000', 'opacity=".15"');
  for (let i = 0; i < 3; i++) s += rect(80 + i * 360, 240, 180, 260, '#c8d8e0', 'stroke="#3a2414" stroke-width="12"') + stroke(`M${170 + i * 360},240 L${170 + i * 360},500`, '#3a2414', 6);
  s += rect(-200, 1300, W + 400, 800, '#5a4630');
  return s + gfVig(.4);
};
function easementBench(y, t, o = {}) { // drawn in front of the sitters
  let s = rect(-200, y, W + 400, 360, '#8a6238', `stroke="${GF.woodD}" stroke-width="8"`) + rect(-220, y - 30, W + 440, 44, '#a8743e', `stroke="${GF.woodD}" stroke-width="8"`);
  for (let i = 0; i < 12; i++) s += stroke(`M${-200 + i * 130},${y} L${-200 + i * 130},${y + 360}`, GF.woodD, 4, 'opacity=".6"');
  return s;
}
BG.drain = (t, o = {}) => { // low brick drain tunnel
  let s = rect(-200, -200, W + 400, H + 400, '#140c08');
  for (let i = 5; i >= 0; i--) { const k = 1 - i * .15, c = shade('#7a3a28', -i * .12); s += path(`M${540 - 700 * k},${1500 - 80 * (1 - k)} L${540 - 700 * k},${1000 + 200 * (1 - k)} Q540,${400 + 700 * (1 - k)} ${540 + 700 * k},${1000 + 200 * (1 - k)} L${540 + 700 * k},${1500 - 80 * (1 - k)}`, 'none', `stroke="${c}" stroke-width="${70 * k}"`); }
  s += gfBricks(-200, 700, 240, 900, '#6a3222', { bw: 60, bh: 24 }) + gfBricks(1040, 700, 240, 900, '#6a3222', { bw: 60, bh: 24 });
  s += path('M-200,-200 L1300,-200 L1300,760 Q540,300 -200,760Z', '#5a2a1c', 'stroke="#2a120a" stroke-width="12"');
  return s + gfVig(.7);
};
BG.churchyard = (t, o = {}) => {
  let s = gfSky('night') + moon(820, 300, 80);
  s += path('M60,1200 L60,820 L160,700 L260,820 L260,1200Z', '#1a1c30') + path('M120,700 L160,480 L200,700Z', '#1a1c30') + rect(260, 950, 360, 250, '#1a1c30');
  s += path('M-200,1300 Q540,1180 1300,1300 L1300,2200 L-200,2200Z', '#2a3a2a');
  for (let i = 0; i < 5; i++) { const x = 120 + i * 180; s += path(`M${x - 34},1300 L${x - 34},1220 Q${x},1180 ${x + 34},1220 L${x + 34},1300Z`, '#4a5048'); }
  for (let i = 0; i < 3; i++) s += ell(200 + i * 360 + Math.sin(t * .3 + i) * 60, 1500 + i * 80, 380, 50, '#c8d0d8', 'opacity=".12"');
  return s + gfNight(.15) + gfVig(.5);
};
BG.digsite = (t, o = {}) => { // modern London excavation
  let s = gfSky('modern') + cloud(240, 320, 1) + cloud(860, 260, .8);
  s += path('M720,1100 L800,200 L880,1100Z', '#7a9ab0', 'stroke="#4a6a80" stroke-width="6"'); // the Shard
  s += rect(120, 640, 160, 460, '#8aa8b8') + rect(300, 760, 140, 340, '#a0b4bc') + rect(920, 700, 140, 400, '#8aa0aa');
  for (let i = 0; i < 6; i++) s += stroke(`M120,${680 + i * 70} L280,${680 + i * 70} M920,${740 + i * 60} L1060,${740 + i * 60}`, '#d8ecf4', 4);
  s += rect(-200, 1100, W + 400, 1000, '#b89868');
  s += path('M-200,1180 L1300,1180 L1300,1260 L-200,1260Z', '#fff') + path('M-200,1180 L-100,1180 L-60,1260 L-160,1260Z M40,1180 L140,1180 L180,1260 L80,1260Z M280,1180 L380,1180 L420,1260 L320,1260Z M520,1180 L620,1180 L660,1260 L560,1260Z M760,1180 L860,1180 L900,1260 L800,1260Z M1000,1180 L1100,1180 L1140,1260 L1040,1260Z', '#e8253a', 'opacity=".9"');
  s += rect(-200, 1500, W + 400, 700, '#8a6a44') + rect(-200, 1500, W + 400, 60, '#6a4e30');
  s += path('M160,1620 L920,1620 L980,1920 L100,1920Z', GF.gongD, 'stroke="#3a2414" stroke-width="8"') + path('M200,1700 L880,1700 L920,1920 L160,1920Z', '#5a3e22');
  for (let i = 0; i < 5; i++) s += stroke(`M${200 + i * 170},1620 L${180 + i * 180},1920`, '#f2f2f2', 3, 'opacity=".8"');
  return s;
};

// ---------- hats / hair / beards / faces ----------
const _gfHat = hat;
hat = (o, r) => {
  if (o.hat === 'tudorcap') { // flat black bonnet
    const c = o.hatCol || '#1e1a1e';
    let s = ell(o.capTilt || 10, -r * .72, r * 1.18, r * .3, c, `stroke="${shade(c, .3)}" stroke-width="5"`) + ell(0, -r * .86, r * .62, r * .3, c);
    if (o.feather) s += path(`M${r * .3},${-r * .9} Q${r * 1.2},${-r * 1.5} ${r * 1.4},${-r * .8} Q${r * 1.0},${-r * 1.2} ${r * .3},${-r * .8}Z`, '#fffdf4', 'stroke="#d8d0c0" stroke-width="3"') + circ(r * .3, -r * .86, r * .1, '#c9a227');
    return s;
  }
  if (o.hat === 'coif') { // white linen cap tied under the chin
    return path(`M${-r * .98},${r * .2} Q${-r * 1.05},${-r * 1.1} 0,${-r * 1.08} Q${r * 1.05},${-r * 1.1} ${r * .98},${r * .2} Q${r * .85},${-r * .45} 0,${-r * .55} Q${-r * .85},${-r * .45} ${-r * .98},${r * .2}Z`, '#fbf7ee', 'stroke="#d8d0c0" stroke-width="4"')
      + stroke(`M${-r * .95},${r * .2} Q${-r * .6},${r * 1.05} 0,${r * 1.05} Q${r * .6},${r * 1.05} ${r * .95},${r * .2}`, '#fbf7ee', 7, 'opacity=".9"');
  }
  if (o.hat === 'hood') { // labourer's cowl; face opening cut out
    const c = o.hoodCol || '#5a4630', d = shade(c, -.35);
    return path(`M${-r * 1.18},${r * .95} Q${-r * 1.42},${-r * 1.3} 0,${-r * 1.38} Q${r * 1.42},${-r * 1.3} ${r * 1.18},${r * .95} Z M${-r * .86},${r * .12} A${r * .86},${r * .92} 0 1 0 ${r * .86},${r * .12} A${r * .86},${r * .92} 0 1 0 ${-r * .86},${r * .12} Z`, c, `fill-rule="evenodd" stroke="${d}" stroke-width="5"`)
      + (o.filth ? ell(-r * .9, -r * .5, r * .2, r * .3, GF.gongD, 'opacity=".5"') + ell(r * .8, r * .4, r * .16, r * .24, GF.gongD, 'opacity=".5"') : '');
  }
  if (o.hat === 'hardhat') return path(`M${-r * .95},${-r * .4} Q${-r * .95},${-r * 1.25} 0,${-r * 1.25} Q${r * .95},${-r * 1.25} ${r * .95},${-r * .4}Z`, '#f2c230', 'stroke="#b88a12" stroke-width="5"') + rect(-r * 1.15, -r * .48, r * 2.3, r * .16, '#e0aa20', 'rx="6" stroke="#b88a12" stroke-width="4"');
  return _gfHat(o, r);
};
const _gfBeard = beard;
beard = (o, r) => {
  if (o.beard === 'stubble') { let s = ''; const R = rng(7); for (let i = 0; i < 28; i++) { const a = Math.PI * (.15 + R() * .7), rr = r * (.6 + R() * .3); s += circ(Math.cos(a) * rr, Math.sin(a) * rr * .9 + r * .05, 3.4, '#3a2a22', 'opacity=".6"'); } return s; }
  return _gfBeard(o, r);
};
const _gfHead = head;
head = o => {
  let s = _gfHead(o);
  const r = 100;
  if (o.grime) { const k = o.grime, c = GF.gongD; s += ell(-r * .6, r * .4, r * .22, r * .14, c, `opacity="${.5 * k}"`) + ell(r * .5, -r * .1, r * .16, r * .22, c, `opacity="${.4 * k}"`) + ell(r * .1, r * .78, r * .22, r * .1, c, `opacity="${.45 * k}"`); }
  if (o.sores) { const R = rng(11); for (let i = 0; i < 7; i++) { const a = R() * 6.28, rr = r * (.3 + R() * .5); s += circ(Math.cos(a) * rr, Math.sin(a) * rr * .8 + r * .1, 9 + R() * 6, '#c0392b', `opacity="${.85 * o.sores}" stroke="#7a1a12" stroke-width="3"`); } }
  if (o.green) s += circ(0, 0, r, '#7fa82a', `opacity="${o.green}"`);
  return s;
};

// ---------- outfits ----------
OUTFITS.doublet = { robe: '#3a5a8a', belt: '#2a2a2a' };
OUTFITS.kirtle = { robe: '#8a3a3a', belt: '#5a2a2a' };
OUTFITS.royal = { robe: '#b8302b', belt: '#c9a227' };
OUTFITS.hivis = { robe: '#ff8a1c', belt: '#3a3a44' };
const GF_OUTS = ['doublet', 'kirtle', 'royal', 'hivis'];
const _gfBody = body;
body = o => {
  const out = o.outfit;
  let s;
  if (GF_OUTS.includes(out)) {
    const def = OUTFITS[out], robe = o.robe || def.robe, top = -300, sw = 72 * (1 - (o.thin || 0) * .22);
    s = _gfBody({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt });
    const [h0, h1] = handPositions(o), skin = o.skin || SKIN;
    if (out === 'doublet' || out === 'royal') {
      s += circ(-sw - 4, top + 40, 44, shade(robe, .1), `stroke="${shade(robe, -.3)}" stroke-width="5"`) + circ(sw + 4, top + 40, 44, shade(robe, .1), `stroke="${shade(robe, -.3)}" stroke-width="5"`);
      s += stroke(`M${-sw - 30},${top + 20} L${-sw + 10},${top + 60} M${sw + 30},${top + 20} L${sw - 10},${top + 60}`, '#fbf7ee', 6);
      s += path(`M-34,${top} Q0,${top + 22} 34,${top} Q20,${top + 36} 0,${top + 38} Q-20,${top + 36} -34,${top}Z`, '#fbf7ee', 'stroke="#d8d0c0" stroke-width="3"');
      for (let i = 0; i < 4; i++) s += circ(0, top + 60 + i * 26, 6, '#e8d8a0');
    }
    if (out === 'royal') {
      s += path(`M${-sw - 30},${top + 10} Q0,${top + 80} ${sw + 30},${top + 10} L${sw + 40},${top + 200} L${sw - 10},${top + 200} L${sw - 20},${top + 70} Q0,${top + 110} ${-sw + 20},${top + 70} L${-sw + 10},${top + 200} L${-sw - 40},${top + 200}Z`, '#6a4a2a', 'stroke="#3a2414" stroke-width="5"');
      s += stroke(`M-50,${top + 40} Q0,${top + 110} 50,${top + 40}`, '#f2c230', 9);
    }
    if (out === 'kirtle' || o.apron) s += rect(-58, top + 150, 116, 150, '#f1ece1', 'rx="8" stroke="#c8c0b0" stroke-width="4"');
    if (out === 'hivis') s += rect(-sw, top + 90, 2 * sw, 24, '#e8eef0', 'opacity=".9"') + rect(-sw - 6, top + 200, 2 * sw + 12, 24, '#e8eef0', 'opacity=".9"');
    if (out !== 'tunic') s += arm([-sw + 8, top + 34], h0, o.sleeve || robe, skin) + arm([sw - 8, top + 34], h1, o.sleeve || robe, skin);
  } else s = _gfBody(o);
  if (o.filth) { // brown stains climbing the clothes
    const k = clamp(o.filth), R = rng(21);
    for (let i = 0; i < 12; i++) { const y = -20 - R() * 280 * k, x = (R() - .5) * 170; s += ell(x, y, 22 + R() * 20, 14 + R() * 10, GF.gongD, `opacity="${.55 + .3 * R()}"`); }
    s += path(`M-98,-14 L98,-14 L${96 - 40 * (1 - k)},${-60 - 90 * k} Q40,${-40 - 110 * k} 0,${-70 - 80 * k} Q-50,${-40 - 110 * k} ${-96 + 40 * (1 - k)},${-60 - 90 * k}Z`, GF.gong, 'opacity=".75"');
  }
  return s;
};

// ---------- held props ----------
const _gfProps = propsSvg;
propsSvg = (o, front) => {
  let s = _gfProps(o, front);
  if (!front) return s;
  const P = o.props || [], [h0, h1] = handPositions(o), t = o.t || 0;
  if (P.includes('candle')) s += g(candleSvg(t, o.candleOut || 0), `translate(${h1[0]},${h1[1] - 10})`);
  if (P.includes('coins')) s += g([[0, 0], [24, -16], [-20, -26]].map(([x, y]) => circ(x, y, 24, '#c0c4c8', 'stroke="#7a7e84" stroke-width="5"')).join(''), `translate(${h1[0]},${h1[1] - 30})`);
  if (P.includes('scroll')) s += g(rect(-70, -90, 140, 170, '#f1e6c8', 'stroke="#a08a5a" stroke-width="5"') + rect(-80, -102, 160, 24, '#e0d0a8', 'rx="10" stroke="#a08a5a" stroke-width="4"') + rect(-80, 70, 160, 24, '#e0d0a8', 'rx="10" stroke="#a08a5a" stroke-width="4"') + GTXT(0, -24, 40, '#6a2a1a', 'BY ORDER') + stroke('M-46,10 L46,10 M-46,36 L36,36', '#a08a5a', 4) + circ(36, 56, 16, '#b8302b'), `translate(${h1[0] + 10},${h1[1] - 70}) rotate(6)`);
  if (P.includes('crowbar')) s += g(stroke('M0,60 L0,-250 Q0,-290 -36,-290', '#5a6470', 18), `translate(${h1[0]},${h1[1]}) rotate(${o.barRot ?? -20})`);
  if (P.includes('loaf')) s += g(ell(0, 0, 70, 40, '#c98a3a', 'stroke="#7a4a1a" stroke-width="5"') + stroke('M-30,-14 L-18,12 M0,-20 L12,8 M28,-14 L38,8', '#7a4a1a', 4), `translate(${h1[0]},${h1[1] - 20})`);
  if (P.includes('tankard')) s += g(rect(-30, -40, 60, 80, '#8a8a90', 'stroke="#4a4a50" stroke-width="5"') + path('M30,-24 Q58,0 30,24', 'none', 'stroke="#4a4a50" stroke-width="8"') + ell(0, -40, 30, 10, '#fff6e2'), `translate(${h1[0]},${h1[1] - 20})`);
  if (P.includes('scrubber')) s += g(rect(-40, -20, 80, 34, GF.woodL, `rx="6" stroke="${GF.woodD}" stroke-width="4"`) + stroke('M-30,14 L-30,30 M-10,14 L-10,32 M10,14 L10,32 M30,14 L30,30', '#e8d8a0', 5), `translate(${h1[0]},${h1[1]}) rotate(${Math.sin(t * 18) * 22})`);
  if (P.includes('tinybrush')) s += g(rect(-5, -70, 10, 80, GF.woodL, `stroke="${GF.woodD}" stroke-width="3"`) + rect(-14, -100, 28, 34, '#3a3028', 'rx="4"'), `translate(${h1[0]},${h1[1]}) rotate(${40 + Math.sin(t * 14) * 18})`);
  if (P.includes('sherd')) s += g(path('M-50,-10 Q-40,-60 20,-58 L54,-20 Q40,30 -10,34Z', '#3a6a5a', 'stroke="#1e3a30" stroke-width="5"') + stroke('M-30,-30 Q0,-44 30,-30', '#e8d8a0', 5), `translate(${h1[0]},${h1[1] - 40})`);
  if (P.includes('handful')) s += g(ell(0, 0, 44, 26, GF.gong, `stroke="${GF.gongD}" stroke-width="4"`) + circ(-30, 30 + ((t * 80) % 60), 9, GF.gong), `translate(${h1[0]},${h1[1] - 10})`);
  if (o.stink) s += stink(0, -560, 1, t, clamp(o.stink));
  if (o.dizzy) for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.09; s += g(path('M0,-18 L5,-5 L18,0 L5,5 L0,18 L-5,5 L-18,0 L-5,-5Z', '#d8f07a', 'stroke="#5a7a1a" stroke-width="3"'), `translate(${Math.cos(a) * 120},${-520 + Math.sin(a) * 30})`); }
  return s;
};

// ---------- scenery props ----------
PROPS.gongCart = (x, y, s = 1, t = 0, o = {}) => { // two-wheeled cart with a leaking tub; origin = ground under axle
  let h = stroke('M-120,-150 L-420,-100', GF.woodD, 16) + stroke('M-120,-120 L-420,-70', GF.woodD, 12);
  h += rect(-160, -200, 320, 70, GF.wood, `stroke="${GF.woodD}" stroke-width="8"`);
  h += path('M-130,-200 L-110,-420 L110,-420 L130,-200Z', '#8a6238', `stroke="${GF.woodD}" stroke-width="8"`) + stroke('M-122,-260 L122,-260 M-116,-370 L116,-370', '#4a4a4a', 10);
  h += ell(0, -420, 110, 22, GF.gong, `stroke="${GF.gongD}" stroke-width="6"`) + ell(-30, -424, 30, 8, GF.scum, 'opacity=".7"');
  const spin = (o.roll || 0) * t * 160;
  h += g(circ(0, 0, 110, 'none', `stroke="${GF.woodD}" stroke-width="22"`) + [0, 45, 90, 135].map(a => stroke(`M${Math.cos(a * Math.PI / 180) * -100},${Math.sin(a * Math.PI / 180) * -100} L${Math.cos(a * Math.PI / 180) * 100},${Math.sin(a * Math.PI / 180) * 100}`, GF.woodD, 10)).join('') + circ(0, 0, 20, '#4a4a4a'), `translate(0,-110) rotate(${spin})`);
  for (let i = 0; i < 3; i++) { const q = ((t * 1.4 + i / 3) % 1); h += path('M0,-14 Q10,0 0,10 Q-10,0 0,-14Z', GF.gong, `transform="translate(${60 + i * 24},${-140 + q * 140}) scale(${1.2 - q * .4})" opacity="${1 - q * .5}"`); }
  return g(h + (o.stink !== false ? stink(0, -470, 1.1, t, .9) : ''), `translate(${x},${y}) scale(${s})`);
};
PROPS.rat = (x, y, s = 1, t = 0) => g(ell(0, 0, 60, 30, '#5a5048', 'stroke="#2a241e" stroke-width="5"') + circ(54, -10, 26, '#5a5048', 'stroke="#2a241e" stroke-width="5"') + circ(44, -34, 12, '#d8a0a0', 'stroke="#2a241e" stroke-width="4"') + circ(66, -14, 5, '#111') + circ(80, -6, 6, '#e08a8a') + stroke(`M-58,4 Q-110,${-30 + Math.sin(t * 6) * 16} -150,10`, '#c89090', 6), `translate(${x},${y}) scale(${s})`);
PROPS.question = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(GTXT(0, 0, 240, '#FFD21F', '?', 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"'), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);
PROPS.coinRain = (t, t0, n = 14) => { if (t < t0) return ''; const R = rng(4); let s = ''; for (let i = 0; i < n; i++) { const q = clamp((t - t0 - R() * .5) / .9); if (q <= 0) continue; s += g(circ(0, 0, 30, '#c0c4c8', 'stroke="#7a7e84" stroke-width="5"') + circ(0, 0, 18, 'none', 'stroke="#e8ecf0" stroke-width="3"'), `translate(${80 + R() * 920},${-60 + q * (1200 + R() * 400)}) scale(1,${Math.abs(Math.cos(t * 8 + i))})`); } return s; };
PROPS.cross = (x, y, s = 1) => g(rect(-16, -260, 32, 280, '#5a4a38', 'stroke="#2a2014" stroke-width="6"') + rect(-90, -200, 180, 30, '#5a4a38', 'stroke="#2a2014" stroke-width="6"') + ell(0, 30, 200, 40, '#3a2a1a'), `translate(${x},${y}) scale(${s})`);
PROPS.boards = (t, t0, x, y) => { // floorboards flying up
  if (t < t0) return rect(x - 300, y, 600, 60, '#8a6238', `stroke="${GF.woodD}" stroke-width="6"`) + stroke(`M${x - 100},${y} L${x - 100},${y + 60} M${x + 100},${y} L${x + 100},${y + 60}`, GF.woodD, 6);
  const q = clamp((t - t0) / .8); let s = '';
  [[-200, -1], [0, 1], [200, 1]].forEach(([dx, d], i) => { s += g(rect(-100, -25, 200, 50, '#8a6238', `stroke="${GF.woodD}" stroke-width="6"`), `translate(${x + dx + d * 300 * q},${y + 30 - 600 * q + 900 * q * q}) rotate(${d * 200 * q})`); });
  return s;
};
PROPS.bucketUp = (x, yBot, yTop, t, period = 1.6) => { // bucket on a rope hauled up, over and over
  const q = (t / period) % 1, y = lerp(yBot, yTop, Ease.inOut(q));
  return stroke(`M${x},${yTop - 400} L${x},${y - 60}`, '#c8b070', 7) + g(path('M-44,-46 L44,-46 L36,34 L-36,34Z', '#a0703f', 'stroke="#6b4423" stroke-width="6"') + stroke('M-44,-46 Q0,-100 44,-46', '#6b4423', 6) + ell(0, -46, 40, 11, GF.gong), `translate(${x},${y})`);
};

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'rags', robe: '#6e5a40', belt: '#3e2c1c', hair: 'shaggy', hairColor: '#5a3a22', hat: 'hood', hoodCol: '#5a4630', beard: 'stubble', filth: .55, grime: .6, stink: 1 };
const PARTNER = { outfit: 'rags', robe: '#5a5048', belt: '#2a241e', hair: 'short', beard: 'full', hairColor: '#4a3020', hat: 'tudorcap', hatCol: '#3a2e24', filth: .4, grime: .5, stink: .7 };
const MAN = { outfit: 'doublet', robe: '#3a5a8a', hair: 'short', beard: 'full', hairColor: '#6a4a2a', hat: 'tudorcap' };
const WOMAN = { outfit: 'kirtle', robe: '#8a3a3a', hair: 'bob', hat: 'coif' };
const W2 = { outfit: 'kirtle', robe: '#3a6a4a', hair: 'bob', hat: 'coif' };
const MAN2 = { outfit: 'doublet', robe: '#6a2a4a', hair: 'short', hairColor: '#2a1d17', hat: 'tudorcap', hatCol: '#2a2a3a' };
const KING = { outfit: 'royal', hair: 'short', hairColor: '#c0703a', beard: 'full', hat: 'tudorcap', feather: true };

window.STORY = {
  title: 'The Gong Farmer',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO, partner: PARTNER, man: MAN, woman: WOMAN, w2: W2, man2: MAN2, king: KING,
    official: { outfit: 'doublet', robe: '#7a1e1e', hair: 'short', beard: 'full', hairColor: '#3a2a1e', hat: 'tudorcap' },
    baker: { outfit: 'doublet', robe: '#c8b890', apron: true, hair: 'bald', beard: 'full', hairColor: '#8a6a4a' },
    barman: { outfit: 'doublet', robe: '#5a3a22', apron: true, hair: 'short', beard: 'full', hairColor: '#2a1d17' },
    kidA: { outfit: 'rags', robe: '#8a7a5a', hair: 'bob', hairColor: '#6a4a2a' },
    kidB: { outfit: 'rags', robe: '#7a6a5a', hair: 'shaggy', hairColor: '#5a3a22' },
    richard: { outfit: 'tunic', robe: '#4a6a3a', hair: 'short', hat: 'hood', hoodCol: '#3a5a2a', beard: 'stubble' },
    courtA: { ...MAN2, robe: '#2a4a2a' }, courtB: { ...MAN, robe: '#5a2a6a', beard: null },
    arch: { outfit: 'hivis', hair: 'bob', hairColor: '#3a2a1e', hat: 'hardhat' },
  },
  captions: {
    skip: ['The Gong Farmer'],
    red: ['you have to live one', 'so cooked', 'human poop', 'need you', 'gong farmer', 'only work at night', 'banned', 'like a punch', 'something in it is moving',
      'you drown', 'drowned in it', 'Literally', 'leaks', 'never leaves', 'triple', 'hold their noses', 'sores', 'twenty-eight seats', 'drains', 'goes out', "don't come up", 'smell you', 'treasure'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Gong Farmer-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE GONG FARMER', halo: true, bg: '#6e1a1a', char: { ...HERO, props: ['bucket'], poop: true, expr: 'sick', stink: 0 } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#3b2a1e', expr: 'grimace', robe: '#5a5048' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE CLIMBING BOY', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#2a1d17', expr: 'scared', robe: '#4a4440' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Gong Farmer-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, props: ['bucket'], poop: true, expr: 'sick',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      particles: [{ kind: 'flies', n: 6, cx: 540, cy: 560, spread: 500, seed: 3 }],
      overlays: [{ type: 'title', lines: ['THE GONG', 'FARMER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're neck deep", bg: 'cesspit', bgo: { glow: .12, glowX: 700, glowY: 800 }, music: 'dark',
      cam: { s0: 1.12, s1: 1.2, oy: 1000 },
      actors: [{ id: 'hero', x: 520, y: 1520, s: 1.4, pose: 'wave', props: ['candle'], expr: 'sick', stink: 0, lookY: -.3 }],
      front: (t) => gong(1520 - 300 * 1.4 + 10, t, { cx: 520, spread: 700 }),
      particles: [{ kind: 'flies', n: 7, cx: 540, cy: 700, spread: 800, seed: 4 }],
      sfx: [{ at: 'poop', name: 'squish', gain: -4 }],
    },
    { at: "It's midnight", bg: 'cesspit', bgo: { moon: true, beam: .1 },
      cam: { s0: 1.0, s1: 1.06, oy: 900 },
      actors: [
        { id: 'partner', x: 540, y: 120, s: .6, expr: 'grimace', z: -1, pose: 'cover', hands: [[-90, -125], [30, -350]] },
        { id: 'hero', x: 540, y: 1560, s: 1.2, pose: 'wave', props: ['candle'], expr: 'worried', stink: 0,
          keys: [{ at: 'freezing', shiver: 4 }, { at: 'freezing', expr: 'grimace' }] }],
      front: (t, lt, sh) => gong(1560 - 300 * 1.2 + 10, t, { cx: 540 }) + (t > sh.R('freezing') ? g([0, 1, 2].map(i => { const q = ((t * .8 + i / 3) % 1); return circ(620 + q * 80, 1560 - 400 * 1.2 - q * 60, 20 + q * 30, '#e8eef5', `opacity="${.5 * (1 - q)}"`); }).join('')) : ''),
      overlays: [{ type: 'label', at: 'midnight', text: 'MIDNIGHT', size: 120, y: 360 }],
      sfx: [{ at: 'freezing', name: 'whoosh', gain: -8 }],
    },
    { at: 'Nobody will stand near you', bg: 'tudor_street', bgo: { time: 'day' }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 540, y: 1700, s: 1.25, expr: 'sad', props: ['bucket'], poop: true },
        { id: 'woman', x: 250, y: 1720, s: 1.2, expr: 'grimace', pose: 'cover', look: 1, keys: [{ at: 'near', x: 90, dur: .5, ease: 'out' }, { at: 'near', expr: 'sick' }] },
        { id: 'man', x: 840, y: 1720, s: 1.2, flip: true, expr: 'grimace', pose: 'cover', keys: [{ at: 'near', x: 1000, dur: .5, ease: 'out' }, { at: 'near', expr: 'angry' }] }],
      particles: [{ kind: 'flies', n: 6, cx: 540, cy: 1000, spread: 500, seed: 2 }],
      sfx: [{ at: 'near', name: 'whoosh_fast', gain: -4 }],
    },
    { at: 'So why does all of London', bg: 'tudor_street', bgo: { time: 'dawn' },
      cam: { s0: 1.0, s1: 1.1, oy: 1400 },
      actors: [{ id: 'hero', x: 540, y: 1640, s: .6, expr: 'sad', props: ['bucket'], poop: true }],
      front: (t, lt, sh) => PROPS.question(540, 700, 1, (t - sh.R('need')) / .3),
      sfx: [{ at: 'need', name: 'uhoh', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'London, fifteen forty', bg: 'tudor_street', bgo: { time: 'day' }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'w2', x: 200, y: 1760, s: 1.1, expr: 'happy', keys: [{ at: 0, x: 340, dur: 2.2, ease: 'linear' }] },
        { id: 'man2', x: 880, y: 1780, s: 1.15, flip: true, expr: 'neutral', keys: [{ at: 0, x: 720, dur: 2.2, ease: 'linear' }] }],
      overlays: [{ type: 'location', title: 'LONDON', sub: 'THE YEAR 1540', y: 170 }],
    },
    { at: 'Every house has a privy', bg: 'privy_room', bgo: { candle: false },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'man', x: 540, y: 1560, s: 1.3, expr: 'smug', pose: 'hold', keys: [{ at: 'privy', fx: 'squash', dur: .3 }] }],
      front: () => privyBench(540, 1340, 1.2),
      sfx: [{ at: 'privy', name: 'pop', gain: -6 }],
    },
    { at: 'A seat over a deep pit', bg: 'privy_cut',
      cam: { s0: 1.0, s1: 1.0, oy: 900, y0: 300, y1: -350 },
      actors: [{ id: 'man', x: 540, y: 880, s: .75, expr: 'smug', pose: 'hold' }],
      back: (t) => gong(1700, t, { x0: 350, w: 380, amp: 5, lumps: 3, bubbles: 2, scum: 1, bot: 1900, cx: 540, spread: 300 }),
      front: () => privyBench(540, 760, .7),
      particles: [{ kind: 'flies', n: 5, cx: 540, cy: 1550, spread: 300, seed: 6 }],
    },
    { at: 'When it fills up', bg: 'privy_cut',
      cam: { s0: .9, s1: .95, oy: 1000 },
      actors: [{ id: 'man', x: 540, y: 880, s: .75, expr: 'smug', pose: 'hold', keys: [{ at: 'fills', y: 600, dur: .3, ease: 'out' }, { at: 'fills', expr: 'shocked' }, { at: 'fills+0.3', y: 880, dur: .3, ease: 'in' }, { at: 'empty', pose: 'point', expr: 'angry' }] }],
      back: (t, lt, sh) => gong(lerp(1500, 960, prog(t, sh.R('fills'), 1.0)), t, { x0: 350, w: 380, amp: 5, lumps: 3, bubbles: 2, scum: 1, bot: 1900, cx: 540, spread: 300 }),
      front: () => privyBench(540, 760, .7),
      sfx: [{ at: 'fills', name: 'squish' }, { at: 'empty', name: 'pop', gain: -4 }],
    },
    { at: "That's you", bg: 'tudor_street', bgo: { time: 'night' }, trans: 'flash',
      cam: { s0: 1.1, s1: 1.18, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'sad', props: ['bucket'], poop: true, keys: [{ at: 'gong farmer', fx: 'shake', dur: .4 }] }],
      particles: [{ kind: 'flies', n: 8, cx: 540, cy: 1000, spread: 700, seed: 8 }],
      overlays: [{ type: 'poster', at: 'gong farmer', lines: [['GONG =', 'w'], ['POOP', 'r']], y: 110 }],
    },
    { at: 'By law', bg: 'tudor_street', bgo: { time: 'dawn' },
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [{ id: 'official', x: 540, y: 1800, s: 1.45, expr: 'angry', pose: 'hold', props: ['scroll'], talk: true, keys: [{ at: 'night$', talk: false }] }],
      overlays: [{ type: 'poster', at: 'only work', lines: [['WORK ONLY', 'w'], ['AT NIGHT', 'r']], y: 110 }],
      sfx: [{ at: 'law', name: 'gong', gain: -8 }],
    },
    { at: "In daylight, you're banned", bg: 'tudor_street', bgo: { time: 'day' },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 420, y: 1720, s: 1.25, expr: 'happy', keys: [{ at: 'banned', x: 180, rot: -14, dur: .35, ease: 'out' }, { at: 'banned', expr: 'shocked' }] },
        { id: 'official', x: 820, y: 1740, s: 1.3, flip: true, expr: 'angry', pose: 'point', keys: [{ at: 'banned', fx: 'shake', dur: .3 }] }],
      overlays: [{ type: 'poster', at: 'banned', lines: [['BANNED', 'r']], sizes: [190], y: 180 }],
      sfx: [{ at: 'banned', name: 'thud' }],
    },
    { at: 'Midnight. You rip up', bg: 'privy_room', bgo: { candle: true, night: true }, music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.3, pose: 'swing', props: ['crowbar'], barRot: -30, expr: 'grimace', stink: .6, keys: [{ at: 'rip', fx: 'tilt', dur: .4, amp: 14 }] }],
      front: (t, lt, sh) => PROPS.boards(t, sh.R('rip'), 540, 1740),
      sfx: [{ at: 'rip', name: 'thud' }, { at: 'floorboards', name: 'whoosh_fast', gain: -4 }],
    },
    { at: 'The smell hits', bg: 'privy_room', bgo: { open: true, candle: true, night: true },
      cam: { s0: 1.3, s1: 1.36, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.45, expr: 'neutral', stink: 0,
        keys: [{ at: 'punch', rot: -14, x: 420, dur: .2, ease: 'out' }, { at: 'punch', expr: 'sick' }, { at: 'punch', green: .3 }, { at: 'punch', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => stinkCloud(700, 1400, 1, t, prog(t, sh.R('smell'), .5)),
      shakes: [{ at: 'punch', amp: 24, dur: .35 }],
      sfx: [{ at: 'smell', name: 'whoosh', gain: -6 }, { at: 'punch', name: 'boom', gain: -3 }],
    },
    { at: 'Your partner ties a rope', bg: 'privy_room', bgo: { open: true, candle: true, night: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'partner', x: 300, y: 1700, s: 1.2, expr: 'neutral', pose: 'hold', look: 1 },
        { id: 'hero', x: 720, y: 1700, s: 1.2, expr: 'worried', look: -1 }],
      front: (t) => stroke('M340,1530 Q540,1580 720,1490 Q780,1470 760,1440', '#c8b070', 12) + ell(720, 1490, 90, 18, 'none', 'stroke="#c8b070" stroke-width="12"'),
    },
    { at: 'And lowers you in', bg: 'cesspit', bgo: { moon: false, beam: .12 },
      cam: { s0: 1.0, s1: 1.04, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 700, s: 1.1, expr: 'scared', pose: 'armsUp', stink: 0, keys: [{ at: 'lowers', y: 1380, dur: 1.0, ease: 'inOut' }] }],
      front: (t, lt, sh) => { const a = actorState(sh.actors[0], t); return stroke(`M540,-100 L540,${a.y - 300 * 1.1 - 80}`, '#c8b070', 10) + gong(1250, t, { cx: 540 }); },
      sfx: [{ at: 'lowers', name: 'whoosh', gain: -6 }, { at: 'in', name: 'squish', gain: -2 }],
    },
    { at: 'Waist deep', bg: 'cesspit', bgo: { glow: .1 },
      cam: { s0: 1.05, s1: 1.15, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1620, s: 1.3, expr: 'grimace', pose: 'armsUp', stink: 0, keys: [{ at: 'chest deep', expr: 'scared' }, { at: 'moving', expr: 'shocked', lookY: .8 }] }],
      front: (t, lt, sh) => gong(lerp(1620 - 160 * 1.3, 1620 - 260 * 1.3, prog(t, sh.R('chest deep'), .6)), t, { cx: 540 })
        + (t > sh.R('moving') ? PROPS.rat(lerp(-160, 360, clamp((t - sh.R('moving')) / 1.2)), 1620 - 260 * 1.3 + 8, .9, t) : ''),
      overlays: [{ type: 'label', at: 'Waist', until: 'Then', text: 'WAIST DEEP', size: 110, y: 200 }, { type: 'label', at: 'chest', until: 'moving', text: 'CHEST DEEP', size: 110, y: 200, sfx: false }],
      sfx: [{ at: 'chest', name: 'squish', gain: -4 }, { at: 'moving', name: 'uhoh', gain: -6 }],
    },
    { at: 'You scoop it into buckets', bg: 'cesspit', bgo: { glow: .1 },
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'hero', x: 420, y: 1640, s: 1.3, expr: 'sick', pose: 'hold', props: ['handful'], hands: [[-90, -300], [120, -330]], stink: 0, keys: [{ at: 'By hand', fx: 'shake', dur: .3 }] }],
      front: (t) => gong(1640 - 260 * 1.3, t, { cx: 420, spread: 500 }) + PROPS.bucketUp(800, 1200, 300, t, 1.3),
      overlays: [{ type: 'label', at: 'All night', text: '9 PM - 5 AM', size: 110, y: 200 }],
      sfx: [{ at: 'scoop', name: 'squish', gain: -3 }, { at: 'hand', name: 'squish', gain: -4 }],
    },
    { at: 'The fumes make', bg: 'cesspit', bgo: { glow: .06 },
      cam: { s0: 1.15, s1: 1.25, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1640, s: 1.35, expr: 'sick', pose: 'stand', stink: 0, green: .2,
        keys: [{ at: 'spin', dizzy: true }, { at: 'spin', rot: -8, dur: .3 }, { at: 'spin+0.3', rot: 8, dur: .3 }, { at: 'Pass', rot: 0, dur: .2 }, { at: 'Pass', expr: 'sleep', dizzy: false }, { at: 'Pass', y: 1790, dur: .6, ease: 'in' }, { at: 'drown', expr: 'shocked' }, { at: 'drown', y: 1700, dur: .25, ease: 'out' }] }],
      front: (t, lt, sh) => gong(1640 - 280 * 1.35, t, { cx: 540 }) + stinkCloud(540, 900, 1.2, t, .8),
      overlays: [{ type: 'flash', at: 'drown', dur: .3, color: '#a01010' }],
      sfx: [{ at: 'spin', name: 'whoosh', gain: -6 }, { at: 'drown', name: 'boom', gain: -3 }],
    },
    { at: 'Richard the Raker', bg: 'privy_cut', bgo: { gy: 900 }, music: null, trans: 'fade',
      cam: { s0: .95, s1: 1.0, oy: 1100 },
      actors: [{ id: 'richard', x: 540, y: 880, s: .75, expr: 'neutral', pose: 'hold', keys: [{ at: 'fell', expr: 'shocked' }, { at: 'fell', y: 1500, dur: .7, ease: 'in' }, { at: 'fell+0.6', opacity: 0, dur: .2 }] }],
      back: (t) => gong(1500, t, { x0: 350, w: 380, amp: 4, lumps: 2, bubbles: 1, scum: 1, bot: 1900, cx: 540, spread: 200 }),
      front: (t, lt, sh) => gong(1500, t, { x0: 350, w: 380, amp: 4, lumps: 2, bubbles: 0, scum: 1, bot: 1900 }) + privyBench(540, 760, .7, { broken: t > sh.R('fell') }),
      overlays: [{ type: 'label', at: 'thirteen', text: 'THE YEAR 1326', size: 110, y: 180 }],
      sfx: [{ at: 'fell', name: 'thud' }],
    },
    { at: 'He drowned in it', bg: 'pit_top', bgo: { bubbles: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      front: (t) => g(hat({ hat: 'hood', hoodCol: '#3a5a2a' }, 100), `translate(${560 + Math.sin(t) * 10},1090) scale(.45,.25)`),
      sfx: [{ at: 'drowned', name: 'sad', gain: -4 }],
    },
    { at: 'So you keep your chin up', bg: 'cesspit', bgo: { glow: .1 }, music: 'mischief',
      cam: { s0: 1.35, s1: 1.42, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.4, expr: 'grimace', pose: 'stand', stink: 0, lookY: -1, headRot: -6, keys: [{ at: 'Literally', fx: 'nod', dur: .5 }] }],
      front: (t) => gong(1700 - 318 * 1.4, t, { cx: 540, amp: 6 }),
      sfx: [{ at: 'Literally', name: 'pop_hi', gain: -6 }],
    },
    { at: 'You drag the cart', bg: 'city_wall', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, x0: 40, x1: -40 },
      actors: [{ id: 'hero', x: 820, y: 1780, s: 1.2, flip: true, expr: 'sad', pose: 'hold', hands: [[-120, -160], [-40, -150]], keys: [{ at: 0, x: 700, dur: 2, ease: 'linear' }] }],
      back: (t, lt) => PROPS.gongCart(360 + Math.min(lt, 2) * -60, 1800, .95, t, { roll: 1 }),
      sfx: [{ at: 'drag', name: 'dig', gain: -6 }],
    },
    { at: 'It leaks on every street', bg: 'tudor_street', bgo: { time: 'night' },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt) => PROPS.gongCart(900 - lt * 160, 1820, 1, t, { roll: 1 }) + [0, 1, 2, 3, 4, 5, 6].map(i => PROPS.splat(980 - lt * 160 + i * 90, 1840 + (i % 2) * 20, .5, GF.gong)).join(''),
      particles: [{ kind: 'flies', n: 8, cx: 700, cy: 1300, spread: 600, seed: 5 }],
      sfx: [{ at: 'leaks', name: 'squish', gain: -3 }],
    },
    { at: 'You scrub and scrub', bg: 'hovel', bgo: { night: false }, music: 'dark',
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.4, hat: null, expr: 'grimace', pose: 'swing', props: ['scrubber'], hands: [[-90, -160], [-20, -230]], filth: .3,
        keys: [{ at: 'never leaves', expr: 'sad' }] }],
      front: (t) => path('M260,1700 L820,1700 L770,1900 L310,1900Z', '#8a6238', `stroke="${GF.woodD}" stroke-width="8"`) + ell(540, 1700, 280, 30, '#8a7a4a', `stroke="${GF.woodD}" stroke-width="6"`),
      particles: [{ kind: 'flies', n: 7, cx: 540, cy: 1000, spread: 600, seed: 7 }],
      sfx: [{ at: 'scrub', name: 'dig', gain: -8 }, { at: 'never', name: 'sad', gain: -8 }],
    },
    { at: 'The pay is triple', bg: 'hovel', bgo: { night: false }, music: 'mischief',
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, expr: 'happy', pose: 'hold', props: ['coins'] }],
      front: (t, lt, sh) => PROPS.coinRain(t, sh.R('triple')),
      overlays: [{ type: 'poster', at: 'triple', lines: [['3X THE', 'w'], ['PAY', 'y']], y: 110 }],
      sfx: [{ at: 'triple', name: 'ding', gain: -4 }, { at: 'triple+0.2', name: 'sparkle', gain: -6 }],
    },
    { at: "But the baker won't serve you", bg: 'tudor_street', bgo: { time: 'dawn', sign: 'bread', signAt: 1 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'baker', x: 760, y: 1720, s: 1.25, flip: true, expr: 'angry', pose: 'hold', props: ['loaf'], keys: [{ at: 'serve', x: 900, dur: .3 }, { at: 'serve', pose: 'cover', props: [] }] },
        { id: 'hero', x: 340, y: 1740, s: 1.25, expr: 'happy', pose: 'point', props: ['coins'], keys: [{ at: 'serve', expr: 'sad', pose: 'stand' }] }],
      sfx: [{ at: 'serve', name: 'thud', gain: -4 }],
    },
    { at: 'The tavern throws you out', bg: 'tudor_street', bgo: { time: 'night', sign: 'ale', signAt: 2 },
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      actors: [
        { id: 'barman', x: 760, y: 1720, s: 1.25, flip: true, expr: 'angry', pose: 'point' },
        { id: 'hero', x: 620, y: 1720, s: 1.25, expr: 'shocked', keys: [{ at: 'throws', x: 200, y: 1780, rot: -70, dur: .45, ease: 'out' }, { at: 'out', expr: 'sad' }] }],
      sfx: [{ at: 'throws', name: 'whoosh_fast' }, { at: 'out', name: 'thud' }],
    },
    { at: 'Your own kids', bg: 'hovel', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1250 },
      actors: [
        { id: 'hero', x: 780, y: 1760, s: 1.3, flip: true, expr: 'happy', pose: 'armsUp', keys: [{ at: 'noses', expr: 'sad', pose: 'stand' }] },
        { id: 'kidA', x: 240, y: 1780, s: .85, expr: 'neutral', look: 1, keys: [{ at: 'hold', pose: 'cover', expr: 'sick', hands: [[-90, -125], [0, -370]] }] },
        { id: 'kidB', x: 440, y: 1790, s: .8, expr: 'neutral', look: 1, keys: [{ at: 'hold', pose: 'cover', expr: 'grimace', hands: [[-90, -125], [0, -370]] }] }],
      sfx: [{ at: 'noses', name: 'sad', gain: -4 }],
    },
    { at: 'Your skin is covered', bg: 'hovel', bgo: { night: true },
      cam: { s0: 1.4, s1: 1.5, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.55, expr: 'sick', thin: .3, sores: 0, grime: .8,
        keys: [{ at: 'sores', sores: 1 }, { at: 'cough', fx: 'shake', dur: .5, amp: 20 }, { at: 'cough', expr: 'grimace' }, { at: 'day', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'sores', name: 'squish', gain: -6 }, { at: 'cough', name: 'thud', gain: -6 }],
    },
    { at: "Then, a job at the king's palace", bg: 'palace', trans: 'flash', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06, oy: 1400 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: .9, expr: 'shocked', props: ['bucket'], poop: true }],
      overlays: [{ type: 'label', at: 'palace', text: 'HAMPTON COURT', size: 100, y: 130 }],
      sfx: [{ at: 'palace', name: 'fanfare', gain: -6 }],
    },
    { at: 'A toilet with twenty-eight seats', bg: 'easement', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      actors: [
        { id: 'courtA', x: 170, y: 1520, s: 1.0, expr: 'smug', pose: 'hold' },
        { id: 'king', x: 540, y: 1520, s: 1.12, expr: 'smug', pose: 'hips', keys: [{ at: 'seats', fx: 'squash', dur: .3 }] },
        { id: 'courtB', x: 910, y: 1520, s: 1.0, expr: 'happy', pose: 'hold' }],
      front: (t) => easementBench(1330, t),
      overlays: [{ type: 'poster', at: 'twenty-eight', lines: [['28', 'y'], ['SEATS', 'w']], sizes: [170, 110], y: 110 }],
      sfx: [{ at: 'seats', name: 'squish', gain: -4 }],
    },
    { at: 'And you crawl through the drains', bg: 'drain', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'hero', x: 180, y: 1420, s: 1.1, rot: 78, expr: 'sick', pose: 'armsUp', stink: 0, keys: [{ at: 0, x: 320, dur: 2.2, ease: 'linear' }] }],
      front: (t) => gong(1440, t, { cx: 540, amp: 6, lumps: 5 }),
      particles: [{ kind: 'flies', n: 5, cx: 700, cy: 1200, spread: 500, seed: 9 }],
      sfx: [{ at: 'crawl', name: 'squish', gain: -4 }],
    },
    { at: 'One night, your candle goes out', bg: 'cesspit', bgo: { glow: .12, glowX: 700, glowY: 900 }, music: null,
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      actors: [{ id: 'hero', x: 520, y: 1640, s: 1.35, pose: 'wave', props: ['candle'], expr: 'worried', stink: 0, keys: [{ at: 'out', candleOut: 1 }, { at: 'out', expr: 'scared' }] }],
      front: (t, lt, sh) => gong(1640 - 290 * 1.35, t, { cx: 520 }) + rect(-200, -200, W + 400, H + 400, '#000', `opacity="${.6 * prog(t, sh.R('out'), .5)}"`),
      sfx: [{ at: 'out', name: 'whoosh', gain: -8 }],
    },
    { at: "And you don't come up", bg: 'pit_top', bgo: { candle: true },
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      actors: [{ id: 'partner', x: 880, y: 1700, s: 1.2, flip: true, expr: 'worried', pose: 'hold', keys: [{ at: 'come up', expr: 'scared' }] }],
      front: (t) => stroke('M820,1560 Q700,1500 600,1000', '#c8b070', 10),
      sfx: [{ at: 'come up', name: 'sad', gain: -3 }],
    },
    { at: 'Nobody comes to your funeral', bg: 'churchyard', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      front: (t) => PROPS.cross(540, 1600, 1.4),
    },
    { at: 'They can still smell you', bg: 'churchyard',
      cam: { s0: 1.2, s1: 1.3, oy: 1400 },
      front: (t) => PROPS.cross(540, 1600, 1.4) + stink(540, 1500, 1.4, t, 1),
      particles: [{ kind: 'flies', n: 10, cx: 540, cy: 1350, spread: 500, seed: 11 }],
      sfx: [{ at: 'smell', name: 'squish', gain: -6 }],
    },
    { at: 'Today, archaeologists', bg: 'digsite', trans: 'flash', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06, oy: 1400 },
      actors: [
        { id: 'arch', x: 300, y: 1720, s: 1.1, expr: 'happy', pose: 'swing', props: ['tinybrush'], hands: [[-90, -160], [120, -120]] },
        { id: 'arch', x: 760, y: 1700, s: 1.0, flip: true, hair: 'short', expr: 'happy', pose: 'swing', props: ['tinybrush'], hands: [[-90, -160], [120, -120]] }],
      sfx: [{ at: 'brushes', name: 'sparkle', gain: -8 }],
    },
    { at: 'They call it treasure', bg: 'digsite',
      cam: { s0: 1.2, s1: 1.28, oy: 1200 },
      actors: [{ id: 'arch', x: 540, y: 1800, s: 1.35, expr: 'happy', pose: 'wave', props: ['sherd'], keys: [{ at: 'treasure', fx: 'hop', dur: .35, amp: 40 }] }],
      particles: [{ kind: 'sparkles', n: 18, seed: 5 }],
      overlays: [{ type: 'poster', at: 'treasure', lines: [['TREASURE', 'y']], sizes: [150], y: 140 }],
      sfx: [{ at: 'treasure', name: 'sparkle' }],
    },
    { at: 'This is based on a true story', bg: 'tudor_street', bgo: { time: 'night' }, music: 'dark',
      cam: { s0: 1.0, s1: 1.15, oy: 1400 },
      back: (t, lt) => PROPS.gongCart(760 - lt * 40, 1660, .5, t, { roll: 1 }),
      actors: [{ id: 'hero', x: 900 - 0, y: 1660, s: .55, flip: true, expr: 'sad', pose: 'hold', hands: [[-120, -160], [-40, -150]], shadow: false, keys: [{ at: 0, x: 820, dur: 2.2, ease: 'linear' }] }],
    },
    { at: 'Just look up', bg: 'cesspit', bgo: { glow: .1 },
      cam: { s0: 1.3, s1: 1.42, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.4, pose: 'wave', props: ['candle'], expr: 'sad', stink: 0, lookY: -.5,
        keys: [{ at: 'farmer$+0.35', expr: 'scared' }, { at: 'farmer$+0.35', candleOut: 1 }] }],
      front: (t) => gong(1700 - 300 * 1.4, t, { cx: 540 }),
      overlays: [{ type: 'search', at: 'Just look', text: 'GONG FARMER', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'farmer$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
