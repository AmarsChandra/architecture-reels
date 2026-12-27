// Corinth Canal helpers: noise, isthmus terrain with the cut carved in, the dig "plug",
// a miniature Greece map for the hook, vessels (galley on cart, steamer, yacht, tug, cruise ship),
// excavator, houses, follow shots. (noise + withFollow + steamer adapted from suez-canal/lib.js)
import * as THREE from 'three';

// ---------- noise ----------
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz) * 2 - 1;
}
export const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.1 + 5.3, z * 2.1 + 3.1) * 0.28 + vnoise(x * 4.3 + 11.7, z * 4.3 + 7.9) * 0.12;
export const sstep = (a, b, x) => { let k = (x - a) / (b - a); k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// ---------- isthmus world ----------
// Canal along x at z = 0. Gulf of Corinth at x < -XC, Saronic Gulf at x > XC. Water level y = 0.
export const XC = 330;
export const BED = -8, HB = 10.65, SLOPE = Math.tan(75 * Math.PI / 180);   // bottom half-width 10.65 (21.3 m), walls 75 deg
export const coastX = z => XC + 14 * vnoise(z / 70, 3.3);
export function ridge(x, z) {
  const xc = coastX(z), u = Math.abs(x) / xc;
  const core = 77 * Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), 0.5);
  const hills = 7 * fbm(x / 80, z / 80) + 2.5 * vnoise(x / 18, z / 18);
  const land = core + hills * Math.min(1, core / 20);
  const shore = sstep(xc - 30, xc + 10, Math.abs(x));
  return land * (1 - shore) - 7 * shore + (1 - shore) * 1.5;
}
export const canalY = (az, x = 0) => (az < HB ? BED : BED + (az - HB) * SLOPE + Math.min(1, (az - HB) / 3) * (3.2 * vnoise(x / 6 + (az > 0 ? 0 : 50), az / 4) + 1.4 * vnoise(x / 2.2, az / 2)));
export const H = (x, z) => (Math.abs(x) < XC + 60 ? Math.min(ridge(x, z), canalY(Math.abs(z), x + (z < 0 ? 900 : 0))) : ridge(x, z));

