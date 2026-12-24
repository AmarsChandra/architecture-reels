// Bosjes Chapel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, LX, LZ, TH, FLAT, WX, WZ, BUT, roofY, shellGeo, panelList, panelGeo, instBoxes, mountain, capeDutch, tractor, setRod, unitRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, renderer, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  renderer.localClippingEnabled = true;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const WL = -0.12;                                   // final water level

  // ---------------- world: dry valley floor with a hole for the pool ----------------
  const PX = 26, PZ = 16, DRY = 0xd9c9a2, LAWN = 0x9fc979;
  const holeRects = (y, color, [x0, z0, x1, z1]) => {       // fill rectangle minus the pool hole
    const R = [[x0, z0, x1, -PZ], [x0, PZ, x1, z1], [x0, -PZ, -PX, PZ], [PX, -PZ, x1, PZ]];
    for (const [a, b, c, d] of R) kit.plane(scene, [c - a, d - b], color, [(a + c) / 2, y, (b + d) / 2]);
  };
  holeRects(0, DRY, [-1500, -1500, 1500, 1500]);
  holeRects(0.02, LAWN, [-75, -45, 75, 52]);
  // road + farm path
  kit.plane(scene, [3000, 8], 0x5d6166, [0, 0.04, 60]);
  for (let x = -1490; x < 1500; x += 12) kit.box(scene, [5, 0.03, 0.3], 0xf4f2ec, [x, 0.05, 60]);
  kit.plane(scene, [3.2, 40], 0xcbbd9f, [0, 0.04, 36]);

  // vineyards (instanced rows of vine blocks)
  const rv = rng(21), vA = [], vB = [];
  const field = (x0, z0, x1, z1) => {
    for (let z = z0; z < z1; z += 2.6) for (let x = x0; x < x1; x += 2.1) {
      const h = 1.0 + rv() * 0.4; (rv() < 0.5 ? vA : vB).push({ p: [x + 0.9, h / 2, z], s: [1.7, h, 0.6 + rv() * 0.25] });
    }
  };
  field(-230, 70, 230, 230); field(-230, -150, -110, 50); field(85, -150, 230, 50); field(-110, -150, 85, -55);
  instBoxes(scene, kit.mat(0x5f9a45), vA); instBoxes(scene, kit.mat(0x76ad52), vB);

  // mountains ringing the valley (three key peaks straight behind the chapel)
  const mtns = [];
  const keys = [[-260, -520, 170, 175], [0, -560, 190, 210], [260, -520, 170, 175]];
  keys.forEach(([x, z, r, h], k) => mtns.push(mountain(kit, scene, [x, z], r, h, [0x7d7468, 0x857a6c, 0x7d7468][k], 11 + k * 7)));
  const rm = rng(9);
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2 + rm() * 0.1, rad = 500 + rm() * 160;
    const x = Math.sin(a) * rad, z = Math.cos(a) * rad;
    if (z < -380 && Math.abs(x) < 400) continue;
    mtns.push(mountain(kit, scene, [x, z], 110 + rm() * 90, 90 + rm() * 110, [0x7d7468, 0x6f7a66, 0x857a6c][k % 3], 40 + k));
  }
  const tipOf = m => { const p = m.geometry.attributes.position; let best = null; for (let i = 0; i < p.count; i++) if (!best || p.getY(i) > best.y) best = V3(p.getX(i), p.getY(i), p.getZ(i)); return best.add(m.position); };
  const tips = mtns.slice(0, 3).map(tipOf);

  // trees, farmhouse, road traffic
  const rT = rng(5);
  for (let i = 0; i < 44; i++) { const x = -230 + i * 10.5 + rT() * 4; if (Math.abs(x) < 6) continue; kit.tree(scene, [x, 0, 66 + rT() * 2], 1.3 + rT() * 0.6); }
  for (let i = 0; i < 14; i++) kit.tree(scene, [-95 + rT() * 40, 0, -40 + rT() * 40], 1.5 + rT() * 0.8);
  for (let i = 0; i < 10; i++) kit.tree(scene, [40 + rT() * 30, 0, -40 + rT() * 20], 1.4 + rT() * 0.7);
  capeDutch(kit, scene, [-50, -22], 0.15);
  const cars = [];
  for (let n = 0; n < 8; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), z: dirn > 0 ? 61.8 : 58.2, v: dirn * (11 + n), x0: n * 85 }); }
  on(t => cars.forEach(c => c.g.position.set(-340 + (((c.x0 + c.v * t) % 680) + 680) % 680, 0.05, c.z)));
  const trac = tractor(kit, scene); on(t => trac.position.set(-46 + 4.5 * t, 0, 110.5));
  const trac2 = tractor(kit, scene, 0xd9553a); on(t => { trac2.position.set(80 - 4 * t, 0, -69.2); trac2.rotation.y = Math.PI; });

  // people: walkers on the farm path, visitors on the lawn, road-side walkers
  const walkers = [];
  for (let n = 0; n < 10; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x: -1.2 + (n % 2) * 2.2, v: 1.2 + (n % 3) * 0.2, ph: n * 4.3 });
  on(t => walkers.forEach(w => { const z = 56 - ((w.ph + w.v * t) % 40); w.p.position.set(w.x, 0.05 + Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, z); }));
  const lawnPeople = kit.crowd(scene, 22, [6, 18, 60, 48], 0.02, 13).filter(p => { if (Math.abs(p.position.x) < 4) p.position.x += 8; return true; });
  lawnPeople.forEach(p => (p.userData.x0 = p.position.x));
  on(t => lawnPeople.forEach((p, n) => { p.position.x = p.userData.x0 + Math.sin(t * 0.6 + n) * 2.5; p.position.y = 0.02 + Math.abs(Math.sin(t * 7 + n)) * 0.07; }));
  const roadPeople = kit.crowd(scene, 16, [-120, 54.5, 120, 55.5], 0.02, 29);
  roadPeople.forEach(p => (p.userData.x0 = p.position.x));
  on(t => roadPeople.forEach((p, n) => (p.position.x = p.userData.x0 + (n % 2 ? 1 : -1) * 1.3 * t)));

  // surveyor flags marking the site (hook)
  const flags = new THREE.Group(); scene.add(flags);
  for (const [x, z] of [[-WX, -WZ], [WX, -WZ], [WX, WZ], [-WX, WZ]]) { kit.box(flags, [0.15, 1.6, 0.15], 0xf4f2ec, [x, 0, z]); kit.box(flags, [0.7, 0.45, 0.05], 0xff6b3d, [x + 0.4, 1.15, z]); }
  const strMat = kit.mat(0xff6b3d);
  [[-WX, -WZ, WX, -WZ], [WX, -WZ, WX, WZ], [WX, WZ, -WX, WZ], [-WX, WZ, -WX, -WZ]].forEach(([a, b, c, d]) => kit.rod(flags, [a, 0.6, b], [c, 0.6, d], 0.05, 0, { material: strMat }));
  const surveyor = kit.person(scene, [WX + 2, 0.02, WZ + 3]);

  // ---------------- pool: pit walls, cover, water ----------------
  const pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [2 * PX, 1.6, 0.6], 0x9a948a, [0, -1.55, -PZ + 0.3]); kit.box(pit, [2 * PX, 1.6, 0.6], 0x9a948a, [0, -1.55, PZ - 0.3]);
  kit.box(pit, [0.6, 1.6, 2 * PZ], 0x9a948a, [-PX + 0.3, -1.55, 0]); kit.box(pit, [0.6, 1.6, 2 * PZ], 0x9a948a, [PX - 0.3, -1.55, 0]);
  const cover = kit.plane(scene, [2 * PX, 2 * PZ], LAWN, [0, 0.03, 0]);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x8c8478, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * PX - 0.4, 2 * PZ - 0.4), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const gravelC = new THREE.Color(0x8c8478), waterC = new THREE.Color(0x5f9fbf);

  // ---------------- the chapel ----------------
  const chapel = new THREE.Group(); scene.add(chapel);
  kit.box(chapel, [2 * WX + 1, 1.8, 2 * WZ + 1], 0xe9e4da, [0, -1.5, 0]);            // floor platform (top y 0.3)
  kit.box(chapel, [2.6, 1.75, 2 * PZ - 2 * WZ - 1.4], 0xe9e4da, [0, -1.5, (WZ + PZ) / 2 + 0.2]);  // bridge to the lawn
  for (let r = 0; r < 6; r++) for (const sz of [-1, 1]) kit.box(chapel, [1.6, 0.45, 4.2], 0x8a6a4a, [-7 + r * 2.4, 0.3, sz * 3.2]);   // benches
  const inside = kit.crowd(chapel, 7, [-9, -4, 9, 4], 0.3, 41);

  // naive version: four walls + heavy slab
  const walls = new THREE.Group(); scene.add(walls);
  const wallMat = kit.mat(0xa9a59e, { unique: true });
  const wallList = [kit.box(walls, [2 * WX + 0.5, FLAT, 0.5], 0, [0, 0, WZ], { material: wallMat }), kit.box(walls, [2 * WX + 0.5, FLAT, 0.5], 0, [0, 0, -WZ], { material: wallMat }),
    kit.box(walls, [0.5, FLAT, 2 * WZ], 0, [WX, 0, 0], { material: wallMat }), kit.box(walls, [0.5, FLAT, 2 * WZ], 0, [-WX, 0, 0], { material: wallMat })];
  const slab = kit.box(scene, [2 * LX, 0.9, 2 * LZ], 0, [0, FLAT - 0.5, 0], { material: kit.mat(0x9e9a93, { unique: true }) });
  const slabY0 = slab.position.y;

  // the thin shell roof (+ a coat copy used for the shotcrete sweep)
  const sGeo = shellGeo();
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.75, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const roof = new THREE.Mesh(sGeo, roofMat); roof.castShadow = roof.receiveShadow = true; scene.add(roof);
  const clipPl = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -100);
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xbdb6a9, roughness: 0.95, side: THREE.DoubleSide, clippingPlanes: [clipPl] });
  const coat = new THREE.Mesh(sGeo, coatMat); coat.castShadow = true; scene.add(coat);

  // buttresses under the four low points
  const butMat = kit.mat(0xe9e4da, { unique: true, emissive: 0xff8a2b, emissiveIntensity: 0 });
  const buts = BUT.map(([x, z]) => kit.box(scene, [1.8, roofY(x, z) + 1.55, 1.4], 0, [x, -1.5, z * 0.97], { material: butMat }));
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const arrows = BUT.filter(([, z]) => z > 0).map(([x, z]) => {
    const g = new THREE.Group(); scene.add(g);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 12), arrowMat); c.rotation.x = Math.PI; c.position.y = 0.7; g.add(c);
    kit.box(g, [0.35, 1.6, 0.35], 0, [0, 1.3, 0], { material: arrowMat });
    g.userData.base = V3(x, roofY(x, z) + TH + 0.3, z - 0.3); return g;
  });
  const lbl50 = BUT.filter(([, z]) => z > 0).map(([x, z]) => kit.label(scene, '≈ 50 t', [x, 5.6, z], 1.5));

  // glass panels + mullions
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa9d2e6, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  const mullMat = kit.mat(0x3a3f47);
  const panels = panelList(2).map((pn, k) => {
    const g = panelGeo(pn); const m = new THREE.Mesh(g, glassMat); scene.add(m);
    const mu = unitRod(mullMat); scene.add(mu);
    const c = [(pn.a[0] + pn.b[0]) / 2, (pn.a[1] + pn.b[1]) / 2], ang = Math.atan2(c[1], c[0]);
    return { pn, g, m, mu, ang };
  });
  // order panels for the pop-in: sweep around the building
  const pOrder = panels.map((p, k) => k).sort((a, b) => ((panels[a].ang + 7) % (2 * Math.PI)) - ((panels[b].ang + 7) % (2 * Math.PI)));
  pOrder.forEach((k, n) => (panels[k].n = n));

  // mould that doesn't fit (S11)
  const mould = new THREE.Group(); scene.add(mould);
  kit.box(mould, [2 * LX + 3, 0.8, 2 * LZ + 3], 0xb07a45, [0, 0, 0]);
  for (let x = -LX; x <= LX; x += 4) kit.box(mould, [0.5, 0.9, 2 * LZ + 3], 0x8a5a30, [x, 0.8, 0]);
  const lblMould = kit.label(scene, 'FACTORY MOULD', [0, 15.5, 0], 2.2);
  const lblX = kit.label(scene, 'X', [0, 15.5, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' });

  // construction (S12-S13): props, rebar, workers, pump + hose + spray
  const props = new THREE.Group(); scene.add(props);
  const propMat = kit.mat(0xd9a441);
  const propList = [];
  for (let x = -LX + 1.5; x < LX; x += 3) for (let z = -LZ + 1.5; z < LZ; z += 3) { const h = roofY(x, z) - 0.3; propList.push({ p: [x, 0.3 + h / 2, z], s: [0.18, h, 0.18] }); propList.push({ p: [x, roofY(x, z) - 0.15, z], s: [2.8, 0.18, 0.18] }); }
  instBoxes(props, propMat, propList, false);
  const rebar = new THREE.Group(); scene.add(rebar);
  const rebarMat = kit.mat(0xb5562d, { emissive: 0x6b2a10, emissiveIntensity: 0.4 });
  const tube = pts => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.11, 5), rebarMat); rebar.add(m); return m; };
  const rebars = [];
  for (let z = -LZ + 0.4; z <= LZ - 0.3; z += 1.5) rebars.push(tube(Array.from({ length: 33 }, (_, i) => { const x = -LX + 0.3 + (2 * LX - 0.6) * i / 32; return V3(x, roofY(x, z) + TH / 2, z); })));
  for (let x = -LX + 0.4; x <= LX - 0.3; x += 2) rebars.push(tube(Array.from({ length: 17 }, (_, i) => { const z = -LZ + 0.3 + (2 * LZ - 0.6) * i / 16; return V3(x, roofY(x, z) + TH / 2, z); })));
  const roofWorkers = [[-11, -3], [-5, 4], [2, -5], [7, 2], [12, -1], [-1, 7]].map(([x, z]) => { const p = kit.person(scene, [x, roofY(x, z) + TH, z]); p.userData.x0 = x; p.userData.z0 = z; return p; });
  const pump = new THREE.Group(); scene.add(pump); pump.position.set(-27, 0, -17);
  kit.box(pump, [8, 0.6, 2.5], 0x2b2f33, [0, 0.6, 0]); kit.box(pump, [2.2, 2.4, 2.5], 0xf2c14e, [3.2, 0.9, 0]); kit.box(pump, [5, 2.2, 2.4], 0xe86a5c, [-1.2, 1.2, 0]);
  kit.box(pump, [1.2, 2.0, 1.2], 0x555b61, [-3, 3.4, 0]);
  const hoseMat = kit.mat(0x222222);
  const hose = [0, 1, 2].map(() => { const m = unitRod(hoseMat); scene.add(m); return m; });
  const sprayMat = kit.mat(0xbdb6a9, { emissive: 0x444444, emissiveIntensity: 0.3 });
  const spray = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), sprayMat); scene.add(m); return m; });
  const nozzleMan = kit.person(scene, [0, 0, 0]);
  const lbl74 = kit.label(scene, '74 m³ CONCRETE', [0, 16.5, 0], 2.4);

  // skyline trace (S4-S5)
  const NT = 41, traceMat = new THREE.MeshBasicMaterial({ color: 0xffd35a, depthTest: false, fog: false });
  const trace = Array.from({ length: NT - 1 }, () => { const m = unitRod(traceMat); m.renderOrder = 5; m.castShadow = false; scene.add(m); return m; });
  const keyR = [tips[0], tips[0].clone().lerp(tips[1], 0.5).setY(70), tips[1], tips[1].clone().lerp(tips[2], 0.5).setY(70), tips[2]];
  const ridgePts = Array.from({ length: NT }, (_, i) => {
    const s = i / (NT - 1) * 4, k = Math.min(3, Math.floor(s)), f = s - k;
    const q = keyR[k].clone().lerp(keyR[k + 1], f); q.y += (i % 2 ? 1 : -1) * 9 * Math.sin(f * Math.PI); return q;
  });
  const edgePts = Array.from({ length: NT }, (_, i) => { const x = -LX + 2 * LX * i / (NT - 1); return V3(x, roofY(x, LZ) + TH + 0.05, LZ + 0.15); });
  const lblSky = kit.label(scene, 'COPY THE SKYLINE', [0, 255, -540], 44, { color: '#ffd35a' });

  // overlays for the problem beats
  const bubView = kit.bubble(scene, "Where's the view?", [2, 2.25, 15], 0.7);
  const viewer = kit.person(scene, [2, 0.02, 15]);
  const warn = kit.label(scene, '!', [8, 9.5, WZ], 3.2, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblThin = kit.label(scene, 'THIN SHELL', [15, 12.6, LZ], 1.2);
  const lblGlass = kit.label(scene, 'WALLS = GLASS', [0, 15, 0], 2.6);

  // Gus + splash
  const gus = kit.pigeon(scene, 0.9);
  const ringMat = kit.mat(0xffffff, { unique: true, transparent: true, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 32), ringMat); ring.rotation.x = Math.PI / 2; scene.add(ring);
  const drops = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), ringMat); scene.add(m); return m; });
  const bubWhoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 1.0);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.8);

  // titles
  const title = kit.label(scene, 'BOSJES CHAPEL', [0, 24, 0], 4.2);
  const sub = kit.label(scene, 'Western Cape · 2016', [0, 19.2, 0], 2.1);

  // ---------------- reflection: mirrored copies below the water line ----------------
  const mirror = new THREE.Group(); mirror.position.y = 2 * WL; mirror.scale.y = -1; scene.add(mirror);
  const mRoof = new THREE.Mesh(sGeo, roofMat); mirror.add(mRoof);
  panels.forEach(p => { p.mm = new THREE.Mesh(p.g, glassMat); mirror.add(p.mm); });
  kit.box(mirror, [2 * WX + 1, 0.3 - WL, 2 * WZ + 1], 0xe9e4da, [0, WL, 0]);
  BUT.forEach(([x, z]) => kit.box(mirror, [1.8, roofY(x, z) - WL + 0.05, 1.4], 0, [x, WL, z * 0.97], { material: butMat }));
  mtns.forEach(m => { const c = new THREE.Mesh(m.geometry, m.material); c.position.copy(m.position); mirror.add(c); });
  mirror.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

  // ---------------- timeline ----------------
  const gusLand = V3(5.0, 0, 8.0), gusDip = V3(8, 0, 8.9), gusWater = V3(8.6, WL, 10.9);
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // S0 site flags
    flags.visible = surveyor.visible = t < T0(1) + 0.4;
    // S1 walls rise, slab drops; S6 walls wobble; S7 walls sink
    walls.visible = t >= T0(1) && t < T0(7) + 0.8;
    walls.scale.y = Math.max(0.001, prog(t, T0(1) + 0.1, 1.3, ease.out));
    walls.position.y = -(FLAT + 1) * prog(t, T0(7) + 0.05, 0.6, ease.in);
    wallList.forEach((w, n) => { const wb = t >= T0(6) + 0.4 && t < T0(7) + 0.8 ? Math.sin(t * 17 + n * 1.7) * 0.035 : 0; w.rotation.x = n < 2 ? wb : 0; w.rotation.z = n >= 2 ? wb : 0; });
    const morphStart = T0(5) + 1.3;
    slab.visible = t >= T0(1) && t < morphStart;
    slab.position.y = slabY0 + 26 * (1 - prog(t, T0(1) + 1.4, 0.55, ease.in));
    const morph = prog(t, morphStart, 2.4, ease.inOut);
    const lift = 4.5 * prog(t, T0(17) + 0.4, 2.6, ease.inOut);
    sGeo.userData.update(morph, lift);
    roof.visible = t >= morphStart;

    // S3 viewer bubble
    viewer.visible = t >= T0(3) && t < T0(4);
    vis(bubView, t, T0(3) + 1.1, T0(4)); if (bubView.visible) pop(bubView, t, T0(3) + 1.1);

    // S4-S5 skyline trace: draws along the ridge, then flies onto the roof edge
    const draw = prog(t, T0(4) + 0.3, 1.8, ease.inOut), fly = t < T0(5) ? 0 : 1;
    const traceOn = t >= T0(4) && t < morphStart + 2.6;
    const pts = ridgePts.map((q, i) => { const k = prog(t, T0(5) + 0.1 + i * 0.012, 1.1, ease.inOut) * fly; return q.clone().lerp(edgePts[i], k); });
    trace.forEach((m, i) => {
      m.visible = traceOn && i / (NT - 1) < draw;
      if (!m.visible) return;
      const k = prog(t, T0(5) + 0.1, 1.1, ease.inOut) * fly, fade = 1 - prog(t, morphStart + 1.8, 0.8);
      setRod(m, pts[i], pts[i + 1], lerp(2.6, 0.16, k) * Math.max(0.02, fade));
    });
    vis(lblSky, t, T0(4) + 0.5, T0(5)); if (lblSky.visible) pop(lblSky, t, T0(4) + 0.5);

    // S6 warning
    vis(warn, t, T0(6) + 0.5, T0(7)); if (warn.visible) pop(warn, t, T0(6) + 0.5);
    // S8 thin shell label
    vis(lblThin, t, T0(8) + 1.2, T0(9)); if (lblThin.visible) pop(lblThin, t, T0(8) + 1.2);

    // buttresses (appear when walls go), glow + arrows in S9
    buts.forEach(b => { b.visible = t >= T0(7) + 0.2; b.scale.y = Math.max(0.01, prog(t, T0(7) + 0.2, 0.5, ease.out)); });
    butMat.emissiveIntensity = t >= T0(9) && t < T0(10) ? 0.3 + 0.7 * Math.abs(Math.sin((t - T0(9)) * 3)) : 0;
    arrows.forEach((a, n) => { a.visible = t >= T0(9) + 0.4 && t < T0(10); a.position.copy(a.userData.base); a.position.y += 2.4 - 1.6 * Math.abs(Math.sin((t - T0(9)) * 3 + n)); });
    const t50 = at(/^50/, T0(9), T0(9) + 3.5) - 0.1;
    lbl50.forEach((l, n) => { vis(l, t, t50 + n * 0.25, T0(10)); if (l.visible) pop(l, t, t50 + n * 0.25); });

    // glass panels pop in around the building (S10) and follow the roof afterwards
    const NP = panels.length;
    panels.forEach(p => {
      const ta = T0(10) + 0.2 + p.n / NP * 2.6, k = t < ta ? 0 : prog(t, ta, 0.35, ease.back);
      p.m.visible = p.mu.visible = k > 0.001; p.mm.visible = p.m.visible;
      if (!p.m.visible) return;
      if (lift > 0 || !p.ok) { p.g.userData.update(1, lift); p.ok = lift === 0; }
      p.m.scale.y = k;
      const [x, z] = p.pn.a; setRod(p.mu, V3(x, 0.3, z), V3(x, 0.3 + (roofY(x, z, 1, lift) - 0.3) * k, z), 0.07);
    });
    vis(lblGlass, t, T0(10) + 1.0, T0(11)); if (lblGlass.visible) pop(lblGlass, t, T0(10) + 1.0);

    // S11 mould slams down and doesn't fit
    mould.visible = t >= T0(11) && t < T0(12);
    const md = prog(t, T0(11) + 0.1, 0.7, ease.in), shake = t > T0(11) + 0.8 ? Math.sin(t * 40) * 0.04 * (1 - prog(t, T0(11) + 0.8, 1.2)) : 0;
    mould.position.set(0, lerp(40, 10.4 + 0.4, md), 0); mould.rotation.set(shake, 0, shake * 0.6 + (md >= 1 ? 0.035 : 0));
    vis(lblMould, t, T0(11) + 0.3, T0(11) + 1.3); if (lblMould.visible) pop(lblMould, t, T0(11) + 0.3);
    vis(lblX, t, T0(11) + 1.3, T0(12)); if (lblX.visible) pop(lblX, t, T0(11) + 1.3);

    // S12-S13 construction: x-ray roof, props, rebar, workers, shotcrete sweep
    const build = t >= T0(12) && t < T0(14);
    roofMat.opacity = build ? 0.16 : 1; roofMat.depthWrite = !build;
    props.visible = build; rebar.visible = build;
    rebars.forEach((m, n) => { m.visible = build && t >= T0(12) + 0.15 + n * 0.03; });
    roofWorkers.forEach((p, n) => { p.visible = build; if (!build) return; const x = p.userData.x0 + Math.sin(t * 0.9 + n) * 1.2, z = p.userData.z0; p.position.set(x, roofY(x, z) + TH + Math.abs(Math.sin(t * 6 + n)) * 0.1, z); });
    const sweep = lerp(-LX - 0.5, LX + 0.5, prog(t, T0(13) + 0.2, D(13) - 0.4, ease.linear));
    coat.visible = build && t >= T0(13); clipPl.constant = sweep;
    pump.visible = build;
    const nz = Math.sin(t * 2.2) * 5, target = V3(sweep, roofY(sweep, nz) + TH, nz), nozzle = target.clone().add(V3(-2.2, 2.6, 0.6));
    hose.forEach(h => (h.visible = build && t >= T0(13)));
    nozzleMan.visible = build && t >= T0(13); nozzleMan.position.set(nozzle.x - 0.6, roofY(nozzle.x - 0.6, nozzle.z) + TH, nozzle.z);
    if (build && t >= T0(13)) {
      const a = V3(-30, 4.4, -17), b = V3(-24, 15, -12), c = V3(nozzle.x - 3, 14, nozzle.z);
      setRod(hose[0], a, b, 0.22); setRod(hose[1], b, c, 0.18); setRod(hose[2], c, nozzle, 0.12);
    }
    spray.forEach((m, n) => { m.visible = build && t >= T0(13); if (!m.visible) return; const ph = ((t * 2.6 + n / spray.length) % 1); m.position.copy(nozzle).lerp(target, ph); m.position.x += Math.sin(n * 3.1) * ph * 0.8; m.position.z += Math.cos(n * 2.3) * ph * 0.8; });
    const t74 = at(/^74/, T0(13), T0(13) + 5) - 0.1;
    vis(lbl74, t, t74, T0(14)); if (lbl74.visible) pop(lbl74, t, t74);
    coatMat.color.setHex(0xbdb6a9);

    // S14-S15 pool: pit opens, water rises and starts reflecting
    cover.visible = t < T0(14);
    water.visible = t >= T0(14);
    const fill = prog(t, T0(15) + 0.2, 1.8, ease.inOut);
    water.position.y = lerp(-1.4, WL, fill);
    waterMat.color.copy(gravelC).lerp(waterC, fill); waterMat.opacity = lerp(1, 0.55, fill);
    mirror.visible = t >= T0(15) + 0.4;
    pit.visible = t >= T0(14);

    // S16 Gus lands on the low dip, slides off into the pool; S18-S19 perches on a lifted corner
    let gOn = false; gus.rotation.set(0, 0, 0);
    const onRoof = (v, l = lift) => V3(v.x, roofY(v.x, v.z, 1, l) + TH, v.z);
    bubWhoa.visible = false; ring.visible = false; drops.forEach(d => (d.visible = false));
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const u = t - T0(16);
      const L = onRoof(gusLand), Dp = onRoof(gusDip);
      if (u < 1.2) { const k = ease.out(u / 1.2); gus.position.copy(V3(-4, 12, 18).lerp(L, k)); gus.rotation.y = -0.4; gus.userData.flap(t, k < 0.97); }
      else if (u < 2.4) { const k = ease.in((u - 1.2) / 1.2); const q = gusLand.clone().lerp(gusDip, k); gus.position.copy(onRoof(q)); gus.rotation.y = -Math.atan2(gusDip.z - gusLand.z, gusDip.x - gusLand.x); gus.rotation.z = -0.35; gus.userData.flap(t, false); }
      else if (u < 2.85) { const k = (u - 2.4) / 0.45; gus.position.copy(Dp.clone().lerp(gusWater, k)); gus.position.y = lerp(Dp.y, WL - 0.25, k * k) + Math.sin(k * Math.PI) * 0.4; gus.rotation.z = -0.9 * k; gus.userData.flap(t, true); }
      else { gus.position.copy(gusWater); gus.position.y = WL - 0.35 + Math.sin(t * 5) * 0.06; gus.rotation.y = -0.6 + Math.sin(t * 1.3) * 0.2; gus.userData.flap(t, false); }
      if (u > 1.3 && u < 2.9) { bubWhoa.visible = true; bubWhoa.position.copy(gus.position).add(V3(-0.3, 1.25, 0)); pop(bubWhoa, t, T0(16) + 1.3, 0.3); }
      if (u > 2.8) {
        const k = clamp((u - 2.8) / 1.0); ring.visible = k < 1; ring.position.set(gusWater.x, WL + 0.03, gusWater.z); ring.scale.setScalar(0.3 + 2.4 * k); ringMat.opacity = 1 - k;
        drops.forEach((d, n) => { const a = n / drops.length * Math.PI * 2, kk = clamp((u - 2.8) / 0.6); d.visible = kk < 1; d.position.set(gusWater.x + Math.cos(a) * 1.2 * kk, WL + Math.sin(kk * Math.PI) * 1.1, gusWater.z + Math.sin(a) * 1.2 * kk); });
      }
    } else if (t >= T0(18) + 0.4) {
      gOn = true; const k = prog(t, T0(18) + 0.4, 1.8, ease.out), C = onRoof(V3(15.2, 0, 8.3));
      gus.position.copy(V3(-10, 26, 30).lerp(C, k)); gus.rotation.y = -0.7 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
      bubNext.position.copy(C).add(V3(-0.4, 1.6, 0)); vis(bubNext, t, T0(19) + 0.5, 1e9); if (bubNext.visible) pop(bubNext, t, T0(19) + 0.5);
    }
    gus.visible = gOn; if (!gOn) bubNext.visible = false;

    // S18 titles
    vis(title, t, T0(18) + 0.6, T0(19) + 0.3); if (title.visible) pop(title, t, T0(18) + 0.6);
    vis(sub, t, T0(18) + 1.1, T0(19) + 0.3); if (sub.visible) pop(sub, t, T0(18) + 1.1);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.18, drift: 0.3 }));
  dir.add({ t0: 0, from: { pos: [-34, 4.5, 180], look: [-14, 3, 110] }, to: { pos: [-8, 9, 86], look: [0, 5, 0] }, ease: ease.linear, push: 0, drift: 0.25 })     // S0 hook over the vines
    .add({ t0: T0(1), from: { pos: [50, 16, 50], look: [0, 3, 0] }, to: { pos: [33, 8, 35], look: [0, 3, 0] }, drift: 0.3 })                                   // S1 naive box
    .add({ t0: T0(2), from: { pos: [27, 6, 21], look: [0, 3.5, 0] }, to: { pos: [14, 3.5, 14], look: [0, 3.5, 0] }, push: 0.1, ease: ease.linear })                                   // S2 small problem
    .add({ t0: T0(3), from: { pos: [-9, 1.7, 31], look: [-3, 4.5, -40] }, to: { pos: [6, 1.8, 25], look: [2, 4.5, -40] }, push: 0.05, drift: 0.1 })              // S3 bunker hides the view
    .add({ t0: T0(4), from: { pos: [10, 6, 160], look: [0, 60, -450] }, to: { pos: [-6, 14, 120], look: [0, 105, -450] }, push: 0.05, drift: 0.08, fov: 55 })     // S4 skyline
    .add({ t0: T0(5), from: { pos: [36, 10, 100], look: [0, 70, -250] }, to: { pos: [-6, 7, 32], look: [-16, 4, -8] }, drift: 0.6, ease: ease.linear })                             // S5 fold roof
    .add({ t0: T0(6), from: { pos: [24, 5, 24], look: [2, 4, 7] }, to: { pos: [9, 3.5, 17], look: [2, 4, 7] }, drift: 0.9 })                                     // S6 walls clash
    .add({ t0: T0(7), from: { pos: [26, 2.5, 19], look: [0, 4, 7] }, to: { pos: [12, 6, 19], look: [0, 4, 7] }, ease: ease.linear, push: 0, drift: 0.4 })   // S7 walls sink
    .add({ t0: T0(8), from: { pos: [-30, 7, 30], look: [0, 5, 0] }, to: { pos: [21, 11, 17], look: [14, 9.5, 8] }, push: 0, drift: 0.3 })     // S7-S8 hover, thin edge
    .add({ t0: T0(9), from: { pos: [-16, 5, 40], look: [0, 2.5, 9] }, to: { pos: [10, 2.8, 26], look: [0, 2.2, 9] }, drift: 0.6 })                                     // S9 buttresses
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 38, radius2: 30, height: 8, height2: 5, a0: 1.0, a1: 0.25, lookY: 4.5 }, push: 0 })                   // S10 glass
    .add({ t0: T0(11), from: { pos: [36, 21, 46], look: [0, 9, 0] }, to: { pos: [27, 15, 35], look: [0, 9, 0] } })                                              // S11 mould
    .add({ t0: T0(12), from: { pos: [-38, 9, 33], look: [-8, 5, 0] }, to: { pos: [10, 12, 27], look: [5, 6, 0] }, drift: 0.2 })                                  // S12-S13 build
    .add({ t0: T0(14), from: { pos: [-40, 4, 32], look: [0, 2, 0] }, to: { pos: [-9, 1.3, 19.5], look: [4, 3, -2] }, drift: 0.5 })                              // S14-S15 pool
    .add({ t0: T0(16), from: { pos: [20, 9, 23], look: [6, 3, 9] }, to: { pos: [10.5, 4.0, 14], look: [7.5, 1.2, 9.8] }, push: 0.05, drift: 0.8, ease: ease.linear })       // S16 Gus
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 54, radius2: 42, height: 16, height2: 9, a0: -0.9, a1: 0.65, lookY: 6 }, push: 0 })                   // S17 corners lift
    .add({ t0: T0(18), from: { pos: [-32, 8, 64], look: [0, 10, 0] }, to: { pos: [23, 16.5, 17], look: [15.2, 14.8, 8.3] }, push: 0, drift: 0.3 }); // S18-S19 reveal

  dir.punch([T0(2), T0(7), at(/^50/, T0(9)), T0(12), at(/^74/, T0(13)), T0(17) + 0.4, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.95, type: 'thud' }, { t: T0(11) + 0.8, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: T0(12), type: 'ding' }, { t: T0(16) + 2.8, type: 'pop' });
  [T0(3) + 0.7, T0(4) + 0.5, T0(6) + 0.5, T0(8) + 1.2, at(/^50/, T0(9), T0(9) + 3.5), T0(10) + 1.0, T0(11) + 1.3, at(/^74/, T0(13), T0(13) + 5), T0(18) + 0.6, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));

  // framing checks: is the subject visible from the camera at key moments?
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== water && o !== cover && o.material !== glassMat) occ.push(o); });
  const check = (name, tt, target) => { update(tt); dir.apply(tt); scene.updateMatrixWorld(true); const ex = new Set([gus]); gus.traverse(x => ex.add(x)); if (!kit.isClear(occ.filter(o => !ex.has(o) && o.visible), camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  function update(t) { updaters.forEach(f => f(t)); }
  check('gus land', T0(16) + 1.0, gus.position.toArray());
  check('gus water', T0(16) + 3.2, gus.position.toArray());
  check('gus corner', T1(19) - 0.2, gus.position.toArray());
  check('buttress', T0(9) + 3, [8, 0.5, 9]);
  return { director: dir, update, sfx };
}
