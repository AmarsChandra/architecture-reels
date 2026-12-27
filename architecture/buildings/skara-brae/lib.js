// Skara Brae helpers. instBoxes / withFollow / hudPlace / aimAt / particleCloud / puffs / gradTex copied from igloo/lib.js;
// rounded-room slab walls, signed distances, Neolithic folk, cattle, sheep and stone textures are new.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays, particles around the camera).
export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame (+oy = up)
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// look target so that `target` lands at NDC (ox, oy) when seen from `pos` (fov 50)
const tmpCam = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
export function aimAt(pos, target, ox, oy) {
  const T = new THREE.Vector3(...target), L = T.clone();
  for (let it = 0; it < 6; it++) {
    tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.updateProjectionMatrix();
    const p = T.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(25));
    const rgt = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 1);
    L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
  }
  return [L.x, L.y, L.z];
}

// particles wrapped into a box around a moving centre (snow). userData.update(t, centre, size, scale, vel)
export function particleCloud(parent, n, colors, seed = 3, geo = new THREE.BoxGeometry(1, 1, 1)) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.5 + R() });
  const cs = colors.map(c => new THREE.Color(c));
  P.forEach((p, i) => m.setColorAt(i, cs[i % cs.length])); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 14, scale = 1, vel = [0.6, -1.2, 0], wob = 0.4) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + Math.sin(t * p.sp + i) * wob + t * vel[0] * (0.6 + p.sp), wy = p.b * 61 + t * vel[1] * (0.6 + p.sp * 0.6), wz = p.c * 89 + Math.cos(t * p.sp * 0.7 + i) * wob + t * vel[2];
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      o.rotation.set(t * p.sp, t * 0.7, 0); o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// puffs that travel along paths. update(t, fn) where fn(i, t) -> null | [x,y,z,scale]
export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), emissive = 0x000000, ei = 0, opacity = 1 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, emissive, emissiveIntensity: ei, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const m = new THREE.InstancedMesh(geo, mt, n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
  const o = new THREE.Object3D();
  m.userData.update = (t, fn) => {
    let k = 0;
    for (let i = 0; i < n; i++) {
      const r = fn(i, t); if (!r) continue;
      o.position.set(r[0], r[1], r[2]); o.rotation.set(i * 1.7 + t * 0.6, i * 0.9 + t * 0.4, 0); o.scale.setScalar(Math.max(0.001, r[3])); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
  };
  m.userData.mat = mt;
  return m;
}
// vertical gradient for skies
export function gradTex(stops) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([k, col]) => gr.addColorStop(k, col)); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- geometry helpers ----------
export const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// signed distance to a rounded rectangle (half sizes hx,hz, corner radius r) centred at (cx,cz)
export function sdRR(x, z, cx, cz, hx, hz, r) {
  const qx = Math.abs(x - cx) - hx + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}
