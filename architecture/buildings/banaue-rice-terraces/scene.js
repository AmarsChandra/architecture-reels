// Banaue Rice Terraces: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const DUR = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const { NT, DR, DH, WW, UT, HT, zOf, uOf, nat, paddyY } = L;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const at3 = (x, u, dy = 0, yOverride) => [x, yOverride ?? (nat(u) + dy), zOf(x, u)];

  // ---------------- schedules (pure functions of t) ----------------
  const morphStart = k => T0(5) + 0.25 + k * (T1(6) - 1.1 - T0(5) - 0.25) / NT;
  const mAt = (t, k) => prog(t, morphStart(k), 0.6, ease.out);
  const fillT0 = T0(11) + 0.15, fillStep = (T1(12) - 0.45 - fillT0) / NT;
  const fillStart = k => fillT0 + (NT - 1 - k) * fillStep;
  const fillAt = (t, k) => prog(t, fillStart(k), 0.4, ease.out);
  const Gat = t => prog(t, T0(3) + 0.15, 2.8, ease.inOut) * (1 - prog(t, T0(5), 0.5));
  const BK = 6, BX = -20;
  const breachAt = t => prog(t, T0(13) + 0.9, 0.45, ease.out) * (1 - prog(t, T0(14) + 1.2, D(14) - 2.2, ease.linear));
  const stateAt = t => ({ m: k => mAt(t, k), G: Gat(t), breach: breachAt(t), BK, BX, wet: k => fillAt(t, k) });

  // ---------------- world ----------------
  const terrain = L.buildTerrain(scene);
  const occluders = [terrain];

  // river, road, valley
  const waterMat = kit.mat(P.water, { roughness: 0.3, metalness: 0.1 });
  L.contourRibbon(scene, waterMat, -300, 300, -34, -26, 0.12, 5);
  L.contourRibbon(scene, kit.mat(0x8b8f94), -300, 300, -57, -52, 0.06, 5);
  const cars = [];
  for (let n = 0; n < 7; n++) cars.push({ g: kit.car(scene, [0, 0.06, 0], P.cars[n % P.cars.length]), x0: n * 80, v: n % 2 ? 11 : -9, lane: n % 2 ? -53.5 : -55.5 });
  on(t => cars.forEach(c => {
    const x = -280 + (((c.x0 + c.v * t) % 560) + 560) % 560; c.g.position.set(x, 0.06, zOf(x, c.lane));
    c.g.rotation.y = -Math.atan(2 * L.CURV * x) + (c.v > 0 ? 0 : Math.PI);
  }));

  // village: Ifugao houses on posts, trees along the river (corridor |x| < 5 kept clear for the hook flight)
  const HM = { wood: kit.mat(0x6b4a2f), wood2: kit.mat(0x8a6240), thatch: kit.mat(0xb89a5a) };
  const rV = rng(31);
  const houses = [];
  for (const [x, u] of [[-57, -44], [-43, -40], [-58, -36], [-42, -50], [-14, -44], [-22, -48], [-9, -50], [12, -45], [20, -49], [-30, -42], [30, -44], [9, -14], [-11, -16], [-19, -12], [17, -18], [26, -13], [-28, -17], [40, -47], [-42, -46]]) {
    houses.push(L.house(scene, HM, at3(x, u, 0, 0), rV() * 1.2));
  }
  const valleyTrees = [];
  for (let n = 0; n < 170; n++) {
    const x = -110 + rV() * 220, u = -58 + rV() * 54;
    if (Math.abs(x + 49) < 4.5 || Math.abs(u + 30) < 5) continue;
    if (houses.some(h => Math.hypot(h.position.x - x, h.position.z - zOf(x, u)) < 4)) continue;
    if (Math.hypot(x - 46, u + 5) < 11) continue;
    valleyTrees.push(kit.tree(scene, at3(x, u, 0, 0), 1.0 + rV() * 0.9));
  }
  for (let u = -60; u < -8; u += 5.5) for (const sx of [-1, 1]) {
    if (Math.abs(u + 30) < 6 || (u < -34 && u > -54 && sx !== 0 && Math.abs(u + 44) < 9)) continue;
    const x = -49 + sx * (5 + Math.abs(Math.sin(u * 1.7)) * 3);
    valleyTrees.push(kit.tree(scene, at3(x, u, 0, 0), 1.2 + Math.abs(Math.sin(u)) * 0.6));
  }
  const villagers = [];
  for (let n = 0; n < 16; n++) villagers.push({ p: kit.person(scene, [0, 0, 0]), x0: -40 + n * 5.3, u: [-22, -38, -20, -40][n % 4], v: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.3) });
  on(t => villagers.forEach(w => { const x = -45 + (((w.x0 + 45) + w.v * t) % 90 + 90) % 90; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, zOf(x, w.u)); w.p.visible = t < T0(20) + 99; }));

  // side ridges / far mountains (frame the amphitheatre)
  const ridgeMat = kit.mat(0x4f8a45);
  for (const [x, z, r, h] of [[-330, -120, 150, 150], [330, -120, 150, 150], [-200, -380, 180, 190], [180, -400, 200, 210], [0, -470, 220, 230], [-420, 120, 140, 90], [420, 120, 140, 90]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), ridgeMat); m.position.set(x, h / 2 - 5, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  // watershed forest (instanced) on u in [101, 175]
  const rF = rng(77), fList = [], tList = [];
  for (let n = 0; n < 1300; n++) {
    const x = -170 + rF() * 340, u = 103 + Math.pow(rF(), 0.8) * 78;
    if ([-62, -24, 12, 48, 84].some(sx => Math.abs(x - sx - 1.5) < 6 && u < 122)) continue;
    const y = L.heightAt(x, u, { m: () => 0, G: 0, breach: 0 });
    const s = 1.4 + rF() * 1.3;
    fList.push({ p: [x, y + 2.4 * s, zOf(x, u)], s: [s, s * 1.1, s], c: [0x3f8a3a, 0x4f9a45, 0x377a33, 0x5aa04c][n % 4], x, u, s0: s });
    tList.push({ p: [x, y + 0.8 * s, zOf(x, u)], s: [s, s, s], x, u, s0: s });
  }
  for (let n = 0; n < 700; n++) {
    const sx = rF() < 0.5 ? -1 : 1, x = sx * (140 + rF() * 45), u = -2 + rF() * 104;
    const y = L.heightAt(x, u, { m: () => 1, G: 0, breach: 0 }), s = 1.3 + rF() * 1.2;
    fList.push({ p: [x, y + 2.4 * s, zOf(x, u)], s: [s, s * 1.1, s], c: [0x3f8a3a, 0x4f9a45, 0x377a33, 0x5aa04c][n % 4], x, u, s0: s });
    tList.push({ p: [x, y + 0.8 * s, zOf(x, u)], s: [s, s, s], x, u, s0: s });
  }
  const crowns = L.inst(scene, kit.mat(0xffffff, { unique: true }), fList, new THREE.IcosahedronGeometry(1.3, 0));
  const trunks = L.inst(scene, kit.mat(P.trunk), tList, new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6));
  occluders.push(crowns);

  // ---------------- naive phase props ----------------
  // seedlings in rows straight down the slope
  const tuftGeo = new THREE.ConeGeometry(0.28, 0.9, 5); tuftGeo.translate(0, 0.45, 0);
  const seedList = [];
  for (let x = -32; x <= 32; x += 1.7) for (let u = 3; u <= 56; u += 1.7) seedList.push({ p: [x, 0, 0], s: [1, 1, 1], x, u, ph: Math.sin(x * 7.1 + u * 3.3) });
  const seeds = L.inst(scene, kit.mat(0x5fae3c), seedList, tuftGeo, false);
  const shrubList = [], rH = rng(83);
  for (let n = 0; n < 1600; n++) {
    const x = -140 + rH() * 280, u = 2 + rH() * 95, s = 0.6 + rH() * 1.4;
    if (Math.abs(x) < 34 && u < 58) continue;
    shrubList.push({ p: [x, L.heightAt(x, u, { m: () => 0, G: 0, breach: 0 }) + 0.3 * s, zOf(x, u)], s: [s, s * 0.8, s], c: [0x5f9a3f, 0x6fa84a, 0x8a8478, 0x4f8a3a][n % 4], k: Math.min(NT - 1, Math.floor(u / DR)) });
  }
  const shrubs = L.inst(scene, kit.mat(0xffffff, { unique: true }), shrubList, new THREE.IcosahedronGeometry(0.9, 0));
  const planters = [];
  for (let n = 0; n < 6; n++) planters.push(kit.person(scene, [0, 0, 0]));

  // storm clouds + rain
  const clouds = new THREE.Group(); scene.add(clouds);
  const cloudMat = kit.mat(0x9aa3ad, { unique: true });
  const rC = rng(9);
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + rC() * 9, 0), cloudMat); m.position.set(-90 + rC() * 180, rC() * 10, -rC() * 70); m.scale.y = 0.55; clouds.add(m); }
  const rainList = [], rR = rng(4);
  for (let n = 0; n < 1400; n++) rainList.push({ p: [0, 0, 0], s: [1, 1, 1], dx: (rR() - 0.5) * 130, dz: (rR() - 0.5) * 130, ph: rR() });
  const rainMat = kit.mat(0xdfefff, { unique: true, transparent: true, opacity: 0.7 });
  const rain = L.inst(scene, rainMat, rainList, new THREE.BoxGeometry(0.07, 2.2, 0.07), false);
  rain.receiveShadow = false;
  // mud flowing down gullies
  const mudList = [], rM = rng(12);
  for (let n = 0; n < 420; n++) mudList.push({ p: [0, 0, 0], s: [1, 1, 1], gx: L.GULLIES[n % L.GULLIES.length] + (rM() - 0.5) * 4, ph: rM(), v: 14 + rM() * 10, sz: 0.4 + rM() * 0.6 });
  const mud = L.inst(scene, kit.mat(0x7a5232), mudList, new THREE.IcosahedronGeometry(0.6, 0), false);
  const fans = L.GULLIES.map(gx => { const m = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 0.3, 10), kit.mat(0x8a5e3a)); m.position.set(gx, 0.15, zOf(gx, -6)); scene.add(m); return m; });

  // the giant dam
  const damG = new THREE.Group(); scene.add(damG); damG.position.set(0, 16, -30);
  const dam = kit.box(damG, [104, 30, 4], 0xb7ad9c, [0, -8, -2]);
  for (let x = -48; x <= 48; x += 8) kit.box(damG, [0.4, 30.2, 4.2], 0x9a907f, [x, -8, -2]);
  const damWaterMat = kit.mat(P.water, { unique: true, roughness: 0.3, transparent: true, opacity: 0.9 });
  const damWater = new THREE.Mesh(new THREE.BoxGeometry(100, 1, 34), damWaterMat); scene.add(damWater);
  const sprayList = [], rS = rng(21);
  for (let n = 0; n < 260; n++) sprayList.push({ p: [0, 0, 0], s: [1, 1, 1], x: (rS() - 0.5) * 96, ph: rS(), v: 0.6 + rS() * 0.8 });
  const spray = L.inst(scene, kit.mat(0xcfe9f6), sprayList, new THREE.IcosahedronGeometry(0.7, 0), false);
  const lblX = kit.label(scene, '✗', [0, 52, -34], 12, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- terraces props ----------------
  // paddy water (one ribbon per step)
  const padMat = [];
  const paddies = [];
  for (let k = 0; k < NT; k++) {
    const m = kit.mat(0x7fc1dc, { unique: true, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.92 });
    padMat.push(m);
    const r = L.contourRibbon(scene, m, -126, 126, k * DR + WW + 0.5, (k + 1) * DR, 0, 3);
    r.visible = false; paddies.push(r);
  }
  // rice in rows along the contours
  const riceList = [];
  for (let k = 0; k < NT; k++) for (const f of [1.9, 2.9, 3.9]) for (let x = -124; x <= 124; x += 1.5) {
    const u = k * DR + f, xx = x + (f === 2.9 ? 0.75 : 0);
    riceList.push({ p: [xx, paddyY(k), zOf(xx, u)], s: [1, 1, 1], k, x: xx, ph: Math.sin(xx * 3.1 + k) });
  }
  const rice = L.inst(scene, kit.mat(0x6fbf3f), riceList, tuftGeo, false);
  // waterfalls over each wall (spilling from paddy k into paddy k-1)
  const fallList = [], dropList = [];
  for (let k = 0; k < NT; k++) for (let j = 0; j < 7; j++) {
    const x = -105 + j * 35 + (k % 2) * 17 + Math.sin(k * 3.7) * 4;
    if (Math.abs(x) > 122) continue;
    fallList.push({ p: [x, k * DH + DH / 2 + 0.2, zOf(x, k * DR + 0.25)], s: [1.1, DH + 0.5, 0.25], k, x });
    for (let d = 0; d < 3; d++) dropList.push({ p: [0, 0, 0], s: [1, 1, 1], k, x: x + (d - 1) * 0.35, ph: d / 3 });
  }
  const fallMat = kit.mat(0x8fd3f0, { unique: true, emissive: 0x4fa8d8, emissiveIntensity: 0.2 });
  const falls = L.inst(scene, fallMat, fallList, null, false);
  const drops = L.inst(scene, kit.mat(0xffffff), dropList, new THREE.IcosahedronGeometry(0.22, 0), false);
  const crackList = [], rQ = rng(91);
  for (let n = 0; n < 900; n++) { const k = Math.floor(rQ() * 12), x = -70 + rQ() * 140, u = k * DR + WW + 0.9 + rQ() * 2.8; crackList.push({ p: [x, paddyY(k) + 0.04, zOf(x, u)], s: [1 + rQ() * 1.6, 0.04, 0.09], r: rQ() * Math.PI, k }); }
  const cracks = L.inst(scene, kit.mat(0x4a3420), crackList, null, false);
  const lblWalls = kit.label(scene, 'STONE OR MUD WALLS', [0, 0, 0], 4.2);
  const lblWater = kit.label(scene, 'WATER?', [0, 0, 0], 3.2);

  // forest labels, springs, pipes, channel
  const lblForest = kit.label(scene, 'WATERSHED FOREST', [0, 0, 0], 5);
  const SPR = [-62, -24, 12, 48, 84];
  const springU = 113;
  const springList = [];
  SPR.forEach((x, i) => { for (let d = 0; d < 14; d++) springList.push({ p: [0, 0, 0], s: [1, 1, 1], x, i, ph: d / 14 }); });
  const springs = L.inst(scene, kit.mat(0x9fdcff, { unique: true, emissive: 0x4fb0e8, emissiveIntensity: 0.3 }), springList, new THREE.IcosahedronGeometry(0.28, 0), false);
  const soakList = [], rK = rng(55);
  for (let n = 0; n < 300; n++) soakList.push({ p: [0, 0, 0], s: [1, 1, 1], x: -90 + rK() * 190, u: 104 + rK() * 30, ph: rK() });
  const soak = L.inst(scene, kit.mat(0x8fd0ff), soakList, new THREE.IcosahedronGeometry(0.3, 0), false);
  // bamboo pipes from each spring down to the stone channel above the top terrace
  const bambooMat = kit.mat(0xc9b46a), nodeMat = kit.mat(0x9c8a48), chWaterMat = kit.mat(0x7fc8ec, { unique: true, emissive: 0x3f9ad0, emissiveIntensity: 0.2 });
  const CHU = 100.4, chY = nat(CHU) + 0.25;
  const pipes = SPR.map((x, i) => {
    const A = V3(x, nat(springU) + 0.9, zOf(x, springU)), B = V3(x + 3, chY + 0.6, zOf(x + 3, CHU));
    const g = new THREE.Group(); scene.add(g);
    const len = A.distanceTo(B);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, len, 10, 1, true, 0, Math.PI), bambooMat);
    tube.material.side = THREE.DoubleSide;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.7, len, 0.2), chWaterMat);
    const holder = new THREE.Group(); holder.position.copy(A).add(B).multiplyScalar(0.5);
    holder.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize());
    tube.rotation.y = Math.PI / 2; holder.add(tube, w); w.position.z = 0; g.add(holder);
    for (let n = 1; n < 6; n++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 4, 10), nodeMat); r.rotation.x = Math.PI / 2; r.position.y = -len / 2 + n * len / 6; holder.add(r); }
    for (let n = 1; n < 4; n++) { const p = A.clone().lerp(B, n / 4); const gy = nat(uOf(p.x, p.z)); kit.rod(g, [p.x, gy - 0.3, p.z], [p.x, p.y, p.z], 0.07, 0x7d6a3f); }
    return { g, A, B, len, holder };
  });
  const pipeFlowList = [];
  pipes.forEach((p, i) => { for (let d = 0; d < 10; d++) pipeFlowList.push({ p: [0, 0, 0], s: [1, 1, 1], i, ph: d / 10 }); });
  const pipeFlow = L.inst(scene, kit.mat(0xbfe8ff), pipeFlowList, new THREE.IcosahedronGeometry(0.2, 0), false);
  // stone channel (two kerbs) + water ribbon that grows outward from the pipes
  const kerbMat = kit.mat(0x8a857a);
  const kerbs = [];
  for (const du of [-0.75, 0.75]) {
    const pts = []; for (let x = -126; x <= 126; x += 6) pts.push([x, chY + 0.2, zOf(x, CHU + du)]);
    for (let n = 0; n < pts.length - 1; n++) kerbs.push(L.segBox(scene, V3(...pts[n]), V3(...pts[n + 1]), 0.35, 0.6, kerbMat));
  }
  const chWater = L.contourRibbon(scene, chWaterMat, -126, 126, CHU - 0.55, CHU + 0.55, chY + 0.32, 3);
  const chFlowList = [];
  for (let n = 0; n < 160; n++) chFlowList.push({ p: [0, 0, 0], s: [1, 1, 1], ph: n / 160, src: SPR[n % 5] + 3, dir: n % 2 ? 1 : -1 });
  const chFlow = L.inst(scene, kit.mat(0xffffff), chFlowList, new THREE.IcosahedronGeometry(0.16, 0), false);

  // storm breach: stone blocks covering the wall section that bursts and is rebuilt
  const stoneList = [], rB = rng(66);
  for (let row = 0; row < 3; row++) for (let c = 0; c < 9; c++) {
    const x = BX - 4 + c * 1.0 + (row % 2) * 0.5, y = BK * DH + 0.4 + row * 0.75;
    const sz = 0.8 + rB() * 0.25;
    stoneList.push({ p: [x, y, zOf(x, BK * DR + 0.05)], s: [sz, 0.7, 0.55], c: [0x9a958a, 0x8a857a, 0xa49f92][(row + c) % 3], home: [x, y, zOf(x, BK * DR + 0.05)], ord: c + row * 9, rx0: rB() * 3, fx: (rB() - 0.5) * 4, fu: 2 + rB() * 4 });
  }
  const stones = L.inst(scene, kit.mat(0xffffff, { unique: true }), stoneList);
  const gushList = [];
  for (let n = 0; n < 120; n++) gushList.push({ p: [0, 0, 0], s: [1, 1, 1], ph: n / 120, dx: Math.sin(n * 2.3) * 2.5 });
  const gush = L.inst(scene, kit.mat(0x9fd8f5), gushList, new THREE.IcosahedronGeometry(0.3, 0), false);
  const lblBang = kit.label(scene, '!', [BX, BK * DH + 7, zOf(BX, BK * DR - 1)], 4.5, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblDaily = kit.label(scene, 'CHECKED DAILY', [0, 0, 0], 2.6);
  const fixers = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0]);
    const rock = kit.box(g, [0.7, 0.45, 0.5], 0x9a958a, [0, 1.75, 0]); g.userData.rock = rock;
    fixers.push(g);
  }

  // farmers on the dikes (fun part / finale)
  const dikeWalkers = [];
  for (let n = 0; n < 18; n++) dikeWalkers.push({ p: kit.person(scene, [0, 0, 0]), k: [1, 3, 5, 7, 9, 10, 11, 12, 14, 16][n % 10], x0: -100 + n * 11, v: (n % 2 ? 1 : -1) * (1.0 + (n % 3) * 0.25) });

  // altitude markers
  const AX = 112;
  const pole = kit.rod(scene, [AX, 0, zOf(AX, -3)], [AX, HT, zOf(AX, -3)], 0.5, 0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const lbl800 = kit.label(scene, '800 m', [AX, 6, zOf(AX, -3)], 5.5);
  const lbl1500 = kit.label(scene, '1,500 m', [AX, HT + 4.5, zOf(AX, -3)], 5.5);
  const markList = [];
  for (let n = 0; n < 12; n++) markList.push({ p: [AX, n * HT / 11, zOf(AX, -3)], s: [2.4, 0.3, 0.3], n });
  const marks = L.inst(scene, kit.mat(0xff6b3d), markList, null, false);

  // dig site at the foot of the terraces
  const DGX = 46, DGU = -2;
  const dig = new THREE.Group(); scene.add(dig); dig.position.set(DGX, 0, zOf(DGX, 0)); dig.rotation.y = -Math.atan(2 * L.CURV * DGX);
  [[0x3c3026, 0.7], [0x5a4a3a, 0.6], [0x8a6a4a, 0.6], [0x6b4a2f, 0.5]].reduce((y, [c, h]) => { kit.box(dig, [4.2, h, 0.4], c, [0, y, 0.12]); return y + h; }, 0);
  for (let n = 0; n < 5; n++) kit.box(dig, [0.12, 0.3, 0.05], 0xffffff, [-1.6 + n * 0.8, 0.3 + (n % 4) * 0.55, 0.36]);
  kit.box(dig, [4.6, 0.05, 2.2], 0x2b211a, [0, 0, 1.5]);
  const heap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.1, 7), kit.mat(0x8a6a4a)); heap.position.set(3.6, 0.55, 2.2); heap.castShadow = true; dig.add(heap);
  const diggers = [kit.person(dig, [-1.1, 0, 2.3], 1), kit.person(dig, [1.2, 0, 2.6], 1)];
  const sieve = kit.box(dig, [1.0, 0.1, 1.0], 0xc9b46a, [1.2, 1.0, 3.2]);
  const lbl2000 = kit.label(scene, '2,000 YEARS?', [DGX, 9.6, zOf(DGX, DGU) - 1], 2.0);
  const lbl400 = kit.label(scene, '400 YEARS?', [DGX, 7.0, zOf(DGX, DGU) - 1], 2.0);

  // Gus, his pebble, the farmer with the basket
  const GS = 0.6, gus = kit.pigeon(scene, GS); gus.visible = false;
  const pebble = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), kit.mat(0x9a958a)); scene.add(pebble); pebble.visible = false;
  const farmer = new THREE.Group(); scene.add(farmer); kit.person(farmer, [0, 0, 0]);
  const basket = kit.box(farmer, [0.8, 0.5, 0.8], 0xc9a15a, [0.55, 0.7, 0.2]);
  for (let n = 0; n < 4; n++) kit.box(farmer, [0.3, 0.22, 0.3], 0x9a958a, [0.4 + (n % 2) * 0.3, 1.2, 0.05 + Math.floor(n / 2) * 0.3]);
  farmer.visible = false;
  const bubGus = kit.bubble(scene, 'I built this!', [0, 0, 0], 1.0); bubGus.visible = false;

  // finale + reveal labels
  const lblGravity = kit.label(scene, 'GRAVITY DOES THE WORK', [0, 0, 0], 11);
  const title = kit.label(scene, 'BANAUE RICE TERRACES', [0, 0, 0], 15);
  const sub = kit.label(scene, 'Ifugao · Philippines', [0, 0, 0], 8.5);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.4); bubNext.visible = false;

  [lblX, lblWalls, lblWater, lblForest, lblBang, lblDaily, lbl800, lbl1500, lbl2000, lbl400, lblGravity, title, sub].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const frac = x => x - Math.floor(x);

  // ---------------- timeline ----------------
  on(t => {
    const st = stateAt(t);
    const mKey = st.m(0) > 0 && st.m(NT - 1) < 1 ? Math.round(t * 30) : (st.m(0) > 0 ? 'D' : 'N');
    const wKey = Array.from({ length: NT }, (_, k) => (st.wet(k) > 0.5 ? 1 : 0)).join('');
    terrain.userData.update(st, `${mKey}|${Math.round(st.G * 60)}|${Math.round(st.breach * 40)}|${wKey}`);
    setGolden(prog(t, T0(20) - 0.2, 1.6));
    focusSun(0, t >= T0(8) && t < T0(11) ? -95 : -30);

    // S1: seedlings planted (rows pop from the top), S3: washed down
    const G = st.G;
    reinst(seeds, (o, i, d) => {
      const tp = T0(1) - 0.3 + ((o.u - 3) / 53) * 1.5 + Math.abs(o.x + 18) / 50 * 0.6;
      if (t < tp || t >= T0(5)) return false;
      const k = prog(t, tp, 0.35, ease.back);
      const slide = prog(t, T0(3) + 0.6 + (o.ph + 1) * 0.5, 2.2, ease.in) * (o.u + 8) * (0.7 + 0.3 * o.ph);
      const u = o.u - slide;
      const y = L.heightAt(o.x, u, st);
      d.position.set(o.x + Math.sin(o.ph * 9) * slide * 0.08, y, zOf(o.x, u));
      d.scale.setScalar(Math.max(0.01, k) * (1 + 0.15 * Math.sin(t * 6 + o.ph * 5)));
      d.rotation.z = slide * 0.25 * o.ph + Math.sin(t * 3 + o.ph * 4) * 0.06; d.rotation.x = -slide * 0.18;
    });
    shrubs.visible = t < T0(7);
    if (shrubs.visible) reinst(shrubs, (o, i, d) => (mAt(t, o.k) > 0.3 ? false : undefined));
    planters.forEach((p, n) => {
      p.visible = t < T0(3) + 0.5;
      const x = -36 + n * 14, u = 8 + ((t * 2.2 + n * 9) % 50);
      p.position.set(x + Math.sin(t * 2 + n) * 0.6, nat(u), zOf(x, u));
    });

    // clouds + rain (storm 1: S2-S4 over slope, forest rain S9, storm 2: S13)
    const storm1 = t >= T0(2) - 0.1 && t < T0(4) + 0.6, forestRain = t >= T0(9) - 0.2 && t < T0(10), storm2 = t >= T0(13) && t < T0(14) + 0.8;
    clouds.visible = storm1 || forestRain || storm2;
    const cin = storm1 ? prog(t, T0(2) - 0.3, 1.4, ease.out) : 1;
    const cc = storm1 ? [lerp(-160, 0, cin), 78, -40] : forestRain ? [10 + (t - T0(9)) * 4, 112, -130] : [BX + (t - T0(13)) * 3, 62, -40];
    clouds.position.set(...cc); clouds.children.forEach((m, n) => (m.rotation.y = t * 0.2 + n));
    rain.visible = (storm1 && t > T0(2) + 0.3) || (forestRain && t > T0(9)) || storm2;
    if (rain.visible) {
      const rc = storm1 ? [-5, 70, -30] : forestRain ? [10, 112, -125] : [BX, 52, zOf(BX, BK * DR)];
      reinst(rain, (o, i, d) => { const y = rc[1] - frac(o.ph + t * 1.3) * 70; d.position.set(rc[0] + o.dx + y * 0.08, y, rc[2] + o.dz); d.rotation.z = 0.08; });
    }
    reinst(mud, (o, i, d) => {
      if (G < 0.05) return false;
      const u = UT - 2 - frac(o.ph + t * o.v / UT) * (UT + 4);
      d.position.set(o.gx + Math.sin(t * 5 + o.ph * 20) * 0.6, L.heightAt(o.gx, u, st) + 0.35, zOf(o.gx, u));
      d.scale.setScalar(o.sz * Math.min(1, G * 2)); d.rotation.set(t * 4 + o.ph * 9, t * 3, 0);
    });
    fans.forEach(f => { const k = G; f.visible = k > 0.02; f.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });

    // S4: the dam (rises, holds a pool for a moment, tips over)
    const damOn = t >= T0(4) && t < T0(5);
    damG.visible = damOn; damWater.visible = false; spray.visible = false; lblX.visible = false;
    if (damOn) {
      const rise = prog(t, T0(4), 0.7, ease.out), tip = prog(t, T0(4) + 2.3, 1.0, ease.in);
      damG.position.set(0, lerp(-24, 16, rise), -30); damG.rotation.x = tip * 0.85;
      const lv = prog(t, T0(4) + 0.7, 1.3, ease.out);
      damWater.visible = lv > 0.01;
      const wy = lerp(18, 31, lv) - tip * 26;
      damWater.scale.set(1, 1, 1); damWater.position.set(0, wy, -51 + tip * 30);
      damWater.material.opacity = 0.9 * (1 - tip);
      spray.visible = tip > 0.05;
      reinst(spray, (o, i, d) => { const k = frac(o.ph + (t - T0(4)) * o.v); const u = 30 - k * 40; d.position.set(o.x, nat(u) + 1 + Math.sin(k * Math.PI) * 6, zOf(o.x, u)); d.scale.setScalar(tip * 1.3); });
      showLbl(lblX, t, T0(4) + 2.6, T0(5));
    }

    cracks.visible = t >= T0(6) && t < fillStart(0) + 0.5;
    if (cracks.visible) reinst(cracks, (o, i, d) => (st.m(o.k) < 0.95 || st.wet(o.k) > 0.5 ? false : undefined));
    // S6: label walls
    showLbl(lblWalls, t, T0(6) + 2.2, T0(7));
    // S7: dry paddies
    showLbl(lblWater, t, T0(7) + 0.7, T0(8));

    // forest: pulse wave in S8, gentle sway always
    const pulseOn = t >= T0(8) && t < T0(9) + 0.5;
    if (pulseOn || t < 0.05 || Math.floor(t * 30) % 3 === 0) {
      reinst(crowns, (o, i, d) => {
        const wave = pulseOn ? Math.exp(-Math.pow(((o.x + 170) / 340) - prog(t, T0(8) + 0.2, 2.2, ease.linear) * 1.2 + 0.1, 2) * 60) : 0;
        d.scale.set(o.s0 * (1 + 0.35 * wave), o.s0 * 1.1 * (1 + 0.5 * wave), o.s0 * (1 + 0.35 * wave));
        d.position.y = o.p[1] + wave * 1.2 * o.s0; d.rotation.y = Math.sin(t * 1.5 + o.x) * 0.2;
      });
    }
    showLbl(lblForest, t, T0(8) + 0.6, T0(9) + 0.4);
    // S9: rain soaks in, springs bubble out
    soak.visible = t >= T0(9) && t < T0(10);
    if (soak.visible) reinst(soak, (o, i, d) => { const k = frac(o.ph + t * 0.9); d.position.set(o.x, nat(o.u) + 6 - k * 7, zOf(o.x, o.u)); d.scale.setScalar(1 - k * 0.5); });
    springs.visible = t >= T0(9) + 1.4;
    if (springs.visible) reinst(springs, (o, i, d) => {
      const k = frac(o.ph + t * 0.8), a = o.ph * 40 + t;
      d.position.set(o.x + Math.cos(a) * k * 1.6, nat(springU) + 0.4 + Math.sin(k * Math.PI) * 1.8, zOf(o.x, springU) + Math.sin(a) * k * 1.6);
      d.scale.setScalar(prog(t, T0(9) + 1.4 + o.i * 0.25, 0.4, ease.back) * (1.3 - k * 0.6));
    });

    // S10: pipes grow from the springs, channel fills
    pipes.forEach((p, i) => {
      const k = prog(t, T0(10) + 0.1 + i * 0.25, 0.9, ease.out);
      p.g.visible = k > 0.01; p.holder.scale.set(1, Math.max(0.01, k), 1);
      p.holder.position.copy(p.A.clone().lerp(p.B, k * 0.5));
    });
    pipeFlow.visible = t >= T0(10) + 1.2;
    if (pipeFlow.visible) reinst(pipeFlow, (o, i, d) => { const p = pipes[o.i]; const k = frac(o.ph + t * 1.1); d.position.copy(p.A.clone().lerp(p.B, k)).add(V3(0, 0.15, 0)); });
    const chK = prog(t, T0(10) + 1.3, 2.2, ease.out);
    chWater.visible = chK > 0.01;
    chWater.scale.set(Math.max(0.01, chK), 1, 1);
    chFlow.visible = chK > 0.01;
    if (chFlow.visible) reinst(chFlow, (o, i, d) => { const reach = chK * 130; const x = o.src + o.dir * frac(o.ph + t * 0.35) * reach; if (Math.abs(x) > 125) return false; d.position.set(x, chY + 0.5, zOf(x, CHU)); });

    // S11-S12: paddies fill top-down, spill over every wall; rice grows
    for (let k = 0; k < NT; k++) {
      const f = st.wet(k);
      paddies[k].visible = f > 0.01;
      let lv = -0.15 + 0.4 * f;
      if (k === BK) lv -= 0.3 * st.breach;
      paddies[k].position.y = paddyY(k) + lv;
    }
    falls.visible = t >= fillStart(NT - 1);
    if (falls.visible) reinst(falls, (o, i, d) => { const k = prog(t, fillStart(o.k) + 0.3, 0.3, ease.out); if (k < 0.01) return false; d.scale.y = o.s[1] * k; d.position.y = (o.k + 1) * DH + 0.3 - (o.s[1] * k) / 2; d.scale.x = o.s[0] * (1 + 0.12 * Math.sin(t * 9 + o.x)); });
    drops.visible = falls.visible;
    if (drops.visible) reinst(drops, (o, i, d) => { if (t < fillStart(o.k) + 0.45) return false; const k = frac(o.ph + t * 1.8); d.position.set(o.x, (o.k + 1) * DH + 0.3 - k * (DH + 0.3), zOf(o.x, o.k * DR + 0.05) + 0.3 + k * 0.5); });
    const riceOn = t >= fillStart(NT - 1);
    rice.visible = riceOn;
    if (riceOn) reinst(rice, (o, i, d) => { const k = prog(t, fillStart(o.k) + 0.35, 0.6, ease.back); if (k < 0.01) return false; d.scale.set(k, k * (1 + 0.1 * Math.sin(t * 2.5 + o.ph * 6)), k); d.rotation.z = Math.sin(t * 2 + o.x * 0.3) * 0.12; });

    // S13: wall bursts; S14: rebuilt by hand
    const br = st.breach;
    const burstT = T0(13) + 0.9, fixA = T0(14) + 0.8, fixB = T1(14) - 0.8;
    stones.visible = st.m(BK) > 0.95;
    reinst(stones, (o, i, d) => {
      const out = prog(t, burstT + o.ord * 0.012, 0.8, ease.out);
      const back = prog(t, fixA + (o.ord / 27) * (fixB - fixA), 0.45, ease.inOut);
      const k = out * (1 - back);
      const u = BK * DR - k * o.fu, x = o.home[0] + k * o.fx;
      const yFloor = paddyY(BK - 1) + 0.35;
      d.position.set(x, lerp(o.home[1], yFloor, Math.min(1, k * 1.4)) + Math.sin(Math.min(1, k) * Math.PI) * 1.2, lerp(o.home[2], zOf(x, u), k));
      d.rotation.set(o.rx0 * k, o.rx0 * 0.6 * k, 0);
    });
    gush.visible = br > 0.05 && st.wet(BK) > 0.5;
    if (gush.visible) reinst(gush, (o, i, d) => { const k = frac(o.ph + t * 1.4); const u = BK * DR + 1 - k * 6; d.position.set(BX + o.dx * (0.4 + k), lerp(BK * DH + 1.6, paddyY(BK - 1) + 0.2, Math.min(1, k * 2.5)), zOf(BX + o.dx, u)); d.scale.setScalar(br * (1.2 - k * 0.5)); });
    showLbl(lblBang, t, burstT + 0.2, T0(14));
    showLbl(lblDaily, t, T0(14) + 0.5, T1(14) + 0.1);
    fixers.forEach((g, n) => {
      g.visible = t >= T0(14) - 0.3 && t < T0(15);
      const u = (BK - 1) * DR + 2.2 - (n % 2) * 1.2;
      const x = BX - 7 + n * 2.6 + Math.sin(t * 2.2 + n * 1.7) * 1.6;
      g.position.set(x, paddyY(BK - 1), zOf(x, u)); g.rotation.y = Math.sin(t * 2 + n) * 0.8;
      g.userData.rock.visible = Math.sin(t * 2.2 + n * 1.7) > -0.2;
    });

    // dike walkers (S15 onwards)
    dikeWalkers.forEach(w => {
      w.p.visible = t >= T0(15) - 0.05;
      const x = -110 + (((w.x0 + 110) + w.v * t * 1.4) % 220 + 220) % 220, u = w.k * DR + WW + 0.22;
      w.p.position.set(x, paddyY(w.k) + 0.35 + Math.abs(Math.sin(t * 7 + w.x0)) * 0.08, zOf(x, u)); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
    });

    // S16: altitude markers
    const altOn = t >= T0(16) && t < T0(17);
    const pk = prog(t, T0(16) + 0.5, 3.0, ease.inOut);
    pole.visible = altOn; if (altOn) kit.growRod(pole, Math.max(0.01, pk));
    marks.visible = altOn;
    if (altOn) reinst(marks, (o, i, d) => (o.n / 11 <= pk + 0.01 ? undefined : false));
    showLbl(lbl800, t, T0(16) + 0.6, T0(17));
    showLbl(lbl1500, t, T0(16) + 3.4, T0(17));

    // S17: dig site
    const W = words || [];
    const wAt = (re, after) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
    const t2000 = wAt(/2,?000|thousand/i, T0(17)) ?? T0(17) + 1.8, t400 = wAt(/400|hundred/i, T0(17) + 2) ?? T0(17) + 3.2;
    diggers.forEach((p, n) => { p.rotation.x = -0.3 - Math.sin(t * 5 + n) * 0.25; p.position.y = -0.15; });
    sieve.rotation.z = Math.sin(t * 9) * 0.15; sieve.position.x = 1.2 + Math.sin(t * 7) * 0.2;
    showLbl(lbl2000, t, t2000, T0(18));
    showLbl(lbl400, t, t400, T0(18));

    // Gus: S18 pebble gag, S21 perched for the outro
    const wallTop = V3(BX + 1.2, paddyY(BK) + 0.35, zOf(BX + 1.2, BK * DR + WW + 0.22));
    let gusOn = false;
    farmer.visible = t >= T0(18) && t < T0(19);
    farmer.position.set(BX - 1.6, paddyY(BK - 1), zOf(BX - 1.6, BK * DR - 1.4)); farmer.rotation.y = 0.6;
    pebble.visible = false; bubGus.visible = false;
    gus.scale.setScalar(GS);
    if (t >= T0(18) && t < T0(19)) {
      gusOn = true;
      const fly = prog(t, T0(18), 1.3, ease.out);
      const g0 = wallTop.clone().add(V3(7, 5, 4));
      gus.position.copy(g0.lerp(wallTop.clone().add(V3(0.4, 0, 0)), fly));
      gus.rotation.y = -2.6 + fly * 0.9; gus.rotation.z = 0;
      gus.userData.flap(t, fly < 0.97);
      const drop = prog(t, T0(18) + 1.35, 0.35, ease.in);
      pebble.visible = true;
      if (drop <= 0) pebble.position.copy(gus.position).add(V3(Math.cos(gus.rotation.y) * 0.6, 0.68, -Math.sin(gus.rotation.y) * 0.6));
      else pebble.position.copy(wallTop).add(V3(-0.1, 0.1 + (1 - drop) * 0.9, 0.05));
      const puff = prog(t, T0(18) + 1.9, 0.5, ease.back);
      gus.scale.set(GS * (1 + 0.25 * puff), GS * (1 + 0.35 * puff + 0.05 * Math.sin(t * 10) * puff), GS * (1 + 0.25 * puff));
      bubGus.position.copy(wallTop).add(V3(-0.3, 1.3, 0.3));
      showLbl(bubGus, t, T0(18) + 2.2, T0(19));
    }
    const perch = V3(8, paddyY(2) + 0.35, zOf(8, 2 * DR + WW + 0.22));
    if (t >= T0(21) - 0.05) {
      gusOn = true;
      const land = prog(t, T0(21) - 0.05, 0.9, ease.out);
      gus.position.copy(perch.clone().add(V3(-4 * (1 - land), 2.4 * (1 - land), 1.5 * (1 - land))));
      gus.rotation.z = land > 0.97 ? Math.max(0, Math.sin(t * 7)) * 0.22 : 0; gus.userData.flap(t, land < 0.97 || Math.sin(t * 2.3) > 0.55);
      gus.scale.setScalar(GS);
      showLbl(bubNext, t, T0(21) + 0.5, 1e9);
    } else bubNext.visible = false;
    gus.visible = gusOn;

    // S19 / S20 labels
    showLbl(lblGravity, t, T0(19) + 0.6, T0(20));
    showLbl(title, t, T0(20) + 0.5, T0(21));
    showLbl(sub, t, T0(20) + 1.0, T0(21));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const P3 = (x, u, dy) => [x, nat(u) + dy, zOf(x, u)];
  const PY = (x, u, y) => [x, y, zOf(x, u)];
  const bx = BX, wy = paddyY(BK);
  // S0 hook: fast low flight through the riverside village toward the mountain
  dir.add({ t0: 0, from: { pos: PY(-50, -46, 3.2), look: PY(-49, -10, 4) }, to: { pos: PY(-47, 38, nat(38) + 3), look: PY(-45, 80, nat(80) + 2) }, ease: ease.linear, push: 0, drift: 0.04 })
  // S1 planting: skim across the slope beside the seedling rows
    .add({ t0: T0(1), from: { pos: P3(-24, 6, 2.8), look: P3(-8, 24, 0.5) }, to: { pos: P3(8, 9, 2.6), look: P3(20, 28, 0.5) }, push: 0.08, drift: 0.08 })
  // S2-S3 storm: clouds roll in, then follow the mud down
    .add({ t0: T0(2), from: { pos: PY(-34, -14, 9), look: P3(-14, 40, 8) }, to: { pos: PY(8, -6, 6), look: P3(-6, 22, 0) }, push: 0.12, drift: 0.12 })
  // S4 dam
    .add({ t0: T0(4), from: { pos: PY(-90, 4, 62), look: PY(0, 44, 26) }, to: { pos: PY(-62, 16, 54), look: PY(0, 46, 24) }, push: 0.08, drift: 0.12 })
  // S5-S6 twist: rise while the slope steps up
    .add({ t0: T0(5), from: { pos: PY(45, -28, 16), look: P3(10, 20, 0) }, to: { pos: PY(-35, -10, 42), look: P3(-5, 50, 0) }, push: 0.06, drift: 0.12 })
  // S7 dry paddies: track along a step, looking up at the walls
    .add({ t0: T0(7), from: { pos: PY(38, 3 * DR + 2, paddyY(3) + 7), look: PY(18, 7 * DR, paddyY(6)) }, to: { pos: PY(-10, 3 * DR + 2, paddyY(3) + 6), look: PY(-28, 7 * DR, paddyY(6)) }, push: 0, drift: 0.04 })
  // S8-S9 forest: fly along the forest edge, then close on a spring
    .add({ t0: T0(8), from: { pos: PY(-90, 90, HT + 9), look: PY(-60, 125, nat(125)) }, to: { pos: PY(-14, 96, HT + 8), look: PY(-24, springU, nat(springU) + 1) }, push: 0.05, drift: 0.12 })
  // S10 pipes + channel
    .add({ t0: T0(10), from: { pos: PY(-16.8, 111, nat(111) + 3), look: PY(-23.5, 107, nat(107) + 0.8) }, to: { pos: PY(-15.5, 98.5, HT + 4.2), look: PY(-21, 99.8, HT + 0.5) }, push: 0.05, drift: 0.06 })
  // S11-S12 cascade: track down in front of the filling front
    .add({ t0: T0(11), from: { pos: PY(-8, 80, HT + 12), look: PY(6, 99, HT) }, to: { pos: PY(-30, -14, 12), look: PY(-12, 8, 4) }, ease: ease.linear, push: 0, drift: 0.08 })
  // S13-S14 storm breach + rebuild
    .add({ t0: T0(13), from: { pos: PY(bx + 16, BK * DR - 13, wy + 6), look: PY(bx, BK * DR, wy - 1) }, to: { pos: PY(bx - 9, BK * DR - 9, wy + 3.5), look: PY(bx - 1, BK * DR, wy - 0.8) }, push: 0.06, drift: 0.15 })
  // S15-S16 fun part: low along the dikes, then rise to the altitude pole
    .add({ t0: T0(15), from: { pos: PY(-60, 9 * DR + 2, paddyY(9) + 2.2), look: PY(-30, 12 * DR, paddyY(11)) }, to: { pos: PY(40, -70, 30), look: PY(AX, 0, 28) }, push: 0, drift: 0.05 })
  // S17 dig
    .add({ t0: T0(17), from: { pos: PY(DGX - 7, -8.5, 3.4), look: PY(DGX, 0, 2.0) }, to: { pos: PY(DGX + 5, -7, 3.8), look: PY(DGX + 0.5, 0, 2.2) }, push: 0.1, drift: 0.08 })
  // S18 Gus gag
    .add({ t0: T0(18), from: { pos: PY(bx + 11, BK * DR - 5.5, wy + 2.6), look: PY(bx + 2, BK * DR + 0.5, wy + 0.6) }, to: { pos: PY(bx - 2.5, BK * DR - 3.6, wy + 1.5), look: PY(bx + 1, BK * DR + 0.5, wy + 0.9) }, push: 0.05, drift: 0.3 })
  // S19 finale: fly up the terraces toward the forest
    .add({ t0: T0(19), from: { pos: PY(40, -10, 10), look: PY(20, 30, 20) }, to: { pos: PY(-10, 70, HT + 4), look: PY(-20, 130, nat(130)) }, push: 0, drift: 0.1 })
  // S20 reveal at golden hour
    .add({ t0: T0(20), from: { pos: PY(-70, -70, 16), look: PY(0, 40, 40) }, to: { pos: PY(-20, -38, 24), look: PY(0, 50, 52) }, push: 0.05, drift: 0.12 })
  // S21 outro: push toward Gus on the dike (Gus held low in frame, ~75% height)
  const gC = V3(8, paddyY(2) + 0.35 + 0.45, zOf(8, 2 * DR + WW + 0.22)), toCam = V3(0.45, 0, 1).normalize();
  const camAt = (d, side) => { const p = gC.clone().addScaledVector(toCam, d).add(V3(side, 0.3, 0)); return p; };
  const lookAt = (p, d) => { const fwd = gC.clone().sub(p).setY(0).normalize(); return gC.clone().addScaledVector(fwd, 0).add(V3(0, 0.3 + 0.15 * d, 0)); };
  dir.add({ t0: T0(21), orbit: { center: gC.toArray(), radius: 4.6, radius2: 3.7, height: 0.3, height2: 0.25, a0: 1.2, a1: -0.3, lookY: 1.05 }, ease: ease.linear, push: 0, drift: 0 });

  const W = words || [];
  const wordAt = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5), T0(11), T0(13) + 0.9, T0(15), wordAt(/^800/), wordAt(/^1,?500/), wordAt(/^2,?000/), wordAt(/^400/, T0(17)), T0(18) + 2.2, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(6) + 2.2, T0(7) + 0.7, T0(8) + 0.6, T0(14) + 0.5, T0(16) + 0.6, T0(16) + 3.4, T0(18) + 2.2, T0(20) + 0.5, T0(21) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 3.0, type: 'thud' }, { t: T0(13) + 0.9, type: 'thud' }, { t: T0(11) + 0.2, type: 'ding' }, { t: T0(18) + 1.7, type: 'ding' });

  // screen-anchored labels (placed after the camera for this frame): ny = NDC height (+1 top), frac = share of frame height
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const scr = (o, ny, frac, nx = 0) => {
    if (!o.visible) return;
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const half = Math.tan(THREE.MathUtils.degToRad(50 / 2)), d = o.userData.baseScale.y / (2 * half * frac);
    o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, nx * half * d).addScaledVector(_u, ny * half * d);
  };
  on(t => {
    dir.apply(t);
    scr(lblWalls, 0.66, 0.085); scr(lblWater, 0.66, 0.1); scr(lblForest, 0.68, 0.085); scr(lblDaily, 0.68, 0.08);
    scr(lbl2000, 0.72, 0.08); scr(lbl400, 0.46, 0.08); scr(lblGravity, 0.7, 0.075);
    scr(title, 0.74, 0.095); scr(sub, 0.5, 0.06);
    if (t >= T0(21) - 0.05) gus.rotation.y = Math.atan2(-(camera.position.z - gus.position.z), camera.position.x - gus.position.x) + 0.7 + Math.sin(t * 3.1) * 0.25;
    if (bubNext.visible) { _r.setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gus.position).add(V3(0, 0.62, 0)).addScaledVector(_r, 0.3); }
  });
  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- safety check: camera never under terrain / in water ----------------
  const update = t => updaters.forEach(f => f(t));
  const bad = [];
  for (let t = 0; t < DUR; t += 0.1) {
    dir.apply(t);
    const c = camera.position, u = uOf(c.x, c.z);
    const h = L.heightAt(c.x, u, stateAt(t)) + (u > 0 && u < UT ? 0.4 : 0.15);
    if (c.y < h + 0.8) bad.push(`${t.toFixed(1)}s cam y ${c.y.toFixed(1)} ground ${h.toFixed(1)}`);
  }
  if (bad.length) console.error('CAMERA LOW: ' + bad.slice(0, 20).join(' | '));
  return { director: dir, update, sfx };

  function reinst(m, f) { L.reinst(m, f); }
}
