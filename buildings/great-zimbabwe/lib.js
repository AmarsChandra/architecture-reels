// Great Zimbabwe helpers: arc-length paths, battered dry-stone walls (core + instanced coursed blocks),
// the conical tower, cattle, daga huts and small instancing utilities.
import * as THREE from 'three';

// ---------- layout (metres). Great Enclosure centred at the origin, north = -z.
export const EA = 44, EB = 34;                 // ellipse semi-axes (perimeter ~246 m)
export const WH = 11, WTB = 5.5, WTT = 2.4;    // outer wall height, base / top thickness
export const CH = 0.32, BL = 0.78;             // course height, block length
export const DEMO = [70, 0, 92];               // demo pad (boulders, courses, section)
export const DOME = [-95, 0, 85];              // bare granite dome (exfoliation + fire)
export const HILL = [-150, 0, -250];           // Hill Complex

// ---------- arc-length path over a polyline [[x,z],...]
export function makePath(pts, closed) {
  const P = pts.map(([x, z]) => new THREE.Vector2(x, z));
  if (closed) P.push(P[0].clone());
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const len = cum[cum.length - 1];
  let cx = 0, cz = 0; pts.forEach(([x, z]) => { cx += x; cz += z; }); cx /= pts.length; cz /= pts.length;
  function at(s) {
    s = closed ? ((s % len) + len) % len : Math.min(len, Math.max(0, s));
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const k = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
    const p = P[lo].clone().lerp(P[hi], k), t = P[hi].clone().sub(P[lo]).normalize();
    let n = new THREE.Vector2(t.y, -t.x);                      // right-hand normal
    if (closed) { const out = p.clone().sub(new THREE.Vector2(cx, cz)); if (out.dot(n) < 0) n.negate(); }
    return { x: p.x, z: p.y, tx: t.x, tz: t.y, nx: n.x, nz: n.y };
  }
  return { at, len, closed };
}
export const ellipsePts = (a, b, n = 720, th0 = 0, th1 = Math.PI * 2) => {
  const out = []; for (let i = 0; i < n; i++) { const th = th0 + (th1 - th0) * i / (n - (th1 - th0 >= Math.PI * 2 - 1e-6 ? 0 : 1)); out.push([a * Math.cos(th), b * Math.sin(th)]); } return out;
};
// point on the ellipse at angle th, pushed `off` metres along the outward normal
export function ellAt(th, off = 0, a = EA, b = EB) {
  const x = a * Math.cos(th), z = b * Math.sin(th);
  const nx = Math.cos(th) / a, nz = Math.sin(th) / b, l = Math.hypot(nx, nz);
  return [x + nx / l * off, z + nz / l * off];
}

