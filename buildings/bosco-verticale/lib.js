// Bosco Verticale helpers: follow-camera shots (copied from turning-torso/lib.js), small birds,
// abseiling gardener, wind-machine fan, palm tree, Milan tram.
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

// Small songbird (~0.5 m at scale 1), faces +x. .flap(t)
export function bird(kit, parent, color, scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(color)); body.scale.set(1.4, 0.95, 0.95); body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), kit.mat(color)); head.position.set(0.36, 0.16, 0); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), kit.mat(0xf2b632)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.56, 0.15, 0); g.add(beak);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), kit.mat(0x111111)); e.position.set(0.47, 0.22, 0.11 * s); g.add(e); }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.22), kit.mat(color)); tail.position.set(-0.45, 0.05, 0); tail.rotation.z = 0.3; g.add(tail);
  const wings = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 0.12, 0.18 * s);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.5), kit.mat(0x2b2f33)); w.position.z = 0.24 * s; piv.add(w);
    piv.userData.side = s; wings.push(piv); g.add(piv);
  }
  g.scale.setScalar(scale); parent.add(g);
  g.userData.flap = (t, ph = 0) => wings.forEach(w => (w.rotation.x = Math.sin(t * 30 + ph) * 0.9 * w.userData.side));
  return g;
}

// Arborist on a rope: mannequin, orange helmet, harness, arm with clippers. Faces +z (out of the facade).
export function gardener(kit, parent) {
  const g = new THREE.Group();
  const p = kit.person(g, [0, 0, 0], 1.25);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xff6b3d)); helm.position.y = 1.95; g.add(helm);
  kit.box(g, [0.62, 0.22, 0.62], 0xf2c14e, [0, 0.9, 0]);                 // harness
  const arm = new THREE.Group(); arm.position.set(0.32, 1.55, 0.1); g.add(arm);
  kit.box(arm, [0.16, 0.16, 0.9], 0x161616, [0, -0.08, 0.45]);
  kit.box(arm, [0.12, 0.3, 0.4], 0xe8402f, [0, -0.15, 0.95]);             // clippers
  const legs = kit.box(g, [0.5, 0.18, 0.7], 0x161616, [0, 0.2, 0.25]);   // sitting-in-harness legs
  parent.add(g); g.userData.arm = arm; return g;
}

// Wind-machine fan: ring + 4 blades. Returns {group, rotor}
export function fan(kit, parent, r = 2.6) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 8, 28), kit.mat(0x3a3f47)); g.add(ring);
  const back = new THREE.Mesh(new THREE.CircleGeometry(r, 24), kit.mat(0x22262b)); back.position.z = -0.3; g.add(back);
  const rotor = new THREE.Group(); g.add(rotor);
  for (let k = 0; k < 4; k++) { const b = kit.box(rotor, [0.7, r * 0.95, 0.12], 0xd9d4cb, [0, 0, 0], { center: true }); b.geometry.translate(0, r * 0.47, 0); b.rotation.z = k * Math.PI / 2; b.rotation.y = 0.35; }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(0xf2b632)); rotor.add(hub);
  parent.add(g); return { group: g, rotor };
}

// Palm tree (Florida): curved trunk + fronds
export function palm(kit, parent, [x, z], h = 9, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, h, 6), kit.mat(0xa58a63)); tr.position.y = h / 2; tr.rotation.z = 0.08 * Math.sin(seed); tr.castShadow = true; g.add(tr);
  const top = new THREE.Group(); top.position.y = h; g.add(top);
  for (let k = 0; k < 7; k++) {
    const f = kit.box(top, [3.4, 0.08, 0.8], 0x4f9a48, [0, 0, 0], { center: true }); f.geometry.translate(1.6, 0, 0);
    f.rotation.y = k * Math.PI * 2 / 7 + seed; f.rotation.z = -0.45;
  }
  g.userData.top = top; return g;
}

// Milan tram (orange "Ventotto"-style), ~14 m, faces +x
export function tram(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [14, 2.6, 2.4], 0xf29a2e, [0, 0.5, 0]);
  kit.box(g, [14.05, 0.9, 2.45], 0xf4efe2, [0, 1.6, 0]);
  for (let x = -6; x <= 6; x += 1.6) kit.box(g, [1.2, 0.75, 2.5], 0x2d3a46, [x, 1.68, 0]);
  kit.box(g, [13.6, 0.25, 2.0], 0x5a6470, [0, 3.1, 0]);
  kit.rod(g, [2, 3.3, 0], [3.5, 5.2, 0], 0.05, 0x333333);
  parent.add(g); return g;
}
