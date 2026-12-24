// Salginatobel Bridge helpers: Alpine gorge terrain, conifers, mountains, chalets, trucks.
// 1 unit = 1 m. Bridge runs along X across the gorge (deck at y = DY); the gorge runs along Z.
import * as THREE from 'three';

export const DY = 0.8;       // deck top
export const XS = 45;        // springing hinges at x = ±XS (90 m arch span)
export const YS = -13;       // springing height
export const YC = -0.6;      // crown intrados height (rise ≈ 13 m)
export const XE = 66;        // deck ends (≈ 132 m total length)
export const FLOOR = -90;    // gorge floor (90 m below the deck)

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const xc = z => 10 * Math.sin(z / 110) * sm(0, 90, Math.abs(z));          // gorge meander
const widen = z => 1 + 0.35 * sm(40, 260, Math.abs(z)) * (0.6 + 0.4 * Math.sin(z / 70));
const noise = (x, z) => 2.2 * Math.sin(x * 0.11 + z * 0.07) + 1.4 * Math.sin(z * 0.19 - x * 0.05) + 0.8 * Math.sin(x * 0.37 + z * 0.29);

// cross-section of the gorge at distance a from its centre line (scaled), z = 0 is exact
export function prof(a) {
  if (a <= 7) return FLOOR;
  if (a <= XS) return FLOOR + (YS - FLOOR) * Math.pow((a - 7) / (XS - 7), 0.7);
  if (a <= 64) return YS + (0.6 - YS) * Math.pow((a - XS) / (64 - XS), 0.8);
  return 0.6 + 0.1 * (a - 64) + 30 * sm(160, 420, a) + 180 * sm(420, 900, a);
}
export function height(x, z) {
  const w = widen(z), a = Math.abs(x - xc(z)) / w;
  const nz = 0.25 + 0.75 * sm(3, 14, Math.abs(z));
  let y = prof(a) + noise(x, z) * nz * (a > 7 && a < 64 ? 1.4 : 0.6);
  if (a > 64 && Math.abs(z) < 6) y = prof(Math.abs(x)) + noise(x, 0) * 0.15;   // road bed
  return y;
}
export const roadY = x => Math.max(DY, height(x, 0) + 0.25);

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ROCK = [0x8f877c, 0x7e776d, 0x9c9488, 0x857a6c].map(h => new THREE.Color(h));
const GREEN = [0x7fb35a, 0x72a851, 0x8cbd63, 0x6a9e4b].map(h => new THREE.Color(h));
const SNOW = new THREE.Color(0xf4f6f8);

function axis(lim, bands) {   // bands: [[maxAbs, step], ...]
  const out = new Set();
  for (const s of [-1, 1]) { let v = 0; while (v <= lim) { out.add(s * v); const st = bands.find(b => v < b[0])?.[1] ?? bands[bands.length - 1][1]; v += st; } }
  return [...out].sort((a, b) => a - b);
}
export function terrain(parent) {
  const xs = axis(1300, [[90, 1.5], [320, 5], [1e9, 25]]), zs = axis(1300, [[130, 2.5], [420, 8], [1e9, 30]]);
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
    if (y > 150 + 30 * hh) c.copy(SNOW);
    else if (ny < 0.78) c.copy(ROCK[(Math.floor(y / 5) + 40 + (hh > 0.6 ? 1 : 0)) % 4]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// Instanced conifers: list of [x,y,z,scale]
export function conifers(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.28, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 0.9 }), n);
  const g1 = new THREE.ConeGeometry(1.6, 3.4, 7).translate(0, 2.8, 0), g2 = new THREE.ConeGeometry(1.15, 2.6, 7).translate(0, 4.4, 0);
  const crownGeo = mergeTwo(g1, g2);
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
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

// Distant snowy peaks
export function peaks(parent, seed = 3) {
  let s = seed * 9973 + 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const rock = new THREE.MeshStandardMaterial({ color: 0xb3bcc6, flatShading: true, roughness: 0.95 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, flatShading: true, roughness: 0.9 });
  for (let n = 0; n < 26; n++) {
    const a = (n / 26) * Math.PI * 2 + R() * 0.2, d = 900 + R() * 350, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = 260 + R() * 260, r = 220 + R() * 160;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(R() * 3)), rock); m.position.set(x, h / 2 + 80, z); m.rotation.y = R() * 3; parent.add(m);
    const k = 0.42, cap = new THREE.Mesh(new THREE.ConeGeometry(r * k * 1.04, h * k, m.geometry.parameters.radialSegments), snow);
    cap.position.set(x, 80 + h - h * k / 2 + 0.5, z); cap.rotation.y = m.rotation.y; parent.add(cap);
  }
}

// Alpine chalet: white base, timber upper floor, pitched roof along X
export function chalet(kit, parent, [x, y, z], w = 9, d = 8, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, 3.5, d], 0xf1ece2, [0, -1, 0]);
  kit.box(g, [w, 3, d], 0x9a6b45, [0, 2.5, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 1.6, 3, 1), kit.mat(0x5d4636));
  roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.55); roof.position.y = 5.5 + d * 0.62 * 0.27; roof.castShadow = true; g.add(roof);
  for (const s of [-1, 1]) kit.box(g, [1.4, 1.2, 0.2], 0x4a6a86, [s * w * 0.25, 2.8, d / 2 + 0.05]);
  return g;
}

// Truck along +X with an open bed
export function truck(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 2.4, 2.4], color, [3.0, 0.5, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.22, 1.6, 0]);
  kit.box(g, [5.4, 0.6, 2.5], 0x4a4f55, [-1.0, 0.5, 0]);
  for (const dx of [-2.6, -0.8, 3.0]) for (const dz of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w);
  }
  const bed = new THREE.Group(); bed.position.set(-1.0, 1.1, 0); g.add(bed);
  return { g, bed };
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
