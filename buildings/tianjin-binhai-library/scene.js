// Tianjin Binhai Library — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, B, EYE, eyeHalf, bookTexture, book } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const { W2, D2, H, h, NL } = B;

  // ---------------- world: new Binhai district ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [150, 70], 0xe9e4da, [0, 0.0, 60]);                    // plaza in front
  kit.plane(scene, [1600, 16], 0x5d6166, [0, 0.03, 104]);                // boulevard
  for (let x = -790; x < 800; x += 12) kit.box(scene, [5, 0.04, 0.4], 0xf4f2ec, [x, 0.04, 104]);
  kit.plane(scene, [16, 1200], 0x5d6166, [-125, 0.02, 0]);              // cross street
  kit.plane(scene, [16, 1200], 0x5d6166, [125, 0.02, 0]);
  const rT = rng(5);
  for (let i = 0; i < 34; i++) { const x = -110 + i * 6.6; kit.tree(scene, [x, 0, 93 + (i % 2) * 2], 1.2 + rT() * 0.4); }
  for (let i = 0; i < 18; i++) kit.tree(scene, [i % 2 ? 68 : -68, 0, 34 + (i >> 1) * 6], 1.1 + rT() * 0.4);
  // the other cultural-centre buildings + towers of the new district
  const cc = new THREE.Group(); scene.add(cc);
  kit.box(cc, [70, 26, 60], 0xd8d2c6, [-175, 0, 10]);
  kit.box(cc, [60, 34, 70], 0xc9ced6, [180, 0, 0]);
  kit.box(cc, [90, 22, 50], 0xe0dbd0, [0, 0, -120]);
  kit.city(scene, [-520, -520, 520, -170], { seed: 21, minH: 20, maxH: 160, cell: 30, fill: 0.7 });
  kit.city(scene, [-520, -170, -230, 90], { seed: 22, minH: 14, maxH: 110, cell: 30, fill: 0.7 });
  kit.city(scene, [240, -170, 520, 90], { seed: 23, minH: 14, maxH: 110, cell: 30, fill: 0.7 });
  kit.city(scene, [-520, 125, 520, 420], { seed: 24, minH: 10, maxH: 70, cell: 30, fill: 0.65 });
  const cranes = [kit.crane(scene, [-150, -70], 70, 50), kit.crane(scene, [150, -80], 80, 55), kit.crane(scene, [60, -160], 95, 60)];
  on(t => cranes.forEach((c, n) => (c.top.rotation.y = t * (0.25 + n * 0.08) + n * 2)));

  // traffic on the boulevard
  const cars = [];
  for (let n = 0; n < 26; n++) {
    const dirn = n % 2 ? 1 : -1;
    cars.push({ g: kit.car(scene, [0, 0, 104 + dirn * 3.5], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), v: dirn * (11 + (n % 5) * 1.6), x0: n * 61 });
  }
  on(t => cars.forEach(c => (c.g.position.x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800)));

  // ---------------- the building ----------------
  const lib = new THREE.Group(); scene.add(lib);
  // naive box: glass bands front/back/sides (front & back bands open into the eye later), roof
  const glassMat = kit.mat(0x9cc6e0, { unique: true, transparent: true, opacity: 0.75, roughness: 0.15, metalness: 0.2 });
  const facade = [];
  for (let k = 0; k < NL; k++) {
    const ym = k * h + h / 2;
    for (const zs of [1, -1]) for (const xs of [1, -1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, h - 0.18, 0.3), glassMat);
      m.position.set(0, ym, zs * D2); lib.add(m); facade.push({ m, xs, ym });
    }
  }
  const sideGlass = [1, -1].map(xs => kit.box(lib, [0.3, H, D2 * 2], 0, [xs * W2, 0, 0], { material: glassMat }));
  const frameMat = kit.mat(0xf3f1ec, { unique: true });
  const roof = kit.box(lib, [W2 * 2 + 1.4, 1.0, D2 * 2 + 1.4], 0, [0, H, 0], { material: frameMat }); roof.castShadow = false;
  const plinth = kit.box(lib, [W2 * 2 + 1, 0.4, D2 * 2 + 1], 0xdcd8d0, [0, 0, 0]);
  // naive interior: floors + rows of grey stacks
  const naive = new THREE.Group(); lib.add(naive);
  for (const fy of [H / 3, (2 * H) / 3]) kit.box(naive, [W2 * 2 - 1, 0.5, D2 * 2 - 1], 0xd6d2ca, [0, fy - 0.5, 0]);
  const stacks = [];
  for (const fy of [0.4, H / 3, (2 * H) / 3]) for (let i = -8; i <= 8; i++) stacks.push(kit.box(naive, [1.2, 2.6, 40], 0x8d939a, [i * 6, fy, -2]));

  // terraced shelves (built from the wall inward, one slice per level, both sides)
  const shelfMat = kit.mat(0xf7f5f0, { unique: true });
  const upperMat = kit.mat(0xf7f5f0, { unique: true, transparent: true });
  const bookTex = bookTexture(7); bookTex.repeat.set(14, 1);
  const printTex = bookTexture(7, { printed: true }); printTex.repeat.set(14, 1);
  const bookMat = new THREE.MeshStandardMaterial({ map: bookTex, roughness: 0.8 });
  const printMat = new THREE.MeshStandardMaterial({ map: printTex, roughness: 0.45, metalness: 0.35, transparent: true });
  const UPPER = 12;                                   // slices from here up are the unreachable top shelves
  const slices = [];
  for (let k = 0; k < NL; k++) {
    const ym = k * h + h / 2, e = eyeHalf(ym);
    for (const xs of [1, -1]) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1, h, D2 * 2 - 0.8), k >= UPPER ? upperMat : shelfMat);
      body.receiveShadow = true; body.castShadow = k < 8;
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.25, h - 0.25, D2 * 2 - 1.2), k >= UPPER ? printMat : bookMat);
      lib.add(body, riser);
      slices.push({ k, xs, e, ym, body, riser });
    }
  }
  const setSlice = (s, g) => {               // g: 0..1 growth from the wall
    const len = Math.max(0.01, (W2 - 0.5 - s.e) * g);
    s.body.scale.x = len; s.body.position.set(s.xs * (W2 - 0.5 - len / 2), s.ym, 0);
    s.riser.position.set(s.xs * (W2 - 0.5 - len - 0.1), s.ym, 0);
    s.body.visible = s.riser.visible = g > 0.01;
  };
  // facade louvres = the shelves continued outside, wrapping the building
  const louvMat = kit.mat(0xfbfaf6, { unique: true });
  const louvres = [];
  for (let k = 1; k <= NL; k++) {
    const y = k * h - 0.12, e = eyeHalf(k * h - h / 2);
    for (const zs of [1, -1]) for (const xs of [1, -1]) {
      const len = W2 + 1.6 - e;
      const m = kit.box(lib, [len, 0.24, 2.2], 0, [xs * (W2 + 1.6 - len / 2), y, zs * (D2 + 1.1)], { material: louvMat });
      m.castShadow = false; louvres.push({ m, kind: 'f', zs, k });
    }
    for (const xs of [1, -1]) { const m = kit.box(lib, [2.2, 0.24, D2 * 2 + 4.4], 0, [xs * (W2 + 1.1), y, 0], { material: louvMat }); m.castShadow = false; louvres.push({ m, kind: 's', xs, k }); }
  }
  // the Eye: glowing sphere with an auditorium inside
  const R = 11, SY = 11.2;
  const eyeMat = kit.mat(0xffffff, { unique: true, emissive: 0xfff3d6, emissiveIntensity: 0.0, roughness: 0.25, metalness: 0.15, transparent: true });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), eyeMat); sphere.castShadow = true; scene.add(sphere);
  const ribs = new THREE.Group(); sphere.add(ribs);
  for (let a = 0; a < 12; a++) { const r = new THREE.Mesh(new THREE.TorusGeometry(R + 0.05, 0.08, 6, 48), kit.mat(0xd9d4c8)); r.rotation.y = (a / 12) * Math.PI; ribs.add(r); }
  const audi = new THREE.Group(); sphere.add(audi); audi.visible = false;
  for (let row = 0; row < 6; row++) for (let s = -5 + Math.ceil(row / 2); s <= 5 - Math.ceil(row / 2); s++) {
    kit.box(audi, [1.1, 0.9, 1.0], 0xd8433a, [s * 1.4, -6 + row * 1.2, 3 - row * 1.5]);
    if ((row + s) % 3 === 0) kit.person(audi, [s * 1.4, -5.6 + row * 1.2, 3.2 - row * 1.5], 0.9);
  }
  kit.box(audi, [12, 0.4, 4], 0x7a5a3e, [0, -8, -6]);
  const glow = new THREE.PointLight(0xfff0d0, 0, 90, 1.4); glow.position.set(0, SY, 0); scene.add(glow);

  // atrium floor + people
  const atriumFloor = kit.box(lib, [EYE.A * 2, 0.12, D2 * 2 - 1], 0xefe9de, [0, 0.4, 0]); atriumFloor.castShadow = false;
  const terrK = []; for (let k = 0; k < NL; k++) if ((k + 1) * h < EYE.yc + 0.5) terrK.push(k);  // exposed terrace tops
  const topY = k => (k + 1) * h, terrX = (k, f) => lerp(eyeHalf(k * h + h / 2), eyeHalf((k + 1) * h + h / 2), f);
  const sitters = [], rs = rng(31);
  for (let n = 0; n < 46; n++) {
    const k = terrK[Math.floor(rs() * terrK.length)], xs = rs() < 0.5 ? 1 : -1;
    const p = kit.person(lib, [xs * terrX(k, 0.55), topY(k) + 0.4 - 0.5, -24 + rs() * 46], 0.95);
    p.scale.y = 0.62; p.visible = false; sitters.push(p);           // sitting = squashed mannequin
  }
  const climbers = [];
  for (let n = 0; n < 12; n++) climbers.push({ p: kit.person(lib, [0, 0, 0], 1), xs: n % 2 ? 1 : -1, z: 16 - n * 3.1, ph: n * 0.37 });
  climbers.forEach(c => (c.p.visible = false));

  // ---------------- props ----------------
  // hook: books rain onto the empty plot
  const bookCols = [0xc0392b, 0x2e6da4, 0xe1a730, 0x3b8c5a, 0x7d4fa0, 0xe46a3b, 0x1f3b57];
  const books = [], rb = rng(9);
  for (let n = 0; n < 90; n++) {
    const g = book(kit, scene, bookCols[n % bookCols.length], 2.2);
    const a = rb() * Math.PI * 2, r = Math.sqrt(rb()) * 9;
    books.push({ g, x: Math.cos(a) * r, z: 22 + Math.sin(a) * r * 0.8, y: Math.max(0, 3.2 - r * 0.33) + rb() * 0.8, t: n * 0.045, ry: rb() * 6, rx: (rb() - 0.5) * 0.5 });
  }
  const lbl3 = kit.label(scene, '3 YEARS', [0, 12, 22], 4.4); lbl3.visible = false;
  const lblBooks = kit.label(scene, '1.2 MILLION BOOKS', [-14, 13, 4], 3); lblBooks.visible = false;
  const lblAudi = kit.label(scene, 'AUDITORIUM', [0, SY + R + 3.4, 6], 4); lblAudi.visible = false;
  const lblLevels = kit.label(scene, '5 LEVELS', [0, SY + R + 4.5, 4], 3.5); lblLevels.visible = false;
  const lblStep = kit.label(scene, 'SHELF = STEP = SEAT', [-36, 14.5, 12], 2.4); lblStep.visible = false;
  const lblShade = kit.label(scene, 'SUNSHADES', [0, H + 7, D2 + 2], 7); lblShade.visible = false;
  const lblRooms = kit.label(scene, 'ACCESS ROOMS', [-31, 25, -10], 2.6); lblRooms.visible = false;
  const lblCut = kit.label(scene, 'CUT', [-31, 19.5, -10], 3, { color: '#ff4a2e', stroke: '#ffffff' }); lblCut.visible = false;
  const lblPrint = kit.label(scene, 'PRINTED PANELS', [-(eyeHalf(UPPER * h + h / 2) - 3), UPPER * h + 3.2, 12], 1.0); lblPrint.visible = false;
  const lbl10k = kit.label(scene, '10,000 / DAY', [0, H + 9, D2 + 6], 9); lbl10k.visible = false;
  const title = kit.label(scene, 'BINHAI LIBRARY', [0, H + 24, 0], 12); title.visible = false;
  const sub = kit.label(scene, 'Tianjin · MVRDV · 2017', [0, H + 6, 0], 6); sub.visible = false;

  const onlook = kit.crowd(scene, 40, [-30, -20, 30, 24], 0.4, 17).filter(p => Math.hypot(p.position.x, p.position.z) > R + 2);
  onlook.forEach(p => (p.visible = false));
  on(t => onlook.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(8) + 1; p.position.y = 0.4 + Math.abs(Math.sin(t * 7 + n)) * 0.15; }));
  // passers-by ignoring the warehouse, one bubble
  const walkers = [];
  for (let n = 0; n < 30; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: 36 + (n % 6) * 3.2, v: (n % 2 ? 1 : -1) * (1.3 + (n % 4) * 0.25), x0: n * 17 });
  const critic = kit.person(scene, [-8, 0, 41], 1.1); const meh = kit.bubble(scene, 'Meh.', [-8.2, 2.4, 41], 1.6); meh.visible = false;
  // rooms behind the upper shelves (cut by the schedule)
  const rooms = [];
  for (const xs of [1, -1]) for (let n = 0; n < 4; n++) rooms.push(kit.box(lib, [5, 3.4, 10], 0xf0a23c, [xs * (eyeHalf(H - 3) + 3.5), H - 4.6, -18 + n * 12], { unique: true }));
  rooms.forEach(r => (r.visible = false));
  // the flap: one printed panel tilts out to show it is flat
  const flapPivot = new THREE.Group(); lib.add(flapPivot);
  const flapK = UPPER, flapE = eyeHalf(flapK * h + h / 2);
  flapPivot.position.set(-(flapE - 0.35), flapK * h + 0.12, 12);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.06, h - 0.3, 6), new THREE.MeshStandardMaterial({ map: (() => { const t = bookTexture(7, { printed: true }); t.repeat.set(1.5, 1); return t; })(), roughness: 0.4, metalness: 0.4 }));
  flap.position.set(0, (h - 0.3) / 2, 0); flapPivot.add(flap); flapPivot.visible = false;
  // glare rays (S13)
  const rayMat = kit.mat(0xffd34d, { unique: true, transparent: true, opacity: 0.55, emissive: 0xffc030, emissiveIntensity: 0.8 });
  const rays = [];
  for (let n = 0; n < 7; n++) { const x = -45 + n * 15; rays.push({ m: kit.rod(scene, [x + 40, 70, D2 + 60], [x, 8 + (n % 3) * 7, D2 + 0.5], 0.5, 0, { material: rayMat }) }); }
  rays.forEach(r => (r.m.visible = false));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), kit.mat(0xffe27a, { emissive: 0xffc94a, emissiveIntensity: 1.2 })); sunBall.position.set(20, 75, D2 + 75); scene.add(sunBall); sunBall.visible = false;
  // crowd streaming in (finale)
  const visitors = [];
  for (let n = 0; n < 120; n++) visitors.push({ p: kit.person(scene, [0, 0, 0]), x: -40 + ((n * 37) % 80), ph: (n * 0.137) % 1 });
  visitors.forEach(v => (v.p.visible = false));

  // Gus + bubble
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const gusBubble = kit.bubble(scene, "It's... flat?", [0, 0, 0], 2.2); gusBubble.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 3); nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.6));
    glassMat.opacity = t < T0(8) ? 0.75 : 0.75 - 0.45 * prog(t, T0(8), 1.5);
    const built = t >= T0(1);
    lib.visible = built;
    // S1: box rises
    const rise = prog(t, T0(1) + 0.1, 1.3, ease.out);
    lib.scale.y = Math.max(0.01, rise);
    // S4-S5: eye opens through the glass
    const open = prog(t, T0(5) + 0.3, 1.8, ease.inOut);
    facade.forEach(f => { const e = eyeHalf(f.ym) * open, len = Math.max(0.01, W2 - e); f.m.scale.x = len; f.m.position.x = f.xs * (W2 - len / 2); });
    // naive interior fades out in S4
    const gone = prog(t, T0(4), 0.7);
    naive.visible = gone < 0.99; naive.children.forEach(m => { m.scale.y = Math.max(0.01, 1 - gone); });
    stacks.forEach((m, n) => (m.position.y = (m.userData.y0 ?? (m.userData.y0 = m.position.y)) + Math.sin(t * 2 + n) * 0.0));
    // S8: shelves rise in waves from the wall
    slices.forEach(s => setSlice(s, prog(t, T0(8) + 0.15 + s.k * 0.13, 0.7, ease.out)));
    // S14 x-ray of the top shelves, S15 printed
    const xr = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.4) : 0;
    upperMat.opacity = 1 - 0.75 * xr; upperMat.depthWrite = xr < 0.5; printMat.opacity = 1 - 0.7 * xr;
    rooms.forEach((r, n) => { const k0 = T0(14) + 0.3 + n * 0.05, k1 = T0(14) + 2.4 + n * 0.08; r.visible = t >= k0 && t < k1 + 0.4; if (r.visible) kit.popScale(r, prog(t, k0, 0.4, ease.back) * (1 - prog(t, k1, 0.4, ease.in))); });
    showLbl(lblRooms, t, T0(14) + 0.5, T0(15));
    showLbl(lblCut, t, T0(14) + 2.4, T0(15));
    flapPivot.visible = t >= T0(15) - 0.01 && t < T0(17);
    flapPivot.rotation.z = -1.05 * prog(t, T0(15) + 0.6, 0.8, ease.back) * (1 - prog(t, T0(16) + 0.2, 0.5));
    showLbl(lblPrint, t, T0(15) + 0.9, T0(16));
    // S12-S13 louvres grow out of the facade, glare blocked
    const lv = prog(t, T0(13) + 0.2, 2.4, ease.out);
    louvres.forEach(L => { const g = clamp(lv * 1.6 - (L.k / NL) * 0.6); L.m.visible = g > 0.01; if (L.kind === 'f') L.m.scale.z = Math.max(0.01, g); else L.m.scale.x = Math.max(0.01, g); });
    const rayOn = t >= T0(13) && t < T0(14);
    sunBall.visible = rayOn;
    rays.forEach((r, n) => { r.m.visible = rayOn; if (rayOn) kit.growRod(r.m, clamp(prog(t, T0(13), 0.5) - 0.55 * prog(t, T0(13) + 1.6 + n * 0.12, 0.6))); });
    rayMat.opacity = 0.55 * (1 - 0.5 * prog(t, T0(13) + 2.2, 0.8));
    showLbl(lblShade, t, T0(13) + 1.2, T0(14));

    // sphere: drops in (S6), glows, x-ray auditorium
    const drop = prog(t, T0(6) + 0.1, 1.5, ease.out);
    sphere.visible = t >= T0(6);
    sphere.position.set(0, lerp(SY + 60, SY, drop), lerp(85, 0, drop));
    sphere.rotation.y = t * 0.3;
    const ax = t >= T0(6) + 1.9 && t < T0(7) ? prog(t, T0(6) + 1.9, 0.4) : 0;
    eyeMat.opacity = 1 - 0.72 * ax; eyeMat.depthWrite = ax < 0.5; audi.visible = ax > 0.2; ribs.visible = ax < 0.5;
    eyeMat.emissiveIntensity = t >= T0(6) ? 0.35 + 0.15 * Math.sin(t * 3) + 0.3 * prog(t, T0(18), 1.5) : 0;
    glow.intensity = t >= T0(6) ? 900 * drop : 0;
    showLbl(lblAudi, t, T0(6) + 2.0, T0(7));

    // books: hook pile (S0), atrium pile (S7), sucked into shelves (S8)
    books.forEach((b, n) => {
      let on = false, x, y, z;
      if (t < T0(1)) { on = true; const k = prog(t, 0.15 + b.t, 0.55, ease.in); x = b.x; z = b.z; y = lerp(b.y + 38, b.y, k); on = t > 0.15 + b.t - 0.6; }
      else if (t >= T0(7) && t < T0(8) + 1.6) {
        on = true; const k = prog(t, T0(7) + 0.1 + n * 0.022, 0.45, ease.in), out = prog(t, T0(8) + 0.1 + (n % 10) * 0.06, 0.6, ease.inOut);
        const ax = (b.x >= 0 ? 1 : -1) * (R + 3 + Math.abs(b.x) * 1.6), az = (b.z - 22) * 2.2;
        x = lerp(ax, (b.x >= 0 ? 1 : -1) * 40, out); z = az; y = lerp(b.y + 30, b.y * 0.7, k) + out * 6;
        if (out > 0.98) on = false;
      }
      b.g.visible = on;
      if (on) { b.g.position.set(x, y, z); b.g.rotation.set(b.rx, b.ry + (y > b.y + 1 ? t * 3 : 0), 0); }
    });
    showLbl(lbl3, t, 1.2, T0(1));
    showLbl(lblBooks, t, at(/^1$|million/i, T0(7), T0(7) + 1.0), T0(8));
    showLbl(lblLevels, t, at(/^five/i, T0(8), T0(8) + 3.5), T0(9));

    // passers-by (S0-S5) + meh bubble
    walkers.forEach((w, n) => { const x = -70 + (((w.x0 + w.v * t) % 140) + 140) % 140; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; w.p.visible = t < T0(17); });
    critic.visible = t < T0(5); critic.rotation.y = t > T0(3) + 0.4 ? Math.PI * prog(t, T0(3) + 0.4, 0.6) : 0;
    showLbl(meh, t, T0(3) + 0.5, T0(4));

    // terraces: climbers (S10-S11), sitters (S11+)
    sitters.forEach((p, n) => (p.visible = t >= T0(11) + 0.3 + (n % 12) * 0.12 && t < T0(17) + 99));
    climbers.forEach((c, n) => {
      c.p.visible = t >= T0(10) && t < T0(13);
      if (!c.p.visible) return;
      const u = clamp((t - T0(10) + c.ph) * 1.6), steps = terrK.length, fs = u * steps, k = Math.min(steps - 1, Math.floor(fs)), f = fs - k;
      const x = terrX(terrK[k], 0.35 + 0.3 * f), y = topY(terrK[k]) + Math.sin(f * Math.PI) * 0.25;
      c.p.position.set(c.xs * x, y, c.z); c.p.rotation.z = 0;
    });
    showLbl(lblStep, t, T0(11) + 0.6, T0(12));

    // finale: visitors stream in through the eye
    const vOn = t >= T0(17) - 0.01 && t < T0(18);
    visitors.forEach((v, n) => { v.p.visible = vOn; if (!vOn) return; const u = (v.ph + (t - T0(17)) * 0.09) % 1; v.p.position.set(v.x * (1 - 0.3 * u), 0.4, lerp(100, -10, u)); v.p.rotation.y = Math.PI; v.p.position.y = 0.4 + Math.abs(Math.sin(t * 9 + n)) * 0.1; });
    showLbl(lbl10k, t, at(/10|thousand/i, T0(17), T0(17) + 1.5), T0(18));

    // titles
    showLbl(title, t, T0(18) + 0.5, T0(19));
    showLbl(sub, t, T0(18) + 1.1, T0(19));
  });

  // Gus: hover-pecks a printed panel (S16), lands on the roof edge (S19)
  const GP = new THREE.Vector3(-(eyeHalf(UPPER * h + h / 2) - 2.6), UPPER * h + 0.35, 4);
  const GR = new THREE.Vector3(-20, H + 0.5, D2 + 2.4);
  on(t => {
    let onG = false;
    if (t >= T0(16) && t < T0(17)) {
      onG = true; const k = prog(t, T0(16), 1.3, ease.out);
      gus.position.set(GP.x + lerp(14, 0, k), GP.y + lerp(9, 0, k) + Math.sin(t * 6) * 0.15, GP.z + lerp(14, 0, k));
      gus.rotation.set(0, Math.PI, k > 0.98 ? Math.max(0, Math.sin((t - T0(16)) * 9)) * -0.35 : 0);
      gus.userData.flap(t, true);
    } else if (t >= T0(19) - 0.01) {
      onG = true; const k = prog(t, T0(19), 1.2, ease.out);
      gus.position.set(GR.x + lerp(18, 0, k), GR.y + lerp(10, 0, k), GR.z + lerp(12, 0, k));
      gus.rotation.set(0, -Math.PI / 2 + 0.5 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = onG;
    gusBubble.position.set(GP.x + 0.6, GP.y + 2.0, GP.z); showLbl(gusBubble, t, T0(16) + 1.7, T0(17));
    nextB.position.set(GR.x + 1, GR.y + 2.6, GR.z); showLbl(nextB, t, T0(19) + 1.0, 1e9);
  });

  // labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tl = terrX(terrK[3], 0.5);
  dir
    // S0 hook: low and fast past the boulevard traffic, into the falling books
    .add({ t0: 0, from: { pos: [-70, 4, 112], look: [-30, 3, 60] }, to: { pos: [12, 7, 44], look: [0, 4, 22] }, ease: ease.linear, push: 0, drift: 0.25 })
    // S1 box rises
    .add({ t0: T0(1), from: { pos: [120, 16, 120], look: [0, 12, 0] }, to: { pos: [62, 30, 96], look: [0, 14, 0] } })
    // S2-S3 dull facade, passers-by
    .add({ t0: T0(2), from: { pos: [22, 9, 72], look: [4, 8, 30] }, to: { pos: [-2, 3.2, 50], look: [-8, 2.6, 40] }, push: 0.05, drift: 0.2 })
    // S4-S5 the eye opens (front)
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 66, radius2: 100, height: 3, height2: 24, a0: -0.85, a1: 0.45, lookY: 14 }, push: 0 })
    // S6 sphere drops in, x-ray auditorium
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 44, radius2: 27, height: 4, height2: 15, a0: 1.0, a1: -0.55, lookY: SY }, push: 0 })
    // S7 books rain into the atrium
    .add({ t0: T0(7), from: { pos: [-30, 6, 24], look: [-18, 4, 0] }, to: { pos: [-12, 13, 30], look: [-6, 8, 0] }, drift: 0.25 })
    // S8 shelves rise in waves
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 62, radius2: 40, height: 18, height2: 12, a0: 0.55, a1: -0.4, lookY: 12 }, push: 0 })
    // S9-S10 close on terraces = stairs
    .add({ t0: T0(9), from: { pos: [-tl + 16, 4, 44], look: [-tl - 1, 7, 24] }, to: { pos: [-tl + 9, 7, 38], look: [-tl - 2, 9, 20] }, push: 0.05 })
    // S11 people climbing and sitting
    .add({ t0: T0(11), from: { pos: [tl - 16, 4, 24], look: [tl, 7, 8] }, to: { pos: [tl - 12, 10, 4], look: [tl + 2, 8, -6] }, drift: 0.2 })
    // S12-S13 fly out through the eye, louvres wrap the facade
    .add({ t0: T0(12), from: { pos: [8, 20, 36], look: [0, SY, -4] }, to: { pos: [-55, 24, 118], look: [0, 16, 10] }, ease: ease.inOut, push: 0, drift: 0.1 })
    // S14 top shelves x-ray, rooms cut
    .add({ t0: T0(14), from: { pos: [-8, 19, 40], look: [-(eyeHalf(26) - 1), 26, 14] }, to: { pos: [-14, 22, -6], look: [-(eyeHalf(27) - 1), 27, -24] }, ease: ease.linear, push: 0, drift: 0.05 })
    // S15 close on printed panels
    .add({ t0: T0(15), from: { pos: [GP.x + 13, GP.y + 2, 22], look: [GP.x - 2, GP.y + 1, 11] }, to: { pos: [GP.x + 7, GP.y + 1, 17], look: [GP.x - 2.4, GP.y + 1, 12] }, push: 0.05 })
    // S16 Gus
    .add({ t0: T0(16), from: { pos: [GP.x + 12, GP.y + 3, GP.z + 12], look: [GP.x, GP.y + 1, GP.z] }, to: { pos: [GP.x + 5, GP.y + 1.5, GP.z + 5], look: [GP.x, GP.y + 1, GP.z] }, push: 0, drift: 0.3 })
    // S17 visitors stream in
    .add({ t0: T0(17), from: { pos: [50, 40, 150], look: [0, 10, 40] }, to: { pos: [14, 9, 62], look: [0, 8, 14] }, drift: 0.2 })
    // S18 golden hero
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 30, height2: 46, a0: -0.75, a1: 0.35, lookY: 22 }, push: 0 })
    // S19 Gus on the roof edge
    .add({ t0: T0(19), from: { pos: [GR.x + 16, GR.y + 6, GR.z + 16], look: [GR.x, GR.y + 1, GR.z] }, to: { pos: [GR.x + 5, GR.y + 2.5, GR.z + 7], look: [GR.x, GR.y + 1, GR.z] }, push: 0, drift: 0.4 });

  // punch-zooms on punchlines and numbers
  dir.punch([at(/^three/i, 0), T0(2), T0(4), at(/^1$|million/i, T0(7)), at(/^five/i, T0(8)), T0(10), T0(12), at(/flat/i, T0(16)), at(/^10|thousand/i, T0(17)), T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // isClear check on shot targets (logs any blocked shot)
  slices.forEach(sl => setSlice(sl, 1)); sphere.position.set(0, SY, 0);
  facade.forEach(f => { const e = eyeHalf(f.ym), len = W2 - e; f.m.scale.x = len; f.m.position.x = f.xs * (W2 - len / 2); });
  naive.visible = false;
  const occ = [sphere]; lib.traverse(o => o.isMesh && o.visible && !naive.children.includes(o) && occ.push(o));
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, n) => {
    if (!s.from) return;
    for (const which of ['from', 'to']) if (!kit.isClear(occ, s[which].pos, s[which].look, 1.0)) console.error(`binhai: shot ${n} ${which} may be blocked (full-building check)`);
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.2, T0(3) + 0.6, T0(6) + 2.0, at(/^1$|million/i, T0(7), T0(7) + 1), T0(11) + 0.6, T0(13) + 1.2, T0(14) + 0.5, T0(15) + 0.9, T0(16) + 1.7, T0(18) + 0.5, T0(19) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: T0(6) + 1.5, type: 'thud' }, { t: T0(14) + 2.4, type: 'ding' }, { t: T0(17) + 1.5, type: 'ding' });

  console.error(`binhai: ${slices.length} shelf slices, ${louvres.length} louvres`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
