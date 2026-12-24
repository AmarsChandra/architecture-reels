// Daxing Airport helpers: follow-camera shots (copied from kansai-airport/lib.js), jet airliner (copied from
// kansai-airport/lib.js), airport-express car, C-shaped column, and the terminal geometry constants.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// Jet airliner (~36 m long at s = 1), nose toward +x. Returns group.
export function jet(kit, parent, s = 1, tail = 0x2f6fd0) {
  const g = new THREE.Group();
  const white = kit.mat(0xf6f7f9);
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 30, 12), white); fus.rotation.z = Math.PI / 2; fus.castShadow = true; g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), white); nose.scale.set(2.2, 1, 1); nose.position.x = 15; nose.castShadow = true; g.add(nose);
  const tl = new THREE.Mesh(new THREE.ConeGeometry(2, 7, 12), white); tl.rotation.z = Math.PI / 2; tl.position.x = -18.4; tl.castShadow = true; g.add(tl);
  kit.box(g, [0.3, 0.9, 4.1], 0x2d3a46, [17, 0.2, 0], { center: true });
  kit.box(g, [22, 0.35, 0.3], 0x2d3a46, [0, 0.9, 2.0], { center: true });
  kit.box(g, [22, 0.35, 0.3], 0x2d3a46, [0, 0.9, -2.0], { center: true });
  for (const sgn of [1, -1]) {
    const wing = kit.box(g, [5, 0.45, 15], 0xe3e6ea, [-1.5, -0.6, sgn * 9], { center: true }); wing.rotation.y = sgn * 0.35;
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4, 10), kit.mat(0xb9bfc6)); eng.rotation.z = Math.PI / 2; eng.position.set(3, -1.9, sgn * 6.5); eng.castShadow = true; g.add(eng);
  }
  kit.box(g, [5, 0.35, 12], 0xe3e6ea, [-17, 0.8, 0], { center: true });
  const fin = kit.box(g, [5.5, 7, 0.4], tail, [-17.5, 4.2, 0], { center: true }); fin.rotation.z = -0.35;
  kit.box(g, [12, 0.8, 4.05], tail, [-6, -1.1, 0], { center: true });
  g.scale.setScalar(s); parent.add(g); return g;
}

// Airport-express car (~18 m), long axis along z (faces -z). Returns group.
export function trainCar(kit, parent, cab = false) {
  const g = new THREE.Group();
  kit.box(g, [3, 3.4, 18], 0xf4f5f7, [0, 0.5, 0]);
  kit.box(g, [3.06, 1.0, 16.4], 0x2d3a46, [0, 2.1, 0]);
  kit.box(g, [3.06, 0.4, 18.05], 0xd9a520, [0, 1.2, 0]);
  if (cab) kit.box(g, [2.6, 1.6, 0.4], 0x2d3a46, [0, 1.8, -9.0]);
  for (const z of [-6, 6]) kit.box(g, [2.2, 0.5, 3], 0x333333, [0, 0, z]);
  parent.add(g); return g;
}

// C-shaped trumpet column: lathe profile that flares into the roof, with a gap (the "C").
export function cColumn(material, top) {
  const pts = [[1.6, 0], [1.8, top * 0.25], [3.0, top * 0.5], [5.2, top * 0.75], [8.0, top]].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, 20, 0.35, Math.PI * 2 - 0.7);
  const m = new THREE.Mesh(geo, material); m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------------- terminal geometry ----------------
export const DOME_R = 62, DOME_H = 32;                     // central hub (ellipsoid)
export const domeY = r => DOME_H * Math.sqrt(Math.max(0, 1 - (r / DOME_R) ** 2));
export const PIER_L = 110, PIER_W = 26, PIER_H = 10, PIER_C = 100;   // pier length, width, wall height, centre radius
export const PIER_ROOF = 6.5;                               // roof hump above the walls
// pier directions (radians, rotation.y): NW, SW, S, SE, NE. North (landside) is left open.
export const PHI = [150, -150, -90, -30, 30].map(d => d * Math.PI / 180);
export const radial = (phi, r) => [r * Math.cos(phi), -r * Math.sin(phi)];  // rotation.y = phi points local +x here
