// Pulteney Bridge helpers: river, quays, the three-arch bridge body, shop rows, Georgian terraces, the horseshoe weir.
// 1 unit = 1 m. River runs along Z (flows toward +Z = downstream = south). Bridge along X at z = 0.
// Upstream water y = 0, banks / street level y = BANK. West bank (x < 0) = old city, east bank = Bathwick.
import * as THREE from 'three';

export const BANK = 7;        // street level above the river
export const RW = 20.5;       // quay walls at x = +-RW
export const XB = 24;         // bridge ends (45-ish m between the end pavilions)
export const ZB = 8;          // half depth of the bridge incl. shop rows
export const ZR = 3.2;        // half width of the roadway
export const SHOP_TOP = BANK + 7.5;
// three equal segmental arches
export const ARCH = [-14, 0, 14].map(cx => ({ cx, half: 5.5, spring: 1.2, rise: 3.2 }));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// weir crest line: horseshoe bulging downstream, apex mid-river
export const WZ0 = 36, WZ1 = 54;
export const weirZ = x => WZ0 + (WZ1 - WZ0) * (1 - Math.pow(clamp(Math.abs(x) / RW), 2));
export const WSTEP = 1.6, WDROP = 0.7, WN = 3;   // three tiers
export const DOWN_Y = -WN * WDROP;

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// bridge elevation shape (x, y) with the arches cut from the bottom edge
export function bridgeShape() {
  const s = new THREE.Shape(); const B = -2.5;
  s.moveTo(-XB, B);
  ARCH.forEach(a => {
    const x0 = a.cx - a.half, x1 = a.cx + a.half;
    s.lineTo(x0, B); s.lineTo(x0, a.spring);
    // segmental arch: circle through (x0,spring), (x1,spring), (cx, spring+rise)
    const R = (a.half * a.half + a.rise * a.rise) / (2 * a.rise), cy = a.spring + a.rise - R;
    const t0 = Math.atan2(a.spring - cy, x0 - a.cx), t1 = Math.atan2(a.spring - cy, x1 - a.cx);
    for (let k = 1; k <= 16; k++) { const t = t0 + (t1 - t0) * k / 16; s.lineTo(a.cx + R * Math.cos(t), cy + R * Math.sin(t)); }
    s.lineTo(x1, B);
  });
  s.lineTo(XB, B); s.lineTo(XB, BANK); s.lineTo(-XB, BANK); s.lineTo(-XB, B);
  return s;
}
export function archRing(a, n = 13) {
  const R = (a.half * a.half + a.rise * a.rise) / (2 * a.rise), cy = a.spring + a.rise - R;
  const t0 = Math.atan2(a.spring - cy, a.cx - a.half - a.cx), t1 = Math.atan2(a.spring - cy, a.half);
  const out = []; for (let k = 0; k < n; k++) { const t = t0 + (t1 - t0) * (k + 0.5) / n; out.push({ x: a.cx + (R + 0.45) * Math.cos(t), y: cy + (R + 0.45) * Math.sin(t), ang: t }); }
  return out;
}

// Instanced boxes helper: list of {p:[x,y,z], s:[w,h,d], r:rotY, c:hex}
export function boxes(parent, list, { rough = 0.88, emissive = 0, ei = 0, shadow = true } = {}) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, emissive, emissiveIntensity: ei }), Math.max(1, list.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((b, i) => { E.set(b.rx || 0, b.r || 0, b.rz || 0); Q.setFromEuler(E); P.set(...b.p); S.set(...b.s); M.compose(P, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(b.c ?? 0xffffff)); });
  m.count = list.length; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// Georgian terrace blocks with windows: list of {x, z, w, d, h, r} (front = local +z)
const STONE = [0xe4cf9f, 0xdcc593, 0xe9d6aa, 0xd6bd88, 0xe0c998];
export function terraces(parent, list, seed = 1) {
  const walls = [], roofs = [], wins = [], chims = [];
  list.forEach((b, i) => {
    const cr = Math.cos(b.r || 0), sr = Math.sin(b.r || 0);
    const W = (lx, ly, lz) => [b.x + lx * cr + lz * sr, ly, b.z - lx * sr + lz * cr];
    const y0 = b.y ?? BANK;
    walls.push({ p: W(0, y0 + b.h / 2, 0), s: [b.w, b.h, b.d], r: b.r || 0, c: STONE[(i + seed) % STONE.length] });
    roofs.push({ p: W(0, y0 + b.h + 0.9, 0), s: [b.w * 0.98, 1.8, b.d * 0.7], r: b.r || 0, c: 0x6d7178 });
    const nx = Math.max(1, Math.floor(b.w / 2.6)), ny = Math.max(1, Math.floor((b.h - 1) / 3.2));
    for (const f of [1, -1]) for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) {
      const lx = -b.w / 2 + (ix + 0.5) * b.w / nx, ly = y0 + 1.6 + iy * 3.2 + (iy ? 0.3 : 0);
      wins.push({ p: W(lx, ly + 0.9, f * (b.d / 2 + 0.04)), s: [1.1, iy ? 1.9 : 2.1, 0.12], r: b.r || 0, c: (hash(i * 31 + ix, iy * 7 + f) > 0.85) ? 0x8a6a3a : 0x3e4550 });
    }
    for (let k = 0; k < Math.max(1, Math.round(b.w / 7)); k++) chims.push({ p: W(-b.w / 2 + (k + 0.5) * b.w / Math.max(1, Math.round(b.w / 7)), y0 + b.h + 1.6, 0), s: [1.0, 1.6, 2.2], r: b.r || 0, c: 0xc9b183 });
  });
  const g = new THREE.Group(); parent.add(g);
  boxes(g, walls); boxes(g, roofs); boxes(g, wins, { rough: 0.4, shadow: false }); boxes(g, chims);
  return g;
}

