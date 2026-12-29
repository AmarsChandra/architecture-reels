// Lucky Knot Bridge helpers: three swept red truss walkways, a Moebius band, a cat, follow shots.
// 1 unit = 1 m. River flows along Z, water at y = 0. The bridge crosses along X (west bank -X, east bank +X).
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export const RIVER_HW = 58;        // river half width (banks at x = +-58)
export const WEST_Y = 2, EAST_Y = 4.5, PARK_Y = 10, ROAD_Y = 10;

// control points of the three strands (x, y = deck top, z)
export const STRANDS = [
  // A: low strand, west bank to east bank, almost flat in the middle (Gus' catwalk)
  { name: 'A', w: 4.2, pts: [[-104, 2, -10], [-78, 2.4, -9], [-50, 5, -2], [-22, 7, 4], [0, 7.2, 5], [22, 7, 3], [48, 5.4, -4], [76, 4.6, -10], [104, 4.5, -11]], roll: u => 0.18 * Math.sin(u * Math.PI * 2) },
  // B: park terrace (west, high) to road (east, high), dipping low in the middle under C
  { name: 'B', w: 3.6, pts: [[-104, 10, 16], [-80, 10.5, 17], [-56, 11, 14], [-34, 12, 10], [-12, 13, -2], [8, 12.5, -14], [30, 12, -20], [56, 12.5, -22], [80, 10.5, -21], [104, 10, -20]], roll: u => -0.3 * Math.sin(u * Math.PI * 3) },
  // C: the high loop, from the west bank up to 24 m and down onto the east bank
  { name: 'C', w: 3.6, pts: [[-104, 2, 2], [-80, 3, 2], [-60, 8, 4], [-40, 16, -6], [-16, 23, 0], [4, 24, 8], [26, 21, 10], [46, 14, 2], [66, 8, -2], [84, 5, 2], [104, 4.5, 3]], roll: u => 0.55 * Math.sin(Math.PI * clamp((u - 0.25) / 0.5)) },
];
STRANDS.forEach(s => { s.curve = new THREE.CatmullRomCurve3(s.pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'); s.len = s.curve.getLength(); });

const UP = new THREE.Vector3(0, 1, 0);
// frame on a strand at arc fraction u: p (deck centre top), T tangent, S side (left), U deck normal
export function frameAt(st, u) {
  u = clamp(u, 0, 1);
  const p = st.curve.getPointAt(u), T = st.curve.getTangentAt(u).normalize();
  const S = new THREE.Vector3().crossVectors(UP, T).normalize();
  const r = st.roll(u); S.applyAxisAngle(T, r);
  const U = new THREE.Vector3().crossVectors(T, S).normalize();
  return { p, T, S, U };
}
// world point on deck: lateral offset lat (along S), height h (along U)
export function onDeck(st, u, lat = 0, h = 0) {
  const f = frameAt(st, u);
  return f.p.clone().addScaledVector(f.S, lat).addScaledVector(f.U, h);
}
// u on a strand closest to a given x (strands run monotonically in x)
export function uAtX(st, x) {
  let a = 0, b = 1;
  for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (st.curve.getPointAt(m).x < x) a = m; else b = m; }
  return (a + b) / 2;
}

// sweep a closed 2D profile [[s,u],...] along a strand; triangles ordered along the path (for drawRange growth)
export function sweep(st, profile, N = 260, scaleW = 1) {
  const pos = [];
  const rings = [];
  for (let i = 0; i <= N; i++) {
    const f = frameAt(st, i / N);
    rings.push(profile.map(([s, h]) => f.p.clone().addScaledVector(f.S, s * scaleW).addScaledVector(f.U, h)));
  }
  const P = profile.length;
  for (let i = 0; i < N; i++) for (let k = 0; k < P; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % P], c = rings[i + 1][k], d = rings[i + 1][(k + 1) % P];
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.userData.perSeg = P * 6; g.userData.N = N;
  return g;
}
export function growSweep(mesh, k) { const g = mesh.geometry; g.setDrawRange(0, Math.round(g.userData.N * clamp(k)) * g.userData.perSeg); mesh.visible = k > 0.002; }

// instanced members (diagonals / posts) along both sides of a strand
export function trussMembers(st, material, step = 2.2, hgt = 1.35) {
  const n = Math.floor(st.len / step), list = [];
  for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
    const u0 = i / n, u1 = (i + 1) / n;
    const a = onDeck(st, u0, sd * st.w / 2, i % 2 ? hgt : 0.05), b = onDeck(st, u1, sd * st.w / 2, i % 2 ? 0.05 : hgt);
    list.push({ a, b, u: u0 });
  }
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1, 0.16).translate(0, 0.5, 0), material, list.length);
  const d = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0);
  list.forEach((o, i) => { const dv = o.b.clone().sub(o.a); d.position.copy(o.a); d.quaternion.setFromUnitVectors(Y, dv.clone().normalize()); d.scale.set(1, dv.length(), 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.castShadow = true; m.receiveShadow = true; m.userData.total = list.length;
  return m;
}

// LED dots along both top chords; colours set per frame by the scene
export function ledStrip(st, step = 1.4) {
  const n = Math.floor(st.len / step), list = [];
  for (let i = 0; i < n; i++) for (const sd of [-1, 1]) list.push({ p: onDeck(st, i / n, sd * (st.w / 2 + 0.05), 1.42), u: i / n });
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshBasicMaterial({ color: 0xffffff }), list.length);
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.copy(o.p); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, new THREE.Color(0xffffff)); });
  m.userData.list = list; m.castShadow = false; m.frustumCulled = false;
  return m;
}

