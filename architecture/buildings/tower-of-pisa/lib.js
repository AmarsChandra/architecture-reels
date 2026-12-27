// Leaning Tower of Pisa helpers: instanced parts, the tower (chained floors so a per-floor tilt makes the banana),
// Piazza buildings, soil section, follow shots and an updatable text sprite.
import * as THREE from 'three';

// ---------- dimensions (metres). Tower base centre at the origin; it leans toward +x ("south").
export const R0 = 7.7;                    // outer radius of the ground floor (≈15.5 m diameter)
export const FLOOR_H = [11, 6.4, 6.4, 6.4, 6.4, 6.4, 6.4, 7.4];   // ground floor, 6 loggias, bell chamber
export const FOUND = { r: 9.8, d: 3 };    // foundation ring: radius, depth
export const PIT = { x0: -62, x1: 62, z0: 0, z1: 74, y: -30 };   // open section pit in front of the tower
export const SOIL = { x0: -62, x1: 62, z0: -46, strip: 3.1, layers: [[0, -6, 0xb8996a], [-6, -17, 0x8c7c6c], [-17, -30, 0xd2bd8a]] };

// instanced boxes / cylinders: list of {p:[x,y,z], s:[sx,sy,sz], r?:rotY}
export function inst(parent, material, list, geo, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
const cylGeo = (rt, rb, h, n = 24, open = false) => { const g = new THREE.CylinderGeometry(rt, rb, h, n, 1, open); g.translate(0, h / 2, 0); return g; };
const shadowed = m => { m.castShadow = true; m.receiveShadow = true; return m; };
export function cyl(parent, r, h, material, y = 0, n = 28, rb = null) {
  const m = shadowed(new THREE.Mesh(cylGeo(r, rb ?? r, h, n), material)); m.position.y = y; parent.add(m); return m;
}

// ---------- the tower ----------
// Returns { pivot, floors:[{g, body, h}], found, bells:[pivot], top (Object3D at the top), mats }
export function buildTower(parent, kit) {
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const mats = {
    marble: M(0xf3eee2), core: M(0xe6dccb), col: M(0xfbf8f0), dark: M(0x5e584e, { roughness: 0.6 }),
    found: M(0xa99f8c), bell: M(0xc9973a, { metalness: 0.55, roughness: 0.35 }), roof: M(0xd9cfbd), hi: M(0xff8a3d, { emissive: 0xff6b1d, emissiveIntensity: 0 }),
  };
  const pivot = new THREE.Group(); parent.add(pivot);
  const found = new THREE.Group(); pivot.add(found);
  cyl(found, FOUND.r, FOUND.d, mats.found, -FOUND.d, 32);
  cyl(found, FOUND.r + 0.6, 0.6, mats.found, -FOUND.d, 32);
  const floors = [];
  let prev = pivot, prevH = 0;
  const colGeo = cylGeo(0.26, 0.3, 1, 8), slit = new THREE.BoxGeometry(1, 1, 1);
  FLOOR_H.forEach((h, i) => {
    const g = new THREE.Group(); g.position.y = prevH; prev.add(g);
    const body = new THREE.Group(); g.add(body);
    if (i === 0) {
      cyl(body, R0 + 0.25, 0.9, mats.marble, 0, 32);                          // plinth
      cyl(body, R0 - 0.45, h, mats.core, 0, 32);
      const pil = [], arch = [];
      for (let k = 0; k < 15; k++) {
        const a = k / 15 * Math.PI * 2 + Math.PI / 15;
        pil.push({ p: [Math.sin(a) * (R0 - 0.3), 0.9, Math.cos(a) * (R0 - 0.3)], s: [1.3, 7.6, 1.3] });
        const b = a + Math.PI / 15;
        arch.push({ p: [Math.sin(b) * (R0 - 0.42), 3.2, Math.cos(b) * (R0 - 0.42)], s: [2.0, 4.6, 0.25], r: b });
      }
      inst(body, mats.col, pil, colGeo);
      inst(body, mats.dark, arch, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), false);
      cyl(body, R0 + 0.05, 1.2, mats.marble, 8.5, 32);                        // arch band
      cyl(body, R0 + 0.3, 0.7, mats.marble, h - 0.7, 32);                     // cornice
      // door on the +z side
      const door = kit.box(body, [2.6, 4.6, 0.6], 0x4b3b2c, [0, 0.9, R0 - 0.25]); door.castShadow = false;
    } else if (i < 7) {
      cyl(body, R0 + 0.2, 0.45, mats.marble, 0, 32);                          // gallery floor
      cyl(body, R0 - 1.75, h, mats.core, 0, 24);                              // inner wall
      const cols = [], win = [];
      for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; cols.push({ p: [Math.sin(a) * (R0 - 0.3), 0.45, Math.cos(a) * (R0 - 0.3)], s: [1, 4.75, 1] }); }
      for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * Math.PI * 2; win.push({ p: [Math.sin(a) * (R0 - 1.7), 1.2, Math.cos(a) * (R0 - 1.7)], s: [1.1, 3.0, 0.3], r: a }); }
      inst(body, mats.col, cols, colGeo);
      inst(body, mats.dark, win, slit.clone().translate(0, 0.5, 0), false);
      cyl(body, R0 - 0.05, 0.75, mats.marble, 5.2, 32);                       // arcade band
      cyl(body, R0 + 0.3, 0.45, mats.marble, h - 0.45, 32);                   // cornice
    } else {
      // bell chamber: smaller drum, piers, seven bells
      cyl(body, 5.4, 0.5, mats.marble, 0, 28);
      const piers = [];
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; piers.push({ p: [Math.sin(a) * 4.7, 0.5, Math.cos(a) * 4.7], s: [0.9, 5.2, 0.9], r: a }); }
      inst(body, mats.marble, piers, slit.clone().translate(0, 0.5, 0));
      cyl(body, 3.0, 5.2, mats.core, 0.5, 16);
      cyl(body, 5.3, 0.6, mats.marble, 5.7, 28);
      cyl(body, 4.2, 0.9, mats.roof, 6.3, 28, 5.0);
      floors.bells = [];
      for (let k = 0; k < 7; k++) {
        const a = (k + 0.5) / 7 * Math.PI * 2, bp = new THREE.Group();
        bp.position.set(Math.sin(a) * 3.85, 4.7, Math.cos(a) * 3.85); bp.rotation.y = a; body.add(bp);
        const bell = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.85, 1.3, 12, 1, true).translate(0, -0.9, 0), mats.bell));
        bell.material.side = THREE.DoubleSide; bp.add(bell);
        const yoke = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 1.1), mats.found)); bp.add(yoke);
        floors.bells.push(bp);
      }
    }
    floors.push({ g, body, h });
    prev = g; prevH = h;
  });
  const top = new THREE.Object3D(); top.position.y = FLOOR_H[7] + 1.2; floors[7].g.add(top);
  const bells = floors.bells; delete floors.bells;
  return { pivot, floors, found, bells, top, mats };
}

