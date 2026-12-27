// Eiffel Tower helpers: follow shots + instanced boxes + Paris filler + live labels (adapted from louvre-pyramid/lib.js),
// a parametric lattice tower whose bars are re-posed every frame (morph straight->curved legs, grow, leg error, heat stretch),
// horse carts and a small creeper crane.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function mansardGeo(top = 0.42, taperX = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * top); if (taperX) p.setX(i, p.getX(i) * taperX); }
  g.computeVertexNormals(); return g;
}
// Haussmann-ish filler: cream blocks with slate mansards + chimneys, skipping cells where skip(x,z) is true
export function parisBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], R = [], C = [], Wn = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.9) continue;
    const w = cell * (0.72 + r() * 0.12), d = cell * (0.72 + r() * 0.12), h = 15 + r() * 7;
    A.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    R.push({ p: [cx, h, cz], s: [w, 4.5, d] });
    for (let k = 0; k < 3; k++) C.push({ p: [cx - w / 3 + r() * w * 0.66, h + 4.5, cz - d / 3 + r() * d * 0.66], s: [1.2, 2.2, 0.8] });
    for (let y = 4; y < h - 2; y += 3.3) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.3, d * 0.82] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe9dcc2, { unique: true }), A);
  instBoxes(g, kit.mat(0x6a7584, { unique: true }), R, true, mansardGeo(0.5, 0.8));
  instBoxes(g, kit.mat(0xc98d6e, { unique: true }), C);
  instBoxes(g, kit.mat(0x8396a8, { unique: true }), Wn, false);
  return g;
}

// ---------- text sprite whose text can change (counters) ----------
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

// ---------- the tower ----------
// Real-ish profile (metres): outer half-width W(y) of the square plan, leg width LW(y); legs merge into one shaft at 115 m.
export const TOP = 276, SPIRE = 300, F1 = 57, F2 = 115;
export const W = y => 5 + 57.5 * Math.exp(-y / 70);
export const LW = y => (y >= F2 ? W(y) : Math.min(W(y), 26 - 10 * y / F2));
export const LEGS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const STRAIGHT = 16;                                   // half-width of the naive straight lattice shaft

