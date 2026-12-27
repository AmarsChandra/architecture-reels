// Ningbo History Museum — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { instBoxes, gableGeo, worldUV, WAPAN_COLS, wapanTexture, bambooTexture, massGeo, massTop, house, bulldozer, dumpTruck, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: ground, roads, new towers ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.02, 0]);
  kit.plane(scene, [300, 230], 0xcdbf9f, [0, 0.0, 5]);                         // the cleared site (dirt)
  kit.box(scene, [900, 0.2, 14], 0x5d6166, [0, 0, 120]);                       // main road (south)
  kit.box(scene, [900, 0.22, 0.4], 0xf4f1ea, [0, 0, 120]);
  kit.box(scene, [900, 0.25, 5], 0xd9d4cb, [0, 0, 129.5]);                     // sidewalk
  kit.box(scene, [14, 0.2, 700], 0x5d6166, [-175, 0, -100]);                   // side road (west)
  kit.plane(scene, [900, 300], P.grass, [0, 0.01, 290]);
  const rT = rng(5);
  for (let i = 0; i < 70; i++) kit.tree(scene, [-300 + i * 9 + rT() * 3, 0, 136 + rT() * 6], 1.3 + rT() * 0.6);
  for (let i = 0; i < 40; i++) kit.tree(scene, [-186 - rT() * 6, 0, -260 + i * 9], 1.2 + rT() * 0.6);
  kit.city(scene, [-420, -520, 420, -190], { seed: 21, minH: 20, maxH: 110, cell: 30, fill: 0.75 });
  kit.city(scene, [230, -190, 520, 110], { seed: 22, minH: 14, maxH: 70, cell: 28, fill: 0.7 });
  kit.city(scene, [-520, -190, -230, 110], { seed: 23, minH: 14, maxH: 70, cell: 28, fill: 0.7 });
  // shiny new glass towers around the site
  const towerGlass = kit.mat(P.glass, { roughness: 0.15, metalness: 0.4, unique: true });
  for (const [x, z, w, h] of [[-150, -130, 26, 110], [140, -140, 30, 95], [-60, -175, 24, 130], [60, -185, 28, 120], [210, -60, 22, 80], [-215, -40, 24, 88]]) {
    kit.box(scene, [w, h, w], 0, [x, 0, z], { material: towerGlass });
    for (let y = 4; y < h; y += 4) kit.box(scene, [w + 0.3, 0.5, w + 0.3], 0xdfe6ec, [x, y, z]);
  }
  // traffic on the main road
  const cars = [];
  for (let n = 0; n < 26; n++) cars.push({ g: kit.car(scene, [0, 0.1, 0], P.cars[n % P.cars.length], 0), lane: n % 2, x0: n * 37, v: n % 2 ? 13 : -11 });
  on(t => cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0.1, 120 + (c.lane ? 3.2 : -3.2)); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0.25, 129 + (n % 3) - 1]), x0: n * 23, v: (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.2) });
  on(t => walkers.forEach(w => { w.p.position.x = -300 + (((w.x0 + w.v * t) % 600) + 600) % 600; w.p.position.y = 0.25 + Math.abs(Math.sin(t * 8 + w.x0)) * 0.08; }));

  // ---------------- the village (demolished in the hook) ----------------
  const roofGeo = gableGeo();
  const rV = rng(30), houses = [];
  const LANE = 12, BX0 = -46, BV = 13;                     // hero bulldozer lane, start x, speed (m/s)
  for (const z of [-62, -44, -26, -8, LANE, 30, 48, 66]) for (let x = -128; x < 128; x += 10 + rV() * 3) {
    if (rV() < 0.22) continue;
    const w = 6.5 + rV() * 2.5, d = 5 + rV() * 1.8, h = 4.2 + rV() * 1.6, hz = z + (rV() - 0.5) * 2;
    const H = house(kit, scene, roofGeo, [x, hz], w, d, h, rV() < 0.15 ? Math.PI / 2 : 0);
    let tc;
    if (z === LANE && x > BX0 + 4 && x < BX0 + BV * 5.3) tc = (x - w / 2 - (BX0 + 3)) / BV;       // hero lane: when the blade arrives
    else tc = 0.4 + rV() * 4.6;
    houses.push({ ...H, x, z: hz, w, d, h, tc });
  }
  // dust puffs
  const dustMat = kit.mat(0xe0d3bc, { unique: true });
  const dustGeo = new THREE.IcosahedronGeometry(1, 0);
  houses.forEach((hs, n) => {
    hs.dust = [];
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(dustGeo, dustMat); m.position.set(hs.x + (k - 1) * hs.w * 0.3, 1, hs.z + (rV() - 0.5) * 2); m.visible = false; scene.add(m); hs.dust.push(m); }
  });
  // rubble piles (one instanced mesh for every house), plus the site footprint where piles vanish when the glass box goes up
  const RP = 22, pieces = [];
  houses.forEach((hs, n) => { for (let k = 0; k < RP; k++) {
    const a = rV() * Math.PI * 2, rr = Math.sqrt(rV()) * hs.w * 0.45, hgt = (1 - rr / (hs.w * 0.45)) * 2.2 * rV() + 0.2;
    pieces.push({ n, off: [Math.cos(a) * rr, hgt, Math.sin(a) * rr * 0.7], s: [0.5 + rV() * 0.9, 0.25 + rV() * 0.3, 0.3 + rV() * 0.5], r: rV() * 3, c: WAPAN_COLS[Math.floor(rV() * WAPAN_COLS.length)] });
  } });
  const rubble = instBoxes(scene, kit.mat(0xffffff, { unique: true }), pieces.map(p => ({ p: [0, -10, 0], s: p.s, r: p.r, c: p.c })));
  const inSite = hs => Math.abs(hs.x) < 40 && Math.abs(hs.z) < 26;
  const _o = new THREE.Object3D();

  // bulldozers (hero + two more) and dump trucks
  const dozers = [{ g: bulldozer(kit, scene), z: LANE + 0.5, x0: BX0, v: BV }, { g: bulldozer(kit, scene), z: -7.5, x0: 10, v: 7 }, { g: bulldozer(kit, scene), z: 30.5, x0: -100, v: 7.5 }];
  const trucks = [0, 1, 2, 3].map(n => ({ g: dumpTruck(kit, scene, [0xe86a5c, 0x4f8fd6, 0x6cc3a0, 0xf2c14e][n]), n }));

  // villager + bubble (S3)
  const villager = kit.person(scene, [-30, 0, 44], 1.15);
  const homeBub = kit.bubble(scene, "Where's home?", [-30, 2.4, 44], 2.0); homeBub.visible = false;

  // ---------------- the naive glass box ----------------
  const GB = { w: 60, h: 40, d: 36 };
  const glassGrp = new THREE.Group(); scene.add(glassGrp);
  const glassCore = kit.box(glassGrp, [GB.w - 1, GB.h - 0.5, GB.d - 1], 0x2f4254, [0, 0, 0], { roughness: 0.4 });
  const panes = [];
  const PW = 7.5, PH = 4;
  for (const [face, len, nx, nz] of [['s', GB.w, 0, 1], ['n', GB.w, 0, -1], ['e', GB.d, 1, 0], ['w', GB.d, -1, 0]]) {
    const cols = Math.round(len / PW), pw = len / cols;
    for (let c = 0; c < cols; c++) for (let r = 0; r < GB.h / PH; r++) {
      const u = -len / 2 + (c + 0.5) * pw, y = r * PH + PH / 2;
      const p = nz ? [u, y, nz * GB.d / 2] : [nx * GB.w / 2, y, u];
      panes.push({ p, s: nz ? [pw - 0.35, PH - 0.35, 0.3] : [0.3, PH - 0.35, pw - 0.35], n: [nx, nz], rnd: [rV(), rV(), rV()] });
    }
  }
  const paneMat = kit.mat(0x9cc8e4, { roughness: 0.05, metalness: 0.6, unique: true, emissive: 0x1b2a36, emissiveIntensity: 1 });
  const paneMesh = instBoxes(glassGrp, paneMat, panes.map(p => ({ p: p.p, s: p.s })));
  const crowd0 = kit.crowd(scene, 30, [-30, 24, 30, 30], 0, 4);

  // ---------------- brick stockpile + falling bricks (S5) ----------------
  const SP = { x: 92, z: 44 };
  const rS = rng(55), stock = [];
  for (let k = 0; k < 700; k++) {
    const a = rS() * Math.PI * 2, rr = Math.pow(rS(), 0.7) * 14, hgt = Math.max(0.15, (1 - rr / 14) * 9 * (0.6 + rS() * 0.4));
    stock.push({ p: [SP.x + Math.cos(a) * rr, hgt * rS(), SP.z + Math.sin(a) * rr * 0.8], s: [0.6 + rS() * 0.8, 0.3 + rS() * 0.3, 0.4 + rS() * 0.5], r: rS() * 3, c: WAPAN_COLS[Math.floor(rS() * WAPAN_COLS.length)], h: hgt });
  }
  stock.sort((a, b) => a.p[1] - b.p[1]);
  const stockMesh = instBoxes(scene, kit.mat(0xffffff, { unique: true }), stock); stockMesh.visible = false;
  const fall = [];
  for (let k = 0; k < 60; k++) fall.push({ x: SP.x + (rS() - 0.5) * 18, z: SP.z + (rS() - 0.5) * 14, ph: rS(), s: [0.6 + rS() * 0.7, 0.3, 0.45], c: WAPAN_COLS[k % WAPAN_COLS.length], spin: rS() * 6 });
  const fallMesh = instBoxes(scene, kit.mat(0xffffff, { unique: true }), fall.map(f => ({ p: [0, -10, 0], s: f.s, c: f.c }))); fallMesh.visible = false;
  const lblMillion = kit.label(scene, '1,000,000+', [SP.x, 15, SP.z], 3.4); lblMillion.visible = false;
  const lblOld = kit.label(scene, '~1,000 YEARS OLD', [SP.x, 15, SP.z], 2.8); lblOld.visible = false;

  // ---------------- yard: neat wall fail (S6), wapan wall (S7-S9), concrete + bamboo (S10-S11) ----------------
  const YX = 150, YZ = -20;
  // S6 neat wall of mismatched bricks that topples
  const rN = rng(66), neat = [];
  for (let row = 0; row < 9; row++) { let x = -5; while (x < 5) { const L = 0.5 + rN() * 1.1; const hh = 0.22 + rN() * 0.35; neat.push({ x: x + L / 2, row, L, hh, d: 0.35 + rN() * 0.35, c: WAPAN_COLS[Math.floor(rN() * 8)], k: rN() }); x += L + 0.04; } }
  const neatG = new THREE.Group(); neatG.position.set(YX, 0, YZ + 26); scene.add(neatG);
  neat.forEach(b => { b.m = kit.box(neatG, [b.L, b.hh, b.d], 0, [b.x, 0, 0], { material: kit.mat(b.c) }); b.y0 = b.row * 0.45 + (b.k - 0.5) * 0.1; b.m.position.y = b.y0 + b.hh / 2; b.m.rotation.z = (b.k - 0.5) * 0.12; });
  const mason0 = kit.person(neatG, [1.5, 0, 3.2], 1.1);
  const uhoh = kit.bubble(scene, 'Uh-oh!', [YX + 1.5, 2.2, YZ + 29.2], 0.8); uhoh.visible = false;
  neatG.visible = false;

  // wapan wall: rows of bricks and slanted tile courses, revealed bottom-up
  const WL = 16, WH = 7.2, rW = rng(88), wap = [];
  let wy = 0, band = 0;
  while (wy < WH) {
    const tile = rW() < 0.5, bh = tile ? 0.42 : 0.26, col = WAPAN_COLS[Math.floor(rW() * 8)];
    if (tile) { const dirn = rW() < 0.5 ? 1 : -1; for (let x = -WL / 2 + 0.1; x < WL / 2 - 0.1; x += 0.15) wap.push({ p: [x, wy + bh / 2, 0], s: [0.06, 0.5, 0.5], rz: 0.55 * dirn, c: rW() < 0.85 ? col : WAPAN_COLS[Math.floor(rW() * 8)], band, y: wy }); }
    else { let x = -WL / 2; while (x < WL / 2 - 0.2) { const L = Math.min(0.35 + rW() * 0.7, WL / 2 - x); wap.push({ p: [x + L / 2, wy + bh / 2, 0], s: [L - 0.05, bh - 0.04, 0.5], c: rW() < 0.7 ? col : WAPAN_COLS[Math.floor(rW() * 8)], band, y: wy }); x += L; } }
    wy += bh; band++;
  }
  const NB = band;
  const wapG = new THREE.Group(); wapG.position.set(YX, 0, YZ); scene.add(wapG);
  const backing = kit.box(wapG, [WL, WH, 0.4], 0x4c4844, [0, 0, -0.35]);   // mortar backing
  const wapMesh = instBoxes(wapG, kit.mat(0xffffff, { unique: true }), wap);
  const scaffold = new THREE.Group(); wapG.add(scaffold);
  kit.box(scaffold, [WL + 1, 0.2, 1.4], 0xb48a5a, [0, 0, 1.2]);
  for (const x of [-WL / 2 - 0.3, 0, WL / 2 + 0.3]) kit.box(scaffold, [0.15, 1.6, 0.15], 0x8e959c, [x, -1.6, 1.8]);
  const masons = [0, 1, 2].map(n => kit.person(scaffold, [-5 + n * 5, 0.2, 1.3], 1.05));
  const lblWapan = kit.label(scene, 'WAPAN', [YX, 8.6, YZ + 1], 2.4); lblWapan.visible = false;
  const lbl20 = kit.label(scene, '20+ KINDS', [YX, WH + 2.2, YZ + 1], 2.4); lbl20.visible = false;

  // concrete wall + bamboo formwork
  const CX = YX + 15, CZ = YZ + 0.2;
  const cGeoP = new THREE.BoxGeometry(10, WH, 0.8), cGeoB = worldUV(new THREE.BoxGeometry(10, WH, 0.8), 4);
  const bambooTex = bambooTexture(rng);
  const concreteMat = kit.mat(0xb9b6b0, { unique: true, roughness: 0.95 });
  const bambooConcMat = new THREE.MeshStandardMaterial({ map: bambooTex, roughness: 0.92 });
  const conc = new THREE.Mesh(cGeoP, concreteMat); conc.position.set(CX, WH / 2, CZ); conc.castShadow = conc.receiveShadow = true; scene.add(conc);
  const poles = [];
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.11, WH, 7); poleGeo.translate(0, WH / 2, 0);
  for (let x = -4.85; x <= 4.85; x += 0.25) { const m = new THREE.Mesh(poleGeo, kit.mat([0xc8b46a, 0xb7a35a, 0xd4c47c][Math.round((x + 5) * 4) % 3])); m.position.set(CX + x, 0, CZ + 0.52); m.castShadow = true; m.visible = false; scene.add(m); poles.push({ m, x }); }
  const critic = kit.person(scene, [CX + 2.5, 0, CZ + 4], 1.1);
  const meh = kit.bubble(scene, 'Meh.', [CX + 2.5, 2.3, CZ + 4], 1.6); meh.visible = false;
  const yardOn = t => t >= T0(5) && t < T0(12);

  // ---------------- the museum ----------------
  const wapTex = wapanTexture(rng);
  const wapMat = new THREE.MeshStandardMaterial({ map: wapTex, roughness: 0.95, transparent: false });
  const museum = new THREE.Group(); scene.add(museum);
  const BASE = { x: 100, z: 60, h: 12 };
  const baseGeo = worldUV(new THREE.BoxGeometry(BASE.x, BASE.h, BASE.z).translate(0, BASE.h / 2, 0), 9);
  const roofMat = kit.mat(0x8b867f, { unique: true, roughness: 0.95 });
  const base = new THREE.Mesh(baseGeo, [wapMat, wapMat, roofMat, wapMat, wapMat, wapMat]); base.castShadow = base.receiveShadow = true; museum.add(base);
  const winMat = kit.mat(0x2a2522, { unique: true });
  const GAP = { x: 16, y: 8.6, z: BASE.z / 2 };
  const rWin = rng(12);
  // random small window openings on the base's long faces
  for (let k = 0; k < 26; k++) {
    const side = k % 2 ? 1 : -1, x = -46 + rWin() * 92, y = 2.5 + rWin() * 7, w = 1.2 + rWin() * 2.2, h = 0.9 + rWin() * 1.4;
    if (side > 0 && (Math.abs(x + 6) < 6 || (Math.abs(x - GAP.x) < 9 && y > 5))) continue;
    kit.box(museum, [w, h, 0.25], 0, [x, y, side * (BASE.z / 2 + 0.05)], { material: winMat });
  }
  kit.box(museum, [6, 4, 0.3], 0, [-6, 0, BASE.z / 2 + 0.06], { material: kit.mat(0x161412, { unique: true }) });   // entrance mouth
  const masses = [
    { x0: -50, x1: -22, h: [21, 24, 19, 16], lean: [7, 9], close: 6 },
    { x0: -18, x1: 6, h: [18, 23, 20, 15], lean: [10, 6], close: 2 },
    { x0: 10, x1: 28, h: [24, 20, 15, 19], lean: [6, 11], close: -2 },
    { x0: 32, x1: 50, h: [19, 22, 17, 14], lean: [9, 7], close: -6 },
  ];
  masses.forEach((m, n) => {
    m.z0 = -BASE.z / 2; m.z1 = BASE.z / 2;
    const g = new THREE.Group(); g.position.y = BASE.h; museum.add(g); m.g = g;
    const geo = worldUV(massGeo(m.x0, m.x1, m.z0, m.z1, 0, m.h.map(h => h - BASE.h), m.lean), 9, [0, BASE.h, 0]);
    const mesh = new THREE.Mesh(geo, [roofMat, wapMat]); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  });
  const topY = 24;
  // Gus's gap: a window on mass B's south face
  kit.box(museum, [2.2, 1.4, 0.3], 0, [GAP.x, GAP.y - 0.7, GAP.z + 0.06], { material: kit.mat(0x161412, { unique: true }) });
  // valley stairways (in the three clefts)
  const clefts = [-20, 8, 30];
  const stairs = clefts.map(cx => {
    const g = new THREE.Group(); g.position.set(cx, BASE.h, 0); museum.add(g);
    for (let s = 0; s < 16; s++) kit.box(g, [3.4, 0.6 * (s + 1), 2.3], 0xb9b2a6, [0, 0, 28 - s * 2.3]);
    const climbers = [0, 1, 2, 3].map(k => kit.person(g, [0, 0, 0], 1));
    g.userData.climbers = climbers; g.visible = false; return g;
  });
  const lbl24 = kit.label(scene, '24 m', [-41.5, 13, 34], 3.2); lbl24.visible = false;
  const dimRod = kit.rod(scene, [-36, 0, 34], [-36, 24, 34], 0.25, P.accent); dimRod.visible = false;
  const dimTop = kit.box(scene, [3, 0.3, 0.3], P.accent, [-36, 23.85, 34]); dimTop.visible = false;
  const lblValleys = kit.label(scene, '3 VALLEYS', [8, 33, 10], 4); lblValleys.visible = false;

  // tunnel + atrium (inside the base, seen only in S15)
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  const tunMat = new THREE.MeshStandardMaterial({ map: bambooTex, roughness: 0.9, color: 0x9a948a });
  const atrMat = new THREE.MeshStandardMaterial({ map: bambooTex, roughness: 0.9, emissive: 0xfff1d8, emissiveMap: bambooTex, emissiveIntensity: 0.8 });
  const slab = (s, p, m, uvs = 2.5) => { const g = worldUV(new THREE.BoxGeometry(...s), uvs, p); const me = new THREE.Mesh(g, m); me.position.set(...p); me.receiveShadow = true; inside.add(me); return me; };
  slab([0.4, 4, 30], [-9.2, 2, 15], tunMat); slab([0.4, 4, 30], [-2.8, 2, 15], tunMat);
  slab([6.8, 0.4, 30], [-6, 4.2, 15], tunMat); slab([6.8, 0.2, 30], [-6, 0.0, 15], kit.mat(0x6d665c, { unique: true }));
  slab([34, 0.3, 28], [-6, 0.05, -14], kit.mat(0xe8e0d0, { unique: true, emissive: 0xfff6e0, emissiveIntensity: 0.5 }));
  slab([34, 0.4, 28], [-6, 11, -14], atrMat);
  slab([0.4, 11, 28], [-23, 5.5, -14], atrMat); slab([0.4, 11, 28], [11, 5.5, -14], atrMat);
  slab([34, 11, 0.4], [-6, 5.5, -28], atrMat);
  slab([13.8, 11, 0.4], [-16.1, 5.5, 0], atrMat); slab([13.8, 11, 0.4], [4.1, 5.5, 0], atrMat); slab([6.4, 7, 0.4], [-6, 7.5, 0], atrMat);
  for (let s = 0; s < 14; s++) slab([6, 0.5 * (s + 1), 1.4], [3, 0.25 * (s + 1), -6 - s * 1.4], kit.mat(0xd6cfc2, { unique: true, emissive: 0xfff1d8, emissiveIntensity: 0.3 }));  // valley stair inside
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0.25, depthWrite: false });
  [[-14, -10], [-2, -18], [-16, -22]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 11, 2.4), shaftMat); m.position.set(x, 5.5, z); inside.add(m); });
  const visitors = [];
  for (let k = 0; k < 9; k++) visitors.push({ p: kit.person(inside, [0, 0.1, 0], 1), x: -6 + ((k % 3) - 1) * 1.4, z0: 26 - k * 3.2 });
  const atrCrowd = kit.crowd(inside, 18, [-20, -25, 8, -4], 0.1, 15);
  const lbl30 = kit.label(scene, '30 m TUNNEL', [-6, 7.2, -27], 2.2); lbl30.visible = false;

  // Gus + exhibit label
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const lblExhibit = kit.label(scene, 'NEWEST EXHIBIT', [GAP.x, GAP.y + 2.6, GAP.z + 1], 1.1); lblExhibit.visible = false;
  const nextBub = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); nextBub.visible = false;

  // lake, reeds and the stone causeway (S17+)
  const lake = kit.water(scene, [280, 200], [0, 0.12, 8]); lake.visible = false;
  const causeway = kit.box(scene, [7, 0.5, 84], 0xcfc6b5, [-6, 0, 72]); causeway.visible = false;
  const rR = rng(17), reeds = [];
  const clumps = [];
  while (clumps.length < 70) { const x = -130 + rR() * 260, z = -85 + rR() * 185; if ((Math.abs(x) < 60 && Math.abs(z) < 40) || Math.abs(x + 6) < 9) continue; clumps.push([x, z]); }
  for (let z = 38; z < 104; z += 4.5) for (const x of [-15, -11.5, 0.5, 4]) clumps.push([x + (rR() - 0.5) * 2, z + rR() * 2]);
  clumps.forEach(([cx, cz]) => { for (let k = 0; k < 16; k++) { const a = rR() * 6.28, rr = rR() * 3; reeds.push({ x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr, h: 1.4 + rR() * 1.8, ph: rR() * 6, c: rR() < 0.6 ? 0x9fae5a : 0xd8c07a }); } });
  const reedMesh = instBoxes(scene, kit.mat(0xffffff, { unique: true }), reeds.map(r => ({ p: [r.x, r.h / 2, r.z], s: [0.08, r.h, 0.08], c: r.c })), false); reedMesh.visible = false;
  const visitorsOut = [];
  for (let k = 0; k < 16; k++) visitorsOut.push({ p: kit.person(scene, [0, 0.5, 0], 1), x: -6 + ((k % 2) ? 1.5 : -1.5), z0: k * 5.5 });

  // prize confetti (S18)
  const rC = rng(2012), conf = [];
  for (let k = 0; k < 260; k++) conf.push({ x: (rC() - 0.5) * 110, z: (rC() - 0.5) * 70 + 10, ph: rC(), spin: rC() * 8, c: [0xffd24a, 0xff6b3d, 0x4f8fd6, 0x6cc3a0, 0xffffff][k % 5] });
  const confMesh = instBoxes(scene, kit.mat(0xffffff, { unique: true, emissive: 0x222222 }), conf.map(c => ({ p: [0, -10, 0], s: [0.9, 0.05, 0.6], c: c.c })), false); confMesh.visible = false;
  const lblPrize = kit.label(scene, 'PRITZKER PRIZE 2012', [0, 38, 0], 6, { color: '#ffd24a' }); lblPrize.visible = false;

  // titles: title 9 high at y=topY+26 (bottom +21.5), sub 4.5 high at y=topY+10 (top +12.25): gap 9.25 >= one label height
  const title = kit.label(scene, 'NINGBO HISTORY MUSEUM', [0, topY + 26, 0], 9); title.visible = false;
  const sub = kit.label(scene, 'Wang Shu · 2008', [0, topY + 10, 0], 4.5); sub.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  on(t => {
    focusSun(t >= T0(5) && t < T0(12) ? 120 : 0, t >= T0(5) && t < T0(12) ? 0 : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0 demolition: houses crumple, dust puffs, rubble piles rise
    houses.forEach(hs => {
      const k = prog(t, hs.tc, 0.55, ease.in);
      hs.g.visible = k < 1;
      if (hs.g.visible) { hs.g.scale.y = 1 - 0.85 * k; hs.g.rotation.z = 0.25 * k * (hs.x > 0 ? 1 : -1); hs.g.position.y = -0.4 * k; }
      const dk = clamp((t - hs.tc) / 1.6);
      hs.dust.forEach((m, j) => { m.visible = dk > 0 && dk < 1; if (m.visible) { const s = (1.0 + j * 0.4) * Math.sin(dk * Math.PI) * 0.9; m.scale.setScalar(Math.max(0.01, s)); m.position.y = 1 + dk * 3; } });
    });
    const collect = prog(t, T0(5) + 0.3, D(5) - 0.4, ease.inOut);
    const jump = t >= T0(4) && t < T0(5) ? Math.abs(Math.sin((t - T0(4)) * 9)) * 1.4 * (1 - prog(t, T0(4), 1.1)) : 0;
    pieces.forEach((p, i) => {
      const hs = houses[p.n];
      let k = prog(t, hs.tc + 0.1, 0.3, ease.out) * (1 - collect);
      if (inSite(hs) && t >= T0(1)) k = 0;
      if (t >= T0(12)) k = 0;
      const fly = 1 - prog(t, hs.tc + 0.05, 0.75, ease.in);           // 1 = still in the air
      _o.position.set(hs.x + p.off[0] * (1 + fly * 1.6), p.off[1] * k + fly * (hs.h + 1 + (i % 7) * 0.6) + (k > 0 ? jump * (0.5 + (i % 5) * 0.2) : -10), hs.z + p.off[2] * (1 + fly * 2.2));
      _o.rotation.set(fly * (i % 4), p.r + fly * 3, jump * (i % 3 - 1) * 0.5 + fly * (i % 3)); _o.scale.set(...p.s).multiplyScalar(Math.max(0.001, k)); _o.updateMatrix(); rubble.setMatrixAt(i, _o.matrix);
    });
    rubble.instanceMatrix.needsUpdate = true;
    dozers.forEach((dz, n) => { dz.g.visible = t < T0(3); const x = dz.x0 + dz.v * t; dz.g.position.set(x, 0, dz.z); dz.g.position.y = Math.abs(Math.sin(t * 14 + n)) * 0.08; });
    trucks.forEach(tr => {
      const on5 = t >= T0(3) && t < T0(6);
      tr.g.visible = on5; if (!on5) return;
      const u = ((t - T0(3)) * 0.12 + tr.n * 0.25) % 1;
      tr.g.position.set(lerp(-60, SP.x - 10, u), 0, 40 + tr.n * 3.5 - 6); tr.g.rotation.y = 0;
      tr.g.userData.bed.rotation.z = u > 0.85 ? (u - 0.85) / 0.15 * 0.8 : 0;
    });
    crowd0.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4); p.position.x = -30 + (((n * 2.1 + t * (1.4 + (n % 4) * 0.3)) % 60) + 60) % 60; });
    villager.visible = t >= T0(3) && t < T0(4);
    vis(homeBub, t, T0(3) + 0.7, T0(4)); if (homeBub.visible) pop(homeBub, t, T0(3) + 0.7);

    // S1 glass box rises, S4 shatters
    const rise = prog(t, T0(1) + 0.2, 1.6, ease.out);
    glassGrp.visible = t >= T0(1) && t < T0(5) + 0.6;
    glassGrp.scale.y = Math.max(0.001, rise);
    const sh = clamp((t - (T0(4) + 0.12)) / 1.4);
    glassCore.visible = sh < 0.25;
    panes.forEach((p, i) => {
      const tt = Math.max(0, t - (T0(4) + 0.12 + p.rnd[2] * 0.25));
      const v = 9 + p.rnd[0] * 10;
      _o.position.set(p.p[0] + p.n[0] * v * tt + (p.rnd[1] - 0.5) * 6 * tt, p.p[1] + 4 * tt - 9.8 * tt * tt, p.p[2] + p.n[1] * v * tt + (p.rnd[1] - 0.5) * 6 * tt);
      _o.rotation.set(tt * 4 * p.rnd[0], tt * 3, tt * 5 * p.rnd[1]); _o.scale.set(...p.s); if (_o.position.y < -1) _o.scale.setScalar(0.001);
      _o.updateMatrix(); paneMesh.setMatrixAt(i, _o.matrix);
    });
    paneMesh.instanceMatrix.needsUpdate = true;

    // S5 stockpile fills, bricks rain in
    stockMesh.visible = fallMesh.visible = t >= T0(4) && t < T0(7);
    stockMesh.count = Math.floor(stock.length * clamp(0.08 + prog(t, T0(5), D(5), ease.linear) * 0.92));
    fall.forEach((f, i) => {
      const u = (t * 0.7 + f.ph) % 1, y = 22 * (1 - u);
      _o.position.set(f.x, y, f.z); _o.rotation.set(f.spin * u, f.spin * u * 0.5, 0); _o.scale.set(...f.s); _o.updateMatrix(); fallMesh.setMatrixAt(i, _o.matrix);
    });
    fallMesh.instanceMatrix.needsUpdate = true;
    const tMil = at(/million/i, T0(5)) ?? T0(5) + 1.5, tOld = at(/thousand/i, T0(5)) ?? T0(5) + 3.6;
    vis(lblMillion, t, tMil - 0.1, tOld - 0.15); if (lblMillion.visible) pop(lblMillion, t, tMil - 0.1);
    vis(lblOld, t, tOld - 0.1, T0(6)); if (lblOld.visible) pop(lblOld, t, tOld - 0.1);

    // S6 neat wall wobbles and topples
    neatG.visible = t >= T0(6) - 0.01 && t < T0(7);
    if (neatG.visible) {
      const tf = T0(6) + 1.7;
      neat.forEach(b => {
        const g = clamp((t - tf - (8 - b.row) * 0.03 - b.k * 0.15) / 1.2), wob = t < tf ? Math.sin((t - T0(6)) * 11 + b.row) * 0.04 * b.row * prog(t, T0(6) + 0.4, 1.2) : 0;
        b.m.position.set(b.x + wob * 3 + g * (b.k - 0.3) * 3, Math.max(b.hh / 2, b.y0 + b.hh / 2 - 9.8 * Math.pow(g * 1.2, 2) * 0.6), g * (1.5 + b.row * 0.35) * (1 + b.k));
        b.m.rotation.set(g * 2 * b.k, 0, (b.k - 0.5) * 0.12 + wob + g * (b.k - 0.5) * 3);
      });
    }
    mason0.visible = neatG.visible;
    vis(uhoh, t, T0(6) + 1.9, T0(7)); if (uhoh.visible) pop(uhoh, t, T0(6) + 1.9);

    // S7-S9 wapan wall grows by hand, then a colour wave runs through the 20+ kinds
    wapG.visible = yardOn(t);
    const grow = t < T0(8) ? 0.06 : 0.06 + 0.94 * prog(t, T0(8), D(8) + 0.3, ease.linear);
    const topRow = wy * grow;
    wapMesh.count = wap.filter(b => b.y < topRow).length;
    scaffold.position.y = Math.min(topRow, WH - 1.2);
    backing.scale.y = Math.max(0.01, Math.min(1, (topRow + 0.3) / WH)); backing.position.y = backing.scale.y * WH / 2;
    masons.forEach((m, n) => { m.position.x = -5 + n * 5 + Math.sin(t * 2.2 + n * 2) * 1.6; m.rotation.y = Math.sin(t * 3 + n) * 0.6; });
    if (t >= T0(9) - 0.05 && t < T0(10) + 0.5) {
      wap.forEach((b, i) => {
        const ph = (t - T0(9)) * 3.2 - (b.band % 20) * 0.22;
        const bump = ph > 0 && ph < 1 ? Math.sin(ph * Math.PI) : 0;
        _o.position.set(b.p[0], b.p[1], b.p[2] + bump * 0.6); _o.rotation.set(0, 0, b.rz || 0); _o.scale.set(b.s[0], b.s[1], b.s[2]).multiplyScalar(1 + bump * 0.25); _o.updateMatrix(); wapMesh.setMatrixAt(i, _o.matrix);
      });
      wapMesh.instanceMatrix.needsUpdate = true;
    }
    vis(lblWapan, t, T0(8) + 0.4, T0(9)); if (lblWapan.visible) pop(lblWapan, t, T0(8) + 0.4);
    const t20 = at(/^20/, T0(9) - 0.3) ?? T0(9) + 0.3;
    vis(lbl20, t, t20, T0(10)); if (lbl20.visible) pop(lbl20, t, t20);

    // S10-S11 concrete, bamboo formwork peels off
    conc.visible = critic.visible = yardOn(t) && t >= T0(9);
    conc.material = t >= T0(11) + 0.9 ? bambooConcMat : concreteMat;
    vis(meh, t, T0(10) + 0.9, T0(11)); if (meh.visible) pop(meh, t, T0(10) + 0.9);
    poles.forEach((p, n) => {
      const tin = T0(11) + 0.1 + n * 0.008, tout = T0(11) + 1.0 + n * 0.035;
      p.m.visible = t >= tin && t < T0(12) && yardOn(t);
      if (!p.m.visible) return;
      const kin = prog(t, tin, 0.35, ease.out), kout = prog(t, tout, 0.7, ease.in);
      p.m.position.set(CX + p.x, (1 - kin) * 9 - kout * 0.0, CZ + 0.52 + kout * 1.4); p.m.rotation.x = kout * 1.45;
    });

    // S12-S14 museum: base rises, the mountain grows, valleys open
    museum.visible = t >= T0(12);
    base.scale.y = Math.max(0.001, prog(t, T0(12), 0.85, ease.out));
    masses.forEach((m, n) => {
      const k = prog(t, T0(13) + 0.1 + n * 0.35, 1.0, ease.back);
      m.g.scale.y = Math.max(0.001, k); m.g.visible = t >= T0(13);
      m.g.position.x = m.close * (1 - prog(t, T0(14) + 0.2, 1.4, ease.inOut));
    });
    stairs.forEach((g, n) => {
      g.visible = t >= T0(14) + 1.0; g.scale.y = Math.max(0.01, prog(t, T0(14) + 1.0 + n * 0.25, 0.7, ease.out));
      g.userData.climbers.forEach((c, j) => { const u = ((t * 0.12 + j * 0.25 + n * 0.1) % 1), s = u * 15; c.position.set((j % 2 ? 0.7 : -0.7), 0.6 * (Math.floor(s) + 1), 28 - s * 2.3); });
    });
    const t24 = at(/^24/, T0(13)) ?? T0(13) + 2.9;
    [lbl24, dimRod, dimTop].forEach(o => vis(o, t, t24 - 0.3, T0(14)));
    if (lbl24.visible) pop(lbl24, t, t24 - 0.3);
    if (dimRod.visible) kit.growRod(dimRod, prog(t, t24 - 0.3, 0.5, ease.out));
    vis(lblValleys, t, T0(14) + 1.4, T0(15)); if (lblValleys.visible) pop(lblValleys, t, T0(14) + 1.4);

    // S15 tunnel walk
    inside.visible = t >= T0(15) && t < T0(16);
    visitors.forEach((v, k) => { const z = v.z0 - (t - T0(15)) * 2.6; v.p.position.set(v.x + Math.sin(k * 3) * 0.3, 0.1 + Math.abs(Math.sin(t * 8 + k)) * 0.06, z); v.p.visible = z > -24; });
    atrCrowd.forEach((p, n) => { p.position.x = -20 + (((n * 1.7 + t * (0.8 + (n % 3) * 0.3)) % 28) + 28) % 28; });
    vis(lbl30, t, T0(15) + 0.5, T0(16)); if (lbl30.visible) pop(lbl30, t, T0(15) + 0.5);

    // S16 Gus moves into the gap; S19-S20 sits on the summit
    let gusOn = false;
    const mB = masses[1];
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16) + 0.2, 1.5, ease.out);
      gus.position.set(GAP.x + lerp(26, 0, k), GAP.y - 0.7 + lerp(10, 0, k), GAP.z + lerp(14, 0.35, k));
      gus.rotation.y = k < 0.98 ? -0.6 - Math.PI / 2 : -Math.PI / 2 + Math.sin(t * 3) * 0.3; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(19) + 0.5) {
      gusOn = true; const sx = 0, sz = -10, sy = massTop(mB, sx, sz); const k = prog(t, T0(19) + 0.5, 1.6, ease.out);
      gus.position.set(sx + lerp(-30, 0, k), sy + lerp(20, 0, k), sz + lerp(25, 0, k)); gus.rotation.y = -Math.PI / 2 + 0.5 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      nextBub.position.set(sx + 0.8, sy + 2.2, sz + 0.5);
    }
    gus.visible = gusOn;
    const tEx = T0(16) + 1.9;
    vis(lblExhibit, t, tEx, T0(17)); if (lblExhibit.visible) pop(lblExhibit, t, tEx);
    vis(nextBub, t, T0(20) + 0.5, 1e9); if (nextBub.visible) pop(nextBub, t, T0(20) + 0.5);

    // S17+ lake, reeds, causeway, visitors; S18 confetti
    const lk = prog(t, T0(17) + 0.2, 1.8, ease.out);
    lake.visible = t >= T0(17); lake.scale.set(Math.max(0.01, lk), Math.max(0.01, lk), 1);
    causeway.visible = t >= T0(17);
    reedMesh.visible = t >= T0(17);
    if (reedMesh.visible) {
      const rk = prog(t, T0(17) + 0.8, 1.2, ease.out);
      reeds.forEach((r, i) => {
        const sw = Math.sin(t * 2.2 + r.ph + r.x * 0.05) * 0.18;
        _o.position.set(r.x, 0, r.z); _o.rotation.set(sw, 0, sw * 0.6); _o.scale.set(0.08, Math.max(0.01, r.h * rk), 0.08); _o.updateMatrix();
        _o.matrix.multiply(new THREE.Matrix4().makeTranslation(0, 0.5, 0)); reedMesh.setMatrixAt(i, _o.matrix);
      });
      reedMesh.instanceMatrix.needsUpdate = true;
    }
    visitorsOut.forEach((v, k) => { v.p.visible = t >= T0(17); const z = 108 - (((v.z0 + t * 1.6) % 80) + 80) % 80; v.p.position.set(v.x, 0.5, z); });
    confMesh.visible = t >= T0(18) && t < T0(19) + 0.5;
    if (confMesh.visible) {
      conf.forEach((c, i) => { const u = ((t - T0(18)) * 0.35 + c.ph) % 1; _o.position.set(c.x + Math.sin(t * 2 + c.ph * 9) * 2, 44 * (1 - u), c.z); _o.rotation.set(t * c.spin, t * c.spin * 0.7, 0); _o.scale.set(0.9, 0.05, 0.6); _o.updateMatrix(); confMesh.setMatrixAt(i, _o.matrix); });
      confMesh.instanceMatrix.needsUpdate = true;
    }
    const t12 = at(/^2012/, T0(18) - 0.3) ?? T0(18) + 0.1;
    vis(lblPrize, t, t12, T0(19)); if (lblPrize.visible) pop(lblPrize, t, t12);

    // S19 titles
    vis(title, t, T0(19) + 0.6, T0(19) + 2.8); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(19) + 2.8); if (sub.visible) pop(sub, t, T0(19) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const sB = { x: 0, z: -10, y: massTop(masses[1], 0, -10) };
  dir.follow(0, (t, u) => { const cx = BX0 - 13 + 13 * t; return { pos: [cx, 2.6 + u * 1.2, LANE + 9.5], look: [cx + 11, 2.2, LANE - 3] }; })
    .add({ t0: T0(1), from: { pos: [-62, 3, 52], look: [-10, 10, 10] }, to: { pos: [-45, 18, 62], look: [0, 18, 0] }, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [-48, 5, 62], look: [-30, 2.5, 44] }, to: { pos: [-22, 4, 58], look: [-28, 2.5, 44] }, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [40, 12, 88], look: [0, 16, 0] }, to: { pos: [62, 18, 82], look: [10, 14, 0] }, push: 0.05 })
    .add({ t0: T0(5), from: { pos: [SP.x - 36, 6, SP.z + 34], look: [SP.x - 8, 5, SP.z] }, to: { pos: [SP.x - 8, 14, SP.z + 30], look: [SP.x, 7, SP.z] } })
    .add({ t0: T0(6), from: { pos: [YX - 9, 3.5, YZ + 36], look: [YX, 2, YZ + 26] }, to: { pos: [YX + 7, 2.6, YZ + 34], look: [YX, 1.6, YZ + 26] }, push: 0.05 })
    .add({ t0: T0(7), from: { pos: [YX - 10, 4, YZ + 9], look: [YX - 3, 2, YZ] }, to: { pos: [YX + 6, 6, YZ + 13], look: [YX, 4, YZ] } })
    .add({ t0: T0(9), orbit: { center: [YX, 0, YZ], radius: 15, radius2: 12, height: 6, height2: 4.5, a0: 0.9, a1: -0.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [CX - 16, 2.5, CZ + 7], look: [CX - 8, 3, CZ] }, to: { pos: [CX + 2, 4, CZ + 11], look: [CX, 3.4, CZ] }, push: 0.05 })
    .add({ t0: T0(12), from: { pos: [64, 4, 52], look: [20, 6, 20] }, to: { pos: [40, 10, 50], look: [0, 10, 20] }, push: 0.05 })
    .add({ t0: T0(13), from: { pos: [30, 7, 54], look: [0, 12, 18] }, to: { pos: [-18, 14, 64], look: [-38, 13, 26] }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(14), from: { pos: [8, 52, 92], look: [8, 18, 10] }, to: { pos: [14, 34, 54], look: [8, 18, 6] }, drift: 0.35 })
    .follow(T0(15), (t, u) => { const z = lerp(29.4, -3, ease.cruise(u)); return { pos: [-6 + Math.sin(u * 3) * 0.3, 1.9 + u * 0.8, z], look: [-6 + u * 2, 2.2 + u * 2.2, z - 12] }; })
    .add({ t0: T0(16), from: { pos: [GAP.x + 16, GAP.y + 4, GAP.z + 20], look: [GAP.x + 2, GAP.y, GAP.z] }, to: { pos: [GAP.x + 3, GAP.y + 0.8, GAP.z + 7.5], look: [GAP.x, GAP.y, GAP.z] }, push: 0, drift: 0.25 })
    .add({ t0: T0(17), from: { pos: [-9.8, 2.2, 104], look: [-8, 4, 60] }, to: { pos: [-9.8, 4.5, 48], look: [-4, 10, 20] }, push: 0, drift: 0.15 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 38, height2: 26, a0: 1.0, a1: 0.2, lookY: 18 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [-90, 22, 130], look: [0, 22, 0] }, to: { pos: [sB.x - 6, sB.y + 3.5, sB.z + 9], look: [sB.x, sB.y + 1, sB.z] }, ease: ease.inOut, push: 0, drift: 0.35 });

  const punches = [T0(2), T0(4), at(/million/i, T0(5)), at(/thousand/i, T0(5)), T0(7), at(/^20/, T0(9) - 0.3), at(/^24/, T0(13)), T0(12), at(/^30/, T0(15)), T0(16) + 1.9, at(/^2012/, T0(18) - 0.3), T0(19) + 0.6];
  dir.punch(punches.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  houses.filter(h => h.z === LANE || Math.abs(h.z - LANE) < 1.5).forEach(h => h.tc > 0 && h.tc < T0(1) && sfx.push({ t: h.tc + 0.3, type: 'thud' }));
  [T0(3) + 0.7, at(/million/i, T0(5)), at(/thousand/i, T0(5)), T0(6) + 1.9, T0(8) + 0.4, T0(10) + 0.9, T0(14) + 1.4, T0(15) + 0.5, T0(16) + 1.9, T0(19) + 0.6, T0(20) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.12, type: 'thud' }, { t: T0(13) + 1.2, type: 'thud' }, { t: T0(11) + 1.0, type: 'ding' }, { t: (at(/^2012/, T0(18) - 0.3) ?? T0(18)), type: 'ding' });

  console.error(`ningbo: ${houses.length} houses, ${wap.length} wapan pieces, ${reeds.length} reeds`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
