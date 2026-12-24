// Sky Pool helpers: towers, acrylic pool, mobile crane, trailer truck, ship, mesas. 1 unit = 1 m.
import * as THREE from 'three';

export const POOL = { y: 36.3, z: 2, span: 15, W: 5, H: 3.2, floor: 0.36, wall: 0.18, gapX: 7.5 };
export const ROOF = 35;

// cuboid "rod" (unit length along +y) re-aimed every frame
const boxRodGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export function beam(parent, w, color, kit, opts = {}) {
  const m = new THREE.Mesh(boxRodGeo, opts.material || kit.mat(color, opts)); m.castShadow = true;
  m.userData.w = w; m.scale.set(w, 1, w); parent.add(m); return m;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export function setRod(m, a, b) {
  _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), len = Math.max(1e-3, d.length());
  m.position.copy(_a); m.quaternion.setFromUnitVectors(_up, d.normalize()); m.scale.y = len;
}

function inst(parent, geo, material, list) {
  const im = new THREE.InstancedMesh(geo, material, list.length), M = new THREE.Matrix4();
  list.forEach((p, i) => { M.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, M); });
  im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}

// Residential block with glass, cream spandrels, fins and balconies. Group origin at the base centre.
export function tower(kit, parent, { cx, w = 22, d = 20, h = ROOF, setH = 12, innerSign = 1 }) {
  const g = new THREE.Group(); g.position.set(cx, 0, 0); parent.add(g);
  const cream = kit.mat(0xeadfca), glass = kit.mat(0x6f93ad, { roughness: 0.25, metalness: 0.2 });
  const vol = (x0, x1, z0, z1, y0, y1) => {
    const W = x1 - x0, D = z1 - z0, cxx = (x0 + x1) / 2, czz = (z0 + z1) / 2;
    kit.box(g, [W - 0.8, y1 - y0, D - 0.8], 0, [cxx, y0, czz], { material: glass });
    for (let y = y0 + 3.2; y <= y1 + 0.01; y += 3.2) kit.box(g, [W, 0.55, D], 0, [cxx, y - 0.55, czz], { material: cream });
    const fins = [];
    for (let x = x0 + 1.4; x < x1 - 0.5; x += 2.75) { fins.push([x, (y0 + y1) / 2, z1 - 0.15]); fins.push([x, (y0 + y1) / 2, z0 + 0.15]); }
    for (let z = z0 + 1.4; z < z1 - 0.5; z += 2.75) { fins.push([x0 + 0.15, (y0 + y1) / 2, z]); fins.push([x1 - 0.15, (y0 + y1) / 2, z]); }
    inst(g, new THREE.BoxGeometry(0.32, y1 - y0, 0.32), cream, fins);
    kit.box(g, [W + 0.3, 0.7, D + 0.3], 0, [cxx, y1 - 0.1, czz], { material: cream });   // roof edge
  };
  vol(-w / 2, w / 2, -d / 2, d / 2, 0, h);
  vol(-w / 2 + 1, w / 2 - 1, -d / 2, -1.5, h, h + setH);
  // balconies on the south (+z) face
  const bal = [], rail = [];
  for (let y = 3.2; y < h - 1; y += 3.2) for (let x = -w / 2 + 3; x < w / 2 - 2; x += 5.5) { bal.push([x, y + 0.05, d / 2 + 0.7]); rail.push([x, y + 0.65, d / 2 + 1.38]); }
  inst(g, new THREE.BoxGeometry(3.6, 0.22, 1.4), cream, bal);
  inst(g, new THREE.BoxGeometry(3.6, 1.0, 0.06), kit.mat(0xbfe1ee, { transparent: true, opacity: 0.55, roughness: 0.1 }), rail);
  // lobby canopy
  kit.box(g, [w * 0.6, 0.4, 3], 0x3a3f47, [0, 4.2, d / 2 + 1.4]);
  // roof terrace bits (away from the pool end)
  const far = -innerSign;
  for (let k = 0; k < 3; k++) {
    const lx = far * (4 + k * 2.4);
    kit.box(g, [1.8, 0.35, 0.8], 0xffffff, [lx, h + 0.6, 7]);
    kit.box(g, [0.5, 0.6, 0.8], 0xffffff, [lx + 0.7, h + 0.6, 7]);
  }
  for (const z of [-0.5, 8.6]) kit.box(g, [2.2, 1.0, 1.2], 0x8a6a4a, [far * 8.5, h + 0.6, z]);
  kit.tree(g, [far * 8.5, h + 1.0, -0.5], 0.6); kit.tree(g, [far * 8.5, h + 1.0, 8.6], 0.6);
  return g;
}

