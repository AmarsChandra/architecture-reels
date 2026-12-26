// Eads Bridge helpers: layout constants, arch curve, steamboat, locomotive, elephant, water, follow shots,
// instanced rods and overlay guards. Some helpers adapted from brooklyn-bridge/lib.js (same factory).
// 1 unit = 2 m. The bridge runs along X: St. Louis (Missouri) at -X, Illinois at +X. The Mississippi flows along Z.
import * as THREE from 'three';

export const XP = 39.6;            // river piers at x = ±XP (centre span 520 ft ≈ 158 m ≈ 79 u)
export const XAB = 116.1;          // abutments at x = ±XAB (side spans 502 ft ≈ 153 m ≈ 76.5 u)
export const SHORE = 124;          // levee faces at |x| = SHORE
export const LAND = 3;             // levee top
export const PW = 4;               // pier half width (x)
export const SPR = 4.2;            // arch springing height (lower chord)
export const CROWN = 12.0;         // lower chord crown height
export const RIB = 1.5;            // rib depth (upper chord = lower + RIB)
export const RAILY = 13.8;         // lower (railway) deck top
export const ROADY = 17.8;         // upper (road) deck top
export const TOPP = 13.4;          // pier masonry top
export const RZ = [-3.6, -1.3, 1.3, 3.6];   // the four arch ribs
export const DW = 4.4;             // deck half width
// spans: [x0, x1] between springings
export const SPANS = [[-XAB + 4, -XP - PW], [-XP + PW, XP - PW], [XP + PW, XAB - 4]];
export const archY = (s, u, upper = 0) => { const c = s === 1 ? CROWN : CROWN - 0.4; return SPR + (c - SPR) * 4 * u * (1 - u) + upper * RIB; };
export const archX = (s, u) => SPANS[s][0] + (SPANS[s][1] - SPANS[s][0]) * u;

// ---------- water ----------
export function waterWithNotch(parent, material, [x0, x1, z0, z1], y = -0.6) {
  const s = new THREE.Shape(); s.moveTo(-3000, -3000); s.lineTo(3000, -3000); s.lineTo(3000, 3000); s.lineTo(-3000, 3000); s.lineTo(-3000, -3000);
  const h = new THREE.Path(); h.moveTo(x0, -z0); h.lineTo(x0, -z1); h.lineTo(x1, -z1); h.lineTo(x1, -z0); h.lineTo(x0, -z0); s.holes.push(h);
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
}
let _rip = null;
export function rippleTexture() {
  if (_rip) return _rip;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#eef0ea'; g.fillRect(0, 0, 256, 256);
  let seed = 23; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 170; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,250,0.95)' : 'rgba(150,140,110,0.55)'; g.lineWidth = 2 + r() * 3; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 30, 1 / 30); t.anisotropy = 4;
  _rip = t; return t;
}
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.5) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * 3.1 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// ---------- camera: follow shots fn(t, u) -> {pos, look} ----------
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

