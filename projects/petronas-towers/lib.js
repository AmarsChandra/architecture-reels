// Petronas Towers helpers: follow shots, instancing, the Rub el Hizb + lobes floor plan, props.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).  (pattern from turning-torso/lib.js)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      // keep the punch FOV that base() already set
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Instanced mesh from a list of {p:[x,y,z], s:[sx,sy,sz], r:rotY}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}
const _unitBox = new THREE.BoxGeometry(1, 1, 1);
export const instBoxes = (parent, material, list, cast = true) => inst(parent, _unitBox, material, list, cast);

// ---------------- floor plan ----------------
// Two squares (half side A), one turned 45 deg -> 8-point star; 8 circular lobes fill the inner corners.
// Unit plan: max radius ~1. Returns radius at angle th.
export const PLAN = { A: 0.7, LD: 0.6, LR: 0.27 };
const sqR = (th, a) => a / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th)));
export function starR(th) { return Math.max(sqR(th, PLAN.A), sqR(th - Math.PI / 4, PLAN.A)); }
export function planR(th, lobes = 1) {
  let r = starR(th);
  if (lobes > 0) for (let k = 0; k < 8; k++) {
    const phi = Math.PI / 8 + k * Math.PI / 4; let d = th - phi; d = Math.atan2(Math.sin(d), Math.cos(d));
    const c = PLAN.LD, rho = PLAN.LR * lobes, s = c * Math.sin(d);
    if (Math.abs(s) < rho && Math.cos(d) > 0) r = Math.max(r, c * Math.cos(d) + Math.sqrt(rho * rho - s * s));
  }
  return r;
}
export function planShape(fn = planR, n = 192) {
  const sh = new THREE.Shape();
  for (let i = 0; i < n; i++) { const th = i / n * Math.PI * 2, r = fn(th); const x = Math.cos(th) * r, y = Math.sin(th) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  sh.closePath(); return sh;
}
// Extruded unit plan, from y=0 to y=1 (scale y for height), x/z radius ~1.
export function planGeo(fn = planR, n = 192) {
  const g = new THREE.ExtrudeGeometry(planShape(fn, n), { depth: 1, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g;
}

// ---------------- props ----------------
export function horse(kit, parent, coat, silk) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.2, 0.9, 0.7], coat, [0, 1.35, 0]);
  const neck = kit.box(g, [0.5, 1.0, 0.45], coat, [0, 0, 0]); neck.position.set(1.15, 2.0, 0); neck.rotation.z = -0.6;
  kit.box(g, [0.75, 0.35, 0.36], coat, [1.6, 2.3, 0]);
  kit.box(g, [0.55, 0.7, 0.5], silk, [-0.1, 1.85, 0]);                 // jockey body
  kit.box(g, [0.3, 0.3, 0.3], silk, [0.05, 2.25, 0]);                  // cap
  const tail = kit.box(g, [0.6, 0.15, 0.15], 0x2a1d14, [-1.35, 1.55, 0]); tail.rotation.z = 0.5;
  const legs = [];
  for (const [x, z] of [[0.85, 0.22], [0.85, -0.22], [-0.85, 0.22], [-0.85, -0.22]]) {
    const piv = new THREE.Group(); piv.position.set(x, 1.0, z); g.add(piv);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), kit.mat(coat)); l.position.y = -0.5; l.castShadow = true; piv.add(l); legs.push(piv);
  }
  g.userData.gallop = (t, ph = 0) => { legs.forEach((p, i) => (p.rotation.z = Math.sin(t * 14 + ph + (i < 2 ? 0 : 1.9) + (i % 2) * 0.5) * 0.7)); g.children[0].position.y = 1.35 + Math.abs(Math.sin(t * 14 + ph)) * 0.18; };
  return g;
}

export function mixer(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 1.0, 2.4], 0x3a3f47, [0, 0.5, 0]);
  kit.box(g, [2.2, 2.2, 2.4], color, [3.0, 1.5, 0]);
  kit.box(g, [0.3, 0.9, 2.0], 0x2d3a46, [4.1, 2.4, 0]);
  const drum = new THREE.Group(); drum.position.set(-1.2, 3.0, 0); g.add(drum);
  const dm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.4, 4.6, 10), kit.mat(0xe8e4dc)); dm.rotation.z = Math.PI / 2 + 0.2; dm.castShadow = true; drum.add(dm);
  const st = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 2.9), kit.mat(color)); st.rotation.z = 0.2; drum.add(st);
  for (const x of [2.8, -0.6, -2.6]) for (const z of [1.25, -1.25]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); }
  g.userData.drum = drum; return g;
}

export function cargoShip(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [70, 6, 15], 0x2f4a66, [0, -2, 0]);
  kit.box(g, [70.2, 1.2, 15.2], 0xb8433a, [0, -2.4, 0]);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 6, 3, 1), kit.mat(0x2f4a66)); bow.rotation.y = Math.PI / 6; bow.scale.set(1.2, 1, 1); bow.position.set(35, 1, 0); g.add(bow);
  kit.box(g, [9, 10, 13], 0xf4f1ea, [-29, 4, 0]);
  kit.box(g, [9.4, 1.6, 13.4], 0x2d3a46, [-29, 12, 0]);
  kit.box(g, [2, 6, 2], 0xe86a5c, [-31, 14, 0]);
  const beams = [];
  for (let s = 0; s < 4; s++) for (let L = 0; L < 3; L++) for (let k = 0; k < 4; k++) {
    const x = -18 + s * 13, y = 4 + L * 1.4, z = -4.5 + k * 3;
    const b = new THREE.Group(); b.position.set(x, y, z); g.add(b);
    kit.box(b, [11, 0.25, 1.6], 0xc0572f, [0, 0, 0]); kit.box(b, [11, 0.25, 1.6], 0xc0572f, [0, 1.0, 0]); kit.box(b, [11, 1.0, 0.25], 0xa94a28, [0, 0.12, 0]);
    beams.push(b);
  }
  g.userData.beams = beams; return g;
}

// rod helper: re-aim an existing kit.rod between two points (Vector3)
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function aimRod(m, A, B, k = 1) {
  _d.copy(B).sub(A); const len = _d.length();
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.y = Math.max(1e-3, len * k); m.visible = k > 0.001;
}

// little tower-top crane with a turning jib
export function topCrane(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.6, 16, 1.6], 0xf2b632, [0, 0, 0]);
  const jib = new THREE.Group(); jib.position.y = 16; g.add(jib);
  kit.box(jib, [26, 1.2, 1.2], 0xf2b632, [7, 0, 0]);
  kit.box(jib, [3, 2.4, 2.4], 0x555b61, [-5, 0, 0]);
  const hook = kit.box(jib, [0.15, 8, 0.15], 0x333333, [16, -8, 0]);
  kit.box(jib, [2.4, 1.2, 1.6], 0xc0572f, [16, -9.2, 0]);
  g.userData.jib = jib; return g;
}
