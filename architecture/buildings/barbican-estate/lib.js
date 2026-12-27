// Barbican Estate helpers: follow shots + path (copied from leadenhall-building/lib.js), instanced boxes,
// screen-anchored overlays + caption-band guard (copied from bank-of-china-tower/lib.js), label checker
// (copied from sainte-chapelle/lib.js), London bus, rect maths and a granite aggregate texture.
import * as THREE from 'three';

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
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}
// piecewise path through keyframes [[pos, look], ...] at u in 0..1 (smooth between keys, never stops)
export function path(keys, u) {
  const n = keys.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), k0 = x - i;
  const k = 0.3 * k0 + 0.7 * (k0 * k0 * (3 - 2 * k0));
  const L = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return { pos: L(keys[i][0], keys[i + 1][0]), look: L(keys[i][1], keys[i + 1][1]) };
}

const _o = new THREE.Object3D();
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function setInst(m, i, p, s, ry = 0, rx = 0, rz = 0) {
  _o.position.set(p[0], p[1], p[2]); _o.rotation.set(rx, ry, rz); _o.scale.set(s[0], s[1], s[2]); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
}

// Place a sprite at a fixed spot on screen (fx, fy: 0..1 from left / top; fh: height as a fraction of frame), scaled by k.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(cam, s, fx, fy, fh, k = 1, d = 40) {
  cam.updateMatrixWorld();
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const b = s.userData.baseScale || (s.userData.baseScale = s.scale.clone());
  const asp = b.x / b.y, H = fh * 2 * half * Math.max(0.001, k);
  s.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, (fx - 0.5) * 2 * half).addScaledVector(_u, (0.5 - fy) * 2 * half);
  s.scale.set(H * asp, H, 1); s.visible = k > 0.001;
}
// Keep a world-anchored sprite out of the caption band (fraction 0..1 from the top). Moves it along camera-up.
export function avoidBand(cam, s, b0 = 0.39, b1 = 0.61) {
  if (!s.visible) return;
  cam.updateMatrixWorld();
  cam.getWorldDirection(_f); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const v = s.position.clone(); if (s.parent) s.parent.localToWorld(v);
  const d = v.clone().sub(cam.position).dot(_f); if (d <= 0.5) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const p = v.clone().project(cam); const cy = (1 - p.y) / 2;
  const hFrac = s.scale.y / (2 * half);
  const top = cy - (1 - s.center.y) * hFrac, bot = cy + s.center.y * hFrac;
  if (bot < b0 || top > b1) return;
  const mid = (top + bot) / 2;
  const dy = mid < 0.5 ? b0 - bot : b1 - top;
  const wv = _u.clone().multiplyScalar(-dy * 2 * half);
  if (s.parent) { const w = v.add(wv); s.position.copy(s.parent.worldToLocal(w)); } else s.position.add(wv);
}

// Debug: report overlay sprites that enter the caption band (42-58% of frame height) or overlap each other.
export function checkLabels(scene, camera, update, director, t0, t1, step = 0.2) {
  const issues = new Map(), add = (k, t) => { if (!issues.has(k)) issues.set(k, []); issues.get(k).push(Math.round(t * 10) / 10); };
  const v = new THREE.Vector3(), f = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let t = t0; t < t1; t += step) {
    update(t); director.apply(t); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    camera.getWorldDirection(f);
    const boxes = [];
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const d = wp.clone().sub(camera.position).dot(f); if (d <= camera.near) { add(`behind:${o.name || '?'}`, t); return; }
      v.copy(wp).project(camera); sc.setFromMatrixScale(o.matrixWorld);
      const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const hN = sc.y / (d * th), wN = sc.x / (d * th);
      const b = v.y - o.center.y * hN, tp = v.y + (1 - o.center.y) * hN, l = v.x - o.center.x * wN, rr = v.x + (1 - o.center.x) * wN;
      if (rr < -1 || l > 1 || tp < -1 || b > 1) { add(`offscreen:${o.name || '?'}`, t); return; }
      if (tp > 1 || b < -1 || l < -1 || rr > 1) add(`edge:${o.name || '?'}`, t);
      const name = o.name || '?';
      if (b < 0.16 && tp > -0.16) add(`band:${name}`, t);
      boxes.push({ name, b, tp, l, rr, h: hN });
    });
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = boxes[i], B = boxes[j];
      const xo = A.l < B.rr && B.l < A.rr, gap = Math.max(A.b - B.tp, B.b - A.tp);
      if (xo && gap < Math.min(A.h, B.h)) add(`gap:${A.name}/${B.name}`, t);
    }
  }
  for (const [k, ts] of issues) console.error(`LABELCHECK ${k} at ${ts[0]}..${ts[ts.length - 1]} (${ts.length} samples)`);
  if (!issues.size) console.error('LABELCHECK ok');
}

// red double-decker bus (~11 m), faces +x  (from leadenhall-building/lib.js)
export function bus(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.1, 2.5], 0xd8282a, [0, 0.45, 0]);
  kit.box(g, [11, 1.9, 2.5], 0xd8282a, [0, 2.75, 0]);
  kit.box(g, [10.4, 0.9, 2.56], 0x2d3a46, [0, 1.5, 0]);
  kit.box(g, [10.4, 0.9, 2.56], 0x2d3a46, [0, 3.5, 0]);
  kit.box(g, [11.05, 0.15, 2.55], 0xf2f2f2, [0, 2.6, 0]);
  for (const x of [3.6, -3.4]) for (const z of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w);
  }
  parent.add(g); return g;
}

// rect = [x0, z0, x1, z1]; outer minus hole -> up to 4 rects
export function rectMinus(o, h) {
  const out = [];
  if (h[2] <= o[0] || h[0] >= o[2] || h[3] <= o[1] || h[1] >= o[3]) return [o];
  if (h[1] > o[1]) out.push([o[0], o[1], o[2], h[1]]);
  if (h[3] < o[3]) out.push([o[0], h[3], o[2], o[3]]);
  const z0 = Math.max(o[1], h[1]), z1 = Math.min(o[3], h[3]);
  if (h[0] > o[0]) out.push([o[0], z0, h[0], z1]);
  if (h[2] < o[2]) out.push([h[2], z0, o[2], z1]);
  return out;
}

// speckled hammered-granite texture
export function aggregateTex(seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#9d978e'; g.fillRect(0, 0, 256, 256);
  const cols = ['#6f6a64', '#c9c3b8', '#857a72', '#b3a89d', '#5d5a57', '#d8d2c6', '#a08a80'];
  for (let i = 0; i < 2600; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const w = 2 + r() * 6; g.beginPath(); g.ellipse(r() * 256, r() * 256, w, w * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