// a horseshoe weir: tiers as ribbons following weirZ offset downstream
export function weir(parent) {
  const g = new THREE.Group(); parent.add(g);
  const N = 48;
  for (let k = 0; k < WN; k++) {
    const top = -k * WDROP, dz = k * WSTEP;
    const pos = [];
    for (let i = 0; i < N; i++) {
      const xa = -RW + 2 * RW * i / N, xb = -RW + 2 * RW * (i + 1) / N;
      const za = weirZ(xa) + dz, zb = weirZ(xb) + dz;
      // tread (top surface) from crest za to za + WSTEP, at y = top - 0.02
      const y = top + 0.03;
      pos.push(xa, y, za, xa, y, za + WSTEP, xb, y, zb, xb, y, zb, xa, y, za + WSTEP, xb, y, zb + WSTEP);
      // riser (front face) at za + WSTEP, from top down to top - WDROP
      const y2 = top - WDROP;
      pos.push(xa, y, za + WSTEP, xa, y2, za + WSTEP, xb, y, zb + WSTEP, xb, y, zb + WSTEP, xa, y2, za + WSTEP, xb, y2, zb + WSTEP);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: k === 0 ? 0xbfd9e2 : 0xd9ecf0, roughness: 0.4, side: THREE.DoubleSide })); m.receiveShadow = true; g.add(m);
  }
  return g;
}
// upstream water surface clipped to the weir crest
export function upstreamWater(parent, color) {
  const s = new THREE.Shape(); s.moveTo(-RW, -900);
  s.lineTo(RW, -900);
  for (let i = 0; i <= 40; i++) { const x = RW - 2 * RW * i / 40; s.lineTo(x, weirZ(x) + 0.05); }
  s.lineTo(-RW, -900);
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(Math.PI / 2);   // shape y -> world z
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide })); m.receiveShadow = true; parent.add(m); return m;
}

// narrow tour boat (faces +z): hull + canopy
export function boat(kit, parent, color = 0x2f5f7a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3.0, 1.0, 12], color, [0, -0.3, 0]);
  kit.box(g, [2.4, 0.5, 2.6], color, [0, -0.3, 6.6]).scale.set(0.6, 1, 1);
  kit.box(g, [3.1, 0.18, 12.1], 0xf2efe6, [0, 0.62, 0]);
  kit.box(g, [2.8, 0.12, 8], 0xf6f2e6, [0, 2.25, -1]);
  for (const x of [-1.3, 1.3]) for (const z of [-4.6, -1, 2.6]) kit.box(g, [0.1, 1.6, 0.1], 0x333333, [x, 0.7, z]);
  for (let k = 0; k < 8; k++) kit.person(g, [(k % 2 ? 0.6 : -0.6), 0.6, -4 + k * 0.95], 0.8);
  return g;
}
export function rowboat(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.5, 0.6, 4.2], 0x7a5434, [0, -0.15, 0]);
  kit.box(g, [1.2, 0.08, 3.8], 0x5a3c24, [0, 0.12, 0]);
  const p = kit.person(g, [0, 0.1, 0.2], 1.0);
  const oars = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(0.7 * s, 0.6, 0.2); g.add(piv); kit.box(piv, [2.2, 0.08, 0.12], 0xb08a5a, [1.1 * s, 0, 0], { center: true }); return piv; });
  kit.person(g, [0, 0.1, -1.4], 0.95);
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
