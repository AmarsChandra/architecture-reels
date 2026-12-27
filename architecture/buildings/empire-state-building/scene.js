// Empire State Building — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south. Lot x in [-36, 36], z in [-28, 28]. Fifth Avenue runs north-south at x = -48,
// 34th St at z = -40 (north side), 33rd St at z = 40 (south side). Storey height FH = 2 (86 floors = 172, mast tip ~205).
// Tiers follow the real setback floors (5, 21, 25, 30, 72, 81, 85, 86); each tier = elevator core + a ring of offices.
import { withFollow, instBoxes, cab, oldCar, truck, airship, clock } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  renderer.localClippingEnabled = true;
  const wrap = (v, [a, b]) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const FH = 2;

  // ---------------- streets ----------------
  const ASPH = 0x5f6368, WALK = 0xd6d2ca;
  const AVES = [-360, -200, -48, 90, 240, 390];          // Fifth = -48, Madison = 90
  const STREETS = [-280, -200, -120, -40, 40, 120, 200, 280, 360];   // 34th = -40, 33rd = 40
  const AW = 14, SW = 12;
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(-1300, -1300, 1300, 1300, 0.0, WALK);
  for (const x of AVES) { pl(x - AW / 2, -1300, x + AW / 2, 1300, 0.04, ASPH); pl(x - 0.2, -1300, x + 0.2, 1300, 0.06, 0xf2c14e); }
  for (const z of STREETS) pl(-1300, z - SW / 2, 1300, z + SW / 2, 0.05, ASPH);
  const zebra = [];
  for (const x of AVES) for (const z of STREETS) for (let k = 0; k < 6; k++) {
    zebra.push({ p: [x - AW / 2 + 1.2 + k * 2.2, 0.08, z - SW / 2 - 1.4], s: [1.2, 0.02, 2.4] });
    zebra.push({ p: [x + AW / 2 + 1.4, 0.08, z - SW / 2 + 1.2 + k * 1.9], s: [2.4, 0.02, 1.0] });
  }
  instBoxes(scene, kit.mat(0xffffff), zebra, false);

  // ---------------- filler Manhattan (1930-ish masonry blocks with window bands) ----------------
  const cityA = [], cityB = [], cityG = [], plaza = [], rC = rng(1931);
  const ax = [-720, ...AVES, 720], sz = [-600, ...STREETS, 640];
  for (let i = 0; i < ax.length - 1; i++) for (let j = 0; j < sz.length - 1; j++) {
    const bx0 = ax[i] + AW / 2 + 6, bx1 = ax[i + 1] - AW / 2 - 6, bz0 = sz[j] + SW / 2 + 6, bz1 = sz[j + 1] - SW / 2 - 6;
    if (bx1 - bx0 < 10 || bz1 - bz0 < 10) continue;
    for (let x = bx0; x < bx1 - 6;) {
      const w = Math.min(bx1 - x, 14 + rC() * 20), cx = x + w / 2, cz = (bz0 + bz1) / 2, d = bz1 - bz0;
      x += w + 1;
      if (cx - w / 2 < 40 && cx + w / 2 > -40 && Math.abs(cz) < 34) continue;               // the lot
      const dist = Math.hypot(cx, cz);
      let h = 12 + Math.pow(rC(), 2.0) * (dist < 220 ? 40 : 70);
      if (cx < -40 && cz > 34 && cx > -330 && cz < 330) h = Math.min(h, 14);                 // SW hero view stays open
      if (cx > 34 && cz > 34 && cx < 230 && cz < 230) h = Math.min(h, 22);                  // SE x-ray shots
      if (Math.abs(cz) < 34 && cx > 34) h = Math.min(h, 26);                                // rest of the ESB block
      if (cx > -42 && cx < 100 && cz > 34 && cz < 125) { plaza.push([cx, cz, w, d]); continue; }   // open plaza: keeps the hotel visible from Fifth Ave
      (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [w - 1, h, d] });
      if (h > 13) for (let y = 4; y < h - 2; y += 3.6) cityG.push({ p: [cx, y, cz], s: [w - 0.4, 1.3, d + 0.4] });
      if (h > 40 && rC() < 0.5) cityA.push({ p: [cx, h + 4, cz], s: [w * 0.6, 8, d * 0.6] });
    }
  }
  const cityGrp = new THREE.Group(); scene.add(cityGrp);
  plaza.forEach(([cx, cz, w, d], n) => { kit.box(scene, [w - 1, 0.3, d], 0x9ccf7a, [cx, 0, cz]); for (let k = 0; k < 4; k++) kit.tree(scene, [cx - w / 3 + (k % 2) * w / 1.6, 0.3, cz - d / 4 + Math.floor(k / 2) * d / 2], 1.3 + ((n + k) % 3) * 0.3); });
  instBoxes(cityGrp, kit.mat(0xd2c8b6), cityA); instBoxes(cityGrp, kit.mat(0xb9b2a6), cityB);
  instBoxes(cityGrp, kit.mat(0x5d7590, { roughness: 0.35 }), cityG, false);
  const rW = rng(77);
  cityA.concat(cityB).filter(() => rW() < 0.08).forEach(o => {
    const top = o.p[1] + o.s[1] / 2;
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3, 10), kit.mat(0x8a6a4a)); tw.position.set(o.p[0], top + 3.5, o.p[2]); tw.castShadow = true; scene.add(tw);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.4, 10), kit.mat(0x6b5240)); cone.position.set(o.p[0], top + 5.7, o.p[2]); scene.add(cone);
    kit.box(scene, [2.4, 2, 2.4], 0x444444, [o.p[0], top, o.p[2]]);
  });

  // ---------------- traffic + people ----------------
  const cars = [], rCar = rng(29);
  const carColors = [0x1f3a5a, 0x2b2b2b, 0x7a2a2a, 0x2f5a3a, 0xd9cfb8];
  const addCar = (axis, lane, dir, v, ph, range) => {
    const g = rCar() < 0.55 ? cab(kit, scene) : oldCar(kit, scene, carColors[Math.floor(rCar() * carColors.length)]);
    cars.push({ g, axis, lane, dir, v, ph, range });
  };
  for (let n = 0; n < 28; n++) addCar('z', -48 + [-4.5, -1.5, 1.5, 4.5][n % 4], 1, 11 + rCar() * 5, n * 34, [-420, 520]);    // Fifth Ave (southbound)
  for (let n = 0; n < 14; n++) addCar('x', 40 + [-2, 3][n % 2], n % 2 ? 1 : -1, 9 + rCar() * 5, n * 66, [-460, 460]);        // 33rd
  for (let n = 0; n < 14; n++) addCar('x', -40 + [-3, 3][n % 2], n % 2 ? 1 : -1, 9 + rCar() * 5, n * 66, [-460, 460]);       // 34th
  for (const x of [-200, 90, 240]) for (let n = 0; n < 9; n++) addCar('z', x + [-4, 0, 4][n % 3], x === 90 ? -1 : 1, 10 + rCar() * 4, n * 90, [-420, 520]);
  for (const z of [-120, 120]) for (let n = 0; n < 7; n++) addCar('x', z + [-3, 3][n % 2], n % 2 ? 1 : -1, 9 + rCar() * 4, n * 120, [-460, 460]);
  on(t => cars.forEach(c => {
    const s = wrap(c.ph + c.dir * c.v * t, c.range);
    if (c.axis === 'z') { c.g.position.set(c.lane, 0, s); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { c.g.position.set(s, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
  }));
  const walkers = [], rP = rng(55);
  for (let n = 0; n < 80; n++) {
    const side = n % 4;
    const lane = [-38.5, -58, 31, -31][side], axis = side < 2 ? 'z' : 'x';
    walkers.push({ p: kit.person(scene, [0, 0, 0]), axis, lane: lane + (rP() - 0.5) * 2.5, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.7), ph: rP() * 300 });
  }
  on(t => walkers.forEach((w, n) => {
    let s = wrap(w.ph + w.v * t, [-150, 150]); const bob = Math.abs(Math.sin(t * 8 + n)) * 0.08;
    if (w.axis === 'z') w.p.position.set(w.lane, bob, s); else w.p.position.set(s, bob, w.lane);
  }));

  // ---------------- the old hotel (S0) ----------------
  const hotel = new THREE.Group(); scene.add(hotel);
  const brick = 0x9c5a44, roofC = 0x4f6b5e, hw = [];
  for (const [x0, x1, h] of [[-36, -1, 30], [1, 36, 34]]) {
    const cx = (x0 + x1) / 2, w = x1 - x0;
    kit.box(hotel, [w, h, 56], brick, [cx, 0, 0]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.71, 1, 4), kit.mat(roofC)); roof.rotation.y = Math.PI / 4;
    roof.scale.set(w * 0.96, 7, 54); roof.position.set(cx, h + 3.5, 0); roof.castShadow = true; hotel.add(roof);
    for (const [tx, tz] of [[x0 + 2.5, 25.5], [x1 - 2.5, 25.5], [x0 + 2.5, -25.5], [x1 - 2.5, -25.5]]) {
      const tur = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 8, 10), kit.mat(brick)); tur.position.set(tx, h + 4, tz); tur.castShadow = true; hotel.add(tur);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(3.3, 6, 10), kit.mat(roofC)); cone.position.set(tx, h + 11, tz); hotel.add(cone);
    }
    for (let y = 3; y < h - 1; y += 2.4) for (let x = x0 + 2; x < x1 - 1; x += 2.2) { hw.push({ p: [x, y, 28.05], s: [1.1, 1.4, 0.15] }, { p: [x, y, -28.05], s: [1.1, 1.4, 0.15] }); }
    if (x0 < 0) for (let y = 3; y < h - 1; y += 2.4) for (let z = -26; z < 26; z += 2.2) hw.push({ p: [x0 - 0.05, y, z], s: [0.15, 1.4, 1.1] });
  }
  instBoxes(hotel, kit.mat(0x2d3640, { roughness: 0.4 }), hw, false);
  kit.box(hotel, [8, 6, 1], 0xd9b25a, [-18, 0, 28.6]);           // entrance canopy
  // wrecking crane on the far side of 33rd St, ball swings north into the hotel's south face
  const crane = new THREE.Group(); scene.add(crane);
  const CB = [-14, 0, 52], TIP = new THREE.Vector3(-14, 46, 37), BL = 20;
  kit.box(crane, [6, 3, 7], 0xf2b632, [CB[0], 0, CB[2]]);
  kit.box(crane, [3, 3, 3], 0x3a3f47, [CB[0], 3, CB[2] + 1]);
  kit.rod(crane, [CB[0], 4, CB[2]], [TIP.x, TIP.y, TIP.z], 0.7, 0xf2b632, { shadow: true });
  kit.rod(crane, [CB[0], 6, CB[2] + 2], [TIP.x, TIP.y, TIP.z], 0.15, 0x333333);
  const cable = kit.rod(crane, [0, 0, 0], [0, 1, 0], 0.12, 0x333333);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), kit.mat(0x2a2a2a, { metalness: 0.5, roughness: 0.4 })); ball.castShadow = true; crane.add(ball);
  const setRod = (m, A, B) => { const d = B.clone().sub(A), L = d.length(); m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); };
  const OM = 2 * Math.PI / 2.0, PH = Math.PI / 2 - OM * 1.5, THMAX = Math.asin((TIP.z - 29.9) / BL);
  const theta = t => Math.min(THMAX, -0.05 + 0.62 * Math.sin(OM * t + PH));
  const impacts = [1.25, 3.25];
  const debris = [], rD = rng(9);
  for (let n = 0; n < 44; n++) {
    const m = kit.box(scene, [0.9, 0.6, 0.6], n % 3 ? brick : 0xb07a62, [0, 0, 0], { center: true });
    debris.push({ m, k: n % 2, v: [(rD() - 0.5) * 16, 4 + rD() * 9, 6 + rD() * 10], spin: rD() * 8 });
  }
  const dustMat = kit.mat(0xe9e1d3, { transparent: true, opacity: 0.75, unique: true });
  const dust = [];
  for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustMat); m.position.set(-34 + n * 6, 2, 30 + (n % 3) * 2); scene.add(m); dust.push(m); }
  const lblMay = kit.label(scene, 'OPEN BY MAY 1', [-22, 50, 14], 8); lblMay.visible = false;

  // ---------------- the tower ----------------
  const clipB = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);   // keeps y <= built height
  const clipM = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1e5);   // keeps y >= mullion sweep
  const TM = (c, o = {}, planes = [clipB]) => { const m = kit.mat(c, { unique: true, ...o }); m.clippingPlanes = planes; return m; };
  const stoneMat = TM(0xe9e2d2, { roughness: 0.9 }), stripMat = TM(0x33404d, { roughness: 0.35 }), bandMat = TM(0xcfc5b0);
  const mullMat = TM(0xf2f5f8, { roughness: 0.2, metalness: 0.7, emissive: 0x9aa4ad, emissiveIntensity: 0.25 }, [clipB, clipM]);
  const spanMat = TM(0xa9b2bb, { roughness: 0.3, metalness: 0.6 }, [clipB, clipM]);
  const xrayMats = [stoneMat, stripMat, bandMat, mullMat, spanMat];
  const TIERS = [
    { f0: 0, f1: 5, w: 72, d: 56 }, { f0: 5, f1: 21, w: 58, d: 44 }, { f0: 21, f1: 25, w: 52, d: 40 }, { f0: 25, f1: 30, w: 48, d: 36 },
    { f0: 30, f1: 72, w: 42, d: 30 }, { f0: 72, f1: 81, w: 34, d: 24 }, { f0: 81, f1: 85, w: 30, d: 22 }, { f0: 85, f1: 86, w: 22, d: 18 },
  ];
  const RING = 9, TOPY = 86 * FH;
  const towerG = new THREE.Group(); scene.add(towerG);
  TIERS.forEach(T => {
    const y0 = T.f0 * FH, h = (T.f1 - T.f0) * FH;
    const g = new THREE.Group(); g.position.y = y0; towerG.add(g); T.g = g; T.y0 = y0; T.y1 = y0 + h; T.h = h;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), stoneMat); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    const strips = [], mulls = [], spans = [];
    const nx = Math.max(2, Math.round(T.w / 3.2)), nz = Math.max(2, Math.round(T.d / 3.2)), hh = Math.max(0.8, h - 1.2);
    for (const [n, W, face] of [[nx, T.w, 'z'], [nz, T.d, 'x']]) for (let i = 0; i < n; i++) for (const sgn of [1, -1]) {
      const u = -0.5 + (i + 0.5) / n, ww = 0.42 / n, mw = 0.22 / W;
      const P = (a, y, o) => (face === 'z' ? [a, y, sgn * o] : [sgn * o, y, a]);
      const Sz = (a, y, o) => (face === 'z' ? [a, y, o] : [o, y, a]);
      strips.push({ p: P(u, h / 2, 0.503), s: Sz(ww, hh, 0.006) });
      mulls.push({ p: P(u - ww / 2, h / 2, 0.508), s: Sz(mw, hh, 0.012) }, { p: P(u + ww / 2, h / 2, 0.508), s: Sz(mw, hh, 0.012) });
      for (let f = 0; f < T.f1 - T.f0; f++) spans.push({ p: P(u, f * FH + 0.55, 0.507), s: Sz(ww * 0.95, 0.55, 0.01) });
    }
    instBoxes(g, stripMat, strips, false); instBoxes(g, mullMat, mulls, false); instBoxes(g, spanMat, spans, false);
    const cor = new THREE.Mesh(new THREE.BoxGeometry(1.012, 0.6, 1.012), bandMat); cor.position.y = h - 0.3; g.add(cor);
  });
  // ground-floor entrance on Fifth Avenue
  kit.box(towerG, [0.8, 9, 12], 0, [-36.3, 0, 0], { material: TM(0xd9a441, { emissive: 0x7a5410, emissiveIntensity: 0.4 }) });

  // mooring mast
  const mast = new THREE.Group(); mast.position.y = TOPY; scene.add(mast);
  const mastMat = kit.mat(0xe9e2d2), alu = kit.mat(0xe3e8ee, { metalness: 0.7, roughness: 0.25, emissive: 0x9aa4ad, emissiveIntensity: 0.2 });
  let my = 0;
  for (const [r0, r1, h] of [[7, 6, 4], [5.6, 4.4, 9], [4.2, 3.2, 10], [3.0, 2.2, 8]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8), mastMat); c.position.y = my + h / 2; c.castShadow = true; mast.add(c);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; const f = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, 0.35), alu); f.position.set(Math.cos(a) * (r0 + r1) / 2, my + h / 2, Math.sin(a) * (r0 + r1) / 2); mast.add(f); }
    my += h;
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), alu); dome.position.y = my; mast.add(dome);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 3, 8), alu); needle.position.y = my + 3.5; mast.add(needle);
  const MAST_TIP = TOPY + my + 5;                                  // ~205
  mast.visible = false;

  // elevator core: nested banks, each ending at a setback floor
  const BANK_C = [0xe8402f, 0xf08a24, 0xf2c14e, 0x6cc3a0, 0x4f8fd6, 0x9b7fd1];
  const banks = [];
  for (let k = 0; k < 6; k++) {
    const T = TIERS[k + 1], cw = T.w - 2 * RING, cd = T.d - 2 * RING, endY = T.f1 * FH;
    const m = kit.box(scene, [Math.max(2, cw), 1, Math.max(2, cd)], BANK_C[k], [0, 0, 0], { unique: true, emissive: BANK_C[k], emissiveIntensity: 0.15 });
    const cars2 = [];
    for (let q = 0; q < 2; q++) cars2.push(kit.box(scene, [1.6, 2.2, 0.6], 0xffd84a, [0, 0, 0], { center: true, emissive: 0xffb400, emissiveIntensity: 0.9 }));
    banks.push({ m, cw: Math.max(2, cw), cd: Math.max(2, cd), endY, cars: cars2 });
  }
  const setBank = (b, top) => { b.m.scale.y = Math.max(0.01, top); b.m.position.y = 0; b.top = top; };
  banks.forEach(b => { b.m.geometry = new THREE.BoxGeometry(b.cw, 1, b.cd).translate(0, 0.5, 0); });

  // ---------------- inside the block (S3-S4) ----------------
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  const SLABS = [20, 50, 80, 110, 140];
  const slabs = SLABS.map(y => { const s = kit.box(inside, [1, 0.4, 1], 0x8a8f96, [0, y - 0.2, 0]); return s; });
  const darkMat = kit.mat(0x101418, { transparent: true, opacity: 0.45, unique: true });
  const dark = new THREE.Mesh(new THREE.BoxGeometry(40, 150, 28), darkMat); dark.position.y = 85; inside.add(dark);
  const occupants = [];
  SLABS.forEach((y, si) => { for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2 + si * 0.4, c = Math.cos(a), s = Math.sin(a);
    const fit = (hx, hz) => { const k = Math.min(hx / Math.abs(c || 1e-6), hz / Math.abs(s || 1e-6)); return [c * k, s * k]; };
    const p = kit.person(inside, [0, y, 0], 1.6);
    occupants.push({ p, y, inner: fit(9, 6).map(v => v * (0.4 + (n % 3) * 0.3)), outer: fit(24.5, 17.5) });
  } });
  const bubDark = kit.bubble(scene, 'So dark…', [0, 0, 0], 8), bubWin = kit.bubble(scene, 'Window?', [0, 0, 0], 8);
  [bubDark, bubWin].forEach(b => (b.visible = false));
  const dimRod = kit.rod(scene, [0, 50.6, 13], [0, 50.6, 22], 0.35, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4 });
  const dimT1 = kit.box(scene, [0.3, 3, 0.3], 0xff4a2e, [0, 49, 13]), dimT2 = kit.box(scene, [0.3, 3, 0.3], 0xff4a2e, [0, 49, 22]);
  const lbl28 = kit.label(scene, '28 FT', [0, 56, 17.5], 4.5);
  [dimRod, dimT1, dimT2, lbl28].forEach(o => (o.visible = false));

  // ---------------- studio (S7) ----------------
  const SX = 1000, SZ = 0;
  const studio = new THREE.Group(); studio.position.set(SX, 0, SZ); scene.add(studio);
  kit.box(studio, [40, 0.2, 40], 0xc9a77c, [0, -0.1, 0]);
  kit.box(studio, [14, 6, 0.3], 0xe9e2cf, [0, 0, -3.2]);
  kit.box(studio, [3.4, 2.2, 0.2], 0x7fa6c8, [-3.2, 2.2, -3.0], { emissive: 0x7fa6c8, emissiveIntensity: 0.3 });   // window
  const board = new THREE.Group(); board.position.set(0, 1.05, 0); board.rotation.x = -0.45; studio.add(board);
  kit.box(board, [2.8, 0.08, 1.9], 0x8a6a4a, [0, 0, 0]);
  kit.box(board, [2.3, 0.02, 1.6], 0xfdfcf7, [0, 0.08, 0]);
  for (const [x, y, w, h] of [[0, -0.55, 0.9, 0.12], [0, -0.35, 0.7, 0.3], [0, 0.05, 0.5, 0.55], [0, 0.45, 0.3, 0.3], [0, 0.66, 0.05, 0.2]]) kit.box(board, [w, 0.02, h], 0x2a3440, [x, 0.1, -y]);
  for (const [x, z] of [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]]) kit.box(studio, [0.12, 1.0, 0.12], 0x5a4632, [x, 0, z]);
  const architect = kit.person(studio, [1.9, 0, 0.6], 1.0);
  const armG = new THREE.Group(); armG.position.set(1.75, 1.25, 0.6); studio.add(armG); kit.box(armG, [0.12, 0.6, 0.12], 0x161616, [0, -0.6, 0]);
  const wallClock = clock(kit, studio, 0.9); wallClock.group.position.set(1.6, 3.4, -3.0);
  const model = new THREE.Group(); model.position.set(-1.9, 0, 0.6); studio.add(model);
  kit.box(model, [1.0, 0.9, 0.8], 0x8a6a4a, [0, 0, 0]);
  const modelT = new THREE.Group(); modelT.position.y = 0.9; model.add(modelT);
  for (const [w, y0, y1] of [[0.7, 0, 0.12], [0.55, 0.12, 0.4], [0.4, 0.4, 1.3], [0.3, 1.3, 1.5], [0.12, 1.5, 1.8]]) kit.box(modelT, [w, y1 - y0, w * 0.75], 0xf1ede4, [0, y0, 0]);
  const sheets = [], rS = rng(4);
  for (let n = 0; n < 12; n++) { const s = kit.box(studio, [0.6, 0.01, 0.8], 0xfdfcf7, [0, 0, 0], { center: true }); sheets.push({ s, a: rS() * 6.28, sp: 0.6 + rS() * 0.6, ph: rS() }); }
  const lbl2w = kit.label(scene, '2 WEEKS', [SX, 4.1, SZ - 1.5], 0.9); lbl2w.visible = false;

  // ---------------- facade beats (S8-S10) ----------------
  const masonG = new THREE.Group(); scene.add(masonG);
  kit.box(masonG, [2.2, 0.2, 7], 0x8a6a4a, [-30.6, 27, 0]);
  for (const z of [-3.2, 3.2]) kit.rod(masonG, [-30.6, 27.2, z], [-30.6, 43, z], 0.06, 0x333333);
  kit.box(masonG, [0.1, 1, 7], 0x8a6a4a, [-31.6, 27.2, 0]);
  const mason = kit.person(masonG, [-30.4, 27.2, 0.6], 1.0);
  const hammer = new THREE.Group(); hammer.position.set(-30.1, 28.5, 0.6); masonG.add(hammer);
  kit.box(hammer, [0.1, 0.7, 0.1], 0x6b5240, [0, -0.7, 0]); kit.box(hammer, [0.35, 0.2, 0.2], 0x333333, [0, -0.85, 0]);
  const chips = [];
  for (let n = 0; n < 16; n++) chips.push(kit.box(masonG, [0.18, 0.18, 0.18], 0xf4efe4, [0, 0, 0], { center: true }));
  masonG.visible = false;
  const lbl6500 = kit.label(scene, '6,500 WINDOWS', [-31, 33.5, 0], 2.4); lbl6500.visible = false;

  // ---------------- construction (S11-S14) ----------------
  const cap = kit.box(scene, [1, 0.6, 1], 0x9aa1a8, [0, 0, 0]); cap.geometry.translate(0, -0.3, 0); cap.visible = false;
  const frame = new THREE.Group(); scene.add(frame); frame.visible = false;
  const fcols = [], fbeams = [];
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) fcols.push({ p: [-0.5 + i / 6, 7, -0.5 + j / 4], s: [0.018, 14, 0.025] });
  for (const y of [3.5, 7.5, 11.5]) {
    for (let j = 0; j <= 4; j++) fbeams.push({ p: [0, y, -0.5 + j / 4], s: [1, 0.45, 0.012] });
    for (let i = 0; i <= 6; i++) fbeams.push({ p: [-0.5 + i / 6, y, 0], s: [0.01, 0.45, 1] });
  }
  const frameE = new THREE.Group(); frame.add(frameE);              // east half: hidden while we film the lunch stand
  instBoxes(frame, kit.mat(0x9a4b32), fcols.filter(c => c.p[0] < 0.01)); instBoxes(frameE, kit.mat(0x9a4b32), fcols.filter(c => c.p[0] >= 0.01));
  instBoxes(frame, kit.mat(0xa85a3e), fbeams.map(b => (b.s[0] === 1 ? { p: [-0.25, b.p[1], b.p[2]], s: [0.5, b.s[1], b.s[2]] } : b)).filter(b => b.p[0] < 0.01));
  instBoxes(frameE, kit.mat(0xa85a3e), fbeams.map(b => (b.s[0] === 1 ? { p: [0.25, b.p[1], b.p[2]], s: [0.5, b.s[1], b.s[2]] } : b)).filter(b => b.s[0] === 0.5 || b.p[0] > 0.01));
  const site = new THREE.Group(); scene.add(site); site.visible = false;
  for (const z of [-4.6, -3.4, 3.4, 4.6]) kit.box(site, [38, 0.15, 0.18], 0x555b61, [0, 0, z]);
  for (let x = -18; x <= 18; x += 1.5) for (const z of [-4, 4]) kit.box(site, [0.3, 0.1, 1.8], 0x6b5240, [x, 0, z]);
  const carts = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); site.add(g);
    kit.box(g, [2.2, 0.9, 1.4], 0x4a5058, [0, 0.25, 0]);
    for (let b = 0; b < 6; b++) kit.box(g, [0.6, 0.3, 0.4], 0xb5563c, [-0.7 + (b % 3) * 0.7, 1.15 + Math.floor(b / 3) * 0.3, (b % 2 - 0.5) * 0.5]);
    const pusher = kit.person(g, [-1.7, 0, 0], 1.0);
    carts.push({ g, z: n % 2 ? 4 : -4, v: (n % 2 ? -1 : 1) * (3.2 + n * 0.4), ph: n * 9 });
  }
  const derrick = kit.crane(site, [-15, -10], 12, 14);
  // lunch stand
  const stand = new THREE.Group(); stand.position.set(11, 0, -9); site.add(stand);
  kit.box(stand, [5, 1.1, 1.4], 0xf4efe4, [0, 0, 0]);
  for (let k = 0; k < 6; k++) kit.box(stand, [0.84, 0.2, 2.0], k % 2 ? 0xffffff : 0xd9412b, [-2.1 + k * 0.84, 2.6, 0.2]);
  for (const x of [-2.4, 2.4]) kit.box(stand, [0.15, 2.6, 0.15], 0x6b5240, [x, 0, 0.9]);
  kit.box(stand, [1.2, 0.5, 0.8], 0x6b6f75, [-1.2, 1.1, 0]);
  const vendor = kit.person(stand, [0.5, 0, -1.2], 1.0);
  const steam = [];
  for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), dustMat); stand.add(m); steam.push(m); }
  const eaters = [];
  kit.box(site, [10, 0.5, 0.5], 0x9a4b32, [13, 0.6, -5.5]);    // beam bench
  for (let n = 0; n < 5; n++) eaters.push(kit.person(site, [9 + n * 2, 0.9, -5.5], 0.85));
  const lunchWalker = kit.person(site, [0, 0, 0], 1.0);
  const siteCrew = kit.crowd(site, 8, [-18, -12, 2, 12], 0, 31);
  const bubLunch = kit.bubble(scene, 'Hot dogs!', [0, 0, 0], 1.8); bubLunch.visible = false;
  const lblLunch = kit.label(scene, 'LUNCH UP HERE', [0, 0, 0], 2.2); lblLunch.visible = false;
  // hoist outside the south face + bridge
  const hoist = new THREE.Group(); scene.add(hoist); hoist.visible = false;
  for (const [x, z] of [[-1.6, 29.6], [1.6, 29.6], [-1.6, 32.8], [1.6, 32.8]]) kit.rod(hoist, [x, 0, z], [x, 100, z], 0.18, 0x7d848b);
  for (let y = 4; y < 100; y += 6) kit.box(hoist, [3.4, 0.2, 3.4], 0x7d848b, [0, y, 31.2]);
  const hoistCar = new THREE.Group(); scene.add(hoistCar);
  kit.box(hoistCar, [2.8, 0.3, 2.8], 0x3f4347, [0, 0, 0]);
  for (let b = 0; b < 8; b++) kit.box(hoistCar, [0.9, 0.4, 0.6], 0xb5563c, [-0.6 + (b % 2) * 1.1, 0.3 + Math.floor(b / 4) * 0.4, -0.8 + (Math.floor(b / 2) % 2) * 1.2]);
  hoistCar.visible = false;
  const bridge = kit.box(scene, [3, 0.3, 16], 0x8a6a4a, [0, 0, 22.5]); bridge.visible = false;
  const trucks = [truck(kit, scene, 0x7a2a2a), truck(kit, scene, 0x2f5a3a), truck(kit, scene, 0x1f3a5a)];
  const unloaders = kit.crowd(scene, 5, [-6, 30, 4, 33], 0, 12);
  const lblRate = kit.label(scene, '4.5 FLOORS A WEEK', [0, 200, 0], 22); lblRate.visible = false;
  const lbl410 = kit.label(scene, '410 DAYS', [0, 200, 0], 28); lbl410.visible = false;

  // ---------------- airship + wind + Gus (S15-S18) ----------------
  const ship = airship(kit, scene, 60); ship.visible = false;
  const lbl1250 = kit.label(scene, '1,250 FT', [0, MAST_TIP + 7, 0], 5.5); lbl1250.visible = false;
  const streaks = [], rWd = rng(21);
  const streakMat = kit.mat(0xffffff, { transparent: true, opacity: 0.7, unique: true });
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 0.12), streakMat); scene.add(m); streaks.push({ m, y: MAST_TIP - 14 + rWd() * 22, z: -14 + rWd() * 28, ph: rWd() * 80, v: 45 + rWd() * 25 }); m.visible = false; }
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const bubWhoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 2.2); bubWhoa.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); bubNext.visible = false;
  const title = kit.label(scene, 'EMPIRE STATE BUILDING', [0, 272, 0], 30); title.visible = false;
  const sub = kit.label(scene, 'New York · 1931', [0, 232, 0], 15); sub.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const tierW = TIERS.map(T => T.w), tierD = TIERS.map(T => T.d);
  const footAt = y => { let i = TIERS.findIndex(T => y >= T.y0 && y < T.y1); if (i < 0) i = TIERS.length - 1; return [tierW[i], tierD[i]]; };

  const wMay = at(/^May/i, T0(0), T0(0) + 4.4);
  const w28 = at(/^(28|twenty)/i, T0(4), T0(4) + 4.5);
  const w2 = at(/^(two|2)/i, T0(7), T0(7) + 2.4);
  const w65 = at(/^(6|six)/i, T0(8), T0(8) + 1.4);
  const w45 = at(/^(four|4)/i, T0(14), T0(14) + 1.2);
  const w410 = at(/^410|^four/i, T0(14) + 3.0, T0(14) + 3.6);
  const w1250 = at(/^(1|one)/i, T0(15) + 2, T0(15) + 4.0);
  const wBlown = at(/^blown/i, T0(16), T0(16) + 4.6);

  // ---------------- timeline ----------------
  on(t => {
    const inStudio = t >= T0(7) && t < T0(8);
    const gk = prog(t, T0(17) - 0.3, 1.6);
    setGolden(gk);
    const fx = inStudio ? SX : 0, fz = inStudio ? SZ : 0;
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + 120 * gk, 200 - 140 * gk, fz + 140);

    // ---- S0 hotel + wrecking ball ----
    const th = theta(t), bp = new THREE.Vector3(TIP.x, TIP.y - BL * Math.cos(th), TIP.z - BL * Math.sin(th));
    setRod(cable, TIP, bp); ball.position.copy(bp);
    const crOn = t < T0(1) + 0.6; crane.visible = crOn;
    const hs = t < T0(1) ? 1 - 0.18 * prog(t, impacts[0], 0.6) - 0.3 * prog(t, impacts[1], 1.2) - 0.25 * prog(t, 4.6, 0.9) : 0.27 * (1 - prog(t, T0(1), 0.5));
    hotel.visible = hs > 0.02; hotel.scale.y = Math.max(0.02, hs);
    debris.forEach((d, n) => {
      const t0 = impacts[d.k] + (n % 5) * 0.02, dt = t - t0;
      d.m.visible = dt > 0 && dt < 2.2 && t < T0(1) + 0.6;
      if (!d.m.visible) return;
      const hit = new THREE.Vector3(TIP.x + (n % 7 - 3) * 0.8, TIP.y - BL * Math.cos(THMAX), 28.5);
      d.m.position.set(hit.x + d.v[0] * dt, Math.max(0.3, hit.y + d.v[1] * dt - 9.8 * dt * dt), hit.z + d.v[2] * dt * 0.6);
      d.m.rotation.set(d.spin * dt, d.spin * dt * 0.7, 0);
    });
    dust.forEach((m, n) => {
      const k = prog(t, 2.0 + n * 0.15, 2.5, ease.out), off = t >= T0(1) + 1.2;
      m.visible = k > 0 && !off; m.scale.setScalar(1 + k * 3.2 * (1 - 0.5 * prog(t, T0(1), 1.2)));
      m.position.y = 2 + k * 4;
    });
    vis(lblMay, t, wMay - 0.1, T0(1)); if (lblMay.visible) pop(lblMay, t, wMay - 0.1);

    // ---- tower state ----
    const towerOn = t >= T0(1) && !inStudio;
    towerG.visible = towerOn;
    let builtH = 1e5;
    if (t < T0(2)) builtH = lerp(0.5, TOPY, prog(t, T0(1) + 0.3, D(1) * 0.85, ease.inOut));
    else if (t >= T0(11) && t < T0(14)) builtH = 92;
    else if (t >= T0(14) && t < T0(15)) builtH = lerp(92, TOPY, prog(t, T0(14) + 0.3, D(14) * 0.8, ease.inOut));
    clipB.constant = builtH;
    // stages: p0 = block -> core + ring (S4); p1..p6 = elevator banks end one by one (S6)
    const p = [prog(t, T0(4) + 0.6, 1.4)];
    for (let k = 1; k <= 6; k++) p.push(prog(t, T0(6) + 0.3 + (k - 1) * D(6) * 0.13, D(6) * 0.16));
    TIERS.forEach((T, i) => {
      let w = 72, d = 56;
      if (i >= 1) { w += (TIERS[1].w - 72) * p[0]; d += (TIERS[1].d - 56) * p[0]; for (let k = 1; k < i; k++) { w += (TIERS[k + 1].w - TIERS[k].w) * p[k]; d += (TIERS[k + 1].d - TIERS[k].d) * p[k]; } }
      tierW[i] = w; tierD[i] = d; T.g.scale.set(w, 1, d);
      T.g.visible = towerOn && T.y0 < builtH;
    });
    // x-ray S3..S6
    const xr = t >= T0(3) && t < T0(7) ? prog(t, T0(3), 0.5) * (1 - prog(t, T0(7) - 0.35, 0.3)) : 0;
    xrayMats.forEach(m => { const tr = xr > 0; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.8 * xr; m.depthWrite = xr < 0.4; });
    // mullion sweep S10
    clipM.constant = t < T0(10) + 0.2 ? -1e5 : t >= T1(10) ? 1e5 : -lerp(70, -2, prog(t, T0(10) + 0.2, 3.2, ease.inOut));
    // core banks
    const coreOn = t >= T0(4) && t < T0(7);
    const grow = prog(t, T0(4) + 0.4, 1.2, ease.out);
    banks.forEach((b, k) => {
      b.m.visible = coreOn;
      const top = lerp(TOPY - 1, b.endY, p[k + 1]) * grow;
      setBank(b, top);
      b.cars.forEach((c, q) => {
        c.visible = coreOn && t >= T0(5);
        const span = Math.max(1, top - 2), y = 1 + Math.abs(((t * (14 + k * 3) + q * span * 0.9 + k * 20) % (2 * span)) - span);
        c.position.set((q ? -1 : 1) * (b.cw / 2 - 1.2 - k * 0.3), y, b.cd / 2 + 0.35);
      });
    });
    // inside S3-S4
    inside.visible = t >= T0(3) && t < T0(5);
    slabs.forEach(s => s.scale.set(tierW[1] - 1, 1, tierD[1] - 1));
    dark.visible = t < T0(4) + 0.8; darkMat.opacity = 0.45 * (1 - prog(t, T0(4) + 0.2, 0.6));
    const out = prog(t, T0(4) + 0.5, 1.6, ease.inOut);
    occupants.forEach((o, n) => {
      const x = lerp(o.inner[0], o.outer[0], out), z = lerp(o.inner[1], o.outer[1], out);
      o.p.position.set(x, o.y + Math.abs(Math.sin(t * 7 + n)) * 0.15 * (out > 0 && out < 1), z);
    });
    const oD = occupants[12 * 1 + 1], oW = occupants[12 * 2 + 5];
    bubDark.position.set(oD.p.position.x, oD.y + 3.4, oD.p.position.z); bubWin.position.set(oW.p.position.x, oW.y + 3.4, oW.p.position.z);
    vis(bubDark, t, T0(3) + 0.6, T0(4) + 0.4); if (bubDark.visible) pop(bubDark, t, T0(3) + 0.6);
    vis(bubWin, t, T0(3) + 1.5, T0(4) + 0.4); if (bubWin.visible) pop(bubWin, t, T0(3) + 1.5);
    [dimRod, dimT1, dimT2].forEach(o => (o.visible = t >= Math.min(w28 - 0.2, T0(4) + 2.6) - 0.1 && t < T0(5)));
    const t28 = Math.min(w28 - 0.2, T0(4) + 2.6); vis(lbl28, t, t28, T0(5)); if (lbl28.visible) pop(lbl28, t, t28);

    // ---- S7 studio ----
    studio.visible = inStudio || Math.abs(t - T0(7)) < 0.05;
    wallClock.set(t * 9);
    modelT.scale.y = Math.max(0.01, prog(t, T0(7) + 0.3, D(7) * 0.75, ease.out));
    armG.rotation.z = Math.sin(t * 14) * 0.5; armG.rotation.x = Math.sin(t * 9) * 0.3;
    architect.rotation.y = Math.sin(t * 3) * 0.3;
    sheets.forEach((s, n) => {
      const u = ((t - T0(7)) * s.sp + s.ph) % 1;
      s.s.visible = inStudio && t > T0(7) + 0.2;
      s.s.position.set(Math.cos(s.a) * (0.5 + u * 4), 1.3 + Math.sin(u * Math.PI) * 2.6, Math.sin(s.a) * (0.3 + u * 3) + 0.4);
      s.s.rotation.set(u * 7 + n, u * 5, u * 3);
    });
    vis(lbl2w, t, w2 - 0.1, T0(8)); if (lbl2w.visible) pop(lbl2w, t, w2 - 0.1);

    // ---- S8 mason ----
    masonG.visible = t >= T0(8) && t < T0(9) + 0.05;
    hammer.rotation.z = -0.4 - Math.abs(Math.sin(t * 9)) * 1.1;
    chips.forEach((c, n) => {
      const u = ((t * 2.2 + n / chips.length) % 1);
      c.position.set(-29.4 - u * 2.5 - (n % 3) * 0.3, 28.6 + u * 1.4 - u * u * 6, 0.6 + ((n % 5) - 2) * 0.35 * u);
      c.rotation.set(u * 9, u * 7, 0);
    });
    vis(lbl6500, t, w65 - 0.1, T0(9)); if (lbl6500.visible) pop(lbl6500, t, w65 - 0.1);

    // ---- S11-S14 construction ----
    const cons = t >= T0(11) && t < T0(15);
    const [fw, fd] = footAt(Math.min(builtH, TOPY - 0.1));
    cap.visible = towerOn && builtH < TOPY - 0.5; cap.position.y = builtH; cap.scale.set(fw + 0.4, 1, fd + 0.4);
    frame.visible = cons && builtH < TOPY - 0.5; frameE.visible = !(t >= T0(12) && t < T0(14)); frame.position.y = builtH; frame.scale.set(fw - 1, 1, fd - 1);
    site.visible = t >= T0(11) && t < T0(14); site.position.y = 92;
    carts.forEach(c => { const x = wrap(c.ph + c.v * t, [-17, 17]); c.g.position.set(x, 0.2, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    derrick.aim(-15 + Math.cos(t * 0.8) * 10, 4, -10 + Math.sin(t * 0.8) * 10);
    siteCrew.forEach((p2, n) => { p2.position.x = -18 + ((n * 5 + t * (1.5 + (n % 3) * 0.4)) % 20); p2.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    steam.forEach((m, n) => { const u = (t * 0.7 + n / 5) % 1; m.position.set(-1.2 + Math.sin(n + t) * 0.2, 1.7 + u * 2.2, 0); m.scale.setScalar(0.5 + u * 1.5); });
    eaters.forEach((e, n) => { e.position.y = 0.9 + Math.abs(Math.sin(t * 5 + n * 1.3)) * 0.12; e.rotation.y = Math.sin(t * 2 + n) * 0.5; });
    { const u = prog(t, T0(13) + 0.2, D(13) * 0.8, ease.inOut); lunchWalker.position.set(lerp(-6, 9.5, u), Math.abs(Math.sin(t * 8)) * 0.1, lerp(2, -7.4, u)); lunchWalker.visible = t >= T0(12); }
    vendor.rotation.y = Math.sin(t * 4) * 0.4;
    bubLunch.position.set(11.5, 92 + 3.4, -10.2);
    vis(bubLunch, t, T0(13) + 0.5, T0(14)); if (bubLunch.visible) pop(bubLunch, t, T0(13) + 0.5);
    lblLunch.position.set(4, 92 + 9.5, -9);
    vis(lblLunch, t, T0(13) + 1.4, T0(14)); if (lblLunch.visible) pop(lblLunch, t, T0(13) + 1.4);
    hoist.visible = bridge.visible = t >= T0(11) && t < T0(14);
    bridge.position.y = 91.7;
    const hy = t < T0(12) ? 92 : lerp(1, 92, prog(t, T0(12) + 0.5, 3.4, ease.inOut));
    hoistCar.visible = hoist.visible; hoistCar.position.set(0, hy, 31.2);
    trucks.forEach((tr, n) => {
      tr.visible = t >= T0(11) && t < T0(14);
      if (n === 0) tr.position.set(lerp(-60, -9, prog(t, T0(12) - 0.3, 1.6, ease.out)), 0, 35.2);
      else tr.position.set(lerp(-90, -9 - n * 13, prog(t, T0(12) - 0.3 + n * 0.5, 1.8, ease.out)), 0, 35.2);
    });
    unloaders.forEach((u, n) => { u.visible = hoist.visible; u.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.15; });
    vis(lblRate, t, w45 - 0.1, w410 - 0.15); if (lblRate.visible) pop(lblRate, t, w45 - 0.1);
    vis(lbl410, t, w410 - 0.1, T0(15)); if (lbl410.visible) pop(lbl410, t, w410 - 0.1);

    // ---- S15-S18 mast, airship, Gus ----
    const mg = prog(t, T0(15) + 0.2, 1.6, ease.out);
    mast.visible = t >= T0(15) + 0.2 && !inStudio; mast.scale.y = Math.max(0.01, mg);
    const shipOn = t >= T0(15) && t < T0(17);
    ship.visible = shipOn;
    if (shipOn) {
      const a = prog(t, T0(15) + 0.3, D(15) * 0.85, ease.out), gone = prog(t, T0(16) + 0.4, D(16) * 0.9, ease.in);
      ship.position.set(lerp(230, 34, a) + gone * 160, MAST_TIP + 3 + Math.sin(t * 1.3) * 0.6 + gone * 30, lerp(-30, 0, a) + gone * 20);
      ship.rotation.set(t >= T0(16) ? Math.sin(t * 5) * 0.14 * (1 - gone * 0.5) : Math.sin(t * 1.1) * 0.02, Math.PI + gone * 0.6, t >= T0(16) ? Math.sin(t * 3.3) * 0.12 : 0);
    }
    vis(lbl1250, t, w1250 - 0.1, T0(16)); if (lbl1250.visible) pop(lbl1250, t, w1250 - 0.1);
    const windOn = t >= T0(15) + 1 && t < T0(17);
    const gust = 1 + 1.6 * prog(t, wBlown - 0.4, 0.5);
    streaks.forEach((s, n) => { s.m.visible = windOn && (t >= T0(16) || n % 2 === 0); s.m.position.set(-60 + wrap(s.ph + t * s.v * gust, [0, 140]), s.y + Math.sin(t * 2 + s.ph) * 0.8, s.z); s.m.scale.x = gust; });
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true;
      const land = prog(t, T0(16) + 0.3, 1.4, ease.out), blow = clamp((t - (wBlown - 0.1)) / 1.8);
      const sx = lerp(-34, 0, land), sy = lerp(MAST_TIP + 16, MAST_TIP - 0.1, land), sz = lerp(22, 0, land);
      gus.position.set(sx + blow * 55, sy + Math.sin(blow * 3) * 4 - blow * blow * 10, sz - blow * 6);
      gus.rotation.set(blow * 9, -0.4 + Math.sin(t * 9) * 0.15 * (land > 0.98 && blow === 0), blow * 12);
      gus.userData.flap(t, land < 0.98 || blow > 0);
      bubWhoa.position.set(gus.position.x + 0.5, gus.position.y + 2.2, gus.position.z);
      vis(bubWhoa, t, wBlown, wBlown + 0.9); if (bubWhoa.visible) pop(bubWhoa, t, wBlown, 0.3);
    } else bubWhoa.visible = false;
    if (t >= T0(18)) {
      gOn = true;
      const k = prog(t, T0(18), 1.0, ease.out);
      gus.position.set(lerp(-26, 0, k), lerp(MAST_TIP + 14, MAST_TIP - 0.1, k), lerp(18, 0, k));
      gus.rotation.set(0, -0.6 + Math.sin(t * 3) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    bubNext.position.set(0.6, MAST_TIP + 2.4, 0);
    vis(bubNext, t, T0(18) + 0.9, 1e9); if (bubNext.visible) pop(bubNext, t, T0(18) + 0.9);
    vis(title, t, T0(17) + 0.5, T0(18)); if (title.visible) pop(title, t, T0(17) + 0.5);
    vis(sub, t, T0(17) + 1.0, T0(18)); if (sub.visible) pop(sub, t, T0(17) + 1.0);
  });

  // labels always draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const mv = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, ...o });
  // S0 hook: low and fast up Fifth Avenue against the southbound traffic, onto the hotel and the wrecking ball
  mv(0, [-52, 7, 175], [-44, 9, 110], [-64, 15, 78], [-14, 24, 18], { ease: ease.linear, push: 0, drift: 0.12 });
  // S1 the fat block rises
  mv(T0(1), [-100, 28, 118], [0, 40, 0], [-92, 85, 112], [0, 100, 0], { push: 0.06 });
  // S2 fast push on the flank
  mv(T0(2), [120, 70, 125], [10, 85, 10], [72, 80, 78], [20, 88, 20], { push: 0.12, drift: 0.1 });
  // S3 x-ray: dark middles
  mv(T0(3), [78, 82, 100], [0, 62, 0], [52, 70, 70], [0, 62, 0], { push: 0.04 });
  // S4 core + 28 ft ring
  mv(T0(4), [66, 86, 112], [0, 58, 5], [20, 58, 50], [0, 51, 16], { push: 0.05, drift: 0.4 });
  // S5-S6 push into the core, then orbit as banks end and the tower steps in
  dir.add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 70, radius2: 205, height: 150, height2: 115, a0: 0.5, a1: -0.7, lookY: 112 }, push: 0, ease: ease.out });
  // S7 studio
  dir.add({ t0: T0(7), orbit: { center: [SX, 0, SZ], radius: 6.5, radius2: 4.6, height: 3.6, height2: 2.6, a0: 0.9, a1: -0.25, lookY: 1.9 }, push: 0 });
  // S8 mason on the west face
  mv(T0(8), [-50, 33, 14], [-29, 29, 0], [-40, 30, 5], [-29, 29.5, 0], { push: 0.05 });
  // S9-S10 south face: metal frames slide down
  mv(T0(9), [12, 24, 37], [0, 30, 22], [-5, 17, 31], [0, 40, 22], { push: 0.02, drift: 0.15 });
  // S11 fly up past the steel frame
  mv(T0(11), [44, 66, 50], [0, 92, 0], [28, 104, 34], [0, 100, 0], { ease: ease.linear, push: 0, drift: 0.2 });
  // S12 ride up with the hoist, end on the deck with the carts
  dir.follow(T0(12), (t, u) => {
    const hy = lerp(1, 92, prog(t, T0(12) + 0.5, 3.4, ease.inOut)), k = prog(u, 0.6, 0.4, ease.inOut);
    const a = [16 - u * 4, hy + 6, 47 - u * 2], la = [0, hy + 1, 31];
    const b = [30 - u * 6, 101, 30 - u * 6], lb = [0, 93, 0];
    return { pos: a.map((v, i) => lerp(v, b[i], k)), look: la.map((v, i) => lerp(v, lb[i], k)) };
  });
  // S13 lunch stand
  mv(T0(13), [34, 99, -26], [10, 93.5, -8], [24, 96.5, -20], [9, 93.5, -8], { push: 0.03, drift: 0.25 });
  // S14 time-lapse orbit
  dir.add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 250, radius2: 215, height: 70, height2: 105, a0: -1.0, a1: -0.35, lookY: 110 }, push: 0 });
  // S15 mast + airship
  mv(T0(15), [-34, 120, 36], [0, 170, 0], [-44, 196, 58], [14, 205, 0], { ease: ease.linear, push: 0, drift: 0.35 });
  // S16 the gust
  mv(T0(16), [-24, 211, 28], [5, 204, 0], [-14, 207, 19], [8, 205, 0], { push: 0.02, drift: 0.2 });
  // S17 golden reveal
  mv(T0(17), [-320, 50, 270], [0, 140, 0], [-235, 110, 200], [0, 150, 0], { ease: ease.inOut, push: 0, drift: 0.25 });
  // S18 orbit Gus on the mast
  dir.add({ t0: T0(18), orbit: { center: [0, MAST_TIP - 4, 0], radius: 30, radius2: 19, height: 8, height2: 4, a0: -0.9, a1: 0.5, lookY: 2.5 }, push: 0 });

  // occlusion check of the moving shots against the city + finished tower
  {
    const occ = []; [cityGrp, towerG].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
    scene.updateMatrixWorld(true);
    dir.shots.forEach((s, i) => { if (!s.from) return; for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 3)) console.error(`ESB: shot ${i} at t=${s.t0.toFixed(1)} blocked`, e.pos); });
  }

  dir.punch([
    T0(2), w28, T0(5), w2, w65, T0(9), w45, w410, w1250, wBlown, T0(17) + 0.5,
  ].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  impacts.forEach(t => sfx.push({ t, type: 'thud' }));
  [wMay, T0(3) + 0.6, T0(3) + 1.5, w28, w2, w65, T0(13) + 0.5, w45, w410, w1250, wBlown, T0(17) + 0.5, T0(18) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 0.3 + D(6) * 0.8, type: 'ding' }, { t: T0(10) + 2.8, type: 'ding' }, { t: T0(12) + 3.9, type: 'thud' });

  console.error(`ESB: ${cityA.length + cityB.length} city blocks, mast tip ${MAST_TIP.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
