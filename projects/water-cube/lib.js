// Water Cube helpers: the irregular bubble tiling, the pillow skin (per-cell scalable merged mesh),
// instanced steel segments, and a compact low-poly Bird's Nest for context.
import * as THREE from 'three';

export const A = 88.5, HT = 31;            // half footprint (177 m square), height (m)
export const DW = 3.6, DR = 7.2;           // wall / roof cavity depth (m)

// deterministic hash -> [0,1)
const hash = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Irregular polygon tiling of a W x H rectangle: jittered, rotated hex lattice (shared vertices).
// Returns {verts:[[u,v]], cells:[{vi:[...], c:[u,v]}], edges:[[a,b]]}
export function bubbleTiling(W, H, s, seed, ang = 0.33, jit = 0.34) {
  const ca = Math.cos(ang), sa = Math.sin(ang), dx = Math.sqrt(3) * s, dy = 1.5 * s;
  const vmap = new Map(), verts = [], cells = [], emap = new Map(), edges = [];
  const R = Math.hypot(W, H) * 0.6 + 2 * s, cx0 = W / 2, cy0 = H / 2;
  const vid = (x, y) => {
    const k = Math.round(x * 100) + ',' + Math.round(y * 100);
    if (vmap.has(k)) return vmap.get(k);
    const kx = Math.round(x * 10), ky = Math.round(y * 10);
    const jx = (hash(kx, ky, seed) - 0.5) * 2 * jit * s, jy = (hash(ky, kx, seed + 7) - 0.5) * 2 * jit * s;
    let u = cx0 + (x + jx) * ca - (y + jy) * sa, v = cy0 + (x + jx) * sa + (y + jy) * ca;
    u = Math.min(W, Math.max(0, u)); v = Math.min(H, Math.max(0, v));
    verts.push([u, v]); vmap.set(k, verts.length - 1); return verts.length - 1;
  };
  for (let j = -Math.ceil(R / dy); j <= Math.ceil(R / dy); j++) for (let i = -Math.ceil(R / dx); i <= Math.ceil(R / dx); i++) {
    const hx = i * dx + (j & 1) * dx / 2, hy = j * dy;
    const u = cx0 + hx * ca - hy * sa, v = cy0 + hx * sa + hy * ca;
    if (u < -s * 0.2 || u > W + s * 0.2 || v < -s * 0.2 || v > H + s * 0.2) continue;
    const vi = [];
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; vi.push(vid(hx + s * Math.cos(a), hy + s * Math.sin(a))); }
    const c = vi.reduce((p, q) => [p[0] + verts[q][0] / 6, p[1] + verts[q][1] / 6], [0, 0]);
    // drop slivers that collapsed onto the border
    let area = 0; for (let k = 0; k < 6; k++) { const p = verts[vi[k]], q = verts[vi[(k + 1) % 6]]; area += p[0] * q[1] - q[0] * p[1]; }
    if (Math.abs(area) / 2 < s * s * 0.25) continue;
    cells.push({ vi, c });
    for (let k = 0; k < 6; k++) {
      const a = vi[k], b = vi[(k + 1) % 6]; if (a === b) continue;
      const key = a < b ? a + '_' + b : b + '_' + a; if (!emap.has(key)) { emap.set(key, 1); edges.push([a, b]); }
    }
  }
  return { verts, cells, edges };
}

// Faces of the box. map(u,v,inner) -> Vector3; N = outward normal
export function boxFaces() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const wall = (name, N, along) => ({
    name, N, W: 2 * A, H: HT,
    map(u, v, inner = false) {
      const d = inner ? DW : 0, w = 2 * (A - d), h = inner ? HT - DR : HT;
      const s = -A + d + u * w / (2 * A), y = v * h / HT;
      const off = A - d;
      return along === 'x' ? V(s * (N.z > 0 ? 1 : -1), y, off * N.z) : V(off * N.x, y, s * (N.x > 0 ? -1 : 1));
    },
  });
  return [
    wall('south', V(0, 0, 1), 'x'), wall('north', V(0, 0, -1), 'x'),
    wall('east', V(1, 0, 0), 'z'), wall('west', V(-1, 0, 0), 'z'),
    { name: 'roof', N: V(0, 1, 0), W: 2 * A, H: 2 * A,
      map(u, v, inner = false) { const d = inner ? DW : 0; const k = (A - d) / A; return V((u - A) * k, inner ? HT - DR : HT, (v - A) * k); } },
  ];
}

