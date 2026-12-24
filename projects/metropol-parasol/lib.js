// Metropol Parasol helpers: follow shots / instanced boxes / live label / path helpers (copied from
// centre-pompidou/lib.js), the parasol field (six mushrooms merged into one canopy), the smooth "blob" mesh,
// the waffle-grid segment list, Seville old-town blocks, a Giralda-like bell tower, an excavator, a market
// stall (adapted from markthal/lib.js) and a Medusa mosaic texture.
import * as THREE from 'three';

// ---------------- copied helpers ----------------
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
const _o = new THREE.Object3D();
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}
export function alongPath(pts, d) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = Math.min(Math.max(d, 0), total);
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return pts[i].clone().lerp(pts[i + 1], x / seg[i]); x -= seg[i]; }
  return pts[pts.length - 1].clone();
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);

// ---------------- the parasols ----------------
// six mushrooms: trunk centre (x,z), cap radius R, trunk radius rt, cap underside height yc, crown height H
export const PARA = [
  { x: -52, z: -8, R: 24, rt: 3.4, yc: 17, H: 24 },
  { x: -28, z: 12, R: 22, rt: 3.4, yc: 18, H: 25 },
  { x: -4, z: -10, R: 26, rt: 4.4, yc: 19, H: 27.5 },
  { x: 20, z: 10, R: 24, rt: 4.4, yc: 19, H: 26 },
  { x: 44, z: -8, R: 22, rt: 3.4, yc: 18, H: 25 },
  { x: 63, z: 12, R: 18, rt: 3.0, yc: 16, H: 23 },
];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
// returns [top, bot] of the merged canopy at (x,z); g = per-parasol growth 0..1 (optional)
export function field(x, z, g = null) {
  let top = -1e3, bot = 1e3;
  for (let i = 0; i < PARA.length; i++) {
    const p = PARA[i], k = g ? g[i] : 1;
    if (k <= 0.001) continue;
    const R = p.rt + (p.R - p.rt) * k, H = p.H * Math.min(1, k * 1.6), yc = p.yc * Math.min(1, k * 1.6);
    const d = Math.hypot(x - p.x, (z - p.z) * 1.08);
    const b = d <= p.rt ? 0 : d <= R ? yc * Math.pow((d - p.rt) / Math.max(0.01, R - p.rt), 0.55) : yc + (d - R) * 1.5;
    const tp = H - 5 * Math.pow(d / Math.max(R, 1), 2);
    top = -smin(-top, -tp, 4); bot = smin(bot, b, 4);
  }
  return [top, Math.max(0, bot)];
}
export const BOUNDS = { x0: -80, x1: 84, z0: -40, z1: 40 };