// ---------- instanced rods (unit cylinder along +y) ----------
export function rodInst(parent, n, radius, material, seg = 6) {
  const g = new THREE.CylinderGeometry(radius, radius, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(g, material, n); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; parent.add(m); return m;
}
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRodInst(mesh, i, a, b, k = 1) {
  _d.copy(b).sub(a); const len = _d.length();
  _o.position.copy(a); _o.quaternion.setFromUnitVectors(_up, len > 1e-6 ? _d.normalize() : _up);
  const on = k > 0.001 && len > 1e-6; _o.scale.set(on ? 1 : 1e-4, on ? Math.max(1e-3, len * k) : 1e-4, on ? 1 : 1e-4); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}

// ---------- steamboat (sternwheeler) along local +x, bow at +x; stacks top ≈ 7.2 ----------
export function steamboat(kit, parent, trim = 0xc8402f, people = 10) {
  const g = new THREE.Group();
  const W = 0xf4f1ea;
  kit.box(g, [24, 1.3, 6.4], W, [0, -1.2, 0]);
  kit.box(g, [24.1, 0.3, 6.5], trim, [0, -0.4, 0]);
  const bow = kit.box(g, [3.6, 1.3, 3.6], W, [12, -1.2, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [24.6, 0.18, 7.2], W, [0, 0.1, 0]);
  kit.box(g, [18, 1.3, 5.6], W, [-1.5, 0.28, 0]);
  kit.box(g, [18.1, 0.35, 5.7], 0x4a5a6a, [-1.5, 0.85, 0]);                   // window band
  kit.box(g, [20, 0.18, 7.0], W, [-1.5, 1.6, 0]);                              // boiler deck
  for (let x = -10; x <= 8; x += 2) for (const z of [-3.4, 3.4]) kit.box(g, [0.14, 1.0, 0.14], W, [x, 1.78, z]);
  kit.box(g, [20, 0.12, 0.1], W, [-1.5, 2.7, 3.45]); kit.box(g, [20, 0.12, 0.1], W, [-1.5, 2.7, -3.45]);
  kit.box(g, [15, 1.2, 4.6], W, [-2.5, 1.78, 0]);
  kit.box(g, [15.1, 0.3, 4.7], 0x4a5a6a, [-2.5, 2.2, 0]);
  kit.box(g, [16, 0.15, 5.2], 0x8a5a3c, [-2.5, 2.98, 0]);
  kit.box(g, [6, 1.0, 3.2], W, [1.5, 3.13, 0]);                                 // texas deck
  kit.box(g, [2.4, 1.2, 2.4], W, [3.2, 4.13, 0]);                               // pilot house
  kit.box(g, [2.5, 0.3, 2.5], 0x4a5a6a, [3.2, 4.73, 0]);
  kit.box(g, [3, 0.2, 3], trim, [3.2, 5.33, 0]);
  const stackTops = [];
  for (const z of [-1.5, 1.5]) {
    kit.rod(g, [7.5, 1.6, z], [7.5, 7.0, z], 0.42, 0x1e1e1e, { shadow: true });
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.6, 8), kit.mat(0x1e1e1e)); cr.position.set(7.5, 7.1, z); cr.castShadow = true; g.add(cr);
    stackTops.push(new THREE.Vector3(7.5, 7.4, z));
  }
  kit.rod(g, [7.5, 6.0, -1.5], [7.5, 6.0, 1.5], 0.08, 0x1e1e1e);
  kit.box(g, [0.15, 2.2, 0.15], 0x1e1e1e, [11.5, 0.2, 0]);                     // jackstaff
  const flag = kit.box(g, [1.2, 0.6, 0.06], trim, [-11.8, 3.8, 0]); kit.box(g, [0.1, 2.2, 0.1], 0x1e1e1e, [-11.2, 2.0, 0]);
  // stern paddle wheel
  const wheel = new THREE.Group(); wheel.position.set(-13.8, 0.4, 0); g.add(wheel);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6.2, 8), kit.mat(0x333333)); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  for (let k = 0; k < 10; k++) { const p = kit.box(wheel, [0.22, 1.1, 6.0], trim, [0, 0, 0], { center: true }); const a = k * Math.PI / 5; p.position.set(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0); p.rotation.z = a; }
  for (const z of [-3.05, 3.05]) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 4, 20), kit.mat(0x333333)); r.position.z = z; wheel.add(r); }
  for (const z of [-3.2, 3.2]) kit.rod(g, [-11.5, 1.5, z], [-13.8, 0.4, z], 0.12, 0x333333);
  const pax = [];
  for (let n = 0; n < people; n++) pax.push(kit.person(g, [-9 + (n % 5) * 3.4 + (n > 4 ? 1.5 : 0), 1.78, n < 5 ? 3.0 : -3.0], 0.42));
  // smoke
  const smokeM = new THREE.MeshStandardMaterial({ color: 0x5c5a58, roughness: 1, transparent: true, opacity: 0.7 });
  const puffs = [];
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), smokeM); m.userData.k = n; g.add(m); puffs.push(m); }
  g.userData = { wheel, pax, flag, puffs, stackTops };
  g.userData.anim = (t, ph = 0) => {
    wheel.rotation.z = t * 2.4;
    flag.scale.x = 0.85 + 0.15 * Math.sin(t * 9 + ph);
    puffs.forEach((m, n) => {
      const st = stackTops[n % 2], k = ((t * 0.55 + ph + n / puffs.length) % 1);
      m.position.set(st.x - k * 9, st.y + k * 5.5 + Math.sin(n * 2.1 + t) * 0.3, st.z + Math.sin(n * 1.3) * 0.8 * k);
      m.scale.setScalar(0.6 + k * 2.6 * (1 - Math.max(0, k - 0.85) / 0.15));
      m.rotation.set(n + t * 0.4, n * 2, 0);
    });
    pax.forEach((p, n) => (p.position.y = 1.78 + Math.abs(Math.sin(t * 5 + n)) * 0.06));
  };
  parent.add(g); return g;
}

