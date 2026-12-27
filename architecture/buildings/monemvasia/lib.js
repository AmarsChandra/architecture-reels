// Monemvasia helpers: the rock as an analytic heightfield (so props can sit on it), instancing, gable roofs, gulls.
// Axes: x = along the rock (east +), z = north(-, mainland) / south(+, open sea), y up. 1 unit ~ 1 m for houses.
import * as THREE from 'three';

export const A = 150, B = 50, H = 55, LEDGE = 2.4;
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// 0..1 weight of the lower-town stretch on the south side
export const town = x => sm(-45, -20, x) * (1 - sm(108, 130, x));
export const Bs = x => B - 12 * town(x);
export const topY = (x, z) => H + 5 * Math.max(-1, Math.min(1, -z / B));
// south cliff base, ledge depth, sea-wall line
export const zb = x => Bs(x) * Math.sqrt(Math.max(0, 1.21 - (x / A) ** 2));
export const depth = x => (6 + 18 * town(x)) * sm(-175, -160, x) * (1 - sm(122, 134, x));
export const zw = x => zb(x) + depth(x) - 2.2;
// noise-free height
export function hBase(x, z) {
  const bz = z > 0 ? Bs(x) : B;
  const e = Math.hypot(x / A, z / bz);
  const k = 1 - sm(0.9, 1.1, e);
  let y = -6 + (topY(x, z) + 6) * k;
  if (z > 0 && depth(x) > 0.5 && z < zb(x) + depth(x) - 0.6) y = Math.max(y, LEDGE);
  return y;
}
export function hRock(x, z) {
  const y = hBase(x, z);
  if (Math.abs(y - LEDGE) < 1e-6) return y;
  const n = vnoise(x * 0.12, z * 0.12) - 0.5, n2 = vnoise(x * 0.4 + 9, z * 0.4) - 0.5;
  const onTop = y > H - 8;
  return y + (onTop ? n * 1.6 + n2 * 0.5 : n * 3.5 + n2 * 1.6);
}
// z of the south cliff face at height y (binary search on the noise-free field)
export function cliffZ(x, y) {
  let lo = 0, hi = zb(x) + 0.5;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (hBase(x, m) > y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export function rockMesh() {
  const X0 = -195, X1 = 195, Z0 = -82, Z1 = 96, S = 2.6;
  const nx = Math.ceil((X1 - X0) / S), nz = Math.ceil((Z1 - Z0) / S);
  const P = (i, j) => { const x = X0 + i * S + (hash(i, j) - 0.5) * 0.8, z = Z0 + j * S + (hash(j, i) - 0.5) * 0.8; return [x, hRock(x, z), z]; };
  const grid = []; for (let j = 0; j <= nz; j++) { const row = []; for (let i = 0; i <= nx; i++) row.push(P(i, j)); grid.push(row); }
  const pos = [], col = [];
  const cTop = new THREE.Color(0xa39b6c), cTop2 = new THREE.Color(0x8f9258), cCliff = new THREE.Color(0xa8988a), cCliff2 = new THREE.Color(0x938476), cLedge = new THREE.Color(0xcfc2a2), cWet = new THREE.Color(0x6e675f);
  const tri = (a, b, c) => {
    const y = (a[1] + b[1] + c[1]) / 3; if (Math.max(a[1], b[1], c[1]) < -3) return;
    pos.push(...a, ...b, ...c);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nxx = uy * vz - uz * vy, nyy = uz * vx - ux * vz, nzz = ux * vy - uy * vx, ny = Math.abs(nyy) / Math.hypot(nxx, nyy, nzz);
    const h = hash(a[0] * 3.1, a[2] * 1.7);
    let k;
    if (y < 0.8) k = cWet.clone();
    else if (Math.abs(y - LEDGE) < 0.05) k = cLedge.clone().lerp(cCliff, h * 0.25);
    else if (ny > 0.8 && y > H - 10) k = cTop.clone().lerp(cTop2, h);
    else k = cCliff.clone().lerp(cCliff2, h);
    for (let n = 0; n < 3; n++) col.push(k.r, k.g, k.b);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
    tri(a, c, b); tri(a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.castShadow = m.receiveShadow = true; return m;
}

// instanced boxes: list of {p, s, r?, c?}
const _d = new THREE.Object3D();
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((o, i) => { setI(m, i, o.p, o.s, o.r || 0); if (o.c != null) m.setColorAt(i, new THREE.Color(o.c)); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); m.userData.list = list;
  m.frustumCulled = false; return m;
}
export function setI(m, i, p, s, r = 0, rx = 0) {
  _d.position.set(p[0], p[1], p[2]); _d.rotation.set(rx, r, 0); _d.scale.set(Math.max(1e-3, s[0]), Math.max(1e-3, s[1]), Math.max(1e-3, s[2]));
  _d.updateMatrix(); m.setMatrixAt(i, _d.matrix);
}

// unit gable prism: base 1 x 1 at y=0..1, ridge along x
export function gableGeo() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g;
}

// gulls circling: returns update(t)
export function gulls(parent, kit, n, rnd, cx = 0, cz = 0) {
  const list = [], M = kit.mat(0xf7f7f2);
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); parent.add(g);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.35), M));
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.6), M), wr = wl.clone();
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr); wl.position.z = 0.8; wr.position.z = -0.8; g.add(pl, pr);
    g.scale.setScalar(1.5);
    list.push({ g, pl, pr, rad: 40 + rnd() * 180, h: 20 + rnd() * 70, a0: rnd() * 6.28, w: (0.12 + rnd() * 0.12) * (rnd() < 0.5 ? 1 : -1), ph: rnd() * 6 });
  }
  return t => list.forEach(b => {
    const a = b.a0 + b.w * t;
    b.g.position.set(cx + Math.sin(a) * b.rad * 1.3, b.h + Math.sin(t * 0.7 + b.ph) * 5, cz + Math.cos(a) * b.rad * 0.6);
    b.g.rotation.y = a + (b.w > 0 ? 0 : Math.PI);
    const f = Math.sin(t * 9 + b.ph) * 0.7; b.pl.rotation.x = f; b.pr.rotation.x = -f;
  });
}
