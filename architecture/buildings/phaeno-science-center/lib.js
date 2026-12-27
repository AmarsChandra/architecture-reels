// Phaeno helpers: follow-camera shots (pattern copied from copenhill/lib.js), plan polygon tools,
// regional train, concrete mixer truck and pump truck.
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

// Plan of the raised exhibition slab, convex polygon in world (x, z), counter-clockwise in (x, z).
export const PLAN = [[-85, -6], [-62, -30], [45, -34], [88, -16], [86, 4], [30, 30], [-68, 24]];

// Offset a convex polygon inward by d.
export function inset(poly, d) {
  const n = poly.length, lines = [];
  for (let i = 0; i < n; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % n];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const nx = -dz / L, nz = dx / L;               // left normal = inward for this winding
    lines.push({ p: [ax + nx * d, az + nz * d], v: [dx, dz] });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const A = lines[(i + n - 1) % n], B = lines[i];
    const det = A.v[0] * B.v[1] - A.v[1] * B.v[0];
    const t = ((B.p[0] - A.p[0]) * B.v[1] - (B.p[1] - A.p[1]) * B.v[0]) / det;
    out.push([A.p[0] + A.v[0] * t, A.p[1] + A.v[1] * t]);
  }
  return out;
}

export function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// Rounded THREE.Path/Shape from a polygon (shape coords: (x, -z), because the extrusion is rotated -90 deg about X).
export function roundedPath(poly, r, path = new THREE.Shape()) {
  const n = poly.length, P = poly.map(([x, z]) => new THREE.Vector2(x, -z));
  const pt = (i, toward) => { const a = P[i], b = P[toward]; const d = b.clone().sub(a); return a.clone().add(d.setLength(Math.min(r, d.length() / 2.2))); };
  const first = pt(0, n - 1); path.moveTo(first.x, first.y);
  for (let i = 0; i < n; i++) {
    const a = pt(i, (i + n - 1) % n), b = pt(i, (i + 1) % n);
    path.lineTo(a.x, a.y); path.quadraticCurveTo(P[i].x, P[i].y, b.x, b.y);
  }
  path.lineTo(first.x, first.y);
  return path;
}

// Extruded horizontal slab of a (rounded) polygon from y0 to y1, optional hole polygon.
export function slab(poly, r, y0, y1, material, hole = null) {
  const sh = roundedPath(poly, r);
  if (hole) sh.holes.push(roundedPath(hole, Math.max(1, r - 2), new THREE.Path()));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 6 });
  const m = new THREE.Mesh(geo, material); m.rotation.x = -Math.PI / 2; m.position.y = y0;
  m.castShadow = m.receiveShadow = true; return m;
}

// Regional train: n cars along +x. Returns group (origin = front).
export function train(kit, parent, n = 5, color = 0xd63a2f) {
  const g = new THREE.Group();
  for (let k = 0; k < n; k++) {
    const x = -k * 23 - 11;
    kit.box(g, [22, 3.6, 3.2], 0xf2f2ee, [x, 0.6, 0]);
    kit.box(g, [22.05, 0.6, 3.25], color, [x, 1.2, 0]);
    kit.box(g, [19, 1.0, 3.3], 0x2d3a46, [x, 2.4, 0], { roughness: 0.3 });
    kit.box(g, [21, 0.5, 2.6], 0x55595e, [x, 0.1, 0]);
  }
  kit.box(g, [1.4, 2.6, 3.0], color, [0.4, 0.8, 0]);
  parent.add(g); return g;
}

// Concrete mixer truck (~9 m), faces +x. Returns {group, drum}
export function mixer(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [9, 0.5, 2.4], 0x2b2f33, [0, 0.7, 0]);
  kit.box(g, [2.2, 2.4, 2.4], 0xf2b632, [3.6, 1.0, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.72, 2.2, 0]);
  for (const x of [3.3, -1.5, -3.2]) for (const z of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); w.castShadow = true; g.add(w);
  }
  const drum = new THREE.Group(); drum.position.set(-1.2, 2.7, 0); drum.rotation.z = 0.22; g.add(drum);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.45, 5.6, 12), kit.mat(0xe8e4dc)); body.rotation.z = Math.PI / 2; body.castShadow = true; drum.add(body);
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.25, 0.3), kit.mat(0xe8402f)); s.position.set(0, Math.cos(k * Math.PI / 2) * 1.25, Math.sin(k * Math.PI / 2) * 1.25); drum.add(s); }
  parent.add(g); return { group: g, drum };
}
