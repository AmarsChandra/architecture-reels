// Langkawi Sky Bridge helpers: mountain terrain, rainforest, deck path, props, follow shots.
// 1 unit = 1 m. Deck walking surface at y = 0 (about 660 m above sea level). Deck runs from x = -60 to x = +60,
// bulging toward +z (15 m), which gives a 125 m curved walkway.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smax = (a, b, k = 6) => { const m = Math.max(a, b); return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k)); };
const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export const XE = 60, BULGE = 15;
export const PEAK_A = [-80, -4], PEAK_B = [80, -2], PEAK_TOP = 14;
export const PAD = [0, -55, -11];               // pylon pad (≈ 604.5 m above sea level)
export const TIP = [0, 24.5, 6];                // pylon tip (≈ 686 m), 81.5 m long, leaning ≈ 12°

export const deckP = u => new THREE.Vector3(-XE + 2 * XE * u, 0, BULGE * (1 - (2 * u - 1) ** 2));
export const deckT = u => new THREE.Vector3(2 * XE, 0, -4 * BULGE * (2 * u - 1)).normalize();
export const deckN = u => { const t = deckT(u); return new THREE.Vector3(-t.z, 0, t.x); };   // horizontal normal (+z side)

const noise = (x, z) => 3.2 * Math.sin(x * 0.043 + z * 0.029) + 2.1 * Math.sin(z * 0.067 - x * 0.021) + 1.3 * Math.sin(x * 0.12 + z * 0.1);
const peak = (x, z, [cx, cz], top) => { const r = Math.hypot(x - cx, z - cz); return top - 1.6 * Math.max(0, r - 12) - 0.0006 * Math.max(0, r - 60) ** 2; };

export function height(x, z) {
  const a = peak(x, z, PEAK_A, PEAK_TOP), b = peak(x, z, PEAK_B, PEAK_TOP - 2);
  const zr = -38 - 4 * Math.sin(x / 40);
  const ridge = -20 - 0.006 * x * x - 1.4 * Math.max(0, z - zr) - 1.0 * Math.max(0, zr - z);
  const r = Math.hypot(x, z), floor = -102 - 0.3 * Math.max(0, r - 160);
  let h = smax(smax(a, b), smax(ridge, floor, 8));
  const flatTop = Math.max(sm(24, 12, Math.hypot(x - PEAK_A[0], z - PEAK_A[1])), sm(24, 12, Math.hypot(x - PEAK_B[0], z - PEAK_B[1])));
  h += noise(x, z) * (1 - flatTop);
  const pd = Math.hypot(x - PAD[0], z - PAD[2]);
  h = h + (PAD[1] - h) * sm(14, 7, pd);                       // flat concrete-pad shelf for the pylon
  return h;
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x9b8e7c, 0x8a7f70, 0xa89a86].map(h => new THREE.Color(h));
const GREEN = [0x4f8f45, 0x5a9a4c, 0x447f3e, 0x62a352].map(h => new THREE.Color(h));

export function terrain(parent) {
  const geo = new THREE.PlaneGeometry(1800, 1800, 300, 300); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const ny = n.getY(f), x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 7), Math.floor((z + 3000) / 7));
    c.copy(ny < 0.55 ? ROCK[Math.floor(hh * 3)] : GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced rainforest: list of [x,y,z,scale]. Returns {trunk, crown, list}
export function forest(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 5).translate(0, 1.1, 0), new THREE.MeshStandardMaterial({ color: 0x7a5c40, roughness: 0.9 }), n);
  const crownGeo = new THREE.IcosahedronGeometry(1.4, 0).translate(0, 2.9, 0); crownGeo.scale(1.15, 0.85, 1.15);
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x3f7f3a, 0x4f9445, 0x2f6c33, 0x5fa24f, 0x6aab55, 0x3a7440];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s, s); P.set(x, y - 0.3, z);
    M.compose(P, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M);
    crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown, list };
}

// Follow shots: fn(t, u) -> {pos, look}; also a post-camera hook list (HUD labels, guards)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp((t - s.t0) / (t1 - s.t0));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    dir.cam.updateMatrixWorld(); dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}
export function unitRod(kit, parent, radius, color, opts = {}) {
  const geo = new THREE.CylinderGeometry(radius, radius, 1, 6); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, opts.material || kit.mat(color, opts)); m.castShadow = !!opts.shadow; parent.add(m); return m;
}

