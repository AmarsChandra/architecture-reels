// Ganter Bridge helpers: Alpine valley terrain, conifers, peaks, chalets, bridge centre line, follow shots.
// 1 unit = 1 m. Deck top at y = 0. The valley runs along Z; the bridge crosses it along X.
// North (Brig side) = -X, south (Simplon side, creeping slope) = +X.
import * as THREE from 'three';

export const HALF = 339;               // half of the 678 m length (arc length)
export const MAIN = 87;                // towers at s = ±87 (174 m straight main span)
export const R = 200;                  // curve radius of the side spans
export const PYL = 17.4;               // pylon / sail height above the deck
// piers P1..P7 by arc length s (8 spans: 50, 75, 127, 174, 127, 50, 40, 35)
export const PIERS = [-289, -214, -87, 87, 214, 264, 304];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// bridge centre line: k = 0 straight along X, k = 1 the real S-curve (straight main span, R = 200 m elsewhere)
export function center(s, k = 1) {
  let cx = s, cz = 0;
  if (Math.abs(s) > MAIN) {
    const sg = Math.sign(s), th = (Math.abs(s) - MAIN) / R;
    cx = sg * (MAIN + R * Math.sin(th)); cz = sg * R * (1 - Math.cos(th));
  }
  return [s + (cx - s) * k, cz * k];
}
export function frame(s, k = 1) {
  const [x, z] = center(s, k), [x1, z1] = center(s + 0.5, k), [x0, z0] = center(s - 0.5, k);
  const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
  return { x, z, dx: dx / l, dz: dz / l, nx: -dz / l, nz: dx / l, rotY: -Math.atan2(dz, dx) };
}
// road beyond the abutments (tangent of the curved ends)
export const ROAD_DIR = (() => { const f = frame(HALF - 0.5, 1); return [f.dx, f.dz]; })();
export const ABUT = (() => center(HALF, 1))();
export function roadPoint(side, u) {   // side +1 south end, -1 north end; u metres away from the abutment
  return [side * (ABUT[0] + ROAD_DIR[0] * u), side * (ABUT[1] + ROAD_DIR[1] * u)];
}

