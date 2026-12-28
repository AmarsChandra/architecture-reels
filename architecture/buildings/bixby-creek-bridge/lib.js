// Bixby Creek Bridge helpers: Big Sur coastal canyon terrain, conifers, instanced beams, follow shots.
// 1 unit = 1 m. Bridge runs along X (deck top y = 0), canyon runs along Z, Pacific towards +Z.
import * as THREE from 'three';

export const XS = 50;          // arch springings at x = ±XS (≈100 m span)
export const YS = -48;         // springing height
export const YCR = -3.6;       // rib centre-line height at the crown
export const XE = 112;         // deck ends (≈ 218 m total length)
export const FLOOR = -84;      // creek bed under the bridge
export const SEA = -86;        // ocean level
export const DECK_W = 8;
export const PADY = 9;          // viewpoint turnout level

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const archY = x => YCR - (YCR - YS) * Math.pow(x / XS, 2);                // rib centre line
export const ribD = x => 2.6 + 2.0 * Math.pow(x / XS, 2);                         // rib depth
export const archSlope = x => -2 * (YCR - YS) * x / (XS * XS);

export const xc = z => 14 * Math.sin(z / 95) * sm(50, 220, -z);                   // canyon meander inland
export const coast = x => 24 + 30 * sm(45, 150, Math.abs(x)) + 5 * Math.sin(x / 37) + 4 * Math.sin(x / 13 + 1);
export const xr = z => -178 + 28 * Math.sin((z + 20) / 48);                         // old inland dirt road (z < 0)
const noise = (x, z) => 2.2 * Math.sin(x * 0.11 + z * 0.07) + 1.4 * Math.sin(z * 0.19 - x * 0.05) + 0.8 * Math.sin(x * 0.37 + z * 0.29);

const inland = z => 150 * Math.pow(sm(-30, -560, z), 1.2);
function plateau(x, z, withNoise = true) {
  const roll = 6 * Math.sin(x / 60) * Math.cos(z / 75) * sm(10, 60, Math.abs(z)) + 8 * sm(120, 420, Math.abs(x));
  return 0.4 + roll + inland(z) + (withNoise ? noise(x, z) * 0.5 * sm(6, 24, Math.abs(z)) : 0);
}
const floorZ = z => FLOOR + 0.14 * Math.max(0, -z - 40);
function canyon(x, z) {
  const a = Math.abs(x - xc(z)), f = floorZ(z), lift = f - FLOOR;
  let y;
  if (a <= 7) y = f;
  else if (a <= XS) y = f + (YS - FLOOR) * Math.pow((a - 7) / (XS - 7), 0.85);
  else if (a <= XE) y = YS + lift * (1 - (a - XS) / (XE - XS)) + (0.2 - YS) * Math.pow((a - XS) / (XE - XS), 0.95);
  else y = 0.2 + (a - XE) * 1.4;
  if (a > 8) y += noise(x * 1.3, z * 1.3) * 0.9 * sm(8, 20, a) * (1 - sm(XE - 6, XE + 4, a));
  return y;
}
const roadDist = (x, z) => (z < -4 && z > -360) ? Math.abs(x - xr(z)) : 1e9;
export function height(x, z) {
  let y = Math.min(plateau(x, z), canyon(x, z));
  // highway bed along z = 0 (beyond the deck ends)
  if (Math.abs(z) < 9 && Math.abs(x) > XE - 4) { const rb = roadY(x); y = y + (rb - 0.25 - y) * sm(9, 5, Math.abs(z)); }
  // old dirt road inland
  const d = roadDist(x, z); if (d < 9) { const rb = plateau(xr(z), z, false); y = y + (rb - y) * sm(9, 4, d); }
  // viewpoint turnout (flat gravel pad on the north rim)
  { const dx = Math.max(0, -150 - x, x + 112), dz = Math.max(0, 18 - z, z - 47), d = Math.max(dx, dz); if (d < 8) y = y + (PADY - y) * sm(8, 0, d); }
  // the coast: high cliffs, gentle beach in the canyon mouth
  const c = coast(x), run = 14 + 34 * clamp((-y - 60) / 20);
  if (z > c) y = y + (SEA - 12 - y) * sm(c, c + run, z);
  return y;
}
export const roadY = x => 0.3 + 0.012 * Math.max(0, Math.abs(x) - XE) + 3 * sm(200, 500, Math.abs(x));
export const dirtY = z => plateau(xr(z), z, false);

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0xa8987f, 0x968872, 0xb5a68c, 0x8c7f6c].map(h => new THREE.Color(h));
const GRASS = [0xc9b66a, 0xb9ab5e, 0xa7a65a, 0x8fa052].map(h => new THREE.Color(h));
const SCRUB = [0x5d7f44, 0x6b8a4a, 0x4f723d].map(h => new THREE.Color(h));
const GRAVEL = new THREE.Color(0xcdbf9f), SAND = new THREE.Color(0xe4d3aa), MUD = new THREE.Color(0x7a5b3e), ASPH = new THREE.Color(0x6b6a66);