// point + tangent along a rounded square (midline half size m, corner radius r), s in [0, P); starts at the -z side centre going +x
export function rrPath(m, r) {
  const L = 2 * (m - r), Q = Math.PI * r / 2, P = 4 * (L + Q);
  const segs = [];
  // four sides (clockwise seen from above with +x right, -z up): N(-z) going +x, E(+x) going +z, S(+z) going -x, W(-x) going -z
  const sides = [{ o: [0, -m], d: [1, 0] }, { o: [m, 0], d: [0, 1] }, { o: [0, m], d: [-1, 0] }, { o: [-m, 0], d: [0, -1] }];
  return {
    P, at(s) {
      s = ((s % P) + P) % P; s += L / 2;  // start at side centre
      const per = L + Q;
      let k = Math.floor(s / per) % 4, f = s - Math.floor(s / per) * per;
      const sd = sides[k];
      if (f < L) { const u = f - L / 2; return { x: sd.o[0] + sd.d[0] * u, z: sd.o[1] + sd.d[1] * u, tx: sd.d[0], tz: sd.d[1], side: k }; }
      // corner arc between side k and k+1
      const a = (f - L) / r, nx = sides[(k + 1) % 4].d, cx = sd.o[0] + sd.d[0] * (L / 2) + nx[0] * r, cz = sd.o[1] + sd.d[1] * (L / 2) + nx[1] * r;
      // start vector from centre to the point = -nx; rotate toward sd.d
      const sx = -nx[0], sz = -nx[1];
      const x = cx + (sx * Math.cos(a) + sd.d[0] * Math.sin(a)) * r, z = cz + (sz * Math.cos(a) + sd.d[1] * Math.sin(a)) * r;
      const tx = -sx * Math.sin(a) + sd.d[0] * Math.cos(a), tz = -sz * Math.sin(a) + sd.d[1] * Math.cos(a);
      return { x, z, tx, tz, side: -1 };
    },
  };
}
// slab courses around a room. door: 0 = -z side, 2 = +z side. Returns [{p, s, ry, y, k}] in build order (course by course)
export function roomSlabs(cx, cz, { a = 2.3, t = 0.9, h = 2.0, r = 1.3, door = 0, doorW = 0.95, doorH = 1.25, ch = 0.16, seed = 1, cols }) {
  let sd = seed; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const m = a + t / 2, path = rrPath(m, r), out = [];
  const nC = Math.round(h / ch);
  for (let c = 0; c < nC; c++) {
    const y = c * ch + ch / 2;
    let s = (c % 2) * 0.33 + R() * 0.1;
    const inset = y > 1.2 ? (y - 1.2) * 0.14 : 0;
    while (s < path.P - 0.1) {
      const len = Math.min(0.55 + R() * 0.45, path.P - s);
      const q = path.at(s + len / 2);
      s += len;
      if (q.side === door && Math.abs(door === 0 ? q.x : -q.x) < doorW / 2 + len * 0.35 && y < doorH) continue;
      const il = Math.hypot(q.x, q.z) || 1, px = q.x - q.x / il * inset, pz = q.z - q.z / il * inset;
      out.push({ p: [cx + px + (R() - 0.5) * 0.04, y + (R() - 0.5) * 0.02, cz + pz + (R() - 0.5) * 0.04], s: [len * 0.97, ch * (0.82 + R() * 0.12), t * (0.88 + R() * 0.12)], ry: -Math.atan2(q.tz, q.tx) + (R() - 0.5) * 0.05, y, c: cols ? cols[Math.floor(R() * cols.length)] : null, k: out.length });
    }
  }
  return out;
}
// straight slab wall from (x0,z0) to (x1,z1)
export function lineSlabs(x0, z0, x1, z1, { t = 0.6, h = 1.3, ch = 0.16, seed = 3, cols, skip = () => false }) {
  let sd = seed; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, out = [];
  const nC = Math.round(h / ch);
  for (let c = 0; c < nC; c++) {
    let s = (c % 2) * 0.3;
    while (s < L - 0.05) {
      const len = Math.min(0.5 + R() * 0.4, L - s), u = s + len / 2; s += len;
      const x = x0 + dx * u, z = z0 + dz * u;
      if (skip(x, z)) continue;
      out.push({ p: [x + (R() - 0.5) * 0.03, c * ch + ch / 2, z + (R() - 0.5) * 0.03], s: [len * 0.96, ch * (0.82 + R() * 0.12), t * (0.88 + R() * 0.12)], ry: -Math.atan2(dz, dx), c: cols ? cols[Math.floor(R() * cols.length)] : null });
    }
  }
  return out;
}

