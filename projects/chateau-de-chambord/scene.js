// Chateau de Chambord: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Keep centred at the origin, south (courtyard, river, hunt) toward +z. Keep 44 m square, three 7 m storeys.
import { withFollow, instBoxes, hipGeo, liveLabel, colorPerson, horse, hound, deer, cart, house, doubleHelix } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  const K = 22, ST = 7, H = 21, AW = 4.5;               // keep half-size, storey, wall height, arm half-width
  const STONE = 0xf1e9d8, SLATE = 0x56616f;

  // =====================================================================================
  // world (everything that disappears for the soil cut-away)
  // =====================================================================================
  const world = new THREE.Group(); scene.add(world);
  kit.plane(world, [3200, 3200], 0x7fae62, [0, 0, 0]);                     // forest floor
  kit.plane(world, [300, 320], 0xa9d27f, [0, 0.03, 85]);                     // the clearing (meadow)
  kit.plane(world, [110, 150], 0xa9d27f, [190, 0.03, 60]);                   // village clearing
  kit.plane(world, [200, 14], 0xcdb48c, [130, 0.05, 82]);                    // road to the village
  kit.plane(world, [220, 8], 0xb79f78, [-250, 0.05, 150]);                   // hunting ride through the forest
  const water = (parent, w, d, x, z, y = 0.07) => { const m = kit.water(parent, [w, d], [x, y, z]); return m; };

  // the Cosson: a meandering strip of water south of the chateau
  const riverZ = x => 100 + 9 * Math.sin(x / 38);
  for (let x = -700; x < 700; x += 6) { const m = water(world, 6.6, 13, x + 3, riverZ(x + 3)); m.rotation.z = Math.atan((9 / 38) * Math.cos((x + 3) / 38)) * 0; }
  // marsh pools in the forest
  const rP = rng(31);
  for (let i = 0; i < 70; i++) {
    const x = -650 + rP() * 1300, z = -500 + rP() * 1100;
    if (Math.abs(x) < 150 && z > -70 && z < 245) continue;
    const m = new THREE.Mesh(new THREE.CircleGeometry(4 + rP() * 9, 10), kit.mat(P.water, { roughness: 0.35 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); m.receiveShadow = true; world.add(m);
  }
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(3 + i % 3, 10), kit.mat(P.water, { roughness: 0.35 })); m.rotation.x = -Math.PI / 2; m.position.set(-330 + i * 22, 0.06, 141 - (i % 2) * 3); world.add(m); }

  // forest: instanced oaks/pines
  const inClear = (x, z) => (Math.abs(x) < 150 && z > -75 && z < 245) || (x > 130 && x < 250 && z > -20 && z < 140) || (x < -140 && x > -720 && Math.abs(z - 150) < 6.5) || (x > 0 && x < 250 && Math.abs(z - 82) < 10);
  const rF = rng(7), trunks = [], crowns = [], pines = [];
  for (let i = 0; i < 9000 && trunks.length < 6200; i++) {
    const x = -760 + rF() * 1520, z = -620 + rF() * 1340;
    if (inClear(x, z)) continue;
    const s = 2.2 + rF() * 1.8;
    trunks.push({ p: [x, 1.6 * s / 2, z], s: [0.5 * s, 1.6 * s, 0.5 * s] });
    if (rF() < 0.3) pines.push({ p: [x, 1.4 * s + 2.4 * s, z], s: [2.2 * s, 4.8 * s, 2.2 * s], r: rF() * 3 });
    else crowns.push({ p: [x, 2.5 * s, z], s: [1.5 * s, 1.35 * s, 1.5 * s], r: rF() * 3 });
  }
  // a few close trees along the hunting ride, for the opening fly-by
  for (let x = -340; x < -140; x += 5.5) for (const side of [-1, 1]) {
    const z = 150 + side * (7.5 + rF() * 6), s = 2.4 + rF() * 1.2;
    if (side > 0 && rF() < 0.65) continue;
    trunks.push({ p: [x + rF() * 3, 1.6 * s / 2, z], s: [0.5 * s, 1.6 * s, 0.5 * s] });
    crowns.push({ p: [x + rF() * 3, 2.5 * s, z], s: [1.5 * s, 1.35 * s, 1.5 * s], r: rF() * 3 });
  }
  const forest = new THREE.Group(); world.add(forest);
  instBoxes(forest, kit.mat(P.trunk, { unique: true }), trunks, false, new THREE.CylinderGeometry(0.3, 0.5, 1, 6).translate(0, 0, 0));
  instBoxes(forest, kit.mat(0x5e9a4a, { unique: true }), crowns, true, new THREE.IcosahedronGeometry(1, 0));
  instBoxes(forest, kit.mat(0x4a7f45, { unique: true }), pines, true, new THREE.ConeGeometry(0.5, 1, 7));
  // low shrubs right beside the ride (foreground parallax in the hook)
  const shrubs = [];
  for (let x = -345; x < -140; x += 3.2) shrubs.push({ p: [x + rF() * 2, 0.5, 155.5 + rF() * 1.5], s: [1.6 + rF(), 1.0 + rF() * 0.8, 1.4], r: rF() * 3 });
  instBoxes(forest, kit.mat(0x6aa552, { unique: true }), shrubs, false, new THREE.IcosahedronGeometry(0.8, 0));

  // the village of Chambord to the east
  const village = new THREE.Group(); world.add(village);
  const rV = rng(19);
  for (let i = 0; i < 16; i++) house(kit, village, [150 + (i % 4) * 22 + rV() * 6, 0 + Math.floor(i / 4) * 30 + rV() * 6], 8 + rV() * 5, 6 + rV() * 3, 5 + rV() * 3, rV() < 0.5 ? 0 : Math.PI / 2);
  kit.box(village, [9, 12, 16], 0xf1ead9, [215, 0, 120]); const spire = new THREE.Mesh(new THREE.ConeGeometry(4, 16, 4), kit.mat(SLATE)); spire.position.set(215, 20, 114); spire.castShadow = true; village.add(spire);
  kit.box(village, [7, 12, 7], 0xf1ead9, [215, 0, 112]);
  const villagers = kit.crowd(village, 26, [150, 5, 235, 110], 0, 23);
  const carts = [cart(kit, world, 0x8a6a4a), cart(kit, world, 0x7a5a3f), cart(kit, world, 0x9a7a52)];

  // people in the meadow (masons, courtiers)
  const crowdM = kit.crowd(world, 34, [-60, 30, 60, 75], 0, 5);
  crowdM.forEach((p, n) => { if (n % 3 === 0) p.children[0].material = kit.mat([0x8a3b3b, 0x34507a, 0x6b4f8a][n % 3 === 0 ? (n / 3) % 3 : 0]); });

  // the hunt: a stag, hounds and riders
  const hunt = new THREE.Group(); world.add(hunt);
  const stag = deer(kit, hunt);
  const hounds = []; for (let i = 0; i < 7; i++) hounds.push(hound(kit, hunt, [0xd9c7a8, 0xf2efe8, 0x8a6a4a][i % 3]));
  const riderCols = [0x2f4f8f, 0x9b2c2c, 0x2f6b3f, 0x6b3f8f];
  const riders = riderCols.map((c, i) => horse(kit, hunt, [0x7a5538, 0x3d2a1e, 0xb08a5a, 0x5b4030][i], colorPerson(kit, hunt, [0, 0, 0], 1, c)));
  const huntPos = t => {          // leader position + heading
    if (t < T0(1)) return { x: -330 + 15 * t, z: 150, h: 0 };
    const w = 0.17, a = (t - T0(1)) * w;
    return { x: 20 + 80 * Math.cos(a), z: 165 + 30 * Math.sin(a), h: Math.atan2(-30 * Math.cos(a), -80 * Math.sin(a)) };
  };
  const huntAt = (t, lag) => {     // member `lag` metres behind the leader
    if (t < T0(1)) { const p = huntPos(t); return { x: p.x - lag, z: p.z, h: 0 }; }
    const a = (t - T0(1)) * 0.17 - lag / 60;
    return { x: 20 + 80 * Math.cos(a), z: 165 + 30 * Math.sin(a), h: Math.atan2(-30 * Math.cos(a), -80 * Math.sin(a)) };
  };

  // the flood (S10)
  const flood = kit.water(world, [1600, 1600], [0, -1, 0]);

  // =====================================================================================
  // the naive version: plain square tower with one corner stair
  // =====================================================================================
  const plain = new THREE.Group(); scene.add(plain);
  kit.box(plain, [44, H, 44], STONE, [0, 0, 0]);
  { const pw = [];
    for (let f = 0; f < 3; f++) for (let k = -3; k <= 3; k++) { const y = f * ST + 3.6, u = k * 6; pw.push({ p: [u, y, 22.1], s: [2.2, 3.2, 0.3] }, { p: [u, y, -22.1], s: [2.2, 3.2, 0.3] }, { p: [22.1, y, u], s: [0.3, 3.2, 2.2] }, { p: [-22.1, y, u], s: [0.3, 3.2, 2.2] }); }
    instBoxes(plain, kit.mat(0x3e4d5c, { roughness: 0.3 }), pw, false);
    for (let f = 1; f < 3; f++) kit.box(plain, [44.6, 0.5, 44.6], 0xfbf6ea, [0, f * ST - 0.3, 0]); }
  const plainRoof = new THREE.Mesh(hipGeo(0.4, 0.4), kit.mat(SLATE)); plainRoof.scale.set(45, 9, 45); plainRoof.position.y = H; plainRoof.castShadow = true; plain.add(plainRoof);
  // the narrow corner stair turret (later slides to the centre)
  const TX = -25, TZ = 25;
  const turret = new THREE.Group(); scene.add(turret); turret.position.set(TX, 0, TZ);
  const shellMat = kit.mat(STONE, { unique: true, transparent: true });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, H + 4, 16), shellMat); shell.position.y = (H + 4) / 2; shell.castShadow = true; turret.add(shell);
  for (let y = 2.5; y < H; y += 3.5) { const w = kit.box(turret, [1, 1.5, 0.3], 0x3e4d5c, [0, y, 3.2]); w.userData.win = true; }
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 6, 16), kit.mat(SLATE)); tRoof.position.y = H + 7; tRoof.castShadow = true; turret.add(tRoof);
  const narrow = new THREE.Group(); turret.add(narrow);
  const NP = 4.2, NPT = 14, nSteps = Math.round((H / NP) * NPT);
  {
    const geo = new THREE.BoxGeometry(2.3, 0.25, 0.9);
    const m = new THREE.InstancedMesh(geo, kit.mat(0xd8cdb6), nSteps), d = new THREE.Object3D();
    for (let i = 0; i < nSteps; i++) { const th = i / NPT * Math.PI * 2; d.position.set(Math.cos(th) * 1.6, i * NP / NPT + 0.12, -Math.sin(th) * 1.6); d.rotation.set(0, th, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
    narrow.add(m); kit.box(narrow, [0.5, H, 0.5], 0xd8cdb6, [0, 0, 0]);
  }
  const nPos = th => V3(Math.cos(th) * 1.9, th / (Math.PI * 2) * NP + 0.25, -Math.sin(th) * 1.9);
  const king = colorPerson(kit, narrow, [0, 0, 0], 1.4, 0x6b3fa0); kit.box(king, [0.42, 0.22, 0.42], 0xf2c14e, [0, 1.68, 0]);
  const servant = colorPerson(kit, narrow, [0, 0, 0], 1.35, 0x8a6a4a);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.35, 10), kit.mat(0x5b6470)); pot.position.set(0.4, 1.0, 0); servant.add(pot);
  const soup = []; for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), kit.mat(0xe8a23a)); s.visible = false; turret.add(s); soup.push(s); }
  const oops = kit.bubble(scene, 'Oops!', [0, 0, 0], 2.2); oops.visible = false;

  // =====================================================================================
  // the real chateau
  // =====================================================================================
  const chateau = new THREE.Group(); scene.add(chateau);
  const body = new THREE.Group(); chateau.add(body);        // grows from plan (S4) to full height (S5)
  const stoneMat = kit.mat(STONE, { unique: true });
  const winMat = kit.mat(0x3e4d5c, { unique: true, roughness: 0.3, emissive: 0xffa040, emissiveIntensity: 0 });
  const trimMat = kit.mat(0xfbf6ea, { unique: true });
  const slateMat = kit.mat(SLATE, { unique: true, roughness: 0.6 });
  kit.box(chateau, [47, 0.6, 47], 0xd9cfbd, [0, -0.3, 0]);                   // ground floor slab / plinth

  // four apartment quarters (quadrants) with windows on their outer faces
  const quads = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const g = new THREE.Group(); body.add(g);
    const c = (AW + K) / 2, w = K - AW;
    kit.box(g, [w, H, w], 0, [sx * c, 0, sz * c], { material: stoneMat });
    const wins = [], trims = [];
    for (let f = 0; f < 3; f++) for (let k = -1; k <= 1; k++) {
      const y = f * ST + 3.6, u = c + k * 5.2;
      wins.push({ p: [sx * (K + 0.12), y, sz * u], s: [0.3, 3.4, 1.8] }, { p: [sx * u, y, sz * (K + 0.12)], s: [1.8, 3.4, 0.3] });
      trims.push({ p: [sx * (K + 0.05), y, sz * u], s: [0.3, 4.2, 2.6] }, { p: [sx * u, y, sz * (K + 0.05)], s: [2.6, 4.2, 0.3] });
    }
    for (let f = 1; f <= 3; f++) trims.push({ p: [sx * (K + 0.2), f * ST - 0.2, sz * c], s: [0.4, 0.5, w] }, { p: [sx * c, f * ST - 0.2, sz * (K + 0.2)], s: [w, 0.5, 0.4] });
    instBoxes(g, trimMat, trims, false); instBoxes(g, winMat, wins, false);
    quads.push({ g, sx, sz });
  }
  // the four arms of the Greek cross: floor slabs (vestibules) + end facades with doors
  const arms = [];
  for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const g = new THREE.Group(); body.add(g);
    const len = K - 5.4, c = 5.4 + len / 2;
    for (const y of [ST, 2 * ST, H]) kit.box(g, ax ? [len, 0.6, 9] : [9, 0.6, len], 0, [ax * c, y - 0.6, az * c], { material: stoneMat });
    const fw = ax ? [0.8, H, 9] : [9, H, 0.8];
    kit.box(g, fw, 0, [ax * K, 0, az * K], { material: stoneMat });
    kit.box(g, ax ? [0.4, 5.5, 3.6] : [3.6, 5.5, 0.4], 0x4a3a2a, [ax * (K + 0.3), 0, az * (K + 0.3)]);
    const wins = [];
    for (let f = 1; f < 3; f++) wins.push({ p: [ax * (K + 0.3), f * ST + 3.6, az * (K + 0.3)], s: ax ? [0.3, 3.4, 2.4] : [2.4, 3.4, 0.3] });
    instBoxes(g, winMat, wins, false);
    arms.push({ g, ax, az });
  }
  // the gold "plus sign" shown in the plan beat
  const plus = new THREE.Group(); scene.add(plus);
  const plusMat = kit.mat(0xf2c14e, { unique: true, emissive: 0xf2a010, emissiveIntensity: 0.35 });
  const plusX = kit.box(plus, [44, 0.4, 9], 0, [0, 0.5, 0], { material: plusMat }), plusZ = kit.box(plus, [9, 0.4, 44], 0, [0, 0.5, 0], { material: plusMat });

  // corner towers
  const towers = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * K, 0, sz * K); chateau.add(g);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, H, 20), stoneMat); cyl.position.y = H / 2; cyl.castShadow = cyl.receiveShadow = true; g.add(cyl);
    const wins = [], trims = [];
    const a0 = Math.atan2(sz, sx);
    for (let f = 0; f < 3; f++) for (let k = -2; k <= 2; k++) {
      const a = a0 + k * 0.55;
      wins.push({ p: [Math.cos(a) * 8.05, f * ST + 3.6, Math.sin(a) * 8.05], s: [1.6, 3.2, 0.3], r: -a + Math.PI / 2 });
      trims.push({ p: [Math.cos(a) * 7.98, f * ST + 3.6, Math.sin(a) * 7.98], s: [2.4, 4.0, 0.3], r: -a + Math.PI / 2 });
    }
    instBoxes(g, trimMat, trims, false); instBoxes(g, winMat, wins, false);
    for (let f = 1; f <= 3; f++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(8.25, 8.25, 0.5, 20), trimMat); r.position.y = f * ST - 0.2; g.add(r); }
    const cone = new THREE.Mesh(new THREE.ConeGeometry(8.6, 13, 20), slateMat); cone.position.y = H + 6.5; cone.castShadow = true; g.add(cone);
    const lt = new THREE.Group(); lt.position.y = H + 11; g.add(lt);
    kit.box(lt, [1.8, 3.5, 1.8], 0, [0, 0, 0], { material: trimMat });
    const lc = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 8), slateMat); lc.position.y = 5; lt.add(lc);
    towers.push({ g, sx, sz });
  }

  // roofs over the quarters (hip roofs + dormers) and the terrace balustrades over the arms
  const roofs = [];
  for (const q of quads) {
    const g = new THREE.Group(); chateau.add(g);
    const c = (AW + K) / 2, w = K - AW;
    const r = new THREE.Mesh(hipGeo(0.45, 0.12), slateMat); r.scale.set(w, 9, w); r.position.set(q.sx * c, H, q.sz * c); r.castShadow = true; g.add(r);
    for (const k of [-1, 1]) {
      const dx = q.sx * c + k * 4, dz = q.sz * (K - 2.2);
      kit.box(g, [2.6, 3.4, 1.6], 0, [dx, H, dz], { material: trimMat });
      const dr = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.6, 4), slateMat); dr.position.set(dx, H + 4.7, dz); dr.rotation.y = Math.PI / 4; g.add(dr);
    }
    roofs.push({ g, q });
  }
  const balus = new THREE.Group(); chateau.add(balus);
  for (const a of arms) for (const s of [-1, 1]) {
    const len = K - 5.4, c = 5.4 + len / 2;
    kit.box(balus, a.ax ? [len, 1.1, 0.3] : [0.3, 1.1, len], 0, [a.ax * c + (a.ax ? 0 : s * 4.4), H, a.az * c + (a.az ? 0 : s * 4.4)], { material: trimMat });
  }
  for (const a of arms) kit.box(balus, a.ax ? [0.3, 1.1, 9] : [9, 1.1, 0.3], 0, [a.ax * (K - 0.2), H, a.az * (K - 0.2)], { material: trimMat });

  // chimneys (pop up in S14), each with slate inlay diamonds; smoke puffs
  const chims = [];
  const inlayMat = kit.mat(0x3b4552, { unique: true });
  const chimney = (parent, x, z, h, owner) => {
    const g = new THREE.Group(); g.position.set(x, H, z); parent.add(g);
    kit.box(g, [1.7, h, 1.3], 0, [0, 0, 0], { material: trimMat });
    kit.box(g, [2.3, 0.6, 1.9], 0, [0, h, 0], { material: trimMat });
    kit.box(g, [1.2, 0.8, 0.8], 0, [0, h + 0.6, 0], { material: trimMat });
    for (let y = h - 3; y > 3; y -= 2.6) for (const s of [1, -1]) { const d = kit.box(g, [0.75, 0.75, 0.1], 0, [0, y, s * 0.66], { material: inlayMat, center: true }); d.rotation.z = Math.PI / 4; }
    g.userData = { h, owner, top: V3(x, H + h + 1.4, z) };
    chims.push(g); return g;
  };
  for (const r of roofs) { const c = (AW + K) / 2, q = r.q; for (const [ox, oz] of [[6, 6], [-6, 6], [6, -6], [-6, -6], [0, 0]]) chimney(chateau, q.sx * c + ox, q.sz * c + oz, 13, `q${q.sx}${q.sz}`); }
  for (const tw of towers) { const a0 = Math.atan2(tw.sz, tw.sx); for (const k of [-0.8, 0.8]) chimney(chateau, tw.sx * K + Math.cos(a0 + k) * 4.6, tw.sz * K + Math.sin(a0 + k) * 4.6, 15, `t${tw.sx}${tw.sz}`); }
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xdedede, transparent: true, opacity: 0.55, roughness: 1, depthWrite: false });
  const smoke = [];
  chims.forEach((c, i) => { for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), smokeMat); m.visible = false; scene.add(m); smoke.push({ m, c, ph: (i * 0.37 + k * 0.5) % 1 }); } });

  // ---------- the double-helix staircase at the centre ----------
  const COL_A = 0xd9644a, COL_B = 0x4f8fd6, COL_S = 0xece3cf;
  const hx = doubleHelix(kit, body, { rIn: 1.4, rOut: 4.3, pitch: ST, turns: 4, perTurn: 22, colA: COL_A, colB: COL_B });
  const colA = new THREE.Color(), colB = new THREE.Color();
  const climbA = colorPerson(kit, hx.group, [0, 0, 0], 1.6, 0xd23a2a), climbB = colorPerson(kit, hx.group, [0, 0, 0], 1.6, 0x2a5fd2);
  climbA.children[1].material = climbA.children[0].material; climbB.children[1].material = climbB.children[0].material;
  const hiA = kit.bubble(scene, 'Hi!', [0, 0, 0], 1.5), hiB = kit.bubble(scene, 'Hey!', [0, 0, 0], 1.5);
  // lantern tower on top of the stair (S18) + the light shaft down the core
  const lantern = new THREE.Group(); lantern.position.y = hx.H; chateau.add(lantern);
  {
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; kit.box(lantern, [0.9, 7, 0.9], 0, [Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6], { material: trimMat }); }
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 1.2, 16), trimMat); ring.position.y = 7.6; lantern.add(ring);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.0, 4.5, 16), slateMat); dome.position.y = 10.4; dome.castShadow = true; lantern.add(dome);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; kit.box(lantern, [0.5, 4, 0.5], 0, [Math.cos(a) * 1.4, 12.6, Math.sin(a) * 1.4], { material: trimMat }); }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.2, 12), slateMat); cap.position.y = 18.2; lantern.add(cap);
    kit.box(lantern, [0.35, 2.6, 0.35], 0xf2c14e, [0, 19.6, 0]); kit.box(lantern, [1.6, 0.35, 0.35], 0xf2c14e, [0, 21.2, 0]);
  }
  const LANTERN_TOP = hx.H + 22.3;
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.6, hx.H + 8, 16, 1, true), beamMat); beam.position.y = (hx.H + 8) / 2; beam.renderOrder = 5; chateau.add(beam);
  const lblLantern = kit.label(scene, 'LANTERN', [0, hx.H + 26, 0], 3.2); lblLantern.visible = false;

  // the outer enclosure (wings + corner towers) that completes the chateau for the reveal
  const encl = new THREE.Group(); scene.add(encl); encl.visible = false;
  {
    const W = 12, h = 14, Z0 = -14, Z1 = 70, X = 80;
    const wing = (x0, z0, x1, z1) => {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = Math.abs(x1 - x0) || W, lz = Math.abs(z1 - z0) || W;
      kit.box(encl, [lx, h, lz], 0, [cx, 0, cz], { material: stoneMat });
      const r = new THREE.Mesh(hipGeo(lx > lz ? 0.9 : 0.15, lx > lz ? 0.15 : 0.9), slateMat); r.scale.set(lx, 6, lz); r.position.set(cx, h, cz); r.castShadow = true; encl.add(r);
      const wins = []; const along = lx > lz;
      for (let u = -(along ? lx : lz) / 2 + 3; u < (along ? lx : lz) / 2 - 2; u += 5) for (const y of [3.2, 9.6]) for (const s of [-1, 1]) wins.push({ p: along ? [cx + u, y, cz + s * (lz / 2 + 0.1)] : [cx + s * (lx / 2 + 0.1), y, cz + u], s: along ? [1.8, 3, 0.3] : [0.3, 3, 1.8] });
      instBoxes(encl, winMat, wins, false);
    };
    wing(-X, Z0, -30, Z0); wing(30, Z0, X, Z0);
    wing(-X, Z0, -X, Z1); wing(X, Z0, X, Z1);
    wing(-X, Z1, -8, Z1); wing(8, Z1, X, Z1);
    for (const [x, z] of [[-X, Z0], [X, Z0], [-X, Z1], [X, Z1]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, h + 2, 18), stoneMat); c.position.set(x, (h + 2) / 2, z); c.castShadow = true; encl.add(c);
      const cn = new THREE.Mesh(new THREE.ConeGeometry(9.6, 12, 18), slateMat); cn.position.set(x, h + 8, z); cn.castShadow = true; encl.add(cn);
    }
    kit.plane(encl, [148, 72], 0xe6dcc8, [0, 0.08, 34]);
  }

  // =====================================================================================
  // soil cut-away (S11-S12): a floating diorama of the ground under the keep
  // =====================================================================================
  const dio = new THREE.Group(); scene.add(dio); dio.visible = false;
  const DS = 120, IN = 64;
  kit.box(dio, [DS, 9, DS], 0x8d8f93, [0, -16, 0]);                                     // hard ground
  const mudMat = kit.mat(0x6b4a2e, { unique: true }), grassMat = kit.mat(0x8cc068, { unique: true });
  for (const [x, z, w, d] of [[0, -(IN / 2 + (DS - IN) / 4), DS, (DS - IN) / 2], [0, IN / 2 + (DS - IN) / 4, DS, (DS - IN) / 2], [-(IN / 2 + (DS - IN) / 4), 0, (DS - IN) / 2, IN], [IN / 2 + (DS - IN) / 4, 0, (DS - IN) / 2, IN]]) {
    kit.box(dio, [w, 6.4, d], 0, [x, -7, z], { material: mudMat });
    kit.box(dio, [w, 0.6, d], 0, [x, -0.6, z], { material: grassMat });
  }
  const chunks = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const g = new THREE.Group(); g.position.set(-IN / 2 + 8 + i * 16, -7, -IN / 2 + 8 + j * 16); dio.add(g);
    kit.box(g, [15.6, 6.4, 15.6], 0, [0, 0, 0], { material: mudMat }); kit.box(g, [15.6, 0.6, 15.6], 0, [0, 6.4, 0], { material: grassMat });
    chunks.push({ g, home: g.position.clone(), i, j });
  }
  const fGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const found = new THREE.Mesh(fGeo, kit.mat(0xe3d9c4)); found.scale.set(60, 7, 60); found.position.y = -7; found.castShadow = found.receiveShadow = true; dio.add(found);
  const lblMud = kit.label(scene, 'SOFT MUD', [0, -3.6, DS / 2 + 1], 3.0); lblMud.visible = false;
  const lblRock = kit.label(scene, 'HARD GROUND', [0, -11.8, DS / 2 + 1], 3.0); lblRock.visible = false;

  // =====================================================================================
  // more props: snow + courtiers (S13), terrace courtiers (S16), Leonardo labels, counter, wall loop, titles, Gus
  // =====================================================================================
  const courtCols = [0x8a3b3b, 0x34507a, 0x6b4f8a, 0x2f6b3f, 0xb07a2a, 0x7a2f5a];
  const door = []; for (let i = 0; i < 6; i++) door.push(colorPerson(kit, world, [-4.5 + i * 1.8, 0, 26.5 + (i % 2) * 2.2], 1.1, courtCols[i]));
  const brrr = kit.bubble(scene, 'Brrr!', [-1, 3.4, 27.5], 1.6); brrr.visible = false;
  const snow = new THREE.Group(); scene.add(snow); snow.visible = false;
  const rS = rng(77), flakes = [];
  for (let i = 0; i < 220; i++) { const m = kit.box(snow, [0.32, 0.32, 0.32], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; flakes.push({ m, x: -16 + rS() * 32, y: rS() * 20, z: 18 + rS() * 30, v: 1.6 + rS() * 1.4 }); }
  const terrace = []; for (let i = 0; i < 5; i++) { const p = colorPerson(kit, chateau, [-3.2 + i * 1.6, H, 18.4 + (i % 2) * 1.3], 1.0, courtCols[i]); terrace.push(p); }

  const lblLeo = kit.label(scene, 'LEONARDO DA VINCI?', [0, 0, 0], 1.2); lblLeo.visible = false;
  const lblDeb = kit.label(scene, 'ATTRIBUTION DEBATED', [0, 0, 0], 0.85, { color: '#ffe08a' }); lblDeb.visible = false;
  const lblCosson = kit.label(scene, 'THE COSSON FLOODS', [10, 13, 42], 2.6); lblCosson.visible = false;
  const counter = liveLabel(scene, [0, 47, 0], 7, { maxChars: 4 }); counter.visible = false;

  // the 32 km wall: an ellipse of wall segments drawn around the forest
  const wallG = new THREE.Group(); scene.add(wallG);
  const WRX = 330, WRZ = 280, WCZ = 60, NW = 120, wallSegs = [];
  for (let i = 0; i < NW; i++) {
    const a0 = i / NW * Math.PI * 2 + Math.PI / 2, a1 = (i + 1) / NW * Math.PI * 2 + Math.PI / 2;
    const A = V3(Math.cos(a0) * WRX, 0, WCZ + Math.sin(a0) * WRZ), B = V3(Math.cos(a1) * WRX, 0, WCZ + Math.sin(a1) * WRZ);
    const len = A.distanceTo(B);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len + 0.3, 10, 5).translate(len / 2, 5, 0), kit.mat(0xe6dcc6));
    m.position.copy(A); m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x); m.castShadow = true; m.visible = false; wallG.add(m); wallSegs.push(m);
  }
  const lbl32 = kit.label(scene, '32 KM OF WALL', [0, 60, WCZ + WRZ], 38); lbl32.visible = false;
  const lbl72 = kit.label(scene, "KING'S STAY: 72 DAYS", [0, 80, 0], 40, { color: '#ffe08a' }); lbl72.visible = false;

  const title = kit.label(scene, 'CHÂTEAU DE CHAMBORD', [0, 100, 0], 14); title.visible = false;
  const sub = kit.label(scene, 'Loire Valley · from 1519', [0, 80, 0], 8); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;

  // Gus: hops chimney to chimney on the south-west quarter, comes out sooty
  const gus = kit.pigeon(scene, 2.4); gus.visible = false;
  const sootMat = kit.mat(0x2b2b2e, { unique: true }), gusOrig = new Map();
  gus.traverse(o => { if (o.isMesh) gusOrig.set(o, o.material); });
  const setSoot = on_ => gusOrig.forEach((m, o) => { const eye = o.geometry.parameters && o.geometry.parameters.radius === 0.06; o.material = on_ && !eye ? sootMat : m; });
  const gc = (AW + K) / 2;
  const gusChims = [[gc + 6, gc + 6], [gc - 6, gc + 6], [gc - 6, gc - 6], [gc + 6, gc - 6]].map(([ox, oz]) => chims.find(c => Math.abs(c.position.x - (-ox)) < 0.1 && Math.abs(c.position.z - oz) < 0.1)).filter(Boolean);
  const sootPuff = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x333336, { unique: true, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); sootPuff.push(m); }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => re.test(w.w) && w.s >= after) || {}).s;
  const tNever = at(/^never/i, T0(8)) ?? T0(8) + 2.8;
  const t282 = at(/^282/, T0(14)) ?? T0(14) + 1.2, t32 = at(/^32/, T0(19)) ?? T0(19) + 1.5, t72 = at(/^72/, T0(19)) ?? T0(19) + 4;
  const tSoot = T0(17) + D(17) * 0.78;
  const cutOn = t => (t >= T0(6) && t < T0(10)) || (t >= T0(18) && t < T0(19));

  // climbers on the double helix (S8-S9)
  const climbTheta = t => 0.6 + 1.15 * Math.max(0, t - T0(7) - 1.2);
  const camHelix = t => {                      // S8-S9 follow shot, also used to place the Leonardo labels
    const u = clamp((t - T0(8)) / (T0(10) - T0(8)));
    const yA = hx.pos(0, climbTheta(t)).y;
    const ph = lerp(0.35, 1.25, u), R = lerp(15, 12.5, u);
    return { pos: [Math.cos(ph) * R, yA + 3.2, Math.sin(ph) * R], look: [0, yA + 2.6, 0] };
  };

  // =====================================================================================
  // timeline
  // =====================================================================================
  const day = new THREE.Color(0xfff6e8), icy = new THREE.Color(0xa8c8ff);
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const fx = t < T0(1) ? huntPos(t).x : 0, fz = t < T0(1) ? 150 : (t >= T0(19) && t < T0(20) ? 60 : 20);
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + (t >= T0(20) ? 120 * prog(t, T0(20) - 0.3, 1.6) : 0), t >= T0(20) ? 200 - 140 * prog(t, T0(20) - 0.3, 1.6) : 200, fz + 140);
    if (t < T0(20) - 0.3) { const k = t >= T0(13) && t < T0(14) ? prog(t, T0(13), 0.6) * (1 - prog(t, T0(14) - 0.3, 0.3)) : 0; sun.color.copy(day).lerp(icy, k); }
    scene.fog.near = t >= T0(19) && t < T0(20) ? 700 : 260; scene.fog.far = t >= T0(19) && t < T0(20) ? 2400 : 900;

    const diorama = t >= T0(11) && t < T0(13);
    world.visible = !diorama; dio.visible = diorama;

    // ---- hunt ----
    hunt.visible = t < T0(19);
    const L = huntPos(t);
    stag.position.set(L.x, 0, L.z); stag.rotation.y = L.h; stag.userData.run(t);
    hounds.forEach((h, i) => { const p = huntAt(t, 4 + i * 1.3); h.position.set(p.x, 0, p.z + ((i % 3) - 1) * 1.6); h.rotation.y = p.h; h.userData.run(t + i); });
    riders.forEach((r, i) => { const p = huntAt(t, 11 + i * 3.4); r.position.set(p.x, 0, p.z + (i % 2 ? 1.4 : -1.4)); r.rotation.y = p.h; r.userData.run(t + i * 0.3); });
    // ---- carts, meadow people, villagers ----
    carts.forEach((c, i) => { const u = ((t * 0.045 + i / 3) % 1), x = u < 0.5 ? lerp(40, 230, u * 2) : lerp(230, 40, (u - 0.5) * 2); c.position.set(x, 0, 82 + (u < 0.5 ? -2.6 : 2.6)); c.rotation.y = u < 0.5 ? 0 : Math.PI; c.userData.run(t); });
    crowdM.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const v = (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25); p.position.x = -60 + ((((x0 + 60) + t * v) % 120) + 120) % 120; p.rotation.y = v > 0 ? 0 : Math.PI; p.visible = !(t >= T0(13) && t < T0(14)); });
    villagers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 150 + (((x0 - 150) + t * (n % 2 ? 1.2 : -1.2)) % 85 + 85) % 85; });

    // ---- flood (S10) ----
    const fl = prog(t, T0(10) + 0.2, 1.4) * (1 - prog(t, T0(13), 0.8));
    flood.position.y = lerp(-1, 0.35, fl); flood.visible = fl > 0.01;
    showPop(lblCosson, t, T0(10) + 0.6, T0(11));

    // ---- naive tower + narrow stair (S1-S4) ----
    const rise = prog(t, T0(1) + 0.15, 1.5, ease.out);
    plain.visible = t >= T0(1) && t < T0(4); plain.scale.y = Math.max(0.001, rise);
    turret.visible = t >= T0(1) + 1.2 && t < T0(5) + 0.3;
    if (turret.visible) {
      const k = t < T0(4) ? prog(t, T0(1) + 1.2, 0.5, ease.back) : 1;
      turret.scale.set(Math.max(0.01, k), Math.max(0.01, k * (t >= T0(4) ? Math.max(0.15, 1 - prog(t, T0(4) + 1.6, 0.8)) : 1)), Math.max(0.01, k));
      const slide = prog(t, T0(4) + 0.3, 1.4);
      turret.position.set(lerp(TX, 0, slide), 0, lerp(TZ, 0, slide));
    }
    const xr = t >= T0(3) && t < T0(5) ? prog(t, T0(3), 0.4) : 0;
    shellMat.opacity = 1 - 0.8 * xr; shellMat.depthWrite = xr < 0.5; shell.castShadow = xr < 0.5;
    turret.children.forEach(o => { if (o.userData.win) o.visible = xr < 0.5; });
    narrow.visible = xr > 0.2;
    // king climbs, servant descends, they collide at tHit
    const tHit = T0(3) + 1.9;
    const thMeet = 2.4 * Math.PI;
    const dk = t < tHit ? (t - tHit) * 2.4 : -Math.sin(clamp((t - tHit) / 0.35) * Math.PI) * 0.5;
    const kp = nPos(thMeet - 0.55 + dk), sp = nPos(thMeet + 0.55 - dk);
    king.position.copy(kp); king.rotation.y = thMeet; servant.position.copy(sp); servant.rotation.y = thMeet + Math.PI;
    king.rotation.z = t > tHit ? Math.sin((t - tHit) * 18) * 0.12 * (1 - prog(t, tHit, 1.2)) : 0;
    servant.rotation.z = t > tHit ? -Math.sin((t - tHit) * 18) * 0.15 * (1 - prog(t, tHit, 1.2)) : 0;
    pot.visible = t < tHit + 0.05;
    soup.forEach((s, i) => { const u = t - tHit; s.visible = narrow.visible && u > 0 && u < 1.6; if (!s.visible) return; const a = i / soup.length * Math.PI * 2; s.position.set(sp.x + Math.cos(a) * u * 2.2, sp.y + 1.1 + u * 3 - 4.9 * u * u * 0.9, sp.z + Math.sin(a) * u * 2.2); });
    oops.position.set(TX + kp.x + 0.6, kp.y + 2.6, TZ + kp.z + 1.6); showPop(oops, t, tHit + 0.1, T0(4));

    // ---- the real chateau: plan (S4) -> full height (S5) ----
    const chOn = t >= T0(4);
    chateau.visible = chOn;
    const grow = t < T0(5) ? 0 : prog(t, T0(5) + 0.9, 2.0, ease.out);
    body.scale.y = Math.max(0.001, lerp(0.08, 1, grow));
    const armK = prog(t, T0(4) + 1.2, 1.6, ease.out);
    plus.visible = t >= T0(4) + 1.1 && t < T0(5) + 1.6;
    plusX.scale.x = Math.max(0.01, armK); plusZ.scale.z = Math.max(0.01, armK);
    plusMat.emissiveIntensity = 0.3 + 0.3 * Math.sin(t * 6);
    quads.forEach((q, n) => { q.g.visible = chOn && !(cutOn(t) && q.sx > 0 && q.sz > 0); const k = t < T0(5) ? prog(t, T0(4) + 2.0 + n * 0.15, 0.5, ease.back) : 1; q.g.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
    arms.forEach(a => { a.g.visible = grow > 0.05 && !(cutOn(t) && (a.ax > 0 || a.az > 0)); });
    towers.forEach((tw, n) => { tw.g.visible = t >= T0(5) + 0.15 + n * 0.22 && !(cutOn(t) && tw.sx > 0 && tw.sz > 0); if (tw.g.visible && t < T0(6)) pop(tw.g, t, T0(5) + 0.15 + n * 0.22, 0.5); else tw.g.scale.set(1, 1, 1); if (t < T0(5) + 2.9) tw.g.scale.y *= lerp(0.08, 1, grow); });
    const roofOn = t >= T0(5) + 2.4;
    roofs.forEach(r => { r.g.visible = roofOn && !(cutOn(t) && r.q.sx > 0 && r.q.sz > 0); r.g.position.y = roofOn ? 0 : -H; });
    balus.visible = roofOn;
    hx.group.visible = t >= T0(5) + 0.1;
    // helix: one spiral, then the second one twists in (S7); colours fade back to stone after S9
    const kB = t < T0(7) ? 0 : prog(t, T0(7) + 0.3, D(7) - 0.5, ease.inOut);
    hx.setReveal(1, kB);
    const cTo = prog(t, T0(10), 0.8);
    colA.setHex(COL_A).lerp(new THREE.Color(COL_S), t < T0(7) ? 1 - 0 * cTo : cTo); colB.setHex(COL_B).lerp(new THREE.Color(COL_S), cTo);
    if (t < T0(7)) colA.setHex(COL_S).lerp(new THREE.Color(COL_A), prog(t, T0(6), 0.6));
    hx.a.material.color.copy(colA); hx.b.material.color.copy(colB);
    hx.cage.visible = true;
    // climbers
    const climbOn = t >= T0(7) + 1.0 && t < T0(10);
    climbA.visible = climbB.visible = climbOn;
    if (climbOn) {
      const th = climbTheta(t);
      const pa = hx.pos(0, th, 2.9), pb = hx.pos(1, th, 2.9);
      climbA.position.copy(pa); climbB.position.copy(pb);
      climbA.rotation.y = th + Math.PI; climbB.rotation.y = th; climbA.position.y += Math.abs(Math.sin(t * 9)) * 0.12; climbB.position.y += Math.abs(Math.sin(t * 9 + 1)) * 0.12;
    }
    const pa = climbA.position, pb = climbB.position;
    hiA.position.set(pa.x * 1.0, pa.y + 2.5, pa.z); hiB.position.set(pb.x, pb.y + 2.5, pb.z);
    showPop(hiA, t, T0(8) + 0.9, T0(9)); showPop(hiB, t, T0(8) + 1.6, T0(9));
    // Leonardo labels, placed in front of the S8-S9 follow camera
    if (t >= T0(9) && t < T0(10)) {
      const c = camHelix(t), cp = V3(...c.pos), lk = V3(...c.look), dir = lk.clone().sub(cp).normalize();
      const base = cp.clone().addScaledVector(dir, 11);
      lblLeo.position.copy(base).add(V3(0, 3.6, 0)); lblDeb.position.copy(base).add(V3(0, 1.95, 0));
    }
    showPop(lblLeo, t, T0(9) + 1.4, T0(10)); showPop(lblDeb, t, T0(9) + 2.0, T0(10));

    // ---- swamp wobble (S10) + lift onto the foundation (S12) ----
    const wob = t >= T0(10) && t < T0(11) ? Math.sin((t - T0(10)) * 6) * 0.025 * prog(t, T0(10) + 0.8, 0.8) : 0;
    chateau.rotation.z = wob; chateau.rotation.x = wob * 0.6;
    const lift = prog(t, T0(12), D(12) * 0.25, ease.out) * (1 - prog(t, T0(12) + D(12) * 0.72, D(12) * 0.26, ease.inOut));
    chateau.position.y = (t >= T0(10) && t < T0(11) ? -0.8 * prog(t, T0(10) + 0.8, 1.5) : 0) + 16 * lift;
    chunks.forEach((c, n) => {
      const t0 = T0(12) + D(12) * 0.18 + ((c.i + c.j * 4) % 16) * 0.05;
      const k = prog(t, t0, 0.6, ease.in);
      const out = V3(c.home.x, 0, c.home.z).normalize().multiplyScalar(40 * k);
      c.g.position.set(c.home.x + out.x, c.home.y + 30 * k, c.home.z + out.z + 20 * k);
      c.g.rotation.set(k * 1.5, k * 2, 0); c.g.visible = k < 0.98;
    });
    found.scale.y = Math.max(0.01, 7 * prog(t, T0(12) + D(12) * 0.45, D(12) * 0.3, ease.out)); found.visible = t >= T0(12) + D(12) * 0.45;
    showPop(lblMud, t, T0(11) + 0.15, T0(12) + D(12) * 0.25); showPop(lblRock, t, T0(11) + 0.45, T0(13));

    // ---- cold (S13) ----
    snow.visible = t >= T0(13) && t < T0(14);
    if (snow.visible) flakes.forEach((f, i) => { const y = ((f.y - (t - T0(13)) * f.v) % 20 + 20) % 20; f.m.position.set(f.x + Math.sin(t * 2 + i) * 0.5, y, f.z); });
    door.forEach((p, i) => { p.visible = t >= T0(13) && t < T0(14); p.position.x = -4.5 + i * 1.8 + Math.sin(t * 40 + i) * 0.06; });
    showPop(brrr, t, T0(13) + 0.6, T0(14));

    // ---- fireplaces + chimneys (S14) ----
    winMat.emissiveIntensity = t >= T0(14) ? 0.9 * prog(t, T0(14) + 0.1, 0.6) * (t < T0(20) ? 1 : 0.8) : 0;
    chims.forEach((c, i) => {
      const cutHide = cutOn(t) && (c.userData.owner === 'q11' || c.userData.owner === 't11');
      const t0 = T0(14) + 0.3 + (i / chims.length) * (D(14) - 0.9);
      c.visible = t >= t0 && !cutHide && !diorama; if (c.visible) { const k = prog(t, t0, 0.35, ease.back); c.scale.set(1, Math.max(0.01, k), 1); }
    });
    smoke.forEach(s => {
      const on_ = s.c.visible && t >= T0(14) + 1.0 && !(t >= T0(17) && t < T0(19));
      s.m.visible = on_; if (!on_) return;
      const u = (t * 0.45 + s.ph) % 1, top = s.c.userData.top;
      s.m.position.set(top.x + u * 2.5, chateau.position.y + top.y + u * 7, top.z + u * 1.2); s.m.scale.setScalar(0.6 + u * 1.6);
    });
    vis(counter, t, T0(14) + 0.2, T0(15));
    if (counter.visible) { counter.userData.set(String(Math.round(282 * clamp((t - (T0(14) + 0.3)) / Math.max(0.3, t282 - T0(14) - 0.1))))); pop(counter, t, T0(14) + 0.2); }

    // ---- terrace courtiers (S15-S16) ----
    terrace.forEach((p, i) => { p.visible = t >= T0(15) && t < T0(17); p.rotation.y = -Math.PI / 2 + Math.sin(t * 1.5 + i) * 0.4; p.position.y = H + Math.abs(Math.sin(t * 5 + i)) * 0.08; });

    // ---- lantern + light shaft (S18) ----
    const lk = prog(t, T0(18) + 0.4, 1.6, ease.out);
    lantern.visible = t >= T0(18) + 0.4; lantern.scale.set(1, Math.max(0.01, lk), 1);
    beamMat.opacity = t >= T0(18) && t < T0(19) ? 0.55 * prog(t, T0(18) + 1.8, 1.2) * (0.85 + 0.15 * Math.sin(t * 5)) : 0; beam.visible = beamMat.opacity > 0.01;
    showPop(lblLantern, t, T0(18) + 1.6, T0(19));

    // ---- the wall (S19) + enclosure ----
    encl.visible = t >= T0(19);
    const wk = prog(t, T0(19) + 0.3, D(19) * 0.55, ease.inOut);
    wallSegs.forEach((m, i) => { const k = clamp(wk * NW - i); m.visible = k > 0.01; m.scale.x = Math.max(0.01, k); });
    wallG.visible = t >= T0(19);
    showPop(lbl32, t, t32 - 0.1, t72 - 0.25);
    showPop(lbl72, t, t72 - 0.15, T0(20));

    // ---- Gus ----
    let gOn = false;
    if (t >= T0(17) && t < T0(18) && gusChims.length) {
      gOn = true;
      const n = gusChims.length, seg = (tSoot - T0(17)) / n;
      const i = Math.min(n - 1, Math.floor((t - T0(17)) / seg)), u = clamp((t - T0(17) - i * seg) / seg);
      const prev = i === 0 ? gusChims[0].userData.top.clone().add(V3(14, 10, 8)) : gusChims[i - 1].userData.top;
      const cur = gusChims[i].userData.top;
      let p;
      if (u < 0.5) { const k = ease.inOut(u / 0.5); p = prev.clone().lerp(cur, k); p.y += Math.sin(k * Math.PI) * 4; gus.userData.flap(t, true); }
      else { const k = (u - 0.5) / 0.5; p = cur.clone(); p.y -= Math.sin(clamp(k * 1.25) * Math.PI) * 2.6; gus.userData.flap(t, false); }
      if (t >= tSoot) { p = gusChims[n - 1].userData.top.clone(); const k = prog(t, tSoot, 0.35, ease.back); p.y += -2.4 + 3.2 * k; gus.userData.flap(t, t < tSoot + 0.5); }
      gus.position.copy(p); gus.rotation.y = Math.PI * 0.6 + Math.sin(t * 3) * 0.2;
      setSoot(t >= tSoot);
    } else if (t >= T0(20) + 0.6) {
      gOn = true; const k = prog(t, T0(20) + 0.6, 1.8, ease.out);
      gus.position.set(lerp(-40, 0.3, k), LANTERN_TOP - 0.2 + lerp(25, 0, k), lerp(30, 0.6, k)); gus.rotation.y = 0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      setSoot(true);
    }
    gus.visible = gOn;
    sootPuff.forEach((m, i) => { const u = t - tSoot; m.visible = t >= T0(17) && t < T0(18) && u > 0 && u < 1.4; if (!m.visible) return; const a = i / sootPuff.length * Math.PI * 2, top = gusChims[gusChims.length - 1].userData.top; m.position.set(top.x + Math.cos(a) * u * 3, top.y + 0.5 + u * 2.5, top.z + Math.sin(a) * u * 3); m.scale.setScalar(0.5 + u * 1.2); });

    // ---- titles ----
    showPop(title, t, T0(20) + 0.6, T0(21)); showPop(sub, t, T0(20) + 1.1, T0(21));
    next.position.set(1.2, LANTERN_TOP + 2.6, 0.8); showPop(next, t, T0(21) + 0.7, 1e9);
  });

  // =====================================================================================
  // camera
  // =====================================================================================
  const dir = withFollow(new Director(camera));
  // S0: gallop with the hunt along the forest ride
  dir.follow(0, (t, u) => { const p = huntPos(t); return { pos: [p.x - 16 + 7 * u, 3.4 - 0.6 * u, 160.5], look: [p.x - 3, 1.6, 149] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 95, radius2: 64, height: 5, height2: 22, a0: -1.25, a1: -0.4, lookY: 10 }, push: 0, drift: 0 })
    .add({ t0: T0(2), from: { pos: [-80, 34, 74], look: [TX, 15, TZ] }, to: { pos: [-34, 12, 35], look: [TX, 9.5, TZ] }, push: 0.06, drift: 0.05, ease: ease.linear })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 64, radius2: 42, height: 54, height2: 36, a0: -0.75, a1: 0.6, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 100, radius2: 74, height: 26, height2: 42, a0: 0.15, a1: 1.15, lookY: 11 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [52, 40, 46], look: [0, 10, 0] }, to: { pos: [15, 12, 13], look: [0, 15, 0] }, push: 0.04, drift: 0.2 });
  dir.follow(T0(8), t => camHelix(t))
    .add({ t0: T0(10), from: { pos: [62, 5, 135], look: [0, 8, 10] }, to: { pos: [34, 9, 84], look: [0, 10, 0] }, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [48, 9, 118], look: [0, -3, 0] }, to: { pos: [34, 12, 92], look: [0, 0, 0] }, push: 0.04, drift: 0.25 })
    .add({ t0: T0(13), from: { pos: [12, 3.2, 44], look: [0, 3.6, 25] }, to: { pos: [5, 2.6, 35], look: [-1, 3.4, 26] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 72, radius2: 58, height: 56, height2: 44, a0: -0.15, a1: 0.75, lookY: 26 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [7, 7, 42], look: [0, 16, 22] }, to: { pos: [4, 29, 33], look: [0, 25, 8] }, push: 0, drift: 0.1 })
    .add({ t0: T0(16), from: { pos: [-1.5, 26.8, 8], look: [14, 6, 150] }, to: { pos: [1.5, 25.6, 14.5], look: [32, 3, 160] }, push: 0, drift: 0.08, fov: 32 })
    .add({ t0: T0(17), from: { pos: [4, 43, 37], look: [-13, 33, 13] }, to: { pos: [-3, 39.5, 27], look: [-14, 33, 13] }, push: 0.04, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: [24, 7, 28], look: [0, 14, 0] }, to: { pos: [44, 50, 50], look: [0, 40, 0] }, push: 0, drift: 0.25 })
    .add({ t0: T0(19), from: { pos: [-260, 430, 560], look: [0, 0, 60] }, to: { pos: [-120, 330, 470], look: [0, 0, 40] }, push: 0, drift: 0.15 });
  // S20-S21: golden hero shot, then push to Gus on the lantern
  const tA = T0(20), tB = T0(21), tE = timing.duration;
  dir.follow(tA, t => {
    const orb = u => { const a = lerp(-0.95, -0.2, u), r = lerp(215, 175, u); return [Math.sin(a) * r, lerp(76, 62, u), 20 + Math.cos(a) * r]; };
    if (t < tB + 0.2) { const u = ease.cruise(clamp((t - tA) / (tB + 0.2 - tA))); return { pos: orb(u), look: [0, 45, 20] }; }
    const u = ease.out(clamp((t - tB - 0.2) / (tE - tB - 0.2))), p0 = orb(1);
    return { pos: [lerp(p0[0], 9, u), lerp(p0[1], LANTERN_TOP + 3.5, u), lerp(p0[2], 14, u)], look: [lerp(0, 0.3, u), lerp(45, LANTERN_TOP + 0.6, u), lerp(20, 0.6, u)] };
  });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(6), tNever, T0(11), t282, t32, t72, tSoot, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.2, T0(5) + 0.15, T0(8) + 0.9, T0(9) + 1.4, T0(10) + 0.4, T0(11) + 0.15, T0(13) + 0.6, T0(18) + 1.6, t32 - 0.1, t72 - 0.15, T0(20) + 0.6, T0(21) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.9, type: 'thud' }, { t: T0(7) + 0.3, type: 'ding' }, { t: tNever, type: 'ding' }, { t: T0(12) + D(12) * 0.97, type: 'thud' }, { t: t282, type: 'ding' }, { t: tSoot, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`chambord: ${chims.length} chimneys, ${trunks.length} trees, gus chimneys ${gusChims.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