// ---------- dry-stone wall: dark core (reads as the joints) + instanced granite blocks on both faces + cap.
// opts: {pts, closed, H, tb, tt, ch, bl, seed, side:'both'|'out', capColor}
export function makeWall(parent, opts) {
  const { pts, closed = false, H = WH, tb = WTB, tt = WTT, ch = CH, bl = BL, seed = 1, rng, flip = false } = opts;
  const path = makePath(pts, closed); const r = rng(seed);
  const g = new THREE.Group(); parent.add(g);
  const sgn = flip ? -1 : 1;
  // core geometry
  const N = Math.max(2, Math.ceil(path.len / 1.2)), pos = [];
  const V = (s, side, y) => { const q = path.at(s), half = (y === 0 ? tb : tt) / 2 * side * sgn; return [q.x + q.nx * half, y, q.z + q.nz * half]; };
  for (let i = 0; i < N; i++) {
    const s0 = path.len * i / N, s1 = path.len * (i + 1) / N;
    const o0 = V(s0, 1, 0), o1 = V(s1, 1, 0), O0 = V(s0, 1, H), O1 = V(s1, 1, H);
    const i0 = V(s0, -1, 0), i1 = V(s1, -1, 0), I0 = V(s0, -1, H), I1 = V(s1, -1, H);
    pos.push(...o0, ...O1, ...o1, ...o0, ...O0, ...O1);         // outer
    pos.push(...i0, ...i1, ...I1, ...i0, ...I1, ...I0);         // inner
    pos.push(...O0, ...I1, ...O1, ...O0, ...I0, ...I1);         // top
  }
  if (!closed) for (const [s, d] of [[0, -1], [path.len, 1]]) {
    const o0 = V(s, 1, 0), O0 = V(s, 1, H), i0 = V(s, -1, 0), I0 = V(s, -1, H);
    if (d > 0) pos.push(...o0, ...i0, ...I0, ...o0, ...I0, ...O0); else pos.push(...o0, ...I0, ...i0, ...o0, ...O0, ...I0);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const coreMat = new THREE.MeshStandardMaterial({ color: opts.coreColor ?? 0x5c554c, roughness: 0.95, side: THREE.DoubleSide, flatShading: true });
  const core = new THREE.Mesh(geo, coreMat); core.castShadow = core.receiveShadow = true; g.add(core);
  // blocks, ordered by course so mesh.count reveals the wall course by course
  const list = [], courseStart = [];
  const nC = Math.floor(H / ch), beta = Math.atan2((tb - tt) / 2, H);
  for (let c = 0; c < nC; c++) {
    courseStart.push(list.length);
    const y = (c + 0.5) * ch, half = (tb + (tt - tb) * (y / H)) / 2;
    for (const side of (opts.side === 'out' ? [1] : [1, -1])) {
      const off = (c % 2) * bl * 0.5 + r() * 0.2;
      for (let s = off; s < path.len - 0.2; s += bl) {
        const L = Math.min(bl, path.len - s) * (0.84 + r() * 0.1), q = path.at(s + L / 2);
        const hh = half * side * sgn + 0.06 * side * sgn;
        list.push({ x: q.x + q.nx * hh, y, z: q.z + q.nz * hh, ry: Math.atan2(-q.tz, q.tx), lean: side * sgn, L, h: ch * (0.8 + r() * 0.12), v: r() });
      }
    }
  }
  courseStart.push(list.length);
  const capList = [];
  if (!opts.noCap) for (let s = 0.3; s < path.len - 0.3; s += bl) {
    const q = path.at(s); capList.push({ x: q.x, y: H + ch * 0.4, z: q.z, ry: Math.atan2(-q.tz, q.tx), L: bl * 0.9, w: tt * 0.96, v: r() });
  }
  const bm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bm, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color(), base = new THREE.Color(opts.stone ?? 0xb8b0a2);
  list.forEach((b, i) => {
    d.position.set(b.x, b.y, b.z); d.rotation.set(0, 0, 0); d.rotation.order = 'YXZ'; d.rotation.y = b.ry;
    // local z = left normal (-tz, tx). Path normal n = right-hand (tz,-tx) [flipped for closed if needed] -> tilt so the face leans inward
    d.rotation.x = 0; d.scale.set(b.L, b.h, 0.42); d.updateMatrix();
    blocks.setMatrixAt(i, d.matrix);
    col.copy(base).offsetHSL(0, (b.v - 0.5) * 0.04, (b.v - 0.5) * 0.12); blocks.setColorAt(i, col);
  });
  blocks.count = list.length; blocks.castShadow = true; blocks.receiveShadow = true; g.add(blocks);
  let cap = null;
  if (capList.length) {
    cap = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bm, capList.length);
    capList.forEach((b, i) => { d.position.set(b.x, b.y, b.z); d.rotation.set(0, b.ry, 0); d.scale.set(b.L, ch * 0.8, b.w); d.updateMatrix(); cap.setMatrixAt(i, d.matrix); col.copy(base).offsetHSL(0, 0, (b.v - 0.5) * 0.12); cap.setColorAt(i, col); });
    cap.castShadow = cap.receiveShadow = true; g.add(cap);
  }
  // tilt blocks to follow the batter (shift top courses inward is already done by `half`; add a small lean)
  void beta;
  let curH = H;
  function setHeight(h) {
    h = Math.max(0, Math.min(H, h)); curH = h;
    core.visible = h > 0.01; core.scale.y = Math.max(0.001, h / H);
    // core is scaled; keep the blocks on the true batter by revealing only courses below h
    const c = Math.min(nC, Math.floor(h / ch + 1e-6)); blocks.count = courseStart[c]; blocks.visible = c > 0;
    if (cap) cap.visible = h >= H - 1e-3;
  }
  return { group: g, core, blocks, cap, path, setHeight, H, nC, courseStart, list, get h() { return curH; } };
}

