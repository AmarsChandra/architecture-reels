// Trulli of Alberobello helpers: instanced stone sets, the trullo stone generator (wall courses, corbelled inner
// rings, outer chiancarelle slabs), stepped town cones, olive trees, HUD labels and follow shots.
import * as THREE from 'three';

// ---------- hero trullo dimensions (metres) ----------
export const TR = {
  Rw: 3.4, tw: 1.1, Hw: 2.6, NWc: 7, NWb: 18,          // wall outer radius, thickness, height, courses, blocks per course
  NR: 11, hr: 0.38, r0: 2.7, rTop: 0.45, rad: 0.8,     // inner corbelled rings: count, height, centre radius bottom/top, radial depth
  door: 0.0,                                            // door angle (theta, 0 = +z)
};
TR.yTop = TR.Hw + TR.NR * TR.hr;                        // top of last ring (slab sits here)
export const ringR = k => TR.r0 - (TR.r0 - TR.rTop) * k / (TR.NR - 1);
export const ringY = k => TR.Hw + k * TR.hr;
// outer cone surface (approx.) radius -> height, used for rain stopping
export const coneOuterY = r => TR.Hw + 0.2 + (ringR(0) + TR.rad / 2 + 0.1 - r) / (ringR(0) - ringR(TR.NR - 1)) * (TR.NR - 1) * TR.hr;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
// Instanced set of boxes. items: {pos:Vector3, quat:Quaternion, size:[w,h,d], color?}
export function stoneSet(parent, items, material, cast = true) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false;
  const col = new THREE.Color();
  items.forEach((it, i) => { col.set(it.color ?? 0xffffff); m.setColorAt(i, col); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  parent.add(m);
  const api = {
    mesh: m, items,
    // place item i at pos (Vector3) with extra offset/rotation; k = scale factor (0 hides)
    put(i, pos, quat, k = 1) {
      const it = items[i];
      _s.set(it.size[0] * k, it.size[1] * k, it.size[2] * k);
      if (k <= 0.001) _s.set(0, 0, 0);
      _m.compose(pos || it.pos, quat || it.quat, _s); m.setMatrixAt(i, _m);
    },
    done() { m.instanceMatrix.needsUpdate = true; },
  };
  items.forEach((it, i) => api.put(i)); api.done();
  return api;
}

// basis quaternion from tangent/normal/along vectors
function basisQuat(x, y, z) { _m.makeBasis(x, y, z); return new THREE.Quaternion().setFromRotationMatrix(_m); }

// The trullo as individual stones. Returns {wall, inner, outer} item lists (positions relative to the trullo centre).
export function trulloStones(seed = 1, rnd) {
  const wall = [], inner = [], outer = [];
  const up = new THREE.Vector3(0, 1, 0);
  const WHITE = [0xf6f3ec, 0xf1ede4, 0xfaf8f2, 0xebe6dc];
  const LIME = [0xd6ccb6, 0xcbbfa6, 0xded5c1, 0xc4b89f];
  const GREY = [0x8e9190, 0x878a8c, 0x9a9b97, 0x7f8386, 0xa3a39d];
  const rc = TR.Rw - TR.tw / 2, hc = TR.Hw / TR.NWc;
  for (let c = 0; c < TR.NWc; c++) for (let b = 0; b < TR.NWb; b++) {
    const th = (b + (c % 2) * 0.5) / TR.NWb * Math.PI * 2;
    // door opening: skip blocks near the door angle on the lower 5 courses
    const dd = Math.abs(Math.atan2(Math.sin(th - TR.door), Math.cos(th - TR.door)));
    if (c < 5 && dd < 0.2) continue;
    const er = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)), et = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
    const len = 2 * Math.PI * rc / TR.NWb * (0.9 + rnd() * 0.06);
    wall.push({ th, course: c, pos: er.clone().multiplyScalar(rc + (rnd() - 0.5) * 0.06).setY(c * hc + hc / 2), quat: basisQuat(et, up, er),
      size: [len, hc * (0.86 + rnd() * 0.08), TR.tw], color: WHITE[Math.floor(rnd() * 4)] });
  }
  for (let k = 0; k < TR.NR; k++) {
    const r = ringR(k), n = Math.max(5, Math.round(2 * Math.PI * r / 0.8)), rad = Math.min(TR.rad, r * 1.3);
    for (let j = 0; j < n; j++) {
      const th = (j + (k % 2) * 0.5) / n * Math.PI * 2;
      const er = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)), et = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
      inner.push({ th, course: k, j, n, pos: er.clone().multiplyScalar(r).setY(ringY(k) + TR.hr / 2), quat: basisQuat(et, up, er),
        size: [2 * Math.PI * r / n * 0.93, TR.hr * 0.9, rad], color: LIME[Math.floor(rnd() * 4)] });
    }
  }
  // outer skin: thin slabs over each ring's outer edge, tilted outward (rain sheds off the lower edge)
  const alpha = Math.atan2(ringR(0) - ringR(TR.NR - 1), (TR.NR - 1) * TR.hr) + 0.12;
  for (let k = 0; k < TR.NR; k++) {
    const r = ringR(k) + Math.min(TR.rad, ringR(k) * 1.3) / 2 + 0.12, n = Math.max(6, Math.round(2 * Math.PI * r / 0.62));
    for (let j = 0; j < n; j++) {
      const th = (j + (k % 2) * 0.5) / n * Math.PI * 2;
      const er = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)), et = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
      const d = er.clone().multiplyScalar(Math.sin(alpha)).addScaledVector(up, -Math.cos(alpha));   // down-slope
      const nn = er.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(up, Math.sin(alpha));  // outward normal
      outer.push({ th, course: k, j, n, pos: er.clone().multiplyScalar(r).setY(ringY(k) + TR.hr * 0.55), quat: basisQuat(et, nn, d),
        size: [2 * Math.PI * r / n * 1.12, 0.1, 0.62], color: GREY[Math.floor(rnd() * 5)] });
    }
  }
  return { wall, inner, outer };
}

