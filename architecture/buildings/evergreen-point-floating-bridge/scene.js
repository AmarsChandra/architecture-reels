// Evergreen Point Floating Bridge (SR 520, Seattle): scene + shot list. One block per script sentence (T0(i)).
// Main lake: bridge runs along x, Seattle shore at -x, Medina (Eastside) at +x. Side sets far away (hidden by fog):
// casting basin (z +3000), Ballard locks (z -3000), old 1990 bridge (x +3200), cutaway pontoon (x -3200).
import { withFollow, liveLabel, placeHud, colorMesh, colorGeo, vcMat, sailboat, truck, tug, pontoonList, deckList, columnList } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  renderer.localClippingEnabled = true;

  // ---------------- layout ----------------
  const TOPF = 2.5, PL = 110, PW = 23, PH = 9;           // longitudinal pontoon (360 x 75 ft), top 2.5 m above water
  const NL = 11, X0 = -NL * PL / 2;                        // 11 shown (stand-in for the real 21)
  const pcx = i => X0 + PL / 2 + PL * i;
  const SPL = 30, SPW = 18, SZ = PW / 2 + SPW / 2;        // supplemental pontoons
  const DECK = 8.5, DW = 36;                               // road deck top (20 ft above pontoon top)
  const XW = -760, XE = 790;                               // shorelines
  const BED = -62;                                         // lake bed (200 ft), soft mud below
  const MUD = 61;
  // road profile of the approaches (raised west transition span + east high-rise for boats)
  const deckY = x => {
    if (x >= X0 && x <= -X0) return DECK;
    if (x < X0) { const u = (X0 - x) / (X0 - XW); return u < 0.35 ? lerp(DECK, 15, ease.smooth(u / 0.35)) : lerp(15, 5, ease.smooth((u - 0.35) / 0.65)); }
    const u = (x + X0) / (XE + X0); return u < 0.35 ? lerp(DECK, 24, ease.smooth(u / 0.35)) : u < 0.7 ? 24 : lerp(24, 6, ease.smooth((u - 0.7) / 0.3));
  };
  const XNAV = -X0 + (XE + X0) * 0.52;                    // under the east high-rise

  // ---------------- sea: faceted animated chop that follows the camera (from the causeway project) ----------------
  const holePlanes = [new THREE.Plane(V3(-1, 0, 0), 0), new THREE.Plane(V3(1, 0, 0), 0), new THREE.Plane(V3(0, 0, -1), 0), new THREE.Plane(V3(0, 0, 1), 0)];
  const setHole = (x0 = 1e6, x1 = -1e6, z0 = 1e6, z1 = -1e6) => {          // removes water inside [x0,x1]x[z0,z1]
    holePlanes[0].constant = x0; holePlanes[1].constant = -x1; holePlanes[2].constant = z0; holePlanes[3].constant = -z1;
  };
  setHole();
  const farMat = new THREE.MeshStandardMaterial({ color: 0x5ea6c6, roughness: 0.4, metalness: 0.05, clippingPlanes: holePlanes, clipIntersection: true });
  const farWater = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), farMat); farWater.rotation.x = -Math.PI / 2; farWater.position.y = -0.35; farWater.receiveShadow = true; scene.add(farWater);
  const SEA = 440, SEG = 176, CELL = SEA / SEG;
  const seaGeo = new THREE.PlaneGeometry(SEA, SEA, SEG, SEG); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x5ea6c6, roughness: 0.42, metalness: 0.05, flatShading: true, side: THREE.DoubleSide, clippingPlanes: holePlanes, clipIntersection: true });
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.receiveShadow = true; scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaLX = new Float32Array(seaPos.count), seaLZ = new Float32Array(seaPos.count);
  for (let i = 0; i < seaPos.count; i++) { seaLX[i] = seaPos.getX(i); seaLZ[i] = seaPos.getZ(i); }
  let waveA = 0.8, storm = 0;
  const waveY = (x, z, t, A = waveA) => A * (0.55 * Math.sin(0.11 * x + 0.07 * z - 2.9 * t) + 0.4 * Math.sin(0.19 * x - 0.13 * z - 3.9 * t + 1.3) + 0.35 * Math.sin(0.07 * x + 0.23 * z - 4.6 * t + 0.4) + 0.3 * Math.sin(0.31 * x + 0.27 * z - 6.8 * t) * Math.sin(0.21 * z - 0.17 * x + 2.1 * t) + 0.2 * Math.sin(0.55 * x + 0.37 * z - 7.5 * t) + 0.16 * Math.sin(-0.43 * x + 0.61 * z - 8.3 * t));
  function updateSea(t, cx, cz) {
    const ox = Math.round(cx / CELL) * CELL, oz = Math.round(cz / CELL) * CELL;
    sea.position.set(ox, 0, oz);
    for (let i = 0; i < seaPos.count; i++) seaPos.setY(i, waveY(seaLX[i] + ox, seaLZ[i] + oz, t));
    seaPos.needsUpdate = true; seaGeo.computeBoundingSphere();
  }
  const seaCalm = new THREE.Color(0x5ea6c6), seaStorm = new THREE.Color(0x456f80), seaGold = new THREE.Color(0x6f9fb6);

  // ---------------- x-ray: water body + soft mud + firm layer, front face at z = zc ----------------
  const xray = new THREE.Group(); scene.add(xray); xray.visible = false;
  const xWaterMat = new THREE.MeshStandardMaterial({ color: 0x4f9fc8, transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.3 });
  const xWater = new THREE.Mesh(new THREE.BoxGeometry(1700, -BED, 360), xWaterMat); xWater.position.set(0, BED / 2, -180); xWater.renderOrder = 2; xray.add(xWater);
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x7a5a3c, transparent: true, opacity: 0.62, depthWrite: false, roughness: 1 });
  const mud = new THREE.Mesh(new THREE.BoxGeometry(1700, MUD, 360), mudMat); mud.position.set(0, BED - MUD / 2, -180); mud.renderOrder = 3; xray.add(mud);
  kit.box(xray, [1700, 16, 360], 0x5d5a55, [0, BED - MUD - 16, -180]);                     // firm ground, far below
  { const r = rng(21), L = [];
    for (let k = 0; k < 1500; k++) L.push({ s: [0.5 + r() * 1.4, 0.3 + r() * 0.5, 0.1], p: [-800 + r() * 1600, BED - 1 - r() * (MUD - 2), 0.08], c: r() < 0.5 ? 0x8d6b4a : 0x5f4530 });
    for (let k = 0; k < 220; k++) L.push({ s: [1 + r() * 2, 0.5 + r() * 0.8, 0.1], p: [-800 + r() * 1600, BED - MUD - 2 - r() * 12, 0.08], c: r() < 0.5 ? 0x77736c : 0x4c4944 });
    for (let k = 0; k < 160; k++) L.push({ s: [0.25, 1.5 + r() * 3, 0.1], p: [-800 + r() * 1600, BED + 0.5, 0.08], c: 0x6f8f4e });   // weeds on the bed
    colorMesh(xray, L); }
  const xrayAt = zc => { xray.position.z = zc; setHole(-1e6, 1e6, zc, 1e6); };

  // ---------------- shores: Seattle (west) and Medina (east) ----------------
  const GROUND = 0x9fbf7a;
  kit.box(scene, [1400, 6, 3000], GROUND, [XW - 700, -3.8, 0]);
  kit.box(scene, [1400, 6, 3000], GROUND, [XE + 700, -3.8, 0]);
  kit.box(scene, [10, 2.6, 3000], 0xd9c9a3, [XW + 2, -1, 0]); kit.box(scene, [10, 2.6, 3000], 0xd9c9a3, [XE - 2, -1, 0]);
  kit.city(scene, [XW - 560, -560, XW - 150, -40], { seed: 5, minH: 10, maxH: 120, cell: 30, fill: 0.78 });   // Seattle
  kit.city(scene, [XW - 560, 40, XW - 150, 420], { seed: 6, minH: 10, maxH: 110, cell: 30, fill: 0.78 });
  kit.city(scene, [XE + 120, -500, XE + 600, 420], { seed: 8, minH: 4, maxH: 12, cell: 24, fill: 0.5 });    // Medina / Bellevue
  { const r = rng(3); for (let k = 0; k < 140; k++) { const x = XE + 20 + r() * 300, z = -400 + r() * 800; if (Math.abs(z) < 30) continue; kit.tree(scene, [x, 2.2, z], 1.6 + r() * 1.4); }
    for (let k = 0; k < 90; k++) { const x = XW - 20 - r() * 130, z = -400 + r() * 800; if (Math.abs(z) < 30) continue; kit.tree(scene, [x, 2.2, z], 1.5 + r() * 1.2); } }
  // shore roads (SR 520 on land)
  kit.box(scene, [600, 0.3, 30], 0x4a4f55, [XW - 300, 2.2, 0]); kit.box(scene, [600, 0.3, 30], 0x4a4f55, [XE + 300, 2.2, 0]);
  for (const sx of [XW - 300, XE + 300]) for (const z of [-8, 8]) kit.box(scene, [600, 0.05, 0.25], 0xf4f0d8, [sx, 2.51, z]);
  // west road end barrier (hook: road stops at the lake)
  const barrier = new THREE.Group(); scene.add(barrier);
  for (let z = -13; z <= 13; z += 2.6) { kit.box(barrier, [0.8, 1.2, 2.2], z % 5.2 === 0 ? 0xe8402f : 0xf4f1ea, [XW - 6, 2.5, z]); }
  const queue = [];
  { const r = rng(9); for (let n = 0; n < 124; n++) { const lane = [-11, -4, 4, 11][n % 4], k = Math.floor(n / 4); queue.push(kit.car(scene, [XW - 14 - k * 7.5 - r() * 2, 2.5, lane], P.cars[(n * 3 + k) % P.cars.length], 0)); } }

  // ---------------- naive bridge: piers into the mud ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  const NP = 29, NDY = 15, piers = [], segs = [];
  { const r = rng(4);
    for (let k = 0; k < NP; k++) {
      const x = -700 + k * 50, g = new THREE.Group(); g.position.set(x, 0, 0); naive.add(g);
      colorMesh(g, [{ s: [3.2, NDY - BED, 3.2], p: [0, (NDY + BED) / 2, 0], c: 0xcfcac0 }, { s: [5, 1.4, 14], p: [0, NDY - 1.4, 0], c: 0xc4bfb4 }, { s: [3.4, 0.8, 3.4], p: [0, -0.2, 0], c: 0x8f9a98 }]);
      piers.push({ g, x, sink: 6 + r() * 16, tilt: (r() - 0.5) * 0.12, d: 0 });
    }
    const segGeo = colorGeo([{ s: [50, 1.4, 14], p: [0, -0.7, 0], c: 0xd8d4cb }, { s: [50, 0.06, 12.6], p: [0, 0.03, 0], c: 0x4a4f55 }, { s: [50, 0.8, 0.4], p: [0, 0.4, 6.8], c: 0xeeebe4 }, { s: [50, 0.8, 0.4], p: [0, 0.4, -6.8], c: 0xeeebe4 }, { s: [3, 0.05, 0.2], p: [-12, 0.07, 0], c: 0xf4f0d8 }, { s: [3, 0.05, 0.2], p: [12, 0.07, 0], c: 0xf4f0d8 }]);
    const vm = vcMat();
    for (let k = 0; k < NP - 1; k++) { const m = new THREE.Mesh(segGeo, vm); m.castShadow = m.receiveShadow = true; naive.add(m); segs.push(m); }
  }
  const crack = kit.label(scene, '!', [0, 0, 0], 5, { color: '#ff4a2e', stroke: '#ffffff' }); crack.visible = false;

  // ---------------- suspension bridge (too costly) ----------------
  const susp = new THREE.Group(); scene.add(susp); susp.visible = false;
  const TWX = 300, TWH = 180;
  const towers = [];
  for (const sx of [-TWX, TWX]) {
    const g = new THREE.Group(); g.position.set(sx, 0, 0); susp.add(g);
    const L = [{ s: [26, 10, 40], p: [0, 0, 0], c: 0xbfbab0 }];
    for (const z of [-15, 15]) { L.push({ s: [7, TWH - BED, 7], p: [0, (TWH + BED) / 2, z], c: 0xb9c2c9 }); for (let y = 10; y < TWH; y += 12) L.push({ s: [7.3, 0.6, 7.3], p: [0, y, z], c: 0x9aa4ac }); }
    for (const y of [40, 100, 160, TWH - 2]) L.push({ s: [5, 5, 30], p: [0, y, 0], c: 0xa9b2ba });
    colorMesh(g, L); towers.push(g);
  }
  const sDeck = colorMesh(susp, [{ s: [XE - XW, 2.4, 30], p: [(XE + XW) / 2, 22, 0], c: 0xd8d4cb }, { s: [XE - XW, 0.06, 28], p: [(XE + XW) / 2, 23.23, 0], c: 0x4a4f55 }]);
  const cableMat = kit.mat(0xe8402f, { unique: true });
  const cablePts = x => { const ax = Math.abs(x); if (ax <= TWX) return 30 + (TWH - 30) * Math.pow(ax / TWX, 2); const u = (ax - TWX) / (Math.abs(x < 0 ? XW : XE) - TWX); return lerp(TWH, 24, u); };
  const sCables = [];
  for (const z of [-15, 15]) for (let x = XW; x < XE; x += 25) sCables.push({ m: kit.rod(susp, [x, cablePts(x), z], [x + 25, cablePts(x + 25), z], 0.9, 0, { material: cableMat }), x });
  for (const z of [-15, 15]) for (let x = -TWX + 20; x < TWX; x += 20) sCables.push({ m: kit.rod(susp, [x, 23, z], [x, cablePts(x), z], 0.25, 0, { material: cableMat }), x });

  // ---------------- the floating bridge ----------------
  const vm = vcMat();
  const pGeo = colorGeo(pontoonList(PL, PW, PH, TOPF));
  const sGeo = colorGeo(pontoonList(SPL, SPW, PH, TOPF, { c: 0xc2bfb6 }));
  const cGeo = colorGeo(columnList(PL, DW)), dGeo = colorGeo(deckList(PL, DW));
  const chain = [];
  const mk = (g, geo, p = [0, 0, 0]) => { const m = new THREE.Mesh(geo, vm); m.castShadow = m.receiveShadow = true; m.position.set(...p); g.add(m); return m; };
  for (let i = 0; i < NL; i++) {
    const g = new THREE.Group(); scene.add(g);
    const hull = mk(g, pGeo), sN = mk(g, sGeo, [0, 0, SZ]), sS = mk(g, sGeo, [0, 0, -SZ]);
    const cols = mk(g, cGeo, [0, TOPF, 0]), deck = mk(g, dGeo, [0, DECK, 0]);
    chain.push({ g, hull, sN, sS, cols, deck, x: pcx(i), tA: 1e9 });
  }
  // approaches (fixed spans on piers) from the floating section to each shore
  const approach = new THREE.Group(); scene.add(approach);
  { const L = [];
    const seg = (xa, xb) => { for (let x = xa; x < xb; x += 5) { const ya = deckY(x), yb = deckY(x + 5), a = Math.atan2(yb - ya, 5);
      L.push({ s: [5.3, 1.4, DW], p: [x + 2.5, (ya + yb) / 2 - 0.7, 0], c: 0xd8d4cb, rz: a }, { s: [5.3, 0.08, DW - 1.6], p: [x + 2.5, (ya + yb) / 2 + 0.02, 0], c: 0x4a4f55, rz: a });
      for (const z of [-DW / 2 + 0.4, DW / 2 - 0.4, 0]) L.push({ s: [5.3, 0.9, 0.5], p: [x + 2.5, (ya + yb) / 2 + 0.45, z], c: 0xeeebe4, rz: a }); } };
    seg(XW, X0); seg(-X0, XE);
    for (const [xa, xb] of [[XW + 10, X0 - 5], [-X0 + 10, XE - 5]]) for (let x = xa; x < xb; x += 25) { const y = deckY(x); for (const z of [-11, 11]) L.push({ s: [2.6, y + 8, 2.6], p: [x, (y - 8) / 2 - 1, z], c: 0xcfcac0 }); L.push({ s: [3, 1.6, DW - 4], p: [x, y - 2.2, 0], c: 0xc4bfb4 }); }
    colorMesh(approach, L); }
  // traffic
  const cars = [];
  { const r = rng(17); for (let n = 0; n < 90; n++) { const lane = [-14.5, -10.5, -6.5, -2.5, 2.5, 6.5, 10.5, 14.5][n % 8], dir = lane > 0 ? -1 : 1;
      const c = n % 13 === 5 ? truck(scene, P.cars[n % 7], 0xf4f1ea) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
      if (c.children.length < 3) c.scale.setScalar(0.5);
      cars.push({ c, lane, dir, x0: XW - 60 + r() * (XE - XW + 120), v: 18 + r() * 8 }); } }
  // anchors (fluke pyramids) + cables: north + south per pontoon, plus ends
  const anchors = [];
  const flukeGeo = colorGeo([{ geo: new THREE.ConeGeometry(3.2, 4, 4), p: [0, 1.6, 0], c: 0x4d5258, ry: Math.PI / 4 }, { s: [1, 1.2, 1], p: [0, 4, 0], c: 0x2f3338 }]);
  const anchorCableMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.25 });
  for (let i = 0; i < NL; i++) for (const dx of [-30, 30]) for (const side of [1, -1]) {
    const m = new THREE.Mesh(flukeGeo, vm); m.castShadow = true; scene.add(m);
    const cab = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.32, 0, { material: anchorCableMat });
    anchors.push({ m, cab, i, dx, side, bx: pcx(i) + dx, bz: side > 0 ? 33 : -95, tD: 1e9 });
  }
  for (const end of [0, NL - 1]) { const m = new THREE.Mesh(flukeGeo, vm); scene.add(m); const cab = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.32, 0, { material: anchorCableMat });
    anchors.push({ m, cab, i: end, dx: end ? PL / 2 : -PL / 2, side: 0, bx: pcx(end) + (end ? 160 : -160), bz: 0, tD: 1e9 }); }

  // hero pontoon (S6) bobbing up out of the lake
  const heroP = new THREE.Group(); scene.add(heroP); mk(heroP, pGeo); heroP.visible = false;

  // ---------------- casting basin (dry dock) ----------------
  const BZ = 3000, basin = new THREE.Group(); basin.position.set(0, 0, BZ); scene.add(basin); basin.visible = false;
  const BX0 = -80, BX1 = 80, BW2 = 35, BFL = -12;
  kit.box(basin, [700, 17, 600], 0xb9b39f, [BX0 - 350, -14, 0]);
  kit.box(basin, [BX1 - BX0, 17, 300], 0xb9b39f, [0, -14, BW2 + 150]); kit.box(basin, [BX1 - BX0, 17, 300], 0xb9b39f, [0, -14, -BW2 - 150]);
  kit.box(basin, [BX1 - BX0, 1, BW2 * 2], 0x8d8a82, [0, BFL - 1, 0]);                          // floor
  { const L = []; for (let x = BX0; x <= BX1; x += 8) for (const z of [BW2 + 0.2, -BW2 - 0.2]) L.push({ s: [0.5, 15, 0.3], p: [x, BFL + 7.5, z], c: 0x9d9a90 });
    for (let z = -BW2; z <= BW2; z += 7) L.push({ s: [0.3, 15, 0.5], p: [BX0 - 0.2, BFL + 7.5, z], c: 0x9d9a90 });
    for (let x = BX0; x <= BX1; x += 4) for (const z of [BW2 + 1.5, -BW2 - 1.5]) L.push({ s: [0.15, 1.1, 0.15], p: [x, 3.55, z], c: 0xf2b632 });
    for (const z of [BW2 + 1.5, -BW2 - 1.5]) L.push({ s: [BX1 - BX0, 0.12, 0.12], p: [0, 4.1, z], c: 0xf2b632 });
    colorMesh(basin, L); }
  const gate = kit.box(basin, [4, 15.5, BW2 * 2 + 2], 0x6f757c, [BX1 + 2, BFL, 0]);
  const bWaterMat = new THREE.MeshStandardMaterial({ color: 0x5a9fc0, roughness: 0.35, transparent: true, opacity: 0.88 });
  const bWater = new THREE.Mesh(new THREE.BoxGeometry(BX1 - BX0, 1, BW2 * 2), bWaterMat); basin.add(bWater);
  const bP = [0, 1].map(k => { const g = new THREE.Group(); basin.add(g); mk(g, pGeo); g.position.set(-8, 0, k ? -17 : 17); return g; });
  const bWorkers = kit.crowd(basin, 26, [BX0 + 5, BW2 + 3, BX1 - 5, BW2 + 14], 3, 31);
  const onTop = kit.crowd(bP[0], 10, [-45, -8, 45, 8], TOPF, 12);
  const bTrucks = [truck(basin, 0xf2c14e), truck(basin, 0x4f8fd6)]; bTrucks[0].position.set(-30, 3, BW2 + 30); bTrucks[1].position.set(20, 3, BW2 + 26);
  kit.box(basin, [30, 12, 20], 0xb8bec4, [-120, 3, BW2 + 40]); kit.box(basin, [40, 9, 24], 0xc9c4ba, [-60, 3, -BW2 - 40]);
  // the floated-out pontoon at sea (S8): trucks + people on top for scale
  const scaleP = new THREE.Group(); basin.add(scaleP); mk(scaleP, pGeo);
  const spTr = [truck(scaleP, 0xe86a5c), truck(scaleP, 0x6cc3a0)]; spTr[0].position.set(-20, TOPF, -4); spTr[1].position.set(18, TOPF, 5);
  kit.crowd(scaleP, 14, [-50, -9, 50, 9], TOPF, 44);
  const bTug = tug(basin, 0xe86a5c);

  // ---------------- Ballard locks (5 ft to spare) ----------------
  const LZ = -3000, locks = new THREE.Group(); locks.position.set(0, 0, LZ); scene.add(locks); locks.visible = false;
  const GAP = 24.4 / 2;                                               // 80 ft opening
  { const L = [];
    for (const s of [1, -1]) {
      L.push({ s: [260, 18, 20], p: [0, -5, s * (GAP + 10)], c: 0xc9c4ba }, { s: [260, 18, 400], p: [0, -5.2, s * (GAP + 20 + 200)], c: 0xa6b884 });
      for (let x = -128; x <= 128; x += 6) L.push({ s: [0.35, 13, 0.2], p: [x, -2.5, s * (GAP + 0.05)], c: 0xa9a49a });
      for (let x = -126; x <= 126; x += 14) L.push({ s: [0.9, 1, 0.9], p: [x, 4.5, s * (GAP + 1.4)], c: 0x3f444a });
      for (let x = -128; x <= 128; x += 3) L.push({ s: [0.12, 1.1, 0.12], p: [x, 4.55, s * (GAP + 0.3)], c: 0xf4f1ea });
      L.push({ s: [256, 0.12, 0.12], p: [0, 5.1, s * (GAP + 0.3)], c: 0xf4f1ea });
      for (let x = -120; x <= 120; x += 30) L.push({ s: [0.4, 7, 0.4], p: [x, 7.5, s * (GAP + 6)], c: 0x9aa1a8 }, { s: [1.4, 0.4, 0.8], p: [x, 11, s * (GAP + 5.5)], c: 0xf4e7b0 });
      L.push({ s: [1.2, 4, 18], p: [80, 6, s * (GAP + 9)], c: 0x5b4a3a, ry: s * 0.25 });          // open miter gate leaves
      L.push({ s: [16, 6, 10], p: [40, 7, s * (GAP + 26)], c: 0xd9b48f });
    }
    colorMesh(locks, L); }
  kit.crowd(locks, 24, [-40, GAP + 3, 60, GAP + 9], 4, 61); kit.crowd(locks, 18, [-40, -GAP - 9, 60, -GAP - 3], 4, 62);
  const lockP = new THREE.Group(); locks.add(lockP); mk(lockP, pGeo);
  const lockTug = tug(locks, 0x4f8fd6);
  const towLine = kit.rod(locks, [0, 0, 0], [1, 0, 0], 0.15, 0x333333);

  // ---------------- old floating bridge (1990) ----------------
  const OX = 3200, old = new THREE.Group(); old.position.set(OX, 0, 0); scene.add(old); old.visible = false;
  const oGeo = colorGeo([...pontoonList(88, 18, 7, 2, { c: 0xa8a59c, stripe: 0x94918a, stain: 0x6b7570 }), { s: [88, 0.8, 18], p: [0, 2.4, 0], c: 0x8e8a84 }, { s: [88, 0.06, 16], p: [0, 2.83, 0], c: 0x55595f },
    { s: [88, 0.9, 0.4], p: [0, 3.2, 8.6], c: 0xd6d1c6 }, { s: [88, 0.9, 0.4], p: [0, 3.2, -8.6], c: 0xd6d1c6 }]);
  const oldP = [-1, 0, 1].map(k => { const g = new THREE.Group(); old.add(g); g.position.x = k * 88; mk(g, oGeo); return g; });
  const oldTug = tug(old, 0xf2b632); const oldCrew = kit.crowd(oldTug, 4, [-3, -1.2, 1, 1.2], 1.6, 71);
  const bubIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0xeaf6fb), 90); old.add(bubIM); bubIM.frustumCulled = false;

  // ---------------- cutaway pontoon: watertight cells + leak alarms ----------------
  const CX = -3200, cells = new THREE.Group(); cells.position.set(CX, 0, 0); scene.add(cells); cells.visible = false;
  const sensors = [];
  { const B = TOPF - PH, L = [{ s: [PL, 0.6, PW], p: [0, B + 0.3, 0], c: 0xdedad2 }];
    for (const z of [PW / 2 - 0.3, -PW / 2 + 0.3]) L.push({ s: [PL, PH, 0.6], p: [0, B + PH / 2, z], c: 0xcbc8bf });
    for (const x of [PL / 2 - 0.3, -PL / 2 + 0.3]) L.push({ s: [0.6, PH, PW], p: [x, B + PH / 2, 0], c: 0xcbc8bf });
    for (let x = -PL / 2 + 11; x < PL / 2 - 1; x += 11) L.push({ s: [0.4, PH - 0.4, PW - 1], p: [x, B + PH / 2, 0], c: 0xb8b4ab });
    for (const z of [-PW / 6, PW / 6]) L.push({ s: [PL - 1, PH - 0.4, 0.4], p: [0, B + PH / 2, z], c: 0xb8b4ab });
    for (const z of [PW / 2 + 0.02, -PW / 2 - 0.02]) L.push({ s: [PL + 0.1, 0.9, 0.1], p: [0, -0.2, z], c: 0x7f8c86 });
    for (let x = -PL / 2 + 5.5; x < PL / 2; x += 11) for (const z of [-PW / 3, 0, PW / 3]) L.push({ s: [1.6, 0.25, 1.6], p: [x + 3, B + 0.72, z + 2], c: 0x9aa0a6 });
    colorMesh(cells, L);
    for (let x = -PL / 2 + 5.5; x < PL / 2; x += 11) for (const z of [-PW / 3, 0, PW / 3]) {
      const m = kit.box(cells, [1.4, 1.1, 1.4], 0xff3b2e, [x, TOPF - 2.2, z], { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 }); sensors.push({ m, x, z });
      kit.box(cells, [0.25, PH - 2.2, 0.25], 0x30343a, [x, B + 0.6, z]);
    } }

  // ---------------- boats on the lake ----------------
  const sails = [0, 1, 2, 3].map(n => sailboat(scene, [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n], 10 + n * 1.5));
  const navSail = sailboat(scene, 0xffffff, 15);

  // ---------------- wind streaks + spray ----------------
  const windIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), 80); scene.add(windIM); windIM.frustumCulled = false;
  const sprayIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.45, 0), kit.mat(0xf4fbff, { roughness: 0.6 }), 520); scene.add(sprayIM); sprayIM.frustumCulled = false;
  const gusSplash = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.4, 0), kit.mat(0xf4fbff, { roughness: 0.6 }), 70); scene.add(gusSplash); gusSplash.frustumCulled = false;
  const NF = 1700, foamIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 1), kit.mat(0xf7fbfd, { roughness: 0.55 }), NF); scene.add(foamIM); foamIM.frustumCulled = false; foamIM.receiveShadow = true;
  const foam = []; { const r = rng(77); for (let j = 0; j < NF; j++) foam.push({ T: j < 1200 ? 130 : 420, bx: r() * 420, bz: r() * 420, sx: 0.4 + r() * 1.1, sz: 0.15 + r() * 0.45, ry: r() * 3.14, ph: r() * 6.28 }); }
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const GI = 6, GX = pcx(GI) + 4, GZ = 15.5;                         // on the north supplemental pontoon, under the road edge

  // ---------------- HUD overlays (screen-anchored; caption band is NDC -0.16..0.16) ----------------
  const hud = [];
  const H = (spr, t0, t1, sx, sy, frac) => { spr.visible = false; hud.push({ spr, t0, t1, sx, sy, frac }); return spr; };
  const lbl = (text, o = {}) => kit.label(scene, text, [0, 0, 0], 1, o);
  const bub = text => kit.bubble(scene, text, [0, 0, 0], 1);
  const tOr = (x, d) => (x == null ? d : x);
  const w200 = tOr(at(/^200/, T0(3)), T0(3) + 0.8), w360 = tOr(at(/^360/, T0(8)), T0(8) + 1), w11 = tOr(at(/^11/, T0(8)), T0(8) + 2.6), w5 = tOr(at(/^(5|five)/i, T0(9)), T0(9) + 2.6);
  const w21 = tOr(at(/^21/, T0(10)), T0(10)), w77 = tOr(at(/^77/, T0(10)), T0(10) + 4), w58 = tOr(at(/^58/, T0(13)), T0(13)), w3in = tOr(at(/^(3|three)/i, T0(13) + 1), T0(13) + 2.8);
  const w20 = tOr(at(/^20$/, T0(15)), T0(15) + 0.8), wBoat = tOr(at(/^boats/i, T0(15)), T0(15) + 4.5), w1990 = tOr(at(/^1990/, T0(17)), T0(17) + 3.2), wHurt = tOr(at(/^hurt/i, T0(17)), T1(17) - 0.5);
  const wAlarm = tOr(at(/^leak/i, T0(18)), T0(18) + 2.6), w2016 = tOr(at(/^2016/, T0(19)), T0(19) + 1.6), wMile = tOr(at(/^almost/i, T0(19)), T0(19) + 2.4), wLong = tOr(at(/^longest/i, T0(19)), T0(19) + 4.6);
  const wFort = tOr(at(/^fortune/i, T0(4)), T0(4) + 3), wGus = T0(16);
  H(lbl('200 FT OF MUD', { color: '#ffd8a8' }), w200, T1(3) + 0.1, 0, 0.74, 0.07);
  H(lbl('$$$$$$', { color: '#ffd23f' }), wFort - 0.25, T1(4) + 0.1, 0, 0.72, 0.1);
  H(lbl('DRY DOCK'), T0(7) + 0.3, T1(7), 0, 0.76, 0.065);
  H(lbl('360 FT'), w360, T1(8) + 0.1, 0, 0.78, 0.07);
  H(lbl('11,000 TONS'), w11, T1(8) + 0.1, 0, 0.5, 0.07);
  H(lbl('5 FT TO SPARE', { color: '#ffd23f' }), w5 - 0.1, T1(9) + 0.1, 0, 0.74, 0.07);
  const cnt = H(liveLabel(scene, [0, 0, 0], 1, { maxChars: 12 }), w21, T1(10) + 0.1, 0, 0.76, 0.07);
  H(lbl('DRIFTING!', { color: '#ff8a5c' }), T0(11) + 0.4, T1(11) + 0.1, 0, 0.74, 0.07);
  H(lbl('58 ANCHORS'), w58, T1(13) + 0.1, 0, 0.78, 0.07);
  H(lbl('3 IN STEEL CABLES', { color: '#ffd8a8' }), w3in, T1(13) + 0.1, 0, 0.5, 0.055);
  H(lbl('+20 FT'), w20, wBoat - 0.2, 0, 0.74, 0.07);
  H(lbl('BOATS SAIL UNDER'), wBoat, T1(15) + 0.1, 0, 0.74, 0.06);
  const gusBub = H(bub('Seriously?!'), T0(16) + 2.55, T1(16) + 0.1, -0.25, 0.22, 0.1);
  H(lbl('1990', { color: '#ffd8a8' }), w1990, T1(17) + 0.1, 0, 0.76, 0.08);
  H(lbl('NO ONE HURT'), wHurt - 0.15, T1(17) + 0.1, 0, -0.66, 0.06);
  H(lbl('WATERTIGHT CELLS'), T0(18) + 0.5, T1(18) + 0.1, 0, 0.76, 0.06);
  H(lbl('LEAK ALARMS', { color: '#ff6b5c' }), wAlarm, T1(18) + 0.1, 0, -0.66, 0.065);
  H(lbl('2016'), w2016, wMile - 0.05, 0, 0.78, 0.08);
  H(lbl('≈ 1.5 MILES'), wMile, T1(19) + 0.1, 0, 0.78, 0.07);
  H(lbl('LONGEST FLOATING BRIDGE', { color: '#ffd23f' }), wLong, T1(19) + 0.1, 0, 0.5, 0.05);
  H(lbl('EVERGREEN POINT'), T0(20) + 0.6, T1(20) + 0.2, 0, 0.8, 0.075);
  H(lbl('FLOATING BRIDGE'), T0(20) + 0.9, T1(20) + 0.2, 0, 0.52, 0.075);
  H(lbl('Seattle · 2016', { weight: 700 }), T0(20) + 1.4, T1(20) + 0.2, 0, -0.64, 0.055);
  H(bub('Next?'), T0(21) + 0.5, 1e9, 0.05, 0.24, 0.1);
  H(bub('Now what?'), 1.7, T1(0), 0.05, 0.22, 0.09);

  // ---------------- schedules ----------------
  const joinT = i => T0(10) + 0.35 + i * (D(10) - 1.2) / NL;            // pontoon i locks into place
  chain.forEach((p, i) => (p.tA = joinT(i)));
  const nearA = anchors.filter(a => a.side !== 0 && Math.abs(a.bx) < 260).sort((a, b) => a.bx - b.bx);
  nearA.forEach((a, k) => (a.tD = T0(13) + 0.1 + k * (D(13) * 0.55) / nearA.length));
  anchors.forEach(a => { if (a.tD > 1e8) a.tD = T0(13) + 0.3; });
  const LIFT = T0(15) + 0.15;

  // ---------------- timeline ----------------
  const fogDay = new THREE.Color(P.skyHorizon), fogStorm = new THREE.Color(0x9aa7b0);
  let golden = 0;
  const pt = new THREE.Vector3();
  on(t => {
    golden = prog(t, T0(20) - 0.25, 1.5);
    setGolden(golden);
    storm = Math.max(prog(t, T0(15) + 0.6, 1.0) * (1 - prog(t, T0(18), 0.3)), 0);
    waveA = t < T0(1) ? 1.0 : 0.75 + 1.9 * storm;
    if (t >= T0(11) && t < T0(12)) waveA = 1.2;
    if (t >= T0(17) && t < T0(18)) waveA = 1.0;
    if (golden === 0) scene.fog.color.copy(fogDay).lerp(fogStorm, storm);
    scene.fog.near = lerp(260, 120, storm) + 200 * golden; scene.fog.far = lerp(900, 520, storm) + 700 * golden;
    hemi.intensity = (1.5 - 0.5 * golden) * (1 - 0.3 * storm);
    sun.intensity = 2.6 * (1 - 0.55 * storm);
    seaMat.color.copy(seaCalm).lerp(seaStorm, storm).lerp(seaGold, golden * 0.6); farMat.color.copy(seaMat.color);

    // which set is on stage
    const inBasin = t >= T0(7) && t < T0(9), inLocks = t >= T0(9) && t < T0(10), inOld = t >= T0(17) && t < T0(18), inCells = t >= T0(18) && t < T0(19);
    basin.visible = inBasin; locks.visible = inLocks; old.visible = inOld; cells.visible = inCells;
    setHole();
    if (inBasin) setHole(BX0, BX1 + 4, BZ - BW2, BZ + BW2);
    if (inCells) setHole(CX - PL / 2, CX + PL / 2, -PW / 2, PW / 2);
    const xr3 = t >= T0(3) && t < T0(4), xr13 = t >= T0(12) && t < T0(14);
    xray.visible = xr3 || xr13;
    if (xr3) { xrayAt(7); xray.position.x = 0; }
    if (xr13) { xrayAt(37); xray.position.x = 0; }
    xWaterMat.opacity = 0.3 * (xr3 ? prog(t, T0(3), 0.35) : 1);

    // S0 hook: queue at the road end, boats
    const hook = t < T0(1);
    queue.forEach((c, n) => { c.visible = t < T0(4); c.position.y = 2.5 + (hook ? Math.abs(Math.sin(t * 8 + n)) * 0.08 : 0); });
    barrier.visible = t < T0(15);
    sails.forEach((b, n) => {
      b.visible = t < T0(7) || (t >= T0(10) && t < T0(15)) || t >= T0(19);
      const z = [12, 44, 34, 75][n], x = (n % 2 ? -1 : 1) * 7 * t + [-640, -600, -650, -690][n] + (t > T0(10) ? 400 : 0);
      b.position.set(x, waveY(x, z, t) * 0.6, z); b.rotation.set(Math.sin(t * 2 + n) * 0.08, n % 2 ? Math.PI : 0, Math.sin(t * 1.6 + n) * 0.06);
    });

    // S1-S3 naive pier bridge
    naive.visible = t >= T0(1) && t < T0(4);
    if (naive.visible) {
      const sinkK = prog(t, T0(3) + 0.5, D(3) - 0.4, ease.in);
      piers.forEach((p, k) => {
        const rise = prog(t, T0(1) + 0.1 + Math.abs(p.x + 300) / 900 * 1.2, 0.6, ease.out);
        const shud = t >= T0(2) && t < T0(3) ? Math.sin(t * 50 + k) * 0.25 : 0;
        p.d = -(1 - rise) * (NDY - BED + 4) - sinkK * p.sink;
        p.g.position.set(p.x + shud, p.d, 0); p.g.rotation.z = sinkK * p.tilt;
      });
      segs.forEach((m, k) => {
        const a = piers[k], b = piers[k + 1], ya = NDY + a.d, yb = NDY + b.d;
        const on_ = prog(t, T0(1) + 0.9 + k * 0.05, 0.25, ease.out);
        m.visible = on_ > 0.01 && a.d > -10 - 30 * sinkK && b.d > -10 - 30 * sinkK;
        m.position.set((a.x + b.x) / 2, (ya + yb) / 2 + (1 - on_) * 12, 0); m.rotation.z = Math.atan2(yb - ya, 50);
      });
      const pk = piers[13]; crack.position.set(pk.x, NDY + pk.d + 7, 0); vis(crack, t, T0(3) + 1.4, T0(4)); if (crack.visible) kit.popScale(crack, prog(t, T0(3) + 1.4, 0.4, ease.back));
    } else crack.visible = false;

    // S4-S5 suspension
    susp.visible = t >= T0(4) && t < T0(6);
    if (susp.visible) {
      const rise = prog(t, T0(4) + 0.1, 1.5, ease.out), down = prog(t, T0(5), D(5) + 0.1, ease.in);
      towers.forEach((g, n) => { g.position.y = -(1 - prog(t, T0(4) + 0.1 + n * 0.35, 1.4, ease.out)) * (TWH - BED); });
      sDeck.visible = true;
      sCables.forEach(c => kit.growRod(c.m, prog(t, T0(4) + 1.3 + (c.x - XW) / (XE - XW) * 1.2, 0.35)));
      susp.position.y = -down * 230;
    }

    // S6 hero pontoon bobs up
    heroP.visible = t >= T0(5) + 0.4 && t < T0(7);
    if (heroP.visible) { const k = prog(t, T0(6) - 0.15, 1.1, ease.back); heroP.position.set(0, lerp(-16, 0, k) + waveY(0, 0, t) * 0.12, 0); heroP.rotation.set(Math.sin(t * 2.3) * 0.02 * k, 0.2, Math.sin(t * 1.7) * 0.015); }

    // floating chain
    const chainOn = t >= T0(10);
    const bow = prog(t, T0(11) + 0.1, D(11), ease.inOut) * (1 - prog(t, T0(13) + D(13) * 0.4, D(13) * 0.5, ease.inOut));
    const lift = prog(t, LIFT, 1.5, ease.inOut);
    chain.forEach((p, i) => {
      p.g.visible = chainOn && t >= p.tA - 0.7;
      if (!p.g.visible) return;
      const k = prog(t, p.tA - 0.7, 0.7, ease.out);
      const u = (p.x - X0) / (-2 * X0), bz = bow * 13 * Math.sin(Math.PI * u), slope = bow * 13 * Math.PI * Math.cos(Math.PI * u) / (-2 * X0);
      p.g.position.set(p.x + (1 - k) * 150, waveY(p.x, 0, t) * 0.05, bz);
      p.g.rotation.y = -Math.atan(slope);
      const sk = prog(t, p.tA + 0.15, 0.4, ease.back);
      p.sN.visible = p.sS.visible = sk > 0.01; p.sN.position.y = p.sS.position.y = -(1 - Math.min(1, sk)) * 12;
      p.cols.visible = t >= LIFT; p.cols.scale.y = Math.max(0.01, (DECK - 1.2 - TOPF) * lift);
      p.deck.visible = t >= LIFT; p.deck.position.y = TOPF + 1.2 + (DECK - TOPF - 1.2) * lift - (1 - prog(t, LIFT - 0.05, 0.3)) * 3;
    });
    approach.visible = t >= LIFT + 0.5 && !inOld && !inCells;
    approach.position.y = -(1 - prog(t, LIFT + 0.5, 1.2, ease.out)) * 40;
    const carsOn = t >= LIFT + 1.2 && !inOld && !inCells;
    cars.forEach(c => {
      c.c.visible = carsOn;
      if (!carsOn) return;
      const span = XE - XW + 240; let x = XW - 120 + (((c.x0 - XW + 120) + c.dir * c.v * t) % span + span) % span;
      c.c.position.set(x, deckY(x) + 0.08, c.lane); c.c.rotation.set(0, c.dir > 0 ? 0 : Math.PI, 0);
      const dy = deckY(x + 2) - deckY(x - 2); c.c.rotation.z = c.dir * Math.atan2(dy, 4);
    });

    // anchors
    anchors.forEach(a => {
      const p = chain[a.i], on_ = chainOn && t >= a.tD - 0.6 && t >= T0(12);
      a.m.visible = a.cab.visible = on_;
      if (!on_) return;
      const k = prog(t, a.tD - 0.6, 0.6, ease.in);
      const ay = lerp(-8, BED - 1.2, k);
      a.m.position.set(a.bx, ay, lerp(a.side > 0 ? 14 : a.side < 0 ? -14 : 0, a.bz, k));
      pt.set(p.g.position.x - p.x + a.bx - (a.side ? 0 : 0), -TOPF - 3, p.g.position.z + (a.side > 0 ? PW / 2 : a.side < 0 ? -PW / 2 : 0));
      if (!a.side) pt.x = p.g.position.x + a.dx;
      const B = a.m.position.clone().setY(ay + 4), A = pt, d = B.clone().sub(A);
      a.cab.position.copy(A); a.cab.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); a.cab.scale.y = Math.max(0.01, d.length());
    });
    anchorCableMat.emissiveIntensity = 0.25 + 1.2 * Math.max(0, Math.sin(clamp((t - (T0(13) + D(13) * 0.6)) / 0.7) * Math.PI));

    // S7 basin: flood, gate drops, pontoon floats out; S8 the floated pontoon at sea
    if (inBasin) {
      const wl = lerp(BFL, 0, prog(t, T0(7) + 0.1, 2.0, ease.inOut));
      bWater.scale.y = Math.max(0.01, wl - BFL); bWater.position.y = (wl + BFL) / 2;
      gate.position.y = BFL - 16 * prog(t, T0(7) + 1.7, 0.9, ease.inOut);
      const out = prog(t, T0(7) + 2.4, D(7) - 2.2, ease.in);
      bP.forEach((g, k) => {
        const floatY = Math.max(BFL + PH - TOPF, wl); g.position.y = floatY + (wl > BFL + PH - TOPF ? waveY(g.position.x, BZ + g.position.z, t, 0.15) : 0);
        g.position.x = -8 + (k ? 0 : out * 150); });
      onTop.forEach((p, n) => (p.position.x = -45 + ((n * 9 + t * 1.5) % 90)));
      bWorkers.forEach((p, n) => (p.position.x = BX0 + 5 + ((n * 6.1 + t * (n % 2 ? 2 : -2)) % 150 + 150) % 150));
      scaleP.visible = t >= T0(8); bP[0].visible = t < T0(8);
      if (scaleP.visible) { const x = 150 + (t - T0(8)) * 4; scaleP.position.set(x, waveY(x, BZ + 17, t) * 0.08, 17); scaleP.rotation.z = Math.sin(t * 1.3) * 0.006; }
      bTug.position.set((t >= T0(8) ? 150 + (t - T0(8)) * 4 : -8 + out * 150) + 85, waveY(0, 0, t) * 0.3 - 0.3, 17); bTug.visible = t >= T0(7) + 2.2;
      spTr.forEach((tr, n) => (tr.position.x = (n ? 18 : -20) + Math.sin(t * 0.8 + n) * 6));
    }
    // S9 locks
    if (inLocks) {
      const u = prog(t, T0(9), D(9) + 0.2, ease.linear), x = lerp(-150, -30, u);
      lockP.position.set(x, waveY(x, LZ, t, 0.08), 0); lockP.rotation.y = Math.sin(t * 1.4) * 0.002;
      lockTug.position.set(x + 80, waveY(x, LZ, t) * 0.3 - 0.3, 0);
      const A = V3(x + PL / 2, TOPF + 0.5, 0), B = V3(x + 74, 1.5, 0), d = B.clone().sub(A);
      towLine.position.copy(A); towLine.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); towLine.scale.y = d.length();
    }
    // S17 old bridge sinks
    if (inOld) {
      const s = prog(t, T0(17) + 0.7, D(17) - 0.6, ease.in);
      oldP.forEach((g, k) => {
        if (k === 1) { g.position.y = -s * 8 + waveY(OX, 0, t) * 0.05; g.rotation.set(s * 0.12, 0, s * 0.24); }
        else { g.position.y = -s * 2.2 + waveY(OX + g.position.x, 0, t) * 0.05; g.rotation.z = (k ? -1 : 1) * s * 0.035 * -1; }
      });
      oldTug.position.set(30 + (t - T0(17)) * 6, waveY(OX, 30, t) * 0.4 - 0.3, 34); oldTug.rotation.y = 0.25;
      for (let j = 0; j < 90; j++) {
        const ph = ((t - T0(17)) * 0.9 + j * 0.137) % 1, on_ = s > 0.05;
        if (!on_) { bubIM.setMatrixAt(j, ZERO); continue; }
        const bx = -40 + ((j * 37) % 80), bz = ((j * 13) % 2 ? 1 : -1) * (6 + (j % 5));
        tmpS.setScalar(0.3 + ph * 0.8); tmpP.set(bx, -2 + ph * 3.2, bz); tmpM.compose(tmpP, tmpQ.identity(), tmpS); bubIM.setMatrixAt(j, tmpM);
      }
      bubIM.instanceMatrix.needsUpdate = true;
    }
    // S18 leak alarms blink in a wave
    if (inCells) sensors.forEach((sn, n) => { const ph = (t - T0(18)) * 2.2 - (sn.x + 55) / 30; sn.m.material.emissiveIntensity = t > T0(18) + 0.8 ? 0.4 + 2.2 * Math.max(0, Math.sin(ph * Math.PI)) : 0.2; });

    // east nav sailboat under the high-rise (S15)
    navSail.visible = t >= T0(15) && t < T0(16);
    { const z = lerp(-70, 60, prog(t, T0(15) + 2.0, D(15) - 1.6, ease.linear)); navSail.position.set(XNAV, waveY(XNAV, z, t) * 0.6, z); navSail.rotation.set(Math.sin(t * 2) * 0.06, -Math.PI / 2, 0); }

    // Gus
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16) - 0.1, 1.3, ease.out), hop = prog(t, T0(16) + 1.3, 0.5, ease.inOut);
      const hit = t > T0(16) + 2.35;
      gus.position.set(GX + lerp(16, 0, k) - (hit ? prog(t, T0(16) + 2.35, 0.3, ease.out) * 1.2 : 0), TOPF + lerp(12, 0, k), GZ + lerp(12, 3, k) - hop * 3);
      gus.rotation.set(hit ? Math.sin(t * 40) * 0.25 * (1 - prog(t, T0(16) + 2.6, 1.2)) : 0, -Math.PI / 2 + 0.5, 0);
      gus.userData.flap(t, k < 0.98 || (hit && t < T0(16) + 3.2));
    } else if (t >= T0(21) - 0.1) {
      gOn = true; const x = 40 - (t - T0(21)) * 28; gus.position.set(x, DECK + 5 + Math.sin(t * 3) * 0.4, 4); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, true);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const cq = (a, b, u) => a.map((v, k) => lerp(v, b[k], u));
  dir
    // S0 hook: skim low over the chop toward the road that dead-ends at the lake
    .follow(0, (t, u) => { const k = ease.cruise(u), x = lerp(-1000, -785, k); return { pos: [x, lerp(4.2, 5.2, k), lerp(-16.5, -15, k)], look: [x + 50, lerp(3.2, 2, k), lerp(-7, 0, k)] }; })
    // S1 piers rise, deck slides across
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), x = lerp(-470, -250, k); return { pos: [x, lerp(4, 7, k), 24], look: [x + 70, 6, 0] }; })
    // S2-S3 close on a pier at the waterline, then pull back into the x-ray
    .follow(T0(2), (t, u) => {
      const tt = t - T0(2), k = ease.cruise(clamp(tt / (T1(3) - T0(2)))), xp = -50;
      if (t < T0(3)) return { pos: [xp + 10 - 3 * k, 1.6, 15], look: [xp, 2, 0] };
      const v = ease.inOut(clamp((t - T0(3)) / D(3)));
      return { pos: cq([xp + 9, 1.8, 18], [xp + 95, -14, 140], v), look: cq([xp, 0, 0], [xp + 40, -52, 0], v) };
    })
    // S4 suspension towers rise
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-235, -200, k), lerp(2.5, 6, k), lerp(62, 80, k)], look: [lerp(-300, -260, k), lerp(35, 85, k), lerp(0, -5, k)] }; })
    // S5-S6 dive to the water, a pontoon bobs up
    .follow(T0(5), (t, u) => { const k = 0.55 * ease.out(u) + 0.45 * u; return { pos: cq([-70, 22, 120], [15, 2.4, 21], k), look: cq([260, 50, 0], [-4, 1, 0], k) }; })
    // S7 dry dock floods
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), x = lerp(BX0 + 2, BX1 - 22, k); return { pos: [x, lerp(4.6, 4, k), BZ], look: [x + 40, lerp(-4, 0.5, k), BZ + 2 * k] }; })
    // S8 pontoon at sea, low along its side
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), x = 150 + (t - T0(8)) * 4; return { pos: [x + lerp(-70, 50, k), 1.8, BZ + 17 + 19], look: [x + lerp(-20, 35, k), 2.5, BZ + 17] }; })
    // S9 through the locks
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); const xf = lerp(-150, -30, clamp((t - T0(9)) / (D(9) + 0.2))) + PL / 2; return { pos: [xf + lerp(16, 6, k), lerp(7.5, 6.5, k), LZ + GAP + 3], look: [xf - 45, 1.2, LZ + GAP - 2] }; })
    // S10 pontoons join end to end
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), x = lerp(-660, -380, k); return { pos: [x, lerp(3, 5, k), 34], look: [x + 90, 1, 0] }; })
    // S11 drift in the wind
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), x = lerp(-150, -40, k); return { pos: [x, lerp(3.5, 5, k), -48], look: [x + 90, 0, 10] }; })
    // S12-S13 x-ray: anchors and cables
    .follow(T0(12), (t, u) => { const k = clamp((t - T0(12)) / (T1(13) - T0(12))), x = lerp(-170, 150, k); return { pos: [x, lerp(-6, -24, k), lerp(60, 100, k)], look: [x + 30, lerp(-10, -36, k), 0] }; })
    // S14-S15 low between the pontoons and the waves; road lifts; sailboat under the high-rise
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), x = lerp(180, 560, k); return { pos: [x, lerp(2.5, 5, k), lerp(36, 40, k)], look: [x + 80 + 40 * k, lerp(5, 14, k), lerp(0, 5, k)] }; })
    // S16 Gus under the road edge
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [GX + lerp(7, 3.5, k), lerp(4.2, 3.7, k), GZ + lerp(7, 5.5, k)], look: [GX - 0.5, TOPF + 0.9, GZ + 0.5] }; })
    // S17 old bridge sinks (1990)
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [OX + lerp(-70, 5, k), lerp(11, 8, k), lerp(30, 26, k)], look: [OX + lerp(-15, 20, k), -1.5, 0] }; })
    // S18 cutaway: watertight cells
    .add({ t0: T0(18), orbit: { center: [CX, 0, 0], radius: 30, radius2: 18, height: 30, height2: 20, a0: 1.3, a1: -1.0, lookY: -3 }, push: 0, drift: 0 })
    // S19 fly along the finished bridge
    .follow(T0(19), (t, u) => { const k = ease.cruise(u), x = lerp(-520, -170, k); return { pos: [x, lerp(13, 11, k), 26], look: [x + 70, 7, -2] }; })
    // S20-S21 golden-hour reveal, then follow Gus over the road
    .follow(T0(20), (t, u) => {
      if (t < T0(21)) { const k = ease.cruise(clamp((t - T0(20)) / D(20))); return { pos: [lerp(220, 40, k), lerp(11, 24, k), lerp(28, 70, k)], look: [lerp(100, -150, k), lerp(7, 10, k), 0] }; }
      const x = 40 - (t - T0(21)) * 28; return { pos: [x + 9, DECK + 7.5, 9], look: [x - 8, DECK + 4, 2] };
    })
    .add({ t0: timing.duration + 0.05, from: { pos: [0, 50, 0], look: [0, 0, 0] }, to: { pos: [0, 50, 0], look: [0, 0, 0] } });

  dir.punch([T0(2), T0(5), w200, w360, w11, w5, w77, T0(12), w58, w20, T0(16) + 2.4, w1990, w2016, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // per-frame things that follow the camera
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      if (h.spr === cnt) { const n = Math.round(lerp(21, 77, prog(t, w77 - 1.2, 1.2, ease.out))); cnt.userData.set(t < w77 - 1.2 ? '21 GIANTS' : `${n} PONTOONS`); }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back));
    });
    cam.getWorldDirection(fwd);
    const fx = cam.position.x + fwd.x * 110, fz = cam.position.z + fwd.z * 110;
    updateSea(t, (cam.position.x + fx) / 2, (cam.position.z + fz) / 2);
    const lx = cam.position.x + fwd.x * 50, lz = cam.position.z + fwd.z * 50;
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * golden, 200 - 140 * golden, lz + 140);
    // foam flecks on the chop, world-fixed around a point ahead of the camera
    { const ax = cam.position.x + fwd.x * 45, az = cam.position.z + fwd.z * 45, h0 = holePlanes[0].constant, h1 = -holePlanes[1].constant, h2 = holePlanes[2].constant, h3 = -holePlanes[3].constant;
      const mainLake = Math.abs(cam.position.x) < 1600 && Math.abs(cam.position.z) < 1600, inSet = basin.visible || locks.visible;
      const fk = 1 + storm * 0.6;
      for (let j = 0; j < NF; j++) {
        const f = foam[j], T = f.T, x = ax - T / 2 + (((f.bx - (ax - T / 2)) % T) + T) % T, z = az - T / 2 + (((f.bz - (az - T / 2)) % T) + T) % T;
        const hidden = (x > h0 && x < h1 && z > h2 && z < h3) || (mainLake && (x < XW + 4 || x > XE - 4)) || (inSet && j % 2) || (mainLake && t >= T0(10) && Math.abs(z) < SZ + SPW / 2 + 1 && Math.abs(x) < -X0 + 2);
        if (hidden) { foamIM.setMatrixAt(j, ZERO); continue; }
        const y = waveY(x, z, t) + 0.06, pul = 0.75 + 0.25 * Math.sin(t * 2 + f.ph);
        tmpQ.setFromEuler(tmpE.set(0, f.ry + t * 0.1, 0)); tmpP.set(x, y, z); tmpS.set(f.sx * pul * fk, 1, f.sz * pul * fk); tmpM.compose(tmpP, tmpQ, tmpS); foamIM.setMatrixAt(j, tmpM);
      }
      foamIM.instanceMatrix.needsUpdate = true; }
    // wind streaks (S11)
    const wOn = t >= T0(11) && t < T0(12);
    for (let j = 0; j < 80; j++) {
      if (!wOn) { windIM.setMatrixAt(j, ZERO); continue; }
      const ph = ((t * 1.3 + j * 0.173) % 1), r1 = (j * 0.618) % 1, r2 = (j * 0.381) % 1;
      tmpP.set(cam.position.x + lerp(-40, 80, r1) + fwd.x * 30, 1 + r2 * 14, cam.position.z - 40 + ph * 140); tmpS.set(6 + r2 * 8, 1, 1);
      tmpQ.setFromEuler(tmpE.set(0, Math.PI / 2, 0)); tmpM.compose(tmpP, tmpQ, tmpS); windIM.setMatrixAt(j, tmpM);
    }
    windIM.instanceMatrix.needsUpdate = true;
    // storm spray off the outer pontoon edges near the camera
    const sOn = storm > 0.2 && t < T0(17);
    const base = Math.round(cam.position.x / 10) * 10;
    for (let j = 0; j < 520; j++) {
      if (!sOn) { sprayIM.setMatrixAt(j, ZERO); continue; }
      const e = Math.floor(j / 8), ex = base - 120 + e * 4, side = e % 2 ? 1 : -1;
      const ph = ((t * 0.9 + ((e * 0.618) % 1) + (j % 8) * 0.021) % 1), vy = 9 + (j % 5) * 1.6, vz = -side * (2 + (j % 3)), vx = ((j % 7) - 3) * 0.6;
      const tt = ph * 1.6, y = TOPF - 1.5 + vy * tt - 9.8 * tt * tt;
      if (y < -1) { sprayIM.setMatrixAt(j, ZERO); continue; }
      tmpP.set(ex + vx * tt, y, side * (SZ + SPW / 2 + 0.5) + vz * tt); tmpS.setScalar(storm * (1 - ph * 0.5) * (0.8 + (j % 4) * 0.3)); tmpM.compose(tmpP, tmpQ.identity(), tmpS); sprayIM.setMatrixAt(j, tmpM);
    }
    sprayIM.instanceMatrix.needsUpdate = true;
    // Gus' personal wave
    const gt = t - (T0(16) + 2.0);
    for (let j = 0; j < 70; j++) {
      if (gt < 0 || gt > 1.6 || t >= T0(17)) { gusSplash.setMatrixAt(j, ZERO); continue; }
      const a = j * 2.39996, vx = Math.cos(a) * 2.5, vy = 7 + (j % 6) * 1.1, vz = -(8 + (j % 4) * 1.5);
      const y = TOPF + vy * gt - 9.8 * gt * gt;
      if (y < TOPF - 0.5) { gusSplash.setMatrixAt(j, ZERO); continue; }
      tmpP.set(GX + vx * gt + ((j * 7) % 5 - 2), y, GZ + 13 + vz * gt); tmpS.setScalar(0.8 + (j % 3) * 0.35); tmpM.compose(tmpP, tmpQ.identity(), tmpS); gusSplash.setMatrixAt(j, tmpM);
    }
    gusSplash.instanceMatrix.needsUpdate = true;
  });

  scene.traverse(o => { if (o.isInstancedMesh) o.frustumCulled = false; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing checks (close shots must see their subject)
  scene.updateMatrixWorld(true);
  { const occ = []; chain.forEach(p => { p.g.position.set(p.x, 0, 0); p.cols.scale.y = DECK - 1.2 - TOPF; p.g.updateMatrixWorld(true); p.g.traverse(o => o.isMesh && occ.push(o)); });
    [['S16 gus', [GX + 7, 4.2, GZ + 7], [GX, TOPF + 0.6, GZ + 1]], ['S16 gus end', [GX + 3.5, 3.7, GZ + 5.5], [GX, TOPF + 0.6, GZ]]].forEach(([n, a, b]) => { if (!kit.isClear(occ, a, b, 1)) console.error(`framing: ${n} blocked`); }); }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && t < timing.duration && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  chain.forEach(p => sfx.push({ t: p.tA, type: 'thud' }));
  nearA.forEach((a, k) => k % 2 === 0 && sfx.push({ t: a.tD, type: 'thud' }));
  sfx.push({ t: T0(6) + 0.3, type: 'thud' }, { t: T0(16) + 2.35, type: 'thud' }, { t: T0(13) + D(13) * 0.6, type: 'ding' }, { t: w2016, type: 'ding' }, { t: T0(20) + 0.6, type: 'ding' });

  console.error(`evergreen: ${NL} pontoons, ${anchors.length} anchors, ${cars.length} cars`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
