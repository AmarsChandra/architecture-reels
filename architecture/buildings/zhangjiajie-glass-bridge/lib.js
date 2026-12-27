// Zhangjiajie Glass Bridge helpers: canyon terrain, sandstone pillars, instanced forest, follow shots.
// 1 unit = 1 m. The bridge runs along X across the canyon; the canyon runs along Z.
import * as THREE from 'three';

export const DY = 4;            // walking surface of the deck
export const XD = 192;          // deck ends at x = ±XD (deck ≈ 385 m)
export const XT = 215;          // towers at x = ±XT (430 m between towers)
export const FLOOR = -296;      // canyon floor (≈300 m below the deck)

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rimHW = z => 188 + 34 * (1 - Math.cos(z / 150)) + 6 * Math.sin(z / 37);
export const floorHW = z => 46 + 12 * Math.sin(z / 90);
const noise = (x, z) => 3 * Math.sin(x * 0.05 + z * 0.031) + 2 * Math.sin(z * 0.07 - x * 0.023) + 1.2 * Math.sin(x * 0.13 + z * 0.11);

export function height(x, z) {
  const ax = Math.abs(x), H = rimHW(z), F = floorHW(z), n = noise(x, z);
  if (ax >= H) {
    const d = ax - H;
    return 3 + 0.25 * n * sm(20, 120, d) + 70 * sm(240, 650, d) * (0.6 + 0.4 * Math.sin(z / 90 + x / 70));
  }
  if (ax <= F) return FLOOR + 0.4 * n + 1.5 * Math.sin(z / 20);
  const u = (ax - F) / (H - F);                 // 0 at the floor, 1 at the rim
  const B = 5, f = u * B, band = Math.floor(f), frac = f - band;
  const s = (band + sm(0.45, 0.95, frac)) / B;   // terraced cliffs with forested ledges
  return FLOOR + (3 - FLOOR) * s + 1.6 * n * Math.sin(Math.PI * u);
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0xc9a982, 0xb8977a, 0xd3b893, 0xa88a70].map(h => new THREE.Color(h));
const GREEN = [0x6fa552, 0x5e9748, 0x7cb35c, 0x4f8a42].map(h => new THREE.Color(h));

export function terrain(parent) {
  const geo = new THREE.PlaneGeometry(2000, 2000, 260, 200); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal, pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const ny = n.getY(f), y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const hh = hash(Math.floor((x + 3000) / 9), Math.floor((z + 3000) / 9));
    if (ny < 0.72) c.copy(ROCK[(Math.floor(y / 11) + 40 + (hh > 0.7 ? 1 : 0)) % 4]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Sandstone pillar (Zhangjiajie quartz-sandstone column) with a green cap. Returns {mesh, top:[x,y,z], r}
export function pillar(parent, x, z, y0, h, r, seed) {
  let s = seed * 9973 + 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const geo = new THREE.CylinderGeometry(r * 0.8, r, h, 7, Math.max(3, Math.round(h / 22)));
  const p = geo.attributes.position, jit = [];
  for (let i = 0; i < 64; i++) jit.push(0.8 + R() * 0.4);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px);
    const k = jit[(Math.round((a + Math.PI) / (Math.PI * 2) * 7) % 7) + 7 * (Math.round((py / h + 0.5) * 6) % 8)];
    p.setX(i, px * k); p.setZ(i, pz * k);
  }
  const g = geo.toNonIndexed(); g.computeVertexNormals();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    c.copy(ROCK[(Math.floor((y + h) / 9) + seed) % 4]);
    if (y > h / 2 - 2) c.copy(GREEN[seed % 4]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.position.set(x, y0 + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.95, 1), new THREE.MeshStandardMaterial({ color: GREEN[(seed + 1) % 4], flatShading: true, roughness: 0.95 }));
  cap.scale.y = 0.35; cap.position.set(x, y0 + h, z); cap.castShadow = true; parent.add(cap);
  return { mesh: m, cap, top: [x, y0 + h, z], r };
}

// Instanced low-poly forest: list of [x,y,z,scale]
export function forest(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.9 }), n);
  const crownGeo = new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.4, 0); crownGeo.scale(1, 1.25, 1);
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5f9a48, 0x6faa55, 0x4e8740, 0x7bb35d, 0x3f7a3a];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s, s); P.set(x, y - 0.2, z);
    M.compose(P, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M);
    crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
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
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}

// Tour bus along +X
export function bus(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.6, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [11.05, 0.8, 2.55], 0x2d3a46, [0, 1.9, 0]);
  for (const dx of [-3.6, 3.4]) for (const dz of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w);
  }
  parent.add(g); return g;
}
