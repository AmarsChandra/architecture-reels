// Moses Bridge helpers: follow-camera shots, screen-space overlays, rods, instanced meshes
// (first part copied from zadar-sea-organ/lib.js), plus land/rampart builders.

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


// Flat polygon (list of [x, z]) extruded vertically from y0 to y1.
export function slab(parent, pts, y0, y1, material) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y0; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// Flat horizontal polygon at height y.
export function flat(parent, pts, y, material) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
}
// Signed area of a polygon in x-z (positive = counter-clockwise when viewed with +z down the screen).
export function area(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
// Earth rampart along edge A->B on the side `n` ([nx, nz] unit), trapezoid profile [[s, y], ...] (s = distance along n).
export function rampart(parent, A, B, n, profile, y0, material, ext = 3) {
  const d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L];
  const flip = (-n[1] * u[0] + n[0] * u[1]) < 0 ? -1 : 1;     // keep the basis right-handed
  const s = new THREE.Shape(profile.map(([a, b]) => new THREE.Vector2(a * flip, b)));
  const g = new THREE.ExtrudeGeometry(s, { depth: L + 2 * ext, bevelEnabled: false });
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(n[0] * flip, 0, n[1] * flip), new THREE.Vector3(0, 1, 0), new THREE.Vector3(u[0], 0, u[1]));
  m.quaternion.setFromRotationMatrix(basis);
  m.position.set(A[0] - u[0] * ext, y0, A[1] - u[1] * ext);
  parent.add(m); return m;
}
