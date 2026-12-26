// Bloukrans Bridge helpers: deep forested gorge on a flat coastal plateau, broadleaf forest, mountains, trucks, follow shots.
// 1 unit = 1 m. Bridge runs along X (deck top y = DY = 0); the gorge runs along Z; river 216 m below the deck.
import * as THREE from 'three';

export const DY = 0;          // deck top
export const FLOOR = -216;    // river surface level (216 m below the deck)
export const XS = 136;        // arch springings at x = ±XS (272 m span)
export const YC = -10;        // crown intrados
export const YS = YC - 62;    // springing level (rise 62 m)
export const XE = 225.5;      // deck ends (451 m total length)
export const RIM = 228;       // gorge rim (distance from centre line)
export const RY = -1.6;       // rim level

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const xc = z => 16 * Math.sin(z / 170) * sm(0, 140, Math.abs(z));           // gorge meander
const widen = z => 1 + 0.3 * sm(70, 420, Math.abs(z)) * (0.6 + 0.4 * Math.sin(z / 95));
const noise = (x, z) => 3.2 * Math.sin(x * 0.07 + z * 0.05) + 2.0 * Math.sin(z * 0.13 - x * 0.04) + 1.2 * Math.sin(x * 0.23 + z * 0.19);

export function prof(a) {
  if (a <= 9) return FLOOR - 0.5;
  if (a <= XS) return FLOOR + (YS - FLOOR) * Math.pow((a - 9) / (XS - 9), 0.8);
  if (a <= RIM) return YS + (RY - YS) * Math.pow((a - XS) / (RIM - XS), 0.72);
  return RY + 0.012 * (a - RIM) + 25 * sm(500, 1100, a);
}
export function height(x, z) {
  const w = widen(z), a = Math.abs(x - xc(z)) / w;
  const nz = 0.3 + 0.7 * sm(4, 30, Math.abs(z));
  let y = prof(a) + noise(x, z) * nz * (a > 9 && a < RIM ? 1.5 : 0.5);
  if (a > RIM - 4 && Math.abs(z) < 9) y = prof(Math.abs(x)) + noise(x, 0) * 0.1;   // road bed
  return y;
}
export const roadY = x => Math.max(DY, height(x, 0) + 0.3);

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x8d8578, 0x7b7469, 0x9a9183, 0x6f685e].map(h => new THREE.Color(h));
const GREEN = [0x5f8f45, 0x55853e, 0x689a4b, 0x4c7a38].map(h => new THREE.Color(h));
const FYN = [0x9aa86a, 0x8f9f62, 0xa3ae74].map(h => new THREE.Color(h));

function axis(lim, bands) {
  const out = new Set();
  for (const s of [-1, 1]) { let v = 0; while (v <= lim) { out.add(s * v); const st = bands.find(b => v < b[0])?.[1] ?? bands[bands.length - 1][1]; v += st; } }
  return [...out].sort((a, b) => a - b);
}
export function terrain(parent) {
  const xs = axis(2400, [[260, 4.5], [650, 12], [1e9, 60]]), zs = axis(2400, [[240, 6], [650, 15], [1e9, 60]]);
  const nx = xs.length, nz = zs.length, pos = [];
  const P = (i, j) => [xs[i], height(xs[i], zs[j]), zs[j]];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1);
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const ny = n.getY(f), y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const x = p.getX(f), z = p.getZ(f), hh = hash(Math.floor((x + 3000) / 9), Math.floor((z + 3000) / 9));
    if (ny < 0.55) c.copy(ROCK[(Math.floor(y / 7) + 60 + (hh > 0.6 ? 1 : 0)) % 4]);
    else if (y > -4 && Math.abs(x) > RIM + 20) c.copy(FYN[Math.floor(hh * 3)]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced broadleaf forest trees: list of [x,y,z,scale]; tree top ≈ y + 3.9*scale
export const TREE_TOP = 3.9;
export function forest(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 2.0, 5).translate(0, 1.0, 0), new THREE.MeshStandardMaterial({ color: 0x6e5236, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.4, 0).translate(0, 2.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x2f5f2c, 0x3c6e33, 0x29552a, 0x4a7a3a, 0x355f2f, 0x557f3c];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s * 1.15, s * (0.85 + (i % 5) * 0.07), s * 1.15); Pv.set(x, y - 0.3 * s, z);
    M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}

// Distant green-grey mountains (north side, -z), low hills elsewhere
export function mountains(parent, seed = 4) {
  let s = seed * 9973 + 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mats = [0x8fa39a, 0x9db0a7, 0x86998f].map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95 }));
  for (let n = 0; n < 30; n++) {
    const a = -Math.PI * 0.95 + (n / 30) * Math.PI * 0.9 + R() * 0.08, d = 1900 + R() * 500;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = 300 + R() * 380, r = 380 + R() * 260;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(R() * 3)), mats[n % 3]); m.position.set(x, h / 2 + 10, z); m.rotation.y = R() * 3; parent.add(m);
  }
}

// Truck along +X
export function truck(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 2.6, 2.4], color, [4.0, 0.5, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [5.22, 1.8, 0]);
  kit.box(g, [7.6, 2.9, 2.5], 0xeeeae2, [-1.2, 0.6, 0]);
  for (const dx of [-3.8, -2.6, 4.0]) for (const dz of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w);
  }
  return g;
}

// Follow shots: fn(t, u) -> {pos, look} (same punch handling as the Director)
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
