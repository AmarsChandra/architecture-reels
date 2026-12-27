// Heydar Aliyev Center helpers: the wave shell (parametric surface), panels with seams, space frame,
// glass lip wall, small props and an updatable text sprite.
import * as THREE from 'three';

// ---------- layout (metres). Building centre at origin, plaza and city to +z (south), hill top at y = 0.
export const X0 = 98;                    // half length of the shell along x
export const CLIFF_Z = 60, LOW_Y = -16;  // where the original site drops, and the lower city level
const g = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));
const sstep = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const endK = x => sstep((X0 - Math.abs(x)) / 38);
export const heightAt = x => (10 + 40 * g(x, -42, 30) + 26 * g(x, 46, 24)) * endK(x);
const zC = x => -6 + 6 * Math.sin(x * 0.04);
const zF = x => 58 + 10 * Math.sin(x * 0.03 + 0.5);
const bez = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
const SPLIT = 0.72;

// point on the shell. x in [-X0, X0], s in [0, 1] (0 = front edge on the plaza, SPLIT = crest, 1 = lip over the glass wall)
export function shellPoint(x, s, out = new THREE.Vector3()) {
  const e = endK(x), H = heightAt(x), c = zC(x);
  const f = c + (zF(x) - c) * (0.35 + 0.65 * e), b = c - 24 * (0.3 + 0.7 * e);
  let z, y;
  if (s <= SPLIT) {
    const u = s / SPLIT;
    z = bez(f, f - 0.45 * (f - c), c + 0.3 * (f - c), c, u); y = bez(0, 0, H, H, u);
  } else {
    const u = (s - SPLIT) / (1 - SPLIT);
    z = bez(c, c - 0.6 * (c - b), b - 2 * e, b + 3 * e, u); y = bez(H, H, H * 0.95, H * 0.5, u);
  }
  return out.set(x, y + 0.12, -z);          // mirrored: the lip and glass wall face the plaza / city (+z)
}
export const lipPoint = x => shellPoint(x, 1);

// grid of points + smooth normals
export function shellGrid(NX, NS) {
  const P = [];
  for (let i = 0; i <= NX; i++) { const row = []; for (let j = 0; j <= NS; j++) row.push(shellPoint(-X0 + (2 * X0 * i) / NX, j / NS)); P.push(row); }
  const N = P.map((row, i) => row.map((p, j) => {
    const a = P[Math.min(NX, i + 1)][j].clone().sub(P[Math.max(0, i - 1)][j]);
    const b = P[i][Math.min(NS, j + 1)].clone().sub(P[i][Math.max(0, j - 1)]);
    const n = b.clone().cross(a).normalize();
    if (n.lengthSq() < 0.5) n.set(0, 1, 0);
    return n;
  }));
  // outward = mostly up/forward; flip if needed
  let up = 0; N.forEach(r => r.forEach(n => (up += n.y))); if (up < 0) N.forEach(r => r.forEach(n => n.negate()));
  return { P, N, NX, NS };
}

// continuous smooth surface (indexed) offset along the normal
export function surfaceGeo(grid, off = 0) {
  const { P, N, NX, NS } = grid, pos = [], nor = [], idx = [];
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NS; j++) { const p = P[i][j].clone().addScaledVector(N[i][j], off); pos.push(p.x, p.y, p.z); nor.push(N[i][j].x, N[i][j].y, N[i][j].z); }
  const id = (i, j) => i * (NS + 1) + j;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) idx.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  return geo;
}

// separate inset quads (panels) => seams show the darker substrate underneath. Returns {geo, order:[panel keys]}
// filter(i, j) selects panels; panels are ordered by key(i, j) so setDrawRange reveals them in that order.
export function panelGeo(grid, filter, key, inset = 0.07, off = 0.25) {
  const { P, N, NX, NS } = grid, list = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) if (filter(i, j)) list.push({ i, j, k: key(i, j) });
  list.sort((a, b) => a.k - b.k);
  const pos = [], nor = [], col = [];
  const V = (i, j) => P[i][j].clone().addScaledVector(N[i][j], off);
  for (const { i, j } of list) {
    const q = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)], n = [N[i][j], N[i + 1][j], N[i + 1][j + 1], N[i][j + 1]];
    const c = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25);
    const qi = q.map(p => p.clone().lerp(c, inset));
    for (const t of [0, 1, 2, 0, 2, 3]) { pos.push(qi[t].x, qi[t].y, qi[t].z); nor.push(n[t].x, n[t].y, n[t].z); col.push(1, 1, 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return { geo, list };
}

// space frame: outer + inner layer nodes, members between them. Returns {members:[{a,b,y}], nodes:[{p,y}]} sorted by height
export function spaceFrame(NX, NS, d1 = 1.2, d2 = 4.6) {
  const grid = shellGrid(NX, NS), { P, N } = grid;
  const O = (i, j) => P[i][j].clone().addScaledVector(N[i][j], -d1), I = (i, j) => P[i][j].clone().addScaledVector(N[i][j], -d2);
  const members = [], nodes = [];
  const ok = (i, j) => heightAt(P[i][j].x) > 3;
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NS; j++) {
    if (!ok(i, j)) continue;
    const o = O(i, j), n = I(i, j);
    nodes.push({ p: o, y: o.y }, { p: n, y: n.y });
    members.push({ a: o, b: n });
    if (i < NX && ok(i + 1, j)) { members.push({ a: o, b: O(i + 1, j) }, { a: n, b: I(i + 1, j) }, { a: o, b: I(i + 1, j) }); }
    if (j < NS) { members.push({ a: o, b: O(i, j + 1) }, { a: n, b: I(i, j + 1) }, { a: n, b: O(i, j + 1) }); }
  }
  members.forEach(m => (m.y = Math.max(m.a.y, m.b.y)));
  members.sort((a, b) => a.y - b.y); nodes.sort((a, b) => a.y - b.y);
  return { members, nodes };
}

