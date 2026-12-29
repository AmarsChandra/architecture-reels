// Mudhif helpers: follow-camera shots and screen-space overlays (copied from takienta-koutammakou/lib.js),
// marsh props (reeds, canoes, people), reed textures and parabolic-arch geometry.
import * as THREE from 'three';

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

// Overlay sprite in camera space: ox in -1..1 of half width, oy in the same units (frame top = 16/9), frac = height / frame width.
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

// ---------- textures ----------
const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const rnd = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// Woven reed mat: over-under strips
export function matTexture(base = [214, 184, 120]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const r = rnd(11), n = 8, w = 256 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const d = (r() - 0.5) * 26, hor = (i + j) % 2 === 0;
    g.fillStyle = `rgb(${base[0] + d},${base[1] + d},${base[2] + d * 0.6})`; g.fillRect(i * w, j * w, w, w);
    g.strokeStyle = 'rgba(90,60,20,0.35)'; g.lineWidth = 1.5;
    for (let q = 1; q < 4; q++) { g.beginPath(); if (hor) { g.moveTo(i * w, j * w + q * w / 4); g.lineTo(i * w + w, j * w + q * w / 4); } else { g.moveTo(i * w + q * w / 4, j * w); g.lineTo(i * w + q * w / 4, j * w + w); } g.stroke(); }
    g.fillStyle = 'rgba(70,45,15,0.35)'; g.fillRect(i * w, j * w + w - 3, w, 3); g.fillRect(i * w + w - 3, j * w, 3, w);
  }
  return texOf(c);
}
// Reed bundle skin: long vertical stalk lines
export function bundleTexture(horiz = false) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c9a862'; g.fillRect(0, 0, 128, 128);
  const r = rnd(5);
  for (let n = 0; n < 90; n++) { const x = r() * 128; g.strokeStyle = ['#a8874a', '#dcc283', '#8f7038'][n % 3]; g.lineWidth = 1 + r() * 2; g.beginPath(); if (horiz) { g.moveTo(0, x); g.lineTo(128, x + (r() - 0.5) * 4); } else { g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 4, 128); } g.stroke(); }
  return texOf(c);
}
// Square lattice with alpha holes (u,v in metres when repeat = 1/cell)
export function latticeTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#c4a160'; g.fillRect(0, 0, 128, 20); g.fillRect(0, 0, 20, 128);
  g.fillStyle = 'rgba(120,85,35,0.6)'; g.fillRect(0, 16, 128, 4); g.fillRect(16, 0, 4, 128);
  return texOf(c);
}
export function mudTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#8f7a58'; g.fillRect(0, 0, 256, 256);
  const r = rnd(7);
  for (let n = 0; n < 80; n++) { const x = r() * 256, y = r() * 256, rr = 8 + r() * 30; g.fillStyle = ['rgba(110,95,60,0.4)', 'rgba(120,140,70,0.3)', 'rgba(70,55,35,0.3)'][n % 3]; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); } }
  for (let n = 0; n < 500; n++) { g.fillStyle = n % 2 ? 'rgba(60,45,25,0.45)' : 'rgba(220,200,150,0.4)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
  return texOf(c);
}
export function waterTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5f9fb0'; g.fillRect(0, 0, 256, 256);
  const r = rnd(3);
  for (let n = 0; n < 160; n++) { const x = r() * 256, y = r() * 256, l = 10 + r() * 30; g.strokeStyle = n % 2 ? 'rgba(230,245,250,0.35)' : 'rgba(40,90,110,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke(); }
  return texOf(c);
}
// Carved relief: arched reed hut with tall bundle posts, sheep procession
export function reliefTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#c9b89a'; g.fillRect(0, 0, 1024, 512);
  const r = rnd(9);
  for (let n = 0; n < 900; n++) { g.fillStyle = n % 2 ? 'rgba(90,75,55,0.18)' : 'rgba(255,250,235,0.18)'; g.fillRect(r() * 1024, r() * 512, 3, 3); }
  g.strokeStyle = 'rgba(80,65,45,0.55)'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 484);
  g.beginPath(); g.moveTo(14, 450); g.lineTo(1010, 450); g.stroke();
  return texOf(c);
}