// smooth single-piece "blob" version of the canopy (top + bottom height fields, flat shaded).
// update(g, {cutX, wobble, t}) rebuilds vertex heights and the triangle list.
export function blob(material, step = 1.0) {
  const { x0, x1, z0, z1 } = BOUNDS, nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, N = nx * nz;
  const pos = new Float32Array(N * 2 * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 12);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const cov = new Uint8Array(N);
  function update(g = null, { cutX = -1e9, wobble = 0, t = 0 } = {}) {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const n = j * nx + i, x = x0 + i * step, z = z0 + j * step;
      let [tp, bt] = field(x, z, g);
      const w = wobble ? wobble * Math.sin(t * 9 + x * 0.12) * Math.cos(t * 7 + z * 0.15) * Math.min(1, Math.max(0, bt) / 10) : 0;
      cov[n] = tp > bt ? 1 : 0;
      if (tp <= bt) { tp = bt = (tp + bt) / 2; }
      pos[n * 3] = x; pos[n * 3 + 1] = tp + w; pos[n * 3 + 2] = z;
      pos[(N + n) * 3] = x; pos[(N + n) * 3 + 1] = bt + w; pos[(N + n) * 3 + 2] = z;
    }
    // pull uncovered vertices next to the canopy onto its outline (bisection), so the edge is smooth
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const n = j * nx + i; if (cov[n]) continue;
      let best = -1, bt = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const m = jj * nx + ii; if (!cov[m]) continue;
        const th = pos[m * 3 + 1] - pos[(N + m) * 3 + 1]; if (th > bt) { bt = th; best = m; }
      }
      if (best < 0) continue;
      const ax = pos[n * 3], az = pos[n * 3 + 2], bx = pos[best * 3], bz = pos[best * 3 + 2];
      let lo = 0, hi = 1;                                  // lo = uncovered end, hi = covered end
      for (let it = 0; it < 7; it++) { const m = (lo + hi) / 2, [tp, b2] = field(ax + (bx - ax) * m, az + (bz - az) * m, g); if (tp > b2) hi = m; else lo = m; }
      const x = ax + (bx - ax) * hi, z = az + (bz - az) * hi, [tp, b2] = field(x, z, g), y = (tp + b2) / 2;
      pos[n * 3] = pos[(N + n) * 3] = x; pos[n * 3 + 2] = pos[(N + n) * 3 + 2] = z; pos[n * 3 + 1] = pos[(N + n) * 3 + 1] = y;
    }
    let c = 0;
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
      if (!(cov[a] | cov[b] | cov[d] | cov[e])) continue;
      if (x0 + i * step < cutX) continue;
      idx[c++] = a; idx[c++] = d; idx[c++] = b; idx[c++] = b; idx[c++] = d; idx[c++] = e;                // top (faces up)
      idx[c++] = N + a; idx[c++] = N + b; idx[c++] = N + d; idx[c++] = N + b; idx[c++] = N + e; idx[c++] = N + d; // bottom
    }
    geo.setDrawRange(0, c); geo.attributes.position.needsUpdate = true; geo.index.needsUpdate = true;
  }
  update();
  return { mesh, update };
}

// waffle grid: panels every `g` metres in both directions, each panel segment spans one grid cell.
// returns [{p, s, x, z, dir, top, bot}] (box centre / size)
export function waffleList(g = 1.5, th = 0.22, skip = () => false) {
  const out = [], { x0, x1, z0, z1 } = BOUNDS;
  for (let x = x0; x <= x1; x += g) for (let z = z0; z < z1; z += g) {
    const zm = z + g / 2, [t, b] = field(x, zm);
    if (t - b < 0.3 || skip(x, zm, b, t)) continue;
    out.push({ p: [x, (t + b) / 2, zm], s: [th, t - b, g], x, z: zm, dir: 0, top: t, bot: b });
  }
  for (let z = z0; z <= z1; z += g) for (let x = x0; x < x1; x += g) {
    const xm = x + g / 2, [t, b] = field(xm, z);
    if (t - b < 0.3 || skip(xm, z, b, t)) continue;
    out.push({ p: [xm, (t + b) / 2, z], s: [g, t - b, th], x: xm, z, dir: 1, top: t, bot: b });
  }
  return out;
}

