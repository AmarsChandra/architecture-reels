// Chenab Rail Bridge helpers: deep V-shaped rocky river gorge in green foothills, pines, snowy peaks, train, follow shots.
// 1 unit = 1 m. Bridge runs along X (deck top y = DY = 0); the gorge runs along Z; river 359 m below the deck.
import * as THREE from 'three';

export const DY = 0;          // deck top
export const FLOOR = -359;    // river surface (359 m below the deck)
export const XS = 233.5;      // arch springings at x = ±XS (467 m span)
export const YC = -20;        // crown of the arch bottom chord (intrados)
export const YS = -165;       // springing level
export const XE = 657.5;      // deck ends (1,315 m total length)
export const RIM = 430;       // gorge rim (distance from the centre line)
export const RY = -12;        // rim level

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const xc = z => 22 * Math.sin(z / 210) * sm(0, 160, Math.abs(z));        // gorge meander (river centre x)
const widen = z => 1 + 0.25 * sm(120, 600, Math.abs(z)) * (0.6 + 0.4 * Math.sin(z / 110));
const noise = (x, z) => 4.0 * Math.sin(x * 0.06 + z * 0.045) + 2.6 * Math.sin(z * 0.12 - x * 0.035) + 1.6 * Math.sin(x * 0.21 + z * 0.17);

export function prof(a) {
  if (a <= 16) return FLOOR - 0.5;
  if (a <= XS) return FLOOR + (YS - FLOOR) * Math.pow((a - 16) / (XS - 16), 0.85);
  if (a <= RIM) return YS + (RY - YS) * Math.pow((a - XS) / (RIM - XS), 0.8);
  return RY + 11.5 * sm(RIM, 640, a) + 170 * sm(820, 1700, a);
}
export function height(x, z) {
  const w = widen(z), a = Math.abs(x - xc(z)) / w;
  const nz = 0.3 + 0.7 * sm(6, 40, Math.abs(z));
  let y = prof(a) + noise(x, z) * nz * (a > 16 && a < RIM ? 1.8 : 0.6);
  if (Math.abs(z) < 10 && Math.abs(x) > XS - 4 && Math.abs(x) < XS + 14) y = Math.min(y, YS - 2);   // springing benches
  return y;
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x8a7f70, 0x786e61, 0x97897a, 0x6c6358].map(h => new THREE.Color(h));
const GREEN = [0x6f8f4a, 0x648443, 0x7a9a52, 0x5a7a3c].map(h => new THREE.Color(h));
const DRY = [0xa49a6c, 0x989060, 0xaea676].map(h => new THREE.Color(h));

function axis(lim, bands) {
  const out = new Set();
  for (const s of [-1, 1]) { let v = 0; while (v <= lim) { out.add(s * v); const st = bands.find(b => v < b[0])?.[1] ?? bands[bands.length - 1][1]; v += st; } }
  return [...out].sort((a, b) => a - b);
}
export function terrain(parent) {
  const xs = axis(2600, [[480, 6], [900, 15], [1e9, 60]]), zs = axis(2600, [[300, 7], [800, 18], [1e9, 60]]);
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
    if (ny < 0.74) c.copy(ROCK[(Math.floor(y / 9) + 80 + (hh > 0.6 ? 1 : 0)) % 4]);
    else if (y > 60) c.copy(DRY[Math.floor(hh * 3)]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced pines: list of [x,y,z,scale]; tree top ≈ y + 5.2*scale
export const TREE_TOP = 5.2;
export function pines(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 1.4, 5).translate(0, 0.7, 0), new THREE.MeshStandardMaterial({ color: 0x5e4630, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.2, 4.2, 7).translate(0, 3.1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x2f5a36, 0x3a6a3c, 0x284e30, 0x46743f, 0x335c34];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s * (0.85 + (i % 5) * 0.08), s); Pv.set(x, y - 0.3 * s, z);
    M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}

// Distant foothills and snowy peaks
export function mountains(parent, seed = 5) {
  let s = seed * 9973 + 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mats = [0x7f9384, 0x8c9e90, 0x76887a].map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95 }));
  const snow = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, flatShading: true, roughness: 0.8 });
  for (let n = 0; n < 40; n++) {
    const a = (n / 40) * Math.PI * 2 + R() * 0.1, d = 2300 + R() * 700;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = 420 + R() * 520, r = 420 + R() * 300, seg = 6 + Math.floor(R() * 3);
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mats[n % 3]); m.position.set(x, h / 2 + 60, z); m.rotation.y = R() * 3; parent.add(m);
    if (h > 700) { const k = 0.3; const c = new THREE.Mesh(new THREE.ConeGeometry(r * k * 1.02, h * k, seg), snow); c.position.set(x, 60 + h * (1 - k / 2) + 0.5, z); c.rotation.y = m.rotation.y; parent.add(c); }
  }
}

// Simple generic train along +X (plain red/cream coaches). Returns group; length ~ ncars*22
export function train(kit, parent, ncars = 6) {
  const g = new THREE.Group(); parent.add(g);
  for (let k = 0; k < ncars; k++) {
    const x = -k * 22.5;
    kit.box(g, [21.5, 3.6, 3.1], k === 0 ? 0xd8483a : 0xece3cf, [x, 0.9, 0]);
    kit.box(g, [21.5, 0.6, 3.15], 0xb43a2e, [x, 2.6, 0]);
    for (let w = 0; w < 6; w++) kit.box(g, [2.2, 1.0, 3.18], 0x30404c, [x - 8 + w * 3.2, 2.9, 0]);
    kit.box(g, [21.5, 0.35, 3.2], 0x8a8f94, [x, 4.5, 0]);
    if (k === 0) { const nose = kit.box(g, [3, 2.6, 3.1], 0xd8483a, [x + 12, 0.9, 0]); kit.box(g, [0.2, 1.1, 2.4], 0x30404c, [x + 13.5, 2.6, 0]); }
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

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`; hFrac = height as a fraction of frame width
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}
// Box beam from A to B (arrays), width w, depth h
const _UP = new THREE.Vector3(0, 1, 0), BEAM = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export function beam(parent, A, B, w, material, h = w) {
  const m = new THREE.Mesh(BEAM, material), a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), L = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(_UP, d.normalize()); m.scale.set(w, L, h); m.castShadow = true; m.receiveShadow = true;
  m.userData.len = L; parent.add(m); return m;
}
export function setBeam(m, A, B) {
  const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), L = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(_UP, d.normalize()); m.scale.y = Math.max(1e-3, L);
}
