// Vehicle Assembly Building (Kennedy Space Center) — scene + shot list. One block per sentence (T0(i) = start of sentence i).
import { withFollow, Lattice, makeRocket, makeTower, makeML, makeCrawler, makeStreaks, makePalm, wallMat, starGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);

  // ---------------- layout ----------------
  const PZ = 900, PX = 40;                 // launch pad (end of the crawlerway)
  const SH = V3(-520, 0, 420);             // naive horizontal-assembly shed
  const HX = 79, HZ = 60, HH = 160;        // VAB high bay half-width, front face z, height
  const DA = -40, DB = 40;                 // door centres on the front face

  // ---------------- world: flat Florida marsh, lagoons, ocean, roads ----------------
  kit.plane(scene, [4000, 3000], 0xb3c48f, [0, 0, -500]);
  kit.box(scene, [4000, 0.4, 40], 0xead9b0, [0, -0.3, 1010]);                       // beach
  kit.water(scene, [4000, 1600], [0, -0.5, 1820]);
  for (const [x, z, w, d] of [[-330, -260, 260, 140], [330, 260, 180, 300], [-280, 700, 300, 160], [260, 720, 200, 120], [-760, 160, 200, 420]]) kit.water(scene, [w, d], [x, 0.05, z]);
  const rT = rng(5);
  for (let i = 0; i < 70; i++) { const x = -900 + rT() * 1800, z = -700 + rT() * 1500; if (Math.abs(x) < 170 && z > -120 && z < 360) continue; if (Math.abs(x - PX) < 40) continue; kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.5); }
  // crawlerway: two gravel lanes + grass median, VAB door B -> pad
  for (const dx of [-14, 14]) kit.box(scene, [12, 0.3, PZ - 40], 0xd8d2c4, [PX + dx, 0, (60 + PZ) / 2]);
  for (let z = 70; z < PZ - 60; z += 6) for (const dx of [-14, 14]) kit.box(scene, [12, 0.05, 0.25], 0xc2bba9, [PX + dx, 0.3, z]);
  // access road + parking lot east of the VAB
  kit.plane(scene, [10, 1600], 0x5d6166, [170, 0.04, 200]);
  kit.plane(scene, [70, 90], 0x6a6e73, [125, 0.03, 120]);
  const rc = rng(21);
  for (let i = 0; i < 40; i++) kit.car(scene, [100 + (i % 8) * 7, 0.03, 85 + Math.floor(i / 8) * 14], P.cars[i % P.cars.length], Math.PI / 2);
  const roadCars = [];
  for (let i = 0; i < 8; i++) roadCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(i * 3) % P.cars.length]), z0: i * 200, v: i % 2 ? 11 : -13, x: i % 2 ? 172 : 168 });
  on(t => roadCars.forEach(r => { const z = -500 + (((r.z0 + r.v * t) % 1600) + 1600) % 1600; r.c.position.set(r.x, 0.05, z); r.c.rotation.y = r.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // palms along the front road (bend in the hurricane beat)
  const palms = [];
  for (let i = 0; i < 26; i++) { const x = -150 + i * 12 + (i % 2) * 3; if (Math.abs(x - DB) < 36) continue; palms.push(makePalm(kit, scene, [x, 0, 100 + (i % 3) * 5], 1.4 + (i % 3) * 0.2, i)); }
  for (let i = 0; i < 12; i++) palms.push(makePalm(kit, scene, [100 + (i % 4) * 18, 0, 160 + Math.floor(i / 4) * 16], 1.5, i * 2));
  // ocean waves at the pad
  const waves = [];
  for (let i = 0; i < 14; i++) { const w = kit.box(scene, [160 + (i % 3) * 60, 0.25, 1.6], 0xf4fbff, [0, -0.3, 0]); w.castShadow = false; waves.push({ w, x: -400 + (i % 7) * 130, ph: i / 14 }); }
  on(t => waves.forEach(o => { const u = (o.ph + t * 0.18) % 1; o.w.position.set(o.x, -0.25, 1080 - u * 60); o.w.scale.x = 0.6 + u * 0.6; }));

  // ---------------- naive version 1: stack it on the pad, outdoors ----------------
  const pad = new THREE.Group(); scene.add(pad);
  kit.box(pad, [170, 3, 160], 0xcfc9bd, [PX, 0, PZ]);
  kit.box(pad, [24, 9, 24], 0x8d9399, [PX, 3, PZ]);
  kit.box(pad, [60, 0.4, 8], 0x3a3d42, [PX, 3, PZ + 20]);              // flame trench lid
  const rPad = makeRocket(kit); rPad.g.position.set(PX, 17, PZ); pad.add(rPad.g);
  const padTower = makeTower(kit, pad, 116); padTower.g.position.set(PX, 3, PZ - 18);
  for (const y of [40, 62, 80, 96]) kit.box(pad, [3, 2, 7], 0xc94c2b, [PX, 17 + y, PZ - 9]);
  const padCrane = kit.crane(pad, [PX + 34, PZ - 26], 150, 46);
  // rust spots that bloom in the storm
  const rust = [];
  const rr = rng(8);
  for (let i = 0; i < 26; i++) { const a = rr() * Math.PI * 2, y = 2 + rr() * 60; const m = kit.box(rPad.st[0], [0.3, 1 + rr() * 1.6, 1 + rr() * 2], 0xa0522d, [Math.cos(a) * 5.05, y, Math.sin(a) * 5.05], { unique: true }); m.rotation.y = -a; m.visible = false; rust.push(m); if (y > 42) { m.parent.remove(m); rPad.st[1].add(m); m.position.y = y - 42; } }
  // waiting trucks with stages queued on the road
  const queue = new THREE.Group(); scene.add(queue);
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.position.set(PX - 58 - i * 4, 0, PZ - 40 - i * 30); queue.add(g);
    kit.box(g, [8, 1.2, 26], 0x3a3f47, [0, 1, 0]); kit.box(g, [6, 3.4, 4], 0xe86a5c, [0, 1, 15]);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 22, 18), kit.mat(0xf3f1ec)); st.rotation.x = Math.PI / 2; st.position.y = 6.3; st.castShadow = true; g.add(st);
    kit.box(g, [8.2, 1.2, 1.2], 0x1f2226, [0, 5.8, -6]);
  }
  const waiters = kit.crowd(queue, 9, [PX - 84, PZ - 60, PX - 70, PZ - 20], 0, 4);
  const bubWait = kit.bubble(scene, 'Our turn?', [PX - 78, 9, PZ - 30], 7); bubWait.visible = false;
  const lblBusy = kit.label(scene, 'PAD BUSY FOR MONTHS', [PX - 14, 58, PZ], 6); lblBusy.visible = false;
  const lbl110 = kit.label(scene, '110 m', [0, 0, 0], 5); lbl110.visible = false;
  // storm: dark dome + rolling clouds + rain
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 12), new THREE.MeshBasicMaterial({ color: 0x3d4652, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  dome.renderOrder = -1; scene.add(dome);
  const clouds = new THREE.Group(); scene.add(clouds);
  const cm = kit.mat(0x59616c, { unique: true, transparent: true, opacity: 0.95 });
  for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + (i % 4) * 12, 0), cm); m.position.set(-300 + (i % 14) * 50, 200 + (i % 3) * 22, -40 + Math.floor(i / 14) * 70); m.scale.y = 0.45; clouds.add(m); }
  const rain = makeStreaks(kit, scene, 1600, [0.13, 3.6, 0.13], 0xeef6ff, 0.75, 3);
  const wind = makeStreaks(kit, scene, 260, [0.18, 9, 0.18], 0xffffff, 0.6, 7);

  // ---------------- naive version 2: build it lying down ----------------
  const shed = new THREE.Group(); shed.position.copy(SH); scene.add(shed);
  kit.box(shed, [150, 0.4, 40], 0xbfc3c6, [0, 0, 0]);
  for (const z of [-20, 20]) { kit.box(shed, [150, 16, 1], 0xd7d2c8, [0, 0, z]); for (let x = -72; x <= 72; x += 12) kit.box(shed, [1, 18, 1.6], 0x8e959c, [x, 0, z]); }
  kit.box(shed, [1, 16, 40], 0xd7d2c8, [-75, 0, 0]);
  const tr = new Lattice(); for (let x = -72; x <= 72; x += 12) { tr.seg([x, 18, -20], [x, 22, 0], 0.5).seg([x, 22, 0], [x, 18, 20], 0.5).seg([x, 18, -20], [x, 18, 20], 0.4); }
  tr.build(shed, kit.mat(0x8e959c));
  const rShed = makeRocket(kit); rShed.g.rotation.z = -Math.PI / 2; rShed.g.position.set(-58, 8, 0); shed.add(rShed.g);
  for (const x of [-48, -20, 10, 36]) kit.box(shed, [3, 3.2, 9], 0xf2b632, [x, 0.4, 0]);
  const shedWorkers = kit.crowd(shed, 16, [-60, 8, 60, 14], 0.4, 12);
  const forklift = kit.car(shed, [0, 0.4, -12], 0xf2b632, 0);
  const tipCranes = [kit.crane(scene, [SH.x - 10, SH.z + 42], 70, 46), kit.crane(scene, [SH.x + 30, SH.z - 42], 90, 50)];
  tipCranes.forEach(c => (c.group.visible = false));
  const jointRings = [];
  for (const k of [1, 2, 3]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 1.4, 18), kit.mat(0xff3b24, { unique: true, emissive: 0xff2a10, emissiveIntensity: 0.8 })); m.visible = false; rShed.st[k].add(m); jointRings.push(m); }
  jointRings[1].scale.set(0.68, 1, 0.68); jointRings[2].scale.set(0.62, 1, 0.62);
  const warnTip = kit.label(scene, '!', [0, 0, 0], 9, { color: '#ff4a2e', stroke: '#ffffff' }); warnTip.visible = false;
  const lblTip = kit.label(scene, 'TOO BIG TO TIP UP', [SH.x + 10, 92, SH.z], 10); lblTip.visible = false;

  // ---------------- the Vehicle Assembly Building ----------------
  const vab = new THREE.Group(); scene.add(vab);
  const wallMats = [];
  const wall = (x0, x1, y0, y1, z0, z1, parent = vab) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, m = wallMat(kit, Math.max(w, d), h); wallMats.push(m);
    const b = kit.box(parent, [w, h, d], 0, [(x0 + x1) / 2, y0, (z0 + z1) / 2], { material: m }); return b;
  };
  const FT = HZ - 2;      // front wall inner face
  // front wall pieces around the two doors (lower opening 52 wide x 34, upper slot 24 wide up to 139)
  const front = new THREE.Group(); vab.add(front); const n0 = wallMats.length;
  wall(-HX, -66, 0, HH, FT, HZ, front); wall(-14, 14, 0, HH, FT, HZ, front); wall(66, HX, 0, HH, FT, HZ, front);
  for (const cx of [DA, DB]) {
    wall(cx - 26, cx - 12, 34, 139, FT, HZ, front); wall(cx + 12, cx + 26, 34, 139, FT, HZ, front); wall(cx - 26, cx + 26, 139, HH, FT, HZ, front);
  }
  const frontMats = wallMats.slice(n0);
  wall(-HX, HX, 0, HH, -HZ, -HZ + 2);                         // back
  wall(-HX, -HX + 2, 0, HH, -HZ, HZ); wall(HX - 2, HX, 0, HH, -HZ, HZ);   // sides
  const roofMat = kit.mat(0xc9cdd0, { unique: true, transparent: true });
  const roofG = new THREE.Group(); vab.add(roofG);
  kit.box(roofG, [2 * HX + 1, 2, 2 * HZ + 1], 0, [0, HH, 0], { material: roofMat });
  for (let x = -70; x <= 70; x += 20) for (let z = -50; z <= 50; z += 25) kit.box(roofG, [6, 3, 6], 0x9aa1a8, [x, HH + 2, z]);
  // low bay annex (west)
  wall(-139, -HX, 0, 64, -HZ, HZ);
  kit.box(vab, [61, 1.5, 121], 0, [-109, 64, 0], { material: roofMat });
  // dark interior liner (inward-facing planes, no front face so doors read)
  const liner = new THREE.Group(); vab.add(liner);
  const linMat = new THREE.MeshStandardMaterial({ color: 0x3f454c, roughness: 0.95, side: THREE.BackSide });
  const lin = new THREE.Mesh(new THREE.BoxGeometry(2 * HX - 4.2, HH - 1, 2 * HZ - 4.2), linMat); lin.position.y = (HH - 1) / 2;
  const lg = lin.geometry; const idx = lg.index.array; const keep = [];
  for (let f = 0; f < idx.length / 3; f++) { const g6 = Math.floor(f / 2); if (g6 !== 4) keep.push(idx[f * 3], idx[f * 3 + 1], idx[f * 3 + 2]); }   // drop +z face
  lg.setIndex(keep); liner.add(lin); lin.receiveShadow = true;
  for (const x of [DA, DB]) for (let y = 40; y <= 140; y += 25) kit.box(liner, [16, 1, 3], 0xfff4d6, [x, y, -HZ + 3], { emissive: 0xfff0c8, emissiveIntensity: 0.8 });
  for (const x of [DA, DB]) for (const z of [-30, 30]) kit.box(liner, [10, 0.6, 10], 0xfff4d6, [x, HH - 3, z], { emissive: 0xfff0c8, emissiveIntensity: 1 });

  // door panels: 7 upper panels (25 x 15) that slide up, 4 lower leaves that slide sideways
  const doors = {};
  const panelMat = kit.mat(0xd2d6d8, { unique: true, emissive: 0xff2010, emissiveIntensity: 0 });
  for (const [name, cx] of [['A', DA], ['B', DB]]) {
    const up = [], low = [];
    for (let k = 0; k < 7; k++) {
      const g = new THREE.Group(); g.position.set(cx, 34 + k * 15, HZ + 0.5 + (6 - k) * 0.55); vab.add(g);
      kit.box(g, [25, 14.8, 0.5], 0, [0, 0, 0], { material: panelMat });
      for (let y = 1.5; y < 15; y += 2.6) kit.box(g, [25.2, 0.35, 0.8], 0xa9b0b5, [0, y, 0]);
      for (const x of [-12, 0, 12]) kit.box(g, [0.5, 14.8, 0.8], 0x9aa1a8, [x, 0, 0]);
      up.push(g);
    }
    for (let k = 0; k < 4; k++) {
      const g = new THREE.Group(); g.position.set(cx - 19.5 + k * 13, 0, HZ + 0.6 + (k % 2) * 0.6); vab.add(g);
      kit.box(g, [13, 34, 0.5], 0xc8cdd0, [0, 0, 0]);
      for (let y = 3; y < 34; y += 4) kit.box(g, [13.2, 0.35, 0.7], 0xa9b0b5, [0, y, 0]);
      low.push(g);
    }
    doors[name] = { cx, up, low };
  }
  const setUpper = (d, k) => d.up.forEach((g, i) => {          // k 0..1, top panel leaves first
    const n = 6 - i, start = n * 0.1, kk = ease.inOut(clamp((k - start) / (1 - 0.6)));
    g.position.y = lerp(34 + i * 15, 139 + i * 0.4, kk);
  });
  const setLower = (d, k) => d.low.forEach((g, i) => { const side = i < 2 ? -1 : 1; g.position.x = d.cx - 19.5 + i * 13 + side * ease.inOut(k) * (i === 0 || i === 3 ? 34 : 21); });
  // bird net across door A's upper slot
  const net = new THREE.Group(); vab.add(net); net.position.set(DA, 0, HZ - 0.8);
  const netM = kit.mat(0xcfd3d6);
  for (let x = -12; x <= 12; x += 2) kit.rod(net, [x, 96, 0], [x, 139, 0], 0.16, 0, { material: netM });
  for (let y = 96; y <= 139; y += 2) kit.rod(net, [-12, y, 0], [12, y, 0], 0.16, 0, { material: netM });
  // hurricane bracing (shown in S14)
  const brMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff5020, emissiveIntensity: 0.4 });
  const brace = new THREE.Group(); vab.add(brace); brace.visible = false;
  const BL = new Lattice();
  const xs = [-HX, -66, -14, 14, 66, HX];
  for (const x of xs) BL.seg([x, 0, HZ + 1.5], [x, HH, HZ + 1.5], 1.2);
  for (let i = 0; i < xs.length - 1; i++) for (let y = 0; y < HH; y += 40) {
    if (xs[i + 1] - xs[i] > 40 && y < 140) continue;
    BL.seg([xs[i], y, HZ + 1.5], [xs[i + 1], y + 40, HZ + 1.5], 0.9).seg([xs[i + 1], y, HZ + 1.5], [xs[i], y + 40, HZ + 1.5], 0.9);
  }
  for (const y of [34, 80, 139]) BL.seg([-HX, y, HZ + 1.5], [HX, y, HZ + 1.5], 1.0);
  for (let z = -HZ; z <= HZ; z += 24) BL.seg([HX + 1.5, 0, z], [HX + 1.5, HH, z], 1.2);
  for (let z = -HZ; z < HZ - 1; z += 24) for (let y = 0; y < HH; y += 40) BL.seg([HX + 1.5, y, z], [HX + 1.5, y + 40, z + 24], 0.9).seg([HX + 1.5, y + 40, z], [HX + 1.5, y, z + 24], 0.9);
  BL.build(brace, brMat, false);

  // the flag on the east side wall (x = +HX): 64 m tall, 34 m wide, stripes vertical, canton top (+z side)
  const flag = new THREE.Group(); vab.add(flag); flag.position.set(HX + 0.3, 0, 0);
  const FY1 = 128, FH = 64, FW = 34, FZ0 = FW / 2;
  const stripes = [];
  for (let s = 0; s < 13; s++) {
    const g = new THREE.BoxGeometry(0.25, FH, FW / 13); g.translate(0, -FH / 2, 0);
    const m = new THREE.Mesh(g, kit.mat(s % 2 ? 0xf7f6f2 : 0xc23440)); m.position.set(0, FY1, FZ0 - (s + 0.5) * FW / 13); flag.add(m); stripes.push(m);
  }
  const CW = FW * 7 / 13, CHt = FW * 0.76;
  const cg = new THREE.BoxGeometry(0.35, CHt, CW); cg.translate(0, -CHt / 2, 0);
  const canton = new THREE.Mesh(cg, kit.mat(0x2b3a72)); canton.position.set(0.05, FY1, FZ0 - CW / 2); flag.add(canton);
  const stars = [], sg = starGeo(), sm = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.15 });
  for (let r = 0; r < 9; r++) for (let c = r % 2; c < 11; c += 2) {
    const m = new THREE.Mesh(sg, sm); m.scale.setScalar(1.6); m.rotation.y = Math.PI / 2;
    m.position.set(0.3, FY1 - (c + 1) * CHt / 12, FZ0 - (r + 1) * CW / 10); flag.add(m); stars.push(m);
  }
  // painters on hanging platforms
  const painters = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.6, 0.4, 9], 0xf2b632, [0, 0, 0]); kit.box(g, [1.6, 1.0, 0.2], 0xf2b632, [0, 0.4, 4.4]); kit.box(g, [1.6, 1.0, 0.2], 0xf2b632, [0, 0.4, -4.4]);
    kit.person(g, [0, 0.4, -2], 1.1); kit.person(g, [0, 0.4, 2], 1.1);
    const c1 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0x333333), c2 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0x333333);
    painters.push({ g, c1, c2, z: FZ0 - (i * 2 + 1) * FW / 6 });
  }

  // ---------------- four bays (x-ray beat), hero launcher, crawler ----------------
  const bayMLs = [];
  for (const [x, z, ry] of [[DA, 30, 0], [DA, -30, Math.PI], [DB, -30, Math.PI]]) {
    const ml = makeML(kit, scene); ml.g.position.set(x, 6.7, z); ml.g.rotation.y = ry; ml.g.visible = false; bayMLs.push(ml);
  }
  const pedestals = new THREE.Group(); scene.add(pedestals);
  for (const [x, z] of [[DA, 30], [DA, -30], [DB, -30], [DB, 30]]) for (const dx of [-18, 0, 18]) for (const dz of [-14, 14]) kit.box(pedestals, [3, 6.7, 3], 0x6b7178, [x + dx, 0, z + dz]);
  const platforms = [];
  for (const ml of [...bayMLs, null]) for (const y of [40, 70, 100]) for (const s of [-1, 1]) {
    const p = kit.box(scene, [10, 1.6, 14], 0xf2b632, [0, 0, 0]); p.visible = false; platforms.push({ p, ml, y, s });
  }
  const hero = makeML(kit, scene); hero.g.position.set(DB, 6.7, 30);
  const crawler = makeCrawler(kit, scene); crawler.g.position.set(DB, 0, 160); crawler.g.visible = false;
  const lblBays = kit.label(scene, '4 HIGH BAYS', [0, 150, 0], 16); lblBays.visible = false;
  const lbl160 = kit.label(scene, '160 m', [-HX + 10, HH + 30, HZ], 34); lbl160.visible = false;
  const warnDoor = kit.label(scene, '!', [DB, 112, 52], 12, { color: '#ff4a2e', stroke: '#ffffff' }); warnDoor.visible = false;
  const lbl139 = kit.label(scene, '139 m', [0, 0, 0], 4); lbl139.visible = false;
  const lbl2700 = kit.label(scene, '2,700 t', [DB, 34, 0], 6); lbl2700.visible = false;
  const lblSpeed = kit.label(scene, '1.6 km/h', [DB, 30, 0], 5); lblSpeed.visible = false;
  const lblWind = kit.label(scene, '200 km/h', [0, 0, 0], 4); lblWind.visible = false;
  const lbl64 = kit.label(scene, '64 m', [HX + 4, FY1 + 10, 0], 7); lbl64.visible = false;
  // crowd at the base (scale), walkers along the crawlerway
  const crowd = kit.crowd(scene, 60, [10, 72, 80, 100], 0, 3);
  const walkers = [];
  for (let i = 0; i < 10; i++) walkers.push(kit.person(scene, [DB + 30 + (i % 2) * 1.4, 0.3, 0], 1.1));

  // ---------------- swamp cutaway + piles ----------------
  const soil = new THREE.Group(); scene.add(soil); soil.visible = false;
  const SZ = 78;
  for (const [y0, y1, c] of [[-7, 0, 0xd9c79a], [-30, -7, 0x5a4a35], [-46, -30, 0x8c7a55], [-62, -46, 0x9aa0a5]]) kit.box(soil, [420, y1 - y0, 160], c, [0, y0, SZ - 80]);
  kit.box(soil, [420, 0.6, 0.6], 0x3d3a33, [0, -0.3, SZ + 0.2]);
  const bubbles = [];
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), kit.mat(0x7e6b50)); m.position.set(-150 + i * 10.3, -20, SZ + 0.3); soil.add(m); bubbles.push(m); }
  const piles = [];
  for (let x = -76; x <= 76; x += 4) piles.push(kit.rod(soil, [x, 3, SZ + 1], [x, -47, SZ + 1], 0.45, 0x8e959c));
  piles.forEach(p => (p.visible = false));
  const rigs = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); soil.add(g);
    kit.box(g, [6, 2, 5], 0xf2b632, [0, 0, 2]); kit.box(g, [1.2, 28, 1.2], 0x8e959c, [0, 2, 0]);
    const ham = kit.box(g, [2.2, 4, 2.2], 0x3a3d42, [0, 20, 0]);
    g.userData.ham = ham; rigs.push(g);
  }
  const lblSwamp = kit.label(scene, 'SOFT SWAMP', [0, 40, SZ + 2], 10); lblSwamp.visible = false;
  const lblPiles = kit.label(scene, '4,225 PILES', [-10, 7, SZ + 2], 8); lblPiles.visible = false;
  const lbl50 = kit.label(scene, '50 m to rock', [-40, -40, SZ + 2], 6); lbl50.visible = false;
  const warnSink = kit.label(scene, '!', [60, 22, SZ + 2], 10, { color: '#ff4a2e', stroke: '#ffffff' }); warnSink.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const bubRude = kit.bubble(scene, 'Rude.', [0, 0, 0], 3.6); bubRude.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 3); bubNext.visible = false;
  const title = kit.label(scene, 'VEHICLE ASSEMBLY BUILDING', [0, 226, 20], 20); title.visible = false;
  const sub = kit.label(scene, 'Kennedy Space Center · Florida', [0, 198, 20], 10); sub.visible = false;

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * gk, sun.position.y, z + 140); };
  let gk = 0;
  const heroPose = t => {           // crawler z, carrying?, lift k
    if (t < T0(9)) return { cz: null, mlz: 30, lift: 0 };
    if (t < T0(10)) { const k = prog(t, T0(9) + 0.3, 1.7, ease.in); const bump = t > T0(9) + 2.0 ? Math.sin((t - T0(9) - 2.0) * 18) * Math.exp(-(t - T0(9) - 2.0) * 3) * 0.8 : 0; return { cz: 30 + 20.5 * k - bump, carry: true }; }
    if (t < T0(12)) return { cz: 50.5, carry: true };
    if (t < T0(15)) return { cz: null, mlz: 30 };
    if (t < T0(17)) { const k = prog(t, T0(15) - 0.2, D(15) + 3.6, ease.out); return { cz: lerp(175, 30, k), mlz: 30, lift: prog(t, T0(16) + 3.6, 1.6), under: true }; }
    if (t < T0(18)) return { cz: 300 + (t - T0(17)) * 0.9, carry: true, lift: 1 };
    if (t < T0(20)) return { cz: 175, carry: true, lift: 1 };
    return { cz: 105 + (t - T0(20)) * 0.9, carry: true, lift: 1 };
  };

  // ---------------- timeline ----------------
  on(t => {
    gk = prog(t, T0(20) - 0.3, 1.6); setGolden(gk);
    // sun follows the action
    if (t < T0(4)) focusSun(PX, PZ); else if (t < T0(6)) focusSun(SH.x, SH.z); else if (inS(t, 17)) focusSun(DB, 300); else focusSun(0, 40);

    // storm (S2-S3) and hurricane (S14)
    const storm = Math.max(t >= T0(2) && t < T0(4) ? prog(t, T0(2) - 0.2, 1.2) : 0, inS(t, 14) ? 0.8 : 0);
    dome.material.opacity = storm * 0.75; dome.position.copy(camera.position); dome.visible = storm > 0.01;
    sun.intensity = 2.6 * (1 - 0.6 * storm); hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.35 * storm);
    clouds.visible = t >= T0(2) - 0.1 && t < T0(4);
    clouds.position.set(PX - 50 + (t - T0(1)) * 14, -60 * (1 - prog(t, T0(1), 4)), PZ - 120 + (t - T0(1)) * 10);
    rain.visible = storm > 0.2 && !inS(t, 14) || inS(t, 14);
    if (rain.visible) rain.userData.update(t, inS(t, 14) ? V3(HX + 50, 50, HZ + 65) : V3(PX + 12, 30, PZ + 55), { speed: 55, slant: inS(t, 14) ? 0.5 : 0.08, box: [80, 80, 70] });
    wind.visible = inS(t, 14) || inS(t, 3);
    if (wind.visible) wind.userData.update(t, inS(t, 14) ? V3(HX + 30, 70, HZ + 40) : V3(PX, 40, PZ + 30), { mode: 'wind', speed: inS(t, 14) ? 90 : 40, box: [160, 70, 90] });

    // ---- pad (S0-S3) ----
    pad.visible = queue.visible = t < T0(4) || t >= T0(17);
    const restack = inS(t, 1);
    rPad.st.forEach((s, i) => {
      if (i === 0) return;
      const a = T0(1) + 0.15 + (i - 1) * 1.0, k = restack ? prog(t, a, 0.9, ease.out) : 1;
      s.visible = !restack || t >= a;
      s.position.y = [0, 42, 25, 20][i] + 30 * (1 - k);
    });
    const hookStage = restack ? Math.min(3, 1 + Math.floor((t - T0(1) - 0.15) / 1.0)) : 3;
    { const p = V3(0, 0, 0); rPad.st[Math.max(1, hookStage)].getWorldPosition(p); padCrane.aim(p.x, p.y + [0, 26, 21, 24][Math.max(1, hookStage)], p.z); }
    const sway = t >= T0(2) && t < T0(4) ? Math.sin(t * 2.6) * 0.012 * prog(t, T0(2), 1) : 0; rPad.g.rotation.z = sway; rPad.g.rotation.x = sway * 0.6;
    rust.forEach((m, i) => { const a = T0(3) + 0.5 + i * 0.1; m.visible = t >= a && t < T0(4); if (m.visible) m.scale.setScalar(prog(t, a, 0.3, ease.back)); });
    waiters.forEach((p, i) => (p.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.25));
    show(lbl110, t, 0.55, T0(1));
    show(lblBusy, t, T0(3) + 1.6, T0(4));
    show(bubWait, t, T0(3) + 2.4, T0(4));

    // ---- shed (S4-S5) ----
    shed.visible = t >= T0(4) && t < T0(6);
    shedWorkers.forEach((p, i) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (1.5 + (i % 4) * 0.4)) % 120); });
    forklift.position.x = -50 + ((t * 6) % 100);
    const tipOn = inS(t, 5);
    tipCranes.forEach(c => (c.group.visible = tipOn));
    const tip = tipOn ? prog(t, T0(5) + 0.4, 2.2, ease.inOut) : 0;
    const wob = tipOn ? Math.sin((t - T0(5)) * 9) * 0.05 * prog(t, T0(5) + 1.4, 0.6) : 0;
    rShed.g.rotation.z = -Math.PI / 2 + 0.32 * tip + wob * 0.3;
    rShed.st[1].rotation.z = -0.09 * tip - wob; rShed.st[2].rotation.z = -0.13 * tip - wob * 1.5; rShed.st[3].rotation.z = -0.16 * tip - wob * 2;
    jointRings.forEach((m, i) => { m.visible = tipOn && t > T0(5) + 1.4; m.material.emissiveIntensity = 0.5 + 0.8 * Math.abs(Math.sin(t * 8 + i)); });
    if (tipOn) {
      shed.updateMatrixWorld(true);
      const a = V3(0, 20, 0), b = V3(0, 15, 0); rShed.st[1].localToWorld(a); rShed.st[3].localToWorld(b);
      tipCranes[0].aim(a.x, a.y + 5.5, a.z); tipCranes[1].aim(b.x, b.y + 3.5, b.z);
      warnTip.position.set(b.x - 10, b.y + 22, b.z);
    }
    show(warnTip, t, T0(5) + 1.5, T0(6));
    show(lblTip, t, T0(5) + 0.3, T0(6));

    // ---- VAB rise (S6-S7) and overall visibility ----
    vab.visible = t >= T0(6);
    const rise = prog(t, T0(6), 4.6, k => 1 - Math.pow(1 - k, 2));
    vab.scale.y = Math.max(0.01, rise);
    crowd.forEach((p, i) => { p.visible = t >= T0(6) && t < T0(9); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 10 + (((x0 - 10) + t * (1.0 + (i % 4) * 0.3)) % 70); });
    show(lbl160, t, at(/160/, T0(7), T0(7) + 3), T0(8));

    // x-ray (S8 bays), partial (S9 inside view is from inside: opaque)
    const cut = inS(t, 8), see = inS(t, 9) ? 0.75 : 0;
    front.visible = roofG.visible = !cut; liner.visible = !cut && !see;
    doors.A.up.concat(doors.A.low, doors.B.low).forEach(g => (g.visible = !cut));
    doors.B.up.forEach(g => (g.visible = !cut));
    frontMats.forEach(m => { m.opacity = 1 - see; m.depthWrite = !see; });
    bayMLs.forEach((ml, i) => {
      ml.g.visible = inS(t, 8);
      ml.rocket.st.forEach((s, j) => { if (!j) return; const a = T0(8) + 0.3 + i * 0.45 + (j - 1) * 0.5, lim = [3, 2, 3][i]; s.visible = j <= lim || t >= a; s.position.y = [0, 42, 25, 20][j] + (j > lim ? 30 * (1 - prog(t, a, 0.7, ease.out)) : 0); });
    });
    pedestals.visible = t >= T0(6) && (t < T0(9) || inS(t, 15, 16));
    platforms.forEach((o, i) => {
      o.p.visible = inS(t, 8);
      const ml = o.ml || hero; const x = ml.g.position.x, z = ml.g.position.z + (ml.g.rotation.y ? -4 : 4);
      const k = prog(t, T0(8) + 0.2 + (i % 6) * 0.15, 0.9, ease.out);
      o.p.position.set(x + o.s * lerp(32, 12, k), o.y, z);
    });
    show(lblBays, t, T0(8) + 0.3, T0(9));

    // doors
    const openB = t < T0(9) ? 0 : t < T0(10) ? 0 : t < T0(12) ? prog(t, T0(10) + 0.2, 5.2, ease.linear) : 1;
    setUpper(doors.B, openB);
    setLower(doors.B, t >= T0(9) ? 1 : 0);
    setUpper(doors.A, t >= T0(18) ? 1 : 0); setLower(doors.A, 0);
    panelMat.emissiveIntensity = inS(t, 9) && t > T0(9) + 2.0 ? 0.9 * Math.max(0, Math.sin((t - T0(9) - 2.0) * 10)) : 0;
    show(warnDoor, t, T0(9) + 2.05, T0(10));
    show(lbl139, t, at(/139/, T0(11), T0(11) + 2.4) - 0.1, T0(12));

    // hero launcher + crawler
    const hp = heroPose(t);
    crawler.g.visible = hp.cz != null;
    if (crawler.g.visible) {
      crawler.g.position.set(DB, 0, hp.cz);
      crawler.setLift(hp.lift ?? 0);
      const moving = inS(t, 9) || inS(t, 15, 16) && t < T0(16) + 3.6 || t >= T0(17) && t < T0(18) || t >= T0(20);
      crawler.setTread(moving ? -t * (inS(t, 15, 16) ? 0.6 : 0.35) : 0);
    }
    hero.g.visible = t >= T0(6) && !(t >= T0(18) && t < T0(20) && false);
    if (hp.carry) hero.g.position.set(DB, crawler.deckTop(), hp.cz);
    else if (hp.under) hero.g.position.set(DB, Math.max(6.7, crawler.deckTop()), hp.mlz);
    else hero.g.position.set(DB, 6.7, hp.mlz ?? 30);
    lbl2700.position.set(DB, 36, (hp.cz ?? 30) + 14); show(lbl2700, t, at(/^2$/, T0(16), T0(16) + 2.4) - 0.05, T0(17));
    lblSpeed.position.set(DB + 26, 30, (hp.cz ?? 0) + 6); show(lblSpeed, t, at(/^1$/, T0(17), T0(17) + 3.2) - 0.05, T0(18));
    walkers.forEach((p, i) => { p.visible = inS(t, 17) || t >= T0(20); const base = (hp.cz ?? 0) - 40 + i * 7; p.position.z = base + ((t - T0(17)) * 2.2) % 70; p.position.y = 0.3 + Math.abs(Math.sin(t * 9 + i)) * 0.12; });

    // swamp cutaway (S12-S13)
    soil.visible = inS(t, 12, 13);
    const sink = inS(t, 12) ? prog(t, T0(12) + 0.3, 1.8) : inS(t, 13) ? 1 - prog(t, T0(13) + 2.4, 2.0) : 0;
    vab.position.y = -5 * sink; vab.rotation.x = 0.012 * sink; vab.rotation.z = -0.006 * sink;
    hero.g.position.y += -5 * sink;
    bubbles.forEach((b, i) => { const u = (t * 0.4 + i * 0.37) % 1; b.position.y = -29 + u * 21; b.scale.setScalar(0.4 + 0.6 * Math.sin(u * Math.PI)); });
    const pileK = inS(t, 13) ? clamp((t - T0(13) - 0.2) / (D(13) - 0.6)) : 0;
    piles.forEach((p, i) => { const order = (i * 7) % piles.length / piles.length; kit.growRod(p, inS(t, 13) ? clamp((pileK - order * 0.75) / 0.25) : 0); });
    rigs.forEach((g, i) => { const x = -76 + ((pileK * 0.75 + i / 3) % 1) * 152; g.position.set(x, 0, SZ - 3); g.userData.ham.position.y = 6 + 18 * Math.abs(Math.sin(t * 5 + i)); });
    show(lblSwamp, t, T0(12) + 0.3, T0(13)); show(warnSink, t, T0(12) + 1.2, T0(13));
    show(lblPiles, t, at(/^4$/, T0(13), T0(13) + 0.5) - 0.05, T0(14)); show(lbl50, t, at(/^50/, T0(13), T0(13) + 3.4) - 0.05, T0(14));

    // hurricane (S14)
    brace.visible = inS(t, 14); brMat.emissiveIntensity = 0.4 + 0.8 * Math.abs(Math.sin(t * 5));
    const gust = inS(t, 14) ? 0.25 + 0.12 * Math.sin(t * 7) : 0;
    palms.forEach((p, i) => { p.rotation.z = -gust * (0.8 + (i % 3) * 0.2); p.userData.crown.rotation.z = -gust * 1.4 + (inS(t, 14) ? Math.sin(t * 13 + i) * 0.12 : Math.sin(t * 1.5 + i) * 0.03); });
    show(lblWind, t, at(/^200/, T0(14), T0(14) + 1.9) - 0.05, T0(15));

    // Gus (S18) + finale perch (S21)
    let gOn = false;
    const NX = DA, NY = 120, NZ = HZ - 0.8;
    if (inS(t, 18)) {
      gOn = true; const hit = T0(18) + 1.5;
      if (t < hit) { const k = prog(t, T0(18), 1.5, ease.in); gus.position.set(NX + lerp(14, 0, k), NY + lerp(6, 0, k), NZ + lerp(20, 1.2, k)); gus.rotation.set(0, Math.PI / 2 + 0.5, 0); gus.userData.flap(t, true); }
      else { const k = prog(t, hit, 1.4, ease.out); gus.position.set(NX + 6 * k, NY - 6 * k + Math.sin(k * Math.PI) * 3, NZ + 1.2 + 16 * k); gus.rotation.set(0, Math.PI / 2 + 0.5 + k * Math.PI * 2, (1 - k) * 0.6); gus.userData.flap(t, k > 0.5); }
      net.position.z = HZ - 0.8 - (t > hit ? 1.6 * Math.sin((t - hit) * 14) * Math.exp(-(t - hit) * 3) : 0);
    } else net.position.z = HZ - 0.8;
    bubRude.position.set(NX + 5, NY + 3.5, NZ + 16); show(bubRude, t, T0(18) + 2.3, T0(19));
    const perch = V3(HX - 6, HH + 0.6 + 1, HZ - 4);
    if (t >= T0(21)) { gOn = true; const k = prog(t, T0(21), 1.0, ease.out); gus.position.set(perch.x + lerp(-30, 0, k), perch.y + lerp(14, 0, k), perch.z + lerp(20, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98); }
    gus.visible = gOn;
    bubNext.position.set(perch.x + 0.5, perch.y + 4.2, perch.z); show(bubNext, t, T0(21) + 0.9, 1e9);

    // flag painting (S19) and after
    const paintK = inS(t, 19) ? prog(t, T0(19) + 0.2, D(19) - 1.6, ease.linear) : t >= T0(20) ? 1 : 0;
    flag.visible = t >= T0(19);
    stripes.forEach((m, s) => { const k = clamp(paintK * 1.25 - (s % 6) * 0.04); m.scale.y = Math.max(0.001, k); });
    canton.scale.y = Math.max(0.001, clamp(paintK * 1.8 - 0.2));
    stars.forEach((m, i) => { const a = T0(19) + D(19) * 0.55 + i * 0.03; m.visible = t >= T0(20) || (inS(t, 19) && t >= a); if (m.visible) m.scale.setScalar(1.6 * (t >= T0(20) ? 1 : prog(t, a, 0.3, ease.back))); });
    painters.forEach((p, i) => {
      p.g.visible = p.c1.visible = p.c2.visible = inS(t, 19);
      const y = FY1 + 6 - (FH + 4) * clamp(paintK * 1.25 - i * 0.04) + Math.sin(t * 3 + i) * 0.2;
      p.g.position.set(HX + 2.2, y, p.z);
      for (const [c, dz] of [[p.c1, 4.3], [p.c2, -4.3]]) { c.position.set(HX + 2.2, y + 0.4, p.z + dz); c.scale.y = HH - y; }
    });
    show(lbl64, t, at(/^64/, T0(19), T0(19) + 2) - 0.05, T0(20));

    // reveal
    show(title, t, T0(20) + 0.5, T0(21)); show(sub, t, T0(20) + 1.0, T0(21));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: fast climb up the rocket on the pad, lattice tower whizzing by
  dir.follow(0, (t, u) => { const k = ease.inOut(u) * 0.85 + u * 0.15; return { pos: [PX + 22 - 6 * u, lerp(10, 112, k), PZ + 20 - 4 * u], look: [PX, lerp(40, 118, k), PZ - 4] }; })
  // S1 stacking with the crane
    .add({ t0: T0(1), from: { pos: [PX + 95, 60, PZ + 85], look: [PX, 75, PZ] }, to: { pos: [PX + 55, 98, PZ + 52], look: [PX, 95, PZ] }, drift: 0.3 })
  // S2-S3 storm rolls in: push in to the base, rust blooms, queued trucks
    .add({ t0: T0(2), from: { pos: [PX + 20, 34, PZ + 95], look: [PX - 20, 40, PZ - 10] }, to: { pos: [PX + 6, 26, PZ + 38], look: [PX - 18, 36, PZ - 10] }, drift: 0.3 })
  // S4 inside the shed: track along the lying rocket
    .add({ t0: T0(4), from: { pos: [SH.x - 70, 22, SH.z + 26], look: [SH.x - 40, 7, SH.z] }, to: { pos: [SH.x + 20, 18, SH.z + 22], look: [SH.x + 45, 8, SH.z] }, push: 0, drift: 0.1 })
  // S5 the tipping attempt
    .add({ t0: T0(5), from: { pos: [SH.x + 45, 36, SH.z + 62], look: [SH.x + 5, 14, SH.z] }, to: { pos: [SH.x - 15, 44, SH.z + 58], look: [SH.x + 5, 40, SH.z] }, drift: 0.4 })
  // S6-S7 the building rises around the rocket: low with the crowd, crane up
    .add({ t0: T0(6), from: { pos: [DB + 28, 6, 112], look: [DB, 45, 30] }, to: { pos: [DB + 120, 110, 280], look: [0, 90, 0] }, ease: ease.linear, push: 0, drift: 0.35 })
  // S8 x-ray: orbit over the four bays
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 210, radius2: 170, height: 230, height2: 150, a0: 0.75, a1: -0.35, lookY: 50 }, push: 0 })
  // S9 inside bay B: the rocket rolls into a closed door
    .add({ t0: T0(9), from: { pos: [DB + 75, 40, HZ + 110], look: [DB, 60, 40] }, to: { pos: [DB + 45, 70, HZ + 70], look: [DB, 85, 45] }, drift: 0.2 })
  // S10-S11 ride up the door as the panels slide up
    .add({ t0: T0(10), from: { pos: [DB + 26, 18, HZ + 26], look: [DB, 36, HZ] }, to: { pos: [DB + 30, 132, HZ + 44], look: [DB, 140, HZ] }, ease: ease.inOut, push: 0, drift: 0.15 })
  // S12 swamp cutaway
    .add({ t0: T0(12), from: { pos: [-40, -12, SZ + 120], look: [10, -8, SZ - 10] }, to: { pos: [10, -18, SZ + 80], look: [20, -12, SZ] }, drift: 0.2 })
  // S13 piles going down
    .add({ t0: T0(13), from: { pos: [60, -14, SZ + 62], look: [10, -14, SZ] }, to: { pos: [-40, -12, SZ + 70], look: [-20, -14, SZ] }, push: 0, drift: 0.1 })
  // S14 hurricane at the corner
    .add({ t0: T0(14), from: { pos: [HX + 75, 30, HZ + 95], look: [HX - 20, 70, HZ] }, to: { pos: [HX + 40, 60, HZ + 55], look: [HX - 20, 100, HZ] }, drift: 0.3 })
  // S15-S16 crawler drives under the launcher: low beside the treads
    .follow(T0(15), (t, u) => { const cz = heroPose(t).cz ?? 30; return { pos: [DB + 34 - 20 * u, lerp(8, 12, u), Math.max(cz + 48 - 6 * u, 98 - 6 * u)], look: [DB + 2, lerp(7, 14, u), cz] }; })
  // S17 rollout: tracking alongside, walkers overtake
    .follow(T0(17), (t, u) => { const cz = heroPose(t).cz; return { pos: [DB + 58 - 6 * u, lerp(5, 22, u), cz + 42 - 50 * u], look: [DB + 4, lerp(6, 40, u), cz + 4] }; })
  // S18 Gus vs the net
    .add({ t0: T0(18), from: { pos: [DA + 22, 127, HZ + 36], look: [DA + 4, 120, HZ + 4] }, to: { pos: [DA + 14, 123, HZ + 26], look: [DA + 3, 118, HZ + 6] }, push: 0, drift: 0.25 })
  // S19 painters on the flag
    .add({ t0: T0(19), from: { pos: [HX + 46, 132, 36], look: [HX, 118, 4] }, to: { pos: [HX + 62, 84, -14], look: [HX, 88, 0] }, ease: ease.inOut, push: 0, drift: 0.15 })
  // S20 golden hero orbit
    .add({ t0: T0(20), orbit: { center: [0, 0, 20], radius: 330, radius2: 290, height: 40, height2: 70, a0: 1.35, a1: 0.45, lookY: 100 }, push: 0 })
  // S21 Gus on the roof edge, crawler below
    .add({ t0: T0(21), from: { pos: [HX + 18, HH + 14, HZ + 22], look: [HX - 6, HH + 2, HZ - 4] }, to: { pos: [HX + 2, HH + 5, HZ + 9], look: [HX - 6, HH + 2.5, HZ - 4] }, push: 0, drift: 0.9 });

  // HUD placement for number labels (runs after the camera is set, before overlays are kept in frame)
  const post = [];
  const hud = (o, sx, sy, dist) => post.push(() => {
    if (!o.visible) return;
    camera.updateMatrixWorld();
    const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const f = new THREE.Vector3(); camera.getWorldDirection(f); const half = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    o.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(r, sx * half).addScaledVector(u, sy * half);
  });
  hud(lbl110, -0.3, 0.66, 30); hud(lblBusy, -0.05, 0.72, 40); hud(lblTip, 0, 0.72, 50); hud(warnTip, 0.62, -0.5, 50); hud(lbl139, 0.35, 0.68, 22); hud(lblWind, 0.0, 0.7, 24);
  { const ap = dir.apply.bind(dir); dir.apply = t => { const i = ap(t); post.forEach(f => f(t)); return i; }; }
  dir.punch([T0(2), T0(6), T0(10), T0(15), at(/110/), at(/160/), at(/139/), at(/^4$/, T0(13)), at(/^50/, T0(13)), at(/^200/, T0(14)), at(/^2$/, T0(16)), at(/^1$/, T0(17)), at(/^64/), T0(18) + 1.5, T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.55, T0(3) + 1.6, T0(5) + 0.3, at(/160/) ?? T0(7) + 3, T0(8) + 0.3, at(/139/) ?? T0(11) + 2, T0(12) + 0.3, at(/^2$/, T0(16)) ?? T0(16) + 2, T0(20) + 0.5, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 2.0, type: 'thud' }, { t: T0(18) + 1.5, type: 'thud' }, { t: T0(5) + 1.5, type: 'ding' }, { t: T0(13) + 1, type: 'thud' }, { t: T0(13) + 2.5, type: 'thud' }, { t: T0(19) + D(19) * 0.55, type: 'ding' });

  // framing sanity: Gus shot must see the net
  scene.updateMatrixWorld(true);
  const occ = []; vab.traverse(o => o.isMesh && !net.children.includes(o) && occ.push(o));
  if (!kit.isClear(occ, [DA + 14, 123, HZ + 26], [DA, 120, HZ + 1], 1)) console.error('vab: Gus shot blocked');
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
