// Millau Viaduct helpers: geometry constants, terrain, follow shots, props.
import * as THREE from 'three';

// 1 unit = 4 m. Bridge spans X (north = -X), the Tarn valley runs along Z.
export const XA = 307.5;                                         // abutments at x = ±XA (2460 m)
export const PX = [-256.5, -171, -85.5, 0, 85.5, 171, 256.5];    // 7 piers (spans 204 / 6×342 / 204 m)
export const PH = [23.6, 61.2, 55.3, 36.0, 34.1, 28.0, 19.4];    // pier heights (P2 = 245 m)
export const TX = [-282, -213.75, -42.75, 42.75, 128.25, 213.75, 282]; // 7 temporary towers (mid-span)
export const XJ = -128;                                          // where the two halves meet (over the Tarn)
export const DW = 8, DD = 1.05;                                  // deck width / depth
export const MAST = 23.5;                                        // pylon + mast height above the deck
export const deckY = x => 70 + 0.03 * x;                         // deck surface (3 % slope)
export const deckZ = x => (x * x) / 10000 - 4.7;                 // plan curve (R = 20 km)
export const deckP = (x, y = 0, off = 0) => { const n = normal(x); return new THREE.Vector3(x + n.x * off, deckY(x) + y, deckZ(x) + n.z * off); };
export const tangent = x => new THREE.Vector3(1, 0.03, x / 5000).normalize();
export const normal = x => new THREE.Vector3(-x / 5000, 0, 1).normalize();   // horizontal, points +Z
export const groundAt = i => deckY(PX[i]) - DD - PH[i];

// ---------- terrain ----------
const PROF = [[-1100, 53], [-560, 53], [-400, 56.6], [-310, 59.4], [-285, 52], [-256.5, groundAt(0)], [-220, 20], [-190, 6], [-171, groundAt(1)],
  [-150, 1.6], [-139, 0.2], [-117, 0.2], [-105, 3], [-85.5, groundAt(2)], [-45, 22], [0, groundAt(3)], [45, 35.5], [85.5, groundAt(4)], [130, 42],
  [171, groundAt(5)], [215, 51.5], [256.5, groundAt(6)], [285, 70], [310, 78.4], [400, 80.8], [600, 86.8], [760, 91.6], [1100, 93]];
