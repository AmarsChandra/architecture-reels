// Sendai Mediatheque — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, rodsGeometry, zelkova, bus, honeycombSlab } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const env = (t, a, b, fade = 0.4) => clamp(Math.min((t - a) / fade, (b - t) / fade));   // 0..1 window

  // ---------------- world: lot, Jozenji-dori avenue, downtown Sendai ----------------
  const LOT = 32, HALF = 25;
  const groundMat = kit.mat(P.ground);
  const gN = kit.box(scene, [3000, 12, 3000 - LOT], 0, [0, -12, -LOT - (1500 - LOT / 2)], { material: groundMat });
  const gS = kit.box(scene, [3000, 12, 3000 - LOT], 0, [0, -12, LOT + (1500 - LOT / 2)], { material: groundMat });
  const gW = kit.box(scene, [1500 - LOT, 12, LOT * 2], 0, [-LOT - (750 - LOT / 2), -12, 0], { material: groundMat });
  const gE = kit.box(scene, [1500 - LOT, 12, LOT * 2], 0, [LOT + (750 - LOT / 2), -12, 0], { material: groundMat });
  [gN, gS, gW, gE].forEach(m => (m.castShadow = false));
  // avenue: two carriageways + tree median
  kit.plane(scene, [3000, 24], 0x5d6166, [0, 0.03, 46]);
  kit.plane(scene, [3000, 2.4], 0x9ccf7a, [0, 0.06, 46]);
  for (let x = -400; x < 400; x += 10) for (const z of [40, 52]) kit.box(scene, [4, 0.03, 0.3], 0xf4f2ec, [x, 0.04, z]);
  for (let x = -14; x <= 14; x += 2.2) kit.box(scene, [1.2, 0.03, 9], 0xf4f2ec, [x + 60, 0.04, 40]);   // crossing
  kit.plane(scene, [3000, 4], 0xcfc6b4, [0, 0.02, 33.5]);
  kit.plane(scene, [3000, 4], 0xcfc6b4, [0, 0.02, 59.5]);
  // street trees (zelkova rows) — they sway in the quake beats
  const trees = [];
  for (let x = -330; x <= 330; x += 11) {
    trees.push(zelkova(kit, scene, [x, 0, 46], 1.05));
    if (Math.abs(x) > 3 && (x < -95 || x > 15)) trees.push(zelkova(kit, scene, [x + 5, 0, 60.5], 0.95, 0x6aa957));
    if (x < -40 || x > 40) trees.push(zelkova(kit, scene, [x + 3, 0, 32.2], 0.95, 0x6aa957));
  }
  // downtown blocks
  const city = new THREE.Group(); scene.add(city);
  kit.city(city, [-420, -420, 420, -46], { seed: 21, minH: 12, maxH: 75, cell: 26, fill: 0.82 });
  kit.city(city, [-420, -46, -92, 26], { seed: 22, minH: 12, maxH: 60, cell: 26, fill: 0.85 });
  kit.city(city, [46, -46, 420, 26], { seed: 23, minH: 12, maxH: 60, cell: 26, fill: 0.85 });
  kit.city(city, [-420, 70, 420, 420], { seed: 24, minH: 10, maxH: 55, cell: 26, fill: 0.8 });
  // west plaza (hidden with the west ground block in the basement section shot)
  const plaza = new THREE.Group(); scene.add(plaza);
  kit.plane(plaza, [56, 58], 0xd8d0c0, [-62, 0.02, -3]);
  const rT = rng(9);
  for (let n = 0; n < 8; n++) kit.tree(plaza, [-84 + rT() * 8, 0, -28 + n * 7], 1.2 + rT() * 0.4);
  const plazaPeople = kit.crowd(plaza, 26, [-86, -26, -36, 28], 0.02, 13);

  // traffic
  const cars = [];
  for (let n = 0; n < 44; n++) {
    const dirn = n % 2 ? 1 : -1, lane = dirn > 0 ? (n % 4 === 1 ? 37.5 : 42.5) : (n % 4 === 0 ? 49.5 : 54.5);
    const isBus = n % 11 === 3;
    const o = isBus ? bus(kit, scene, [0x2f8f6a, 0x3b6fb6][n % 2]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ o, dirn, lane, x0: (n * 47) % 640, v: 11 + (n % 5) * 1.6, bus: isBus });
  }
  on(t => cars.forEach(c => { const x = -320 + (((c.x0 + c.dirn * c.v * t) % 640) + 640) % 640; c.o.position.set(x, 0, c.lane); c.o.rotation.y = c.dirn > 0 ? 0 : Math.PI; }));
  // sidewalk pedestrians
  const walkers = [];
  for (let n = 0; n < 70; n++) {
    const z = n % 2 ? 33.5 + ((n * 7) % 3 - 1) * 0.9 : 59.5 + ((n * 5) % 3 - 1) * 0.9;
    walkers.push({ p: kit.person(scene, [0, 0.03, z]), z, x0: (n * 53) % 400, v: (n % 3 ? 1 : -1) * (1.1 + (n % 4) * 0.25) });
  }
  on(t => walkers.forEach((w, n) => { w.p.position.x = -200 + (((w.x0 + w.v * t) % 400) + 400) % 400; w.p.position.y = 0.03 + Math.abs(Math.sin(t * 8 + n)) * 0.08; }));

  // ---------------- basement (static, below grade) ----------------
  const base = new THREE.Group(); scene.add(base);
  const bMat = kit.mat(0xbdb7ad);
  kit.box(base, [LOT * 2, 0.6, LOT * 2], 0, [0, -10.6, 0], { material: bMat });
  const bWalls = [kit.box(base, [0.8, 10, LOT * 2], 0, [-LOT + 0.4, -10, 0], { material: bMat }),
    kit.box(base, [0.8, 10, LOT * 2], 0, [LOT - 0.4, -10, 0], { material: bMat }),
    kit.box(base, [LOT * 2, 10, 0.8], 0, [0, -10, -LOT + 0.4], { material: bMat }),
    kit.box(base, [LOT * 2, 10, 0.8], 0, [0, -10, LOT - 0.4], { material: bMat })];
  // basement roof ring around the tower footprint (plaza level)
  const ringMat = kit.mat(0xd9d2c4);
  kit.box(base, [LOT * 2, 0.5, LOT - HALF], 0, [0, -0.5, -(HALF + LOT) / 2], { material: ringMat });
  kit.box(base, [LOT * 2, 0.5, LOT - HALF], 0, [0, -0.5, (HALF + LOT) / 2], { material: ringMat });
  kit.box(base, [LOT - HALF, 0.5, HALF * 2], 0, [-(HALF + LOT) / 2, -0.5, 0], { material: ringMat });
  kit.box(base, [LOT - HALF, 0.5, HALF * 2], 0, [(HALF + LOT) / 2, -0.5, 0], { material: ringMat });
  for (let n = 0; n < 10; n++) kit.car(base, [-20 + (n % 5) * 9, -10.3, n < 5 ? -12 : 10], P.cars[(n + 2) % P.cars.length], Math.PI / 2);
  kit.box(scene, [600, 30, 600], 0x9c8466, [0, -41.2, 0]);                                   // earth below the basement
  // the energy-absorbing joint between basement and tower + dampers
  const jointMat = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.2 });
  const joint = kit.box(base, [HALF * 2, 0.35, HALF * 2], 0, [0, -0.85, 0], { material: jointMat });
  const dampers = [];
  for (let x = -20; x <= 20; x += 8) for (let z = -20; z <= 20; z += 8) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 10), kit.mat(P.cable)); d.position.set(x, -2.2, z); d.castShadow = true; base.add(d); dampers.push(d);
  }
  kit.box(base, [HALF * 2, 0.6, HALF * 2], 0, [0, -3.6, 0], { material: bMat });                       // transfer deck under dampers

  // ---------------- the tower: plates + 13 tubes (sheared as one group for sway / flex) ----------------
  const tower = new THREE.Group(); scene.add(tower); tower.matrixAutoUpdate = false;
  let shearK = 0, shiftX = 0;
  const setTowerMatrix = () => { tower.matrix.set(1, shearK, 0, shiftX, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); tower.matrixWorldNeedsUpdate = true; };
  setTowerMatrix();
  const LV = [0, 6.5, 11, 15.5, 20, 24.5, 29, 33.5], PT = 0.45, TOP = LV[7] + PT;
  const TUBES = [
    { x: -17, z: -17, R: 4.4, corner: true }, { x: 17, z: -16, R: 4.2, corner: true },
    { x: -16, z: 17, R: 4.3, corner: true }, { x: 18, z: 18, R: 4.5, corner: true },
    { x: -3, z: -18, R: 2.0 }, { x: 8, z: -7, R: 2.4, role: 'cables' }, { x: -10, z: -5, R: 1.8 },
    { x: 1, z: 4, R: 3.0, role: 'light' }, { x: -18, z: 1, R: 2.0 }, { x: 16, z: 2, R: 2.2 },
    { x: -7, z: 15, R: 1.9 }, { x: 7, z: 14, R: 2.6, role: 'lift' }, { x: 22, z: -5, R: 1.6 },
  ];
  const cornerMat = kit.mat(0xeef1f3, { unique: true, roughness: 0.5, metalness: 0.2, emissive: 0xff3a1e, emissiveIntensity: 0 });
  const innerMat = kit.mat(0xeef1f3, { unique: true, roughness: 0.5, metalness: 0.2, emissive: 0x2f7dff, emissiveIntensity: 0 });
  const tubeMeshes = [];
  TUBES.forEach((tb, n) => {
    const r0 = rng(100 + n), seed = r0() * 6;
    const rad = L => tb.R * (1 + 0.28 * Math.sin(L * 1.7 + seed));               // skinny here, fat there
    const off = L => [0.5 * Math.sin(L * 1.1 + seed), 0.5 * Math.cos(L * 0.9 + seed)];
    const npipe = tb.corner ? 10 : 7, twist = tb.corner ? 0.42 : (tb.role === 'lift' ? 0 : 0.14), pr = tb.corner ? 0.2 : 0.16;
    const rods = [], rings = [];
    const P3 = (L, a) => { const [ox, oz] = off(L); const r = rad(L); return [ox + Math.cos(a) * r, LV[L] + (L ? 0 : 0), oz + Math.sin(a) * r]; };
    for (let L = 0; L < LV.length - 1; L++) {
      for (let k = 0; k < npipe; k++) {
        const a = k / npipe * Math.PI * 2;
        rods.push([P3(L, a + twist * L), P3(L + 1, a + twist * (L + 1)), pr]);
        if (tb.corner) rods.push([P3(L, a - twist * L), P3(L + 1, a - twist * (L + 1)), pr]);
      }
      const [ox, oz] = off(L); rings.push([[ox, LV[L] + 0.5, oz], rad(L), 0.16]);
    }
    const g = new THREE.Group(); g.position.set(tb.x, 0, tb.z); tower.add(g);
    const m = new THREE.Mesh(rodsGeometry(rods, rings), tb.corner ? cornerMat : innerMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    tb.g = g; tb.rad = rad; tb.off = off; tubeMeshes.push(m);
  });

  // plates: subdivided so they can sag between tubes
  const plateMat = kit.mat(0xf3f0ea, { unique: true, emissive: 0xffc58a, emissiveIntensity: 0 });
  const plates = LV.map((y, L) => {
    const geo = new THREE.BoxGeometry(HALF * 2, PT, HALF * 2, 24, 1, 24);
    const m = new THREE.Mesh(geo, plateMat); m.position.set(0, y + PT / 2, 0); m.castShadow = m.receiveShadow = true; tower.add(m);
    const pos = geo.attributes.position, y0 = Float32Array.from(pos.array), w = new Float32Array(pos.count);
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), z = pos.getZ(v);
      const d = Math.min(...TUBES.map(tb => Math.hypot(x - tb.x, z - tb.z) - tb.R));
      w[v] = L === 0 ? 0 : ease.smooth(clamp(d / 13));
    }
    // holed twin (tubes pass through it): used whenever the plate is not sagging
    const sh = new THREE.Shape(); sh.moveTo(-HALF, -HALF); sh.lineTo(HALF, -HALF); sh.lineTo(HALF, HALF); sh.lineTo(-HALF, HALF); sh.closePath();
    if (L > 0) TUBES.forEach(tb => { const [ox, oz] = tb.off(L); const hp = new THREE.Path(); hp.absarc(tb.x + ox, -(tb.z + oz), tb.rad(L) + 0.35, 0, Math.PI * 2, true); sh.holes.push(hp); });
    const hg = new THREE.ExtrudeGeometry(sh, { depth: PT, bevelEnabled: false, curveSegments: 14 }); hg.rotateX(-Math.PI / 2);
    const h = new THREE.Mesh(hg, plateMat); h.castShadow = h.receiveShadow = true; h.position.y = y; tower.add(h);
    return { m, h, y, L, y0, w };
  });
  let lastSag = -1;
  const setSag = s => {
    if (Math.abs(s - lastSag) < 1e-3) return; lastSag = s;
    plates.forEach(p => { const a = p.m.geometry.attributes.position; for (let v = 0; v < a.count; v++) a.array[v * 3 + 1] = p.y0[v * 3 + 1] - s * p.w[v]; a.needsUpdate = true; p.m.geometry.computeVertexNormals(); });
  };

  // naive version: opaque block, column grid, walls, lost people
  const blockMat = kit.mat(0xc8ccd1, { unique: true, transparent: true });
  const block = kit.box(scene, [HALF * 2 + 0.4, TOP + 0.2, HALF * 2 + 0.4], 0, [0, 0, 0], { material: blockMat });
  block.geometry.translate(0, (TOP + 0.2) / 2, 0); block.position.y = 0;
  const bands = new THREE.Group(); scene.add(bands);
  for (let L = 0; L < 7; L++) kit.box(bands, [HALF * 2 + 0.6, 1.6, HALF * 2 + 0.6], 0x5d7184, [0, LV[L] + 2.3, 0], { roughness: 0.3 });
  const columns = new THREE.Group(); tower.add(columns);
  for (let x = -20; x <= 20; x += 10) for (let z = -20; z <= 20; z += 10) kit.box(columns, [1.1, TOP, 1.1], 0x9aa1a8, [x, 0, z]);
  const naive = new THREE.Group(); tower.add(naive);
  const rW = rng(31);
  for (let L = 0; L < 7; L++) for (let n = 0; n < 9; n++) {
    const along = rW() < 0.5, i = Math.floor(rW() * 5) * 10 - 20, j = Math.floor(rW() * 4) * 10 - 15;
    kit.box(naive, along ? [10, LV[L + 1] - LV[L] - PT, 0.3] : [0.3, LV[L + 1] - LV[L] - PT, 10], 0xe3ddd2, along ? [j, LV[L] + PT, i] : [i, LV[L] + PT, j]);
  }
  for (let L = 0; L < 7; L++) kit.crowd(naive, 10, [-22, -22, 22, 22], LV[L] + PT, 40 + L);
  const lost = [kit.bubble(scene, 'Dead end!', [-12, LV[1] + 3.2, 16], 2.6), kit.bubble(scene, 'Which way?', [6, LV[4] + 3.2, 14], 2.6)];

  // open floors (after the twist): shelves, tables, people — kept clear of the tubes
  const open = new THREE.Group(); tower.add(open);
  const rO = rng(77);
  const clearOf = (x, z, m) => TUBES.every(tb => Math.hypot(x - tb.x, z - tb.z) > tb.R * 1.3 + m);
  const floorPeople = [];
  for (let L = 0; L < 7; L++) {
    const y = LV[L] + PT;
    for (let n = 0; n < 16; n++) {
      const x = -21 + rO() * 42, z = -21 + rO() * 42;
      if (!clearOf(x, z, 2.5)) continue;
      if (L >= 2 && L <= 4) kit.box(open, [5, 2.0, 0.7], [0xd66b4f, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][n % 4], [x, y, z]);          // library shelves
      else if (n % 2) { kit.box(open, [3, 0.8, 1.4], 0xf4f1ea, [x, y, z]); }                                                 // tables
      else { kit.box(open, [0.2, 2.8, 4], [0xe86a5c, 0x9b7fd1, 0x3a3f47][L % 3], [x, y, z]); }                              // gallery panels
    }
    for (let n = 0; n < 10; n++) {
      const x = -21 + rO() * 42, z = -21 + rO() * 42;
      if (!clearOf(x, z, 1.5)) continue;
      floorPeople.push({ p: kit.person(open, [x, y, z]), x, z, ph: rO() * 6 });
    }
  }
  on(t => floorPeople.forEach((f, n) => { f.p.position.x = f.x + Math.sin(t * 0.5 + f.ph) * 1.6; f.p.position.z = f.z + Math.cos(t * 0.4 + f.ph) * 1.2; }));

  // tube contents: glass lift cab, daylight shaft, cable bundle
  const liftT = TUBES.find(tb => tb.role === 'lift'), lightT = TUBES.find(tb => tb.role === 'light'), cabT = TUBES.find(tb => tb.role === 'cables');
  const cab = new THREE.Group(); tower.add(cab);
  kit.box(cab, [2.4, 2.6, 2.4], 0, [0, 0, 0], { material: kit.mat(0x9fd0e8, { transparent: true, opacity: 0.55, roughness: 0.2 }) });
  kit.box(cab, [2.6, 0.2, 2.6], 0x3a3f47, [0, 0, 0]); kit.box(cab, [2.6, 0.2, 2.6], 0x3a3f47, [0, 2.6, 0]);
  kit.person(cab, [0.3, 0.2, 0.2], 1.0);
  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.3, 6, 14), kit.mat(0x9a7344)); nest.rotation.x = Math.PI / 2; nest.position.y = 2.95; nest.castShadow = true; cab.add(nest);
  const beamMat = kit.mat(0xfff1b0, { unique: true, transparent: true, opacity: 0, emissive: 0xffe08a, emissiveIntensity: 0.9 });
  beamMat.depthWrite = false; beamMat.blending = THREE.AdditiveBlending;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(lightT.R * 0.75, lightT.R * 0.95, TOP, 16, 1, true), beamMat);
  beam.position.set(lightT.x, TOP / 2, lightT.z); tower.add(beam);
  const sky = kit.box(tower, [lightT.R * 2.2, 0.3, lightT.R * 2.2], 0, [lightT.x, TOP, lightT.z], { material: kit.mat(0xbfe6ff, { emissive: 0xbfe6ff, emissiveIntensity: 0.6 }) });
  const cableG = new THREE.Group(); tower.add(cableG);
  [0xe8402f, 0x2f7dff, 0xf2c14e, 0x3fbf6a].forEach((c, k) => kit.rod(cableG, [cabT.x + Math.cos(k * 1.6) * 0.8, 0, cabT.z + Math.sin(k * 1.6) * 0.8], [cabT.x + Math.cos(k * 1.6) * 0.8, TOP, cabT.z + Math.sin(k * 1.6) * 0.8], 0.22, c, { emissive: c, emissiveIntensity: 0.35 }));

  // glass skin (finale): double layer on the avenue side, single on the others
  const glassMat = kit.mat(0xa9d6ec, { unique: true, transparent: true, opacity: 0, roughness: 0.15, metalness: 0.1 });
  glassMat.depthWrite = false;
  const mullMat = kit.mat(0xdfe4e8, { unique: true, transparent: true, opacity: 0 });
  const skinLayer = (z) => {
    const g = new THREE.Group(); tower.add(g);
    const p = kit.box(g, [HALF * 2, TOP, 0.12], 0, [0, 0, z], { material: glassMat }); p.castShadow = false;
    for (let x = -HALF; x <= HALF; x += 2.5) kit.box(g, [0.14, TOP, 0.2], 0, [x, 0, z], { material: mullMat });
    LV.forEach(y => kit.box(g, [HALF * 2, 0.18, 0.22], 0, [0, y + 1.4, z], { material: mullMat }));
    return g;
  };
  const skinOut = skinLayer(HALF + 1.6), skinIn = skinLayer(HALF + 0.3);
  const sideSkins = [];
  for (const [rx, x, z] of [[Math.PI / 2, -HALF - 0.2, 0], [Math.PI / 2, HALF + 0.2, 0], [0, 0, -HALF - 0.2]]) {
    const g = new THREE.Group(); tower.add(g); g.position.set(x, 0, z); g.rotation.y = rx;
    const p = kit.box(g, [HALF * 2, TOP, 0.12], 0, [0, 0, 0], { material: glassMat }); p.castShadow = false;
    for (let k = -HALF; k <= HALF; k += 5) kit.box(g, [0.14, TOP, 0.2], 0, [k, 0, 0], { material: mullMat });
    sideSkins.push(g);
  }

  // basement-level stub tubes (static, in the basement group)
  base.add(new THREE.Mesh(rodsGeometry(TUBES.flatMap(tb => { const out = []; const n = tb.corner ? 10 : 7; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; out.push([[tb.x + Math.cos(a) * tb.R, -10.3, tb.z + Math.sin(a) * tb.R], [tb.x + Math.cos(a) * tb.R, -3.3, tb.z + Math.sin(a) * tb.R], 0.2]); } return out; })), kit.mat(0xd6dade)));

  // honeycomb lab on the west plaza
  const LAB = new THREE.Vector3(-60, 0.02, 6);
  const hc = honeycombSlab(kit, plaza, 16, 4); hc.group.position.copy(LAB);
  const ribList = hc.ribs.children;

  // ---------------- overlays ----------------
  const brief = kit.label(scene, 'LIBRARY + GALLERY + FILM', [0, 15, 0], 4.6);
  const dim50 = kit.rod(scene, [-HALF, 0.8, HALF + 2.5], [HALF, 0.8, HALF + 2.5], 0.25, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const lbl50 = kit.label(scene, '50 m', [0, 5.2, HALF + 2.5], 6);
  const lbl13 = kit.label(scene, '13 TUBES', [0, 46, 0], 6);
  const warn = kit.label(scene, '!', [0, 46, 0], 10, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl40 = kit.label(scene, '40 cm', [LAB.x, 8.6, LAB.z], 2.8);
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 1.8);
  const lblCorner = kit.label(scene, '4 STIFF CORNERS', [0, 45, 0], 4.5, { color: '#ffd2c8' });
  const lblInner = kit.label(scene, '9 JUST HOLD FLOORS', [0, 45, 0], 4.5, { color: '#cfe0ff' });
  const lblJoint = kit.label(scene, 'SHOCK JOINT', [-22, 4.5, 8], 3.2);
  const lbl2011 = kit.label(scene, '2011: STILL STANDING', [0, 46, 0], 5);
  const lblSkin = kit.label(scene, 'DOUBLE GLASS SKIN', [0, 42, HALF + 2], 4);
  const title = kit.label(scene, 'SENDAI MEDIATHEQUE', [0, 52, 0], 7);
  const sub = kit.label(scene, 'Sendai · Toyo Ito · 2001', [0, 41.5, 0], 3.4);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  const overlays = [brief, lbl50, lbl13, warn, lbl40, whoa, lblCorner, lblInner, lblJoint, lbl2011, lblSkin, title, sub, next, ...lost];
  overlays.forEach(o => (o.visible = false)); dim50.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const cabY = t => {
    if (t >= T0(12) && t < T0(13)) return lerp(LV[0], LV[4], prog(t, T0(12) + 1.7, 1.1, ease.inOut)) + PT;
    return PT + (LV[6]) * (0.5 - 0.5 * Math.cos(Math.max(0, t - T0(10)) * 0.55));
  };
  const quake = t => {               // [shear amplitude, camera shake]
    if (t >= T0(13) && t < T0(14)) return [0.022 * env(t, T0(13), T0(14), 0.3) * Math.sin(t * 9), 0.22 * env(t, T0(13), T0(14), 0.3)];
    if (t >= T0(14) && t < T0(15)) return [0.006 * Math.sin(t * 7), 0];
    if (t >= T0(16) && t < T0(17)) { const e = clamp((t - T0(16)) / 0.4) * (1 - prog(t, T0(16) + D(16) * 0.55, D(16) * 0.4, ease.out)); return [0.045 * e * Math.sin(t * 8.5), 0.35 * e]; }
    return [0, 0];
  };

  // pick a lift camera offset that isn't blocked by plates or tubes
  scene.updateMatrixWorld(true);
  const occ = [...plates.map(p => p.h), ...tubeMeshes.filter(m => m.parent !== liftT.g)];
  const liftCam = [[4.5, 6], [6, 4.5], [2.5, 7], [-4, 6], [7, 2]].find(([dx, dz]) => [LV[0], LV[2], LV[4]].every(y =>
    kit.isClear(occ, [liftT.x + dx, y + PT + 3.4, liftT.z + dz], [liftT.x, y + PT + 3.2, liftT.z], 0.5))) || [6, 8];

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    plateMat.emissiveIntensity = 0.35 * prog(t, T0(18), 1.5);

    // tower sway / quake
    const [k, cs] = quake(t);
    shearK = k;
    shiftX = t >= T0(15) && t < T0(16) ? 1.3 * Math.sin((t - T0(15)) * 6) * env(t, T0(15) + 0.6, T1(15), 0.5) : 0;
    setTowerMatrix();
    const treeSway = Math.abs(k) > 0 ? k * 6 : 0;
    trees.forEach((tr, n) => { tr.rotation.z = treeSway * (1 + (n % 3) * 0.2) + Math.sin(t * 1.3 + n) * 0.015; });
    dampers.forEach(d => { const s = 1 + shiftX * 0.35 * Math.sign(d.position.x || 1); d.scale.set(s, 1 / Math.max(0.6, s), 1); });
    jointMat.emissiveIntensity = t >= T0(15) && t < T0(16) ? 0.6 + 0.6 * Math.abs(Math.sin((t - T0(15)) * 5)) : 0.2;

    // S0 brief label
    show(brief, t, 0.5, T0(1));

    // S1-S3 naive block
    const blockOn = t >= T0(1) && t < T0(4);
    block.visible = blockOn; bands.visible = blockOn && !(t >= T0(3));
    const rise = Math.max(0.001, prog(t, T0(1) + 0.1, 0.8, ease.back));
    block.scale.y = rise; bands.scale.y = rise;
    blockMat.opacity = t >= T0(3) ? 1 - 0.82 * prog(t, T0(3), 0.4) : 1; blockMat.depthWrite = blockMat.opacity > 0.9;
    dim50.visible = t >= T0(1) + 0.9 && t < T0(2); kit.growRod(dim50, dim50.visible ? prog(t, T0(1) + 0.9, 0.6, ease.out) : 0);
    show(lbl50, t, at(/^50/, T0(1), T0(1) + 1.2), T0(2));
    naive.visible = t >= T0(1) + 0.9 && t < T0(4) + 0.2;
    lost.forEach((b, n) => show(b, t, T0(3) + 0.6 + n * 1.2, T0(4)));
    // columns: visible with the block, shake and drop in S4
    columns.visible = t >= T0(1) + 0.9 && t < T0(5);
    const drop = prog(t, T0(4) + 0.25, 0.55, ease.in);
    columns.scale.y = Math.max(0.001, 1 - drop);
    columns.position.x = t >= T0(4) && t < T0(4) + 0.3 ? Math.sin(t * 70) * 0.3 : 0;

    // plates: present in the naive block, lift away in S4, return in S7 and sag, fixed by S10
    plates.forEach((p, L) => {
      const sagWin = t < T0(5) || (t >= T0(7) && t < T0(10));   // solid plates in the naive block and while sagging
      if (L === 0) { p.m.visible = t < T0(5); p.h.visible = !p.m.visible; return; }
      let dy = 0;
      if (t < T0(1) + 0.9) dy = 1e4;
      else if (t >= T0(4) && t < T0(7)) dy = 90 * prog(t, T0(4) + 0.3 + L * 0.05, 0.6, ease.in);
      else if (t >= T0(7)) dy = 70 * (1 - prog(t, T0(7) + 0.1 + (L - 1) * 0.16, 0.9, ease.out));
      p.m.visible = dy < 85 && sagWin; p.m.position.y = p.y + PT / 2 + dy;
      p.h.visible = dy < 85 && !sagWin; p.h.position.y = p.y + dy;
    });
    const sag = t >= T0(7) && t < T0(10) ? 2.6 * prog(t, T0(7) + 1.6, 1.4, ease.out) + 0.25 * Math.sin(t * 6) * env(t, T0(7) + 1.6, T0(8)) : 0;
    setSag(Math.max(0, sag));
    show(warn, t, T0(7) + 2.4, T0(8));

    // tubes: grow in S5 (staggered), sway like seaweed through S6
    TUBES.forEach((tb, n) => {
      const g = prog(t, T0(5) + 0.2 + n * 0.17, 1.3, ease.out);
      tb.g.visible = t >= T0(5);
      tb.g.scale.y = Math.max(0.001, t >= T0(5) ? g : 0);
      const sw = t >= T0(5) && t < T0(7) ? (tb.corner ? 0.03 : 0.05) * (1 - 0.5 * prog(t, T0(6), D(6))) : 0;
      tb.g.rotation.z = sw * Math.sin(t * 2.2 + n); tb.g.rotation.x = sw * Math.cos(t * 1.8 + n * 1.3);
    });
    show(lbl13, t, at(/^13/, T0(5), T0(5) + 1.5), T0(6));

    // S8-S9 honeycomb lab
    hc.group.visible = t >= T0(8) - 0.05 && t < T0(10);
    ribList.forEach((r, n) => { const k2 = prog(t, T0(9) + 0.3 + (n % 23) * 0.03, 0.4, ease.back); r.scale.y = Math.max(0.001, k2); r.visible = k2 > 0.01; });
    hc.top.position.y = hc.thick - 0.3 + 6 * (1 - prog(t, T0(9) + 1.4, 0.6, ease.out));
    hc.top.position.y += 0.15; hc.top.visible = t >= T0(9) + 1.2;
    const fk = prog(t, at(/^fill/i, T0(9), T0(9) + 3.6), 1.2, ease.inOut), fh = hc.thick - 0.6;
    hc.fill.visible = fk > 0.01; hc.fill.scale.y = Math.max(0.001, fk); hc.fill.position.y = 0.3 + fh * fk / 2;
    show(lbl40, t, at(/^40/, T0(9), T0(9) + 2.5), T0(10));

    // open floors after the twist
    open.visible = t >= T0(10) - 0.05;
    cab.visible = t >= T0(10) - 0.05; cab.position.set(liftT.x, cabY(t), liftT.z);
    beamMat.opacity = t >= T0(11) ? 0.55 * prog(t, T0(11) + 1.0, 0.8) : 0;
    sky.visible = t >= T0(11);
    cableG.visible = t >= T0(11);
    nest.visible = t >= T0(12) - 0.05 && t < T0(13);
    whoa.position.set(liftT.x + 1.6, cabY(t) + 5.6, liftT.z + 0.6); show(whoa, t, T0(12) + 1.8, T0(13));

    // S14 colour code + x-ray
    const xr = t >= T0(14) && t < T0(15) ? env(t, T0(14), T0(15), 0.35) : 0;
    plateMat.transparent = xr > 0; plateMat.opacity = 1 - 0.9 * xr; plateMat.depthWrite = xr < 0.5;
    open.visible = open.visible && xr < 0.5; cab.visible = cab.visible && xr < 0.5;
    const tNine = at(/^nine/i, T0(14), T0(14) + D(14) * 0.6);
    cornerMat.emissiveIntensity = xr * 1.5 * (t < tNine + 0.3 ? 1 : 0.35);
    innerMat.emissiveIntensity = t >= tNine ? xr * 1.5 : 0;
    show(lblCorner, t, T0(14) + 0.4, tNine);
    show(lblInner, t, tNine, T0(15));

    // S15 basement section: west ground + plaza + west wall removed
    const cut = t >= T0(15) && t < T0(16);
    gW.visible = !cut; plaza.visible = !cut; bWalls[0].visible = !cut;
    plazaPeople.forEach(p => (p.visible = !cut));
    show(lblJoint, t, T0(15) + 1.2, T0(16));

    // S16 quake label
    show(lbl2011, t, at(/^held/i, T0(16), T0(16) + 3.6), T0(17));

    // S17 glass skin
    const gk = t >= T0(17) ? prog(t, T0(17) + 0.2, 1.3, ease.out) : 0;
    glassMat.opacity = 0.28 * gk; mullMat.opacity = gk; mullMat.transparent = gk < 1;
    skinOut.position.x = (1 - prog(t, T0(17) + 0.2, 1.2, ease.out)) * -70; skinIn.position.x = (1 - prog(t, T0(17) + 0.6, 1.2, ease.out)) * 70;
    skinOut.visible = skinIn.visible = gk > 0; sideSkins.forEach(g => (g.visible = gk > 0));
    show(lblSkin, t, T0(17) + 1.4, T0(18));

    // S18-S19 titles
    show(title, t, T0(18) + 0.5, T0(19));
    show(sub, t, T0(18) + 1.0, T0(19));

    // Gus: lands on block roof (S2), rides the lift (S12), sits on the roof edge (S18-19)
    let gOn = false;
    if (t >= T0(2) - 0.2 && t < T0(3)) {
      gOn = true; gus.scale.setScalar(1.6); const k3 = prog(t, T0(2) - 0.2, 0.9, ease.out);
      gus.position.set(lerp(48, 16, k3), TOP + 0.2 + lerp(20, 0, k3), lerp(45, 20, k3)); gus.rotation.y = -2.4; gus.userData.flap(t, k3 < 0.98);
    } else if (t >= T0(12) && t < T0(13)) {
      gOn = true; const y = cabY(t) + 2.95, k3 = prog(t, T0(12), 0.8, ease.out);
      gus.position.set(liftT.x + lerp(-10, 0, k3), y + lerp(8, 0, k3), liftT.z + lerp(12, 0, k3));
      gus.scale.setScalar(1.3); gus.rotation.y = -0.9; const riding = t > T0(12) + 1.7 && t < T0(12) + 2.9;
      gus.userData.flap(t, k3 < 0.98 || riding); if (riding) gus.position.y += 0.4 + Math.sin(t * 20) * 0.15;
    } else if (t >= T0(18) + 1.2) {
      gOn = true; gus.scale.setScalar(1.3); const k3 = prog(t, T0(18) + 1.2, 1.4, ease.out);
      gus.position.set(lerp(40, 10, k3), TOP + 0.05 + lerp(24, 0, k3), lerp(60, HALF - 1.2, k3)); gus.rotation.y = -1.2 + Math.sin(t * 2) * 0.15 * (k3 > 0.98); gus.userData.flap(t, k3 < 0.98);
    }
    gus.visible = gOn;
    next.position.set(10.6, TOP + 2.2, HALF - 1.0); show(next, t, T0(19) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera), t => quake(t)[1]);
  const lc = liftCam;
  dir
    // S0 hook: across the avenue, traffic and trees sliding past
    .follow(0, (t, u) => ({ pos: [lerp(-72, -22, u), lerp(2.2, 3.4, u), 64], look: [lerp(-32, 0, u), lerp(6, 10, u), lerp(10, 0, u)] }))
    // S1 the plain block slams up
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 92, radius2: 74, height: 26, height2: 38, a0: 0.95, a1: 0.35, lookY: 14 }, push: 0 })
    // S2 Gus lands on the roof
    .add({ t0: T0(2), from: { pos: [46, TOP + 10, 50], look: [16, TOP + 0.6, 20] }, to: { pos: [26, TOP + 3.5, 31], look: [16, TOP + 0.6, 20] }, push: 0, drift: 0.25 })
    // S3 x-ray: column maze
    .add({ t0: T0(3), from: { pos: [-30, 10, 42], look: [-6, 9, 4] }, to: { pos: [10, 15, 36], look: [4, 12, 0] }, push: 0.05, drift: 0.2 })
    // S4-S5 columns drop, tubes grow
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 88, radius2: 62, height: 30, height2: 22, a0: -0.55, a1: 0.55, lookY: 17 }, push: 0 })
    // S6 climb a corner tube
    .follow(T0(6), (t, u) => { const a = lerp(0.15, 1.55, u), r = lerp(12, 10, u), y = lerp(3, 28, ease.cruise(u)); return { pos: [18 + Math.sin(a) * r, y, 18 + Math.cos(a) * r], look: [18, y + 1.8, 18] }; })
    // S7 floors land and sag
    .add({ t0: T0(7), from: { pos: [-62, 9, 66], look: [0, 16, 4] }, to: { pos: [-40, 18, 50], look: [0, 17, 4] }, push: 0.05, drift: 0.15 })
    // S8-S9 honeycomb sandwich close-up
    .follow(T0(8), (t, u) => { const a = lerp(-2.3, -1.2, u), r = lerp(25, 19, u); return { pos: [LAB.x + Math.sin(a) * r, lerp(13, 9.5, u), LAB.z + Math.cos(a) * r], look: [LAB.x, 1.5, LAB.z] }; })
    // S10-S11 fly in between the floors toward the lift and the light tube
    .add({ t0: T0(10), from: { pos: [-38, 13.3, 52], look: [-2, 13, 8] }, to: { pos: [-12, 13.4, 30], look: [5, 14, 8] }, ease: ease.linear, push: 0, drift: 0.12 })
    // S12 Gus rides the lift
    .follow(T0(12), (t, u) => { const y = cabY(t); const a = (u - 0.5) * 0.5, dx = lc[0] * Math.cos(a) - lc[1] * Math.sin(a), dz = lc[0] * Math.sin(a) + lc[1] * Math.cos(a); return { pos: [liftT.x + dx, y + 3.6, liftT.z + dz], look: [liftT.x, y + 3.0, liftT.z] }; })
    // S13 street level, Japan shakes
    .add({ t0: T0(13), from: { pos: [-36, 7, 64], look: [-4, 16, 6] }, to: { pos: [-18, 10, 62], look: [0, 17, 4] }, push: 0, drift: 0.1 })
    // S14 colour-coded tubes (x-ray)
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 74, radius2: 60, height: 44, height2: 34, a0: -0.95, a1: 0.35, lookY: 14 }, push: 0 })
    // S15 basement section from the west
    .add({ t0: T0(15), from: { pos: [-60, -5.5, 40], look: [-12, -3, 4] }, to: { pos: [-38, -2.5, 6], look: [4, -2, -8] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S16 2011: shaking, holding
    .add({ t0: T0(16), from: { pos: [82, 44, 100], look: [0, 17, 0] }, to: { pos: [56, 28, 72], look: [0, 18, 0] }, push: 0, drift: 0.2 })
    // S17 double skin from above the avenue trees
    .add({ t0: T0(17), from: { pos: [-48, 21, 84], look: [0, 17, 18] }, to: { pos: [8, 15, 64], look: [0, 17, 14] }, push: 0, drift: 0.12 })
    // S18-S19 golden-hour hero, ending close on Gus
    .add({ t0: T0(18), from: { pos: [78, 32, 63], look: [0, 24, 0] }, to: { pos: [16, TOP + 3.6, HALF + 8.5], look: [10, TOP + 1.4, HALF - 1.2] }, ease: ease.inOut, push: 0, drift: 0.3 });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(8), T0(10), T0(13), at(/^50/, T0(1)), at(/^13/, T0(5)), at(/^40/, T0(9)), at(/^2011/, T0(16)), T0(12) + 1.8, T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(3) + 0.6, T0(3) + 1.8, T0(7) + 2.4, T0(12) + 1.8, T0(14) + 0.4, T0(15) + 1.2, T0(17) + 1.4, T0(18) + 0.5, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  for (const t of [at(/^50/, T0(1)), at(/^13/, T0(5)), at(/^40/, T0(9))]) if (t != null) sfx.push({ t, type: 'pop' });
  sfx.push({ t: T0(1) + 0.6, type: 'thud' }, { t: T0(4) + 0.7, type: 'thud' }, { t: T0(8), type: 'ding' }, { t: T0(9) + 1.9, type: 'thud' }, { t: T0(16) + 0.2, type: 'thud' });
  const tHeld = at(/^held/i, T0(16)); if (tHeld != null) sfx.push({ t: tHeld, type: 'ding' });

  console.error(`mediatheque: ${TUBES.length} tubes, ${plates.length} plates, lift cam ${liftCam}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