const STRATA = [0xd9c08f, 0xcbb07a, 0xe3cfa2, 0xbfa06c, 0xd6bd8a, 0xc8aa78];
const _c = new THREE.Color(), grass = new THREE.Color(0xa7b86a), dry = new THREE.Color(0xc9b57d), sand = new THREE.Color(0xe7d6a8), wet = new THREE.Color(0x9c8a64);
export function landColor(x, z, y) {
  if (y < -0.5) return _c.copy(sand).lerp(wet, Math.min(1, -y / 5));
  if (y < 2) return _c.copy(sand);
  return _c.copy(dry).lerp(grass, sstep(-0.2, 0.5, fbm(x / 50 + 7, z / 50))).offsetHSL(0, 0, 0.04 * vnoise(x / 9, z / 9));
}
export function strataColor(x, y) {
  const band = Math.floor((y + 8 + 1.2 * vnoise(x / 30, 1)) / 3.2);
  return _c.setHex(STRATA[((band % STRATA.length) + STRATA.length) % STRATA.length]).offsetHSL(0, 0, 0.03 * vnoise(x / 6, y / 4));
}
// Hc: final (carved) height, Hf: uncut height. Vertices near the canal keep both so the cut can be dug live.
export function terrain(parent, Hc, Hf) {
  const xs = [], zs = [];
  for (let x = -460; x <= 460; x += 4) xs.push(x);
  for (let z = -420; z < -60; z += 8) zs.push(z);
  for (let z = -60; z < -40; z += 3) zs.push(z);
  for (let z = -40; z <= 40; z += 0.8) zs.push(z);
  for (let z = 43; z <= 60; z += 3) zs.push(z);
  for (let z = 66; z <= 420; z += 8) zs.push(z);
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
  const live = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], y = Hc(x, z), k = (j * nx + i) * 3, yf = Hf(x, z);
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    const cutC = (y < yf - 0.5 ? strataColor(x, y) : landColor(x, z, y)).clone();
    col[k] = cutC.r; col[k + 1] = cutC.g; col[k + 2] = cutC.b;
    if (yf > y + 0.05) { const fc = landColor(x, z, yf).clone(); live.push({ k, x, yc: y, yf, cut: cutC, full: fc }); }
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; idx.push(a, d, b, b, d, e); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m);
  // level(x): rock surface limit at x (Infinity = uncut, BED = fully dug)
  let lastKey = null;
  m.userData.dig = (level, key) => {
    if (key === lastKey) return; lastKey = key;
    for (const v of live) {
      const y = Math.max(v.yc, Math.min(v.yf, level(v.x)));
      pos[v.k + 1] = y;
      const c = y >= v.yf - 0.05 ? v.full : (y <= v.yc + 0.05 ? v.cut : strataColor(v.x, y));
      col[v.k] = c.r; col[v.k + 1] = c.g; col[v.k + 2] = c.b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}

// the rock that fills the cut before digging: slices along x. slice.dig(level) lowers its top.
export function plug(parent, step = 6) {
  const out = [], g = new THREE.Group(); parent.add(g);
  const mTop = new THREE.MeshStandardMaterial({ color: 0xc2b27a, roughness: 0.95, flatShading: true });
  const mFace = new THREE.MeshStandardMaterial({ color: 0xcdb27e, roughness: 0.95, flatShading: true });
  for (let x = -XC - 10; x < XC + 10; x += step) {
    const xm = x + step / 2, top = Math.max(ridge(xm, -14), ridge(xm, 14), ridge(xm, 0));
    if (top < 0.3) continue;
    const w = 2 * (HB + (top - BED) / SLOPE) + 1;
    const geo = new THREE.BoxGeometry(step + 0.05, 1, w); geo.translate(0, 0.5, 0);
    const m = new THREE.Mesh(geo, [mFace, mFace, mTop, mFace, mFace, mFace]);
    m.position.set(xm, BED, 0); m.castShadow = m.receiveShadow = true; g.add(m);
    const s = { m, x: xm, top };
    s.dig = lv => { const h = Math.max(0.001, Math.min(top, lv) - BED); m.scale.y = h; m.visible = lv > BED + 0.05; };
    s.dig(top); out.push(s);
  }
  return out;
}

// ---------- the hook map: Greece in miniature (separate place in the world) ----------
export const MAP = new THREE.Vector3(0, 0, 2600);
export function mapLand(x, z) {      // local coords; >0 = land height
  const a = Math.atan2(z, x), rP = 135 * (1 + 0.16 * vnoise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 2) + 0.12 * Math.sin(a * 3 + 1.2));
  const dP = Math.hypot(x, z * 1.05) - rP;                           // Peloponnese blob
  const dM = (z + 175 + 14 * vnoise(x / 40, 4)) ;                   // mainland: z < -175
  const neck = Math.max(Math.abs(x - 70) - 5, Math.abs(z + 158) - 22); // isthmus
  const d = Math.min(dP, -dM, neck);                                  // < 0 = inside land
  if (d > 0) return -2 - Math.min(6, d * 0.3);
  const inl = Math.min(1, -d / 30);
  return 0.8 + inl * (4 + 26 * Math.max(0, fbm(x / 45 + 3, z / 45) + 0.25)) * (neck === d ? 0.25 : 1);
}
export function mapMesh(parent) {
  const geo = new THREE.PlaneGeometry(700, 700, 175, 175); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = mapLand(x, z); p.setY(i, y);
    if (y < 0) c.setHex(0x8fb4b8); else if (y < 2) c.setHex(0xe7d6a8); else if (y < 14) c.setHex(0x9fb565).offsetHSL(0, 0, 0.04 * vnoise(x / 8, z / 8)); else if (y < 24) c.setHex(0x8f9a5c); else c.setHex(0xb9ad97);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.position.copy(MAP); m.receiveShadow = m.castShadow = true; parent.add(m); return m;
}
// route around the Peloponnese (local map coords), from the Gulf of Corinth to the Saronic Gulf
export const ROUTE = [[45, -160], [-60, -160], [-150, -130], [-175, -40], [-160, 70], [-90, 160], [20, 175], [130, 130], [175, 20], [160, -90], [110, -150], [95, -162]];
export function polyAt(P, u) {
  const L = []; let tot = 0;
  for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); L.push(l); tot += l; }
  let s = Math.max(0, Math.min(1, u)) * tot;
  for (let i = 0; i < L.length; i++) {
    if (s <= L[i] || i === L.length - 1) { const k = Math.min(1, s / L[i]); const [ax, az] = P[i], [bx, bz] = P[i + 1]; return [ax + (bx - ax) * k, az + (bz - az) * k, Math.atan2(-(bz - az), bx - ax), tot]; }
    s -= L[i];
  }
}

