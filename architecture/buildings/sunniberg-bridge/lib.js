// Sunniberg Bridge helpers: Alpine valley terrain, village floor, conifers, peaks, chalets, curved deck centre line.
// 1 unit = 1 m. Deck top at y = 0. The valley runs along Z (village downstream at +Z); the bridge crosses along X.
// West end (-X) = road from the valley, east end (+X) = tunnel portal.
import * as THREE from 'three';

export const HALF = 263;                 // half of the 526 m length (arc length)
export const R = 503;                    // plan radius of the finished deck
export const PIERS = [-204, -76, 64, 198]; // spans 59 - 128 - 140 - 134 - 65 m
export const RIVER = -62;                // valley floor / river level below the deck
export const PYL = 15;                   // pylon height above the deck
export const DW = 12.4;                  // deck width

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// centre line: k = 0 straight along X, k = 1 the real curve (R = 503 m). bulge pushes the middle sideways (-Z).
export function center(s, k = 1, bulge = 0) {
  let x = s, z = 0;
  if (k > 1e-4) { const c = k / R; x = Math.sin(c * s) / c; z = (1 - Math.cos(c * s)) / c; }
  z -= bulge * Math.cos(Math.PI * s / (2 * HALF));
  return [x, z];
}
export function frame(s, k = 1, bulge = 0) {
  const [x, z] = center(s, k, bulge), [x1, z1] = center(s + 0.5, k, bulge), [x0, z0] = center(s - 0.5, k, bulge);
  const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
  return { x, z, dx: dx / l, dz: dz / l, nx: -dz / l, nz: dx / l, rotY: -Math.atan2(dz, dx) };
}
// roads beyond the (final, curved) abutments, along the end tangents
export const ABUT = center(HALF, 1);
export const ROAD_DIR = (() => { const f = frame(HALF - 0.5, 1); return [f.dx, f.dz]; })();
export function roadPoint(side, u) {   // side +1 east (tunnel) end, -1 west end; u metres beyond the abutment
  return side > 0 ? [ABUT[0] + ROAD_DIR[0] * u, ABUT[1] + ROAD_DIR[1] * u] : [-ABUT[0] - ROAD_DIR[0] * u, ABUT[1] + ROAD_DIR[1] * u];
}
export const PORTAL_U = 30;

export const xc = z => 10 * Math.sin(z / 170);
export const wv = z => 35 + 150 * sm(180, 420, z);          // half width of the flat valley floor
export const STREET_X = 60;                                  // village main street (parallel to Z)
const noise = (x, z) => 2.0 * Math.sin(x * 0.11 + z * 0.07) + 1.3 * Math.sin(z * 0.19 - x * 0.05) + 0.7 * Math.sin(x * 0.37 + z * 0.29);
function prof(b) {
  if (b <= 35) return RIVER;
  if (b <= 250) return RIVER - RIVER * Math.pow((b - 35) / 215, 1.3);
  if (b <= 290) return -1.5;
  return -1.5 + 335 * sm(290, 900, b);
}
function roadDist(x, z) {
  let best = 1e9;
  for (const sd of [1, -1]) {
    const [ax, az] = roadPoint(sd, 0), dx = sd * ROAD_DIR[0], dz = ROAD_DIR[1];
    const u = (x - ax) * dx + (z - az) * dz;
    if (u < -4 || u > (sd > 0 ? PORTAL_U + 2 : 420)) continue;
    best = Math.min(best, Math.abs(-(x - ax) * dz + (z - az) * dx));
  }
  return best;
}
export function height(x, z) {
  const a = Math.abs(x - xc(z)), w = wv(z);
  let y = a <= w ? RIVER : prof(a - w + 35);
  if (x > 0) y += 70 * sm(258, 290, a) * (1 - sm(260, 420, z));     // steep east ridge above the tunnel portal
  const amp = y < -55 ? 0.15 : (y > -8 && y < 2 ? 0.25 : 1.4);
  y += noise(x, z) * amp;
  const rd = roadDist(x, z);
  if (rd < 16) y = y * sm(8, 16, rd) - 0.25 * (1 - sm(8, 16, rd));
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
  const xs = axis(1500, [[320, 3], [620, 10], [1e9, 30]]), zs = axis(1500, [[700, 4], [900, 12], [1e9, 30]]);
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
    if (y > 190 + 30 * hh) c.copy(SNOW);
    else if (ny < 0.78) c.copy(ROCK[(Math.floor(y / 5) + 80 + (hh > 0.6 ? 1 : 0)) % 4]);
    else c.copy(GREEN[Math.floor(hh * 4)]);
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

export function peaks(parent, seed = 3) {
  let s = seed * 9973 + 7; const Rr = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const rock = new THREE.MeshStandardMaterial({ color: 0xb3bcc6, flatShading: true, roughness: 0.95 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, flatShading: true, roughness: 0.9 });
  for (let n = 0; n < 26; n++) {
    const a = (n / 26) * Math.PI * 2 + Rr() * 0.2, d = 1150 + Rr() * 350, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = 320 + Rr() * 320, r = 260 + Rr() * 160;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(Rr() * 3)), rock); m.position.set(x, h / 2 + 140, z); m.rotation.y = Rr() * 3; parent.add(m);
    const k = 0.42, cap = new THREE.Mesh(new THREE.ConeGeometry(r * k * 1.04, h * k, m.geometry.parameters.radialSegments), snow);
    cap.position.set(x, 140 + h - h * k / 2 + 0.5, z); cap.rotation.y = m.rotation.y; parent.add(cap);
  }
}

