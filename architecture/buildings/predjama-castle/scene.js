// Predjama Castle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. A limestone cliff 123 m high faces south along z ≈ 5..10.
// A cave mouth (x -24..24, y 34..72) is cut into it; the white Renaissance front stands in the mouth
// (front face z = 2). Above the mouth the rock steps outward (overhang) to the plateau edge at z = 10.
// The secret shaft rises behind the cave (x = 10, z = -15) to a hole on the plateau, 25 m from the edge.
// The Lokva-like stream comes from the south along x ≈ -29, turns east under the drawbridge and sinks at the cliff foot.
// Detached set: the naive square castle out in the meadow at N (S1, S2).
import { withFollow, hudPlace, aimAt, along, polyLen, frustumGeo, soldier, waterTexture, grassTexture, instBoxes, limeTexture, plasterTexture, stoneTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, far: 1200 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- key word times ----------------
  const wStorm = wAt(/storm/i, 0, 2.6), wStarve = wAt(/starve/i, 0, 3.4);
  const wWalls1 = wAt(/walls/i, 1, 2.0), wTowers1 = wAt(/towers/i, 1, 2.6);
  const wSides = wAt(/sides/i, 2, 2.0), wDir = wAt(/direction/i, 2, 3.4);
  const wLook = wAt(/look/i, 3, 1.0), wCliff = wAt(/cliff/i, 3, 1.8), w123 = wAt(/123|hundred/i, 3, 2.4);
  const wCave = wAt(/cave/i, 4, 2.0), wBuild = wAt(/build/i, 4, 3.2);
  const wTwist = wAt(/twist/i, 5, 0.5), wBack = wAt(/back/i, 5, 1.6), wRoof = wAt(/roof/i, 5, 3.2);
  const wOne6 = wAt(/one/i, 6, 1.0), wFront = wAt(/front/i, 6, 2.0), wRock6 = wAt(/rock/i, 6, 3.2);
  const wClimb = wAt(/climb/i, 7, 1.2), wPlat = wAt(/plateau/i, 7, 2.2), wRocks = wAt(/rocks/i, 7, 3.0);
  const wOver = wAt(/overhang/i, 8, 0.8), wSails = wAt(/sails/i, 8, 3.4);
  const wStream = wAt(/stream/i, 9, 0.8), wVan = wAt(/vanish/i, 9, 1.4), wDraw = wAt(/drawbridge/i, 9, 3.4);
  const wLevels = wAt(/levels/i, 10, 2.6), w14 = wAt(/14|fourteen/i, 10, 4.2);
  const wShaft = wAt(/shaft/i, 11, 0.6), wTop = wAt(/top/i, 11, 1.4), w25 = wAt(/25|twenty/i, 11, 2.4), wEdge = wAt(/edge/i, 11, 3.6);
  const wLadders = wAt(/ladders/i, 12, 1.0), wSupplies = wAt(/supplies/i, 12, 1.6), wArmy = wAt(/army/i, 12, 2.8);
  const wLegend = wAt(/legend/i, 13, 0.3), wSiege = wAt(/siege/i, 13, 2.4), wCherries = wAt(/cherries/i, 13, 3.4);
  const wHide = wAt(/hide/i, 14, 1.0), wSlips = wAt(/slips/i, 14, 2.6), wNever = wAt(/never/i, 14, 3.8);
  const w1274 = wAt(/1274|twelve/i, 15, 1.0), w1570 = wAt(/1570|fifteen/i, 15, 3.4);
  const wOlder = wAt(/older/i, 16, 1.4), wAbove = wAt(/above/i, 16, 3.2);

  // ---------------- materials ----------------
  const limeBase = limeTexture();
  const rockMats = [];
  const texCache = new Map();
  const rockMat = (rx, ry, tint = 0xffffff) => {
    const key = `${Math.max(1, Math.round(rx))}x${Math.max(1, Math.round(ry))}:${tint}`;
    if (!texCache.has(key)) { const t = limeBase.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry))); const m = new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.95 }); texCache.set(key, m); rockMats.push(m); }
    return texCache.get(key);
  };
  const plaster = new THREE.MeshStandardMaterial({ map: plasterTexture(), color: 0xffffff, roughness: 0.9 });
  const stoneBase = stoneTexture();
  const greyStone = new THREE.MeshStandardMaterial({ map: stoneBase, color: 0xb8b4aa, roughness: 0.95 });
  const dark = kit.mat(0x1d1a18, { roughness: 0.6 });
  const caveDark = kit.mat(0x2c2925, { roughness: 1 });
  const roofMat = kit.mat(0x9a4a32, { roughness: 0.8, flatShading: true });
  const timber = kit.mat(0x5a3d26);
  const grassTex = grassTexture(); grassTex.repeat.set(1 / 7, 1 / 7);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 1 });
  const waterTex = waterTexture(); waterTex.repeat.set(1 / 5, 1 / 5);
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0xd8eef5, roughness: 0.2, metalness: 0.15 });

  const GF0 = [22, 0, 75];
  // ---------------- ground ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), grassMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const TOP = 123, CW = 24, CY0 = 34, CY1 = 72, CB = -14;          // cliff top, cave half-width, cave floor/roof, cave back wall z
  const plateau = new THREE.Mesh(new THREE.PlaneGeometry(700, 600), grassMat); plateau.rotation.x = -Math.PI / 2; plateau.position.set(0, TOP + 0.02, 10 - 300); plateau.receiveShadow = true; scene.add(plateau);

  // ---------------- the cliff ----------------
  const cliff = new THREE.Group(); scene.add(cliff);
  const rb = (x0, x1, y0, y1, z0, z1, tint) => kit.box(cliff, [x1 - x0, y1 - y0, z1 - z0], 0, [(x0 + x1) / 2, y0, (z0 + z1) / 2], { material: rockMat((x1 - x0) / 10, (y1 - y0) / 10, tint) });
  const XE = 300;
  rb(-XE, -CW, 0, CY1, -300, 5); rb(CW, XE, 0, CY1, -300, 5);          // flanks of the cave mouth
  rb(-CW, CW, 0, CY0, -300, 2.2);                                          // ledge under the castle
  rb(-CW, CW, CY0, CY1, -300, CB, 0xbdb6aa);                               // cave back wall
  rb(-XE, XE, CY1, 88, -300, 6); rb(-XE, XE, 88, 105, -300, 8); rb(-XE, XE, 105, TOP, -300, 10);   // overhang steps
  // ragged detail blocks on the face (instanced) + ledge shrubs
  const jag = [], rj = rng(3);
  for (let k = 0; k < 900; k++) {
    const x = (rj() - 0.5) * 2 * 220, y = rj() * TOP;
    if (Math.abs(x) < CW + 1 && y > CY0 - 1 && y < CY1 + 1) continue;
    const zf = y < CY1 ? (Math.abs(x) < CW ? 2.2 : 5) : y < 88 ? 6 : y < 105 ? 8 : 10;
    const s = 1 + rj() * 4.5, v = 150 + rj() * 70 | 0;
    jag.push({ p: [x, y, zf + s * 0.2], s: [s * (1 + rj()), s * (0.5 + rj() * 0.8), s * 0.8], ry: (rj() - 0.5) * 0.6, rz: (rj() - 0.5) * 0.5, c: (v << 16) | ((v - 4) << 8) | (v - 14) });
  }
  const jagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }); rockMats.push(jagMat);
  instBoxes(cliff, jagMat, jag);
  // underside of the overhang (cave roof) slightly darker
  kit.box(cliff, [2 * CW, 0.4, CY1 > 0 ? 6 - CB : 1], 0, [0, CY1 - 0.4, (6 + CB) / 2], { material: rockMat(4, 2, 0x8f8a80) });
  const cliffMeshes = []; cliff.traverse(o => o.isMesh && cliffMeshes.push(o));
  const shrubs = []; { const rs = rng(8); for (let k = 0; k < 90; k++) { const x = (rs() - 0.5) * 400, y = 8 + rs() * 110; if (Math.abs(x) < CW + 4 && y > CY0 - 4 && y < CY1 + 6) continue; const zf = y < CY1 ? 5 : y < 88 ? 6 : y < 105 ? 8 : 10; shrubs.push(kit.tree(scene, [x, y, zf + 1.2], 0.8 + rs() * 0.9)); } }
  // forest on the plateau
  { const rf = rng(12); for (let k = 0; k < 420; k++) { const x = (rf() - 0.5) * 640, z = 6 - rf() * 330; if (Math.abs(x - 10) < 14 && Math.abs(z + 15) < 14) continue; if (x > -45 && x < 10 && z > -22 && z < 9) continue; kit.tree(scene, [x, TOP, z], 2 + rf() * 2.4); } }

  // glow planes for S5 (back wall + roof)
  const glowMat = kit.mat(0xffd24a, { unique: true, transparent: true, opacity: 0, emissive: 0xffb020, emissiveIntensity: 0.9 });
  const glowBack = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW - 1, CY1 - CY0 - 1), glowMat); glowBack.position.set(0, (CY0 + CY1) / 2, CB + 0.15); scene.add(glowBack);
  const glowMat2 = glowMat.clone(); glowMat2.color.set(0x8fd8ff); glowMat2.emissive.set(0x40a8ff);
  const glowRoof = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW - 1, 6 - CB - 1), glowMat2); glowRoof.rotation.x = Math.PI / 2; glowRoof.position.set(0, CY1 - 0.5, (6 + CB) / 2); scene.add(glowRoof);
  // height bar (S3)
  const barMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffa010, emissiveIntensity: 0.8 });
  const bar = kit.box(scene, [1.6, TOP, 1.6], 0, [40, 0, 12], { material: barMat }); bar.castShadow = false;
  const barCaps = [0, TOP].map(y => { const m = kit.box(scene, [7, 1.2, 1.6], 0, [40, y, 12], { material: barMat, center: true }); m.castShadow = false; return m; });

  // ---------------- the castle (Renaissance front, 1570) ----------------
  const castle = new THREE.Group(); scene.add(castle);
  const FZ = 2, BTOP = 66;
  const front = new THREE.Group(); castle.add(front);
  const storeys = [];
  const ST = [[CY0, 41], [41, 48], [48, 55], [55, 62]];
  ST.forEach(([y0, y1], i) => {
    const g = new THREE.Group(); front.add(g);
    const w = i === 0 ? 40 : 38 - i;
    kit.box(g, [w, y1 - y0, FZ - CB], 0, [0, y0, (FZ + CB) / 2], { material: plaster });
    for (let x = -w / 2 + 3; x < w / 2 - 2; x += 4.4) { if (i === 0 && Math.abs(x) < 3) continue; kit.box(g, [1.6, 2.6, 0.2], 0, [x, y0 + 2.2, FZ + 0.05], { material: dark }); kit.box(g, [2.1, 0.3, 0.5], 0, [x, y0 + 1.9, FZ + 0.15], { material: greyStone }); }
    storeys.push(g);
  });
  // top storey with battlements + small roofs tucked under the cave roof
  const topG = new THREE.Group(); front.add(topG);
  kit.box(topG, [34, BTOP - 62, FZ - CB], 0, [0, 62, (FZ + CB) / 2], { material: plaster });
  { const ml = []; for (let x = -16.2; x <= 16.3; x += 1.8) ml.push({ p: [x, BTOP + 0.6, FZ - 0.4], s: [1.0, 1.2, 0.8] }); instBoxes(topG, greyStone, ml); }
  for (const x of [-12]) { const r = new THREE.Mesh(frustumGeo(5, 4, 5, 0.1, 3.4), roofMat); r.position.set(x, BTOP, -6); r.castShadow = true; topG.add(r); }
  kit.box(topG, [2.6, 3.6, 0.3], 0, [10, BTOP, CB + 0.15], { material: dark });
  const balcony = kit.box(topG, [12, 0.5, 3], 0, [2, 55, FZ + 1.5], { material: timber });
  // round corner turret on the right and the tall gate tower on the left
  const turret = new THREE.Group(); front.add(turret);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 30, 14), plaster); c.position.set(20, CY0 + 15, FZ - 1); c.castShadow = true; turret.add(c);
    const r = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.5, 14), roofMat); r.position.set(20, CY0 + 32.2, FZ - 1); turret.add(r);
    for (const y of [42, 50, 58]) kit.box(turret, [1.2, 2, 0.2], 0, [20, y, FZ + 2.2], { material: dark }); }
  const gateT = new THREE.Group(); castle.add(gateT);
  kit.box(gateT, [10, 44, 9], 0, [-29, 0, 7.5], { material: plaster });
  kit.box(gateT, [6, 14, 6], 0, [-24, CY0 - 8, 3], { material: plaster });
  { const ml = []; for (let x = -33.4; x <= -24.6; x += 1.75) { ml.push({ p: [x, 44.6, 11.6], s: [1, 1.2, 0.8] }); ml.push({ p: [x, 44.6, 3.4], s: [1, 1.2, 0.8] }); } instBoxes(gateT, greyStone, ml);
    for (const y of [14, 22, 30, 37]) kit.box(gateT, [1.4, 2.2, 0.2], 0, [-29, y, 12.05], { material: dark });
    kit.box(gateT, [4, 5.5, 0.2], 0, [-29, 0, 12.05], { material: dark }); }
  const drawG = new THREE.Group(); drawG.position.set(-29, 0.9, 12.2); castle.add(drawG);
  kit.box(drawG, [4, 0.4, 9], 0x6b4a30, [0, 0, 4.5], { center: true });
  for (const s of [-1, 1]) { const ch = kit.box(drawG, [0.15, 0.15, 9.5], 0x333333, [s * 1.9, 0.4, 4.6], { center: true }); }
  const castleMeshes = []; castle.traverse(o => o.isMesh && castleMeshes.push(o));
  // build platform for S4 (floor slab sliding in) + workers
  const slab = kit.box(scene, [2 * CW - 1, 0.8, FZ - CB], 0, [0, CY0 - 0.5, (FZ + CB) / 2], { material: greyStone });

  // ---------------- the old Gothic castle (S15) and the ruined upper castle (S16) ----------------
  const gothic = new THREE.Group(); scene.add(gothic);
  kit.box(gothic, [26, 20, 12], 0, [-2, CY0, -6], { material: greyStone });
  for (const x of [-14, 12]) { kit.box(gothic, [5, 30, 5], 0, [x, CY0, -4], { material: greyStone }); const r = new THREE.Mesh(new THREE.ConeGeometry(4, 6, 4), roofMat); r.rotation.y = Math.PI / 4; r.position.set(x, CY0 + 33, -4); gothic.add(r); }
  for (const x of [-8, -2, 4]) kit.box(gothic, [1.2, 3.4, 0.2], 0, [x, CY0 + 10, 0.05], { material: dark });
  const upper = new THREE.Group(); scene.add(upper);
  kit.box(upper, [20, 15, 3], 0, [3, 78, 7.6], { material: caveDark });
  kit.box(upper, [22, 1.4, 4], 0, [3, 76.6, 9], { material: rockMat(2, 1) });
  const ruins = [];
  for (const [x, w, h] of [[-5, 4, 7], [0.5, 5, 10], [6.5, 3.5, 5.5], [11, 3, 8]]) { const m = kit.box(upper, [w, h, 1.2], 0, [x, 78, 10], { material: greyStone }); ruins.push(m); kit.box(m, [0.7, 1.6, 0.2], 0, [0, -h / 2 + h * 0.55, 0.65], { material: dark, center: true }); }

  // ---------------- stream, sink, reeds ----------------
  const STREAM = [[-34, 0, 420], [-24, 0, 300], [-36, 0, 200], [-26, 0, 110], [-31, 0, 50], [-29, 0, 17], [-8, 0, 15], [4, 0, 9]];
  for (let i = 1; i < STREAM.length; i++) {
    const a = STREAM[i - 1], b = STREAM[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6, L + 6), waterMat); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(b[0] - a[0], b[2] - a[2]); m.position.set((a[0] + b[0]) / 2, 0.08 + i * 0.003, (a[2] + b[2]) / 2); m.receiveShadow = true; scene.add(m);
  }
  { const h = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.2, 16), dark); h.scale.set(1.3, 1, 0.8); h.position.set(4, 0.12, 6.5); scene.add(h); kit.box(scene, [10, 5, 1], 0, [4, 0, 3.2], { material: caveDark }); }
  const reedList = [], rr = rng(5);
  for (let k = 0; k < 1500; k++) {
    const f = rr(), q = along(STREAM, f), side = rr() < 0.5 ? 1 : -1, off = 3.4 + rr() * 4;
    const nx = Math.sin(q[3]) * side, nz = -Math.cos(q[3]) * side;
    const x = q[0] + nx * off, z = q[2] + nz * off; if (z < 22 && x > -35 && x < -23) continue; if (Math.abs(z - 26) < 3) continue;
    const h = 1.2 + rr() * 1.6; reedList.push({ p: [x, h / 2, z], s: [0.14, h, 0.14], rx: (rr() - 0.5) * 0.3, rz: (rr() - 0.5) * 0.3, c: [0x6f8f3a, 0x8aa04a, 0x5d7a34][k % 3] });
  }
  for (let k = 0; k < 220; k++) { const q = along(STREAM, rr() * 0.97), s = 0.4 + rr() * 1.1, side = rr() < 0.5 ? 1 : -1; reedList.push({ p: [q[0] + Math.sin(q[3]) * side * (2.6 + rr() * 1.2), s * 0.3, q[2] - Math.cos(q[3]) * side * (2.6 + rr())], s: [s * 1.3, s * 0.8, s], ry: rr() * 3, c: 0x9a978e }); }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), reedList, false);

  // ---------------- valley: trees, road, village, hills, tourists, cars ----------------
  const ROAD = [[170, 0, 26], [-29, 0, 26], [-29, 0, 21.5]];
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 6), kit.mat(0xb9a98a)); m.rotation.x = -Math.PI / 2; m.position.set(70, 0.05, 26); m.receiveShadow = true; scene.add(m); }
  const rT = rng(9);
  for (let k = 0; k < 340; k++) {
    const x = (rT() - 0.5) * 700, z = 14 + rT() * 520;
    if (x > -60 && x < 60 && z < 120) continue;                 // castle front, camp
    if (Math.abs(x + 29) < 14 && z < 440) continue;              // stream corridor
    if (Math.abs(z - 26) < 8 && x > -40) continue;               // road
    if (Math.hypot(x + 120, z - 190) < 45) continue;             // naive castle site
    if (x > 60 && x < 170 && z > 40 && z < 150) continue;        // village
    if (Math.hypot(x - 22, z - 75) < 14) continue;               // final Gus spot
    kit.tree(scene, [x, 0, z], 2.2 + rT() * 2.2);
  }
  // hook-side trees close along the stream bank
  for (let k = 0; k < 50; k++) { const q = along(STREAM, 0.15 + rT() * 0.6), side = k % 2 ? 1 : -1; kit.tree(scene, [q[0] + side * (9 + rT() * 6), 0, q[2] + (rT() - 0.5) * 4], 1.8 + rT() * 1.4); }
  const village = new THREE.Group(); scene.add(village);
  { const rv = rng(4); for (let k = 0; k < 16; k++) { const x = 70 + rv() * 95, z = 45 + rv() * 100, w = 7 + rv() * 4, d = 6 + rv() * 3, h = 5 + rv() * 3; kit.box(village, [w, h, d], 0xf1e6d0, [x, 0, z]); const r = new THREE.Mesh(frustumGeo(w / 2 + 0.4, d / 2 + 0.4, w / 2 + 0.4, 0.05, 3), roofMat); r.position.set(x, h, z); r.castShadow = true; village.add(r); for (const s of [-1, 1]) kit.box(village, [1, 1.3, 0.1], 0, [x + s * w / 4, h * 0.5, z + d / 2 + 0.03], { material: dark }); } }
  // distant hills all round
  { const hm = new THREE.MeshStandardMaterial({ color: 0x6f9a52, roughness: 1, flatShading: true }); const rh = rng(19);
    for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2, d = 650 + rh() * 200, x = Math.sin(a) * d, z = Math.cos(a) * d * 0.9 + 60; const r = 150 + rh() * 120, h = 70 + rh() * 90; const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), hm); m.position.set(x, h / 2 - 4, z); scene.add(m); }
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(200, 150, 10), hm); m.position.set(s * 360, 70, -40); scene.add(m); } }
  { const tl = [], rt = rng(77); for (let k = 0; k < 2600; k++) { const a = rt() * 6.283, r = Math.sqrt(rt()) * 40, x = GF0[0] + Math.cos(a) * r, z = GF0[2] + Math.sin(a) * r; if (Math.hypot(x - GF0[0], z - GF0[2]) < 1.2) continue; if (r < 6 && z > GF0[2] - 1) continue; const fl = rt() < 0.18, h = fl ? 0.25 : 0.2 + rt() * 0.35; tl.push({ p: [x, h / 2, z], s: fl ? [0.22, 0.22, 0.22] : [0.12, h, 0.12], rz: (rt() - 0.5) * 0.5, c: fl ? [0xffffff, 0xf2d43a, 0xd85a8a, 0x9a7ad8][k % 4] : [0x3f6f2a, 0x5f8f3a, 0x7aa84a][k % 3] }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), tl, false); }
  // cows in the meadow
  const cows = []; { const rc = rng(31); for (let k = 0; k < 10; k++) { const g = new THREE.Group(); g.position.set(60 + rc() * 90, 0, 170 + rc() * 80); scene.add(g); kit.box(g, [2.2, 1.2, 1.1], k % 2 ? 0xf3efe4 : 0x6b4a30, [0, 0.8, 0]); kit.box(g, [0.7, 0.7, 0.7], 0x2a2a2a, [1.3, 1.4, 0]); for (const [dx, dz] of [[0.8, 0.4], [0.8, -0.4], [-0.8, 0.4], [-0.8, -0.4]]) kit.box(g, [0.2, 0.8, 0.2], 0x2a2a2a, [dx, 0, dz]); g.rotation.y = rc() * 6; cows.push(g); } }
  const VCOL = [0xb8453a, 0x3f6db0, 0xe0ae2e, 0x7a4f9a, 0x2f7f6f, 0xd07a3a, 0x8a3a5a, 0x4a6a8a];
  const tourists = VCOL.map((c, n) => soldier(kit, scene, [0, 0, 0], c, n * 1.1, { hat: n % 3 === 0 }));
  const cars = [0xc0392b, 0x2e6da4, 0xf2f2f2].map((c, n) => kit.car(scene, [0, 0, 0], c, 0));

  // ---------------- naive square castle (S1, S2) ----------------
  const N = [-120, 0, 190], NH = 18;
  const naive = new THREE.Group(); naive.position.set(...N); scene.add(naive);
  const nWalls = [];
  for (const [w, d, x, z] of [[40, 3, 0, -20], [40, 3, 0, 20], [3, 40, -20, 0], [3, 40, 20, 0]]) { const g = new THREE.Group(); naive.add(g); kit.box(g, [w, 12, d], 0, [x, 0, z], { material: greyStone }); const ml = []; const n = Math.round(Math.max(w, d) / 2.2); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n - 0.5; ml.push({ p: [x + (w > d ? f * w : 0), 12.6, z + (d > w ? f * d : 0)], s: [1.1, 1.2, 1.1] }); } instBoxes(g, greyStone, ml); nWalls.push(g); }
  const nTowers = [];
  for (const [x, z] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) { const g = new THREE.Group(); g.position.set(x, 0, z); naive.add(g); const c = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, NH, 14), greyStone); c.position.y = NH / 2; c.castShadow = true; g.add(c); const r = new THREE.Mesh(new THREE.ConeGeometry(5, 6, 14), roofMat); r.position.y = NH + 3; g.add(r); nTowers.push(g); }
  kit.box(naive, [3.6, 6, 0.4], 0x5a3d26, [0, 0, 21.6]);
  const attackers = []; for (let n = 0; n < 28; n++) { const a = soldier(kit, scene, [0, 0, 0], [0x5a5f6b, 0x6b4a3a, 0x4a5a44][n % 3], n * 0.7, { spear: n % 2 === 0, banner: n % 7 === 3 ? 0x9a3a2a : null }); a.scale.setScalar(2.2); attackers.push(a); }

  // ---------------- siege set: plateau soldiers + boulders (S7, S8), camp (S12, S13) ----------------
  const plat = [0, 1, 2, 3, 4].map(n => { const p = soldier(kit, scene, [0, 0, 0], [0x5a5f6b, 0x6b4a3a][n % 2], n * 1.3, { hat: true, banner: n === 2 ? 0x9a3a2a : null }); p.scale.setScalar(1.8); return p; });
  const boulders = [0, 1, 2, 3, 4].map(n => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + (n % 2) * 0.4, 0), kit.mat(0x8f8a80, { flatShading: true })); m.castShadow = true; scene.add(m); return m; });
  const BX = [-14, -6, 2, 9, 15];
  const camp = new THREE.Group(); scene.add(camp);
  const fires = [];
  { const rc = rng(23); for (let k = 0; k < 22; k++) { const x = -60 + rc() * 120, z = 42 + rc() * 70; if (Math.abs(x + 29) < 9) continue; if (Math.hypot(x - 22, z - 75) < 10) continue; const tm = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.6, 4), kit.mat([0xe8dcc0, 0xc9a36a, 0xd8c8a8][k % 3], { flatShading: true })); tm.position.set(x, 1.8, z); tm.rotation.y = rc() * 2; tm.castShadow = true; camp.add(tm); }
    for (let k = 0; k < 6; k++) { const x = -45 + k * 18 + rc() * 4, z = 55 + rc() * 40; if (Math.abs(x + 29) < 9) continue; const f = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 6), kit.mat(0xff8a20, { unique: true, emissive: 0xff5a00, emissiveIntensity: 1 })); f.position.set(x, 0.8, z); camp.add(f); fires.push(f); kit.box(camp, [2, 0.3, 0.3], 0x4a3420, [x, 0, z]); } }
  const campers = []; for (let n = 0; n < 14; n++) { const p = soldier(kit, scene, [0, 0, 0], [0x5a5f6b, 0x6b4a3a, 0x4a5a44][n % 3], n * 0.9, { spear: n % 3 === 0 }); const rc = rng(60 + n); p.userData.home = [-40 + n * 6 + rc() * 3, 0.02, 44 + (n % 4) * 7 + rc() * 4]; if (Math.abs(p.userData.home[0] + 29) < 6) p.userData.home[0] += 10; campers.push(p); }
  const cherryMat = kit.mat(0xd8253a, { unique: true, roughness: 0.35, emissive: 0x500000, emissiveIntensity: 0.5 });
  const cherries = []; { const rc = rng(41); for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), cherryMat); m.castShadow = true; m.visible = false; scene.add(m); cherries.push({ m, x0: -14 + rc() * 28, y0: 44 + rc() * 14, x1: -30 + rc() * 60, z1: 36 + rc() * 30, d: rc() * 2.2 }); } }

  // ---------------- x-ray caves + shaft (S10–S12) ----------------
  const glowCave = kit.mat(0x7fe0ff, { unique: true, emissive: 0x30b8ff, emissiveIntensity: 1.2 });
  const glowShaft = kit.mat(0xffb040, { unique: true, emissive: 0xff8a10, emissiveIntensity: 1.3 });
  const LEVELS = [
    [[4, 3, 4], [6, 4, -20], [-14, 6, -45], [-30, 8, -80], [-8, 9, -120]],
    [[-16, 22, 0], [-26, 22, -30], [-50, 24, -55], [-44, 26, -95]],
    [[0, CY0 + 2, CB], [12, CY0 + 3, -35], [34, CY0 + 2, -60], [30, CY0 + 4, -100], [55, CY0 + 6, -130]],
    [[3, 82, 6], [8, 84, -20], [-6, 86, -50], [-22, 85, -78]],
  ];
  const caveRods = LEVELS.map(pts => { const rods = []; for (let i = 1; i < pts.length; i++) { const r = kit.rod(scene, pts[i - 1], pts[i], 2.0, 0, { material: glowCave }); r.castShadow = false; r.visible = false; rods.push(r); } return rods; });
  const SX = 10, SZ = -15;
  const shaftRod = kit.rod(scene, [SX, BTOP, SZ], [SX, TOP, SZ], 1.6, 0, { material: glowShaft }); shaftRod.castShadow = false; shaftRod.visible = false;
  const shaftLink = kit.rod(scene, [SX, BTOP, CB], [SX, BTOP, SZ], 1.6, 0, { material: glowShaft }); shaftLink.castShadow = false; shaftLink.visible = false;
  const ladderG = new THREE.Group(); scene.add(ladderG);
  for (let y = BTOP + 1; y < TOP; y += 6) { const g = new THREE.Group(); g.position.set(SX, y, SZ + 1.2); ladderG.add(g); for (const s of [-1, 1]) kit.box(g, [0.25, 5.6, 0.25], 0x8a6234, [s * 0.7, 0, 0]); for (let k = 0.5; k < 5.6; k += 0.8) kit.box(g, [1.4, 0.15, 0.15], 0x8a6234, [0, k, 0]); }
  const sacks = [0, 1, 2, 3].map(() => { const m = kit.box(scene, [1.8, 1.8, 1.8], 0xc9a36a, [0, 0, 0], { center: true }); m.material = kit.mat(0xc9a36a, { unique: true, emissive: 0x402000, emissiveIntensity: 0.4 }); m.castShadow = false; return m; });
  // shaft exit on the plateau (hidden hole with stone rim and bushes)
  const exitG = new THREE.Group(); exitG.position.set(SX, TOP, SZ); scene.add(exitG);
  { const h = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.1, 14), dark); h.position.y = 0.06; exitG.add(h);
    const ml = []; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; ml.push({ p: [Math.cos(a) * 1.8, 0.25, Math.sin(a) * 1.8], s: [0.9, 0.5, 0.6], ry: -a }); } instBoxes(exitG, greyStone, ml); }
  const bush = new THREE.Group(); bush.position.set(SX + 3.6, TOP, SZ + 1.5); scene.add(bush);
  for (const [dx, dy, dz, r] of [[0, 0.7, 0, 0.9], [0.7, 0.6, 0.3, 0.7], [-0.6, 0.55, 0.2, 0.7], [0.1, 1.2, 0.1, 0.6]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), kit.mat(0x4f7f3a, { flatShading: true })); m.position.set(dx, dy, dz); m.castShadow = true; bush.add(m); }
  const edgeRope = kit.box(scene, [0.3, 0.3, 25], 0, [SX, TOP + 0.4, SZ + 12.5], { material: glowShaft, center: true }); edgeRope.castShadow = false;

  // ---------------- guards (S14) ----------------
  const guards = [0, 1].map(n => soldier(kit, scene, [0, 0, 0], [0x3f6db0, 0xb8453a][n], n * 2, { spear: false, hat: true }));

  // ---------------- Gus ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const bGus = kit.bubble(scene, 'Still hiding!', [0, 0, 0], 0.9), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bNext].forEach(b => (b.visible = false));
  const GF = new THREE.Vector3(22, 0.02, 75);
  const TER = BTOP + 0.02;                // terrace level on top of the castle

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  H('STORM?', wStorm - 0.1, T0(1), 1.12, 1.1, 0, RED);
  H('STARVE?', wStarve - 0.1, T0(1), 0.74, 1.1, 0, RED);
  H('4 WALLS', wWalls1 - 0.1, T0(2), 0.74, 1.2);
  H('4 SIDES', wSides - 0.1, T0(3), 1.12, 1.15, 0, RED);
  H('ATTACK FROM ANYWHERE', wDir - 0.4, T0(3), 0.74, 0.8, 0, RED);
  H('123 M', w123, T0(4), 0.74, 1.4, 0, GOLD);
  H('CAVE MOUTH', wCave - 0.1, T0(5), 0.74, 1.1);
  H('BACK WALL', wBack - 0.1, T0(6), 1.12, 1.1, 0, GOLD);
  H('ROOF', wRoof - 0.1, T0(6), 0.74, 1.25, 0, BLUE);
  H('JUST 1 WALL', wFront - 0.1, T0(7), 0.74, 1.15, 0, GOLD);
  H('ROCKS FROM ABOVE', wRocks - 0.3, T0(8), 0.74, 0.9, 0, RED);
  H('OVERHANG', wOver - 0.1, T0(9), 0.74, 1.2, 0, GOLD);
  H('ONE WAY IN', wDraw - 0.2, T0(10), 0.74, 1.15, 0, GOLD);
  H('4 LEVELS', wLevels - 0.1, T0(11), 1.12, 1.1, 0, BLUE);
  H('≈14 KM', w14 - 0.1, T0(11), 0.74, 1.25, 0, BLUE);
  H('SECRET SHAFT', wShaft - 0.1, w25 - 0.2, 1.12, 1.0, 0, GOLD);
  H('25 M FROM EDGE', w25 - 0.2, T0(12), 0.74, 1.0, 0, GOLD);
  H('LADDERS', wLadders - 0.1, T0(13), 1.12, 1.1);
  H('SUPPLIES IN', wSupplies - 0.1, T0(13), 0.74, 1.1, 0, GOLD);
  H('LEGEND', wLegend - 0.1, T0(14), 1.12, 1.15, 0, GOLD);
  H('1274', w1274 - 0.1, T0(16), 1.12, 1.3, 0, BLUE);
  H('1570', w1570 - 0.1, T0(16), 0.74, 1.4, 0, GOLD);
  H('OLDER CASTLE', wOlder - 0.1, T0(17), 0.74, 1.05, 0, GOLD);
  H('PREDJAMA CASTLE', T0(17) + 0.4, T0(18), 1.12, 1.2);
  H('Slovenia', T0(17) + 0.9, T0(18), 0.76, 0.8);

  // ---------------- timeline ----------------
  let curSi = 0, xray = -1;
  const setXray = k => {
    const on_ = k > 0.001;
    if ((xray > 0.001) !== on_ || xray < 0) rockMats.forEach(m => { m.transparent = on_; m.depthWrite = !on_; m.needsUpdate = true; });
    rockMats.forEach(m => (m.opacity = 1 - 0.72 * k)); xray = k;
  };
  const shaftT = { y: 0 };
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    waterTex.offset.set(t * 0.02, -t * 0.16);

    // --- castle presence ---
    const hasCastle = si === 0 || si >= 6;
    castle.visible = hasCastle; gothic.visible = false;
    front.position.z = 0; front.visible = hasCastle;
    storeys.forEach((g, i) => { const k = si === 6 ? popK(t, wOne6 - 0.3 + i * 0.35, 0.45) : 1; g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); g.position.y = (1 - Math.max(0.01, k)) * ST[i][0]; });
    { const k = si === 6 ? popK(t, wRock6 - 0.2, 0.45) : 1; topG.visible = k > 0.01; topG.scale.set(1, Math.max(0.01, k), 1); topG.position.y = (1 - Math.max(0.01, k)) * 62; turret.visible = topG.visible; turret.scale.set(1, Math.max(0.01, k), 1); turret.position.y = (1 - Math.max(0.01, k)) * CY0; }
    gateT.visible = hasCastle && (si !== 6 || t > wRock6);
    if (si === 15) {
      const sw = prog(t, w1570 - 0.4, 0.8, ease.inOut);
      gothic.visible = sw < 0.99; gothic.position.y = -sw * 40; front.position.z = lerp(-18, 0, sw); front.visible = sw > 0.01;
    }
    upper.visible = si >= 16 || si === 0 || si >= 10;
    ruins.forEach((m, i) => { const k = si === 16 ? popK(t, wOlder - 0.2 + i * 0.15, 0.4) : 1; m.scale.set(1, Math.max(0.01, k), 1); });
    slab.visible = si === 4 || si === 5; slab.position.z = si === 4 ? lerp(-40, (FZ + CB) / 2, prog(t, wBuild - 0.3, 0.7, ease.out)) : (FZ + CB) / 2;
    { const dk = si === 9 ? prog(t, wDraw - 0.6, 0.8, ease.out) : si < 9 && si > 0 ? 0 : 1; drawG.rotation.x = lerp(-Math.PI / 2, 0, dk); }
    // glows
    glowMat.opacity = si === 5 && t > wBack - 0.2 ? 0.45 + 0.25 * Math.sin(t * 6) : 0; glowBack.visible = glowMat.opacity > 0;
    glowMat2.opacity = si === 5 && t > wRoof - 0.2 ? 0.45 + 0.25 * Math.sin(t * 6 + 1) : 0; glowRoof.visible = glowMat2.opacity > 0;
    { const k = si === 3 ? prog(t, wCliff - 0.2, Math.max(0.6, w123 - wCliff + 0.2), ease.out) : 0; bar.visible = k > 0.01; bar.scale.y = Math.max(0.01, k); barCaps[0].visible = k > 0.01; barCaps[1].visible = k > 0.98; }

    // --- naive castle (S1-S3) ---
    naive.visible = si >= 1 && si <= 3 && !(si === 3 && t > wLook + 0.3);
    if (naive.visible) {
      const sink = si === 3 ? prog(t, T0(3), Math.max(0.4, wLook - T0(3) + 0.3), ease.in) : 0;
      naive.position.y = -sink * 22;
      nWalls.forEach((g, i) => { const k = si === 1 ? popK(t, T0(1) + 0.05 + i * 0.3, 0.45) : 1; g.scale.set(1, Math.max(0.01, k), 1); g.visible = k > 0.01; });
      nTowers.forEach((g, i) => { const k = si === 1 ? popK(t, wTowers1 - 0.2 + i * 0.15, 0.45) : 1; g.scale.set(1, Math.max(0.01, k), 1); g.visible = k > 0.01; });
    }
    attackers.forEach((p, n) => {
      p.visible = si === 2 || (si === 3 && t < wLook); if (!p.visible) return;
      const side = n % 4, row = Math.floor(n / 4), a = side * Math.PI / 2 + 0.25;
      const k = si === 2 ? prog(t, T0(2) - 0.2 + row * 0.08, Math.max(1, wDir - T0(2)), ease.inOut) : 1;
      const r = lerp(80 + row * 3, 29 + row * 2.6, k), lat = (row % 2 ? 1 : -1) * (2 + row * 1.2);
      p.position.set(N[0] + Math.cos(a) * r - Math.sin(a) * lat, 0.02, N[2] + Math.sin(a) * r + Math.cos(a) * lat);
      p.rotation.y = -(Math.atan2(-Math.sin(a), -Math.cos(a)));
      p.userData.walk(t, k < 1, 8); p.userData.arms[0].rotation.z = k >= 1 ? 2.3 + Math.sin(t * 6 + n) * 0.3 : 0;
    });

    // --- tourists + cars (S0, S17, S18) ---
    const modern = si === 0 || si >= 17;
    tourists.forEach((p, n) => { p.visible = modern; if (!modern) return; const d = (n * 23 + t * 1.3) % 190; const q = along(ROAD, d / polyLen(ROAD)); p.position.set(q[0], 0.06, q[2] + (n % 2 ? 1.2 : -1.2)); p.rotation.y = -q[3]; p.userData.walk(t, true, 7); });
    cars.forEach((c, n) => { c.visible = modern; if (!modern) return; const x = 165 - ((n * 70 + t * 9) % 180); c.position.set(x, 0, 26 + (n % 2 ? 1.4 : -1.4)); c.rotation.y = n % 2 ? 0 : Math.PI; if (n % 2) c.position.x = -10 + ((n * 70 + t * 9) % 180); });
    cows.forEach((g, i) => { g.children[1].position.y = 1.4 + Math.max(0, Math.sin(t * 1.5 + i)) * -0.6; });

    // --- plateau soldiers + boulders (S7, S8) ---
    plat.forEach((p, n) => {
      p.visible = si === 7 || si === 8; if (!p.visible) return;
      const k = si === 7 ? prog(t, T0(7) + 0.2, Math.max(1, wRocks - T0(7) + 0.2), ease.inOut) : 1;
      p.position.set(BX[n], TOP + 0.02, lerp(-26, 5.5, k) - 2.2); p.rotation.y = -Math.PI / 2; p.userData.walk(t, k < 1, 8);
      p.userData.arms.forEach(a => (a.rotation.z = si === 8 ? 2.6 : 1.4));
    });
    boulders.forEach((b, n) => {
      b.visible = si === 7 || si === 8; if (!b.visible) return;
      if (si === 7) { const k = prog(t, T0(7) + 0.2, Math.max(1, wRocks - T0(7) + 0.2), ease.inOut); b.position.set(BX[n], TOP + 1.6, lerp(-26, 5.5, k)); b.rotation.set(0, 0, 0); b.rotation.x = k * 12; }
      else { const t0 = T0(8) + 0.2 + n * 0.45, dt = Math.max(0, t - t0); const y = TOP + 1.6 + 3 * dt - 4.9 * 3.2 * dt * dt; const z = 5.5 + Math.min(dt, 3) * 6; b.position.set(BX[n] + dt * (n - 2) * 0.6, Math.max(1.5, y), y > 1.5 ? z : 5.5 + 6 * Math.sqrt((TOP + 1.6) / (4.9 * 3.2))); b.rotation.x = dt * 5; b.rotation.z = dt * 3; }
    });

    // --- camp (S12, S13) ---
    camp.visible = si === 12 || si === 13;
    fires.forEach((f, i) => f.scale.set(1, 0.8 + 0.4 * Math.abs(Math.sin(t * 9 + i * 1.7)), 1));
    campers.forEach((p, n) => {
      p.visible = si === 12 || si === 13; if (!p.visible) return;
      const [hx, hy, hz] = p.userData.home; const ud = p.userData;
      ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.head.rotation.set(0, 0, 0);
      if (si === 12) { const x = hx + Math.sin(t * 0.6 + n) * 3; p.position.set(x, hy, hz); p.rotation.y = Math.cos(t * 0.6 + n) > 0 ? 0 : Math.PI; ud.walk(t, n % 2 === 0, 6); }
      else { p.position.set(hx, hy, hz); p.rotation.y = Math.PI / 2 + 0.2 * Math.sin(n); ud.walk(t, false); ud.head.rotation.z = 0.5; const up = t > wCherries - 0.4; ud.arms.forEach((a, j) => (a.rotation.z = up ? 2.4 + 0.4 * Math.sin(t * 8 + n + j) : 0)); }
    });
    cherries.forEach(c => {
      const t0 = wSiege - 0.6 + c.d, dt = t - t0;
      c.m.visible = si === 13 && dt > 0 && dt < 1.6; if (!c.m.visible) return;
      const k = dt / 1.6; c.m.position.set(lerp(c.x0, c.x1, k), lerp(c.y0, 0.6, k) + Math.sin(k * Math.PI) * 10, lerp(FZ + 1, c.z1, k));
    });

    // --- x-ray caves (S10-S12) and Gus climb in S14 ---
    let xk = 0;
    if (si === 10) xk = prog(t, T0(10) + 0.1, 0.6);
    else if (si === 11 || si === 12) xk = 1;
    else if (si === 14) xk = t > wSlips - 0.1 && t < wNever + 0.2 ? 1 : 0;
    setXray(xk);
    caveRods.forEach((rods, L) => rods.forEach((r, i) => { const a = wLevels - 1.3 + L * 0.42 + i * 0.12; const k = si === 10 ? clamp((t - a) / 0.25) : si === 11 || si === 12 ? 1 : 0; kit.growRod(r, k); }));
    { const k = si === 11 ? prog(t, wShaft - 0.2, Math.max(0.6, wTop - wShaft + 0.3), ease.out) : si === 12 || (si === 14 && xk > 0) ? 1 : 0; kit.growRod(shaftRod, k); kit.growRod(shaftLink, k > 0 ? 1 : 0); }
    edgeRope.visible = si === 11 && t > w25 - 0.3;
    ladderG.visible = si === 12 || (si === 14 && xk > 0);
    ladderG.children.forEach((g, i) => { const k = si === 12 ? popK(t, wLadders - 0.5 + (ladderG.children.length - 1 - i) * 0.1, 0.3) : 1; g.scale.setScalar(Math.max(0.01, k)); });
    sacks.forEach((m, i) => { m.visible = si === 12 && t > wSupplies - 0.3; const f = ((t - wSupplies + 0.3) * 0.45 + i * 0.25) % 1; m.position.set(SX, lerp(TOP + 1, BTOP + 1, f), SZ); });
    exitG.visible = true;

    // --- guards on the terrace (S14) ---
    guards.forEach((p, n) => {
      p.visible = si === 14; if (!p.visible) return;
      const ud = p.userData; ud.walk(t, false); ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.head.rotation.set(0, 0, 0);
      const counting = t < wNever + 0.2;
      p.position.set(-1.5 + n * 2.6, TER, -2.5 + n * 0.6);
      p.rotation.y = counting ? -Math.PI / 2 + (n ? 0.3 : -0.3) : Math.PI / 2 + Math.sin(t * 3 + n) * 0.8;
      if (counting) { ud.arms.forEach(a => (a.rotation.z = 2.85)); ud.head.rotation.z = -0.25; ud.body.position.y = Math.abs(Math.sin(t * 4 + n)) * 0.05; }
      else { ud.arms[0].rotation.z = 1.2; ud.head.rotation.y = Math.sin(t * 4 + n) * 0.6; }
    });

    // --- Gus: hide and seek (S14), final (S18) ---
    gus.visible = si === 14 || si === 18;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    if (si === 14) {
      const g1 = wSlips - 0.1, g2 = wNever - 0.3;
      if (t < g1) {               // tiptoe from the guards toward the shaft door in the back wall
        gus.scale.setScalar(1.1);
        const k = clamp((t - T0(14)) / (g1 - T0(14)));
        gus.position.set(lerp(4.5, SX, k), TER + Math.abs(Math.sin(t * 9)) * 0.12, lerp(0, CB + 0.6, k));
        gus.rotation.y = -Math.atan2((CB + 0.6) - 0, SX - 4.5); foldWings();
      } else if (t < g2) {        // fluttering up the shaft (x-ray)
        gus.scale.setScalar(2.4);
        const k = ease.inOut(clamp((t - g1) / (g2 - g1)));
        gus.position.set(SX, lerp(BTOP + 1, TOP - 1.5, k), SZ); gus.rotation.y = -Math.PI / 2; gus.userData.flap(t, true);
      } else {                     // pops out and ducks behind the bush
        gus.scale.setScalar(0.9);
        const k = clamp((t - g2) / 0.5), k2 = clamp((t - g2 - 0.5) / 0.6);
        const hop = Math.sin(k * Math.PI) * 1.2;
        gus.position.set(lerp(SX, SX + 2.4, k2), TOP + lerp(-1, 0, clamp(k * 2)) + hop + (k2 > 0 && k2 < 1 ? Math.abs(Math.sin(t * 10)) * 0.15 : 0), lerp(SZ, SZ + 1.1, k2));
        gus.rotation.y = k2 < 1 ? -0.2 : 0.9 + Math.sin(t * 2.5) * 0.15; if (k < 1) gus.userData.flap(t, true); else foldWings();
      }
    } else if (si === 18) {
      const k = prog(t, T0(18) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const aCam = lerp(-0.6, 0.6, clamp((t - T0(18)) / (END - T0(18))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.5 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    const tB = wNever + 0.1;
    kit.popScale(bGus, curSi === 14 && t > tB ? popK(t, tB, 0.3) : 0);
    bGus.position.set(SX + 2.4, TOP + 1.9, SZ + 1.1).addScaledVector(_r, 0.2);
    kit.popScale(bNext, curSi === 18 && t > T0(18) + 0.5 ? popK(t, T0(18) + 0.5, 0.3) : 0);
    if (curSi === 18) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.018 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r.pos[2] + Math.cos(t * 1.6) * A], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  // S0 hook: fast skim up the stream between reeds and trees, tilting up the cliff to the castle
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), z = lerp(190, 40, k), q = along(STREAM.slice(2, 6), clamp((200 - z) / 185));
    const y = lerp(2.2, 16, ease.in(u)) + Math.sin(t * 4.1) * 0.25;
    return { pos: [q[0] + 4 + Math.sin(t * 2.3) * 1.5, y, z], look: [lerp(-20, -4, k), lerp(4, 58, ease.in(u)), z - 45] };
  });
  // S1: low orbit round the naive castle as walls and towers pop (cliff behind the camera)
  dir.follow(T0(1), (t, u) => { const a = lerp(2.3, 3.3, u), R = lerp(60, 44, ease.inOut(u)); return { pos: [N[0] + Math.sin(a) * R, lerp(26, 14, u), N[2] + Math.cos(a) * R], look: [N[0], 7, N[2]] }; });
  // S2: high orbit as the four columns close in
  dir.follow(T0(2), (t, u) => { const a = lerp(3.1, 4.1, u), R = lerp(88, 70, u); return { pos: [N[0] + Math.sin(a) * R, lerp(62, 48, u), N[2] + Math.cos(a) * R], look: [N[0], 4, N[2]] }; });
  // S3: castle sinks, camera tilts up and rises toward the cliff (height bar)
  dir.follow(T0(3), (t, u) => ({ pos: seg([-95, 6, 150], [-30, 30, 130], ease.inOut(u)), look: seg([-110, 4, 170], [5, 82, 0], ease.inOut(clamp(u * 1.5))) }));
  // S4: close on the empty cave mouth, floor slab slides in
  dir.follow(T0(4), (t, u) => ({ pos: seg([38, 60, 44], [12, 52, 28], ease.inOut(u)), look: seg([0, 54, -4], [0, 50, -6], u) }));
  // S5 + S6: side orbit; glows, then the front rises storey by storey
  dir.follow(T0(5), (t, u) => { const a = lerp(0.95, 0.15, ease.inOut(u)), R = lerp(62, 50, u); return { pos: [Math.sin(a) * R, lerp(64, 50, u), -2 + Math.cos(a) * R], look: [0, lerp(56, 50, u), -4] }; });
  // S7: on the plateau behind the soldiers rolling boulders to the edge
  dir.follow(T0(7), (t, u) => ({ pos: seg([-52, 136, 42], [-36, 130, 30], ease.inOut(u)), look: seg([0, 119, 0], [2, 116, 4], ease.inOut(u)) }));
  // S8: from the valley looking up as boulders sail past the castle front
  dir.follow(T0(8), (t, u) => ({ pos: seg([44, 22, 62], [34, 30, 50], ease.inOut(u)), look: seg([0, 80, 6], [0, 46, 10], ease.inOut(u)) }));
  // S9: low by the stream, drawbridge drops
  dir.follow(T0(9), (t, u) => ({ pos: seg([2, 3, 44], [-14, 5, 36], ease.inOut(u)), look: seg([0, 2, 8], [-29, 8, 13], ease.inOut(u)) }));
  // S10 + S11: x-ray orbit as cave levels light up, then rising to the shaft
  dir.follow(T0(10), (t, u) => {
    if (t < T0(11)) { const v = (t - T0(10)) / (T0(11) - T0(10)); const a = lerp(0.95, 0.55, v), R = lerp(150, 132, v); return { pos: [Math.sin(a) * R, lerp(85, 75, v), -40 + Math.cos(a) * R], look: [0, 48, -45] }; }
    const v = (t - T0(11)) / ((S[12] ? T0(12) : END) - T0(11)); const a = lerp(0.55, 0.25, v);
    return { pos: [SX + Math.sin(a) * 90, lerp(85, 120, ease.inOut(v)), SZ + Math.cos(a) * 90], look: [SX, lerp(70, 112, ease.inOut(v)), SZ] };
  });
  // S12: from the camp, looking up at the glowing shaft with ladders and sacks
  dir.follow(T0(12), (t, u) => ({ pos: seg([46, 12, 96], [30, 22, 78], ease.inOut(u)), look: seg([-4, 30, 40], [6, 82, -10], ease.inOut(u)) }));
  // S13: low in the camp, cherries raining down from the castle
  dir.follow(T0(13), (t, u) => ({ pos: seg([22, 3, 70], [12, 4.5, 58], ease.inOut(u)), look: seg([-8, 20, 30], [0, 44, 4], ease.inOut(u)) }));
  // S14: terrace close-up → crane up the shaft (x-ray) → at the plateau hole
  dir.follow(T0(14), (t, u) => {
    const g1 = wSlips - 0.1, g2 = wNever - 0.3;
    if (t < g1) { const v = clamp((t - T0(14)) / (g1 - T0(14))); return { pos: seg([6.5, TER + 2.8, 5.0], [8.5, TER + 2.6, 3.0], v), look: seg([0.5, TER + 1.2, -3], [6.5, TER + 0.9, -9], v) }; }
    if (t < g2) { const v = ease.inOut(clamp((t - g1) / (g2 - g1))); const y = lerp(BTOP + 2, TOP + 2, v); return { pos: [SX + 14, y + 2, SZ + 14], look: [SX, y, SZ] }; }
    const v = clamp((t - g2) / (S[15].t0 - g2));
    return { pos: seg([SX + 5.5, TOP + 2.4, SZ + 7.5], [SX + 6.5, TOP + 2.0, SZ + 6], v), look: seg([SX + 1, TOP + 0.6, SZ], [SX + 2.2, TOP + 0.8, SZ + 1], v) };
  }, 0.6);
  // S15: front orbit as the Gothic castle gives way to the Renaissance front
  dir.follow(T0(15), (t, u) => { const a = lerp(-0.45, 0.25, u), R = lerp(66, 52, u); return { pos: [Math.sin(a) * R, lerp(58, 50, u), Math.cos(a) * R], look: [0, 50, -2] }; });
  // S16: climb past the castle to the old castle hollow above
  dir.follow(T0(16), (t, u) => ({ pos: seg([22, 58, 44], [12, 90, 34], ease.inOut(u)), look: seg([0, 60, 2], [3, 84, 8], ease.inOut(u)) }));
  // S17: golden-hour rise from the valley
  dir.follow(T0(17), (t, u) => ({ pos: seg([70, 12, 180], [40, 42, 140], ease.inOut(u)), look: seg([0, 62, 0], [0, 66, 0], u) }));
  // S18: Gus in the meadow, camera gliding alongside at constant distance (no push)
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(18), (t, u) => {
    const a = lerp(-0.6, 0.6, u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.62) };
  }, 0.4);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wStorm, wStarve, wWalls1, wSides, w123, wCave, wBack, wRoof, wFront, wRocks, wOver, wDraw, wLevels, w14, wShaft, w25, wLadders, wCherries, wNever, w1274, w1570, wOlder, T0(17) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  nWalls.forEach((g, i) => sfx.push({ t: T0(1) + 0.6 + i * 0.3, type: 'thud' }));
  storeys.forEach((g, i) => sfx.push({ t: wOne6 + 0.1 + i * 0.35, type: 'thud' }));
  boulders.forEach((b, n) => sfx.push({ t: T0(8) + 0.2 + n * 0.45 + Math.sqrt((TOP) / (4.9 * 3.2)), type: 'thud' }));
  sfx.push({ t: wBuild, type: 'thud' }, { t: wDraw + 0.2, type: 'thud' }, { t: wSlips, type: 'whoosh' }, { t: wNever - 0.3, type: 'pop' }, { t: wNever + 0.1, type: 'pop' }, { t: w123, type: 'ding' }, { t: w1570, type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' }, { t: T0(18) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
