// Suez Canal helpers: noise, desert terrain with the canal / lakes / seas carved in, follow shots,
// vessels (1860s steamer, bucket dredger with chute, container ship), camels, palms, tents.
// (withFollow / palm adapted from absolute-towers/lib.js; container ship adapted from panama-canal/lib.js)
import * as THREE from 'three';

// ---------- noise ----------
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz) * 2 - 1;
}
export const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.1 + 5.3, z * 2.1 + 3.1) * 0.28 + vnoise(x * 4.3 + 11.7, z * 4.3 + 7.9) * 0.12;
export const sstep = (a, b, x) => { let k = (x - a) / (b - a); k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// ---------- world layout ----------
// Canal runs along x at z = 0: Mediterranean (Port Said) at x < -450, Red Sea (Suez) at x > 450.
export const WL = -1.5;                       // water level (both seas: same level)
export const XN = -450, XS = 450;             // coasts
export const LAKES = [                        // [cx, cz, rx, rz, depth]
  { name: 'timsah', cx: -110, cz: 2, rx: 36, rz: 30, d: 7 },
  { name: 'great', cx: 185, cz: -4, rx: 70, rz: 58, d: 8 },
  { name: 'little', cx: 290, cz: 2, rx: 38, rz: 32, d: 7 },
];
export const lakeE = (L, x, z) => ((x - L.cx) / L.rx) ** 2 + ((z - L.cz) / L.rz) ** 2;
export const inLake = (x, z, k = 1) => LAKES.some(L => lakeE(L, x, z) < k);
// 2015 side lane (polyline in xz)
export const SIDE = [[-360, -2], [-318, -72], [-188, -72], [-150, -20]];
// fresh-water canal from the Nile (polyline in xz): comes in from the west (+z), then runs beside the canal
export const FRESH = [[-190, 330], [-170, 230], [-140, 150], [-120, 90], [-95, 52], [-40, 50], [60, 50], [200, 70], [330, 64], [440, 54]];

export function polyDist(P, x, z) {
  let best = 1e9;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - k * dx, z - az - k * dz));
  }
  return best;
}
// point at arc-length fraction u along a polyline -> [x, z, heading]
export function polyAt(P, u) {
  const L = []; let tot = 0;
  for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); L.push(l); tot += l; }
  let s = Math.max(0, Math.min(1, u)) * tot;
  for (let i = 0; i < L.length; i++) {
    if (s <= L[i] || i === L.length - 1) { const k = Math.min(1, s / L[i]); const [ax, az] = P[i], [bx, bz] = P[i + 1]; return [ax + (bx - ax) * k, az + (bz - az) * k, Math.atan2(-(bz - az), bx - ax), tot]; }
    s -= L[i];
  }
}

