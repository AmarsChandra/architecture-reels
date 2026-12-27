// 200 Clarendon helpers. withFollow + instBoxes copied from citicorp-center/lib.js; prism + instTrees are new.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m); return m;
}

// instanced low-poly trees: list of [x, y, z, scale]
export function instTrees(parent, kit, list, trunkC, crownC) {
  const tr = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tr.translate(0, 0.8, 0);
  const cr = new THREE.IcosahedronGeometry(1.3, 0); cr.translate(0, 2.4, 0);
  const a = new THREE.InstancedMesh(tr, kit.mat(trunkC), list.length), b = new THREE.InstancedMesh(cr, kit.mat(crownC), list.length);
  const d = new THREE.Object3D();
  list.forEach(([x, y, z, s], i) => { d.position.set(x, y, z); d.scale.setScalar(s); d.rotation.y = i * 1.7; d.updateMatrix(); a.setMatrixAt(i, d.matrix); b.setMatrixAt(i, d.matrix); });
  for (const m of [a, b]) { m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m); }
  return [a, b];
}

// Vertical prism over a convex polygon pts [[x,z],...] from y=0 to y=H (sides + top cap), flat shaded.
// prismPositions rewrites an existing position array so the footprint can be morphed every frame.
export function prismPositions(pts, H, arr) {
  const n = pts.length; let cx = 0, cz = 0; pts.forEach(p => { cx += p[0] / n; cz += p[1] / n; });
  const tris = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const A0 = [a[0], 0, a[1]], B0 = [b[0], 0, b[1]], A1 = [a[0], H, a[1]], B1 = [b[0], H, b[1]];
    tris.push([A0, B0, B1, false], [A0, B1, A1, false]);
  }
  for (let i = 1; i < n - 1; i++) tris.push([[pts[0][0], H, pts[0][1]], [pts[i][0], H, pts[i][1]], [pts[i + 1][0], H, pts[i + 1][1]], true]);
  let k = 0;
  for (const [p, q0, r0, top] of tris) {
    let q = q0, r = r0;
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ox = top ? 0 : (p[0] + q[0] + r[0]) / 3 - cx, oy = top ? 1 : 0, oz = top ? 0 : (p[2] + q[2] + r[2]) / 3 - cz;
    if (nx * ox + ny * oy + nz * oz < 0) { q = r0; r = q0; }
    for (const v of [p, q, r]) { arr[k++] = v[0]; arr[k++] = v[1]; arr[k++] = v[2]; }
  }
  return arr;
}
export function prism(pts, H) {
  const g = new THREE.BufferGeometry();
  const arr = new Float32Array((pts.length * 2 + pts.length - 2) * 9);
  prismPositions(pts, H, arr);
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}
export function morphPrism(g, pts, H) {
  prismPositions(pts, H, g.attributes.position.array);
  g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
}