// ---------------- Seville old town ----------------
export function facadeTexture(base = '#f3ede2') {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#3d5a4a'; g.fillRect(18, 16, 28, 34);                     // green shutters
  g.fillStyle = '#2b3138'; g.fillRect(24, 18, 16, 30);                     // window
  g.fillStyle = '#5a4a3a'; g.fillRect(14, 48, 36, 4);                      // balcony rail
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const scaledBox = (w, h, d, rx, ry) => {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; const horiz = f === 2 || f === 3;
    if (horiz) { uv.setXY(i, 0.02, 0.02); continue; }
    const along = f < 2 ? d : w;
    uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(along / rx)), uv.getY(i) * Math.max(1, Math.round(h / ry)));
  }
  return geo;
};
// merge indexed geometries that share position/normal/uv attributes
export function mergeGeos(list) {
  let nv = 0, ni = 0; list.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) {
    P.set(g.attributes.position.array, ov * 3); N.set(g.attributes.normal.array, ov * 3); U.set(g.attributes.uv.array, ov * 2);
    const ix = g.index.array; for (let k = 0; k < ix.length; k++) I[oi + k] = ix[k] + ov;
    ov += g.attributes.position.count; oi += ix.length; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
}
const WALLS = ['#f4efe4', '#f1e3c2', '#ecd298', '#f3dcb0', '#e9c37e', '#f7f4ee', '#efd9a6'];
export function sevilleBlocks(parent, kit, rng, { cells, seed = 1 }) {
  const r = rng(seed), g = new THREE.Group(); parent.add(g);
  const mats = WALLS.map(c => new THREE.MeshStandardMaterial({ map: facadeTexture(c), roughness: 0.9 }));
  const roofs = [], tiles = [], byMat = mats.map(() => []);
  for (const [cx, cz, w, d] of cells) {
    const n = 2 + Math.floor(r() * 2), m = 2 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const bw = w / n, bd = d / m, x = cx - w / 2 + bw * (i + 0.5), z = cz - d / 2 + bd * (j + 0.5);
      const h = 3.6 * (2 + Math.floor(r() * 3.2));
      const geo = scaledBox(bw - 0.3, h, bd - 0.3, 3.2, 3.6); geo.translate(x, h / 2, z);
      byMat[Math.floor(r() * mats.length)].push(geo);
      if (r() < 0.45) tiles.push({ p: [x, h + 0.6, z], s: [bw - 0.1, 1.2, bd - 0.1] });
      else roofs.push({ p: [x, h + 0.4, z], s: [bw - 0.1, 0.8, bd - 0.1] });
    }
  }
  byMat.forEach((list, k) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeos(list), mats[k]); m.castShadow = m.receiveShadow = true; g.add(m); });
  instBoxes(g, kit.mat(0xc4673f, { unique: true }), tiles, true, hipGeo());
  instBoxes(g, kit.mat(0xe9e4da, { unique: true }), roofs);
  return g;
}
function hipGeo() {
  const geo = new THREE.BoxGeometry(1, 1, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.25); p.setZ(i, p.getZ(i) * 0.6); }
  geo.computeVertexNormals(); return geo;
}
export function orangeTree(kit, parent, [x, z], s = 1) {
  const t = kit.tree(parent, [x, 0, z], s);
  const fruit = kit.mat(0xff9a1f);
  for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), fruit); const a = k * 1.3; f.position.set(Math.cos(a) * 1.1, 2.2 + (k % 3) * 0.35, Math.sin(a) * 1.1); t.add(f); }
  return t;
}
// Giralda-like bell tower
export function bellTower(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [14, 62, 14], 0xd9a86c, [0, 0, 0]);
  kit.box(g, [14.6, 1.2, 14.6], 0xf1e6cf, [0, 62, 0]);
  kit.box(g, [11, 10, 11], 0xf1e6cf, [0, 63, 0]);
  kit.box(g, [8, 7, 8], 0xe2c79a, [0, 73, 0]);
  kit.box(g, [5.5, 6, 5.5], 0xf1e6cf, [0, 80, 0]);
  const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7, 8), kit.mat(0x9aa4a0)); c.position.y = 89.5; g.add(c);
  for (let y = 10; y < 60; y += 9) for (const [dx, dz] of [[0, 7.05], [7.05, 0], [0, -7.05], [-7.05, 0]]) kit.box(g, [dz ? 2 : 0.2, 3.2, dz ? 0.2 : 2], 0x6b4a32, [dx, y, dz]);
  // cathedral nave next to it
  kit.box(g, [70, 30, 50], 0xd6b07e, [42, 0, 0]);
  for (let k = 0; k < 7; k++) kit.box(g, [3, 38, 3], 0xc99f6b, [12 + k * 10, 0, 26]);
  return g;
}

