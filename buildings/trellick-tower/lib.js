// Trellick Tower helpers: follow-camera shots + screen-space overlays (copied from khaju-bridge/lib.js),
// box merging and arrow (copied from the-interlace/lib.js).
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
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y, v.z]; }

// Merge a list of boxes [{s:[w,h,d], p:[x,y,z]}] (p = centre) into one geometry.
export function mergeBoxes(list) {
  const pos = [], nor = [];
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed(); g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

// Wind arrow pointing +x (length ~ 7 m)
export function arrow(kit, parent, color = 0xffffff, s = 1) {
  const g = new THREE.Group();
  const m = kit.mat(color, { unique: true, transparent: true, emissive: color, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 8), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = -1;
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.2, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = 2.6;
  g.add(shaft, head); g.scale.setScalar(s); g.userData.mat = m; parent.add(g); return g;
}
