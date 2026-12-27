// Umeda Sky Building helpers: follow-camera shots, screen-space overlays, rods between moving points,
// a procedural curtain-wall texture and instanced boxes.
import * as THREE from 'three';

// Shots with fn(t, u) -> {pos, look}; post(t, cam) runs after the camera is placed (overlays in camera space).
// (pattern copied from hawa-mahal/lib.js)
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

// Place an overlay sprite in camera space. ox, oy in -1..1 (fraction of the half frame), frac = height as a
// fraction of the frame height, k = pop scale.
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

// Rod (unit cylinder along +y from origin) stretched between two world points
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, a, b) {
  _d.copy(b).sub(a); const len = Math.max(1e-3, _d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}
export function unitRod(parent, r, material, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, material); m.castShadow = true; parent.add(m); return m;
}

// Curtain-wall texture: grid of glass panes with mullions and a few lit/dark panes.
export function facadeTex({ bays = 4, floors = 4, wall = '#d6dde3', glass = '#5f7f9c', glass2 = '#7f9db6', seed = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bw = 256 / bays, fh = 256 / floors;
  for (let i = 0; i < bays; i++) for (let j = 0; j < floors; j++) {
    const v = r();
    g.fillStyle = v < 0.15 ? '#3d566e' : v < 0.3 ? glass2 : glass;
    g.fillRect(i * bw + bw * 0.08, j * fh + fh * 0.18, bw * 0.84, fh * 0.66);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(i * bw + bw * 0.08, j * fh + fh * 0.18, bw * 0.3, fh * 0.66);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
export function texMat(tex, rx, ry, opts = {}) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  return new THREE.MeshStandardMaterial({ map: t, roughness: opts.roughness ?? 0.55, metalness: opts.metalness ?? 0.1 });
}

// Instanced mesh with n slots
export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}
