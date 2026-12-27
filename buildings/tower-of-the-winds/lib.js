// Tower of the Winds helpers: follow-camera shots, screen-space overlays, rods,
// market stall, cart, octagonal prism, wind-figure relief. (follow/screen helpers copied from zadar-sea-organ/lib.js)
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame), frac = height / frame height.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
// world point -> screen (-1..1, y up)
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y, v.z]; }

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, a, b) {
  _d.copy(b).sub(a); const len = Math.max(1e-3, _d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}
export function unitRod(parent, r, material, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = true; parent.add(m); return m;
}

// Octagonal prism with flat faces centred on the compass points (N = -z).
export function octo(parent, r, h, y, material) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8, 1, false, Math.PI / 8), material);
  m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Market stall facing local +z: counter, posts, striped awning (pivot group), goods.
export function stall(kit, parent, [x, z], rotY, colA, colB, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [3.6, 0.9, 1.3], 0x9a7a55, [0, 0, 0.4]);
  for (const sx of [-1.7, 1.7]) for (const sz of [-0.5, 1.2]) kit.box(g, [0.12, 2.6, 0.12], 0x6d5236, [sx, 0, sz]);
  const awning = new THREE.Group(); awning.position.set(0, 2.6, -0.5); g.add(awning);
  for (let k = 0; k < 6; k++) { const b = kit.box(awning, [0.6, 0.08, 2.2], k % 2 ? colA : colB, [-1.5 + k * 0.6, 0, 1.1], { center: true }); b.castShadow = true; }
  kit.box(awning, [3.6, 0.35, 0.06], colA, [0, -0.18, 2.2], { center: true });
  awning.rotation.x = 0.28;
  const goods = [];
  const gc = [0xe85a3c, 0xf2c14e, 0x7fb24a, 0xb5653a, 0xe8e0c8, 0x8a5bb0];
  for (let k = 0; k < 7; k++) {
    const c = gc[(seed + k * 3) % gc.length];
    const m = (seed + k) % 3 === 0
      ? kit.box(g, [0.3, 0.55, 0.3], c, [-1.4 + k * 0.46, 0.9, 0.3 + (k % 2) * 0.4])
      : (() => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), kit.mat(c)); s.position.set(-1.4 + k * 0.46, 1.1, 0.3 + (k % 2) * 0.4); s.castShadow = true; g.add(s); return s; })();
    goods.push(m);
  }
  return { g, awning, goods };
}

// Hand cart pulled by a donkey, facing local +x.
export function cart(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.2, 0.5, 1.4], color, [0, 0.6, 0]);
  kit.box(g, [2.2, 0.5, 0.08], 0x6d5236, [0, 1.1, 0.68]); kit.box(g, [2.2, 0.5, 0.08], 0x6d5236, [0, 1.1, -0.68]);
  for (let k = 0; k < 4; k++) kit.box(g, [0.4, 0.4, 0.4], [0xf2c14e, 0xe85a3c, 0x7fb24a, 0xe8e0c8][k], [-0.7 + k * 0.45, 1.1, (k % 2) * 0.3 - 0.15]);
  const wheels = [];
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 10), kit.mat(0x5a4330)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.55, 0.78 * s); w.castShadow = true; g.add(w); wheels.push(w);
    kit.box(g, [0.15, 0.08, 1.2], 0x2a2a2a, [0, 0.55, 0.78 * s], { center: true });
  }
  for (const s of [1, -1]) kit.box(g, [1.8, 0.08, 0.08], 0x6d5236, [1.9, 0.75, 0.45 * s], { center: true });
  const d = new THREE.Group(); d.position.set(3.0, 0, 0); g.add(d);
  kit.box(d, [1.4, 0.7, 0.55], 0x8c8378, [0, 0.75, 0]);
  kit.box(d, [0.5, 0.45, 0.4], 0x8c8378, [0.85, 1.25, 0]);
  for (const s of [1, -1]) kit.box(d, [0.08, 0.35, 0.08], 0x6e665d, [0.95, 1.6, 0.12 * s]);
  const legs = [];
  for (const [lx, lz] of [[0.5, 0.2], [0.5, -0.2], [-0.5, 0.2], [-0.5, -0.2]]) { const l = new THREE.Group(); l.position.set(lx, 0.75, lz); d.add(l); kit.box(l, [0.12, 0.75, 0.12], 0x6e665d, [0, -0.75, 0]); legs.push(l); }
  return { g, wheels, legs };
}

// Flattened "wind figure" relief: a winged robed figure flying sideways, in local XY (z out of the face).
export function windFigure(kit, parent, k, material) {
  const g = new THREE.Group(); parent.add(g);
  const dx = k % 2 ? 1 : -1, tilt = 0.25 + ((k * 0.37) % 1) * 0.25;
  const body = new THREE.Group(); body.rotation.z = dx * tilt; g.add(body);
  const add = (geo, x, y, rz = 0, sz = 0.5) => { const m = new THREE.Mesh(geo, material); m.position.set(x * dx, y, 0); m.rotation.z = rz * dx; m.scale.z = sz; m.castShadow = true; body.add(m); return m; };
  add(new THREE.CylinderGeometry(0.12, 0.2, 0.62, 6), 0.05, 0, Math.PI / 2 - 0.2);        // torso, nearly horizontal
  add(new THREE.SphereGeometry(0.13, 8, 6), 0.45, 0.1);                                   // head
  add(new THREE.BoxGeometry(0.55, 0.08, 0.06), -0.5, -0.08, 0.15);                        // trailing legs
  add(new THREE.BoxGeometry(0.5, 0.08, 0.06), -0.48, -0.2, 0.3);
  add(new THREE.BoxGeometry(0.42, 0.07, 0.06), 0.5, -0.12, 0.35);                         // arm reaching forward
  add(new THREE.SphereGeometry(0.09, 6, 5), 0.72, -0.22);                                 // held jar
  const w1 = add(new THREE.ConeGeometry(0.2, 0.62, 3), -0.08, 0.36, 0.5, 0.25);           // wings up and back
  const w2 = add(new THREE.ConeGeometry(0.16, 0.5, 3), -0.2, 0.3, 0.9, 0.25);
  add(new THREE.ConeGeometry(0.22, 0.7, 3), -0.32, -0.02, Math.PI / 2 + 0.4, 0.2);        // flowing robe
  g.userData.wings = [w1, w2];
  return g;
}
