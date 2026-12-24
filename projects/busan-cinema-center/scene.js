// Busan Cinema Center — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { ROOF, bigRoof, doubleCone, coneRadius, ramp, movieTexture, rain, mountain, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const { CX, Y: RY, TH } = ROOF;
  const FLASH0 = T0(12), FLASH1 = T0(16);                // construction flashback window
  const inFlash = t => t >= FLASH0 && t < FLASH1;

  // ---------------- world: Centum City, Busan ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [290, 150], 0xd9d4cb, [0, 0.02, -5]);                   // the plaza
  kit.box(scene, [1400, 0.1, 18], 0x4a4f55, [0, 0, 81]);                   // main road
  kit.box(scene, [1400, 0.12, 6], 0xcfc8bb, [0, 0, 69]);                   // sidewalk
  for (let x = -600; x < 600; x += 9) kit.box(scene, [4, 0.14, 0.35], 0xf4f1ea, [x, 0, 81]);   // lane dashes
  kit.water(scene, [110, 1400], [255, -0.3, 0]);                            // Suyeong River
  kit.box(scene, [120, 1.4, 20], 0xcfc8bb, [255, 1.2, 81]);                 // road bridge
  kit.city(scene, [-520, -420, 200, -90], { seed: 11, minH: 14, maxH: 130, cell: 26, fill: 0.75 });
  kit.city(scene, [-520, 100, 200, 420], { seed: 12, minH: 10, maxH: 95, cell: 26, fill: 0.75 });
  kit.city(scene, [-520, -80, -235, 60], { seed: 13, minH: 10, maxH: 70, cell: 24, fill: 0.7 });
  kit.city(scene, [320, -420, 640, 420], { seed: 14, minH: 30, maxH: 180, cell: 30, fill: 0.7 });
  [[-500, -760, 260, 210], [-150, -820, 300, 260], [250, -780, 240, 190], [600, -700, 260, 230], [-800, -500, 220, 160]].forEach(([x, z, r, h]) => mountain(kit, scene, [x, z], r, h));
  for (let x = -330; x < -40; x += 14) kit.tree(scene, [x, 0, 65], 1.3);
  for (let x = -120; x < 150; x += 18) kit.tree(scene, [x, 0, 60], 1.2);

  // cars on the main road
  const cars = [];
  for (let n = 0; n < 34; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), z: dirn > 0 ? 85 : 77, v: dirn * (11 + (n % 5) * 2), x0: n * 37 }); }
  on(t => cars.forEach(c => { const x = -520 + (((c.x0 + c.v * t) % 1040) + 1040) % 1040; c.c.position.set(x, 0.05, c.z); }));

  // people streaming along the sidewalk toward the site (hook)
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: (n * 53) % 320, z: 67.5 + (n % 4) * 1.0, v: 2.2 + (n % 5) * 0.35 });
  on(t => walkers.forEach((w, n) => { const x = -330 + ((w.x0 + w.v * t) % 320); w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.12, w.z); w.p.visible = t < T0(4); }));

  // ---------------- the naive version: cinema block, plaza, screen ----------------
  const bldg = new THREE.Group(); bldg.position.set(100, 0, 0); scene.add(bldg);
  kit.box(bldg, [50, 30, 64], 0xd6d9dd, [0, 0, 0]);
  for (let y = 4; y < 30; y += 6) kit.box(bldg, [50.4, 2.2, 64.4], 0x6d8ea8, [0, y, 0], { roughness: 0.3 });
  const peak = kit.box(bldg, [34, 26, 26], 0xc9ced4, [6, 24, -14]); peak.rotation.z = 0.32; peak.rotation.x = -0.12;
  kit.box(bldg, [6, 5, 14], 0x2f3a46, [-25.5, 0, 0]);                       // entrance
  const bldgLbl = kit.label(scene, 'CINE MOUNTAIN', [100, 62, 0], 5); bldgLbl.visible = false;

  const scr = movieTexture();
  const screen = new THREE.Group(); screen.position.set(-74, 0, 0); scene.add(screen);
  kit.box(screen, [2, 24, 44], 0x2b2f33, [-1.2, 2, 0]);
  const scrFace = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: scr.tex }));
  scrFace.rotation.y = Math.PI / 2; scrFace.position.set(0, 14, 0); screen.add(scrFace);

  // seats + audience (aisle at z ≈ 1.5 for the seat-view shot)
  const benches = new THREE.Group(); scene.add(benches);
  const audience = [];
  for (let x = -56; x <= 26; x += 3.2) {
    kit.box(benches, [0.9, 0.5, 23], 0x8b2a2a, [x, 0, -13.5]); kit.box(benches, [0.9, 0.5, 23], 0x8b2a2a, [x, 0, 15.5]);
    for (let z = -25; z <= 27; z += 2.6) {
      if (Math.abs(z - 1.5) < 2.2) continue;
      const p = kit.person(scene, [x + 0.6, 0.15, z], 0.95); p.scale.y = 0.8; p.userData.base = p.scale.clone(); audience.push(p);
    }
  }
  const popcornGuy = audience.reduce((b, p) => (Math.hypot(p.position.x + 30, p.position.z - 13) < Math.hypot(b.position.x + 30, b.position.z - 13) ? p : b), audience[0]);
  const lbl4000 = kit.label(scene, '4,000 SEATS', [-18, 14, 0], 9); lbl4000.visible = false;

  // rain cloud + rain
  const cloud = new THREE.Group(); scene.add(cloud); const rC = rng(9);
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + rC() * 7, 1), kit.mat(0x7c8590, { roughness: 1 })); m.position.set(-110 + rC() * 200, rC() * 6, -70 + rC() * 130); m.scale.y = 0.5; m.castShadow = true; cloud.add(m); }
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ color: 0x5f6873, side: THREE.DoubleSide })); deck.rotation.x = Math.PI / 2; deck.position.y = 14; cloud.add(deck);
  cloud.visible = false;
  const rn = rain(scene, [-80, -40, 50, 50], 1600, 3); rn.im.visible = false;
  const popcorn = kit.bubble(scene, 'My popcorn!', [0, 0, 0], 3.2); popcorn.visible = false;

  // the forest of columns
  const colMat = kit.mat(0xd9d4cb, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const colGeo = new THREE.CylinderGeometry(1.1, 1.1, RY - TH / 2, 10); colGeo.translate(0, (RY - TH / 2) / 2, 0);
  const columns = [];
  for (const x of [-32, -14, 4, 22, 40, 58]) for (const z of [-20, 0, 20]) { const m = new THREE.Mesh(colGeo, colMat); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; scene.add(m); columns.push(m); }
  const cantSee = kit.bubble(scene, "Can't see!", [-17, 3.6, 4.5], 1.5); cantSee.visible = false;

  // ---------------- the Big Roof ----------------
  const roof = bigRoof(kit, scene, P);
  const roofLX = wx => wx - CX;                                             // world x -> roof-local x
  // weights for the seesaw beat (children of the roof so they tilt with it)
  const weights = [];
  for (let n = 0; n < 3; n++) weights.push(kit.box(roof.group, [10, 8, 12], 0x3a3f47, [-70 + n * 11, TH / 2, (n - 1) * 9]));
  const lblTons = kit.label(roof.group, '6,000+ TONS', [-59, 20, 0], 6);
  const warn = kit.label(roof.group, '!', [-88, -9, 0], 9, { color: '#ff4a2e', stroke: '#ffffff' });
  [...weights, lblTons, warn].forEach(o => (o.visible = false));

  // 85 m dimension line
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimLine = kit.rod(scene, [CX, 25, 33], [CX - 85, 25, 33], 0.35, 0, { material: dimMat });
  const tickA = kit.box(scene, [0.5, 5, 0.5], 0, [CX, 22.5, 33], { material: dimMat }), tickB = kit.box(scene, [0.5, 5, 0.5], 0, [CX - 85, 22.5, 33], { material: dimMat });
  const lbl85 = kit.label(scene, '85 m', [CX - 42, 18.5, 33], 7);
  const lblRec = kit.label(scene, 'WORLD RECORD', [-38, 50, 0], 5, { color: '#ffd35a' });
  const lblRec2 = kit.label(scene, 'LONGEST CANTILEVER ROOF', [-38, 40, 0], 3.6);
  [dimLine, tickA, tickB, lbl85, lblRec, lblRec2].forEach(o => (o.visible = false));

  // the Double Cone + ramp
  const cone = doubleCone(kit, scene, [CX, 0]); cone.visible = false;
  const lblCone = kit.label(scene, 'COLUMN + BRACE', [CX - 8, 9, 20], 3.4); lblCone.visible = false;
  const lblBent = kit.label(scene, 'BUILT CURVED UP', [-20, 58, 0], 7), lblFlat = kit.label(scene, 'SETTLES FLAT', [-20, 50, 0], 7);
  lblBent.visible = lblFlat.visible = false;
  const flatRef = kit.rod(scene, [CX, RY, 31], [CX - 85, RY, 31], 0.25, 0, { material: kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.5 }) }); flatRef.visible = false;
  const rp = ramp(kit, scene, [CX, 0]); rp.group.visible = false;
  const stars = []; for (let n = 0; n < 6; n++) stars.push(kit.person(scene, [0, 0, 0], 1.05));
  const paps = [], flashes = [];
  for (let n = 0; n < 16; n++) {
    const a = -0.6 + n * 0.16, r = 24 + (n % 2) * 2.5, p = kit.person(scene, [CX + Math.sin(a) * r, 0, Math.cos(a) * r]); paps.push(p);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); f.position.set(CX + Math.sin(a) * (r - 0.6), 1.7, Math.cos(a) * (r - 0.6)); scene.add(f); flashes.push(f);
  }
  const lblCarpet = kit.label(scene, 'RED CARPET', [CX, 25, 6], 3); lblCarpet.visible = false;

  // construction: crane, beam + worker, hydraulic jacks
  const cr = kit.crane(scene, [-70, -55], 72, 64); cr.group.visible = false;
  const beamG = new THREE.Group(); scene.add(beamG); beamG.visible = false;
  const BEAM = new THREE.Vector3(-14, 46, 0);
  const beamPiv = new THREE.Group(); beamPiv.position.copy(BEAM); beamG.add(beamPiv);
  kit.rod(beamPiv, [0, 0, 0], [-6, -3, 0], 0.06, 0x333333); kit.rod(beamPiv, [0, 0, 0], [6, -3, 0], 0.06, 0x333333);
  kit.box(beamPiv, [16, 0.9, 0.9], 0xb04a2a, [0, -3.9, 0]);
  const worker = kit.person(beamPiv, [1.5, -3.45, 0], 1); kit.box(worker, [0.55, 0.22, 0.55], 0xf2c14e, [0, 1.62, 0]);
  const nope = kit.bubble(scene, 'Nope.', [0, 0, 0], 1.3); nope.visible = false;
  const jacks = [];
  for (const x of [-30, -5, 20, 45, 70, 95, 115]) for (const z of [-18, 18]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [3, 3, 3], 0xf2c14e, [0, 0, 0]);
    const pist = kit.rod(g, [0, 3, 0], [0, 4, 0], 0.7, 0xc0c6cc); jacks.push({ g, pist });
    g.visible = false;
  }
  const crew = []; for (let n = 0; n < 24; n++) { const p = kit.person(scene, [0, 0, 0]); kit.box(p, [0.55, 0.22, 0.55], 0xf2c14e, [0, 1.62, 0]); p.visible = false; crew.push(p); }
  on(t => crew.forEach((p, n) => { p.visible = t >= T0(13) && t < FLASH1; if (!p.visible) return; const x = -45 + ((n * 23 + t * (1.5 + (n % 3) * 0.5) * (n % 2 ? 1 : -1)) % 170 + 170) % 170; p.position.set(x, 0, n % 2 ? 34 : 38); }));
  const lblJack = kit.label(scene, 'HYDRAULIC JACKS', [-20, 11, 40], 7); lblJack.visible = false;

  // LEDs + labels for the finale
  const lblLED = kit.label(scene, '42,000+ LEDs', [12, 20, -4], 4); lblLED.visible = false;
  const gus = kit.pigeon(scene, 1.8); gus.visible = false;
  const zzz = kit.bubble(scene, 'Zzz', [0, 0, 0], 1.5), view = kit.bubble(scene, 'Nice view!', [0, 0, 0], 1.6), next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  [zzz, view, next].forEach(o => (o.visible = false));
  const title = kit.label(scene, 'BUSAN CINEMA CENTER', [20, 82, 0], 13), sub = kit.label(scene, 'Busan · 2011', [20, 64, 0], 6);
  title.visible = sub.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // roof height over time (drop in S4, on the ground during the flashback, jacked up in S14-S15)
  const LIFT0 = T0(14) + 0.3, LIFT1 = T0(15) + 2.6, GROUNDY = TH / 2 + 3.2;
  const roofY = t => {
    if (t < FLASH0) return lerp(RY + 70, RY, prog(t, T0(4) + 0.2, 1.1, ease.in));
    if (t < FLASH1) return lerp(GROUNDY, RY, prog(t, LIFT0, LIFT1 - LIFT0, ease.inOut));
    return RY;
  };
  const hsl = new THREE.Color();

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const fl = inFlash(t);

    // S1: block rises, screen + audience pop in
    const rise = prog(t, T0(1) + 0.1, 1.4, ease.out);
    bldg.visible = t >= T0(1) && !fl; bldg.scale.y = Math.max(0.01, rise);
    screen.visible = t >= T0(1) + 1.0 && !fl; if (screen.visible) kit.popScale(screen, prog(t, T0(1) + 1.0, 0.5, ease.back));
    if (screen.visible) scr.draw(t, 0);
    benches.visible = t >= T0(1) + 1.5 && !fl;
    const wet = t >= T0(3) && t < T0(4) + 0.6;
    audience.forEach((p, n) => {
      const ta = T0(1) + 1.6 + (n % 37) * 0.05;
      p.visible = t >= ta && !fl && !(t >= T0(18) && t < T0(19) && Math.hypot(p.position.x - CX, p.position.z) < 30);
      if (!p.visible) return;
      const k = prog(t, ta, 0.35, ease.back); p.scale.set(p.userData.base.x * k, p.userData.base.y * k, p.userData.base.z * k);
      if (t >= T0(5) && t < T0(7)) p.rotation.z = Math.sin(t * 5 + n) * 0.12; else p.rotation.z = 0;
      p.position.y = 0.15 + (wet ? Math.abs(Math.sin(t * 11 + n)) * 0.5 : (t >= T0(17) && t < T0(19) ? Math.abs(Math.sin(t * 6 + n * 0.7)) * 0.2 : 0));
    });
    show(lbl4000, t, 2.6, T0(1) + 0.6);

    // S2-S3: cloud + rain
    cloud.visible = t >= T0(2) - 0.2 && t < T0(4) + 1.2;
    cloud.position.set(lerp(-20, 0, prog(t, T0(2) - 0.2, 2)), 52, lerp(-130, 0, prog(t, T0(2) - 0.2, 1.6, ease.out)) + lerp(0, -160, prog(t, T0(4) + 0.2, 1.0, ease.in)));
    deck.position.z = lerp(-760, 0, prog(t, T0(2) - 0.2, 1.8, ease.out));
    rn.im.visible = t >= T0(2) + 0.4 && t < T0(4) + 0.5; if (rn.im.visible) rn.update(t);
    popcorn.position.set(popcornGuy.position.x, 2.3, popcornGuy.position.z); show(popcorn, t, T0(3) + 0.5, T0(4));

    // S4-S7: columns rise, flash, sink
    const cUp = prog(t, T0(4), 0.7, ease.out), cDown = prog(t, T0(7) + 0.3, 1.6, ease.in);
    columns.forEach((m, n) => { m.visible = t >= T0(4) && t < T0(7) + 2; m.scale.y = Math.max(0.01, cUp * (1 - cDown)); m.position.y = -cDown * 2; });
    colMat.emissiveIntensity = t >= T0(6) && t < T0(7) + 0.4 ? 0.6 + 0.6 * Math.sin((t - T0(6)) * 18) : 0;
    colMat.color.set(t >= T0(6) && t < T0(7) + 0.4 ? 0xff7a6a : 0xd9d4cb);
    show(cantSee, t, T0(5) + 1.2, T0(6) + 0.3);

    // roof: visibility, height, tilt, camber, material, LEDs
    roof.pivot.visible = t >= T0(4) && !(t >= FLASH0 && t < T0(13));
    roof.pivot.position.y = roofY(t);
    const tilt = t >= T0(9) && t < T0(10) + 1.6 ? 0.16 * prog(t, T0(9) + 1.0, 1.4, ease.in) * (1 - prog(t, T0(10) + 0.3, 1.2)) + 0.012 * Math.sin(t * 9) * (t < T0(10) + 1.2) : 0;
    roof.pivot.rotation.z = tilt;
    const camb = t >= T0(11) && t < T0(12) ? 11 * prog(t, T0(11) + 0.2, 1.4, ease.out) * (1 - prog(t, T0(11) + D(11) * 0.55, 1.5)) : 0;
    roof.setCamber(camb);
    roof.setSteel(fl);
    const ledOn = t >= T0(16) ? prog(t, T0(16), 1.6, ease.linear) : 0;
    roof.setLED((x, z, c) => {
      if (fl || t < T0(16) || x > -90 + ledOn * 175) { c.set(0x2a2f36); return; }
      if (t < T0(17)) { c.setRGB(1, 0.95, 0.8); return; }
      const h = (x * 0.006 + z * 0.004 + t * 0.25) % 1, w = 0.55 + 0.45 * Math.sin(x * 0.12 - t * 5 + z * 0.05);
      c.copy(hsl.setHSL(h, 0.85, 0.35 + 0.3 * w));
    });

    // S7-S8: dimension + record
    const dl = prog(t, T0(7) + 1.4, 1.6, ease.out);
    dimLine.visible = t >= T0(7) + 1.4 && t < T0(9); kit.growRod(dimLine, dimLine.visible ? dl : 0);
    tickA.visible = dimLine.visible; tickB.visible = dimLine.visible && dl > 0.98;
    show(lbl85, t, T0(7) + 2.8, T0(8) + 0.1);
    show(lblRec, t, T0(8) + 0.3, T0(9)); show(lblRec2, t, T0(8) + 0.9, T0(9));

    // S9: weights drop, roof tips
    weights.forEach((w, n) => { const ta = T0(9) + 0.3 + n * 0.35; w.visible = t >= ta && t < T0(10) + 0.6; w.position.y = TH / 2 + 50 * (1 - prog(t, ta, 0.55, ease.in)); });
    show(lblTons, t, T0(9) + 1.2, T0(10)); show(warn, t, T0(9) + 2.0, T0(10));

    // S10: cone grows
    cone.visible = t >= T0(10) && !fl; cone.scale.y = Math.max(0.01, prog(t, T0(10) + 0.2, 1.3, ease.out));
    show(lblCone, t, T0(10) + 1.6, T0(11));

    // S11: camber
    flatRef.visible = t >= T0(11) && t < T0(12);
    show(lblBent, t, T0(11) + 0.6, T0(11) + D(11) * 0.55); show(lblFlat, t, T0(11) + D(11) * 0.62, T0(12));

    // S12: worker on a beam in the sky
    cr.group.visible = fl;
    beamG.visible = t >= T0(12) && t < T0(13);
    beamPiv.rotation.z = Math.sin(t * 2.6) * 0.16; beamPiv.rotation.x = Math.sin(t * 1.9) * 0.08;
    if (fl) { if (beamG.visible) cr.aim(BEAM.x, BEAM.y + 0.5, BEAM.z); else cr.aim(-30, roofY(t) + TH / 2 + 3, 0); }
    nope.position.set(BEAM.x + 2.5, BEAM.y - 1.2, BEAM.z + 0.5); show(nope, t, T0(12) + 1.4, T0(13));

    // S13-S15: jacks
    jacks.forEach(j => { j.g.visible = t >= T0(13) && t < FLASH1; const top = roofY(t) - TH / 2 - 0.3; j.pist.userData.len = Math.max(0.1, top - 3); kit.growRod(j.pist, 1); });
    show(lblJack, t, T0(14) + 0.5, T0(15));

    // Gus: napping on the rising roof (S15), lands on the tip (S20)
    const gx = CX - 72, gz = 6;
    let gusOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gusOn = true; gus.position.set(gx, roofY(t) + TH / 2 + 2.5, gz);   // +2.5 = truss top
      gus.rotation.y = t < T0(15) + 2.3 ? 0.9 : 0.9 + Math.sin((t - T0(15) - 2.3) * 7) * 0.5;
      gus.rotation.z = t < T0(15) + 2.3 ? -0.35 : 0;
      gus.userData.flap(t, false);
    } else if (t >= T0(20) - 0.6) {
      gusOn = true; const k = prog(t, T0(20) - 0.6, 1.5, ease.out), tx = CX - 82, tz = -2;
      gus.position.set(tx + lerp(-25, 0, k), RY + TH / 2 + lerp(22, 0, k), tz + lerp(25, 0, k)); gus.rotation.y = -2.0 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.rotation.z = 0; gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    zzz.position.set(gx + 0.8, gus.position.y + 2.2, gz); show(zzz, t, T0(15) + 0.4, T0(15) + 2.3);
    view.position.set(gx + 0.8, gus.position.y + 2.2, gz); show(view, t, T0(15) + 2.4, T0(16));
    next.position.set(CX - 81.5, RY + TH / 2 + 3, -2); show(next, t, T0(20) + 0.9, 1e9);

    // S16-S17 LEDs label
    show(lblLED, t, T0(17) + 1.4, T0(18));

    // S18: red carpet ramp + stars + flashes
    rp.group.visible = t >= T0(18) && !fl;
    const rv = prog(t, T0(18) + 0.2, 2.2, ease.out);
    rp.parts.forEach(pt => { pt.m.visible = pt.u <= rv; });
    stars.forEach((p, n) => { const u = clamp((t - T0(18) - 1.0) * 0.07 + n * 0.06); p.visible = t >= T0(18) + 0.8 && u <= rv; p.position.copy(rp.at(u)); p.position.y += Math.abs(Math.sin(t * 7 + n)) * 0.08; });
    paps.forEach(p => (p.visible = t >= T0(18) && t < T0(19)));
    flashes.forEach((f, n) => { f.visible = t >= T0(18) + 0.6 && t < T0(19) && Math.sin(t * 13 + n * 2.7) * Math.sin(t * 5.3 + n) > 0.55; });
    show(lblCarpet, t, T0(18) + 1.2, T0(19));

    // S19-S20: titles
    show(title, t, T0(19) + 0.6, T0(19) + 3.1); show(sub, t, T0(19) + 1.1, T0(19) + 3.1);
    show(bldgLbl, t, -1, -1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const yAt = t => roofY(t) + TH / 2 + 2.5;
  const gX = CX - 72, gZ = 6;
  dir.add({ t0: 0, from: { pos: [-190, 3.2, 93], look: [-140, 3, 74] }, to: { pos: [-80, 9, 96], look: [-20, 6, 8] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [-45, 22, 95], look: [100, 14, 0] }, to: { pos: [-20, 20, 78], look: [-74, 10, 0] }, ease: ease.inOut, push: 0.05, drift: 0.1 })
    .add({ t0: T0(2), from: { pos: [-2, 2.6, 36], look: [-30, 16, -6] }, to: { pos: [-24, 4.2, 32], look: [-42, 12, -8] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [-120, 26, 108], look: [10, 22, 0] }, to: { pos: [-88, 14, 70], look: [0, 22, 0] } })
    .add({ t0: T0(5), from: { pos: [1, 2.8, 3.4], look: [-72, 13, 3] }, to: { pos: [-8, 2.2, 0.9], look: [-72, 13, -1] }, push: 0, drift: 0.06 })
    .add({ t0: T0(7), from: { pos: [-75, 10, 118], look: [15, 24, 0] }, to: { pos: [-40, 12, 88], look: [0, 23, 0] }, drift: 0.2 })
    .add({ t0: T0(8), from: { pos: [-82, 22, 44], look: [-36, 34, 0] }, to: { pos: [-70, 36, 30], look: [-32, 38, 0] }, push: 0.05 })
    .add({ t0: T0(9), from: { pos: [-78, 28, 52], look: [-30, 30, 0] }, to: { pos: [-66, 34, 42], look: [-30, 26, 0] }, push: 0.06 })
    .add({ t0: T0(10), from: { pos: [76, 5, 62], look: [CX, 16, 0] }, to: { pos: [18, 9, 50], look: [CX, 18, 0] }, push: 0.05 })
    .add({ t0: T0(11), from: { pos: [-50, 36, 100], look: [-5, 38, 0] }, to: { pos: [-20, 34, 80], look: [0, 38, 0] }, drift: 0.12 })
    .add({ t0: T0(12), from: { pos: [-4, 45, 12], look: [BEAM.x, BEAM.y - 3.5, 0] }, to: { pos: [-22, 48, 10], look: [BEAM.x, BEAM.y - 3.8, 0] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(13), from: { pos: [-62, 3.5, 46], look: [-22, 5, 12] }, to: { pos: [-82, 24, 66], look: [-5, 20, 0] }, push: 0.04, drift: 0.3 })
    .follow(T0(15), (t, u) => { const y = yAt(t), a = 0.9 - u * 0.9, r = 8 - u * 1.5; return { pos: [gX + Math.sin(a) * r, y + 1.6 + u * 0.8, gZ + Math.cos(a) * r], look: [gX, y + 1.1, gZ] }; })
    .add({ t0: T0(16), from: { pos: [-70, 8, 30], look: [-20, 28, 0] }, to: { pos: [-22, 12, 27], look: [30, 26, -6] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(18), orbit: { center: [CX, 0, 0], radius: 42, radius2: 30, height: 16, height2: 9, a0: 1.1, a1: -0.7, lookY: 14 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [-200, 78, 84], look: [15, 30, 0] }, to: { pos: [-48, 37.5, 9], look: [-37, 35, -2] }, ease: ease.inOut, push: 0, drift: 0.3 });
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([at(/^4$/), T0(2), T0(6), at(/^85/), at(/^Guinness/), at(/^6$/), T0(13), at(/^42$/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: close shots must see their subject
  const occ = []; scene.traverse(o => o.isMesh && !o.isInstancedMesh && o.visible !== false && occ.push(o));
  const check = (name, tt, target) => { updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true);
    const vis = occ.filter(o => { let v = true; o.traverseAncestors(a => { if (!a.visible) v = false; }); return v && o.visible; });
    if (!kit.isClear(vis, camera.position.toArray(), target, 2.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  check('gus', T0(15) + 1, [gX, yAt(T0(15) + 1), gZ]);
  check('worker', T0(12) + 1, [BEAM.x + 1.5, BEAM.y - 3, 0]);
  check('cone', T0(10) + 2, [CX, 14, 7]);
  check('tip', T0(20) + 1, [CX - 82, RY + TH / 2 + 1, -2]);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.6, T0(1) + 1.0, T0(3) + 0.5, T0(5) + 1.2, T0(7) + 2.8, T0(8) + 0.3, T0(9) + 1.2, T0(10) + 1.6, T0(14) + 0.5, T0(15) + 2.4, T0(17) + 1.4, T0(18) + 1.2, T0(19) + 0.6, T0(20) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.3, type: 'thud' }, { t: T0(9) + 0.85, type: 'thud' }, { t: T0(6), type: 'ding' }, { t: T0(10) + 1.5, type: 'thud' }, { t: LIFT1, type: 'thud' }, { t: T0(16) + 0.2, type: 'ding' });

  console.error(`busan: ${audience.length} audience, ${roof.segs.length} roof segments`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
