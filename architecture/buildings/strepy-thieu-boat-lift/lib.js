// Strépy-Thieu boat lift helpers. withFollow, instBoxes and overlayGuard are copied from abu-simbel-relocation/lib.js;
// the barge, caisson and balance-scale builders are new.
import * as THREE from 'three';

// ---------- follow shots (copied pattern from copenhill/lib.js) + post-camera hooks ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.after = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.after.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color} ----------
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, new THREE.Color(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}



// ---------- overlay guard: keep labels/bubbles out of the caption band (42–58% of height) and off each other ----------
// Each guarded sprite has userData.anchor (world Vector3). HUD sprites have userData.hud = [ndcX, ndcY, dist].
export function overlayGuard(camera, sprites, { band = 0.16, margin = 0.035 } = {}) {
  const r = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3(), v = new THREE.Vector3();
  return () => {
    r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const placed = [];
    for (const s of sprites) {
      if (!s.visible) continue;
      if (s.userData.hud) {
        const [nx, ny, D] = s.userData.hud, half = D * tanH;
        s.position.copy(camera.position).addScaledVector(f, D).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
        const hh = s.scale.y / half, ww = s.scale.x / half;
        placed.push({ x0: nx - ww / 2, x1: nx + ww / 2, y0: ny - hh / 2, y1: ny + hh / 2 });
        continue;
      }
      const a = s.userData.anchor; if (!a) continue;
      s.position.copy(a);
      if (s.parent) s.parent.updateMatrixWorld();
      const wp = s.getWorldPosition(new THREE.Vector3());
      v.copy(wp).sub(camera.position); const d = v.dot(f); if (d <= camera.near) continue;
      const half = d * tanH, k = 1 / half;
      const xc = v.dot(r) * k, yc = v.dot(u) * k, w = s.scale.x * k, h = s.scale.y * k, cx = s.center.x, cy = s.center.y;
      let x0 = xc - cx * w, x1 = xc + (1 - cx) * w, y0 = yc - cy * h, y1 = yc + (1 - cy) * h;
      let dy = 0;
      const hits = (a0, a1) => a1 > -band - margin && a0 < band + margin;
      if (hits(y0 + dy, y1 + dy)) {
        const up = band + margin - y0, dn = -band - margin - y1;
        dy = (yc >= 0 && y1 + up < 0.95) || y0 + dn < -0.95 ? up : dn;
      }
      // avoid earlier overlays (push in the same direction, or up by default)
      for (let it = 0; it < 4; it++) {
        const o = placed.find(p => x1 > p.x0 && x0 < p.x1 && y1 + dy > p.y0 - 0.02 && y0 + dy < p.y1 + 0.02);
        if (!o) break;
        const goUp = (y0 + y1) / 2 + dy >= (o.y0 + o.y1) / 2;
        dy = goUp ? o.y1 + 0.03 - y0 : o.y0 - 0.03 - y1;
        if (hits(y0 + dy, y1 + dy)) dy = goUp ? band + margin - y0 : -band - margin - y1;
      }
      if (dy) { const off = u.clone().multiplyScalar(dy * half); const w2 = wp.add(off); if (s.parent) s.parent.worldToLocal(w2); s.position.copy(w2); }
      placed.push({ x0, x1, y0: y0 + dy, y1: y1 + dy });
    }
  };
}

// ---------- camera aim: look direction that puts `target` at screen position (ndcX, ndcY) ----------
export function aimAt(pos, target, ndcX, ndcY, fov = 50) {
  const P = new THREE.Vector3(...pos), T = new THREE.Vector3(...target);
  const f = T.clone().sub(P).normalize();
  const right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, f).normalize();
  const tn = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  // rotate forward so the target lands at (ndcX, ndcY): shift the look point opposite to the wanted offset
  const look = P.clone().add(f).addScaledVector(right, -ndcX * tn).addScaledVector(up, -ndcY * tn);
  return look.toArray();
}

