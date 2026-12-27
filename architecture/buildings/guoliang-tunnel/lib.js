// Guoliang Tunnel helpers: coloured merged boxes, people/props, follow shots, caption-band guard.
// 1 unit = 1 m. Cliff face faces +Z; valley floor at y = 0.
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const GREEN = [0x7a9a4e, 0x6b8f45, 0x8aa65a, 0x5f8240].map(h => new THREE.Color(h));

// Non-indexed box geometry with a vertex colour (top faces can take their own colour).
const _c = new THREE.Color(), _t = new THREE.Color();
export function cbox(x0, x1, y0, y1, z0, z1, col, top = null) {
  const g = new THREE.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)).toNonIndexed();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const n = g.attributes.normal, cols = new Float32Array(n.count * 3);
  _c.set(col); if (top != null) _t.set(top);
  for (let i = 0; i < n.count; i++) { const c = top != null && n.getY(i) > 0.7 ? _t : _c; cols.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.deleteAttribute('uv');
  return g;
}
export const vcMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });

// Instanced low-poly forest: list of [x,y,z,scale]
export function forest(parent, list) {
  const n = list.length;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.9 }), n);
  const crownGeo = new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.4, 0); crownGeo.scale(1, 1.25, 1);
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5f9a48, 0x6faa55, 0x4e8740, 0x7bb35d, 0x3f7a3a];
  list.forEach(([x, y, z, s, j], k) => { const i = j ?? k;
    E.set(0, (i * 2.399) % (Math.PI * 2), 0); Q.setFromEuler(E); S.set(s, s, s); P.set(x, y - 0.2, z);
    M.compose(P, Q, S); trunk.setMatrixAt(k, M); crown.setMatrixAt(k, M);
    crown.setColorAt(k, c.setHex(TONES[i % TONES.length]));
  });
  [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { trunk, crown };
}

// Instanced bushes clinging to rock: list of [x,y,z,r]
export function bushes(parent, list) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), list.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  list.forEach(([x, y, z, r, j], k) => { const i = j ?? k;
    E.set(i * 0.7, i * 1.3, 0); Q.setFromEuler(E); S.set(r, r * 0.75, r); P.set(x, y, z);
    M.compose(P, Q, S); m.setMatrixAt(k, M); m.setColorAt(k, c.copy(GREEN[i % 4]));
  });
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// Split an instanced list into spatial tiles (one InstancedMesh each) so off-camera tiles are frustum-culled
// in both the main and the shadow pass. Each item keeps its original index, so the look is unchanged.
export function tiled(fn, parent, list, tile = 160) {
  const b = new Map();
  list.forEach((it, i) => { const k = Math.floor(it[0] / tile) + ',' + Math.floor(it[2] / tile); if (!b.has(k)) b.set(k, []); b.get(k).push([it[0], it[1], it[2], it[3], i]); });
  return [...b.values()].map(l => fn(parent, l));
}

