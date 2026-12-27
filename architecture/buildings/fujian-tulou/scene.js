// Fujian tulou — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { R0, R1, I0, I1, WH, NC, CH, ST, GATE_H, GATE_HALF, WEDGE, Ro, Ri, G, terrain, Inst, lathe, arcs, stdMat, squareTulou, hud, makeDirector } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w.toLowerCase())) || {}).s;
  const updaters = [], sfx = [], on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pol = (r, a, y = 0) => [r * Math.sin(a), y, r * Math.cos(a)];
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const occ = [];                          // occluders for isClear checks
  const addOcc = o => o.traverse(x => x.isMesh && occ.push(x));

  // ---------------- world ----------------
  const ground = terrain(scene, 1700, 210); occ.push(ground);
  const patch = terrain(scene, 0, 2.5, [150, 420, 140, 262], 0.45);
  const rT = rng(9), trees = [];
  for (let n = 0; n < 190; n++) {
    const a = rT() * Math.PI * 2, d = 130 + rT() * 170, x = Math.cos(a) * d * (Math.cos(a) > 0 ? 2.1 : 1), z = Math.sin(a) * d;
    if (Math.abs(x) > 800 || Math.abs(z) > 800) continue;
    if (x > 140 && z > 120 && z < 200) continue;
    trees.push(kit.tree(scene, [x, G(x, z) - 0.2, z], 1.6 + rT() * 1.6));
  }
  // hook slope: terraces with farmers, a few hamlets and trees
  const farmers = [];
  const rF = rng(21);
  for (let n = 0; n < 46; n++) {
    const x = 170 + rF() * 210, z = 190 + rF() * 45; const p = kit.person(scene, [x, G(x, z) + 0.45, z], 1.0); farmers.push(p);
    if (n % 3 === 0) { const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 10), kit.mat(0xe2c27a)); hat.position.y = 1.78; p.add(hat); }
  }
  for (let n = 0; n < 40; n++) { const x = 160 + rF() * 230, z = 205 + rF() * 60; trees.push(kit.tree(scene, [x, G(x, z) - 0.2, z], 1.2 + rF())); }
  const hamlet = [];
  const houseGeo = () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.55); s.lineTo(-0.5, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; };
  const prism = houseGeo();
  function house(parent, x, z, rot, wallC = 0xe9dcc2) {
    const g = new THREE.Group(); g.position.set(x, G(x, z), z); g.rotation.y = rot; parent.add(g);
    kit.box(g, [6, 3, 5], wallC, [0, 0, 0]);
    const roof = new THREE.Mesh(prism, kit.mat(0x6b4f42)); roof.scale.set(6.8, 4.2, 5.8); roof.position.y = 3; roof.castShadow = true; g.add(roof);
    kit.box(g, [1.1, 2.0, 0.15], 0x3a2a20, [0, 0, 2.53]);
    kit.box(g, [0.9, 0.8, 0.15], 0x2e2a28, [-1.9, 1.4, 2.53]); kit.box(g, [0.9, 0.8, 0.15], 0x2e2a28, [1.9, 1.4, 2.53]);
    kit.box(g, [0.15, 0.8, 0.9], 0x2e2a28, [3.03, 1.4, 0]); kit.box(g, [0.15, 0.8, 0.9], 0x2e2a28, [-3.03, 1.4, 0]);
    return g;
  }
  for (let n = 0; n < 9; n++) { const x = 190 + n * 22 + rF() * 8, z = 196 + rF() * 22; hamlet.push(house(scene, x, z, rF() * 6)); }

  // paddy dikes across the valley floor
  const EXCL = [[0, 0, 34], [-80, -32, 31], [-22, -104, 24], [76, -60, 21], [-62, 66, 18], [118, 40, 19], [55, 36, 19]];
  const dikes = [], okP = (x, z) => Math.hypot(x, z * (x > 0 ? 1 : 1)) < 260 && G(x, z) === 0 && Math.abs(x) < 300 && !EXCL.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
  const runs = (fixed, along, horiz) => { let st = null; for (let v = -250; v <= 250; v += 2) { const x = horiz ? v : fixed, z = horiz ? fixed : v, ok = okP(x, z);
      if (ok && st === null) st = v; if ((!ok || v === 250) && st !== null) { const e = ok ? v : v - 2; if (e - st > 3) { const m = (st + e) / 2; dikes.push(horiz ? { p: [m, 0.12, fixed], s: [e - st, 0.25, 0.55], c: 0x8aa955 } : { p: [fixed, 0.12, m], s: [0.55, 0.25, e - st], c: 0x86a352 }); } st = null; } } };
  for (let x = -252; x <= 252; x += 14) runs(x, 0, false);
  for (let z = -253; z <= 253; z += 11) runs(z, 0, true);
  new Inst(scene, dikes, stdMat(0xffffff), { cast: false });
  // ---------------- valley village (S1-S4) ----------------
  const rV = rng(4), village = [];
  for (let n = 0; n < 22; n++) {
    let x, z, tries = 0;
    do { const a = rV() * Math.PI * 2, d = 34 + rV() * 40; x = Math.sin(a) * d; z = Math.cos(a) * d; tries++; } while (tries < 50 && village.some(v => Math.hypot(v.x - x, v.z - z) < 11));
    const rot = rV() * Math.PI * 2;
    const g = house(scene, x, z, rot, [0xe9dcc2, 0xd9c09a, 0xefe3cc][n % 3]);
    village.push({ g, x, z, rot, a: n / 22 * Math.PI * 2 + 0.07 });
  }
  { const L0 = pol(46, 1.1 + 0.75, 1); village.slice().sort((p, q) => Math.hypot(p.x - L0[0], p.z - L0[2]) - Math.hypot(q.x - L0[0], q.z - L0[2])).forEach((v, k) => (v.ord = k)); }
  const villagers = [];
  for (let n = 0; n < 40; n++) villagers.push({ p: kit.person(scene, [0, 0, 0]), a0: rV() * 6.28, r0: 30 + rV() * 45, v: (rV() < 0.5 ? -1 : 1) * (0.05 + rV() * 0.05) });
  // red arrows into doors and windows (S3)
  const arrows = [];
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.35 });
  village.forEach((v, n) => {
    if (n % 2) return;
    for (const side of [0, 1]) {
      const g = new THREE.Group(); scene.add(g);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 10), arrowMat); cone.rotation.x = Math.PI / 2; cone.position.z = 1.3; g.add(cone);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 6, 8), arrowMat); shaft.rotation.x = Math.PI / 2; shaft.position.z = -3; g.add(shaft);
      const ang = v.rot + (side ? Math.PI / 2 : 0);              // door (front, +z local) or side window (+x local)
      const tgt = V3(v.x + Math.sin(ang) * (side ? 3.1 : 2.6), (side ? 1.4 : 1.0) + v.g.position.y, v.z + Math.cos(ang) * (side ? 3.1 : 2.6));
      g.userData = { tgt, dir: V3(Math.sin(ang), 0, Math.cos(ang)), t: n * 0.09 + side * 0.35 };
      g.visible = false; arrows.push(g);
    }
  });

  // ---------------- the round tulou ----------------
  const TU = new THREE.Group(); scene.add(TU);
  const found = new THREE.Mesh(lathe([[I0 - 0.3, 0], [R0 + 0.35, 0], [R0 + 0.35, 0.7], [I0 - 0.3, 0.7], [I0 - 0.3, 0]], 0, Math.PI * 2, 96), stdMat(0x9a958c, { flat: true }));
  found.position.y = -0.1; found.castShadow = found.receiveShadow = true; TU.add(found);
  const cMat = [stdMat(0xc99a66, { flat: true, side: THREE.DoubleSide }), stdMat(0xb98a59, { flat: true, side: THREE.DoubleSide })];
  const courses = [], wedgeG = new THREE.Group(); TU.add(wedgeG);
  const gateGaps = [[0, GATE_HALF], [Math.PI * 2 - GATE_HALF, Math.PI * 2]];
  for (let k = 0; k < NC; k++) {
    const y0 = k * CH, y1 = y0 + CH, prof = [[Ri(y0), 0], [Ro(y0), 0], [Ro(y1), CH], [Ri(y1), CH], [Ri(y0), 0]];
    const gaps = [WEDGE, ...(y1 <= GATE_H + 0.01 ? gateGaps : [])];
    const parts = [];
    for (const [a, b] of arcs(gaps)) { const m = new THREE.Mesh(lathe(prof, a, b - a, Math.ceil((b - a) / (Math.PI * 2) * 120)), cMat[k % 2]); m.position.y = y0; m.castShadow = m.receiveShadow = true; TU.add(m); parts.push(m); }
    const w = new THREE.Mesh(lathe(prof, WEDGE[0], WEDGE[1] - WEDGE[0], 8), cMat[k % 2]); w.position.y = y0; w.castShadow = w.receiveShadow = true; wedgeG.add(w); parts.push(w);
    courses.push({ k, y0, parts });
  }
  // cut faces of the section (shown while the wedge is lifted out)
  const capsG = new THREE.Group(); TU.add(capsG);
  for (const phi of WEDGE) for (let k = 0; k < NC; k++) {
    const y0 = k * CH, y1 = y0 + CH, s = new THREE.Shape();
    s.moveTo(Ri(y0), y0); s.lineTo(Ro(y0), y0); s.lineTo(Ro(y1), y1); s.lineTo(Ri(y1), y1); s.lineTo(Ri(y0), y0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), k % 2 ? stdMat(0xa97b4d, { side: THREE.DoubleSide }) : stdMat(0xbb8c5a, { side: THREE.DoubleSide }));
    m.rotation.y = phi - Math.PI / 2; capsG.add(m);
  }
  const bambooDots = [];
  for (const phi of WEDGE) for (let k = 2; k < NC; k += 2) for (const f of [0.3, 0.7]) {
    const y = k * CH, r = lerp(Ri(y), Ro(y), f), sgn = phi === WEDGE[0] ? 1 : -1, a = phi + sgn * 0.0015;
    bambooDots.push({ p: pol(r, a, y), s: [0.18, 0.1, 0.18], r: phi, c: 0xe9d46a });
  }
  const bambooI = new Inst(capsG, bambooDots, stdMat(0xffffff, { emissive: 0x6b5a10, ei: 0.6 }));
  capsG.visible = false;
  const dimMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const fa = WEDGE[0] + 0.004;
  const dimB = kit.rod(TU, pol(Ri(1.0) - 0.1, fa, 1.0), pol(Ro(1.0) + 0.1, fa, 1.0), 0.13, 0, { material: dimMat });
  const dimT = kit.rod(TU, pol(Ri(13.2) - 0.1, fa, 13.2), pol(Ro(13.2) + 0.1, fa, 13.2), 0.13, 0, { material: dimMat });
  // bamboo strips laid in the wall (rings on top of every second course while it is built)
  const bambooRings = [];
  for (let k = 2; k < NC; k += 2) for (const f of [0.3, 0.7]) {
    const y = k * CH, r = lerp(Ri(y), Ro(y), f);
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 4, 120), kit.mat(0xe9d46a)); m.rotation.x = Math.PI / 2; m.position.y = y + 0.05; m.visible = false; TU.add(m);
    bambooRings.push({ m, y });
  }
  // windows (upper floors only), gun holes
  const wins = [];
  for (let a = 0; a < Math.PI * 2; a += Math.PI * 2 / 48) {
    if (a > WEDGE[0] - 0.03 && a < WEDGE[1] + 0.03) continue;
    for (const y of [8.4, 11.3]) wins.push({ p: pol(Ro(y) + 0.02, a + 0.06, y), s: [0.7, 1.0, 0.3], r: a + 0.06, c: 0x2a221d });
    wins.push({ p: pol(Ro(13) + 0.02, a + 0.12, 13), s: [0.3, 0.35, 0.3], r: a + 0.12, c: 0x2a221d });
  }
  const winI = new Inst(TU, wins, stdMat(0xffffff));
  // gate: stone frame + iron-faced doors
  const gateG = new THREE.Group(); TU.add(gateG);
  const GZ = R0 - 0.05;
  kit.box(gateG, [4.2, 0.7, 0.9], 0x8d8880, [0, GATE_H - 0.05, GZ]);
  for (const s of [-1, 1]) kit.box(gateG, [0.7, GATE_H, 0.9], 0x8d8880, [s * 1.75, 0, GZ]);
  const doors = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 1.4, 0, GZ - 0.9); gateG.add(piv);
    kit.box(piv, [1.4, GATE_H - 0.2, 0.22], 0x4a4f55, [-s * 0.7, 0, 0], { metalness: 0.4, roughness: 0.5 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) kit.box(piv, [0.12, 0.12, 0.06], 0x2a2d31, [-s * (0.25 + i * 0.45), 0.35 + j * 0.42, 0.13]);
    doors.push({ piv, s });
  }
  // interior: gallery decks, room fronts, railings, posts, doors, partitions
  const INT = new THREE.Group(); TU.add(INT);
  const wood = stdMat(0x8f5d3b, { flat: true, side: THREE.DoubleSide }), woodL = stdMat(0xa8724a, { side: THREE.DoubleSide }), rail = stdMat(0x7a3f2a, { side: THREE.DoubleSide });
  const pave = new THREE.Mesh(new THREE.CircleGeometry(I0, 96), stdMat(0xb8afa0)); pave.rotation.x = -Math.PI / 2; pave.position.y = 0.04; pave.receiveShadow = true; INT.add(pave);
  const pave2 = new THREE.Mesh(new THREE.RingGeometry(9, 9.6, 72), stdMat(0x9c9284)); pave2.rotation.x = -Math.PI / 2; pave2.position.y = 0.06; INT.add(pave2);
  for (let f = 1; f <= 3; f++) {
    const y = f * ST, deck = new THREE.Mesh(lathe([[19.2, 0], [Ri(y) - 0.02, 0], [Ri(y) - 0.02, 0.3], [19.2, 0.3], [19.2, 0]], 0, Math.PI * 2, 96), wood);
    deck.position.y = y; deck.castShadow = deck.receiveShadow = true; INT.add(deck);
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(19.35, 19.35, 1.0, 96, 1, true), rail); rl.position.y = y + 0.8; INT.add(rl);
  }
  for (let f = 0; f < 4; f++) { const fr = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, ST - 0.3, 96, 1, true), woodL); fr.position.y = f * ST + (ST - 0.3) / 2 + 0.3; fr.receiveShadow = true; INT.add(fr); }
  const posts = []; for (let a = 0; a < Math.PI * 2; a += Math.PI * 2 / 40) posts.push({ p: pol(19.35, a, WH / 2 + 0.3), s: [0.32, WH + 0.6, 0.32], r: a });
  new Inst(INT, posts, stdMat(0x6e3b26));
  const NR = 60, doorI = [], doorMats = [];
  for (let f = 0; f < 4; f++) {
    const m = stdMat([0x4a2e1e, 0x4a2e1e, 0x3d2a20, 0x3d2a20][f], { emissive: [0xff8a2b, 0xf2c14e, 0x9fd0ff, 0x9fd0ff][f], ei: 0 }); doorMats.push(m);
    const items = []; for (let n = 0; n < NR; n++) { const a = (n + 0.5) / NR * Math.PI * 2; items.push({ p: pol(20.93, a, f * ST + 0.3 + 1.0), s: [0.95, 2.0, 0.12], r: a }); }
    doorI.push(new Inst(INT, items, m, { cast: false }));
  }
  const parts = []; for (let f = 0; f < 4; f++) for (let n = 0; n < NR; n++) { const a = n / NR * Math.PI * 2, rm = (21 + Ri(f * ST)) / 2; parts.push({ p: pol(rm, a, f * ST + 0.3 + (ST - 0.3) / 2), s: [0.16, ST - 0.3, Ri(f * ST) - 21], r: a }); }
  new Inst(INT, parts, stdMat(0x7b5236));
  // equal-room highlight plates (top floor) for S14
  const slices = []; for (let n = 0; n < NR; n++) { const a = (n + 0.5) / NR * Math.PI * 2, rm = (21 + Ri(3 * ST)) / 2; slices.push({ p: pol(rm, a, 3 * ST + 0.36), s: [2.3, 0.08, Ri(3 * ST) - 21.2], r: a, c: n % 2 ? 0xffd66b : 0xff9a4a }); }
  const sliceI = new Inst(INT, slices, stdMat(0xffffff, { emissive: 0x553300, ei: 0.5 }), { cast: false });
  // lanterns + grain sacks
  const lan = []; for (let f = 1; f <= 3; f++) for (let n = 0; n < 16; n++) { const a = (n + 0.25) / 16 * Math.PI * 2; lan.push({ p: pol(19.9, a, f * ST - 0.55), s: [0.55, 0.7, 0.55], r: a, c: 0xd8342a }); }
  new Inst(INT, lan, stdMat(0xffffff, { emissive: 0x991a10, ei: 0.5 }), { geo: new THREE.SphereGeometry(0.5, 10, 8), cast: false });
  const sacks = []; for (let n = 0; n < 70; n++) { const a = n / 70 * Math.PI * 2 + 0.02; sacks.push({ p: pol(20.2, a, ST + 0.3 + 0.35), s: [0.7, 0.7, 0.55], r: a, c: n % 3 ? 0xe3cf9a : 0xd4bb7c }); }
  const sackI = new Inst(INT, sacks, stdMat(0xffffff), { geo: new THREE.SphereGeometry(0.5, 8, 6) });
  // well
  const WELL = [-7, 0, 6];
  const well = new THREE.Group(); well.position.set(...WELL); INT.add(well);
  const wr = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 16, 1, true), stdMat(0x8f8a82, { side: THREE.DoubleSide })); wr.position.y = 0.45; wr.castShadow = true; well.add(wr);
  const wtop = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.15, 16), stdMat(0x7d786f)); wtop.rotation.x = -Math.PI / 2; wtop.position.y = 0.9; well.add(wtop);
  const wat = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), stdMat(0x2f5d7a, { roughness: 0.3 })); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.5; well.add(wat);
  for (const s of [-1, 1]) kit.box(well, [0.18, 2.4, 0.18], 0x6e4a2e, [s * 1.2, 0, 0]);
  const crank = kit.box(well, [2.6, 0.16, 0.16], 0x6e4a2e, [0, 2.3, 0]);
  const bucket = kit.box(well, [0.5, 0.5, 0.5], 0x7a5a3a, [0, 1.2, 0]);
  const rope = kit.rod(well, [0, 2.35, 0], [0, 1.7, 0], 0.03, 0x3a3020);
  // roof (double-pitched ring) with tile ribs
  const roofMat = stdMat(0x5b4a42, { flat: true, side: THREE.DoubleSide, transparent: true });
  const RF = [[30.4, WH - 0.05], [24.2, WH + 3.15], [18.6, WH + 0.75], [18.6, WH + 1.05], [24.2, WH + 3.45], [30.4, WH + 0.25], [30.4, WH - 0.05]];
  const roofG = new THREE.Group(); TU.add(roofG);
  const roof = new THREE.Mesh(lathe(RF, 0, Math.PI * 2, 120), roofMat); roof.castShadow = roof.receiveShadow = true; roofG.add(roof);
  const ribs = []; const outerTilt = Math.atan2(3.2, 6.2), innerTilt = -Math.atan2(2.4, 5.6);
  for (let n = 0; n < 160; n++) { const a = n / 160 * Math.PI * 2; ribs.push({ p: pol(27.3, a, WH + 1.95), s: [0.22, 0.14, 6.9], r: a, rx: outerTilt, c: 0x433630 }); ribs.push({ p: pol(21.4, a, WH + 2.35), s: [0.2, 0.14, 6.1], r: a, rx: innerTilt, c: 0x433630 }); }
  const ribMat = stdMat(0xffffff, { transparent: true });
  const ribI = new Inst(roofG, ribs, ribMat, { cast: false });
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(24.2, 0.32, 6, 120), stdMat(0x3d322c, { transparent: true })); ridge.rotation.x = Math.PI / 2; ridge.position.y = WH + 3.45; roofG.add(ridge);
  // courtyard residents
  const residents = []; const rR = rng(31);
  for (let n = 0; n < 34; n++) residents.push({ p: kit.person(INT, [0, 0, 0]), r: 6 + rR() * 11, a0: rR() * 6.28, v: (rR() < 0.5 ? -1 : 1) * (0.06 + rR() * 0.08) });
  // gallery residents (standing at the railing)
  for (let n = 0; n < 24; n++) { const f = 1 + (n % 3), a = n / 24 * 6.28 + 0.1; kit.person(INT, pol(19.9, a, f * ST + 0.3)); }
  // crack for the earthquake beat (outer face, phi = -0.82)
  const CRA = -0.82, crackItems = []; { let y = 12.6, x = 0; const rC = rng(18); while (y > 2.2) { const dy = 0.9 + rC() * 0.7, dx = (rC() - 0.5) * 1.4; const a = CRA + (x + dx / 2) / R0, ym = y - dy / 2; crackItems.push({ p: pol(Ro(ym) + 0.05, a, ym + dy / 2), s: [0.2, Math.hypot(dx, dy) + 0.15, 0.12], r: a, rz: Math.atan2(dx, dy), c: 0x2a1d14, top: y }); y -= dy; x += dx; } }
  crackItems.forEach(o => { o.p[1] = o.top - o.s[1] / 2; });
  const crackI = new Inst(TU, crackItems, stdMat(0xffffff), { cast: false });
  const dust = []; for (let n = 0; n < 40; n++) { const a = CRA - 0.5 + n / 40 * 1.0; dust.push({ m: kit.box(scene, [0.8, 0.8, 0.8], 0xd8c4a0, [0, 0, 0], { center: true }), a, ph: n * 0.37 }); }
  dust.forEach(d => (d.m.visible = false));

  // ---------------- construction site (S5-S7) ----------------
  const SITE = new THREE.Group(); scene.add(SITE);
  const PILE = [62, 0, 30], PIT = [47, 0, 43];
  const pileM = new THREE.Mesh(new THREE.ConeGeometry(7, 4.2, 9, 2), stdMat(0x9b6b43, { flat: true })); pileM.position.set(PILE[0], 2.1, PILE[2]); pileM.castShadow = pileM.receiveShadow = true; SITE.add(pileM);
  const pile2 = new THREE.Mesh(new THREE.ConeGeometry(4, 2.6, 8, 2), stdMat(0xa67650, { flat: true })); pile2.position.set(PILE[0] + 13, 1.3, PILE[2] - 10); pile2.castShadow = true; SITE.add(pile2);
  const sandM = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.6, 8), stdMat(0xe8d39a, { flat: true })); sandM.position.set(PIT[0] + 6, 0.8, PIT[2] + 3); SITE.add(sandM);
  const limeM = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.3, 8), stdMat(0xf4f2ea, { flat: true })); limeM.position.set(PIT[0] - 5, 0.65, PIT[2] + 4.5); SITE.add(limeM);
  const pitRim = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.7, 20, 1, true), stdMat(0x8a6040, { side: THREE.DoubleSide })); pitRim.position.set(PIT[0], 0.35, PIT[2]); SITE.add(pitRim);
  const pitMat = stdMat(0x8d5f3a, { flat: true });
  const pitFill = new THREE.Mesh(new THREE.CircleGeometry(4.15, 20), pitMat); pitFill.rotation.x = -Math.PI / 2; pitFill.position.set(PIT[0], 0.45, PIT[2]); SITE.add(pitFill);
  const bowlR = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 0.6, 12), stdMat(0x4a6fa0)); bowlR.position.set(PIT[0] - 3.5, 0.3, PIT[2] - 5); SITE.add(bowlR);
  const riceTop = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 6), stdMat(0xfbfaf4)); riceTop.scale.y = 0.4; riceTop.position.set(PIT[0] - 3.5, 0.6, PIT[2] - 5); SITE.add(riceTop);
  const sugarB = kit.box(SITE, [1.2, 0.7, 0.9], 0x6b3a1e, [PIT[0] + 3.8, 0, PIT[2] - 4.6]);
  // falling ingredient chunks
  const INGR = [{ c: 0x8d5f3a, re: /^soil/ }, { c: 0xe8d39a, re: /^sand/ }, { c: 0xf4f2ea, re: /^lime/ }, { c: 0xfbfaf4, re: /^sticky|^rice/ }, { c: 0x6b3a1e, re: /^sugar|^brown/ }];
  const chunks = []; const rC = rng(77);
  INGR.forEach((g, gi) => { for (let n = 0; n < 14; n++) chunks.push({ m: kit.box(SITE, [0.45, 0.45, 0.45], g.c, [0, 0, 0], { center: true }), gi, dx: (rC() - 0.5) * 4, dz: (rC() - 0.5) * 4, dt: n * 0.045, sp: rC() * 6 }); });
  chunks.forEach(c => (c.m.visible = false));
  // diggers, carriers, stirrers
  const diggers = [];
  for (let n = 0; n < 6; n++) {
    const a = n / 6 * Math.PI * 2, p = kit.person(SITE, [PILE[0] + Math.sin(a) * 7.8, 0, PILE[2] + Math.cos(a) * 7.8]); p.rotation.y = a + Math.PI;
    const arm = new THREE.Group(); arm.position.set(0, 1.25, 0); p.add(arm);
    kit.rod(arm, [0, 0, 0], [0, -0.4, 1.4], 0.05, 0x7a5a3a); kit.box(arm, [0.5, 0.06, 0.35], 0x777777, [0, -0.45, 1.4], { center: true });
    diggers.push({ p, arm, ph: n * 1.1 });
  }
  const clods = []; for (let n = 0; n < 14; n++) clods.push({ m: kit.box(SITE, [0.35, 0.3, 0.35], 0x8a5a36, [0, 0, 0], { center: true }), d: diggers[n % 6], ph: n * 0.29 });
  const carriers = [];
  for (let n = 0; n < 10; n++) {
    const p = kit.person(SITE, [0, 0, 0]); kit.rod(p, [-0.9, 1.45, 0], [0.9, 1.45, 0], 0.04, 0x8a6a3a);
    for (const s of [-1, 1]) kit.box(p, [0.5, 0.4, 0.5], 0x9b6b43, [s * 0.85, 0.75, 0]);
    carriers.push({ p, ph: n / 10 });
  }
  const stirrers = [];
  for (let n = 0; n < 4; n++) { const p = kit.person(SITE, [0, 0, 0]); kit.rod(p, [0, 1.2, 0.2], [0, -0.2, 1.4], 0.05, 0x7a5a3a); stirrers.push({ p, a0: n / 4 * Math.PI * 2 }); }
  // formwork + rammers (S7)
  const FW = new THREE.Group(); TU.add(FW);
  const fwMat = [stdMat(0xb07a45, { side: THREE.DoubleSide }), stdMat(0x9a6638, { side: THREE.DoubleSide })];
  const fwBands = [];
  for (const side of [0, 1]) for (let b = 0; b < 3; b++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.42, 120, 1, true), fwMat[b % 2]); m.castShadow = true; FW.add(m); fwBands.push({ m, side, b }); }
  const fwPosts = []; for (let n = 0; n < 72; n++) for (const side of [0, 1]) fwPosts.push({ p: [0, 0, 0], s: [0.22, 1.7, 0.22], a: n / 72 * Math.PI * 2, side });
  const fwPostI = new Inst(FW, fwPosts, stdMat(0x6e4a2e));
  const rammers = [];
  for (let n = 0; n < 48; n++) {
    const p = kit.person(FW, [0, 0, 0]); const ram = new THREE.Group(); p.add(ram);
    kit.rod(ram, [0.35, 0.4, 0], [0.35, 1.9, 0], 0.05, 0x7a5a3a); kit.box(ram, [0.32, 0.32, 0.32], 0x6e4a2e, [0.35, 0.25, 0], { center: true });
    rammers.push({ p, ram, a: (n + 0.5) / 48 * Math.PI * 2 + (n % 2) * 0.02, ph: n * 0.7, f: n % 2 ? 0.32 : 0.68 });
  }
  FW.visible = false;
  // workers carrying earth to the ring (S5)
  // crowd moving into the ring (S4)
  const movers = []; const rM = rng(12);
  for (let n = 0; n < 70; n++) { const a = rM() * 6.28, d0 = 40 + rM() * 40, d1 = 4 + rM() * 18; movers.push({ p: kit.person(scene, [0, 0, 0]), a, d0, d1, dl: rM() * 1.2 }); }

  const gateWalkers = []; for (let n = 0; n < 22; n++) gateWalkers.push({ p: kit.person(scene, [0, 0, 0]), x: (n % 4 - 1.5) * 0.9, d: n * 0.7 });
  // ---------------- neighbour tulou (cluster for the finale) ----------------
  const NB = new THREE.Group(); scene.add(NB);
  const SQ = [-80, -32], SQS = 40;
  const sqA = squareTulou(NB, SQ, SQS, 12, 0.12);
  squareTulou(NB, [-22, -104], 30, 11, -0.3, { wall: 0xc29468 });
  function roundSimple(cx, cz, r, h, rot = 0) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rot; NB.add(g);
    const w = new THREE.Mesh(lathe([[r - 1.6, 0], [r, 0], [r - 0.6, h], [r - 1.4, h], [r - 1.6, 0]], 0, Math.PI * 2, 72), stdMat(0xc69a6a, { flat: true })); w.castShadow = w.receiveShadow = true; g.add(w);
    const rf = new THREE.Mesh(lathe([[r + 1.6, h - 0.1], [r - 3.6, h + 2.8], [r - 8.6, h + 0.6], [r - 8.6, h + 0.9], [r - 3.6, h + 3.1], [r + 1.6, h + 0.2], [r + 1.6, h - 0.1]], 0, Math.PI * 2, 72), stdMat(0x5b4a42, { flat: true, side: THREE.DoubleSide })); rf.castShadow = true; g.add(rf);
    const fr = new THREE.Mesh(new THREE.CylinderGeometry(r - 6.5, r - 6.5, h - 0.4, 60, 1, true), woodL); fr.position.y = (h - 0.4) / 2; g.add(fr);
    const it = []; for (let a = 0; a < 6.28; a += 6.28 / 36) for (const y of [h - 2.2, h - 4.8]) it.push({ p: pol(r - 0.6 * (y / h) + 0.03, a, y), s: [0.6, 0.9, 0.2], r: a });
    new Inst(g, it, stdMat(0x2a221d), { cast: false });
    kit.box(g, [2.6, 3.2, 0.5], 0x3b3836, [0, 0, r - 0.1]);
    return g;
  }
  roundSimple(76, -60, 18, 11.5, 0.4); roundSimple(-62, 66, 15, 10.5, 2.0); roundSimple(118, 40, 16, 11, -0.6);
  NB.traverse(o => o.isMesh && occ.push(o));
  const sqCorners = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(7, 13.5, 7), stdMat(0xff3b2e, { transparent: true, opacity: 0.55, emissive: 0xff2010, ei: 0.6 }));
    const lx = sx * (SQS / 2 - 3.6), lz = sz * (SQS / 2 - 3.6), c = Math.cos(0.12), s = Math.sin(0.12);
    m.position.set(SQ[0] + lx * c + lz * s, 6.9, SQ[1] - lx * s + lz * c); m.rotation.y = 0.12; m.visible = false; scene.add(m); sqCorners.push(m);
  }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const gusBub = kit.bubble(scene, 'Which door?!', [0, 0, 0], 1.3); gusBub.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2); nextB.visible = false;
  const PHG = 0.42, GUSR = 28.6, GUSY = WH + 3.45 - (GUSR - 24.2) * 3.2 / 6.2 + 0.05;   // perch on the outer roof slope
  const GP = V3(...pol(GUSR, PHG, GUSY));

  // ---------------- screen labels ----------------
  const L = (txt, h = 4) => { const s = kit.label(scene, txt, [0, 0, 0], h); s.visible = false; return s; };
  const LB = {
    l800: L('UP TO 800 PEOPLE'), dirt: L('RAMMED EARTH'), mix: L('SOIL + SAND + LIME'), add: L('+ STICKY RICE + BROWN SUGAR'),
    bamboo: L('+ BAMBOO STRIPS'), base: L('UP TO 2 m AT THE BASE'), top: L('THINNER ON TOP'), nowin: L('NO LOW WINDOWS'), gate: L('ONE IRON GATE'),
    storeys: L('3–5 STOREYS'), well: L('WELL'), kitch: L('KITCHENS'), grain: L('GRAIN'), beds: L('BEDROOMS'), round: L('ROUND OR SQUARE?'),
    corners: L('BLIND CORNERS'), same: L('SAME ROOM FOR ALL'), y1918: L('1918'), stands: L('STILL STANDING'),
    title: L('FUJIAN TULOU'), sub: L('Hakka earth houses · China'),
  };
  const pend = [], hudAt = (s, t, a, b, sx, sy, frac) => pend.push([s, t, a, b, sx, sy, frac]);
  const hudNow = (s, t, a, b, sx, sy, frac) => { if (t >= a && t < b) hud(s, camera, sx, sy, frac, prog(t, a, 0.35, ease.back)); else s.visible = false; };

  // ---------------- timeline ----------------
  const focusSun = (x, z, gk, az = 0) => { sun.target.position.set(x, 0, z); const o = V3(120 + 120 * gk, 200 - 140 * gk, 140).applyAxisAngle(V3(0, 1, 0), az); sun.position.set(x + o.x, o.y, z + o.z); };
  const wallH = t => WH * prog(t, T0(7) + 0.15, D(7) + 0.35, ease.linear);
  const wedgeK = t => prog(t, T0(8) + 0.5, 0.9, ease.in) * (1 - prog(t, T0(10) - 0.05, 0.05, ease.linear));
  const roofK = t => prog(t, T0(8) - 0.15, 0.7, ease.out);
  const T_SOIL = at(/^soil/, T0(6)) ?? T0(6) + 0.6, T_SAND = at(/^sand/, T0(6)) ?? T0(6) + 1.1, T_LIME = at(/^lime/, T0(6)) ?? T0(6) + 1.6;
  const T_STICKY = at(/^sticky/, T0(6)) ?? T0(6) + 2.7, T_SUGAR = at(/^sugar/, T0(6)) ?? T0(6) + 3.6;
  const INGT = [T_SOIL, T_SAND, T_LIME, T_STICKY, T_SUGAR];
  const T_800 = at(/^800|^eight/, T0(4)) ?? T0(4) + 3, T_BAMBOO = at(/^bamboo/, T0(7)) ?? T0(7) + 4;
  const T_SLIM = at(/^slims|^slim/, T0(9)) ?? T0(9) + 2.6, T_IRON = at(/^iron/, T0(10)) ?? T0(10) + 4.5;
  const T_WELL = at(/^well/, T0(11)) ?? T1(11) - 0.4;
  const T_GRAIN = at(/^grain/, T0(12)) ?? T0(12) + 1.3, T_BEDS = at(/^bedrooms/, T0(12)) ?? T0(12) + 2.2;
  const T_EVERY = at(/^every/, T0(14)) ?? T0(14) + 2.8, T_1918 = at(/^1918|^nineteen/, T0(16)) ?? T0(16) + 3.2;

  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6); setGolden(gk);
    const az = t >= T0(16) && t < T0(17) ? 1.6 * Math.sin(prog(t, T0(16), Math.max(0.5, T_1918 - 0.2 - T0(16)), ease.inOut) * Math.PI) : 0;
    focusSun(t < T0(1) ? 250 : 0, t < T0(1) ? 190 : 0, gk, az);
    // hook: farmers bob, hamlets on the slope
    farmers.forEach((p, n) => { p.rotation.y = n + t * 0.3 * (n % 2 ? 1 : -1); p.children[0].rotation.x = Math.sin(t * 4 + n) * 0.25; });
    // village (S1-S4)
    const vOn = t >= T0(1) && t < T0(4) + D(4) * 0.75;
    village.forEach((v, n) => {
      const t0 = T0(1) + 0.02 + v.ord * 0.05;
      if (!vOn || t < t0) { v.g.visible = false; return; }
      v.g.visible = true;
      const k = prog(t, T0(4) + 0.3, D(4) * 0.4, ease.inOut);
      const tx = Math.sin(v.a) * 23.5, tz = Math.cos(v.a) * 23.5;
      v.g.position.set(lerp(v.x, tx, k), 0, lerp(v.z, tz, k)); v.g.rotation.y = lerp(v.rot, v.a + Math.PI, k);
      const s = prog(t, t0, 0.4, ease.back) * (1 - prog(t, T0(4) + D(4) * 0.5, D(4) * 0.22, ease.in));
      kit.popScale(v.g, s);
    });
    villagers.forEach((w, n) => { const a = w.a0 + w.v * t * 3; w.p.position.set(Math.sin(a) * w.r0, Math.abs(Math.sin(t * 8 + n)) * 0.1, Math.cos(a) * w.r0); w.p.visible = t >= T0(1) && t < T0(4); });
    arrows.forEach(g => { const t0 = T0(3) + 0.25 + g.userData.t; g.visible = t >= t0 && t < T0(4); if (!g.visible) return; const k = prog(t, t0, 0.45, ease.out); const p = g.userData.tgt.clone().addScaledVector(g.userData.dir, lerp(18, 2.4, k) + Math.sin(t * 9) * 0.15 * (k > 0.99)); g.position.copy(p); g.lookAt(g.userData.tgt); });
    movers.forEach((m, n) => { const k = prog(t, T0(4) + 0.4 + m.dl, D(4) * 0.7, ease.inOut); const d = lerp(m.d0, m.d1, k); m.p.position.set(Math.sin(m.a) * d, Math.abs(Math.sin(t * 9 + n)) * 0.12, Math.cos(m.a) * d); m.p.rotation.y = m.a + Math.PI; m.p.visible = t >= T0(4) && t < T0(5); });
    hudAt(LB.l800, t, T_800 - 0.1, T0(5), 0, 0.72, 0.085);

    // tulou visibility
    found.visible = t >= T0(4) + D(4) * 0.55; found.scale.y = t < T0(5) ? Math.max(0.01, prog(t, T0(4) + D(4) * 0.55, 0.6, ease.out)) : 1;
    const wh = t < T0(7) ? 0 : wallH(t);
    courses.forEach(c => { const f = clamp((wh - c.y0) / CH); c.parts.forEach(m => { m.visible = f > 0.001; m.scale.y = Math.max(0.001, f); }); });
    bambooRings.forEach(b => (b.m.visible = t < T0(8) + 0.4 && wh >= b.y && wh < b.y + CH * 1.6));
    const built = t >= T0(8);
    INT.visible = built;
    winI.mesh.visible = built; gateG.visible = t >= T0(7);
    const rk = roofK(t); roofG.visible = rk > 0; roofG.position.y = (1 - rk) * 9;
    const fadeR = t >= T0(14) && t < T0(15) ? prog(t, T_EVERY - 0.3, 0.6) : 0;
    roofMat.opacity = 1 - fadeR; ribMat.opacity = 1 - fadeR; ridge.material.opacity = 1 - fadeR; roofMat.depthWrite = fadeR < 0.5; roofG.visible = roofG.visible && fadeR < 0.98;
    // formwork + rammers on top of the rising wall
    FW.visible = t >= T0(7) && t < T0(8) + 0.25;
    if (FW.visible) {
      const y = Math.min(wh, WH - 0.2);
      fwBands.forEach(b => { const yy = y - 0.85 + b.b * 0.42 + 0.21, r = b.side ? Ro(yy) + 0.12 : Ri(yy) - 0.12; b.m.position.y = yy; b.m.scale.set(r, 1, r); });
      fwPosts.forEach((o, i) => { const r = o.side ? Ro(y) + 0.3 : Ri(y) - 0.3; const p = pol(r, o.a, y - 0.4); o.p = p; });
      fwPostI.apply(() => 1);
      rammers.forEach(r => { const rr = lerp(Ri(y), Ro(y), r.f); r.p.position.set(...pol(rr, r.a, y)); r.p.rotation.y = r.a + Math.PI / 2; r.ram.position.y = 0.15 + 0.45 * Math.abs(Math.sin(t * 7 + r.ph)); });
    }
    hudAt(LB.bamboo, t, T_BAMBOO - 0.1, T0(8), 0, 0.74, 0.08);
    // site (S5-S7)
    SITE.visible = t >= T0(5) - 0.05 && t < T0(8);
    diggers.forEach(d => { d.arm.rotation.x = -0.6 + 0.8 * Math.abs(Math.sin(t * 3.2 + d.ph)); });
    clods.forEach(c => { const u = ((t * 1.3 + c.ph) % 1), p = c.d.p.position, dx = PILE[0] - p.x, dz = PILE[2] - p.z, dl = Math.hypot(dx, dz); c.m.position.set(p.x + dx / dl * (0.8 + u * 4), 1.2 + u * 2.6 + 3 * u * (1 - u), p.z + dz / dl * (0.8 + u * 4)); c.m.rotation.set(t * 5, t * 3, 0); });
    carriers.forEach((c, n) => { const u = ((t * 0.09 + c.ph) % 1), out = u < 0.5, k = out ? u * 2 : 2 - u * 2; const a = PILE, b = pol(R0 + 3.5, 0.95 + (n % 5) * 0.08); c.p.position.set(lerp(a[0] - 6, b[0], k), Math.abs(Math.sin(t * 9 + n)) * 0.08, lerp(a[2] + 4, b[2], k)); c.p.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]) + (out ? 0 : Math.PI); });
    stirrers.forEach((s, n) => { const a = s.a0 + t * 0.5; s.p.position.set(PIT[0] + Math.sin(a) * 4.9, 0, PIT[2] + Math.cos(a) * 4.9); s.p.rotation.y = a + Math.PI; s.p.children[2].rotation.y = Math.sin(t * 4 + n) * 0.5; });
    chunks.forEach(c => { const t0 = INGT[c.gi] + c.dt; const k = (t - t0) / 0.55; c.m.visible = t >= T0(6) && t < T0(7) && k > 0 && k < 1.6; if (!c.m.visible) return; const kk = Math.min(1, k); c.m.position.set(PIT[0] + c.dx * 0.7, lerp(9, 0.6, kk * kk), PIT[2] + c.dz * 0.7); c.m.rotation.set(c.sp + t * 3, c.sp * 2 + t * 2, 0); });
    const mixC = new THREE.Color(0x8d5f3a); if (t > T_SAND) mixC.lerp(new THREE.Color(0xa98458), 0.5); if (t > T_LIME) mixC.lerp(new THREE.Color(0xc2a27a), 0.4); if (t > T_SUGAR) mixC.lerp(new THREE.Color(0x9a6c44), 0.3);
    pitMat.color.copy(mixC);
    hudAt(LB.dirt, t, T0(5) + 1.0, T0(6), 0, 0.74, 0.08);
    hudAt(LB.mix, t, T_SOIL - 0.05, T0(7), 0, 0.74, 0.08);
    hudAt(LB.add, t, T_STICKY - 0.05, T0(7), 0, -0.72, 0.07);
    // twist: lift the wedge out to show the tapered section
    const wk = wedgeK(t);
    wedgeG.position.set(...pol(9 * wk, (WEDGE[0] + WEDGE[1]) / 2, 34 * wk * wk)); wedgeG.visible = wk < 0.97; capsG.visible = wk > 0.02;
    dimB.visible = dimT.visible = wk > 0.6 && t < T0(10); if (dimB.visible) { kit.growRod(dimB, prog(t, T0(9) + 0.9, 0.4)); kit.growRod(dimT, prog(t, T_SLIM - 0.1, 0.4)); }
    hudAt(LB.base, t, T0(9) + 0.9, T0(10), 0, -0.72, 0.075);
    hudAt(LB.top, t, T_SLIM - 0.1, T0(10), 0, 0.74, 0.075);
    // gate: doors close on "iron"
    const dk = t < T0(10) ? 0 : prog(t, T_IRON - 0.2, 0.55, ease.in);
    doors.forEach(d => (d.piv.rotation.y = -d.s * (1 - dk) * 1.45));
    gateWalkers.forEach((w, n) => { const z = lerp(60, 26.5, clamp((t - T0(10) - w.d * 0.35) / 4.2)); w.p.visible = t >= T0(10) && t < T0(11) && z > 26.6; w.p.position.set(w.x + Math.sin(n) * 0.4, Math.abs(Math.sin(t * 9 + n)) * 0.1, z); w.p.rotation.y = Math.PI; });
    hudAt(LB.nowin, t, T0(10) + 1.4, T0(11), 0, 0.74, 0.08);
    hudAt(LB.gate, t, T_IRON + 0.2, T0(11), 0, -0.72, 0.08);
    // courtyard life
    residents.forEach((r, n) => { const a = r.a0 + r.v * t * 2; r.p.position.set(Math.sin(a) * r.r, Math.abs(Math.sin(t * 8 + n)) * 0.08, Math.cos(a) * r.r); r.p.rotation.y = a + (r.v > 0 ? Math.PI / 2 : -Math.PI / 2); });
    bucket.position.y = 1.0 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.6)); kit.growRod(rope, 1); rope.scale.y = Math.max(0.05, 2.35 - bucket.position.y - 0.5); crank.rotation.x = t * 2;
    hudAt(LB.storeys, t, T0(11) + 1.2, T0(12), 0, 0.74, 0.08);
    hudAt(LB.well, t, T_WELL - 0.05, T0(12), 0, -0.72, 0.075);
    // floors light up
    const lit = [prog(t, T0(12) + 0.15, 0.4), prog(t, T_GRAIN - 0.1, 0.4), prog(t, T_BEDS - 0.1, 0.4), prog(t, T_BEDS + 0.15, 0.4)];
    doorMats.forEach((m, f) => (m.emissiveIntensity = t >= T0(12) && t < T0(13) ? lit[f] * (0.8 + 0.25 * Math.sin(t * 6 + f)) : 0));
    sackI.mesh.visible = t >= T_GRAIN - 0.1;
    hudAt(LB.kitch, t, T0(12) + 0.15, T_GRAIN - 0.1, 0, 0.74, 0.08);
    hudAt(LB.grain, t, T_GRAIN - 0.1, T_BEDS - 0.1, 0, 0.74, 0.08);
    hudAt(LB.beds, t, T_BEDS - 0.1, T0(13), 0, 0.74, 0.08);
    // round vs square
    NB.visible = t >= T0(13);
    sqCorners.forEach((m, n) => { m.visible = t >= T0(14) + 0.3 + n * 0.12 && t < T_EVERY; if (m.visible) m.material.opacity = 0.35 + 0.3 * Math.abs(Math.sin(t * 6)); });
    sliceI.mesh.visible = t >= T0(14) && t < T0(15);
    if (sliceI.mesh.visible) sliceI.apply((o, i) => (t >= T_EVERY + i * 0.03 ? 1 : 0));
    hudAt(LB.round, t, T0(13) + 0.3, T0(14), 0, 0.74, 0.08);
    hudAt(LB.corners, t, T0(14) + 0.3, T_EVERY - 0.4, 0, 0.74, 0.08);
    hudAt(LB.same, t, T_EVERY + 0.2, T0(15), 0, -0.72, 0.08);
    // earthquake
    const quake = t >= T_1918 - 0.1 && t < T0(17) ? Math.sin(clamp((t - T_1918 + 0.1) / 2.4) * Math.PI) : 0;
    TU.position.set(Math.sin(t * 37) * 0.25 * quake, 0, Math.sin(t * 29 + 1) * 0.2 * quake);
    trees.forEach((tr, n) => (tr.rotation.z = quake * 0.12 * Math.sin(t * 23 + n)));
    crackI.mesh.visible = t >= T0(16);
    if (crackI.mesh.visible) crackI.apply((o, i) => clamp((t - (T_1918 + 0.3) - i * 0.12) / 0.14));
    dust.forEach(d => { const u = ((t - T_1918) * 0.8 + d.ph) % 1; d.m.visible = quake > 0.05 && t > T_1918; const p = pol(R0 + 1 + u * 4, d.a, u * 3); d.m.position.set(...p); kit.popScale(d.m, (1 - u) * quake * 1.4); });
    hudAt(LB.y1918, t, T_1918 - 0.05, T0(17), 0, 0.72, 0.12);
    hudAt(LB.stands, t, T1(16) - 1.6, T0(17), 0, -0.72, 0.075);
    // titles
    hudAt(LB.title, t, T0(17) + 0.4, T0(18) + 0.1, 0, 0.76, 0.1);
    hudAt(LB.sub, t, T0(17) + 0.9, T0(18) + 0.1, 0, 0.57, 0.062);

    // Gus: laps in the courtyard (S15), perch on the roof (S17 end - S18)
    gus.visible = false; gusBub.visible = false; nextB.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gus.visible = true; const a = gusA(t), y = 7.6 + Math.sin(t * 3) * 0.4;
      gus.position.set(...pol(16.8, a, y)); gus.rotation.set(0, a, Math.sin(t * 5) * 0.1 - 0.25); gus.userData.flap(t, true);
      if (t > T0(15) + 1.4) { gusBub.position.set(gus.position.x, y + 1.35, gus.position.z); pop(gusBub, t, T0(15) + 1.4); }
    } else if (t >= T1(17) - 1.9) {
      gus.visible = true; const k = prog(t, T1(17) - 1.9, 1.3, ease.out);
      const from = V3(...pol(GUSR + 14, PHG + 0.5, GUSY + 9));
      gus.position.copy(from.lerp(GP, k)); gus.rotation.set(0, PHG - 2.2 + Math.sin(t * 2.2) * 0.12 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
  });
  const gusA = t => 0.4 + (t - T0(15)) * 1.15;

  // ---------------- camera ----------------
  const dir = makeDirector(anim, camera);
  const clampY = (p, m = 2) => { p[1] = Math.max(p[1], G(p[0], p[2]) + m); return p; };
  // S0 hook: fast low pass along the terraced slope
  dir.add({ t0: 0, path: (u, t) => { const x = lerp(350, 236, u), z = 178 + 5 * Math.sin(u * 3); const pos = clampY([x, G(x, z) + 9, z], 6); const lx = x - 18, lz = 222; return { pos, look: [lx, G(lx, lz) + 1, lz] }; } });
  // S1 village pops up
  dir.add({ t0: T0(1), path: u => { const a = lerp(1.1, 0.35, u), r = lerp(80, 66, u); return { pos: pol(r, a, lerp(17, 11, u)), look: pol(46, a + 0.75, 1) }; } });
  // S2-S3 close among the houses, arrows fly in
  const front = village.filter((v, n) => n % 2 === 0).sort((a, b) => b.z - a.z).slice(0, 5), HC = V3(front.reduce((s, v) => s + v.x, 0) / 5, 0, front.reduce((s, v) => s + v.z, 0) / 5);
  dir.add({ t0: T0(2), path: u => { const a = lerp(-0.75, 0.55, u), r = lerp(44, 31, u); return { pos: [HC.x + Math.sin(a) * r, lerp(21, 12, u), HC.z + Math.cos(a) * r], look: [HC.x, 1.5, HC.z] }; } });
  // S4 into the ring
  dir.add({ t0: T0(4), path: u => { const a = lerp(-0.4, 0.5, u); const r = lerp(85, 62, u); return { pos: [Math.sin(a) * r, lerp(62, 36, u), Math.cos(a) * r], look: [0, 0, 0] }; } });
  // S5 dirt: low past diggers and carriers
  dir.add({ t0: T0(5), path: u => { const a = lerp(0.35, 1.75, u), r = lerp(19, 14, u); return { pos: [PILE[0] + Math.sin(a) * r, lerp(6.2, 4.6, u), PILE[2] + Math.cos(a) * r], look: [PILE[0], 2.6, PILE[2]] }; } });
  // S6 mixing pit
  dir.add({ t0: T0(6), path: u => { const a = lerp(0.2, 1.4, u), r = lerp(11, 7.5, u); return { pos: [PIT[0] + Math.sin(a) * r, lerp(6.5, 4.2, u), PIT[2] + Math.cos(a) * r], look: [PIT[0], 1.2, PIT[2]] }; } });
  // S7 formwork rising
  dir.add({ t0: T0(7), path: (u, t) => { const y = Math.min(wallH(t), WH - 0.2), a = lerp(0.7, 0.12, u); const p = pol(R0 + lerp(7, 4.8, u), a, y + 2.4); const l = pol(R0 - 1.5, a - 0.13, y); return { pos: p, look: l }; } });
  // S8-S9 swing round, then look into the section
  const fA = WEDGE[0];
  const FC = V3(...pol(27, fA, 6.6)), NRM = V3(Math.cos(fA), 0, -Math.sin(fA)), RAD = V3(Math.sin(fA), 0, Math.cos(fA));
  const facePose = (d, sw) => { const n = NRM.clone().applyAxisAngle(V3(0, 1, 0), sw); return { pos: FC.clone().addScaledVector(n, d).addScaledVector(RAD, 2.5).setY(7.2), look: FC.clone().addScaledVector(RAD, 0.6) }; };
  dir.add({ t0: T0(8), path: (u, t) => {
    const tA = T0(9) + 0.9;
    if (t < tA) { const v = ease.inOut(clamp((t - T0(8)) / (tA - T0(8)))), a = lerp(1.95, 1.45, v), r = lerp(62, 38, v);
      const A = V3(Math.sin(a) * r, lerp(28, 10, v), Math.cos(a) * r), B = facePose(20, -0.12);
      const m = ease.inOut(clamp((v - 0.45) / 0.55));
      return { pos: A.lerp(B.pos, m).toArray(), look: V3(0, 6, 0).lerp(B.look, ease.inOut(clamp(v / 0.8))).toArray() }; }
    const v = clamp((t - tA) / (T1(9) + 0.15 - tA)), f = facePose(lerp(20, 14.5, v), lerp(-0.12, 0.1, v));
    return { pos: f.pos.toArray(), look: f.look.toArray() };
  } });
  // S10 windows up top, sweep down to the gate
  dir.add({ t0: T0(10), path: u => { const a = lerp(-1.05, -0.3, u), r = lerp(70, 43, u); return { pos: [Math.sin(a) * r, lerp(22, 4.5, u), Math.cos(a) * r], look: [lerp(-16, 0, u), lerp(10, 2.6, u), lerp(20, 27, u)] }; } });
  // S11 courtyard: down the galleries to the well
  dir.add({ t0: T0(11), path: u => { const a = lerp(2.4, 1.2, u); const r = lerp(9, 5, u); const p = [WELL[0] + Math.sin(a) * r, lerp(11.5, 2.4, u), WELL[2] + Math.cos(a) * r]; const la = a + Math.PI + 0.3; return { pos: p, look: [WELL[0] + Math.sin(la) * lerp(26, 4, u), lerp(8, 0.6, u), WELL[2] + Math.cos(la) * lerp(26, 4, u)] }; } });
  // S12 floors light up: tilt from kitchens to bedrooms
  dir.add({ t0: T0(12), path: u => { const a = lerp(3.5, 4.1, u); return { pos: [Math.sin(a) * 7, lerp(2.2, 8.5, u), Math.cos(a) * 7], look: pol(21, a + Math.PI - 0.1, lerp(1.8, 10.5, u)) }; } });
  // S13-S14 square vs round from above
  dir.add({ t0: T0(13), path: (u, t) => {
    const v = clamp((t - T_EVERY + 0.6) / 1.4), k = ease.inOut(v), a = lerp(0.6, 0.2, clamp((t - T0(13)) / (T1(14) - T0(13))));
    const sq = V3(SQ[0] + Math.sin(a) * 34, lerp(62, 50, clamp((t - T0(13)) / 3)), SQ[1] + Math.cos(a) * 34), rd = V3(Math.sin(a + 0.3) * 30, lerp(56, 48, v), Math.cos(a + 0.3) * 30);
    return { pos: sq.lerp(rd, k).toArray(), look: V3(SQ[0], 2, SQ[1]).lerp(V3(0, 4, 0), k).toArray() };
  } });
  // S15 Gus laps: camera in the courtyard tracking him
  dir.add({ t0: T0(15), path: (u, t) => { const p = pol(lerp(6.5, 8.5, u), gusA(t) - 0.5, 6.0); const g = pol(16.8, gusA(t) + 0.05, 7.6 - 1.2); return { pos: p, look: g }; } });
  // S16 earthquake: outside, at the crack, with shake
  dir.add({ t0: T0(16), path: (u, t) => {
    const a = lerp(CRA - 0.75, CRA - 0.2, u), r = lerp(66, 46, u);
    const q = t >= T_1918 - 0.1 ? Math.sin(clamp((t - T_1918 + 0.1) / 2.4) * Math.PI) : 0;
    const pos = [Math.sin(a) * r + Math.sin(t * 41) * 0.5 * q, lerp(15, 8, u) + Math.sin(t * 33) * 0.4 * q, Math.cos(a) * r];
    return { pos, look: pol(R0, CRA - 0.05, lerp(8, 7, u)) };
  } });
  // S17 golden-hour reveal over the cluster, ending near Gus's perch
  dir.add({ t0: T0(17), path: u => { const a = lerp(-0.6, 0.55, u), r = lerp(150, 70, u); return { pos: [Math.sin(a) * r, lerp(70, 34, u), Math.cos(a) * r], look: [lerp(-10, 0, u), lerp(6, 9, u), 0] }; } });
  // S18 final: move in toward Gus on the roof, Gus low in frame (below the caption band)
  const finalPose = q => {
    const b = PHG + lerp(0.95, 0.25, q), rc = lerp(13, 6.8, q), e = lerp(5.6, 3.0, q);
    const pos = GP.clone().add(V3(Math.sin(b) * rc, e, Math.cos(b) * rc));
    const alpha = Math.atan2(e, rc), pitch = alpha - THREE.MathUtils.degToRad(15);
    return { pos, look: V3(GP.x, pos.y - rc * Math.tan(pitch), GP.z) };
  };
  dir.add({ t0: T0(18), path: u => { const f = finalPose(ease.linear(u)); return { pos: f.pos.toArray(), look: f.look.toArray() }; } });

  // punches on punchlines + numbers
  dir.punch([T0(2), T_800, T0(8), at(/^two/, T0(9)), T_IRON, T0(13), T_1918, T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD labels + Next? bubble need the final camera of the frame
  on(t => {
    dir.apply(t); for (const a of pend.splice(0)) hudNow(...a);
    if (t >= T0(18) + 0.4) {
      const hp = GP.clone().add(V3(0, 1.6, 0)).project(camera);
      hud(nextB, camera, clamp(hp.x + 0.12, -0.7, 0.55), -0.38, 0.09, prog(t, T0(18) + 0.4, 0.4, ease.back));
    }
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T_800, T0(5) + 1.0, T_SOIL, T_STICKY, T_BAMBOO, T0(9) + 0.9, T0(10) + 1.4, T0(11) + 1.2, T0(12) + 0.15, T_GRAIN, T_BEDS, T0(13) + 0.3, T0(14) + 0.3, T_EVERY + 0.2, T0(15) + 1.4, T0(17) + 0.4, T0(18) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T_IRON + 0.3, type: 'thud' }, { t: T_1918, type: 'thud' }, { t: T0(8), type: 'ding' }, { t: T1(9) - 0.3, type: 'ding' });
  for (let k = 0; k < 10; k++) sfx.push({ t: T0(7) + 0.4 + k * 0.5, type: 'thud' });

  // exterior trees around the ring, kept off every camera path, the gate path, the site and the old village
  const camPts = [], sight = []; const fwd = V3(0, 0, 0);
  for (let t = 0; t < DUR; t += 0.1) { dir.apply(t); camPts.push(camera.position.clone()); camera.getWorldDirection(fwd); for (let k = 4; k <= 44; k += 4) sight.push(camera.position.clone().addScaledVector(fwd, k)); }
  const rX = rng(55); let nX = 0;
  for (let n = 0; n < 160 && nX < 46; n++) {
    const a = rX() * Math.PI * 2, d = 34 + rX() * 30, x = Math.sin(a) * d, z = Math.cos(a) * d, s = 1.3 + rX() * 0.9;
    if (Math.abs(x) < 7 && z > 0) continue;
    if (Math.hypot(x - PILE[0], z - PILE[2]) < 22 || Math.hypot(x - PIT[0], z - PIT[2]) < 12) continue;
    if (Math.hypot(x - SQ[0], z - SQ[1]) < 32) continue;
    if (camPts.some(p => Math.hypot(p.x - x, p.z - z) < 9 && p.y < 7 * s)) continue;
    if (sight.some(p => Math.hypot(p.x - x, p.z - z) < 4.5 && p.y < 4.2 * s)) continue;
    const tr = kit.tree(scene, [x, 0, z], s); trees.push(tr); nX++;
    tr.userData.exterior = true;
  }
  on(t => trees.forEach(tr => { if (tr.userData.exterior) tr.visible = t >= T0(5); }));
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`tulou: ${occ.length} occluders`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
