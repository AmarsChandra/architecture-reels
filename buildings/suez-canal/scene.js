// Suez Canal — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { H, WL, XN, XS, LAKES, lakeE, inLake, SIDE, FRESH, polyAt, polyDist, canalDepth, terrain, withFollow, palm, camel, tent, bird, steamer, dredger, containerShip, scatter, FLATS } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wordAt = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const SAND = 0xe7cf9c;

  // ---------------- world ----------------
  terrain(scene);
  scatter(scene, 5000, rng, (x, z, y) => y > -0.2 && Math.abs(z) > 32 && polyDist(SIDE, x, z) > 26 && polyDist(FRESH, x, z) > 5 && x > XN + 10 && x < XS - 10 && !FLATS.some(([a, b, c, d]) => x > a - 4 && x < c + 4 && z > b - 4 && z < d + 4) && !(x > 10 && x < 120 && z < -25 && z > -80));
  const med = kit.water(scene, [900, 1600], [XN - 440, WL, 0]);
  const red = kit.water(scene, [900, 1600], [XS + 440, WL, 0]);

  // canal: water + sand "cover" segments (cover = not yet dug)
  let aW = 10; while (canalDepth(aW) > -WL) aW += 0.1;           // half-width at the water line
  const waterMat = kit.mat(P.water, { roughness: 0.35, metalness: 0.1, unique: true });
  const coverMat = kit.mat(SAND, { unique: true });
  const segs = [];
  for (let x = XN - 15; x <= XS + 15; x += 10) {
    const s = { x };
    if (!inLake(x, 0, 0.75)) { s.w = kit.box(scene, [10.3, 0.6, 2 * aW + 3], 0, [x, WL - 0.3, 0], { material: waterMat, center: true }); s.w.castShadow = false; }
    if (Math.abs(x) < 444 && !inLake(x, 0, 1.15)) s.c = kit.box(scene, [10.3, 12, 54], 0, [x, -11.97, 0], { material: coverMat });
    segs.push(s);
  }
  // lakes (dry basins until flooded)
  const lakeW = LAKES.map(L => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 56), waterMat); m.rotation.x = -Math.PI / 2; m.scale.set(L.rx * 1.14, L.rz * 1.14, 1); m.position.set(L.cx, WL, L.cz); m.receiveShadow = true; scene.add(m); return m; });

  // denser scrub on the banks south of the Bitter Lakes (S11 low pass)
  scatter(scene, 1100, rng, (x, z, y) => y > -0.2 && Math.abs(z) > 27 && polyDist(FRESH, x, z) > 5 && !(x > 374 && z > 74) && x < XS - 12, [270, -70, 445, 70], 91);
  const foamMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.35 });
  const foam = LAKES.map(L => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 64), foamMat); m.rotation.x = -Math.PI / 2; m.position.y = WL + 0.12; m.visible = false; scene.add(m); return m; });
  // S10/S11 extra life: sea birds, camels on the bank
  const rB = rng(55);
  const birdsD = [], birdsW = [];
  for (let n = 0; n < 9; n++) birdsD.push({ b: bird(kit, scene, 1.4), x0: 120 + n * 9 + rB() * 6, y: 2 + rB() * 6, z: -2 + rB() * 10, v: 14 + rB() * 8, ph: rB() * 6 });
  for (let n = 0; n < 12; n++) birdsW.push(n % 2 ? { b: bird(kit, scene, 1.8), x0: 380 + n * 6 + rB() * 6, y: 7 + rB() * 8, z: 10 + rB() * 20, v: -(8 + rB() * 5), ph: rB() * 6 } : { b: bird(kit, scene, 1.8), x0: 280 + n * 9 + rB() * 6, y: 5 + rB() * 9, z: 14 + rB() * 22, v: 9 + rB() * 6, ph: rB() * 6 });
  const bankCamels = [0, 1, 2, 3, 4].map(n => ({ c: camel(kit, scene, n % 2 ? 0xc79a5e : 0xb3864f), x0: 392 - n * 7, z: 44 + (n % 2) * 2.5 }));
  // 2015 side lane: covered until S17
  let aS = 7; while (canalDepth(aS, 8, 7, 20) > -WL) aS += 0.1;
  const side = [];
  { const tot = polyAt(SIDE, 0)[3];
    for (let d = 0; d <= tot; d += 7) { const [x, z, h] = polyAt(SIDE, d / tot); const s = { x, z, u: d / tot };
      s.w = kit.box(scene, [7.6, 0.6, 2 * aS + 3], 0, [x, WL - 0.3, z], { material: waterMat, center: true }); s.w.rotation.y = h; s.w.castShadow = false;
      if (Math.abs(z) > 29) { s.c = kit.box(scene, [8, 11, 2 * 20 + 2], 0, [x, -10.97, z], { material: coverMat }); s.c.rotation.y = h; }
      side.push(s); } }

  // red route line (hook)
  const routeMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const route = [];
  for (let x = XN + 4; x < XS - 4; x += 12) route.push(kit.box(scene, [7, 0.25, 2.2], 0, [x, 0.12, 0], { material: routeMat }));

  // fresh-water canal from the Nile + palms
  const freshMat = kit.mat(0x5fb0d8, { roughness: 0.3, unique: true });
  const fresh = [], palms = [];
  { const tot = polyAt(FRESH, 0)[3]; const rp = rng(21);
    for (let d = 0; d <= tot; d += 3.5) { const [x, z, h] = polyAt(FRESH, d / tot); const m = kit.box(scene, [4.2, 0.22, 4.4], 0, [x, H(x, z) + 0.06, z], { material: freshMat }); m.rotation.y = h; m.castShadow = false; fresh.push({ m, u: d / tot }); }
    for (let d = 6; d <= tot; d += 5.5) { const [x, z, h] = polyAt(FRESH, d / tot); const sd = (Math.floor(d / 5.5) % 2 ? 1 : -1) * (4.5 + rp() * 3);
      const px = x + Math.sin(h) * sd, pz = z + Math.cos(h) * sd; const p = palm(kit, scene, [px, H(px, pz), pz], 0.7 + rp() * 0.5, d); palms.push({ p, u: d / tot });
      if (rp() < 0.55) { const fx2 = x - Math.sin(h) * sd * 2.4, fz2 = z - Math.cos(h) * sd * 2.4; const fld = kit.box(scene, [7 + rp() * 4, 0.3, 5 + rp() * 3], [0x86c26a, 0x9ccf7a, 0x6faa55][Math.floor(rp() * 3)], [fx2, H(fx2, fz2) - 0.05, fz2]); fld.rotation.y = h; fld.castShadow = false; palms.push({ p: fld, u: d / tot }); } } }

  // towns (flat plots): Port Said, Ismailia, Suez
  kit.city(scene, [-440, 48, -378, 160], { seed: 4, minH: 4, maxH: 16, cell: 11, fill: 0.75 });
  kit.city(scene, [-80, 70, -20, 122], { seed: 8, minH: 3, maxH: 10, cell: 10, fill: 0.7 });
  kit.city(scene, [384, 84, 444, 168], { seed: 12, minH: 4, maxH: 14, cell: 11, fill: 0.75 });
  // lighthouse at Port Said
  { const g = new THREE.Group(); g.position.set(XN + 14, -8, 36); scene.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3, 34, 8), kit.mat(0xf4f1ea)); m.position.y = 17; m.castShadow = true; g.add(m);
    kit.box(g, [3.2, 2.5, 3.2], 0xffc94a, [0, 34, 0], { emissive: 0xffa400, emissiveIntensity: 0.6 }); kit.box(g, [4, 1, 4], 0x3a3f47, [0, 36.5, 0]); }

  // camel caravan (hook)
  const caravan = [];
  for (let n = 0; n < 7; n++) { const c = camel(kit, scene, n % 3 ? 0xc79a5e : 0xb3864f); c.rotation.y = Math.PI / 2; caravan.push({ c, x: -4 + (n % 2) * 3, z0: 182 + n * 6.5 }); }
  const herders = [0, 1].map(n => kit.person(scene, [0, 0, 0], 1.1));

  // ---------------- dig camp (S2-S6) ----------------
  const rD = rng(33);
  const diggers = [];
  for (let n = 0; n < 130; n++) {
    const p = kit.person(scene, [0, 0, 0], 1);
    const basket = kit.box(p, [0.7, 0.35, 0.7], 0x9a7b4f, [0, 1.75, 0]);
    diggers.push({ p, x: 18 + rD() * 80, sd: rD() < 0.5 ? -1 : 1, a0: rD() * 18, ph: rD() * 6, v: 0.6 + rD() * 0.6 });
  }
  const waterGuy = diggers.filter(d => d.sd < 0).sort((a, b) => Math.abs(a.x - 72) - Math.abs(b.x - 72))[0];
  const tents = [];
  for (let n = 0; n < 16; n++) { const x = 22 + (n % 8) * 12 + rD() * 3, z = -36 - Math.floor(n / 8) * 13 - rD() * 3; tents.push(tent(kit, scene, [x, H(x, z), z], n % 3 ? 0xf4efe2 : 0xe9d9b8, 1 + rD() * 0.3)); }
  const jars = [];
  for (let n = 0; n < 8; n++) { const x = 34 + n * 3.2, z = -31; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.4, 8), kit.mat(0xb5653c)); m.position.set(x, H(x, z) + 0.7, z); m.castShadow = true; scene.add(m); jars.push(m); }
  const bubWater = kit.bubble(scene, 'Water?', [0, 0, 0], 5); bubWater.visible = false;
  // drifting sand (S6)
  const fillMat = kit.mat(0xd9bd85, { unique: true });
  const fill = kit.box(scene, [84, 1, 22], 0, [57, 0, 0], { material: fillMat }); fill.visible = false;
  const grains = [];
  { const gm = kit.mat(0xdcc08a); for (let n = 0; n < 160; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.5), gm); scene.add(m); m.visible = false; grains.push({ m, x: 14 + rD() * 92, sd: rD() < 0.6 ? 1 : -1, ph: rD(), sp: 0.5 + rD() * 0.6 }); } }

  // ---------------- dredgers (S7) ----------------
  const dredgers = [[-330, 1], [-268, -1], [-206, 1]].map(([x, sd]) => { const d = dredger(kit, scene, 30, sd); d.position.set(x, WL, -sd * 4); return { d, x, sd }; });
  const mounds = dredgers.map(({ x, sd }) => { const m = new THREE.Mesh(new THREE.ConeGeometry(9, 5, 7), kit.mat(0xd2b47c)); m.position.set(x + 3, 0, sd * 31); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });

  // ---------------- cross-section diagram (S8-S10) ----------------
  const DZ = -1500, dia = new THREE.Group(); dia.position.set(0, 0, DZ); scene.add(dia);
  kit.box(dia, [520, 1, 240], 0xdccfae, [0, -22, -40]);                              // table
  kit.box(dia, [160, 6, 6], 0xc9a46c, [0, -14, -3]);                                 // bed below channel
  kit.box(dia, [160, 14, 8], SAND, [0, -14, -10]);                                   // far bank
  for (const [y, c] of [[-13.2, 0xb48a55], [-11, 0xc9a46c]]) kit.box(dia, [160.2, 0.8, 0.1], c, [0, y, 0.02]);
  kit.box(dia, [60, 4, 14], 0x9c8460, [-110, -20, -7]); kit.box(dia, [60, 4, 14], 0x9c8460, [110, -20, -7]);   // sea floors
  const diaWaterMat = kit.mat(0x4f9fca, { roughness: 0.3, unique: true });
  const dSea = [-110, 110].map(x => kit.box(dia, [60, 1, 14], 0, [x, -16, -7], { material: diaWaterMat }));
  const dSegs = [];
  for (let x = -78; x <= 78; x += 4) dSegs.push({ x, m: kit.box(dia, [4.05, 1, 6], 0, [x, -8, -3], { material: diaWaterMat }) });
  for (let n = 0; n < 14; n++) { const x = -74 + n * 11.5; const c = new THREE.Mesh(new THREE.ConeGeometry(3 + (n % 3), 2.5 + (n % 2) * 1.5, 6), kit.mat(0xeed8a6)); c.position.set(x, 1, -11); c.castShadow = true; dia.add(c); }
  for (let n = 0; n < 5; n++) palm(kit, dia, [-60 + n * 30, 0, -12.5], 0.7, n);
  const dashMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dashes = []; for (let x = -138; x <= 138; x += 6) dashes.push(kit.box(dia, [3.6, 0.5, 0.5], 0, [x, WL + 0.4, 0.6], { material: dashMat }));
  const dShips = [0, 1].map(n => { const s = steamer(kit, dia, 0x2b2b2b, n ? 0x2f6fd0 : 0xe8402f); s.scale.setScalar(0.45); return s; });
  // detail: strata blocks with seams, sea chop, pebbles
  { const rs = rng(9), cols = [0xc9a46c, 0xb48a55, 0xd8b680, 0xa57d4c];
    for (const [y0, h] of [[-14, 2], [-12, 2.2], [-9.8, 1.8]]) for (let x = -80; x < 80;) { const w = Math.min(80 - x, 5 + rs() * 12); kit.box(dia, [w - 0.15, h - 0.1, 0.3], cols[Math.floor(rs() * 4)], [x + w / 2, y0, 0.05]); x += w; }
    for (let n = 0; n < 40; n++) { const x = -78 + rs() * 156; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + rs() * 0.9, 0), kit.mat([0x8f8a4a, 0xa39a6a, 0x9b8a6b][n % 3])); m.position.set(x, 0.3, -7 - rs() * 6); m.castShadow = true; dia.add(m); } }
  { const rs = rng(12), gm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), 420), o = new THREE.Object3D(), c = new THREE.Color();
    for (let n = 0; n < 420; n++) { const s = 0.3 + rs() * rs() * 1.4; o.position.set(-170 + rs() * 340, -21, 2 + rs() * 60); o.scale.set(s * (1 + rs()), s * 0.6, s); o.rotation.y = rs() * 6; o.updateMatrix(); gm.setMatrixAt(n, o.matrix); gm.setColorAt(n, c.setHex([0xb7a98a, 0x9b8a6b, 0x8f8a4a, 0xc9b994][n % 4])); }
    gm.castShadow = gm.receiveShadow = true; dia.add(gm); }
  const chop = []; { const rs = rng(10); for (let n = 0; n < 50; n++) { const m = kit.box(dia, [2 + rs() * 2, 0.5, 1.2], 0x8fd0ee, [0, 0, 0], { center: true }); chop.push({ m, x: (n % 2 ? 1 : -1) * (84 + rs() * 52), z: -rs() * 13, ph: rs() * 6 }); } }

  // ---------------- Bitter Lakes (S11) ----------------
  const lblLakes = kit.label(scene, 'BITTER LAKES', [205, 44, -10], 20); lblLakes.visible = false;

  // ---------------- Port Said blocks (S12-S13) ----------------
  const blockMat = new THREE.MeshStandardMaterial({ color: 0xbfbab0, roughness: 0.9 });
  const blocks = [];
  for (const [zc, x1] of [[38, XN - 120], [-38, XN - 95]]) {
    for (let x = XN + 6; x > x1; x -= 4.2) for (let l = 0; l < 3; l++) for (const dz of [-2.2, 2.2]) blocks.push({ x: x + (l % 2) * 1.2, y: -11 + l * 4.2, z: zc + dz, ry: (blocks.length * 0.37) % 0.3 });
  }
  blocks.sort((a, b) => (Math.abs(a.x - XN) + a.y * 0.4) - (Math.abs(b.x - XN) + b.y * 0.4));
  const blockIM = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 4, 4), blockMat, blocks.length); blockIM.castShadow = blockIM.receiveShadow = true; blockIM.frustumCulled = false; scene.add(blockIM);
  const yard = new THREE.Group(); scene.add(yard);
  const yardBlocks = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -414 + i * 5.5, z = -88 + j * 6; yardBlocks.push(kit.box(yard, [4, 4, 4], 0xc9c4ba, [x, H(x, z), z])); }
  for (let i = 0; i < 7; i++) kit.box(yard, [0.3, 4.4, 26], 0x7d6a55, [-416.7 + i * 5.5, H(-400, -76), -76]);   // mould frames
  const yardWorkers = kit.crowd(yard, 16, [-420, -95, -382, -50], H(-400, -70), 5);
  const cr = kit.crane(scene, [-430, -56], 32, 46); cr.group.visible = false;
  const lbl20 = kit.label(scene, '20 t BLOCKS', [XN - 30, 24, -30], 7); lbl20.visible = false;

  // ---------------- ships ----------------
  const steamers = [0, 1, 2].map(n => { const s = steamer(kit, scene, n === 1 ? 0x3a3f47 : 0x2b2b2b, [0xe8402f, 0x2f6fd0, 0xf2c14e][n]); s.visible = false; return s; });
  const depthRod = kit.rod(scene, [-322, -9, -14], [-322, WL + 0.3, -14], 0.45, 0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 }); depthRod.visible = false;
  const depthTicks = [-9, WL + 0.3].map(y => kit.box(scene, [3.5, 0.4, 0.4], 0xe8402f, [-322, y, -14], { center: true })); depthTicks.forEach(o => (o.visible = false));
  const lbl1869 = kit.label(scene, '1869', [-330, 22, 0], 9); lbl1869.visible = false;
  const lbl8 = kit.label(scene, '≈ 8 m DEEP', [-322, 9, -14], 5); lbl8.visible = false;

  const hulls = [0x2f4f6f, 0x7a2f2f, 0x2f5f4a, 0x3a3f47, 0x4a3f6f, 0x2f4f6f, 0x6f4a2f, 0x2f5f6f, 0x5a5f2f];
  const boxes = hulls.map((c, n) => { const s = containerShip(kit, scene, 58, 9.5, c, 100 + n, rng); s.visible = false; return s; });
  const south = boxes.slice(0, 5), north = boxes.slice(5, 9);
  const lbl35 = kit.label(scene, '35 km NEW LANE', [-250, 34, -72], 10); lbl35.visible = false;

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 2.0); gus.visible = false;
  const zzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 2.4); zzz.visible = false;
  const huh = kit.bubble(scene, 'Huh?!', [0, 0, 0], 2.6); huh.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); nextB.visible = false;
  const hud = [];
  const mkHud = (text, frac, ny, opts) => { const l = kit.label(scene, text, [0, 0, 0], frac * 2 * 20 * Math.tan(25 * Math.PI / 180), opts); l.visible = false; hud.push({ l, ny }); return l; };
  const hud164 = mkHud('164 km', 0.12, 0.72);
  const title = mkHud('SUEZ CANAL', 0.13, 0.76);
  const sub = mkHud('Egypt · 1869', 0.065, 0.36);
  const lblNoLocks = mkHud('NO LOCKS', 0.11, 0.72);
  const lblTide = mkHud('≈ 2 m TIDE', 0.1, 0.72);
  const lbl60 = mkHud('60 m CHUTES', 0.1, 0.72);
  const lblConvoy = mkHud('ONE-WAY CONVOY', 0.1, 0.72);
  const lblSame = mkHud('SAME LEVEL', 0.075, -0.66);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.add(new THREE.Vector3(x, 0, z)); };
  const shipAt = (g, x, z, h = 0) => { g.position.set(x, WL, z); g.rotation.y = h; };
  const sec = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 - 0.02 <= t) i = k; return i; };
  const overlays = [];
  const _o = new THREE.Vector3();

  // ---------------- timeline ----------------
  on(t => {
    overlays.forEach(o => { if (o.userData._bandP) { o.position.copy(o.userData._bandP); o.userData._bandP = null; } });
    const si = sec(t);
    const gk = prog(t, T0(18) - 0.2, 1.4);
    setGolden(gk);
    const fx = [-10, 0, 60, 60, -60, 20, 60, -268, 0, 0, 0, 300, -440, -440, -330, 0, 120, -230, -60, -60][si];
    const fz = [150, 0, -20, -20, 80, 40, 0, 0, DZ, DZ, DZ, 0, -30, -30, 0, 0, 0, -60, 20, 20][si];
    sun.position.set(120 + 120 * gk, 200 - 140 * gk, 140); focusSun(fx, fz);

    // --- canal state ---
    const front = lerp(XN - 20, XS + 20, prog(t, T0(1) + 0.15, D(1) - 0.2, ease.inOut));
    const coverOn = x => t < T0(1) ? true : t < T0(2) ? x > front : t < T0(11) ? x > 100 : false;
    const waterOn = x => t < T0(1) ? false : t < T0(2) ? x < front - 6 : t < T0(7) ? false : t < T0(11) ? x < -150 : true;
    const tideOn = t >= T0(11) && t < T0(12);
    segs.forEach(s => {
      if (s.c) s.c.visible = coverOn(s.x);
      if (s.w) { s.w.visible = waterOn(s.x);
        let y = WL - 0.3;
        if (t < T0(2)) y -= 6 * (1 - clamp((front - s.x) / 60));
        if (tideOn) { const A = 1.3 * clamp((s.x - 330) / 110); y += A * Math.sin((t - T0(11)) * 3.2 - (s.x - 450) * 0.025); }
        s.w.position.y = y; }
    });
    route.forEach(r => (r.visible = t < T0(2) && (t < T0(1) || r.position.x > front) && r.position.x < lerp(XN, XS + 30, prog(t, 0.3, 3.6, ease.out))));
    // lakes
    lakeW.forEach((m, n) => {
      const L = LAKES[n]; let k = 0;
      if (t >= T0(1) && t < T0(2)) k = clamp((front - (L.cx - L.rx)) / (2 * L.rx));
      else if (t >= T0(11)) k = n === 0 ? 1 : prog(t, T0(11) + (n === 2 ? 0.2 : 1.6), n === 2 ? 2.4 : 3.6, ease.inOut);
      const grow = t >= T0(11) && n > 0;
      m.visible = k > 0.001;
      if (grow) { const ex = L.cx + L.rx * 1.05; m.position.set(lerp(ex, L.cx, k), WL - 0.04, L.cz); const sc = Math.max(0.02, k); m.scale.set(L.rx * 1.14 * sc, L.rz * 1.14 * sc, 1); }
      else { m.position.set(L.cx, lerp(-L.d + 0.4, WL, k), L.cz); m.scale.set(L.rx * 1.14, L.rz * 1.14, 1); }
      const f = foam[n]; f.visible = grow && k > 0.01 && k < 0.995; if (f.visible) { f.position.x = m.position.x; f.position.z = m.position.z; f.scale.set(m.scale.x, m.scale.y, 1); }
    });
    // side lane
    const sk = prog(t, T0(17) + 0.2, 2.2, ease.inOut);
    side.forEach(s => { const dug = t >= T0(17) && s.u < sk; if (s.c) s.c.visible = !dug; s.w.visible = dug || t >= T0(17) + 2.4; s.w.position.y = WL - 0.3 - (s.u > sk - 0.08 && t < T0(17) + 2.4 ? 4 : 0); });

    // --- S0 caravan ---
    caravan.forEach(({ c, x, z0 }, n) => { const z = z0 - t * 2.6; c.position.set(x, H(x, z) - 0.05, z); c.userData.walk(t, n); c.visible = t < T0(2); });
    herders.forEach((p, n) => { const x = n ? -7 : 3.5, z = 179 + n * 30 - t * 2.6; p.position.set(x, H(x, z), z); p.visible = t < T0(2); });
    showPop(hud164, t, 0.6, T0(1));

    // --- S2-S6 dig camp ---
    const camp = t >= T0(2) && t < T0(7);
    diggers.forEach(d => {
      d.p.visible = camp; if (!camp) return;
      const a = 3 + ((d.a0 + Math.abs(((t * d.v * 3 + d.ph * 5) % 36) - 18)) % 19);
      const z = d.sd * a, x = d.x + Math.sin(t * 0.7 + d.ph) * 1.5;
      d.p.position.set(x, H(x, z) + Math.abs(Math.sin(t * 8 + d.ph)) * 0.12, z); d.p.rotation.y = d.ph;
      if (t >= T0(6)) d.p.position.y = Math.max(d.p.position.y, -9.3 + Math.max(0.01, 0.4 + 5.2 * prog(t, T0(6) + 0.6, D(6) - 0.6, ease.inOut)));
    });
    tents.forEach(o => (o.visible = t < T0(11)));
    const thirsty = t >= T0(3) && t < T0(4);
    jars.forEach((j, n) => (j.rotation.z = thirsty ? Math.PI / 2 * clamp((t - T0(3) - 0.3 - n * 0.15) * 3) : 0));
    { const d = waterGuy, p = d.p.position; bubWater.position.set(p.x - 0.5, p.y + 2.6, p.z); }
    showPop(bubWater, t, T0(3) + 0.5, T0(4));
    // fresh-water canal grows from the Nile
    const fk = prog(t, T0(4) + 0.25, D(4) + D(5) - 0.3, ease.cruise);
    fresh.forEach(f => (f.m.visible = t >= T0(4) && f.u <= fk));
    palms.forEach(({ p, u }) => { const ta = T0(4) + 0.25 + 0.1; const k = t < T0(4) ? 0 : clamp((fk - u) * 12); p.visible = k > 0.01; if (p.visible) kit.popScale(p, ease.back(k) * 1); if (p.userData.crown) p.userData.crown.rotation.y = Math.sin(t * 1.3 + u * 20) * 0.08; });
    // S6 sand drift
    const sandOn = t >= T0(6) && t < T0(7);
    const fk2 = prog(t, T0(6) + 0.6, D(6) - 0.6, ease.inOut);
    const fsc = Math.max(0.01, 0.4 + 5.2 * fk2), fillTop = -9.3 + fsc;
    fill.visible = sandOn; fill.scale.y = fsc; fill.position.y = -9.3 + fsc / 2;
    grains.forEach(g => {
      g.m.visible = sandOn; if (!sandOn) return;
      const u = ((t - T0(6)) * g.sp + g.ph) % 1, z = g.sd * lerp(46, 2, u), x = g.x + u * 6;
      const ground = Math.max(H(x, z), fillTop);
      g.m.position.set(x, Math.max(ground, lerp(3.5, -6, u * u)) + 0.3 + Math.sin(u * 30 + g.ph * 9) * 0.4, z); g.m.rotation.set(u * 9, g.ph * 6, u * 5);
    });

    // --- S7 dredgers ---
    const dOn = t >= T0(7) && t < T0(8);
    dredgers.forEach(({ d, x }, n) => { d.visible = dOn; if (dOn) { d.userData.anim(t + n * 0.37); d.position.x = x + (t - T0(7)) * 1.2; d.rotation.z = Math.sin(t * 1.6 + n) * 0.012; } });
    mounds.forEach((m, n) => { m.visible = t >= T0(7) && t < T0(11); m.scale.y = Math.max(0.05, 0.3 + prog(t, T0(7), D(7)) * 0.9); m.position.x = dredgers[n].x + 3 + (dOn ? (t - T0(7)) * 1.2 : 0); });
    showPop(lbl60, t, T0(7) + wordOffset60, T0(8));

    // --- S8-S10 diagram ---
    const tideD = t >= T0(10) && t < T0(11) ? 1 : 0;
    const dashK = prog(t, T0(9) + 0.3, 2.2, ease.out);
    dashes.forEach((m, n) => (m.visible = n / dashes.length < dashK || t >= T0(10)));
    const seaTop = x => WL + tideD * (x > 0 ? 1.8 : 0) * Math.sin((t - T0(10)) * 4.2) * (x > 0 ? 1 : 0);
    dSea.forEach((m, n) => { const top = n ? seaTop(1) : WL; m.scale.y = top + 16; m.position.y = -16 + m.scale.y / 2; });
    dSegs.forEach(s => { const A = tideD * 1.8 * clamp((s.x + 85) / 165); const top = WL + A * Math.sin((t - T0(10)) * 4.2 - (78 - s.x) * 0.02); s.m.scale.y = top + 8; s.m.position.y = -8 + s.m.scale.y / 2; });
    dShips.forEach((s, n) => { s.position.set(n ? 60 - (t - T0(8)) * 9 : -70 + (t - T0(8)) * 9, WL + (n && tideD ? 1.6 * Math.sin((t - T0(10)) * 4.2 - 0.3) : 0), -3); s.rotation.y = n ? Math.PI : 0; s.userData.anim(t); });
    chop.forEach(c => { c.m.position.set(c.x + Math.sin(t * 1.5 + c.ph) * 1.5, (c.x > 0 ? seaTop(1) : WL) + 0.1 + 0.3 * Math.sin(t * 4 + c.ph), c.z); c.m.visible = t >= T0(8) && t < T0(11); });
    showPop(lblNoLocks, t, T0(9) + 0.2, T0(10));
    showPop(lblSame, t, T0(9) + 1.6, T0(10));
    showPop(lblTide, t, T0(10) + 0.4, T0(11));

    // --- S11 ---
    showPop(lblLakes, t, T0(11) + 0.6, T0(12));
    birdsD.forEach(({ b, x0, y, z, v, ph }) => { b.visible = t >= T0(10) && t < T0(11); if (!b.visible) return; b.position.set(x0 - (t - T0(10)) * v, y + Math.sin(t * 2 + ph) * 0.8, DZ + z); b.rotation.y = Math.PI; b.userData.flap(t + ph); });
    birdsW.forEach(({ b, x0, y, z, v, ph }) => { b.visible = tideOn; if (!b.visible) return; b.position.set(x0 + (t - T0(11)) * v, y + Math.sin(t * 2 + ph), z); b.rotation.y = (v < 0 ? Math.PI : 0) + 0.1 * Math.sin(t + ph); b.userData.flap(t + ph); });
    bankCamels.forEach(({ c, x0, z }, n) => { c.visible = tideOn; if (!tideOn) return; const x = x0 - (t - T0(11)) * 2.4; c.position.set(x, H(x, z) - 0.05, z); c.rotation.y = Math.PI; c.userData.walk(t, n); });
    red.position.y = WL + (tideOn ? 1.3 * Math.sin((t - T0(11)) * 3.2) : 0);

    // --- S12-S13 Port Said blocks ---
    const bk = t < T0(12) ? 0 : clamp((t - T0(12) - 0.2) / (D(12) + D(13) - 0.6));
    { const o = new THREE.Object3D(); const nOn = bk * blocks.length;
      blocks.forEach((b, i) => { const k = clamp(nOn - i); const drop = k < 1 ? (1 - ease.in(clamp(k * 1.0))) : 0;
        o.position.set(b.x, b.y + 2 + drop * 30, b.z); o.rotation.set(0, b.ry + drop * 1.5, 0);
        o.scale.setScalar(t >= T0(12) && (k > 0 || t >= T0(14)) ? 1 : 1e-4); if (t >= T0(14)) { o.position.set(b.x, b.y + 2, b.z); o.rotation.set(0, b.ry, 0); o.scale.setScalar(1); }
        o.updateMatrix(); blockIM.setMatrixAt(i, o.matrix); });
      blockIM.instanceMatrix.needsUpdate = true; }
    yardBlocks.forEach((b, n) => { const k = t < T0(12) ? 1 : clamp((t - T0(12)) * 3 - n * 0.12); kit.popScale(b, t >= T0(12) && t < T0(14) ? ease.back(clamp(k)) : 1); });
    yardWorkers.forEach((p, n) => (p.position.x = -420 + ((n * 7 + t * 2.4) % 38)));
    cr.group.visible = t >= T0(12) && t < T0(14);
    if (cr.group.visible) { const sw = Math.sin((t - T0(12)) * 1.6); cr.aim(lerp(-440, -470, (sw + 1) / 2), lerp(14, 4, (sw + 1) / 2), lerp(-60, -38, (sw + 1) / 2)); }
    showPop(lbl20, t, T0(13) + wordOffset20, T0(14));

    // --- S14 opening (x-ray water) + S15 Gus ride ---
    const xr = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 1.6, 0.5) : 0;
    waterMat.transparent = xr > 0; waterMat.opacity = 1 - 0.55 * xr; waterMat.depthWrite = xr < 0.5;
    depthRod.visible = xr > 0.3; depthTicks.forEach(o => (o.visible = xr > 0.3));
    steamers.forEach((s, n) => {
      if (t >= T0(14) && t < T0(15)) { s.visible = true; shipAt(s, -395 + n * 42 + (t - T0(14)) * 7, n === 1 ? -6 : 4); }
      else if (n === 0 && t >= T0(15) && t < T0(16)) { s.visible = true; const k = prog(t, T0(15), D(15) * 0.86, ease.inOut); shipAt(s, lerp(-380, 500, k), 0); }
      else if (n === 1 && tideOn) { s.visible = true; shipAt(s, 330 + (t - T0(11)) * 12, 7); }
      else s.visible = false;
      if (s.visible) s.userData.anim(t + n);
    });
    showPop(lbl1869, t, wordAt(/1869|eighteen/i, T0(14)) ?? T0(14) + 1.5, (wordAt(/^eight\W*$/i, T0(14) + 1.6) ?? T0(14) + 3) - 0.1);
    showPop(lbl8, t, wordAt(/^eight\W*$/i, T0(14) + 1.6) ?? T0(14) + 3, T0(15));

    // --- S16 convoys ---
    const conv = t >= T0(16) && t < T0(17);
    south.forEach((s, n) => { s.visible = conv || t >= T0(17); });
    north.forEach((s, n) => { s.visible = (conv && true) || (t >= T0(17) && t < T0(18) && n < 3); });
    if (conv) {
      south.forEach((s, n) => shipAt(s, 70 + (t - T0(16)) * 9 - n * 72, 0));
      north.forEach((s, n) => shipAt(s, 140 + n * 30, 22 + (n % 2) * 6, Math.PI + 0.25 + Math.sin(t * 0.5 + n) * 0.03));
    }
    showPop(lblConvoy, t, T0(16) + 0.4, T0(17));
    if (t >= T0(17) && t < T0(18)) {
      south.forEach((s, n) => shipAt(s, -420 + (t - T0(17)) * 12 + n * 80, 0));
      const tot = polyAt(SIDE, 0)[3];
      north.forEach((s, n) => { const u = 1 - clamp((t - T0(17) - 2.4) * 14 / tot + n * 0.3 - 0.06); const [x, z, h] = polyAt(SIDE, u); shipAt(s, x, z, h + Math.PI); s.visible = n < 3 && t > T0(17) + 2.4; });
    }
    showPop(lbl35, t, wordAt(/^35|thirty/i, T0(17)) ?? T0(17) + 1, T0(18));
    if (t >= T0(18)) south.forEach((s, n) => shipAt(s, -175 + (t - T0(18)) * 8 - n * 80, 0));

    // --- Gus ---
    let gp = null;
    if (t >= T0(15) && t < T0(16)) {
      const s = steamers[0]; s.updateMatrixWorld(); gp = s.userData.mastTop.clone().applyMatrix4(s.matrixWorld);
      const wake = t > T0(15) + D(15) * 0.78;
      gus.position.copy(gp); gus.rotation.y = wake ? 0.9 + Math.sin(t * 9) * 0.3 : 0.2; gus.userData.flap(t, wake && Math.sin(t * 5) > 0.3);
      gus.scale.setScalar(2.0); gus.rotation.z = wake ? 0 : 0.18;
      zzz.position.set(gp.x - 0.6, gp.y + 2.8 + 0.2 * Math.sin(t * 3), gp.z);
      huh.position.set(gp.x - 0.6, gp.y + 3.0, gp.z);
      vis(zzz, t, T0(15) + 0.25, T0(15) + D(15) * 0.78); if (zzz.visible) pop(zzz, t, T0(15) + 0.25);
      showPop(huh, t, T0(15) + D(15) * 0.8, T0(16));
    } else { zzz.visible = false; huh.visible = false; }
    if (t >= T0(19)) {
      const s = south[0]; s.updateMatrixWorld(); gp = s.userData.bowTop.clone().applyMatrix4(s.matrixWorld);
      const k = prog(t, T0(19), 0.9, ease.out);
      gus.position.set(gp.x + lerp(8, 0, k), gp.y + lerp(9, 0, k), gp.z + lerp(10, 0, k)); gus.rotation.y = -0.4 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.rotation.z = 0; gus.userData.flap(t, k < 0.98);
      nextB.position.set(gp.x - 0.5, gp.y + 3.4, gp.z);
      showPop(nextB, t, T0(19) + 1.0, 1e9);
    } else nextB.visible = false;
    gus.visible = gp !== null;

    // --- titles ---
    showPop(title, t, T0(18) + 0.5, T0(19));
    showPop(sub, t, T0(18) + 1.0, T0(19));
  });
  // offsets of the "sixty" and "twenty" words inside their sentences
  const wordOffset60 = (wordAt(/^60|sixty/i, T0(7)) ?? T0(7) + 3) - T0(7) - 0.1;
  const wordOffset20 = (wordAt(/^20|twenty/i, T0(13)) ?? T0(13) + 2) - T0(13) - 0.1;

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) { o.material.depthTest = false; if (!hud.some(h => h.l === o)) overlays.push(o); } });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: low and fast over the dunes past the caravan, rising to see the route
  dir.follow(0, (t, u) => {
    const zc = 196 - t * 2.6, z = zc + lerp(36, -8, u), x = lerp(-10.5, -8.5, u);
    const y = Math.max(H(x, z), H(x, z - 4), H(x + 3, z)) + 3.0 + 3 * ease.in(u);
    return { pos: [x, y, z], look: [-1, H(-1, zc) + 3.6, z - 14] };
  });
  // S1 sea pours in: chase the water front
  dir.follow(T0(1), (t, u) => { const f = lerp(XN - 20, XS + 20, prog(t, T0(1) + 0.15, D(1) - 0.2, ease.inOut)); return { pos: [f - 46, 24, 46], look: [f + 18, -3, 0] }; });
  dir.add({ t0: T0(2), from: { pos: [34, -4.2, -15], look: [50, -6.5, 0] }, to: { pos: [62, -4.2, -15], look: [78, -6.5, 0] }, ease: ease.linear, push: 0, drift: 0.2 });
  dir.add({ t0: T0(3), from: { pos: [150, 40, -110], look: [60, -4, -6] }, to: { pos: [86, 7, -34], look: [58, -5, 2] }, ease: ease.linear, push: 0.06, drift: 0.5 });
  // S4-S5 follow the fresh-water canal front
  dir.follow(T0(4), (t, u) => {
    const k = prog(t, T0(4) + 0.25, D(4) + D(5) - 0.3, ease.cruise), [x, z, h] = polyAt(FRESH, Math.max(0.005, k));
    const fx = Math.cos(h), fz = -Math.sin(h);
    const cx = x - fx * 15 + fz * 8, cz = z - fz * 15 - fx * 8;
    return { pos: [cx, Math.max(H(cx, cz), 0) + 6.5, cz], look: [x + fx * 12, 0.5, z + fz * 12] };
  });
  dir.add({ t0: T0(6), from: { pos: [104, -2.5, 10], look: [40, -6, -2] }, to: { pos: [74, 1, -12], look: [30, -5, 4] }, push: 0.05, drift: 0.3 });
  dir.add({ t0: T0(7), from: { pos: [-222, 16, -44], look: [-262, 5, 0] }, to: { pos: [-258, 10, -36], look: [-282, 6, 4] }, push: 0.05, drift: 0.4 });
  // S8-S9 track along the cross-section
  dir.add({ t0: T0(8), from: { pos: [-118, 14, DZ + 30], look: [-92, -6, DZ] }, to: { pos: [58, 2, DZ + 26], look: [84, -6, DZ] }, ease: ease.linear, push: 0, drift: 0.1 });
  dir.add({ t0: T0(10), from: { pos: [56, 6.5, DZ + 9], look: [92, -1, DZ - 8] }, to: { pos: [124, 5, DZ + 11], look: [150, -2, DZ - 6] }, ease: ease.linear, push: 0, drift: 0.15 });
  dir.add({ t0: T0(11), from: { pos: [428, 3.8, 37], look: [390, 0, 22] }, to: { pos: [302, 6.5, 45], look: [232, -2, 16] }, ease: ease.linear, push: 0.03, drift: 0.12 });
  dir.add({ t0: T0(12), from: { pos: [-386, 7, -106], look: [-405, 1, -76] }, to: { pos: [-470, 12, -92], look: [-500, -2, -40] }, ease: ease.linear, push: 0.04, drift: 0.45 });
  dir.add({ t0: T0(14), from: { pos: [-280, 12, -44], look: [-345, -2, 0] }, to: { pos: [-318, 5, -34], look: [-330, -3, -6] }, push: 0.05, drift: 0.5 });
  // S15 ride with Gus (slow orbit around him while the ship races down the canal)
  dir.follow(T0(15), (t, u) => {
    const s = steamers[0]; const p = s.userData.mastTop.clone().applyMatrix4(s.matrixWorld); const a = lerp(0.45, 1.35, u);
    return { pos: [p.x - 12 * Math.cos(a), p.y + 1.2, p.z + 12 * Math.sin(a)], look: [p.x, p.y - 1.0, p.z] };
  });
  dir.add({ t0: T0(16), from: { pos: [30, 20, 50], look: [90, 0, 0] }, to: { pos: [130, 26, 80], look: [175, 0, 10] }, ease: ease.linear, push: 0.03, drift: 0.25 });
  dir.add({ t0: T0(17), from: { pos: [-120, 40, -150], look: [-220, -2, -50] }, to: { pos: [-230, 26, -130], look: [-280, -2, -40] }, ease: ease.linear, push: 0.04, drift: 0.3 });
  dir.add({ t0: T0(18), from: { pos: [-320, 70, 120], look: [-170, 0, 0] }, to: { pos: [-150, 24, 56], look: [-176, 4, 0] }, ease: ease.inOut, push: 0, drift: 0.2 });
  dir.follow(T0(19), (t, u) => {
    const s = south[0]; const p = s.userData.bowTop.clone().applyMatrix4(s.matrixWorld);
    return { pos: [p.x + 7 + 10 * u, p.y + 2.5 + 24 * ease.inOut(u), p.z + 6 + 14 * u], look: [p.x - 1 - 8 * u, p.y + 4.5 - 6 * u, p.z] };
  });

  // band keeper + HUD labels: runs after the camera is placed
  const baseApply = dir.apply.bind(dir);
  const f = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3();
  dir.apply = t => {
    const i = baseApply(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(f);
    r.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
    const tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    hud.forEach(({ l, ny }) => { if (!l.visible) return; const Dd = 20; l.position.copy(camera.position).addScaledVector(f, Dd).addScaledVector(up, ny * Dd * tf); });
    const BAND = 0.2;
    overlays.forEach(o => {
      if (!o.visible) return;
      v.copy(o.position).sub(camera.position); const d = v.dot(f); if (d <= 1) return;
      const half = d * tf, y = v.dot(up), h = o.scale.y, cy = o.center.y;
      const b = (y - cy * h) / half, tp = (y + (1 - cy) * h) / half;
      if (tp < -BAND || b > BAND) return;
      const dy = (b + tp) / 2 >= -0.05 ? (BAND - b + 0.02) * half : (-BAND - tp - 0.02) * half;
      o.userData._bandP = o.position.clone(); o.position.addScaledVector(up, dy);
    });
    return i;
  };

  // punch-zooms on punchlines and numbers
  dir.punch([wordAt(/^164/), T0(2), T0(4), wordAt(/^60|sixty/i, T0(7)), T0(8), wordAt(/^two/i, T0(10)), wordAt(/^20|twenty/i, T0(13)), wordAt(/1869/, T0(14)), wordAt(/^eight\W*$/i, T0(14) + 1.6), wordAt(/^35|thirty/i, T0(17)), T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 0.5, T0(7) + wordOffset60, T0(9) + 0.2, T0(9) + 1.6, T0(10) + 0.4, T0(11) + 0.6, T0(13) + wordOffset20, T0(16) + 0.4, T0(18) + 0.5, T0(19) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(15) + D(15) * 0.8, type: 'ding' }, { t: T0(13) + 1.2, type: 'thud' }, { t: T0(13) + 3.0, type: 'thud' });

  console.error(`suez: ${segs.length} canal segs, ${side.length} side segs, ${blocks.length} blocks, ${fresh.length} fresh segs, aW=${aW.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(fn => fn(t)), sfx };
}
