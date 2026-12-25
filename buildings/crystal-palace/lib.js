// Crystal Palace helpers: keyed instanced parts (reveal by progress), the palace builder (grid, columns, girders,
// ridge-and-furrow glass, walls, transept vault), Victorian props (horses, carriages, carts, glazing wagons),
// London filler and an updatable text sprite.
import * as THREE from 'three';

// ---------- layout (units ~ metres, palace compressed to keep people readable) ----------
export const BAY = 8, X0 = -124, X1 = 124, Z0 = -28, Z1 = 28, TX = 12, PITCH = 8 / 3, RPS = 14, SW = RPS * PITCH;
export const HJ = j => [8, 14, 20, 20, 20, 14, 8][j + 3];          // roof height of z-bay j (-3..3): stepped tiers
export const SEC_X0 = s => (s < 3 ? X0 + s * SW : TX + (s - 3) * SW); // 6 glazing sections, 3 each side of the transept
export const VAULT_R = 12, VAULT_Y = 20;

// instanced boxes revealed in key order: items {p:[x,y,z], s:[w,h,d], key}
export function keyed(parent, material, items, geo = null, cast = true) {
  items.sort((a, b) => a.key - b.key);
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, items.length));
  const d = new THREE.Object3D();
  items.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; parent.add(m);
  const keys = items.map(o => o.key);
  return {
    mesh: m, items,
    set(P) { let lo = 0, hi = keys.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (keys[mid] < P) lo = mid + 1; else hi = mid; } m.count = lo; m.visible = lo > 0; },
  };
}

export function prismGeo(w, h) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.computeVertexNormals(); return g;
}

export function glassMaterial(opacity = 0.5, color = 0xbfe3f5) {
  return new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0.35, depthWrite: false, side: THREE.DoubleSide, emissive: 0x9fd4f0, emissiveIntensity: 0.12 });
}