export const xc = z => 12 * Math.sin(z / 150) * sm(0, 150, Math.abs(z));      // valley meander
const noise = (x, z) => 2.2 * Math.sin(x * 0.11 + z * 0.07) + 1.4 * Math.sin(z * 0.19 - x * 0.05) + 0.8 * Math.sin(x * 0.37 + z * 0.29);
export function prof(a) {
  if (a <= 95) return -140 + 10 * (a / 95) ** 2;
  if (a <= 265) return -130 + 130 * Math.pow((a - 95) / 170, 0.8);
  if (a <= 430) return 6 * sm(330, 430, a);
  return 6 + 320 * sm(430, 980, a);
}
function roadDist(x, z) {
  let best = 1e9;
  for (const sd of [1, -1]) {
    const ax = sd * ABUT[0], az = sd * ABUT[1], dx = sd * ROAD_DIR[0], dz = sd * ROAD_DIR[1];
    const u = (x - ax) * dx + (z - az) * dz;
    if (u < -4 || u > 420) continue;
    best = Math.min(best, Math.abs(-(x - ax) * dz + (z - az) * dx));
  }
  return best;
}
export function height(x, z) {
  const a = Math.abs(x - xc(z));
  const amp = a < 265 ? 1.6 : 0.8;
  let y = prof(a) + noise(x, z) * amp;
  const rd = roadDist(x, z);
  if (rd < 16) y = y * sm(7, 16, rd) - 0.25 * (1 - sm(7, 16, rd));
  return y;
}

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x8f877c, 0x7e776d, 0x9c9488, 0x857a6c].map(h => new THREE.Color(h));
const GREEN = [0x7fb35a, 0x72a851, 0x8cbd63, 0x6a9e4b].map(h => new THREE.Color(h));
const SNOW = new THREE.Color(0xf4f6f8);
function axis(lim, bands) {
  const out = new Set();
  for (const s of [-1, 1]) { let v = 0; while (v <= lim) { out.add(s * v); const st = bands.find(b => v < b[0])?.[1] ?? bands[bands.length - 1][1]; v += st; } }
  return [...out].sort((a, b) => a - b);
}
export function terrain(parent) {
  const xs = axis(1400, [[330, 3], [620, 10], [1e9, 30]]), zs = axis(1400, [[480, 4], [700, 12], [1e9, 30]]);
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
    const x = p.getX(f), z = p.getZ(f), hh = hash(Math.floor((x + 3000) / 6), Math.floor((z + 3000) / 6));
    if (y > 170 + 30 * hh) c.copy(SNOW);
    else if (ny < 0.8) c.copy(ROCK[(Math.floor(y / 5) + 80 + (hh > 0.6 ? 1 : 0)) % 4]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

export function conifers(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.28, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 0.9 }), n);
  const g1 = new THREE.ConeGeometry(1.6, 3.4, 7).translate(0, 2.8, 0), g2 = new THREE.ConeGeometry(1.15, 2.6, 7).translate(0, 4.4, 0);
  const crown = new THREE.InstancedMesh(mergeTwo(g1, g2), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x2f6b3a, 0x3b7a43, 0x285e35, 0x467f45, 0x356f3c];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s * (0.9 + (i % 5) * 0.08), s); Pv.set(x, y - 0.2, z);
    M.compose(Pv, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown.setColorAt(i, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}
function mergeTwo(a, b) {
  const A = a.toNonIndexed(), B = b.toNonIndexed(), g = new THREE.BufferGeometry();
  const pa = A.attributes.position.array, pb = B.attributes.position.array, arr = new Float32Array(pa.length + pb.length);
  arr.set(pa); arr.set(pb, pa.length); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g.computeVertexNormals(); return g;
}

export function peaks(parent, seed = 3) {
  let s = seed * 9973 + 7; const Rr = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const rock = new THREE.MeshStandardMaterial({ color: 0xb3bcc6, flatShading: true, roughness: 0.95 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, flatShading: true, roughness: 0.9 });
  for (let n = 0; n < 26; n++) {
    const a = (n / 26) * Math.PI * 2 + Rr() * 0.2, d = 1000 + Rr() * 350, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = 300 + Rr() * 300, r = 240 + Rr() * 160;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(Rr() * 3)), rock); m.position.set(x, h / 2 + 120, z); m.rotation.y = Rr() * 3; parent.add(m);
    const k = 0.42, cap = new THREE.Mesh(new THREE.ConeGeometry(r * k * 1.04, h * k, m.geometry.parameters.radialSegments), snow);
    cap.position.set(x, 120 + h - h * k / 2 + 0.5, z); cap.rotation.y = m.rotation.y; parent.add(cap);
  }
}

export function chalet(kit, parent, [x, y, z], w = 9, d = 8, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, 3.5, d], 0xf1ece2, [0, -1, 0]);
  kit.box(g, [w, 3, d], 0x9a6b45, [0, 2.5, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 1.6, 3, 1), kit.mat(0x5d4636));
  roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.55); roof.position.y = 5.5 + d * 0.62 * 0.27; roof.castShadow = true; g.add(roof);
  for (const s of [-1, 1]) kit.box(g, [1.4, 1.2, 0.2], 0x4a6a86, [s * w * 0.25, 2.8, d / 2 + 0.05]);
  return g;
}

// thin wall whose top slopes from h0 (x = -L/2) to h1 (x = +L/2); base at y = 0, centred on z = 0
export function trapWall(L, h0, h1, th) {
  const x0 = -L / 2, x1 = L / 2, z0 = -th / 2, z1 = th / 2;
  const v = [[x0, 0, z0], [x1, 0, z0], [x1, h1, z0], [x0, h0, z0], [x0, 0, z1], [x1, 0, z1], [x1, h1, z1], [x0, h0, z1]];
  const f = [[0, 3, 2, 1], [4, 5, 6, 7], [3, 7, 6, 2], [0, 1, 5, 4], [0, 4, 7, 3], [1, 2, 6, 5]];
  const pos = [];
  for (const [a, b, c, d] of f) pos.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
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
