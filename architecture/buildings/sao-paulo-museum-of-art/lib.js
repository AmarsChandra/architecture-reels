// São Paulo Museum of Art helpers. withFollow / liveLabel / placeHud / colorGeo / colorMesh / vcMat copied from
// xochimilco-chinampas/lib.js; textures, bending and city blocks below are new.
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

// ---------- seeded rng ----------
export const seeded = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
const tex = (c, rep = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

// plaza paving: pale stone slabs with joints and speckle (one tile = 4 m)
export function pavingTexture(seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = seeded(seed);
  g.fillStyle = '#d4cfc4'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) { const v = 200 + (r() * 22 | 0); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x + 2, y + 2, 28, 28); }
  for (let k = 0; k < 300; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,80,70,0.25)' : 'rgba(255,255,255,0.3)'; g.fillRect(r() * 128, r() * 128, 1.5, 1.5); }
  return tex(c);
}
// asphalt with speckle
export function asphaltTexture(seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = seeded(seed);
  g.fillStyle = '#5b5e63'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 700; k++) { g.fillStyle = r() < 0.5 ? 'rgba(30,30,30,0.35)' : 'rgba(160,160,160,0.3)'; g.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 2); }
  return tex(c);
}
// glass curtain wall: translucent dark panes, dark mullions; one tile = 6 m wide x full height
export function facadeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(40,62,78,0.55)'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(160,190,205,0.25)'; for (let x = 0; x < 256; x += 64) g.fillRect(x + 10, 12, 14, 232);
  g.fillStyle = '#23292e'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 7, 256);
  g.fillRect(0, 0, 256, 8); g.fillRect(0, 248, 256, 8); g.fillRect(0, 124, 256, 8);
  return tex(c);
}
// abstract painting / portrait canvases (k selects the style)
export function paintingTexture(k) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'), r = seeded(100 + k * 7);
  const pals = [['#2b4a6f', '#e8c35a', '#d9643a', '#f1ece0'], ['#3f5f3a', '#9cc16a', '#f2dfa0', '#704a2c'], ['#6a2f45', '#e79a6b', '#f6d9b8', '#2b2b3a'], ['#1f3b4d', '#7fb7c9', '#f2f2ea', '#e07b39'], ['#5a4632', '#c9a46a', '#efe3c6', '#334d5c']];
  const P = pals[k % pals.length];
  g.fillStyle = P[0]; g.fillRect(0, 0, 128, 160);
  if (k % 3 === 0) { // portrait
    g.fillStyle = P[3]; g.beginPath(); g.ellipse(64, 70, 30, 38, 0, 0, 6.3); g.fill();
    g.fillStyle = P[1]; g.fillRect(24, 110, 80, 50); g.fillStyle = P[2]; g.beginPath(); g.ellipse(64, 46, 34, 18, 0, 3.14, 6.3); g.fill();
  } else if (k % 3 === 1) { // landscape
    g.fillStyle = P[1]; g.fillRect(0, 90, 128, 70); g.fillStyle = P[2]; g.beginPath(); g.arc(90, 50, 18, 0, 6.3); g.fill();
    g.fillStyle = P[3]; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 36, 95); g.lineTo(i * 36 + 20, 60 - r() * 20); g.lineTo(i * 36 + 44, 95); g.fill(); }
  } else { // abstract blocks
    for (let i = 0; i < 7; i++) { g.fillStyle = P[1 + (i % 3)]; g.fillRect(r() * 100, r() * 130, 20 + r() * 50, 14 + r() * 40); }
  }
  g.strokeStyle = '#c9a54a'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 152);
  return tex(c, false);
}

// ---------- bendable mesh: y -= s * (1 - (x/half)^2) in local coords ----------
export function makeBendable(mesh) {
  const pos = mesh.geometry.attributes.position; mesh.userData.base = Float32Array.from(pos.array);
  mesh.geometry.computeBoundingBox(); const bb = mesh.geometry.boundingBox; mesh.userData.half = (bb.max.x - bb.min.x) / 2; mesh.userData.cx = (bb.max.x + bb.min.x) / 2; mesh.userData.s = 0;
  return mesh;
}
export function bend(mesh, s) {
  if (Math.abs(s - mesh.userData.s) < 1e-4) return; mesh.userData.s = s;
  const pos = mesh.geometry.attributes.position, b = mesh.userData.base, h = mesh.userData.half, cx = mesh.userData.cx;
  for (let i = 0; i < pos.count; i++) { const x = (b[i * 3] - cx) / h; pos.array[i * 3 + 1] = b[i * 3 + 1] - s * (1 - x * x); }
  pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
}

// ---------- merged city blocks with window bands: list of boxes over a rectangle ----------
export function cityList([x0, z0, x1, z1], { seed = 3, minH = 10, maxH = 80, cell = 22, fill = 0.8, y = 0, skip = null, bands = true, pal = [0xc3c9d0, 0xb4bcc6, 0xd8d2c6, 0xa9b3bd, 0xe2ddd2] } = {}) {
  const r = seeded(seed), L = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    if (r() > fill) continue;
    const cx = x + cell / 2, cz = z + cell / 2; if (skip && skip(cx, cz)) continue;
    const w = cell * (0.55 + r() * 0.3), d = cell * (0.55 + r() * 0.3), h = minH + Math.pow(r(), 1.8) * (maxH - minH), c = pal[(r() * pal.length) | 0];
    L.push({ s: [w, h, d], p: [cx, y + h / 2, cz], c });
    if (bands) for (let k = 3.5; k < h - 2; k += 3.5) L.push({ s: [w + 0.15, 0.9, d + 0.15], p: [cx, y + k, cz], c: 0x6d7f8f });
  }
  return L;
}
