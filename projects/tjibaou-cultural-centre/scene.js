// Tjibaou Cultural Centre (Nouméa) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { zPath, slope, zNorth, zSouth, zGarden, X0, instRods, peninsulaGeo, buildCase, greatHut, palm, pine } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: peninsula, lagoon, ocean, Nouméa ----------------
  kit.water(scene, [4000, 4000], [0, -0.8, 0]);
  const sand = new THREE.Mesh(peninsulaGeo(5), kit.mat(0xeadcb8)); sand.position.y = -0.45; sand.receiveShadow = true; scene.add(sand);
  const land = new THREE.Mesh(peninsulaGeo(0), kit.mat(0x9cc77a)); land.position.y = -0.1; land.receiveShadow = true; scene.add(land);
  kit.plane(scene, [1200, 1800], 0x9cc77a, [X0 - 560, -0.1, 300]);                       // mainland
  kit.plane(scene, [2400, 1000], 0xd8d0bd, [0, -0.12, 900]);                              // Nouméa across the lagoon
  kit.city(scene, [-700, 420, 700, 900], { seed: 31, minH: 6, maxH: 50, cell: 26, fill: 0.7 });
  kit.city(scene, [-1100, -300, X0 - 80, 380], { seed: 32, minH: 6, maxH: 34, cell: 26, fill: 0.6 });
  // ridge paving + parking + access road with traffic
  kit.plane(scene, [270, 26], 0xd8cdb6, [0, -0.02, 2]);
  kit.plane(scene, [260, 10], 0x8a8d90, [X0 + 130, 0.0, 48]);
  kit.plane(scene, [40, 30], 0x9a9da0, [-170, 0.0, 38]);
  const rP = rng(4);
  for (let n = 0; n < 14; n++) kit.car(scene, [-185 + (n % 7) * 5, 0, 30 + Math.floor(n / 7) * 14], P.cars[n % 7], Math.PI / 2);
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3) % 7], 0), lane: n % 2 ? 2.4 : -2.4, o: n * 26 + rP() * 10 });
  on(t => cars.forEach(c => { const v = c.lane > 0 ? -14 : 14; const s = X0 + (((c.o + v * t) % 260) + 260) % 260; c.g.position.set(s, 0, 48 + c.lane); c.g.rotation.y = v > 0 ? 0 : Math.PI; }));

  // mangroves along the lagoon shore, palms + pines along both shores
  const mg = kit.mat(0x2f6b3a), rM = rng(12);
  for (let x = X0 + 10; x < 160; x += 7) { if (rM() < 0.3) continue; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rM() * 1.5, 0), mg); m.scale.y = 0.55; m.position.set(x + rM() * 4, 0.2, zSouth(x) + 3 + rM() * 3); m.castShadow = true; scene.add(m); }
  const palms = [], rT = rng(5);
  for (let x = -340; x < -130; x += 9) palms.push(palm(scene, kit, [x + rT() * 3, zSouth(x) - 6 - rT() * 4], 8 + rT() * 4, palms.length));
  for (let x = -120; x < 110; x += 10) palms.push(palm(scene, kit, [x + rT() * 3, zNorth(x) + 7 + rT() * 3], 8 + rT() * 4, palms.length));
  const pines = [];
  for (let x = -330; x < -140; x += 17) pines.push(pine(scene, kit, [x + rT() * 5, zSouth(x) - 16 - rT() * 6], 14 + rT() * 8));
  for (let x = -150; x < 160; x += 26) pines.push(pine(scene, kit, [x + rT() * 6, zNorth(x) + 18 + rT() * 4], 15 + rT() * 8));
  for (let n = 0; n < 16; n++) kit.tree(scene, [-250 + rT() * 120, 0, -20 + rT() * 50], 1.1 + rT() * 0.6);

  // promenade walkers (hook) + canoes on the lagoon + surf on the ocean side
  const strollers = [], rW = rng(9);
  for (let n = 0; n < 40; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), x: -340 + rW() * 220, v: (rW() < 0.5 ? -1 : 1) * (1.2 + rW()), dz: -1 - rW() * 3, ph: rW() * 6 });
  on(t => strollers.forEach(s => { const x = -340 + (((s.x + 340 + s.v * t) % 220) + 220) % 220; s.p.position.set(x, Math.abs(Math.sin(t * 8 + s.ph)) * 0.1, zSouth(x) + s.dz); }));
  const canoes = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 0.8, 1.1], [0x8a5a3a, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.5, 0]);
    kit.box(g, [5, 0.4, 0.5], 0x6b4a32, [0, -0.55, 2.4]);
    kit.box(g, [0.25, 0.25, 2.4], 0x6b4a32, [-1.5, 0, 1.2]); kit.box(g, [0.25, 0.25, 2.4], 0x6b4a32, [1.5, 0, 1.2]);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.5, 3), kit.mat([0xf4f1ea, 0xf2c14e, 0xe8402f][n % 3])); sail.scale.z = 0.12; sail.position.set(0.3, 3.4, 0); sail.castShadow = true; g.add(sail);
    canoes.push({ g, z: 96 + (n % 4) * 16, v: (n % 2 ? 1 : -1) * (5 + n % 3), o: n * 60 });
  }
  on(t => canoes.forEach(c => { c.g.position.set(-360 + (((c.o + c.v * t) % 520) + 520) % 520, Math.sin(t * 2 + c.o) * 0.15, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  const surf = [], foamMat = kit.mat(0xf4fbff, { emissive: 0xffffff, emissiveIntensity: 0.2 });
  for (let n = 0; n < 26; n++) { const f = kit.box(scene, [26 + (n % 3) * 8, 0.12, 1.4], 0, [0, -0.7, 0], { material: foamMat }); f.castShadow = false; surf.push({ f, x: -150 + (n % 13) * 24, o: n * 0.37 }); }

  // ---------------- naive version: glass box with air conditioning ----------------
  const G = { x: 0, z: zPath(0) - 12, w: 130, h: 16, d: 30 };
  const glassG = new THREE.Group(); glassG.position.set(G.x, 0, G.z); scene.add(glassG);
  const glassMat = kit.mat(0x8fb8d6, { unique: true, roughness: 0.15, metalness: 0.2, emissive: 0xff3a10, emissiveIntensity: 0 });
  kit.box(glassG, [G.w, G.h, G.d], 0, [0, 0, 0], { material: glassMat });
  const mull = [];
  for (let x = -G.w / 2; x <= G.w / 2; x += 5) for (const s of [1, -1]) mull.push({ p: [x, G.h / 2, s * (G.d / 2 + 0.1)], s: [0.3, G.h, 0.3] });
  for (let y = 4; y < G.h; y += 4) for (const s of [1, -1]) mull.push({ p: [0, y, s * (G.d / 2 + 0.1)], s: [G.w, 0.25, 0.3] });
  const mullMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x4a5560), mull.length);
  const _o = new THREE.Object3D();
  mull.forEach((m, i) => { _o.position.set(...m.p); _o.scale.set(...m.s); _o.rotation.set(0, 0, 0); _o.updateMatrix(); mullMesh.setMatrixAt(i, _o.matrix); });
  glassG.add(mullMesh);
  const fans = [];
  for (let n = 0; n < 8; n++) {
    const x = -52 + n * 15; kit.box(glassG, [6, 2.2, 6], 0xd9dde1, [x, G.h, 0]);
    const f = new THREE.Group(); f.position.set(x, G.h + 2.3, 0); glassG.add(f);
    for (let k = 0; k < 3; k++) { const b = kit.box(f, [4.8, 0.12, 0.9], 0x3a3f47, [0, 0, 0], { center: true }); b.rotation.y = k * Math.PI / 3; }
    fans.push(f);
  }
  const visitors = kit.crowd(scene, 26, [-24, G.z + 20, 24, G.z + 27], 0, 21);
  const hot = [kit.bubble(scene, 'So hot…', [0, 0, 0], 3.2), kit.bubble(scene, 'Ugh!', [0, 0, 0], 3.2)];
  hot.forEach(b => (b.visible = false));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(10, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false })); sunBall.position.set(12, 92, G.z - 160); scene.add(sunBall);
  const sunHalo = new THREE.Mesh(new THREE.RingGeometry(12, 15, 32), new THREE.MeshBasicMaterial({ color: 0xffb02e, fog: false, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); sunHalo.position.copy(sunBall.position); scene.add(sunHalo);
  const shimmer = [];
  for (let n = 0; n < 22; n++) { const m = kit.box(scene, [0.5, 4, 0.5], 0, [0, 0, 0], { material: kit.mat(0xff7a3a, { unique: true, transparent: true, opacity: 0.6, emissive: 0xff5a1a, emissiveIntensity: 0.6 }) }); m.castShadow = false; shimmer.push(m); }

  // ---------------- the ten cases in three villages ----------------
  const M = {
    rib: kit.mat(0x9a6a45, { unique: true, roughness: 0.8 }),
    heroRib: kit.mat(0x9a6a45, { unique: true, roughness: 0.8, transparent: true }),
    steel: kit.mat(0xdfe4e8, { unique: true, roughness: 0.35, metalness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 }),
    inner: kit.mat(0xd9c7a8, { unique: true }), roof: kit.mat(0x8b8f94), band: kit.mat(0x5a4a3c),
    flap: kit.mat(0x6a5340, { unique: true }),
  };
  M.inner.side = THREE.DoubleSide;
  const heroInner = kit.mat(0xd9c7a8, { unique: true, transparent: true }); heroInner.side = THREE.DoubleSide;
  const caseDefs = [
    { x: -112, H: 20, v: 0 }, { x: -92, H: 24, v: 0 }, { x: -73, H: 22, v: 0 },
    { x: -40, H: 22, v: 1 }, { x: -18, H: 28, v: 1 }, { x: 4, H: 26, v: 1 }, { x: 24, H: 20, v: 1 },
    { x: 70, H: 24, v: 2 }, { x: 91, H: 22, v: 2 }, { x: 110, H: 20, v: 2 },
  ];
  const HERO = 4, C2 = 7;
  const cases = caseDefs.map((d, n) => {
    const R = 5 + (d.H - 20) * 0.35, f = slope(d.x), nl = Math.hypot(f, 1), nx = -f / nl, nz = 1 / nl, off = R + 3;
    const c = { x: d.x - nx * off, z: zPath(d.x) - nz * off, R, H: d.H, rot: -Math.atan(f) };
    const isHero = n === HERO;
    const k = buildCase(scene, kit, c, isHero ? { ...M, rib: M.heroRib } : M, { flaps: isHero, innerMat: isHero ? heroInner : null });
    k.v = d.v; k.n = n; k.c = c; return k;
  });
  const HC = cases[HERO], CC = cases[C2];
  // low buildings behind (path side) + village paving discs
  const lowG = new THREE.Group(); scene.add(lowG);
  for (let x = -120; x < 120; x += 17) {
    if (Math.abs(x - 47) < 12) continue;
    const z = zPath(x) + 11, b = kit.box(lowG, [13, 4.5, 9], 0xeeeae2, [x, 0, z]); b.rotation.y = -Math.atan(slope(x));
    const gl = kit.box(lowG, [13.1, 1.6, 9.1], 0x6d8ea8, [x, 1.4, z], { roughness: 0.3 }); gl.rotation.y = b.rotation.y;
  }
  const villageDisc = [[-92, 0], [-7, 1], [91, 2]].map(([x]) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), kit.mat(0xe9dfc9)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, zPath(x) - 9); m.scale.set(x === -7 ? 58 : 38, 24, 1); m.receiveShadow = true; scene.add(m); return m;
  });
  // covered walkway along the 250 m spine (revealed in S7)
  const walk = [];
  for (let x = -125; x < 125; x += 5) {
    const g = new THREE.Group(); g.position.set(x + 2.5, 0, zPath(x + 2.5) + 2); g.rotation.y = -Math.atan(slope(x + 2.5)); scene.add(g);
    kit.box(g, [5.2, 0.3, 4.6], 0xcfd3d6, [0, 3.6, 0]);
    kit.box(g, [0.25, 3.6, 0.25], 0x7d848b, [0, 0, -2.1]); kit.box(g, [0.25, 3.6, 0.25], 0x7d848b, [0, 0, 2.1]);
    kit.box(g, [5, 0.08, 4], 0xbfae8e, [0, 0, 0]);
    walk.push(g);
  }
  const pathWalkers = [], rPW = rng(17);
  for (let n = 0; n < 34; n++) pathWalkers.push({ p: kit.person(scene, [0, 0, 0]), x: -125 + rPW() * 250, v: (rPW() < 0.5 ? -1 : 1) * (1.3 + rPW()), dz: (rPW() - 0.5) * 3, ph: rPW() * 6 });

  // the traditional great hut (S5)
  const hut = greatHut(scene, kit, [HC.c.x, HC.c.z]);
  const lblHut = kit.label(scene, 'GREAT HUT', [HC.c.x, 21, HC.c.z], 4.2);

  // labels for S6-S7
  const A0 = cases[6];
  const lbl20 = kit.label(scene, '20 m', [A0.c.x, A0.H + 6, A0.c.z], 11);
  const lbl28 = kit.label(scene, '28 m', [HC.c.x, HC.H + 8, HC.c.z], 11);
  const lblVil = kit.label(scene, '3 VILLAGES', [-7, 50, -12], 12);
  const lbl250 = kit.label(scene, '250 m', [0, 0, 0], 4.5);

  // ---------------- climate: heat, two skins, wind ----------------
  const heatMat = kit.mat(0xff4a1a, { unique: true, emissive: 0xff3a0a, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
  const heat = [], rH = rng(23);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rH() * 0.3, 0), heatMat); scene.add(m); heat.push({ m, a: rH() * 6.28, r: rH() * 0.9, y: rH(), s: 0.15 + rH() * 0.25 }); }
  const inside = kit.crowd(scene, 4, [HC.c.x - 3, HC.c.z - 2, HC.c.x + 3, HC.c.z + 2], 0, 41);
  const oven = kit.bubble(scene, 'An oven!', [HC.c.x - 1, 4.6, HC.c.z + 2], 2.2);
  const lblOuter = kit.label(scene, 'OUTER SKIN', [HC.c.x, HC.H + 4, HC.c.z], 3.2);
  const lblInner = kit.label(scene, 'INNER SKIN', [HC.c.x, HC.Hi * 0.45, HC.c.z + HC.ri + 1], 2.2);
  const windMat = kit.mat(0x2fa8ff, { unique: true, emissive: 0x1a8cff, emissiveIntensity: 0.7 });
  const streaks = [], rS = rng(29);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 3.6), windMat); scene.add(m); streaks.push({ m, th: -1.1 + rS() * 2.2, y0: 1 + rS() * 8, o: rS() }); }
  const heroPt = (th, y, k) => { const r = HC.R * k; return HC.g.localToWorld(V3(r * Math.sin(th), y, -r * Math.cos(th))); };
  const windAt = (s, u) => {   // u 0..1 along: ocean -> through slats -> up the gap -> out the top
    if (u < 0.3) { const k = u / 0.3; return heroPt(s.th, s.y0, lerp(5, 0.98, k)); }
    if (u < 0.82) { const k = (u - 0.3) / 0.52; return heroPt(s.th, lerp(s.y0, HC.H * 0.78, k), 0.85 - 0.12 * k); }
    const k = (u - 0.82) / 0.18; return heroPt(s.th, HC.H * 0.78 + k * 10, 0.73 * (1 - k * 0.6));
  };

  // storm: rain, dark sky
  const rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), kit.mat(0xcfe0ee, { emissive: 0x8fb0c8, emissiveIntensity: 0.3 }), 420);
  rainMesh.frustumCulled = false; scene.add(rainMesh);
  const rR = rng(51), rain = [];
  for (let n = 0; n < 420; n++) rain.push([rR() * 110 - 55, rR(), rR() * 110 - 55]);
  const stormTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5d6878'); gr.addColorStop(1, '#a9b2bc'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  const lblWarn = kit.label(scene, '!', [HC.c.x - 20, HC.H + 6, HC.c.z - 12], 7, { color: '#ff4a2e', stroke: '#ffffff' });

  // wind tunnel lab (S13) on the mainland
  const TX = -520, TZ = 120;
  const lab = new THREE.Group(); lab.position.set(TX, 0, TZ); scene.add(lab);
  kit.box(lab, [60, 0.4, 40], 0xd5d8db, [0, -0.2, 0]);
  const tunMat = kit.mat(0xcfe6f5, { unique: true, transparent: true, opacity: 0.22, roughness: 0.1 }); tunMat.depthWrite = false;
  kit.box(lab, [34, 8, 9], 0, [0, 0.2, 0], { material: tunMat }).castShadow = false;
  for (let x = -17; x <= 17; x += 4.25) { kit.box(lab, [0.3, 8.4, 0.3], 0x4a5560, [x, 0, -4.6]); kit.box(lab, [0.3, 0.3, 9.4], 0x4a5560, [x, 8.3, 0]); }
  kit.box(lab, [2, 9, 10], 0x3a3f47, [-18.5, 0, 0]);
  const tfan = new THREE.Group(); tfan.position.set(-17.2, 4.3, 0); lab.add(tfan);
  for (let k = 0; k < 4; k++) { const b = kit.box(tfan, [0.3, 7, 1.4], 0xd9dde1, [0, 0, 0], { center: true }); b.rotation.x = k * Math.PI / 4; }
  kit.box(lab, [3.2, 0.8, 3.2], 0x8a8f96, [0, 0.2, 0]);
  const model = buildCase(lab, kit, { x: 0, z: 0, R: 1.9, H: 6.2, rot: Math.PI / 2 }, { ...M, flap: kit.mat(0x6a5340) }, { flaps: true, small: true, ribs: 9, slat: 0.4 });
  model.g.position.y = 1.0;
  const smoke = [], rK = rng(61), smokeMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), smokeMat); lab.add(m); smoke.push({ m, y: 1.2 + rK() * 6, z: (rK() - 0.5) * 7, o: rK() }); }
  const scientist = kit.person(lab, [3, 0, 7.5]);
  kit.box(lab, [4, 1.1, 1.6], 0xeeeae2, [6, 0, 7]);
  const lblOpen = kit.label(lab, 'BREEZE: OPEN', [0, 11.6, 0], 1.9);
  const lblShut = kit.label(lab, 'STORM: SHUT', [0, 11.6, 0], 1.9, { color: '#ffd9cf' });

  // iroko + steel (S14-S15) on CC
  const termite = new THREE.Group(); scene.add(termite);
  for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0xb07a40)); s.position.x = k * 0.26; s.scale.set(1.2, 0.8, 0.9); termite.add(s); }
  for (let k = 0; k < 6; k++) kit.rod(termite, [0.26 + (k % 3 - 1) * 0.16, 0, 0], [0.26 + (k % 3 - 1) * 0.22, -0.18, (k < 3 ? 1 : -1) * 0.3], 0.025, 0x5a3a1e);
  termite.scale.setScalar(2.2);
  const yuck = kit.bubble(scene, 'Yuck!', [0, 0, 0], 1.6);
  const lblIroko = kit.label(scene, 'IROKO', [0, 0, 0], 1.1);
  const lblSteel = kit.label(scene, 'STAINLESS STEEL', [0, 0, 0], 2.4);
  // palms beside CC to compare the silvery grey
  const greyPalm = [palm(scene, kit, [CC.c.x + CC.R + 5, CC.c.z - CC.R - 4], 11, 3), palm(scene, kit, [CC.c.x - CC.R - 5, CC.c.z - CC.R - 3], 10, 8)];

  // singing huts (S17): expanding rings
  const ringMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.8, transparent: true, opacity: 0.8 });
  const rings = [];
  cases.forEach((k, n) => { for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 40), ringMat); m.rotation.x = Math.PI / 2; m.position.set(k.c.x, k.H * (0.45 + 0.15 * j), k.c.z); scene.add(m); rings.push({ m, k, j, n }); } });
  const hooo = kit.bubble(scene, 'Hoooo~', [0, 0, 0], 9);

  // Gus (S18, S21)
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const TIP = HC.top.clone();
  const fwee = kit.bubble(scene, 'FWEEEE!', [TIP.x - 3, TIP.y + 2.4, TIP.z], 1.7);
  const feathers = []; for (let n = 0; n < 10; n++) { const f = kit.box(scene, [0.35, 0.04, 0.15], 0x8d95a3, [0, 0, 0], { center: true }); feathers.push(f); }
  const lblNext = kit.bubble(scene, 'Next?', [TIP.x + 0.6, TIP.y + 2.6, TIP.z], 1.3);

  // Kanak path garden (S19)
  const gardenPath = [];
  for (let x = -150; x < 150; x += 3) { const m = kit.box(scene, [3.4, 0.08, 2.4], 0xd8c39a, [x, 0, zGarden(x)]); m.castShadow = false; gardenPath.push(m); }
  const plants = [], rG = rng(77);
  const flowerCols = [0xe8402f, 0xf2c14e, 0xff7aa8, 0xffffff];
  for (let x = -140, n = 0; x < 140; x += 7, n++) {
    const side = n % 2 ? 1 : -1, z = zGarden(x) + side * (3 + rG() * 3), kind = n % 4;
    let g;
    if (kind === 0) g = pine(scene, kit, [x, z], 9 + rG() * 5);
    else if (kind === 1) g = palm(scene, kit, [x, z], 6 + rG() * 3, n);
    else { g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.tree(g, [0, 0, 0], 0.7 + rG() * 0.3); for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), kit.mat(flowerCols[(n + k) % 4])); f.position.set((rG() - 0.5) * 2.6, 0.3, (rG() - 0.5) * 2.6); g.add(f); } }
    plants.push({ g, x });
  }
  const gardenWalkers = [];
  for (let n = 0; n < 24; n++) gardenWalkers.push({ p: kit.person(scene, [0, 0, 0]), x: -150 + n * 12.5, v: n % 3 ? 1.3 : -1.1 });
  const lblPath = kit.label(scene, 'THE KANAK PATH', [0, 0, 0], 4.6);

  // titles
  const title = kit.label(scene, 'TJIBAOU CULTURAL CENTRE', [0, 52, -14], 10);
  const sub = kit.label(scene, 'Nouméa · 1998', [0, 35, -14], 7);
  [lblHut, lbl20, lbl28, lblVil, lbl250, oven, lblOuter, lblInner, lblWarn, lblOpen, lblShut, yuck, lblIroko, lblSteel, hooo, fwee, lblNext, lblPath, title, sub].forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const tw20 = at(/^20/, T0(6)) ?? T0(6) + 2, tw28 = at(/^28/, T0(6)) ?? T0(6) + 2.8, twVil = at(/^three/i, T0(6)) ?? T0(6) + 3.6;
  const tw250 = at(/^250/, T0(7)) ?? T0(7) + 1.5, twSilver = at(/silver/i, T0(14)) ?? T0(14) + 4;
  const tBlow = T0(18) + 2.0;
  const BRN = new THREE.Color(0x9a6a45), GRY = new THREE.Color(0xb9b8b2);
  let lastSky = null;
  const rainO = new THREE.Object3D();
  on(t => {
    // sky: golden finale + storm override
    if (scene.background === stormTex && lastSky) scene.background = lastSky;
    const gk = prog(t, T0(20) - 0.2, 1.6); setGolden(gk); lastSky = scene.background;
    const storm = t >= T0(11) && t < T0(13) ? Math.min(prog(t, T0(11), 0.4), 1) : 0;
    if (storm > 0) scene.background = stormTex;
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.45 * storm); sun.intensity = 2.6 * (1 - 0.6 * storm);
    // keep the shadow camera on the action
    const fx = t >= T0(13) && t < T0(14) ? TX : t < T0(1) ? -200 : 0, fz = t >= T0(13) && t < T0(14) ? TZ : 0;
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + 120 * gk, 200 - 140 * gk, fz + 140);

    surf.forEach(s => { const u = ((t * 0.18 + s.o) % 1); s.f.position.set(s.x + Math.sin(s.o * 9) * 6, -0.7, zNorth(s.x) - 40 + u * 34 + storm * 4 * Math.sin(t * 3 + s.o)); s.f.scale.y = 1 + storm * 6; });
    palms.concat(greyPalm).forEach((p, n) => { const a = Math.sin(t * 1.3 + n) * 0.03 + storm * (0.22 + 0.1 * Math.sin(t * 6 + n)); p.rotation.z = a; p.userData.crown.rotation.y = Math.sin(t * 0.8 + n) * 0.2 + storm * Math.sin(t * 9 + n) * 0.3; });

    // S1-S4 glass box
    const boxOn = t >= T0(1) && t < T0(5);
    glassG.visible = boxOn;
    const rise = prog(t, T0(1) + 0.15, 1.1, ease.back), sink = prog(t, T0(4), 1.1, ease.in);
    glassG.scale.y = Math.max(0.001, rise); glassG.position.y = -sink * (G.h + 3);
    fans.forEach((f, n) => (f.rotation.y = t * (6 + n)));
    glassMat.emissiveIntensity = 0.75 * prog(t, T0(3) + 0.2, 1.4) * (t < T0(4) + 0.4 ? 1 : 0);
    visitors.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 1.2 + n) * 1.2; p.position.y = t > T0(3) ? Math.abs(Math.sin(t * 10 + n)) * 0.18 : 0; p.rotation.z = t > T0(3) ? Math.sin(t * 7 + n) * 0.12 : 0; });
    hot.forEach((b, n) => { const v = visitors[3 + n * 9].position; b.position.set(v.x, 2.4, v.z); vis(b, t, T0(3) + 0.8 + n * 0.9, T0(4)); if (b.visible) pop(b, t, T0(3) + 0.8 + n * 0.9); });
    sunBall.visible = sunHalo.visible = t >= T0(3) && t < T0(4); sunHalo.scale.setScalar(1 + 0.12 * Math.sin(t * 6)); sunHalo.lookAt(camera.position);
    shimmer.forEach((m, n) => { m.visible = t >= T0(3) + 0.4 && t < T0(4) + 0.3; const u = ((t * 0.6 + n / 22) % 1); m.position.set(G.x - 55 + (n * 37) % 110, G.h + 3 + u * 12, G.z + ((n * 13) % 24) - 12); m.scale.y = 0.6 + Math.sin(u * Math.PI); m.rotation.z = Math.sin(t * 5 + n) * 0.4; m.material.opacity = 0.6 * Math.sin(u * Math.PI); });

    // S5 great hut, then cases (S6)
    const hutK = prog(t, T0(5) + 0.1, 0.9, ease.back) * (1 - prog(t, T0(6) + 0.2, 0.6));
    hut.visible = hutK > 0.001; hut.scale.set(Math.max(0.01, hutK), Math.max(0.01, hutK), Math.max(0.01, hutK));
    vis(lblHut, t, T0(5) + 0.9, T0(6)); if (lblHut.visible) pop(lblHut, t, T0(5) + 0.9);
    cases.forEach((k, n) => {
      const t0 = T0(6) + 0.15 + n * 0.22;
      const g = prog(t, t0, 0.8, ease.back);
      k.g.visible = t >= t0; k.g.scale.set(1, Math.max(0.01, g), 1);
    });
    lowG.visible = t >= T0(6); lowG.scale.y = Math.max(0.01, prog(t, T0(6) + 1.0, 0.8, ease.out));
    villageDisc.forEach((m, n) => { m.visible = t >= twVil; });
    vis(lbl20, t, tw20, twVil); if (lbl20.visible) pop(lbl20, t, tw20);
    vis(lbl28, t, tw28, twVil); if (lbl28.visible) pop(lbl28, t, tw28);
    vis(lblVil, t, twVil, T0(7)); if (lblVil.visible) pop(lblVil, t, twVil);

    // S7 walkway draws itself along the spine
    walk.forEach((g, n) => { const ta = T0(7) + 0.1 + n / walk.length * 2.6; g.visible = t >= ta; if (g.visible) { const s = prog(t, ta, 0.35, ease.back); g.scale.set(1, Math.max(0.01, s), 1); } });
    pathWalkers.forEach(w => { const x = -125 + (((w.x + 125 + w.v * t) % 250) + 250) % 250; w.p.visible = t >= T0(7) + 1; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.ph)) * 0.1, zPath(x) + 2 + w.dz * 0.5); });
    const pw = walk[21].position; lbl250.position.set(pw.x, 11, pw.z);
    vis(lbl250, t, tw250, T0(8)); if (lbl250.visible) pop(lbl250, t, tw250);

    // S8-S10 heat x-ray, two skins, wind
    const xr = t >= T0(8) && t < T0(10) ? prog(t, T0(8), 0.5) : 0;
    heroInner.opacity = 1 - 0.75 * xr; heroInner.depthWrite = xr < 0.5;
    const ribFade = t >= T0(10) && t < T0(11) ? 0.45 : 0;
    M.heroRib.opacity = 1 - ribFade; M.heroRib.depthWrite = ribFade === 0;
    inside.forEach((p, n) => { p.visible = xr > 0.3 && t < T0(9); p.rotation.z = Math.sin(t * 6 + n) * 0.1; });
    vis(oven, t, T0(8) + 1.4, T0(9)); if (oven.visible) pop(oven, t, T0(8) + 1.4);
    const heatK = t >= T0(8) && t < T0(9) ? prog(t, T0(8) + 0.3, 1.5) : 0;
    const vent = t >= T0(10) && t < T0(11) ? prog(t, T0(10) + 1.0, 2.5) : 0;
    heat.forEach((h, n) => {
      const on = heatK > 0 ? n / heat.length < heatK : vent > 0 && vent < 1;
      h.m.visible = on; if (!on) return;
      const u = (h.y + t * h.s) % 1;
      let y = u * HC.Hi * 0.95, r = h.r * HC.ri * 0.9;
      if (vent > 0) { y = (h.y * 0.5 + vent * 1.2) * HC.H; r = HC.ri * 0.5 * (1 - vent); }
      h.m.position.set(HC.c.x + Math.cos(h.a + t * 0.5) * r, y, HC.c.z + Math.sin(h.a + t * 0.5) * r);
    });
    const peel = t >= T0(9) && t < T0(10) ? Math.sin(prog(t, T0(9) + 0.1, D(9) + 0.05) * Math.PI) : 0;
    HC.ribsG.scale.set(1 + 0.3 * peel, 1, 1 + 0.3 * peel);
    vis(lblOuter, t, T0(9) + 0.2, T0(10)); if (lblOuter.visible) pop(lblOuter, t, T0(9) + 0.2);
    vis(lblInner, t, T0(9) + 0.5, T0(10)); if (lblInner.visible) pop(lblInner, t, T0(9) + 0.5);
    streaks.forEach((s, n) => {
      const on = t >= T0(10) && t < T0(11);
      s.m.visible = on; if (!on) return;
      const u = (s.o + (t - T0(10)) * 0.32) % 1, a = windAt(s, u), b = windAt(s, Math.min(1, u + 0.02));
      s.m.position.copy(a); s.m.lookAt(b);
    });

    // louvres (hero): open in breeze (S10), flap in storm (S11), slam shut (S12), stay shut
    let open = 0.15;
    if (t >= T0(10) && t < T0(11)) open = 1.1;
    else if (t >= T0(11) && t < T0(12)) open = 0.9 + 0.25 * Math.sin(t * 14);
    else if (t >= T0(12) && t < T0(13)) open = 0.9 * (1 - prog(t, T0(12) + 0.05, 0.35, ease.out));
    else if (t >= T0(13)) open = 0;
    HC.flaps.forEach((f, n) => (f.rotation.x = open * (1 + 0.08 * Math.sin(n))));
    // rain
    rainMesh.visible = storm > 0;
    if (storm > 0) {
      rain.forEach(([x, y, z], i) => { const yy = 40 - (((y * 40) + t * 38) % 40); rainO.position.set(HC.c.x + x + yy * 0.3, yy, HC.c.z + z); rainO.rotation.set(0, 0, 0.3); rainO.updateMatrix(); rainMesh.setMatrixAt(i, rainO.matrix); });
      rainMesh.instanceMatrix.needsUpdate = true;
    }
    vis(lblWarn, t, T0(11) + 0.4, T0(12)); if (lblWarn.visible) pop(lblWarn, t, T0(11) + 0.4);

    // S13 wind tunnel: breeze then gale
    const gale = prog(t, T0(13) + D(13) * 0.5, 0.6);
    tfan.rotation.x = (t - T0(13)) * lerp(5, 22, gale);
    model.flaps.forEach(f => (f.rotation.x = lerp(1.1, 0, gale)));
    model.g.rotation.y = Math.PI / 2 + Math.sin(t * 0.6) * 0.15;
    smoke.forEach(s => { const u = (s.o + (t - T0(13)) * lerp(0.3, 1.1, gale)) % 1, x = -16 + u * 32; const bump = Math.exp(-x * x / 8) * (s.z * s.z < 6 ? 2.2 : 0.6); s.m.position.set(x, s.y + bump * Math.sign(s.y - 3.5 || 1), s.z); s.m.scale.x = 1 + gale * 1.5; s.m.visible = t >= T0(13) && t < T0(14); });
    scientist.rotation.y = Math.sin(t * 2) * 0.3;
    vis(lblOpen, t, T0(13) + 0.4, T0(13) + D(13) * 0.5); if (lblOpen.visible) pop(lblOpen, t, T0(13) + 0.4);
    vis(lblShut, t, T0(13) + D(13) * 0.5 + 0.3, T0(14)); if (lblShut.visible) pop(lblShut, t, T0(13) + D(13) * 0.5 + 0.3);

    // S14 iroko ribs regrow on CC, termite bounces, colour fades to grey; S15 steel
    if (t >= T0(14) && t < T0(15)) { const g = prog(t, T0(14) + 0.1, 1.2, ease.out); CC.ribsG.scale.set(1, Math.max(0.01, g), 1); }
    else CC.ribsG.scale.set(1, 1, 1);
    const grey = prog(t, twSilver - 0.3, 1.4);
    M.rib.color.copy(BRN).lerp(GRY, grey); M.heroRib.color.copy(M.rib.color);
    greyPalm.forEach(p => (p.visible = t >= T0(6)));
    const tb = CC.ptY(5, 1.6, 1.0), tbw = CC.g.localToWorld(tb.clone());
    const tStart = T0(14) + 1.2, tHit = T0(14) + 2.3;
    termite.visible = t >= tStart && t < T0(15);
    if (termite.visible) {
      if (t < tHit) { const k = prog(t, tStart, tHit - tStart, ease.linear); termite.position.set(tbw.x + 0.2, 0.3 + k * 1.2, tbw.z - 0.6); termite.rotation.set(0, Math.PI / 2, Math.PI / 2 * 0.0); }
      else { const k = (t - tHit); termite.position.set(tbw.x + 0.2 + k * 1.2, 1.5 + k * 3 - k * k * 6, tbw.z - 0.6 - k * 4); termite.rotation.set(k * 8, Math.PI / 2, k * 5); if (termite.position.y < 0) termite.visible = false; }
    }
    yuck.position.set(tbw.x - 0.6, 2.8, tbw.z - 0.8); vis(yuck, t, tHit, tHit + 1.6); if (yuck.visible) pop(yuck, t, tHit);
    lblIroko.position.set(tbw.x - 0.5, 4.4, tbw.z - 1); vis(lblIroko, t, T0(14) + 0.5, tHit); if (lblIroko.visible) pop(lblIroko, t, T0(14) + 0.5);
    const steelK = prog(t, T0(15) + 0.2, D(15) * 0.75, ease.linear);
    cases.forEach(k => {
      k.steelG.visible = t >= T0(15);
      const full = t >= T1(15) + 0.1 || k !== CC;
      const f = full ? 1 : steelK;
      k.tubeMesh.count = Math.max(0, Math.round(k.tubeMesh.userData.n * f)); k.tieMesh.count = Math.max(0, Math.round(k.tieMesh.userData.n * clamp(f * 1.2 - 0.2)));
    });
    M.steel.emissiveIntensity = t >= T0(15) && t < T0(16) ? 0.35 * (1 + Math.sin(t * 9)) : 0;
    lblSteel.position.set(CC.c.x, CC.H * 0.72 + 4, CC.c.z - CC.R - 2); vis(lblSteel, t, T0(15) + 0.4, T0(16)); if (lblSteel.visible) pop(lblSteel, t, T0(15) + 0.4);

    // S17 singing rings
    rings.forEach(r => {
      const on = t >= T0(17) && t < T0(18);
      r.m.visible = on; if (!on) return;
      const u = ((t - T0(17)) * 0.8 + r.j / 3 + r.n * 0.13) % 1;
      const s = r.k.R * (0.8 + u * 1.6); r.m.scale.set(s, s, 1);
    });
    ringMat.opacity = 0.8; ringMat.emissiveIntensity = 0.8;
    hooo.position.set(HC.top.x + 2, HC.top.y + 5, HC.top.z); vis(hooo, t, T0(17) + 1.0, T0(18)); if (hooo.visible) pop(hooo, t, T0(17) + 1.0);

    // S18 Gus nap + blown off; S21 perch
    let gOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gOn = true;
      if (t < tBlow) { const k = prog(t, T0(18), 1.1, ease.out); gus.position.set(TIP.x + lerp(14, 0, k), TIP.y + 0.15 + lerp(8, 0, k), TIP.z + lerp(-10, 0, k)); gus.rotation.set(0, -2.4, 0); gus.userData.flap(t, k < 0.98); if (k >= 0.98) gus.position.y += Math.sin(t * 3) * 0.05; }
      else { const k = t - tBlow; gus.position.set(TIP.x + k * 7, TIP.y + 0.15 + k * 2.5 - k * k * 2, TIP.z - k * 3); gus.rotation.set(k * 9, -2.4, k * 6); gus.userData.flap(t, true); }
    } else if (t >= T0(21) - 0.05) {
      gOn = true; gus.position.set(TIP.x, TIP.y + 0.15 + Math.abs(Math.sin(t * 5)) * 0.15, TIP.z); gus.rotation.set(0, -2.4 + Math.sin(t * 2) * 0.35, 0); gus.userData.flap(t, false);
    }
    gus.visible = gOn;
    vis(fwee, t, tBlow - 0.25, T0(19)); if (fwee.visible) pop(fwee, t, tBlow - 0.25);
    feathers.forEach((f, n) => { const k = t - tBlow; f.visible = t >= T0(18) && k > 0 && k < 1.6; const a = n * 2.4; f.position.set(TIP.x + k * 5 + Math.cos(a) * k * 2, TIP.y + 0.6 + k * (1 + n % 3) - k * k * 1.5, TIP.z + Math.sin(a) * k * 2); f.rotation.set(k * 7 + n, n, k * 5); });

    // S19 Kanak path garden
    plants.forEach((p, n) => { const ta = T0(19) + 0.3 + (p.x + 140) / 280 * 3.2; p.g.visible = t >= ta; if (p.g.visible) { const s = Math.max(0.01, prog(t, ta, 0.5, ease.back)); p.g.scale.set(s, s, s); } });
    gardenPath.forEach((m, n) => (m.visible = t >= T0(19) + n / gardenPath.length * 2));
    gardenWalkers.forEach(w => { const x = -150 + (((w.x + 150 + w.v * t) % 300) + 300) % 300; w.p.visible = t >= T0(19) + 1; w.p.position.set(x, 0, zGarden(x)); });
    lblPath.position.set(40, 6.5, zGarden(40)); vis(lblPath, t, T0(19) + 1.4, T0(20)); if (lblPath.visible) pop(lblPath, t, T0(19) + 1.4);

    // S20-S21 titles
    vis(title, t, T0(20) + 0.5, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.5);
    vis(sub, t, T0(20) + 1.1, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.1);
    vis(lblNext, t, T0(21) + 0.5, 1e9); if (lblNext.visible) pop(lblNext, t, T0(21) + 0.5);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const H = HC.c, hx = H.x, hz = H.z, R = HC.R, T = TIP, cc = CC.c;
  const ocean = (k, th, d, y) => k.g.localToWorld(V3(d * Math.sin(th), y, -d * Math.cos(th))).toArray();
  dir.add({ t0: 0, from: { pos: [-330, 3.2, zSouth(-330) + 3], look: [-260, 4, zSouth(-260) - 8] }, to: { pos: [-170, 5.5, zSouth(-170) + 4], look: [-60, 9, 0] }, ease: ease.linear, push: 0, drift: 0.12 })   // S0 shore fly
    .add({ t0: T0(1), from: { pos: [-95, 26, G.z + 95], look: [-5, 8, G.z] }, to: { pos: [-40, 16, G.z + 50], look: [0, 10, G.z] }, push: 0.12, drift: 0.45 })                                      // S1-2 box
    .add({ t0: T0(3), from: { pos: [34, 3, G.z + 52], look: [8, 18, G.z - 20] }, to: { pos: [10, 3.5, G.z + 40], look: [4, 20, G.z - 20] }, push: 0.05, drift: 0.2 })                         // S3 heat
    .add({ t0: T0(4), from: { pos: [hx + 46, 16, hz + 46], look: [hx, 6, hz] }, to: { pos: [hx + 14, 6, hz + 19], look: [hx, 9, hz] }, push: 0.08, drift: 0.55 })                                // S4-5 great hut
    .add({ t0: T0(6), orbit: { center: [-5, 0, -12], radius: 165, radius2: 130, height: 34, height2: 56, a0: 2.55, a1: 3.55, lookY: 14 }, push: 0 })                                               // S6 ten cases
    .add({ t0: T0(7), from: { pos: [-140, 8, zPath(-140) + 5], look: [-95, 5, zPath(-95) + 1] }, to: { pos: [-48, 9, zPath(-48) + 5.5], look: [10, 7, zPath(10)] }, ease: ease.linear, push: 0, drift: 0.1 }) // S7 spine
    .add({ t0: T0(8), from: { pos: [hx + 7, 4.5, hz + 22], look: [hx, 6, hz] }, to: { pos: [hx + 13, 15, hz + 40], look: [hx, 14, hz] }, push: 0.05, drift: 0.3 })                               // S8-9 x-ray, skins
    .add({ t0: T0(10), from: { pos: ocean(HC, 0.55, 40, 7), look: [hx, 10, hz] }, to: { pos: ocean(HC, 0.3, 30, 19), look: [hx, 15, hz] }, push: 0.05, drift: 0.2 })                                // S10 wind
    .add({ t0: T0(11), from: { pos: ocean(HC, -0.55, 48, 24), look: [hx + 8, 13, hz] }, to: { pos: ocean(HC, -0.3, 36, 20), look: [hx + 4, 14, hz] }, push: 0.05, drift: 0.2 }) // S11 storm
    .add({ t0: T0(12), from: { pos: ocean(HC, 2.6, HC.ri + 9, 3.2), look: ocean(HC, 2.45, HC.ri, 1.6) }, to: { pos: ocean(HC, 2.4, HC.ri + 5.5, 2.3), look: ocean(HC, 2.45, HC.ri, 1.5) }, push: 0, drift: 0.2 }) // S12 louvres
    .add({ t0: T0(13), orbit: { center: [TX, 0, TZ], radius: 17, radius2: 13, height: 6.5, height2: 5, a0: 0.55, a1: -0.45, lookY: 3.8 }, push: 0 })                                                  // S13 tunnel
    .add({ t0: T0(14), from: { pos: ocean(CC, 0.55, CC.R + 6.5, 2.4), look: ocean(CC, 0.05, CC.R, 2.4) }, to: { pos: ocean(CC, 0.15, CC.R + 26, 19), look: [cc.x, 12, cc.z] }, push: 0, drift: 0.4 }) // S14-15 iroko + steel
    .add({ t0: T0(16), from: { pos: ocean(HC, 0.15, R + 3.5, 2), look: ocean(HC, 0, R - 1, 10) }, to: { pos: [hx + 40, 52, hz - 70], look: [hx + 15, 14, hz] }, push: 0, drift: 0.2 }) // S16-17 fly up, sing
    .add({ t0: T0(18), from: { pos: [T.x + 13, T.y + 3.5, T.z - 11], look: [T.x, T.y, T.z] }, to: { pos: [T.x + 8, T.y + 1.6, T.z - 8], look: [T.x + 2, T.y + 0.3, T.z - 1] }, push: 0, drift: 0.3 })  // S18 Gus
    .add({ t0: T0(19), from: { pos: [-95, 3.5, zGarden(-95) + 9], look: [-45, 3, zGarden(-45)] }, to: { pos: [5, 4.5, zGarden(5) + 9], look: [55, 4, zGarden(55)] }, ease: ease.linear, push: 0, drift: 0.12 }) // S19 garden
    .add({ t0: T0(20), from: { pos: [115, 12, -92], look: [-5, 26, -14] }, to: { pos: [28, 22, -125], look: [-5, 32, -14] }, ease: ease.inOut, push: 0, drift: 0.15 })                              // S20 hero
    .add({ t0: T0(21), orbit: { center: [T.x, T.y, T.z], radius: 8, radius2: 6, height: 2.6, height2: 2.0, a0: 2.0, a1: 3.4, lookY: 0.9 }, push: 0 });                                           // S21 Gus perch

  const nums = [tw20, tw28, twVil, tw250];
  dir.punch([T0(2), T0(4), T0(8), T0(12), tHitPunch(), tBlow, T0(20) + 0.5, ...nums].filter(x => x != null).map(t => ({ t, amount: 6 })));
  function tHitPunch() { return T0(14) + 2.3; }

  // ---------------- framing checks (logged, not fatal) ----------------
  scene.updateMatrixWorld(true);
  const occ = []; cases.forEach(k => k.g.traverse(o => o.isMesh && occ.push(o))); palms.forEach(p => p.traverse(o => o.isMesh && occ.push(o)));
  const update = t => updaters.forEach(f => f(t));
  const check = (name, tt, target) => { update(tt); dir.apply(tt); scene.updateMatrixWorld(true); const o = occ.filter(m => { let v = true; m.traverseAncestors(a => { if (!a.visible) v = false; }); return v && m.visible; }); if (!kit.isClear(o, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  check('gus-land', T0(18) + 1.5, TIP.toArray());
  check('gus-perch', T0(21) + 1, TIP.toArray());
  check('louvres', T0(12) + 0.3, ocean(HC, 2.45, HC.ri, 1.6));
  check('hut', T0(5) + 2, [hx, 8, hz]);
  update(0);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.8, T0(5) + 0.9, tw20, tw28, twVil, tw250, T0(8) + 1.4, T0(9) + 0.2, T0(9) + 0.5, T0(13) + 0.4, T0(14) + 0.5, T0(14) + 2.3, T0(15) + 0.4, T0(17) + 1.0, tBlow - 0.25, T0(19) + 1.4, T0(21) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.3, type: 'thud' }, { t: T0(4) + 0.9, type: 'thud' }, { t: T0(12) + 0.3, type: 'thud' }, { t: T0(5), type: 'ding' }, { t: T0(15) + 0.3, type: 'ding' }, { t: T0(20) + 0.5, type: 'ding' });

  console.error(`tjibaou: ${cases.length} cases, ${dir.shots.length} shots, ${walk.length} walkway bays`);
  return { director: dir, update, sfx };
}
