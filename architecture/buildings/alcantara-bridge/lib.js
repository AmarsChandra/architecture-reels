// Alcantara Bridge helpers: the Tagus gorge, the six-arch bridge layout, town, trees, carts.
// 1 unit = 1 m. River runs along Z, bridge along X at z = 0. Normal river level y = 0, deck top y = DECK.
import * as THREE from 'three';

export const DECK = 45;       // deck about 45 m above the river
export const BZ = 4;          // half width of the bridge (deck 8 m)
export const XE = 97;         // abutment ends (about 194 m long)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// Arches: spans 13.8, 21.9, 28.8, 27.4, 21.9, 13.8 m; piers 8.5 m; crowns lower toward the ends
export const ARCH = (() => {
  const spans = [13.8, 21.9, 28.8, 27.4, 21.9, 13.8], crowns = [39, 39.5, 42, 41.5, 39.5, 39], PW = 8.5;
  let x = -XE + 12; const out = [];
  spans.forEach((s, i) => { const r = s / 2, cx = x + r; out.push({ i, span: s, r, cx, crown: crowns[i], spring: crowns[i] - r }); x += s + PW; });
  return out;
})();
// pier centres (between arches)
export const PIERS = ARCH.slice(0, 5).map((a, i) => (a.cx + a.r + ARCH[i + 1].cx - ARCH[i + 1].r) / 2);

export const xc = z => 7 * Math.sin(z / 95) * sm(50, 200, Math.abs(z));
const noise = (x, z) => 2.4 * Math.sin(x * 0.13 + z * 0.07) + 1.6 * Math.sin(z * 0.19 - x * 0.06) + 1.0 * Math.sin(x * 0.31 + z * 0.27);
export function prof(a) {
  if (a <= 22) return -4;
  if (a <= 32) return -4 + 6 * sm(22, 32, a);
  if (a <= 100) return 2 + 44 * Math.pow((a - 32) / 68, 1.4);
  return 46 + 0.03 * (a - 100) + 30 * sm(600, 1400, a);
}
export function height(x, z) {
  const a = Math.abs(x - xc(z));
  let y = prof(a);
  const wall = a > 28 && a < 104;
  const nz = 0.35 + 0.65 * sm(8, 30, Math.abs(z));
  if (wall) y += noise(x, z) * nz * 1.3 * sm(0, 4, a - 28) * sm(0, 4, 104 - a);
  else if (a > 104) y += noise(x * 0.5, z * 0.5) * 0.5;
  return y;
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x8f8a7c, 0x7f7a6d, 0x9a9384, 0x77746a, 0x88806f].map(h => new THREE.Color(h));
const SCRUB = [0x7d8a4e, 0x6f7f46, 0x8a9358].map(h => new THREE.Color(h));
const FIELD = [0xcdb978, 0xbfb06c, 0xa3ab62, 0xd6c28a, 0xb8a46a].map(h => new THREE.Color(h));
function axis(lim, bands) {
  const out = new Set();
  for (const s of [-1, 1]) { let v = 0; while (v <= lim) { out.add(s * v); const st = bands.find(b => v < b[0])?.[1] ?? bands[bands.length - 1][1]; v += st; } }
  return [...out].sort((a, b) => a - b);
}
export function terrain(parent) {
  const xs = axis(2600, [[130, 2], [360, 6], [900, 25], [1e9, 90]]), zs = axis(2600, [[300, 3], [800, 12], [1e9, 80]]);
  const nx = xs.length, nz = zs.length, pos = [];
  const H = []; for (let j = 0; j < nz; j++) { const r = []; for (let i = 0; i < nx; i++) r.push(height(xs[i], zs[j])); H.push(r); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = [xs[i], H[j][i], zs[j]], b = [xs[i + 1], H[j][i + 1], zs[j]], c = [xs[i], H[j + 1][i], zs[j + 1]], d = [xs[i + 1], H[j + 1][i + 1], zs[j + 1]];
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) {
    const ny = n.getY(f), y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const x = p.getX(f), z = p.getZ(f), hh = hash(Math.floor((x + 3000) / 6), Math.floor((z + 3000) / 6));
    if (y < -1) c.setHex(0x8a7d66);
    else if (ny < 0.72) c.copy(ROCK[(Math.floor((y + 400) / 4) + (hh > 0.7 ? 1 : 0)) % 5]);
    else if (y < 40) c.copy(SCRUB[Math.floor(hh * 3)]);
    else c.copy(FIELD[Math.floor(hash(Math.floor((x + 3000) / 70), Math.floor((z + 3000) / 50)) * 5)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced white houses with terracotta roofs: list of [x, y, z, w, h, d, rotY]
export function houses(parent, list) {
  const n = list.length;
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), n);
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x4d5560, roughness: 0.6 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const WT = [0xf7f4ec, 0xf2eee3, 0xfbf8f1, 0xeee6d6, 0xf5efe2], RT = [0xc0623b, 0xb5583a, 0xcc7448, 0xa9533a];
  list.forEach(([x, y, z, w, h, d, r], i) => {
    E.set(0, r, 0); Q.setFromEuler(E);
    S.set(w, h, d); Pv.set(x, y, z); M.compose(Pv, Q, S); walls.setMatrixAt(i, M); walls.setColorAt(i, c.setHex(WT[i % WT.length]));
    S.set(w * 1.45, Math.min(w, d) * 0.45, d * 1.45); Pv.set(x, y + h, z); M.compose(Pv, Q, S); roofs.setMatrixAt(i, M); roofs.setColorAt(i, c.setHex(RT[(i * 7) % RT.length]));
    S.set(w * 1.02, h * 0.16, d * 0.5); Pv.set(x, y + h * 0.55, z); M.compose(Pv, Q, S); wins.setMatrixAt(i, M);
  });
  [walls, roofs, wins].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { walls, roofs };
}

// Instanced trees: list of [x, y, z, scale, kind] kind 0 = round (olive/oak), 1 = cypress
export function trees(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x6e5236, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.2, 0).translate(0, 2.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5d7d3c, 0x6b8a45, 0x4f6e35, 0x75924d, 0x587a3a];
  list.forEach(([x, y, z, s, k], i) => {
    E.set(0, (i * 2.399) % 6.28, 0); Q.setFromEuler(E);
    if (k === 1) S.set(s * 0.55, s * 2.0, s * 0.55); else S.set(s * 1.1, s * (0.8 + (i % 4) * 0.08), s * 1.1);
    Pv.set(x, y - 0.2, z); M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(k === 1 ? 0x3f5a2e : TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
}

// Distant sierra
export function mountains(parent, seed = 5) {
  let s = seed * 9973 + 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mats = [0xa3a69a, 0xb2b3a6, 0x979b8f].map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95 }));
  for (let n = 0; n < 34; n++) {
    const a = (n / 34) * Math.PI * 2 + R() * 0.1, d = 2100 + R() * 500;
    const h = 260 + R() * 420, r = 380 + R() * 260;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(R() * 3)), mats[n % 3]); m.position.set(Math.cos(a) * d, h / 2 + 20, Math.sin(a) * d); m.rotation.y = R() * 3; parent.add(m);
  }
}

