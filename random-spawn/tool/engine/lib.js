// ---------- cartoon drawing library (SVG strings), 1080x1920 canvas ----------
const W = 1080, H = 1920;
const INK = '#160c0d', SW = 7;
const B = (inner, sd = 5) => `<g filter="url(#bb${sd})">${inner}</g>`;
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
function planks(fill = '#6e5640', dark = '#54402e', y0 = -200, y1 = H + 200, blur = 5) {
  let s = rect(-200, y0, W + 400, y1 - y0, fill, { stroke: false });
  const r = rnd(17);
  for (let x = -200; x < W + 200; x += 135) {
    s += `<rect x="${x + 6}" y="${y0}" width="123" height="${y1 - y0}" fill="${mixHex(fill, r() > .5 ? '#000000' : '#ffffff', r() * .06)}"/>`;
    s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${dark}" stroke-width="6"/>` + `<path d="M ${x + 40} ${y0 + 200 + r() * 600} q 20 30 0 60" stroke="${dark}" stroke-width="4" fill="none"/>`;
  }
  return B(s, blur);
}
function bricks(fill = '#7a6955', line = '#5e5040', blur = 5) {
  let s = full(fill); const r = rnd(23);
  for (let y = -200, row = 0; y < H + 200; y += 74, row++) {
    for (let x = -260 + (row % 2) * 85 + r() * 10; x < W + 200; x += 170) {
      const w = 150 + r() * 12, h = 60 + r() * 6;
      s += `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="14" fill="${mixHex(fill, r() > .5 ? '#ffffff' : '#000000', r() * .07)}" stroke="${line}" stroke-width="4"/>`;
    }
  }
  return B(s, blur);
}
function tiles(fill = '#8a8274', line = '#6e675b', y0 = -200, y1 = H + 200, size = 90, blur = 5) {
  let s = rect(-200, y0, W + 400, y1 - y0, fill, { stroke: false }); const r = rnd(31);
  for (let y = y0; y < y1; y += size) for (let x = -200; x < W + 200; x += size) s += `<rect x="${x + 3}" y="${y + 3}" width="${size - 6}" height="${size - 6}" rx="8" fill="${mixHex(fill, '#ffffff', r() * .06)}" stroke="${line}" stroke-width="3"/>`;
  return B(s, blur);
}
function clouds(y0 = 120, n = 6, c = '#eef2f1', op = .85, seed = 4) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) { const y = y0 + i * 95 + r() * 30, x = -100 + r() * 700, w = 380 + r() * 520, h = 26 + r() * 14;
    s += `<path d="M ${x} ${y} L ${x + w * .12} ${y - h} L ${x + w} ${y - h * .55} L ${x + w * .2} ${y + h * .35} Z" fill="${c}" opacity="${op}"/>`; }
  return s;
}
function spot(x = 540, y = 760, r = 760, c = '#f3dcb4', a = .32) { return glow(x, y, r, c, a); }
function vignette(strength = .75, color = '#000') { const gr = radGrad([[0, color, 0], [.55, color, 0], [1, color, strength]], .5, .5, .75); return `<defs>${gr.def}</defs><rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="${gr.url}"/>`; }
function tint(color, a) { return `<rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="${color}" opacity="${a}"/>`; }