// ---------------- excavator (faces +x; arm reaches toward +x) ----------------
export function excavator(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const Y = 0xf2b632, D = 0x2d2f33;
  kit.box(g, [6, 1.2, 1.1], D, [0, 0, 1.6]); kit.box(g, [6, 1.2, 1.1], D, [0, 0, -1.6]);
  const upper = new THREE.Group(); upper.position.y = 1.3; g.add(upper);
  kit.box(upper, [4.6, 1.5, 3.6], Y, [-0.6, 0, 0]);
  kit.box(upper, [1.8, 2.0, 1.6], Y, [0.8, 1.5, 1.0]);
  kit.box(upper, [1.82, 1.2, 1.4], 0x2d3a46, [0.85, 2.0, 1.0]);
  kit.box(upper, [1.4, 1.2, 3.4], 0x555b61, [-2.6, 0.2, 0]);
  const boom = new THREE.Group(); boom.position.set(1.4, 1.3, -0.4); upper.add(boom);
  const bm = kit.box(boom, [5.6, 0.7, 0.6], Y, [2.8, 0, 0], { center: true });
  const stick = new THREE.Group(); stick.position.set(5.6, 0, 0); boom.add(stick);
  kit.box(stick, [0.55, 4.2, 0.5], Y, [0, -2.1, 0], { center: true });
  const bucket = new THREE.Group(); bucket.position.set(0, -4.2, 0); stick.add(bucket);
  kit.box(bucket, [1.3, 1.1, 1.4], D, [0.4, -0.4, 0], { center: true });
  for (let k = -1; k <= 1; k++) kit.box(bucket, [0.2, 0.4, 0.2], 0x8e959c, [1.0, -1.0, k * 0.45], { center: true });
  // pose: dig cycle 0..1
  const pose = k => {
    const a = Math.sin(k * Math.PI * 2);
    boom.rotation.z = 0.35 + 0.35 * a; stick.rotation.z = -0.4 + 0.5 * Math.cos(k * Math.PI * 2); bucket.rotation.z = 0.6 * a;
  };
  pose(0);
  return { g, upper, boom, stick, bucket, pose };
}

// ---------------- market stall (adapted from markthal/lib.js) ----------------
const AWN = [0xe8402f, 0x4f8fd6, 0x6cc3a0, 0xf2c14e, 0xff6b3d, 0x9b7fd1, 0xffffff];
const PRODUCE = [0xff6b3d, 0xe8402f, 0x8fd14f, 0xf2c14e, 0xffa53a, 0x9b4fd1, 0x6faa55];
export function stall(kit, parent, [x, z], n) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [2.4, 1.0, 4.6], 0x9a6b45, [0, 0, 0]);
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), kit.mat(PRODUCE[(n * 3 + k) % PRODUCE.length])); b.position.set(0.5, 1.3, -1.5 + k * 1.5); b.scale.set(1.2, 0.7, 1.4); b.castShadow = true; g.add(b);
  }
  for (const dz of [-2.2, 2.2]) kit.box(g, [0.15, 2.8, 0.15], 0x444444, [-1.1, 0, dz]);
  const aw = kit.box(g, [3.4, 0.14, 5.0], AWN[n % AWN.length], [0.4, 2.6, 0]); aw.rotation.z = -0.32;
  const st = kit.box(g, [3.42, 0.16, 1.0], 0xffffff, [0.4, 2.6, 0]); st.rotation.z = -0.32;
  return g;
}

// ---------------- Medusa mosaic (canvas) ----------------
export function mosaicTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e9dcc2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 16) for (const [x, y] of [[i, 0], [i, 240], [0, i], [240, i]]) { g.fillStyle = ((i / 16) % 2) ? '#7a3b2a' : '#2f4a5a'; g.fillRect(x, y, 16, 16); }
  g.strokeStyle = '#7a3b2a'; g.lineWidth = 6; g.strokeRect(28, 28, 200, 200);
  g.lineWidth = 7; g.strokeStyle = '#4f6b3a';
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40);
    g.quadraticCurveTo(128 + Math.cos(a + 0.4) * 75, 128 + Math.sin(a + 0.4) * 75, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.stroke(); }
  g.fillStyle = '#d9a77e'; g.beginPath(); g.arc(128, 128, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2b2b2b'; g.fillRect(110, 116, 10, 8); g.fillRect(136, 116, 10, 8); g.fillRect(118, 146, 20, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
