// Salk Institute helpers: follow-camera shots and screen-space overlays
// (withFollow / screenPlace copied from robie-house/lib.js), plus a band-safe "near a point" placer.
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

// Overlay sprite in camera space: ox, oy in -1..1 (fraction of half frame, y up) at the sprite's anchor (o.center);
// frac = sprite height / frame height.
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

// Place a sprite near a world point (e.g. a head), offset in screen units, then keep it inside the frame
// and out of the caption band (NDC y in [-0.16, 0.16] = 42..58 % of the height).
const _p = new THREE.Vector3();
export function nearPlace(o, cam, world, frac, dx = 0.05, dy = 0.05, k = 1) {
  _p.copy(world).project(cam);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const hN = 2 * frac, wN = hN * a;                       // size in NDC units
  const cx = o.center.x, cy = o.center.y;
  let x = _p.x + dx, y = _p.y + dy;
  // inside frame (margin 0.04)
  const M = 0.96;
  x = Math.min(M - (1 - cx) * wN, Math.max(-M + cx * wN, x));
  y = Math.min(M - (1 - cy) * hN, Math.max(-M + cy * hN, y));
  // out of the caption band, with a little margin
  const B = 0.19, bot = y - cy * hN, top = y + (1 - cy) * hN;
  if (top > -B && bot < B) {
    const up = B + cy * hN, down = -B - (1 - cy) * hN;
    y = Math.abs(up - y) < Math.abs(down - y) ? up : down;
    y = Math.min(M - (1 - cy) * hN, Math.max(-M + cy * hN, y));
  }
  screenPlace(o, cam, x, y, frac, k);
}

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}