// Merge geometries into one mesh per x-chunk (frustum culling works per chunk).
export function mergeChunks(parent, geos, mat, chunk = 140, { cast = true, recv = true } = {}) {
  const b = new Map();
  geos.forEach(g => { g.computeBoundingBox(); const bb = g.boundingBox, k = Math.floor((bb.min.x + bb.max.x) / 2 / chunk); if (!b.has(k)) b.set(k, []); b.get(k).push(g); });
  return [...b.values()].map(l => { const m = new THREE.Mesh(mergeGeometries(l), mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; });
}

// Exterior surface of a set of touching axis-aligned boxes {x0,x1,y0,y1,z0,z1,col,top}:
// faces covered by an opposite coplanar face of another box are removed (or clipped to the uncovered part),
// optional drop of faces on the ground (y = 0, facing down) and of back faces at z <= backZ (hidden in the massif),
// then coplanar +Z / +Y strips with the same extent are merged along x when their colours match.
// The union stays closed towards the light, so shadows are unchanged. Returns non-indexed geometries per x-chunk.
export function boxShell(boxes, { ground = true, backZ = -Infinity, chunk = 140, tol = 0.05 } = {}) {
  const E = 1e-4, faces = new Map();
  const key = (a, p) => a + '|' + Math.round(p * 1000);
  boxes.forEach(bx => {
    const lo = [bx.x0, bx.y0, bx.z0], hi = [bx.x1, bx.y1, bx.z1];
    const ca = new THREE.Color(bx.col), ct = bx.top != null ? new THREE.Color(bx.top) : ca;
    for (let a = 0; a < 3; a++) {
      const [ua, va] = a === 0 ? [1, 2] : a === 1 ? [0, 2] : [0, 1];
      for (const s of [-1, 1]) {
        const p = s > 0 ? hi[a] : lo[a];
        if (ground && a === 1 && s < 0 && Math.abs(p) < E) continue;
        if (a === 2 && s < 0 && p <= backZ + E) continue;
        const k = key(a, p); if (!faces.has(k)) faces.set(k, []);
        faces.get(k).push({ a, s, p, ua, va, r: [lo[ua], hi[ua], lo[va], hi[va]], c: a === 1 && s > 0 ? ct : ca });
      }
    }
  });
  const sub = (r, c) => {
    if (c[0] >= r[1] - E || c[1] <= r[0] + E || c[2] >= r[3] - E || c[3] <= r[2] + E) return [r];
    const out = [], u0 = Math.max(r[0], c[0]), u1 = Math.min(r[1], c[1]);
    if (c[0] > r[0] + E) out.push([r[0], c[0], r[2], r[3]]);
    if (c[1] < r[1] - E) out.push([c[1], r[1], r[2], r[3]]);
    if (c[2] > r[2] + E) out.push([u0, u1, r[2], c[2]]);
    if (c[3] < r[3] - E) out.push([u0, u1, c[3], r[3]]);
    return out;
  };
  const kept = [];
  for (const list of faces.values()) {
    const pos = list.filter(f => f.s > 0), neg = list.filter(f => f.s < 0);
    for (const [A, B] of [[pos, neg], [neg, pos]]) for (const f of A) {
      let rs = [f.r];
      for (const g of B) { if (g.r[0] >= f.r[1] - E || g.r[1] <= f.r[0] + E || g.r[2] >= f.r[3] - E || g.r[3] <= f.r[2] + E) continue; rs = rs.flatMap(r => sub(r, g.r)); if (!rs.length) break; }
      rs.forEach(r => kept.push({ ...f, r, cL: f.c, cR: f.c }));
    }
  }
  // merge +Z and +Y faces along x (u axis) when extents in v and colours match
  const near = (a, b) => Math.abs(a.r - b.r) < tol && Math.abs(a.g - b.g) < tol && Math.abs(a.b - b.b) < tol;
  const groups = new Map(), out = [];
  kept.forEach(f => { if (f.s > 0 && f.a !== 0) { const k = f.a + '|' + Math.round(f.p * 1000) + '|' + Math.round(f.r[2] * 1000) + '|' + Math.round(f.r[3] * 1000); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); } else out.push(f); });
  for (const g of groups.values()) {
    g.sort((a, b) => a.r[0] - b.r[0]);
    let cur = null;
    for (const f of g) {
      if (cur && Math.abs(f.r[0] - cur.r[1]) < E && near(f.c, cur.c0) && Math.floor(f.r[0] / chunk) === Math.floor(cur.r[0] / chunk)) { cur.r = [cur.r[0], f.r[1], cur.r[2], cur.r[3]]; cur.cR = f.c; }
      else { if (cur) out.push(cur); cur = { ...f, r: [...f.r], c0: f.c }; }
    }
    if (cur) out.push(cur);
  }
  // build geometry per x-chunk
  const chunks = new Map(), sg = [1, -1, 1];
  out.forEach(f => {
    const xm = f.a === 0 ? f.p : (f.r[0] + f.r[1]) / 2, k = Math.floor(xm / chunk);
    if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(f);
  });
  return [...chunks.values()].map(list => {
    const P = new Float32Array(list.length * 18), N = new Float32Array(list.length * 18), C = new Float32Array(list.length * 18);
    list.forEach((f, i) => {
      const pt = (u, v) => { const q = [0, 0, 0]; q[f.a] = f.p; q[f.ua] = u; q[f.va] = v; return q; };
      const [u0, u1, v0, v1] = f.r, P00 = pt(u0, v0), P10 = pt(u1, v0), P11 = pt(u1, v1), P01 = pt(u0, v1);
      const cl = f.cL, cr = f.cR, C00 = cl, C10 = f.a === 0 ? cl : cr, C11 = C10, C01 = cl;
      const tri = f.s * sg[f.a] > 0 ? [[P00, C00], [P10, C10], [P11, C11], [P00, C00], [P11, C11], [P01, C01]] : [[P00, C00], [P11, C11], [P10, C10], [P00, C00], [P01, C01], [P11, C11]];
      const n = [0, 0, 0]; n[f.a] = f.s;
      tri.forEach(([q, c], j) => { P.set(q, i * 18 + j * 3); N.set(n, i * 18 + j * 3); C.set([c.r, c.g, c.b], i * 18 + j * 3); });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeBoundingSphere(); g.userData.faces = list.length; return g;
  });
}

// Bake a group of static kit meshes (default kit.mat materials) into one vertex-coloured mesh.
export function bakeMerge(group, parent, { cast = true, recv = true, roughness = 0.88 } = {}) {
  group.updateMatrixWorld(true); const geos = [];
  group.traverse(m => {
    if (!m.isMesh) return;
    let g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const c = m.material.color, n = g.attributes.position.count, C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); geos.push(g);
  });
  const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness }));
  mesh.castShadow = cast; mesh.receiveShadow = recv; parent.add(mesh); return mesh;
}

// Follow shots: fn(t, u) -> {pos, look}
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