// ---------- 4-4-0 steam locomotive with tender along local +x (~8.5 u long) ----------
export function locomotive(kit, parent, body = 0x2b3a2e) {
  const g = new THREE.Group();
  const blk = 0x1c1c1c, brass = 0xc9a040, red = 0xb3352a;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.6, 12), kit.mat(body)); boiler.rotation.z = Math.PI / 2; boiler.position.set(1.4, 1.45, 0); boiler.castShadow = true; g.add(boiler);
  for (const x of [0.2, 1.4, 2.6]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.1, 12), kit.mat(brass)); b.rotation.z = Math.PI / 2; b.position.set(x, 1.45, 0); g.add(b); }
  const smoke = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 1.0, 10), kit.mat(blk)); smoke.position.set(2.8, 2.4, 0); g.add(smoke);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6), kit.mat(brass)); dome.position.set(1.4, 2.0, 0); g.add(dome);
  kit.box(g, [0.9, 0.9, 1.15], blk, [3.25, 0.9, 0]);                         // smokebox front
  const lamp = kit.box(g, [0.35, 0.4, 0.35], brass, [3.3, 1.95, 0]);
  const cc = kit.box(g, [0.9, 0.5, 1.2], red, [3.9, 0.15, 0]); cc.rotation.z = 0.5;   // cowcatcher
  kit.box(g, [1.5, 1.6, 1.4], 0x7a3b28, [-1.1, 0.95, 0]);                     // cab
  kit.box(g, [1.8, 0.15, 1.6], blk, [-1.1, 2.55, 0]);
  kit.box(g, [5.2, 0.3, 1.2], blk, [0.6, 0.45, 0]);                           // frame
  const wheels = [];
  const wM = kit.mat(red), wG = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 12), sG = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10);
  for (const [x, big] of [[-0.2, 1], [1.1, 1], [2.4, 0], [3.1, 0]]) for (const z of [-0.65, 0.65]) {
    const w = new THREE.Mesh(big ? wG : sG, wM); w.rotation.x = Math.PI / 2; w.position.set(x, big ? 0.55 : 0.32, z); g.add(w); wheels.push(w);
    if (big) { const sp = kit.box(w, [0.9, 0.06, 0.08], blk, [0, 0.07 * Math.sign(z), 0], { center: true }); }
  }
  // tender
  kit.box(g, [2.6, 1.2, 1.4], body, [-3.4, 0.5, 0]);
  kit.box(g, [2.4, 0.3, 1.2], 0x111111, [-3.4, 1.7, 0]);
  for (const x of [-4.2, -2.6]) for (const z of [-0.6, 0.6]) { const w = new THREE.Mesh(sG, wM); w.rotation.x = Math.PI / 2; w.position.set(x, 0.32, z); g.add(w); wheels.push(w); }
  const smokeM = new THREE.MeshStandardMaterial({ color: 0x4f4d4b, roughness: 1, transparent: true, opacity: 0.75 });
  const puffs = [];
  for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), smokeM); g.add(m); puffs.push(m); }
  g.userData.anim = (t, ph = 0) => {
    wheels.forEach(w => (w.rotation.y = -t * 6));
    puffs.forEach((m, n) => { const k = ((t * 0.9 + ph + n / puffs.length) % 1); m.position.set(2.8 - k * 5, 2.9 + k * 2.6, Math.sin(n * 1.7) * 0.4 * k); m.scale.setScalar(0.5 + k * 2.2); });
  };
  parent.add(g); return g;
}

// ---------- elephant along local +x (~1.5 u = 3 m tall). userData.walk(t) (adapted from brooklyn-bridge/lib.js) ----------
export function elephant(kit, parent, s = 1) {
  const g = new THREE.Group(), C = 0x8f8a86, M = kit.mat(C);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), M); body.scale.set(1.05, 0.72, 0.62); body.position.y = 1.25; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), M); head.position.set(1.05, 1.55, 0); head.castShadow = true; g.add(head);
  for (const z of [-0.45, 0.45]) { const e = kit.box(g, [0.1, 0.75, 0.6], C, [0.85, 1.25, z]); e.rotation.y = z > 0 ? -0.4 : 0.4; }
  const trunkP = new THREE.Group(); trunkP.position.set(1.4, 1.45, 0); g.add(trunkP);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.1, 8), M); tr.position.y = -0.55; trunkP.add(tr);
  kit.box(g, [0.9, 0.08, 1.3], 0x2f6fb3, [0, 1.92, 0]);
  kit.box(g, [0.92, 0.1, 1.32], 0xf2c14e, [0, 1.86, 0]);
  const legs = [];
  for (const [x, z] of [[0.6, 0.32], [0.6, -0.32], [-0.6, 0.32], [-0.6, -0.32]]) {
    const p = new THREE.Group(); p.position.set(x, 1.0, z); g.add(p);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.0, 8), M); l.position.y = -0.5; l.castShadow = true; p.add(l); legs.push(p);
  }
  kit.rod(g, [-1.0, 1.3, 0], [-1.25, 0.7, 0], 0.04, 0x6d6864);
  g.scale.setScalar(s);
  g.userData.walk = (t, ph = 0) => {
    legs.forEach((p, i) => (p.rotation.z = Math.sin(t * 4 + ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.35));
    trunkP.rotation.z = Math.sin(t * 2.2 + ph) * 0.3 - 0.15;
    body.position.y = 1.25 + Math.abs(Math.sin(t * 4 + ph)) * 0.05;
  };
  parent.add(g); return g;
}

// ---------- overlays ----------
// Push an overlay sprite vertically out of the caption band (NDC y in [lo, hi]) toward whichever side still fits.
export function bandGuard(cam, s, lo = -0.21, hi = 0.21) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}
// Place a sprite at a fixed screen spot: ndc (x, y), height = frac of frame height, `dist` in front of the camera
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}