function prof(x) {
  if (x <= PROF[0][0]) return PROF[0][1];
  for (let i = 1; i < PROF.length; i++) if (x <= PROF[i][0]) { const [a, ya] = PROF[i - 1], [b, yb] = PROF[i]; return ya + (yb - ya) * (x - a) / (b - a); }
  return PROF[PROF.length - 1][1];
}
const sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const shift = z => 10 * Math.sin(z / 90) * sm(40, 140, Math.abs(z));
export const riverX = z => XJ + shift(z);
export const TOWN = [-235, -380, -30, -190];   // x0 z0 x1 z1
export const STREET_X = -175;
export function height(x, z) {
  const s = shift(z);
  let h = prof(x - s);
  let am = sm(10, 30, Math.abs(x - riverX(z)));
  for (let i = 0; i < 7; i++) am *= sm(7, 22, Math.hypot(x - PX[i], z - deckZ(PX[i])));
  am *= sm(10, 30, Math.hypot(x + 171, z - 70));
  h += am * (Math.sin(x * 0.05 + z * 0.031) * Math.sin(z * 0.043 - x * 0.02) * 3.2 + Math.sin(x * 0.13 + 1.7) * Math.sin(z * 0.11) * 1.2);
  // the town of Millau on the valley floor (keeps the river channel)
  const [x0, z0, x1, z1] = TOWN;
  const w = sm(x0 - 30, x0, x) * (1 - sm(x1, x1 + 30, x)) * sm(z0 - 30, z0, z) * (1 - sm(z1, z1 + 40, z));
  if (w > 0 && Math.abs(x - riverX(z)) > 11) h = h + (2.6 - h) * w;
  return h;
}
export function terrain(kit, parent) {
  const geo = new THREE.PlaneGeometry(2200, 1800, 220, 150); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0, z = p.getZ(i) - 100; p.setXYZ(i, x, height(x, z), z); }
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), cGrass = new THREE.Color(0x9cc274), cDry = new THREE.Color(0xc9c48a), cRock = new THREE.Color(0xcdb79a), cFloor = new THREE.Color(0x8fca70);
  const FIELDS = [0xd6c98a, 0x9cc274, 0xb59a62, 0x7fae5a, 0xe0d39c, 0x6e9e4c, 0xc4b276].map(h => new THREE.Color(h));
  const SLOPE = [0x6f9e50, 0x86b562, 0x5d8c45, 0x9cc274].map(h => new THREE.Color(h));
  const ROCK = [0xd3bf9f, 0xb29a7c, 0xc6ad8a].map(h => new THREE.Color(h));
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (let f = 0; f < pos.count; f += 3) {
    const ny = n.getY(f), y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    if (ny < 0.82) c.copy(ROCK[Math.floor(y / 5) % 3]);
    else if (ny > 0.95) c.copy(FIELDS[Math.floor(hash(Math.floor((x + 2000) / 26), Math.floor((z + 2000) / 19)) * 7)]);
    else c.copy(SLOPE[Math.floor(hash(Math.floor((x + 2000) / 9), Math.floor((z + 2000) / 9)) * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Follow shots: fn(t, u) -> {pos, look}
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

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
}
// box oriented from A to B (length along the segment)
export function segBox(parent, kit, A, B, w, h, color, opts = {}) {
  const len = A.distanceTo(B);
  const m = kit.box(parent, [w, h, len + (opts.extra ?? 0.05)], color, [0, 0, 0], { center: true, ...opts });
  m.position.copy(A).add(B).multiplyScalar(0.5);
  const dir = B.clone().sub(A).normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  return m;
}
// tapered box: base (wx0, wz0), top (wx1, wz1), height h, base at y=0
export function frustum(wx0, wz0, wx1, wz1, h) {
  const g = new THREE.BoxGeometry(1, h, 1); g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const top = p.getY(i) > h / 2; p.setX(i, p.getX(i) * (top ? wx1 : wx0)); p.setZ(i, p.getZ(i) * (top ? wz1 : wz0)); }
  g.computeVertexNormals(); return g;
}

// asphalt + lane markings texture for the deck top
export function roadTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5b6066'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#c9ccd0'; g.fillRect(0, 118, 256, 20);           // central median
  g.fillStyle = '#f4f4f0';
  for (const y of [14, 236]) g.fillRect(0, y, 256, 5);             // edge lines
  for (const y of [66, 188]) for (let x = 0; x < 256; x += 64) g.fillRect(x, y, 36, 4);  // lane dashes
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// small low-poly car (2 meshes) ~1.2 units long, built along +X
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.2, 0.34, 0.55], color, [0, 0.08, 0]);
  kit.box(g, [0.62, 0.26, 0.5], 0x2d3a46, [-0.08, 0.42, 0]);
  parent.add(g); return g;
}
export function truck(kit, parent) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  kit.box(body, [3.0, 1.05, 0.65], 0xf4f1ea, [-0.5, 0.2, 0]);
  kit.box(body, [0.75, 0.8, 0.62], 0xe8402f, [1.45, 0.2, 0]);
  kit.box(body, [0.1, 0.32, 0.5], 0x2d3a46, [1.83, 0.62, 0]);
  kit.box(body, [3.1, 0.08, 0.68], 0x3a3f47, [-0.5, 0.12, 0]);
  for (const x of [-1.5, -1.1, 1.4]) for (const s of [-1, 1]) kit.box(body, [0.36, 0.36, 0.1], 0x222222, [x, 0, s * 0.3]);
  const logo = kit.box(body, [1.6, 0.4, 0.02], 0x4f8fd6, [-0.5, 0.55, 0.33]);
  g.userData.body = body; parent.add(g); return g;
}
export function satellite(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [1.6, 1.6, 2.2], 0xd9b44a, [0, 0, 0], { center: true, metalness: 0.4, roughness: 0.4 });
  for (const s of [-1, 1]) kit.box(g, [0.1, 1.4, 5], 0x2f4f8f, [0, 0, s * 3.8], { center: true, metalness: 0.3, roughness: 0.3 });
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.6, 12, 1, true), kit.mat(0xf4f4f0)); dish.position.y = -1.1; dish.rotation.x = Math.PI; g.add(dish);
  parent.add(g); return g;
}
// low-poly Eiffel Tower (324 m -> 81 units), base at y = 0
export function eiffel(kit, parent) {
  const g = new THREE.Group(), C = 0x8a6d4f, H = 81;
  const half = y => 15.6 * Math.pow(1 - y / 76, 2.1) + 0.8;   // half-width of the leg footprint vs height
  const ys = [0, 6, 14, 22, 30, 40, 50, 60, 70, 76];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < ys.length - 1; i++) {
    const a = new THREE.Vector3(sx * half(ys[i]), ys[i], sz * half(ys[i])), b = new THREE.Vector3(sx * half(ys[i + 1]), ys[i + 1], sz * half(ys[i + 1]));
    kit.rod(g, a.toArray(), b.toArray(), Math.max(0.35, 1.5 - i * 0.16), C, { shadow: true });
  }
  for (const [y, w] of [[14.5, 2 * half(14.5) + 3], [29, 2 * half(29) + 2], [69, 4]]) kit.box(g, [w, 1.4, w], C, [0, y, 0]);
  // arches on the first level
  for (const [sx, sz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(8, 0.45, 6, 16, Math.PI), kit.mat(C));
    arc.position.set(sx * half(7), 6.5, sz * half(7)); arc.rotation.y = ry; arc.castShadow = true; g.add(arc);
  }
  kit.rod(g, [0, 70, 0], [0, H, 0], 0.45, C);
  parent.add(g); return g;
}

// instanced forest: positions [[x,y,z,s],...]
export function forest(kit, parent, list) {
  const n = list.length, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5), kit.mat(0x8a6a4a), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.3, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const greens = [0x4f8a3c, 0x6faa55, 0x3f7a35, 0x7fb860, 0x5b9a44];
  list.forEach(([x, y, z, s], i) => {
    m.compose(new THREE.Vector3(x, y + 0.8 * s, z), q, new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y + 2.4 * s, z), q.setFromEuler(new THREE.Euler(0, i, 0)), new THREE.Vector3(s, s * 1.25, s)); crown.setMatrixAt(i, m); q.identity();
    crown.setColorAt(i, c.setHex(greens[i % 5]));
  });
  for (const o of [trunk, crown]) { o.castShadow = true; o.receiveShadow = true; parent.add(o); }
  return { trunk, crown };
}
