// Atlantic Ocean Road helpers: follow shots + live label (pattern copied from louvre-pyramid / oresund lib.js),
// merged vertex-coloured boxes, rock blobs, village houses, fishing boats, HUD overlays.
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

// ---------- jagged low-poly rock geometry (unit size, seeded) ----------
export function rockGeo(r, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const key = v.toArray().map(a => a.toFixed(3)).join(',');
    if (!seen.has(key)) seen.set(key, 0.78 + r() * 0.42);
    v.multiplyScalar(seen.get(key)); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

// triangular prism roof along local x, ridge at y=h, width w, length L (centre at 0)
function roofGeo(L, w, h) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2); g.rotateY(Math.PI / 2); return g;
}
// wooden coastal house (gable roof), returns list entries for colorMesh at (x,y,z) rotated ry
export function houseList(x, y, z, ry, body, { L = 8, W = 5.5, H = 4.2, roof = 0x3a3f47 } = {}) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c];
  const out = [{ s: [L, H, W], p: P(0, H / 2, 0), c: body, ry }];
  out.push({ geo: roofGeo(L + 0.6, W + 0.8, 2.6), p: P(0, H, 0), c: roof, ry });
  for (let k = -1; k <= 1; k += 2) out.push({ s: [1.1, 1.1, W + 0.08], p: P(k * L * 0.25, H * 0.55, 0), c: 0xf6f2e8, ry });
  out.push({ s: [0.8, 1.6, 0.8], p: P(L * 0.3, H + 1.6, 0), c: 0x8a8f96, ry });
  return out;
}

// small fishing boat along local +x, waterline y=0
export function fishingBoat(parent, hull = 0xf1ede4, trim = 0x2f5fa8) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [9, 1.8, 3.4], p: [0, 0.1, 0], c: hull }, { s: [2.4, 1.8, 2.4], p: [4.3, 0.1, 0], c: hull, ry: Math.PI / 4 },
    { s: [9.1, 0.45, 3.5], p: [0, 0.9, 0], c: trim }, { s: [3, 2.4, 2.6], p: [-1.6, 2.2, 0], c: 0xf6f2e8 },
    { s: [3.05, 0.7, 2.65], p: [-1.6, 2.7, 0], c: 0x2d3a46 }, { s: [0.25, 5.5, 0.25], p: [1.8, 3.5, 0], c: 0xdddddd },
    { s: [0.15, 0.15, 3.2], p: [1.8, 5.2, 0], c: 0xdddddd }, { s: [1.2, 0.6, 1.2], p: [-3.6, 1.3, 0], c: 0xe8a33a },
  ]);
  return g;
}
