// Bailong Elevator — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Cliff face faces +Z, valley floor y = 0, plateau (Yuanjiajie) y = 326.
// Lower 154 m: shaft bored inside a rock buttress ("plinth"); upper 172 m: open steel frame bolted to the cliff.
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { relief, rockBlock, pillar, forest, bushes, withFollow, withBandGuard, setRod, bus } from './lib.js';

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
  const sIdx = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 <= t + 1e-6) i = k; return i; };
  scene.fog.near = 450; scene.fog.far = 2200;

  const TOP = 326, PY = 154;                    // plateau height, plinth (rock buttress) top
  const FX = 13, FZ0 = 6, FZ1 = 26, FY1 = 330;  // steel frame: |x|<13, z 6..26, y 154..330
  const CZ = 16, CARX = [-8, 0, 8], CH = 7;     // cars: centre z, x positions, height (two decks)

  // ---------- geometry helpers (merged meshes keep the draw-call count low) ----------
  const bg = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const rg = (a, b, r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(r, r, len, 6); g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(A.x, A.y, A.z);
    return g;
  };
  const merged = (parent, geos, material) => { const m = new THREE.Mesh(mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g)), material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // ---------------- world: valley, cliff, pillars, forest ----------------
  kit.plane(scene, [4000, 4000], 0x8fc46e, [0, 0, 0]);
  const massif = rockBlock(scene, [-220, 220], [0, TOP], [-420, 0], 1, 8);
  const plinth = rockBlock(scene, [-45, 45], [0, PY], [-6, 32], 2, 6);
  plinth.material = plinth.material.clone(); plinth.material.transparent = true;

  // bushes clinging to the faces
  const rb = rng(21), bl = [];
  for (let n = 0; n < 1100 && bl.length < 640; n++) {
    const x = -214 + rb() * 428, y = 8 + rb() * 312;
    if (Math.abs(x) < 24) continue;
    if (x > 50 && x < 160) { bl.push([x, y, -relief(x, y, 1) + 0.1, 0.6 + rb() * 0.6]); continue; }
    bl.push([x, y, -relief(x, y, 1) + 0.5, 1.4 + rb() * 2.2]);
  }
  bushes(scene, bl); const bl2 = [];
  for (let n = 0; n < 160; n++) {
    const x = -42 + rb() * 84, y = 6 + rb() * 144;
    if (Math.abs(x) < 12 && y < 16) continue;
    bl2.push([x, y, 32 - relief(x, y, 2) + 0.5, 1.2 + rb() * 1.8]);
  }
  const plinthBush = bushes(scene, bl2);

  // pillars (the sandstone "forest"): kept out of the stage area and the road
  const pillars = [], rp = rng(31);
  const okP = (x, z, r) => !(Math.abs(x) < 250 && z < 430 && z > -440) && Math.abs(z - 130) > r + 30 && !pillars.some(q => Math.hypot(q.top[0] - x, q.top[2] - z) < q.r + r + 14);
  for (let n = 0; n < 500 && pillars.length < 46; n++) {
    let x, z, y0 = 0, h;
    const zone = n % 3;
    if (zone === 0) { x = (rp() < 0.5 ? -1 : 1) * (270 + rp() * 260); z = -160 + rp() * 820; h = 170 + rp() * 170; }
    else if (zone === 1) { x = -650 + rp() * 1300; z = 440 + rp() * 520; h = 150 + rp() * 200; }
    else { x = -520 + rp() * 1040; z = -760 + rp() * 300; h = 360 + rp() * 90; }
    const r = 14 + rp() * 20;
    if (!okP(x, z, r)) continue;
    pillars.push(pillar(scene, x, z, y0 - 4, h + 4, r, n));
  }

  // trees: valley floor + plateau + pillar caps
  const trees = [], rt = rng(7);
  const pillarHit = (x, z) => pillars.some(q => Math.hypot(q.top[0] - x, q.top[2] - z) < q.r + 3);
  for (let x = -640; x < 640; x += 9) for (let z = 36; z < 940; z += 9) {
    const jx = x + rt() * 8, jz = z + rt() * 8;
    if ((Math.abs(jx) < 60 && jz < 106) || (jx > 52 && jx < 135 && jz < 116) || Math.abs(jz - 130) < 9 || (jx > 40 && jx < 165 && jz < 44) || pillarHit(jx, jz)) continue;
    if (rt() > 0.42) continue;
    trees.push([jx, 0, jz, 2.6 + rt() * 2.4]);
  }
  for (let x = -212; x < 212; x += 8) for (let z = -410; z < -6; z += 8) {
    const jx = x + rt() * 7, jz = z + rt() * 7;
    if (Math.abs(jx) < 34 && jz > -78) continue;
    if (rt() > 0.5) continue;
    trees.push([jx, TOP, jz, 2.4 + rt() * 2]);
  }
  pillars.forEach((q, n) => { for (let k = 0; k < 5; k++) { const a = k * 1.3 + n, rr = q.r * 0.4 * ((k % 3) / 2); trees.push([q.top[0] + Math.cos(a) * rr, q.top[1] + q.r * 0.25, q.top[2] + Math.sin(a) * rr, 2.6 + (k % 2)]); } });
  forest(scene, trees);

  // ---------------- base: plaza, portal, road, buses, crowd ----------------
  kit.box(scene, [116, 0.4, 72], 0xd9d4cb, [0, 0, 68]);
  kit.box(scene, [1400, 0.3, 10], 0x5b6066, [0, 0, 130]);
  kit.box(scene, [80, 0.3, 56], 0x6a6f75, [93, 0, 82]);
  // tunnel portal into the buttress (the lower shaft)
  kit.box(scene, [18, 11, 9], 0xf0ece2, [0, 0, 29.5]);
  kit.box(scene, [12, 8, 9.4], 0x2a2622, [0, 0, 29.6]);
  kit.box(scene, [21, 1.6, 10], 0x8c3a2e, [0, 11, 29.5]);
  for (const s of [-1, 1]) { kit.box(scene, [6, 4, 5], 0xf0ece2, [s * 30, 0, 44]); kit.box(scene, [7, 0.8, 6], 0x8c3a2e, [s * 30, 4, 44]); }
  for (let n = 0; n < 6; n++) { const b = bus(kit, scene, [0xf2f2ee, 0x4f8fd6, 0xe86a5c][n % 3]); b.position.set(72 + (n % 3) * 14, 0.2, 68 + Math.floor(n / 3) * 20); b.rotation.y = Math.PI / 2; }
  const traffic = [];
  for (let n = 0; n < 12; n++) {
    const g = n < 4 ? bus(kit, scene, [0xf2f2ee, 0x6cc3a0, 0x4f8fd6, 0xe86a5c][n]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    traffic.push({ g, x0: n * 115, v: (n % 2 ? 1 : -1) * (10 + (n % 3) * 2.5), lane: n % 2 ? 2.4 : -2.4 });
  }
  on(t => traffic.forEach(c => { const x = -700 + (((c.x0 + c.v * t) % 1400) + 1400) % 1400; c.g.position.set(x, 0.2, 130 + c.lane); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  const crowd = kit.crowd(scene, 130, [-42, 54, 42, 92], 0.2, 3);
  crowd.forEach((p, n) => { p.userData.home = p.position.clone(); });

  // ---------------- naive #1: zigzag staircase up the face ----------------
  const RUNS = 20, RISE = TOP / RUNS, XA = 62, XB = 148, SZ = 3.0, LEN = Math.hypot(XB - XA, RISE), ANG = Math.atan2(RISE, XB - XA);
  const stairMat = kit.mat(0xe9dcc4), runs = [];
  for (let r = 0; r < RUNS; r++) {
    const piv = new THREE.Group(); scene.add(piv);
    piv.position.set(r % 2 ? XB : XA, r * RISE, SZ); piv.rotation.set(0, r % 2 ? Math.PI : 0, ANG);
    const s = r % 2 ? -1 : 1, geos = [bg(LEN, 0.5, 2.4, LEN / 2, -0.25, 0)];
    for (const zz of [-1.2, 1.2]) geos.push(bg(LEN, 0.12, 0.12, LEN / 2, 1.1, zz));
    for (let x = 0; x < LEN; x += 4) for (const zz of [-1.2, 1.2]) geos.push(bg(0.12, 1.1, 0.12, x, 0.55, zz));
    for (let x = 1.5; x < LEN; x += 1.6) geos.push(bg(0.35, 0.18, 2.3, x, 0.09, 0));
    for (const f of [0.15, 0.5, 0.85]) geos.push(bg(0.5, 0.5, 2.4, LEN * f, -0.6, -s * 2.4));
    merged(piv, geos, stairMat); piv.visible = false;
    runs.push(piv);
  }
  const stairPos = p => { const r = clamp(Math.floor(p), 0, RUNS - 1), f = clamp(p - r); return new THREE.Vector3(r % 2 ? lerp(XB, XA, f) : lerp(XA, XB, f), (r + f) * RISE, SZ); };
  const hikers = []; for (let n = 0; n < 90; n++) hikers.push({ p: kit.person(scene, [0, 0, 0], 0.95), p0: (n * 0.0811) % 7.3, dz: ((n * 7) % 3 - 1) * 0.55 });
  const queue = []; for (let n = 0; n < 34; n++) queue.push(kit.person(scene, [XA - 3 + (n % 2) * 1.2, 0.2, 8 + n * 1.1], 1));
  const tired = kit.bubble(scene, 'Are we there yet?', [0, 0, 0], 2.2); tired.visible = false;
  const tiredK = (() => { const tm = T0(3) + 1.5, pc = lerp(2.4, 4.3, (tm - T0(2)) / (T0(4) - T0(2))) + 0.1; let best = 0, bd = 1e9;
    hikers.forEach((h, n) => { const d = Math.abs(h.p0 + (tm - T0(1)) * 0.028 - pc); if (d < bd) { bd = d; best = n; } }); return best; })();

  // ---------------- naive #2: free-standing mast ----------------
  const MZ = 44, mast = new THREE.Group(); mast.position.set(0, 0, MZ); scene.add(mast);
  const mastMat = kit.mat(0xd7dbe0, { unique: true });
  { const g = [];
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) g.push(bg(1.2, TOP, 1.2, x, TOP / 2, z));
    for (let y = 13; y <= TOP; y += 13) { g.push(bg(11, 0.7, 0.7, 0, y, 5), bg(11, 0.7, 0.7, 0, y, -5), bg(0.7, 0.7, 11, 5, y, 0), bg(0.7, 0.7, 11, -5, y, 0));
      g.push(rg([-5, y - 13, 5], [5, y, 5], 0.3), rg([5, y - 13, -5], [-5, y, -5], 0.3), rg([5, y - 13, 5], [5, y, -5], 0.3), rg([-5, y - 13, -5], [-5, y, 5], 0.3)); }
    g.push(bg(9, 8, 9, 0, TOP - 4, 0));
    merged(mast, g, mastMat); }
  mast.visible = false;
  const lbl326 = kit.label(scene, '326 m', [-30, 250, MZ], 14); lbl326.visible = false;

  // ---------------- the real thing: shaft in the rock ----------------
  const shaft = new THREE.Group(); scene.add(shaft);
  const shaftCore = kit.box(shaft, [26, PY, 20], 0x3b342d, [0, 0, CZ]);
  const drill = new THREE.Group(); shaft.add(drill);
  const bit = new THREE.Mesh(new THREE.ConeGeometry(11, 12, 8), kit.mat(0xff9a3d, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0.8, metalness: 0.3, roughness: 0.4 })); bit.position.y = 6; drill.add(bit);
  const teeth = []; for (let k = 0; k < 8; k++) { const tth = kit.box(drill, [1.6, 3, 1.6], 0x555b61, [Math.cos(k * 0.785) * 10, -1, Math.sin(k * 0.785) * 10]); teeth.push(tth); }
  const debris = []; for (let n = 0; n < 40; n++) debris.push(kit.box(scene, [1.2, 1.2, 1.2], [0xc9a982, 0xa88a70, 0xd3b893][n % 3], [0, 0, 0], { center: true }));
  debris.forEach(d => (d.visible = false));
  shaft.visible = false;
  const lbl154 = kit.label(scene, '154 m IN ROCK', [-72, 96, 34], 13); lbl154.visible = false;

  // ---------------- open steel frame (22 levels of 8 m) ----------------
  const frameMat = kit.mat(0xeef0f2, { metalness: 0.2, roughness: 0.5 }), railMat = kit.mat(0x8e959c, { metalness: 0.4, roughness: 0.4 });
  const levels = [], NL = 22, LH = (FY1 - PY) / NL;
  for (let L = 0; L < NL; L++) {
    const y0 = PY + L * LH, y1 = y0 + LH, grp = new THREE.Group(); grp.position.y = y0; scene.add(grp);
    const g = [];
    for (const x of [-FX, FX]) for (const z of [FZ0, FZ1]) g.push(bg(1.0, LH, 1.0, x, LH / 2, z));
    for (const x of [-4, 4]) for (const z of [FZ0, FZ1]) g.push(bg(0.5, LH, 0.5, x, LH / 2, z));
    g.push(bg(2 * FX, 0.55, 0.55, 0, LH, FZ1), bg(2 * FX, 0.55, 0.55, 0, LH, FZ0), bg(0.55, 0.55, FZ1 - FZ0, FX, LH, CZ), bg(0.55, 0.55, FZ1 - FZ0, -FX, LH, CZ));
    for (const x of [-FX]) { g.push(rg([x, 0, FZ0], [x, LH, FZ1], 0.22), rg([x, 0, FZ1], [x, LH, FZ0], 0.22)); }
    g.push(bg(0.4, 0.4, FZ1 - FZ0, FX, LH / 2, CZ));
    g.push(L % 2 ? rg([-FX, 0, FZ0], [FX, LH, FZ0], 0.22) : rg([FX, 0, FZ0], [-FX, LH, FZ0], 0.22));
    const r = [];
    for (const cx of CARX) for (const s of [-1, 1]) r.push(bg(0.3, LH, 0.4, cx + s * 3.25, LH / 2, CZ - 2.2));
    const m = merged(grp, g, frameMat); merged(grp, r, railMat);
    grp.visible = false; levels.push({ grp, y0 });
  }
  const lbl172 = kit.label(scene, '172 m STEEL', [-42, 300, 20], 5); lbl172.visible = false;

  // machine room on top + footbridge to the plateau
  const top = new THREE.Group(); scene.add(top);
  kit.box(top, [2 * FX + 6, 1, 26], 0xcfd4d9, [0, FY1, CZ]);
  for (const z of [CZ - 12.8, CZ + 12.8]) kit.box(top, [2 * FX + 6, 0.12, 0.12], 0x8c3a2e, [0, FY1 + 1.6, z]);
  for (const x of [-FX - 2.8, FX + 2.8]) kit.box(top, [0.12, 0.12, 25.6], 0x8c3a2e, [x, FY1 + 1.6, CZ]);
  for (let x = -FX - 2.8; x <= FX + 2.8; x += 3.6) for (const z of [CZ - 12.8, CZ + 12.8]) kit.box(top, [0.12, 1.1, 0.12], 0x8c3a2e, [x, FY1 + 0.5, z]);
  for (const [x, z] of [[-12, CZ - 8], [12, CZ - 7]]) kit.box(top, [3.4, 2.2, 3], 0x9aa1a8, [x, FY1 + 0.5, z]);
  kit.box(top, [2 * FX + 6, 1.2, 0.3], 0xeef0f2, [0, FY1 + 1, CZ + 13]);
  kit.box(top, [8, 0.6, 34], 0xcfd4d9, [-6, FY1 - 0.6, -10]);                  // footbridge to the cliff top
  for (const x of [-10, -2]) kit.box(top, [0.2, 1.1, 34], 0xeef0f2, [x, FY1, -10]);
  const drives = CARX.map((cx, k) => {
    const g = new THREE.Group(); g.position.set(cx, FY1 + 3, CZ); top.add(g);
    kit.box(g, [3.6, 1.2, 5], 0x5b6066, [0, -2.5, 0]);
    kit.box(g, [2.4, 2.2, 2.2], 0x4f8fd6, [-0.3, -1.3, 1.6]);
    const spin = new THREE.Group(); spin.position.set(0, 0, -0.8); g.add(spin);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 14), kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.35 })); drum.rotation.z = Math.PI / 2; spin.add(drum);
    for (let q = 0; q < 4; q++) { const s = kit.box(spin, [2.3, 0.25, 0.3], 0x333333, [0, 0, 0], { center: true }); s.rotation.x = q * Math.PI / 4; s.position.set(0, Math.cos(q * Math.PI / 2) * 1.15, Math.sin(q * Math.PI / 2) * 1.15); }
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.25, 18), kit.mat(0xc7ccd1, { metalness: 0.6, roughness: 0.3 })); disk.rotation.z = Math.PI / 2; disk.position.x = 1.45; spin.add(disk);
    kit.box(spin, [0.3, 3.4, 0.35], 0x333333, [1.6, 0, 0], { center: true });
    const pads = [0, 1, 2].map(q => {
      const a = Math.PI / 2 + q * 2 * Math.PI / 3;
      const p = kit.box(g, [0.8, 0.7, 0.7], 0xffc94a, [1.45, 0, 0], { center: true, unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
      p.userData.a = a; return p;
    });
    return { g, spin, pads, cx };
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), kit.mat(0xff3b2e, { unique: true, emissive: 0xff2010, emissiveIntensity: 0 })); beacon.position.set(FX + 2.8, FY1 + 2.2, CZ + 12.8); top.add(beacon);
  top.visible = false;
  const lblPower = kit.label(scene, 'POWER CUT', [0, FY1 + 8, CZ + 4], 2.2, { color: '#ffdf5a' }); lblPower.visible = false;
  const lblBrake = kit.label(scene, 'FAIL-SAFE BRAKES', [0, FY1 + 8, CZ + 4], 2.0); lblBrake.visible = false;
  // plateau viewing deck + tourists
  kit.box(scene, [60, 0.6, 40], 0xd9d4cb, [-6, TOP, -46]);
  const topCrowd = kit.crowd(scene, 30, [-30, -62, 18, -30], TOP + 0.6, 9);

  // rock anchors: steel arms from the frame back into the cliff
  const anchorMat = kit.mat(0x8e959c, { unique: true, metalness: 0.4, roughness: 0.4, emissive: 0xff7a1a, emissiveIntensity: 0 });
  const anchors = [];
  for (let y = PY + 10; y < FY1 - 4; y += 16) for (const x of [-9, 9]) {
    const rel = relief(x, y, 1);
    const arm = new THREE.Group(); arm.position.set(x, y, FZ0 + 0.5); scene.add(arm);
    const a = kit.box(arm, [1.2, 1.2, FZ0 + 0.5 + rel + 1.5], 0, [0, 0, -(FZ0 + 0.5 + rel + 1.5) / 2], { center: true, material: anchorMat });
    kit.rod(arm, [0, 0.6, -0.3], [0, 4, 0], 0.25, 0, { material: anchorMat });
    const plate = kit.box(scene, [4, 4, 0.6], 0x5b6066, [x, y, -rel + 0.25], { center: true });
    arm.visible = false; plate.visible = false;
    anchors.push({ arm, plate, y });
  }

  // ---------------- three double-deck glass cars ----------------
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false });
  const carBody = kit.mat(0xf4f4f0, { metalness: 0.2, roughness: 0.5 });
  const cars = CARX.map((cx, k) => {
    const g = new THREE.Group(); g.position.set(cx, 200, CZ); scene.add(g);
    const geos = [bg(6, 0.4, 5, 0, 0.2, 0), bg(6, 0.35, 5, 0, 3.55, 0), bg(6, 0.4, 5, 0, CH - 0.2, 0), bg(6, CH, 0.3, 0, CH / 2, -2.35)];
    for (const x of [-2.9, 2.9]) for (const z of [-2.4, 2.4]) geos.push(bg(0.2, CH, 0.2, x, CH / 2, z));
    geos.push(bg(6, 0.12, 0.12, 0, 1.1, 2.45), bg(6, 0.12, 0.12, 0, 4.6, 2.45));
    merged(g, geos, carBody);
    for (const [w, h, d, x, y, z] of [[5.8, CH - 0.8, 0.08, 0, CH / 2, 2.45], [0.08, CH - 0.8, 4.6, -2.95, CH / 2, 0], [0.08, CH - 0.8, 4.6, 2.95, CH / 2, 0]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat); m.position.set(x, y, z); m.renderOrder = 2; g.add(m);
    }
    const ppl = [];
    for (const dy of [0.4, 3.75]) for (let q = 0; q < 4; q++) {
      if (k === 2 && dy > 1 && q > 0 && q < 3) continue;           // leave Gus a spot at the window
      const pp = kit.person(g, [-2.1 + q * 1.4, dy, k === 2 && dy > 1 ? -1.2 : 0.4 + (q % 2) * 0.9], 0.85); pp.rotation.y = 0; ppl.push(pp);
    }
    g.visible = false;
    return { g, cx, ppl };
  });
  const ropeMat = kit.mat(0x333333);
  const ropes = cars.map(c => [-0.6, 0.6].map(dx => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0, { material: ropeMat })));
  const lbl350 = kit.label(scene, '3 CARS × 50', [0, 0, 0], 4.5); lbl350.visible = false;
  const lbl4000 = kit.label(scene, '4,000 / HOUR', [0, 26, 40], 6.5); lbl4000.visible = false;
  const lbl5t = kit.label(scene, '≈ 5 t PER CAR', [0, 26, 40], 6.5); lbl5t.visible = false;
  const lbl92 = kit.label(scene, '92 SECONDS', [0, 0, 0], 2.8); lbl92.visible = false;

  // car heights over time (k = car index)
  const tri = u => 1 - Math.abs(2 * u - 1);
  const carY = (k, t) => {
    if (t >= T0(12) && t < T0(14)) return lerp(160 + 6 * k, 262 + 10 * k, prog(t, T0(12), T1(13) - T0(12), ease.linear));
    if (k === 0 && t >= T0(15) && t < T0(16)) return lerp(168, 296, prog(t, T0(15), D(15) + 0.12, ease.linear));
    if (k === 2 && t >= T0(17) && t < T0(18)) return lerp(206, 236, prog(t, T0(17), D(17) + 0.12, ease.linear));
    if (t >= T0(16) && t < T0(17)) { const tc = T0(16) + 1.6; const base = 160 + 150 * tri(((T0(16) * 0.03 + k * 0.33) % 1)); return base + (t < tc ? (t - T0(16)) * 6 : 1.6 * 6 + Math.min(t - tc, 0.3) * 3); }
    return 160 + 150 * tri(((t * 0.03 + k * 0.33) % 1));
  };

  // ---------------- Gus (and his reflection) ----------------
  const gusO = new THREE.Group(); scene.add(gusO);
  const gus = kit.pigeon(gusO, 0.9);
  const reflO = new THREE.Group(); scene.add(reflO);
  const refl = kit.pigeon(reflO, 0.9);
  refl.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.42; o.castShadow = false; } });
  gusO.visible = reflO.visible = false;
  const who = kit.bubble(scene, "Who's THAT guy?", [0, 0, 0], 1.25); who.visible = false;
  const nxt = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); nxt.visible = false;

  // titles
  const title = kit.label(scene, 'BAILONG ELEVATOR', [0, 398, CZ], 16); title.visible = false;
  const sub = kit.label(scene, 'Zhangjiajie · 2002', [0, 375, CZ], 8); sub.visible = false;

  // draw overlays on top of everything
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const FOCUS = [[60, 150, 30], [100, 160, 0], [100, 120, 0], [100, 120, 0], [0, 120, 40], [0, 180, 40], [0, 80, 20], [0, 80, 20], [0, 240, 16], [0, 240, 16], [0, 240, 16], [0, 240, 16],
    [0, 240, 16], [0, 220, 16], [0, 0, 60], [-8, 230, 16], [0, 320, 16], [8, 230, 16], [0, 250, 16], [0, 250, 16], [0, 320, 16]];
  const w326 = at(/326/), w154 = at(/154/), w172 = at(/172/), w50 = at(/^50/, T0(13)), w92 = at(/92/), w5 = at(/five/i, T0(14)) ?? (T0(14) + 2.3), w3 = at(/three/i, T0(16)) ?? (T0(16) + 3.5);
  const tClamp = T0(16) + 1.6, topAt = T0(8) + 0.05 + D(8) * 0.78;

  // ---------------- timeline ----------------
  on(t => {
    const si = sIdx(t), gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    const f = FOCUS[si]; sun.target.position.set(f[0], f[1], f[2]); sun.position.set(f[0] + 150 + 90 * gk, f[1] + 260 - 150 * gk, f[2] + 200);

    // crowd mills, then drains into the portal in S14
    crowd.forEach((p, n) => {
      const h = p.userData.home, ts = T0(14) + 0.1 + (n / crowd.length) * (D(14) * 0.85);
      if (t < ts || t >= T0(15)) { p.visible = t < T0(14) || t >= T0(18); p.position.set(h.x + Math.sin(t * 0.6 + n) * 0.8, 0.2 + Math.abs(Math.sin(t * 7 + n)) * 0.08, h.z + Math.cos(t * 0.5 + n * 1.7) * 0.8); return; }
      const k = clamp((t - ts) * 7 / Math.max(8, h.distanceTo(new THREE.Vector3(0, 0, 33))));
      p.position.set(lerp(h.x, (n % 5 - 2) * 1.3, k), 0.2 + Math.abs(Math.sin(t * 12 + n)) * 0.12, lerp(h.z, 33, k));
      p.visible = k < 0.98;
    });

    // S1-S4 stairs
    const build = prog(t, T0(1) + 0.1, D(1) - 0.2, ease.linear), unb = prog(t, T0(4), 0.7, ease.in);
    runs.forEach((r, n) => { const g = clamp(build * RUNS - n) * (1 - clamp(unb * RUNS * 1.2 - (RUNS - 1 - n))); r.visible = t >= T0(1) && g > 0.001 && t < T0(5); r.scale.set(Math.max(0.001, g), 1, 1); });
    hikers.forEach((h, n) => {
      const p = h.p0 + Math.max(0, t - T0(1)) * 0.028, v = t >= T0(1) && t < T0(4) + 0.3 && p < build * RUNS - 0.05;
      h.p.visible = v; if (!v) return;
      const q = stairPos(p); h.p.position.set(q.x, q.y + 0.05 + Math.abs(Math.sin(t * 5 + n)) * 0.06, q.z + h.dz); h.p.rotation.y = Math.floor(p) % 2 ? Math.PI : 0;
    });
    queue.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4) && (n < 6 || t > T0(3) + n * 0.09); p.position.y = 0.2 + Math.abs(Math.sin(t * 4 + n)) * 0.08; });
    const th = hikers[tiredK]; tired.visible = t >= T0(3) + 0.4 && t < T0(3) + 2.6 && th.p.visible;
    if (tired.visible) { tired.position.set(th.p.position.x + 0.3, th.p.position.y + 2.0, th.p.position.z + 0.5); pop(tired, t, T0(3) + 0.4); }

    // S4-S5 mast rises, then sways
    mast.visible = t >= T0(4) && t < T0(6);
    mast.scale.y = Math.max(0.001, prog(t, T0(4) + 0.15, 1.7, ease.out));
    const sway = t >= T0(5) ? Math.sin((t - T0(5)) * 2.6) * 0.045 * prog(t, T0(5), 1.2) : 0;
    mast.rotation.z = sway; mast.rotation.x = sway * 0.4;
    mastMat.color.setHex(0xd7dbe0).lerp(new THREE.Color(0xe8603f), t >= T0(5) ? 0.5 + 0.5 * Math.sin(t * 9) : 0);
    show(lbl326, t, w326 ?? T0(5) + 1, T0(6));

    // S6-S7 x-ray buttress, drill the shaft
    const xr = t >= T0(6) && t < T0(8) + 0.4 ? prog(t, T0(6) + 0.3, 0.6) * (1 - prog(t, T0(8), 0.4)) : 0;
    plinth.material.opacity = 1 - 0.62 * xr; plinth.material.depthWrite = xr < 0.4; plinthBush.visible = xr < 0.3;
    massif.material.color.setScalar(1 - 0.45 * xr);
    shaft.visible = xr > 0.02;
    const dg = prog(t, T0(7) + 0.2, D(7) * 0.8, ease.inOut), dh = Math.max(1, PY * dg);
    shaftCore.scale.y = dh / PY; shaftCore.position.y = dh / 2;
    drill.position.set(0, dh, CZ); drill.rotation.y = t * 6; drill.visible = dg < 0.999;
    bit.material.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 20);
    debris.forEach((d, n) => { const ph = ((t * 1.4 + n * 0.137) % 1); d.visible = shaft.visible && drill.visible && t > T0(7); d.position.set(Math.cos(n * 2.4) * (8 + ph * 16), dh - ph * ph * 30, CZ + Math.sin(n * 2.4) * (6 + ph * 10)); d.rotation.set(t * 3 + n, t * 2, 0); });
    show(lbl154, t, w154 ?? T0(7) + 2, T0(8));

    // S8 frame stacks up level by level
    levels.forEach((L, n) => { const ta = T0(8) + 0.05 + (n / NL) * D(8) * 0.78, k = t < ta ? 0 : prog(t, ta, 0.3, ease.back); L.grp.visible = t >= ta; L.grp.scale.set(1, Math.max(0.01, k), 1); });
    top.visible = t >= topAt; if (top.visible) kit.popScale(top, Math.max(0.01, prog(t, topAt, 0.35, ease.back)));
    { const tip = PY + (FY1 - PY) * clamp((t - T0(8) - 0.05) / (D(8) * 0.78)); lbl172.position.set(-20, tip + 4, 24); } show(lbl172, t, w172 ?? T0(8) + 0.8, T1(8) + 0.1);

    // S10-S11 anchors punch into the rock (top-down)
    anchors.forEach((a, n) => {
      const ta = T0(10) + 0.3 + (1 - (a.y - PY) / (FY1 - PY)) * (D(10) + D(11) * 0.75), k = prog(t, ta, 0.35, ease.out);
      a.arm.visible = t >= ta; a.arm.scale.set(1, 1, Math.max(0.01, k)); a.plate.visible = k > 0.95;
    });
    anchorMat.emissiveIntensity = t >= T0(10) && t < T0(12) ? 0.5 + 0.5 * Math.sin(t * 10) : 0;

    // S12+ cars
    const carsOn = t >= T0(12) + 0.25;
    cars.forEach((c, k) => {
      c.g.visible = carsOn; if (!carsOn) { ropes[k].forEach(r => (r.visible = false)); return; }
      const y = carY(k, t); c.g.position.y = y; kit.popScale(c.g, Math.max(0.01, prog(t, T0(12) + 0.25 + k * 0.15, 0.4, ease.back)));
      c.ppl.forEach((p, n) => (p.rotation.y = Math.sin(t * 0.7 + n) * 0.6));
      ropes[k].forEach((r, q) => { r.visible = true; setRod(r, new THREE.Vector3(c.cx + (q ? 0.6 : -0.6), y + CH, CZ - 0.6), new THREE.Vector3(c.cx + (q ? 0.6 : -0.6), FY1 + 2, CZ - 0.6)); });
    });
    const yc1 = carY(1, t);
    lbl350.position.set(0, yc1 + CH + 7, CZ + 4); show(lbl350, t, w50 ?? T0(13) + 3, T1(13) + 0.1);
    show(lbl4000, t, T0(14) + 0.4, w5); show(lbl5t, t, w5, T1(14) + 0.1);
    const yc0 = carY(0, t); lbl92.position.set(-8, yc0 + 1, CZ + 6); show(lbl92, t, w92 ?? T0(15) + 0.6, T1(15) + 0.1);

    // S16 power cut -> brakes snap shut
    const clamped = t >= tClamp && t < T0(17);
    drives.forEach(d => {
      const w = t < T0(16) ? t * 2.2 : t < tClamp ? T0(16) * 2.2 + (t - T0(16)) * 2.2 : T0(16) * 2.2 + 1.6 * 2.2 + Math.min(0.25, t - tClamp) * 1.1;
      d.spin.rotation.x = w;
      const k = t < T0(16) ? 0 : prog(t, tClamp, 0.18, ease.back);
      d.pads.forEach(p => { const r = lerp(2.7, 2.05, k); p.position.set(1.45, Math.cos(p.userData.a) * r, -0.8 + Math.sin(p.userData.a) * r); p.material.emissiveIntensity = clamped ? 0.9 : 0; });
    });
    beacon.material.emissiveIntensity = t >= T0(16) + 0.5 && t < T0(17) ? (Math.sin(t * 14) > 0 ? 2.2 : 0.1) : 0;
    show(lblPower, t, T0(16) + 0.5, tClamp); show(lblBrake, t, tClamp + 0.1, T0(17));

    // S17 Gus pecks at his reflection; S19-S20 Gus lands on the machine room roof
    gusO.visible = false; reflO.visible = false; who.visible = false;
    if (t >= T0(17) && t < T0(18)) {
      const y = carY(2, t), peck = Math.max(0, Math.sin(t * 9)) ** 3, gz = CZ + 1.5;
      gusO.visible = reflO.visible = true;
      gusO.position.set(8, y + 3.75, gz + peck * 0.12); gusO.rotation.y = -Math.PI / 2; gus.rotation.z = -peck * 0.5; gus.userData.flap(t, peck > 0.9 && Math.sin(t * 1.7) > 0.6);
      reflO.position.set(8, y + 3.75, 2 * (CZ + 2.45) - gz - peck * 0.12); reflO.rotation.y = Math.PI / 2; refl.rotation.z = -peck * 0.5; refl.userData.flap(t, peck > 0.9 && Math.sin(t * 1.7) > 0.6);
      who.position.set(7.2, y + 5.6, gz + 0.2); show(who, t, T0(17) + 1.0, T0(18));
    } else if (t >= T0(19) + 1.0) {
      const k = prog(t, T0(19) + 1.0, 1.8, ease.out);
      gusO.visible = true; gusO.position.set(lerp(-60, -0.3, k), FY1 + 3.9 + lerp(40, 0, k), lerp(110, CZ + 1.6, k)); gusO.rotation.y = -Math.PI / 2 + 0.3 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.rotation.z = 0; gus.userData.flap(t, k < 0.98);
    }
    nxt.position.set(-0.6, FY1 + 6.2, CZ + 2.0); show(nxt, t, T0(20) + 0.6, 1e9);

    show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new Director(camera)), scene);
  const cy = (k, t) => carY(k, t);
  dir.add({ t0: 0, from: { pos: [118, 7, 72], look: [10, 22, 22] }, to: { pos: [128, 300, 58], look: [-10, 334, 0] }, ease: ease.linear, push: 0, drift: 0.12 });
  dir.follow(T0(1), (t, u) => { const yT = TOP * clamp(prog(t, T0(1) + 0.1, D(1) - 0.2, ease.linear)); return { pos: [118 + 30 * u, yT * 0.92 + 22, 92 - 10 * u], look: [104, yT * 0.92 + 2, 0] }; });
  dir.follow(T0(2), (t, u) => { const p = lerp(2.4, 4.3, u), q = stairPos(p); return { pos: [q.x + 6, q.y + 7, 19], look: [q.x - 2, q.y + 1.2, 2] }; });
  dir.add({ t0: T0(4), from: { pos: [36, 5, 112], look: [0, 40, MZ] }, to: { pos: [56, 34, 122], look: [0, 190, MZ] }, push: 0.05, drift: 0.12 });
  dir.add({ t0: T0(5), orbit: { center: [0, 0, MZ], radius: 120, radius2: 96, height: 170, height2: 250, a0: 0.95, a1: 0.25, lookY: 210 }, push: 0, drift: 0 });
  dir.add({ t0: T0(6), from: { pos: [96, 26, 150], look: [0, 30, 30] }, to: { pos: [66, 150, 98], look: [0, 122, 22] }, push: 0.06, drift: 0.2 });
  dir.follow(T0(8), (t, u) => { const tip = PY + (FY1 - PY) * clamp((t - T0(8) - 0.05) / (D(8) * 0.78)); return { pos: [40 - 6 * u, tip + 12, 66 - 8 * u], look: [0, tip - 5, 16] }; });
  dir.follow(T0(9), (t, u) => ({ pos: [36 - 4 * u, 234 + 12 * u, 18 + 3 * u], look: [0, 232 + 12 * u, 2] }));
  dir.add({ t0: T0(11), from: { pos: [-44, 306, 52], look: [0, 290, 3] }, to: { pos: [-36, 184, 44], look: [0, 176, 3] }, ease: ease.linear, push: 0, drift: 0.1 });
  dir.follow(T0(12), (t, u) => { const y = cy(1, t); return { pos: [27 - 8 * u, y + 7, 50 - 6 * u], look: [0, y + 3.5, CZ] }; });
  dir.add({ t0: T0(14), from: { pos: [48, 8, 102], look: [0, 4, 52] }, to: { pos: [-30, 10, 104], look: [0, 6, 38] }, push: 0.04, drift: 0.05 });
  dir.follow(T0(15), (t, u) => { const y = cy(0, t); return { pos: [-25 + 3 * u, y + 13, 40], look: [-8, y - 6, 18] }; });
  dir.follow(T0(16), (t, u) => ({ pos: [20 - 30 * u, FY1 + 11 - 2 * u, 36 - 2 * u], look: [4 - 8 * u, FY1 + 2, CZ] }));
  dir.follow(T0(17), (t, u) => { const y = cy(2, t); return { pos: [21, y + 4.9, 19.2 + 0.8 * u], look: [8, y + 4.4, CZ + 2.4] }; }, 32);
  dir.follow(T0(18), (t, u) => { const k = ease.inOut(u), y = cy(1, t); return { pos: [lerp(14, 130, k), lerp(y + 8, 440, k), lerp(44, 520, k)], look: [0, lerp(y + 3, 230, k), lerp(CZ, 0, k)] }; });
  dir.add({ t0: T0(19), from: { pos: [170, 200, 310], look: [0, 250, 12] }, to: { pos: [72, 326, 124], look: [0, 340, 12] }, ease: ease.inOut, push: 0, drift: 0.2 });
  dir.add({ t0: T0(20), orbit: { center: [-0.3, FY1 + 3.9, CZ + 1.6], radius: 11.5, radius2: 7.5, height: 5, height2: 2.6, a0: 0.45, a1: -0.75, lookY: 0.6 }, push: 0, drift: 0 });

  dir.punch([T0(2), T0(6), T0(10), T0(12), w326, w154, w172, w50, at(/^4$/, T0(14)) ?? at(/4/, T0(14)), w5, w92, w3, tClamp, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w326, w154, w172, w50, T0(14) + 0.4, w5, w92, T0(16) + 0.5, T0(17) + 1.0, T0(19) + 0.6, T0(20) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: topAt, type: 'thud' }, { t: tClamp, type: 'thud' }, { t: T0(13), type: 'ding' }, { t: T1(8) - 0.3, type: 'ding' });
  levels.forEach((L, n) => n % 4 === 0 && sfx.push({ t: T0(8) + 0.05 + (n / NL) * D(8) * 0.78, type: 'pop' }));

  // ---------------- camera safety check: never inside rock, frame, mast or pillars ----------------
  const solid = (p, t) => {
    const m = 4;
    if (p.y < 1.5) return 'ground';
    if (Math.abs(p.x) < 220 + m && p.z < 0 + m && p.z > -420 - m && p.y < TOP + m) return 'cliff';
    if (Math.abs(p.x) < 45 + m && p.z < 32 + m && p.y < PY + m) return 'buttress';
    if (t >= T0(8) && Math.abs(p.x) < FX + 2 + m * 0.5 && p.z > FZ0 - 2 && p.z < FZ1 + 2 + m * 0.5 && p.y > PY - 2 && p.y < FY1 + 1.5) return 'frame';
    if (t >= T0(8)) for (const cx of CARX) if (Math.abs(p.x - cx) < 2.8 && Math.abs(p.z - CZ) < 3.6 && p.y > FY1 && p.y < FY1 + 5.5) return 'drive';
    if (t >= T0(4) && t < T0(6) && Math.abs(p.x) < 12 && Math.abs(p.z - MZ) < 12 && p.y < TOP + 10) return 'mast';
    for (const q of pillars) if (Math.hypot(p.x - q.top[0], p.z - q.top[2]) < q.r + m && p.y < q.top[1] + 8) return 'pillar';
    if (p.x > 55 && p.x < 135 && p.z > 50 && p.z < 112 && p.y < 6) return 'buses';
    return null;
  };
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.05) {
    updaters.forEach(fn => fn(t)); dir.apply(t);
    const why = solid(camera.position, t);
    if (why) bad.push(`${t.toFixed(2)}:${why}`);
  }
  if (bad.length) console.error(`CAMERA-CLIP ${bad.length} samples: ${bad.slice(0, 30).join(' ')}`);
  else console.error('camera check clean');

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