// Keep overlay sprites (labels, bubbles) out of the caption band (42-58 % of frame height, plus a small margin).
export function withBandGuard(dir, scene, lo = 0.39, hi = 0.61) {
  const base = dir.apply.bind(dir), cam = dir.cam, moved = new Map();
  const v = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    for (const [o, st] of moved) if (o.position.equals(st.shifted)) o.position.copy(st.orig);
    moved.clear();
    const i = base(t);
    cam.updateMatrixWorld(); up.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(cam.position); const d = v.dot(f); if (d <= cam.near) return;
      const half = d * tanH, y = v.dot(up), h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y;
      const bot = y - o.center.y * h, top = bot + h;              // world units in camera plane
      const toFrac = yy => (1 - yy / half) / 2;                     // 0 = top of frame, 1 = bottom
      const fTop = toFrac(top), fBot = toFrac(bot);
      if (fBot < lo || fTop > hi) return;                           // clear of the band
      const upGap = fBot - lo, downGap = hi - fTop;                 // fraction to move up / down
      const dy = (upGap <= downGap ? upGap : -downGap) * 2 * half;  // world units (+ = up)
      const st = { orig: o.position.clone() };
      const off = up.clone().multiplyScalar(dy);
      if (o.parent && o.parent !== scene) { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); o.position.copy(wp.clone().add(off).applyMatrix4(pinv)); }
      else o.position.add(off);
      st.shifted = o.position.clone(); moved.set(o, st); o.updateMatrixWorld();
    });
    return i;
  };
  return dir;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}


// Villager with a hammer. g.userData.swing(t, on)
export function worker(kit, parent, [x, y, z], rotY = 0, phase = 0) {
  const g = new THREE.Group(); kit.person(g, [0, 0, 0]);
  const arm = new THREE.Group(); arm.position.set(0, 1.25, 0.28); g.add(arm);
  kit.box(arm, [0.85, 0.07, 0.07], 0x7a5a3a, [0.42, 0, 0], { center: true });
  kit.box(arm, [0.16, 0.34, 0.16], 0x4a4f55, [0.86, 0, 0], { center: true });
  g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  g.userData.swing = (t, on = true) => { arm.rotation.z = on ? 0.2 + 1.0 * Math.abs(Math.sin(t * 5.5 + phase)) : -0.9; };
  return g;
}
// Plain flat-bed truck along +X (no branding)
export function truck(kit, parent, color = 0x4f8fd6) {
  const g = new THREE.Group();
  kit.box(g, [2.0, 2.0, 2.2], color, [1.9, 0.5, 0]);
  kit.box(g, [2.02, 0.7, 2.22], 0x2d3a46, [1.9, 1.6, 0]);
  kit.box(g, [4.0, 0.5, 2.3], 0x6b5a48, [-1.1, 0.6, 0]);
  kit.box(g, [3.6, 0.9, 2.0], 0x9c8a6a, [-1.1, 1.1, 0]);
  for (const dx of [-2.3, 1.9]) for (const dz of [1.05, -1.05]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.45, dz); g.add(w);
  }
  parent.add(g); return g;
}
// Minibus along +X
export function bus(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [8, 2.4, 2.3], color, [0, 0.45, 0]);
  kit.box(g, [8.05, 0.75, 2.35], 0x2d3a46, [0, 1.7, 0]);
  for (const dx of [-2.6, 2.6]) for (const dz of [1.1, -1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.45, dz); g.add(w);
  }
  parent.add(g); return g;
}
// Goat along +X
export function goat(kit, parent, color = 0xf1ece2) {
  const g = new THREE.Group();
  kit.box(g, [1.1, 0.55, 0.45], color, [0, 0.55, 0]);
  kit.box(g, [0.35, 0.4, 0.3], color, [0.62, 0.95, 0]);
  kit.box(g, [0.06, 0.3, 0.06], 0x5a4a3a, [0.6, 1.25, 0.08]); kit.box(g, [0.06, 0.3, 0.06], 0x5a4a3a, [0.6, 1.25, -0.08]);
  const legs = [];
  for (const [dx, dz] of [[0.4, 0.15], [0.4, -0.15], [-0.4, 0.15], [-0.4, -0.15]]) legs.push(kit.box(g, [0.1, 0.55, 0.1], 0x5a4a3a, [dx, 0, dz]));
  g.userData.legs = legs; parent.add(g); return g;
}
// Wheelbarrow along +X (handles at -X)
export function barrow(kit, parent) {
  const g = new THREE.Group();
  const tub = kit.box(g, [1.2, 0.5, 0.8], 0x6f7a84, [0.2, 0.45, 0]);
  kit.box(g, [1.0, 0.25, 0.6], 0x8a7a6a, [0.2, 0.95, 0]);
  kit.box(g, [1.1, 0.06, 0.06], 0x7a5a3a, [-0.75, 0.7, 0.3]); kit.box(g, [1.1, 0.06, 0.06], 0x7a5a3a, [-0.75, 0.7, -0.3]);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(0.85, 0.28, 0); g.add(w);
  parent.add(g); return g;
}
