// Gateshead Millennium Bridge helpers: follow shots, rod re-aiming, the tilting hoop, ships, Tyne context.
import * as THREE from 'three';

// ---- bridge constants (metres). River runs along Z (sea = +Z), bridge spans X (Gateshead = -X).
export const RW = 52;          // river half-width (quay walls at x = ±RW)
export const QY = 4;           // quay top height above water
export const L = 55;           // pivot half-span (126 m overall with the end housings)
export const PY = 4.6;         // pivot axis height (deck at rest ~5 m above the water)
export const D = 34;           // deck bulge in plan (apex offset toward the sea)
export const H = 48;           // arch rise measured in its own (leaning) plane
export const A0 = 20 * Math.PI / 180;   // arch leans back from vertical at rest
export const deckZ = x => D * (1 - (x / L) ** 2);
export const archS = x => H * (1 - (x / L) ** 2);
// hoop-local points (origin on the pivot axis)
export const deckP = (x, y = 0) => new THREE.Vector3(x, y, deckZ(x));
export const archP = x => { const s = archS(x); return new THREE.Vector3(x, s * Math.cos(A0), -s * Math.sin(A0)); };

// Follow shots: fn(t, u) -> {pos, look}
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

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
}

// box oriented from A to B (length along the segment), width w (horizontal), height h
export function segBox(parent, kit, A, B, w, h, color, opts = {}) {
  const len = A.distanceTo(B);
  const m = kit.box(parent, [w, h, len + (opts.extra ?? 0.25)], color, [0, 0, 0], { center: true, ...opts });
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.clone().sub(A).normalize());
  return m;
}

// The tilting hoop: arch + deck + cables + hubs + ram levers, all in one group that rotates about X.
export function buildHoop(kit, P) {
  const hoop = new THREE.Group(); hoop.position.y = PY;
  const white = kit.mat(0xf4f4f0, { roughness: 0.5, unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  const archSegs = [], deckSegs = [], cables = [], rails = [];
  const N = 40;
  for (let i = 0; i < N; i++) {
    const x0 = -L + (2 * L * i) / N, x1 = -L + (2 * L * (i + 1)) / N, xm = (x0 + x1) / 2;
    const r = 0.85 + 0.9 * Math.abs(xm / L) ** 1.5;
    const a = kit.rod(hoop, archP(x0).toArray(), archP(x1).toArray(), r, 0, { material: white, shadow: true });
    a.userData.k = Math.abs(xm / L); archSegs.push(a);
  }
  // deck: two lanes (outer = footway, slightly higher; inner = cycleway) + edge beams
  const ND = 44;
  for (let i = 0; i < ND; i++) {
    const x0 = -L + (2 * L * i) / ND, x1 = -L + (2 * L * (i + 1)) / ND;
    const A = deckP(x0), B = deckP(x1), t = B.clone().sub(A).normalize(), n = new THREE.Vector3(-t.z, 0, t.x); // n points away from arch side (+z-ish)
    const g = new THREE.Group(); hoop.add(g);
    const off = (v, s, y) => v.clone().addScaledVector(n, s).setY(y);
    deckSegs.push({ g, x: (x0 + x1) / 2 });
    segBox(g, kit, off(A, 1.7, 0.15), off(B, 1.7, 0.15), 3.0, 0.7, 0xe7e3da);       // footway
    segBox(g, kit, off(A, -1.4, -0.05), off(B, -1.4, -0.05), 3.0, 0.7, 0x8f969c);   // cycleway
    segBox(g, kit, off(A, 0, -0.75), off(B, 0, -0.75), 5.2, 0.6, 0xd6d6d0);        // underside box
    for (const s of [3.25, -2.95]) rails.push(kit.rod(g, off(A, s, 1.25).toArray(), off(B, s, 1.25).toArray(), 0.07, 0, { material: white }));
    if (i % 2 === 0) for (const s of [3.25, -2.95]) kit.rod(g, off(A, s, 0.2).toArray(), off(A, s, 1.25).toArray(), 0.06, 0x9aa2a8);
  }
  // 18 suspension cables arch -> deck (arch-side edge)
  for (let i = 0; i < 18; i++) {
    const x = -L + (2 * L * (i + 1)) / 19;
    const A = archP(x), B = deckP(x, 0.3).add(new THREE.Vector3(0, 0, -2.9));
    cables.push(kit.rod(hoop, A.toArray(), B.toArray(), 0.14, 0x3b4248, { shadow: true }));
  }
  // pivot hubs (big discs on the axis) and ram levers
  const hubMat = kit.mat(0xdfe2e4, { unique: true, metalness: 0.3, roughness: 0.45, emissive: 0xff8a2b, emissiveIntensity: 0 });
  const hubs = [], levers = [];
  for (const s of [-1, 1]) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 7, 20), hubMat); hub.rotation.z = Math.PI / 2; hub.position.x = s * (L + 2.5); hub.castShadow = true; hoop.add(hub); hubs.push(hub);
    for (const dx of [1.0, 2.5, 4.0]) {
      const x = s * (L + dx);
      kit.box(hoop, [0.9, 6.5, 1.4], 0xc9ccd0, [x, 0, 0]);
      levers.push({ x, tip: new THREE.Vector3(x, 6.2, 0) });
    }
  }
  // litter traps at both deck ends
  const traps = [];
  for (const s of [-1, 1]) { const x = s * (L - 3); const p = deckP(x); traps.push(kit.box(hoop, [2.0, 0.2, 5.4], 0x464c53, [p.x, 0.55, p.z], { center: true })); }
  return { hoop, white, archSegs, deckSegs, cables, rails, hubs, hubMat, levers, traps };
}

