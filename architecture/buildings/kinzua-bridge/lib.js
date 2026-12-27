// Kinzua Bridge helpers: valley terrain, lattice towers (merged geometry), paths, trains, forest.
import * as THREE from 'three';

// 1 unit = 1 m. Bridge runs along X at z = 0; Kinzua Creek valley runs along Z.
export const NT = 20, PITCH = 30.5, X0 = -290;               // 20 towers, 100 ft spacing
export const TX = Array.from({ length: NT }, (_, i) => X0 + i * PITCH);
export const DECK = 92;                                       // rail top = 301 ft above the creek
export const TL = 11.7;                                       // tower length along the bridge (38.5 ft)
export const RIM = 305;
export const FALLEN = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]; // 11 towers knocked down in 2003

const sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const creekX = z => 9 * Math.sin(z / 75) * sm(30, 120, Math.abs(z));
export function ground(x, z) {
  const ax = Math.abs(x - creekX(z) * (1 - sm(0, RIM, Math.abs(x))));
  let g = 92 * Math.pow(Math.min(1, ax / RIM), 1.78);
  // the valley head closes off at the far end (+z), so a train can loop around it
  g = g + (92 - g) * sm(230, 430, z);
  const plateau = sm(RIM - 30, RIM + 20, Math.abs(x)) + sm(300, 430, z) * (1 - sm(RIM - 30, RIM + 20, Math.abs(x)));
  const band = sm(14, 60, Math.abs(z));                                 // keep the bridge line smooth
  g += plateau * (4.5 * Math.sin(x / 41 + 1) * Math.sin(z / 33) + 2 * Math.sin(x / 13 + z / 17)) * band;
  g += (1 - plateau) * band * (1.6 * Math.sin(x * 0.09 + z * 0.05) * Math.sin(z * 0.07 - x * 0.03));
  g -= 2.6 * (1 - sm(2, 9, Math.abs(x - creekX(z))));                 // creek channel
  return g;
}
export const towerBase = i => ground(TX[i], 0) - 0.6;

