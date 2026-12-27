// Magdeburg Water Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, bandGuard, barge, boat, waveWater } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, Dn = i => (S[i + 1] ? S[i + 1].t0 : timing.duration) - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- constants ----------------
  const G = 2, RW = 112, BED = -5;              // ground level, river half width, river bed
  const WL = 15.5;                              // canal water level (Mittelland)
  const LOW = -3.5;                             // Elbe-Havel canal level after Hohenwarthe
  const SPAN = 42.85, xR = -113.7, xE = 113.7, xA = xR - 16 * SPAN;   // foreland 16 spans, river bridge 3 spans
  const xP1 = xR + 57.1, xP2 = xP1 + 106.2;     // river piers
  const ZS = -300, ZN = 300;                    // old route: Rothensee spur (south), Niegripp (north)
  const steelC = 0x5f7f99, steelDark = 0x4a6378, concC = 0xcfcac0, waterC = P.water;

  // ---------------- terrain + river ----------------
  const river = new THREE.Group(); scene.add(river);
  kit.water(river, [2 * RW, 4000], [0, -0.3, 0]);
  const waves = [];
  const rWave = waveWater(river, waterC, [2 * RW, 1600], [56, 400], 0.4); waves.push(rWave);
  kit.plane(scene, [2 * RW, 4000], 0xc9b48a, [0, BED, 0]);                         // river bed (sand)
  for (const s of [-1, 1]) kit.box(scene, [3, G - BED, 4000], 0xb8a47c, [s * (RW + 1.5), BED, 0]);
  kit.plane(scene, [2400, 4000], P.grass, [-RW - 1200, G, 0]);                      // west meadows
  // east ground: leave a hole for the Hohenwarthe lock + lower canal cut (x>200, |z|<24)
  kit.plane(scene, [2400, 2000 - 24], P.grass, [RW + 1200, G, 24 + (2000 - 24) / 2]);
  kit.plane(scene, [2400, 2000 - 24], P.grass, [RW + 1200, G, -24 - (2000 - 24) / 2]);
  kit.plane(scene, [200 - RW, 48], P.grass, [(RW + 200) / 2, G, 0]);
  // crop fields for texture
  const rF = rng(21);
  for (let n = 0; n < 70; n++) {
    const x = (rF() < 0.5 ? -1 : 1) * (180 + rF() * 900), z = -900 + rF() * 1800;
    if (Math.abs(z) < 60 || Math.abs(z - ZS) < 50 || Math.abs(z - ZN) < 50) continue;
    if (x < -280 && x > -950 && z < -420) continue;
    const m = kit.plane(scene, [40 + rF() * 70, 30 + rF() * 60], [0xb7cf6a, 0xd9c77a, 0x8cc26a, 0xa8c56f][n % 4], [x, G + 0.05, z]);
    m.rotation.z = rF() * 0.4;
  }
  // Magdeburg: city blocks + twin-spire cathedral to the south-west
  kit.city(scene, [-950, -1100, -280, -560], { seed: 8, minH: 8, maxH: 38, cell: 26, fill: 0.75 });
  const cath = new THREE.Group(); cath.position.set(-520, G, -560); scene.add(cath);
  kit.box(cath, [70, 26, 24], 0xb9ab95, [0, 0, 0]);
  for (const s of [-1, 1]) {
    kit.box(cath, [11, 62, 11], 0xb2a48d, [-36, 0, s * 8]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(7, 34, 8), kit.mat(0x5f7a72)); sp.position.set(-36, 62 + 17, s * 8); sp.castShadow = true; cath.add(sp);
  }
  // trees: riverside + meadows
  const rT = rng(5);
  const treeOK = (x, z) => !(Math.abs(z) < 42 && x < 420) && !(Math.abs(z) < 30) && !(Math.abs(x + 370) < 120 && Math.abs(z) < 60) && !(Math.abs(z - ZS) < 40 && x < -60) && !(Math.abs(z - ZN) < 34 && x > 60) && Math.abs(x) > RW + 6;
  for (let n = 0; n < 520; n++) {
    const x = (rT() < 0.5 ? -1 : 1) * (RW + 8 + Math.pow(rT(), 1.6) * 700), z = -700 + rT() * 1400;
    if (treeOK(x, z)) kit.tree(scene, [x, G, z], 1.6 + rT() * 1.6);
  }

  // ---------------- canal builder (along x) ----------------
  function canal(x0, x1, zc, wl, bankTop, { trees = true, people = 0, endWall = null, wave = false } = {}) {
    const g = new THREE.Group(); scene.add(g);
    const L = x1 - x0, xc = (x0 + x1) / 2;
    for (const s of [-1, 1]) {
      kit.box(g, [L, bankTop - G, 16], 0xa9c97a, [xc, G, zc + s * 27]);
      kit.box(g, [L, 0.3, 4], 0xd9cdb4, [xc, bankTop, zc + s * 22]);                  // towpath
      kit.box(g, [L, bankTop - (wl - 5) , 1.2], concC, [xc, wl - 5, zc + s * 19.4]);    // bank revetment
    }
    kit.box(g, [L, Math.max(0.5, wl - 4.5 - G), 38], 0x8f8a7c, [xc, Math.min(G, wl - 5), zc]);
    const w = kit.box(g, [L, wave ? 4.1 : 4.5, 38], waterC, [xc, wl - 4.5, zc], { roughness: 0.35, metalness: 0.1 });
    if (wave) { const ww = waveWater(g, waterC, [L, 38], [Math.round(L / 2), 19], 0.45); ww.position.set(xc, wl, zc); waves.push(ww); }
    if (endWall != null) kit.box(g, [4, endWall - G, 70], concC, [x1 + 2, G, zc]);
    if (wave) for (let x = x0 + 3; x < x1; x += 6) for (const s of [-1, 1]) { kit.box(g, [0.5, x % 4 < 2 ? 3.2 : 1.1, 0.5], x % 4 < 2 ? 0x3a3f47 : 0xf2b632, [x, bankTop, zc + s * 19.6]); if ((x | 0) % 12 < 6) kit.tree(g, [x + 2, bankTop, zc + s * 24.5], 1.3); }
    if (trees) for (let x = x0 + 8; x < x1; x += 16) for (const s of [-1, 1]) kit.tree(g, [x + (s > 0 ? 6 : 0), bankTop, zc + s * 29], 1.8 + ((x * 7) % 5) * 0.2);
    const ppl = [];
    for (let n = 0; n < people; n++) ppl.push({ p: kit.person(g, [0, bankTop + 0.3, zc + (n % 2 ? 22.6 : -21.4)], 1.3), x0: n * 37, v: (n % 3 ? 1.8 : -1.5) });
    on(t => ppl.forEach(o => { o.p.position.x = x0 + ((o.x0 + o.v * t) % L + L) % L; }));
    g.userData.water = w; return g;
  }
  // Mittelland Canal (west of the bridge) and its Rothensee spur
  canal(-1700, xA, 0, WL, WL + 1.5, { people: 10 });
  kit.box(scene, [60, 9.5 - G, 40], concC, [xA + 30, G, 0]);   // abutment block under the trough start
  const spur = canal(-700, -RW - 4, ZS, WL, WL + 1.5, { people: 30, endWall: WL + 0.1, wave: true });
  canal(-1100, -700, ZS, WL, WL + 1.5, { people: 6 });
  // east upper canal stub (bridge end -> Hohenwarthe lock)
  canal(xE, 200, 0, WL, WL + 1.5, { trees: false, people: 4 });
  // Elbe-Havel Canal behind Niegripp (north, low dyke)
  canal(172, 1700, ZN, 2.6, 4.2, { people: 8 });

  // ---------------- people + cars + towpath cyclists on the west road ----------------
  const cars = [];
  for (const [rx, n0] of [[-477.8, 0], [-263.7, 7]]) {
    kit.box(scene, [9, 0.2, 1800], 0x7d8287, [rx, G, 0]);
    for (let n = 0; n < 7; n++) cars.push({ c: kit.car(scene, [rx + (n % 2 ? 2.2 : -2.2), G + 0.1, 0], P.cars[(n + n0) % P.cars.length], n % 2 ? Math.PI / 2 : -Math.PI / 2), z0: n * 140, v: n % 2 ? -16 : 16 });
  }
  on(t => cars.forEach(o => { o.c.position.z = -800 + ((o.z0 + o.v * t) % 1600 + 1600) % 1600; }));

  // wind turbines (east farmland)
  const blades = [];
  for (const [x, z] of [[520, -420], [640, -300], [760, -460], [600, 520], [740, 420], [880, 560]]) {
    const g = new THREE.Group(); g.position.set(x, G, z); scene.add(g);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 80, 10), kit.mat(0xf4f4f2)); tw.position.y = 40; tw.castShadow = true; g.add(tw);
    const hub = new THREE.Group(); hub.position.set(0, 80, 3); g.add(hub); g.rotation.y = -0.6;
    kit.box(hub, [3, 3, 6], 0xf4f4f2, [0, -1.5, -3]);
    for (let b = 0; b < 3; b++) { const bl = kit.box(hub, [1.6, 34, 0.5], 0xf4f4f2, [0, 0, 0.6]); bl.geometry.translate(0, 0, 0); const piv = new THREE.Group(); piv.rotation.z = b * 2.094; piv.add(bl); bl.position.set(0, 17, 0.6); hub.add(piv); }
    blades.push(hub);
  }
  on(t => blades.forEach((h, n) => (h.rotation.z = t * 1.3 + n)));

  // ---------------- the trough bridge (built span by span) ----------------
  const spans = [];
  const ribMat = kit.mat(steelDark), wallMat = kit.mat(steelC, { unique: true, roughness: 0.6, metalness: 0.2 });
  const glowMat = kit.mat(0xff8a3d, { unique: true, emissive: 0xff6b1d, emissiveIntensity: 0 });
  const piers = [];
  function pier(x, river) {
    const g = new THREE.Group(); g.position.set(x, river ? BED : G, 0); scene.add(g);
    const top = 9.5 - g.position.y;
    if (river) kit.box(g, [8, top, 30], concC, [0, 0, 0]);
    else { for (const s of [-1, 1]) kit.box(g, [3, top - 1.5, 3], concC, [0, 0, s * 11]); kit.box(g, [4, 1.5, 30], concC, [0, top - 1.5, 0]); }
    piers.push({ g, x, river }); return g;
  }
  for (let k = 1; k <= 16; k++) pier(xA + k * SPAN, false);
  pier(xP1, true); pier(xP2, true); pier(xE, false);
  const spanDefs = [];
  for (let k = 0; k < 16; k++) spanDefs.push([xA + k * SPAN, xA + (k + 1) * SPAN, false]);
  spanDefs.push([xR, xP1, true], [xP1, xP2, true], [xP2, xE, true]);
  for (const [x0, x1, riverSpan] of spanDefs) {
    const L = x1 - x0, g = new THREE.Group(); g.position.set(x0, 0, 0); scene.add(g);
    const m = (geo, mt, x, y, z) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    m(new THREE.BoxGeometry(L, 1.75, 34), wallMat, L / 2, 9.5 + 0.875, 0);                        // floor plate
    for (const s of [-1, 1]) {
      m(new THREE.BoxGeometry(L, 9.5, 1), wallMat, L / 2, 8 + 4.75, s * 16.5);                    // trough walls
      m(new THREE.BoxGeometry(L, 0.4, 3.6), kit.mat(0xd9d4cb), L / 2, 16.6, s * 18.8);           // walkway
      m(new THREE.BoxGeometry(L, 0.14, 0.14), kit.mat(0xf2f2ee), L / 2, 17.9, s * 20.5);          // hand rail
      if (riverSpan) m(new THREE.BoxGeometry(L, 4, 1.4), wallMat, L / 2, 6.5, s * 16.5);          // deep girders
    }
    for (let x = 3; x < L; x += 6) for (const s of [-1, 1]) {
      m(new THREE.BoxGeometry(0.5, 8.2, 0.6), ribMat, x, 12.3, s * 17.3);                          // outer stiffeners
      m(new THREE.BoxGeometry(0.1, 1.1, 0.1), ribMat, x, 17.4, s * 20.5);                          // rail posts
    }
    for (let x = 2; x < L; x += 4) {
      m(new THREE.BoxGeometry(0.5, 0.35, 32), ribMat, x, 11.42, 0);                                // floor ribs
      for (const s of [-1, 1]) m(new THREE.BoxGeometry(0.45, 5.5, 0.35), ribMat, x, 14, s * 15.85);   // inner stiffeners
    }
    const glows = [];
    for (let x = 4; x < L; x += 8) glows.push(m(new THREE.BoxGeometry(1, 1.4, 34), glowMat, x, 8.9, 0));   // cross girders
    spans.push({ g, x0, x1, L, river: riverSpan });
  }
  // the water in the trough (one long box, filled west -> east)
  const tWater = new THREE.Group(); tWater.position.set(xA, 0, 0); scene.add(tWater);
  const tw = kit.box(tWater, [1, WL - 0.35 - 11.25, 32], waterC, [0.5, 11.25, 0], { roughness: 0.35, metalness: 0.1 });
  const twWave = waveWater(scene, waterC, [xE - xA, 32], [230, 8], 0.3); twWave.position.set((xA + xE) / 2, WL, 0); waves.push(twWave);
  const foam = kit.box(tWater, [2.5, 0.6, 32], 0xeaf6fb, [0, WL - 0.2, 0]); foam.castShadow = false;
  // walkway pedestrians / cyclists on the bridge
  const walkers = [];
  for (let n = 0; n < 26; n++) walkers.push({ p: kit.person(scene, [0, 16.8, (n % 2 ? 1 : -1) * (18 + (n % 3) * 0.6)], 1.25), x0: n * 41, v: (n % 2 ? 1 : -1) * (1.4 + (n % 4) * 0.5) });
  on(t => walkers.forEach(o => { o.p.position.x = xA + 10 + ((o.x0 + o.v * t) % (xE - xA - 20) + (xE - xA - 20)) % (xE - xA - 20); }));

  // ---------------- Rothensee boat lift (south spur, over the river edge) ----------------
  const lift = new THREE.Group(); lift.position.set(-RW, 0, ZS); scene.add(lift);
  const LIFT_L = 85;
  for (const x of [2, LIFT_L - 2]) for (const s of [-1, 1]) kit.box(lift, [4, 38, 4], 0x6d7f8c, [x, BED, s * 10]);
  for (const x of [2, LIFT_L - 2]) kit.box(lift, [5, 3, 24], 0x6d7f8c, [x, 33, 0]);
  kit.box(lift, [LIFT_L, 2.5, 3], 0x6d7f8c, [LIFT_L / 2, 33, 10]); kit.box(lift, [LIFT_L, 2.5, 3], 0x6d7f8c, [LIFT_L / 2, 33, -10]);
  const ltrough = new THREE.Group(); lift.add(ltrough);
  kit.box(ltrough, [LIFT_L - 8, 1, 14], steelC, [LIFT_L / 2, -5, 0]);
  for (const s of [-1, 1]) kit.box(ltrough, [LIFT_L - 8, 6, 1], steelC, [LIFT_L / 2, -5, s * 7]);
  kit.box(ltrough, [LIFT_L - 8, 4.4, 13], waterC, [LIFT_L / 2, -4, 0]);
  const lb = barge(kit, ltrough, { len: 58, W: 9, hull: 0x7a3b32 }); lb.position.set(LIFT_L / 2, 0.4, 0);
  lift.visible = false;
  const dim16 = kit.rod(scene, [-RW + 8, 0, ZS + 16], [-RW + 8, WL, ZS + 16], 0.5, 0xffd34a, { emissive: 0xffb300, emissiveIntensity: 0.6 });
  dim16.visible = false;

  // ---------------- Niegripp lock (north, east bank) ----------------
  const nieg = new THREE.Group(); nieg.position.set(RW, 0, ZN); scene.add(nieg);
  for (const s of [-1, 1]) kit.box(nieg, [60, 9.5, 6], concC, [30, BED, s * 10]);
  const niegW = kit.box(nieg, [60, 3, 14], waterC, [30, -2.5, 0], { roughness: 0.35 });
  for (const x of [2, 58]) kit.box(nieg, [1.2, 5, 14], 0x6b4a32, [x, 0, 0]);

  // ---------------- Hohenwarthe double lock (east) ----------------
  const HX0 = 200, HX1 = 390, HL = HX1 - HX0;
  const hw = new THREE.Group(); scene.add(hw);
  const HFLOOR = -9;
  for (const [z0, z1] of [[14.5, 24], [-24, -14.5], [-2, 2]]) kit.box(hw, [HL, WL + 2 - HFLOOR, z1 - z0], concC, [HX0 + HL / 2, HFLOOR, (z0 + z1) / 2]);
  kit.box(hw, [HL, 1, 48], 0x8f8a7c, [HX0 + HL / 2, HFLOOR - 1, 0]);
  // wall markings (ladders, level stripes) for texture
  for (let x = HX0 + 8; x < HX1; x += 12) for (const z of [14.4, 2.1, -2.1, -14.4]) kit.box(hw, [0.6, WL + 1.5 - HFLOOR, 0.3], 0x9aa1a8, [x, HFLOOR, z]);
  for (let y = HFLOOR + 2; y < WL; y += 2) for (const z of [14.4, 2.1, -2.1, -14.4]) kit.box(hw, [HL, 0.35, 0.25], 0x8a8f96, [HX0 + HL / 2, y, z]);
  // control tower + bollards + lamps
  kit.box(hw, [10, 14, 8], 0xf1ede4, [HX0 + 30, WL + 2, -19]); kit.box(hw, [10.4, 3, 8.4], 0x2d3a46, [HX0 + 30, WL + 12, -19]);
  for (let x = HX0 + 6; x < HX1; x += 20) for (const z of [19, -19, 0]) kit.box(hw, [0.3, 5, 0.3], 0x3a3f47, [x, WL + 2, z]);
  const chW = [], gates = [];
  for (const zc of [8.25, -8.25]) {
    chW.push(kit.box(hw, [HL, 1, 12.5], waterC, [HX0 + HL / 2, 0, zc], { roughness: 0.35, metalness: 0.1, unique: true }));
    const up = kit.box(hw, [1.5, WL + 2 - HFLOOR, 12.5], 0x6b4a32, [HX0 + 1, HFLOOR, zc]);
    const dn = kit.box(hw, [1.5, WL + 2 - HFLOOR, 12.5], 0x6b4a32, [HX1 - 1, HFLOOR, zc]);
    gates.push(dn);
  }
  // lower canal cut (Elbe-Havel Canal level)
  for (const s of [-1, 1]) kit.box(scene, [1400, G - HFLOOR, 4], concC, [HX1 + 700, HFLOOR, s * 22]);
  kit.box(scene, [1400, 1, 40], 0x8f8a7c, [HX1 + 700, HFLOOR - 1, 0]);
  kit.box(scene, [1400, LOW - HFLOOR, 40], waterC, [HX1 + 700, HFLOOR, 0], { roughness: 0.35, metalness: 0.1 });
  const setChamber = (k, y) => { const w = chW[k]; w.scale.y = Math.max(0.01, y - HFLOOR); w.position.y = HFLOOR + (y - HFLOOR) / 2; };
  const hb = [barge(kit, scene, { len: 62, hull: 0x2f4a6b }), barge(kit, scene, { len: 56, hull: 0x356b4e, containers: false, cargo: 0x3a3f47 })];
  hb[0].position.set(HX0 + 90, WL, 8.25); hb[1].position.set(HX0 + 78, WL, -8.25);
  const dim19 = kit.rod(scene, [HX0 + 150, LOW, 26], [HX0 + 150, WL, 26], 0.5, 0xffd34a, { emissive: 0xffb300, emissiveIntensity: 0.6 }); dim19.visible = false;

  // ---------------- old 1930s pier stubs (history beat) ----------------
  const stubs = [];
  for (const x of [-170, -100, -40, 30, 95]) {
    const g = new THREE.Group(); g.position.set(x, Math.abs(x) < RW ? BED : G, -75); scene.add(g);
    const top = 9.5 - g.position.y;
    kit.box(g, [8, top, 26], 0x9c6b4a, [0, 0, 0]);
    if (x === -100 || x === 30) { kit.box(g, [34, 2.5, 3], 0x8a4b2e, [17, top, -10]); kit.box(g, [26, 2.5, 3], 0x8a4b2e, [13, top, 10]); }
    for (let n = 0; n < 4; n++) kit.box(g, [0.6, 3 + n, 0.6], 0x6b3a22, [-2.5 + n * 1.6, top, (n - 1.5) * 5]);
    g.visible = false; stubs.push(g);
  }

  // ---------------- vessels ----------------
  // B0: the naive barge that drives off the end of the spur
  const b0 = barge(kit, scene, { len: 60, hull: 0x2f4a6b });
  // B1: detour barge (leaves the lift, sails north, into Niegripp)
  const b1 = barge(kit, scene, { len: 58, hull: 0x7a3b32 }); b1.visible = false;
  // B3: low-water barge (bulk)
  const b3 = barge(kit, scene, { len: 62, hull: 0x356b4e, containers: false, cargo: 0x3a3f47 }); b3.visible = false;
  // BB: barge crossing the finished bridge (Gus rides it)
  const bb = barge(kit, scene, { len: 60, hull: 0x2a62c9 }); bb.visible = false;
  const bb2 = barge(kit, scene, { len: 56, hull: 0x7a3b32, containers: false, cargo: 0xc9a86a }); bb2.visible = false;
  // river boats
  const rboats = [];
  for (let n = 0; n < 7; n++) {
    const b = boat(kit, scene, [0xffffff, 0xe86a5c, 0xf2c14e, 0x4f8fd6][n % 4], 14 + (n % 3) * 3);
    rboats.push({ b, x: [-30, 25, -45, 40, 5, -15, 55][n], z0: n * 230, v: (n % 2 ? 1 : -1) * (7 + n) });
  }
  // extra (bad idea) river piers
  const badPiers = [];
  for (const x of [-85, -30, 20, 75]) { const p = kit.box(scene, [8, 9.5 - BED, 30], 0xd98b7a, [x, BED, 0], { unique: true }); p.visible = false; badPiers.push(p); }
  // sandbars for low water
  const bars = [];
  for (const [x, z, w, d] of [[-70, -170, 40, 70], [80, -120, 50, 90], [-20, -60, 36, 40], [60, -230, 40, 50], [-75, -40, 30, 60]]) {
    const m = kit.box(scene, [w, 3.2, d], 0xd9c48f, [x, BED, z]); m.visible = false; bars.push(m);
  }
  // splash ring
  const splash = [];
  for (let n = 0; n < 16; n++) { const m = kit.box(scene, [3, 3, 3], 0xf2f8fb, [0, 0, 0], { unique: true }); m.castShadow = false; m.visible = false; splash.push(m); }
  // route dashes (detour)
  const route = [[-RW + 42, ZS], [-10, ZS + 40], [-10, ZN - 50], [RW - 20, ZN], [RW + 60, ZN], [RW + 200, ZN]];
  const rLen = []; let rTot = 0;
  for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); rLen.push(l); rTot += l; }
  const routeAt = s => { let d = s * rTot; for (let i = 0; i < rLen.length; i++) { if (d <= rLen[i] || i === rLen.length - 1) { const k = clamp(d / rLen[i]); const a = route[i], b = route[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; } d -= rLen[i]; } };
  const dashes = [];
  for (let n = 0; n < 70; n++) { const [x, z, a] = routeAt(n / 70); const d = kit.box(scene, [6, 0.5, 1.6], 0xff7a2e, [x, 0.6, z], { emissive: 0xff5a00, emissiveIntensity: 0.6 }); d.rotation.y = a; d.visible = false; dashes.push({ d, s: n / 70 }); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;

  // ---------------- labels (screen-sized; see bandGuard) ----------------
  const labels = [];
  const L = (text, pos, screenH = 0.075, opts = {}) => { const s = kit.label(scene, text, pos, 1, opts); s.userData.screenH = screenH; s.visible = false; labels.push(s); return s; };
  const B = (text, pos, screenH = 0.08) => { const s = kit.bubble(scene, text, pos, 1); s.userData.screenH = screenH; s.visible = false; labels.push(s); return s; };
  const show = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; o.userData.k = v ? prog(t, a, 0.4, ease.back) : 0; };
  const lElbe = L('ELBE', [-20, 6, ZS - 10], 0.07);
  const l16 = L('16 m', [-RW + 8, 23, ZS + 16], 0.08);
  const lLift = L('SHIP LIFT', [-RW + 42, 42, ZS], 0.065);
  const l12 = L('12 km DETOUR', [0, 40, 0], 0.08);
  const lLow = L('LOW WATER', [30, 18, -150], 0.075);
  const lWarn = L('!', [30, 12, -150], 0.13, { color: '#ff4a2e', stroke: '#ffffff' });
  const l918 = L('918 m LONG', [0, 30, 0], 0.08);
  const l32 = L('32 m WIDE', [0, 12, 0], 0.07);
  const l130 = L('≈130,000 t OF WATER', [0, 30, 0], 0.075);
  const l24 = L('24,000 t STEEL', [0, 14, 0], 0.075, { color: '#ffd9b8' });
  const l68 = L('68,000 m³ CONCRETE', [0, 3, 0], 0.07);
  const lWarn2 = L('!', [0, 22, 0], 0.13, { color: '#ff4a2e', stroke: '#ffffff' });
  const l106 = L('106 m SPAN', [(xP1 + xP2) / 2, 22, 0], 0.08);
  const l90 = L('90 m CHANNEL', [(xP1 + xP2) / 2, 2, 20], 0.07);
  const gusB = B('Wait… what?!', [0, 0, 0], 0.095);
  const l19 = L('≈19 m DROP', [HX0 + 150, 20, 26], 0.08);
  const y34 = L('1934', [-40, 24, -75], 0.09), y42 = L('1942', [-40, 24, -75], 0.09), y03 = L('2003', [0, 30, 0], 0.09);
  const title = L('MAGDEBURG WATER BRIDGE', [0, 50, 0], 0.062);
  const sub = L('Germany · 2003', [0, 40, 0], 0.048);
  const gusB2 = B('Next?', [0, 0, 0], 0.09);
  const dimSpan = kit.rod(scene, [xP1, 19.5, 18], [xP2, 19.5, 18], 0.5, 0xffd34a, { emissive: 0xffb300, emissiveIntensity: 0.6 }); dimSpan.visible = false;
  const dim32 = kit.rod(scene, [0, 11.8, -16], [0, 11.8, 16], 0.4, 0xffd34a, { emissive: 0xffb300, emissiveIntensity: 0.6 }); dim32.visible = false;
  const dim90 = kit.rod(scene, [xP1 + 8, 0.8, 20], [xP2 - 8, 0.8, 20], 0.5, 0xffd34a, { emissive: 0xffb300, emissiveIntensity: 0.6 }); dim90.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const guard = bandGuard(scene, camera);

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * gk, sun.position.y, z + 140); };
  let gk = 0;
  // bridge build progress: front x
  const tBuild0 = T0(6) + 0.25, tBuild1 = T0(8) - 0.35;
  const front = t => lerp(xA, xE + 2, prog(t, tBuild0, tBuild1 - tBuild0, ease.cruise));
  const fill = t => lerp(xA, xE, prog(t, T0(9) + 0.2, Dn(9) - 0.6, ease.inOut));
  // barge on the bridge
  const bbX = t => (t < T0(1) ? -230 + 8 * t : t < T0(18) ? -95 + 3.2 * (t - T0(14)) : -70 + 8 * (t - T0(18)));
  // B0 motion (S0-S2)
  const b0X = t => -146 + 22 * (t - 7.0);
  const b0Pose = t => {
    if (t < 6.6) return { x: b0X(t), y: WL, r: 0 };
    if (t < 7.0) { const k = prog(t, 6.6, 0.4, ease.out); return { x: b0X(t), y: WL + 4.6 * k, r: 0.05 * k }; }
    if (t < 8.3) { const u = (t - 7.0) / 1.3; return { x: -146 + 92 * ease.out(u), y: lerp(WL + 4.6, 0, u * u), r: -0.5 * Math.sin(Math.PI * u) }; }
    return { x: -54 + 2 * (t - 8.3), y: Math.sin((t - 8.3) * 6) * 0.6 * Math.exp(-(t - 8.3) * 1.2), r: Math.sin((t - 8.3) * 5) * 0.06 * Math.exp(-(t - 8.3)) };
  };
  // lift trough level (S3)
  const liftY = t => (t < T0(3) + 1.0 ? WL : lerp(WL, 0, prog(t, T0(3) + 1.0, Dn(3) - 1.4, ease.inOut)));
  // detour progress (S4)
  const detS = t => prog(t, T0(4) - 0.1, Dn(4) - 0.2, ease.inOut);
  // low water (S5)
  const riverY = t => (t >= T0(5) && t < T0(6) ? lerp(0, -2.9, prog(t, T0(5) + 0.4, 2.0, ease.inOut)) : 0);
  const b3X = t => 30, b3Z = t => -150 + 6 * Math.min(t - T0(5), 2.2);
  // lock level (S16)
  const lockY = t => (t < T0(16) + 0.5 ? WL : lerp(WL, LOW, prog(t, T0(16) + 0.5, 4.6, ease.inOut)));

  // ---------------- timeline ----------------
  on(t => {
    twWave.visible = t < T0(1) || t >= T0(10);
    waves.forEach(w => w.userData.update(t));
    gk = prog(t, T0(18) - 0.2, 1.6); setGolden(gk);
    // sun focus per section
    const fz = t < T0(4) ? [-80, ZS] : t < T0(5) ? [0, 0] : t < T0(6) ? [30, -150] : t >= T0(16) && t < T0(17) ? [HX0 + 100, 0] : [bbX(t) * 0 - 100, 0];
    focusSun(fz[0], fz[1]);

    // river level + boats
    river.position.y = riverY(t);
    bars.forEach(b => (b.visible = t >= T0(5) && t < T0(6)));
    rboats.forEach((o, n) => {
      const z = -700 + ((o.z0 + o.v * t) % 1400 + 1400) % 1400;
      let x = o.x;
      if (t >= T0(12) && t < T0(13)) x = o.x + Math.sin(t * 1.3 + n) * 18 * (Math.abs(z) < 80 ? 1 : 0.3);   // weaving
      o.b.position.set(x, river.position.y, z); o.b.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2;
      o.b.visible = !(t >= T0(5) && t < T0(6)) && !(t < T0(4) && Math.abs(z - ZS) < 60);
    });

    if (t >= T0(12) && t < T0(14)) rboats.slice(1, 5).forEach((o, n) => {
      const z = 75 - 9 * (t - T0(12)) - n * 22, x = [-25, 15, -5, 30][n] + Math.sin(t * 1.4 + n * 2) * (t < T0(13) ? 14 : 3);
      o.b.visible = true; o.b.position.set(x, 0, z); o.b.rotation.y = Math.PI / 2;
    });
    if (t >= T0(13) && t < T0(14)) { const o = rboats[5]; o.b.visible = true; o.b.position.set((xP1 + xP2) / 2 + 12, 0, lerp(48, -40, (t - T0(13)) / Dn(13))); o.b.rotation.y = Math.PI / 2; }
    // S0-S2: B0 drives off the end and splashes into the river
    const p0 = b0Pose(t);
    b0.visible = t < T0(3);
    if (t > 6.3 && t < 8.4) {          // keep the hull above the end wall (x -116..-112, top WL + 0.1)
      let lift = 0;
      for (const wx of [-116, -114, -112]) { const sl = (wx - p0.x) / Math.cos(p0.r); if (sl > -32 && sl < 37) lift = Math.max(lift, WL + 0.5 - (p0.y + sl * Math.sin(p0.r) - 3.8 * Math.cos(p0.r))); }
      p0.y += lift;
    }
    b0.position.set(p0.x, p0.y, ZS); b0.rotation.z = p0.r; b0.rotation.x = t > 8.3 ? Math.sin((t - 8.3) * 4) * 0.05 * Math.exp(-(t - 8.3)) : 0;
    splash.forEach((m, n) => {
      const k = (t - 8.3) / 1.1; m.visible = k > 0 && k < 1;
      if (!m.visible) return;
      const a = n / 16 * Math.PI * 2, r = 8 + 26 * ease.out(k);
      m.position.set(-54 + Math.cos(a) * r * 1.6, 6 * Math.sin(Math.PI * k) * (1 + (n % 3) * 0.5), ZS + Math.sin(a) * r);
      m.scale.setScalar(1.2 * (1 - k) + 0.2);
    });
    show(lElbe, t, T0(1) + 0.4, T0(3));

    // S3: Rothensee lift
    lift.visible = t >= T0(3) && t < T0(5);
    if (lift.visible) { lift.scale.y = Math.max(0.01, prog(t, T0(3), 0.6, ease.back)); }
    ltrough.position.y = liftY(t);
    lb.visible = t < T0(4);
    dim16.visible = t >= T0(3) + 0.9 && t < T0(4); if (dim16.visible) kit.growRod(dim16, prog(t, T0(3) + 0.9, 0.6));
    show(l16, t, at(/^16/, T0(3)) ?? T0(3) + 1.2, T0(4));
    show(lLift, t, T0(3) + 0.5, T0(4));

    // S4: detour route + barge
    const ds = detS(t);
    b1.visible = t >= T0(4) && t < T0(5);
    if (b1.visible) {
      const [x, z, a] = routeAt(ds); const inLock = x > RW - 2;
      b1.position.set(x, inLock ? lerp(0, 2.6, clamp((x - RW) / 40)) : 0, z); b1.rotation.y = a;
    }
    niegW.scale.y = 1; niegW.position.y = -1 + (t >= T0(4) ? 2.5 * clamp((routeAt(ds)[0] - RW) / 40) : 0);
    dashes.forEach(o => (o.d.visible = t >= T0(4) && t < T0(5) && o.s <= ds + 0.02));
    show(l12, t, at(/^12/, T0(4)) ?? T0(4) + 2, T0(5));
    if (l12.visible) { const [x, z] = routeAt(Math.min(1, ds + 0.08)); l12.position.set(x, 45, z); }

    // S5: low water
    b3.visible = t >= T0(5) && t < T0(6);
    if (b3.visible) { const y = Math.max(river.position.y, -1.3); b3.position.set(b3X(t), y, b3Z(t)); b3.rotation.y = -Math.PI / 2; b3.rotation.z = river.position.y < -1.3 ? -0.03 : 0; b3.rotation.x = river.position.y < -1.3 ? 0.04 : 0; }
    show(lLow, t, T0(5) + 0.5, T0(6)); show(lWarn, t, T0(5) + 2.6, T0(6));
    if (lWarn.visible) lWarn.position.set(30, 13, b3Z(t) - 18);
    if (lLow.visible) lLow.position.set(30, 12, b3Z(t) + 22);

    // S6-S7: bridge grows west -> east
    const fr = front(t);
    spans.forEach(s => { const k = clamp((fr - s.x0) / s.L); const tz = t < T0(1); s.g.visible = tz || (t >= tBuild0 && k > 0.001); s.g.scale.x = tz ? 1 : Math.max(0.001, k); });
    piers.forEach(p => {
      let k = t < T0(1) ? 1 : t < tBuild0 ? 0 : clamp((fr - p.x + 20) / 30);
      if (t >= T0(10) && t < T0(12)) k = p.river ? 1 : 0.55 + 0.45 * prog(t, T0(11) + 0.3 + (p.x - xA) / 900 * 1.6, 0.6, ease.back);   // concrete beat: piers pop again
      p.g.visible = k > 0.001; p.g.scale.y = Math.max(0.001, k);
    });

    // S9: water fills the trough
    const fx = t < T0(1) ? xE : t < T0(9) ? xA : fill(t);
    tWater.visible = t < T0(1) || t >= T0(9) + 0.2; tw.scale.x = Math.max(0.01, fx - xA); tw.position.x = (fx - xA) / 2;
    foam.visible = tWater.visible && fx < xE - 1; foam.position.x = fx - xA;
    show(l918, t, at(/^918/, T0(8)) ?? T0(8) + 0.3, T0(9));
    show(l32, t, at(/^32/, T0(8)) ?? T0(8) + 1.5, T0(9));
    dim32.visible = l32.visible;
    show(l130, t, at(/^130/, T0(9)) ?? T0(9) + 1.5, T0(10));

    // S11: steel glows, piers pop
    glowMat.emissiveIntensity = t >= T0(10) && t < T0(12) ? 0.08 + 0.22 * Math.sin((t - T0(10)) * 5) ** 2 : 0;
    glowMat.color.setHex(t >= T0(10) && t < T0(12) ? 0x9a6a4e : steelDark);
    wallMat.emissive.setHex(0xff6b1d); wallMat.emissiveIntensity = t >= T0(10) && t < T0(12) ? 0.08 * prog(t, T0(10), 0.5) : 0;
    show(l24, t, at(/^24/, T0(10)) ?? T0(11) + 0.4, T0(12));
    show(l68, t, at(/^68/, T0(11)) ?? T0(11) + 2.5, T0(12));

    // S12-S13: bad piers, then one long span
    badPiers.forEach((p, n) => { const k = t >= T0(12) && t < T0(14) ? prog(t, T0(12) + 0.2 + n * 0.15, 0.5, ease.back) * (1 - prog(t, T0(13) + 0.1, 0.8, ease.in)) : 0; p.visible = k > 0.01; p.scale.y = Math.max(0.01, k); });
    show(lWarn2, t, T0(12) + 0.8, T0(13));
    show(l106, t, at(/^106/, T0(13)) ?? T0(13) + 1.2, T0(14));
    dimSpan.visible = l106.visible; if (dimSpan.visible) kit.growRod(dimSpan, prog(t, l106.userData.t0 ?? T0(13) + 1.2, 0.6));
    show(l90, t, at(/^90/, T0(13)) ?? T0(13) + 3, T0(14));
    dim90.visible = l90.visible;

    // S14-S15, S18-S19: barge on the bridge (+ second barge in the other direction)
    bb.visible = t < T0(1) || t >= T0(14) && t < T0(16) || t >= T0(18);
    bb.position.set(bbX(t), WL, 4); bb.rotation.y = 0;
    bb2.visible = t < T0(1) || t >= T0(18) || (t >= T0(14) && t < T0(15));
    bb2.position.set(t < T0(1) ? -40 - 8 * t : 40 - 6 * (t - T0(14)) - (t >= T0(18) ? 200 : 0), WL, -7); bb2.rotation.y = Math.PI;

    // Gus gag (S15): on the bow rail, looks down, double take
    gus.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gus.visible = true; const bx = bbX(t);
      gus.position.set(bx + 18, WL + 2.15, 4 + 4.4); gus.rotation.y = 0;
      const look = prog(t, T0(15) + 1.4, 0.4) * (1 - prog(t, T0(15) + 2.8, 0.15));
      gus.rotation.x = 0; gus.rotation.z = -0.55 * look;                       // leans to peer down
      const dbl = t > T0(15) + 2.95 && t < T0(15) + 3.5 ? Math.sin((t - T0(15) - 2.95) * 40) * 0.35 : 0;
      gus.rotation.y = -Math.PI / 2 + 0.6 * look + dbl;
      gus.userData.flap(t, t > T0(15) + 2.95 && t < T0(15) + 3.4);
      gusB.position.set(bx + 18.5, WL + 6.2, 8.4);
    }
    show(gusB, t, T0(15) + 3.0, T0(16));
    // a boat passes under the bridge during the gag
    if (t >= T0(15) && t < T0(16)) { const o = rboats[0]; o.b.visible = true; o.b.position.set(bbX(t) + 24, 0, lerp(12, 85, (t - T0(15)) / Dn(15))); o.b.rotation.y = -Math.PI / 2; }

    // S16: Hohenwarthe lock lowers
    const ly = lockY(t);
    setChamber(0, ly); setChamber(1, ly);
    hb[0].position.y = ly; hb[1].position.y = ly;
    hb[0].position.x = HX0 + 90 + (t > T0(16) + 5.2 ? (t - T0(16) - 5.2) * 6 : 0);
    gates.forEach(g => (g.position.y = HFLOOR + (WL + 2 - HFLOOR) / 2 + 22 * prog(t, T0(16) + 5.0, 0.8)));
    dim19.visible = t >= T0(16) + 0.6 && t < T0(17); if (dim19.visible) kit.growRod(dim19, prog(t, T0(16) + 0.6, 0.6));
    show(l19, t, at(/^19$/, T0(16)) ?? T0(16) + 3, T0(17));
    if (l19.visible) l19.position.set(HX0 + 120, ly + 14, 8.25);

    // S17: history
    const t34 = at(/^1934/, T0(17)) ?? T0(17) + 0.6, t42 = at(/^1942/, T0(17)) ?? T0(17) + 2.2, t03 = at(/^2003/, T0(17)) ?? T0(17) + 4;
    stubs.forEach((s, n) => { s.visible = t >= T0(17) && t < T0(18); if (s.visible) { const k = prog(t, t34 - 0.2 + n * 0.08, 0.4, ease.back) * (1 - 0.55 * prog(t, t42, 0.6)); s.scale.y = Math.max(0.01, k); } });
    show(y34, t, t34, t42); show(y42, t, t42, t03); show(y03, t, t03, T0(18));

    // S18-S19: titles, Gus on the cabin roof
    if (t >= T0(18) && t < T0(19)) { const o = rboats[1]; o.b.visible = true; o.b.position.set(28, 0, lerp(-10, 95, (t - T0(18)) / Dn(18))); o.b.rotation.y = -Math.PI / 2; }
    show(title, t, T0(18) + 0.5, 1e9); show(sub, t, T0(18) + 1.0, 1e9);
    if (t >= T0(19) - 0.2) {
      gus.visible = true; const bx = bbX(t), k = prog(t, T0(19) - 0.2, 1.0, ease.out);
      gus.position.set(bx - 25.2 + lerp(-8, 0, k), WL + 6.45 + lerp(7, 0, k), 4 + lerp(-14, 0, k)); gus.rotation.set(0, -0.4, 0); gus.userData.flap(t, k < 0.98);
      gusB2.position.set(bx - 24.5, WL + 10.5, 4.5);
    }
    show(gusB2, t, T0(19) + 0.8, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0: low chase along the spur canal, overtaking the barge, to the dead end above the river
  dir.follow(0, (t, u) => { const f = 1 - Math.pow(1 - u, 1.6), x = -330 + 220 * f; return { pos: [x, 25 - 2 * u, 33 - 3 * u], look: [x + 34, 14 - 3 * u, -2] }; });
  // S1-S2: side view from the river as it drives off
  dir.follow(T0(1), (t, u) => { const q = b0Pose(t); return { pos: [-62 + 30 * u, 24 - 13 * u, ZS + 58 - 22 * u], look: [q.x + 12, q.y + 1, ZS] }; });
  // S2: push in on the barge in the river
  dir.follow(T0(2), (t, u) => { const bx = b0Pose(t).x; const a = lerp(0.9, 0.2, u), r = lerp(80, 20, u); return { pos: [bx + Math.sin(a) * r, 22 - 16 * u, ZS + Math.cos(a) * r], look: [bx - 4, 2, ZS] }; });
  // S3: Rothensee lift orbit
  dir.follow(T0(3), (t, u) => { const a = lerp(0.15, 1.55, u), r = lerp(96, 84, u), c = [-RW + 42, 0, ZS]; return { pos: [c[0] + Math.sin(a) * r, lerp(30, 18, u), c[2] + Math.cos(a) * r], look: [c[0], liftY(t) + 2, c[2]] }; });
  // S4: chase the detour barge (time-lapse)
  dir.follow(T0(4), (t, u) => { const [x, z] = routeAt(detS(t)); return { pos: [x - 70 + 20 * u, 44 + 30 * u, z - 80 - 20 * u], look: [x + 10, 0, z + 30] }; });
  // S5: low water close-up
  dir.follow(T0(5), (t, u) => { const a = lerp(-0.2, 1.3, u), r = lerp(46, 34, u); return { pos: [30 + Math.sin(a) * r, 13 - 4 * u, b3Z(t) + Math.cos(a) * -r], look: [30, -1, b3Z(t)] }; });
  // S6-S7: swoop along the bridge as it grows
  dir.follow(T0(6), (t, u) => { const f = front(t); return { pos: [f - 45, 22 + 10 * u, 40 + 6 * u], look: [f + 15, 10, 0] }; });
  // S8: fly inside the empty trough
  dir.follow(T0(8), (t, u) => { const x = lerp(-420, -150, u); l918.position.set(x + 95, 23, 0); l32.position.set(x + 40, 12.2, 8); dim32.position.x = x + 40; return { pos: [x, 15.2, -4 + 4 * u], look: [x + 40, 13.2, 1] }; });
  // S9: follow the water front from outside
  dir.follow(T0(9), (t, u) => { const f = fill(t); l130.position.set(f - 20, 26, 0); return { pos: [f - 55, 30, 46], look: [f - 5, 12, 0] }; });
  // S10-S11: under the foreland bridge, among the piers
  dir.follow(T0(10), (t, u) => { const x = lerp(-660, -400, u); l24.position.set(x + 42, 21, 0); l68.position.set(x + 38, 2.5, 14); return { pos: [x, 7, 30], look: [x + 36, 8, 0] }; });
  // S12: among the river boats, crowded piers
  dir.follow(T0(12), (t, u) => { lWarn2.position.set(-5, 22, 10); return { pos: [80 - 90 * u, 11, 68 - 8 * u], look: [40 - 80 * u, 5, 0] }; });
  // S13: the long span from downstream
  dir.follow(T0(13), (t, u) => { const x = lerp(xP1 - 30, xP2 + 5, u); l106.position.set(x + 30, 21, 0); l90.position.set(x + 28, 1.5, 22); return { pos: [x, 8.5, 38], look: [x + 30, 7.5, 0] }; });
  // S14: walkway-level run along the barge
  dir.follow(T0(14), (t, u) => { const bx = bbX(t); return { pos: [bx + 32 - 60 * u, 20.5, 24], look: [bx + 12 - 50 * u, 17, 2] }; });
  // S15: Gus gag (look at Gus, tilt down to the boat below, back to Gus)
  dir.follow(T0(15), (t, u) => {
    const bx = bbX(t), gp = [bx + 18, WL + 3, 8.4];
    const dn = 0.62 * prog(t, T0(15) + 1.3, 0.6) * (1 - prog(t, T0(15) + 2.7, 0.4));
    const bp = rboats[0].b.position;
    const look = [lerp(gp[0], bp.x, dn), lerp(gp[1], 1, dn), lerp(gp[2], bp.z, dn)];
    return { pos: [bx + 9 + 3 * u, lerp(20.5, 23, dn), 22.5 - 1 * u], look };
  });
  // S16: inside the Hohenwarthe chamber, sinking with the barge
  dir.follow(T0(16), (t, u) => { const y = lockY(t); return { pos: [HX0 + 14 + 44 * u, y + 9, 11.8 + 1.0 * Math.sin(u * 4)], look: [HX0 + 100, y + 2, 6.5] }; });
  // S17: along the old stubs
  dir.follow(T0(17), (t, u) => { const lx = -150 + 200 * u; y34.position.set(lx, 21, -45); y42.position.set(lx, 21, -45); y03.position.set(lx + 10, 23, -20); return { pos: [-190 + 200 * u, 10, -116], look: [lx, 6, -40] }; });
  // S18: golden hero
  dir.follow(T0(18), (t, u) => { const bx = bbX(t), x = bx + 70 - 100 * u, lk = [bx - 10 - 20 * u, 16, 2]; const ps = new THREE.Vector3(x, 25 - 3 * u, 32 - 4 * u), dv = new THREE.Vector3(...lk).sub(ps).normalize(), up = new THREE.Vector3(0, 1, 0).addScaledVector(dv, -dv.y).normalize();
    title.position.copy(ps).addScaledVector(dv, 40).addScaledVector(up, 10.6); sub.position.copy(ps).addScaledVector(dv, 40).addScaledVector(up, 5.4);
    return { pos: ps.toArray(), look: lk }; });
  // S19: Gus on the cabin roof, camera rises
  dir.follow(T0(19), (t, u) => { const bx = bbX(t); const a = lerp(0.0, 2.1, u), r = 12 + 4 * u; return { pos: [bx - 25.2 + Math.sin(a) * r, WL + 9 + 9 * u, 4 + Math.cos(a) * r], look: [bx - 25.2, WL + 7.5, 4] }; });

  // band guard + screen-sized labels after the camera is placed
  const baseApply = dir.apply.bind(dir);
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  dir.apply = t => {
    const i = baseApply(t);
    camera.updateMatrixWorld();
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    for (const s of labels) {
      if (!s.visible) continue;
      const d = Math.max(1, s.position.clone().sub(camera.position).dot(f));
      const h = s.userData.screenH * 2 * d * tanH() * Math.max(0.001, s.userData.k ?? 1);
      const b = s.userData.baseScale; s.scale.set(h * b.x / b.y, h, 1);
    }
    guard.guard();
    return i;
  };
  const baseUpdate = t => updaters.forEach(f => f(t));

  // punches on punchlines and numbers
  dir.punch([0.05, at(/^canals/), at(/^opposite/), at(/^heights/), T0(2), T0(6), T0(10), T0(14), at(/^16/), at(/^12/), at(/^918/), at(/^130/), at(/^24/), at(/^68/), at(/^106/), at(/^19$/, T0(16)), T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: 8.3, type: 'thud' }, { t: T0(5) + 2.6, type: 'thud' }, { t: T0(13) + 0.1, type: 'ding' }, { t: T0(15) + 3.0, type: 'pop' }, { t: T0(16) + 5.0, type: 'ding' });
  [T0(3) + 1.2, T0(4) + 2, at(/^918/), at(/^130/), at(/^24/), at(/^68/), at(/^106/), T0(18) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  return { director: dir, update: t => { guard.restore(); baseUpdate(t); }, sfx };
}
