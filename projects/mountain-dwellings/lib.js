// Mountain Dwellings helpers: follow-camera shots, instancing, polyline paths, the Everest dot picture.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
// (copied from turning-torso/lib.js)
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

// Instanced mesh from a list of {p:[x,y,z], s:[sx,sy,sz], r:rotY}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Polyline path with arc-length lookup: at(d) -> Vector3, dir(d) -> unit tangent
export function path(points) {
  const P = points.map(p => new THREE.Vector3(...p)), L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const len = L[L.length - 1];
  const seg = d => { d = Math.max(0, Math.min(len, d)); let i = 1; while (i < L.length - 1 && L[i] < d) i++; return [i, (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1])]; };
  return {
    len,
    at: d => { const [i, k] = seg(d); return P[i - 1].clone().lerp(P[i], k); },
    dir: d => { const [i] = seg(d); return P[i].clone().sub(P[i - 1]).normalize(); },
  };
}

const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const tri = (s, c, w, h) => Math.max(0, h * (1 - Math.abs(s - c) / w));

// Himalaya ridge (0..1 of wall height) along the facade strip s in [0, len]
export function ridge(s) {
  const n = 0.025 * Math.sin(s * 0.9) + 0.02 * Math.sin(s * 2.3 + 1) + 0.012 * Math.sin(s * 5.1);
  return Math.max(0.28 + n, tri(s, 125, 70, 0.95), tri(s, 70, 45, 0.74), tri(s, 185, 55, 0.8), tri(s, 30, 40, 0.6), tri(s, 228, 30, 0.58)) + n;
}
// dot radius for a point on the facade (s along strip, v = height fraction): big dark dots = rock, tiny = snow/sky
export function dotRadius(s, v, maxR) {
  const r = ridge(s);
  if (v > r) return maxR * (0.12 + 0.18 * (1 - v));          // sky: faint gradient
  const depth = (r - v) / Math.max(0.05, r);
  const streak = 0.5 + 0.5 * Math.sin(s * 0.7 + v * 9 + Math.sin(s * 0.23) * 3);
  const snow = depth < 0.5 && streak > 0.3 && v > 0.3;
  if (snow) return maxR * 0.16;
  return maxR * (0.5 + 0.3 * depth + 0.2 * hash(s * 13.1 + v * 71.3));
}
