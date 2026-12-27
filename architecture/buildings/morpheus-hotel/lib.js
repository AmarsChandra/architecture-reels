// Morpheus Hotel helpers: follow-camera shots, instancing, the block/void geometry, the exoskeleton
// lattice, instanced palms and a few Cotai Strip neighbours.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
// (copied from turning-torso/lib.js)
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

// Instanced mesh from a list of {p:[x,y,z], s:[sx,sy,sz], r:rotY}  (copied from mountain-dwellings/lib.js)
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------------- the block ----------------
// x = across the long facade, z = depth (front facade faces +z), y = up. Units: metres.
export const BW = 88, BD = 32, FH = 4, NF = 40, TOP = NF * FH, ATR = 6, CELL = 2;
export const PODF = 4, ROOFF = 36;            // floors 0-3 = joined base, 36-39 = joined roof
export const VOIDS = [
  { x: -9, y: 50, rx: 21, ry: 16, ph: 0.4 },
  { x: 11, y: 92, rx: 19, ry: 14, ph: 2.1 },
  { x: -6, y: 127, rx: 17, ry: 12, ph: 4.0 },
];
const wob = (v, a) => 1 + 0.11 * Math.sin(2 * a + v.ph) + 0.06 * Math.sin(3 * a + v.ph * 1.7);
// normalised "distance" from void centre: < 1 inside
export function voidD(v, x, y) { const dx = (x - v.x) / v.rx, dy = (y - v.y) / v.ry; return Math.hypot(dx, dy) / wob(v, Math.atan2(dy, dx)); }
export function whichVoid(x, y, m = 1) { for (let k = 0; k < VOIDS.length; k++) if (voidD(VOIDS[k], x, y) < m) return k; return -1; }
// outline at an offset of `off` metres (approx.) from the nominal edge
export function voidPt(v, a, off = 0) { const w = wob(v, a); return [v.x + Math.cos(a) * (v.rx * w + off), v.y + Math.sin(a) * (v.ry * w + off)]; }
export function rimGeo(v, inner, outer, depth, n = 72) {
  const sh = new THREE.Shape(), hole = new THREE.Path();
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const [x, y] = voidPt(v, a, outer); i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  sh.closePath();
  for (let i = n - 1; i >= 0; i--) { const a = i / n * Math.PI * 2; const [x, y] = voidPt(v, a, inner); i === n - 1 ? hole.moveTo(x, y) : hole.lineTo(x, y); }
  hole.closePath(); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -depth / 2); return g;
}

// ---------------- exoskeleton lattice ----------------
// Returns {members:[{a,b,face}], nodes:[Vector3]} for the two long facades and the two ends.
export function exoLattice() {
  const ys = []; for (let y = 0, j = 0; y < TOP - 4; j++) { ys.push(y); y += 7.5 + j * 0.62; } ys.push(TOP);
  const members = [], nodeMap = new Map();
  const key = p => p.toArray().map(v => v.toFixed(2)).join(',');
  const addNode = p => { const k = key(p); if (!nodeMap.has(k)) nodeMap.set(k, p.clone()); };
  const blocked = (a, b, face) => {
    if (face !== 'front' && face !== 'back') return false;
    for (let s = 0; s <= 8; s++) { const p = a.clone().lerp(b, s / 8); if (whichVoid(p.x, p.y, 1.06) >= 0) return true; }
    return false;
  };
  const add = (a, b, face) => { if (blocked(a, b, face)) return; members.push({ a, b, face }); addNode(a); addNode(b); };
  // long faces
  for (const [face, z] of [['front', BD / 2 + 1.1], ['back', -BD / 2 - 1.1]]) {
    const rows = ys.map((y, j) => {
      const xs = []; const off = j % 2 ? 5.5 : 0;
      if (off) xs.push(-BW / 2);
      for (let x = -BW / 2 + off; x <= BW / 2 + 1e-6; x += 11) xs.push(x);
      if (off) xs.push(BW / 2);
      return xs.map(x => new THREE.Vector3(x, y, z));
    });
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length - 1; i++) add(row[i], row[i + 1], face);
      if (j < rows.length - 1) for (const p of row) for (const q of rows[j + 1]) if (Math.abs(q.x - p.x) > 0.1 && Math.abs(q.x - p.x) < 6) add(p, q, face);
    });
    // members wrapping each void edge
    for (const v of VOIDS) for (let i = 0; i < 18; i++) {
      const [x0, y0] = voidPt(v, i / 18 * Math.PI * 2, 1.4), [x1, y1] = voidPt(v, (i + 1) / 18 * Math.PI * 2, 1.4);
      const a = new THREE.Vector3(x0, y0, z), b = new THREE.Vector3(x1, y1, z); members.push({ a, b, face: face + 'rim' }); addNode(a);
    }
  }
  // the two ends
  for (const [face, x] of [['left', -BW / 2 - 1.1], ['right', BW / 2 + 1.1]]) {
    const rows = ys.map((y, j) => (j % 2 ? [-BD / 2, 0, BD / 2] : [-BD / 2, -BD / 4, BD / 4, BD / 2]).map(z => new THREE.Vector3(x, y, z)));
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length - 1; i++) add(row[i], row[i + 1], face);
      if (j < rows.length - 1) for (const p of row) for (const q of rows[j + 1]) if (Math.abs(q.z - p.z) > 0.1 && Math.abs(q.z - p.z) < 9) add(p, q, face);
    });
  }
  return { members, nodes: [...nodeMap.values()] };
}

