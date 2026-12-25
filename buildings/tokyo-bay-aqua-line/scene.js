// Tokyo Bay Aqua-Line: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x runs west (Kawasaki shore, x < -1160) -> east (Kisarazu shore, x > 920). Road axis along z = 0.
// Tunnel: west shore -> Umihotaru portal (x = 215). Kaze no To island at x = -470. Bridge: x = 400 .. 920.
// Ships in the channel sail along z. Under-sea scenes (clay, TBMs, quake) are x-ray cutaways.
import { withFollow, liveLabel, colorMesh, vcMat, beam, rectMinus, ship, sailboat, airliner, truck, tug, girderGeo, tbm, ventTower, restStop, van } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const atS = (re, i, frac = 0.4) => at(re, T0(i), T0(i) + D(i) * frac);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 380; scene.fog.far = 1800;

  // ---------------- layout ----------------
  const SL = 60, PX = k => -1160 + SL * k, NP = 35;             // piers x = -1160 .. 880 (+ shore abutment at 920)
  const DECK = 8, ISLY = 2.3, TUNY = -26;
  const UM = { x0: 184, x1: 376, cx: 280, a: 60 }, UIR = 36;       // Umihotaru island (stadium)
  const KZ = { x: -470, r: 26 };                                    // Kaze no To island (round)
  const PORTAL = 215, BR0 = 400, EAST = 920, WEST = -1160;
  const BZ = 20;                                                    // rest-stop building z centre
  const roadY = x => x >= BR0 ? DECK : x >= 345 ? lerp(ISLY, DECK, sm((x - 345) / 55)) : ISLY;
  const naiveY = () => DECK;
  const appear = x => T0(1) + 0.1 + clamp((x - WEST) / (EAST - WEST)) * (D(1) - 0.3);
  const sinkStart = x => T0(5) + 0.35 + clamp((BR0 - x) / 1560) * 1.6;
  const sinkK = (x, t) => prog(t, sinkStart(x), 0.9, ease.in);
  const sinks = x => x < BR0;
  const tSwitch = T0(5) + 0.2;
  const T_ISL = T0(6) + 0.2, T_ISL1 = T_ISL + 1.0;                  // Umihotaru rises
  const T_TUN0 = T0(6) + 1.1, T_TUN1 = T1(6) - 0.2;                 // tunnel grows west
  const tunFront = t => lerp(PORTAL, WEST, prog(t, T_TUN0, T_TUN1 - T_TUN0, ease.smooth));
  const T_KZ = T0(14) + 0.15;

  // ---------------- water + seabed ----------------
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  const inUM = (x, z, m = 0) => x > UM.x0 - m && x < UM.x1 + m && Math.abs(z) < UIR + m;
  const inKZ = (x, z, m = 0) => Math.hypot(x - KZ.x, z) < KZ.r + m;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(EAST - WEST + 80, 5200), waterMat); m.rotation.x = -Math.PI / 2; m.position.set((EAST + WEST) / 2, -0.8, 0); m.receiveShadow = true; scene.add(m); }
  const flecks = new THREE.Group(); scene.add(flecks);
  {
    const rf = rng(321), list = [];
    for (let i = 0; i < 16000; i++) { const x = WEST + 10 + rf() * (EAST - WEST - 20), z = -700 + rf() * 1400; if (inUM(x, z, 10) || inKZ(x, z, 8)) continue; list.push([x, z, rf()]); }
    const fg = new THREE.BoxGeometry(3.2, 0.06, 0.5), fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: 0xd4edf5, roughness: 0.5 }), list.length);
    const o = new THREE.Object3D(); list.forEach(([x, z, r], i) => { o.position.set(x, -0.74, z); o.rotation.set(0, r * 0.5 - 0.25, 0); o.scale.set(0.6 + r, 1, 1); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); });
    flecks.add(fm);
  }
  // seabed (x-ray only): translucent so the tunnel shows through
  const seabed = new THREE.Group(); scene.add(seabed);
  const bedMat = kit.mat(0x6f8a72, { unique: true, transparent: true, opacity: 0.55 }); bedMat.depthWrite = false;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(EAST - WEST, 700), bedMat); m.rotation.x = -Math.PI / 2; m.position.set((EAST + WEST) / 2, -12, 0); seabed.add(m); }
  { const rr = rng(55), rl = []; for (let i = 0; i < 900; i++) { const x = WEST + rr() * (EAST - WEST), z = -300 + rr() * 600; if (Math.abs(z) < 14) continue; rl.push({ s: [1 + rr() * 3, 0.6 + rr() * 1.4, 1 + rr() * 3], p: [x, -12, z], c: [0x56705f, 0x8a9a7a, 0x6d7f6a][i % 3], ry: rr() * 3 }); }
    colorMesh(seabed, rl); }
  seabed.visible = false;
  const xfloor = new THREE.Group(); scene.add(xfloor);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(EAST - WEST, 900), kit.mat(0x2a4552)); m.rotation.x = -Math.PI / 2; m.position.set((EAST + WEST) / 2, -34, 0); m.receiveShadow = true; xfloor.add(m);
    const rr = rng(77), L = []; for (let i = 0; i < 1400; i++) { const x = WEST + rr() * (EAST - WEST), z = -440 + rr() * 880, sz = 1.5 + rr() * 4; L.push({ s: [sz, 0.8 + rr() * 2, sz], p: [x, -34, z], c: [0x3d6270, 0x58808a, 0x1f3640, 0x6f8a72][i % 4], ry: rr() * 3 }); }
    colorMesh(xfloor, L); }
  xfloor.visible = false;
  const waterDay = new THREE.Color(P.water), waterDeep = new THREE.Color(0x1c5a86);

  // ---------------- land ----------------
  const landMat = kit.mat(0xd8cfb8);
  const landBox = (parent, [x0, x1, z0, z1], top, bottom, mat) => kit.box(parent, [x1 - x0, top - bottom, z1 - z0], 0, [(x0 + x1) / 2, bottom, (z0 + z1) / 2], { material: mat });
  landBox(scene, [-3000, WEST, -3000, 3000], 2, -60, landMat);
  landBox(scene, [EAST, 3000, -3000, 3000], 2, -60, landMat);
  kit.plane(scene, [1500, 2600], 0xa6cf82, [EAST + 900, 2.02, 0]);
  // west: Kawasaki industrial waterfront + city
  kit.city(scene, [-1900, -900, WEST - 40, 900], { seed: 21, minH: 8, maxH: 70, cell: 26, fill: 0.78 });
  { const tl = [], rt = rng(31); for (let i = 0; i < 14; i++) { const x = WEST - 60 - rt() * 160, z = -500 + rt() * 1000, r = 7 + rt() * 6; tl.push({ s: [r * 2, 10 + rt() * 10, r * 2], p: [x, 7, z], c: 0xe8e4da }); } colorMesh(scene, tl); }
  for (let x = -1500; x < WEST; x += 10) for (const z of [-3.8, 3.8]) kit.box(scene, [10.2, 0.2, 7.6], 0x4f545a, [x + 5, 2.05, z]);
  // east: Kisarazu, low town + green hills
  kit.city(scene, [EAST + 60, 120, 1700, 700], { seed: 23, minH: 6, maxH: 30, cell: 24, fill: 0.7 });
  kit.city(scene, [EAST + 60, -700, 1700, -120], { seed: 27, minH: 6, maxH: 26, cell: 24, fill: 0.7 });
  for (let x = EAST; x < 1700; x += 10) for (const z of [-3.8, 3.8]) kit.box(scene, [10.2, 0.2, 7.6], 0x4f545a, [x + 5, 2.05, z]);
  { const rh = rng(17); for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x7fae66)); const s = 40 + rh() * 90; m.scale.set(s * 1.4, s * 0.55, s); m.position.set(1500 + rh() * 900, 0, -900 + rh() * 1800); m.castShadow = m.receiveShadow = true; scene.add(m); } }
  for (let i = 0; i < 40; i++) { const r = rng(40 + i); kit.tree(scene, [EAST + 20 + r() * 60, 2, (r() < 0.5 ? -1 : 1) * (20 + r() * 150)], 1.6 + r()); }
  const westAbut = colorMesh(scene, [beam([WEST - 40, 2.2, 0], [WEST, DECK - 0.2, 0], 16.4, 1.0, 0xd6d8d6)]);
  colorMesh(scene, [beam([EAST, DECK - 0.2, 0], [EAST + 40, 2.2, 0], 16.4, 1.0, 0xd6d8d6)]);

  // ---------------- the bridge (naive full-length, then only the east half stays) ----------------
  const spanG = girderGeo(SL), spanM = vcMat();
  const spans = [];
  for (let i = 0; i < NP - 1; i++) { const m = new THREE.Mesh(spanG, spanM); m.castShadow = m.receiveShadow = true; scene.add(m); spans.push({ m, xa: PX(i), xb: PX(i + 1), xm: PX(i) + SL / 2 }); }
  const pierGeo = new THREE.BoxGeometry(4, 1, 9); pierGeo.translate(0, 0.5, 0);
  const pierMat = kit.mat(0xd0ccc4);
  const piers = [];
  for (let k = 0; k < NP; k++) { const x = PX(k); const m = new THREE.Mesh(pierGeo, pierMat); m.castShadow = m.receiveShadow = true; m.position.set(x, -1, 0); scene.add(m); piers.push({ m, x, keep: x >= BR0 }); }
  const warn = kit.label(scene, '!', [0, 0, 0], 14, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // ---------------- Umihotaru island + rest stop ----------------
  const UMG = new THREE.Group(); scene.add(UMG);
  const halfZ = x => { const d = Math.max(0, Math.abs(x - UM.cx) - UM.a); return d >= UIR ? 0 : Math.sqrt(UIR * UIR - d * d); };
  {
    const L = [];
    for (let x = UM.x0; x < UM.x1; x += 2.5) { const hz = halfZ(x + 1.25); if (hz < 1) continue;
      L.push({ s: [2.52, 24, hz * 2], p: [x + 1.25, -10, 0], c: 0xd8cfb8 });
      L.push({ s: [2.52, 0.3, Math.max(0.1, hz * 2 - 6)], p: [x + 1.25, 2.1, 0], c: 0x9ec476 }); }
    for (let x = UM.x0 + 4; x < UM.x1 - 4; x += 3) L.push({ s: [3, 1.2, 1.2], p: [x, 2.6, -halfZ(x) + 1.2], c: 0x9a958c });
    L.push({ s: [PORTAL - UM.x0 + 30, 0.25, 16], p: [(PORTAL + 376) / 2 + 10, ISLY - 0.1, 0], c: 0x4a4f55 });
    L.push({ s: [376 - PORTAL, 0.12, 15], p: [(PORTAL + 376) / 2, ISLY + 0.05, 0], c: 0x55595f });
    // tunnel portal
    L.push({ s: [8, 9, 22], p: [PORTAL - 4, ISLY + 4.5, 0], c: 0xd6d2c8 }, { s: [8.4, 1.4, 23], p: [PORTAL - 4, ISLY + 9.4, 0], c: 0xbfbab0 });
    for (const z of [-4, 4]) L.push({ s: [0.4, 6, 7], p: [PORTAL + 0.05, ISLY + 3, z], c: 0x14171b });
    colorMesh(UMG, L);
  }
  const rest = restStop(UMG, { Lb: 130, Wb: 24 }); rest.position.set(UM.cx, 2.2, BZ);
  const ROOF = 2.2 + rest.userData.roofY;
  { const r = rng(77); for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) { const x = UM.cx - 60 + r() * 118, z = BZ - 9 + r() * 18; kit.car(UMG, [x, 2.2 + k * rest.userData.lvl + 0.3, z], P.cars[(i + k) % P.cars.length], r() < 0.5 ? 0 : Math.PI); } }
  const roofPeople = kit.crowd(UMG, 26, [UM.cx - 55, BZ - 10, UM.cx + 50, BZ + 10], ROOF, 13);
  roofPeople.forEach(p => p.scale.setScalar(1.6));
  const ramp = new THREE.Group(); scene.add(ramp);
  for (let i = 0; i < 22; i++) { const xa = 345 + i * 2.5, xb = xa + 2.5; colorMesh(ramp, [beam([xa, roadY(xa) - 0.3, 0], [xb, roadY(xb) - 0.3, 0], 16.4, 0.6, 0x55595f)]); }

  // ---------------- clay cutaway at Umihotaru (S7-S9) ----------------
  const clay = new THREE.Group(); scene.add(clay);
  const clayMat = kit.mat(0xb08a62, { unique: true, transparent: true, opacity: 0.42 }); clayMat.depthWrite = false;
  kit.box(clay, [320, 36, 170], 0, [UM.cx, -48, -35], { material: clayMat });
  const blobs = [];
  { const rb = rng(9); for (let i = 0; i < 260; i++) { const x = UM.cx - 145 + rb() * 290, z = -110 + rb() * 150; if (inUM(x, z, -2)) continue; const m = kit.box(clay, [3 + rb() * 3, 1.2, 3 + rb() * 3], 0, [x, -12.6, z], { material: kit.mat(0xc49c70) }); blobs.push({ m, ph: rb() * 6, x }); } }
  const sandCols = [];
  { const rc = rng(5); for (let i = 0; i < 40; i++) { const x = UM.x0 + 8 + (i % 10) * 18 + rc() * 4, z = -6 - Math.floor(i / 10) * 9; sandCols.push({ r: kit.rod(clay, [x, -12, z], [x, -44, z], 1.3, 0xf2d59a, { emissive: 0xe8c070, emissiveIntensity: 0.35 }), i }); } }
  const cementMat = kit.mat(0x9aa4ad, { unique: true, transparent: true, opacity: 0 }); cementMat.depthWrite = false;
  kit.box(clay, [200, 30, 40], 0, [UM.cx, -44, -22], { material: cementMat });
  const barge = new THREE.Group(); scene.add(barge);
  colorMesh(barge, [{ s: [34, 3.5, 14], p: [0, 0.2, 0], c: 0x3a5a3f }, { s: [34.2, 0.5, 14.2], p: [0, 2.1, 0], c: 0x7d848b }, { s: [2, 38, 2], p: [8, 21, 0], c: 0xf2b632 }, { s: [2, 38, 2], p: [8, 21, 4], c: 0xf2b632 },
    beam([-6, 2, 0], [8, 38, 2], 1.2, 1.2, 0xe6a52a), { s: [8, 6, 8], p: [-9, 5.5, 0], c: 0xf4f1ea }, { s: [8.2, 1.3, 8.2], p: [-9, 7.5, 0], c: 0x2d3a46 }]);
  const pipe = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.9, 0x3a3f47);
  clay.visible = false; barge.visible = false;

  // ---------------- main tunnel (x-ray view): twin tubes ----------------
  const tubeMat = kit.mat(0x18b8ff, { unique: true, emissive: 0x0a8cff, emissiveIntensity: 1.1 }); tubeMat.fog = false;
  const tubes = [-6, 6].map(z => { const m = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1, 20), tubeMat); m.rotation.z = Math.PI / 2; m.position.set(0, TUNY, z); scene.add(m); return m; });
  const tubeDive = colorMesh(scene, [beam([PORTAL, ISLY - 1, 0], [PORTAL - 60, TUNY, 0], 20, 9, 0xcfe8ff)], tubeMat);
  const setTubes = (x0, x1) => tubes.forEach(m => { m.scale.y = Math.max(0.01, x1 - x0); m.position.x = (x0 + x1) / 2; });

  // ---------------- TBM diorama under the bay (S10-S13) ----------------
  const DX = -800, DIO = new THREE.Group(); scene.add(DIO);
  const darkClay = kit.mat(0x8a6c50), darkClay2 = kit.mat(0x7a5e45);
  kit.box(DIO, [260, 40, 40], 0, [DX, -52, -28], { material: darkClay });
  kit.box(DIO, [260, 14, 60], 0, [DX, -50, 20], { material: darkClay2 });
  { const rr = rng(66), L = []; for (let i = 0; i < 500; i++) { const x = DX - 125 + rr() * 250, y = -36 + rr() * 22, s = 0.6 + rr() * 2.2; L.push({ s: [s, s * 0.7, s], p: [x, y, -8 + rr() * 0.8], c: [0x6e5640, 0xa08262, 0x5d4a38, 0xd9d2c0][i % 4], ry: rr() * 3 }); }
    for (let i = 0; i < 300; i++) { const x = DX - 125 + rr() * 250, z = -8 + rr() * 36, s = 0.5 + rr() * 1.6; L.push({ s: [s, s * 0.6, s], p: [x, -36 + s * 0.3, z], c: [0x6e5640, 0xa08262, 0x5d4a38][i % 3], ry: rr() * 3 }); }
    colorMesh(DIO, L); }
  const RT = 6;
  const tbmA = tbm(DIO, RT, { body: 0xf2b632 }), tbmB = tbm(DIO, RT, { body: 0xe86a5c });
  tbmB.rotation.y = Math.PI;
  const ringGeo = new THREE.CylinderGeometry(RT + 0.15, RT + 0.15, 1.75, 24, 1, true), ringMat = new THREE.MeshStandardMaterial({ color: 0xcfcac0, side: THREE.DoubleSide, roughness: 0.8 });
  const seamGeo = new THREE.TorusGeometry(RT + 0.2, 0.14, 4, 24), seamMat = new THREE.MeshStandardMaterial({ color: 0x6b6f73 });
  const rings = [];
  for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 70; k++) {
    const x = DX + side * (14 + k * 1.8), g = new THREE.Group(); g.position.set(x, TUNY, 0); DIO.add(g);
    const r = new THREE.Mesh(ringGeo, ringMat); r.rotation.z = Math.PI / 2; g.add(r);
    const s = new THREE.Mesh(seamGeo, seamMat); s.rotation.y = Math.PI / 2; s.position.x = 0.88; g.add(s);
    rings.push({ g, x, side });
  }
  const headA = t => lerp(DX - 30, DX - 4.5, prog(t, T0(10), T0(13) - T0(10), ease.linear)) + 4.0 * prog(t, T0(13) + D(13) * 0.55, D(13) * 0.35, ease.inOut);
  const headB = t => lerp(DX + 30, DX + 4.5, prog(t, T0(10), T0(13) - T0(10), ease.linear)) - 4.0 * prog(t, T0(13) + D(13) * 0.55, D(13) * 0.35, ease.inOut);
  const leak = new THREE.Group(); DIO.add(leak);
  const leakMat = new THREE.MeshStandardMaterial({ color: 0x4fa8e8, emissive: 0x2f7fc4, emissiveIntensity: 0.5 });
  const drops = []; { const rd = rng(4); for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), leakMat); leak.add(m); drops.push({ m, a: rd() * Math.PI * 2, ph: rd(), sp: 6 + rd() * 6 }); } }
  const iceMat = kit.mat(0xbfeaff, { unique: true, transparent: true, opacity: 0.5, emissive: 0x9fdcff, emissiveIntensity: 0.45 }); iceMat.depthWrite = false;
  const ice = kit.box(DIO, [30, 20, 20], 0, [DX, TUNY, 0], { material: iceMat, center: true });
  const frost = []; { const rf = rng(8); for (let i = 0; i < 120; i++) { const m = kit.box(DIO, [0.7, 0.7, 0.7], 0xffffff, [0, 0, 0], { center: true, emissive: 0xffffff, emissiveIntensity: 0.6 }); const a = rf() * Math.PI * 2; frost.push({ m, x: DX - 14 + rf() * 28, a, r: 8 + rf() * 2.5, d: rf() }); } }
  const dim14 = kit.rod(DIO, [0, 0, 0], [0, 1, 0], 0.25, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.7 });
  DIO.visible = false;

  // ---------------- Kaze no To island (S14+) ----------------
  const kzIslMat = kit.mat(0xe9e6de, { unique: true, transparent: true, opacity: 1 });
  const KZG = new THREE.Group(); KZG.position.set(KZ.x, 0, 0); scene.add(KZG);
  {
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(KZ.r, KZ.r + 3, 26, 40), kzIslMat); isl.position.y = -10.5; isl.castShadow = isl.receiveShadow = true; KZG.add(isl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(KZ.r, 1.2, 6, 40), kit.mat(0x9a958c)); rim.rotation.x = Math.PI / 2; rim.position.y = 2.6; KZG.add(rim);
    const L = [{ s: [26, 3, 16], p: [0, 3.5, -10], c: 0xf4f1ea }, { s: [10, 1, 10], p: [-12, 2.6, 12], c: 0x55595f }];
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; L.push({ s: [1.4, 1.4, 1.4], p: [Math.cos(a) * (KZ.r - 1), 3.4, Math.sin(a) * (KZ.r - 1)], c: 0x3d7fc4 }); }
    colorMesh(KZG, L);
  }
  const towerA = ventTower(KZG, { H: 36, rx: 9, rz: 6, slope: 0.65, bands: 10 }); towerA.position.set(-8, 2.2, 3);
  const towerB = ventTower(KZG, { H: 27, rx: 7.5, rz: 5, slope: -0.6, bands: 8 }); towerB.position.set(11, 2.2, 2); towerB.rotation.y = 0.3;
  // wind streaks + exhaust puffs (S15)
  const NW = 220, windM = new THREE.InstancedMesh(new THREE.BoxGeometry(9, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), NW);
  scene.add(windM); windM.visible = false;
  const windP = []; { const rw = rng(12); for (let i = 0; i < NW; i++) windP.push({ x: rw() * 260, y: 3 + rw() * 46, z: -45 + rw() * 90, v: 34 + rw() * 18 }); }
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.75, roughness: 1 }); puffMat.depthWrite = false;
  const puffs = []; for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), puffMat); scene.add(m); puffs.push({ m, ph: i / 28, tw: i % 2 }); }

  // ---------------- quake cutaway at Kaze no To (S16) ----------------
  const QK = new THREE.Group(); scene.add(QK);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 34, 28), kit.mat(0xd6d2c8)); shaft.position.set(KZ.x, -15, 0); QK.add(shaft);
  { const rr = rng(21), L = []; for (let i = 0; i < 160; i++) { const x = KZ.x - 130 + rr() * 260, s = 0.6 + rr() * 2; L.push({ s: [s, s * 0.7, s], p: [x, -12 - rr() * 1.2, -10 - rr() * 40], c: [0x56705f, 0x8a9a7a, 0x6d7f6a][i % 3], ry: rr() * 3 }); } colorMesh(QK, L); }
  const qClay = kit.box(QK, [280, 30, 50], 0, [KZ.x, -45, -32], { material: darkClay });
  const segMat = new THREE.MeshStandardMaterial({ color: 0xcfcac0, roughness: 0.7 });
  const QSEG = 10, QL = 11.5, qsegs = [], qjoints = [];
  const jointMat = kit.mat(0x222222, { unique: true, emissive: 0xff8a2b, emissiveIntensity: 0 });
  for (const side of [-1, 1]) for (let k = 0; k < QSEG; k++) {
    const g = new THREE.Group(); QK.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, QL - 0.7, 22), segMat); m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
    for (const dx of [-QL / 4, QL / 4]) { const s = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.12, 4, 22), seamMat); s.rotation.y = Math.PI / 2; s.position.x = dx; g.add(s); }
    qsegs.push({ g, side, k, xc: KZ.x + side * (11 + QL / 2 + k * QL) });
    if (k < 3) { const j = new THREE.Mesh(new THREE.TorusGeometry(4.7, 0.6, 8, 24), jointMat); j.rotation.y = Math.PI / 2; QK.add(j); qjoints.push({ j, side, k, x: KZ.x + side * (11 + k * QL) }); }
  }
  const crackMat = kit.mat(0xff3b2a, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 1 });
  const cracks = [-1, 1].map(s => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) kit.box(g, [0.4, 2.2, 0.4], 0, [0, (i - 2) * 1.8, 4.7], { material: crackMat, center: true }).rotation.z = (i % 2 ? 0.6 : -0.6); g.position.set(KZ.x + s * 11.5, TUNY, 0); QK.add(g); return g; });
  QK.visible = false;

  // ---------------- tunnel interior set for the Gus gag (S17) ----------------
  const IY = -420, INT = new THREE.Group(); scene.add(INT);
  const IR2 = 8, ILEN = 1400;
  { const wall = new THREE.Mesh(new THREE.CylinderGeometry(IR2, IR2, ILEN, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xd9d4ca, side: THREE.BackSide, roughness: 0.8, emissive: 0x3a3630, emissiveIntensity: 0.6 }));
    wall.rotation.z = Math.PI / 2; wall.position.set(ILEN / 2, IY, 0); INT.add(wall);
    const L = [{ s: [ILEN, 0.6, 13], p: [ILEN / 2, IY - 4.8, 0], c: 0x4a4f55 }];
    for (let x = 2; x < ILEN; x += 7) { L.push({ s: [3, 0.05, 0.2], p: [x, IY - 4.48, 0], c: 0xf4f2ec }); }
    for (const z of [-6.6, 6.6]) L.push({ s: [ILEN, 1.0, 1.0], p: [ILEN / 2, IY - 4.2, z], c: 0xe8e4da });
    for (let x = 1; x < ILEN; x += 3) for (const z of [-7.2, 7.2]) L.push({ s: [0.3, 3.2, 0.3], p: [x, IY - 1.5, z * 0.97], c: 0xbfbab0 });
    colorMesh(INT, L);
    const lampM = kit.mat(0xffe2a0, { emissive: 0xffc860, emissiveIntensity: 1.2 });
    const lg = new THREE.BoxGeometry(2.4, 0.3, 0.6), lm = new THREE.InstancedMesh(lg, lampM, Math.floor(ILEN / 4) * 2), o = new THREE.Object3D(); let n = 0;
    for (let x = 2; x < ILEN; x += 4) for (const z of [-5.2, 5.2]) { o.position.set(x, IY + 5.6, z); o.rotation.set(z > 0 ? 0.6 : -0.6, 0, 0); o.updateMatrix(); lm.setMatrixAt(n++, o.matrix); }
    INT.add(lm);
    const sg = new THREE.BoxGeometry(0.25, 0.5, 15.5), sgm = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x9a958c }), Math.floor(ILEN / 6)); n = 0;
    for (let x = 0; x < ILEN; x += 6) { o.position.set(x, IY + 7.4, 0); o.rotation.set(0, 0, 0); o.updateMatrix(); sgm.setMatrixAt(n++, o.matrix); } INT.add(sgm);
  }
  const ROADI = IY - 4.5;
  const intCars = []; { const rc = rng(91); for (let i = 0; i < 16; i++) intCars.push({ c: i % 5 === 2 ? truck(INT, [0xf2c14e, 0x4f8fd6][i % 2]) : kit.car(INT, [0, 0, 0], P.cars[i % P.cars.length]), z: i % 2 ? -2.4 : 2.4, x0: rc() * 420 - 200, v: 30 + rc() * 8 }); }
  const mini = van(INT, 0xf4f1ea);
  INT.visible = false;
  const gusV = 15, gusX = t => 60 + gusV * (t - T0(17));
  const tPass = T0(17) + D(17) * 0.62;
  const vanX = t => gusX(tPass) + 34 * (t - tPass);

  // ---------------- ships, boats ----------------
  const ambient = [];
  [[-190, 7, -900, 80], [-260, -6, 300, 66], [230, -7, 100, 70], [300, 6, -600, 58], [-380, 6, 0, 64], [420, -5, -300, 52], [-470, 6, 400, 72]].forEach(([z, v, x0, L], i) => {
    const s = ship(scene, { L, W: L / 5.6, seed: 3 + i * 7, hull: [0x2f3a4a, 0x2a5d8f, 0x3d3d3d, 0x7a2f2f][i % 4] }); ambient.push({ s, z, v, x0 });
  });
  const channel = [[-760, 8, -420, 70, 0x24324a], [-260, -7, 380, 64, 0x7a2f2f], [40, 6, -80, 56, 0x2a5d8f], [-620, -6, 200, 60, 0x3d3d3d]].map(([x, v, z0, L, hull], i) => { const s = ship(scene, { L, W: L / 5.6, seed: 50 + i * 5, hull, stack: 4 }); return { s, x, v, z0 }; });
  const sails = [];
  for (let i = 0; i < 14; i++) { const r = rng(100 + i); const b = sailboat(scene, [0xffffff, 0xe86a5c, 0x4f8fd6][i % 3]); sails.push({ b, x0: WEST + r() * (EAST - WEST), z: (r() < 0.5 ? -1 : 1) * (50 + r() * 240), v: 2 + r() * 3 }); }
  const HX = -150;
  const hero = ship(scene, { L: 80, W: 14, seed: 5, stack: 4, hull: 0x24324a }); hero.rotation.y = -Math.PI / 2;
  const queue = [0, 1, 2].map(i => { const s = ship(scene, { L: 62 + i * 6, W: 12, seed: 60 + i * 3, stack: 3, hull: [0x7a2f2f, 0x2a5d8f, 0x3d3d3d][i] }); s.rotation.y = -Math.PI / 2; return s; });
  const TSTOP = T0(2) + 0.45;
  const heroZ = t => t < TSTOP ? -54 - 14 * (TSTOP - t) + 1.2 * Math.max(0, 1 - (TSTOP - t) * 3) ** 2 : t < T0(5) + 1.4 ? -54 + Math.sin(clamp((t - TSTOP) / 0.6) * Math.PI) * -1.2 : -54 + 14 * (t - T0(5) - 1.4) + 3 * (t - T0(5) - 1.4) ** 2;
  const qZ = (i, t) => { const stop = -120 - i * 75, start = stop - 160; return Math.min(stop, start + 30 * Math.max(0, t - T0(2) + 1)) + (t > T0(5) + 1.6 ? 14 * (t - T0(5) - 1.6) : 0); };
  on(t => {
    ambient.forEach(a => { const x = wrap(a.x0 + a.v * t, WEST + 30, EAST - 30); a.s.position.set(x, 0, a.z); a.s.rotation.y = a.v > 0 ? 0 : Math.PI; });
    channel.forEach(c => { c.s.position.set(c.x, 0, wrap(c.z0 + c.v * t, -520, 520)); c.s.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; c.s.visible = (t >= T0(5) + 1.2 || t < T0(1)) && !(Math.abs(c.s.position.z) < 50 && t < T0(6)); });
    sails.forEach((s, i) => { const x = wrap(s.x0 + s.v * t, WEST + 20, EAST - 20); s.b.position.set(x, 0, s.z); s.b.visible = !inUM(x, s.z, 10) && !inKZ(x, s.z, 10); s.b.rotation.y = 0.3 + Math.sin(t * 0.7 + i) * 0.1; s.b.rotation.x = Math.sin(t * 1.3 + i) * 0.06; });
    flecks.position.set(Math.sin(t * 0.5) * 3, 0, Math.cos(t * 0.4) * 2);
  });
  const jet = airliner(scene, 0x2f5fa8);

  // ---------------- traffic ----------------
  const laneZ = [-5.6, -2.0, 2.0, 5.6];
  const cars = [];
  const rC = rng(8);
  for (let i = 0; i < 80; i++) { const lane = i % 4, dr = lane < 2 ? -1 : 1; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]), lane, dir: dr, x0: -1400 + rC() * 2600, v: 20 + rC() * 9 }); }
  const trucks = [0, 1, 2, 3, 4, 5].map(i => ({ c: truck(scene, [0xf2c14e, 0x4f8fd6, 0xe86a5c][i % 3]), lane: [0, 3, 1, 2, 3, 0][i], dir: [0, 3, 1, 2, 3, 0][i] < 2 ? -1 : 1, x0: -1300 + i * 430, v: 17 }));
  on(t => [...cars, ...trucks].forEach(o => {
    const x = wrap(o.x0 + o.dir * o.v * t, -1500, 1300);
    let vis = t >= T0(1), y;
    if (t < tSwitch) { y = (x < WEST - 40 || x > EAST + 40) ? 2.2 : (x < WEST) ? lerp(2.2, DECK, (x - WEST + 40) / 40) : x > EAST ? lerp(DECK, 2.2, (x - EAST) / 40) : DECK; vis = vis && (x < WEST || x > EAST || t > appear(x) + 0.4); }
    else { y = x > EAST ? lerp(DECK, 2.2, clamp((x - EAST) / 40)) : x < WEST ? 2.2 : roadY(x); vis = vis && (x > EAST || x < WEST || (x > PORTAL && t >= T_ISL1)); }
    o.c.visible = vis; if (!vis) return;
    const yy = t < tSwitch ? y : x > EAST ? y : x < WEST ? 2.2 : roadY(x);
    const sl = t < tSwitch ? 0 : (roadY(x + 1) - roadY(x - 1)) / 2 * (x > PORTAL && x < EAST ? 1 : 0);
    o.c.position.set(x, yy, laneZ[o.lane]); o.c.rotation.set(0, o.dir > 0 ? 0 : Math.PI, Math.atan(sl * o.dir));
  }));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const hey = kit.bubble(scene, 'No fair!', [0, 0, 0], 2.2); hey.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); nextB.visible = false;
  const PT = [UM.cx + 30, ROOF + 1.25, BZ - 12];

  // ---------------- HUD labels (placed relative to the camera, kept out of the caption band) ----------------
  const hudL = (text, h, o = {}) => { const s = kit.label(scene, text, [0, 0, 0], h, o); s.visible = false; return s; };
  const lbl44 = hudL('4.4 km BRIDGE', 1.5), lbl95 = hudL('9.5 km TUNNEL', 1.5), lblClay = hudL('SOFT CLAY', 1.5), lblSand = hudL('SAND + CEMENT', 1.5);
  const lbl8 = hudL('8 MACHINES', 1.5), lbl14 = hudL('14 m WIDE', 1.5), lbl30 = hudL('−30 °C', 1.9, { color: '#bfeaff' });
  const lblKZ = hudL('KAZE NO TŌ', 1.5), lblSail = hudL('SAIL SHAPE', 1.5), lblJoint = hudL('FLEXIBLE JOINTS', 1.5, { color: '#ffd08a' });
  const lblUM = hudL('UMIHOTARU', 1.6), lbl500 = hudL('500 CARS', 1.5), lblDeck = hudL('VIEW DECK', 1.5);
  const lbl15 = hudL('15 km', 2.0), lbl97 = hudL('OPENED 1997', 1.5);
  const title1 = hudL('TOKYO BAY', 1.6), title2 = hudL('AQUA-LINE', 2.3), sub = hudL('Tokyo Bay, Japan · 1997', 1.2);
  const HUD_D = 20;
  const hud = (o, ny, nx = 0) => {
    const f = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3();
    camera.getWorldDirection(f); r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1);
    const half = HUD_D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    o.position.copy(camera.position).addScaledVector(f, HUD_D).addScaledVector(u, ny * half).addScaledVector(r, nx * half);
  };

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const sentenceAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (t >= T0(k)) i = k; return i; };
  const focus = [[-600, -190], [0, 0], [HX, -40], [HX, -100], [400, 0], [300, 0], [0, 0], [UM.cx, 0], [UM.cx, 0], [UM.cx, 0], [DX, 0], [DX, 0], [DX, 0], [DX, 0], [KZ.x, 0], [KZ.x, 0], [KZ.x, 0], [300, 0], [UM.cx, BZ], [0, 0], [330, 0], [UM.cx, BZ]];
  const dayHor = new THREE.Color(style.PALETTE.skyHorizon), goldHor = new THREE.Color('#ffe2b8');
  const UW = new THREE.Color(0x4f8f98), CLAYBG = new THREE.Color(0x5d7f84), TUN = new THREE.Color(0x3a3630);
  let baseBg = scene.background;
  let dir;
  const t44 = atS(/^4/, 5, 0.8) ?? T0(5) + 2.2, t95 = atS(/^nine/i, 6, 0.9) ?? T0(6) + 3, t8 = T0(11) + 0.05, t14 = atS(/^14/, 11, 0.9) ?? T0(11) + 1.8;
  const t30 = atS(/^30/, 13, 0.8) ?? T0(13) + 2, tKZ = atS(/^kaz/i, 14, 1.0) ?? T0(14) + 3.6, tFlex = atS(/^flex/i, 16, 1.0) ?? T0(16) + 2.6;
  const tUM = atS(/^umi/i, 18, 0.6) ?? T0(18) + 2, t500 = atS(/^500/, 18, 1.0) ?? T0(18) + 5, tView = atS(/^view/i, 18, 1.0) ?? T0(18) + 6.5;
  const t15 = atS(/^15/, 19, 0.6) ?? T0(19) + 0.5, t97 = atS(/^1997/, 19, 1.0) ?? T0(19) + 2.4;

  // ---------------- timeline ----------------
  on(t => {
    const si = sentenceAt(t), [fx, fz] = focus[si];
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120, sun.position.y, fz + 140);
    const gk = prog(t, T0(20) - 0.2, 1.4);
    setGolden(gk);
    if (scene.background && scene.background.isTexture) baseBg = scene.background;

    // ---- environment
    const xr6 = inS(t, 6), xrClay = inS(t, 7, 9), xrDio = inS(t, 10, 13), xrQ = inS(t, 16), xr19 = inS(t, 19), inTun = inS(t, 17);
    const xr = xrClay || xrDio || xrQ;
    if (inTun) { scene.background = TUN; scene.fog.color.copy(TUN); scene.fog.near = 40; scene.fog.far = 260; }
    else if (xrDio) { scene.background = UW; scene.fog.color.copy(UW); scene.fog.near = 50; scene.fog.far = 260; }
    else if (xr) { scene.background = CLAYBG; scene.fog.color.copy(CLAYBG); scene.fog.near = 120; scene.fog.far = 600; }
    else { scene.background = baseBg; scene.fog.color.copy(dayHor).lerp(goldHor, gk); scene.fog.near = 380; scene.fog.far = 1800; }
    if (gk === 0) hemi.intensity = inTun ? 1.1 : 1.5;
    sun.intensity = inTun ? 1.2 : 2.6;
    waterMat.opacity = xrClay || xrQ ? 0.35 : xr6 ? 0.5 : xr19 ? 0.45 : 1; waterMat.depthWrite = !(xrClay || xrQ || xr6 || xr19);
    seabed.visible = xrClay || xrQ; if (!xrQ) seabed.position.set(0, 0, 0);
    xfloor.visible = xr6 || xr19;
    waterMat.color.copy(xr6 || xr19 ? waterDeep : waterDay);
    const tunOn = xr6 || xr19 || t >= T1(6) && t < T0(7);
    tubes.forEach(m => (m.visible = (xr6 && t > T_TUN0) || xr19)); tubeDive.visible = tubes[0].visible;
    setTubes(xr19 ? WEST : tunFront(t), PORTAL - 58);
    tubeMat.emissiveIntensity = 1.0 + 0.35 * Math.sin(t * 6); void tunOn;

    // ---- naive bridge build + sinking
    spans.forEach(sp => {
      const a = appear(sp.xm);
      if (t < a) { sp.m.visible = false; return; }
      const drop = 14 * (1 - prog(t, a, 0.4, ease.out));
      let y = DECK, k = 0;
      if (sinks(sp.xm)) { k = sinkK(sp.xm, t); y = DECK - 40 * k; }
      sp.m.visible = k < 0.999;
      sp.m.position.set(sp.xm, y + drop, 0); sp.m.rotation.z = sinks(sp.xm) ? 0.12 * k * (Math.round(sp.xm / 60) % 2 ? 1 : -1) : 0;
    });
    piers.forEach(p => {
      const a = appear(p.x) - 0.15;
      let h = t < a ? 0 : prog(t, a, 0.35, ease.out) * (DECK - 4 + 1);
      if (!p.keep) h *= 1 - sinkK(p.x, t);
      p.m.visible = h > 0.05; p.m.scale.y = Math.max(0.01, h);
    });
    westAbut.visible = t < sinkStart(WEST) + 0.6;
    // ship queue + warning (S2-S3)
    hero.position.set(HX, 0, heroZ(t)); hero.visible = t < T0(7);
    hero.rotation.z = t > TSTOP && t < TSTOP + 0.8 ? Math.sin((t - TSTOP) * 18) * 0.012 * (1 - (t - TSTOP) / 0.8) : 0;
    queue.forEach((s, i) => { s.visible = t >= T0(2) - 0.5 && t < T0(7); s.position.set(HX + [-60, 50, -10][i], 0, qZ(i, t)); });
    showPop(warn, t, T0(3) + D(3) * 0.5, T0(4)); warn.position.set(HX, 40, heroZ(t) + 10);

    // ---- Umihotaru island
    const sinkWob = xrClay ? Math.min(prog(t, T0(7) + 0.2, 1.0, ease.out), 1 - prog(t, T0(9) + D(9) * 0.5, D(9) * 0.45, ease.inOut)) : 0;
    UMG.visible = t >= T_ISL; ramp.visible = t >= T_ISL + 0.5;
    UMG.position.y = lerp(-26, 0, prog(t, T_ISL, 1.0, ease.out)) - 5 * sinkWob;
    UMG.rotation.z = sinkWob * 0.025 * Math.sin(t * 7); UMG.rotation.x = sinkWob * 0.018 * Math.sin(t * 5.3 + 1);
    roofPeople.forEach((p, n) => { p.position.x = UM.cx - 55 + wrap(n * 4.3 + t * (1.2 + (n % 3) * 0.5) * (n % 2 ? 1 : -1), 0, 105); });

    // ---- clay + sand columns (S7-S9)
    clay.visible = xrClay;
    if (xrClay) {
      const firm = prog(t, T0(9) + 0.3, D(9) - 0.4);
      blobs.forEach(b => { b.m.position.y = -12.6 + (1 - firm) * 0.9 * Math.sin(t * 6 + b.ph + b.x * 0.05); });
      clayMat.color.setHex(0xb08a62).lerp(new THREE.Color(0x7d6a58), firm);
      sandCols.forEach(c => kit.growRod(c.r, prog(t, T0(9) + 0.1 + c.i * (D(9) * 0.6 / 40), 0.35, ease.out)));
      cementMat.opacity = 0.45 * prog(t, T0(9) + D(9) * 0.55, D(9) * 0.4);
    }
    barge.visible = inS(t, 8, 9);
    const bx = lerp(UM.x0 - 20, UM.x1 - 10, prog(t, T0(8) - 0.4, T1(9) - T0(8) + 0.4, ease.linear));
    barge.position.set(bx, 0, -UIR - 12); barge.rotation.y = 0;
    pipe.visible = inS(t, 9); { const yb = -12 - 30 * ((t * 1.6) % 1); pipe.position.set(bx + 8, 38, -UIR - 10); pipe.scale.y = 38 - yb; }

    // ---- TBM diorama (S10-S13)
    DIO.visible = xrDio;
    if (xrDio) {
      const ha = headA(t), hb = headB(t);
      tbmA.position.set(ha, TUNY, 0); tbmB.position.set(hb, TUNY, 0);
      tbmA.userData.head.rotation.x = t * 2.4; tbmB.userData.head.rotation.x = -t * 2.4;
      rings.forEach(r => { const tail = r.side < 0 ? ha - 2.2 * RT - 1 : hb + 2.2 * RT + 1; r.g.visible = r.side < 0 ? r.x < tail : r.x > tail; });
      const gap = hb - ha, lk = inS(t, 12) ? prog(t, T0(12) + 0.4, 0.5) : inS(t, 13) ? 1 - prog(t, T0(13) + 0.6, 1.2) : 0;
      leak.visible = lk > 0.02;
      drops.forEach(d => { const k = (t * 1.4 + d.ph) % 1, r = RT * 0.6 + k * d.sp * lk; d.m.position.set((ha + hb) / 2 + (d.ph - 0.5) * gap * 0.8, TUNY + Math.sin(d.a) * r - k * k * 6, Math.cos(d.a) * r); d.m.scale.setScalar(1.4 - k); });
      const ik = prog(t, T0(13) + 0.3, D(13) * 0.5, ease.out);
      ice.visible = ik > 0.01; ice.scale.set(Math.max(0.01, ik), Math.max(0.01, ik), Math.max(0.01, ik));
      iceMat.emissiveIntensity = 0.35 + 0.25 * Math.sin(t * 5);
      frost.forEach(f => { const k = clamp((ik - f.d * 0.6) / 0.4); f.m.visible = k > 0.01; f.m.position.set(f.x, TUNY + Math.sin(f.a + t * 0.2) * f.r * ik, Math.cos(f.a + t * 0.2) * f.r * ik); f.m.scale.setScalar(k); });
      dim14.visible = t >= t14 - 0.1 && t < T0(12);
      if (dim14.visible) { dim14.position.set(ha + 0.8, TUNY - RT, RT + 0.6); dim14.scale.y = 2 * RT * prog(t, t14 - 0.1, 0.4); }
    }

    // ---- Kaze no To (S14+)
    KZG.visible = t >= T_KZ; kzIslMat.opacity = xrQ ? 0.25 : 1; kzIslMat.depthWrite = !xrQ;
    const kzk = prog(t, T_KZ, 1.0, ease.out);
    KZG.position.y = (xrQ ? Math.sin(t * 23) * 0.5 : 0) + lerp(-26, 0, kzk);
    towerA.scale.y = Math.max(0.01, prog(t, T_KZ + 0.7, 0.9, ease.back)); towerB.scale.y = Math.max(0.01, prog(t, T_KZ + 0.9, 0.9, ease.back));
    const windOn = inS(t, 15) || (inS(t, 14) && t > T0(14) + D(14) * 0.6);
    windM.visible = windOn;
    if (windOn) {
      const o = new THREE.Object3D();
      windP.forEach((w, i) => {
        const x = KZ.x - 130 + wrap(w.x + w.v * t, 0, 260), dx = x - KZ.x;
        const bump = Math.exp(-(dx * dx) / 500), push = Math.sign(w.z || 1) * 16 * bump * Math.max(0, 1 - Math.abs(w.z) / 40);
        const lift = w.y < 40 ? 6 * bump * (1 - w.y / 40) : 0;
        o.position.set(x, w.y + lift, w.z + push); o.rotation.set(0, -Math.atan(Math.sign(w.z || 1) * 16 * bump * (-2 * dx / 500)), 0); o.scale.set(1, 1, 1); o.updateMatrix(); windM.setMatrixAt(i, o.matrix);
      });
      windM.instanceMatrix.needsUpdate = true;
    }
    puffs.forEach(p => {
      p.m.visible = windOn;
      if (!windOn) return;
      const k = (t * 0.45 + p.ph) % 1, tw = p.tw ? towerB : towerA, top = 2.2 + (p.tw ? 27 : 36) + (p.tw ? -0.6 : 0.65) * 0;
      p.m.position.set(KZ.x + tw.position.x + k * 30, top + k * 14, tw.position.z + Math.sin(p.ph * 20) * 3);
      p.m.scale.setScalar(1.5 + k * 5);
    });

    // ---- quake cutaway (S16)
    QK.visible = xrQ;
    if (xrQ) {
      const flex = prog(t, tFlex - 0.4, 0.6), amp = 1.6;
      const dy = x => amp * Math.sin(0.05 * x - t * 9);
      const shY = Math.sin(t * 23) * 0.5;
      shaft.position.y = -15 + shY; seabed.position.set(Math.sin(t * 19) * 0.8, shY, 0);
      qsegs.forEach(s => {
        const xr2 = s.xc, rigid = shY + dy(KZ.x + s.side * 40) * 0.25 * Math.sign(s.k + 1), flexY = dy(xr2) * clamp((s.k + 1) / 3);
        const y = lerp(rigid, flexY, flex) + TUNY;
        const sl = lerp(0, (dy(xr2 + 1) - dy(xr2 - 1)) / 2 * clamp((s.k + 1) / 3), flex);
        s.g.position.set(xr2, y, 0); s.g.rotation.z = Math.atan(sl);
      });
      qjoints.forEach(j => { const y = lerp(shY, dy(j.x) * clamp(j.k / 3), flex); j.j.position.set(j.x, TUNY + y, 0); j.j.scale.setScalar(1 + 0.08 * Math.sin(t * 14) * flex); });
      jointMat.emissiveIntensity = 1.4 * flex;
      const crackOn = flex < 0.2 && t > T0(16) + 0.4;
      cracks.forEach((c, i) => { c.visible = crackOn && Math.sin(t * 16 + i) > -0.3; c.position.y = TUNY + shY; });
    }

    // ---- tunnel interior (S17)
    INT.visible = inTun;
    if (inTun) {
      intCars.forEach(o => { const x = wrap(o.x0 + gusX(t) + (o.v - gusV) * (t - T0(17)) * 0.5 + o.v * 0.0, gusX(t) - 120, gusX(t) + 200); o.c.position.set(x, ROADI, o.z); o.c.rotation.y = 0; o.c.visible = Math.abs(x - gusX(t)) > 6 || o.z < 0; });
      mini.position.set(Math.max(gusX(t) - 40, vanX(t)), ROADI, 2.2); mini.visible = true;
    }

    // ---- Gus
    let gusOn = false;
    if (inTun) {
      gusOn = true; gus.scale.setScalar(1.4);
      const gx = gusX(t), wob = Math.sin(t * 9) * 0.25, after = prog(t, tPass, 0.5);
      gus.position.set(gx, ROADI + 2.6 + wob - after * 0.6, 4.6); gus.rotation.set(after * 0.25 * Math.sin(t * 20), 0, 0.12 + after * 0.15);
      gus.userData.flap(t, true);
      hey.visible = false;
    }
    if (t >= T0(21) - 0.1) {
      gusOn = true; gus.scale.setScalar(2.0); const k = prog(t, T0(21) - 0.1, 1.1, ease.out);
      gus.position.set(PT[0] + lerp(-30, 0, k), PT[1] + lerp(16, 0, k), PT[2] + lerp(-26, 0, k)); gus.rotation.set(0, -2.4 + 0.12 * Math.sin(t * 2) * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nextB.position.set(PT[0] + 1.2, PT[1] + 3.6, PT[2]); showPop(nextB, t, T0(21) + 0.8, 1e9);

    // ---- jet (hook + flyover)
    { const k = t + 1.5; jet.position.set(-1300 + 70 * k, 30 + 9 * k, -520); jet.rotation.set(0, 0, 0.18); jet.visible = t < T0(1) + 0.3; }

    // ---- HUD labels (needs this frame's camera)
    if (dir) {
      dir.apply(t); camera.updateMatrixWorld();
      showPop(lbl44, t, t44 - 0.15, T0(6)); showPop(lbl95, t, t95 - 0.15, T0(7));
      showPop(lblClay, t, atS(/^soft/i, 7, 1) - 0.15 || T0(7) + 1, T0(8) + 0.2); showPop(lblSand, t, T0(9) + 0.3, T0(10));
      showPop(lbl8, t, t8, T0(12)); showPop(lbl14, t, t14 - 0.15, T0(12)); showPop(lbl30, t, t30 - 0.15, T0(14));
      showPop(lblKZ, t, tKZ - 0.15, T0(15)); showPop(lblSail, t, T0(15) + 0.3, T0(16)); showPop(lblJoint, t, tFlex - 0.15, T0(17));
      showPop(hey, t, tPass + 0.25, T0(18));
      showPop(lblUM, t, tUM - 0.15, T0(19)); showPop(lbl500, t, t500 - 0.15, tView - 0.15); showPop(lblDeck, t, tView - 0.15, T0(19));
      showPop(lbl15, t, t15 - 0.15, T0(20)); showPop(lbl97, t, t97 - 0.15, T0(20));
      showPop(title1, t, T0(20) + 0.4, T0(21)); showPop(title2, t, T0(20) + 0.7, T0(21)); showPop(sub, t, T0(20) + 1.2, T0(21));
      for (const o of [lbl44, lbl95, lblClay, lblSand, lbl30, lblKZ, lblSail, lblJoint]) hud(o, 0.62);
      hud(lbl8, 0.64); hud(lbl14, -0.62); hud(lblUM, 0.66); hud(lbl500, -0.62); hud(lblDeck, -0.62); hud(lbl15, 0.66); hud(lbl97, -0.62);
      hud(hey, 0.42, -0.05);
      hud(title1, 0.82); hud(title2, 0.52); hud(sub, -0.62);
    }
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const orb = (cf, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => {
    const c = cf(t), k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k);
    return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, k), c[2] + Math.cos(a) * r], look: [c[0], c[1] + ly, c[2]] };
  };
  const front = t => WEST + (t - T0(1) - 0.1) / (D(1) - 0.3) * (EAST - WEST);
  // S0 hook: whip low around a container ship, jet climbing out behind
  dir.follow(0, (t, u) => { const p = ambient[0].s.position, k = ease.inOut(u); return { pos: [p.x + lerp(-55, 50, u), lerp(3, 9, u), p.z + lerp(17, 30, k)], look: [p.x + lerp(-25, 90, k), lerp(6, 12, k), p.z - lerp(0, 10, k)] }; });
  // S1 the naive bridge marches across; chase the build front
  dir.follow(T0(1), (t, u) => { const x = Math.max(WEST + 20, front(t)); return { pos: [x + 26, 13, -24], look: [x - 50, 7, 0] }; });
  // S2-S3 hero ship stops short at the low deck, then rise to see the queue
  dir.follow(T0(2), (t, u) => { const k = sm((u - 0.2) / 0.8), sw = ease.out(clamp(u / 0.3)); return { pos: [lerp(HX + 55, HX - 15, sw) + lerp(0, 60, k), lerp(11, 42, k), lerp(14, 46, k)], look: [lerp(HX + 10, HX - 5, sw), lerp(12, 4, k), lerp(-22, -150, k)] }; });
  // S4-S5 low dolly along the deck as the west half sinks away; keep the east half in view
  dir.follow(T0(4), (t, u) => { const x = lerp(700, 450, ease.out(u)), k = sm((u - 0.45) / 0.55); return { pos: [x, lerp(10.5, 42, u), lerp(-10, -75, u)], look: [lerp(x - 70, x + 170, k), lerp(7, 4, u), lerp(0, 10, u)] }; });
  // S6 tunnel grows west from the new island
  dir.follow(T0(6), (t, u) => ({ pos: [lerp(420, 120, u), lerp(30, 62, u), lerp(75, 125, u)], look: [lerp(250, -260, u), lerp(-6, -22, u), 0] }));
  // S7 x-ray: the island sinks into soft clay
  dir.follow(T0(7), orb(() => [UM.cx, -18, 0], 135, 110, 14, 9, Math.PI + 0.35, Math.PI - 0.1, 0, ease.linear));
  // S8-S9 the barge rams sand columns
  dir.follow(T0(8), (t, u) => { const bxx = lerp(UM.x0 - 20, UM.x1 - 10, prog(t, T0(8) - 0.4, T1(9) - T0(8) + 0.4, ease.linear)); return { pos: [bxx + 30, lerp(16, -6, u), lerp(-110, -128, u)], look: [bxx - 4, lerp(2, -26, u), -30] }; });
  // S10-S11 close on the spinning cutter, then pull back along the machine
  dir.follow(T0(10), (t, u) => { const ha = headA(t); return { pos: [ha + lerp(11, -6, sm(u)), TUNY + lerp(1, 5, u), lerp(9, 22, sm(u))], look: [ha + lerp(-1, -8, u), TUNY, 0] }; });
  // S12-S13 the two machines meet; freeze
  dir.follow(T0(12), orb(() => [DX, TUNY, 0], 30, 21, 5, 2, 0.55, -0.45, 0, ease.linear));
  // S14 Kaze no To rises
  dir.follow(T0(14), orb(() => [KZ.x, 10, 0], 88, 58, 22, 12, 2.6, 1.3, 4, ease.linear));
  // S15 wind slides around the sail-shaped towers
  dir.follow(T0(15), orb(() => [KZ.x, 18, 0], 52, 40, 4, 12, -0.6, 0.6, 4, ease.linear));
  // S16 quake: cutaway under the island, with shake
  dir.follow(T0(16), (t, u) => { const sh = 1.1; return { pos: [KZ.x + lerp(-48, 40, u) + Math.sin(t * 41) * sh, TUNY + 4 + Math.sin(t * 37) * sh, 56 + Math.cos(t * 29) * sh], look: [KZ.x + lerp(-14, 14, u), TUNY - 3, 0] }; });
  // S17 Gus races the traffic inside the tunnel
  dir.follow(T0(17), (t, u) => { const gx = gusX(t); return { pos: [gx - lerp(8, 6, u), ROADI + 3.6, lerp(1.0, 0.0, u)], look: [gx + 5, ROADI + 2.4, 3.6] }; });
  // S18 Umihotaru: orbit the rest stop
  dir.follow(T0(18), orb(() => [UM.cx, 10, BZ], 86, 58, 30, 16, 2.4, 0.9, 0, ease.linear));
  // S19 high flyover of the whole route, tunnel glowing
  dir.follow(T0(19), (t, u) => { const x = lerp(-900, 260, u); return { pos: [x, lerp(115, 140, u), -240], look: [x + 240, -10, 0] }; });
  // S20 golden hero over Umihotaru and the bridge
  dir.follow(T0(20), (t, u) => ({ pos: [lerp(540, 405, u), lerp(15, 21, u), lerp(-13, -30, u)], look: [lerp(310, 285, u), lerp(7, 9, u), lerp(4, 12, u)] }));
  // S21 Gus lands on the view deck railing
  dir.follow(T0(21), orb(() => PT, 18, 12, 5, 2.5, 3.9, 3.0, 1, ease.linear));

  dir.punch([T0(2) + 0.45, t44, t95, T0(10) + 0.1, at(/^8$|^eight/i, T0(11)), t14, t30, tKZ, tFlex, tPass, t500, t15, t97, T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t44, t95, T0(9) + 0.3, t8, t14, t30, tKZ, tFlex, tPass + 0.25, tUM, t500, t15, T0(20) + 0.4, T0(21) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: TSTOP, type: 'thud' }, { t: T0(3) + D(3) * 0.5, type: 'ding' }, { t: T0(13) + D(13) * 0.9, type: 'ding' }, { t: T0(16) + 0.3, type: 'thud' }, { t: T_ISL + 0.9, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