export function chalet(kit, parent, [x, y, z], w = 9, d = 8, rotY = 0, tone = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, 4.5, d], [0xf1ece2, 0xe9e1d0, 0xf4efe6][tone % 3], [0, -1, 0]);
  kit.box(g, [w, 3, d], [0x9a6b45, 0x8a5c3a, 0xa8784f][tone % 3], [0, 3.5, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 1.6, 3, 1), kit.mat(0x5d4636));
  roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.55); roof.position.y = 6.5 + d * 0.62 * 0.27; roof.castShadow = true; g.add(roof);
  for (const s of [-1, 1]) { kit.box(g, [1.4, 1.2, 0.2], 0x4a6a86, [s * w * 0.25, 1.6, d / 2 + 0.05]); kit.box(g, [1.4, 1.2, 0.2], 0x4a6a86, [s * w * 0.25, 4.3, d / 2 + 0.05]); }
  kit.box(g, [w * 0.8, 0.25, 1.2], 0x7a5434, [0, 3.2, d / 2 + 0.6]);   // balcony
  for (let k = 0; k < 4; k++) kit.box(g, [0.9, 0.35, 0.3], [0xe86a5c, 0xf2c14e, 0x9b7fd1, 0xff8fa3][(k + tone) % 4], [-w * 0.3 + k * w * 0.2, 3.5, d / 2 + 1.1]); // flower boxes
  return g;
}

// dump truck (length along +X)
export function truck(kit, parent, color = 0xf2a33a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 2.6, 2.5], color, [2.6, 0.7, 0]);
  kit.box(g, [0.9, 1.0, 2.3], 0x2d3a46, [3.4, 2.1, 0]);
  kit.box(g, [5.0, 0.5, 2.6], 0x555b61, [-0.8, 0.7, 0]);
  const bed = new THREE.Group(); bed.position.set(-0.8, 1.2, 0); g.add(bed);
  kit.box(bed, [4.8, 1.6, 2.6], color, [0, 0, 0]);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), kit.mat(0x8a8276)); rock.scale.set(1.4, 0.6, 0.8); rock.position.set(0, 1.7, 0); rock.castShadow = true; bed.add(rock);
  g.userData.rock = rock;
  for (const dx of [2.6, -0.6, -2.3]) for (const dz of [1.2, -1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.6, dz); g.add(w); }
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
