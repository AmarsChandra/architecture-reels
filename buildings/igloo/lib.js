// Igloo helpers. instBoxes / withFollow / hudPlace / aimAt / particleCloud / puffs copied from hanok-ondol/lib.js;
// catenary dome + spiral block layout, parka figures, sled dogs, sled and canvas textures are new.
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

// ---------- catenary dome ----------
// inverted catenary through (R0, 0) with apex height H: y(r) = H + a - a*cosh(r/a). Returns {a, rAt(y), yAt(r), slope(y)}
export function catenary(R0, H) {
  let lo = 0.05, hi = 50;
  for (let i = 0; i < 80; i++) { const a = (lo + hi) / 2; if (a * (Math.cosh(R0 / a) - 1) > H) lo = a; else hi = a; }
  const a = (lo + hi) / 2;
  const rAt = y => a * Math.acosh(Math.max(1, (H + a - y) / a));
  const yAt = r => H + a - a * Math.cosh(r / a);
  return { a, rAt, yAt, slope: y => (rAt(y + 0.01) - rAt(y - 0.01)) / 0.02 };
}
// blocks along one continuous rising spiral. Returns [{x,y,z,th,r,lean,len,h,t,i}] in laying order.
export function spiralBlocks({ R0 = 2.3, H = 2.5, bh = 0.42, len = 0.66, T = 0.34, rMin = 0.38 } = {}) {
  const C = catenary(R0, H), out = [];
  let th = 0, i = 0;
  for (;;) {
    const yc = bh * 0.5 + (th / (Math.PI * 2)) * bh;
    if (yc > H - 0.05) break;
    const r = C.rAt(yc);
    if (r < rMin) break;
    const L = Math.min(len, r * 0.9), dth = L / r;
    const lean = Math.atan(-C.slope(yc));          // radians the block leans inward
    out.push({ x: Math.sin(th) * r, y: yc, z: Math.cos(th) * r, th, r, lean, len: L * 0.97, h: bh * 0.96, t: T, i: i++ });
    th += dth;
  }
  return { blocks: out, C };
}

// ---------- people + dogs ----------
// person in a fur-trimmed parka; faces +X. userData.walk(t, on), arms, legs, body, head
export function parkaPerson(kit, parent, [x, y, z] = [0, 0, 0], coat = 0x8a5a3a, seed = 0, { trim = 0xeee4cc, pants = 0x3a2e28 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.72, 0.12 * s); body.add(piv); kit.box(piv, [0.2, 0.62, 0.2], pants, [0, -0.72, 0]); kit.box(piv, [0.26, 0.16, 0.22], 0x5a4030, [0.03, -0.72, 0]); legs.push(piv); }
  kit.box(body, [0.5, 0.72, 0.56], coat, [0, 0.66, 0]);
  kit.box(body, [0.54, 0.08, 0.6], trim, [0, 0.62, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0xc98d62)); head.position.y = 1.56; head.castShadow = true; body.add(head);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), kit.mat(coat)); hood.position.set(-0.05, 1.56, 0); hood.rotation.z = 0.9; hood.castShadow = true; body.add(hood);
  const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 6, 14), kit.mat(trim)); ruff.position.set(0.09, 1.56, 0); ruff.rotation.y = Math.PI / 2; body.add(ruff);
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.3, 0.32 * s); body.add(piv); kit.box(piv, [0.17, 0.58, 0.17], coat, [0, -0.58, 0]); kit.box(piv, [0.19, 0.14, 0.19], trim, [0, -0.62, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => (a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45));
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  return g;
}
export function sit(v, h = 0) { v.userData.legs.forEach(l => (l.rotation.z = Math.PI / 2)); v.userData.body.position.y = -0.6 + h; }

