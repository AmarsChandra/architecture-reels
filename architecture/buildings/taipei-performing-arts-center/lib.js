// Taipei Performing Arts Center helpers: instanced boxes, follow shots, screen-pinned overlays, path walking,
// night-market stalls and scooters.
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// follow shots: dir.follow(t0, (t,u) => ({pos, look}))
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

// Screen pins: each [sprite, sx, sy, frac] puts the sprite at screen (sx, sy) in -1..1 with height = frac of the frame.
export function makePinner(THREE_, camera, dir, pins) {
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  pins.forEach(([o]) => { o.material.depthTest = false; });
  return t => {
    if (!pins.some(([o]) => o.visible)) return;
    dir.apply(t); camera.updateMatrixWorld();
    camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const tn = Math.tan(camera.fov * Math.PI / 360);
    pins.forEach(([o, sx, sy, frac]) => {
      if (!o.visible) return;
      const worldH = o.userData.baseScale ? o.userData.baseScale.y : o.scale.y, d = worldH / (frac * 2 * tn);
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, sx * d * tn).addScaledVector(_u, sy * d * tn);
    });
  };
}

// position along a polyline (array of Vector3) at distance d (wraps)
export function alongPath(pts, d) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = ((d % total) + total) % total;
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return pts[i].clone().lerp(pts[i + 1], x / seg[i]); x -= seg[i]; }
  return pts[pts.length - 1].clone();
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);

// box oriented from A to B
export function segBox(parent, A, B, w, h, material) {
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len + 0.05), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.lookAt(B); m.castShadow = true; parent.add(m); return m;
}

// Night-market stall: counter, coloured awning, hanging lantern, steam puff. Returns {g, lantern, steam}
const AWN = [0xe8402f, 0xf2b632, 0x4f8fd6, 0x6cc3a0, 0xff8a5b, 0xd94f7a, 0xffffff];
export function stall(parent, kit, [x, z], rotY, n) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [3.2, 1.0, 1.6], 0xf4f1ea, [0, 0, 0]);
  kit.box(g, [3.0, 0.15, 1.4], 0x9aa1a8, [0, 1.0, 0]);
  for (const sx of [-1.5, 1.5]) kit.box(g, [0.12, 2.6, 0.12], 0x555b61, [sx, 0, -0.9]);
  const aw = kit.box(g, [3.6, 0.18, 2.4], AWN[n % AWN.length], [0, 2.6, -0.1]); aw.rotation.x = 0.18;
  kit.box(g, [3.6, 0.5, 0.08], AWN[(n + 3) % AWN.length], [0, 2.25, 1.1]);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), kit.mat(0xff3b2e, { emissive: 0xff3b2e, emissiveIntensity: 0.6 }));
  lantern.position.set(1.2, 2.0, 1.15); g.add(lantern);
  const steam = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.6 }));
  steam.position.set(-0.6, 1.4, 0); steam.castShadow = false; g.add(steam);
  return { g, lantern, steam, n };
}

// Scooter with rider
export function scooter(parent, kit, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.7, 0.5, 0.5], color, [0, 0.35, 0]);
  kit.box(g, [0.3, 0.9, 0.3], color, [0.7, 0.5, 0]);
  for (const dx of [-0.6, 0.65]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 8), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.28, 0); g.add(w); }
  const p = kit.person(g, [-0.15, 0.55, 0], 0.85);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), kit.mat([0xf2c14e, 0xffffff, 0xe86a5c, 0x4f8fd6][Math.abs(color) % 4]));
  helmet.position.set(-0.15, 0.55 + 1.5 * 0.85, 0); g.add(helmet);
  return g;
}