// ---------- the palace ----------
export function buildPalace(parent, kit, { seed = 5 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const r = (() => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const xNodes = Array.from({ length: 32 }, (_, k) => X0 + 8 * k);
  const zNodes = [-28, -20, -12, -4, 4, 12, 20, 28];
  const adj = zn => [-3, -2, -1, 0, 1, 2, 3].filter(j => Math.abs(j * 8 - zn) === 4);
  const wave = x => (x - X0) / (X1 - X0);
  const secOf = x => (x < 0 ? Math.min(2, Math.floor((x - X0) / SW)) : 3 + Math.min(2, Math.floor((x - TX) / SW)));
  const fracOf = x => { const s = secOf(x); return Math.min(1, Math.max(0, (x - SEC_X0(s)) / SW)); };

  const M = {
    col: kit.mat(0x5f8fcf, { unique: true, roughness: 0.6 }), gird: kit.mat(0xf3efe4, { unique: true, roughness: 0.6 }),
    gut: kit.mat(0x4b5560, { unique: true, roughness: 0.6 }), mull: kit.mat(0xf8f6f0, { unique: true, roughness: 0.6 }),
    glass: glassMaterial(0.55), wall: glassMaterial(0.42, 0xd3ebf7), floor: kit.mat(0xd8c49a, { unique: true }),
  };
  // columns
  const cols = [];
  for (const xn of xNodes) for (const zn of zNodes) {
    if (Math.abs(xn) < TX && Math.abs(zn) < 28) continue;
    const h = Math.abs(xn) === TX ? VAULT_Y : Math.max(...adj(zn).map(HJ));
    cols.push({ p: [xn, h / 2, zn], s: [0.6, h, 0.6], key: wave(xn) * 0.9 + (Math.abs(zn) / 28) * 0.06 });
  }
  // girders along x (each z line, each adjacent tier level) and along z (each x node, each bay)
  const gird = [];
  for (const zn of zNodes) for (let k = 0; k < 31; k++) {
    const xm = (xNodes[k] + xNodes[k + 1]) / 2; if (Math.abs(xm) < TX) continue;
    for (const L of new Set(adj(zn).map(HJ))) gird.push({ p: [xm, L - 0.55, zn], s: [8, 1.1, 0.35], key: wave(xm) * 0.9 + 0.08 });
  }
  for (const xn of xNodes) { if (Math.abs(xn) < TX) continue;
    for (let j = -3; j <= 3; j++) { const L = Math.abs(xn) === TX ? VAULT_Y : HJ(j); gird.push({ p: [xn, L - 0.55, j * 8], s: [0.35, 1.1, 8], key: wave(xn) * 0.9 + 0.1 }); } }
  // gutters (in the furrows) + glass ridges
  const gut = [], glass = [], phase = [], ridgeBar = [];
  for (let s = 0; s < 6; s++) { phase[s] = []; for (let j = -3; j <= 3; j++) {
    const ph = r(); phase[s][j + 3] = ph;
    for (let q = 0; q <= RPS; q++) gut.push({ p: [SEC_X0(s) + q * PITCH, HJ(j), j * 8], s: [0.32, 0.22, 8], key: wave(SEC_X0(s) + q * PITCH) * 0.9 + 0.1 });
    for (let q = 0; q < RPS; q++) ridgeBar.push({ p: [SEC_X0(s) + (q + 0.5) * PITCH, HJ(j) + 0.95, j * 8], s: [0.2, 0.16, 7.9], key: (q + 1 + ph) / (RPS + 1) });
    for (let q = 0; q < RPS; q++) glass.push({ p: [SEC_X0(s) + (q + 0.5) * PITCH, HJ(j), j * 8], s: [1, 1, 7.9], key: (q + 1 + ph) / (RPS + 1) });
  } }
  // walls (glass panels) + mullions
  const walls = [], mull = [];
  const addWall = (cx, cy, cz, w, h, alongX, key) => {
    walls.push({ p: [cx, cy, cz], s: alongX ? [w, h, 0.25] : [0.25, h, w], key });
    for (let q = 0; q <= 3; q++) { const o = -w / 2 + q * w / 3; mull.push({ p: alongX ? [cx + o, cy, cz] : [cx, cy, cz + o], s: alongX ? [0.22, h, 0.45] : [0.45, h, 0.22], key }); }
    mull.push({ p: [cx, cy - h / 2 + 0.25, cz], s: alongX ? [w, 0.5, 0.45] : [0.45, 0.5, w], key });
  };
  for (let i = 0; i < 31; i++) {
    const xc = X0 + 4 + 8 * i; if (Math.abs(xc) < TX) continue; const k = fracOf(xc);
    for (const sg of [-1, 1]) { addWall(xc, 4, sg * 28, 8, 8, true, k); addWall(xc, 11, sg * 20, 8, 6, true, k); addWall(xc, 17, sg * 12, 8, 6, true, k); }
  }
  for (const sx of [-1, 1]) for (let j = -3; j <= 3; j++) addWall(sx * X1, HJ(j) / 2, j * 8, 8, HJ(j), false, sx < 0 ? 0.02 : 0.98);
  const floor = kit.box(g, [X1 - X0, 0.12, Z1 - Z0], 0, [0, 0.02, 0], { material: M.floor }); floor.castShadow = false;
  const P = {
    cols: keyed(g, M.col, cols), gird: keyed(g, M.gird, gird), gut: keyed(g, M.gut, gut, null, false),
    glass: keyed(g, M.glass, glass, prismGeo(PITCH, 0.95), false), walls: keyed(g, M.wall, walls, null, false), mull: keyed(g, M.mull, mull, null, false), ridge: keyed(g, M.mull, ridgeBar, null, false),
  };
  // ---- transept vault: ribs, glass barrel, end walls + lunettes, side infill walls
  const vault = new THREE.Group(); g.add(vault);
  const ribs = [];
  for (let q = 0; q <= 21; q++) {
    const z = Z0 + q * PITCH;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(VAULT_R, q % 3 === 0 ? 0.32 : 0.18, 6, 32, Math.PI), M.gird);
    rib.position.set(0, VAULT_Y, z); rib.castShadow = true; vault.add(rib); ribs.push(rib);
  }
  const vgPivot = new THREE.Group(); vgPivot.position.set(0, VAULT_Y, Z0); vault.add(vgPivot);
  const vgGeo = new THREE.CylinderGeometry(VAULT_R + 0.05, VAULT_R + 0.05, Z1 - Z0, 32, 1, true, Math.PI / 2, Math.PI); vgGeo.translate(0, (Z1 - Z0) / 2, 0);
  const vGlass = new THREE.Mesh(vgGeo, M.glass); vGlass.rotation.x = Math.PI / 2; vgPivot.add(vGlass);
  // ridge-and-furrow look on the vault: thin longitudinal glazing bars
  for (let a = 1; a < 12; a++) { const th = (a / 12) * Math.PI; const x = Math.cos(th) * (VAULT_R + 0.1), y = Math.sin(th) * (VAULT_R + 0.1);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, Z1 - Z0), M.mull); bar.position.set(x, y, (Z1 - Z0) / 2); vgPivot.add(bar); }
  const vWalls = new THREE.Group(); vault.add(vWalls);
  for (const sz of [-1, 1]) {
    for (const xc of [-8, 0, 8]) { const w = kit.box(vWalls, [8, VAULT_Y, 0.25], 0, [xc, 0, sz * 28], { material: M.wall }); w.castShadow = false;
      for (let q = 0; q <= 3; q++) kit.box(vWalls, [0.25, VAULT_Y, 0.45], 0, [xc - 4 + q * 8 / 3, 0, sz * 28], { material: M.mull }); }
    kit.box(vWalls, [24, 0.6, 0.6], 0, [0, VAULT_Y - 0.6, sz * 28], { material: M.gird });
    kit.box(vWalls, [24, 0.5, 0.5], 0, [0, 9, sz * 28], { material: M.gird });
    const lun = new THREE.Mesh(new THREE.CircleGeometry(VAULT_R, 32, 0, Math.PI), M.wall); lun.position.set(0, VAULT_Y, sz * 28); vWalls.add(lun);
    for (let q = -3; q <= 3; q++) { const x = q * 3.4; const h = Math.sqrt(VAULT_R * VAULT_R - x * x); kit.box(vWalls, [0.25, h, 0.4], 0, [x, VAULT_Y, sz * 28], { material: M.mull }); }
    // fanlight rays as a sunburst feel
  }
  for (const sx of [-1, 1]) for (let j = -3; j <= 3; j++) { const h = HJ(j); if (h >= VAULT_Y) continue;
    const w = kit.box(vWalls, [0.25, VAULT_Y - h, 8], 0, [sx * TX, h, j * 8], { material: M.wall }); w.castShadow = false;
    kit.box(vWalls, [0.45, 0.4, 8], 0, [sx * TX, VAULT_Y - 0.4, j * 8], { material: M.mull }); }
  // ---- flags on the roof
  const flags = [];
  const flagCols = [0xe8402f, 0x2f6fd0, 0xf2c14e, 0xffffff];
  [[-124, 8, 28], [124, 8, 28], [-124, 8, -28], [124, 8, -28], [-62, 20, -12], [62, 20, -12], [-62, 20, 12], [62, 20, 12], [-12, 20, 28], [12, 20, 28], [0, 32, 28], [0, 32, -28]].forEach(([x, y, z], n) => {
    const fg = new THREE.Group(); fg.position.set(x, y, z); g.add(fg);
    kit.box(fg, [0.18, 5, 0.18], 0xeeeeee, [0, 0, 0]);
    const piv = new THREE.Group(); piv.position.set(0, 4.3, 0); fg.add(piv);
    kit.box(piv, [2.6, 1.4, 0.08], flagCols[n % 4], [1.3, -0.7, 0], { unique: true });
    flags.push({ g: fg, piv, ph: n * 1.3 });
  });
  const state = { grid: 0, cols: 0, gird: 0, glass: 0, walls: 0, vault: 0, flags: 0 };
  function set(st) {
    Object.assign(state, st);
    P.cols.set(state.cols); P.gird.set(state.gird); P.gut.set(state.gird);
    P.glass.set(state.glass); P.ridge.set(state.glass); P.walls.set(state.walls); P.mull.set(state.walls);
    floor.visible = state.cols > 0;
    const v = state.vault; vault.visible = v > 0.001;
    ribs.forEach((rb, q) => { const k = Math.min(1, Math.max(0, v * 1.5 * 22 - q) ); rb.visible = k > 0; rb.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); });
    vgPivot.scale.z = Math.max(0.001, Math.min(1, (v - 0.35) / 0.55)); vgPivot.visible = v > 0.35;
    vWalls.visible = v > 0.6; vWalls.scale.y = Math.max(0.01, Math.min(1, (v - 0.6) / 0.4));
    flags.forEach(f => (f.g.visible = state.flags > 0 && (f.g.position.y < 30 || v >= 1)));
  }
  function wave_(t) { flags.forEach(f => { f.piv.rotation.y = Math.sin(t * 3 + f.ph) * 0.35; f.piv.rotation.z = Math.sin(t * 5 + f.ph) * 0.05; }); }
  set(state);
  return { group: g, set, wave: wave_, state, P, M, phase, ribs, vault, flags };
}

