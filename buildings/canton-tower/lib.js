// Canton Tower helpers: twisted elliptical lattice (instanced), city blocks, wind streaks, small geometry utils.
import * as THREE from 'three';

export const H = 454;            // height of the top ellipse (main body), metres
export const TIP = 600;          // antenna tip
export const NC = 24, NR = 46;   // columns, rings
export const BASE = [40, 30];    // base ellipse semi-axes (x, z)
export const TOP = [27, 20.25];  // top ellipse semi-axes

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---- the lattice geometry ----
// k: twist 0..1 (top ellipse turns 45 deg and the column ends advance a further 75 deg along it, ~120 deg total wrap)
// sk: top size 0 (same as base: straight box) .. 1 (final smaller top ellipse)
export function basePt(i) { const a = (i / NC) * Math.PI * 2; return new THREE.Vector3(BASE[0] * Math.cos(a), 0, BASE[1] * Math.sin(a)); }
export function topPt(i, k, sk, y = H) {
  const a = (i / NC) * Math.PI * 2 + (75 * Math.PI / 180) * k, r = (Math.PI / 4) * k;
  const A = BASE[0] + (TOP[0] - BASE[0]) * sk, B = BASE[1] + (TOP[1] - BASE[1]) * sk;
  const x = A * Math.cos(a), z = B * Math.sin(a);
  return new THREE.Vector3(x * Math.cos(r) - z * Math.sin(r), y, x * Math.sin(r) + z * Math.cos(r));
}
// 24 points of the cross-section at height y for the final shape
export function section(y, k = 1, sk = 1) {
  const u = y / H, out = [];
  for (let i = 0; i < NC; i++) out.push(basePt(i).lerp(topPt(i, k, sk), u));
  return out;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
function setRod(mesh, idx, A, B, r) {
  _d.copy(B).sub(A); const len = Math.max(1e-3, _d.length());
  _q.setFromUnitVectors(_up, _d.multiplyScalar(1 / len));
  _s.set(r, len, r); _m.compose(A, _q, _s); mesh.setMatrixAt(idx, _m);
}
function rodMesh(parent, n, material, radial = 6) {
  const g = new THREE.CylinderGeometry(1, 1, 1, radial, 1, false); g.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(g, material, n); m.castShadow = true; m.receiveShadow = false;
  m.frustumCulled = false; parent.add(m); return m;
}

export class Lattice {
  constructor(parent, kit) {
    this.g = new THREE.Group(); parent.add(this.g);
    const steel = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.15 });
    this.cols = rodMesh(this.g, NC, steel, 8);
    this.rings = rodMesh(this.g, NR * NC, steel);
    this.diags = rodMesh(this.g, (NR + 1) * NC, steel);
    const white = new THREE.Color(0xf1f3f5);
    for (const m of [this.cols, this.rings, this.diags]) for (let i = 0; i < m.count; i++) m.setColorAt(i, white);
    this.white = white; this.red = new THREE.Color(0xff4a2e);
    this.key = '';
  }
  // p = {k, sk, grow(i)->0..1, rings (0..46 float), diags (0..47 float), red (0..1 for members above mid-height)}
  update(p) {
    const k = p.k ?? 1, sk = p.sk ?? 1, rings = p.rings ?? NR, diags = p.diags ?? NR + 1, red = p.red ?? 0;
    const growKey = p.grow ? Array.from({ length: NC }, (_, i) => p.grow(i).toFixed(3)).join(',') : 'all';
    const key = [k, sk, rings, diags, red].map(v => v.toFixed(4)).join('|') + growKey;
    if (key === this.key) return; this.key = key;
    const B = [], T = [];
    for (let i = 0; i < NC; i++) { B.push(basePt(i)); T.push(topPt(i, k, sk)); }
    const L = j => B.map((b, i) => b.clone().lerp(T[i], j / (NR + 1)));
    const lv = []; for (let j = 0; j <= NR + 1; j++) lv.push(L(j));
    const col = new THREE.Color();
    const tint = u => col.copy(this.white).lerp(this.red, u > 0.55 ? red : 0);
    let n = 0;
    for (let i = 0; i < NC; i++) {
      const g = p.grow ? p.grow(i) : 1;
      // columns drop in from the top: segment from top down to (1-g)
      setRod(this.cols, i, B[i].clone().lerp(T[i], 1 - g), T[i], g > 0.001 ? 1.15 : 0.0001);
      this.cols.setColorAt(i, tint(1));
    }
    n = 0;
    for (let j = 1; j <= NR; j++) for (let i = 0; i < NC; i++, n++) {
      const show = clamp01(rings - (j - 1));
      const A = lv[j][i], C = lv[j][(i + 1) % NC];
      const mid = A.clone().add(C).multiplyScalar(0.5);
      setRod(this.rings, n, mid.clone().lerp(A, show), mid.clone().lerp(C, show), show > 0 ? 0.55 : 0.0001);
      this.rings.setColorAt(n, tint(j / (NR + 1)));
    }
    n = 0;
    for (let j = 0; j <= NR; j++) for (let i = 0; i < NC; i++, n++) {
      const show = clamp01(diags - j);
      const A = lv[j][i], C = lv[j + 1][(i + 1) % NC];
      setRod(this.diags, n, A, A.clone().lerp(C, show), show > 0 ? 0.42 : 0.0001);
      this.diags.setColorAt(n, tint((j + 0.5) / (NR + 1)));
    }
    for (const m of [this.cols, this.rings, this.diags]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
}
const clamp01 = x => Math.max(0, Math.min(1, x));

// glowing guide loop through points (closed)
export function loopMesh(parent, pts, r, material) {
  const m = rodMesh(parent, pts.length, material, 6); m.castShadow = false;
  m.userData.set = (P, show = 1) => {
    const n = P.length, upto = show * n;
    for (let i = 0; i < n; i++) { const s = clamp01(upto - i); setRod(m, i, P[i], P[i].clone().lerp(P[(i + 1) % n], s), s > 0 ? r : 0.0001); }
    m.instanceMatrix.needsUpdate = true;
  };
  m.userData.set(pts); return m;
}
export function ellipsePts(A, B, y, rot = 0, n = 64) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = A * Math.cos(a), z = B * Math.sin(a); out.push(new THREE.Vector3(x * Math.cos(rot) - z * Math.sin(rot), y, x * Math.sin(rot) + z * Math.cos(rot))); }
  return out;
}

