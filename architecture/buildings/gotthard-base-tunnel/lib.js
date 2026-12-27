// Gotthard Base Tunnel helpers. withFollow, bandGuard, colorGeo/colorMesh/vcMat, speckleTex and freightCar are
// copied from seikan-tunnel/lib.js (itself adapted from channel-tunnel/oresund-bridge/louvre-pyramid).
// New here: TBM, passenger car, cooler unit, track builder along a curve.
import * as THREE from 'three';

// ---------- follow shots + hooks that run after the camera is placed ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir), after = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      // keep punch zoom working on follow shots (base already set fov)
    }
    dir.cam.updateMatrixWorld(); dir.cam.updateProjectionMatrix();
    after.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  dir.after = f => after.push(f);
  return dir;
}

// ---------- keep overlay sprites out of the caption band (NDC y in [-band, band]) ----------
// Runs after the camera is set. Restores its own shift each frame so nothing accumulates.
export function bandGuard(camera, sprites, band = 0.2) {
  const f = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3(), wp = new THREE.Vector3();
  return () => {
    camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    for (const s of sprites) {
      const U = s.userData;
      if (U._bgShift && s.position.equals(U._bgShift)) s.position.copy(U._bgBase);
      if (!s.visible) continue;
      U._bgBase = s.position.clone();
      s.updateMatrixWorld(); wp.setFromMatrixPosition(s.matrixWorld);
      v.copy(wp).sub(camera.position); const d = v.dot(f); if (d <= 0.5) continue;
      const half = d * tanH;                       // world half-height of the frame at depth d
      const ws = new THREE.Vector3().setFromMatrixScale(s.matrixWorld);
      const y = v.dot(up) / half, cy = s.center.y, h = ws.y / half;
      const lo = y - cy * h, hi = y + (1 - cy) * h;
      if (hi < -band || lo > band) continue;
      const mid = (lo + hi) / 2;
      const dy = mid >= 0 ? (band + 0.02 - lo) : (-band - 0.02 - hi);
      const off = up.clone().multiplyScalar(dy * half);
      if (s.parent && !s.parent.isScene) {
        const pinv = new THREE.Matrix4().copy(s.parent.matrixWorld).invert();
        s.position.copy(wp.clone().add(off).applyMatrix4(pinv));
      } else s.position.add(off);
      U._bgShift = s.position.clone();
    }
  };
}

// ---------- merged, vertex-coloured boxes: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, rx?, ry?, rz?}] ----------
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    const g = (b.geo ? b.geo.clone() : new THREE.BoxGeometry(...b.s)).toNonIndexed();
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
    if (b.q) g.applyQuaternion(b.q);
    g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    cc.set(b.c); for (let i = 0; i < g.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export const vcMat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, emissive: opts.emissive ?? 0, side: opts.side ?? THREE.FrontSide });
