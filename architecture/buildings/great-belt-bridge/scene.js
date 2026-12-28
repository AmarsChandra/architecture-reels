// Great Belt Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 4 m. East Bridge along X: Sprogø (west) at -X, Zealand (east) at +X; the shipping channel runs along Z.
// Towers at x = ±XT (1,624 m span), anchor blocks at x = ±XA, approach viaducts beyond. Protection islands ring the
// anchors and the five nearest approach piers. A map diorama of the whole strait sits at DIO (1 unit = 50 m there).
import { XT, XA, TH, DY, DD, DW, LZ, TT, AY, NSEG, SEGL, PIER_STEP, cableY, roadY, sea, chop, withFollow, placeHud, setRod,
  mergedRods, mergedBoxes, curveTube, deckGeo, miniCar, ship, gull, islandGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  scene.fog.near = 320; scene.fog.far = 1300;

  const CONC = 0xd8d2c6, CONC2 = 0xc5beb1, DECKC = 0xc9ced2, WATER = 0x5f9fc0;
  const world = new THREE.Group(); scene.add(world);

  // ---------------- sea + chop ----------------
  sea(scene, WATER);
  const chopM = chop(scene, 0x6aa6c4, 240, 60);
  const chopAt = { x: 0, z: 0 };

  // ---------------- coasts: Sprogø (west), Zealand (east) ----------------
  const grassM = kit.mat(0x9cc27a), beachM = kit.mat(0xd9c9a0);
  const rI = rng(5);
  { const g = new THREE.Mesh(islandGeo(150, 260, 1.2, 14, 14, rI), grassM); g.material.side = THREE.DoubleSide; g.position.set(-1060, -0.6, 40); world.add(g); }
  kit.box(world, [700, 1.4, 3000], 0, [1300, -0.8, 0], { material: grassM });
  kit.box(world, [12, 1.0, 3000], 0, [952, -0.75, 0], { material: beachM });
  kit.city(world, [990, -500, 1300, -30], { seed: 4, minH: 2.5, maxH: 9, cell: 9, fill: 0.55 });
  kit.city(world, [990, 30, 1300, 500], { seed: 8, minH: 2.5, maxH: 9, cell: 9, fill: 0.55 });
  for (let n = 0; n < 120; n++) { const x = 965 + rI() * 300, z = (rI() - 0.5) * 900; if (Math.abs(z) < 14) continue; kit.tree(world, [x, 0, z], 1.4 + rI()); }
  // Sprogø lighthouse
  kit.box(world, [3, 10, 3], 0xf4f1ea, [-1000, 0.6, 60]); kit.box(world, [3.4, 2, 3.4], 0xd8452f, [-1000, 10.6, 60]);

  // ---------------- towers ----------------
  const concM = kit.mat(CONC), conc2M = kit.mat(CONC2);
  const legGeo = new THREE.CylinderGeometry(0.85, 1.6, TH, 4); legGeo.rotateY(Math.PI / 4); legGeo.translate(0, TH / 2, 0);
  const beamYs = [DY - DD - 1.2, 40, TH - 1.2];
  function buildTower(x) {
    const g = new THREE.Group(); g.position.set(x, 0, 0); world.add(g);
    kit.box(g, [12, 2.4, 20], CONC2, [0, -1.6, 0]);                         // caisson top
    const legs = [-LZ, LZ].map(z => { const m = new THREE.Mesh(legGeo, concM); m.position.set(0, 0.6, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; });
    const beams = beamYs.map(y => kit.box(g, [2.2, 2.2, 2 * LZ], 0, [0, y - 1.1, 0], { material: conc2M }));
    const saddles = [-LZ, LZ].map(z => kit.box(g, [2.2, 1.2, 1.8], 0x8e959c, [0, TH, z]));
    const collar = new THREE.Group(); g.add(collar);
    for (const z of [-LZ, LZ]) { kit.box(collar, [3.6, 2.0, 3.6], 0x8a6a4a, [0, 0, z]); kit.box(collar, [4.6, 0.2, 4.6], 0x6b5136, [0, 2.0, z]); for (let k = 0; k < 3; k++) kit.person(collar, [-1.2 + k * 1.2, 2.1, z + (k - 1) * 0.8], 0.32); }
    const set = k => {
      const h = Math.max(0.02, k);
      legs.forEach(m => { m.scale.y = h; m.visible = k > 0.005; });
      const top = 0.6 + TH * h;
      beams.forEach((b, i) => (b.visible = top >= beamYs[i] + 0.1 && k > 0.005));
      saddles.forEach(s => (s.visible = k >= 0.999));
      collar.visible = k > 0.005 && k < 0.999; collar.position.y = top - 2.0;
    };
    return { g, set, x };
  }
  const towers = [buildTower(-XT), buildTower(XT)];

  // ---------------- anchor blocks (east one has a cutaway for S14) ----------------
  const anchors = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * (XA + 4), 0, 0); world.add(g);
    const parts = {};
    parts.floor = kit.box(g, [22, 2, 24], CONC2, [0, -0.6, 0]);
    parts.back = kit.box(g, [22, 16, 2], CONC, [0, 0, -11]);
    parts.front = kit.box(g, [22, 16, 2], CONC, [0, 0, 11]);
    parts.endIn = kit.box(g, [2, 16, 24], CONC, [-s * 10, 0, 0]);
    parts.endOut = kit.box(g, [2, 16, 24], CONC, [s * 10, 0, 0]);
    parts.roof = kit.box(g, [22, 1.4, 24], CONC2, [0, 15.4, 0]);
    // cable entry housings
    for (const z of [-LZ, LZ]) { const m = kit.box(g, [4, 3, 2.4], CONC2, [-s * 10.5, AY - 2.2, z]); m.rotation.z = s * 0.35; }
    g.visible = false; return { g, parts, s };
  });
  const cutA = anchors[1];
  // interior of the east block: ballast layers + strand fan + falling ballast
  const ballastSand = kit.box(cutA.g, [18, 1, 20], 0xe0c27a, [0, 0.4, 0]); ballastSand.visible = false;
  const ballastOre = kit.box(cutA.g, [18, 1, 20], 0x7a3b2e, [0, 0.4, 0]); ballastOre.visible = false;
  const fanM = kit.mat(0xd8dee4, { metalness: 0.4, roughness: 0.4, emissive: 0x556677, emissiveIntensity: 0.3 });
  const fan = new THREE.Group(); world.add(fan); fan.visible = false;
  { const rods = []; const AX = XA - 6;
    for (const z of [-LZ, LZ]) for (let k = 0; k < 37; k++) { const a = k / 37 * Math.PI * 2, rr = Math.sqrt((k + 0.5) / 37); rods.push([[AX, AY - 1.5, z], [XA + 11, 3 + 5.5 + Math.sin(a) * rr * 5, z + Math.cos(a) * rr * 3.2]]); }
    fan.add(mergedRods(rods, 0.13, fanM)); }
  const grains = []; { const gm = [kit.mat(0xe0c27a), kit.mat(0x7a3b2e)]; for (let n = 0; n < 220; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), gm[n % 2]); m.visible = false; world.add(m); grains.push({ m, ph: (n * 0.137) % 1, x: (n * 37 % 100) / 100, z: (n * 61 % 100) / 100 }); } }

  // ---------------- cables, hangers, deck ----------------
  const cablePts = z => { const a = []; for (let x = -XA + 4; x <= XA - 4 + 0.01; x += 4) a.push([x, cableY(x), z]); a[0][0] = -XA + 3; a[a.length - 1][0] = XA - 3; return a; };
  const cableM = kit.mat(0x9aa3ab, { metalness: 0.3, roughness: 0.5 });
  const cables = [-LZ, LZ].map(z => { const m = curveTube(cablePts(z), 0.42, cableM, 340); world.add(m); m.visible = false; return m; });
  const hangerRods = [];
  for (let i = 0; i < NSEG; i += 2) {
    const x = -XA + (i + 0.5) * SEGL; if (Math.abs(Math.abs(x) - XT) < 3 || Math.abs(x) > XA - 8) continue;
    for (const z of [-LZ, LZ]) hangerRods.push([[x, DY + 0.1, z], [x, cableY(x), z]]);
  }
  const hangers = mergedRods(hangerRods, 0.07, kit.mat(0x7d858c)); world.add(hangers); hangers.visible = false;
  const segGeo = deckGeo(SEGL - 0.05), deckM = kit.mat(DECKC);
  const segs = [];
  for (let i = 0; i < NSEG; i++) { const m = new THREE.Mesh(segGeo, deckM); m.castShadow = m.receiveShadow = true; const x = -XA + (i + 0.5) * SEGL; m.position.set(x, DY - 0.5 * DD, 0); m.userData.x = x; world.add(m); m.visible = false; segs.push(m); }
  const deckTop = new THREE.Group(); world.add(deckTop); deckTop.visible = false;
  { const dt = [[[2 * XA, 0.06, DW - 1.6], [0, DY + 0.0, 0], 0]];
    const marks = []; for (let x = -XA; x < XA; x += 3) for (const z of [-1.1, 1.1]) marks.push([[1.4, 0.07, 0.12], [x, DY + 0.05, z], 0]);
    const rails = []; for (const z of [-DW / 2 + 0.05, DW / 2 - 0.05]) { rails.push([[2 * XA, 0.12, 0.12], [0, DY + 0.85, z], 0]); for (let x = -XA; x < XA; x += 1.6) rails.push([[0.1, 0.85, 0.1], [x, DY + 0.0, z], 0]); }
    rails.push([[2 * XA, 0.4, 0.3], [0, DY, 0], 0]);
    deckTop.add(mergedBoxes(dt, kit.mat(0x5e6268))); deckTop.add(mergedBoxes(marks, kit.mat(0xf1efe8))); deckTop.add(mergedBoxes(rails, kit.mat(0xb7bec4))); }

  // ---------------- approach viaducts beyond the anchors ----------------
  const approach = new THREE.Group(); world.add(approach); approach.visible = false;
  const piersX = [];
  for (const s of [-1, 1]) {
    const dl = [], pl = [];
    for (let x = XA + 16; x < 1000; x += PIER_STEP) {
      const xs = s * x, y = roadY(xs);
      pl.push([[3.4, y - 1.2, 6], [xs, (y - 1.2) / 2 - 0.4, 0], 0]);
      pl.push([[4.4, 1.0, 8.2], [xs, y - 1.6, 0], 0]);
      if (x < XA + 16 + 5 * PIER_STEP) piersX.push(xs);
      const x2 = x + PIER_STEP, y2 = roadY(s * x2);
      dl.push([[PIER_STEP, 1.2, DW - 0.4], [s * (x + PIER_STEP / 2), (y + y2) / 2 - 0.6, 0], 0]);
    }
    dl.push([[22, 1.2, DW - 0.4], [s * (XA + 5), DY - 0.6, 0], 0]);
    approach.add(mergedBoxes(pl, concM)); approach.add(mergedBoxes(dl, deckM));
    const tops = []; for (let x = XA - 6; x < 1000; x += 1.6) tops.push([[0.1, 0.8, 0.1], [s * x, roadY(s * x), DW / 2 - 0.25], 0], [[0.1, 0.8, 0.1], [s * x, roadY(s * x), -DW / 2 + 0.25], 0]);
    approach.add(mergedBoxes(tops, kit.mat(0xb7bec4)));
  }
  // the 5 nearest approach piers get islands: 3 west, 2 east (sorted by |x|)
  const protPiers = [-(XA + 16), -(XA + 16 + PIER_STEP), -(XA + 16 + 2 * PIER_STEP), XA + 16, XA + 16 + PIER_STEP];

  // ---------------- protection islands ----------------
  const islM = kit.mat(0xcdb98c, { roughness: 0.95 }), rockM = kit.mat(0x8d8a84), islGrass = kit.mat(0x9fc47e);
  islM.side = THREE.DoubleSide;
  const islands = [];
  const mkIsland = (x, rx, rz, seed) => {
    const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, 0); world.add(g);
    const geo = islandGeo(rx, rz, 1.6, 9, 12, r); const m = new THREE.Mesh(geo, islM); m.receiveShadow = true; m.castShadow = true; g.add(m);
    const gr = new THREE.Mesh(islandGeo(rx * 0.6, rz * 0.6, 1.75, 0.01, 12, rng(seed)), islGrass); gr.material.side = THREE.DoubleSide; g.add(gr);
    const rocks = []; const top = geo.userData.top;
    for (let k = 0; k < top.length; k++) { const A = top[k], B = top[(k + 1) % top.length]; for (let j = 0; j < 4; j++) { const f = j / 4, x2 = lerp(A[0], B[0], f), z2 = lerp(A[1], B[1], f); const sc = 1.4 + r() * 1.4; rocks.push([[sc, sc * 0.7, sc], [x2 * 1.08, 0.7, z2 * 1.08], r() * 3]); } }
    g.add(mergedBoxes(rocks, rockM));
    g.userData.top = top; g.visible = false; islands.push(g); return g;
  };
  const islandAW = mkIsland(-(XA + 4), 30, 24, 11), islandAE = mkIsland(XA + 4, 30, 24, 12);
  const pierIslands = protPiers.map((x, i) => mkIsland(x, 11, 10, 20 + i));
  const islandOrder = [islandAE, pierIslands[3], pierIslands[4], islandAW, pierIslands[0], pierIslands[1], pierIslands[2]];

  // ---------------- naive low bridge (S1-S2) ----------------
  const naive = new THREE.Group(); world.add(naive); naive.visible = false;
  const naivePiers = [];
  const pierRed = kit.mat(0xb9ab95, { unique: true, emissive: 0xff2a10, emissiveIntensity: 0 });
  for (let x = -600; x <= 600; x += 30) { const g = new THREE.Group(); g.position.set(x, -0.6, 0); naive.add(g); kit.box(g, [2.6, 6, 5], 0, [0, 0, 0], { material: pierRed }); kit.box(g, [3.2, 0.6, 6], 0xa1937c, [0, 6, 0]); naivePiers.push({ g, x }); }
  const naiveDeck = kit.box(naive, [1, 1.0, 6.4], 0x9aa1a8, [0, 6.0, 0]);
  const naiveCars = []; for (let n = 0; n < 12; n++) { const c = miniCar(kit, naive, P.cars[n % 7]); c.position.y = 7; naiveCars.push({ c, x0: -600 + n * 37, lane: n % 2 ? 1.3 : -1.3 }); }

  // ---------------- ships ----------------
  const hulls = [0x2c3e50, 0x7a2f2f, 0x2f5d7c, 0x3d4a3a, 0x4a3d5c, 0x23384a];
  const traffic = [[-80, 1, 0.0], [60, -1, 0.35], [-20, 1, 0.6], [110, -1, 0.82], [-130, 1, 0.22], [20, -1, 0.1]].map(([x, d, ph], n) => ({ g: ship(kit, world, hulls[n % 6], n + 2, 30 + (n % 3) * 6), x, d, ph }));
  const trafficOn = t => !(t < T0(1) || (t >= T0(3) && t < T0(5)) || (t >= T0(14) && t < T0(16)));
  on(t => traffic.forEach((s, n) => {
    s.g.visible = trafficOn(t);
    const z = ((s.ph * 1400 + t * 7) % 1400) - 700;
    s.g.position.set(s.x, 0, s.d * z); s.g.rotation.y = s.d > 0 ? 0 : Math.PI; s.g.rotation.z = 0.015 * Math.sin(t * 1.3 + n);
  }));
  const hookShip = ship(kit, world, 0x23384a, 9, 110, 1.7); hookShip.visible = false;
  const hookShip2 = ship(kit, world, 0x7a2f2f, 4, 36); hookShip2.visible = false;
  const stopShip = ship(kit, world, 0x2f5d7c, 5, 34); stopShip.visible = false;
  const underShip = ship(kit, world, 0x3d4a3a, 6, 40); underShip.visible = false;
  const strayShip = ship(kit, world, 0x4a3d5c, 7, 34); strayShip.visible = false;
  const queue = [0, 1, 2, 3, 4].map(n => { const g = ship(kit, world, hulls[(n + 2) % 6], 11 + n, 30); g.visible = false; return g; });
  // bow waves (white wedges) used by several ships
  const foamM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.85 });
  const mkWake = () => { const g = new THREE.Group(); world.add(g); for (const s of [-1, 1]) { const m = kit.box(g, [0.8, 0.3, 9], 0, [0, 0, 0], { material: foamM, center: true }); m.position.set(s * 2.6, -0.4, -3.5); m.rotation.y = s * 0.35; m.castShadow = false; } g.visible = false; return g; };
  const wakeHook = mkWake(), wakeStop = mkWake(), wakeStray = mkWake();
  // spray particles (grounding / braking)
  const sprayM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.9 });
  const spray = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), n % 3 ? sprayM : islM); m.visible = false; world.add(m); spray.push({ m, a: n * 2.39, v: 0.6 + (n % 7) / 7, ph: (n * 0.173) % 1 }); }
  const placeSpray = (t, origin, t0, dur, scale = 1) => spray.forEach(p => {
    const u = ((t - t0) / 0.9 + p.ph) % 1; const on2 = t >= t0 && t < t0 + dur;
    p.m.visible = on2; if (!on2) return;
    p.m.position.set(origin.x + Math.cos(p.a) * u * 5 * p.v * scale, origin.y + Math.sin(u * Math.PI) * 4 * p.v * scale, origin.z + Math.abs(Math.sin(p.a)) * u * 3 * scale);
    p.m.scale.setScalar((1 - u) * 1.3 * scale + 0.1);
  });
  // ferry (finale)
  const ferry = new THREE.Group(); world.add(ferry); ferry.visible = false;
  kit.box(ferry, [6, 2.4, 26], 0xf4f1ea, [0, -1.6, 0]); kit.box(ferry, [6.1, 0.6, 26.1], 0x2f5d9c, [0, -0.6, 0]); kit.box(ferry, [5, 3, 16], 0xf4f1ea, [0, 0.8, -1]); kit.box(ferry, [5.1, 0.7, 16.1], 0x3a4f63, [0, 2.6, -1]); kit.box(ferry, [1.4, 2.4, 1.4], 0xd9773a, [0, 3.8, -6]);
  // deck traffic
  const cars = [];
  for (let n = 0; n < 60; n++) { const c = miniCar(kit, world, P.cars[n % 7]); const lane = [-2.4, -1.0, 1.0, 2.4][n % 4]; cars.push({ c, lane, dirn: lane > 0 ? 1 : -1, x0: (n * 53) % 1400, v: 10 + (n % 5) * 1.6 }); c.visible = false; }
  const gulls = []; for (let n = 0; n < 8; n++) gulls.push(gull(kit, world));

  // ---------------- overlays in the main world ----------------
  const glowM = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  const arcDots = []; for (let n = 0; n <= 60; n++) { const x = -XT + 2 * XT * n / 60; const m = kit.box(world, [7.2, 2.4, 2.4], 0, [x, 3 + 70 * (1 - (x / XT) ** 2), 0], { material: glowM, center: true }); m.visible = false; arcDots.push(m); }
  const whiteGlow = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const yelGlow = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const hBar = kit.rod(world, [-XT - 9, 0, 6], [-XT - 9, TH, 6], 0.35, 0, { material: yelGlow }); hBar.visible = false;
  const clrBar = kit.rod(world, [-60, -0.4, 10], [-60, DY - DD, 10], 0.55, 0, { material: yelGlow }); clrBar.visible = false;
  const laneM = kit.mat(0x9fe8ff, { unique: true, emissive: 0x6fd8ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
  const chevrons = []; for (let n = 0; n < 26; n++) { const g = new THREE.Group(); world.add(g); for (const s of [-1, 1]) { const m = kit.box(g, [0.9, 0.2, 5], 0, [0, 0, 0], { material: laneM, center: true }); m.position.set(s * 1.6, 0, 0); m.rotation.y = s * 0.6; m.castShadow = false; } g.visible = false; chevrons.push({ g, n }); }
  const dashM = kit.mat(0xff3b2f, { unique: true, emissive: 0xff3b2f, emissiveIntensity: 0.8 });
  const dashes = []; for (let n = 0; n < 16; n++) { const m = kit.box(world, [1, 0.25, 4], 0, [0, 0, 0], { material: dashM, center: true }); m.castShadow = false; m.visible = false; dashes.push(m); }

  // ---------------- Gus gag props (pier island east #1) ----------------
  const GX = XA + 16 + PIER_STEP, GI = pierIslands[4];
  const ISL_Y = 1.75;                                    // island top height (grass)
  const ROCK = V(GX - 3, 0.2, 27);                       // Gus's bowling rock in the shallows
  kit.box(world, [4.4, 1.0, 3.6], 0x8d8a84, [ROCK.x, -0.8, ROCK.z]);
  const PINS0 = V(GX - 3, ISL_Y, 6.5);                   // skittles triangle (head pin nearest Gus)
  const pinGeoB = new THREE.CylinderGeometry(0.13, 0.2, 0.75, 10); pinGeoB.translate(0, 0.375, 0);
  const pinGeoH = new THREE.SphereGeometry(0.15, 10, 8); pinGeoH.translate(0, 0.86, 0);
  const pinGeoS = new THREE.CylinderGeometry(0.15, 0.16, 0.09, 10); pinGeoS.translate(0, 0.6, 0);
  const pins = [];
  { const rows = [[0], [-0.45, 0.45], [-0.9, 0, 0.9]];
    rows.forEach((row, ri) => row.forEach(dx => { const pv = new THREE.Group(); pv.position.set(PINS0.x + dx, PINS0.y, PINS0.z - ri * 0.75); world.add(pv);
      for (const [gg, c] of [[pinGeoB, 0xf6f4ee], [pinGeoH, 0xf6f4ee], [pinGeoS, 0xd8452f]]) { const m = new THREE.Mesh(gg, kit.mat(c)); m.castShadow = true; pv.add(m); }
      pv.visible = false; pins.push({ pv, dx, ri, ph: pins.length * 1.7 }); })); }
  const toyShip = ship(kit, world, 0xd8452f, 3, 30); toyShip.scale.set(0.17, 0.13, 0.075); toyShip.visible = false;
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;

  // ---------------- map diorama (S3, S4, S15): 1 unit = 50 m ----------------
  const DIO = V(0, 0, 5200);
  const dio = new THREE.Group(); dio.position.copy(DIO); scene.add(dio);
  const dGrass = kit.mat(0x9cc27a); dGrass.side = THREE.DoubleSide;
  { const fu = new THREE.Mesh(islandGeo(200, 260, 1.0, 6, 16, rng(31)), dGrass); fu.position.set(-345, -0.6, 0); dio.add(fu);
    const ze = new THREE.Mesh(islandGeo(200, 260, 1.0, 6, 16, rng(32)), dGrass); ze.position.set(345, -0.6, 0); dio.add(ze);
    const rr = rng(33);
    for (let n = 0; n < 260; n++) { const s = n % 2 ? 1 : -1, x = s * (165 + rr() * 140), z = (rr() - 0.5) * 300; if (Math.abs(z) < 3) continue; kit.tree(dio, [x, 0.4, z], 0.9 + rr() * 0.8); }
    kit.city(dio, [-260, -60, -175, -6], { seed: 2, minH: 1, maxH: 3, cell: 4, fill: 0.6 });
    kit.city(dio, [175, 6, 260, 70], { seed: 3, minH: 1, maxH: 3.5, cell: 4, fill: 0.6 }); }
  // Sprogø (grows in S15)
  const sprogo = new THREE.Group(); sprogo.position.set(-4, -0.6, 0); dio.add(sprogo);
  { const m = new THREE.Mesh(islandGeo(6, 5, 1.0, 1.2, 12, rng(41)), dGrass); sprogo.add(m); kit.box(sprogo, [0.8, 2.4, 0.8], 0xf4f1ea, [1, 1, 1.5]); kit.box(sprogo, [0.9, 0.5, 0.9], 0xd8452f, [1, 3.4, 1.5]); kit.tree(sprogo, [-2, 1, -1], 0.7); kit.tree(sprogo, [-1, 1, 1.5], 0.6); }
  const sprogoNew = new THREE.Mesh(islandGeo(12.5, 9, 1.0, 1.4, 14, rng(42)), kit.mat(0xd9c9a0)); sprogoNew.material.side = THREE.DoubleSide; sprogoNew.position.set(-4, -0.65, 0); dio.add(sprogoNew); sprogoNew.visible = false;
  // West Bridge model: Sprogø (x -10) -> Funen (x -146), 63 piers
  const westBr = new THREE.Group(); dio.add(westBr);
  { const pl = []; for (let k = 0; k < 63; k++) { const x = -10 - (k + 0.5) * (136 / 63); pl.push([[0.35, 1.5, 0.7], [x, 0.15, 0], 0]); }
    westBr.add(mergedBoxes(pl, concM)); }
  const westDeck = kit.box(westBr, [136, 0.4, 1.1], DECKC, [-78, 0.9, 0]);
  const westPierMesh = westBr.children[0];
  const miniTrain = []; for (let n = 0; n < 4; n++) { const m = kit.box(dio, [2.2, 0.5, 0.45], n ? 0xd8452f : 0xf4f1ea, [0, 1.3, -0.22]); miniTrain.push(m); }
  const dioCars = []; for (let n = 0; n < 10; n++) { const m = kit.box(dio, [0.8, 0.35, 0.36], P.cars[n % 7], [0, 1.3, 0.25]); dioCars.push({ m, x0: n * 14, v: n % 2 ? 10 : -9, z: n % 2 ? 0.28 : 0.05 }); }
  // East Bridge model (appears with S15 — already built by then) + glowing route line (S3)
  const eastMini = new THREE.Group(); dio.add(eastMini); eastMini.visible = false;
  { kit.box(eastMini, [126, 0.4, 1.0], DECKC, [73, 1.4, 0]); for (const x of [57, 89]) { kit.box(eastMini, [0.6, 5.2, 0.4], CONC, [x, 0, -0.5]); kit.box(eastMini, [0.6, 5.2, 0.4], CONC, [x, 0, 0.5]); }
    const pts = []; for (let x = 46; x <= 100; x += 2) { const ax = Math.abs(x - 73); pts.push([x, ax <= 16 ? 1.9 + 3.2 * (ax / 16) ** 2 : 5.1 - (ax - 16) / 11 * 3.6, 0]); } eastMini.add(curveTube(pts, 0.1, cableM, 60)); }
  const routeM = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const routeW = kit.box(dio, [1, 0.5, 0.8], 0, [0, 3.2, 0], { material: routeM, center: true }); routeW.visible = false;
  const routeE = kit.box(dio, [1, 0.5, 0.8], 0, [0, 3.2, 0], { material: glowM, center: true }); routeE.visible = false;
  // dredger + spoil jet (S15)
  const dredger = new THREE.Group(); dio.add(dredger); dredger.visible = false;
  kit.box(dredger, [5, 1.2, 1.6], 0x2f5d7c, [0, -0.5, 0]); kit.box(dredger, [1.4, 1.2, 1.4], 0xf4f1ea, [-1.6, 0.7, 0]); kit.box(dredger, [0.3, 1.8, 0.3], 0xf2b632, [1.4, 0.7, 0]);
  const jet = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), kit.mat(0xc9a86a)); m.visible = false; dio.add(m); jet.push({ m, ph: n / 24 }); }

  // ---------------- labels ----------------
  const lab = (txt, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opts); s.visible = false; s.name = txt; return s; };
  const HUD = [];
  const hud = (txt, t0, t1, sx, sy, frac, opts) => { const s = lab(txt, opts); HUD.push({ s, t0, t1, sx, sy, frac }); return s; };
  const t25 = tw(/^(25|twenty)/i, 0, T0(0) + 2.6), tWay = tw(/^way/i, 2, T0(2) + 2.8), tSpr = tw(/^Spro/i, 3, T0(3) + 0.8), tTwo = tw(/^two/i, 3, T0(3) + 2.6);
  const t66 = tw(/^(6|six)/i, 4, T0(4) + 1.4), tTrains = tw(/^train/i, 4, T0(4) + 3.4), tEast = tw(/^east/i, 5, T0(5) + 3.0);
  const t1624 = tw(/^(1|one|thousand)/i, 6, T0(6) + 2.6), t254 = tw(/^(254|two)/i, 7, T0(7) + 1.4), tHigh = tw(/^high/i, 7, T0(7) + 3.8);
  const t65 = tw(/^(65|sixty)/i, 8, T0(8) + 1.0), tRam = tw(/^ram/i, 9, T0(9) + 2.4), t7 = tw(/^seven/i, 10, T0(10) + 2.6);
  const tAground = tw(/^aground/i, 11, T0(11) + 1.3), tConc = tw(/^concrete/i, 11, T0(11) + 3.2);
  const tBowl = tw(/^bowl/i, 12, T0(12) + 3.6), tHalf = tw(/^halfway/i, 13, T0(13) + 1.0), tStorm = tw(/^storm/i, 13, T0(13) + 1.6), tKnock = tw(/^knock/i, 13, T0(13) + 2.4);
  const t325 = tw(/^(325|three)/i, 14, T0(14) + 2.4), tFour = tw(/^four/i, 15, T0(15) + 3.0);
  const t1997 = tw(/^(1997|nineteen)/i, 16, T0(16) + 2.0), tCars = tw(/^cars/i, 16, T0(16) + 3.2), tTen = tw(/^(10|ten)/i, 16, T0(16) + 5.6);
  hud('25,000+ ships a year', t25, T0(1), 0, 1.05, 0.085);
  hud('NO WAY THROUGH', tWay - 0.4, T0(3), 0, 1.05, 0.095, { color: '#ffb0a0' });
  hud('SPROGØ', tSpr, T0(4), 0, 1.05, 0.11);
  hud('Funen ◂     ▸ Zealand', tTwo - 0.2, T0(4), 0, 0.82, 0.07, { color: '#fff1c4' });
  hud('WEST BRIDGE · 6.6 km', t66, T0(5), 0, 1.05, 0.085);
  hud('cars + trains', tTrains, T0(5), 0, 0.84, 0.07, { color: '#fff1c4' });
  hud('≈95% of ships', T0(5) + 1.0, T0(6), 0, 1.05, 0.095);
  hud('east channel', tEast, T0(6), 0, 0.84, 0.07, { color: '#cfe8ff' });
  hud('1,624 m', t1624, T0(7), 0, 1.05, 0.11);
  hud('254 m', t254, T0(8), 0, 1.05, 0.11);
  hud('among Denmark’s highest', tHigh - 0.3, T0(8), 0, 0.84, 0.065, { color: '#fff1c4' });
  hud('65 m clearance', t65, T0(9), 0, 1.05, 0.095);
  hud('COLLISION!', tRam - 0.1, T0(10), 0, 1.05, 0.1, { color: '#ffb0a0' });
  const islandCount = [1, 2, 3, 4, 5, 6, 7].map(n => lab(`${n} ISLAND${n > 1 ? 'S' : ''}`));
  hud('RUN AGROUND', tAground + 0.3, T0(12), 0, 1.05, 0.095, { color: '#ffe6b8' });
  hud('325,000 t', t325, T0(15), 0, 1.05, 0.11);
  hud('sand + iron ore ballast', t325 + 0.9, T0(15), 0, 0.84, 0.065, { color: '#fff1c4' });
  hud('SPROGØ × 4', tFour - 0.2, T0(16), 0, 1.05, 0.1);
  hud('trains · 1997', t1997, tCars, 0, 1.05, 0.09, { color: '#fff1c4' });
  hud('cars · 1998', tCars, tTen - 0.5, 0, 1.05, 0.09, { color: '#fff1c4' });
  hud('ferry 1 h → 10 min', tTen - 0.5, T0(17), 0, 1.05, 0.085, { color: '#fff1c4' });
  hud('GREAT BELT BRIDGE', T0(17) + 0.1, T0(18), 0, 1.08, 0.1);
  hud('Zealand – Funen · Denmark', T0(17) + 0.6, T0(18), 0, 0.84, 0.065, { color: '#fff1c4' });
  const warn = lab('!', { color: '#ff4a2e', stroke: '#ffffff' });
  const bStrike = kit.bubble(scene, 'Strike!', [0, 0, 0], 1); bStrike.visible = false; bStrike.name = 'strike';
  const bHmph = kit.bubble(scene, 'Hmph!', [0, 0, 0], 1); bHmph.visible = false; bHmph.name = 'hmph';
  const bOops = kit.bubble(scene, '...strike?', [0, 0, 0], 1); bOops.visible = false; bOops.name = 'oops';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';

  // ---------------- timeline ----------------
  const towerK = t => t < T0(6) ? 0 : t < T0(7) ? 0.02 : t < T0(8) ? prog(t, T0(7) + 0.2, D(7) - 0.6, ease.inOut) : 1;
  const cableK = t => t < T0(8) ? 0 : prog(t, T0(8) + 0.05, 1.0, ease.out);
  const deckK = t => t < T0(8) ? 0 : prog(t, T0(8) + 0.5, 1.6, ease.inOut);
  const islandK = (i, t) => t < T0(10) ? 0 : prog(t, T0(10) + 0.4 + i * 0.42, 0.7, ease.back);
  const goldK = t => prog(t, T0(16) - 0.2, 1.6);
  // stray ship path (S9-S11): from the lane toward the east anchor; stops on the island slope
  const strayP = t => {
    const a = V(150, 0, 230), b = V(XA - 12, 0, 46);
    if (t < T0(9)) return { p: a, yaw: Math.PI };
    if (t < T0(11)) { const k = (t - T0(9)) / (T0(11) - T0(9)); return { p: a.clone().lerp(b, 0.72 * k), yaw: Math.atan2(b.x - a.x, b.z - a.z) }; }
    const k = prog(t, T0(11), 1.6, ease.out); return { p: a.clone().lerp(b, 0.72 + 0.28 * k), yaw: Math.atan2(b.x - a.x, b.z - a.z), ground: k };
  };
  const focus = t => {
    if (t < T0(1)) return [-30, 0];
    if (t < T0(3)) return [0, 0];
    if (t < T0(5)) return [0, 0];
    if (t < T0(7)) return [0, 40];
    if (t < T0(8)) return [-XT, 0];
    if (t < T0(9)) return [-60, 0];
    if (t < T0(14)) return [XA - 20, 20];
    if (t < T0(16)) return [XA, 0];
    if (t < T0(18)) return [XT - 40, 0];
    return [XT - 40, 0];
  };

  on(t => {
    const gk = goldK(t); setGolden(gk);
    { const [fx, fz] = focus(t); sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + 120 * gk, 200 - 140 * gk, fz + 140); sun.target.updateMatrixWorld(); }
    chopM.position.set(Math.round(chopAt.x / 4) * 4, -0.35, Math.round(chopAt.z / 4) * 4); chopM.userData.update(t, 0.9);
    chopM.visible = t < T0(3) || t >= T0(5) && !(t >= T0(15) && t < T0(16));
    // naive bridge
    naive.visible = t >= T0(1) && t < T0(3);
    if (naive.visible) {
      const kd = prog(t, T0(1) + 0.1, D(1) - 0.3, ease.inOut), front = -360 + 960 * kd;
      naivePiers.forEach(p => { const k = clamp((front + 60 - p.x) / 40); p.g.scale.set(1, Math.max(0.01, ease.back(k)), 1); p.g.visible = k > 0.01; });
      naiveDeck.scale.x = Math.max(1, front + 600); naiveDeck.position.x = -600 + (front + 600) / 2;
      pierRed.emissiveIntensity = t >= T0(2) ? 0.6 * Math.abs(Math.sin((t - T0(2)) * 7)) * (t > tWay - 1.2 ? 1 : 0) : 0;
      naiveCars.forEach(o => { const x = -600 + ((o.x0 + 600 + t * 14 * (o.lane > 0 ? 1 : -1)) % 1200 + 1200) % 1200; o.c.visible = x < front; o.c.position.set(x, 6.5, o.lane); o.c.rotation.y = o.lane > 0 ? 0 : Math.PI; });
    }
    // bridge parts
    const tk = towerK(t); towers.forEach(tr => { tr.g.visible = t >= T0(6); tr.set(tk); });
    anchors.forEach(a => (a.g.visible = t >= T0(6)));
    approach.visible = t >= T0(5);
    const ck = cableK(t); cables.forEach(c => { c.visible = ck > 0; if (c.visible) c.geometry.setDrawRange(0, Math.floor(c.geometry.index.count * ck / 3) * 3); });
    hangers.visible = deckK(t) > 0.3;
    const dk = deckK(t); segs.forEach(m => { m.visible = t >= T0(8) && (dk >= 1 || Math.abs(Math.abs(m.userData.x) - XT) < dk * 210); });
    deckTop.visible = dk >= 1;
    // islands
    islandOrder.forEach((g, i) => { const k = islandK(i, t); g.visible = k > 0.001; g.position.y = lerp(-6, 0, Math.min(1, k)); g.scale.set(1, Math.max(0.05, k), 1); });
    // anchor cutaway (S14)
    const cut = t >= T0(14) && t < T0(15);
    cutA.parts.front.visible = !cut; cutA.parts.roof.visible = !cut; fan.visible = cut;
    ballastSand.visible = ballastOre.visible = cut;
    if (cut) { const k = prog(t, T0(14) + 0.3, D(14) - 0.6, ease.inOut); const hs = 0.4 + 5 * k, ho = 0.3 + 4.5 * clamp(k * 1.2 - 0.2); ballastSand.scale.y = hs; ballastSand.position.y = hs / 2 + 0.4; ballastOre.scale.y = Math.max(0.01, ho); ballastOre.position.y = hs + 0.4 + ho / 2; }
    grains.forEach(g => { g.m.visible = cut; if (!cut) return; const u = (t * 1.6 + g.ph) % 1; g.m.position.set(XA + 4 - 7 + g.x * 14, 15 - u * 10, -7 + g.z * 14); g.m.rotation.set(t * 3 + g.ph * 9, t * 2, 0); });
    // ships
    hookShip.visible = t < T0(1); hookShip2.visible = t < T0(1);
    if (hookShip.visible) { hookShip.position.set(-30, 0, 60 - t * 9); hookShip.rotation.y = Math.PI; hookShip.rotation.z = 0.02 * Math.sin(t * 1.7); hookShip2.position.set(40, 0, -260 + t * 7); hookShip2.rotation.y = 0; }
    wakeHook.visible = hookShip.visible; if (wakeHook.visible) { wakeHook.position.set(-30, 0, 60 - t * 9 - 58); wakeHook.rotation.y = Math.PI; }
    stopShip.visible = t >= T0(2) && t < T0(3);
    if (stopShip.visible) { const k = prog(t, T0(2), D(2) * 0.8, ease.out); const z = lerp(110, 28, k); stopShip.position.set(14, 0, z); stopShip.rotation.y = Math.PI; stopShip.rotation.x = -0.05 * Math.sin(clamp((k - 0.8) / 0.2) * Math.PI); wakeStop.visible = true; wakeStop.position.set(14, 0, z - 19); wakeStop.rotation.y = Math.PI; wakeStop.scale.setScalar(1 - k * 0.6 + 0.2); } else wakeStop.visible = false;
    queue.forEach((g, n) => { g.visible = t >= T0(5) && t < T0(6); if (g.visible) { g.position.set(Math.sin(n * 1.3) * 12, 0, -40 + ((n * 70 + (t - T0(5)) * 16) % 350) - 120); g.rotation.y = 0; } });
    chevrons.forEach(o => { o.g.visible = t >= T0(5) && t < T0(6); if (o.g.visible) { o.g.position.set(-26 + (o.n % 2) * 52, -0.2, ((o.n * 14 + (t - T0(5)) * 22) % 364) - 182); } });
    underShip.visible = t >= T0(8) && t < T0(9);
    if (underShip.visible) { underShip.position.set(-60, 0, 90 - (t - T0(8)) * 30); underShip.rotation.y = Math.PI; }
    strayShip.visible = t >= T0(9) && t < T0(14);
    if (strayShip.visible) { const s = strayP(t); strayShip.position.copy(s.p); strayShip.rotation.set(0, s.yaw, 0); const g = s.ground ?? 0; strayShip.position.y = g * 0.9; strayShip.rotation.x = -g * 0.06; strayShip.rotation.z = Math.sin(t * 1.2) * 0.015 * (1 - g); wakeStray.visible = g < 0.9; wakeStray.position.copy(s.p); wakeStray.rotation.y = s.yaw; wakeStray.position.y = 0; }
    else wakeStray.visible = false;
    { const bow = strayShip.localToWorld(V(0, -1.5, 18)); placeSpray(t, bow, T0(11) + 0.1, 1.8, 1); }
    // dashes (S9): predicted path to the anchor
    dashes.forEach((m, n) => { m.visible = t >= T0(9) + 0.6 && t < T0(10); if (!m.visible) return; const k = (n + 1) / 17, a = V(150, 0, 230), b = V(XA - 2, 0, 10); m.position.copy(a.clone().lerp(b, k)).setY(-0.2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.visible = k < prog(t, T0(9) + 0.6, 1.0, ease.out); });
    // traffic on the deck
    cars.forEach(o => { const on2 = t >= T0(9) && t < T0(14) || t >= T0(16); o.c.visible = on2; if (!on2) return; const x = -700 + ((o.x0 + o.dirn * o.v * t) % 1400 + 1400) % 1400; o.c.position.set(x, roadY(x) + 0.05, o.lane); o.c.rotation.y = o.dirn > 0 ? 0 : Math.PI; });
    ferry.visible = t >= T0(16) && t < T0(18); if (ferry.visible) { ferry.position.set(-150 + (t - T0(16)) * 8, 0, 90); ferry.rotation.y = Math.PI / 2; }
    gulls.forEach((o, n) => { const a = t * 0.4 + n * 0.8, r = 30 + n * 6; o.g.position.set(-XT + 40 + Math.cos(a) * r, 30 + (n % 4) * 6 + Math.sin(t + n) * 2, 30 + Math.sin(a) * r * 0.6); o.g.rotation.y = -a; o.wings.forEach(w => (w.rotation.x = w.userData.s * Math.sin(t * 8 + n) * 0.5)); });
    // overlays
    arcDots.forEach((m, n) => { m.visible = t >= T0(6) && t < T0(7) && n / 60 <= prog(t, T0(6) + 0.3, 1.8, ease.inOut); });
    hBar.visible = t >= t254 - 0.3 && t < T0(8); if (hBar.visible) kit.growRod(hBar, Math.min(prog(t, t254 - 0.3, 1.0, ease.out), tk + 0.02));
    clrBar.visible = t >= t65 - 0.4 && t < T0(9); if (clrBar.visible) kit.growRod(clrBar, prog(t, t65 - 0.4, 0.8, ease.out));
    // diorama
    const dOn = (t >= T0(3) && t < T0(5)) || (t >= T0(15) && t < T0(16));
    dio.visible = dOn; scene.fog.near = dOn ? 700 : 320; scene.fog.far = dOn ? 2200 : 1300;
    if (dOn) {
      const kr = prog(t, T0(3) + 0.2, 1.0, ease.out), ks = prog(t, tTwo - 0.3, 0.6, ease.back);
      routeW.visible = routeE.visible = t < T0(4);
      if (routeW.visible) {
        const y = lerp(30, 3.2, kr);
        if (ks <= 0) { routeW.scale.x = 290; routeW.position.set(0, y, 0); routeE.visible = false; }
        else { routeW.scale.x = 136; routeW.position.set(-78, y + ks * 1.5, 0); routeE.scale.x = 136; routeE.position.set(73, y + ks * 1.5, 0); routeE.visible = true; }
      }
      const wk = t < T0(4) ? 0 : t < T0(5) ? prog(t, T0(4) + 0.1, 1.6, ease.inOut) : 1;
      westPierMesh.visible = wk > 0; westPierMesh.scale.set(1, Math.max(0.01, wk), 1);
      westDeck.visible = wk > 0.02; westDeck.scale.x = Math.max(0.01, wk); westDeck.position.x = -10 - 68 * wk;
      const trX = -12 - ((t - T0(4)) * 14) % 140;
      miniTrain.forEach((m, n) => { m.visible = t >= T0(4) + 1.2 && t < T0(5); m.position.x = trX + n * 2.4; });
      dioCars.forEach(o => { o.m.visible = wk >= 1 || t >= T0(15); const x = -146 + ((o.x0 + o.v * t) % 136 + 136) % 136; o.m.position.set(x, 1.3, o.z); });
      eastMini.visible = t >= T0(15);
      const kg = t >= T0(15) ? prog(t, T0(15) + 0.4, D(15) - 0.8, ease.inOut) : 0;
      sprogoNew.visible = kg > 0.01; sprogoNew.scale.set(Math.max(0.05, kg), 1, Math.max(0.05, kg));
      dredger.visible = t >= T0(15); dredger.position.set(-4 + 22, -0.2, 14); dredger.rotation.y = 0.5;
      jet.forEach(j => { j.m.visible = t >= T0(15) + 0.2; const u = (t * 1.2 + j.ph) % 1; j.m.position.set(lerp(19, 2, u), 1 + Math.sin(u * Math.PI) * 9, lerp(13, 3, u)); });
    }
  });

  // Gus gag (S12-S13) and ending (S18)
  const tWind = T0(12) + 0.4, tThrow = tBowl + 0.15, tStop = tThrow + 1.6;
  const tHop = tHalf + 0.6, tLandI = tHop + 0.7, tTrip = Math.max(tKnock, tLandI + 0.6);
  const gusRockPos = V(ROCK.x, ROCK.y + 0.3, ROCK.z);
  const gusIslPos = V(GX - 3, ISL_Y, 9);
  const toyPath = k => V(ROCK.x, lerp(-0.2, 0.3, smooth(0.75, 1, k)), lerp(ROCK.z - 2, 12.4, k));
  on(t => {
    let gOn = false;
    gus.children.forEach(c => { if (!c.userData.side) return; const w = c.children[0]; w.scale.z = 1; w.position.z = 0.42 * c.userData.side; });
    pins.forEach(p => (p.pv.visible = t >= T0(12) && t < T0(14)));
    toyShip.visible = t >= T0(12) && t < T0(14);
    if (t >= T0(12) && t < T0(14)) {
      gOn = true; gus.scale.setScalar(1.2);
      // toy ship
      if (t < tThrow) { toyShip.position.copy(gusRockPos).add(V(0.25, 0.9, -0.7)); toyShip.rotation.set(0, Math.PI, 0); }
      else { const k = prog(t, tThrow, tStop - tThrow, ease.out); const p = toyPath(k); toyShip.position.copy(p); toyShip.rotation.set(-0.25 * smooth(0.6, 1, k), Math.PI + Math.sin(t * 9) * 0.06 * (1 - k), 0); }
      // pins: fall when Gus trips through them
      pins.forEach(p => { const k = prog(t, tTrip + p.ri * 0.08 + Math.abs(p.dx) * 0.05, 0.35, ease.in); p.pv.rotation.set(-k * Math.PI / 2 * (1 - p.dx * 0.1), 0, p.dx * k * 0.8); });
      if (t < tHop) {
        gus.position.copy(gusRockPos);
        // face the island (-z) and wind up, then bowl
        const wind = t < tThrow ? Math.sin(clamp((t - tWind) / (tThrow - tWind)) * Math.PI) : 0;
        gus.rotation.set(0, Math.PI / 2 + Math.sin(t * 2) * 0.1, 0); gus.rotation.z = wind * 0.35 - (t > tThrow && t < tThrow + 0.4 ? 0.4 : 0);
        gus.userData.flap(t, t > tThrow - 0.3 && t < tThrow + 0.3);
        if (t > tStop && t < tHop) { gus.position.y += Math.abs(Math.sin(t * 14)) * 0.25; gus.rotation.z = -0.2; }   // stamping
      } else if (t < tLandI) {
        const k = (t - tHop) / (tLandI - tHop); gus.position.copy(gusRockPos.clone().lerp(gusIslPos, k)); gus.position.y += Math.sin(k * Math.PI) * 3; gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, true);
      } else {
        // storms toward the skittles (stomping waddle), trips through them
        const k = clamp((t - tLandI) / (tTrip + 0.4 - tLandI)); const z = lerp(gusIslPos.z, PINS0.z - 2.2, ease.in(k));
        gus.position.set(gusIslPos.x + Math.sin(t * 12) * 0.08, ISL_Y + Math.abs(Math.sin(t * 12)) * 0.18, z);
        gus.rotation.set(0, Math.PI / 2 + Math.sin(t * 12) * 0.18, t > tTrip ? -0.5 * Math.sin(clamp((t - tTrip) / 0.6) * Math.PI) : 0);
        gus.userData.flap(t, t > tTrip && t < tTrip + 0.6);
        if (t > tTrip + 0.9) { gus.rotation.set(0, 0.4 + Math.sin(t * 3) * 0.1, 0); }      // turns to camera, sheepish
      }
    } else if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(endScale);
      const p = endSeat(), k = prog(t, T0(18) - 0.05, 0.6, ease.out);
      gus.position.copy(V(p.x - 3, p.y + 3.5, p.z + 3).lerp(p, k));
      const cp = V(...endCam(t).pos); const face = Math.atan2(-(cp.z - p.z), cp.x - p.x);
      gus.rotation.set(0, face + 0.5 + Math.sin(t * 3.2) * 0.1 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
      gus.children.forEach(c => { if (!c.userData.side) return; const w = c.children[0], f = k >= 0.98; if (f) c.rotation.x = 1.25 * c.userData.side; w.scale.z = f ? 0.62 : 1; w.position.z = (f ? 0.27 : 0.42) * c.userData.side; });
    }
    gus.visible = gOn;
  });
  const endScale = 1.5;
  function endSeat() { return V(XT - 37, DY + 0.92, DW / 2 - 0.05); }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const F = (t0, fn, fov) => dir.follow(t0, (t, u) => { const r = fn(t, u); const dx = r.look[0] - r.pos[0], dz = r.look[2] - r.pos[2], dl = Math.hypot(dx, dz) || 1, k = Math.min(90, dl); chopAt.x = r.pos[0] + dx / dl * k; chopAt.z = r.pos[2] + dz / dl * k; return r; }, fov);
  // S0 hook: skim along the container ship's flank, against its motion, then lift to see the strait full of ships
  F(0, (t, u) => {
    const sz = 60 - t * 9, k = smooth(0.62, 1, u), cz = -12 + 30 * t;
    const pos = L3([-26.5 + Math.sin(t * 1.7) * 1.2, 12, cz], [-4, 24, sz + 75], k);
    const look = L3([-31, 5.5, cz + 9], [-32, 3, sz + 10], k);
    return { pos, look };
  }, 58);
  // S1: track along the low deck as the piers pop up
  F(T0(1), (t, u) => ({ pos: [lerp(-345, -300, u), lerp(8, 12, u), lerp(17, 12, u)], look: [lerp(-250, -120, u), 4, 0] }));
  // S2: behind the container ship as it brakes in front of the piers
  F(T0(2), (t, u) => { const z = stopShip.position.z; return { pos: [lerp(34, 26, u), lerp(14, 10, u), z + lerp(44, 36, u)], look: [8, 5, z - 30] }; });
  // S3-S4: diorama — high over the strait, then low along the West Bridge with the train
  F(T0(3), (t, u) => {
    if (t < T0(4)) { const k = (t - T0(3)) / D(3); return { pos: [DIO.x + lerp(-40, 10, k), lerp(250, 200, k), DIO.z + lerp(250, 200, k)], look: [DIO.x + lerp(-10, 0, k), 0, DIO.z + lerp(-30, -20, k)] }; }
    const k = (t - T0(4)) / D(4), x = lerp(-20, -95, k);
    return { pos: [DIO.x + x + 10, lerp(7, 9, k), DIO.z + lerp(16, 12, k)], look: [DIO.x + x - 14, 1, DIO.z] };
  });
  // S5: down the channel between the approach viaducts as ships queue through
  F(T0(5), (t, u) => ({ pos: [lerp(40, 20, u), lerp(34, 24, u), lerp(260, 200, u)], look: [0, 4, lerp(40, 0, u)] }));
  // S6: low over the water, sweeping sideways as the arc spans tower to tower
  F(T0(6), (t, u) => ({ pos: [lerp(-160, 120, u), lerp(10, 18, u), lerp(250, 270, u)], look: [lerp(-60, 40, u), 34, 0] }), 64);
  // S7: rise alongside the west tower as it climbs
  F(T0(7), (t, u) => { const top = 0.6 + TH * towerK(t); return { pos: [-XT + lerp(22, 15, u), Math.max(6, top - 4), lerp(26, 20, u)], look: [-XT, Math.max(4, top - 6), 0] }; });
  // S8: from the water under the deck: ship slides beneath
  F(T0(8), (t, u) => ({ pos: [lerp(-44, -48, u), lerp(4, 6, u), lerp(26, 20, u)], look: [lerp(-62, -60, u), lerp(9, 13, u), lerp(14, -4, u)] }), 62);
  // S9: chase the stray ship as it drifts toward the anchor
  F(T0(9), (t, u) => { const p = strayShip.position; return { pos: [p.x - 30, lerp(20, 26, u), p.z + 34], look: [lerp(p.x, XA, 0.5), 6, lerp(p.z, 0, 0.5)] }; });
  // S10: islands rise: orbit high around the east anchor
  F(T0(10), (t, u) => { const a = lerp(0.2, 0.9, u), r = lerp(110, 96, u); return { pos: [XA + 20 + Math.sin(a) * r, lerp(48, 40, u), Math.cos(a) * r], look: [XA + 10, 4, 0] }; });
  // S11: low beside the bow as it grinds up the slope
  F(T0(11), (t, u) => { const p = strayShip.position; return { pos: [p.x + lerp(-24, -20, u), lerp(5, 7, u), p.z - lerp(6, 10, u)], look: [p.x, 2, p.z - 16] }; });
  // S12-S13: Gus on his rock bowling toward the pier island; then he storms across the island
  F(T0(12), (t, u) => {
    if (t < T0(13)) { const k = (t - T0(12)) / D(12), f = smooth(tThrow - 0.1, tThrow + 1.2, t), lz = lerp(ROCK.z - 0.5, toyShip.visible ? toyShip.position.z + 1.5 : ROCK.z - 6, f); return { pos: [ROCK.x + lerp(7, 6, k) + f * 3, lerp(2.4, 2.8, k) + f, lz + lerp(1.5, 0.5, k)], look: [ROCK.x - 0.3, 1.0, lz] }; }
    const k = (t - T0(13)) / D(13), f = smooth(tHop - 0.2, tLandI + 0.5, t), lz = lerp(19, 6.5, f); return { pos: [GX - 3 + lerp(14, 9, f), ISL_Y + lerp(3.2, 2.6, f), lz + lerp(1, 2.5, k)], look: [GX - 3, ISL_Y + 0.6, lz] };
  }, 58);
  // S14: anchor cutaway: drift past the open side of the block
  F(T0(14), (t, u) => ({ pos: [XA + 4 + lerp(-12, 10, u), lerp(17, 13, u), lerp(24, 19, u)], look: [XA + 4 + lerp(-5, 3, u), 6.5, 0] }), 60);
  // S15: diorama: orbit Sprogø as the dredger builds it out
  F(T0(15), (t, u) => { const a = lerp(-0.6, 0.4, u), r = lerp(52, 44, u); return { pos: [DIO.x - 4 + Math.sin(a) * r, lerp(26, 20, u), DIO.z + Math.cos(a) * r], look: [DIO.x - 2, 1, DIO.z + 2] }; });
  // S16: golden: alongside the deck with the traffic, ferry below
  F(T0(16), (t, u) => ({ pos: [lerp(-150, -60, u), DY + lerp(6, 9, u), lerp(22, 30, u)], look: [lerp(-120, -20, u), DY - 2, 0] }));
  // S17: hero rise past the east tower
  F(T0(17), (t, u) => ({ pos: [XT + lerp(40, 30, u), lerp(14, 70, u), lerp(80, 120, u)], look: [lerp(XT - 40, XT - 120, u), lerp(30, 36, u), 0] }));
  // S18: Gus on the deck railing, camera glides alongside (no push-in)
  F(T0(18), (t, u) => endCam(t));
  function endCam(t) { const u = clamp((t - T0(18)) / (END - T0(18))); const p = endSeat(), d = 9.5, a = lerp(-0.55, -0.15, u); return { pos: [p.x + Math.sin(a) * d, p.y + 1.6, p.z + Math.cos(a) * d], look: [p.x + 1.5, p.y + 4.2, p.z - 1] }; }

  // punches
  dir.punch([t25, T0(1) + 0.3, tWay, tSpr, t66, T0(5) + 1.0, t1624, t254, t65, tRam, t7, tAground, tBowl, tHalf, tKnock, t325, tFour, t1997, tCars, tTen, T0(17) + 0.2]
    .filter(x => x != null && x < T0(18) - 1).map(t => ({ t, amount: 7 })));

  // HUD + overlays after the camera is placed
  const _v = new THREE.Vector3();
  const bubbleAt = (b, obj, up, t0, t1, t, dx = 0.12) => { if (t >= t0 && t < t1) { _v.copy(obj.position).add(V(0, up, 0)).project(camera); placeHud(b, camera, clamp(_v.x + dx, -0.6, 0.35), clamp(_v.y * 1.78 + 0.3, 0.62, 1.1), 0.07, prog(t, t0, 0.4, ease.back)); } else b.visible = false; };
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = h.t0 != null && t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    // island counter
    const nIs = islandOrder.filter((g, i) => islandK(i, t) > 0.6).length;
    islandCount.forEach((s, n) => { const on2 = t >= T0(10) && t < T0(11) && nIs === n + 1; if (on2) placeHud(s, cam, 0, 1.05, 0.1, n === 6 ? 1 + 0.15 * Math.sin(clamp((t - (T0(10) + 0.4 + 6 * 0.42 + 0.5)) / 0.4) * Math.PI) : 1); else s.visible = false; });
    // warning over the anchor in S9
    if (t >= tRam - 0.3 && t < T0(10)) { warn.position.set(XA - 4, 30, 6); warn.scale.setScalar(10 * prog(t, tRam - 0.3, 0.4, ease.back)); warn.visible = true; } else if (t >= tWay - 0.6 && t < T0(3)) { warn.position.set(10, 16, 0); warn.scale.setScalar(6 * prog(t, tWay - 0.6, 0.4, ease.back)); warn.visible = true; } else warn.visible = false;
    bubbleAt(bStrike, gus, 2.2, tWind, tThrow + 0.9, t);
    bubbleAt(bHmph, gus, 2.2, tStop + 0.1, tHop, t);
    bubbleAt(bOops, gus, 2.2, tTrip + 0.9, T0(14), t);
    if (t >= T0(18) + 0.6) { _v.copy(gus.position).add(V(0, 1.5 * gus.scale.y, 0)).project(cam); placeHud(bNext, cam, clamp(_v.x + 0.3, -0.6, 0.5), Math.min(_v.y * 1.78 - 0.05, -0.36), 0.07, prog(t, T0(18) + 0.6, 0.4, ease.back)); } else bNext.visible = false;
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  islandOrder.forEach((g, i) => sfx.push({ t: T0(10) + 0.4 + i * 0.42, type: 'thud' }));
  sfx.push({ t: tWay - 0.6, type: 'thud' }, { t: tRam - 0.3, type: 'thud' }, { t: T0(11) + 0.6, type: 'thud' }, { t: tStop - 0.2, type: 'thud' }, { t: tTrip + 0.2, type: 'thud' },
    { t: tTrip + 0.9, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' }, { t: T0(18) + 0.6, type: 'pop' }, { t: tWind, type: 'pop' }, { t: tStop + 0.1, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  { const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) meshes.push(o); });
    dir.shots.forEach((s, i) => { const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : END, tm = (s.t0 + t1) / 2; update(tm); const r = s.fn ? s.fn(tm, 0.5) : null; if (r && !kit.isClear(meshes.filter(m => m.visible), r.pos, r.look, 2)) console.error(`great-belt: shot ${i} at ${tm.toFixed(1)} may be blocked`); }); }
  console.error(`great-belt: ${dir.shots.length} shots`);
  return { director: dir, update, sfx };
}
