// Isfahan pigeon towers helpers: follow-camera shots with a post hook, screen-space overlays,
// instancing, and canvas textures (dry earth, mud brick, nest holes). withFollow / screenPlace / toScreen / inst
// copied from bandiagara-cliff-villages/lib.js.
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

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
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

const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = RepeatW; t.anisotropy = 4; return t; };
const RepeatW = THREE.RepeatWrapping;
const rnd = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

// Dry, cracked plain (one tile ~ 8 m)
export function dryGroundTexture(base = '#d9b98a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const r = rnd(5);
  for (let n = 0; n < 70; n++) { const x = r() * 256, y = r() * 256, rr = 8 + r() * 26; g.fillStyle = ['rgba(180,140,95,0.3)', 'rgba(245,220,180,0.35)', 'rgba(160,120,80,0.2)'][n % 3]; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); } }
  g.strokeStyle = 'rgba(110,80,50,0.55)'; g.lineWidth = 1.6;
  for (let n = 0; n < 60; n++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  for (let n = 0; n < 400; n++) { g.fillStyle = n % 2 ? 'rgba(120,85,50,0.4)' : 'rgba(250,235,200,0.5)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
  return texOf(c);
}
// Tilled field soil with furrow lines
export function soilTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#9a6e48'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(70,45,25,0.45)'; g.fillRect(0, y, 128, 5); g.fillStyle = 'rgba(200,160,110,0.35)'; g.fillRect(0, y + 8, 128, 3); }
  const r = rnd(9); for (let n = 0; n < 200; n++) { g.fillStyle = n % 2 ? 'rgba(60,40,20,0.35)' : 'rgba(220,190,140,0.4)'; g.fillRect(r() * 128, r() * 128, 2, 2); }
  return texOf(c);
}
// Sun-dried mud brick courses (one tile = 1 m x 1 m: 4 courses)
export function mudBrickTexture(base = '#c49a6c') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#9c7650'; g.fillRect(0, 0, 128, 128);
  const r = rnd(13), cols = ['#c49a6c', '#bd9263', '#caa274', '#b88c5e'];
  for (let row = 0; row < 4; row++) for (let k = -1; k < 4; k++) { const x = k * 36 + (row % 2) * 18, y = row * 32; g.fillStyle = cols[Math.floor(r() * 4)]; g.fillRect(x + 2, y + 2, 32, 28); g.fillStyle = 'rgba(255,240,210,0.18)'; g.fillRect(x + 2, y + 2, 32, 4); }
  for (let n = 0; n < 160; n++) { g.fillStyle = n % 2 ? 'rgba(90,60,35,0.3)' : 'rgba(240,215,180,0.35)'; g.fillRect(r() * 128, r() * 128, 2, 2); }
  return texOf(c);
}
// Smooth lime/gypsum plaster
export function plasterTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#efe2c6'; g.fillRect(0, 0, 64, 64);
  const r = rnd(3); for (let n = 0; n < 60; n++) { g.fillStyle = 'rgba(200,180,140,0.25)'; g.fillRect(r() * 64, r() * 64, 3, 1); }
  return texOf(c);
}
// Nest holes in a checkerboard (one tile = 1 m x 1 m, 4 holes)
export function nestTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c9a274'; g.fillRect(0, 0, 128, 128);
  const r = rnd(21); for (let n = 0; n < 120; n++) { g.fillStyle = n % 2 ? 'rgba(120,85,55,0.25)' : 'rgba(240,220,190,0.3)'; g.fillRect(r() * 128, r() * 128, 2, 2); }
  // checkerboard: two rows per tile, columns offset by half
  const H = [[16, 20], [80, 20], [48, 84], [112, 84]];
  for (const [x, y] of H) {
    g.fillStyle = '#e6c99c'; g.fillRect(x - 17, y + 16, 34, 6);       // sill
    g.fillStyle = '#2b1a10'; g.beginPath(); g.moveTo(x - 13, y + 16); g.lineTo(x - 13, y - 4); g.arc(x, y - 4, 13, Math.PI, 0); g.lineTo(x + 13, y + 16); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 17, y + 22, 34, 3);
  }
  return texOf(c);
}

// ---------- props ----------
export function poplar(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 5), kit.mat(0x7a5e44)); t.position.y = 0.8; g.add(t);
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 7), kit.mat(0x6f9a4a)); c.position.y = 4.4; c.castShadow = true; g.add(c);
  return g;
}
export function donkeyCart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const wood = kit.mat(0x8a6040), grey = kit.mat(0x8b8078), dark = kit.mat(0x3a302a);
  // cart bed + sides
  kit.box(g, [2.2, 0.15, 1.3], 0, [-1.2, 0.75, 0], { material: wood });
  for (const [w, d, x, z] of [[2.2, 0.08, -1.2, 0.62], [2.2, 0.08, -1.2, -0.62], [0.08, 1.3, -2.28, 0]]) kit.box(g, [w, 0.4, d], 0, [x, 0.9, z], { material: wood });
  const wheels = [];
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 12), dark); w.rotation.x = Math.PI / 2; w.position.set(-1.2, 0.55, 0.75 * s); w.castShadow = true; g.add(w); wheels.push(w); }
  for (const s of [1, -1]) kit.box(g, [1.6, 0.07, 0.07], 0, [0.6, 0.85, 0.45 * s], { material: wood });
  // donkey
  const d = new THREE.Group(); d.position.set(1.4, 0, 0); g.add(d);
  kit.box(d, [1.2, 0.55, 0.5], 0, [0, 0.75, 0], { material: grey });
  const neck = kit.box(d, [0.3, 0.6, 0.28], 0, [0.6, 1.05, 0], { material: grey }); neck.rotation.z = -0.5;
  kit.box(d, [0.5, 0.28, 0.3], 0, [0.9, 1.3, 0], { material: grey });
  for (const s of [1, -1]) { const e = kit.box(d, [0.08, 0.32, 0.08], 0, [0.78, 1.5, 0.1 * s], { material: dark }); e.rotation.x = 0.2 * s; }
  const legs = [];
  for (const [dx, dz] of [[0.45, 0.18], [0.45, -0.18], [-0.45, 0.18], [-0.45, -0.18]]) { const l = new THREE.Group(); l.position.set(dx, 0.5, dz); d.add(l); kit.box(l, [0.1, 0.5, 0.1], 0, [0, -0.5, 0], { material: dark }); legs.push(l); }
  // load: fertiliser baskets
  const load = []; for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.4, 10), kit.mat(0xb08a4a)); b.position.set(-0.6 - k * 0.65, 1.05, 0); b.castShadow = true; g.add(b); load.push(b); }
  g.userData = { wheels, legs, load, walk(t, on = true) { legs.forEach((l, k) => (l.rotation.z = on ? Math.sin(t * 9 + k * 1.6) * 0.45 : 0)); wheels.forEach(w => (w.rotation.y = on ? -t * 3 : 0)); } };
  return g;
}
