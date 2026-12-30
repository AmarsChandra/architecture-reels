// Borneo longhouse helpers. canvasTex, rnd, waterTex, uvBox, withFollow, placeHud, headPivot, setRod, segDist
// copied from kurilpa-bridge/lib.js (copied, not imported); textures and geometry builders written for this project.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function waterTex(seed = 2) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5f8a74'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 120; n++) {
      const x = r() * w, y = r() * h, l = 20 + r() * 60;
      g.strokeStyle = r() > 0.45 ? `rgba(215,240,225,${0.3 + r() * 0.4})` : `rgba(30,60,45,${0.3 + r() * 0.3})`; g.lineWidth = 2 + r() * 3;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 6, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
export function grassTex(seed = 3) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8fb066'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 2600; n++) { const k = r(); g.fillStyle = k > 0.66 ? 'rgba(60,100,40,0.35)' : k > 0.33 ? 'rgba(190,210,120,0.3)' : 'rgba(140,110,70,0.25)'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5); }
  });
}
export function mudTex(seed = 5) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#9a7d58'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 900; n++) { g.fillStyle = r() > 0.5 ? 'rgba(70,52,35,0.3)' : 'rgba(200,175,130,0.3)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); }
  });
}
// bamboo / split-cane wall: vertical stripes
export function bambooTex(seed = 7) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9a66b'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = `rgba(${r() > 0.5 ? '120,90,50' : '230,205,150'},${0.25 + r() * 0.3})`; g.fillRect(x, 0, 3, h); }
    for (let y = 0; y < h; y += 42) { g.fillStyle = 'rgba(90,65,35,0.5)'; g.fillRect(0, y, w, 4); }
  });
}
// planks (floors, decks): horizontal boards
export function plankTex(seed = 9, base = '#8a6a48') {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(40,25,15,0.45)'; g.fillRect(0, y, w, 2); for (let n = 0; n < 6; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '50,35,20' : '170,140,100'},0.25)`; g.fillRect(r() * w, y + 3 + r() * 10, 10 + r() * 30, 1.5); } }
  });
}
// palm-leaf thatch: overlapping horizontal layers
export function thatchTex(seed = 11) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#a7854f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = 'rgba(70,50,25,0.55)'; g.fillRect(0, y, w, 3);
      for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(${r() > 0.5 ? '200,170,110' : '110,85,45'},${0.3 + r() * 0.3})`; g.fillRect(x, y + 3, 1.5, 6 + r() * 7); }
    }
  });
}
export function metalTex() {
  return canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#a9b2b6'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(70,80,85,0.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 4, 0, 2, h); }
  });
}

export function uvBox(w, h, d, tw = 2.4, th = 1.2) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
  return geo;
}
// box geometry centred at p with optional rotation (for merging)
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function gBox(w, h, d, p, rot = [0, 0, 0], tw = 2, th = 2) {
  const g = uvBox(w, h, d, tw, th); _q.setFromEuler(_e.set(...rot)); _m4.compose(new THREE.Vector3(...p), _q, new THREE.Vector3(1, 1, 1)); g.applyMatrix4(_m4); return g;
}
// vertical cylinder from y0 to y1 at (x, z)
export function gCyl(r, x, y0, y1, z, seg = 6) {
  const g = new THREE.CylinderGeometry(r, r * 1.08, y1 - y0, seg); g.translate(x, (y0 + y1) / 2, z); return g;
}

// follow shots + post-camera hooks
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
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy where +-1.78 is the top/bottom edge.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 3) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// the Gus head pivot (head, beak, eyes move together)
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}

const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(1, len * k, 1);
}
export function segDist(P, A, B) {
  const abx = B.x - A.x, aby = B.y - A.y, abz = B.z - A.z, l2 = abx * abx + aby * aby + abz * abz;
  let k = l2 > 0 ? ((P.x - A.x) * abx + (P.y - A.y) * aby + (P.z - A.z) * abz) / l2 : 0; k = Math.max(0, Math.min(1, k));
  const x = A.x + abx * k - P.x, y = A.y + aby * k - P.y, z = A.z + abz * k - P.z; return Math.sqrt(x * x + y * y + z * z);
}