export function terrain(parent) {
  const geo = new THREE.PlaneGeometry(1700, 1500, 240, 200); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + 100; p.setXYZ(i, x, ground(x, z), z); }
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const FLOOR = [0x7fae5a, 0x6e9e4c, 0x8cba62, 0x77a855].map(h => new THREE.Color(h));
  const ROCK = [0xb9a582, 0xa38f70, 0xc4b08c].map(h => new THREE.Color(h));
  const FIELD = [0xc9c48a, 0x9cc274, 0xb5c47a, 0x8fb862].map(h => new THREE.Color(h));
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (let f = 0; f < pos.count; f += 3) {
    const ny = n.getY(f), y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    if (y < 0.4) c.setHex(0x9a8a6a);
    else if (ny < 0.78) c.copy(ROCK[Math.floor(y / 6) % 3]);
    else if (y > 86) c.copy(FIELD[Math.floor(hash(Math.floor((x + 2000) / 24), Math.floor((z + 2000) / 18)) * 4)]);
    else c.copy(FLOOR[Math.floor(hash(Math.floor((x + 2000) / 8), Math.floor((z + 2000) / 8)) * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; parent.add(m); return m;
}

// ---------- merged geometry builder ----------
const _up = new THREE.Vector3(0, 1, 0);
export class Merger {
  constructor() { this.pos = []; this.nor = []; }
  add(geo, matrix) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(matrix);
    this.pos.push(g.attributes.position.array); this.nor.push(g.attributes.normal.array); g.dispose();
  }
  rod(A, B, r, sides = 6) {
    const a = A instanceof THREE.Vector3 ? A : new THREE.Vector3(...A), b = B instanceof THREE.Vector3 ? B : new THREE.Vector3(...B);
    const d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return;
    const geo = Merger.cyl[sides] || (Merger.cyl[sides] = (() => { const c = new THREE.CylinderGeometry(1, 1, 1, sides, 1, true); c.translate(0, 0.5, 0); return c; })());
    const q = new THREE.Quaternion().setFromUnitVectors(_up, d.normalize());
    this.add(geo, new THREE.Matrix4().compose(a, q, new THREE.Vector3(r, len, r)));
  }
  box(w, h, d, x, y, z, ry = 0) {
    this.add(Merger.bx, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(_up, ry), new THREE.Vector3(w, h, d)));
  }
  build(material) {
    const n = this.pos.reduce((s, a) => s + a.length, 0), P = new Float32Array(n), N = new Float32Array(n);
    let o = 0; this.pos.forEach((a, i) => { P.set(a, o); N.set(this.nor[i], o); o += a.length; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; return m;
  }
}
Merger.cyl = {}; Merger.bx = new THREE.BoxGeometry(1, 1, 1);

// tower half-width across the bridge (z) at height y above its base, for a tower of height H
export const halfW = (y, H) => 3 + (H - y) * 0.11;
// lattice tower of height H, base at y = 0, centred on x = 0. Returns {mesh, legs:[[x,z],...], panels}
export function towerMesh(H, material) {
  const M = new Merger(), hx = TL / 2;
  const nP = Math.max(1, Math.round(H / 9)), ys = Array.from({ length: nP + 1 }, (_, k) => (H * k) / nP);
  const P = (sx, y, sz) => new THREE.Vector3(sx * hx, y, sz * halfW(y, H));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.rod(P(sx, 0, sz), P(sx, H, sz), 0.38, 6);
  for (let k = 0; k < nP; k++) {
    const y0 = ys[k], y1 = ys[k + 1];
    // horizontal struts
    for (const s of [-1, 1]) { M.rod(P(-1, y1, s), P(1, y1, s), 0.16, 5); M.rod(P(s, y1, -1), P(s, y1, 1), 0.16, 5); }
    // X-bracing in the transverse faces, single diagonals in the long faces
    for (const s of [-1, 1]) { M.rod(P(s, y0, -1), P(s, y1, 1), 0.11, 4); M.rod(P(s, y0, 1), P(s, y1, -1), 0.11, 4); M.rod(P(-1, y0, s), P(1, y1, s), 0.11, 4); }
  }
  const mesh = M.build(material);
  return { mesh, legs: [[-hx, -halfW(0, H)], [hx, -halfW(0, H)], [-hx, halfW(0, H)], [hx, halfW(0, H)]] };
}
// deck truss over one tower pitch, centred on x = 0, rail top at y = 0
export function deckMesh(material, tieMat) {
  const M = new Merger(), L = PITCH, h = 3.2, zG = 1.7;
  for (const s of [-1, 1]) {
    M.box(L, 0.35, 0.45, 0, -0.9, s * zG); M.box(L, 0.35, 0.45, 0, -0.9 - h, s * zG);
    const n = 8;
    for (let k = 0; k <= n; k++) { const x = -L / 2 + (L * k) / n; M.rod([x, -0.9 - h, s * zG], [x, -0.9, s * zG], 0.12, 4); if (k < n) M.rod([x, -0.9 - h, s * zG], [x + L / n, -0.9, s * zG], 0.09, 4); }
  }
  for (let k = 0; k < 6; k++) { const x = -L / 2 + 2.5 + k * 5.1; M.rod([x, -0.9 - h, -zG], [x, -0.9 - h, zG], 0.09, 4); }
  const m = M.build(material);
  const T = new Merger();
  for (let x = -L / 2 + 0.35; x < L / 2; x += 0.75) T.box(0.24, 0.18, 2.7, x, -0.55, 0);
  const ties = T.build(tieMat);
  const R = new Merger();
  for (const s of [-1, 1]) R.box(L, 0.18, 0.12, 0, -0.33, s * 0.72);
  const rails = R.build(material);
  const g = new THREE.Group(); g.add(m, ties, rails); return g;
}

// ---------- paths (arc-length parametrised polylines) ----------
export class Path {
  constructor(pts) {
    this.p = pts; this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    this.len = this.cum.at(-1);
  }
  at(s) {
    s = Math.min(this.len - 1e-3, Math.max(0, s)); let lo = 1, hi = this.cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.cum[m] < s) lo = m + 1; else hi = m; }
    const i = lo, k = (s - this.cum[i - 1]) / (this.cum[i] - this.cum[i - 1]);
    return { p: this.p[i - 1].clone().lerp(this.p[i], k), d: this.p[i].clone().sub(this.p[i - 1]).normalize() };
  }
}
// smooth polyline through control points (Catmull-Rom), sampled every `step` m, y from fy(x,z)
export function smoothPath(ctrl, fy, step = 3) {
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const n = Math.ceil(curve.getLength() / step), pts = curve.getSpacedPoints(n);
  pts.forEach(v => (v.y = fy(v.x, v.z)));
  return new Path(pts);
}

// ---------- trains ----------
export function locomotive(kit, color = 0x2b2f36, trim = 0xc0392b) {
  const g = new THREE.Group(), wheels = [];
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.2, 14), kit.mat(color, { roughness: 0.5, metalness: 0.3 }));
  boiler.rotation.z = Math.PI / 2; boiler.position.set(1.2, 2.55, 0); boiler.castShadow = true; g.add(boiler);
  for (const x of [-0.6, 1.6, 3.4]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.25, 14), kit.mat(0xd4a83c, { metalness: 0.5, roughness: 0.4 })); b.rotation.z = Math.PI / 2; b.position.set(x, 2.55, 0); g.add(b); }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 1.7, 10), kit.mat(0x1c1f24)); stack.position.set(3.9, 4.25, 0); stack.castShadow = true; g.add(stack);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), kit.mat(0xd4a83c, { metalness: 0.5, roughness: 0.4 })); dome.position.set(1.4, 3.7, 0); g.add(dome);
  kit.box(g, [3.0, 3.1, 2.8], trim, [-3.2, 1.6, 0]);
  kit.box(g, [3.4, 0.3, 3.1], 0x1c1f24, [-3.2, 4.7, 0]);
  kit.box(g, [1.0, 0.9, 2.82], 0xf4e7b0, [-3.0, 3.3, 0], { emissive: 0x6b5a20 });
  kit.box(g, [11, 0.5, 2.6], 0x1c1f24, [0, 0.9, 0]);
  const cc = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.5, 4), kit.mat(trim)); cc.rotation.z = -Math.PI / 2; cc.position.set(5.6, 1.0, 0); g.add(cc);
  const lamp = kit.box(g, [0.6, 0.6, 0.6], 0xfff2b0, [4.6, 3.6, 0], { emissive: 0xffd36b });
  for (const [x, r] of [[-2.6, 0.85], [-0.6, 0.85], [1.4, 0.85], [3.6, 0.5], [4.6, 0.5]]) for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.25, 12), kit.mat(trim)); w.rotation.x = Math.PI / 2; w.position.set(x, r + 0.05, s * 1.15); w.castShadow = true; g.add(w); wheels.push(w);
    const sp = kit.box(w, [r * 1.7, 0.27, 0.14], 0xf4f4f0, [0, -0.07, 0]); sp.position.y = 0;
  }
  const rod = kit.box(g, [4.2, 0.18, 0.12], 0xd9d9d9, [-0.6, 0.85, 1.32]);
  g.userData = { wheels, rod, len: 12.5 };
  return g;
}
export function tender(kit) {
  const g = new THREE.Group(), wheels = [];
  kit.box(g, [6, 2.2, 2.7], 0x2b2f36, [0, 1.1, 0]); kit.box(g, [5.4, 0.6, 2.3], 0x15171a, [0, 3.3, 0]);
  for (const x of [-2, -0.9, 0.9, 2]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 10), kit.mat(0x1c1f24)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, s * 1.15); g.add(w); wheels.push(w); }
  g.userData = { wheels, len: 6.8 }; return g;
}
export function hopper(kit, color) {
  const g = new THREE.Group(), wheels = [];
  kit.box(g, [8.5, 2.6, 2.8], color, [0, 1.1, 0]);
  const coal = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x1a1a1a)); coal.scale.set(3.8, 0.7, 1.2); coal.position.y = 3.75; coal.castShadow = true; g.add(coal);
  for (const x of [-3.3, -2.3, 2.3, 3.3]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.2, 10), kit.mat(0x1c1f24)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.48, s * 1.15); g.add(w); wheels.push(w); }
  g.userData = { wheels, len: 9.3 }; return g;
}
// a train = list of cars; place along a path with the head at arc length s
export function makeTrain(kit, parent, nCars = 5, big = 1) {
  const g = new THREE.Group(); parent.add(g);
  const cars = [locomotive(kit), tender(kit)];
  const cols = [0x8a4b32, 0x6d4c3d, 0x7a3e2c, 0x5c4a3f, 0x8a4b32, 0x6d4c3d];
  for (let k = 0; k < nCars; k++) cars.push(hopper(kit, cols[k % cols.length]));
  cars.forEach(c => { c.scale.setScalar(big); g.add(c); });
  const smoke = [];
  for (let k = 0; k < 16; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xe9e6e1, { transparent: true, opacity: 0.85, unique: true })); s.castShadow = false; parent.add(s); smoke.push(s); }
  const place = (path, s, t, puff = 1) => {
    let off = 0;
    cars.forEach((c, k) => {
      const L = c.userData.len * big, a = path.at(s - off - L / 2), b = path.at(s - off - L / 2 + 1);
      c.position.copy(a.p);
      // car's local +x points along the path direction
      c.rotation.set(0, Math.atan2(-a.d.z, a.d.x), Math.asin(Math.max(-1, Math.min(1, a.d.y))));
      for (const w of c.userData.wheels) w.rotation.y = -s / 0.85;
      off += L + 0.8 * big;
    });
    smoke.forEach((m, k) => {
      const age = ((t * 1.6 + k / smoke.length) % 1);
      const back = path.at(s - age * 22 * puff);
      m.visible = g.visible && puff > 0.01;
      m.position.set(back.p.x + 3.9 * big * back.d.x, back.p.y + 5 * big + age * 9 * puff, back.p.z + back.d.z * 3.9 * big + Math.sin(k * 2.1) * age * 3);
      m.scale.setScalar((0.6 + age * 2.6) * big * puff); m.material.opacity = 0.85 * (1 - age);
    });
  };
  return { group: g, cars, smoke, place, show(v) { g.visible = v; smoke.forEach(m => (m.visible = v)); } };
}

