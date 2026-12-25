// Canal du Midi helpers. Noise / heightfield / forest / waveWater / movRod / withFollow adapted from panama-canal/lib.js;
// barge, sailing ship, plane tree, morphable lock walls and mitre gates are new.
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
export const sstep = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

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

// ---------- rods with movable ends ----------
const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6); rodGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function movRod(parent, material, radius) {
  const m = new THREE.Mesh(rodGeo, material); m.castShadow = true; m.userData.r = radius; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _a.set(...a); _b.set(...b); const d = _b.sub(_a), len = d.length() * k;
  m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, Math.max(1e-3, len), m.userData.r); m.visible = len > 0.01;
}

// ---------- terrain ----------
export function heightfield(parent, [x0, z0, x1, z1], cell, hfn, colorFn) {
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell);
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = true; m.frustumCulled = false; parent.add(m);
  const c = new THREE.Color();
  m.userData.update = () => {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = hfn(x, z);
      p.setY(i, y); colorFn(x, z, y, c); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    p.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  };
  m.userData.update();
  return m;
}

// Instanced low-poly forest. trees: [{x,y,z,s}] (y = ground)
export function forest(parent, trees, rng, pal = [0x5e9a48, 0x6faa55, 0x4f8a3e, 0x7fb35a, 0x3f7a3a]) {
  const geo = new THREE.IcosahedronGeometry(1, 0); geo.scale(1, 1.25, 1);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const im = new THREE.InstancedMesh(geo, mat, trees.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  const r = rng(404), c = new THREE.Color(), o = new THREE.Object3D();
  trees.forEach((t, i) => {
    c.setHex(pal[Math.floor(r() * pal.length)]); im.setColorAt(i, c);
    o.position.set(t.x, t.y + t.s * 1.6, t.z); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(t.s * 2.2); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  });
  parent.add(im); return im;
}

// ---------- wave water ----------
export function waveWater(parent, color, [w, d], [sx, sz], hfn, opts = {}) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  m.userData.update = t => {
    const ox = m.position.x, oz = m.position.z;
    for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = hfn(base[i * 3] + ox, base[i * 3 + 2] + oz, t);
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}

// ---------- vessels ----------
// Péniche-style canal barge along +x, origin at waterline centre. len ~ 30, W ~ 5.
export function barge(kit, parent, color = 0x2f4a6b, len = 30, W = 5) {
  const g = new THREE.Group();
  kit.box(g, [len, 2.2, W], color, [0, -1.4, 0]);
  const bow = kit.box(g, [W * 0.72, 2.2, W * 0.72], color, [len / 2, -1.4, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [len + 0.2, 0.35, W + 0.2], 0xf4f1ea, [0, 0.8, 0]);
  kit.box(g, [len * 0.62, 0.7, W * 0.8], 0x8a4f3c, [len * 0.06, 0.9, 0]);
  // wheelhouse at the stern
  kit.box(g, [5, 2.6, W * 0.85], 0xf4f1ea, [-len * 0.36, 0.9, 0]);
  kit.box(g, [5.1, 0.8, W * 0.87], 0x2d3a46, [-len * 0.36, 2.6, 0]);
  kit.box(g, [5.6, 0.25, W * 0.95], 0xd9823b, [-len * 0.36, 3.5, 0]);
  // flower pots + bike on roof
  for (let i = 0; i < 4; i++) kit.box(g, [0.6, 0.5, 0.6], [0xe86a5c, 0xf2c14e, 0x9b7fd1, 0xe86a5c][i], [-len * 0.36 + 1.8 - i * 1.2, 3.75, W * 0.3]);
  kit.box(g, [0.3, 3.5, 0.3], 0x3a3f47, [len * 0.45, 0.9, 0]);
  const flag = kit.box(g, [1.4, 0.9, 0.08], 0x2a62c9, [len * 0.45 - 0.7, 3.6, 0]);
  parent.add(g); g.userData.flag = flag; return g;
}
// 17th-century sailing ship along +x
export function sailship(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [30, 5, 9], 0x6b4a32, [0, -3, 0]);
  const bow = kit.box(g, [6.5, 5, 6.5], 0x6b4a32, [15, -3, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [8, 4, 9.2], 0x5a3d28, [-12, 1.5, 0]);            // stern castle
  kit.box(g, [30.4, 0.6, 9.4], 0xd9b27a, [0, 1.6, 0]);
  kit.box(g, [31, 0.5, 9.6], 0xc99a4a, [0, -1.2, 0]);
  const sails = [];
  for (const [x, h] of [[9, 22], [-1, 26], [-10, 18]]) {
    kit.box(g, [0.7, h, 0.7], 0x4a3322, [x, 1.5, 0]);
    for (const [yy, sw] of [[0.45, 1], [0.75, 0.8]]) {
      const piv = new THREE.Group(); piv.position.set(x + 0.6, 1.5 + h * yy, 0); g.add(piv);
      const s = kit.box(piv, [0.4, h * 0.26, 10 * sw], 0xf6f1e2, [0, -h * 0.13, 0]);
      sails.push(s);
    }
    kit.box(g, [1.6, 2.4, 0.15], 0x2a62c9, [x - 0.8, 1.5 + h + 0.3, 0]);
  }
  parent.add(g); g.userData.sails = sails; return g;
}
// Plane tree (the canal's famous platanes): tall trunk + layered crown
export function planeTree(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group();
  kit.box(g, [0.9, 9, 0.9], 0xb8a888, [0, 0, 0]);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 0), kit.mat(0x5f9a48, { roughness: 0.9 }));
  crown.position.y = 11; crown.scale.set(1, 1.2, 1); crown.castShadow = true; g.add(crown);
  const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 0), kit.mat(0x74ad55, { roughness: 0.9 }));
  c2.position.set(1.4, 13.5, 0.6); c2.castShadow = true; g.add(c2);
  g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g;
}

