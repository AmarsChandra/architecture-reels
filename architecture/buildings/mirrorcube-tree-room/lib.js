// Mirrorcube helpers: follow-camera shots, screen-space overlays (copied from takienta/lib.js),
// forest textures, people, reindeer, small birds, wall panels with holes and a rope bridge curve.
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

export function mossTexture(seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#6f7d45'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) { const v = r(); g.fillStyle = v < 0.3 ? '#56652f' : v < 0.55 ? '#8a8f50' : v < 0.7 ? '#7a6a44' : v < 0.85 ? '#4a5a2a' : '#9aa060'; const s = 3 + r() * 10; g.beginPath(); g.arc(r() * 256, r() * 256, s, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(150,110,70,0.55)'; g.lineWidth = 1.2;
  for (let i = 0; i < 500; i++) { const x = r() * 256, y = r() * 256, a = r() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); }
  return texOf(c);
}
export function barkTexture(seed = 3) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'), r = rnd(seed);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#c0703e'); gr.addColorStop(0.5, '#9a5a36'); gr.addColorStop(1, '#5e4434');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 260; i++) { const x = r() * 128, y = r() * 512, w = 6 + r() * 16, h = 10 + r() * 30; g.fillStyle = r() < 0.5 ? 'rgba(60,38,26,0.55)' : 'rgba(210,140,90,0.35)'; g.fillRect(x, y, w, h); }
  g.strokeStyle = 'rgba(40,26,18,0.7)'; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const x = r() * 128; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) g.lineTo(x + (r() - 0.5) * 8, y); g.stroke(); }
  return texOf(c);
}
export function needleTexture(seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#2f5a34'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { const v = r(); g.strokeStyle = v < 0.4 ? '#244a2a' : v < 0.75 ? '#3d6e3e' : '#4f8048'; g.lineWidth = 1.5; const x = r() * 128, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + 4 + r() * 6); g.stroke(); }
  return texOf(c);
}
export function plyTexture(seed = 11) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#e2c79a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const y = r() * 256; g.strokeStyle = r() < 0.5 ? 'rgba(170,120,70,0.35)' : 'rgba(250,225,180,0.5)'; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 3); g.stroke(); }
  g.strokeStyle = 'rgba(120,85,50,0.6)'; g.lineWidth = 2; for (const p of [0, 128]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke(); }
  return texOf(c);
}
// bird-visible film: thin glowing grid lines (alpha texture drawn in colour)
export function filmTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(190,120,255,1)'; g.lineWidth = 6;
  for (let k = -256; k < 512; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); }
  g.strokeStyle = 'rgba(120,230,255,0.9)'; g.lineWidth = 3;
  for (let k = 0; k < 256; k += 32) { g.beginPath(); g.moveTo(0, k + 16); g.lineTo(256, k + 16); g.stroke(); }
  return texOf(c);
}
export function zebraTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#16161a';
  for (let k = 0; k < 6; k++) {
    const y = k * 43 + 6; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.045 + k * 1.7) * 9);
    for (let x = 256; x >= 0; x -= 16) g.lineTo(x, y + 18 + Math.sin(x * 0.05 + k * 2.3) * 7);
    g.closePath(); g.fill();
  }
  return texOf(c);
}