// horizontal slab with the outline of `pts` (Vector3 list), thickness th, at height y
export function slab(parent, pts, y, th, material, scale = 1) {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p.x * scale, -p.z * scale)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// city of instanced blocks with window bands: rect [x0,z0,x1,z1], skip(x,z) -> true to leave empty
export function cityBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 60, seed = 1, minH = 20, maxH = 90, pow = 2, skip = () => false, fill = 0.85 }) {
  const r = rng(seed), A = [], Bb = [], W = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > fill) continue;
    const w = cell * (0.45 + r() * 0.3), d = cell * (0.45 + r() * 0.3), h = minH + Math.pow(r(), pow) * (maxH - minH);
    (r() > 0.5 ? A : Bb).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 6; y < h - 3; y += h > 150 ? 14 : 7) W.push({ p: [cx, y, cz], s: [w + 0.3, 2.2, d + 0.3] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xd2d6dc, { unique: true }), A);
  instBoxes(g, kit.mat(0xbcc4ce, { unique: true }), Bb);
  instBoxes(g, kit.mat(0x7f9db8, { unique: true, roughness: 0.35 }), W, false);
  return g;
}

// wind streaks: instanced thin white bars that fly along +x through a box region
export class Wind {
  constructor(parent, n = 260, seed = 4, rng) {
    const r = rng(seed);
    this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false }), n);
    this.m.frustumCulled = false; this.m.renderOrder = 5; parent.add(this.m);
    this.p = Array.from({ length: n }, () => [r(), r(), r(), 0.6 + r() * 0.8]);
    this.d = new THREE.Object3D(); this.m.visible = false;
  }
  // region: {c:[x,y,z], size:[sx,sy,sz], speed, len, thick}
  update(t, on, R) {
    this.m.visible = on; if (!on) return;
    const [cx, cy, cz] = R.c, [sx, sy, sz] = R.size;
    this.p.forEach(([a, b, c, v], i) => {
      const x = cx - sx / 2 + ((a * sx + t * R.speed * v) % sx + sx) % sx;
      this.d.position.set(x, cy - sy / 2 + b * sy + Math.sin(t * 3 + i) * sy * 0.01, cz - sz / 2 + c * sz);
      this.d.scale.set(R.len * v, R.thick, R.thick); this.d.rotation.set(0, R.rot || 0, 0); this.d.updateMatrix();
      this.m.setMatrixAt(i, this.d.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