// Bavarian house: x = center, y = ground
function house(x, y, s = 1, o = {}) {
  const wall = o.wall || '#dcd2c0', roof = o.roof || '#74463a', timber = o.timber || '#4a3424', lit = o.lit;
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
    h += rect(wx - 66, -255, 26, 80, o.shutter || '#4f5e4c', { sw: 5 }) + rect(wx + 40, -255, 26, 80, o.shutter || '#4f5e4c', { sw: 5 });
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

// ---------- people (cel-shaded, reference palette) ----------
const SKIN = '#d5c2b3', SKIN_L = '#f2e9dd', SKIN_S = '#ab9a8f', SKIN_SS = '#88776e', SOCK = '#64564f', SOCK_D = '#413633';
const SKIN_D = SKIN_S;
const thin = (d, c = INK, w = 3.5, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
const poly = (pts, fill, op = 1) => `<polygon points="${pts}" fill="${fill}" opacity="${op}"/>`;
const shade = (c, k = .3) => mixHex(c, '#000000', k);

function eye(x, y, o) {
  const rx = o.rx || 46, ry = o.ry || 30, side = o.side || 1; // side: -1 left eye, 1 right eye (outer corner direction)
  const bag = o.bagOp != null ? o.bagOp : .5, k = clamp(bag * 1.6, .25, 1);
  let s = '';
  // layered sockets (shaped, extend below into bags)
  s += path(`M ${x - rx - 22} ${y - 6} C ${x - rx - 18} ${y - ry - 26} ${x + rx + 18} ${y - ry - 26} ${x + rx + 22} ${y - 6} C ${x + rx + 26} ${y + ry + 40} ${x - rx - 26} ${y + ry + 40} ${x - rx - 22} ${y - 6} Z`, SKIN_S, { stroke: false, op: .75 * k });
  s += path(`M ${x - rx - 12} ${y - 2} C ${x - rx - 8} ${y - ry - 16} ${x + rx + 8} ${y - ry - 16} ${x + rx + 12} ${y - 2} C ${x + rx + 14} ${y + ry + 26} ${x - rx - 14} ${y + ry + 26} ${x - rx - 12} ${y - 2} Z`, SOCK, { stroke: false, op: .85 * k });
  s += path(`M ${x - rx - 5} ${y} C ${x - rx} ${y - ry - 8} ${x + rx} ${y - ry - 8} ${x + rx + 5} ${y} C ${x + rx + 4} ${y + ry + 14} ${x - rx - 4} ${y + ry + 14} ${x - rx - 5} ${y} Z`, SOCK_D, { stroke: false, op: .8 * k });
  // bag crease lines
  s += thin(`M ${x - rx + 4} ${y + ry + 20} Q ${x} ${y + ry + 32} ${x + rx - 4} ${y + ry + 20}`, INK, 3, .55 * k);
  // almond eye
  const almond = `M ${x - rx} ${y + 2} C ${x - rx * .55} ${y - ry * 1.15} ${x + rx * .55} ${y - ry * 1.15} ${x + rx} ${y + 2} C ${x + rx * .5} ${y + ry * .95} ${x - rx * .5} ${y + ry * .95} ${x - rx} ${y + 2} Z`;
  const id = uid('ec');
  s += `<defs><clipPath id="${id}"><path d="${almond}"/></clipPath></defs>`;
  s += path(almond, o.glass ? '#f6f6f3' : '#f6efe4', { stroke: false });
  const px = x + (o.lx || 0) * rx * .45, py = y + 2 + (o.ly || 0) * ry * .35;
  const ir = (o.pr ? o.pr * 1.45 : 19);
  let inner = '';
  if (o.glass) inner += circ(x, y + 2, 21, '#b4c0c6', { sw: 3 }) + circ(x, y + 2, 9, '#4a5258', { stroke: false }) + `<ellipse cx="${x - 8}" cy="${y - 7}" rx="8" ry="5" fill="#fff" opacity=".9"/>` + (o.glint ? `<circle cx="${x - 8}" cy="${y - 7}" r="${10 + 30 * o.glint}" fill="#fff" opacity="${.55 * o.glint}"/>` : '');
  else inner += circ(px, py, ir, o.iris || '#6a5a50', { stroke: INK, sw: 3 }) + circ(px, py, ir * .48, INK, { stroke: false }) + circ(px - ir * .38, py - ir * .42, ir * .26, '#fff', { stroke: false });
  // upper-lid shadow inside the eye
  inner += path(`M ${x - rx} ${y - ry} L ${x + rx} ${y - ry} L ${x + rx} ${y - ry * .55} Q ${x} ${y - ry * .85} ${x - rx} ${y - ry * .55} Z`, SOCK_D, { stroke: false, op: .25 });
  const b = clamp(o.blink || 0), lid = Math.max(b, o.lid || 0);
  if (lid > 0) { const ly = y - ry * 1.1 + (ry * 2.1) * lid; inner += `<rect x="${x - rx - 4}" y="${y - ry - 12}" width="${2 * rx + 8}" height="${ly - (y - ry - 12)}" fill="${mixHex(SKIN, SOCK, .45)}"/>` + `<path d="M ${x - rx} ${ly - 4} Q ${x} ${ly + 8} ${x + rx} ${ly - 4}" stroke="${INK}" stroke-width="5" fill="none"/>`; }
  s += `<g clip-path="url(#${id})">${inner}</g>`;
  // outlines: thick upper lid, thin lower, lash flick at outer corner
  s += thin(`M ${x - rx} ${y + 2} C ${x - rx * .55} ${y - ry * 1.15} ${x + rx * .55} ${y - ry * 1.15} ${x + rx} ${y + 2}`, INK, 7);
  s += thin(`M ${x - rx} ${y + 2} C ${x - rx * .5} ${y + ry * .95} ${x + rx * .5} ${y + ry * .95} ${x + rx} ${y + 2}`, INK, 3.5);
  const ox = x + side * rx;
  s += thin(`M ${ox} ${y + 1} L ${ox + side * 12} ${y - 8}`, INK, 4);
  return s;
}

/* person(o): bust, neck base at (o.x,o.y), scale o.s.  Same options as before. */
function person(o) {
  const skin = o.skin || SKIN, sh = o.skin ? shade(o.skin, .2) : SKIN_S, hi = o.skin ? mixHex(o.skin, '#ffffff', .45) : SKIN_L;
  const shirt = o.shirt || '#5b6a58', hc = o.hairC || '#8a7a5a';
  const lx = (o.look || [0, 0])[0], ly = (o.look || [0, 0])[1];
  const chin = o.long ? -10 : -30;
  let s = '';
  // ---- torso with flat diagonal shadow
  const torso = 'M -250 330 C -250 200 -200 140 -70 118 L 70 118 C 200 140 250 200 250 330 L 250 560 L -250 560 Z';
  const tid = uid('tc');
  s += `<defs><clipPath id="${tid}"><path d="${torso}"/></clipPath></defs>`;
  s += path(torso, shirt);
  let tin = poly('60,100 300,100 300,600 150,600', shade(shirt, .32), 1);
  if (o.suspenders) tin += thin('M -120 140 L -95 560 M 120 140 L 95 560', o.suspenders, 26) + thin('M -134 140 L -109 560 M -106 140 L -81 560 M 106 140 L 81 560 M 134 140 L 109 560', INK, 3);
  if (o.cardigan) tin += poly('-75,110 0,330 75,110 120,118 60,560 -60,560 -120,118', o.cardigan) + poly('40,200 120,118 260,200 260,560 60,560', shade(o.cardigan, .3)) + circ(0, 380, 9, INK, { stroke: false }) + circ(0, 450, 9, INK, { stroke: false });
  s += `<g clip-path="url(#${tid})">${tin}</g>` + path(torso, 'none');
  if (o.cardigan) s += thin('M -75 112 L 0 330 L 75 112', INK, 5);
  if (o.collar !== false) { const cc = o.collarC || '#e6dccb'; s += path('M -70 108 L -8 200 L -105 182 Z', cc, { sw: 5 }) + path('M 70 108 L 8 200 L 105 182 Z', shade(cc, .18), { sw: 5 }); }
  // ---- neck: long, tendon lines, shadow under jaw
  const neck = 'M -44 -60 L -44 132 Q 0 160 44 132 L 44 -60 Z';
  const nid = uid('nc');
  s += `<defs><clipPath id="${nid}"><path d="${neck}"/></clipPath></defs>`;
  s += path(neck, skin, { sw: 6 });
  s += `<g clip-path="url(#${nid})">${poly(`-50,-60 50,-60 50,10 0,40 -50,10`, SKIN_SS, .9)}${poly('18,10 50,10 50,140 22,140', sh, .9)}</g>`;
  s += thin('M -20 40 L -10 125 M 20 40 L 10 125', INK, 3, .7) + thin('M -30 95 Q 0 112 30 95', INK, 2.5, .35);
  // ---- hair behind head
  if (o.hair === 'woman') s += path('M -152 -230 C -178 -60 -150 40 -118 80 L 118 80 C 150 40 178 -60 152 -230 Z', hc, { sw: 6 });
  if (o.hair === 'scarf') s += path('M -165 -210 C -185 -40 -150 60 -110 110 L 110 110 C 150 60 185 -40 165 -210 Z', shade(o.scarfC || '#5c6a7a', .25), { sw: 6 });
  // ---- ears with dark inner
  for (const sx of [-1, 1]) {
    s += ell(sx * 130, -175, 30, 50, sx > 0 ? sh : skin, { sw: 6 });
    s += path(`M ${sx * 132} -205 C ${sx * 148} -195 ${sx * 150} -160 ${sx * 134} -142 C ${sx * 124} -160 ${sx * 124} -190 ${sx * 132} -205 Z`, SKIN_SS, { stroke: false, op: .9 });
    s += thin(`M ${sx * 138} -208 Q ${sx * 152} -175 ${sx * 136} -140`, INK, 3);
  }
  // ---- head: narrow long oval, slightly angular jaw
  const head = `M 0 -362 C 92 -362 128 -290 128 -205 C 128 -140 112 -92 82 -62 C 58 -38 30 ${chin} 0 ${chin} C -30 ${chin} -58 -38 -82 -62 C -112 -92 -128 -140 -128 -205 C -128 -290 -92 -362 0 -362 Z`;
  const hid = uid('hc');
  s += `<defs><clipPath id="${hid}"><path d="${head}"/></clipPath></defs>`;
  s += path(head, skin, { stroke: false });
  let planes = '';
  // light planes (upper-left key light)
  planes += poly('-100,-340 50,-350 30,-268 -40,-252 -112,-262', hi, .95);
  planes += poly('-12,-250 14,-250 12,-150 -16,-140', hi, .95);
  planes += poly('-122,-178 -66,-150 -58,-96 -104,-112', hi, .9);
  planes += poly(`-38,-58 14,-56 8,${chin + 4} -30,${chin + 6}`, hi, .85);
  // shadow planes (right side, under nose, jaw)
  planes += poly(`76,-370 150,-300 145,-150 100,-60 40,${chin} 62,-100 92,-190 86,-300`, sh, .95);
  planes += poly('-22,-116 24,-116 12,-100 -12,-100', sh, .9);
  planes += poly(`-90,-80 -40,-60 -10,${chin} -60,${chin} -100,-60`, SKIN_S, .45);
  if (o.stubble) planes += path(`M -102 -112 C -92 -50 -40 ${chin + 2} 0 ${chin + 2} C 40 ${chin + 2} 92 -50 102 -112 C 70 -86 -70 -86 -102 -112 Z`, '#6a5c52', { stroke: false, op: .3 }) + Array.from({ length: 22 }, (_, i) => { const r = rnd(i + 9); const a = r() * Math.PI, rr = 60 + r() * 40; return `<line x1="${Math.cos(a) * rr * 1.1}" y1="${-80 + Math.sin(a) * rr * .55}" x2="${Math.cos(a) * rr * 1.1 + 2}" y2="${-80 + Math.sin(a) * rr * .55 + 8}" stroke="${INK}" stroke-width="2.5" opacity=".45"/>`; }).join('');
  s += `<g clip-path="url(#${hid})">${planes}</g>`;
  s += path(head, 'none', { sw: 7 });
  // ---- wrinkles / detail lines
  const a = o.age || 0;
  s += thin('M -42 -132 Q -64 -100 -58 -68', INK, 3.5, .5 + .5 * a) + thin('M 42 -132 Q 64 -100 58 -68', INK, 3.5, .5 + .5 * a);
  if (a) {
    s += thin('M -70 -305 Q 0 -318 70 -305 M -58 -282 Q 0 -292 58 -282', INK, 3, a * .8);
    s += thin('M -108 -196 L -124 -186 M -108 -182 L -122 -170 M 108 -196 L 124 -186 M 108 -182 L 122 -170', INK, 3, a * .8);
    s += thin('M -80 -142 Q -60 -132 -36 -140 M 80 -142 Q 60 -132 36 -140', INK, 2.5, a * .7);
  }
  // ---- eyes
  const glint = o.glint || 0;
  s += eye(-54, -200, { lx, ly, blink: o.blink, bagOp: o.bagOp, lid: o.lid, pr: o.pr, side: -1 });
  s += eye(54, -200, { lx, ly, blink: o.glass ? 0 : (o.blinkR != null ? o.blinkR : o.blink), glass: o.glass, glint, bagOp: o.bagOp, lid: o.glass ? 0 : o.lid, pr: o.pr, side: 1 });
  // ---- brows (shaped, thick)
  const br = o.brow || 'neutral';
  const B = { neutral: [[-96, -262, -58, -274, -20, -264], [20, -264, 58, -274, 96, -262]], worried: [[-96, -254, -58, -262, -22, -282], [22, -282, 58, -262, 96, -254]], angry: [[-96, -278, -58, -270, -22, -250], [22, -250, 58, -270, 96, -278]], raised: [[-96, -276, -58, -298, -20, -282], [20, -282, 58, -298, 96, -276]] }[br];
  const bc = o.browC || (o.hair === 'bald' ? '#c8c0b6' : shade(hc, .35));
  for (const [x1, y1, x2, y2, x3, y3] of B) s += thin(`M ${x1} ${y1} Q ${x2} ${y2} ${x3} ${y3}`, bc, 12) + thin(`M ${x1} ${y1} Q ${x2} ${y2} ${x3} ${y3}`, INK, 2, .35);
  // ---- nose: bridge hint + nostril base
  s += thin('M -6 -238 L -10 -150', INK, 2.5, .35);
  s += thin('M -24 -126 Q -34 -112 -18 -104 Q 0 -96 18 -104 Q 34 -112 24 -126', INK, 4.5) + thin('M -14 -112 Q -8 -108 -4 -112 M 4 -112 Q 8 -108 14 -112', INK, 3, .7);
  // ---- mouth: lips
  const m = o.mouth || 'flat', my = -76;
  const lipC = shade(skin, .42);
  const upper = (w, dy = 0) => path(`M ${-w} ${my + dy} Q ${-w * .45} ${my - 9 + dy} 0 ${my - 4 + dy} Q ${w * .45} ${my - 9 + dy} ${w} ${my + dy} Q 0 ${my + 3 + dy} ${-w} ${my + dy} Z`, lipC, { sw: 3.5 });
  if (m === 'flat' || m === 'grim') s += upper(34) + thin(`M -22 ${my + 12} Q 0 ${my + 17} 22 ${my + 12}`, INK, 3, .55);
  if (m === 'smile' || m === 'smirk') { const r = m === 'smirk' ? 14 : 4; s += thin(`M -40 ${my - 4} Q 0 ${my + 18} 42 ${my - r}`, INK, 5) + thin(`M -18 ${my + 16} Q 0 ${my + 21} 18 ${my + 16}`, INK, 3, .5); }
  if (m === 'sad') s += path(`M -34 ${my + 8} Q 0 ${my - 10} 34 ${my + 8} Q 0 ${my - 2} -34 ${my + 8} Z`, lipC, { sw: 4 });
  const teeth = (w, h) => { let t = path(`M ${-w} ${my - 2} Q 0 ${my - 10} ${w} ${my - 2} Q 0 ${my + h} ${-w} ${my - 2} Z`, '#2a1a18', { sw: 4.5 }); t += `<rect x="${-w * .8}" y="${my - 6}" width="${w * 1.6}" height="${Math.min(14, h * .45)}" fill="#f4eee4"/>`; for (let i = -3; i <= 3; i++) t += `<line x1="${i * w * .22}" y1="${my - 6}" x2="${i * w * .22}" y2="${my + Math.min(14, h * .45) - 6}" stroke="${INK}" stroke-width="2.5"/>`; return t; };
  if (m === 'open') s += teeth(30, 34);
  if (m === 'o') s += ell(0, my, 13, 16, '#2a1a18', { sw: 4.5 });
  if (m === 'whisper') { const op = o.mouthOpen || 0; s += op > .15 ? teeth(26, 12 + 22 * op) : upper(30); }
  if (o.mustache) s += path(`M -70 ${my - 18} C -40 ${my - 45} -10 ${my - 32} 0 ${my - 26} C 10 ${my - 32} 40 ${my - 45} 70 ${my - 18} C 40 ${my - 26} 10 ${my - 14} 0 ${my - 18} C -10 ${my - 14} -40 ${my - 26} -70 ${my - 18} Z`, o.mustache);
  // ---- hair front with strand lines
  const HAIR = {
    boy: 'M -134 -205 C -150 -330 -80 -386 0 -386 C 80 -386 150 -330 134 -205 C 120 -252 110 -270 92 -284 C 40 -266 -40 -266 -96 -292 C -112 -266 -124 -240 -134 -205 Z',
    teen: 'M -134 -215 C -150 -340 -80 -392 10 -390 C 95 -388 150 -330 134 -215 C 125 -255 110 -280 80 -296 C 30 -300 -20 -284 -60 -302 C -95 -292 -120 -256 -134 -215 Z',
    man: 'M -132 -225 C -145 -340 -80 -386 5 -386 C 90 -386 145 -336 132 -225 C 122 -270 105 -300 70 -310 C 20 -320 -30 -302 -80 -314 C -108 -296 -125 -266 -132 -225 Z',
    bald: 'M -134 -175 C -145 -230 -128 -262 -112 -282 C -110 -250 -112 -215 -118 -180 Z M 134 -175 C 145 -230 128 -262 112 -282 C 110 -250 112 -215 118 -180 Z',
    woman: 'M -150 -200 C -160 -330 -85 -386 0 -386 C 85 -386 160 -330 150 -200 C 135 -260 110 -300 50 -320 C 20 -302 -30 -302 -60 -320 C -110 -300 -135 -260 -150 -200 Z',
    braids: 'M -136 -200 C -150 -330 -85 -386 0 -386 C 85 -386 150 -330 136 -200 C 125 -260 95 -302 0 -306 C -95 -302 -125 -260 -136 -200 Z',
  };
  const strand = mixHex(hc, '#ffffff', .22);
  if (o.hair === 'scarf') {
    const sc = o.scarfC || '#5c6a7a';
    s += path('M -158 -170 C -175 -330 -95 -402 0 -402 C 95 -402 175 -330 158 -170 C 130 -262 90 -302 0 -307 C -90 -302 -130 -262 -158 -170 Z', sc, { sw: 7 });
    s += path('M 40 -396 C 120 -380 168 -310 158 -170 C 140 -240 110 -285 60 -300 Z', shade(sc, .28), { stroke: false });
    s += thin('M -110 -350 Q 0 -322 110 -350 M -135 -290 Q -100 -305 -70 -300', INK, 3, .45);
  } else if (HAIR[o.hair]) {
    s += path(HAIR[o.hair], hc, { sw: 7 });
    if (o.hair !== 'bald') s += thin('M -60 -372 Q -80 -330 -96 -295 M -20 -382 Q -30 -330 -40 -272 M 30 -380 Q 30 -330 22 -270 M 70 -366 Q 90 -330 100 -285', strand, 3, .8);
  }
  if (o.hair === 'braids') s += thin('M -138 -150 C -165 -40 -150 60 -150 150', hc, 34) + thin('M 138 -150 C 165 -40 150 60 150 150', hc, 34);
  // ---- tear / sweat
  if (o.tear) { const ty = lerp(-162, -40, clamp(o.tear)); s += thin(`M -62 -168 Q -68 ${(ty - 168) / 2} -64 ${ty}`, '#cfe4ee', 7, .85) + path(`M -64 ${ty - 16} C -76 ${ty} -72 ${ty + 14} -64 ${ty + 14} C -56 ${ty + 14} -52 ${ty} -64 ${ty - 16} Z`, '#dcedf5', { sw: 3 }); }
  if (o.sweat) s += path('M 110 -278 C 94 -252 98 -234 112 -234 C 126 -234 128 -252 110 -278 Z', '#dcedf5', { sw: 4 });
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