// stepped cone (town trulli): unit radius at y=0 to tip at y=1, with `steps` visible courses
export function steppedConeGeo(steps = 12) {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(1.04, 0)];
  for (let i = 0; i < steps; i++) {
    const r = 1.04 * (1 - i / steps), r2 = 1.04 * (1 - (i + 1) / steps), y0 = i / steps * 0.94, y1 = (i + 1) / steps * 0.94;
    pts.push(new THREE.Vector2(r, y0 + (y1 - y0) * 0.75), new THREE.Vector2(Math.max(0.02, r2), y1));
  }
  pts.push(new THREE.Vector2(0.09, 0.96), new THREE.Vector2(0, 0.97));
  const g = new THREE.LatheGeometry(pts, 18); g.computeVertexNormals(); return g;
}
export function pinnacleGeo() {
  const a = new THREE.CylinderGeometry(0.18, 0.26, 0.35, 10); a.translate(0, 0.175, 0);
  const b = new THREE.SphereGeometry(0.3, 12, 8); b.translate(0, 0.6, 0);
  const c = new THREE.ConeGeometry(0.1, 0.3, 8); c.translate(0, 1.0, 0);
  return mergeGeos([a, b, c]);
}
export function mergeGeos(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

// generic instancer for arbitrary geometry: list of {p:[x,y,z], s:[sx,sy,sz], r?:rotY, c?:color}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) { col.set(o.c); m.setColorAt(i, col); }
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m);
  m.userData.list = list;
  m.userData.setScale = (i, k) => { const o = list[i]; d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(o.s[0] * k, o.s[1] * k, o.s[2] * k); if (k <= 0.001) d.scale.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); };
  return m;
}

// ---------- HUD labels: sprites placed in screen space (nx, ny in -1..1), sized as a fraction of frame height ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hud(cam, s, nx, ny, hFrac, k = 1, d = 12) {
  cam.updateMatrixWorld();
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(_f);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, nx * half).addScaledVector(_u, ny * half);
  const b = s.userData.hudBase || (s.userData.hudBase = s.scale.clone());
  const hh = hFrac * 2 * half * Math.max(0.001, k);
  s.scale.set(b.x / b.y * hh, hh, 1);
  s.visible = k > 0.001;
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// donkey / horse (faces +x); userData.walk(t)
export function beast(kit, parent, color = 0x8f8478, scale = 1) {
  const g = new THREE.Group(); parent.add(g);
  const legH = 1.0, bodyY = legH + 0.4;
  kit.box(g, [1.7, 0.8, 0.7], color, [0, bodyY - 0.4, 0]);
  const neck = kit.box(g, [0.32, 0.9, 0.32], color, [0, 0, 0], { center: true }); neck.position.set(0.95, bodyY + 0.35, 0); neck.rotation.z = -0.55;
  kit.box(g, [0.7, 0.32, 0.3], color, [1.35, bodyY + 0.6, 0]);
  for (const s of [1, -1]) kit.box(g, [0.1, 0.35, 0.08], color, [1.15, bodyY + 0.9, 0.1 * s]);
  const legs = [];
  for (const [dx, dz] of [[0.65, 0.22], [0.65, -0.22], [-0.65, 0.22], [-0.65, -0.22]]) {
    const piv = new THREE.Group(); piv.position.set(dx, legH, dz); g.add(piv); kit.box(piv, [0.16, legH, 0.16], color, [0, -legH, 0]); legs.push(piv);
  }
  g.scale.setScalar(scale);
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45));
  return g;
}

// wooden cart with two wheels (faces +x), userData.roll(dist)
export function cart(kit, parent, color = 0x9a6b42) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 0.18, 1.5], color, [0, 0.85, 0]);
  for (const s of [1, -1]) kit.box(g, [2.6, 0.4, 0.08], color, [0, 1.03, 0.72 * s]);
  for (const s of [1, -1]) kit.box(g, [1.8, 0.1, 0.1], 0x7a5434, [2.1, 0.9, 0.45 * s]);
  const wheels = [];
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 10), kit.mat(0x5e4027)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.6, 0.85 * s); w.castShadow = true; g.add(w);
    const sp = kit.box(g, [1.1, 0.12, 0.14], 0x3e2a18, [0, 0.6, 0.92 * s], { center: true }); wheels.push([w, sp]);
  }
  g.userData.roll = d => wheels.forEach(([w, sp]) => { w.rotation.y = -d / 0.6; sp.rotation.z = -d / 0.6; });
  return g;
}
