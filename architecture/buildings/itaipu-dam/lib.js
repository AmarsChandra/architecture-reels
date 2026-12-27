// Itaipu helpers: world constants, instanced boxes, extruded profiles, props (trucks, excavators, bus, Eiffel parts).
import * as THREE from 'three';

// 1 unit ≈ 2 m. The Paraná flows along +X (downstream). Dam axis at x = 0 (upstream face), crest at y = H.
export const H = 98;                    // 196 m
export const PLAT = 40;                 // plateau (bank) height
export const RW = 7;                    // river surface
export const RZ = 85;                   // river half-width (valley walls at |z| = 85)
export const CELL = 15;                 // ground grid cell
export const LAKE = 88;                 // full reservoir level
export const NB = 20, BW = 8.4;         // 20 hollow blocks across the riverbed (z = -84..84)
export const TOE = 72;                  // dam base length (downstream toe x)
export const SPZ = [-160, -100];        // spillway strip (z)
export const CHZ = [100, 175];          // diversion channel (z)
export const CHX = [-255, 255];         // diversion channel (x)
export const rampY = x => 86 - (x - 6) * (79 / 294);   // spillway chute surface, x in [6, 300]
export const pierZ = g => -159.5 + g * 4.15;              // 15 piers
export const gateZ = g => pierZ(g) + 2.075;               // 14 gates

export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    m.setColorAt(i, col.set(o.c ?? 0xffffff));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// polygon in (x, y) extruded along +z by depth, starting at z0
export function prism(parent, pts, depth, material, z0 = 0) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
  const m = new THREE.Mesh(geo, material); m.position.z = z0; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// gravity profile of the main dam
export const DAM_PROFILE = [[0, 0], [TOE, 0], [8, H], [0, H]];
// embankment cross-section, base at y = 0 (placed at PLAT)
export const EMB_PROFILE = [[-56, 0], [64, 0], [10, H - PLAT], [-2, H - PLAT]];

export function dumpTruck(parent, kit, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [5.2, 1.0, 2.4], 0x3a3f47, [0, 0.7, 0]);
  kit.box(g, [1.5, 1.6, 2.3], color, [1.9, 1.5, 0]);
  kit.box(g, [0.3, 0.7, 2.0], 0x2d3a46, [2.66, 2.1, 0]);
  const bed = kit.box(g, [3.4, 1.4, 2.5], color, [-0.7, 1.6, 0]);
  const load = kit.box(g, [3.0, 0.8, 2.1], 0xa0543a, [-0.7, 2.9, 0]);
  for (const [dx, dz] of [[1.8, 1.2], [-0.4, 1.2], [-1.8, 1.2], [1.8, -1.2], [-0.4, -1.2], [-1.8, -1.2]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.75, dz); w.castShadow = true; g.add(w);
  }
  g.userData.load = load; g.userData.bed = bed;
  return g;
}

export function excavator(parent, kit) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [5, 1, 3.4], 0x3a3f47, [0, 0, 0]);
  const top = new THREE.Group(); top.position.y = 1; g.add(top);
  kit.box(top, [3.6, 1.8, 3], 0xf2b632, [-0.4, 0, 0]);
  kit.box(top, [1.4, 1.4, 1.3], 0x2d3a46, [0.9, 1.8, 0.7]);
  const boom = new THREE.Group(); boom.position.set(1.2, 1.4, -0.5); top.add(boom);
  kit.box(boom, [6, 0.7, 0.7], 0xf2b632, [3, 0, 0], { center: true });
  const stick = new THREE.Group(); stick.position.set(6, 0, 0); boom.add(stick);
  kit.box(stick, [0.6, 5, 0.6], 0xe0a020, [0, -2.5, 0], { center: true });
  kit.box(stick, [1.4, 1.0, 1.4], 0x555b61, [0.3, -5.2, 0], { center: true });
  g.userData = { top, boom, stick };
  return g;
}

// double-decker bus ≈ 11 m × 4.4 m × 2.5 m (in units: 5.5 × 2.2 × 1.25)
export function bus(parent, kit) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [5.5, 2.0, 1.25], 0xd8302b, [0, 0.25, 0]);
  for (const y of [0.85, 1.75]) kit.box(g, [5.2, 0.42, 1.28], 0x2d3a46, [0, y, 0]);
  kit.box(g, [5.52, 0.12, 1.27], 0xf4f1ea, [0, 1.38, 0]);
  for (const [dx, dz] of [[1.8, 0.6], [-1.6, 0.6], [1.8, -0.6], [-1.6, -0.6]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w);
  }
  return g;
}