// Pillow skin: one merged, flat-shaded mesh; each cell is a 6-triangle fan with an apex bulged along `bulgeDir`.
// Returns {mesh, cells:[{center:Vector3, face, i}], setScale(i,k)}, call commit() after changes.
export function pillowSkin(THREE, parent, faceCells, material, bulge) {
  const pos = [], cells = [];
  for (const fc of faceCells) {
    for (const c of fc.cells) {
      const pts = c.pts, n = pts.length;
      const ctr = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
      const apex = ctr.clone().addScaledVector(fc.dir, bulge * c.r);
      const start = pos.length / 3;
      for (let k = 0; k < n; k++) { const p = pts[k], q = pts[(k + 1) % n]; pos.push(apex.x, apex.y, apex.z, p.x, p.y, p.z, q.x, q.y, q.z); }
      cells.push({ center: ctr, start, count: n * 3, face: fc.name, k: 1, u: c.u, v: c.v });
    }
  }
  const geo = new THREE.BufferGeometry();
  const base = new Float32Array(pos), arr = new Float32Array(pos);
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  parent.add(mesh);
  let dirty = false;
  return {
    mesh, cells,
    setScale(i, k) {
      const c = cells[i]; k = Math.max(0, k); if (Math.abs(c.k - k) < 1e-4) return; c.k = k; dirty = true;
      for (let q = c.start; q < c.start + c.count; q++) for (let a = 0; a < 3; a++) {
        const o = q * 3 + a, cc = a === 0 ? c.center.x : a === 1 ? c.center.y : c.center.z;
        arr[o] = cc + (base[o] - cc) * k;
      }
    },
    commit() { if (dirty) { geo.attributes.position.needsUpdate = true; dirty = false; } },
  };
}

// instanced segments (cylinders) [{a,b,r}] ; returns InstancedMesh with .count control
const _o = new THREE.Object3D(), _y = new THREE.Vector3(0, 1, 0);
export function instRods(THREE, parent, material, segs, radius, cast = false, sides = 5) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, sides); geo.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, segs.length));
  segs.forEach((s, i) => {
    const d = s.b.clone().sub(s.a), len = d.length();
    _o.position.copy(s.a); _o.quaternion.setFromUnitVectors(_y, d.normalize()); _o.scale.set(s.r ?? radius, len, s.r ?? radius); _o.updateMatrix();
    m.setMatrixAt(i, _o.matrix);
  });
  m.count = segs.length; m.castShadow = cast; m.receiveShadow = false; m.frustumCulled = false; parent.add(m); return m;
}
export function instPoints(THREE, parent, material, pts, geo, cast = false) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, pts.length));
  pts.forEach((p, i) => { _o.position.copy(p); _o.quaternion.identity(); _o.scale.setScalar(p.s ?? 1); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = pts.length; m.castShadow = cast; m.frustumCulled = false; parent.add(m); return m;
}

// ---------- compact Bird's Nest (saddle ellipse with crossing steel) ----------
export function birdsNest(THREE, kit, parent, [cx, cz], rng) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); parent.add(g);
  const a = 150, b = 128, rim = th => 52 - 10 * Math.cos(2 * th);
  const P = (th, s) => {   // s 0..1 facade, 1..2 roof toward the opening
    const c = Math.cos(th), sn = Math.sin(th);
    if (s <= 1) { const r = 0.9 + 0.1 * Math.sin(s * Math.PI / 2); return new THREE.Vector3(a * r * c, rim(th) * s, b * r * sn); }
    const u = s - 1, k = 1 - 0.42 * u; return new THREE.Vector3(a * k * c, rim(th) - 3 * u, b * k * sn);
  };
  const segs = [], ds = 1 / 6;
  for (let k = 0; k < 28; k++) for (const d of [1, -1]) {
    const th0 = (k / 28) * Math.PI * 2;
    for (let s = 0; s < 2 - 1e-6; s += ds) segs.push({ a: P(th0 + 0.6 * d * s, s), b: P(th0 + 0.6 * d * (s + ds), s + ds), r: 1.4 });
  }
  for (let n = 0; n < 90; n++) {
    let th = rng() * Math.PI * 2, s = rng() * 1.7; const sl = (rng() - 0.5) * 2.2;
    for (let q = 0; q < 3 && s < 1.95; q++) { const s1 = Math.min(1.98, s + ds); segs.push({ a: P(th, s), b: P(th + sl * ds, s1), r: 0.9 }); th += sl * ds; s = s1; }
  }
  for (let k = 0; k < 64; k++) { const t0 = k / 64 * Math.PI * 2, t1 = (k + 1) / 64 * Math.PI * 2; segs.push({ a: P(t0, 1), b: P(t1, 1), r: 1.6 }); segs.push({ a: P(t0, 2), b: P(t1, 2), r: 1.2 }); }
  const steel = kit.mat(0xa3a9b0, { roughness: 0.55, metalness: 0.3 });
  instRods(THREE, g, steel, segs, 1, true, 6);
  // the concrete bowl (red seats) + pitch
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.62, 1, 40, 1, true), kit.mat(0xb8453a, { unique: true }));
  bowl.material.side = THREE.DoubleSide; bowl.scale.set(a * 0.86, 40, b * 0.86); bowl.position.y = 20; bowl.receiveShadow = true; g.add(bowl);
  const pitch = new THREE.Mesh(new THREE.CircleGeometry(1, 40), kit.mat(0x6fae55)); pitch.rotation.x = -Math.PI / 2; pitch.scale.set(a * 0.53, b * 0.53, 1); pitch.position.y = 0.3; g.add(pitch);
  const roofIn = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.6, 1, 48, 1, true), kit.mat(0xe9e6df, { unique: true }));
  roofIn.material.side = THREE.DoubleSide; roofIn.scale.set(a, 4, b); roofIn.position.y = 44; g.add(roofIn);
  return { group: g, a, b, h: 60 };
}
