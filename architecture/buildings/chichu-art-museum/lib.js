// Chichu Art Museum helpers. Camera/overlay helpers and machines copied from teshima-art-museum/lib.js.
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

// ---------- machines ----------
const wheel = (kit, g, x, z, r = 0.5) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 10), kit.mat(0x1d1d1d)); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); w.castShadow = true; g.add(w); return w; };
// Excavator (~7 m reach), faces +x. set(swing, boom, arm, bucket) angles in radians
export function excavator(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.4, 0.9, 0.8], 0x2b2b2b, [0, 0, 1.1]); kit.box(g, [4.4, 0.9, 0.8], 0x2b2b2b, [0, 0, -1.1]);
  kit.box(g, [2.2, 0.4, 2.0], 0x3a3a3a, [0, 0.9, 0]);
  const cab = new THREE.Group(); cab.position.y = 1.3; g.add(cab);
  kit.box(cab, [3.2, 1.2, 2.4], color, [-0.4, 0, 0]);
  kit.box(cab, [1.3, 1.4, 1.1], color, [0.6, 1.2, 0.6]);
  kit.box(cab, [1.32, 0.8, 1.12], 0x2d3a46, [0.6, 1.6, 0.6]);
  kit.box(cab, [1.0, 0.9, 2.3], 0x555555, [-1.9, 0.2, 0]);
  const boom = new THREE.Group(); boom.position.set(0.8, 1.0, -0.4); cab.add(boom);
  kit.box(boom, [4.4, 0.55, 0.5], color, [2.2, 0, 0], { center: true });
  const arm = new THREE.Group(); arm.position.set(4.3, 0, 0); boom.add(arm);
  kit.box(arm, [3.2, 0.4, 0.4], color, [1.6, 0, 0], { center: true });
  const bucket = new THREE.Group(); bucket.position.set(3.2, 0, 0); arm.add(bucket);
  kit.box(bucket, [0.9, 0.9, 1.1], 0x3b3b3b, [0.3, -0.3, 0], { center: true });
  const load = kit.box(bucket, [0.7, 0.5, 0.9], 0x8a6a48, [0.35, 0.1, 0], { center: true });
  g.userData.set = (sw, b, a, bk, full = false) => { cab.rotation.y = sw; boom.rotation.z = b; arm.rotation.z = a; bucket.rotation.z = bk; load.visible = full; };
  g.userData.set(0, 0.5, -1.2, -0.6);
  return g;
}
// Dump truck (~8 m), faces +x; .userData.tip(k) raises the bed
export function dumpTruck(kit, parent, color = 0xe8743b) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 0.5, 2.4], 0x2b2f33, [0, 0.7, 0]);
  kit.box(g, [2.0, 2.3, 2.4], color, [3.0, 1.0, 0]);
  kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [4.02, 2.2, 0]);
  const piv = new THREE.Group(); piv.position.set(-3.6, 1.3, 0); g.add(piv);
  kit.box(piv, [5.6, 1.6, 2.5], 0x9aa0a6, [2.8, 0, 0]);
  const soil = kit.box(piv, [5.2, 0.7, 2.2], 0x8a6a48, [2.8, 1.4, 0]);
  for (const x of [2.9, -1.5, -2.9]) for (const z of [1.15, -1.15]) wheel(kit, g, x, z, 0.55);
  g.userData.tip = (k, full = true) => { piv.rotation.z = -k * 0.9; soil.visible = full && k < 0.6; };
  return g;
}
// Concrete mixer truck, faces +x; .userData.spin(t)
// worker in a hard hat
export function worker(kit, parent, [x, y, z] = [0, 0, 0], vest = 0xff8a2b) {
  const p = kit.person(parent, [x, y, z]);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 0.55, 8), kit.mat(vest)); v.position.y = 0.85; p.add(v);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xffd23f)); hat.position.y = 1.6; p.add(hat);
  return p;
}
// simple island house with a dark gable roof, faces +z
export function house(kit, parent, [x, y, z], rotY = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
  kit.box(g, [8, 3.2, 6], [0xf1ece1, 0xd9c7a8, 0xe8e2d6][Math.floor(Math.abs(x * 7 + z) % 3)], [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.6, 2.4, 4, 1), kit.mat(0x4a4f57));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.95); roof.position.y = 4.4; roof.castShadow = true; g.add(roof);
  return g;
}

