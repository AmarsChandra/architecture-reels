// Yoyogi helpers. withFollow / screenPlace / toScreen / inst copied from su-nuraxi/lib.js; the rest is new.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, fov } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in units of the half frame WIDTH (frame top is oy = 16/9).
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

function mkTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const rnd = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

export function grassTexture(seed = 3, base = '#7fa25a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256); const R = rnd(seed);
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${60 + R() * 60},${110 + R() * 50},${40 + R() * 30},${0.2 + R() * 0.25})`; g.beginPath(); g.arc(R() * 256, R() * 256, 6 + R() * 20, 0, 7); g.fill(); }
  for (let k = 0; k < 1400; k++) { g.strokeStyle = `rgba(${40 + R() * 90},${90 + R() * 80},${30 + R() * 40},0.7)`; g.lineWidth = 1; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 5); g.stroke(); }
  return mkTex(c);
}
// square paving slabs (one tile = 4 x 4 slabs)
export function paveTexture(seed = 5, tone = [214, 206, 192]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); const R = rnd(seed);
  g.fillStyle = '#9d968a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = (R() - 0.5) * 22; g.fillStyle = `rgb(${tone[0] + v},${tone[1] + v},${tone[2] + v})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(90,85,75,${R() * 0.12})`; g.fillRect(R() * 256, R() * 256, 2, 2); }
  return mkTex(c);
}
// rippled pool water with lane-floor stripes
export function waterTexture(seed = 9) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); const R = rnd(seed);
  g.fillStyle = '#3fa6cf'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 260; k++) { g.strokeStyle = `rgba(${200 + R() * 55},${240},${255},${0.18 + R() * 0.3})`; g.lineWidth = 1 + R() * 2.5; const x = R() * 256, y = R() * 256, w = 10 + R() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4 - R() * 4, x + w, y); g.stroke(); }
  for (let k = 0; k < 140; k++) { g.fillStyle = `rgba(20,90,140,${0.12 + R() * 0.15})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 10, 2 + R() * 4, 0, 0, 7); g.fill(); }
  return mkTex(c);
}
// roof plates: seams along the hanging direction (u -> V), plate joints across
export function roofTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#9aa3ab'); gr.addColorStop(0.5, '#c3cbd1'); gr.addColorStop(1, '#a4adb5');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  g.fillStyle = '#4c555d'; g.fillRect(0, 0, 5, 128);
  g.fillStyle = 'rgba(60,66,72,0.5)'; g.fillRect(0, 62, 64, 3);
  return mkTex(c);
}
export function concreteTexture(seed = 11) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); const R = rnd(seed);
  g.fillStyle = '#cfc8bb'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 400; k++) { const v = 150 + R() * 70; g.fillStyle = `rgba(${v},${v - 4},${v - 12},0.35)`; g.fillRect(R() * 128, R() * 128, 1 + R() * 3, 1 + R() * 3); }
  g.fillStyle = 'rgba(90,85,78,0.45)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32, 128, 1.5); g.fillRect(0, 0, 1.5, 128); g.fillRect(64, 0, 1.5, 128);
  return mkTex(c);
}
// city facade with window grid
export function facadeTexture(seed = 13) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); const R = rnd(seed);
  g.fillStyle = '#c9ced4'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 70 + R() * 50; g.fillStyle = `rgb(${v},${v + 15},${v + 30})`; g.fillRect(i * 16 + 3, j * 16 + 4, 10, 9); }
  return mkTex(c);
}

// unit rod (height 1 along +Y from origin) positioned between A and B each frame
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
export function unitRod(parent, r, material, seg = 8) {
  const geo = new THREE.CylinderGeometry(r, r, 1, seg); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = true; parent.add(m); return m;
}
export function setRod(m, a, b, k = 1) {
  _A.copy(a); _B.copy(b).sub(_A); const len = _B.length() * k;
  m.visible = len > 1e-3; if (!m.visible) return;
  m.position.copy(_A); m.quaternion.setFromUnitVectors(_Y, _B.normalize()); m.scale.set(1, len, 1);
}

