// Rumah Gadang helpers. withFollow, placeHud, avoidBand, checkLabels, terrain, inst, setInst, makePath copied from
// murinsel-graz/lib.js (copied, not imported); saddle roof, buffalo, palm, motorbike written for this project.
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


// set a unit rod (from kit.rod) to span A..B (Vector3s)
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  _d.copy(B).sub(A); const len = Math.max(1e-3, _d.length());
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}

// ---------- Minangkabau saddle roof (gonjong) ----------
// Parametric surface along local x (length L) and z (width W). p = {L, W, Hr (ridge rise), Hh (horn rise), one (horn on +x end only),
// cover (0..1: fraction of each slope covered, from the eave up)}. Returns {mesh, set(p)}; set() rewrites the vertices.
export function saddleRoof(material, NU = 48, NV = 14) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((NU + 1) * (NV + 1) * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material); mesh.castShadow = true; mesh.receiveShadow = true;
  const P = { L: 10, W: 8, Hr: 4, Hh: 0, one: false, cover: 1, over: 0.8 };
  // point on the surface for u in 0..1 (along), v in -1..1 (across)
  const at = (u, v, p = P, out = new THREE.Vector3()) => {
    const s = p.one ? u : Math.abs(2 * u - 1);              // 0 at the middle (or inner end), 1 at the horn tip
    const half = p.L / 2 + p.over;
    const hk = Math.min(1, p.Hh / 2);                         // how "horned" the plan shape is
    const stretch = 1 + 0.22 * hk * Math.pow(s, 4);
    const x = p.one ? -p.L / 2 + u * (p.L + p.over) * stretch : (2 * u - 1) * half * stretch;
    const c = p.Hr + p.Hh * Math.pow(s, 2.6);
    const depth = p.Hr * (1 - 0.82 * hk * Math.pow(s, 3)) + 0.25;
    const w = (p.W / 2 + p.over) * (1 - 0.86 * hk * Math.pow(s, 5));
    const av = Math.abs(v);
    return out.set(x, c - depth * Math.pow(av, 0.92), Math.sign(v) * w * av);
  };
  const v3 = new THREE.Vector3();
  const set = (q = {}) => {
    Object.assign(P, q);
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const u = i / NU, t = j / NV; // t: 0 = front eave, 1 = back eave
      const vv = t < 0.5 ? -(1 - 2 * t) : (2 * t - 1);        // -1..0..1
      // cover: squeeze each slope toward its eave
      const v = Math.sign(vv || 1) * (1 - (1 - Math.abs(vv)) * P.cover);
      at(u, v, P, v3);
      const k = (i * (NV + 1) + j) * 3; pos[k] = v3.x; pos[k + 1] = v3.y; pos[k + 2] = v3.z;
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  set();
  return { mesh, set, at, P };
}

// ---------- water buffalo (~2.6 m long, local +x = forward). Returns {g, head, body, legs} ----------
export function buffalo(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const c = 0x4a4744, dark = 0x34312f;
  const body = new THREE.Group(); g.add(body);
  kit.box(body, [2.4, 1.15, 1.15], c, [0, 0.95, 0]);
  kit.box(body, [0.9, 0.3, 0.9], dark, [0.6, 2.05, 0]);
  const head = new THREE.Group(); head.position.set(1.25, 1.55, 0); body.add(head);
  kit.box(head, [0.75, 0.6, 0.62], c, [0.35, -0.3, 0]);
  kit.box(head, [0.25, 0.32, 0.5], 0x6d625a, [0.78, -0.42, 0]);
  for (const s of [1, -1]) {
    const pts = [];
    for (let k = 0; k <= 8; k++) { const a = k / 8; pts.push(new THREE.Vector3(0.2 - 0.35 * a, 0.12 + 0.55 * Math.sin(a * 2.2), s * (0.3 + 0.75 * Math.sin(a * 1.6)))); }
    const horn = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.07, 5), kit.mat(0xd9ccb0)); horn.castShadow = true; head.add(horn);
  }
  const legs = [];
  for (const [dx, dz] of [[0.85, 0.38], [0.85, -0.38], [-0.85, 0.38], [-0.85, -0.38]]) legs.push(kit.box(g, [0.24, 0.95, 0.24], dark, [dx, 0, dz]));
  const tail = kit.rod(body, [-1.2, 1.4, 0], [-1.45, 0.6, 0], 0.05, dark);
  return { g, head, body, legs, tail };
}

// ---------- coconut palm ----------
export function palm(kit, parent, [x, y, z], s = 1, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = (Math.sin(seed * 7.1) * 0.2);
  const pts = []; for (let k = 0; k <= 6; k++) { const a = k / 6; pts.push(new THREE.Vector3(lean * 3 * a * a, a * 9, 0)); }
  const tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.22, 6), kit.mat(0x8f7a5c)); tr.castShadow = true; g.add(tr);
  const top = new THREE.Group(); top.position.set(lean * 3, 9, 0); g.add(top);
  const leafM = kit.mat(0x4f8f3c, { flatShading: true });
  for (let k = 0; k < 8; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 8 * Math.PI * 2 + seed; top.add(piv);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 0.9), leafM); leaf.position.x = 1.7; leaf.rotation.z = -0.45; leaf.castShadow = true; piv.add(leaf);
  }
  return { g, top };
}

// ---------- motorbike with rider (local +x = forward) ----------
export function motorbike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.6, 0.45, 0.35], color, [0, 0.45, 0]);
  for (const dx of [0.62, -0.62]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.32, 0); g.add(w); }
  kit.person(g, [-0.15, 0.55, 0], 0.85);
  return g;
}