// canal cross-section: depth below 0 at lateral distance a
export const canalDepth = (a, bed = 9, hb = 10, ht = 24) => bed * (1 - sstep(hb, ht, a));
// flat building plots (towns) [x0, z0, x1, z1]
export const FLATS = [[-448, 40, -370, 165], [-85, 62, -15, 125], [378, 78, 448, 172], [-420, -95, -380, -45]];
const rectDist = ([x0, z0, x1, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

export function H(x, z) {
  const dCanal = Math.abs(z), dSide = polyDist(SIDE, x, z), dFresh = polyDist(FRESH, x, z);
  let dl = 1e9; for (const L of LAKES) dl = Math.min(dl, (Math.sqrt(lakeE(L, x, z)) - 1) * Math.min(L.rx, L.rz));
  const near = Math.min(dCanal, dSide, dFresh * 1.6, Math.max(0, dl), ...FLATS.map(r => rectDist(r, x, z) * 1.5 + 25));
  const f = sstep(45, 130, near);
  const dune = 13 * Math.pow(Math.max(0, fbm(x / 42, z / 28) + 0.3), 1.4) + 2.2 * Math.abs(Math.sin(x / 17 + z / 29 + 2 * vnoise(x / 30, z / 30)));
  let y = f * dune + (1 - f) * 0.0 + f * 0.25 * vnoise(x / 6, z / 6);
  // canal + side lane
  y = Math.min(y, -canalDepth(dCanal));
  y = Math.min(y, -canalDepth(dSide, 8, 7, 20));
  // lakes (dry basins until flooded)
  for (const L of LAKES) { const e = lakeE(L, x, z); if (e < 1.25) y = Math.min(y, -L.d * Math.sqrt(Math.max(0, 1 - e / 1.25)) - (e < 1 ? 0.3 : 0)); }
  // seas
  const cn = XN + 8 * vnoise(z / 40, 1.7), cs = XS + 8 * vnoise(z / 40, 6.3);
  const sea = Math.max(sstep(cn + 18, cn - 18, x), sstep(cs - 18, cs + 18, x));
  y = y * (1 - sea) + -12 * sea;
  return y;
}

// static terrain mesh: x step 3, z rows denser near the canal and the side lane
export function terrain(parent) {
  const xs = [], zs = [];
  for (let x = -640; x <= 640; x += 3.2) xs.push(x);
  for (let z = -340; z < -112; z += 8) zs.push(z);
  for (let z = -112; z < 72; z += 2.4) zs.push(z);
  for (let z = 72; z <= 360; z += 6) zs.push(z);
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
  const c = new THREE.Color(), sand = new THREE.Color(0xe7cf9c), dune = new THREE.Color(0xeed8a6), wet = new THREE.Color(0xb89b6e), salt = new THREE.Color(0xf1ebdc), deep = new THREE.Color(0x9c8460);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], y = H(x, z), k = (j * nx + i) * 3;
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    if (y > 0.6) c.copy(sand).lerp(dune, Math.min(1, y / 8)).offsetHSL(0.01 * vnoise(x / 40, z / 40), 0, 0.05 * vnoise(x / 7, z / 7));
    else if (y > -0.4) c.copy(sand).offsetHSL(0, 0, 0.025 * vnoise(x / 5, z / 5));
    else if (inLake(x, z, 1.3)) c.copy(salt).lerp(deep, Math.min(1, -y / 9));
    else c.copy(sand).lerp(wet, Math.min(1, -y / 4)).lerp(deep, Math.max(0, (-y - 4) / 8));
    col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; idx.push(a, d, b, b, d, e); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// ---------- follow shots ----------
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

// ---------- props ----------
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = 0.08 * Math.sin(seed * 3.1);
  kit.rod(g, [0, 0, 0], [lean * 8, 7, 0], 0.28, 0x9a7a55, { shadow: true });
  const crown = new THREE.Group(); crown.position.set(lean * 8, 7, 0); g.add(crown);
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k * Math.PI * 2 / 7 + seed; crown.add(piv);
    const leaf = kit.box(piv, [3.6, 0.12, 0.9], 0x6f9e48, [1.8, 0, 0], { center: true }); leaf.rotation.z = -0.45;
  }
  g.userData.crown = crown; return g;
}
export function camel(kit, parent, color = 0xc79a5e) {
  const g = new THREE.Group();
  kit.box(g, [2.4, 1.0, 0.9], color, [0, 1.9, 0]);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), kit.mat(color)); hump.scale.set(1.2, 0.9, 0.9); hump.position.set(-0.1, 2.5, 0); hump.castShadow = true; g.add(hump);
  const neck = kit.box(g, [0.35, 1.3, 0.35], color, [1.35, 2.3, 0], { center: true }); neck.rotation.z = -0.6;
  kit.box(g, [0.8, 0.4, 0.4], color, [1.9, 2.9, 0], { center: true });
  const legs = [];
  for (const [lx, lz] of [[0.85, 0.3], [0.85, -0.3], [-0.85, 0.3], [-0.85, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(lx, 1.5, lz); g.add(piv);
    kit.box(piv, [0.22, 1.5, 0.22], color, [0, -0.75, 0], { center: true }); legs.push(piv);
  }
  kit.box(g, [0.9, 0.18, 1.0], 0xc0392b, [-0.1, 2.42, 0]);   // saddle cloth
  parent.add(g);
  g.userData.walk = (t, ph = 0) => legs.forEach((l, n) => (l.rotation.z = 0.45 * Math.sin(t * 6 + ph + (n === 0 || n === 3 ? 0 : Math.PI))));
  return g;
}
export function tent(kit, parent, [x, y, z], color = 0xf4efe2, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  for (const sd of [-1, 1]) { const m = kit.box(g, [4.6, 0.12, 2.5], color, [0, 1.05, sd * 0.85], { center: true }); m.rotation.x = sd * 0.85; }
  kit.box(g, [0.15, 2.0, 0.15], 0x6b4a2e, [2.2, 0, 0]); kit.box(g, [0.15, 2.0, 0.15], 0x6b4a2e, [-2.2, 0, 0]);
  return g;
}
// instanced desert scrub + rocks for texture (static)
export function scatter(parent, n, rng, okFn, [bx0, bz0, bx1, bz1] = [-620, -330, 620, 350], seed = 77) {
  const r = rng(seed), geo = new THREE.IcosahedronGeometry(1, 0);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), n);
  const o = new THREE.Object3D(), c = new THREE.Color(), pal = [0x8f8a4a, 0x7a7a44, 0xa39a6a, 0x9b8a6b, 0x6f6a3c];
  let i = 0;
  for (let a = 0; a < n * 6 && i < n; a++) {
    const x = bx0 + r() * (bx1 - bx0), z = bz0 + r() * (bz1 - bz0), y = H(x, z);
    if (!okFn(x, z, y)) continue;
    const s = 0.4 + r() * r() * 1.6;
    o.position.set(x, y + s * 0.3, z); o.scale.set(s * (1 + r()), s * (0.5 + r() * 0.5), s * (1 + r())); o.rotation.set(0, r() * 6, 0); o.updateMatrix();
    im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(pal[Math.floor(r() * pal.length)])); i++;
  }
  im.count = i; im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}

