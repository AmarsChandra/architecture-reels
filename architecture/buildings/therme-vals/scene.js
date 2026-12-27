// Therme Vals — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { PIT, TER, BH, SLAB, ROAD_Z, RIVER_Z, withFollow, placeHud, bandGuard, ground, terrain, chalet, conifer, cow, truck, steam, blade, puffTex, scatter, inPit } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: valley, village, river, road ----------------
  const ter = terrain(scene);
  kit.water(scene, [1300, 15], [0, -0.55, RIVER_Z]);
  kit.box(scene, [1300, 0.06, 7], 0x5b5f63, [0, 0, ROAD_Z]);
  for (let x = -640; x < 640; x += 9) kit.box(scene, [3.5, 0.08, 0.25], 0xf4f1ea, [x, 0, ROAD_Z]);
  const r = rng(7132);
  for (let x = -380; x < 380; x += 17 + r() * 10) {
    for (const band of [[48, 66], [96, 128]]) {
      if (r() < 0.25) continue;
      const z = band[0] + r() * (band[1] - band[0]);
      chalet(kit, scene, [x, 0, z], 7 + r() * 4, 6 + r() * 3, 4.5 + r() * 2.5, (r() - 0.5) * 0.3 + (r() < 0.5 ? 0 : Math.PI / 2));
    }
  }
  // church in the village
  kit.box(scene, [10, 8, 18], 0xf1ece2, [-70, 0, 58]); kit.box(scene, [4, 22, 4], 0xf1ece2, [-70, 0, 47]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.9, 7, 4), kit.mat(0x4b4f55)); spire.position.set(-70, 25.5, 47); spire.rotation.y = Math.PI / 4; scene.add(spire);
  // conifers on the slopes
  for (let n = 0; n < 420; n++) {
    const x = -520 + r() * 1040, z = r() < 0.62 ? -40 - r() * 170 : 140 + r() * 70;
    if (Math.abs(x) < 70 && z > -70 && z < 0) continue;
    const y = ground(x, z); if (y > 120) continue;
    conifer(kit, scene, [x, y - 0.3, z], 1.4 + r() * 1.2);
  }
  for (let n = 0; n < 70; n++) { const x = -420 + r() * 840, z = 88 + r() * 6 + (r() < 0.5 ? 0 : -18); if (Math.abs(z - RIVER_Z) < 8) continue; conifer(kit, scene, [x, 0, z], 1 + r() * 0.8); }

  // ground clutter: tufts + flowers on terrace and valley meadow, boulders on the slopes, fences along the road
  const okXZ = (x, z) => !inPit(x, z) && Math.abs(z - ROAD_Z) > 5 && Math.abs(z - RIVER_Z) > 9 && !(x > QX0 - 30 && x < QX0 + 30 && z > -30 && z < 26);
  const QX0 = -200;
  scatter(scene, 16000, rn => { const x = -260 + rn() * 520, z = -70 + rn() * 100; return okXZ(x, z) ? [x, ground(x, z), z] : null; }, 11);
  scatter(scene, 9000, rn => { const x = -260 + rn() * 520, z = 30 + rn() * 110; return okXZ(x, z) ? [x, ground(x, z), z] : null; }, 12);
  scatter(scene, 2500, rn => { const x = -200 + rn() * 400, z = -40 + rn() * 170; return okXZ(x, z) ? [x, ground(x, z), z] : null; }, 13,
    { geo: new THREE.BoxGeometry(0.35, 0.35, 0.35), colors: [0xf6f1e3, 0xf2c94c, 0xd96b8a, 0x9b7fd1, 0xffffff], sMin: 0.6, sMax: 1.1, yOff: 0.35 });
  scatter(scene, 700, rn => { const x = -300 + rn() * 600, z = -40 - rn() * 120; return okXZ(x, z) ? [x, ground(x, z), z] : null; }, 14,
    { geo: new THREE.DodecahedronGeometry(1, 0), colors: [0x8d9088, 0x7c8079, 0xa3a59c], sMin: 0.8, sMax: 2.6 });
  for (const fz of [ROAD_Z - 4.6, ROAD_Z + 4.6]) {
    scatter(scene, 300, (() => { let i = 0; return () => { const x = -600 + (i++) * 4; return [x, 0, fz]; }; })(), 15,
      { geo: (() => { const g = new THREE.BoxGeometry(0.22, 1.2, 0.22); g.translate(0, 0.6, 0); return g; })(), colors: [0x8a6a4a, 0x7a5a3c], sMin: 1, sMax: 1 });
    kit.box(scene, [1200, 0.12, 0.1], 0x8a6a4a, [0, 0.95, fz]); kit.box(scene, [1200, 0.12, 0.1], 0x8a6a4a, [0, 0.5, fz]);
  }

  // cars on the valley road
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ g: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), lane: n % 2, x0: n * 61, v: n % 2 ? -13 - (n % 3) * 2 : 12 + (n % 4) * 2 });
  on(t => cars.forEach(c => { const x = -420 + (((c.x0 + c.v * t) % 840) + 840) % 840; c.g.position.set(x, 0, ROAD_Z + (c.lane ? -1.8 : 1.8)); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  // villagers by the road
  const crowd = kit.crowd(scene, 18, [12, 45.5, 34, 49], 0, 11);

  // cows on the terrace
  const cows = [];
  const cowSpots = [[-62, -8, 0.4], [-78, 6, 2.6], [-95, -15, 1.2], [-52, 12, -0.6], [-110, 2, 0.9], [78, -12, 2.2], [92, 8, -1.0], [105, -4, 0.3], [-140, -10, 2.0], [120, 12, 1.6], [-45, -18, 0.1]];
  cowSpots.forEach(([x, z, ry], n) => cows.push({ g: cow(kit, scene, [x, TER, z], ry, n % 3 !== 1), x, z, ry }));

  // ---------------- the hot spring (hook) ----------------
  const springSteam = steam(scene, 26, [-4, -9, 4, -1], TER, { rise: 14, size: 4.5, speed: 0.28, opacity: 0.6, seed: 3 });
  const springPool = kit.box(scene, [7, 0.12, 5], 0x7fc6d9, [0, TER, -5], { roughness: 0.25 });
  const springRocks = []; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; springRocks.push(kit.box(scene, [1.6, 0.8, 1.3], 0x8d9088, [Math.cos(a) * 4.4, TER, -5 + Math.sin(a) * 3.3])); }

  // ---------------- glass box (naive version) ----------------
  const glass = new THREE.Group(); scene.add(glass);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd6f0, metalness: 0.35, roughness: 0.06, transparent: true, opacity: 0.78, emissive: 0x7cc6ea, emissiveIntensity: 0.15 });
  const gb = new THREE.Mesh(new THREE.BoxGeometry(60, 10, 38), glassMat); gb.position.y = 5; gb.castShadow = true; glass.add(gb);
  for (let x = -30; x <= 30; x += 6) { kit.box(glass, [0.35, 10, 0.35], 0x2d3a46, [x, 0, 19]); kit.box(glass, [0.35, 10, 0.35], 0x2d3a46, [x, 0, -19]); }
  for (let z = -19; z <= 19; z += 6.33) { kit.box(glass, [0.35, 10, 0.35], 0x2d3a46, [30, 0, z]); kit.box(glass, [0.35, 10, 0.35], 0x2d3a46, [-30, 0, z]); }
  kit.box(glass, [60.6, 0.5, 38.6], 0x2d3a46, [0, 9.6, 0]); kit.box(glass, [60.6, 0.4, 38.6], 0x2d3a46, [0, 4.8, 0]);
  glass.position.set(0, TER, -2.5); glass.visible = false;
  const glareMat = new THREE.SpriteMaterial({ map: puffTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const glares = [0, 1, 2].map(() => { const s = new THREE.Sprite(glareMat.clone()); s.scale.set(16, 16, 1); scene.add(s); return s; });
  const dust = steam(scene, 30, [-34, -24, 34, 24], 0, { rise: 12, size: 7, speed: 0.5, color: 0xb59a75, opacity: 0.55, seed: 9 });
  const bubShiny = kit.bubble(scene, 'Too shiny!', [0, 0, 0], 2.4), bubEye = kit.bubble(scene, 'Eyesore!', [0, 0, 0], 2.2);

  // ---------------- quarry + truck + saw ----------------
  const QX = -200, QZ = 4;
  const quarry = new THREE.Group(); scene.add(quarry); quarry.position.set(QX, TER, 0);
  const stoneC = [0x8d9088, 0x7c8079, 0xa3a59c, 0x6f746d, 0x969a90];
  for (let k = 0; k < 14; k++) kit.box(quarry, [46 - (k % 2) * 1.2, 2.2, 22], stoneC[k % 5], [0, k * 2.2, -24 - k * 0.6]);
  kit.box(quarry, [60, 0.2, 30], 0xb6b2a6, [0, 0, -2]);
  const qBlock = kit.box(quarry, [7, 3, 3.2], 0x8d9088, [0, 0, QZ]);
  const saw = new THREE.Group(); quarry.add(saw);
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.15, 24), kit.mat(0xc9ced3, { metalness: 0.6, roughness: 0.3 })); disk.rotation.x = Math.PI / 2; saw.add(disk);
  for (let k = 0; k < 12; k++) { const tth = kit.box(saw, [0.4, 0.4, 0.18], 0x3a3f47, [0, 0, 0], { center: true }); tth.userData.a = k / 12 * Math.PI * 2; }
  kit.box(saw, [0.5, 0.5, 4], 0xf2b632, [0, 0, -2], { center: true });
  const sawTeeth = saw.children.filter(o => o.userData.a !== undefined);
  const chips = steam(scene, 18, [QX - 3, QZ - 1, QX + 3, QZ + 1], TER + 2.5, { rise: 4, size: 1.2, speed: 1.6, color: 0xd8d4c8, opacity: 0.8, seed: 4 });
  const SH = [0.62, 0.94, 1.26];         // demo slab heights (3.1 / 4.7 / 6.3 cm, x20)
  const demoSlabs = SH.map((h, k) => kit.box(scene, [4.2, h, 1.6], stoneC[k + 1], [QX + 7 + k * 4.8, TER + 0.1, QZ + 3]));
  const trk = truck(kit, scene); trk.visible = false;

  // ---------------- the 15 stone tables ----------------
  const blocks = [
    [-28, -18.5, 9, 8], [-14, -18, 8, 8], [0, -19, 10, 7], [14, -18, 8, 8], [28, -18.5, 9, 8],
    [-28, -3, 8, 9], [-11.5, -7.8, 6, 3.6], [0, -12.2, 5, 3], [11.5, -7.8, 6, 3.6], [28, -3, 8, 9],
    [-28, 13, 9, 8], [-15.5, 12.5, 6, 7], [5.5, 15, 4, 5], [16, 12.5, 7, 7], [29, 13, 8, 8],
  ].map(([x, z, w, d]) => ({ x, z, w, d }));
  const cells = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) cells.push({ x: -28 + 14 * i, z: -17.5 + 15 * j });
  // stone courses: instanced, three heights in a random rhythm
  const courses = [], rc = rng(31);
  blocks.forEach((b, bi) => {
    let y = 0, k = 0;
    while (y < BH - 0.05) { const h = Math.min(BH - y, [0.155, 0.235, 0.315][Math.floor(rc() * 3)]); const ins = (k % 2) * 0.07; courses.push({ bi, y, h, w: b.w - ins, d: b.d - ins, c: stoneC[Math.floor(rc() * 5)], lev: y / BH }); y += h; k++; }
  });
  const courseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const cMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), courseMat, courses.length);
  cMesh.castShadow = cMesh.receiveShadow = true; cMesh.frustumCulled = false; scene.add(cMesh);
  courses.forEach((c, n) => cMesh.setColorAt(n, new THREE.Color(c.c)));
  const o3 = new THREE.Object3D();
  const floor = kit.box(scene, [70, 0.3, 45], 0x5f635e, [0, 0, -2.5]); floor.visible = false;
  // roof slabs + glass gap strips + grass
  const slabs = cells.map((c, n) => { const m = kit.box(scene, [13.4, SLAB, 14.4], 0xc9c6bd, [c.x, BH, c.z]); m.visible = false; return m; });
  const gapMat = kit.mat(0xfff2c0, { unique: true, emissive: 0xffd98a, emissiveIntensity: 0.6, roughness: 0.2 });
  const gaps = [];
  for (const x of [-21, -7, 7, 21]) gaps.push(kit.box(scene, [0.6, 0.12, 45], 0, [x, BH + 0.3, -2.5], { material: gapMat }));
  for (const z of [-10, 5]) gaps.push(kit.box(scene, [70, 0.12, 0.6], 0, [0, BH + 0.3, z], { material: gapMat }));
  gaps.forEach(g => (g.visible = false));
  const roofTufts = scatter(scene, 1500, rn => { const x = -34.5 + rn() * 69, z = -24.5 + rn() * 44; if ([-21, -7, 7, 21].some(g => Math.abs(x - g) < 0.8) || [-10, 5].some(g => Math.abs(z - g) < 0.8)) return null; return [x, BH + SLAB + 0.3, z]; }, 16);
  roofTufts.visible = false;
  const grass = cells.map(c => { const m = kit.box(scene, [13.4, 0.35, 14.4], 0x86c26a, [c.x, BH + SLAB, c.z]); m.visible = false; return m; });

  // front facade: dark glazing under the front slabs (the only face open to the valley)
  const facade = new THREE.Group(); scene.add(facade); facade.visible = false;
  kit.box(facade, [70, BH, 0.25], 0, [0, 0, 19.7], { material: kit.mat(0x2e4250, { unique: true, roughness: 0.15, metalness: 0.3, emissive: 0x1d2c36, emissiveIntensity: 0.4 }) });
  for (let x = -35; x <= 35; x += 3.5) kit.box(facade, [0.18, BH, 0.4], 0x1c2329, [x, 0, 19.8]);
  for (const b of blocks.slice(10)) kit.box(facade, [b.w, BH, 0.5], 0x7c8079, [b.x, 0, 20.0]);
  // pools, bathers, spout
  const poolMain = kit.box(scene, [14, 0.06, 13], 0, [0, 0.3, -2.5], { material: kit.mat(0x2f86a8, { unique: true, roughness: 0.15, emissive: 0x1a6a8a, emissiveIntensity: 0.5 }) });
  const poolHot = kit.box(scene, [5.5, 0.06, 9.5], 0, [-11.25, 0.3, -0.75], { material: kit.mat(0xd9773a, { unique: true, roughness: 0.2, emissive: 0xc8481a, emissiveIntensity: 0.8 }) });
  const poolCold = kit.box(scene, [5.5, 0.06, 9.5], 0, [11.25, 0.3, -0.75], { material: kit.mat(0xaee6f5, { unique: true, roughness: 0.15, emissive: 0x5fb4d6, emissiveIntensity: 0.25 }) });
  const pools = [poolMain, poolHot, poolCold]; pools.forEach(p => (p.visible = false));
  const lHot = new THREE.PointLight(0xff7a2a, 0, 16, 1.6); lHot.position.set(-11.25, 2, -0.75); scene.add(lHot);
  const lCold = new THREE.PointLight(0x6fd0ff, 0, 16, 1.6); lCold.position.set(11.25, 2, -0.75); scene.add(lCold);
  const spout = kit.box(scene, [1.6, 3.4, 1.2], 0x7c8079, [0, 0, -9.9]); spout.visible = false;
  const stream = kit.box(scene, [0.5, 1, 0.5], 0, [0, 0, 0], { material: kit.mat(0xcff3ff, { unique: true, transparent: true, opacity: 0.85, emissive: 0x9fdcf0, emissiveIntensity: 0.6 }) }); stream.visible = false;
  const bathers = [];
  [[-3, -5], [3.5, -6], [-4.5, 1.5], [4, 2], [1.5, -7.5], [-11.5, -3], [-10.5, 2.5], [-12.5, 0]].forEach(([x, z], n) => { const p = kit.person(scene, [x, -0.85, z]); bathers.push({ p, x, z, n }); p.visible = false; });
  const walkers = [0, 1, 2, 3].map(n => { const p = kit.person(scene, [0, 0.3, 0]); p.visible = false; return { p, n }; });
  const ripples = [];
  const rippleMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  [[-3, -4], [3, -1], [-1, 2], [4, -6], [-5, -7], [0.5, -3.5], [-11, -2], [-11.5, 2], [11, -3], [11.5, 1.5]].forEach(([x, z], n) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), rippleMat()); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.36, z); m.visible = false; scene.add(m); ripples.push({ m, ph: n * 0.37 });
  });
  const steamMain = steam(scene, 30, [-6.5, -9, 6.5, 0], 0.3, { rise: 4.2, size: 1.7, speed: 0.22, opacity: 0.22, seed: 21 });
  const steamHot = steam(scene, 22, [-13.5, -5, -9, 2], 0.3, { rise: 4.4, size: 1.8, speed: 0.3, color: 0xffe6d2, opacity: 0.35, seed: 22 });
  const outPool = kit.box(scene, [22, 0.06, 7], 0, [18, 0.15, 25], { material: kit.mat(0x3f9cc0, { unique: true, roughness: 0.15, emissive: 0x1a6a8a, emissiveIntensity: 0.3 }) }); outPool.visible = false;
  const steamOut = steam(scene, 24, [8, 22, 28, 28], 0.2, { rise: 10, size: 4.5, speed: 0.25, opacity: 0.55, seed: 23 });

  // light blades hanging from the gaps
  const blades = [];
  for (const x of [-21, -7, 7, 21]) { const b = blade(scene, 44, 0.55, 'z'); b.position.set(x, BH, -2.5); blades.push(b); }
  for (const z of [-10, 5]) { const b = blade(scene, 69, 0.55, 'x'); b.position.set(0, BH, z); blades.push(b); }

  // ---------------- hybrid wall demo (on the terrace, east of the pit) ----------------
  const DW = { x: 62, z: 2 }, dwall = new THREE.Group(); scene.add(dwall); dwall.position.set(DW.x, TER, DW.z);
  const core = kit.box(dwall, [9, BH, 0.9], 0xb9bcbf, [0, 0, 0]);
  const skinF = [], skinB = [], ties = [];
  { let y = 0, k = 0; const rr = rng(5);
    while (y < BH - 0.05) { const h = Math.min(BH - y, [0.155, 0.235, 0.315][Math.floor(rr() * 3)]);
      skinF.push(kit.box(dwall, [9.2, h - 0.02, 0.4], stoneC[Math.floor(rr() * 5)], [0, y, 0.65]));
      skinB.push(kit.box(dwall, [9.2, h - 0.02, 0.4], stoneC[Math.floor(rr() * 5)], [0, y, -0.65]));
      y += h; k++; } }
  for (let x = -3.6; x <= 3.6; x += 2.4) for (const y of [1.0, 2.6, 4.2]) ties.push(kit.rod(dwall, [x, y, -0.85], [x, y, 0.85], 0.07, 0, { material: kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 }) }));
  dwall.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const frost = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.55, roughness: 0.3, emissive: 0x9fdcf0, emissiveIntensity: 0.4 }));
  frost.position.y = 0.75; frost.visible = false; gus.add(frost);
  const splash = steam(scene, 16, [10.4, -1.3, 12.1, 0.3], 0.3, { rise: 2.2, size: 1.0, speed: 1.6, color: 0xe6fbff, opacity: 0.9, seed: 41 });
  const bubBrr = kit.bubble(scene, 'BRRR!', [0, 0, 0], 1.3);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6);
  const warn = kit.label(scene, '!', [0, 0, 0], 3.2, { color: '#ff4a2e', stroke: '#ffffff' });
  const bubbles = [bubShiny, bubEye, bubBrr, bubNext, warn];
  bubbles.forEach(b => (b.visible = false));

  // ---------------- HUD labels (screen-anchored, kept clear of the caption band) ----------------
  const hud = [];
  const H = (text, t0, t1, sx, sy, frac, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ spr: s, t0, t1, sx, sy, frac }); return s; };
  const t60 = at(/^60/, T0(7)) ?? T0(7) + 0.7;
  H('3 HEIGHTS', T0(6) + 3.6, T1(6) + 0.1, 0, 0.72, 0.11);
  H('≈ 60,000 SLABS', t60, T1(7) + 0.1, 0, 0.72, 0.11);
  H('CONCRETE CORE', T0(9) + 0.3, T1(9) + 0.1, 0, 0.78, 0.085, { color: '#e6e9ec' });
  H('+ STONE SKIN', T0(9) + 2.4, T1(9) + 0.1, 0, 0.52, 0.085, { color: '#cfe3c6' });
  const slabT = n => T0(11) + 0.35 + n * 0.26;
  const counters = cells.map((c, n) => H(`${n + 1} TABLES`.replace(/^1 TABLES/, '1 TABLE'), slabT(n) + 0.25, n < 14 ? slabT(n + 1) + 0.25 : T1(11) + 0.1, 0, 0.72, 0.11));
  hud.filter(h => counters.includes(h.spr)).forEach(h => (h.noPop = h.spr !== counters[0]));
  const t8 = at(/^eight/i, T0(12)) ?? T0(12) + 2;
  H('GAPS: 8 cm', t8 - 0.1, T1(12) + 0.1, 0, 0.72, 0.11);
  const t30 = at(/^30/, T0(17)) ?? T0(17) + 2.6, tThen = at(/^Then/, T0(17) + 2) ?? T0(17) + 3.9;
  H('≈ 30 °C', t30 - 0.1, tThen, 0, 0.72, 0.12, { color: '#ffe2a8' });
  H('HOT', at(/^fire/, T0(17)) ?? tThen + 0.6, T1(17) + 0.1, -0.5, 0.74, 0.1, { color: '#ffb26b' });
  H('COLD', at(/^ice/, T0(17)) ?? tThen + 1.9, T1(17) + 0.1, 0.5, 0.5, 0.1, { color: '#bfeaff' });
  H('THERME VALS', T0(20) + 0.5, T0(21) + 0.5, 0, 0.78, 0.14);
  H('Vals · Switzerland', T0(20) + 1.1, T0(21) + 0.5, 0, 0.5, 0.07);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const tBuild = T0(7), tSlab = T0(11), tRoof = T0(19);
  const hover = (t, bi) => 3 * prog(t, T0(10) - 0.05, 0.45, ease.out) * (1 - prog(t, T0(11) - 0.05, 0.4, ease.in)) + (t >= T0(10) && t < T0(11) + 0.3 ? Math.sin(t * 5 + bi) * 0.25 : 0);
  const courseT = c => tBuild + 0.1 + c.lev * (D(7) - 0.9) + ((c.bi * 7) % 15) * 0.03;
  const st = { dark: 0 };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    // terrain dig + spring
    const dig = prog(t, T0(4) + 0.3, D(4) * 0.75, ease.inOut);
    ter.userData.dig(t < T0(4) ? 0 : dig, prog(t, T0(19), 1.5));
    const springOn = t < T0(4) + 0.6 ? 1 - prog(t, T0(4), 0.6) : 0;
    springSteam.update(t, springOn); springPool.visible = springOn > 0; springRocks.forEach(m => (m.visible = springOn > 0));
    dust.update(t, t >= T0(4) && t < T0(5) ? Math.sin(clamp((t - T0(4)) / D(4)) * Math.PI) : 0);

    // villagers mill around; cows chew and turn to the glass box
    crowd.forEach((p, n) => { p.position.x = 12 + ((n * 5.3 + t * (0.6 + (n % 4) * 0.3)) % 22); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    cows.forEach((c, n) => {
      const stare = t >= T0(2) && t < T0(4) ? prog(t, T0(2), 0.5) : 0;
      const face = Math.atan2(-(0 - c.z), 0 - c.x);
      c.g.rotation.y = lerp(c.ry + Math.sin(t * 0.4 + n) * 0.25, face, stare);
      c.g.userData.head.rotation.z = stare > 0 ? 0.25 : -0.5 + Math.abs(Math.sin(t * 2.2 + n)) * 0.45;
      if (t >= tRoof && n < 3) {       // three cows wander onto the grass roof
        const k = prog(t, tRoof + 1.0 + n * 0.5, D(19) * 0.75, ease.inOut);
        const tx = -24 + n * 9, tz = -14 + n * 9;
        c.g.position.set(lerp(c.x, tx, k), TER + (k > 0.5 ? 0.35 : 0), lerp(c.z, tz, k));
        c.g.rotation.y = Math.atan2(-(tz - c.z), tx - c.x) + (k >= 1 ? Math.sin(t + n) * 0.3 : 0);
      } else c.g.position.set(c.x, TER, c.z);
    });

    // glass box: drop (S1), glare (S3), sink (S4), gone (S5)
    const drop = prog(t, T0(1) + 0.9, 0.55, ease.in);
    glass.visible = t >= T0(1) + 0.9 && t < T0(5);
    glass.position.y = lerp(80, TER, drop) - 6 * dig + (t >= T0(1) + 1.45 && t < T0(1) + 1.9 ? Math.sin((t - T0(1) - 1.45) * 40) * 0.25 : 0);
    glassMat.emissiveIntensity = 0.15 + (t >= T0(2) && t < T0(4) ? 0.55 * Math.max(0, Math.sin((t - T0(2)) * 6)) : 0);
    glares.forEach((g, n) => {
      const a = t >= T0(2) && t < T0(4) ? 1 : 0; g.visible = a > 0;
      const u = ((t - T0(2)) * 0.45 + n / 3) % 1;
      g.position.set(lerp(-30, 30, u), TER + 2 + ((n * 3.3) % 8), 16.8);
      g.material.opacity = 0.9 * Math.sin(u * Math.PI); const s = 10 + 8 * Math.sin(u * Math.PI); g.scale.set(s, s, 1);
    });
    bubShiny.position.set(14, 2.3, 47); vis(bubShiny, t, T0(3) + 0.5, T0(3) + 1.75); if (bubShiny.visible) pop(bubShiny, t, T0(3) + 0.5);
    bubEye.position.set(26, 2.3, 47.5); vis(bubEye, t, T0(3) + 1.8, T0(4)); if (bubEye.visible) pop(bubEye, t, T0(3) + 1.8);

    // truck (S5) and saw (S6)
    trk.visible = t >= T0(5) && t < T0(6);
    const tk = prog(t, T0(5), D(5) + 0.1, ease.linear);
    trk.position.set(lerp(QX + 10, -48, tk), TER, 12); trk.position.y += Math.abs(Math.sin(t * 13)) * 0.06;
    const sawK = prog(t, T0(6) + 0.2, 2.6, ease.inOut);
    saw.visible = t >= T0(5) && t < T0(7);
    saw.position.set(lerp(-4.5, 4.5, t < T0(6) ? 0 : sawK), 2.6, QZ);
    disk.rotation.y = t * 20; sawTeeth.forEach(m => { const a = m.userData.a + t * 20; m.position.set(Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0); m.rotation.z = a; });
    chips.update(t, t >= T0(6) + 0.2 && t < T0(6) + 2.9 ? 1 : 0);
    chips.sprites.forEach(s => (s.position.x += lerp(-4.5, 4.5, sawK) * 0));
    demoSlabs.forEach((m, k) => { vis(m, t, T0(6) + 2.2 + k * 0.45, T0(7)); if (m.visible) pop(m, t, T0(6) + 2.2 + k * 0.45); });

    // stone courses (S7 stack, S10 hover)
    floor.visible = t >= tBuild; facade.visible = t >= T0(19) - 0.05;
    courses.forEach((c, n) => {
      const b = blocks[c.bi], ta = courseT(c), k = t < ta ? 0 : prog(t, ta, 0.35, ease.out);
      if (k <= 0) { o3.scale.set(0.0001, 0.0001, 0.0001); o3.position.set(0, -50, 0); }
      else {
        const wob = 0;
        o3.position.set(b.x, c.y + c.h / 2 + (1 - k) * 2.5 + hover(t, c.bi) + wob, b.z); o3.scale.set(c.w, c.h - 0.012, c.d);
      }
      o3.rotation.set(0, 0, 0); o3.updateMatrix(); cMesh.setMatrixAt(n, o3.matrix);
    });
    cMesh.instanceMatrix.needsUpdate = true;
    // slabs (S11) and gap strips (S12)
    slabs.forEach((m, n) => { const ta = slabT(n); m.visible = t >= ta; if (m.visible) m.position.y = BH + 14 * (1 - prog(t, ta, 0.3, ease.in)); });
    gaps.forEach(g => (g.visible = t >= T0(12)));
    gapMat.emissiveIntensity = 0.6 + (t >= T0(12) && t < T0(13) ? 1.4 * Math.max(0, Math.sin((t - T0(12)) * 5)) : 0);
    roofTufts.visible = t >= tRoof + 1.6;
    grass.forEach((m, n) => { const ta = tRoof + 0.3 + (14 - n) * 0.12; m.visible = t >= ta; if (m.visible) { const k = prog(t, ta, 0.4, ease.back); m.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); } });

    // interior life
    const inT = t >= T0(12);
    pools.forEach(p => (p.visible = inT)); spout.visible = inT;
    stream.visible = t >= T0(17) - 0.2 && t < T0(19);
    if (stream.visible) { const k = prog(t, T0(17), 0.4, ease.out); stream.scale.set(1 + Math.sin(t * 30) * 0.1, 2.9 * k, 1); stream.position.set(0, 3.2 - 2.9 * k, -9.1); }
    bathers.forEach(b => { b.p.visible = inT; b.p.position.set(b.x + Math.sin(t * 0.6 + b.n) * 0.6, -0.85 + Math.sin(t * 2 + b.n) * 0.05, b.z + Math.cos(t * 0.5 + b.n) * 0.5); });
    walkers.forEach(w => { w.p.visible = inT; const u = ((t * 0.07 + w.n * 0.25) % 1); const x = w.n % 2 ? -7.75 : 7.75; w.p.position.set(x, 0.3, lerp(-9, -1, w.n < 2 ? u : 1 - u)); });
    ripples.forEach(rp => { rp.m.visible = inT; const p = (t * 0.55 + rp.ph) % 1; const s = 0.3 + p * 2.4; rp.m.scale.set(s, s, 1); rp.m.material.opacity = 0.55 * (1 - p); });
    const steamIn = t >= T0(12) && t < T0(19) ? 1 : 0;
    steamMain.update(t, steamIn); steamHot.update(t, steamIn);
    outPool.visible = t >= T0(12);
    steamOut.update(t, t >= T0(19) ? 1 : 0);
    const bladeOn = prog(t, T0(14) + 0.1, 0.6) * (t < T0(19) ? 1 : 0) + (t >= T0(13) && t < T0(14) ? 0.12 : 0);
    blades.forEach((b, n) => {
      const th = 0.32 * Math.sin(t * 0.8 + n * 1.3) + 0.12;
      const L = (BH - 0.3) / Math.cos(th);
      b.userData.mesh.scale.y = L;
      if (b.userData.axis === 'x') b.rotation.x = th; else b.rotation.z = th;
      b.visible = bladeOn > 0.01 && inT;
      b.userData.mat.opacity = 0.3 * bladeOn * (0.75 + 0.25 * Math.sin(t * 3 + n));
    });
    lHot.intensity = t >= T0(12) && t < T0(19) ? 40 * st.dark + 6 : 0;
    lCold.intensity = t >= T0(12) && t < T0(19) ? 12 * st.dark + 2 : 0;

    // hybrid wall demo (S8 wobble, S9 core + ties)
    dwall.visible = t >= T0(8) && t < T0(10);
    if (dwall.visible) {
      const coreK = prog(t, T0(9) + 0.2, 0.8, ease.out);
      core.scale.y = Math.max(0.01, coreK); core.position.y = BH * coreK / 2;
      const ex = prog(t, T0(9) + 0.1, 0.6, ease.out) * (1 - prog(t, T0(9) + 3.4, 0.6, ease.inOut));
      const wob = t < T0(9) + 1 ? Math.sin(t * 13) * 0.05 * (1 - coreK) : 0;
      skinF.forEach((m, k) => { m.position.z = 0.65 + ex * (1.6 + (k % 3) * 0.25); m.position.x = Math.sin(t * 9 + k) * wob * 1.2; m.rotation.z = wob * ((k % 2) * 2 - 1); });
      skinB.forEach((m, k) => { m.position.x = Math.sin(t * 9 + k + 1) * wob * 1.2; m.rotation.z = -wob * ((k % 2) * 2 - 1); });
      const tg = prog(t, T0(9) + 1.6, 1.0, ease.out);
      ties.forEach((m, k) => kit.growRod(m, t >= T0(9) + 1.6 ? clamp(tg * 1.5 - (k % 4) * 0.12) : 0));
    }
    warn.position.set(DW.x, TER + BH + 2.2, DW.z); vis(warn, t, T0(8) + 0.3, T0(9) + 0.4); if (warn.visible) pop(warn, t, T0(8) + 0.3);

    // Gus: ice-bath cannonball (S18), sits on the grass roof (S21)
    const g0 = T0(18); let gusOn = false;
    frost.visible = false; gus.scale.setScalar(0.8);
    if (t >= g0 && t < T0(19)) {
      gusOn = true; const u = t - g0;
      if (u < 1.5) { const k = prog(t, g0, 1.5, ease.inOut); gus.position.set(lerp(16, 11.25, k), lerp(3.4, 3.0, k) + Math.sin(k * Math.PI) * 0.5, lerp(-6, -0.6, k)); gus.rotation.set(0, 2.3, 0); gus.userData.flap(t, true); }
      else if (u < 1.75) { const k = prog(t, g0 + 1.5, 0.25, ease.in); gus.position.set(11.25, lerp(3.0, -0.4, k), -0.6); gus.rotation.set(0, 2.3, -1.2 * k); gus.userData.flap(t, false); }
      else if (u < 2.75) { gusOn = false; }
      else {
        const k = prog(t, g0 + 2.75, 0.35, ease.out), pf = prog(t, g0 + 3.5, 0.4, ease.back);
        gus.position.set(11.25 + Math.sin(t * 40) * 0.05 * pf, lerp(-0.3, 1.9, k) + Math.sin(t * 6) * 0.12, -0.6);
        gus.rotation.set(0, -0.6 + Math.sin(t * 3) * 0.2, 0); gus.userData.flap(t, true);
        gus.scale.set(0.8 * (1 + 0.6 * pf), 0.8 * (1 + 0.9 * pf), 0.8 * (1 + 0.9 * pf)); frost.visible = pf > 0.05;
      }
    } else if (t >= T0(21) - 0.1) {
      gusOn = true; const k = prog(t, T0(21) - 0.1, 1.0, ease.out);
      gus.position.set(lerp(-14, -3, k), TER + 0.85 + lerp(9, 0, k), lerp(26, 15, k)); gus.rotation.set(0, 0.9 + (k >= 1 ? Math.sin(t * 2.5) * 0.25 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    splash.update(t, t >= g0 + 1.7 && t < g0 + 2.6 ? 1 : (t >= g0 + 2.75 && t < g0 + 3.3 ? 1 : 0));
    bubBrr.position.set(11.6, 3.1, -0.6); vis(bubBrr, t, g0 + 3.7, T0(19)); if (bubBrr.visible) pop(bubBrr, t, g0 + 3.7);
    bubNext.position.set(-2.6, TER + 2.6, 15); vis(bubNext, t, T0(21) + 0.9, 1e9); if (bubNext.visible) pop(bubNext, t, T0(21) + 0.9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.3 }));
  // S0 hook: skim low over the village road and climb toward the steaming spring
  dir.follow(0, (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-175, -24, k), lerp(2.6, 15, k * k * k), lerp(40, 34, k)], look: [lerp(-140, 0, Math.pow(k, 0.9)), lerp(2.4, 8, k), lerp(44, -5, Math.pow(k, 0.8))] }; });
  dir.add({ t0: T0(1), from: { pos: [-72, 9, 60], look: [-10, 12, -3] }, to: { pos: [-38, 11, 42], look: [0, 10, -3] }, drift: 0.4 })
    .add({ t0: T0(2), from: { pos: [40, 3.6, 74], look: [4, 11, -2] }, to: { pos: [28, 4.6, 62], look: [0, 12, -2] }, push: 0.1, drift: 0.2 })
    .add({ t0: T0(4), orbit: { center: [0, 0, -2], radius: 66, radius2: 50, height: 30, height2: 17, a0: 1.15, a1: 0.05, lookY: 3 }, push: 0 })
    .follow(T0(5), (t, u) => { const k = ease.linear(u), x = lerp(QX + 10, -48, k); return { pos: [x - 16, TER + 7.5 - 2 * k, 12 + 17 - 4 * k], look: [x + 5, TER + 2.5, 8 - 6 * k] }; })
    .add({ t0: T0(6), from: { pos: [QX - 13, TER + 6, QZ + 12], look: [QX - 1, TER + 2.4, QZ] }, to: { pos: [QX + 6, TER + 4.5, QZ + 11], look: [QX + 9, TER + 1.4, QZ + 2] }, push: 0.1, drift: 0.2 })
    .add({ t0: T0(7), orbit: { center: [0, 0, -2], radius: 58, radius2: 42, height: 28, height2: 15, a0: -0.75, a1: 0.35, lookY: 1.5 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [DW.x - 6, TER + 7, DW.z + 14], look: [DW.x, TER + 2.8, DW.z] }, to: { pos: [DW.x + 6, TER + 5, DW.z + 10], look: [DW.x + 1.5, TER + 2.6, DW.z + 0.5] }, push: 0.06, drift: 0.2 })
    .add({ t0: T0(9), orbit: { center: [DW.x, TER, DW.z], radius: 13, radius2: 9.5, height: 7, height2: 3.5, a0: 1.45, a1: 0.25, lookY: 2.7 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, -2], radius: 60, radius2: 46, height: 14, height2: 30, a0: 0.75, a1: -0.95, lookY: 4 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [-44, 17, 22], look: [-8, BH, -6] }, to: { pos: [22, 12, 8], look: [34, BH, -12] }, push: 0, drift: 0.2 })
    .add({ t0: T0(13), from: { pos: [-4, 3.2, 30], look: [-1, 2.6, 0] }, to: { pos: [-3, 2.8, 6.5], look: [0, 2.2, -10] }, ease: ease.cruise, push: 0, drift: 0.12 })
    .add({ t0: T0(15), from: { pos: [-11, 1.3, 3.4], look: [-4, 2.4, -9] }, to: { pos: [6, 1.8, 2.6], look: [4, 2.4, -10] }, push: 0, drift: 0.15 })
    .follow(T0(17), (t, u) => {
      const k = ease.cruise(u);
      const pos = [lerp(-2.2, 0.5, k), lerp(2.4, 3.2, k), lerp(6.4, 5.4, k)];
      const ts = (t - T0(17)) / Math.max(0.1, tThen - T0(17));
      const sweep = clamp((t - tThen + 0.2) / (T1(17) - tThen + 0.3));
      const lookA = [0, 2.0, -10], hot = [-11.25, 0.6, -0.75], cold = [11.25, 0.6, -0.75];
      let look;
      if (sweep <= 0) look = lookA;
      else if (sweep < 0.45) { const q = ease.inOut(sweep / 0.45); look = lookA.map((v, i) => lerp(v, hot[i], q)); }
      else { const q = ease.inOut((sweep - 0.45) / 0.55); look = hot.map((v, i) => lerp(v, cold[i], q)); }
      return { pos, look };
    })
    .add({ t0: T0(18), from: { pos: [3.8, 3.0, 6.0], look: [12.5, 2.2, -3] }, to: { pos: [7.4, 2.0, 4.0], look: [11.25, 1.6, -0.6] }, push: 0, drift: 0.2 })
    .add({ t0: T0(19), from: { pos: [-46, 9.5, 26], look: [-10, 6, -6] }, to: { pos: [12, 52, 50], look: [0, 6, -14] }, ease: ease.cruise, push: 0, drift: 0.35 })
    .add({ t0: T0(20), from: { pos: [-100, 30, 98], look: [0, 6, 0] }, to: { pos: [-38, 14, 50], look: [0, 5, -2] }, push: 0, drift: 0.3 })
    .add({ t0: T0(21), orbit: { center: [-3, TER + 0.6, 15], radius: 11, radius2: 6, height: 4, height2: 1.6, a0: 1.1, a1: -0.9, lookY: 0.6 }, push: 0 });

  // per-frame camera-dependent work: darkness inside the hall, sun follows the action, HUD + caption-band guard
  dir.post.push((t, cam) => {
    const p = cam.position;
    const inside = t >= T0(11) + 3 && p.x > -35 && p.x < 35 && p.z > -25 && p.z < 19 && p.y < BH ? 1 : 0;
    const edge = inside ? clamp((19 - p.z) / 8) : 0;
    st.dark = edge;
    const g = prog(t, T0(20) - 0.3, 1.6);
    hemi.intensity = (1.5 - 0.5 * g) * (1 - 0.78 * st.dark);
    sun.intensity = 2.6 * (1 - 0.3 * st.dark);
    const f = new THREE.Vector3(); cam.getWorldDirection(f);
    const fx = p.x + f.x * 40, fz = p.z + f.z * 40;
    const tx = Math.abs(fx) < 260 ? fx : Math.sign(fx) * 260;
    sun.target.position.set(tx, 0, fz); sun.position.set(tx + 120 + 120 * g, 200 - 140 * g, fz + 140);
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, h.noPop ? 1 : prog(t, h.t0, 0.4, ease.back));
    });
    blades.forEach(b => { const d = b.userData.axis === 'x' ? Math.abs(p.z - b.position.z) : Math.abs(p.x - b.position.x); b.userData.mat.opacity *= clamp((d - 1.2) / 4); });
    bubbles.forEach(b => bandGuard(b, cam, 0.2));
  });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(8), T0(10), T0(14), T0(16), t60, slabT(14) + 0.2, t8, t30, at(/^three/, T0(6)), T0(18) + 1.7, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.filter(h => !h.noPop).forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.45, type: 'thud' }, { t: T0(3) + 0.5, type: 'pop' }, { t: T0(3) + 1.8, type: 'pop' }, { t: T0(8) + 0.3, type: 'ding' },
    { t: T0(9) + 1.6, type: 'ding' }, { t: T0(14) + 0.1, type: 'ding' }, { t: T0(18) + 1.7, type: 'thud' }, { t: T0(18) + 3.7, type: 'pop' }, { t: T0(21) + 0.9, type: 'pop' });
  for (let n = 0; n < 15; n += 3) sfx.push({ t: slabT(n) + 0.3, type: 'thud' });

  scene.add(camera);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`therme-vals: ${courses.length} stone courses, ${blocks.length} tables`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
