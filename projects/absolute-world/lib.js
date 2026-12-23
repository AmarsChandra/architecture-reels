// Absolute World helpers: follow-camera shots and ellipse geometry for rotated floor plates.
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

// rotate a local plan point (x, z) about Y by angle a (same convention as Object3D.rotation.y)
export const rotXZ = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];

// Chord of a world line p0 + s*d (plan, [x,z]) through an ellipse (semi-axes a, b) rotated by th about Y.
// Returns {c:[x,z] midpoint, len} or null if it misses.
export function chord(p0, d, th, a, b) {
  const [lx, lz] = rotXZ(p0[0], p0[1], -th), [dx, dz] = rotXZ(d[0], d[1], -th);
  const A = dx * dx / (a * a) + dz * dz / (b * b), B = 2 * (lx * dx / (a * a) + lz * dz / (b * b)), C = lx * lx / (a * a) + lz * lz / (b * b) - 1;
  const disc = B * B - 4 * A * C; if (disc <= 0) return null;
  const s1 = (-B - Math.sqrt(disc)) / (2 * A), s2 = (-B + Math.sqrt(disc)) / (2 * A), sm = (s1 + s2) / 2;
  return { c: [p0[0] + sm * d[0], p0[1] + sm * d[1]], len: s2 - s1 };
}

// point on a rotated ellipse (param phi) in world plan coords, plus tangent heading
export function ellPt(a, b, th, phi) {
  const p = rotXZ(a * Math.cos(phi), b * Math.sin(phi), th), tg = rotXZ(-a * Math.sin(phi), b * Math.cos(phi), th);
  return { p, tg };
}
