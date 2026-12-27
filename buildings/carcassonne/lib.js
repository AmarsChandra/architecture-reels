// Carcassonne helpers: textures, ellipse geometry, follow shots, HUD labels, caption-band guard.
// (follow / HUD / band-guard patterns adapted from the fort-boyard and fort-bourtange projects)
import * as THREE from 'three';

// ---------- flat-shaded unique material cache
const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ---------- ashlar stone texture (running bond), rgb base
export function stoneTex(rng, base, seed = 3, rows = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed), bh = 256 / rows, bw = bh * 1.6;
  g.fillStyle = '#7a6e60'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < rows; row++) for (let b = -1; b < 256 / bw + 1; b++) {
    const x = b * bw + (row % 2 ? bw / 2 : 0), y = row * bh, v = (r() - 0.5) * 34;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.9 | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    for (let s = 0; s < 5; s++) { g.fillStyle = `rgba(80,70,60,${0.08 + r() * 0.12})`; g.fillRect(x + 6 + r() * (bw - 20), y + 6 + r() * (bh - 20), 3 + r() * 8, 2 + r() * 5); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// ---------- speckled ground texture, world tile size `tile` metres (for planes with world-sized UVs)
export function speckTex(rng, base, cols, tile, { n = 900, rmin = 5, rmax = 22, seed = 1, stripes = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (stripes) for (let k = 0; k < 256; k += 256 / stripes) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, k, 256, 128 / stripes); }
  for (let k = 0; k < n; k++) {
    const x = r() * 256, y = r() * 256, rad = rmin + r() * (rmax - rmin); g.fillStyle = cols[k % cols.length];
    for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rad, rad * 0.7, 0, 0, 6.3); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const texMat = (tex, o = {}) => new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, map: tex, roughness: o.roughness ?? 0.9, metalness: 0 });

// ---------- ellipse (x = a cos th, z = b sin th)
export const ell = (a, b, th) => [a * Math.cos(th), b * Math.sin(th)];
export const nrmE = (a, b, th) => { const x = Math.cos(th) / a, z = Math.sin(th) / b, l = Math.hypot(x, z); return [x / l, z / l]; };
// point on ellipse (a,b) at th, pushed `off` metres along the outward normal, at height y
export const onE = (a, b, th, off = 0, y = 0) => { const p = ell(a, b, th), n = nrmE(a, b, th); return new THREE.Vector3(p[0] + n[0] * off, y, p[1] + n[1] * off); };
export const tanE = (a, b, th) => { const n = nrmE(a, b, th); return new THREE.Vector3(-n[1], 0, n[0]); };

// gable roof prism, ridge along x, base at y=0
export function prismGeo(w, d, h) {
  const sh = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
}

// ---------- follow shots: fn(t,u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// keep a world-anchored sprite (bubble/label) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}
