// Vizcaya Bridge helpers: follow-camera shots, instanced beams (lattice towers, trusses), Basque row houses,
// tall ship, rowing boat, ferry, river wave flecks.
import * as THREE from 'three';

// Shots with fn(t, u) -> {pos, look} (punch FOV still applies). Same idea as other projects' follow helper.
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

// Instanced boxes oriented from A to B: segs = [[A(Vector3), B(Vector3), thickness]]
const _o = new THREE.Object3D(), _z = new THREE.Vector3(0, 0, 1);
export function beams(parent, material, segs, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, segs.length));
  segs.forEach(([A, B, th], i) => {
    const len = A.distanceTo(B);
    _o.position.copy(A).add(B).multiplyScalar(0.5);
    _o.quaternion.setFromUnitVectors(_z, B.clone().sub(A).normalize());
    _o.scale.set(th, th, len + th * 0.5); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
  });
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// Instanced axis-aligned boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r?:rotY}
export function boxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Tapering 4-post lattice tower (local origin at base centre). Returns segment list.
export function towerSegs(h, wb, wt, levels, th = 0.35) {
  const segs = [], corner = (y, sx, sz) => { const w = (wb + (wt - wb) * (y / h)) / 2; return V(sx * w, y, sz * w); };
  const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (const [sx, sz] of C) segs.push([corner(0, sx, sz), corner(h, sx, sz), th * 2]);
  for (let l = 0; l <= levels; l++) {
    const y = h * l / levels, y2 = h * (l + 1) / levels;
    for (let c = 0; c < 4; c++) {
      const [ax, az] = C[c], [bx, bz] = C[(c + 1) % 4];
      segs.push([corner(y, ax, az), corner(y, bx, bz), th * 1.3]);
      if (l < levels) {
        segs.push([corner(y, ax, az), corner(y2, bx, bz), th]);
        segs.push([corner(y, bx, bz), corner(y2, ax, az), th]);
      }
    }
  }
  return segs;
}
// Box truss along +x from x0 to x1, bottom at y0, height h, width w (centred on z=0)
export function trussSegs(x0, x1, y0, h, w, panels, th = 0.3) {
  const segs = [], dx = (x1 - x0) / panels;
  for (const z of [-w / 2, w / 2]) for (const y of [y0, y0 + h]) segs.push([V(x0, y, z), V(x1, y, z), th * 2.2]);
  for (let p = 0; p <= panels; p++) {
    const x = x0 + p * dx;
    for (const z of [-w / 2, w / 2]) segs.push([V(x, y0, z), V(x, y0 + h, z), th]);
    segs.push([V(x, y0 + h, -w / 2), V(x, y0 + h, w / 2), th]);
    segs.push([V(x, y0, -w / 2), V(x, y0, w / 2), th]);
    if (p < panels) for (const z of [-w / 2, w / 2]) segs.push([V(x, p % 2 ? y0 : y0 + h, z), V(x + dx, p % 2 ? y0 + h : y0, z), th]);
  }
  return segs;
}

// Basque quay houses along a line facing +x (side=1) or -x (side=-1). Returns group.
const HOUSE_COLS = [0xf3ede2, 0xe8d9c0, 0xf1e4cf, 0xd96d4f, 0x5f8a6a, 0xe7e1d7, 0x9fb4c6, 0xc95a4a];
export function rowHouses(parent, kit, rnd, { x, z0, z1, side = 1, depth = 12 }) {
  const g = new THREE.Group(); parent.add(g);
  const bodies = [], wins = [], balc = [], roofs = [], trims = [];
  for (let z = z0; z < z1;) {
    const w = 8 + rnd() * 6, h = 12 + Math.floor(rnd() * 4) * 3.2, col = HOUSE_COLS[Math.floor(rnd() * HOUSE_COLS.length)];
    const cx = x - side * depth / 2, cz = z + w / 2;
    bodies.push({ p: [cx, h / 2, cz], s: [depth, h, w - 0.3], col });
    roofs.push({ p: [cx, h + 0.6, cz], s: [depth + 0.8, 1.2, w + 0.2] });
    const nf = Math.floor((h - 3) / 3.2), nw = Math.max(2, Math.floor(w / 2.6));
    for (let f = 0; f < nf; f++) for (let k = 0; k < nw; k++) {
      const wz = z + (k + 0.5) * (w / nw), wy = 3.4 + f * 3.2;
      wins.push({ p: [x + side * 0.05, wy, wz], s: [0.3, 1.7, 1.0] });
      if (f > 0 && rnd() < 0.5) balc.push({ p: [x + side * 0.5, wy - 0.9, wz], s: [1.0, 0.18, 1.6] });
    }
    trims.push({ p: [x + side * 0.1, 1.5, cz], s: [0.3, 3, w - 0.6] });
    z += w;
  }
  // one InstancedMesh per colour for bodies
  for (const col of HOUSE_COLS) { const l = bodies.filter(b => b.col === col); if (l.length) boxes(g, kit.mat(col), l); }
  boxes(g, kit.mat(0x2f3d4c, { roughness: 0.4 }), wins, false);
  boxes(g, kit.mat(0x3a3f47), balc, false);
  boxes(g, kit.mat(0xb5553f), roofs);
  boxes(g, kit.mat(0x7d6a55), trims, false);
  return g;
}

