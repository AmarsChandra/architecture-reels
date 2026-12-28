// Bellas Artes helpers (follow shots + caption-band guard adapted from the factory's example libs),
// plus canvas textures for the soil cutaway.
import * as THREE from 'three';

export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Horizontal soil bands with grains (repeats), used for the clay / aquifer faces.
export function bandTexture(cols, { bands = 14, specks = 900, speck = '#3b2f22', seed = 1, w = 128, h = 512 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (let i = 0; i < bands; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(0, i * h / bands, w, h / bands + 1); }
  for (let i = 0; i < specks; i++) { const x = hash(i, seed) * w, y = hash(seed, i + 7) * h; g.fillStyle = i % 5 ? speck : 'rgba(255,255,255,0.35)'; g.fillRect(x, y, 2 + (i % 3), 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Follow shots: dir.follow(t0, (t,u) => ({pos, look}), fov)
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
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Keep overlay sprites out of the caption band (fractions of frame height, 0 = top).
export function withBandGuard(dir, scene, lo = 0.40, hi = 0.60) {
  const base = dir.apply.bind(dir), cam = dir.cam, moved = new Map();
  const v = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    for (const [o, st] of moved) if (o.position.equals(st.shifted)) o.position.copy(st.orig);
    moved.clear();
    const i = base(t);
    cam.updateMatrixWorld(); up.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cam.aspect;
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(cam.position); const d = v.dot(f); if (d <= cam.near) return;
      const half = d * tanH, y = v.dot(up), h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y;
      const bot = y - o.center.y * h, top = bot + h;
      const toFrac = yy => (1 - yy / half) / 2;
      const fTop = toFrac(top), fBot = toFrac(bot);
      if (fBot < lo || fTop > hi) return;
      const upGap = fBot - lo, downGap = hi - fTop;
      const dy = (upGap <= downGap ? upGap : -downGap) * 2 * half;
      const st = { orig: o.position.clone() };
      const off = up.clone().multiplyScalar(dy);
      if (o.parent && o.parent !== scene) { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); o.position.copy(wp.clone().add(off).applyMatrix4(pinv)); }
      else o.position.add(off);
      st.shifted = o.position.clone(); moved.set(o, st); o.updateMatrixWorld();
    });
    return i;
  };
  return dir;
}