// ---------- parabolic arch geometry ----------
// Arch in the local YZ plane (x = 0): y = h (1 - (z/w)^2), z in [-w, w]. Tube of radius rad.
export class ParabolaCurve extends THREE.Curve {
  constructor(w, h) { super(); this.w = w; this.h = h; }
  getPoint(s, target = new THREE.Vector3()) { const z = (s * 2 - 1) * this.w; return target.set(0, this.h * (1 - (z / this.w) ** 2), z); }
}
export function archGeo(w, h, rad, seg = 40) { return new THREE.TubeGeometry(new ParabolaCurve(w, h), seg, rad, 8, false); }
// Mat panel between x0 and x1 following the parabola offset by `off`; vertices row-major along s so drawRange unrolls it from one side.
export function matPanelGeo(w, h, x0, x1, off = 0.3, M = 28) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= M; i++) {
    const z = (i / M * 2 - 1) * w, y = h * (1 - (z / w) ** 2);
    let nz = 2 * h * z / (w * w), ny = 1; const l = Math.hypot(nz, ny); nz /= l; ny /= l;
    for (const x of [x0, x1]) { pos.push(x, y + ny * off, z + nz * off); uv.push((x - x0) / 1.2, i / M * 6); }
  }
  for (let i = 0; i < M; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Parabolic end shape (in XY, facing +Z) with an optional door hole; UVs in metres.
export function parabolaShape(w, h, door = null, seg = 30) {
  const s = new THREE.Shape();
  for (let i = 0; i <= seg; i++) { const x = (i / seg * 2 - 1) * w, y = h * (1 - (x / w) ** 2); i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.lineTo(-w, 0);
  if (door) { const [dw, dh] = door, hp = new THREE.Path(); hp.moveTo(-dw / 2, 0.01); hp.lineTo(dw / 2, 0.01); hp.lineTo(dw / 2, dh); hp.lineTo(-dw / 2, dh); hp.lineTo(-dw / 2, 0.01); s.holes.push(hp); }
  return s;
}

// ---------- people ----------
// Person in a long robe (dishdasha / abaya), faces +X. userData.walk(t, on), work(t), arms, legs, body, head
export function folk(kit, parent, robe = 0xe8e4da, seed = 0, { skin = 0x8a5a3c, head = null, legsC = null } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.1 * s); body.add(piv); kit.box(piv, [0.15, 0.74, 0.15], legsC ?? robe, [0, -0.76, 0]); kit.box(piv, [0.22, 0.07, 0.14], 0x3a2a1e, [0.03, -0.78, 0]); legs.push(piv); }
  // robe: upper body + flared skirt to the shins
  kit.box(body, [0.4, 0.62, 0.46], robe, [0, 0.82, 0]);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.62, 8), kit.mat(robe)); skirt.position.y = 0.52; skirt.scale.z = 1.1; skirt.castShadow = true; body.add(skirt);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); hd.castShadow = true; headG.add(hd);
  if (head) {   // head scarf / wrap covering the top and back of the head
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, Math.PI * 0.55, Math.PI * 1.9 - Math.PI * 0.45, 0, Math.PI * 0.62), kit.mat(head)); sc.rotation.y = Math.PI; headG.add(sc);
    const tail = kit.box(headG, [0.12, 0.3, 0.3], head, [-0.1, -0.32, 0]);
  } else { const hair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), kit.mat(0x1c1410)); headG.add(hair); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.27 * s); body.add(piv); kit.box(piv, [0.13, 0.6, 0.13], robe, [0, -0.6, 0]); kit.box(piv, [0.11, 0.11, 0.11], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.45));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.4; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  g.userData.work = (t, sp = 6) => {
    legs.forEach(l => (l.rotation.z = 0));
    arms.forEach((a, i) => { a.rotation.z = 1.1 + Math.sin(t * sp + seed + i * 1.6) * 0.35; a.rotation.x = 0; });
    body.position.y = 0;
  };
  return g;
}

// Long thin marsh canoe with an upturned prow, faces +X. Includes a standing poler. userData.pole(t)
export function canoe(kit, parent, robe = 0xe8e4da, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const hullM = kit.mat(0x3a2a20);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.32, 0.7), hullM); hull.position.y = 0.05; hull.castShadow = true; g.add(hull);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.2, 4), hullM); p.rotation.z = -s * Math.PI / 2 + s * 0.35; p.position.set(s * 2.9, 0.25, 0); p.scale.z = 0.6; g.add(p); }
  kit.box(g, [3.6, 0.04, 0.5], 0xb08a50, [0, 0.2, 0]);
  const man = folk(kit, g, robe, seed, { head: 0xf2f0ea }); man.position.set(-1.6, 0.2, 0); man.scale.setScalar(0.95);
  const pole = kit.rod(g, [0, 0, 0], [0, 4.4, 0], 0.035, 0x6b4a2e);
  g.userData.pole = t => {
    const c = Math.sin(t * 1.6 + seed);
    pole.position.set(-1.4 + c * 0.3, -1.4, 0.35); pole.rotation.set(0.15, 0, -0.35 + c * 0.25);
    man.userData.arms.forEach((a, i) => (a.rotation.z = 1.9 + c * 0.4 + i * 0.2));
  };
  return g;
}

// Water buffalo grazing/wading (background context), faces +X
export function buffalo(kit, parent, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const c = 0x2a2626;
  kit.box(g, [1.7, 0.85, 0.85], c, [0, 0.55, 0]);
  const head = new THREE.Group(); head.position.set(0.95, 0.95, 0); g.add(head);
  kit.box(head, [0.5, 0.42, 0.42], c, [0.15, -0.3, 0]);
  for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 5, 10, Math.PI), kit.mat(0x4a4038)); h.position.set(0.05, 0.02, 0.18 * s); h.rotation.set(0, s * 0.4, Math.PI * 0.6); head.add(h); }
  g.userData.head = head;
  return g;
}

// Low reed hut (small family house) with a parabolic profile, faces +X along its axis
export function reedHut(kit, parent, matMat, bundleMat, len = 5, w = 1.6, h = 2.4) {
  const g = new THREE.Group(); parent.add(g);
  const n = Math.max(3, Math.round(len / 1.1) | 1);
  for (let k = 0; k < n; k++) { const a = new THREE.Mesh(archGeo(w, h, 0.12, 16), bundleMat); a.position.x = -len / 2 + k * len / (n - 1); a.castShadow = true; g.add(a); }
  const p = new THREE.Mesh(matPanelGeo(w, h, -len / 2, len / 2, 0.1, 14), matMat); p.castShadow = p.receiveShadow = true; g.add(p);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.ShapeGeometry(parabolaShape(w, h, s > 0 ? [0.7, 1.3] : null, 14)), matMat); e.rotation.y = s * Math.PI / 2; e.position.x = s * len / 2; g.add(e); }
  return g;
}