// 1860s steamer pointing +x, origin at waterline. userData.mastTop (local), flags[]
export function steamer(kit, parent, hull = 0x2b2b2b, band = 0xe8402f) {
  const g = new THREE.Group();
  kit.box(g, [30, 3.4, 6.2], hull, [0, -2.2, 0]);
  const bow = kit.box(g, [4.4, 3.4, 4.4], hull, [15, -2.2, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [30.4, 0.5, 6.4], band, [0, 1.0, 0]);
  kit.box(g, [10, 2.4, 4.4], 0xf4f1ea, [-2, 1.5, 0]);
  kit.box(g, [1.6, 5, 1.6], 0xd9823b, [0, 3.9, 0]);
  kit.box(g, [1.7, 0.8, 1.7], 0x222222, [0, 8.6, 0]);
  const masts = [[9, 13], [-11, 11]];
  const flags = [];
  for (const [mx, mh] of masts) {
    kit.rod(g, [mx, 1, 0], [mx, 1 + mh, 0], 0.18, 0x6b4a2e);
    kit.box(g, [0.2, 0.2, 5], 0x6b4a2e, [mx, mh * 0.7, 0], { center: true });
    const piv = new THREE.Group(); piv.position.set(mx, 1 + mh - 0.3, 0); g.add(piv);
    kit.box(piv, [2.4, 1.3, 0.08], [0xe8402f, 0x2f6fd0, 0xf2c14e][flags.length % 3], [-1.2, -0.65, 0], { center: true });
    flags.push(piv);
  }
  const smoke = [];
  for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8a8f96, { transparent: true, opacity: 0.6, unique: true })); g.add(s); smoke.push(s); }
  g.userData.mastTop = new THREE.Vector3(masts[0][0], 1 + masts[0][1], 0);
  g.userData.anim = t => {
    flags.forEach((f, n) => (f.rotation.y = 0.35 * Math.sin(t * 7 + n)));
    smoke.forEach((s, n) => { const u = ((t * 0.9 + n / 5) % 1); s.position.set(-u * 7, 9.2 + u * 5, 0); s.scale.setScalar(0.6 + u * 1.6); s.material.opacity = 0.65 * (1 - u); });
  };
  parent.add(g); return g;
}

// Bucket-ladder dredger with a long side chute (spoil to the bank). Origin at waterline, long axis x.
// side = +1 chute towards +z. userData.anim(t)
export function dredger(kit, parent, chuteLen = 26, side = 1) {
  const g = new THREE.Group();
  kit.box(g, [22, 3, 9], 0x4a4f55, [0, -2, 0]);
  kit.box(g, [22.2, 0.5, 9.2], 0xe8402f, [0, 0.8, 0]);
  kit.box(g, [6, 4, 6], 0xd9d4cb, [-6, 1, 0]);
  kit.box(g, [1.4, 6, 1.4], 0x2b2b2b, [-6, 5, 0]);
  // gantry
  for (const z of [-2.2, 2.2]) { kit.rod(g, [-1, 1, z], [3, 12, z], 0.3, 0x7a5a3a); kit.rod(g, [7, 1, z], [3, 12, z], 0.3, 0x7a5a3a); }
  kit.box(g, [2.5, 1, 5], 0x7a5a3a, [3, 11.6, 0]);
  // bucket ladder (inclined), buckets cycle along it
  const ladder = new THREE.Group(); ladder.position.set(3, 12, 0); ladder.rotation.z = -1.05; g.add(ladder);
  kit.box(ladder, [24, 0.8, 1.6], 0x3a3f47, [12, 0, 0], { center: true });
  const buckets = [];
  for (let k = 0; k < 10; k++) buckets.push(kit.box(ladder, [1.4, 1.1, 2.0], 0x8a6a3a, [0, 0, 0], { center: true }));
  // chute: from the gantry head out over the bank, sloping down
  const chute = new THREE.Group(); chute.position.set(3, 11, 0); chute.rotation.x = side * 0; g.add(chute);
  const slope = 0.22;
  const trough = kit.box(chute, [2.2, 0.5, chuteLen], 0x9aa1a8, [0, 0, 0], { center: true }); trough.position.set(0, -Math.sin(slope) * chuteLen / 2, side * chuteLen / 2); trough.rotation.x = side * slope;
  for (const zz of [chuteLen * 0.35, chuteLen * 0.7]) kit.rod(g, [3, 0.5, side * zz], [3, 11 - Math.sin(slope) * zz, side * zz], 0.2, 0x7a5a3a);
  const grains = [];
  const gm = kit.mat(0xb08a55);
  for (let k = 0; k < 18; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.9), gm); s.castShadow = true; chute.add(s); grains.push(s); }
  const smoke = [];
  for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x6e7378, { transparent: true, opacity: 0.6, unique: true })); g.add(s); smoke.push(s); }
  g.userData.anim = t => {
    buckets.forEach((b, k) => { const u = ((t * 0.5 + k / 10) % 1); const up = u < 0.5; const s = up ? u * 2 : 2 - u * 2; b.position.set(24 * (1 - s), up ? 1.0 : -1.0, 0); });
    grains.forEach((s, k) => { const u = ((t * 1.1 + k / 18) % 1); const zz = u * (chuteLen + 4); const fall = Math.max(0, zz - chuteLen); s.position.set(0, -Math.sin(slope) * Math.min(zz, chuteLen) + 0.5 - fall * fall * 0.9, side * Math.min(zz, chuteLen + 2)); });
    smoke.forEach((s, n) => { const u = ((t * 0.8 + n / 5) % 1); s.position.set(-6 - u * 6, 8 + u * 6, 0); s.scale.setScalar(0.7 + u * 1.8); s.material.opacity = 0.6 * (1 - u); });
  };
  parent.add(g); return g;
}