// ---------- unbranded inland barge. Origin = waterline centre, bow towards +x ----------
export function barge(kit, parent, { len = 80, hull = 0x2f3e52, cover = 0xc9ced3, seed = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [len, 3.6, 9.5], hull, [0, -2.2, 0]);
  kit.box(g, [len + 0.1, 0.35, 9.6], 0xf2efe8, [0, 1.0, 0]);
  kit.box(g, [3, 3.2, 8], hull, [len / 2 + 1.2, -1.6, 0]);
  kit.box(g, [len - 4, 0.6, 1.0], 0x8a3b2e, [0, -0.9, 4.8]);
  kit.box(g, [len - 4, 0.6, 1.0], 0x8a3b2e, [0, -0.9, -4.8]);
  const n = Math.floor((len - 22) / 5.6);
  for (let i = 0; i < n; i++) kit.box(g, [5.2, 1.1 + (i % 2) * 0.15, 8.0], i % 2 ? cover : 0x9fb0a3, [len / 2 - 6 - i * 5.6, 1.4, 0]);
  const sx = -len / 2 + 4;
  kit.box(g, [6, 2.8, 8], 0xf4f1ea, [sx, 1.4, 0]);
  kit.box(g, [6.1, 0.9, 8.1], 0x34495e, [sx, 3.1, 0], { roughness: 0.3 });
  kit.box(g, [6.8, 0.3, 8.8], 0xe86a5c, [sx, 4.2, 0]);
  kit.box(g, [0.3, 3, 0.3], 0x333333, [sx + 1, 4.5, 2.5]);
  kit.car(g, [sx + 6.5, 1.4, 0], 0x4f8fd6, 0);
  for (let x = -len / 2 + 1; x < len / 2; x += 2.5) for (const z of [4.6, -4.6]) kit.box(g, [0.12, 0.9, 0.12], 0xffffff, [x, 1.4, z]);
  g.userData.len = len; return g;
}

// ---------- steel caisson (water-filled tub). Origin = its water surface, centre; long axis = x ----------
export function caisson(kit, parent, { len = 118, steel = 0x7c95a6, rib = 0x5d7484 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [len, 1.2, 14], steel, [0, -6.2, 0]);
  for (const s of [1, -1]) {
    kit.box(g, [len, 10.5, 1], steel, [0, -5.5, 6.5 * s]);
    kit.box(g, [len + 0.2, 0.5, 1.4], 0xf2b632, [0, 5.0, 6.6 * s]);
    kit.box(g, [len, 0.25, 0.25], 0xf2b632, [0, 6.3, 6.8 * s]);
  }
  const ribs = [], posts = [];
  for (let x = -len / 2 + 2; x <= len / 2 - 2; x += 4) for (const s of [1, -1]) {
    ribs.push({ p: [x, -0.25, 7.2 * s], s: [0.6, 10.5, 0.5] });
    if (Math.round(x) % 8 === 0) ribs.push({ p: [x, -2.5, 7.35 * s], s: [3.2, 0.4, 0.4] });
    posts.push({ p: [x, 5.8, 6.8 * s], s: [0.18, 1.1, 0.18] });
  }
  instBoxes(g, kit.mat(rib), ribs); instBoxes(g, kit.mat(0xf2b632), posts, false);
  const water = kit.box(g, [len - 2, 5.6, 12], 0, [0, -5.6, 0], { material: kit.mat(0x5fa7c9, { roughness: 0.3, metalness: 0.1 }) });
  const gates = [];
  for (const s of [1, -1]) {
    const gg = new THREE.Group(); gg.position.x = s * (len / 2 - 0.6); g.add(gg);
    kit.box(gg, [1.0, 10.5, 13], 0x5d7484, [0, -5.5, 0]);
    for (let k = 0; k < 6; k++) kit.box(gg, [1.1, 0.5, 13.1], k % 2 ? 0xf2b632 : 0x222222, [0, 2.3 + k * 0.5, 0]);
    gates.push(gg);
  }
  return { g, gates, water };
}
