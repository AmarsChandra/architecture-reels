// Royal Saltworks helpers. withFollow / avoidBand / liveLabel / inst / setRod copied from chichu-art-museum/lib.js.
// World: 1 unit = 1 m. Centre of the semicircle (director's house) at the origin; the arc bulges toward +z.
// World: 1 unit = 1 m. The museum plateau top is y = 0, centred at the origin; the sea (+z) lies below at SEA_Y.
import * as THREE from 'three';
// ---------- follow-camera shots (copied from copenhill/lib.js) ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// Keep overlay sprites (labels, bubbles) out of the caption band (42-58 % of the frame height).
// Moves are undone by restoreBand() at the start of the next update.
const _moved = [];
export function restoreBand() { for (const [o, p] of _moved) o.position.copy(p); _moved.length = 0; }
export function avoidBand(dir, scene, lo = 0.19) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), cam = dir.cam;
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), f = new THREE.Vector3(); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10 || o.userData.noBand) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), d = wp.clone().sub(cam.position).dot(f);
      if (d <= 0.5) return;
      const h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y, cy = o.center.y;
      const yc = wp.clone().sub(cam.position).dot(u) / (d * tanH);            // NDC of the anchor
      const top = yc + (1 - cy) * h / (d * tanH), bot = yc - cy * h / (d * tanH);
      if (bot >= lo || top <= -lo) return;
      const dy = (top + bot) / 2 >= 0 ? lo + 0.01 - bot : -lo - 0.01 - top;
      _moved.push([o, o.position.clone()]);
      const off = u.clone().multiplyScalar(dy * d * tanH);
      if (o.parent) { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); o.position.copy(wp.add(off).applyMatrix4(pinv)); }
      else o.position.add(off);
    });
    return i;
  };
  return dir;
}

// ---------- text sprite whose text can change (copied from louvre-pyramid/lib.js) ----------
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

// instanced helper: list of {p:[x,y,z], s:[sx,sy,sz], r?:ry}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const o = new THREE.Object3D();
  list.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(0, it.r || 0, 0); o.scale.set(...(it.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// set an existing kit.rod mesh between two points
export function setRod(m, A, B) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), len = Math.max(1e-3, d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, len, 1); m.userData.len = len;
}