// modern container ship along +x, origin at waterline
const CONT = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xd9823b];
export function containerShip(kit, parent, len, W, hullColor, seed, rng) {
  const g = new THREE.Group(), r = rng(seed);
  kit.box(g, [len, 6, W], hullColor, [0, -4, 0]);
  const bow = kit.box(g, [W * 0.72, 6, W * 0.72], hullColor, [len / 2, -4, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [len + 0.4, 1, W + 0.4], 0xf4f1ea, [0, 1.8, 0]);
  const list = [], bays = Math.floor(len * 0.62 / 6.2), rows = Math.max(3, Math.floor(W / 2.6));
  for (let b = 0; b < bays; b++) {
    const h = 1 + Math.floor(r() * 4);
    for (let row = 0; row < rows; row++) for (let l = 0; l < h; l++) {
      if (r() < 0.08) continue;
      list.push({ p: [-len * 0.25 + b * 6.2, 2.8 + l * 2.5 + 1.25, (row - (rows - 1) / 2) * (W / rows)], s: [5.8, 2.4, W / rows - 0.25], c: CONT[Math.floor(r() * CONT.length)] });
    }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), list.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => { o.position.set(...q.p); o.scale.set(...q.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(q.c)); });
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  const bx = -len * 0.4;
  kit.box(g, [7, 11, W * 0.85], 0xf4f1ea, [bx, 2.8, 0]);
  kit.box(g, [7.4, 1.2, W * 0.9], 0x2d3a46, [bx, 12.4, 0]);
  kit.box(g, [9, 0.5, W + 2], 0xf4f1ea, [bx, 13.8, 0]);
  kit.box(g, [2.6, 4.6, 2.6], 0x3a3f47, [bx - 3.5, 14, 0]);
  kit.box(g, [2.7, 0.9, 2.7], 0xe8402f, [bx - 3.5, 17.6, 0]);
  g.userData.bowTop = new THREE.Vector3(len / 2 - 2, 2.3, 0);
  parent.add(g); return g;
}

// small white sea bird, faces +x. userData.flap(t)
export function bird(kit, parent, s = 1.6) {
  const g = new THREE.Group();
  kit.box(g, [1.2, 0.35, 0.4], 0xf4f1ea, [0, 0, 0], { center: true });
  kit.box(g, [0.3, 0.2, 0.2], 0xf2b632, [0.7, 0.05, 0], { center: true });
  const wings = [-1, 1].map(sd => { const piv = new THREE.Group(); piv.position.set(0, 0.1, sd * 0.2); g.add(piv); kit.box(piv, [0.6, 0.08, 1.4], 0xdfe3e6, [0, 0, sd * 0.7], { center: true }); piv.userData.sd = sd; return piv; });
  g.scale.setScalar(s); parent.add(g);
  g.userData.flap = t => wings.forEach(w => (w.rotation.x = Math.sin(t * 11) * 0.8 * w.userData.sd));
  return g;
}
