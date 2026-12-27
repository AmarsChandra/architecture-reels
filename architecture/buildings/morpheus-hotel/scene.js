// Morpheus Hotel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Frame: x = along the long facade, z = depth (front facade faces +z), y = up. Block centred on the origin.
import { withFollow, inst, BW, BD, FH, NF, TOP, ATR, CELL, PODF, ROOFF, VOIDS, voidD, whichVoid, voidPt, rimGeo,
  exoLattice, rodGeo, setRodInst, palms, neighbours, filler } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const Wd = words || [];
  const at = (re, after = 0, fb = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s ?? fb;

  // ---------------- world: Cotai ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [150, 70], P.concrete, [0, 0.02, 20]);                       // plaza
  const ROADS = { front: 64, back: -56, side: 104 };
  kit.plane(scene, [1600, 16], 0x8e8c88, [0, 0.04, ROADS.front]);
  kit.plane(scene, [1600, 16], 0x8e8c88, [0, 0.04, ROADS.back]);
  kit.plane(scene, [16, 1600], 0x8e8c88, [ROADS.side, 0.05, 0]);
  for (const z of [ROADS.front, ROADS.back]) for (let x = -780; x < 780; x += 9) kit.box(scene, [4, 0.05, 0.3], 0xffffff, [x, 0.05, z]);
  kit.box(scene, [1600, 0.4, 3], 0x8fbf6a, [0, 0, ROADS.front + 10]);           // median strip
  neighbours(scene, kit);
  filler(scene, kit, rng, { r0: 290, r1: 760, skip: (x, z) => Math.abs(z - ROADS.front) < 14 || Math.abs(z - ROADS.back) < 14 });
  const palmList = [], rp = rng(9);
  for (let x = -300; x <= 300; x += 13) palmList.push([x, ROADS.front + 10, 8 + rp() * 3, rp() * 6]);
  for (let x = -66; x <= 66; x += 12) { palmList.push([x, 46, 7 + rp() * 2, rp() * 6]); }
  for (const x of [-64, 64]) for (let z = -30; z <= 34; z += 11) palmList.push([x, z, 7 + rp() * 2.5, rp() * 6]);
  for (let x = -300; x <= 300; x += 15) palmList.push([x, ROADS.back - 10, 8 + rp() * 3, rp() * 6]);
  palms(scene, kit, palmList);

  // traffic
  const cars = [];
  for (const [road, lanes] of [['front', [ROADS.front - 4, ROADS.front + 4]], ['back', [ROADS.back - 4, ROADS.back + 4]], ['side', [ROADS.side - 4, ROADS.side + 4]]])
    lanes.forEach((l, li) => { for (let n = 0; n < 8; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3 + li) % 7]), road, l, d: li ? -1 : 1, x0: n * 61 + li * 29, v: 13 + (n % 3) * 2 }); });
  // plaza walkers
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: 24 + (n % 6) * 4, x0: n * 13.7, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) });

  // ---------------- S0: the abandoned foundations ----------------
  const padMat = mk(0xb9b4aa, { emissive: 0xff8a2b, emissiveIntensity: 0 });
  kit.box(scene, [BW + 4, 0.8, BD + 4], 0, [0, 0, 0], { material: padMat });
  const capList = [], rebar = [];
  for (let x = -40; x <= 40; x += 10) for (const z of [-12, 0, 12]) {
    capList.push({ p: [x, 1.5, z], s: [3.2, 1.4, 3.2] });
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) rebar.push([[x + dx, 2, z + dz], [x + dx * 1.3, 6 + ((x + z) % 3 + 3) % 3, z + dz * 1.3]]);
  }
  const caps = inst(scene, new THREE.BoxGeometry(1, 1, 1), mk(0xa8a39a), capList);
  const rebarM = new THREE.InstancedMesh(rodGeo(0.14), mk(0xa0522d), rebar.length); scene.add(rebarM); rebarM.castShadow = true;
  rebar.forEach(([a, b], i) => setRodInst(rebarM, i, new THREE.Vector3(...a), new THREE.Vector3(...b)));
  const ghostMat = new THREE.LineBasicMaterial({ color: 0xff6b3d, transparent: true, opacity: 0.8 });
  const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(BW - 8, 120, BD - 4)), ghostMat);
  ghost.position.set(0, 60, 0); scene.add(ghost);
  const ghostFloors = [];
  for (let y = 10; y < 120; y += 10) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(BW - 8, BD - 4)), ghostMat); l.rotation.x = -Math.PI / 2; l.position.y = y; scene.add(l); ghostFloors.push(l); }
  const crane = kit.crane(scene, [62, -30], 178, 58);
  const workers = kit.crowd(scene, 12, [-38, -10, 38, 12], 0.8, 21);

  // ---------------- the block: instanced floor cells ----------------
  const cells = [];
  for (let f = 0; f < NF; f++) for (let c = 0; c < BW / CELL; c++) {
    const x = -BW / 2 + CELL / 2 + c * CELL, yc = f * FH + FH / 2;
    const atr = Math.abs(x) < ATR && f >= PODF && f < ROOFF;
    let vk = -1, vd = 9;
    if (f >= PODF && f < ROOFF) for (let k = 0; k < VOIDS.length; k++) { const d = voidD(VOIDS[k], x, yc); if (d < 1 && d < vd) { vk = k; vd = d; } }
    cells.push({ x, f, atr, vk, vd, dir: (c + f) % 2 ? 1 : -1 });
  }
  const NC = cells.length;
  const slabMat = mk(0xeeebe4, { roughness: 0.7 });
  const glassMat = mk(0x86a9c2, { roughness: 0.35, metalness: 0.1, emissive: 0xffc173, emissiveIntensity: 0 });
  const slabGeo = new THREE.BoxGeometry(CELL, 0.9, BD); slabGeo.translate(0, 0.45, 0);
  const glassGeo = new THREE.BoxGeometry(CELL, FH - 0.9, BD - 0.5); glassGeo.translate(0, 0.9 + (FH - 0.9) / 2, 0);
  const slabI = new THREE.InstancedMesh(slabGeo, slabMat, NC), glassI = new THREE.InstancedMesh(glassGeo, glassMat, NC);
  for (const m of [slabI, glassI]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  glassI.castShadow = false; glassI.receiveShadow = false;
  const _o = new THREE.Object3D();
  const tAppear = f => T0(1) + 0.25 + f * 0.065;
  const tAtr = c => T0(5) + 0.7 + (c.f - PODF) * 0.045;
  const tCarve = c => T0(7) + 0.35 + c.vk * 1.45 + c.vd * 0.8;
  const xray = { k: 0 };
  function poseCells(t) {
    _o.rotation.set(0, 0, 0);
    for (let i = 0; i < NC; i++) {
      const c = cells[i]; let s = 1, y = c.f * FH, z = 0, x = c.x;
      const ta = tAppear(c.f);
      if (t < ta) s = 0; else y += 9 * (1 - prog(t, ta, 0.3, ease.out));
      if (c.atr) { const k = prog(t, tAtr(c), 0.6, ease.in); z += c.dir * k * 40; s *= 1 - k; }
      if (c.vk >= 0) { const k = prog(t, tCarve(c), 0.55, ease.in); z += c.dir * k * 34; y += k * 4; s *= 1 - k; }
      _o.position.set(x, y, z); const ss = s > 0.002 ? s : 1e-4; _o.scale.set(ss, ss, ss); _o.updateMatrix();
      slabI.setMatrixAt(i, _o.matrix); glassI.setMatrixAt(i, _o.matrix);
    }
    slabI.instanceMatrix.needsUpdate = glassI.instanceMatrix.needsUpdate = true;
  }
  const setXray = k => {
    for (const m of [slabMat, glassMat]) { m.transparent = k > 0; m.opacity = 1 - 0.82 * k; m.depthWrite = k < 0.5; }
    slabI.castShadow = k < 0.5;
  };

  // atrium glass skin (front + back), cut where the voids go
  const skin = [];
  for (let f = PODF; f < ROOFF; f++) for (let x = -ATR + CELL / 2; x < ATR; x += CELL) for (const z of [BD / 2 - 0.4, -BD / 2 + 0.4]) {
    const vk = whichVoid(x, f * FH + FH / 2); skin.push({ x, f, z, vk, vd: vk >= 0 ? voidD(VOIDS[vk], x, f * FH + FH / 2) : 0 });
  }
  const skinMat = mk(0x9fd3ec, { transparent: true, opacity: 0.32, roughness: 0.1 }); skinMat.depthWrite = false;
  const skinI = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL - 0.15, FH - 0.15, 0.15), skinMat, skin.length); skinI.frustumCulled = false; scene.add(skinI);
  function poseSkin(t) {
    _o.rotation.set(0, 0, 0);
    skin.forEach((p, i) => {
      let s = prog(t, T0(5) + 1.4 + (p.f - PODF) * 0.04, 0.3, ease.out);
      if (p.vk >= 0) s *= 1 - prog(t, T0(7) + 0.35 + p.vk * 1.45 + p.vd * 0.8, 0.3);
      _o.position.set(p.x, p.f * FH + FH / 2, p.z); const ss = s > 0.002 ? s : 1e-4; _o.scale.set(ss, ss, ss); _o.updateMatrix(); skinI.setMatrixAt(i, _o.matrix);
    });
    skinI.instanceMatrix.needsUpdate = true;
  }

  // void rims (smooth white liners) — pop in after each void is carved
  const rimMat = mk(0xf4f2ed, { roughness: 0.45, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const rims = VOIDS.map(v => { const m = new THREE.Mesh(rimGeo(v, -2.4, 1.0, BD + 0.8), rimMat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const tRim = k => T0(7) + 0.35 + k * 1.45 + 0.75;

  // ---------------- interior: dark rooms (S3), columns (S9/S12) ----------------
  const inside = new THREE.Group(); scene.add(inside);
  for (let f = 9; f <= 18; f += 3) for (let x = -36; x <= 36; x += 12) {
    kit.box(inside, [10, FH - 1, 9], 0x2a2e36, [x, f * FH + 0.9, 0]);
    kit.person(inside, [x + 1.5, f * FH + 0.9, 5], 1.1);
  }
  const sadB = [kit.bubble(scene, 'Window?', [-22, 12 * FH + 3.5, 6], 3.6), kit.bubble(scene, 'Is it night?', [16, 15 * FH + 3.5, 6], 3.6)];
  sadB.forEach(b => (b.material.depthTest = false));

  const colSegs = [];
  for (const x of [-38, -26, -14, 14, 26, 38]) for (const z of [-8, 8]) for (let f = 0; f < NF; f++) {
    const vk = f >= PODF && f < ROOFF ? whichVoid(x, f * FH + FH / 2) : -1;
    colSegs.push({ x, z, f, cut: vk >= 0 });
  }
  colSegs.forEach(s => { s.above = s.cut ? false : colSegs.some(o => o.cut && o.x === s.x && o.z === s.z && o.f < s.f); });
  const colMat = mk(0xffffff, { emissive: 0xff3b2e, emissiveIntensity: 0 });
  const colI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 0.9, FH, 8), colMat, colSegs.length); colI.frustumCulled = false; scene.add(colI);
  const cRed = new THREE.Color(0xff3b2e), cGrey = new THREE.Color(0x9aa3ad), cWarn = new THREE.Color(0xffa24a);
  colSegs.forEach((s, i) => colI.setColorAt(i, s.cut ? cRed : s.above ? cWarn : cGrey));
  function poseCols(t) {
    const on9 = t >= T0(9) && t < T0(10), on12 = t >= T0(12) && t < T0(13);
    colI.visible = on9 || on12;
    if (!colI.visible) return;
    _o.rotation.set(0, 0, 0);
    colSegs.forEach((s, i) => {
      let x = s.x, y = s.f * FH + FH / 2, sc = 1;
      if (on9) {
        const tf = T0(9) + 1.1;
        if (s.cut) { const k = prog(t, tf, 0.9, ease.in); y -= k * 30; sc = 1 - k * 0.7; x += Math.sin(s.f * 3.1) * k * 6; }
        if (s.above && t > tf) x += Math.sin(t * 50 + s.f) * 0.35;
      } else {
        if (s.cut) sc = 0;
        else sc = 1 - prog(t, T0(12) + 0.6 + (NF - s.f) * 0.04 + (s.x + 40) * 0.006, 0.4);
      }
      _o.position.set(x, y, s.z); const ss = sc > 0.002 ? sc : 1e-4; _o.scale.set(ss, ss, ss); _o.updateMatrix(); colI.setMatrixAt(i, _o.matrix);
    });
    colI.instanceMatrix.needsUpdate = true;
  }
  const warns = [[-26, 70], [14, 110], [-14, 146]].map(([x, y]) => { const l = kit.label(scene, '!', [x, y, 10], 8, { color: '#ff4a2e', stroke: '#ffffff', depthTest: false }); l.visible = false; return l; });

  // ---------------- atrium: people, glass lifts ----------------
  const atrPeople = [];
  for (let n = 0; n < 8; n++) atrPeople.push(kit.person(scene, [-3.5 + (n % 4) * 2.3, PODF * FH, -6 + Math.floor(n / 4) * 8 + (n % 2)], 1));
  const viewB = kit.bubble(scene, 'View?', [-1, PODF * FH + 2.6, 2], 2.2); viewB.material.depthTest = false;
  const liftGlass = mk(0xbfeaff, { transparent: true, opacity: 0.35, roughness: 0.05 }); liftGlass.depthWrite = false;
  const liftFrame = mk(0xf2efe8, { roughness: 0.4, emissive: 0xffe2a8, emissiveIntensity: 0 });
  const lifts = [], rails = [];
  for (const sx of [-1, 1]) for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    const x = sx * (ATR - 1.5), z = -12.5 + n * 5;
    kit.box(g, [2.6, 3.2, 2.6], 0, [0, 0, 0], { material: liftGlass });
    kit.box(g, [2.8, 0.3, 2.8], 0, [0, -0.15, 0], { material: liftFrame });
    kit.box(g, [2.8, 0.3, 2.8], 0, [0, 3.2, 0], { material: liftFrame });
    const ppl = [kit.person(g, [-0.5, 0.15, 0.4], 0.95), kit.person(g, [0.5, 0.15, -0.4], 0.95)];
    g.position.set(x, 20, z);
    lifts.push({ g, x, z, ph: n * 1.3 + (sx > 0 ? 0.6 : 2.2), ppl });
    for (const dz of [-1.35, 1.35]) rails.push(kit.rod(scene, [sx * (ATR - 0.3), PODF * FH, z + dz], [sx * (ATR - 0.3), ROOFF * FH, z + dz], 0.12, 0xd8d4cc));
  }
  const GL = lifts[6 + 3];     // Gus's rival lift (right side, z = 2.5)
  const tourists = [kit.person(GL.g, [0, 0.15, 0.6], 0.95)];

  // ---------------- bridges in the voids (S8) ----------------
  const bridges = VOIDS.map((v, k) => {
    const y = v.y - v.ry * 0.42;
    let x0 = v.x, x1 = v.x; while (voidD(v, x0 - 0.5, y) < 0.97) x0 -= 0.5; while (voidD(v, x1 + 0.5, y) < 0.97) x1 += 0.5;
    const g = new THREE.Group(); g.position.set(x0, y, 0); scene.add(g);
    const len = x1 - x0;
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [len, 1.0, 14], 0xf4f2ed, [len / 2, -1.0, 0]);
    kit.box(body, [len, 1.2, 0.15], 0, [len / 2, 0, 7], { material: liftGlass });
    kit.box(body, [len, 1.2, 0.15], 0, [len / 2, 0, -7], { material: liftGlass });
    const props = [];
    for (let xx = 4; xx < len - 3; xx += 5) {
      const tg = new THREE.Group(); tg.position.set(xx, 0, (xx / 5) % 2 ? 2.5 : -2.5); g.add(tg);
      kit.box(tg, [1.6, 0.9, 1.6], 0xffffff, [0, 0, 0]);
      kit.box(tg, [0.4, 0.4, 0.4], [0xff6b3d, 0x6cc3a0, 0xf2c14e][k], [0, 0.9, 0]);
      kit.person(tg, [-1.4, 0, 0], 0.95); kit.person(tg, [1.4, 0, 0.2], 0.95);
      props.push(tg);
    }
    return { g, body, props, len, y, x0 };
  });

  // ---------------- exoskeleton ----------------
  const LAT = exoLattice();
  const exoMat = mk(0xf3f0ea, { roughness: 0.45, emissive: 0x7fd3ff, emissiveIntensity: 0 });
  const mem = LAT.members.filter(m => !m.face.endsWith('rim')), rimMem = LAT.members.filter(m => m.face.endsWith('rim'));
  const exoI = new THREE.InstancedMesh(rodGeo(0.6), exoMat, mem.length); exoI.castShadow = true; exoI.receiveShadow = true; exoI.frustumCulled = false; scene.add(exoI);
  const exoRimI = new THREE.InstancedMesh(rodGeo(0.7), exoMat, rimMem.length); exoRimI.castShadow = true; exoRimI.frustumCulled = false; scene.add(exoRimI);
  rimMem.forEach((m, i) => setRodInst(exoRimI, i, m.a, m.b, 1));
  const tMem = m => T0(11) + 0.2 + (Math.min(m.a.y, m.b.y) / TOP) * D(11) * 0.72 + (m.face === 'back' ? 0.15 : 0);
  let exoState = -1;
  function poseExo(t) {
    const st = t < T0(11) ? 0 : t > T1(11) + 0.6 ? 2 : 1;
    if (st === exoState && st !== 1) return; exoState = st;
    mem.forEach((m, i) => setRodInst(exoI, i, m.a, m.b, st === 0 ? 0 : st === 2 ? 1 : prog(t, tMem(m), 0.5, ease.out)));
    exoI.instanceMatrix.needsUpdate = true;
  }
  const V1 = VOIDS[1];
  const nodes = LAT.nodes.slice().sort((a, b) => Math.hypot(a.x - V1.x, a.y - V1.y) * (a.z > 0 ? 1 : 3) - Math.hypot(b.x - V1.x, b.y - V1.y) * (b.z > 0 ? 1 : 3));
  const nodeMat = mk(0xffffff, { roughness: 0.4, emissive: 0xff7a2e, emissiveIntensity: 0 });
  const nodeI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.25, 0), nodeMat, nodes.length); nodeI.frustumCulled = false; nodeI.castShadow = true; scene.add(nodeI);
  const tNode = n => T0(14) + 0.15 + Math.pow(n / nodes.length, 0.8) * D(14) * 0.95;
  let nodeState = -1;
  function poseNodes(t) {
    const st = t < T0(14) ? 0 : t > T1(14) + 0.6 ? 2 : 1;
    if (st === nodeState && st !== 1) return; nodeState = st;
    nodes.forEach((p, n) => {
      const k = st === 0 ? 0 : st === 2 ? 1 : prog(t, tNode(n), 0.35, ease.back);
      _o.position.copy(p); const ss = k > 0.002 ? k : 1e-4; _o.scale.set(ss, ss, ss); _o.rotation.set(n, n * 0.7, 0); _o.updateMatrix(); nodeI.setMatrixAt(n, _o.matrix);
    });
    nodeI.instanceMatrix.needsUpdate = true; _o.rotation.set(0, 0, 0);
  }

  // ---------------- rooftop pool ----------------
  const roof = new THREE.Group(); roof.position.y = TOP; scene.add(roof);
  kit.box(roof, [BW, 0.4, BD], 0xd9d4cb, [0, 0, 0]);
  kit.box(roof, [BW + 2, 1.2, 0.4], 0xf2efe8, [0, 0, BD / 2 + 0.6]); kit.box(roof, [BW + 2, 1.2, 0.4], 0xf2efe8, [0, 0, -BD / 2 - 0.6]);
  kit.box(roof, [36, 0.4, 13], 0x9fb3c2, [0, 0.2, 0]);
  for (const z of [-6.2, 6.2]) kit.box(roof, [36, 2.0, 0.6], 0xf4f2ed, [0, 0.2, z]);
  for (const x of [-17.7, 17.7]) kit.box(roof, [0.6, 2.0, 13], 0xf4f2ed, [x, 0.2, 0]);
  const waterMat = mk(0x38c8e6, { roughness: 0.12, metalness: 0.1, emissive: 0x0a6f8a, emissiveIntensity: 0.35 });
  const wgeo = new THREE.BoxGeometry(34.8, 1.5, 11.8); wgeo.translate(0, 0.75, 0);
  const water = new THREE.Mesh(wgeo, waterMat); water.position.y = 0.6; water.receiveShadow = true; roof.add(water);
  const swimmers = [];
  for (let n = 0; n < 6; n++) { const p = kit.person(roof, [0, 0, 0], 1); swimmers.push({ p, x0: -14 + n * 5.6, z: (n % 2 ? 2.5 : -2.5), v: n % 2 ? 1 : -1 }); }
  const loungers = [];
  for (let x = -26; x <= 26; x += 6.5) for (const z of [-11, 11]) {
    if (Math.abs(x) < 20 && Math.abs(z) < 9) continue;
    const g = new THREE.Group(); g.position.set(x, 0.2, z); roof.add(g);
    kit.box(g, [1.0, 0.4, 2.2], 0xffffff, [0, 0, 0]); kit.box(g, [1.0, 0.8, 0.3], 0xffffff, [0, 0.3, z > 0 ? 1 : -1]);
    const u = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.7, 8), kit.mat([0xff6b3d, 0xf2c14e, 0x4f8fd6][Math.abs(x) % 3])); u.position.set(1.4, 2.6, 0); g.add(u);
    kit.box(g, [0.1, 2.4, 0.1], 0xffffff, [1.4, 0, 0]);
    loungers.push(g);
  }
  const sunbathers = loungers.filter((_, n) => n % 2 === 0).map(g => { const p = kit.person(g, [0, 0.4, 0], 0.9); p.rotation.x = -Math.PI / 2; p.position.z = 0.6; return p; });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const GUSR = [17.7, TOP + 2.2, 3];
  const oof = kit.bubble(scene, 'Oof!', [0, 0, 0], 1.6); oof.material.depthTest = false;
  const bye = kit.bubble(scene, 'Bye, Gus!', [0, 0, 0], 1.6); bye.material.depthTest = false;
  const nextB = kit.bubble(scene, 'Next?', [GUSR[0] + 0.5, GUSR[1] + 2.4, GUSR[2]], 1.5); nextB.material.depthTest = false;

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}) => { const s = kit.label(scene, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const lblAb = lab('ABANDONED FOUNDATIONS', [0, 9, 4], 2.0);
  const dim160 = kit.rod(scene, [54, 0, 18], [54, TOP, 18], 0.6, 0xffffff); dim160.visible = false;
  const lbl160 = lab('160 m', [62, 92, 18], 13);
  const lblAtr = lab('ATRIUM', [0, 104, 22], 9);
  const lbl3 = lab('3 VOIDS', [0, 176, 20], 14);
  const lblRest = lab('RESTAURANTS + BARS', [VOIDS[0].x, VOIDS[0].y + 6, 10], 3.4);
  const lblExo = lab('EXOSKELETON', [0, 182, 22], 14);
  const lbl28 = lab('28,000 t', [0, 100, 24], 15, { color: '#ffd84a' });
  const lblNoCol = lab('0 COLUMNS INSIDE', [0, 78, 24], 8);
  const lblNodes = lab('1,200 NODES', [0, 0, 0], 3.6, { color: '#ffd84a' });
  const lbl12 = lab('12 GLASS LIFTS', [0, 0, 0], 3.2);
  const lblPool = lab('ROOFTOP POOL', [0, TOP + 9, 0], 5);
  const lbl770 = lab('770 ROOMS', [0, 0, 0], 3.8);
  const lbl2018 = lab('2018', [0, 0, 0], 4.6, { color: '#ffd84a' });
  const lblOld = lab('OLD FOUNDATIONS', [0, 9, 26], 5.5, { color: '#ffd9b0' });
  const title = lab('MORPHEUS', [0, 0, 0], 5.2);
  const sub = lab('Macau · 2018', [0, 0, 0], 2.3);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const t160 = at(/^160/, T0(1), T0(1) + 3), t28 = at(/^28/, T0(12), T0(12) + 1.2), t1200 = at(/^1200/, T0(14), T0(14) + 2.5);
  const t12 = at(/^12/, T0(15), T0(15) + 0.5), t770 = at(/^770/, T0(18), T0(18) + 2), t2018 = at(/^2018/, T0(18), T0(18) + 1);
  const tSmack = at(/^smack/i, T0(16), T0(16) + 2.2), tLose = at(/^loses/i, T0(16), T0(16) + 3.4);
  const liftIdle = (L, t) => 22 + 108 * (0.5 - 0.5 * Math.cos(t * 0.32 + L.ph));
  const gusY = t => 18.5 + (t - T0(16)) * 2.6 - (t > tSmack ? 2.5 * prog(t, tSmack, 0.5, ease.out) : 0);
  const glY = t => 17 + (t - T0(16)) * 2.3 + 95 * prog(t, tLose - 0.2, 2.0, ease.in);

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(19) - 0.2, 1.5);
    setGolden(gold);
    hemi.intensity = 1.5 - 0.5 * gold - 0.35 * gold;
    glassMat.emissiveIntensity = 0.75 * gold; rimMat.emissiveIntensity = 0.35 * gold; liftFrame.emissiveIntensity = 0.8 * gold;

    // ambient traffic + people
    cars.forEach(c => {
      const s = -420 + (((c.x0 + c.v * t * c.d) % 840) + 840) % 840;
      if (c.road === 'side') { c.g.position.set(c.l, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { c.g.position.set(s, 0, c.l); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
    });
    walkers.forEach(w => { const x = -70 + (((w.x0 + w.v * t) % 140) + 140) % 140; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });

    // S0: foundations, ghost tower, crane
    const fOn = t < T0(1) + 0.6;
    rebarM.visible = fOn; caps.visible = fOn;
    const gk = t < T0(1) ? 0.55 + 0.35 * Math.sin(t * 9) : 0;
    ghostMat.opacity = gk; ghost.visible = ghostFloors[0].visible = gk > 0;
    ghostFloors.forEach((l, n) => { l.visible = gk > 0; l.position.y = 10 + n * 10 - prog(t, 2.6, 2.2, ease.in) * (10 + n * 10); });
    ghost.scale.y = Math.max(0.01, 1 - prog(t, 2.6, 2.2, ease.in)); ghost.position.y = 60 * ghost.scale.y;
    crane.group.visible = t < T0(4);
    if (crane.group.visible) { const a = t * 0.55; crane.aim(62 + Math.cos(a) * 45, 30 + Math.sin(t * 1.3) * 8, -30 + Math.sin(a) * 45); }
    workers.forEach((p, n) => { p.visible = t < T0(1) + 0.3; p.position.x = -38 + ((n * 7 + t * (1.5 + (n % 3) * 0.4)) % 76); });
    show(lblAb, t, 1.0, T0(1));

    // block
    poseCells(t); poseSkin(t);
    rims.forEach((m, k) => { const s = prog(t, tRim(k), 0.5, ease.back); m.visible = s > 0.01; m.scale.set(1, 1, Math.max(0.01, s)); });
    const xr = Math.max(
      t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.4) : 0,
      t >= T0(9) && t < T0(10) ? prog(t, T0(9), 0.4) : 0,
      t >= T0(12) && t < T0(13) ? prog(t, T0(12), 0.4) * (1 - prog(t, T1(12) - 0.4, 0.4)) : 0);
    setXray(xr);
    inside.visible = t >= T0(3) && t < T0(4) && xr > 0.3;
    sadB.forEach((b, n) => show(b, t, T0(3) + 0.8 + n * 1.0, T0(4)));
    dim160.visible = t >= T0(1) && t < T0(2); if (dim160.visible) kit.growRod(dim160, prog(t, T0(1) + 0.25, 40 * 0.065, ease.linear));
    show(lbl160, t, t160, T0(2));
    show(lblAtr, t, T0(5) + 2.4, T0(6));
    show(lbl3, t, tRim(2) + 0.2, T0(8));

    // atrium people + lifts
    atrPeople.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(7); p.rotation.y = t * 0.6 + n; });
    show(viewB, t, T0(6) + 0.6, T0(7));
    lifts.forEach((L, n) => {
      L.g.visible = t >= T0(5) + 1.6;
      rails[2 * n].visible = rails[2 * n + 1].visible = L.g.visible;
      let y = liftIdle(L, t);
      if (t >= T0(15) && t < T0(16)) y = 22 + (((t - T0(15)) * 15 + ((n * 5) % 12) * 4.4) % 54);
      if (L === GL && t >= T0(16) && t < T0(17)) y = glY(t);
      L.g.position.y = y;
    });
    tourists[0].visible = t >= T0(16) && t < T0(17);

    // bridges
    bridges.forEach((b, k) => {
      const tb = T0(8) + 0.15 + k * 0.35, s = prog(t, tb, 0.8, ease.out);
      b.g.visible = t >= tb; b.body.scale.x = Math.max(0.01, s);
      b.props.forEach((p, n) => { const tp = tb + 0.8 + n * 0.12; p.visible = t >= tp; if (p.visible) kit.popScale(p, prog(t, tp, 0.35, ease.back)); });
    });
    show(lblRest, t, T0(8) + 1.6, T0(9));

    // columns + warnings
    poseCols(t);
    colMat.emissiveIntensity = t < T0(10) ? 0.4 + 0.5 * Math.max(0, Math.sin(t * 12)) : 0.2;
    warns.forEach((w, n) => show(w, t, T0(9) + 1.3 + n * 0.3, T0(10)));

    // exoskeleton + nodes
    poseExo(t);
    exoRimI.visible = t >= T0(11) + 0.4;
    exoMat.emissiveIntensity = t >= T0(12) && t < T0(13) ? 0.35 * prog(t, T0(12), 0.5) : 0;
    show(lblExo, t, T0(11) + 1.2, T0(12));
    show(lbl28, t, t28, T0(13));
    show(lblNoCol, t, Math.max(t28 + 1.6, T0(12) + 2.6), T0(13));
    poseNodes(t);
    nodeI.visible = t >= T0(14);
    nodeMat.emissiveIntensity = t < T1(14) + 0.3 ? 0.8 : 0;
    show(lblNodes, t, t1200, T0(15));

    show(lbl12, t, t12, T0(16));

    // pool
    water.scale.y = Math.max(0.01, prog(t, T0(17) + 0.3, 1.6, ease.out));
    swimmers.forEach(s => { s.p.visible = t >= T0(17) + 1.4; s.p.position.set(s.x0 + Math.sin(t * 0.8 + s.x0) * 2.5 * s.v, 0.75 + Math.sin(t * 3 + s.x0) * 0.12, s.z); });
    show(lblPool, t, T0(17) + 1.2, T0(18));

    // S18 labels + foundation callback
    show(lbl770, t, t770, T0(19)); show(lbl2018, t, t2018, T0(19));
    show(lblOld, t, T0(18) + 3.9, T0(19));
    padMat.emissiveIntensity = t >= T0(18) + 3.7 && t < T0(19) ? 0.6 * Math.max(0, Math.sin((t - T0(18) - 3.7) * 6)) + 0.3 : 0;

    // titles
    show(title, t, T0(19) + 0.5, T0(20) + 0.6); show(sub, t, T0(19) + 1.0, T0(20) + 0.6);

    // Gus: races a lift (S16), sits by the pool (S20)
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true;
      const y = gusY(t), bonk = prog(t, tSmack - 0.25, 0.25, ease.in), back = prog(t, tSmack, 0.6, ease.out);
      const x = 1.2 + 1.7 * bonk - 1.8 * back;
      gus.position.set(x, y, GL.z + 1.6);
      gus.rotation.set(0, t < tSmack - 0.25 ? -0.6 : lerp(-0.2, 0.3, back), t > tSmack ? Math.sin((t - tSmack) * 14) * 0.6 * (1 - prog(t, tSmack + 0.4, 0.8)) : 0.25);
      gus.userData.flap(t, true);
    } else if (t >= T0(20) - 0.2) {
      gOn = true; const k = prog(t, T0(20) - 0.2, 1.1, ease.out);
      gus.position.set(GUSR[0] + lerp(-14, 0, k), GUSR[1] + lerp(12, 0, k), GUSR[2] + lerp(10, 0, k)); gus.rotation.set(0, -2.2 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    oof.position.set(gus.position.x - 1.2, gus.position.y + 1.8, gus.position.z); show(oof, t, tSmack, T0(17));
    bye.position.set(GL.x - 0.5, GL.g.position.y + 3.8, GL.z + 1); show(bye, t, tLose, T0(17));
    show(nextB, t, T0(20) + 0.9, 1e9);

    // screen-pinned labels: put the camera where it will be this frame, then place them in front of it
    dir.apply(t);
    hud(lblAb, 0, 8.2); hud(lblNodes, 0, 8.5); hud(lbl12, 0, 8.5); hud(lbl770, 0, 9); hud(lbl2018, 0, 4.6);
    hud(title, 0, 8.6); hud(sub, 0, 4.6);
  });
  const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3();
  function hud(o, dx, dy, dist = 30) {
    camera.getWorldDirection(_f); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); _r.set(1, 0, 0).applyQuaternion(camera.quaternion);
    o.position.copy(camera.position).addScaledVector(_f, dist).addScaledVector(_u, dy).addScaledVector(_r, dx);
  }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const vp = (v, a, off, z) => { const [x, y] = voidPt(v, a, off); return [x, y, z]; };
  const orbitPos = (c, r, h, a) => [c[0] + Math.sin(a) * r, c[1] + h, c[2] + Math.cos(a) * r];
  const topNow = t => { let n = 0; for (let f = 0; f < NF; f++) if (t >= tAppear(f)) n = f + 1; return n * FH; };
  // S0 hook: low fast slide across the rebar stubs, cranes and traffic behind
  dir.add({ t0: 0, from: { pos: [-62, 3.5, 27], look: [-30, 3, 0] }, to: { pos: [30, 7, 31], look: [8, 5, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
    // S1 rise with the extrusion
    .follow(T0(1), (t, u) => { const h = topNow(t); return { pos: [-96 + 26 * u, 14 + h * 0.8, 122 - 12 * u], look: [0, 6 + h * 0.6, 0] }; })
    // S2 whip down the face
    .add({ t0: T0(2), from: { pos: [26, 150, 44], look: [4, 138, 16] }, to: { pos: [8, 24, 36], look: [0, 18, 16] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S3 x-ray dark rooms
    .add({ t0: T0(3), from: { pos: [34, 64, 60], look: [0, 54, 0] }, to: { pos: [6, 56, 38], look: [-4, 54, 0] } })
    // S4-S5 whip round the corner, pull back to watch the split
    .follow(T0(4), t => {
      const a = 1.3 - 1.4 * ease.out(clamp((t - T0(4)) / (D(4) + 1.4))) - 0.12 * clamp((t - T0(5)) / D(5));
      const k = ease.smooth(clamp((t - T0(4)) / (D(4) + 2.4)));
      return { pos: orbitPos([0, 0, 0], lerp(64, 172, k), lerp(34, 84, k), a), look: [0, lerp(36, 82, k), 0] };
    })
    // S6 up the sealed atrium canyon
    .add({ t0: T0(6), from: { pos: [0, 21, 9.5], look: [0, 27, -14] }, to: { pos: [0, 112, 6], look: [0, 150, -10] }, ease: ease.linear, push: 0, drift: 0 })
    // S7 carve the voids
    .add({ t0: T0(7), from: { pos: [-72, 52, 152], look: [0, 86, 0] }, to: { pos: [46, 96, 142], look: [0, 88, 0] }, push: 0.08 })
    // S8 bridges
    .add({ t0: T0(8), from: { pos: [-42, 56, 62], look: [-10, 44, 0] }, to: { pos: [4, 50, 46], look: [-6, 44, 0] }, push: 0.05 })
    // S9 columns snap
    .add({ t0: T0(9), from: { pos: [72, 62, 98], look: [0, 72, 0] }, to: { pos: [36, 84, 64], look: [0, 86, 0] } })
    // S10-S11 whip out of the void, then watch the exoskeleton climb
    .follow(T0(10), t => {
      const o0 = orbitPos([0, 0, 0], 150, 48, 0.55), w = ease.out(clamp((t - T0(10)) / (D(10) + 0.5)));
      if (t < T0(11) + 0.4) return { pos: [lerp(V1.x, o0[0], w), lerp(V1.y, o0[1], w), lerp(4, o0[2], w)], look: [lerp(V1.x + 10, 0, w), lerp(V1.y, 58, w), lerp(-20, 0, w)] };
      const k = clamp((t - T0(11) - 0.4) / (T1(11) - T0(11) + 0.4));
      return { pos: orbitPos([0, 0, 0], lerp(150, 140, k), lerp(48, 70, k), lerp(0.55, -0.25, k)), look: [0, lerp(58, 88, k), 0] };
    })
    // S12 x-ray: the columns disappear
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 140, radius2: 112, height: 62, height2: 84, a0: -0.95, a1: -0.3, lookY: 82 }, push: 0 })
    // S13-S14 skim the rim of the middle void while the nodes pop
    .follow(T0(13), t => {
      const a = 3.5 - 1.5 * ease.out(clamp((t - T0(13)) / 1.3)) - 1.7 * clamp((t - T0(14)) / (T0(15) - T0(14)));
      const r = lerp(9, 16, clamp((t - T0(14)) / (T0(15) - T0(14))));
      return { pos: vp(V1, a, r, 40 + r), look: vp(V1, a - 0.7, -4, 14) };
    })
    // S15 lifts racing
    .follow(T0(15), (t, u) => ({ pos: [lerp(-12, 3, u), lerp(45, 51, u), lerp(36, 29, u)], look: [lerp(-2, 1, u), lerp(48, 51, u), 0] }))
    // S16 Gus vs the lift
    .follow(T0(16), t => {
      const gy = gusY(t), m = prog(t, tLose, 1.2);
      return { pos: [-2.2 - 1.2 * m, gy + 1.2 + 0.5 * m, 10.8 + 1.5 * m], look: [3.0, gy + 0.8 + 2 * m, GL.z + 0.5] };
    })
    // S17 rooftop pool
    .add({ t0: T0(17), orbit: { center: [0, TOP, 0], radius: 48, radius2: 30, height: 20, height2: 9, a0: 0.95, a1: -0.45, lookY: 1 }, push: 0 })
    // S18 slide down the tower to the old foundations
    .add({ t0: T0(18), from: { pos: [36, 162, 66], look: [0, 150, 0] }, to: { pos: [62, 14, 118], look: [0, 34, 0] } })
    // S19-S20 golden hour hero orbit spiralling in on Gus by the pool
    .follow(T0(19), (t, u) => {
      const u1 = (T0(20) - T0(19)) / (timing.duration - T0(19));
      const k = u < u1 ? 0.12 * u / u1 : 0.12 + 0.88 * ease.inOut((u - u1) / (1 - u1));
      const c = [lerp(0, GUSR[0], k), lerp(84, GUSR[1], k), lerp(0, GUSR[2], k)];
      const r = lerp(230, 10, k), h = lerp(18, 3.5, k), a = lerp(-0.75, 0.7, u);
      return { pos: orbitPos(c, r, h, a), look: [c[0], c[1] + lerp(0, 1, k), c[2]] };
    });

  // visibility check of the close shots against the finished building (raycast with kit.isClear)
  updaters.forEach(f => f(timing.duration - 0.01));
  scene.updateMatrixWorld(true);
  for (const m of [slabI, glassI, exoI, exoRimI, nodeI]) { m.computeBoundingSphere(); m.computeBoundingBox?.(); }
  const occ = [slabI, glassI, exoI, ...rims];
  const checks = [
    ['S8 bridge', [4, 50, 46], [-6, 44, 0]],
    ['S13 rim', vp(V1, 3.5, 9, 49), vp(V1, 2.8, -4, 14)],
    ['S14 rim', vp(V1, 0.3, 16, 56), vp(V1, -0.4, -4, 14)],
    ['S17 pool', orbitPos([0, TOP, 0], 30, 9, -0.45), [0, TOP + 1, 0]],
    ['S20 gus', orbitPos(GUSR, 10, 3.5, 0.7), GUSR],
  ];
  for (const [name, a, b] of checks) if (!kit.isClear(occ, a, b, 1.5)) console.error(`morpheus: view blocked for ${name}`);

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(10), T0(13), t160, t28, t1200, t12, tSmack, t770, t2018, T0(19) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, t160, T0(5) + 2.4, tRim(0), tRim(1), tRim(2), T0(8) + 1.6, T0(11) + 1.2, t28, t1200, t12, T0(17) + 1.2, t770, t2018, T0(19) + 0.5, T0(20) + 0.9]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 1.1, type: 'thud' }, { t: tSmack, type: 'thud' }, { t: T0(12) + 0.6, type: 'ding' }, { t: T1(14), type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  console.error(`morpheus: ${NC} cells, ${mem.length}+${rimMem.length} exo rods, ${nodes.length} nodes, ${colSegs.length} column segs`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
