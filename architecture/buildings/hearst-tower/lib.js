// Hearst Tower helpers: follow shots, keyframe paths, instanced boxes, NYC cab,
// diagrid segment generator for a rectangular tower, art-deco statue, cloud puff.
// (withFollow / path / instBoxes / cab copied from the-gherkin and one-vanderbilt lib.js)
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).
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
// piecewise path through keyframes [[pos, look], ...] at u in 0..1 (smooth between keys, never stops)
export function path(keys, u) {
  const n = keys.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), k0 = x - i;
  const k = 0.3 * k0 + 0.7 * (k0 * k0 * (3 - 2 * k0));
  const L = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return { pos: L(keys[i][0], keys[i + 1][0]), look: L(keys[i][1], keys[i + 1][1]) };
}

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Yellow cab (kit.car + roof sign + checker stripe)
export function cab(kit, parent, color = 0xf5c518) {
  const g = kit.car(parent, [0, 0, 0], color);
  kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 1.62, 0]);
  if (color === 0xf5c518) kit.box(g, [4.22, 0.18, 1.82], 0x222222, [0, 0.7, 0]);
  return g;
}

// Diagrid segments on a rectangular tower (half sizes hx, hz), rows of height rh starting at y0.
// Faces get nx / nz bays. Returns [{a:[x,y,z], b:[x,y,z], row, hor}], diagonals pointing upward.
export function diagridSegs({ hx, hz, y0, rh, rows, nx, nz, out = 0.6 }) {
  const segs = [];
  const faces = [
    { n: nx, W: 2 * hx, P: u => [u, 0, hz + out] },     // south (+z)
    { n: nx, W: 2 * hx, P: u => [-u, 0, -hz - out] },   // north
    { n: nz, W: 2 * hz, P: u => [hx + out, 0, -u] },    // east (+x)
    { n: nz, W: 2 * hz, P: u => [-hx - out, 0, u] },    // west
  ];
  for (const f of faces) {
    const bay = f.W / f.n, nodes = k => {
      const o = [];
      for (let j = 0; j <= f.n; j++) { const u = -f.W / 2 + (j + (k % 2 ? 0.5 : 0)) * bay; if (u <= f.W / 2 + 1e-6) o.push(u); }
      return o;
    };
    const at = (u, y) => { const p = f.P(u); p[1] = y; return p; };
    for (let k = 0; k < rows; k++) {
      const yb = y0 + k * rh, yt = yb + rh;
      for (const ub of nodes(k)) for (const ut of nodes(k + 1)) if (Math.abs(Math.abs(ub - ut) - bay / 2) < 1e-4) segs.push({ a: at(ub, yb), b: at(ut, yt), row: k, hor: false });
    }
    for (let k = 0; k <= rows; k++) segs.push({ a: at(-f.W / 2, y0 + k * rh), b: at(f.W / 2, y0 + k * rh), row: Math.max(0, k - 1), hor: true });
  }
  return segs;
}

// Square-ish beam between two points (box geometry along local y, grows from a)
export function beam(kit, parent, a, b, w, material) {
  const m = kit.rod(parent, a, b, w, 0, { material, shadow: true });
  m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(w * 2, 1, w * 2); m.geometry.translate(0, 0.5, 0);
  return m;
}

// Art-deco statue on a pedestal (stone coloured), ~5 m tall
export function statue(kit, parent, [x, y, z], material) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.4), material); ped.position.y = 0.6; ped.castShadow = true; g.add(ped);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 3.2, 8), material); body.position.y = 2.8; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), material); head.position.y = 4.7; head.castShadow = true; g.add(head);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.8, 0.3), material); arm.position.set(0.55, 4.4, 0); arm.rotation.z = -0.3; g.add(arm);
  return g;
}

// Low-poly cloud puff
export function cloud(kit, parent, color = 0x8f969e, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { roughness: 1 });
  for (const [x, y, z, r] of [[0, 0, 0, 9], [9, -1, 2, 7], [-9, -1, -1, 7.5], [3, 4, -2, 7], [-4, 3, 4, 6]]) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); b.position.set(x, y, z); b.castShadow = false; g.add(b);
  }
  g.scale.setScalar(s); return g;
}
