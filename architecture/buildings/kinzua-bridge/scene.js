// Kinzua Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { NT, PITCH, TX, DECK, TL, RIM, FALLEN, ground, towerBase, terrain, Merger, halfW, towerMesh, deckMesh, Path, smoothPath, makeTrain, forest, hud, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.add(camera);
  scene.fog.near = 420; scene.fog.far = 1600;
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1600 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- world: Kinzua Creek valley ----------------
  terrain(scene);
  kit.water(scene, [1700, 1500], [0, -1.2, 100]);
  const rT = rng(9), trees = [];
  const loopCtrl = [[-330, 0], [-352, 110], [-335, 250], [-245, 385], [-95, 452], [60, 458], [215, 395], [322, 262], [352, 115], [330, 0]];
  const loop = smoothPath(loopCtrl, (x, z) => ground(x, z) + 0.4, 3);
  const nearLoop = (x, z) => { for (let s = 0; s < loop.len; s += 12) { const p = loop.at(s).p; if (Math.abs(p.x - x) < 11 && Math.abs(p.z - z) < 11) return true; } return false; };
  for (let tries = 0; trees.length < 6500 && tries < 60000; tries++) {
    const x = -760 + rT() * 1520, z = -520 + rT() * 1100;
    if (Math.abs(z) < 26 && Math.abs(x) < 900) continue;                         // bridge + track corridor
    if (Math.abs(x + 334) < 22 && z > -70 && z < -18) continue;                // rim viewpoint
    if (x > -75 && x < 20 && z > -62 && z < -10) continue;                     // stone-pier shot
    const clump = Math.sin(x * 0.03 + 1.3) * Math.sin(z * 0.025) + 0.55;
    if (clump < 0 && rT() > 0.25) continue;
    if (nearLoop(x, z)) continue;
    trees.push([x, ground(x, z) - 0.3, z, 3.2 + rT() * 2.6]);
  }
  forest(scene, trees, kit.mat);
  // creek ripples (motion on the water)
  const ripples = [];
  for (let n = 0; n < 50; n++) { const m = kit.box(scene, [0.4, 0.06, 2.4], 0xe6f3fa, [0, -1.1, 0]); m.castShadow = false; ripples.push({ m, o: rT() * 600, ph: rT() * 6 }); }

  // ---------------- materials ----------------
  const IRON = new THREE.Color(0x8a4f36), STEEL = new THREE.Color(0x9aa6b2);
  const tieMat = kit.mat(0x6b4a33);
  const stoneMat = kit.mat(0xc9bba2);
  const boltMat = kit.mat(0xc2592b, { emissive: 0x000000, unique: true, metalness: 0.2, roughness: 0.6 });
  const xrayMat = kit.mat(0xc9bba2, { transparent: true, opacity: 1, unique: true }); xrayMat.depthWrite = true;

  // ---------------- the 20 towers ----------------
  const tw = [];
  for (let i = 0; i < NT; i++) {
    const base = towerBase(i), H = DECK - base, Hl = H - 4.3, hw0 = halfW(0, Hl);
    const mat = kit.mat(0x8a4f36, { unique: true, metalness: 0.25, roughness: 0.6 });
    const pivot = new THREE.Group(); pivot.position.set(TX[i], base, hw0); scene.add(pivot);
    const inner = new THREE.Group(); inner.position.z = -hw0; pivot.add(inner);
    const { mesh, legs } = towerMesh(Hl, mat); inner.add(mesh);
    const deck = deckMesh(mat, tieMat); deck.position.y = H; inner.add(deck);
    const foot = [], bolts = [];
    legs.forEach(([lx, lz], k) => {
      const fm = i === 7 ? xrayMat : stoneMat;
      const fTop = Math.max(base, ground(TX[i] + lx, lz)) + 0.9;
      const f = kit.box(scene, [2.4, 3.4, 2.4], 0, [TX[i] + lx, fTop - 3.4, lz], { material: fm }); f.visible = false; foot.push(f);
      const sx = Math.sign(lx), sz = Math.sign(lz);
      const bx = TX[i] + lx + sx * 0.72, bz = lz + sz * 0.72;
      const stub = kit.rod(scene, [bx, fTop - 2.2, bz], [bx, fTop + 0.2, bz], 0.2, 0, { material: boltMat });
      const top = new THREE.Group(); top.position.set(bx, fTop + 0.2, bz); scene.add(top);
      kit.rod(top, [0, 0, 0], [0, 0.5, 0], 0.2, 0, { material: boltMat });
      kit.box(top, [0.6, 0.28, 0.6], 0, [0, 0.0, 0], { material: boltMat });
      bolts.push({ stub, top, home: top.position.clone(), sx, sz, fTop });
    });
    tw.push({ i, base, H, Hl, hw0, mat, pivot, inner, mesh, deck, legs, foot, bolts, fallen: FALLEN.includes(i), rnd: [rT(), rT(), rT()] });
  }

  // ---------------- approach tracks on both rims ----------------
  const tieInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.18, 2.7), tieMat, 1400); let nTie = 0;
  const mm = new THREE.Matrix4();
  for (const sgn of [-1, 1]) {
    for (let x = RIM - 0.5; x < 900; x += 0.75) { mm.makeTranslation(sgn * x, DECK - 0.55, 0); if (nTie < 1400) tieInst.setMatrixAt(nTie++, mm); }
    kit.box(scene, [600, 1.2, 4.2], 0x9b9384, [sgn * (RIM + 300), DECK - 1.85, 0]);
    for (const s of [-1, 1]) kit.box(scene, [600, 0.18, 0.12], 0x5a5f66, [sgn * (RIM + 300), DECK - 0.42, s * 0.72]);
  }
  tieInst.count = nTie; tieInst.castShadow = tieInst.receiveShadow = true; scene.add(tieInst);
  const mainPath = new Path([V3(-900, DECK, 0), V3(900, DECK, 0)]);
  const xS = x => x + 900;                       // arc length on the main line for a head at x

  // ---------------- the long way round (S1-S3) ----------------
  const loopChunks = [], CH = 8;
  for (let k = 0; k * CH < loop.p.length - 1; k++) {
    const M = new Merger(), B = new Merger();
    for (let j = k * CH; j < Math.min((k + 1) * CH, loop.p.length - 1); j++) {
      const a = loop.p[j], b = loop.p[j + 1], d = b.clone().sub(a), len = d.length(), ry = Math.atan2(-d.z, d.x);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      B.box(len + 0.3, 0.9, 4, mid.x, mid.y - 0.95, mid.z, ry);
      for (let q = 0; q < len; q += 0.9) { const p = a.clone().lerp(b, q / len); M.box(0.26, 0.18, 2.7, p.x, p.y - 0.4, p.z, ry); }
    }
    const g = new THREE.Group(); g.add(B.build(kit.mat(0x9b9384)), M.build(tieMat)); g.visible = false; scene.add(g); loopChunks.push(g);
  }
  // map-style route ribbon above the trees, so the detour reads from the air
  const routeChunks = [];
  for (let k = 0; k * CH < loop.p.length - 1; k++) {
    const M = new Merger();
    for (let j = k * CH; j < Math.min((k + 1) * CH, loop.p.length - 1); j++) {
      const a = loop.p[j], b = loop.p[j + 1], d = b.clone().sub(a), len = d.length(), mid = a.clone().add(b).multiplyScalar(0.5);
      M.box(len + 0.6, 1.2, 12, mid.x, mid.y + 26, mid.z, Math.atan2(-d.z, d.x));
    }
    const m = M.build(kit.mat(0xff6b3d, { emissive: 0x7a2a10 })); m.castShadow = false; m.visible = false; scene.add(m); routeChunks.push(m);
  }
  const train = makeTrain(kit, scene, 5);
  const bigTrain = makeTrain(kit, scene, 3, 1.4); bigTrain.show(false);

  // ---------------- naive stone viaduct (S4-S5) ----------------
  const PIERS = [-62, -20, 22], COURSES = 9, CH_ = 2.4;
  const stones = [], ghosts = [];
  const rS = rng(31);
  PIERS.forEach((px, n) => {
    const gb = ground(px, 0) - 0.5;
    const gh = kit.box(scene, [9, DECK - gb, 16], 0xffffff, [px, gb, 0], { transparent: true, opacity: 0.16, unique: true }); gh.castShadow = false; gh.visible = false; ghosts.push(gh);
    for (let c = 0; c < COURSES; c++) for (let b = 0; b < 3; b++) {
      const col = [0xc9bba2, 0xbdae94, 0xd3c6ad][(c + b + n) % 3];
      const m = kit.box(scene, [9 - (c % 2) * 0.3, CH_ - 0.15, 5.1], col, [px, gb + c * CH_, -5.4 + b * 5.4]);
      m.visible = false; stones.push({ m, c, n, home: m.position.clone(), v: V3((rS() - 0.5) * 8, 2 + rS() * 6, -6 - rS() * 8), spin: V3(rS() * 3, rS() * 3, rS() * 3) });
    }
  });
  const workers = kit.crowd(scene, 14, [-40, -22, 0, -12], ground(-20, -16), 4); workers.forEach(p => { p.position.y = ground(p.position.x, p.position.z); p.visible = false; });
  const sCrane = kit.crane(scene, [-34, 14], 34, 26); sCrane.group.position.y = ground(-34, 14); sCrane.group.visible = false;

  // ---------------- traveling erection crane (S7, S10) ----------------
  const crane = new THREE.Group(); scene.add(crane);
  kit.box(crane, [5, 1.0, 3.6], 0x5a5f66, [0, 0, 0]);
  kit.box(crane, [2.2, 2.4, 2.4], 0xb5552f, [-1.2, 1, 0]);
  const boom = kit.rod(crane, [1, 1.2, 0], [1, 1.2, 0.01], 0.22, 0xf2b632, { shadow: true });
  const mast = kit.rod(crane, [-0.5, 1, 0], [-0.5, 9, 0], 0.22, 0xf2b632, { shadow: true });
  const stay = kit.rod(crane, [-0.5, 9, 0], [1, 1.2, 0.01], 0.07, 0x333333);
  const cable = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.06, 0x222222);
  const piece = kit.box(scene, [0.9, 9, 0.9], 0x8a4f36, [0, 0, 0], { center: true });
  const setRod = (m, A, B) => { m.position.copy(A); const d = B.clone().sub(A), len = Math.max(1e-3, d.length()); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.scale.set(1, len, 1); };
  const crew = [0, 1, 2].map(k => kit.person(scene, [0, 0, 0]));

  // ---------------- tornado (S13) ----------------
  const funnel = new THREE.Group(); scene.add(funnel); funnel.visible = false;
  const fMat = kit.mat(0x6b6f75, { transparent: true, opacity: 0.6, unique: true });
  fMat.side = THREE.DoubleSide; fMat.flatShading = true;
  const rings = [];
  for (let k = 0; k < 7; k++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(6 + (k + 1) * 6, 4 + k * 6, 32, 9, 1, true), fMat);
    m.position.y = 16 + k * 30; funnel.add(m); rings.push(m);
  }
  const debris = [];
  for (let k = 0; k < 70; k++) { const m = kit.box(funnel, [1 + rT() * 2.5, 0.4 + rT(), 1 + rT() * 2], [0x6faa55, 0x7a5c40, 0x8a8f96][k % 3], [0, 0, 0], { center: true }); debris.push({ m, r: 10 + rT() * 28, y: rT() * 150, ph: rT() * 6.3, sp: 2 + rT() * 3 }); }
  const xf = t => lerp(-235, 285, clamp((t - T0(13)) / (D(13) + 0.3)));
  const tFall = i => T0(13) + ((TX[i] - 6 + 235) / 520) * (D(13) + 0.3);

  // ---------------- people: hikers, park visitors ----------------
  const deckWalkers = Array.from({ length: 9 }, (_, k) => ({ p: kit.person(scene, [0, 0, 0]), x0: -246 + k * 9 + rT() * 3, z: (k % 2 ? 0.8 : -0.8), sp: 1.1 + rT() * 0.6 }));
  const vpY = ground(-334, -42);
  const hikers = Array.from({ length: 6 }, (_, k) => kit.person(scene, [-338 + (k % 3) * 1.6, ground(-338 + (k % 3) * 1.6, -46 + Math.floor(k / 3) * 1.8), -46 + Math.floor(k / 3) * 1.8]));
  kit.box(scene, [14, 1.1, 0.2], 0x7a5c40, [-333, vpY + 0.2, -39.5]);              // viewpoint fence
  const phew = kit.bubble(scene, 'PHEW!', [-336.5, vpY + 4.3, -45], 1.5);

  // ---------------- skywalk (S18-S21) ----------------
  const SW0 = -RIM, SW1 = TX[5] + PITCH / 2 - 0.4;                                  // walkway from the rim to the end of tower 5
  const swPlanks = [], swRail = [];
  for (let x = SW0; x < SW1 - 1; x += 3) {
    const g = new THREE.Group(); g.position.set(x + 1.5, DECK, 0); scene.add(g);
    kit.box(g, [2.9, 0.2, 3.6], 0xb08b62, [0, 0, 0]);
    for (const s of [-1, 1]) { kit.box(g, [0.14, 1.2, 0.14], 0x3a3f47, [0, 0.2, s * 1.8]); kit.box(g, [3.0, 0.1, 0.1], 0x3a3f47, [0, 1.35, s * 1.8]); }
    g.visible = false; swPlanks.push(g);
  }
  const GX = SW1 + 3.0;
  const glassDeck = new THREE.Group(); glassDeck.position.set(GX, DECK, 0); scene.add(glassDeck);
  for (const s of [-1, 1]) { kit.box(glassDeck, [8.4, 0.3, 1.3], 0x3a3f47, [0, -0.15, s * 3.35]); kit.box(glassDeck, [1.1, 0.3, 8], 0x3a3f47, [s * 3.65, -0.15, 0]); }
  const glass = kit.box(glassDeck, [6.3, 0.1, 5.5], 0x9fd8ee, [0, -0.05, 0], { transparent: true, opacity: 0.32, roughness: 0.1, unique: true }); glass.castShadow = false;
  for (const s of [-1, 1]) { kit.box(glassDeck, [8.4, 0.1, 0.1], 0x3a3f47, [0, 1.35, s * 4]); for (let x = -4; x <= 4; x += 2) kit.box(glassDeck, [0.12, 1.3, 0.12], 0x3a3f47, [x, 0.1, s * 4]); }
  kit.box(glassDeck, [0.1, 0.1, 8], 0x3a3f47, [4.2, 1.35, 0]); for (let z = -4; z <= 4; z += 2) kit.box(glassDeck, [0.12, 1.3, 0.12], 0x3a3f47, [4.2, 0.1, z]);
  glassDeck.visible = false;
  const swWalkers = Array.from({ length: 7 }, (_, k) => ({ p: kit.person(scene, [0, 0, 0]), x0: -300 - k * 6, z: k % 2 ? 1.0 : -1.0, sp: 3.2 + rT() * 1.2 }));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.75);
  const t5 = tw[5], gLeg = t5.legs[0], gBolt = t5.bolts[0];
  const gSpot = V3(TX[5] + gLeg[0] + 0.7, gBolt.fTop, gLeg[1] - 0.75);         // on the footing, next to the bolt
    const crumbs = Array.from({ length: 10 }, (_, k) => ({ m: kit.box(scene, [0.14, 0.14, 0.14], 0xc2592b, [0, 0, 0], { center: true }), v: V3((rT() - 0.5) * 2, 1 + rT() * 2, (rT() - 0.5) * 2) }));
  const gEnd = V3(GX + 4.2, DECK + 1.42, 1.2);                                    // on the railing at the glass end
  const next = kit.bubble(scene, 'Next?', [gEnd.x - 0.3, gEnd.y + 1.6, gEnd.z], 0.95);

  // magnifier (S15)
  const mag = new THREE.Group(); scene.add(mag);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.14, 8, 24), kit.mat(0x3a3f47)); mag.add(ring);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), kit.mat(0xcfefff, { transparent: true, opacity: 0.3, unique: true })); mag.add(lens);
  kit.box(mag, [0.25, 1.6, 0.25], 0x7a5c40, [0, -2.0, 0]);
  mag.visible = false;

  // dimension line (301 ft) beside tower 10
  const dimX = TX[10] + 10, dimZ = -16;
  const dim = kit.rod(scene, [dimX, towerBase(10), dimZ], [dimX, DECK, dimZ], 0.35, 0xffffff);
  const dimTicks = [towerBase(10), DECK].map(y => kit.box(scene, [4, 0.4, 0.4], 0xffffff, [dimX, y, dimZ], { center: true }));
  // dimension line (225 ft) from the glass floor
  const dim2 = kit.rod(scene, [SW1 + 3, ground(SW1 + 3, 6), 6], [SW1 + 3, DECK - 0.3, 6], 0.25, 0xffffff);

  // ---------------- overlays ----------------
  const H_ = (txt, ny, nh = 0.16, o) => hud(kit, camera, txt, ny, nh, o);
  const TOP = 0.66, BOT = -0.66;
  const L = {
    y1882: H_('1882', TOP, 0.2), miles: H_('+8 MILES', TOP), years: ['YEAR 1', 'YEAR 2', 'YEAR 3', 'YEAR 4'].map(s => H_(s, TOP)),
    towers: H_('20 TOWERS', TOP), ft301: H_('301 FT', BOT), days: H_('94 DAYS', TOP), tallest: H_("WORLD'S TALLEST", BOT, 0.14),
    y1900: H_('1900', TOP, 0.2), steel: H_('IRON → STEEL', BOT, 0.13), bolts: H_('ORIGINAL IRON BOLTS', TOP, 0.13), y1959: H_('1959', TOP, 0.2), park: H_('STATE PARK', BOT, 0.14),
    y2003: H_('2003', TOP, 0.2), down: H_('11 TOWERS DOWN', BOT, 0.14), clue: H_('THE CLUE', TOP), replay: H_('● REPLAY', TOP, 0.14, { color: '#ff5a4a' }),
    y2011: H_('2011', TOP, 0.2), ft600: H_('600 FT', TOP), ft225: H_('225 FT', BOT),
    title: H_('KINZUA BRIDGE', 0.76, 0.17, { color: '#fff4d6' }), sub: H_('Pennsylvania · 1882', 0.46, 0.1),
  };
  const fine = H_('LOOKS FINE!', 0.36, 0.2, { bubble: true, nx: -0.02 });
  const creak = H_('CREAK!', 0.5, 0.2, { bubble: true, nx: 0.05 });
  [phew, next].forEach(b => (b.visible = false));

  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };

  // tower state over time
  const steelFront = t => lerp(-330, 330, prog(t, T0(10) + 0.2, D(10) - 0.3, ease.linear));
  function towerState(w, t) {
    const i = w.i;
    let grow = 0, deckOn = false;
    if (t >= T0(6)) { const tg = T0(6) + 0.25 + i * 0.17; grow = prog(t, tg, 0.5, ease.back); deckOn = t > tg + 0.35; }
    if (t >= T0(7) && t < T0(8)) {
      if (i < 10) { grow = 1; deckOn = true; }
      else if (i === 10) { const u = (t - T0(7)) / D(7), step = Math.min(3, Math.floor(u * 3.2)); grow = 0.25 + 0.25 * step + 0.25 * prog(u * 3.2 - step, 0.55, 0.4); deckOn = false; }
      else { grow = 0; deckOn = false; }
    }
    if (t >= T0(8)) { grow = 1; deckOn = true; }
    const k = Math.max(0.001, grow);
    w.mesh.scale.y = k; w.mesh.visible = grow > 0.002; w.deck.visible = deckOn;
    // iron -> steel
    const sk = t < T0(10) ? 0 : t > T1(10) ? 1 : clamp((steelFront(t) - TX[i] + 6) / 12);
    w.mat.color.copy(IRON).lerp(STEEL, sk);
    const flash = t >= T0(10) && t < T0(11) ? Math.max(0, 1 - Math.abs(steelFront(t) - TX[i]) / 14) : 0;
    w.mat.emissive.setRGB(flash * 0.9, flash * 0.75, flash * 0.35);
    // fall
    let rx = 0, ry = 0, snapped = false, liftSide = false;
    if (w.fallen && t >= T0(13)) { const f = prog(t, tFall(i), 1.5, ease.in); rx = f * 1.5; ry = f * (w.rnd[0] - 0.5) * 0.3; snapped = f > 0.02; }
    if (i === 10 && t >= T0(16) && t < T0(17)) {
      const r = t - T0(16), amp = 0.01 + 0.02 * r;
      rx = Math.max(0, amp * Math.sin(r * 7.2)); ry = 0;
      snapped = r > 2.55; liftSide = true;
      if (r > 2.7) rx = Math.max(rx, prog(t, T0(16) + 2.7, 1.4, ease.in) * 1.5);
    }
    // heavy train shake
    let sag = 0;
    if (t >= T0(9) && t < T0(10)) {
      const hx = bigHeadX(t) - 18, near = Math.exp(-Math.pow((TX[i] - hx) / 24, 2));
      sag = near * 0.9; w.inner.rotation.z = near * 0.012 * Math.sin(t * 38 + i);
    } else w.inner.rotation.z = 0;
    w.pivot.rotation.set(rx, ry, 0);
    w.deck.position.y = w.H - sag;
    // bolts
    w.bolts.forEach((b, k) => {
      b.stub.visible = w.mesh.visible || t >= T0(13);
      w.foot.forEach(f => (f.visible = b.stub.visible));
      let snap = snapped && (!liftSide || b.sz < 0);
      if (i === 10 && t >= T0(15) && t < T0(16)) snap = true;
      if (snap && i === 10 && t >= T0(16) && t < T0(17)) {
        const r = t - T0(16) - 2.55; b.top.visible = r < 1.5;
        b.top.position.copy(b.home).add(V3(b.sx * r * 2, r * 6 - 9 * r * r, b.sz * r * 2)); b.top.rotation.set(r * 9, 0, r * 7);
      } else {
        b.top.position.copy(b.home); b.top.rotation.set(0, 0, 0);
        b.top.visible = b.stub.visible && !snap && !(w === t5 && b === gBolt && t > T0(17) + 3.0 && t < T0(18));
      }
    });
  }
  const bigHeadX = t => lerp(-75, 25, prog(t, T0(9), D(9) + 0.2, ease.linear));

  // ---------------- per-frame update ----------------
  on(t => {
    // light: storm in S13, golden hour for the reveal
    const g = prog(t, T0(20) - 0.2, 1.4);
    setGolden(g);
    sun.position.set((120 + 120 * g) * 2.4, (200 - 140 * g) * 2.4, 140 * 2.4);
    const storm = t >= T0(13) && t < T0(14) ? Math.min(prog(t, T0(13), 0.6), 1 - prog(t, T1(13) - 0.3, 0.3)) : 0;
    sun.intensity = 2.6 - 1.6 * storm; hemi.intensity = (1.5 - 0.5 * g) - 0.6 * storm;

    ripples.forEach(r => { const z = ((r.o + t * 9) % 600) - 300; const cx = 9 * Math.sin(z / 75) * Math.min(1, Math.abs(z) / 120); r.m.position.set(cx + Math.sin(r.ph + t) * 2, -1.1, z); });

    // ---- trains ----
    let trainOn = false;
    if (t < T0(2)) {                                               // S0-S1: race to the edge
      const hx = lerp(-640, -318, prog(t, 0, 3.6, ease.out));
      train.place(mainPath, xS(hx), t, 1 - prog(t, 3.2, 1.5) * 0.6); trainOn = true;
    } else if (t < T0(4)) {                                        // S2-S3: crawling round the loop
      train.place(loop, loop.len * 0.42 + (t - T0(2)) * 10, t, 0.8); trainOn = true;
    } else if (t >= T0(8) && t < T0(9)) {                          // S8: first crossing
      train.place(mainPath, xS(lerp(-300, 150, prog(t, T0(8), D(8) + 0.2, ease.linear))), t, 1); trainOn = true;
    } else if (t >= T0(12) && t < T0(13)) {                        // S12: the last train leaves
      train.place(mainPath, xS(lerp(-60, 420, prog(t, T0(12), D(12), ease.in))), t, 1); trainOn = true;
    }
    train.show(trainOn);
    if (t >= T0(9) && t < T0(10)) { bigTrain.show(true); bigTrain.place(mainPath, xS(bigHeadX(t)), t, 1.3); } else bigTrain.show(false);

    // loop track draws itself in S1
    const drawn = t < T0(1) ? 0 : t < T0(4) ? prog(t, T0(1), D(1), ease.inOut) : 0;
    loopChunks.forEach((c, k) => (c.visible = drawn > 0 && k / loopChunks.length < drawn));
    routeChunks.forEach((c, k) => (c.visible = t < T0(2) && drawn > 0 && k / routeChunks.length < drawn));
    // x-ray of the footing + glowing bolts
    const xr = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.3, 0.6) : 0;
    xrayMat.opacity = 1 - 0.6 * xr; xrayMat.depthWrite = xr < 0.01;
    const glow = (t >= T0(11) && t < T0(12)) || (t >= T0(15) && t < T0(18)) ? 0.55 + 0.45 * Math.sin(t * 8) : 0;
    boltMat.emissive.setRGB(glow * 0.9, glow * 0.3, 0);

    // ---- stone viaduct S4-S5 ----
    const stoneOn = t >= T0(4) && t < T0(6);
    ghosts.forEach(gh => { gh.visible = stoneOn; gh.material.opacity = 0.16 * (1 - prog(t, T0(5), 0.4)); });
    const courses = prog(t, T0(4) + 0.2, D(4) - 0.2, ease.linear) * 5.2;
    stones.forEach(s => {
      s.m.visible = stoneOn && s.c < courses;
      if (!s.m.visible) return;
      const kIn = prog(t, T0(4) + 0.2 + (s.c / 5.2) * (D(4) - 0.2), 0.35, ease.back);
      s.m.scale.setScalar(Math.max(0.01, kIn));
      if (t >= T0(5)) { const r = t - T0(5) - s.c * 0.04 - s.n * 0.05; if (r > 0) { s.m.position.copy(s.home).addScaledVector(s.v, r).add(V3(0, -12 * r * r, 0)); s.m.rotation.set(s.spin.x * r, s.spin.y * r, s.spin.z * r); } else { s.m.position.copy(s.home); s.m.rotation.set(0, 0, 0); } }
      else { s.m.position.copy(s.home); s.m.rotation.set(0, 0, 0); }
    });
    workers.forEach((p, k) => { p.visible = stoneOn; p.position.x = -40 + ((k * 3.1 + t * (k % 2 ? 1.2 : -1.0)) % 40 + 40) % 40; p.position.y = ground(p.position.x, p.position.z) + Math.abs(Math.sin(t * 6 + k)) * 0.12; });
    sCrane.group.visible = stoneOn; if (stoneOn) sCrane.aim(-20 + Math.sin(t * 1.3) * 4, 6 + courses * CH_ + 3 + Math.sin(t * 2.2) * 2, -3);

    // ---- towers ----
    tw.forEach(w => towerState(w, t));

    // dimension line S6
    const dimOn = t >= (at(/^301/, T0(6)) ?? T0(6) + 2) - 0.2 && t < T0(7);
    const dk = prog(t, (at(/^301/, T0(6)) ?? T0(6) + 2) - 0.2, 0.6);
    kit.growRod(dim, dimOn ? dk : 0); dim.scale.y = Math.max(1e-3, (DECK - towerBase(10)) * dk); dimTicks.forEach(m => (m.visible = dimOn));

    // ---- traveling crane S7 + S10 ----
    let cOn = false;
    if (t >= T0(7) && t < T0(8)) {
      cOn = true; const cx = TX[9] + 9; crane.position.set(cx, DECK - 0.3, 0); crane.rotation.y = 0;
      const tip = V3(TX[10] - cx, 12, 0); setRod(boom, V3(1, 1.2, 0), tip); setRod(stay, V3(-0.5, 9, 0), tip);
      const u = ((t - T0(7)) / D(7)) * 3.2, ph = u % 1, w = tw[10];
      const topY = w.base + w.Hl * w.mesh.scale.y;
      const hookY = ph < 0.55 ? lerp(DECK + 4, topY + 4.6, ease.inOut(ph / 0.55)) : lerp(topY + 4.6, DECK + 4, ease.inOut((ph - 0.55) / 0.45));
      const wt = V3(TX[10], DECK + 11.6, 0);
      piece.visible = ph < 0.55; piece.position.set(TX[10] + 0.2, hookY - 4.5, 0); piece.rotation.y = Math.sin(t * 2) * 0.3;
      setRod(cable, wt, V3(TX[10], hookY, 0)); cable.visible = true;
      crew.forEach((p, k) => { p.visible = true; p.position.set(TX[9] + 2 + k * 2.2, DECK - 0.4, k % 2 ? 1 : -1); p.rotation.y = Math.sin(t * 3 + k); });
    } else if (t >= T0(10) && t < T0(11)) {
      cOn = true; const cx = steelFront(t) - 4; crane.position.set(cx, DECK - 0.3, 0);
      const tip = V3(9, 8 + Math.sin(t * 2) * 1.5, 0); setRod(boom, V3(1, 1.2, 0), tip); setRod(stay, V3(-0.5, 9, 0), tip);
      piece.visible = true; piece.position.set(cx + 9, DECK + 2 + Math.sin(t * 2) * 1.5, 0); piece.rotation.y = t;
      setRod(cable, V3(cx + 9, DECK + 7.6 + Math.sin(t * 2) * 1.5, 0), V3(cx + 9, DECK + 6.6 + Math.sin(t * 2) * 1.5, 0)); cable.visible = true;
      crew.forEach((p, k) => { p.visible = true; p.position.set(cx - 4 - k * 2, DECK - 0.4, k % 2 ? 1 : -1); });
    }
    crane.visible = cOn; if (!cOn) { piece.visible = false; cable.visible = false; crew.forEach(p => (p.visible = false)); }

    // ---- park visitors on the deck S12 ----
    deckWalkers.forEach((w, k) => {
      w.p.visible = t >= T0(12) && t < T0(13);
      const x = w.x0 + (t - T0(12)) * w.sp * (k % 3 ? 1 : -1); w.p.position.set(x, DECK - 0.35 + Math.abs(Math.sin(t * 7 + k)) * 0.08, w.z);
    });

    // ---- tornado ----
    funnel.visible = t >= T0(13) && t < T0(14);
    if (funnel.visible) {
      const x = xf(t); funnel.position.set(x, ground(x, 30), 30 + Math.sin(t * 0.9) * 12);
      rings.forEach((r, k) => { r.rotation.y = t * (3 + k * 0.4); r.position.x = Math.sin(t * 2 + k * 0.7) * k * 1.6; });
      debris.forEach(d => { const a = d.ph + t * d.sp; d.m.position.set(Math.cos(a) * d.r * (0.5 + d.y / 150), d.y + Math.sin(t * 3 + d.ph) * 4, Math.sin(a) * d.r * (0.5 + d.y / 150)); d.m.rotation.set(a, a * 1.3, 0); });
    }
    // hikers at the rim viewpoint
    hikers.forEach((p, k) => { p.visible = t >= T0(13) && t < T0(15); p.position.y = ground(p.position.x, p.position.z) + (t >= T0(14) ? Math.abs(Math.sin(t * 9 + k * 1.3)) * 0.35 : 0); });
    show(phew, t, T0(14) + 0.15, T0(15));

    // ---- magnifier S15 ----
    mag.visible = t >= T0(15) && t < T0(16);
    if (mag.visible) { const w = tw[10], [lx, lz] = w.legs[0]; const u = (t - T0(15)) / D(15); mag.position.set(TX[10] + lx + lerp(-1.2, 1.6, u), w.base + 1.6 + Math.sin(t * 4) * 0.15, lz - 2.2); mag.rotation.set(-0.35, 0.15, Math.sin(t * 3) * 0.1); }

    // ---- Gus S17 ----
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const r = t - T0(17);
      if (r < 1.0) { const k = ease.out(r / 1.0); gus.position.set(gSpot.x + lerp(-9, 0, k), gSpot.y + lerp(6, 0, k), gSpot.z + lerp(-8, 0, k)); gus.rotation.set(0, Math.PI - 0.6, 0); gus.userData.flap(t, true); }
      else if (r < 3.0) { gus.position.copy(gSpot); gus.rotation.set(0, Math.PI - 0.25 + Math.sin(r * 2) * 0.2, -Math.max(0, Math.sin(r * 11)) * 0.35); gus.userData.flap(t, false); }
      else { const k = ease.out(clamp((r - 3.0) / 0.6)); gus.position.set(gSpot.x + k * 0.5, gSpot.y + k * 0.5 + Math.sin(t * 6) * 0.08, gSpot.z - k * 0.5); gus.rotation.set(0.2, Math.PI + Math.sin(t * 3) * 0.3, 0); gus.userData.flap(t, true); }
      crumbs.forEach((c, k) => { const r2 = r - 3.0; c.m.visible = r2 > 0 && r2 < 1.6; if (c.m.visible) c.m.position.copy(gBolt.home).add(V3(c.v.x * r2, 0.25 + c.v.y * r2 - 5 * r2 * r2, c.v.z * r2)); });
    } else crumbs.forEach(c => (c.m.visible = false));
    if (t >= T0(20)) { gOn = true; gus.position.copy(gEnd); gus.rotation.set(0, -2.3 + Math.sin(t * 1.3) * 0.5, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    show(fine, t, T0(17) + 1.3, T0(17) + 3.0);
    show(next, t, T0(21) + 0.15, 1e9);

    // ---- skywalk S18+ ----
    const swOn = t >= T0(18);
    swPlanks.forEach((g, k) => { const tk = T0(18) + 0.3 + (k / swPlanks.length) * 2.2; g.visible = swOn && t > tk; if (g.visible) kit.popScale(g, prog(t, tk, 0.3, ease.back)); });
    glassDeck.visible = swOn && t > T0(18) + 2.4; if (glassDeck.visible) kit.popScale(glassDeck, prog(t, T0(18) + 2.4, 0.4, ease.back));
    swWalkers.forEach((w, k) => { w.p.visible = t >= T0(18) + 2.2 && t < T0(20); const x = Math.min(SW1 - 2 - k * 3, w.x0 + (t - T0(18)) * w.sp); w.p.position.set(x, DECK + 0.1 + Math.abs(Math.sin(t * 7 + k)) * 0.08, w.z); });
    kit.growRod(dim2, t >= (at(/^225/, T0(19)) ?? T0(19) + 3) - 0.3 && t < T0(20) ? prog(t, (at(/^225/, T0(19)) ?? T0(19) + 3) - 0.3, 0.5) : 0);
    if (dim2.visible) dim2.scale.y = Math.max(1e-3, dim2.userData.len * prog(t, (at(/^225/, T0(19)) ?? T0(19) + 3) - 0.3, 0.5));

    // ---- overlays ----
    show(L.y1882, t, 0.15, T0(1));
    show(L.miles, t, (at(/^eight/i, T0(3)) ?? T0(3)) - 0.05, T0(4));
    L.years.forEach((o, k) => show(o, t, T0(4) + 0.3 + k * 0.9, k < 3 ? T0(4) + 0.3 + (k + 1) * 0.9 : T0(5)));
    show(L.towers, t, (at(/^20/, T0(6)) ?? T0(6) + 0.6) - 0.05, T0(7));
    show(L.ft301, t, (at(/^301/, T0(6)) ?? T0(6) + 2) - 0.05, T0(7));
    show(L.days, t, (at(/^94/, T0(8)) ?? T0(8) + 1) - 0.05, T0(9));
    show(L.tallest, t, (at(/^tallest/i, T0(8)) ?? T0(8) + 3) - 0.1, T0(9));
    show(creak, t, T0(9) + 0.5, T0(10));
    show(L.y1900, t, (at(/^1900/, T0(10)) ?? T0(10) + 1) - 0.05, T0(11));
    show(L.steel, t, (at(/^steel/i, T0(10)) ?? T0(10) + 2.5) - 0.1, T0(11));
    show(L.bolts, t, T0(11) + 0.8, T0(12));
    show(L.y1959, t, (at(/^1959/, T0(12)) ?? T0(12) + 0.3) - 0.05, T0(13));
    show(L.park, t, (at(/^park/i, T0(12)) ?? T0(12) + 3.5) - 0.1, T0(13));
    show(L.y2003, t, (at(/^2003/, T0(13)) ?? T0(13) + 0.5) - 0.05, T0(14));
    show(L.down, t, (at(/^11$/, T0(13)) ?? T0(13) + 2.5) - 0.05, T0(14));
    show(L.clue, t, T0(15) + 0.3, T0(16));
    show(L.replay, t, T0(16) + 0.1, T0(17));
    show(L.y2011, t, (at(/^2011/, T0(18)) ?? T0(18) + 1) - 0.05, T0(19));
    show(L.ft600, t, (at(/^600/, T0(19)) ?? T0(19) + 0.6) - 0.05, T0(20));
    show(L.ft225, t, (at(/^225/, T0(19)) ?? T0(19) + 3) - 0.05, T0(20));
    show(L.title, t, T0(20) + 0.5, T0(21));
    show(L.sub, t, T0(20) + 1.0, T0(21));
    if (L.replay.visible) L.replay.material.opacity = 0.6 + 0.4 * Math.abs(Math.sin(t * 5));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const trainHead = t => { const hx = lerp(-640, -318, prog(t, 0, 3.6, ease.out)); return hx; };
  const folA = t => { const hx = trainHead(t), r = t / 3; return { pos: [hx + 15 - 7 * r, DECK + 2.4 + r * 0.8, -8.5], look: [hx + 1, DECK + 2.3, 0] }; };
  const cliff = { pos: [-292, DECK + 9, -24], look: [-326, DECK + 1, 4] };
  const fol0 = t => { if (t < 3) return folA(t); const a = folA(3), k = ease.inOut(clamp((t - 3) / (T0(1) - 3))); return { pos: a.pos.map((v, j) => lerp(v, cliff.pos[j], k)), look: a.look.map((v, j) => lerp(v, cliff.look[j], k)) }; };
  const air = { pos: [-60, 470, -200], look: [0, 40, 215] };
  dir.follow(0, (t) => {
    if (t < T0(1)) return fol0(t);
    const a = fol0(T0(1)), k = ease.inOut(clamp((t - T0(1)) / (T0(2) - T0(1))));
    return { pos: a.pos.map((v, j) => lerp(v, air.pos[j], k)), look: a.look.map((v, j) => lerp(v, air.look[j], k)) };
  });
  dir.follow(T0(2), (t, u) => {
    const s = loop.len * 0.42 + (t - T0(2)) * 10, a = loop.at(s - 6).p, d = loop.at(s).d, n = V3(-d.z, 0, d.x);
    const side = lerp(14, 9, u);
    return { pos: [a.x + n.x * side - d.x * 10, a.y + 5 - u, a.z + n.z * side - d.z * 10], look: [a.x + d.x * 8, a.y + 1.5, a.z + d.z * 8] };
  });
  dir.add({ t0: T0(4), from: { pos: [-44, 8, -30], look: [-20, 7, 0] }, to: { pos: [0, 14, -27], look: [-20, 10, 0] }, drift: 0.2 });
  dir.add({ t0: T0(6), from: { pos: [-250, 100, -72], look: [-185, 55, 0] }, to: { pos: [110, 80, -96], look: [175, 52, 0] }, push: 0.05, drift: 0.1, ease: ease.linear });
  dir.add({ t0: T0(7), from: { pos: [-6, DECK - 2, -46], look: [6, DECK - 5, 0] }, to: { pos: [8, DECK + 1, -36], look: [10, DECK - 9, 0] }, push: 0.05, drift: 0.25 });
  dir.follow(T0(8), (t, u) => {
    const hx = lerp(-300, 150, prog(t, T0(8), D(8) + 0.2, ease.linear));
    return { pos: [hx - 22 + u * 8, DECK + 6 - u * 3, -20 + u * 3], look: [hx - 6, DECK - 3, 0] };
  });
  dir.add({ t0: T0(9), from: { pos: [-88, DECK - 26, -34], look: [-55, DECK + 1, 0] }, to: { pos: [-62, DECK - 20, -28], look: [-35, DECK + 2, 0] }, push: 0, drift: 0.2 });
  dir.follow(T0(10), (t, u) => { const x = steelFront(t); const my = (DECK + ground(x + 4, 0)) / 2; return { pos: [x - 40, my + 8 - u * 6, -24], look: [x + 4, my, 0] }; });
  { const w = tw[7], [lx, lz] = w.legs[0]; dir.add({ t0: T0(11), orbit: { center: [TX[7] + lx, w.base, lz], radius: 10, radius2: 6.5, height: 3.5, height2: 2.2, a0: 2.4, a1: 3.7, lookY: 0.6 }, push: 0 }); }
  dir.add({ t0: T0(12), from: { pos: [-262, DECK + 2.6, -7], look: [-160, DECK + 1, 0] }, to: { pos: [-212, DECK + 4.5, -9], look: [-100, DECK - 2, 0] }, push: 0, drift: 0.12 });
  dir.add({ t0: T0(13), from: { pos: [-150, 72, -112], look: [-40, 48, 30] }, to: { pos: [-20, 72, -132], look: [90, 44, 30] }, push: 0.06, drift: 0.12, ease: ease.linear });
  dir.add({ t0: T0(14), from: { pos: [-348, vpY + 3.4, -55], look: [-334, vpY + 3.0, -42] }, to: { pos: [-343, vpY + 2.6, -52], look: [-333, vpY + 2.8, -42] }, push: 0, drift: 0.3 });
  { const w = tw[10], [lx, lz] = w.legs[0], fx = TX[10] + lx, fy = w.base, fz = lz;
    dir.follow(T0(15), (t) => {
      const k = ease.in(clamp((t - T0(15)) / (T1(16) - T0(15) + 0.3))), wob = Math.sin(t * 1.3) * 0.6;
      const near = [fx - 5 + (t - T0(15)) * 1.2, fy + 2.2, fz - 6 + wob], far = [fx - 58, fy + 30, fz - 64];
      const lN = [fx + 0.2, fy + 1.0, fz], lF = [TX[10], fy + 28, 10];
      return { pos: near.map((v, j) => lerp(v, far[j], k)), look: lN.map((v, j) => lerp(v, lF[j], k)) };
    });
  }
  dir.add({ t0: T0(17), orbit: { center: [gSpot.x, gSpot.y, gSpot.z], radius: 5.0, radius2: 4.0, height: 0.9, height2: 0.75, a0: Math.PI - 1.25, a1: Math.PI - 0.15, lookY: -0.3 }, push: 0 });
  dir.add({ t0: T0(18), from: { pos: [-288, DECK + 5, -22], look: [-232, DECK, 0] }, to: { pos: [-186, DECK + 3, -15], look: [-140, DECK, 0] }, push: 0, drift: 0.1 });
  dir.follow(T0(19), (t, u) => {
    const x = lerp(-236, GX + 0.5, ease.inOut(clamp(u / 0.8)));
    const k = ease.inOut(clamp((u - 0.35) / 0.6));
    const lA = [x + 30, DECK - 2, 0], lB = [GX + 14, 14, 34];
    return { pos: [x, DECK + 2.1 + Math.sin(t * 7) * 0.05, -0.9], look: lA.map((v, j) => lerp(v, lB[j], k)) };
  });
  dir.follow(T0(20), (t, u) => {
    const k = ease.inOut(clamp((t - T0(20)) / (D(20) + 0.2)));
    const A = [-40, 38, -125], B = [gEnd.x + 4.6, gEnd.y + 1.6, gEnd.z - 5.2];
    const lA = [-140, 70, 0], lB = [gEnd.x, gEnd.y - 1.0, gEnd.z];
    let pos = A.map((v, j) => lerp(v, B[j], k)), look = lA.map((v, j) => lerp(v, lB[j], k));
    if (t > T0(21) - 0.3) { const a = (t - T0(21) + 0.3) * 0.45; const rx = pos[0] - gEnd.x, rz = pos[2] - gEnd.z; pos = [gEnd.x + rx * Math.cos(a) - rz * Math.sin(a), pos[1], gEnd.z + rx * Math.sin(a) + rz * Math.cos(a)]; }
    return { pos, look };
  });

  // never let the camera dip under the terrain
  { const ap = dir.apply.bind(dir); dir.apply = t => { const i = ap(t), c = dir.cam; const gy = ground(c.position.x, c.position.z) + 1.4; if (c.position.y < gy) c.position.y = gy; return i; }; }

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(5), at(/^1882/), at(/^20$/, T0(6)), at(/^301/), at(/^94/), at(/^1900/), at(/^1959/), at(/^2003/), at(/^11$/), T0(14), at(/^2011/), at(/^600/), at(/^225/), T0(17) + 3.0, T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.15, at(/^eight/i, T0(3)), at(/^20$/, T0(6)), at(/^301/), at(/^94/), at(/^1900/), T0(11) + 0.8, at(/^1959/), at(/^2003/), T0(14) + 0.15, T0(17) + 1.3, at(/^2011/), at(/^600/), at(/^225/), T0(21) + 0.15]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  FALLEN.forEach(i => sfx.push({ t: tFall(i) + 1.5, type: 'thud' }));
  sfx.push({ t: T0(16) + 4.1, type: 'thud' }, { t: T0(17) + 3.0, type: 'thud' }, { t: T0(8) + 0.2, type: 'ding' }, { t: T0(20) + 0.5, type: 'ding' }, { t: T0(5) + 0.1, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`kinzua: ${trees.length} trees, loop ${loop.len.toFixed(0)} m, ${stones.length} stones`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