// Tall sailing ship, hull along Z, bow toward -Z. Returns group with .masts and .sails
export function tallShip(kit, parent, hullColor = 0x2f3b4a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [6, 3.2, 26], hullColor, [0, -1, 0]);
  kit.box(g, [6.2, 0.6, 26.2], 0xb8352b, [0, 1.6, 0]);
  kit.box(g, [5.4, 0.3, 25], 0xc9a57a, [0, 2.2, 0]);
  const bow = kit.box(g, [3.2, 2.6, 5], hullColor, [0, -0.6, -14], {}); bow.rotation.y = Math.PI / 4; bow.scale.set(0.75, 1, 0.75);
  kit.rod(g, [0, 2.5, -13], [0, 6, -22], 0.22, 0x5a4636);
  kit.box(g, [5, 2, 5], 0xf2ecdf, [0, 2.2, 9]);
  const masts = [], sails = [];
  [[-7, 20], [0, 23], [7, 19]].forEach(([z, h]) => {
    const m = new THREE.Group(); m.position.set(0, 2.2, z); g.add(m); masts.push(m);
    kit.rod(m, [0, 0, 0], [0, h, 0], 0.28, 0x5a4636);
    for (const [y, w] of [[h * 0.35, 9], [h * 0.62, 7.5], [h * 0.86, 5.5]]) {
      kit.rod(m, [-w / 2 - 0.4, y + 1.6, 0], [w / 2 + 0.4, y + 1.6, 0], 0.14, 0x5a4636);
      const s = kit.box(m, [w, h * 0.22, 0.25], 0xfbf7ee, [0, y - h * 0.11 + 0.4, 0.3], {}); sails.push(s);
    }
    const flag = kit.box(m, [0.1, 1.0, 2.0], 0xe8402f, [0, h + 0.2, 1.0]); sails.push(flag); flag.userData.flag = true;
    kit.rod(g, [0, 2.4, z - 6.5], [0, 2.2 + h, z], 0.05, 0x333333);
    kit.rod(g, [2.9, 2.4, z], [0, 2.2 + h * 0.9, z], 0.05, 0x333333);
    kit.rod(g, [-2.9, 2.4, z], [0, 2.2 + h * 0.9, z], 0.05, 0x333333);
  });
  g.userData.masts = masts; g.userData.sails = sails;
  return g;
}

// River cruiser / passenger boat
export function cruiser(kit, parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [7, 2.6, 30], 0x24364a, [0, -1.2, 0]);
  kit.box(g, [6.6, 2.6, 24], color, [0, 1.4, 1]);
  kit.box(g, [6.8, 0.9, 24.2], 0x5a7f9c, [0, 2.3, 1]);
  kit.box(g, [5.6, 2.4, 14], color, [0, 4, 3]);
  kit.box(g, [5.8, 0.8, 14.2], 0x5a7f9c, [0, 4.9, 3]);
  kit.box(g, [3.4, 2, 4], 0xe8402f, [0, 6.4, 6]);
  kit.box(g, [3.6, 0.6, 4.2], 0x222222, [0, 8.2, 6]);
  return g;
}

// small motor boat (hull along Z)
export function motorBoat(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3, 1.4, 9], color, [0, -0.7, 0]);
  kit.box(g, [2.4, 1.3, 3], 0xf4f4f4, [0, 0.6, 0.8]);
  const wake = kit.box(g, [2.6, 0.05, 12], 0xe8f4fa, [0, -0.05, 10]); wake.castShadow = false;
  return g;
}

