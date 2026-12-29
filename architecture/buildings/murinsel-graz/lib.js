// Murinsel helpers: withFollow, placeHud, avoidBand, checkLabels, terrain, inst, setInst, makePath copied from
// casa-malaparte/lib.js; roofGeo, tram, clockTower adapted from kunsthaus-graz/lib.js (copied, not imported).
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
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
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

// ---------- terrain mesh with per-face colours (from alhambra/lib.js) ----------
export function terrain(parent, [x0, z0, x1, z1], res, Hf, colorFn) {
  const w = x1 - x0, d = z1 - z0, sx = Math.round(w / res), sz = Math.round(d / res);
  const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-Math.PI / 2);
  const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2;
  const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, z = p.getZ(i) + oz; p.setY(i, Hf(x, z)); }
  const ng = g.toNonIndexed(); const q = ng.attributes.position;
  for (let i = 0; i < q.count; i += 3) {
    const ys = [q.getY(i), q.getY(i + 1), q.getY(i + 2)];
    const cx = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3 + ox, cz = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3 + oz;
    colorFn(c, (ys[0] + ys[1] + ys[2]) / 3, (Math.max(...ys) - Math.min(...ys)) / res, cx, cz);
    const hsh = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1, steep = (Math.max(...ys) - Math.min(...ys)) / res > 1.1; c.multiplyScalar(steep ? 0.62 + hsh * 0.55 : 0.84 + hsh * 0.26);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  ng.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ng.computeVertexNormals();
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.position.set(ox, 0, oz); m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// ---------- instanced meshes: list of {p, s, r?, rx?, rz?, c?} ----------
const _o = new THREE.Object3D();
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const c = new THREE.Color();
  list.forEach((o, i) => {
    _o.position.set(...o.p); _o.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    if (o.c != null) m.setColorAt(i, c.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function setInst(m, i, p, s, r = 0, rx = 0, rz = 0) {
  _o.position.set(p[0], p[1], p[2]); _o.rotation.set(rx, r, rz); _o.scale.set(s[0], s[1], s[2]); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
}

// ---------- polyline path with arc-length lookup ----------
export function makePath(pts) {
  const P = pts.map(p => new THREE.Vector3(...p)), cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = cum[cum.length - 1];
  const at = s => {
    s = Math.min(L, Math.max(0, s));
    let i = 1; while (i < P.length - 1 && cum[i] < s) i++;
    const k = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
    return P[i - 1].clone().lerp(P[i], k);
  };
  return { P, cum, L, at };
}


// 4-sided hip roof (pyramid) with base 1x1, height 1, y = bottom
export const roofGeo = (() => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; })();

// set a unit rod (from kit.rod) to span A..B (Vector3s)
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  _d.copy(B).sub(A); const len = Math.max(1e-3, _d.length());
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}

// green/white city tram, ~27 m long, local +x = forward
export function tram(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const win = kit.mat(0x2d3a46, { roughness: 0.3 });
  for (let s = 0; s < 3; s++) {
    const x = (s - 1) * 9;
    kit.box(g, [8.6, 3.0, 2.5], 0xf4f4ef, [x, 0.4, 0]);
    kit.box(g, [8.62, 0.7, 2.52], 0x2f8f4e, [x, 0.4, 0]);
    kit.box(g, [8.62, 0.35, 2.52], 0x2f8f4e, [x, 3.1, 0]);
    kit.box(g, [7.6, 1.1, 2.56], 0, [x, 1.6, 0], { material: win });
  }
  kit.box(g, [3, 0.5, 0.15], 0x333333, [0, 3.45, 0]);
  return g;
}

export function clockTower(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [9, 4, 9], 0xd9cdb5, [0, 0, 0]);
  kit.box(g, [7, 15, 7], 0xf1e6cc, [0, 4, 0]);
  kit.box(g, [9.6, 1.2, 9.6], 0x7a5434, [0, 15.5, 0]);
  kit.box(g, [7.4, 3.6, 7.4], 0xf1e6cc, [0, 16.7, 0]);
  const roof = new THREE.Mesh(roofGeo, kit.mat(0x6b4a3a)); roof.scale.set(9, 7, 9); roof.position.y = 20.3; roof.castShadow = true; g.add(roof);
  for (const [nx, nz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]]) {
    const face = new THREE.Group(); face.position.set(nx * 3.6, 12.6, nz * 3.6); face.rotation.y = ry; g.add(face);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 20), kit.mat(0xffffff)); disc.position.z = 0.05; face.add(disc);
  }
  return g;
}
