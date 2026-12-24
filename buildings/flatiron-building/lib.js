// Flatiron Building helpers: instanced boxes/rods, 1900s sedan, streetcar, polygon helpers for the triangular lot.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY} (pattern copied from chrysler-building/lib.js)
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// instanced square struts between point pairs: list of [[x,y,z],[x,y,z]]
export function instRods(parent, material, list, thick = 0.4) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  list.forEach(([a, b], i) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    d.position.copy(A).lerp(B, 0.5); d.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize()); d.scale.set(thick, len, thick); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.count = list.length; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// Early-1900s motor car facing +x: tall cabin, separate fenders, spoked-looking wheels.
export function oldCar(kit, parent, color = 0x1f3a5a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.2, 0.7, 1.6], color, [0, 0.55, 0]);
  kit.box(g, [2.0, 1.3, 1.55], color, [-0.7, 1.25, 0]);
  kit.box(g, [2.05, 0.6, 1.58], 0x2a3440, [-0.7, 1.6, 0], { roughness: 0.3 });
  kit.box(g, [0.25, 0.8, 1.0], 0xd9a441, [2.15, 0.55, 0], { roughness: 0.3, metalness: 0.4 });
  for (const [dx, dz] of [[1.4, 0.85], [-1.4, 0.85], [1.4, -0.85], [-1.4, -0.85]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 12), kit.mat(0x1b1b1b));
    w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); w.castShadow = true; g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 8), kit.mat(0xe8d6a0));
    hub.rotation.x = Math.PI / 2; hub.position.set(dx, 0.5, dz); g.add(hub);
  }
  return g;
}

// Horse-drawn carriage facing +x (horse in front).
export function carriage(kit, parent, color = 0x3a2a1f) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 1.4, 1.6], color, [-0.8, 0.7, 0]);
  kit.box(g, [2.7, 0.2, 1.7], 0x1b1b1b, [-0.8, 2.1, 0]);
  for (const [dx, dz] of [[0.2, 0.85], [-1.8, 0.85], [0.2, -0.85], [-1.8, -0.85]]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 6, 14), kit.mat(0x2a2a2a)); w.position.set(dx, 0.6, dz); g.add(w);
  }
  const horse = new THREE.Group(); horse.position.set(2.3, 0, 0); g.add(horse);
  kit.box(horse, [2.0, 0.9, 0.7], 0x7a5434, [0, 1.1, 0]);
  kit.box(horse, [0.5, 1.0, 0.45], 0x7a5434, [0.9, 1.6, 0]);
  kit.box(horse, [0.8, 0.4, 0.4], 0x7a5434, [1.25, 2.0, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.75, 0.22], [-0.75, 0.22], [0.75, -0.22], [-0.75, -0.22]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 1.1, dz); horse.add(piv);
    kit.box(piv, [0.18, 1.1, 0.18], 0x5a3c24, [0, -1.1, 0]); legs.push(piv);
  }
  g.userData.trot = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 9 + (i % 2) * Math.PI) * 0.35));
  return g;
}

// Electric streetcar facing +x.
export function streetcar(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [12, 2.4, 2.6], 0xb8433a, [0, 0.5, 0]);
  kit.box(g, [12.2, 0.9, 2.62], 0xf1e3c2, [0, 1.6, 0]);
  for (let k = 0; k < 7; k++) kit.box(g, [1.2, 0.75, 2.66], 0x2a3440, [-5 + k * 1.65, 1.68, 0], { roughness: 0.3 });
  kit.box(g, [12.4, 0.3, 2.8], 0x5a5f66, [0, 2.9, 0]);
  kit.box(g, [0.15, 2.2, 0.15], 0x333333, [2, 3.2, 0]);
  return g;
}

// polygon helpers in plan (points as [x, z])
export function polyCentroid(P) { let x = 0, z = 0; P.forEach(p => { x += p[0]; z += p[1]; }); return [x / P.length, z / P.length]; }
// Shape in the XY plane for ExtrudeGeometry such that mesh.rotation.x = -PI/2 maps it back to (x, z) with extrusion going up.
export function planShape(P) {
  const s = new THREE.Shape(); s.moveTo(P[0][0], -P[0][1]); for (let i = 1; i < P.length; i++) s.lineTo(P[i][0], -P[i][1]); s.closePath(); return s;
}
export function prism(P, h, material) {
  const geo = new THREE.ExtrudeGeometry(planShape(P), { depth: h, bevelEnabled: false });
  const m = new THREE.Mesh(geo, material); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true; return m;
}
// grow a polygon outward by d using a fixed centre (good enough for this near-triangle)
export function grow(P, c, k) { return P.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]); }
// edges with direction, length, outward normal and rotY (box local x along the edge)
export function edges(P) {
  const c = polyCentroid(P), out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    let n = [dz / len, -dx / len];
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (n[0] * (mx - c[0]) + n[1] * (mz - c[1]) < 0) n = [-n[0], -n[1]];
    out.push({ a, b, d: [dx / len, dz / len], len, n, rotY: Math.atan2(-dz, dx) });
  }
  return out;
}