// ---------- saltworks pieces ----------
// curved (annular-sector) slab: radius r0..r1, angles a0..a1 (world angle: x = r cos a, z = r sin a), y0..y0+h
export function arcSlab(parent, r0, r1, a0, a1, y0, h, material, N = 16) {
  const s = new THREE.Shape();
  for (let k = 0; k <= N; k++) { const a = a0 + (a1 - a0) * k / N; const x = Math.cos(a) * r1, z = Math.sin(a) * r1; k ? s.lineTo(x, -z) : s.moveTo(x, -z); }
  for (let k = N; k >= 0; k--) { const a = a0 + (a1 - a0) * k / N; s.lineTo(Math.cos(a) * r0, -Math.sin(a) * r0); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y0; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// curved building on the arc: stone walls, window strip, stepped hip roof
export function arcBuilding(kit, parent, R, a0, a1, depth, h, wall = 0xeadfc8, roof = 0x8a5a44) {
  const g = new THREE.Group(); parent.add(g);
  const r0 = R - depth / 2, r1 = R + depth / 2;
  arcSlab(g, r0, r1, a0, a1, 0, h, tmat('stone', 0.25, 0.5));
  arcSlab(g, r0 - 0.05, r1 + 0.05, a0 + 0.004, a1 - 0.004, h * 0.45, 1.4, kit.mat(0x3d4650));        // window band (reads as a row of windows)
  arcSlab(g, r0 - 0.08, r1 + 0.08, a0 + 0.002, a1 - 0.002, 0, 0.9, kit.mat(0xcdbf9f));                // plinth
  const rm = tmat('roof', 0.33, 0.33);
  arcSlab(g, r0 - 0.9, r1 + 0.9, a0 - 0.003, a1 + 0.003, h, 0.6, rm);
  arcSlab(g, r0 + depth * 0.15, r1 - depth * 0.15, a0 + 0.01, a1 - 0.01, h + 0.6, 2.2, rm);
  arcSlab(g, r0 + depth * 0.33, r1 - depth * 0.33, a0 + 0.02, a1 - 0.02, h + 2.8, 1.8, rm);
  return g;
}
// triangular prism (gable roof / pediment): width w along x, height h, length d along z
export function prism(parent, w, h, d, color, [x, y, z], kit, material = null) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(g, material || kit.mat(color)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// Ledoux's banded column: drums alternating with square blocks
export function bandedColumn(kit, parent, [x, y, z], h = 9, r = 0.7, color = 0xf1e8d6) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const n = 7, step = h / n;
  for (let k = 0; k < n; k++) {
    if (k % 2) kit.box(g, [r * 2.3, step, r * 2.3], color, [0, k * step, 0]);
    else { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, step, 12), kit.mat(color)); c.position.y = k * step + step / 2; c.castShadow = true; g.add(c); }
  }
  kit.box(g, [r * 2.8, 0.6, r * 2.8], 0xe2d6bf, [0, h, 0]);
  return g;
}
// horse-drawn log cart, faces +x
export function logCart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.6, 0.3, 2.0], 0x8a6040, [0, 1.0, 0]);
  const wheels = [];
  for (const x of [-1.5, 1.5]) for (const z of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.15, 10), kit.mat(0x5a3d26)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.75, z); w.castShadow = true; g.add(w); wheels.push(w); }
  for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.4, 7), kit.mat(k % 2 ? 0x9c7046 : 0x86603c)); l.rotation.z = Math.PI / 2; l.position.set(0, 1.45 + Math.floor(k / 3) * 0.5, -0.6 + (k % 3) * 0.6); l.castShadow = true; g.add(l); }
  kit.box(g, [2.4, 0.12, 0.12], 0x5a3d26, [3.3, 1.0, 0.4]); kit.box(g, [2.4, 0.12, 0.12], 0x5a3d26, [3.3, 1.0, -0.4]);
  const horse = new THREE.Group(); horse.position.set(4.6, 0, 0); g.add(horse);
  kit.box(horse, [2.0, 0.9, 0.7], 0x6b4a32, [0, 1.3, 0]);
  const neck = kit.box(horse, [0.5, 1.0, 0.45], 0x6b4a32, [1.0, 1.7, 0]); neck.rotation.z = -0.5;
  kit.box(horse, [0.8, 0.4, 0.4], 0x5a3d26, [1.45, 2.3, 0]);
  const legs = [];
  for (const x of [-0.75, 0.75]) for (const z of [-0.22, 0.22]) { const p = new THREE.Group(); p.position.set(x, 1.3, z); horse.add(p); kit.box(p, [0.2, 1.3, 0.2], 0x4a3322, [0, -1.3, 0]); legs.push(p); }
  g.userData.roll = t => { wheels.forEach(w => (w.rotation.y = -t * 3)); legs.forEach((p, i) => (p.rotation.z = Math.sin(t * 7 + (i % 3) * 1.7) * 0.4)); };
  return g;
}
// worker hut (naive version)
export function hut(kit, parent, color = 0xb08a62) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [5, 3, 4], color, [0, 0, 0]);
  prism(g, 5.6, 2.2, 4.6, 0x7a5a3c, [0, 3, 0], kit).rotation.y = Math.PI / 2;
  kit.box(g, [1, 1.8, 0.1], 0x4a3322, [0, 0, 2.02]);
  return g;
}
// powdered wig: a mop of white curls (radius ~1), hangs from y = 0 downward to about -1.2
export function wig(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(0xf6f2ea, { roughness: 1 });
  const geo = new THREE.IcosahedronGeometry(0.42, 0);
  const pts = [];
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; pts.push([Math.cos(a) * 0.55, 0.25, Math.sin(a) * 0.55]); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; pts.push([Math.cos(a) * 0.95, -0.35, Math.sin(a) * 0.95]); pts.push([Math.cos(a + 0.2) * 1.05, -0.95, Math.sin(a + 0.2) * 1.05]); }
  pts.push([0, 0.55, 0]);
  for (const p of pts) { const c = new THREE.Mesh(geo, m); c.position.set(...p); c.rotation.set(p[0] * 3, p[1] * 2, p[2] * 3); c.castShadow = true; g.add(c); }
  // ponytail with a black bow at the back (-x)
  const bow = kit.box(g, [0.25, 0.4, 0.7], 0x1a1a1a, [-1.15, -0.2, 0]); bow.position.y = -0.4;
  return g;
}