// Moebius band mesh (radius R, width W); also returns a point function for a walker
export function moebius(R = 6, W = 2.6, N = 160, M = 6) {
  const P = (a, v) => { const h = a / 2; return new THREE.Vector3((R + v * Math.cos(h)) * Math.cos(a), v * Math.sin(h), (R + v * Math.cos(h)) * Math.sin(a)); };
  const pos = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, v0 = -W / 2 + j / M * W, v1 = -W / 2 + (j + 1) / M * W;
    const A = P(a0, v0), B = P(a0, v1), C = P(a1, v0), D = P(a1, v1);
    pos.push(...A.toArray(), ...C.toArray(), ...B.toArray(), ...B.toArray(), ...C.toArray(), ...D.toArray());
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  // walker: angle a (0..4pi to come back on the same side), returns pos + normal
  const walk = a => { const p = P(a, 0), e = 1e-3, ta = P(a + e, 0).sub(P(a - e, 0)), tv = P(a, e).sub(P(a, -e)); const n = new THREE.Vector3().crossVectors(tv, ta).normalize(); return { p, n, t: ta.normalize() }; };
  return { geo: g, walk };
}

// a low-poly cat (faces +X), with .legs for a walk cycle and .tail
export function cat(kit, parent, color = 0xe8913a) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color), dark = kit.mat(0x2a2a2a);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.45), m); body.position.y = 0.62; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), m); head.position.set(0.68, 0.95, 0); head.castShadow = true; g.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), m); e.position.set(0.66, 1.22, 0.13 * s); g.add(e);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0x9be05a)); eye.position.set(0.9, 1.0, 0.11 * s); g.add(eye); }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.08), kit.mat(0xff8fa3)); nose.position.set(0.9, 0.9, 0); g.add(nose);
  const legs = [];
  for (const [dx, dz] of [[0.38, 0.15], [0.38, -0.15], [-0.38, 0.15], [-0.38, -0.15]]) { const piv = new THREE.Group(); piv.position.set(dx, 0.42, dz); const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), m); l.position.y = -0.21; piv.add(l); g.add(piv); legs.push(piv); }
  const tail = new THREE.Group(); tail.position.set(-0.55, 0.75, 0); g.add(tail);
  const tm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), m); tm.position.y = 0.4; tm.rotation.z = 0.3; tail.add(tm);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.11), dark); tip.position.set(-0.12, 0.8, 0); tail.add(tip);
  g.userData.legs = legs; g.userData.tail = tail;
  return g;
}

// Follow shots fn(t, u) -> {pos, look}, with the Director's punch zoom
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
