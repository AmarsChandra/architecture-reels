// Ganvie stilt village helpers. withFollow / liveLabel / placeHud / colorGeo / colorMesh / vcMat copied from
// uros-floating-islands/lib.js; woven/tin textures, stilt houses, pirogues, villagers and fish are new.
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
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
// woven bamboo / palm wall: basket-weave checker of light and dark strips
export function wovenTexture(seed = 3, a = '#d9b879', b = '#9c7440') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R(seed);
  g.fillStyle = b; g.fillRect(0, 0, 256, 256);
  const n = 8, s = 256 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const hor = (i + j) % 2 === 0;
    for (let k = 0; k < 4; k++) {
      g.fillStyle = `hsl(36, ${40 + r() * 15}%, ${58 + r() * 14}%)`;
      if (hor) g.fillRect(i * s + 1, j * s + 1 + k * s / 4, s - 2, s / 4 - 2); else g.fillRect(i * s + 1 + k * s / 4, j * s + 1, s / 4 - 2, s - 2);
    }
  }
  return tex(c);
}
// corrugated tin: ridges with rust streaks
export function tinTexture(seed = 5, base = [150, 160, 166]) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R(seed);
  for (let x = 0; x < 128; x++) { const l = 0.75 + 0.25 * Math.sin(x / 128 * Math.PI * 16); g.fillStyle = `rgb(${base[0] * l | 0},${base[1] * l | 0},${base[2] * l | 0})`; g.fillRect(x, 0, 1, 128); }
  for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(150,70,30,${0.15 + r() * 0.3})`; g.fillRect(r() * 128, r() * 128, 4 + r() * 20, 4 + r() * 40); }
  return tex(c);
}

// ---------- merged stilt-house template (local +z = front; y = 0 is the water line) ----------
// variant: 0 grey tin, 1 rusty tin, 2 thatch, 3 long blue-grey tin
export function houseGeo(variant = 0, FH = 2.4, { posts = true, ladder = true } = {}) {
  const L = [], W = variant === 3 ? 7 : 5, D = 4, post = 0x5a3b26, wood = 0x8a6440, wall = variant === 2 ? 0xc9a464 : 0xcfae72, slat = 0x8e6a3c;
  const roof = [0x9aa3a8, 0xa4643c, 0xb08a4a, 0x7e95a6][variant];
  const bot = -2.2, ph = FH - bot;
  if (posts) for (const x of [-W / 2 + 0.3, 0, W / 2 - 0.3]) for (const z of [-D / 2 + 0.3, 0, D / 2 + 0.9]) L.push({ s: [0.24, ph, 0.24], p: [x, bot + ph / 2, z], c: post });
  L.push({ s: [W + 0.6, 0.2, D + 1.6], p: [0, FH, 0.6], c: wood });
  const wh = 2.2, wy = FH + 0.1 + wh / 2;
  L.push({ s: [W - 0.4, wh, D - 0.4], p: [0, wy, 0], c: wall });
  for (let x = -W / 2 + 0.5; x < W / 2 - 0.3; x += 0.55) for (const z of [D / 2 - 0.19, -D / 2 + 0.19]) L.push({ s: [0.08, wh, 0.04], p: [x, wy, z], c: slat });
  for (let z = -D / 2 + 0.5; z < D / 2 - 0.3; z += 0.55) for (const x of [W / 2 - 0.19, -W / 2 + 0.19]) L.push({ s: [0.04, wh, 0.08], p: [x, wy, z], c: slat });
  L.push({ s: [0.9, 1.7, 0.06], p: [-W * 0.18, FH + 0.95, D / 2 - 0.17], c: 0x3b2a1c });
  L.push({ s: [0.06, 0.6, 0.8], p: [W / 2 - 0.17, wy + 0.2, 0], c: 0x2e2218 });
  L.push({ s: [0.8, 0.6, 0.06], p: [W * 0.22, wy + 0.2, D / 2 - 0.17], c: 0x2e2218 });
  const rt = variant === 2 ? 0.35 : 0.1, rw = D / 2 + 0.6, ang = variant === 2 ? 0.62 : 0.42;
  for (const s of [-1, 1]) L.push({ s: [W + 0.6, rt, rw / Math.cos(ang) + 0.2], p: [0, FH + 0.1 + wh + Math.tan(ang) * rw / 2, s * rw / 2], rx: s * ang, c: roof });
  for (const s of [-1, 1]) L.push({ geo: gableGeo(D - 0.4, Math.tan(ang) * (D / 2 - 0.2)), s: [1, 1, 1], p: [s * (W / 2 - 0.2), FH + 0.1 + wh, 0], ry: Math.PI / 2, c: wall });
  // veranda rail + ladder to the water
  L.push({ s: [W + 0.6, 0.08, 0.08], p: [0, FH + 0.9, D / 2 + 1.35], c: wood });
  for (const x of [-W / 2, W / 2]) L.push({ s: [0.08, 0.9, 0.08], p: [x, FH + 0.45, D / 2 + 1.35], c: wood });
  const lx = W / 2 - 0.9;
  if (ladder) for (const dx of [-0.3, 0.3]) L.push({ s: [0.08, FH + 0.4, 0.08], p: [lx + dx, (FH - 0.4) / 2, D / 2 + 1.5], c: wood });
  if (ladder) for (let y = 0.0; y < FH; y += 0.45) L.push({ s: [0.6, 0.06, 0.08], p: [lx, y, D / 2 + 1.5], c: wood });
  return colorGeo(L);
}
export function gableGeo(w, h) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const g = new THREE.ShapeGeometry(s); return g;
}

// ---------- pirogue (dugout canoe) along local x, length L ----------
function lens(L, w) { const s = new THREE.Shape(); s.moveTo(-L / 2, 0); s.quadraticCurveTo(0, w, L / 2, 0); s.quadraticCurveTo(0, -w, -L / 2, 0); return s; }
export function canoeGeo(L = 6, w = 0.9, h = 0.42) {
  const hull = new THREE.ExtrudeGeometry(lens(L, w), { depth: h, bevelEnabled: false, curveSegments: 10 }); hull.rotateX(-Math.PI / 2); hull.translate(0, -0.12, 0);
  const inner = new THREE.ShapeGeometry(lens(L * 0.9, w * 0.82), 10); inner.rotateX(-Math.PI / 2); inner.translate(0, h - 0.13, 0);
  return colorGeo([{ geo: hull, p: [0, 0, 0], c: 0x5b3a22 }, { geo: inner, p: [0, 0, 0], c: 0x2f1d10 }, { s: [0.12, 0.06, w * 0.9], p: [L * 0.18, h - 0.1, 0], c: 0x7a5232 }, { s: [0.12, 0.06, w * 0.9], p: [-L * 0.2, h - 0.1, 0], c: 0x7a5232 }]);
}

// ---------- villager: wrap + head-tie in bright cloth ----------
export const CLOTH = [0xe8562a, 0xf2b632, 0x2f7fc1, 0x3aa57a, 0xd9437b, 0x7b4fd1, 0x19a7a0];
const wrapGeo = new THREE.ConeGeometry(0.42, 0.95, 8), tieGeo = new THREE.SphereGeometry(0.24, 8, 6);
export function villager(kit, parent, [x, y, z], color, tie = null) {
  const g = kit.person(parent, [x, y, z]);
  const p = new THREE.Mesh(wrapGeo, kit.mat(color)); p.position.y = 0.5; p.castShadow = true; g.add(p);
  if (tie != null) { const h = new THREE.Mesh(tieGeo, kit.mat(tie)); h.scale.set(1, 0.7, 1); h.position.y = 1.66; g.add(h); }
  return g;
}
// paddler sitting in a canoe; returns {g, paddle} (paddle pivot animates)
export function paddler(kit, parent, [x, y, z], color, tie) {
  const g = villager(kit, parent, [x, y, z], color, tie); g.scale.setScalar(0.85);
  const piv = new THREE.Group(); piv.position.set(0, 1.0, 0.25); g.add(piv);
  kit.rod(piv, [0.5, 0.9, 0], [-0.6, -1.7, 0.3], 0.04, 0x8a6a4a);
  kit.box(piv, [0.55, 0.06, 0.22], 0x7a5232, [-0.62, -1.75, 0.3], { center: true });
  return { g, piv };
}

// ---------- fish: merged body + tail along +x ----------
export function fishGeo(c = 0x8fa3ad) {
  const body = new THREE.SphereGeometry(0.5, 8, 6);
  const tail = new THREE.ConeGeometry(0.28, 0.4, 4);
  return colorGeo([{ geo: body, s: [0.6, 0.26, 0.14], p: [0, 0, 0], c }, { geo: tail, s: [1, 1, 0.3], p: [-0.38, 0, 0], rz: Math.PI / 2, c: 0x6b7c85 }]);
}