function axis(lim0, lim1, bands) {
  const out = new Set();
  for (const [s, lim] of [[-1, lim0], [1, lim1]]) { let v = 0; while (v <= lim) { out.add(s * v); const st = bands.find(b => v < b[0])?.[1] ?? bands[bands.length - 1][1]; v += st; } }
  return [...out].sort((a, b) => a - b);
}
export function terrain(parent) {
  const xs = axis(1100, 1100, [[140, 2], [260, 3], [420, 7], [1e9, 28]]), zs = axis(1000, 700, [[70, 2], [340, 3.5], [520, 9], [1e9, 30]]);
  const nx = xs.length, nz = zs.length, H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = height(xs[i], zs[j]);
  const pos = [];
  const P = (i, j) => [xs[i], H[j * nx + i], zs[j]];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1);
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const ny = n.getY(f), y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3, hh = hash(Math.floor((x + 3000) / 7), Math.floor((z + 3000) / 7));
    if (y < SEA + 4.5 && z > coast(x) - 8) c.copy(SAND);
    else if (x > -150 && x < -112 && z > 18 && z < 47) c.copy(GRAVEL);
    else if (roadDist(x, z) < 3.4) c.copy(MUD);
    else if (Math.abs(z) < 4.6 && Math.abs(x) > XE - 2) c.copy(ASPH);
    else if (ny < 0.72) c.copy(ROCK[(Math.floor(y / 6) + 40 + (hh > 0.6 ? 1 : 0)) % 4]);
    else if (y < -40 || hh > 0.72) c.copy(SCRUB[Math.floor(hh * 3) % 3]);
    else c.copy(GRASS[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

function mergeTwo(a, b) {
  const A = a.toNonIndexed(), B = b.toNonIndexed(), g = new THREE.BufferGeometry();
  const pa = A.attributes.position.array, pb = B.attributes.position.array, arr = new Float32Array(pa.length + pb.length);
  arr.set(pa); arr.set(pb, pa.length); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g.computeVertexNormals(); return g;
}
// Instanced conifers / cypress: list of [x,y,z,scale]
export function conifers(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2, 5).translate(0, 1, 0), new THREE.MeshStandardMaterial({ color: 0x7a4f34, roughness: 0.9 }), n);
  const crownGeo = mergeTwo(new THREE.ConeGeometry(1.7, 4.2, 7).translate(0, 3.6, 0), new THREE.ConeGeometry(1.2, 3.2, 7).translate(0, 5.6, 0));
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x2f5f36, 0x3b6e40, 0x274f30, 0x44713f, 0x325d38];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s * (0.9 + (i % 5) * 0.1), s); Pv.set(x, y - 0.3, z);
    M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}

// Instanced beams between point pairs: list of [[x,y,z],[x,y,z],thickness]
export function beams(parent, list, color) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), Math.max(1, list.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  list.forEach(([a, b, th], i) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    Q.setFromUnitVectors(up, d.normalize()); S.set(th, L, th); M.compose(A, Q, S); m.setMatrixAt(i, M);
  });
  m.count = list.length; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots: fn(t, u) -> {pos, look}; punches still apply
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

// Old dump/flatbed truck along +X
export function truck(kit, parent, color = 0x4f8fd6) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 2.3, 2.4], color, [3.0, 0.6, 0]);
  kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [4.22, 1.7, 0]);
  kit.box(g, [5.6, 0.5, 2.5], 0x3f4448, [-0.8, 0.6, 0]);
  for (const dx of [-2.4, -0.6, 3.0]) for (const dz of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w);
  }
  const bedPivot = new THREE.Group(); bedPivot.position.set(-3.6, 1.1, 0); g.add(bedPivot);
  kit.box(bedPivot, [5.2, 1.5, 2.5], 0x8a6a48, [2.6, 0, 0]);
  const load = kit.box(bedPivot, [4.8, 0.7, 2.2], 0x7a5a3a, [2.6, 1.3, 0]);
  return { g, bed: bedPivot, load };
}

// Sea lion lying on a rock, facing +X. Returns {g, flips:[l,r], head}
export function seaLion(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), kit.mat(0x6b5240)); body.scale.set(2.2, 0.85, 1); body.position.y = 0.5; body.castShadow = true; g.add(body);
  const neck = new THREE.Group(); neck.position.set(0.9, 0.8, 0); g.add(neck);
  const n1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), kit.mat(0x7a5f4b)); n1.scale.set(1, 1.5, 1); n1.position.set(0.2, 0.4, 0); neck.add(n1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), kit.mat(0x7a5f4b)); head.position.set(0.45, 1.0, 0); neck.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), kit.mat(0x5a4434)); snout.position.set(0.75, 0.95, 0); neck.add(snout);
  const flips = [];
  for (const sd of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0.7, 0.45, 0.5 * sd); g.add(piv);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 0.9), kit.mat(0x4a382c)); f.position.z = 0.4 * sd; piv.add(f);
    piv.userData.sd = sd; flips.push(piv);
  }
  g.scale.setScalar(s);
  return { g, flips, neck };
}
