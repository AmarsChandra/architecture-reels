// Vessel helpers: follow-camera shots, instanced boxes, yellow cab, commuter train (copied from one-vanderbilt/lib.js),
// plus a sawtooth stair geometry and a "flight" builder (steps + two copper cheek walls) used for the lattice.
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

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Yellow cab (kit.car + roof sign)
export function cab(kit, parent, color = 0xf5c518) {
  const g = kit.car(parent, [0, 0, 0], color);
  kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 1.62, 0]);
  if (color === 0xf5c518) kit.box(g, [4.22, 0.18, 1.82], 0x222222, [0, 0.7, 0]);
  return g;
}

// A train of n cars along local +x, origin at the front.
export function train(kit, parent, n, { L = 14, color = 0xc9ced4, stripe = 0x2e9b4f, h = 3.6, w = 3 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  for (let i = 0; i < n; i++) {
    const x = -i * (L + 0.8) - L / 2;
    kit.box(g, [L, h, w], color, [x, 0.5, 0], { roughness: 0.4, metalness: 0.3 });
    kit.box(g, [L - 1.2, 1.0, w + 0.06], 0x2a3440, [x, 0.5 + h * 0.52, 0], { roughness: 0.2 });
    kit.box(g, [L + 0.02, 0.35, w + 0.08], stripe, [x, 0.5 + h * 0.25, 0]);
  }
  kit.box(g, [0.3, 1.0, 1.6], 0xfff2b0, [0.05, 0.5 + h * 0.5, 0], { emissive: 0xfff2b0, emissiveIntensity: 1.2 });
  g.userData.len = n * (L + 0.8);
  return g;
}

// Unit stair: run x 0..1, rise y 0..1, width z -0.5..0.5, n steps, slab thickness th (in rise units) under the nosing line.
export function stairGeo(n = 10, th = 0.14) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  for (let i = 0; i < n; i++) { sh.lineTo(i / n, (i + 1) / n); sh.lineTo((i + 1) / n, (i + 1) / n); }
  sh.lineTo(1, 1 - th - 1 / n); sh.lineTo(0, -th - 1 / n); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g;
}
// Unit cheek wall (parapet) that runs along the stair, from below the slab to `top` above the nosing line.
export function cheekGeo(top = 0.32, bot = 0.22) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -bot); sh.lineTo(1, 1 - bot); sh.lineTo(1, 1 + top); sh.lineTo(0, top); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g;
}

// A flight of stairs from A (bottom) to B (top), both THREE.Vector3. Returns a Group (origin at A, +x toward B).
export function flight(THREE_, parent, A, B, { width = 1.8, stepGeo, cheek, stepMat, cheekMat, cheeks = true }) {
  const g = new THREE_.Group(); parent.add(g);
  const dx = B.x - A.x, dz = B.z - A.z, run = Math.hypot(dx, dz), rise = B.y - A.y;
  g.position.copy(A); g.rotation.y = -Math.atan2(dz, dx);
  const s = new THREE_.Mesh(stepGeo, stepMat); s.scale.set(run, rise, width); s.castShadow = s.receiveShadow = true; g.add(s);
  if (cheeks) for (const side of [-1, 1]) {
    const c = new THREE_.Mesh(cheek, cheekMat); c.scale.set(run, rise, 0.18); c.position.z = side * (width / 2 + 0.09); c.castShadow = true; c.receiveShadow = true; g.add(c);
  }
  g.userData = { A: A.clone(), B: B.clone(), run, rise };
  return g;
}
