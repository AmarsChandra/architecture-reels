// Zhangjiajie Grand Canyon Glass Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X (deck at y = DY), canyon along Z, canyon floor ≈ 300 m below.
import { DY, XD, XT, FLOOR, height, rimHW, floorHW, terrain, pillar, forest, withFollow, setRod, bus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 700; scene.fog.far = 2600;

  // ---------------- world: canyon, pillars, forest ----------------
  const ground = terrain(scene);
  // river on the canyon floor
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(26, 2000, 1, 80), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  riv.rotation.x = -Math.PI / 2; riv.position.set(0, FLOOR + 0.6, 0); scene.add(riv);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 14 * Math.sin(p.getY(i) / 70)); }

  const pillars = [], rp = rng(31);
  // inside the canyon (kept well below the deck near the bridge line)
  for (let n = 0; n < 60 && pillars.length < 26; n++) {
    const z = -650 + rp() * 1300, F = floorHW(z), x = (rp() - 0.5) * 2 * (F + 25);
    if (Math.abs(z) < 25) continue;
    const r = 9 + rp() * 12, maxTop = Math.abs(z) < 90 ? DY - 90 : DY - 45 - rp() * 60;
    const top = Math.min(maxTop, FLOOR + 120 + rp() * 210);
    if (pillars.some(q => Math.hypot(q.top[0] - x, q.top[2] - z) < q.r + r + 8)) continue;
    pillars.push(pillar(scene, x, z, FLOOR - 4, top - FLOOR + 4, r, n));
  }
  // background peaks beyond the rims (the Avatar-like skyline)
  for (let n = 0; n < 80 && pillars.length < 60; n++) {
    const a = rp() * Math.PI * 2, d = 480 + rp() * 420, x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d;
    if (x < -380 && z > -120 && z < 260) continue;            // keep the village clear
    const r = 14 + rp() * 22, y0 = height(x, z) - 6;
    if (pillars.some(q => Math.hypot(q.top[0] - x, q.top[2] - z) < q.r + r + 10)) continue;
    pillars.push(pillar(scene, x, z, y0, 120 + rp() * 170, r, n + 100));
  }

  // keep-out zones for trees (plazas, road, parking, test pad, wind tunnel, village)
  const PX = -330, PZ = -90, PY = 5;           // test pad
  const TX = 300, TZ = -80, TY = 5;            // wind tunnel
  const ROADX = -275;
  const blocked = (x, z) => (Math.abs(x) > 180 && Math.abs(x) < 268 && Math.abs(z) < 28) || Math.abs(x - ROADX) < 9 ||
    (Math.abs(x + 312) < 30 && Math.abs(z - 50) < 24) || (Math.abs(x - PX) < 28 && Math.abs(z - PZ) < 24) ||
    (Math.abs(x - TX) < 34 && Math.abs(z - TZ) < 24) || (x < -400 && z > -90 && z < 230);
  const trees = [], rt = rng(7);
  for (let x = -760; x < 760; x += 7) for (let z = -760; z < 760; z += 7) {
    const jx = x + rt() * 6, jz = z + rt() * 6;
    if (blocked(jx, jz)) continue;
    const y = height(jx, jz), sl = Math.abs(height(jx + 2, jz) - height(jx - 2, jz)) + Math.abs(height(jx, jz + 2) - height(jx, jz - 2));
    if (sl > 2.2) continue;
    const inCanyon = Math.abs(jx) < rimHW(jz);
    if (rt() > (inCanyon ? 0.55 : 0.32)) continue;
    trees.push([jx, y, jz, 2.4 + rt() * 2.2]);
  }
  pillars.forEach((q, n) => { if (q.top[1] < 300) for (let k = 0; k < 5; k++) { const a = k * 1.3 + n, rr = q.r * 0.45 * ((k % 3) / 2); trees.push([q.top[0] + Math.cos(a) * rr, q.top[1] + q.r * 0.25, q.top[2] + Math.sin(a) * rr, 2.6 + (k % 2)]); } });
  forest(scene, trees);

  // village + road + parking on the west rim (context)
  const rv = rng(19);
  for (let x = -760; x < -420; x += 22) for (let z = -70; z < 220; z += 22) {
    if (rv() > 0.7) continue;
    const w = 9 + rv() * 8, d = 9 + rv() * 8, h = 6 + rv() * 14, y = height(x, z) - 2;
    kit.box(scene, [w, h + 2, d], rv() > 0.5 ? 0xf1ece2 : 0xe3d8c6, [x, y, z]);
    kit.box(scene, [w + 1, 1.2, d + 1], 0x8c5a45, [x, y + h + 2, z]);
  }
  kit.box(scene, [8, 2.2, 1600], 0x5b6066, [ROADX, 2.0, 0]);
  kit.box(scene, [44, 2.2, 32], 0x6a6f75, [-312, 2.0, 50]);
  for (let n = 0; n < 6; n++) { const b = bus(kit, scene, [0xf2f2ee, 0x4f8fd6, 0xe86a5c][n % 3]); b.position.set(-326 + (n % 3) * 12, 4.2, 38 + Math.floor(n / 3) * 14); }
  const roadCars = [];
  for (let n = 0; n < 10; n++) {
    const v = n < 4 ? null : kit.car(scene, [0, 4.2, 0], P.cars[n % P.cars.length], 0);
    const g = v || bus(kit, scene, [0xf2f2ee, 0x6cc3a0][n % 2]);
    roadCars.push({ g, z0: n * 160, v: (n % 2 ? 1 : -1) * (9 + (n % 3) * 2), lane: n % 2 ? 1.8 : -1.8 });
  }
  on(t => roadCars.forEach(c => { const z = -800 + (((c.z0 + c.v * t) % 1600) + 1600) % 1600; c.g.position.set(ROADX + c.lane, 4.2, z); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));

  // bridge-head plazas (west = visitor side)
  for (const s of [-1, 1]) {
    kit.box(scene, [40, 4, 46], 0xd9d4cb, [s * 210, 0, 0]);
    kit.box(scene, [40, 1.1, 0.3], 0xf4f4f0, [s * 210, DY, 23]); kit.box(scene, [40, 1.1, 0.3], 0xf4f4f0, [s * 210, DY, -23]);
    kit.box(scene, [0.3, 1.1, 18], 0xf4f4f0, [s * 190.2, DY, 13]); kit.box(scene, [0.3, 1.1, 18], 0xf4f4f0, [s * 190.2, DY, -13]);
  }
  kit.box(scene, [14, 7, 10], 0xf1ece2, [-222, DY, -14]);           // visitor centre kiosk
  kit.box(scene, [15, 0.8, 11], 0x8c5a45, [-222, DY + 7, -14]);
  // tourists at the rim (hook)
  const tourists = kit.crowd(scene, 34, [-199, -16, -191.8, 16], DY, 3);
  tourists.forEach((p, n) => { p.userData.x0 = p.position.x; p.userData.z0 = p.position.z; });

  // ---------------- the naive bridge: a chunky steel truss ----------------
  const truss = new THREE.Group(); scene.add(truss);
  const TC = 0x6b7178, trussParts = [];
  const tp = m => (trussParts.push(m), m);
  tp(kit.box(truss, [392, 1.0, 9], 0x9aa0a6, [0, DY - 1.0, 0]));
  for (const z of [-4.2, 4.2]) {
    tp(kit.box(truss, [392, 1.3, 1.3], TC, [0, DY - 0.2, z]));
    tp(kit.box(truss, [380, 1.3, 1.3], TC, [0, DY + 15, z]));
    for (let x = -192; x < 192; x += 12) {
      tp(kit.rod(truss, [x, DY + 0.5, z], [x + 12, DY + 15.5, z], 0.45, TC, { shadow: true }));
      tp(kit.rod(truss, [x + 12, DY + 0.5, z], [x + 12, DY + 15.5, z], 0.35, TC, { shadow: true }));
    }
  }
  for (let x = -186; x < 190; x += 12) tp(kit.rod(truss, [x, DY + 15.6, -4.2], [x + 12, DY + 15.6, 4.2], 0.3, TC));
  trussParts.forEach(m => (m.userData.s0 = m.scale.clone()));
  truss.visible = false;

  // ---------------- the real bridge: slim deck of glass panels ----------------
  const hR = x => 1.25 + 0.22 * Math.sin(x * 0.33);                      // waving handrail
  const whiteMat = kit.mat(0xf6f5f1, { unique: true });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcdeefa, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.26, depthWrite: false });
  const NSEG = 96, segs = [];
  const bridge = new THREE.Group(); scene.add(bridge);
  for (let i = 0; i < NSEG; i++) {
    const x = -XD + 2 + 4 * i, g = new THREE.Group(); g.position.set(x, DY, 0); bridge.add(g);
    const panels = [-1.5, 1.5].map(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(3.94, 0.1, 2.94), whiteMat); m.position.set(0, -0.05, z); m.receiveShadow = true; g.add(m); return m; });
    for (const z of [-3.2, 3.2]) kit.box(g, [4.02, 0.95, 0.45], 0xf6f5f1, [0, -0.7, z]);
    kit.box(g, [0.3, 0.3, 6.6], 0xe9e7e1, [-2, -0.75, 0]);
    for (const z of [-3.35, 3.35]) {
      kit.rod(g, [-2, 0.2, z], [-2, hR(x - 2), z], 0.05, 0xffffff);
      kit.rod(g, [-2, hR(x - 2), z], [2, hR(x + 2), z], 0.07, 0xffffff);
    }
    segs.push({ g, x, panels, flip: 0 });
  }
  bridge.visible = false;
  const segAt = x => segs[clamp(Math.round((x + XD - 2) / 4), 0, NSEG - 1)];

  // towers, main cables, hangers, backstays, wind cables anchored in the cliffs
  const cableMat = kit.mat(0x9aa1a8, { unique: true });
  const towers = new THREE.Group(); scene.add(towers);
  const TH = 30;
  for (const s of [-1, 1]) {
    for (const z of [-9, 9]) kit.box(towers, [1.8, TH, 1.8], 0xf6f5f1, [s * XT, DY - 2, z]);
    kit.box(towers, [1.8, 1.8, 20], 0xf6f5f1, [s * XT, DY + TH - 3, 0]);
    kit.box(towers, [1.8, 1.4, 20], 0xf6f5f1, [s * XT, DY + 8, 0]);
    for (const z of [-12, 12]) kit.box(towers, [6, 3, 6], 0xb9b4aa, [s * (XT + 45), 1, z]);
  }
  const cY = x => DY + 1.9 + (TH - 4 - 1.9) * (x / XT) ** 2, cZ = x => 3.45 + 5.55 * (x / XT) ** 2;
  const cables = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 54; k++) {
      const xa = -XT + (2 * XT) * k / 54, xb = -XT + (2 * XT) * (k + 1) / 54;
      const m = kit.rod(scene, [xa, cY(xa), s * cZ(xa)], [xb, cY(xb), s * cZ(xb)], 0.32, 0, { material: cableMat });
      m.scale.x = m.scale.z = 0.6;
      cables.push({ m, d: 1 - Math.abs((xa + xb) / 2) / XT, kind: 'main' });
    }
    for (let x = -XD + 6; x < XD - 4; x += 8) {
      if (cY(x) - DY < 1.9) continue;
      const m = kit.rod(scene, [x, DY + 0.3, s * 3.3], [x, cY(x), s * cZ(x)], 0.07, 0, { material: cableMat });
      cables.push({ m, d: 1.05 + 0.15 * (1 - Math.abs(x) / XT), kind: 'hanger' });
    }
    for (const sx of [-1, 1]) cables.push({ m: kit.rod(scene, [sx * (XT + 45), 4, s * 12], [sx * XT, DY + TH - 4, s * 9], 0.4, 0, { material: cableMat }), d: 0, kind: 'back' });
  }
  // earth-anchored wind cables: deck edge -> cliff wall far below, fanned out sideways
  const wallX = (y, z, sx) => { for (let ax = 30; ax < 260; ax += 2) if (height(sx * ax, z) >= y) return sx * ax; return sx * 200; };
  const windCables = [];
  for (const sx of [-1, 1]) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const xd = sx * (160 - 32 * k), y = DY - 45 - 22 * k, z = s * (30 + 22 * k), xw = wallX(y, z, sx) - sx * 1.5;
    const m = kit.rod(scene, [xd, DY - 0.8, s * 3.3], [xw, y, z], 0.18, 0, { material: cableMat });
    windCables.push(m); cables.push({ m, d: 1.2 + k * 0.05, kind: 'wind' });
    kit.box(scene, [3, 3, 3], 0x9a9086, [xw, y - 1.5, z], { unique: false });
  }
  cables.forEach(c => (c.m.visible = false)); towers.visible = false;

  // dimension lines + labels
  const red = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const dim300 = kit.rod(scene, [-40, DY, -60], [-40, FLOOR, -60], 0.9, 0, { material: red }); dim300.visible = false;
  const lbl300 = kit.label(scene, '300 m DEEP', [-40, -140, -60], 26);
  const dim430 = new THREE.Group(); scene.add(dim430);
  kit.rod(dim430, [-XT, DY + 40, 0], [XT, DY + 40, 0], 1.2, 0, { material: red });
  for (const s of [-1, 1]) kit.rod(dim430, [s * XT, DY + 30, 0], [s * XT, DY + 50, 0], 1.2, 0, { material: red });
  const lbl430 = kit.label(scene, '430 m', [0, DY + 66, 0], 44);
  dim430.visible = false;

  // ---------------- test pad (lab) on the west plateau ----------------
  kit.box(scene, [44, PY, 34], 0xcfc9bf, [PX, 0, PZ]);
  kit.box(scene, [0.6, 7, 0.6], 0xf2b632, [PX - 18, PY, PZ - 12]); kit.box(scene, [0.6, 7, 0.6], 0xf2b632, [PX + 18, PY, PZ - 12]);
  kit.box(scene, [36.6, 0.8, 0.6], 0xf2b632, [PX, PY + 7, PZ - 12]);
  const techs = kit.crowd(scene, 5, [PX - 14, PZ + 6, PX + 14, PZ + 13], PY, 21);
  const rig = new THREE.Group(); scene.add(rig); rig.position.set(PX, PY, PZ);
  for (const [dx, dz] of [[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]]) kit.box(rig, [0.35, 1.0, 0.35], 0x8e959c, [dx, 0, dz]);
  // lone (monolithic) sheet that shatters
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0xb4def0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.6 });
  const shards = [];
  for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.74), sheetMat); scene.add(m);
    const r = rng(a * 7 + b)(); shards.push({ m, x0: PX - 1.65 + a * 0.66, z0: PZ - 1.11 + b * 0.74, vx: (a - 2.5) * 0.9 + (r - 0.5), vz: (b - 1.5) * 1.1, vy: 1.5 + r * 2, rx: (r - 0.5) * 9, rz: (rng(b * 3 + a)() - 0.5) * 9 });
  }
  const warn = kit.label(scene, '!', [PX, PY + 3.6, PZ], 1.8, { color: '#ff4a2e', stroke: '#ffffff' });
  // laminate stack: glass / interlayer / glass / interlayer / glass
  const lam = new THREE.Group(); scene.add(lam); lam.position.set(PX, PY + 1.6, PZ);
  const lamGlass = new THREE.MeshStandardMaterial({ color: 0x9fd6ec, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.62 });
  const lamInter = new THREE.MeshStandardMaterial({ color: 0xf3cf5a, roughness: 0.4, transparent: true, opacity: 0.85, emissive: 0x6a5010, emissiveIntensity: 0.4 });
  const layers = [0.3, 0.12, 0.3, 0.12, 0.3].map((h, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4, h, 3), k % 2 ? lamInter : lamGlass); m.castShadow = true; lam.add(m); return { m, h }; });
  const lamCrack = new THREE.Group(); lam.add(lamCrack);
  const lbl16 = kit.label(scene, '3 × 16 mm GLASS', [PX, PY + 4.3, PZ], 1.0);
  // 20 SUVs on one panel
  const testPanel = kit.box(rig, [4, 0.16, 3], 0, [0, 1.0, 0], { material: lamGlass });
  const stackCars = [];
  for (let n = 0; n < 20; n++) stackCars.push(kit.car(scene, [PX, 0, PZ + (n % 2 ? 0.95 : -0.95)], [0xffffff, 0x3a4f6a, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 5], 0));
  const lbl40 = kit.label(scene, '40 t', [PX, PY + 29, PZ], 3.4);
  const lbl20 = kit.label(scene, '= 20 SUVs', [PX, PY + 22, PZ], 3.0);

  // ---------------- public test on the deck ----------------
  const CX = -150, crackSeg = segAt(CX);
  const crack = new THREE.Group(); crackSeg.g.add(crack); crack.position.set(0, 0.02, 1.5);
  const crackMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const mkCracks = (parent, sc, seed) => { const r = rng(seed); for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + r() * 0.4, L = (0.8 + r() * 0.9) * sc; const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 0.07), crackMat); m.position.set(Math.cos(a) * L / 2, 0, -Math.sin(a) * L / 2); m.rotation.y = a; parent.add(m); }
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rr = 0.55 * sc; const m = new THREE.Mesh(new THREE.BoxGeometry(0.6 * sc, 0.03, 0.06), crackMat); m.position.set(Math.cos(a) * rr, 0, -Math.sin(a) * rr); m.rotation.y = a + Math.PI / 2; parent.add(m); } };
  mkCracks(crack, 1.35, 5); mkCracks(lamCrack, 1, 9); lamCrack.position.y = 0.17;
  const standers = [[-0.7, 1.1], [0.6, 1.9], [0.1, 0.9]].map(([dx, dz]) => kit.person(scene, [CX + dx, DY, dz]));
  const press = [];
  const rpz = rng(44);
  for (let n = 0; n < 34; n++) { const side = n % 2 ? 1 : -1; press.push(kit.person(scene, [-214 + rpz() * 20, DY, side * (4 + rpz() * 12)])); }
  for (let n = 0; n < 8; n++) press.push(kit.person(scene, [-186 + (n >> 1) * 3.5, DY, (n % 2 ? 1 : -1) * 2.55]));
  const flashes = press.filter((p, n) => n % 3 === 0).map(p => { const f = kit.box(p, [0.28, 0.2, 0.2], 0xffffff, [0.3, 1.25, 0], { unique: true, emissive: 0xffffff, emissiveIntensity: 0 }); return f; });
  const lblPublic = kit.label(scene, 'PUBLIC TEST', [-200, DY + 9, 0], 3.2);
  // volunteers with sledgehammers
  const vols = [[-2.4, 1.6], [2.4, 1.4], [-1.6, -1.2], [1.7, -1.3]].map(([dx, dz], n) => {
    const p = kit.person(scene, [CX + dx, DY, dz]);
    p.rotation.y = Math.atan2(-(1.5 - dz), -dx);
    const piv = new THREE.Group(); piv.position.set(0, 1.35, 0); p.add(piv);
    kit.box(piv, [0.07, 1.15, 0.07], 0xa0764a, [0, 0, 0]);
    kit.box(piv, [0.45, 0.28, 0.28], 0x3a3f47, [0, 1.05, 0]);
    return { p, piv, dz, ph: n * 0.37 };
  });
  const counts = ['× 1', '× 50', '× 100', '× 154'].map(s => kit.label(scene, s, [CX, DY + 4.6, 1.5], 1.5));
  const suv = kit.car(scene, [0, DY, 0], 0x3a4f6a, 0);
  const suvPeople = []; for (let k = 0; k < 3; k++) suvPeople.push(kit.person(suv, [-0.9 + k * 0.7, 0.7, 0], 0.55));
  const lblSuv = kit.label(scene, '2 t SUV', [0, 0, 0], 0.9);

  // ---------------- wind ----------------
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, fog: false });
  const streaks = []; const rs = rng(77);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 9 + rs() * 10), streakMat); scene.add(m); streaks.push({ m, x: -70 + rs() * 140, y: DY - 10 + rs() * 24, z0: rs() * 200, v: 55 + rs() * 40 }); }
  // wind tunnel on the east plateau
  kit.box(scene, [70, TY, 40], 0xcfc9bf, [TX, 0, TZ]);
  const tun = new THREE.Group(); scene.add(tun); tun.position.set(TX, TY, TZ);
  kit.box(tun, [44, 0.4, 18], 0x9aa1a8, [0, 0, 0]);
  kit.box(tun, [44, 11, 0.5], 0x5d6b79, [0, 0, 9]);
  for (let x = -21; x <= 21; x += 7) { kit.box(tun, [0.6, 11, 0.6], 0x7d848b, [x, 0, -9]); kit.box(tun, [0.6, 0.6, 18.6], 0x7d848b, [x, 11, 0]); }
  kit.box(tun, [44, 0.3, 18.6], 0xdfe6ea, [0, 11.3, 0], { transparent: true, opacity: 0.35 });
  const fan = new THREE.Group(); fan.position.set(-22, 5.5, 0); tun.add(fan);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.5, 8, 24), kit.mat(0x3f4347)); ring.rotation.y = Math.PI / 2; fan.add(ring);
  const rotor = new THREE.Group(); fan.add(rotor);
  for (let k = 0; k < 5; k++) { const b = kit.box(rotor, [0.2, 4.4, 1.1], 0x5a6067, [0, 0, 0]); b.geometry.translate(0, 0, 0); b.position.set(0, 0, 0); b.rotation.x = k / 5 * Math.PI * 2; b.geometry = b.geometry.clone().translate(0, 2.2, 0); }
  const model = new THREE.Group(); model.position.set(4, 3.6, 0); tun.add(model);
  kit.box(model, [1.6, 0.18, 14], 0xf6f5f1, [0, 0, 0], { center: true });
  kit.box(model, [1.3, 0.05, 13.6], 0, [0, 0.1, 0], { center: true, material: glassMat });
  for (const z of [-7.4, 7.4]) for (const x of [-1.2, 1.2]) kit.box(model, [0.18, 3.6, 0.18], 0xf6f5f1, [x, -2.8, z]);
  for (const x of [-0.85, 0.85]) for (let k = 0; k < 10; k++) { const za = -7.4 + 14.8 * k / 10, zb = -7.4 + 14.8 * (k + 1) / 10, f = z => 0.25 + 0.55 * (z / 7.4) ** 2; kit.rod(model, [x, f(za), za], [x, f(zb), zb], 0.04, 0x4a4f55); }
  kit.box(tun, [0.8, 3.4, 0.8], 0x8e959c, [4, 0, -7.6]); kit.box(tun, [0.8, 3.4, 0.8], 0x8e959c, [4, 0, 7.6]);
  const tStreaks = []; const rts = rng(88);
  for (let n = 0; n < 34; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3 + rts() * 3, 0.1, 0.1), streakMat); tun.add(m); tStreaks.push({ m, y: 1 + rts() * 9, z: -8 + rts() * 16, x0: rts() * 44, v: 26 + rts() * 18 }); }
  const lblMonths = kit.label(scene, '6 MONTHS', [TX + 3.5, TY + 7.6, TZ], 1.2);
  const lbl200 = kit.label(scene, 'OVER 200 km/h', [TX + 3.5, TY + 5.2, TZ], 1.2);
  const tunTechs = kit.crowd(scene, 4, [TX - 14, TZ - 16, TX + 14, TZ - 12], TY, 12);
  // tall glass handrails that get rejected
  const rails = [];
  for (const s of [-1, 1]) for (let x = -46; x <= 90; x += 4) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.9, 0.1), lamGlass); scene.add(m); kit.box(m, [3.9, 0.12, 0.14], 0xffffff, [0, 0.9, 0]);
    rails.push({ m, x, s, r: rng(x * 3 + s + 400)() });
  }

  // tuned mass dampers under the deck + marching crowd
  const dampMat = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0 });
  const dampers = [-120, -72, -24, 24, 72, 120].map(x => { const sg = segAt(x); const m = kit.box(sg.g, [2.2, 1.3, 2.2], 0, [0, -2.6, 0], { material: dampMat }); kit.rod(sg.g, [0, -1.3, 0], [0, -0.8, 0], 0.12, 0x5a6067); return m; });
  const walkers = [];
  const rw = rng(55);
  for (let n = 0; n < 76; n++) { const lane = n % 2 ? 1.6 + rw() * 1.0 : -(1.0 + rw() * 1.6); walkers.push({ p: kit.person(scene, [0, DY, lane]), x0: -90 + rw() * 180, v: 1.1 + rw() * 0.5, z: lane, ph: rw() * 6 }); }
  const lbl800 = kit.label(scene, '800 PEOPLE', [20, DY + 4.5, 0], 3.0);

  // Gus + finale
  const gus = kit.pigeon(scene, 0.7);
  const GX = 40, GZ = 0.5;
  const nope = kit.bubble(scene, 'Nope.', [GX + 0.25, DY + 1.25, GZ], 0.55);
  const downers = [[7.5, -1.6], [12.5, 1.9], [4.5, 2.2], [13, -2.2]].map(([x, z]) => kit.person(scene, [x, DY, z]));
  const lblDown = kit.label(scene, '300 m BELOW', [0, 0, 0], 16);
  const lblClear = kit.label(scene, 'ULTRA-CLEAR GLASS', [0, 0, 0], 14);
  const title = kit.label(scene, 'ZHANGJIAJIE', [0, DY + 96, 0], 50);
  const sub = kit.label(scene, 'GRAND CANYON GLASS BRIDGE', [0, DY + 40, 0], 20);
  const G2X = 12, G2Z = -3.35;
  const next = kit.bubble(scene, 'Next?', [G2X + 0.3, DY + hR(G2X) + 1.0, G2Z], 0.55);

  const allLabels = [lbl300, lbl430, warn, lbl16, lbl40, lbl20, lblPublic, ...counts, lblSuv, lblMonths, lbl200, lbl800, nope, lblDown, lblClear, title, sub, next];
  allLabels.forEach(l => (l.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; if (v) pop(o, t, a); };
  const sunTarget = new THREE.Vector3();
  const tWord = (re, after, dflt) => at(re, after) ?? dflt;
  const t300 = tWord(/^300/, 0, 2.2), t430 = tWord(/^430/, T0(4), T0(4) + 3), t16 = tWord(/^16/, T0(8), T0(8) + 1.5);
  const t154 = tWord(/^154/, T0(11), T0(11) + 2), t40 = tWord(/^40/, T0(12), T0(12) + 1.5), t20 = tWord(/^20/, T0(12), T0(12) + 3);
  const t6 = tWord(/^six/i, T0(14), T0(14) + 3.5), t200 = tWord(/^200/, T0(14), T0(14) + 5), t800 = tWord(/^800/, T0(17), T0(17) + 2.2);
  const tSuv = T0(11) + D(11) * 0.55;

  // ---------------- timeline ----------------
  on(t => {
    const inPad = t >= T0(6) && t < T0(9) || (t >= T0(12) && t < T0(13));
    const inTun = t >= T0(14) && t < T0(15);
    sunTarget.set(inPad ? PX : inTun ? TX : t < T0(1) ? -120 : 0, 0, inPad ? PZ : inTun ? TZ : 0);
    sun.target.position.copy(sunTarget);
    const gk = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gk);
    sun.position.set(sunTarget.x + 120 + 120 * gk, 200 - 140 * gk, sunTarget.z + 140);

    // S0 hook: tourists mill about and point; 300 m dimension drops
    tourists.forEach((p, n) => { p.visible = t < T0(4); p.position.x = p.userData.x0 + Math.sin(t * 0.8 + n) * 0.6; p.position.y = DY + Math.abs(Math.sin(t * 6 + n)) * 0.08; });
    const dk = prog(t, Math.max(0.6, t300 - 0.8), 1.0, ease.out);
    dim300.visible = t < T0(1) && dk > 0.01; dim300.scale.y = Math.max(0.01, (DY - FLOOR) * dk);
    show(lbl300, t, t300 + 0.1, T0(1));

    // S1 truss drops in; S3 it dissolves
    truss.visible = t >= T0(1) && t < T0(4);
    truss.position.y = 160 * (1 - prog(t, T0(1) + 0.25, 0.85, ease.in));
    const dis = t >= T0(3) ? prog(t, T0(3) + 0.3, 1.6) : 0;
    trussParts.forEach((m, n) => { const k = clamp(dis * 1.6 - (Math.abs(m.position.x) / 200) * 0.6); m.scale.copy(m.userData.s0).multiplyScalar(Math.max(0.001, 1 - k)); m.visible = k < 0.99; });

    // S3 slim white deck grows from both cliffs to the middle
    bridge.visible = t >= T0(3);
    const grow = prog(t, T0(3) + 0.5, 2.4, ease.out);
    segs.forEach((sg, i) => {
      const k = clamp((grow - (1 - Math.abs(sg.x) / XD) * 0.85) / 0.15);
      sg.g.scale.set(1, Math.max(0.001, k), Math.max(0.001, k));
      sg.g.visible = k > 0.001;
      // S5 panels flip to glass, from the west end
      const tf = T0(5) + 0.1 + (i / NSEG) * 1.3, f = prog(t, tf, 0.35);
      sg.panels.forEach(p => { p.rotation.x = f * Math.PI; p.material = f > 0.5 ? glassMat : whiteMat; });
      // bounce (S17 crowd) and sway (S13–S15 wind)
      const shape = Math.sin(Math.PI * (sg.x + XD) / (2 * XD));
      const bA = t >= T0(17) && t < T0(18) ? 0.32 * (1 - 0.88 * prog(t, t800 + 0.9, 1.2)) * prog(t, T0(17), 0.5) : 0;
      const sA = t >= T0(13) && t < T0(16) ? 0.7 * prog(t, T0(13), 0.3) * (t >= T0(14) ? 0.5 : 1) : 0;
      sg.g.position.y = DY + bA * shape * Math.sin(t * 2 * Math.PI * 1.7);
      sg.g.position.z = sA * shape * Math.sin(t * 2.6 + sg.x * 0.004);
      sg.g.rotation.x = sA * shape * 0.012 * Math.sin(t * 3.1);
    });

    // S4 towers + cables + 430 m
    towers.visible = t >= T0(4);
    towers.scale.y = Math.max(0.001, prog(t, T0(4) + 0.1, 0.9, ease.back));
    const ck = prog(t, T0(4) + 0.6, 2.2, ease.linear);
    cables.forEach(c => { c.m.visible = t >= T0(4) && ck * 1.3 >= c.d; });
    dim430.visible = t >= t430 - 0.2 && t < T0(5); dim430.scale.x = Math.max(0.01, prog(t, t430 - 0.2, 0.5, ease.out));
    show(lbl430, t, t430, T0(5));

    // S6 lone sheet shatters
    const tb = T0(6) + 0.85;
    shards.forEach(s => {
      s.m.visible = t >= T0(6) - 0.2 && t < T0(8);
      const dt = Math.max(0, t - tb);
      const y = PY + 1.06 + s.vy * dt - 4.9 * dt * dt;
      s.m.position.set(s.x0 + s.vx * dt, Math.max(PY + 0.05, y), s.z0 + s.vz * dt);
      const land = y <= PY + 0.05;
      s.m.rotation.set(land ? 0 : s.rx * dt, 0, land ? 0 : s.rz * dt);
    });
    show(warn, t, tb + 0.05, T0(8));
    // S8 laminate assembles
    lam.visible = t >= T0(8) && t < T0(9);
    const gap = lerp(1.25, 0, prog(t, T0(8) + 0.6, 2.6, ease.inOut));
    let yy = 0; layers.forEach((L, k) => { L.m.position.y = yy + L.h / 2 + k * gap; yy += L.h; });
    lam.rotation.y = (t - T0(8)) * 0.35;
    lamCrack.visible = false;
    show(lbl16, t, t16, T0(9));
    rig.visible = t >= T0(6) - 0.2 && t < T0(13);
    testPanel.visible = t >= T0(12);

    // S9 cracked top sheet, people standing; S10 press
    crack.visible = t >= T0(9) + 0.3 && t < T0(13);
    if (crack.visible) crack.scale.setScalar(Math.max(0.01, prog(t, T0(9) + 0.3, 0.25, ease.out)));
    standers.forEach((p, n) => { p.visible = t >= T0(9) + 0.9 + n * 0.35 && t < T0(11); if (p.visible) pop(p, t, T0(9) + 0.9 + n * 0.35, 0.3); });
    press.forEach((p, n) => { const ta = T0(10) + 0.05 * (n % 20); p.visible = t >= ta && t < T0(13); if (p.visible) { pop(p, t, ta, 0.3); p.position.y = DY + Math.abs(Math.sin(t * 7 + n)) * 0.07; } });
    flashes.forEach((f, n) => (f.material.emissiveIntensity = Math.sin(t * 13 + n * 2.1) > 0.85 ? 4 : 0));
    show(lblPublic, t, T0(10) + 0.4, T0(11));

    // S11 sledgehammers, counter, SUV
    vols.forEach(v => {
      v.p.visible = t >= T0(11) && t < T0(12);
      const swing = t < tSuv ? Math.sin((t - T0(11)) * 7 + v.ph * 6) : -1;
      v.piv.rotation.z = t < tSuv ? lerp(0.5, -1.9, 0.5 + 0.5 * swing) : 0.2;
      v.piv.visible = t < tSuv + 0.2;
      const away = prog(t, tSuv - 0.6, 0.5);
      v.p.position.z = lerp(v.dz, v.dz > 0 ? 2.6 : -2.6, away);
    });
    const cT = [T0(11) + 0.35, T0(11) + 1.0, T0(11) + 1.6, Math.max(T0(11) + 2.2, t154)];
    counts.forEach((l, k) => show(l, t, cT[k], k < 3 ? cT[k + 1] : tSuv - 0.2));
    const su = prog(t, tSuv, T1(11) + 0.6 - tSuv, ease.linear);
    suv.visible = t >= tSuv - 0.3 && t < T0(12);
    suv.position.set(lerp(-196, -118, su), DY + 0.02 + (Math.abs(suv.position.x - CX) < 2.2 ? 0.03 : 0), 0);
    show(lblSuv, t, tSuv + 0.3, T0(12)); lblSuv.position.set(suv.position.x, DY + 3.0, 0);

    // S12 twenty SUVs on one panel
    stackCars.forEach((c, n) => {
      const ta = T0(12) + 0.3 + n * 0.12, lay = Math.floor(n / 2);
      c.visible = t >= ta && t < T0(13);
      c.position.y = PY + 1.08 + lay * 1.75 + 26 * (1 - prog(t, ta, 0.32, ease.in));
    });
    testPanel.position.y = 1.0 - 0.06 * prog(t, T0(12) + 0.3, 2.6);
    show(lbl40, t, t40, T0(13)); show(lbl20, t, Math.max(t40 + 0.6, t20), T0(13));

    // S13–S15 wind streaks over the real bridge; S14 tunnel
    const windOn = t >= T0(13) && t < T0(16) && !inTun;
    streaks.forEach(s => { s.m.visible = windOn; s.m.position.set(s.x, s.y, -100 + ((s.z0 + s.v * t) % 200)); });
    rotor.rotation.x = t * 14;
    tStreaks.forEach(s => { s.m.visible = inTun; s.m.position.set(-21 + ((s.x0 + s.v * t) % 44), s.y, s.z); });
    const fl = prog(t, T0(14) + 0.3, 0.4) * (1 - 0.8 * prog(t, t200 + 0.6, 1.4));
    model.rotation.z = 0.14 * fl * Math.sin(t * 8.5); model.position.x = 4 + 0.25 * fl * Math.sin(t * 5.2);
    show(lblMonths, t, t6, T0(15)); show(lbl200, t, t200, T0(15));
    tunTechs.forEach((p, n) => (p.position.y = TY + Math.abs(Math.sin(t * 5 + n)) * 0.06));
    // S15 glass handrails appear, then blow away
    rails.forEach(r => {
      const ta = T0(15) + 0.1 + (r.x + 46) / 136 * 0.5, tbw = T0(15) + 1.4 + (r.x + 46) / 136 * 1.1 + r.r * 0.3;
      r.m.visible = t >= ta && t < T0(16);
      if (!r.m.visible) return;
      const sg = segAt(r.x), dt = Math.max(0, t - tbw);
      r.m.position.set(r.x, sg.g.position.y + 1.0 + 3 * dt - 3.5 * dt * dt, r.s * 3.45 + sg.g.position.z + 10 * dt + 8 * dt * dt);
      r.m.rotation.set(-dt * (2 + r.r * 2), dt * r.r, dt * 1.2 * (r.r - 0.5));
      kit.popScale(r.m, prog(t, ta, 0.3, ease.back));
    });

    // S16–S19 crowd marches; dampers kick in
    walkers.forEach((w, n) => {
      const vis = t >= T0(16) && t < T0(20);
      w.p.visible = vis; if (!vis) return;
      const x = -95 + (((w.x0 + 95) + w.v * (t - T0(16))) % 190);
      const sg = segAt(x);
      const nearGus = t >= T0(18) && t < T0(19) && Math.abs(x - GX) < 3 && Math.abs(w.z - GZ) < 1.2;
      w.p.position.set(x, sg.g.position.y + Math.abs(Math.sin(t * 7 + w.ph)) * 0.09, w.z + sg.g.position.z);
      w.p.visible = !nearGus && !(t >= T0(18) && t < T0(19) && Math.abs(x - GX) < 7 && w.z > 0);
    });
    dampMat.emissiveIntensity = t >= T0(17) ? 1.6 * prog(t, t800 + 0.5, 0.4) * (0.6 + 0.4 * Math.sin(t * 9)) : 0;
    dampers.forEach((m, n) => (m.position.x = t >= T0(17) ? 0.5 * Math.sin(t * 6 + n) * prog(t, t800 + 0.5, 0.4) : 0));
    show(lbl800, t, t800, T0(18));

    // Gus: S18 lands on the glass and freezes; S20–S21 perched on the handrail
    let gOn = false;
    if (t >= T0(18) - 0.1 && t < T0(19)) {
      gOn = true; const k = prog(t, T0(18) - 0.1, 0.9, ease.out), sg = segAt(GX);
      gus.position.set(GX + lerp(-6, 0, k), sg.g.position.y + lerp(5, 0, k), GZ + sg.g.position.z + lerp(4, 0, k));
      gus.rotation.set(0, -0.35, k > 0.98 ? 0.05 * Math.sin(t * 46) - 0.25 : 0);
      gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) + 1.2) {
      gOn = true; const k = prog(t, T0(20) + 1.2, 1.4, ease.out);
      gus.position.set(G2X + lerp(-14, 0, k), DY + hR(G2X) + 0.07 + lerp(10, 0, k), G2Z + lerp(-10, 0, k));
      gus.rotation.set(0, 2.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    show(nope, t, T0(18) + 1.7, T0(19));
    downers.forEach(p => (p.visible = t >= T0(19) && t < T0(20)));

    // S19 look straight down through the glass
    if (t >= T0(19) && t < T0(20)) {
      const u = clamp((t - T0(19)) / D(19)), a = 0.5 + 1.3 * u, cx = 6 + 4 * u;
      const ax = cx + 42 * Math.cos(a), az = 42 * Math.sin(a), k = 0.45;
      lblDown.position.set(lerp(cx, ax, k), lerp(DY + 1.7, FLOOR, k), lerp(0.6, az, k));
      lblClear.position.copy(lblDown.position);
    }
    show(lblClear, t, T0(19) + 0.9, T0(19) + 3.0);
    show(lblDown, t, T0(19) + 3.2, T0(20));
    show(title, t, T0(20) + 0.5, T0(21)); show(sub, t, T0(20) + 1.0, T0(21));
    show(next, t, T0(21) + 0.4, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const L = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  // S0 hook: from behind the tourists, out over the rim and down the cliff
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), k2 = ease.inOut(u);
    const kx = 1 - (1 - u) * (1 - u);
    const pos = [lerp(-201, -140, kx), DY + 3.2 - 78 * Math.pow(k2, 1.6), lerp(7, 34, kx)];
    const look = L([-120, DY - 40, -6], [-30, -170, -55], k2);
    return { pos, look };
  });
  dir.add({ t0: T0(1), from: { pos: [-235, 110, 430], look: [0, DY + 5, 0] }, to: { pos: [-60, DY + 20, 92], look: [-20, DY + 8, 0] }, drift: 0.12 });
  dir.add({ t0: T0(3), orbit: { center: [0, DY, 0], radius: 170, radius2: 80, height: 48, height2: 14, a0: 0.55, a1: -0.45, lookY: 0 }, push: 0, drift: 0 });
  dir.add({ t0: T0(4), from: { pos: [-150, 55, -470], look: [0, DY + 22, 0] }, to: { pos: [60, 80, -420], look: [0, DY + 22, 0] }, push: 0.1 });
  dir.add({ t0: T0(5), from: { pos: [-178, DY + 3.4, 2.4], look: [-130, DY - 2, 0] }, to: { pos: [-158, DY + 2.6, -1.4], look: [-100, DY - 3, 0] }, push: 0, drift: 0.05 });
  dir.add({ t0: T0(6), orbit: { center: [PX, PY + 1.4, PZ], radius: 8.5, radius2: 6.2, height: 3.8, height2: 2.4, a0: 0.15, a1: 1.65, lookY: 0 }, push: 0, drift: 0 });
  dir.add({ t0: T0(9), from: { pos: [-137, DY + 5.5, 9.5], look: [-151, DY + 0.4, 1.2] }, to: { pos: [-141, DY + 4.2, 7.8], look: [-163, DY + 1, 0.5] }, drift: 0.1 });
  dir.follow(T0(11), (t, u) => {
    const lx = lerp(-150.5, suv.position.x + 1, prog(t, tSuv - 0.2, 0.7));
    return { pos: [lx - 5 + 3 * u, DY + 5.2 - 1.0 * u, 9.5 - 1.5 * u], look: [lx, DY + 0.8, 0.6] };
  });
  dir.add({ t0: T0(12), from: { pos: [PX + 27, PY + 5, PZ + 25], look: [PX, PY + 6, PZ] }, to: { pos: [PX + 21, PY + 15, PZ + 20], look: [PX, PY + 17, PZ] }, push: 0.05 });
  dir.add({ t0: T0(13), from: { pos: [26, DY + 7, -28], look: [0, DY + 1, 0] }, to: { pos: [9, DY + 4, -17], look: [0, DY + 1, 0] }, push: 0 });
  dir.add({ t0: T0(14), from: { pos: [TX + 17, TY + 8.6, TZ - 7.6], look: [TX + 3, TY + 4.2, TZ + 1] }, to: { pos: [TX + 11.5, TY + 7.4, TZ - 6.8], look: [TX + 3.5, TY + 4.2, TZ + 0.5] }, drift: 0.25 });
  dir.add({ t0: T0(15), from: { pos: [-44, DY + 3.4, -0.6], look: [10, DY + 1.0, 0] }, to: { pos: [-22, DY + 3.0, -0.4], look: [30, DY + 1.0, 0.5] }, push: 0, drift: 0.05 });
  dir.add({ t0: T0(16), from: { pos: [-60, DY - 13, -15], look: [-22, DY - 1, 0] }, to: { pos: [4, DY - 6.5, -11], look: [26, DY + 0.5, 0] }, push: 0, drift: 0.06 });
  dir.add({ t0: T0(18), from: { pos: [GX + 3.4, DY + 1.35, GZ + 2.8], look: [GX + 0.1, DY + 0.5, GZ] }, to: { pos: [GX + 1.9, DY + 0.95, GZ + 1.9], look: [GX + 0.1, DY + 0.55, GZ] }, push: 0, drift: 0.35 });
  dir.follow(T0(19), (t, u) => {
    const a = 0.5 + 1.3 * u, cx = 6 + 4 * u;
    return { pos: [cx, DY + 1.7, 0.6], look: [cx + 42 * Math.cos(a), FLOOR, 42 * Math.sin(a)] };
  });
  dir.add({ t0: T0(20), from: { pos: [-150, 60, -330], look: [0, DY + 44, 0] }, to: { pos: [-80, 40, -235], look: [0, DY + 40, 0] }, push: 0, drift: 0.15 });
  dir.add({ t0: T0(21), orbit: { center: [G2X, DY + hR(G2X) + 0.4, G2Z], radius: 4.6, radius2: 3.4, height: 1.3, height2: 0.8, a0: -2.2, a1: -1.2, lookY: 0.2 }, push: 0, drift: 0 });

  dir.punch([T0(2), T0(7), T0(13), T0(16), t300, t430, t16, t154, t40, t200, t800, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t300 + 0.1, t430, t16, T0(10) + 0.4, t40, t6, t200, t800, T0(18) + 1.7, T0(20) + 0.5, T0(21) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.1, type: 'thud' }, { t: T0(6) + 0.85, type: 'thud' }, { t: t154, type: 'ding' }, { t: T0(12) + 2.7, type: 'thud' }, { t: T0(17) + 2.0, type: 'ding' });

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: warn when a close shot is blocked by terrain/pillars
  scene.updateMatrixWorld(true);
  const occ = [ground, ...pillars.map(q => q.mesh)];
  const checks = [[[-158, DY + 2.6, -1.4], [-100, DY - 3, 0]], [[GX + 1.9, DY + 0.95, GZ + 1.9], [GX, DY + 0.5, GZ]], [[-60, DY - 13, -15], [-22, DY - 1, 0]], [[TX + 7, TY + 6, TZ - 22], [TX + 3, TY + 6.5, TZ]], [[-175, 75, -370], [0, DY + 36, 0]], [[-235, 110, 430], [0, DY + 5, 0]], [[-170, 70, -540], [0, DY + 22, 0]]];
  checks.forEach(([a, b], n) => { if (!kit.isClear(occ, a, b, 1)) console.error('blocked shot check', n); });
  console.error(`glass bridge: ${trees.length} trees, ${pillars.length} pillars, ${cables.length} cables`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