// ---------- follow shots ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- vessels (all point +x, origin at waterline / deck base) ----------
export function galley(kit, parent, hullC = 0x7a4f2e) {
  const g = new THREE.Group();
  kit.box(g, [16, 1.8, 3.2], hullC, [0, 0, 0]);
  const bow = kit.box(g, [2.6, 1.8, 2.6], hullC, [8, 0, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [2.4, 0.4, 0.4], 0x4a4f55, [9.8, 0.3, 0]);                        // ram
  const st = kit.box(g, [1.2, 2.6, 2.4], hullC, [-8.2, 0.8, 0]); st.rotation.z = 0.5;
  kit.box(g, [16.2, 0.3, 3.4], 0xe8402f, [0, 1.5, 0]);
  for (const s of [1, -1]) kit.box(g, [0.5, 0.5, 0.5], 0xf4f1ea, [7.2, 1.1, s * 1.55]);   // eyes
  kit.rod(g, [1, 1.8, 0], [1, 11, 0], 0.15, 0x5a3a22);
  kit.box(g, [0.2, 0.2, 7], 0x5a3a22, [1, 10.2, 0], { center: true });
  const sail = kit.box(g, [0.15, 6.5, 6.6], 0xf1e6cf, [1.15, 3.6, 0]);
  const oars = [];
  for (let k = 0; k < 9; k++) for (const s of [1, -1]) { const o = kit.box(g, [0.5, 0.5, 0.2], 0x2b2b2b, [-5 + k * 1.3, 0.7, s * 1.62]); oars.push(o); }   // oar ports
  g.userData.sail = sail; parent.add(g); return g;
}
export function cart(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [17, 0.6, 3.6], 0x6b4a2e, [0, 0.9, 0]);
  const wheels = [];
  for (const x of [-6.5, -2, 2.5, 7]) for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.35, 10), kit.mat(0x4a3420)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.8, s * 0.8); w.castShadow = true; g.add(w); wheels.push(w);
    const sp = kit.box(g, [1.5, 0.18, 0.4], 0x8a6a4a, [0, 0, 0], { center: true }); sp.position.set(x, 0.8, s * 1.0); wheels.push(sp);
  }
  for (const x of [-5, 0, 5]) for (const s of [1, -1]) kit.box(g, [0.4, 1.4, 0.4], 0x5a3a22, [x, 1.2, s * 1.5]);
  g.userData.roll = t => wheels.forEach(w => { if (w.geometry.type === 'BoxGeometry') w.rotation.z = -t * 1.2; else w.rotation.y = t * 1.2; });
  parent.add(g); return g;
}
export function steamer(kit, parent, hull = 0x2b2b2b, band = 0xe8402f) {
  const g = new THREE.Group();
  kit.box(g, [30, 3.4, 6.2], hull, [0, -2.2, 0]);
  const bow = kit.box(g, [4.4, 3.4, 4.4], hull, [15, -2.2, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [30.4, 0.5, 6.4], band, [0, 1.0, 0]);
  kit.box(g, [10, 2.4, 4.4], 0xf4f1ea, [-2, 1.5, 0]);
  kit.box(g, [1.6, 5, 1.6], 0xd9823b, [0, 3.9, 0]);
  kit.box(g, [1.7, 0.8, 1.7], 0x222222, [0, 8.6, 0]);
  const flags = [];
  for (const [mx, mh] of [[9, 13], [-11, 11]]) {
    kit.rod(g, [mx, 1, 0], [mx, 1 + mh, 0], 0.18, 0x6b4a2e);
    const piv = new THREE.Group(); piv.position.set(mx, 1 + mh - 0.3, 0); g.add(piv);
    kit.box(piv, [2.4, 1.3, 0.08], [0x2f6fd0, 0xf4f1ea][flags.length % 2], [-1.2, -0.65, 0], { center: true });
    flags.push(piv);
  }
  // bunting line
  for (let k = 0; k < 10; k++) kit.box(g, [0.5, 0.6, 0.05], [0xe8402f, 0x2f6fd0, 0xf2c14e, 0xf4f1ea][k % 4], [-11 + k * 2, 13 - Math.abs(k - 4.5) * 0.35, 0], { center: true });
  const smoke = [];
  for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8a8f96, { transparent: true, opacity: 0.6, unique: true })); g.add(s); smoke.push(s); }
  g.userData.anim = t => {
    flags.forEach((f, n) => (f.rotation.y = 0.35 * Math.sin(t * 7 + n)));
    smoke.forEach((s, n) => { const u = ((t * 0.9 + n / 5) % 1); s.position.set(-u * 7, 9.2 + u * 5, 0); s.scale.setScalar(0.6 + u * 1.6); s.material.opacity = 0.65 * (1 - u); });
  };
  parent.add(g); return g;
}
export function yacht(kit, parent, hullC = 0xffffff, trim = 0x2f6fd0) {
  const g = new THREE.Group();
  kit.box(g, [14, 1.6, 4], hullC, [0, -0.8, 0]);
  const bow = kit.box(g, [2.8, 1.6, 2.8], hullC, [7, -0.8, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [14.2, 0.3, 4.1], trim, [0, 0.1, 0]);
  kit.box(g, [6, 1.4, 3], 0xf4f1ea, [-1.5, 0.8, 0]);
  kit.box(g, [5, 0.6, 3.1], 0x2d3a46, [-1.5, 1.4, 0]);
  kit.rod(g, [1.5, 0.8, 0], [1.5, 13, 0], 0.12, 0xdddddd);
  const sail = kit.box(g, [6, 10, 0.08], 0xfafafa, [-1.6, 2.6, 0]); sail.geometry.translate(0, 0, 0);
  g.userData.sail = sail; parent.add(g); return g;
}
export function tug(kit, parent, color = 0xe8402f) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.2, 4.4], color, [0, -1.6, 0]);
  const bow = kit.box(g, [3, 2.2, 3], color, [5.5, -1.6, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [11.2, 0.5, 4.6], 0x222222, [0, 0.4, 0]);
  kit.box(g, [4, 2.4, 3.2], 0xf4f1ea, [1.5, 0.9, 0]);
  kit.box(g, [4.1, 0.7, 3.3], 0x2d3a46, [1.5, 2.6, 0]);
  kit.box(g, [1.2, 2.2, 1.2], 0xf2c14e, [-1.2, 3.3, 0]);
  for (const s of [1, -1]) kit.box(g, [9, 0.5, 0.5], 0x222222, [0, -0.2, s * 2.4]);   // fenders
  const smoke = [];
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), kit.mat(0x6e7378, { transparent: true, opacity: 0.6, unique: true })); g.add(s); smoke.push(s); }
  g.userData.anim = t => smoke.forEach((s, n) => { const u = ((t * 1.1 + n / 4) % 1); s.position.set(-1.2 - u * 4, 5.6 + u * 4, 0); s.scale.setScalar(0.6 + u * 1.5); s.material.opacity = 0.6 * (1 - u); });
  parent.add(g); return g;
}
export function cruiseShip(kit, parent, len = 90, W = 16) {
  const g = new THREE.Group();
  kit.box(g, [len, 7, W], 0xf4f4f0, [0, -5, 0]);
  kit.box(g, [len + 0.2, 1.2, W + 0.2], 0x1f3c66, [0, -5.2, 0]);
  const bow = kit.box(g, [W * 0.72, 7, W * 0.72], 0xf4f4f0, [len / 2, -5, 0]); bow.rotation.y = Math.PI / 4;
  for (let d = 0; d < 5; d++) {
    const L = len * (0.82 - d * 0.1);
    kit.box(g, [L, 2.6, W - 1 - d * 0.6], 0xffffff, [-len * 0.06 - d, 2 + d * 2.6, 0]);
    kit.box(g, [L + 0.1, 0.8, W - 0.9 - d * 0.6], 0x5a7fa8, [-len * 0.06 - d, 3.0 + d * 2.6, 0]);   // windows
  }
  kit.box(g, [6, 5, 5], 0xf4f4f0, [-len * 0.25, 15, 0]);
  kit.box(g, [6.2, 1.4, 5.2], 0x1f3c66, [-len * 0.25, 19, 0]);
  const pool = kit.box(g, [10, 0.3, 6], 0x4fb3d9, [-len * 0.05, 15.1, 0]);
  g.userData.bowTop = new THREE.Vector3(len / 2, 2, 0);
  parent.add(g); return g;
}
// steam excavator (1880s style), faces +x. userData.anim(t)
export function excavator(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [7, 1.2, 4.6], 0x2b2b2b, [0, 0, 0]);
  const body = new THREE.Group(); body.position.y = 1.2; g.add(body);
  kit.box(body, [6, 3.6, 4], 0xc9a15a, [-0.5, 0, 0]);
  kit.box(body, [6.4, 0.4, 4.4], 0x6b4a2e, [-0.5, 3.6, 0]);
  kit.box(body, [0.9, 3.5, 0.9], 0x222222, [-2.5, 4, 0]);
  const boom = new THREE.Group(); boom.position.set(2.4, 1.2, 0); body.add(boom);
  kit.box(boom, [9, 0.7, 0.7], 0x6b4a2e, [4.5, 0, 0], { center: true });
  const bucket = kit.box(boom, [1.8, 1.6, 1.8], 0x3a3f47, [9, -0.6, 0], { center: true });
  const smoke = [];
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), kit.mat(0x7a7f86, { transparent: true, opacity: 0.6, unique: true })); body.add(s); smoke.push(s); }
  g.userData.anim = (t, ph = 0) => {
    boom.rotation.z = 0.25 + 0.45 * Math.sin(t * 2.2 + ph);
    body.rotation.y = 0.5 * Math.sin(t * 1.1 + ph);
    smoke.forEach((s, n) => { const u = ((t * 1.0 + n / 4) % 1); s.position.set(-2.5 - u * 2, 7.8 + u * 4, 0); s.scale.setScalar(0.5 + u * 1.4); s.material.opacity = 0.6 * (1 - u); });
  };
  parent.add(g); return g;
}
// whitewashed house with a terracotta roof
export function house(kit, parent, [x, y, z], w = 6, d = 5, h = 4, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h, d], 0xf3eee4, [0, -1, 0]);
  const roof = kit.box(g, [w + 0.4, 0.9, d + 0.4], 0xc4643c, [0, h - 1, 0]);
  kit.box(g, [1.0, 1.6, 0.1], 0x2f6fd0, [w * 0.2, 0, d / 2 + 0.02]);
  kit.box(g, [0.9, 0.9, 0.1], 0x2f6fd0, [-w * 0.25, 1.0, d / 2 + 0.02]);
  return g;
}
export function bigRock(kit, parent, r = 2, color = 0xc8aa78) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), kit.mat(color, { roughness: 0.95 }));
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