// The acrylic pool: 5 cast segments (floor + two walls) with seam strips. Origin at the bottom centre.
export function acrylicPool(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const P = POOL;
  const acr = kit.mat(0xc4ebff, { unique: true, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.1 });
  acr.depthWrite = false;
  const rimM = kit.mat(0xf4fbff, { unique: true, transparent: true, opacity: 0.85, roughness: 0.1 });
  const segs = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Group(); s.userData.x0 = -6 + 3 * i; s.position.x = s.userData.x0; g.add(s);
    const f = kit.box(s, [3, P.floor, P.W], 0, [0, 0, 0], { material: acr }); f.castShadow = false;
    for (const sz of [1, -1]) {
      const wl = kit.box(s, [3, P.H, P.wall], 0, [0, 0, sz * (P.W / 2 - P.wall / 2)], { material: acr }); wl.castShadow = false;
      kit.box(s, [3, 0.06, P.wall + 0.04], 0, [0, P.H - 0.03, sz * (P.W / 2 - P.wall / 2)], { material: rimM }).castShadow = false;
      kit.box(s, [3, 0.05, P.wall + 0.04], 0, [0, -0.02, sz * (P.W / 2 - P.wall / 2)], { material: rimM }).castShadow = false;
    }
    segs.push(s);
  }
  const seamM = kit.mat(0xffa24a, { unique: true, transparent: true, opacity: 0, emissive: 0xff7a1a, emissiveIntensity: 1.2 });
  seamM.depthWrite = false;
  const seams = [-4.5, -1.5, 1.5, 4.5].map(x => { const m = kit.box(g, [0.1, P.H + 0.05, P.W + 0.05], 0, [x, -0.02, 0], { material: seamM }); m.castShadow = false; return m; });
  // stress cracks (red zigzags on the south wall)
  const crackM = kit.mat(0xff2a1a, { unique: true, emissive: 0xff1a00, emissiveIntensity: 1.5 });
  const cracks = [];
  for (let c = 0; c < 4; c++) {
    let x = -5 + c * 3.3, y = 0.3;
    for (let k = 0; k < 4; k++) {
      const nx = x + (k % 2 ? 0.7 : -0.6), ny = y + 0.72;
      const r = beam(g, 0.07, 0, kit, { material: crackM }); setRod(r, [x, y, P.W / 2 + 0.03], [nx, ny, P.W / 2 + 0.03]);
      r.userData.k = c * 4 + k; cracks.push(r); x = nx; y = ny;
    }
  }
  return { group: g, segs, seams, seamM, acr, rimM, cracks };
}

