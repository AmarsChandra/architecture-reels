// Sea Organ (Zadar) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, setRod, unitRod, inst } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 1) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);

  // ---------------- dimensions ----------------
  const TOP = 3.0;                       // promenade level (m above sea)
  const NST = 8, SD = 1.4, SH = 0.5;     // steps: count, tread depth, riser height
  const X0 = -35, X1 = 35;               // the 70 m stepped stretch
  const stepTop = k => TOP - SH * (k + 1);
  const GX = g => -30 + g * 10;          // centre of pipe group g (7 groups, 10 m flights)
  const GCOL = [0xff6b6b, 0xffa94d, 0xffd43b, 0x69db7c, 0x4dabf7, 0x9775fa, 0xf783ac];

  // ---------------- sea: animated low-poly waves ----------------
  kit.water(scene, [3000, 3000], [0, -0.35, 0]);
  const waveGeo = new THREE.PlaneGeometry(260, 115, 130, 58); waveGeo.rotateX(-Math.PI / 2);
  const waveMat = new THREE.MeshStandardMaterial({ color: 0x5aa9cf, roughness: 0.32, metalness: 0.1, flatShading: true, transparent: true, opacity: 1 });
  const waves = new THREE.Mesh(waveGeo, waveMat); waves.position.set(0, 0, 56.5); waves.receiveShadow = true; scene.add(waves);
  const wpos = waveGeo.attributes.position, wbase = Float32Array.from(wpos.array);
  let rough = 1, swell = null;                       // swell: {t0, amp} travelling bump toward shore
  const seaH = (x, z, t) => {
    const a = rough;
    let h = a * (0.22 * Math.sin(0.32 * z + 1.9 * t + 0.07 * x) + 0.13 * Math.sin(0.55 * x + 0.42 * z + 2.6 * t) + 0.08 * Math.sin(1.25 * x - 0.8 * z + 3.3 * t) + 0.06 * Math.sin(-0.9 * x + 1.4 * z + 4.1 * t));
    if (swell) { const front = 30 - (t - swell.t0) * 9; const d = z - front; h += swell.amp * Math.exp(-d * d / 10) * (t > swell.t0 ? 1 : 0); }
    return h;
  };
  on(t => {
    for (let i = 0; i < wpos.count; i++) {
      const x = wbase[i * 3], z = wbase[i * 3 + 2] + 56.5;
      wpos.array[i * 3 + 1] = seaH(x, z, t) * clamp((z + 1) / 3);
    }
    wpos.needsUpdate = true; waveGeo.computeVertexNormals();
  });

  // ---------------- land, promenade, old town ----------------
  const stoneC = 0xd8d0bf;
  kit.box(scene, [600, TOP + 3, 60], stoneC, [0, -3, -30]);                       // promenade slab (z -60..0)
  kit.box(scene, [600, TOP + 3.05, 2.2], 0xcbc2af, [0, -3, -1.1]);                 // kerb band
  kit.plane(scene, [600, 400], P.ground, [0, TOP - 0.02, -250]);
  kit.box(scene, [600, 0.06, 7], 0x5d6166, [0, TOP, -38]);                        // road
  for (let x = -290; x < 300; x += 6) kit.box(scene, [3, 0.07, 0.25], 0xf4f1ea, [x, TOP, -38]);
  const rT = rng(9);
  for (let x = -150; x <= 150; x += 9) kit.tree(scene, [x + rT() * 2, TOP, -31 - rT() * 2], 1.3 + rT() * 0.5);
  // lamp posts + bollards along the edge
  const lampMat = kit.mat(0x3f4650);
  const nearLamps = [];
  for (let x = -140; x <= 140; x += 8) {
    const lp = [kit.box(scene, [0.22, 4.2, 0.22], 0, [x, TOP, -5.5], { material: lampMat }), kit.box(scene, [1.1, 0.2, 0.35], 0, [x + 0.35, TOP + 4.1, -5.5], { material: lampMat })];
    if (Math.abs(x - 4) < 9) nearLamps.push(...lp);              // the last shot's camera flies through this spot
  }
  on(t => nearLamps.forEach(m => (m.visible = t < T0(17))));
  for (let x = -141; x <= 141; x += 4) kit.box(scene, [0.45, 0.7, 0.45], 0x6b717a, [x, TOP, -2.6]);
  // old town: cream blocks with terracotta roofs and window rows
  const town = new THREE.Group(); scene.add(town);
  const rB = rng(31), creams = [0xf1e4c8, 0xe9d6b4, 0xf4ecdc, 0xe2cba6, 0xefdcc0];
  const winMat = kit.mat(0x4c5866), roofMat = kit.mat(0xc8643c);
  for (let x = -160; x < 160; x += 11) for (let z = -48; z > -120; z -= 13) {
    if (rB() > 0.86) continue;
    const w = 8 + rB() * 3, d = 9 + rB() * 3, h = 8 + rB() * 10;
    kit.box(town, [w, h, d], creams[Math.floor(rB() * 5)], [x, TOP, z]);
    kit.box(town, [w + 0.6, 0.8, d + 0.6], 0, [x, TOP + h, z], { material: roofMat });
    if (z === -48) for (let f = 2.6; f < h - 1; f += 3) kit.box(town, [w * 0.8, 0.9, 0.1], 0, [x, TOP + f, z + d / 2 + 0.02], { material: winMat });
  }
  // a bell tower for context
  kit.box(town, [6, 38, 6], 0xeee2c8, [-62, TOP, -58]);
  kit.box(town, [6.6, 1, 6.6], 0xd8c8a8, [-62, TOP + 38, -58]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 8, 4), kit.mat(0xc8643c)); spire.position.set(-62, TOP + 43, -58); spire.rotation.y = Math.PI / 4; town.add(spire);

  // cars on the road
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ g: kit.car(scene, [0, TOP, 0], P.cars[n % P.cars.length]), x0: n * 41, v: n % 2 ? 9 : -8, z: n % 2 ? -39.6 : -36.4 });
  on(t => cars.forEach(c => { const x = -280 + (((c.x0 + c.v * t) % 560) + 560) % 560; c.g.position.set(x, TOP, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  // boats
  const boats = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 1.3, 2.4], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.5, 0]);
    if (n % 2) { kit.rod(g, [0, 0.6, 0], [0, 9, 0], 0.1, 0x8a8f96); const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V3(0.2, 1.2, 0), V3(0.2, 8.6, 0), V3(3.6, 1.2, 0)]), kit.mat(0xfafafa)); sail.material.side = THREE.DoubleSide; sail.geometry.computeVertexNormals(); g.add(sail); }
    else kit.box(g, [2.6, 1.4, 2], 0xf4f1ea, [-0.8, 0.7, 0]);
    boats.push({ g, z: 26 + n * 9, v: [5, -4, 6, -5, 4, -6, 5, -3, 4][n], x0: n * 67 });
  }
  on(t => boats.forEach(b => { const x = -260 + (((b.x0 + b.v * t) % 520) + 520) % 520; b.g.position.set(x, seaH(x, b.z, t) * 0.8, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.z = Math.sin(t * 1.7 + b.z) * 0.06; }));

  // two boats that cross behind Gus in the last shot
  const finBoats = [[12, -4, 3.5, 0xe86a5c], [18, 13, -3.0, 0x4f8fd6]].map(([z, x0, v, c]) => {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    kit.box(g, [6, 1.2, 2.2], c, [0, -0.5, 0]); kit.rod(g, [0, 0.6, 0], [0, 7.5, 0], 0.09, 0x8a8f96);
    const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V3(0.2, 1.1, 0), V3(0.2, 7.2, 0), V3(3.0, 1.1, 0)]), kit.mat(0xfafafa)); sail.material.side = THREE.DoubleSide; sail.geometry.computeVertexNormals(); g.add(sail);
    return { g, z, x0, v };
  });
  on(t => finBoats.forEach(b => { b.g.visible = t >= T0(17); const x = b.x0 + b.v * (t - T0(17)); b.g.position.set(x, seaH(x, b.z, t) * 0.8, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.z = Math.sin(t * 2.1 + b.z) * 0.08; }));

  // ---------------- the old concrete wall (3 parts: the middle one gets knocked out) ----------------
  const wallMat = kit.mat(0xbfbbb3, { unique: true });
  const jointMat = kit.mat(0x8f8b84);
  const wallL = new THREE.Group(), wallM = new THREE.Group(), wallR = new THREE.Group(); scene.add(wallL, wallM, wallR);
  const mkWall = (g, xa, xb) => {
    kit.box(g, [xb - xa, TOP + 4, 1.2], 0, [(xa + xb) / 2, -4, 0.6], { material: wallMat });
    for (let x = xa + 1.5; x < xb; x += 3) kit.box(g, [0.25, TOP + 3.4, 0.08], 0, [x, -3.4, 1.22], { material: jointMat });
    for (let x = xa + 3; x < xb; x += 7) kit.box(g, [0.5, 0.9, 0.1], 0x7e8a86, [x, 0.4, 1.24]);   // drain stains
  };
  mkWall(wallL, -260, X0); mkWall(wallM, X0, X1); mkWall(wallR, X1, 260);

  // ---------------- benches (naive version) ----------------
  const benches = [];
  for (let x = -40; x <= 40; x += 4.5) {
    const g = new THREE.Group(); g.position.set(x, TOP, -1.6); scene.add(g);
    kit.box(g, [2.2, 0.12, 0.6], 0x9a6b45, [0, 0.45, 0]); kit.box(g, [2.2, 0.5, 0.1], 0x9a6b45, [0, 0.6, -0.3]);
    kit.box(g, [0.12, 0.45, 0.5], 0x3f4650, [-0.9, 0, 0]); kit.box(g, [0.12, 0.45, 0.5], 0x3f4650, [0.9, 0, 0]);
    g.rotation.y = Math.PI; benches.push(g); g.visible = false;
  }

  // ---------------- the marble steps ----------------
  const marble = kit.mat(0xfdfcf8, { unique: true, roughness: 0.5, transparent: true });
  const stepsG = new THREE.Group(); scene.add(stepsG);
  const steps = [];
  for (let k = 0; k < NST; k++) {
    const top = stepTop(k), h = top + 3.5;
    const m = kit.box(stepsG, [X1 - X0, h, SD], 0, [0, -3.5, k * SD + SD / 2], { material: marble });
    steps.push(m); m.userData.y0 = m.position.y;
  }
  const grooveMat = kit.mat(0xcfc8ba, { unique: true, transparent: true });
  const grooves = [];
  for (let g = 1; g < 7; g++) for (let k = 0; k < NST; k++) grooves.push(kit.box(stepsG, [0.12, 0.04, SD], 0, [X0 + g * 10, stepTop(k), k * SD + SD / 2], { material: grooveMat }));
  // whistle slots on the top step + the pipes underneath
  const slots = [], pipes = [];
  const slotMat = kit.mat(0x22262b, { unique: true });
  const pipeMats = GCOL.map(c => kit.mat(0xdfe7ee, { unique: true, metalness: 0.2, roughness: 0.4, emissive: c, emissiveIntensity: 0 }));
  for (let g = 0; g < 7; g++) for (let j = 0; j < 5; j++) {
    const x = GX(g) + (j - 2) * 1.6;
    const s = kit.box(stepsG, [0.7, 0.05, 0.22], 0, [x, stepTop(0), 0.35], { material: slotMat });
    const top = V3(x, stepTop(0) - 0.15, 0.45);
    const len = 4.2 + j * 1.25 + (g % 2) * 0.5;                    // every pipe a different length
    const dir = V3(0, -0.36, 1).normalize();
    const bot = top.clone().addScaledVector(dir, len);
    const p = unitRod(scene, 0.24, pipeMats[g], 10); setRod(p, top, bot); p.visible = false;
    slots.push({ x, g, j, pos: V3(x, stepTop(0) + 0.05, 0.35), top, bot, len });
    pipes.push(p);
  }
  const chamber = kit.box(scene, [X1 - X0 - 0.4, 1.6, 2.4], 0x3a4a5a, [0, stepTop(0) - 1.9, 1.3], { unique: true, transparent: true, opacity: 0.45, emissive: 0x1f4f7a, emissiveIntensity: 0.6 });
  chamber.visible = false;
  // S6: a ghostly organ facade glimpsed under the steps ("you hide an instrument")
  const ghostMat = kit.mat(0xffd27a, { unique: true, metalness: 0.5, roughness: 0.3, emissive: 0xffb43a, emissiveIntensity: 0.7 });
  const ghost = [];
  for (let n = 0; n < 44; n++) {
    const x = -26 + n * 0.75, h = 1.4 + 1.6 * Math.abs(Math.sin(n * 0.42)) + (n % 2) * 0.3;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1, 10), ghostMat); m.geometry.translate(0, 0.5, 0);
    m.position.set(x, -1.2, 2.2 + (n % 2) * 0.5); m.userData.h = h; m.visible = false; scene.add(m); ghost.push(m);
  }

  // ---------------- people ----------------
  const rP = rng(77);
  const walkers = [];
  for (let n = 0; n < 46; n++) walkers.push({ p: kit.person(scene, [0, TOP, 0]), x0: rP() * 300, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.6), z: -6.5 - rP() * 9 });
  on(t => walkers.forEach((w, n) => { const x = -150 + (((w.x0 + w.v * t) % 300) + 300) % 300; w.p.position.set(x, TOP + Math.abs(Math.sin(t * 7 + n)) * 0.06, w.z); }));
  // sitters on the steps (seated = body sunk into the step, knees implied)
  const sitters = [];
  for (let n = 0; n < 220; n++) {
    const k = Math.floor(rP() * 4.2), x = X0 + 1 + rP() * (X1 - X0 - 2);
    if (k <= 1 && Math.abs(x - 4) < 4.5) continue;                // keep Gus's final spot clear
    if (k <= 1 && Math.abs(x) < 4) continue;                       // keep Gus's gag slot clear
    const p = kit.person(scene, [x, stepTop(k) - 0.45, k * SD + 0.5], 1);
    p.visible = false; sitters.push({ p, x, k, base: V3(x, stepTop(k) - 0.45, k * SD + 0.5), seed: rP() });
  }
  const edgeSitter = kit.person(scene, [2.6, TOP - 0.45, 0.5], 1); edgeSitter.visible = false;

  // ---------------- music notes + pressure rings ----------------
  const noteG = new THREE.SphereGeometry(0.22, 10, 8), stemG = new THREE.BoxGeometry(0.05, 0.62, 0.05), flagG = new THREE.BoxGeometry(0.24, 0.08, 0.05);
  const noteMats = [...GCOL, 0xffffff, 0xff3b30, 0x333333].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.5 }));
  const NN = 120, notes = [];
  for (let n = 0; n < NN; n++) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(noteG, noteMats[0]); head.scale.set(1.25, 0.9, 0.9); head.rotation.z = 0.4;
    const stem = new THREE.Mesh(stemG, noteMats[0]); stem.position.set(0.2, 0.31, 0);
    const flag = new THREE.Mesh(flagG, noteMats[0]); flag.position.set(0.3, 0.58, 0); flag.rotation.z = -0.5;
    g.add(head, stem, flag); scene.add(g); g.visible = false;
    notes.push({ g, parts: [head, stem, flag], slot: (n * 13) % 35, per: 1.9 + ((n * 37) % 17) / 10, ph: ((n * 53) % 29) / 10, th: ((n * 71) % 100) / 100 });
  }
  const ringG = new THREE.TorusGeometry(1, 0.05, 6, 28); ringG.rotateX(Math.PI / 2);
  const rings = slots.map((s, n) => { const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false })); m.visible = false; scene.add(m); return { m, per: 1.5 + (n % 5) * 0.23, ph: (n * 0.37) % 1.5 }; });
  // E(t, slotIndex): emission strength 0..2 ; noteMode(t): colour scheme
  const E = (t, si) => {
    const g = slots[si].g;
    if (inS(t, 8)) return t > T0(8) + 2.2 && g >= 5 ? 1 : 0;
    if (inS(t, 14)) return Math.abs(slots[si].x) < 3 ? (t > gusBlastT() ? 1.6 : 0) : 0.35;
    if (inS(t, 15)) return 0;
    if (t >= T0(17) && Math.abs(slots[si].x - 4) < 4.2) return 0;
    if (t >= T0(17)) return 1.6;
    if (t >= T0(9)) return inS(t, 13) ? 0.7 + 1.1 * prog(t, T0(13), D(13)) : inS(t, 10) ? 1.4 : 1;
    return 0;
  };
  const noteMode = t => (inS(t, 10) ? 'clash' : t >= T0(11) ? 'group' : 'warm');

  // ---------------- cross-section props (S8) ----------------
  const waterIn = [], airArrows = [];
  const waterMat = kit.mat(0x2f8fd0, { unique: true, emissive: 0x1a5f9a, emissiveIntensity: 0.4 });
  const arrowMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  slots.forEach((s, i) => {
    if (s.g < 5) return;
    const w = unitRod(scene, 0.2, waterMat, 10); w.visible = false; waterIn.push({ w, s });
    for (let a = 0; a < 3; a++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 8), arrowMat); c.visible = false; scene.add(c); airArrows.push({ c, s, a }); }
  });

  // ---------------- the light circle next door ----------------
  const CX = 58, CZ = -11;
  const tilePos = [];
  for (let r = 1.4, ring = 0; r <= 10.6; r += 1.02, ring++) { const n = Math.round(r * 5.0); for (let q = 0; q < n; q++) tilePos.push([r, (q + 0.5 * (ring % 2)) / n * Math.PI * 2]); }
  const tiles = inst(scene, new THREE.BoxGeometry(0.82, 0.08, 0.82), new THREE.MeshBasicMaterial({ color: 0xffffff }), tilePos.length, false);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Color();
  tilePos.forEach(([r, a], i) => { _q.setFromAxisAngle(V3(0, 1, 0), -a); _m4.compose(V3(CX + Math.cos(a) * r, TOP + 0.02, CZ + Math.sin(a) * r), _q, V3(1, 1, 1)); tiles.setMatrixAt(i, _m4); tiles.setColorAt(i, _c.set(0x3d5a73)); });
  const circleRim = new THREE.Mesh(new THREE.TorusGeometry(11.1, 0.12, 6, 64), kit.mat(0x9aa3ab)); circleRim.rotation.x = Math.PI / 2; circleRim.position.set(CX, TOP + 0.05, CZ); scene.add(circleRim);
  console.error(`sea-organ: ${tilePos.length} light tiles, ${sitters.length} sitters`);

  // ---------------- Gus ----------------
  const GS = 0.72, gus = kit.pigeon(scene, GS); gus.visible = false;
  const GUS_END = V3(4, TOP, -0.45);
  const gusBlastT = () => T0(14) + 2.3;

  // ---------------- overlays ----------------
  const L = {
    m70: kit.label(scene, '≈ 70 m', [0, 0, 0], 3),
    p35: kit.label(scene, '35 PIPES', [0, 0, 0], 3),
    g75: kit.label(scene, '7 GROUPS × 5', [0, 0, 0], 3),
    nopow: kit.label(scene, 'NO POWER', [0, 0, 0], 3),
    p300: kit.label(scene, '300 SOLAR GLASS PANELS', [0, 0, 0], 3),
    title: kit.label(scene, 'SEA ORGAN', [0, 0, 0], 3),
    sub: kit.label(scene, 'Zadar, Croatia', [0, 0, 0], 3, { weight: 700 }),
  };
  const B = { reach: kit.bubble(scene, "Can't reach!", [0, 0, 0], 3), ouch: kit.bubble(scene, 'Ouch!', [0, 0, 0], 3), ha: kit.bubble(scene, 'Ha!', [0, 0, 0], 3), bye: kit.bubble(scene, 'Boring…', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  // dimension rod for the 70 m beat
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const dimRod = kit.rod(scene, [X0, TOP + 1.2, -0.8], [X1, TOP + 1.2, -0.8], 0.12, 0, { material: dimMat });
  const dimEnds = [X0, X1].map(x => kit.box(scene, [0.25, 1.6, 0.25], 0, [x, TOP + 0.4, -0.8], { material: dimMat }));

  // ---------------- night look ----------------
  const nightCanvas = document.createElement('canvas'); nightCanvas.width = 2; nightCanvas.height = 256;
  let nightTex = null, nightOn = false;
  const setNight = k => {          // k 0..1 on top of the day look
    if (k <= 0.001) { if (nightOn) { nightOn = false; scene.background = new THREE.Texture(); setGolden(0.37); setGolden(0); } return; }
    nightOn = true;
    const top = new THREE.Color('#cfe4f6').lerp(new THREE.Color('#14213d'), k), hor = new THREE.Color('#f2f6f9').lerp(new THREE.Color('#e08a5a'), Math.min(1, k * 1.6)).lerp(new THREE.Color('#2b3a63'), Math.max(0, k * 1.6 - 0.6));
    const g = nightCanvas.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(0.55, '#' + hor.getHexString()); gr.addColorStop(1, '#' + hor.getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
    if (!nightTex || scene.background !== nightTex) { nightTex = new THREE.CanvasTexture(nightCanvas); nightTex.colorSpace = THREE.SRGBColorSpace; scene.background = nightTex; }
    nightTex.needsUpdate = true;
    scene.fog.color.copy(hor); sun.intensity = 2.6 * (1 - 0.8 * k); hemi.intensity = 1.5 * (1 - 0.6 * k);
  };

  // ---------------- helpers ----------------
  const pk = (t, t0, d = 0.4) => (t < t0 ? 0 : prog(t, t0, d, ease.back));
  const shownL = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  // bubble pinned near a world point but kept out of the caption band (42-58% of height)
  const bubbleAt = (o, t, a, b, wp, cam, frac = 0.07) => {
    if (!(t >= a && t < b)) { o.visible = false; return; }
    let [x, y] = toScreen(wp, cam); x = clamp(x, -0.8, 0.55);
    if (y > -0.2 - 2 * frac && y < 0.22) y = y > 0 ? 0.22 : -0.22 - 2 * frac;
    y = clamp(y, -0.92, 0.9 - 2 * frac);
    // bubble sprite center is (0.25, 0): screenPlace puts sprite position at (x,y)
    screenPlace(o, cam, x, y, frac, pk(t, a));
  };

  // ---------------- timeline (world) ----------------
  const gusPath = t => {      // S14: struts along the top step, gets launched by the blast
    const tb = gusBlastT(), x = lerp(-3.2, 0, clamp((t - T0(14)) / (tb - T0(14))));
    const a = Math.max(0, t - tb), up = t > tb ? 4.2 * (1 - Math.exp(-a * 3)) + 0.35 * Math.sin(a * 5) * Math.min(1, a) : 0;
    return V3(x + a * 0.8, stepTop(0) + Math.max(0, up), 0.6 - Math.min(0.6, a * 0.3));
  };
  on(t => {
    // sky / light
    const nightK = inS(t, 13) ? Math.sin(clamp((t - T0(13)) / D(13)) * Math.PI) * 0.95 : inS(t, 15) ? 0.85 : 0;
    if (nightK > 0) setNight(nightK); else { setNight(0); setGolden(prog(t, T0(16) - 0.3, 1.6)); sun.intensity = 2.6; }
    sun.target.position.set(0, 0, 0); sun.position.set(sun.position.x, sun.position.y, 140);

    // sea state
    rough = 1 + (t >= T0(17) ? 1.0 : 0) + (inS(t, 13) ? 1.3 * prog(t, T0(13), D(13) * 0.8) : 0) + (t >= T0(16) ? 0.3 : 0);
    swell = inS(t, 8) ? { t0: T0(8) + 0.2, amp: 0.9 } : inS(t, 14) ? { t0: gusBlastT() - 2.6, amp: 1.0 } : inS(t, 9) ? { t0: T0(9) - 1.5, amp: 0.6 } : null;

    // wall vs steps
    const knock = prog(t, T0(3) + 0.3, 1.0, ease.in);
    wallM.visible = t < T0(3) + 1.4; wallM.position.y = -7 * knock;
    const stepsOn = t >= T0(3) + 0.9;
    stepsG.visible = stepsOn;
    steps.forEach((m, k) => { const kk = prog(t, T0(3) + 1.1 + k * 0.22, 0.7, ease.out); m.position.y = m.userData.y0 - 4.5 * (1 - kk); m.visible = kk > 0.001; });
    grooves.forEach(m => (m.visible = t > T0(3) + 3.0));
    // x-ray: S6-S8 and S11 (pipes coloured)
    const xr = inS(t, 6, 8) ? prog(t, T0(6) + 0.4, 0.6) : inS(t, 11) ? prog(t, T0(11), 0.4) * (1 - prog(t, T1(11) - 0.3, 0.3)) : 0;
    marble.opacity = 1 - 0.6 * xr; marble.depthWrite = xr < 0.5; grooveMat.opacity = 1 - xr;
    waveMat.opacity = 1 - 0.5 * xr; waveMat.depthWrite = xr < 0.3;
    ghost.forEach((m, n) => { const k = inS(t, 6) ? prog(t, T0(6) + 0.5 + n * 0.03, 0.6, ease.out) * (1 - prog(t, T1(6) - 0.2, 0.3)) : 0; m.visible = k > 0.01; m.scale.y = Math.max(0.01, k * m.userData.h * (1 + 0.06 * Math.sin(t * 6 + n))); });
    ghostMat.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 5);
    chamber.visible = xr > 0.05; chamber.material.opacity = 0.75 * xr;
    const pipeGrow = inS(t, 7) ? prog(t, T0(7) + 0.3, D(7) - 0.8, ease.out) : 1;
    pipes.forEach((p, i) => {
      p.visible = xr > 0.05 && t >= T0(7);
      if (inS(t, 7)) { const kk = clamp(pipeGrow * 1.6 - (i / 35) * 0.6); p.visible = kk > 0.01; const s = slots[i]; setRod(p, s.top, s.top.clone().lerp(s.bot, Math.max(0.01, kk))); }
      else setRod(p, slots[i].top, slots[i].bot);
    });
    pipeMats.forEach((m, g) => (m.emissiveIntensity = t >= T0(11) ? 0.9 * prog(t, T0(11) + 0.3 + g * 0.25, 0.4) : 0));

    // benches + walkers
    benches.forEach((b, n) => { const a = T0(1) + 0.3 + n * 0.09; b.visible = t >= a && t < T0(3) + 0.8; if (b.visible) kit.popScale(b, prog(t, a, 0.35, ease.back)); });
    edgeSitter.visible = inS(t, 2);
    const dimK = inS(t, 4) ? prog(t, wt(/seventy|70/i, 4, 1.5) - 0.3, 0.8, ease.out) : 0;
    kit.growRod(dimRod, dimK); dimEnds.forEach(m => (m.visible = dimK > 0.01));

    // sitters: fill in S4, leave in S5, back from S9
    sitters.forEach((s, n) => {
      const fillT = T0(4) + 0.4 + ((s.x - X0) / 70) * (D(4) * 0.7) + s.seed * 0.3;
      const stays = s.seed > 0.55;                                  // some people stay put even before the music
      let vis = t >= fillT && t < T0(6) || t >= T0(9) + s.seed * 0.8;
      if (inS(t, 6, 8)) vis = false;
      if (inS(t, 15)) vis = s.seed < 0.5;
      s.p.visible = vis;
      if (!vis) return;
      const p = s.base.clone();
      if (inS(t, 4)) p.y += 3 * (1 - prog(t, fillT, 0.35, ease.out));
      if (inS(t, 5) && !stays) { const lv = prog(t, T0(5) + 0.8 + s.seed * 1.0, 1.0); p.z -= lv * (s.k * SD + 4); p.y = lerp(p.y, TOP, Math.min(1, lv * 2)); }
      if (inS(t, 10)) { p.x += Math.sin(t * 40 + n) * 0.06; s.p.rotation.z = Math.sin(t * 9 + n) * 0.25; } else s.p.rotation.z = 0;
      if (t >= T0(9) && !inS(t, 10)) { p.y += Math.max(0, Math.sin(t * 3 + s.seed * 9)) * 0.12; s.p.rotation.z = Math.sin(t * 2.4 + s.seed * 7) * 0.14; }
      s.p.position.copy(p);
    });

    // notes
    const mode = noteMode(t);
    notes.forEach((nt, n) => {
      const age = ((t + nt.ph) % nt.per), born = t - age, life = 1.9;
      const e = E(born, nt.slot);
      const visN = age < life && e > nt.th * 1.0 && E(t, nt.slot) > 0;
      nt.g.visible = visN; if (!visN) return;
      const s = slots[nt.slot], big = 0.8 + 0.5 * Math.min(2, e);
      const sway = Math.sin(age * 3 + n) * 0.5;
      nt.g.position.set(s.x + sway, s.pos.y + 0.4 + age * 2.1 * big, s.pos.z - age * 0.5);
      const sc = Math.min(1, age / 0.25) * (1 - Math.max(0, (age - life + 0.4) / 0.4)) * big;
      nt.g.scale.setScalar(Math.max(0.001, sc));
      nt.g.rotation.z = mode === 'clash' ? Math.sin(t * 13 + n) * 0.9 : Math.sin(age * 2 + n) * 0.25;
      const mi = mode === 'clash' ? (n % 3 ? 8 : 9) : mode === 'group' ? s.g : (n % 2 ? 7 : 2);
      nt.parts.forEach(p => (p.material = noteMats[mi]));
    });
    rings.forEach((r, i) => {
      const e = E(t, i), age = (t + r.ph) % r.per, k = age / r.per;
      r.m.visible = e > 0.3 && !inS(t, 10) || (inS(t, 10) && e > 0 && i % 2 === 0);
      if (!r.m.visible) return;
      const s = slots[i]; r.m.position.set(s.x, s.pos.y + 0.15 + k * 1.6, s.pos.z);
      r.m.scale.setScalar(0.25 + k * 1.3 * Math.min(1.6, e)); r.m.material.opacity = 0.85 * (1 - k);
      r.m.material.color.setHex(inS(t, 10) ? 0xff5a4a : t >= T0(11) ? GCOL[s.g] : 0xffffff);
    });

    // S8 cross-section: water climbs the pipes, air arrows race up and out
    const cs = inS(t, 8);
    waterIn.forEach(({ w, s }, i) => {
      w.visible = cs; if (!cs) return;
      const ph = clamp((t - T0(8) - 0.9) / 2.6), lvl = 0.06 + 0.5 * Math.sin(Math.min(1, ph) * Math.PI * 0.5 + (ph > 0.9 ? 0 : 0)) * (1 - 0.3 * prog(t, T0(8) + 3.6, 0.6));
      setRod(w, s.bot, s.bot.clone().lerp(s.top, Math.max(0.03, lvl)));
    });
    airArrows.forEach(({ c, s, a }) => {
      const k = ((t - T0(8) - 1.4) * 0.9 + a / 3) % 1;
      c.visible = cs && t > T0(8) + 1.4; if (!c.visible) return;
      const from = s.bot.clone().lerp(s.top, 0.5), p = from.lerp(s.top, k);
      c.position.copy(p); c.quaternion.setFromUnitVectors(V3(0, 1, 0), s.top.clone().sub(s.bot).normalize());
      c.scale.setScalar(Math.sin(k * Math.PI) + 0.2);
    });

    // light circle
    const glow = inS(t, 15) ? prog(t, T0(15) + 0.8, 1.5) : inS(t, 13) ? clamp((Math.sin(clamp((t - T0(13)) / D(13)) * Math.PI) - 0.5) * 2) : 0;
    tilePos.forEach(([r, a], i) => {
      if (glow <= 0) { tiles.setColorAt(i, _c.set(0x3d5a73)); return; }
      const h = (a / (Math.PI * 2) + r * 0.04 - t * 0.25) % 1;
      _c.setHSL((h + 1) % 1, 0.9, 0.55); _c.lerp(new THREE.Color(0x3d5a73), 1 - glow); tiles.setColorAt(i, _c);
    });
    tiles.instanceColor.needsUpdate = true;

    // Gus
    let gOn = false;
    if (inS(t, 14)) {
      gOn = true; const p = gusPath(t); gus.position.copy(p);
      const air = t > gusBlastT();
      gus.rotation.set(air ? 0.15 : 0, -0.25, air ? Math.sin(t * 6) * 0.08 : 0); gus.userData.flap(t, air);
      if (!air) gus.position.y += Math.abs(Math.sin(t * 9)) * 0.06;     // proud strut
    } else if (t >= T0(17) - 0.01) {
      gOn = true; const k = prog(t, T0(17), 0.9, ease.out);
      gus.position.set(GUS_END.x + lerp(-2.5, 0, k), GUS_END.y + lerp(2.2, 0, k), GUS_END.z + lerp(1.5, 0, k));
      gus.rotation.set(0, Math.PI / 2 + 0.9 + Math.sin(t * 1.8) * 0.06, 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
  });

  // ---------------- overlays (screen space, after the camera moves) ----------------
  const post = (t, cam) => {
    const gp = gusPath(t);
    bubbleAt(B.reach, t, T0(2) + 1.0, T0(3), V3(2.6, TOP + 1.6, 0.5), cam);
    shownL(L.m70, t, wt(/seventy|70/i, 4, 1.5), T0(5), 0, 0.7, 0.09, cam);
    bubbleAt(B.bye, t, T0(5) + 1.2, T0(6), V3(-4, TOP + 1.8, -2), cam);
    shownL(L.p35, t, wt(/thirty|35/i, 7, 1.0), T0(8), 0, 0.72, 0.09, cam);
    bubbleAt(B.ouch, t, T0(10) + 1.0, T0(11), V3(-6, stepTop(1) + 1.6, SD * 1.5), cam);
    shownL(L.g75, t, wt(/seven/i, 11, 1.5), T0(12), 0, 0.72, 0.085, cam);
    shownL(L.nopow, t, wt(/power/i, 13, 1.5), T0(14), 0, 0.72, 0.085, cam);
    bubbleAt(B.ha, t, gusBlastT() + 0.7, T0(15), V3(-6.5, stepTop(1) + 1.8, SD * 1.5), cam);
    shownL(L.p300, t, wt(/three|300/i, 15, 2.0), T0(16), 0, 0.74, 0.07, cam);
    shownL(L.title, t, T0(16) + 0.5, T0(17), 0, 0.74, 0.13, cam);
    shownL(L.sub, t, T0(16) + 1.0, T0(17), 0, 0.52, 0.065, cam);
    if (t >= T0(17) + 0.9) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, hx + 0.17, Math.min(hy + 0.02, -0.32), 0.07, pk(t, T0(17) + 0.9));
    } else B.next.visible = false;
    void gp;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const K = u => ease.cruise(u);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const lin = (p0, p1, l0, l1) => (t, u) => { const k = K(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  // S0 hook: fast low run over the waves along the bare concrete wall
  dir.follow(0, (t, u) => { const x = lerp(-80, 45, u); return { pos: [x, 3.4 + Math.sin(t * 2.1) * 0.25, 8.5 + Math.sin(t * 1.3) * 0.4], look: [x + 14, 3.0, -5] }; });
  dir.follow(T0(1), lin([-26, TOP + 2.1, -8.5], [-6, TOP + 1.9, -7.5], [-14, TOP + 0.6, -1], [6, TOP + 0.6, -1]));
  dir.follow(T0(2), (t, u) => { const k = K(u), an = lerp(-2.5, -1.2, k), r = lerp(5.5, 3.8, k); return { pos: [2.6 + Math.sin(an) * r, TOP + lerp(3.2, 2.2, k), 0.5 + Math.cos(an) * r], look: [2.6 + lerp(-0.5, 0.9, k), lerp(1.6, 1.3, k), lerp(2.5, 3, k)] }; });
  dir.follow(T0(3), orbitF(0, 0, 2, 40, 28, 14, 8, 0.8, -0.6, 1));
  dir.follow(T0(4), lin([-42, 6.5, 17], [26, 5.5, 15], [-34, 1.4, 1], [34, 1.6, 1]));
  dir.follow(T0(5), lin([-14, 2.3, 7], [2, 2.7, 6], [-6, 2.8, -3], [10, 3.0, -3]));
  dir.follow(T0(6), lin([-18, 3.6, 9.5], [4, 3.3, 8.5], [-12, 2.0, -1], [10, 2.0, -1]));
  dir.follow(T0(7), orbitF(-2, 0, 3, 22, 15, 8, 5, -0.8, 0.5, -0.5));
  dir.follow(T0(8), lin([42, 2.0, 7.5], [24, 1.5, 6.2], [33, 0.4, 3], [17, 0.4, 3]));
  dir.follow(T0(9), lin([-9, TOP + 0.9, 7.5], [-2, TOP + 0.7, 6.5], [-6, TOP + 1.2, 0], [1, TOP + 1.0, 0]));
  dir.follow(T0(10), lin([12, 6.5, 17], [-2, 5.5, 13], [0, 1.6, 2], [-4, 1.6, 2]));
  dir.follow(T0(11), orbitF(0, 0, 3, 32, 24, 13, 8, -0.6, 0.6, 0));
  dir.follow(T0(13), orbitF(0, 0, 0, 62, 48, 24, 13, 0.75, -0.35, 2));
  dir.follow(T0(14), (t, u) => { const g = gusPath(t); const k = K(u); return { pos: [g.x + 2.5 - k * 1.2, TOP + 0.9 + (g.y - TOP) * 0.55, 5.2 - k * 0.6], look: [g.x, g.y + 0.3, 0] }; });
  dir.follow(T0(15), orbitF(CX - 6, TOP, CZ + 2, 24, 15, 13, 8, 0.4, -1.0, 0));
  dir.follow(T0(16), lin([-52, 15, 42], [-20, 7, 22], [0, 2.5, 0], [3, 2.0, 1]));
  // S17 final: Gus on the top step, front three-quarter, camera pushing in from the promenade, steps + sea behind him
  dir.follow(T0(17), (t, u) => {
    const g = GUS_END.clone(); g.y += 0.735 * GS;          // middle of Gus's bounding box
    const a = lerp(-0.25, 0.2, u), d = lerp(6.6, 5.4, u);
    const fw = V3(Math.sin(a), 0, Math.cos(a));            // horizontal view direction, toward the sea (+z)
    const pos = g.clone().addScaledVector(fw, -d); pos.y += 0.7 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(0.44 * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([T0(2) + 0.1, wt(/seventy|70/i, 4), T0(5) + 0.1, T0(6) + 0.2, wt(/thirty|35/i, 7), wt(/sing/i, 9), wt(/kettle/i, 10), wt(/seven/i, 11), wt(/five/i, 11, 2), wt(/power/i, 13), gusBlastT(), wt(/three|300/i, 15), T0(16) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.3, T0(2) + 1.0, wt(/seventy|70/i, 4), T0(5) + 1.2, wt(/thirty|35/i, 7), T0(10) + 1.0, wt(/seven/i, 11, 1.5), wt(/power/i, 13), gusBlastT() + 0.7, wt(/three|300/i, 15, 2), T0(16) + 0.5, T0(17) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.8, type: 'thud' }, { t: T0(3) + 2.6, type: 'thud' }, { t: gusBlastT(), type: 'thud' }, { t: wt(/sing/i, 9), type: 'ding' }, { t: T0(12) + 1, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
