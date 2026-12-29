// Stuttgart City Library (Stadtbibliothek am Mailaender Platz) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: a strict cube of glass blocks outside; inside, an empty white "heart" and above it a white stepped funnel where only the books have colour.
import { instBoxes, instGeo, withFollow, placeHud, local, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xd8362f, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const BOOKC = [0xd8362f, 0xe8762e, 0xf2c14e, 0x3a9a6a, 0x2f6fb3, 0x8a4fb0, 0x1d3557, 0xc2185b, 0x00897b, 0x6d4c41];
  const WHITE = 0xf3f3f0;
  const col = new THREE.Color();
  const r0 = rng(2011);

  // ---------------- geometry constants (metres) ----------------
  const HW = 22, HT = 40, COLS = 45, ROWS = 41;
  const CW = 2 * HW / COLS, CHh = HT / ROWS;
  const FL = f => f * 4.4;                                    // floor levels 0..8, roof at 40
  const IN = 20.5;                                            // inner glass wall half width
  const HH = 7, HTOP = 14.2;                                  // heart half width, heart height
  const GY = [17.6, 22.0, 26.4, 30.8, 35.2];                  // gallery levels (five)
  const GWk = [8, 10.6, 13.2, 15.8, 18.4, IN];                // hole half width per level (+ outer wall)

  // ---------------- ground, square, streets ----------------
  const groundMat = kit.mat(0xb9b4a8, { unique: true });
  kit.box(scene, [2400, 0.1, 2400], 0, [0, -0.1, 0], { material: groundMat });
  kit.box(scene, [150, 0.06, 150], 0xd8d2c6, [0, 0, 10]);                     // the square
  { const l = []; for (let x = -74; x <= 74; x += 3) l.push({ p: [x, 0.065, 10], s: [0.08, 0.02, 150] }); instBoxes(scene, kit.mat(0xc4beb2), l, false); }
  const STZ = 98;                                                              // main street with tram tracks
  kit.box(scene, [1600, 0.06, 18], 0x5f6368, [0, 0.01, STZ]);
  for (const sz of [-1, 1]) kit.box(scene, [1600, 0.14, 4], 0xc9c3b6, [0, 0.01, STZ + sz * 11]);
  { const d = [], rails = [];
    for (let x = -800; x < 800; x += 6) d.push({ p: [x, 0.08, STZ + 4.5], s: [3, 0.02, 0.22] });
    for (const z of [STZ - 3.7, STZ - 2.3, STZ + 0.3, STZ + 1.7]) rails.push({ p: [0, 0.1, z], s: [1600, 0.06, 0.12] });
    instBoxes(scene, kit.mat(0xf2efe6), d, false); instBoxes(scene, kit.mat(0x8e959c), rails, false); }
  // street lamps + trees along the street (close detail for the hook)
  { const posts = [], heads = [];
    for (let x = -400; x < 420; x += 12) { posts.push({ p: [x, 3, STZ - 9.6], s: [0.18, 6, 0.18] }); heads.push({ p: [x, 6, STZ - 9], s: [0.4, 0.25, 1.4] }); }
    instBoxes(scene, kit.mat(0x40454b), posts); instBoxes(scene, kit.mat(0xfff1c4), heads, false);
    for (let x = -390; x < 420; x += 24) if (Math.abs(x) > 80) kit.tree(scene, [x, 0, STZ - 12], 1.3); }
  for (const [x, z] of [[-60, -40], [-62, 30], [62, 34], [60, -44], [-40, 66], [44, 68], [-66, 0], [66, 0]]) kit.tree(scene, [x, 0, z], 1.6);
  // pastel street fronts with window grids along the tram street (close detail for the hook)
  { const PAST = [0xf1e3c6, 0xe8c9a9, 0xd9e2d0, 0xf4efe6, 0xe6d3d8, 0xcfdbe6, 0xf2d7a6, 0xe0e0d8];
    const bl = [], wi = [], sh = [];
    const row = (zf, face, xmin, xmax, skip) => { for (let x = xmin; x < xmax;) { const w = 12 + r0() * 8, h = 14 + r0() * 12, d = 16;
        if (!skip(x + w / 2)) { bl.push({ p: [x + w / 2, h / 2, zf - face * d / 2], s: [w - 0.4, h, d], c: PAST[Math.floor(r0() * PAST.length)] });
          for (let yy = 4.2; yy < h - 1.5; yy += 3.2) for (let xx = x + 1.6; xx < x + w - 1.4; xx += 2.4) wi.push({ p: [xx, yy, zf + face * 0.05], s: [1.2, 1.6, 0.2] });
          sh.push({ p: [x + w / 2, 1.5, zf + face * 0.1], s: [w - 2, 2.6, 0.2], c: [0x3a4a5a, 0x5a3a2a, 0x2f5a4a][Math.floor(r0() * 3)] }); }
        x += w; } };
    row(STZ + 15, -1, -420, 420, () => false);
    row(STZ - 15, 1, -420, 420, x => Math.abs(x) < 118);
    const bm = instBoxes(scene, kit.mat(0xffffff), bl); bl.forEach((o, i) => bm.setColorAt(i, col.set(o.c))); bm.instanceColor.needsUpdate = true;
    instBoxes(scene, kit.mat(0x34404c), wi, false);
    const sm = instBoxes(scene, kit.mat(0xffffff), sh, false); sh.forEach((o, i) => sm.setColorAt(i, col.set(o.c))); sm.instanceColor.needsUpdate = true; }
  const ringTrees = new THREE.Group(); scene.add(ringTrees);   // shown in S4 only (foreground parallax around the plain cube)
  for (let n = 0; n < 22; n++) { const a = 0.9 + n / 22 * (2 * Math.PI - 1.8); kit.tree(ringTrees, [Math.sin(a) * 45, 0, Math.cos(a) * 45], 1.6 + (n % 3) * 0.25); }
  on(t => { ringTrees.visible = t >= T0(4) && t < T0(5); });
  // city blocks around (Stuttgart sits in a green valley ringed by hills)
  kit.city(scene, [-420, 114, 420, 420], { seed: 5, minH: 10, maxH: 34, cell: 22, fill: 0.85 });
  kit.city(scene, [-420, -420, 420, -90], { seed: 7, minH: 10, maxH: 40, cell: 22, fill: 0.85 });
  kit.city(scene, [-420, -90, -90, 114], { seed: 9, minH: 10, maxH: 30, cell: 22, fill: 0.85 });
  kit.city(scene, [90, -90, 420, 80], { seed: 11, minH: 10, maxH: 30, cell: 22, fill: 0.85 });
  { const mounds = [], vines = [];
    for (let n = 0; n < 22; n++) { const a = n / 22 * Math.PI * 2, r = 560 + r0() * 120; mounds.push({ p: [Math.cos(a) * r, -10, Math.sin(a) * r], s: [300 + r0() * 160, 120 + r0() * 90, 300 + r0() * 160] }); }
    instGeo(scene, new THREE.SphereGeometry(0.5, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x6f9a58), mounds, false); }
  // parked and moving cars, trams
  for (let x = -300; x < 300; x += 8 + r0() * 8) if (r0() < 0.55 && Math.abs(x) > 6) kit.car(scene, [x, 0, STZ - 7.4], style.PALETTE.cars[Math.floor(r0() * 7)], 0);
  const movers = [];
  for (let n = 0; n < 12; n++) movers.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), x0: n * 61, v: n % 2 ? 12 : -10, z: n % 2 ? STZ + 6.5 : STZ + 8.6 });
  on(t => movers.forEach(m => { const x = -380 + (((m.x0 + m.v * t) % 760) + 760) % 760; m.c.position.set(x, 0, m.z); m.c.rotation.y = m.v > 0 ? 0 : Math.PI; }));
  const tram = (len) => { const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 3; k++) { kit.box(g, [len / 3 - 0.4, 2.9, 2.5], 0xf2c14e, [(k - 1) * len / 3, 0.35, 0]); kit.box(g, [len / 3 - 0.8, 0.9, 2.56], 0x2d3a46, [(k - 1) * len / 3, 1.7, 0]); kit.box(g, [len / 3 - 0.4, 0.25, 2.5], 0xf6f2e8, [(k - 1) * len / 3, 3.25, 0]); }
    kit.rod(g, [0, 3.5, 0], [1.6, 5.2, 0], 0.05, 0x333333); return g; };
  const trams = [{ g: tram(30), x0: 20, v: -9, z: STZ - 3 }, { g: tram(30), x0: -260, v: 8, z: STZ + 1 }];
  on(t => trams.forEach(m => m.g.position.set(-400 + (((m.x0 + 400 + m.v * t) % 800) + 800) % 800, 0, m.z)));
  { const wire = []; for (const z of [STZ - 3, STZ + 1]) wire.push({ p: [0, 5.6, z], s: [1600, 0.04, 0.04] }); instBoxes(scene, kit.mat(0x333333), wire, false); }
  // pedestrians
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[n % 8]), x0: -280 + n * 8, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.2), z: n % 2 ? STZ - 10.4 : STZ + 11.6 });
  on(t => walkers.forEach(w => { const x = -290 + (((w.x0 + 290) + w.v * t) % 580 + 580) % 580; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.06, w.z); }));
  const squareFolk = [];
  for (let n = 0; n < 34; n++) squareFolk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(n + 3) % 8]), a0: n * 1.7, r: 30 + (n % 7) * 5, v: (n % 2 ? 1 : -1) * 0.05 });
  on(t => squareFolk.forEach(f => { const a = f.a0 + f.v * t; f.p.position.set(Math.cos(a) * f.r, 0, 12 + Math.sin(a) * f.r * 0.8); f.p.visible = (Math.abs(f.p.position.x) > 24 || f.p.position.z > 25) && !(t >= T0(20) && Math.abs(f.p.position.x - 24) < 9 && f.p.position.z > 44); }));

  // ---------------- S0: piles of books on the empty square ----------------
  const piles = []; { const list = [];
    for (let n = 0; n < 60; n++) { const x = -18 + (n % 10) * 4 + r0() * 1.2, z = -12 + Math.floor(n / 10) * 4.6 + r0(); const h = 3 + Math.floor(r0() * 6);
      for (let k = 0; k < h; k++) list.push({ p: [x, 0.25 + k * 0.42, z], s: [1.6, 0.38, 1.2], r: r0() * 0.4, c: BOOKC[Math.floor(r0() * BOOKC.length)], k: n }); }
    const m = instBoxes(scene, kit.mat(0xffffff), list); list.forEach((o, i) => m.setColorAt(i, col.set(o.c))); m.instanceColor.needsUpdate = true;
    piles.push({ m, list }); }
  const pileM = piles[0];
  const _o = new THREE.Object3D();
  const posePiles = (k) => { pileM.list.forEach((o, i) => { const s = clamp(k * 1.6 - (o.k / 60) * 0.6 - o.p[1] * 0.02, 0, 1); _o.position.set(o.p[0], o.p[1] * s + (1 - s) * 6, o.p[2]); _o.rotation.set(0, o.r, 0); _o.scale.set(o.s[0] * Math.max(0.01, s), o.s[1] * Math.max(0.01, s), o.s[2] * Math.max(0.01, s)); _o.updateMatrix(); pileM.m.setMatrixAt(i, _o.matrix); }); pileM.m.instanceMatrix.needsUpdate = true; };

  // ---------------- S1-S2: naive glass box ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  const nGlass = new THREE.MeshStandardMaterial({ color: 0x9fd0ee, transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.1, depthWrite: false });
  { const g = new THREE.Mesh(new THREE.BoxGeometry(2 * HW, HT, 2 * HW), nGlass); g.position.y = HT / 2; naive.add(g);
    const fr = []; for (let k = -HW; k <= HW + 0.01; k += 4.4) for (const s of [-1, 1]) { fr.push({ p: [k, HT / 2, s * HW], s: [0.25, HT, 0.25] }); fr.push({ p: [s * HW, HT / 2, k], s: [0.25, HT, 0.25] }); }
    for (let f = 0; f <= 9; f++) for (const s of [-1, 1]) { fr.push({ p: [0, FL(f) + (f === 9 ? -0.4 : 0), s * HW], s: [2 * HW, 0.4, 0.3] }); fr.push({ p: [s * HW, FL(f) + (f === 9 ? -0.4 : 0), 0], s: [0.3, 0.4, 2 * HW] }); }
    instBoxes(naive, kit.mat(0x6c757d), fr, false);
    const sl = []; for (let f = 1; f < 9; f++) sl.push({ p: [0, FL(f), 0], s: [2 * HW - 0.6, 0.35, 2 * HW - 0.6] }); instBoxes(naive, kit.mat(0xdedad2), sl, false); }
  const nShelf = [], nBooks = [];
  for (let f = 0; f < 9; f++) for (let x = -18; x <= 18; x += 4.5) for (const z of [-15, -9, -3, 3, 9, 15]) {
    nShelf.push({ p: [x, FL(f) + 1.25, z], s: [3.6, 2.3, 0.7], f });
    for (let rr = 0; rr < 3; rr++) for (const sz of [-1, 1]) nBooks.push({ p: [x, FL(f) + 0.6 + rr * 0.72, z + sz * 0.37], s: [3.4, 0.5, 0.05], f, c: BOOKC[(rr + Math.round(x) + Math.round(z) + f) % BOOKC.length] });
  }
  const nShelfM = instBoxes(naive, kit.mat(0x9aa1a8), nShelf, false);
  const nBookM = instBoxes(naive, kit.mat(0xffffff), nBooks, false);
  const nBookCols = nBooks.map(b => new THREE.Color(b.c));
  const faded = new THREE.Color(0xb9b5ab);
  const setNaiveFade = k => { nBooks.forEach((b, i) => nBookM.setColorAt(i, col.copy(nBookCols[i]).lerp(faded, k))); nBookM.instanceColor.needsUpdate = true; };
  setNaiveFade(0);
  const poseNaiveFill = k => {   // shelves drop in floor after floor
    const one = (list, m) => { list.forEach((o, i) => { const s = clamp(k * 10 - o.f, 0, 1); _o.position.set(o.p[0], o.p[1] + (1 - ease.out(s)) * 5, o.p[2]); _o.rotation.set(0, 0, 0); _o.scale.set(o.s[0], o.s[1] * Math.max(0.01, s), o.s[2]); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.instanceMatrix.needsUpdate = true; };
    one(nShelf, nShelfM); one(nBooks, nBookM);
  };
  // sun rays through the glass (S2)
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const rays = [];
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 70, 0.08), rayMat); m.position.set(-24 + n * 6, 30, 14 - (n % 3) * 9); m.rotation.set(0.15, 0, -0.62); scene.add(m); m.visible = false; rays.push(m); }

  // ---------------- the cube: plain massing (S3-S6) ----------------
  const massMat = kit.mat(0xd9d6cf, { unique: true });
  const mass = kit.box(scene, [2 * HW - 0.4, HT, 2 * HW - 0.4], 0, [0, 0, 0], { material: massMat }); mass.visible = false;
  const floorBands = [];
  for (let f = 1; f <= 8; f++) { const b = new THREE.Group(); b.position.y = FL(f); scene.add(b); b.visible = false;
    for (const s of [-1, 1]) { kit.box(b, [2 * HW + 0.6, 0.35, 0.3], 0xffd34a, [0, 0, s * (HW + 0.1)], { emissive: 0xffb020, emissiveIntensity: 0.8 }); kit.box(b, [0.3, 0.35, 2 * HW + 0.6], 0xffd34a, [s * (HW + 0.1), 0, 0], { emissive: 0xffb020, emissiveIntensity: 0.8 }); }
    floorBands.push(b); }

  // ---------------- the facade: glass blocks in a strict grid with square windows ----------------
  // each face: COLS x ROWS cells of ~0.98 m. Concrete frame every 9 cells, a 3x3-cell square window in each 9x9 field.
  const faces = [];
  const blockMat = kit.mat(0xe8eef2, { unique: true, emissive: 0x2a6cff, emissiveIntensity: 0, roughness: 0.35 });
  const frameMat = kit.mat(0xcdcac3, { unique: true, emissive: 0x0d1d3a, emissiveIntensity: 0 });
  const winMat = kit.mat(0x2f3e4d, { unique: true, roughness: 0.2 });
  const faceDefs = [[0, 1], [Math.PI / 2, 1], [Math.PI, 1], [-Math.PI / 2, 1]];
  const isWin = (c, r) => { const fc = c % 9, fr = r % 9; return r < 36 && fc >= 3 && fc <= 5 && fr >= 3 && fr <= 5; };
  faceDefs.forEach(([ry], fi) => {
    const g = new THREE.Group(); g.rotation.y = ry; scene.add(g);
    const blocks = [], wins = [], frames = [], recess = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const x = -HW + (c + 0.5) * CW, y = (r + 0.5) * CHh;
      const o = { p: [x, y, HW], s: [CW * 0.9, CHh * 0.9, 0.3], c, r, d: Math.hypot(x + HW * (fi % 2 ? -1 : 1), y) };
      (isWin(c, r) ? wins : blocks).push(o);
    }
    for (let c = 0; c <= COLS; c += 9) frames.push({ p: [-HW + c * CW, HT / 2, HW + 0.08], s: [0.32, HT, 0.5] });
    for (let r = 0; r <= 36; r += 9) frames.push({ p: [0, r * CHh, HW + 0.08], s: [2 * HW + 0.3, 0.32, 0.5] });
    frames.push({ p: [0, HT - 0.1, HW + 0.08], s: [2 * HW + 0.3, 0.4, 0.5] });
    for (let fc = 0; fc < 5; fc++) for (let fr = 0; fr < 4; fr++) recess.push({ p: [-HW + (fc * 9 + 4.5) * CW, (fr * 9 + 4.5) * CHh, HW - 0.12], s: [3 * CW, 3 * CHh, 0.1] });
    const bm = instBoxes(g, blockMat, blocks, true), wm = instBoxes(g, blockMat, wins, false);
    instBoxes(g, frameMat, frames, false);
    const rm = instBoxes(g, winMat, recess, false); rm.visible = false;
    [bm, wm].forEach((m, k) => { (k ? wins : blocks).forEach((o, i) => m.setColorAt(i, col.set(0xe8eef2).offsetHSL(0, 0, (((o.c * 7 + o.r * 3) % 5) - 2) * 0.012))); m.instanceColor.needsUpdate = true; });
    faces.push({ g, bm, wm, rm, blocks, wins });
  });
  const poseFaceBlocks = (F, k, list, m, mode) => {
    list.forEach((o, i) => {
      let s = 1, out = 0;
      if (mode === 'tile') { s = clamp(k * 1.8 - o.d / 70, 0, 1); out = (1 - ease.out(s)) * 3; }
      if (mode === 'punch') { const q = clamp(k * 1.6 - (o.r / 41) * 0.6, 0, 1); s = 1 - q; out = q * 4; }
      _o.position.set(o.p[0], o.p[1], o.p[2] + out); _o.rotation.set(0, 0, 0);
      _o.scale.set(o.s[0] * Math.max(0.01, s), o.s[1] * Math.max(0.01, s), o.s[2]); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  let facadeState = '';
  const setFacade = (state, k = 1) => {   // 'off' | 'tile' | 'full' | 'punch' | 'open'
    if (state === facadeState && (state === 'off' || state === 'full' || state === 'open')) return;
    facadeState = state;
    faces.forEach(F => {
      F.g.visible = state !== 'off'; if (state === 'off') return;
      if (state === 'tile') { poseFaceBlocks(F, k, F.blocks, F.bm, 'tile'); poseFaceBlocks(F, k, F.wins, F.wm, 'tile'); F.wm.visible = true; F.rm.visible = false; }
      if (state === 'full') { poseFaceBlocks(F, 1, F.blocks, F.bm, ''); poseFaceBlocks(F, 1, F.wins, F.wm, ''); F.wm.visible = true; F.rm.visible = false; }
      if (state === 'punch') { poseFaceBlocks(F, 1, F.blocks, F.bm, ''); poseFaceBlocks(F, k, F.wins, F.wm, 'punch'); F.wm.visible = true; F.rm.visible = true; }
      if (state === 'open') { poseFaceBlocks(F, 1, F.blocks, F.bm, ''); F.wm.visible = false; F.rm.visible = false; }
    });
  };

  // ---------------- double skin: inner glass wall + walkways in the gap ----------------
  const skin = new THREE.Group(); scene.add(skin); skin.visible = false;
  const innerGlass = new THREE.MeshStandardMaterial({ color: 0xbfe0f2, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const innerWalls = [];
  for (let k = 0; k < 4; k++) { const g = new THREE.Group(); g.rotation.y = k * Math.PI / 2; skin.add(g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2 * IN, HT), innerGlass); p.position.set(0, HT / 2, IN); g.add(p);
    const mul = []; for (let x = -IN; x <= IN + 0.01; x += 1.95) mul.push({ p: [x, HT / 2, IN], s: [0.1, HT, 0.12] });
    for (let f = 0; f <= 9; f++) mul.push({ p: [0, Math.min(FL(f), HT - 0.3), IN], s: [2 * IN, 0.18, 0.14] });
    instBoxes(g, kit.mat(0x5d6670), mul, false); innerWalls.push(g); }
  const walkMat = kit.mat(0x9aa0a6, { unique: true, emissive: 0x8fc6ff, emissiveIntensity: 0 });
  { const w = []; for (let f = 0; f <= 8; f++) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const cx = Math.sin(a) * (IN + 0.75), cz = Math.cos(a) * (IN + 0.75);
      w.push({ p: [cx, FL(f) + 0.08, cz], s: k % 2 ? [1.4, 0.16, 2 * HW] : [2 * HW, 0.16, 1.4] }); }
    instBoxes(skin, walkMat, w, false);
    const rail = []; for (let f = 1; f <= 8; f++) for (let x = -HW; x <= HW; x += 1.2) rail.push({ p: [x, FL(f) + 0.55, IN + 0.1], s: [0.04, 1.0, 0.04] }); instBoxes(skin, kit.mat(0x5d6670), rail, false); }
  const gapFolk = [];
  for (let n = 0; n < 10; n++) { const p = local(kit, skin, [0, 0, 0], CLOTH[(n + 2) % 8], 0.95); gapFolk.push({ p, x0: -18 + n * 4, v: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.2), f: 3 }); }
  on(t => gapFolk.forEach(g => { const x = -20 + ((((g.x0 + 20) + g.v * t) % 40) + 40) % 40; g.p.position.set(x, FL(g.f) + 0.16, IN + 0.75); g.p.rotation.y = g.v > 0 ? Math.PI / 2 : -Math.PI / 2; }));
  const gapLights = []; for (let f = 0; f <= 8; f++) { const l = kit.box(skin, [2 * HW, 0.08, 0.2], 0xffffff, [0, FL(f) + 4.1, IN + 1.3], { emissive: 0x9fd0ff, emissiveIntensity: 0 }); gapLights.push(l); }
  const gapLightMat = gapLights[0].material;

  // ---------------- interior (white): floors, heart, funnel galleries, stairs, books ----------------
  const inner = new THREE.Group(); scene.add(inner); inner.visible = false;
  const wMat = kit.mat(WHITE, { unique: true });
  const ring = (parent, y, hole, outer, th, material) => {   // square ring slab
    const w = outer - hole, list = [];
    list.push({ p: [0, y, (hole + outer) / 2], s: [2 * outer, th, w] }, { p: [0, y, -(hole + outer) / 2], s: [2 * outer, th, w] });
    list.push({ p: [(hole + outer) / 2, y, 0], s: [w, th, 2 * hole] }, { p: [-(hole + outer) / 2, y, 0], s: [w, th, 2 * hole] });
    return instBoxes(parent, material, list, false);
  };
  kit.box(inner, [2 * IN, 0.12, 2 * IN], WHITE, [0, 0.0, 0], { material: wMat });
  const lowFloors = new THREE.Group(); inner.add(lowFloors);
  for (let f = 1; f <= 3; f++) ring(lowFloors, FL(f), HH + 0.4, IN, 0.4, wMat);
  // heart: four storeys, 14 m cube, skylight
  const heart = new THREE.Group(); inner.add(heart);
  { const hw = []; hw.push({ p: [0, HTOP / 2, HH], s: [2 * HH + 0.5, HTOP, 0.5] }, { p: [0, HTOP / 2, -HH], s: [2 * HH + 0.5, HTOP, 0.5] }, { p: [HH, HTOP / 2, 0], s: [0.5, HTOP, 2 * HH] }, { p: [-HH, HTOP / 2, 0], s: [0.5, HTOP, 2 * HH] });
    instBoxes(heart, wMat, hw, false);
    ring(heart, HTOP + 0.3, 3, HH + 0.25, 0.6, wMat); }
  { const j = [];
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let u = -HH + 0.97; u < HH; u += 0.97 * 2) j.push({ p: [sa * (HH - 0.27) + ca * u, HTOP / 2, ca * (HH - 0.27) - sa * u], s: s % 2 ? [0.03, HTOP, 0.04] : [0.04, HTOP, 0.03] });
      for (let y = 0.97 * 2; y < HTOP; y += 0.97 * 2) j.push({ p: [sa * (HH - 0.27), y, ca * (HH - 0.27)], s: s % 2 ? [0.03, 0.04, 2 * HH - 0.5] : [2 * HH - 0.5, 0.04, 0.03] }); }
    for (let u = -HH + 0.97; u < HH; u += 0.97) { j.push({ p: [u, 0.07, 0], s: [0.03, 0.02, 2 * HH - 0.5] }); j.push({ p: [0, 0.07, u], s: [2 * HH - 0.5, 0.02, 0.03] }); }
    instBoxes(heart, kit.mat(0xc9c9c4), j, false);
    const sk = []; for (let u = -3; u <= 3.01; u += 1) { sk.push({ p: [u, HTOP + 0.15, 0], s: [0.08, 0.12, 6] }); sk.push({ p: [0, HTOP + 0.15, u], s: [6, 0.12, 0.08] }); } instBoxes(heart, kit.mat(0x9aa0a6), sk, false); }
  const heartFolk = []; for (let n = 0; n < 5; n++) { const p = local(kit, heart, [0, 0, 0], CLOTH[(n + 3) % 8]); heartFolk.push({ p, a0: n * 1.25, r: 3.6 + (n % 2) * 1.6 }); }
  on(t => heartFolk.forEach((f, n) => { const a = f.a0 + t * 0.12 * (n % 2 ? 1 : -1); f.p.position.set(Math.cos(a) * f.r, 0.06, Math.sin(a) * f.r); f.p.rotation.y = -a; }));
  const motes = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0xffffff, { emissive: 0xfff4d0, emissiveIntensity: 1 })); heart.add(m); motes.push({ m, x: (r0() - 0.5) * 6, z: (r0() - 0.5) * 6, ph: r0() }); }
  on(t => motes.forEach(o => { const u = (o.ph + t * 0.03) % 1; o.m.position.set(o.x + Math.sin(t * 0.7 + o.ph * 9) * 0.4, HTOP * (1 - u), o.z + Math.cos(t * 0.6 + o.ph * 7) * 0.4); }));
  const skyMat = kit.mat(0xffffff, { unique: true, emissive: 0xdbeaff, emissiveIntensity: 1.0 });
  const skylight = kit.box(heart, [6, 0.2, 6], 0, [0, HTOP + 0.3, 0], { material: skyMat });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, HTOP, 4, 1, true), beamMat); shaft.rotation.y = Math.PI / 4; shaft.position.y = HTOP / 2 + 0.2; heart.add(shaft);
  const pool = kit.box(heart, [2.6, 0.06, 2.6], 0x8fc7de, [0, 0.07, 0], { roughness: 0.15 });
  const ripples = []; for (let n = 0; n < 3; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 32), kit.mat(0xffffff, { unique: true, transparent: true })); m.rotation.x = Math.PI / 2; m.position.y = 0.14; heart.add(m); ripples.push(m); }
  // ground-floor warehouse shelves (S9-S10)
  const ware = new THREE.Group(); inner.add(ware);
  const wareList = [], wareBooks = [];
  for (let x = -17; x <= 17; x += 3.4) for (let z = -17; z <= 17; z += 2.6) { const c = Math.abs(x) < HH + 1 && Math.abs(z) < HH + 1;
    wareList.push({ p: [x, 1.1, z], s: [2.8, 2.2, 0.6], c });
    for (let rr = 0; rr < 3; rr++) for (const sz of [-1, 1]) wareBooks.push({ p: [x, 0.55 + rr * 0.68, z + sz * 0.32], s: [2.6, 0.46, 0.05], c, col: BOOKC[(rr + Math.round(x * 3 + z) + (sz > 0 ? 0 : 4)) % BOOKC.length] }); }
  const wareM = instBoxes(ware, kit.mat(0xb9bec4), wareList, false), wareBM = instBoxes(ware, kit.mat(0xffffff), wareBooks, false);
  wareBooks.forEach((b, i) => wareBM.setColorAt(i, col.set(b.col))); wareBM.instanceColor.needsUpdate = true;
  const poseWare = k => { [[wareList, wareM], [wareBooks, wareBM]].forEach(([L, m]) => { L.forEach((o, i) => { const s = o.c ? 1 - k : 1; _o.position.set(o.p[0] * (o.c ? 1 + k * 0.6 : 1), o.p[1] - (o.c ? k * 2.4 : 0), o.p[2]); _o.rotation.set(0, 0, 0); _o.scale.set(o.s[0], o.s[1] * Math.max(0.01, s), o.s[2]); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.instanceMatrix.needsUpdate = true; }); };
  const wareFolk = []; for (let n = 0; n < 12; n++) { const p = local(kit, ware, [0, 0, 0], CLOTH[n % 8]); wareFolk.push({ p, z: -15.7 + (n % 6) * 5.2, x0: n * 6, v: n % 2 ? 0.8 : -0.7 }); }
  on(t => wareFolk.forEach(w => { const x = -18 + ((((w.x0) + w.v * t) % 36) + 36) % 36; w.p.position.set(x, 0, w.z); }));

  // gallery levels: each is a ring slab; a bookshelf wall rises on the riser behind it; a white balustrade at its edge
  const levels = [];
  const allBooks = [];
  for (let k = 0; k < 5; k++) {
    const g = new THREE.Group(); inner.add(g);
    const y = GY[k], hole = GWk[k], back = GWk[k + 1];
    ring(g, y, hole, IN, 0.45, wMat);
    const top = k < 4 ? GY[k + 1] : HT;
    // white shelf wall on the four risers (facing the void)
    const sw = []; for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2; const ca = Math.cos(a), sa = Math.sin(a);
      sw.push({ p: [sa * (back + 0.3), (y + top) / 2, ca * (back + 0.3)], s: s % 2 ? [0.6, top - y, 2 * back] : [2 * back, top - y, 0.6] }); }
    instBoxes(g, wMat, sw, false);
    // shelf boards
    const boards = []; const nb = Math.floor((top - y - 0.6) / 0.62);
    for (let s = 0; s < 4; s++) for (let rr = 0; rr <= nb; rr++) { const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), yy = y + 0.25 + rr * 0.62;
      boards.push({ p: [sa * (back - 0.05), yy, ca * (back - 0.05)], s: s % 2 ? [0.3, 0.05, 2 * back - 0.2] : [2 * back - 0.2, 0.05, 0.3] }); }
    instBoxes(g, wMat, boards, false);
    for (let s = 0; s < 4; s++) for (let rr = 0; rr < nb; rr++) {
      const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), yy = y + 0.27 + rr * 0.62;
      for (let u = -back + 0.3; u < back - 0.3; u += 0.17 + ((Math.abs(u * 13.7 + rr) % 1) * 0.05)) {
        if (Math.abs(u) > back - 1.3 && rr < 4) continue;       // keep the stair landings clear
        const h = 0.38 + ((u * 31.3 + rr * 7) % 1 + 1) % 1 * 0.16;
        const px = s % 2 ? sa * (back - 0.2) : u, pz = s % 2 ? u : ca * (back - 0.2);
        allBooks.push({ p: [px, yy + h / 2, pz], s: s % 2 ? [0.24, h, 0.13] : [0.13, h, 0.24], c: BOOKC[Math.floor(((u * 17.3 + rr * 5.1 + s * 3 + k) % 10 + 10) % 10)], lv: k, ang: Math.atan2(px, pz) });
      }
    }
    // balustrade along the hole edge
    const bal = []; for (let s = 0; s < 4; s++) { if (k === 1 && s === 0) continue; const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      bal.push({ p: [sa * (hole + 0.1), y + 0.75, ca * (hole + 0.1)], s: s % 2 ? [0.18, 1.05, 2 * hole + 0.2] : [2 * hole + 0.2, 1.05, 0.18] }); }
    instBoxes(g, wMat, bal, false);
    levels.push({ g, y });
  }
  // books on the gallery shelves: white at first (S13-S14), colour from S15
  const booksM = instBoxes(inner, kit.mat(0xffffff, { unique: true }), allBooks.map(b => ({ p: b.p, s: b.s })), false);
  const bookCols = allBooks.map(b => new THREE.Color(b.c)), bookWhite = new THREE.Color(0xf6f6f2);
  let bookK = -1;
  const setBookColour = (t0) => { // t0: seconds since colour wave start (or <0 for white)
    const k = Math.round(clamp(t0 / 2.0, 0, 1.2) * 60) / 60; if (k === bookK) return; bookK = k;
    allBooks.forEach((b, i) => { const local = clamp(k * 1.5 - ((b.ang + Math.PI) / (2 * Math.PI)) * 0.5 - b.lv * 0.05, 0, 1); booksM.setColorAt(i, col.copy(bookWhite).lerp(bookCols[i], local)); });
    booksM.instanceColor.needsUpdate = true;
  };
  setBookColour(-1);
  // stairs: paired flights on the terrace lips, alternately turned (zigzag up the funnel)
  const flights = [];
  for (let k = 0; k < 4; k++) {
    const y0 = GY[k], y1 = GY[k + 1], lip0 = GWk[k], lip1 = GWk[k + 1];
    for (const side of [1, -1]) {
      const g = new THREE.Group(); inner.add(g);
      const s = (k + (side > 0 ? 0 : 2)) % 4, a = s * Math.PI / 2; g.rotation.y = a;   // which face of the funnel
      const z = (lip0 + lip1) / 2 + 0.2, n = 14, run = 6.2, dir = (k % 2 ? -1 : 1) * side;
      const steps = [];
      for (let i = 0; i < n; i++) steps.push({ p: [dir * (-run / 2 + (i + 0.5) * run / n), y0 + (i + 1) * (y1 - y0) / n - 0.12, z], s: [run / n + 0.02, 0.22, 1.8] });
      const m = instBoxes(g, wMat, steps, false);
      const str = kit.box(g, [run + 0.4, 0.35, 0.12], WHITE, [0, (y0 + y1) / 2 - 0.2, z - 0.95], { material: wMat }); str.rotation.z = dir * Math.atan2(y1 - y0, run);
      flights.push({ g, m, steps, k });
    }
  }
  const poseFlight = (F, k) => { F.steps.forEach((o, i) => { const s = clamp(k * F.steps.length - i, 0, 1); _o.position.set(o.p[0], o.p[1] + (1 - s) * 0.8, o.p[2]); _o.rotation.set(0, 0, 0); _o.scale.set(o.s[0], o.s[1], o.s[2] * Math.max(0.01, s)); _o.updateMatrix(); F.m.setMatrixAt(i, _o.matrix); }); F.m.instanceMatrix.needsUpdate = true; };
  // readers in the galleries
  const galFolk = [];
  for (let n = 0; n < 22; n++) { const k = n % 5; const p = local(kit, inner, [0, 0, 0], CLOTH[(n + 1) % 8]); galFolk.push({ p, k, s: (k === 1 && n % 4 === 0) ? 2 : n % 4, u0: (n * 3.7) % 10 - 5, v: n % 2 ? 0.5 : -0.45 }); }
  on(t => galFolk.forEach(f => { const a = f.s * Math.PI / 2, d = (GWk[f.k] + GWk[f.k + 1]) / 2 + 0.6, u = f.u0 + Math.sin(t * f.v + f.u0) * 3;
    f.p.position.set(Math.sin(a) * d + Math.cos(a) * u, GY[f.k] + 0.22, Math.cos(a) * d - Math.sin(a) * u); }));
  // roof: slab with a glass skylight over the funnel + terrace
  const roof = new THREE.Group(); scene.add(roof); roof.visible = false;
  ring(roof, HT - 0.3, IN - 1.5, HW, 0.6, kit.mat(0xd9d6cf));
  const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(2 * (IN - 1.5), 0.1, 2 * (IN - 1.5)), new THREE.MeshStandardMaterial({ color: 0xcfe8f6, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.1 }));
  roofGlass.position.y = HT - 0.2; roof.add(roofGlass);
  { const g = []; for (let x = -IN + 1.5; x <= IN - 1.5 + 0.01; x += 3.9) { g.push({ p: [x, HT - 0.1, 0], s: [0.18, 0.25, 2 * (IN - 1.5)] }); g.push({ p: [0, HT - 0.1, x], s: [2 * (IN - 1.5), 0.25, 0.18] }); } instBoxes(roof, kit.mat(0x8e959c), g, false);
    const par = []; for (let x = -HW; x <= HW; x += 1.1) for (const s of [-1, 1]) { par.push({ p: [x, HT + 0.55, s * (HW - 0.3)], s: [0.06, 1.1, 0.06] }); par.push({ p: [s * (HW - 0.3), HT + 0.55, x], s: [0.06, 1.1, 0.06] }); }
    for (const s of [-1, 1]) { par.push({ p: [0, HT + 1.1, s * (HW - 0.3)], s: [2 * HW, 0.08, 0.1] }); par.push({ p: [s * (HW - 0.3), HT + 1.1, 0], s: [0.1, 0.08, 2 * HW] }); }
    instBoxes(roof, kit.mat(0x5d6670), par, false);
    for (const [x, z] of [[-19, 19.5], [-16, -19.6], [19.5, -14], [-19.6, -8]]) kit.box(roof, [2.4, 0.5, 1.2], 0xb08a5a, [x, HT, z]); }
  const roofFolk = [];
  for (let n = 0; n < 16; n++) { const s = n % 4, u = -16 + (n * 7.3) % 32; const p = local(kit, roof, [0, HT, 0], CLOTH[(n + 4) % 8]); const a = s * Math.PI / 2; p.position.set(Math.sin(a) * (HW - 1.4) + Math.cos(a) * u, HT, Math.cos(a) * (HW - 1.4) - Math.sin(a) * u); roofFolk.push(p); }

  // golden-hour stream of visitors (S18+)
  const stream = [];
  for (let n = 0; n < 46; n++) { const p = local(kit, scene, [0, 0, 0], CLOTH[(n + 1) % 8]); p.visible = false; stream.push({ p, ph: n / 46, x: -14 + (n % 9) * 3.4 }); }
  on(t => stream.forEach(w => { w.p.visible = t >= T0(18) && t < T0(20); if (!w.p.visible) return; const u = ((t - T0(18)) * 0.06 + w.ph) % 1; w.p.position.set(w.x * (1 - 0.6 * u), Math.abs(Math.sin(t * 8 + w.ph * 30)) * 0.06, lerp(STZ - 14, HW + 1.2, u)); w.p.rotation.y = Math.PI; }));

  // ---------------- Gus ----------------
  const GS = 0.55;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(w => (w.rotation.x = w.userData.side * 1.45));
  // the gag shelf: a low white bench on level 1 in front of the +z riser, 12 books
  const GL = 1, GYF = GY[GL] + 0.22, GZ = GWk[GL + 1] - 0.9;         // floor height, bench z
  const bench = kit.box(inner, [3.6, 0.5, 1.1], WHITE, [0, GYF, GZ - 0.2], { material: wMat });
  const RAIN = [0xd8362f, 0xe8762e, 0xf2c14e, 0x7cb342, 0x3a9a6a, 0x00897b, 0x2f6fb3, 0x1d3557, 0x8a4fb0, 0xc2185b];
  const startOrder = [4, 8, 1, 6, 0, 9, 3, 7, 2, 5];
  const gb = RAIN.map((c, i) => { const piv = new THREE.Group(); inner.add(piv); const b = kit.box(piv, [0.13, 0.6, 0.42], c, [0.065, 0, 0]); return { piv, b, ci: i }; });
  const slotX = j => -1.15 + j * 0.15;
  const BY = GYF + 0.5;
  // the reader who borrows the red book
  const reader = local(kit, inner, [-2.3, GYF, GZ + 0.25], 0x2f6fb3); reader.rotation.y = 0;
  // final perch: a stone bench on the square
  const GUSF = V3(24, 0, 50), GSF = 2.7;
  const perch = new THREE.Group(); scene.add(perch); perch.visible = false;
  kit.box(perch, [6, 0.9, 2.2], 0x9c9488, [GUSF.x, 0, GUSF.z]); kit.box(perch, [6.4, 0.16, 2.5], 0xbab2a5, [GUSF.x, 0.9, GUSF.z]);
  GUSF.y = 1.06;

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.12, Y2 = 0.82;
  const YEL = { color: '#ffd34a' }, RED = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  const wn = {
    half: wAt(/^half/i, 0), sun: wAt(/^sunlight/i, 2), fades: wAt(/^fades/i, 2), cube: wAt(/^cube/i, 3), forty: wAt(/^(40|forty)/i, 4), wide: wAt(/^wide/i, 4), nine: wAt(/^(9|nine)/i, 4),
    blocks: wAt(/^blocks/i, 5), grid: wAt(/^grid/i, 6), walk: wAt(/^walkway/i, 7), blue: wAt(/^blue/i, 8), ware: wAt(/^warehouse/i, 9), nothing: wAt(/^nothing/i, 10),
    heart: wAt(/^heart/i, 11), four: wAt(/^(4|four)/i, 11), fourteen: wAt(/^(14|fourteen)/i, 11), sky: wAt(/^skylight/i, 11), pool: wAt(/^pool/i, 12), silence: wAt(/^silence/i, 12),
    pyr: wAt(/^pyramid/i, 13), five: wAt(/^(5|five)/i, 14), stairs: wAt(/^stairs/i, 14), books: wAt(/^books/i, 15), rainbow: wAt(/^rainbow/i, 16), red: wAt(/^red/i, 16), down: wAt(/^down/i, 16),
    terrace: wAt(/^terrace/i, 17), y2011: wAt(/^(2011|two)/i, 18), yi: wAt(/^(yi|yee)/i, 18),
  };
  H(lbl('STUTTGART'), 0.25, T0(1), 0, Y1, 0.1);
  H(lbl('HALF A MILLION', YEL), wn.half ?? 1.6, T0(1), 0, Y2, 0.075);
  H(lbl('GLASS BOX'), T0(1) + 0.4, T0(2), 0, Y1, 0.1);
  H(lbl('SUN DAMAGE', RED), wn.sun ?? T0(2) + 1.4, T0(3), 0, Y1, 0.09);
  H(lbl('FADED SPINES', RED), wn.fades ?? T0(2) + 2.4, T0(3), 0, Y2, 0.08);
  H(lbl('JUST A CUBE', YEL), wn.cube ?? T0(3) + 2.0, T0(4), 0, Y1, 0.09);
  H(lbl('40 m TALL', YEL), wn.forty ?? T0(4) + 0.2, T0(5), 0, Y1, 0.09);
  H(lbl('44 m WIDE'), wn.wide ?? T0(4) + 1.4, T0(5), 0, Y2, 0.08);
  H(lbl('9 + 2 FLOORS', YEL), wn.nine ?? T0(4) + 2.2, T0(5), 0, Y2 - 0.3, 0.08);
  H(lbl('GLASS BLOCKS', BLU), wn.blocks ?? T0(5) + 1.0, T0(6), 0, Y1, 0.085);
  H(lbl('SOFT LIGHT'), T0(5) + 2.0, T0(6), 0, Y2, 0.08);
  H(lbl('STRICT GRID', YEL), wn.grid ?? T0(6) + 1.2, T0(7), 0, Y1, 0.09);
  H(lbl('DOUBLE SKIN', BLU), T0(7) + 0.6, T0(8), 0, Y1, 0.09);
  H(lbl('WALKWAY'), wn.walk ?? T0(7) + 2.4, T0(8), 0, Y2, 0.08);
  H(lbl('GLOWS BLUE', BLU), wn.blue ?? T0(8) + 2.0, T0(9), 0, Y1, 0.1);
  H(lbl('WAREHOUSE?', RED), wn.ware ?? T0(9) + 2.0, T0(10), 0, Y1, 0.09);
  H(lbl('EMPTY ROOM', YEL), wn.nothing ?? T0(10) + 2.0, T0(11), 0, Y1, 0.09);
  H(lbl('THE HEART', YEL), wn.heart ?? T0(11) + 0.2, T0(12), 0, Y1, 0.1);
  H(lbl('4 STOREYS'), wn.four ?? T0(11) + 0.8, T0(12), 0, Y2, 0.08);
  H(lbl('14 m CUBE', BLU), wn.fourteen ?? T0(11) + 1.8, T0(12), 0, Y2 - 0.3, 0.08);
  H(lbl('SILENCE', BLU), wn.silence ?? T0(12) + 2.8, T0(13), 0, Y1, 0.1);
  H(lbl('UPSIDE DOWN', YEL), wn.pyr ?? T0(13) + 3.0, T0(14), 0, Y1, 0.09);
  H(lbl('PYRAMID', YEL), (wn.pyr ?? T0(13) + 3.0) + 0.15, T0(14), 0, Y2, 0.09);
  H(lbl('5 LEVELS', YEL), wn.five ?? T0(14) + 0.3, T0(15), 0, Y1, 0.1);
  H(lbl('ZIGZAG STAIRS'), wn.stairs ?? T0(14) + 1.8, T0(15), 0, Y2, 0.075);
  H(lbl('ALL WHITE'), T0(15) + 0.3, T0(16), 0, Y1, 0.1);
  H(lbl('ONLY COLOUR', YEL), wn.books ?? T0(15) + 2.4, T0(16), 0, Y2, 0.085);
  H(lbl('ROOF TERRACE', YEL), wn.terrace ?? T0(17) + 2.4, T0(18), 0, Y1, 0.085);
  H(lbl('OPENED 2011', YEL), wn.y2011 ?? T0(18) + 0.8, T0(19), 0, Y1, 0.09);
  H(lbl('EUN YOUNG YI'), wn.yi ?? T0(18) + 2.4, T0(19), 0, Y2, 0.08);
  H(lbl('STUTTGART'), T0(19) + 0.3, END + 1, 0, 1.3, 0.11);
  H(lbl('CITY LIBRARY'), T0(19) + 0.5, END + 1, 0, 1.03, 0.095);
  H(lbl('Germany · 2011', { color: '#ffe9c2' }), T0(19) + 1.0, T0(20), 0, 0.77, 0.065);
  const nextB = H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(20) + 0.6, END + 1, 0.36, -0.5, 0.11);
  const myR = kit.bubble(scene, 'My rainbow!', [0, 0, 0], 0.5); myR.visible = false;
  const proud = kit.bubble(scene, 'Perfect.', [0, 0, 0], 0.45); proud.visible = false;

  // ---------------- night helpers (S8) ----------------
  const dayBg = { v: null };
  const nightTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#060b1c'); gr.addColorStop(0.6, '#16244a'); gr.addColorStop(1, '#1c2c52'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const fogDay = scene.fog.color.clone();
  let nightOn = false;
  let lastNight = 0;
  const setNight = (k) => {
    if (k === lastNight) return; lastNight = k;
    const n = k > 0.001;
    if (n && !nightOn) { dayBg.v = scene.background; scene.background = nightTex; nightOn = true; }
    if (!n && nightOn) { scene.background = dayBg.v; scene.fog.color.copy(fogDay); nightOn = false; }
    sun.intensity = 2.6 * (1 - 0.92 * k); hemi.intensity = 1.5 * (1 - 0.8 * k);
    if (n) scene.fog.color.copy(fogDay).lerp(new THREE.Color(0x1c2c52), k);
    blockMat.emissiveIntensity = 1.5 * k; frameMat.emissiveIntensity = 1.2 * k; gapLightMat.emissiveIntensity = 2.0 * k; walkMat.emissiveIntensity = 0.8 * k;
  };

  // ---------------- timeline ----------------
  const tileT = wn.blocks ? wn.blocks - 0.8 : T0(5) + 0.3;
  const stepIn = k => T0(13) + 1.6 + k * 0.45;
  const gagA = T0(16), gagSort = gagA + 0.3, gagPull = (wn.red ?? T0(16) + 3.0) - 0.2, gagFall = (wn.down ?? gagPull + 0.9) - 0.1;
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    const night = t >= T0(8) && t < T0(9) ? prog(t, T0(8) + 0.1, 1.0) : 0;
    setNight(night);

    // S0 piles
    const pOn = t < T0(1) + 0.4; pileM.m.visible = pOn; if (pOn) posePiles(t < T0(1) ? prog(t, 0.9, 2.4, ease.out) : 1 - prog(t, T0(1), 0.4));
    // S1-S2 naive box
    const nOn = t >= T0(1) && t < T0(3) + 1.0;
    naive.visible = nOn;
    if (nOn) {
      const drop = prog(t, T0(1), 0.6, ease.in);
      const squash = t >= T0(3) ? prog(t, T0(3) + 0.1, 0.8, ease.in) : 0;
      naive.position.y = 40 * (1 - drop); naive.scale.set(1 - 0.2 * squash, Math.max(0.01, 1 - squash), 1 - 0.2 * squash);
      poseNaiveFill(t < T0(2) ? prog(t, T0(1) + 0.5, D(1) - 0.5, ease.linear || (x => x)) : 1);
      setNaiveFade(t >= T0(2) ? prog(t, (wn.fades ?? T0(2) + 2.2) - 0.6, 1.4) : 0);
    }
    const ry = t >= T0(2) && t < T0(3) ? prog(t, (wn.sun ?? T0(2) + 1.2) - 0.6, 0.6) : 0;
    rays.forEach((m, n) => { m.visible = ry > 0; m.position.x = -24 + n * 6 + Math.sin(t * 1.3 + n) * 0.8; }); rayMat.opacity = 0.35 * ry;

    // S3-S6 massing cube
    const mOn = t >= T0(3) + 0.7 && t < T0(7);
    mass.visible = mOn;
    if (mOn) { const k = prog(t, T0(3) + 0.7, 1.0, ease.back); mass.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); mass.position.y = HT / 2 * Math.max(0.01, k); mass.rotation.y = (1 - prog(t, T0(3) + 0.7, 1.6, ease.out)) * 3.2;
      massMat.color.set(t >= T0(6) ? 0x3d4f60 : 0xd9d6cf); }
    floorBands.forEach((b, i) => { const ta = T0(4) + 0.3 + i * 0.32; b.visible = t >= ta && t < T0(5) + 0.4; if (b.visible) { const k = prog(t, ta, 0.3, ease.back); b.scale.set(Math.max(0.01, k), 1 + 2 * (1 - Math.min(1, k)), Math.max(0.01, k)); } });
    // facade
    if (t < tileT) setFacade('off');
    else if (t < T0(6)) setFacade('tile', prog(t, tileT, 2.2, x => x));
    else if (t < T0(7)) setFacade('punch', prog(t, (wn.grid ?? T0(6) + 1.0) - 0.4, 1.4, x => x));
    else setFacade('open');
    // double skin + interior
    skin.visible = t >= T0(7);
    innerWalls.forEach((g, k) => { const s = t < T0(8) ? prog(t, T0(7) + 0.2 + k * 0.1, 0.8, ease.out) : 1; g.position.y = (1 - s) * 44; });
    inner.visible = t >= T0(7);
    roof.visible = t >= T0(7);
    // S9-S10 warehouse -> heart
    ware.visible = t >= T0(9) && t < T0(11);
    if (ware.visible) poseWare(t < T0(10) ? 0 : prog(t, T0(10) + 0.3, 1.2, ease.inOut));
    const hk = t < T0(10) ? (t >= T0(11) ? 1 : 0) : prog(t, T0(10) + 1.0, 1.6, ease.out);
    heart.visible = t >= T0(10) || t < T0(9);
    heart.scale.set(1, Math.max(0.01, t >= T0(11) || t < T0(9) ? 1 : hk), 1);
    // heart light + pool
    beamMat.opacity = t >= T0(11) && t < T0(13) ? 0.16 + 0.05 * Math.sin(t * 2) : 0.0;
    skyMat.emissiveIntensity = 1.0 + (t >= T0(11) && t < T0(12) ? 0.6 * prog(t, (wn.sky ?? T0(11) + 3) - 0.5, 0.6) : 0);
    ripples.forEach((m, n) => { const u = ((t * 0.5) + n / 3) % 1; m.scale.setScalar(0.1 + 1.15 * u); m.material.opacity = 0.9 * (1 - u); });
    // S13 levels step out, S14 stairs grow
    levels.forEach((L, k) => { const s = t < T0(13) ? 1 : prog(t, stepIn(k), 0.55, ease.back); L.g.position.y = (1 - Math.min(1, s)) * 6; L.g.visible = t < T0(13) || t >= stepIn(k) - 0.01; });
    flights.forEach((F, i) => { const k = t < T0(14) ? (t < T0(13) ? 1 : 0) : prog(t, T0(14) + 0.5 + F.k * 0.55, 0.8, x => x); poseFlight(F, k); F.g.visible = k > 0.001; });
    // S15 books get colour; white before
    if (t < T0(15) && t >= T0(13)) setBookColour(-1);
    else if (t >= T0(15)) setBookColour(t - (T0(15) + 1.2));
    else setBookColour(5);

    // Gus gag S16: sorts books into rainbow, reader takes red, rest topple
    let gOn = false; head.rotation.set(0, 0, 0); myR.visible = false; proud.visible = false;
    const sortK = clamp((t - gagSort) / Math.max(0.5, (gagPull - 0.5) - gagSort));
    gb.forEach((b, i) => {
      const from = startOrder.indexOf(i), to = i;
      const step = clamp(sortK * 10 - Math.abs(from - to) * 0.0 - (9 - to) * 0.6, 0, 1);
      let x = lerp(slotX(from), slotX(to), ease.inOut(step)), y = BY + 0.3, z = GZ + Math.sin(step * Math.PI) * 0.32, rz = 0;
      if (i === 0 && t >= gagPull) { const k = prog(t, gagPull, 0.6, ease.inOut); x = lerp(slotX(0), -1.95, k); y += k * 1.0; z = lerp(GZ, GZ + 0.1, k); }
      if (i > 0 && t >= gagFall) { rz = (Math.PI / 2 - 0.25 - (i > 1 ? 0.35 : 0)) * prog(t, gagFall + (i - 1) * 0.1, 0.22, ease.in); }
      b.piv.position.set(x, BY, z); b.b.position.set(0.065, 0.3, 0); b.piv.rotation.set(0, 0, rz);
      b.piv.visible = t >= T0(13) || t < T0(9);
    });
    reader.visible = t >= T0(13);
    if (reader.visible) { const k = t >= gagPull ? prog(t, gagPull - 0.3, 0.4) : 0; reader.position.set(-2.3 + 0.25 * k, GYF, GZ + 0.25); }
    if (t >= gagA && t < T0(17)) {
      gOn = true; gus.scale.setScalar(GS);
      // Gus walks along the bench pushing books, then stands proudly at the right end
      const gx = t < gagPull ? lerp(-1.25, 0.55, sortK) + Math.sin(t * 9) * 0.05 : 0.6;
      gus.position.set(t < gagPull ? gx : lerp(gx, 0.9, prog(t, gagPull - 0.2, 0.4)), GYF + 0.5, GZ - 0.42);
      gus.rotation.y = t < gagPull ? 0 : -Math.PI / 2 + 0.6;             // facing along the shelf, then turns toward camera
      if (t < gagPull) head.rotation.z = -0.3 + Math.abs(Math.sin(t * 9)) * 0.3;
      else if (t < gagFall) head.rotation.z = 0.25;
      else head.rotation.z = -0.25 - 0.15 * prog(t, gagFall + 1.0, 0.4);
      gus.position.y += t >= gagFall + 0.9 ? Math.abs(Math.sin((t - gagFall) * 10)) * 0.12 * (1 - prog(t, gagFall + 1.6, 0.6)) : 0;
      gus.userData.flap(t, t >= gagFall + 0.9 && t < gagFall + 1.5); if (!(t >= gagFall + 0.9 && t < gagFall + 1.5)) fold();
      proud.visible = t >= gagPull - 0.7 && t < gagFall; if (proud.visible) { proud.position.set(gus.position.x, gus.position.y + 1.0, gus.position.z); kit.popScale(proud, prog(t, gagPull - 0.7, 0.3, ease.back)); }
      myR.visible = t >= gagFall + 0.9; if (myR.visible) { myR.position.set(gus.position.x - 0.15, gus.position.y + 0.85, gus.position.z); kit.popScale(myR, prog(t, gagFall + 0.9, 0.3, ease.back)); }
    } else if (t >= T0(20) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(20), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(0, 2.5 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      const ac = lerp(-0.4, 0.4, clamp((t - T0(20)) / 6));
      gus.rotation.y = -Math.PI / 2 + ac + 0.6;                           // beak toward the camera, three-quarter
      head.rotation.y = -0.25 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn; perch.visible = t >= T0(18);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const onn = t >= h.a && t < h.b;
    if (!onn) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: fast low run along the tram street, then swing up over the square to the book piles
    .follow(0, (t, u) => {
      const k = clamp(u / 0.62), r = clamp((u - 0.62) / 0.38);
      const x0 = lerp(225, 95, k), x = lerp(x0, 10, ease.inOut(r)), y = 2.0 + 0.3 * Math.sin(u * 23) + 16 * ease.inOut(r), z = lerp(STZ - 1.0, 46, ease.inOut(r));
      return { pos: [x, y, z], look: [lerp(x0 - 7, 0, ease.inOut(r)), lerp(2.6, 1, ease.inOut(r)), lerp(STZ - 12, -2, ease.inOut(r))] };
    })
    // S1 glass box slams down and fills
    .add({ t0: T0(1), from: { pos: [50, 14, 62], look: [0, 16, 0] }, to: { pos: [34, 10, 46], look: [0, 18, 0] }, push: 0, drift: 0.25 })
    // S2 close along the glass: sun rays, fading spines
    .follow(T0(2), (t, u) => { const x = lerp(-20, 12, u); return { pos: [x, lerp(10, 14, u), 30], look: [x + 6, lerp(8, 12, u), 12] }; })
    // S3 the cube spins in
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 72, radius2: 58, height: 8, height2: 20, a0: 1.5, a1: -0.1, lookY: 17 }, push: 0, drift: 0 })
    // S4 rise up the face
    .follow(T0(4), (t, u) => { const a = lerp(0.3, 2.4, u), r = lerp(60, 54, u); return { pos: [Math.sin(a) * r, lerp(2.5, 14, ease.inOut(u)), Math.cos(a) * r], look: [0, lerp(19, 21, ease.inOut(u)), 0] }; }, { fov: 70 })
    // S5 close sweep across the tiling glass blocks
    .follow(T0(5), (t, u) => { const x = lerp(-26, 14, u); return { pos: [x, lerp(6, 16, u), 34], look: [x + 4, lerp(10, 18, u), 0] }; })
    // S6 orbit: windows punch out, all sides the same
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 74, radius2: 66, height: 18, height2: 26, a0: -0.75, a1: 0.85, lookY: 19 }, push: 0, drift: 0 })
    // S7 inside the gap between the skins
    .follow(T0(7), (t, u) => { const x = lerp(-19, 10, u); return { pos: [x, FL(3) + 2.5, IN + 0.75], look: [x + 6, FL(3) + 1.0, IN + 0.6] }; }, { fov: 62 })
    // S8 night glow from the square
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 84, radius2: 72, height: 6, height2: 12, a0: 0.55, a1: -0.15, lookY: 20 }, push: 0, drift: 0 })
    // S9 warehouse crawl on the ground floor
    .follow(T0(9), (t, u) => { const x = lerp(-18, 8, u); return { pos: [x, 3.9, -7.9], look: [x + 6, 0.6, -6.5] }; }, { fov: 60 })
    // S10 section view (front skin off): the heart rises out of the shelves
    .add({ t0: T0(10), from: { pos: [12, 7, 48], look: [0, 6, 0] }, to: { pos: [4, 9, 36], look: [0, 7, 0] }, push: 0, drift: 0.2 })
    // S11 inside the heart, looking up at the skylight
    .follow(T0(11), (t, u) => { const a = u * 3.0; return { pos: [Math.sin(a) * 5.2, lerp(1.6, 6.5, u), Math.cos(a) * 5.2], look: [0, lerp(8, HTOP, ease.inOut(u)), 0] }; }, { fov: 64 })
    // S12 glide down to the pool
    .follow(T0(12), (t, u) => { const a = 2.2 + u * 3.6; return { pos: [Math.sin(a) * lerp(5.6, 2.8, u), lerp(7, 1.1, ease.inOut(u)), Math.cos(a) * lerp(5.6, 2.8, u)], look: [0, lerp(2.5, 0.2, u), 0] }; }, { fov: 58 })
    // S13 in the funnel: rise from the heart roof as the levels step out
    .follow(T0(13), (t, u) => { const a = 0.4 + u * 1.2; return { pos: [Math.sin(a) * 4, lerp(16, 21, u), Math.cos(a) * 4], look: [Math.sin(a + 2.4) * 8, lerp(24, 31, u), Math.cos(a + 2.4) * 8] }; }, { fov: 66 })
    // S14 climb the zigzag stairs
    .follow(T0(14), (t, u) => { const a = 2.0 + u * 1.6, r = lerp(7, 11, u); return { pos: [Math.sin(a) * r, lerp(19, 33, ease.inOut(u)), Math.cos(a) * r], look: [Math.sin(a + 0.9) * (r + 6), lerp(19, 32, ease.inOut(u)) + 1, Math.cos(a + 0.9) * (r + 6)] }; }, { fov: 60 })
    // S15 colour wave across the white galleries
    .follow(T0(15), (t, u) => { const a = 4.0 + u * 1.3; return { pos: [Math.sin(a) * 3, lerp(36, 28, u), Math.cos(a) * 3], look: [Math.sin(a + 0.4) * 16, lerp(24, 20, u), Math.cos(a + 0.4) * 16] }; }, { fov: 66 })
    // S16 Gus at the low shelf
    .follow(T0(16), (t, u) => { const x = lerp(-0.5, -0.1, u), a = lerp(-0.5, 0.6, u), d = lerp(3.9, 3.3, u); return { pos: [x + Math.sin(a) * d, GYF + 1.15 + 0.3 * Math.sin(u * 3), GZ - Math.cos(a) * d], look: [x, GYF + 0.85, GZ] }; }, { fov: 50 })
    // S17 rise out of the funnel to the roof terrace and the city
    .follow(T0(17), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(2, 30, k), lerp(30, 50, k), lerp(2, 34, k)], look: [lerp(0, -10, k), lerp(42, 40, k), lerp(-10, -8, k)] }; }, { fov: 58 })
    // S18 golden hour, visitors stream across the square
    .follow(T0(18), (t, u) => { const a = lerp(0.75, -0.05, u), r = lerp(52, 66, u); return { pos: [Math.sin(a) * r, lerp(1.4, 7, u), 10 + Math.cos(a) * r], look: [0, lerp(14, 19, u), 0] }; }, { fov: 55 })
    // S19 hero orbit
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 92, radius2: 84, height: 10, height2: 16, a0: -0.55, a1: 0.25, lookY: 22 }, push: 0, drift: 0 })
    // S20 Gus on the stone bench, camera gliding alongside
    .follow(T0(20), (t, u) => {
      const d = lerp(26, 23.5, u), a = lerp(-0.4, 0.4, u), cy = GUSF.y + 0.62 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.18 * d, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.18 * d, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  // S10 section view: hide the +z skins while the camera is outside in front
  on(t => { const sec = t >= T0(10) && t < T0(11); faces[0].g.visible = !sec && facadeState !== 'off'; innerWalls[0].visible = !sec; });

  dir.punch([wn.half, wn.fades, wn.cube, wn.forty, wn.nine, wn.blocks, wn.grid, wn.blue, wn.ware, wn.nothing, wn.fourteen, wn.silence, wn.pyr, wn.five, wn.books, gagFall + 0.9, wn.terrace, wn.y2011, T0(19) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.6, type: 'thud' }, { t: T0(3) + 1.5, type: 'thud' }, { t: gagPull, type: 'pop' }, { t: gagFall + 0.9, type: 'ding' });
  for (let k = 0; k < 5; k++) sfx.push({ t: stepIn(k) + 0.3, type: 'thud' });
  for (let i = 1; i < 10; i += 2) sfx.push({ t: gagFall + i * 0.1 + 0.2, type: 'pop' });

  // framing checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; inner.traverse(o => o.isMesh && o !== bench && !gb.some(b => b.b === o) && occ.push(o));
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.5)) console.error(`stuttgart: blocked view in ${name}`); };
  chk('gus', [0.0, GYF + 1.15, GZ - 3.6], [-0.3, GYF + 0.85, GZ]);

  inner.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); skin.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
