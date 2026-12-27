// Oia helpers: the caldera wall as a polar heightfield (u = arc length along the rim, d = depth into the rock, y up),
// instancing, windmills, gulls.
// The caldera centre sits at (0, 0, R). u = 0 is the town (north rim, near z = 0); the sea is toward +z.
import * as THREE from 'three';

export const R = 600, TOP = 130, TIER = 4.4, NT = 10, YT = TOP - NT * TIER, TW = 95;
export const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// local (u, y, d) -> world
export function W(u, y, d) {
  const th = u / R, r = R + d;
  return new THREE.Vector3(r * Math.sin(th), y, R - r * Math.cos(th));
}
export const rotAt = u => -u / R;               // rotation.y so local +z points to the caldera centre (out of the cliff)
// town weight along the rim
export const town = u => 1 - sm(TW, TW + 30, Math.abs(u));
// rim height (drops into the sea at the south-west opening)
const CIRC = 2 * Math.PI * R;
export function topAt(u) {
  const a = ((u / R) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const gap = sm(3.35, 3.6, a) * (1 - sm(4.1, 4.35, a));
  const wob = (vnoise(u * 0.004, 3) - 0.5) * 60 * (1 - town(u));
  return TOP + wob - gap * (TOP + 40);
}
// face depth (noise free) at height y: points with depth > F are rock
export function Fbase(u, y) {
  const top = topAt(u), nat = -(top - y) * 0.32;
  const tw = town(u);
  if (tw <= 0 || y < YT) return nat;
  const tFace = -(top - YT) * 0.32 + (y - YT) * 0.7;
  return nat + (tFace - nat) * tw;
}
export function F(u, y) {
  const tw = town(u);
  const n = (vnoise(u * 0.09, y * 0.12) - 0.5) * 5 + (vnoise(u * 0.3 + 7, y * 0.35) - 0.5) * 3.2 + (vnoise(u * 0.9 + 3, y * 0.9) - 0.5) * 1.4;
  return Fbase(u, y) + n * (1 - 0.85 * tw);
}
// ash / pumice bands by height
const BANDS = [[-99, 0x3f3a37], [14, 0x5a4b44], [30, 0x8a4535], [44, 0x6d625b], [58, 0x9b5a3f], [70, 0x7b7169], [84, 0xb99d74], [96, 0x8d8279], [108, 0xcdbf9f], [120, 0xe2d8c0]];
export function bandColor(y, u) {
  const yy = y + (vnoise(u * 0.02, 1) - 0.5) * 8;
  let c = BANDS[0][1]; for (const [h, col] of BANDS) if (yy >= h) c = col;
  return c;
}

export function calderaMesh() {
  // columns along u: fine in the town, coarse elsewhere
  const us = [];
  for (let u = -Math.PI * R; u < -260; u += 12) us.push(u);
  for (let u = -260; u <= 260; u += 1.6) us.push(u);
  for (let u = 272; u <= Math.PI * R; u += 12) us.push(u);
  const prof = u => {
    const top = topAt(u), pts = [];
    const NF = 64;
    for (let j = 0; j <= NF; j++) { const y = -40 + (top + 40) * j / NF; pts.push([F(u, y), y, 'f']); }
    const d0 = F(u, top);
    for (let k = 1; k <= 14; k++) { const d = d0 + k * 14; pts.push([d, top + (vnoise(u * 0.05, k) - 0.5) * 3 - k * 0.6, 't']); }
    pts.push([d0 + 260, top - 30, 't']); pts.push([d0 + 330, -40, 't']);
    return pts;
  };
  const cols = us.map(prof);
  const pos = [], col = [];
  const cTop = new THREE.Color(0xc4ab84), cTop2 = new THREE.Color(0xb39a72), tmp = new THREE.Color();
  const push = (p, c) => { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); };
  for (let i = 0; i < cols.length - 1; i++) {
    const A = cols[i], B = cols[i + 1], n = Math.min(A.length, B.length);
    for (let j = 0; j < n - 1; j++) {
      const a = W(us[i], A[j][1], A[j][0]), b = W(us[i + 1], B[j][1], B[j][0]), c = W(us[i + 1], B[j + 1][1], B[j + 1][0]), d = W(us[i], A[j + 1][1], A[j + 1][0]);
      if (Math.max(a.y, b.y, c.y, d.y) < -38) continue;
      const ym = (A[j][1] + A[j + 1][1]) / 2;
      if (A[j][2] === 't' && A[j + 1][2] === 't') tmp.copy(cTop).lerp(cTop2, hash(i, j));
      else tmp.set(bandColor(ym, us[i])).multiplyScalar(0.8 + hash(i * 3, j) * 0.4);
      push(a, tmp); push(c, tmp); push(b, tmp); push(a, tmp); push(d, tmp); push(c, tmp);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true; return m;
}

// instanced meshes
const _d = new THREE.Object3D();
export function inst(parent, material, n, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const c = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) m.setColorAt(i, c);
  return m;
}
export function setI(m, i, p, s, r = 0) {
  _d.position.set(p.x, p.y, p.z); _d.rotation.set(0, r, 0); _d.scale.set(Math.max(1e-3, s[0]), Math.max(1e-3, s[1]), Math.max(1e-3, s[2]));
  _d.updateMatrix(); m.setMatrixAt(i, _d.matrix);
}
// half-cylinder (barrel vault cap) with its axis along z, flat side down at y = 0, unit size
export function vaultGeo() {
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, -Math.PI / 2, Math.PI);
  g.rotateX(Math.PI / 2); g.rotateZ(0); return g;
}