// ---------- people + animals ----------
// Neolithic farmer in a wool/hide tunic; faces +X. userData.walk(t, on), arms, legs, body, head
export function folk(kit, parent, tunic = 0x8a6a48, seed = 0, { skin = 0xc98d62, hair = 0x4a3020, legsC = 0x5a4a3a } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.74, 0.17], legsC, [0, -0.76, 0]); kit.box(piv, [0.24, 0.1, 0.18], 0x4a3626, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.78, 0.48], tunic, [0, 0.62, 0]);
  kit.box(body, [0.46, 0.08, 0.52], 0x5a3e26, [0, 0.82, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(hair)); hairM.position.set(-0.02, 0.02, 0); hairM.rotation.z = 0.35; headG.add(hairM);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.145, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.6, 0.14], tunic, [0, -0.6, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; body.rotation.z = 0; body.position.x = 0;
  };
  return g;
}
export function sitFolk(v, h = 0) { v.userData.legs.forEach(l => (l.rotation.z = Math.PI / 2)); v.userData.body.position.y = -0.62 + h; }
// small hardy cow, faces +X
export function cow(kit, parent, color = 0x5a3a2a, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const torso = kit.box(g, [1.5, 0.7, 0.66], color, [0, 0.62, 0]);
  const head = new THREE.Group(); head.position.set(0.85, 1.05, 0); g.add(head);
  kit.box(head, [0.42, 0.36, 0.34], color, [0.12, -0.18, 0]);
  kit.box(head, [0.16, 0.2, 0.3], 0xd8b8a0, [0.36, -0.2, 0]);
  for (const s of [1, -1]) { const hm = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 5), kit.mat(0xeee2c8)); hm.position.set(0.05, 0.12, 0.17 * s); hm.rotation.x = 0.8 * s; head.add(hm); }
  const legs = [];
  for (const [dx, dz] of [[0.55, 0.22], [0.55, -0.22], [-0.55, 0.22], [-0.55, -0.22]]) { const p = new THREE.Group(); p.position.set(dx, 0.62, dz); g.add(p); kit.box(p, [0.14, 0.62, 0.14], color, [0, -0.62, 0]); legs.push(p); }
  const tail = kit.rod(g, [-0.75, 0.9, 0], [-0.82, 0.35, 0], 0.03, color);
  g.userData.walk = (t, k = 1) => { legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 5 + seed + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.35)); head.rotation.z = Math.sin(t * 1.3 + seed) * 0.15 - (1 - k) * 0.5; tail.rotation.x = Math.sin(t * 3 + seed) * 0.3; };
  return g;
}
export function sheep(kit, parent, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), kit.mat(0xe8e0d0)); b.scale.set(1.3, 0.9, 0.9); b.position.y = 0.58; b.castShadow = true; g.add(b);
  const head = kit.box(g, [0.26, 0.24, 0.2], 0x3a3028, [0.55, 0.6, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.25, 0.14], [0.25, -0.14], [-0.25, 0.14], [-0.25, -0.14]]) { const p = new THREE.Group(); p.position.set(dx, 0.4, dz); g.add(p); kit.box(p, [0.08, 0.4, 0.08], 0x3a3028, [0, -0.4, 0]); legs.push(p); }
  g.userData.walk = (t, k = 1) => { legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + seed + (i % 2 ? Math.PI : 0)) * 0.4)); head.position.y = 0.6 - (1 - k) * 0.25 + Math.sin(t * 2 + seed) * 0.03; };
  return g;
}

// ---------- canvas textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
// layered flagstone face: thin horizontal laminations
export function flagTexture(seed = 5) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b2aea4'; g.fillRect(0, 0, 128, 128);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 128; y += 3 + R() * 6) { g.fillStyle = `rgba(${70 + R() * 30},${70 + R() * 30},${68 + R() * 30},${0.18 + R() * 0.2})`; g.fillRect(0, y, 128, 1 + R() * 1.5); }
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${200 + R() * 40},${190 + R() * 40},${160 + R() * 40},${0.15 + R() * 0.2})`; g.fillRect(R() * 128, R() * 128, 8 + R() * 30, 2 + R() * 4); }
  for (let k = 0; k < 25; k++) { g.fillStyle = `rgba(200,190,90,${0.15 + R() * 0.2})`; g.beginPath(); g.arc(R() * 128, R() * 128, 2 + R() * 5, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(40,32,24,0.55)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 125, 125);
  return mkTex(c);
}
// grass with tufts and darker patches
export function grassTexture(seed = 3, base = '#7fa25a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${60 + R() * 60},${110 + R() * 50},${40 + R() * 30},${0.2 + R() * 0.25})`; g.beginPath(); g.arc(R() * 256, R() * 256, 6 + R() * 20, 0, 7); g.fill(); }
  for (let k = 0; k < 1400; k++) { g.strokeStyle = `rgba(${40 + R() * 90},${90 + R() * 80},${30 + R() * 40},0.7)`; g.lineWidth = 1; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 5); g.stroke(); }
  return mkTex(c);
}
