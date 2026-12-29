// Exeter Library (Louis Kahn, 1971) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: a library built around taking a book to the light. Outer brick ring of window carrels, middle concrete ring of
// stacks kept out of the sun, a central atrium with four giant circles and a concrete X under the skylight.
import { instBoxes, instGeo, withFollow, placeHud, local, headPivot, octShape, sqShape, sqHole, slab, spineTexture, tiledBox } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  renderer.localClippingEnabled = true;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xb8323a, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const BOOKS = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#2980b9', '#8e44ad', '#16a085', '#d35400', '#2c3e50', '#a93226', '#1f618d', '#7d6608'];
  const col = new THREE.Color();
  const r0 = rng(1971);
  const _o = new THREE.Object3D();

  // ---------------- dimensions (metres) ----------------
  const HW = 16.5, HT = 24, C = 2.6, PW = HW - C;          // half width, height, corner cut, plate half width
  const OIN = 11.6;                                        // inner face of the outer brick ring
  const AH = 5.5;                                          // atrium half width
  const TB = [0, 3.6, 7.6, 11.6, 15.6, 19.6, 23.2];        // facade tiers (ground arcade, 4 window tiers, top arcade)
  const SL = i => i * 2.2;                                 // nine stack levels 0..8
  const CY = 12.2, CR = 4.6;                               // atrium circles: centre height, radius
  const BAYS = 8, BAY = 2 * PW / BAYS;

  // ---------------- campus ground, lawn, paths ----------------
  kit.box(scene, [2400, 0.1, 2400], 0, [0, -0.1, 0], { material: kit.mat(0x7f9d5c) });
  kit.box(scene, [230, 0.06, 140], 0x8fbf6a, [0, 0, 0]);                                      // campus lawn
  { const p = [];
    p.push({ p: [0, 0.07, 40], s: [5, 0.04, 62] }, { p: [0, 0.07, -50], s: [4, 0.04, 40] }, { p: [-45, 0.07, 22], s: [90, 0.04, 4] }, { p: [45, 0.07, 22], s: [90, 0.04, 4] });
    p.push({ p: [0, 0.07, 22], s: [44, 0.04, 4] }, { p: [-22, 0.07, 0], s: [4, 0.04, 44] }, { p: [22, 0.07, 0], s: [4, 0.04, 44] }, { p: [0, 0.07, -22], s: [44, 0.04, 4] });
    instBoxes(scene, kit.mat(0xd8cfbd), p, false); }
  // red brick school halls with white trim and slate roofs around the lawn
  const halls = [[-62, -8, 0, 46, 14, 18], [62, -8, 0, 46, 14, 18], [-50, -52, 0, 40, 12, 16], [50, -52, 0, 40, 12, 16], [0, -78, 0, 60, 15, 18], [-78, 40, Math.PI / 2, 36, 11, 14], [78, 40, Math.PI / 2, 36, 11, 14]];
  { const bodies = [], wins = [], trim = [], roofs = [];
    halls.forEach(([x, z, ry, w, h, d]) => {
      bodies.push({ p: [x, h / 2, z], s: [ry ? d : w, h, ry ? w : d] });
      const along = ry ? [0, 1] : [1, 0];
      for (let u = -w / 2 + 2; u < w / 2 - 1; u += 3.2) for (let yy = 2.4; yy < h - 2; yy += 3.6) for (const sd of [-1, 1]) {
        const px = x + along[0] * u + (ry ? sd * (d / 2 + 0.05) : 0), pz = z + along[1] * u + (ry ? 0 : sd * (d / 2 + 0.05));
        wins.push({ p: [px, yy, pz], s: ry ? [0.1, 2.0, 1.2] : [1.2, 2.0, 0.1] });
        trim.push({ p: [px, yy - 1.1, pz], s: ry ? [0.16, 0.18, 1.5] : [1.5, 0.18, 0.16] });
      }
      trim.push({ p: [x, h - 0.3, z], s: ry ? [d + 0.4, 0.6, w + 0.4] : [w + 0.4, 0.6, d + 0.4] });
      const rr = d / Math.SQRT2;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(ry ? 0 : Math.PI / 4, ry ? 0 : 0, ry ? Math.PI / 4 : 0));
      roofs.push({ p: [x, h, z], s: ry ? [rr, rr, w + 0.6] : [w + 0.6, rr, rr], q });
    });
    instBoxes(scene, kit.mat(0xa04a36), bodies); instBoxes(scene, kit.mat(0x2e3a44), wins, false); instBoxes(scene, kit.mat(0xf4f1ea), trim, false); instBoxes(scene, kit.mat(0x4f5660), roofs); }
  // autumn trees
  const AUT = [0xd9682b, 0xe3a72f, 0xb8402f, 0x7aa24f, 0xc98a2e];
  const autumnTree = (x, z, s) => { const t = kit.tree(scene, [x, 0, z], s); t.children[1].material = kit.mat(AUT[Math.floor(r0() * AUT.length)]); return t; };
  for (const [x, z] of [[-34, 30], [34, 30], [-36, -30], [36, -30], [-48, 18], [48, 18], [-20, -40], [24, -42], [-92, 10], [92, 10], [-96, -40], [96, -40]]) autumnTree(x, z, 1.9 + r0() * 0.6);

  // ---------------- the town street (hook) ----------------
  const STZ = 78;
  kit.box(scene, [1600, 0.06, 12], 0x5c6064, [0, 0.01, STZ]);
  for (const sz of [-1, 1]) kit.box(scene, [1600, 0.14, 3.6], 0xcfc8ba, [0, 0.01, STZ + sz * 7.8]);
  { const d = []; for (let x = -800; x < 800; x += 6) d.push({ p: [x, 0.07, STZ], s: [3, 0.02, 0.2] }); instBoxes(scene, kit.mat(0xf2d24a), d, false); }
  // clapboard houses on the far side, with siding lines, windows and pitched roofs
  { const PAST = [0xf6f3ec, 0xe9e2d0, 0xd8e2e8, 0xf0e2c4, 0xe6d2cc, 0xf4f4f0, 0xcdd8c6];
    const bodies = [], roofs = [], siding = [], wins = [], shut = [], doors = [];
    for (let x = -460; x < 460;) { const w = 9 + r0() * 6, h = 6.5 + r0() * 3, d = 10, z = STZ + 16;
      bodies.push({ p: [x + w / 2, h / 2, z + d / 2], s: [w, h, d], c: PAST[Math.floor(r0() * PAST.length)] });
      const rr = d / Math.SQRT2; roofs.push({ p: [x + w / 2, h, z + d / 2], s: [w + 0.6, rr, rr], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 4, 0, 0)) });
      for (let yy = 0.4; yy < h; yy += 0.42) siding.push({ p: [x + w / 2, yy, z - 0.03], s: [w, 0.05, 0.04] });
      for (let xx = x + 1.6; xx < x + w - 1.2; xx += 2.6) for (const yy of [2.0, 5.0]) { wins.push({ p: [xx, yy, z - 0.06], s: [1.1, 1.6, 0.08] }); shut.push({ p: [xx - 0.8, yy, z - 0.07], s: [0.4, 1.6, 0.06] }, { p: [xx + 0.8, yy, z - 0.07], s: [0.4, 1.6, 0.06] }); }
      doors.push({ p: [x + w / 2, 1.1, z - 0.06], s: [1.1, 2.2, 0.08] });
      x += w + 2 + r0() * 4; }
    const bm = instBoxes(scene, kit.mat(0xffffff), bodies); bodies.forEach((o, i) => bm.setColorAt(i, col.set(o.c))); bm.instanceColor.needsUpdate = true;
    instBoxes(scene, kit.mat(0x4a4f57), roofs); instBoxes(scene, kit.mat(0xc8c2b4), siding, false); instBoxes(scene, kit.mat(0x2d3843), wins, false); instBoxes(scene, kit.mat(0x26473a), shut, false); instBoxes(scene, kit.mat(0x7a2f2a), doors, false); }
  // street trees, lamp posts, picket fence
  { for (let x = -400; x < 400; x += 15) { autumnTree(x + r0() * 4, STZ + 11, 1.4 + r0() * 0.4); if (Math.abs(x) > 40) autumnTree(x + 7, STZ - 11, 1.3 + r0() * 0.4); }
    const posts = [], heads = [], pick = [];
    for (let x = -400; x < 400; x += 18) { posts.push({ p: [x, 2.2, STZ - 9.4], s: [0.16, 4.4, 0.16] }); heads.push({ p: [x, 4.5, STZ - 9.4], s: [0.5, 0.5, 0.5] }); }
    for (let x = -400; x < 400; x += 0.5) if (Math.abs(x) > 30) pick.push({ p: [x, 0.5, STZ + 13.4], s: [0.1, 1.0, 0.05] });
    instBoxes(scene, kit.mat(0x22272c), posts); instBoxes(scene, kit.mat(0xfff1c4), heads, false); instBoxes(scene, kit.mat(0xf6f3ec), pick, false); }
  for (let x = -300; x < 300; x += 7 + r0() * 9) if (r0() < 0.5) kit.car(scene, [x, 0, STZ + 4.6], style.PALETTE.cars[Math.floor(r0() * 7)], 0);
  const movers = [];
  for (let n = 0; n < 12; n++) movers.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), x0: n * 63, v: n % 2 ? 11 : -10, z: n % 2 ? STZ - 1.6 : STZ + 1.6 });
  on(t => movers.forEach(m => { const x = -380 + (((m.x0 + m.v * t) % 760) + 760) % 760; m.c.position.set(x, 0, m.z); m.c.rotation.y = m.v > 0 ? 0 : Math.PI; }));
  const walkers = [];
  for (let n = 0; n < 60; n++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[n % 8]), x0: -240 + n * 8, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.2), z: n % 2 ? STZ - 7.4 : STZ + 8.4 });
  on(t => walkers.forEach(w => { const x = -250 + (((w.x0 + 250) + w.v * t) % 500 + 500) % 500; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.06, w.z); }));
  // students crossing the lawn on the paths (kept out of the library footprint)
  const students = [];
  for (let n = 0; n < 36; n++) students.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(n + 3) % 8]), path: n % 4, ph: n / 36, v: 0.012 + (n % 3) * 0.003 });
  const pathPt = (k, u) => { if (k === 0) return [-90 + 180 * u, 22]; if (k === 1) return [90 - 180 * u, 23.5]; if (k === 2) return [1.2, 70 - 48 * u]; return [-1.2, 22 + 48 * u]; };
  on(t => students.forEach(s => { const u = (s.ph + t * s.v) % 1; const [x, z] = pathPt(s.path, u); s.p.position.set(x + (s.path > 1 ? 0 : 0), Math.abs(Math.sin(t * 8 + s.ph * 40)) * 0.06, z); s.p.visible = !(t >= T0(18) - 0.01 && Math.abs(x - 10) < 6 && z > 28); }));

  // ---------------- S1-S2: the naive big hall ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  const NW = 15, NH = 9;
  const spineNaive = spineTexture(BOOKS, 4, 11);
  const nShelfMat = new THREE.MeshStandardMaterial({ map: spineNaive, roughness: 0.9 });
  { const wm = kit.mat(0xe2dccf);
    kit.box(naive, [2 * NW, NH, 0.5], 0, [0, 0, -NW], { material: wm });
    for (const s of [-1, 1]) { kit.box(naive, [0.5, NH, 2 * NW], 0, [s * NW, 0, 0], { material: wm });
      for (let z = -12; z <= 12; z += 4) kit.box(naive, [0.6, 2.2, 2.6], 0x9fd0ee, [s * NW, 5.8, z], { emissive: 0x9fd0ee, emissiveIntensity: 0.4 }); }
    kit.box(naive, [2 * NW + 1, 0.5, 2 * NW + 1], 0, [0, NH, 0], { material: kit.mat(0x8c8f94) });
    kit.box(naive, [2 * NW, 0.1, 2 * NW], 0xcab89a, [0, 0, 0]); }
  const nShelves = [];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(tiledBox(2 * NW - 2, 3.2, 0.7, 3), nShelfMat); m.rotation.y = Math.PI / 2; m.position.set(s * (NW - 0.7), 1.6, 0); naive.add(m); nShelves.push({ m, from: s * (NW + 3) }); }
  { const m = new THREE.Mesh(tiledBox(2 * NW - 2, 3.2, 0.7, 3), nShelfMat); m.position.set(0, 1.6, -NW + 0.7); naive.add(m); nShelves.push({ m, from: 0, back: true }); }
  const desks = [], readers = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const d = kit.box(naive, [3.6, 0.1, 1.4], 0xa8794f, [i * 5, 0.8, j * 4.6]); desks.push({ d, i, j });
    for (const sd of [-1, 1]) { const p = local(kit, naive, [i * 5 + sd * 0.9, 0, j * 4.6 + 1.0], CLOTH[(i + j + 9 + sd) % 8], 0.85); readers.push(p); }
  }
  const gloomMat = new THREE.MeshBasicMaterial({ color: 0x0b0f18, transparent: true, opacity: 0, depthWrite: false });
  const gloom = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 20), gloomMat); gloom.position.set(0, 2, 0); naive.add(gloom);
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const rays = [];
  for (let z = -12; z <= 12; z += 4) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 2.6), rayMat); m.scale.set(1, 1, 1); const g = new THREE.Group(); g.add(m); m.position.set(-3.4, 0, 0); m.scale.x = 34; g.position.set(NW - 2.4, 4.6, z); g.rotation.z = -0.32; naive.add(g); rays.push(g); }

  // ---------------- S3: diagram rings ----------------
  const diag = new THREE.Group(); scene.add(diag); diag.visible = false;
  const ringWalls = (parent, a, b, h, material) => { const w = b - a, L = [];
    L.push({ p: [0, h / 2, (a + b) / 2], s: [2 * b, h, w] }, { p: [0, h / 2, -(a + b) / 2], s: [2 * b, h, w] }, { p: [(a + b) / 2, h / 2, 0], s: [w, h, 2 * a] }, { p: [-(a + b) / 2, h / 2, 0], s: [w, h, 2 * a] });
    return instBoxes(parent, material, L, true); };
  const dRings = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  dRings.forEach(g => diag.add(g));
  ringWalls(dRings[0], OIN, HW, 8, kit.mat(0xa5523b));
  ringWalls(dRings[1], AH, OIN - 0.4, 13, kit.mat(0xc9c6bf));
  kit.box(dRings[2], [2 * AH - 0.4, 18, 2 * AH - 0.4], 0xfff3c4, [0, 0, 0], { emissive: 0xffe9a0, emissiveIntensity: 0.6, transparent: true, opacity: 0.75 });
  { const L = []; for (let k = 0.6; k < 8; k += 0.6) L.push({ p: [0, k, HW + 0.02], s: [2 * HW, 0.05, 0.05] }); instBoxes(dRings[0], kit.mat(0x6e3324), L, false); }

  // ---------------- the real building: brick facade (outer ring) ----------------
  const clipOuter = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000), clipMid = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
  const mk = (c, o = {}, clip = clipOuter) => { const m = kit.mat(c, { unique: true, ...o }); m.clippingPlanes = [clip]; return m; };
  const brickMat = mk(0xa24e38), mortarMat = mk(0x6a2e22), teakMat = mk(0x9b6a3c), backMat = mk(0x2a2622), cornerMat = mk(0x96462f);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9cc4d8, transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.1, depthWrite: false }); glassMat.clippingPlanes = [clipOuter];
  const outer = new THREE.Group(); scene.add(outer); outer.visible = false;
  const faces = [];
  for (let fi = 0; fi < 4; fi++) {
    const g = new THREE.Group(); g.rotation.y = fi * Math.PI / 2; outer.add(g);
    const piers = [], mortar = [], glass = [], teak = [];
    for (let k = 0; k < 6; k++) for (let j = 0; j <= BAYS; j++) piers.push({ k, j });
    const pm = instBoxes(g, brickMat, piers.map(() => ({ p: [0, 0, 0], s: [1, 1, 1] })), true);
    const sp = [];
    for (let k = 0; k < 6; k++) sp.push({ p: [0, TB[k + 1] - 0.45, HW - 0.45], s: [2 * PW, 0.9, 0.9] });
    sp.push({ p: [0, (TB[6] + HT) / 2, HW - 0.45], s: [2 * PW, HT - TB[6], 0.9] });
    instBoxes(g, brickMat, sp, true);
    const spm = []; for (let k = 0; k < 6; k++) for (const dy of [-0.65, -0.2]) spm.push({ p: [0, TB[k + 1] + dy + 0.45, HW + 0.01], s: [2 * PW, 0.04, 0.02] });
    for (let y = TB[6] + 0.3; y < HT; y += 0.45) spm.push({ p: [0, y, HW + 0.01], s: [2 * PW, 0.04, 0.02] });
    instBoxes(g, mortarMat, spm, false);
    for (let k = 0; k < 6; k++) for (let j = 0; j <= BAYS; j++) for (let y = TB[k] + 0.45; y < TB[k + 1] - 0.95; y += 0.45) mortar.push({ k, j, y });
    const mm = instBoxes(g, mortarMat, mortar.map(() => ({ p: [0, 0, 0], s: [1, 1, 1] })), false);
    for (let k = 1; k <= 4; k++) for (let j = 0; j < BAYS; j++) { glass.push({ k, j }); teak.push({ k, j }); }
    const gm = instBoxes(g, glassMat, glass.map(() => ({ p: [0, 0, 0], s: [1, 1, 1] })), false);
    const tm = instBoxes(g, teakMat, teak.map(() => ({ p: [0, 0, 0], s: [1, 1, 1] })), false);
    // dark backing behind the ground and top arcades
    instBoxes(g, backMat, [{ p: [0, TB[1] / 2, HW - 2.6], s: [2 * PW, TB[1], 0.3] }, { p: [0, (TB[5] + TB[6]) / 2, HW - 2.6], s: [2 * PW, TB[6] - TB[5], 0.3] }], false);
    faces.push({ g, piers, pm, mortar, mm, glass, gm, teak, tm });
  }
  const pierW = (k, q) => lerp(1.25, lerp(1.95, 0.7, k / 5), q);
  const pierX = (j, w) => j === 0 ? -PW + w / 2 : j === BAYS ? PW - w / 2 : -PW + j * BAY;
  let lastQ = -1;
  const poseFacade = q => {
    q = Math.round(q * 80) / 80; if (q === lastQ) return; lastQ = q;
    faces.forEach(F => {
      F.piers.forEach((o, i) => { const w = pierW(o.k, q), x = pierX(o.j, w); _o.position.set(x, (TB[o.k] + TB[o.k + 1] - 0.9) / 2, HW - 0.45); _o.rotation.set(0, 0, 0); _o.scale.set(w, TB[o.k + 1] - 0.9 - TB[o.k], 0.9); _o.updateMatrix(); F.pm.setMatrixAt(i, _o.matrix); });
      F.mortar.forEach((o, i) => { const w = pierW(o.k, q), x = pierX(o.j, w); _o.position.set(x, o.y, HW + 0.01); _o.scale.set(w, 0.04, 0.02); _o.updateMatrix(); F.mm.setMatrixAt(i, _o.matrix); });
      F.glass.forEach((o, i) => { const wl = pierW(o.k, q); const x0 = pierX(o.j, wl) + wl / 2, x1 = pierX(o.j + 1, wl) - wl / 2; const h = TB[o.k + 1] - 0.9 - TB[o.k];
        _o.position.set((x0 + x1) / 2, TB[o.k] + h / 2, HW - 0.7); _o.scale.set(x1 - x0 + 0.1, h, 0.08); _o.updateMatrix(); F.gm.setMatrixAt(i, _o.matrix);
        _o.position.set((x0 + x1) / 2, TB[o.k] + 0.55, HW - 0.6); _o.scale.set(x1 - x0 + 0.05, 1.1, 0.12); _o.updateMatrix(); F.tm.setMatrixAt(i, _o.matrix); });
      [F.pm, F.mm, F.gm, F.tm].forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
    });
  };
  poseFacade(0);
  // chamfered corners: recessed diagonal brick wall + fillers that square the corners off until S15
  const corners = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const ch = kit.box(outer, [C * Math.SQRT2 + 1.2, HT - 0.6, 0.6], 0, [sx * (HW - C / 2 - 1.0), 0, sz * (HW - C / 2 - 1.0)], { material: cornerMat });
    ch.rotation.y = Math.atan2(sz, sx);
    const slits = []; for (let y = 2; y < HT - 2; y += 4) slits.push({ p: [0, y - HT / 2 + 0.3, 0.32], s: [0.5, 2.6, 0.05] });
    instBoxes(ch, backMat, slits, false);
    const f = new THREE.Group(); f.position.set(sx * (HW - C / 2), 0, sz * (HW - C / 2)); outer.add(f);
    kit.box(f, [C, HT, C], 0, [0, 0, 0], { material: brickMat });
    const ml = []; for (let y = 0.45; y < HT; y += 0.45) { ml.push({ p: [0, y, sz * (C / 2 + 0.01)], s: [C, 0.04, 0.02] }, { p: [sx * (C / 2 + 0.01), y, 0], s: [0.02, 0.04, C] }); }
    instBoxes(f, mortarMat, ml, false);
    corners.push({ f, sx, sz });
  }
  // roof + clerestory
  const roof = new THREE.Group(); scene.add(roof); roof.visible = false;
  { const s = octShape(HW, C); s.holes.push(sqHole(AH + 0.6)); slab(roof, s, HT, 0.5, mk(0x8b8a86)); }
  { const cm = kit.mat(0xc9c6bf); const L = [];
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let u = -AH; u <= AH + 0.01; u += AH / 2) L.push({ p: [sa * (AH + 0.4) + ca * u, HT + 1.8, ca * (AH + 0.4) - sa * u], s: [0.5, 3.2, 0.5] }); }
    instBoxes(roof, cm, L);
    for (let s = 0; s < 4; s++) { const g = new THREE.Group(); g.rotation.y = s * Math.PI / 2; roof.add(g); kit.box(g, [2 * AH + 0.8, 2.6, 0.1], 0xd6ecf6, [0, HT + 0.4, AH + 0.4], { transparent: true, opacity: 0.5, emissive: 0xbfe6ff, emissiveIntensity: 0.3 }); }
    kit.box(roof, [2 * AH + 2.4, 0.5, 2 * AH + 2.4], 0x9a9893, [0, HT + 3.4, 0]); }

  // ---------------- interior: outer-ring floors and carrels ----------------
  const interior = new THREE.Group(); scene.add(interior); interior.visible = false;
  const floorMat = kit.mat(0xd8cbb2), carpetMat = kit.mat(0x8a6d58);
  slab(interior, octShape(HW - 0.4, C), 0, 0.06, kit.mat(0xd9d2c3));
  for (let k = 1; k <= 5; k++) { const s = octShape(HW - 0.6, C); s.holes.push(sqHole(OIN - 0.2)); slab(interior, s, TB[k] - 0.3, 0.3, floorMat); }
  const carrels = [];
  for (let fi = 0; fi < 4; fi++) for (let k = 1; k <= 4; k++) for (let j = 0; j < BAYS; j++) for (const sd of [-0.5, 0.5]) carrels.push({ fi, k, j, sd });
  const carrelDesk = instBoxes(interior, teakMat, carrels.map(() => ({ p: [0, 0, 0], s: [1, 1, 1] })), false);
  const carrelSide = instBoxes(interior, kit.mat(0xb88a58), carrels.map(() => ({ p: [0, 0, 0], s: [1, 1, 1] })), false);
  const carrelPose = (ci, s) => {
    const o = carrels[ci], a = o.fi * Math.PI / 2, x = -PW + (o.j + 0.5) * BAY + o.sd * BAY * 0.48, y = TB[o.k];
    const lp = (lx, ly, lz) => [Math.cos(a) * lx + Math.sin(a) * lz, ly, -Math.sin(a) * lx + Math.cos(a) * lz];
    return { desk: { p: lp(x, y + 0.76 * s, HW - 1.45), s: [BAY * 0.44, 0.08, 0.8], r: a }, side: { p: lp(x + (o.sd > 0 ? 1 : -1) * BAY * 0.22, y + 0.7 * s, HW - 1.45), s: [0.06, 1.4 * s, 0.9], r: a } };
  };
  let lastCar = -2;
  const poseCarrels = (tt) => { // tt: seconds since pop start (large = all in)
    const key = Math.round(clamp(tt, -1, 5) * 30); if (key === lastCar) return; lastCar = key;
    carrels.forEach((o, i) => {
      const order = o.fi === 0 && o.k === 2 ? (o.j * 2 + (o.sd > 0 ? 1 : 0)) / 16 : 0.2 + ((o.fi * 37 + o.k * 11 + o.j * 5) % 23) / 23 * 0.8;
      const s = Math.max(0.01, ease.back(clamp((tt - order * 3.0) / 0.35)));
      const P = carrelPose(i, s);
      for (const [m, q] of [[carrelDesk, P.desk], [carrelSide, P.side]]) { _o.position.set(...q.p); _o.rotation.set(0, q.r, 0); _o.scale.set(...q.s); if (m === carrelDesk) _o.scale.x *= s; _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }
    });
    carrelDesk.instanceMatrix.needsUpdate = true; carrelSide.instanceMatrix.needsUpdate = true; carrelDesk.frustumCulled = carrelSide.frustumCulled = false;
  };
  // students at the carrels on the +z face, tier 2 (shot S5) + some scattered
  const sitters = [];
  for (let j = 0; j < BAYS; j++) for (const sd of [-0.5, 0.5]) { if ((j * 2 + (sd > 0 ? 1 : 0)) % 3 === 2) continue;
    const x = -PW + (j + 0.5) * BAY + sd * BAY * 0.48; const p = local(kit, interior, [x, TB[2], HW - 2.35], CLOTH[(j * 2 + (sd > 0 ? 1 : 0)) % 8], 0.9); p.scale.y = 0.62; p.userData.ord = (j * 2 + (sd > 0 ? 1 : 0)) / 16; sitters.push(p); }
  // open books on the carrel desks of the shot
  const openBooks = []; sitters.forEach((p, i) => { const b = kit.box(interior, [0.5, 0.04, 0.34], 0xf6f1e4, [p.position.x, TB[2] + 0.82, HW - 1.6]); openBooks.push(b); });

  // ---------------- middle concrete ring: atrium walls with circles, stack floors, columns, stacks ----------------
  const mid = new THREE.Group(); scene.add(mid); mid.visible = false;
  const concMat = mk(0xcfcbc3, {}, clipMid), concDark = mk(0xb5b1a9, {}, clipMid);
  const discs = [];
  for (let s = 0; s < 4; s++) {
    const g = new THREE.Group(); g.rotation.y = s * Math.PI / 2; mid.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-AH - 0.6, 0); sh.lineTo(AH + 0.6, 0); sh.lineTo(AH + 0.6, HT); sh.lineTo(-AH - 0.6, HT); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, CY, CR, 0, Math.PI * 2, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false, curveSegments: 48 });
    const m = new THREE.Mesh(geo, concMat); m.position.z = AH; m.castShadow = true; g.add(m);
    // board-form lines on the atrium face
    const lines = []; for (let y = 1.2; y < HT; y += 1.2) { const hw = Math.abs(y - CY) < CR ? Math.sqrt(CR * CR - (y - CY) ** 2) : 0;
      if (hw === 0) lines.push({ p: [0, y, AH - 0.01], s: [2 * AH + 1.2, 0.04, 0.02] });
      else { const w = AH + 0.6 - hw; lines.push({ p: [-(hw + w / 2), y, AH - 0.01], s: [w, 0.04, 0.02] }, { p: [hw + w / 2, y, AH - 0.01], s: [w, 0.04, 0.02] }); } }
    instBoxes(g, concDark, lines, false);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, 0.6, 48), concDark); disc.rotation.x = Math.PI / 2; disc.position.set(0, CY, AH + 0.3); g.add(disc);
    discs.push(disc);
  }
  for (let i = 1; i <= 8; i++) { const s = sqShape(OIN - 0.2); s.holes.push(sqHole(AH + 0.6)); slab(mid, s, SL(i) - 0.25, 0.25, concMat); }
  { const L = []; for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let u = -OIN + 0.4; u <= OIN - 0.3; u += (2 * OIN - 0.7) / 4) L.push({ p: [sa * (OIN - 0.4) + ca * u, HT / 2, ca * (OIN - 0.4) - sa * u], s: [0.7, HT, 0.7] }); }
    instBoxes(mid, concMat, L); }
  // stacks: shelving rows parallel to each face, three per side, nine levels, textured with spines
  const spineTex = spineTexture(BOOKS, 4, 3);
  const stackMat = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.9 });
  const stackRows = [];
  [7.0, 8.4, 9.8].forEach((d, ri) => {
    const L = d * 2 - 2.2, geo = tiledBox(L, 1.85, 0.62, 2.4), list = [];
    for (let lv = 0; lv < 9; lv++) for (let s = 0; s < 4; s++) list.push({ lv, s, d });
    const m = new THREE.InstancedMesh(geo, stackMat, list.length); m.castShadow = false; m.receiveShadow = false; mid.add(m);
    stackRows.push({ m, list });
  });
  let lastStack = -2;
  const poseStacks = (tt) => { // levels pop in bottom to top; tt seconds since start
    const key = Math.round(clamp(tt, -1, 8) * 30); if (key === lastStack) return; lastStack = key;
    stackRows.forEach(R => { R.list.forEach((o, i) => { const k = Math.max(0.01, ease.back(clamp((tt - o.lv * 0.42 - o.s * 0.06) / 0.4))); const a = o.s * Math.PI / 2;
      _o.position.set(Math.sin(a) * o.d, SL(o.lv) + 0.95 * k, Math.cos(a) * o.d); _o.rotation.set(0, a, 0); _o.scale.set(1, k, 1); _o.updateMatrix(); R.m.setMatrixAt(i, _o.matrix); }); R.m.instanceMatrix.needsUpdate = true; R.m.computeBoundingSphere(); });
  };
  // the solid core that gets hollowed out in S11
  const core = kit.box(scene, [2 * AH - 0.1, HT, 2 * AH - 0.1], 0, [0, 0, 0], { material: mk(0xbdb9b1, {}, clipMid) }); core.visible = false;
  // atrium floor, X beams, light shaft
  const atrium = new THREE.Group(); scene.add(atrium); atrium.visible = false;
  kit.box(atrium, [2 * AH, 0.08, 2 * AH], 0xe7dfcf, [0, 0, 0]);
  { const L = []; for (let u = -AH + 1.1; u < AH; u += 1.1) { L.push({ p: [u, 0.085, 0], s: [0.03, 0.01, 2 * AH] }, { p: [0, 0.085, u], s: [2 * AH, 0.01, 0.03] }); } instBoxes(atrium, kit.mat(0xc9bfac), L, false); }
  const xBeams = new THREE.Group(); atrium.add(xBeams);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const b = kit.box(xBeams, [2 * AH * Math.SQRT2 + 0.6, 2.6, 0.8], 0xd4d0c8, [0, HT - 2.7, 0]); b.rotation.y = a; }
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(AH * 0.9, AH * 1.3, HT - 2, 4, 1, true), shaftMat); shaft.rotation.y = Math.PI / 4; shaft.position.y = (HT - 2) / 2; atrium.add(shaft);
  const motes = []; for (let n = 0; n < 50; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0xffffff, { emissive: 0xfff4d0, emissiveIntensity: 1 })); atrium.add(m); motes.push({ m, x: (r0() - 0.5) * 8, z: (r0() - 0.5) * 8, ph: r0() }); }
  on(t => motes.forEach(o => { const u = (o.ph + t * 0.025) % 1; o.m.position.set(o.x + Math.sin(t * 0.7 + o.ph * 9) * 0.4, (HT - 3) * (1 - u), o.z + Math.cos(t * 0.6 + o.ph * 7) * 0.4); }));
  // circulation desk + librarian (Gus gag)
  const desk = new THREE.Group(); atrium.add(desk);
  kit.box(desk, [3.4, 1.0, 0.9], 0xa8794f, [0, 0, 0]); kit.box(desk, [3.6, 0.08, 1.1], 0x7e5634, [0, 1.0, 0]);
  { const L = []; for (let x = -1.6; x <= 1.61; x += 0.4) L.push({ p: [x, 0.5, 0.46], s: [0.04, 0.9, 0.02] }); instBoxes(desk, kit.mat(0x7e5634), L, false); }
  const librarian = local(kit, desk, [0.2, 0, -1.0], 0x1d3557);
  const lHead = librarian.children[1];
  const glasses = kit.box(librarian, [0.34, 0.06, 0.05], 0x111111, [0, 1.48, 0.19]);
  kit.box(desk, [0.6, 0.35, 0.4], 0x3a3f47, [1.25, 1.08, -0.1]);              // stamp pad / book trolley
  const bookPiv = new THREE.Group(); desk.add(bookPiv);
  const bookBody = kit.box(bookPiv, [0.48, 0.1, 0.66], 0x5f7f5a, [0, 0, 0]);
  const pages = kit.box(bookPiv, [0.44, 0.08, 0.6], 0xf3ecd8, [0.0, 0.01, 0]);
  const coverPiv = new THREE.Group(); bookPiv.add(coverPiv); coverPiv.position.set(-0.24, 0.1, 0);
  kit.box(coverPiv, [0.48, 0.03, 0.66], 0x6d8f66, [0.24, 0, 0]);
  const dust = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), kit.mat(0xcfc7b4)); desk.add(m); m.visible = false; dust.push({ m, a: n / 14 * 6.28, v: 0.5 + r0() * 0.6 }); }

  const atFolk = []; for (let n = 0; n < 6; n++) { const p = local(kit, atrium, [0, 0, 0], CLOTH[(n + 4) % 8], 0.95); atFolk.push({ p, z: -3.9 - (n % 2) * 0.9, x0: n * 2.1, v: n % 2 ? 0.9 : -1.0 }); }
  on(t => atFolk.forEach(f => { const x = -4.8 + ((((f.x0) + f.v * t) % 9.6) + 9.6) % 9.6; f.p.position.set(x, 0.05, f.z); f.p.rotation.y = f.v > 0 ? Math.PI / 2 : -Math.PI / 2; }));
  // students in the stacks (S9-S10): one walks past without looking
  const stackFolk = [];
  for (let n = 0; n < 8; n++) { const p = local(kit, mid, [0, 0, 0], CLOTH[(n + 2) % 8], 0.95); stackFolk.push({ p, lv: [3, 0, 5, 2, 6, 3, 4, 1][n], x0: n * 3.1, v: n % 2 ? 0.9 : -0.8 }); }
  on(t => stackFolk.forEach(f => { const x = -8 + ((((f.x0) + f.v * t) % 16) + 16) % 16; f.p.position.set(x, SL(f.lv), 10.75); f.p.rotation.y = f.v > 0 ? Math.PI / 2 : -Math.PI / 2; }));
  const motes2 = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), kit.mat(0xd8d0bc)); mid.add(m); motes2.push({ m, x: (r0() - 0.5) * 14, ph: r0() }); }
  on(t => motes2.forEach(o => { const u = (o.ph + t * 0.05) % 1; o.m.position.set(o.x + Math.sin(t + o.ph * 9) * 0.3, SL(3) + 2.0 * (1 - u), 9.1 + Math.cos(t * 0.8 + o.ph * 5) * 1.2); }));

  // weight arrows (S6)
  const arrows = new THREE.Group(); scene.add(arrows); arrows.visible = false;
  const arrowList = [];
  for (let n = 0; n < 6; n++) { const g = new THREE.Group(); arrows.add(g);
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.0, 12), kit.mat(0xff5a3c, { emissive: 0xff3a1c, emissiveIntensity: 0.4 })); m.rotation.x = Math.PI; g.add(m);
    kit.box(g, [0.25, 1.2, 0.25], 0xff5a3c, [0, 0.4, 0], { emissive: 0xff3a1c, emissiveIntensity: 0.4 });
    arrowList.push({ g, ph: n / 6 }); }

  // golden-hour stream of students toward the entrance
  const stream = [];
  for (let n = 0; n < 34; n++) { const p = local(kit, scene, [0, 0, 0], CLOTH[(n + 5) % 8]); p.visible = false; stream.push({ p, ph: n / 34, x: -9 + (n % 7) * 3 }); }
  on(t => stream.forEach(w => { w.p.visible = t >= T0(16) && t < T0(18); if (!w.p.visible) return; const u = ((t - T0(16)) * 0.05 + w.ph) % 1; w.p.position.set(w.x * (1 - 0.5 * u), Math.abs(Math.sin(t * 8 + w.ph * 30)) * 0.06, lerp(64, HW + 1.0, u)); w.p.rotation.y = Math.PI; }));

  // ---------------- Gus ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wingPivots.forEach(c => c.scale.set(1, 1, 1));
  // final perch: a low brick garden wall on the lawn in front of the library
  const GUSF = V3(10, 0, 36), GSF = 2.6;
  const perch = new THREE.Group(); scene.add(perch); perch.visible = false;
  kit.box(perch, [9, 1.0, 1.4], 0xa24e38, [GUSF.x, 0, GUSF.z]); kit.box(perch, [9.4, 0.14, 1.7], 0xcfc8ba, [GUSF.x, 1.0, GUSF.z]);
  { const L = []; for (let y = 0.25; y < 1; y += 0.25) L.push({ p: [GUSF.x, y, GUSF.z + 0.71], s: [9, 0.03, 0.02] }); instBoxes(perch, kit.mat(0x6a2e22), L, false); }
  GUSF.y = 1.14;

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.12, Y2 = 0.84;
  const YEL = { color: '#ffd34a' }, RED = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  const wn = {
    nh: wAt(/^hampshire/i, 0), day: wAt(/^daylight/i, 0), hall: wAt(/^hall/i, 1), gloom: wAt(/^gloom/i, 2), bleach: wAt(/^bleach/i, 2), three: wAt(/^(3|three)/i, 3),
    brick: wAt(/^brick/i, 4), n210: wAt(/^(210|two)/i, 5), sky: wAt(/^sky/i, 5), bottom: wAt(/^bottom/i, 6), ground: wAt(/^ground/i, 7), widen: wAt(/^widen/i, 7),
    conc: wAt(/^concrete/i, 8), stacks: wAt(/^stacks/i, 8), nine: wAt(/^(9|nine)/i, 9), quarter: wAt(/^quarter/i, 9), forget: wAt(/^forget/i, 10),
    atrium: wAt(/^atrium/i, 11), circle: wAt(/^circle/i, 12), x: wAt(/^x/i, 13), sky2: wAt(/^skylight/i, 13), returns: wAt(/^returns/i, 14), due: wAt(/^due/i, 14), y1971a: wAt(/^(1971|nineteen)/i, 14),
    corners: wAt(/^corners/i, 15), y1971: wAt(/^(1971|nineteen)/i, 16), kahn: wAt(/^kahn/i, 16),
  };
  H(lbl('NEW HAMPSHIRE'), 0.2, T0(1), 0, Y1, 0.085);
  H(lbl('TO THE LIGHT', YEL), wn.day ?? 3.6, T0(1), 0, Y2, 0.08);
  H(lbl('BIG HALL'), wn.hall ?? T0(1) + 1.2, T0(2), 0, Y1, 0.1);
  H(lbl('TOO DARK', RED), wn.gloom ?? T0(2) + 1.6, T0(3), 0, Y1, 0.095);
  H(lbl('FADED BOOKS', RED), wn.bleach ?? T0(2) + 2.6, T0(3), 0, Y2, 0.08);
  H(lbl('3 RINGS', YEL), wn.three ?? T0(3) + 2.0, T0(4), 0, Y1, 0.11);
  H(lbl('BRICK', RED), wn.brick ?? T0(4) + 1.6, T0(5), 0, Y1, 0.11);
  H(lbl('LOAD BEARING'), (wn.brick ?? T0(4) + 1.6) + 0.3, T0(5), 0, Y2, 0.075);
  H(lbl('210 CARRELS', YEL), wn.n210 ?? T0(5) + 1.2, T0(6), 0, Y1, 0.095);
  H(lbl('BY THE WINDOW'), wn.sky ?? T0(5) + 3.4, T0(6), 0, Y2, 0.075);
  H(lbl('HEAVY', RED), wn.bottom ?? T0(6) + 1.0, T0(7), 0, Y1, 0.11);
  H(lbl('THICK BASE', YEL), wn.ground ?? T0(7) + 1.6, T0(8), 0, Y1, 0.09);
  H(lbl('WIDE TOP', YEL), wn.widen ?? T0(7) + 3.0, T0(8), 0, Y2, 0.08);
  H(lbl('CONCRETE', BLU), wn.conc ?? T0(8) + 0.9, T0(9), 0, Y1, 0.1);
  H(lbl('BOOK STACKS'), wn.stacks ?? T0(8) + 2.0, T0(9), 0, Y2, 0.08);
  H(lbl('9 LEVELS', YEL), wn.nine ?? T0(9) + 0.1, T0(10), 0, Y1, 0.1);
  H(lbl('250,000 BOOKS', YEL), wn.quarter ?? T0(9) + 1.6, T0(10), 0, Y2, 0.08);
  H(lbl('OUT OF SIGHT', RED), wn.forget ?? T0(10) + 2.2, T0(11), 0, Y1, 0.095);
  H(lbl('ATRIUM', BLU), wn.atrium ?? T0(11) + 2.6, T0(12), 0, Y1, 0.11);
  H(lbl('4 CIRCLES', YEL), wn.circle ?? T0(12) + 2.2, T0(13), 0, Y1, 0.1);
  H(lbl('CONCRETE X', YEL), wn.x ?? T0(13) + 2.4, T0(14), 0, Y1, 0.1);
  H(lbl('CORNERS CUT', YEL), wn.corners ?? T0(15) + 3.0, T0(16), 0, Y1, 0.095);
  H(lbl('OPENED 1971', YEL), wn.y1971 ?? T0(16) + 2.6, T0(17), 0, Y1, 0.095);
  H(lbl('LOUIS KAHN'), wn.kahn ?? T0(16) + 0.5, T0(17), 0, Y2, 0.08);
  H(lbl('EXETER'), T0(17) + 0.3, END + 1, 0, 1.3, 0.12);
  H(lbl('LIBRARY'), T0(17) + 0.5, END + 1, 0, 1.02, 0.1);
  H(lbl('New Hampshire · 1971', { color: '#ffe9c2' }), T0(17) + 1.0, T0(18), 0, 0.76, 0.065);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.34, -0.52, 0.1);
  const late = kit.bubble(scene, 'Bit late?', [0, 0, 0], 0.42); late.visible = false;
  const proud = kit.bubble(scene, 'Returned!', [0, 0, 0], 0.42); proud.visible = false;

  // ---------------- timeline ----------------
  const gagA = T0(14), pushEnd = (wn.returns ?? gagA + 0.8) + 1.0, openT = (wn.due ?? T0(14) + 3.0) - 0.6, stampT = (wn.y1971a ?? T0(14) + 3.6) - 0.1, sidle = stampT + 0.9;
  H(lbl('DUE: 1971', RED), stampT, T0(15), 0, Y1, 0.1);
  const discT = s => (wn.circle ?? T0(12) + 2.2) - 1.2 + s * 0.45;
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    // S1-S3 naive hall
    const nOn = t >= T0(1) && t < T0(3) + 1.4; naive.visible = nOn;
    if (nOn) {
      const drop = prog(t, T0(1), 0.6, ease.in), lift = t >= T0(3) ? prog(t, T0(3) + 0.1, 1.2, ease.in) : 0;
      naive.position.y = 40 * (1 - drop) + 60 * lift;
      nShelves.forEach((s, i) => { const k = prog(t, T0(1) + 0.9 + i * 0.3, 0.8, ease.out); if (s.back) s.m.position.y = 1.6 - (1 - k) * 4; else s.m.position.x = lerp(s.from, Math.sign(s.from) * (NW - 0.7), k); });
      desks.forEach(({ d, i, j }) => { const k = prog(t, T0(1) + 1.6 + (i + 2 + j + 2) * 0.1, 0.4, ease.back); d.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
      readers.forEach((p, n) => { p.visible = t >= T0(1) + 2.2 + (n % 10) * 0.08; p.rotation.x = t >= T0(2) ? 0.25 * prog(t, (wn.gloom ?? T0(2) + 1.6) - 0.3, 0.6) * Math.sin(t * 3 + n) : 0; });
      gloomMat.opacity = t >= T0(2) ? 0.55 * prog(t, (wn.gloom ?? T0(2) + 1.6) - 0.6, 0.8) : 0;
      const ry = t >= T0(2) ? prog(t, T0(2) + 0.6, 0.6) : 0; rayMat.opacity = 0.32 * ry * (0.85 + 0.15 * Math.sin(t * 5));
      rays.forEach(g => (g.visible = ry > 0));
      nShelfMat.color.set(0xffffff).lerp(col.set(0xbab4a6), t >= T0(2) ? prog(t, (wn.bleach ?? T0(2) + 2.4) - 0.4, 1.4) : 0);
    }
    // S3 diagram rings
    diag.visible = t >= T0(3) + 0.6 && t < T0(4);
    dRings.forEach((g, i) => { const k = Math.max(0.01, prog(t, T0(3) + 0.6 + i * 0.55, 0.6, ease.back)); g.scale.set(1, k, 1); });
    // S4+ facade rises by clipping, then stays
    outer.visible = t >= T0(4);
    clipOuter.constant = t < T0(5) ? lerp(0.01, HT + 0.2, prog(t, T0(4) + 0.1, D(4) - 0.3, x => x)) : 1000;
    roof.visible = t >= T0(4) + D(4) - 0.3 && !(t >= T0(8) && t < T0(9)) && !(t >= T0(11) && t < T0(12));
    poseFacade(t < T0(7) ? 0 : prog(t, (wn.ground ?? T0(7) + 1.4) - 0.9, 2.2, ease.inOut));
    // interior
    interior.visible = t >= T0(5);
    poseCarrels(t < T0(5) ? -1 : t < T0(6) ? t - (T0(5) + 0.3) : 5);
    sitters.forEach(p => { p.visible = t >= T0(5) + 0.6 + p.userData.ord * 3.0; });
    openBooks.forEach((b, i) => (b.visible = sitters[i].visible));
    // weight arrows S6
    arrows.visible = t >= T0(6) && t < T0(7) + 0.6;
    if (arrows.visible) arrowList.forEach(a => { const u = (a.ph + (t - T0(6)) * 0.5) % 1; a.g.position.set(0, lerp(HT + 1, 1.2, u), HW + 1.4); a.g.scale.setScalar(0.7 + 0.6 * u); });
    // S8 middle ring rises (clip), stacks
    mid.visible = t >= T0(8);
    clipMid.constant = t < T0(9) ? lerp(0.01, HT + 0.2, prog(t, T0(8) + 0.2, 1.8, ease.out)) : 1000;
    poseStacks(t < T0(8) ? -1 : t - (T0(8) + 1.6));
    stackMat.color.set(0xffffff).lerp(col.set(0x4a4a52), t >= T0(10) ? prog(t, T0(10) + 0.3, 1.0) : 0);
    // section cut: front face + front corners + roof off
    const sec = t >= T0(8) && t < T0(11);
    faces[0].g.visible = !sec; corners.forEach(c => { if (c.sz > 0) c.f.visible = !sec && c.f.userData.on !== false; });
    // S11 core sinks, revealing the atrium
    core.visible = t >= T0(8) && t < T0(12);
    if (core.visible) { const k = t < T0(11) ? 0 : prog(t, T0(11) + 0.5, 2.2, ease.inOut); core.position.y = -k * (HT + 1); }
    atrium.visible = t >= T0(11);
    discs.forEach((d, s) => { const k = t < T0(12) ? 0 : prog(t, discT(s), 0.5, ease.in); d.visible = k < 0.999; d.position.z = AH + 0.3 + k * 3; d.scale.setScalar(Math.max(0.01, 1 - k * 0.6)); });
    xBeams.visible = t >= T0(13);
    xBeams.position.y = t < T0(14) ? 14 * (1 - prog(t, T0(13) + 0.6, 1.0, ease.out)) : 0;
    shaftMat.opacity = t >= T0(13) && t < T0(14) ? 0.22 * prog(t, (wn.sky2 ?? T0(13) + 3) - 0.6, 0.8) : 0;
    // S15 corners cut away
    corners.forEach((c, i) => { const k = t < T0(15) ? 0 : prog(t, (wn.corners ?? T0(15) + 3) - 1.0 + i * 0.12, 0.9, ease.in);
      c.f.userData.on = k < 0.999; if (!sec) c.f.visible = k < 0.999; c.f.position.set(c.sx * (HW - C / 2 + k * 8), k * 6, c.sz * (HW - C / 2 + k * 8)); c.f.scale.setScalar(Math.max(0.01, 1 - k)); });

    // ---- Gus gag S14 ----
    let gOn = false; head.rotation.set(0, 0, 0); late.visible = false; proud.visible = false;
    desk.visible = t >= T0(12);
    const bx = t < gagA ? -0.6 : lerp(-1.25, -0.1, prog(t, gagA + 0.2, pushEnd - gagA - 0.2, ease.inOut));
    bookPiv.position.set(t >= openT ? lerp(bx, 0.1, prog(t, openT - 0.3, 0.4)) : bx, 1.09, t >= openT ? lerp(0.05, -0.15, prog(t, openT - 0.3, 0.4)) : 0.05);
    coverPiv.rotation.z = -Math.PI * 0.92 * prog(t, openT, 0.5, ease.out);
    lHead.position.y = 1.5 - 0.12 * prog(t, openT - 0.2, 0.4) + 0.1 * prog(t, stampT + 0.2, 0.3, ease.back);
    glasses.position.y = lHead.position.y - 0.02;
    dust.forEach(d => { d.m.visible = t >= openT && t < openT + 1.6; if (d.m.visible) { const u = (t - openT) / 1.6; d.m.position.set(bookPiv.position.x + Math.cos(d.a) * u * 0.8, 1.2 + u * d.v, bookPiv.position.z + Math.sin(d.a) * u * 0.5); } });
    if (t >= gagA && t < T0(15)) {
      gOn = true; gus.scale.setScalar(GS);
      let gx = bx - 0.55, gz = 0.05, ry = 0;
      if (t >= pushEnd - 0.2) { ry = -Math.PI / 2 + 0.5; gx = bx - 0.5; }
      if (t >= sidle) { const k = prog(t, sidle, 1.4, ease.inOut); gx = lerp(bx - 0.5, -1.65, k); ry = -Math.PI / 2 + 0.9; }
      gus.position.set(gx, 1.08 + (t < pushEnd ? Math.abs(Math.sin(t * 9)) * 0.03 : 0) + (t >= sidle ? Math.abs(Math.sin(t * 12)) * 0.06 : 0), gz);
      gus.rotation.y = ry;
      head.rotation.z = t < pushEnd ? -0.25 + Math.abs(Math.sin(t * 9)) * 0.25 : t < stampT ? 0.15 : -0.1;
      head.rotation.y = t >= stampT && t < sidle ? 0.4 * Math.sin((t - stampT) * 9) : 0;
      const fl = t >= sidle && t < sidle + 1.4; if (fl) { unfold(); gus.userData.flap(t, true); } else fold();
      proud.visible = t >= pushEnd - 0.3 && t < openT + 0.3; if (proud.visible) { proud.position.set(gus.position.x - 0.1, gus.position.y + 0.95, gus.position.z); kit.popScale(proud, prog(t, pushEnd - 0.3, 0.3, ease.back)); }
      late.visible = t >= sidle + 0.2; if (late.visible) { late.position.set(gus.position.x - 0.1, gus.position.y + 0.95, gus.position.z); kit.popScale(late, prog(t, sidle + 0.2, 0.3, ease.back)); }
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(0, 2.5 * (1 - land), 0));
      if (land < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      const ac = lerp(-0.3, 0.3, clamp((t - T0(18)) / 6));
      gus.rotation.y = -Math.PI / 2 + ac + 0.8;
      head.rotation.y = -0.2 + 0.18 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn; perch.visible = t >= T0(16);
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
    // S0 hook: fast low run along the town street, then swing up over the campus lawn
    .follow(0, (t, u) => {
      const k = clamp(u / 0.6), r = clamp((u - 0.6) / 0.4), e = ease.inOut(r);
      const x0 = lerp(270, 60, k), x = lerp(x0, 26, e), y = 1.8 + 0.3 * Math.sin(u * 23) + 22 * e, z = lerp(STZ + 5.7, 58, e);
      return { pos: [x, y, z], look: [lerp(x0 - 9, 0, e), lerp(2.6, 3, e), lerp(STZ + 13, 0, e)] };
    })
    // S1 the big hall drops in and fills
    .follow(T0(1), (t, u) => { const a = lerp(1.0, 0.15, ease.inOut(u)), r = lerp(40, 27, u); return { pos: [Math.sin(a) * r, lerp(11, 4.5, u), Math.cos(a) * r], look: [0, 2.6, -2] }; }, { fov: 55 })
    // S2 inside the hall: gloomy middle, bleached shelves
    .follow(T0(2), (t, u) => { const x = lerp(-9, 7, u); return { pos: [x, lerp(4.8, 3.8, u), 11], look: [x + 3, 1.8, -4] }; }, { fov: 62 })
    // S3 aerial: hall lifts away, three rings rise
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 66, radius2: 50, height: 44, height2: 34, a0: 0.9, a1: -0.25, lookY: 3 }, push: 0, drift: 0 })
    // S4 close along the rising brick face
    .follow(T0(4), (t, u) => { const h = lerp(0, HT, clamp(u * 1.05)), x = lerp(-15, 9, u); return { pos: [x, h * 0.78 + 3, HW + 11], look: [x + 5, h * 0.8 + 1, HW] }; }, { fov: 58 })
    // S5 inside the brick ring: carrels pop in along the windows
    .follow(T0(5), (t, u) => { const x = lerp(-12.5, 3, u); return { pos: [x, TB[2] + 2.1, HW - 4.6], look: [x + 6, TB[2] + 1.0, HW - 1.3] }; }, { fov: 62 })
    // S6-S7 down a pier, then back out to see the taper
    .follow(T0(6), (t) => {
      if (t < T0(7)) { const u = clamp((t - T0(6)) / D(6)); return { pos: [lerp(5, 4, u), lerp(25, 5, ease.inOut(u)), HW + 9], look: [0, lerp(19, 1.5, ease.inOut(u)), HW] }; }
      const u = clamp((t - T0(7)) / (T0(8) - T0(7))), e = ease.inOut(u);
      return { pos: [lerp(4, -10, e), lerp(5, 13, e), lerp(HW + 9, HW + 34, e)], look: [lerp(0, 1, e), lerp(2, 12, e), HW] };
    }, { fov: 58 })
    // S8 section orbit: middle ring rises
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 58, radius2: 48, height: 38, height2: 26, a0: 0.55, a1: -0.25, lookY: 7 }, push: 0, drift: 0 })
    // S9-S10 climb the section as stacks fill, then push in on a dim level
    .follow(T0(9), (t) => {
      if (t < T0(10)) { const u = clamp((t - T0(9)) / D(9)); return { pos: [lerp(-8, 3, u), lerp(3, 19, ease.inOut(u)), HW + 15], look: [lerp(-3, 1, u), lerp(2, 16, ease.inOut(u)), 5] }; }
      const u = clamp((t - T0(10)) / (T0(11) - T0(10)));
      return { pos: [lerp(7, -3, u), SL(3) + 1.7, lerp(HW + 6, HW + 2.5, u)], look: [lerp(3, -6, u), SL(3) + 1.0, 7] };
    }, { fov: 58 })
    // S11 aerial looking down into the core as it hollows
    .follow(T0(11), (t, u) => ({ pos: [lerp(12, 5, u), lerp(62, 44, ease.inOut(u)), lerp(28, 12, u)], look: [0, lerp(8, 2, u), 0] }), { fov: 50 })
    // S12 inside the atrium, rising as the circles open
    .follow(T0(12), (t, u) => { const a = lerp(0.2, 1.7, u), r = 3.2; return { pos: [Math.sin(a) * r, lerp(1.8, 8.5, ease.inOut(u)), Math.cos(a) * r], look: [-Math.sin(a) * 6, lerp(9, 12.5, u), -Math.cos(a) * 6] }; }, { fov: 70 })
    // S13 look up to the concrete X
    .follow(T0(13), (t, u) => { const a = lerp(2.2, 3.4, u); return { pos: [Math.sin(a) * 3.6, lerp(5, 11, u), Math.cos(a) * 3.6], look: [0, HT - 1, 0] }; }, { fov: 70 })
    // S14 Gus at the circulation desk
    .follow(T0(14), (t, u) => { const x = lerp(-1.1, 0.1, u), a = lerp(-0.95, 0.7, u), d = lerp(4.0, 3.0, u); return { pos: [x + Math.sin(a) * d, lerp(2.35, 1.8, u), 0.05 + Math.cos(a) * d], look: [x, 1.35, 0] }; }, { fov: 50 })
    // S15 orbit a corner as the corners are cut away
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 50, radius2: 44, height: 6, height2: 16, a0: 0.35, a1: 1.15, lookY: 12 }, push: 0, drift: 0 })
    // S16-S17 golden hour: low with the students, rising into a hero orbit
    .follow(T0(16), (t, u) => { const a = lerp(0.85, -0.55, u), r = lerp(46, 70, ease.inOut(u)); return { pos: [Math.sin(a) * r, lerp(1.6, 15, ease.inOut(u)), Math.cos(a) * r], look: [0, lerp(12, 14, u), 0] }; }, { fov: 55 })
    // S18 Gus on the garden wall, camera gliding alongside
    .follow(T0(18), (t, u) => {
      const d = lerp(20, 18.6, u), a = lerp(-0.3, 0.3, u), cy = GUSF.y + 0.62 * GSF, off = 0.2 * d;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + off, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + off, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  dir.punch([wn.nh, wn.three, wn.brick, wn.n210, wn.bottom, wn.ground, wn.conc, wn.nine, wn.quarter, wn.atrium, wn.circle, wn.x, stampT, wn.corners, wn.y1971, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.6, type: 'thud' }, { t: T0(11) + 2.4, type: 'thud' }, { t: T0(13) + 1.5, type: 'thud' }, { t: stampT, type: 'thud' }, { t: sidle + 0.2, type: 'ding' });
  for (let s = 0; s < 4; s++) sfx.push({ t: discT(s), type: 'pop' });
  for (let i = 0; i < 3; i++) sfx.push({ t: T0(3) + 0.8 + i * 0.55, type: 'thud' });

  // framing checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; mid.traverse(o => o.isMesh && occ.push(o));
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.5)) console.error(`exeter: blocked view in ${name}`); };
  chk('gus', [-0.9 + Math.sin(-0.35) * 3.9, 1.95, 0.05 + Math.cos(-0.35) * 3.9], [-0.9, 1.35, 0]);

  interior.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); mid.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); atrium.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  naive.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