// instanced rod helper: unit cylinder along +y from the origin
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function rodGeo(r, seg = 6) { const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0); return g; }
export function setRodInst(mesh, i, a, b, k = 1) {
  _d.copy(b).sub(a); const len = _d.length();
  _o.position.copy(a); _o.quaternion.setFromUnitVectors(_up, _d.normalize());
  _o.scale.set(k > 0.001 ? 1 : 0.0001, Math.max(1e-3, len * k), k > 0.001 ? 1 : 0.0001); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}

// ---------------- instanced palms ----------------
export function palms(parent, kit, list) {
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const leafGeo = new THREE.BoxGeometry(4.2, 0.14, 1.1); leafGeo.translate(2.1, 0, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, kit.mat(0x9a7b58), list.length);
  const leaves = new THREE.InstancedMesh(leafGeo, kit.mat(0x5f9e47), list.length * 7);
  const o = new THREE.Object3D(), m = new THREE.Matrix4(), r = new THREE.Matrix4();
  list.forEach(([x, z, h, rot], i) => {
    o.position.set(x, 0, z); o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    for (let j = 0; j < 7; j++) {
      m.makeTranslation(x, h, z); r.makeRotationY(rot + j / 7 * Math.PI * 2); m.multiply(r); r.makeRotationZ(-0.35 - (j % 2) * 0.25); m.multiply(r);
      leaves.setMatrixAt(i * 7 + j, m);
    }
  });
  for (const q of [trunks, leaves]) { q.castShadow = true; q.receiveShadow = true; parent.add(q); }
  return { trunks, leaves };
}

// ---------------- neighbours on the Cotai Strip ----------------
function banded(parent, kit, [w, h, d], body, band, [x, z], step = 8) {
  kit.box(parent, [w, h, d], body, [x, 0, z]);
  for (let y = step; y < h - 2; y += step) kit.box(parent, [w + 0.4, 1.2, d + 0.4], band, [x, y, z]);
}
export function neighbours(scene, kit) {
  const g = new THREE.Group(); scene.add(g);
  // twin glass slabs (left)
  banded(g, kit, [24, 118, 38], 0x5d7f9c, 0xdfe6ea, [-118, -6]);
  banded(g, kit, [24, 104, 38], 0x5d7f9c, 0xdfe6ea, [-150, -2]);
  kit.box(g, [70, 14, 50], 0xd8d1c4, [-134, 0, -4]);
  // gold tower (right)
  banded(g, kit, [46, 146, 28], 0xd9b45a, 0xf1dca0, [130, -8], 10);
  kit.box(g, [30, 10, 18], 0xc79c3d, [130, 146, -8]);
  kit.box(g, [80, 16, 50], 0xd8d1c4, [134, 0, -10]);
  // long cream resort block with a campanile, across the back road
  kit.box(g, [230, 42, 46], 0xeadbc2, [-40, 0, -150]);
  for (let x = -140; x <= 60; x += 40) kit.box(g, [22, 70, 22], 0xe3cfae, [x, 0, -170]);
  kit.box(g, [12, 96, 12], 0xd9b98c, [70, 0, -120]); kit.box(g, [16, 8, 16], 0xc0362c, [70, 96, -120]);
  // gold domed towers
  for (const [x, h] of [[190, 96], [225, 110], [260, 92]]) {
    banded(g, kit, [28, h, 28], 0xd8a948, 0xf3e2b0, [x, -170], 9);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(13, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xe3b94f, { metalness: 0.3, roughness: 0.5 }));
    dome.position.set(x, h, -170); dome.castShadow = true; g.add(dome);
  }
  // twin towers joined at the top, across the front road
  for (const x of [-150, -100]) banded(g, kit, [26, 120, 26], 0xe7c9c0, 0xf6ede8, [x, 330], 9);
  kit.box(g, [76, 18, 24], 0xe7c9c0, [-125, 102, 330]);
  return g;
}

// instanced filler city between radii r0 and r1
export function filler(scene, kit, rng, { r0 = 300, r1 = 750, cell = 26, skip = () => false } = {}) {
  const r = rng(808), A = [], B = [];
  for (let x = -r1; x < r1; x += cell) for (let z = -r1; z < r1; z += cell) {
    const d = Math.hypot(x, z); if (d < r0 || d > r1 || skip(x, z) || r() > 0.75) continue;
    const w = cell * (0.5 + r() * 0.35), dd = cell * (0.5 + r() * 0.35), h = 12 + Math.pow(r(), 2) * 90;
    (r() > 0.5 ? A : B).push({ p: [x, h / 2, z], s: [w, h, dd] });
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  inst(scene, box, kit.mat(0xc3c9d0), A); inst(scene, box, kit.mat(0xb4bcc6), B);
}