// ---------- island terrain ----------
export const SEA_Y = -30;
export const PX = 75, PZ = 55, PR = 22;            // plateau: rounded rectangle half extents + corner radius
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function plateauD(x, z) {                    // signed distance to the plateau outline (negative inside)
  const qx = Math.abs(x) - (PX - PR), qz = Math.abs(z) - (PZ - PR);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - PR;
}
export function groundY(x, z) {
  const d = plateauD(x, z); if (d <= 0) return 0;
  const k = sm(-40, 70, z);
  const fall = -36 * sm(0, 200, d), rise = 12 * sm(0, 80, d) - 56 * sm(170, 380, d);
  const n = (2.2 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) + 1.2 * Math.sin(x * 0.11 + z * 0.07)) * sm(0, 30, d);
  return (rise + (fall - rise) * k) + n;
}
export function buildTerrain(parent) {
  const N = 230, W = 1150, pos = [], col = [];
  const c = new THREE.Color(), grass = [0x8fbf62, 0x7fb257, 0x9cc96d, 0x86b85c].map(h => new THREE.Color(h)), sand = new THREE.Color(0xe3d3a6), rock = new THREE.Color(0x9a9282), forest = new THREE.Color(0x5f9a4a);
  const P = (i, j) => { const x = -W / 2 + (i / N) * W, z = -W / 2 + (j / N) * W; return [x, plateauD(x, z) <= 0 ? -0.05 : groundY(x, z), z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const a = P(i, j), b = P(i + 1, j), cc = P(i + 1, j + 1), d = P(i, j + 1);
    for (const tri of [[a, d, cc], [a, cc, b]]) {
      if (tri.every(p => plateauD(p[0], p[2]) < -6)) continue;
      const y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, h = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5) % 1;
      const slope = Math.max(...tri.map(p => p[1])) - Math.min(...tri.map(p => p[1]));
      if (y < SEA_Y + 2.2) c.copy(sand); else if (slope > 3.2) c.copy(rock).multiplyScalar(0.95 + 0.1 * h);
      else if (plateauD(tri[0][0], tri[0][2]) > 14) c.copy(h > 0.5 ? forest : grass[Math.floor(h * 8) % 4]).multiplyScalar(0.94 + 0.1 * h);
      else c.copy(grass[Math.floor(h * 4)]);
      for (const p of tri) { pos.push(...p); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}
export function roundedRect(hx, hz, r, s = new THREE.Shape(), cx = 0, cz = 0) {
  s.moveTo(cx - hx + r, cz - hz); s.lineTo(cx + hx - r, cz - hz); s.quadraticCurveTo(cx + hx, cz - hz, cx + hx, cz - hz + r);
  s.lineTo(cx + hx, cz + hz - r); s.quadraticCurveTo(cx + hx, cz + hz, cx + hx - r, cz + hz); s.lineTo(cx - hx + r, cz + hz);
  s.quadraticCurveTo(cx - hx, cz + hz, cx - hx, cz + hz - r); s.lineTo(cx - hx, cz - hz + r); s.quadraticCurveTo(cx - hx, cz - hz, cx - hx + r, cz - hz);
  return s;
}
// shape coords are (x, -z) so that rotateX(-PI/2) maps them back to world (x, z)
export function polyPath(pts, path = new THREE.Path()) { pts.forEach(([x, z], i) => (i ? path.lineTo(x, -z) : path.moveTo(x, -z))); path.closePath(); return path; }
export function turfGeo(holes = []) {
  const s = new THREE.Shape();
  const N = 96; for (let k = 0; k <= N; k++) {           // plateau outline (rounded rect), a bit oversize so it laps onto the slope
    const a = (k / N) * Math.PI * 2; let r = 0, lo = 0, hi = 200;
    for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; plateauD(Math.cos(a) * m, Math.sin(a) * m) < 1.5 ? (lo = m) : (hi = m); } r = lo;
    const x = Math.cos(a) * r, z = Math.sin(a) * r; k ? s.lineTo(x, -z) : s.moveTo(x, -z);
  }
  holes.forEach(h => s.holes.push(polyPath(h)));
  const g = new THREE.ShapeGeometry(s, 4); g.rotateX(-Math.PI / 2); return g;
}
export const rectPts = (cx, cz, hx, hz) => [[cx - hx, cz - hz], [cx + hx, cz - hz], [cx + hx, cz + hz], [cx - hx, cz + hz]];

// Ando-style formwork concrete: panels with tie holes. repeat = (width / 1.8, height / 0.9)
let _concTex = null;
export function concreteTex() {
  if (_concTex) return _concTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c9c5bd'; g.fillRect(0, 0, 256, 128);
  for (let n = 0; n < 900; n++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '90,90,90'},0.06)`; g.fillRect(Math.random() * 256, Math.random() * 128, 3, 3); }
  g.strokeStyle = 'rgba(80,78,72,0.55)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 125);
  g.fillStyle = 'rgba(60,58,54,0.8)'; for (const x of [40, 128, 216]) for (const y of [32, 96]) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (_concTex = t);
}
export function concreteMat(w, h, opts = {}) {
  const t = concreteTex().clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 1.8)), Math.max(1, Math.round(h / 0.9)));
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, color: opts.color ?? 0xffffff, emissive: opts.emissive ?? 0x000000, side: opts.side ?? THREE.FrontSide });
}
// a vertical wall slab between two plan points (thickness th), y0..y1, concrete-textured
export function wall(parent, [x0, z0], [x1, z1], y0, y1, th = 0.6, opts = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(new THREE.BoxGeometry(L, y1 - y0, th), opts.material || concreteMat(L, y1 - y0, opts));
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// soft pond-like painting texture (generic impressionist strokes)
export function pondTex(seed = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  let s = seed * 9973; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#9fb8c9'); gr.addColorStop(1, '#5f8a86'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  const pal = ['#7da7b8', '#b7c9d6', '#5f8f6a', '#8fb07a', '#c3b4d6', '#e7d9e8', '#3f6b63', '#d9c27a'];
  for (let n = 0; n < 420; n++) { g.fillStyle = pal[Math.floor(r() * pal.length)]; g.globalAlpha = 0.35 + r() * 0.4; g.fillRect(r() * 256, r() * 128, 6 + r() * 16, 2 + r() * 3); }
  g.globalAlpha = 1; for (let n = 0; n < 9; n++) { const x = r() * 256, y = 30 + r() * 90; g.fillStyle = '#4f8a5a'; g.beginPath(); g.ellipse(x, y, 14 + r() * 8, 5, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = r() < 0.5 ? '#f0d9e6' : '#fff6d8'; g.beginPath(); g.arc(x + 3, y - 2, 3, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
