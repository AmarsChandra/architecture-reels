// Slauerhoff Bridge (Leeuwarden) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { QY, HW, DH, PY, PZ, AX, PYX, CWX, OPEN, withFollow, bandGuard, hud, setRod, dutchHouse, sailboat, cruiser, bike, simTraffic, camAudit } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, i, d = 0) => { const lo = i != null ? T0(i) - 0.05 : -1, hi = i != null ? T1(i) + 0.05 : 1e9; const w = W.find(w => w.s >= lo && w.s <= hi && re.test(w.w)); return w ? w.s : (i != null ? T0(i) + d : null); };

  // ---------------- timeline constants ----------------
  const DECK_IN = T0(7) + 1.6;                     // deck appears
  // deck open fraction (0 closed .. 1 = 55 deg)
  const openK = t => {
    if (t < T0(10)) return 0;
    if (t < T0(11)) return prog(t, T0(10) + 0.2, 2.8, ease.inOut);
    if (t < T0(12)) return 1 - prog(t, T0(11) + 2.75, 0.95, ease.in);
    if (t < T0(13)) return 0.65 * prog(t, T0(12) + 0.75, 3.3, ease.inOut);
    if (t < T0(14)) { const k = prog(t, T0(13) + 0.3, 1.8, ease.out); return 0.65 - 0.3 * k + 0.035 * Math.sin((t - T0(13)) * 26) * (1 - k * 0.6); }
    if (t < T0(16)) return 0.35 + 0.55 * prog(t, T0(15) + 1.3, 3.4, ease.inOut);
    if (t < T0(17)) return 0.9 - 0.65 * prog(t, T0(16) + 0.4, 1.7, ease.inOut) + 0.35 * prog(t, T0(16) + 2.3, 1.5, ease.inOut);
    if (t < T0(18)) return 0.6 * (1 - prog(t, T0(17), 0.8, ease.in));
    if (t < T0(19)) return prog(t, T0(18) + 1.2, 1.7, ease.inOut) * (1 - prog(t, T0(18) + 4.8, 1.3, ease.in));
    if (t < T0(20)) return 0;
    return 0.9 * prog(t, T0(20) + 0.4, 2.6, ease.inOut) - 0.08 * prog(t, T0(21), 2.0, ease.inOut);
  };
  // windows when the deck is down and cars may cross (lookahead: a car only passes if the deck stays down 3.2 s)
  const closedWin = [[DECK_IN + 0.6, T0(10) + 0.2], [T0(17) + 0.9, T0(18) + 1.2], [T0(19) - 0.2, T0(20) + 0.4]];
  const passAllowed = t => closedWin.some(([a, b]) => t >= a && t + 3.2 <= b);
  const barrierDown = t => !closedWin.some(([a, b]) => t >= a - 0.3 && t + 2.6 <= b);
  // naive flap angle (S1-S4), radians
  const flapA = t => {
    const up = 72 * Math.PI / 180;
    if (t < T0(1) + 1.9) return 0;
    if (t < T0(3)) return up * prog(t, T0(1) + 1.9, 1.9, ease.inOut);
    if (t < T0(4)) return up * (1 - 0.55 * prog(t, T0(3) + 0.7, 1.5, ease.inOut) + 0.55 * prog(t, T0(3) + 2.6, 1.7, ease.inOut));
    return up + 0.02 * Math.sin(t * 3);
  };

  // ---------------- world: canal along X, road along Z ----------------
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2 * HW + 0.6), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const pave = 0xd3cab8, brick = 0x9a5a45, soil = 0x7a5b3e;
  const landBox = (x0, x1, z0, z1, c = pave, y0 = -5, y1 = QY, opts = {}) => kit.box(scene, [x1 - x0, y1 - y0, z1 - z0], c, [(x0 + x1) / 2, y0, (z0 + z1) / 2], opts);
  const RX = 7.6;
  // north bank
  landBox(-600, -RX, HW, 600); landBox(RX, 600, HW, 600); landBox(-RX, RX, 18, 600);
  const xrayN = kit.mat(brick, { unique: true, transparent: true, opacity: 1 });
  const nFront = landBox(-RX, RX, HW, DH, 0, -5, QY - 0.5, { material: xrayN });
  landBox(-RX + 0.01, RX - 0.01, DH, 18, soil, -5, QY - 0.5);
  const nLidMat = kit.mat(0x4d5157, { unique: true, transparent: true, opacity: 1 });
  const nLid = landBox(-RX, RX, DH, 18, 0, QY - 0.5, QY, { material: nLidMat });
  const strata = []; for (let k = 0; k < 4; k++) strata.push(kit.box(scene, [15.1, 0.35, 0.05], [0x5e4530, 0x9a7a52, 0x6b4f35, 0x8a6a48][k], [0, -4.4 + k * 1.5, DH - 0.03]));
  // south bank with the naive bascule pit
  landBox(-600, -RX, -600, -HW); landBox(30, 600, -600, -HW); landBox(RX, 30, -600, -16); landBox(-RX, RX, -600, -13.5);
  const xrayE = kit.mat(pave, { unique: true, transparent: true, opacity: 1 });
  const sCut = landBox(RX, 30, -16, -HW, 0, -5, QY, { material: xrayE });
  const xrayS = kit.mat(brick, { unique: true, transparent: true, opacity: 1 });
  const sFront = landBox(-RX, RX, -6.7, -HW, 0, -5, QY - 0.5, { material: xrayS });
  const sLidMat = kit.mat(0x4d5157, { unique: true, transparent: true, opacity: 1 });
  const sLid = landBox(-RX, RX, -13.5, -8.5, 0, QY - 0.5, QY, { material: sLidMat });
  const pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [15.2, 0.5, 6.8], 0x6f757b, [0, -5, -10.1]);
  const pitSide = [-1, 1].map(s => kit.box(pit, [0.3, 7, 6.8], 0x8a9096, [s * 7.45, -5, -10.1]));
  kit.box(pit, [15.2, 7, 0.3], 0x8a9096, [0, -5, -13.35]);
  const pitWater = kit.box(pit, [14.6, 0.08, 6.6], 0x3f7f9c, [0, -4.3, -10.1], { roughness: 0.2 });
  const sFill = landBox(-RX, RX, -13.5, -6.7, soil, -5, QY - 0.5); sFill.visible = false;
  const sLedge = landBox(-RX, RX, -DH, -6.7, brick, -5, QY - 0.5); sLedge.visible = false;
  // quay brick facings + copings
  const secFacing = [];
  for (const s of [-1, 1]) for (const [x0, x1] of (s < 0 ? [[-600, -RX], [RX, 30], [30, 600]] : [[-600, -RX], [RX, 600]])) {
    const a = kit.box(scene, [x1 - x0, QY + 1, 0.3], brick, [(x0 + x1) / 2, -1, s * (HW + 0.1)]);
    const b = kit.box(scene, [x1 - x0, 0.15, 0.6], 0xefe9dc, [(x0 + x1) / 2, QY, s * (HW + 0.2)]);
    if (s < 0 && x0 === RX) secFacing.push(a, b);
  }
  // roads on land (asphalt, bike lanes, kerbs, centre dashes)
  const roadStrip = (z0, z1) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [15, 0.05, z1 - z0], 0x4d5157, [0, QY, (z0 + z1) / 2]);
    for (const s of [-1, 1]) {
      kit.box(g, [2.0, 0.06, z1 - z0], 0xb5544a, [s * 5.6, QY, (z0 + z1) / 2]);
      kit.box(g, [0.9, 0.17, z1 - z0], 0xc9c4bb, [s * 7.05, QY, (z0 + z1) / 2]);
    }
    for (let z = z0 + 2; z < z1 - 2; z += 6) kit.box(g, [0.25, 0.06, 3], 0xf4f1ea, [0, QY + 0.005, z]);
    return g;
  };
  roadStrip(18, 170); roadStrip(-170, -13.5);
  const nRoad2 = roadStrip(DH, 18), sRoad2 = roadStrip(-13.5, -DH);
  // sidewalks along the quays + trees + lamps
  for (const s of [-1, 1]) for (let x = -190; x <= 190; x += 9) {
    if (Math.abs(x) < 15 || (s < 0 && x > 8 && x < 45)) continue;
    kit.tree(scene, [x + 2, QY, s * 11.2], 0.95 + ((x * 7) & 3) * 0.08);
  }
  for (const s of [-1, 1]) for (let z = 16; z < 160; z += 15) {
    kit.rod(scene, [s * 8.3, QY, z], [s * 8.3, QY + 5, z], 0.08, 0x3a3f47); kit.box(scene, [0.9, 0.25, 0.4], 0xfff1c9, [s * 7.9, QY + 5, z]);
    kit.rod(scene, [s * 8.3, QY, -z], [s * 8.3, QY + 5, -z], 0.08, 0x3a3f47); kit.box(scene, [0.9, 0.25, 0.4], 0xfff1c9, [s * 7.9, QY + 5, -z]);
    kit.tree(scene, [s * 11, QY, z + 7], 1.0); kit.tree(scene, [s * 11, QY, -z - 7], 1.0);
  }
  // canal houses (gables facing the water) + town filler
  const rH = rng(21);
  for (const s of [-1, 1]) {
    let x = -200;
    while (x < 200) {
      const w = 5 + Math.floor(rH() * 3) * 1.2, h = 7 + rH() * 6, d = 9 + rH() * 3;
      if (Math.abs(x + w / 2) > 17) dutchHouse(kit, scene, [x + w / 2, s * (24 + d / 2)], [w, h, d], -s, Math.floor(rH() * 100));
      x += w + 0.15;
    }
  }
  for (const s of [-1, 1]) {
    kit.city(scene, s > 0 ? [-420, 48, -16, 420] : [-420, -420, -16, -48], { seed: 30 + s, minH: 7, maxH: 26, cell: 16, fill: 0.85 }).position.y = QY;
    kit.city(scene, s > 0 ? [16, 48, 420, 420] : [16, -420, 420, -48], { seed: 40 + s, minH: 7, maxH: 26, cell: 16, fill: 0.85 }).position.y = QY;
  }
  // a brick church tower in town (context)
  const tower = new THREE.Group(); tower.position.set(-70, QY, -95); scene.add(tower);
  kit.box(tower, [8, 30, 8], 0x8e4a3a, [0, 0, 0]); kit.box(tower, [8.6, 1, 8.6], 0xd9d4cb, [0, 30, 0]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 12, 4), kit.mat(0x3d5a4f)); spire.position.y = 37; spire.rotation.y = Math.PI / 4; tower.add(spire);

  // ripples on the canal
  const rR = rng(5), ripples = [];
  for (let n = 0; n < 160; n++) { const m = kit.box(scene, [1.2 + rR() * 1.4, 0.04, 0.25], 0xe6f3fa, [0, 0.02, 0]); m.castShadow = false; ripples.push({ m, x0: rR() * 300, z: -HW + 0.5 + rR() * (2 * HW - 1), v: 0.6 + rR() * 1.2 }); }
  on(t => ripples.forEach(r => { r.m.position.x = -150 + ((r.x0 + r.v * t) % 300); r.m.position.z = r.z; }));
  // walkers on the quays
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), s: n % 2 ? 1 : -1, side: n % 4 < 2 ? 1 : -1, x0: (n * 37) % 110, v: (n % 3 ? 1 : -1) * (1.1 + (n % 5) * 0.15), z: 8.2 + (n % 3) * 0.7 });
  on(t => walkers.forEach(w => { const u = ((w.x0 + w.v * t) % 110 + 110) % 110; w.p.position.set(w.side * (16 + u), QY + Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, w.s * w.z); }));

  // ---------------- naive bascule flap (S1-S4) ----------------
  const flap = new THREE.Group(); flap.position.set(0, QY - 0.2, -8.5); scene.add(flap);
  kit.box(flap, [15, 0.5, 16], 0x8a9096, [0, 0, 8], { center: true });
  kit.box(flap, [14.8, 0.06, 15.8], 0x4d5157, [0, 0.27, 8], { center: true });
  for (const s of [-1, 1]) kit.box(flap, [0.4, 0.9, 16], 0xff6b3d, [s * 7.3, 0.1, 8], { center: true });
  for (let z = 1; z < 15; z += 4) kit.box(flap, [0.25, 0.08, 2.4], 0xf4f1ea, [0, 0.3, z + 1], { center: true });
  const flapCW = kit.box(flap, [12, 1.8, 3.3], 0x5d656c, [0, -1.5, -2.85], { center: true, unique: true, emissive: 0xff6b3d, emissiveIntensity: 0 });
  for (const s of [-1, 1]) kit.box(flap, [0.5, 1.4, 4.4], 0x7d858c, [s * 6.4, -0.7, -2.2], { center: true });
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 15.4, 12), kit.mat(0x3a3f47)); hinge.rotation.z = Math.PI / 2; flap.add(hinge);

  // ---------------- the Slauerhoff bridge ----------------
  const steelMat = kit.mat(0x9aa1a7, { unique: true, roughness: 0.5, metalness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const edgeMat = kit.mat(0xb9bfc5, { unique: true, roughness: 0.5, metalness: 0.2 });
  const deckMat = kit.mat(0x4d5157, { unique: true, emissive: 0xffc94a, emissiveIntensity: 0 });
  const pylons = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * PYX, QY, PZ); scene.add(g);
    kit.box(g, [2.4, 0.6, 2.6], 0xc9c4bb, [0, 0, 0]);
    kit.box(g, [1.2, PY - QY + 0.6, 1.4], 0, [0, 0, 0], { material: steelMat });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 16), steelMat); cap.rotation.z = Math.PI / 2; cap.position.y = PY - QY; cap.castShadow = true; g.add(cap);
    pylons.push(g);
  }
  const pivotG = new THREE.Group(); pivotG.position.set(0, PY, PZ); scene.add(pivotG);
  const L = (x, y, z) => [x, y - PY, z - PZ];                    // world (closed) -> pivot local
  // deck
  const deck = new THREE.Group(); pivotG.add(deck);
  const deckBody = kit.box(deck, [15, 0.5, 15], 0, L(0, QY - 0.2, 0), { center: true, material: deckMat });
  deckBody.name = 'deck';
  for (const s of [-1, 1]) {
    kit.box(deck, [2.0, 0.04, 14.9], 0xb5544a, L(s * 5.6, QY + 0.06, 0), { center: true });
    kit.box(deck, [0.9, 0.14, 14.9], 0xc9c4bb, L(s * 7.05, QY + 0.1, 0), { center: true });
    kit.box(deck, [0.3, 1.0, 15], 0, L(s * 7.6, QY - 0.6, 0), { center: true, material: edgeMat });       // edge girder
    kit.box(deck, [0.1, 0.1, 15], 0, L(s * 7.45, QY + 1.15, 0), { center: true, material: edgeMat });    // railing
    for (let z = -7; z <= 7; z += 1.75) kit.box(deck, [0.08, 1.1, 0.08], 0, L(s * 7.45, QY + 0.6, z), { center: true, material: edgeMat });
  }
  for (let z = -6; z <= 6; z += 6) kit.box(deck, [0.25, 0.04, 3], 0xf4f1ea, L(0, QY + 0.06, z), { center: true });
  // arms (one per side), pivot hubs, tails
  const arms = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); pivotG.add(g); arms.push(g);
    const x = s * AX, F = L(x, QY, -DH), N = L(x, QY, DH);
    kit.rod(g, [x, 0, 0], F, 0.38, 0, { material: steelMat, shadow: true });
    kit.rod(g, [x, 0, 0], N, 0.38, 0, { material: steelMat, shadow: true });
    kit.box(g, [0.5, 0.9, 15], 0, L(x, QY - 0.3, 0), { center: true, material: steelMat });
    for (let k = 1; k <= 5; k++) {                                    // web members between the diagonal and the girder
      const zz = DH - k * 2.6, f = (DH - zz) / (2 * DH);
      const top = [x, F[1] * (0.35 + 0.65 * f), lerp(N[2], F[2], f) * (0.35 + 0.65 * f)];
      kit.rod(g, L(x, QY, zz), top, 0.16, 0, { material: steelMat });
    }
    for (const z of [-DH, 0, DH]) kit.box(g, [Math.abs(x) - 7.5, 0.4, 0.4], 0, [s * (7.5 + (Math.abs(x) - 7.5) / 2), QY - 0.3 - PY, z - PZ], { center: true, material: steelMat });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, CWX - AX + 1.2, 16), steelMat); hub.rotation.z = Math.PI / 2; hub.position.set(s * (AX + CWX) / 2, 0, 0); g.add(hub);
    kit.box(g, [0.6, 0.8, 6.5], 0, [s * CWX, -0.4, 3.4], { center: true, material: steelMat });
  }
  // counterweights (appear in S15)
  const cwMat = kit.mat(0x5d656c, { unique: true, emissive: 0xffa21a, emissiveIntensity: 0 });
  const cws = [-1, 1].map(s => { const m = kit.box(pivotG, [1.7, 3.0, 4.2], 0, [s * CWX, -1.2, 4.6], { center: true, material: cwMat }); m.name = 'counterweight'; return m; });
  // hydraulic cylinders (appear in S16)
  const ramMat = kit.mat(0x3a3f47, { unique: true, metalness: 0.3, roughness: 0.4, emissive: 0xff6b3d, emissiveIntensity: 0 });
  const pistonMat = kit.mat(0xeef1f3, { metalness: 0.7, roughness: 0.2 });
  const rams = [-1, 1].map(s => {
    const A = V3(s * 8.75, QY + 2.0, PZ + 0.3), Q = V3(...L(s * 8.75, PY - 5, PZ - 1));
    const barrel = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.32, 0, { material: ramMat, shadow: true });
    const piston = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.16, 0, { material: pistonMat });
    const pin = kit.box(pivotG, [0.7, 0.4, 0.4], 0, [s * 8.45, -5, -1], { center: true, material: steelMat });
    kit.box(pylons[s > 0 ? 1 : 0], [0.5, 0.8, 0.9], 0x3a3f47, [-s * 0.75, 1.6, 0.3]);
    return { A, Q, barrel, piston, pin };
  });
  const tmpV = new THREE.Vector3();
  const toWorld = (local, k) => { pivotG.rotation.x = k * OPEN; pivotG.updateMatrixWorld(true); return tmpV.set(...local).applyMatrix4(pivotG.matrixWorld).clone(); };

  // barriers at the stop lines
  const barriers = [];
  for (const s of [-1, 1]) {
    const z = s * 12.4, px = s > 0 ? 7.6 : -7.6;
    kit.box(scene, [0.4, 1.2, 0.4], 0xf4f1ea, [px, QY, z]);
    const g = new THREE.Group(); g.position.set(px, QY + 1.0, z); scene.add(g);
    for (let k = 0; k < 7; k++) kit.box(g, [1.0, 0.18, 0.12], k % 2 ? 0xffffff : 0xe8402f, [(s > 0 ? -1 : 1) * (0.5 + k), 0, 0], { center: true });
    const lamp = kit.box(scene, [0.35, 0.35, 0.35], 0x550000, [px, QY + 1.3, z], { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
    barriers.push({ g, lamp });
  }

  // ---------------- traffic ----------------
  const lanes = [
    { x: 2.2, dir: -1, kind: 'car', n: 34, gap: 11, v: 11, spacing: 6.6, s0: 40 },
    { x: -2.2, dir: 1, kind: 'car', n: 34, gap: 11.5, v: 11, spacing: 6.6, s0: 60 },
    { x: 5.6, dir: -1, kind: 'bike', n: 18, gap: 14, v: 5, spacing: 2.4, s0: 90 },
    { x: -5.6, dir: 1, kind: 'bike', n: 18, gap: 15, v: 5, spacing: 2.4, s0: 100 },
  ];
  const traffic = simTraffic(lanes, passAllowed, DUR + 1);
  const vehicles = [];
  traffic.lanes.forEach(({ ln, veh, L: LL }, li) => veh.forEach((c, k) => {
    const m = ln.kind === 'car' ? kit.car(scene, [0, QY, 0], P.cars[(k * 3 + li) % P.cars.length], 0) : bike(kit, scene, [0x3a3f47, 0x2f63b8, 0xe86a5c][k % 3]);
    m.rotation.y = ln.dir > 0 ? -Math.PI / 2 : Math.PI / 2; vehicles.push({ m, c, ln, LL });
  }));
  on(t => { const i = traffic.at(t); vehicles.forEach(({ m, c, ln, LL }) => { const s = c.track[i]; const z = ln.dir * (s - LL); m.visible = s > 0 && s < 2 * LL; m.position.set(ln.x, QY + 0.02, z); }); });

  // boats
  const boatA = sailboat(kit, scene), boatB = cruiser(kit, scene, 0x24476b), boatC = sailboat(kit, scene, 0xf4f1ea), boatD = cruiser(kit, scene, 0x7a2f3a), boatE = sailboat(kit, scene, 0x2f5d43);
  const boatRuns = [
    { b: boatA, t0: 0, x0: -41, v: 9.5, z: 2.4 },
    { b: boatB, t0: T0(4), x0: -8, v: 3.2, z: 2.6 },
    { b: boatC, t0: T0(11), x0: -18, v: 11, z: 2.6 },
    { b: boatD, t0: T0(18) + 2.4, x0: -20, v: 12.5, z: 2.6 },
    { b: boatE, t0: T0(20), x0: -30, v: 5, z: 2.8 },
  ];
  const boatEnd = [T0(1), T0(5), T0(12), T0(19), 1e9];
  on(t => boatRuns.forEach((r, n) => { const live = t >= r.t0 - 0.01 && t < boatEnd[n]; r.b.visible = live; if (live) { r.b.position.set(r.x0 + r.v * (t - r.t0), Math.sin(t * 2 + n) * 0.05, r.z); r.b.rotation.x = Math.sin(t * 1.7 + n) * 0.02; } }));

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const GUS_L = L(3.0, QY + 0.06, 2.5);
  const bubRide = kit.bubble(scene, 'Free ride!', [0, 0, 0], 1.3); bubRide.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bubNext.visible = false;
  const bubHonk = kit.bubble(scene, 'Hurry up!', [0, 0, 0], 1.2); bubHonk.visible = false;

  // ---------------- HUD labels ----------------
  const huds = [];
  const H = (text, t0, t1, ny, frac = 0.085, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; huds.push({ s, t0, t1, nx: 0, ny, frac }); return s; };
  const TOP = 0.64, BOT = -0.62;
  H('10× A DAY', at(/^10/, 0, 3.5) + 0.1, T1(0) + 0.1, TOP);
  H('COUNTERWEIGHT', at(/counterweight/i, 3, 1.4), T1(3) + 0.1, BOT, 0.075);
  H('DEEP PIT', at(/pit/i, 3, 3.6), T1(3) + 0.1, TOP);
  H('15 m × 15 m', at(/^15/, 7, 3.0), T1(7) + 0.1, TOP);
  H('225 m²', at(/^225/, 8, 0.6), T1(8) + 0.1, TOP, 0.1);
  H('0.5 m THICK', at(/half/i, 8, 2.4), T1(8) + 0.1, BOT, 0.075);
  H('HEAVY!', T0(13) + 0.4, T1(13) + 0.1, TOP, 0.1, { color: '#ff4a2e', stroke: '#ffffff' });
  H('COUNTERWEIGHT', T0(15) + 1.0, T1(15) + 0.1, TOP);
  H('2 HYDRAULIC CYLINDERS', at(/hydraulic/i, 16, 1.0), T1(16) + 0.1, TOP, 0.075);
  H('SMALL MOTOR', at(/motor/i, 16, 3.0), T1(16) + 0.1, BOT, 0.075);
  H('NO PIT', T0(17) + 1.6, T1(17) + 0.1, TOP, 0.1);
  H('SOLID GROUND', T0(17) + 2.2, T1(17) + 0.1, BOT, 0.075);
  H('FULLY AUTOMATIC', T0(18) + 1.0, T1(18) + 0.1, TOP);
  H('ROAD BACK IN MINUTES', at(/minutes/i, 18, 5.0) - 0.4, T1(18) + 0.1, BOT, 0.07);
  H('OPENED 2000', at(/2000/, 19, 1.0), T1(19) + 0.1, TOP);
  H('SLAUERHOFFWEG', at(/poet/i, 19, 2.6), T1(19) + 0.1, BOT, 0.075);
  const title = H('SLAUERHOFF BRIDGE', T0(20) + 0.5, T0(21), 0.72, 0.1);
  H('Leeuwarden · 2000', T0(20) + 1.0, T0(21), 0.4, 0.06);
  huds.find(h => h.s === title).nx = 0;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const steelGrey = new THREE.Color(0x9aa1a7), steelBlue = new THREE.Color(0x2a5db0), edgeGrey = new THREE.Color(0xb9bfc5), edgeYellow = new THREE.Color(0xf2c14e);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // naive phase
    const naive = t >= T0(1) && t < T0(5) + 0.35;
    flap.visible = naive; flap.rotation.x = -flapA(t);
    if (naive && t > T0(5)) kit.popScale(flap, 1 - prog(t, T0(5), 0.35, ease.in)); else flap.scale.set(1, 1, 1);
    flapCW.material.emissiveIntensity = t >= T0(3) && t < T0(4) ? 0.7 + 0.4 * Math.sin(t * 6) : 0;
    pit.visible = t < T0(5) + 0.35; sFill.visible = !pit.visible; sLedge.visible = !pit.visible;
    const xs = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.5) : 0;
    xrayS.opacity = 1 - 0.8 * xs; sLidMat.opacity = 1 - 0.8 * xs; xrayS.depthWrite = sLidMat.depthWrite = xs < 0.5;
    const xsOn = xs > 0.5; sCut.visible = sLid.visible = sFront.visible = sRoad2.visible = !xsOn; secFacing.forEach(m => (m.visible = !xsOn)); pitSide[1].visible = !xsOn;
    const xn = t >= T0(17) && t < T0(18) ? prog(t, T0(17) + 0.5, 0.6) : 0;
    const xnOn = xn > 0.5; nLid.visible = nFront.visible = nRoad2.visible = !xnOn;
    strata.forEach(m => (m.visible = xn > 0.05));
    waterMat.opacity = 1 - 0.35 * Math.max(xs, xn); waterMat.depthWrite = Math.max(xs, xn) < 0.5;

    // pylons rise (S6), arms reach out (S7), deck drops in (S7)
    const pyl = prog(t, T0(6) + 0.6, 1.6, ease.out);
    pylons.forEach(g => { g.visible = t >= T0(6) + 0.6; g.scale.set(1, Math.max(0.01, pyl), 1); });
    const armK = prog(t, T0(7) + 0.1, 1.4, ease.out);
    pivotG.visible = t >= T0(7);
    arms.forEach(g => { g.scale.set(1, Math.max(0.01, armK), Math.max(0.01, armK)); });
    deck.visible = t >= DECK_IN;
    deck.position.y = 6 * (1 - prog(t, DECK_IN, 0.7, ease.in));
    deckMat.emissiveIntensity = t >= DECK_IN && t < T1(8) ? 0.35 * (1 - prog(t, T1(8) - 1.2, 1.2)) + 0.25 * Math.max(0, Math.sin((t - DECK_IN) * 4)) * (t < T0(8) + 2 ? 1 : 0) : 0;
    const k = openK(t);
    pivotG.rotation.x = k * OPEN;
    // counterweights
    const cwK = prog(t, T0(15) + 0.3, 0.8, ease.back);
    cws.forEach(m => { m.visible = t >= T0(15) + 0.3; m.scale.set(1, Math.max(0.01, cwK), 1); });
    cwMat.emissiveIntensity = t >= T0(15) && t < T0(16) ? 0.25 * Math.max(0, Math.sin((t - T0(15)) * 4)) : 0;
    // strain flash S13
    steelMat.emissiveIntensity = t >= T0(13) && t < T0(14) ? 0.45 * Math.max(0, Math.sin((t - T0(13)) * 9)) : 0;
    // hydraulics
    pivotG.updateMatrixWorld(true);
    rams.forEach(r => {
      const on_ = t >= T0(16); r.barrel.visible = r.piston.visible = r.pin.visible = on_;
      if (!on_) return;
      const Qw = V3(...r.Q).applyMatrix4(pivotG.matrixWorld), dirv = Qw.clone().sub(r.A).normalize();
      setRod(r.barrel, r.A, r.A.clone().addScaledVector(dirv, 3.2)); setRod(r.piston, r.A, Qw);
      const g = prog(t, T0(16), 0.5, ease.back); r.barrel.scale.x = r.barrel.scale.z = Math.max(0.01, g);
    });
    ramMat.emissiveIntensity = t >= T0(16) && t < T0(17) ? 0.4 + 0.4 * Math.sin((t - T0(16)) * 5) : 0;
    // colour pop S18
    const cp = prog(t, T0(18) + 0.3, 0.8);
    steelMat.color.copy(steelGrey).lerp(steelBlue, cp); edgeMat.color.copy(edgeGrey).lerp(edgeYellow, cp);
    // barriers
    barriers.forEach((b, n) => { const down = barrierDown(t); const a = down ? 0 : 1.35; b.g.rotation.z = (n === 1 ? -1 : 1) * a; b.lamp.material.emissiveIntensity = down ? (Math.sin(t * 9) > 0 ? 1.2 : 0.2) : 0; });

    // Gus: S12 ride, S21 lands on the lifted deck edge
    let gOn = false;
    if (t >= T0(12) && t < T0(14)) {
      gOn = true; const land = toWorld(GUS_L, k); pivotG.rotation.x = k * OPEN; pivotG.updateMatrixWorld(true);
      const fl = prog(t, T0(12), 0.75, ease.out);
      gus.position.copy(land).add(V3(-7, 6, 5).multiplyScalar(1 - fl));
      gus.rotation.set(k * OPEN * fl, -Math.PI / 2 + 0.5, 0, 'XYZ');
      gus.userData.flap(t, fl < 0.98);
    } else if (t >= T0(21) - 0.3) {
      gOn = true; const edge = toWorld(L(-2.5, QY + 0.06, -DH + 0.8), k); pivotG.rotation.x = k * OPEN; pivotG.updateMatrixWorld(true);
      const fl = prog(t, T0(21) - 0.3, 1.1, ease.out);
      gus.position.copy(edge).add(V3(-6, 4, 4).multiplyScalar(1 - fl));
      gus.rotation.set(k * OPEN * fl * 0.5, -Math.PI / 2 + 0.5 + Math.sin(t * 2.5) * 0.15 * fl, 0, 'XYZ');
      gus.userData.flap(t, fl < 0.98);
    }
    gus.visible = gOn;
    bubRide.visible = t >= T0(12) + 1.3 && t < T0(13);
    if (bubRide.visible) { bubRide.position.copy(gus.position).add(V3(0.4, 1.9, 0)); pop(bubRide, t, T0(12) + 1.3); }
    bubNext.visible = t >= T0(21) + 0.7;
    if (bubNext.visible) { bubNext.position.copy(gus.position).add(V3(0.3, 1.9, 0.3)); pop(bubNext, t, T0(21) + 0.7); }
    // honk bubble over a queued car in S4
    bubHonk.visible = t >= T0(4) + 1.4 && t < T0(5);
    if (bubHonk.visible) { bubHonk.position.set(2.2, QY + 2.3, 15.8); pop(bubHonk, t, T0(4) + 1.4); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const deckPt = (x, y, z, kk) => toWorld(L(x, y, z), kk);
  // S0 hook: low and fast down the road between the queued cars and the bike lane
  dir.follow(0, (t, u) => { const z = lerp(112, 15.5, ease.out(u) * 0.6 + u * 0.4); return { pos: [4.0 + Math.sin(t * 2.1) * 0.25, QY + 1.35 + 1.6 * ease.inOut(u), z], look: [0.8 + Math.sin(t * 1.4) * 0.8, QY + 1.2, z - 20] }; })
    .add({ t0: T0(1), from: { pos: [24, 9, -26], look: [0, QY + 3, -2] }, to: { pos: [17, 6, -15], look: [0, QY + 5, -3] }, drift: 0.25 })
    .add({ t0: T0(3), from: { pos: [25, 7, 0], look: [0, -1.5, -10.5] }, to: { pos: [16.5, 3.6, -5.5], look: [0, -1.8, -10.5] }, push: 0.04, drift: 0.4 })
    .follow(T0(4), (t, u) => { const z = lerp(46, 22, ease.inOut(u)); return { pos: [4.2, QY + 2.0 + u * 0.8, z], look: [-1.5, QY + 5 + u * 2, z - 26] }; })
    .add({ t0: T0(5), from: { pos: [27, 9, 19], look: [0, 5, 6] }, to: { pos: [17, 7.5, 17], look: [0, 7, 6] }, drift: 0.3 })
    .add({ t0: T0(7), orbit: { center: [0, QY, 2], radius: 36, radius2: 25, height: 16, height2: 9, a0: 0.75, a1: -0.25, lookY: 2.5 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [15, 13, -15], look: [0, QY, 0] }, to: { pos: [11.5, 4.5, -10.5], look: [3, QY - 0.3, -3] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(9), from: { pos: [0, QY + 2.6, 26], look: [0, QY + 3, -2] }, to: { pos: [0, QY + 3.4, 17.5], look: [0, QY + 9, -4] }, push: 0, drift: 0.08 })
    .follow(T0(11), (t, u) => ({ pos: [lerp(-23, -13, u), 2.6 + u * 1.2, lerp(-4.5, -2.5, u)], look: [lerp(-4, 8, u), 5.5 - u * 1.5, 2] }))
    .follow(T0(12), (t, u) => {
      const kk = openK(t), g = toWorld(GUS_L, kk), a = 0.5 - u * 0.9;
      const off = toWorld([GUS_L[0] + Math.sin(a) * 5.2, GUS_L[1] + 2.0, GUS_L[2] + Math.cos(a) * 5.2], kk);
      pivotG.rotation.x = kk * OPEN; pivotG.updateMatrixWorld(true);
      return { pos: [off.x, off.y, off.z], look: [g.x, g.y + 0.9, g.z] };
    })
    .add({ t0: T0(13), from: { pos: [30, 9, 16], look: [0, 8, -1] }, to: { pos: [22, 7, 9], look: [0, 9, -1] }, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [21, 15, 21], look: [CWX, PY - 1, PZ + 3] }, to: { pos: [22, 10, 10], look: [4, 8, 2] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(16), from: { pos: [-14.5, 5, -2.5], look: [-8.7, 6.2, 8.5] }, to: { pos: [-12.3, 7.2, 1.5], look: [-8.7, 7, 8] }, push: 0.06, drift: 0.15 })
    .add({ t0: T0(17), from: { pos: [10, 17, -9], look: [0, -2, 12] }, to: { pos: [2, 8, 0], look: [0, -2.5, 12] }, push: 0.03, drift: 0.35 })
    .add({ t0: T0(18), orbit: { center: [0, 6, 0], radius: 30, radius2: 24, height: 8, height2: 6, a0: 1.15, a1: 2.3, lookY: 1 }, push: 0 })
    .follow(T0(19), (t, u) => { const x = lerp(-95, -42, ease.inOut(u)); return { pos: [x, 15 - u * 4, -14 + u * 4], look: [x + 45, 2, 6] }; })
    .follow(T0(20), (t, u) => {
      const e = ease.cruise(u), kk = openK(t), tip = toWorld(L(-2.5, QY, -DH + 0.8), kk); pivotG.rotation.x = kk * OPEN; pivotG.updateMatrixWorld(true);
      const p0 = V3(-5, 10, 38), M = V3(-3, 15, 17), p1 = V3(tip.x + 1.5, tip.y + 3.6, tip.z + 6);
      const pos = p0.clone().multiplyScalar((1 - e) * (1 - e)).add(M.clone().multiplyScalar(2 * e * (1 - e))).add(p1.clone().multiplyScalar(e * e));
      const l0 = V3(0, 9, 0), l1 = V3(tip.x, tip.y + 0.8, tip.z);
      return { pos: pos.toArray(), look: l0.clone().lerp(l1, e).toArray() };
    });
  dir.punch([T0(2), T0(5), at(/^10/, 0), at(/^15/, 7), at(/^225/, 8), T0(9), T0(13), T0(14), at(/two/i, 16), at(/2000/, 19), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // overlays follow the camera: run after the Director has placed it
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t); camera.updateMatrixWorld();
    huds.forEach(h => { h.s.visible = t >= h.t0 && t < h.t1; if (h.s.visible) hud(camera, h.s, h.nx, h.ny, h.frac * Math.max(0.001, prog(t, h.t0, 0.35, ease.back)), 30); });
    [bubRide, bubNext, bubHonk].forEach(s => { if (s.visible) { s.updateMatrixWorld(); bandGuard(camera, s); } });
    return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: DECK_IN + 0.7, type: 'thud' }, { t: T0(11) + 3.7, type: 'thud' }, { t: T0(17) + 0.85, type: 'thud' }, { t: T0(18) + 6.1, type: 'thud' },
    { t: T0(14) + 0.1, type: 'ding' }, { t: T0(12) + 1.3, type: 'pop' }, { t: T0(21) + 0.7, type: 'pop' }, { t: T0(4) + 1.4, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // camera audit: report moments where the camera is inside / touching geometry
  const upd = t => updaters.forEach(f => f(t));
  const hits = camAudit(THREE, scene, camera, dir, upd, DUR, [pivotG, flap, gus, ...vehicles.map(v => v.m), ...boatRuns.map(r => r.b), ...pylons, ...rams.flatMap(r => [r.barrel, r.piston]), ...barriers.map(b => b.g)]);
  console.error(`slauerhoff: camera audit ${hits.length} hits ${hits.slice(0, 40).join(' | ')}`);
  return { director: dir, update: upd, sfx };
}