// windmill: white tower, conical cap, six sails on a hub (userData.hub rotates)
export function windmill(kit, parent, p, r) {
  const g = new THREE.Group(); g.position.copy(p); g.rotation.y = r; parent.add(g);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 8, 12), kit.mat(0xf6f3ec)); tw.position.y = 4; tw.castShadow = true; g.add(tw);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.7, 2.6, 12), kit.mat(0x8a6a4a)); cap.position.y = 9.3; cap.castShadow = true; g.add(cap);
  const hub = new THREE.Group(); hub.position.set(0, 8.4, 2.9); g.add(hub);
  for (let k = 0; k < 6; k++) {
    const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 3; hub.add(arm);
    kit.box(arm, [0.18, 6.5, 0.18], 0x6d4c30, [0, 0, 0]);
    const sail = kit.box(arm, [1.3, 4.8, 0.06], 0xf2ede2, [0.7, 1.5, 0.1]); sail.castShadow = false;
  }
  g.userData.hub = hub; return g;
}

// gulls circling: returns update(t)
export function gulls(parent, kit, n, rnd, cx, cy, cz) {
  const list = [], M = kit.mat(0xf7f7f2);
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); parent.add(g);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.35), M));
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.6), M), wr = wl.clone();
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr); wl.position.z = 0.8; wr.position.z = -0.8; g.add(pl, pr);
    g.scale.setScalar(1.4);
    list.push({ g, pl, pr, rad: 30 + rnd() * 120, h: rnd() * 60, a0: rnd() * 6.28, w: (0.12 + rnd() * 0.12) * (rnd() < 0.5 ? 1 : -1), ph: rnd() * 6 });
  }
  return t => list.forEach(b => {
    const a = b.a0 + b.w * t;
    b.g.position.set(cx + Math.sin(a) * b.rad * 1.3, cy + b.h + Math.sin(t * 0.7 + b.ph) * 4, cz + Math.cos(a) * b.rad * 0.5);
    b.g.rotation.y = a + (b.w > 0 ? 0 : Math.PI);
    const f = Math.sin(t * 9 + b.ph) * 0.7; b.pl.rotation.x = f; b.pr.rotation.x = -f;
  });
}
