// Lake Pontchartrain Causeway helpers: follow shots, live label, HUD overlays, merged vertex-coloured boxes
// (copied from atlantic-ocean-road/lib.js), plus props: ferry, sailboat, truck, tug, barge, span and bent geometry.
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
// sy is the sprite's anchor (its centre for labels, bottom-left tail for bubbles). Caption band is NDC -0.16..0.16.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- merged, vertex-coloured boxes: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, rx?, ry?, rz?}] ----------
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

const cyl = (r, h, n = 10) => new THREE.CylinderGeometry(r, r, h, n);

// ---------- causeway pieces (local origin = road surface at the span/bent centre, bridge runs along x) ----------
// precast deck span: length SL, width W (one piece: slab + curbs + road)
export function spanList(SL, W, { road = 0x4d5257, slab = 0xd8d4cb, curb = 0xeeebe4, mark = 0xf4f0d8 } = {}) {
  const L = [], H = SL / 2;
  L.push({ s: [SL - 0.12, 0.95, W], p: [0, -0.5, 0], c: slab });
  for (const z of [-W / 2 + 1.6, -W / 2 + 4.4, W / 2 - 4.4, W / 2 - 1.6]) L.push({ s: [SL - 0.2, 0.7, 0.5], p: [0, -1.25, z], c: 0xc9c4ba });   // stringers
  L.push({ s: [SL - 0.12, 0.08, W - 1.0], p: [0, 0.02, 0], c: road });
  for (const z of [-W / 2 + 0.25, W / 2 - 0.25]) L.push({ s: [SL - 0.12, 0.75, 0.5], p: [0, 0.35, z], c: curb });
  for (let x = -H + 1.5; x < H - 1; x += 5.5) L.push({ s: [2.6, 0.04, 0.16], p: [x, 0.08, 0], c: mark });
  return L;
}
// pile bent: two hollow cylinder piles + cap. Pile bottom at y = -bottom (below the road).
export function bentList(W, bottom, { pile = 0xcfcac0, cap = 0xc4bfb4 } = {}) {
  const L = [], top = -1.6, h = bottom + top;
  for (const z of [-W / 2 + 2.6, W / 2 - 2.6]) {
    L.push({ geo: cyl(0.75, 1, 12), s: [1, h, 1], p: [0, top - h / 2, z], c: pile });
    L.push({ geo: cyl(0.8, 1, 12), s: [1, 0.25, 1], p: [0, -0.6 + top - 0.7, z], c: 0x9aa0a4 });   // waterline stain band (near y = -2.4)
  }
  L.push({ s: [1.5, 1.0, W - 1.6], p: [0, top + 0.5, 0], c: cap });
  return L;
}

// Sailboat along +x (copied from oresund-bridge/lib.js), mast height ~ 9*scale
export function sailboat(parent, color = 0xffffff, mast = 9) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [7, 1.2, 2.4], p: [0, 0.2, 0], c: color }, { s: [0.25, mast, 0.25], p: [0.5, mast / 2 + 0.5, 0], c: 0xdddddd }]);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(4.2, 0); sh.lineTo(0, mast - 1); sh.lineTo(0, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0xfaf8f2, side: THREE.DoubleSide, roughness: 0.9 }));
  sail.position.set(0.4, 1.2, 0); sail.castShadow = true; g.add(sail);
  g.userData.sail = sail;
  return g;
}

// Truck along local +x (copied from oresund-bridge/lib.js), roof at y ~ 4
export function truck(parent, color = 0xf2c14e, box = 0xf4f1ea) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [11, 3.4, 2.5], p: [-1.6, 2.4, 0], c: box }, { s: [11.2, 0.4, 2.6], p: [-1.6, 4.2, 0], c: color },
    { s: [2.8, 2.8, 2.4], p: [5.4, 1.9, 0], c: color }, { s: [0.1, 1.1, 2.1], p: [6.8, 2.5, 0], c: 0x2d3a46 },
    { s: [14, 0.5, 2.2], p: [-0.5, 0.6, 0], c: 0x333333 },
  ]);
  for (const x of [5, 0.5, -1.2, -5.5]) for (const z of [1.1, -1.1]) {
    const w = new THREE.Mesh(cyl(0.5, 0.35), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w);
  }
  return g;
}

// Small tug along +x (copied from oresund-bridge/lib.js)
export function tug(parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [11, 2.2, 4.4], p: [0, 0.3, 0], c: color }, { s: [3.1, 2.2, 3.1], p: [5.2, 0.3, 0], c: color, ry: Math.PI / 4 },
    { s: [4, 2.6, 3.4], p: [0.8, 2.6, 0], c: 0xf4f1ea }, { s: [4.1, 0.7, 3.5], p: [0.8, 3.2, 0], c: 0x2d3a46 },
    { s: [1, 2.4, 1], p: [-0.6, 4.4, 0], c: 0x3a3f47 }, { s: [11.2, 0.5, 4.6], p: [0, -0.4, 0], c: 0x222222 },
  ]);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.5), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-12, -0.75, 0); g.add(wake);
  return g;
}

