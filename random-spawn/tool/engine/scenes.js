// ---------- scenes: each returns {svg, cam?:{z0,z1,cx,cy,x0,x1,y0,y1}, shake?} ----------
// u = seconds into shot, d = shot duration
let WORLD = null, CHILE = null;
function initGeo() {
  const topo = window.WORLD_TOPO;
  WORLD = topojson.feature(topo, topo.objects.countries);
  CHILE = WORLD.features.find(f => f.properties.name === 'Chile');
}
function globeSVG(rotate, scale, o = {}) {
  const proj = d3.geoOrthographic().scale(scale).translate([540, o.cy || 980]).rotate(rotate).clipAngle(90);
  const pth = d3.geoPath(proj);
  let s = '';
  s += circ(540, o.cy || 980, scale + 26, o.rim || '#24365a', { stroke: false, op: .9 });
  s += circ(540, o.cy || 980, scale, o.ocean || '#3e6d9e', { sw: 8 });
  const land = o.land || '#cfc58c';
  for (const f of WORLD.features) {
    const d = pth(f); if (!d) continue;
    const isC = f === CHILE && o.hi;
    s += `<path d="${d}" fill="${isC ? o.hi : land}" stroke="${o.border || '#2a2a22'}" stroke-width="${isC ? 4 : 2.2}" stroke-linejoin="round"/>`;
  }
  // terminator shading
  s += `<path d="M ${540 + scale * .35} ${(o.cy || 980) - scale} A ${scale} ${scale} 0 0 1 ${540 + scale * .35} ${(o.cy || 980) + scale} A ${scale * .55} ${scale} 0 0 0 ${540 + scale * .35} ${(o.cy || 980) - scale} Z" fill="#0b1226" opacity="${o.night != null ? o.night : .35}"/>`;
  s += circ(540, o.cy || 980, scale, 'none', { sw: 8 });
  if (o.hi && CHILE) {
    const c = proj([-71, -35]);
    if (c) for (let k = 0; k < 3; k++) { const ph = ((o.u || 0) * .8 + k / 3) % 1; s += circ(c[0], c[1], 40 + ph * 260, 'none', { stroke: '#ff6a4a', sw: 6, op: (1 - ph) * .8 }); }
    if (c) s += glow(c[0], c[1], 260, '#ff4a2a', .45);
  }
  return s;
}
function pin(x, y, s = 1) { // needle stuck in globe, tip at (x,y)
  return g(path('M -16 -330 L 16 -330 L 3 0 L -3 0 Z', '#efe6cf', { sw: 6 }) + path('M -60 -330 C -60 -390 60 -390 60 -330 Z', '#b8432e', { sw: 6 }) + rect(-64, -340, 128, 18, '#8f2f20', { rx: 8, sw: 5 }), `translate(${x},${y}) scale(${s})`);
}
function title(l1, l2, o = {}) {
  let s = text(540, o.y || 350, l1, o.size || 78, '#f4f1ea', { stroke: '#000', sw: 10, op: o.op1 });
  if (l2) s += text(540, (o.y || 350) + (o.gap || 95), l2, o.size2 || o.size || 78, '#f2a23a', { stroke: '#000', sw: 10, op: o.op2 });
  return s;
}
const villageBG = (o = {}) => {
  const night = o.night || 0;
  let s = skyGrad(mixHex('#9fb9c6', '#0f1626', night), mixHex('#e4e8e2', '#2a3346', night));
  if (night < .5) s += clouds(140, 6);
  if (night > .5) s += stars(70, 4, night);
  s += B(mountains(900, { color: mixHex('#8b9198', '#2c3340', night), snow: mixHex('#f1f3f4', '#9aa3b0', night), h: 560, seed: 11 }), 3);
  s += mountains(1050, { color: mixHex('#5f7a62', '#1b2a22', night), snow: mixHex('#e3e8e2', '#55625a', night), h: 280, n: 5, seed: 5 });
  s += rect(-300, 1150, W + 600, 900, mixHex('#6f8a52', '#1c2618', night), { stroke: false });
  s += path('M 420 2000 C 470 1600 560 1400 540 1150 L 600 1150 C 640 1400 700 1600 760 2000 Z', mixHex('#c2ad86', '#3a3428', night), { sw: 5 });
  return s;
};
const villageHouses = (o = {}) => {
  const lit = o.night > .5;
  let s = pine(60, 1230, 1.1) + pine(1030, 1220, 1.2);
  // church tower
  s += g(rect(-60, -480, 120, 480, '#ece4d2') + path('M -75 -470 L 0 -640 L 75 -470 Z', '#3f5a4a') + circ(0, -380, 34, '#f5efe0', { sw: 5 }) + path('M 0 -380 L 0 -400 M 0 -380 L 14 -372', 'none', { sw: 4 }), 'translate(540,1170) scale(.8)');
  s += house(230, 1260, .85, { lit }) + house(850, 1270, .9, { lit, roof: '#7a3a2c' });
  s += house(130, 1560, 1.05, { lit, shutter: '#5a6e8a' }) + house(960, 1580, 1.1, { lit, roof: '#934030' });
  return s;
};
const WALL = () => planks('#8a6a48', '#6c4f33');
const kid = (o = {}) => person(Object.assign({ x: 540, y: 1250, s: 1.35, hair: 'boy', hairC: '#e2c068', shirt: '#efe9dc', collarC: '#f7f3ea', suspenders: '#4a5a3a' }, o));
const uncleP = (o = {}) => person(Object.assign({ x: 540, y: 1250, s: 1.4, hair: 'bald', hairC: '#e6e0d6', age: 1, shirt: '#e8e2d4', cardigan: '#6a4f3a', glass: true, mouth: 'smirk', long: true, bagOp: .55 }, o));
const teenP = (o = {}) => person(Object.assign({ x: 540, y: 1260, s: 1.35, hair: 'teen', hairC: '#d6b25a', shirt: '#8a7a5a', collarC: '#cfc5b0', long: true, bagOp: .6 }, o));
const adultP = (o = {}) => person(Object.assign({ x: 540, y: 1260, s: 1.4, hair: 'man', hairC: '#bf9a4c', shirt: '#6a6458', collarC: '#bdb6a6', long: true, stubble: true, bagOp: .7 }, o));
const womanP = (o = {}) => person(Object.assign({ x: 540, y: 1260, s: 1.4, hair: 'scarf', scarfC: '#5c6a7a', shirt: '#7a5c5c', collarC: '#d8cfc0', long: true, bagOp: .65, age: .5, mouth: 'flat' }, o));

