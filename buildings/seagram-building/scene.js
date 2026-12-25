// Seagram Building — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit ≈ 1 m. Park Avenue runs north-south (along z) at x 22..62.
// The lot sits on the west side of Park Ave, x -45..15, z -45..45 (52nd St to the south, 53rd to the north).
// The tower: x -41..-15, z -22.5..22.5, set back 30 m (≈ 100 ft) behind an open plaza.
import { instBoxes, cab } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;

  const ASPH = 0x5f6368, WALK = 0xd6d2ca, GRANITE = 0xd8aaa0, MARBLE = 0x5f8a78;
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);

  // ---------------- streets ----------------
  pl(scene, -1200, -1200, 1200, 1200, 0.0, WALK);
  pl(scene, 22, -1200, 62, 1200, 0.04, ASPH);                         // Park Avenue
  const medTrees = [];
  for (let z = -1200; z < 1200; z += 46) kit.box(scene, [6, 0.6, 38], 0x8b8f86, [42, 0, z + 23]);   // median planters
  for (let z = -1190; z < 1190; z += 46) { kit.box(scene, [5.2, 0.15, 36], P.grass, [42, 0.6, z + 23]); }
  for (let z = -420; z < 420; z += 23) medTrees.push(kit.tree(scene, [42, 0.6, z + 11], 0.9));
  const streetZ = []; for (let j = -6; j <= 5; j++) streetZ.push(45 + 102 * j);  // street north edges (12 m wide), blocks are 90 m
  for (const z of streetZ) pl(scene, -1200, z, 1200, z + 12, 0.04, ASPH);
  pl(scene, -170, -1200, -150, 1200, 0.045, ASPH);                     // Madison
  pl(scene, 250, -1200, 268, 1200, 0.045, ASPH);                       // Lexington
  const dash = [];
  for (const x of [30.5, 53.5]) for (let z = -900; z < 900; z += 9) dash.push({ p: [x, 0.06, z], s: [0.22, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  const xw = [];                                                       // crosswalks at 52nd / 53rd
  for (const z of [43, -43]) for (let x = 23; x < 62; x += 1.8) xw.push({ p: [x, 0.07, z], s: [1, 0.02, 3] });
  instBoxes(scene, kit.mat(0xffffff), xw, false);

  // ---------------- Manhattan filler ----------------
  const cityA = [], cityB = [], cityG = [], rC = rng(1958);
  const frontage = [];                         // Park Ave frontage towers that pull back in 1961
  const blockZ = j => [-45 + 102 * j, 45 + 102 * j];
  const addBld = (x0, x1, z0, z1, h) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [x1 - x0, h, z1 - z0] });
    if (h > 20) for (let y = 4; y < h - 2; y += 4) cityG.push({ p: [cx, y, cz], s: [x1 - x0 + 0.5, 1.4, z1 - z0 + 0.5] });
  };
  for (let j = -6; j <= 6; j++) {
    const [bz0, bz1] = blockZ(j);
    for (const [ax0, ax1] of [[-560, -172], [-148, 21], [70, 248], [270, 640]]) {
      for (let x = ax0 + 2; x < ax1 - 8;) {
        const w = Math.min(ax1 - x, 18 + rC() * 26); const x0 = x, x1 = x + w - 1.5; x += w;
        if (j === 0 && x1 > -48 && x0 < 22) continue;                 // our lot
        const nearPark = (ax0 === -148 && x1 > 0) || (ax0 === 70 && x0 < 75);
        const rows = 2;
        for (let r = 0; r < rows; r++) {
          const z0 = bz0 + 1 + r * 45, z1 = z0 + 43;
          const d = Math.hypot((x0 + x1) / 2 - 20, (z0 + z1) / 2);
          let h = 18 + Math.pow(rC(), 1.7) * (d < 300 ? 110 : 150);
          if (j === 0 && ax0 === 70) { addBld(x0, x1, z0, z1, 9 + rC() * 6); continue; }   // low club houses across the avenue
          if (nearPark && Math.abs(j) <= 3) { frontage.push({ x0, x1, z0, z1, h: 40 + rC() * 90, side: ax0 === 70 ? 1 : -1, j }); continue; }
          addBld(x0, x1, z0, z1, h);
        }
      }
    }
  }
  const cityGrp = new THREE.Group(); scene.add(cityGrp);
  instBoxes(cityGrp, kit.mat(0xc9c6bf), cityA); instBoxes(cityGrp, kit.mat(0xb7bcc3), cityB); instBoxes(cityGrp, kit.mat(0x7f9fba, { roughness: 0.35 }), cityG, false);
  // frontage towers on Park Ave: individual groups so they can step back in the 1961 beat
  const rF = rng(61);
  frontage.forEach((f, n) => {
    const g = new THREE.Group(); scene.add(g);
    const w = f.x1 - f.x0, d = f.z1 - f.z0;
    kit.box(g, [w, f.h, d], n % 2 ? 0xc9c6bf : 0xb7bcc3, [0, 0, 0]);
    for (let y = 4; y < f.h - 2; y += 4) kit.box(g, [w + 0.5, 1.4, d + 0.5], 0x7f9fba, [0, y, 0], { roughness: 0.35 });
    g.position.set((f.x0 + f.x1) / 2, 0, (f.z0 + f.z1) / 2);
    f.g = g; f.home = g.position.x;
    f.moves = Math.abs(f.j) <= 2 && rF() < 0.75 && !(f.j === 0 && f.side < 0);
    if (f.moves) {
      const p = new THREE.Group(); scene.add(p);
      const px = f.side > 0 ? f.x0 + 11 : f.x1 - 11;
      kit.box(p, [20, 0.25, d - 4], GRANITE, [0, 0, 0]);
      kit.tree(p, [0, 0.25, -d / 4], 1.1); kit.tree(p, [0, 0.25, d / 4], 1.1);
      p.position.set(px, 0, (f.z0 + f.z1) / 2); p.visible = false; f.plaza = p;
    }
  });

  // ---------------- traffic + people ----------------
  const cars = [], rCar = rng(7);
  const lanes = [[26, 1], [30.5, 1], [35, 1], [49, -1], [53.5, -1], [58, -1]];
  for (let n = 0; n < 48; n++) {
    const [x, dir] = lanes[n % 6];
    const isCab = rCar() < 0.6;
    const g = isCab ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    g.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    cars.push({ g, x, dir, z0: rCar() * 900, v: 9 + rCar() * 6 });
  }
  const xCars = [];
  for (let n = 0; n < 10; n++) { const g = cab(kit, scene, n % 3 ? 0xf5c518 : P.cars[n]); const z = n % 2 ? 49 : -49 - 6 + 9; g.rotation.y = n % 2 ? 0 : Math.PI; xCars.push({ g, z: n % 2 ? 49 : -55, dir: n % 2 ? 1 : -1, x0: n * 80, v: 8 + n % 3 }); }
  const walkers = [], rW = rng(11);
  for (let n = 0; n < 90; n++) { const side = n % 2; walkers.push({ p: kit.person(scene, [0, 0, 0]), x: side ? 16.5 + rW() * 4.5 : 63 + rW() * 5, z0: rW() * 500, v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.6), ph: rW() * 6 }); }

  // ---------------- the 1916 "wedding cake" ----------------
  const TIERS = [[-45, 15, -45, 45, 0, 36], [-41, 11, -39, 39, 36, 22], [-37, 7, -33, 33, 58, 22], [-30, 0, -22.5, 22.5, 80, 64], [-22, -8, -12, 12, 144, 10]];
  const stoneMat = kit.mat(0xddd0b8, { unique: true, transparent: true });
  const bandMat = kit.mat(0x4e6378, { unique: true, roughness: 0.4, transparent: true });
  const ghostMat = kit.mat(0xff6b3d, { unique: true, transparent: true, opacity: 0.32, emissive: 0xff6b3d, emissiveIntensity: 0.25 });
  const geoUp = (w, d) => { const g = new THREE.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return g; };
  const tiers = [], ghosts = [], insides = [];
  TIERS.forEach(([x0, x1, z0, z1, y0, h], n) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const g = new THREE.Group(); g.position.set(cx, y0, cz); scene.add(g);
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: stoneMat });
    for (let y = 2.4; y < h - 1; y += 4) kit.box(g, [w + 0.3, 1.5, d + 0.3], 0, [0, y, 0], { material: bandMat });
    if (n < 4) kit.box(g, [w + 0.8, 0.8, d + 0.8], 0xcbbd9f, [0, h - 0.4, 0]);   // cornice on each step
    tiers.push(g); g.visible = false;
    const gh = new THREE.Mesh(geoUp(w + 1.2, d + 1.2), ghostMat); gh.position.set(cx, y0, cz); scene.add(gh); ghosts.push(gh); gh.visible = false;
    // inside floors for the x-ray beat
    const ins = new THREE.Group(); scene.add(ins); ins.visible = false;
    for (let y = y0 + 4; y < y0 + h - 2; y += 8) {
      kit.box(ins, [w - 2, 0.4, d - 2], 0x6b6e73, [cx, y, cz]);
      for (let p = 0; p < 3; p++) kit.person(ins, [cx - 4 + p * 4, y + 0.4, cz + (p - 1) * 3], 1.3);
    }
    insides.push(ins);
  });
  const sadA = kit.bubble(scene, 'So dark…', [-15, 22, 0], 5.5), sadB = kit.bubble(scene, 'Tiny office!', [-15, 96, 0], 5.5);
  [sadA, sadB].forEach(b => (b.visible = false));

  // ---------------- lot: quarter highlight + "no height limit" column ----------------
  const LOT = [-45, 15, -45, 45];
  const lotBase = kit.box(scene, [60, 0.2, 90], 0xc9c3b8, [-15, 0, 0]); lotBase.receiveShadow = true;
  const TX0 = -41, TX1 = -15, TZ = 22.5, TW = TX1 - TX0, TD = 2 * TZ, TCX = (TX0 + TX1) / 2;
  const gridLines = [];
  for (const x of [-45, -15, 15]) gridLines.push(kit.rod(scene, [x, 0.35, -45], [x, 0.35, 45], 0.4, 0xffffff));
  for (const z of [-45, 0, 45]) gridLines.push(kit.rod(scene, [-45, 0.35, z], [15, 0.35, z], 0.4, 0xffffff));
  gridLines.forEach(r => (r.visible = false));
  const quarter = kit.box(scene, [TW, 0.3, TD], 0, [TCX, 0.2, 0], { material: ghostMat.clone() }); quarter.material.opacity = 0.75; quarter.visible = false;
  const column = kit.box(scene, [TW, 1, TD], 0, [TCX, 0, 0], { material: ghostMat }); column.castShadow = false; column.visible = false;
  column.geometry = geoUp(TW, TD); column.position.y = 0;
  const lblQuarter = kit.label(scene, '1/4', [TCX, 22, 0], 16); lblQuarter.visible = false;

  // ---------------- the tower ----------------
  const LB = 8, FH = 4, NF = 37, TOP = LB + NF * FH;          // 156 m
  const glassMat = kit.mat(0x9fb4c4, { unique: true, roughness: 0.25, metalness: 0.2, transparent: true });
  const spandMat = kit.mat(0x8a8f96, { unique: true, roughness: 0.5, metalness: 0.2, transparent: true });
  const bronzeMat = kit.mat(0x8f6c42, { unique: true, roughness: 0.35, metalness: 0.55, transparent: true });
  const lightMat = kit.mat(0xfff1cf, { unique: true, emissive: 0xffd58a, emissiveIntensity: 0 });
  const towerG = new THREE.Group(); scene.add(towerG);
  // lobby: recessed glass + exposed bronze-clad columns
  kit.box(towerG, [TW - 7, LB, TD - 7], 0, [TCX, 0, 0], { material: glassMat });
  const lobbyCols = [];
  for (let k = 0; k <= 5; k++) for (const x of [TX0 + 0.6, TX1 - 0.6]) lobbyCols.push(kit.box(towerG, [1.1, LB, 1.1], 0, [x, 0, -TZ + 0.6 + k * (TD - 1.2) / 5], { material: bronzeMat }));
  for (let k = 1; k <= 2; k++) for (const z of [-TZ + 0.6, TZ - 0.6]) lobbyCols.push(kit.box(towerG, [1.1, LB, 1.1], 0, [TX0 + k * TW / 3, 0, z], { material: bronzeMat }));
  kit.box(towerG, [TW - 6, 0.5, TD - 6], 0xf3efe5, [TCX, LB - 0.5, 0]);          // lobby ceiling
  const upper = new THREE.Group(); upper.position.y = LB; towerG.add(upper);
  const UH = NF * FH;
  kit.box(upper, [TW - 0.6, UH, TD - 0.6], 0, [TCX, 0, 0], { material: glassMat });
  const spands = [];
  for (let f = 0; f < NF; f++) spands.push(kit.box(upper, [TW + 0.2, 1.1, TD + 0.2], 0, [TCX, f * FH, 0], { material: spandMat }));
  kit.box(upper, [TW + 0.3, 7, TD + 0.3], 0, [TCX, UH - 7, 0], { material: spandMat });   // mechanical crown band
  kit.box(upper, [TW + 0.6, 0.6, TD + 0.6], 0, [TCX, UH, 0], { material: bronzeMat });
  const lights = [];
  for (let f = 1; f < NF - 1; f++) lights.push(kit.box(upper, [TW - 0.5, 0.35, TD - 0.5], 0, [TCX, f * FH - 0.45, 0], { material: lightMat }));
  lights.forEach(l => { l.castShadow = false; l.visible = false; });
  // bronze I-beam mullions (instanced web + flange), growing from the bottom
  const mullBase = [];
  for (let k = 1; k < 32; k++) { const z = -TZ + k * TD / 32; mullBase.push({ x: TX1 + 0.3, z, ax: 'x', s: 1 }, { x: TX0 - 0.3, z, ax: 'x', s: -1 }); }
  for (let k = 1; k < 18; k++) { const x = TX0 + k * TW / 18; mullBase.push({ x, z: TZ + 0.3, ax: 'z', s: 1 }, { x, z: -TZ - 0.3, ax: 'z', s: -1 }); }
  mullBase.forEach(m => (m.d = m.ax === 'x' ? Math.abs(m.z) / TZ : Math.abs(m.x - TCX) / (TW / 2)));
  const NM = mullBase.length;
  const webIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bronzeMat, NM), flIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bronzeMat, NM);
  webIM.castShadow = flIM.castShadow = true; webIM.frustumCulled = flIM.frustumCulled = false; upper.add(webIM, flIM);
  const _o = new THREE.Object3D();
  const setMullions = k => {
    mullBase.forEach((m, i) => {
      const kk = typeof k === 'function' ? k(m, i) : k, h = Math.max(0.001, UH * kk);
      const out = m.ax === 'x' ? [m.s, 0] : [0, m.s];
      _o.position.set(m.x + out[0] * 0.18, h / 2, m.z + out[1] * 0.18); _o.scale.set(m.ax === 'x' ? 0.4 : 0.1, h, m.ax === 'x' ? 0.1 : 0.4); _o.updateMatrix(); webIM.setMatrixAt(i, _o.matrix);
      _o.position.set(m.x + out[0] * 0.4, h / 2, m.z + out[1] * 0.4); _o.scale.set(m.ax === 'x' ? 0.08 : 0.3, h, m.ax === 'x' ? 0.3 : 0.08); _o.updateMatrix(); flIM.setMatrixAt(i, _o.matrix);
    });
    webIM.instanceMatrix.needsUpdate = flIM.instanceMatrix.needsUpdate = true;
    webIM.visible = flIM.visible = true;
  };
  setMullions(0);
  // blinds on the Park Avenue (east) face
  const NB = 32, rB = rng(3), blinds = [];
  for (let f = 0; f < NF - 2; f++) for (let k = 0; k < NB; k++) {
    const r = rB();
    blinds.push({ f, k, z: -TZ + (k + 0.5) * TD / NB, ph: rB() * 6, w: 0.4 + rB() * 0.9, mid: 0.3 + rB() * 2.3, q: r < 0.12 ? 0.12 : r < 0.88 ? 1.45 : 2.75, delay: (NF - f) * 0.04 + rB() * 0.25 });
  }
  const blindIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xefe6d2, { roughness: 0.9 }), blinds.length);
  blindIM.castShadow = false; blindIM.frustumCulled = false; upper.add(blindIM); blindIM.visible = false;
  const GAG = blinds.find(b => b.f === 2 && b.k === 16);
  const setBlinds = fn => {
    blinds.forEach((b, i) => {
      const h = b === GAG && gagActive ? 0.001 : fn(b);
      const top = (b.f + 1) * FH;
      _o.position.set(TX1 - 0.12, top - h / 2, b.z); _o.scale.set(0.06, Math.max(0.001, h), TD / NB - 0.12); _o.updateMatrix(); blindIM.setMatrixAt(i, _o.matrix);
    });
    blindIM.instanceMatrix.needsUpdate = true;
  };
  let gagActive = false, blindMode = '';
  const gagGeo = new THREE.BoxGeometry(0.08, 1, TD / NB - 0.12); gagGeo.translate(0, -0.5, 0);
  const gagBlind = new THREE.Mesh(gagGeo, blindIM.material); scene.add(gagBlind); gagBlind.visible = false;
  const gagTop = LB + (GAG.f + 1) * FH;
  gagBlind.position.set(TX1 - 0.05, gagTop, GAG.z);

  // ---------------- steel frame x-ray + concrete fireproofing ----------------
  const frameG = new THREE.Group(); scene.add(frameG); frameG.visible = false;
  const colPos = [];
  for (let k = 0; k <= 5; k++) for (let q = 0; q <= 3; q++) colPos.push([TX0 + 1 + q * (TW - 2) / 3, -TZ + 1 + k * (TD - 2) / 5]);
  const steelMat = kit.mat(0xc8553a, { roughness: 0.6 });
  instBoxes(frameG, steelMat, colPos.map(([x, z]) => ({ p: [x, TOP / 2, z], s: [0.8, TOP, 0.8] })));
  const beamLv = []; for (let y = LB; y < TOP; y += 2 * FH) beamLv.push(y);
  const beamList = y => {
    const L = [];
    for (let q = 0; q <= 3; q++) L.push({ p: [TX0 + 1 + q * (TW - 2) / 3, y, 0], s: [0.5, 0.7, TD - 2] });
    for (let k = 0; k <= 5; k++) L.push({ p: [TCX, y, -TZ + 1 + k * (TD - 2) / 5], s: [TW - 2, 0.7, 0.5] });
    return L;
  };
  beamLv.forEach(y => instBoxes(frameG, steelMat, beamList(y)));
  const concMat = kit.mat(0xb9b6ae, { roughness: 0.95 });
  const sleeveGeo = geoUp(1.7, 1.7);
  const sleeves = colPos.map(([x, z]) => { const m = new THREE.Mesh(sleeveGeo, concMat); m.position.set(x, 0, z); m.castShadow = true; frameG.add(m); return m; });
  const beamEnc = beamLv.map(y => { const m = instBoxes(frameG, concMat, beamList(y).map(b => ({ p: b.p, s: [b.s[0] + 0.9, 1.4, b.s[2] + 0.9] }))); return m; });
  const lblSteel = kit.label(scene, 'STEEL FRAME', [TX1 + 8, 92, 14], 4.5); lblSteel.visible = false;
  const lblFire = kit.label(scene, 'FIRE CODE', [TX1 + 8, 92, 14], 5, { color: '#ffd2c4', stroke: '#c2341c' }); lblFire.visible = false;

  // ---------------- plaza ----------------
  const plazaG = new THREE.Group(); plazaG.position.set(15, 0, 0); scene.add(plazaG);
  kit.box(plazaG, [60, 0.35, 90], GRANITE, [-30, 0, 0]);
  const ledges = [];
  for (const z of [-44.2, 44.2]) ledges.push(kit.box(scene, [30, 1.0, 1.4], MARBLE, [0, 0, z]));
  const pools = [], jets = [];
  const jetMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, emissive: 0xdff4ff, emissiveIntensity: 0.3 });
  const jetGeo = new THREE.CylinderGeometry(0.12, 0.22, 1, 6); jetGeo.translate(0, 0.5, 0);
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(1, 0, s * 23); scene.add(g);
    kit.box(g, [15, 0.9, 1.2], MARBLE, [0, 0, 11.4]); kit.box(g, [15, 0.9, 1.2], MARBLE, [0, 0, -11.4]);
    kit.box(g, [1.2, 0.9, 24], MARBLE, [7.1, 0, 0]); kit.box(g, [1.2, 0.9, 24], MARBLE, [-7.1, 0, 0]);
    const w = kit.box(g, [13, 0.1, 22], 0, [0, 0.55, 0], { material: kit.mat(P.water, { roughness: 0.2, metalness: 0.2 }) }); w.castShadow = false;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { const j = new THREE.Mesh(jetGeo, jetMat); j.position.set(-4 + a * 4, 0.6, -8.5 + b * 3.4); g.add(j); jets.push({ j, ph: a * 1.3 + b * 0.7 }); }
    pools.push(g);
  }
  const lbl100 = kit.label(scene, '100 FT', [0, 5, 32], 5); lbl100.visible = false;
  const arrow100 = kit.rod(scene, [15, 0.8, 32], [-15, 0.8, 32], 0.35, 0xff6b3d); arrow100.visible = false;
  const lbl38 = kit.label(scene, '38 FLOORS', [TCX, TOP + 12, 0], 9); lbl38.visible = false;
  // plaza visitors
  const rV = rng(58), visitors = [];
  for (let n = 0; n < 34; n++) visitors.push({ p: kit.person(scene, [0, 0, 0]), a: [18 + rV() * 3, -40 + rV() * 80], b: [-12 + rV() * 20, -38 + rV() * 76], ph: rV() * 6, v: 0.08 + rV() * 0.06 });
  // ledge sitters (shorter mannequins on the marble rims)
  const sitters = [];
  const seatSpots = [];
  for (let k = 0; k < 10; k++) seatSpots.push([-13 + k * 2.9, 1.0, -44.2], [-13 + k * 2.9, 1.0, 44.2]);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) seatSpots.push([-5.5 + k * 2.4, 0.9, s * 23 + s * 11.4]);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) seatSpots.push([8.1, 0.9, s * 23 - 9 + k * 4.3]);
  seatSpots.forEach(([x, y, z], n) => { const p = kit.person(scene, [x, y, z]); p.scale.set(1, 0.72, 1); p.visible = false; sitters.push(p); });
  const lunch = kit.bubble(scene, 'Best seat in town!', [8.1, 4.2, 25.6], 2.6); lunch.visible = false;

  // ---------------- labels for later beats ----------------
  const lblBeams = kit.label(scene, 'BRONZE I-BEAMS', [TX1 + 5, 43, -5], 2.4); lblBeams.visible = false;
  const lbl1500 = kit.label(scene, '1,500 t BRONZE', [TX1 + 14, 104, 30], 9); lbl1500.visible = false;
  const lblBlinds = kit.label(scene, 'OPEN · HALF · CLOSED', [TX1 + 6, 86, 4], 3.2); lblBlinds.visible = false;
  const lbl1961 = kit.label(scene, '1961', [100, 120, 40], 26); lbl1961.visible = false;
  const title = kit.label(scene, 'SEAGRAM BUILDING', [TCX, TOP + 36, 0], 15); title.visible = false;
  const sub = kit.label(scene, 'New York · 1958', [TCX, TOP + 19, 0], 8); sub.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const huh = kit.bubble(scene, '?!', [0, 0, 0], 1.3); huh.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  const GUSF = [8.1, 0.9, 27];                      // fountain rim spot for the last shot

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const glassDay = new THREE.Color(0x9fb4c4), glassBronze = new THREE.Color(0x4f4943), spDay = new THREE.Color(0x8a8f96), spBronze = new THREE.Color(0x6b4c2e);
  const setShell = op => {
    for (const m of [glassMat, spandMat, bronzeMat]) { m.opacity = op; m.depthWrite = op > 0.6; }
    blindIM.visible = blindIM.visible && op > 0.6;
  };

  // ---------------- timeline ----------------
  on(t => {
    sun.target.position.set(0, 0, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // traffic + sidewalks
    cars.forEach(c => { const z = -450 + (((c.z0 + c.dir * c.v * t) % 900) + 900) % 900; c.g.position.set(c.x, 0.05, z); });
    xCars.forEach(c => { const x = -300 + (((c.x0 + c.dir * c.v * t) % 600) + 600) % 600; c.g.position.set(x, 0.05, c.z); });
    walkers.forEach(w => { const z = -250 + (((w.z0 + w.v * t) % 500) + 500) % 500; w.p.position.set(w.x, Math.abs(Math.sin(t * 7 + w.ph)) * 0.08, z); });
    medTrees.forEach((tr, n) => (tr.rotation.z = Math.sin(t * 1.6 + n) * 0.04));

    // S0 ghost envelope pops tier by tier; S1 stone tiers grow, ghost fades
    ghosts.forEach((g, n) => {
      const ta = 0.5 + n * 0.4; g.visible = t >= ta && t < T0(1) + 3.8;
      if (g.visible) { const k = prog(t, ta, 0.4, ease.back); g.scale.set(1, Math.max(0.01, k * TIERS[n][5]), 1); g.material.opacity = 0.55 * (1 - prog(t, T0(1) + 2.8, 1.0)); }
    });
    // stone tiers: grow (S1), x-ray (S3), fly apart (S4)
    const tierStarts = [0.2, 1.2, 1.9, 2.6, 3.4].map(x => T0(1) + x);
    const fly = prog(t, T0(4) + 0.05, 1.0, ease.in);
    tiers.forEach((g, n) => {
      g.visible = t >= tierStarts[n] && t < T0(5) + 0.2;
      if (!g.visible) return;
      const k = prog(t, tierStarts[n], n === 3 ? 0.9 : 0.7, ease.out);
      const [x0, x1, z0, z1, y0] = TIERS[n];
      g.scale.set(1 + fly * 0.3, Math.max(0.01, k * (1 - fly)), 1 + fly * 0.3);
      g.position.set((x0 + x1) / 2, y0 * (1 - fly), (z0 + z1) / 2);
    });
    const xr = t >= T0(3) && t < T0(4) + 0.1 ? prog(t, T0(3), 0.5) : 0;
    stoneMat.opacity = 1 - 0.78 * xr; stoneMat.depthWrite = xr < 0.5;
    bandMat.opacity = 1 - 0.85 * xr; bandMat.depthWrite = stoneMat.depthWrite;
    insides.forEach(g => (g.visible = xr > 0.3));
    showPop(sadA, t, T0(3) + 0.6, T0(4)); showPop(sadB, t, T0(3) + 1.4, T0(4));

    // S5 quarter rule
    gridLines.forEach(r => (r.visible = t >= T0(4) + 0.4 && t < T0(6)));
    vis(quarter, t, T0(5) + 0.4, T0(6)); if (quarter.visible) kit.popScale(quarter, prog(t, T0(5) + 0.4, 0.4, ease.back));
    const qAt = at(/quarter/i, T0(5), T0(5) + 3);
    showPop(lblQuarter, t, qAt - 0.1, T0(6));
    column.visible = t >= T0(5) + 0.9 && t < T0(6) + 0.6;
    if (column.visible) { column.scale.y = Math.max(0.01, 320 * prog(t, T0(5) + 0.9, 2.2, ease.inOut)); column.material.opacity = 0.32 * (1 - prog(t, T0(6), 0.6)); }

    // S6 tower: slab slides back 30 m, then rises floor by floor
    const onTower = t >= T0(6);
    towerG.visible = onTower; lotBase.visible = true;
    const slide = prog(t, T0(6) + 0.1, 1.6, ease.inOut);
    towerG.position.x = 30 * (1 - slide);
    upper.scale.y = Math.max(0.02, t < T0(6) ? 0.02 : lerp(0.06, 1, prog(t, T0(6) + 1.7, 3.2, ease.inOut)));
    const hAt = at(/hundred/i, T0(6), T0(6) + 1.5);
    vis(arrow100, t, hAt - 0.2, T0(7)); if (arrow100.visible) kit.growRod(arrow100, prog(t, hAt - 0.2, 0.6, ease.out));
    showPop(lbl100, t, hAt, T0(7));
    const tAt = at(/thirty/i, T0(6), T0(6) + 4);
    showPop(lbl38, t, tAt, T0(7));

    // S7 plaza paving sweeps in from the avenue, pools pop, visitors walk in
    const pave = t < T0(6) ? 0 : prog(t, T0(7) + 0.1, 1.2, ease.out);
    plazaG.visible = pave > 0.01; plazaG.scale.set(Math.max(0.01, pave), 1, 1);
    ledges.forEach(l => (l.visible = pave > 0.6));
    pools.forEach((g, n) => { const k = t < T0(7) ? 0 : prog(t, T0(7) + 1.0 + n * 0.5, 0.5, ease.back); g.visible = k > 0.01; if (g.visible) g.scale.set(k, k, k); });
    jets.forEach(({ j, ph }) => { j.scale.y = 1.6 + 1.1 * Math.abs(Math.sin(t * 3.2 + ph)); });
    visitors.forEach((v, n) => {
      const on = t >= T0(7) + 0.6; v.p.visible = on; if (!on) return;
      const k = clamp((t - (T0(7) + 0.6)) * v.v + 0.5 * Math.sin(v.ph));
      const u = 0.5 - 0.5 * Math.cos(Math.min(1, Math.max(0, k)) * Math.PI + (t * 0.05 + v.ph));
      v.p.position.set(lerp(v.a[0], v.b[0], u), Math.abs(Math.sin(t * 7 + n)) * 0.08 + 0.35, lerp(v.a[1], v.b[1], u));
    });

    // S8 x-ray steel, S9 concrete wraps it
    const xs = t >= T0(8) && t < T0(10) + 0.4 ? prog(t, T0(8), 0.5) * (1 - prog(t, T0(10), 0.4)) : 0;
    frameG.visible = xs > 0.05;
    setShell(1 - 0.88 * xs);
    sleeves.forEach((m, n) => { const k = t < T0(9) ? 0 : prog(t, T0(9) + 0.3 + (n % 6) * 0.08, 2.0, ease.inOut); m.scale.y = Math.max(0.001, TOP * k); m.visible = k > 0.001; });
    beamEnc.forEach((m, n) => (m.visible = t >= T0(9) + 0.4 + n * 0.11));
    showPop(lblSteel, t, T0(8) + 0.6, T0(9)); showPop(lblFire, t, T0(9) + 0.3, T0(10));

    // S11 bronze mullions grow (centre of each face first), S12 tint
    if (t < T0(11)) setMullions(0);
    else if (t < T0(12)) setMullions(m => prog(t, T0(11) + 0.3 + m.d * 2.6, 1.0, ease.out));
    else setMullions(1);
    showPop(lblBeams, t, T0(11) + 1.2, T0(12));
    const tint = prog(t, T0(12) + 0.4, 1.6);
    glassMat.color.copy(glassDay).lerp(glassBronze, tint); spandMat.color.copy(spDay).lerp(spBronze, tint);
    showPop(lbl1500, t, at(/fifteen/i, T0(12), T0(12) + 1.2), T0(13));

    // S14 messy blinds, S15 snap to three positions, S16 Gus gag
    gagActive = t >= T0(16) - 0.05 && t < T0(17);
    blindIM.visible = t >= T0(13) && xs < 0.1;
    if (t >= T0(13) && t < T0(17)) {
      if (t < T0(15) + 0.3) setBlinds(b => clamp(b.mid + 1.2 * Math.sin(t * b.w * 2.2 + b.ph), 0.12, 2.8));
      else setBlinds(b => { const messy = clamp(b.mid + 1.2 * Math.sin((T0(15) + 0.3) * b.w * 2.2 + b.ph), 0.12, 2.8); return lerp(messy, b.q, prog(t, T0(15) + 0.3 + b.delay, 0.3, ease.back)); });
    blindMode = 'live'; } else if (t >= T0(17) && blindMode !== 'final') { blindMode = 'final'; setBlinds(b => b.q); }
    showPop(lblBlinds, t, T0(15) + 1.2, T0(16));

    // Gus: tugs the blind (S16), sits on the fountain rim (S20)
    gagBlind.visible = gagActive;
    let gusOn = false; huh.visible = false;
    if (gagActive) {
      gusOn = true;
      const u = t - T0(16);
      const pull = prog(u, 1.0, 1.3, ease.inOut), snap = u > 2.5;
      const hb = snap ? lerp(2.4, 1.45, prog(u, 2.5, 0.15, ease.out)) : lerp(1.45, 2.4, pull);
      gagBlind.scale.y = hb;
      const bottom = gagTop - hb;
      const fly = prog(u, 0, 1.0, ease.out);
      let gx = lerp(TX1 + 10, TX1 + 1.2, fly), gy = lerp(bottom + 6, bottom - 1.2, fly), gz = GAG.z + lerp(-9, 0, fly);
      gus.rotation.set(0, Math.PI, 0);
      if (snap) {
        const k = prog(u, 2.5, 0.6, ease.out);
        gy = bottom - 1.2 + 2.6 * Math.sin(k * Math.PI) + 0.4 * k; gx = TX1 + 1.2 + 2.5 * k;
        gus.rotation.z = -k * Math.PI * 2;
      }
      gus.position.set(gx, gy, gz); gus.scale.setScalar(1.15);
      gus.userData.flap(t, fly < 0.98 || snap);
      showPop(huh, t, T0(16) + 2.75, T0(17)); huh.position.set(TX1 + 3.6, bottom + 2.6, GAG.z - 0.6);
    } else if (t >= T0(20) - 0.2) {
      gusOn = true; const k = prog(t, T0(20) - 0.2, 1.2, ease.out);
      gus.position.set(GUSF[0] + lerp(18, 0, k), GUSF[1] + lerp(12, 0, k), GUSF[2] + lerp(10, 0, k));
      gus.rotation.set(0, -2.2 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.scale.setScalar(1.1); gus.userData.flap(t, k < 0.98);
      next.position.set(GUSF[0] + 0.2, GUSF[1] + 2.0, GUSF[2]); showPop(next, t, T0(20) + 1.0, 1e9);
    }
    gus.visible = gusOn;

    // S17 ledge sitters
    sitters.forEach((p, n) => { vis(p, t, T0(17) + 0.2 + n * 0.04, 1e9); if (p.visible) { const k = prog(t, T0(17) + 0.2 + n * 0.04, 0.3, ease.back); p.scale.set(k, 0.72 * k, k); p.rotation.y = Math.sin(t * 1.5 + n) * 0.3; } });
    showPop(lunch, t, T0(17) + 1.6, T0(18));

    // S18 1961: Park Avenue neighbours step back behind new plazas
    frontage.forEach((f, n) => {
      if (!f.moves) return;
      const k = prog(t, T0(18) + 0.6 + (n % 7) * 0.25, 1.2, ease.inOut);
      f.g.position.x = f.home + f.side * 22 * k;
      f.plaza.visible = k > 0.4; if (f.plaza.visible) kit.popScale(f.plaza, prog(t, T0(18) + 1.1 + (n % 7) * 0.25, 0.5, ease.back));
    });
    showPop(lbl1961, t, at(/nineteen/i, T0(18), T0(18) + 1.5), T0(19));

    // S19 finale: ceilings glow, titles
    const glow = prog(t, T0(19) + 0.2, 1.4);
    lights.forEach(l => (l.visible = glow > 0.01)); lightMat.emissiveIntensity = 1.4 * glow;
    showPop(title, t, T0(19) + 0.6, T0(20)); showPop(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const gy = LB + (GAG.f + 1) * FH - 1.8;
  dir.add({ t0: 0, from: { pos: [235, 215, 70], look: [-15, 20, 0] }, to: { pos: [82, 92, 16], look: [-15, 55, 0] }, ease: ease.linear, push: 0, drift: 0.6 })
    .add({ t0: T0(1), orbit: { center: [-15, 0, 0], radius: 120, radius2: 105, height: 40, height2: 95, a0: 1.45, a1: 1.05, lookY: 50 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [62, 105, 40], look: [-4, 48, 4] }, to: { pos: [108, 75, 18], look: [-14, 48, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [40, 210, 70], look: [-18, 0, 4] }, to: { pos: [120, 95, 30], look: [-26, 70, 0] }, ease: ease.inOut, push: 0, drift: 0.25 })
    .add({ t0: T0(6), from: { pos: [60, 5, 40], look: [-10, 18, 0] }, to: { pos: [120, 38, 20], look: [-28, 90, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(7), from: { pos: [30, 3.5, 52], look: [0, 1, 20] }, to: { pos: [24, 9, -10], look: [-2, 1, -24] }, push: 0, drift: 0.25 })
    .add({ t0: T0(8), from: { pos: [55, 62, 20], look: [-28, 70, 0] }, to: { pos: [20, 82, 30], look: [-28, 78, 0] } })
    .add({ t0: T0(9), orbit: { center: [TCX, 0, 0], radius: 70, radius2: 58, height: 100, height2: 60, a0: 2.0, a1: 1.3, lookY: 70 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [TX1 + 10, 26, 22], look: [TX1, 34, 4] }, to: { pos: [TX1 + 13, 44, -14], look: [TX1, 50, -2] }, push: 0, drift: 0.12 })
    .add({ t0: T0(12), from: { pos: [TX1 + 22, 30, 52], look: [TX1 - 6, 70, 0] }, to: { pos: [115, 60, 10], look: [TCX, 85, 0] }, ease: ease.inOut, push: 0, drift: 0.15 })
    .add({ t0: T0(13), from: { pos: [TX1 + 13, 66, 34], look: [TX1, 60, 14] }, to: { pos: [TX1 + 14, 54, -8], look: [TX1, 50, -17] }, push: 0, drift: 0.06 })
    .add({ t0: T0(15), from: { pos: [TX1 + 50, 64, 34], look: [TX1, 72, 0] }, to: { pos: [TX1 + 30, 78, 8], look: [TX1, 76, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(16), from: { pos: [TX1 + 10, gy + 2.5, GAG.z + 6], look: [TX1 + 1, gy, GAG.z - 1] }, to: { pos: [TX1 + 8, gy + 1, GAG.z + 3.5], look: [TX1 + 1, gy + 0.3, GAG.z - 0.3] }, push: 0, drift: 0.2 })
    .add({ t0: T0(17), from: { pos: [26, 3.2, 52], look: [2, 1.2, 30] }, to: { pos: [22, 4.2, 8], look: [-2, 1.2, 30] }, push: 0, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: [150, 260, 230], look: [30, 0, 0] }, to: { pos: [170, 205, -120], look: [30, 0, 0] }, ease: ease.inOut, push: 0, drift: 0.12 })
    .add({ t0: T0(19), from: { pos: [60, 8, 30], look: [TCX, 90, 0] }, to: { pos: [118, 60, -6], look: [TCX, 125, 0] }, ease: ease.inOut, push: 0, drift: 0.15 })
    .add({ t0: T0(20), orbit: { center: GUSF, radius: 9, radius2: 7, height: 3.5, height2: 2.5, a0: 0.6, a1: -0.7, lookY: 1.6 }, push: 0 });
  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(4), T0(10), T0(13), at(/quarter/i, T0(5)), at(/hundred/i, T0(6)), at(/thirty/i, T0(6)), at(/fifteen/i, T0(12)), at(/three/i, T0(15)), T0(16) + 2.5, at(/nineteen/i, T0(18)), T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // framing sanity: report blocked close shots
  const occ = []; towerG.traverse(o => o.isMesh && occ.push(o));
  scene.updateMatrixWorld(true);
  if (!kit.isClear(occ, [TX1 + 8, gy + 1, GAG.z + 3.5], [TX1 + 1.2, gy, GAG.z], 0.3)) console.error('seagram: Gus gag shot blocked');
  if (!kit.isClear(occ, [26, 3.2, 52], [2, 1.2, 30], 0.3)) console.error('seagram: plaza shot blocked');

  const solids = [...cityA, ...cityB].map(b => [b.p[0] - b.s[0] / 2, b.p[0] + b.s[0] / 2, b.p[2] - b.s[2] / 2, b.p[2] + b.s[2] / 2, b.s[1]])
    .concat(frontage.map(f => [f.x0, f.x1, f.z0, f.z1, f.h]), [[TX0, TX1, -TZ, TZ, TOP]]);
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.2) {
    dir.apply(t); const p = camera.position;
    if (solids.some(([x0, x1, z0, z1, h]) => p.x > x0 - 1.5 && p.x < x1 + 1.5 && p.z > z0 - 1.5 && p.z < z1 + 1.5 && p.y < h + 1.5)) bad.push(t.toFixed(1));
  }
  if (bad.length) console.error('seagram: camera inside a building at ' + bad.join(','));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(1) + 0.2, T0(3) + 0.6, at(/quarter/i, T0(5), T0(5) + 3), at(/hundred/i, T0(6), T0(6) + 1.5), at(/thirty/i, T0(6), T0(6) + 4), T0(8) + 0.6, T0(11) + 1.2,
    at(/fifteen/i, T0(12), T0(12) + 1.2), T0(15) + 1.2, T0(17) + 1.6, at(/nineteen/i, T0(18), T0(18) + 1.5), T0(19) + 0.6, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.3, type: 'thud' }, { t: T0(15) + 0.5, type: 'ding' }, { t: T0(16) + 2.5, type: 'thud' }, { t: T0(19) + 0.3, type: 'ding' });

  // labels and bubbles draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`seagram: ${frontage.length} frontage towers, ${blinds.length} blinds, ${NM} mullions`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
