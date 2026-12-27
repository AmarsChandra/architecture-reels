// Merdeka 118 helpers: follow-camera shots, screen-space overlays, rods, instanced meshes
// (copied from bryggen/lib.js, plus instanced rods and a mixer truck from lotte-world-tower/lib.js).

import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
// world point -> screen (-1..1, y up)
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, a, b) {
  _d.copy(b).sub(a); const len = Math.max(1e-3, _d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}
export function unitRod(parent, r, material, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = true; parent.add(m); return m;
}

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// instanced unit rods (cylinder from y=0..1): call setRodI(m, i, a, b, r)
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _s4 = new THREE.Vector3(), _d4 = new THREE.Vector3();
export function rodInst(parent, material, n, seg = 6, cast = true) {
  const g = new THREE.CylinderGeometry(1, 1, 1, seg); g.translate(0, 0.5, 0);
  return inst(parent, g, material, n, cast);
}
export function setRodI(m, i, a, b, r) {
  _d4.copy(b).sub(a); const len = Math.max(1e-3, _d4.length());
  _q4.setFromUnitVectors(_up, _d4.divideScalar(len));
  _m4.compose(a, _q4, _s4.set(r, len, r)); m.setMatrixAt(i, _m4);
}

// concrete mixer truck, long axis along local x; returns group with userData.drum (from lotte-world-tower/lib.js)
export function mixer(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7.6, 0.8, 2.4], 0x3a3f47, [0, 0.5, 0]);
  kit.box(g, [2.2, 2.2, 2.4], color, [3.0, 1.0, 0]);
  kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [4.12, 2.0, 0]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 4.2, 10), kit.mat(0xe9e5dc)); drum.rotation.z = Math.PI / 2 - 0.18; drum.position.set(-1.0, 2.5, 0); drum.castShadow = true; g.add(drum);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.14, 6, 14), kit.mat(color)); drum.add(stripe); stripe.rotation.set(Math.PI / 2, 0, 0);
  for (const [dx, dz] of [[2.6, 1.15], [-2.4, 1.15], [2.6, -1.15], [-2.4, -1.15], [-1.0, 1.15], [-1.0, -1.15]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w);
  }
  g.userData.drum = drum;
  return g;
}
