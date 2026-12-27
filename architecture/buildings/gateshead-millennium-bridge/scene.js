// Gateshead Millennium Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { RW, QY, L, PY, D, deckZ, deckP, archP, withFollow, setRod, segBox, buildHoop, tallShip, cruiser, motorBoat, tyneBridge, baltic, sage, cyclist, floatingCrane } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D_ = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEG = Math.PI / 180;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: the Tyne between Newcastle (+x) and Gateshead (-x) ----------------
  kit.water(scene, [3000, 3000], [0, 0, 0]);
  for (const s of [-1, 1]) {
    kit.plane(scene, [1400, 3000], P.ground, [s * (RW + 700), QY, 0]);
    kit.box(scene, [2.4, QY + 3, 3000], 0xb9b1a3, [s * (RW + 1.2), -3, 0]);              // quay wall
    kit.plane(scene, [14, 3000], 0xcfc6b5, [s * (RW + 9), QY + 0.02, 0]);                 // promenade
    for (let z = -300; z <= 300; z += 13) { kit.rod(scene, [s * (RW + 2.6), QY, z], [s * (RW + 2.6), QY + 5, z], 0.12, 0x3a3f47); kit.box(scene, [0.8, 0.4, 0.8], 0xfff1c9, [s * (RW + 2.6), QY + 5, z]); }
    for (let z = -290; z <= 290; z += 17) if (Math.abs(z) > 24) kit.tree(scene, [s * (RW + 17), QY, z], 1.5);
    // quayside frontage
    const r = rng(s > 0 ? 11 : 12);
    for (let z = -380; z < 380; z += 15) {
      if (s < 0 && ((z > 20 && z < 90) || (z > -140 && z < -50))) continue;
      const h = 12 + r() * 16, w = 12 + r() * 3;
      kit.box(scene, [14, h, w], r() > 0.5 ? 0xd8c7ad : 0xc9b59a, [s * (RW + 32), QY, z]);
      kit.box(scene, [14.3, 1.2, w + 0.2], 0x8a7a66, [s * (RW + 32), QY + h, z]);
      for (let y = QY + 3; y < QY + h - 2; y += 3.4) kit.box(scene, [14.4, 1.2, w * 0.8], 0x7f9bb2, [s * (RW + 32), y, z]);
    }
  }
  kit.city(scene, [RW + 45, -500, 520, 500], { seed: 21, minH: 10, maxH: 45, cell: 24, fill: 0.85 });
  kit.city(scene, [-520, -500, -RW - 85, 500], { seed: 22, minH: 10, maxH: 35, cell: 24, fill: 0.8 });
  baltic(kit, scene, [-RW - 30, 55]);
  sage(kit, scene, [-RW - 40, -95]);
  const tyne = tyneBridge(kit, scene, -230);

  // ripples on the river (motion over flat water)
  const rR = rng(5), ripples = [];
  for (let n = 0; n < 260; n++) ripples.push({ m: kit.box(scene, [0.9, 0.12, 3.2 + rR() * 2], 0xe6f3fa, [0, 0.05, 0]), x: -RW + 2 + rR() * (2 * RW - 4), z0: rR() * 700, ph: rR() * 6 });
  ripples.forEach(r => (r.m.castShadow = false));

  // ambient boats in side lanes
  const boats = [];
  [[-34, 9], [-26, 7], [30, -8], [38, -10], [-40, 6], [24, -7]].forEach(([x, v], n) => boats.push({ g: motorBoat(kit, scene, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0x9b7fd1][n]), x, v, z0: n * 117 }));

  // quay walkers both sides
  const walkers = [];
  for (let n = 0; n < 60; n++) { const s = n % 2 ? 1 : -1; walkers.push({ p: kit.person(scene, [0, 0, 0]), x: s * (RW + 5 + (n % 5) * 1.4), z0: n * 19, v: (n % 3 ? 1 : -1) * (1.3 + (n % 4) * 0.2) }); }
  const quayBikes = [];
  for (let n = 0; n < 6; n++) { const c = cyclist(kit, scene); quayBikes.push({ c, x: (n % 2 ? 1 : -1) * (RW + 11), z0: n * 90, v: n % 2 ? 5 : -5 }); }
  // opening-day crowds (S19+)
  const crowds = [...kit.crowd(scene, 55, [RW + 4, -25, RW + 20, 45], QY, 31), ...kit.crowd(scene, 55, [-RW - 20, -25, -RW - 4, 45], QY, 32)].filter(p => !(Math.abs(p.position.x) > L - 2 && Math.abs(p.position.x) < L + 9 && p.position.z > -7 && p.position.z < 20));
  crowds.forEach(p => (p.visible = false));

  // ---------------- the naive flat deck ----------------
  const flat = new THREE.Group(); scene.add(flat);
  const halves = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(s * 59, 0, 0); flat.add(h); halves.push(h);
    kit.box(h, [59, 0.9, 5], 0xc9c2b4, [-s * 29.5, PY - 0.5, 0]);
    for (const z of [-2.4, 2.4]) kit.rod(h, [0, PY + 1.2, z], [-s * 59, PY + 1.2, z], 0.08, 0x7a8288);
    for (let k = 0; k < 59; k += 4) for (const z of [-2.4, 2.4]) kit.rod(h, [-s * k, PY + 0.4, z], [-s * k, PY + 1.2, z], 0.06, 0x7a8288);
  }
  const legs = [];
  for (const x of [-38, 38]) for (const z of [-2, 2]) legs.push(kit.rod(scene, [x, 0, z], [x, PY + 20, z], 0.9, 0xb8b2a6));
  const splinters = [];
  for (let n = 0; n < 14; n++) splinters.push({ m: kit.box(scene, [0.5, 0.3, 1.2], n % 2 ? 0xc9c2b4 : 0x5a4636, [0, 0, 0], { center: true }), v: V3(Math.sin(n * 2.4) * 6, 5 + (n % 4) * 2, Math.cos(n * 1.7) * 6) });
  // staircases (S5)
  const stairs = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); scene.add(g); const fl = [];
    for (let k = 0; k < 8; k++) {
      const za = k % 2 ? 7 : -7, zb = -za, y0 = QY + k * 2.6, x = s * (RW + 7);
      const f = new THREE.Group(); g.add(f);
      segBox(f, kit, V3(x, y0, za), V3(x, y0 + 2.6, zb), 3, 0.5, 0xd9d4cb);
      kit.box(f, [3.4, 0.5, 2.6], 0xc4bdb0, [x, y0 + 2.35, zb + (zb > 0 ? 1 : -1)]);
      kit.rod(f, [x + 1.5, y0 + 1, za], [x + 1.5, y0 + 3.6, zb], 0.06, 0x7a8288);
      fl.push(f);
    }
    stairs.push({ g, fl, s });
  }
  const climbers = [];
  for (const st of stairs) for (let n = 0; n < 7; n++) climbers.push({ p: kit.person(scene, [0, 0, 0]), st, o: n / 7 });

  // ---------------- the tilting hoop ----------------
  const HB = buildHoop(kit, P); const hoop = HB.hoop; scene.add(hoop);
  // fixed plinths + 6 hydraulic rams
  for (const s of [-1, 1]) {
    kit.box(scene, [9, 1.4, 12], 0xc8c3b8, [s * (L + 2.5), QY, 13]);
    kit.box(scene, [10, 0.6, 7], 0xb3ada0, [s * (L + 2.5), QY, -1]);
  }
  const rams = HB.levers.map(lv => ({
    lv, anchor: V3(lv.x, QY + 2.0, 15),
    barrel: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.62, 0x6e767d, { shadow: true }),
    piston: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.32, 0xe8ecef, { metalness: 0.6, roughness: 0.3 }),
  }));
  const axisLine = kit.rod(scene, [-L - 6, PY, 0], [L + 6, PY, 0], 0.25, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.8 });
  // people + bikes on the deck (hoop-local)
  const deckPeople = [];
  for (let n = 0; n < 20; n++) { const p = kit.person(hoop, [0, 0, 0]); deckPeople.push({ p, x0: -48 + n * 5.1, v: (n % 2 ? 1 : -1) * 1.4, off: 1.3 + (n % 3) * 0.6 }); }
  const deckBikes = [];
  for (let n = 0; n < 4; n++) { const c = cyclist(kit, hoop); deckBikes.push({ c, x0: -40 + n * 25, v: n % 2 ? 5.5 : -5.5 }); }
  // litter (hoop-local)
  const rL = rng(77), litter = [];
  for (let n = 0; n < 18; n++) {
    const x0 = (rL() > 0.5 ? 1 : -1) * (4 + rL() * 34);
    const m = n % 2 ? new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.75, 10), kit.mat([0xe8402f, 0x4f8fd6, 0x6cc3a0][n % 3])) : new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.7), kit.mat([0xf2c14e, 0xff6b3d, 0x9b7fd1][n % 3]));
    m.castShadow = true; hoop.add(m); litter.push({ m, x0, off: -2 + rL() * 4.5, d: rL() * 0.5 });
  }

  // ---------------- ships ----------------
  const ship = tallShip(kit, scene);
  const boat2 = cruiser(kit, scene);
  const crane = floatingCrane(kit, scene); crane.visible = false;
  const hoists = [-40, -20, 20, 40].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.15, 0x333333));

  // ---------------- labels ----------------
  const L_ = (txt, h, o = {}) => { const l = kit.label(scene, txt, [0, 0, 0], h, { depthTest: false, ...o }); l.visible = false; return l; };
  const lblShips = L_('TALL SHIPS', 5), lblWalk = L_('WALKERS', 6);
  const lbl126 = L_('126 m', 9), dim126 = kit.rod(scene, [-58, PY + 3, 3], [58, PY + 3, 3], 0.3, 0xffffff); dim126.rotation.z = 0; dim126.visible = false;
  const crunch = kit.bubble(scene, 'CRUNCH!', [0, 0, 0], 4); crunch.visible = false; crunch.material.depthTest = false;
  const dim25 = kit.rod(scene, [-28, 0, 4], [-28, PY + 20.4, 4], 0.3, 0xffffff); dim25.visible = false;
  const lbl25 = L_('25 m', 8);
  const phew = kit.bubble(scene, 'So. Many. Steps.', [0, 0, 0], 3.4); phew.visible = false; phew.material.depthTest = false;
  const lbl18 = L_('18 CABLES', 7);
  const lblPiv = [L_('PIVOT', 4.5), L_('PIVOT', 4.5)];
  const lbl40 = L_('40°', 12);
  const lbl850 = L_('850 t', 13), bill = kit.bubble(scene, '£££?!', [0, 0, 0], 6); bill.visible = false; bill.material.depthTest = false;
  const lblRams = L_('6 RAMS', 4.5), lbl4 = L_('UNDER £4', 4.5, { color: '#9dff8a' });
  const lblTyne = L_('TYNE BRIDGE', 22), lblT25 = L_('25 m', 10), lblM25 = L_('25 m', 9);
  const line25 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.35, 0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.6 }); line25.visible = false;
  const lblTrap = L_('LITTER TRAP', 2.6);
  const zzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 1.6); zzz.visible = false; zzz.material.depthTest = false;
  const notAgain = kit.bubble(scene, 'Not again!', [0, 0, 0], 3.4); notAgain.visible = false; notAgain.material.depthTest = false;
  const lbl6mi = L_('6 MILES', 14), lblOne = L_('IN ONE PIECE', 9);
  const lbl2001 = L_('2001', 18), lblFirst = L_("WORLD'S FIRST", 14), lblTilt = L_('TILTING BRIDGE', 11);
  const title1 = L_('GATESHEAD', 14), title2 = L_('MILLENNIUM BRIDGE', 9.5), sub = L_('Newcastle–Gateshead · 2001', 5);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false; next.material.depthTest = false;

  // Gus
  const gus = kit.pigeon(hoop, 1.0); gus.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const t126 = at(/^126/) ?? T0(1) + 3.5, t25a = at(/^25/, T0(4)) ?? T0(4) + 1.5, t18 = at(/^18/) ?? T0(7) + 3;
  const t40 = at(/^40/) ?? T0(9) + 2, t850 = at(/^850/) ?? T0(11) + 1.2, tSix = at(/^six/i, T0(13)) ?? T0(13) + 2;
  const tFour = at(/^four/i, T0(13)) ?? T0(13) + 4, t25b = at(/^25/, T0(14)) ?? T0(14) + 2, tMiles = at(/^six/i, T0(18)) ?? T0(18) + 3.5;
  const t2001 = at(/^2001/) ?? T0(19) + 0.5;
  const hw = v => { hoop.updateMatrixWorld(true); return hoop.localToWorld(v.clone()); };

  // tilt angle (radians) as a function of time: the star of the show
  const phi = t => {
    let d = 0;
    if (t < T0(8)) d = 0;
    else if (t < T0(9)) d = 9 * Math.sin(Math.PI * clamp((t - T0(8) - 1.2) / 2.6)) ** 2;
    else if (t < T0(10)) d = 40 * prog(t, T0(9) + 0.2, 2.2);
    else if (t < T0(11)) d = 40 - 36 * Math.sin(Math.PI * clamp((t - T0(10)) / D_(10)));
    else if (t < T0(12)) d = 40 * (1 - prog(t, T0(11) + 0.3, 2.6));
    else if (t < T0(13)) d = 0;
    else if (t < T0(14)) d = 24 * prog(t, T0(13) + 0.6, D_(13) - 0.6);
    else if (t < T0(15)) d = 24 + 16 * prog(t, T0(14), 3.2);
    else if (t < T0(16)) d = 0;
    else if (t < T0(17)) d = 34 * prog(t, T0(16) + 0.3, 2.8);
    else if (t < T0(18)) d = 34 + 6 * prog(t, T0(17) + 1.6, 1.4);
    else if (t < T0(19)) d = 0;
    else if (t < T0(20)) d = 40 * prog(t, T0(19) + 0.1, 2.6);
    else if (t < T0(21)) d = 40 - 12 * prog(t, T0(20), D_(20) + 0.5, ease.linear);
    else d = 28 + 4 * prog(t, T0(21), 2);
    return d * DEG;
  };
  // floating-crane transport (S18): hoop offset along the river and lift
  const tCrane = t => (t >= T0(18) && t < T0(19) ? { z: 260 * (1 - prog(t, T0(18), D_(18) * 0.72, ease.out)), lift: 14 * (1 - prog(t, T0(18) + D_(18) * 0.6, D_(18) * 0.38)) } : { z: 0, lift: 0 });

  // hero tall ship path (x fixed, z along the river)
  const SX = 8, tCrash = T0(3) + 0.55;
  const shipZ = t => {
    if (t < T0(1)) return lerp(130, 40, t / T0(1));
    if (t < T0(2)) return null;
    if (t < tCrash) return lerp(60, 9.8, prog(t, T0(2), tCrash - T0(2), ease.linear));
    if (t < T0(4) + 1.3) return 9.8;
    if (t < T0(5)) return lerp(9.8, -30, prog(t, T0(4) + 1.3, T0(5) - T0(4) - 1.3, ease.in));
    if (t < T0(9)) return null;
    if (t < T0(12)) return lerp(100, -30, prog(t, T0(9), D_(9), ease.linear)) - Math.max(0, t - T0(10)) * 27;
    if (t >= T0(19) && t < T0(20)) return lerp(120, -10, prog(t, T0(19), D_(19) + 0.3, ease.linear));
    return null;
  };
  const gusX = t => (t < T0(17) + 1.6 ? -7 : lerp(-7, -(L - 3), prog(t, T0(17) + 1.6, 1.9, ease.in)));
  const tGusIn = T0(17) + 3.5;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.2, 1.6));
    sun.target.position.set(0, 0, 0);
    const f = phi(t), cr = tCrane(t), transport = t >= T0(18) && t < T0(19);

    // ambient
    ripples.forEach(r => { const z = -350 + (((r.z0 + t * 3) % 700) + 700) % 700; r.m.position.set(r.x + Math.sin(t * 1.3 + r.ph) * 0.6, 0.05 + Math.sin(t * 2.6 + r.ph) * 0.06, z); r.m.scale.x = 0.5 + 0.8 * Math.abs(Math.sin(t * 1.1 + r.ph)); });
    boats.forEach(b => { const z = -300 + (((b.z0 + b.v * t) % 600) + 600) % 600; b.g.position.set(b.x, Math.sin(t * 2 + b.z0) * 0.15, z); b.g.rotation.y = b.v > 0 ? Math.PI : 0; b.g.visible = !transport || Math.abs(z - cr.z - 40) > 70; });
    walkers.forEach(w => { const z = -220 + (((w.z0 + w.v * t) % 440) + 440) % 440; w.p.position.set(w.x, QY + Math.abs(Math.sin(t * 8 + w.z0)) * 0.1, z); });
    quayBikes.forEach(b => { const z = -220 + (((b.z0 + b.v * t) % 440) + 440) % 440; b.c.position.set(b.x, QY, z); b.c.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    tyne.userData.cars.forEach(c => { const x = -150 + (((c.x0 + c.v * t) % 300) + 300) % 300; c.c.position.x = x; });
    const crowdOn = t >= T0(19);
    crowds.forEach((p, n) => { p.visible = crowdOn; p.position.y = QY + Math.abs(Math.sin(t * 7 + n)) * 0.35; });

    // hero ship
    const sz = shipZ(t);
    ship.visible = sz != null;
    if (sz != null) {
      ship.position.set(SX, Math.sin(t * 1.8) * 0.25, sz);
      const hit = t >= tCrash && t < T0(4) + 1.6 ? Math.exp(-(t - tCrash) * 2.2) : 0;
      ship.rotation.x = 0.06 * hit * Math.sin((t - tCrash) * 14);
      ship.userData.masts.forEach((m, n) => (m.rotation.x = (t >= tCrash && t < T0(5) ? 0.22 * (n === 0 ? 1 : 0.4) * (1 - prog(t, T0(4) + 1, 1)) : 0) + Math.sin(t * 1.5 + n) * 0.015));
      ship.userData.sails.forEach((s, n) => { if (s.userData.flag) s.rotation.y = Math.sin(t * 9 + n) * 0.35; else s.scale.z = 1 + 1.5 * (0.5 + 0.5 * Math.sin(t * 2.2 + n)); });
    }
    const z2 = t >= T0(14) && t < T0(15) ? lerp(110, -70, prog(t, T0(14), D_(14), ease.linear)) : null;
    boat2.visible = z2 != null; if (z2 != null) boat2.position.set(-4, Math.sin(t * 1.6) * 0.2, z2);
    show(lblShips, t, 1.3, T0(1)); lblShips.position.set(SX, 30, (sz ?? 0) - 2);
    show(lblWalk, t, 2.4, T0(1)); lblWalk.position.set(-RW - 6, 14, (sz ?? 0) + 6);

    // S1-S6 naive deck
    const flatOn = t >= T0(1) && t < T0(7);
    flat.visible = flatOn;
    halves.forEach(h => (h.scale.x = Math.max(0.001, prog(t, T0(1) + 0.2, 2.0, ease.out))));
    const rise = prog(t, T0(4) + 0.1, 1.4, ease.inOut) * (1 - prog(t, T0(6) + 0.1, 0.7, ease.in));
    const shake = t >= tCrash && t < tCrash + 1.2 ? Math.sin((t - tCrash) * 55) * 0.35 * (1 - (t - tCrash) / 1.2) : 0;
    flat.position.y = rise * 20.4 + shake - 6 * prog(t, T0(6) + 0.5, 0.4);
    legs.forEach(l => kit.growRod(l, t >= T0(4) && t < T0(7) ? Math.max(rise, 0.02) * (flat.position.y > -1 ? 1 : 0) : 0));
    splinters.forEach((s, n) => { const dt = t - tCrash; s.m.visible = dt > 0 && dt < 1.4; if (s.m.visible) { s.m.position.set(SX + s.v.x * dt, PY + s.v.y * dt - 9 * dt * dt, 2.5 + s.v.z * dt); s.m.rotation.set(dt * 8 + n, dt * 5, 0); } });
    show(crunch, t, tCrash, T0(4)); crunch.position.set(SX - 7, PY + 7, 3);
    kit.growRod(dim126, t >= T0(1) + 1.2 && t < T0(2) ? prog(t, T0(1) + 1.2, 1.6) : 0); dim126.position.set(-58, PY + 3, 3); dim126.rotation.set(0, 0, -Math.PI / 2);
    show(lbl126, t, t126, T0(2)); lbl126.position.set(0, PY + 9, 3);
    kit.growRod(dim25, t >= T0(4) + 0.3 && t < T0(5) ? rise : 0);
    show(lbl25, t, t25a, T0(5)); lbl25.position.set(-28, 16, 6);
    stairs.forEach(st => { st.g.visible = t >= T0(5) && t < T0(7); st.fl.forEach((f, k) => { const ta = T0(5) + 0.1 + k * 0.22; f.visible = t >= ta; f.scale.y = Math.max(0.01, prog(t, ta, 0.35, ease.back) * (1 - prog(t, T0(6) + 0.1, 0.5))); }); });
    climbers.forEach(c => {
      c.p.visible = t >= T0(5) + 1.2 && t < T0(6) + 0.3;
      const u = (c.o + (t - T0(5)) * 0.05) % 1, k = Math.floor(u * 8), fr = u * 8 - k;
      const za = k % 2 ? 7 : -7; c.p.position.set(c.st.s * (RW + 7), QY + 2.6 * (k + fr) + 0.25, lerp(za, -za, fr)); c.p.rotation.z = Math.sin(t * 9 + c.o * 9) * 0.08;
    });
    show(phew, t, T0(5) + 1.6, T0(6)); phew.position.set(RW + 7, QY + 13, 0);

    // hoop: build (S7), pivots (S8), tilts
    const hoopOn = t >= T0(7);
    hoop.visible = hoopOn;
    hoop.position.set(0, PY + cr.lift, cr.z);
    hoop.rotation.x = -f;
    const bK = prog(t, T0(7) + 0.1, 1.2, ease.out);
    HB.deckSegs.forEach(s => { const k = clamp(bK * 1.6 - (1 - Math.abs(s.x) / L) * 0.6); s.g.visible = k > 0.01; s.g.scale.set(1, Math.max(0.01, k), 1); });
    const aK = prog(t, T0(7) + 0.6, 1.8, ease.inOut);
    HB.archSegs.forEach(a => (a.visible = aK >= 1 - a.userData.k - 0.001 && aK > 0.01));
    HB.cables.forEach((c, n) => kit.growRod(c, t < T0(7) ? 0 : prog(t, T0(7) + 2.2 + Math.abs(n - 8.5) * 0.06, 0.6)));
    HB.white.emissiveIntensity = t >= T0(7) && t < T0(8) ? 0.25 * (1 - prog(t, T0(7) + 2.4, 1.5)) : 0;
    HB.hubMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? 0.5 + 0.3 * Math.sin(t * 8) : 0;
    kit.growRod(axisLine, t >= T0(8) + 0.4 && t < T0(9) ? prog(t, T0(8) + 0.4, 1.2) : 0);
    lblPiv.forEach((l, n) => { show(l, t, T0(8) + 0.5 + n * 0.3, T0(9)); l.position.set((n ? 1 : -1) * (L + 2.5), PY + 6.5, 0); });
    show(lbl18, t, t18, T0(8)); lbl18.position.set(0, 58, -14);

    // rams (fixed anchors, piston to the lever tip)
    const ramOn = hoopOn && !transport;
    rams.forEach(r => {
      r.barrel.visible = r.piston.visible = ramOn; if (!ramOn) return;
      const tip = hw(r.lv.tip), dir = tip.clone().sub(r.anchor).normalize();
      setRod(r.piston, r.anchor, tip); setRod(r.barrel, r.anchor, r.anchor.clone().addScaledVector(dir, 8));
    });

    // S9 / S10-11 labels
    show(lbl40, t, t40, T0(10)); lbl40.position.set(-20, 42, 6);
    show(lbl850, t, t850, T0(12)); lbl850.position.set(0, 44, -4);
    show(bill, t, t850 + 0.8, T0(12)); bill.position.set(24, 22, 30);
    // S13 rams labels
    show(lblRams, t, tSix, T0(14)); lblRams.position.set(L + 3, QY + 8.5, 15);
    show(lbl4, t, tFour, T0(14)); lbl4.position.set(L - 2, QY + 13, 6);
    // S14 Tyne Bridge comparison
    show(lblTyne, t, T0(14) + 1.0, T0(15)); lblTyne.position.set(0, 70, -230);
    const apex = hw(deckP(0, 0.5));
    kit.growRod(line25, t >= t25b - 0.3 && t < T0(15) ? prog(t, t25b - 0.3, 1.2) : 0);
    if (line25.visible) { const a = V3(0, 26.5, apex.z), b = V3(0, 26.5, -224); setRod(line25, a, a.clone().lerp(b, prog(t, t25b - 0.3, 1.2))); }
    show(lblM25, t, t25b, T0(15)); lblM25.position.set(0, apex.y + 7, apex.z);
    show(lblT25, t, t25b + 0.5, T0(15)); lblT25.position.set(-35, 36, -224);

    // deck people (only when closed)
    const peopleOn = (t >= T0(7) + 1.4 && t < T0(8) + 1.0) || (t >= T0(15) && t < T0(16) + 0.4) || (t >= T0(18) + D_(18) * 0.95 && t < T0(19));
    deckPeople.forEach(d => { d.p.visible = peopleOn; if (!peopleOn) return; const x = -50 + (((d.x0 + 50 + d.v * t) % 100) + 100) % 100; const p = deckP(x, 0.5); const n = V3(2 * D * x / (L * L), 0, 1).normalize(); p.addScaledVector(n, d.off); d.p.position.set(p.x, p.y + Math.abs(Math.sin(t * 8 + d.x0)) * 0.08, p.z); });
    deckBikes.forEach(b => { b.c.visible = peopleOn; if (!peopleOn) return; const x = -50 + (((b.x0 + 50 + b.v * t) % 100) + 100) % 100; const p = deckP(x, 0.3); const n = V3(2 * D * x / (L * L), 0, 1).normalize(); p.addScaledVector(n, -1.4); b.c.position.copy(p); b.c.rotation.y = Math.atan2(-(-2 * D * x / (L * L)), 1) + (b.v > 0 ? 0 : Math.PI); });

    // S15-S17 litter rolls to the traps
    const litOn = t >= T0(15) && t < T0(18);
    const rollK = t0 => prog(t, t0, 2.0, ease.in);
    litter.forEach((l, n) => {
      const k = rollK(T0(16) + 1.0 + l.d), sgn = Math.sign(l.x0), x = l.x0 + sgn * (L - 3 - Math.abs(l.x0)) * k;
      l.m.visible = litOn && k < 0.995;
      const p = deckP(x, 0.5); const nn = V3(2 * D * x / (L * L), 0, 1).normalize(); p.addScaledVector(nn, l.off);
      l.m.position.copy(p); l.m.rotation.set(k * 14 * sgn, n, k * 10 * sgn);
    });
    const trapW = hw(deckP(-(L - 3), 1.5));
    show(lblTrap, t, T0(16) + 2.6, T0(17)); lblTrap.position.set(trapW.x + 1, trapW.y + 3.2, trapW.z + 1);

    // S17 Gus naps, rolls into the trap; S21 Gus pops out
    const gOn = (t >= T0(17) && t < tGusIn) || t >= T0(21) + 0.3;
    gus.visible = gOn;
    if (t >= T0(17) && t < tGusIn) {
      const x = gusX(t), p = deckP(x, 0.45), rolling = t >= T0(17) + 1.6;
      gus.position.copy(p); gus.rotation.set(rolling ? (t - T0(17) - 1.6) * 14 : 0, rolling ? 0 : Math.PI, rolling ? 0 : 0.0);
      if (!rolling) { gus.rotation.set(0, Math.PI * 0.75, 0); gus.position.y += Math.sin(t * 3) * 0.03; }
      gus.userData.flap(t, false);
    } else if (t >= T0(21) + 0.3) {
      const k = prog(t, T0(21) + 0.3, 0.5, ease.back), p = deckP(-(L - 3), 0.4 + 0.9 * Math.abs(Math.sin((t - T0(21)) * 4.5)) * (t > T0(21) + 0.8 ? 1 : 0));
      gus.position.copy(p); gus.position.y = p.y - 1.2 + 1.2 * k; gus.rotation.set(0, Math.PI * 0.6 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, t > T0(21) + 0.8);
    }
    const gw = hw(gus.position.clone());
    show(zzz, t, T0(17) + 0.3, T0(17) + 1.7); zzz.position.set(gw.x + 0.3, gw.y + 1.4, gw.z);
    show(notAgain, t, tGusIn - 0.3, T0(18)); notAgain.position.set(trapW.x + 2.5, trapW.y + 1.6, trapW.z + 1.5);
    show(next, t, T0(21) + 1.0, 1e9); next.position.set(gw.x + 0.4, gw.y + 1.6, gw.z);

    // S18 floating crane
    crane.visible = transport;
    if (transport) {
      crane.position.set(0, Math.sin(t * 1.2) * 0.2, cr.z + 52);
      const tip = crane.localToWorld(crane.userData.tip.clone());
      [-40, -20, 20, 40].forEach((x, n) => { setRod(hoists[n], tip, hw(archP(x))); hoists[n].visible = true; });
    } else hoists.forEach(h => (h.visible = false));
    show(lbl6mi, t, tMiles, T0(19)); lbl6mi.position.set(0, 58, cr.z - 10);
    show(lblOne, t, tMiles + 1.0, T0(19)); lblOne.position.set(0, 48, cr.z - 10);

    // S19 world first, S20 title
    show(lbl2001, t, t2001, T0(19) + 1.2); lbl2001.position.set(0, 66, -20);
    show(lblFirst, t, T0(19) + 1.3, T0(20)); lblFirst.position.set(0, 54, -20);
    show(lblTilt, t, T0(19) + 1.9, T0(20)); lblTilt.position.set(0, 45, -20);
    show(title1, t, T0(20) + 0.5, T0(21)); title1.position.set(0, 66, -10);
    show(title2, t, T0(20) + 0.9, T0(21)); title2.position.set(0, 56, -10);
    show(sub, t, T0(20) + 1.3, T0(21)); sub.position.set(0, 49, -10);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const gusCamOff = V3(5.5, 3.2, 7.5);
  const deckCam = u => [-L + 4 + 9 * Math.sqrt(u), 6.5 + 1.5 * u, 10 + 3 * u - 2 * Math.sqrt(u)];   // hoop-local: rides the tilting deck
  dir.follow(0, (t, u) => { const z = shipZ(t); return { pos: [SX + 15 - 3 * u, 5 + 5 * u, z - 22 + 34 * u], look: [SX, 11 - 2 * u, z - 4 + 4 * u] }; })
    .add({ t0: T0(1), from: { pos: [50, 8, 16], look: [6, 5, 0] }, to: { pos: [24, 16, 34], look: [-14, 5, 0] }, drift: 0.3 })
    .add({ t0: T0(2), from: { pos: [26, 9, -14], look: [8, 12, 22] }, to: { pos: [22, 12, -6], look: [8, 11, 10] }, push: 0.1, drift: 0.2 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 74, radius2: 58, height: 8, height2: 22, a0: 0.55, a1: 1.15, lookY: 13 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [RW + 30, 12, 30], look: [RW + 7, 12, 0] }, to: { pos: [RW + 24, 26, 22], look: [RW + 7, 20, 0] }, drift: 0.2 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 120, radius2: 92, height: 22, height2: 46, a0: 0.45, a1: -0.25, lookY: 22 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-L + 36, 11, 38], look: [-L + 3, PY + 3, 3] }, to: { pos: [-L + 18, 19, 22], look: [-L + 3, PY + 4, 2] }, drift: 0.4 })
    .add({ t0: T0(9), from: { pos: [42, 7, 76], look: [0, 15, 6] }, to: { pos: [34, 11, 62], look: [0, 22, 0] }, drift: 0.2 })
    .add({ t0: T0(10), from: { pos: [-30, 4, 92], look: [0, 22, 0] }, to: { pos: [22, 9, 80], look: [0, 26, 0] }, push: 0.12, drift: 0.1, fov: 44 })
    .add({ t0: T0(12), from: { pos: [L + 21, 9, 32], look: [L + 2, 7, 7] }, to: { pos: [L + 14, 14, 23], look: [L + 1, 8, 5] }, drift: 0.25 })
    .add({ t0: T0(14), from: { pos: [84, 22, 122], look: [0, 28, -90] }, to: { pos: [44, 38, 88], look: [0, 30, -120] }, drift: 0.3 })
    .follow(T0(15), (t, u) => { const look = hw(deckP(lerp(-30, -14, Math.sqrt(u)), 1)), c = hw(V3(...deckCam(u))); return { pos: [c.x, c.y, c.z], look: [look.x, look.y, look.z] }; })
    .follow(T0(17), (t, u) => { const g = hw(deckP(gusX(t), 0.6)); const cx = Math.max(gusX(t), -40) + 1.5 * u; const c = hw(deckP(cx, 0.6).add(gusCamOff.clone().multiplyScalar(1 + 0.6 * clamp((-40 - gusX(t)) / 10)))); return { pos: [c.x, c.y, c.z], look: [g.x, g.y, g.z] }; })
    .follow(T0(18), (t, u) => { const z = tCrane(t).z; return { pos: [55 - 20 * u, 22 + 8 * u, z - 105 + 10 * u], look: [0, 30, z] }; })
    .add({ t0: T0(19), orbit: { center: [0, 0, 10], radius: 108, radius2: 86, height: 18, height2: 34, a0: 0.95, a1: 0.25, lookY: 22 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [-72, 12, 88], look: [0, 30, 0] }, to: { pos: [-44, 26, 76], look: [0, 40, -6] }, ease: ease.inOut, drift: 0.25 });
  const trapP = () => hw(deckP(-(L - 3), 1));
  dir.follow(T0(21), (t, u) => { const c = trapP(); const a = -0.3 + 1.7 * u, r = lerp(9, 4.8, u); const p = hw(deckP(-(L - 3), 1).add(V3(Math.sin(a) * r, 2.2 - 0.5 * u, Math.cos(a) * r + 1))); return { pos: [p.x, p.y, p.z], look: [c.x, c.y + 0.6, c.z] }; });

  // visibility checks (hoop at the relevant tilt)
  const occ = []; hoop.traverse(x => x.isMesh && occ.push(x)); scene.updateMatrixWorld(true);
  let blocked = 0;
  for (const tt of [T0(15) + 0.5, T0(16) + 2, T0(16) + 3.5]) { hoop.rotation.x = -phi(tt); hoop.updateMatrixWorld(true); const u = (tt - T0(15)) / (T0(17) - T0(15)); if (!kit.isClear(occ, hw(V3(...deckCam(u))).toArray(), hw(deckP(-20, 1)).toArray(), 2)) blocked++; }
  for (const tt of [T0(17) + 0.5, T0(17) + 2.0, T0(17) + 3.0]) { hoop.rotation.x = -phi(tt); hoop.updateMatrixWorld(true); const g = hw(deckP(gusX(tt), 0.6)), c = hw(deckP(gusX(tt), 0.6).add(gusCamOff)); if (!kit.isClear(occ, c.toArray(), g.toArray(), 0.8)) blocked++; }
  hoop.rotation.x = 0; hoop.updateMatrixWorld(true);
  console.error(`gateshead: blocked close-shot samples = ${blocked}`);

  // punch-zooms on punchlines and numbers
  dir.punch([t126, tCrash, t25a, t18, t40, t850, T0(12), tSix, tFour, t25b, tGusIn - 0.3, tMiles, t2001, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: tCrash, type: 'thud' }, { t: tGusIn - 0.3, type: 'thud' }, { t: T0(18) + D_(18) * 0.98, type: 'thud' });
  [1.3, 2.4, t126, t25a, T0(5) + 1.6, t18, t40, t850, tSix, tFour, t25b, T0(16) + 2.6, tMiles, t2001, T0(21) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.5, type: 'ding' }, { t: T0(20) + 0.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
