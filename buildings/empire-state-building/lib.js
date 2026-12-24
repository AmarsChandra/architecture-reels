// Empire State Building helpers: follow-camera shots, instanced boxes, cars, truck, airship, wall clock.
import * as THREE from 'three';

// Adds shots with fn(t, u) -> {pos, look} (punch FOV still applies). (copied from chrysler-building/lib.js)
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY} (copied from chrysler-building/lib.js)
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

// A 1930-style sedan facing +x (copied from chrysler-building/lib.js)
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
  }
  return g;
}

// Flatbed truck facing +x, optional load of steel beams
export function truck(kit, parent, color = 0x7a2a2a, load = true) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 2.2, 2.3], color, [3.2, 0.6, 0]);
  kit.box(g, [0.1, 0.8, 2.0], 0x2a3440, [4.42, 1.8, 0], { roughness: 0.3 });
  kit.box(g, [7.0, 0.4, 2.4], 0x3a3a3a, [-1.4, 0.8, 0]);
  if (load) for (let k = 0; k < 6; k++) kit.box(g, [6.6, 0.45, 0.45], 0x9a4b32, [-1.4, 1.2 + Math.floor(k / 3) * 0.48, -0.6 + (k % 3) * 0.6]);
  for (const [dx, dz] of [[3.2, 1.1], [3.2, -1.1], [-2.8, 1.1], [-2.8, -1.1], [-0.6, 1.1], [-0.6, -1.1]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 12), kit.mat(0x1b1b1b));
    w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); w.castShadow = true; g.add(w);
  }
  return g;
}

// Rigid airship along local +x, ~L long. Returns group (origin at centre).
export function airship(kit, parent, L = 40) {
  const g = new THREE.Group(); parent.add(g);
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), kit.mat(0xd8dde2, { roughness: 0.45, metalness: 0.3 }));
  hull.scale.set(L / 2, L / 9, L / 9); hull.castShadow = true; g.add(hull);
  for (let k = -3; k <= 3; k++) {         // hull rings
    const r = (L / 9) * Math.sqrt(Math.max(0.02, 1 - Math.pow(k / 3.6, 2))) + 0.05;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 6, 24), kit.mat(0x9aa3ad));
    ring.rotation.y = Math.PI / 2; ring.position.x = k * L / 8; g.add(ring);
  }
  for (const [ry, rx] of [[0, 0], [0, Math.PI / 2]]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(L / 7, L / 4.2, 0.3), kit.mat(0xb6202a));
    fin.position.x = -L / 2 + L / 12; fin.rotation.x = rx; fin.castShadow = true; g.add(fin);
  }
  const gon = new THREE.Mesh(new THREE.BoxGeometry(L / 6, L / 30 + 0.8, 1.6), kit.mat(0x5a6470)); gon.position.set(L / 10, -L / 9 - 0.5, 0); g.add(gon);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), kit.mat(0xb6202a)); nose.position.x = L / 2 - 0.2; g.add(nose);
  return g;
}

// Wall clock facing +z: returns {group, set(hours)}
export function clock(kit, parent, r = 3) {
  const g = new THREE.Group(); parent.add(g);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 32), kit.mat(0xfaf6ec)); face.rotation.x = Math.PI / 2; g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.3, 8, 32), kit.mat(0x2b2f36)); g.add(rim);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; kit.box(g, [0.25, 0.6, 0.1], 0x2b2f36, [Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82 - 0.3, 0.25]).rotation.z = -a; }
  const mk = (len, w, c) => { const p = new THREE.Group(); p.position.z = 0.35; g.add(p); kit.box(p, [w, len, 0.1], c, [0, 0, 0]); return p; };
  const hr = mk(r * 0.5, 0.35, 0x2b2f36), mn = mk(r * 0.78, 0.22, 0xd9412b);
  return { group: g, set(h) { hr.rotation.z = -h / 12 * Math.PI * 2; mn.rotation.z = -h * Math.PI * 2; } };
}