// Swimmer built lying along +X (head at +X). userData.stroke(t), .stand(k): k=1 upright on block
const CAPS = [0xf2c14e, 0xe86a5c, 0x4f8fd6, 0xffffff, 0x6cc3a0, 0x9b7fd1, 0x3a3f47, 0xff9a3c];
export function swimmer(kit, parent, seed = 0) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); parent.add(g);
  const skin = [0xd9a47a, 0xb07850, 0xe8c09a][seed % 3], suit = [0x1f3a68, 0x222222, 0x6a1f2a, 0x1d5a4a][seed % 4];
  kit.box(body, [0.9, 0.34, 0.42], suit, [0, -0.17, 0]);                   // torso (centre at origin)
  kit.box(body, [0.25, 0.3, 0.38], skin, [0.55, -0.15, 0]);                 // shoulders/neck
  kit.box(body, [0.9, 0.22, 0.3], skin, [-0.85, -0.11, 0]);                 // legs
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(CAPS[seed % CAPS.length])); head.position.set(0.86, 0, 0); head.castShadow = true; body.add(head);
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0.55, 0, 0.26 * s); body.add(piv); kit.box(piv, [0.12, 0.7, 0.12], skin, [0, -0.7, 0]); arms.push(piv); }
  g.userData.stroke = (t, sp = 7) => { arms.forEach((a, i) => { a.rotation.z = t * sp + i * Math.PI; }); body.rotation.x = Math.sin(t * sp) * 0.25; };
  g.userData.stand = k => { body.rotation.z = k * Math.PI / 2; body.position.y = k * 0.95 + 0.17 * (1 - k); if (k > 0.5) arms.forEach(a => (a.rotation.z = Math.PI / 2)); };
  g.userData.arms = arms; g.userData.body = body;
  return g;
}

// Modern person with arms (faces +X). userData.walk(t,on), .wave(t)
const SHIRTS = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47, 0xff9a3c, 0x2d6a8f];
export function walker(kit, parent, seed = 0, shirt = null) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); parent.add(g);
  const sh = shirt ?? SHIRTS[seed % SHIRTS.length];
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.85, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.85, 0.17], 0x2d3a46, [0, -0.85, 0]); legs.push(piv); }
  kit.box(body, [0.3, 0.62, 0.44], sh, [0, 0.85, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat([0xc99a72, 0x8d5f3f, 0xe8c09a][seed % 3])); head.position.y = 1.66; head.castShadow = true; body.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), kit.mat(0x221a14)); hair.position.y = 1.68; body.add(hair);
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.42, 0.28 * s); body.add(piv); kit.box(piv, [0.12, 0.6, 0.12], sh, [0, -0.6, 0]); arms.push(piv); }
  g.userData = { body, arms, legs };
  g.userData.walk = (t, on = true, sp = 7) => { const k = on ? 1 : 0; legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5)); arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; }); body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; };
  return g;
}

// Gus accessories
export function goggles(kit, gus) {
  const g = new THREE.Group(); gus.add(g);
  const lens = kit.mat(0x1d2b3a, { roughness: 0.2, metalness: 0.4 }), strap = kit.mat(0x2e6fd6);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), lens); e.rotation.x = Math.PI / 2; e.position.set(0.84, 1.28, 0.2 * s); g.add(e); }
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 6, 20), strap); band.rotation.y = Math.PI / 2; band.position.set(0.68, 1.27, 0); band.scale.set(1, 0.8, 1); g.add(band);
  return g;
}
export function medal(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const gold = kit.mat(0xf2c033, { metalness: 0.6, roughness: 0.3, emissive: 0x553a00, emissiveIntensity: 0.5 });
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), gold); d.rotation.z = Math.PI / 2; d.position.set(0, -0.38, 0); d.castShadow = true; g.add(d);
  for (const s of [1, -1]) kit.box(g, [0.05, 0.4, 0.06], 0x2e6fd6, [0, -0.4, 0.08 * s]).rotation.x = -0.25 * s;
  return g;
}
