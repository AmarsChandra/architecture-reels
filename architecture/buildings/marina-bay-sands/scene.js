// Marina Bay Sands — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { withFollow, M, COL, halfW, hullGeo, hullPiece, tower, supertree, lotus, wheel, barge } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const { F, W, YM, HT, TX, DECK1 } = M;
  scene.fog.near = 420; scene.fog.far = 1700;
  sun.shadow.camera.far = 1200; sun.shadow.camera.updateProjectionMatrix();

  // ---------------- world ----------------
  const bay = kit.water(scene, [4000, 4000], [0, -0.8, 0]);
  const land = new THREE.Group(); scene.add(land);                       // reclaimed land (rises in S0)
  kit.plane(land, [600, 420], P.ground, [-30, 0, -70]);
  kit.box(land, [600, 4, 3], 0xbfb6a6, [-30, -4, 140]);                  // sea wall
  kit.box(land, [600, 0.3, 20], 0xd8cfc0, [-30, 0, 128]);                // promenade
  kit.plane(scene, [260, 300], P.grass, [-480, 0.05, 110]);              // far shore with the wheel
  kit.plane(scene, [1100, 320], P.ground, [-60, 0, 520]);                // CBD shore across the bay
  kit.city(scene, [-560, 400, 420, 660], { seed: 65, minH: 30, maxH: 230, cell: 34, fill: 0.85 });
  const r = rng(2010);
  for (let n = 0; n < 9; n++) kit.box(scene, [26 + r() * 14, 150 + r() * 110, 26 + r() * 14], n % 2 ? 0xa9b6c4 : 0xc6ced6, [-300 + n * 70 + r() * 20, 0, 420 + r() * 40]);
  const flyer = wheel(kit, scene, [-470, 90], 62);
  flyer.g.rotation.y = 0.5;

  // Gardens by the Bay behind the hotel (supertrees), skipping the camera lane of shot S5
  const gardens = new THREE.Group(); scene.add(gardens);
  kit.plane(gardens, [420, 160], P.grass, [0, 0.05, -190]);
  const camLane = (x, z) => { const k = clamp((z + 235) / 75); const lx = lerp(-85, 25, k); return Math.abs(x - lx) < 36 && z > -270 && z < -150; };
  const stree = [];
  for (let n = 0; n < 40 && stree.length < 16; n++) {
    const x = -170 + r() * 340, z = -150 - r() * 95;
    if (camLane(x, z) || (x > -120 && x < 60 && z > -220) || (x > -105 && x < 35) || stree.some(s => Math.hypot(s.x - x, s.z - z) < 22)) continue;
    stree.push({ x, z, g: supertree(kit, gardens, [x, z], 25 + r() * 25, [0x9b5fb0, 0xd0607e, 0x6e8fd0, 0xe39a4a][n % 4]) });
  }
  for (let n = 0; n < 70; n++) { const x = -190 + r() * 380, z = -130 - r() * 120; if (!camLane(x, z)) kit.tree(gardens, [x, 0, z], 1.6 + r() * 1.4); }
  const gardenCrowd = kit.crowd(scene, 50, [-90, -128, 70, -108], 0, 4);
  const wallBubble = kit.bubble(scene, 'Nice wall…', [-20, 16, -125], 9); wallBubble.visible = false;

  // promenade crowd + boats
  const promCrowd = kit.crowd(scene, 110, [-260, 122, 200, 136], 0, 8);
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [11, 1.8, 3.6], [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 4], [0, -0.7, 0]);
    kit.box(g, [4, 2, 3], 0xf4f1ea, [-1.5, 1.1, 0]);
    const wake = kit.box(g, [18, 0.05, 2.6], 0xe8f4fa, [-14, -0.7, 0]); wake.castShadow = false;
    boats.push({ g, z: [175, 195, 235, 290, 320, 260, 210, 350][n], v: [9, -7, 6, -10, 8, -6, 11, 7][n], x0: n * 90 });
  }
  on(t => boats.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  on(t => { flyer.rim.rotation.z = t * 0.12; flyer.rim.children.forEach(c => { if (c.userData.a != null) c.rotation.z = -t * 0.12; }); });

  // hook: sand barges spraying fill toward the site
  const barges = [[-60, 318], [18, 270], [-36, 236], [60, 210]].map(([x, z], n) => {
    const g = barge(kit, scene, [0x5a6b78, 0x6c5a4a, 0x4a5f6e, 0x7a6450][n % 4]); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2;
    const jet = []; for (let q = 0; q < 34; q++) { const m = kit.box(scene, [1.6, 1.6, 1.6], 0xe3c98f, [0, 0, 0], { center: true }); m.castShadow = false; jet.push(m); }
    return { g, x, z, jet };
  });

  // ---------------- soil section (cutaway S3-S4) ----------------
  const section = new THREE.Group(); scene.add(section); section.visible = false;
  const ZF = 8;                                                    // front face of the cut
  kit.box(section, [700, 14, 320], 0xe3c98f, [-30, -14, ZF - 160]);
  kit.box(section, [700, 41, 320], 0x8a7563, [-30, -55, ZF - 160]);
  kit.box(section, [700, 35, 320], 0x5e5a57, [-30, -90, ZF - 160]);
  for (let n = 0; n < 150; n++) { const y = -86 + r() * 84; kit.box(section, [2 + r() * 6, 1 + r() * 1.4, 0.6], y > -14 ? 0xc9ad74 : y > -55 ? 0x6f5d4e : 0x48443f, [-260 + r() * 520, y, ZF + 0.2]); }   // clay streaks
  const lblSand = kit.label(scene, 'SAND FILL', [-25, -8, ZF + 16], 7, { depthTest: false });
  const lblMud = kit.label(scene, 'SOFT MUD', [-25, -34, ZF + 16], 8, { color: '#ffd9b0', depthTest: false });
  const lblRock = kit.label(scene, 'FIRM GROUND', [-25, -68, ZF + 16], 7, { depthTest: false });
  const lblSink = kit.label(scene, 'SINKING!', [12, 22, 30], 10, { color: '#ff5a3c', stroke: '#ffffff' });
  lblSink.material.depthTest = false;
  const cracksG = new THREE.Group(); scene.add(cracksG);
  for (let n = 0; n < 26; n++) { const c = kit.box(cracksG, [4 + r() * 8, 0.25, 0.6], 0x4a3f36, [-100 + r() * 200, 0.02, 22 + r() * 24]); c.rotation.y = (r() - 0.5) * 2.2; c.userData.d = r(); }
  const piles = [];
  for (let x = -110; x <= 110; x += 10) piles.push(kit.rod(scene, [x, -1, ZF + 4], [x, -66, ZF + 4], 1.3, 0x9aa1a8, { shadow: false }));
  piles.forEach(p => (p.visible = false));

  // ---------------- the naive slab ----------------
  const slabMat = kit.mat(COL.glass, { unique: true, roughness: 0.4 });
  const slab = new THREE.Group(); scene.add(slab);
  kit.box(slab, [232, HT, 38], 0, [0, 0, 1], { material: slabMat });
  kit.box(slab, [233, HT, 37], COL.white, [0, 0, 1]);
  for (let y = 7.1; y < HT; y += 7.1) kit.box(slab, [231.5, 0.8, 38.8], COL.rib, [0, y, 1]);
  slab.visible = false;

  // ---------------- towers + podium ----------------
  const towers = TX.map(x => tower(kit, scene, x));
  towers.forEach(tw => (tw.g.visible = false));
  const podium = new THREE.Group(); scene.add(podium);
  kit.box(podium, [300, 14, 70], 0xe2ddd3, [0, 0, 75]);
  kit.box(podium, [300.4, 6, 70.4], 0x8fb0c8, [0, 4, 75], { roughness: 0.3 });
  for (let k = 0; k < 6; k++) {
    const cg = new THREE.CylinderGeometry(9, 9, 66, 16, 1, false, 0, Math.PI); cg.rotateX(Math.PI / 2); cg.rotateZ(Math.PI / 2);
    const c = new THREE.Mesh(cg, kit.mat(0xf0ede6)); c.position.set(-125 + k * 50, 14, 75); c.scale.set(2.4, 0.6, 1); c.castShadow = c.receiveShadow = true; podium.add(c);
  }
  podium.visible = false;
  const atriumCrowd = kit.crowd(scene, 90, [-110, -26, 110, 2], 0, 13);
  atriumCrowd.forEach(p => (p.visible = false));

  // 26 degree marker on the north tower's leaning leg (profile shot)
  const xN = TX[0] - W / 2 - 1.5;
  const leanLine = kit.rod(scene, [xN, 0, -10.5 - M.LEAN], [xN, 26, -10.5 - M.LEAN], 0.5, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const leanLine2 = kit.rod(scene, [xN, 0, -10.5 - M.LEAN], [xN, 26 * Math.cos(0.454), -10.5 - M.LEAN + 26 * Math.sin(0.454)], 0.5, P.accent, { emissive: P.accent, emissiveIntensity: 0.5 });
  const lbl26 = kit.label(scene, '26°', [xN - 2, 20, -48], 9);
  const lblAtrium = kit.label(scene, 'ATRIUM', [xN - 2, 24, -14], 6);
  [leanLine, leanLine2, lbl26, lblAtrium].forEach(o => (o.visible = false));

  // construction props for the leaning leg
  const struts = [];
  const strutMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.3 });
  towers.forEach(tw => {
    const x = tw.g.position.x;
    for (const dx of [-14, 0, 14]) {
      struts.push(kit.rod(scene, [x + dx, 0, -2], [x + dx, 52, -10.5 - M.LEAN * Math.pow(1 - 52 / YM, 1.5)], 0.9, 0, { material: strutMat }));
      struts.push(kit.rod(scene, [x + dx, 0, -70], [x + dx, 34, -10.5 - M.LEAN * Math.pow(1 - 34 / YM, 1.5) - 7], 0.9, 0, { material: strutMat }));
    }
  });
  struts.forEach(s => (s.visible = false));
  const cr = kit.crane(scene, [TX[0] + 48, -40], 140, 70); cr.group.visible = false;
  const warn = kit.label(scene, '!', [TX[0] - W / 2 - 4, 62, -30], 14, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lbl23 = kit.label(scene, 'LEVEL 23 TRUSSES', [TX[0] - W / 2 - 6, YM + 12, -10], 7); lbl23.visible = false;

  // ---------------- SkyPark ----------------
  const hullMats = { hull: kit.mat(COL.hull, { unique: true }), band: kit.mat(0x5d7e98, { unique: true, roughness: 0.3 }), deck: kit.mat(COL.deck, { unique: true }) };
  const ghostMat = kit.mat(0xffd27a, { unique: true, transparent: true, opacity: 0.45, emissive: 0xffb84a, emissiveIntensity: 0.35 });
  const ghost = new THREE.Mesh(hullGeo(M.XN, M.XS, M.DECK0 - 2, DECK1, 1), ghostMat); ghost.visible = false; scene.add(ghost);
  const NP = 14, pieces = [];
  for (let n = 0; n < NP; n++) {
    const a = M.XC + (M.XS - M.XC) * n / NP, b = M.XC + (M.XS - M.XC) * (n + 1) / NP, xm = (a + b) / 2;
    const g = hullPiece(scene, a, b, hullMats);
    const ti = TX.reduce((best, x, i) => (Math.abs(x - xm) < Math.abs(TX[best] - xm) ? i : best), 0);
    const overTower = Math.abs(TX[ti] - xm) < W / 2 + 4;
    const cab = kit.rod(scene, [xm, 0, 0], [xm, 1, 0], 0.3, 0x333333); cab.visible = false;
    pieces.push({ g, xm, ti, overTower, cab, start: overTower ? -14 : -(M.DECK0 - 2) });
  }
  const frames = TX.map(x => kit.box(scene, [W + 30, 2, 6], P.crane, [x, DECK1 + 8, 0]));
  frames.forEach(f => (f.visible = false));
  const lbl14 = kit.label(scene, '14 PIECES', [0, DECK1 + 36, 10], 18); lbl14.visible = false;
  // cantilever
  const canti = new THREE.Group(); scene.add(canti);
  const cantiIn = new THREE.Group(); canti.add(cantiIn); cantiIn.position.x = 0;
  hullPiece(cantiIn, M.XN, M.XC, hullMats);
  const tipCrowd = kit.crowd(cantiIn, 26, [M.XN + 14, -6, M.XC - 4, 6], DECK1, 21);
  kit.box(cantiIn, [M.XC - M.XN - 6, 1.2, 0.2], 0xdfe9ee, [(M.XN + M.XC) / 2 + 2, DECK1, 5.2], { transparent: true, opacity: 0.6 });
  kit.box(cantiIn, [M.XC - M.XN - 6, 1.2, 0.2], 0xdfe9ee, [(M.XN + M.XC) / 2 + 2, DECK1, -5.2], { transparent: true, opacity: 0.6 });
  canti.visible = false;
  const dim67 = kit.rod(scene, [M.XC, DECK1 + 6, 0], [M.XN, DECK1 + 6, 0], 0.45, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const lbl67 = kit.label(scene, '67 m', [(M.XN + M.XC) / 2, DECK1 + 13, 0], 10);
  [dim67, lbl67].forEach(o => (o.visible = false));
  const dim340 = kit.rod(scene, [M.XN, DECK1 + 16, 0], [M.XS, DECK1 + 16, 0], 1.2, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const lbl340 = kit.label(scene, '340 m', [-30, DECK1 + 38, 0], 34);
  const dim200 = kit.rod(scene, [M.XS + 10, 0, 30], [M.XS + 10, DECK1, 30], 1.2, P.accent, { emissive: P.accent, emissiveIntensity: 0.5 });
  const lbl200 = kit.label(scene, '200 m UP', [M.XS - 75, 100, 40], 26, { depthTest: false });
  [dim340, lbl340, dim200, lbl200].forEach(o => (o.visible = false));

  // deck furniture: trees, loungers, walkers (appear after the lift)
  const deckStuff = new THREE.Group(); scene.add(deckStuff);
  for (let x = -108; x < 112; x += 9) kit.tree(deckStuff, [x + r() * 3, DECK1, -12 + r() * 5], 1.1 + r() * 0.5);
  for (let x = -112; x < 33; x += 3.2) kit.box(deckStuff, [1.0, 0.45, 2.0], 0xffffff, [x, DECK1, 3.6]);
  for (let x = -112; x < 33; x += 9.6) kit.box(deckStuff, [0.2, 3.2, 0.2], 0xe8e0d0, [x + 1.6, DECK1, 1.6]);
  const deckWalkers = []; for (let n = 0; n < 24; n++) deckWalkers.push({ p: kit.person(deckStuff, [0, DECK1, 0]), x0: -110 + n * 9.3, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3), z: -2 + (n % 3) * 1.4 });
  deckStuff.visible = false;

  // infinity pool: tub, one long water body (cracks) and three basins (joints)
  const PX0 = -115, PX1 = 35, PZ0 = 6, PZ1 = 17.6, PW = PZ1 - PZ0, WY = DECK1 + 1.25;
  const pool = new THREE.Group(); scene.add(pool);
  const tubMat = kit.mat(0xf4f2ee, { unique: true });
  kit.box(pool, [PX1 - PX0 + 1.2, 1.3, PW + 1.2], 0,  [(PX0 + PX1) / 2, DECK1 - 0.05, (PZ0 + PZ1) / 2], { material: tubMat });
  const gutter = kit.box(pool, [PX1 - PX0, 0.5, 1.6], 0x2f9cc4, [(PX0 + PX1) / 2, DECK1 - 0.4, PZ1 + 1.4], { roughness: 0.2 });
  const waterMat = kit.mat(COL.pool, { unique: true, roughness: 0.12, emissive: 0x1a6f95, emissiveIntensity: 0.35 });
  const longWater = kit.box(pool, [PX1 - PX0, 0.2, PW], 0, [(PX0 + PX1) / 2, WY - 0.1, (PZ0 + PZ1) / 2], { material: waterMat });
  const JX = [-64.5, -14.5];
  const basins = [[PX0, JX[0] - 0.6], [JX[0] + 0.6, JX[1] - 0.6], [JX[1] + 0.6, PX1]].map(([a, b]) => kit.box(pool, [b - a, 0.2, PW], 0, [(a + b) / 2, WY - 0.1, (PZ0 + PZ1) / 2], { material: waterMat }));
  const joints = JX.map(x => kit.box(pool, [1.4, 1.5, PW + 1.4], 0x2b2f33, [x, DECK1 - 0.1, (PZ0 + PZ1) / 2]));
  const crackMat = kit.mat(0xff3b2f, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0.9 });
  const cracks = [];
  JX.forEach(x => { for (let q = 0; q < 5; q++) { const c = kit.box(pool, [0.5, 0.25, PW / 5 + 0.6], 0, [x + (q % 2 ? 1 : -1) * 0.9, WY + 0.02, PZ0 + PW * (q + 0.5) / 5], { material: crackMat }); c.rotation.y = (q % 2 ? 0.5 : -0.5); cracks.push(c); } });
  const poolWarn = JX.map(x => kit.label(scene, '!', [x, WY + 6, 12], 5, { color: '#ff4a2e', stroke: '#ffffff' }));
  const dim150 = kit.rod(scene, [PX0, WY + 5, 20], [PX1, WY + 5, 20], 0.5, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const lbl150 = kit.label(scene, '150 m POOL', [-40, WY + 9, 14], 5.5);
  const lblJoint = kit.label(scene, 'FLEX JOINT', [JX[1], WY + 5, 10], 3.5);
  [...poolWarn, dim150, lbl150, lblJoint].forEach(o => (o.visible = false));
  const swimmers = []; for (let n = 0; n < 26; n++) swimmers.push(kit.person(pool, [PX0 + 4 + (n * 37 % 140), WY - 1.05, PZ0 + 1.5 + (n * 13 % 9)], 1));
  pool.visible = false;
  // jacks under the pool (x-ray)
  const jacks = [], jackMat = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.8 });
  const jackGeo = new THREE.CylinderGeometry(0.75, 0.95, 1, 8); jackGeo.translate(0, 0.5, 0);
  for (let x = PX0 + 2; x < PX1; x += 3) for (const z of [7.5, 11.8, 16.1]) { const m = new THREE.Mesh(jackGeo, jackMat); m.position.set(x, DECK1 - 3.6, z); m.visible = false; scene.add(m); jacks.push(m); }
  const levelLine = kit.rod(scene, [PX0, WY + 0.25, PZ1 + 0.3], [PX1, WY + 0.25, PZ1 + 0.3], 0.22, 0x7dff6a, { emissive: 0x7dff6a, emissiveIntensity: 1 });
  const lbl500 = kit.label(scene, '500+ JACKS', [-49, DECK1 - 6.2, 20], 1.6, { depthTest: false });
  const lbl4 = kit.label(scene, 'LEVEL ± 4 mm', [-43, DECK1 + 3.2, 20], 1.2, { color: '#c8ffbf', depthTest: false });
  [levelLine, lbl500, lbl4].forEach(o => (o.visible = false));

  // ---------------- ArtScience Museum ----------------
  const MX = -250, MZ = 118;
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 0.6, 40), kit.mat(0x5fb7d8, { roughness: 0.25 })); pond.position.set(MX, -0.4, MZ); scene.add(pond);
  const lot = lotus(kit, scene, [MX, MZ]); lot.g.rotation.y = 0.6;
  const rain = [], rainMat = kit.mat(0xd8f0ff, { unique: true, transparent: true, opacity: 0.8, emissive: 0xbfe6ff, emissiveIntensity: 0.4 });
  const rainGeo = new THREE.BoxGeometry(0.25, 3.2, 0.25);
  for (let n = 0; n < 120; n++) { const m = new THREE.Mesh(rainGeo, rainMat); m.userData = { x: (r() - 0.5) * 70, z: (r() - 0.5) * 70, ph: r() }; m.visible = false; scene.add(m); rain.push(m); }
  const fall = []; for (let n = 0; n < 36; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 4), rainMat); m.userData = { ph: n / 36, a: n * 2.4 }; m.visible = false; scene.add(m); fall.push(m); }
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 33, 12, 1, true), kit.mat(0xbfe9ff, { unique: true, transparent: true, opacity: 0.5, emissive: 0x9fdcff, emissiveIntensity: 0.4 }));
  column.position.set(MX, 18, MZ); column.visible = false; scene.add(column);
  const lbl35 = kit.label(scene, '35 m WATERFALL', [MX, 47, MZ + 8], 7.5); lbl35.visible = false;
  const lblRain = kit.label(scene, 'RAIN IN', [MX - 22, 40, MZ], 5.5); lblRain.visible = false;

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const EDGE = V(-40, WY + 0.1, PZ1 + 0.15);
  const byeBubble = kit.bubble(scene, 'Bye, Gus!', [EDGE.x - 5, WY + 2.6, EDGE.z - 6], 2.2); byeBubble.visible = false;
  const selfie = kit.box(scene, [0.32, 0.55, 0.06], 0xff5fa2, [0, 0, 0], { center: true }); selfie.visible = false;
  const splash = []; for (let n = 0; n < 20; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), kit.mat(0xe8fbff, { emissive: 0xffffff, emissiveIntensity: 0.3 })); m.visible = false; scene.add(m); splash.push({ m, a: n * 2.39, v: 1.5 + (n % 5) * 0.6, vy: 2.5 + (n % 4) }); }
  const title = kit.label(scene, 'MARINA BAY SANDS', [-30, DECK1 + 56, 40], 24);
  const sub = kit.label(scene, 'Singapore · 2010', [-30, DECK1 + 30, 40], 12);
  const nextB = kit.bubble(scene, 'Next?', [M.XN + 3, DECK1 + 3.4, 0.4], 2.2);
  [title, sub, nextB].forEach(o => (o.visible = false));

  // ---------------- visibility checks for close shots ----------------
  const allOn = () => { towers.forEach(tw => (tw.g.visible = true)); pieces.forEach(p => (p.g.visible = true)); canti.visible = pool.visible = deckStuff.visible = podium.visible = true; };
  allOn(); scene.updateMatrixWorld(true);
  const occ = []; [...towers.map(t => t.g), ...pieces.map(p => p.g), canti, deckStuff, podium].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const pick = (target, pairs, name) => {
    const ok = pairs.find(([a, b]) => [0, 0.33, 0.66, 1].every(k => kit.isClear(occ, a.map((v, i) => lerp(v, b[i], k)), target, 0.6)));
    if (!ok) { console.error('no clear camera for ' + name); return pairs[0]; }
    return ok;
  };
  const gusCam = pick([EDGE.x, EDGE.y + 0.6, EDGE.z], [
    [[-30, WY + 5, PZ1 + 16], [-36.5, WY + 2.2, PZ1 + 8]], [[-52, WY + 5, PZ1 + 15], [-44, WY + 2.2, PZ1 + 8]], [[-40, WY + 7, PZ1 + 18], [-39, WY + 3, PZ1 + 9]]], 'gus');
  const tipT = [M.XN + 2, DECK1 + 1, 0];
  const tipCam = pick(tipT, [[[M.XN - 20, DECK1 + 7, 18], [M.XN - 11, DECK1 + 3.5, 9]], [[M.XN - 18, DECK1 + 8, -18], [M.XN - 10, DECK1 + 4, -9]]], 'tip');
  const poolT = [-45, WY, 12];
  const poolCam = pick(poolT, [[[-125, WY + 36, 92], [-15, WY + 26, 78]], [[-120, WY + 44, 100], [-10, WY + 32, 86]]], 'pool');
  const jackT = [-50, DECK1 - 2, 12];
  // (jack shot x-rays the hull, so only the pool tub/stuff above it matter: checked against the deck furniture)
  towers.forEach(tw => (tw.g.visible = false)); pieces.forEach(p => (p.g.visible = false));
  canti.visible = pool.visible = deckStuff.visible = podium.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b, d) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a, d); };
  const lean = t => t < T0(7) ? 0 : t < T0(8) ? 0.18 * prog(t, T0(7), D(7), ease.back) : t < T0(9) ? lerp(0.18, 1, prog(t, T0(8) + 0.4, 2.8)) : 1;

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gold);
    const fx = t < T0(5) ? 0 : t < T0(7) ? 0 : t < T0(11) ? TX[0] : t < T0(19) ? -40 : t < T0(20) ? MX : -40;
    const fz = t >= T0(19) && t < T0(20) ? MZ : 0;
    sun.target.position.set(fx, t >= T0(11) && t < T0(19) ? 150 : 0, fz);
    sun.position.set(fx + 160, (t >= T0(11) && t < T0(19) ? 150 : 0) + 420 - 220 * gold, fz + 180);
    scene.fog.far = t >= T0(20) ? 2600 : 1700; scene.fog.near = scene.fog.far * 0.3;

    // S0: reclaimed land rises out of the bay, barges spray sand
    land.position.y = lerp(-3.2, 0, prog(t, 0.2, 3.4, ease.out)); gardens.position.y = land.position.y;
    const cut = t >= T0(3) && t < T0(5);
    land.visible = !cut; gardens.visible = !cut; section.visible = cut;
    const lx = lerp(-5, 25, prog(t, T0(3), D(3) + D(4), ease.cruise));
    [lblSand, lblMud, lblRock].forEach((l, n) => { l.position.x = lx; showPop(l, t, T0(3) + 0.5 + n * 0.35, T0(5)); });
    showPop(lblSink, t, T0(3) + 1.6, T0(4)); if (lblSink.visible) lblSink.position.y = 22 - 8 * prog(t, T0(3) + 1.6, 1.4);
    cracksG.visible = t >= T0(2) && t < T0(3); cracksG.children.forEach(c => { const k = prog(t, T0(2) + c.userData.d * 0.6, 0.3, ease.out); c.scale.x = Math.max(0.01, k); });
    barges.forEach((b, n) => {
      const on0 = t < T0(2); b.g.visible = on0;
      b.g.position.y = Math.sin(t * 2 + n) * 0.25; b.g.position.x = b.x + Math.sin(t * 0.5 + n) * 2;
      b.jet.forEach((m, q) => {
        const u = ((t * 0.9 + q / b.jet.length) % 1);
        const tx = b.x * 0.55, tz = 138;
        m.visible = on0 && t < 4.2;
        m.position.set(lerp(b.x + 4, tx, u), 3 + Math.sin(u * Math.PI) * 22, lerp(b.z - 4, tz, u));
        m.rotation.set(u * 5 + q, u * 3, 0);
      });
    });
    promCrowd.forEach((p, n) => { p.visible = !cut; const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -260 + (((x0 + 260) + t * (1.6 + (n % 5) * 0.4) * (n % 2 ? 1 : -1)) % 460 + 460) % 460; p.visible = !cut && t > 2.4; p.position.y = land.position.y + Math.abs(Math.sin(t * 8 + n)) * 0.12; });
    gardenCrowd.forEach((p, n) => { p.visible = !cut && t >= T0(5) && t < T0(7); p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.1; p.rotation.y = Math.sin(t * 2 + n); });
    showPop(wallBubble, t, T0(5) + 0.6, T0(6));

    // S1-S5 slab: slams up, sinks (S3), piles push it back (S4)
    const slabOn = t >= T0(1) && t < T0(6);
    slab.visible = slabOn;
    slab.scale.y = Math.max(0.001, prog(t, T0(1) + 0.15, 1.3, ease.back));
    const sink = prog(t, T0(2) + 0.5, 2.6, ease.inOut) * (1 - prog(t, T0(4) + 1.6, 1.0, ease.out));
    slab.position.y = -10 * sink; slab.rotation.z = -0.03 * sink + (t >= T0(2) && t < T0(3) ? Math.sin(t * 30) * 0.003 : 0);
    piles.forEach((p, n) => kit.growRod(p, t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 0.2 + (n % 6) * 0.12, 0.8, ease.out) : 0));

    // S6 split into towers
    const split = prog(t, T0(6) + 0.2, 1.6, ease.inOut);
    const twOn = t >= T0(6);
    towers.forEach((tw, i) => {
      tw.g.visible = twOn;
      tw.g.scale.x = lerp(232 / 3 / W, 1, split);
      const bob = t >= T0(15) && t < T0(16) + 0.4 ? Math.sin((t - T0(15)) * [5.5, 7.2, 4.6][i] + i * 2) * 1.0 * (1 - prog(t, T0(16), 0.4)) : 0;
      tw.g.position.set(lerp((i - 1) * 232 / 3, TX[i], split), bob, 0);
      tw.bob = bob;
      // construction rewind S9-S10
      const build = t >= T0(9) && t < T0(11);
      const b = build ? lerp(0.55, 1, prog(t, T0(10) + 0.2, 1.8, ease.inOut)) : 1;
      const upTo = build ? Math.max(1, Math.floor(b * 23)) : 23;
      tw.setLean(lean(t), upTo);
      tw.west.scale.y = build ? Math.max(0.01, Math.min(1, b + 0.1)) : 1;
      const up = build ? prog(t, T0(10) + 2.2, D(10) - 2.4, ease.out) : 1;
      tw.upper.visible = up > 0.01; tw.upper.scale.y = Math.max(0.01, up);
      const wob = t >= T0(9) && t < T0(10) + 0.25 ? Math.sin((t - T0(9)) * 9 + i) * 0.035 * (1 - prog(t, T0(10), 0.25)) : 0;
      tw.east.rotation.x = wob;
      tw.truss.visible = !build || b > 0.97;
      tw.trussMat.emissiveIntensity = t >= T0(10) ? 1.4 * Math.max(0, Math.sin(clamp((t - T0(10) - 1.6) / 1.6) * Math.PI)) : 0;
    });
    podium.visible = t >= T0(6); podium.scale.y = Math.max(0.01, prog(t, T0(6) + 0.8, 1.2, ease.back));
    atriumCrowd.forEach((p, n) => { p.visible = t >= T0(8) && t < T0(11); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -110 + (((x0 + 110) + t * (1.3 + (n % 4) * 0.4) * (n % 2 ? 1 : -1)) % 220 + 220) % 220; });

    // S8 lean marker
    const lm = t >= T0(8) + 1.2 && t < T0(9);
    leanLine.visible = lm; kit.growRod(leanLine2, lm ? prog(t, T0(8) + 1.2, 0.6) : 0); leanLine2.visible = lm;
    showPop(lbl26, t, T0(8) + 1.8, T0(8) + 2.8); showPop(lblAtrium, t, T0(8) + 2.8, T0(9));
    // S9-S10 props, crane, warning
    cr.group.visible = t >= T0(9) && t < T0(11);
    if (cr.group.visible) { const sw = Math.sin(t * 0.9) * 10; cr.aim(TX[0] + sw, 40 + 30 * prog(t, T0(9), D(9) + D(10)), -30); }
    showPop(warn, t, T0(9) + 0.4, T0(10)); if (warn.visible) warn.position.y = 52 + Math.sin(t * 9) * 1.5;
    struts.forEach((s, n) => kit.growRod(s, t >= T0(10) && t < T1(10) - 0.2 ? prog(t, T0(10) + 0.1 + (n % 6) * 0.08, 0.5, ease.out) : 0));
    showPop(lbl23, t, T0(10) + 1.7, T0(11));

    // S12 ghost deck + labels; S13 pieces lift; S14 cantilever
    ghost.visible = t >= T0(12) && t < T0(13); ghostMat.opacity = 0.35 + 0.15 * Math.sin(t * 6);
    if (ghost.visible) ghost.scale.x = prog(t, T0(12) + 0.6, 1.2, ease.out) || 0.001;
    showPop(dim340, t, T0(12) + 1.8, T0(13)); showPop(lbl340, t, T0(12) + 2.2, T0(13));
    dim200.visible = t >= T0(12) + 3.5 && t < T0(13); kit.growRod(dim200, dim200.visible ? prog(t, T0(12) + 3.5, 0.6) : 0);
    showPop(lbl200, t, T0(12) + 3.8, T0(13));
    pieces.forEach((p, n) => {
      const ts = T0(13) + 0.15 + n * 0.17, k = prog(t, ts, 1.35, ease.inOut);
      p.g.visible = t >= T0(12) ? (t >= T0(13) ? t >= ts - 0.4 || p.overTower : false) : false;
      if (t >= T0(14)) p.g.visible = true;
      const bob = t >= T0(15) ? towers[p.ti].bob : 0;
      p.g.position.y = (t < T0(14) ? lerp(p.start, 0, k) : 0) + bob;
      p.cab.visible = t >= ts - 0.4 && t < ts + 1.5 && t < T0(14);
      if (p.cab.visible) { const y = M.DECK0 - 2 + p.g.position.y; p.cab.position.set(p.xm, y + 6, 0); p.cab.scale.y = Math.max(0.5, DECK1 + 8 - y - 6); }
    });
    frames.forEach(f => (f.visible = t >= T0(13) && t < T0(14)));
    showPop(lbl14, t, T0(13) + 1.2, T0(14));
    canti.visible = t >= T0(14);
    cantiIn.position.x = lerp(M.XC - M.XN, 0, prog(t, T0(14) + 0.1, 1.5, ease.out)) * (t < T0(15) ? 1 : 0);
    canti.position.y = t >= T0(15) ? towers[0].bob : 0;
    tipCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = M.XN + 8 + (((x0 - M.XN - 8) + t * (1.0 + (n % 3) * 0.4) * (n % 2 ? 1 : -1)) % 55 + 55) % 55; p.visible = t >= T0(14) + 1.2; });
    dim67.visible = t >= T0(14) + 1.4 && t < T0(15); kit.growRod(dim67, dim67.visible ? prog(t, T0(14) + 1.4, 0.5) : 0);
    showPop(lbl67, t, T0(14) + 1.6, T0(15));

    // deck furniture + pool
    const deckOn = t >= T1(13) - 0.3 || t >= T0(14);
    deckStuff.visible = deckOn; pool.visible = deckOn;
    const yb = t >= T0(15) ? (towers[0].bob + towers[1].bob) / 2 : 0;
    deckStuff.position.y = yb;
    deckWalkers.forEach(w => { const x = -110 + (((w.x0 + 110) + w.v * t) % 220 + 220) % 220; w.p.position.set(x, DECK1, w.z); });
    pool.position.y = yb; pool.rotation.z = t >= T0(15) && t < T0(16) ? (towers[0].bob - towers[1].bob) * 0.004 : 0;
    const splitOn = t >= T0(16);
    longWater.visible = !splitOn; basins.forEach(b => (b.visible = splitOn)); joints.forEach(j => (j.visible = splitOn));
    if (splitOn) {
      basins.forEach((b, n) => (b.position.y = WY - 0.1 + (t < T0(17) ? Math.sin(t * 4 + n * 2) * 0.25 : 0)));
      joints.forEach((j, n) => (j.scale.x = t < T0(17) ? 1 + 0.6 * Math.sin(t * 5 + n * 1.5) : 1));
    }
    cracks.forEach((c, n) => { c.visible = t >= T0(15) + 0.9 + (n % 5) * 0.18 && t < T0(16); c.material.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 12); });
    poolWarn.forEach((w, n) => showPop(w, t, T0(15) + 1.4 + n * 0.3, T0(16)));
    showPop(dim150, t, T0(16) + 0.9, T0(17)); showPop(lbl150, t, T0(16) + 1.1, T0(17)); showPop(lblJoint, t, T0(16) + 2.4, T0(17));
    swimmers.forEach((s, n) => { s.position.y = WY - 1.05 + Math.sin(t * 3 + n) * 0.12; const x0 = s.userData.x0 ?? (s.userData.x0 = s.position.x); s.position.x = PX0 + 2 + (((x0 - PX0 - 2) + t * 0.8 * (n % 2 ? 1 : -1)) % 146 + 146) % 146; });
    // S17 x-ray jacks
    const xr = t >= T0(17) && t < T0(18) ? prog(t, T0(17), 0.4) : 0;
    for (const m of [hullMats.hull, hullMats.band, hullMats.deck, tubMat]) { m.transparent = xr > 0; m.opacity = 1 - 0.88 * xr; m.depthWrite = xr < 0.5; }
    jacks.forEach((j, n) => { j.visible = xr > 0.3; j.scale.y = 3.6 + 0.35 * Math.sin(t * 6 + n * 0.7); });
    levelLine.visible = t >= T0(17) + 1.6 && t < T0(18); jackMat.emissiveIntensity = 0.3 + 0.5 * Math.max(0, Math.sin(t * 6));
    const ju = prog(t, T0(17), D(17), ease.linear); lbl500.position.x = lerp(-86, -12, ju); lbl4.position.x = lerp(-86, -12, ju); levelLine.position.x = PX0;
    showPop(lbl500, t, T0(17) + 0.8, T0(18)); showPop(lbl4, t, T0(17) + 2.4, T0(18));

    // S18 Gus: lands on the infinity edge, poses for a selfie, gets washed over, flaps back up
    let gOn = false; const g0 = T0(18);
    byeBubble.visible = false; selfie.visible = false;
    splash.forEach(s => (s.m.visible = false));
    if (t >= g0 && t < T0(19)) {
      gOn = true;
      const ld = prog(t, g0, 1.1, ease.out), wash = prog(t, g0 + 2.1, 0.7, ease.in), back = prog(t, g0 + 3.0, 1.0, ease.out);
      let p = V(EDGE.x + lerp(10, 0, ld), EDGE.y + lerp(7, 0, ld), EDGE.z + lerp(-8, 0, ld));
      if (wash > 0) p = V(EDGE.x + wash * 0.6, EDGE.y - 3.2 * wash * wash, EDGE.z + 2.6 * wash);
      if (back > 0) p = V(EDGE.x + 0.6 - back * 3, EDGE.y - 3.2 + back * 5.2, EDGE.z + 2.6 - back * 1.2);
      gus.position.copy(p);
      gus.rotation.set(wash > 0 && back === 0 ? wash * 2.4 : 0, ld < 1 ? -2.2 : (back > 0 ? 2.4 : Math.PI / 2 + 0.3), 0);
      gus.userData.flap(t, ld < 0.98 || back > 0 || wash > 0.6);
      selfie.visible = ld >= 1 && wash === 0; selfie.position.set(p.x - 1.3, p.y + 1.5, p.z + 0.5); selfie.rotation.y = -0.7;
      splash.forEach(s => { const u = t - (g0 + 2.0); s.m.visible = u > 0 && u < 0.9; if (s.m.visible) s.m.position.set(EDGE.x + Math.cos(s.a) * s.v * u, EDGE.y + s.vy * u - 6 * u * u, EDGE.z + 0.4 + Math.abs(Math.sin(s.a)) * s.v * u); });
      showPop(byeBubble, t, g0 + 2.4, T0(19));
    }
    // S19 museum
    lot.setOpen(t >= T0(19) ? prog(t, T0(19) + 0.2, 1.6, ease.back) : 1);
    const rainOn = t >= T0(19) + 1.2 && t < T0(20);
    rain.forEach(m => { m.visible = rainOn; if (rainOn) { const u = (t * 0.9 + m.userData.ph) % 1; m.position.set(MX + m.userData.x, 75 - u * 45, MZ + m.userData.z); } });
    const fallOn = t >= T0(19) + 2.4 && t < T0(20);
    column.visible = fallOn; column.scale.y = fallOn ? prog(t, T0(19) + 2.4, 0.7) || 0.01 : 0.01; column.position.y = 35 - 16.5 * column.scale.y;
    fall.forEach(m => { m.visible = fallOn; if (fallOn) { const u = (t * 1.1 + m.userData.ph) % 1; m.position.set(MX + Math.cos(m.userData.a) * 1.5, 34 - u * 32, MZ + Math.sin(m.userData.a) * 1.5); } });
    showPop(lblRain, t, T0(19) + 1.4, T0(20)); showPop(lbl35, t, T0(19) + 3.0, T0(20));

    // S20-S21 titles + Gus on the tip
    showPop(title, t, T0(20) + 0.5, T0(21)); showPop(sub, t, T0(20) + 1.0, T0(21));
    if (t >= T0(21) - 0.2) {
      gOn = true; const k = prog(t, T0(21) - 0.2, 1.0, ease.out);
      gus.position.set(M.XN + 2.2 + lerp(-6, 0, k), DECK1 + lerp(6, 0, k), lerp(5, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 3) * 0.2 * (k >= 1), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    showPop(nextB, t, T0(21) + 0.8, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [-82, 4, 385], look: [-30, 3, 230] }, to: { pos: [34, 13, 188], look: [0, 12, 60] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [-250, 18, 230], look: [0, 55, 0] }, to: { pos: [-110, 70, 190], look: [0, 100, 0] }, drift: 0.4 })
    .add({ t0: T0(2), from: { pos: [95, 16, 140], look: [22, 8, 20] }, to: { pos: [26, 4, 42], look: [10, 3, 20] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(3), from: { pos: [-215, -32, 112], look: [-60, -24, ZF] }, to: { pos: [120, -6, 76], look: [40, -20, ZF] }, ease: ease.linear, push: 0.1, drift: 0.35 })
    .add({ t0: T0(5), from: { pos: [-215, 12, -320], look: [-20, 70, 0] }, to: { pos: [95, 30, -285], look: [25, 80, 0] }, ease: ease.linear, push: 0.08, drift: 0.3 })
    .add({ t0: T0(6), from: { pos: [-250, 75, -295], look: [0, 90, 150] }, to: { pos: [170, 115, -270], look: [0, 100, 150] }, push: 0.08, drift: 0.3 })
    .add({ t0: T0(7), orbit: { center: [-95, 0, -14], radius: 135, radius2: 92, height: 46, height2: 22, a0: -2.45, a1: -0.8, lookY: 48 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [-95, 0, -18], radius: 135, radius2: 110, height: 35, height2: 115, a0: -3.1, a1: -1.4, lookY: 62 }, push: 0 })
    .follow(T0(11), (t) => {
      const a = prog(t, T0(11), D(11) + 0.12, ease.inOut), b = prog(t, T0(12), D(12), ease.cruise);
      const p1 = [lerp(-100, -60, a), lerp(28, 212, a), lerp(62, 70, a)], l1 = [lerp(-95, -45, a), lerp(70, 200, a), 10];
      const ang = lerp(-0.45, 1.05, b), R = lerp(150, 310, b), op = [-20 + Math.sin(ang) * R, lerp(214, 290, b), Math.cos(ang) * R], m = ease.smooth(clamp(b * 5));
      return { pos: [lerp(p1[0], op[0], m), lerp(p1[1], op[1], m), lerp(p1[2], op[2], m)], look: [lerp(l1[0], 0, b), lerp(l1[1], 165, b), lerp(l1[2], 0, b)] };
    })
    .add({ t0: T0(13), from: { pos: [-200, 95, 185], look: [-50, 150, 0] }, to: { pos: [40, 150, 160], look: [10, 170, 0] }, push: 0.08, drift: 0.3 })
    .add({ t0: T0(14), orbit: { center: [M.XN + 30, DECK1, 0], radius: 95, radius2: 48, height: 34, height2: 6, a0: -2.0, a1: -0.35, lookY: -3 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [-155, WY + 14, 44], look: [-112, WY, 10] }, to: { pos: [45, WY + 8, 36], look: [5, WY, 10] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(17), from: { pos: [-98, DECK1 - 1.5, 33], look: [-86, DECK1 - 1.5, 12] }, to: { pos: [-2, DECK1 - 1, 33], look: [-12, DECK1 - 1, 12] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: gusCam[0], look: [EDGE.x, EDGE.y + 0.6, EDGE.z] }, to: { pos: gusCam[1], look: [EDGE.x, EDGE.y + 0.2, EDGE.z + 0.8] }, push: 0.05, drift: 0.55 })
    .add({ t0: T0(19), orbit: { center: [MX, 0, MZ], radius: 100, radius2: 62, height: 58, height2: 30, a0: -1.25, a1: 1.0, lookY: 24 }, push: 0 })
    .add({ t0: T0(20), orbit: { center: [-30, 0, 0], radius: 330, radius2: 235, height: 40, height2: 105, a0: -1.65, a1: 0.05, lookY: 165 }, push: 0 })
    .add({ t0: T0(21), orbit: { center: [M.XN + 2.2, DECK1, 0], radius: 16, radius2: 7, height: 6, height2: 2.2, a0: -2.5, a1: -0.75, lookY: 1.1 }, push: 0 });

  // punch-zooms on the punchlines and the numbers
  const W_ = words || [];
  const at = (re, after = 0) => (W_.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(7), T0(11), T0(19) + 0.2, at(/^55/), at(/^26/), at(/^23/), at(/^340/), at(/^200/), at(/^14/), at(/^67/), at(/^150/), at(/^500/), at(/^4$/, T0(17)), at(/^35/), T0(18) + 2.1, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.5, T0(8) + 1.8, T0(10) + 1.7, T0(12) + 2.2, T0(12) + 3.8, T0(13) + 1.2, T0(14) + 1.6, T0(16) + 1.1, T0(17) + 0.8, T0(17) + 2.4, T0(18) + 2.4, T0(19) + 3.0, T0(20) + 0.5, T0(21) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.5, type: 'thud' }, { t: T0(4) + 1.0, type: 'thud' }, { t: T0(9) + 0.4, type: 'ding' }, { t: T0(15) + 1.4, type: 'ding' }, { t: T0(18) + 2.1, type: 'thud' });

  console.error(`mbs: ${stree.length} supertrees, ${pieces.length} hull pieces, ${jacks.length} jacks, ${struts.length} struts`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
