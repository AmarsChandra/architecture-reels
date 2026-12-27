// Sainte-Chapelle helpers: chapel plan, instanced boxes, Paris filler, stained-glass textures, arrows, label band check.
import * as THREE from 'three';

// ---- plan (metres, upper-chapel local coords; y = 0 is the upper floor) ----
export const HW = 7.5;                 // half width to pier centres
export const XW = -17, XA = 9, RA = 7.5; // west facade x, apse centre x, apse radius
export const H = 20;                   // wall top (eaves)
export const RIDGE = 35;               // roof ridge
export const WY0 = 2.5, WY1 = 17.8;    // window opening bottom/top
export const LH = 7.5;                 // lower chapel height

// perimeter pier points (south side west->east, apse, north side east->west)
export function piers() {
  const p = [];
  for (const x of [XW, -10.5, -4, 2.5, XA]) p.push(new THREE.Vector2(x, HW));
  for (let k = 1; k <= 6; k++) { const f = Math.PI / 2 - k * Math.PI / 7; p.push(new THREE.Vector2(XA + RA * Math.cos(f), RA * Math.sin(f))); }
  for (const x of [XA, 2.5, -4, -10.5, XW]) p.push(new THREE.Vector2(x, -HW));
  return p;
}
// outward normal at a perimeter point
export function outward(v) {
  if (v.x <= XA + 1e-6) return new THREE.Vector2(0, Math.sign(v.y));
  return new THREE.Vector2(v.x - XA, v.y).normalize();
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// unit mansard / gable (base 1x1 at y 0, top narrowed in z)
export function mansardGeo(top = 0.42, taperX = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * top); if (taperX) p.setX(i, p.getX(i) * taperX); }
  g.computeVertexNormals(); return g;
}

// Haussmann-ish filler: cream blocks with slate mansards + chimneys + window bands
export function parisBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 1, skip = () => false, hMin = 15, hVar = 7 }) {
  const r = rng(seed), A = [], R = [], C = [], Wn = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.92) continue;
    const w = cell * (0.74 + r() * 0.12), d = cell * (0.74 + r() * 0.12), h = hMin + r() * hVar;
    A.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    R.push({ p: [cx, h, cz], s: [w, 4.5, d] });
    for (let k = 0; k < 3; k++) C.push({ p: [cx - w / 3 + r() * w * 0.66, h + 4.5, cz - d / 3 + r() * d * 0.66], s: [1.2, 2.2, 0.8] });
    for (let y = 4; y < h - 2; y += 3.3) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.3, d * 0.8] }, { p: [cx, y, cz], s: [w * 0.8, 1.3, d + 0.15] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe9dcc2, { unique: true }), A);
  instBoxes(g, kit.mat(0x6a7584, { unique: true }), R, true, mansardGeo(0.5, 0.8));
  instBoxes(g, kit.mat(0xc98d6e, { unique: true }), C);
  instBoxes(g, kit.mat(0x8396a8, { unique: true }), Wn, false);
  return g;
}

// simple arrow along +z (length L), for force arrows
export function arrow(kit, parent, color, L = 6) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.5 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, L * 0.62, 10), m); shaft.rotation.x = Math.PI / 2; shaft.position.z = L * 0.31; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.25, L * 0.38, 12), m); head.rotation.x = Math.PI / 2; head.position.z = L * 0.62 + L * 0.19; g.add(head);
  return g;
}

