// Evergreen Point Floating Bridge helpers: follow shots, live label, HUD overlays, merged vertex-coloured boxes,
// sailboat / truck / tug props (copied from lake-pontchartrain-causeway/lib.js), plus pontoon and deck part lists.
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

// ---------- props ----------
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


// ---------- floating bridge parts (local origin = waterline at the part centre, bridge runs along x) ----------
// Hollow concrete pontoon: length L, width W, height H, top at y = top. Stripes = internal cell walls, waterline stain, hatches.
export function pontoonList(L, W, H, top, { c = 0xcbc8bf, stripe = 0xb3b0a8, stain = 0x7f8c86, hatch = 0x5f656c } = {}) {
  const out = [{ s: [L, H, W], p: [0, top - H / 2, 0], c }];
  out.push({ s: [L + 0.12, 0.9, W + 0.12], p: [0, -0.2, 0], c: stain });
  for (let x = -L / 2 + 5; x < L / 2 - 1; x += 10) for (const z of [W / 2 + 0.07, -W / 2 - 0.07]) out.push({ s: [0.7, H - 1.6, 0.14], p: [x, top - H / 2 + 0.3, z], c: stripe });
  for (const x of [L / 2 + 0.07, -L / 2 - 0.07]) for (let z = -W / 2 + 4; z < W / 2 - 1; z += 7) out.push({ s: [0.14, H - 1.6, 0.7], p: [x, top - H / 2 + 0.3, z], c: stripe });
  for (let x = -L / 2 + 8; x < L / 2 - 4; x += 14) for (const z of [-W / 4, W / 4]) out.push({ s: [2.4, 0.35, 2.4], p: [x, top + 0.17, z], c: hatch });
  for (let x = -L / 2 + 3; x < L / 2; x += 9) for (const z of [W / 2 - 0.7, -W / 2 + 0.7]) out.push({ s: [0.6, 0.7, 0.6], p: [x, top + 0.35, z], c: 0x3f444a });
  return out;
}
// Deck on columns (local origin = deck top at the pontoon centre): slab, caps, road, lanes, barriers, lamps
export function deckList(L, W, { road = 0x4a4f55 } = {}) {
  const out = [{ s: [L - 0.1, 1.2, W], p: [0, -0.6, 0], c: 0xd8d4cb }, { s: [L - 0.1, 0.06, W - 1.6], p: [0, 0.03, 0], c: road }];
  for (let x = -L / 2 + 11; x < L / 2; x += 22) out.push({ s: [2.2, 1.4, W - 6], p: [x, -1.9, 0], c: 0xc9c4ba });
  for (const z of [-W / 2 + 0.4, W / 2 - 0.4, -0.5, 0.5]) out.push({ s: [L - 0.1, 0.9, 0.5], p: [0, 0.45, z], c: 0xeeebe4 });
  for (const z of [-12.5, -8.5, -4.5, 4.5, 8.5, 12.5]) for (let x = -L / 2 + 2; x < L / 2 - 2; x += 7) out.push({ s: [3, 0.05, 0.18], p: [x, 0.07, z], c: 0xf4f0d8 });
  for (let x = -L / 2 + 14; x < L / 2; x += 27) out.push({ s: [0.3, 8, 0.3], p: [x, 4, 0], c: 0x9aa1a8 }, { s: [5, 0.25, 0.25], p: [x, 7.9, 0], c: 0x9aa1a8 }, { s: [1, 0.35, 0.7], p: [x - 2.4, 7.7, 0], c: 0xf4e7b0 }, { s: [1, 0.35, 0.7], p: [x + 2.4, 7.7, 0], c: 0xf4e7b0 });
  return out;
}
// Columns of unit height (scale y to set height), local origin = pontoon top
export function columnList(L, W) {
  const out = [];
  for (let x = -L / 2 + 11; x < L / 2; x += 22) for (const z of [-W / 2 + 5, W / 2 - 5]) out.push({ s: [1.8, 1, 1.8], p: [x, 0.5, z], c: 0xd2cdc3 });
  return out;
}
