// Kinderdijk windmills: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, placeHud, prism, house, cow, arrow, mill, steamStation, modernStation, sstep } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- levels ----------------
  const RIV = t => 2.4 - 1.5 * prog(t, T0(11) + 0.2, 1.6) * (1 - prog(t, T0(14), 3));
  const LOW = t => 0.3 + 1.1 * prog(t, T0(9) + 0.6, D(9) - 0.4);
  const HIGH = t => 0.3 + 2.5 * prog(t, T0(10) + 0.3, D(10) - 0.2) - 0.5 * prog(t, T0(11) + 1.2, 2.5) * (1 - prog(t, T0(13), 3));
  const SINK = t => -1.2 * prog(t, T0(6) + 0.3, D(6) - 0.2, ease.inOut);

  // ---------------- static land, river, dikes ----------------
  kit.plane(scene, [1100, 800], P.grass, [250, 0, -392]);                 // land north of the polder (z < 8)
  kit.box(scene, [20, 2.5, 700], 0x8fc46e, [-176, -2.5, 358]);            // berm along the river dike (x -186..-166)
  const river = kit.water(scene, [250, 2400], [-337, 2.4, 0]);
  kit.plane(scene, [900, 2400], 0x93c573, [-912, 3.2, 0]);                // far bank
  prism(kit, scene, 0x74ad55, { axis: 'z', from: -1200, to: -45, at: -200, base: 28, top: 8, h: 7.5, y: -2 });
  prism(kit, scene, 0x74ad55, { axis: 'z', from: -27, to: 1200, at: -200, base: 28, top: 8, h: 7.5, y: -2 });
  prism(kit, scene, 0x8fc46e, { axis: 'z', from: -1200, to: 1200, at: -472, base: 24, top: 6, h: 4, y: -0.5 });
  kit.box(scene, [5, 0.1, 1155], 0x5c6168, [-200, 5.5, -622]);           // dike road
  kit.box(scene, [5, 0.1, 1227], 0x5c6168, [-200, 5.5, 586]);
  kit.city(scene, [-820, -500, -490, 500], { seed: 31, minH: 6, maxH: 22, cell: 20, fill: 0.55 });
  const rT = rng(9);
  for (let i = 0; i < 70; i++) kit.tree(scene, [-500 - rT() * 300, 3.2, -500 + rT() * 1000], 1.6 + rT() * 1.4);

  // canals (boezems) and their banks: row-1 bank z=0 (top 2.2), low canal z -18..-6, row-2 bank z=-24 (top 3.6), high canal z -42..-30, north bank z=-48
  const BK = 0x7fb860;
  prism(kit, scene, BK, { axis: 'x', from: -195, to: 900, at: 0, base: 16, top: 10, h: 4.2, y: -2 });
  prism(kit, scene, BK, { axis: 'x', from: -195, to: 900, at: -24, base: 12, top: 8, h: 5.6, y: -2 });
  prism(kit, scene, BK, { axis: 'x', from: -195, to: 900, at: -48, base: 12, top: 6, h: 5.6, y: -2 });
  kit.box(scene, [1100, 0.1, 2.4], 0xd8cdb4, [350, 2.2, 3.2]);          // footpath on the row-1 bank
  kit.plane(scene, [1100, 14], 0x557a6a, [355, 0.05, -12]);
  kit.plane(scene, [1100, 14], 0x557a6a, [355, 0.05, -36]);
  const lowW = kit.water(scene, [1100, 14.5], [355, 0.3, -12.25]);
  const highW = new THREE.Mesh(new THREE.PlaneGeometry(1114, 17), lowW.material); highW.rotation.x = -Math.PI / 2; highW.position.set(357, 0.3, -36.5); scene.add(highW);
  const highOut = kit.water(scene, [16, 16], [-206, 2.4, -36]);          // channel through the sluice (river side)

  // sluice at the end of the high canal (gap in the river dike z -45..-27)
  const sluice = new THREE.Group(); scene.add(sluice);
  for (const z of [-45.5, -26.5]) kit.box(sluice, [28, 8.5, 3], 0xc9c3b8, [-200, -2, z]);
  kit.box(sluice, [26, 0.6, 18], 0x9c968c, [-200, -2, -36]);
  kit.box(sluice, [6, 0.8, 22], 0x8a847a, [-200, 6.5, -36]);             // road deck
  const gate = kit.box(sluice, [1.2, 5.2, 16], 0x5a4a3a, [-206, -0.6, -36]);
  for (const z of [-44, -28]) kit.box(sluice, [1.6, 10, 1.2], 0x3f3a35, [-206, 0, z]);
  const gush = [];
  for (let k = 0; k < 90; k++) gush.push(kit.box(scene, [0.5, 0.35, 0.8], 0xeef8ff, [0, 0, 0], { roughness: 0.4 }));

  // pumping stations north of the canals, next to the dike
  const steam = steamStation(kit, scene, [-166, 0, -80], 0);
  const modern = modernStation(kit, scene, [-170, 0, -118], Math.PI / 2);
  const spouts = [];
  for (const z of [-125, -118, -111]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3, 12), kit.mat(0x3a4148)); m.rotation.z = Math.PI / 2; m.position.set(-209, 2.6, z); scene.add(m);
    for (let k = 0; k < 10; k++) spouts.push({ m: kit.box(scene, [0.9, 0.9, 1.6], 0xeef8ff, [0, 0, 0], { roughness: 0.4 }), z, k });
  }

  // station yard: service road with cars and workers, tree clumps (all only seen in S17)
  const yard = new THREE.Group(); scene.add(yard);
  kit.box(yard, [6, 0.1, 120], 0x7d838a, [-146, 0, -110]);
  const rY = rng(77);
  for (let i = 0; i < 40; i++) { const z = -60 - rY() * 100, x = rY() < 0.5 ? -182 + rY() * 4 : -136 + rY() * 10; kit.tree(yard, [x, 0, z], 1.4 + rY() * 1.2); }
  for (let i = 0; i < 8; i++) kit.tree(yard, [-158 + rY() * 8, 0, -96 - rY() * 6], 1.2 + rY());
  const yardCars = [], yardPeople = [];
  for (let i = 0; i < 6; i++) yardCars.push(kit.car(yard, [0, 0.05, 0], P.cars[(i + 2) % P.cars.length], 0));
  for (let i = 0; i < 12; i++) yardPeople.push(kit.person(yard, [0, 0, 0], 1));
  for (let z = -62; z > -160; z -= 4) kit.box(yard, [0.2, 1.2, 0.2], 0x6b5a48, [-142.5, 0, z]);
  on(t => {
    yard.visible = t >= T0(17) - 0.01;
    if (!yard.visible) return;
    yardCars.forEach((c, i) => { const v = i % 2 ? 7 : -6, z = -165 + (((i * 31 + v * t) % 110) + 110) % 110; c.position.set(-146 + (i % 2 ? 1.3 : -1.3), 0.05, z); c.rotation.y = v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    yardPeople.forEach((p, i) => { const v = i % 2 ? 1.4 : -1.2, z = -150 + (((i * 17 + v * t) % 90) + 90) % 90; p.position.set(-150.5 - (i % 3) * 0.8, 0, z); });
  });

  // ---------------- the polder (everything in it sinks in S6) ----------------
  const polder = new THREE.Group(); scene.add(polder);
  kit.plane(polder, [900, 700], P.grass, [284, 0, 358]);
  const rP = rng(42), greens = [0x9ccf7a, 0x8fc46c, 0xa7d684, 0x94ca72, 0xb0d98c];
  const DX = [];
  for (let i = 0; i < 18; i++) DX.push(-150 + i * 30);
  for (let i = 0; i < 17; i++) kit.plane(polder, [27, 380], greens[i % 5], [DX[i] + 15, 0.012, 202]);
  // ditches (grow in S1), collector ditch along z=11
  const ditchMat = kit.mat(P.water, { roughness: 0.35, metalness: 0.1 });
  const ditches = DX.map(x => { const m = kit.box(polder, [1.8, 0.08, 380], 0, [x, 0, 202], { material: ditchMat }); m.castShadow = false; return m; });
  const collector = kit.box(polder, [560, 0.08, 2.6], 0, [114, 0, 11], { material: ditchMat }); collector.castShadow = false;
  // puddles (the swamp before drainage)
  const puddles = [];
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 10), ditchMat);
    m.position.set(-160 + rP() * 300, 0.03, 16 + rP() * 160); m.scale.set(2 + rP() * 6, 1, 1.5 + rP() * 4); m.receiveShadow = true; polder.add(m); puddles.push(m);
  }
  // grass tufts + reeds (instanced)
  const tuftGeo = new THREE.ConeGeometry(0.22, 0.8, 5); tuftGeo.translate(0, 0.4, 0);
  const NT = 9000, tufts = new THREE.InstancedMesh(tuftGeo, kit.mat(0x5f9a45), NT); tufts.castShadow = false; tufts.receiveShadow = true; polder.add(tufts);
  const o3 = new THREE.Object3D();
  for (let i = 0; i < NT; i++) {
    let x, z;
    if (i < 6500) { x = -166 + rP() * 230; z = 14 + rP() * 150; } else { x = -166 + rP() * 500; z = 14 + rP() * 300; }
    const nearD = DX.some(dx => Math.abs(x - dx) < 1.6);
    const reed = nearD || Math.abs(z - 11) < 2.5;
    o3.position.set(x, 0, z); o3.rotation.set((rP() - 0.5) * 0.4, rP() * 6, (rP() - 0.5) * 0.4);
    const sc = reed ? 1.0 : 0.55; o3.scale.set(sc, reed ? 1.4 + rP() * 0.6 : 0.45 + rP() * 0.5, sc); o3.updateMatrix(); tufts.setMatrixAt(i, o3.matrix);
  }
  // fence posts along some ditches
  for (let i = 0; i < 6; i++) for (let z = 16; z < 170; z += 6) kit.box(polder, [0.18, 1.2, 0.18], 0x6b5a48, [DX[i] + 2.4, 0, z]);
  // cows, farms, willows, farmer
  const cows = [];
  for (let i = 0; i < 34; i++) cows.push(cow(kit, polder, [-158 + rP() * 330, 0, 20 + rP() * 170], rP() * 6));
  const farms = [[-120, 120], [-40, 170], [60, 110], [150, 160], [-90, 230], [240, 120], [20, 260]];
  farms.forEach(([x, z], i) => { house(kit, polder, [x, 0, z], 12, 8, 4.5, (i % 2) * 0.4, i % 3 ? 0xb8553f : 0xe9e2d4, 0x3f4a52); for (let k = 0; k < 4; k++) kit.tree(polder, [x - 10 + k * 6, 0, z - 9], 1.6); });
  for (let i = 0; i < 6; i++) for (let z = 30; z < 200; z += 22) kit.tree(polder, [DX[i * 3] - 3, 0, z + i * 3], 1.2 + ((i + z) % 3) * 0.2);
  const farmer = kit.person(polder, [-138, 0, 52], 1);
  const lineGuy = kit.person(polder, [-146, 0, 63], 1);
  // flow dashes along the ditches (S1-S2)
  const dashes = [];
  for (let k = 0; k < 70; k++) { const m = kit.box(polder, [0.5, 0.12, 1.6], 0xe8f6ff, [0, 0.04, 0], { roughness: 0.4 }); m.castShadow = false; dashes.push(m); }
  // water piling up at the dike foot (S2)
  const pool = kit.box(polder, [26, 1, 80], 0, [-153, 0, 52], { material: ditchMat }); pool.castShadow = false;
  // red "sinking" arrows (S6)
  const downs = [];
  for (let i = 0; i < 5; i++) { const a = arrow(kit, scene, 0xe8402f, 0.8); downs.push({ a, x: -150 + i * 16, z: 62 + (i % 2) * 22 }); }

  // ---------------- mills ----------------
  const mills = [];
  const addMill = (x, y, z, type, rot, tA, parent = scene, opts = {}) => {
    const m = mill(kit, parent, [x, y, z], { type, rot, ...opts }); m.tA = tA; m.phase = (mills.length * 0.77) % (Math.PI / 2); mills.push(m); m.x = x; m.z = z; m.y = y; return m;
  };
  const hero = addMill(-176, 0, 60, 'brick', Math.PI / 2, T0(4) + 0.2, scene, { tailZ: -9 });
  const R1 = [], R2 = [];
  for (let i = 0; i < 8; i++) {
    const tA = i < 3 ? T0(9) + 0.3 + i * 0.45 : T0(12) + 0.35 + (i - 3) * 0.28;
    R1.push(addMill(-150 + 48 * i, 2.2, 0, 'brick', 0, tA, scene, { tailZ: -5.4 }));
  }
  for (let i = 0; i < 8; i++) {
    const tA = i < 3 ? T0(10) + 0.2 + i * 0.4 : T0(12) + 0.5 + (i - 3) * 0.28;
    R2.push(addMill(-126 + 48 * i, 3.6, -24, 'thatch', 0, tA, scene, { tailZ: -6 }));
  }
  const E2 = addMill(-176, 0, 112, 'thatch', Math.PI / 2, T0(14) + 0.5, scene, { tailZ: -9 });
  const E3 = addMill(-176, 0, 164, 'thatch', Math.PI / 2, T0(14) + 1.0, scene, { tailZ: -9 });
  const GAG = R1[3];
  const angOf = (m, t) => {
    const s = t - (m.tA + 0.5); let a = s <= 0 ? 0 : (s < 1 ? 0.75 * s * s : 1.5 * (s - 0.5));
    if (m === GAG) a += 4.2 * prog(t, T0(16), D(16) - 1.2, ease.smooth);
    return m.phase + a;
  };

  // gauge next to the hero wheel (S5): staff with marks, bright band at 1.5 m
  const gauge = new THREE.Group(); gauge.position.set(-171.5, 0, 51.5); scene.add(gauge);
  kit.box(gauge, [0.35, 3.2, 0.35], 0xf4f1ea, [0, 0, 0]);
  for (let h = 0.25; h < 3.2; h += 0.25) kit.box(gauge, [0.5, 0.06, 0.4], 0x222222, [0, h, 0]);
  const band = kit.box(gauge, [0.7, 0.14, 0.6], 0xe8402f, [0, 1.5, 0], { emissive: 0xe8402f, emissiveIntensity: 0.6 });
  gauge.visible = false;

  // level line + dimension arrow (S3)
  const lvl = kit.rod(scene, [-214, 2.4, 62], [-90, 2.4, 62], 0.22, 0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const dimUp = arrow(kit, scene, 0xe8402f, 0.35), dimDn = arrow(kit, scene, 0xe8402f, 0.35);

  // staircase arrows (S8)
  const st1 = arrow(kit, scene, 0x1f6fe0, 1.2), st2 = arrow(kit, scene, 0x1f6fe0, 1.2), st3 = arrow(kit, scene, 0x1f6fe0, 1.2);

  // ---------------- traffic: barges, dike cars, walkers ----------------
  const barges = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [8, 2.4, 44], [0x3a3f47, 0x7a2f2a, 0x2f4f6a][n % 3], [0, -1.4, 0]);
    kit.box(g, [6.8, 1.6, 26], 0x9aa1a8, [0, 1, 4]);
    kit.box(g, [6, 4.2, 6], 0xf4f1ea, [0, 1, -17]);
    kit.box(g, [6.2, 0.9, 6.2], 0x2d3a46, [0, 4.2, -17]);
    for (let L = 0; L < 3; L++) for (let c = 0; c < 4; c++) kit.box(g, [6.4, 2.5, 5.8], [0xd9534f, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xe9e2d4][(n + L * 2 + c) % 5], [0, 1.8 + L * 2.6, 14 - c * 6.4]);
    barges.push({ g, x: [-330, -300, -380, -275, -350][n], v: [9, -8, 7, 10, -9][n], z0: n * 380 });
  }
  const dikeCars = [];
  for (let n = 0; n < 9; n++) dikeCars.push({ c: kit.car(scene, [0, 5.5, 0], P.cars[n % P.cars.length], 0), v: n % 2 ? 13 : -12, z0: n * 160, lane: n % 2 ? -1.2 : 1.2 });
  const walkers = [];
  for (let n = 0; n < 14; n++) walkers.push({ p: kit.person(scene, [0, 2.2, 0], 1), x0: -170 + n * 37, v: n % 2 ? 1.3 : -1.1 });

  // ---------------- Gus ----------------
  const GS = 2.6;
  const gusRide = kit.pigeon(GAG.arms[1], GS); gusRide.position.set(-0.5, 11.2, 0.7); gusRide.rotation.z = Math.PI / 2; gusRide.visible = false;
  const stars = new THREE.Group(); stars.position.set(0.6, 1.75, 0); gusRide.add(stars);
  for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), kit.mat(0xffd23f, { emissive: 0xffb400, emissiveIntensity: 0.6 })); s.position.set(Math.cos(k * 2.1) * 0.45, 0, Math.sin(k * 2.1) * 0.45); stars.add(s); }
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const tDetach = T1(16) - 1.5;

  // ---------------- HUD labels (screen-fixed, never in the 42-58% caption band) ----------------
  const hud = [];
  const H = (text, t0, t1, sx, sy, frac, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ spr: s, t0, t1, sx, sy, frac }); return s; };
  const yel = { color: '#ffd23f' };
  H('2 m BELOW SEA LEVEL', T0(3) + 1.0, T0(4), 0, 0.68, 0.085);
  H('SCOOP WHEEL', T0(4) + 2.2, T0(5), 0, 0.7, 0.08);
  H('MAX LIFT ≈ 1.5 m', T0(5) + 1.0, T0(6), 0, 0.68, 0.085, yel);
  H('PEAT SHRINKS', T0(6) + 0.8, T0(7), 0, 0.68, 0.085);
  H('LIFT IN STEPS', T0(8) + 0.3, T0(9), 0, 0.68, 0.09, yel);
  H('BOEZEM', T0(9) + 2.4, T0(10), 0, 0.68, 0.1);
  H('2ND LIFT', T0(10) + 0.6, T0(11), 0, 0.68, 0.09, yel);
  H('RIVER LEK', T0(11) + 2.6, T0(12), 0, -0.68, 0.085);
  H('8 BRICK MILLS · 1738', (at(/1738|thirty/, T0(13)) ?? T0(13) + 1.5) - 0.2, T0(14), 0, 0.7, 0.075);
  H('8 THATCHED · 1740', (at(/1740|forty/, T0(13) + 1.5) ?? T0(13) + 3.6) - 0.2, T0(14), 0, -0.7, 0.075);
  H('19', (at(/^19|nineteen/, T0(14)) ?? T0(14) + 2.2) - 0.1, T0(15), 0, 0.64, 0.17, yel);
  H('STEAM PUMPS · 1868', T0(17) + 1.4, T0(17) + 4.4, 0, 0.68, 0.075);
  H('ELECTRIC PUMPS TODAY', T0(17) + 4.6, T0(18), 0, 0.68, 0.075);
  H('KINDERDIJK', T0(18) + 0.5, END + 1, 0, 0.76, 0.1);
  H('19 mills · 1738–1740', T0(18) + 1.0, END + 1, 0, 0.47, 0.045);

  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const rv = RIV(t);
    river.position.y = rv; highOut.position.y = Math.min(rv, HIGH(t));
    lowW.position.y = LOW(t); highW.position.y = HIGH(t);
    polder.position.y = SINK(t);

    // S0-S2: puddles shrink as ditches are dug, water flows, pool piles at the dike
    const dig = prog(t, T0(1) + 0.2, D(1) * 0.8, ease.out);
    ditches.forEach((m, i) => { const k = clamp(dig * 1.6 - i * 0.04); m.scale.z = Math.max(0.001, k); m.position.z = 12 + 190 * k; m.visible = k > 0.005; });
    collector.scale.x = Math.max(0.001, dig); collector.position.x = -166 + 280 * dig; collector.visible = dig > 0.005;
    puddles.forEach((m, i) => { const k = 1 - prog(t, T0(1) + 0.3 + (i % 10) * 0.12, 1.2); m.visible = k > 0.02; m.scale.y = 1; if (m.visible) { const b = m.userData.b || (m.userData.b = [m.scale.x, m.scale.z]); m.scale.x = b[0] * k; m.scale.z = b[1] * k; } });
    const flowOn = t >= T0(1) + 0.6 && t < T0(3);
    dashes.forEach((d, k) => {
      d.visible = flowOn; if (!flowOn) return;
      const u = ((t * 0.35 + k * 0.137) % 1);
      if (k < 20) { d.position.set(lerp(110, -164, u), 0.06, 11 + ((k % 3) - 1) * 0.5); d.rotation.y = Math.PI / 2; }
      else { const i = k % 8; d.position.set(DX[i], 0.06, lerp(170, 12, u)); d.rotation.y = 0; }
    });
    const pk = prog(t, T0(1) + 2.0, (T1(2) - T0(1)) - 1.5, ease.out);
    pool.visible = t >= T0(1) + 2.0 && t < T0(4); pool.scale.set(Math.max(0.01, 0.3 + 0.7 * pk), Math.max(0.01, pk * 0.9), Math.max(0.01, 0.2 + 0.8 * pk)); pool.position.y = 0;
    cows.forEach((c, i) => { c.userData.head.rotation.z = -0.5 - 0.35 * Math.max(0, Math.sin(t * 1.7 + i)); });
    farmer.position.x = -138 + Math.sin(t * 0.6) * 3; lineGuy.position.z = 63 + Math.sin(t * 0.5 + 1) * 2;

    // S3 level line + dimension arrows
    const lk = prog(t, T0(3) + 0.3, 1.4, ease.out);
    lvl.visible = t >= T0(3) && t < T0(4); kit.growRod(lvl, lvl.visible ? Math.max(0.002, lk) : 0); lvl.visible = t >= T0(3) && t < T0(4);
    const dk = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 1.0, 0.6, ease.out) : 0;
    dimUp.userData.set([-125, 1.2, 62], [-125, 2.4, 62], dk); dimDn.userData.set([-125, 1.2, 62], [-125, 0.0, 62], dk);

    // mills: rise, sails, wheel, spray
    mills.forEach(m => {
      const k = t < m.tA ? 0 : prog(t, m.tA, 0.7, ease.back);
      kit.popScale(m.group, k);
      const a = angOf(m, t);
      m.sails.rotation.z = a; m.wheel.rotation.x = a * 0.9;
      m.setSpray(t, k > 0.99 && t > m.tA + 1.4 && (m === hero ? true : t > T0(9)));
    });

    // S5 gauge
    gauge.visible = t >= T0(5) && t < T0(6);
    band.material.emissiveIntensity = 0.4 + 0.5 * Math.max(0, Math.sin(t * 8));

    // S6 sinking arrows
    downs.forEach((d, i) => { const k = t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.3 + i * 0.15, 0.5, ease.out) : 0; const y = 7 + Math.sin(t * 5 + i) * 0.6 + SINK(t); d.a.userData.set([d.x, y + 7, d.z], [d.x, y, d.z], k); });

    // S8 staircase arrows
    const s8 = t >= T0(7) + 0.3 && t < T0(9);
    st1.userData.set([-138, -0.6, 16], [-138, 2.4, -11], s8 ? prog(t, T0(8) + 0.1, 0.6, ease.out) : 0);
    st2.userData.set([-138, 2.4, -11], [-138, 4.4, -35], s8 ? prog(t, T0(8) + 0.8, 0.6, ease.out) : 0);
    st3.userData.set([-150, 4.4, -36], [-236, 3.0, -36], s8 ? prog(t, T0(8) + 1.5, 0.7, ease.out) : 0);

    // S11 sluice gate + gush
    const gk = prog(t, T0(11) + 1.0, 1.2) * (1 - prog(t, T0(13), 1.5));
    gate.position.y = -0.6 + 6.5 * gk;
    const hw = HIGH(t);
    gush.forEach((g, k) => {
      g.visible = gk > 0.3; if (!g.visible) return;
      const h1 = (k * 0.6180339) % 1, h2 = (k * 0.7548776) % 1, u = ((t * (0.8 + 0.3 * h2) + h1) % 1);
      g.position.set(-207 - u * 18, hw + 0.2 + 1.2 * u - 3.5 * u * u * (hw - rv + 0.6) / 1.8, -36 + (h2 - 0.5) * 14 + Math.sin(k + t * 3) * 0.4);
      g.scale.setScalar(0.8 + u * 0.8);
    });

    // S17 stations
    steam.visible = modern.visible = t >= T0(17) - 0.01;
    steam.userData.update(t);
    spouts.forEach(s => { const u = ((t * 1.2 + s.k / 10) % 1); s.m.position.set(-210.5 - u * 9, 2.6 + 0.8 * u - 3.2 * u * u, s.z + Math.sin(s.k * 3) * 0.4); s.m.visible = t >= T0(17); });

    // traffic
    barges.forEach(b => { const z = -900 + (((b.z0 + b.v * t) % 1800) + 1800) % 1800; b.g.position.set(b.x, rv, z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    // hook barge: guaranteed to pass the camera during S0
    if (t < T0(1)) barges[0].g.position.set(-238, rv, lerp(150, 10, clamp(t / T0(1))));
    dikeCars.forEach(d => { const z = -900 + (((d.z0 + d.v * t) % 1800) + 1800) % 1800; d.c.position.set(-200 + d.lane, 5.5, z); d.c.rotation.y = d.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    walkers.forEach(w => { const x = -170 + (((w.x0 + 170 + w.v * t) % 520) + 520) % 520; w.p.position.set(x, 2.2, w.v > 0 ? 2.6 : 3.8); w.p.visible = !R1.some(m => m.group.visible && Math.abs(m.x - x) < 7); });

    // Gus: rides a sail (S16), flies off dizzy, lands on a cap at the end
    gusRide.visible = t >= T0(15) + 0.4 && t < tDetach;
    stars.rotation.y = t * 7; stars.visible = t > T0(16) + 2.0;
    gusRide.userData.flap(t, false);
    gus.visible = false;
    if (t >= tDetach && t < T0(17)) {
      GAG.sails.rotation.z = angOf(GAG, tDetach); GAG.group.updateMatrixWorld(true);
      const p0 = new THREE.Vector3(); gusRide.getWorldPosition(p0);
      GAG.sails.rotation.z = angOf(GAG, t);
      const k = (t - tDetach);
      gus.visible = true; gus.position.set(p0.x + k * 7, p0.y + k * 2.2 + Math.sin(k * 9) * 0.7, p0.z + k * 4.5);
      gus.rotation.set(Math.sin(k * 8) * 0.5, -0.5, Math.sin(k * 6) * 0.25); gus.userData.flap(t, true);
    } else if (t >= T0(19) - 0.2) {
      const cap = R1[7]; const k = prog(t, T0(19) - 0.2, 1.5, ease.out);
      const top = new THREE.Vector3(cap.x, cap.y + cap.H + 2.45, cap.z - 0.6);
      gus.visible = true; gus.position.set(top.x + lerp(-24, 0, k), top.y + lerp(14, 0, k), top.z + lerp(-26, 0, k));
      gus.rotation.set(0, -0.9 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera));
  const cr = ease.cruise;
  const hx = hero.x, hz = hero.z, wz = hz - 5.6;                 // hero wheel at world (hx - 1, 0.6, hz - 5.6)
  // S0 hook: low fast skim over the swamp toward the river dike, a barge floats above
  dir.follow(0, (t, u) => { const k = ease.linear(u); const x = lerp(-5, -150, k); return { pos: [x, 1.75 + Math.sin(t * 2.2) * 0.2, lerp(50, 40, k)], look: [x - 45, lerp(3.2, 5.0, k), lerp(34, 24, k)] }; });
  // S1-S2 ditches dug, water flows, piles up at the dike
  dir.follow(T0(1), (t, u) => {
    const k1 = cr(clamp((t - T0(1)) / D(1)));
    if (t < T0(2)) return { pos: [lerp(-40, -95, k1), lerp(30, 18, k1), lerp(130, 100, k1)], look: [lerp(-90, -130, k1), 0, lerp(50, 45, k1)] };
    const k = clamp((t - T0(2)) / (T0(3) - T0(2)));
    return { pos: [lerp(-95, -125, k), lerp(18, 9, k), lerp(100, 82, k)], look: [lerp(-130, -158, k), lerp(0, 0.5, k), lerp(45, 50, k)] };
  });
  // S3 water level line: the river is higher than you
  dir.follow(T0(3), (t, u) => { const k = cr(u); return { pos: [lerp(-66, -108, k), lerp(4.2, 3.4, k), lerp(104, 80, k)], look: [lerp(-150, -165, k), 2.4, lerp(62, 58, k)] }; });
  // S4 the first mill rises
  dir.follow(T0(4), (t, u) => { const k = cr(u); const a = lerp(0.95, 0.55, k), r = lerp(58, 36, k); return { pos: [hx + Math.cos(a) * r, lerp(7, 10, k), hz + Math.sin(a) * r], look: [hx + 2, lerp(10, 11, k), hz] }; });
  // S5 close on the scoop wheel
  dir.follow(T0(5), (t, u) => { const k = cr(u); return { pos: [hx + lerp(9, 4, k), lerp(3.4, 2.6, k), wz - lerp(13, 9, k)], look: [hx - 1.6, 1.0, wz] }; });
  // S6 the polder sinks
  dir.follow(T0(6), (t, u) => { const k = cr(u); return { pos: [lerp(-100, -125, k), lerp(7.5, 5.5, k), lerp(96, 86, k)], look: [lerp(-165, -172, k), lerp(3, 2, k), lerp(70, 66, k)] }; });
  // S7-S8 swing up: the staircase
  dir.follow(T0(7), (t, u) => { const k = cr(u); return { pos: [lerp(-70, -100, k), lerp(7, 32, k), lerp(90, 52, k)], look: [lerp(-140, -150, k), lerp(3, 1, k), lerp(44, -16, k)] }; });
  // S9 first row of mills along the boezem
  dir.follow(T0(9), (t, u) => { const k = cr(u); const x = lerp(-185, -95, k); return { pos: [x, lerp(13, 15, k), 30], look: [x + 45, 6, -10] }; });
  // S10 second row seen from the north, high canal filling
  dir.follow(T0(10), (t, u) => { const k = cr(u); const x = lerp(-150, -70, k); return { pos: [x, lerp(17, 13, k), lerp(-82, -74, k)], look: [x + 38, 5, -30] }; });
  // S11 sluice opens into the Lek
  dir.follow(T0(11), (t, u) => { const k = cr(u); const a = lerp(-0.25, -0.95, k), r = lerp(34, 28, k); return { pos: [-210 - Math.cos(a) * r * 0.9, lerp(11, 8, k), -36 - Math.sin(a) * r], look: [-207, 2.5, -36] }; });
  // S12 lots of mills pop up
  dir.follow(T0(12), (t, u) => { const k = cr(u); const x = lerp(-90, 70, k); return { pos: [x, lerp(52, 44, k), 105], look: [x + 50, 6, -12] }; });
  // S13 brick row in front, thatched row behind
  dir.follow(T0(13), (t, u) => { const k = cr(u); const x = lerp(30, 140, k); return { pos: [x, lerp(9, 11, k), 42], look: [x + 32, 12, -14] }; });
  // S14 all nineteen, wide
  dir.follow(T0(14), (t, u) => { const k = cr(u); return { pos: [lerp(-262, -232, k), lerp(36, 30, k), lerp(105, 175, k)], look: [lerp(30, 0, k), 6, lerp(-10, 20, k)] }; });
  // S15-S16 sail sweeps past the lens, then pull back to Gus riding the sail
  const gh = new THREE.Vector3(GAG.x, GAG.y + GAG.H + 0.6, GAG.z + 4.4);
  const gw = new THREE.Vector3();
  const gusAt = t => { const keep = GAG.sails.rotation.z; GAG.sails.rotation.z = angOf(GAG, Math.min(t, tDetach)); GAG.group.updateMatrixWorld(true); gusRide.getWorldPosition(gw); GAG.sails.rotation.z = keep; GAG.group.updateMatrixWorld(true); return gw.clone(); };
  dir.follow(T0(15), (t, u) => {
    if (t < T0(16)) { const k = clamp((t - T0(15)) / (T0(16) - T0(15))); return { pos: [gh.x + lerp(4, 6, k), gh.y - lerp(2, 1, k), gh.z + lerp(11, 14, k)], look: [gh.x - 2, gh.y + 2, gh.z] }; }
    const k = cr(clamp((t - T0(16)) / (T0(17) - T0(16))));
    const g = gusAt(t), w = 0.55 * (1 - 0.4 * prog(t, tDetach, 1.2));
    const lk = gh.clone().lerp(g, w);
    if (t > tDetach) lk.lerp(gus.position, 0.5 * prog(t, tDetach, 1.0));
    return { pos: [lk.x + lerp(6, 9, k), lk.y + 1.5, gh.z + lerp(17, 21, k)], look: [lk.x, lk.y, lk.z] };
  });
  // S17 pumping stations take over
  dir.follow(T0(17), (t, u) => { const k = cr(u); const a = lerp(0.3, 2.2, k), r = lerp(56, 44, k); return { pos: [-166 + Math.sin(a) * r, lerp(19, 12, k), -98 + Math.cos(a) * r], look: [-168, lerp(11, 6, k), lerp(-84, -112, k)] }; });
  // S18-S19 golden hour along the low canal, then up to Gus on a cap
  const cap7 = R1[7];
  dir.follow(T0(18), (t, u) => {
    if (t < T0(19)) { const k = cr(clamp((t - T0(18)) / D(18) + 0)); const x = lerp(-66, 100, k); return { pos: [x, 6, -12.5], look: [x + 60, 10, -10] }; }
    const k = ease.cruise(clamp((t - T0(19)) / (END - T0(19))));
    // quadratic Bezier that crosses the row-1 line in the gap between the sail discs of R1[6] and R1[7]
    const P0 = [104, 6, -12.5], P1 = [160, 15, -9], P2 = [cap7.x - 21, cap7.y + cap7.H + 8, 22];
    const bz = j => (1 - k) * (1 - k) * P0[j] + 2 * (1 - k) * k * P1[j] + k * k * P2[j];
    return { pos: [bz(0), bz(1), bz(2)], look: [lerp(170, cap7.x, k), lerp(10, cap7.y + cap7.H + 2, k), lerp(-10, cap7.z, k)] };
  });

  // follow the camera with the shadow-casting sun; place HUD labels
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const lx = cam.position.x + fwd.x * 60, lz = cam.position.z + fwd.z * 60, g = prog(t, T0(18) - 0.3, 1.6);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
    hud.forEach(h => { if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; } placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.4, ease.back)); });
  });

  // framing check: key camera moments must see their subject
  const occ = []; scene.traverse(o => o.isMesh && !o.isInstancedMesh && occ.push(o));
  [[T0(5) + 0.5, [hx - 1.6, 1.0, wz]], [T0(15) + 0.5, [gh.x, gh.y, gh.z]], [T0(16) + 2, [gh.x, gh.y, gh.z]], [T0(4) + 2, [hx, 10, hz]]].forEach(([t, tgt]) => {
    dir.apply(t); const c = camera.position;
    if (!kit.isClear(occ.filter(o => !o.parent || !mills.some(m => m.group === o.parent)), [c.x, c.y, c.z], tgt, 3)) console.error(`kinderdijk: view blocked at t=${t.toFixed(1)}`);
  });

  // punches on punchlines and numbers
  dir.punch([T0(2), T0(5) + 0.2, T0(7), T0(12), at(/^2$|two/i, T0(3)), at(/half/, T0(5)), at(/1738|thirty/, T0(13)), at(/1740|forty/, T0(13) + 1.5), at(/^19|nineteen/, T0(14)), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  [hero, ...R1.slice(0, 3), ...R2.slice(0, 3), E2, E3].forEach(m => sfx.push({ t: m.tA, type: 'thud' }));
  sfx.push({ t: T0(11) + 1.0, type: 'ding' }, { t: T0(16) + 2.0, type: 'ding' }, { t: T0(19) + 1.3, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`kinderdijk: ${mills.length} mills`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