// Mule (faces +X). userData.walk(t) swings the legs.
export function mule(kit, parent, scale = 1) {
  const g = new THREE.Group(), C = 0x7a5a40, D = 0x4a3626;
  kit.box(g, [1.7, 0.75, 0.62], C, [0, 0.95, 0]);
  const neck = kit.box(g, [0.5, 0.75, 0.36], C, [0.95, 1.35, 0]); neck.rotation.z = -0.6;
  kit.box(g, [0.75, 0.36, 0.34], C, [1.3, 1.62, 0]);
  for (const s of [-1, 1]) { const e = kit.box(g, [0.1, 0.4, 0.08], D, [1.05, 1.85, 0.12 * s]); e.rotation.z = 0.3; }
  const legs = [];
  for (const [dx, dz] of [[0.65, 0.22], [0.65, -0.22], [-0.65, 0.22], [-0.65, -0.22]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 0.95, dz); g.add(piv);
    kit.box(piv, [0.16, 0.95, 0.16], D, [0, -0.95, 0]); legs.push(piv);
  }
  const tail = kit.box(g, [0.1, 0.6, 0.1], D, [-0.9, 0.75, 0]); tail.rotation.z = -0.3;
  g.scale.setScalar(scale); parent.add(g);
  g.userData.walk = (t, on = true) => legs.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 : 0));
  return g;
}
// Wooden cart pulled by a mule (faces +X)
export function cart(kit, parent, load = 0xc9b28e) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 0.5, 1.6], 0x8a6a4a, [-1.6, 0.75, 0]);
  kit.box(g, [1.6, 0.8, 1.2], load, [-1.6, 1.25, 0]);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 10), kit.mat(0x5a4330)); w.rotation.x = Math.PI / 2; w.position.set(-1.6, 0.6, 0.9 * s); w.castShadow = true; g.add(w); }
  kit.box(g, [1.6, 0.1, 0.1], 0x6a5038, [0.2, 0.95, 0.4]); kit.box(g, [1.6, 0.1, 0.1], 0x6a5038, [0.2, 0.95, -0.4]);
  const m = mule(kit, g, 1); m.position.x = 1.4;
  g.userData.walk = (t, on) => m.userData.walk(t, on);
  return g;
}

// Follow shots: fn(t, u) -> {pos, look} (same punch handling as the Director)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, up } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.up.set(...(up || [0, 1, 0])); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
