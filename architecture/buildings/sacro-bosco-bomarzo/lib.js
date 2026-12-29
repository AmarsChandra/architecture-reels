// Sacro Bosco helpers. withFollow (plus camera roll), placeHud, avoidBand, checkLabels, terrain, inst, setInst, makePath, setRod
// copied from rumah-gadang/lib.js (copied, not imported). Sculpture builders written for this project.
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
      const { pos, look, roll } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      if (roll) dir.cam.rotateZ(roll);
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

// ======================= Sacro Bosco builders (written for this project) =======================
const ICO1 = new THREE.IcosahedronGeometry(1, 1), ICO0 = new THREE.IcosahedronGeometry(1, 0);
export function blob(kit, parent, [x, y, z], [sx, sy, sz], mat, detail = 1) {
  const m = new THREE.Mesh(detail ? ICO1 : ICO0, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, r0, r1, h, mat, [x, y, z], seg = 7) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function cone(parent, r, h, mat, [x, y, z], seg = 6) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
// stone figure (a mannequin in stone), optional wings
export function stoneFigure(kit, parent, [x, y, z], s, mat, wings = false) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  cyl(g, 0.2, 0.34, 1.3, mat, [0, 0.65, 0], 8);
  blob(kit, g, [0, 1.5, 0], [0.2, 0.22, 0.2], mat);
  if (wings) for (const sd of [1, -1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.5), mat); w.position.set(-0.2, 1.3, sd * 0.35); w.rotation.x = sd * 0.5; w.castShadow = true; g.add(w); }
  return g;
}

// Elephant, local +x forward, ~7 m long, ~6 m high with the tower
export function elephant(kit, parent, M) {
  const g = new THREE.Group(); parent.add(g);
  blob(kit, g, [0, 2.7, 0], [3.0, 1.9, 1.8], M.stone);
  const head = new THREE.Group(); head.position.set(2.8, 3.4, 0); g.add(head);
  blob(kit, head, [0.2, 0, 0], [1.3, 1.35, 1.25], M.stone);
  for (const s of [1, -1]) blob(kit, head, [-0.3, 0.1, s * 1.15], [0.9, 1.2, 0.22], M.dark);
  const pts = [[1.2, -0.2, 0], [1.75, -1.0, 0], [1.9, -2.0, 0], [1.75, -2.8, 0], [2.15, -3.05, 0]].map(p => new THREE.Vector3(...p));
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.33, 7), M.stone); trunk.castShadow = true; head.add(trunk);
  for (const s of [1, -1]) { const t = cone(head, 0.16, 1.3, M.light, [1.4, -0.85, s * 0.45]); t.rotation.z = -1.9; }
  for (const s of [1, -1]) blob(kit, head, [0.95, 0.45, s * 0.55], [0.12, 0.12, 0.12], M.eye, 0);
  for (const [dx, dz] of [[1.7, 0.95], [1.7, -0.95], [-1.7, 0.95], [-1.7, -0.95]]) cyl(g, 0.6, 0.66, 2.2, M.stone, [dx, 1.1, dz]);
  // saddle cloth + tower with a small figure
  kit.box(g, [2.6, 0.16, 3.9], 0, [-0.2, 4.35, 0], { material: M.dark, center: true });
  const tower = new THREE.Group(); tower.position.set(-0.3, 4.4, 0); g.add(tower);
  kit.box(tower, [1.9, 1.3, 1.9], 0, [0, 0, 0], { material: M.light });
  for (const [cx, cz] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75], [0, -0.75], [0, 0.75], [-0.75, 0], [0.75, 0]]) kit.box(tower, [0.42, 0.4, 0.42], 0, [cx, 1.3, cz], { material: M.light });
  stoneFigure(kit, tower, [0, 1.15, 0], 0.62, M.stone);
  const tail = kit.rod(g, [-2.9, 3.2, 0], [-3.3, 1.6, 0], 0.09, 0x7d776a);
  return { g, head };
}

