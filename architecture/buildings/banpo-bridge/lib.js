// Banpo Bridge helpers: instanced boxes, follow-shots.
// 1 unit = 1 m. River flows along X. Bridge along Z. Water y = 0 (normal level).
import * as THREE from 'three';

export const BANKZ = 400;        // embankments at z = +-BANKZ
export const GROUND = 3;         // park / city ground level
export const LTOP = 3;           // lower (submersible) deck top
export const LHALF = 9.2;        // lower deck half width
export const UBOT = 17.5, UTOP = 20, UHALF = 13;   // upper deck
export const UEND = 640;         // upper deck ends
export const COLX = 11;          // upper columns at x = +-COLX
export const FZ = 570;           // fountain runs z = -FZ..FZ (1,140 m)
export const NOZX = 13.2, NOZY = 18.6;

export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Instanced boxes: list of {p:[x,y,z], s:[w,h,d], r, rx, rz, c}
export function boxes(parent, list, { rough = 0.88, emissive = 0, ei = 0, shadow = true, material = null } = {}) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material || new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, emissive, emissiveIntensity: ei }), Math.max(1, list.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((b, i) => { E.set(b.rx || 0, b.r || 0, b.rz || 0); Q.setFromEuler(E); P.set(...b.p); S.set(...b.s); M.compose(P, Q, S); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(b.c ?? 0xffffff)); });
  m.count = list.length; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// tour boat: two-deck river cruiser, length along z. Returns group (origin at waterline centre)
export function tourBoat(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 2.6, 40], 0xf4f1ea, [0, -0.8, 0]);
  kit.box(g, [9.1, 0.5, 40.2], 0x2f5f9a, [0, 0.9, 0]);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(4.5, 7, 4), kit.mat(0xf4f1ea)); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.42); bow.position.set(0, 0.2, 23.2); g.add(bow);
  kit.box(g, [8.2, 2.8, 30], 0xeae6dc, [0, 1.4, -2]);
  kit.box(g, [8.3, 1.3, 29.6], 0x34485e, [0, 2.2, -2]);
  kit.box(g, [7.4, 2.6, 22], 0xf6f3ec, [0, 4.2, -4]);
  kit.box(g, [7.5, 1.2, 21.6], 0x34485e, [0, 5.0, -4]);
  kit.box(g, [7.8, 0.3, 23], 0x2f5f9a, [0, 6.8, -4]);
  kit.box(g, [2.2, 2.2, 3.2], 0xf6f3ec, [0, 7.1, 6.5]);
  for (let k = 0; k < 9; k++) kit.box(g, [0.08, 1.0, 0.08], 0x555555, [3.7, 6.8 + 0.1, -14.5 + k * 2.6]);
  const ppl = [];
  for (let k = 0; k < 10; k++) ppl.push(kit.person(g, [-2.5 + (k % 3) * 2.4, 7.1, -13 + k * 1.9], 0.95));
  g.userData.ppl = ppl;
  return g;
}

// Follow shots: fn(t, u) -> {pos, look} (same punch handling as the Director)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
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