// ---------- lock chamber with morphable walls ----------
// Chamber along x, centred at origin (local), length Lc, half width hw, wall height H (top at y=0, floor at -H).
// shape(u) -> half-width multiplier for u in [0,1]. Returns {group, set(shapeFn)}.
export function lockWalls(kit, parent, Lc, hw, H, N = 16, color = 0xd8c3a0) {
  const g = new THREE.Group(); parent.add(g);
  const segs = [];
  for (const side of [1, -1]) for (let i = 0; i < N; i++) {
    const m = kit.box(g, [1, H, 1.6], color, [0, -H, 0], { unique: true });
    m.userData.side = side; m.userData.i = i; segs.push(m);
  }
  const set = (shape, bulge = 0) => {
    for (const m of segs) {
      const s = m.userData.side, i = m.userData.i;
      const u0 = i / N, u1 = (i + 1) / N;
      const x0 = -Lc / 2 + u0 * Lc, x1 = -Lc / 2 + u1 * Lc;
      const z0 = s * hw * shape(u0), z1 = s * hw * shape(u1);
      const len = Math.hypot(x1 - x0, z1 - z0);
      m.scale.x = len + 0.25; m.position.x = (x0 + x1) / 2; m.position.z = (z0 + z1) / 2 + s * 0.8;
      m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      m.rotation.x = s * bulge * Math.sin(Math.PI * (u0 + u1) / 2);   // tilt top inward when buckling
    }
  };
  set(() => 1);
  return { group: g, segs, set };
}
// Mitre gate pair across the chamber at local x; opens by angle k (0 closed in V, 1 open against walls).
export function mitreGate(kit, parent, x, hw, H, dir = 1) {
  const g = new THREE.Group(); g.position.x = x; parent.add(g);
  const leaves = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 0, s * hw); g.add(piv);
    kit.box(piv, [0.8, H + 1, hw * 1.08], 0x6b4a32, [0, -H, -s * hw * 0.54]);
    kit.box(piv, [0.9, 0.4, hw * 1.08], 0x3a3f47, [0, 0.6, -s * hw * 0.54]);
    // balance beam
    kit.box(piv, [6, 0.5, 0.5], 0x5a3d28, [-dir * 3, 1.1, -s * 0.4]);
    piv.userData.s = s; leaves.push(piv);
  }
  g.userData.open = k => leaves.forEach(p => { p.rotation.y = p.userData.s * dir * (0.35 + 1.15 * k); });
  g.userData.open(0);
  return g;
}

// Full lock chamber: morphable masonry walls + outward soil/paving fill + shaped water surface.
// Local frame: chamber along x, wall tops at y=0, floor at -H. set(shapeFn, bulge) reshapes; water.position.y sets level.
export function chamber(kit, parent, { Lc, hw, H, Wout, N = 18, wall = 0xd8c3a0, top = 0x9ccf7a, floor = 0x7d8a8f }) {
  const g = new THREE.Group(); parent.add(g);
  const walls = lockWalls(kit, g, Lc, hw, H, N, wall);
  const soils = [];
  for (const side of [1, -1]) for (let i = 0; i < N; i++) {
    const s = kit.box(g, [1, H, 1], top, [0, -H, 0]); s.userData = { side, i }; soils.push(s);
  }
  kit.box(g, [Lc, 0.6, Wout * 2], floor, [0, -H - 0.6, 0]);
  const wgeo = new THREE.PlaneGeometry(Lc, 2, N * 2, 1); wgeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wgeo, kit.mat(0x6fb3d2, { roughness: 0.3, metalness: 0.1, unique: true }));
  water.receiveShadow = true; g.add(water);
  const wp = wgeo.attributes.position, wx = Float32Array.from({ length: wp.count }, (_, i) => wp.getX(i)), wz = Float32Array.from({ length: wp.count }, (_, i) => wp.getZ(i));
  let last = null;
  const set = (shape, bulge = 0) => {
    walls.set(shape, bulge);
    for (const s of soils) {
      const { side, i } = s.userData, u = (i + 0.5) / N, zc = hw * shape(u) + 1.4;
      const d = Math.max(0.2, Wout - zc);
      s.scale.set(Lc / N + 0.3, 1, d); s.position.set(-Lc / 2 + u * Lc, -H / 2, side * (zc + d / 2));
    }
    for (let i = 0; i < wp.count; i++) { const u = (wx[i] + Lc / 2) / Lc; wp.setZ(i, Math.sign(wz[i]) * (hw * shape(u) - 0.05)); }
    wp.needsUpdate = true;
  };
  set(() => 1);
  return { group: g, walls, set, water };
}

// Simple house with hipped roof
export function house(kit, parent, [x, y, z], w = 7, d = 6, h = 5, rot = 0, wallC = 0xf1e6cf, roofC = 0xc4643c) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h, d], wallC, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.02, h * 0.55, 4), kit.mat(roofC));
  roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  roof.position.y = h + h * 0.275; roof.castShadow = true; g.add(roof);
  kit.box(g, [w * 0.18, h * 0.3, 0.1], 0x3d5a73, [-w * 0.22, h * 0.45, d / 2 + 0.02]);
  kit.box(g, [w * 0.18, h * 0.3, 0.1], 0x3d5a73, [w * 0.22, h * 0.45, d / 2 + 0.02]);
  return g;
}
