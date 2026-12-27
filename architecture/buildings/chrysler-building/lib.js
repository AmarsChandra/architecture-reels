// Chrysler Building helpers: follow-camera shots, instanced boxes, yellow cab, 1929-style sedan, eagle + radiator-cap ornaments.
import * as THREE from 'three';

// Adds shots with fn(t, u) -> {pos, look} (punch FOV still applies). (copied from one-vanderbilt/lib.js)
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY} (copied from one-vanderbilt/lib.js)
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Yellow cab (kit.car + roof sign + checker stripe)
export function cab(kit, parent, color = 0xf5c518) {
  const g = kit.car(parent, [0, 0, 0], color);
  kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 1.62, 0]);
  kit.box(g, [4.22, 0.18, 1.82], 0x222222, [0, 0.7, 0]);
  return g;
}

// A 1929-style sedan facing +x: tall cabin, separate fenders, running boards, chrome grille.
export function oldCar(kit, parent, color = 0x1f3a5a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.6, 0.7, 1.6], color, [0, 0.55, 0]);
  kit.box(g, [2.4, 1.2, 1.55], color, [-0.6, 1.25, 0]);
  kit.box(g, [2.45, 0.6, 1.58], 0x2a3440, [-0.6, 1.55, 0], { roughness: 0.3 });
  kit.box(g, [0.25, 0.9, 1.0], 0xdfe5ea, [2.35, 0.55, 0], { roughness: 0.3, metalness: 0.4 });
  kit.box(g, [3.6, 0.12, 2.1], 0x222222, [0, 0.42, 0]);
  for (const [dx, dz] of [[1.5, 0.85], [-1.5, 0.85], [1.5, -0.85], [-1.5, -0.85]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12), kit.mat(0x1b1b1b));
    w.rotation.x = Math.PI / 2; w.position.set(dx, 0.45, dz); w.castShadow = true; g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.27, 10), kit.mat(0xe8e8e8));
    hub.rotation.x = Math.PI / 2; hub.position.set(dx, 0.45, dz); g.add(hub);
  }
  for (const dz of [0.5, -0.5]) kit.box(g, [0.1, 0.25, 0.25], 0xfff2b0, [2.45, 0.95, dz], { emissive: 0xfff2b0, emissiveIntensity: 0.6 });
  return g;
}

// Eagle-head gargoyle pointing along local +x. Returns group (origin at the wall).
export function eagle(kit, parent, material) {
  const g = new THREE.Group(); parent.add(g);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 1.3), material); neck.position.set(2.1, 0, 0); neck.castShadow = true; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), material); head.scale.set(1.35, 1, 0.9); head.position.set(4.5, 0.55, 0); head.castShadow = true; g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 6), material); beak.rotation.z = -Math.PI / 2 - 0.35; beak.position.set(6.0, 0.2, 0); beak.castShadow = true; g.add(beak);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0x1d232b)); e.position.set(5.0, 0.95, 0.75 * s); g.add(e); }
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 0.9), material); f.position.set(3.0, 0.9, 0.55 * s); f.rotation.x = 0.4 * s; g.add(f); }   // feather crest
  return g;
}

// Winged radiator cap ornament (stylised), base at origin, wings across local z.
export function radiatorCap(kit, parent, material) {
  const g = new THREE.Group(); parent.add(g);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.4, 12), material); cap.position.y = 0.7; cap.castShadow = true; g.add(cap);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), material); dome.position.y = 1.4; g.add(dome);
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 3.2), material); w.position.set(0, 2.0, 1.9 * s); w.rotation.x = -0.45 * s; w.castShadow = true; g.add(w);
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 2.2), material); w2.position.set(0, 2.7, 1.5 * s); w2.rotation.x = -0.7 * s; g.add(w2);
  }
  return g;
}
