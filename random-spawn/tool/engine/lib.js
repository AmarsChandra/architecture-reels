// ---------- cartoon drawing library (SVG strings), 1080x1920 canvas ----------
const W = 1080, H = 1920;
const INK = '#1f1815', SW = 7;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeOutBack = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const pulse = (u, at, len = .25) => clamp(1 - Math.abs(u - at) / len); // triangle bump
const blinkAt = (u, times, len = .16) => Math.max(0, ...times.map(t => clamp(1 - Math.abs(u - t) / (len / 2))));
let _id = 0; const uid = p => p + (++_id);
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647);
const g = (inner, tr = '', extra = '') => `<g ${tr ? `transform="${tr}"` : ''} ${extra}>${inner}</g>`;
const rect = (x, y, w, h, fill, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${o.rx ? `rx="${o.rx}"` : ''} ${o.stroke !== false ? `stroke="${o.stroke || INK}" stroke-width="${o.sw || SW}"` : ''} ${o.op != null ? `opacity="${o.op}"` : ''}/>`;
const path = (d, fill, o = {}) => `<path d="${d}" fill="${fill || 'none'}" ${o.stroke !== false ? `stroke="${o.stroke || INK}" stroke-width="${o.sw || SW}" stroke-linejoin="round" stroke-linecap="round"` : ''} ${o.op != null ? `opacity="${o.op}"` : ''} ${o.extra || ''}/>`;
const circ = (x, y, r, fill, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${o.stroke !== false ? `stroke="${o.stroke || INK}" stroke-width="${o.sw || SW}"` : ''} ${o.op != null ? `opacity="${o.op}"` : ''}/>`;
const ell = (x, y, rx, ry, fill, o = {}) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${o.stroke !== false ? `stroke="${o.stroke || INK}" stroke-width="${o.sw || SW}"` : ''} ${o.op != null ? `opacity="${o.op}"` : ''}/>`;
const text = (x, y, s, size, fill, o = {}) => `<text x="${x}" y="${y}" font-family="${o.font || 'Delius'}" font-size="${size}" fill="${fill}" text-anchor="${o.anchor || 'middle'}" ${o.weight ? `font-weight="${o.weight}"` : ''} ${o.ls ? `letter-spacing="${o.ls}"` : ''} ${o.op != null ? `opacity="${o.op}"` : ''} ${o.stroke ? `stroke="${o.stroke}" stroke-width="${o.sw || 6}" paint-order="stroke"` : ''}>${s}</text>`;
const full = fill => `<rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="${fill}"/>`;
const linGrad = (stops, x2 = 0, y2 = 1) => { const id = uid('lg'); return { id, def: `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" ${a != null ? `stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`, url: `url(#${id})` }; };
const radGrad = (stops, cx = .5, cy = .5, r = .5) => { const id = uid('rg'); return { id, def: `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" ${a != null ? `stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`, url: `url(#${id})` }; };
const defs = (...d) => `<defs>${d.join('')}</defs>`;
const skyGrad = (top, bot, mid) => { const gr = linGrad(mid ? [[0, top], [.6, mid], [1, bot]] : [[0, top], [1, bot]]); return `<defs>${gr.def}</defs><rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="${gr.url}"/>`; };
const glow = (x, y, r, color, a = .6) => { const gr = radGrad([[0, color, a], [1, color, 0]]); return `<defs>${gr.def}</defs><circle cx="${x}" cy="${y}" r="${r}" fill="${gr.url}"/>`; };
const mixHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };

// ---------- backgrounds ----------
function mountains(baseY, o = {}) {
  const r = rnd(o.seed || 7); const n = o.n || 6; let pts = [], snow = '';
  const col = o.color || '#7d8288', snowC = o.snow || '#eef0f2';
  const step = (W + 400) / n; let x = -200;
  pts.push(`M -300 ${baseY + 400} L -300 ${baseY}`);
  for (let i = 0; i < n; i++) {
    const px = x + step * (.3 + r() * .4), h = (o.h || 420) * (.6 + r() * .55), py = baseY - h;
    pts.push(`L ${px} ${py}`);
    const sw = h * .22, sh = h * .26;
    snow += path(`M ${px} ${py} L ${px + sw * .72} ${py + sh} L ${px + sw * .25} ${py + sh * .8} L ${px} ${py + sh * 1.05} L ${px - sw * .3} ${py + sh * .78} L ${px - sw * .72} ${py + sh} Z`, snowC, { sw: 5 });
    x += step; pts.push(`L ${x} ${baseY - (o.h || 420) * (.15 + r() * .2)}`);
  }
  pts.push(`L ${W + 300} ${baseY} L ${W + 300} ${baseY + 400} Z`);
  return path(pts.join(' '), col, { sw: 6 }) + snow;
}
function stars(n = 90, seed = 3, op = .8) { const r = rnd(seed); let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${r() * W}" cy="${r() * H * .6}" r="${.8 + r() * 2.2}" fill="#fff" opacity="${op * (.3 + r() * .7)}"/>`; return s; }
function planks(fill = '#7a5a3e', dark = '#5e432c', y0 = -200, y1 = H + 200) {
  let s = rect(-200, y0, W + 400, y1 - y0, fill, { stroke: false });
  for (let x = -200; x < W + 200; x += 135) s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${dark}" stroke-width="6"/>` + `<circle cx="${x + 30}" cy="${y0 + 300}" r="5" fill="${dark}"/><circle cx="${x + 100}" cy="${y0 + 1100}" r="5" fill="${dark}"/>`;
  return s;
}
function bricks(fill = '#8b7a66', line = '#6f604f') {
  let s = full(fill);
  for (let y = -200, row = 0; y < H + 200; y += 70, row++) {
    s += `<line x1="-200" y1="${y}" x2="${W + 200}" y2="${y}" stroke="${line}" stroke-width="4" opacity=".55"/>`;
    for (let x = -200 + (row % 2) * 80; x < W + 200; x += 160) s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 70}" stroke="${line}" stroke-width="4" opacity=".55"/>`;
  }
  return s;
}
function tiles(fill = '#b9b4a4', line = '#9a9584', y0 = -200, y1 = H + 200, size = 90) {
  let s = rect(-200, y0, W + 400, y1 - y0, fill, { stroke: false });
  for (let y = y0; y < y1; y += size) s += `<line x1="-200" y1="${y}" x2="${W + 200}" y2="${y}" stroke="${line}" stroke-width="4"/>`;
  for (let x = -200; x < W + 200; x += size) s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${line}" stroke-width="4"/>`;
  return s;
}
function vignette(strength = .75, color = '#000') { const gr = radGrad([[0, color, 0], [.55, color, 0], [1, color, strength]], .5, .5, .75); return `<defs>${gr.def}</defs><rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="${gr.url}"/>`; }
function tint(color, a) { return `<rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="${color}" opacity="${a}"/>`; }

// Bavarian house: x = center, y = ground
function house(x, y, s = 1, o = {}) {
  const wall = o.wall || '#ece4d2', roof = o.roof || '#8e3b2a', timber = o.timber || '#5a3b25', lit = o.lit;
  const win = lit ? '#f4c55a' : (o.win || '#3d4a58');
  let h = '';
  h += path(`M -190 0 L -190 -300 L 190 -300 L 190 0 Z`, wall);
  // timber framing
  h += `<g stroke="${timber}" stroke-width="12" stroke-linecap="square">` +
    `<line x1="-190" y1="-150" x2="190" y2="-150"/><line x1="-60" y1="-300" x2="-60" y2="-150"/><line x1="60" y1="-300" x2="60" y2="-150"/>` +
    `<line x1="-190" y1="-300" x2="-60" y2="-150"/><line x1="190" y1="-300" x2="60" y2="-150"/></g>`;
  // roof
  h += path(`M -240 -290 L 0 -520 L 240 -290 Z`, roof);
  h += path(`M -110 -330 L 110 -330 L 110 -420 L 0 -470 L -110 -420 Z`, wall, { sw: 5 });
  h += rect(-35, -420, 70, 70, win, { sw: 5 });
  // windows
  for (const wx of [-125, 125]) {
    h += rect(wx - 38, -255, 76, 80, win, { sw: 6 });
    h += rect(wx - 66, -255, 26, 80, o.shutter || '#4f6b4a', { sw: 5 }) + rect(wx + 40, -255, 26, 80, o.shutter || '#4f6b4a', { sw: 5 });
    h += rect(wx - 45, -130, 90, 75, win, { sw: 6 });
    if (!o.noFlowers) { h += rect(wx - 55, -60, 110, 22, '#6b4a2e', { sw: 5 }); for (let k = 0; k < 5; k++) h += circ(wx - 44 + k * 22, -66, 10, k % 2 ? '#d9473a' : '#e9a23b', { sw: 3 }); }
  }
  h += rect(-35, -125, 70, 125, o.door || '#5a3b25', { sw: 6 });
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function pine(x, y, s = 1, c = '#2f4a3a') { return g(path('M 0 -260 L 70 -120 L 40 -120 L 95 0 L -95 0 L -40 -120 L -70 -120 Z', c, { sw: 6 }) + rect(-14, 0, 28, 40, '#4a3424', { sw: 5 }), `translate(${x},${y}) scale(${s})`); }
function fenceLine(y, o = {}) { // posts + barbed wire horizontally
  const c = o.color || INK; let s = '';
  for (let x = -100 + (o.offset || 0); x < W + 150; x += o.gap || 220) s += rect(x - 9, y - (o.h || 260), 18, (o.h || 260) + 40, o.post || '#4a3a2c', { sw: 5 });
  for (let k = 0; k < (o.strands || 4); k++) {
    const yy = y - (o.h || 260) + 25 + k * ((o.h || 260) - 40) / ((o.strands || 4) - 1);
    s += `<path d="M -200 ${yy} Q ${W / 2} ${yy + 18} ${W + 200} ${yy}" stroke="${c}" stroke-width="4" fill="none"/>`;
    for (let x = -100; x < W + 150; x += 55) s += `<path d="M ${x - 9} ${yy - 9} L ${x + 9} ${yy + 9} M ${x + 9} ${yy - 9} L ${x - 9} ${yy + 9}" stroke="${c}" stroke-width="4"/>`;
  }
  return s;
}

// ---------- people ----------
const SKIN = '#e8cfae', SKIN_D = '#c9ab88';
function eye(x, y, o) {
  const id = uid('ec'); const rx = o.rx || 38, ry = o.ry || 33;
  let s = '';
  s += ell(x, y + 8, rx + 16, ry + 15, o.bag || '#5c4c45', { stroke: false, op: o.bagOp != null ? o.bagOp : .42 });
  s += `<defs><clipPath id="${id}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath></defs>`;
  s += ell(x, y, rx, ry, o.glass ? '#f4f6f7' : '#fbf8f2', { sw: 5 });
  const px = x + (o.lx || 0) * rx * .55, py = y + (o.ly || 0) * ry * .5;
  const pr = o.pr || 13;
  let inner = '';
  if (o.glass) inner += circ(px * 0 + x, y, pr + 7, '#9fb2bf', { sw: 3 }) + circ(x, y, pr - 3, '#31373c', { stroke: false }) + `<ellipse cx="${x - 9}" cy="${y - 11}" rx="9" ry="6" fill="#fff" opacity="${.85 + (o.glint || 0) * .15}"/>` + (o.glint ? `<circle cx="${x - 9}" cy="${y - 11}" r="${10 + 26 * o.glint}" fill="#fff" opacity="${.5 * o.glint}"/>` : '');
  else inner += circ(px, py, pr, '#211a17', { stroke: false }) + circ(px - pr * .35, py - pr * .4, pr * .32, '#fff', { stroke: false });
  const b = clamp(o.blink || 0);
  if (b > 0) inner += `<rect x="${x - rx - 5}" y="${y - ry - 5}" width="${2 * rx + 10}" height="${(2 * ry + 10) * b}" fill="${o.skin || SKIN}"/><path d="M ${x - rx} ${y - ry + (2 * ry) * b} Q ${x} ${y - ry + (2 * ry) * b + 10} ${x + rx} ${y - ry + (2 * ry) * b}" stroke="${INK}" stroke-width="5" fill="none"/>`;
  if (o.lid) inner += `<rect x="${x - rx - 5}" y="${y - ry - 5}" width="${2 * rx + 10}" height="${(2 * ry + 10) * o.lid}" fill="${o.skin || SKIN}"/><line x1="${x - rx}" y1="${y - ry + 2 * ry * o.lid}" x2="${x + rx}" y2="${y - ry + 2 * ry * o.lid}" stroke="${INK}" stroke-width="5"/>`;
  s += `<g clip-path="url(#${id})">${inner}</g>`;
  s += ell(x, y, rx, ry, 'none', { sw: 5 });
  return s;
}
/* person(o): bust, neck base at (o.x,o.y), scale o.s.
   o.hair: boy|teen|man|bald|woman|scarf|braids; o.age: 0..1 wrinkles; o.look:[dx,dy]; o.blink; o.blinkR (right eye only);
   o.glass: right eye is glass; o.mouth: flat|smile|open|sad|o|grim|whisper; o.brow: worried|angry|neutral|raised; o.tear (0..1 progress) */
function person(o) {
  const skin = o.skin || SKIN, shade = o.skinD || SKIN_D, shirt = o.shirt || '#5b7a5a', hc = o.hairC || '#d9b65a';
  const lx = (o.look || [0, 0])[0], ly = (o.look || [0, 0])[1];
  let s = '';
  // torso
  s += path('M -250 330 C -250 200 -200 140 -70 118 L 70 118 C 200 140 250 200 250 330 L 250 520 L -250 520 Z', shirt);
  if (o.suspenders) s += path('M -120 140 L -95 520 M 120 140 L 95 520', 'none', { stroke: o.suspenders, sw: 26 }) + path('M -120 140 L -95 520 M 120 140 L 95 520', 'none', { sw: 5 });
  if (o.cardigan) s += path('M -70 118 L 0 300 L 70 118', o.cardigan, { sw: 6 }) + circ(0, 340, 9, '#3a2a20', { sw: 3 }) + circ(0, 400, 9, '#3a2a20', { sw: 3 });
  // collar
  if (o.collar !== false) s += path('M -72 112 L -10 190 L -95 175 Z', o.collarC || '#ece6d8', { sw: 6 }) + path('M 72 112 L 10 190 L 95 175 Z', o.collarC || '#ece6d8', { sw: 6 });
  // neck
  s += path('M -48 -50 L -48 128 Q 0 170 48 128 L 48 -50 Z', skin, { sw: 6 });
  s += path('M -48 -10 Q 0 30 48 -10 L 48 20 Q 0 55 -48 20 Z', shade, { stroke: false, op: .7 });
  if (o.age > .5) s += path('M -18 40 L -12 100 M 18 40 L 12 100', 'none', { sw: 4 });
  // hair back (woman long)
  if (o.hair === 'woman') s += path('M -150 -230 C -175 -60 -150 40 -120 80 L 120 80 C 150 40 175 -60 150 -230 Z', hc, { sw: 6 });
  if (o.hair === 'scarf') s += path('M -165 -210 C -185 -40 -150 60 -110 110 L 110 110 C 150 60 185 -40 165 -210 Z', o.scarfC || '#6d4a4a', { sw: 6 });
  // ears
  s += ell(-128, -170, 32, 50, skin, { sw: 6 }) + ell(128, -170, 32, 50, skin, { sw: 6 });
  s += path('M -135 -195 Q -115 -170 -132 -145', 'none', { sw: 4 }) + path('M 135 -195 Q 115 -170 132 -145', 'none', { sw: 4 });
  // head
  const chin = o.long ? -10 : -35;
  s += path(`M 0 -360 C 98 -360 130 -285 130 -195 C 130 -95 72 ${chin} 0 ${chin} C -72 ${chin} -130 -95 -130 -195 C -130 -285 -98 -360 0 -360 Z`, skin, { sw: 7 });
  // cheek shading
  s += path(`M -118 -150 Q -100 -70 -30 ${chin + 8}`, 'none', { stroke: shade, sw: 10, op: .6 }) + path(`M 118 -150 Q 100 -70 30 ${chin + 8}`, 'none', { stroke: shade, sw: 10, op: .6 });
  if (o.stubble) s += path(`M -100 -110 C -90 -50 -40 ${chin + 2} 0 ${chin + 2} C 40 ${chin + 2} 90 -50 100 -110 C 70 -85 -70 -85 -100 -110 Z`, '#8f7a64', { stroke: false, op: .35 });
  // wrinkles
  if (o.age) {
    const a = o.age;
    s += path('M -70 -300 Q 0 -315 70 -300 M -60 -275 Q 0 -288 60 -275', 'none', { sw: 4, op: a });
    s += path('M -95 -195 L -112 -185 M -95 -180 L -110 -168 M 95 -195 L 112 -185 M 95 -180 L 110 -168', 'none', { sw: 4, op: a });
    s += path('M -40 -128 Q -62 -95 -55 -70 M 40 -128 Q 62 -95 55 -70', 'none', { sw: 5, op: a });
  }
  // eyes
  const glint = o.glint || 0;
  s += eye(-52, -200, { lx, ly, blink: o.blink, skin, bagOp: o.bagOp, lid: o.lid, pr: o.pr });
  s += eye(52, -200, { lx, ly, blink: o.glass ? 0 : (o.blinkR != null ? o.blinkR : o.blink), glass: o.glass, glint, skin, bagOp: o.bagOp, lid: o.glass ? 0 : o.lid, pr: o.pr });
  // brows
  const br = o.brow || 'neutral';
  const B = { neutral: ['M -88 -255 Q -55 -268 -20 -258', 'M 20 -258 Q 55 -268 88 -255'], worried: ['M -88 -248 Q -55 -258 -22 -275', 'M 22 -275 Q 55 -258 88 -248'], angry: ['M -88 -270 Q -55 -262 -22 -245', 'M 22 -245 Q 55 -262 88 -270'], raised: ['M -88 -270 Q -55 -290 -20 -275', 'M 20 -275 Q 55 -290 88 -270'] }[br];
  const bc = o.browC || (o.hair === 'bald' ? '#d8d2c8' : mixHex(hc, '#3a2a1a', .4));
  s += path(B[0], 'none', { stroke: bc, sw: 11 }) + path(B[1], 'none', { stroke: bc, sw: 11 });
  // nose
  s += path('M -4 -175 C -10 -150 -26 -128 -12 -118 Q 0 -112 14 -120', 'none', { sw: 5 });
  // mouth
  const m = o.mouth || 'flat', my = -82;
  const M = {
    flat: `M -32 ${my} Q 0 ${my + 4} 32 ${my}`, smile: `M -45 ${my - 8} Q 0 ${my + 22} 45 ${my - 8}`, sad: `M -34 ${my + 8} Q 0 ${my - 8} 34 ${my + 8}`,
    grim: `M -40 ${my} L 40 ${my}`,
  };
  if (M[m]) s += path(M[m], 'none', { sw: 6 });
  if (m === 'open') s += ell(0, my + 2, 20, 24, '#4a2620', { sw: 5 });
  if (m === 'o') s += ell(0, my, 13, 15, '#4a2620', { sw: 5 });
  if (m === 'whisper') { const op = o.mouthOpen || 0; s += path(`M -28 ${my} Q 0 ${my - 6} 28 ${my} Q 0 ${my + 6 + 16 * op} -28 ${my} Z`, '#4a2620', { sw: 5 }); }
  if (m === 'smirk') s += path(`M -34 ${my + 2} Q 10 ${my + 10} 42 ${my - 12}`, 'none', { sw: 6 });
  // mustache
  if (o.mustache) s += path(`M -70 ${my - 18} C -40 ${my - 45} -10 ${my - 32} 0 ${my - 26} C 10 ${my - 32} 40 ${my - 45} 70 ${my - 18} C 40 ${my - 26} 10 ${my - 14} 0 ${my - 18} C -10 ${my - 14} -40 ${my - 26} -70 ${my - 18} Z`, o.mustache);
  // hair front
  const HAIR = {
    boy: 'M -136 -205 C -150 -330 -80 -385 0 -385 C 80 -385 150 -330 136 -205 C 120 -250 110 -268 90 -282 C 40 -262 -40 -262 -95 -290 C -112 -265 -125 -240 -136 -205 Z',
    teen: 'M -136 -215 C -150 -340 -80 -392 10 -390 C 95 -388 150 -330 136 -215 C 125 -255 110 -280 80 -295 C 30 -300 -20 -282 -60 -300 C -95 -290 -120 -255 -136 -215 Z',
    man: 'M -134 -225 C -145 -340 -80 -385 5 -385 C 90 -385 145 -335 134 -225 C 122 -270 105 -300 70 -308 C 20 -318 -30 -300 -80 -312 C -108 -295 -125 -265 -134 -225 Z',
    bald: 'M -136 -175 C -145 -230 -128 -262 -112 -280 C -110 -250 -112 -215 -118 -180 Z M 136 -175 C 145 -230 128 -262 112 -280 C 110 -250 112 -215 118 -180 Z',
    woman: 'M -150 -200 C -160 -330 -85 -385 0 -385 C 85 -385 160 -330 150 -200 C 135 -260 110 -300 50 -318 C 20 -300 -30 -300 -60 -318 C -110 -300 -135 -260 -150 -200 Z',
    braids: 'M -138 -200 C -150 -330 -85 -385 0 -385 C 85 -385 150 -330 138 -200 C 125 -260 95 -300 0 -305 C -95 -300 -125 -260 -138 -200 Z',
  };
  if (o.hair === 'scarf') {
    s += path('M -158 -170 C -175 -330 -95 -400 0 -400 C 95 -400 175 -330 158 -170 C 130 -260 90 -300 0 -305 C -90 -300 -130 -260 -158 -170 Z', o.scarfC || '#6d4a4a', { sw: 7 });
    s += path('M -100 -360 Q 0 -330 100 -360', 'none', { stroke: '#00000033', sw: 6 });
  } else if (HAIR[o.hair]) s += path(HAIR[o.hair], hc, { sw: 7 });
  if (o.hair === 'braids') s += path('M -140 -150 C -165 -40 -150 60 -150 150', 'none', { stroke: hc, sw: 34 }) + path('M 140 -150 C 165 -40 150 60 150 150', 'none', { stroke: hc, sw: 34 });
  // tear
  if (o.tear) { const ty = lerp(-160, -40, clamp(o.tear)); s += path(`M -60 -170 Q -66 ${(ty - 170) / 2} -62 ${ty}`, 'none', { stroke: '#bfe0f0', sw: 7, op: .85 }) + path(`M -62 ${ty - 16} C -74 ${ty} -70 ${ty + 14} -62 ${ty + 14} C -54 ${ty + 14} -50 ${ty} -62 ${ty - 16} Z`, '#cfeaf7', { sw: 3 }); }
  if (o.sweat) s += path('M 108 -275 C 92 -250 96 -232 110 -232 C 124 -232 126 -250 108 -275 Z', '#cfeaf7', { sw: 4 });
  return g(s, `translate(${o.x},${o.y}) scale(${o.s || 1})${o.rot ? ` rotate(${o.rot})` : ''}`);
}
// small full-body figure (silhouette-ish), feet at (x,y)
function figure(x, y, s = 1, o = {}) {
  const c = o.color || '#3d4f66', sk = o.skin || SKIN; let f = '';
  const sw = o.walk ? Math.sin(o.walk) * 14 : 0;
  f += path(`M -18 -150 L ${-22 - sw} 0 M 18 -150 L ${22 + sw} 0`, 'none', { stroke: o.pants || '#2a2f3a', sw: 26 });
  f += path('M -42 -300 Q 0 -315 42 -300 L 48 -140 L -48 -140 Z', c, { sw: 5 });
  if (o.sack) f += path('M -42 -390 C -50 -340 -40 -305 0 -300 C 40 -305 50 -340 42 -390 C 30 -420 -30 -420 -42 -390 Z', '#b59a6a', { sw: 5 }) + path('M -30 -308 Q 0 -298 30 -308', 'none', { stroke: '#5a4630', sw: 6 }) + path('M -20 -372 l 8 4 M 10 -360 l 9 -3 M -6 -340 l 6 6', 'none', { stroke: '#7a6040', sw: 4 });
  else f += circ(0, -345, 42, o.headC || sk, { sw: 5 }) + (o.hairC ? path('M -42 -350 C -42 -400 42 -400 42 -350 C 30 -372 -30 -372 -42 -350 Z', o.hairC, { sw: 5 }) : '');
  if (o.hoe) f += path('M 40 -250 L 110 10 M 95 -10 L 140 20', 'none', { stroke: '#5a3b25', sw: 10 });
  return g(f, `translate(${x},${y}) scale(${s})`);
}
function silhouette(x, y, s = 1, c = '#0e0b0a', o = {}) { // bust silhouette
  return g(path('M -250 330 C -250 200 -200 140 -70 118 L -48 128 L -48 -40 C -110 -60 -130 -120 -130 -195 C -130 -285 -98 -360 0 -360 C 98 -360 130 -285 130 -195 C 130 -120 110 -60 48 -40 L 48 128 L 70 118 C 200 140 250 200 250 330 L 250 700 L -250 700 Z', c, { stroke: o.stroke || false, sw: 6 }) + (o.eyes ? circ(52, -200, 14, o.eyes, { stroke: false }) + glow(52, -200, 60, o.eyes, .7) + (o.both ? circ(-52, -200, 14, o.eyes, { stroke: false }) + glow(-52, -200, 60, o.eyes, .7) : '') : ''), `translate(${x},${y}) scale(${s})`);
}
function hand(x, y, s = 1, rot = 0, o = {}) { // open palm up, wrist at bottom
  const sk = o.skin || SKIN; let h = '';
  h += path('M -60 120 L -70 260 L 70 260 L 60 120 Z', o.sleeve || '#5b7a5a', { sw: 6 });
  const fingers = [[-58, -30, -8], [-22, -55, -2], [16, -58, 3], [52, -40, 9]];
  for (const [fx, fy, r] of fingers) h += g(rect(-18, -110, 36, 125, sk, { rx: 18, sw: 6 }), `translate(${fx},${fy + 40}) rotate(${r})`);
  h += path('M -80 -10 C -85 80 -60 140 0 140 C 60 140 85 80 80 -10 C 40 -30 -40 -30 -80 -10 Z', sk, { sw: 6 });
  h += g(rect(-18, -95, 36, 110, sk, { rx: 18, sw: 6 }), `translate(-80,60) rotate(-50)`);
  h += path('M -40 40 Q 0 70 45 30', 'none', { sw: 4, op: .6 });
  return g(h, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function pointHand(x, y, s = 1, rot = 0, o = {}) { // index finger pointing up (rot to aim)
  const sk = o.skin || SKIN; let h = '';
  if (o.sleeve) h += path('M -70 120 L -80 420 L 80 420 L 70 120 Z', o.sleeve, { sw: 6 });
  h += path('M -75 -20 C -80 90 -60 140 0 140 C 60 140 80 90 75 -20 C 40 -40 -40 -40 -75 -20 Z', sk, { sw: 6 });
  h += rect(-30, -190, 50, 190, sk, { rx: 25, sw: 6 });
  h += path('M -14 -175 Q -5 -186 6 -175', 'none', { sw: 4 });
  h += path('M -60 -20 Q -20 0 60 -15 M -55 20 Q -10 40 60 25', 'none', { sw: 4, op: .5 });
  h += g(rect(-16, -70, 32, 90, sk, { rx: 16, sw: 6 }), 'translate(-70,40) rotate(-55)');
  return g(h, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function phone(x, y, s, inner) { return g(rect(-230, -440, 460, 880, '#1a1a1e', { rx: 50, sw: 8 }) + rect(-200, -400, 400, 800, '#26262c', { rx: 26, stroke: false }) + inner, `translate(${x},${y}) scale(${s})`); }
function kidIcon(x, y, s = 1, c = '#e9a23b') { return g(circ(0, -60, 22, c, { sw: 4 }) + path('M -30 0 Q -30 -35 0 -35 Q 30 -35 30 0 Z', c, { sw: 4 }), `translate(${x},${y}) scale(${s})`); }
