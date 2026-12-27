// Pontcysyllte Aqueduct helpers: Dee valley terrain, tapered stone piers, cast-iron trough spans,
// towpath, narrowboat, horse, locks, balance scale, screen-space HUD labels and a QA checker.
import * as THREE from 'three';

// ---------- layout (metres). Aqueduct runs along x, the Dee flows along z. Trough water level WL.
export const WL = 38.0;          // canal water level
export const TB = 36.4;          // trough bottom
export const TT = 38.5;          // top of trough side plates
export const HW = 1.85;          // inner half-width of trough (3.7 m wide)
export const PT = 34.4;          // pier top / springing of the iron arches
export const SPAN = 16;          // ~16 m spans
export const XA = 152;           // abutments at +-XA (19 spans x 16 m = 304 m, ~307 m overall)
export const PIERS = []; for (let k = 1; k <= 18; k++) PIERS.push(-XA + SPAN * k);
export const TOW = { z0: 0.5, z1: 2.15, y: 38.72 };   // towpath deck (cantilevered over the water, +z side)
export const BOATZ = -0.62;      // boat centreline (open side is -z)
export const RIM = 37.0;         // plateau level either side

const PROF = [[-700, 47], [-330, RIM + 1], [-165, RIM], [-150, 36.5], [-135, 31], [-115, 22], [-95, 12], [-75, 5], [-55, 1.2], [-35, 0.5], [0, 0.3], [6, -2], [44, -2], [50, 0.3],
  [75, 1.5], [95, 8], [115, 19], [135, 30], [150, 36.5], [165, RIM], [330, RIM + 1], [700, 47]];
const interp = (P, u) => { if (u <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, ya] = P[i - 1], [b, yb] = P[i]; return ya + (yb - ya) * (u - a) / (b - a); } return P[P.length - 1][1]; };
export function shiftZ(z) { const k = Math.min(1, Math.max(0, (Math.abs(z) - 40) / 90)); return 26 * Math.sin(z / 170) * k; }
export const RIVER = { x0: 6, x1: 44 };
const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const PADS = [[-246, -164, 20, 80], [-240, -168, -66, -16]];
export function H(x, z) {
  const u = x - shiftZ(z);
  let h = interp(PROF, u);
  const canal = Math.abs(u) > 140 && Math.abs(z) < 26;                     // keep the rim flat near the canal
  const nz = canal ? 0 : 0.35 + 0.65 * Math.min(1, Math.max(0, (Math.abs(z) - 14) / 60));
  const away = Math.min(1, Math.max(0, (Math.abs(u - 25) - 30) / 20));     // no bumps on the river flats
  h += away * nz * (Math.sin(x * 0.029 + z * 0.019) * 2.4 + Math.sin(z * 0.043 - x * 0.012) * 1.8 + Math.sin(x * 0.11 + z * 0.093) * 0.7);
  if (u < RIVER.x0 - 1 || u > RIVER.x1 + 1) h = Math.max(h, 0.25 + 0.15 * Math.sin(x * 0.07 + z * 0.05));   // no puddles on the flats
  if (Math.abs(u) > 148) { const k = Math.min(1, Math.max(0, (Math.abs(z) - 12) / 22)); h = RIM + (h - RIM) * k; }   // canal cutting on the rims
  for (const [a, b, c, d] of PADS) {                                                                             // flat work yards
    const w = sm((x - a) / 6) * sm((b - x) / 6) * sm((z - c) / 6) * sm((d - z) / 6); h = h + (RIM - h) * w;
  }
  return h;
}

