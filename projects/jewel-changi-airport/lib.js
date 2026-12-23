// Jewel Changi helpers: follow-camera shots, merged rods, sheet surface with row reveal.
import * as THREE from 'three';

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

// One BufferGeometry holding many thin rods [[A,B],...] (A,B = Vector3)
export function rodsGeo(list, radius) {
  const tpl = new THREE.CylinderGeometry(radius, radius, 1, 5, 1, true); tpl.translate(0, 0.5, 0);
  const tp = tpl.attributes.position, tn = tpl.attributes.normal, ti = tpl.index.array;
  const pos = [], nor = [], idx = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [A, B] of list) {
    const d = B.clone().sub(A), len = d.length();
    q.setFromUnitVectors(up, d.normalize());
    m.compose(A, q, new THREE.Vector3(1, len, 1)); nm.getNormalMatrix(m);
    const o = pos.length / 3;
    for (let i = 0; i < tp.count; i++) {
      v.fromBufferAttribute(tp, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(tn, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
    }
    for (const k of ti) idx.push(o + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

// Surface sheet with rows along u revealed by drawRange: fn(u,v) -> [x,y,z]
export function sheet(fn, NU, NV, colorA, colorB) {
  const pos = [], col = [], idx = [];
  const cA = new THREE.Color(colorA), cB = new THREE.Color(colorB);
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { pos.push(...fn(i / NU, j / NV * 2 - 1)); const c = (i + j) % 2 ? cA : cB; col.push(c.r, c.g, c.b); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); g.userData.rowTris = NV * 6; g.userData.NU = NU;
  return g;
}
