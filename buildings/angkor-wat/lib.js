// Angkor Wat helpers: instanced parts, follow shots, caption-band guard, screen-pinned labels,
// palms, stilt houses, ox carts, rafts, lotus-bud tower geometry and an instanced jungle.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, new THREE.Color(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// rectangular frame of boxes around an inner half-size (ix, iz), thickness w, from y0 with height h
export function ringBoxes(kit, parent, ix, iz, w, y0, h, material) {
  const out = [];
  out.push(kit.box(parent, [2 * (ix + w), h, w], 0, [0, y0, -(iz + w / 2)], { material }));
  out.push(kit.box(parent, [2 * (ix + w), h, w], 0, [0, y0, iz + w / 2], { material }));
  out.push(kit.box(parent, [w, h, 2 * iz], 0, [-(ix + w / 2), y0, 0], { material }));
  out.push(kit.box(parent, [w, h, 2 * iz], 0, [ix + w / 2, y0, 0], { material }));
  return out;
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// Push an overlay sprite vertically out of the caption band (NDC y in [lo, hi]) toward whichever side still fits.
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

// Place a sprite at a fixed screen spot: ndc (x, y) of its centre, height = frac of frame height
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}

// ---------- props ----------
const M = {};
const fm = (kit, c) => { if (!M[c]) { M[c] = kit.mat(c, { unique: true }); M[c].flatShading = true; } return M[c]; };

export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = Math.sin(seed * 12.9) * 0.12;
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 7, 6), fm(kit, 0x8a6a4a)); tr.position.y = 3.5; tr.rotation.z = lean; tr.castShadow = true; g.add(tr);
  const top = new THREE.Group(); top.position.set(-Math.sin(lean) * 7, 7 * Math.cos(lean), 0); g.add(top);
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 7 * Math.PI * 2 + seed; top.add(piv);
    const lf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.7), fm(kit, k % 2 ? 0x5f9a45 : 0x6fae52)); lf.position.x = 1.6; lf.rotation.z = -0.35; lf.castShadow = true; piv.add(lf);
  }
  g.userData.top = top;
  return g;
}

export function stiltHouse(kit, parent, [x, z], rot = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s); parent.add(g);
  const wood = fm(kit, 0x9a6f48), dark = fm(kit, 0x6e4c30), thatch = fm(kit, 0xc9a35e);
  for (const [px, pz] of [[-3, -2], [3, -2], [-3, 2], [3, 2], [0, -2], [0, 2]]) kit.box(g, [0.35, 2.4, 0.35], 0, [px, 0, pz], { material: dark });
  kit.box(g, [7, 0.3, 5], 0, [0, 2.4, 0], { material: dark });
  kit.box(g, [6.4, 2.4, 4.4], 0, [0, 2.7, 0], { material: wood });
  kit.box(g, [1.0, 1.4, 0.1], 0, [0, 3.0, 2.25], { material: dark });
  const roofGeo = new THREE.CylinderGeometry(0.01, 3.6, 2.6, 4, 1); roofGeo.rotateY(Math.PI / 4); roofGeo.scale(1.35, 1, 1);
  const roof = new THREE.Mesh(roofGeo, thatch); roof.position.y = 6.3; roof.castShadow = true; g.add(roof);
  kit.box(g, [0.25, 2.8, 1.0], 0, [3.6, 0, 2.6], { material: dark }).rotation.z = 0.5;   // ladder
  return g;
}

export function oxcart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const wood = fm(kit, 0x9a6f48), ox = fm(kit, 0x8b8178), dark = fm(kit, 0x4a3828);
  kit.box(g, [3.2, 0.9, 1.8], 0, [-1.2, 0.9, 0], { material: wood });
  kit.box(g, [3.2, 0.15, 2.0], 0, [-1.2, 1.8, 0], { material: fm(kit, 0xc9a35e) });
  const wheels = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.18, 10), dark); w.rotation.x = Math.PI / 2; w.position.set(-1.2, 0.75, s * 1.0); w.castShadow = true; g.add(w); wheels.push(w);
  }
  kit.rod(g, [0.4, 1.1, 0], [2.6, 1.0, 0], 0.08, 0x4a3828);
  const oxen = [];
  for (const s of [-0.55, 0.55]) {
    const o = new THREE.Group(); o.position.set(3.4, 0, s); g.add(o); oxen.push(o);
    kit.box(o, [2.2, 1.1, 0.9], 0, [0, 0.8, 0], { material: ox });
    kit.box(o, [0.7, 0.6, 0.6], 0, [1.3, 1.4, 0], { material: ox });
    for (const [lx, lz] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) kit.box(o, [0.2, 0.8, 0.2], 0, [lx, 0, lz], { material: ox });
  }
  kit.person(g, [-0.3, 1.0, 0], 0.95);
  g.userData.anim = t => { wheels.forEach(w => (w.rotation.y = -t * 3)); oxen.forEach((o, k) => (o.position.y = Math.abs(Math.sin(t * 5 + k)) * 0.08)); };
  return g;
}

export function raft(kit, parent, stoneMat) {
  const g = new THREE.Group(); parent.add(g);
  const log = fm(kit, 0x8a6a4a);
  for (let k = -2; k <= 2; k++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6.5, 7), log); l.rotation.z = Math.PI / 2; l.position.set(0, 0.15, k * 0.6); l.castShadow = true; g.add(l);
  }
  const block = kit.box(g, [1.6, 0.75, 0.8], 0, [0.4, 0.42, 0], { material: stoneMat });
  const block2 = kit.box(g, [1.6, 0.75, 0.8], 0, [-1.6, 0.42, 0.2], { material: stoneMat });
  const poler = kit.person(g, [2.6, 0.42, 0.6], 1);
  const pole = kit.rod(g, [2.9, 2.2, 0.6], [4.2, -1.5, 1.2], 0.05, 0x5a4028);
  g.userData = { block, block2, poler, pole };
  return g;
}

// lotus-bud tower profile (unit height, base radius 1)
export function lotusGeo() {
  const pts = [[1.0, 0], [1.0, 0.07], [0.82, 0.09], [0.92, 0.17], [0.76, 0.21], [0.84, 0.3], [0.66, 0.35], [0.74, 0.45], [0.56, 0.5],
    [0.62, 0.6], [0.44, 0.65], [0.48, 0.74], [0.32, 0.79], [0.33, 0.86], [0.18, 0.91], [0.12, 0.96], [0.03, 1.0], [0, 1.0]];
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 8);
  g.computeVertexNormals(); return g;
}

// instanced low-poly jungle inside a rect, skipping points where skip(x,z) is true
export function jungle(kit, parent, n, [x0, z0, x1, z1], seed, skip = () => false, rngF) {
  const r = rngF(seed), tr = [], cr = [];
  for (let i = 0; i < n * 3 && cr.length < n; i++) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (skip(x, z)) continue;
    const s = 2.2 + r() * 1.8;
    tr.push({ p: [x, 1.4 * s / 2, z], s: [0.5 * s / 2, 1.4 * s, 0.5 * s / 2] });
    cr.push({ p: [x, 2.3 * s, z], s: [1.5 * s, 1.3 * s, 1.5 * s], r: r() * 3, c: [0x5f9a45, 0x6faa55, 0x4f8a3c, 0x7bb35c][Math.floor(r() * 4)] });
  }
  const crownMat = kit.mat(0xffffff, { unique: true }); crownMat.flatShading = true;
  const a = instBoxes(parent, fm(kit, 0x8a6a4a), tr, true);
  const b = instBoxes(parent, crownMat, cr, true, new THREE.IcosahedronGeometry(1, 0));
  return [a, b];
}