// Telescopic mobile crane. setHook(worldTip) aims the boom tip.
export function mobileCrane(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const Y = 0xf2b632;
  kit.box(g, [5, 2.2, 16], 0x3a3f47, [0, 0.6, 0]);
  kit.box(g, [5.2, 0.6, 16.2], Y, [0, 2.6, 0]);
  kit.box(g, [3.4, 2.6, 3], Y, [0, 0.8, 9]);
  kit.box(g, [3.5, 1.0, 0.1], 0x2d3a46, [0, 2.2, 10.55]);
  for (const sx of [-1, 1]) for (const sz of [-6, 6]) { kit.box(g, [3.5, 0.4, 0.5], Y, [sx * 4, 0.5, sz]); kit.box(g, [1.2, 0.2, 1.2], 0x555b61, [sx * 5.6, 0, sz]); }
  for (const sz of [-5, -1.5, 2, 5.5]) for (const sx of [-2.6, 2.6]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 12), kit.mat(0x1d1d1d)); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.75, sz); g.add(w);
  }
  const turret = new THREE.Group(); turret.position.set(0, 3.2, -1); g.add(turret);
  kit.box(turret, [4.6, 2.4, 6], Y, [0, 0, 0]);
  kit.box(turret, [4.8, 3, 3], 0x555b61, [0, 0, -4]);
  kit.box(turret, [1.6, 1.8, 2], 0x2d3a46, [-1.6, 2.2, 2]);
  const boom = beam(parent, 1.3, Y, kit), boom2 = beam(parent, 0.9, 0xe0a420, kit);
  const cable = beam(parent, 0.07, 0x222222, kit);
  const hook = kit.box(parent, [0.9, 1.1, 0.9], 0x333333, [0, 0, 0], { center: true });
  const slings = [0, 1, 2, 3].map(() => beam(parent, 0.05, 0x222222, kit));
  return {
    group: g, boom, boom2, cable, hook, slings,
    aim(tip, hookP, corners) {
      const piv = new THREE.Vector3(x, 5.2, z - 2);
      turret.rotation.y = Math.atan2(tip[0] - x, tip[2] - z) + Math.PI;
      const mid = piv.clone().lerp(new THREE.Vector3(...tip), 0.55);
      setRod(boom, piv.toArray(), mid.toArray()); setRod(boom2, mid.toArray(), tip);
      setRod(cable, tip, hookP); hook.position.set(...hookP);
      corners.forEach((c, i) => setRod(slings[i], hookP, c));
    },
    setVisible(v) { g.visible = boom.visible = boom2.visible = cable.visible = hook.visible = v; slings.forEach(s => (s.visible = v)); },
  };
}

// Semi truck with a long low-loader, faces +x. Deck top at y = 1.6
export function lowLoader(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [5, 1.0, 2.5], 0x2b2f33, [10, 0.6, 0]);
  kit.box(g, [3, 2.8, 2.5], 0xe8402f, [11.2, 1.2, 0]);
  kit.box(g, [0.1, 1.0, 2.1], 0x2d3a46, [12.72, 2.6, 0]);
  kit.box(g, [0.5, 3.2, 0.5], 0x8e959c, [9.6, 2.2, 0.9]);
  kit.box(g, [19, 0.6, 3.2], 0x3a3f47, [-1.5, 1.0, 0]);
  for (const sx of [11.5, 9, 8, -6, -7.5, -9]) for (const sz of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 10), kit.mat(0x1d1d1d)); w.rotation.x = Math.PI / 2; w.position.set(sx, 0.55, sz); w.castShadow = true; g.add(w);
  }
  kit.box(g, [2.6, 1.4, 2.6], 0xf2b632, [-11.5, 1.3, 0]);   // escort sign block
  return g;
}

// Cargo ship, bow at +x, deck at y = 3
export function cargoShip(kit, parent, rng) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [70, 7, 14], 0x2b3a55, [0, -4, 0]);
  kit.box(g, [70.3, 1.2, 14.3], 0xb8352b, [0, -2.6, 0]);
  const bow = kit.box(g, [9, 7, 9], 0x2b3a55, [35, -4, 0]); bow.rotation.y = Math.PI / 4; bow.scale.set(0.75, 1, 0.75);
  kit.box(g, [70, 0.3, 14], 0x8a8f96, [0, 2.7, 0]);
  kit.box(g, [9, 12, 13], 0xf2efe8, [-28, 3, 0]);
  kit.box(g, [9.3, 1.4, 13.3], 0x2d3a46, [-28, 12, 0]);
  kit.box(g, [3, 5, 3], 0xe8402f, [-32, 15, 0]);
  const cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xffffff];
  for (const bx of [-17, -10.5, 18.5, 25]) for (let r = -1; r <= 1; r++) { const h = 1 + Math.floor(rng() * 3); for (let s = 0; s < h; s++) kit.box(g, [6.2, 2.5, 2.9], cols[Math.floor(rng() * 6)], [bx, 3 + s * 2.6, r * 3.6]); }
  return g;
}

export function mesa(kit, parent, [x, z], r, h, color) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r, h, 7), kit.mat(color, { roughness: 1 }));
  m.position.set(x, h / 2 - 0.5, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.78, h * 0.12, 7), kit.mat(0xd9a070, { roughness: 1 }));
  cap.position.set(x, h - 0.5, z); parent.add(cap); return m;
}
