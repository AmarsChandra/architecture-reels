// Henderson Waves — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { DECK_Y, X0, X1, HW, SEG, AMP, SEG_X, ALCOVE_X, DIP_X, PYLON_X, waveAt, ribs, height, terrain, forest, personArms, withFollow, merged, boxGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.3 && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const Y = DECK_Y;
  scene.fog.near = 300; scene.fog.far = 1100;

  // ---------------- world ----------------
  terrain(scene);
  // Henderson Road: four lanes + median + kerbs
  kit.box(scene, [14, 0.12, 1600], 0x50555c, [0, 0, 0]);
  kit.box(scene, [0.6, 0.35, 1600], 0xd9d4cb, [0, 0, 0]);
  for (const x of [-7.3, 7.3]) kit.box(scene, [0.6, 0.25, 1600], 0xd9d4cb, [x, 0, 0]);
  const dash = [];
  for (let z = -800; z < 800; z += 9) for (const x of [-3.5, 3.5]) dash.push(new THREE.BoxGeometry(0.2, 0.05, 3).translate(x, 0.15, z));
  merged(kit, scene, dash, 0xf4f1ea);
  // distant city blocks along the valley
  kit.city(scene, [-120, -760, 120, -380], { seed: 4, minH: 14, maxH: 70, cell: 26, fill: 0.7 });
  kit.city(scene, [-120, 380, 120, 760], { seed: 9, minH: 14, maxH: 70, cell: 26, fill: 0.7 });

  // forest on both hills
  const rT = rng(21), trees = [];
  for (let x = -480; x <= 480; x += 6) for (let z = -420; z <= 420; z += 6) {
    const px = x + (rT() - 0.5) * 5, pz = z + (rT() - 0.5) * 5, ax = Math.abs(px);
    if (ax < 15) continue;
    const y = height(px, pz), s = 1.5 + rT() * 1.3;
    if (Math.abs(pz) < 4.5 && ax > 128 && ax < 205) continue;                  // ridge trail
    if (px < -128 && px > -185 && pz > -6 && pz < 16) continue;                // open terrace for the S1 shot
    if (Math.abs(pz) < 13 && ax < 142 && y + 6 * s > Y - 2.5) continue;      // keep the deck clear
    if (Math.abs(pz) < 9 && ax < 142 && y > Y - 12) continue;
    if (Math.abs(pz) > 300 && ax < 130 && rT() < 0.7) continue;
    trees.push([px, y, pz, s]);
  }
  forest(scene, trees);
  // roadside trees for the hook (close parallax)
  for (let z = -300; z < 300; z += 6.5) for (const sx of [-1, 1]) { const x = sx * (12.6 + ((Math.round(z) * 7) % 5 + 5) % 5 * 0.6); kit.tree(scene, [x, height(x, z), z], 2.2 + ((z * 13) % 7 + 7) % 7 * 0.12); }

  // traffic
  const cars = [], headM = kit.mat(0xfff2c0, { unique: true, emissive: 0xfff2c0, emissiveIntensity: 0 }), tailM = kit.mat(0xff3b30, { unique: true, emissive: 0xff3b30, emissiveIntensity: 0 });
  const LANES = [[-5.25, -1], [-1.75, -1], [1.75, 1], [5.25, 1]];
  for (let n = 0; n < 128; n++) {
    const [x, dirz] = LANES[n % 4], bus = n % 9 === 4;
    const g = new THREE.Group(); scene.add(g);
    if (bus) { kit.box(g, [11, 3, 2.5], [0xf2c14e, 0xe86a5c, 0x6cc3a0, 0xffffff][n % 4], [0, 0.4, 0]); kit.box(g, [11.05, 1, 2.55], 0x2d3a46, [0, 2, 0], { roughness: 0.3 }); }
    else kit.car(g, [0, 0, 0], P.cars[n % P.cars.length], 0);
    const L = bus ? 5.5 : 2.1;
    kit.box(g, [0.1, 0.35, 1.5], 0, [L + 0.05, 0.6, 0], { material: headM });
    kit.box(g, [0.1, 0.35, 1.5], 0, [-L - 0.05, 0.6, 0], { material: tailM });
    g.rotation.y = dirz > 0 ? -Math.PI / 2 : Math.PI / 2;
    cars.push({ g, x, dirz, z0: (n * 97.3 + (n % 4) * 13) % 900, v: 13 + (n % 5) * 1.6 });
  }
  on(t => cars.forEach(c => { const z = -450 + (((c.z0 + c.dirz * c.v * t) % 900) + 900) % 900; c.g.position.set(c.x, 0.05, z); }));

  // ---------------- the bridge ----------------
  const pylonGeos = PYLON_X.map(x => { const gy = Math.min(height(x, -2), height(x, 2)) - 1; return boxGeo(2.6, Y - 1.4 - gy, 3.2, x, gy, 0); });
  const pylons = merged(kit, scene, pylonGeos, 0xd9d4cb);
  // naive beam (S2-S5): grey concrete box
  const beamMat = kit.mat(0xbfbab2, { unique: true, emissive: 0xff5a1f, emissiveIntensity: 0 });
  const beam = kit.box(scene, [X1 - X0, 1.6, 2 * HW], 0, [0, Y - 1.6, 0], { material: beamMat });
  // the real deck: steel tray + girders (plain until the timber goes on in S10)
  const deck = new THREE.Group(); scene.add(deck);
  kit.box(deck, [X1 - X0, 0.35, 2 * HW], 0x9aa1a8, [0, Y - 0.35, 0]);
  kit.box(deck, [X1 - X0, 0.9, 1.2], 0x6f777f, [0, Y - 1.3, -2.6]);
  kit.box(deck, [X1 - X0, 0.9, 1.2], 0x6f777f, [0, Y - 1.3, 2.6]);
  // handrails (timber cap on steel posts)
  const railG = [];
  for (const z of [-HW + 0.1, HW - 0.1]) {
    railG.push(boxGeo(X1 - X0, 0.12, 0.18, 0, Y + 1.05, z));
    for (let x = X0 + 1; x < X1; x += 2.2) railG.push(boxGeo(0.07, 1.05, 0.07, x, Y, z));
  }
  merged(kit, deck, railG, 0x5d646c);
  const capRail = []; for (const z of [-HW + 0.1, HW - 0.1]) capRail.push(boxGeo(X1 - X0, 0.1, 0.3, 0, Y + 1.12, z));
  const railTop = merged(kit, deck, capRail, 0xb98b4e);
  // timber planks (yellow balau) laid in S10: instanced, each flips into place
  const PW = 0.9, planks = [], NPL = Math.floor((X1 - X0) / PW);
  const plankM = new THREE.InstancedMesh(new THREE.BoxGeometry(PW * 0.92, 0.12, 2 * HW - 0.3), kit.mat(0xd2a865, { unique: true }), NPL);
  plankM.castShadow = false; plankM.receiveShadow = true; scene.add(plankM);
  const plankCol = new THREE.Color();
  for (let i = 0; i < NPL; i++) { planks.push(X0 + (i + 0.5) * PW); plankM.setColorAt(i, plankCol.setHex([0xd2a865, 0xc79a58, 0xdab274][i % 3])); }
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _S = new THREE.Vector3(1, 1, 1), _P = new THREE.Vector3();

  // the seven waves: ribs + longitudinal lines (one shared glowing material)
  const ribMat = kit.mat(0xdfe3e7, { unique: true, emissive: 0xffd59a, emissiveIntensity: 0, roughness: 0.5, metalness: 0.2 });
  const R = ribs(kit, scene, ribMat);
  // benches under every curl (S7)
  const benches = [];
  ALCOVE_X.forEach((x, k) => {
    const g = new THREE.Group(); g.position.set(x, Y, -HW + 1.0); scene.add(g);
    const len = SEG[k] * 0.22;
    kit.box(g, [len, 0.1, 0.6], 0xc79a58, [0, 0.42, 0]);
    kit.box(g, [len, 0.55, 0.08], 0xc79a58, [0, 0.55, -0.32]);
    for (let dx = -len / 2 + 0.3; dx <= len / 2 - 0.2; dx += len / 3) kit.box(g, [0.1, 0.42, 0.5], 0x5d646c, [dx, 0, 0]);
    g.visible = false; benches.push({ g, k, len });
  });

  // naive roof (S4) and tunnel walls (S5)
  const roof = new THREE.Group(); scene.add(roof);
  kit.box(roof, [X1 - X0, 0.45, 2 * HW + 1.2], 0xa9b0b8, [0, Y + 3.3, 0]);
  const roofPosts = []; for (let x = X0 + 2; x < X1; x += 6) for (const z of [-HW + 0.3, HW - 0.3]) roofPosts.push(boxGeo(0.3, 3.3, 0.3, x, Y, z));
  merged(kit, roof, roofPosts, 0x8e959c);
  const walls = new THREE.Group(); scene.add(walls);
  for (const z of [-HW + 0.12, HW - 0.12]) kit.box(walls, [X1 - X0, 3.3, 0.25], 0xa3a9b0, [0, -0.3, z]);
  const wallRibs = []; for (let x = X0 + 1; x < X1; x += 3) for (const z of [-HW + 0.3, HW - 0.3]) wallRibs.push(boxGeo(0.7, 3.6, 0.2, x, -0.3, z));
  merged(kit, walls, wallRibs, 0x3f454c);
  const lamps = []; for (let x = X0 + 2; x < X1; x += 4) lamps.push(boxGeo(1.6, 0.08, 0.5, x, 3.12, 0));
  const lampM = merged(kit, walls, lamps, 0, { material: kit.mat(0xfff3d6, { emissive: 0xfff3d6, emissiveIntensity: 0.6 }) });
  walls.position.y = Y;

  // people ---------------------------------------------------------------
  const rP = rng(8);
  const mk = n => personArms(kit, scene, n);
  // S1 trail walkers (west terrace), S3 sprinters (bare deck)
  const trailers = []; for (let n = 0; n < 6; n++) trailers.push({ p: mk(n), z: -2.5 + (n % 3) * 2.2, x0: -186 - n * 3.2 - (n % 2) * 1.5, stop: -139.5 - (n % 3) * 1.3 - Math.floor(n / 3) * 2.2 });
  const runners = []; for (let n = 0; n < 9; n++) runners.push({ p: mk(n + 3), z: -2.8 + (n % 4) * 1.8, x0: -128 + n * 5.5 + (n % 2) * 2, v: 5.2 + (n % 3) * 0.7 });
  const tunnelers = []; for (let n = 0; n < 8; n++) tunnelers.push({ p: mk(n + 1), z: -2 + (n % 3) * 1.8, x0: -74 + n * 5, v: 0.9 + (n % 3) * 0.2 });
  // strollers + joggers on the finished bridge
  const strollers = []; for (let n = 0; n < 36; n++) strollers.push({ p: mk(n), z: -1 + (n % 4) * 1.3, x0: X0 + 8 + rP() * 258, v: (n % 2 ? 1 : -1) * (1.0 + rP() * 0.5) });
  const joggers = []; for (let n = 0; n < 5; n++) joggers.push({ p: mk(n + 5), z: 0.2 + (n % 2) * 1.6, x0: 84 + n * 5, v: 3.4 });
  // sitters on each bench (S7 onward)
  const sitters = [];
  benches.forEach((b, k) => { const n = k === 0 ? 3 : 4; for (let i = 0; i < n; i++) { const p = mk(k * 5 + i); const dx = (i - (n - 1) / 2) * (b.len / n) + (k === 0 ? 1.4 : 0); sitters.push({ p, x: ALCOVE_X[k] + dx, k, i }); } });
  const allPeople = [...trailers, ...runners, ...tunnelers, ...strollers, ...joggers, ...sitters];
  allPeople.forEach(o => (o.p.visible = false));

  // bubbles & labels ------------------------------------------------------
  const bubHot = kit.bubble(scene, 'So hot!', [0, 0, 0], 1.3); bubHot.visible = false;
  const bubView = kit.bubble(scene, 'The view?', [0, 0, 0], 1.7); bubView.visible = false;
  const L = (txt, h = 5, o) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const lbl36 = L('36 m'), lbl274 = L('274 m'), lbl7 = L('7 WAVES'), lbl57 = L('57 m'), lbl6 = L('6 m TALL'), lbl2008 = L('2008'), lblHigh = L("SINGAPORE'S HIGHEST FOOTBRIDGE");
  const lblBalau = L('YELLOW BALAU');
  const title = L('HENDERSON WAVES'), sub = L('Singapore · 2008');
  const HUDS = [lbl36, lbl274, lbl7, lbl57, lbl6, lbl2008, lblHigh, lblBalau, title, sub];
  // measuring rods (white): 36 m vertical over the road, the gap line, 57 m span, 6 m crest
  const rodM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const rod36 = kit.rod(scene, [0, 0.3, 0], [0, Y, 0], 0.22, 0, { material: rodM });
  const gapLine = kit.rod(scene, [X0, Y, 0], [X1, Y, 0], 0.22, 0, { material: rodM });
  const s3 = SEG_X[3], c3 = ALCOVE_X[3];
  const rod57 = kit.rod(scene, [s3, Y + 0.3, HW + 1.2], [s3 + SEG[3], Y + 0.3, HW + 1.2], 0.18, 0, { material: rodM });
  const rod6 = kit.rod(scene, [c3, Y + 0.2, 0], [c3, Y + AMP[3] + 0.1, 0], 0.16, 0, { material: rodM });
  [rod36, gapLine, rod57, rod6].forEach(r => (r.visible = false));

  // rain streaks (S9)
  const NR = 1400, rainM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 1.3, 0.03), new THREE.MeshBasicMaterial({ color: 0xdfeaf5, transparent: true, opacity: 0.75 }), NR);
  rainM.frustumCulled = false; scene.add(rainM); rainM.visible = false;
  const rainP = []; const rR = rng(5); for (let i = 0; i < NR; i++) rainP.push([rR() * 60 - 30, rR() * 30, rR() * 40 - 20, 0.7 + rR() * 0.6]);
  const RAIN_C = V(DIP_X[3] + 25, Y + 6, 8);
  // sun disc for the "blazing sun" half
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff4c2, fog: false })); scene.add(sunDisc); sunDisc.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.6); bubNext.visible = false;
  const GUS_K = 0, GUS_X = ALCOVE_X[0] - 1.2;                  // gag: first bench
  const END_K = 3, END_X = ALCOVE_X[3] - 2.2;                  // ending: bench under the biggest curl
  const gusSeat = (x) => V(x, Y + 0.47, -HW + 1.0);

  // ---------------- sky / light overrides ----------------
  const skyDay = new THREE.Color(P.sky), skyRain = new THREE.Color(0x8d98a3), skyNight = new THREE.Color(0x1b2440), skyHot = new THREE.Color(0xfff0d0);
  const fogDay = new THREE.Color(P.skyHorizon);
  let savedBg = null;
  function skyOverride(col, k) {
    if (k > 0.001) {
      if (!savedBg) savedBg = scene.background;
      scene.background = skyDay.clone().lerp(col, k); scene.fog.color.copy(fogDay.clone().lerp(col, k));
    } else if (savedBg) { scene.background = savedBg; savedBg = null; scene.fog.color.copy(fogDay); }
  }

  // ---------------- timeline ----------------
  const jogX = (o, t) => o.x0 + o.v * t;
  const wrapX = x => X0 + 4 + (((x - X0 - 4) % 266) + 266) % 266;
  const faceX = (p, v) => (p.rotation.y = v >= 0 ? 0 : Math.PI);
  on(t => {
    // light: rain + sun (S9), night (S12), golden (S15+)
    const rainK = t >= T0(9) && t < T0(10) ? prog(t, T0(9), 0.3) * (1 - prog(t, T0(9) + D(9) * 0.5, 0.35)) : 0;
    const hotK = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + D(9) * 0.52, 0.4) : (t >= T0(3) && t < T0(4) ? 0.45 : 0);
    const nightK = t >= T0(12) && t < T0(13) ? prog(t, T0(12), 0.5) : 0;
    if (nightK > 0) skyOverride(skyNight, nightK * 0.92); else if (rainK > 0) skyOverride(skyRain, rainK * 0.8); else if (hotK > 0) skyOverride(skyHot, hotK * 0.6); else skyOverride(skyDay, 0);
    const gk = prog(t, T0(15) - 0.2, 1.4);
    if (!savedBg) setGolden(gk);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.72 * nightK) * (1 - 0.35 * rainK) * (1 + 0.25 * hotK);
    sun.intensity = 2.6 * (1 - 0.88 * nightK) * (1 - 0.6 * rainK) * (1 + 0.3 * hotK);
    ribMat.emissiveIntensity = nightK * (1.0 + 0.25 * Math.sin(t * 3));
    headM.emissiveIntensity = tailM.emissiveIntensity = nightK * 2.0;
    beamMat.emissiveIntensity = t >= T0(3) && t < T0(4) ? 0.18 + 0.1 * Math.sin(t * 9) : 0;
    // sun follows the area being filmed (shadow map coverage)
    const fx = t < T0(1) ? 0 : t < T0(2) ? -140 : t >= T0(13) && t < T0(14) ? -40 : 0;
    sun.target.position.set(fx, Y, 0); sun.position.set(fx + 120 + 120 * gk, 200 - 140 * gk, 140);

    // S0 measure the gap: vertical 36 m rod + dashed line between the hills
    const r36 = t >= T0(0) && t < T0(2);
    rod36.visible = r36; if (r36) kit.growRod(rod36, prog(t, 1.4, 1.6, ease.out));
    gapLine.visible = r36 && t > 3.0; if (gapLine.visible) kit.growRod(gapLine, prog(t, 3.0, 1.6, ease.out));
    // S2 piers + beam
    const pk = t < T0(2) ? 0 : prog(t, T0(2), 1.2, ease.out);
    pylons.visible = t >= T0(2); pylons.scale.y = Math.max(0.001, pk);
    const beamOn = t >= T0(2) + 0.9 && t < T0(6) + 0.6;
    beam.visible = beamOn; beam.position.y = Y - 1.6 + 30 * (1 - prog(t, T0(2) + 0.9, 0.6, ease.in));
    if (t >= T0(6)) { const k = prog(t, T0(6), 0.6, ease.in); beam.scale.set(1, Math.max(0.01, 1 - k), 1); }
    else beam.scale.set(1, 1, 1);
    // S4 roof, S5 walls, S6 removed
    const roofOn = t >= T0(4) && t < T0(6) + 0.6;
    roof.visible = roofOn; roof.position.y = 26 * (1 - prog(t, T0(4) + 0.4, 0.7, ease.in)) + (t >= T0(6) ? 60 * prog(t, T0(6), 0.6, ease.in) : 0);
    walls.visible = t >= T0(5) && t < T0(6) + 0.6;
    walls.scale.y = Math.max(0.01, prog(t, T0(5), 0.6, ease.out) * (1 - prog(t, T0(6), 0.5)));
    // S6 deck + ribs sweep in
    const deckOn = t >= T0(6);
    deck.visible = deckOn;
    const sweep = t < T0(6) ? -1e9 : lerp(X0 - 10, X1 + 10, prog(t, T0(6) + 0.4, D(6) * 0.75, ease.inOut));
    R.list.forEach(r => { const k = clamp((sweep - r.x) / 14); r.m.visible = k > 0.001; if (r.m.visible) { r.m.scale.set(1, k, k); } });
    R.lines.forEach(l => { l.m.visible = deckOn && sweep > l.x + 6; });
    // S7 benches
    benches.forEach(b => { const tb = T0(7) + 0.4 + b.k * 0.12; b.g.visible = t >= tb; if (b.g.visible) kit.popScale(b.g, prog(t, tb, 0.45, ease.back)); });
    // S10 planks flip in, spreading out from the camera spot
    const PC = -95;
    for (let i = 0; i < NPL; i++) {
      const x = planks[i], ts = T0(10) + 0.35 + Math.abs(x - PC) / 34 + (x < PC ? 0.25 : 0);
      const k = t < T0(10) ? 0 : prog(t, ts, 0.5, ease.out);
      if (k <= 0) { _S.set(0, 0, 0); } else _S.set(1, 1, 1);
      _E.set(0, 0, (1 - k) * Math.PI * 1.2); _Q.setFromEuler(_E); _P.set(x, Y + 0.06 + 2.5 * (1 - k), 0);
      _M.compose(_P, _Q, _S); plankM.setMatrixAt(i, _M);
    }
    plankM.instanceMatrix.needsUpdate = true; plankM.visible = t >= T0(10);
    // S11 measuring rods on the big wave
    const t57 = at(/^57/, T0(11)) ?? T0(11) + 2, t6 = at(/^6$/, T0(11) + 1.5) ?? T0(11) + 3.2;
    rod57.visible = t >= t57 - 0.2 && t < T0(12); if (rod57.visible) kit.growRod(rod57, prog(t, t57 - 0.2, 0.7, ease.out));
    rod6.visible = t >= t6 - 0.2 && t < T0(12); if (rod6.visible) kit.growRod(rod6, prog(t, t6 - 0.2, 0.5, ease.out));

    // rain
    rainM.visible = rainK > 0.02;
    if (rainM.visible) {
      for (let i = 0; i < NR; i++) { const [x, y0, z, sp] = rainP[i]; const y = ((y0 - t * 28 * sp) % 30 + 30) % 30; _P.set(RAIN_C.x + x, RAIN_C.y - 14 + y, RAIN_C.z + z); _Q.identity(); _S.set(1, 1, 1); _M.compose(_P, _Q, _S); rainM.setMatrixAt(i, _M); }
      rainM.instanceMatrix.needsUpdate = true; rainM.material.opacity = 0.75 * rainK;
    }
    sunDisc.visible = t >= T0(9) + D(9) * 0.5 && t < T0(10);

    // ---- people ----
    trailers.forEach((o, n) => {
      o.p.visible = t < T0(2) + 0.5;
      const x = Math.min(o.stop, -152 - n * 1.5 + 3.0 * (t - T0(1)));
      o.p.position.set(x, height(x, o.z) , o.z); faceX(o.p, 1);
      o.p.position.y += x < o.stop - 0.05 ? Math.abs(Math.sin(t * 8 + n)) * 0.08 : 0;
      o.p.userData.pose(x >= o.stop - 0.05 && n % 3 === 1 ? 0.35 : 0, 0);
    });
    runners.forEach((o, n) => {
      o.p.visible = t >= T0(3) && t < T0(4);
      const x = o.x0 + o.v * (t - T0(3)); o.p.position.set(x, Y + Math.abs(Math.sin(t * 13 + n)) * 0.18, o.z); faceX(o.p, 1);
      o.p.userData.pose(0.12 + 0.1 * Math.sin(t * 13 + n), 0);
    });
    tunnelers.forEach((o, n) => {
      o.p.visible = t >= T0(5) && t < T0(6);
      const x = o.x0 + o.v * (t - T0(5)); o.p.position.set(x, Y, o.z); faceX(o.p, 1); o.p.rotation.y += Math.sin(t * 1.3 + n) * 0.5;
      o.p.userData.pose(n % 2 ? 0.25 : 0, 0);
    });
    // stadium wave front (S13): x position of the wave as it travels from bench 1 to bench 7
    const wv0 = T0(13) + 1.0, wv1 = T0(13) + 4.6;
    const front = t < wv0 ? -1e9 : lerp(ALCOVE_X[0] - 4, ALCOVE_X[6] + 18, clamp((t - wv0) / (wv1 - wv0)));
    const waveUp = x => (t >= T0(13) && t < T0(14)) ? Math.max(0, 1 - Math.abs(front - x) / 9) : 0;
    const showFinal = t >= T0(6);
    strollers.forEach((o, n) => {
      o.p.visible = showFinal && t >= T0(6) + 1.0 && !(t >= T0(16) && Math.abs(wrapX(o.x0 + o.v * t) - END_X) < 14);
      const x = wrapX(o.x0 + o.v * t); o.p.position.set(x, Y + Math.abs(Math.sin(t * 7 + n)) * 0.05, o.z); faceX(o.p, o.v);
      const up = waveUp(x); o.p.userData.pose(up, 0); o.p.position.y += up * 0.25;
    });
    joggers.forEach((o, n) => {
      o.p.visible = showFinal && t >= T0(7);
      const x = wrapX(o.x0 + o.v * (t - T0(13))); o.p.position.set(x, Y + Math.abs(Math.sin(t * 12 + n)) * 0.16, o.z); faceX(o.p, 1);
      const up = waveUp(x); o.p.userData.pose(Math.max(up, 0.1 + 0.08 * Math.sin(t * 12 + n)), 0);
    });
    sitters.forEach((o, n) => {
      const ts = T0(7) + 0.9 + o.k * 0.12 + o.i * 0.15;
      o.p.visible = t >= ts && !(o.k === END_K && t >= T0(16)) && !(o.k === GUS_K && o.i === 0 && t >= T0(13) && t < T0(14));
      const sitK = prog(t, ts, 0.5);
      // in the rain everyone huddles under the curl
      const up = waveUp(o.x);
      o.p.position.set(o.x, Y + 0.1, -HW + 1.05 + (1 - sitK) * 2.5); o.p.rotation.y = -Math.PI / 2;
      o.p.userData.pose(up, sitK * (1 - up));
      o.p.position.y += up * 0.35;
    });
    // S5 bubble, S3 bubble
    const r0 = runners[2].p.position;
    bubHot.position.set(r0.x + 0.5, Y + 2.3, r0.z); vis(bubHot, t, T0(3) + 1.2, T0(4)); if (bubHot.visible) pop(bubHot, t, T0(3) + 1.2);
    const tp = tunnelers[5].p.position;
    bubView.position.set(tp.x + 0.3, Y + 1.95, tp.z); vis(bubView, t, T0(5) + 1.0, T0(6)); if (bubView.visible) pop(bubView, t, T0(5) + 1.0);

    // Gus: gag on bench 1 (S13), ending on the big bench (S16)
    gus.visible = false; gus.rotation.set(0, 0, 0);
    if (t >= T0(13) && t < T0(14)) {
      gus.visible = true; const p = gusSeat(GUS_X), k = prog(t, T0(13) - 0.1, 0.7, ease.out);
      gus.position.copy(p).add(V(lerp(-3, 0, k), lerp(3, 0, k), lerp(3, 0, k)));
      gus.rotation.y = -1.25;                         // faces +z (the open side, toward camera)
      const arm = prog(t, T0(13) + 0.55, 0.25, ease.back) * (1 - prog(t, T0(13) + 2.2, 0.4));
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) { gus.userData.flap(t, false); gus.children.filter(c => c.isGroup).forEach(w => (w.rotation.x = w.userData.side * (0.15 - 1.3 * arm))); gus.position.y += arm * 0.25; }
    } else if (t >= T0(16)) {
      gus.visible = true; const p = gusSeat(END_X), k = prog(t, T0(16) - 0.05, 0.6, ease.out);
      gus.position.copy(p).add(V(lerp(2.5, 0, k), lerp(2.2, 0, k), lerp(2.5, 0, k)));
      const c = camera.position; gus.rotation.y = Math.atan2(-(c.z - gus.position.z), c.x - gus.position.x) + 0.45 + 0.12 * Math.sin(t * 3.1);
      const hop = t > T0(16) + 1.3 ? Math.abs(Math.sin((t - T0(16) - 1.3) * 4.2)) * 0.12 : 0; gus.position.y += hop;
      gus.userData.flap(t, k < 0.98);
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: low along the road against oncoming traffic, then crane up into the gap
  dir.follow(0, (t, u) => {
    const up = prog(t, 2.7, 3.2, ease.inOut);
    const z = -262 + 33 * t;
    const yaw = 0.5 * Math.sin(t * 2.4 + 0.4);                                // weave between the two carriageways
    const pos = V(lerp(0, 6, up), lerp(4.0, Y + 8, up), z);
    const near = V(pos.x + Math.sin(yaw) * 12, 1.6, z + Math.cos(yaw) * 12);
    const look = near.lerp(V(0, Y - 8, 0), up);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1 trail walkers reach the edge
  dir.follow(T0(1), (t, u) => {
    const k = ease.cruise(u);
    const pos = V(lerp(-161, -151, k), Y + lerp(2.3, 3.4, k), lerp(1.8, 3.0, k));
    const look = V(lerp(-150, -120, k), Y + lerp(0.5, -6, k), lerp(0, -4, k));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S2 piers + beam
  dir.add({ t0: T0(2), from: { pos: [-80, 52, 110], look: [-25, 22, 0] }, to: { pos: [-45, 50, 75], look: [-12, 28, 0] }, drift: 0.25 });
  // S3 run with the sprinters
  dir.follow(T0(3), (t, u) => {
    const lead = runners[4].x0 + runners[4].v * (t - T0(3));
    const cx = -60 - 5.5 * (t - T0(3)) + 1.0 * Math.sin(t * 2);
    return { pos: [cx, Y + 1.35, 3.45], look: [cx - 9, Y + 0.9, -0.6] };
  });
  // S4 roof drops
  dir.add({ t0: T0(4), from: { pos: [-60, Y + 10, 34], look: [-30, Y + 1, 0] }, to: { pos: [-40, Y + 5, 24], look: [-18, Y + 2, 0] }, drift: 0.2 });
  // S5 inside the tunnel
  dir.follow(T0(5), (t, u) => {
    const x = lerp(-84, -54, ease.cruise(u));
    return { pos: [x, Y + 1.9, 2.3 + 0.5 * Math.sin(t * 2.2)], look: [x + 10, Y + 1.3, -0.4] };
  });
  // S6 the ribs sweep in
  dir.add({ t0: T0(6), from: { pos: [-122, Y + 18, 26], look: [-70, Y, 0] }, to: { pos: [-98, Y + 11, 18], look: [-40, Y + 1, 0] }, push: 0.05, drift: 0.12 });
  // S7 into an alcove (curl 3)
  const a2 = ALCOVE_X[2];
  dir.follow(T0(7), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [a2 + lerp(9, 3, k), Y + lerp(3.2, 2.0, k), lerp(9, 4.5, k)], look: [a2 + lerp(1, -1, k), Y + 1.6, -2.5] };
  });
  // S8 rise out of a dip, treetops and sky
  const d0 = DIP_X[0];
  dir.follow(T0(8), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [d0 + lerp(-4, 4, k), Y + lerp(1.8, 15, k), lerp(2, 16, k)], look: [d0 + lerp(10, 2, k), Y + lerp(1.5, -4, k), lerp(-3, -14, k)] };
  });
  // S9 rain then sun, at the alcove under curl 5
  dir.add({ t0: T0(9), orbit: { center: [ALCOVE_X[4], Y + 1.5, -1], radius: 16, radius2: 11, height: 4, height2: 2.5, a0: 0.9, a1: -0.2, lookY: 0.8 }, push: 0 });
  // S10 low over the deck as the planks flip in
  dir.follow(T0(10), (t, u) => {
    const x = lerp(-104, -84, ease.cruise(u));
    return { pos: [x, Y + 1.6, 3.2], look: [x + 8, Y - 0.2, -0.5] };
  });
  // S11 orbit the biggest wave
  dir.add({ t0: T0(11), orbit: { center: [s3 + SEG[3] / 2, Y + 1, 0], radius: 42, radius2: 30, height: 8, height2: 4, a0: 0.95, a1: 0.25, lookY: 1 }, push: 0 });
  // S12 night: from beside the road, looking up past traffic
  dir.follow(T0(12), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [8.2, lerp(4, 8, k), lerp(70, 34, k)], look: [lerp(-12, 4, k), Y - 2, 0] };
  });
  // S13 the stadium wave: start on Gus, then chase the wave down the bridge
  dir.follow(T0(13), (t, u) => {
    const g = gusSeat(GUS_X);
    const ch = prog(t, T0(13) + 1.1, D(13) - 1.1, ease.inOut);
    const fx = lerp(g.x, ALCOVE_X[6] - 10, ch);
    const kb = prog(t, T0(13) + 1.0, 1.0);
    const pos = V(fx + lerp(0.8, 11, kb), Y + lerp(1.15, 3.6, kb), lerp(0.9, 9, kb));
    const look = V(fx + lerp(-0.3, -3, kb), Y + lerp(0.7, 1.2, kb), lerp(-3, -2, kb));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S14 rise high above the ridge
  dir.add({ t0: T0(14), from: { pos: [-60, Y + 22, 70], look: [0, Y, 0] }, to: { pos: [-150, Y + 120, 230], look: [0, Y - 6, 0] }, push: 0, drift: 0.3 });
  // S15 golden hero
  dir.add({ t0: T0(15), from: { pos: [-95, Y + 22, 105], look: [-5, Y + 6, 0] }, to: { pos: [-50, Y + 12, 60], look: [-15, Y + 4, 0] }, push: 0, drift: 0.35 });
  // S16 move in alongside Gus on the big bench; he sits low in frame and faces the lens
  const GE = gusSeat(END_X);
  dir.follow(T0(16), (t, u) => {
    const k = ease.cruise(u), dist = lerp(5.3, 4.5, k), ang = lerp(1.2, 0.3, k);   // angle from +z toward +x
    const pos = V(GE.x + Math.sin(ang) * dist, GE.y + 0.4 + lerp(1.5, 1.3, k), GE.z + Math.cos(ang) * dist);
    const g = GE.clone().add(V(0, 0.4, 0));
    const dv = g.clone().sub(pos).normalize(), ax = dv.clone().cross(V(0, 1, 0)).normalize();
    dv.applyAxisAngle(ax, Math.atan(0.38 * 0.829));
    return { pos: pos.toArray(), look: pos.clone().addScaledVector(dv, 10).toArray() };
  });

  dir.punch([T0(3), T0(6), T0(10), at(/^36/), at(/^274/), at(/^seven/i, T0(6)), at(/^57/, T0(11)), at(/^2008/), T0(15) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- post-camera: HUD labels, caption-band guard ----------------
  const fwd = V(0, 0, 0), upV = V(0, 0, 0), rightV = V(0, 0, 0);
  const hud = (o, fy, hFrac, k) => {
    const d = 20, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1);
    o.position.copy(camera.position).addScaledVector(fwd, d).addScaledVector(upV, (1 - 2 * fy) * half);
    const b = o.userData.hudBase || (o.userData.hudBase = o.userData.baseScale ? o.userData.baseScale.x / o.userData.baseScale.y : o.scale.x / o.scale.y);
    const h = 2 * half * hFrac * k; o.scale.set(Math.max(1e-3, h * b), Math.max(1e-3, h), 1); o.visible = k > 0.001;
  };
  const showHud = (o, t, t0, t1, fy, hf) => { if (t0 == null || t < t0 || t >= t1) { o.visible = false; return; } hud(o, fy, hf, prog(t, t0, 0.45, ease.back)); };
  // fov here is the logical (horizontal) fov; vertical half-extent is larger by 1/aspect-ish: use real fov helper
  const BAND = 0.2;
  const v = V(0, 0, 0);
  dir.post.push(t => { if (t < T0(1)) { const r = 0.17 * Math.sin(t * 3.4) * (1 - prog(t, 2.7, 1.5)); camera.rotateZ(r); camera.updateMatrixWorld(); } });
  dir.post.push(t => {
    const vf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 16 / 9);   // real vertical fov (9:16 frame)
    const halfV = Math.tan(vf / 2), hudFix = halfV / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const H = (o, t0, t1, fy, hf) => { if (t0 == null || t < t0 || t >= t1) { o.visible = false; return; }
      const d = 20; camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1);
      o.position.copy(camera.position).addScaledVector(fwd, d).addScaledVector(upV, (1 - 2 * fy) * d * halfV);
      const bs = o.userData.baseScale || (o.userData.baseScale = o.scale.clone()); const asp = bs.x / bs.y;
      const k = prog(t, t0, 0.45, ease.back), h = 2 * d * halfV * hf * k; o.scale.set(Math.max(1e-3, h * asp), Math.max(1e-3, h), 1); o.visible = k > 0.001;
      const maxW = 2 * d * halfV * (9 / 16) * 0.86; if (o.scale.x > maxW) { const f = maxW / o.scale.x; o.scale.multiplyScalar(f); }
    };
    H(lbl36, at(/^36/) ?? 1.5, T0(1), 0.2, 0.06);
    H(lbl274, at(/^274/, T0(3)) ?? T0(3) + 1, T0(4), 0.2, 0.06);
    H(lbl7, at(/^seven/i, T0(6)) ?? T0(6) + 2, T0(7), 0.2, 0.06);
    H(lblBalau, at(/^yellow/i, T0(10)) ?? T0(10) + 1.5, T0(11), 0.2, 0.05);
    H(lbl57, at(/^57/, T0(11)) ?? T0(11) + 2, T0(12), 0.17, 0.06);
    H(lbl6, at(/^6$/, T0(11) + 1.5) ?? T0(11) + 3.2, T0(12), 0.29, 0.05);
    H(lbl2008, at(/^2008/) ?? T0(14) + 1.5, T0(15), 0.17, 0.06);
    H(lblHigh, (at(/^highest/i, T0(14)) ?? T0(14) + 3) - 0.1, T0(15), 0.29, 0.035);
    H(title, T0(15) + 0.5, T0(16), 0.14, 0.06);
    H(sub, T0(15) + 1.0, T0(16), 0.26, 0.04);
    // Next? bubble beside Gus's head (final shot)
    if (t >= T0(16) + 0.6) {
      rightV.setFromMatrixColumn(camera.matrixWorld, 0);
      bubNext.position.copy(gus.position).add(V(0, 0.7, 0)).addScaledVector(rightV, 0.4); bubNext.userData.home = bubNext.position.clone();
      bubNext.visible = true; pop(bubNext, t, T0(16) + 0.6);
    } else bubNext.visible = false;
    // keep world bubbles out of the caption band
    camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const o of [bubHot, bubView]) {
      if (!o.visible) continue;
      o.updateMatrixWorld();
      v.copy(o.position).sub(camera.position); const d = v.dot(fwd); if (d <= 0.5) continue;
      const half = d * halfV;
      const ndc = o.position.clone().project(camera);
      const hN = o.scale.y / half, bottom = ndc.y - o.center.y * hN, top = bottom + hN;
      if (bottom > BAND || top < -BAND) continue;
      o.position.addScaledVector(upV, (BAND - bottom) * half);
    }
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^36/), at(/^274/), at(/^seven/i, T0(6)), at(/^57/, T0(11)), at(/^2008/), T0(3) + 1.2, T0(5) + 1.0, T0(7) + 0.4, T0(15) + 0.5, T0(16) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.5, type: 'thud' }, { t: T0(4) + 1.1, type: 'thud' }, { t: T0(13) + 0.6, type: 'ding' }, { t: T0(13) + 4.6, type: 'ding' }, { t: T0(12) + 0.5, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`henderson: ${trees.length} trees, ${R.list.length} ribs, ${NPL} planks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
