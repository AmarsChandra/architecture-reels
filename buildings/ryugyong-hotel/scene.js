// Ryugyong Hotel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit = 1 m. Hotel at the origin; the main avenue runs east-west at z ≈ 170,
// a cross avenue at x ≈ -200, the river west of x ≈ -480.
// Wings: three 18 m wide wings, 100 m long at the base, 120° apart; in the pyramid phase each wing steps
// back at 75° (run = rise × 0.268). Cone (40 m wide) sits on 255..315, crown to 330.
import { withFollow, instBoxes, bus, lamp, bed, gradTex, bandTex, ledWall } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after = 0, dflt = null) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 650; scene.fog.far = 2600;

  // ---------------- tower dimensions ----------------
  const HT = 330, NS = 30, hS = 11, WW = 18, R0 = 100, SLP = 1 / Math.tan(75 * Math.PI / 180);
  const CONE_Y = 255;
  const wa = j => -Math.PI / 2 + j * 2 * Math.PI / 3;              // wing 0 north (-z), 1 south-east, 2 south-west
  const wd = j => [Math.cos(wa(j)), Math.sin(wa(j))];                // radial dir in (x, z)
  const wn = j => [-Math.sin(wa(j)), Math.cos(wa(j))];               // lateral normal in (x, z)
  const Lf = k => Math.max(13, R0 - (k + 1) * hS * SLP);             // final (pyramid) length of step k
  const slopeR = y => R0 - y * SLP;

  // ---------------- ground, river, roads ----------------
  const ASPH = 0x5f6368, PAVE = 0xd9d2c3, GROUND = 0xd8d0bd;
  kit.water(scene, [4000, 4000], [0, -0.7, 0]);
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(-480, -1800, 1800, 1800, 0, GROUND);
  pl(-480, -1800, -470, 1800, 0.02, 0xbfb6a2);                       // embankment
  pl(-1800, -1800, -900, 1800, 0, 0x9ccf7a);                         // far bank
  pl(-480, 155, 1800, 185, 0.05, ASPH);                              // main avenue
  pl(-215, -1800, -185, 1800, 0.05, ASPH);                           // cross avenue
  pl(-480, 140, 1800, 155, 0.04, PAVE); pl(-480, 185, 1800, 200, 0.04, PAVE);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(135, 48), kit.mat(PAVE)); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.06; plaza.receiveShadow = true; scene.add(plaza);
  const lawn = new THREE.Mesh(new THREE.RingGeometry(108, 128, 48), kit.mat(P.grass)); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.08; lawn.receiveShadow = true; scene.add(lawn);
  const dash = [];
  for (let x = -470; x < 1700; x += 9) for (const z of [165, 170, 175]) dash.push({ p: [x, 0.09, z], s: [4, 0.02, z === 170 ? 0.7 : 0.3] });
  for (let z = -1700; z < 1700; z += 9) if (Math.abs(z - 170) > 20) dash.push({ p: [-200, 0.09, z], s: [0.5, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);

  // ---------------- city (instanced, pastel Pyongyang blocks) ----------------
  const rC = rng(1987), blocks = [], wins = [];
  const PAST = [0xf1d6c4, 0xcfe3d4, 0xf4ead2, 0xcadbe8, 0xe8cfd8, 0xdfe6c6, 0xeee8e0, 0xd2d6dc];
  for (let x = -460; x < 1000; x += 34) for (let z = -900; z < 900; z += 34) {
    const cx = x + rC() * 8, cz = z + rC() * 8;
    if (Math.hypot(cx, cz) < 175 || Math.abs(cz - 170) < 42 || Math.abs(cx + 200) < 32) continue;
    if (rC() > 0.72) continue;
    const slab = rC() < 0.5, w = slab ? 40 + rC() * 20 : 16 + rC() * 8, d = slab ? 12 + rC() * 4 : 16 + rC() * 8;
    const h = 15 + Math.pow(rC(), 1.6) * (Math.hypot(cx, cz) < 420 ? 85 : 60), r = rC() < 0.5 ? 0 : Math.PI / 2;
    blocks.push({ p: [cx, h / 2, cz], s: [w, h, d], r, c: PAST[Math.floor(rC() * PAST.length)] });
    for (let y = 4; y < h - 2; y += 3.4) wins.push({ p: [cx, y, cz], s: [w + 0.3, 1.1, d + 0.3], r });
  }
  const cityMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  instBoxes(scene, cityMat, blocks);
  const winMatC = kit.mat(0x55606c, { unique: true, emissive: 0xffc86a, emissiveIntensity: 0 });
  instBoxes(scene, winMatC, wins, false);
  // far bank + far hills
  kit.city(scene, [-1500, -900, -980, 900], { seed: 4, minH: 10, maxH: 50, cell: 40, fill: 0.6 });

  // ---------------- street life ----------------
  const rS = rng(77), trees = [];
  for (let x = -470; x < 900; x += 12) for (const z of [147, 193]) if (Math.abs(x + 200) > 20) trees.push(kit.tree(scene, [x + rS() * 3, 0, z], 1.3 + rS() * 0.5));
  for (let z = -700; z < 700; z += 14) for (const x of [-222, -178]) if (Math.abs(z - 170) > 30) kit.tree(scene, [x, 0, z], 1.3 + rS() * 0.4);
  for (let x = -460; x < 900; x += 30) { lamp(kit, scene, [x, 156], 1); lamp(kit, scene, [x + 15, 184], -1); }
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 14) kit.tree(scene, [Math.cos(a) * 118, 0, Math.sin(a) * 118], 1.6);
  const vehicles = [];
  for (let n = 0; n < 64; n++) {
    const isBus = n % 5 === 0, lane = [163, 167, 173, 177][n % 4], dirn = lane < 170 ? -1 : 1;
    const g = isBus ? bus(kit, scene, [0xe86a5c, 0x4f8fd6, 0x6cc3a0][n % 3]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    vehicles.push({ g, z: lane, v: dirn * (isBus ? 13 : 17 + (n % 7) * 1.5), x0: (n * 97) % 1400, axis: 'x' });
  }
  for (let n = 0; n < 24; n++) {
    const lane = n % 2 ? -195 : -205, dirn = lane > -200 ? 1 : -1;
    const g = n % 6 === 0 ? bus(kit, scene, 0xf2c14e) : kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length]);
    vehicles.push({ g, z: lane, v: dirn * (16 + (n % 5) * 2), x0: (n * 131) % 1400, axis: 'z' });
  }
  on(t => vehicles.forEach(c => {
    const s = -470 + (((c.x0 + c.v * t) % 1400) + 1400) % 1400;
    if (c.axis === 'x') { c.g.position.set(s, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
    else { c.g.position.set(c.z, 0, s - 400); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const walkers = [];
  for (let n = 0; n < 150; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: n % 2 ? 150 + (n % 3) : 190 - (n % 3), v: (n % 3 ? 1 : -1) * (1.2 + (n % 5) * 0.25), x0: (n * 53) % 900 });
  on(t => walkers.forEach((w, n) => { w.p.position.set(-460 + (((w.x0 + w.v * t) % 900) + 900) % 900, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); }));
  // site workers in the plaza (until the work stops)
  const workers = kit.crowd(scene, 40, [-60, 70, 60, 105], 0, 31);

  // site fence
  const fence = new THREE.Group(); scene.add(fence);
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; const b = kit.box(fence, [2.4, 2.2, 11], 0xff8a3d, [Math.cos(a) * 106, 0, Math.sin(a) * 106]); b.rotation.y = -a; }

  // ---------------- the tower ----------------
  const concMat = kit.mat(0x9d9a94, { unique: true });
  const holeMat = kit.mat(0x33373d, { unique: true });
  const glassMat = kit.mat(0x7fa6c4, { unique: true, roughness: 0.22, metalness: 0.35, emissive: 0x1b3a66, emissiveIntensity: 0 });
  const mullMat = kit.mat(0xe4ecf2, { unique: true, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0 });
  // stick / core (hexagonal)
  const coreTex = bandTex('#9d9a94', '#3a3e44'); coreTex.repeat.set(6, 100);
  const coreMat = new THREE.MeshStandardMaterial({ map: coreTex, roughness: 0.88 });
  const corePivot = new THREE.Group(); scene.add(corePivot);
  const coreGeo = new THREE.CylinderGeometry(13, 13, HT, 6, 1); coreGeo.translate(0, HT / 2, 0);
  const core = new THREE.Mesh(coreGeo, coreMat); core.castShadow = core.receiveShadow = true; corePivot.add(core);
  core.rotation.y = Math.PI / 6;
  // wings: NS steps each, unit length along local +x, scaled by L
  const stepGeo = new THREE.BoxGeometry(1, hS - 0.5, WW); stepGeo.translate(0.5, (hS - 0.5) / 2, 0);
  const bandGeo = new THREE.BoxGeometry(1, 1.5, WW + 0.6); bandGeo.translate(0.5, 0, 0);
  const wings = [0, 1, 2].map(j => {
    const g = new THREE.Group(); g.rotation.y = -wa(j); scene.add(g);
    const steps = [];
    for (let k = 0; k < NS; k++) {
      const s = new THREE.Group(); s.position.y = k * hS; g.add(s);
      const body = new THREE.Mesh(stepGeo, concMat); body.castShadow = body.receiveShadow = true; s.add(body);
      const bands = [];
      for (let f = 0; f < 3; f++) { const b = new THREE.Mesh(bandGeo, holeMat); b.position.y = hS * (f + 0.55) / 3; b.scale.x = 1.004; s.add(b); bands.push(b); }
      s.userData = { body, bands, k, j }; steps.push(s);
    }
    return { g, steps };
  });
  const allSteps = wings.flatMap(w => w.steps);
  // needle (the "point")
  const needleGeo = new THREE.ConeGeometry(12, 40, 6); needleGeo.translate(0, 20, 0);
  const needle = new THREE.Mesh(needleGeo, concMat); needle.position.y = 296; needle.castShadow = true; scene.add(needle);
  const theBed = bed(kit, scene); theBed.visible = false;

  // cone: 8 rotating floors + 6 static floors + crown
  const cone = new THREE.Group(); scene.add(cone);
  const ringConc = kit.mat(0xa6a39c, { unique: true }), ringGlass = kit.mat(0x86aecb, { unique: true, roughness: 0.2, metalness: 0.35, emissive: 0x000000, emissiveIntensity: 1 });
  const rings = [], ringMeshes = [];
  for (let n = 0; n < 8; n++) {
    const r = lerp(21, 19, n / 7), g = new THREE.Group(); g.position.y = n * 4.5; cone.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.6, r, 4.2, 28), ringConc); m.position.y = 2.1; m.castShadow = true; m.receiveShadow = true; g.add(m); m.userData.cy = n * 4.5 + 2.1; ringMeshes.push(m);
    for (let q = 0; q < 14; q++) { const a = q / 14 * Math.PI * 2; const w = kit.box(g, [0.5, 2.4, 3.2], 0x2d3640, [Math.cos(a) * (r - 0.1), 0.9, Math.sin(a) * (r - 0.1)]); w.rotation.y = -a; }
    rings.push(g);
  }
  // diners' deck on the lowest rotating floor
  const deck = new THREE.Group(); rings[0].add(deck);
  const deckM = new THREE.Mesh(new THREE.CylinderGeometry(24.5, 24.5, 0.6, 32), kit.mat(0xe9e2d4)); deckM.position.y = -0.3; deckM.receiveShadow = true; deckM.castShadow = true; deck.add(deckM);
  const diners = new THREE.Group(); deck.add(diners);
  for (let q = 0; q < 9; q++) {
    const a = q / 9 * Math.PI * 2, x = Math.cos(a) * 22.6, z = Math.sin(a) * 22.6;
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.1, 10), kit.mat(0xffffff)); tb.position.set(x, 0.55, z); diners.add(tb);
    kit.person(diners, [x + Math.sin(a) * 1.4, 0, z - Math.cos(a) * 1.4], 1.6);
    kit.person(diners, [x - Math.sin(a) * 1.4, 0, z + Math.cos(a) * 1.4], 1.6);
  }
  for (let n = 0; n < 6; n++) {
    const r = lerp(18.5, 13.5, n / 5);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.5, r, 3.6, 24), ringConc); m.position.y = 36 + n * 4 + 1.8; m.castShadow = true; cone.add(m); m.userData.cy = m.position.y; ringMeshes.push(m);
  }
  const crown = new THREE.Group(); crown.position.y = 60; cone.add(crown);
  for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2; const f = kit.box(crown, [6, 14, 1.2], 0xb9b5ad, [Math.cos(a) * 9, 0, Math.sin(a) * 9]); f.rotation.y = -a; }
  const crownC = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 15, 12), ringConc); crownC.position.y = 7.5; crown.add(crownC); crownC.userData.cy = 67.5; ringMeshes.push(crownC);
  cone.visible = false;
  // 40 m dimension rod across the cone
  const dimMat = kit.mat(0xffd84a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const dimG = new THREE.Group(); dimG.position.y = CONE_Y - 2; scene.add(dimG);
  const dim40 = kit.rod(dimG, [-20, 0, 30], [20, 0, 30], 0.5, 0, { material: dimMat }); dim40.visible = false;
  const dim330 = kit.rod(scene, [24, 0, 24], [24, HT, 24], 1.0, 0, { material: dimMat }); dim330.visible = false;

  // crane on the crown
  const cr = kit.crane(scene, [3, 0], 20, 34); cr.group.position.y = 330; cr.group.visible = false;

  // wind streaks (S3) and wind arrow (S5)
  const windMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
  const winds = [], rW = rng(5);
  for (let n = 0; n < 46; n++) {
    const m = kit.rod(scene, [0, 0, 0], [26 + rW() * 20, 0, 0], 0.35 + rW() * 0.3, 0, { material: windMat });
    winds.push({ m, y: 200 + rW() * 150, z: -50 + rW() * 120, v: 70 + rW() * 50, x0: rW() * 400 }); m.visible = false;
  }
  // braces on the roof (S5): red rods tip -> centre, arc, wind arrow
  const braceMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const braces = [0, 1, 2].map(j => { const [dx, dz] = wd(j); return kit.rod(scene, [dx * 96, HT + 1.2, dz * 96], [0, HT + 1.2, 0], 1.3, 0, { material: braceMat }); });
  braces.forEach(b => (b.visible = false));
  const arcG = new THREE.Group(); arcG.rotation.y = -Math.PI / 6; arcG.position.y = HT + 1.5; scene.add(arcG);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(34, 0.9, 6, 40, 2 * Math.PI / 3), kit.mat(0xffd84a, { emissive: 0xffb000, emissiveIntensity: 0.6 })); arc.rotation.x = Math.PI / 2; arcG.add(arc); arcG.visible = false;
  const windArrow = new THREE.Group(); scene.add(windArrow); windArrow.visible = false;
  kit.rod(windArrow, [0, 0, 0], [-34, 0, 0], 1.4, 0, { material: windMat });
  const head = new THREE.Mesh(new THREE.ConeGeometry(3.6, 8, 8), windMat); head.rotation.z = Math.PI / 2; head.position.x = -36; windArrow.add(head);
  // weight arrows (S8)
  const wArrows = [0, 1, 2].map(j => {
    const g = new THREE.Group(); scene.add(g); const [dx, dz] = wd(j); g.userData.base = [dx * 72, (R0 - 72) / SLP + 16, dz * 72];
    const c = new THREE.Mesh(new THREE.ConeGeometry(6, 13, 10), braceMat); c.rotation.x = Math.PI; g.add(c);
    kit.rod(g, [0, 6, 0], [0, 26, 0], 2.2, 0, { material: braceMat }); g.visible = false; return g;
  });
  // 75° guide line along wing 0's outer slope
  const [d0x, d0z] = wd(0);
  const slopeRod = kit.rod(scene, [d0x * (R0 + 2), 0.5, d0z * (R0 + 2)], [d0x * 14, HT - 8, d0z * 14], 0.9, 0, { material: dimMat }); slopeRod.visible = false;

  // glass panels flying in (S15-S16)
  const panels = [];
  for (let n = 0; n < 34; n++) { const m = kit.box(scene, [5, 3.4, 0.4], 0x8fb8d6, [0, 0, 0], { center: true }); m.visible = false; panels.push(m); }

  // LED wall on wing 1's south face (S17)
  const led = ledWall();
  const ledShape = new THREE.Shape(); ledShape.moveTo(0, 0); ledShape.lineTo(Lf(0), 0);
  const NL = 23;   // LED wall stops below the cone (23 steps = 253 m)
  for (let k = 0; k < NL; k++) { ledShape.lineTo(Lf(k), (k + 1) * hS - 0.5); if (k < NL - 1) ledShape.lineTo(Lf(k + 1), (k + 1) * hS - 0.5); }
  ledShape.lineTo(0, NL * hS - 0.5); ledShape.lineTo(0, 0);
  const ledGeo = new THREE.ShapeGeometry(ledShape); const uv = ledGeo.attributes.uv, pa = ledGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i) / R0, pa.getY(i) / (NL * hS));
  const ledMesh = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ map: led.tex, toneMapped: false, fog: false }));
  const ledG = new THREE.Group(); ledG.rotation.y = -wa(1); scene.add(ledG); ledMesh.position.z = WW / 2 + 0.45; ledG.add(ledMesh); ledG.visible = false;
  const nightTex = gradTex([[0, '#0b1433'], [0.6, '#253a6b'], [1, '#3c4f7d']]);

  // Gus
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}) => { const s = kit.label(scene, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const bub = (txt, p, h) => { const b = kit.bubble(scene, txt, p, h); b.visible = false; b.material.depthTest = false; return b; };
  const l105 = lab('105 FLOORS', [0, 34, 0], 20);
  const l330 = lab('330 m', [40, 230, 40], 30);
  const lWarn = lab('!', [0, HT + 18, 0], 22, { color: '#ff4a2e', stroke: '#ffffff' });
  const [d1x, d1z] = wd(1), [d2x, d2z] = wd(2), [n1x, n1z] = wn(1);
  const l100 = lab('100 m', [d1x * 52, HT + 24, d1z * 52], 30);
  const l18 = lab('18 m', [d2x * 104, HT - 50, d2z * 104], 30);
  const l120 = lab('120°', [0, HT + 10, 50], 14);
  const l75 = lab('75°', [d0x * 112, 70, d0z * 112], 30);
  const l40 = lab('40 m', [0, CONE_Y - 7, 0], 6);
  const l1992 = lab('1992', [0, 362, 0], 9);
  const l16 = lab('16 YEARS', [0, 215, 40], 30);
  const l2008 = lab('2008', [0, 0, 0], 10), l2011 = lab('2011', [0, 0, 0], 10);
  const lLED = lab('100,000 LEDs', [n1x * 60 + d1x * 30, 285, n1z * 60 + d1z * 30], 30);
  const title = lab('RYUGYONG HOTEL', [0, 425, 0], 58);
  const sub = lab('Pyongyang', [0, 352, 0], 26);
  const bRoom = bub('Room service?', [0, 0, 0], 3.2);
  const bNext = bub('Next?', [0, 0, 0], 2.2);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const tSlide = j => T0(4) + 0.4 + j * 0.9;
  const glassH = t => t < T0(15) ? -1 : (t >= T1(16) - 0.3 ? 1e9 : lerp(-5, HT + 20, prog(t, T0(15) + 0.2, T1(16) - T0(15) - 0.8, ease.linear)));
  const night = t => t >= T0(17) && t < T0(18);
  let dayBg = scene.background; const fogDay = scene.fog.color.clone();
  const gusDeck = V3(0, CONE_Y + 0.3, 22.4);
  const tLand = T0(10) + 0.05;

  // ---------------- timeline ----------------
  on(t => {
    // day / night / golden
    const N = night(t);
    if (!N) { if (scene.background === nightTex) { scene.background = dayBg; scene.fog.color.copy(fogDay); } setGolden(prog(t, T0(18) - 0.3, 1.6)); dayBg = scene.background; fogDay.copy(scene.fog.color); }
    else { scene.background = nightTex; scene.fog.color.set(0x2a3a62); }
    sun.intensity = N ? 0.25 : 2.6; if (N) hemi.intensity = 0.55; else if (t < T0(18)) hemi.intensity = 1.5;
    winMatC.emissiveIntensity = N ? 0.9 : 0;

    // site
    fence.visible = t < T0(15);
    workers.forEach((p, n) => { p.visible = t < T0(13); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (1.5 + (n % 4) * 0.4)) % 120); });

    // S1 stick rises; S2-S3 sways
    const rise = prog(t, T0(1) + 0.15, 1.7, ease.out);
    corePivot.visible = t >= T0(1);
    core.scale.y = Math.max(0.001, rise * (1 - (1 - 300 / HT) * prog(t, T0(7) + 0.3, 1.5)));
    const swayK = t >= T0(2) && t < T0(4) + 0.6 ? clamp((t - T0(2)) / 1.2) * (1 - prog(t, T0(4), 0.6)) : 0;
    corePivot.rotation.z = swayK * (0.03 * Math.sin((t - T0(2)) * 5.2));
    corePivot.rotation.x = swayK * (0.018 * Math.sin((t - T0(2)) * 3.7 + 1));
    dim330.visible = t >= T0(1) + 0.3 && t < T0(2); if (dim330.visible) kit.growRod(dim330, rise);
    show(l330, t, at(/330/, T0(1), T0(1) + 2), T0(2));
    show(l105, t, at(/105/, 0, 2.5), T0(1));
    winds.forEach(w => { const on3 = t >= T0(3) && t < T0(4); w.m.visible = on3; if (on3) w.m.position.set(-220 + ((w.x0 + w.v * (t - T0(3))) % 440), w.y, w.z); });
    show(lWarn, t, T0(3) + 1.0, T0(4));

    // wings
    allSteps.forEach(s => {
      const { k, j } = s.userData;
      if (t < T0(4)) { s.visible = false; return; }
      s.visible = true;
      const slide = prog(t, tSlide(j) + (NS - 1 - k) * 0.012, 1.1, ease.out);
      let L = lerp(6, R0, slide);
      const lean = prog(t, T0(7) + 0.3 + (NS - 1 - k) * 0.06, 1.0, ease.inOut);
      L = lerp(L, Lf(k), lean);
      s.scale.x = L;
      const glass = k * hS + hS * 0.5 < glassH(t);
      s.userData.body.material = glass ? glassMat : concMat;
      s.userData.bands.forEach(b => (b.material = glass ? mullMat : holeMat));
    });
    ringMeshes.forEach(m => { m.material = (CONE_Y + m.userData.cy) < glassH(t) ? ringGlass : ringConc; });
    show(l100, t, at(/^100$/, T0(4), T0(4) + 2.5), T0(5));
    show(l18, t, at(/^18/, T0(4), T0(4) + 4), T0(5));

    // S5 braces
    const bOn = t >= T0(5) + 0.3 && t < T0(6);
    braces.forEach((b, j) => { b.visible = bOn; if (bOn) kit.growRod(b, prog(t, T0(5) + 0.3 + j * 0.25, 0.7, ease.out)); });
    braceMat.emissiveIntensity = 0.4 + 0.8 * Math.max(0, Math.sin((t - T0(5)) * 6));
    arcG.visible = t >= at(/120/, T0(5), T0(5) + 0.5) && t < T0(6); if (arcG.visible) arcG.scale.setScalar(Math.max(0.01, prog(t, at(/120/, T0(5), T0(5) + 0.5), 0.5, ease.back)));
    show(l120, t, at(/120/, T0(5), T0(5) + 0.5) + 0.1, T0(6));
    windArrow.visible = t >= T0(5) + 2.2 && t < T0(6);
    if (windArrow.visible) { const k = prog(t, T0(5) + 2.2, 0.8, ease.out); windArrow.position.set(lerp(110, 32, k) + Math.sin(t * 9) * 0.8 * k, HT + 4, -64); }

    // S7 slope guide
    slopeRod.visible = t >= T0(7) + 2.4 && t < T0(8); if (slopeRod.visible) kit.growRod(slopeRod, prog(t, T0(7) + 2.4, 0.8, ease.out));
    show(l75, t, Math.max(at(/75/, T0(7), T0(7) + 1.2), T0(7) + 2.6), T0(8));
    needle.visible = t >= T0(7) + 1.5 && t < tLand + 0.6; needle.scale.y = Math.max(0.01, prog(t, T0(7) + 1.5, 1.2, ease.out));

    // S8 weight arrows
    wArrows.forEach((g, j) => { g.visible = t >= T0(8) + 0.6 + j * 0.3 && t < T0(9); const b = g.userData.base; g.position.set(b[0], b[1] + Math.abs(Math.sin(t * 5 + j)) * 6, b[2]); if (g.visible) kit.popScale(g, prog(t, T0(8) + 0.6 + j * 0.3, 0.4, ease.back)); });

    // S9 bed on the point
    theBed.visible = t >= T0(9) + 0.3 && t < tLand + 0.4;
    if (theBed.visible) { const k = prog(t, T0(9) + 0.3, 0.7, ease.out); theBed.position.set(0, 336 + 0.3 + (1 - k) * 12, 0); theBed.rotation.z = Math.sin(t * 4.5) * 0.28; theBed.rotation.x = Math.sin(t * 3.1) * 0.12; if (t > tLand) theBed.position.y += (t - tLand) * 30; }

    // S10-S11 cone drop + rotating floors
    cone.visible = t >= T0(10);
    cone.position.y = CONE_Y + 90 * (1 - prog(t, tLand, 0.55, ease.in));
    const spinT = clamp(t, T0(10) + 0.6, at(/1992/, T0(12), T0(12) + 0.4));
    rings.forEach((g, n) => (g.rotation.y = (spinT - T0(10)) * (0.35 + n * 0.04)));
    diners.visible = t >= T0(10) + 0.6 && t < T0(12) + 0.5;
    { const u = clamp((t - T0(10)) / (T0(12) - T0(10))), a = lerp(0.15, -0.9, ease.cruise(u)); dimG.rotation.y = a; l40.position.set(Math.sin(a) * 31, CONE_Y - 7, Math.cos(a) * 31); }
    dim40.visible = t >= T0(11) + 0.8 && t < T0(12); if (dim40.visible) kit.growRod(dim40, prog(t, T0(11) + 0.8, 0.5, ease.out));
    show(l40, t, Math.max(at(/^40/, T0(11), T0(11) + 1), T0(11) + 1.0), T0(12));

    // S12 crane stops
    cr.group.visible = t >= tLand + 0.6 && t < T0(15) + 0.4;
    if (cr.group.visible) {
      const tc = Math.min(t, at(/1992/, T0(12), T0(12) + 0.4) + 0.3), ph = tc * 0.9;
      cr.aim(3 + Math.cos(ph) * 26, 8 + Math.sin(tc * 2) * 2, Math.sin(ph) * 26);
    }
    show(l1992, t, at(/1992/, T0(12), T0(12) + 0.4), T0(13));
    show(l16, t, at(/^16/, T0(13), T0(13) + 0.2), T0(14));

    // S14 Gus
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; const k = prog(t, T0(14), 1.5, ease.out);
      gus.position.set(lerp(36, gusDeck.x, k), lerp(gusDeck.y + 22, gusDeck.y, k), lerp(gusDeck.z + 40, gusDeck.z, k));
      gus.rotation.y = -Math.PI / 2 + (k > 0.98 ? Math.sin(t * 3) * 0.25 : 0.4); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(19) - 0.2) {
      gOn = true; const k = prog(t, T0(19) - 0.2, 1.4, ease.out);
      gus.position.set(lerp(-30, 0, k), lerp(372, 330.2, k), lerp(34, 0.5, k));
      gus.rotation.y = -Math.PI / 2 + 0.3 + (k > 0.98 ? Math.sin(t * 2.5) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    bRoom.position.set(gusDeck.x + 1.5, gusDeck.y + 4.8, gusDeck.z + 1); show(bRoom, t, T0(14) + 1.7, T0(15));
    bNext.position.set(1.2, 335.5, 1); show(bNext, t, T0(19) + 1.1, 1e9);

    // S15-S16 glass
    const gy = glassH(t);
    const gOnP = t >= T0(15) && t < T1(16);
    panels.forEach((m, n) => {
      const per = (T1(16) - T0(15)) / panels.length, ta = T0(15) + n * per * 0.95, k = (t - ta) / 0.9;
      m.visible = gOnP && k > 0 && k < 1.6;
      if (!m.visible) return;
      const ty = Math.max(4, glassH(ta + 0.9) - 3 - (n % 3) * 3.4), rr = Math.min(Lf(Math.floor(ty / hS)) - 3, 8 + ((n * 37) % 70));
      const tgt = V3(d1x * rr + n1x * (WW / 2 + 0.9), ty, d1z * rr + n1z * (WW / 2 + 0.9));
      const kk = ease.out(clamp(k)); m.position.set(tgt.x + n1x * 40 * (1 - kk), tgt.y + 14 * (1 - kk), tgt.z + n1z * 40 * (1 - kk));
      m.rotation.set(0, -wa(1), (1 - kk) * 2.5);
    });
    const w08 = at(/2008/, T0(16), T0(16) + 0.2), w11 = at(/2011/, T0(16), T0(16) + 3.6);
    const gl = Math.min(gy, HT); const lp = V3(d1x * 40 + n1x * 12, gl + 26, d1z * 40 + n1z * 12);
    l2008.position.copy(lp); l2011.position.copy(lp);
    show(l2008, t, w08, w11); show(l2011, t, w11, T0(17));

    // S17 LEDs
    ledG.visible = N;
    if (N) led.draw(t - T0(17), prog(t, T0(17) + 0.3, 1.2));
    glassMat.emissiveIntensity = N ? 0.6 : 0; ringGlass.emissive.setHSL(((t * 0.15) % 1), 0.9, 0.5); ringGlass.emissiveIntensity = N ? 0.8 : 0;
    show(lLED, t, at(/^100$/, T0(17), T0(17) + 2), T0(18));

    // S18 titles
    show(title, t, T0(18) + 0.5, T0(18) + 3.0);
    show(sub, t, T0(18) + 1.0, T0(18) + 3.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const C1 = [d1x * 30 + 0, 150, d1z * 30];
  dir
    // S0 hook: speeding down the avenue among traffic toward the empty lot
    .add({ t0: 0, from: { pos: [-330, 5, 170], look: [-150, 14, 60] }, to: { pos: [-150, 9, 170], look: [0, 24, 0] }, ease: ease.linear, push: 0, drift: 0 })
    // S1 tower shoots up; camera pulls back from the base
    .follow(T0(1), (t, u) => { const top = HT * prog(t, T0(1) + 0.15, 1.7, ease.out); const k = ease.out(u); return { pos: [lerp(55, 190, k), lerp(4, 70, k), lerp(70, 300, k)], look: [0, Math.max(20, top * 0.55), 0] }; })
    // S2 small problem: push at the top
    .add({ t0: T0(2), from: { pos: [70, 345, 85], look: [0, 318, 0] }, to: { pos: [42, 330, 52], look: [0, 316, 0] }, push: 0 })
    // S3 wind whips the top
    .add({ t0: T0(3), from: { pos: [-95, 250, 120], look: [0, 290, 0] }, to: { pos: [-55, 300, 95], look: [0, 305, 0] }, drift: 0.25 })
    // S4 three wings slide out
    .add({ t0: T0(4), from: { pos: [230, 470, 300], look: [0, 250, 0] }, to: { pos: [150, 420, 210], look: [0, 240, 0] }, drift: 0.3 })
    // S5 roof Y, braces, 120°
    .add({ t0: T0(5), from: { pos: [60, 470, 175], look: [0, HT, 15] }, to: { pos: [-35, 440, 130], look: [0, HT, 5] }, push: 0.05, drift: 0.2 })
    // S6 close on wing 1 tip, racing up
    .add({ t0: T0(6), from: { pos: [d1x * 118 - n1x * 22, 120, d1z * 118 - n1z * 22], look: [d1x * 100, 150, d1z * 100] }, to: { pos: [d1x * 116 - n1x * 20, 175, d1z * 116 - n1z * 20], look: [d1x * 100, 200, d1z * 100] }, push: 0, drift: 0.1 })
    // S7 profile view as the wings lean to 75°
    .add({ t0: T0(7), from: { pos: [430, 150, -40], look: [0, 165, -20] }, to: { pos: [360, 190, 70], look: [0, 165, -20] }, drift: 0.15 })
    // S8 orbit the concrete pyramid
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 330, radius2: 260, height: 110, height2: 170, a0: 0.9, a1: -0.4, lookY: 150 }, push: 0 })
    // S9 the point + the bed
    .add({ t0: T0(9), orbit: { center: [0, 336, 0], radius: 24, radius2: 15, height: 14, height2: 7, a0: 0.2, a1: 2.9, lookY: -2 }, push: 0, drift: 0 })
    // S10-S11 cone drops, floors spin, diners
    .add({ t0: T0(10), orbit: { center: [0, CONE_Y, 0], radius: 85, radius2: 62, height: 40, height2: 14, a0: 0.15, a1: -0.9, lookY: 10 }, push: 0, drift: 0 })
    // S12 crane freezes, 1992
    .add({ t0: T0(12), from: { pos: [46, 352, 60], look: [0, 336, 0] }, to: { pos: [30, 344, 40], look: [0, 340, 0] }, drift: 0.3 })
    // S13 bare shell over traffic
    .add({ t0: T0(13), from: { pos: [-140, 3, 170], look: [-20, 150, 0] }, to: { pos: [-60, 4, 170], look: [0, 160, 0] }, ease: ease.linear, push: 0, drift: 0 })
    // S14 Gus books the penthouse
    .add({ t0: T0(14), from: { pos: [16, CONE_Y + 20, 74], look: [0, CONE_Y + 3, 22] }, to: { pos: [5, CONE_Y + 5, 40], look: [0, CONE_Y + 2.5, 22] }, push: 0, drift: 0.2 })
    // S15-S16 glass climbs wing 1
    .follow(T0(15), (t) => { const gy = clamp(glassH(t), 0, HT); const p = [d1x * 42 + n1x * 9, gy, d1z * 42 + n1z * 9]; return { pos: [p[0] + n1x * 80 + d1x * 35, gy + 22, p[2] + n1z * 80 + d1z * 35], look: [p[0], gy + 6, p[2]] }; })
    // S17 night LED wall
    .add({ t0: T0(17), from: { pos: [C1[0] + n1x * 440, 190, C1[2] + n1z * 440], look: [C1[0], 165, C1[2]] }, to: { pos: [C1[0] + n1x * 330 + d1x * 60, 150, C1[2] + n1z * 330 + d1z * 60], look: [C1[0], 160, C1[2]] }, push: 0, drift: 0.2 })
    // S18-S19 golden hero, ends on Gus at the crown
    .add({ t0: T0(18), from: { pos: [-170, 95, 520], look: [0, 230, 0] }, to: { pos: [13, 339, 19], look: [0, 331.5, 0] }, ease: ease.inOut, push: 0, drift: 0.3 });

  const nums = [/105/, /330/, /^100$/, /^18/, /120/, /75/, /^40/, /1992/, /^16/, /2008/, /2011/].map(re => at(re));
  dir.punch([T0(2), T0(6), T0(10), at(/^100$/, T0(17)), T0(18) + 0.5, ...nums].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/105/), at(/330/), at(/^100$/, T0(4)), at(/^18/), at(/120/), T0(7) + 2.6, at(/^40/), at(/1992/), at(/^16/), at(/2008/), at(/2011/), at(/^100$/, T0(17)), T0(18) + 0.5, T0(14) + 1.7, T0(19) + 1.1]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tLand + 0.55, type: 'thud' }, { t: T0(3) + 1.0, type: 'ding' }, { t: T0(8) + 0.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