// instanced forest: [[x,y,z,s],...]
export function forest(parent, list, mat) {
  const n = list.length, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5), mat(0x7a5c40), n);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.3, 3.2, 6), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const greens = [0x3f7a35, 0x4f8a3c, 0x2f6a30, 0x5b9a44, 0x6faa55, 0x467f3a];
  list.forEach(([x, y, z, s], i) => {
    m.compose(new THREE.Vector3(x, y + 0.8 * s, z), q, new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y + 2.9 * s, z), q.setFromEuler(new THREE.Euler(0, i, 0)), new THREE.Vector3(s, s * 1.2, s)); crown.setMatrixAt(i, m); q.identity();
    crown.setColorAt(i, c.setHex(greens[i % greens.length]));
  });
  for (const o of [trunk, crown]) { o.castShadow = true; o.receiveShadow = true; parent.add(o); }
  return { trunk, crown };
}

// screen-anchored overlay (child of the camera). ny = NDC y of the centre (-1..1), nh = NDC height.
export function hud(kit, camera, text, ny, nh, opts = {}) {
  const D = 10, half = D * Math.tan(THREE.MathUtils.degToRad(25));
  const s = opts.bubble ? kit.bubble(camera, text, [opts.nx * half || 0, ny * half, -D], nh * half) : kit.label(camera, text, [(opts.nx || 0) * half, ny * half, -D], nh * half, { depthTest: false, color: opts.color || '#ffffff' });
  s.material.depthTest = false; s.visible = false; return s;
}

// Follow shots: dir.follow(t0, (t, u) => ({pos, look}), fov)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