// Cable-car gondola (hangs below its grip at the group origin)
export function gondola(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [0.35, 2.6, 0.35], 0x555b61, [0, -2.6, 0]);
  kit.box(g, [0.9, 0.5, 0.5], 0x444a50, [0, -0.5, 0]);
  kit.box(g, [3.2, 2.4, 2.4], color, [0, -5.0, 0]);
  kit.box(g, [3.25, 1.0, 2.45], 0x2d3a46, [0, -3.9, 0], { roughness: 0.3 });
  kit.box(g, [3.4, 0.3, 2.6], 0xf4f1ea, [0, -2.75, 0]);
  parent.add(g); return g;
}

// Helicopter (nose toward +x). Returns group with userData.rotor, userData.tail
export function helicopter(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [6, 2.8, 2.8], 0xe8c547, [0, -1.4, 0], { center: true });
  kit.box(g, [2.2, 1.8, 2.6], 0x2d3a46, [2.6, -1.0, 0], { center: true, roughness: 0.3 });
  kit.box(g, [7, 0.8, 0.8], 0xe8c547, [-6, -0.8, 0], { center: true });
  kit.box(g, [1.4, 2.4, 0.3], 0xd33f2f, [-9.3, 0.1, 0], { center: true });
  for (const s of [1, -1]) { kit.box(g, [6.4, 0.25, 0.25], 0x333333, [0, -3.4, 1.4 * s], { center: true }); kit.box(g, [0.2, 0.8, 0.2], 0x333333, [1.5, -3.0, 1.3 * s], { center: true }); kit.box(g, [0.2, 0.8, 0.2], 0x333333, [-1.5, -3.0, 1.3 * s], { center: true }); }
  kit.box(g, [0.5, 0.9, 0.5], 0x333333, [0, 0.4, 0], { center: true });
  const rotor = new THREE.Group(); rotor.position.y = 0.9; g.add(rotor);
  kit.box(rotor, [15, 0.12, 0.6], 0x2b2b2b, [0, 0, 0], { center: true });
  kit.box(rotor, [0.6, 0.12, 15], 0x2b2b2b, [0, 0, 0], { center: true });
  const tail = new THREE.Group(); tail.position.set(-9.3, 0.3, 0.3); g.add(tail);
  kit.box(tail, [0.2, 3, 0.1], 0x2b2b2b, [0, 0, 0], { center: true });
  g.userData.rotor = rotor; g.userData.tail = tail;
  parent.add(g); return g;
}

// Concrete mixer truck (nose toward +x)
export function mixer(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [8, 1.0, 2.4], 0x3a3f47, [0, 0.6, 0]);
  kit.box(g, [2.2, 2.4, 2.4], 0xe86a5c, [3, 1.6, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.15, 2.6, 0], { roughness: 0.3 });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 4.6, 10), kit.mat(0xd9d4cb)); drum.rotation.z = Math.PI / 2 - 0.2; drum.position.set(-1.2, 2.9, 0); drum.castShadow = true; g.add(drum);
  for (const dx of [3, -0.8, -2.8]) for (const dz of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w);
  }
  g.userData.drum = drum; parent.add(g); return g;
}

// Mobile crane truck (nose toward +x), boom pivot in userData.boom
export function craneTruck(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [10, 1.4, 2.6], 0xf2b632, [0, 0.6, 0]);
  kit.box(g, [2.2, 2.2, 2.6], 0xf2b632, [4.2, 2.0, 0]);
  kit.box(g, [0.1, 1.0, 2.2], 0x2d3a46, [5.35, 2.8, 0], { roughness: 0.3 });
  for (const dx of [3.8, 1.5, -2, -3.8]) for (const dz of [1.3, -1.3]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w);
  }
  const boom = new THREE.Group(); boom.position.set(-3, 2.2, 0); g.add(boom);
  kit.box(boom, [13, 0.9, 0.9], 0xe0a020, [6, 0, 0], { center: true });
  g.userData.boom = boom; parent.add(g); return g;
}
