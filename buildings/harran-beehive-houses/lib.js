// Harran beehive houses helpers: instanced brick sets, the corbelled dome generator (square base + stepped rings),
// stepped town cones, HUD labels, follow shots, animals, cart and tractor.
import * as THREE from 'three';

// ---------- hero house dimensions (metres) ----------
export const HB = {
  A: 2.4, tw: 0.55, Hw: 1.7, NWc: 10,                  // base half-size (outer), wall thickness, wall height, courses
  NR: 34, hr: 0.1, r0: 2.1, rTop: 0.34, rad0: 0.5, radTop: 0.2, // rings: count, height, centre radius bottom/top, radial depth
};
HB.yTop = HB.Hw + HB.NR * HB.hr;                       // top of the last ring
export const ringU = k => k / (HB.NR - 1);
export const ringR = k => HB.rTop + (HB.r0 - HB.rTop) * (1 - Math.pow(ringU(k), 1.35));
export const ringY = k => HB.Hw + k * HB.hr;
export const ringRad = k => HB.rad0 + (HB.radTop - HB.rad0) * ringU(k);

const _m = new THREE.Matrix4(), _s = new THREE.Vector3();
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
function basisQuat(x, y, z) { _m.makeBasis(x, y, z); return new THREE.Quaternion().setFromRotationMatrix(_m); }

export const MUD = [0xc9a173, 0xbf9466, 0xd2ad80, 0xb88a5c, 0xc4996b, 0xd8b88c];

// One domed house as individual bricks. opts.door: 'nx' puts a door in the -x wall; opts.noWall: skip a wall ('nx').
// Returns {wall, ring} item lists, positions relative to the house centre.
export function domeBricks(rnd, opts = {}) {
  const wall = [], ring = [];
  const up = new THREE.Vector3(0, 1, 0), { A, tw, Hw, NWc } = HB, hc = Hw / NWc;
  const sides = [
    { id: 'pz', n: new THREE.Vector3(0, 0, 1) }, { id: 'nz', n: new THREE.Vector3(0, 0, -1) },
    { id: 'px', n: new THREE.Vector3(1, 0, 0) }, { id: 'nx', n: new THREE.Vector3(-1, 0, 0) },
  ];
  for (const sd of sides) {
    if (opts.noWall === sd.id) continue;
    const n = sd.n, tvec = new THREE.Vector3(-n.z, 0, n.x); // along the wall
    const L = sd.id === 'pz' || sd.id === 'nz' ? 2 * A : 2 * A - 2 * tw;   // x-walls run the full width, z-walls fit between
    for (let c = 0; c < NWc; c++) {
      const nb = Math.round(L / 0.42), bl = L / nb;
      for (let b = 0; b < nb; b++) {
        const s = -L / 2 + (b + 0.5 + (c % 2 ? 0.25 : -0.25)) * bl;
        if (Math.abs(s) > L / 2 - bl * 0.3) continue;
        const y = c * hc + hc / 2;
        if (opts.door === sd.id && Math.abs(s) < 0.55 && y < 1.45) continue;
        const pos = n.clone().multiplyScalar(A - tw / 2).addScaledVector(tvec, s).setY(y);
        wall.push({ side: sd.id, s, course: c, pos, quat: basisQuat(tvec, up, n), size: [bl * 0.92, hc * 0.86, tw * (0.94 + rnd() * 0.05)], color: MUD[Math.floor(rnd() * MUD.length)] });
      }
    }
  }
  for (let k = 0; k < HB.NR; k++) {
    const r = ringR(k), nn = Math.max(6, Math.round(2 * Math.PI * r / 0.38)), rad = ringRad(k);
    for (let j = 0; j < nn; j++) {
      const th = (j + (k % 2) * 0.5) / nn * Math.PI * 2;
      const er = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)), et = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
      ring.push({ th, course: k, j, n: nn, pos: er.clone().multiplyScalar(r).setY(ringY(k) + HB.hr / 2), quat: basisQuat(et, up, er),
        size: [2 * Math.PI * r / nn * 0.92, HB.hr * 0.86, rad], color: MUD[Math.floor(rnd() * MUD.length)] });
    }
  }
  return { wall, ring };
}

// stepped cone (town domes): unit radius at y=0 to tip at y=1 with an open top, `steps` visible courses
export function steppedConeGeo(steps = 14) {
  const pts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(1.0, 0)];
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps, u1 = (i + 1) / steps;
    const r = 0.16 + 0.84 * (1 - Math.pow(u0, 1.35)), r2 = 0.16 + 0.84 * (1 - Math.pow(u1, 1.35));
    pts.push(new THREE.Vector2(r, u0 + (u1 - u0) * 0.7), new THREE.Vector2(r2 + 0.01, u1));
  }
  pts.push(new THREE.Vector2(0.1, 1.0));
  const g = new THREE.LatheGeometry(pts, 20); g.computeVertexNormals(); return g;
}

// generic instancer: list of {p:[x,y,z], s:[sx,sy,sz], r?:rotY, c?:color}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) { col.set(o.c); m.setColorAt(i, col); }
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  m.userData.list = list;
  m.userData.setAt = (i, p, k = 1, ry) => { const o = list[i]; d.position.set(...(p || o.p)); d.rotation.set(o.rx || 0, ry ?? (o.r || 0), o.rz || 0); d.scale.set(o.s[0] * k, o.s[1] * k, o.s[2] * k); if (k <= 0.001) d.scale.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); };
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

// four-legged animal (faces +x); userData.walk(t). size ~1 = donkey, ~0.6 = goat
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

// small farm tractor (faces +x), userData.roll(dist)
export function tractor(kit, parent, color = 0xd2452f) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.2, 0.9, 1.0], color, [0.4, 0.7, 0]);
  kit.box(g, [1.0, 1.1, 1.1], color, [-0.7, 0.9, 0]);
  kit.box(g, [0.9, 0.08, 1.3], 0x333333, [-0.7, 2.3, 0]);
  for (const [x, z] of [[-1.1, 0.5], [-1.1, -0.5], [-0.3, 0.5], [-0.3, -0.5]]) kit.box(g, [0.06, 0.45, 0.06], 0x333333, [x, 1.95, z * 1.1]);
  kit.box(g, [0.12, 0.7, 0.12], 0x444444, [1.1, 1.5, 0.3]);
  const wheels = [];
  for (const [x, r, s] of [[-0.8, 0.75, 1], [-0.8, 0.75, -1], [1.1, 0.42, 1], [1.1, 0.42, -1]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.35, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, r, 0.68 * s); w.castShadow = true; g.add(w);
    const hub = kit.box(g, [r * 1.2, 0.12, 0.08], 0xe8c547, [x, r, 0.87 * s], { center: true }); wheels.push([hub, r]);
  }
  const driver = kit.person(g, [-0.75, 1.0, 0], 0.8);
  g.userData.roll = d => wheels.forEach(([h, r]) => (h.rotation.z = -d / r));
  return g;
}
