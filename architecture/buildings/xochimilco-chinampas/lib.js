// Xochimilco chinampas helpers. withFollow / liveLabel / placeHud / colorGeo / colorMesh / vcMat copied from
// uros-floating-islands/lib.js; willows, boats and textures below are new.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look}; plus post-apply hooks (run after the camera is placed) ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- text sprite whose text can change (counters) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- HUD: keep an overlay sprite at a fixed screen spot (NDC sx, sy), height = frac of frame height ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- merged, vertex-coloured geometry: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, rx?, ry?, rz?, geo?}] ----------
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    const g = (b.geo ? b.geo.clone() : new THREE.BoxGeometry(...b.s)).toNonIndexed();
    if (b.geo && b.s) g.scale(...b.s);
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0, b.order || 'XYZ'); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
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
export const vcMat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: 0, flatShading: !!opts.flat, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
export function colorMesh(parent, list, material) {
  const m = new THREE.Mesh(colorGeo(list), material || vcMat()); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- textures ----------
const R = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
export { R as seeded };
// canal water: green-blue with light streaks; repeat-wrapped so the offset can scroll
export function waterTexture(seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = '#4f8f86'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 80; k++) {
    const x = r() * 256, y = r() * 256, w = 14 + r() * 40, h = 1.5 + r() * 2.5, lite = r() < 0.6;
    g.fillStyle = lite ? `rgba(170,220,205,${0.15 + r() * 0.2})` : `rgba(30,80,70,${0.12 + r() * 0.15})`;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, h, 0, 0, Math.PI * 2); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// woven reed fence: horizontal over-under strips
export function weaveTexture(seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = '#b89a55'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 32) {
    const o = (y / 16) % 2 ? 16 : 0;
    g.fillStyle = `rgba(230,205,130,${0.6 + r() * 0.3})`; g.fillRect(x + o, y + 2, 26, 12);
    g.fillStyle = 'rgba(80,60,25,0.6)'; g.fillRect(x + o + 26, y, 6, 16);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// soil: dark speckled earth with furrow lines along u
export function soilTexture(base = '#5b4632', seed = 11) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(30,20,12,0.45)' : 'rgba(140,110,80,0.35)'; g.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- ahuejote willow: tall, slim, columnar crown; base at y=0. Returns {g, crown} ----------
const trunkGeo = new THREE.CylinderGeometry(0.13, 0.2, 1, 6); trunkGeo.translate(0, 0.5, 0);
const crownGeo = new THREE.IcosahedronGeometry(1, 0);
export function willowGeo(seed, h = 8) {
  const r = R(seed), L = [];
  L.push({ geo: trunkGeo, s: [1, h * 0.55, 1], p: [0, 0, 0], c: 0x6b5a45 });
  const n = 4;
  for (let k = 0; k < n; k++) {
    const y = h * (0.38 + k * 0.15), s = 0.95 - k * 0.13;
    L.push({ geo: crownGeo, s: [s * (0.9 + r() * 0.2), h * 0.15, s * (0.9 + r() * 0.2)], p: [(r() - 0.5) * 0.2, y, (r() - 0.5) * 0.2], ry: r() * 3, c: [0x5f8a3a, 0x6f9a44, 0x557d33, 0x7aa64c][(k + (r() * 4 | 0)) % 4] });
  }
  return colorGeo(L);
}

// ---------- flat boat (punt): flat hull along local x, deck at y ~0.55 ----------
export function flatBoat(kit, parent, { L = 7, W = 2.2, hull = 0x8a5a3a, trim = 0x2f7f9a, load = true, seed = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g); const r = R(seed);
  kit.box(g, [L, 0.5, W], hull, [0, 0.05, 0]);
  kit.box(g, [L * 0.98, 0.14, W * 1.04], trim, [0, 0.5, 0]);
  for (const s of [-1, 1]) kit.box(g, [0.25, 0.3, W * 0.9], hull, [s * L * 0.49, 0.62, 0]);
  if (load) {
    const veg = [0x4f9a3a, 0xd94a3a, 0xf2b632, 0x6fbf4a, 0xe57a2b];
    for (let k = 0; k < 5; k++) {
      const x = -L * 0.3 + k * L * 0.13;
      kit.box(g, [0.9, 0.5, 0.9], 0xa07848, [x, 0.6, (k % 2 ? -0.4 : 0.4)]);
      kit.box(g, [0.75, 0.22, 0.75], veg[(k + seed) % 5], [x, 1.1, (k % 2 ? -0.4 : 0.4)]);
    }
  }
  return g;
}
// ---------- canoe: narrow dugout along local x with pointed ends ----------
export function canoe(kit, parent, { L = 5, color = 0x7a5233 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [L * 0.7, 0.45, 1.0], color, [0, 0.0, 0]);
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, L * 0.18, 4), kit.mat(color));
    c.rotation.z = -s * Math.PI / 2; c.rotation.x = Math.PI / 4; c.scale.set(1, 1, 0.9); c.position.set(s * (L * 0.35 + L * 0.09), 0.22, 0); c.castShadow = true; g.add(c);
  }
  return g;
}