// ---------- conical tower: dark frustum core + instanced ring courses
export function makeTower(parent, { x, z, H = 9.5, r0 = 2.75, r1 = 1.15, ch = 0.3, rng, seed = 5, stone = 0xbdb5a6 }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); const r = rng(seed);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, H, 28, 1), new THREE.MeshStandardMaterial({ color: 0x5c554c, roughness: 0.95, flatShading: true }));
  core.geometry.translate(0, H / 2, 0); core.castShadow = core.receiveShadow = true; g.add(core);
  const list = [], courseStart = [], nC = Math.floor(H / ch);
  for (let c = 0; c < nC; c++) {
    courseStart.push(list.length);
    const y = (c + 0.5) * ch, rr = r0 + (r1 - r0) * y / H + 0.05, n = Math.max(8, Math.floor(2 * Math.PI * rr / 0.62)), a0 = (c % 2) * Math.PI / n;
    for (let k = 0; k < n; k++) { const a = a0 + k * 2 * Math.PI / n; list.push({ x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, ry: -a + Math.PI / 2, L: 2 * Math.PI * rr / n * 0.88, v: r() }); }
  }
  courseStart.push(list.length);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), list.length);
  const d = new THREE.Object3D(), col = new THREE.Color(), base = new THREE.Color(stone);
  list.forEach((b, i) => { d.position.set(b.x, b.y, b.z); d.rotation.set(0, b.ry, 0); d.scale.set(b.L, ch * 0.84, 0.36); d.updateMatrix(); m.setMatrixAt(i, d.matrix); col.copy(base).offsetHSL(0, 0, (b.v - 0.5) * 0.12); m.setColorAt(i, col); });
  m.castShadow = m.receiveShadow = true; g.add(m);
  function setHeight(h) {
    h = Math.max(0, Math.min(H, h)); core.visible = h > 0.01; core.scale.y = Math.max(0.001, h / H);
    const c = Math.min(nC, Math.floor(h / ch + 1e-6)); m.count = courseStart[c]; m.visible = c > 0;
  }
  return { group: g, setHeight, H };
}

// ---------- cattle (Sanga-style, low poly). Returns group with .walk(t)
export function cow(parent, kit, [x, y, z], color = 0x7a4a2c, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [2.1, 1.0, 0.9], color, [0, 0.85, 0]);
  kit.box(g, [0.55, 0.55, 0.5], color, [1.25, 1.35, 0]);
  kit.box(g, [0.5, 0.35, 0.3], color, [0.55, 1.75, 0]);           // hump
  for (const s of [1, -1]) kit.box(g, [0.08, 0.5, 0.08], 0xeee3cc, [1.3, 1.65, 0.28 * s]).rotation.x = 0.5 * s;
  const legs = [];
  for (const [dx, dz] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 0.85, dz); g.add(piv);
    kit.box(piv, [0.18, 0.85, 0.18], color, [0, -0.85, 0]); legs.push(piv);
  }
  g.userData.walk = (t) => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.35));
  return g;
}

// ---------- daga hut: earth cylinder + thatch cone
export function hut(parent, kit, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.1, 2.4, 12), kit.mat(0xb57a4c)); w.position.y = 1.2; w.castShadow = w.receiveShadow = true;
  const r = new THREE.Mesh(new THREE.ConeGeometry(3.9, 2.8, 12), kit.mat(0xcfae66)); r.position.y = 3.8; r.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 1.0), kit.mat(0x3a2a1e)); door.position.set(3.0, 0.75, 0);
  g.add(w, r, door); return g;
}

// instanced boxes: list of {p:[x,y,z], s:[w,h,d], r?:rotY, c?:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, col.set(o.c)); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
