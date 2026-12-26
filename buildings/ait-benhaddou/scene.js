// Aït Benhaddou — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { RIV, HILL, SITE_A, SITE_B, H, terrain, taperGeo, palm, beast, hud, withFollow } from './lib.js';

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
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const hudPop = (s, t, a, b, nx, ny, h) => { if (t < a || t >= b) { s.visible = false; return; } hud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); };
  const EARTH = [0xc98a5a, 0xbd7d4e, 0xd29a68, 0xc48553];
  const occluders = [];                      // meshes for camera-clearance checks
  const solids = [];                         // {box: Box3} for camera-inside checks

  // ---------------- world ----------------
  const ground = terrain(scene); occluders.push(ground);
  kit.water(scene, [1400, RIV.w1 - RIV.w0], [0, -0.85, (RIV.w0 + RIV.w1) / 2]);
  // gravel in the riverbed
  const rG = rng(4);
  for (let n = 0; n < 160; n++) { const x = -330 + rG() * 660, z = RIV.z0 + 2 + rG() * (RIV.z1 - RIV.z0 - 4); if (z > RIV.w0 - 1 && z < RIV.w1 + 1) continue;
    const s = 0.4 + rG() * 1.1; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), kit.mat(rG() > 0.5 ? 0xb9a789 : 0xa8957a)); m.position.set(x, -1.1, z); m.castShadow = true; scene.add(m); }
  // mountains all round (fill the horizon)
  const rM = rng(21);
  for (let n = 0; n < 46; n++) {
    const a = -Math.PI * 0.97 + n / 46 * Math.PI * 1.94 + rM() * 0.04, R = 420 + rM() * 200;
    const x = Math.sin(a) * R, z = -Math.cos(a) * R * 0.9 - 60;
    const h = 45 + rM() * 75, r = 70 + rM() * 60;
    const geo = new THREE.ConeGeometry(r, h, 9, 3); const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y < h / 2 - 0.1) { const f = 1 + (rM() - 0.5) * 0.35; pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); pa.setY(i, y + (rM() - 0.5) * h * 0.12); } else pa.setY(i, y - h * 0.18 * rM()); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: rM() > 0.5 ? 0xb07a58 : 0x9c6c50, flatShading: true, roughness: 1 }));
    m.scale.set(1.5 + rM() * 1.3, 1, 1); m.position.set(x, h / 2 - 10, z); m.rotation.y = a + (rM() - 0.5) * 0.6; scene.add(m);
  }
  // palms along both banks
  const palms = [], rP = rng(9);
  for (let n = 0; n < 120; n++) {
    const side = n % 2, x = -330 + rP() * 660, z = side ? RIV.z1 + 3 + rP() * 9 : RIV.z0 - 9 + rP() * 8;
    if (Math.abs(x - SITE_A[0]) < 16 && !side) continue;
    if (Math.abs(x - SITE_B[0]) < 16 && !side) continue;
    const p = palm(kit, scene, [x, H(x, z) - 0.2, z], 0.85 + rP() * 0.4, n);
    palms.push(p);
  }
  on(t => palms.forEach(p => p.userData.sway(t)));

  for (let n = 0; n < 14; n++) { const a = n / 14 * Math.PI * 2 + 0.2, R = 27 + (n % 3) * 3.5, x = SITE_B[0] + Math.sin(a) * R, z = SITE_B[2] + Math.cos(a) * R * 0.9;
    palms.push(palm(kit, scene, [x, H(x, z) - 0.2, z], 0.9 + (n % 4) * 0.12, 200 + n)); }
  // modern village across the river + road with traffic + footbridge
  const rV = rng(33);
  for (let x = -260; x < 280; x += 13) for (let z = 140; z < 240; z += 13) {
    if (rV() > 0.72) continue;
    const w = 8 + rV() * 3, d = 8 + rV() * 3, h = 4 + rV() * 6;
    kit.box(scene, [w, h, d], rV() > 0.5 ? 0xe0c09a : 0xd6a989, [x, H(x, z) - 0.5, z]);
    kit.box(scene, [w + 0.3, 0.5, d + 0.3], 0xc9a27e, [x, H(x, z) - 0.5 + h, z]);
  }
  kit.plane(scene, [1400, 9], 0x8f8a84, [0, 0.25, 129]);
  const cars = [], rC = rng(5);
  for (let n = 0; n < 16; n++) { const lane = n % 2, v = (lane ? 1 : -1) * (10 + rC() * 4);
    cars.push({ g: kit.car(scene, [0, 0.3, lane ? 127 : 131], P.cars[n % P.cars.length], v > 0 ? 0 : Math.PI), v, x0: rC() * 800 }); }
  on(t => cars.forEach(c => (c.g.position.x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800)));
  const BX = 40;
  kit.box(scene, [3, 0.5, RIV.z1 - RIV.z0 + 14], 0x8a6a48, [BX, 1.0, (RIV.z0 + RIV.z1) / 2]);
  for (const z of [88, 95.5, 104]) kit.box(scene, [0.5, 3, 0.5], 0x6f5238, [BX, -1.5, z]);
  const bridgeWalkers = [];
  for (let n = 0; n < 6; n++) bridgeWalkers.push({ p: kit.person(scene, [BX, 1.5, 0], 1), v: (n % 2 ? 1 : -1) * (1.1 + n * 0.1), z0: n * 7 });
  on(t => bridgeWalkers.forEach(w => { const L = RIV.z1 - RIV.z0 + 12; w.p.position.z = RIV.z0 - 6 + (((w.z0 + w.v * t) % L) + L) % L; w.p.position.x = BX + (w.v > 0 ? 0.6 : -0.6); }));

  // ---------------- the ksar ----------------
  const houses = [], rH = rng(87);
  const winM = kit.mat(0x3a2418), beamM = kit.mat(0x7a5a3a);
  const houseRadius = (x, z) => Math.hypot(x, z * HILL.k);
  for (let i = -9; i <= 9; i++) for (let j = -8; j <= 8; j++) {
    const x = i * 7 + (j % 2) * 2, z = j * 6.4;
    const r = houseRadius(x, z);
    if (r < 15 || r > 57) continue;
    if ((i * 3 + j * 2) % 7 === 0) continue;                       // alleys
    if (rH() > 0.86) continue;
    const w = 5.4 + rH() * 1.2, d = 4.8 + rH() * 1.2, hg = 4.5 + rH() * 3.5;
    const gMin = Math.min(H(x - w / 2, z - d / 2), H(x + w / 2, z - d / 2), H(x - w / 2, z + d / 2), H(x + w / 2, z + d / 2));
    const top = H(x, z) + hg, base = gMin - 1;
    const tower = rH() < 0.16;
    const g = new THREE.Group(); g.position.set(x, base, z); scene.add(g);
    const col = EARTH[Math.floor(rH() * EARTH.length)];
    const body = kit.box(g, [w, top - base, d], col, [0, 0, 0]); occluders.push(body);
    kit.box(g, [w + 0.15, 0.35, d + 0.15], 0xb27247, [0, top - base - 0.35, 0]);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box(g, [0.7, 0.7, 0.7], col, [cx * (w / 2 - 0.35), top - base, cz * (d / 2 - 0.35)]);
    // small windows on the front (+z) and sides
    const nW = 1 + Math.floor(rH() * 3);
    for (let k = 0; k < nW; k++) kit.box(g, [0.45, 0.6, 0.1], 0, [(k - (nW - 1) / 2) * 1.5, top - base - 2.2 - (k % 2) * 1.4, d / 2 + 0.02], { material: winM });
    kit.box(g, [0.1, 0.6, 0.45], 0, [w / 2 + 0.02, top - base - 2.4, 0], { material: winM });
    kit.box(g, [0.1, 0.6, 0.45], 0, [-w / 2 - 0.02, top - base - 2.6, rH() - 0.5], { material: winM });
    // palm beam ends poking out under the roof
    for (let k = -1; k <= 1; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 5), beamM); b.rotation.x = Math.PI / 2; b.position.set(k * 1.6, top - base - 0.8, d / 2 + 0.2); g.add(b); }
    let th = 0;
    if (tower) {
      th = 3.5 + rH() * 1.5;
      const tg = taperGeo(2.2, 1.5, top - base + th), tm = kit.mat(col);
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const m = new THREE.Mesh(tg, tm); m.position.set(cx * (w / 2 - 0.6), 0, cz * (d / 2 - 0.6)); m.castShadow = m.receiveShadow = true; g.add(m); occluders.push(m);
        for (const [ex, ez] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) kit.box(g, [0.35, 0.5, 0.35], col, [cx * (w / 2 - 0.6) + ex, top - base + th, cz * (d / 2 - 0.6) + ez]);
      }
    }
    houses.push({ g, x, z, r, top: top + th + 0.7, base });
    solids.push(new THREE.Box3(V3(x - w / 2 - 1.3, base, z - d / 2 - 1.3), V3(x + w / 2 + 1.3, top + th + 1.4, z + d / 2 + 1.3)));
  }
  houses.forEach(h => (h.order = 1 - (h.r - 15) / 42));     // 0 = bottom of the hill, 1 = top
  const maxTopNear = (x, z, R = 9) => houses.reduce((m, h) => (Math.abs(h.x - x) < R && Math.abs(h.z - z) < R ? Math.max(m, h.top) : m), H(x, z));

  // defensive wall ring with towers; one big featured tower (tapering demo)
  const ring = [], NR = 22, RW = 62;
  for (let k = 0; k < NR; k++) { const a = k / NR * Math.PI * 2; ring.push([Math.sin(a) * RW, Math.cos(a) * RW / HILL.k]); }
  const wallG = new THREE.Group(); scene.add(wallG);
  const wallM = kit.mat(0xc07f50), wallSeg = [];
  for (let k = 0; k < NR; k++) {
    const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % NR];
    if (k === 0) continue;                                             // gate gap facing the river
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az);
    const lo = Math.min(H(ax, az), H(bx, bz), H(mx, mz)) - 1.5, hi = Math.max(H(ax, az), H(bx, bz)) + 5;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, hi - lo, 1.4), wallM); m.position.set(mx, (lo + hi) / 2, mz);
    m.rotation.y = -Math.atan2(bz - az, bx - ax); m.castShadow = m.receiveShadow = true; wallG.add(m); occluders.push(m); wallSeg.push({ m, lo, hi });
  }
  const FT_K = 19;                                                    // featured tower ring vertex (front-left)
  const towerGeo = taperGeo(3.4, 2.3, 10), towerM = kit.mat(0xc68657), wallTowers = [];
  ring.forEach(([x, z], k) => {
    if (k === FT_K) return;
    const m = new THREE.Mesh(towerGeo, towerM); m.position.set(x, H(x, z) - 1.5, z); m.castShadow = m.receiveShadow = true; wallG.add(m); occluders.push(m); wallTowers.push(m);
    solids.push(new THREE.Box3(V3(x - 3, H(x, z) - 2, z - 3), V3(x + 3, H(x, z) + 10, z + 3)));
  });
  const [FX, FZ] = ring[FT_K], FY = H(FX, FZ) - 1.5, FTH = 17;
  const fTower = new THREE.Group(); fTower.position.set(FX, FY, FZ); scene.add(fTower);
  { const m = new THREE.Mesh(taperGeo(6.2, 3.6, FTH), kit.mat(0xcb8b5b)); m.castShadow = m.receiveShadow = true; fTower.add(m); occluders.push(m);
    for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) kit.box(fTower, [0.6, 0.8, 0.6], 0xcb8b5b, [ex * 1.5, FTH, ez * 1.5]);
    for (const y of [6, 9.5, 13]) for (const s of [-1, 1]) { const w = kit.box(fTower, [0.4, 0.7, 0.1], 0, [s * 0.9 * (1 - y / FTH * 0.4), y, (6.2 - (6.2 - 3.6) * y / FTH) / 2 + 0.03], { material: winM }); }
    // decorative band of brickwork near the top
    kit.box(fTower, [3.9, 0.25, 3.9], 0xa86a42, [0, FTH - 2.2, 0]);
  }
  solids.push(new THREE.Box3(V3(FX - 4.5, FY, FZ - 4.5), V3(FX + 4.5, FY + FTH + 1.5, FZ + 4.5)));
  const fWide = kit.rod(scene, [FX - 3.1, FY + 2.2, FZ + 3.4], [FX + 3.1, FY + 2.2, FZ + 3.4], 0.12, P.cable, { emissive: P.cable, emissiveIntensity: 0.6 });
  const fSlim = kit.rod(scene, [FX - 1.8, FY + FTH - 0.6, FZ + 2.2], [FX + 1.8, FY + FTH - 0.6, FZ + 2.2], 0.12, P.cable, { emissive: P.cable, emissiveIntensity: 0.6 });
  const lblWide = kit.label(scene, 'WIDE BASE', [0, 0, 0], 3), lblSlim = kit.label(scene, 'SLIM TOP', [0, 0, 0], 3);

  // agadir (fortified granary) on the summit
  const AY = H(0, 0) - 1.5, AH = 10.5;
  const agadir = new THREE.Group(); agadir.position.set(0, AY, -1); scene.add(agadir);
  { const col = 0xc7875a;
    const b = kit.box(agadir, [18, AH, 13], col, [0, 0, 0]); occluders.push(b);
    const tg = taperGeo(3.6, 2.5, AH + 3.5);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const m = new THREE.Mesh(tg, kit.mat(col)); m.position.set(cx * 9, 0, cz * 6.5); m.castShadow = m.receiveShadow = true; agadir.add(m); occluders.push(m);
      for (const [ex, ez] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) kit.box(agadir, [0.5, 0.6, 0.5], col, [cx * 9 + ex, AH + 3.5, cz * 6.5 + ez]); }
    for (let k = -7; k <= 7; k += 1.75) { kit.box(agadir, [0.7, 0.8, 0.7], col, [k, AH, 6.2]); kit.box(agadir, [0.7, 0.8, 0.7], col, [k, AH, -6.2]); }
    for (let k = -2; k <= 2; k++) for (const y of [3, 6]) kit.box(agadir, [0.8, 1.0, 0.1], 0, [k * 3, y, 6.53], { material: winM });   // storage cell doors
    kit.box(agadir, [2.2, 3.2, 0.2], 0x5a3a24, [0, 0, 6.6]);
  }
  solids.push(new THREE.Box3(V3(-11.5, AY, -9), V3(11.5, AY + AH + 4.5, 7)));
  const gusSpot = V3(9, AY + AH + 3.5, 5.5);            // Gus stands on the front parapet in the finale

  // ---------------- people, caravan, raiders ----------------
  const caravan = [], CZv = 68, CV = 2.2, CX0 = -122;
  for (let n = 0; n < 7; n++) caravan.push({ g: beast(kit, scene, { pack: [0x2f6fa8, 0xa83232, 0xe0b040][n % 3] }), off: -n * 4.6 });
  const drivers = [0, 1, 2].map(n => ({ p: kit.person(scene, [0, 0, 0], 1), off: 2.8 - n * 13 }));
  const cX = (t, off) => CX0 + CV * t + off;
  on(t => {
    caravan.forEach((c, n) => { const x = cX(t, c.off), z = CZv + Math.sin(x * 0.05) * 0.8; c.g.position.set(x, H(x, z), z); c.g.userData.walk(t + n * 0.3, 0.9); });
    drivers.forEach((d, n) => { const x = cX(t, d.off), z = CZv + 1.6; d.p.position.set(x, H(x, z) + Math.abs(Math.sin(t * 6 + n)) * 0.08, z); });
  });
  const raiders = [], RA = T0(2) - 0.2;
  for (let n = 0; n < 6; n++) raiders.push({ g: beast(kit, scene, { horse: true, color: [0x5a3b28, 0x3b2a20, 0x7a5236][n % 3] }), dz: (n % 3) * 2.6 - 2.6, dx: -Math.floor(n / 2) * 3.2 - (n % 2) * 1.5 });
  const raiderX = t => t < T0(3) ? -175 + 7 * (t - RA) : -175 + 7 * (T0(3) - RA) + 11 * (t - T0(3));
  on(t => raiders.forEach((r, n) => {
    const on_ = t >= RA && t < T0(4); r.g.visible = on_; if (!on_) return;
    const x = raiderX(t) + r.dx, z = 57 + r.dz; r.g.position.set(x, H(x, z), z); r.g.userData.walk(t * 1.9 + n, 1.4);
  }));
  // three first huts by the river (S1)
  const huts = [[-72, 74], [-63, 76.5], [-55, 73]].map(([x, z], n) => { const g = new THREE.Group(); g.position.set(x, H(x, z) - 0.3, z); scene.add(g);
    kit.box(g, [4, 2.8, 3.4], EARTH[n], [0, 0, 0]); kit.box(g, [0.5, 1.4, 0.1], 0, [0.6, 0, 1.72], { material: winM }); kit.box(g, [4.3, 0.25, 3.7], 0x8a6a48, [0, 2.8, 0]); return g; });
  huts.forEach(g => (g.visible = false));
  // ksar residents strolling in the alleys / on roofs
  const residents = [], rR = rng(41);
  houses.filter((h, n) => n % 5 === 0).forEach((h, n) => residents.push({ p: kit.person(scene, [h.x, h.top - 0.7, h.z], 1), h, ph: rR() * 6 }));
  on(t => residents.forEach(r => { r.p.visible = t >= T0(4) + 2.5; r.p.position.x = r.h.x + Math.sin(t * 0.7 + r.ph) * 1.6; r.p.position.y = r.h.top - 0.7 - 0.35 + Math.abs(Math.sin(t * 5 + r.ph)) * 0.06; }));

  // ---------------- building site A: rammed earth in formwork (S5-S7) ----------------
  const [AXs, , AZs] = SITE_A, LIFT = 0.65, NL = 5, WL = 9, WT = 1.0;
  const siteA = new THREE.Group(); siteA.position.set(AXs, H(AXs, AZs) - 0.2, AZs); scene.add(siteA);
  kit.box(siteA, [WL + 1.4, 0.4, WT + 0.8], 0x9a8f80, [0, -0.2, 0]);           // stone footing
  const lifts = [];
  for (let k = 0; k < NL; k++) lifts.push(kit.box(siteA, [WL, LIFT, WT], k % 2 ? 0xc68a5b : 0xbb7f50, [0, 0.2 + k * LIFT, 0], { unique: true }));
  const seams = [];
  for (let k = 1; k < NL; k++) seams.push(kit.box(siteA, [WL + 0.02, 0.05, WT + 0.02], 0x9c6640, [0, 0.2 + k * LIFT - 0.025, 0]));
  const form = new THREE.Group(); siteA.add(form);
  const boardM = kit.mat(0x9b7046);
  for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) kit.box(form, [WL + 0.6, 0.22, 0.1], 0, [0, k * 0.24, s * (WT / 2 + 0.06)], { material: boardM });
    for (let k = -2; k <= 2; k++) kit.box(form, [0.14, 1.0, 0.14], 0x6f4e30, [k * 2.1, -0.15, s * (WT / 2 + 0.2)]); }
  for (const s of [-1, 1]) kit.box(form, [0.1, 0.72, WT + 0.4], 0, [s * (WL / 2 + 0.05), 0, 0], { material: boardM });
  const rammers = [];
  for (let n = 0; n < 3; n++) { const g = new THREE.Group(); siteA.add(g); const p = kit.person(g, [0, 0, 0], 1); const pole = kit.box(g, [0.1, 1.9, 0.1], 0x7a5a3a, [0.35, 0.2, 0.15]); rammers.push({ g, p, pole, x: -3 + n * 3 }); }
  const pile = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.6, 7), kit.mat(0xb07a4c)); pile.position.set(-6.5, 0.8, 3.2); pile.castShadow = true; siteA.add(pile);
  const straw = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.9, 6), kit.mat(0xe2c56a)); straw.position.set(-4.2, 0.45, 4.3); siteA.add(straw);
  const carrier = { p: kit.person(siteA, [0, 0, 0], 1), basket: kit.box(siteA, [0.7, 0.4, 0.7], 0x8a6a40, [0, 0, 0]) };
  const bricks = [];
  for (let c = 0; c < 5; c++) for (let k = 0; k < 13; k++) bricks.push({ m: kit.box(siteA, [0.64, 0.26, WT * 0.92], c % 2 ? 0xd7a271 : 0xcf986a, [-WL / 2 + 0.36 + k * 0.69 + (c % 2) * 0.2, 0.2 + NL * LIFT + c * 0.3, 0]), c, k });
  const brickStack = [];
  for (let k = 0; k < 18; k++) brickStack.push(kit.box(siteA, [0.64, 0.26, 0.9], 0xd7a271, [6.5 + (k % 3) * 0.7, Math.floor(k / 3) * 0.28, -2.6]));
  solids.push(new THREE.Box3(V3(AXs - WL / 2 - 1, 0, AZs - 1.5), V3(AXs + WL / 2 + 1, 6, AZs + 1.5)));
  const lblRam = kit.label(scene, 'RAMMED EARTH', [0, 0, 0], 3), lblBrick = kit.label(scene, 'MUD BRICK', [0, 0, 0], 3);

  // ---------------- demo house B: heat, windows, rain, plaster, Gus (S8-S16) ----------------
  const [BXs, , BZs] = SITE_B, HW = 11, HD = 8, HH = 6.5, WTk = 1.3;
  const hb = new THREE.Group(); hb.position.set(BXs, H(BXs, BZs) - 0.3, BZs); scene.add(hb);
  const hMat = kit.mat(0xc98a5a, { unique: true, emissive: 0xff3a10, emissiveIntensity: 0 });
  const back = kit.box(hb, [HW, HH, WTk], 0, [0, 0, -HD / 2 + WTk / 2], { material: hMat });
  const left = kit.box(hb, [WTk, HH, HD], 0, [-HW / 2 + WTk / 2, 0, 0], { material: hMat });
  const right = kit.box(hb, [WTk, HH, HD], 0, [HW / 2 - WTk / 2, 0, 0], { material: hMat });
  const front = kit.box(hb, [HW, HH, WTk], 0, [0, 0, HD / 2 - WTk / 2], { material: hMat });
  const roof = new THREE.Group(); hb.add(roof);
  kit.box(roof, [HW, 0.6, HD], 0xb97c4f, [0, HH, 0]);
  for (let k = -4; k <= 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, HD - 0.4, 6), beamM); b.rotation.x = Math.PI / 2; b.position.set(k * 1.15, HH - 0.15, 0); roof.add(b); }
  const crenels = [];
  for (let k = -5; k <= 5; k += 1.25) for (const z of [HD / 2 - 0.4, -HD / 2 + 0.4]) crenels.push(kit.box(hb, [0.6, 0.8, 0.6], 0xc98a5a, [k, HH + 0.6, z]));
  for (const k of [-1, 1]) for (const z of [-1, 1]) { const m = new THREE.Mesh(taperGeo(2.0, 1.4, HH + 2.6), kit.mat(0xc48553)); m.position.set(k * (HW / 2), 0, z * (HD / 2)); m.castShadow = true; hb.add(m); }
  // interior
  const inside = new THREE.Group(); hb.add(inside);
  kit.box(inside, [6, 0.05, 3], 0xa8322e, [0, 0.02, -0.5]);
  const sitters = [kit.person(inside, [-1.6, 0, -0.8], 1), kit.person(inside, [1.4, 0, -1.2], 1)];
  // front windows (shrink in S11) and side windows
  const fWin = [-3, 0, 3].map(x => kit.box(hb, [1.7, 1.5, 0.12], 0, [x, 2.4, HD / 2 + 0.02], { material: winM }));
  // sun and moon
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xeef2ff, fog: false }));
  scene.add(sunBall, moon); sunBall.visible = moon.visible = false;
  // heat arrows: day = into the wall (absorbed), night = from walls into the room
  const arrowM = kit.mat(0xff5a1f, { unique: true, emissive: 0xff5a1f, emissiveIntensity: 0.8 });
  const mkArrow = () => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 6), arrowM); sh.position.y = -0.5; const hd = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 8), arrowM); hd.position.y = 0.2; g.add(sh, hd); hb.add(g); g.visible = false; return g; };
  const dayArrows = [], nightArrows = [];
  for (let n = 0; n < 8; n++) dayArrows.push({ g: mkArrow(), x: -4.5 + n * 1.3, side: n % 2 });
  for (let n = 0; n < 8; n++) nightArrows.push({ g: mkArrow(), y: 1.2 + (n % 3) * 1.4, s: n % 2 ? 1 : -1, ph: n * 0.37 });
  // ladder + climber (S11)
  const ladder = new THREE.Group(); hb.add(ladder); ladder.position.set(3, 0, HD / 2 + 1.6); ladder.rotation.x = -0.28;
  for (const s of [-1, 1]) kit.box(ladder, [0.1, 5.2, 0.1], 0x7a5a3a, [s * 0.4, 0, 0]);
  for (let k = 0; k < 9; k++) kit.box(ladder, [0.8, 0.07, 0.07], 0x7a5a3a, [0, 0.4 + k * 0.55, 0]);
  const climber = kit.person(hb, [3, 0, HD / 2 + 1.6], 1);
  ladder.visible = climber.visible = false;
  // rain: cloud + drops + streaks + falling chunks
  const cloud = new THREE.Group(); scene.add(cloud); cloud.visible = false;
  const rCl = rng(12);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5 + rCl() * 2.2, 0), kit.mat(0x7d8590)); m.position.set((rCl() - 0.5) * 20, (rCl() - 0.5) * 2.5, (rCl() - 0.5) * 10); cloud.add(m); }
  const NDROP = 420, drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), kit.mat(0xbfd8ee, { unique: true, emissive: 0x9fc0e0, emissiveIntensity: 0.4 }), NDROP);
  drops.castShadow = false; scene.add(drops); drops.visible = false;
  const dropSeed = []; const rD = rng(77); for (let n = 0; n < NDROP; n++) dropSeed.push([(rD() - 0.5) * 30, rD() * 14, (rD() - 0.5) * 20 + 2, 0.6 + rD() * 0.5]);
  const _d = new THREE.Object3D();
  const streakM = kit.mat(0x9a6440, { unique: true });
  const streaks = [];
  for (let n = 0; n < 11; n++) streaks.push(kit.box(hb, [0.5 + (n % 3) * 0.2, 1, 0.08], 0, [-5 + n * 1.0, HH, HD / 2 + 0.08], { material: streakM }));
  for (let n = 0; n < 6; n++) { const m = kit.box(hb, [0.08, 1, 0.5], 0, [HW / 2 + 0.08, HH, -3 + n * 1.2], { material: streakM }); streaks.push(m); }
  streaks.forEach(s => (s.visible = false));
  const chunks = [];
  for (let n = 0; n < 7; n++) chunks.push(kit.box(hb, [0.5, 0.4, 0.5], 0xb57a4c, [-4 + n * 1.3, HH + 0.6, HD / 2 - 0.4]));
  // plaster: fresh coat sweeps across the front, workers fling mud
  const coatM = kit.mat(0xd9a676, { unique: true });
  const coat = kit.box(hb, [HW, HH, 0.1], 0, [0, 0, HD / 2 + 0.12], { material: coatM }); coat.visible = false;
  for (let y = 0.65; y < HH; y += 0.65) { kit.box(coat, [HW, 0.07, 0.06], 0xa86d45, [0, y - HH / 2, 0.06]); kit.box(front, [HW, 0.07, 0.06], 0xa86d45, [0, y - HH / 2, WTk / 2 + 0.02]); }
  { const rS = rng(61); for (let n = 0; n < 26; n++) kit.box(coat, [0.5 + rS() * 0.7, 0.35 + rS() * 0.4, 0.05], rS() > 0.5 ? 0xc48f60 : 0xe6b888, [-HW / 2 + rS() * HW, (rS() - 0.5) * (HH - 0.8), 0.07]); }
  const plasterers = [-3.5, 0.5, 4].map(x => kit.person(hb, [x, 0, HD / 2 + 1.4], 1));
  const blobs = [];
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), kit.mat(0x8f5a36)); m.castShadow = true; hb.add(m); m.visible = false; blobs.push({ m, n }); }
  const scaffold = new THREE.Group(); hb.add(scaffold);
  for (const x of [-5, -1.5, 2, 5.2]) kit.box(scaffold, [0.16, 4.2, 0.16], 0x8a6a48, [x, 0, HD / 2 + 0.9]);
  kit.box(scaffold, [10.8, 0.12, 0.9], 0x9b7046, [0, 2.4, HD / 2 + 0.75]);
  scaffold.visible = false;
  solids.push(new THREE.Box3(V3(BXs - HW / 2 - 1.5, 0, BZs - HD / 2 - 1.5), V3(BXs + HW / 2 + 1.5, HH + 4, BZs + HD / 2 + 2.5)));
  const lblHot = kit.label(scene, 'SCORCHING DAYS', [0, 0, 0], 3), lblCold = kit.label(scene, 'CHILLY NIGHTS', [0, 0, 0], 3);
  const lblMass = kit.label(scene, 'THERMAL MASS', [0, 0, 0], 3), lblWin = kit.label(scene, 'TINY WINDOWS', [0, 0, 0], 3);
  const lblNever = kit.label(scene, 'NEVER FINISHED', [0, 0, 0], 3);

  // Gus (gag at house B in S16, finale on the agadir in S20)
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const gusLedge = V3(BXs - 1.6, hb.position.y + 2.52, BZs + HD / 2 + 0.75);
  const gusCoat = new THREE.Group(); scene.add(gusCoat); gusCoat.visible = false;
  { const m = kit.box(gusCoat, [3.0, 1.45, 1.4], 0x8f5a36, [0, 0, 0]); for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), kit.mat(0x8f5a36)); b.position.set(-1.35 + k * 0.45, 1.45 + (k % 2) * 0.1, 0.4); gusCoat.add(b); } }
  gusCoat.position.copy(gusLedge).add(V3(0.3, 0, 0.1));
  const mmf = kit.bubble(scene, 'Mmmf!', [0, 0, 0], 1.3); mmf.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.8); nextB.visible = false;

  // sack carriers to the agadir (S17)
  const sackers = [];
  for (let n = 0; n < 7; n++) { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1); kit.box(g, [0.6, 0.45, 0.45], 0xe8d7a8, [0, 1.75, 0]); sackers.push({ g, ph: n / 7 }); }
  const sackPath = [V3(-14, 0, 40), V3(-11, 0, 28), V3(-6, 0, 19), V3(-2, 0, 11), V3(0, 0, 8)];

  // titles + counters
  const lblCaravan = kit.label(scene, 'CARAVAN ROUTE', [0, 0, 0], 3), lblWarn = kit.label(scene, 'RAIDERS!', [0, 0, 0], 3, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblKsar = kit.label(scene, 'KSAR', [0, 0, 0], 3), lblAgadir = kit.label(scene, 'AGADIR', [0, 0, 0], 3);
  const lbl17 = kit.label(scene, '17TH CENTURY', [0, 0, 0], 3), lbl87 = kit.label(scene, 'WORLD HERITAGE · 1987', [0, 0, 0], 3);
  const title = kit.label(scene, 'AÏT BENHADDOU', [0, 0, 0], 3), sub = kit.label(scene, 'Morocco', [0, 0, 0], 3);
  const HUDS = [lblCaravan, lblWarn, lblKsar, lblRam, lblBrick, lblHot, lblCold, lblMass, lblWin, lblNever, lblWide, lblSlim, lblAgadir, lbl17, lbl87, title, sub];
  HUDS.forEach(s => (s.visible = false));

  // ---------------- night helper ----------------
  const dayBgHolder = { tex: scene.background };
  const nightCol = new THREE.Color('#34467a'), dayCol = new THREE.Color(P.sky), fogDay = new THREE.Color(P.skyHorizon), fogNight = new THREE.Color('#2a3656');
  const nightK = t => {
    const a = (s0, s1, r0) => (t >= s0 && t < s1 ? prog(t, r0, 0.5) : 0);
    return Math.max(a(T0(8), T0(9), T0(8) + D(8) * 0.5), a(T0(10), T0(11), T0(10) + D(10) * 0.52));
  };

  // ---------------- timeline ----------------
  on(t => {
    // night / golden
    const nk = nightK(t);
    if (scene.background && scene.background.isTexture) dayBgHolder.tex = scene.background;
    if (nk > 0) {
      scene.background = dayCol.clone().lerp(nightCol, nk); scene.fog.color.copy(fogDay).lerp(fogNight, nk);
      hemi.intensity = 1.5 - 0.5 * nk; sun.intensity = 2.6 * (1 - 0.45 * nk);
    } else {
      scene.background = dayBgHolder.tex; sun.intensity = 2.6;
      if (t < T0(19) - 0.3) { scene.fog.color.copy(fogDay); hemi.intensity = 1.5; }
      setGolden(prog(t, T0(19) - 0.3, 1.6));
    }

    // S1 huts
    huts.forEach((g, n) => { g.visible = t >= T0(1) + 0.3 + n * 0.35; if (g.visible) pop(g, t, T0(1) + 0.3 + n * 0.35, 0.5); });
    // S3 labels
    hudPop(lblCaravan, t, T0(3) + 0.4, T0(4), 0, 0.66, 0.085);
    hudPop(lblWarn, t, (at(/raiders/i, T0(3)) ?? T0(3) + 3.5), T0(4), 0, -0.62, 0.095);
    // S4 ksar rises in a wave up the hill, wall after
    const wave = t < T0(4) ? -1 : (t - T0(4) - 0.2) / (D(4) * 0.62);
    houses.forEach(h => { const k = clamp((wave - h.order * 0.8) / 0.2); h.g.visible = k > 0; if (k > 0) h.g.scale.set(1, Math.max(0.01, ease.back(k)), 1); });
    const wk = prog(t, T0(4) + D(4) * 0.55, 1.1, ease.out);
    wallG.visible = wk > 0; wallG.scale.y = Math.max(0.01, wk);
    wallSeg.forEach(s => { s.m.position.y = s.lo + (s.hi - s.lo) / 2; });
    hudPop(lblKsar, t, (at(/ksar|sar/i, T0(4)) ?? T0(4) + 3.5), T0(5), 0, 0.66, 0.11);
    // featured tower: present after S4 except it re-grows in S15
    const ftk = t < T0(15) ? wk : prog(t, T0(15) + 0.25, 2.4, ease.out);
    fTower.visible = ftk > 0; fTower.scale.y = Math.max(0.01, ftk);
    const showDims = t >= T0(15) + 2.4 && t < T0(16);
    kit.growRod(fWide, showDims ? prog(t, T0(15) + 2.4, 0.5) : 0); kit.growRod(fSlim, showDims ? prog(t, T0(15) + 3.1, 0.5) : 0);
    hudPop(lblSlim, t, T0(15) + 3.1, T0(16), 0, 0.66, 0.085);
    hudPop(lblWide, t, T0(15) + 2.4, T0(16), 0, -0.64, 0.085);

    // S5-S7 rammed earth
    const lk = clamp((t - (T0(6) + 0.3)) / (D(6) - 0.6)) * NL;        // lifts done (fractional)
    const doneL = t < T0(5) ? 0 : t >= T1(6) ? NL : Math.floor(lk), frac = t < T0(6) ? 0 : t >= T1(6) ? 0 : lk - Math.floor(lk);
    lifts.forEach((m, k) => { const s = k < doneL ? 1 : k === doneL ? Math.max(0.001, Math.ceil(frac * 3) / 3 * (0.6 + 0.4 * frac)) : 0.001; m.visible = s > 0.002; m.scale.y = s; m.position.y = 0.2 + k * LIFT + LIFT * s / 2; });
    seams.forEach((m, k) => (m.visible = k + 1 < doneL + (frac > 0.05 ? 1 : 0)));
    const formY = 0.2 + Math.min(doneL, NL - 1) * LIFT + 0.12;
    form.visible = t < T0(7) + 0.4; form.position.y = t < T0(7) ? formY : formY + 6 * prog(t, T0(7), 0.4, ease.in);
    const curTop = 0.2 + (doneL + frac) * LIFT;
    rammers.forEach((r, n) => { r.g.visible = t < T0(7); const bob = Math.abs(Math.sin(t * 7 + n * 1.3)); r.g.position.set(r.x + Math.sin(t * 0.8 + n) * 0.6, curTop, 0); r.pole.position.y = 0.2 + bob * 0.45; r.p.position.y = bob * 0.05; });
    { const u = ((t * 0.35) % 1), a = V3(-6.0, 0, 2.6), b = V3(-1.5, 0, 1.3), p = u < 0.5 ? a.clone().lerp(b, u * 2) : b.clone().lerp(a, (u - 0.5) * 2);
      carrier.p.position.copy(p); carrier.basket.position.set(p.x, 1.78, p.z); carrier.basket.visible = u < 0.5; }
    bricks.forEach((b, n) => { const ta = T0(7) + 0.5 + n * (D(7) * 0.75 / bricks.length); b.m.visible = t >= ta; if (b.m.visible) { const k = prog(t, ta, 0.25, ease.out); b.m.position.y = 0.2 + NL * LIFT + b.c * 0.3 + 0.13 + 1.5 * (1 - k); } });
    hudPop(lblRam, t, T0(7) + 0.2, T0(8), 0, -0.64, 0.085);
    hudPop(lblBrick, t, T0(7) + 1.2, T0(8), 0, 0.66, 0.085);

    // S8-S16 house B
    const cut = t >= T0(8) && t < T0(11);
    front.visible = !cut; fWin.forEach(w => (w.visible = !cut));
    inside.visible = cut;
    sitters.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 3 + n)) * 0.05; });
    // sun / moon arcs
    const arcU = t >= T0(8) && t < T0(9) ? clamp((t - T0(8)) / (D(8) * 0.55)) : t >= T0(10) && t < T0(11) ? clamp((t - T0(10)) / (D(10) * 0.55)) : -1;
    sunBall.visible = arcU >= 0 && arcU < 1 && nk < 0.5;
    if (sunBall.visible) sunBall.position.set(BXs + lerp(-13, 13, arcU), hb.position.y + 9.5 + Math.sin(arcU * Math.PI) * 4, BZs - 9);
    moon.visible = nk > 0.5; if (moon.visible) moon.position.set(BXs + 8 - 4 * nk, hb.position.y + 11.5, BZs - 9);
    // heat in walls
    const heat = t >= T0(8) && t < T0(9) ? (nk > 0 ? 0 : 0.25 * arcU) : t >= T0(10) && t < T0(11) ? (nk > 0 ? 0.9 * (1 - nk * 0.7) : 0.9 * arcU) : 0;
    hMat.emissiveIntensity = heat * 0.55;
    dayArrows.forEach((a, n) => { const show = t >= T0(10) && t < T0(11) && nk === 0; a.g.visible = show; if (!show) return;
      const u = ((t - T0(10)) * 0.9 + n * 0.13) % 1; a.g.position.set(a.x, HH + 3 - u * 2.8, a.side ? -HD / 2 + 0.6 : HD / 2 - 0.6 + 0.0); a.g.rotation.set(Math.PI, 0, 0); a.g.visible = show && a.side === 1; });
    nightArrows.forEach(a => { const show = t >= T0(10) && t < T0(11) && nk > 0.3; a.g.visible = show; if (!show) return;
      const u = ((t - T0(10)) * 0.8 + a.ph) % 1; a.g.position.set(a.s * (HW / 2 - WTk - 0.3 - u * 2.2), a.y, -0.5); a.g.rotation.set(0, 0, a.s * Math.PI / 2); });
    hudPop(lblHot, t, T0(8) + 0.5, T0(8) + D(8) * 0.5, 0, 0.66, 0.085);
    hudPop(lblCold, t, T0(8) + D(8) * 0.55, T0(9), 0, 0.66, 0.085);
    hudPop(lblMass, t, T0(10) + 0.4, T0(11), 0, 0.66, 0.085);
    // S11 windows shrink, climber
    const wsk = t < T0(11) ? 0 : prog(t, T0(11) + 0.9, 0.7, ease.inOut);
    fWin.forEach(w => w.scale.set(1 - 0.75 * wsk, 1 - 0.55 * wsk, 1));
    const climbOn = t >= T0(11) && t < T0(12); ladder.visible = climbOn; climber.visible = climbOn;
    if (climbOn) { const up = prog(t, T0(11), 1.0, ease.out), down = prog(t, T0(11) + 2.1, 0.6, ease.in); const y = 2.6 * up * (1 - down); climber.position.set(3, y, HD / 2 + 1.6 - y * 0.28); climber.rotation.z = Math.sin(t * 10) * 0.08 * (wsk > 0.5 ? 1 : 0); }
    hudPop(lblWin, t, T0(11) + 0.5, T0(12), 0, 0.66, 0.085);
    // S12 rain erodes, S13 plaster
    const rainOn = t >= T0(12) - 0.1 && t < T0(13) + 0.6;
    cloud.visible = t >= T0(12) - 0.1 && t < T0(13) + 1.2; cloud.position.set(BXs + (t < T0(13) ? 0 : 30 * prog(t, T0(13), 1.2, ease.in)), hb.position.y + 17 + Math.sin(t * 2) * 0.3, BZs + 2);
    drops.visible = rainOn;
    if (rainOn) { for (let n = 0; n < NDROP; n++) { const [x, y0, z, v] = dropSeed[n]; const y = ((y0 - (t * 22 * v)) % 15 + 15) % 15; _d.position.set(BXs + x, hb.position.y + y, BZs + z); _d.updateMatrix(); drops.setMatrixAt(n, _d.matrix); } drops.instanceMatrix.needsUpdate = true; }
    const erode = t < T0(12) ? 0 : clamp((t - T0(12) - 0.3) / (D(12) - 0.3));
    const plast = t < T0(13) ? 0 : clamp((t - T0(13) - 0.3) / (D(13) * 0.8));
    streaks.forEach((s, n) => { const L = (1.5 + (n % 4) * 0.9) * erode; s.visible = L > 0.05 && t < T0(14) && (s.position.z > HD / 2 ? (s.position.x + HW / 2) / HW > plast : true); s.scale.y = Math.max(0.01, L); s.position.y = hb.position.y * 0 + HH - L / 2 - 0.05; });
    crenels.forEach((c, n) => { const k = n % 3 === 0 ? erode * (1 - plast) : 0; c.scale.y = Math.max(0.05, 1 - 0.8 * k); });
    chunks.forEach((c, n) => { const ta = T0(12) + 0.8 + n * 0.35; const f = clamp((t - ta) / 0.8); c.visible = t >= ta && f < 1 && t < T0(13); c.position.y = HH + 0.6 - 9 * f * f; c.position.z = HD / 2 - 0.4 + f * 1.2; c.rotation.x = f * 4; });
    coat.visible = t >= T0(13) && t < T0(17); coat.scale.x = Math.max(0.01, t >= T0(14) ? 1 : plast); coat.position.x = -HW / 2 + HW * coat.scale.x / 2;
    scaffold.visible = t >= T0(13) && t < T0(17);
    plasterers.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(17); p.position.x = (n === 1 ? lerp(-4.5, 4.5, plast) : [-3.5, 0.5, 4][n]); p.rotation.z = Math.sin(t * 6 + n) * 0.12; });
    blobs.forEach(b => { const per = 0.55, u = ((t - T0(13)) / per + b.n * 0.37) % 1, w = b.n % 3; const showS13 = (t >= T0(13) && t < T0(14)) || (t >= T0(16) && t < T0(16) + 1.5) || (t >= T0(16) + 2.7 && t < T0(17)); const showS16 = t >= T0(16) + 1.5 && t < T0(16) + 2.6;
      b.m.visible = showS13 || showS16; if (!b.m.visible) return;
      const from = V3(plasterers[w].position.x, 1.7, HD / 2 + 1.4), to = showS16 ? V3(gusLedge.x - BXs + 0.3, 3.2, HD / 2 + 0.8) : V3(plasterers[w].position.x + 0.6, 2 + (b.n % 3) * 1.2, HD / 2 + 0.2);
      const uu = showS16 ? clamp((t - (T0(16) + 1.5 + b.n * 0.09)) / 0.45) : u;
      b.m.visible = b.m.visible && uu > 0 && uu < 1;
      b.m.position.copy(from.clone().lerp(to, uu)); b.m.position.y += Math.sin(uu * Math.PI) * 1.2; });
    hudPop(lblNever, t, T0(13) + D(13) * 0.45, T0(14), 0, 0.66, 0.09);

    // S16 Gus gag + S20 finale
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16), 1.5, ease.out);
      gus.position.set(gusLedge.x + lerp(14, 0, k), gusLedge.y + lerp(7, 0, k) + Math.sin(k * Math.PI) * 2.5, gusLedge.z + lerp(6, 0, k) + Math.sin(k * Math.PI * 2) * 2); gus.rotation.y = lerp(-2.2, -1.25, k) + (t > T0(16) + 2.2 ? Math.sin(t * 9) * 0.6 : 0);
      gus.userData.flap(t, k < 0.98 || (t > T0(16) + 1.9 && t < T0(16) + 2.3));
    } else if (t >= T0(19) + 1.2) {
      gOn = true; const k = prog(t, T0(19) + 1.2, 1.6, ease.out);
      gus.position.set(gusSpot.x + lerp(14, 0, k), gusSpot.y + lerp(9, 0, k), gusSpot.z + lerp(12, 0, k)); gus.rotation.y = 2.3 + Math.sin(t * 2.6) * 0.25 * (k > 0.98); gus.userData.flap(t, k < 0.98 || (t > T0(20) && Math.sin((t - T0(20)) * 4.5) > -0.1));
      gus.scale.setScalar(t >= T0(20) ? 1.6 : 1.3);
    }
    if (t < T0(19)) gus.scale.setScalar(1.3);
    gus.visible = gOn;
    const coatK = prog(t, T0(16) + 2.1, 0.5, ease.back);
    gusCoat.visible = t >= T0(16) + 2.1 && t < T0(17); if (gusCoat.visible) gusCoat.scale.set(1, Math.max(0.01, coatK), 1);
    mmf.position.copy(gusLedge).add(V3(0.9, 2.2, 0.4)); vis(mmf, t, T0(16) + 2.7, T0(17)); if (mmf.visible) pop(mmf, t, T0(16) + 2.7);
    nextB.position.copy(gusSpot).add(V3(-0.9, 1.35, 1.1)); vis(nextB, t, T0(20) + 0.3, 1e9); if (nextB.visible) pop(nextB, t, T0(20) + 0.3);

    // S17 agadir rises, sacks carried up
    const ak = t < T0(17) ? 0 : prog(t, T0(17) + 0.3, 1.8, ease.out);
    agadir.visible = ak > 0; agadir.scale.y = Math.max(0.01, ak);
    sackers.forEach((s, n) => { s.g.visible = t >= T0(17) && t < T0(19); if (!s.g.visible) return; const u = ((t - T0(17)) * 0.07 + s.ph) % 1;
      const seg = Math.min(3, Math.floor(u * 4)), f = u * 4 - seg, p = sackPath[seg].clone().lerp(sackPath[seg + 1], f);
      s.g.position.set(p.x + (n % 2) * 1.2, maxTopNear(p.x, p.z, 1.5) > H(p.x, p.z) + 1 ? H(p.x, p.z) : H(p.x, p.z), p.z); s.g.rotation.y = Math.PI / 2 + 0.3; });
    hudPop(lblAgadir, t, (at(/agadir/i, T0(17)) ?? T0(17) + 3), T0(18), 0, 0.66, 0.1);
    // S18 history labels
    hudPop(lbl17, t, (at(/17|seventeenth/i, T0(18)) ?? T0(18) + 1.5), T0(19), 0, 0.66, 0.085);
    hudPop(lbl87, t, (at(/1987|nineteen/i, T0(18)) ?? T0(18) + 4.5), T0(19), 0, -0.64, 0.075);
    // S19 reveal titles (upper third, clear of the caption band)
    hudPop(title, t, T0(19) + 0.6, T0(20), 0, 0.7, 0.13);
    hudPop(sub, t, T0(19) + 1.1, T0(20), 0, 0.4, 0.07);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const A = V3(AXs, siteA.position.y, AZs), B = V3(BXs, hb.position.y, BZs);
  const cxAt = t => cX(t, caravan[2].off);
  // S0 hook: low fast run along the riverbed through the palms toward the hill
  dir.follow(0, (t, u) => { const x = lerp(-250, -120, u); return { pos: [x, 4.2 + 2.5 * u, 89 - 6 * u], look: [x + 40, 3 + 4 * u, 70 - 12 * u] }; });
  // S1-S2 huts, raiders crest the plain behind them
  dir.follow(T0(1), (t, u) => { const x = lerp(-104, -44, u); return { pos: [x, 4.6, 87], look: [lerp(-78, -58, u), 2.2, 70] }; });
  // S3 tracking alongside the caravan
  dir.follow(T0(3), (t, u) => { const x = cxAt(t) + lerp(12, -17, u); return { pos: [x, H(x, 72) + 3.2, 72.5], look: [x - 7, H(x, 58) + 2.2, 56] }; });
  // S4 crane up as the ksar rises
  dir.add({ t0: T0(4), from: { pos: [-118, 16, 128], look: [-10, 10, 10] }, to: { pos: [-70, 52, 112], look: [0, 18, 0] }, drift: 0.25, push: 0.05 });
  // S5-S6 dive to the formwork, then circle it
  dir.follow(T0(5), (t, u) => {
    const tDive = T0(6) + 0.3; const d = clamp((t - T0(5)) / (tDive - T0(5)));
    const a = -0.85 - 0.8 * clamp((t - T0(5)) / (T1(6) - T0(5))), r = lerp(17, 9.5, ease.out(d)), h = lerp(7, 3.6, ease.out(d));
    const ty = siteA.position.y + 0.2 + clamp((t - (T0(6) + 0.3)) / (D(6) - 0.6)) * NL * LIFT;
    return { pos: [AXs + Math.sin(a) * r, siteA.position.y + h, AZs + Math.cos(a) * r], look: [AXs + 2, ty * 0.6 + 1.4, AZs] };
  });
  // S7 bricks on top
  dir.add({ t0: T0(7), from: { pos: [AXs - 9, A.y + 3.5, AZs + 9.5], look: [AXs - 1, A.y + 3.0, AZs] }, to: { pos: [AXs + 7, A.y + 5.5, AZs + 9], look: [AXs + 1, A.y + 3.0, AZs] }, push: 0.05, drift: 0.1 });
  // S8 cutaway, sun arcs
  dir.add({ t0: T0(8), orbit: { center: [BXs, B.y, BZs], radius: 18, radius2: 15, height: 11.5, height2: 8.5, a0: 1.0, a1: -1.15, lookY: 3.2 }, ease: ease.linear, push: 0, drift: 0 });
  // S9-S10 close on the thick wall, then pull round
  dir.add({ t0: T0(9), orbit: { center: [BXs, B.y, BZs], radius: 15, radius2: 12, height: 11.5, height2: 8.5, a0: -1.4, a1: 1.0, lookY: 2.4 }, ease: ease.linear, push: 0, drift: 0 });
  // S11 tiny windows + climber
  dir.add({ t0: T0(11), from: { pos: [BXs + 17, B.y + 3, BZs + 7.5], look: [BXs + 3, B.y + 2.6, BZs + 4] }, to: { pos: [BXs - 8, B.y + 6.5, BZs + 15], look: [BXs + 2, B.y + 2.6, BZs + 4] }, ease: ease.linear, push: 0.1, drift: 0.25 });
  // S12-S13 rain then plaster, slow orbit
  dir.add({ t0: T0(12), orbit: { center: [BXs, B.y, BZs], radius: 19, radius2: 15, height: 9, height2: 5.5, a0: 1.15, a1: -0.85, lookY: 3.5 }, ease: ease.linear, push: 0, drift: 0 });
  // S14 skim the rooftops up the hill
  dir.follow(T0(14), (t, u) => { const x = lerp(-30, -14, u), z = lerp(60, 34, u); const y = Math.max(maxTopNear(x, z, 10), maxTopNear(x + 3, z - 8, 8)) + 3.2; return { pos: [x, y, z], look: [x + 6, y - 5, z - 20] }; });
  // S15 the featured tower grows
  dir.add({ t0: T0(15), orbit: { center: [FX, FY, FZ], radius: 24, radius2: 17, height: 7, height2: 13, a0: -1.35, a1: 0.8, lookY: 8.5 }, ease: ease.linear, push: 0, drift: 0 });
  // S16 Gus gets plastered
  dir.add({ t0: T0(16), from: { pos: [gusLedge.x + 7, gusLedge.y + 1.9, gusLedge.z + 5.2], look: [gusLedge.x, gusLedge.y + 1.0, gusLedge.z] }, to: { pos: [gusLedge.x - 2.8, gusLedge.y + 1.4, gusLedge.z + 4.3], look: [gusLedge.x, gusLedge.y + 1.1, gusLedge.z] }, ease: ease.linear, push: 0, drift: 0.2 });
  // S17 agadir orbit
  dir.add({ t0: T0(17), orbit: { center: [0, AY, 0], radius: 44, radius2: 34, height: 22, height2: 15, a0: 0.9, a1: -0.15, lookY: 5 }, push: 0, drift: 0 });
  // S18 orbit the whole ksar
  dir.add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 150, radius2: 118, height: 62, height2: 44, a0: -0.55, a1: 0.55, lookY: 14 }, push: 0, drift: 0 });
  // S19 golden reveal: rise from the riverbank palms
  dir.add({ t0: T0(19), from: { pos: [35, 8, 135], look: [5, 14, 20] }, to: { pos: [-20, 38, 118], look: [0, 22, 0] }, ease: ease.cruise, push: 0, drift: 0.1 });
  // S20 Gus on the agadir parapet, camera pushes toward him
  dir.add({ t0: T0(20), from: { pos: [gusSpot.x - 7.0, gusSpot.y + 3.0, gusSpot.z - 2.4], look: [gusSpot.x + 0.1, gusSpot.y - 0.45, gusSpot.z + 0.1] }, to: { pos: [gusSpot.x - 3.0, gusSpot.y + 2.2, gusSpot.z - 4.9], look: [gusSpot.x + 0.1, gusSpot.y + 0.25, gusSpot.z + 0.1] }, ease: ease.linear, push: 0, drift: 0.35 });

  dir.punch([T0(2), T0(5), T0(9), T0(14), at(/raiders/i, T0(3)), at(/never/i, T0(13)), at(/plastered/i, T0(16)), at(/seventeenth|17/i, T0(18)), at(/1987|nineteen/i, T0(18)), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // camera clearance self-check (terrain + solids)
  const dur = timing.duration, bad = [];
  for (let t = 0; t < dur; t += 0.1) {
    dir.apply(t); const p = camera.position;
    if (p.y < H(p.x, p.z) + 1.2) bad.push(`${t.toFixed(1)} terrain`);
    for (const b of solids) if (b.containsPoint(p)) { bad.push(`${t.toFixed(1)} solid`); break; }
  }
  if (bad.length) console.error('camera clearance warnings: ' + bad.join(', '));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.3, T0(3) + 0.4, T0(7) + 0.2, T0(8) + 0.5, T0(10) + 0.4, T0(11) + 0.5, T0(15) + 2.4, T0(19) + 0.6, T0(20) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(16) + 2.1, type: 'thud' }, { t: T0(17) + 2.0, type: 'thud' }, { t: T0(9), type: 'ding' });

  console.error(`ait-benhaddou: ${houses.length} houses, ${palms.length} palms`);
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}
