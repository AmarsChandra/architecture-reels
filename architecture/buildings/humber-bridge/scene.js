// Humber Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 4 m. Bridge along X: Hessle (north) at -X, Barton (south) at +X; the estuary runs along Z.
import { XT, XAN, XAS, SHORE_N, SHORE_S, TH, DY, DD, DW, LZ, TT, NSEG, SEGL, cableY, sea, chop, rippleTexture, withFollow, setRod,
  mergedRods, mergedBoxes, curveTube, speckleTexture, deckShape, deckGeo, miniCar, ship, gull, blobGeo, bandCheck } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (name, text, pos, h, opts) => { const s = kit.label(scene, text, pos, h, opts); s.userData.name = name; s.visible = false; return s; };
  const B = (name, text, pos, h) => { const s = kit.bubble(scene, text, pos, h); s.userData.name = name; s.visible = false; return s; };
  scene.fog.near = 300; scene.fog.far = 1100;

  const CONC = 0xd6d0c4, CONC2 = 0xc4bdb0, STEEL = 0xaeb6bd, DECKC = 0xc9ced2;
  const WATER = 0x7f9c8e;                                   // the Humber is a muddy grey-green
  const world = new THREE.Group(); scene.add(world);

  // ---------------- world: estuary, banks, towns ----------------
  const seaMesh = sea(scene, WATER);
  const chopM = chop(scene, 0x83a294, 240, 60); chopM.position.set(-100, -0.35, 60);
  const grass = kit.mat(0x9cc27a), beachM = kit.mat(0xd9c9a0);
  kit.box(world, [1400 + SHORE_N, 1.4, 2800], 0, [(-1400 + SHORE_N) / 2, -0.8, 0], { material: grass });
  kit.box(world, [1400 - SHORE_S, 1.4, 2800], 0, [(1400 + SHORE_S) / 2, -0.8, 0], { material: grass });
  kit.box(world, [10, 1.0, 2800], 0, [SHORE_N + 3, -0.75, 0], { material: beachM });
  kit.box(world, [10, 1.0, 2800], 0, [SHORE_S - 3, -0.75, 0], { material: beachM });
  // towns: Hessle (north), Barton (south) — small houses, kept off the road corridor
  for (const [x0, x1] of [[-560, -262], [324, 640]]) for (const [z0, z1] of [[-320, -14], [14, 320]])
    kit.city(world, [x0, z0, x1, z1], { seed: Math.abs(x0 + z0), minH: 2.5, maxH: 9, cell: 9, fill: 0.62 });
  const rT = rng(9);
  for (let n = 0; n < 260; n++) {
    const north = n % 2 === 0, x = north ? SHORE_N - 12 - rT() * 400 : SHORE_S + 12 + rT() * 400, z = (rT() - 0.5) * 640;
    if (Math.abs(z) < 16) continue;
    kit.tree(world, [x, 0, z], 1.1 + rT() * 1.2);
  }
  // approach roads and embankments
  const roadM = kit.mat(0x5e6268);
  kit.box(world, [600, DY - 0.4, 9], 0x9fb07f, [XAN - 300, 0, 0]);
  kit.box(world, [600, 0.3, 7.2], 0, [XAN - 300, DY - 0.4, 0], { material: roadM });
  kit.box(world, [600, DY - 0.4, 9], 0x9fb07f, [XAS + 300, 0, 0]);
  kit.box(world, [600, 0.3, 7.2], 0, [XAS + 300, DY - 0.4, 0], { material: roadM });
  // anchorages
  kit.box(world, [18, 9, 22], CONC2, [XAN - 7, 0, 0]);
  kit.box(world, [18, 9, 22], CONC2, [XAS + 7, 0, 0]);
  // shore walkers on the Hessle foreshore
  const walkers = []; for (let n = 0; n < 26; n++) walkers.push({ p: kit.person(world, [0, 0, 0], 0.3), z0: (n * 37) % 160 - 80, v: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.3), x: SHORE_N - 6 - (n % 4) * 1.2 });

  // Hessle foreshore detail (hook): mooring posts, boats, beach huts
  { const posts = []; for (let z = -10; z < 230; z += 3.2) { if (Math.abs(z) < 12) continue; posts.push([[0.55, 3.4, 0.55], [-179.5, 1.0, z], 0]); }
    world.add(mergedBoxes(posts, kit.mat(0x4a3a2c)));
    const huts = []; const hc = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
    for (let z = 16, n = 0; z < 230; z += 5, n++) { const h = kit.box(world, [3, 2.6, 3.4], hc[n % 6], [-191, 0.2, z]); h.castShadow = true; }
    for (let z = 20, n = 0; z < 230; z += 11, n++) { const b = new THREE.Group(); b.position.set(-170 + (n % 2) * 1.5, -0.2, z); world.add(b); kit.box(b, [2.2, 0.9, 5.5], hc[(n + 2) % 6], [0, -0.3, 0]); kit.box(b, [1.4, 1.0, 1.8], 0xf4f1ea, [0, 0.6, -0.6]); kit.rod(b, [0, 0.6, 1.4], [0, 4.5, 1.4], 0.08, 0xdddddd); } }

  // ---------------- towers ----------------
  const concM = kit.mat(CONC), conc2M = kit.mat(CONC2);
  const legGeo = new THREE.CylinderGeometry(0.78, 1.15, TH - 1, 4); legGeo.rotateY(Math.PI / 4); legGeo.translate(0, (TH - 1) / 2, 0);
  const beamYs = [DY - DD - 1.2, 18, 28.5, TH - 0.8];
  function buildTower(x) {
    const g = new THREE.Group(); g.position.set(x, 0, 0); world.add(g);
    kit.box(g, [6, 1.6, 14], CONC2, [0, -0.6, 0]);
    const legs = [-LZ, LZ].map(z => { const m = new THREE.Mesh(legGeo, concM); m.position.set(0, 1, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; });
    const beams = beamYs.map(y => kit.box(g, [1.5, 1.6, 2 * LZ], 0, [0, y - 0.8, 0], { material: conc2M }));
    const saddles = [-LZ, LZ].map(z => kit.box(g, [1.8, 1.0, 1.6], 0x8e959c, [0, TH, z]));
    const collar = new THREE.Group(); g.add(collar);
    for (const z of [-LZ, LZ]) { kit.box(collar, [2.8, 1.5, 2.8], 0x8a6a4a, [0, 0, z]); kit.box(collar, [3.6, 0.15, 3.6], 0x6b5136, [0, 1.5, z]); for (let k = 0; k < 3; k++) kit.person(collar, [-1 + k, 1.6, z + (k - 1) * 0.6], 0.26); }
    const set = k => {
      const h = Math.max(0.02, k);
      legs.forEach(m => { m.scale.y = h; m.visible = k > 0.005; });
      const top = 1 + (TH - 1) * h;
      beams.forEach((b, i) => (b.visible = top >= beamYs[i] + 0.1 && k > 0.005));
      saddles.forEach(s => (s.visible = k >= 0.999));
      collar.visible = k > 0.005 && k < 0.999; collar.position.y = top - 1.4;
    };
    return { g, set, x };
  }
  const towers = [buildTower(-XT), buildTower(XT)];

  // ---------------- cables, catwalks, hangers, deck ----------------
  const cablePts = z => { const a = []; for (let x = XAN; x <= XAS + 0.01; x += 4) a.push([x, cableY(x), z]); return a; };
  const cableM = kit.mat(0x9aa3ab, { metalness: 0.3, roughness: 0.5 });
  const cableR = [0.1, 0.2, 0.3, 0.4];
  const cables = cableR.map(r => [-LZ, LZ].map(z => { const m = curveTube(cablePts(z), r, cableM, 300); world.add(m); m.visible = false; return m; }));
  const catList = [];
  for (const z of [-LZ, LZ]) for (let x = XAN + 2; x < XAS - 2; x += 4) {
    const y0 = cableY(x - 2), y1 = cableY(x + 2), rz = Math.atan2(y1 - y0, 4);
    catList.push([[4.15, 0.12, 1.6], [x, (y0 + y1) / 2 - 1.3, z], rz]);
    catList.push([[4.15, 0.08, 0.08], [x, (y0 + y1) / 2 - 0.5, z + 0.8], rz]);
  }
  const catwalk = mergedBoxes(catList, kit.mat(0x6d5f50)); world.add(catwalk); catwalk.visible = false;
  const hangerRods = [];
  for (let i = 0; i < NSEG; i++) {
    const x = XAN + (i + 0.5) * SEGL; if (Math.abs(Math.abs(x) - XT) < 3 || x < XAN + 3 || x > XAS - 3) continue;
    const s = i % 2 ? 1 : -1, xc = x + s * 1.3;
    for (const z of [-LZ, LZ]) hangerRods.push([[x, DY + 0.2, z], [xc, cableY(xc), z]]);
  }
  const hangers = mergedRods(hangerRods, 0.06, kit.mat(0x7d858c)); world.add(hangers); hangers.visible = false;
  const segGeo = deckGeo(SEGL - 0.06), deckM = kit.mat(DECKC);
  const segs = [];
  for (let i = 0; i < NSEG; i++) { const m = new THREE.Mesh(segGeo, deckM); m.castShadow = m.receiveShadow = true; m.position.set(XAN + (i + 0.5) * SEGL, DY - 0.55 * DD, 0); world.add(m); m.visible = false; segs.push(m); }
  const deckTop = new THREE.Group(); world.add(deckTop); deckTop.visible = false;
  const dt = [];
  dt.push([[XAS - XAN, 0.06, DW - 2.2], [(XAN + XAS) / 2, DY + 0.02, 0], 0]);
  for (let x = XAN; x < XAS; x += 3) for (const z of [-1.4, 1.4]) dt.push([[1.4, 0.07, 0.12], [x, DY + 0.06, z], 0]);
  for (const z of [-DW / 2 + 0.1, DW / 2 - 0.1, -DW / 2 + 1.15, DW / 2 - 1.15]) dt.push([[XAS - XAN, 0.35, 0.08], [(XAN + XAS) / 2, DY + 0.2, z], 0]);
  deckTop.add(mergedBoxes(dt.slice(0, 1), kit.mat(0x5e6268)));
  deckTop.add(mergedBoxes(dt.slice(1), kit.mat(0xf1efe8)));
  // traffic
  const cars = [];
  for (let n = 0; n < 46; n++) { const c = miniCar(kit, world, P.cars[n % P.cars.length]); const lane = [-2.1, -0.7, 0.7, 2.1][n % 4]; cars.push({ c, lane, dirn: lane > 0 ? 1 : -1, x0: (n * 53) % (XAS - XAN), v: 9 + (n % 5) * 1.6 }); c.visible = false; }

  // ---------------- ships, sandbanks, gulls ----------------
  const ships = [[-70, 1, 0], [40, -1, 0.5], [120, 1, 0.2], [-130, -1, 0.7]].map(([x, dirn, ph], n) => { const g = ship(kit, world, [0x2c3e50, 0x7a2f2f, 0x2f5d7c, 0x3d4a3a][n], n + 2); return { g, x, dirn, ph }; });
  on(t => ships.forEach(s => { const z = ((s.ph * 900 + t * 6) % 900) - 450; s.g.position.set(s.x, 0, s.dirn * z); s.g.rotation.y = s.dirn > 0 ? 0 : Math.PI; s.g.rotation.z = 0.02 * Math.sin(t * 1.3 + s.x); }));
  const sandM = kit.mat(0xd2bf8e), rS = rng(41);
  const banks = [[-120, -60], [-30, 70], [90, -110], [180, 40], [-200, 120], [240, -70]].map(([x, z]) => { const m = new THREE.Mesh(blobGeo(18 + rS() * 10, 0.4, 9, rS, 2.2), sandM); m.position.set(x, -0.45, z); m.receiveShadow = true; world.add(m); return { m, x, z }; });
  const gulls = []; for (let n = 0; n < 7; n++) gulls.push(gull(kit, world));

  // ---------------- naive piers (S1-S3) ----------------
  const piers = [];
  for (let x = -260; x <= 300; x += 40) {
    const g = new THREE.Group(); g.position.set(x, -0.6, 0); world.add(g);
    kit.box(g, [3.2, 9, 8], 0xb9ab95, [0, 0, 0]); kit.box(g, [4, 0.8, 9], 0xa1937c, [0, 9, 0]);
    for (let y = 1.5; y < 9; y += 1.5) kit.box(g, [3.3, 0.12, 8.1], 0x9c8f7a, [0, y, 0]);
    g.visible = false; piers.push(g);
  }
  const bumpShip = ship(kit, world, 0x34495e, 7); bumpShip.visible = false;
  const warn = L('warn', '!', [60, 18, -6], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const arcDots = []; for (let n = 0; n <= 56; n++) { const x = -XT + (2 * XT) * n / 56; const m = kit.box(world, [5, 2.2, 2.2], 0xff6b3d, [x, 2 + 62 * (1 - (x / XT) ** 2) - 0.7, 0], { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.5 }); m.visible = false; arcDots.push(m); }
  const lbl1410 = L('lbl1410', '1,410 m', [0, 92, 0], 38);
  // hook: tower axis lines
  const axisM = kit.mat(0xff3b2f, { emissive: 0xff3b2f, emissiveIntensity: 0.6 });
  const axes = towers.map(tw0 => { const m = kit.rod(world, [tw0.x, 0, 0], [tw0.x, 1, 0], 0.35, 0, { material: axisM }); m.visible = false; return m; });
  const lblPar = L('lblPar', 'NOT PARALLEL', [-XT, TH + 22, 0], 6);
  const lbl155 = L('lbl155', '155 m', [-XT, TH + 3.6, 0], 2.6);

  // ---------------- spinning wheels (S9-S11) ----------------
  const wheels = [-LZ, LZ].map(z => {
    const g = new THREE.Group(); world.add(g);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.13, 8, 20), kit.mat(0xf2b632)); rim.castShadow = true; g.add(rim);
    for (let k = 0; k < 4; k++) { const s = kit.box(g, [2.1, 0.1, 0.1], 0x555b61, [0, 0, 0], { center: true }); s.rotation.z = k * Math.PI / 4; s.userData.spoke = true; }
    kit.box(g, [0.12, 2.0, 0.12], 0x333333, [0, 1.1, 0]);
    g.userData.z = z; g.visible = false; return g;
  });
  const wireM = kit.mat(0xeaf2f8, { emissive: 0xbfd6e6, emissiveIntensity: 0.4 });
  const trails = wheels.map(() => Array.from({ length: 14 }, () => { const m = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: wireM }); m.visible = false; return m; }));
  const wheelX = t => t < T0(10) ? lerp(XAN + 6, -50, prog(t, T0(9), D(9) + 0.12, ease.linear)) : t < T0(11) ? lerp(-50, -10, prog(t, T0(10), D(10), ease.linear)) : lerp(-10, 160, prog(t, T0(11), D(11) + 0.12, ease.linear));
  const gust = t => t >= T0(11) && t < T0(12) ? Math.sin(clamp((t - tw(/kilomet/i, 11, T0(11) + 1.4) - 0.6) / 1.6) * Math.PI) : 0;
  const lbl71 = L('lbl71', '71,000 km', [0, 0, 0], 4.2);
  const streaks = []; for (let n = 0; n < 30; n++) { const m = kit.box(world, [5, 0.1, 0.1], 0xffffff, [0, 0, 0], { center: true, unique: true, transparent: true, opacity: 0.8 }); m.castShadow = false; m.visible = false; streaks.push(m); }

  // cable cross-section (S10)
  const DISC = V(-140, cableY(-140) + 9, 16);
  const disc = new THREE.Group(); disc.position.copy(DISC); world.add(disc);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.5, 48), kit.mat(0x59626b)); c.rotation.x = Math.PI / 2; disc.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.3, 8, 48), kit.mat(0xf2b632)); disc.add(ring); }
  const strandGeo = new THREE.CylinderGeometry(0.82, 0.82, 0.7, 6); strandGeo.rotateX(Math.PI / 2);
  const strands = [];
  { const hexes = []; for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 3) hexes.push([q, r]);
    const rg = ([q, r]) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); hexes.sort((a, b) => rg(a) - rg(b) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
    hexes.forEach(([q, r], n) => { const x = 1.5 * (q + r / 2) * 1.0, y = 1.5 * r * 0.866; const m = new THREE.Mesh(strandGeo, kit.mat(0xdfe5ea, { unique: true, emissive: 0x9fc4e0, emissiveIntensity: 0 })); m.rotation.z = Math.PI / 6; m.position.set(x, y, 0.4); disc.add(m); strands.push(m); }); }
  disc.visible = false;
  const lblWires = L('lblWires', '14,948 WIRES', [DISC.x, DISC.y + 12, DISC.z], 3.2);
  const lbl5mm = L('lbl5mm', '5 mm EACH', [DISC.x, DISC.y + 8.2, DISC.z], 2.4);

  // ---------------- deck erection (S13) ----------------
  const GI = Math.round((40 - XAN) / SEGL - 0.5), XC = XAN + (GI + 0.5) * SEGL;
  const pontoon = new THREE.Group(); world.add(pontoon);
  kit.box(pontoon, [11, 1.4, 15], 0x3b4148, [0, -1.0, 0]); kit.box(pontoon, [11.2, 0.3, 15.2], 0xf2b632, [0, 0.3, 0]);
  { const tg = new THREE.Group(); tg.position.set(0, 0, -11); pontoon.add(tg); kit.box(tg, [4, 1.6, 6], 0x2f5d7c, [0, -1, 0]); kit.box(tg, [2.4, 1.6, 2.4], 0xf4f1ea, [0, 0.6, 0.5]); kit.box(tg, [0.6, 1.4, 0.6], 0xe8402f, [0, 2.2, -0.5]); }
  pontoon.visible = false;
  const liftBox = new THREE.Mesh(segGeo, kit.mat(0xe0b44e)); liftBox.castShadow = true; world.add(liftBox); liftBox.visible = false;
  const gantries = [-LZ, LZ].map(z => { const g = kit.box(world, [3, 1, 1.4], 0xf2b632, [XC, cableY(XC) - 0.2, z]); g.visible = false; return g; });
  const liftLines = [0, 1, 2, 3].map(() => { const m = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.07, 0x333333); m.visible = false; return m; });
  const lbl124 = L('lbl124', '124 PIECES', [XC, DY + 21, 0], 4.4);

  // ---------------- finale labels ----------------
  const lblLong = L('lblLong', 'LONGEST SPAN ON EARTH', [0, 0, 0], 2.6);
  const years = []; for (let y = 1981; y <= 1998; y++) years.push(L('yr' + y, String(y), [0, 0, 0], 4.2));
  const lblJapan = L('lblJapan', '→ JAPAN', [0, 0, 0], 2.4);
  const title = L('title', 'HUMBER BRIDGE', [20, 205, 0], 15);
  const sub = L('sub', 'Hessle – Barton · England · 1981', [20, 163, 0], 7.5);

  // ---------------- studio: Earth curvature (S5-S6) ----------------
  const CZ = -2400, CUR = new THREE.Group(); CUR.position.set(0, 0, CZ); scene.add(CUR);
  { const sp = []; const rs2 = rng(77); for (let n = 0; n < 1400; n++) { const a = rs2() * Math.PI * 2, b = (rs2() - 0.3) * 1.6, r = 520 + rs2() * 200; sp.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, -Math.abs(Math.sin(a) * Math.cos(b) * r) - 80); }
    const bg = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.MeshBasicMaterial({ color: 0x14213d, side: THREE.BackSide, fog: false })); CUR.add(bg);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    CUR.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 7, sizeAttenuation: true, fog: false }))); }
  const planet = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 256), new THREE.MeshStandardMaterial({ color: 0xffffff, map: speckleTexture('#8d6e4f', ['#6b523a', '#b08a62', '#5a4330'], 500, 4, 10), roughness: 0.9 })); planet.rotation.x = Math.PI / 2; CUR.add(planet);
  const layers = [[0.93, '#a9784a'], [0.8, '#c8843f'], [0.6, '#e39a3a'], [0.35, '#f6c445']].map(([f, c], n) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 128), new THREE.MeshStandardMaterial({ color: 0xffffff, map: speckleTexture(c, ['#7a4a22', '#ffe2a0', '#5a3a1a'], 420, 9 + n, 6), roughness: 0.9, emissive: n > 1 ? 0x553311 : 0 })); m.rotation.x = Math.PI / 2; m.userData.f = f; CUR.add(m); return m; });
  const ARC = 320, NA = 90, SPAN = 52;
  const arcSegs = []; for (let n = 0; n < NA; n++) { const s = -ARC / 2 + (n + 0.5) * ARC / NA; const m = kit.box(CUR, [ARC / NA * 1.08, 3, 40], Math.abs(s) < SPAN - 6 ? 0x6f9fb3 : 0x8fbf6a, [0, 0, 0], { center: true }); arcSegs.push({ m, s }); }
  const mkMiniTower = () => { const g = new THREE.Group(); CUR.add(g); for (const z of [-5, 5]) kit.box(g, [4.2, 40, 3], CONC, [0, 0, z]); for (const y of [12, 24, 37]) kit.box(g, [3.4, 2.4, 10], CONC2, [0, y, 0]); for (const sx of [-1, 1]) kit.person(g, [sx * 4, 0, 8], 1.2); return g; };
  const miniT = [mkMiniTower(), mkMiniTower()];
  const radM = kit.mat(0xff3b2f, { emissive: 0xff3b2f, emissiveIntensity: 0.6 });
  const radials = [0, 1].map(() => kit.rod(CUR, [0, 0, 6], [0, 1, 6], 0.7, 0, { material: radM }));
  const gapRod = kit.rod(CUR, [0, 0, 6], [1, 0, 6], 0.9, 0, { material: kit.mat(0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 0.6 }) });
  const lbl36 = L('lbl36', '+36 mm', [0, 74, CZ], 14);
  const lblEx = L('lblEx', '(hugely exaggerated)', [0, 58, CZ], 6);
  const curvK = t => prog(t, T0(5) + 0.5, 2.6, ease.inOut);
  const arcPt = (s, R) => { const th = s / R; return { x: R * Math.sin(th), y: R * Math.cos(th) - R, th }; };

  // ---------------- studio: foundations cross-section (S7-S8) ----------------
  const SX = 2400, SEC = new THREE.Group(); SEC.position.set(SX, 0, 0); scene.add(SEC);
  kit.box(SEC, [700, 206, 22], 0, [0, -220, -19], { material: new THREE.MeshStandardMaterial({ color: 0xffffff, map: speckleTexture('#8f8270', ['#6e604f', '#b3a48d', '#5b4f42'], 420, 21, 14), roughness: 0.95 }) });
  kit.box(SEC, [360, 2, 38], 0x6f6250, [-180 + 60, -16, -11]);
  for (let n = 0; n < 6; n++) kit.box(SEC, [700, 0.6, 0.4], [0x7d705f, 0xa09080][n % 2], [0, -30 - n * 14, -7.9]);                       // soft mud
  { const wm = kit.mat(0x6f9aa8, { transparent: true, opacity: 0.45 }); const w = kit.box(SEC, [360, 13.7, 38], 0, [-120, -14, -11], { material: wm }); w.material.depthWrite = false; w.castShadow = false; }
  kit.box(SEC, [240, 15, 38], 0, [180, -14, -11], { material: new THREE.MeshStandardMaterial({ color: 0xffffff, map: speckleTexture('#9c8b6e', ['#7a6a52', '#c2b090'], 300, 5, 6), roughness: 0.95 }) }); kit.box(SEC, [240, 0.8, 38], 0x8fbf6a, [180, 1, -11]);
  for (let n = 0; n < 40; n++) { const tx = 70 + (n * 23) % 220, tz = -28 + (n * 13) % 30; kit.tree(SEC, [tx, 1.6, tz], 1.4); }
  for (let n = 0; n < 8; n++) kit.box(SEC, [5, 4 + (n % 3), 5], [0xe9e2d4, 0xd8cfbe, 0xc3c9d0][n % 3], [90 + n * 18, 1.6, -22]);
  const rC = rng(5), cracks = [];
  for (let n = 0; n < 26; n++) { let x = -110 + rC() * 100, y = -18 - rC() * 30; for (let k = 0; k < 3; k++) { const len = 3 + rC() * 5, a = -1.2 + rC() * 2.4; const m = kit.box(SEC, [len, 0.35, 0.3], 0x3e352c, [x, y, -7.9], { center: true }); m.rotation.z = a; cracks.push(m); x += Math.cos(a) * len * 0.9; y += Math.sin(a) * len * 0.9; } }
  const bubbles = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5 + (n % 3) * 0.25, 8, 6), kit.mat(0xffffff, { emissive: 0xbfe6ff, emissiveIntensity: 0.4 })); m.position.set(-150 + (n * 37) % 205, 0, 4 + (n % 4)); SEC.add(m); bubbles.push({ m, ph: (n * 0.173) % 1, x: m.position.x }); }
  const fish = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); SEC.add(g); kit.box(g, [2.2, 0.9, 0.5], [0xf2b632, 0xe86a5c, 0xd9d4cb][n % 3], [0, 0, 0], { center: true }); kit.box(g, [0.8, 0.9, 0.2], 0x555b61, [-1.4, 0, 0], { center: true }); fish.push({ g, y: -3 - (n % 4) * 2.6, ph: n * 23 }); }
  const secTower = new THREE.Group(); secTower.position.set(-65, 0, 0); SEC.add(secTower);
  for (const z of [-LZ, LZ]) kit.box(secTower, [3.2, TH + 15, 2.4], CONC, [0, -15, z]);
  for (const y of beamYs) kit.box(secTower, [1.6, 1.6, 2 * LZ], CONC2, [0, y - 0.8, 0]);
  const drums = [-LZ, LZ].map(z => { const m = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 30, 28), kit.mat(0xb8b1a4)); m.castShadow = true; m.position.set(-65, 0, z); SEC.add(m); m.visible = false; return m; });
  const flag = new THREE.Group(); flag.position.set(60, 1.4, 0); SEC.add(flag); kit.box(flag, [0.4, 12, 0.4], 0x333333, [0, 0, 0]); kit.box(flag, [4, 2.4, 0.2], 0xff6b3d, [2, 9.4, 0]);
  const dimM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dim = [kit.rod(SEC, [-65, 46, 6], [60, 46, 6], 0.35, 0, { material: dimM }), kit.rod(SEC, [-65, 43, 6], [-65, 49, 6], 0.35, 0, { material: dimM }), kit.rod(SEC, [60, 43, 6], [60, 49, 6], 0.35, 0, { material: dimM })];
  const lbl500 = L('lbl500', '500 m', [SX - 2, 56, 6], 12);
  const warnS = L('warnS', '!', [SX - 65, TH + 10, 0], 10, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl24 = L('lbl24', 'DRUMS 24 m WIDE', [SX - 65, 40, 6], 6);

  // ---------------- studio: wind tunnel (S12) ----------------
  const WX = -2400, WT = new THREE.Group(); WT.position.set(WX, 0, 0); scene.add(WT);
  kit.box(WT, [1600, 1, 1600], 0xa9b8c4, [0, -1, 0]);
  { const fl = []; for (let x = -42; x <= 42; x += 7) { fl.push([[1, 1, 34], [x, 30.5, 0], 0], [[1, 30, 1], [x, 15.5, -17], 0], [[1, 30, 1], [x, 15.5, 17], 0]); } WT.add(mergedBoxes(fl, kit.mat(0x7d8a96))); }
  kit.box(WT, [3, 14.5, 3], 0x59626b, [0, 0, -14]);
  const plate = kit.box(WT, [DW, 0.3, 36], DECKC, [0, 16, 0], { center: true });
  const wingGeo = new THREE.ExtrudeGeometry(deckShape(DW, DD * 1.4), { depth: 36, bevelEnabled: false }); wingGeo.translate(0, 0, -18);
  const wing = new THREE.Mesh(wingGeo, kit.mat(DECKC)); wing.position.set(0, 16, 0); wing.castShadow = true; WT.add(wing); wing.visible = false;
  const wStreaks = []; for (let n = 0; n < 90; n++) { const m = kit.box(WT, [5, 0.22, 0.22], 0xffffff, [0, 0, 0], { center: true, unique: true, emissive: 0xffffff, emissiveIntensity: 0.5 }); m.castShadow = false; wStreaks.push({ m, y0: 16 + ((n * 7) % 13 - 6) * 0.9, z: ((n * 11) % 17 - 8) * 2.0, ph: (n * 0.137) % 1 }); }
  const lblFlat = L('lblFlat', 'FLAT ROAD', [WX, 33, 0], 4);
  const lblWing = L('lblWing', 'UPSIDE-DOWN WING', [WX, 33, 0], 4);
  const morphT = tw(/^so$/i, 12, T0(12) + 2.0);

  // ---------------- studio: inside the hollow deck (S14) ----------------
  const CX = 2400, CZ2 = 2400, COR = new THREE.Group(); COR.position.set(CX, 0, CZ2); scene.add(COR);
  const corM = kit.mat(0xb9c4bd, { emissive: 0x2a302c }), frM = kit.mat(0x93a198, { emissive: 0x1d221f }), flM = kit.mat(0x7d8a84, { emissive: 0x161a18 });
  const CL0 = -4, CL1 = 362;
  { const parts = [];
    const sl = Math.atan2(1.3, 3.4), wl = Math.hypot(1.3, 3.4);
    for (let x = CL0; x < CL1; x += 20) {
      parts.push([[20, 0.2, 7.8], [x + 10, 3.5, 0], 0]);
    }
    const ceil = mergedBoxes(parts, corM); COR.add(ceil);
    const fl = mergedBoxes([[[CL1 - CL0, 0.2, 5.2], [(CL0 + CL1) / 2, -0.1, 0], 0]], flM); COR.add(fl);
    for (const s of [-1, 1]) { const w = kit.box(COR, [CL1 - CL0, wl, 0.2], 0, [(CL0 + CL1) / 2, 1.7, s * 3.15], { material: corM, center: true }); w.rotation.x = -s * sl; }
    const fr = [];
    for (let x = 4; x < 352; x += 4) { fr.push([[0.25, 0.45, 5.2], [x, 0.2, 0], 0], [[0.25, 0.7, 7.6], [x, 3.1, 0], 0], [[0.25, 3.4, 1.3], [x, 1.7, -2.85], 0], [[0.25, 3.4, 1.3], [x, 1.7, 2.85], 0]); }
    COR.add(mergedBoxes(fr, frM));
    const lights = []; for (let x = 2; x < 356; x += 8) lights.push([[1.4, 0.08, 0.5], [x, 3.38, 0], 0]);
    COR.add(mergedBoxes(lights, kit.mat(0xfff1c8, { emissive: 0xffd98a, emissiveIntensity: 1.2 })));
    const stiff = []; for (let x = CL0; x < CL1; x += 1.2) stiff.push([[0.12, 0.12, 5.0], [x, 0.06, 0], 0]);
    COR.add(mergedBoxes(stiff, kit.mat(0x6d7a74)));
    kit.box(COR, [0.3, 3.6, 7.8], 0x9aa8a0, [CL0 + 0.2, 0, 0]); kit.box(COR, [0.3, 3.6, 7.8], 0x9aa8a0, [356, 0, 0]);
    kit.box(COR, [0.2, 2.3, 1.3], 0x8a5a3a, [CL0 + 0.45, 0, 0]); kit.box(COR, [0.1, 0.15, 0.15], 0xf2b632, [CL0 + 0.6, 1.1, 0.45]);
    kit.box(COR, [1.4, 0.05, 1.0], 0xa0412d, [CL0 + 1.4, 0, 0]);
    kit.box(COR, [2.6, 0.5, 1.6], 0x8a6a4a, [352, 0, 0]); kit.box(COR, [2.0, 0.16, 1.65], 0x4f8fd6, [352.3, 0.5, 0]); kit.box(COR, [0.55, 0.22, 1.1], 0xffffff, [351.0, 0.5, 0]);
    COR.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  }
  const bubHome = B('bubHome', 'Home sweet home!', [0, 0, 0], 0.9);
  const lblBed = L('lblBed', 'BED: 1.4 km', [CX + 352, 4.3, CZ2], 1.1);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const suitcase = new THREE.Group(); gus.add(suitcase); kit.box(suitcase, [0.5, 0.38, 0.16], 0x8a5a3a, [0.15, 0.25, 0.62]); kit.box(suitcase, [0.18, 0.08, 0.05], 0x333333, [0.15, 0.65, 0.62]);
  const bubNext = B('bubNext', 'Next?', [0, 0, 0], 0.9);
  const gusTop = V(XT, TH, 0);
  const finA = u => lerp(0.95, 2.2, u);
  const finalCam = u => { const a = finA(u), r = lerp(11.5, 10.6, u), c = gusTop; const camY = c.y + 0.9 + 0.5 * r; const th = Math.atan((camY - c.y - 0.9) / r) - 0.24; return { pos: [c.x + Math.sin(a) * r, camY, c.z + Math.cos(a) * r], look: [c.x, camY - r * Math.tan(th), c.z] }; };
  const finalU = t => clamp((t - T0(18)) / (END - T0(18)));
  const gusCor = t => { const u = t - T0(14); return V(CX + lerp(CL0 + 1.4, CL0 + 4.5, clamp(u / 2.0)), 0.06 + 0.06 * Math.abs(Math.sin(u * 9)), CZ2); };

  // ---------------- camera functions shared with labels ----------------
  const camS15 = t => { const u = clamp((t - T0(15)) / (T0(17) - T0(15))); const x = lerp(-150, 110, u); return { pos: [x, DY + 2.8 + 6 * u * u, LZ + 3.4 + 2 * u], look: [x + 32, DY + 4 + 8 * u, -1] }; };
  const camRev = t => { const u = clamp((t - T0(17)) / D(17)); return { pos: [lerp(-330, -268, u), lerp(14, 24, u), lerp(150, 112, u)], look: [lerp(20, 50, u), lerp(40, 46, u), 0] }; };
  const camRel = (c, d, up) => { const p = V(...c.pos), f = V(...c.look).sub(p).normalize(), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), uu = new THREE.Vector3().crossVectors(r, f); return p.addScaledVector(f, d).addScaledVector(uu, up); };

  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    const inCur = t >= T0(5) && t < T0(7), inSec = t >= T0(7) && t < T0(9), inWT = t >= T0(12) && t < T0(13), inCor = t >= T0(14) && t < T0(15);
    const studio = inCur || inSec || inWT || inCor;
    seaMesh.visible = !studio; world.visible = !studio;
    CUR.visible = inCur; SEC.visible = inSec; WT.visible = inWT; COR.visible = inCor;
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const fx = inCur ? [0, CZ] : inSec ? [SX - 30, 0] : inWT ? [WX, 0] : inCor ? [CX + 180, CZ2] :
      t < T0(1) ? [-140, 30] : t < T0(4) ? [40, 0] : t < T0(5) ? [-XT, 0] : t < T0(13) ? [wheelX(t), 0] : t < T0(14) ? [XC, 0] : t < T0(17) ? [camS15(t).pos[0] + 40, 0] : t < T0(18) ? [0, 0] : [XT, 0];
    focusSun(fx[0], fx[1]);
    rippleTexture().offset.set(t * 0.03, -t * 0.06);

    // chop patch: hook, ship bump, pontoon
    chopM.visible = !studio && ((t >= T0(2) && t < T0(3)) || (t >= T0(13) && t < T0(14)));
    if (chopM.visible) { if (t < T0(1)) chopM.position.set(-100, -0.35, 60); else if (t < T0(3)) chopM.position.set(60, -0.35, -40); else chopM.position.set(XC, -0.35, 10); chopM.userData.update(t, 0.8); }

    walkers.forEach(w => { w.p.position.set(w.x, 0.6, ((w.z0 + w.v * t + 80) % 160 + 160) % 160 - 80); w.p.position.y = 0.6 + Math.abs(Math.sin(t * 8 + w.z0)) * 0.05; });
    gulls.forEach((g, n) => { const a = t * 0.5 + n * 0.9; g.g.position.set(-110 + Math.cos(a) * (30 + n * 6) + (t < T0(1) ? -t * 6 : 0), 6 + n * 1.5 + Math.sin(t * 1.3 + n) * 1.2, 60 + Math.sin(a) * (24 + n * 4)); g.g.rotation.y = -a; g.wings.forEach(w => (w.rotation.x = Math.sin(t * 9 + n) * 0.6 * w.userData.s)); });
    banks.forEach((b, n) => { const k = t >= T0(2) ? prog(t, T0(2) + 0.2, D(2) + 2, ease.inOut) : 0; b.m.position.set(b.x + 30 * k * (n % 2 ? 1 : -1), -0.45, b.z + 22 * k * (n % 3 - 1)); b.m.rotation.y = 0.3 * k * (n % 2 ? 1 : -1); });

    // towers: hook (full) -> hidden (S1-S3) -> slipform (S4) -> full
    const tk = t < T0(1) ? 1 : t < T0(4) ? 0 : prog(t, T0(4) + 0.2, D(4) - 0.6, ease.inOut);
    towers.forEach((tw0, n) => tw0.set(n === 0 ? tk : (t < T0(1) ? 1 : t < T0(4) ? 0 : prog(t, T0(4) + 0.5, D(4) - 0.8, ease.inOut))));
    const ak = prog(t, 1.4, 1.1, ease.out);
    axes.forEach((m, n) => { m.visible = t < T0(1) && ak > 0.01; const s = n ? 1 : -1; const tx = towers[n].x; m.position.set(tx, 0, 0); setRod(m, V(tx, 0, 0), V(tx + s * Math.tan(0.06) * 66 * ak, 66 * ak + 0.01, 0)); });
    showAt(lblPar, t, 2.1, T0(1));
    showAt(lbl155, t, tw(/hundred/i, 4, T0(4) + 2.4), T0(5));

    // piers (S1-S3)
    piers.forEach((g, n) => { const ta = T0(1) + 0.2 + n * 0.14; const up = prog(t, ta, 0.45, ease.back), down = prog(t, T0(3) + 0.1 + n * 0.04, 0.8, ease.in); g.visible = t >= ta && t < T0(4) && down < 1; g.scale.y = Math.max(0.01, up * (1 - down)); });
    // bump ship (S1-S2)
    { const on2 = t >= T0(1) && t < T0(3); bumpShip.visible = on2;
      const tHit = T0(2) + 2.2;
      let z = -110 + (t - T0(1)) * 9;
      const zHit = -4.5 - 15, zAt = -110 + (tHit - T0(1)) * 9;
      const shift = zHit - zAt;
      z += shift * prog(t, T0(1), tHit - T0(1), ease.linear);
      let rz = 0;
      if (t > tHit) { const d = t - tHit; z = zHit - 3 * ease.out(Math.min(1, d / 0.6)); rz = 0.08 * Math.sin(d * 9) * Math.exp(-d * 1.2); }
      bumpShip.position.set(60, 0, Math.min(z, zHit)); bumpShip.rotation.set(rz, 0, rz * 0.6);
      if (t < T0(1)) { bumpShip.visible = true; bumpShip.position.set(-158, 0, 60 + t * 9); bumpShip.rotation.set(0, 0, 0.02 * Math.sin(t * 2)); }
      showAt(warn, t, tHit + 0.05, T0(3)); }
    arcDots.forEach((m, n) => { const ta = T0(3) + 0.5 + n * 0.03; m.visible = t >= ta && t < T0(4); if (m.visible) { const k = prog(t, ta, 0.3, ease.back); m.scale.setScalar(Math.max(0.01, k)); } });
    showAt(lbl1410, t, tw(/1|thousand/i, 3, T0(3) + 1.6), T0(4));

    // cables + catwalk + wheels (S9-S11), permanent from S9
    const ck = t < T0(9) ? -1 : t < T0(13) ? prog(t, T0(9) + 0.3, T1(11) - T0(9) - 0.3, ease.linear) : 1;
    const ci = ck < 0 ? -1 : Math.min(3, Math.floor(ck * 3.999));
    cables.forEach((pair, i) => pair.forEach(m => (m.visible = i === ci)));
    catwalk.visible = t >= T0(9) && t < T0(13);
    const wOn = t >= T0(9) && t < T0(12);
    const wx = wheelX(t), gk = gust(t);
    wheels.forEach((g, n) => {
      g.visible = wOn; if (!wOn) return;
      g.position.set(wx, cableY(wx) + 1.3, g.userData.z + (n ? 1 : -1) * 0.0);
      g.children[0].rotation.z = -t * 5; g.children.filter(c => c.userData.spoke).forEach((s, k) => (s.rotation.z = -t * 5 + k * Math.PI / 4));
    });
    trails.forEach((tr, n) => tr.forEach((m, k) => {
      m.visible = wOn; if (!wOn) return;
      const z0 = wheels[n].userData.z, xa = wx - k * 2.6, xb = wx - (k + 1) * 2.6;
      const off = kk => gk * 3.2 * Math.max(0, 1 - kk / 9) * Math.sin(t * 7 + kk * 0.5);
      setRod(m, V(xa, cableY(xa) + 0.25 - k * 0.0, z0 + off(k)), V(xb, cableY(xb) + 0.25, z0 + off(k + 1)));
    }));
    streaks.forEach((m, n) => { m.visible = t >= T0(11) && t < T0(12) && gk > 0.05; if (!m.visible) return; const u = ((t * 1.4 + n * 0.137) % 1); m.position.set(wx - 6 + (n % 6) * 3, cableY(wx) - 4 + (n % 5) * 2.4, -30 + u * 60); m.rotation.y = Math.PI / 2; m.material.opacity = 0.8 * gk; });
    { const c = V(wx + 4, cableY(wx) + 9.5, LZ); lbl71.position.copy(c); showAt(lbl71, t, tw(/71|seventy/i, 11, T0(11) + 0.4), T0(12)); }
    // cross-section disc (S10)
    disc.visible = t >= T0(10) && t < T0(11);
    strands.forEach((m, n) => { const ring = n === 0 ? 0 : n < 7 ? 1 : n < 19 ? 2 : 3; const ta = T0(10) + 0.3 + ring * 0.35 + (n % 7) * 0.04; m.visible = t >= ta; if (m.visible) { const k = prog(t, ta, 0.35, ease.back); m.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); m.material.emissiveIntensity = 0.9 * Math.max(0, 1 - (t - ta) / 0.6); } });
    showAt(lblWires, t, tw(/fifteen|15/i, 10, T0(10) + 1.2), T0(11));
    showAt(lbl5mm, t, tw(/five|^5$/i, 10, T0(10) + 2.6), T0(11));

    // deck (S13 on) + erection
    const deckOn = t >= T0(13);
    segs.forEach((m, i) => (m.visible = deckOn && !(i === GI && t < T0(14))));
    hangers.visible = deckOn; deckTop.visible = t >= T0(14);
    { const on13 = t >= T0(13) && t < T0(14); pontoon.visible = on13; liftBox.visible = on13; gantries.forEach(g => (g.visible = on13)); liftLines.forEach(m => (m.visible = on13));
      if (on13) {
        const pz = lerp(-80, 0, prog(t, T0(13), 1.7, ease.out)); pontoon.position.set(XC, 0, pz); pontoon.rotation.z = 0.015 * Math.sin(t * 2);
        const lk = prog(t, T0(13) + 1.8, D(13) - 1.6, ease.inOut);
        const y = lerp(0.45 + 0.45 * DD, DY - 0.55 * DD, lk);
        liftBox.position.set(XC, y, pz * (1 - lk)); liftBox.rotation.x = 0.03 * Math.sin(t * 3) * (1 - lk);
        const corners = [[-1.8, -2.6], [1.8, -2.6], [-1.8, 2.6], [1.8, 2.6]];
        liftLines.forEach((m, k) => { const [dx, dz] = corners[k]; const zc = dz < 0 ? -LZ : LZ; setRod(m, V(XC + dx, y + 0.6, liftBox.position.z + dz), V(XC + dx * 0.5, cableY(XC) - 0.7, zc)); });
      } }
    showAt(lbl124, t, tw(/hundred|124/i, 13, T0(13) + 0.6), T0(14));
    // traffic from S15
    cars.forEach(o => { o.c.visible = t >= T0(15); if (!o.c.visible) return; const span = XAS - XAN; const s = ((o.x0 + o.dirn * o.v * t) % span + span) % span; o.c.position.set(XAN + s, DY + 0.1, o.lane); o.c.rotation.y = o.dirn > 0 ? 0 : Math.PI; });
    // finale labels (camera-relative during S15-S16)
    { const c = camS15(t); lblLong.position.copy(camRel(c, 26, 7.2)); showAt(lblLong, t, tw(/longest/i, 15, T0(15) + 2.6), T0(16));
      const yk = prog(t, T0(16) + 0.2, tw(/ninety/i, 16, T0(16) + 2.2) - T0(16) - 0.2, ease.inOut), yi = t < T0(16) ? 0 : Math.round(yk * 17);
      years.forEach((l, n) => { l.position.copy(camRel(c, 26, 13.5)); const show = (t >= tw(/nineteen|1981/i, 15, T0(15) + 1.4) && t < T0(16) && n === 0) || (t >= T0(16) && t < T0(17) && n === yi); l.visible = show; if (show) kit.popScale(l, n === 17 ? prog(t, T0(16) + 0.2 + yk * 0, 0.4, ease.back) : 1); });
      if (t >= tw(/nineteen|1981/i, 15, T0(15) + 1.4) && t < T0(16)) pop(years[0], t, tw(/nineteen|1981/i, 15, T0(15) + 1.4));
      if (t >= T0(16) && t < T0(17) && yi === 17) pop(years[17], t, tw(/ninety/i, 16, T0(16) + 2.2));
      lblJapan.position.copy(camRel(c, 26, 6.6)); showAt(lblJapan, t, tw(/japan/i, 16, T0(16) + 3.0), T0(17)); }
    { const c = camRev(t); title.position.copy(camRel(c, 120, 52)); sub.position.copy(camRel(c, 120, 38)); }
    showAt(title, t, T0(17) + 0.5, T0(18));
    showAt(sub, t, T0(17) + 1.0, T0(18));

    // curvature studio
    if (inCur) {
      const k = curvK(t), R = 150 / Math.max(k, 0.03);
      planet.scale.set(R, 1, R); planet.position.set(0, -R - 1.5, 0);
      layers.forEach((m, n) => { const r = R * m.userData.f; m.scale.set(r, 1, r); m.position.set(0, -R - 1.5, 0.4 + n * 0.3); m.rotation.y = t * (n % 2 ? 0.35 : -0.25) * (1 + n * 0.3); });
      planet.rotation.y = t * 0.05;
      arcSegs.forEach(({ m, s }) => { const p = arcPt(s, R); m.position.set(p.x, p.y, 0); m.rotation.z = -p.th; });
      miniT.forEach((g, n) => { const s = n ? SPAN : -SPAN, p = arcPt(s, R); g.position.set(p.x, p.y + 1.4 * Math.cos(p.th), 0); g.rotation.z = -p.th; });
      const tops = [-SPAN, SPAN].map(s => { const p = arcPt(s, R); return V(p.x + Math.sin(p.th) * 56, p.y + Math.cos(p.th) * 56, 6); });
      const centre = V(0, -R, 6);
      const rk = prog(t, T0(5) + 0.2, 0.6, ease.out);
      radials.forEach((m, n) => { m.visible = rk > 0.01; const a = tops[n], b = a.clone().lerp(centre, Math.min(1, 260 / a.distanceTo(centre)) * rk); setRod(m, a, b); });
      const tTop = [-SPAN, SPAN].map(s => { const p = arcPt(s, R); return V(p.x + Math.sin(p.th) * 41, p.y + Math.cos(p.th) * 41, 6); });
      const gk2 = prog(t, tw(/thirty/i, 6, T0(6) + 1.8), 0.6, ease.out);
      gapRod.visible = gk2 > 0.01; if (gapRod.visible) setRod(gapRod, tTop[0], tTop[0].clone().lerp(tTop[1], gk2));
    }
    showAt(lbl36, t, tw(/thirty/i, 6, T0(6) + 1.8), T0(7));
    showAt(lblEx, t, tw(/thirty/i, 6, T0(6) + 1.8) + 0.5, T0(7));

    // foundations studio
    if (inSec) {
      const wob = t < T0(8) ? prog(t, T0(7) + 1.6, 1.4) : 1 - prog(t, T0(8) + 1.2, 1.2);
      secTower.rotation.z = 0.05 * wob * Math.sin(t * 5); secTower.position.y = -1.2 * wob;
      dim.forEach(m => (m.visible = t >= T0(7) + 0.8 && t < T0(8)));
      const dk = prog(t, T0(8) + 0.3, 1.8, ease.inOut);
      drums.forEach(m => { m.visible = t >= T0(8) + 0.2; m.position.y = lerp(10, -27, dk); });
      cracks.forEach(m => (m.visible = true));
      bubbles.forEach(b => { const u = (t * 0.35 + b.ph) % 1; b.m.position.set(b.x + Math.sin(t * 3 + b.ph * 9), -13 + u * 12.5, b.m.position.z); });
      fish.forEach((f, n) => { const x = ((f.ph + t * (6 + n)) % 220) - 170; f.g.position.set(n % 2 ? x : -40 - x, f.y, 6); f.g.rotation.y = n % 2 ? 0 : Math.PI; });
    }
    showAt(lbl500, t, tw(/hundred/i, 7, T0(7) + 1.4), T0(8));
    showAt(warnS, t, T0(7) + 2.6, T0(8));
    showAt(lbl24, t, tw(/twenty/i, 8, T0(8) + 1.6), T0(9));

    // wind tunnel
    if (inWT) {
      const flat = t < morphT;
      const amp = 0.5 * prog(t, T0(12) + 0.2, 1.2);
      plate.visible = flat; plate.rotation.z = amp * Math.sin(t * 7); plate.position.y = 16 + amp * 1.5 * Math.sin(t * 7 + 1);
      wing.visible = !flat; if (!flat) { const k = prog(t, morphT, 0.4, ease.back); wing.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); wing.rotation.z = 0.02 * Math.sin(t * 3); }
      wStreaks.forEach((s, n) => {
        const u = (t * 0.9 + s.ph) % 1, x = -40 + u * 80, dy = s.y0 - 16;
        let y = s.y0;
        if (flat) y += amp * 3 * Math.sin(x * 0.4 + t * 9 + n) * Math.exp(-dy * dy / 10) * clamp((x + 6) / 6);
        else y += Math.sign(dy || 1) * 1.3 * Math.exp(-(x * x) / 14) * Math.exp(-Math.abs(dy) / 3);
        s.m.position.set(x, y, s.z); s.m.rotation.z = flat ? 0.3 * Math.sin(x * 0.4 + t * 9 + n) * Math.exp(-dy * dy / 10) * amp : 0;
      });
    }
    showAt(lblFlat, t, T0(12) + 0.4, morphT);
    showAt(lblWing, t, morphT + 0.2, T0(13));

    // Gus
    let gOn = false;
    if (inCor) {
      gOn = true; gus.scale.setScalar(0.9); suitcase.visible = true;
      gus.position.copy(gusCor(t)); gus.rotation.set(0, 0, 0.06 * Math.sin((t - T0(14)) * 9)); gus.userData.flap(t, false);
    } else if (t >= T0(18) - 0.1) {
      gOn = true; suitcase.visible = false; gus.scale.setScalar(1.3);
      const k = prog(t, T0(18) - 0.1, 0.7, ease.out);
      gus.position.set(gusTop.x + lerp(6, 0, k), gusTop.y + lerp(5, 0, k), gusTop.z + lerp(-5, 0, k));
      gus.rotation.set(0, finA(finalU(t)) - Math.PI / 2 + 0.55 + Math.sin(t * 2.4) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    { const p = gusCor(t); bubHome.position.set(p.x - 0.3, 2.4, p.z + 0.2); showAt(bubHome, t, T0(14) + 0.3, T0(14) + 2.0); }
    showAt(lblBed, t, T0(14) + 3.6, T0(15));
    { const fc = finalCam(finalU(t)); const rx = fc.pos[2] - fc.look[2], rz = fc.look[0] - fc.pos[0], rl = Math.hypot(rx, rz); bubNext.position.set(gusTop.x + rx / rl * 1.6, gusTop.y + 1.5, gusTop.z + rz / rl * 1.6); }
    showAt(bubNext, t, T0(18) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.22 }));
  const s9 = t => { const x = wheelX(t), y = cableY(x); return { pos: [x - 9, y + 4.5, LZ + 13], look: [x + 6, y + 0.5, LZ - 1] }; };
  dir.follow(0, (t, u) => { const k = ease.in(u); return { pos: [lerp(-174.6, -170, u), lerp(2.3, 7, u * u), lerp(200, 30, u)], look: [lerp(-178, -176, k), lerp(1.5, 34, k), lerp(140, 0, Math.sqrt(u))] }; })
    .follow(T0(1), (t, u) => { const x = lerp(-275, -60, u); return { pos: [x, 10 - 2 * u, 20], look: [x + 36, 4, -2] }; })
    .follow(T0(2), (t, u) => { const a = lerp(-0.6, 0.5, u); return { pos: [60 + Math.sin(a) * 34, lerp(15, 10, u), -20 - Math.cos(a) * 34], look: [60, 2, -12] }; })
    .follow(T0(3), (t, u) => ({ pos: [lerp(-430, -300, u), lerp(11.5, 15, u), lerp(130, 95, u)], look: [lerp(-20, 10, u), 38, 0] }))
    .follow(T0(4), (t, u) => { const top = 1 + (TH - 1) * prog(t, T0(4) + 0.2, D(4) - 0.6, ease.inOut), a = lerp(0.1, 2.3, u); return { pos: [-XT + Math.cos(a) * 15, top + 2.5 + 3 * u, Math.sin(a) * 15], look: [-XT, top + 0.5, 0] }; })
    .follow(T0(5), (t, u) => ({ pos: [Math.sin(lerp(-0.42, 0.42, u)) * lerp(205, 185, u), lerp(14, -4, u), CZ + Math.cos(lerp(-0.42, 0.42, u)) * lerp(205, 185, u)], look: [0, lerp(-5, -12, u), CZ] }))
    .follow(T0(7), (t, u) => ({ pos: [SX + lerp(40, -50, u), lerp(26, 10, u), lerp(120, 100, u)], look: [SX + lerp(-15, -40, u), lerp(16, 12, u), 0] }))
    .follow(T0(8), (t, u) => ({ pos: [SX - 65 + Math.sin(lerp(0.7, -0.5, u)) * 70, lerp(4, -12, u), Math.cos(lerp(0.7, -0.5, u)) * 70], look: [SX - 65, -6, 0] }))
    .follow(T0(9), s9)
    .follow(T0(10), (t, u) => { const a = lerp(0.6, -0.5, u), r = lerp(30, 24, u); return { pos: [DISC.x + Math.sin(a) * r, DISC.y + 6 - 3 * u, DISC.z + Math.cos(a) * r], look: [DISC.x, DISC.y + 5, DISC.z] }; })
    .follow(T0(11), t => { const x = wheelX(t), y = cableY(x); return { pos: [x - 10, y + 6, LZ + 16], look: [x + 8, y + 1, LZ - 2] }; })
    .follow(T0(12), (t, u) => ({ pos: [WX + lerp(16, -12, u), lerp(23, 19.5, u), lerp(38, 28, u)], look: [WX, 18.5, 0] }))
    .follow(T0(13), (t, u) => ({ pos: [XC + lerp(18, 11, u), lerp(2.5, 4.5, u), lerp(30, 22, u)], look: [XC, lerp(2, DY + 3, ease.inOut(u)), lerp(-20, 0, u)] }))
    .follow(T0(14), t => { const u = t - T0(14), g = gusCor(t);
      if (u < 1.9) return { pos: [g.x + lerp(4.6, 3.6, u / 1.9), 1.7, CZ2 + lerp(1.8, 1.2, u / 1.9)], look: [g.x, 0.95, CZ2] };
      const k = ease.inOut(clamp((u - 1.9) / (D(14) + 0.12 - 1.9))), x = lerp(g.x + 3.6, CX + 344, k);
      return { pos: [x, 1.7, CZ2 + lerp(1.2, 0, k)], look: [x + 8, lerp(0.95, 2.0, k), CZ2] }; })
    .follow(T0(15), t => camS15(t))
    .follow(T0(17), t => camRev(t))
    .follow(T0(18), t => finalCam(finalU(t)));

  if (DEBUG) { const bc = bandCheck(THREE, scene, camera, 'humber'); const base = dir.apply.bind(dir); dir.apply = t => { const i = base(t); bc(t); return i; }; }

  // punch-zooms on punchlines and numbers
  dir.punch([tw(/1|thousand/i, 3), tw(/hundred/i, 4), T0(5), tw(/thirty/i, 6), tw(/hundred/i, 7), tw(/twenty/i, 8), tw(/fifteen|15/i, 10), tw(/71|seventy/i, 11), morphT, tw(/hundred|124/i, 13), T0(14) + 3.6, tw(/nineteen|1981/i, 15), tw(/ninety/i, 16), T0(17) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.1, tw(/1|thousand/i, 3, T0(3) + 1.6), tw(/hundred/i, 4, T0(4) + 2.4), tw(/thirty/i, 6, T0(6) + 1.8), tw(/hundred/i, 7, T0(7) + 1.4), tw(/twenty/i, 8, T0(8) + 1.6),
    tw(/fifteen|15/i, 10, T0(10) + 1.2), tw(/71|seventy/i, 11, T0(11) + 0.4), morphT + 0.2, tw(/hundred|124/i, 13, T0(13) + 0.6), T0(14) + 0.3, T0(14) + 3.6,
    tw(/longest/i, 15, T0(15) + 2.6), T0(17) + 0.5, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 2.2, type: 'thud' }, { t: T0(8) + 2.1, type: 'thud' }, { t: T1(13) - 0.2, type: 'thud' }, { t: tw(/ninety/i, 16, T0(16) + 2.2), type: 'ding' }, { t: T0(5) + 3.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`humber: ${segs.length} deck sections, ${hangerRods.length} hangers, ${piers.length} piers`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
