// Bandiagara helpers: follow-camera shots with a post hook, screen-space overlays, Sahel props and
// earth / thatch / sandstone textures. (follow, screenPlace and props copied from tiebele-painted-houses/lib.js)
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

// Scale a box geometry's u coordinate (so a repeating texture tiles along its length) and shift it.
export function tileU(geo, rep, shift = 0) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep + shift); return geo; }

// ---------- village props ----------
export function baobab(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const bm = kit.mat(0x8f7b68);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 6, 9), bm); t.position.y = 3; t.castShadow = true; g.add(t);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05, b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 3.2, 6), bm);
    b.position.set(Math.cos(a) * 1.2, 7, Math.sin(a) * 1.2); b.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); b.castShadow = true; g.add(b);
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), kit.mat(0x7f9a4a)); l.position.set(Math.cos(a) * 2.4, 8.4, Math.sin(a) * 2.4); l.castShadow = true; g.add(l);
  }
  return g;
}
export function acacia(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 3.4, 6), kit.mat(0x6b5440)); t.position.y = 1.7; t.rotation.z = 0.12; t.castShadow = true; g.add(t);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.8, 0.9, 9), kit.mat(0x6f8f3e)); c.position.set(0.3, 3.6, 0); c.castShadow = true; g.add(c);
  return g;
}
const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
export function earthTexture(base = '#a8683f') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 160; n++) { g.fillStyle = n % 3 ? 'rgba(70,40,20,0.18)' : 'rgba(230,200,120,0.45)'; const x = r() * 128, y = r() * 128; if (n % 3) g.fillRect(x, y, 3, 3); else { g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillRect(0, 0, 7, 1.2); g.restore(); } }
  return texOf(c);
}
export function thatchTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c3a160'; g.fillRect(0, 0, 128, 128);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 380; n++) { const x = r() * 128, y = r() * 128; g.strokeStyle = ['#a8874a', '#d6b878', '#8f7038'][n % 3]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 14 + r() * 18); g.stroke(); }
  return texOf(c);
}
// Sand / dust ground (one tile = ~9 m)
export function groundTexture(base = '#d4ab78') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 90; n++) { const x = r() * 256, y = r() * 256, rr = 6 + r() * 26; g.fillStyle = ['rgba(170,120,70,0.3)', 'rgba(240,210,160,0.35)', 'rgba(140,100,60,0.22)'][n % 3]; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); } }
  for (let n = 0; n < 500; n++) { g.fillStyle = n % 2 ? 'rgba(110,75,40,0.4)' : 'rgba(250,230,190,0.5)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
  return texOf(c);
}
// Sandstone: soft horizontal strata (shared band pattern, shifted per seed); front faces add dark rain streaks.
export function cliffTexture(seed = 1, streaks = true) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  let s = 4242; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const cols = ['#c98d5a', '#c18452', '#cf9662', '#b97b4b', '#c88a56', '#d49d68'];
  const shift = seed * 37;
  let y = -shift; while (y < 512) { const h = 14 + r() * 40; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(0, y, 128, h); g.fillStyle = 'rgba(90,55,30,0.22)'; g.fillRect(0, y + h - 2, 128, 2); y += h; }
  if (streaks) {
    let q = seed * 977 + 3; const rq = () => ((q = (q * 16807) % 2147483647) / 2147483647);
    for (let n = 0; n < 4; n++) { const x = rq() * 120, w = 6 + rq() * 14, y0 = rq() * 200; const gr = g.createLinearGradient(0, y0, 0, y0 + 300); gr.addColorStop(0, 'rgba(60,40,32,0.45)'); gr.addColorStop(1, 'rgba(60,40,32,0)'); g.fillStyle = gr; g.fillRect(x, y0, w, 300); }
    g.fillStyle = 'rgba(70,45,25,0.35)'; g.fillRect(rq() * 126, 0, 2, 512);
  }
  return texOf(c);
}
