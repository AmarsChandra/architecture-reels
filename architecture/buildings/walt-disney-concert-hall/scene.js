// Walt Disney Concert Hall — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, instBoxes, sailFn, surfaceGeo, seamTexture, palm, jet, vaseGeo, delftTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W_ = words || [];
  const at = (re, after = 0, fb = null) => (W_.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b, dur) => { vis(o, t, a, b); if (o.visible) pop(o, t, a, dur); };
  const inI = (t, ...ivs) => ivs.some(([a, b]) => t >= a && t < b);

  // word times
  const tFifty = at(/50/, 0, 1.4), tSeats = at(/265/, T0(4), T0(4) + 2), tTenth = at(/tenth/, T0(7), T0(7) + 0.8);
  const t138 = at(/138/, T0(13), T0(13) + 3), tPipes = at(/000/, T0(17), T0(17) + 1), tChord = at(/cord|chord/, T0(18), T0(18) + 2.8);
  const t200 = at(/^200/, T0(19), T0(19) + 1.7);

  // ---------------- world: downtown LA, Grand Avenue ----------------
  kit.plane(scene, [3000, 3000], 0xd9d4cb, [0, -0.05, 0]);
  kit.plane(scene, [178, 150], P.ground, [0, 0.0, 0]);                              // the site
  const road = 0x6f747a;
  kit.box(scene, [1400, 0.12, 14], road, [0, -0.04, 87]);                            // Grand Ave (front)
  kit.box(scene, [1400, 0.12, 14], road, [0, -0.04, -87]);                           // Hope St (back)
  kit.box(scene, [14, 0.13, 1400], road, [102, -0.04, 0]);
  kit.box(scene, [14, 0.13, 1400], road, [-102, -0.04, 0]);
  for (let x = -400; x < 400; x += 12) kit.box(scene, [5, 0.14, 0.35], 0xf2efe6, [x, -0.03, 87]);
  kit.city(scene, [-450, -460, 450, -112], { seed: 21, minH: 20, maxH: 120, cell: 28, fill: 0.75 });
  kit.city(scene, [-450, 150, 450, 460], { seed: 5, minH: 20, maxH: 110, cell: 28, fill: 0.75 });
  kit.city(scene, [118, -110, 450, 40], { seed: 8, minH: 18, maxH: 90, cell: 28, fill: 0.8 });
  kit.city(scene, [175, 40, 450, 150], { seed: 9, minH: 18, maxH: 90, cell: 28, fill: 0.8 });
  kit.city(scene, [-450, -110, -118, 150], { seed: 12, minH: 18, maxH: 100, cell: 28, fill: 0.8 });
  for (const [x, w, h] of [[-80, 24, 40], [-40, 22, 28], [0, 26, 52], [24, 14, 22]]) kit.box(scene, [w, h, 22], P.buildingAlt, [x, 0, 124]);
  // the condo tower across Grand Ave (the glare victims)
  const condo = new THREE.Group(); condo.position.set(62, 0, 124); scene.add(condo);
  kit.box(condo, [28, 64, 22], 0xcbc1b3, [0, 0, 0]);
  const condoWins = [];
  for (let f = 0; f < 15; f++) for (let c = 0; c < 6; c++) {
    const m = kit.box(condo, [3.2, 2.2, 0.3], 0x7a98b0, [-10.5 + c * 4.2, 3 + f * 4, -11.1], { unique: true, emissive: 0xffa040, emissiveIntensity: 0, roughness: 0.4 });
    m.castShadow = false; condoWins.push(m);
  }
  for (let f = 1; f < 15; f += 2) kit.box(condo, [28.6, 0.4, 1.6], 0xf1ebe0, [0, f * 4 + 1.6, -11.6]);
  // palms + streetlights
  for (let x = -94; x <= 94; x += 21) palm(kit, scene, [x, 0, 76], 13 + ((x * 7) % 5), x);
  for (let x = -60; x <= 140; x += 24) palm(kit, scene, [x, 0, 99], 12 + ((x * 3) % 4), x * 0.3);
  // traffic
  const cars = [];
  for (let n = 0; n < 26; n++) cars.push({ c: kit.car(scene, [0, 0, n % 2 ? 90 : 84], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0), x0: n * 37, v: n % 2 ? -13 : 12 });
  for (let n = 0; n < 8; n++) cars.push({ c: kit.car(scene, [n % 2 ? 99 : 105, 0, 0], P.cars[(n + 3) % 7], n % 2 ? Math.PI / 2 : -Math.PI / 2), z0: n * 80, v: n % 2 ? -11 : 11 });
  on(t => cars.forEach(c => {
    if (c.x0 != null) c.c.position.x = -350 + (((c.x0 + c.v * t) % 700) + 700) % 700;
    else c.c.position.z = -350 + (((c.z0 + c.v * t) % 700) + 700) % 700;
  }));
  // pedestrians on the Grand Ave sidewalk
  const peds = kit.crowd(scene, 46, [-120, 71, 120, 79], 0, 4);
  peds.forEach((p, n) => { p.userData.x0 = p.position.x; p.userData.v = (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.25); });
  on(t => peds.forEach((p, n) => { p.position.x = -120 + (((p.userData.x0 + 120 + p.userData.v * t) % 240) + 240) % 240; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));

  // plaza crowd in front of the hall (exterior shots)
  const plaza = kit.crowd(scene, 60, [-70, 52, 50, 68], 0, 23);
  plaza.forEach((p, n) => { p.userData.x0 = p.position.x; p.userData.v = (n % 2 ? 1 : -1) * (1.0 + (n % 4) * 0.3); });
  on(t => { const ok = inI(t, [T0(8), T0(16)], [T0(19), 1e9]); plaza.forEach((p, n) => { p.visible = ok; p.position.x = -70 + (((p.userData.x0 + 70 + p.userData.v * t) % 130) + 130) % 130; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }); });
  // ---------------- S0: cash raining onto the empty lot ----------------
  const cash = [], CZ = 46;
  for (let i = 0; i < 60; i++) {
    const L = Math.floor(i / 12), r = i % 12;
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3.2, 0.9, 1.5], 0x6dbb63, [0, 0, 0]); kit.box(g, [0.7, 0.94, 1.54], 0xf4efe0, [0, -0.02, 0]);
    g.userData.fin = V3(((r % 4) - 1.5) * 3.4, L * 0.9, (Math.floor(r / 4) - 1) * 1.7 + CZ);
    g.userData.t = 0.15 + i * 0.055; g.userData.spin = (i * 1.7) % 3 - 1.5; cash.push(g);
  }
  const lbl50 = kit.label(scene, '$50 MILLION', [0, 10.5, CZ], 3.6); lbl50.visible = false;

  // ---------------- the shoebox (naive version) ----------------
  const shoe = new THREE.Group(); scene.add(shoe);
  const shoeMat = kit.mat(0xe6dcc8, { unique: true, transparent: true }); shoeMat.side = THREE.DoubleSide;
  const shoeBox = kit.box(shoe, [70, 22, 30], 0, [0, 0, 0], { material: shoeMat }); shoeBox.castShadow = false;
  const shoeIn = new THREE.Group(); shoe.add(shoeIn);
  kit.box(shoeIn, [69.6, 0.2, 29.6], 0x9b6b45, [0, 0, 0]);
  kit.box(shoeIn, [10, 1.4, 28], 0xb98a5a, [-29.5, 0, 0]);
  const seatCols = [0xd2453a, 0xe07a3a, 0xc23a5a, 0xe8a23a];
  const shoeSeats = [];
  for (let x = -22; x <= 32; x += 1.6) for (let z = -12; z <= 12; z += 0.9) if (Math.abs(z) > 1.2) shoeSeats.push({ p: [x, 0.2, z], s: [0.7, 0.8, 0.75], c: seatCols[(Math.round(x * 3 + z * 7) % 4 + 4) % 4] });
  instBoxes(shoeIn, kit.mat(0xffffff), shoeSeats, false);
  const shoeOrch = []; for (let n = 0; n < 16; n++) shoeOrch.push(kit.person(shoeIn, [-32 + (n % 4) * 1.8, 1.4, -9 + Math.floor(n / 4) * 5 + (n % 2)], 0.9));
  const rA = rng(31); for (let n = 0; n < 60; n++) kit.person(shoeIn, [-20 + rA() * 50, 0.2, (rA() < 0.5 ? -1 : 1) * (1.8 + rA() * 10)], 0.75);
  const backGuy = kit.person(shoeIn, [21, 0.2, -1.6], 0.8);
  const huh = kit.bubble(scene, 'Huh?', [21, 2.0, -1.6], 1.0); huh.visible = false;
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, opacity: 0.8, depthWrite: false });
  const shoeRings = [];
  for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 48), ringMat.clone()); m.rotation.y = Math.PI / 2; shoe.add(m); shoeRings.push(m); }

  // ---------------- the vineyard interior (built twice: real + 1:10 model) ----------------
  const NK = 6, Ak = k => 13 + 5.2 * k, Bk = k => 11 + 4.2 * k, Yk = k => 1.4 + 1.35 * k, BAND = 4.6;
  const WALL_A = 47, WALL_B = 40, WALL_H = 32, PILLOW_Y = 28;
  const ell = (A, B, th) => V3(A * Math.cos(th), 0, B * Math.sin(th));
  const woodMat = kit.mat(0xc99464), firMat = kit.mat(0xd8a874);
  function buildInterior(parent, { people = true, wallH = WALL_H, pillows = true } = {}) {
    const H = { terr: [], pillows: [], orch: [], seatTops: [] };
    const stg = kit.box(parent, [1, 1.2, 1], 0xb98a5a, [0, 0, 0]);
    stg.geometry = new THREE.CylinderGeometry(9, 9, 1.2, 40); stg.position.y = 0.6; H.stage = stg;
    const NS = 7;
    for (let k = 0; k < NK; k++) for (let s = 0; s < NS; s++) {
      const g = new THREE.Group(); parent.add(g);
      const a0 = s / NS * Math.PI * 2 + k * 0.23 + 0.06, a1 = (s + 1) / NS * Math.PI * 2 + k * 0.23 - 0.06;
      const slabs = [], seats = [];
      const steps = Math.max(4, Math.round((a1 - a0) * (Ak(k) + Bk(k)) / 2 / 2.2));
      for (let i = 0; i < steps; i++) {
        const th = lerp(a0, a1, (i + 0.5) / steps), tx = -Ak(k) * Math.sin(th), tz = Bk(k) * Math.cos(th), rot = Math.atan2(-tz, tx);
        const len = Math.hypot(tx, tz) * (a1 - a0) / steps * 1.12;
        const c = ell(Ak(k) + BAND / 2, Bk(k) + BAND / 2, th);
        slabs.push({ p: [c.x, 0, c.z], s: [len, Yk(k), BAND], r: rot, c: k % 2 ? 0xc08e5e : 0xb5835a });
      }
      for (const off of [1.3, 3.2]) {
        const A = Ak(k) + off, B = Bk(k) + off, n = Math.max(3, Math.round((a1 - a0) * (A + B) / 2 / 0.85));
        for (let i = 0; i < n; i++) {
          const th = lerp(a0 + 0.02, a1 - 0.02, (i + 0.5) / n), tx = -A * Math.sin(th), tz = B * Math.cos(th);
          const c = ell(A, B, th);
          seats.push({ p: [c.x, Yk(k), c.z], s: [0.66, 0.75, 0.62], r: Math.atan2(-tz, tx), c: seatCols[(i + k + s) % 4] });
          if (i % 9 === 4) H.seatTops.push(V3(c.x, Yk(k) + 0.8, c.z).add(parent.position));
        }
      }
      instBoxes(g, woodMat, slabs, true); instBoxes(g, kit.mat(0xffffff), seats, false);
      H.terr.push({ g, k, s });
    }
    if (people) for (let n = 0; n < 26; n++) {
      const ring = n < 10 ? 3.5 : n < 20 ? 5.8 : 7.6, th = (n / (n < 10 ? 10 : n < 20 ? 10 : 6)) * Math.PI * 1.3 + 2.4;
      H.orch.push(kit.person(parent, [Math.cos(th) * ring, 1.2, Math.sin(th) * ring], 0.85));
    }
    // fir walls (open ellipse)
    const wg = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true); wg.translate(0, 0.5, 0);
    const wm = kit.mat(0xd5a26c, { unique: true }); wm.side = THREE.DoubleSide;
    const wall = new THREE.Mesh(wg, wm); wall.scale.set(WALL_A, wallH, WALL_B); wall.receiveShadow = true; parent.add(wall); H.wall = wall;
    if (pillows) {
      const pg = new THREE.SphereGeometry(1, 20, 10);
      for (const [x, z, sx, sz] of [[-24, -12, 11, 8], [-24, 11, 10, 8], [-6, -20, 11, 8], [-5, 0, 12, 9], [-6, 19, 11, 8], [13, -12, 11, 9], [13, 12, 11, 9], [30, 0, 9, 10], [26, -22, 8, 6], [26, 22, 8, 6]]) {
        const m = new THREE.Mesh(pg, firMat); m.scale.set(sx, 2.3, sz); m.rotation.y = (x * 0.13 + z * 0.07) % 0.6; m.position.set(x, PILLOW_Y, z);
        m.castShadow = false; m.receiveShadow = true; m.userData.y0 = PILLOW_Y; parent.add(m); H.pillows.push(m);
      }
    }
    return H;
  }
  const hall = new THREE.Group(); scene.add(hall);
  const IN = buildInterior(hall);
  const lblSeats = kit.label(scene, '2,265 SEATS', [0, 13, 0], 4.2); lblSeats.visible = false;

  // sound rays (stage -> pillow -> seat)
  const rays = [], rR = rng(77);
  const rayMat = kit.mat(0xffd54a, { emissive: 0xffc030, emissiveIntensity: 1.4 });
  for (let n = 0; n < 40; n++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), rayMat); scene.add(m);
    const pl = IN.pillows[n % IN.pillows.length];
    const a = V3((rR() - 0.5) * 8, 3, (rR() - 0.5) * 8), b = pl.position.clone().add(V3((rR() - 0.5) * 6, -2.2, (rR() - 0.5) * 5));
    const c = IN.seatTops[Math.floor(rR() * IN.seatTops.length)];
    rays.push({ m, a, b, c, ph: rR() });
  }

  // organ: wooden "French fries" + metal pipes behind
  const organ = new THREE.Group(); organ.position.set(-44.5, 0, 0); hall.add(organ);
  kit.box(organ, [3.5, 8, 22], 0xb07a4c, [0, 0, 0]);
  for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6 + (n % 5) * 1.3, 8), kit.mat(0xc9ced4, { metalness: 0.4, roughness: 0.35 })); m.position.set(-1.6, 8 + (3 + (n % 5) * 0.65), -10 + n * 0.95); organ.add(m); }
  const fries = [], rF = rng(6);
  for (let n = 0; n < 34; n++) {
    const z = -10 + n * (20 / 33), h = 9 + 7 * Math.pow(Math.sin(Math.PI * n / 33), 1.5) + rF() * 2.5;
    const piv = new THREE.Group(); piv.position.set(0.8 + rF() * 1.2, 8, z); organ.add(piv);
    const b = kit.box(piv, [1.1, h, 1.1], n % 3 ? 0xd9a96e : 0xc8955c, [0, 0, 0]);
    piv.rotation.z = -(0.12 + rF() * 0.38); piv.rotation.x = (z / 10) * 0.42 + (rF() - 0.5) * 0.25;
    piv.userData.h = h; fries.push(piv);
  }
  const lblPipes = kit.label(scene, '6,000+ PIPES', [-36, 19, 0], 2.8); lblPipes.visible = false;
  // perch for Gus: the tallest middle fry
  const perchFry = fries[17]; hall.updateMatrixWorld(true);
  const perch = V3(0, perchFry.userData.h, 0).applyMatrix4(perchFry.matrixWorld);

  // ---------------- the 1:10 model in a workshop ----------------
  const SZ = 600, studio = new THREE.Group(); studio.position.set(0, 0, SZ); scene.add(studio);
  kit.box(studio, [70, 0.2, 70], 0xbfc6cc, [0, 0, 0]);
  kit.box(studio, [11, 1.0, 9.5], 0x8a6a4a, [0, 0, 0]);
  const model = new THREE.Group(); model.position.set(0, 1.0, 0); model.scale.setScalar(0.1); studio.add(model);
  const MOD = buildInterior(model, { people: false, wallH: 14, pillows: false });
  const spk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28), kit.mat(0x30343a)); spk.position.set(0, 1.45, 0); studio.add(spk);
  const modRings = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 40), ringMat.clone()); m.rotation.x = Math.PI / 2; m.position.set(0, 1.5, 0); studio.add(m); modRings.push(m); }
  const sci = []; for (const [x, z] of [[-6.4, 2], [6.3, -1.5], [2, 6], [-2.5, -6]]) sci.push(kit.person(studio, [x, 0.1, z], 1));
  for (const [x, z] of [[-3, 3], [3.4, -2.6], [3.6, 3]]) { kit.rod(studio, [x, 1, z], [x, 2.2, z], 0.03, 0x333333); kit.box(studio, [0.12, 0.25, 0.12], 0x222222, [x, 2.2, z]); }
  const lbl110 = kit.label(scene, '1:10 SCALE', [0, 6.2, SZ], 2.2); lbl110.visible = false;

  // ---------------- exterior: beige box, lobby, steel sails ----------------
  const ext = new THREE.Group(); scene.add(ext);
  kit.box(ext, [80, 28, 64], 0xe3d6bd, [0, 0, 0]);
  for (let y = 6; y < 28; y += 6) kit.box(ext, [80.3, 0.3, 64.3], 0xd3c4a6, [0, y, 0]);
  kit.box(ext, [36, 14, 6], P.glass, [0, 0, 34], { roughness: 0.25 });
  for (let x = -16; x <= 16; x += 4) kit.box(ext, [0.4, 14, 6.3], 0xe9eef2, [x, 0, 34]);
  const stoneTex = seamTexture('#e8dbc1', '#b9a888', 5, 9, true), steelTex = seamTexture('#e2e8ee', '#97a2ad', 7, 11);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92, side: THREE.DoubleSide });
  const steelMat = new THREE.MeshStandardMaterial({ map: steelTex, color: 0xf4f7fa, metalness: 0.3, roughness: 0.3, side: THREE.DoubleSide });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x3fe0ff, wireframe: true, transparent: true, opacity: 0.9 });
  const sails = [];
  const SA = 56, SB = 46;
  const sailDefs = [
    [0, 30, 38, 0.22], [28, 32, 46, 0.28], [58, 30, 32, 0.2], [118, 30, 40, 0.26], [148, 34, 50, 0.3], [180, 32, 36, 0.22],
    [212, 30, 44, 0.27], [242, 30, 32, 0.2], [272, 34, 40, 0.24], [302, 32, 48, 0.3], [332, 30, 34, 0.2],
    // inner, taller layer
    [16, 26, 54, 0.16, 0.8], [136, 26, 56, 0.18, 0.8], [200, 26, 52, 0.16, 0.8], [318, 26, 55, 0.18, 0.8]];
  sailDefs.forEach(([deg, w, h, lean, sc = 1], n) => {
    const th = deg * Math.PI / 180, A = SA * sc, B = SB * sc;
    const fn = sailFn({ w, h, lean, bulge: 3 + (n % 3), curl: 0.12 + (n % 4) * 0.04, twist: (n % 2 ? 1 : -1) * 0.6 });
    const geo = surfaceGeo(fn, 18, 14);
    const g = new THREE.Group(); g.position.set(A * Math.cos(th), 0, B * Math.sin(th));
    const nx = B * Math.cos(th), nz = A * Math.sin(th); g.rotation.y = Math.atan2(nx, nz); ext.add(g);
    const m = new THREE.Mesh(geo, stoneMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const wgeo = geo.clone(); const wire = new THREE.Mesh(wgeo, wireMat); wire.scale.setScalar(1.01); wire.visible = false; g.add(wire);
    g.updateMatrixWorld(true);
    sails.push({ g, m, wire, n, top: fn(0.5, 1).applyMatrix4(g.matrixWorld), h, ord: (n * 5) % sailDefs.length });
  });
  const hero = sails.reduce((a, b) => (b.top.y > a.top.y && b.n < 11 ? b : a), sails[0]);
  // Founders Room: concave polished petals at the front-right corner, aimed at the condos
  const FR = V3(64, 0, 46), founders = new THREE.Group(); founders.position.copy(FR); founders.rotation.y = 0.35; ext.add(founders);
  const polMat = new THREE.MeshStandardMaterial({ map: steelTex, color: 0xffffff, metalness: 0.5, roughness: 0.08, emissive: 0xfff0c0, emissiveIntensity: 0, side: THREE.DoubleSide });
  const petals = [];
  for (const [dx, rot, h] of [[-6, -0.5, 15], [0, 0, 19], [6, 0.5, 14]]) {
    const fn = sailFn({ w: 10, h, lean: 0.12, bulge: -3.2, curl: 0.1 });
    const m = new THREE.Mesh(surfaceGeo(fn, 12, 10), steelMat); m.position.set(dx, 0, 0); m.rotation.y = rot; m.castShadow = true; founders.add(m); petals.push(m);
  }
  const FC = V3(0, 9, 2).applyMatrix4(founders.matrixWorld.clone().compose(FR, new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), 0.35), V3(1, 1, 1)));
  // glint flare
  const flc = document.createElement('canvas'); flc.width = flc.height = 128; { const g = flc.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,236,170,0.8)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,240,0.9)'; g.fillRect(0, 61, 128, 6); g.fillRect(61, 0, 6, 128); }
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(flc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flare.position.copy(FC).add(V3(0.5, 0, 3)); scene.add(flare);
  // death-ray beams
  const beamMat = kit.mat(0xffe27a, { unique: true, transparent: true, opacity: 0.45, emissive: 0xffc840, emissiveIntensity: 1.2 }); beamMat.depthWrite = false;
  const beamTargets = [[52, 26, 112.5], [62, 34, 112.5], [71, 18, 112.5], [56, 0.3, 75], [44, 0.3, 74]];
  const beams = beamTargets.map(p => kit.rod(scene, FC.toArray(), p, 0.9, 0, { material: beamMat }));
  const hot = kit.box(scene, [26, 0.12, 8], 0xff7a2e, [52, 0.02, 75], { unique: true, transparent: true, opacity: 0.0, emissive: 0xff5a1e, emissiveIntensity: 0.8 });
  // thermometer
  const thermo = new THREE.Group(); thermo.position.set(38, 0, 72); thermo.scale.setScalar(1.4); scene.add(thermo);
  kit.rod(thermo, [0, 1.2, 0], [0, 8, 0], 0.45, 0xffffff);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), kit.mat(0xe8402f)); bulb.position.y = 1; thermo.add(bulb);
  const fill = kit.rod(thermo, [0, 1.2, 0.2], [0, 7.8, 0.2], 0.3, 0xe8402f);
  const lbl138 = kit.label(scene, '138°F', [38, 14, 72], 5); lbl138.visible = false;
  const tooHot = kit.bubble(scene, 'Too hot!', [50, 2.6, 76.5], 3.2); tooHot.visible = false;
  const hotPeds = kit.crowd(scene, 7, [44, 74, 60, 78], 0, 13);
  // boom lift + sander
  const lift = new THREE.Group(); scene.add(lift);
  const LB = V3(80, 0, 64);
  kit.box(lift, [5, 1.6, 3], 0xf2b632, [LB.x, 0, LB.z]);
  const liftTop = V3(FC.x + 3.4, 8.2, FC.z + 4.2);
  const arm = kit.rod(lift, [LB.x, 1.6, LB.z], liftTop.toArray(), 0.35, 0xf2b632, { shadow: true });
  const plat = new THREE.Group(); lift.add(plat);
  kit.box(plat, [2.6, 0.3, 2.6], 0x3a3f47, [0, 0, 0]); kit.box(plat, [2.6, 1.0, 0.1], 0xf2b632, [0, 0.3, 1.25]);
  const worker = kit.person(plat, [0, 0.3, 0], 1); kit.box(worker, [0.5, 0.25, 0.5], 0xf2b632, [0, 1.62, 0]);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 16), kit.mat(0x9aa1a8)); disc.rotation.x = Math.PI / 2; plat.add(disc);
  const dust = []; for (let n = 0; n < 30; n++) { const m = kit.box(scene, [0.25, 0.25, 0.25], 0xe9e4da, [0, 0, 0], { center: true }); m.castShadow = false; dust.push(m); }
  const plDir = liftTop.clone().sub(FC).setY(0).normalize();

  // fighter jet + CATIA
  const fj = jet(kit, scene); fj.scale.setScalar(1.3);
  const lblCatia = kit.label(scene, 'CATIA', [0, 64, 0], 6, { color: '#7ff0ff' }); lblCatia.visible = false;

  // ---------------- garden: Delft vases -> rose fountain ----------------
  const FG = V3(-76, 0, -60);
  kit.box(scene, [36, 0.3, 30], P.garden, [FG.x, 0, FG.z]);
  for (const [dx, dz] of [[-14, -11], [-13, 10], [12, -11], [14, 9], [-4, 12], [6, -12]]) kit.tree(scene, [FG.x + dx, 0.3, FG.z + dz], 1.3);
  kit.box(scene, [1, 0.8, 1], 0xf2f4f8, [FG.x, 0.3, FG.z]).geometry = new THREE.CylinderGeometry(5.5, 6, 0.8, 32);
  const water = kit.box(scene, [1, 0.1, 1], 0x8fc7e0, [FG.x, 1.15, FG.z], { center: true }); water.geometry = new THREE.CylinderGeometry(5, 5, 0.1, 32);
  const delft = kit.mat(0xffffff, { unique: true }); delft.map = delftTexture();
  const rose = new THREE.Group(); rose.position.set(FG.x, 1.1, FG.z); scene.add(rose);
  const petalsR = [], pGeo = new THREE.SphereGeometry(1, 12, 8);
  for (let L = 0; L < 4; L++) { const n = 9 - L * 1.5 | 0; for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + L * 0.5, rr = 3.4 - L * 0.85;
    const piv = new THREE.Group(); piv.position.set(Math.cos(a) * rr, 0.4 + L * 0.9, Math.sin(a) * rr); piv.rotation.y = -a + Math.PI / 2; rose.add(piv);
    const m = new THREE.Mesh(pGeo, delft); m.scale.set(1.7 - L * 0.3, 2.4 - L * 0.35, 0.35); m.position.y = 1.2; m.rotation.x = -0.35 + L * 0.12; m.castShadow = true; piv.add(m);
    petalsR.push({ piv, L, i, n });
  } }
  const bud = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), delft); bud.scale.set(0.9, 1.4, 0.9); bud.position.y = 4.2; rose.add(bud);
  const vases = [], shards = [], vg = vaseGeo(), rV = rng(200);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, v = new THREE.Mesh(vg, delft); v.scale.setScalar(1.3); v.castShadow = true; scene.add(v);
    const land = V3(FG.x + Math.cos(a) * 9, 0.3, FG.z + Math.sin(a) * 9);
    vases.push({ v, land, t: T0(19) + 0.05 + i * 0.11 });
    for (let k = 0; k < 7; k++) {
      const s = kit.box(scene, [0.5, 0.1, 0.4], 0xf5f7fb, [0, 0, 0], { center: true }); s.material = delft; s.castShadow = false;
      shards.push({ s, from: land, vel: V3((rV() - 0.5) * 9, 6 + rV() * 6, (rV() - 0.5) * 9), t: T0(19) + 0.05 + i * 0.11 + 0.55, spin: rV() * 10 });
    }
  }
  const lbl200 = kit.label(scene, '200 VASES', [FG.x, 11, FG.z], 3); lbl200.visible = false;

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const coo = kit.bubble(scene, 'COO?!', [0, 0, 0], 1.6); coo.visible = false;
  const feathers = []; for (let n = 0; n < 16; n++) { const f = kit.box(scene, [0.35, 0.05, 0.18], n % 2 ? 0x8d95a3 : 0xf0f0f0, [0, 0, 0], { center: true }); f.castShadow = false; feathers.push(f); }
  const chordRings = []; for (let n = 0; n < 3; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 40), ringMat.clone()); m.rotation.y = Math.PI / 2; scene.add(m); chordRings.push(m); }
  const title = kit.label(scene, 'WALT DISNEY CONCERT HALL', [0, 84, 0], 10); title.visible = false;
  const sub = kit.label(scene, 'Los Angeles · 2003', [0, 68, 0], 6); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  const hn = V3(hero.top.x, 0, hero.top.z).normalize();       // outward from centre at the hero sail
  const gusTop = hero.top.clone().add(V3(0, 0.1, 0));

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * goldK, sun.position.y, z + 140); };
  let goldK = 0;
  const pulseRings = (list, t, t0, period, place) => list.forEach((m, n) => {
    const u = (((t - t0) / period + n / list.length) % 1 + 1) % 1; place(m, u); m.material.opacity = 0.85 * (1 - u);
  });
  const INT = [[T0(4), T0(8)], [T0(16), T0(19)]], EXT = [[T0(8), T0(16)], [T0(19), 1e9]];

  // ---------------- timeline ----------------
  on(t => {
    goldK = prog(t, T0(20) - 0.3, 1.6); setGolden(goldK);
    const inStudio = t >= T0(7) && t < T0(8);
    focusSun(inStudio ? 0 : 0, inStudio ? SZ : 0);

    // S0 cash
    cash.forEach((g, i) => {
      g.visible = t < T0(1) && t >= g.userData.t;
      if (!g.visible) return;
      const k = prog(t, g.userData.t, 0.55, ease.in), f = g.userData.fin;
      g.position.set(f.x, f.y + 34 * (1 - k), f.z); g.rotation.set((1 - k) * g.userData.spin, (1 - k) * 2 + (i % 3) * 0.05, 0);
    });
    showPop(lbl50, t, tFifty - 0.1, T0(1));

    // S1-S4 shoebox
    shoe.visible = t >= T0(1) && t < T0(4) + 0.8;
    if (shoe.visible) {
      const k = prog(t, T0(1) + 0.15, 1.3, ease.out) * (1 - prog(t, T0(4), 0.7, ease.in));
      shoe.scale.y = Math.max(0.001, k);
      const xr = t < T0(2) ? prog(t, T0(1) + 1.5, 0.6) : 0;
      shoeMat.opacity = 1 - 0.78 * xr; shoeMat.depthWrite = xr < 0.5; shoeIn.visible = xr > 0.2 || t >= T0(2);
      shoeOrch.forEach((p, n) => (p.position.y = 1.4 + Math.abs(Math.sin(t * 6 + n)) * 0.15));
      pulseRings(shoeRings, t, T0(1), 1.6, (m, u) => { m.position.set(-28 + u * 34, 5, 0); m.scale.setScalar(1 + u * 9); });
      shoeRings.forEach(m => (m.visible = t >= T0(2)));
    }
    showPop(huh, t, T0(3) + 1.4, T0(4), 0.4);

    // interior
    const inside = inI(t, ...INT), wallsOn = inI(t, [T0(5), T0(8)], [T0(16), T0(19)]);
    hall.visible = inside;
    IN.terr.forEach(q => { const k = t < T0(16) ? prog(t, T0(4) + 0.3 + q.k * 0.32 + q.s * 0.06, 0.7, ease.back) : 1; q.g.scale.y = Math.max(0.001, k); q.g.visible = k > 0.002; });
    IN.stage.visible = IN.orch.length > 0; IN.orch.forEach((p, n) => (p.position.y = 1.2 + Math.abs(Math.sin(t * 6 + n * 1.3)) * 0.15));
    IN.wall.visible = wallsOn; IN.wall.scale.y = WALL_H * Math.max(0.001, t < T0(16) ? prog(t, T0(5), 0.6, ease.out) : 1);
    IN.pillows.forEach((m, n) => { m.visible = wallsOn; const k = t < T0(16) ? prog(t, T0(5) + 0.15 + n * 0.09, 0.6, ease.back) : 1; m.position.y = m.userData.y0 + 30 * (1 - k); });
    showPop(lblSeats, t, tSeats - 0.5, T0(5));
    rays.forEach(r => {
      const on_ = t >= T0(6) + 0.2 && t < T0(7); r.m.visible = on_; if (!on_) return;
      const u = ((t - T0(6)) * 0.55 + r.ph) % 1;
      r.m.position.copy(u < 0.5 ? r.a.clone().lerp(r.b, u * 2) : r.b.clone().lerp(r.c, (u - 0.5) * 2));
    });
    // organ
    fries.forEach((f, n) => { const k = t < T0(17) ? 0 : prog(t, T0(17) + 0.15 + ((n * 7) % 34) * 0.045, 0.5, ease.back); f.scale.set(1, Math.max(0.001, k), 1); f.visible = k > 0.002; });
    showPop(lblPipes, t, tPipes - 0.3, T0(18));

    // S7 model
    studio.visible = inStudio;
    if (inStudio) {
      MOD.terr.forEach(q => (q.g.visible = true));
      pulseRings(modRings, t, T0(7), 1.1, (m, u) => m.scale.setScalar(0.3 + u * 4.5));
      sci.forEach((p, n) => (p.rotation.z = Math.sin(t * 2 + n) * 0.06));
      spk.rotation.y = t * 2;
    }
    showPop(lbl110, t, tTenth - 0.2, T0(8));

    // exterior
    const outside = inI(t, ...EXT); ext.visible = outside;
    sails.forEach(s => {
      const tg = T0(9) + 0.1 + s.ord * 0.14;
      const k = t >= T0(19) ? 1 : prog(t, tg, 0.7, ease.back);
      s.g.scale.set(1, Math.max(0.001, k), 1); s.g.visible = outside && t >= tg;
      const ts = T0(10) + 0.4 + s.ord * 0.13, steel = t >= ts;
      s.m.material = steel ? steelMat : stoneMat;
      const bump = steel && t < ts + 0.4 ? 1 + 0.05 * Math.sin(prog(t, ts, 0.4) * Math.PI) : 1; s.m.scale.set(bump, 1, bump);
      s.wire.visible = t >= T0(11) && t < T0(12);
      if (s.wire.visible) { const kk = prog(t, T0(11) + 0.2 + s.ord * 0.08, 1.4, ease.out); s.wire.geometry.setDrawRange(0, Math.floor(kk * s.wire.geometry.index.count / 3) * 3); }
    });
    founders.visible = outside && t >= T0(9) + 0.6;
    founders.scale.y = Math.max(0.001, t >= T0(19) ? 1 : prog(t, T0(9) + 0.6, 0.7, ease.back));
    const polished = t >= T0(12) && t < T0(15) + 1.6;
    const glint = polished ? (0.6 + 0.4 * Math.sin(t * 9)) * (1 - prog(t, T0(15) + 0.3, 1.2)) : 0;
    petals.forEach(m => (m.material = polished ? polMat : steelMat)); polMat.emissiveIntensity = 0.35 * glint;
    flare.visible = glint > 0.02; flare.scale.setScalar(2.2 + 2 * glint + Math.sin(t * 13) * 0.5); flare.material.opacity = glint;
    // S13 beams + heat
    const bOn = t >= T0(13) && t < T0(15) + 1.4;
    beams.forEach((b, n) => kit.growRod(b, bOn ? prog(t, T0(13) + 0.1 + n * 0.25, 0.5, ease.out) * (1 - prog(t, T0(15) + 0.4, 0.8)) : 0));
    const heat = bOn ? prog(t, T0(13) + 1.0, 1.0) * (1 - prog(t, T0(15) + 0.4, 1.0)) : 0;
    hot.material.opacity = 0.65 * heat * (0.8 + 0.2 * Math.sin(t * 10)); hot.visible = heat > 0.01;
    condoWins.forEach((m, n) => (m.material.emissiveIntensity = heat * ((n * 7) % 5 < 3 ? 0.9 + 0.3 * Math.sin(t * 8 + n) : 0)));
    thermo.visible = t >= T0(13) && t < T0(16);
    const fl = t < T0(15) ? 0.15 + 0.85 * prog(t, T0(13) + 0.6, D(13) - 0.8) : 1 - 0.75 * prog(t, T0(15) + 0.6, 1.4);
    kit.growRod(fill, fl);
    showPop(lbl138, t, t138 - 0.2, T0(14));
    showPop(tooHot, t, T0(13) + 2.0, T0(14));
    hotPeds.forEach((p, n) => { p.visible = t >= T0(12) && t < T0(16); p.position.y = heat * Math.abs(Math.sin(t * 11 + n)) * 0.9; });
    // S14-S15 lift + sanding
    lift.visible = t >= T0(14) && t < T0(16);
    const ext_ = prog(t, T0(14) - 0.1, 1.0, ease.out);
    kit.growRod(arm, Math.max(0.02, ext_));
    const pp = V3(LB.x, 1.6, LB.z).lerp(liftTop, ext_); plat.position.copy(pp); plat.rotation.y = Math.atan2(-plDir.x, -plDir.z);
    disc.position.set(0, 1.3, -1.5); disc.rotation.y = t * 30;
    dust.forEach((d, n) => {
      d.visible = lift.visible && t >= T0(15) - 0.2 && t < T0(15) + 2.4; if (!d.visible) return;
      const u = ((t * 1.3 + n / dust.length) % 1), dw = disc.getWorldPosition(V3(0, 0, 0));
      d.position.set(dw.x + Math.sin(n * 2.1) * u * 4, dw.y + u * 2 - u * u * 5, dw.z + Math.cos(n * 1.7) * u * 4); d.rotation.set(t * 5 + n, n, 0);
    });
    // S11 jet
    fj.visible = t >= T0(11) - 0.05 && t < T0(12);
    if (fj.visible) { const u = prog(t, T0(11) - 0.05, D(11) + 0.2, ease.linear); fj.position.set(lerp(-170, 190, u), lerp(70, 56, u) + Math.sin(u * 6) * 2, lerp(70, -40, u)); fj.rotation.set(Math.sin(u * 5) * 0.4, Math.atan2(110, 360), 0); }
    showPop(lblCatia, t, T0(11) + 0.8, T0(12));

    // S19 vases + rose
    vases.forEach(q => { q.v.visible = t >= T0(19) - 0.2 && t < q.t + 0.55; const k = prog(t, q.t - 0.2, 0.75, ease.in); q.v.position.set(q.land.x, q.land.y + 24 * (1 - k), q.land.z); q.v.rotation.z = (1 - k) * 2; });
    shards.forEach((q, n) => {
      const dt = t - q.t; q.s.visible = t < T0(20) && dt >= 0 && dt < 2.2; if (!q.s.visible) return;
      const fly = q.from.clone().add(q.vel.clone().multiplyScalar(Math.min(dt, 0.8))).add(V3(0, -9 * Math.min(dt, 0.8) ** 2, 0));
      const k = prog(dt, 0.8, 1.2, ease.inOut);
      q.s.position.copy(fly.lerp(V3(FG.x, 4, FG.z), k)); q.s.rotation.set(dt * q.spin, dt * 3, 0); q.s.scale.setScalar(1 - 0.8 * k);
    });
    rose.visible = t >= T0(19) + 0.8;
    petalsR.forEach(q => { const k = t >= T0(20) ? 1 : prog(t, T0(19) + 1.3 + q.L * 0.35 + q.i * 0.05, 0.55, ease.back); q.piv.scale.setScalar(Math.max(0.001, k)); });
    bud.scale.set(0.9, 1.4, 0.9).multiplyScalar(Math.max(0.001, t >= T0(20) ? 1 : prog(t, T0(19) + 2.8, 0.5, ease.back)));
    rose.rotation.y = t * 0.15;
    showPop(lbl200, t, t200 - 0.2, T0(20));

    // Gus: organ gag (S18), perch at the end (S20-S21)
    let gOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gOn = true;
      if (t < tChord) {
        const k = prog(t, T0(18), 1.2, ease.out);
        gus.position.set(perch.x + lerp(20, 0, k), perch.y + lerp(8, 0, k), perch.z + lerp(10, 0, k)); gus.rotation.set(0, Math.PI * 0.9, 0); gus.userData.flap(t, k < 0.98);
      } else {
        const k = prog(t, tChord, 1.4, ease.out);
        gus.position.set(perch.x - 2 * k, perch.y + 5 * k, perch.z - 3 * k); gus.rotation.set(k * 9, Math.PI * 0.9, k * 6); gus.userData.flap(t, true);
      }
    } else if (t >= T0(21) - 0.5) {
      gOn = true; const k = prog(t, T0(21) - 0.5, 1.3, ease.out);
      gus.position.set(gusTop.x + hn.x * lerp(30, 0, k) + 0, gusTop.y + lerp(20, 0, k), gusTop.z + hn.z * lerp(30, 0, k)); gus.rotation.set(0, Math.atan2(-hn.z, hn.x) + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      gus.scale.setScalar(1.8);
    }
    if (t < T0(19)) gus.scale.setScalar(1.2);
    gus.visible = gOn;
    feathers.forEach((f, n) => {
      const dt = t - tChord; f.visible = t >= T0(18) && t < T0(19) && dt >= 0; if (!f.visible) return;
      const a = n / feathers.length * Math.PI * 2;
      f.position.set(perch.x + Math.cos(a) * dt * 3 - dt * 1, perch.y + 1.5 + Math.sin(a) * dt * 2.5 + dt * 2 - dt * dt * 1.2, perch.z + Math.sin(a * 2) * dt * 3 - dt * 2); f.rotation.set(dt * 7 + n, n, dt * 5);
    });
    chordRings.forEach((m, n) => { const dt = t - tChord - n * 0.18; m.visible = t >= T0(18) && t < T0(19) && dt >= 0 && dt < 1.4; if (!m.visible) return; m.position.set(perch.x, perch.y - 0.5 + dt * 1.5, perch.z); m.rotation.set(Math.PI / 2, 0, 0); m.scale.setScalar(1.2 + dt * 3); m.material.opacity = 0.55 * (1 - dt / 1.4); });
    coo.position.set(gus.position.x + 0.5, gus.position.y + 2.4, gus.position.z); showPop(coo, t, tChord + 0.15, T0(19), 0.35);

    showPop(title, t, T0(20) + 0.5, T0(21));
    showPop(sub, t, T0(20) + 1.0, T0(21));
    next.position.set(gusTop.x + 0.6, gusTop.y + 3.6, gusTop.z); showPop(next, t, T0(21) + 0.9, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const fc = FC, pr = perch, G = gusTop;
  dir.add({ t0: 0, from: { pos: [-74, 5.5, 87], look: [-34, 3, 72] }, to: { pos: [-12, 11, 76], look: [0, 4, CZ] }, ease: ease.linear, push: 0, drift: 0.12 })                          // S0 street -> cash
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 72, radius2: 46, height: 30, height2: 18, a0: 1.5, a1: -0.3, lookY: 8 }, push: 0, ease: ease.linear })                                            // S1 shoebox + x-ray
    .add({ t0: T0(2), from: { pos: [32, 17, 4], look: [-30, 3, 0] }, to: { pos: [30, 2.9, -1.0], look: [-30, 2.4, 0] }, push: 0.06, drift: 0.06, ease: ease.linear })                       // S2-S3 back row
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 80, radius2: 58, height: 62, height2: 40, a0: 2.4, a1: 1.5, lookY: 0 }, push: 0 })                                               // S4 vineyard
    .add({ t0: T0(5), from: { pos: [30, 6, 20], look: [0, 20, 0] }, to: { pos: [16, 9, 9], look: [-8, 22, -4] }, drift: 0.25 })                                                           // S5-S6 fir pillows
    .add({ t0: T0(7), orbit: { center: [0, 0, SZ], radius: 19, radius2: 11, height: 11, height2: 5.5, a0: 1.3, a1: -0.9, lookY: 1.2 }, push: 0 })                                      // S7 model
    .add({ t0: T0(8), from: { pos: [-70, 3, 79], look: [-30, 8, 40] }, to: { pos: [16, 3.5, 67], look: [12, 11, 24] }, drift: 0.15, ease: ease.linear })                                  // S8 street box
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 100, radius2: 80, height: 40, height2: 28, a0: 1.3, a1: -0.45, lookY: 20 }, push: 0 })                                         // S9-S10 sails
    .add({ t0: T0(11), from: { pos: [-112, 78, 92], look: [0, 22, 0] }, to: { pos: [-58, 52, 118], look: [12, 22, 0] } })                                                                 // S11 jet + CATIA
    .add({ t0: T0(12), from: { pos: [fc.x + 30, 6, fc.z + 38], look: [fc.x, fc.y, fc.z] }, to: { pos: [fc.x + 14, 9, fc.z + 18], look: [fc.x, fc.y, fc.z] }, push: 0.05 })            // S12 mirror
    .add({ t0: T0(13), from: { pos: [-46, 22, 84], look: [46, 13, 78] }, to: { pos: [2, 13, 88], look: [48, 12, 78] }, drift: 0.12, ease: ease.linear })                                                   // S13 beams
    .add({ t0: T0(14), from: { pos: [fc.x + 30, 5, fc.z + 30], look: [fc.x + 2, 8.5, fc.z + 3] }, to: { pos: [fc.x + 11, 11, fc.z + 13], look: [fc.x + 2, 9, fc.z + 3] }, drift: 0.6 }) // S14-S15 sanding
    .add({ t0: T0(16), from: { pos: [36, 18, 18], look: [-44, 16, 0] }, to: { pos: [-14, 12, -4], look: [-46, 15, 0] }, push: 0.05, drift: 0.3, ease: ease.linear })                       // S16-S17 organ
    .add({ t0: T0(18), orbit: { center: [pr.x, pr.y, pr.z], radius: 17, radius2: 10, height: 4, height2: 1.5, a0: 0.35, a1: 1.6, lookY: 0.8 }, push: 0, drift: 0, ease: ease.linear }) // S18 Gus
    .add({ t0: T0(19), orbit: { center: [FG.x, 0, FG.z], radius: 25, radius2: 15, height: 12, height2: 6, a0: -3.15, a1: -1.6, lookY: 3 }, push: 0 })                                // S19 rose
    .add({ t0: T0(20), orbit: { center: [0, 0, 0], radius: 150, radius2: 122, height: 44, height2: 32, a0: 1.35, a1: 0.5, lookY: 40 }, push: 0, ease: ease.linear })                                  // S20 golden hero
    .add({ t0: T0(21), from: { pos: [G.x + hn.x * 45, G.y + 18, G.z + hn.z * 45], look: [G.x, G.y + 1, G.z] }, to: { pos: [G.x + hn.x * 8, G.y + 3, G.z + hn.z * 8 + 2], look: [G.x, G.y + 1, G.z] }, push: 0, drift: 0.5, ease: ease.linear }); // S21 Gus
  dir.punch([tFifty, T0(2), tSeats, T0(5), tTenth, T0(8), t138, T0(14), tPipes, tChord, t200, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // framing check: close shots must not be blocked (logged at build)
  ext.visible = true; hall.visible = true; scene.updateMatrixWorld(true);
  const occ = []; ext.traverse(o => o.isMesh && o !== hall && occ.push(o));
  const chk = (name, from, to, list) => { if (!kit.isClear(list, from, to, 0.5)) console.error(`walt-disney: shot ${name} blocked`); };
  chk('S12', [fc.x + 14, 9, fc.z + 18], fc.toArray(), occ.filter(o => !petals.includes(o)));
  chk('S21', [G.x + hn.x * 45, G.y + 18, G.z + hn.z * 45], G.toArray(), occ.filter(o => o !== hero.m && o !== hero.wire));
  const hallOcc = []; hall.traverse(o => o.isMesh && !fries.some(f => f.children.includes(o)) && hallOcc.push(o));
  chk('S18', [pr.x + 10 * Math.sin(1.5), pr.y + 1.5, pr.z + 10 * Math.cos(1.5)], pr.toArray(), hallOcc);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tFifty - 0.1, tSeats - 0.5, tTenth - 0.2, T0(11) + 0.8, t138 - 0.2, tPipes - 0.3, t200 - 0.2, T0(20) + 0.5, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: 1.0, type: 'thud' }, { t: T0(1) + 1.2, type: 'thud' }, { t: T0(12) + 0.4, type: 'ding' }, { t: T0(15) + 0.3, type: 'ding' }, { t: tChord, type: 'thud' }, { t: T0(19) + 0.6, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`walt-disney: ${sails.length} sails, ${IN.seatTops.length} seat samples, hero top y=${hero.top.y.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
