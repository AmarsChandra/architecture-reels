// Seattle Central Library — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { GH, SX0, SX1, groundY, AVE4, AVE5, NAIVE, PLAT, STACK, instBoxes, instSegs, growSegs, skinFaces, facesGeo, diamondSegs, meshTexture, withFollow, liveLabel, alongPath, pathLen, bus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w.toLowerCase())) || {}).s;
  const occ = [];   // meshes that may block close shots

  // ---------------- ground: low 4th Ave (west), slope across the block, high 5th Ave (east) ----------------
  const groundMat = kit.mat(0xd9d2c4);
  kit.plane(scene, [1400, 1600], 0xd9d2c4, [SX0 - 700, 0, 0]);
  const hi = kit.plane(scene, [1400, 1600], 0xd9d2c4, [SX1 + 700, GH, 0]);
  const slopeG = new THREE.Group(); slopeG.position.set((SX0 + SX1) / 2, GH / 2, 0); slopeG.rotation.z = Math.atan2(GH, SX1 - SX0); scene.add(slopeG);
  const LS = Math.hypot(GH, SX1 - SX0);
  kit.plane(slopeG, [LS + 0.4, 1600], 0xd9d2c4, [0, 0, 0]);
  // a cliff face under the high side so the edge never shows a gap
  kit.box(scene, [1400, GH, 1600], 0xcfc6b5, [SX1 + 700.2, 0, 0]);
  // roads
  const road = 0x7f8388, walk = 0xe9e3d6;
  kit.plane(scene, [14, 1600], road, [AVE4, 0.03, 0]);
  kit.plane(scene, [14, 1600], road, [AVE5, GH + 0.03, 0]);
  for (const x of [AVE4 + 9, AVE4 - 9]) kit.plane(scene, [4, 1600], walk, [x, 0.05, 0]);
  for (const x of [AVE5 + 9, AVE5 - 9]) kit.plane(scene, [4, 1600], walk, [x, GH + 0.05, 0]);
  const XS = [-56, 56];
  for (const z of [-56, 56]) {
    kit.plane(scene, [700, 12], road, [SX0 - 350 + 0.0, 0.035, z]);
    kit.plane(scene, [700, 12], road, [SX1 + 350, GH + 0.035, z]);
    kit.plane(slopeG, [LS + 0.4, 12], road, [0, 0.035, z]);
  }
  // lane dashes on the avenues (detail for low shots)
  const dashes = [];
  for (let z = -700; z < 700; z += 9) { dashes.push({ p: [AVE4, 0.06, z], s: [0.3, 0.04, 4] }); dashes.push({ p: [AVE5, GH + 0.06, z], s: [0.3, 0.04, 4] }); }
  instBoxes(scene, kit.mat(0xf6f1e4, { unique: true }), dashes, false);
  // street trees + lamp posts along the avenues
  for (let z = -300; z < 300; z += 16) {
    if (Math.abs(Math.abs(z) - 56) < 9) continue;
    kit.tree(scene, [AVE4 - 10.5, 0, z], 1.2); kit.tree(scene, [AVE5 + 10.5, GH, z + 8], 1.2);
  }

  // ---------------- downtown Seattle around the block ----------------
  const cityParts = [];
  const zBands = [[-420, -64], [-48, 48], [64, 420]];
  zBands.forEach(([z0, z1], k) => {
    cityParts.push(kit.city(scene, [-420, z0, -58, z1], { seed: 11 + k, minH: 14, maxH: 95, cell: 22, fill: 0.85 }));
    const e = kit.city(scene, [58, z0, 420, z1], { seed: 21 + k, minH: 18, maxH: 140, cell: 22, fill: 0.85 }); e.position.y = GH; cityParts.push(e);
  });
  for (const [z0, z1] of [[-420, -64], [64, 420]]) {
    const c = kit.city(scene, [-36, z0, 36, z1], { seed: 33 + z0, minH: 14, maxH: 90, cell: 24, fill: 0.85 });
    c.children.forEach(b => (b.position.y += groundY(b.position.x - 10))); cityParts.push(c);
  }
  // Elliott Bay to the west, a Space Needle silhouette to the north
  kit.water(scene, [900, 1800], [-880, 0.2, 0]);
  const needle = new THREE.Group(); needle.position.set(-330, 0, -620); scene.add(needle);
  for (const a of [0, 2.1, 4.2]) kit.rod(needle, [Math.cos(a) * 9, 0, Math.sin(a) * 9], [0, 150, 0], 1.3, 0xefeae0);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(20, 9, 8, 20), kit.mat(0xefeae0)); disc.position.y = 156; needle.add(disc);
  kit.rod(needle, [0, 160, 0], [0, 190, 0], 0.8, 0xefeae0);

  // ---------------- traffic + pedestrians ----------------
  const traffic = [], rC = rng(5);
  for (let n = 0; n < 44; n++) {
    const ave = n % 2, lane = (n >> 1) % 2, x = (ave ? AVE5 : AVE4) + (lane ? 3 : -3), y = ave ? GH : 0, v = (lane ? 1 : -1) * (12 + rC() * 5);
    const g = n % 9 === 0 ? bus(kit, scene, n % 2 ? 0x2f6fb3 : 0x2e8b57) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    g.rotation.y = v > 0 ? -Math.PI / 2 : Math.PI / 2; traffic.push({ g, x, y, v, z0: rC() * 1200 });
  }
  const cross = [];
  for (let n = 0; n < 12; n++) { const z = (n % 2 ? 56 : -56) + (n % 4 < 2 ? 3 : -3), v = (n % 4 < 2 ? 1 : -1) * (9 + n % 3);
    const g = kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length]); cross.push({ g, z, v, x0: n * 61 }); }
  const peds = [];
  for (let n = 0; n < 70; n++) { const ave = n % 2, side = (n >> 1) % 2; peds.push({ p: kit.person(scene, [0, 0, 0]), x: (ave ? AVE5 : AVE4) + (side ? 9 : -9) + ((n * 7) % 3 - 1) * 0.6, y: ave ? GH : 0, v: (n % 3 ? 1 : -1) * (1.2 + (n % 5) * 0.15), z0: n * 17.3 }); }
  let quake = 0;   // earthquake amplitude (set in the timeline)
  on(t => {
    const j = quake * 0.12;
    traffic.forEach(c => { c.g.position.set(c.x + Math.sin(t * 41 + c.z0) * j, c.y + Math.abs(Math.sin(t * 37 + c.z0)) * j, -600 + (((c.z0 + c.v * t) % 1200) + 1200) % 1200); });
    cross.forEach(c => { const x = -300 + (((c.x0 + c.v * t) % 600) + 600) % 600; c.g.position.set(x, groundY(x), c.z); c.g.rotation.set(0, c.v > 0 ? 0 : Math.PI, (c.v > 0 ? 1 : -1) * (x > SX0 && x < SX1 ? Math.atan2(GH, SX1 - SX0) : 0)); });
    peds.forEach(q => { q.p.position.set(q.x, q.y + Math.abs(Math.sin(t * 7 + q.z0)) * 0.08, -300 + (((q.z0 + q.v * t) % 600) + 600) % 600); });
  });

  // ---------------- S0: books rain onto the empty block ----------------
  const NB = 240, rB = rng(19), bookList = [], bookCols = [0xd8443a, 0x2f6fb3, 0xf2c14e, 0x6cc3a0, 0x8b5a3c, 0x9b7fd1, 0xf4efe2, 0x3a3f47];
  const heap = new Map();
  for (let n = 0; n < NB; n++) {
    const x = -22 + rB() * 44, z = -26 + rB() * 52, cell = `${Math.round(x / 4)},${Math.round(z / 4)}`, lay = heap.get(cell) || 0; heap.set(cell, lay + 1);
    bookList.push({ x, z, y: groundY(x) + 0.7 + lay * 1.4, ry: rB() * 6.3, t0: 0.05 + (n / NB) * 2.8 + rB() * 0.3, spin: rB() * 4 + 2, c: bookCols[n % bookCols.length] });
  }
  const bookMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 1.4, 2.8), kit.mat(0xffffff, { unique: true }), NB);
  bookList.forEach((b, i) => bookMesh.setColorAt(i, new THREE.Color(b.c))); bookMesh.castShadow = true; bookMesh.frustumCulled = false; scene.add(bookMesh);
  const _d = new THREE.Object3D();
  on(t => {
    bookMesh.visible = t < T0(1) + 0.6;
    if (!bookMesh.visible) return;
    const sink = prog(t, T0(1), 0.6, ease.in);
    bookList.forEach((b, i) => {
      const k = prog(t, b.t0, 0.9, ease.in), y = lerp(42, b.y, k) - sink * 10;
      _d.position.set(b.x, t < b.t0 ? -50 : y, b.z);
      _d.rotation.set(k < 1 ? t * b.spin : 0, b.ry + (k < 1 ? t * 2 : 0), k < 1 ? t * b.spin * 0.7 : 0); _d.scale.setScalar(1); _d.updateMatrix(); bookMesh.setMatrixAt(i, _d.matrix);
    });
    bookMesh.instanceMatrix.needsUpdate = true;
  });

  // ---------------- S1-S3: the naive box (11 identical floors) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const nw = NAIVE.x1 - NAIVE.x0, nd = NAIVE.z1 - NAIVE.z0;
  const naiveGlass = kit.mat(0x9cc3d8, { unique: true, transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.3 });
  const slabs = [];
  for (let f = 0; f < NAIVE.floors; f++) {
    const g = new THREE.Group(); g.position.y = f * NAIVE.fh; naive.add(g);
    kit.box(g, [nw, 0.8, nd], 0xd9d4cb, [0, 0, 0]);
    const gl = kit.box(g, [nw - 0.4, NAIVE.fh - 0.8, nd - 0.4], 0, [0, 0.8, 0], { material: naiveGlass }); gl.castShadow = false;
    for (let x = NAIVE.x0 + 4; x < NAIVE.x1; x += 4) for (const z of [NAIVE.z0 + 0.1, NAIVE.z1 - 0.1]) kit.box(g, [0.3, NAIVE.fh - 0.8, 0.3], 0x5b6168, [x, 0.8, z]);
    for (let z = NAIVE.z0 + 4; z < NAIVE.z1; z += 4) for (const x of [NAIVE.x0 + 0.1, NAIVE.x1 - 0.1]) kit.box(g, [0.3, NAIVE.fh - 0.8, 0.3], 0x5b6168, [x, 0.8, z]);
    slabs.push(g);
  }
  kit.box(naive, [nw, 0.8, nd], 0xd9d4cb, [0, NAIVE.floors * NAIVE.fh, 0]);
  const naiveTop = naive.children[naive.children.length - 1];
  // cramped interior: identical shelf rows on every floor, packed readers on floor 3
  const shelfL = [], shelfB = [], shelfC = [], rS = rng(3);
  for (let f = 0; f < NAIVE.floors; f++) for (let x = NAIVE.x0 + 3; x < NAIVE.x1 - 2; x += 2.6) {
    shelfL.push({ p: [x, f * NAIVE.fh + 0.4 + 1.2, 0], s: [0.7, 2.4, nd - 10] });
    for (let k = 0; k < 3; k++) { shelfB.push({ p: [x, f * NAIVE.fh + 0.4 + 0.5 + k * 0.75, 0], s: [0.78, 0.5, nd - 10.4] }); shelfC.push(bookCols[Math.floor(rS() * bookCols.length)]); }
  }
  const naiveShelves = new THREE.Group(); naive.add(naiveShelves);
  instBoxes(naiveShelves, kit.mat(0x8b6b4a, { unique: true }), shelfL, false);
  instBoxes(naiveShelves, kit.mat(0xffffff, { unique: true }), shelfB, false, shelfC);
  const squeezed = [];
  for (let n = 0; n < 40; n++) { const x = NAIVE.x0 + 4.3 + (n % 20) * 2.6, z = -14 + Math.floor(n / 20) * 26 + ((n * 7) % 5 - 2); squeezed.push(kit.person(naive, [x, 2 * NAIVE.fh + 0.4, z])); }
  const cramB = [kit.bubble(scene, 'No room!', [0, 0, 0], 3), kit.bubble(scene, 'Where do I sit?', [0, 0, 0], 3)];
  cramB.forEach(b => (b.visible = false));
  const floorsLbl = liveLabel(scene, [0, 0, 0], 4, { maxChars: 9 }); floorsLbl.visible = false;

  // ---------------- the five platforms ----------------
  const plats = PLAT.map((p, i) => {
    const g = new THREE.Group(); scene.add(g);
    const m = kit.mat(p.color, { unique: true });
    const parts = {};
    const T = 0.8;   // slab thickness for the hollow books platform
    if (p.name === 'BOOKS') {
      parts.floor = kit.box(g, [1, T, 1], 0, [0, 0, 0], { material: m, center: true });
      parts.ceil = kit.box(g, [1, T, 1], 0, [0, 0, 0], { material: m, center: true });
      parts.walls = [0, 1, 2, 3].map(() => kit.box(g, [1, 1, 1], 0, [0, 0, 0], { material: m, center: true }));
    } else parts.solid = kit.box(g, [1, 1, 1], 0, [0, 0, 0], { material: m, center: true });
    // facade fins so the platforms read as floors
    const bands = kit.box(g, [1, 0.35, 1], 0x5b6168, [0, 0, 0], { center: true });
    const lbl = kit.label(scene, p.name, [0, 0, 0], 4); lbl.visible = false;
    return { ...p, g, m, parts, bands, lbl, T, rect: STACK.slice() };
  });
  plats.forEach(p => p.g.traverse(o => o.isMesh && occ.push(o)));
  const setRect = (p, r, dy = 0, dx = 0, dz = 0) => {
    p.rect = r;
    const [x0, x1, z0, z1] = r, cx = (x0 + x1) / 2 + dx, cz = (z0 + z1) / 2 + dz, w = x1 - x0, d = z1 - z0, h = p.y1 - p.y0, y0 = p.y0 + dy;
    if (p.parts.solid) { p.parts.solid.scale.set(w, h, d); p.parts.solid.position.set(cx, y0 + h / 2, cz); }
    else {
      const T = p.T;
      p.parts.floor.scale.set(w, T, d); p.parts.floor.position.set(cx, y0 + T / 2, cz);
      p.parts.ceil.scale.set(w, T, d); p.parts.ceil.position.set(cx, y0 + h - T / 2, cz);
      const [wn, we, ws, ww] = p.parts.walls, hh = h - 2 * T, yc = y0 + h / 2;
      wn.scale.set(w, hh, 0.6); wn.position.set(cx, yc, cz - d / 2 + 0.3);
      ws.scale.set(w, hh, 0.6); ws.position.set(cx, yc, cz + d / 2 - 0.3);
      we.scale.set(0.6, hh, d); we.position.set(cx + w / 2 - 0.3, yc, cz);
      ww.scale.set(0.6, hh, d); ww.position.set(cx - w / 2 + 0.3, yc, cz);
    }
    p.bands.scale.set(w + 0.3, 1, d + 0.3); p.bands.position.set(cx, y0 + h - 0.2, cz);
  };
  plats.forEach(p => setRect(p, STACK));
  const BOOKS = plats[3], OFFICES = plats[4];
  const books = BOOKS.fin;   // [-46, 24, -36, 44]

  // ---------------- in-between rooms (living room, mixing chamber, reading room) ----------------
  const rooms = new THREE.Group(); scene.add(rooms);
  const LR_Y = 12.5;
  const sofaM = kit.mat(0x6cc3a0, { unique: true }), tableM = kit.mat(0xf4efe2, { unique: true }), rugM = kit.mat(0xd9b8e0, { unique: true });
  kit.box(rooms, [26, 0.08, 22], 0, [-4, LR_Y, 2], { material: rugM });
  const furn = [];
  for (let n = 0; n < 8; n++) { const x = -20 + (n % 4) * 9, z = -14 + Math.floor(n / 4) * 26; furn.push(kit.box(rooms, [5, 0.9, 2], 0, [x, LR_Y, z], { material: sofaM })); }
  const tables = [];
  for (let n = 0; n < 6; n++) { const x = -24 + n * 4.2, z = 8; tables.push(kit.box(rooms, [3.2, 1.0, 1.6], 0, [x, LR_Y, z], { material: tableM })); }
  // chartreuse escalator from the living room up toward the books
  const escM = kit.mat(0xd9f03a, { unique: true, emissive: 0x9fbf10, emissiveIntensity: 0.25 });
  const escA = V3(10, LR_Y, -10), escB = V3(22, 24, -10);
  const esc = kit.rod(rooms, escA.toArray(), escB.toArray(), 1.0, 0, { material: escM });
  const loungers = [], readers = [];
  for (let n = 0; n < 26; n++) loungers.push(kit.person(rooms, [-22 + (n % 9) * 5 + ((n * 3) % 2), LR_Y, -18 + Math.floor(n / 9) * 14 + ((n * 5) % 3)]));
  for (let n = 0; n < 6; n++) readers.push(kit.person(rooms, [-24 + n * 4.2, LR_Y, 9.5]));
  // mixing chamber (computers) and reading room (tables) — small crowds
  const mix = kit.crowd(rooms, 14, [-18, -24, 28, 28], 29, 61);
  const reading = kit.crowd(rooms, 12, [-20, -26, 18, 26], 48, 71);
  const readTables = []; for (let n = 0; n < 6; n++) readTables.push(kit.box(rooms, [4, 0.9, 1.6], 0, [-16 + n * 6, 48, 0], { material: tableM }));
  rooms.traverse(o => o.isMesh && (o.castShadow = false));
  const lrLbl = kit.label(scene, 'LIVING ROOM', [0, 0, 0], 4); lrLbl.visible = false;

  // ---------------- skin: glass faces + diamond steel net (final shifted outlines) ----------------
  const rings = [];
  PLAT.forEach(p => { const r = p.fin; rings.push({ y: p.y0, r }, { y: p.y1, r }); });
  const faces = skinFaces(rings);
  const sunny = faces.filter(f => f.side === 2 || f.side === 3), shady = faces.filter(f => !(f.side === 2 || f.side === 3));
  const ordered = [...faces].sort((a, b) => a.y0 - b.y0);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa9cde0, transparent: true, opacity: 0.4, roughness: 0.08, metalness: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const flashMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c4, emissiveIntensity: 0.9, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const allG = facesGeo(ordered), shadyG = facesGeo(shady), sunnyG = facesGeo(sunny);
  const glassAll = new THREE.Mesh(allG.geo, glassMat); glassAll.renderOrder = 2; scene.add(glassAll);
  const glassFlash = new THREE.Mesh(allG.geo, flashMat); glassFlash.renderOrder = 3; scene.add(glassFlash);
  const glassShady = new THREE.Mesh(shadyG.geo, glassMat); glassShady.renderOrder = 2; scene.add(glassShady);
  const glassSunny = new THREE.Mesh(sunnyG.geo, glassMat); glassSunny.renderOrder = 2; scene.add(glassSunny);
  const mtex = meshTexture();
  const meshMat = new THREE.MeshStandardMaterial({ map: mtex, color: 0xf4f7f8, transparent: true, opacity: 0.9, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const meshSunny = new THREE.Mesh(sunnyG.geo, meshMat); meshSunny.renderOrder = 2; scene.add(meshSunny);
  const netSegs = diamondSegs(faces, 4.6, 0.34);
  const netMat = kit.mat(0x4f565e, { unique: true, metalness: 0.4, roughness: 0.45, emissive: 0xe8402f, emissiveIntensity: 0 });
  const net = instSegs(scene, netMat, netSegs, true);
  const netMax = Math.max(...netSegs.map(s => s.y));
  const paneCount = liveLabel(scene, [0, 0, 0], 4, { maxChars: 8 }); paneCount.visible = false;
  const paneLbl = kit.label(scene, 'GLASS PANES', [0, 0, 0], 4); paneLbl.visible = false;
  const netLbl = kit.label(scene, 'STEEL DIAMOND NET', [0, 0, 0], 4); netLbl.visible = false;
  const meshLbl = kit.label(scene, 'METAL MESH INSIDE', [0, 0, 0], 4); meshLbl.visible = false;
  const roof = kit.box(scene, [OFFICES.fin[1] - OFFICES.fin[0] + 0.6, 0.5, OFFICES.fin[3] - OFFICES.fin[2] + 0.6], 0x4f565e, [(OFFICES.fin[0] + OFFICES.fin[1]) / 2, 58, (OFFICES.fin[2] + OFFICES.fin[3]) / 2]);

  // ---------------- S7: cantilever dimension ----------------
  const dimY = BOOKS.y0 - 1.2, dimZ = 30;
  const dimRod = kit.rod(scene, [-30, dimY, dimZ], [books[0], dimY, dimZ], 0.35, 0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.8 }); dimRod.visible = false;
  const tick = [kit.rod(scene, [-30, dimY - 1.5, dimZ], [-30, dimY + 1.5, dimZ], 0.3, 0xffd23a), kit.rod(scene, [books[0], dimY - 1.5, dimZ], [books[0], dimY + 1.5, dimZ], 0.3, 0xffd23a)];
  tick.forEach(r => (r.visible = false));
  const lbl52 = kit.label(scene, '52 FT', [0, 0, 0], 4, { color: '#ffd23a' }); lbl52.visible = false;
  const safeB = kit.bubble(scene, 'Is that safe?!', [0, 0, 0], 3); safeB.visible = false;
  const lookers = []; for (let n = 0; n < 10; n++) lookers.push(kit.person(scene, [AVE4 + 9 + (n % 2) * 1.2, 0, 14 + n * 1.6]));
  const quakeLbl = kit.label(scene, 'EARTHQUAKE!', [0, 0, 0], 4, { color: '#ff4a2e', stroke: '#ffffff' }); quakeLbl.visible = false;

  // ---------------- S12-S13: sun rays + glare ----------------
  const rays = [], rayMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.0, depthWrite: false });
  tables.forEach((tb, n) => { const a = V3(tb.position.x - 70, LR_Y + 75, tb.position.z + 55), b = V3(tb.position.x, LR_Y + 1.2, tb.position.z);
    const r = kit.rod(scene, a.toArray(), b.toArray(), 0.9, 0, { material: rayMat }); r.renderOrder = 4; rays.push(r); });
  const glareB = [kit.bubble(scene, 'Too bright!', [0, 0, 0], 3), kit.bubble(scene, 'My eyes!', [0, 0, 0], 3)];
  glareB.forEach(b => (b.visible = false));
  const ahhB = kit.bubble(scene, 'Ahh, shade.', [0, 0, 0], 3); ahhB.visible = false;

  // ---------------- the book spiral (inside the books platform) ----------------
  const spiral = new THREE.Group(); scene.add(spiral);
  const SY0 = BOOKS.y0 + 0.8, SY1 = BOOKS.y1 - 3.2, inset0 = 3.5, step = 7.5;
  const sp = [];   // square spiral, going inward and up
  { let x = books[0] + inset0, z = books[2] + inset0, Lx = books[1] - books[0] - 2 * inset0, Lz = books[3] - books[2] - 2 * inset0;
    const lens = [Lx, Lz, Lx, Lz - step]; let k = 0, dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    sp.push([x, z]);
    let a = Lx, b = Lz - step, i = 0;
    const seq = [Lx, Lz, Lx]; let la = Lx - step, lb = Lz - step;
    while (true) { seq.push(lb); seq.push(la); la -= step; lb -= step; if (la < 8 || lb < 8) break; }
    seq.forEach((L, n) => { const [dx, dz] = dirs[n % 4]; x += dx * L; z += dz * L; sp.push([x, z]); });
  }
  const spTot = sp.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - sp[i][0], p[1] - sp[i][1]), 0);
  const spPts = []; { let acc = 0; sp.forEach((p, i) => { if (i) acc += Math.hypot(p[0] - sp[i - 1][0], p[1] - sp[i - 1][1]); spPts.push(V3(p[0], SY0 + (SY1 - SY0) * acc / spTot, p[1])); }); }
  const spCen = spPts.reduce((a, p) => a.add(p), V3(0, 0, 0)).multiplyScalar(1 / spPts.length);
  const rampL = [], caseL = [], caseB = [], caseC = [], rK = rng(8);
  const rampW = step - 0.6;
  for (let i = 0; i < spPts.length - 1; i++) {
    const A = spPts[i], B = spPts[i + 1], len = A.distanceTo(B), dx = (B.x - A.x) / len, dz = (B.z - A.z) / len;
    // inward normal = toward the spiral centre
    let nx = -dz, nz = dx; if ((spCen.x - A.x) * nx + (spCen.z - A.z) * nz < 0) { nx = -nx; nz = -nz; }
    for (let s = 0; s < len; s += 3) {
      const e = Math.min(len, s + 3), m = (s + e) / 2, p = A.clone().lerp(B, m / len), h = p.y - BOOKS.y0;
      rampL.push({ p: [p.x + nx * (rampW / 2 - step / 2 + 0.3), BOOKS.y0 + h / 2, p.z + nz * (rampW / 2 - step / 2 + 0.3)], s: [Math.abs(dx) * (e - s + 0.05) + Math.abs(dz) * rampW, h, Math.abs(dz) * (e - s + 0.05) + Math.abs(dx) * rampW] });
    }
    // bookcases perpendicular to the aisle on the inner half of the ramp
    for (let s = 1.2; s < len - 1.2; s += 1.7) {
      const p = A.clone().lerp(B, s / len), cx = p.x + nx * 1.6, cz = p.z + nz * 1.6, along = Math.abs(dx) > 0.5;
      caseL.push({ p: [cx, p.y + 1.1, cz], s: along ? [0.55, 2.2, 3.0] : [3.0, 2.2, 0.55] });
      for (let k = 0; k < 3; k++) { caseB.push({ p: [cx, p.y + 0.45 + k * 0.62, cz], s: along ? [0.62, 0.46, 2.8] : [2.8, 0.46, 0.62] }); caseC.push(bookCols[Math.floor(rK() * bookCols.length)]); }
    }
  }
  instBoxes(spiral, kit.mat(0xb8b2a6, { unique: true }), rampL, false);
  instBoxes(spiral, kit.mat(0x2d2f33, { unique: true }), caseL, false);
  instBoxes(spiral, kit.mat(0xffffff, { unique: true }), caseB, false, caseC);
  // walkway stripe (chartreuse, like the real wayfinding) along the outer edge of the ramp
  const stripeM = kit.mat(0xd9f03a, { unique: true, emissive: 0x9fbf10, emissiveIntensity: 0.3 });
  const stripe = []; for (let i = 0; i < spPts.length - 1; i++) {
    const A = spPts[i], B = spPts[i + 1], len = A.distanceTo(B), dx = (B.x - A.x) / len, dz = (B.z - A.z) / len;
    let nx = -dz, nz = dx; if ((spCen.x - A.x) * nx + (spCen.z - A.z) * nz < 0) { nx = -nx; nz = -nz; }
    stripe.push(kit.rod(spiral, [A.x - nx * 1.6, A.y + 0.06, A.z - nz * 1.6], [B.x - nx * 1.6, B.y + 0.06, B.z - nz * 1.6], 0.18, 0, { material: stripeM }));
  }
  // walkers on the aisle (outer half of the ramp)
  const aisle = spPts.map((p, i) => { const q = spPts[Math.min(i + 1, spPts.length - 1)], r = spPts[Math.max(i - 1, 0)]; return p.clone(); });
  const aisleL = pathLen(aisle);
  const spWalkers = []; for (let n = 0; n < 34; n++) spWalkers.push({ p: kit.person(spiral, [0, 0, 0]), d0: n * aisleL / 34, v: 1.4 + (n % 3) * 0.3 });
  const runnerM = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 1.6 });
  const runner = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10), runnerM); spiral.add(runner);
  const trail = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), runnerM); spiral.add(m); trail.push(m); }
  const dewey = liveLabel(scene, [0, 0, 0], 4, { maxChars: 8, color: '#ffd23a' }); dewey.visible = false;
  const deweyLbl = kit.label(scene, 'DEWEY ORDER', [0, 0, 0], 4); deweyLbl.visible = false;
  const spLight = new THREE.PointLight(0xfff1d6, 0, 140, 1.2); spLight.position.set(spCen.x, BOOKS.y1 + 6, spCen.z); scene.add(spLight);

  // ---------------- S17-S18: the two front doors + visitor streams ----------------
  const doorM = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.0 });
  const door4 = kit.box(scene, [1.0, 5.5, 10], 0, [-30.6, 0, 0], { material: doorM });
  const door5x = 34.6, door5 = kit.box(scene, [1.0, 5.5, 10], 0, [door5x, LR_Y, -4], { material: doorM });
  door4.visible = door5.visible = false;
  const lbl4 = kit.label(scene, '4TH AVE', [0, 0, 0], 4); lbl4.visible = false;
  const lbl5 = kit.label(scene, '5TH AVE', [0, 0, 0], 4); lbl5.visible = false;
  const upRod = kit.rod(scene, [42, 0, 8], [42, GH, 8], 0.35, 0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.8 }); upRod.visible = false;
  const path4 = [V3(AVE4 + 9, 0, 70), V3(AVE4 + 9, 0, 3), V3(-31, 0, 0), V3(-24, 0, 0)];
  const path5 = [V3(AVE5 - 9, GH, -70), V3(AVE5 - 9, GH, -6), V3(door5x + 0.5, GH, -4), V3(28, GH, -4)];
  const streams = [];
  for (let n = 0; n < 70; n++) { const pth = n % 2 ? path5 : path4; streams.push({ p: kit.person(scene, [0, 0, 0]), pth, L: pathLen(pth), d0: (n >> 1) * 2.3, v: 2.2 + (n % 5) * 0.12, late: n >= 30 }); }
  const visCount = liveLabel(scene, [0, 0, 0], 4, { maxChars: 10 }); visCount.visible = false;
  const visLbl = kit.label(scene, 'VISITORS, YEAR ONE', [0, 0, 0], 4); visLbl.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const birdsB = kit.bubble(scene, 'Bird books?', [0, 0, 0], 1.8); birdsB.visible = false;
  const zzzB = kit.bubble(scene, 'Zzz…', [0, 0, 0], 2.4); zzzB.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); nextB.visible = false;
  const stars = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 1 })); scene.add(m); m.visible = false; stars.push(m); }
  // Gus's stretch of aisle: a straight inner segment of the spiral
  const gSeg = Math.min(spPts.length - 2, 9);
  const gA = spPts[gSeg], gB = spPts[gSeg + 1], gLen = gA.distanceTo(gB), gDir = gB.clone().sub(gA).normalize();
  let gN = V3(-gDir.z, 0, gDir.x); if (gN.dot(spCen.clone().sub(gA)) < 0) gN.negate();
  const gusAisle = u => gA.clone().lerp(gB, u).addScaledVector(gN, -1.4);
  // where Gus naps: on top of a bookcase near the end of his walk
  const gNap = gA.clone().lerp(gB, 0.62).addScaledVector(gN, 1.6); gNap.y += 2.25;
  const title = kit.label(scene, 'SEATTLE CENTRAL LIBRARY', [0, 0, 0], 4); title.visible = false;
  const sub = kit.label(scene, 'Seattle · 2004', [0, 0, 0], 4); sub.visible = false;
  const gRoof = V3(-18, 58.5, 22);

  // ---------------- timeline ----------------
  const shiftK = (t, n) => prog(t, T0(6) + 0.15 + n * 0.22, 1.5, ease.inOut);
  const netK = t => t < T0(10) ? 0 : prog(t, T0(10) + 0.15, D(10) * 0.85, ease.linear);
  const paneK = t => t < T0(11) ? 0 : prog(t, T0(11) + 0.15, D(11) * 0.8, ease.linear);
  const xray = t => t >= T0(14) + 0.5 && t < T0(17);
  on(t => {
    setGolden(prog(t, T0(19) - 0.1, 1.6));
    sun.target.position.set(0, 0, 0);

    // naive box
    const tSplit = (at(/^parking/, T0(4)) ?? T0(4) + 0.8) - 0.5, nOn = t >= T0(1) && t < tSplit + 0.35;
    naive.visible = nOn;
    if (nOn) {
      slabs.forEach((g, f) => { const k = prog(t, T0(1) + 0.15 + f * 0.17, 0.35, ease.back); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); g.position.y = f * NAIVE.fh + (1 - Math.min(1, k)) * 6; });
      naiveTop.visible = t >= T0(1) + 0.15 + 10 * 0.17 + 0.3;
      const xr = t >= T0(3) ? prog(t, T0(3), 0.4) : 0;
      naiveGlass.opacity = 0.5 - 0.4 * xr;
      naiveShelves.visible = t >= T0(3);
      squeezed.forEach((p, n) => { p.visible = t >= T0(3); p.rotation.y = Math.sin(t * 3 + n) * 0.5; p.position.y = 2 * NAIVE.fh + 0.4 + Math.abs(Math.sin(t * 6 + n)) * 0.1; });
      const split = t >= tSplit ? prog(t, tSplit, 0.35, ease.in) : 0;
      naive.scale.set(1 - split * 0.1, 1 - split, 1 - split * 0.1);
    }
    const fl = Math.round(clamp((t - T0(1) - 0.15) / (10 * 0.17)) * 10) + 1;
    vis(floorsLbl, t, T0(1) + 0.2, T0(3)); if (floorsLbl.visible) { floorsLbl.userData.set(`${fl} FLOORS`); pop(floorsLbl, t, T0(1) + 0.2); }
    cramB.forEach((b, n) => { vis(b, t, T0(3) + 0.5 + n * 0.9, T0(4)); if (b.visible) pop(b, t, T0(3) + 0.5 + n * 0.9); });

    // platforms: appear on each spoken word (S4), hover (S5), slide (S6), sag (S7), wobble (S8-S10)
    const wordT = ['parking', 'staff', 'meetings', 'books', 'offices'].map((w, n) => at(new RegExp('^' + w), T0(4)) ?? T0(4) + 0.6 + n * 0.5);
    const wob = t >= T0(8) && t < T0(11) ? quake : 0;
    plats.forEach((p, n) => {
      const ta = Math.min(wordT[n], T1(4) - 0.3) - 0.15, show = t >= ta || t >= T0(5);
      p.g.visible = show && t >= T0(4);
      if (!p.g.visible) { p.lbl.visible = false; return; }
      const k = prog(t, ta, 0.4, ease.back);
      const r = STACK.map((v, i) => lerp(v, p.fin[i], shiftK(t, n)));
      let dy = (1 - Math.min(1, k)) * 14;
      if (t >= T0(5) && t < T0(6) + 1.6) dy += Math.sin(prog(t, T0(5), 0.5, ease.out) * Math.PI * 0.5) * n * 1.2 * (1 - prog(t, T0(6) + 0.3, 1.2)) + Math.sin(t * 5 + n) * 0.25;
      if (p.name === 'BOOKS' && t >= T0(7) && t < T0(8)) dy -= 1.4 * Math.max(0, Math.sin((t - T0(7) - 0.6) * 5)) * Math.exp(-(t - T0(7) - 0.6) * 0.6) * (t > T0(7) + 0.6);
      const dx = wob * Math.sin(t * 13 + n * 1.9) * (0.4 + n * 0.35), dz = wob * Math.sin(t * 11 + n * 2.7) * (0.3 + n * 0.25);
      setRect(p, r, dy, dx, dz);
      p.g.scale.set(1, 1, 1);
      // label only while this is the newest platform
      const tn = n < 4 ? Math.min(wordT[n + 1], T1(4) - 0.3) - 0.15 : T0(5);
      vis(p.lbl, t, ta + 0.1, tn); if (p.lbl.visible) pop(p.lbl, t, ta + 0.1, 0.3);
    });
    // BOOKS cutaway (S14-S16): drop ceiling + south/west walls, hide offices and the roof
    const cut = xray(t);
    BOOKS.parts.ceil.visible = !cut; BOOKS.bands.visible = !cut; reading.forEach(p => (p.visible = !cut)); readTables.forEach(m => (m.visible = !cut)); BOOKS.parts.walls[2].visible = !cut; BOOKS.parts.walls[3].visible = !cut;
    OFFICES.g.visible = OFFICES.g.visible && !cut; roof.visible = t >= T0(10) && !cut;
    spiral.visible = t >= T0(14);
    spLight.intensity = cut ? 40 : 0;

    // rooms in the gaps
    const roomK = t >= T0(6) ? prog(t, T0(6) + 1.4, 0.8, ease.back) : 0;
    rooms.visible = roomK > 0.01;
    if (rooms.visible) {
      loungers.forEach((p, n) => { p.scale.setScalar(Math.max(0.01, roomK)); p.rotation.y = t * (n % 2 ? 0.6 : -0.5) + n; p.position.y = LR_Y + Math.abs(Math.sin(t * 5 + n)) * 0.08; });
      readers.forEach((p, n) => { const glare = t >= T0(12) && t < T0(13) + 0.6; p.scale.setScalar(Math.max(0.01, roomK)); p.rotation.z = glare ? Math.sin(t * 9 + n) * 0.25 : 0; });
      mix.forEach((p, n) => (p.rotation.y = t + n)); reading.forEach((p, n) => (p.rotation.y = -t * 0.5 + n));
    }
    vis(lrLbl, t, T0(6) + 1.8, T0(7)); if (lrLbl.visible) pop(lrLbl, t, T0(6) + 1.8);

    // S7 cantilever
    const cOn = t >= T0(7) && t < T0(8);
    dimRod.visible = cOn; if (cOn) kit.growRod(dimRod, prog(t, T0(7) + 0.5, 0.8, ease.out));
    tick.forEach(r => (r.visible = cOn && t > T0(7) + 0.5));
    vis(lbl52, t, at(/^(fifty|52)/, T0(7)) ?? T0(7) + 1.4, T0(8)); if (lbl52.visible) pop(lbl52, t, at(/^(fifty|52)/, T0(7)) ?? T0(7) + 1.4);
    vis(safeB, t, T0(7) + 0.7, T0(8)); if (safeB.visible) pop(safeB, t, T0(7) + 0.7);
    lookers.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(9); p.rotation.x = cOn ? -0.25 : 0; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; });

    // S8-S10 earthquake (stops as the net closes)
    quake = t >= T0(8) && t < T0(11) ? prog(t, T0(8) + 0.2, 0.6) * (1 - netK(t)) : 0;
    vis(quakeLbl, t, T0(8) + 0.4, T0(10)); if (quakeLbl.visible) { pop(quakeLbl, t, T0(8) + 0.4); }

    // S10 net grows bottom-up (red-hot while growing)
    const nk = netK(t);
    net.visible = t >= T0(10) && !(cut && t >= T0(15));
    if (net.visible) { const front = lerp(-2, netMax + 6, nk); growSegs(net, netSegs, s => clamp((front - s.y) / 5)); }
    netMat.emissiveIntensity = t >= T0(10) && t < T0(11) + 0.5 ? 0.9 * (1 - prog(t, T0(11), 0.5)) : 0;
    netMat.color.setHex(t >= T0(10) && t < T0(11) ? 0x8a3a30 : 0x4f565e);
    vis(netLbl, t, T0(10) + 0.5, T0(11)); if (netLbl.visible) pop(netLbl, t, T0(10) + 0.5);

    // S11 panes fill in; S13 sunny half turns to mesh
    const pk = paneK(t), nf = Math.round(pk * ordered.length);
    const glassDone = t >= T0(12);
    glassAll.visible = t >= T0(11) && !glassDone; glassAll.geometry.setDrawRange(0, allG.cum[nf]);
    glassFlash.visible = t >= T0(11) && t < T0(12) && pk < 1; if (glassFlash.visible) { const a = Math.max(0, nf - 4); glassFlash.geometry.setDrawRange(allG.cum[a], allG.cum[nf] - allG.cum[a]); }
    vis(paneCount, t, T0(11) + 0.2, T0(12)); if (paneCount.visible) { paneCount.userData.set(Math.round(pk * 9994).toLocaleString('en-US')); pop(paneCount, t, T0(11) + 0.2); }
    vis(paneLbl, t, T0(11) + 0.4, T0(12)); if (paneLbl.visible) pop(paneLbl, t, T0(11) + 0.4);
    const mk = t >= T0(13) ? prog(t, T0(13) + 0.3, D(13) * 0.6, ease.linear) : 0, nm = Math.round(mk * sunny.length);
    glassShady.visible = glassSunny.visible = meshSunny.visible = glassDone;
    glassSunny.geometry.setDrawRange(sunnyG.cum[nm], sunnyG.cum[sunny.length] - sunnyG.cum[nm]);
    meshSunny.geometry.setDrawRange(0, sunnyG.cum[nm]);
    glassMat.opacity = cut ? 0.4 * (1 - prog(t, T0(14) + 0.5, 0.6)) : 0.4;
    meshMat.opacity = cut ? 0.9 * (1 - prog(t, T0(14) + 0.5, 0.6)) : 0.9;
    if (cut && t >= T0(15)) { glassShady.visible = glassSunny.visible = meshSunny.visible = false; }
    mtex.offset.set(t * 0.02, 0);
    vis(meshLbl, t, T0(13) + 0.6, T0(14)); if (meshLbl.visible) pop(meshLbl, t, T0(13) + 0.6);

    // S12 sun rays + glare, S13 shade
    const rk = t >= T0(12) && t < T0(14) ? prog(t, T0(12) + 0.1, 0.5) * (1 - 0.8 * mk) : 0;
    rayMat.opacity = rk * (0.42 + 0.12 * Math.sin(t * 9));
    rays.forEach((r, n) => { r.visible = rk > 0.01; r.scale.x = r.scale.z = 1 + 0.35 * Math.sin(t * 7 + n); });
    glareB.forEach((b, n) => { vis(b, t, T0(12) + 0.5 + n * 0.8, T0(13)); if (b.visible) pop(b, t, T0(12) + 0.5 + n * 0.8); });
    vis(ahhB, t, T0(13) + D(13) * 0.65, T0(14)); if (ahhB.visible) pop(ahhB, t, T0(13) + D(13) * 0.65);

    // spiral life
    if (spiral.visible) {
      spWalkers.forEach(w => { const d = (w.d0 + w.v * t) % aisleL, p = alongPath(aisle, d); w.p.position.set(p.x, p.y + Math.abs(Math.sin(t * 7 + w.d0)) * 0.08, p.z); });
      const rk2 = t >= T0(15) ? prog(t, T0(15) + 0.2, D(15) - 0.3, ease.inOut) : 0;
      runner.visible = t >= T0(15) && t < T0(16);
      const rp = alongPath(aisle, rk2 * aisleL); runner.position.set(rp.x, rp.y + 1.2, rp.z);
      trail.forEach((m, n) => { m.visible = runner.visible; const q = alongPath(aisle, Math.max(0, rk2 * aisleL - (n + 1) * 1.6)); m.position.set(q.x, q.y + 1.0, q.z); m.scale.setScalar(1 - n / 13); });
      stripeM.emissiveIntensity = 0.3 + 0.3 * Math.sin(t * 6);
      vis(dewey, t, T0(15) + 0.2, T0(16)); if (dewey.visible) { dewey.userData.set(String(Math.min(999, Math.floor(rk2 * 1000))).padStart(3, '0')); pop(dewey, t, T0(15) + 0.2); }
      vis(deweyLbl, t, T0(15) + 0.4, T0(16)); if (deweyLbl.visible) pop(deweyLbl, t, T0(15) + 0.4);
    }

    // S16 Gus on the spiral; S20 Gus on the roof
    const g0 = T0(16), gWalk = D(16) * 0.5, gDizzy = D(16) * 0.25;
    let gOn = false;
    stars.forEach(s => (s.visible = false));
    if (t >= g0 && t < T0(17)) {
      gOn = true; const u = t - g0;
      if (u < gWalk) { const k = u / gWalk; const p = gusAisle(0.08 + 0.5 * k); p.y += Math.abs(Math.sin(t * 12)) * 0.35; gus.position.copy(p); gus.rotation.set(0, Math.atan2(-gDir.z, gDir.x), 0); gus.userData.flap(t, false); }
      else if (u < gWalk + gDizzy) { const p = gusAisle(0.58); gus.position.copy(p); gus.rotation.set(0, t * 14, Math.sin(t * 9) * 0.2); gus.userData.flap(t, true);
        stars.forEach((s, n) => { s.visible = true; const a = t * 6 + n * Math.PI / 2; s.position.set(p.x + Math.cos(a) * 1.3, p.y + 2.6, p.z + Math.sin(a) * 1.3); s.rotation.y = t * 5; }); }
      else { const k = prog(t, g0 + gWalk + gDizzy, 0.5, ease.out); const p = gusAisle(0.58).lerp(gNap, k); p.y += Math.sin(k * Math.PI) * 1.5; gus.position.copy(p); gus.rotation.set(0, Math.atan2(-gDir.z, gDir.x), k * 1.45); gus.userData.flap(t, k < 0.9); }
    } else if (t >= T0(20)) {
      gOn = true; const k = prog(t, T0(20), 1.3, ease.out);
      gus.position.set(lerp(-40, gRoof.x, k), gRoof.y + lerp(14, 0, k) + Math.sin(k * Math.PI) * 2, lerp(48, gRoof.z, k));
      gus.rotation.set(0, -0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.25 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    birdsB.position.copy(gus.position).add(V3(0, 3.2, 0)); vis(birdsB, t, g0 + 0.3, g0 + gWalk + 0.2); if (birdsB.visible) pop(birdsB, t, g0 + 0.3);
    zzzB.position.copy(gNap).add(V3(0, 2.6, 0)); vis(zzzB, t, g0 + gWalk + gDizzy + 0.5, T0(17)); if (zzzB.visible) { pop(zzzB, t, g0 + gWalk + gDizzy + 0.5); zzzB.position.y += Math.sin(t * 3) * 0.2; }
    nextB.position.copy(gRoof).add(V3(0.5, 2.3, 0.3)); vis(nextB, t, T0(20) + 1.4, 1e9); if (nextB.visible) pop(nextB, t, T0(20) + 1.4);

    // S17-S18 doors + streams
    const dOn = t >= T0(17);
    door4.visible = door5.visible = dOn; doorM.emissiveIntensity = dOn ? 0.8 + 0.5 * Math.sin(t * 6) : 0;
    upRod.visible = t >= T0(17) && t < T0(18); if (upRod.visible) kit.growRod(upRod, prog(t, T0(17) + D(17) * 0.6, 0.7, ease.out));
    vis(lbl4, t, (at(/^fourth/, T0(17)) ?? T0(17) + 2) - 0.1, T0(18)); if (lbl4.visible) pop(lbl4, t, (at(/^fourth/, T0(17)) ?? T0(17) + 2) - 0.1);
    vis(lbl5, t, (at(/^fifth/, T0(17)) ?? T0(17) + 3.5) - 0.1, T0(18)); if (lbl5.visible) pop(lbl5, t, (at(/^fifth/, T0(17)) ?? T0(17) + 3.5) - 0.1);
    streams.forEach(s => {
      s.p.visible = dOn && (!s.late || t >= T0(18) - 0.3);
      if (!s.p.visible) return;
      const d = (s.d0 + s.v * (t - T0(17))) % s.L, p = alongPath(s.pth, d);
      s.p.position.set(p.x, p.y + Math.abs(Math.sin(t * 7 + s.d0)) * 0.08, p.z);
    });
    const vk = t >= T0(18) ? prog(t, at(/^(two|2)/, T0(18) + 1.5) ?? T0(18) + 2, 1.4, ease.out) : 0;
    vis(visCount, t, T0(18) + 0.2, T0(19)); if (visCount.visible) { visCount.userData.set(Math.round(vk * 2000000).toLocaleString('en-US')); pop(visCount, t, T0(18) + 0.2); }
    vis(visLbl, t, T0(18) + 0.5, T0(19)); if (visLbl.visible) pop(visLbl, t, T0(18) + 0.5);

    // titles
    vis(title, t, T0(19) + 0.5, 1e9); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20) + 1.25); if (sub.visible) pop(sub, t, T0(19) + 1.0);
  });

  // ---------------- screen-pinned overlays: [sprite, sx, sy, frac of frame height] ----------------
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const pins = [
    [floorsLbl, 0, 0.72, 0.085], [cramB[0], -0.7, 0.42, 0.07], [cramB[1], 0.05, -0.62, 0.07],
    ...plats.map(p => [p.lbl, 0, 0.72, 0.09]),
    [lrLbl, 0, 0.7, 0.09], [lbl52, 0, 0.72, 0.1], [safeB, -0.75, -0.55, 0.07], [quakeLbl, 0, 0.72, 0.1],
    [netLbl, 0, 0.72, 0.08], [paneCount, 0, 0.74, 0.1], [paneLbl, 0, 0.36, 0.055],
    [glareB[0], -0.75, 0.45, 0.07], [glareB[1], 0.05, -0.62, 0.07], [meshLbl, 0, 0.72, 0.08], [ahhB, -0.6, -0.6, 0.07],
    [dewey, 0, 0.74, 0.1], [deweyLbl, 0, 0.36, 0.055],
    [lbl4, -0.55, -0.55, 0.075], [lbl5, 0.45, 0.45, 0.075],
    [visCount, 0, 0.74, 0.1], [visLbl, 0, 0.36, 0.055],
    [title, 0, 0.76, 0.075], [sub, 0, 0.45, 0.05],
  ];
  pins.forEach(([o]) => { o.renderOrder = 10; });
  on(t => {
    if (!pins.some(([o]) => o.visible)) return;
    dir.apply(t); camera.updateMatrixWorld();
    camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const tn = Math.tan(camera.fov * Math.PI / 360);
    pins.forEach(([o, sx, sy, frac]) => {
      if (!o.visible) return;
      const worldH = o.userData.baseScale ? o.userData.baseScale.y : o.scale.y, d = worldH / (frac * 2 * tn);
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, sx * d * tn).addScaledVector(_u, sy * d * tn);
    });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera), t => (t >= T0(8) && t < T0(10) + 0.4 ? 0.35 * quake : 0));
  const LRc = [0, 17, 0];
  dir.add({ t0: 0, from: { pos: [AVE4 + 5, 3.0, 78], look: [-10, 7, 12] }, to: { pos: [-36, 9, 36], look: [0, 4, -6] }, ease: ease.linear, push: 0, drift: 0 })                       // S0 hook: down 4th Ave, books raining
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 22, height2: 48, a0: -0.9, a1: -0.35, lookY: 26 }, push: 0 })                                         // S1-S2 eleven floors stack
    .add({ t0: T0(3), from: { pos: [-44, 13.5, 30], look: [-8, 11.5, 12] }, to: { pos: [-36, 12.6, -8], look: [-2, 11.5, -22] }, push: 0, drift: 0.12 })                                         // S3 x-ray into floor 3
    .add({ t0: T0(4), from: { pos: [-95, 6, 85], look: [0, 6, 0] }, to: { pos: [-110, 62, 95], look: [0, 46, 0] }, ease: ease.inOut, push: 0, drift: 0.25 })                               // S4-S5 platforms appear bottom to top
    .add({ t0: T0(6), from: { pos: [95, 34, 80], look: [0, 22, 0] }, to: { pos: [52, 19, 34], look: [0, 16, -2] }, push: 0, drift: 0.2 })                                                // S6 slide + living room
    .add({ t0: T0(7), from: { pos: [-96, 6, 96], look: [-40, 26, 26] }, to: { pos: [-68, 22, 50], look: [-38, 30, 22] }, push: 0, drift: 0.35 })                                         // S7 under the cantilever
    .add({ t0: T0(8), from: { pos: [-120, 26, 120], look: [0, 26, 0] }, to: { pos: [-95, 30, 92], look: [0, 28, 0] }, push: 0, drift: 0.2 });                                            // S8-S9 earthquake
  dir.follow(T0(10), (t, u) => { const fy = lerp(4, netMax, ease.inOut(u)), a = 0.55 + u * 0.45;                                                                                    // S10 ride the net up the corner
    return { pos: [-34 - Math.cos(a) * 50, fy + 9, 30 + Math.sin(a) * 50], look: [-30, fy, 26] }; });
  dir.add({ t0: T0(11), orbit: { center: [-6, 0, 4], radius: 112, radius2: 96, height: 34, height2: 46, a0: -1.2, a1: -0.45, lookY: 28 }, push: 0 })                                      // S11 panes fill in
    .add({ t0: T0(12), from: { pos: [22, 17, 22], look: [-14, 13.5, 6] }, to: { pos: [10, 16.2, 16], look: [-18, 13.4, 6] }, push: 0, drift: 0.12 })                                      // S12 inside the living room, glare
    .add({ t0: T0(13), from: { pos: [-82, 22, 92], look: [-26, 30, 30] }, to: { pos: [-66, 36, 72], look: [-24, 34, 26] }, push: 0, drift: 0.2 })                                        // S13 the mesh wipes across
    .add({ t0: T0(14), from: { pos: [-100, 56, 100], look: [-10, 40, 4] }, to: { pos: [-74, 64, 70], look: [-10, 38, 4] }, push: 0, drift: 0.15 })                                       // S14 into the books platform
    .add({ t0: T0(15), orbit: { center: [spCen.x, BOOKS.y0, spCen.z], radius: 52, radius2: 40, height: 40, height2: 28, a0: -0.9, a1: -0.1, lookY: 6 }, push: 0 });                          // S15 the spiral cutaway
  dir.follow(T0(16), (t, u) => { const g = gus.position, side = gN.clone().multiplyScalar(-1);                                                                                         // S16 follow Gus
    const back = gDir.clone().multiplyScalar(-1), a = u * 1.1;
    const off = back.clone().multiplyScalar(Math.cos(a) * 7).add(side.clone().multiplyScalar(Math.sin(a) * 7 + 2));
    return { pos: [g.x + off.x, Math.max(g.y, gA.y) + 4.2, g.z + off.z], look: [g.x, g.y + 1.0, g.z] }; });
  dir.add({ t0: T0(17), orbit: { center: [0, 4, 0], radius: 96, radius2: 86, height: 10, height2: 24, a0: -1.0, a1: 0.95, lookY: 6 }, push: 0 })                                            // S17 the two doors on the slope
    .add({ t0: T0(18), orbit: { center: [10, GH, 0], radius: 100, radius2: 82, height: 40, height2: 30, a0: 1.75, a1: 1.05, lookY: 6 }, push: 0 })                                       // S18 crowds stream in
    ;
  {                                                                                                                                                                                // S19-S20 one golden move: street level up to Gus on the roof
    const PC = new THREE.CatmullRomCurve3([V3(-130, 6, 110), V3(-86, 34, 80), V3(-52, 64, 54), V3(-30, 63, 33)]);
    const LC = new THREE.CatmullRomCurve3([V3(-6, 28, 4), V3(-10, 40, 8), V3(-16, 54, 18), V3(gRoof.x, gRoof.y + 1, gRoof.z)]);
    dir.follow(T0(19), (t, u) => { const k = 0.3 * u + 0.7 * ease.inOut(u); return { pos: PC.getPoint(k).toArray(), look: LC.getPoint(k).toArray() }; });
  }

  dir.punch([T0(2), T0(5), T0(9), T0(14), at(/^(eleven|11)/, T0(1)), at(/^(fifty|52)/, T0(7)), at(/^(ten|10)/, T0(11)), at(/^(two|2)/, T0(18) + 1.5), T0(16) + D(16) * 0.75, T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(3) + 0.5, T0(3) + 1.4, T0(6) + 1.8, T0(7) + 0.7, T0(10) + 0.5, T0(11) + 0.2, T0(12) + 0.5, T0(13) + 0.6, T0(15) + 0.2, T0(16) + 0.3, T0(18) + 0.2, T0(19) + 0.5, T0(20) + 1.4]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  ['parking', 'staff', 'meetings', 'books', 'offices'].forEach((w, n) => { const s = at(new RegExp('^' + w), T0(4)); if (s != null) sfx.push({ t: s, type: 'thud' }); });
  sfx.push({ t: T0(8) + 0.3, type: 'thud' }, { t: T0(9), type: 'ding' }, { t: T0(11) + D(11) * 0.95, type: 'ding' }, { t: T0(13) + D(13) * 0.65, type: 'ding' }, { t: T0(16) + D(16) * 0.75, type: 'pop' });

  // ---------------- clear the city out of every camera's way (sampled over the whole timeline) ----------------
  {
    const cityMeshes = []; cityParts.forEach(g => g.children.forEach(b => cityMeshes.push(b)));
    scene.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(), f = new THREE.Vector3(), tgts = [];
    for (const y of [1, 20, 40, 60]) for (const x of [-48, 0, 38]) for (const z of [-46, 0, 46]) tgts.push(V3(x, y, z));
    const box = new THREE.Box3();
    for (let t = 0; t < timing.duration; t += 0.2) {
      updaters.forEach(u => u(t)); dir.apply(t); camera.updateMatrixWorld();
      const C = camera.position.clone(); camera.getWorldDirection(f);
      const live = cityMeshes.filter(m => m.visible);
      live.forEach(m => { box.setFromObject(m); if (box.distanceToPoint(C) < 10) m.visible = false; });
      for (const P of tgts) {
        const d = P.clone().sub(C), L = d.length(); d.normalize();
        if (d.dot(f) < Math.cos(0.62)) continue;
        ray.set(C, d); ray.far = L;
        ray.intersectObjects(live, false).forEach(h => (h.object.visible = false));
      }
    }
    // window bands on the towers that stay
    const wb = [];
    cityParts.forEach(g => g.children.forEach(b => {
      if (!b.visible) return;
      const p = b.position, s = b.geometry.parameters, d = Math.hypot(p.x, p.z);
      if (d > 300) return;
      const y0 = p.y - s.height / 2 + (g.position.y || 0);
      for (let y = y0 + 3; y < y0 + s.height - 2; y += 3.6) wb.push({ p: [p.x, y, p.z], s: [s.width + 0.2, 1.3, s.depth + 0.2] });
    }));
    instBoxes(scene, kit.mat(0x7f99b0, { unique: true, roughness: 0.4 }), wb, false);
    console.error('city kept', cityMeshes.filter(m => m.visible).length, 'of', cityMeshes.length);
  }

  // close-shot visibility checks (final platform positions)
  plats.forEach(p => setRect(p, p.fin));
  scene.updateMatrixWorld(true);
  [[[-76, 17, 62], [-40, 31, 30], 'S7'], [[22, 17, 22], [-14, 13.5, 6], 'S12'], [[-80, 14, 55], [-31, 2, 0], 'S17']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b)) console.error('blocked shot', n); });
  plats.forEach(p => setRect(p, STACK));
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`scl: ${faces.length} faces, ${netSegs.length} net segs, ${caseL.length} bookcases, spiral ${spTot.toFixed(0)} m`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