export function terrain(parent, [w, d], seg, Hf, colorFn, [ox, oz] = [0, 0]) {
  const g = new THREE.PlaneGeometry(w, d, seg[0], seg[1]); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, z = p.getZ(i) + oz; p.setY(i, Hf(x, z)); }
  const ng = g.toNonIndexed(); const q = ng.attributes.position;
  for (let i = 0; i < q.count; i += 3) {
    const ys = [q.getY(i), q.getY(i + 1), q.getY(i + 2)], xs = [q.getX(i), q.getX(i + 1), q.getX(i + 2)], zs = [q.getZ(i), q.getZ(i + 1), q.getZ(i + 2)];
    const slope = (Math.max(...ys) - Math.min(...ys)) / 5;
    colorFn(c, (ys[0] + ys[1] + ys[2]) / 3, slope, (xs[0] + xs[1] + xs[2]) / 3 + ox, (zs[0] + zs[1] + zs[2]) / 3 + oz);
    const hsh = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1; c.multiplyScalar(0.82 + hsh * 0.3);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  ng.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ng.computeVertexNormals();
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.position.set(ox, 0, oz); m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// instanced low-poly trees: pts = [{x,y,z,s,tall}]
export function forest(parent, pts, seed = 1) {
  const trunkG = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5); trunkG.translate(0, 0.8, 0);
  const crownG = new THREE.IcosahedronGeometry(1.3, 0); crownG.translate(0, 2.4, 0);
  const tm = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x6a4e36, roughness: 0.9 }), pts.length);
  const cm = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), pts.length);
  const d = new THREE.Object3D(), col = new THREE.Color(); let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const greens = [0x3f7a35, 0x4f8a3c, 0x5f9a45, 0x2f6a32, 0x6a9a48, 0x557f3a];
  pts.forEach((p, i) => {
    d.position.set(p.x, p.y, p.z); d.rotation.set(0, rnd() * 6.28, 0);
    d.scale.set(p.s * (p.tall ? 0.65 : 1), p.s * (p.tall ? 1.9 : 1), p.s * (p.tall ? 0.65 : 1)); d.updateMatrix();
    tm.setMatrixAt(i, d.matrix); cm.setMatrixAt(i, d.matrix); cm.setColorAt(i, col.set(greens[(rnd() * greens.length) | 0]));
  });
  for (const m of [tm, cm]) { m.castShadow = true; m.receiveShadow = true; parent.add(m); }
  return cm;
}