// Tall three-masted ship along +z (bow at +z). Returns {g, masts:[pivot groups]}
export function ship(kit, hullCol = 0x2e3a48) {
  const g = new THREE.Group();
  kit.box(g, [7, 3.2, 30], hullCol, [0, -1.2, 0]);
  kit.box(g, [6, 0.8, 4], hullCol, [0, -0.6, 16], {});
  kit.box(g, [7.2, 0.5, 30.2], 0xf3ede2, [0, 1.6, 0]);                       // white strake
  kit.box(g, [6.4, 0.3, 29], 0xb58a5a, [0, 2.0, 0]);                         // deck
  kit.box(g, [5, 2.2, 6], 0xc9a77c, [0, 2.0, -11]);                          // aft cabin
  const bowsprit = kit.box(g, [0.4, 0.4, 10], 0x6b4a30, [0, 2.6, 19]); bowsprit.rotation.x = -0.25;
  const masts = [], H = [26, 30, 24];
  [-8, 1, 10].forEach((mz, k) => {
    const piv = new THREE.Group(); piv.position.set(0, 2.2, mz); g.add(piv);
    kit.box(piv, [0.6, H[k], 0.6], 0x6b4a30, [0, 0, 0]);
    for (let y = 7; y < H[k] - 2; y += 6) {
      kit.box(piv, [11 - y * 0.18, 0.35, 0.35], 0x6b4a30, [0, y, 0]);
      const sail = kit.box(piv, [10 - y * 0.18, 4.8, 0.25], 0xf6f1e4, [0, y - 5.2, 0.4]);
      sail.castShadow = true;
    }
    masts.push(piv);
  });
  // rigging lines (bow to mast tops, mast top to stern)
  const rig = kit.mat(0x2b2b2b);
  kit.rod(g, [0, 3, 23], [0, 2.2 + H[2], 10], 0.06, 0, { material: rig });
  kit.rod(g, [0, 2.2 + H[2], 10], [0, 2.2 + H[1], 1], 0.06, 0, { material: rig });
  kit.rod(g, [0, 2.2 + H[1], 1], [0, 2.2 + H[0], -8], 0.06, 0, { material: rig });
  kit.rod(g, [0, 2.2 + H[0], -8], [0, 3, -15], 0.06, 0, { material: rig });
  for (const s of [-1, 1]) for (const mz of [-8, 1, 10]) kit.rod(g, [s * 3.5, 2, mz - 2], [0, 2.2 + 18, mz], 0.05, 0, { material: rig });
  const crew = []; for (let n = 0; n < 6; n++) crew.push(kit.person(g, [(n % 2 ? 1.5 : -1.5), 2.1, -6 + n * 3.5]));
  return { g, masts, crew };
}

// Rowing boat with two oars and 2-3 people. g.userData.row(t)
export function rowboat(kit, col) {
  const g = new THREE.Group();
  kit.box(g, [1.8, 0.8, 5], col, [0, -0.5, 0]);
  kit.box(g, [1.9, 0.15, 5.1], 0xf3ede2, [0, 0.25, 0]);
  const ppl = [kit.person(g, [0, 0, -0.6], 0.85), kit.person(g, [0, 0, 1.2], 0.85)];
  const oars = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.9, 0.35, -0.4); g.add(piv); const o = kit.box(piv, [2.8, 0.1, 0.18], 0x8a6a4a, [s * 1.4, 0, 0], { center: true }); oars.push(piv); }
  g.userData.row = t => oars.forEach((o, k) => { const s = k ? 1 : -1; o.rotation.y = Math.sin(t * 5) * 0.5 * s; o.rotation.z = (Math.cos(t * 5) * 0.18 - 0.1) * s; });
  return g;
}

// Small steam ferry along +x
export function ferry(kit) {
  const g = new THREE.Group();
  kit.box(g, [16, 2.4, 6], 0x2e3a48, [0, -1.4, 0]);
  kit.box(g, [16.2, 0.4, 6.2], 0xf3ede2, [0, 0.9, 0]);
  kit.box(g, [8, 2.4, 4.6], 0xe8d9c0, [0, 1.1, 0]);
  kit.box(g, [8.4, 0.3, 5], 0x9b3d2e, [0, 3.5, 0]);
  kit.box(g, [1.2, 4, 1.2], 0x2b2b2b, [1.5, 3.6, 0]);
  kit.box(g, [1.3, 0.6, 1.3], 0xd96d4f, [1.5, 6.6, 0]);
  const ppl = []; for (let n = 0; n < 10; n++) ppl.push(kit.person(g, [-6 + (n % 5) * 1.2 + (n > 4 ? 8 : 0), 1.1, (n % 2 ? 2 : -2)], 0.9));
  return g;
}

// River wave flecks: instanced thin light strips that drift with the current.
export function flecks(parent, kit, rnd, n, [x0, x1, z0, z1], y) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 1), kit.mat(0xcfe9f4, { roughness: 0.3, emissive: 0x9fd0e6, emissiveIntensity: 0.25 }), n);
  const P = []; for (let i = 0; i < n; i++) P.push({ x: x0 + rnd() * (x1 - x0), z: rnd(), l: 2 + rnd() * 5, w: 0.25 + rnd() * 0.35, ph: rnd() * 6 });
  m.castShadow = false; m.receiveShadow = false; parent.add(m);
  const L = z1 - z0;
  m.userData.update = (t, off) => {
    P.forEach((p, i) => {
      const z = z0 + (((p.z * L - off) % L) + L) % L;
      _o.position.set(p.x + Math.sin(t * 0.8 + p.ph) * 0.6, y, z); _o.rotation.set(0, 0, 0);
      const s = 0.6 + 0.4 * Math.sin(t * 2 + p.ph); _o.scale.set(p.w, 1, p.l * s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