// ---------- Victorian props ----------
export function horse(parent, kit, [x, y, z] = [0, 0, 0], color = 0x6b4a32) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.box(g, [2.1, 0.9, 0.75], color, [0, 1.25, 0]);
  const neck = kit.box(g, [0.5, 1.1, 0.45], color, [1.0, 1.6, 0]); neck.rotation.z = -0.5;
  kit.box(g, [0.75, 0.42, 0.42], color, [1.45, 2.25, 0]);
  kit.box(g, [0.3, 0.6, 0.12], 0x2b2b2b, [-1.1, 1.3, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.8, 0.25], [0.8, -0.25], [-0.8, 0.25], [-0.8, -0.25]]) {
    const piv = new THREE.Group(); piv.position.set(dx, 1.0, dz); g.add(piv);
    kit.box(piv, [0.16, 1.0, 0.16], 0x3a2a1e, [0, -1.0, 0]); legs.push(piv);
  }
  g.userData.step = (t, speed = 1) => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 9 * speed + (i % 3 ? Math.PI : 0)) * 0.45));
  return g;
}
const wheel = (parent, kit, x, y, z, rad, mat) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.12, 12), mat); w.rotation.x = Math.PI / 2; w.position.set(x, y, z); w.castShadow = true; parent.add(w); return w; };
// carriage pulled by one or two horses; heads toward +x in local space
export function carriage(parent, kit, color = 0x2b2f3a, { horses = 1, load = 'coach' } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const hs = [];
  for (let n = 0; n < horses; n++) hs.push(horse(g, kit, [3.2, 0, horses > 1 ? (n - 0.5) * 0.9 : 0], [0x6b4a32, 0x3b2a20, 0xd9d2c4][n % 3]));
  const wm = kit.mat(0x2a2522);
  if (load === 'coach') {
    kit.box(g, [2.6, 1.5, 1.6], color, [-0.4, 0.9, 0], { unique: true });
    kit.box(g, [2.8, 0.2, 1.8], 0x1a1a1a, [-0.4, 2.4, 0]);
    kit.box(g, [1.0, 0.6, 1.62], 0xe7d7a8, [-0.4, 1.6, 0]);
    kit.person(g, [1.2, 1.0, 0], 0.9);
  } else {
    kit.box(g, [4.2, 0.3, 1.9], 0x8a6a4a, [-0.8, 0.9, 0]);
    kit.person(g, [1.4, 0.4, 0], 0.9);
    if (load === 'crates') { kit.box(g, [1.3, 1.1, 1.3], 0xc89b62, [-1.8, 1.2, 0]); kit.box(g, [1.1, 0.9, 1.1], 0xb88a52, [-0.4, 1.2, 0.2]); kit.box(g, [0.9, 0.8, 0.9], 0xd8ab72, [-1.6, 2.3, 0]); }
    if (load === 'engine') {
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 3.4, 14), kit.mat(0x2f4f3a)); boiler.rotation.z = Math.PI / 2; boiler.position.set(-0.9, 2.0, 0); boiler.castShadow = true; g.add(boiler);
      kit.box(g, [0.35, 1.6, 0.35], 0x222222, [0.3, 2.4, 0]);
      kit.box(g, [0.9, 1.4, 1.2], 0x7a3b2a, [-2.4, 1.2, 0]);
      for (const dz of [-0.95, 0.95]) wheel(g, kit, -1.2, 2.0, dz, 0.75, kit.mat(0xb02a2a));
    }
    if (load === 'columns') for (let q = 0; q < 6; q++) kit.box(g, [4.6, 0.36, 0.36], 0x5f8fcf, [-0.8, 1.1 + Math.floor(q / 3) * 0.38, (q % 3 - 1) * 0.45]);
  }
  const wheels = [];
  for (const dx of [-1.6, 0.6]) for (const dz of [-0.95, 0.95]) wheels.push(wheel(g, kit, dx, 0.7, dz, 0.7, wm));
  g.userData.step = (t, speed = 1) => { hs.forEach(h => h.userData.step(t, speed)); wheels.forEach(w => (w.rotation.y = t * 6 * speed)); };
  return g;
}
// covered glazing wagon for the roof gutters (moves along z)
export function glazingWagon(parent, kit, glassMat) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.5, 0.25, 2.0], 0x8a6a4a, [0, 0.35, 0]);
  for (const dx of [-1.2, 1.2]) for (const dz of [-0.7, 0.7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), kit.mat(0x333333)); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.25, dz); g.add(w); }
  for (const dx of [-1.15, 1.15]) for (const dz of [-0.9, 0.9]) kit.box(g, [0.1, 1.5, 0.1], 0x6b5038, [dx, 0.6, dz]);
  kit.box(g, [2.6, 0.12, 2.1], 0xf4efe2, [0, 2.1, 0]);
  const p1 = kit.person(g, [-0.6, 0.6, 0.2], 0.78), p2 = kit.person(g, [0.6, 0.6, -0.2], 0.78);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 1.1), glassMat); pane.position.set(0, 1.2, 0.6); g.add(pane);
  kit.box(g, [0.7, 0.6, 0.5], 0xc89b62, [0.7, 0.6, -0.6]);
  g.userData.work = t => { p1.position.y = 0.6 + Math.abs(Math.sin(t * 7)) * 0.12; p2.rotation.y = Math.sin(t * 5) * 0.6; pane.rotation.y = Math.sin(t * 4) * 0.4; };
  return g;
}