// Tortoise with a winged figure standing on a ball on its shell, local +x forward
export function tortoise(kit, parent, M) {
  const g = new THREE.Group(); parent.add(g);
  blob(kit, g, [0, 1.35, 0], [2.6, 1.55, 2.2], M.stone);
  cyl(g, 2.75, 2.85, 0.35, M.dark, [0, 0.75, 0], 12).scale.set(1, 1, 0.86);
  const plates = [];
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; plates.push(blob(kit, g, [Math.cos(a) * 1.6, 2.15, Math.sin(a) * 1.35], [0.55, 0.3, 0.5], M.light, 0)); }
  blob(kit, g, [0, 2.8, 0], [0.75, 0.3, 0.7], M.light, 0);
  const head = new THREE.Group(); head.position.set(2.5, 0.9, 0); g.add(head);
  blob(kit, head, [0.45, 0.1, 0], [0.75, 0.55, 0.55], M.stone);
  for (const s of [1, -1]) blob(kit, head, [0.95, 0.35, s * 0.3], [0.09, 0.09, 0.09], M.eye, 0);
  for (const [dx, dz] of [[1.6, 1.6], [1.6, -1.6], [-1.6, 1.6], [-1.6, -1.6]]) blob(kit, g, [dx, 0.4, dz], [0.6, 0.45, 0.55], M.stone);
  const top = new THREE.Group(); top.position.set(0, 2.9, 0); g.add(top);
  blob(kit, top, [0, 0.55, 0], [0.6, 0.6, 0.6], M.light);
  const fig = stoneFigure(kit, top, [0, 1.05, 0], 1.0, M.stone, true);
  return { g, head, top };
}

// Sea monster (whale-like) half-buried: head + two jaws, humps behind. local +x forward
export function seaMonster(kit, parent, M) {
  const g = new THREE.Group(); parent.add(g);
  blob(kit, g, [-0.4, 0.9, 0], [2.6, 1.7, 1.9], M.stone);
  for (const s of [1, -1]) { blob(kit, g, [0.9, 2.3, s * 0.95], [0.32, 0.32, 0.32], M.light); blob(kit, g, [1.1, 2.35, s * 1.05], [0.15, 0.15, 0.15], M.eye, 0); }
  const upper = new THREE.Group(); upper.position.set(1.3, 1.3, 0); g.add(upper);
  blob(kit, upper, [1.5, 0.15, 0], [1.9, 0.55, 1.3], M.stone);
  const lower = new THREE.Group(); lower.position.set(1.3, 0.9, 0); g.add(lower);
  blob(kit, lower, [1.4, -0.25, 0], [1.8, 0.4, 1.15], M.dark);
  for (let k = 0; k < 6; k++) for (const s of [1, -1]) {
    const x = 0.6 + k * 0.42, z = s * (1.0 - k * 0.1);
    const tu = cone(upper, 0.12, 0.45, M.light, [x, -0.32, z * 0.95], 4); tu.rotation.z = Math.PI;
    cone(lower, 0.11, 0.4, M.light, [x, 0.1, z * 0.9], 4);
  }
  const humps = [[-3.6, 0.2, 0, 1.2], [-5.6, -0.1, 0.4, 0.9], [-7.2, -0.2, 0.9, 0.7]].map(([x, y, z, s]) => blob(kit, g, [x, y, z], [s * 1.2, s, s * 0.9], M.stone));
  const tail = new THREE.Group(); tail.position.set(-8.4, 0.2, 1.3); g.add(tail);
  kit.box(tail, [0.3, 1.6, 1.8], 0, [0, 0.6, 0], { material: M.stone }).rotation.x = 0.3;
  return { g, upper, lower, tail };
}

