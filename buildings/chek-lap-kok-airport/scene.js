// Chek Lap Kok (Hong Kong International Airport) — scene + shot list. One block per script sentence.
import { withFollow, makePath, pose, jet, tower, terrain, bump, checker, dredger, spray, marshaller, satellite, suspension } from './lib.js';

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
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  kit.water(scene, [9000, 9000], [0, -0.8, 0]);

  // =====================================================================
  // A. KAI TAK (old airport) — local frame: runway threshold at (KX, 0, 0), runway along +x
  // =====================================================================
  const KX = -2200;
  kit.box(scene, [720, 3, 700], P.ground, [KX - 360, -3, -10]);                 // Kowloon land
  kit.box(scene, [340, 3, 70], 0xd6d0c2, [KX + 170, -3, 0]);                    // runway pier into the harbour
  kit.box(scene, [320, 0.25, 11], 0x3a3f45, [KX + 165, 0, 0]);
  for (let x = 10; x < 320; x += 14) kit.box(scene, [6, 0.3, 0.8], 0xffffff, [KX + x, 0.02, 0]);
  const rK = rng(13), towers = [];
  const hillK = { x: -300, z: -75 };
  for (let x = -430; x < -12; x += 24) for (let z = -230; z < 230; z += 22) {
    const cx = x + rK() * 3, cz = z + rK() * 3;
    if (Math.abs(cz) < 17 && x > -320) continue;                                // the approach corridor
    if (Math.hypot(cx - hillK.x, cz - hillK.z) < 62) continue;
    if (rK() < 0.12) continue;
    const near = Math.abs(cz) < 60 && x > -320;
    const h = near ? 26 + rK() * 26 : 18 + rK() * 40;
    towers.push(tower(kit, scene, [KX + cx, cz], 13 + rK() * 4, 11 + rK() * 4, h, [0xe9e2d4, 0xd8cfbe, 0xc9d3db, 0xe5d9c4, 0xd4c6b5][Math.floor(rK() * 5)], rK));
  }
  kit.city(scene, [KX - 700, -330, KX - 430, 330], { seed: 4, minH: 15, maxH: 50, cell: 24, fill: 0.85 });
  // rooftop life along the corridor: people looking up, laundry poles
  const roofPeople = [];
  towers.filter(g => Math.abs(g.position.z) < 45 && g.position.x > KX - 300).forEach((g, n) => {
    const h = g.children[0].geometry.parameters.height;
    if (n % 2 === 0) roofPeople.push(kit.person(scene, [g.position.x + 2, h, g.position.z + 1.5], 1.3));
    if (n % 3 === 0) {
      kit.rod(scene, [g.position.x - 5, h + 2.2, g.position.z - 3], [g.position.x + 5, h + 2.2, g.position.z - 3], 0.08, 0xdddddd);
      for (let k = 0; k < 4; k++) kit.box(scene, [1.4, 1.6, 0.15], [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0xffffff][k], [g.position.x - 3.6 + k * 2.4, h + 0.6, g.position.z - 3]);
    }
  });
  const streetCars = [];
  for (let n = 0; n < 16; n++) streetCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], 0), z: [-28, -50, 28, 50, -94, 94, -138, 138][n % 8] + (n < 8 ? 2 : -2), v: n % 2 ? 9 : -9, x0: n * 37 });
  // Checkerboard Hill
  terrain(THREE, scene, [180, 180], [24, 24], (x, z) => Math.max(-2, bump(x, z, 0, 0, 62, 48) - 2), { pos: [KX + hillK.x, 0, hillK.z], top: 70 });
  const chk = checker(THREE, scene, [34, 26]);
  chk.position.set(KX + hillK.x - 22, 34, hillK.z + 22); chk.rotation.set(-0.35, -0.75, 0, 'YXZ');
  // approach path (local): straight leg toward the hill, 47-degree right turn, final over the rooftops, rollout
  const C = { x: -280, z: 120 }, R = 120, d2r = Math.PI / 180;
  const A0 = -47 * d2r, dir0 = [Math.cos(A0), Math.sin(A0)];
  const tStart = [C.x + R * Math.sin(A0), C.z - R * Math.cos(A0)];
  const pts = [];
  for (let k = 0; k <= 10; k++) { const L = 420 * (1 - k / 10); pts.push([tStart[0] - L * dir0[0], 150 - 75 * (k / 10), tStart[1] - L * dir0[1]]); }
  for (let a = -44; a <= 0; a += 3) { const r = a * d2r, kk = (a + 47) / 47; pts.push([C.x + R * Math.sin(r), 75 - 20 * kk, C.z - R * Math.cos(r)]); }
  pts.push([-200, 39, 0], [-100, 22, 0], [-20, 6.5, 0], [10, 4.1, 0], [330, 4.1, 0]);
  const path = makePath(pts.map(([x, y, z]) => [KX + x, y, z]));
  const sArcEnd = (() => { let s = 0; while (path.pos(s).x < KX - 280) s += 1; return s; })();
  const sTurn = (() => { let s = 0; while (path.pos(s).x < KX + tStart[0]) s += 1; return s; })();
  const jetA = jet(kit, scene, 0x3a7bd5), jetB = jet(kit, scene, 0xd94f3a);
  const trail = []; const trailM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), trailM); scene.add(m); trail.push(m); }
  const lbl47 = kit.label(scene, '47° TURN', [KX + C.x - 40, 125, 40], 13); lbl47.visible = false;
  const lblLow = kit.label(scene, 'ROOFTOP HEIGHT', [KX - 160, 62, 0], 7); lblLow.visible = false;

  // =====================================================================
  // B. HONG KONG HILLS (S2-S4): no flat land
  // =====================================================================
  const HZ = -760, rH = rng(21), hkBumps = [];
  for (let n = 0; n < 26; n++) hkBumps.push([-480 + rH() * 960, -300 + rH() * 560, 50 + rH() * 120, 50 + rH() * 70]);
  const hkH = (x, z) => { let h = 0; hkBumps.forEach(([bx, bz, bh, br]) => (h = Math.max(h, bump(x, z, bx, bz, bh, br)))); return h * clamp((330 - z) / 90) + 4 + 6 * Math.sin(x * 0.03) * Math.cos(z * 0.04); };
  terrain(THREE, scene, [1000, 700], [70, 50], hkH, { pos: [KX, 0, HZ], top: 170 });
  { const rT = rng(5); let n = 0;
    for (let k = 0; k < 3000 && n < 420; k++) { const x = -480 + rT() * 960, z = -330 + rT() * 640, h = hkH(x, z); if (h < 12) continue; kit.tree(scene, [KX + x, h - 0.5, HZ + z], 5 + rT() * 4); n++; } }
  // dream airport slab: two halves hinged at the middle
  const dream = new THREE.Group(); scene.add(dream);
  const halves = [-1, 1].map(s => {
    const h = new THREE.Group(); dream.add(h);
    kit.box(h, [120, 4, 70], 0xd9d4cb, [s * 60, -2, 0]);
    kit.box(h, [118, 0.3, 10], 0x3a3f45, [s * 60, 2, -15]);
    for (let x = 6; x < 116; x += 14) kit.box(h, [6, 0.35, 0.8], 0xffffff, [s * x, 2.05, -15]);
    if (s > 0) { kit.box(h, [40, 10, 18], 0xcfd6dc, [40, 2, 18]); kit.box(h, [40.4, 3, 18.4], 0x6d8ea8, [40, 6, 18]); }
    const j = jet(kit, h, 0x6cc3a0); j.position.set(s * 70, 6.1, -15); j.scale.setScalar(0.8);
    return h;
  });
  const DREAM = { x: KX + 40, z: HZ - 40 };
  const hY = (wx, wz) => hkH(wx - KX, wz - HZ);
  const dreamY = hkH(40, -40) + 6;
  const lblBang = kit.label(scene, '!', [0, 0, 0], 20, { color: '#ff4a2e', stroke: '#ffffff' }); lblBang.visible = false;
  const lblNoFlat = kit.label(scene, 'NO FLAT LAND', [KX + 100, 110, HZ + 300], 110); lblNoFlat.visible = false;

  // =====================================================================
  // C. CHEK LAP KOK — island at the origin, Lantau to the south (+z)
  // =====================================================================
  const G = 5.8;                                                              // finished platform level
  const islandH = (x, z) => {
    const e = 1 - ((x / 155) ** 2 + (z / 74) ** 2);
    const pk = Math.max(bump(x, z, -70, -8, 70, 42), bump(x, z, 30, 18, 56, 36), bump(x, z, 98, -22, 42, 28), bump(x, z, -128, 26, 30, 26));
    return Math.max(-4, pk * clamp(e * 2.2) + 16 * e - 4);
  };
  const isl = terrain(THREE, scene, [330, 170], [56, 30], islandH, { top: 75 });
  const islandMat = isl.material;
  const peaks = [[-70, -8, 70], [30, 18, 56], [98, -22, 42], [-128, 26, 30]];
  const islTrees = []; const rI = rng(42);
  for (let n = 0; n < 900 && islTrees.length < 170; n++) {
    const x = -150 + rI() * 300, z = -72 + rI() * 144, b = islandH(x, z);
    if (b < 4) continue;
    const tr = kit.tree(scene, [x, b, z], 3 + rI() * 2.5); tr.rotation.y = rI() * 6; islTrees.push({ tr, x, z, b });
  }
  const islK = (mt, x) => prog(mt, T0(6) + 1.0 + ((x + 140) / 260) * 2.6, 1.4, ease.inOut);
  const flatY = (b, k) => (b > 6 ? lerp(b, 6 + (b - 6) * 0.04, k) : b);
  const iCol = isl.geometry.attributes.color, iCol0 = iCol.array.slice(), iPos = isl.geometry.attributes.position;
  const bareC = [new THREE.Color(0xc9b48a), new THREE.Color(0xa99a80), new THREE.Color(0xd8c49a)];
  const recolor = mt => {
    for (let i = 0; i < iPos.count; i++) {
      const x = iPos.getX(i), b = isl.userData.base[i];
      const k = b > 1.5 ? Math.max(prog(mt, T0(6) + 1.0 + ((x + 140) / 260) * 2.6, 1.4), prog(mt, T0(6) + 4.4, 1.4)) : 0;
      const c = bareC[i % 3];
      iCol.array[i * 3] = lerp(iCol0[i * 3], c.r, k); iCol.array[i * 3 + 1] = lerp(iCol0[i * 3 + 1], c.g, k); iCol.array[i * 3 + 2] = lerp(iCol0[i * 3 + 2], c.b, k);
    }
    iCol.needsUpdate = true;
  };
  const rubble = []; const rubM = kit.mat(0x8f8676), rR = rng(77);
  for (let n = 0; n < 500 && rubble.length < 90; n++) {
    const x = -145 + rR() * 290, z = -68 + rR() * 136; if (islandH(x, z) < 7) continue;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rR() * 3.5, 0), rubM); m.position.set(x, 6.5, z); m.rotation.set(rR() * 3, rR() * 3, 0); m.castShadow = true; scene.add(m); rubble.push({ m, x });
  }
  // construction kit on the growing platform (S11-S12): compaction stripes, sand piles, dump trucks
  const cons = new THREE.Group(); scene.add(cons);
  for (let x = -290; x < 290; x += 16) kit.box(cons, [7, 0.25, 250], 0xd6c595, [x, 5.8, 0]);
  const rC = rng(8), piles = [];
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(6 + rC() * 6, 6 + rC() * 5, 6), kit.mat(0xcdb57d)); m.position.set(-270 + rC() * 540, 8, (rC() < 0.5 ? -1 : 1) * (80 + rC() * 40)); m.castShadow = true; cons.add(m); piles.push(m); }
  const trucks = [];
  for (let n = 0; n < 26; n++) { const g = new THREE.Group(); cons.add(g); kit.box(g, [3, 3, 3], 0xf2b632, [3, 0, 0]); kit.box(g, [6, 2.6, 3.2], 0x8a7a5a, [-1.5, 0.4, 0]); kit.box(g, [6, 0.8, 3.2], 0x333333, [0, -0.6, 0]); trucks.push({ g, z: -110 + (n % 13) * 18, v: (n % 2 ? 1 : -1) * (14 + n % 3 * 4), x0: n * 47 }); }
  // Lantau + Tung Chung town (context)
  terrain(THREE, scene, [1700, 800], [80, 40], (x, z) => {
    let h = 0; [[-500, 250, 210, 150], [-150, 200, 160, 140], [250, 260, 190, 160], [600, 200, 150, 130], [0, 380, 230, 200]].forEach(([bx, bz, bh, br]) => (h = Math.max(h, bump(x, z, bx, bz, bh, br))));
    return h * clamp((z + 340) / 120) + clamp((z + 380) / 60) * 6 - 4;
  }, { pos: [0, 0, 640], top: 220 });
  kit.city(scene, [120, 290, 420, 350], { seed: 9, minH: 20, maxH: 70, cell: 22, fill: 0.7 });

  // platform (grows from the island footprint)
  const plat = new THREE.Group(); scene.add(plat);
  const platSand = kit.box(plat, [600, 6.6, 260], 0xe3d3a8, [0, -0.8, 0], { unique: true });
  for (const s of [1, -1]) { kit.box(plat, [604, 3, 4], 0x9a948a, [0, -0.8, s * 130]); kit.box(plat, [4, 3, 264], 0x9a948a, [s * 300, -0.8, 0]); }
  const paveMat = platSand.material;
  // ghost outline of the future platform (S7)
  const outline = new THREE.Group(); scene.add(outline);
  const olM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.7 });
  for (let x = -300; x < 300; x += 20) for (const z of [-130, 130]) kit.box(outline, [12, 0.6, 1.6], 0, [x + 10, -0.5, z], { material: olM });
  for (let z = -130; z < 130; z += 20) for (const x of [-300, 300]) kit.box(outline, [1.6, 0.6, 12], 0, [x, -0.5, z + 10], { material: olM });
  outline.visible = false;

  // blasts
  const puffM = kit.mat(0xb7a58c, { unique: true, transparent: true, roughness: 1 });
  const fireM = kit.mat(0xffa040, { unique: true, transparent: true, emissive: 0xff7a1a, emissiveIntensity: 0.9 });
  const blasts = [];
  peaks.forEach(([px, pz, ph], n) => [0, 1, 2].forEach(r => {
    const g = new THREE.Group(); g.position.set(px + (r - 1) * 14, ph * 0.8, pz + (r % 2) * 10); scene.add(g);
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + k, 0), k < 2 ? fireM : puffM); m.position.set(Math.sin(k * 2.1) * 6, k * 3, Math.cos(k * 2.1) * 6); g.add(m); }
    g.visible = false; blasts.push({ g, n, r, x: px });
  }));
  const blastT = b => T0(6) + 0.9 + ((b.x + 140) / 260) * 2.6 + b.r * 0.25;
  const lbl120 = kit.label(scene, '120 m', [-70, 96, -8], 13); lbl120.visible = false;
  const lbl6 = kit.label(scene, '6 m', [-70, 32, -8], 13); lbl6.visible = false;

  // dredger fleet
  const fleet = [];
  for (let n = 0; n < 14; n++) { const d = dredger(kit, scene, [0xc8463a, 0x2f6fb0, 0x3f9a5c, 0xe0a030][n % 4]); d.g.scale.setScalar(0.75); fleet.push({ ...d, a: (n / 14) * Math.PI * 2 }); }
  const lblHalf = kit.label(scene, '½ THE WORLD’S BIG DREDGERS', [0, 120, -40], 18); lblHalf.visible = false;
  const lblX4 = kit.label(scene, '× 4', [0, 150, 0], 40); lblX4.visible = false;
  const lblHa = kit.label(scene, '1,248 ha', [0, 108, 0], 26); lblHa.visible = false;

  // runways + taxiways
  const apt = new THREE.Group(); scene.add(apt);
  const rwys = [];
  for (const z of [-100, 100]) {
    const g = new THREE.Group(); g.position.set(-280, G, z); scene.add(g);
    kit.box(g, [560, 0.3, 11], 0x3a3f45, [280, 0, 0]);
    for (let x = 12; x < 550; x += 18) kit.box(g, [9, 0.35, 0.8], 0xffffff, [x, 0.01, 0]);
    for (const e of [6, 552]) for (let k = -4; k <= 4; k++) kit.box(g, [6, 0.36, 0.7], 0xffffff, [e, 0.01, k * 1.15]);
    for (let x = 4; x < 560; x += 9) for (const e of [-6.2, 6.2]) kit.box(g, [0.7, 0.7, 0.7], 0xffe08a, [x, 0, e], { emissive: 0xffc040, emissiveIntensity: 0.6 });
    rwys.push(g);
    kit.box(apt, [560, 0.2, 6], 0x6b7076, [0, G, z * 0.78]);
  }
  // terminal: glass hall under parallel steel vaults that run toward the airside pier (+x)
  const TX = -40, TW = 96, TD = 120, NV = 8, VW = TD / NV;
  const term = new THREE.Group(); term.position.set(TX, G, 0); scene.add(term);
  kit.box(term, [TW, 12, TD], P.glass, [0, 0, 0], { roughness: 0.25, metalness: 0.1 });
  for (let y = 3; y < 12; y += 4) kit.box(term, [TW + 0.4, 0.5, TD + 0.4], 0xe9edf1, [0, y, 0]);
  const vaultM = kit.mat(0xe4e7ea, { roughness: 0.5, metalness: 0.2 });
  vaultM.side = THREE.DoubleSide;
  const vaults = [];
  for (let v = 0; v < NV; v++) {
    const geo = new THREE.CylinderGeometry(VW / 2, VW / 2, TW + 8, 18, 1, true, 0, Math.PI);
    const m = new THREE.Mesh(geo, vaultM); m.rotation.z = Math.PI / 2; m.castShadow = m.receiveShadow = true;
    const holder = new THREE.Group(); holder.position.set(0, 12, -TD / 2 + VW / 2 + v * VW); holder.scale.set(1, 0.42, 1); holder.add(m); term.add(holder);
    for (let x = -TW / 2; x <= TW / 2; x += 12) { const rib = new THREE.Mesh(new THREE.TorusGeometry(VW / 2, 0.25, 4, 16, Math.PI), kit.mat(0x9aa1a8)); rib.rotation.y = Math.PI / 2; rib.position.x = x; holder.add(rib); }
    vaults.push(holder);
  }
  const chevrons = [];
  const chevM = kit.mat(0xff7a2e, { emissive: 0xff5a00, emissiveIntensity: 0.5 });
  for (let v = 0; v < NV; v++) for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4, 3), chevM); c.rotation.z = -Math.PI / 2; scene.add(c); chevrons.push({ c, v, k }); }
  const lbl36 = kit.label(scene, '36 m SPAN', [TX, 52, -TD / 2 + VW / 2], 12); lbl36.visible = false;
  // airside pier with parked jets
  const PX0 = TX + TW / 2, PX1 = 285;
  kit.box(apt, [PX1 - PX0, 9, 14], 0xcfd6dc, [(PX0 + PX1) / 2, G, 0]);
  kit.box(apt, [PX1 - PX0, 3, 14.4], 0x6d8ea8, [(PX0 + PX1) / 2, G + 4, 0], { roughness: 0.3 });
  const gusGate = { x: 128, z: 1 };
  const parked = [];
  for (let x = 40; x < 270; x += 44) for (const s of [1, -1]) {
    if (x === gusGate.x && s === gusGate.z) continue;
    const j = jet(kit, scene, [0x3a7bd5, 0xd94f3a, 0x6cc3a0, 0xf2b632, 0x9b7fd1][(x / 44 + (s > 0 ? 2 : 0)) % 5 | 0]);
    j.position.set(x, G + 4.1, s * 27); j.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; parked.push(j);
    kit.box(apt, [3, 3, 9], 0xdfe3e8, [x - 6, G + 3.5, s * 11]);          // jet bridge
  }
  // apron service vehicles
  const tugs = [];
  for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [3.2, 1.6, 2], [0xf2c14e, 0xffffff, 0xe86a5c][n % 3], [0, 0, 0]); for (let k = 1; k <= 3; k++) kit.box(g, [2.6, 1.4, 1.8], 0x8e959c, [-k * 3.2, 0, 0]); tugs.push({ g, z: (n % 2 ? 1 : -1) * (48 + (n % 3) * 5), x0: n * 61, v: n % 2 ? 7 : -7 }); }
  // landside: road, cars, airport train station
  kit.box(apt, [14, 0.3, 240], 0x4a4f55, [-150, G, 0]);
  const landCars = [];
  for (let n = 0; n < 12; n++) landCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], Math.PI / 2), x: -150 + (n % 2 ? 3 : -3), v: n % 2 ? 10 : -10, z0: n * 23 });
  kit.box(apt, [10, 0.4, 250], 0x8e959c, [-120, G, 0]);
  const islTrain = new THREE.Group(); scene.add(islTrain);
  for (let k = 0; k < 4; k++) { kit.box(islTrain, [4, 4, 20], 0xf4f4f2, [-120, G + 0.4, k * 21]); kit.box(islTrain, [4.1, 1.2, 20.1], 0x2fa59a, [-120, G + 2.2, k * 21]); }
  const crowdT = kit.crowd(scene, 40, [-112, -50, -96, 50], G, 31);
  // runway traffic: one jet taking off (z = +100, toward +x), one landing (z = -100, toward -x)
  const toJet = jet(kit, scene, 0x3a7bd5), ldJet = jet(kit, scene, 0xf2b632);
  const runwayJet = (j, t, t0, period, z, dirX, mode) => {
    const u = (((t - t0) % period) + period) % period / period;
    let x, y, pitch = 0;
    if (mode === 'to') { x = -270 + 620 * u * u; const lift = Math.max(0, x - 60); y = G + 4.1 + lift * lift * 0.0022; pitch = Math.min(0.22, lift * 0.004); }
    else { const k = 1 - Math.pow(1 - u, 2); x = 380 - 640 * k; y = G + 4.1 + Math.max(0, x - 150) * 0.2; pitch = x > 150 ? 0.05 : 0; }
    j.position.set(x * dirX, y, z); j.rotation.set(0, dirX > 0 ? 0 : Math.PI, pitch, 'YZX'); j.userData.gear.visible = y < G + 40;
  };

  // Gus gag: marshaller at the empty gate
  const MZ = 14;
  const marsh = marshaller(kit, apt); marsh.position.set(gusGate.x, G, MZ + 2); marsh.rotation.y = -Math.PI / 2;
  kit.box(apt, [0.8, 0.1, 50], 0xf2c14e, [gusGate.x, G + 0.02, 40]);           // yellow lead-in line
  const gus = kit.pigeon(scene, 2.4); gus.visible = false;
  const lblGus = kit.bubble(scene, 'Gate 2, sir!', [gusGate.x - 2, G + 5.5, MZ + 3], 3.6); lblGus.visible = false;
  const crew = kit.crowd(apt, 4, [gusGate.x + 6, MZ + 2, gusGate.x + 16, MZ + 10], G, 77);

  // settlement patch (S16): new land slab sinking beside the landside road
  const SP = { x: 170, z: -72 };
  const patch = new THREE.Group(); patch.position.set(SP.x, G, SP.z); scene.add(patch);
  kit.box(patch, [24, 8, 24], 0xcbb07a, [0, -8, 0]); kit.box(apt, [25, 0.4, 25], 0x3a2f28, [SP.x, G - 8.2, SP.z]);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { kit.box(patch, [0.6, 3, 0.6], 0xffffff, [i * 8, 0, j * 8]); kit.box(patch, [0.9, 0.9, 0.9], 0xe8402f, [i * 8, 3, j * 8], { unique: true, emissive: 0xff2a00, emissiveIntensity: 0 }); }
  const refLine = kit.rod(apt, [SP.x - 20, G + 5.6, SP.z - 13], [SP.x + 20, G + 5.6, SP.z - 13], 0.15, 0xff3a2a, { emissive: 0xff2a00, emissiveIntensity: 0.8 });
  const surveyor = kit.person(apt, [SP.x - 17, G, SP.z - 15], 1.2);
  kit.rod(apt, [SP.x - 15, G, SP.z - 15], [SP.x - 15, G + 2.4, SP.z - 15], 0.12, 0xf2b632);
  kit.box(apt, [0.8, 0.6, 0.6], 0x333333, [SP.x - 15, G + 2.4, SP.z - 15]);
  const lblSink = kit.label(scene, 'STILL SETTLING', [SP.x, G + 8, SP.z], 3.6); lblSink.visible = false;

  // satellite + InSAR tiles (S17)
  const sat = satellite(kit, scene);
  const beamM = new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.18, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(70, 230, 24, 1, true), beamM); scene.add(beam);
  const tiles = [];
  for (let x = -290; x < 300; x += 20) for (let z = -120; z < 130; z += 20) {
    const orig = islandH(x, z) > 0;                                           // old island rock settles less than new fill
    const k = clamp((orig ? 0.15 : 0.55) + 0.35 * Math.abs(Math.sin(x * 0.05 + z * 0.07)));
    const c = new THREE.Color(0x3a7bd5).lerp(new THREE.Color(0xe8402f), k);
    const m = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 18), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, depthWrite: false }));
    m.position.set(x + 10, G + 1.2, z + 10); m.visible = false; scene.add(m); tiles.push(m);
  }
  const lbl40 = kit.label(scene, 'UP TO 40 cm IN 20 YEARS', [0, 170, -40], 26); lbl40.visible = false;

  // =====================================================================
  // D. CUTAWAY DIORAMA (S8-S10): water / soft mud / firm ground
  // =====================================================================
  const DX = 2200, DY = 60;
  const dio = new THREE.Group(); dio.position.set(DX, DY, 0); scene.add(dio);
  kit.box(dio, [130, 30, 34], 0x8c7b63, [0, -52, 0]);                         // firm ground
  const rD = rng(3);
  for (let k = 0; k < 40; k++) kit.box(dio, [2 + rD() * 3, 1.5 + rD() * 2, 0.6], 0x6f6150, [-62 + rD() * 124, -50 + rD() * 26, 17.1]);
  for (let k = 0; k < 60; k++) { const side = k % 3; const y = -64 + rD() * 26;
    if (side === 0) kit.box(dio, [2 + rD() * 3, 1.5 + rD() * 2, 0.6], 0x6f6150, [-62 + rD() * 124, y, -17.1]);
    else kit.box(dio, [0.6, 1.5 + rD() * 2, 2 + rD() * 3], 0x6f6150, [side === 1 ? 65.1 : -65.1, y, -15 + rD() * 30]); }
  const mud = kit.box(dio, [130, 22, 34], 0x5d5a3c, [0, -22, 0], { unique: true, transparent: true, opacity: 0.72 }); mud.material.depthWrite = false;
  mud.geometry.translate(0, -11, 0); mud.position.y = 0;                      // scale from the top down
  const mudBlobs = []; for (let k = 0; k < 30; k++) mudBlobs.push(kit.box(dio, [3 + rD() * 4, 1.2, 0.6], 0x48452c, [-62 + rD() * 124, -21 + rD() * 19, 17.1]));
  const sandBits = []; for (let k = 0; k < 30; k++) sandBits.push(kit.box(dio, [2 + rD() * 3, 1, 0.6], 0xcbb06f, [-62 + rD() * 124, -21 + rD() * 32, 17.1]));
  const sand = new THREE.Mesh(new THREE.BoxGeometry(130, 34, 34), kit.mat(0xe6cf8f, { unique: true })); dio.add(sand);
  sand.geometry.translate(0, 17, 0); sand.position.y = -22; sand.receiveShadow = true;
  const waterM = kit.mat(0x6fb3d2, { unique: true, transparent: true, opacity: 0.35, roughness: 0.2 });
  kit.box(dio, [130, 14, 34], 0, [0, 0, 0], { material: waterM });
  const rocks = []; const rockM = kit.mat(0x8a8f96);
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rD() * 2, 0), rockM); m.castShadow = true; dio.add(m); rocks.push({ m, x: -30 + (k % 8) * 8 + rD() * 3, z: -8 + Math.floor(k / 8) * 10, d: k * 0.12 }); }
  const dd = dredger(kit, dio, 0xc8463a); dd.g.scale.setScalar(0.55); dd.g.position.set(-20, 14.4, -4);
  const pipe = kit.rod(dio, [0, 14, 4], [0, -2, 4], 1.2, 0x555b61);
  const sandRain = []; const sandM = kit.mat(0xe6c98a);
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), sandM); dio.add(m); sandRain.push(m); }
  const lblMud = kit.label(scene, 'SOFT MUD ↓', [DX + 30, DY + 26, 10], 8);
  const lblFirm = kit.label(scene, 'FIRM GROUND', [DX + 30, DY - 72, 22], 7);
  const lblSand = kit.label(scene, 'CLEAN SAND ↓', [DX + 30, DY + 26, 10], 8); lblSand.visible = false;
  const lblSinkD = kit.label(scene, 'SINKS', [DX - 10, DY + 40, 0], 10); lblSinkD.visible = false;

  // =====================================================================
  // E. TSING MA BRIDGE (S18)
  // =====================================================================
  const BX = 2200, BZ = 1900;
  const br = new THREE.Group(); br.position.set(BX, 0, BZ); scene.add(br);
  suspension(kit, THREE, br, { half: 150, side: 110, deckY: 22, towerH: 72, w: 16 });
  for (const s of [-1, 1]) terrain(THREE, br, [260, 300], [24, 24], (x, z) => Math.max(-3, bump(x, z, s * 40, 0, 70, 90) + 20 * clamp(1 - Math.abs(x - s * 40) / 120) - 3), { pos: [s * 360, 0, 0], top: 80 });
  const bCars = [];
  for (let n = 0; n < 18; n++) bCars.push({ c: kit.car(br, [0, 0, 0], P.cars[n % 7], n % 2 ? 0 : Math.PI), z: n % 2 ? 3.5 : -3.5, v: n % 2 ? 22 : -22, x0: n * 31 });
  const train = new THREE.Group(); br.add(train);
  for (let k = 0; k < 5; k++) { kit.box(train, [20, 4, 3.6], 0xf4f4f2, [-k * 21, 16.8, 0]); kit.box(train, [20.1, 1.1, 3.7], 0x2fa59a, [-k * 21, 18.4, 0]); }
  const lbl1998 = kit.label(scene, 'OPENS 1998', [BX, 108, BZ], 22); lbl1998.visible = false;

  // titles
  const title = kit.label(scene, 'CHEK LAP KOK', [TX, 108, 0], 28); title.visible = false;
  const sub = kit.label(scene, 'Hong Kong · 1998', [TX, 91, 0], 12); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.3); next.visible = false;
  const roofTop = new THREE.Vector3(TX + 18, G + 12 + VW / 2 * 0.42, -TD / 2 + VW / 2 + 4 * VW);

  // ---------------- timeline ----------------
  on(t => {
    const loc = t < T0(5) ? [KX - 120, t < T0(2) ? 0 : HZ + 100] : t >= T0(8) && t < T0(11) ? [DX, 0] : t >= T0(18) && t < T0(19) ? [BX, BZ] : [0, 0];
    focusSun(loc[0], loc[1]);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // ---- Kai Tak ----
    const sA = sArcEnd - 40 + 66 * t - (t > 4.6 ? (t - 4.6) * (t - 4.6) * 20 : 0);
    pose(jetA, path.at(Math.min(sA, path.len))); jetA.visible = t < T0(2);
    const sB = sTurn - 330 + 68 * (t - T0(1));
    pose(jetB, path.at(sB)); jetB.visible = t >= T0(1) - 0.2 && t < T0(2);
    trail.forEach((m, k) => { const s = sB - 10 - k * 9; m.position.copy(path.pos(s)); m.visible = jetB.visible && s > sTurn - 330; m.scale.setScalar(1 - k / 50); });
    vis(lbl47, t, T0(1) + 2.0, T0(2)); if (lbl47.visible) pop(lbl47, t, T0(1) + 2.0);
    vis(lblLow, t, 1.2, T0(1)); if (lblLow.visible) pop(lblLow, t, 1.2);
    roofPeople.forEach((p, n) => { p.position.y += 0; p.rotation.z = t < T0(2) ? Math.sin(t * 6 + n) * 0.08 : 0; });
    streetCars.forEach(o => { const x = KX - 420 + ((((o.x0 + o.v * t) % 410) + 410) % 410); o.c.position.set(x, 0, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; });

    // ---- dream slab on the hills ----
    const drop = prog(t, T0(2) + 0.4, 1.3, ease.in);
    dream.visible = t >= T0(2) && t < T0(5);
    dream.position.set(DREAM.x, lerp(dreamY + 260, dreamY, drop), DREAM.z);
    dream.rotation.y = 0.3;
    const brk = prog(t, T0(3), 0.6, ease.back);
    halves[0].rotation.z = -0.32 * brk; halves[1].rotation.z = 0.32 * brk;
    halves[0].position.y = halves[1].position.y = -10 * brk;
    halves[0].rotation.x = 0.12 * brk; halves[1].rotation.x = -0.08 * brk;
    lblBang.position.set(DREAM.x, dreamY + 40, DREAM.z); vis(lblBang, t, T0(3) + 0.15, T0(4)); if (lblBang.visible) pop(lblBang, t, T0(3) + 0.15);
    vis(lblNoFlat, t, T0(4) + 0.5, T0(5)); if (lblNoFlat.visible) pop(lblNoFlat, t, T0(4) + 0.5);

    // ---- island: blast the peaks ----
    isl.visible = t < T0(13) + 0.5;
    const mt = clamp(t, T0(6), T0(6) + 6);
    if (mt !== isl.userData.lastMt) isl.userData.lastMt = mt, recolor(mt), isl.userData.morph((b, x, z) => {
      return flatY(b, islK(mt, x));
    });
    rubble.forEach(o => (o.m.visible = t < T0(13) && islK(mt, o.x) > 0.8));
    islTrees.forEach(o => { const k = islK(mt, o.x); o.tr.position.y = flatY(o.b, k); o.tr.visible = t < T0(13) && !(o.b > 16 && k > 0.25) && !(k > 0.6 && t >= T0(7) + 1.5) && t < T0(11); });
    cons.visible = t >= T0(11) && t < T0(13);
    const grT = prog(t, T0(11) + 0.2, T1(12) - T0(11) - 0.6, ease.inOut), pk2 = lerp(0.5, 1, grT), pz2 = lerp(0.52, 1, grT);
    trucks.forEach(o => { const span = 560 * pk2; const x = -span / 2 + ((((o.x0 + o.v * t) % span) + span) % span); o.g.position.set(x, G + 0.6, o.z * pz2); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; });
    blasts.forEach(b => {
      const tb = blastT(b), k = clamp((t - tb) / 1.6);
      b.g.visible = t >= tb && k < 1;
      if (b.g.visible) { b.g.scale.setScalar(0.4 + 2.2 * ease.out(k)); b.g.position.y = lerp(peaks[b.n][2] * 0.7, 20, k); }
    });
    puffM.opacity = 0.85; fireM.opacity = 0.9;
    vis(lbl120, t, T0(6) + 0.4, T0(6) + 2.2); if (lbl120.visible) pop(lbl120, t, T0(6) + 0.4);
    vis(lbl6, t, T0(6) + 3.4, T0(7)); if (lbl6.visible) pop(lbl6, t, T0(6) + 3.4);
    outline.visible = t >= T0(7) && t < T0(13);

    // ---- platform growth + dredger fleet ----
    const gr = prog(t, T0(11) + 0.2, T1(12) - T0(11) - 0.6, ease.inOut);
    plat.visible = t >= T0(11);
    plat.scale.set(lerp(0.5, 1, gr), 1, lerp(0.52, 1, gr));
    paveMat.color.set(0xe3d3a8).lerp(new THREE.Color(0xc9c6bd), prog(t, T0(13), 1.0));
    fleet.forEach((f, n) => {
      const a = f.a + t * 0.035, hx = 300 * plat.scale.x + 55, hz = 130 * plat.scale.z + 45;
      const x = Math.sin(a) * hx, z = Math.cos(a) * hz;
      f.g.position.set(x, 1.4, z); f.g.rotation.y = Math.atan2(z, -x) + Math.PI;           // bow toward the island
      f.g.visible = t >= T0(11) - 0.3 && t < T0(13);
      spray(f.jet, t + n * 0.3, f.g.visible ? 1 : 0);
    });
    vis(lblHalf, t, T0(11) + 0.4, T0(12)); if (lblHalf.visible) pop(lblHalf, t, T0(11) + 0.4);
    const t4 = at(/^four/i, T0(12)) ?? T0(12) + 2.2, tHa = at(/1250|1,250|twelve/i, T0(12)) ?? T0(12) + 3.4;
    vis(lblX4, t, t4, T0(13)); if (lblX4.visible) pop(lblX4, t, t4);
    vis(lblHa, t, tHa, T0(13)); if (lblHa.visible) pop(lblHa, t, tHa);

    // ---- cutaway diorama ----
    rocks.forEach(r => {
      const tl = T0(8) + 0.3 + r.d, k = prog(t, tl, 0.6, ease.in), sink = prog(t, tl + 0.6, T1(8) - tl - 0.3, ease.out);
      r.m.position.set(r.x, lerp(40, 2, k) - 14 * sink, r.z); r.m.rotation.set(t * 0.3 + r.d, r.d * 3, 0);
      r.m.visible = t >= tl && t < T0(9);
    });
    vis(lblSinkD, t, T0(8) + 1.6, T0(9)); if (lblSinkD.visible) pop(lblSinkD, t, T0(8) + 1.6);
    const mk = 1 - prog(t, T0(9) + 0.6, 2.6, ease.inOut);
    mud.scale.y = Math.max(0.001, mk); mudBlobs.forEach(b => (b.visible = b.position.y > -22 * mk));
    const sk2 = prog(t, T0(10) + 2.2, 1.8, ease.out);
    sand.scale.y = Math.max(0.001, sk2); sand.visible = sk2 > 0.002; sandBits.forEach(b => (b.visible = b.position.y < -22 + 34 * sk2));
    kit.growRod(pipe, t >= T0(9) && t < T0(10) + 2.2 ? clamp(0.3 + 1.4 * prog(t, T0(9) + 0.2, 2.4) * (1 - prog(t, T0(10) + 1.8, 0.4))) : 0);
    pipe.scale.y = Math.max(0.001, pipe.scale.y * (1 + (1 - mk) * 1.4));
    dd.g.position.x = -20 + Math.sin(t * 0.6) * 6;
    sandRain.forEach((m, k) => { const u = (t * 1.2 + k / sandRain.length) % 1; m.position.set(-30 + (k % 10) * 7, lerp(14, -22 + 34 * sk2, u), -6 + (k % 4) * 4); m.visible = t >= T0(10) + 1.9 && t < T0(11); });
    spray(dd.jet, t, 0);
    vis(lblMud, t, 0, T0(10) + 1.2);
    vis(lblSand, t, T0(10) + 2.2, 1e9); if (lblSand.visible) pop(lblSand, t, T0(10) + 2.2);

    // ---- airport ----
    const built = t >= T0(13);
    rwys.forEach((g, n) => { g.visible = built; g.scale.x = Math.max(0.001, prog(t, T0(13) + n * 0.2, 1.0, ease.out)); });
    term.visible = t >= T0(14) - 0.05;
    vaults.forEach((v, n) => { const k = prog(t, T0(14) + 0.3 + n * 0.22, 0.45, ease.back); v.visible = term.visible && k > 0.01; v.scale.set(Math.max(0.01, k), 0.42 * Math.max(0.01, k), 1); });
    chevrons.forEach(({ c, v, k }) => {
      const u = ((t - T0(14)) * 0.5 + k / 3) % 1;
      c.position.set(TX - TW / 2 + u * (TW + 40), G + 12 + VW / 2 * 0.42 + 1.5, -TD / 2 + VW / 2 + v * VW);
      c.visible = t >= T0(14) + 2.2 && t < T0(15);
    });
    vis(lbl36, t, at(/^36/, T0(14)) ?? T0(14) + 2.6, T0(15)); if (lbl36.visible) pop(lbl36, t, at(/^36/, T0(14)) ?? T0(14) + 2.6);
    parked.forEach(j => (j.visible = t >= T0(13)));
    toJet.visible = ldJet.visible = built;
    runwayJet(toJet, t, T0(13) - 3, 11, 100, 1, 'to');
    runwayJet(ldJet, t, T0(13) - 6, 13, -100, -1, 'ld');
    tugs.forEach(o => { const x = PX0 + (((o.x0 + o.v * t) % (PX1 - PX0)) + (PX1 - PX0)) % (PX1 - PX0); o.g.position.set(x, G, o.z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; o.g.visible = t >= T0(13) + 0.5; });
    landCars.forEach(o => { const z = -115 + ((((o.z0 + o.v * t) % 230) + 230) % 230); o.c.position.set(o.x, G, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; o.c.visible = t >= T0(13); });
    islTrain.position.z = -150 + ((t * 18) % 260); islTrain.visible = t >= T0(13);
    crowdT.forEach((p, n) => { p.visible = t >= T0(13); p.position.z = -50 + (((n * 13 + t * (1.5 + n % 3 * 0.4)) % 100)); });
    patch.visible = apt.visible = t >= T0(13);

    // ---- Gus gag ----
    const gk = prog(t, T0(15) + 0.2, D(15) - 1.4, ease.linear);
    gus.visible = (t >= T0(15) && t < T0(16)) || t >= T0(19) + 0.4;
    if (t >= T0(15) && t < T0(16)) {
      gus.position.set(gusGate.x + Math.sin(t * 9) * 0.25, G + Math.abs(Math.sin(t * 9)) * 0.35, lerp(52, MZ + 9, gk));
      gus.rotation.set(0, Math.PI / 2, Math.sin(t * 9) * 0.12); gus.userData.flap(t, false);
      marsh.userData.wave(t, gk < 0.97 ? 0 : 1);
    } else marsh.userData.wave(t, 0);
    vis(lblGus, t, T0(15) + 2.0, T0(16)); if (lblGus.visible) pop(lblGus, t, T0(15) + 2.0);

    // ---- settlement ----
    const sk = prog(t, T0(16) + 0.6, D(16) - 0.8, ease.inOut);
    patch.position.y = G + 5.5 - 5.4 * sk;
    patch.children.filter(o => o.material && o.material.emissive && o.material.emissiveIntensity !== undefined && o.geometry.parameters.width === 0.9)
      .forEach((m, n) => (m.material.emissiveIntensity = t >= T0(16) ? 0.5 + 0.5 * Math.sin(t * 8 + n) : 0));
    vis(lblSink, t, T0(16) + 0.8, T0(17)); if (lblSink.visible) pop(lblSink, t, T0(16) + 0.8);
    surveyor.rotation.y = Math.sin(t * 2) * 0.4;

    // ---- satellite ----
    const sx = lerp(-260, 260, prog(t, T0(17), D(17), ease.linear));
    sat.position.set(sx, 250, -30); sat.rotation.set(0, 0, Math.sin(t) * 0.05); sat.visible = t >= T0(17) && t < T0(18);
    beam.position.set(sx, 250 - 118, -10); beam.visible = sat.visible; beamM.opacity = 0.12 + 0.08 * Math.sin(t * 10);
    tiles.forEach(m => (m.visible = sat.visible && m.position.x < sx + 30));
    const t40 = at(/^40/, T0(17)) ?? T0(17) + 2.4;
    vis(lbl40, t, t40, T0(18)); if (lbl40.visible) pop(lbl40, t, t40);

    // ---- bridge ----
    bCars.forEach(o => { const x = -260 + ((((o.x0 + o.v * t) % 520) + 520) % 520); o.c.position.set(x, 24.8, o.z); });
    train.position.x = -200 + (t - T0(18)) * 34;
    const t98 = at(/1998/, T0(18)) ?? T0(18) + 4.4;
    vis(lbl1998, t, t98, T0(19)); if (lbl1998.visible) pop(lbl1998, t, t98);

    // ---- finale ----
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.0);
    if (t >= T0(19) + 0.4) {
      const k = prog(t, T0(19) + 0.4, 1.8, ease.out);
      gus.position.set(roofTop.x + lerp(-50, 0, k), roofTop.y + lerp(40, 0, k), roofTop.z + lerp(40, 0, k));
      gus.rotation.set(0, 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    next.position.set(roofTop.x + 3.2, roofTop.y + 1.7, roofTop.z - 2.6); vis(next, t, T0(20) + 1.4, 1e9); if (next.visible) pop(next, t, T0(20) + 1.4);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const jp = s => path.pos(s);
  dir
    // S0 rooftop: the jet comes straight down the corridor between towers and passes overhead
    .follow(0, (t, u) => { const p = jp(sArcEnd - 40 + 66 * t); return { pos: [KX - 95 - 40 * u, 44 - 6 * u, 24 - 4 * u], look: [p.x, p.y, p.z * 0.6] }; })
    // S1 chase the jet through the 47-degree turn at the checkerboard
    .follow(T0(1), (t, u) => { const s = sTurn - 330 + 68 * (t - T0(1)); const p = jp(s), b = jp(s - 40); const back = p.clone().sub(b).normalize();
      return { pos: [p.x - back.x * 70 + back.z * 40, p.y + 26, p.z - back.z * 70 - back.x * 40], look: [p.x + back.x * 60, p.y - 12, p.z + back.z * 60] }; })
    // S2-S3 dream airport drops onto the hills and snaps
    .add({ t0: T0(2), from: { pos: [DREAM.x + 200, hY(DREAM.x + 200, DREAM.z + 180) + 70, DREAM.z + 180], look: [DREAM.x, dreamY + 110, DREAM.z] }, to: { pos: [DREAM.x + 95, Math.max(dreamY + 30, hY(DREAM.x + 95, DREAM.z + 105) + 25), DREAM.z + 105], look: [DREAM.x, dreamY + 2, DREAM.z] }, push: 0.06 })
    // S4 fly over the hills
    .add({ t0: T0(4), from: { pos: [KX - 420, 230, HZ - 260], look: [KX - 100, 60, HZ + 80] }, to: { pos: [KX - 120, 170, HZ + 60], look: [KX + 160, 20, HZ + 360] }, push: 0, drift: 0.2 })
    // S5-S6 close over the peaks of the hilly island, blasts
    .add({ t0: T0(5), from: { pos: [-215, 44, 95], look: [-90, 44, 0] }, to: { pos: [95, 46, 125], look: [40, 10, 0] }, push: 0.04, drift: 0.4 })
    // S7 empty-sea outline -> pan to the flattened mountain
    .add({ t0: T0(7), from: { pos: [200, 30, -112], look: [60, 10, -40] }, to: { pos: [-95, 32, -98], look: [-170, 6, 20] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S8 cutaway: rock sinks into mud
    .add({ t0: T0(8), orbit: { center: [DX, DY - 12, 0], radius: 88, radius2: 74, height: 34, height2: 30, a0: 1.5, a1: -1.2, lookY: 0 }, push: 0, drift: 0 })
    // S9-S10 dredger sucks out the mud, sand comes in

    // S11 dredger fleet rainbowing sand
    .add({ t0: T0(11), from: { pos: [300, 14, 150], look: [215, 8, 115] }, to: { pos: [150, 24, 225], look: [30, 6, 140] }, push: 0, drift: 0.4 })
    // S12 the platform grows (high orbit)
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 240, radius2: 180, height: 120, height2: 80, a0: 1.6, a1: -0.2, lookY: 0 }, push: 0 })
    // S13 low along the new runway while it paints on
    .add({ t0: T0(13), from: { pos: [300, G + 9, 54], look: [240, G + 5, 22] }, to: { pos: [110, G + 9, 54], look: [50, G + 5, 22] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S14 terminal vaults
    .add({ t0: T0(14), from: { pos: [TX - 120, 70, 150], look: [TX, 18, 0] }, to: { pos: [TX + 70, 46, 110], look: [TX + 20, 16, -10] }, push: 0.05, drift: 0.2 })
    // S15 Gus at the gate
    .follow(T0(15), (t, u) => { const gz = lerp(52, MZ + 9, prog(t, T0(15) + 0.2, D(15) - 1.4, ease.linear)); const a = lerp(1.9, 0.2, u), r = lerp(20, 11, u); return { pos: [gusGate.x + Math.sin(a) * r, G + lerp(8, 4, u), gz + Math.cos(a) * r], look: [gusGate.x, G + 2.2, gz - 4] }; })
    // S16 settlement patch
    .add({ t0: T0(16), orbit: { center: [SP.x, G, SP.z], radius: 30, radius2: 18, height: 12, height2: 7, a0: Math.PI + 1.0, a1: Math.PI - 1.0, lookY: 1 }, push: 0, drift: 0 })
    // S17 satellite over the island
    .follow(T0(17), (t, u) => { const sx = lerp(-260, 260, u); return { pos: [sx + 55 - 20 * u, 285, 95 - 10 * u], look: [sx - 20, 175, -40] }; })
    // S18 follow the train across the bridge
    .follow(T0(18), (t, u) => { const tx = BX - 200 + (t - T0(18)) * 34; return { pos: [tx + 40 - 30 * u, 34 + 16 * u, BZ + 62 - 10 * u], look: [tx - 10, 22, BZ] }; })
    // S19-S20 golden hero, ending on Gus on the vault roof
    .add({ t0: T0(19), orbit: { center: [TX, 0, 0], radius: 270, radius2: 205, height: 95, height2: 60, a0: 1.05, a1: 0.3, lookY: 45 }, push: 0, drift: 0 })
    .add({ t0: T0(20), from: { pos: [roofTop.x + 95, roofTop.y + 55, roofTop.z + 105], look: [roofTop.x, roofTop.y + 4, roofTop.z] }, to: { pos: [roofTop.x + 10, roofTop.y + 5, roofTop.z + 13], look: [roofTop.x, roofTop.y + 5.5, roofTop.z] }, ease: k => ease.out(Math.min(1, k * 6 / 2.7)), push: 0, drift: 0.8 })

  dir.punch([T0(3), T0(5), T0(9), T0(13), at(/^47/), at(/^120/), at(/^half/i), at(/^four/i, T0(12)), at(/^1250|^1,250/), at(/^36/), at(/^40/), at(/1998/), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  blasts.filter(b => b.r === 0).forEach(b => sfx.push({ t: blastT(b), type: 'thud' }));
  sfx.push({ t: T0(2) + 1.7, type: 'thud' }, { t: T0(3), type: 'thud' }, { t: T0(13), type: 'ding' }, { t: T0(19) + 0.5, type: 'ding' });
  [1.2, T0(1) + 2.0, T0(6) + 0.4, T0(6) + 3.4, T0(11) + 0.4, T0(15) + 2.0, T0(16) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`chek-lap-kok: ${towers.length} towers, ${tiles.length} tiles`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