// ---------- procedural textures (detail = on-screen motion) ----------
const _tex = {};
export function tex(kind) {
  if (_tex[kind]) return _tex[kind];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s = { grass: 11, lawn: 23, gravel: 37, stone: 41, roof: 53, wood: 67 }[kind] || 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (kind === 'grass' || kind === 'lawn') {
    const base = kind === 'grass' ? [143, 191, 98] : [166, 207, 120];
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 60; n++) { const k = 0.78 + r() * 0.4; g.fillStyle = `rgba(${base.map(v => Math.min(255, v * k) | 0)},0.55)`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 18, r() * 3, 0, 7); g.fill(); }
    for (let n = 0; n < 1400; n++) { const d = r() < 0.6; g.fillStyle = d ? 'rgba(60,110,40,0.55)' : 'rgba(220,240,170,0.45)'; g.fillRect(r() * 256, r() * 256, 2, 3 + r() * 4); }
  } else if (kind === 'gravel') {
    g.fillStyle = '#d8c8a4'; g.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 2200; n++) { g.fillStyle = r() < 0.5 ? 'rgba(140,120,90,0.5)' : 'rgba(250,240,220,0.6)'; g.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3); }
  } else if (kind === 'stone') {          // ashlar courses: 1 texture = 4 m wide x 2 m tall, 4 courses
    g.fillStyle = '#efe5d0'; g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) { const off = row % 2 ? 32 : 0; for (let x = -64; x < 256; x += 64) { const k = 0.9 + r() * 0.12; g.fillStyle = `rgb(${[239, 229, 208].map(v => Math.min(255, v * k) | 0)})`; g.fillRect(x + off + 2, row * 64 + 2, 60, 60); } }
    g.strokeStyle = 'rgba(120,100,80,0.75)'; g.lineWidth = 4;
    for (let row = 0; row <= 4; row++) { g.beginPath(); g.moveTo(0, row * 64); g.lineTo(256, row * 64); g.stroke(); }
    for (let row = 0; row < 4; row++) { const off = row % 2 ? 32 : 0; for (let x = off; x < 256 + 64; x += 64) { g.beginPath(); g.moveTo(x % 256, row * 64); g.lineTo(x % 256, row * 64 + 64); g.stroke(); } }
  } else if (kind === 'roof') {           // tile rows
    g.fillStyle = '#9a5c44'; g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) for (let x = 0; x < 256; x += 16) { const k = 0.8 + r() * 0.35; g.fillStyle = `rgb(${[154, 92, 68].map(v => Math.min(255, v * k) | 0)})`; g.fillRect(x + (row % 2) * 8, row * 16, 14, 13); }
  } else if (kind === 'wood') {
    g.fillStyle = '#8a6040'; g.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 90; n++) { g.fillStyle = r() < 0.5 ? 'rgba(60,40,20,0.5)' : 'rgba(180,140,100,0.4)'; g.fillRect(0, r() * 256, 256, 1 + r() * 3); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return (_tex[kind] = t);
}
// material with a tiled texture; rx, ry = repeats (for BoxGeometry faces use size / tile)
export function tmat(kind, rx = 1, ry = 1, opts = {}) {
  const t = tex(kind).clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  return new THREE.MeshStandardMaterial({ map: t, roughness: opts.roughness ?? 0.9, color: opts.color ?? 0xffffff });
}
