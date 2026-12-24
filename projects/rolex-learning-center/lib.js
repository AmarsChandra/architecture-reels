// Rolex Learning Center helpers: follow shots (pattern from copenhill/lib.js), the undulating building
// (floor + roof heightfields with patio holes, glass skirts), mullion texture, metro, bike, mountains, pitch.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos, look}.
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

// ---------- building constants (metres). Long axis = x. Lake to +z (south), campus to -z.
export const BL = 166.5, BW = 121.5, HX = BL / 2, HZ = BW / 2, RH = 4.6, Y0 = 0.3;
export const NX = 84, NZ = 60;
// two shells (raised domes) that reach the building edge, so you can walk underneath
export const SHELLS = [{ x: -14, z: -34, rx: 54, rz: 44, a: 10, th: 0.35 }, { x: 50, z: 50, rx: 36, rz: 28, a: 7, th: -0.5 }];
// glazed patios (holes through floor and roof)
export const HOLES = [
  { x: -62, z: 26, rx: 9, rz: 7 }, { x: -6, z: 34, rx: 11, rz: 8 }, { x: 26, z: -8, rx: 8, rz: 10 },
  { x: 30, z: -42, rx: 10, rz: 7 }, { x: 64, z: -18, rx: 8, rz: 8 }, { x: -62, z: -30, rx: 7, rz: 9 },
  { x: -36, z: 6, rx: 6, rz: 5 }, { x: 22, z: 30, rx: 7, rz: 6 }, { x: 70, z: 12, rx: 6, rz: 5 },
];
export const ENTRANCE = { x: -10, z: -26, r: 5.5 };

const sm = k => k * k * (3 - 2 * k);
export function shellBump(x, z, s) {
  const r = Math.hypot((x - s.x) / s.rx, (z - s.z) / s.rz);
  if (r >= 1) return 0;
  return Math.pow(Math.cos(r * Math.PI / 2), 1.3);
}
export const liftMask = (x, z) => Math.min(1, 3 * Math.max(...SHELLS.map(s => shellBump(x, z, s))));
export const liftH = (x, z) => SHELLS.reduce((a, s) => a + s.a * shellBump(x, z, s), 0);
export const hillsH = (x, z) => 2.5 * sm(Math.max(0, Math.min(1, 0.5 + 0.5 * Math.sin(x * 0.075 + 1.3) * Math.sin(z * 0.095 + 0.4) + 0.25 * Math.sin(x * 0.03 - z * 0.05))));

// roof membrane: panel seams + small round rooflights, repeats every 8 m
export function roofTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#eeebe4'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.fillStyle = '#bdb8ae'; g.fillRect(0, 0, 128, 4); g.fillRect(0, 0, 4, 128); g.fillRect(0, 62, 128, 2); g.fillRect(62, 0, 2, 128);
  for (const [x, y] of [[32, 32], [96, 96]]) { g.fillStyle = '#b9bec4'; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6f8ea6'; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// mullion texture for glass strips: u repeats every 3 m
export function glassTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#9cc6df'; g.fillRect(0, 0, 64, 64);
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#eef1f3'; g.fillRect(0, 0, 5, 64); g.fillRect(0, 0, 64, 4); g.fillRect(0, 60, 64, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// a strip of quads between two height functions along a polyline of [x,z] points (u = metres along)
export function stripGeo(n) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2 * 2), 2));
  const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx); return g;
}
export function setStrip(g, pts, yLo, yHi, uScale = 1 / 3) {
  const p = g.attributes.position, uv = g.attributes.uv; let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i]; if (i) acc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    p.setXYZ(i * 2, x, yLo(x, z), z); p.setXYZ(i * 2 + 1, x, yHi(x, z), z);
    uv.setXY(i * 2, acc * uScale, 0); uv.setXY(i * 2 + 1, acc * uScale, 1);
  }
  p.needsUpdate = true; uv.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}