// Tyne Bridge: green through-arch with lattice ribs, granite towers, deck at ~26 m
export function tyneBridge(kit, parent, z0) {
  const g = new THREE.Group(); g.position.z = z0; parent.add(g);
  const green = kit.mat(0x4f7f5c, { roughness: 0.7 }), stone = 0xcdbb9a;
  const SP = 81, RISE = 56, DY = 26;
  const ay = (x, off = 0) => QY + (RISE - off) * (1 - (x / SP) ** 2);
  for (const zs of [-6, 6]) {
    const N = 24;
    for (let i = 0; i < N; i++) {
      const x0 = -SP + (2 * SP * i) / N, x1 = -SP + (2 * SP * (i + 1)) / N;
      kit.rod(g, [x0, ay(x0), zs], [x1, ay(x1), zs], 0.9, 0, { material: green });
      kit.rod(g, [x0, ay(x0, 6), zs], [x1, ay(x1, 6), zs], 0.7, 0, { material: green });
      kit.rod(g, [x0, ay(x0, 6), zs], [x1, ay(x1), zs], 0.35, 0, { material: green });
      if (i % 2 === 0) { const yh = Math.min(ay(x0, 6), 200); if (yh > DY + 1) kit.rod(g, [x0, DY, zs], [x0, yh, zs], 0.22, 0, { material: green }); }
    }
    for (let x = -SP + 13; x <= SP - 13; x += 13) kit.rod(g, [x, ay(x, 6), -6], [x, ay(x, 6), 6], 0.35, 0, { material: green });
  }
  kit.box(g, [300, 2.2, 16], 0x6b8f72, [0, DY - 1.4, 0]);
  kit.box(g, [300, 1.1, 16.4], 0x3f6a4b, [0, DY + 0.6, 0]);
  for (const s of [-1, 1]) {
    kit.box(g, [12, DY + 22 - QY, 20], stone, [s * (SP + 7), QY, 0]);
    kit.box(g, [13, 2, 21], 0xa8977a, [s * (SP + 7), DY + 16, 0]);
    for (let x = SP + 20; x < 150; x += 22) kit.box(g, [4, DY - QY, 12], 0xb5a889, [s * x, QY, 0]);
  }
  // cars on the deck
  const cars = [];
  for (let n = 0; n < 8; n++) cars.push({ c: kit.car(g, [0, DY + 1.1, n % 2 ? 3 : -3], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff][n % 4], n % 2 ? 0 : Math.PI), x0: n * 37, v: n % 2 ? 12 : -12 });
  g.userData.cars = cars;
  return g;
}

// BALTIC flour mill: tall brick box with pale corner piers
export function baltic(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, QY, z); parent.add(g);
  kit.box(g, [26, 42, 38], 0xa65a3c, [0, 0, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(g, [3.6, 44, 3.6], 0xe1d5bd, [sx * 12, 0, sz * 18]);
  for (let y = 4; y < 40; y += 6) kit.box(g, [26.4, 0.8, 30], 0x8a4630, [0, y, 0]);
  kit.box(g, [24, 4, 30], 0x9fc0d6, [0, 42, 0], { roughness: 0.3 });
  kit.box(g, [1, 6, 22], 0xf2ecdf, [13.3, 33, 0]);           // the BALTIC sign band on the river face
  return g;
}

// Sage-like glass shells
export function sage(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, QY, z); parent.add(g);
  const m = kit.mat(0xc9dbe6, { roughness: 0.25, metalness: 0.35 });
  [[0, 0, 26, 20, 22], [8, -22, 22, 17, 18], [-4, 22, 20, 15, 17]].forEach(([dx, dz, rx, ry, rz]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m);
    s.scale.set(rx * 0.6, ry, rz); s.position.set(dx, 0, dz); s.castShadow = s.receiveShadow = true; g.add(s);
  });
  return g;
}

// simple cyclist: rider + two wheels, facing +X
export function cyclist(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const wm = kit.mat(0x222222);
  for (const dx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 14), wm); w.position.set(dx, 0.35, 0); g.add(w); }
  kit.rod(g, [-0.55, 0.35, 0], [0.4, 0.9, 0], 0.05, 0xe8402f);
  kit.rod(g, [0.55, 0.35, 0], [0.3, 1.0, 0], 0.05, 0xe8402f);
  const p = kit.person(g, [-0.1, 0.55, 0], 0.85); p.rotation.z = -0.35;
  return g;
}

// Floating sheerleg crane (barge + A-frame boom). Boom tip is at local (0, tipY, tipZ).
export function floatingCrane(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [44, 6, 60], 0x3d4650, [0, -3, 0]);
  kit.box(g, [44.4, 1, 60.4], 0xf2b632, [0, 2.5, 0]);
  kit.box(g, [16, 10, 12], 0xf4f2ec, [0, 3, 22]);
  kit.box(g, [14, 3, 10], 0x2d3a46, [0, 13, 22]);
  const Y = 0xf2b632, tip = new THREE.Vector3(0, 92, -38);
  for (const s of [-1, 1]) {
    kit.rod(g, [s * 14, 3, -24], tip.toArray(), 1.4, Y, { shadow: true });
    kit.rod(g, [s * 14, 3, 18], tip.toArray(), 0.5, 0x555b61);
    for (let k = 1; k < 6; k++) { const a = new THREE.Vector3(s * 14, 3, -24).lerp(tip, k / 6), b = new THREE.Vector3(-s * 14, 3, -24).lerp(tip, (k + 0.5) / 6); kit.rod(g, a.toArray(), b.toArray(), 0.35, Y); }
  }
  g.userData.tip = tip;
  return g;
}