// Car ferry along +x, deck at y ~ 2.2; carries rows of little cars
export function ferry(parent, seed = 3) {
  const g = new THREE.Group(); parent.add(g);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const CARS = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47];
  const L = [
    { s: [40, 2.4, 11], p: [0, 0.2, 0], c: 0x2f3a4a }, { s: [40.2, 0.6, 11.2], p: [0, 1.6, 0], c: 0xf4f1ea },
    { s: [7.8, 2.4, 7.8], p: [20, 0.2, 0], c: 0x2f3a4a, ry: Math.PI / 4 },
    { s: [40, 1.2, 0.4], p: [0, 2.5, 5.4], c: 0xf4f1ea }, { s: [40, 1.2, 0.4], p: [0, 2.5, -5.4], c: 0xf4f1ea },
    { s: [7, 4.5, 4], p: [-6, 4.2, 0], c: 0xf4f1ea }, { s: [7.1, 1, 4.1], p: [-6, 5.4, 0], c: 0x2d3a46 },
    { s: [1.4, 3, 1.4], p: [-8, 7.6, 0], c: 0xe86a5c }, { s: [2, 1.2, 11], p: [19.5, 2.6, 0], c: 0xe8b23a },
  ];
  for (let x = -18; x <= 16; x += 5) for (const z of [-3.2, 0, 3.2]) {
    if (x > -10 && x < -1 && Math.abs(z) < 3) continue;
    const c = CARS[Math.floor(r() * CARS.length)];
    L.push({ s: [4.2, 0.9, 1.8], p: [x, 2.35, z], c }, { s: [2.3, 0.75, 1.6], p: [x - 0.2, 3.15, z], c }, { s: [2.35, 0.45, 1.62], p: [x - 0.2, 3.2, z], c: 0x2d3a46 });
  }
  colorMesh(g, L);
  const wm = new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(46, 12), wm); wake.rotation.x = -Math.PI / 2; wake.position.set(-40, 0.15, 0); g.add(wake);
  const bow = new THREE.Mesh(new THREE.PlaneGeometry(10, 18), wm); bow.rotation.x = -Math.PI / 2; bow.rotation.z = Math.PI / 2; bow.position.set(21, 0.18, 0); g.add(bow);
  return g;
}

// Deck barge (along +x) carrying a crawler crane. Returns {g, turret, boom, tip(world Vector3)}
export function bargeCrane(parent, boomLen = 30) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [26, 2.2, 13], p: [0, 0.1, 0], c: 0x5a5f66 }, { s: [26.2, 0.3, 13.2], p: [0, 1.3, 0], c: 0xb8a36a },
    { s: [3, 1.6, 3], p: [-10, 2.2, 4], c: 0xe86a5c }, { s: [3, 1.6, 3], p: [-10, 2.2, -4], c: 0x4f8fd6 }]);
  const turret = new THREE.Group(); turret.position.set(2, 1.45, 0); g.add(turret);
  colorMesh(turret, [{ s: [9, 1.2, 6.5], p: [0, 0.6, 0], c: 0x333333 }, { s: [7, 3.6, 5], p: [-1.2, 3, 0], c: 0xf2b632 },
    { s: [2.2, 2.2, 2.4], p: [2.4, 2.6, 2], c: 0xf2b632 }, { s: [2.3, 1, 2.45], p: [2.6, 3, 2], c: 0x2d3a46 }, { s: [3, 2.5, 5.2], p: [-4.8, 2.4, 0], c: 0x555b61 }]);
  const boom = new THREE.Group(); boom.position.set(2.5, 3.6, 0); turret.add(boom);
  const bl = [];
  for (const z of [-0.8, 0.8]) for (const y of [-0.5, 0.5]) bl.push({ s: [boomLen, 0.3, 0.3], p: [boomLen / 2, y, z], c: 0xf2b632 });
  for (let x = 1; x < boomLen; x += 2) bl.push({ s: [0.18, 1.0, 1.6], p: [x, 0, 0], c: 0xe0a22a, rz: 0.6 });
  bl.push({ s: [1.2, 1.2, 2], p: [boomLen, 0, 0], c: 0x555b61 });
  colorMesh(boom, bl);
  const tipLocal = new THREE.Vector3(boomLen, -0.6, 0);
  return { g, turret, boom, tip: () => { g.updateMatrixWorld(true); return boom.localToWorld(tipLocal.clone()); } };
}
