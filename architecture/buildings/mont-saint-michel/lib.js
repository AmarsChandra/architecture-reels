// Mont-Saint-Michel helpers: the granite cone (analytic radius so props can sit on it), instancing, gable roofs,
// a segment-box for ropes/ramps, gulls.
import * as THREE from 'three';

// ---------- the rock: north (-z) is steeper. theta = atan2(x, z) (0 = south/+z, PI = north/-z)
export const HR = 92, RS = 10, R0 = 150, EXP = 1.4;
export const kTheta = th => 1 - 0.42 * Math.pow(Math.max(0, -Math.cos(th)), 1.5);
export function rockR(th, y) {
  const d = Math.min(1, Math.max(0, (HR - y) / HR));
  return RS + (R0 - RS) * kTheta(th) * Math.pow(d, EXP) + (y < 0 ? -y * 2 : 0);
}
// surface point at angle th, height y, pushed out by `off`
export function surf(th, y, off = 0) { const r = rockR(th, y) + off; return [Math.sin(th) * r, y, Math.cos(th) * r]; }
// height of the surface above (x,z)
export function surfY(x, z) {
  const th = Math.atan2(x, z), rho = Math.hypot(x, z);
  if (rho <= RS) return HR;
  const q = (rho - RS) / ((R0 - RS) * kTheta(th));
  if (q >= 1) return 0;
  return HR * (1 - Math.pow(q, 1 / EXP));
}
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

export function rockMesh() {
  const NS = 64, NY = 30, ys = [];
  for (let j = 0; j <= NY; j++) ys.push(-4 + (HR + 4) * (1 - Math.pow(1 - j / NY, 1.25)));
  const P = (i, j) => {
    const th = (i % NS) / NS * Math.PI * 2, y = ys[j];
    const amp = j === NY ? 0 : 3.2 * Math.min(1, (HR - y) / 25);
    const r = rockR(th, y) + (hash(i % NS, j) - 0.45) * amp;
    return [Math.sin(th) * r, y + (j > 0 && j < NY ? (hash(j, i % NS) - 0.5) * 1.5 : 0), Math.cos(th) * r];
  };
  const pos = [], col = [];
  const cA = new THREE.Color(0x8d877c), cB = new THREE.Color(0x7a756c), cG = new THREE.Color(0x7f9a5c), cT = new THREE.Color(0x9d9585);
  const tri = (a, b, c, i, j) => {
    pos.push(...a, ...b, ...c);
    const y = (a[1] + b[1] + c[1]) / 3, th = (i / NS) * Math.PI * 2, h = hash(i * 3 + 1, j * 7 + 2);
    let k = h < 0.5 ? cA.clone().lerp(cB, h * 2) : cA.clone().lerp(cT, (h - 0.5) * 2);
    if (y < 30 && Math.cos(th) > -0.6 && h > 0.55) k = cG.clone().lerp(cA, (y / 30) * 0.6);
    for (let n = 0; n < 3; n++) col.push(k.r, k.g, k.b);
  };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NS; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    tri(a, b, c, i, j); tri(a, c, d, i, j);
  }
  const top = [0, HR, 0];
  for (let i = 0; i < NS; i++) tri(P(i, NY), P(i + 1, NY), top, i, NY);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.castShadow = m.receiveShadow = true; return m;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); m.userData.list = list; return m;
}
// re-write instance matrices with a per-instance scale factor k(i) (for staggered pop-ins)
const _d = new THREE.Object3D();
export function instPop(m, k) {
  m.userData.list.forEach((o, i) => {
    const s = Math.max(0.001, k(i));
    _d.position.set(o.p[0], o.p[1] - o.s[1] * (1 - s) * (o.pivotBottom ? 0.5 : 0), o.p[2]); _d.rotation.set(0, o.r || 0, 0);
    _d.scale.set(o.s[0] * s, o.s[1] * s, o.s[2] * s); _d.updateMatrix(); m.setMatrixAt(i, _d.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
}

// unit gable prism: base 1 x 1 at y=0..1, ridge along x
export function gableGeo() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g;
}

// box spanning A..B (THREE.Vector3), updatable: call setSeg(m, A, B)
export function segBox(parent, w, h, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material); m.castShadow = true; parent.add(m); return m;
}
const _z = new THREE.Vector3(0, 0, 1);
export function setSeg(m, A, B, w, h) {
  const len = A.distanceTo(B);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(_z, B.clone().sub(A).normalize());
  m.scale.set(w, h, Math.max(0.01, len));
}

// simple gulls: returns update(t)
export function gulls(parent, kit, n, seed, rng) {
  const r = rng(seed), list = [], M = kit.mat(0xf7f7f2);
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); parent.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.35), M); g.add(body);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.6), M), wr = wl.clone();
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr); wl.position.z = 0.8; wr.position.z = -0.8; g.add(pl, pr);
    g.scale.setScalar(1.6);
    list.push({ g, pl, pr, rad: 110 + r() * 120, h: 30 + r() * 90, a0: r() * 6.28, w: (0.12 + r() * 0.1) * (r() < 0.5 ? 1 : -1), ph: r() * 6 });
  }
  return t => list.forEach(b => {
    const a = b.a0 + b.w * t;
    b.g.position.set(Math.sin(a) * b.rad, b.h + Math.sin(t * 0.7 + b.ph) * 6, Math.cos(a) * b.rad);
    b.g.rotation.y = a + (b.w > 0 ? 0 : Math.PI);
    const f = Math.sin(t * 9 + b.ph) * 0.7; b.pl.rotation.x = f; b.pr.rotation.x = -f;
  });
}
