// Sutong Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: 1 unit = 1 m. x runs across the river (north bank at +x), the river flows along z. Water y = 0.
// Main towers at x = ±TX. Section views use a separate cut-away diorama (group `sec`) seen from in front of its cut face;
// the main world is hidden while it is on screen, and cameras always stay outside the diorama (never under water).
import { withFollow, liveLabel, colorGeo, colorMesh, vcMat, beam, setRod, deckSegGeo, deckShape, containerShip, sandBarge, workBarge, siltTexture, waterFaceTexture, bandCheck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  camera.far = 14000; camera.updateProjectionMatrix();
  scene.fog.near = 1400; scene.fog.far = 7500;
  Object.assign(sun.shadow.camera, { left: -650, right: 650, top: 650, bottom: -650, near: 10, far: 2400 }); sun.shadow.camera.updateProjectionMatrix();
  scene.add(camera);

  // ---------------- layout ----------------
  const LEG0 = 38, MERGE = 232;
  const TX = 544, DY = 70, TOP = 300, BANK = 1500, SIDE = 500;   // tower x, deck top, tower top, bank x, side-span length
  const world = new THREE.Group(); scene.add(world);
  const secOn = t => inS(t, 6) || inS(t, 9, 13);

  // ---------------- river ----------------
  kit.water(world, [30000, 30000], [0, 0, 0]);
  {
    const rf = rng(321), o = new THREE.Object3D();
    const add = (n, geo, col, y, X, Z) => {
      const fm = new THREE.InstancedMesh(geo, kit.mat(col, { roughness: 0.5 }), n);
      for (let i = 0; i < n; i++) { o.position.set(-X + rf() * 2 * X, y, -Z + rf() * 2 * Z); o.rotation.set(0, rf() * 0.5 - 0.25 + Math.PI / 2, 0); o.scale.set(0.5 + rf() * 1.4, 1, 1); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); }
      fm.frustumCulled = false; world.add(fm);
    };
    add(42000, new THREE.BoxGeometry(5, 0.1, 0.8), 0xe6f4f7, 0.06, BANK, 2600);
    add(30000, new THREE.BoxGeometry(4, 0.08, 1.2), 0x4d93b3, 0.05, BANK, 2600);
  }

  // ---------------- banks: towns, trees, roads, cars ----------------
  const LAND = 0xd9ccb0, GRASS = 0xa7c47c;
  for (const s of [-1, 1]) {
    kit.box(world, [9000, 30, 30000], LAND, [s * (BANK + 4500), -26, 0]);
    kit.plane(world, [8800, 30000], GRASS, [s * (BANK + 100 + 4400), 4.05, 0]);
    kit.box(world, [26, 0.3, 30000], 0x8d9399, [s * (BANK + 60), 4, 0]);          // riverside road
    kit.box(world, [12, 2, 30000], 0xb9b4aa, [s * (BANK + 4), 3, 0]);              // embankment
  }
  {
    const r = rng(5), L = [];
    for (const s of [-1, 1]) for (let i = 0; i < 900; i++) {
      const x = s * (BANK + 140 + r() * 1300), z = -2600 + r() * 5200, w = 14 + r() * 22, d = 14 + r() * 22, h = 8 + Math.pow(r(), 2.4) * 90;
      if (Math.abs(z) < 60) continue;
      L.push({ s: [w, h, d], p: [x, 4 + h / 2, z], c: [0xeae6dc, 0xd9dde2, 0xc3c9d0, 0xf2eee4, 0xb4bcc6][i % 5] });
      if (r() < 0.5) L.push({ s: [w * 0.9, 0.12, 0.6], p: [x, 4 + h * 0.6, z + d / 2 + 0.05], c: 0x6d8ea8 });
    }
    colorMesh(world, L);
    for (let i = 0; i < 260; i++) { const s = i % 2 ? 1 : -1; kit.tree(world, [s * (BANK + 85 + r() * 50), 4, -2400 + r() * 4800], 4 + r() * 3); }
    // factories, cranes and silos along the banks
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, z = -2200 + i * 330; if (Math.abs(z) < 120) continue; kit.box(world, [80, 22, 50], 0xbfc5cb, [s * (BANK + 200), 4, z]); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 36, 12), kit.mat(0xe0ddd6)); m.position.set(s * (BANK + 260), 22, z - 20 + k * 18); world.add(m); } }
  }
  const bankCars = [];
  for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; const c = kit.car(world, [0, 4.2, 0], style.PALETTE.cars[i % 7], 0); c.scale.setScalar(2.2); bankCars.push({ c, s, z0: -2500 + (i * 137) % 5000, v: (i % 4 < 2 ? 1 : -1) * (14 + (i % 5) * 2), lane: (i % 4 < 2 ? -6 : 6) }); }
  on(t => bankCars.forEach(b => { b.c.position.set(b.s * (BANK + 60) + b.lane, 4.2, wrap(b.z0 + b.v * t, -2600, 2600)); b.c.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));

  // ---------------- ships ----------------
  // lanes sit in the gaps of the naive pier row (piers at x = 30 + 60k); big ships stay clear of z≈0 until the real bridge exists
  const ships = [];
  const addShip = (g, x, v, zAt9, kind) => { ships.push({ g, x, v, z0: zAt9 - v * 9, kind }); };
  addShip(containerShip(world, 160, 1, 30), -120, 9, -380, 'big');     // hook ship
  addShip(containerShip(world, 150, 2, 28), 0, 7.5, -102, 'hero');     // the one that gets stuck
  addShip(containerShip(world, 170, 3, 30), 240, -8, 600, 'big');
  addShip(containerShip(world, 140, 4, 26), -300, 8, -900, 'big');
  addShip(containerShip(world, 155, 5, 30), 120, -9, 1100, 'big');
  addShip(containerShip(world, 150, 6, 28), 360, -7, 300, 'big');
  addShip(sandBarge(world, 1), -60, 6, -40, 'low');
  addShip(sandBarge(world, 2), 60, -5.5, 60, 'low');
  addShip(sandBarge(world, 3), 180, 6.5, -160, 'low');
  addShip(sandBarge(world, 4), -240, -6, 260, 'low');
  addShip(sandBarge(world, 5), 300, 5, -500, 'low');
  const heroShip = ships[1];
  const shipZ = (s, t) => {
    if (s.kind === 'hero') { // sails at the low naive bridge, stops short of it and rocks (S3)
      const z = s.z0 + s.v * t; return t < T0(4) ? Math.min(z, -92) : z + 400;
    }
    return wrap(s.z0 + s.v * t, -2600, 2600);
  };
  on(t => ships.forEach(s => { s.g.position.set(s.x, 0, shipZ(s, t)); s.g.rotation.set(0, s.v > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    if (s.kind === 'hero' && t >= T0(3) && t < T0(4)) { const k = Math.max(0, Math.sin((t - T0(3)) * 9)) * Math.exp(-(t - T0(3)) * 0.6); s.g.rotation.z = 0.02 * k; s.g.position.y = -0.3 * k; } }));

  // ---------------- naive idea 1: many short spans (S1–S3) ----------------
  const naive = new THREE.Group(); world.add(naive);
  const NAIVE_Y = 22, piersN = [];
  {
    const L = [];
    for (let x = -BANK + 30; x < BANK; x += 60) L.push({ s: [5, NAIVE_Y + 6, 7], p: [x, (NAIVE_Y - 6) / 2, 0], c: 0xcfc9bd }, { s: [7, 2, 22], p: [x, NAIVE_Y - 2.5, 0], c: 0xbdb6a8 });
    colorMesh(naive, L);
    const D2 = [];
    D2.push({ s: [2 * BANK, 2.4, 20], p: [0, NAIVE_Y - 0.3, 0], c: 0xd9d4ca }, { s: [2 * BANK, 0.15, 17], p: [0, NAIVE_Y + 0.95, 0], c: 0x4a4f55 });
    for (const z of [-9.6, 9.6]) D2.push({ s: [2 * BANK, 1, 0.5], p: [0, NAIVE_Y + 1.4, z], c: 0xf1efe9 });
    colorMesh(naive, D2);
    for (let x = -BANK + 30; x < BANK; x += 60) piersN.push(x);
  }
  const naiveCars = [...Array(24)].map((_, i) => { const c = kit.car(naive, [0, NAIVE_Y + 1, 0], style.PALETTE.cars[i % 7]); c.scale.setScalar(2); return { c, x0: i * 130, v: i % 2 ? 16 : -16, z: i % 2 ? 4 : -4 }; });
  on(t => naiveCars.forEach(n => { n.c.position.set(wrap(n.x0 + n.v * t, -BANK, BANK), NAIVE_Y + 1, n.z); n.c.rotation.y = n.v > 0 ? 0 : Math.PI; }));
  const dimMat = kit.mat(0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.8 });
  const dim62 = kit.rod(world, [0, 0, 0], [0, 62, 0], 1.0, 0, { material: dimMat });
  const dim62t = kit.box(world, [14, 1.2, 1.2], 0, [0, 62, 0], { material: dimMat, center: true });
  const lbl62 = kit.label(world, '62 m NEEDED', [0, 0, 0], 13);
  const redX = kit.label(world, '✕', [0, 0, 0], 30, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- naive idea 2: suspension bridge with anchor blocks (S4–S5) ----------------
  const susp = new THREE.Group(); world.add(susp);
  const AX = BANK + 70, SUSP_TOP = 210;
  const anchors = [];
  {
    const L = [];
    for (const s of [-1, 1]) {
      for (const z of [-17, 17]) L.push(beam([s * TX, 0, z], [s * TX, SUSP_TOP, z], 9, 9, 0xd6d0c4));
      L.push({ s: [10, 8, 44], p: [s * TX, SUSP_TOP - 4, 0], c: 0xc8c2b6 }, { s: [10, 6, 44], p: [s * TX, DY - 8, 0], c: 0xc8c2b6 }, { s: [30, 10, 60], p: [s * TX, 0, 0], c: 0xbdb6a8 });
    }
    colorMesh(susp, L);
    const seg = deckSegGeo(2 * AX - 200);
    const dm = new THREE.Mesh(seg, vcMat()); dm.position.set(0, DY, 0); dm.castShadow = dm.receiveShadow = true; susp.add(dm);
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * AX, 4, 0); susp.add(g);
      colorMesh(g, [{ s: [70, 46, 80], p: [0, 23, 0], c: 0xcfc9bd }, { s: [72, 4, 82], p: [0, 46, 0], c: 0xbdb6a8 }, { s: [40, 10, 60], p: [-s * 30, 36, 0], c: 0xd6d0c4 }]);
      anchors.push(g);
    }
  }
  // main cables (parabola between towers, straight back-stays to anchors) + hangers
  const cabMat = kit.mat(0xe8402f, { roughness: 0.5 });
  const mainCab = [], hangers = [];
  const sagY = x => { const k = x / TX; return DY + 12 + (SUSP_TOP - DY - 12) * k * k; };
  for (const z of [-17, 17]) {
    for (let i = 0; i < 40; i++) { const x0 = -TX + i * (2 * TX / 40), x1 = x0 + 2 * TX / 40; mainCab.push(kit.rod(susp, [x0, sagY(x0), z], [x1, sagY(x1), z], 1.2, 0, { material: cabMat })); }
    for (const s of [-1, 1]) mainCab.push({ back: true, s, z, m: kit.rod(susp, [s * TX, SUSP_TOP, z], [s * AX, 52, z], 1.2, 0, { material: cabMat }) });
    for (let x = -TX + 24; x < TX; x += 24) hangers.push(kit.rod(susp, [x, DY, z], [x, sagY(x), z], 0.3, 0xdddddd));
  }
  const mudGeo = new THREE.CircleGeometry(150, 40), mudMat = kit.mat(0x7a6a50, { roughness: 1, unique: true });
  const muds = [-1, 1].map(s => { const m = new THREE.Mesh(mudGeo, mudMat); m.rotation.x = -Math.PI / 2; m.position.set(s * AX, 4.15, 0); world.add(m); return m; });
  const ripples = [...Array(10)].map((_, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), kit.mat(0x5d4f3a, { unique: true, transparent: true })); m.rotation.x = -Math.PI / 2; world.add(m); return m; });
  const lblSilt = kit.label(world, 'SOFT SILT', [0, 0, 0], 22, { color: '#ffd94a' });
  const pullArrow = (() => { const g = new THREE.Group(); const red = kit.mat(0xff4a2e, { emissive: 0xff3a1a, emissiveIntensity: 0.5 }); const sh = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 60, 10), red); sh.rotation.z = Math.PI / 2; sh.position.x = 30; const hd = new THREE.Mesh(new THREE.ConeGeometry(8, 16, 12), red); hd.rotation.z = Math.PI / 2; hd.position.x = -8; g.add(sh, hd); world.add(g); return g; })();
  const truckAt = [...Array(6)].map((_, i) => { const c = kit.car(world, [0, 4.2, 0], style.PALETTE.cars[i % 7]); c.scale.setScalar(2.4); return c; });

  // ---------------- the real bridge ----------------
  const bridge = new THREE.Group(); world.add(bridge);
  const CONC = 0xdcd6cb, CONC2 = 0xc9c2b4;
  // pile caps (dumbbell: two round ends joined) + scour apron
  const caps = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * TX, 0, 0); bridge.add(g);
    for (const z of [-34, 34]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 13, 32), kit.mat(CONC2)); m.position.set(0, -0.5, z); m.castShadow = m.receiveShadow = true; g.add(m); }
    kit.box(g, [44, 13, 68], CONC2, [0, -7, 0]);
    const ap = new THREE.Mesh(new THREE.CylinderGeometry(120, 125, 0.6, 40), kit.mat(0x8f8a80)); ap.scale.z = 1.3; ap.position.y = 0.2; g.add(ap); ap.visible = false; ap.userData.apron = true;
    return g;
  });
  const site = new THREE.Group(); bridge.add(site);
  for (const s of [-1, 1]) {
    const b1 = workBarge(site, 50, 22); b1.position.set(s * TX - 52, 0, -30); b1.rotation.y = Math.PI / 2;
    const b2 = workBarge(site, 40, 18); b2.position.set(s * TX + 50, 0, 40); b2.rotation.y = -Math.PI / 2;
    const L = [];
    for (const zs of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; L.push({ s: [0.5, 16, 0.5], p: [s * TX + Math.cos(a) * 5, 14, zs * LEG0 + Math.sin(a) * 6], c: 0x9b5a3c }); }
    for (let i = 0; i < 26; i++) L.push({ s: [3 + (i % 3), 1.5, 2], p: [s * TX - 15 + (i % 6) * 6, 6.7, -50 + Math.floor(i / 6) * 8], c: [0xf2b632, 0x8d9399, 0xe86a5c][i % 3] });
    colorMesh(site, L);
    kit.crowd(site, 30, [s * TX - 20, -55, s * TX + 20, 55], 6, 50 + s).forEach(p => p.scale.setScalar(2.2));
  }
  // towers: inverted-Y legs merging at y≈230, single top column with the cable anchorage zone

  const legZ = y => lerp(LEG0, 3.5, clamp((y - 6) / (MERGE - 6)));
  const towers = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * TX, 0, 0); bridge.add(g);
    const L = [];
    for (const zs of [-1, 1]) L.push(beam([0, 6, zs * LEG0], [0, MERGE, zs * 3.5], 9, 11, CONC));
    L.push({ s: [10, TOP - MERGE + 4, 14], p: [0, MERGE - 4 + (TOP - MERGE + 4) / 2, 0], c: CONC });
    L.push({ s: [12, 3, 16], p: [0, TOP + 1.5, 0], c: CONC2 }, { s: [10.6, 2, 6], p: [0, TOP - 8, 7.2], c: 0x9aa3ab });
    L.push({ s: [9, 7, 2 * legZ(58) + 4], p: [0, 58, 0], c: CONC2 });                               // lower cross beam under the deck
    for (let y = 30; y < MERGE; y += 22) for (const zs of [-1, 1]) L.push({ s: [9.4, 0.6, 11.4], p: [0, y, zs * legZ(y)], c: CONC2 }); // lift lines
    const m = colorMesh(g, L);
    return { g, m };
  });
  // climbing formwork + tower crane per tower (S15)
  const jumps = [-1, 1].map(s => { const g = new THREE.Group(); bridge.add(g); colorMesh(g, [{ s: [16, 8, 20], p: [0, 4, 0], c: 0xf2b632 }, { s: [17, 1, 21], p: [0, 8.5, 0], c: 0x3a3f47 }]); return g; });
  const tcranes = [-1, 1].map(s => { const c = kit.crane(bridge, [s * TX - s * 24, 40], TOP + 20, 50); c.group.position.y = 0; return c; });

  // deck: segments of 16 m from -TX-SIDE .. TX+SIDE, grows out from each tower
  const SEG = 16, segGeo = deckSegGeo(SEG), deckMat = vcMat();
  const segs = [];
  for (let x = -TX - SIDE + SEG / 2; x < TX + SIDE; x += SEG) {
    const m = new THREE.Mesh(segGeo, deckMat); m.position.set(x, DY, 0); m.castShadow = m.receiveShadow = true; bridge.add(m);
    const s = x < 0 ? -1 : 1, off = Math.abs(x - s * TX);           // distance from its tower
    segs.push({ m, x, s, off, main: Math.abs(x) < TX });
  }
  // side-span piers + approach viaducts to the banks
  {
    const L = [];
    for (const s of [-1, 1]) {
      for (const d of [300, 400, 500]) L.push({ s: [14, DY - 4, 30], p: [s * (TX + d), (DY - 4) / 2, 0], c: CONC2 }, { s: [16, 3, 36], p: [s * (TX + d), DY - 4.5, 0], c: CONC });
      const x0 = TX + SIDE, x1 = BANK + 40;
      for (let x = x0; x < x1; x += 40) {
        const y0 = lerp(DY, 6, clamp((x - x0) / (x1 - x0))), y1 = lerp(DY, 6, clamp((x + 40 - x0) / (x1 - x0)));
        L.push(beam([s * x, y0 - 2, 0], [s * (x + 40), y1 - 2, 0], 33, 4, 0xd9d4ca), beam([s * x, y0 + 0.08, 0], [s * (x + 40), y1 + 0.08, 0], 30, 0.2, 0x4a4f55));
        for (const z of [-15.6, 15.6]) L.push(beam([s * x, y0 + 0.7, z], [s * (x + 40), y1 + 0.7, z], 0.5, 1.2, 0xf1efe9));
        if (x > x0 + 20) L.push({ s: [8, y0 + 4, 14], p: [s * x, (y0 - 4) / 2, 0], c: CONC2 });
      }
    }
    const ap = colorMesh(bridge, L); ap.userData.approach = true;
    var approach = ap;
  }
  // stay cables: NC per side per plane, two planes (deck edges z = ±18), fanned into the tower top
  const NC = 17, cabStayMat = kit.mat(0xf4f1ea, { roughness: 0.45 });
  const stays = [];
  for (const s of [-1, 1]) for (const side of [-1, 1]) for (let i = 0; i < NC; i++) for (const zs of [-1, 1]) {
    const off = 40 + i * (SIDE - 40) / (NC - 1), ty = MERGE + 4 + i * (TOP - 12 - MERGE - 4) / (NC - 1);
    const a = [s * TX, ty, zs * 2.6], b = [s * TX + side * off, DY - 0.5, zs * 18.6];
    stays.push({ s, side, i, off, a, b, m: kit.rod(bridge, a, b, 0.55, 0, { material: cabStayMat }) });
  }
  // deck traffic
  const deckCars = [...Array(110)].map((_, i) => { const c = kit.car(bridge, [0, DY + 0.2, 0], style.PALETTE.cars[i % 7]); c.scale.setScalar(1.6); return { c, x0: i * 37, v: i % 2 ? 22 : -22, z: i % 2 ? [3, 9][i % 4 > 1 ? 1 : 0] : [-3, -9][i % 4 > 1 ? 1 : 0] }; });
  // deck cranes at the cantilever tips (S16)
  const dcr = [...Array(4)].map(() => { const g = new THREE.Group(); bridge.add(g); colorMesh(g, [{ s: [10, 2, 30], p: [0, 1, 0], c: 0xf2b632 }, beam([0, 2, -12], [12, 20, -12], 1.5, 1.5, 0xf2b632), beam([0, 2, 12], [12, 20, 12], 1.5, 1.5, 0xf2b632), { s: [2, 2, 26], p: [12, 20, 0], c: 0xf2b632 }]); return g; });
  const lifted = [...Array(4)].map(() => { const m = new THREE.Mesh(segGeo, deckMat); bridge.add(m); return m; });
  const liftCab = [...Array(8)].map(() => kit.rod(bridge, [0, 0, 0], [0, 1, 0], 0.25, 0x333333));

  // concept arrows (S8): tension along cables, compression along the deck
  const redM = kit.mat(0xff4a2e, { emissive: 0xff3a1a, emissiveIntensity: 0.6 }), yelM = kit.mat(0xffc531, { emissive: 0xffb000, emissiveIntensity: 0.6 });
  const mkArrow = (len, rad, m) => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 10), m); sh.rotation.z = Math.PI / 2; sh.position.x = -len / 2; const hd = new THREE.Mesh(new THREE.ConeGeometry(rad * 2.4, rad * 4.5, 12), m); hd.rotation.z = -Math.PI / 2; hd.position.x = rad * 2; g.add(sh, hd); world.add(g); return g; };
  const cabArrows = [...Array(6)].map(() => mkArrow(46, 2.4, redM));
  const deckArrows = [...Array(6)].map(() => mkArrow(60, 3.2, yelM));
  const lblPull = kit.label(world, 'CABLES PULL', [0, 0, 0], 26, { color: '#ff6a4a' });
  const lblSqueeze = kit.label(world, 'DECK SQUEEZED', [0, 0, 0], 26, { color: '#ffd94a' });
  const lblNoAnchor = kit.label(world, 'NO ANCHORS', [0, 0, 0], 30);

  // tower height + span labels
  const lbl300 = kit.label(world, '≈ 300 m', [0, 0, 0], 48);
  const dim300 = kit.rod(world, [0, 0, 0], [0, TOP, 0], 2.2, 0, { material: dimMat });
  const lbl577 = kit.label(world, '577 m CABLES', [0, 0, 0], 22);
  const lbl1088 = kit.label(camera, '1,088 m', [0, 0.28, -1.2], 0.16);
  const dim1088 = kit.rod(world, [-TX, DY + 26, 0], [TX, DY + 26, 0], 2.4, 0, { material: dimMat });
  const dimEnds = [-1, 1].map(s => kit.box(world, [2.4, 30, 2.4], 0, [s * TX, DY + 12, 0], { material: dimMat }));
  const lblRecord = kit.label(camera, 'WORLD RECORD', [0, 0.17, -1.2], 0.085, { color: '#ffd94a' });

  // ---------------- wind callout (S19): a cut deck segment with wind flowing round it ----------------
  const wind = new THREE.Group(); wind.position.set(-140, DY + 62, 300); world.add(wind);
  {
    const ex = new THREE.ExtrudeGeometry(deckShape(), { depth: 60, bevelEnabled: false }); ex.translate(0, 0, -60);
    const body = new THREE.Mesh(ex, kit.mat(0xe9e6df)); body.castShadow = true; wind.add(body);
    // inner cells (diaphragm cut face) on the front end
    const L = [{ s: [26, 2.6, 0.3], p: [0, -2, 0.2], c: 0x9aa3ab }];
    for (const x of [-10, -3.5, 3.5, 10]) L.push({ s: [0.4, 3.4, 0.35], p: [x, -2, 0.25], c: 0x7d858d });
    L.push({ s: [30, 0.25, 0.3], p: [0, -0.2, 0.25], c: 0x4a4f55 });
    colorMesh(wind, L);
  }
  const NW = 420, windM = new THREE.InstancedMesh(new THREE.BoxGeometry(4.5, 0.26, 0.26), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), NW);
  windM.frustumCulled = false; wind.add(windM);
  const windP = []; { const r = rng(88); for (let i = 0; i < NW; i++) { let y0 = (r() - 0.5) * 26; if (Math.abs(y0 + 2) < 1.8) y0 += 4 * Math.sign(y0 + 2 || 1); windP.push({ y0, z: r() < 0.85 ? 1 + r() * 6 : -r() * 60, ph: r() * 200, v: 55 + r() * 25 }); } }
  const NR = 260, rainM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 4, 0.12), new THREE.MeshBasicMaterial({ color: 0xcfe3ef, transparent: true, opacity: 0.6 }), NR);
  rainM.frustumCulled = false; wind.add(rainM);
  const rainP = []; { const r = rng(99); for (let i = 0; i < NR; i++) rainP.push({ x: (r() - 0.5) * 120, z: 20 - r() * 110, ph: r() * 60 }); }
  const lblBox = kit.label(world, 'STREAMLINED STEEL BOX', [0, 0, 0], 5);
  const lblWind = kit.label(world, 'TYPHOON WIND', [0, 0, 0], 4.6, { color: '#bfe6ff' });
  const _o = new THREE.Object3D();
  const streamY = (x, y0) => { const c = y0 + 2; const A = Math.max(0, 6.5 - Math.abs(c) * 0.4); return y0 + Math.sign(c) * A * Math.exp(-Math.pow(x / 19, 2)) + (c > 0 ? 0.6 : -0.4) * Math.exp(-Math.pow(x / 30, 2)); };

  // ---------------- section diorama ----------------
  const sec = new THREE.Group(); scene.add(sec); sec.position.set(0, 0, 0);
  const BED = -30, SBOT = -360, SW = 1600;
  const siltTex = siltTexture(3, [10, 2]);
  // soil front face: a plane whose top edge follows the scour profile
  const faceGeo = new THREE.PlaneGeometry(SW, BED - SBOT, 320, 1);
  const faceMat = new THREE.MeshStandardMaterial({ map: siltTex, roughness: 0.95 });
  const face = new THREE.Mesh(faceGeo, faceMat); face.position.set(0, (BED + SBOT) / 2, 0); sec.add(face);
  const faceTop = []; { const p = faceGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) faceTop.push(i); }
  // riverbed surface behind the cut, deformable for scour
  const bedGeo = new THREE.PlaneGeometry(SW, 600, 160, 60); bedGeo.rotateX(-Math.PI / 2); bedGeo.translate(0, BED, -300);
  const bedBase = Float32Array.from(bedGeo.attributes.position.array);
  const bed = new THREE.Mesh(bedGeo, kit.mat(0x8e7f66, { roughness: 1, unique: true })); bed.receiveShadow = true; sec.add(bed);
  kit.box(sec, [SW, 4, 600], 0x6e624f, [0, SBOT - 4, -300]);
  const bedLine = kit.box(sec, [SW, 1.2, 0.6], 0x5e5242, [0, BED - 0.6, 0.35]);
  // water: translucent front face + surface plane + wave chips
  const wFace = new THREE.Mesh(new THREE.PlaneGeometry(SW, -BED), new THREE.MeshBasicMaterial({ map: waterFaceTexture([10, 1]), transparent: true, opacity: 0.55, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  wFace.position.set(0, BED / 2, 0.05); wFace.renderOrder = 2; sec.add(wFace);
  const wTop = new THREE.Mesh(new THREE.PlaneGeometry(SW, 3000), kit.mat(0x6fb3d2, { roughness: 0.35, metalness: 0.1, unique: true, transparent: true, opacity: 0.92 }));
  wTop.rotation.x = -Math.PI / 2; wTop.position.set(0, 0, -1500); sec.add(wTop);
  kit.box(sec, [SW, 0.6, 0.6], 0xd8f0fa, [0, -0.3, 0.1]);
  {
    const rf = rng(12), o = new THREE.Object3D(), n = 9000;
    const fm = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 0.1, 0.8), kit.mat(0xe6f4f7), n);
    for (let i = 0; i < n; i++) { o.position.set(-SW / 2 + rf() * SW, 0.08, -rf() * 2000); o.rotation.set(0, Math.PI / 2 + rf() * 0.4 - 0.2, 0); o.scale.set(0.5 + rf() * 1.4, 1, 1); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); }
    fm.frustumCulled = false; sec.add(fm);
    // far banks and ships on the diorama horizon
    kit.box(sec, [SW, 10, 400], 0xd9ccb0, [0, -6, -2200]);
    const L = []; const r = rng(31);
    for (let i = 0; i < 140; i++) { const w = 14 + r() * 20, h = 8 + Math.pow(r(), 2) * 70; L.push({ s: [w, h, 16], p: [-SW / 2 + r() * SW, 4 + h / 2, -2050 - r() * 150], c: [0xeae6dc, 0xd9dde2, 0xc3c9d0][i % 3] }); }
    colorMesh(sec, L);
  }
  const secShips = [containerShip(sec, 150, 7, 28), containerShip(sec, 140, 8, 26), sandBarge(sec, 2)];
  on(t => { secShips.forEach((g, i) => { g.position.set(wrap([-500, 300, -150][i] + [12, -10, 8][i] * t, -800, 800), 0, [-700, -1100, -420][i]); g.rotation.y = [0, Math.PI, 0][i]; }); });

  // S6: drill barge + drill string + depth counter
  const drillB = workBarge(sec, 50, 24); drillB.position.set(-40, 0, -14);
  const derrick = colorMesh(sec, [beam([-5, 2.5, 0], [0, 40, 0], 1.6, 1.6, 0xe86a5c), beam([5, 2.5, 0], [0, 40, 0], 1.6, 1.6, 0xe86a5c), beam([0, 2.5, -5], [0, 40, 0], 1.6, 1.6, 0xe86a5c), { s: [4, 3, 4], p: [0, 41, 0], c: 0x3a3f47 }]);
  derrick.position.set(-40, 0, 0.6);
  const drillMat = kit.mat(0x6b737b, { metalness: 0.4, roughness: 0.4 });
  const drillStr = kit.rod(sec, [-40, 2.5, 0.6], [-40, -1, 0.6], 1.4, 0, { material: drillMat });
  const bit = new THREE.Mesh(new THREE.ConeGeometry(3.4, 7, 10), kit.mat(0xf2b632)); bit.rotation.x = Math.PI; sec.add(bit);
  const cuttings = [...Array(18)].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), kit.mat(0x7a6a50)); sec.add(m); return m; });
  const depthLbl = liveLabel(sec, [0, 0, 0], 22, { maxChars: 7 });
  const lblNoRock = kit.label(sec, 'NO ROCK', [0, 0, 0], 26, { color: '#ffd94a' });
  const dimDrill = kit.rod(sec, [0, 0, 0], [0, 1, 0], 1.0, 0, { material: dimMat });

  // S9–S13: foundation in section (cap + tower base, rigs, piles, scour, armour)
  const fnd = new THREE.Group(); sec.add(fnd); fnd.position.set(0, 0, 0);
  const capS = colorMesh(fnd, [{ s: [114, 13, 60], p: [0, -0.5, -30], c: CONC2 }, { s: [114.2, 0.6, 0.4], p: [0, 6, 0.1], c: 0xb5ae9f },
    beam([-24, 6, -30], [-14, 120, -30], 11, 9, CONC), beam([24, 6, -30], [14, 120, -30], 11, 9, CONC)]);
  const capQ = kit.label(sec, '?', [0, 0, 0], 30, { color: '#ffd94a' });
  const rigs = [...Array(5)].map((_, i) => { const g = new THREE.Group(); fnd.add(g); g.position.set(-44 + i * 22, 6, -8); colorMesh(g, [{ s: [8, 3, 8], p: [0, 1.5, 0], c: 0xf2b632 }, { s: [1.6, 24, 1.6], p: [0, 15, 0], c: 0xe86a5c }, { s: [4, 2, 4], p: [0, 26, 0], c: 0x3a3f47 }]); const head = kit.box(g, [3, 3, 3], 0x3a3f47, [0, 3, 0]); g.userData.head = head; return g; });
  const rigCrew = kit.crowd(fnd, 26, [-50, -20, 50, -2], 6, 41); rigCrew.forEach(p => p.scale.setScalar(2.2));
  const PILE_L = 117, pileGeo = new THREE.CylinderGeometry(1.4, 1.25, PILE_L, 10); pileGeo.translate(0, -PILE_L / 2, 0);
  const pileMat = kit.mat(0x8d949b, { roughness: 0.6 }), pileBackMat = kit.mat(0x7b8289, { roughness: 0.7 });
  const piles = [];
  for (let row = 0; row < 7; row++) for (let i = 0; i < 13; i++) {
    const x = -48 + i * 8, z = row === 0 ? 0.6 : -row * 8;
    const m = new THREE.Mesh(pileGeo, row === 0 ? pileMat : pileBackMat); m.position.set(x, -7, z); fnd.add(m);
    piles.push({ m, x, row, k: row * 0.08 + Math.abs(i - 6) * 0.03 });
  }
  const dim117 = kit.rod(sec, [0, 0, 0], [0, 1, 0], 1.0, 0, { material: dimMat });
  const lbl131 = kit.label(sec, '131 PILES', [0, 0, 0], 22);
  const lbl117 = kit.label(sec, '117 m', [0, 0, 0], 20);
  // scour: current streaks + lifted grains
  const NS = 520, streakM = new THREE.InstancedMesh(new THREE.BoxGeometry(8, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), NS);
  streakM.frustumCulled = false; sec.add(streakM);
  const streakP = []; { const r = rng(5); for (let i = 0; i < NS; i++) streakP.push({ y: -2 - r() * 26, z: 1.2, ph: r() * 400, v: 60 + r() * 40 }); }
  const NG = 220, grainM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.9, 0), kit.mat(0x7a6a50), NG);
  grainM.frustumCulled = false; sec.add(grainM);
  const grainP = []; { const r = rng(8); for (let i = 0; i < NG; i++) grainP.push({ x: (r() < 0.5 ? -1 : 1) * (56 + r() * 40), ph: r() * 3, v: 8 + r() * 10, z: 1 - r() * 50 }); }
  const lblScour = kit.label(sec, 'SCOUR', [0, 0, 0], 13, { color: '#ff6a4a' });
  const lblArmour = kit.label(sec, 'SAND BAGS + STONE', [0, 0, 0], 11);
  const scourDepth = t => 22 * prog(t, T0(12) + 0.2, D(12) - 0.1, ease.inOut) * (1 - prog(t, T0(13) + 0.6, D(13) - 1.0, ease.inOut));
  const scourAt = (x, z, S0) => { // crater round the foundation footprint x∈[-57,57], z∈[-60,0]
    const dx = Math.max(0, Math.abs(x) - 57), dz = Math.max(0, z - 0, -60 - z), d = Math.hypot(dx, dz);
    return S0 * (Math.exp(-Math.pow(d / 34, 2)) * (d > 0 ? 1 : 0.55));
  };
  // armour: sand bags + stones fall from a dumping barge and blanket the bed
  const NB = 900, bagM = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), kit.mat(0xc9b083), NB);
  const NSt = 700, stoneM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.5, 0), kit.mat(0x8f8f8c), NSt);
  bagM.frustumCulled = stoneM.frustumCulled = false; sec.add(bagM, stoneM);
  const bags = []; { const r = rng(17); for (let i = 0; i < NB + NSt; i++) { let x = (r() - 0.5) * 300; const z = 1 - r() * 110; if (Math.abs(x) < 55 && z > -62 && r() < 0.6) x = Math.sign(x || 1) * (57 + r() * 30); bags.push({ x, z, t: T0(13) + 0.1 + r() * (D(13) - 0.6), ry: r() * 3, layer: r() * 2.4 }); } }
  const dumpB = workBarge(sec, 46, 22);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 3.2); gus.visible = false;
  const bubWhoa = kit.bubble(scene, 'Wheee!', [0, 0, 0], 4.2); bubWhoa.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4); bubNext.visible = false;
  // Gus's cable: north tower, main-span side, inner cable (steep), front plane
  const gusCab = stays.find(c => c.s === 1 && c.side === -1 && c.i === 1 && c.a[2] < 0);
  const cabPt = k => V3(...gusCab.a).lerp(V3(...gusCab.b), k);
  const GPERCH = V3(TX - 22, DY + 1.25, -15.6);   // final perch on the barrier, near the north tower

  // ---------------- titles (camera-attached so they never drift into the caption band) ----------------
  const title = kit.label(camera, 'SUTONG BRIDGE', [0, 0.27, -1.2], 0.15); title.visible = false;
  const sub = kit.label(camera, 'Jiangsu, China', [0, 0.17, -1.2], 0.075); sub.visible = false;
  [title, sub].forEach(o => { o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showL = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 300, 500, z + 380); };
  const deckBuilt = (t, sg) => {       // 0..1 growth of a deck segment
    if (t < T0(7)) return 0;
    if (t < T0(9)) return sg.s === -1 ? prog(t, T0(7) + 0.4 + sg.off / SIDE * 2.6, 0.25) : 0;   // concept: west tower only
    if (t < T0(16)) return 0;
    return prog(t, T0(16) + 0.3 + (sg.off / SIDE) * (D(16) - 1.0), 0.2);
  };
  const towerH = t => t < T0(7) ? 0 : t < T0(9) ? prog(t, T0(7), 0.75, ease.out) : t < T0(14) ? 0 : t < T0(15) ? 0.02 : prog(t, T0(15) + 0.1, D(15) - 0.3, ease.inOut);
  const tipOff = (t) => t < T0(16) ? 0 : clamp((t - T0(16) - 0.3) / (D(16) - 1.0)) * SIDE;

  const drillTip = t => lerp(-2, BED - 270, prog(t, T0(6) + 0.2, D(6) - 0.6, ease.inOut));
  const finalCam = k => { const g = GPERCH, a = lerp(-0.55, 0.3, k), r = lerp(30, 25, k); return { pos: [g.x + Math.sin(a) * r, g.y + 6.9, g.z - Math.cos(a) * r], look: [g.x, g.y + 7.3, g.z] }; };
  // ---------------- timeline ----------------
  const bc = bandCheck(scene, camera, 'sutong');
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const so = secOn(t); sec.visible = so; world.visible = !so;
    // sun / shadow focus per beat
    const fx = inS(t, 0) ? -120 : inS(t, 1, 3) ? 0 : inS(t, 4) ? 0 : inS(t, 5) ? AX : inS(t, 7, 8) ? -TX : inS(t, 14, 15) ? TX : inS(t, 18) ? TX - 60 : inS(t, 19) ? -140 : inS(t, 21) ? TX - 36 : 0;
    focusSun(so ? 0 : fx, so ? -60 : inS(t, 0) ? shipZ(ships[0], t) : inS(t, 19) ? -230 : 0);

    // naive bridge + 62 m bar
    naive.visible = t >= T0(1) && t < T0(4);
    if (naive.visible) { const k = prog(t, T0(1), 1.4, ease.out); naive.position.y = lerp(-40, 0, k); }
    const hz = shipZ(heroShip, t);
    dim62.visible = dim62t.visible = inS(t, 3) && t > T0(3) + 1.2;
    if (dim62.visible) { const k = prog(t, T0(3) + 1.2, 0.8, ease.out); dim62.position.set(36, 0, -60); dim62.scale.y = Math.max(0.01, 62 * k); dim62t.position.set(36, 62 * k, -60); }
    lbl62.position.set(36, 74, -60); showL(lbl62, t, T0(3) + 1.6, T0(4));
    redX.visible = false;

    // suspension + sinking anchor
    susp.visible = t >= T0(4) && t < T0(6);
    if (susp.visible) {
      const k = prog(t, T0(4), 1.2, ease.out); susp.position.y = lerp(-60, 0, k);
      const sink = prog(t, T0(5) + 1.0, D(5) - 1.2, ease.inOut);
      anchors.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * AX - s * 16 * sink, 4 - 26 * sink, 0); g.rotation.z = s * 0.22 * sink; });
      mainCab.forEach(c => { if (c.back) setRod(c.m, [c.s * TX, SUSP_TOP, c.z], [c.s * AX - c.s * 16 * sink - c.s * 16, 48 - 26 * sink, c.z]); });
      muds.forEach(m => { m.visible = t >= T0(5); m.scale.setScalar(0.6 + 0.4 * sink); });
      ripples.forEach((m, n) => { const ph = ((t - T0(5) - 1.0) * 0.8 + n / ripples.length) % 1; m.visible = t > T0(5) + 1.0 && t < T0(6); m.position.set(AX - 10, 4.3, 0); const R = 40 + ph * 150; m.scale.setScalar(R); m.material.opacity = (1 - ph) * 0.8; });
      pullArrow.visible = t > T0(5) + 0.5 && t < T0(6); pullArrow.position.set(AX - 120, 70, -48); pullArrow.rotation.z = -0.25;
      truckAt.forEach((c, n) => { c.visible = inS(t, 5); c.position.set(AX + 70 + (n % 3) * 14, 4.2 + -18 * sink * (n < 2 ? 1 : 0), -60 + n * 22); c.rotation.y = Math.PI / 2; });
    } else { muds.forEach(m => (m.visible = false)); ripples.forEach(m => (m.visible = false)); pullArrow.visible = false; truckAt.forEach(c => (c.visible = false)); }
    lblSilt.position.set(AX + 20, 115, 40); showL(lblSilt, t, T0(5) + 2.2, T0(6));

    // real bridge
    bridge.visible = t >= T0(7) && !(t >= T0(9) && t < T0(14));
    const th = towerH(t);
    towers.forEach((tw, i) => { const show = t < T0(9) ? i === 0 : true; tw.g.visible = show && th > 0.001; tw.g.scale.y = Math.max(0.001, th); });
    caps.forEach((c, i) => { c.visible = t < T0(9) ? i === 0 : true; });
    jumps.forEach((j, i) => { j.visible = inS(t, 15) && th < 0.995; j.position.set((i ? 1 : -1) * TX, 6 + (TOP - 6) * th - 1, 0); });
    tcranes.forEach((c, i) => { c.group.visible = inS(t, 14, 16); c.group.scale.y = Math.max(0.05, t < T0(15) ? 0.05 : Math.max(th, 0.05)); c.top.rotation.y = 0.6 + Math.sin(t * 0.7 + i) * 0.8; });
    approach.visible = t >= T0(14); site.visible = inS(t, 14, 15);
    segs.forEach(sg => { const k = deckBuilt(t, sg); sg.m.visible = k > 0.001; sg.m.scale.set(1, Math.max(0.001, k), Math.max(0.001, k)); });
    stays.forEach(c => {
      let k = 0;
      if (t >= T0(7) && t < T0(9)) k = c.s === -1 ? prog(t, T0(7) + 0.5 + c.off / SIDE * 2.6, 0.35) : 0;
      else if (t >= T0(16)) k = prog(t, T0(16) + 0.4 + (c.off / SIDE) * (D(16) - 1.0), 0.3);
      kit.growRod(c.m, k);
    });
    // deck cranes + segments being lifted at each tip (S16)
    const tip = tipOff(t), building = inS(t, 16) && tip < SIDE - 1;
    dcr.forEach((g, n) => { const s = n < 2 ? -1 : 1, side = n % 2 ? 1 : -1; g.visible = building; const x = s * TX + side * (tip + 6); g.position.set(x, DY, 0); g.rotation.y = side > 0 ? 0 : Math.PI; });
    lifted.forEach((m, n) => { const s = n < 2 ? -1 : 1, side = n % 2 ? 1 : -1; m.visible = building; const ph = ((t - T0(16)) * 1.3) % 1; m.position.set(s * TX + side * (tip + 14), lerp(0, DY - 2, ph), 0); });
    liftCab.forEach((c, n) => { const j = n >> 1, s = j < 2 ? -1 : 1, side = j % 2 ? 1 : -1; const ph = ((t - T0(16)) * 1.3) % 1; c.visible = building; if (building) setRod(c, [s * TX + side * (tip + 18), DY + 20, (n % 2 ? 10 : -10)], [s * TX + side * (tip + 14), lerp(0, DY - 2, ph) + 0.5, (n % 2 ? 10 : -10)]); });
    deckCars.forEach(d => { d.c.visible = t >= T0(17); d.c.position.set(wrap(d.x0 + d.v * t, -TX - SIDE, TX + SIDE), DY + 0.2, d.z); d.c.rotation.y = d.v > 0 ? 0 : Math.PI; });

    // concept arrows (S8)
    const ca = inS(t, 8);
    cabArrows.forEach((a, n) => { a.visible = ca && t > T0(8) + 0.6; if (!a.visible) return; const c = stays.find(q => q.s === -1 && q.side === (n < 3 ? 1 : -1) && q.i === [5, 10, 15][n % 3] && q.a[2] < 0);
      const A = V3(...c.a), B = V3(...c.b), dir = A.clone().sub(B).normalize(), ph = ((t - T0(8)) * 0.7 + n * 0.13) % 1; const p = B.clone().lerp(A, 0.25 + 0.5 * ph); p.z -= 6; a.position.copy(p); a.quaternion.setFromUnitVectors(V3(1, 0, 0), dir); });
    deckArrows.forEach((a, n) => { a.visible = ca && t > T0(8) + 1.6; if (!a.visible) return; const side = n < 3 ? 1 : -1, ph = ((t - T0(8)) * 0.6 + (n % 3) / 3) % 1; a.position.set(-TX + side * lerp(SIDE - 40, 70, ph), DY + 10, -24); a.rotation.set(0, side > 0 ? Math.PI : 0, 0); });
    lblPull.position.set(-TX + 210, DY + 175, -10); showL(lblPull, t, T0(8) + 0.8, T0(9));
    lblSqueeze.position.set(-TX + 250, DY - 34, -30); showL(lblSqueeze, t, T0(8) + 1.9, T0(9));
    lblNoAnchor.visible = false;

    // tower height + span labels
    dim300.visible = inS(t, 15) && t > T0(15) + 0.3; if (dim300.visible) { dim300.position.set(TX + 70, 0, 0); dim300.scale.y = Math.max(0.01, TOP * th); }
    lbl300.position.set(TX + 70, TOP * th + 16, 0); showL(lbl300, t, T0(15) + 1.2, T0(16));
    const c577 = stays.find(c => c.s === 1 && c.side === -1 && c.i === NC - 1 && c.a[2] < 0);
    { const tp = tipOff(t); lbl577.position.set(TX - tp + 45, DY + 64, -20); } showL(lbl577, t, at(/577/, T0(16), T0(16) + 3), T0(17));
    const sp = inS(t, 17); dim1088.visible = sp && t > T0(17) + 0.5; dimEnds.forEach(d => (d.visible = dim1088.visible));
    if (dim1088.visible) { const k = prog(t, T0(17) + 0.5, 1.0, ease.out); dim1088.position.set(-TX * k, DY + 26, 0); dim1088.scale.y = Math.max(0.01, 2 * TX * k); dim1088.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(1, 0, 0)); }
    showL(lbl1088, t, at(/088/, T0(17), T0(17) + 1.2), T0(18));
    showL(lblRecord, t, at(/record/i, T0(17), T0(17) + 3.2), T0(18));

    // wind callout
    wind.visible = inS(t, 19);
    if (wind.visible) {
      const u = t - T0(19);
      windP.forEach((p, i) => { const x = wrap(-60 + p.ph + p.v * u, -60, 60); _o.position.set(x, streamY(x, p.y0), p.z); const d = 0.5; const sl = (streamY(x + d, p.y0) - streamY(x - d, p.y0)) / (2 * d); _o.rotation.set(0, 0, Math.atan(sl)); _o.scale.set(1, 1, 1); _o.updateMatrix(); windM.setMatrixAt(i, _o.matrix); });
      windM.instanceMatrix.needsUpdate = true;
      rainP.forEach((p, i) => { const y = wrap(40 - (p.ph + u * 70), -30, 40); _o.position.set(p.x + (40 - y) * 0.6, y, p.z); _o.rotation.set(0, 0, 0.55); _o.updateMatrix(); rainM.setMatrixAt(i, _o.matrix); });
      rainM.instanceMatrix.needsUpdate = true;
    }
    lblBox.position.set(wind.position.x, wind.position.y - 12.5, wind.position.z + 2); showL(lblBox, t, T0(19) + 1.2, T0(20));
    lblWind.position.set(wind.position.x, wind.position.y + 12, wind.position.z + 2); showL(lblWind, t, T0(19) + 0.4, T0(20));

    // ---- section diorama ----
    if (so) {
      // S6 drill
      const dOn = inS(t, 6); drillB.visible = derrick.visible = drillStr.visible = bit.visible = dOn;
      const dd = prog(t, T0(6) + 0.2, D(6) - 0.6, ease.inOut);      // 0..1 → bed to 270 m below bed
      const tipY = drillTip(t);
      if (dOn) { setRod(drillStr, [-40, 2.5, 0.6], [-40, tipY, 0.6]); bit.position.set(-40, tipY - 2.5, 0.8); bit.rotation.y = t * 12; }
      cuttings.forEach((m, n) => { m.visible = dOn && dd > 0.02; const ph = ((t * 1.6 + n / 18) % 1); m.position.set(-40 + Math.sin(n * 2.4) * (3 + ph * 7), tipY + ph * 14, 1.2); m.rotation.set(t * 3 + n, n, 0); });
      depthLbl.visible = dOn && t > T0(6) + 0.3; depthLbl.position.set(5, tipY * 0.85 + 30, 1); depthLbl.userData.set(`${Math.round(270 * dd)} m`);
      dimDrill.visible = dOn && dd > 0.01; if (dimDrill.visible) setRod(dimDrill, [-20, BED, 1.5], [-20, tipY, 1.5]);
      lblNoRock.position.set(5, tipY * 0.85 + 56, 1); showL(lblNoRock, t, T0(6) + D(6) - 0.5, T0(7));
      // S9–S13 foundation
      fnd.visible = inS(t, 9, 13);
      const bob = inS(t, 9) ? Math.sin((t - T0(9)) * 5) * 1.2 : 0; capS.position.y = bob - (inS(t, 9) ? 0 : 0);
      capQ.position.set(0, 40, 2); showL(capQ, t, T0(9) + 0.3, T0(10));
      rigs.forEach((g, i) => { g.visible = t >= T0(10); g.scale.setScalar(Math.max(0.01, prog(t, T0(10) + i * 0.08, 0.35, ease.back))); g.userData.head.rotation.y = t * 6 + i; g.userData.head.position.y = 3 + Math.abs(Math.sin(t * 4 + i)) * 2; });
      rigCrew.forEach((p, n) => { p.visible = t >= T0(10); p.position.x = -50 + ((n * 7 + t * 3) % 100); });
      piles.forEach(p => { const k = t < T0(11) ? 0 : prog(t, T0(11) + 0.3 + p.k * 4, 2.0, ease.inOut); p.m.visible = k > 0.002; p.m.scale.y = Math.max(0.002, k); });
      const dk = prog(t, T0(11) + 0.6, 2.6, ease.inOut); dim117.visible = inS(t, 11) && dk > 0.01; if (dim117.visible) setRod(dim117, [64, -7, 2], [64, -7 - PILE_L * dk, 2]);
      lbl131.position.set(0, 44, 2); showL(lbl131, t, at(/131/, T0(11), T0(11) + 1.6), T0(12));
      lbl117.position.set(92, -130, 2); showL(lbl117, t, at(/117/, T0(11), T0(11) + 3.2), T0(12));
      // scour
      const S0 = scourDepth(t);
      { const p = bedGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bedBase[i * 3 + 1] - scourAt(bedBase[i * 3], bedBase[i * 3 + 2] + 0, S0)); p.needsUpdate = true; bedGeo.computeVertexNormals(); }
      { const p = faceGeo.attributes.position, h = (BED - SBOT) / 2; faceTop.forEach(i => p.setY(i, h - scourAt(p.getX(i), 0, S0))); p.needsUpdate = true; }
      bedLine.visible = S0 < 0.5;
      const stOn = inS(t, 12, 13);
      streakP.forEach((p, i) => { _o.position.set(stOn ? wrap(-400 + p.ph + p.v * t, -400, 400) : 9999, p.y, p.z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); streakM.setMatrixAt(i, _o.matrix); }); streakM.instanceMatrix.needsUpdate = true;
      grainP.forEach((p, i) => { const on12 = inS(t, 12); const ph = ((t * 0.9 + p.ph) % 1); _o.position.set(on12 ? p.x + ph * 50 : 9999, BED - 4 + ph * 18, p.z); _o.rotation.set(t * 2 + i, i, 0); _o.updateMatrix(); grainM.setMatrixAt(i, _o.matrix); }); grainM.instanceMatrix.needsUpdate = true;
      lblScour.position.set(-120, 2, 2); showL(lblScour, t, T0(12) + 0.8, T0(13));
      lblArmour.position.set(-70, 2, 2); showL(lblArmour, t, T0(13) + 0.9, T0(14));
      dumpB.visible = inS(t, 13); dumpB.position.set(lerp(-150, 150, prog(t, T0(13), D(13), ease.linear)), 0, -40);
      bags.forEach((b, i) => {
        const M = i < NB ? bagM : stoneM, j = i < NB ? i : i - NB;
        let y = 9999;
        if (inS(t, 13) && t > b.t - 1.0) { const k = clamp((t - (b.t - 1.0)) / 1.0); const bedY = BED - scourAt(b.x, b.z, S0) + 0.6 + b.layer; y = lerp(-1, bedY, k * k); }
        _o.position.set(b.x, y, b.z); _o.rotation.set(0, b.ry, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); M.setMatrixAt(j, _o.matrix);
      });
      bagM.instanceMatrix.needsUpdate = stoneM.instanceMatrix.needsUpdate = true;
    } else { [depthLbl, lblNoRock, capQ, lbl131, lbl117, lblScour, lblArmour].forEach(o => (o.visible = false)); }

    // ---- Gus: slides down a stay cable (S18), perches for the outro (S21) ----
    let gOn = false;
    if (inS(t, 18)) {
      gOn = true; const u = t - T0(18);
      const land = 1.0, slideEnd = 3.0;
      if (u < land) { const k = ease.out(u / land); const p = cabPt(0.25); gus.position.set(p.x - lerp(40, 0, k), p.y + lerp(25, 1.2, k), p.z - lerp(10, 0, k)); gus.userData.flap(t, true); gus.rotation.set(0, 0, 0); }
      else if (u < slideEnd) { const k = Math.pow((u - land) / (slideEnd - land), 1.8); const p = cabPt(lerp(0.25, 0.985, k)); gus.position.set(p.x, p.y + 1.2, p.z); gus.userData.flap(t, k > 0.6); gus.rotation.set(0, 0, -0.9 + 0.1 * Math.sin(t * 20)); }
      else { const k = prog(t, T0(18) + slideEnd, 0.7, ease.out); const p = cabPt(0.985); gus.position.set(p.x - 10 * k, DY + 0.2 + Math.abs(Math.sin(k * Math.PI * 2)) * 3 * (1 - k), p.z + 3 * k); gus.rotation.set(0, 0, -0.9 * (1 - k) + k * Math.PI * 2 * (1 - k)); gus.userData.flap(t, false); }
      gus.rotation.y = Math.PI;   // facing -x, the way he slides
    } else if (t >= T0(21) - 0.1) {
      gOn = true; const k = prog(t, T0(21) - 0.1, 0.6, ease.out);
      gus.position.set(GPERCH.x - lerp(14, 0, k), GPERCH.y + lerp(10, 0, k), GPERCH.z + lerp(-8, 0, k)); gus.rotation.set(0, Math.PI - 0.35 + Math.sin(t * 2.2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    { const p = gus.position; bubWhoa.position.set(p.x - 2, p.y + 6, p.z - 3); showL(bubWhoa, t, T0(18) + 1.6, T0(19)); }
    { const fc = finalCam(ease.cruise(clamp((t - T0(21)) / (END - T0(21))))); const rx = fc.look[2] - fc.pos[2], rz = -(fc.look[0] - fc.pos[0]), rl = Math.hypot(rx, rz); bubNext.position.set(GPERCH.x - rx / rl * 1.5, GPERCH.y + 3.4, GPERCH.z - rz / rl * 1.5); showL(bubNext, t, T0(21) + 0.5, 1e9); }

    // titles
    showL(title, t, T0(20) + 0.5, T0(21));
    showL(sub, t, T0(20) + 1.0, T0(21));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.2 }));
  const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const mv = (from, to, e = ease.cruise) => (t, u) => { const k = e(u); return { pos: lerp3(from.pos, to.pos, k), look: lerp3(from.look, to.look, k) }; };
  const shipCam = (t, u) => { const z = shipZ(ships[0], t), x = -120; const k = ease.linear(u); return { pos: [x - 27, lerp(8, 13, k), z - 110 + 195 * k], look: [x, lerp(10, 12, k), z - 92 + 195 * k] }; };
  dir.follow(0, shipCam)
    // S1–S2: naive pier row rises; low run along the piers
    .follow(T0(1), (t, u) => { const x = lerp(-330, 30, u); return { pos: [x, lerp(10, 16, u), -44], look: [x + 110, 14, 0] }; })
    // S3: hero ship stuck short of the low deck, 62 m bar, barges squeezing between piers
    .follow(T0(3), mv({ pos: [-46, 24, -270], look: [10, 28, -20] }, { pos: [-56, 46, -110], look: [24, 40, 0] }))
    // S4: suspension bridge reveal, wide, from mid river
    .follow(T0(4), mv({ pos: [TX + 330, 55, -230], look: [0, 100, 0] }, { pos: [TX - 120, 105, -170], look: [-200, 110, 0] }))
    // S5: the anchor block sinking into soft silt
    .follow(T0(5), mv({ pos: [AX - 190, 70, -170], look: [AX, 30, 0] }, { pos: [AX - 70, 42, -150], look: [AX, 14, 0] }))
    // S6: section, camera tracks the drill bit down
    .follow(T0(6), (t, u) => { const y = drillTip(t) * 0.85; return { pos: [lerp(-100, 20, u), y + 30, 200], look: [-30, y - 5, 0] }; })
    // S7–S8: the twist: tower shoots up, cables + deck grow both ways from it
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [-TX + lerp(-70, 90, k), lerp(14, 160, k), lerp(-110, -480, k)], look: [-TX + lerp(0, 40, k), lerp(70, 140, k), 0] }; })
    // S9–S10: section: cap without feet, then rigs
    .follow(T0(9), mv({ pos: [-160, 30, 170], look: [-10, -10, 0] }, { pos: [50, 12, 110], look: [10, -2, -10] }))
    // S11: piles drill down
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), y = -7 - PILE_L * prog(t, T0(11) + 0.3, 3.2, ease.inOut); return { pos: [lerp(140, -70, k), y * 0.6 + 15, 175], look: [lerp(20, -5, k), y * 0.6 - 15, 0] }; })
    // S12–S13: scour then armour, close on the bed at the cap edge
    .follow(T0(12), mv({ pos: [-280, -10, 92], look: [-150, -30, -10] }, { pos: [-40, -18, 85], look: [-20, -32, -10] }))
    // S14–S15: cap close, then towers rise (tilt up)
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, 0.5, k), r = lerp(170, 430, k), h = TOP * towerH(t); return { pos: [TX + Math.sin(a) * r, lerp(18, 40, k) + h * 0.3, -Math.cos(a) * r], look: [TX, Math.max(8, h * 0.5), 0] }; })
    // S16: follow the growing main-span tip of the north tower until the halves meet
    .follow(T0(16), (t, u) => { const x = TX - tipOff(t); return { pos: [x - 120, DY + 30 + 40 * u, -125 - 40 * u], look: [x + 50, DY + 22, 0] }; })
    // S17: crane up from the deck to the whole span
    .follow(T0(17), mv({ pos: [-TX + 60, DY + 25, -70], look: [0, DY + 20, 0] }, { pos: [-250, 480, -1150], look: [0, DY + 20, 0] }))
    // S18: Gus on the cable (follow)
    .follow(T0(18), (t, u) => { const p = gus.position; const k = ease.cruise(u); return { pos: [p.x + lerp(10, -6, k), p.y + lerp(6, 4, k), p.z - lerp(26, 22, k)], look: [p.x, p.y + 1.5, p.z] }; })
    // S19: wind callout: section end-on, bridge behind
    .follow(T0(19), (t, u) => { const k = ease.cruise(u), w = wind.position; return { pos: [w.x + lerp(-20, 14, k), w.y + lerp(4, 1.5, k), w.z + lerp(46, 38, k)], look: [w.x, w.y - 1.5, w.z - 6] }; })
    // S20: golden-hour hero
    .follow(T0(20), mv({ pos: [-760, 22, -640], look: [0, 140, 0] }, { pos: [-300, 70, -540], look: [80, 140, 0] }))
    // S21: final: in toward Gus on the barrier
    .follow(T0(21), t => finalCam(ease.cruise(clamp((t - T0(21)) / (END - T0(21))))));
  // band check after the camera has moved
  { const base = dir.apply.bind(dir); dir.apply = t => { const i = base(t); bc(t); return i; }; }

  // punch-zooms on the punchlines and numbers
  dir.punch([T0(2), T0(7), T0(10), T0(14), at(/^62/), at(/^270/), at(/^131/), at(/^117/), at(/^300/), at(/^577/), at(/088/), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 1.6, T0(5) + 2.2, T0(8) + 0.8, T0(8) + 1.9, T0(9) + 0.3, T0(12) + 0.8, T0(13) + 0.9, T0(15) + 1.2, T0(18) + 1.6, T0(19) + 1.2, T0(20) + 0.5, T0(21) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.3, type: 'thud' }, { t: T0(3) + 3.0, type: 'ding' }, { t: T0(6) + D(6) - 0.5, type: 'ding' }, { t: T0(16) + D(16) - 0.6, type: 'thud' }, { t: T0(17) + 1.2, type: 'ding' }, { t: T0(18) + 3.0, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  [lbl62, redX, lblSilt, lblPull, lblSqueeze, lblNoAnchor, lbl300, lbl577, lbl1088, lblRecord, lblBox, lblWind, depthLbl, lblNoRock, capQ, lbl131, lbl117, lblScour, lblArmour, bubWhoa, bubNext, title, sub]
    .forEach((o, i) => (o.userData.name = ['62', 'X', 'silt', 'pull', 'squeeze', 'noanchor', '300', '577', '1088', 'record', 'box', 'wind', 'depth', 'norock', '?', '131', '117', 'scour', 'armour', 'whee', 'next', 'title', 'sub'][i]));
  console.error(`sutong: ${segs.length} deck segments, ${stays.length} stays, ${piles.length} piles in section`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