// instanced rods between points
export function rodMesh(parent, list, radius, material) {
  const geo = new THREE.CylinderGeometry(radius, radius, 1, 5); geo.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, material, list.length);
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  list.forEach((r, k) => { const d = r.b.clone().sub(r.a); o.position.copy(r.a); o.quaternion.setFromUnitVectors(up, d.clone().normalize()); o.scale.set(1, d.length(), 1); o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
  m.castShadow = true; m.receiveShadow = false; parent.add(m); return m;
}
export function nodeMesh(parent, list, r, material) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 0), material, list.length);
  const M = new THREE.Matrix4(); list.forEach((n, k) => { M.makeTranslation(n.p.x, n.p.y, n.p.z); m.setMatrixAt(k, M); });
  parent.add(m); return m;
}
export function countBelow(ys, y) { let lo = 0, hi = ys.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] < y) lo = m + 1; else hi = m; } return lo; }

// glass curtain wall under the lip (from ground to the lip edge), with mullions
export function glassWall(parent, kit, NX, material, mullMat) {
  const pos = [], mulls = [];
  for (let i = 0; i < NX; i++) {
    const xa = -X0 + (2 * X0 * i) / NX, xb = -X0 + (2 * X0 * (i + 1)) / NX;
    const A = lipPoint(xa), B = lipPoint(xb);
    if (A.y < 2.5 && B.y < 2.5) continue;
    pos.push(A.x, 0, A.z, B.x, 0, B.z, B.x, B.y, B.z, A.x, 0, A.z, B.x, B.y, B.z, A.x, A.y, A.z);
    if (i % 2 === 0 && A.y > 2.5) mulls.push({ a: new THREE.Vector3(A.x, 0, A.z + 0.2), b: new THREE.Vector3(A.x, A.y, A.z + 0.2) });
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material); parent.add(m);
  const mm = rodMesh(parent, mulls, 0.16, mullMat);
  return { mesh: m, mullions: mm };
}

// updatable text sprite
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const gg = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(worldH * c.width / c.height, worldH, 1); sp.renderOrder = 10; sp.userData.baseScale = sp.scale.clone();
  sp.position.set(x, y, z); parent.add(sp);
  let last = null;
  sp.userData.set = text => {
    if (text === last) return; last = text;
    gg.clearRect(0, 0, c.width, c.height); gg.font = `800 ${px}px "Poppins"`; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.lineJoin = 'round'; gg.lineWidth = 22; gg.strokeStyle = stroke; gg.strokeText(text, c.width / 2, c.height / 2);
    gg.fillStyle = color; gg.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return sp;
}

// dump truck (local +x forward)
export function truck(kit, parent, color = 0xf2b632) {
  const gr = new THREE.Group(); parent.add(gr);
  kit.box(gr, [2.4, 2.4, 2.6], 0xe86a5c, [2.6, 0.7, 0]);
  kit.box(gr, [5, 0.5, 2.8], 0x3a3f47, [-0.6, 0.7, 0]);
  const bed = new THREE.Group(); bed.position.set(-3.1, 1.2, 0); gr.add(bed);
  kit.box(bed, [5, 2.2, 2.8], color, [2.5, 0, 0]);
  const load = kit.box(bed, [4.4, 0.9, 2.3], 0x8a6a4a, [2.5, 2.0, 0]);
  for (const [dx, dz] of [[2.6, 1.3], [2.6, -1.3], [-1.6, 1.3], [-1.6, -1.3]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.6, dz); gr.add(w);
  }
  gr.userData.load = load; gr.userData.bed = bed;
  return gr;
}

// trophy cup
export function trophy(kit, parent) {
  const gr = new THREE.Group(); parent.add(gr);
  const gold = kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.3 });
  const add = (geo, y) => { const m = new THREE.Mesh(geo, gold); m.position.y = y; m.castShadow = true; gr.add(m); return m; };
  add(new THREE.BoxGeometry(4, 1.2, 4), 0.6);
  add(new THREE.CylinderGeometry(0.5, 0.8, 3, 10), 2.7);
  add(new THREE.CylinderGeometry(3, 1.2, 4, 14, 1, true), 6.2).material.side = THREE.DoubleSide;
  for (const s of [-1, 1]) { const h = add(new THREE.TorusGeometry(1.1, 0.25, 6, 12), 6.5); h.position.x = s * 3; }
  return gr;
}

// ---------- follow shots: fn(t,u) -> {pos, look} (camera set after the Director's own move) ----------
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