// ---------- characters ----------
// Person in jacket + trousers, faces +X. userData.walk(t, on), wave(t, arm)
export function folk(kit, parent, top = 0x3f6fa8, seed = 0, { skin = 0xe8b894, hair = 0x6b4a2a, legsC = 0x2e3440, hat = null } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.8, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.76, 0.17], legsC, [0, -0.78, 0]); kit.box(piv, [0.26, 0.09, 0.17], 0x2a2018, [0.04, -0.8, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.62, 0.5], top, [0, 0.8, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.6, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), kit.mat(hat ?? hair)); headG.add(hm);
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.36, 0.29 * s); body.add(piv); kit.box(piv, [0.13, 0.58, 0.13], top, [0, -0.58, 0]); kit.box(piv, [0.11, 0.11, 0.11], skin, [0, -0.64, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  g.userData.wave = (t, i = 0) => { const a = arms[i]; a.rotation.x = -2.6 * (i ? -1 : 1) + Math.sin(t * 10) * 0.35; a.rotation.z = 0; };
  return g;
}
export function reindeer(kit, parent, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.4, 0.6, 0.55], 0x7a6656, [0, 0.85, 0]);
  kit.box(g, [0.5, 0.5, 0.5], 0xe6dfd2, [0.55, 0.95, 0]);
  const head = new THREE.Group(); head.position.set(0.85, 1.35, 0); g.add(head);
  kit.box(head, [0.45, 0.25, 0.24], 0x6a5646, [0.15, -0.05, 0]);
  const am = kit.mat(0xd9ccb4);
  for (const s of [1, -1]) {
    kit.rod(head, [0, 0.08, 0.08 * s], [-0.15, 0.6, 0.3 * s], 0.025, 0, { material: am });
    kit.rod(head, [-0.15, 0.6, 0.3 * s], [0.1, 0.85, 0.35 * s], 0.02, 0, { material: am });
    kit.rod(head, [-0.08, 0.4, 0.2 * s], [0.18, 0.55, 0.18 * s], 0.02, 0, { material: am });
  }
  const legs = [];
  for (const [dx, dz] of [[0.5, 0.18], [0.5, -0.18], [-0.5, 0.18], [-0.5, -0.18]]) { const p = new THREE.Group(); p.position.set(dx, 0.85, dz); g.add(p); kit.box(p, [0.1, 0.85, 0.1], 0x5a4a3c, [0, -0.85, 0]); legs.push(p); }
  g.userData.walk = (t, k = 1) => { legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + seed + (i % 2 ? Math.PI : 0)) * 0.4)); head.rotation.z = (1 - k) * -0.6 + Math.sin(t * 2 + seed) * 0.08; };
  return g;
}
// small forest bird (faces +X): .flap(t)
export function smallBird(kit, parent, col = 0x3b3f4a) {
  const g = new THREE.Group(); parent.add(g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), kit.mat(col)); b.scale.set(1.6, 0.9, 0.9); g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), kit.mat(col)); h.position.set(0.2, 0.06, 0); g.add(h);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 5), kit.mat(0xf2b632)); bk.rotation.z = -Math.PI / 2; bk.position.set(0.32, 0.05, 0); g.add(bk);
  const wings = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(0, 0.04, 0.06 * s); g.add(p); const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.32), kit.mat(0x2a2d36)); w.position.z = 0.16 * s; p.add(w); p.userData.side = s; return p; });
  g.userData.flap = (t, ph = 0) => wings.forEach(w => (w.rotation.x = Math.sin(t * 26 + ph) * 0.9 * w.userData.side));
  return g;
}

// ---------- geometry helpers ----------
// Rect [x0,x1,y0,y1] minus holes -> list of rects (grid subdivision)
export function rectsMinus(R, holes) {
  const xs = [...new Set([R[0], R[1], ...holes.flatMap(h => [h[0], h[1]])])].sort((a, b) => a - b);
  const ys = [...new Set([R[2], R[3], ...holes.flatMap(h => [h[2], h[3]])])].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (holes.some(h => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3])) continue;
    out.push([xs[i], xs[i + 1], ys[j], ys[j + 1]]);
  }
  return out;
}
// plane geometry for rect with UVs in face coords (face spans [-H,H])
export function rectGeo([x0, x1, y0, y1], H) {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + H) / (2 * H), (p.getY(i) + H) / (2 * H));
  return g;
}
// quadratic sag curve between a and b
export function sagPoint(a, b, sag, k) { const p = a.clone().lerp(b, k); p.y -= sag * 4 * k * (1 - k); return p; }
