// Angkor Wat — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: water, soil and stone. Naive towers on soft sand -> sand-filled foundation pit -> groundwater problem ->
// the moat steadies the water table -> moat spoil becomes the platform -> canals bring sandstone from the hills ->
// laterite core, sandstone skin, peg holes -> Gus in the moat -> lotus towers -> golden reveal.
import { instBoxes, ringBoxes, withFollow, bandGuard, hud, palm, stiltHouse, oxcart, raft, lotusGeo, jungle } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const flat = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.flatShading = true; return m; };
  const W = { at: re => { const w = (words || []).find(w => re.test(String(w.w).toLowerCase().replace(/[^\da-z]/g, ''))); return w ? w.s : null; } };

  // ---------------- materials ----------------
  const mSand = flat(0xdcc79f), mSoil = flat(0xc2a47a), mStone = flat(0xc9b48c), mStone2 = flat(0xb9a47c), mDark = flat(0x5a4a38);
  const mLat = flat(0xa5583c), mBank = flat(0xbfae8a), mFloor = flat(0x8f7f5f), mRoad = flat(0xc8a879);

  // ---------------- site geometry ----------------
  const IX = 130, IZ = 115, MW = 60, OX = IX + MW, OZ = IZ + MW, PX = 60, PZ = 50, FLOOR = -6, PITB = -14;
  const BIG = 1500;
  // ground outside the moat (4 slabs)
  kit.box(scene, [BIG * 2, 6, BIG - OZ], 0, [0, -6, -(OZ + (BIG - OZ) / 2)], { material: mSand });
  kit.box(scene, [BIG * 2, 6, BIG - OZ], 0, [0, -6, OZ + (BIG - OZ) / 2], { material: mSand });
  kit.box(scene, [BIG - OX, 6, OZ * 2], 0, [-(OX + (BIG - OX) / 2), -6, 0], { material: mSand });
  kit.box(scene, [BIG - OX, 6, OZ * 2], 0, [OX + (BIG - OX) / 2, -6, 0], { material: mSand });
  // moat floor + island walls + stepped sandstone banks
  ringBoxes(kit, scene, IX, IZ, MW, FLOOR - 0.5, 0.5, mFloor);
  ringBoxes(kit, scene, IX - 1, IZ - 1, 1, FLOOR, 6, mSand);
  ringBoxes(kit, scene, IX, IZ, 2.2, FLOOR, 6 - 1.0, mBank);
  ringBoxes(kit, scene, IX + 2.2, IZ + 2.2, 2.2, FLOOR, 6 - 2.1, mStone2);
  ringBoxes(kit, scene, OX - 2.2, OZ - 2.2, 2.2, FLOOR, 6 - 1.0, mBank);
  ringBoxes(kit, scene, OX - 4.4, OZ - 4.4, 2.2, FLOOR, 6 - 2.1, mStone2);
  // island top with the foundation pit cut out
  const shp = new THREE.Shape(); shp.moveTo(-IX, -IZ); shp.lineTo(IX, -IZ); shp.lineTo(IX, IZ); shp.lineTo(-IX, IZ); shp.closePath();
  const hole = new THREE.Path(); hole.moveTo(-PX, -PZ); hole.lineTo(-PX, PZ); hole.lineTo(PX, PZ); hole.lineTo(PX, -PZ); hole.closePath(); shp.holes.push(hole);
  const topGeo = new THREE.ShapeGeometry(shp); topGeo.rotateX(-Math.PI / 2);
  const islandTop = new THREE.Mesh(topGeo, mSand); islandTop.receiveShadow = true; scene.add(islandTop);
  // pit walls and floor
  kit.box(scene, [2, -PITB, 2 * PZ + 4], 0, [-PX - 1, PITB, 0], { material: mSoil });
  kit.box(scene, [2, -PITB, 2 * PZ + 4], 0, [PX + 1, PITB, 0], { material: mSoil });
  kit.box(scene, [2 * PX + 4, -PITB, 2], 0, [0, PITB, -PZ - 1], { material: mSoil });
  const pitFront = kit.box(scene, [2 * PX + 4, -PITB, 2], 0, [0, PITB, PZ + 1], { material: mSoil });
  kit.box(scene, [2 * PX + 8, 18, 2 * PZ + 8], 0, [0, PITB - 18, 0], { material: flat(0x9c8462) });
  // soft natural soil (filled flush), then sand layers
  const soil = kit.box(scene, [2 * PX, -PITB, 2 * PZ], 0, [0, PITB, 0], { material: flat(0xcdb38b) });
  const NL = 6, LH = -PITB / NL, layers = [];
  for (let i = 0; i < NL; i++) {
    const m = kit.box(scene, [2 * PX, LH, 2 * PZ], 0, [0, PITB + i * LH, 0], { material: flat(i % 2 ? 0xead9ad : 0xd9c290, { emissive: 0x3a7fb0, emissiveIntensity: 0 }) });
    layers.push(m);
  }
  const rS = rng(99), speckMat = flat(0x9c8462), speckGeo = new THREE.BoxGeometry(1, 1, 1);
  const speckle = (parent, n, x0, x1, y0, y1, z, cols) => { const l = []; for (let k = 0; k < n; k++) { const s = 0.25 + rS() * 0.45; l.push({ p: [x0 + rS() * (x1 - x0), y0 + rS() * (y1 - y0), z], s: [s, s * (0.6 + rS() * 0.6), 0.12], c: cols[Math.floor(rS() * cols.length)] }); } const m = kit.mat(0xffffff, { unique: true }); m.flatShading = true; return instBoxes(parent, m, l, false, speckGeo); };
  layers.forEach((m, i) => speckle(m, 150, -PX + 0.5, PX - 0.5, -LH / 2 + 0.2, LH / 2 - 0.2, PZ + 0.06, i % 2 ? [0xc9b07c, 0xb89e6c, 0xf3e6c2] : [0xbfa473, 0xa98f60, 0xefe0b8]));
  speckle(soil, 300, -PX + 0.5, PX - 0.5, -PITB / -2 + 0.3, -PITB / 2 - 0.3, PZ + 0.06, [0x9c8462, 0x8a7052, 0xb7a07c]);
  // groundwater (translucent) and cracks drawn on the pit section
  const gwMat = kit.mat(0x2f8fd8, { unique: true, transparent: true, opacity: 0.5 }); gwMat.depthWrite = false;
  const gw = kit.box(scene, [2 * PX + 0.6, 1, 2 * PZ + 0.6], 0, [0, 0, 0], { material: gwMat, center: true }); gw.castShadow = false;
  const gwDeep = kit.box(scene, [2 * IX - 2, 1, 0.4], 0, [0, 0, PZ + 3.3], { material: gwMat, center: true }); gwDeep.castShadow = false;
  // earth cross-section face around the pit opening (seen only in the underground cutaway)
  const earthW = IX - PX - 2;
  for (const s of [-1, 1]) kit.box(scene, [earthW, 30, 2], 0, [s * (PX + 2 + earthW / 2), -30, PZ + 2], { material: flat(0xb3946a) });
  kit.box(scene, [2 * IX, 16, 2], 0, [0, -46, PZ + 2], { material: flat(0x9c8462) });
  for (const s of [-1, 1]) speckle(scene, 260, s * (PX + 2.5), s * (IX - 1), -29.5, -0.4, PZ + 3.06, [0x9c8462, 0x8a7052, 0xcdb38b]);
  const bubbles = [];
  const bubMat = kit.mat(0xd9f0ff, { unique: true, transparent: true, opacity: 0.8 });
  for (let k = 0; k < 70; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), bubMat); scene.add(m); bubbles.push({ m, x: -IX + 4 + rS() * (2 * IX - 8), ph: rS(), v: 0.5 + rS() * 0.6 }); }
  const crackMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.6 });
  const cracks = new THREE.Group(); scene.add(cracks);
  const rC = rng(21);
  for (let c = 0; c < 7; c++) {
    let x = -48 + c * 16 + rC() * 6, y = -0.3;
    for (let s = 0; s < 4; s++) { const nx = x + (rC() - 0.5) * 6, ny = y - 1.8 - rC() * 1.2; kit.rod(cracks, [x, y, PZ + 0.15], [nx, ny, PZ + 0.15], 0.16, 0, { material: crackMat }); x = nx; y = ny; }
  }

  // moat water + covers that hide the moat until the twist
  const water = kit.water(scene, [OX * 2, OZ * 2], [0, -1.5, 0]);
  const covers = [];
  const mkCover = (w, d, ox, oz, axis, sign) => {   // group origin at the strip's starting end; scale along axis
    const g = new THREE.Group(); scene.add(g);
    const len = axis === 'x' ? w : d;
    const m = kit.box(g, [w, 0.6, d], 0, [axis === 'x' ? sign * w / 2 : 0, -0.6, axis === 'z' ? sign * d / 2 : 0], { material: mSand }); m.castShadow = false;
    g.position.set(axis === 'x' ? ox - sign * w / 2 : ox, 0, axis === 'z' ? oz - sign * d / 2 : oz); g.userData.axis = axis; covers.push(g); return g;
  };
  mkCover(OX * 2, MW, 0, IZ + MW / 2, 'x', 1);           // south (front), runs -x -> +x
  mkCover(MW, IZ * 2, IX + MW / 2, 0, 'z', -1);          // east, runs +z -> -z
  mkCover(OX * 2, MW, 0, -(IZ + MW / 2), 'x', -1);       // north, runs +x -> -x
  mkCover(MW, IZ * 2, -(IX + MW / 2), 0, 'z', 1);        // west, runs -z -> +z

  // causeway over the moat (front) + walkway to the platform
  const causeway = new THREE.Group(); scene.add(causeway);
  kit.box(causeway, [10, 6.6, MW + 2], 0, [0, FLOOR, IZ + MW / 2], { material: mStone });
  for (const s of [-1, 1]) kit.box(causeway, [0.7, 1.0, MW + 2], 0, [s * 4.8, 0.6, IZ + MW / 2], { material: mStone2 });
  for (let z = IZ + 4; z < OZ; z += 6) kit.box(causeway, [10.6, 5, 1.6], 0, [0, FLOOR, z], { material: mStone2 });
  const walkway = kit.box(scene, [9, 0.6, IZ - PZ], 0, [0, 0, (IZ + PZ) / 2], { material: mStone });

  // ---------------- context: village road, palms, stilt houses, paddies, carts ----------------
  const RZ = 20;
  kit.box(scene, [520, 0.08, 8], 0, [-OX - 260, 0, RZ], { material: mRoad }).castShadow = false;
  const palms = [];
  const rP = rng(8);
  for (let x = -640; x < -205; x += 8 + rP() * 4) {
    palms.push(palm(kit, scene, [x, 0, RZ - 7 - rP() * 3], 0.9 + rP() * 0.5, x));
    if (rP() < 0.8) palms.push(palm(kit, scene, [x + 4, 0, RZ + 7 + rP() * 3], 0.9 + rP() * 0.5, x + 3));
  }
  for (let x = -600; x < -215; x += 26 + rP() * 10) {
    stiltHouse(kit, scene, [x, RZ - 22 - rP() * 6], rP() * 0.4 - 0.2);
    if (rP() < 0.7) stiltHouse(kit, scene, [x + 12, RZ + 22 + rP() * 6], Math.PI + rP() * 0.4 - 0.2);
  }
  // palms dotted around the moat outer bank
  for (let k = 0; k < 70; k++) {
    const a = rP() * Math.PI * 2, x = Math.cos(a) * (OX + 12 + rP() * 40), z = Math.sin(a) * (OZ + 12 + rP() * 40);
    if (Math.abs(x) < 20 && z > 0) continue;
    palms.push(palm(kit, scene, [x, 0, z], 1 + rP() * 0.5, k));
  }
  for (let x = -OX - 10; x <= OX + 10; x += 11) { if (Math.abs(x) < 12) continue; palms.push(palm(kit, scene, [x + rP() * 3, 0, OZ + 7 + rP() * 4], 1.0 + rP() * 0.4, x * 0.3)); }
  // rice paddies south of the moat
  const paddy = [];
  for (let i = -6; i <= 6; i++) for (let j = 0; j < 4; j++) {
    if (Math.abs(i) < 1) continue;
    paddy.push({ p: [i * 34, 0.05, OZ + 60 + j * 34], s: [30, 0.1, 30], c: (i + j) % 3 ? 0x9ccf7a : 0x8cc3a8 });
  }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), paddy, false);
  kit.box(scene, [8, 0.08, 500], 0, [0, 0, OZ + 250], { material: mRoad }).castShadow = false;
  // villagers and carts on the road
  const villagers = [];
  for (let n = 0; n < 34; n++) villagers.push({ p: kit.person(scene, [0, 0, 0]), x0: -640 + n * 13, z: RZ + (n % 2 ? 2.3 : -2.3) + (n % 3) * 0.3, v: (n % 2 ? 1.4 : -1.3) });
  const carts = [];
  for (let n = 0; n < 6; n++) { const c = oxcart(kit, scene); carts.push({ g: c, x0: -620 + n * 75, v: n % 2 ? 2.2 : -2.0, z: RZ + (n % 2 ? -1.6 : 1.6) }); }

  // ---------------- naive towers (S1-S3) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const naiveT = [];
  for (const [x, z, h, w] of [[0, 0, 30, 12], [-26, -22, 18, 8], [26, -22, 18, 8], [-26, 22, 18, 8], [26, 22, 18, 8]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); naive.add(g);
    kit.box(g, [w, h * 0.45, w], 0, [0, 0, 0], { material: mStone });
    kit.box(g, [w * 0.75, h * 0.35, w * 0.75], 0, [0, h * 0.45, 0], { material: mStone2 });
    kit.box(g, [w * 0.5, h * 0.2, w * 0.5], 0, [0, h * 0.8, 0], { material: mStone });
    const cr = new THREE.Group(); g.add(cr);
    for (let s = 0; s < 3; s++) kit.rod(cr, [-w * 0.2 + s * 0.6, h * (0.1 + s * 0.25), w / 2 + 0.08], [w * 0.15 - s * 0.4, h * (0.3 + s * 0.25), w / 2 + 0.08], 0.22, 0, { material: crackMat });
    naiveT.push({ g, cr, h, tilt: [(x ? Math.sign(x) : 1) * 0.1, (z ? Math.sign(z) : -1) * 0.07] });
  }
  const dust = [];
  const dustMat = kit.mat(0xe9dcc0, { unique: true, transparent: true, opacity: 0.8 }); dustMat.flatShading = true;
  naiveT.forEach((n, k) => { for (let j = 0; j < 9; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustMat); scene.add(m); dust.push({ m, k, a: j / 9 * Math.PI * 2 + k, ph: j / 9 }); } });
  const siteCrowd = kit.crowd(scene, 80, [-55, 27, 55, 44], 0, 5);
  const bubOh = kit.bubble(scene, 'Uh-oh!', [0, 34, 4], 7);

  // ---------------- workers carrying sand (S4, S9) ----------------
  const pitWorkers = [];
  for (let n = 0; n < 18; n++) { const p = kit.person(scene, [0, 0, 0]); pitWorkers.push(p); }
  const tampers = [];
  for (let n = 0; n < 10; n++) { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0]); const r = kit.rod(g, [0.35, 0.2, 0], [0.35, 2.2, 0], 0.07, 0x6e4c30); tampers.push(g); }
  const carriers = [];
  for (let n = 0; n < 70; n++) {
    const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0]);
    const basket = kit.box(g, [0.8, 0.45, 0.8], 0, [0, 1.72, 0], { material: mSand });
    const lane = (n % 10) - 4.5, x = lane * 9 + (lane > 0 ? 6 : -6);
    carriers.push({ g, basket, x, ph: (n * 0.137) % 1 });
  }

  // ---------------- temple ----------------
  const temple = new THREE.Group(); scene.add(temple);
  const T1H = 4, T2H = 7, T3H = 12, T2Y = T1H, T3Y = T1H + T2H, TOPY = T3Y + T3H;
  const tier1 = kit.box(temple, [2 * PX, T1H, 2 * PZ], 0, [0, 0, 0], { material: mStone });
  // gallery on tier 1 (columns + roof)
  const gallery = new THREE.Group(); temple.add(gallery);
  const cols = [];
  for (let x = -PX + 2; x <= PX - 2; x += 2.6) for (const z of [-PZ + 2, PZ - 2]) cols.push({ p: [x, T1H + 1.75, z], s: [0.7, 3.5, 0.7] });
  for (let z = -PZ + 4.6; z <= PZ - 4.6; z += 2.6) for (const x of [-PX + 2, PX - 2]) cols.push({ p: [x, T1H + 1.75, z], s: [0.7, 3.5, 0.7] });
  instBoxes(gallery, mStone2, cols);
  ringBoxes(kit, gallery, PX - 4, PZ - 4, 4, T1H + 3.5, 1.4, mStone);
  ringBoxes(kit, gallery, PX - 3.4, PZ - 3.4, 2.8, T1H + 4.9, 0.8, mStone2);
  ringBoxes(kit, gallery, PX - 6, PZ - 6, 2, T1H, 4.4, mStone2);   // inner wall of the gallery
  // tier 2: laterite core with a sandstone skin (front skin in panels for the x-ray beat)
  const tier2 = new THREE.Group(); temple.add(tier2);
  const C2X = 38, C2Z = 32;
  kit.box(tier2, [2 * C2X - 1, T2H, 2 * C2Z - 1], 0, [0, T2Y, 0], { material: mLat });
  const latBlocks = [];
  const rL = rng(4);
  for (let row = 0; row < 7; row++) for (let x = -C2X + 1 + (row % 2); x < C2X - 0.5; x += 2.1) latBlocks.push({ p: [x, T2Y + row + 0.5, C2Z - 0.3], s: [1.95, 0.9, 0.6], c: [0xa5583c, 0x96492f, 0xb3643f, 0x8f4a33][Math.floor(rL() * 4)] });
  const latM = kit.mat(0xffffff, { unique: true }); latM.flatShading = true;
  instBoxes(tier2, latM, latBlocks);
  const pores = [];
  for (let k = 0; k < 180; k++) pores.push({ p: [-C2X + 1 + rL() * (2 * C2X - 2), T2Y + 0.3 + rL() * (T2H - 0.6), C2Z + 0.02], s: [0.22, 0.22, 0.1] });
  instBoxes(tier2, mDark, pores, false);
  const skinFixed = new THREE.Group(); tier2.add(skinFixed);
  kit.box(skinFixed, [2 * C2X + 0.6, T2H, 0.6], 0, [0, T2Y, -C2Z], { material: mStone });
  for (const s of [-1, 1]) kit.box(skinFixed, [0.6, T2H, 2 * C2Z + 0.6], 0, [s * C2X, T2Y, 0], { material: mStone });
  kit.box(skinFixed, [2 * C2X + 1.6, 0.8, 2 * C2Z + 1.6], 0, [0, T2Y + T2H - 0.4, 0], { material: mStone2 });
  const panels = [];
  const PW = 4, NPX = Math.floor(2 * C2X / PW);
  for (let row = 0; row < 2; row++) for (let i = 0; i < NPX; i++) {
    const g = new THREE.Group(); tier2.add(g);
    const x = -C2X + PW / 2 + i * PW;
    kit.box(g, [PW - 0.08, T2H / 2 - 0.08, 0.6], 0, [0, -T2H / 4, 0], { material: mStone });
    kit.box(g, [PW - 0.9, 1.0, 0.12], 0, [0, -0.5, 0.33], { material: mStone2 });                 // carved relief band
    for (let f = 0; f < 3; f++) kit.box(g, [0.35, 0.8, 0.14], 0, [-1.1 + f * 1.1, -0.45, 0.4], { material: mDark });   // little figures
    g.userData.home = V3(x, T2Y + (row + 1) * T2H / 2, C2Z + 0.3);
    g.position.copy(g.userData.home); panels.push({ g, i, row });
  }
  // tier 3 + stairs
  const tier3 = new THREE.Group(); temple.add(tier3);
  const H3 = 22;
  kit.box(tier3, [2 * H3, T3H, 2 * H3], 0, [0, T3Y, 0], { material: mStone });
  kit.box(tier3, [2 * H3 + 1.4, 1.0, 2 * H3 + 1.4], 0, [0, TOPY - 1, 0], { material: mStone2 });
  for (let k = 0; k < 4; k++) kit.box(tier3, [2 * H3 + 0.8, 0.5, 2 * H3 + 0.8], 0, [0, T3Y + 2 + k * 2.4, 0], { material: mStone2 });
  const steps = [];
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const nx = Math.sin(a), nz = Math.cos(a);
    for (let j = 0; j < 24; j++) { const y = T2Y + (j + 1) * (TOPY - T2Y) / 24, d = H3 + 12 - j * 0.5; steps.push({ p: [nx * d, (y + T2Y) / 2, nz * d], s: [7, y - T2Y, 0.55], r: a }); }
  }
  instBoxes(tier3, mStone2, steps);
  // lotus-bud towers (grow in S18)
  const lgeo = lotusGeo();
  const towers = [];
  for (const [x, z, r, h] of [[-H3 + 5, -H3 + 5, 4.2, 30], [H3 - 5, -H3 + 5, 4.2, 30], [-H3 + 5, H3 - 5, 4.2, 30], [H3 - 5, H3 - 5, 4.2, 30], [0, 0, 6.2, 42]]) {
    const g = new THREE.Group(); g.position.set(x, TOPY, z); temple.add(g);
    kit.box(g, [r * 2.3, 3, r * 2.3], 0, [0, 0, 0], { material: mStone2 });
    const m = new THREE.Mesh(lgeo, mStone); m.scale.set(r, h - 3, r); m.position.y = 3; m.castShadow = m.receiveShadow = true; g.add(m);
    towers.push({ g, h, center: !x });
  }
  // outer enclosure wall with front gate
  const encl = new THREE.Group(); scene.add(encl);
  const EX = 108, EZ = 96;
  kit.box(encl, [2 * EX, 4.5, 2], 0, [0, 0, -EZ], { material: mLat });
  for (const s of [-1, 1]) kit.box(encl, [2, 4.5, 2 * EZ], 0, [s * EX, 0, 0], { material: mLat });
  for (const s of [-1, 1]) kit.box(encl, [EX - 16, 4.5, 2], 0, [s * (EX + 16) / 2, 0, EZ], { material: mLat });
  kit.box(encl, [32, 8, 6], 0, [0, 0, EZ], { material: mStone });
  kit.box(encl, [34, 1, 7], 0, [0, 8, EZ], { material: mStone2 });
  for (const s of [-1, 0, 1]) { const tg = new THREE.Mesh(lgeo, mStone); tg.scale.set(2.6, 9, 2.6); tg.position.set(s * 11, 9, EZ); tg.castShadow = true; encl.add(tg); }
  kit.box(encl, [6, 5.5, 6.2], 0, [0, 0, EZ], { material: mDark });

  // ---------------- rain + ripples (S8) ----------------
  const RC = V3(20, 0, 150);
  const rainMat = kit.mat(0xe6f2fb, { unique: true, transparent: true, opacity: 0.75 });
  const NR = 520, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), rainMat, NR); rain.castShadow = false; scene.add(rain);
  const rainSeed = []; const rR = rng(77);
  for (let k = 0; k < NR; k++) rainSeed.push([RC.x - 60 + rR() * 110, RC.z - 30 + rR() * 50, rR()]);
  const ripMat = kit.mat(0xeaf6ff, { unique: true, transparent: true, opacity: 0.7 }); ripMat.depthWrite = false;
  const ripples = [];
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 16), ripMat); m.rotation.x = -Math.PI / 2; scene.add(m); ripples.push({ m, x: RC.x - 55 + rR() * 100, z: IZ + 6 + rR() * (MW - 12), ph: rR() }); }
  const _o = new THREE.Object3D();

  // ---------------- Kulen hills, quarry, canal, rafts ----------------
  const Q = V3(-560, 0, -430);
  const hillMat = flat(0x7aa95e);
  for (const [dx, dz, r, h] of [[0, -95, 95, 46], [-150, -60, 110, 40], [140, -120, 120, 50], [-60, -230, 160, 62], [260, -230, 140, 44], [-300, -160, 120, 38]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, h, 9, 1), hillMat); m.position.set(Q.x + dx, h / 2 - 0.5, Q.z + dz); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  const quarry = new THREE.Group(); quarry.position.copy(Q); scene.add(quarry);
  const mQ = flat(0xd6b48c);
  kit.box(quarry, [60, 0.3, 40], 0, [0, 0, 0], { material: mQ });
  kit.box(quarry, [60, 6, 14], 0, [0, 0, -22], { material: mQ });
  kit.box(quarry, [60, 12, 14], 0, [0, 0, -36], { material: mQ });
  kit.box(quarry, [60, 18, 16], 0, [0, 0, -51], { material: mQ });
  const qb = [];
  for (let i = 0; i < 14; i++) qb.push({ p: [-26 + i * 4, 6 + 0.4, -18], s: [1.6, 0.75, 0.8] }, { p: [-26 + i * 4, 12 + 0.4, -32], s: [1.6, 0.75, 0.8] });
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) qb.push({ p: [-18 + i * 3.4, 0.7 + j * 0.0, -6 + j * 2.6], s: [1.6, 0.75, 0.8] });
  instBoxes(quarry, mStone, qb);
  const quarryWorkers = [];
  for (let n = 0; n < 22; n++) quarryWorkers.push(kit.person(quarry, [-26 + (n % 11) * 5, n < 11 ? 6 : 0.3, n < 11 ? -20 : -2 + (n % 3)]));
  const C1 = V3(Q.x + 20, 0, Q.z + 48), C2 = V3(-212, 0, -200);
  const cdir = C2.clone().sub(C1), CL = cdir.length(); cdir.normalize();
  const cang = Math.atan2(-cdir.z, cdir.x), cside = V3(-cdir.z, 0, cdir.x);
  const canal = new THREE.Group(); canal.position.copy(C1.clone().lerp(C2, 0.5)); canal.rotation.y = cang; scene.add(canal);
  const cw = kit.water(canal, [CL + 10, 12], [0, 0.12, 0]);
  for (const s of [-1, 1]) kit.box(canal, [CL + 10, 0.7, 1.6], 0, [0, 0, s * 6.8], { material: mBank });
  kit.box(scene, [14, 0.5, 14], 0, [C1.x - cdir.x * 6, 0, C1.z - cdir.z * 6], { material: mStone2 });   // quarry landing
  const rafts = [];
  const RV = 8.5;                       // m/s along the canal
  for (let k = 0; k < 8; k++) { const r = raft(kit, scene, mStone); rafts.push({ g: r, off: k * 0.115 }); }
  const raftS = (k, t) => { const s0 = Math.max(0, (t - T0(11) - 0.35) * RV / CL); return (s0 + rafts[k].off) % 1; };
  const raftPos = s => C1.clone().lerp(C2, s);
  const jT = jungle(kit, scene, 650, [-760, -620, -230, -200], 13, (x, z) => {
    const p = V3(x, 0, z), rel = p.clone().sub(C1), along = rel.dot(cdir), side = Math.abs(rel.dot(cside));
    if (along > -20 && along < CL + 20 && side < 9.5) return true;
    if (Math.abs(x - Q.x) < 40 && z > Q.z - 70 && z < Q.z + 30) return true;
    if (x > -235 && z > -235) return true;
    return Math.hypot(x - (C1.x - cdir.x * 6), z - (C1.z - cdir.z * 6)) < 16;
  }, rng);
  // block being lowered onto the first raft (S11)
  const hoistBlock = kit.box(scene, [1.6, 0.75, 0.8], 0, [0, 0, 0], { material: mStone });
  const hoistRope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.04, 0x5a4028);
  const sheerA = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x6e4c30), sheerB = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x6e4c30);
  // landing pile + small car (S13)
  const PL = C2.clone().addScaledVector(cdir, 14).addScaledVector(cside, -2);
  const pileList = [];
  for (let L = 0; L < 6; L++) for (let i = 0; i < 9 - L; i++) for (let j = 0; j < 5 - Math.floor(L / 2); j++)
    pileList.push({ p: [(i - (8 - L) / 2) * 1.75, L * 0.78 + 0.39, (j - (4 - Math.floor(L / 2)) / 2) * 1.0], s: [1.6, 0.75, 0.8] });
  pileList.sort((a, b) => a.p[1] - b.p[1]);
  const pile = new THREE.Group(); pile.position.copy(PL); pile.rotation.y = cang; scene.add(pile);
  const pileM = instBoxes(pile, mStone, pileList);
  const pileFall = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.75, 0.8), mStone, 12); pileFall.castShadow = true; pile.add(pileFall);
  const car = kit.car(scene, [0, 0, 0], 0xe86a5c, 0);
  car.position.copy(PL).addScaledVector(cside, -6.5).addScaledVector(cdir, 2); car.rotation.y = cang;
  const carBlock = kit.box(scene, [1.6, 0.75, 0.8], 0, [0, 0, 0], { material: mStone }); carBlock.position.copy(car.position).addScaledVector(cdir, -4.5); carBlock.rotation.y = cang;
  const landingWorkers = kit.crowd(pile, 10, [-9, 4, 9, 7], 0, 41);

  // ---------------- peg-hole work area (S16) ----------------
  const WA = V3(-40, 0, 74);
  const work = new THREE.Group(); work.position.copy(WA); scene.add(work);
  const wb = [];
  for (let L = 0; L < 3; L++) for (let i = 0; i < 8; i++) { if (L === 2 && i === 3) continue; wb.push({ p: [(i - 3.5) * 1.65 + (L % 2) * 0.8, L * 0.76 + 0.38, 0], s: [1.6, 0.75, 0.8] }); }
  instBoxes(work, mStone, wb);
  const holeGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10);
  const pegBlock = new THREE.Group(); work.add(pegBlock);
  kit.box(pegBlock, [1.6, 0.75, 0.8], 0, [0, -0.375, 0], { material: mStone });
  const pegs = [];
  for (const s of [-1, 1]) {
    const hm = new THREE.Mesh(holeGeo, mDark); hm.rotation.x = Math.PI / 2; hm.position.set(s * 0.45, -0.25, 0.41); pegBlock.add(hm);
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8), flat(0xe8402f)); peg.rotation.x = Math.PI / 2; peg.position.set(s * 0.45, -0.25, 0.62); pegBlock.add(peg); pegs.push(peg);
  }
  const groundBlock = kit.box(work, [1.6, 0.75, 0.8], 0, [2.6, 0, 2.6], { material: mStone }); groundBlock.rotation.y = 0.4;
  for (const [dx, dz] of [[-0.45, 0], [0.45, 0]]) { const hm = new THREE.Mesh(holeGeo, mDark); hm.position.set(2.6 + dx * Math.cos(0.4), 0.76, 2.6 - dx * Math.sin(0.4)); work.add(hm); }
  for (const [dx, dz] of [[-0.45, 0.41], [0.45, 0.41]]) { const hm = new THREE.Mesh(holeGeo, mDark); hm.rotation.x = Math.PI / 2; const c = Math.cos(0.4), s = Math.sin(0.4); hm.position.set(2.6 + dx * c + dz * s, 0.5, 2.6 - dx * s + dz * c); hm.rotation.z = 0; hm.rotation.y = 0.4; work.add(hm); }
  const apex = V3(-0.55, 5.2, 0.3);
  for (const [x, z] of [[-3.2, -1.6], [2.0, -1.6], [-0.6, 2.6]]) kit.rod(work, [x, 0, z], [apex.x, apex.y, apex.z], 0.12, 0x6e4c30);
  const ropes = [kit.rod(work, [0, 0, 0], [0, 1, 0], 0.035, 0x3a2a1a), kit.rod(work, [0, 0, 0], [0, 1, 0], 0.035, 0x3a2a1a)];
  const pullRope = kit.rod(work, [apex.x, apex.y, apex.z], [-5.5, 1.2, 3.5], 0.04, 0x3a2a1a);
  const pullers = [0, 1, 2].map(k => kit.person(work, [-4.6 - k * 0.9, 0, 2.9 + k * 0.6]));
  const setRod = (m, a, b) => { m.position.copy(a); const d = b.clone().sub(a); m.scale.set(1, Math.max(0.01, d.length()), 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const GZ = V3(52, 0, 142);
  const drops = [];
  const dropMat = kit.mat(0xeaf6ff, { unique: true, transparent: true, opacity: 0.85 });
  for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), dropMat); scene.add(m); drops.push({ m, a: k * 2.4, v: 2.5 + (k % 5) * 0.6, ph: (k * 0.37) % 1 }); }
  const gusRip = [];
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 24), ripMat); m.rotation.x = -Math.PI / 2; scene.add(m); gusRip.push(m); }
  const bankFolk = [0, 1, 2].map(k => kit.person(scene, [GZ.x - 6 + k * 3, -1.0, IZ + 1.1]));
  const bubSpa = kit.bubble(scene, 'Spa day!', [0, 0, 0], 2.4);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6);

  // ---------------- crowds for the finale ----------------
  const tourists = [];
  for (let n = 0; n < 46; n++) tourists.push({ p: kit.person(scene, [0, 0, 0]), z0: (n * 7.3) % 80, x: (n % 4 - 1.5) * 1.8, v: n % 2 ? 1.3 : -1.1 });

  // ---------------- screen-pinned labels (all kept out of the caption band) ----------------
  const L = (txt, o) => kit.label(scene, txt, [0, 0, 0], 4, o);
  const pins = {
    ground: L('SOFT, SANDY GROUND'), gw: L('GROUNDWATER'), moat: L('≈ 190 m WIDE'), steady: L('STEADY WATER TABLE'),
    sand: L('1.5 MILLION m³'), km: L('30+ km AWAY'), river: L('RIVER: 90 km'), canal: L('CANAL: UNDER 40 km'),
    blocks: L('5–10 MILLION BLOCKS'), car: L('≈ A SMALL CAR'), core: L('LATERITE CORE'), skin: L('SANDSTONE SKIN'),
    pegs: L('PEG HOLES'), m65: L('65 m'), big: L('LARGEST ON EARTH'), title: L('ANGKOR WAT'), sub: L('Siem Reap · Cambodia'),
  };
  // [label, t0, t1, ny, frac]
  const pinPlan = () => [
    [pins.ground, T0(0) + 1.2, T1(0), 0.72, 0.075],
    [pins.gw, T0(5) + 0.4, T0(6), 0.72, 0.08],
    [pins.moat, W.at(/^200$/) ?? T0(7) + 1.5, T0(8), 0.72, 0.085],
    [pins.steady, T0(8) + 1.2, T0(9), 0.72, 0.075],
    [pins.sand, (W.at(/^half$/) ?? T0(9) + 1.2) - 0.2, T0(10), 0.72, 0.085],
    [pins.km, W.at(/^30$/) ?? T0(10) + 2, T0(11), 0.72, 0.085],
    [pins.river, W.at(/^90$/) ?? T0(12) + 2.5, (W.at(/^40$/) ?? T0(12) + 4) - 0.1, 0.72, 0.085],
    [pins.canal, W.at(/^40$/) ?? T0(12) + 4, T0(13), 0.72, 0.085],
    [pins.blocks, (W.at(/^10$/) ?? T0(13) + 1) - 0.3, T0(14), 0.72, 0.08],
    [pins.car, W.at(/^car$/) ?? T0(13) + 2.6, T0(14), -0.62, 0.07],
    [pins.core, T0(15) + 0.3, T0(15) + 2.0, 0.72, 0.085],
    [pins.skin, T0(15) + 2.0, T0(16), 0.72, 0.085],
    [pins.pegs, T0(16) + 1.0, T0(17), 0.72, 0.085],
    [pins.m65, W.at(/^65$/) ?? T0(18) + 3.5, T0(19), 0.72, 0.1],
    [pins.big, T0(19) + 1.6, T0(20), 0.72, 0.08],
    [pins.title, T0(20) + 0.6, T0(21), 0.78, 0.1],
    [pins.sub, T0(20) + 1.1, T0(21), 0.42, 0.055],
  ];
  let PP = null;
  Object.values(pins).forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) kit.popScale(o, Math.max(0.01, popK(t, a))); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const between = (t, a, b) => t >= a && t < b;
  const WL = -1.5;

  let dir;
  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    if (t < T0(1)) focusSun(-330, RZ); else if (between(t, T0(10), T0(13))) focusSun(-470, -360); else if (between(t, T0(13), T0(14))) focusSun(PL.x, PL.z); else focusSun(0, 40);

    // village life (always on)
    villagers.forEach(v => { const x = -640 + ((((v.x0 + 640) + v.v * t) % 440) + 440) % 440; v.p.position.set(x, Math.abs(Math.sin(t * 7 + v.x0)) * 0.1, v.z); });
    carts.forEach(c => { const x = -640 + ((((c.x0 + 640) + c.v * t) % 440) + 440) % 440; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; c.g.userData.anim(t); });
    palms.forEach((p, k) => { p.userData.top.rotation.z = Math.sin(t * 1.3 + k) * 0.05; p.userData.top.rotation.x = Math.cos(t * 1.1 + k * 0.7) * 0.05; });

    // ---- S1-S3 naive towers
    const naiveOn = t < T0(4);
    naive.visible = naiveOn;
    naiveT.forEach((n, k) => {
      const rise = prog(t, T0(1) + 0.2 + k * 0.25, 1.4, ease.out);
      const sink = prog(t, T0(3) + 0.2, D(3) - 0.4, ease.inOut);
      n.g.scale.y = Math.max(0.01, rise);
      n.g.position.y = -4.5 * sink * (k ? 1 : 1.3);
      n.g.rotation.z = n.tilt[0] * sink + (sink > 0 && sink < 1 ? Math.sin(t * 25 + k) * 0.006 : 0); n.g.rotation.x = n.tilt[1] * sink;
      n.cr.visible = t >= T0(3) + 0.6; n.cr.scale.setScalar(Math.max(0.01, prog(t, T0(3) + 0.6 + k * 0.15, 0.6)));
    });
    siteCrowd.forEach((p, n) => { p.visible = t < T0(4); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const run = t < T0(3) ? t * (1.5 + (n % 4) * 0.4) : T0(3) * (1.5 + (n % 4) * 0.4) + (t - T0(3)) * (5 + (n % 3)); p.position.x = -55 + (((x0 + 55) + run * (n % 2 ? 1 : -1)) % 110 + 110) % 110; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    showPop(bubOh, t, T0(3) + 1.4, T0(4));
    dust.forEach(d => { const on = between(t, T0(2), T0(4)); d.m.visible = on; if (!on) return; const n = naiveT[d.k], w = d.k ? 5 : 8; const u = ((t - T0(2)) * 0.7 + d.ph) % 1;
      d.m.position.set(n.g.position.x + Math.cos(d.a) * (w + u * 6), 0.5 + u * 3, naive.children[d.k].position.z + Math.sin(d.a) * (w + u * 6)); d.m.scale.setScalar(0.6 + u * 2.2); });

    // ---- S4 dig out the soil, lay sand layers; S5 groundwater falls -> cracks
    const cut = between(t, T0(4), T0(6));
    pitFront.visible = !cut;
    const dig = prog(t, T0(4) + 0.1, 1.2, ease.inOut);
    soil.visible = t < T0(4) + 1.3; soil.scale.y = Math.max(0.01, 1 - dig); soil.position.y = PITB;
    const lay0 = T0(4) + 1.4, lstep = (D(4) - 1.6) / NL;
    layers.forEach((m, i) => {
      const k = t < T0(4) ? 0 : prog(t, lay0 + i * lstep, lstep * 0.8, ease.out);
      m.visible = k > 0.01; m.scale.y = Math.max(0.01, k); m.position.y = PITB + i * LH;
      const flash = t >= lay0 + i * lstep + lstep * 0.6 ? Math.max(0, 1 - (t - (lay0 + i * lstep + lstep * 0.6)) / 0.5) : 0;
      m.material.emissiveIntensity = t < T0(5) ? 0.9 * flash : 0;
    });
    const sandTop = PITB + LH * layers.reduce((a, m) => a + (m.visible ? m.scale.y : 0), 0);
    pitWorkers.forEach((p, n) => {
      p.visible = between(t, T0(4), T0(4) + 1.6);
      const u = ((t - T0(4)) * 0.6 + n / 18) % 1, side = n % 2 ? 1 : -1;
      p.position.set(-PX + 6 + (n * 13) % (2 * PX - 12), PITB * dig + Math.abs(Math.sin(t * 9 + n)) * 0.15, PZ - 4 - (n % 3) * 7 - u * 4);
    });
    tampers.forEach((g, n) => {
      g.visible = between(t, lay0 - 0.2, T0(6));
      g.position.set(-45 + n * 10, sandTop + Math.abs(Math.sin(t * 10 + n * 0.8)) * 0.5, PZ - 5 - (n % 3) * 3);
    });
    // groundwater level: S4 steady, S5 drops then sags
    let gl = -9.5;
    if (t >= T0(5)) gl = -7 - 9 * prog(t, T0(5) + 1.0, 1.8, ease.inOut);
    gwDeep.visible = cut && t >= T0(5);
    const gbot = PITB - 0.01; gw.visible = cut && t >= T0(5) && gl > gbot + 0.05; gw.scale.y = Math.max(0.01, gl - gbot); gw.position.set(0, (gl + gbot) / 2, 0);
    const dbot = PITB - 12; gwDeep.scale.y = Math.max(0.01, gl - dbot); gwDeep.position.set(0, (gl + dbot) / 2, PZ + 4.4);
    bubbles.forEach(b => { b.m.visible = cut && t >= T0(5); if (!b.m.visible) return; const u = (t * b.v * 0.25 + b.ph) % 1; b.m.position.set(b.x + Math.sin(t * 2 + b.ph * 9) * 0.4, (PITB - 12) + u * (gl - (PITB - 12)), PZ + 4.7); });
    cracks.visible = t >= T0(5) + 1.6 && t < T0(6); cracks.scale.y = Math.max(0.01, prog(t, T0(5) + 1.6, 0.8, ease.out));
    layers.forEach((m, i) => { if (between(t, T0(5), T0(6))) { const dry = prog(t, T0(5) + 1.2, 1.0); m.scale.y = 1 - 0.06 * dry * (i / NL); } });

    // ---- S7 moat floods (covers retreat in a ring), causeway appears
    const moatK = k => prog(t, T0(7) + 0.15 + k * 0.42, 0.75, ease.inOut);
    covers.forEach((g, k) => { const s = 1 - moatK(k); g.visible = s > 0.002; if (g.userData.axis === 'x') g.scale.x = Math.max(0.002, s); else g.scale.z = Math.max(0.002, s); });
    water.visible = t >= T0(7);
    water.position.y = t < T0(8) ? lerp(FLOOR + 0.5, WL - 0.6, prog(t, T0(7), 2.2, ease.out)) : lerp(WL - 0.6, WL, prog(t, T0(8) + 0.3, D(8)));
    causeway.visible = t >= T0(7) + 1.9;
    if (causeway.visible) causeway.scale.y = Math.max(0.01, prog(t, T0(7) + 1.9, 0.6, ease.back));
    walkway.visible = t >= T0(9);

    // ---- S8 rain + ripples
    const rainOn = between(t, T0(8), T0(9));
    rain.visible = rainOn;
    if (rainOn) { for (let k = 0; k < NR; k++) { const [x, z, ph] = rainSeed[k]; const y = 30 - (((t * 26 + ph * 30) % 30)); _o.position.set(x + y * 0.08, y, z); _o.rotation.set(0, 0, 0.08); _o.scale.set(1, 1, 1); _o.updateMatrix(); rain.setMatrixAt(k, _o.matrix); } rain.instanceMatrix.needsUpdate = true; }
    ripples.forEach(r => { r.m.visible = rainOn; if (!rainOn) return; const u = ((t * 1.3 + r.ph) % 1); r.m.position.set(r.x, water.position.y + 0.05, r.z); r.m.scale.setScalar(0.3 + u * 2.4); });
    ripMat.opacity = 0.7;

    // ---- S9 platform rises from the moat spoil; baskets of sand
    const plat = t < T0(9) ? 0 : prog(t, T0(9) + 0.3, D(9) - 0.4, ease.inOut);
    temple.visible = t >= T0(9);
    tier1.scale.y = Math.max(0.01, plat);
    const full = t >= T0(14);
    gallery.visible = tier2.visible = tier3.visible = full; encl.visible = full;
    carriers.forEach(c => {
      c.g.visible = between(t, T0(9), T0(10));
      if (!c.g.visible) return;
      const u = ((t - T0(9)) * 0.16 + c.ph) % 1, go = u < 0.5, k = go ? u * 2 : (1 - u) * 2;
      c.g.position.set(c.x + Math.sin(c.ph * 20) * 1.5, Math.abs(Math.sin(t * 9 + c.ph * 30)) * 0.12, lerp(IZ - 3, PZ + 2, k));
      c.g.rotation.y = go ? Math.PI : 0; c.basket.visible = go;
    });

    // ---- S10-S13 quarry, rafts, pile
    quarryWorkers.forEach((p, n) => (p.position.y = (n < 11 ? 6 : 0.3) + Math.abs(Math.sin(t * 8 + n)) * 0.18));
    rafts.forEach((r, k) => {
      const s = raftS(k, t), p = raftPos(s);
      r.g.position.set(p.x, 0.05 + Math.sin(t * 2 + k) * 0.06, p.z); r.g.rotation.y = cang; r.g.rotation.x = Math.sin(t * 1.7 + k) * 0.02;
      const pu = r.g.userData; pu.pole.rotation.z = Math.sin(t * 1.6 + k) * 0.25; pu.poler.rotation.y = Math.sin(t * 1.6 + k) * 0.2;
      pu.block.visible = k !== 0 || t >= T0(11) + 0.45;
    });
    // hoist at the landing: block lowered onto raft 0 during S11
    const r0 = rafts[0].g.position, hk = prog(t, T0(11) - 0.2, 0.65, ease.inOut);
    const hp = V3(r0.x + cdir.x * 0.4, lerp(4.2, 0.8, hk), r0.z + cdir.z * 0.4);
    const hoistOn = between(t, T0(10), T0(11) + 0.45);
    hoistBlock.visible = hoistRope.visible = hoistOn; sheerA.visible = sheerB.visible = t < T0(12) + 1;
    hoistBlock.position.set(hp.x, hp.y - 0.375, hp.z); hoistBlock.rotation.y = cang;
    const ap = V3(C1.x + cdir.x * 0.4, 7.5, C1.z + cdir.z * 0.4);
    setRod(hoistRope, V3(hp.x, hp.y + 0.375, hp.z), ap);
    setRod(sheerA, C1.clone().addScaledVector(cside, 6.2).addScaledVector(cdir, -1), ap); setRod(sheerB, C1.clone().addScaledVector(cside, -6.2).addScaledVector(cdir, -1), ap);
    // pile grows (S13): instanced count + a few blocks dropping in
    const pk = t < T0(13) ? 0.25 : lerp(0.25, 1, prog(t, T0(13) + 0.2, D(13) - 0.5, ease.inOut));
    pileM.count = Math.max(1, Math.floor(pileList.length * pk));
    pileFall.visible = between(t, T0(13), T0(14));
    if (pileFall.visible) { for (let k = 0; k < 12; k++) { const tgt = pileList[Math.min(pileList.length - 1, pileM.count + k)]; const u = ((t - T0(13)) * 1.6 + k / 12) % 1; _o.position.set(tgt.p[0], tgt.p[1] + (1 - u) * 9, tgt.p[2]); _o.rotation.set(0, 0, (1 - u) * 1.2); _o.scale.set(1, 1, 1); _o.updateMatrix(); pileFall.setMatrixAt(k, _o.matrix); } pileFall.instanceMatrix.needsUpdate = true; }
    landingWorkers.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.15));
    car.visible = carBlock.visible = between(t, T0(13), T0(14));
    if (car.visible) { const k = popK(t, (W.at(/^car$/) ?? T0(13) + 2.6) - 0.3); car.scale.setScalar(Math.max(0.01, k)); car.visible = k > 0.01; }

    // ---- S15 laterite core, sandstone skin slides on
    panels.forEach(p => {
      const order = (p.i + p.row * 3) / (NPX + 3);
      const k = t < T0(15) ? 0 : prog(t, T0(15) + 1.9 + order * 1.6, 0.5, ease.out);
      p.g.visible = k > 0.01 || t >= T0(16);
      const kk = t >= T0(16) ? 1 : k;
      p.g.position.copy(p.g.userData.home).add(V3(0, (1 - kk) * 7, (1 - kk) * 1.5)); p.g.rotation.x = -(1 - kk) * 0.5;
    });

    // ---- S16 peg-hole lift
    work.visible = between(t, T0(16), T0(17));
    const lk = prog(t, T0(16) + 0.4, D(16) - 0.6, ease.inOut);
    const target = V3((3 - 3.5) * 1.65, 2 * 0.76 + 0.75, 0), lifted = V3(-1.0, 3.9, 0.4);
    const bp = lk < 0.55 ? V3(-3.2, 0.75, 1.4).lerp(lifted, ease.inOut(lk / 0.55)) : lifted.clone().lerp(target, ease.inOut((lk - 0.55) / 0.45));
    pegBlock.position.copy(bp); pegBlock.rotation.y = 0;
    pegs.forEach((pg, k) => { pg.position.z = 0.41 + 0.25 * prog(t, T0(16) + 0.1, 0.35, ease.out); });
    ropes.forEach((r, k) => setRod(r, V3(bp.x + (k ? 0.45 : -0.45), bp.y - 0.25, bp.z + 0.75), apex));
    pullers.forEach((p, k) => { p.rotation.z = 0.25 + Math.sin(t * 6 + k) * 0.08; p.position.x = -4.6 - k * 0.9 - lk * 1.2; });

    // ---- S17 Gus in the moat
    let gOn = false;
    const wy = water.position.y;
    if (between(t, T0(17), T0(18))) {
      gOn = true; const k = prog(t, T0(17), 1.1, ease.out);
      const swim = Math.max(0, t - T0(17) - 1.1);
      gus.position.set(GZ.x + lerp(-14, 0, k) + Math.sin(swim * 1.3) * 0.8, wy + lerp(9, -0.35, k) + (k >= 1 ? Math.sin(t * 5) * 0.08 : 0), GZ.z + lerp(-10, 0, k));
      gus.rotation.set(Math.sin(t * 9) * 0.06 * (k >= 1), 0.6 + Math.sin(swim * 1.3) * 0.3, k < 1 ? -0.2 : Math.sin(t * 7) * 0.08);
      gus.userData.flap(t, true);
    } else if (t >= T0(21) - 0.2) {
      gOn = true; const top = towers[4].g.position, k = prog(t, T0(21) - 0.2, 1.4, ease.out);
      gus.position.set(top.x + lerp(-26, 0.2, k), TOPY + 42 + lerp(18, 0.15, k), top.z + lerp(24, 0.2, k));
      gus.rotation.set(0, k < 1 ? 0.6 : 0.4 + Math.sin(t * 2) * 0.2, 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    const splashOn = between(t, T0(17) + 1.0, T0(18));
    drops.forEach(d => { d.m.visible = splashOn; if (!splashOn) return; const u = ((t * 1.4 + d.ph) % 1); const r = u * d.v * 1.2; d.m.position.set(gus.position.x + Math.cos(d.a) * r, wy + 0.2 + Math.sin(u * Math.PI) * (1.2 + d.v * 0.4), gus.position.z + Math.sin(d.a) * r); });
    gusRip.forEach((m, k) => { m.visible = splashOn; if (!splashOn) return; const u = ((t * 0.8 + k / 4) % 1); m.position.set(gus.position.x, wy + 0.06, gus.position.z); m.scale.setScalar(0.6 + u * 4); });
    bankFolk.forEach((p, k) => { p.visible = between(t, T0(17), T0(18)); p.position.y = -1.0 + Math.abs(Math.sin(t * 6 + k)) * 0.25 * (t > T0(17) + 1.6); });
    showPop(bubSpa, t, T0(17) + 1.6, T0(18));

    // ---- S18 lotus towers grow
    towers.forEach((tw, k) => {
      const k2 = t < T0(18) ? 0 : prog(t, T0(18) + 0.4 + (tw.center ? 1.5 : k * 0.3), tw.center ? 2.2 : 1.3, ease.out);
      tw.g.visible = k2 > 0.01; tw.g.scale.set(1, Math.max(0.01, k2), 1);
    });

    // ---- S19-S21 tourists on the causeway
    tourists.forEach((r, n) => { r.p.visible = t >= T0(19); const z = IZ - 18 + ((r.z0 + r.v * t) % 80 + 80) % 80; r.p.position.set(r.x, 0.6 + Math.abs(Math.sin(t * 7 + n)) * 0.08, z); });

    // ---- overlays: place after the camera for this frame is set; keep out of the caption band
    dir.apply(t); camera.updateMatrixWorld();
    if (!PP) PP = pinPlan();
    PP.forEach(([s, a, b, ny, frac]) => { s.visible = t >= a && t < b; if (s.visible) hud(camera, s, 0, ny, frac * Math.max(0.001, popK(t, a))); });
    bubOh.position.set(-3, 33, 4);
    bubSpa.position.set(gus.position.x - 0.6, gus.position.y + 2.4, gus.position.z);
    bubNext.position.set(gus.position.x - 0.4, gus.position.y + 2.2, gus.position.z);
    showPop(bubNext, t, T0(21) + 0.7, 1e9);
    [bubOh, bubSpa, bubNext].forEach(b => { if (b.visible) bandGuard(camera, b); });
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const mv = (a, b, u, e = ease.cruise) => { const k = e(u); return a.map((v, i) => lerp(v, b[i], k)); };
  const tp = V3(0, TOPY + 42, 0);
  dir
    // S0 hook: race down the village road between palms, stilt houses, carts and villagers
    .follow(0, (t, u) => ({ pos: mv([-470, 2.6, RZ + 1.5], [-262, 6.5, RZ - 0.5], u, ease.linear), look: mv([-430, 3.2, RZ + 0.5], [-120, 6, RZ - 18], u, ease.inOut) }))
    // S1 naive towers rise
    .add({ t0: T0(1), from: { pos: [-70, 6, 78], look: [0, 10, 0] }, to: { pos: [-40, 14, 56], look: [0, 12, 0] }, push: 0.06, drift: 0.4 })
    // S2-S3 towers sink and crack
    .follow(T0(2), (t, u) => { const sh = t > T0(3) + 0.2 ? 0.25 : 0; const x = lerp(-48, 40, ease.cruise(u)); return { pos: [x + Math.sin(t * 31) * sh, 2.4 + u * 3 + Math.sin(t * 27) * sh, 50 - u * 6], look: [x * 0.35, 8 + u * 2, 0] }; })
    // S4 cutaway: soil out, sand layers in
    .add({ t0: T0(4), from: { pos: [-34, -5, PZ + 22], look: [-22, -7.5, PZ] }, to: { pos: [22, -4, PZ + 15], look: [30, -6.5, PZ] }, push: 0, drift: 0.1 })
    // S5 groundwater drops
    .add({ t0: T0(5), from: { pos: [48, -9, PZ + 18], look: [36, -10, PZ] }, to: { pos: [-16, -6, PZ + 14], look: [-26, -8, PZ] }, push: 0, drift: 0.1 })
    // S6-S7 pull up and back: the moat fills in a ring
    .follow(T0(6), (t, u) => { const k = ease.inOut(u), x = lerp(-200, 120, ease.cruise(u)); return { pos: [x, lerp(7, 30, k * k), OZ + lerp(16, 40, k * k)], look: [x + 40, lerp(1, -2, k), lerp(OZ - 20, IZ - 30, k)] }; })
    // S8 rain over the moat
    .add({ t0: T0(8), from: { pos: [-40, 2.2, IZ + 40], look: [10, 0, IZ + 8] }, to: { pos: [40, 3.4, IZ + 34], look: [60, 2, IZ - 10] }, push: 0, drift: 0.2 })
    // S9 basket chain builds the platform
    .add({ t0: T0(9), from: { pos: [-48, 3.2, IZ - 2], look: [-20, 2, PZ] }, to: { pos: [-28, 7, PZ + 30], look: [10, 2.5, PZ - 10] }, push: 0, drift: 0.3 })
    // S10 skim the jungle toward the quarry
    .follow(T0(10), (t, u) => ({ pos: mv([Q.x + 210, 17, Q.z + 200], [Q.x + 52, 11, Q.z + 72], u), look: mv([Q.x + 60, 6, Q.z + 40], [Q.x - 4, 5, Q.z - 14], u) }));
  // S11-S12 ride along with the first raft down the canal
  dir.follow(T0(11), (t, u) => {
    const p = rafts[0].g.position, k = clamp((t - T0(11)) / 1.0);
    const back = lerp(4, 11, k), side = lerp(5, 7.5, k), up = lerp(3.0, 4.2, k);
    return { pos: [p.x - cdir.x * back + cside.x * side, up, p.z - cdir.z * back + cside.z * side], look: [p.x + cdir.x * 7, 0.8, p.z + cdir.z * 7] };
  });
  dir
    // S13 the landing pile + small car
    .add({ t0: T0(13), orbit: { center: [PL.x, 0, PL.z], radius: 19, radius2: 13, height: 6, height2: 4, a0: Math.atan2(-cside.x, -cside.z) + 0.9, a1: Math.atan2(-cside.x, -cside.z) - 0.25, lookY: 1.8 }, push: 0 })
    // S14-S15 along the tier-2 wall: laterite core, then the sandstone skin slides on
    .add({ t0: T0(14), from: { pos: [-44, T2Y + 5.5, C2Z + 8.5], look: [-22, T2Y + 3, C2Z] }, to: { pos: [6, T2Y + 5.5, C2Z + 9.5], look: [26, T2Y + 3, C2Z] }, push: 0, drift: 0.1 })
    // S16 macro on the peg holes
    .add({ t0: T0(16), from: { pos: [WA.x + 3.6, 2.0, WA.z + 5.0], look: [WA.x + 2.6, 0.6, WA.z + 2.6] }, to: { pos: [WA.x + 1.0, 3.4, WA.z + 5.4], look: [WA.x - 1.0, 3.0, WA.z + 0.4] }, push: 0, drift: 0.2, ease: ease.inOut })
    // S17 Gus in the moat, temple behind
    .add({ t0: T0(17), from: { pos: [GZ.x + 13, 3.6, GZ.z + 13], look: [GZ.x - 2, 1.0, GZ.z - 3] }, to: { pos: [GZ.x + 4.5, 0.6, GZ.z + 6], look: [GZ.x, 0.6, GZ.z] }, push: 0, drift: 0.35 })
    // S18 the lotus towers grow
    .add({ t0: T0(18), orbit: { center: [0, TOPY, 0], radius: 44, radius2: 34, height: 3, height2: 22, a0: 1.1, a1: -0.8, lookY: 15 }, push: 0 })
    // S19 the whole complex
    .add({ t0: T0(19), from: { pos: [9, 3.2, OZ + 12], look: [0, 6, IZ - 10] }, to: { pos: [7, 5.5, IZ + 2], look: [0, 22, 0] }, push: 0, drift: 0.15 })
    // S20-S21 golden-hour reveal, ending on Gus atop the central tower
    .add({ t0: T0(20), from: { pos: [-70, 12, OZ + 10], look: [0, 28, 0] }, to: { pos: [tp.x + 13, tp.y + 2, tp.z + 16], look: [tp.x, tp.y - 1.5, tp.z] }, ease: ease.inOut, push: 0, drift: 0.35 });
  // keep the last shot moving after the reveal lands
  const _apply = dir.apply.bind(dir);
  dir.apply = t => { const i = _apply(t); if (t > T0(21) + 0.4) { const a = (t - T0(21) - 0.4) * 0.22; const c = tp.clone().setY(tp.y - 1.5), r = camera.position.clone().sub(c).applyAxisAngle(V3(0, 1, 0), a); camera.position.copy(c).add(r); camera.lookAt(c); } return i; };

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(6), T0(11), T0(14), W.at(/^200$/), W.at(/^half$/), W.at(/^30$/), W.at(/^90$/), W.at(/^40$/), W.at(/^10$/), W.at(/^65$/), T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  pinPlan().forEach(([, a]) => a != null && sfx.push({ t: a, type: 'pop' }));
  [T0(3) + 1.4, T0(17) + 1.6, T0(21) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < NL; i++) sfx.push({ t: T0(4) + 1.4 + (i + 0.8) * (D(4) - 1.6) / NL, type: 'thud' });
  sfx.push({ t: T0(3) + 0.3, type: 'thud' }, { t: T0(7) + 0.2, type: 'ding' }, { t: T0(11) + 0.45, type: 'thud' }, { t: T1(16) - 0.3, type: 'thud' }, { t: T0(18) + 3.6, type: 'ding' });

  // labels and bubbles draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // visibility checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; temple.traverse(o => o.isMesh && !o.isInstancedMesh && occ.push(o)); encl.traverse(o => o.isMesh && occ.push(o));
  [[[GZ.x + 4.5, 0.6, GZ.z + 6], [GZ.x, 0.6, GZ.z], 'S17'], [[tp.x + 13, tp.y + 2, tp.z + 16], [tp.x, tp.y, tp.z], 'S20'], [[WA.x + 1.4, 3.6, WA.z + 5], [WA.x - 0.8, 2.6, WA.z], 'S16']]
    .forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b, 0.5)) console.error('blocked shot', n); });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