// ---------- Piazza dei Miracoli: cathedral (nave along x) and baptistery ----------
export function buildCathedral(parent, kit, [cx, cz]) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); parent.add(g);
  const marble = kit.mat(0xf1eadb, { unique: true }), stripe = kit.mat(0xc9c0ae, { unique: true }), roof = kit.mat(0x9c8f7c, { unique: true }), dark = kit.mat(0x5e584e, { unique: true });
  const L = 96, W = 30, H = 24;
  kit.box(g, [L, H, W], 0, [0, 0, 0], { material: marble });
  for (let y = 3; y < H; y += 3) kit.box(g, [L + 0.2, 0.6, W + 0.2], 0, [0, y, 0], { material: stripe });
  const sh = new THREE.Shape([new THREE.Vector2(-W / 2 - 0.6, 0), new THREE.Vector2(W / 2 + 0.6, 0), new THREE.Vector2(0, 7)]);
  const gg = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); gg.translate(0, 0, -L / 2); gg.rotateY(Math.PI / 2);
  const gable = new THREE.Mesh(gg, roof); gable.position.y = H; gable.castShadow = true; g.add(gable);
  kit.box(g, [W - 2, H + 14, 60], 0, [-6, 0, 0], { material: marble });           // transept
  kit.box(g, [W - 1.8, 0.6, 60.2], 0, [-6, H + 6, 0], { material: stripe });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), roof); dome.position.set(-6, H + 14, 0); dome.castShadow = true; g.add(dome);
  kit.box(g, [6, 5, 6], 0, [-6, H + 21, 0], { material: marble });
  // facade (west end = -x) with arcades
  kit.box(g, [3, H + 10, W + 4], 0, [-L / 2 - 1.5, 0, 0], { material: marble });
  for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) kit.box(g, [0.4, 3, 1.6], 0, [-L / 2 - 3.1, 6 + r * 6, -W / 2 + 3 + k * 4.4], { material: dark });
  // apse (east end, toward the tower)
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, H - 4, 20, 1, false, 0, Math.PI), marble); apse.position.set(L / 2, (H - 4) / 2, 0); apse.castShadow = true; g.add(apse);
  for (let k = 0; k < 12; k++) kit.box(g, [0.3, 7, 1.5], 0, [-L / 2 + 6 + k * 7.6, 9, W / 2 + 0.1], { material: dark });
  for (let k = 0; k < 12; k++) kit.box(g, [0.3, 7, 1.5], 0, [-L / 2 + 6 + k * 7.6, 9, -W / 2 - 0.1], { material: dark });
  return g;
}
export function buildBaptistery(parent, kit, [cx, cz]) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); parent.add(g);
  const marble = kit.mat(0xf1eadb, { unique: true }), roof = kit.mat(0xb3542f, { unique: true }), stripe = kit.mat(0xc9c0ae, { unique: true });
  cyl(g, 18, 18, marble, 0, 36); cyl(g, 18.3, 0.8, stripe, 9, 36); cyl(g, 16, 8, marble, 18, 36);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(14, 14, 36), roof); cone.position.y = 33; cone.castShadow = true; g.add(cone);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), roof); dome.position.y = 38; g.add(dome);
  return g;
}
// Tuscan town filler: ochre/cream blocks with terracotta hip roofs, skipping cells where skip(x,z) is true
export function townBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 26, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], R = [], Wn = [];
  const cols = [0xe8d3ae, 0xe2b98a, 0xf0e2c6, 0xd9a77a];
  const byCol = cols.map(() => []);
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.88) continue;
    const w = cell * (0.68 + r() * 0.16), d = cell * (0.68 + r() * 0.16), h = 9 + r() * 10;
    byCol[Math.floor(r() * cols.length)].push({ p: [cx, h / 2, cz], s: [w, h, d] });
    R.push({ p: [cx, h, cz], s: [w * 0.74, 3.2, d * 0.74], r: Math.PI / 4 });
    for (let y = 3; y < h - 2; y += 3.2) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.1, d * 0.7] });
  }
  const g = new THREE.Group(); parent.add(g);
  byCol.forEach((L, i) => inst(g, kit.mat(cols[i], { unique: true }), L));
  inst(g, kit.mat(0xb8603c, { unique: true }), R, new THREE.ConeGeometry(0.72, 1, 4).translate(0, 0.5, 0));
  inst(g, kit.mat(0x6f6a62, { unique: true }), Wn, null, false);
  return g;
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// ---------- text sprite whose text can change (counters) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 8 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// mannequin with one raised arm (the "holding up the tower" pose); arm pivot at the shoulder
export function poser(parent, kit, [x, y, z], color = 0x161616) {
  const p = kit.person(parent, [x, y, z]);
  const arm = new THREE.Group(); arm.position.set(0, 1.28, 0.2); p.add(arm);
  kit.box(arm, [0.14, 0.85, 0.14], color, [0, 0, 0]);
  p.userData.arm = arm; return p;
}
// soldier: red tunic mannequin with a spear
export function soldier(parent, kit, [x, y, z]) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.box(g, [0.55, 1.15, 0.45], 0xb2322a, [0, 0.1, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), kit.mat(0x161616)); head.position.y = 1.5; g.add(head);
  const helm = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.35, 8), kit.mat(0x9aa1a8, { metalness: 0.5 })); helm.position.y = 1.72; g.add(helm);
  kit.box(g, [0.07, 3.0, 0.07], 0x6b4a2b, [0.38, 0, 0.1]);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 6), kit.mat(0x9aa1a8)); tip.position.set(0.38, 3.15, 0.1); g.add(tip);
  kit.box(g, [0.1, 0.8, 0.6], 0xe9d9a8, [-0.33, 0.45, 0]);    // shield
  return g;
}