const SCENES = {
  globe(u, d) {
    let s = full('#121a2c') + stars(140, 9, .9);
    const p = easeOut(u / d);
    const lam = lerp(71 + 540, 71, p), phi = lerp(-10, 30, p);
    s += globeSVG([lam, phi], 400, { cy: 1120 });
    s += pin(540, 1120 - 245 + Math.sin(u * 3) * 6, 1);
    s += title('Where do you wake up', 'this time?', { op1: clamp(u * 4), op2: clamp((u - .35) * 4) });
    return { svg: s, cam: { z0: 1, z1: 1.04 } };
  },
  globeChile(u, d) {
    const k = clamp(u / .35);
    let s = full(mixHex('#121a2c', '#140f0e', k)) + stars(140, 9, .9 * (1 - k * .7));
    const sc = lerp(400, 470, easeOut(u / d));
    s += globeSVG([71, 30 + 5 * easeOut(u / d)], sc, { cy: 1120, ocean: mixHex('#3e6d9e', '#2a2b33', k), land: mixHex('#cfc58c', '#77746e', k), rim: mixHex('#24365a', '#241a18', k), hi: k > .1 ? '#e8462c' : null, u, night: .5 });
    s += pin(540, lerp(1120 - 245, 1120, Math.pow(clamp(u / .12), 2)), 1);
    s += title('CHILE', '1966', { size: 120, size2: 80, gap: 105, y: 350, op2: clamp((u - .45) * 5) });
    return { svg: s, cam: { z0: 1.02, z1: 1.08 }, shake: pulse(u, .05, .3) * 10 };
  },
  village(u, d) {
    let s = villageBG() + villageHouses();
    // identical figures walking in a line
    for (let i = 0; i < 6; i++) s += figure(300 + i * 90 + u * 40, 1430 + i * 4, .42, { color: '#4b5d78', walk: u * 7 + i, hairC: '#d9b65a' });
    return { svg: s, cam: { z0: 1.12, z1: 1.2, x0: -40, x1: 40, cy: 1250 } };
  },
  kid7(u, d) {
    let s = WALL() + rect(700, 250, 300, 360, '#a9bccb') + g(mountains(560, { h: 200, n: 3, seed: 2 }), '', '') ;
    s = WALL() + `<defs><clipPath id="win1"><rect x="700" y="250" width="300" height="360"/></clipPath></defs><g clip-path="url(#win1)">${skyGrad('#a9bccb', '#dfe4e2')}${mountains(600, { h: 260, n: 4, seed: 2 })}</g>` + rect(700, 250, 300, 360, 'none', { sw: 14, stroke: '#4a3524' }) + `<line x1="850" y1="250" x2="850" y2="610" stroke="#4a3524" stroke-width="12"/>`;
    s += kid({ blink: blinkAt(u, [1.3]) });
    return { svg: s, cam: { z0: 1.0, z1: 1.12, cy: 900 } };
  },
  emptyParents(u, d) {
    let s = WALL() + tint('#000', .25);
    const a = clamp(u * 3);
    for (const [x, hair] of [[300, 'man'], [780, 'woman']]) {
      s += g(silhouette(0, 0, 1, 'none', { stroke: '#f4f1ea' }).replace('stroke-width="6"', 'stroke-width="9" stroke-dasharray="26 22"'), `translate(${x},900) scale(1.05)`, `opacity="${a}"`);
      s += text(x, 760, '?', 220, '#f2a23a', { stroke: '#000', sw: 10, op: clamp((u - .3 - (x > 500 ? .25 : 0)) * 4) });
    }
    s += kid({ x: 540, y: 1600, s: 1.05, look: [0, -1], brow: 'worried' });
    return { svg: s, cam: { z0: 1.06, z1: 1.0 } };
  },
  crowd(u, d) {
    let s = bricks('#8f8577', '#756b5e') + rect(-300, 1300, W + 600, 900, '#6e665c', { stroke: false });
    const rows = [[1050, .55, 9], [1300, .7, 7], [1580, .88, 6]];
    for (const [y, sc, n] of rows) for (let i = 0; i < n; i++) {
      const x = (i + .5) * (W + 200) / n - 100, f = i % 2;
      s += person({ x, y, s: sc * .62, hair: f ? 'braids' : 'man', hairC: f ? '#c9a650' : '#8a6a3a', shirt: '#4b5d78', collarC: '#dcd6ca', long: true, blink: blinkAt(u, [.7 + i * .37 % 1.3]) });
    }
    return { svg: s, cam: { z0: 1.1, z1: 1.15, x0: 60, x1: -60, cy: 1250 } };
  },
  crowdQ(u, d) {
    let s = bricks('#8f8577', '#756b5e') + tint('#000', .2);
    const xs = [170, 540, 910];
    xs.forEach((x, i) => {
      s += person({ x, y: 1150, s: .85, hair: i === 1 ? 'braids' : 'man', hairC: i === 1 ? '#c9a650' : '#8a6a3a', shirt: '#4b5d78', collarC: '#dcd6ca', long: true, look: [0, .3] });
      const a = clamp((u - .15 - i * .28) * 6);
      s += g(text(0, 0, '?', 200, '#f2a23a', { stroke: '#000', sw: 10 }), `translate(${x},${770}) scale(${easeOutBack(a)})`, `opacity="${a}"`);
    });
    // back of kid's head foreground
    s += g(ell(0, 0, 170, 200, '#e2c068', { sw: 7 }) + ell(-160, 40, 30, 50, SKIN, { sw: 6 }) + ell(160, 40, 30, 50, SKIN, { sw: 6 }) + path('M -150 180 L -260 420 L 260 420 L 150 180 Z', '#efe9dc', { sw: 7 }), 'translate(540,1780)');
    return { svg: s, cam: { z0: 1.0, z1: 1.08 } };
  },
  dorms(u, d) {
    let s = skyGrad('#0d1322', '#1f2a40') + stars(90, 8) + circ(860, 260, 70, '#efe9d4', { sw: 5 }) + glow(860, 260, 260, '#efe9d4', .25);
    s += mountains(900, { color: '#262e3c', snow: '#7d8796', h: 380, seed: 3 });
    s += rect(-300, 1000, W + 600, 1000, '#18201a', { stroke: false });
    const dorm = (x, flip) => { let h = path('M -330 0 L -330 -300 L 330 -300 L 330 0 Z', '#bdb6a6') + path('M -370 -290 L 0 -440 L 370 -290 Z', '#4a2e26'); for (let k = 0; k < 4; k++) { h += rect(-290 + k * 150, -230, 90, 110, '#f4c55a', { sw: 6 }); h += g(circ(0, -30, 16, '#2a2018', { stroke: false }) + path('M -22 0 Q 0 -18 22 0 Z', '#2a2018', { stroke: false }), `translate(${-245 + k * 150},-140)`); } return g(h, `translate(${x},1300) scale(${.62})`); };
    s += dorm(250) + dorm(830);
    s += text(250, 940, 'BOYS', 54, '#f4f1ea', { stroke: '#000', sw: 8 }) + text(830, 940, 'GIRLS', 54, '#f4f1ea', { stroke: '#000', sw: 8 });
    // guard with flashlight sweeping
    const gx = 540, ang = Math.sin(u * 2.2) * 35;
    s += g(`<path d="M 0 0 L -170 900 L 170 900 Z" fill="#fff6c8" opacity=".18"/>`, `translate(${gx},1330) rotate(${ang})`);
    s += figure(gx, 1560, .75, { color: '#151515', headC: '#151515', pants: '#111' });
    s += fenceLine(1880, { h: 220, gap: 200, strands: 3, post: '#1a1410', color: '#0b0908' });
    return { svg: s, cam: { z0: 1.05, z1: 1.12, cy: 1250 } };
  },
  uncle(u, d) {
    let s = full('#3b4a3e');
    for (let x = -200; x < W + 200; x += 90) s += `<line x1="${x}" y1="-200" x2="${x}" y2="${H + 200}" stroke="#334236" stroke-width="30"/>`;
    s += g(rect(-140, -170, 280, 340, '#c9b98f', { sw: 10 }) + rect(-110, -140, 220, 280, '#9fb0bf', { sw: 5 }) + path('M -110 60 L -40 -40 L 10 20 L 60 -60 L 110 40 L 110 140 L -110 140 Z', '#6f7d68', { sw: 5 }) + path('M -40 -40 L -22 -14 L -52 -22 Z M 60 -60 L 80 -28 L 44 -34 Z', '#fff', { sw: 3 }), 'translate(840,360) scale(.9)');
    s += uncleP({ blink: blinkAt(u, [1.0]), blinkR: 0 });
    return { svg: s, cam: { z0: 1.0, z1: 1.07, cy: 900 } };
  },
  uncleEyeZoom(u, d) {
    const r = SCENES.uncle(u + 3, 9);
    const p = ease(u / Math.min(d, 1.4));
    // glass eye is at person-local (52,-200) => canvas (540+52*1.4, 1250-200*1.4)
    return { svg: r.svg.replace(/glint/, 'glint'), cam: { z0: lerp(1.07, 3.6, p), z1: lerp(1.07, 3.6, p) + .1, cx: 540 + 52 * 1.4, cy: 1250 - 200 * 1.4, track: true } };
  },
  uncleBlink(u, d) {
    let s = full('#2b2422');
    s += uncleP({ x: 540, y: 1700, s: 3.4, blink: blinkAt(u, [.45, 1.25], .22), blinkR: 0, glint: pulse(u, .9, .4), mouth: 'flat' });
    s += tint('#7a0a0a', .12 + .15 * clamp(u / d));
    return { svg: s, cam: { z0: 1.0, z1: 1.06, cy: 1000 } };
  },
  corridor(u, d) {
    let s = full('#141010');
    const vx = 540, vy = 900, dw = 150, dh = 290;
    s += path(`M -300 2300 L ${vx - dw} ${vy + dh / 2} L ${vx + dw} ${vy + dh / 2} L ${W + 300} 2300 Z`, '#3a2c22', { stroke: false });
    s += path(`M -300 -400 L ${vx - dw} ${vy - dh / 2} L ${vx - dw} ${vy + dh / 2} L -300 2300 Z`, '#4a4038', { stroke: false });
    s += path(`M ${W + 300} -400 L ${vx + dw} ${vy - dh / 2} L ${vx + dw} ${vy + dh / 2} L ${W + 300} 2300 Z`, '#433a33', { stroke: false });
    s += path(`M -300 -400 L ${vx - dw} ${vy - dh / 2} L ${vx + dw} ${vy - dh / 2} L ${W + 300} -400 Z`, '#2a2420', { stroke: false });
    for (const t of [.25, .5, .72]) { // side doors
      const L = (a, b) => [lerp(-300, vx - dw, a), lerp(b, vy + (b < vy ? -dh / 2 : dh / 2), a)];
      const [x1, y1] = L(t, -400), [x2, y2] = L(t + .1, -400), [, yb1] = L(t, 2300), [, yb2] = L(t + .1, 2300);
      s += path(`M ${x1} ${lerp(y1, yb1, .3)} L ${x2} ${lerp(y2, yb2, .3)} L ${x2} ${yb2} L ${x1} ${yb1} Z`, '#2a1e16', { sw: 4 });
      s += path(`M ${W - x1} ${lerp(y1, yb1, .3)} L ${W - x2} ${lerp(y2, yb2, .3)} L ${W - x2} ${yb2} L ${W - x1} ${yb1} Z`, '#2a1e16', { sw: 4 });
    }
    s += rect(vx - dw, vy - dh / 2, dw * 2, dh, '#f7d27a', { sw: 6 }) + glow(vx, vy, 600, '#f5c45a', .5);
    s += path(`M ${vx - 200} ${vy + dh / 2} L ${vx + 200} ${vy + dh / 2} L ${vx + 520} 2300 L ${vx - 520} 2300 Z`, '#f5c45a', { stroke: false, op: .16 });
    // uncle silhouette in doorway, beckoning arm
    const arm = -20 + Math.sin(u * 5) * 22;
    s += g(path('M -60 0 L -55 -170 Q 0 -190 55 -170 L 60 0 Z', '#120d0b', { stroke: false }) + circ(0, -205, 34, '#120d0b', { stroke: false }) + g(path('M 0 0 L 0 -90', 'none', { stroke: '#120d0b', sw: 22 }) + circ(0, -95, 14, '#120d0b', { stroke: false }), `translate(50,-160) rotate(${arm})`) + circ(14, -210, 5, '#d8e4ea', { stroke: false }), `translate(${vx},${vy + dh / 2}) scale(.85)`);
    return { svg: s, cam: { z0: 1.0, z1: 1.35, cy: 900 } };
  },
  point(u, d) {
    let s = full('#3a0d0b') + glow(540, 800, 900, '#a8221a', .55);
    const z = easeOutBack(clamp(u / .3));
    s += uncleP({ x: 600, y: 1050, s: 1.05, mouth: 'flat', brow: 'angry', blinkR: 0, look: [-.5, .5] });
    s += g(path('M 0 0 L -230 260', 'none', { stroke: '#6a4f3a', sw: 120 }) + path('M 0 0 L -230 260', 'none', { stroke: INK, sw: 134, op: .0 }), 'translate(820,1180)');
    s += g(pointHand(0, 0, 1, -140, {}), `translate(${lerp(700, 560, z)},${lerp(1350, 1480, z)}) scale(${lerp(.9, 1.25, z)})`);
    // back of kid head foreground
    s += g(ell(0, 0, 190, 220, '#e2c068', { sw: 7 }) + ell(-180, 50, 34, 56, SKIN, { sw: 6 }) + ell(180, 50, 34, 56, SKIN, { sw: 6 }) + path('M -170 190 L -290 460 L 290 460 L 170 190 Z', '#efe9dc', { sw: 7 }), 'translate(300,1850)');
    return { svg: s, cam: { z0: 1.1, z1: 1.02 }, shake: pulse(u, .2, .3) * 14 };
  },
  kidScared(u, d) {
    let s = full('#2a0f0d') + glow(540, 800, 800, '#7a1a14', .5);
    s += kid({ s: 1.7, y: 1400, look: [0, 0], pr: 9, brow: 'worried', mouth: 'o', sweat: true });
    return { svg: s, cam: { z0: 1.0, z1: 1.12, cy: 900 }, shake: 4 };
  },
  teen(u, d) {
    let s = skyGrad('#e0b07e', '#f0d9ad') + clouds(160, 5, '#fbe8cc', .7) + circ(820, 520, 110, '#fff2c8', { stroke: false }) + glow(820, 520, 400, '#fff2c8', .5);
    s += mountains(1000, { color: '#9a8a7a', snow: '#f5ebde', h: 400, seed: 21 }) + rect(-300, 1000, W + 600, 1000, '#9a8a4a', { stroke: false });
    s += teenP({ blink: blinkAt(u, [.9]) });
    return { svg: s, cam: { z0: 1.0, z1: 1.08, cy: 900 } };
  },
  fields(u, d) {
    const p = clamp(u / d);
    const sky = p < .5 ? mixHex('#f0a868', '#8fb3d1', p * 2) : mixHex('#8fb3d1', '#1a1730', (p - .5) * 2);
    let s = skyGrad(sky, mixHex(sky, '#f4dcaa', .35 * (1 - p)));
    const sa = lerp(Math.PI * .95, Math.PI * .05, p); const sx = 540 + Math.cos(sa) * 520, sy = 1050 - Math.sin(sa) * 700;
    s += circ(sx, sy, 70, p > .8 ? '#e8e4d8' : '#fff0b8', { stroke: false }) + glow(sx, sy, 280, '#fff0b8', .4 * (1 - p * .7));
    if (p > .75) s += stars(60, 2, (p - .75) * 3);
    s += mountains(1050, { color: mixHex('#7a8088', '#1e2030', p), snow: mixHex('#eef', '#556', p), h: 380, seed: 9 });
    const gc = mixHex('#7a8a3a', '#1a2010', p);
    s += rect(-300, 1050, W + 600, 1000, gc, { stroke: false });
    for (let k = -8; k <= 8; k++) s += `<line x1="${540 + k * 30}" y1="1050" x2="${540 + k * 330}" y2="2100" stroke="${mixHex('#5a6a2a', '#0e140a', p)}" stroke-width="14"/>`;
    for (let i = 0; i < 3; i++) s += g(figure(260 + i * 280, 1500 + (i % 2) * 120, .9 - i * .08, { color: mixHex('#8a7a5a', '#141414', p), headC: mixHex('#d6b25a', '#141414', p), hoe: true, pants: mixHex('#4a4030', '#0a0a0a', p) }), `translate(0,${Math.sin(u * 4 + i) * 6})`);
    return { svg: s, cam: { z0: 1.05, z1: 1.0, cy: 1200 } };
  },
  noSchool(u, d) {
    let s = WALL() + rect(140, 520, 800, 520, '#2f4434', { sw: 14, stroke: '#6a4a2e' });
    s += text(540, 840, 'A  B  C', 170, '#e8e6de', { font: 'Delius', op: .9 });
    const k = easeOut((u - .2) / .25);
    s += `<line x1="200" y1="${1000}" x2="${200 + 680 * k}" y2="${560}" stroke="#d63a2a" stroke-width="30" stroke-linecap="round"/>`;
    s += rect(330, 1300, 420, 40, '#6a4a2e') + rect(360, 1340, 30, 260, '#4a3424') + rect(690, 1340, 30, 260, '#4a3424');
    return { svg: s, cam: { z0: 1.08, z1: 1.02 } };
  },
  noMoney(u, d) {
    let s = full('#2a221e') + glow(540, 980, 600, '#d8b878', .35);
    s += hand(540, 1050, 2.0, 0, { sleeve: '#8a7a5a' });
    for (let i = 0; i < 8; i++) { const r = rnd(i + 3); const x = 380 + r() * 320, y = 900 - ((u * 120 + r() * 300) % 300); s += circ(x, y, 3 + r() * 3, '#f3e7c6', { stroke: false, op: .5 }); }
    return { svg: s, cam: { z0: 1.0, z1: 1.06 } };
  },
  noBday(u, d) {
    let s = full('#1a1412');
    const out = u > .55; const fl = 1 + Math.sin(u * 40) * .08;
    if (!out) s += glow(540, 820, 520, '#f7c46a', .5);
    s += ell(540, 1200, 300, 70, '#3a2a22', { sw: 6 }); // plate
    s += path('M 300 1180 L 300 1000 Q 540 960 780 1000 L 780 1180 Q 540 1230 300 1180 Z', '#e9d9c2') + ell(540, 1000, 240, 45, '#f4ecdd', { sw: 6 }) + path('M 300 1060 Q 540 1110 780 1060', 'none', { stroke: '#c96a7a', sw: 14 });
    s += rect(527, 860, 26, 130, '#7ab0d6', { sw: 5 });
    if (!out) s += g(path('M 0 -70 C 30 -30 22 0 0 0 C -22 0 -30 -30 0 -70 Z', '#f9c74f', { sw: 4 }), `translate(540,855) scale(${fl},${fl * (1 + Math.sin(u * 23) * .06)})`);
    else for (let k = 0; k < 3; k++) { const t = u - .55; s += path(`M 540 850 C ${560 + k * 12} ${800 - t * 200} ${510 - k * 10} ${760 - t * 240} ${545} ${700 - t * 300}`, 'none', { stroke: '#9a9a9a', sw: 6, op: clamp(1 - t * 1.4) * .7 }); }
    s += tint('#000', out ? .25 : 0);
    return { svg: s, cam: { z0: 1.05, z1: 1.12, cy: 1000 } };
  },
  fenceAerial(u, d) {
    let s = full('#5e7448');
    const r = rnd(4);
    for (let i = 0; i < 40; i++) s += circ(r() * W, r() * H, 30 + r() * 30, '#4b6038', { stroke: false });
    s += path('M 540 -200 C 500 500 620 900 540 2200', 'none', { stroke: '#b9a57e', sw: 50 });
    for (const [x, y, rot] of [[330, 700, 8], [760, 760, -6], [300, 1100, -4], [790, 1180, 5], [520, 1450, 2], [350, 1500, 10], [740, 1520, -9]]) s += g(rect(-72, -52, 160, 120, '#000', { stroke: false, op: .25 }) + rect(-80, -60, 160, 60, '#8a5444', { sw: 6 }) + rect(-80, 0, 160, 60, '#5e382e', { sw: 6 }) + rect(30, -48, 22, 22, '#6a5a50', { sw: 4 }) + thin('M -64 -40 L 64 -40 M -64 -20 L 64 -20 M -64 20 L 64 20 M -64 40 L 64 40', '#000', 2.5, .3), `translate(${x},${y}) rotate(${rot})`);
    const per = 2 * (720 + 1250);
    const k = ease(u / Math.min(d, 1.6));
    s += `<rect x="180" y="480" width="720" height="1250" rx="60" fill="none" stroke="#1a1410" stroke-width="16" stroke-dasharray="${per * k} ${per}"/>`;
    s += `<rect x="180" y="480" width="720" height="1250" rx="60" fill="none" stroke="#c9c2b0" stroke-width="5" stroke-dasharray="14 20" opacity="${k}"/>`;
    return { svg: s, cam: { z0: 1.45, z1: 1.0 } };
  },
  wire(u, d) {
    let s = skyGrad('#3a4458', '#7d8796') + clouds(200, 6, '#9aa4b2', .5) + mountains(1100, { color: '#4a5262', snow: '#c9ced6', h: 500, seed: 31 });
    s += rect(-300, 1100, W + 600, 900, '#2e3528', { stroke: false });
    const sway = Math.sin(u * 2) * 8;
    for (let k = 0; k < 4; k++) {
      const y = 650 + k * 260 + sway * (k % 2 ? 1 : -1);
      s += `<path d="M -200 ${y} Q 540 ${y + 50} ${W + 200} ${y}" stroke="#1a1612" stroke-width="10" fill="none"/>`;
      for (let x = -120; x < W + 120; x += 120) { const yy = y + 50 * (1 - Math.pow((x - 540) / 740, 2)) * .5 + 12; s += path(`M ${x - 26} ${yy - 26} L ${x + 26} ${yy + 26} M ${x + 26} ${yy - 26} L ${x - 26} ${yy + 26}`, 'none', { stroke: '#1a1612', sw: 9 }) + circ(x, yy, 9, '#1a1612', { stroke: false }); }
    }
    s += rect(120, 380, 46, 1700, '#2a2018', { sw: 6 });
    return { svg: s, cam: { z0: 1.0, z1: 1.08 } };
  },
  dog(u, d) {
    let s = skyGrad('#0c0f18', '#1f2433') + stars(50, 6, .6) + rect(-300, 1400, W + 600, 700, '#101410', { stroke: false });
    const growl = Math.sin(u * 30) * 3;
    const dog = 'M -330 40 C -350 -40 -300 -120 -200 -140 L 120 -150 C 160 -150 190 -180 200 -230 L 215 -300 L 245 -235 L 270 -300 L 285 -225 C 330 -200 390 -170 395 -130 C 398 -105 360 -95 320 -100 C 300 -60 260 -40 220 -40 L 220 120 L 190 120 L 180 -20 L -150 -10 L -170 120 L -200 120 L -210 -10 C -260 -10 -290 0 -310 60 C -330 130 -380 140 -400 120 C -360 110 -340 90 -330 40 Z';
    s += g(path(dog, '#060606', { stroke: '#2a2a2a', sw: 4 }) + circ(268, -190, 11, '#ff2a1a', { stroke: false }) + glow(268, -190, 70, '#ff2a1a', .8) + path('M 330 -105 L 340 -88 L 350 -104 L 360 -88 L 370 -104', 'none', { stroke: '#e8e8e8', sw: 4 }), `translate(${500 + growl},1420) scale(1.55)`);
    s += path('M 1000 1180 Q 900 1250 860 1320', 'none', { stroke: '#555', sw: 6, extra: 'stroke-dasharray="14 8"' });
    return { svg: s, cam: { z0: 1.0, z1: 1.1, cy: 1200 }, shake: 3 };
  },
  cam(u, d) {
    let s = skyGrad('#0c0f18', '#1a2030') + stars(60, 12, .6);
    const ang = lerp(-35, 8, easeOut(u / .7));
    s += g(`<path d="M 0 0 L 1400 -500 L 1400 500 Z" fill="#e8f0ff" opacity=".12"/>`, `translate(560,820) rotate(${180 + ang})`);
    s += rect(700, 820, 40, 1300, '#2a2a2e', { sw: 6 });
    s += g(rect(-200, -70, 280, 140, '#d8d8d2', { rx: 18 }) + rect(-250, -50, 60, 100, '#2a2a2e', { rx: 10 }) + circ(-250, 0, 34, '#111', { sw: 5 }) + circ(-250, 0, 14, '#3a5a8a', { stroke: false }) + circ(40, -36, 12, (Math.floor(u * 4) % 2) ? '#ff2a1a' : '#5a1a14', { sw: 3 }), `translate(720,820) rotate(${ang})`);
    if (Math.floor(u * 4) % 2) s += glow(720 + 40, 784, 60, '#ff2a1a', .7);
    return { svg: s, cam: { z0: 1.0, z1: 1.1, cy: 850 } };
  },
  truck(u, d) {
    let s = skyGrad('#0a0d16', '#1c2232') + stars(80, 14, .7) + mountains(1150, { color: '#151a24', snow: '#3c4454', h: 420, seed: 41 }) + rect(-300, 1150, W + 600, 900, '#121512', { stroke: false }) + rect(-300, 1350, W + 600, 140, '#24221e', { stroke: false });
    const x = lerp(-600, 520, easeOut(u / 1.6));
    const tr = g(`<path d="M 280 -60 L 1500 -260 L 1500 160 Z" fill="#fff4c0" opacity=".22"/>` + rect(-380, -260, 480, 240, '#3d4a32') + path('M -380 -260 Q -140 -330 100 -260', 'none', { sw: 6 }) + rect(100, -200, 180, 180, '#46553a') + rect(150, -180, 90, 70, '#9fb3c2', { sw: 5 }) + circ(-260, 0, 62, '#141414') + circ(-260, 0, 22, '#666', { sw: 4 }) + circ(180, 0, 62, '#141414') + circ(180, 0, 22, '#666', { sw: 4 }) + circ(285, -60, 16, '#fff6c8', { sw: 4 }) + glow(285, -60, 90, '#fff6c8', .9), `translate(${x},1400) scale(.9)`);
    s += tr;
    return { svg: s, cam: { z0: 1.0, z1: 1.06, cy: 1250 }, shake: 2 };
  },
  hooded(u, d) {
    let s = full('#0b0c10') + glow(540, 700, 900, '#fff2c0', .35);
    s += rect(-300, 1500, W + 600, 700, '#15140f', { stroke: false });
    for (let i = 0; i < 3; i++) { const x = 230 + i * 310 - u * 30; s += figure(x, 1650 + (i % 2) * 40, 1.25, { sack: true, color: '#3a3a40', walk: u * 4 + i * 2 }); }
    s += figure(120 - u * 30, 1700, 1.4, { color: '#0a0a0a', headC: '#0a0a0a', pants: '#050505' }) + figure(1000 - u * 30, 1720, 1.45, { color: '#0a0a0a', headC: '#0a0a0a', pants: '#050505' });
    return { svg: s, cam: { z0: 1.05, z1: 1.12, cy: 1200 } };
  },
  underground(u, d) {
    let s = skyGrad('#0a0d16', '#1a2030') + stars(40, 5, .5);
    s += house(380, 720, .8, { lit: true, noFlowers: true }) + pine(820, 720, 1);
    s += rect(-300, 720, W + 600, 1500, '#3a2a1e', { stroke: false }) + `<line x1="-300" y1="720" x2="${W + 300}" y2="720" stroke="${INK}" stroke-width="8"/>`;
    const r = rnd(8); for (let i = 0; i < 26; i++) s += ell(r() * W, 760 + r() * 1100, 14 + r() * 26, 10 + r() * 16, '#4a3828', { sw: 4 });
    s += rect(200, 1150, 680, 520, '#2a2622', { sw: 10 });
    const sw = Math.sin(u * 2.5) * 14;
    s += g(`<line x1="0" y1="0" x2="0" y2="150" stroke="${INK}" stroke-width="5"/>` + circ(0, 165, 20, '#f7e08a', { sw: 4 }) + `<path d="M 0 170 L -240 520 L 240 520 Z" fill="#f7e08a" opacity=".14"/>`, `translate(540,1155) rotate(${sw})`);
    s += g(rect(-60, -10, 120, 20, '#5a4030') + rect(-55, -140, 20, 140, '#5a4030') + rect(35, 10, 16, 120, '#5a4030') + rect(-55, 10, 16, 120, '#5a4030'), 'translate(560,1530)');
    for (let k = 0; k < 3; k++) { const ph = (u * 1.2 + k / 3) % 1; const y = lerp(1120, 760, ph); s += path(`M ${540 - 140 - ph * 60} ${y} Q 540 ${y - 70} ${540 + 140 + ph * 60} ${y}`, 'none', { stroke: '#f0e6d8', sw: 9, op: (1 - ph) }); }
    return { svg: s, cam: { z0: 1.0, z1: 1.1, cy: 1100 } };
  },
  uncleShh(u, d) {
    let s = full('#1a1614') + glow(540, 700, 700, '#4a3a30', .6);
    s += uncleP({ x: 540, y: 1300, s: 1.55, mouth: 'flat', glint: pulse(u, .8, .35), blinkR: 0, brow: 'neutral' });
    s += pointHand(540, 1300 - 82 * 1.55 + 150, .9, 0, { sleeve: '#6a4f3a' });
    return { svg: s, cam: { z0: 1.0, z1: 1.14, cy: 900 } };
  },
  adult(u, d) {
    let s = tiles() + tint('#000', .25) + spot(540, 700, 800, '#f0dcc0', .3);
    s += adultP({ blink: blinkAt(u, [.8]) });
    return { svg: s, cam: { z0: 1.0, z1: 1.06, cy: 900 } };
  },
  kitchen(u, d) {
    let s = tiles(undefined, undefined, -200, 1250) + tint('#000', .2) + rect(-300, 1250, W + 600, 900, '#6a5440', { stroke: false });
    s += rect(80, 260, 300, 260, '#2c3646', { sw: 10 }); for (let k = 1; k < 4; k++) s += `<line x1="${80 + k * 75}" y1="260" x2="${80 + k * 75}" y2="520" stroke="${INK}" stroke-width="10"/>`;
    // tally marks
    const n = Math.min(10, Math.floor(clamp(u / (d * .75)) * 10.99));
    for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), j = i % 5; const x = 560 + grp * 230 + j * 38; s += j < 4 ? `<line x1="${x}" y1="300" x2="${x}" y2="470" stroke="#3a2a22" stroke-width="12" stroke-linecap="round"/>` : `<line x1="${x - 170}" y1="440" x2="${x + 10}" y2="320" stroke="#3a2a22" stroke-width="12" stroke-linecap="round"/>`; }
    s += adultP({ x: 330, y: 1260, s: .95, look: [.2, .6] });
    s += womanP({ x: 760, y: 1260, s: .95, look: [-.2, .6] });
    s += rect(-300, 1330, W + 600, 90, '#8a6a48') + rect(-300, 1420, W + 600, 600, '#5a4432', { stroke: false });
    s += ell(540, 1340, 140, 36, '#7a7a80', { sw: 6 }) + ell(470, 1325, 24, 18, '#c9a868', { sw: 4 }) + ell(560, 1320, 26, 18, '#c9a868', { sw: 4 }) + ell(610, 1330, 22, 16, '#c9a868', { sw: 4 });
    return { svg: s, cam: { z0: 1.12, z1: 1.04, cy: 1000 } };
  },
  womanSide(u, d) {
    let s = tiles() + tint('#000', .25) + spot(540, 700, 800, '#f0dcc0', .3);
    s += womanP({ look: [-.9, .2], blink: blinkAt(u, [1.1]) });
    return { svg: s, cam: { z0: 1.05, z1: 1.12, cy: 900 } };
  },
  watcher(u, d) {
    let s = tiles() + tint('#000', .25) + spot(540, 700, 800, '#f0dcc0', .3);
    s += rect(560, 220, 420, 520, '#0e1016', { sw: 12 });
    s += `<defs><clipPath id="wclip"><rect x="560" y="220" width="420" height="520"/></clipPath></defs><g clip-path="url(#wclip)">${silhouette(770, 640, .9, '#000', { eyes: '#dfe8ee' })}</g>`;
    for (let k = 1; k < 3; k++) s += `<line x1="${560 + k * 140}" y1="220" x2="${560 + k * 140}" y2="740" stroke="${INK}" stroke-width="12"/>`;
    s += womanP({ x: 380, y: 1450, s: 1.25, look: [.8, -.6], brow: 'worried' });
    return { svg: s, cam: { z0: 1.0, z1: 1.08, cx: 700, cy: 700 } };
  },
  hands(u, d) {
    let s = full('#4a3626');
    for (let y = -200; y < H + 200; y += 160) s += `<line x1="-200" y1="${y}" x2="${W + 200}" y2="${y + 30}" stroke="#3c2a1c" stroke-width="8"/>`;
    s += tint('#000', .2) + glow(540, 960, 700, '#f0d8a8', .25);
    const k = ease((u - .3) / 1.2);
    s += hand(380, 1180, 1.5, 70, { sleeve: '#6a6458' });
    const px = lerp(820, 560, k), py = lerp(820, 930, k);
    s += g(rect(-75, -55, 150, 110, '#efe6d0', { sw: 6 }) + path('M -75 0 L 75 0', 'none', { sw: 3, op: .5 }), `translate(${px},${py}) rotate(${lerp(-20, 10, k)})`);
    s += g(hand(0, 0, 1.5, -110, { sleeve: '#7a5c5c' }), `translate(${lerp(880, 640, k)},${lerp(700, 820, k)})`);
    return { svg: s, cam: { z0: 1.0, z1: 1.08 } };
  },
  photo(u, d) {
    let s = full('#2a1e16') + glow(540, 960, 700, '#f0d8a8', .3);
    const k = easeOut(u / .6);
    let ph = rect(-300, -380, 600, 720, '#f1ead8', { sw: 7 }) + rect(-250, -330, 500, 540, '#b49a76', { sw: 5 });
    ph += `<defs><clipPath id="phc"><rect x="-250" y="-330" width="500" height="540"/></clipPath></defs><g clip-path="url(#phc)">${person({ x: 0, y: 120, s: .9, hair: 'woman', hairC: '#6a4a2a', shirt: '#8a7055', collarC: '#d8c8a8', skin: '#e0c49c', mouth: 'smile', bagOp: .15 })}` +
      g(ell(0, 0, 150, 90, '#efe2c8') + circ(-70, -10, 62, '#ead2ae') + path('M -100 -15 Q -70 -40 -40 -15', 'none', { sw: 4 }) + circ(-90, -12, 5, INK, { stroke: false }) + circ(-50, -12, 5, INK, { stroke: false }) + path('M -80 15 Q -70 22 -60 15', 'none', { sw: 4 }), 'translate(20,330)') + `</g>`;
    ph += `<rect x="-250" y="-330" width="500" height="540" fill="#a07a3a" opacity=".28"/>`;
    ph += text(0, 290, '1959', 46, '#5a4a3a', { font: 'EB Garamond', op: .8 });
    s += g(ph, `translate(540,940) rotate(${lerp(-8, -3, k)}) scale(${1.15},${1.15 * k})`);
    return { svg: s, cam: { z0: 1.0, z1: 1.12, cy: 900 } };
  },
  mother(u, d) {
    let s = full('#2a221e') + glow(540, 800, 800, '#c99a6a', .45);
    const talk = u > .4 && u < 2.1 ? Math.abs(Math.sin(u * 14)) : 0;
    s += womanP({ s: 1.75, y: 1450, look: [0, 0], brow: 'worried', mouth: 'whisper', mouthOpen: talk, tear: clamp((u - .3) / 2), age: .4 });
    return { svg: s, cam: { z0: 1.0, z1: 1.2, cy: 950 } };
  },
  worst(u, d) {
    let s = villageBG({ night: 1 }) + villageHouses({ night: 1 }) + tint('#000', .25);
    return { svg: s, cam: { z0: 1.15, z1: 1.2, cy: 1250 } };
  },
  realMap(u, d) {
    let s = full('#141012');
    const proj = d3.geoMercator().fitExtent([[300, 180], [780, 1760]], CHILE);
    const pth = d3.geoPath(proj);
    for (const f of WORLD.features) { const dd = pth(f); if (dd) s += `<path d="${dd}" fill="${f === CHILE ? '#5a5048' : '#2a2626'}" stroke="#0a0808" stroke-width="3"/>`; }
    const [px, py] = proj([-71.65, -36.25]);
    for (let k = 0; k < 3; k++) { const ph = (u * .9 + k / 3) % 1; s += circ(px, py, 20 + ph * 160, 'none', { stroke: '#ff4a2a', sw: 6, op: 1 - ph }); }
    s += glow(px, py, 120, '#ff4a2a', .7) + circ(px, py, 18, '#ff4a2a', { sw: 5 });
    s += text(px + 60, py - 30, 'Colonia', 72, '#f4f1ea', { anchor: 'start', stroke: '#000', sw: 8 }) + text(px + 60, py + 45, 'Dignidad', 72, '#f4f1ea', { anchor: 'start', stroke: '#000', sw: 8 });
    return { svg: s, cam: { z0: 1.0, z1: 1.1, cx: px, cy: py } };
  },
  separated(u, d) {
    let s = full('#1c1816');
    const k = ease(u / 1.4);
    for (let i = 0; i < 5; i++) s += figure(140 + i * 200, 820 - k * 60, .9, { color: '#5a5a62', headC: '#8a8070' });
    s += `<line x1="${540 - 520 * k}" y1="1060" x2="${540 + 520 * k}" y2="1060" stroke="#c9c2b0" stroke-width="10" stroke-dasharray="30 18"/>`;
    for (let i = 0; i < 6; i++) s += kidIcon(140 + i * 160, 1400 + k * 80, 2.0, '#e9a23b');
    return { svg: s, cam: { z0: 1.0, z1: 1.05 } };
  },
  leader(u, d) {
    let s = full('#221c18');
    let fr = rect(-300, -380, 600, 760, '#d8d0bc', { sw: 10 }) + `<defs><clipPath id="ldc"><rect x="-260" y="-340" width="520" height="600"/></clipPath></defs><g clip-path="url(#ldc)">${rect(-260, -340, 520, 600, '#8a8478')}${uncleP({ x: 0, y: 190, s: .95, mouth: 'smirk', blinkR: 0 })}</g>`;
    fr += text(0, 340, 'PAUL SCHÄFER', 52, '#2a2420', { font: 'EB Garamond', weight: 700, ls: 4 });
    s += g(fr, 'translate(540,940) scale(1.2)', 'style="filter:grayscale(1) contrast(1.1)"');
    return { svg: s, cam: { z0: 1.0, z1: 1.07 } };
  },
  count25(u, d) {
    let s = full('#1e1814');
    const n = Math.min(25, Math.floor(easeOut(u / 1.6) * 25.99));
    s += text(540, 460, String(n), 220, '#e8462c', { stroke: '#000', sw: 12 });
    for (let i = 0; i < 25; i++) { const r = Math.floor(i / 5), c = i % 5; const x = 190 + c * 175, y = 680 + r * 230; const on = i < n; s += rect(x - 70, y - 90, 140, 180, on ? '#f2c14e' : '#2a2420', { sw: 6 }); if (on) s += kidIcon(x, y + 75, 1.6, '#2a2018'); }
    return { svg: s, cam: { z0: 1.0, z1: 1.05 } };
  },
  basement(u, d) {
    let s = bricks('#4a4440', '#3a3430') + rect(-300, 1350, W + 600, 900, '#2a2624', { stroke: false });
    const sw = Math.sin(u * 2.2) * 10;
    s += g(`<line x1="0" y1="-600" x2="0" y2="0" stroke="${INK}" stroke-width="6"/>` + circ(0, 20, 34, '#ffe7a0', { sw: 5 }) + glow(0, 20, 300, '#ffe7a0', .5) + `<path d="M 0 30 L -500 1300 L 500 1300 Z" fill="#ffe7a0" opacity=".1"/>`, `translate(540,500) rotate(${sw})`);
    // metal bed frame with straps
    s += g(rect(-300, -20, 600, 40, '#6a6e72') + rect(-300, 20, 24, 200, '#5a5e62') + rect(276, 20, 24, 200, '#5a5e62') + rect(-300, -160, 24, 160, '#5a5e62') + rect(-200, -30, 40, 60, '#3a2a20') + rect(140, -30, 40, 60, '#3a2a20') + path('M -276 -120 L -276 -20', 'none', { stroke: '#5a5e62', sw: 18 }), 'translate(540,1350)');
    s += tint('#6a0a08', .3) + vignette(.6);
    return { svg: s, cam: { z0: 1.0, z1: 1.1, cy: 1100 } };
  },
  hotel(u, d) {
    let s = skyGrad('#7fb2d4', '#d6e8ee') + clouds(120, 6) + circ(880, 260, 90, '#fff4b8', { stroke: false }) + glow(880, 260, 300, '#fff4b8', .6);
    s += mountains(900, { color: '#8a9aa8', snow: '#fff', h: 520, seed: 11 }) + rect(-300, 1100, W + 600, 900, '#7ab04a', { stroke: false });
    s += house(540, 1420, 1.6, { wall: '#fff8e8', roof: '#c0452a', shutter: '#3a7a4a' });
    s += g(rect(-170, -50, 340, 100, '#2a5a3a', { rx: 14 }) + text(0, 22, 'HOTEL', 66, '#ffe9a8', { font: 'EB Garamond', weight: 700, ls: 6 }), 'translate(540,700)');
    s += text(540, 610, '★ ★ ★ ★', 64, '#ffcf3a', { stroke: '#7a5a10', sw: 4 });
    for (const x of [140, 940]) s += path(`M ${x - 140} 1560 Q ${x} 1450 ${x + 140} 1560 Z`, '#e04a3a') + `<line x1="${x}" y1="1520" x2="${x}" y2="1720" stroke="${INK}" stroke-width="8"/>` + ell(x, 1720, 110, 24, '#fff', { sw: 5 });
    s += g(rect(-50, -90, 100, 130, '#f7c43a', { rx: 10, sw: 6 }) + ell(0, -95, 56, 24, '#fff', { sw: 5 }) + path('M 50 -60 Q 100 -40 50 10', 'none', { sw: 10 }), 'translate(940,1650)');
    return { svg: s, cam: { z0: 1.12, z1: 1.04, cy: 1100 } };
  },
  booking(u, d) {
    let s = full('#1a1a20') + glow(540, 960, 700, '#4a6aa8', .3);
    const press = pulse(u, .9, .2);
    let inner = rect(-200, -400, 400, 330, '#6fb3e6', { stroke: false, rx: 26 }) + g(house(0, 0, .6, { wall: '#fff8e8', roof: '#c0452a' }), 'translate(0,-80)');
    inner += text(-170, 0, 'Bavarian Village Hotel', 30, '#f4f4f4', { anchor: 'start', font: 'Inter', weight: 700 }) + text(-170, 50, '★★★★☆  4.4', 30, '#ffcf3a', { anchor: 'start', font: 'Inter' }) + text(-170, 100, 'Pool · Restaurant · Free parking', 22, '#aab', { anchor: 'start', font: 'Inter' });
    inner += g(rect(-170, -45, 340, 90, press > 0 ? '#2a9a5a' : '#34b46a', { rx: 45, stroke: false }) + text(0, 14, 'BOOK A ROOM', 34, '#fff', { font: 'Inter', weight: 700 }), `translate(0,260) scale(${1 - press * .06})`);
    s += phone(540, 940, 1.6, inner);
    const hy = lerp(2050, 1690, easeOut(u / .8)) + press * 20;
    s += pointHand(760, hy, 1.3, -12, { sleeve: '#3a3a44' });
    return { svg: s, cam: { z0: 1.0, z1: 1.05 } };
  },
  search(u, d) {
    let s = full('#2a0f0e') + glow(540, 900, 900, '#8a1a14', .5);
    const q = 'Colonia Dignidad'; const n = Math.floor(clamp((u - .2) / 1.0) * q.length);
    let inner = rect(-175, -330, 350, 80, '#fff', { rx: 40, stroke: false }) + circ(-138, -290, 16, 'none', { stroke: '#333', sw: 5 }) + path('M -127 -279 L -112 -264', 'none', { stroke: '#333', sw: 6 }) + text(-100, -279, q.slice(0, n) + ((Math.floor(u * 3) % 2 && n < q.length) ? '|' : ''), 32, '#222', { anchor: 'start', font: 'Inter' });
    s += phone(540, 1000, 1.6, inner);
    s += pointHand(640, lerp(1950, 1640, easeOut(u / .6)) + Math.sin(u * 6) * 8, 1.3, -14, { sleeve: '#3a3a44' });
    return { svg: s, cam: { z0: 1.0, z1: 1.05 } };
  },
};
