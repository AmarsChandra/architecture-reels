// Centre Pompidou — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HX, OX, NF, BAY, Z0, LV, NL, TOP, PZ, SITE, fz, instBoxes, instSegs, instAny, gerberetteGeo, parisBlocks, withFollow, liveLabel, alongPath, pathLen } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, i, j = i) => t >= T0(i) && t < (S[j + 1] ? T0(j + 1) : 1e9);
  const W_ = words || [];
  const at = (re, after = 0) => (W_.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- ground, streets, Paris ----------------
  kit.plane(scene, [2400, 2400], 0xe2d8c4, [0, 0, 0]);
  kit.plane(scene, [SITE.x1 - PZ.x0, SITE.z1 - SITE.z0], 0xd8cfbf, [(SITE.x1 + PZ.x0) / 2, 0.02, 0]);
  const roads = [[-107, 0, 16, 1400], [44, 0, 16, 1400], [0, -98, 1400, 16], [0, 98, 1400, 16]];
  roads.forEach(([x, z, w, d]) => kit.plane(scene, [w, d], 0x8a8d90, [x, 0.04, z]));
  for (const x of [-107, 44]) for (let z = -600; z < 600; z += 9) kit.box(scene, [0.4, 0.02, 4], 0xf3f0e8, [x, 0.05, z]);
  const cars = [], rC = rng(9);
  for (let n = 0; n < 56; n++) {
    const kind = n % 4, lane = n % 8 < 4 ? -1 : 1, v = lane * (9 + rC() * 5);
    const g = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    cars.push({ g, kind, lane, v, o: rC() * 1200 });
  }
  on(t => cars.forEach(c => {
    const s = -600 + (((c.o + c.v * t) % 1200) + 1200) % 1200;
    if (c.kind === 0) { c.g.position.set(-107 + c.lane * 3.5, 0, s); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else if (c.kind === 1) { c.g.position.set(44 + c.lane * 3.5, 0, s); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else if (c.kind === 2) { c.g.position.set(s, 0, -98 + c.lane * 3.5); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
    else { c.g.position.set(s, 0, 98 + c.lane * 3.5); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
  }));
  // sidewalk walkers around the block
  const walkers = [], rW = rng(21);
  for (let n = 0; n < 90; n++) {
    const side = n % 4, sp = (rW() < 0.5 ? -1 : 1) * (1.2 + rW() * 0.6);
    walkers.push({ p: kit.person(scene, [0, 0, 0]), side, sp, o: rW() * 400, off: rW() * 2 });
  }
  on(t => walkers.forEach(w => {
    const s = -200 + (((w.o + w.sp * t) % 400) + 400) % 400, b = Math.abs(Math.sin(t * 7 + w.o)) * 0.08;
    if (w.side === 0) w.p.position.set(-97 - w.off, b, s); else if (w.side === 1) w.p.position.set(35 + w.off, b, s);
    else if (w.side === 2) w.p.position.set(s, b, -88 - w.off); else w.p.position.set(s, b, 89 + w.off);
  }));
  const skipCity = (x, z) => x > -125 && x < 62 && z > -112 && z < 112;
  parisBlocks(scene, kit, rng, { x0: -700, z0: -700, x1: 700, z1: 700, seed: 3, skip: skipCity });
  // a stone church to the south (Saint-Merri flavour) for context
  const church = new THREE.Group(); church.position.set(-20, 0, -150); scene.add(church);
  kit.box(church, [22, 18, 50], 0xe3d3b0, [0, 0, 0]); kit.box(church, [10, 34, 10], 0xe3d3b0, [0, 0, 28]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(5, 10, 4), kit.mat(0x66717f)); spire.position.set(0, 39, 28); spire.rotation.y = Math.PI / 4; church.add(spire);

  // ---------------- S0 partitions sliding on the empty plot ----------------
  const parts = [], rP = rng(5);
  const partCols = [0xff6b3d, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
  for (let n = 0; n < 16; n++) {
    const w = 6 + rP() * 6, along = rP() < 0.5;
    const m = kit.box(scene, along ? [0.8, 5, w * 1.6] : [w * 1.6, 5, 0.8], partCols[n % 6], [0, 0, 0]);
    parts.push({ m, x: -80 + rP() * 100, z: -70 + rP() * 140, ax: (rP() - 0.5) * 30, az: (rP() - 0.5) * 30, w: 0.6 + rP() * 0.6, ph: rP() * 6 });
  }
  const sofas = []; for (let n = 0; n < 10; n++) sofas.push({ m: kit.box(scene, [3, 1, 1.4], [0xc0392b, 0x2e86de, 0x27ae60][n % 3], [0, 0, 0]), x: -70 + n * 9, z: (n % 2 ? 20 : -30), ph: n });
  const plotQ = kit.label(scene, 'ANY LAYOUT', [0, 0, 0], 3.6); plotQ.visible = false;

  // ---------------- S1 rival models filling the whole plot ----------------
  const rivals = [], rR = rng(77);
  const rivalCols = [0xc3c9d0, 0xb4bcc6, 0xd9d4cb, 0xe9e2d4, 0xa9b4be];
  for (let n = 0; n < 90; n++) {
    const shape = rR(), w = 10 + rR() * 18, d = 10 + rR() * 18, h = 8 + rR() * 34;
    const x = SITE.x0 + w / 2 + rR() * (SITE.x1 - SITE.x0 - w), z = SITE.z0 + d / 2 + rR() * (SITE.z1 - SITE.z0 - d);
    let m;
    if (shape < 0.12) { m = new THREE.Mesh(new THREE.SphereGeometry(w * 0.6, 12, 8), kit.mat(rivalCols[n % 5])); m.scale.y = 0.5; m.position.set(x, w * 0.3, z); m.castShadow = true; scene.add(m); }
    else if (shape < 0.22) { m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.6, h, 10), kit.mat(rivalCols[n % 5])); m.position.set(x, h / 2, z); m.castShadow = true; scene.add(m); }
    else m = kit.box(scene, [w, h, d], rivalCols[n % 5], [x, 0, z]);
    m.userData.base = m.scale.clone(); m.visible = false;
    rivals.push({ m, ta: (n / 90) });
  }
  const count681 = liveLabel(scene, [0, 0, 0], 4, { maxChars: 5 }); count681.visible = false;

  // ---------------- S2-S5 the naive block over the whole site ----------------
  const NB = { x0: SITE.x0, x1: SITE.x1, z0: SITE.z0, z1: SITE.z1, h: 35 };
  const nbw = NB.x1 - NB.x0, nbd = NB.z1 - NB.z0, nbx = (NB.x0 + NB.x1) / 2;
  const naive = new THREE.Group(); scene.add(naive);
  const naiveMat = kit.mat(0xe7dcc6, { unique: true, transparent: true, opacity: 1 });
  const naiveBox = kit.box(naive, [nbw, NB.h, nbd], 0, [nbx, 0, 0], { material: naiveMat });
  const bandMat = kit.mat(0x7f93a6, { unique: true, transparent: true, opacity: 1 });
  const bands = []; for (let y = 3; y < NB.h - 2; y += 3.5) bands.push({ p: [nbx, y, 0], s: [nbw + 0.2, 1.2, nbd + 0.2] });
  const bandMesh = instBoxes(naive, bandMat, bands, false);
  // interior clutter: column forest, ducts, lift cores, stair cores, slabs
  const clutter = new THREE.Group(); scene.add(clutter);
  const colL = [], ductL = [], coreL = [], slabL = [];
  for (let x = NB.x0 + 4.5; x < NB.x1 - 2; x += 9) for (let z = NB.z0 + 4.5; z < NB.z1 - 2; z += 9) {
    if (Math.abs(z + 9.5) < 3) continue;        // keep the S4 camera aisle clear
    colL.push({ p: [x, NB.h / 2, z], s: [1.3, NB.h, 1.3] });
  }
  for (let y = 7; y < NB.h; y += 7) slabL.push({ p: [nbx, y, 0], s: [nbw - 1, 0.4, nbd - 1] });
  const rD = rng(13);
  for (let y = 5.6; y < NB.h; y += 7) for (let n = 0; n < 9; n++) {
    const z = NB.z0 + 10 + n * 18 + rD() * 4;
    ductL.push({ p: [nbx, y, z], s: [nbw - 4, 1.4, 1.6] });
    ductL.push({ p: [NB.x0 + 8 + n * 13, y - 0.4, 0], s: [1.0, 0.9, nbd - 6] });
  }
  for (const [x, z] of [[-70, -45], [-40, 30], [-10, -60], [0, 40], [-75, 55], [-30, -25], [15, 0]]) coreL.push({ p: [x, NB.h / 2, z], s: [6, NB.h, 6] });
  const ductMat = kit.mat(0x9aa0a6, { unique: true }), coreMat = kit.mat(0xb7ada0, { unique: true });
  instBoxes(clutter, kit.mat(0xd9d4cb, { unique: true }), colL);
  instBoxes(clutter, ductMat, ductL, false);
  instBoxes(clutter, coreMat, coreL);
  const slabMeshN = instBoxes(clutter, kit.mat(0xece6da, { unique: true }), slabL, false);
  const stuckPeople = kit.crowd(clutter, 40, [-85, -30, 10, 10], 0, 3);
  const stuckB = kit.bubble(scene, 'Stuck!', [0, 0, 0], 2.6); stuckB.visible = false;
  const sadB = kit.bubble(scene, 'No room!', [0, 0, 0], 2.6); sadB.visible = false;
  // crowd squeezed at the edge of the naive block (S2)
  const squeezed = kit.crowd(scene, 60, [-94, -96, 30, -89], 0, 31);

  // ---------------- the real building ----------------
  const bld = new THREE.Group(); scene.add(bld);
  const steel = kit.mat(0xf1f1ee, { unique: true, roughness: 0.45, metalness: 0.3 });
  const steelD = kit.mat(0xd4d6d8, { unique: true, roughness: 0.5, metalness: 0.3 });
  const byFrame = { col: [], ger: [], tr: [], tie: [], br: [], slab: [], glass: [] };
  const push = (key, k, item) => { (byFrame[key][k] ||= []).push(item); };
  const gGeo = gerberetteGeo();
  for (let k = 0; k < NF; k++) {
    const z = fz(k);
    for (const sx of [-1, 1]) {
      push('col', k, { p: [sx * HX, TOP / 2, z], s: [0.85, TOP, 0.85] });
      push('tie', k, { a: [sx * OX, 0, z], b: [sx * OX, TOP, z], w: 0.18 });
      for (let L = 1; L <= NL; L++) push('ger', k, { p: [sx * HX, LV * L - 1.1, z], s: [1, 1, 1], r: sx > 0 ? 0 : Math.PI });
      if (k > 0) for (let L = 0; L < NL; L++) {        // X bracing on the outer plane, bay k-1..k
        const y0 = LV * L, y1 = LV * (L + 1), za = fz(k - 1), zb = z;
        push('br', k, { a: [sx * OX, y0, za], b: [sx * OX, y1, zb], w: 0.12 });
        push('br', k, { a: [sx * OX, y0, zb], b: [sx * OX, y1, za], w: 0.12 });
      }
      if (k > 0) push('glass', k, { p: [sx * (HX - 0.6), TOP / 2 - 1, (fz(k - 1) + z) / 2], s: [0.15, TOP - 2, BAY] });
    }
    for (let L = 1; L <= NL; L++) {              // lattice beam spanning 48 m between gerberette inner ends
      const yt = LV * L - 0.3, yb = LV * L - 2.4, xa = -HX + 1.6, xb = HX - 1.6, n = 16;
      push('tr', k, { a: [xa, yt, z], b: [xb, yt, z], w: 0.35 }); push('tr', k, { a: [xa, yb, z], b: [xb, yb, z], w: 0.45 });
      for (let i = 0; i < n; i++) { const x0 = lerp(xa, xb, i / n), x1 = lerp(xa, xb, (i + 1) / n); push('tr', k, { a: [x0, i % 2 ? yt : yb, z], b: [x1, i % 2 ? yb : yt, z], w: 0.16 }); }
    }
    if (k > 0) for (let L = 1; L <= NL - 1; L++) push('slab', k, { p: [0, LV * L + 0.15, (fz(k - 1) + z) / 2], s: [2 * HX, 0.3, BAY] });
    if (k > 0) push('slab', k, { p: [0, TOP + 0.15, (fz(k - 1) + z) / 2], s: [2 * HX, 0.3, BAY] });
  }
  const flat = key => { const out = [], cum = [0]; for (let k = 0; k < NF; k++) { (byFrame[key][k] || []).forEach(x => out.push(x)); cum.push(out.length); } return { out, cum }; };
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfdcec, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.2, depthWrite: false });
  const slabMat = kit.mat(0xe9e6df, { unique: true });
  const structs = [];
  const mk = (key, fn) => { const { out, cum } = flat(key); const m = fn(out); structs.push({ m, cum }); return m; };
  mk('col', l => instBoxes(bld, steel, l, true, new THREE.CylinderGeometry(0.5, 0.5, 1, 10)));
  const gerMat = kit.mat(0xf6f6f2, { unique: true, roughness: 0.4, metalness: 0.3, emissive: 0xffc83a, emissiveIntensity: 0 });
  mk('ger', l => instBoxes(bld, gerMat, l, true, gGeo));
  mk('tr', l => instSegs(bld, steel, l, { cast: true }));
  mk('tie', l => instSegs(bld, steelD, l, { round: true }));
  mk('br', l => instSegs(bld, steelD, l, { round: true, cast: false }));
  mk('slab', l => instBoxes(bld, slabMat, l));
  const glassMesh = mk('glass', l => { const m = instBoxes(bld, glassMat, l, false); m.renderOrder = 2; return m; });
  const endGlass = [-1, 1].map(s => { const m = kit.box(bld, [2 * HX, TOP - 2, 0.15], 0, [0, 1, s * (-Z0 - 0.6)], { material: glassMat }); m.castShadow = false; m.renderOrder = 2; return m; });
  const reveal = n => { structs.forEach(({ m, cum }) => (m.count = cum[Math.max(0, Math.min(NF, n))])); endGlass.forEach((g, i) => (g.visible = n >= (i ? NF : 1))); };
  // interior life on level 1 (S7)
  const inPeople = [], rI = rng(41);
  for (let n = 0; n < 60; n++) inPeople.push({ p: kit.person(bld, [0, 0, 0]), x: -20 + rI() * 40, z: -78 + rI() * 70, ax: 2 + rI() * 5, w: 0.3 + rI() * 0.4, ph: rI() * 6 });
  const inParts = []; for (let n = 0; n < 6; n++) inParts.push(kit.box(bld, [0.4, 3, 7], partCols[n % 6], [0, LV + 0.3, 0]));
  const art = []; for (let n = 0; n < 8; n++) art.push(kit.box(bld, [n % 2 ? 2 : 1.2, n % 3 ? 2.2 : 3.4, 1.2], [0xff6b3d, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][n % 4], [(n % 4 - 1.5) * 10, LV + 0.3, -60 + Math.floor(n / 4) * 22]));
  const dim48 = kit.rod(scene, [-HX + 0.8, LV + 3.2, -32], [HX - 0.8, LV + 3.2, -32], 0.12, 0xffd23a); dim48.visible = false;
  const dimEnds = [-1, 1].map(s => { const m = kit.box(scene, [0.25, 1.6, 0.25], 0xffd23a, [s * (HX - 0.8), LV + 2.4, -32]); m.visible = false; return m; });
  const lbl48 = kit.label(scene, '48 m', [0, LV + 4.8, -32], 2.2); lbl48.visible = false;
  const noCol = kit.label(scene, 'NO COLUMNS', [0, 0, 0], 2); noCol.visible = false;

  // ---------------- services on the east facade (+x) ----------------
  const svcE = new THREE.Group(); bld.add(svcE);
  const grey = new THREE.Color(0x9aa0a6);
  const C = { blue: 0x2f6fd6, green: 0x2fa84f, yellow: 0xf2c418, red: 0xe23b2e };
  const sm = {}; for (const k in C) sm[k] = kit.mat(0x9aa0a6, { unique: true, roughness: 0.45, metalness: 0.2, emissive: C[k], emissiveIntensity: 0 });
  const pipesE = { blue: [], green: [], yellow: [], red: [] };
  const svcList = { blue: [], green: [], yellow: [], redFrame: [] };
  for (let b = 0; b < NF - 1; b++) {
    const zc = (fz(b) + fz(b + 1)) / 2;
    if (b % 2 === 0) { svcList.blue.push({ a: [OX + 2.2, 0, zc - 2], b: [OX + 2.2, TOP + 3, zc - 2], w: 1.3 }); svcList.blue.push({ a: [OX + 2.2, 0, zc + 1], b: [OX + 2.2, TOP + 3, zc + 1], w: 1.3 }); }
    svcList.green.push({ a: [OX + 1.0, 0, zc + 4], b: [OX + 1.0, TOP, zc + 4], w: 0.5 });
    svcList.yellow.push({ a: [OX + 0.9, 0, zc - 4.6], b: [OX + 0.9, TOP, zc - 4.6], w: 0.32 });
    svcList.yellow.push({ a: [OX + 0.9, 0, zc - 5.4], b: [OX + 0.9, TOP, zc - 5.4], w: 0.32 });
  }
  for (let L = 1; L <= NL; L++) svcList.blue.push({ a: [OX + 3.6, LV * L - 1, Z0], b: [OX + 3.6, LV * L - 1, -Z0], w: 0.9 });
  svcList.blue.push({ a: [OX + 2.2, TOP + 3, Z0], b: [OX + 2.2, TOP + 3, -Z0], w: 1.5 });
  svcList.green.push({ a: [OX + 1.2, 3, Z0], b: [OX + 1.2, 3, -Z0], w: 0.55 });
  svcList.green.push({ a: [OX + 1.2, 24.5, Z0], b: [OX + 1.2, 24.5, -Z0], w: 0.4 });
  svcList.yellow.push({ a: [OX + 0.8, 12, Z0], b: [OX + 0.8, 12, -Z0], w: 0.3 });
  instSegs(svcE, sm.blue, svcList.blue, { round: true });
  instSegs(svcE, sm.green, svcList.green, { round: true });
  instSegs(svcE, sm.yellow, svcList.yellow, { round: true });
  // roof ducts
  for (let b = 0; b < NF - 1; b += 3) { const zc = (fz(b) + fz(b + 1)) / 2; kit.box(svcE, [3, 3, 3], 0, [OX + 2.2, TOP + 3, zc], { material: sm.blue }); kit.box(svcE, [18, 1.6, 1.6], 0, [OX - 8, TOP + 3, zc], { material: sm.blue }); }
  // red lift towers with moving cabins
  const lifts = [];
  for (const b of [1, 5, 9]) {
    const zc = (fz(b) + fz(b + 1)) / 2, x = OX + 5.4;
    for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) kit.box(svcE, [0.35, TOP + 1, 0.35], 0, [x + dx, 0, zc + dz], { material: sm.red });
    for (let y = 3.5; y < TOP; y += 7) kit.box(svcE, [3.1, 0.3, 3.1], 0, [x, y, zc], { material: sm.red });
    const cab = kit.box(svcE, [2.3, 2.6, 2.3], 0xf3eee4, [x, 0, zc], { unique: true }); lifts.push({ cab, ph: b * 0.7 });
  }
  const lblColors = [['AIR', '#5aa0ff'], ['WATER', '#4fd877'], ['POWER', '#ffd23a'], ['PEOPLE', '#ff5a4a']].map(([s, c]) => { const l = kit.label(scene, s, [0, 0, 0], 2.4, { color: c, stroke: '#ffffff' }); l.visible = false; return l; });
  const refB = kit.bubble(scene, 'A refinery?!', [0, 0, 0], 2.6); refB.visible = false;
  const whatB = kit.bubble(scene, 'Where is the door?', [0, 0, 0], 2.6); whatB.visible = false;
  const gawkers = kit.crowd(scene, 26, [36, -40, 41, -5], 0, 55);

  // ---------------- the Chenille: escalator tube on the west facade ----------------
  const EXX = -OX - 3.6;
  const escPts = [V3(EXX, 0.3, -76)];
  { let z = -76, y = 0.3; for (let L = 1; L <= 5; L++) { z += 20; y = LV * L + 0.3; escPts.push(V3(EXX, y, z)); z += 8; escPts.push(V3(EXX, y, z)); } }
  const escL = pathLen(escPts);
  const chen = new THREE.Group(); bld.add(chen);
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xd8eef8, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const ribMat = kit.mat(0xf1f1ee, { unique: true, roughness: 0.4, metalness: 0.3 });
  const escSegs = [];
  for (let i = 0; i < escPts.length - 1; i++) {
    const a = escPts[i], b = escPts[i + 1], len = a.distanceTo(b), seg = new THREE.Group(); chen.add(seg);
    const dirV = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dirV);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, len, 14, 1, true), tubeMat); tube.position.copy(a).lerp(b, 0.5).add(V3(0, 1.7, 0)); tube.quaternion.copy(q); tube.renderOrder = 3; seg.add(tube);
    const ribs = []; const nr = Math.max(2, Math.round(len / 2.2));
    const qr = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), dirV);
    for (let r = 0; r <= nr; r++) { const p = a.clone().lerp(b, r / nr).add(V3(0, 1.7, 0)); ribs.push({ p: p.toArray(), q: qr, s: [1, 1, 1] }); }
    instAny(seg, ribMat, new THREE.TorusGeometry(1.95, 0.09, 5, 14), ribs);
    instSegs(seg, sm.red, [{ a: a.clone().add(V3(0, -0.2, 0)).toArray(), b: b.clone().add(V3(0, -0.2, 0)).toArray(), w: 1.6, h: 0.9 }]);   // red escalator truss underneath
    instSegs(seg, kit.mat(0x3a4148), [{ a: a.clone().add(V3(0, 0.35, 0)).toArray(), b: b.clone().add(V3(0, 0.35, 0)).toArray(), w: 1.2, h: 0.12 }], { cast: false }); // steps
    seg.userData = { a, b, len };
    escSegs.push(seg);
  }
  // brackets from galleries back to the facade
  for (let i = 2; i < escPts.length; i += 2) { const p = escPts[i]; kit.rod(chen, [p.x, p.y - 0.4, p.z - 4], [-OX, p.y - 0.4, p.z - 4], 0.25, 0xf1f1ee); }
  const riders = []; for (let q = 0; q < 34; q++) riders.push({ p: kit.person(chen, [0, 0, 0]), d0: q * escL / 34 });
  const lblView = kit.label(scene, 'VIEW OVER PARIS', [0, 0, 0], 2.2); lblView.visible = false;

  // ---------------- west half: construction yard (S6-S17), then the piazza (S18+) ----------------
  const yard = new THREE.Group(); scene.add(yard);
  kit.plane(yard, [PZ.x1 - PZ.x0 - 2, 170], 0xbdb29d, [(PZ.x0 + PZ.x1) / 2, 0.05, 0]);
  for (const [x0, z0, x1, z1] of [[PZ.x0, -85, PZ.x0, 85], [PZ.x0, -85, PZ.x1 - 4, -85], [PZ.x0, 85, PZ.x1 - 4, 85]]) {
    const len = Math.hypot(x1 - x0, z1 - z0); for (let s = 0; s < len; s += 3.2) { const k = s / len; kit.box(yard, x0 === x1 ? [0.2, 2.4, 3] : [3, 2.4, 0.2], 0x3e6b52, [lerp(x0, x1, k), 0, lerp(z0, z1, k)]); }
  }
  const crane = kit.crane(yard, [-80, 50], 62, 46);
  const truck = new THREE.Group(); yard.add(truck); kit.box(truck, [8, 3, 3], 0xf2b632, [0, 0.4, 0]); kit.box(truck, [3, 3.6, 3], 0x3a3f47, [5.2, 0.4, 0]);
  const yardCrew = kit.crowd(yard, 14, [-90, -60, -40, 60], 0, 61);
  // demo rig: two columns 48 m apart along z, at x = RX
  const RX = -62, RY = 18, rig = new THREE.Group(); scene.add(rig);
  for (const s of [-1, 1]) kit.box(rig, [1.1, RY + 0.6, 1.1], 0, [RX, 0, s * HX], { material: steel });
  const half = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(RX, RY - 1.1, s * (HX - 1.6)); rig.add(piv);
    const yt = 0.8, yb = -1.3, n = 8, L = HX - 1.6, list = [];
    list.push({ a: [0, yt, 0], b: [0, yt, -s * L], w: 0.35 }, { a: [0, yb, 0], b: [0, yb, -s * L], w: 0.45 });
    for (let i = 0; i < n; i++) list.push({ a: [0, i % 2 ? yt : yb, -s * L * i / n], b: [0, i % 2 ? yb : yt, -s * L * (i + 1) / n], w: 0.16 });
    const trMat = kit.mat(0xf1f1ee, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
    instSegs(piv, trMat, list); piv.userData.mat = trMat; return piv; });
  const rigG = [-1, 1].map(s => { const g = new THREE.Mesh(gGeo, gerMat); g.castShadow = true; g.position.set(RX, RY - 1.1, s * HX); g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; rig.add(g); return g; });
  const rigTie = [-1, 1].map(s => kit.rod(rig, [RX, RY - 1.1, s * (HX + 6.2)], [RX, 0, s * (HX + 6.2)], 0.2, 0xe23b2e, { shadow: true }));
  const arrowMat = kit.mat(0xff5a3a, { unique: true, emissive: 0xff3a1a, emissiveIntensity: 0.6 });
  const mkArrow = () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2, 10), arrowMat); c.rotation.x = Math.PI; g.add(c); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.4, 8), arrowMat); r.position.y = 2.2; g.add(r); rig.add(g); g.visible = false; return g; };
  const arrows = [[RX, 0, HX - 1.6], [RX, 0, HX + 6.2], [RX, 0, -HX + 1.6], [RX, 0, -HX - 6.2]].map(p => { const a = mkArrow(); a.userData.p = p; return a; });
  const sagLbl = kit.label(scene, 'SAG!', [0, 0, 0], 3, { color: '#ff4a2e', stroke: '#ffffff' }); sagLbl.visible = false;
  const lbl8 = kit.label(scene, '8 m', [0, 0, 0], 2.4); lbl8.visible = false;
  const lbl10 = kit.label(scene, '10 t cast steel', [0, 0, 0], 2.4); lbl10.visible = false;
  const seesawLbl = kit.label(scene, 'BALANCED', [0, 0, 0], 2.6, { color: '#7dff8a' }); seesawLbl.visible = false;
  const count168 = liveLabel(scene, [0, 0, 0], 4, { maxChars: 5 }); count168.visible = false;

  // piazza: tilts up toward the west edge in the finale
  const piazza = new THREE.Group(); piazza.position.set(PZ.x1, 0, 0); scene.add(piazza);
  const pzW = PZ.x1 - PZ.x0;
  const pzSlab = kit.box(piazza, [pzW, 0.6, 172], 0xd7c3a5, [-pzW / 2, -0.6, 0]);
  const pzLines = []; for (let x = 4; x < pzW; x += 4) pzLines.push({ p: [-x, 0.02, 0], s: [0.25, 0.05, 172] });
  instBoxes(piazza, kit.mat(0xbfa98a, { unique: true }), pzLines, false);
  const SLOPE = 3.2 / pzW;
  const pzCrowd = [], rZ = rng(91);
  for (let n = 0; n < 170; n++) pzCrowd.push({ p: kit.person(scene, [0, 0, 0]), x: PZ.x0 + 3 + rZ() * (pzW - 8), z: -80 + rZ() * 160, ax: 2 + rZ() * 6, az: 2 + rZ() * 6, w: 0.25 + rZ() * 0.4, ph: rZ() * 6, sit: rZ() < 0.3, enter: rZ() });
  const juggl = []; for (let j = 0; j < 4; j++) { const c = [[-60, -20], [-50, 30], [-75, 5], [-45, -50]][j]; const pp = kit.person(scene, [0, 0, 0], 1.1); const balls = [0, 1, 2].map(k => kit.box(scene, [0.4, 0.4, 0.4], [0xff6b3d, 0xf2c14e, 0x4f8fd6][k], [0, 0, 0], { unique: true, emissive: 0xffffff, emissiveIntensity: 0.15 })); const ring = []; for (let r = 0; r < 12; r++) ring.push(kit.person(scene, [0, 0, 0])); juggl.push({ c, pp, balls, ring }); }
  const ghostMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.35, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const ghost = kit.box(scene, [1, NB.h, nbd], 0, [0, 0, 0], { material: ghostMat }); ghost.castShadow = false; ghost.visible = false;
  const halfLbl = kit.label(scene, 'HALF FOR PARIS', [0, 0, 0], 3); halfLbl.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const coo = kit.bubble(scene, 'Coo?!', [0, 0, 0], 1.5); coo.visible = false; coo.material.depthTest = false; coo.renderOrder = 12;
  const drops = []; for (let k = 0; k < 18; k++) drops.push(kit.box(scene, [0.18, 0.18, 0.18], 0x8fd3ff, [0, 0, 0], { unique: true, emissive: 0x8fd3ff, emissiveIntensity: 0.6 }));
  const GZ = 12.8, GP = V3(OX + 1.2, 3 + 0.55, GZ);              // on top of the horizontal green pipe
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  const GT = escPts[escPts.length - 1].clone().add(V3(0, 3.65, -3));   // top of the tube, last gallery

  // titles
  const title = kit.label(scene, 'CENTRE POMPIDOU', [0, 0, 0], 4.4); title.visible = false;
  const sub = kit.label(scene, 'Paris · 1977', [0, 0, 0], 2.6); sub.visible = false;

  // ---------------- timeline ----------------
  const tw = { blue: at(/^blue/i, T0(14)), green: at(/^green/i, T0(14)), yellow: at(/^yellow/i, T0(14)), red: at(/^red/i, T0(14)) };
  const colorT = [tw.blue ?? T0(14) + 1.2, tw.green ?? T0(14) + 2.2, tw.yellow ?? T0(14) + 3.2, tw.red ?? T0(14) + 4.4];
  on(t => {
    setGolden(prog(t, T0(19) - 0.2, 1.6));
    const built = t >= T0(6);

    // S0 partitions + sofas (plot empty, before the naive block)
    const preBlock = t < T0(2);
    parts.forEach(p => { p.m.visible = preBlock; if (!preBlock) return; p.m.position.set(p.x + Math.sin(t * p.w + p.ph) * p.ax * 0.5, 0, p.z + Math.cos(t * p.w * 1.3 + p.ph) * p.az * 0.5); p.m.rotation.y = Math.sin(t * 0.7 + p.ph) * 0.8; });
    sofas.forEach(s => { s.m.visible = preBlock && t < T0(1); s.m.position.set(s.x + Math.sin(t * 1.4 + s.ph) * 6, 0, s.z + Math.cos(t * 1.1 + s.ph) * 6); s.m.rotation.y = t * 0.8 + s.ph; });
    vis(plotQ, t, 1.4, T0(1)); if (plotQ.visible) pop(plotQ, t, 1.4);

    // S1 rivals fill the plot
    const rk = prog(t, T0(1) + 0.3, D(1) * 0.75, ease.linear);
    rivals.forEach(r => { const on_ = inS(t, 1) && rk >= r.ta; r.m.visible = on_; if (on_) { const s = prog(t, T0(1) + 0.3 + r.ta * D(1) * 0.75, 0.35, ease.back); r.m.scale.set(r.m.userData.base.x, Math.max(0.01, r.m.userData.base.y * s), r.m.userData.base.z); } });
    count681.visible = inS(t, 1); if (count681.visible) { count681.userData.set(String(Math.round(681 * prog(t, T0(1) + 0.2, 2.4, ease.out)))); pop(count681, t, T0(1)); }

    // S2-S5 naive block
    const nOn = t >= T0(2) && t < T0(6);
    naive.visible = nOn;
    if (nOn) naive.scale.y = Math.max(0.01, prog(t, T0(2) + 0.1, 1.0, ease.back));
    const xr = t >= T0(3) ? prog(t, T0(3) + 0.1, 0.5) : 0;
    naiveMat.opacity = 1 - 0.78 * xr; bandMat.opacity = 1 - 0.85 * xr; naiveMat.depthWrite = xr < 0.05; naiveBox.castShadow = xr < 0.05;
    naiveBox.renderOrder = xr > 0 ? 4 : 0;
    const cl = t >= T0(3) && t < T0(6);
    clutter.visible = cl;
    clutter.position.y = t >= T0(5) ? 60 * prog(t, T0(5) + 0.1, D(5) + 0.4, ease.in) : 0;
    if (t >= T0(5)) naive.scale.y = Math.max(0.01, 1 - prog(t, T0(5) + 0.2, D(5) + 0.3, ease.inOut));
    stuckPeople.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.15));
    squeezed.forEach((p, n) => { p.visible = t >= T0(2) && t < T0(4); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; });
    // partitions in S4 bump into columns: jitter in place
    if (inS(t, 4)) parts.forEach((p, n) => { p.m.visible = n < 8; p.m.position.set(-75 + n * 7 + Math.sin(t * 9 + n) * 0.3, 0, -9.5 + (n % 2 ? 2.2 : -2.2)); p.m.rotation.y = Math.PI / 2 + Math.sin(t * 7 + n) * 0.12; });
    vis(stuckB, t, T0(4) + 0.8, T0(5)); if (stuckB.visible) pop(stuckB, t, T0(4) + 0.8);
    vis(sadB, t, T0(4) + 1.8, T0(5)); if (sadB.visible) pop(sadB, t, T0(4) + 1.8);

    // the real building
    bld.visible = built;
    const rebuild = inS(t, 12);
    let nFr = NF;
    if (rebuild) nFr = Math.floor(lerp(0, NF + 0.999, prog(t, T0(12) + 0.15, D(12) * 0.72, ease.linear)));
    else if (t < T0(6) + 1.0) nFr = Math.floor(lerp(0, NF + 0.999, prog(t, T0(6), 0.9, ease.out)));
    reveal(nFr);
    count168.visible = rebuild; if (rebuild) { count168.userData.set(String(Math.min(168, nFr * 12))); pop(count168, t, T0(12)); }
    gerMat.emissiveIntensity = rebuild ? 0.9 : inS(t, 10, 11) ? 0.35 + 0.3 * Math.sin(t * 8) : 0;
    // services slide out from the core in S6
    const out_ = t < T0(6) ? 0 : prog(t, T0(6) + 0.9, 2.2, ease.out);
    svcE.position.x = lerp(-OX - 6, 0, out_); chen.position.x = lerp(OX + 6, 0, out_);
    svcE.visible = chen.visible = !rebuild;
    lifts.forEach(l => (l.cab.position.y = 1 + (Math.sin(t * 0.6 + l.ph) * 0.5 + 0.5) * (TOP - 4)));
    // colour code (grey before S14)
    const ck = ['blue', 'green', 'yellow', 'red'].map((k, i) => (t >= T0(14) ? prog(t, colorT[i] - 0.05, 0.35) : 0));
    ['blue', 'green', 'yellow', 'red'].forEach((k, i) => { sm[k].color.copy(grey).lerp(new THREE.Color(C[k]), ck[i]); const flash = inS(t, 14) ? Math.max(0, 1 - (t - colorT[i]) / 0.8) : 0; sm[k].emissiveIntensity = t >= colorT[i] && inS(t, 14) ? 0.6 * flash : 0; });
    lblColors.forEach((l, i) => { vis(l, t, colorT[i], T0(15)); if (l.visible) pop(l, t, colorT[i]); });
    vis(refB, t, T0(13) + 0.3, T0(14)); if (refB.visible) pop(refB, t, T0(13) + 0.3);
    vis(whatB, t, T0(13) + 1.1, T0(14)); if (whatB.visible) pop(whatB, t, T0(13) + 1.1);
    gawkers.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(16); p.rotation.y = Math.sin(t * 2 + n) * 0.5; p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1; });

    // S7 interior life
    const inside = inS(t, 7);
    inPeople.forEach(w => { w.p.visible = inside; if (inside) w.p.position.set(w.x + Math.sin(t * w.w + w.ph) * w.ax, LV + 0.3, w.z + Math.cos(t * w.w + w.ph) * w.ax); });
    inParts.forEach((m, n) => { m.visible = inside; m.position.set(-16 + n * 6.5 + Math.sin(t * 1.4 + n) * 3, LV + 0.3, -50 + Math.cos(t * 1.1 + n) * 8); });
    art.forEach(a => (a.visible = inside));
    const dk = inside ? prog(t, T0(7) + 1.2, 0.7, ease.out) : 0;
    kit.growRod(dim48, dk); dimEnds.forEach(m => (m.visible = dk > 0.9)); dim48.position.x = -HX + 0.8;
    vis(lbl48, t, at(/^48|^forty/i, T0(7)) ?? T0(7) + 1.6, T0(8)); if (lbl48.visible) pop(lbl48, t, at(/^48|^forty/i, T0(7)) ?? T0(7) + 1.6);
    vis(noCol, t, T0(7) + 3.2, T0(8)); if (noCol.visible) pop(noCol, t, T0(7) + 3.2);

    // yard and rig
    yard.visible = t >= T0(6) && t < T0(18);
    crane.aim(-62 + Math.sin(t * 0.3) * 10, 22 + Math.sin(t * 0.7) * 3, 30 * Math.cos(t * 0.3));
    truck.position.set(-80 + ((t * 5) % 40), 0, -40);
    yardCrew.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1));
    rig.visible = t >= T0(8) && t < T0(12);
    // sag: straight -> sag (S8) -> straightens once balanced (S11)
    const sag = inS(t, 8, 10) ? prog(t, T0(8) + 0.5, 1.1, ease.out) * (1 + 0.08 * Math.sin(t * 10)) : inS(t, 11) ? 1 - prog(t, T0(11) + 2.2, 1.2, ease.out) : 0;
    half.forEach((h, i) => { h.rotation.x = (i ? -1 : 1) * 0.1 * sag; h.userData.mat.emissiveIntensity = 0.9 * sag * (inS(t, 8, 10) ? 1 : 1); });
    vis(sagLbl, t, T0(8) + 1.0, T0(9)); if (sagLbl.visible) pop(sagLbl, t, T0(8) + 1.0);
    // gerberettes drop onto the columns in S9-10, rock like a seesaw in S11
    const gd = t >= T0(9) ? prog(t, T0(9) + 0.05, 0.8, ease.back) : 0;
    rigG.forEach((g, i) => { g.visible = t >= T0(9); g.position.y = RY - 1.1 + (1 - gd) * 14; const rock = inS(t, 11) ? Math.sin((t - T0(11)) * 5) * 0.12 * Math.max(0, 1 - (t - T0(11) - 1.2) / 2.5) : 0; g.rotation.z = (i ? 1 : -1) * rock; });
    const tk = inS(t, 11) ? prog(t, T0(11) + 1.0, 1.0, ease.out) : 0;
    rigTie.forEach(r => { kit.growRod(r, tk); });
    arrows.forEach((a, i) => { const ta = T0(11) + (i % 2 ? 1.0 : 0.2) + (i > 1 ? 0.15 : 0); a.visible = inS(t, 11) && t >= ta; const p = a.userData.p; a.position.set(p[0], RY + 4.2 - (i % 2 ? 0.5 : 0) + Math.sin(t * 9) * 0.5 - (a.visible ? 0 : 0), p[2]); if (i % 2) a.position.y = RY - 3.2 + Math.sin(t * 9) * 0.5; });
    vis(lbl8, t, at(/^eight$|^8$/i, T0(10)) ?? T0(10) + 2.5, T0(11)); if (lbl8.visible) pop(lbl8, t, at(/^eight$|^8$/i, T0(10)) ?? T0(10) + 2.5);
    vis(lbl10, t, at(/^ten$|^10$/i, T0(10)) ?? T0(10) + 3.8, T0(11)); if (lbl10.visible) pop(lbl10, t, at(/^ten$|^10$/i, T0(10)) ?? T0(10) + 3.8);
    vis(seesawLbl, t, T0(11) + 3.0, T0(12)); if (seesawLbl.visible) pop(seesawLbl, t, T0(11) + 3.0);

    // escalator riders; tube regrows in S17
    const grow17 = inS(t, 17) ? prog(t, T0(17) + 0.1, 2.4, ease.linear) : 1;
    escSegs.forEach((s, i) => { const k = clamp(grow17 * escSegs.length - i); s.visible = k > 0.01; s.scale.setScalar(1); if (inS(t, 17)) { s.scale.set(1, 1, 1); const a = s.userData.a; s.position.set(0, 0, 0); s.children.forEach(c => (c.visible = true)); s.visible = k > 0.02; } });
    riders.forEach(r => { const d = (r.d0 + t * 1.6) % escL; const p = alongPath(escPts, d); r.p.position.copy(p).add(V3(0, 0.4, 0)); const camD = 4 + clamp((t - T0(17)) / D(17)) * escL * 0.55; r.p.visible = !inS(t, 17) || (d < grow17 * escL && (d > camD + 2.5 || d < camD - 4)); });
    vis(lblView, t, T0(17) + 2.6, T0(18)); if (lblView.visible) pop(lblView, t, T0(17) + 2.6);

    // S18 piazza
    const fin = t >= T0(18);
    const tilt = fin ? prog(t, T0(18) + 1.6, 1.2, ease.inOut) : 0;
    piazza.rotation.z = -Math.atan(SLOPE) * tilt;
    piazza.visible = fin;
    ghost.visible = inS(t, 18) && t < T0(18) + 2.2;
    if (ghost.visible) { const gk = prog(t, T0(18) + 0.2, 1.3, ease.inOut), w = lerp(nbw, 2 * OX + 1, gk); ghost.scale.x = w; ghost.position.x = SITE.x1 - w / 2; ghostMat.opacity = 0.4 * (1 - prog(t, T0(18) + 1.6, 0.5)); }
    vis(halfLbl, t, T0(18) + 2.0, T0(19)); if (halfLbl.visible) pop(halfLbl, t, T0(18) + 2.0);
    pzCrowd.forEach(c => {
      const enterK = fin ? prog(t, T0(18) + 1.8 + c.enter * 2.0, 1.4, ease.out) : 0;
      c.p.visible = enterK > 0.01;
      if (!c.p.visible) return;
      const x = lerp(PZ.x0 - 14, c.x, enterK) + (c.sit ? 0 : Math.sin(t * c.w + c.ph) * c.ax), z = c.z + (c.sit ? 0 : Math.cos(t * c.w * 0.8 + c.ph) * c.az);
      const h = Math.max(0, (PZ.x1 - x) * SLOPE * tilt);
      c.p.position.set(x, h + (c.sit ? -0.5 : Math.abs(Math.sin(t * 6 + c.ph)) * 0.08), z);
    });
    juggl.forEach((j, n) => {
      const vj = fin; j.pp.visible = vj; j.balls.forEach(b => (b.visible = vj)); j.ring.forEach(p => (p.visible = vj && t >= T0(18) + 2.5));
      if (!vj) return; const h = (PZ.x1 - j.c[0]) * SLOPE * tilt;
      j.pp.position.set(j.c[0], h, j.c[1]);
      j.balls.forEach((b, k) => { const ph = (t * 1.6 + k / 3 + n * 0.2) % 1; b.position.set(j.c[0] + Math.cos(ph * Math.PI * 2) * 0.6, h + 2.2 + Math.sin(ph * Math.PI) * 2.4, j.c[1]); });
      j.ring.forEach((p, k) => { const a = k / 12 * Math.PI * 2, x = j.c[0] + Math.cos(a) * 4.5; p.position.set(x, (PZ.x1 - x) * SLOPE * tilt, j.c[1] + Math.sin(a) * 4.5); p.rotation.y = -a; });
    });

    // S15 Gus pecks the green pipe, it pecks back
    let gOn = false;
    if (inS(t, 15)) {
      gOn = true; const tl = T0(15) + 0.8, tsq = T0(15) + D(15) * 0.62;
      if (t < tl) { const k = prog(t, T0(15), 0.8, ease.out); gus.position.copy(GP.clone().add(V3(lerp(8, 0, k), lerp(9, 0, k), lerp(-6, 0, k)))); gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, true); }
      else if (t < tsq) { gus.position.copy(GP); gus.rotation.set(0, Math.PI / 2, -Math.max(0, Math.sin(t * 16)) * 0.55); gus.userData.flap(t, false); }
      else { const k = prog(t, tsq, 0.9, ease.out); gus.position.copy(GP.clone().add(V3(0, Math.sin(k * Math.PI) * 0.7, lerp(0, 2.2, k)))); gus.rotation.set(0, Math.PI / 2, 0.5 * Math.sin(k * Math.PI)); gus.userData.flap(t, true); }
      drops.forEach((m, n) => { const u = (t - tsq + n * 0.04) / 0.7; m.visible = u > 0 && u < 1.6; if (!m.visible) return; const a = (n / 18 - 0.5) * 1.2; m.position.set(GP.x + Math.sin(a) * u * 1.2, GP.y + 0.1 + Math.sin(Math.min(1, u) * Math.PI * 0.8) * 1.8, GP.z - 0.9 + u * 2.4 * Math.cos(a)); });
    } else drops.forEach(m => (m.visible = false));
    if (t >= T0(20)) { gOn = true; const k = prog(t, T0(20), 1.1, ease.out); gus.position.copy(GT.clone().add(V3(lerp(-10, 0, k), lerp(8, 0, k), lerp(-8, 0, k)))); gus.rotation.set(0, Math.PI / 2 + 0.3 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98); }
    gus.visible = gOn;
    vis(coo, t, T0(15) + D(15) * 0.62 + 0.15, T0(16)); if (coo.visible) pop(coo, t, T0(15) + D(15) * 0.62 + 0.15);
    vis(next, t, T0(20) + 1.1, 1e9); if (next.visible) pop(next, t, T0(20) + 1.1);

    // titles
    vis(title, t, T0(19) + 0.5, T0(20) + 0.6); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20) + 0.6); if (sub.visible) pop(sub, t, T0(19) + 1.0);
  });

  // ---------------- screen-pinned overlays (sx, sy in -1..1 of the half-frame, frac = height fraction) ----------------
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const pins = [
    [plotQ, 0, 0.62, 0.08], [count681, 0, 0.66, 0.13], [stuckB, -0.55, 0.25, 0.08], [sadB, 0.15, 0.45, 0.08],
    [lbl48, 0, 0.6, 0.1], [noCol, 0, 0.42, 0.065], [sagLbl, 0, 0.62, 0.1], [lbl8, -0.45, 0.62, 0.08], [lbl10, 0.1, 0.42, 0.075],
    [seesawLbl, 0, 0.66, 0.09], [count168, 0, 0.66, 0.13], [refB, -0.6, 0.3, 0.1], [whatB, -0.25, 0.55, 0.08],
    [lblColors[0], -0.5, 0.68, 0.11], [lblColors[1], 0.4, 0.68, 0.11], [lblColors[2], -0.5, 0.42, 0.11], [lblColors[3], 0.4, 0.42, 0.11],
    [lblView, 0, 0.66, 0.07], [halfLbl, 0, 0.66, 0.09], [title, 0, 0.7, 0.09], [sub, 0, 0.55, 0.055],
  ];
  pins.forEach(([o]) => { o.material.depthTest = false; o.material.depthWrite = false; o.renderOrder = 999; });
  on(t => {
    dir.apply(t); camera.updateMatrixWorld();
    camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const tn = Math.tan(camera.fov * Math.PI / 360);
    pins.forEach(([o, sx, sy, frac]) => {
      if (!o.visible) return;
      const worldH = o.userData.baseScale ? o.userData.baseScale.y : o.scale.y, d = worldH / (frac * 2 * tn);
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, sx * d * tn).addScaledVector(_u, sy * d * tn);
    });
    // bubbles that follow Gus
    coo.position.copy(gus.position).add(V3(0, 1.6, -0.6)); next.position.copy(gus.position).add(V3(0, 1.9, 0));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const EP = escPts;
  dir.add({ t0: 0, from: { pos: [-330, 38, -150], look: [-40, 0, 0] }, to: { pos: [-118, 30, -78], look: [-40, 0, 0] }, ease: ease.linear, push: 0, drift: 0 })                 // S0 skim the rooftops to the empty plot
    .add({ t0: T0(1), orbit: { center: [-32, 0, 0], radius: 175, radius2: 140, height: 120, height2: 95, a0: -2.3, a1: -1.6, lookY: 0 }, push: 0 })                                    // S1 rivals fill the plot
    .add({ t0: T0(2), from: { pos: [-175, 36, -98], look: [-32, 14, 0] }, to: { pos: [-128, 30, -98], look: [-32, 12, 0] }, push: 0.05, drift: 0.25 })                              // S2-S3 naive block, x-ray
    .add({ t0: T0(4), from: { pos: [-90, 3.6, -9.5], look: [-60, 3.2, -12] }, to: { pos: [-40, 3.9, -9.5], look: [-10, 3.4, -6] }, ease: ease.linear, push: 0, drift: 0 })            // S4 inside the clutter
    .add({ t0: T0(5), orbit: { center: [-10, 12, 0], radius: 165, radius2: 120, height: 75, height2: 52, a0: 1.6, a1: 0.85, lookY: 6 }, push: 0 })                                  // S5-S6 inside out
    .add({ t0: T0(7), from: { pos: [-4, LV + 3, -48], look: [0, LV + 2.4, -10] }, to: { pos: [3, LV + 3.2, -76], look: [0, LV + 2.6, -20] }, ease: ease.linear, push: 0, drift: 0 }) // S7 one clear floor (pull back)
    .add({ t0: T0(8), from: { pos: [-118, 14, -44], look: [RX, 14, 0] }, to: { pos: [-106, 17, -20], look: [RX, 15, 4] }, push: 0.04, drift: 0.15 })                                  // S8 the beam sags
    .add({ t0: T0(9), from: { pos: [RX - 14, RY + 6, HX - 8], look: [RX, RY - 1, HX + 2] }, to: { pos: [RX - 10, RY + 3, HX + 13], look: [RX, RY - 1, HX + 1] }, push: 0.05, drift: 0.2 }) // S9-S10 gerberette close-up
    .add({ t0: T0(11), from: { pos: [-128, 15, 30], look: [RX, 12, 0] }, to: { pos: [-122, 18, -14], look: [RX, 12, 0] }, push: 0.06, drift: 0.1 })                                  // S11 seesaw
    .add({ t0: T0(12), orbit: { center: [0, 14, 0], radius: 150, radius2: 125, height: 60, height2: 45, a0: 2.5, a1: 1.7, lookY: 8 }, push: 0 })                                    // S12 frame builds, 168
    .add({ t0: T0(13), from: { pos: [47, 2.4, -50], look: [33, 20, -12] }, to: { pos: [46, 3.2, -22], look: [32, 22, 10] }, push: 0.04, drift: 0.12 })                                // S13 tangle of tubes
    .add({ t0: T0(14), from: { pos: [52, 15, -40], look: [32, 17, -10] }, to: { pos: [52, 21, 6], look: [32, 21, 30] }, ease: ease.linear, push: 0, drift: 0 })                       // S14 colour code
    .add({ t0: T0(15), from: { pos: [OX + 9, 3.5, GZ - 7.5], look: [OX + 1.4, 4.5, GZ] }, to: { pos: [OX + 9.5, 3.6, GZ + 6.5], look: [OX + 1.4, 4.6, GZ] }, push: 0.05, drift: 0.1 }) // S15 Gus
    .add({ t0: T0(16), from: { pos: [-52, 2, -80], look: [-34, 6, -60] }, to: { pos: [-56, 30, -45], look: [-34, 28, -20] }, ease: ease.linear, push: 0, drift: 0 });                // S16 fly up the facade
  dir.follow(T0(17), (t, u) => {                                                                                                                                                    // S17 ride the Chenille
    const d = 4 + u * escL * 0.55, p = alongPath(EP, d - 3), ahead = alongPath(EP, d + 9);
    return { pos: [p.x - 0.3, p.y + 2.6, p.z], look: [ahead.x - 4, ahead.y + 1.8, ahead.z] };
  });
  dir.add({ t0: T0(18), orbit: { center: [-34, 0, 0], radius: 150, radius2: 118, height: 85, height2: 62, a0: -1.0, a1: -1.75, lookY: 4 }, push: 0 })                           // S18 piazza
    .add({ t0: T0(19), from: { pos: [-92, 6, -56], look: [-30, 20, 0] }, to: { pos: [-48, 42, 56], look: [GT.x, GT.y, GT.z] }, ease: ease.inOut, push: 0, drift: 0 });              // S19-S20 golden reveal up to Gus

  dir.punch([T0(3), T0(5), T0(9), at(/^681|^six/i, T0(1)), at(/^48|^forty/i, T0(7)), at(/^ten$|^10$/i, T0(10)), at(/^168|^one/i, T0(12)), T0(15) + D(15) * 0.62, T0(16), T0(18) + 2.0, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(4) + 0.8, T0(4) + 1.8, T0(7) + 1.6, T0(8) + 1.0, T0(10) + 2.5, T0(11) + 3.0, T0(13) + 0.3, T0(13) + 1.1, ...colorT, T0(17) + 2.6, T0(18) + 2.0, T0(19) + 0.5, T0(20) + 1.1].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.5, type: 'thud' }, { t: T0(9) + 0.6, type: 'thud' }, { t: T0(12) + D(12) * 0.75, type: 'ding' }, { t: T0(6) + 1.5, type: 'ding' }, { t: T0(15) + D(15) * 0.62, type: 'pop' });

  // visibility checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; bld.traverse(o => o.isMesh && o !== glassMesh && o.material !== glassMat && o.material !== tubeMat && occ.push(o));
  [[[OX + 9, 3.5, GZ - 7.5], [OX + 1.4, 4.5, GZ], 'S15'], [[OX + 9.5, 3.6, GZ + 6.5], [OX + 1.4, 4.6, GZ], 'S15b'], [[52, 15, -40], [32, 17, -10], 'S14'], [[-118, 14, -44], [RX, 14, 0], 'S8']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b)) console.error('blocked shot', n); });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