// sled dog, faces +X. userData.run(t, k)
export function sledDog(kit, parent, color = 0xe9e5dc, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const dark = 0x5a5650;
  kit.box(g, [0.78, 0.34, 0.3], color, [0, 0.42, 0]);
  kit.box(g, [0.3, 0.3, 0.26], color, [0.45, 0.62, 0]);
  kit.box(g, [0.16, 0.12, 0.14], dark, [0.65, 0.58, 0]);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), kit.mat(dark)); e.position.set(0.42, 0.83, 0.08 * s); g.add(e); }
  const tail = new THREE.Group(); tail.position.set(-0.38, 0.55, 0); g.add(tail);
  const tm = kit.box(tail, [0.08, 0.34, 0.08], color, [0, 0, 0]); tm.rotation.z = 0.7;
  const legs = [];
  for (const [dx, dz] of [[0.28, 0.1], [0.28, -0.1], [-0.28, 0.1], [-0.28, -0.1]]) { const p = new THREE.Group(); p.position.set(dx, 0.42, dz); g.add(p); kit.box(p, [0.09, 0.4, 0.09], color, [0, -0.4, 0]); legs.push(p); }
  g.userData.run = (t, k = 1) => {
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 14 + seed + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.8 : 0)) * 0.7));
    tail.rotation.x = Math.sin(t * 9 + seed) * 0.4;
    g.children[0].position.y = 0.42 + k * Math.abs(Math.sin(t * 14 + seed)) * 0.05;
  };
  return g;
}
// wooden sled (runners + slats + lashed load). Faces +X; length 3.
export function sled(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  for (const s of [1, -1]) { kit.box(g, [3.0, 0.22, 0.08], 0x7a5434, [0, 0, 0.42 * s]); const tip = kit.box(g, [0.4, 0.08, 0.08], 0x7a5434, [1.55, 0.22, 0.42 * s]); tip.rotation.z = 0.6; }
  for (let k = 0; k < 9; k++) kit.box(g, [0.16, 0.05, 0.96], 0x9a6e44, [-1.3 + k * 0.32, 0.22, 0]);
  kit.box(g, [1.7, 0.45, 0.7], 0xb89a76, [-0.35, 0.27, 0]);
  kit.box(g, [1.3, 0.2, 0.5], 0x6e6a64, [-0.35, 0.72, 0]);
  for (let k = 0; k < 3; k++) kit.box(g, [0.05, 0.5, 0.74], 0x3a2e24, [-0.95 + k * 0.6, 0.27, 0]);
  return g;
}

// ---------- canvas textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
// wind-packed snow: faint streaky sastrugi
export function snowTexture(seed = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#eef3f8'; g.fillRect(0, 0, 256, 256);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${150 + R() * 40},${175 + R() * 40},${205 + R() * 30},${0.08 + R() * 0.12})`; g.fillRect(R() * 256, R() * 256, 20 + R() * 70, 1 + R() * 3); }
  for (let k = 0; k < 140; k++) { g.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.5})`; g.fillRect(R() * 256, R() * 256, 10 + R() * 40, 1 + R() * 2); }
  return mkTex(c);
}
// snow block face: layered, slightly blue, with tiny air pores
export function blockTexture(seed = 5) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#f7fafd'); gr.addColorStop(1, '#e3ecf5');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(170,195,225,${0.12 + R() * 0.1})`; g.fillRect(0, 10 + k * 20 + R() * 6, 128, 2); }
  for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(150,180,215,${0.2 + R() * 0.25})`; g.beginPath(); g.arc(R() * 128, R() * 128, 0.6 + R() * 1.4, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(140,170,205,0.55)'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 124);
  return mkTex(c);
}
// hide/fur pelt
export function hideTexture(seed = 7, base = '#8a6442') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 300; k++) { g.strokeStyle = `rgba(${60 + R() * 80},${40 + R() * 50},${20 + R() * 30},0.5)`; g.lineWidth = 1 + R(); const x = R() * 128, y = R() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + 4 + R() * 6); g.stroke(); }
  g.strokeStyle = 'rgba(40,25,10,0.6)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + 6, 128); g.stroke(); }
  return mkTex(c);
}
// vertical gradient for skies
export function gradTex(stops) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([k, col]) => gr.addColorStop(k, col)); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
