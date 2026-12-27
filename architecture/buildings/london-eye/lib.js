// London Eye helpers: follow shots + post-camera hooks, HUD overlays, caption-band guard, rods,
// canvas textures, river props (tour boat, tug, barge), bicycle, capsule.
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

// ---------- HUD: keep an overlay sprite at a fixed screen spot (NDC sx, sy), height = frac of frame height ----------
// Caption band is NDC -0.16..0.16 — keep sy (centre) above ~0.4 or below ~-0.4.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// push a world-anchored sprite out of the caption band (NDC lo..hi), after the camera is placed
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  if (!s.visible) return;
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
  const off = up.multiplyScalar(dy);
  if (s.parent) { const inv = new THREE.Matrix4().copy(s.parent.matrixWorld).invert(); s.position.copy(wp.add(off).applyMatrix4(inv)); }
  else s.position.add(off);
}

// ---------- rods ----------
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
  m.userData.len = len;
}

export function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// ---------- text sprite whose text can change (counters) ----------
export function liveLabel(parent, worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- river props (all travel along local +x) ----------
export function tourBoat(kit, parent, color = 0xffffff, trim = 0x2f6fb0) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [22, 2.4, 6], color, [0, -1.2, 0]);
  kit.box(g, [22.2, 0.6, 6.2], trim, [0, 0.6, 0]);
  kit.box(g, [15, 2.6, 5.2], 0xf4f1ea, [-1.5, 1.2, 0]);
  kit.box(g, [15.2, 1.2, 5.3], 0x2d3a46, [-1.5, 2.0, 0], { roughness: 0.3 });
  kit.box(g, [15.4, 0.3, 5.6], trim, [-1.5, 3.8, 0]);
  const bow = kit.box(g, [4.3, 2.4, 4.3], color, [11, -1.2, 0]); bow.rotation.y = Math.PI / 4;
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(26, 6), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.75 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-22, -2.3, 0); g.add(wake);
  for (let n = 0; n < 10; n++) kit.person(g, [-8 + n * 1.6, 4.0, (n % 2 ? 1.4 : -1.4)], 0.9);
  return g;
}
export function tug(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [11, 2.2, 4.4], color, [0, -1.4, 0]);
  const b = kit.box(g, [3.1, 2.2, 3.1], color, [5.2, -1.4, 0]); b.rotation.y = Math.PI / 4;
  kit.box(g, [4, 2.6, 3.4], 0xf4f1ea, [0.8, 0.8, 0]); kit.box(g, [4.1, 0.7, 3.5], 0x2d3a46, [0.8, 2.3, 0]);
  kit.box(g, [1, 2.4, 1], 0x3a3f47, [-0.6, 3.4, 0]);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.5), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-12, -2.3, 0); g.add(wake);
  return g;
}
export function barge(kit, parent, len = 40) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [len, 2.6, 12], 0x4a5560, [0, -2.2, 0]);
  kit.box(g, [len + 0.2, 0.4, 12.2], 0xf2b632, [0, 0.1, 0]);
  return g;
}

// ---------- bicycle (wheels in local XY plane, rides along +x), wheel radius ~0.35 * s ----------
export function bicycle(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const wheels = [];
  for (const x of [-0.55, 0.55]) {
    const w = new THREE.Group(); w.position.set(x, 0.35, 0); g.add(w);
    w.add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 6, 28), kit.mat(0x222222)));
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; kit.rod(w, [0, 0, 0], [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0], 0.006, 0xc8c8c8); }
    wheels.push(w);
  }
  const fm = 0xe8402f;
  kit.rod(g, [-0.55, 0.35, 0], [0, 0.75, 0], 0.025, fm); kit.rod(g, [0, 0.75, 0], [0.45, 0.8, 0], 0.025, fm);
  kit.rod(g, [0.45, 0.8, 0], [0.55, 0.35, 0], 0.025, fm); kit.rod(g, [-0.55, 0.35, 0], [0.05, 0.35, 0], 0.025, fm);
  kit.rod(g, [0.05, 0.35, 0], [0, 0.75, 0], 0.025, fm); kit.rod(g, [0.05, 0.35, 0], [0.45, 0.8, 0], 0.025, fm);
  const rider = kit.person(g, [0, 0.55, 0], 0.85);
  g.scale.setScalar(s); g.userData.wheels = wheels; g.userData.rider = rider;
  return g;
}

// ---------- capsule: ovoid glass pod, long axis along z (parallel to the axle) ----------
const capGeo = new THREE.SphereGeometry(1, 20, 12);
export function capsule(kit, parent, glassMat, frameMat, numberTex) {
  const g = new THREE.Group(); parent.add(g);
  const shell = new THREE.Mesh(capGeo, glassMat); shell.scale.set(2.3, 2.1, 4.2); shell.castShadow = true; g.add(shell);
  for (const z of [-3.2, 0, 3.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(z ? 1.7 : 2.35, 0.16, 6, 20), frameMat); ring.position.z = z; ring.scale.y = z ? 0.95 : 0.92; g.add(ring);
  }
  kit.box(g, [3.6, 0.25, 7], 0xdcdcdc, [0, -1.3, 0]);
  kit.box(g, [0.8, 0.35, 3], 0xdcdcdc, [0, 1.95, 0]);                 // roof fairing (Gus's seat)
  const ppl = [];
  for (let n = 0; n < 3; n++) ppl.push(kit.person(g, [(n - 1) * 0.6, -1.2, -2 + n * 1.8], 0.7));
  if (numberTex) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: numberTex, transparent: true }));
    p.position.set(0, 0.2, -4.35); p.rotation.y = Math.PI; g.add(p);
  }
  g.userData.ppl = ppl;
  return g;
}
