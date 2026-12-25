// Jantar Mantar helpers: camera follow shots + camera-locked HUD overlays, instanced boxes,
// oriented boxes, Jaipur street props (pink houses, auto-rickshaw, motorbike) and the instrument builders.
import * as THREE from 'three';

// ---------- Samrat Yantra geometry (metres). Pivot = south foot of the gnomon, north = -z ----------
export const LAT = THREE.MathUtils.degToRad(27);
export const GH = 27;                                  // gnomon height
export const GL = GH / Math.tan(LAT);                  // gnomon base length (~53 m)
export const GT = 3;                                   // gnomon thickness
export const QR = 15;                                  // quadrant radius
export const QCY = 15;                                 // height of quadrant centre on the hypotenuse
export const QCZ = -QCY / Math.tan(LAT);               // local z of the quadrant centre
export const AX = new THREE.Vector3(0, Math.sin(LAT), -Math.cos(LAT));   // Earth's axis direction (to the pole)
export const DN = new THREE.Vector3(0, -Math.cos(LAT), -Math.sin(LAT));  // "down" inside the equatorial plane
const EX = new THREE.Vector3(1, 0, 0);
// point on a quadrant (side = +1 east, -1 west) at angle th (0 = horizontal / 6 o'clock, 90deg = noon), radius r
export function quadPoint(side, th, r = QR) {
  return new THREE.Vector3(side * GT / 2, QCY, QCZ).addScaledVector(EX, side * r * Math.cos(th)).addScaledVector(DN, r * Math.sin(th));
}
// orthonormal frame on the quadrant: T tangent (increasing th), N radial outward, A along the axis
export function quadFrame(side, th) {
  const N = EX.clone().multiplyScalar(side * Math.cos(th)).addScaledVector(DN, Math.sin(th)).normalize();
  const T = EX.clone().multiplyScalar(-side * Math.sin(th)).addScaledVector(DN, Math.cos(th)).normalize();
  return { T, N, A: AX.clone() };
}

// box oriented by basis vectors (x->X, y->Y), centred at p
const _m = new THREE.Matrix4();
export function orientedBox(kit, parent, size, color, p, X, Y, opts = {}) {
  const Z = new THREE.Vector3().crossVectors(X, Y).normalize();
  const m = kit.box(parent, size, color, [0, 0, 0], { ...opts, center: true });
  _m.makeBasis(X, Y, Z); m.quaternion.setFromRotationMatrix(_m); m.position.copy(p);
  return m;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], q?:Quaternion}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); if (o.q) d.quaternion.copy(o.q); else d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays locked to the camera).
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

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function hudPlace(s, cam, ox, oy, D = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// ---------- Jaipur street props ----------
export const PINK = [0xe3a07f, 0xd98c6c, 0xe8b08f, 0xf0bf9b, 0xdc9575, 0xeaa88a];
export function pinkHouse(kit, parent, [x, z], w, d, h, color, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], color, [0, 0, 0]);
  kit.box(g, [w + 0.4, 0.6, d + 0.4], 0xf6e7d2, [0, h, 0]);                    // parapet band
  const nW = Math.max(1, Math.floor(w / 3.2));
  for (let i = 0; i < nW; i++) {
    const wx = (i - (nW - 1) / 2) * 3.2;
    kit.box(g, [1.3, 1.8, 0.25], 0xf6e7d2, [wx, h * 0.55, d / 2]);             // window frame
    kit.box(g, [0.9, 1.4, 0.3], 0x5b3b2e, [wx, h * 0.55 + 0.15, d / 2]);
    if (h > 9) { kit.box(g, [1.3, 1.8, 0.25], 0xf6e7d2, [wx, h * 0.2, d / 2]); kit.box(g, [0.9, 1.4, 0.3], 0x5b3b2e, [wx, h * 0.2 + 0.15, d / 2]); }
  }
  return g;
}
export function chhatri(kit, parent, [x, y, z], s = 1, color = 0xf3e3c8) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  kit.box(g, [2.4, 0.3, 2.4], color, [0, 0, 0]);
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.box(g, [0.25, 1.6, 0.25], color, [dx, 0.3, dz]);
  kit.box(g, [2.6, 0.3, 2.6], color, [0, 1.9, 0]);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(color)); dome.position.y = 2.2; dome.castShadow = true; g.add(dome);
  return g;
}
export function autoRickshaw(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 1.0, 1.4], 0x2e9e5b, [0, 0.35, 0]);
  kit.box(g, [2.2, 0.9, 1.45], 0xf2c14e, [-0.2, 1.3, 0]);
  kit.box(g, [2.4, 0.15, 1.5], 0x1d1d1d, [-0.2, 2.2, 0]);
  for (const [dx, dz] of [[1.0, 0], [-0.9, 0.6], [-0.9, -0.6]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w);
  }
  return g;
}
export function motorbike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.8, 0.5, 0.35], color, [0, 0.55, 0]);
  for (const dx of [0.75, -0.75]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.32, 0); g.add(w); }
  kit.person(g, [-0.1, 0.7, 0], 0.85);
  return g;
}
// person with a coloured turban / head cloth
export function local(kit, parent, pos, color, scale = 1) {
  const p = kit.person(parent, pos, scale);
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(color)); t.position.y = 1.56; t.scale.y = 0.8; p.add(t);
  return p;
}
