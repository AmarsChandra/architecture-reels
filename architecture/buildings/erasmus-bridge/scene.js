// Erasmus Bridge (Rotterdam) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World scale: 1 unit = 2 m. River runs along x; the bridge crosses it along z (north bank z < -170, south bank z > 100).
import { withFollow, overlayGuard, movRod, setRod, rain, rippleTexture, chop, cityBlock, texBox, cityMats, arrow, aimArrow, barge, tallShip, tug, swan, roadTexture } from './lib.js';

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
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, a, b) => t >= T0(a) && t < (b == null ? T0(a + 1) : T0(b));

  // ---------------- constants ----------------
  const NQ = -170, SQ = 100, QY = 2.5;           // quay edges and quay height
  const DY = 7, DH = 1.4, HW = 7.8;              // deck top, deck depth, deck half-width
  const ZN = -285, ZB = 55, ZH = 100, ZS = 118;  // deck north end, bascule north edge, bascule hinge, deck south end (401 u ≈ 802 m)
  const PZ = 25;                                 // pylon station
  const LOWY = 3.6;                              // naive low bridge deck top

  // ---------------- world ----------------
  const seaMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1, map: rippleTexture() });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), seaMat); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  const wave = chop(scene, 0x6aaecf, 150, 50); wave.position.y = 0.05;
  // banks
  kit.box(scene, [1600, QY + 1, 700], P.ground, [0, -1, NQ - 350]);
  kit.box(scene, [1600, QY + 1, 700], P.ground, [0, -1, SQ + 350]);
  kit.box(scene, [1600, 0.6, 1.2], 0x8f8a80, [0, QY - 0.3, NQ - 0.6]);
  kit.box(scene, [1600, 0.6, 1.2], 0x8f8a80, [0, QY - 0.3, SQ + 0.6]);
  kit.plane(scene, [1600, 14], 0xcfc6b4, [0, QY + 0.02, NQ - 8]);
  kit.plane(scene, [1600, 14], 0xcfc6b4, [0, QY + 0.02, SQ + 8]);
  kit.plane(scene, [1600, 10], 0x5d6166, [0, QY + 0.03, NQ - 22]);
  kit.plane(scene, [1600, 10], 0x5d6166, [0, QY + 0.03, SQ + 22]);
  kit.plane(scene, [16, 260], 0x5d6166, [0, QY + 0.03, SQ + 130]);
  const rT = rng(9);
  for (let x = -400; x <= 400; x += 14) { if (Math.abs(x) < 16) continue; kit.tree(scene, [x + rT() * 4, QY, NQ - 15], 0.55 + rT() * 0.2); kit.tree(scene, [x + rT() * 4, QY, SQ + 15], 0.55 + rT() * 0.2); }

  // city on both banks (keeps a corridor for the bridge road); anchor-block sites must hold buildings
  const rc = rng(31);
  const cityN = cityBlock(scene, [-420, NQ - 330, 420, NQ - 30], rc, { minH: 8, maxH: 46, cell: 22, fill: 0.82, y: QY, skip: (x, z) => Math.abs(x) < 16 });
  const cityS = cityBlock(scene, [-420, SQ + 32, 420, SQ + 320], rc, { minH: 8, maxH: 40, cell: 22, fill: 0.8, y: QY, skip: (x, z) => Math.abs(x) < 16 });
  const mats = cityMats();
  for (const [x, z, h] of [[-30, 210, 72], [-170, 260, 60], [60, 160, 84], [96, 140, 54], [130, 180, 66]]) cityS.push({ m: texBox(scene, 16, h, 16, mats[(x + z) % 5 < 0 ? 0 : (x + z) % 5], [x, QY, z]), x, z, w: 16, d: 16, h });
  for (const [x, z, h] of [[-60, -240, 64], [70, -230, 58], [140, -260, 76]]) cityN.push({ m: texBox(scene, 15, h, 15, mats[2], [x, QY, z]), x, z, w: 15, d: 15, h });
  const allB = [...cityN, ...cityS];

  // crowds on both quays
  const crowdN = kit.crowd(scene, 110, [-90, NQ - 13, 90, NQ - 3], QY, 3);
  const crowdS = kit.crowd(scene, 90, [-90, SQ + 3, 90, SQ + 13], QY, 5);
  [...crowdN, ...crowdS].forEach((p, n) => { p.scale.setScalar(0.5); p.userData.x0 = p.position.x; p.userData.v = (n % 2 ? 1 : -1) * (0.8 + (n % 5) * 0.25); });

  // ---------------- naive low bridge ----------------
  const low = new THREE.Group(); low.position.set(0, 0, NQ); scene.add(low);
  const lowLen = SQ - NQ;
  kit.box(low, [16, 1.0, lowLen], 0xd9d4cb, [0, LOWY - 1.0, lowLen / 2]);
  kit.box(low, [16.4, 0.5, lowLen], 0x5d6166, [0, LOWY - 0.15, lowLen / 2]);
  for (let z = 15; z < lowLen; z += 22) for (const x of [-5, 5]) kit.box(low, [1.6, LOWY - 1, 1.6], 0xb9b3a8, [x, 0, z]);
  for (const x of [-8.1, 8.1]) kit.box(low, [0.3, 1.0, lowLen], 0x8e959c, [x, LOWY, lowLen / 2]);
  low.visible = false;

  // ---------------- final deck ----------------
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.85 });
  const deck = new THREE.Group(); scene.add(deck);
  const deckLen = ZB - ZN;
  const dk = kit.box(deck, [HW * 2, DH, deckLen], 0xdfe7ee, [0, DY - DH, (ZN + ZB) / 2]);
  const road = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 - 0.4, 0.1, deckLen), roadMat); road.position.set(0, DY + 0.02, (ZN + ZB) / 2); road.receiveShadow = true; deck.add(road);
  roadMat.map.repeat.set(1, deckLen / 16);
  const railM = kit.mat(0x9fb4c4);
  for (const x of [-HW, HW]) { kit.box(deck, [0.25, 1.1, deckLen], 0, [x, DY, (ZN + ZB) / 2], { material: railM }); }
  // south fixed piece beyond the hinge
  kit.box(deck, [HW * 2, DH, ZS - ZH], 0xdfe7ee, [0, DY - DH, (ZH + ZS) / 2]);
  const road2 = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 - 0.4, 0.1, ZS - ZH), roadMat.clone()); road2.material.map = roadTexture(); road2.position.set(0, DY + 0.02, (ZH + ZS) / 2); deck.add(road2);
  kit.box(deck, [HW * 2, 1, 24], 0xcfc8bc, [0, QY, ZS + 10]).rotation.x = Math.atan2(DY - QY - 1, 24) * 0.9;
  // piers
  const pierM = kit.mat(0xd6d0c6);
  for (const z of [-115, -150, -195, -240, -280, ZB, ZH]) kit.box(deck, [HW * 2 + 1, DY - DH, 6], 0, [0, 0, z], { material: pierM });
  // bascule machinery house on the south pier
  kit.box(deck, [6, 6, 8], 0x9fb4c4, [-HW - 4, QY, ZH + 4]);
  // bascule leaf (hinge at z = ZH)
  const leaf = new THREE.Group(); leaf.position.set(0, DY, ZH); deck.add(leaf);
  const leafMat = kit.mat(0xdfe7ee, { unique: true, emissive: 0xffc83a, emissiveIntensity: 0 });
  const LL = ZH - ZB - 0.4;
  kit.box(leaf, [HW * 2, DH, LL], 0, [0, -DH, -LL / 2], { material: leafMat });
  const road3 = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 - 0.4, 0.1, LL), new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.85 }));
  road3.material.map.repeat.set(1, LL / 16); road3.position.set(0, 0.02, -LL / 2); leaf.add(road3);
  for (const x of [-HW, HW]) kit.box(leaf, [0.25, 1.1, LL], 0, [x, 0, -LL / 2], { material: railM });
  // traffic barriers (drop when the bascule opens)
  const bars = [ZB - 6, ZH + 6].map(z => { const b = kit.box(deck, [HW * 2 - 1, 0.35, 0.35], 0xe8402f, [0, DY + 1.6, z]); return b; });
  deck.visible = false;

  // cars on the deck (u = 2 m, so kit.car at half scale)
  const lanes = [-5.3, -2.0, 2.0, 5.3];
  const cars = [];
  for (let n = 0; n < 44; n++) {
    const lane = n % 4, c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], Math.PI / 2);
    c.scale.setScalar(0.5);
    cars.push({ c, x: lanes[lane], dir: lane < 2 ? -1 : 1, z0: (n * 37.3) % (ZS - ZN), v: 9 + (n % 3) * 1.6 });
  }
  // walkers on the deck edge paths
  const walkers = [];
  for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, 0, 0], 0.5); walkers.push({ p, x: (n % 2 ? 1 : -1) * 6.9, z0: (n * 53) % (ZS - ZN), v: (n % 2 ? 1 : -1) * (0.9 + (n % 4) * 0.2) }); }

  // ---------------- the pylon (group at the pylon station; bend in the y-z plane) ----------------
  const pg = new THREE.Group(); pg.position.set(0, 0, PZ); scene.add(pg);
  const pylM = kit.mat(0xa9cfe6, { roughness: 0.55, metalness: 0.15 });
  const KN = V3(0, 40, -5), TOPL = V3(0, 69.5, 7);    // knee and top in pylon-local coords (top at 69.5 u ≈ 139 m)
  const beamGeo = (w, d) => { const g = new THREE.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return g; };
  const orient = (m, A, B) => { m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize()); m.userData.len = A.distanceTo(B); };
  const legs = [-1, 1].map(s => { const m = new THREE.Mesh(beamGeo(2.8, 3.2), pylM); m.castShadow = m.receiveShadow = true; orient(m, V3(10 * s, 0, 3), KN); pg.add(m); return m; });
  const shaft = new THREE.Mesh(beamGeo(3.4, 4.0), pylM); shaft.castShadow = shaft.receiveShadow = true; orient(shaft, KN, TOPL); pg.add(shaft);
  const knee = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), pylM); knee.position.copy(KN); knee.castShadow = true; pg.add(knee);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.6, 4.6), kit.mat(0x7fa9c4)); cap.position.copy(TOPL); pg.add(cap);
  const footM = kit.mat(0xcfc8bc);
  for (const s of [-1, 1]) kit.box(pg, [6, 3, 7], 0, [10 * s, -1, 3], { material: footM });
  const xbeam = kit.box(pg, [22, 1.6, 3.2], 0, [0, DY - DH - 1.6, 1.8], { material: pylM });
  const pylParts = [...legs, shaft, knee, cap, xbeam];
  pg.visible = false;
  const shaftPt = s => KN.clone().lerp(TOPL, s);

  // ---------------- stays ----------------
  const NS = 8;
  const stayM = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.15 });
  const backM = kit.mat(0xff8a1f, { unique: true, emissive: 0xff8a1f, emissiveIntensity: 0.2 });
  const stays = [];
  for (let i = 0; i < 16; i++) for (const side of [-1, 1]) {
    const top = shaftPt(0.42 + 0.58 * i / 15).add(V3(0.9 * side, 0, 0));
    const dkp = V3(7.3 * side, DY + 0.3, PZ - 12 - i * 6.4);
    stays.push({ back: false, i, side, top, dk: dkp, segs: Array.from({ length: NS }, () => movRod(scene, stayM, 0.26, false)), ph: i * 0.9 + (side > 0 ? 0.4 : 0), len: 0 });
  }
  for (let j = 0; j < 4; j++) for (const side of [-1, 1]) {
    const top = shaftPt(0.86 + 0.045 * j).add(V3(0.9 * side, 0, 0));
    const dkp = V3(7.3 * side, DY + 0.3, PZ + 19 + j * 3.4);
    stays.push({ back: true, i: j, side, top, dk: dkp, segs: Array.from({ length: NS }, () => movRod(scene, backM, 0.3, false)), ph: j * 1.3, len: 0 });
  }
  const front = stays.filter(s => !s.back), backs = stays.filter(s => s.back);
  // deck anchor blocks
  stays.forEach(s => { s.anchor = kit.box(scene, [0.9, 0.6, 1.4], 0x6c7680, [s.dk.x, DY, s.dk.z]); s.anchor.visible = false; });
  const _w = new THREE.Vector3();
  const topWorld = s => { pg.updateMatrixWorld(); return pg.localToWorld(_w.copy(s.top)).clone(); };
  // point on stay at s (0 = pylon, 1 = deck), with lateral swing `sw` (units at mid-length)
  const stayPt = (st, s, sw = 0) => {
    const A = st.A, B = st.dk;
    const p = A.clone().lerp(B, s), off = sw * Math.sin(Math.PI * s);
    p.x += off * 0.9 * st.side; p.y += off * 0.4;
    return p;
  };

  // dampers (S19)
  const dampM = kit.mat(0x3a4048, { metalness: 0.3, roughness: 0.5 }), collarM = kit.mat(0xffc83a, { emissive: 0xffa400, emissiveIntensity: 0.3 });
  front.forEach(st => { st.damp = movRod(scene, dampM, 0.42); st.damp.visible = false; st.collar = kit.box(scene, [1.2, 0.7, 1.2], 0, [0, 0, 0], { material: collarM, center: true }); st.collar.visible = false; });

  // ---------------- suspension-bridge attempt ----------------
  const susp = new THREE.Group(); scene.add(susp);
  const TWZ = [-120, 50], TWH = 55, ANZ = [-215, 150];
  const towers = TWZ.map(z => { const g = new THREE.Group(); g.position.set(0, 0, z); susp.add(g);
    for (const x of [-8.6, 8.6]) kit.box(g, [2.6, TWH, 3], 0xd2cdc4, [x, 0, 0]);
    for (const y of [20, 40, TWH - 2]) kit.box(g, [18, 2, 2.6], 0xd2cdc4, [0, y, 0]);
    return g; });
  const anchors = ANZ.map(z => { const b = kit.box(susp, [32, 16, 24], 0xbdb6aa, [0, 0, z]); return b; });
  const cabM = kit.mat(0x5d6670);
  const cabPath = z => {      // y of the main cable at z
    if (z < TWZ[0]) return lerp(QY + 12, TWH, (z - ANZ[0]) / (TWZ[0] - ANZ[0]));
    if (z > TWZ[1]) return lerp(TWH, QY + 12, (z - TWZ[1]) / (ANZ[1] - TWZ[1]));
    const u = (z - TWZ[0]) / (TWZ[1] - TWZ[0]); return lerp(TWH, DY + 3, 1 - Math.pow(2 * u - 1, 2));
  };
  const cabSegs = [];
  for (const x of [-8.6, 8.6]) for (let k = 0; k < 40; k++) {
    const z0 = lerp(ANZ[0], ANZ[1], k / 40), z1 = lerp(ANZ[0], ANZ[1], (k + 1) / 40);
    const m = movRod(susp, cabM, 0.55); setRod(m, [x, cabPath(z0), z0], [x, cabPath(z1), z1]); m.userData.k = k / 40; cabSegs.push(m);
  }
  const hangers = [];
  for (let z = TWZ[0] + 8; z < TWZ[1]; z += 8) for (const x of [-8.6, 8.6]) { const m = kit.rod(susp, [x, DY, z], [x, cabPath(z), z], 0.12, 0x5d6670); hangers.push(m); }
  susp.visible = false;
  const crushed = allB.filter(b => ANZ.some(z => Math.abs(b.z - z) < 28) && Math.abs(b.x) < 38);
  // dust puffs
  const dustM = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, transparent: true, opacity: 0.8, roughness: 1 });
  const puffs = [];
  for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustM); m.visible = false; scene.add(m);
    const a = n / 24 * Math.PI * 2; puffs.push({ m, z: ANZ[n % 2], dx: Math.cos(a) * 18, dz: Math.sin(a) * 15 }); }

  // ---------------- river traffic ----------------
  const ships = [];
  const addShip = (g, lane, v, x0, L) => ships.push({ g, lane, v, x0, L });
  addShip(barge(kit, scene, 40, 0x2f3f4f, 3), -150, 7.5, 62, 44);
  addShip(barge(kit, scene, 36, 0x4a3a2f, 7), -150, 7.5, -95, 40);
  addShip(tug(kit, scene, 0xe86a5c), -140, -9, 40, 10);
  addShip(barge(kit, scene, 34, 0x5a4a2f, 23), -156, 7.5, -27, 38);
  addShip(barge(kit, scene, 44, 0x2b4a3a, 11), -95, -6.5, 120, 48);
  addShip(tug(kit, scene, 0x4f8fd6), -95, -9, -180, 10);
  addShip(barge(kit, scene, 38, 0x3a3f5a, 13), -25, -7, 20, 42);
  addShip(tug(kit, scene, 0xf2c14e), -40, 10, -120, 10);
  const LOOP = 640;
  const shipX = (s, t) => -320 + (((s.x0 + 320 + s.v * t) % LOOP) + LOOP) % LOOP;
  ships.forEach(s => (s.g.rotation.y = s.v > 0 ? 0 : Math.PI));
  // the tall ship that gets stuck (S2-S3) and the one that sails through (S15)
  const tall = tallShip(kit, scene, 34, 26); tall.visible = false;
  const queue = [barge(kit, scene, 38, 0x34495e, 17), tug(kit, scene, 0x6cc3a0), barge(kit, scene, 40, 0x5a3a3a, 19)];
  queue.forEach(q => (q.visible = false));
  const tall2 = tallShip(kit, scene, 32, 27); tall2.visible = false;

  // swan (S12)
  const sw = swan(kit, scene, 3.2); sw.rotation.y = -Math.PI / 2; sw.visible = false;

  // rain + wind/rivulet props
  const rainFx = rain(scene, 1100, rng, 34);
  const rivM = kit.mat(0x2f8fe0, { emissive: 0x2f8fe0, emissiveIntensity: 0.6, unique: true });
  const rivSegs = Array.from({ length: 6 }, () => movRod(scene, rivM, 0.17, false));
  const drops = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), rivM); m.visible = false; scene.add(m); return m; });
  const winds = Array.from({ length: 4 }, () => { const a = arrow(kit, scene, 0xffffff, 6, 0.16); a.visible = false; return a; });

  // force arrows
  const pullA = arrow(kit, scene, 0xe8402f, 14, 0.9); pullA.visible = false;
  const backA = arrow(kit, scene, 0x3a8fe8, 14, 0.9); backA.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const feathers = Array.from({ length: 6 }, () => { const m = kit.box(scene, [0.3, 0.04, 0.7], 0xdfe3ea, [0, 0, 0], { center: true }); m.visible = false; return m; });

  // dimension rods
  const dimM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const dim139 = movRod(scene, dimM, 0.35, false); dim139.visible = false;
  const dim89 = movRod(scene, dimM, 0.3, false); dim89.visible = false;
  const dim800 = movRod(scene, dimM, 0.6, false); dim800.visible = false;

  // ---------------- labels ----------------
  const L = (txt, h, opt = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, opt); s.visible = false; return s; };
  const hud = (s, nx, ny) => { s.userData.hud = [nx, ny, 12]; return s; };
  const lbl800 = L('≈ 800 m', 16); lbl800.userData.anchor = V3(0, 34, -40);
  const lblX = L('X', 14, { color: '#ff4a2e', stroke: '#ffffff' }); lblX.userData.anchor = V3(-14, 32, -60);
  const lblJam = hud(L('STUCK!', 1.0, { color: '#ff4a2e', stroke: '#ffffff' }), 0, -0.68);
  const lblBlock = hud(L('CITY BLOCKS GONE', 0.85, { color: '#ffd35a' }), 0, 0.7);
  const lbl139 = L('139 m', 9); lbl139.userData.anchor = V3(-16, 52, PZ);
  const lbl32 = hud(L('32 CABLES', 1.0), 0, 0.7);
  const warn = L('!', 12, { color: '#ff4a2e', stroke: '#ffffff' }); warn.userData.anchor = V3(0, 86, PZ);
  const lblBack = hud(L('8 BACKSTAYS', 1.0, { color: '#ffb35a' }), 0, 0.72);
  const lblBal = hud(L('BALANCED', 0.95, { color: '#8fe08a' }), 0, -0.66);
  const lblSwan = hud(L('"THE SWAN"', 1.05), 0, 0.7);
  const lbl89 = L('89 m', 8); lbl89.userData.anchor = V3(0, DY + 16, (ZB + ZH) / 2);
  const lblWind = L('WIND', 2.6); lblWind.userData.anchor = V3(0, 0, 0);
  const lblDamp = hud(L('HYDRAULIC DAMPERS', 0.8, { color: '#ffd35a' }), 0, 0.7);
  const title = hud(L('ERASMUS BRIDGE', 1.05), 0, 0.74);
  const sub = hud(L('Rotterdam · 1996', 0.62), 0, 0.5);
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 2.0); whoa.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.7); next.visible = false;
  const guarded = [lbl800, lblX, lblJam, lblBlock, lbl139, lbl32, warn, lblBack, lblBal, lblSwan, lbl89, lblWind, lblDamp, title, sub, whoa];
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + sun.userData.gx, sun.position.y, z + 140); };
  sun.userData.gx = 0;
  const swingAmp = (st, t) => {          // 0..~2.4 units at mid-span
    if (st.back) return 0;
    const ramp = prog(t, T0(16) + 0.2, 1.4, ease.out);
    const clampT = st.clampT ?? 1e9, die = 1 - prog(t, clampT, 1.6, ease.out);
    const L0 = 0.9 + st.i * 0.1;
    return ramp * die * L0 * 0.95;
  };
  front.forEach((st, n) => (st.clampT = T0(19) + 0.5 + n * 0.07 + 0.45));
  const swingAt = (st, t) => swingAmp(st, t) * Math.sin(t * 2 * Math.PI * (1.1 + (st.i % 4) * 0.08) + st.ph);
  const stayGrow = (st, t) => st.back ? prog(t, T0(11) + 0.3 + st.i * 0.25, 0.9, ease.out) : prog(t, T0(8) + 0.15 + st.i * 0.13, 0.8, ease.out);

  // pick the stays for close-ups (clear view from the +x side)
  const occ = []; [pg, deck].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  pg.visible = true; deck.visible = true; scene.updateMatrixWorld(true);
  stays.forEach(st => (st.A = topWorld(st)));
  const pickStay = (cands, s, off) => cands.find(st => { const p = stayPt(st, s); return kit.isClear(occ, [p.x + off[0], p.y + off[1], p.z + off[2]], [p.x, p.y, p.z], 0.6); }) || cands[0];
  const rivStay = pickStay(front.filter(s => s.side > 0 && s.i >= 8), 0.78, [11, 2, 6]);
  const gusStay = pickStay(front.filter(s => s.side > 0 && s.i >= 4 && s.i <= 7), 0.8, [9, 2, 6]);
  pg.visible = false; deck.visible = false;

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(20) - 0.3, 1.5);
    setGolden(gold); sun.userData.gx = 120 * gold;
    focusSun(0, t < T0(4) ? -90 : t < T0(6) ? -60 : t < T0(13) ? 0 : 30);
    // rain darkens the light a little
    const rk = prog(t, T0(16), 0.8) * (1 - prog(t, T0(19) + 3.5, 1.5));
    sun.intensity = 2.6 - 1.1 * rk; if (gold < 0.001) hemi.intensity = 1.5 - 0.35 * rk;

    rippleTexture().offset.set(t * 0.03, -t * 0.06);
    const cp = camera.position; wave.position.set(Math.round(cp.x / 6) * 6, 0.05, Math.round(cp.z / 6) * 6); wave.visible = cp.y < 40; if (wave.visible) wave.userData.update(t, 0.45 + 0.4 * rk);

    // crowds mill about
    [...crowdN, ...crowdS].forEach((p, n) => { p.position.x = -90 + (((p.userData.x0 + 90) + t * p.userData.v) % 180 + 180) % 180; p.position.y = QY + Math.abs(Math.sin(t * 8 + n)) * 0.08; });

    // ---- river traffic (stops at the low bridge while it exists) ----
    const lowOn = t >= T0(1) && t < T0(4);
    ships.forEach(s => {
      let x = shipX(s, t);
      if (lowOn) { const xs = shipX(s, T0(1)); const stop = 10 + s.L / 2;
        if (s.v > 0 && xs < -stop) x = Math.min(x, -stop); if (s.v < 0 && xs > stop) x = Math.max(x, stop); }
      s.g.position.set(x, Math.sin(t * 1.3 + s.x0) * 0.08, s.lane);
      s.g.visible = !(t >= T0(14) && t < T0(16) && Math.abs(s.lane - 68) < 20);
    });
    // stuck tall ship + queue
    tall.visible = t >= T0(1) && t < T0(4);
    if (tall.visible) { const k = prog(t, T0(1), T0(3) + 0.6 - T0(1), ease.out); tall.position.set(lerp(-150, -27, k), Math.sin(t * 1.4) * 0.1, -62); tall.rotation.z = t > T0(3) ? Math.sin((t - T0(3)) * 9) * 0.02 * (1 - prog(t, T0(3), 1.2)) : 0; }
    queue.forEach((q, n) => { q.visible = t >= T0(2) && t < T0(4); const k = prog(t, T0(2) - 0.4 + n * 0.25, 2.0 + n * 0.3, ease.out);
      q.position.set(lerp(-200 - n * 40, [-75, -108, -142][n], k), 0, [-62, -55, -66][n] + (n === 1 ? 0 : 0)); });
    vis(lblX, t, T0(3) + 0.5, T0(4)); if (lblX.visible) pop(lblX, t, T0(3) + 0.5);
    vis(lblJam, t, T0(3) + 1.4, T0(4)); if (lblJam.visible) pop(lblJam, t, T0(3) + 1.4);

    // ---- low bridge ----
    low.visible = lowOn; low.scale.z = Math.max(0.001, prog(t, T0(1) + 0.1, 1.8, ease.out));
    vis(lbl800, t, T0(1) + 1.4, T0(2)); if (lbl800.visible) pop(lbl800, t, T0(1) + 1.4);
    dim800.visible = t >= T0(1) + 1.2 && t < T0(2); if (dim800.visible) setRod(dim800, [-12, 26, NQ], [-12, 26, SQ + 4], 1); if (dim800.visible) { setRod(dim800, [0, 26, NQ - 10], [0, 26, SQ + 10], prog(t, T0(1) + 1.2, 0.6)); }

    // ---- deck + suspension attempt ----
    deck.visible = t >= T0(4);
    susp.visible = t >= T0(4) && t < T0(7);
    const tw = prog(t, T0(4) + 0.1, 1.2, ease.out) * (1 - prog(t, T0(6), 0.5, ease.in));
    towers.forEach(g => (g.scale.y = Math.max(0.001, tw)));
    const cg = prog(t, T0(4) + 1.0, 1.4) * (1 - prog(t, T0(6), 0.4));
    cabSegs.forEach(m => (m.visible = susp.visible && m.userData.k <= cg * 1.02 && cg > 0.01));
    hangers.forEach((m, n) => kit.growRod(m, prog(t, T0(4) + 1.8 + (n % 40) * 0.02, 0.4) * (1 - prog(t, T0(6), 0.3))));
    anchors.forEach((b, n) => { const drop = prog(t, T0(4) + 2.4 + n * 0.3, 0.5, ease.in); const lift = prog(t, T0(6), 0.6, ease.in);
      b.position.y = QY + (1 - drop) * 70 + lift * 90; b.visible = drop > 0 && lift < 0.99; });
    const crush = prog(t, T0(4) + 2.8, 0.25) * (1 - prog(t, T0(6) + 0.2, 0.5, ease.back));
    crushed.forEach((b, n) => { b.m.scale.y = Math.max(0.06, 1 - crush * 0.94); b.m.position.y = QY + b.h * b.m.scale.y / 2; });
    puffs.forEach((p, n) => { const k = prog(t, T0(4) + 2.75 + (n % 2) * 0.3, 1.8, ease.out); p.m.visible = k > 0 && k < 1 && t < T0(6);
      if (p.m.visible) { p.m.position.set(p.dx * (0.6 + k), QY + 3 + k * 6, p.z + p.dz * (0.6 + k)); p.m.scale.setScalar((2 + k * 5) * (1 - k * k)); } });
    dustM.opacity = 0.85;
    vis(lblBlock, t, T0(5) + 0.6, T0(6)); if (lblBlock.visible) pop(lblBlock, t, T0(5) + 0.6);

    // ---- pylon ----
    pg.visible = t >= T0(7);
    const gl = prog(t, T0(7) + 0.1, 1.4, ease.out), gs = prog(t, T0(7) + 1.2, 1.3, ease.out);
    legs.forEach(m => (m.scale.y = Math.max(0.001, gl * m.userData.len)));
    shaft.scale.y = Math.max(0.001, gs * shaft.userData.len); knee.visible = gl > 0.95; cap.visible = gs > 0.98;
    knee.scale.setScalar(Math.max(0.01, prog(t, T0(7) + 1.4, 0.4, ease.back)));
    dim139.visible = t >= T0(7) + 0.2 && t < T0(8); if (dim139.visible) setRod(dim139, [-16, 0, PZ], [-16, 69.5, PZ], Math.max(gl * 0.57, gs));
    vis(lbl139, t, T0(7) + 2.4, T0(8)); if (lbl139.visible) pop(lbl139, t, T0(7) + 2.4);
    // lean: stays pull it toward the river (S9), backstays pull it back (S11)
    const lean = -0.12 * prog(t, T0(9) + 0.6, 1.4, ease.inOut) * (1 - prog(t, T0(11) + 1.4, 1.6, ease.back)) + (t >= T0(9) && t < T0(11) ? Math.sin(t * 7) * 0.004 : 0);
    pg.rotation.x = lean;
    stays.forEach(st => (st.A = topWorld(st)));

    // ---- stays ----
    stays.forEach(st => {
      const k = t >= T0(8) ? stayGrow(st, t) : 0;
      const swv = swingAt(st, t);
      let p0 = stayPt(st, 0, swv);
      for (let n = 0; n < NS; n++) { const p1 = stayPt(st, (n + 1) / NS * k, swv); setRod(st.segs[n], [p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z]); st.segs[n].visible = k > 0.01; p0 = p1; }
      st.anchor.visible = k > 0.98;
    });
    stayM.emissiveIntensity = 0.15 + 0.7 * Math.max(0, Math.sin(clamp((t - T0(9) - 0.3) / 1.2) * Math.PI));
    backM.emissiveIntensity = 0.2 + 0.8 * Math.max(0, Math.sin(clamp((t - T0(11) - 0.3) / 1.4) * Math.PI));
    vis(lbl32, t, T0(8) + 0.9, T0(9)); if (lbl32.visible) pop(lbl32, t, T0(8) + 0.9);
    // arrows at the pylon top
    const topW = pg.localToWorld(TOPL.clone());
    pullA.visible = t >= T0(9) + 0.2 && t < T1(11);
    if (pullA.visible) { const d = V3(0, -0.55, -1).normalize(); aimArrow(pullA, topW.clone().add(d.clone().multiplyScalar(22)).add(V3(0, 0, 0)), d); pullA.scale.setScalar(Math.max(0.01, prog(t, T0(9) + 0.2, 0.5, ease.back)) * (1 + 0.08 * Math.sin(t * 9))); pullA.position.x = -4; }
    backA.visible = t >= T0(11) + 1.0 && t < T1(11);
    if (backA.visible) { const d = V3(0, -0.8, 0.75).normalize(); aimArrow(backA, topW.clone().add(d.clone().multiplyScalar(20)), d); backA.scale.setScalar(Math.max(0.01, prog(t, T0(11) + 1.0, 0.5, ease.back))); backA.position.x = -4; }
    warn.userData.anchor.set(0, topW.y + 12, topW.z - 6);
    vis(warn, t, T0(9) + 1.0, T0(11) + 0.3); if (warn.visible) pop(warn, t, T0(9) + 1.0);
    vis(lblBack, t, T0(11) + 0.5, T0(12)); if (lblBack.visible) pop(lblBack, t, T0(11) + 0.5);
    vis(lblBal, t, T0(11) + 2.6, T0(12)); if (lblBal.visible) pop(lblBal, t, T0(11) + 2.6);

    // ---- swan ----
    sw.visible = inS(t, 12);
    if (sw.visible) { sw.position.set(-40, 0.2 + Math.sin(t * 2) * 0.1, 33 - (t - T0(12)) * 2.0); sw.rotation.z = Math.sin(t * 1.7) * 0.03; }
    vis(lblSwan, t, T0(12) + 1.6, T0(13)); if (lblSwan.visible) pop(lblSwan, t, T0(12) + 1.6);

    // ---- cars + walkers (queue at the barriers while the bascule is open) ----
    const open = prog(t, T0(15) + 0.2, 1.4, ease.inOut) * (1 - prog(t, T0(15) + 3.0, 1.5, ease.inOut));
    const barsDown = t >= T0(14) + 3.5 && t < T0(16) + 0.5;
    bars.forEach(b => (b.visible = barsDown));
    leaf.rotation.x = open * 1.2;
    leafMat.emissiveIntensity = inS(t, 14) ? 0.6 + 0.4 * Math.sin((t - T0(14)) * 6) : 0;
    const span = ZS - ZN;
    const onDeck = t >= T0(4);
    const laneStops = {};
    cars.forEach((c, n) => {
      let z = ZN + (((c.z0 + c.dir * c.v * t) % span) + span) % span;
      if (barsDown) {
        if (z > ZB - 8 && z < ZH + 8) {   // inside the closed zone: park at the barrier
          const key = c.x; laneStops[key] = (laneStops[key] || 0) + 1;
          z = c.dir > 0 ? ZB - 9 - laneStops[key] * 5 : ZH + 9 + laneStops[key] * 5;
        }
      }
      const y = t < T0(4) ? LOWY : DY;
      c.c.visible = t >= T0(1) + 1.2 && (onDeck || (z > NQ && z < SQ && (z - NQ) < (SQ - NQ) * prog(t, T0(1) + 0.1, 1.8, ease.out)));
      c.c.position.set(c.x, y + 0.02, z); c.c.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    });
    walkers.forEach(w => { let z = ZN + (((w.z0 + w.v * t) % span) + span) % span; if (barsDown && z > ZB - 4 && z < ZH + 4) z = w.v > 0 ? ZB - 5 : ZH + 5;
      w.p.visible = onDeck; w.p.position.set(w.x, DY + Math.abs(Math.sin(t * 7 + w.z0)) * 0.08, z); });
    vis(lbl89, t, T0(14) + 1.8, T0(15)); if (lbl89.visible) pop(lbl89, t, T0(14) + 1.8);
    dim89.visible = t >= T0(14) + 1.5 && t < T0(15); if (dim89.visible) setRod(dim89, [0, DY + 10, ZB], [0, DY + 10, ZH], prog(t, T0(14) + 1.5, 0.6));
    // tall ship through the open bascule
    tall2.visible = t >= T0(14) + 2 && t < T0(16);
    if (tall2.visible) tall2.position.set(lerp(-120, 110, prog(t, T0(15) - 0.4, D(15) + 0.8, ease.linear)), Math.sin(t * 1.3) * 0.1, 68);

    // ---- rain, rivulet, wind ----
    rainFx.userData.update(t, camera.position, rk);
    const rv = inS(t, 17);
    rivSegs.forEach(m => (m.visible = false)); drops.forEach(m => (m.visible = false));
    if (rv) {
      const swv = swingAt(rivStay, t), g = prog(t, T0(17) + 0.4, 2.2, ease.out);
      const s0 = 0.5, s1 = lerp(s0, 1, g);
      const off = V3(0.12 * rivStay.side, 0.3, 0);
      for (let n = 0; n < rivSegs.length; n++) { const a = stayPt(rivStay, lerp(s0, s1, n / 6), swv).add(off), b = stayPt(rivStay, lerp(s0, s1, (n + 1) / 6), swv).add(off); setRod(rivSegs[n], [a.x, a.y, a.z], [b.x, b.y, b.z]); rivSegs[n].visible = g > 0.02; }
      drops.forEach((m, n) => { const u = ((t - T0(17)) * 0.35 + n / 5) % 1, s = lerp(s0, 1, u); if (s > s1) return; const p = stayPt(rivStay, s, swv).add(off); m.position.copy(p); m.visible = true; });
    }
    const mid = stayPt(rivStay, 0.78);
    winds.forEach((a, n) => { a.visible = rv && t > T0(17) + 1.2; if (!a.visible) return; const u = ((t - T0(17)) * 0.9 + n / 4) % 1;
      aimArrow(a, V3(mid.x + lerp(-5, 6, u) * rivStay.side, mid.y - 2.4 + n * 1.5, mid.z + 1.5 - n * 1.0), V3(rivStay.side, 0, 0)); a.scale.setScalar(Math.sin(u * Math.PI) + 0.01); });
    lblWind.userData.anchor.set(mid.x + 3 * rivStay.side, mid.y + 6, mid.z + 3);
    vis(lblWind, t, T0(17) + 1.5, T0(18)); if (lblWind.visible) pop(lblWind, t, T0(17) + 1.5);

    // ---- dampers ----
    front.forEach((st, n) => {
      const t0 = st.clampT - 0.45, k = prog(t, t0, 0.45, ease.out);
      const swv = swingAt(st, t), cpt = stayPt(st, 0.93, swv), base = stayPt(st, 0.93); base.y = DY + 0.1;
      st.damp.visible = t >= t0 && t < 1e9 && k > 0.01;
      if (st.damp.visible) setRod(st.damp, [base.x, base.y, base.z], [cpt.x, cpt.y, cpt.z], k);
      st.collar.visible = k > 0.98; if (st.collar.visible) { st.collar.position.copy(cpt); const c = prog(t, st.clampT, 0.3, ease.back); st.collar.scale.setScalar(Math.max(0.01, c)); }
    });
    vis(lblDamp, t, T0(19) + 0.9, T0(20)); if (lblDamp.visible) pop(lblDamp, t, T0(19) + 0.9);

    // ---- Gus ----
    gus.visible = false; feathers.forEach(f => (f.visible = false)); whoa.visible = false; next.visible = false;
    if (inS(t, 18)) {
      gus.visible = true;
      const swv = swingAt(gusStay, t), sG = 0.8, p = stayPt(gusStay, sG, swv);
      const land = prog(t, T0(18), 0.8, ease.out);
      p.add(V3(lerp(14, 0, land), 0.25 + lerp(8, 0, land), lerp(6, 0, land)));
      gus.position.copy(p);
      gus.rotation.set(Math.sin(t * 2 * Math.PI * 1.15 + gusStay.ph) * 0.45 * (land > 0.9), -Math.PI / 2 + 0.6, Math.cos(t * 7.3) * 0.25 * (land > 0.9));
      gus.userData.flap(t, true);
      feathers.forEach((f, n) => { const u = ((t - T0(18) - 1) * 0.8 + n / 6) % 1; if (t < T0(18) + 1) return; f.visible = true;
        f.position.set(p.x + 1 + u * 5 * Math.cos(n), p.y + 1 + u * 3 - u * u * 4, p.z + u * 5 * Math.sin(n * 2)); f.rotation.set(t * 3 + n, t * 2, n); });
      whoa.position.set(p.x + 0.5, p.y + 2.6, p.z - 1.4); vis(whoa, t, T0(18) + 1.3, T0(19)); if (whoa.visible) pop(whoa, t, T0(18) + 1.3);
    }
    if (t >= T0(21) - 0.05) {
      gus.visible = true; const k = prog(t, T0(21), 0.7, ease.out);
      gus.position.set(HW + lerp(5, 0, k), DY + 1.15 + lerp(0.8, 0, k), 36 + lerp(5, 0, k));
      gus.rotation.set(0, 0.9 + Math.sin(t * 2.2) * 0.12, 0); gus.userData.flap(t, true);
      vis(next, t, T0(21) + 0.9, 1e9); if (next.visible) pop(next, t, T0(21) + 0.9);
    }

    // ---- titles ----
    vis(title, t, T0(20) + 0.6, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.6);
    vis(sub, t, T0(20) + 1.1, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const gsP = () => stayPt(gusStay, 0.8);
  dir
    // S0 hook: skim the river alongside a container barge, crowds and city behind
    .follow(0, (t, u) => ({ pos: [70 - 30 * t, 4.5 + 0.5 * t, -124 + 1.0 * t], look: [50 - 30 * t + 10 * u, 6 + 1.0 * u, -160 + 16 * u] }), 52)
    // S1 low bridge slides out
    .add({ t0: T0(1), from: { pos: [-140, 30, 70], look: [0, 6, -40] }, to: { pos: [-95, 22, 30], look: [0, 6, -45] }, drift: 0.25 })
    // S2-S3 tall ship jams at the low bridge
    .add({ t0: T0(2), from: { pos: [-75, 7, -32], look: [-25, 9, -62] }, to: { pos: [-48, 9, -28], look: [-12, 8, -62] }, push: 0.05, drift: 0.2 })
    // S4 suspension bridge rises (wide)
    .add({ t0: T0(4), orbit: { center: [0, 12, -40], radius: 250, radius2: 215, height: 70, height2: 55, a0: -0.75, a1: -0.45, lookY: 4 }, push: 0 })
    // S5 anchor block crushes the north city
    .add({ t0: T0(5), from: { pos: [-62, 24, -160], look: [0, 6, -212] }, to: { pos: [-40, 15, -175], look: [0, 6, -215] }, drift: 0.3 })
    // S6-S7 the twist: one tower grows
    .add({ t0: T0(6), from: { pos: [-62, 9, 70], look: [0, 10, 25] }, to: { pos: [-62, 26, 80], look: [0, 44, 22] }, push: 0.12, drift: 0.25 })
    // S8-S9 stays fan out, then pull the tower forward
    .add({ t0: T0(8), from: { pos: [-96, 40, -48], look: [0, 36, -4] }, to: { pos: [-80, 34, -14], look: [0, 44, 2] }, drift: 0.3 })
    // S10-S11 close on the top: backstays balance it
    .add({ t0: T0(10), from: { pos: [-44, 74, 62], look: [0, 60, 30] }, to: { pos: [-58, 58, 40], look: [0, 50, 32] }, drift: 0.3 })
    // S12 swan in front of the bent pylon
    .add({ t0: T0(12), from: { pos: [-106, 4, 42], look: [0, 30, 26] }, to: { pos: [-76, 6, 22], look: [0, 32, 26] }, push: 0.06, drift: 0.2 })
    // S13-S14 along the deck to the bascule
    .add({ t0: T0(13), from: { pos: [40, 30, 28], look: [0, DY, 66] }, to: { pos: [44, 20, 58], look: [0, DY + 2, 82] }, push: 0.05, drift: 0.15 })
    // S15 bascule opens, tall ship through
    .add({ t0: T0(15), from: { pos: [-95, 12, 22], look: [0, 18, 80] }, to: { pos: [-72, 10, 34], look: [0, 18, 82] }, push: 0.05, drift: 0.15 })
    // S16 rain: look up the swinging fan
    .add({ t0: T0(16), from: { pos: [0, DY + 3, -118], look: [0, 36, 0] }, to: { pos: [0, DY + 4, -96], look: [0, 40, 10] }, push: 0.04, drift: 0.12 })
    // S17 close on one cable: rivulet + wind
    .follow(T0(17), (t, u) => { const p = stayPt(rivStay, 0.78); const s = rivStay.side; return { pos: [p.x + s * lerp(9, 6, u), p.y + lerp(2.2, 1.0, u), p.z + lerp(6, 3, u)], look: [p.x, p.y - 0.3, p.z - 0.6] }; })
    // S18 Gus rides a cable
    .follow(T0(18), (t, u) => { const p = gsP(); const s = gusStay.side; return { pos: [p.x + s * lerp(10, 7, u), p.y + lerp(2.5, 1.5, u), p.z + lerp(7, 3.5, u)], look: [p.x, p.y + 0.6, p.z] }; })
    // S19 dampers clamp along the deck edge
    .add({ t0: T0(19), from: { pos: [14, DY + 8, -52], look: [6, DY + 2, -22] }, to: { pos: [14, DY + 7, -16], look: [6, DY + 2, 12] }, push: 0, drift: 0.05 })
    // S20 golden hero
    .add({ t0: T0(20), orbit: { center: [0, 20, -40], radius: 215, radius2: 170, height: 30, height2: 44, a0: -1.05, a1: -0.45, lookY: 18 }, push: 0 })
    // S21 Gus on the rail: camera moves in alongside him
    .follow(T0(21), (t, u) => { const g = V3(HW, DY + 1.2, 36); const k = ease.inOut(u);
      const r = lerp(11.5, 5.2, k), a = lerp(0.3, -1.4, ease.cruise(u));
      return { pos: [g.x + Math.cos(a) * r, g.y + lerp(1.6, 1.2, k), g.z + Math.sin(a) * r], look: [g.x - 0.3, g.y + lerp(3.5, 2.15, k), g.z + 0.3] }; });

  // labels: keep out of the caption band, after the camera is placed
  dir.post.push(overlayGuard(camera, guarded));
  next.center.set(0.0, 0.8);
  dir.post.push((t, cam) => { if (!next.visible) return; const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    next.position.copy(gus.position).addScaledVector(r, 1.0).add(V3(0, 1.75, 0)); });

  dir.punch([T0(2), at(/^800/, T0(1)), T0(6), at(/^139/, T0(7)), at(/^32/, T0(8)), T0(10), at(/^[Ee]ight/, T0(11)), at(/^89/, T0(14)), T0(13), T0(19), T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.4, T0(7) + 2.4, T0(8) + 0.9, T0(11) + 0.5, T0(12) + 1.6, T0(14) + 1.8, T0(19) + 0.9, T0(20) + 0.6, T0(21) + 0.9, T0(18) + 1.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.75, type: 'thud' }, { t: T0(4) + 3.05, type: 'thud' }, { t: T0(3) + 0.5, type: 'thud' }, { t: T0(11) + 2.6, type: 'ding' }, { t: T0(19) + 2.5, type: 'ding' });

  console.error(`erasmus: ${stays.length} stays, ${allB.length} buildings, ${crushed.length} crushed`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
