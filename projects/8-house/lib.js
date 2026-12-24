// 8 House helpers: follow-camera shots (copied from copenhill/lib.js), metro car, bicycle, bird, massing maths.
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

// Block geometry (metres). Long axis = z (north = -z). Wall centre-line rectangle +-AX x +-AZ, wall depth DP.
export const G = { AX: 50, AZ: 95, DP: 12, H0: 19, FL: 3.1, NS: 22, NE: 42 };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// pinch profile: the long (east/west) walls squeeze to the middle
export const pinchF = z => 0.88 * Math.exp(-Math.pow(z / 38, 2));
export const deform = (x, z, k) => [x * (1 - k * pinchF(z)), z];
// tilt: southwest corner (x=-AX, z=+AZ) pressed down to ~1 floor, northeast (x=+AX, z=-AZ) lifted to 10 floors
export const tiltD = (x, z) => clamp(((x + G.AX) / (2 * G.AX) + (G.AZ - z) / (2 * G.AZ)) / 2);
export const Htilt = (x, z) => 4 + 28 * tiltD(x, z);
export const Hof = (x, z, k) => G.H0 + (Htilt(x, z) - G.H0) * k;

// Loop of wall slices: corner SW, south side W->E, corner SE, east side S->N, corner NE, north side E->W, corner NW, west side N->S
export function makeSlices() {
  const { AX, AZ, NS, NE } = G, out = [];
  const corner = (x, z, name) => out.push({ corner: true, a: [x, z], b: [x, z], name });
  const side = (a, b, n, sideName) => { for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n; out.push({ corner: false, side: sideName, a: [a[0] + (b[0] - a[0]) * k0, a[1] + (b[1] - a[1]) * k0], b: [a[0] + (b[0] - a[0]) * k1, a[1] + (b[1] - a[1]) * k1] }); } };
  corner(-AX, AZ, 'SW'); side([-AX, AZ], [AX, AZ], NS, 'S');
  corner(AX, AZ, 'SE'); side([AX, AZ], [AX, -AZ], NE, 'E');
  corner(AX, -AZ, 'NE'); side([AX, -AZ], [-AX, -AZ], NS, 'N');
  corner(-AX, -AZ, 'NW'); side([-AX, -AZ], [-AX, AZ], NE, 'W');
  out.forEach((s, i) => { s.i = i; s.u = i / out.length; s.c0 = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; });
  return out;
}
// slice placement for a given pinch k: centre, tangent angle, length, outward normal
export function place(s, k) {
  if (s.corner) { const [x, z] = deform(s.a[0], s.a[1], k); return { x, z, th: 0, len: G.DP, nx: 0, nz: 0 }; }
  const A = deform(s.a[0], s.a[1], k), B = deform(s.b[0], s.b[1], k);
  const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L;
  return { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, th: Math.atan2(-tz, tx), len: L + 0.3, tx, tz, nx: -tz, nz: tx };
}

// Copenhagen-ish metro car (~18 m), faces +x
export function metroCar(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [18, 3.0, 2.8], 0xd9dde2, [0, 0.4, 0]);
  kit.box(g, [16.4, 1.0, 2.86], 0x2d3a46, [0, 1.8, 0]);
  kit.box(g, [18.05, 0.35, 2.86], 0xe8402f, [0, 0.9, 0]);
  kit.box(g, [0.4, 2.2, 2.6], 0x2d3a46, [8.95, 1.0, 0]);
  for (const x of [-6, 6]) kit.box(g, [3, 0.5, 2.2], 0x333333, [x, 0, 0]);
  parent.add(g); return g;
}

// Bicycle + rider, faces +x. Returns {g, wheels}
export function bike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  const wm = kit.mat(0x1d1d1d), wheels = [];
  for (const x of [-0.55, 0.55]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 14), wm); w.position.set(x, 0.36, 0); g.add(w); wheels.push(w);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), wm); w.add(sp);
  }
  kit.rod(g, [-0.55, 0.36, 0], [0.1, 0.85, 0], 0.04, color); kit.rod(g, [0.55, 0.36, 0], [0.1, 0.85, 0], 0.04, color);
  kit.rod(g, [0.45, 0.6, 0], [0.45, 1.05, 0], 0.035, 0x333333);
  const p = kit.person(g, [-0.05, 0.55, 0], 0.85); p.rotation.z = -0.25;
  kit.box(g, [0.45, 0.42, 0.5], color, [0.0, 1.05, 0]);
  return { g, wheels };
}

// small seagull-ish bird: body + two wing boxes. Returns {g, wings}
export function bird(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [0.9, 0.3, 0.3], 0xf4f4f2, [0, 0, 0], { center: true });
  const wings = [1, -1].map(s => { const p = new THREE.Group(); p.userData.s = s; g.add(p); kit.box(p, [0.5, 0.06, 1.1], 0xdedede, [0, 0, 0.55 * s], { center: true }); return p; });
  return { g, wings };
}