// procedural stained glass (tall canvas: medallions on a blue mosaic, red borders, black lead lines)
export function glassTexture(rng, seed) {
  const r = rng(seed), c = document.createElement('canvas'); c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  const blues = ['#1b3a94', '#23479f', '#15307e', '#2b55b0'], reds = ['#b3202a', '#c7362b', '#9c1c2a'], golds = ['#e0a72e', '#f0c24a'], greens = ['#2e7d4a', '#3f9a5a'];
  const pick = a => a[Math.floor(r() * a.length)];
  for (let y = 0; y < 512; y += 8) for (let x = 0; x < 128; x += 8) { g.fillStyle = pick(blues); g.fillRect(x, y, 8, 8); }
  g.fillStyle = pick(reds); g.fillRect(0, 0, 12, 512); g.fillRect(116, 0, 12, 512);
  for (let y = 0; y < 512; y += 16) { g.fillStyle = pick(golds); g.fillRect(2, y + 4, 8, 6); g.fillRect(118, y + 4, 8, 6); }
  for (let k = 0; k < 6; k++) {
    const cy = 40 + k * 82, shape = (k + seed) % 2;
    g.fillStyle = pick(reds); g.strokeStyle = '#111'; g.lineWidth = 4;
    g.beginPath(); if (shape) g.arc(64, cy, 34, 0, Math.PI * 2); else { g.moveTo(64, cy - 38); g.lineTo(100, cy); g.lineTo(64, cy + 38); g.lineTo(28, cy); g.closePath(); }
    g.fill(); g.stroke();
    for (let q = 0; q < 7; q++) { g.fillStyle = pick([...golds, ...greens, '#e8e2d0', ...blues]); g.fillRect(44 + r() * 30, cy - 22 + r() * 36, 6 + r() * 10, 6 + r() * 10); }
  }
  g.strokeStyle = 'rgba(10,10,10,0.85)'; g.lineWidth = 2;
  for (let y = 0; y <= 512; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  for (const x of [12, 64, 116]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// blue vault with gold stars
export function starTexture(rng) {
  const r = rng(77), c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#23408f'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f0c24a';
  for (let k = 0; k < 60; k++) { const x = r() * 256, y = r() * 256; g.beginPath(); for (let a = 0; a < 10; a++) { const rr = a % 2 ? 2 : 5, an = a * Math.PI / 5; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); return t;
}

// equilateral pointed-arch shape (width w, straight part h0), base at y 0; apex at h0 + 0.866 w
export function pointedShape(w, h0, n = 6) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h0);
  for (let i = 1; i <= n; i++) { const th = i / n * Math.PI / 3; s.lineTo(-w / 2 + w * Math.cos(th), h0 + w * Math.sin(th)); }
  for (let i = n - 1; i >= 0; i--) { const th = Math.PI - i / n * Math.PI / 3; s.lineTo(w / 2 + w * Math.cos(th), h0 + w * Math.sin(th)); }
  s.lineTo(-w / 2, 0); return s;
}

// Debug: report overlay sprites that enter the caption band (42-58% of frame height) or overlap each other.
export function checkLabels(THREE, scene, camera, update, director, t0, t1, step = 0.2) {
  const issues = new Map(), add = (k, t) => { if (!issues.has(k)) issues.set(k, []); issues.get(k).push(Math.round(t * 10) / 10); };
  const v = new THREE.Vector3(), f = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let t = t0; t < t1; t += step) {
    update(t); director.apply(t); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    camera.getWorldDirection(f);
    const boxes = [];
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const d = wp.clone().sub(camera.position).dot(f); if (d <= camera.near) { add(`behind:${o.name || '?'}`, t); return; }
      v.copy(wp).project(camera); sc.setFromMatrixScale(o.matrixWorld);
      const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const hN = sc.y / (d * th), wN = sc.x / (d * th);
      const b = v.y - o.center.y * hN, tp = v.y + (1 - o.center.y) * hN, l = v.x - o.center.x * wN, rr = v.x + (1 - o.center.x) * wN;
      if (rr < -1 || l > 1 || tp < -1 || b > 1) { add(`offscreen:${o.name || '?'}`, t); return; }
      if (tp > 1 || b < -1 || l < -1 || rr > 1) add(`edge:${o.name || '?'}`, t);
      const name = o.name || '?';
      if (b < 0.16 && tp > -0.16) add(`band:${name}`, t);
      boxes.push({ name, b, tp, l, rr, h: hN });
    });
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = boxes[i], B = boxes[j];
      const xo = A.l < B.rr && B.l < A.rr, gap = Math.max(A.b - B.tp, B.b - A.tp);
      if (xo && gap < Math.min(A.h, B.h)) add(`gap:${A.name}/${B.name}`, t);
    }
  }
  for (const [k, ts] of issues) console.error(`LABELCHECK ${k} at ${ts[0]}..${ts[ts.length - 1]} (${ts.length} samples)`);
  if (!issues.size) console.error('LABELCHECK ok');
}
