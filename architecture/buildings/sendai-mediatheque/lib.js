// Sendai Mediatheque helpers: follow-camera shots (pattern from copenhill/lib.js), merged-rod geometry for the
// lattice tubes, zelkova street trees, a bus, the honeycomb slab cut-away.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies),
// plus an optional camera shake function shake(t) -> amplitude (metres).
export function withFollow(dir, shake = () => 0) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    const a = shake(t);
    if (a > 0) dir.cam.position.add(new THREE.Vector3(Math.sin(t * 53) * a, Math.sin(t * 41 + 1) * a * 0.6, Math.sin(t * 47 + 2) * a));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Merge many thin cylinders ([a, b, radius]) and optional rings ([center, radius]) into one geometry.
export function rodsGeometry(rods, rings = [], seg = 6) {
  const parts = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (const [a, b, r] of rods) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(r, r, 1, seg, 1, true); g.translate(0, 0.5, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(up, B.clone().sub(A).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, len, 1)));
    parts.push(g);
  }
  for (const [c, R, r] of rings) {
    const g = new THREE.TorusGeometry(R, r ?? 0.14, 4, 20); g.rotateX(Math.PI / 2); g.translate(...c); parts.push(g);
  }
  return merge(parts);
}
function merge(parts) {
  let nv = 0, ni = 0;
  for (const g of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3);
    const c = g.attributes.position.count;
    if (g.index) { for (let k = 0; k < g.index.count; k++) idx[oi + k] = g.index.array[k] + ov; oi += g.index.count; }
    else { for (let k = 0; k < c; k++) idx[oi + k] = ov + k; oi += c; }
    ov += c; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

// Zelkova: short trunk, wide vase-shaped crown (Jozenji-dori street tree)
export function zelkova(kit, parent, [x, y, z], s = 1, crownColor = 0x5f9e4c) {
  const g = new THREE.Group();
  kit.box(g, [0.6, 4.5, 0.6], 0x7a5c40, [0, 0, 0]);
  const m = kit.mat(crownColor);
  for (const [dx, dy, dz, r] of [[0, 6.6, 0, 3.2], [2.2, 5.6, 0.6, 2.3], [-2.0, 5.8, -0.8, 2.4], [0.4, 5.4, 2.1, 2.1], [-0.6, 5.5, -2.2, 2.0]]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m); c.position.set(dx, dy, dz); c.castShadow = true; c.receiveShadow = true; g.add(c);
  }
  g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g;
}

// City bus (~11 m), faces +x
export function bus(kit, parent, color = 0x2f8f6a) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.6, 2.5], 0xf4f2ec, [0, 0.5, 0]);
  kit.box(g, [11.05, 0.7, 2.55], color, [0, 0.5, 0]);
  kit.box(g, [10.2, 0.9, 2.56], 0x2d3a46, [0, 1.85, 0]);
  for (const x of [3.6, -3.6]) for (const z of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x1d1d1d)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w);
  }
  parent.add(g); return g;
}

// Honeycomb slab cut-away (scaled up): bottom plate, hex ribs, top plate, concrete fill. Returns parts.
export function honeycombSlab(kit, parent, size = 16, thick = 4) {
  const g = new THREE.Group(); parent.add(g);
  const steel = kit.mat(0x9aa4ad, { metalness: 0.3, roughness: 0.5 });
  const bottom = kit.box(g, [size, 0.3, size], 0, [0, 0, 0], { material: steel });
  const ribs = new THREE.Group(); g.add(ribs);
  const R = 1.6, w = Math.sqrt(3) * R, half = size / 2 - 0.4;
  const walls = [];
  for (let row = -6; row <= 6; row++) for (let col = -6; col <= 6; col++) {
    const cx = col * w + (row % 2 ? w / 2 : 0), cz = row * R * 1.5;
    for (let k = 0; k < 6; k++) {
      const a0 = Math.PI / 6 + k * Math.PI / 3, a1 = a0 + Math.PI / 3;
      const x0 = cx + Math.cos(a0) * R, z0 = cz + Math.sin(a0) * R, x1 = cx + Math.cos(a1) * R, z1 = cz + Math.sin(a1) * R;
      if ([x0, x1, z0, z1].some(v => Math.abs(v) > half)) continue;
      const key = [Math.round((x0 + x1) * 50), Math.round((z0 + z1) * 50)].join(',');
      if (walls.includes(key)) continue; walls.push(key);
      const m = kit.box(ribs, [R, thick - 0.6, 0.16], 0, [(x0 + x1) / 2, 0.3, (z0 + z1) / 2], { material: steel });
      m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    }
  }
  const fill = kit.box(g, [size - 0.9, thick - 0.6, size - 0.9], 0, [0, 0.3, 0], { material: kit.mat(0xb9b4aa, { unique: true, transparent: true, opacity: 0.85 }) });
  const top = kit.box(g, [size / 2, 0.3, size], 0, [size / 4, thick - 0.3, 0], { material: steel });   // cut-away: half the lid
  return { group: g, bottom, ribs, fill, top, thick };
}
