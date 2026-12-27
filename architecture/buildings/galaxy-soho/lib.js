// Galaxy SOHO helpers: follow-camera shots, instancing, box->dome morphing floor bands, bridge ribbons.
import * as THREE from 'three';

// Shots with fn(t, u) -> {pos, look} (punch FOV still applies). (copied from morpheus-hotel/lib.js)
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

// Instanced mesh from {p, s, r} list (copied from morpheus-hotel/lib.js)
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------------- the building ----------------
export const NF = 15, HT = 67, FH = HT / NF, HB = 34;      // floors, height (m), floor height, half-width of a box tower
// dome profile: fraction of the full radius at floor f
export const prof = f => (f < 1 ? 0.93 : f < 2 ? 0.98 : 1) * Math.sqrt(Math.max(0.05, 1 - Math.pow((f + 1) / 16.2, 4)));

// A floor band of height h whose footprint morphs from a square (half-width sq) to an ellipse (rx, rz).
// morphTargetInfluences[0] = 0 -> box, 1 -> round.
export function bandGeo(h, sq, rx, rz, seg = 64) {
  const g = new THREE.CylinderGeometry(1, 1, h, seg, 1, false); g.translate(0, h / 2, 0);
  const pos = g.attributes.position, n = pos.count, A = new Float32Array(n * 3), B = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
    const c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s));
    A.set([r * c / m * sq, y, r * s / m * sq], i * 3); B.set([r * c * rx, y, r * s * rz], i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.computeVertexNormals();
  const t = g.clone(); t.setAttribute('position', new THREE.BufferAttribute(B, 3)); t.computeVertexNormals();
  g.morphAttributes.position = [new THREE.BufferAttribute(B, 3)];
  g.morphAttributes.normal = [t.attributes.normal.clone()];
  return g;
}

// radius of an ellipse (rx, rz) in direction (dx, dz)
export const ellR = (rx, rz, dx, dz) => 1 / Math.sqrt((dx / rx) ** 2 + (dz / rz) ** 2);
