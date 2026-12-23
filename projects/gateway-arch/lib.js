// Gateway Arch helpers: weighted-catenary centreline, triangular leg sweep, follow shots, small props.
import * as THREE from 'three';

// ---------- the arch (metres). Arch plane = XY, legs at x = ±W, river to +z (east), downtown to -z (west).
export const W = 91.2;          // half span of the centroid line (299 ft)
export const H = 190;           // centroid height (625 ft)
export const CK = 3.0;          // catenary shape constant (NPS formula ~ 3.0)
export const A0 = 16.5, A1 = 5.2; // triangle side at foot (54 ft) / at crown (17 ft)
export const NSEC = 142;

const cy = x => H * (Math.cosh(CK) - Math.cosh(CK * x / W)) / (Math.cosh(CK) - 1);
// arc-length table from left foot (x=-W) to right foot (x=+W)
const NT = 4000, TX = [], TS = [];
{ let s = 0, px = -W, py = 0; for (let i = 0; i <= NT; i++) { const x = -W + 2 * W * i / NT, y = cy(x); if (i) s += Math.hypot(x - px, y - py); TX.push(x); TS.push(s); px = x; py = y; } }
export const LTOT = TS[NT];
export const DS = LTOT / NSEC;
function xAt(s) {
  s = Math.min(LTOT, Math.max(0, s));
  let lo = 0, hi = NT; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TS[m] < s) lo = m; else hi = m; }
  const k = (s - TS[lo]) / Math.max(1e-9, TS[hi] - TS[lo]); return TX[lo] + (TX[hi] - TX[lo]) * k;
}
// frame at arc length s: P centre, T tangent, N outward normal (Z × T), a side length
export function frame(s) {
  const x = xAt(s), P = new THREE.Vector3(x, cy(x), 0);
  const x2 = xAt(s + 0.05), x1 = xAt(s - 0.05);
  const T = new THREE.Vector3(x2 - x1, cy(x2) - cy(x1), 0).normalize();
  const N = new THREE.Vector3(-T.y, T.x, 0);             // (0,0,1) × T
  const f = Math.abs(s - LTOT / 2) / (LTOT / 2);
  const a = A1 + (A0 - A1) * f;
  return { P, T, N, a };
}
// arc length where the centreline on the left leg reaches height y
export function sAtHeight(y) { let s = 0; while (s < LTOT / 2 && frame(s).P.y < y) s += 0.25; return s; }

function ring(fr, k) {
  const a = fr.a * k, R = a / Math.sqrt(3), Z = new THREE.Vector3(0, 0, 1);
  return [fr.P.clone().addScaledVector(fr.N, -R),
    fr.P.clone().addScaledVector(fr.N, R / 2).addScaledVector(Z, a / 2),
    fr.P.clone().addScaledVector(fr.N, R / 2).addScaledVector(Z, -a / 2)];
}
// triangular tube from s0 to s1 (k scales the triangle), flat shaded, capped
export function tubeGeo(s0, s1, k = 1, steps = 3) {
  const pos = [], push = (...vs) => vs.forEach(v => pos.push(v.x, v.y, v.z));
  let prev = ring(frame(s0), k); const first = prev;
  for (let i = 1; i <= steps; i++) {
    const cur = ring(frame(s0 + (s1 - s0) * i / steps), k);
    for (let e = 0; e < 3; e++) { const a = prev[e], b = prev[(e + 1) % 3], c = cur[e], d = cur[(e + 1) % 3]; push(a, c, b, b, c, d); }
    prev = cur;
  }
  push(first[0], first[1], first[2]); push(prev[0], prev[2], prev[1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  // make it double sided-safe for both windings
  return g;
}
// red outline of a cross-section at s
export function sectionOutline(parent, kit, s, color = 0xe8402f, r = 0.45, k = 1.08) {
  const v = ring(frame(s), k), g = new THREE.Group(); parent.add(g);
  for (let e = 0; e < 3; e++) kit.rod(g, v[e].toArray(), v[(e + 1) % 3].toArray(), r, color, { unique: true, emissive: color, emissiveIntensity: 0.5 });
  return g;
}

// camera shots driven by a function: shot.fn(t,u) -> {pos,look}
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
  return dir;
}

// ---------- props ----------
export function riverboat(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [34, 2.4, 10], 0xf4f1ea, [0, -0.8, 0]);
  kit.box(g, [28, 3, 8.6], 0xffffff, [-1, 1.6, 0]);
  kit.box(g, [22, 2.6, 7.6], 0xf4f1ea, [-2, 4.6, 0]);
  kit.box(g, [30, 0.4, 10.4], 0xc0392b, [-1, 4.4, 0]);
  kit.box(g, [24, 0.4, 9.2], 0xc0392b, [-2, 7.2, 0]);
  for (let x = -14; x <= 12; x += 3) for (const z of [4.4, -4.4]) kit.box(g, [1.6, 1.4, 0.2], 0x34495c, [x, 2.2, z]);
  for (const z of [2, -2]) { kit.box(g, [1, 7, 1], 0x2d2d2d, [10, 7.4, z]); kit.box(g, [1.6, 0.6, 1.6], 0xd4a017, [10, 14.4, z]); }
  const wheel = new THREE.Group(); wheel.position.set(-19, 1.6, 0); g.add(wheel);
  kit.box(wheel, [0.5, 0.5, 9], 0x8b1d1d, [0, -0.25, 0]);
  for (let k = 0; k < 8; k++) { const p = kit.box(wheel, [0.5, 7.6, 8.4], 0xc0392b, [0, 0, 0], { center: true }); p.rotation.z = k * Math.PI / 8; p.scale.x = 1; p.scale.y = 1; }
  g.userData.wheel = wheel;
  return g;
}
export function fireTruck(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [10, 2.6, 2.6], 0xd62b1f, [0, 0.7, 0]);
  kit.box(g, [2.4, 2.2, 2.5], 0xd62b1f, [5.8, 0.7, 0]);
  kit.box(g, [0.3, 1, 2.2], 0x2d3a46, [7, 1.9, 0]);
  kit.box(g, [10.2, 0.3, 2.7], 0xf2f2f2, [0, 1.9, 0]);
  for (const x of [-3.5, 0, 4.5]) for (const z of [1.2, -1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); w.castShadow = true; g.add(w); }
  const ladder = new THREE.Group(); ladder.position.set(-2, 3.4, 0); g.add(ladder);
  kit.box(ladder, [14, 0.5, 1.2], 0xd9d9d9, [6, 0, 0]);
  g.userData.ladder = ladder;
  const light = kit.box(g, [1.2, 0.4, 2], 0x3b7bff, [5.8, 3.0, 0], { unique: true, emissive: 0x3b7bff, emissiveIntensity: 0.5 });
  g.userData.light = light;
  return g;
}
