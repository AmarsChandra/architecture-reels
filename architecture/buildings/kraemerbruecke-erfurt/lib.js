// Krämerbrücke helpers: river, stone bridge segments, half-timbered houses, stalls, town filler.
// 1 unit = 1 m. River (Gera) runs along Z. Bridge along X at z = 0. Water y = 0, street level y = BANK.
import * as THREE from 'three';

export const BANK = 6;          // street / deck level
export const RW = 46;           // quay walls at x = +-RW
export const XB = 58;           // bridge ends (about 116 m)
export const ZB = 12;           // half depth of the built-up bridge
export const ZR = 2.75;         // half width of the lane
export const ARCH = [-40, -24, -8, 8, 24, 40].map(cx => ({ cx, half: 5, spring: 1.0, rise: 3.6 }));
export const SEG = [-XB, -32, -16, 0, 16, 32, XB];   // segment boundaries (one arch each)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// one bridge segment elevation (x, y) from x0 to x1 with arch a cut out of the bottom
export function segShape(x0, x1, a) {
  const s = new THREE.Shape(); const B = -2.5;
  s.moveTo(x0, B);
  const ax0 = a.cx - a.half, ax1 = a.cx + a.half;
  s.lineTo(ax0, B); s.lineTo(ax0, a.spring);
  const R = (a.half * a.half + a.rise * a.rise) / (2 * a.rise), cy = a.spring + a.rise - R;
  const t0 = Math.atan2(a.spring - cy, ax0 - a.cx), t1 = Math.atan2(a.spring - cy, ax1 - a.cx);
  for (let k = 1; k <= 16; k++) { const t = t0 + (t1 - t0) * k / 16; s.lineTo(a.cx + R * Math.cos(t), cy + R * Math.sin(t)); }
  s.lineTo(ax1, B); s.lineTo(x1, B); s.lineTo(x1, BANK); s.lineTo(x0, BANK); s.lineTo(x0, B);
  return s;
}
export function archRing(a, n = 13) {
  const R = (a.half * a.half + a.rise * a.rise) / (2 * a.rise), cy = a.spring + a.rise - R;
  const t0 = Math.atan2(a.spring - cy, -a.half), t1 = Math.atan2(a.spring - cy, a.half);
  const out = []; for (let k = 0; k < n; k++) { const t = t0 + (t1 - t0) * (k + 0.5) / n; out.push({ x: a.cx + (R + 0.45) * Math.cos(t), y: cy + (R + 0.45) * Math.sin(t), ang: t }); }
  return out;
}

