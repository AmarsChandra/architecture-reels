// Robie House helpers: follow-camera shots, screen-space overlays and instanced meshes.
// (copied from price-tower/lib.js)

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

// Box whose UVs are in world units / tile size, so one RepeatWrapping texture tiles evenly on every face.
export function tiledBox(parent, [w, h, d], material, [x, y, z], tile = [1, 1]) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * faces[f][0] / tile[0], uv.getY(i) * faces[f][1] / tile[1]); }
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.position.set(x, y + h / 2, z); parent.add(m); return m;
}

// Low hipped roof: rectangle w x d at y=0 rising to a ridge of height h along x.
export function hipGeo(w, d, h) {
  const a = w / 2, b = d / 2, r = Math.max(0, a - b);
  const P = { A: [-a, 0, -b], B: [a, 0, -b], C: [a, 0, b], D: [-a, 0, b], E: [-r, h, 0], F: [r, h, 0] };
  const tris = [['D', 'C', 'F'], ['D', 'F', 'E'], ['B', 'A', 'E'], ['B', 'E', 'F'], ['C', 'B', 'F'], ['A', 'D', 'E']];
  const pos = []; tris.forEach(t => t.forEach(k => pos.push(...P[k])));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
