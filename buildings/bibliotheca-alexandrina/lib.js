// Bibliotheca Alexandrina helpers: follow-camera shots and screen-space overlays (pattern adapted from
// rundetaarn/lib.js), plus textures (granite blocks, carved glyphs), palms and a terrace-band builder.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y, v.z]; }

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, a, b) {
  _d.copy(b).sub(a); const len = Math.max(1e-3, _d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}
export function unitRod(parent, r, material, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); parent.add(m); return m;
}

const seeded = seed => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

// Grey granite in staggered courses of blocks.
export function graniteTexture(seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = seeded(seed);
  g.fillStyle = '#6f7275'; g.fillRect(0, 0, 256, 256);
  const bw = 64, bh = 32;
  for (let row = 0; row < 8; row++) for (let x = -bw; x < 256 + bw; x += bw) {
    const off = (row % 2) * bw / 2, v = 150 + Math.floor(r() * 30);
    g.fillStyle = `rgb(${v - 6},${v - 3},${v})`; g.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
    for (let k = 0; k < 40; k++) { const q = v - 30 + Math.floor(r() * 60); g.fillStyle = `rgb(${q},${q},${q + 4})`; g.fillRect(x + off + 2 + r() * (bw - 6), row * bh + 2 + r() * (bh - 6), 2, 2); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// Transparent texture of carved characters from many writing systems, plus notes and maths.
export const GLYPHS = ['A', 'Ω', 'Ж', 'ا', 'ب', 'ع', 'ש', 'א', 'अ', 'क', 'ক', 'க', '字', '書', '光', 'あ', 'カ', '한', 'ᚠ', 'ᛟ', 'Σ', 'λ', 'ß', 'Ñ', 'ج', 'ญ', 'ก', 'ॐ', '⠿', '⠕', '♪', '♫', '𝄞', '∑', 'π', '√', '∞', '∫', '=', 'Ψ', 'Φ', 'Я', 'ℵ', 'ዐ', 'ሀ', 'Ꭰ', 'ꓤ', 'ⴰ', 'ⵣ'];
export function glyphTexture(seed = 1, w = 512, h = 832) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(seed);
  const cell = 64;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let y = cell / 2; y < h; y += cell) for (let x = cell / 2; x < w; x += cell) {
    if (r() < 0.18) continue;
    const ch = GLYPHS[Math.floor(r() * GLYPHS.length)], s = 34 + r() * 26, px = x + (r() - 0.5) * 14, py = y + (r() - 0.5) * 14;
    g.font = `700 ${s.toFixed(0)}px "DejaVu Sans","FreeSerif","WenQuanYi Zen Hei",sans-serif`;
    g.fillStyle = 'rgba(235,235,238,0.55)'; g.fillText(ch, px + 2, py + 2);   // lit lower lip of the cut
    g.fillStyle = 'rgba(38,40,44,0.95)'; g.fillText(ch, px, py);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Palm tree: trunk + drooping fronds.
const palmTrunk = new THREE.CylinderGeometry(0.22, 0.35, 1, 7); palmTrunk.translate(0, 0.5, 0);
const frond = new THREE.BoxGeometry(3.6, 0.12, 0.9); frond.translate(1.8, 0, 0);
export function palm(kit, parent, [x, y, z], h = 8, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const tr = new THREE.Mesh(palmTrunk, kit.mat(0x9a7b57)); tr.scale.y = h; tr.castShadow = true; g.add(tr);
  const r = seeded(seed + 11);
  for (let k = 0; k < 7; k++) {
    const f = new THREE.Mesh(frond, kit.mat(k % 2 ? 0x5f9a45 : 0x4f8a3c)); f.position.y = h; f.rotation.order = 'YZX';
    f.rotation.y = k / 7 * Math.PI * 2 + r(); f.rotation.z = -0.35 - r() * 0.3; f.castShadow = true; g.add(f);
  }
  return g;
}

// Polygon of the circle (radius R) between z0 and z1 (z0 < z1), in XY of a Shape (shape y = -world z).
// Optional ellipse: centre z = zc, z semi-axis rz (defaults to a circle at the origin).
export function bandShape(R, z0, z1, n = 40, zc = 0, rz = R) {
  const pts = [];
  const xAt = z => R * Math.sqrt(Math.max(0, 1 - ((z - zc) / rz) ** 2));
  for (let k = 0; k <= n; k++) { const z = z0 + (z1 - z0) * k / n; pts.push([xAt(z), z]); }
  for (let k = n; k >= 0; k--) { const z = z0 + (z1 - z0) * k / n; pts.push([-xAt(z), z]); }
  const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}