// Instanced boxes: list of {p:[x,y,z], s:[w,h,d], r, rx, rz, c}
export function boxes(parent, list, { rough = 0.88, emissive = 0, ei = 0, shadow = true, material = null } = {}) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material || new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, emissive, emissiveIntensity: ei }), Math.max(1, list.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((b, i) => { E.set(b.rx || 0, b.r || 0, b.rz || 0); Q.setFromEuler(E); P.set(...b.p); S.set(...b.s); M.compose(P, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(b.c ?? 0xffffff)); });
  m.count = list.length; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// unit roof prism: length 1 along x (centred), base from z=-0.5..0.5 at y=0, ridge at y=1
export const prismGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g;
})();
export function prisms(parent, list, { rough = 0.8 } = {}) {
  const m = new THREE.InstancedMesh(prismGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, flatShading: true }), Math.max(1, list.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((b, i) => { E.set(0, b.r || 0, 0); Q.setFromEuler(E); P.set(...b.p); S.set(...b.s); M.compose(P, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(b.c ?? 0xffffff)); });
  m.count = list.length; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

export const PLASTER = [0xf3e6c8, 0xe9d3a6, 0xf1d9c0, 0xdfe6d2, 0xf5efe0, 0xe8c9a8, 0xd9e1e6, 0xf0dfb8, 0xe6d0d6];
export const TIMBER = 0x4a3326;
export const ROOFC = [0x9b4a35, 0xa85a3c, 0x8c4330, 0xb0603f, 0x7f3d2d];
export const AWN = [0x2f6d5a, 0x3a5f8a, 0x8a5a2e, 0x6b3a4a, 0x4f7a3a, 0xc2873a];

// one half-timbered house on the bridge. side s = +1 (south, z>0) or -1 (north). Group origin at (xc, BANK, 0).
// Lane facade at z = s*ZR, river facade at z = s*ZB. Returns {g, lit (window mesh), awn: [awning meshes]}
export function bridgeHouse(kit, parent, xc, w, s, seed, litMat, { storeys = 2 } = {}) {
  const g = new THREE.Group(); g.position.set(xc, BANK, 0); parent.add(g);
  const r = (k) => hash(seed * 13 + k, seed * 7 + 3);
  const D = ZB - ZR, zm = s * (ZR + ZB) / 2, G = 3.2, SH = 2.9, J = 0.45;
  const top = G + storeys * SH;
  const plaster = PLASTER[Math.floor(r(1) * PLASTER.length)];
  const L = [], W = [];
  // ground floor (stone-ish) and upper storeys with a jetty overhang on the lane and the river side
  L.push({ p: [0, G / 2, zm], s: [w - 0.06, G, D], c: 0xd8cbb0 });
  L.push({ p: [0, G + (storeys * SH) / 2, zm + s * 0.0], s: [w - 0.04, storeys * SH, D + 2 * J], c: plaster });
  // timber: storey beams + posts + braces on both facades
  for (const zf of [s * (ZR - J - 0.05), s * (ZB + J + 0.05)]) {
    for (let k = 0; k <= storeys; k++) L.push({ p: [0, G + k * SH - (k === storeys ? 0.12 : 0), zf], s: [w, 0.24, 0.12], c: TIMBER });
    const np = Math.max(2, Math.round(w / 1.25));
    for (let k = 0; k <= np; k++) { const x = -w / 2 + 0.12 + k * (w - 0.24) / np; L.push({ p: [x, G + storeys * SH / 2, zf], s: [0.2, storeys * SH, 0.12], c: TIMBER }); }
    for (let k = 0; k < storeys; k++) for (const e of [-1, 1]) L.push({ p: [e * (w / 2 - 0.55), G + k * SH + SH / 2, zf], s: [0.16, SH * 1.05, 0.1], rz: e * 0.55, c: TIMBER });
  }
  // windows (lit later): lane + river facades
  const nw = Math.max(1, Math.round(w / 1.9));
  for (const zf of [s * (ZR - J - 0.12), s * (ZB + J + 0.12)]) for (let k = 0; k < storeys; k++) for (let i = 0; i < nw; i++) {
    const x = -w / 2 + (i + 0.5) * w / nw; W.push({ p: [x, G + k * SH + SH * 0.5, zf], s: [0.8, 1.1, 0.08], c: 0xffffff });
  }
  // ground-floor shopfront on the lane: door + display window + sill
  const zl = s * (ZR - 0.04);
  L.push({ p: [-w * 0.22, 1.15, zl], s: [Math.min(1.6, w * 0.42), 1.5, 0.1], c: 0x3e4a55 });
  L.push({ p: [w * 0.26, 1.05, zl], s: [0.9, 2.1, 0.1], c: 0x5a3a26 });
  L.push({ p: [-w * 0.22, 0.32, s * (ZR - 0.15)], s: [Math.min(1.8, w * 0.46), 0.25, 0.4], c: 0xbfae8e });
  // dormer + chimney on the roof
  boxes(g, L);
  const lit = boxes(g, W, { material: litMat, shadow: false });
  const RH = 5.2, RD = D + 2 * J + 0.8;
  const roofC = ROOFC[Math.floor(r(2) * ROOFC.length)];
  const roof = new THREE.Mesh(prismGeo, kit.mat(roofC, { roughness: 0.8 })); roof.scale.set(w + 0.05, RH, RD); roof.position.set(0, top, zm); roof.castShadow = roof.receiveShadow = true; g.add(roof);
  if (w > 3) { const dm = new THREE.Group(); dm.position.set((r(3) - 0.5) * (w - 2.2), top + 1.2, s * (ZR + 1.6)); g.add(dm);
    kit.box(dm, [1.3, 1.3, 1.2], plaster, [0, 0, 0]); kit.box(dm, [0.7, 0.7, 0.08], 0x3e4550, [0, 0.35, -s * 0.62]);
    const dr = new THREE.Mesh(prismGeo, kit.mat(roofC)); dr.rotation.y = Math.PI / 2; dr.scale.set(1.5, 0.8, 1.6); dr.position.set(0, 1.3, 0); dm.add(dr); }
  if (r(4) < 0.6) kit.box(g, [0.7, 1.6, 0.7], 0x9a6a50, [(r(5) - 0.5) * w * 0.6, top + RH * 0.55, zm + s * 1.5]);
  // awning over the shopfront (scale.z animates out)
  const awn = new THREE.Group(); awn.position.set(-w * 0.1, 2.75, s * ZR); g.add(awn);
  const am = kit.box(awn, [w * 0.8, 0.1, 1.3], AWN[Math.floor(r(6) * AWN.length)], [0, 0, -s * 0.65], { center: true }); am.rotation.x = -s * 0.35;
  return { g, lit, awn, top, w, xc, s };
}

// town filler: half-timbered blocks + roofs, instanced. list: {x, z, w, d, h, r, c?}
export function town(parent, list, seed = 1) {
  const walls = [], tim = [], wins = [], roofs = [];
  list.forEach((b, i) => {
    const cr = Math.cos(b.r || 0), sr = Math.sin(b.r || 0);
    const Wp = (lx, ly, lz) => [b.x + lx * cr + lz * sr, ly, b.z - lx * sr + lz * cr];
    const y0 = b.y ?? BANK;
    walls.push({ p: Wp(0, y0 + b.h / 2, 0), s: [b.w, b.h, b.d], r: b.r || 0, c: b.c ?? PLASTER[(i * 7 + seed) % PLASTER.length] });
    roofs.push({ p: Wp(0, y0 + b.h, 0), s: [b.w + 0.1, Math.min(7, b.d * 0.6), b.d + 0.6], r: b.r || 0, c: ROOFC[(i * 3 + seed) % ROOFC.length] });
    const nf = Math.max(1, Math.floor((b.h - 3) / 2.9));
    for (const f of [1, -1]) {
      for (let k = 0; k <= nf; k++) tim.push({ p: Wp(0, y0 + 3.2 + k * 2.9, f * (b.d / 2 + 0.05)), s: [b.w, 0.22, 0.1], r: b.r || 0, c: TIMBER });
      const np = Math.max(2, Math.round(b.w / 1.6));
      for (let k = 0; k <= np; k++) tim.push({ p: Wp(-b.w / 2 + 0.1 + k * (b.w - 0.2) / np, y0 + 3.2 + nf * 1.45, f * (b.d / 2 + 0.05)), s: [0.18, nf * 2.9, 0.1], r: b.r || 0, c: TIMBER });
      const nx = Math.max(1, Math.floor(b.w / 2.2));
      for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy <= nf; iy++) wins.push({ p: Wp(-b.w / 2 + (ix + 0.5) * b.w / nx, y0 + 1.4 + iy * 2.9, f * (b.d / 2 + 0.08)), s: [0.8, 1.1, 0.08], r: b.r || 0, c: hash(i * 31 + ix, iy * 7 + f) > 0.8 ? 0x8a6a3a : 0x3e4550 });
    }
  });
  const g = new THREE.Group(); parent.add(g);
  boxes(g, walls); boxes(g, tim, { shadow: false }); boxes(g, wins, { rough: 0.4, shadow: false }); prisms(g, roofs);
  return g;
}

