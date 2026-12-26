// Uros floating islands helpers. withFollow / liveLabel / placeHud / colorGeo / colorMesh / vcMat copied from
// evergreen-point-floating-bridge/lib.js; reed textures, reed clumps, villagers, huts and reed boats are new.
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
// reed-mat texture: stalks running along u (horizontal), light/dark streaks and tie bands
export function reedTexture(base = '#d8c178', dark = '#9c8445', seed = 3, ties = true) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    const l = 0.75 + r() * 0.5;
    g.fillStyle = `rgba(${r() < 0.5 ? '255,245,200' : '90,70,30'},${0.25 + r() * 0.35})`; g.fillRect(0, y, 256, 2 + r() * 2);
    g.fillStyle = dark; g.globalAlpha = 0.5 * l; g.fillRect(0, y + 4, 256, 1); g.globalAlpha = 1;
  }
  if (ties) for (let x = 20; x < 256; x += 64) { g.fillStyle = dark; g.fillRect(x, 0, 5, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// khili root mass: dark tangle
export function rootTexture(seed = 9) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = '#7a5c3e'; g.fillRect(0, 0, 256, 256);
  g.lineCap = 'round';
  for (let k = 0; k < 260; k++) {
    g.strokeStyle = r() < 0.5 ? `rgba(40,28,18,${0.5 + r() * 0.4})` : `rgba(150,120,80,${0.4 + r() * 0.4})`;
    g.lineWidth = 1 + r() * 3; g.beginPath(); let x = r() * 256, y = r() * 256; g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 60; y += r() * 40; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- reed clump: merged tall thin stalks (green, pale tips), base at y=0 ----------
const stalkGeo = new THREE.CylinderGeometry(0.035, 0.06, 1, 4); stalkGeo.translate(0, 0.5, 0);
export function reedClumpGeo(seed, radius = 2.2, n = 34, hMin = 2.0, hMax = 3.2) {
  const r = R(seed), L = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius, h = hMin + r() * (hMax - hMin);
    const c = r() < 0.15 ? 0xb9a35a : r() < 0.5 ? 0x6f8f35 : r() < 0.8 ? 0x86a542 : 0x5a7a2c;
    L.push({ geo: stalkGeo, s: [1, h, 1], p: [Math.cos(a) * d, -1.2, Math.sin(a) * d], c, rx: (r() - 0.5) * 0.22, rz: (r() - 0.5) * 0.22 });
  }
  return colorGeo(L);
}

// ---------- villager in pollera skirt or poncho, with hat ----------
const skirtGeo = new THREE.ConeGeometry(0.5, 0.85, 8), hatGeo = new THREE.CylinderGeometry(0.15, 0.2, 0.22, 8), brimGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.04, 10);
export function villager(kit, parent, [x, y, z], color, hat = 0x2b2420) {
  const g = kit.person(parent, [x, y, z]);
  const p = new THREE.Mesh(skirtGeo, kit.mat(color)); p.position.y = 0.55; p.castShadow = true; g.add(p);
  const h = new THREE.Mesh(hatGeo, kit.mat(hat)); h.position.y = 1.78; g.add(h);
  const b = new THREE.Mesh(brimGeo, kit.mat(hat)); b.position.y = 1.68; g.add(b);
  return g;
}

// ---------- reed hut: woven walls, gabled reed roof, colourful door cloth; local +z is the front ----------
export function hut(kit, parent, [x, y, z], rotY, wallMat, roofMat, cloth = 0xd9433b) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const w = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 2.6), wallMat); w.position.y = 1.0; w.castShadow = w.receiveShadow = true; g.add(w);
  for (const s of [-1, 1]) {
    const rf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 1.9), roofMat); rf.position.set(0, 2.55, s * 0.68); rf.rotation.x = s * 0.72; rf.castShadow = true; g.add(rf);
  }
  const gab = new THREE.Shape(); gab.moveTo(-1.3, 0); gab.lineTo(1.3, 0); gab.lineTo(0, 1.15); gab.lineTo(-1.3, 0);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(gab), wallMat); m.rotation.y = Math.PI / 2 * s; m.position.set(1.6 * s, 2.0, 0); g.add(m); }
  kit.box(g, [0.9, 1.5, 0.06], cloth, [0.5, 0, 1.31]);
  return g;
}

// ---------- reed boat (balsa): two fat reed rolls with upswept ends along local x, length ~L ----------
export function reedBoat(kit, parent, mat, L = 7, head = true) {
  const g = new THREE.Group(); parent.add(g);
  for (const s of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 16; k++) { const u = k / 16 * 2 - 1; pts.push(new THREE.Vector3(u * L / 2, 0.25 + Math.pow(Math.abs(u), 3) * 1.6, s * 0.45)); }
    const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.42, 7, false), mat); tb.castShadow = true; g.add(tb);
  }
  kit.box(g, [L * 0.55, 0.25, 1.4], 0xb79f5c, [0, 0.45, 0]);
  if (head) {        // stylised animal head on the prow
    kit.box(g, [0.7, 0.8, 0.7], 0xc9ae62, [L / 2 - 0.1, 1.85, 0]);
    kit.box(g, [0.5, 0.3, 0.5], 0xa48a48, [L / 2 + 0.35, 1.95, 0]);
    for (const s of [-1, 1]) kit.box(g, [0.18, 0.35, 0.18], 0xa48a48, [L / 2 - 0.2, 2.35, s * 0.22]);
  }
  return g;
}