// regular grid heightfield over the footprint; returns {geo, setY(fn), setHoles(growth[]), xs, zs}
export function gridGeo(colors = false) {
  const nv = (NX + 1) * (NZ + 1);
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(nv * 3), xs = [], zs = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, x = -HX + i * BL / NX, z = -HZ + j * BW / NZ;
    pos[k * 3] = x; pos[k * 3 + 2] = z; xs.push(x); zs.push(z);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(xs.flatMap((x, k) => [x / 8, zs[k] / 8])), 2));
  if (colors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(1), 3));
  const setHoles = growth => {
    const idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const cx = -HX + (i + 0.5) * BL / NX, cz = -HZ + (j + 0.5) * BW / NZ;
      if (HOLES.some((h, n) => growth[n] > 0.01 && ((cx - h.x) / (h.rx * growth[n])) ** 2 + ((cz - h.z) / (h.rz * growth[n])) ** 2 < 1)) continue;
      const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    g.setIndex(idx);
  };
  setHoles(HOLES.map(() => 0));
  const setY = fn => {
    const p = g.attributes.position;
    for (let k = 0; k < nv; k++) p.setY(k, fn(xs[k], zs[k]));
    p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  return { geo: g, setY, setHoles, xs, zs };
}

export function perimeterPts(step = 2) {
  const pts = [], c = [[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ], [-HX, -HZ]];
  for (let e = 0; e < 4; e++) {
    const [ax, az] = c[e], [bx, bz] = c[e + 1], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / step);
    for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]);
  }
  pts.push(c[4]); return pts;
}
export const ellipsePts = (h, g, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; return [h.x + Math.cos(a) * h.rx * g, h.z + Math.sin(a) * h.rz * g]; });

// metro M1 style two-car train, faces +z
export function train(kit, parent) {
  const g = new THREE.Group();
  for (const dz of [-8, 8]) {
    kit.box(g, [3, 3.2, 15], 0xe8402f, [0, 0.6, dz]);
    kit.box(g, [3.05, 1.1, 14], 0x2d3a46, [0, 2.0, dz]);
    kit.box(g, [3.1, 0.35, 15.1], 0xf4f2ec, [0, 3.7, dz]);
  }
  parent.add(g); return g;
}
// cyclist (person on a bike) faces +x
export function cyclist(kit, parent, color) {
  const g = new THREE.Group();
  const wm = kit.mat(0x222222);
  for (const dx of [-0.75, 0.75]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 14), wm); w.position.set(dx, 0.45, 0); w.castShadow = true; g.add(w); }
  kit.box(g, [1.5, 0.1, 0.1], color, [0, 0.8, 0]);
  const p = kit.person(g, [0, 0.55, 0], 0.95); p.rotation.z = -0.2;
  parent.add(g); return g;
}
// low-poly mountain with snow cap
export function mountain(THREE_, parent, [x, z], h, r, mats) {
  const m = new THREE_.Mesh(new THREE_.ConeGeometry(r, h, 5 + (Math.round(x + z) & 1)), mats.rock); m.position.set(x, h / 2 - 2, z); m.rotation.y = x * 0.01;
  const cap = new THREE_.Mesh(new THREE_.ConeGeometry(r * 0.34, h * 0.34, m.geometry.parameters.radialSegments), mats.snow); cap.position.y = h / 2 - h * 0.17 + 0.5; m.add(cap);
  parent.add(m); return m;
}
// football pitch: grass rectangle with white lines (105 x 68), centred
export function pitch(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [105, 0.12, 68], 0x5fae4e, [0, 0, 0]);
  const L = 0xf4f4f2, y = 0.12;
  kit.box(g, [105, 0.05, 0.5], L, [0, y, 34]); kit.box(g, [105, 0.05, 0.5], L, [0, y, -34]);
  kit.box(g, [0.5, 0.05, 68], L, [52.5, y, 0]); kit.box(g, [0.5, 0.05, 68], L, [-52.5, y, 0]); kit.box(g, [0.5, 0.05, 68], L, [0, y, 0]);
  for (const s of [1, -1]) { kit.box(g, [16.5, 0.05, 0.5], L, [s * 44.25, y, 20.2]); kit.box(g, [16.5, 0.05, 0.5], L, [s * 44.25, y, -20.2]); kit.box(g, [0.5, 0.05, 40.3], L, [s * 36, y, 0]);
    kit.box(g, [0.3, 2.44, 7.3], 0xffffff, [s * 52.5, 0, 0]); }
  parent.add(g); return g;
}
