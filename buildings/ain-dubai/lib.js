// Ain Dubai helpers. withFollow / placeHud / bandGuard / setRod / canvasTex pattern copied from
// london-eye/lib.js; facadeTex / block adapted from yokohama-osanbashi-terminal/lib.js.
// Plus instanced rods, river props (tug, barge, speedboat), bicycle and palm trees.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look}; plus post-apply hooks ----------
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
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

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
  s.position.addScaledVector(up, dy);
}

// ---------- rods ----------
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
}
export function unitRod(parent, r, material, seg = 8, cast = true) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = cast; parent.add(m); return m;
}
// instanced rods: rods.set(i, A, B, k) with k = grown fraction (0 hides)
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export function instRods(parent, n, r, material, seg = 6, cast = false) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(g, material, n); m.castShadow = cast; m.frustumCulled = false; parent.add(m);
  m.userData.set = (i, A, B, k = 1) => {
    _d.copy(B).sub(A); const len = _d.length();
    _q.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
    _s.set(k > 0.001 ? 1 : 0.0001, Math.max(1e-4, len * k), k > 0.001 ? 1 : 0.0001);
    m.setMatrixAt(i, _m4.compose(A, _q, _s)); m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
export function instMesh(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  m.userData.put = (i, x, y, z, sx = 1, sy = sx, sz = sx, rotY = 0) => {
    _q.setFromAxisAngle(_up, rotY); _p.set(x, y, z); _s.set(sx, sy, sz);
    m.setMatrixAt(i, _m4.compose(_p, _q, _s)); m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

export function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

export function facadeTex({ bays = 4, floors = 6, wall = '#e8e2d6', glass = '#4f7392', glass2 = '#86a9c4', seed = 1 } = {}) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(256, 256, (g) => {
    g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
    const bw = 256 / bays, fh = 256 / floors;
    for (let i = 0; i < bays; i++) for (let j = 0; j < floors; j++) {
      const v = r();
      g.fillStyle = v < 0.15 ? '#2e4459' : v < 0.35 ? glass2 : glass;
      g.fillRect(i * bw + bw * 0.1, j * fh + fh * 0.2, bw * 0.8, fh * 0.6);
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(i * bw + bw * 0.1, j * fh + fh * 0.2, bw * 0.25, fh * 0.6);
    }
  }, [1, 1]);
}
const _texMats = new Map();
export function block(parent, kit, [w, h, d], [x, y, z], tex, { bay = 12, story = 18, roof = 0xcfcac0 } = {}) {
  const key = (t, rx, ry) => `${t.uuid}|${Math.round(rx)}|${Math.round(ry)}`;
  const mk = (rx, ry) => {
    const k = key(tex, rx, ry); if (_texMats.has(k)) return _texMats.get(k);
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry)));
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.05 }); _texMats.set(k, m); return m;
  };
  const side = mk(w / bay, h / story), end = mk(d / bay, h / story), top = kit.mat(roof);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [end, end, top, top, side, side]);
  m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- water craft (travel along local +x) ----------
export function tug(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [14, 2.6, 6], color, [0, -1.4, 0]);
  const b = kit.box(g, [4.2, 2.6, 4.2], color, [6.8, -1.4, 0]); b.rotation.y = Math.PI / 4;
  kit.box(g, [5, 3, 4.4], 0xf4f1ea, [0.5, 1.2, 0]); kit.box(g, [5.1, 0.9, 4.5], 0x2d3a46, [0.5, 2.9, 0]);
  kit.box(g, [1.2, 3, 1.2], 0x3a3f47, [-1.2, 4.2, 0]);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(22, 6), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.85 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-16, -1.3, 0); g.add(wake);
  return g;
}
export function barge(kit, parent, len = 60, wid = 52) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [len, 4, wid], 0x4a5560, [0, -3.2, 0]);
  kit.box(g, [len + 0.3, 0.6, wid + 0.3], 0xf2b632, [0, 0.6, 0]);
  for (let k = 0; k < 6; k++) kit.box(g, [3, 1.4, 3], 0x2f353b, [-len / 2 + 5 + k * (len - 10) / 5, 0.8, wid / 2 - 3]);
  return g;
}
export function speedboat(kit, parent, color = 0xffffff, trim = 0xe8402f) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 1.4, 3.2], color, [0, -0.6, 0]);
  const bow = kit.box(g, [2.6, 1.4, 2.6], color, [4.6, -0.6, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [9.1, 0.35, 3.3], trim, [0, 0.5, 0]);
  kit.box(g, [2.6, 1.0, 2.6], 0x2d3a46, [0.5, 0.8, 0], { roughness: 0.3 });
  kit.person(g, [-1.5, 0.5, 0.6], 0.9); kit.person(g, [-2.6, 0.5, -0.6], 0.9);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.2), new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.9 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-17, -1.1, 0); g.add(wake);
  return g;
}

// ---------- bicycle (wheels in local XY plane, rides along +x), wheel radius ~0.35 * s ----------
export function bicycle(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const wheels = [];
  for (const x of [-0.55, 0.55]) {
    const w = new THREE.Group(); w.position.set(x, 0.35, 0); g.add(w);
    w.add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 6, 28), kit.mat(0x222222)));
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; kit.rod(w, [0, 0, 0], [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0], 0.008, 0xc8c8c8); }
    wheels.push(w);
  }
  const fm = 0x2f8fd6;
  kit.rod(g, [-0.55, 0.35, 0], [0, 0.75, 0], 0.03, fm); kit.rod(g, [0, 0.75, 0], [0.45, 0.8, 0], 0.03, fm);
  kit.rod(g, [0.45, 0.8, 0], [0.55, 0.35, 0], 0.03, fm); kit.rod(g, [-0.55, 0.35, 0], [0.05, 0.35, 0], 0.03, fm);
  kit.rod(g, [0.05, 0.35, 0], [0, 0.75, 0], 0.03, fm); kit.rod(g, [0.05, 0.35, 0], [0.45, 0.8, 0], 0.03, fm);
  const rider = kit.person(g, [0, 0.55, 0], 0.85);
  g.scale.setScalar(s); g.userData.wheels = wheels; g.userData.rider = rider;
  return g;
}

// ---------- palm tree ----------
const _palmTrunk = new THREE.CylinderGeometry(0.22, 0.38, 1, 6); _palmTrunk.translate(0, 0.5, 0);
const _frond = new THREE.BoxGeometry(3.4, 0.08, 0.7); _frond.translate(1.7, 0, 0);
export function palm(kit, parent, [x, y, z], h = 9, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const tr = new THREE.Mesh(_palmTrunk, kit.mat(0x9a7b55)); tr.scale.set(1, h, 1); tr.rotation.z = Math.sin(seed) * 0.08; tr.castShadow = true; g.add(tr);
  const top = new THREE.Group(); top.position.set(-Math.sin(seed) * 0.08 * h, h, 0); g.add(top);
  for (let k = 0; k < 7; k++) {
    const f = new THREE.Mesh(_frond, kit.mat(k % 2 ? 0x4f9a45 : 0x5fae4f)); f.rotation.y = k / 7 * Math.PI * 2 + seed; f.rotation.z = -0.45; f.castShadow = true; top.add(f);
  }
  return g;
}