export function colorMesh(parent, list, material) {
  const m = new THREE.Mesh(colorGeo(list), material || vcMat()); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- procedural speckle/band textures (world-UV, repeat every `period` units) ----------
export function speckleTex({ base, specks = [], bands = [], seed = 1, size = 512, period = 24 }) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (const b of bands) for (let k = 0; k < b.n; k++) {
    const y = r() * size, h = b.h * (0.5 + r());
    g.fillStyle = b.color; g.globalAlpha = b.alpha ?? 0.5; g.fillRect(0, y, size, h); if (y + h > size) g.fillRect(0, y - size, size, h);
  }
  g.globalAlpha = 1;
  for (const sp of specks) for (let k = 0; k < sp.n; k++) {
    const x = r() * size, y = r() * size, rx = sp.r0 + r() * (sp.r1 - sp.r0), ry = rx * (sp.flat ?? (0.5 + r() * 0.6));
    g.fillStyle = sp.color; g.globalAlpha = sp.alpha ?? 1;
    for (const [dx, dy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, r() * 0.6 - 0.3, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / period, 1 / period); t.anisotropy = 4;
  return t;
}

// Freight: locomotive (red) or container wagon, along +x, L=20, wheels on y=0
export function freightCar(parent, { loco = false, seed = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = 20, list = [];
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  list.push({ s: [L - 1, 0.7, 2.4], p: [0, 0.5, 0], c: 0x2a2d31 });
  if (loco) {
    list.push({ s: [L, 2.9, 2.9], p: [0, 2.3, 0], c: 0xc8352e });
    list.push({ s: [L + 0.02, 0.3, 2.92], p: [0, 1.4, 0], c: 0xf2f2ee });
    list.push({ s: [0.2, 0.9, 2.4], p: [L / 2 + 0.05, 3.0, 0], c: 0x1d2730 });
    list.push({ s: [0.2, 0.9, 2.4], p: [-L / 2 - 0.05, 3.0, 0], c: 0x1d2730 });
    list.push({ s: [L - 2, 0.3, 2.4], p: [0, 3.9, 0], c: 0x6b6f73 });
  } else {
    const C = [0xb5563a, 0x6d5a8a, 0x3f7d6e, 0xd9823b, 0x4f6fa8, 0x8a8f96];
    list.push({ s: [L, 0.4, 2.5], p: [0, 1.0, 0], c: 0x3a3d42 });
    for (const x of [-6.4, 0, 6.4]) list.push({ s: [6.1, 2.5, 2.45], p: [x, 2.45, 0], c: C[Math.floor(r() * C.length)] });
  }
  colorMesh(g, list);
  if (loco) { const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 2.0), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); lamp.position.set(L / 2 + 0.15, 1.9, 0); g.add(lamp); }
  return g;
}

// ---------- new props (Gotthard) ----------
// Unbranded tunnel boring machine along +x, cutterhead face at x = 0 pointing +x, shield radius r, trailing gear behind.
// userData.head spins around x.
export function tbm(parent, r = 1, len = 6) {
  const g = new THREE.Group(); parent.add(g);
  const steel = new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.55, metalness: 0.2 });
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, len * 0.35, 20), steel);
  shield.rotation.z = Math.PI / 2; shield.position.x = -len * 0.175 - r * 0.12; shield.castShadow = true; g.add(shield);
  const head = new THREE.Group(); head.position.x = -r * 0.06; g.add(head);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.16, 24), new THREE.MeshStandardMaterial({ color: 0x8e959c, metalness: 0.5, roughness: 0.4 }));
  disc.rotation.z = Math.PI / 2; head.add(disc);
  const spokeM = new THREE.MeshStandardMaterial({ color: 0xe86a5c, roughness: 0.5 });
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(r * 0.12, r * 1.9, r * 0.22), spokeM); s.position.x = r * 0.1; s.rotation.x = k * Math.PI / 6 * 2 / 2; head.add(s); }
  const cutM = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 0.7, roughness: 0.3 });
  for (let k = 0; k < 14; k++) { const a = k * 2.4, rr = r * (0.2 + 0.7 * ((k * 0.37) % 1)); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.07, r * 0.08, 8), cutM); c.rotation.z = Math.PI / 2; c.position.set(r * 0.12, Math.cos(a) * rr, Math.sin(a) * rr); head.add(c); }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 10, 8), cutM); hub.position.x = r * 0.12; head.add(hub);
  // back-up gear: gantries, conveyor, lamps
  const list = [];
  for (let k = 0; k < 4; k++) {
    const x = -len * 0.38 - k * len * 0.17;
    list.push({ s: [len * 0.14, r * 0.9, r * 1.2], p: [x, -r * 0.2, 0], c: k % 2 ? 0x4f8fd6 : 0xf2c14e });
    list.push({ s: [len * 0.15, r * 0.08, r * 1.3], p: [x, r * 0.3, 0], c: 0x3a3f47 });
  }
  list.push({ s: [len * 0.75, r * 0.12, r * 0.3], p: [-len * 0.6, r * 0.42, 0], c: 0x2a2d31 });
  colorMesh(g, list);
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(r * 0.25, r * 0.12, r * 0.12), lampM); l.position.set(-len * 0.4 - k * len * 0.2, r * 0.55, r * 0.3); g.add(l); }
  g.userData.head = head;
  return g;
}
// Passenger coach along +x, wheels on y=0, L=20 (neutral blue/white livery, no branding)
export function coach(parent, { front = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = 20, W = 2.9, list = [];
  list.push({ s: [L - 1, 0.7, 2.4], p: [0, 0.5, 0], c: 0x2a2d31 });
  list.push({ s: [L, 2.9, W], p: [0, 2.3, 0], c: 0xf4f4f0 });
  list.push({ s: [L + 0.02, 0.5, W + 0.02], p: [0, 1.2, 0], c: 0x2f5fa8 });
  list.push({ s: [L - 2, 0.8, W + 0.04], p: [0, 2.8, 0], c: 0x1d2730 });
  for (let x = -L / 2 + 2.5; x < L / 2 - 2; x += 3) list.push({ s: [0.15, 0.85, W + 0.06], p: [x, 2.8, 0], c: 0xf4f4f0 });
  list.push({ s: [L - 1, 0.3, W - 0.4], p: [0, 3.85, 0], c: 0x9aa0a6 });
  if (front) list.push({ s: [0.3, 1.0, 2.4], p: [L / 2 + 0.1, 2.9, 0], c: 0x1d2730 });
  colorMesh(g, list);
  return g;
}
// Ribbon track (ballast + 2 rails + sleepers) along a THREE.Curve. Returns group.
export function trackAlong(parent, curve, { n = 400, gauge = 0.9, ballastW = 2.2, sleeperEvery = 1.2, scale = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = curve.getLength(), pts = curve.getSpacedPoints(n), up = new THREE.Vector3(0, 1, 0);
  const bal = [], rails = [[], []];
  for (let i = 0; i < pts.length; i++) {
    const tg = curve.getTangentAt(i / n), side = new THREE.Vector3().crossVectors(tg, up).normalize();
    const p = pts[i];
    bal.push(p.clone().addScaledVector(side, -ballastW / 2 * scale), p.clone().addScaledVector(side, ballastW / 2 * scale));
    rails[0].push(p.clone().addScaledVector(side, -gauge / 2 * scale).add(new THREE.Vector3(0, 0.22 * scale, 0)));
    rails[1].push(p.clone().addScaledVector(side, gauge / 2 * scale).add(new THREE.Vector3(0, 0.22 * scale, 0)));
  }
  // ballast strip
  const pos = [], idx = [];
  bal.forEach(v => pos.push(v.x, v.y + 0.05, v.z));
  for (let i = 0; i < pts.length - 1; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
  const bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0x8b8378, roughness: 0.95, side: THREE.DoubleSide })); bm.receiveShadow = true; g.add(bm);
  const railM = new THREE.MeshStandardMaterial({ color: 0x5b5f63, metalness: 0.6, roughness: 0.4 });
  for (const r of rails) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r), n, 0.07 * scale, 4, false), railM));
  const ns = Math.floor(L / (sleeperEvery * scale)), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3 * scale, 0.12 * scale, (gauge + 0.6) * scale), new THREE.MeshStandardMaterial({ color: 0x6d5a48 }), ns);
  const o = new THREE.Object3D();
  for (let i = 0; i < ns; i++) { const u = (i + 0.5) / ns, p = curve.getPointAt(u), tg = curve.getTangentAt(u); o.position.copy(p).add(new THREE.Vector3(0, 0.12 * scale, 0)); o.rotation.set(0, Math.atan2(-tg.z, tg.x), 0); o.updateMatrix(); sl.setMatrixAt(i, o.matrix); }
  g.add(sl);
  return g;
}