// sandstone masonry texture: 8 m x 4 m of blocks
export function masonryTexture(seed = 1, base = [176, 150, 118]) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#5e5040'; g.fillRect(0, 0, 512, 256);
  const rows = 8, rh = 256 / rows;
  for (let j = 0; j < rows; j++) {
    let x = -(j % 2) * 40 - r() * 30;
    while (x < 512) {
      const bw = 50 + r() * 60, v = 0.82 + r() * 0.26;
      g.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`;
      g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 2, j * rh + 2, bw - 4, 4);
      x += bw;
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 8, 1 / 4); t.anisotropy = 4;
  return t;
}

// world-space UVs (metres) so the masonry texture keeps its scale on any box
export function worldUV(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = [];
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny > nx && ny > nz) uv.push(p.getX(i), p.getZ(i));
    else if (nx > nz) uv.push(p.getZ(i), p.getY(i));
    else uv.push(p.getX(i), p.getY(i));
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

// tapered box: bottom (wb x db) to top (wt x dt), height h, base at y=0
export function taperGeo(wb, db, wt, dt, h) {
  const g = new THREE.BoxGeometry(1, h, 1); g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setX(i, p.getX(i) * (wb + (wt - wb) * k)); p.setZ(i, p.getZ(i) * (db + (dt - db) * k)); }
  return worldUV(g);
}

// one stone pier from ground y0 up to PT, with a cap
export function pier(kit, parent, x, y0, stoneMat, capCol = 0xa08a6c) {
  const g = new THREE.Group(); g.position.set(x, 0, 0); parent.add(g);
  const h = PT - y0 + 1.5;
  const m = new THREE.Mesh(taperGeo(5.6, 8.2, 3.0, 5.0, h), stoneMat); m.position.y = y0 - 1.5; m.castShadow = m.receiveShadow = true; g.add(m);
  kit.box(g, [3.5, 0.5, 5.4], capCol, [0, PT - 0.5, 0]);
  // string course at the solid/hollow change
  const yk = y0 + (PT - y0) * 0.55, wk = 5.6 + (3.0 - 5.6) * ((yk - y0 + 1.5) / h), dk = 8.2 + (5.0 - 8.2) * ((yk - y0 + 1.5) / h);
  kit.box(g, [wk + 0.3, 0.35, dk + 0.3], capCol, [0, yk, 0]);
  g.userData.h = h; return g;
}

// ---------- cast iron ----------
export const IRON = 0x3d434b, IRON2 = 0x4c535c;
// one span of trough between x0 and x1 (centred on z = 0): plates, flange ribs, edge lips, arch ribs, water
export function troughSpan(kit, parent, x0, x1, waterMat, opts = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = x1 - x0, xc = (x0 + x1) / 2, th = 0.12, hs = TT - TB;
  const ironM = kit.mat(IRON, { roughness: 0.6, metalness: 0.35 }), iron2 = kit.mat(IRON2, { roughness: 0.6, metalness: 0.3 });
  kit.box(g, [L, th, 2 * HW + 2 * th], 0, [xc, TB - th, 0], { material: ironM });
  for (const s of [-1, 1]) {
    kit.box(g, [L, hs, th], 0, [xc, TB - th, s * (HW + th / 2)], { material: ironM });
    kit.box(g, [L, 0.12, 0.34], 0, [xc, TT - 0.02, s * (HW + 0.12)], { material: iron2 });     // top lip
  }
  // external flange ribs every ~1.6 m (instanced)
  const n = Math.round(L / 1.6), fg = new THREE.BoxGeometry(0.14, hs + 0.1, 0.12);
  const fl = new THREE.InstancedMesh(fg, iron2, 2 * n + 2 * n); const d = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { d.position.set(x0 + (i + 0.5) * L / n, TB - th + hs / 2, s * (HW + th + 0.05)); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); fl.setMatrixAt(k++, d.matrix); }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { d.position.set(x0 + (i + 0.5) * L / n, TB - th - 0.08, s * HW * 0.5); d.rotation.set(Math.PI / 2, 0, 0); d.scale.set(1, (2 * HW * 0.5) / (hs + 0.1), 1); d.updateMatrix(); fl.setMatrixAt(k++, d.matrix); }
  fl.castShadow = true; g.add(fl);
  // arch ribs: outer ones as spandrel plates, inner ones as tubes
  if (opts.arches !== false) {
    const rise = TB - th - 0.05 - PT, half = L / 2, R = (half * half + rise * rise) / (2 * rise), cy = TB - th - 0.05 - R;
    const shape = new THREE.Shape(); const N = 14;
    shape.moveTo(-half, PT); shape.lineTo(-half, TB - th); shape.lineTo(half, TB - th); shape.lineTo(half, PT);
    for (let i = N; i >= 0; i--) { const xx = -half + (2 * half) * i / N; shape.lineTo(xx, cy + Math.sqrt(R * R - xx * xx)); }
    const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(sg, ironM); m.position.set(xc, 0, s * (HW + 0.05) - 0.06); m.castShadow = true; g.add(m); }
    const pts = []; for (let i = 0; i <= N; i++) { const xx = -half + (2 * half) * i / N; pts.push(new THREE.Vector3(xc + xx, cy + Math.sqrt(R * R - xx * xx), 0)); }
    const curve = new THREE.CatmullRomCurve3(pts), tg = new THREE.TubeGeometry(curve, 20, 0.14, 6, false);
    for (const z of [-0.6, 0.6]) { const m = new THREE.Mesh(tg, ironM); m.position.z = z; m.castShadow = true; g.add(m); }
    // spandrel posts on the outer plates (detail)
    for (let i = 1; i < 6; i++) { const xx = -half + (2 * half) * i / 6; const yb = cy + Math.sqrt(R * R - xx * xx); for (const s of [-1, 1]) kit.box(g, [0.16, TB - th - yb, 0.1], 0, [xc + xx, yb, s * (HW + 0.13)], { material: iron2 }); }
  }
  const water = kit.box(g, [L, 0.06, 2 * HW], 0, [xc, WL - 0.06, 0], { material: waterMat }); water.castShadow = false;
  g.userData.water = water; return g;
}

// towpath over one span: brackets, deck, railing (posts instanced)
export function towpathSpan(kit, parent, x0, x1, opts = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = x1 - x0, xc = (x0 + x1) / 2, w = TOW.z1 - TOW.z0, zc = (TOW.z0 + TOW.z1) / 2;
  const deck = kit.box(g, [L, 0.2, w], 0x8a7f72, [xc, TOW.y - 0.2, zc]);
  kit.box(g, [L, 0.05, w - 0.1], 0xb7a98f, [xc, TOW.y, zc]);          // gravel surface
  const iron = kit.mat(IRON, { roughness: 0.6, metalness: 0.3 });
  const brackets = [];
  for (let x = x0 + 1; x < x1; x += 2) { const b = kit.box(g, [0.14, 0.5, w * 0.9], 0, [x, TOW.y - 0.7, zc - 0.05], { material: iron }); brackets.push(b); }
  // railing on the outer edge
  const n = Math.round(L / 1.33), pg = new THREE.BoxGeometry(0.07, 1.1, 0.07); pg.translate(0, 0.55, 0);
  const posts = new THREE.InstancedMesh(pg, iron, n); const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { d.position.set(x0 + (i + 0.5) * L / n, TOW.y, TOW.z1 - 0.06); d.updateMatrix(); posts.setMatrixAt(i, d.matrix); }
  posts.castShadow = true; g.add(posts);
  const rails = [kit.box(g, [L, 0.07, 0.07], 0, [xc, TOW.y + 1.06, TOW.z1 - 0.06], { material: iron }), kit.box(g, [L, 0.05, 0.05], 0, [xc, TOW.y + 0.55, TOW.z1 - 0.06], { material: iron })];
  g.userData = { deck, brackets, posts, rails }; return g;
}

// ---------- props ----------
export function narrowboat(kit, parent, { hull = 0x24533f, band = 0xb8332e, cabin = 0x2a5a8a, roof = 0xb8332e, len = 18 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const W = 2.0;
  kit.box(g, [len - 2.4, 1.0, W], hull, [-1.2, -0.55, 0]);
  kit.box(g, [len - 2.4, 0.16, W + 0.04], band, [-1.2, 0.3, 0]);
  // pointed bow
  const s = new THREE.Shape(); s.moveTo(0, -W / 2); s.lineTo(2.4, 0); s.lineTo(0, W / 2); s.lineTo(0, -W / 2);
  const bg = new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: false }); bg.rotateX(-Math.PI / 2); bg.translate(0, -0.55, 0);
  const bow = new THREE.Mesh(bg, kit.mat(hull)); bow.position.x = len / 2 - 2.4; bow.castShadow = true; g.add(bow);
  // cabin with windows
  const cl = len * 0.58, cx = -len * 0.12;
  kit.box(g, [cl, 1.05, W - 0.3], cabin, [cx, 0.45, 0]);
  kit.box(g, [cl + 0.2, 0.1, W - 0.12], roof, [cx, 1.5, 0]);
  for (let i = 0; i < 6; i++) for (const sz of [-1, 1]) kit.box(g, [0.5, 0.4, 0.05], 0xf2e6c0, [cx - cl / 2 + 0.9 + i * (cl - 1.8) / 5, 0.85, sz * (W - 0.3) / 2 + sz * 0.02]);
  // roof clutter: planters, chimney, poles
  kit.box(g, [0.25, 0.5, 0.25], 0x222222, [cx + cl / 2 - 0.6, 1.55, 0]);
  for (let i = 0; i < 3; i++) { kit.box(g, [0.9, 0.3, 0.4], 0x8a5a3a, [cx - cl / 2 + 1.5 + i * 1.6, 1.55, 0]); kit.box(g, [0.8, 0.25, 0.35], [0xe86a5c, 0xf2c14e, 0x9b7fd1][i], [cx - cl / 2 + 1.5 + i * 1.6, 1.85, 0]); }
  // front well deck + stern
  kit.box(g, [2.2, 0.5, W - 0.4], 0x6a4a30, [len / 2 - 3.8, 0.1, 0]);
  const steerer = kit.person(g, [-len / 2 + 1.0, 0.05, 0], 1);
  const tiller = kit.box(g, [1.3, 0.08, 0.08], 0xd8c08c, [-len / 2 + 0.3, 1.0, 0]);
  g.userData = { len, steerer, tiller, bowX: len / 2 };
  return g;
}

export function horse(kit, parent, color = 0x6b4a32) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.0, 0.95, 0.75], color, [0, 1.15, 0]);
  const neck = kit.box(g, [0.55, 1.0, 0.45], color, [1.05, 1.6, 0]); neck.rotation.z = -0.55;
  kit.box(g, [0.75, 0.38, 0.38], color, [1.5, 2.2, 0]);
  kit.box(g, [0.2, 0.7, 0.2], 0x2a1e16, [-1.1, 1.3, 0]).rotation.z = 0.5;
  kit.box(g, [0.5, 0.08, 0.8], 0x8a2a2a, [0.4, 1.95, 0]);   // collar/harness
  const legs = [];
  for (const [x, z] of [[0.8, 0.24], [0.8, -0.24], [-0.75, 0.24], [-0.75, -0.24]]) {
    const piv = new THREE.Group(); piv.position.set(x, 1.15, z); g.add(piv); kit.box(piv, [0.16, 1.15, 0.16], 0x3a2a20, [0, -1.15, 0]); legs.push(piv);
  }
  g.userData.anim = (t, walk = 1) => legs.forEach((l, k) => (l.rotation.z = walk * Math.sin(t * 7 + (k % 2) * Math.PI + (k > 1 ? Math.PI / 2 : 0)) * 0.4));
  return g;
}

export function sheep(kit, parent, [x, y, z], rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [1.1, 0.6, 0.7], 0xf2efe6, [0, 0.4, 0]); kit.box(g, [0.35, 0.35, 0.3], 0x2a2a2a, [0.65, 0.65, 0]);
  return g;
}

// Welsh cottage: stone walls + slate pitched roof
export function cottage(kit, parent, [x, y, z], w, d, h, rot = 0, wall = 0xcfc4b0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h + 2, d], wall, [0, -2, 0]);
  const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.4, 0); s.lineTo(0, d * 0.42); s.lineTo(d / 2 + 0.4, 0); s.lineTo(-d / 2 - 0.4, 0);
  const rg = new THREE.ExtrudeGeometry(s, { depth: w + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.6) / 2); rg.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rg, kit.mat(0x4a5058)); roof.position.y = h; roof.castShadow = true; g.add(roof);
  kit.box(g, [0.7, 1.4, 0.7], 0x8a7a66, [w / 2 - 0.6, h + d * 0.2, 0]);
  kit.box(g, [1.0, 1.9, 0.08], 0x7a3a2a, [0, 0, d / 2 + 0.02]);
  for (const sx of [-w / 3, w / 3]) kit.box(g, [0.9, 0.9, 0.08], 0x2f3540, [sx, h * 0.5, d / 2 + 0.02]);
  return g;
}

// label sprite whose text can change (same look as kit.label)
export function dynLabel(parent, worldH, template) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 160;
  g.font = `800 ${px}px "Poppins"`; const w = Math.ceil(g.measureText(template).width) + 80;
  c.width = w; c.height = px * 1.5;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * w / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone(); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, w, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(text, w / 2, c.height / 2);
    g.fillStyle = '#ffffff'; g.fillText(text, w / 2, c.height / 2); tex.needsUpdate = true;
  };
  s.userData.set(template); return s;
}

// screen-space HUD label manager. add(sprite, t0, t1, yTop (0 = top of frame), frac = height share, x = -1..1)
export function hud(camera) {
  const items = [];
  const f = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();
  return {
    add(spr, t0, t1, yTop, frac = 0.08, x = 0) { spr.visible = false; items.push({ spr, t0, t1, yTop, frac, x }); return spr; },
    items,
    place(t, pop) {
      camera.updateMatrixWorld(); camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1); right.setFromMatrixColumn(camera.matrixWorld, 0);
      const dist = 1.0, half = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      for (const h of items) {
        const on = t >= h.t0 && t < h.t1; h.spr.visible = on; if (!on) continue;
        const s = h.spr, ar = s.userData.baseScale.x / s.userData.baseScale.y;
        const hh = 2 * half * h.frac * pop(t, h.t0);
        s.scale.set(hh * ar, hh, 1);
        s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, (1 - 2 * h.yTop) * half).addScaledVector(right, h.x * half);
        s.visible = hh > 1e-4;
      }
    },
  };
}

// QA helper: warns about overlays in the caption band (42-58% of height) and camera inside water/structures
export function qaCheck(scene, camera, inside) {
  const last = {}, v = new THREE.Vector3();
  const warn = (k, t, msg) => { if (last[k] === undefined || t - last[k] > 0.5) { last[k] = t; console.error(`QA ${msg} @${t.toFixed(2)}`); } };
  return t => {
    const p = camera.position;
    const why = inside(p); if (why) warn('inside', t, `camera ${why} ${p.toArray().map(a => a.toFixed(1))}`);
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const p0 = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld), c = o.center;
      let minY = 9, maxY = -9, minX = 9, maxX = -9;
      for (const [sx, sy] of [[-c.x, -c.y], [1 - c.x, -c.y], [-c.x, 1 - c.y], [1 - c.x, 1 - c.y]]) {
        v.copy(p0).addScaledVector(right, sx * ws.x).addScaledVector(up, sy * ws.y).project(camera);
        if (v.z > 1) return; minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      if (maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return;
      const top = (1 - maxY) / 2, bot = (1 - minY) / 2;
      if (bot > 0.42 && top < 0.58) warn('band' + o.id, t, `label in caption band "${o.userData.txt || o.id}" ${top.toFixed(2)}-${bot.toFixed(2)}`);
    });
  };
}

// screen bbox (fractions, 0 = top/left) of an object, for QA of Gus in the last shot
export function screenBox(obj, camera) {
  const b = new THREE.Box3().setFromObject(obj, true), v = new THREE.Vector3();
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
  return { left: (x0 + 1) / 2, right: (x1 + 1) / 2, top: (1 - y1) / 2, bottom: (1 - y0) / 2 };
}