// market stall: table + posts + striped awning. faces +z local. Returns group
export function stall(kit, parent, color, seed) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 0.9, 1.1], 0x8a6440, [0, 0, 0]);
  for (const x of [-1.2, 1.2]) for (const z of [-0.45, 0.45]) kit.box(g, [0.1, 2.4, 0.1], 0x5a3e28, [x, 0, z]);
  for (let k = 0; k < 4; k++) { const b = kit.box(g, [0.68, 0.1, 1.6], k % 2 ? 0xf4efe2 : color, [-0.99 + k * 0.66, 2.35, 0.15]); b.rotation.x = 0.25; }
  const goods = [0xe0a040, 0xc8553d, 0x8bb35a, 0xe9d38a];
  for (let k = 0; k < 4; k++) kit.box(g, [0.45, 0.3, 0.45], goods[(k + seed) % 4], [-0.9 + k * 0.6, 0.9, 0.1]);
  return g;
}

// handcart with two wheels (faces +x)
export function cart(kit, parent, color = 0x8a6440) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.2, 0.6, 1.3], color, [0, 0.55, 0]);
  kit.box(g, [0.5, 0.4, 0.5], 0xe0a040, [-0.4, 1.15, 0.2]); kit.box(g, [0.5, 0.45, 0.5], 0xc8b080, [0.3, 1.15, -0.2]);
  for (const z of [-0.72, 0.72]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 10), kit.mat(0x4a3326)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.5, z); w.castShadow = true; g.add(w); }
  kit.rod(g, [1.1, 0.8, 0.4], [2.2, 0.9, 0.4], 0.05, 0x5a3e28); kit.rod(g, [1.1, 0.8, -0.4], [2.2, 0.9, -0.4], 0.05, 0x5a3e28);
  kit.person(g, [2.4, 0, 0], 1);
  return g;
}

export function rowboat(kit, parent, color = 0x7a5434) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.5, 0.6, 4.2], color, [0, -0.15, 0]);
  kit.box(g, [1.2, 0.08, 3.8], 0x5a3c24, [0, 0.12, 0]);
  kit.person(g, [0, 0.1, 0.2], 1.0);
  const oars = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(0.7 * s, 0.6, 0.2); g.add(piv); kit.box(piv, [2.2, 0.08, 0.12], 0xb08a5a, [1.1 * s, 0, 0], { center: true }); return piv; });
  g.userData.row = t => oars.forEach((o, i) => { o.rotation.y = Math.sin(t * 4) * 0.6 * (i ? -1 : 1); o.rotation.z = (Math.cos(t * 4) * 0.25 + 0.15) * (i ? -1 : 1); });
  return g;
}

// Follow shots: fn(t, u) -> {pos, look} (same punch handling as the Director)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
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
