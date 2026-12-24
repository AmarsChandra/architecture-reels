// Hanging Temple (Xuankong Si) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: cliff face in the x/y plane at z ~ 0 facing +z; valley floor y = 0; river z 32..54; road z 60..68.
// Temple: x -17..17, floors at y 50 / 55 / 60 on 27 beams socketed into the rock; overhang bulges out above y 68.
import { buildCliff, buildScree, buildRidge, screeY, cliffZ, instBoxes, hall, railX, textSprite } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- valley ----------------
  const cliff = buildCliff(scene);
  buildScree(scene);
  buildRidge(scene);
  kit.plane(scene, [1400, 16], P.ground, [0, 0.02, 28]);
  kit.plane(scene, [1400, 700], P.grass, [0, 0, 54 + 350]);
  kit.water(scene, [1400, 30], [0, -0.35, 43]);
  kit.box(scene, [1400, 0.12, 8], 0x6b6f75, [0, 0.02, 64]);                    // road
  for (let x = -300; x < 300; x += 9) kit.box(scene, [4, 0.02, 0.25], 0xf2efe6, [x, 0.14, 64]);
  kit.box(scene, [70, 0.1, 6], 0x8d8f92, [0, 0.03, 30]);                         // viewing area at the foot
  const rT = rng(9);
  for (let i = 0; i < 70; i++) kit.tree(scene, [-260 + rT() * 520, 0, 55 + rT() * 3.5], 1.1 + rT() * 0.9);
  for (let i = 0; i < 160; i++) { const z = 82 + rT() * 120; kit.tree(scene, [-300 + rT() * 600, 0, z], 1.4 + rT() * 1.6); }
  // a small town down the valley
  const town = new THREE.Group(); scene.add(town);
  const rH = rng(21);
  for (let n = 0; n < 40; n++) {
    const x = 120 + rH() * 160, z = 74 + rH() * 70, w = 6 + rH() * 6, d = 5 + rH() * 4, h = 3 + rH() * 4;
    kit.box(town, [w, h, d], [0xe9e2d4, 0xd8cfbe, 0xcfc4b0][n % 3], [x, 0, z]);
    kit.box(town, [w + 1, 0.8, d + 1], 0x5b6066, [x, h, z]);
  }
  // shrubs and small pines growing out of the cliff
  const rS = rng(31), cliffPines = [];
  for (let n = 0; n < 90; n++) {
    const x = -200 + rS() * 400, y = 8 + rS() * 110;
    if (Math.abs(x) < 26 && y > 36 && y < 72) continue;
    const t = kit.tree(scene, [x, y, 0], 0.8 + rS() * 0.9); t.position.z = Math.max(cliffZ(x, y), cliffZ(x, y + 1.5)) + 0.6; t.rotation.x = 0.35; cliffPines.push(t);
  }


  // traffic on the road
  const cars = [];
  for (let n = 0; n < 14; n++) {
    const dirn = n % 2 ? 1 : -1, z = dirn > 0 ? 62 : 66;
    let g;
    if (n % 5 === 0) {                                                            // tour bus
      g = new THREE.Group(); scene.add(g);
      kit.box(g, [11, 2.6, 2.5], [0xf2c14e, 0xffffff, 0x4f8fd6][n % 3], [0, 0.5, 0]);
      kit.box(g, [11.05, 0.8, 2.55], 0x2d3a46, [0, 1.9, 0]);
      for (const dx of [-3.5, 3.5]) for (const dz of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
    } else g = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ g, z, v: dirn * (9 + (n % 4) * 2), x0: n * 43 });
  }
  on(t => cars.forEach(c => { const x = -300 + (((c.x0 + c.v * t) % 600) + 600) % 600; c.g.position.set(x, 0.1, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  // hikers along the road shoulder + onlookers at the foot of the cliff
  const hikers = [];
  for (let n = 0; n < 40; n++) hikers.push({ p: kit.person(scene, [0, 0, 0]), z: 58.6 + (n % 3) * 0.6, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.15), x0: n * 13.7 });
  on(t => hikers.forEach((h, n) => { const x = -150 + (((h.x0 + h.v * t) % 300) + 300) % 300; h.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, h.z); h.p.rotation.y = h.v > 0 ? Math.PI / 2 : -Math.PI / 2; }));
  const onlookers = kit.crowd(scene, 45, [-32, 28, 32, 33], 0.1, 4);
  on(t => onlookers.forEach((p, n) => { p.position.y = 0.1 + Math.max(0, Math.sin(t * 3 + n * 1.7)) * 0.12; p.rotation.x = -0.15; }));

  // swallows circling in front of the cliff
  const birds = [];
  const birdMat = kit.mat(0x2b2f36);
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.9), birdMat), wr = wl.clone();
    wl.position.z = 0.45; wr.position.z = -0.45; const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.2), birdMat);
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr); g.add(b, pl, pr);
    birds.push({ g, pl, pr, r: 18 + (n % 5) * 6, y: 42 + (n % 7) * 5, w: (n % 2 ? 1 : -1) * (0.35 + (n % 3) * 0.08), a0: n * 0.9, cx: -30 + (n % 4) * 20 });
  }
  on(t => birds.forEach(b => {
    const a = b.a0 + b.w * t; b.g.position.set(b.cx + Math.cos(a) * b.r, b.y + Math.sin(t * 0.8 + b.a0) * 3, 16 + Math.sin(a) * b.r * 0.45);
    b.g.rotation.y = -a + (b.w > 0 ? -Math.PI / 2 : Math.PI / 2); const f = Math.sin(t * 14 + b.a0) * 0.7; b.pl.rotation.x = f; b.pr.rotation.x = -f;
  }));

  // ---------------- temple materials ----------------
  const M = {
    wall: kit.mat(0xd9c3a0), column: kit.mat(0x9a3426), lattice: kit.mat(0x5a3a2a), bracket: kit.mat(0x3f6b66),
    roof: new THREE.MeshStandardMaterial({ color: 0x4c4f57, roughness: 0.8, side: THREE.DoubleSide }), ridge: kit.mat(0x3a3c42),
    deck: kit.mat(0x9a7350), rail: kit.mat(0x7a2c22),
  };
  const beamMat = kit.mat(0x8a6a4a, { unique: true });
  const beamCol = { fresh: new THREE.Color(0x8a6a4a), rot: new THREE.Color(0x4b4a3c), oil: new THREE.Color(0xd08a35) };
  const poleMat = kit.mat(0x8a6446, { unique: true });

  // ---------------- the 27 beams ----------------
  const BEAMS = [];
  for (let i = 0; i < 11; i++) BEAMS.push({ x: -15.5 + i * 3.1, y: 49.75, z1: 7.3 });
  for (const x of [-14.6, -11.8, -8.6, -5.6, 5.6, 8.6, 11.8, 14.6]) BEAMS.push({ x, y: 54.75, z1: 6.9 });
  for (const x of [-13.5, -10, -6.6, -2.2, 2.2, 6.6, 10, 13.5]) BEAMS.push({ x, y: 59.75, z1: 6.4 });
  const DEEP = 2.6;
  const beamGeo = new THREE.BoxGeometry(0.5, 0.5, 1); beamGeo.translate(0, 0, -0.5);   // extends -z from its front end
  const holeMat = kit.mat(0x2a2320);
  BEAMS.forEach(b => {
    b.len = b.z1 + DEEP;
    b.m = new THREE.Mesh(beamGeo, beamMat); b.m.scale.z = b.len; b.m.castShadow = b.m.receiveShadow = true; b.m.visible = false; scene.add(b.m);
    b.hole = kit.box(scene, [0.75, 0.75, 0.12], 0, [b.x, b.y - 0.375, 0.02], { material: holeMat }); b.hole.visible = false;
  });
  const placeBeam = (b, k) => { b.m.position.set(b.x, b.y, b.z1 + (1 - k) * (b.len + 1.5)); };
  // order: centre of row A first (x-ray demo), then row A left->right, then B, then C
  const centreBeam = BEAMS[5];

  // ---------------- temple superstructure (pieces drop onto the beams) ----------------
  const pieces = [];
  const piece = () => { const g = new THREE.Group(); scene.add(g); pieces.push(g); g.visible = false; return g; };
  const rails = { posts: [], rails: [] };
  // deck A + south landing
  const pDeck = piece();
  kit.box(pDeck, [34, 0.35, 7], 0, [0, 50, 3.5], { material: M.deck });
  kit.box(pDeck, [5.5, 0.35, 3.0], 0, [-19.6, 50, 1.5], { material: M.deck });
  railX(rails, -17, 17, 50.35, 6.85);
  // ground halls
  const pS1 = piece(); hall(pS1, M, { x0: -15.5, x1: -4.5, y: 50.35, z0: 0.2, z1: 4.6, h: 4.1 });
  const pN1 = piece(); hall(pN1, M, { x0: 4.5, x1: 15.5, y: 50.35, z0: 0.2, z1: 4.6, h: 4.1 });
  const pM = piece(); const mHall = hall(pM, M, { x0: -3.6, x1: 3.6, y: 50.35, z0: 0.2, z1: 4.2, h: 3.6, roof: 'hip', roofH: 2.6 });
  // second storeys with balconies
  const pS2 = piece(), pN2 = piece();
  for (const [g, x0, x1] of [[pS2, -15.5, -4.5], [pN2, 4.5, 15.5]]) {
    kit.box(g, [x1 - x0 + 0.6, 0.3, 6.8], 0, [(x0 + x1) / 2, 55, 3.4], { material: M.deck });
    hall(g, M, { x0, x1, y: 55.3, z0: 0.2, z1: 4.2, h: 3.8 });
    railX(rails, x0, x1, 55.3, 6.6);
  }
  // bridge at level C
  const pBr = piece();
  kit.box(pBr, [9.6, 0.3, 3.9], 0, [0, 60, 4.35], { material: M.deck });
  railX(rails, -4.8, 4.8, 60.3, 2.55); railX(rails, -4.8, 4.8, 60.3, 6.15);
  // third storeys with hip roofs
  const pS3 = piece(), pN3 = piece(), roofTops = [];
  for (const [g, x0, x1] of [[pS3, -15.3, -5], [pN3, 5, 15.3]]) {
    kit.box(g, [x1 - x0 + 0.6, 0.3, 6.2], 0, [(x0 + x1) / 2, 60, 3.1], { material: M.deck });
    const h3 = hall(g, M, { x0, x1, y: 60.3, z0: 0.2, z1: 3.9, h: 3.3, roof: 'hip', roofH: 3.2 }); roofTops.push(h3.userData.roofTop);
    railX(rails, x0, x1, 60.3, 6.0);
  }
  const pRail = piece();
  instBoxes(pRail, M.rail, rails.posts); instBoxes(pRail, M.rail, rails.rails);
  const dropOrder = [pDeck, pM, pS1, pN1, pS2, pN2, pBr, pS3, pN3, pRail];
  const ridgeY = roofTops[1];                                                      // north tower roof ridge
  const gusRoof = V3(10.15, ridgeY + 0.05, 2.05);

  // stair path cut into the cliff, from the scree up to the south landing
  const stairs = new THREE.Group(); scene.add(stairs); stairs.visible = false;
  const SB = V3(-104, 20.2, 1.3), ST = V3(-22.4, 50.2, 1.3), nSteps = 92, stepList = [];
  for (let i = 0; i < nSteps; i++) { const p = SB.clone().lerp(ST, i / (nSteps - 1)); stepList.push({ p: [p.x, p.y - 0.2, 1.3], s: [0.95, 0.4, 2.4] }); }
  instBoxes(stairs, kit.mat(0xb0a18a), stepList);
  const stRails = { posts: [], rails: [] };
  for (let i = 0; i < nSteps; i += 3) { const p = SB.clone().lerp(ST, i / (nSteps - 1)); stRails.posts.push({ p: [p.x, p.y + 0.55, 2.45], s: [0.12, 1.1, 0.12] }); }
  instBoxes(stairs, M.rail, stRails.posts);
  const stairAt = s => SB.clone().lerp(ST, s);

  // rock ledges and the thin poles
  const ledgeMat = new THREE.MeshStandardMaterial({ color: 0x9a9184, flatShading: true, roughness: 1 });
  const POLES = [];
  const polePlan = [[-14.2, -15.2, 41], [-10.4, -9.6, 43.5], [-6.8, -7.8, 40.5], [-2.6, -1.4, 42.5], [2.6, 3.4, 41.5], [6.8, 6.0, 43], [10.4, 11.4, 40.5], [14.2, 13.6, 42.5]];
  polePlan.forEach(([xt, xb, yb], n) => POLES.push({ a: [xb, yb + 0.8, 4.6 + (n % 2) * 0.8], b: [xt, 49.6, 5.6] }));
  const GUSP = { a: [12.5, 41.6, 7.15], b: [12.5, 51.7, 7.15] };
  POLES.push(GUSP);
  POLES.forEach(p => {
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), ledgeMat); l.scale.set(2.2, 1.1, p === GUSP ? 4.4 : 3.2);
    l.position.set(p.a[0], p.a[1] - 0.7, p === GUSP ? 4.2 : 2.6); l.castShadow = l.receiveShadow = true; scene.add(l); p.ledge = l;
    p.m = kit.rod(scene, p.a, p.b, p === GUSP ? 0.16 : 0.14, 0, { material: poleMat, shadow: true }); p.m.visible = false;
  });

  // lanterns + incense (S18)
  const lanterns = [];
  const lanMat = kit.mat(0xd8382a, { unique: true, emissive: 0xff5a1e, emissiveIntensity: 0.2 });
  for (const x of [-13, -7, -2.4, 2.4, 7, 13]) {
    const piv = new THREE.Group(); piv.position.set(x, 54.1, 5.0); scene.add(piv);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), lanMat); s.scale.y = 1.25; s.position.y = -0.7; piv.add(s);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), kit.mat(0x222222)); cord.position.y = -0.2; piv.add(cord);
    piv.visible = false; lanterns.push(piv);
  }
  const burner = kit.box(scene, [0.9, 0.7, 0.9], 0x6e5a3a, [0, 50.35, 5.6]); burner.visible = false;
  const smokeMat = kit.mat(0xe9e6e0, { unique: true, transparent: true, opacity: 0.6 });
  const puffs = [];
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), smokeMat); m.visible = false; scene.add(m); puffs.push(m); }

  // ---------------- naive version: halls on tall stilts ----------------
  const stilt = new THREE.Group(); scene.add(stilt); stilt.position.set(0, 12, 7);   // pivot at the feet
  const stiltTop = new THREE.Group(); stilt.add(stiltTop); stiltTop.position.set(0, -12, -7);
  kit.box(stiltTop, [26, 0.4, 10], 0, [0, 50, 7], { material: M.deck });
  hall(stiltTop, M, { x0: -12, x1: -1, y: 50.4, z0: 2.5, z1: 7.2, h: 4, roof: 'hip', roofH: 3 });
  hall(stiltTop, M, { x0: 1, x1: 12, y: 50.4, z0: 2.5, z1: 7.2, h: 4, roof: 'hip', roofH: 3 });
  const stiltRods = [];
  for (const x of [-12, -6, 0, 6, 12]) for (const z of [3, 7.5, 11.5]) stiltRods.push(kit.rod(stiltTop, [x, screeY(z) - 0.5, z], [x, 50, z], 0.22, 0, { material: poleMat, shadow: true }));
  stilt.visible = false;
  const boulders = [];
  const rB = rng(77);
  for (let n = 0; n < 10; n++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + rB() * 0.7, 0), ledgeMat); m.castShadow = true; scene.add(m); m.visible = false;
    boulders.push({ m, x: -12 + rB() * 24, z0: 3 + rB() * 5, delay: n * 0.28, spin: 2 + rB() * 3 });
  }

  // ---------------- props for the beats ----------------
  // hammer
  const hammer = new THREE.Group(); scene.add(hammer); hammer.visible = false;
  const hmHead = kit.box(hammer, [0.5, 0.5, 1.1], 0x55595f, [0, 1.6, 0]); kit.box(hammer, [0.14, 1.8, 0.14], 0x9a7350, [0, 0, 0]);
  // bugs
  const bugs = [], bugMat = kit.mat(0x1a1a1a);
  for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), bugMat); m.scale.set(1.6, 0.7, 1); m.visible = false; scene.add(m); bugs.push({ m, b: BEAMS[4 + (n % 3)], ph: n * 1.37, side: n % 2 }); }
  // oil drops
  const oilMat = kit.mat(0xe0962f, { unique: true, emissive: 0xc0701a, emissiveIntensity: 0.3, roughness: 0.3 });
  const drops = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), oilMat); m.scale.y = 1.6; m.visible = false; scene.add(m); drops.push({ m, x: -3.1 + (n % 3) * 3.1 + ((n * 0.37) % 0.3), z: 5 + (n % 4) * 0.6, ph: n * 0.19 }); }
  // load-path arrows (x-ray)
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xff3b2a, depthTest: false, transparent: true });
  const arrows = [];
  BEAMS.forEach((b, n) => { for (let k = 0; k < (n < 11 ? 2 : 1); k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 6), arrowMat); c.rotation.x = -Math.PI / 2; c.renderOrder = 6; c.visible = false; scene.add(c); arrows.push({ c, b, k }); } });
  // rain
  const rainN = 1400, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.8, 0.05), new THREE.MeshBasicMaterial({ color: 0xdfeefa, transparent: true, opacity: 0.7 }), rainN);
  rain.visible = false; scene.add(rain);
  const rR = rng(5), drops2 = [];
  while (drops2.length < rainN) {
    const x = -70 + rR() * 140, z = 2 + rR() * 60, y0 = rR() * 110;
    if (z < 12.5 + 0 && Math.abs(x) < 34) { if (rR() < 0.85) continue; }         // dry zone under the overhang
    drops2.push({ x: (z < 12.5 && Math.abs(x) < 34) ? x : x, z: (z < 12.5 && Math.abs(x) < 34) ? 13 + rR() * 1.2 : z, y0, v: 38 + rR() * 10 });
  }
  const dmy = new THREE.Object3D();
  // dimension line for the height
  const dimMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const dimLine = kit.rod(scene, [19.5, 0.2, 8], [19.5, 50, 8], 0.22, 0, { material: dimMat }); dimLine.visible = false;
  const dimTick = kit.box(scene, [2.4, 0.25, 0.25], 0, [19.5, 49.9, 8], { material: dimMat }); dimTick.visible = false;
  // walkers on the walkways (single file)
  const walkers = [];
  for (let n = 0; n < 9; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), n });
  for (let n = 0; n < 3; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), n, bridge: true });
  // visitors on the stairs (S11)
  const visitors = [];
  for (let n = 0; n < 5; n++) visitors.push({ p: kit.person(scene, [0, 0, 0]), n });
  const stairPeople = [];
  for (let n = 0; n < 10; n++) stairPeople.push({ p: kit.person(scene, [0, 0, 0]), s0: n / 10 });

  // Gus
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;

  // ---------------- labels ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const lbl40 = L('40 ROOMS?', [0, 47, 4], 6);
  const lblDeep = L('2–3 m DEEP', [-1.5, 47.6, -1.2], 1.3);
  const counter = textSprite(scene, '27 BEAMS', [0, 44.2, 8], 3.2); counter.visible = false;
  const lblOil = L('TUNG OIL', [0, 48.2, 7.6], 0.5);
  const nope = kit.bubble(scene, 'Nope.', [0, 0, 0], 1.3); nope.visible = false;
  const lblRock = L('INTO THE ROCK', [2, 45.6, 1], 1.7);
  const lblLoad = L('HEAVIEST LOAD', [12.5, 54.4, 7.15], 0.9);
  const lblUmb = L('NATURAL UMBRELLA', [0, 90, 16], 6);
  const lbl50 = L('50+ m', [15, 27, 8], 3.4);
  const lblWide = L('ONE PERSON WIDE', [0, 53.9, 7.2], 1.6);
  const title = L('HANGING TEMPLE', [0, 95, 14], 9);
  const sub = L('Xuankong Si · Shanxi', [0, 84, 14], 4);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.3); nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const backdrop = kit.box(scene, [140, 80, 1], 0x4a3a2e, [0, 15, -4.2]); backdrop.visible = false;
  const xray = k => { backdrop.visible = k > 0.02; cliff.mat.transparent = k > 0; cliff.mat.opacity = 1 - 0.5 * k; cliff.mat.depthWrite = k < 0.5; };
  sun.target.position.set(0, 30, 0);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const superOn = t >= T0(7);

    // S0 label on the empty cliff
    show(lbl40, t, 1.0, T1(0) + 0.1);

    // S1-S4 stilt temple: rises, wobbles, collapses away on the twist
    stilt.visible = t >= T0(1) && t < T0(4) + 0.45;
    if (stilt.visible) {
      const rise = prog(t, T0(1) + 0.1, 1.5, ease.out);
      stiltTop.position.y = -12 - 45 * (1 - rise);
      stiltRods.forEach(r => (r.visible = true));
      const amp = t < T0(2) ? 0.004 : t < T0(3) ? 0.02 : 0.035;
      stilt.rotation.z = Math.sin(t * 5.5) * amp; stilt.rotation.x = Math.sin(t * 4.1 + 1) * amp * 0.6;
      const gone = prog(t, T0(4), 0.4, ease.in); stilt.scale.setScalar(Math.max(0.001, 1 - gone));
    }
    boulders.forEach(b => {
      const k = clamp((t - T0(3) - 0.2 - b.delay) / 2.2); b.m.visible = k > 0 && k < 1 && t < T0(4) + 0.4;
      if (!b.m.visible) return;
      const z = lerp(b.z0, 33, k), y = screeY(z) + 0.6 + Math.abs(Math.sin(k * 9)) * 1.8 * (1 - k);
      b.m.position.set(b.x + Math.sin(k * 4 + b.delay) * 1.5, y, z); b.m.rotation.set(k * b.spin * 6, k * b.spin, 0);
    });

    // beams: S5 centre beam slides into the rock; S6 row A; S7 the rest
    const tBeam = (n) => {
      if (BEAMS[n] === centreBeam) return T0(5) + 0.5;
      if (n < 11) { const i = n < 5 ? n : n - 1; return T0(6) + 0.3 + i * 0.42; }
      return T0(7) + 0.1 + (n - 11) * 0.09;
    };
    const slideDur = n => (BEAMS[n] === centreBeam ? 1.6 : n < 11 ? 0.38 : 0.25);
    let placed = 0, active = null;
    BEAMS.forEach((b, n) => {
      const ta = tBeam(n), k = prog(t, ta, slideDur(n), ease.out);
      b.hole.visible = t >= ta - 0.35 && t < T0(7) + 2 && t >= T0(5);
      b.m.visible = t >= ta; if (b.m.visible) placeBeam(b, k);
      if (k >= 1) placed++;
      if (t >= ta && t < ta + slideDur(n) + 0.15 && n < 11) active = b;
    });
    // hammer hits the end of the beam being driven
    hammer.visible = !!active && t >= T0(5) && t < T0(7);
    if (hammer.visible) { const ph = (t * 6) % 1; hammer.position.set(active.x + 0.9, active.y - 0.6, active.m.position.z + 0.7); hammer.rotation.set(0, 0, 0.9 - Math.sin(ph * Math.PI) * 1.2); }
    xray(t >= T0(5) && t < T0(7) ? prog(t, T0(5), 0.4) * (1 - prog(t, T1(6) - 0.2, 0.3)) : t >= T0(13) && t < T0(14) ? prog(t, T0(13), 0.4) : 0);
    show(lblDeep, t, T0(6) + 1.6, T0(7));
    counter.visible = t >= T0(7) && t < T0(8);
    if (counter.visible) { pop(counter, t, T0(7)); counter.userData.set(placed >= 27 ? '27 BEAMS' : String(Math.max(placed, 1))); }

    // superstructure drops in during S7
    dropOrder.forEach((g, n) => {
      const ta = T0(7) + 1.9 + n * 0.18; g.visible = t >= ta;
      if (g.visible) g.position.y = 22 * (1 - prog(t, ta, 0.55, ease.out));
    });
    stairs.visible = superOn;
    lanterns.forEach((l, n) => { l.visible = superOn && t >= T0(7) + 3.2; l.rotation.z = Math.sin(t * 2.2 + n) * 0.18; l.rotation.x = Math.sin(t * 1.7 + n * 2) * 0.1; });
    lanMat.emissiveIntensity = t >= T0(18) ? 0.2 + 1.4 * prog(t, T0(18), 0.8) * (0.8 + 0.2 * Math.sin(t * 6)) : 0.2;

    // S8-S10 rot, bugs, tung oil
    const rot = prog(t, T0(8) + 0.3, 1.6), oil = prog(t, T0(10) + 0.2, 1.8);
    beamMat.color.copy(beamCol.fresh).lerp(beamCol.rot, rot * (1 - oil)).lerp(beamCol.oil, oil * 0.85);
    beamMat.roughness = 0.88 - 0.6 * oil; beamMat.emissive.setHex(0x6a3a08); beamMat.emissiveIntensity = 0.25 * oil;
    bugs.forEach(bg => {
      const flee = prog(t, T0(10) + 0.5, 1.4, ease.in);
      bg.m.visible = t >= T0(8) + 0.3 && t < T1(10) && flee < 0.98;
      if (!bg.m.visible) return;
      const u = ((t * 0.6 + bg.ph) % 1), z = lerp(7.2, 1.0, u) + flee * 5;
      bg.m.position.set(bg.b.x + (bg.side ? 0.26 : -0.26) + flee * (bg.side ? 2 : -2), bg.b.y - 0.1 + Math.sin(t * 9 + bg.ph) * 0.05 - flee * 2, z);
      bg.m.rotation.y = bg.side ? Math.PI / 2 : -Math.PI / 2;
    });
    drops.forEach(d => {
      const on9 = t >= T0(9) && t < T1(10); d.m.visible = on9;
      if (!on9) return; const u = ((t - T0(9)) * 1.3 + d.ph) % 1;
      d.m.position.set(d.x, 50 - u * 3.2, d.z + 2.2);
    });
    show(lblOil, t, T0(10) + 0.4, T0(11));

    // S11 visitors balk at the top of the stairs; stair traffic otherwise
    visitors.forEach((v, n) => {
      v.p.visible = t >= T0(11) && t < T0(12);
      if (!v.p.visible) return;
      const fwd = prog(t, T0(11), 1.6, ease.out), back = prog(t, T0(11) + 2.4, 1.0);
      const s = 0.93 + 0.07 * fwd - 0.05 * back - n * 0.022;
      const p = stairAt(clamp(s)); if (n === 0) p.x += 2.8 * fwd - 2.2 * back;
      v.p.position.set(p.x, p.y + (n === 0 ? 0 : 0) + Math.abs(Math.sin(t * 7 + n)) * 0.05, 1.3 + (n % 2) * 0.6);
      v.p.rotation.x = n === 0 ? 0.25 * fwd * (1 - back) : 0;
    });
    const lead = visitors[0].p.position;
    nope.position.set(lead.x - 0.3, lead.y + 2.15, lead.z); show(nope, t, T0(11) + 1.6, T0(12));
    stairPeople.forEach((sp, n) => {
      sp.p.visible = superOn && !(t >= T0(11) && t < T0(12));
      const s = (sp.s0 + t * 0.012) % 0.86, p = stairAt(s); sp.p.position.set(p.x, p.y, 1.0 + (n % 2) * 0.7);
    });

    // S12 poles grow; S13 they turn ghostly
    POLES.forEach((p, n) => {
      const k = t < T0(12) ? 0 : prog(t, T0(12) + 0.15 + n * 0.12, 0.7, ease.out);
      kit.growRod(p.m, k); p.ledge.visible = t >= T0(12);
      if (p.ledge.visible) kit.popScale(p.ledge, prog(t, T0(12) + n * 0.12, 0.4, ease.back));
    });
    const ghost = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.3, 0.6) : 0;
    poleMat.transparent = ghost > 0; poleMat.opacity = 1 - 0.75 * ghost;
    arrows.forEach(a => {
      a.c.visible = t >= T0(13) + 0.4 && t < T0(14);
      if (!a.c.visible) return;
      const u = ((t - T0(13)) * 0.6 + a.k / 2 + (a.b.y > 52 ? 0.25 : 0)) % 1, z = lerp(a.b.z1 - 0.4, -2.2, u);
      a.c.position.set(a.b.x, a.b.y + 0.05, z); a.c.scale.setScalar(Math.min(1, prog(t, T0(13) + 0.4, 0.4)));
    });
    arrowMat.opacity = 0.95;
    show(lblRock, t, T0(13) + 0.9, T0(14));

    // Gus: perches on the pole (S14), roof ridge at the end (S20)
    let gOn = false;
    if (t >= T0(14) - 0.1 && t < T0(15)) {
      gOn = true; const k = prog(t, T0(14) - 0.1, 1.3, ease.out);
      gus.position.set(lerp(24, 12.5, k), lerp(60, GUSP.b[1] + 0.02, k), lerp(16, 7.15, k)); gus.rotation.y = -0.85 + (k > 0.98 ? Math.sin(t * 2.5) * 0.3 : 0); gus.userData.flap(t, k < 0.98);
      // the pole barely notices
      GUSP.m.rotation.z = 0;
    } else if (t >= T0(19) + 0.6) {
      gOn = true; const k = prog(t, T0(19) + 0.6, 1.5, ease.out);
      gus.position.set(lerp(30, gusRoof.x, k), lerp(78, gusRoof.y, k), lerp(26, gusRoof.z, k)); gus.rotation.y = -0.9 + (k > 0.98 ? Math.sin(t * 2) * 0.3 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    show(lblLoad, t, T0(14) + 1.6, T0(15));
    nextB.position.set(gusRoof.x - 0.2, gusRoof.y + 1.7, gusRoof.z + 0.4); show(nextB, t, T0(20) + 0.5, 1e9);

    // S16 rain: the overhang keeps the halls dry
    rain.visible = t >= T0(16) && t < T0(17);
    if (rain.visible) {
      drops2.forEach((d, i) => {
        let y = d.y0 - ((t - T0(16)) * d.v) % 110; if (y < 0) y += 110;
        const xz = Math.abs(d.x) < 34 && d.z < 14.5;
        dmy.position.set(d.x, xz ? Math.min(y, 76) : y, d.z); dmy.updateMatrix(); rain.setMatrixAt(i, dmy.matrix);
      });
      rain.instanceMatrix.needsUpdate = true;
    }
    show(lblUmb, t, T0(16) + 1.0, T0(17));

    // S17 height + walkways
    dimLine.visible = t >= T0(17) && t < T0(18);
    if (dimLine.visible) kit.growRod(dimLine, prog(t, T0(17) + 0.2, 1.6, ease.out));
    dimTick.visible = t >= T0(17) + 1.7 && t < T0(18);
    show(lbl50, t, T0(17) + 1.0, T0(17) + 3.9);
    show(lblWide, t, T0(17) + 4.3, T0(18));
    walkers.forEach(w => {
      w.p.visible = t >= T0(17);
      if (!w.p.visible) return;
      if (w.bridge) { const x = -4.4 + ((w.n * 3 + t * 1.1) % 8.8); w.p.position.set(x, 60.3, 4.4); w.p.rotation.y = Math.PI / 2; }
      else { const x = -16 + ((w.n * 3.6 + t * 1.25) % 32); w.p.position.set(x, 50.35 + Math.abs(Math.sin(t * 7 + w.n)) * 0.05, 5.8); w.p.rotation.y = Math.PI / 2; }
    });

    // S18 lanterns + incense
    burner.visible = superOn;
    puffs.forEach((m, n) => {
      m.visible = t >= T0(18) - 0.5;
      if (!m.visible) return; const u = ((t * 0.4) + n / puffs.length) % 1;
      m.position.set(Math.sin(u * 6 + n) * 0.4, 51.1 + u * 4.5, 5.6 + u * 0.8); m.scale.setScalar(0.6 + u * 2.4);
    });
    smokeMat.opacity = 0.55;

    // S19-S20 titles
    show(title, t, T0(19) + 0.5, T0(20)); show(sub, t, T0(19) + 1.0, T0(20));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const g = gusRoof;
  dir.add({ t0: 0, from: { pos: [-62, 3.2, 74], look: [-34, 20, 0] }, to: { pos: [22, 5, 74], look: [4, 30, 0] }, ease: ease.linear, push: 0, drift: 0.12 })                // S0 hook: past trees, cars, hikers
    .add({ t0: T0(1), orbit: { center: [0, 30, 4], radius: 95, radius2: 78, height: 6, height2: 20, a0: 0.75, a1: -0.15, lookY: 6 }, push: 0 })                          // S1 stilts rise
    .add({ t0: T0(2), from: { pos: [16, 48, 30], look: [0, 44, 7] }, to: { pos: [-6, 12, 40], look: [0, 30, 6] }, ease: ease.inOut, push: 0, drift: 0.2 })                 // S2-3 wobble + scree
    .add({ t0: T0(4), from: { pos: [8, 32, 40], look: [0, 40, 0] }, to: { pos: [4, 55, 30], look: [0, 54, 0] }, ease: ease.linear, push: 0 })                              // S4 twist
    .add({ t0: T0(5), from: { pos: [19, 56, 18], look: [0, 49.6, 1] }, to: { pos: [8, 51, 8.5], look: [0, 49.7, 0.5] }, push: 0.05, drift: 0.25 })                                   // S5 x-ray, one beam
    .add({ t0: T0(6), from: { pos: [-20, 56, 15], look: [-4, 49.5, 1] }, to: { pos: [15, 54, 13], look: [3, 49.5, 1] }, push: 0.08, drift: 0.3 })                        // S6 holes + beams
    .add({ t0: T0(7), orbit: { center: [0, 52, 2], radius: 46, radius2: 38, height: 4, height2: 10, a0: -0.85, a1: 0.55, lookY: 3 }, push: 0 })                           // S7 27 beams + halls drop
    .add({ t0: T0(8), from: { pos: [8, 46.2, 14.5], look: [0, 49.6, 6] }, to: { pos: [-5.5, 47.6, 10.8], look: [0, 49.7, 6.2] }, push: 0.06, drift: 0.3 })                // S8-10 rot, oil
    .add({ t0: T0(11), from: { pos: [-40, 58, 17], look: [-20, 50.5, 1.5] }, to: { pos: [-27, 52.5, 9], look: [-17, 50, 2] }, push: 0.05, drift: 0.3 })                               // S11 visitors
    .add({ t0: T0(12), from: { pos: [12, 34, 22], look: [0, 46, 4] }, to: { pos: [-8, 37, 19], look: [0, 47, 4] }, push: 0.05 })                                         // S12 poles grow
    .add({ t0: T0(13), from: { pos: [28, 46, 18], look: [0, 50, 0] }, to: { pos: [20, 50, 12], look: [-2, 52, -0.5] }, push: 0.05 })                                       // S13 load into rock
    .add({ t0: T0(14), from: { pos: [24, 56, 20], look: [12.5, 51.5, 7] }, to: { pos: [16.5, 53, 12.5], look: [12.5, 52.2, 7.1] }, push: 0.03, drift: 0.25 })              // S14 Gus
    .add({ t0: T0(15), from: { pos: [30, 40, 58], look: [0, 60, 2] }, to: { pos: [55, 34, 95], look: [0, 68, 4] }, push: 0, drift: 0.25 })                                  // S15-16 overhang + rain
    .add({ t0: T0(17), from: { pos: [30, 4, 36], look: [16, 22, 6] }, to: { pos: [24, 55, 24], look: [-2, 52, 4] }, ease: ease.inOut, push: 0, drift: 0.15 })             // S17 height + walkways
    .add({ t0: T0(18), from: { pos: [-22, 55, 15], look: [-10, 53, 3] }, to: { pos: [16, 56, 14], look: [6, 53.5, 3] }, push: 0, drift: 0.08 })                           // S18 lanterns
    .add({ t0: T0(19), from: { pos: [75, 30, 140], look: [0, 60, 0] }, to: { pos: [34, 58, 76], look: [0, 70, 0] }, ease: ease.inOut, push: 0, drift: 0.12 })              // S19 hero
    .add({ t0: T0(20), from: { pos: [-8, 62, 24], look: [g.x - 2, g.y - 1.5, g.z] }, to: { pos: [17, 69.6, 9.5], look: [g.x, g.y + 0.8, g.z] }, ease: ease.linear, push: 0, drift: 0.3 });       // S20 Gus on the roof

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  const atAll = re => W.filter(w => re.test(w.w)).map(w => w.s);
  dir.punch([T0(2), T0(4), T0(9), at(/^27/), ...atAll(/^40/), at(/^50/), at(/1,?500|^1$/), at(/heaviest/i), T0(15), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(1) + 0.1, T0(6) + 1.6, T0(7), T0(10) + 0.4, T0(11) + 1.6, T0(13) + 0.9, T0(14) + 1.6, T0(16) + 1.0, T0(17) + 1.0, T0(17) + 4.3, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 10; i++) sfx.push({ t: T0(6) + 0.3 + i * 0.42 + 0.3, type: 'thud' });
  sfx.push({ t: T0(7) + 1.9 + 0.55, type: 'thud' }, { t: T0(14) + 1.25, type: 'ding' }, { t: T0(4), type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: line of sight from each shot's endpoints to its look target (temple fully built)
  dropOrder.forEach(p => (p.visible = true)); BEAMS.forEach(b => { b.m.visible = true; placeBeam(b, 1); }); scene.updateMatrixWorld(true);
  const occ = []; [...dropOrder].forEach(o => o.traverse(x => x.isMesh && occ.push(x))); occ.push(cliff.mesh);
  dir.shots.forEach((s, i) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 1.0)) console.error(`shot ${i} blocked: ${e.pos}`); });
  dropOrder.forEach(p => (p.visible = false)); BEAMS.forEach(b => (b.m.visible = false));

  console.error(`hanging-temple: ${BEAMS.length} beams, ${POLES.length} poles`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