// Ogre head facing +z, origin at ground under the face centre. Mouth room inside: floor y=1.2, x in [-1.8,1.8], z in [-3, 0.5]
export function ogreHead(kit, parent, M) {
  const g = new THREE.Group(); parent.add(g);
  const B = (s, p, m = M.stone) => kit.box(g, s, 0, p, { material: m });
  const FZ0 = 0.5, FZ1 = 3.0, FD = FZ1 - FZ0, FC = (FZ0 + FZ1) / 2;
  // face slab around the mouth
  B([8.2, 1.2, FD], [0, 0, FC]);                         // chin / lower lip
  B([2.4, 2.6, FD], [-2.9, 1.2, FC]); B([2.4, 2.6, FD], [2.9, 1.2, FC]);   // cheeks
  B([8.2, 3.9, FD], [0, 3.8, FC]);                       // upper face
  // head volume behind (hollow around the room)
  B([2.2, 7.4, 5.5], [-2.9, 0, -2.25], M.dark); B([2.2, 7.4, 5.5], [2.9, 0, -2.25], M.dark);
  B([3.6, 3.4, 5.5], [0, 4.0, -2.25], M.dark); B([3.6, 1.2, 5.5], [0, 0, -2.25], M.dark);
  B([3.6, 2.8, 2.0], [0, 1.2, -4.0], M.dark);
  // rounding blobs on the outside (kept clear of the room)
  blob(kit, g, [0, 7.0, -1.5], [4.3, 1.8, 4.0], M.stone);
  blob(kit, g, [-3.6, 3.6, -3.0], [1.4, 3.6, 3.0], M.stone); blob(kit, g, [3.6, 3.6, -3.0], [1.4, 3.6, 3.0], M.stone);
  blob(kit, g, [0, 4.2, -5.0], [3.6, 3.4, 1.2], M.stone);
  // moss on the crown
  for (let k = 0; k < 9; k++) blob(kit, g, [-3.4 + k * 0.85, 8.2 + Math.sin(k * 2.1) * 0.35, -0.4 - (k % 3) * 0.9], [0.9, 0.5, 0.9], M.moss, 0);
  // features on the face front (z > FZ1)
  B([7.2, 0.7, 0.6], [0, 5.55, FZ1 + 0.2], M.light);           // brow ridge
  const eyes = [];
  for (const s of [1, -1]) {
    blob(kit, g, [s * 1.9, 4.75, FZ1 + 0.05], [0.95, 0.65, 0.35], M.cave);
    eyes.push(blob(kit, g, [s * 1.9, 4.7, FZ1 + 0.28], [0.35, 0.35, 0.2], M.light));
    blob(kit, g, [s * 3.1, 2.7, FZ1 + 0.1], [0.9, 1.1, 0.6], M.stone);   // cheek bulges
  }
  const nose = blob(kit, g, [0, 4.15, FZ1 + 0.55], [0.75, 0.9, 0.75], M.light);
  // lips around the opening
  B([3.9, 0.5, 0.5], [0, 3.75, FZ1 + 0.1], M.light);           // upper lip
  B([4.4, 0.45, 0.7], [0, 0.85, FZ1 + 0.05], M.light);         // lower lip (threshold)
  for (let k = 0; k < 6; k++) kit.box(g, [0.36, 0.45, 0.25], 0, [-1.3 + k * 0.52, 3.35, FZ1 - 0.12], { material: M.tooth });
  // inside: dark cave walls, stone table and benches
  B([3.6, 0.05, 3.6], [0, 1.2, -1.2], M.floor);
  const table = new THREE.Group(); table.position.set(0, 1.2, -1.4); g.add(table);
  kit.box(table, [2.0, 0.18, 0.95], 0, [0, 0.72, 0], { material: M.light });
  kit.box(table, [0.5, 0.72, 0.5], 0, [0, 0, 0], { material: M.stone });
  kit.box(g, [3.4, 0.45, 0.55], 0, [0, 1.2, -2.7], { material: M.light });      // bench along the back
  kit.box(g, [0.5, 0.45, 2.2], 0, [-1.5, 1.2, -1.4], { material: M.light });    // side benches
  kit.box(g, [0.5, 0.45, 2.2], 0, [1.5, 1.2, -1.4], { material: M.light });
  // steps up to the lip
  for (let k = 0; k < 3; k++) kit.box(g, [3.0 - k * 0.3, 0.4, 0.9], 0, [0, k * 0.4 - 0.0, FZ1 + 2.4 - k * 0.8], { material: M.light });
  // plug that fills the mouth until it is carved open
  const plug = kit.box(g, [3.3, 2.6, FD - 0.1], 0, [0, 1.2, FC], { material: M.stone });
  return { g, plug, eyes, table, nose };
}

// oak: trunk + 3 crown blobs (returns instance entries)
export function oakEntries(list, [x, z], s, r) {
  list.trunks.push({ p: [x, 2.2 * s, z], s: [0.32 * s, 4.4 * s, 0.32 * s], r: r() * 3 });
  const c = [0x4f7a34, 0x5d8a3a, 0x416b2c, 0x6a913f];
  for (let k = 0; k < 3; k++) { const a = r() * 6.28; list.crowns.push({ p: [x + Math.cos(a) * 1.0 * s, (4.8 + r() * 1.6) * s, z + Math.sin(a) * 1.0 * s], s: [(1.6 + r() * 0.7) * s, (1.3 + r() * 0.5) * s, (1.6 + r() * 0.7) * s], r: r() * 3, c: c[Math.floor(r() * 4)] }); }
}
