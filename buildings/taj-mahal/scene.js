// Taj Mahal — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { PL, PLH, BA, BODY_TOP, DRUM_TOP, DOME_TOP, FINIAL_TOP, MIN_XZ, MIN_H, RIVER_Z, G, MOSQUE_X, instBoxes, prismGeo, octagon, archGeo, onionGeo, chhatri, minaret, buildMausoleum, buildMosque, agraBlocks, stall, rickshaw, cow, elephant, withFollow, liveLabel } from './lib.js';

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
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;

  // ---------------- ground: river to the north, a soil block under the site ----------------
  kit.water(scene, [3000, 1500], [0, -0.6, RIVER_Z - 750]);
  const SITE = 62;
  const SAND = 0xe2d3b4;
  kit.plane(scene, [1440, 1560], SAND, [-780, 0, RIVER_Z + 780]);       // west
  kit.plane(scene, [1440, 1560], SAND, [780, 0, RIVER_Z + 780]);        // east
  kit.plane(scene, [2 * SITE, 1440], SAND, [0, 0, SITE + 720]);             // south of the site
  kit.plane(scene, [3000, 1240], 0xcfd8a8, [0, 0.0, -880]);                  // far (north) bank
  const soilMat = kit.mat(0xc9ae84, { unique: true, transparent: true });
  const soil = kit.box(scene, [2 * SITE, 34, 2 * SITE + 0.01], 0, [0, -34, 0], { material: soilMat });
  soil.position.z = (RIVER_Z + SITE) / 2 + 0; soil.scale.z = (SITE - RIVER_Z) / (2 * SITE);   // from the riverbank to the south edge
  const soilWet = new THREE.Color(0x8d6d4c), soilDry = new THREE.Color(0xc9ae84);
  // riverbank ghats (steps) along the river edge
  for (let x = -600; x < 600; x += 40) if (Math.abs(x) > 70) for (let k = 0; k < 3; k++) kit.box(scene, [30, 0.5, 2], 0xd8c39a, [x + 15, -0.6 + k * 0.2, RIVER_Z - 2 - k * 2]);

  // ---------------- Agra: city filler, bazaar street, roads ----------------
  const inComplex = (x, z) => x > -175 && x < 175 && z > -70 && z < 385;
  const inBazaar = (x, z) => x > -400 && x < -140 && Math.abs(z) < 15;
  agraBlocks(scene, kit, rng, { x0: -720, z0: -58, x1: 720, z1: 900, cell: 22, seed: 4, skip: (x, z) => inComplex(x, z) || inBazaar(x, z) || (Math.abs(z - 372) < 10) || (Math.abs(x - 168) < 12 && z < 380) });
  agraBlocks(scene, kit, rng, { x0: -800, z0: -900, x1: 800, z1: -280, cell: 30, seed: 9, fill: 0.55, minH: 5, maxH: 12 });
  const rT = rng(31);
  for (let i = 0; i < 70; i++) kit.tree(scene, [-500 + rT() * 1000, 0, -270 - rT() * 80], 1.8 + rT() * 1.6);
  kit.plane(scene, [1400, 14], 0x9a9a96, [0, 0.03, 372]);                    // road south of the gate
  kit.plane(scene, [14, 330], 0xb9ad94, [166, 0.03, 220]);                   // haul road east of the garden

  // bazaar (x from -390 to -150, street along z = 0)
  const bz = new THREE.Group(); scene.add(bz);
  kit.plane(bz, [260, 12], 0xb8a88c, [-270, 0.02, 0]);
  const rS = rng(12), awn = [0xe8402f, 0xf2a33a, 0x2f9a5a, 0x4f8fd6, 0xd94e8f, 0xf2d13a, 0x8e5ac8];
  for (let x = -385; x < -150; x += 5.2) for (const side of [-1, 1]) {
    const s = stall(bz, kit, awn[Math.floor(rS() * awn.length)], rS); s.position.set(x, 0, side * 8.2); s.rotation.y = side > 0 ? Math.PI : 0;
  }
  const bzPeople = [];
  for (let n = 0; n < 90; n++) { const p = kit.person(bz, [0, 0, 0], 0.95 + rS() * 0.15); bzPeople.push({ p, x0: -390 + rS() * 240, z: (rS() < 0.5 ? -1 : 1) * (3.2 + rS() * 3.2), v: (rS() < 0.5 ? -1 : 1) * (0.9 + rS() * 0.9), ph: rS() * 6 }); }
  const bzRick = [];
  for (let n = 0; n < 8; n++) { const r = rickshaw(kit, bz, [0x2f9a5a, 0x2f9a5a, 0x222222, 0xf2c14e][n % 4]); const dirn = n % 2 ? 1 : -1; r.rotation.y = dirn > 0 ? 0 : Math.PI; bzRick.push({ r, x0: -390 + n * 31, z: dirn * 1.6, v: dirn * (5 + (n % 3)) }); }
  for (const [x, z] of [[-300, 2.2], [-232, -2.6], [-188, 3.0]]) { const c = cow(kit, bz); c.position.set(x, 0, z); c.rotation.y = x * 0.37; }
  const strings = [];
  for (let x = -380; x < -160; x += 18) strings.push(kit.rod(bz, [x, 9.2, -8.5], [x + 6, 8.4, 8.5], 0.05, 0x444444));
  const flags = [];
  for (let x = -380; x < -160; x += 18) for (let k = 1; k < 8; k++) { const f = kit.box(bz, [0.6, 0.7, 0.05], awn[k % awn.length], [x + 6 * k / 8, 9.2 - 0.8 * k / 8 - 0.7, -8.5 + 17 * k / 8]); flags.push(f); }

  // traffic on the south road
  const cars = [];
  for (let n = 0; n < 14; n++) {
    const dirn = n % 2 ? 1 : -1;
    const o = n % 3 === 0 ? rickshaw(kit, scene, 0x2f9a5a) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    o.rotation.y = dirn > 0 ? 0 : Math.PI; cars.push({ o, x0: n * 95, z: 372 + dirn * 3, v: dirn * (7 + (n % 4)) });
  }
  // boats on the Yamuna
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 1.0, 2.2], [0x8a5a3a, 0x4f8fd6, 0xe86a5c][n % 3], [0, -0.7, 0]);
    kit.box(g, [2.6, 1.3, 1.8], 0xf4f1ea, [-0.8, 0.2, 0]);
    kit.person(g, [2.2, 0.3, 0]);
    boats.push({ g, z: [-80, -120, -160, -100, -200, -140, -95, -230][n], v: [5, -4, 6, -5, 4, -6, 3, 5][n], x0: n * 140 });
  }

  // ---------------- the site: plain box, wells, plinth ----------------
  const boxMat = kit.mat(0xf6f2e9, { unique: true });
  const siteBox = kit.box(scene, [2 * BA, 30, 2 * BA], 0, [0, 0, 0], { material: boxMat }); siteBox.visible = false;
  const ripples = [];
  for (let n = 0; n < 3; n++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: 0x6d5236, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.08; m.visible = false; scene.add(m); ripples.push(m);
  }
  const sinkLbl = kit.label(scene, 'SOFT, SOGGY SOIL', [0, 34, 34], 8); sinkLbl.visible = false;
  // 42 wells (6 x 7 grid)
  const wells = [], holeMat = kit.mat(0x2e241c, { unique: true }), stoneMat = kit.mat(0x9c958a, { unique: true }), capMat = kit.mat(0x8a5a32, { unique: true });
  const wellGeo = new THREE.CylinderGeometry(2.3, 2.3, 1, 12).translate(0, -0.5, 0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const m = new THREE.Mesh(wellGeo, holeMat); m.position.set(-25 + i * 10, -0.15, -27 + j * 9); m.visible = false; scene.add(m);
    const cap = kit.box(scene, [5.0, 0.5, 5.0], 0, [m.position.x, -0.7, m.position.z], { material: capMat }); cap.visible = false;
    wells.push({ m, cap, n: wells.length });
  }
  wells.sort((a, b) => (a.m.position.x + a.m.position.z * 0.3) - (b.m.position.x + b.m.position.z * 0.3)).forEach((w, k) => (w.k = k));
  const wellCount = liveLabel(scene, [0, 44, 0], 9, { maxChars: 9 }); wellCount.visible = false;

  // complex group (shakes in the earthquake beat)
  const complex = new THREE.Group(); scene.add(complex);
  const plinth = new THREE.Group(); complex.add(plinth);
  const plMat = kit.mat(0xf1ece0, { unique: true, roughness: 0.6 });
  kit.box(plinth, [2 * PL, PLH, 2 * PL], 0, [0, 0, 0], { material: plMat });
  kit.box(plinth, [2 * PL + 0.6, 0.6, 2 * PL + 0.6], 0xdcd2bf, [0, PLH - 0.6, 0]);
  const arc = [];
  for (let k = 0; k < 4; k++) for (let u = -PL + 4; u <= PL - 4; u += 5.5) {
    const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    arc.push({ p: [u * c + (PL + 0.05) * s, 2.6, -u * s + (PL + 0.05) * c], s: [2.4, 3.6, 0.3], r: a });
  }
  instBoxes(plinth, kit.mat(0x8f8273, { unique: true }), arc, false);
  plinth.visible = false;
  const lbl6 = kit.label(scene, '6 M', [0, 11, PL + 3], 5); lbl6.visible = false;

  // ---------------- the mausoleum ----------------
  const taj = buildMausoleum(complex, kit);
  taj.group.visible = false;
  const tajMats = []; taj.group.traverse(o => o.isMesh && !tajMats.includes(o.material) && tajMats.push(o.material));
  tajMats.forEach(m => (m.transparent = true));
  const dimMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.3 });
  const dimRod = kit.rod(scene, [-BA - 8, 0, BA + 8], [-BA - 8, FINIAL_TOP, BA + 8], 0.45, 0, { material: dimMat }); dimRod.visible = false;
  const dimTicks = [0, FINIAL_TOP].map(y => kit.box(scene, [4, 0.5, 0.5], 0, [-BA - 8, y, BA + 8], { material: dimMat, center: true }));
  dimTicks.forEach(o => (o.visible = false));
  const lbl73 = kit.label(scene, '73 M', [-BA - 8, FINIAL_TOP + 9, BA + 8], 13); lbl73.visible = false;

  // x-ray: tall dark "chimney" void, echo rings, tiny visitors
  const voidMat = new THREE.MeshStandardMaterial({ color: 0x1d2633, transparent: true, opacity: 0.55, depthWrite: false });
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10, 1, 24).translate(0, 0.5, 0), voidMat); chimney.position.y = PLH + 0.5; chimney.scale.y = DOME_TOP - 2 - PLH; chimney.visible = false; complex.add(chimney);
  const echoes = [];
  for (let n = 0; n < 4; n++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.35, 6, 32), new THREE.MeshBasicMaterial({ color: 0x9fd2ff, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.visible = false; complex.add(m); echoes.push(m);
  }
  const visitors = [];
  for (let n = 0; n < 7; n++) { const p = kit.person(complex, [Math.cos(n * 0.9) * 5.5, PLH + 0.5, Math.sin(n * 0.9) * 5.5], 2.0); p.visible = false; visitors.push(p); }
  const echoBub = kit.bubble(scene, 'Echo… echo…', [3, PLH + 9, 10], 5.5); echoBub.visible = false;
  const innerMat = kit.mat(0xffe2a8, { unique: true, emissive: 0xffb84a, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  const innerDome = new THREE.Mesh(new THREE.SphereGeometry(10, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), innerMat);
  innerDome.position.y = 30; innerDome.scale.y = 0.9; innerDome.visible = false; complex.add(innerDome);
  const lblDD = kit.label(scene, 'DOUBLE DOME', [0, 50, 16], 5); lblDD.visible = false;
  const cozyBub = kit.bubble(scene, 'Cozy!', [4, PLH + 9, 10], 3.6); cozyBub.visible = false;

  // ---------------- minarets ----------------
  const minMat = kit.mat(0xf7f3ea, { unique: true, roughness: 0.55 }), minBand = kit.mat(0xd9cfba, { unique: true });
  const redMat = kit.mat(0xe8573f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const mins = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const piv = new THREE.Group(); piv.position.set(sx * MIN_XZ, PLH, sz * MIN_XZ); complex.add(piv);
    const m = minaret(piv, kit, minMat, taj.mats.gold, minBand); piv.visible = false;
    return { piv, m, sx, sz, axis: new THREE.Vector3(sz, 0, -sx).normalize() };
  });
  const SE = mins[0], NW = mins[1];   // NW is the tower that falls (south-west corner)
  SE.m.traverse(o => { if (o.isMesh && o.material === minMat) { o.userData.alt = redMat; } });
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xff5a3c, transparent: true, opacity: 0.45, depthWrite: false });
  const ghost = new THREE.Group(); ghost.position.copy(NW.piv.position); complex.add(ghost);
  minaret(ghost, kit, ghostMat, ghostMat, ghostMat); ghost.visible = false;
  const lbl40 = kit.label(scene, '40 M', [MIN_XZ, PLH + MIN_H + 12, MIN_XZ], 5); lbl40.visible = false;
  const warn = kit.label(scene, '!', [MIN_XZ, PLH + MIN_H + 12, MIN_XZ], 8, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lblAway = kit.label(scene, 'FALLS AWAY', [-MIN_XZ - 22, 26, MIN_XZ + 22], 8); lblAway.visible = false;

  // ---------------- garden (charbagh), walls, gate, mosque + twin ----------------
  const garden = new THREE.Group(); scene.add(garden);
  const redStone = kit.mat(0xb5533c, { unique: true }), whiteT = kit.mat(0xf4efe4, { unique: true });
  const walls = new THREE.Group(); garden.add(walls);
  const WH = 5;
  kit.box(walls, [2 * G.x, WH, 2], 0, [0, 0, G.z1], { material: redStone });
  for (const sx of [-1, 1]) {
    kit.box(walls, [2, WH, G.z1 + 60], 0, [sx * G.x, 0, (G.z1 - 60) / 2], { material: redStone });
    kit.box(walls, [G.x - 40, WH, 2], 0, [sx * (G.x + 40) / 2, 0, -60], { material: redStone });
  }
  for (const [x, z] of [[-G.x, G.z1], [G.x, G.z1], [-G.x, -60], [G.x, -60]]) { kit.box(walls, [8, 9, 8], 0, [x, 0, z], { material: redStone }); chhatri(walls, kit, [x, 9, z], 3, whiteT, null); }
  const terrace = kit.box(garden, [2 * G.x - 2, 0.3, 108], 0xc98a6e, [0, 0, -6]);
  const gate = new THREE.Group(); gate.position.set(0, 0, G.z1); garden.add(gate);
  kit.box(gate, [44, 24, 18], 0, [0, 0, 0], { material: redStone });
  { const a = new THREE.Mesh(archGeo(14, 19, 0.4), whiteT); a.position.set(0, 0.5, -9.3); a.rotation.y = Math.PI; gate.add(a);
    const ai = new THREE.Mesh(archGeo(9, 14, 0.4), kit.mat(0x4a2a20)); ai.position.set(0, 0.5, -9.6); ai.rotation.y = Math.PI; gate.add(ai);
    for (let k = -5; k <= 5; k++) chhatri(gate, kit, [k * 3.8, 24, -8], 1.1, whiteT, null);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) chhatri(gate, kit, [sx * 21, 24, sz * 8], 2.6, whiteT, null); }
  // quadrants with walkway crosses, raised marble pool + cross channel
  const lawn = kit.mat(0x8cc46a, { unique: true }), walk = kit.mat(0xe9dcc4, { unique: true });
  const quads = [];
  const GZ0 = G.z0, GZ1 = G.z1, GZM = (GZ0 + GZ1) / 2, QW = G.x - 6;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const q = new THREE.Group(); q.position.set(sx * (QW / 2 + 6), 0, GZM + sz * (75 + 1.5)); garden.add(q);
    kit.box(q, [QW - 4, 0.5, 146], 0, [0, 0, 0], { material: lawn });
    kit.box(q, [QW - 4, 0.56, 3], 0, [0, 0, 0], { material: walk });
    kit.box(q, [3, 0.56, 146], 0, [0, 0, 0], { material: walk });
    const rq = rng(40 + sx * 3 + sz);
    for (let k = 0; k < 16; k++) kit.tree(q, [(rq() - 0.5) * (QW - 14), 0.5, (rq() - 0.5) * 136], 1.4 + rq() * 0.8);
    quads.push(q);
  }
  const poolWater = new THREE.MeshStandardMaterial({ color: 0x5aa7cf, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.8 });
  const pool = new THREE.Group(); pool.position.set(0, 0, GZM); garden.add(pool);
  kit.box(pool, [7, 0.5, GZ1 - GZ0 - 12], 0, [0, 0, 0], { material: poolWater });
  for (const sx of [-1, 1]) kit.box(pool, [1, 0.9, GZ1 - GZ0 - 12], 0, [sx * 4, 0, 0], { material: whiteT });
  const cross = new THREE.Group(); cross.position.set(0, 0, GZM); garden.add(cross);
  kit.box(cross, [2 * QW, 0.5, 6], 0, [0, 0, 0], { material: poolWater });
  const tank = new THREE.Group(); tank.position.set(0, 0, GZM); garden.add(tank);
  kit.box(tank, [22, 1.4, 22], 0, [0, 0, 0], { material: whiteT });
  kit.box(tank, [19, 1.5, 19], 0, [0, 0, 0], { material: poolWater });
  const cyp = [];
  for (let z = GZ0 + 10; z < GZ1 - 6; z += 11) { if (Math.abs(z - GZM) < 16 || Math.abs(z - 150) < 10) continue; for (const sx of [-1, 1]) cyp.push({ p: [sx * 10.5, 4.4, z], s: [1.7, 7.6, 1.7] }); }
  const cypG = new THREE.Group(); garden.add(cypG);
  instBoxes(cypG, kit.mat(0x3f7f45, { unique: true }), cyp, true, new THREE.ConeGeometry(0.5, 1, 7));
  const jets = [];
  for (let z = GZ0 + 14; z < GZ1 - 10; z += 9) { if (Math.abs(z - GZM) < 14) continue; const j = kit.box(garden, [0.35, 1, 0.35], 0xeaf6ff, [0, 0.5, z], { emissive: 0xffffff, emissiveIntensity: 0.2 }); jets.push(j); }
  const tourists = [];
  const rG = rng(77);
  for (let n = 0; n < 70; n++) { const p = kit.person(garden, [0, 0, 0]); tourists.push({ p, x: (rG() < 0.5 ? -1 : 1) * (6.2 + rG() * 1.6), z0: GZ0 + rG() * (GZ1 - GZ0), v: (rG() < 0.5 ? -1 : 1) * (0.8 + rG() * 0.7), ph: rG() * 6 }); }
  garden.visible = false;
  const lbl300 = kit.label(scene, '300 M', [0, 34, GZM], 16); lbl300.visible = false;
  const mosque = buildMosque(scene, kit, -MOSQUE_X, 1), twin = buildMosque(scene, kit, MOSQUE_X, -1);
  mosque.visible = twin.visible = false;
  const lblMosque = kit.label(scene, 'MOSQUE', [-MOSQUE_X, 40, 0], 7); lblMosque.visible = false;
  const lblTwin = kit.label(scene, 'FAKE TWIN', [MOSQUE_X, 40, 0], 7); lblTwin.visible = false;
  const twinBub = kit.bubble(scene, 'I do nothing!', [MOSQUE_X - 4, 24, 26], 5); twinBub.visible = false;

  // ---------------- Gus + his reflection ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const refl = kit.pigeon(scene, 1.6); refl.visible = false;
  refl.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.5; o.material.depthTest = false; o.material.color.lerp(new THREE.Color(0x4f8fb5), 0.35); o.renderOrder = 5; o.castShadow = false; } });
  const GUS = new THREE.Vector3(4.2, 0.9, 150);
  const whoBub = kit.bubble(scene, 'Who are YOU?!', [GUS.x - 0.5, GUS.y + 3.4, GUS.z], 1.5); whoBub.visible = false;
  const nextBub = kit.bubble(scene, 'Next?', [2.4, DOME_TOP + 3.2, 0.5], 2.4); nextBub.visible = false;

  // ---------------- haul road: elephants, carts of marble, workers ----------------
  const caravan = [];
  const RX = 166;
  for (let k = 0; k < 6; k++) {
    const g = new THREE.Group(); scene.add(g);
    const e = elephant(kit, g, 1.15); e.rotation.y = Math.PI / 2;
    const mahout = kit.person(g, [0, 4.6, 0.6], 0.9);
    const cart = new THREE.Group(); cart.position.set(0, 0, 7.5); g.add(cart);
    kit.box(cart, [3.2, 0.6, 5], 0x8a5a3a, [0, 1.0, 0]);
    kit.box(cart, [2.6, 2.0, 3.6], 0xf7f3ea, [0, 1.6, 0]);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.25, 12), kit.mat(0x5a3d28)); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.75, 0.9, 0); cart.add(w); }
    caravan.push({ g, e, k }); g.visible = false;
  }
  const workers = [];
  const rW = rng(55);
  for (let n = 0; n < 60; n++) { const p = kit.person(scene, [0, 0, 0]); p.visible = false; workers.push({ p, x: RX + (rW() < 0.5 ? -1 : 1) * (4 + rW() * 3), dz: rW() * 100, v: 2.2 + rW() * 0.8, ph: rW() * 6 }); }
  const lblWorkers = kit.label(scene, '20,000 WORKERS', [0, 0, 0], 3.2); lblWorkers.visible = false;
  const lblEle = kit.label(scene, '1,000 ELEPHANTS', [0, 0, 0], 3.2); lblEle.visible = false;
  // workers around the site during the early beats
  const siteCrew = kit.crowd(scene, 40, [-60, 46, 60, 60], 0, 21);
  const ringCrew = [], siteProps = new THREE.Group(); scene.add(siteProps);
  const rC = rng(23), stk = [];
  for (let n = 0; n < 140; n++) { const a = rC() * Math.PI * 2, r = 66 + rC() * 26; if (Math.sin(a) * r < RIVER_Z + 72 && Math.cos(a) < 0.2 && Math.sin(a) < -0.6) continue; const p = kit.person(siteProps, [0, 0, 0]); ringCrew.push({ p, a, r, v: (rC() < 0.5 ? -1 : 1) * (0.02 + rC() * 0.03), ph: rC() * 6 }); }
  for (let n = 0; n < 36; n++) { const a = n / 36 * Math.PI * 2 + rC() * 0.1, r = 74 + rC() * 14, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z < RIVER_Z + 6) continue;
    for (let k = 0; k < 1 + Math.floor(rC() * 3); k++) stk.push({ p: [x + (rC() - 0.5) * 2, 0.8 + k * 1.6, z + (rC() - 0.5) * 2], s: [3.2, 1.6, 2.2], r: a }); }
  instBoxes(siteProps, kit.mat(0xf3efe6, { unique: true }), stk);
  for (let n = 0; n < 10; n++) { const a = n / 10 * Math.PI * 2 + 0.3, r = 96, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z < RIVER_Z + 6) continue; const tnt = kit.box(siteProps, [6, 3, 5], [0xe8c07a, 0xd9774f, 0xf2ead8][n % 3], [x, 0, z]); tnt.rotation.y = a; }

  // titles
  const title = kit.label(scene, 'TAJ MAHAL', [0, 115, 0], 30); title.visible = false;
  const sub = kit.label(scene, 'Agra · 1648', [0, 84, 0], 10); sub.visible = false;

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wrap = (x, a, b) => a + ((((x - a) % (b - a)) + (b - a)) % (b - a));
  const tilt = (m, th) => m.piv.quaternion.setFromAxisAngle(m.axis, th);
  const setTajOpacity = o => tajMats.forEach(m => { m.opacity = o; m.depthWrite = o > 0.6; });

  // ---------------- timeline ----------------
  on(t => {
    const fx = t < T0(1) ? -260 : (t >= T0(18) && t < T0(19)) ? 120 : 0, fz = t < T0(1) ? 0 : (t >= T0(18) && t < T0(19)) ? 220 : (t >= T0(14) && t < T0(19)) ? 140 : 40;
    focusSun(fx, fz);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // ambient: bazaar crowd, rickshaws, flags, traffic, boats
    bz.visible = t < T0(1) + 0.1 || t >= T0(19);
    if (bz.visible) {
      bzPeople.forEach(q => { q.p.position.set(wrap(q.x0 + q.v * t, -392, -150), Math.abs(Math.sin(t * 7 + q.ph)) * 0.1, q.z); });
      bzRick.forEach(q => { q.r.position.set(wrap(q.x0 + q.v * t, -392, -150), 0, q.z); });
      flags.forEach((f, n) => (f.rotation.x = Math.sin(t * 6 + n) * 0.4));
    }
    cars.forEach(c => c.o.position.set(wrap(c.x0 + c.v * t, -700, 700), 0, c.z));
    boats.forEach(b => { b.g.position.set(wrap(b.x0 + b.v * t, -500, 500), 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    siteProps.visible = t >= T0(1) && t < T0(14);
    if (siteProps.visible) ringCrew.forEach(c => { const a = c.a + c.v * t; c.p.position.set(Math.sin(a) * c.r, Math.abs(Math.sin(t * 7 + c.ph)) * 0.1, Math.cos(a) * c.r); });
    siteCrew.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(14); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = wrap(x0 + t * (n % 2 ? 1.3 : -1.3), -60, 60); });

    // S1-S7 the site box: drop, shudder, sink, hover over wells, ride the plinth
    const drop = prog(t, T0(1) + 0.25, 0.5, ease.in);
    let by = lerp(90, 0, drop) + (t > T0(1) + 0.75 ? Math.max(0, Math.sin((t - T0(1) - 0.75) * 14) * 1.2 * (1 - prog(t, T0(1) + 0.75, 0.6))) : 0);
    by -= 7 * prog(t, T0(3) + 0.4, 2.6, ease.inOut);
    by += (7 + 9) * prog(t, T0(4) + 0.1, 0.7, ease.out) - 9 * prog(t, T1(4) - 0.9, 0.8, ease.inOut);
    const rise = prog(t, T0(5) + 0.2, 1.6, ease.out);
    by += PLH * rise;
    siteBox.position.y = by;
    siteBox.rotation.z = (t >= T0(2) && t < T0(4)) ? Math.sin(t * 30) * 0.012 : (t >= T0(6) && t < T0(7) + 0.3 ? Math.sin(t * 40) * 0.01 : 0);
    vis(siteBox, t, T0(1) + 0.2, T0(7) + 0.3);
    soilMat.color.copy(soilDry).lerp(soilWet, prog(t, T0(3) + 0.3, 1.2) * (1 - prog(t, T0(5), 1.0)));
    const xr = prog(t, T0(4), 0.5) * (1 - prog(t, T0(5) - 0.1, 0.5));
    soilMat.opacity = 1 - 0.72 * xr; soilMat.depthWrite = xr < 0.5;
    ripples.forEach((m, n) => {
      const ta = t >= T0(3) && t < T0(4) ? T0(3) + 0.4 + n * 0.8 : T0(1) + 0.75 + n * 0.18;
      const k = clamp((t - ta) / 1.6); m.visible = t >= ta && k < 1 && t < T0(4);
      const s = lerp(BA * 1.1, BA * 2.0, ease.out(k)); m.scale.set(s, s, 1); m.material.opacity = 0.7 * (1 - k);
    });
    vis(sinkLbl, t, T0(3) + 1.0, T0(4)); if (sinkLbl.visible) pop(sinkLbl, t, T0(3) + 1.0);

    // S4 wells
    let drilled = 0;
    wells.forEach(w => {
      const ta = T0(4) + 0.5 + w.k * 0.055, k = prog(t, ta, 0.45, ease.out);
      w.m.visible = t >= ta && t < T0(5) + 0.4; w.m.scale.y = Math.max(0.01, 22 * k);
      w.m.material = t > ta + 1.3 ? stoneMat : holeMat;
      w.cap.visible = t > ta + 1.6 && t < T0(5) + 0.4;
      if (t >= ta + 0.2) drilled++;
    });
    vis(wellCount, t, T0(4) + 0.5, T0(5)); if (wellCount.visible) { wellCount.userData.set(`${drilled} WELLS`); pop(wellCount, t, T0(4) + 0.5); }

    // S5 plinth
    plinth.visible = t >= T0(5);
    plinth.position.y = -PLH * (1 - rise);
    vis(lbl6, t, T0(5) + 1.2, T0(6)); if (lbl6.visible) pop(lbl6, t, T0(5) + 1.2);

    // S7 the box becomes the mausoleum; onion dome grows; 73 m dimension
    const tb = T0(7) + 0.3;
    taj.group.visible = t >= tb;
    if (taj.group.visible) {
      const k = prog(t, tb, 0.5, ease.back); taj.group.scale.set(1, Math.max(0.01, lerp(0.75, 1, k)), 1);
      taj.chh.forEach((c, n) => kit.popScale(c, prog(t, tb + 0.4 + n * 0.12, 0.4, ease.back)));
      taj.drum.scale.y = Math.max(0.01, prog(t, tb + 0.5, 0.4, ease.out));
      const dk = prog(t, tb + 0.8, 1.2, ease.back); taj.domeG.scale.set(Math.max(0.01, lerp(0.6, 1, dk)), Math.max(0.01, dk), Math.max(0.01, lerp(0.6, 1, dk)));
    }
    const dimOn = t >= T0(7) + 0.6 && t < T0(8);
    dimRod.visible = dimOn; if (dimOn) kit.growRod(dimRod, prog(t, T0(7) + 0.6, 2.0, ease.out));
    dimTicks[0].visible = dimOn; dimTicks[1].visible = dimOn && t > T0(7) + 2.6;
    const t73 = at(/^73/) ?? T0(7) + 2.6;
    vis(lbl73, t, Math.max(t73, T0(7) + 2.4), T0(8)); if (lbl73.visible) pop(lbl73, t, Math.max(t73, T0(7) + 2.4));

    // S8-S10 x-ray: chimney void, echo rings, then the inner dome
    const xr2 = prog(t, T0(8), 0.5) * (1 - prog(t, T0(11) - 0.2, 0.5));
    setTajOpacity(1 - 0.8 * xr2);
    chimney.visible = t >= T0(8) + 0.2 && t < T0(11);
    chimney.scale.y = lerp(DOME_TOP - 2 - PLH, 30 - PLH - 0.5, prog(t, T0(10) + 0.4, 0.8, ease.inOut));
    echoes.forEach((m, n) => {
      const u = ((t - T0(8)) * 0.45 + n / 4) % 1; m.visible = t >= T0(8) + 0.4 && t < T0(10) + 0.4;
      const top = t < T0(10) ? DOME_TOP - 4 : 36; m.position.y = lerp(PLH + 2, top, u); m.material.opacity = 0.85 * (1 - u);
      const s = 1 - 0.55 * Math.max(0, (m.position.y - 44) / 20); m.scale.set(s, s, 1);
    });
    visitors.forEach((p, n) => { p.visible = t >= T0(8) && t < T0(11); p.position.y = PLH + 0.5 + Math.abs(Math.sin(t * 5 + n)) * 0.25; });
    vis(echoBub, t, T0(8) + 1.4, T0(10)); if (echoBub.visible) pop(echoBub, t, T0(8) + 1.4);
    vis(innerDome, t, T0(10) + 0.3, T0(11)); if (innerDome.visible) { const k = prog(t, T0(10) + 0.3, 0.6, ease.back); innerDome.scale.set(Math.max(0.01, k), Math.max(0.01, k * 0.9), Math.max(0.01, k)); }
    innerMat.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 5);
    vis(lblDD, t, T0(10) + 0.9, T0(11)); if (lblDD.visible) pop(lblDD, t, T0(10) + 0.9);
    vis(cozyBub, t, T0(10) + 2.4, T0(11)); if (cozyBub.visible) pop(cozyBub, t, T0(10) + 2.4);

    // S11 minarets rise
    mins.forEach((m, n) => {
      const ta = T0(11) + 0.2 + n * 0.3; m.piv.visible = t >= ta;
      if (m.piv.visible) m.piv.scale.set(1, Math.max(0.01, prog(t, ta, 1.0, ease.back)), 1);
    });
    const t40 = at(/^40/, T0(11)) ?? T0(11) + 1.6;
    vis(lbl40, t, t40, T0(12)); if (lbl40.visible) pop(lbl40, t, t40);

    // S12 earthquake: everything shakes, SE minaret leans into the dome
    const q = t >= T0(12) && t < T0(13) ? (1 - prog(t, T1(12) - 0.6, 0.6)) : 0;
    complex.position.set(Math.sin(t * 47) * 0.5 * q, 0, Math.cos(t * 39) * 0.4 * q);
    const inward = t >= T0(12) && t < T0(13) ? -0.22 * prog(t, T0(12) + 0.5, 1.2, ease.inOut) * (1 - prog(t, T1(12) - 0.4, 0.4)) + Math.sin(t * 30) * 0.015 * q : 0;
    const lean = 0.06 * prog(t, T0(13) + 0.3, 0.8, ease.back);
    mins.forEach(m => tilt(m, m === SE ? inward + lean : lean));
    SE.m.traverse(o => { if (o.isMesh && o.userData.alt) o.material = t >= T0(12) && t < T0(13) ? redMat : minMat; });
    warn.position.set(SE.piv.position.x - 10 * Math.abs(inward) * 4, PLH + MIN_H + 12, SE.piv.position.z - 10 * Math.abs(inward) * 4);
    vis(warn, t, T0(12) + 0.6, T0(13)); if (warn.visible) pop(warn, t, T0(12) + 0.6);
    // S13 ghost tower falls outward
    ghost.visible = t >= T0(13) + 1.0 && t < T0(14);
    if (ghost.visible) ghost.quaternion.setFromAxisAngle(NW.axis, lerp(0.06, Math.PI / 2 - 0.1, prog(t, T0(13) + 1.0, 1.3, ease.in)));
    vis(lblAway, t, T0(13) + 2.3, T0(14)); if (lblAway.visible) pop(lblAway, t, T0(13) + 2.3);

    // S14-S15 garden
    garden.visible = t >= T0(14);
    if (garden.visible) {
      walls.scale.y = Math.max(0.01, prog(t, T0(14) + 0.1, 0.8, ease.out));
      gate.scale.set(1, Math.max(0.01, prog(t, T0(14) + 0.3, 0.8, ease.back)), 1);
      quads.forEach((qd, n) => kit.popScale(qd, prog(t, T0(15) + 0.2 + n * 0.25, 0.6, ease.back)));
      pool.scale.z = Math.max(0.01, prog(t, T0(15) + 1.0, 1.6, ease.inOut)); pool.visible = pool.scale.z > 0.02;
      cross.scale.x = Math.max(0.01, prog(t, T0(15) + 1.6, 1.2, ease.inOut)); cross.visible = cross.scale.x > 0.02;
      kit.popScale(tank, prog(t, T0(15) + 0.9, 0.5, ease.back));
      cypG.scale.y = Math.max(0.01, prog(t, T0(15) + 2.2, 0.8, ease.back));
      terrace.visible = t >= T0(14) + 0.3;
      jets.forEach((j, n) => { j.visible = t >= T0(15) + 2.4; j.scale.y = 1.6 + Math.sin(t * 8 + n) * 0.6; j.position.y = 0.5 + j.scale.y / 2; });
      tourists.forEach(tr => {
        tr.p.visible = t >= T0(15) + 2.0;
        if (!tr.terrace) tr.p.position.set(tr.x, 0.55 + Math.abs(Math.sin(t * 6 + tr.ph)) * 0.08, wrap(tr.z0 + tr.v * t, GZ0 + 4, GZ1 - 6));
      });
    }
    const t300 = at(/^300/, T0(15)) ?? T0(15) + 1.4;
    vis(lbl300, t, t300, T0(16)); if (lbl300.visible) pop(lbl300, t, t300);

    // S16 mosque + its twin
    const tTwin = at(/twin/i, T0(16)) ?? T0(16) + D(16) * 0.6;
    mosque.visible = t >= T0(16) + 0.2; if (mosque.visible) kit.popScale(mosque, prog(t, T0(16) + 0.2, 0.6, ease.back));
    twin.visible = t >= tTwin - 0.4; if (twin.visible) kit.popScale(twin, prog(t, tTwin - 0.4, 0.6, ease.back));
    vis(lblMosque, t, T0(16) + 0.6, tTwin - 0.6); if (lblMosque.visible) pop(lblMosque, t, T0(16) + 0.6);
    vis(lblTwin, t, tTwin, T0(17)); if (lblTwin.visible) pop(lblTwin, t, tTwin);
    vis(twinBub, t, tTwin + 1.0, T0(17)); if (twinBub.visible) pop(twinBub, t, tTwin + 1.0);

    // S17 Gus vs his reflection
    let gusOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true;
      const k = prog(t, T0(17), 1.0, ease.out);
      gus.position.set(GUS.x + lerp(14, 0, k), GUS.y + lerp(9, 0, k), GUS.z + lerp(-10, 0, k));
      gus.rotation.y = Math.PI; gus.userData.flap(t, k < 0.98 || (t - T0(17)) % 1.6 < 0.25);
      const peck = k >= 0.98 ? -0.5 * Math.max(0, Math.sin((t - T0(17)) * 9)) : 0;
      gus.rotation.z = peck; gus.position.x += peck * 0.4;
      refl.visible = k > 0.6; refl.position.set(gus.position.x - 1.6, 2 * 0.5 - gus.position.y, gus.position.z);
      refl.rotation.set(0, Math.PI, -peck); refl.scale.set(1.6, -1.6, 1.6); refl.userData.flap(t, k < 0.98);
    } else refl.visible = false;
    vis(whoBub, t, T0(17) + 1.3, T0(18)); if (whoBub.visible) pop(whoBub, t, T0(17) + 1.3);

    // S18 caravan + gem inlay
    const zl = 300 - 2.6 * (t - T0(18));
    caravan.forEach(c => { c.g.visible = t >= T0(18) - 0.05 && t < T0(19); c.g.position.set(RX, 0, zl + c.k * 17); c.e.userData.walk(t + c.k); });
    workers.forEach(w => { w.p.visible = t >= T0(18) - 0.05 && t < T0(19); w.p.position.set(w.x, Math.abs(Math.sin(t * 7 + w.ph)) * 0.1, zl - 6 + (w.dz + (w.v - 2.6) * (t - T0(18)))); });
    const t20 = at(/^20/, T0(18)) ?? T0(18) + 1.2, t1k = at(/^1$|^1,|thousand/, t20 + 0.3) ?? T0(18) + 2.4;
    lblWorkers.position.set(RX, 15.5, zl + 12); lblEle.position.set(RX, 10, zl + 12);
    const capEnd = T0(18) + D(18) * 0.56;
    vis(lblWorkers, t, t20, capEnd); if (lblWorkers.visible) pop(lblWorkers, t, t20);
    vis(lblEle, t, t1k, capEnd); if (lblEle.visible) pop(lblEle, t, t1k);
    const gk = t >= T0(18) + D(18) * 0.6 && t < T0(19) + 1.0 ? 1 : 0;
    taj.gems.forEach((m, n) => (m.material.emissiveIntensity = 0.15 + gk * (0.9 + 0.7 * Math.max(0, Math.sin(t * 6 + n * 1.6)))));

    // S19-S20 titles + Gus on the dome
    vis(title, t, T0(19) + 0.6, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);
    if (t >= T0(20) - 0.1) {
      gusOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(lerp(-14, 1.7, k), DOME_TOP - 0.9 + lerp(10, 0, k), lerp(12, 0.6, k)); gus.rotation.set(0, -0.3 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    vis(nextBub, t, T0(20) + 0.9, 1e9); if (nextBub.visible) pop(nextBub, t, T0(20) + 0.9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => {                                                                           // S0 fast low fly down the bazaar
    const x = lerp(-385, -178, u), y = lerp(4.0, 6.2, ease.inOut(u)), z = Math.sin(t * 1.3) * 1.2;
    return { pos: [x, y, z], look: [x + 30, lerp(2.6, 6, u), lerp(0, -4, u)] };
  });
  dir.add({ t0: T0(1), from: { pos: [-80, 22, 100], look: [0, 10, 0] }, to: { pos: [-52, 14, 76], look: [0, 8, 0] } })                                   // S1 box drops
    .add({ t0: T0(2), orbit: { center: [0, 0, 0], radius: 135, radius2: 104, height: 44, height2: 24, a0: -0.1, a1: 2.3, lookY: 6 }, push: 0 })                         // S2-S3 sink
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 118, radius2: 96, height: 36, height2: 22, a0: 2.5, a1: 4.5, lookY: -2 }, push: 0 })                                  // S4 wells
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 96, radius2: 78, height: 5, height2: 14, a0: -1.2, a1: 0.1, lookY: 8 }, push: 0 })                                   // S5 plinth
    .add({ t0: T0(6), from: { pos: [70, 48, 90], look: [0, 30, 0] }, to: { pos: [24, 36, 34], look: [0, 30, 0] }, ease: ease.linear, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 60, radius2: 150, height: 40, height2: 52, a0: 0.9, a1: -0.1, lookY: 44 }, push: 0 })        // S6-S7 dome grows
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 92, radius2: 56, height: 38, height2: 40, a0: 0.4, a1: 2.6, lookY: 32 }, push: 0 })                                    // S8-S9 x-ray chimney
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 165, radius2: 128, height: 46, height2: 28, a0: 0.25, a1: 1.15, lookY: 30 }, push: 0 });   // S11 minarets
  dir.follow(T0(12), (t, u) => {                                                                      // S12 quake, handheld shake
    const q = 1 - prog(t, T1(12) - 0.5, 0.5), sh = [Math.sin(t * 53) * 0.9 * q, Math.sin(t * 61) * 0.7 * q, Math.cos(t * 47) * 0.9 * q];
    const pos = [lerp(118, 96, u) + sh[0], lerp(20, 13, u) + sh[1], lerp(128, 106, u) + sh[2]];
    return { pos, look: [28, 28, 28] };
  });
  dir.add({ t0: T0(13), orbit: { center: [-38, 0, 34], radius: 140, radius2: 105, height: 44, height2: 26, a0: 1.3, a1: -0.1, lookY: 18 }, push: 0 })                   // S13 lean out, ghost falls
    .add({ t0: T0(14), from: { pos: [-90, 70, 430], look: [0, 6, 250] }, to: { pos: [-24, 24, 282], look: [0, 6, 170] }, drift: 0.5 })              // S14-S15 garden
    .add({ t0: T0(16), from: { pos: [-160, 26, 98], look: [-MOSQUE_X, 12, 0] }, to: { pos: [160, 26, 98], look: [MOSQUE_X, 12, 0] }, push: 0, drift: 0 }); // S16 mosque -> twin
  dir.follow(T0(17), (t, u) => {                                                                      // S17 Gus vs reflection
    const g = gus.position, a = lerp(0.5, -0.3, u), r = lerp(9.5, 7.2, u);
    return { pos: [g.x + Math.sin(a) * r, GUS.y + lerp(3.4, 2.4, u), g.z + Math.cos(a) * r], look: [g.x - 1.4, GUS.y - 0.3, g.z] };
  });
  dir.follow(T0(18), (t, u) => {                                                                      // S18 caravan, then up to the inlaid facade
    const zl = 300 - 2.6 * (t - T0(18));
    const A = [RX + 15 - 4 * u, 5.5 + 2 * u, zl - 18 + 4 * u], LA = [RX - 2, 6, zl + 14];
    const B = [52, 24, 92], LB = [0, 20, BA];
    const k = prog(u, 0.56, 0.44, ease.inOut);
    const pos = A.map((v, i) => lerp(v, B[i], k)); pos[1] += Math.sin(k * Math.PI) * 8;
    const look = LA.map((v, i) => lerp(v, LB[i], k)); if (k >= 1) pos[0] -= 0;
    return { pos, look };
  });
  dir.add({ t0: T0(19), from: { pos: [0, 7, 335], look: [0, 34, 0] }, to: { pos: [0, 13, 215], look: [0, 44, 0] }, push: 0, drift: 0.12 })              // S19 golden hero
    .add({ t0: T0(20), orbit: { center: [0, DOME_TOP - 2, 0], radius: 17, radius2: 10, height: 6, height2: 3.5, a0: -0.6, a1: 1.6, lookY: 2 }, push: 0 }); // S20 Gus on the dome

  dir.punch([T0(2), T0(6), T0(9), T0(14), at(/^42/), at(/^6$/, T0(5)), at(/^73/), at(/^40/, T0(11)), at(/^300/), at(/^20/, T0(18)), at(/^1$/, T0(18)), T0(17) + 1.3, T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 1.0, T0(4) + 0.5, T0(5) + 1.2, T0(7) + 2.4, T0(8) + 1.4, T0(10) + 0.9, T0(15) + 1.4, T0(16) + 0.6, T0(17) + 1.3, T0(19) + 0.6, T0(20) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.75, type: 'thud' }, { t: T0(5) + 1.6, type: 'thud' }, { t: T0(13) + 2.3, type: 'thud' }, { t: T0(6), type: 'ding' }, { t: T0(10) + 0.3, type: 'ding' }, { t: T0(12) + 0.6, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // visibility checks for close shots (final layout)
  const saved = [garden.visible, mosque.visible, twin.visible];
  garden.visible = mosque.visible = twin.visible = true; scene.updateMatrixWorld(true);
  const occ = []; garden.traverse(o => o.isMesh && o.visible !== false && occ.push(o));
  [[[GUS.x + 4.6, GUS.y + 3.4, GUS.z + 8.3], [GUS.x, GUS.y + 0.5, GUS.z], 'S17a'], [[GUS.x - 2.1, GUS.y + 2.4, GUS.z + 6.9], [GUS.x, GUS.y + 0.5, GUS.z], 'S17b'],
   [[0, 7, 335], [0, 34, 0], 'S19']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b, 1.0)) console.error('blocked shot', n); });
  [garden.visible, mosque.visible, twin.visible] = saved;
  console.error(`taj: ${wells.length} wells, ${tajMats.length} taj materials, ${cyp.length} cypresses`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
