// Atlantis The Royal helpers: the Palm Jumeirah context (instanced so it stays cheap to render).
import * as THREE from 'three';

export const SAND = 0xecd8a6, SAND2 = 0xe2cb93;
export const PC = new THREE.Vector3(0, 0, -600);   // centre of the crescent / crown of the palm
export const RC = 600;                               // crescent centre-line radius (apex at z = 0)

// instanced helper: list of {p:[x,y,z], s:[sx,sy,sz], r:rotY}
function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

export function palmIsland(scene, kit, rng) {
  const r = rng(971), g = new THREE.Group(); scene.add(g);
  const sandMat = kit.mat(SAND), sand2 = kit.mat(SAND2);
  // crescent breakwater (flat ring segment)
  const span = 2.9;
  const ring = new THREE.Mesh(new THREE.RingGeometry(RC - 52, RC + 52, 160, 1, -Math.PI / 2 - span / 2, span), sandMat);
  ring.rotation.x = -Math.PI / 2; ring.position.set(PC.x, -0.05, PC.z); ring.receiveShadow = true; g.add(ring);
  const road = new THREE.Mesh(new THREE.RingGeometry(RC - 16, RC - 9, 160, 1, -Math.PI / 2 - span / 2, span), kit.mat(0x9a9893));
  road.rotation.x = -Math.PI / 2; road.position.set(PC.x, 0.05, PC.z); road.receiveShadow = true; g.add(road);
  // trunk + fronds
  const trunk = kit.box(g, [70, 0.6, 1300], SAND, [0, -0.4, -980]);
  const fronds = [];
  for (let i = 0; i < 8; i++) for (const side of [1, -1]) {
    const zi = -980 + i * 90, a = THREE.MathUtils.degToRad(15 + (60 * i) / 7);
    const dz = zi - PC.z, sa = Math.sin(a), R = 440;
    const t = (-(2 * sa * dz) + Math.sqrt(4 * sa * sa * dz * dz - 4 * (dz * dz - R * R))) / 2;
    const dir = new THREE.Vector3(side * Math.cos(a), 0, sa), base = new THREE.Vector3(side * 20, 0, zi);
    const f = new THREE.Mesh(new THREE.BoxGeometry(t, 0.6, 30), sandMat); f.receiveShadow = true;
    f.position.copy(base.clone().addScaledVector(dir, t / 2)).setY(-0.4); f.rotation.y = -Math.atan2(dir.z, dir.x); g.add(f);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.6, 16), sandMat); cap.position.copy(base.clone().addScaledVector(dir, t)).setY(-0.4); g.add(cap);
    fronds.push({ base, dir, len: t, side, i });
  }
  // villas, pools and trees along both shores of every frond
  const villas = [], roofs = [], pools = [], trees = [], trunks = [];
  for (const f of fronds) {
    const perp = new THREE.Vector3(-f.dir.z, 0, f.dir.x), rot = -Math.atan2(f.dir.z, f.dir.x);
    for (let s = 30; s < f.len - 8; s += 17) for (const o of [-1, 1]) {
      const c = f.base.clone().addScaledVector(f.dir, s + (r() - 0.5) * 3).addScaledVector(perp, o * 7);
      const h = 4.5 + r() * 3;
      villas.push({ p: [c.x, h / 2, c.z], s: [9 + r() * 3, h, 7], r: rot });
      roofs.push({ p: [c.x, h + 0.25, c.z], s: [6, 0.5, 4.5], r: rot });
      const pc = c.clone().addScaledVector(perp, o * 6);
      pools.push({ p: [pc.x, 0.05, pc.z], s: [5, 0.3, 2.6], r: rot });
      const tc = c.clone().addScaledVector(f.dir, 8).addScaledVector(perp, o * 4);
      trees.push({ p: [tc.x, 4.6, tc.z], s: [1, 1.15, 1].map(v => v * (0.8 + r() * 0.5)), r: r() * 6 });
      trunks.push({ p: [tc.x, 1.6, tc.z] });
    }
  }
  // crescent: trees on both edges, low hotels on the outer arms
  for (let a = -span / 2 + 0.02; a < span / 2; a += 0.012) for (const rr of [RC - 40, RC + 34]) {
    if (Math.abs(a) < 0.36 && rr > RC) continue;            // keep the beach in front of our site clear
    const x = PC.x + Math.sin(a) * rr, z = PC.z + Math.cos(a) * rr;
    trees.push({ p: [x, 4.6, z], s: [1, 1.1, 1], r: r() * 6 }); trunks.push({ p: [x, 1.6, z] });
  }
  for (let a = -1.4; a < 1.4; a += 0.085) {
    if (Math.abs(a) < 0.72) continue;
    const x = PC.x + Math.sin(a) * (RC + 6), z = PC.z + Math.cos(a) * (RC + 6), h = 14 + r() * 26;
    villas.push({ p: [x, h / 2, z], s: [34 + r() * 20, h, 22], r: a });
  }
  inst(g, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xf4efe6), villas);
  inst(g, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xc9734f), roofs);
  inst(g, new THREE.BoxGeometry(1, 1, 1), kit.mat(0x3fc4e0, { roughness: 0.3 }), pools, false);
  inst(g, new THREE.IcosahedronGeometry(2.6, 0), kit.mat(0x6faa55), trees);
  inst(g, new THREE.CylinderGeometry(0.3, 0.4, 3.2, 6), kit.mat(0x8a6a4a), trunks);
  // trunk apartments, mainland
  kit.city(g, [-32, -1560, 32, -360], { seed: 21, minH: 10, maxH: 55, cell: 16, fill: 0.85 });
  kit.box(g, [5000, 0.6, 1500], SAND2, [0, -0.4, -2350]);
  kit.city(g, [-1200, -2100, 1200, -1650], { seed: 5, minH: 15, maxH: 160, cell: 40, fill: 0.7 });
  return { group: g, fronds };
}

// Atlantis The Palm next door: two towers and the big arch
export function atlantisPalm(scene, kit, [x, z], rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
  const c = 0xefc2a6, d = 0xd99b7c;
  kit.box(g, [150, 14, 50], d, [0, 0, 0]);
  for (const s of [-1, 1]) { kit.box(g, [34, 82, 30], c, [s * 34, 0, 0]); kit.box(g, [20, 10, 24], d, [s * 34, 82, 0]); }
  kit.box(g, [102, 18, 26], c, [0, 64, 0]);
  kit.box(g, [30, 14, 20], d, [0, 82, 0]);
  return g;
}

// beach umbrella
export function umbrella(parent, kit, [x, z], color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [0.15, 2.4, 0.15], 0xffffff, [0, 0, 0]);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.8, 8), kit.mat(color)); top.position.y = 2.6; top.castShadow = true; g.add(top);
  kit.box(g, [0.8, 0.25, 1.9], 0xffffff, [1.2, 0.2, 0]);
  return g;
}