// ---------- Victorian London filler (instanced): brick/stucco terraces with chimneys ----------
export function londonBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 26, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], Bk = [], R = [], C = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2; if (skip(cx, cz) || r() > 0.88) continue;
    const w = cell * (0.7 + r() * 0.15), d = cell * (0.6 + r() * 0.2), h = 10 + r() * 10;
    (r() < 0.5 ? A : Bk).push({ p: [cx, h / 2, cz], s: [w, h, d], key: 0 });
    R.push({ p: [cx, h + 0.6, cz], s: [w + 0.6, 1.2, d + 0.6], key: 0 });
    for (let k = 0; k < 3; k++) C.push({ p: [cx - w / 3 + r() * w * 0.66, h + 2, cz - d / 3 + r() * d * 0.66], s: [1.2, 2.6, 0.9], key: 0 });
  }
  const g = new THREE.Group(); parent.add(g);
  for (const [list, col] of [[A, 0xe8dcc4], [Bk, 0xb9775a], [R, 0x6a7280], [C, 0x9a5a44]]) { const k = keyed(g, kit.mat(col, { unique: true }), list); k.set(1); }
  return g;
}

// ---------- text sprite whose text can change (counters) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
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

// rejected design sheet: paper with sketch lines and a red cross
export function sheetTexture(seed) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f7f1e1'; g.fillRect(0, 0, 192, 128);
  g.strokeStyle = '#4f6f9a'; g.lineWidth = 3;
  const k = seed % 3;
  g.beginPath();
  if (k === 0) { g.rect(30, 60, 132, 40); g.moveTo(60, 60); g.arc(96, 60, 36, Math.PI, 0); }
  else if (k === 1) { g.rect(20, 50, 152, 50); for (let x = 30; x < 170; x += 20) { g.moveTo(x, 50); g.lineTo(x, 100); } g.moveTo(80, 50); g.lineTo(96, 25); g.lineTo(112, 50); }
  else { g.rect(40, 40, 112, 60); g.moveTo(40, 40); g.lineTo(96, 15); g.lineTo(152, 40); }
  g.stroke();
  g.strokeStyle = '#e8402f'; g.lineWidth = 12; g.beginPath(); g.moveTo(40, 20); g.lineTo(152, 112); g.moveTo(152, 20); g.lineTo(40, 112); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