// state: {m: morph 0 straight .. 1 curved legs, err: leg misalignment 0..1, s: heat stretch, errDir: per-leg offsets}
export function towerPoint(L, cu, cv, y, st, out = new THREE.Vector3()) {
  const [sx, sz] = LEGS[L];
  const w = STRAIGHT + (W(y) - STRAIGHT) * st.m, lw = STRAIGHT + (LW(y) - STRAIGHT) * st.m;
  out.set(sx * (w - lw * cu), y * (1 + st.s), sz * (w - lw * cv));
  if (st.err) { const e = st.errDir[L], k = Math.min(1, y / F1) * st.err; out.x += e[0] * k; out.z += e[1] * k; }
  return out;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Object3D(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const barGeo = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();

// Build the bar list. Each bar = {a:[L,cu,cv,y], b:[L,cu,cv,y], w, y0}
export function towerBars() {
  const bars = [], add = (a, b, w) => bars.push({ a, b, w, y0: Math.min(a[3], b[3]) });
  const lv = [];
  for (let k = 0; k <= 7; k++) lv.push(F1 * k / 7);
  for (let k = 1; k <= 7; k++) lv.push(F1 + (F2 - F1) * k / 7);
  for (let k = 1; k <= 14; k++) lv.push(F2 + (TOP - F2) * k / 14);
  const C = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < lv.length - 1; i++) {
    const y0 = lv[i], y1 = lv[i + 1], shaft = y0 >= F2 - 1e-6;
    const cw = 0.9 + LW(y0) * 0.06, dw = cw * 0.45;
    for (let L = 0; L < 4; L++) {
      if (shaft) {
        // shaft: only the outer corner of each leg, faces between neighbouring legs
        const N = (L + 1) % 4;
        add([L, 0, 0, y0], [L, 0, 0, y1], cw);
        add([L, 0, 0, y0], [N, 0, 0, y1], dw); add([N, 0, 0, y0], [L, 0, 0, y1], dw); add([L, 0, 0, y1], [N, 0, 0, y1], dw);
        continue;
      }
      C.forEach(([u, v]) => add([L, u, v, y0], [L, u, v, y1], cw));
      for (let f = 0; f < 4; f++) {
        const [u0, v0] = C[f], [u1, v1] = C[(f + 1) % 4];
        add([L, u0, v0, y0], [L, u1, v1, y1], dw); add([L, u1, v1, y0], [L, u0, v0, y1], dw); add([L, u0, v0, y1], [L, u1, v1, y1], dw);
      }
    }
  }
  bars.sort((p, q) => p.y0 - q.y0);
  return bars;
}

export function makeTower(parent, kit) {
  const bars = towerBars();
  const material = kit.mat(0x6e4b36, { unique: true, roughness: 0.7, metalness: 0.2 });
  const mesh = new THREE.InstancedMesh(barGeo, material, bars.length);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  let key = '';
  function pose(st, grow) {
    const k = [st.m, st.err, st.s, grow].map(x => x.toFixed(4)).join(',');
    if (k === key) return; key = k;
    let n = 0;
    for (const b of bars) {
      if (b.y0 >= grow - 1e-3) break;
      towerPoint(b.a[0], b.a[1], b.a[2], b.a[3], st, A); towerPoint(b.b[0], b.b[1], b.b[2], b.b[3], st, B);
      const len = A.distanceTo(B);
      _d.position.copy(A); _d.quaternion.setFromUnitVectors(_up, _b.copy(B).sub(A).normalize());
      _d.scale.set(b.w, len, b.w); _d.updateMatrix(); mesh.setMatrixAt(n++, _d.matrix);
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere?.();
  }
  return { mesh, bars, material, pose };
}

// horse + cart (optionally loaded with a girder). Returns group with .userData.trot(t)
export function horseCart(parent, kit, load = true, color = 0x7a5a3c) {
  const g = new THREE.Group(); parent.add(g);
  const horse = new THREE.Group(); horse.position.set(4.2, 0, 0); g.add(horse);
  kit.box(horse, [2.2, 1.0, 0.8], color, [0, 1.0, 0]);
  const neck = kit.box(horse, [0.5, 1.1, 0.5], color, [1.0, 1.5, 0]); neck.rotation.z = -0.5;
  kit.box(horse, [0.9, 0.45, 0.45], color, [1.45, 2.05, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.8, 0.28], [0.8, -0.28], [-0.8, 0.28], [-0.8, -0.28]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 1.05, dz); horse.add(piv);
    kit.box(piv, [0.22, 1.05, 0.22], 0x4a3626, [0, -1.05, 0]); legs.push(piv);
  }
  kit.box(g, [3.6, 0.35, 1.8], 0x8a6a4a, [0, 0.9, 0]);
  kit.box(g, [0.2, 0.2, 1.8], 0x5a4a3a, [2.2, 1.0, 0]);
  for (const dz of [1.0, -1.0]) { const w = kit.box(g, [1.3, 1.3, 0.15], 0x3a2a1a, [0, 0, dz]); w.rotation.z = Math.PI / 4; }
  kit.person(g, [-1.2, 1.1, 0], 0.9);
  if (load) kit.box(g, [6.5, 0.6, 0.6], 0x6e4b36, [-0.4, 1.25, 0]);
  g.userData.trot = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 9 + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * 0.45));
  return g;
}

// creeper crane: cab + rotating jib with a hanging girder
export function creeper(parent, kit) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.2, 2.6, 3.2], 0xf2b632, [0, 0, 0]);
  kit.box(g, [1.2, 5, 1.2], 0x555b61, [0, 2.6, 0]);
  const jib = new THREE.Group(); jib.position.y = 7.2; g.add(jib);
  kit.box(jib, [14, 0.7, 0.7], 0xf2b632, [4.5, 0, 0]);
  kit.box(jib, [2.5, 1.6, 1.6], 0x555b61, [-2.8, -0.4, 0]);
  const cable = kit.box(jib, [0.12, 4, 0.12], 0x333333, [10, -4, 0]);
  kit.box(jib, [7, 0.6, 0.6], 0x6e4b36, [10, -4.6, 0]);
  g.userData.jib = jib; g.userData.cable = cable;
  return g;
}
