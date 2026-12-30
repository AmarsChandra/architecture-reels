// Pixel Building helpers: layout constants, follow shots, HUD placement, instanced boxes/trees, tram.
// 1 unit = 1 m. Building footprint |x| < HW, |z| < HD, ground y = 0. Main (sunny, north) facade faces +z.
import * as THREE from 'three';

export const HW = 9, HD = 6.5, FH = 3.6, NF = 4, ROOF = NF * FH;     // four storeys
export const FOFF = 0.75;                                           // fin plane offset from the glass
export const STREETZ0 = 17, STREETZ1 = 31;                          // road between these z
export const DX = 260;                                              // sun-angle diagram set, centred at x = DX

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`; hFrac = height / frame width
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}

// Instanced boxes: list of [cx,cy,cz,w,h,d]
export function boxes(parent, list, material, shadow = true) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length)), M = new THREE.Matrix4();
  list.forEach(([x, y, z, w, h, d], i) => { M.makeScale(w, h, d); M.setPosition(x, y, z); im.setMatrixAt(i, M); });
  im.count = list.length; im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im;
}
// Instanced round trees: [x,y,z,s]
export function trees(parent, list) {
  const n = Math.max(1, list.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 5).translate(0, 1.3, 0), new THREE.MeshStandardMaterial({ color: 0x6e5038, roughness: 0.9 }), n);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.3, 0).translate(0, 4.0, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const crown2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0).translate(0.9, 5.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), c = new THREE.Color();
  const TONES = [0x5f9a45, 0x6faa55, 0x4f8a3d, 0x7fb860, 0x588f42];
  list.forEach(([x, y, z, s], i) => {
    E.set(0, (i * 2.399) % 6.28, 0); Q.setFromEuler(E); S.set(s, s * (0.9 + (i % 4) * 0.1), s); P.set(x, y - 0.2, z);
    M.compose(P, Q, S); trunk.setMatrixAt(i, M); crown.setMatrixAt(i, M); crown2.setMatrixAt(i, M);
    c.setHex(TONES[i % 5]); crown.setColorAt(i, c); crown2.setColorAt(i, c.offsetHSL(0, 0, 0.04));
  });
  trunk.count = crown.count = crown2.count = list.length;
  [trunk, crown, crown2].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return [trunk, crown, crown2];
}
export const TREE_TOP = 7, TREE_R = 2.4;

// Generic city tram (no livery or branding): long along local X, floor at y = 0
export function tram(kit, parent, color = 0x3f8f5a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [24, 2.6, 2.6], 0xf2f0ea, [0, 0.45, 0]);
  kit.box(g, [24.05, 0.9, 2.65], color, [0, 0.45, 0]);
  kit.box(g, [24.05, 0.9, 2.65], 0x2d3a46, [0, 1.75, 0]);
  for (let x = -10; x <= 10; x += 4) kit.box(g, [0.25, 0.92, 2.7], 0xf2f0ea, [x, 1.74, 0]);
  kit.box(g, [24, 0.25, 2.4], color, [0, 3.05, 0]);
  const p = kit.box(g, [1.6, 0.08, 0.6], 0x333333, [0, 4.4, 0]); p.rotation.z = 0.2;
  kit.box(g, [0.08, 1.2, 0.08], 0x333333, [-0.5, 3.3, 0]);
  return g;
}
