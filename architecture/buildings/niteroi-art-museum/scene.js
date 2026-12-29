// Niterói Contemporary Art Museum — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, lathe, rockDrum, palm, sailboat, fold, unfold } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = a => new THREE.Vector3(...a);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 380; scene.fog.far = 1400;

  // ---------------- world ----------------
  const SEA = -14;
  kit.water(scene, [5000, 5000], [0, SEA, 0]);
  // the headland (museum site) + the neck joining it to the Niterói shore
  rockDrum(kit, scene, [0, 0], 38, 47, 18, 11);
  rockDrum(kit, scene, [-4, 34], 44, 52, 18, 23);
  kit.box(scene, [1400, 18, 700], 0x8b7b69, [0, -18, 420]);
  const r0 = rng(3);
  for (let n = 0; n < 70; n++) {                                     // boulders along the waterline
    const a = r0() * Math.PI * 2, rr = 44 + r0() * 8;
    let x = Math.cos(a) * rr, z = Math.sin(a) * rr - 4;
    if (n >= 40) { x = -600 + (n - 40) / 30 * 1200 + r0() * 20; z = 70 + r0() * 3; if (Math.abs(x) < 60) continue; }
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + r0() * 3.5, 0), kit.mat(0x7d6f60, { roughness: 1 }));
    b.position.set(x, SEA + 0.5, z); b.rotation.set(r0() * 3, r0() * 3, 0); b.castShadow = b.receiveShadow = true; scene.add(b);
  }
  // paving on the headland and square, grass and city inland
  kit.plane(scene, [1400, 660], P.grass, [0, 0.05, 400]);
  kit.box(scene, [1400, 0.1, 9], 0xd9cdb5, [0, 0, 74.5]);
  {
    const cells = [];
    for (let x = -48; x <= 48; x += 3) for (let z = -38; z <= 76; z += 3) if (Math.hypot(x, z) < 36 || Math.hypot(x + 4, z - 34) < 41) cells.push([x, z]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.85, 0.08, 2.85), kit.mat(0xffffff), cells.length), m4 = new THREE.Matrix4(), col = new THREE.Color(), rc = rng(21);
    cells.forEach(([x, z], i) => { m4.makeTranslation(x, 0.04, z); im.setMatrixAt(i, m4); col.setHex(((Math.round(x / 3) + Math.round(z / 3)) & 1) ? 0xd2c8b6 : 0xeee8dc).multiplyScalar(0.94 + rc() * 0.08); im.setColorAt(i, col); });
    im.receiveShadow = true; scene.add(im);
    const caps = [], rw = rng(33);
    for (let i = 0; i < 1400; i++) { const a = rw() * Math.PI * 2, r = 45 + Math.pow(rw(), 0.7) * 420, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 62) continue; caps.push([x, z, rw()]); }
    const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 0.06, 0.6), kit.mat(0xe6f4fa), caps.length);
    caps.forEach(([x, z, r], i) => { m4.makeRotationY(r * 0.6).setPosition(x, SEA + 0.03, z); wm.setMatrixAt(i, m4); });
    scene.add(wm);
  }
  kit.box(scene, [1400, 0.1, 12], 0x55595e, [0, 0, 100]);                // coast road
  const city = kit.city(scene, [-520, 130, 520, 520], { seed: 5, minH: 8, maxH: 55, cell: 26, fill: 0.75 });
  const rT = rng(8);
    for (let n = 0; n < 80; n++) palm(kit, scene, [-420 + n * 5.2 + rT() * 2, 0, 80 + rT() * 12], 0.8 + rT() * 0.6, n + 3);
  for (let n = 0; n < 30; n++) palm(kit, scene, [60 + n * 9 + rT() * 3, 0, 80 + rT() * 12], 0.8 + rT() * 0.6, n + 90);
  for (let x = -420; x < -30; x += 6) { kit.rod(scene, [x, 0, 74], [x, 4.5, 74], 0.12, 0x3a3f47); kit.box(scene, [0.9, 0.3, 0.5], 0xfff3c4, [x, 4.5, 74]); }
  const promCrowd = kit.crowd(scene, 70, [-420, 72, -40, 78], 0, 12);
  const cars = [];
  for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 0.05, 97 + (n % 2) * 5], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0), x0: n * 67, v: n % 2 ? -14 : 12 });
  on(t => cars.forEach(o => { o.c.position.x = -500 + (((o.x0 + o.v * t) % 1000) + 1000) % 1000; }));

  // Rio across the bay: shore, city, Sugarloaf and hills
  kit.box(scene, [2600, 12, 700], 0x8f9a7a, [0, SEA - 2, -1050]);
  const rio = kit.city(scene, [-560, -780, 420, -720], { seed: 9, minH: 14, maxH: 90, cell: 28, fill: 0.85 }); rio.position.y = SEA + 10;
  const sugar = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), kit.mat(0x7f8277, { roughness: 1 })); sugar.scale.set(48, 150, 52); sugar.position.set(-300, SEA, -640); sugar.castShadow = true; scene.add(sugar);
  const urca = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), kit.mat(0x6f8a5c)); urca.scale.set(60, 70, 50); urca.position.set(-210, SEA, -660); scene.add(urca);
  for (let n = 0; n < 9; n++) { const h = 160 + (n * 53) % 170; const c = new THREE.Mesh(new THREE.ConeGeometry(150 + (n * 31) % 90, h, 7), kit.mat(0x6c8a58)); c.position.set(-800 + n * 200, SEA + h / 2 - 8, -980 - (n % 3) * 70); scene.add(c); }

  // boats on the bay
  const boats = [];
  for (let n = 0; n < 10; n++) {
    const g = sailboat(kit, scene, 7 + (n % 3) * 2, [0xffffff, 0x4f8fd6, 0xe86a5c][n % 3]);
    boats.push({ g, z: [-70, -95, -130, -160, -210, -260, -60, -120, -300, -85][n], v: [8, -7, 6, -9, 7, -5, -8, 9, 6, 7][n], x0: n * 97 });
  }
  on(t => boats.forEach(b => { const x = -420 + (((b.x0 + b.v * t) % 840) + 840) % 840; b.g.position.set(x, SEA + 0.6, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.x = Math.sin(t * 2 + b.x0) * 0.04; }));

  // people strolling on the headland and square
  const strollers = [];
  for (let n = 0; n < 46; n++) {
    const p = kit.person(scene, [0, 0, 0]);
    strollers.push({ p, r: 19 + (n * 7.3) % 15, a0: n * 0.77, w: (n % 2 ? 1 : -1) * (0.05 + (n % 5) * 0.012) });
  }

  // ---------------- the museum ----------------
  const WHITE = 0xf6f4ee;
  const STEM_R = 4.5;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(STEM_R, STEM_R, 4.2, 40), kit.mat(WHITE)); stem.position.y = 2.1; stem.castShadow = stem.receiveShadow = true; scene.add(stem);
  const bowl = new THREE.Group(); scene.add(bowl);
  const prof = [[STEM_R - 0.05, 3.6], [6, 3.85], [8, 4.35], [11, 5.1], [14, 6.0], [17, 7.0], [19.5, 8.0], [21.8, 9.1], [23.4, 10.0], [24.1, 10.5]];
  const shell = lathe(kit, bowl, prof, WHITE);
  const glassMat = kit.mat(0x34505f, { unique: true, transparent: true, opacity: 0.5, roughness: 0.2, metalness: 0.2, emissive: 0x9fd8ff, emissiveIntensity: 0 });
  glassMat.depthWrite = false;
  const glass = lathe(kit, bowl, [[24.1, 10.5], [24.7, 12.1], [25.3, 13.8]], 0, { material: glassMat, cast: false });
  const mullMat = kit.mat(0xffffff, { unique: true });
  for (let n = 0; n < 48; n++) { const a = n / 48 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); kit.rod(bowl, [24.05 * c, 10.45, 24.05 * s], [25.3 * c, 13.85, 25.3 * s], 0.1, 0, { material: mullMat }); }
  const roof = new THREE.Group(); bowl.add(roof);
  lathe(kit, roof, [[25.3, 13.8], [25.4, 14.4], [24.6, 15.0], [21, 15.7], [12, 16.0], [0, 16.05]], WHITE, { cast: false });
  // gallery floor + interior
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(24.0, 24.0, 0.3, 48), kit.mat(0xd9d6cf)); floor.position.y = 10.2; floor.receiveShadow = true; bowl.add(floor);
  const FY = 10.35;
  {   // gallery floor: checker of light and dark stone with a dark border ring; ceiling: coffer grid
    const m4 = new THREE.Matrix4(), col = new THREE.Color(), cells = [];
    for (let x = -22.4; x <= 22.4; x += 1.6) for (let z = -22.4; z <= 22.4; z += 1.6) if (Math.hypot(x, z) < 22.6) cells.push([x, z]);
    const fl = new THREE.InstancedMesh(new THREE.BoxGeometry(1.56, 0.04, 1.56), kit.mat(0xffffff), cells.length);
    cells.forEach(([x, z], i) => { m4.makeTranslation(x, FY - 0.0, z); fl.setMatrixAt(i, m4); col.setHex(((Math.round(x / 1.6) + Math.round(z / 1.6)) & 1) ? 0x8f877a : 0xf2efe8); fl.setColorAt(i, col); });
    fl.receiveShadow = true; bowl.add(fl);
    const ring = new THREE.Mesh(new THREE.RingGeometry(22.7, 23.9, 64), kit.mat(0x4a4540)); ring.rotation.x = -Math.PI / 2; ring.position.y = FY + 0.03; bowl.add(ring);
    const cof = [];
    for (let x = -21; x <= 21; x += 3) for (let z = -21; z <= 21; z += 3) if (Math.hypot(x, z) < 22 && Math.hypot(x, z) > 5.5) cof.push([x, z]);
    const cm = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.5, 2.3), kit.mat(0x8c867c), cof.length);
    cof.forEach(([x, z], i) => { m4.makeTranslation(x, 15.05, z); cm.setMatrixAt(i, m4); });
    roof.add(cm);
    for (let x = -22.5; x <= 22.5; x += 3) { const h = Math.sqrt(Math.max(0, 23 * 23 - x * x)); if (h < 1) continue; kit.box(roof, [0.35, 0.35, 2 * h], 0xf4f1ea, [x - 1.5, 14.75, 0]); kit.box(roof, [2 * h, 0.35, 0.35], 0xf4f1ea, [0, 14.75, x - 1.5]); }
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 5.8, 32), kit.mat(0xf1efe9)); core.position.y = FY + 2.9; bowl.add(core);
  const artCols = [0xe8402f, 0x2f6fd6, 0xf2c14e, 0x2aa37a, 0x9b5fd1, 0xff8a3d, 0x1d2a3a, 0x6cc3d8];
  for (let n = 0; n < 8; n++) {
    const a = n / 8 * Math.PI * 2 + 0.2, g = new THREE.Group(); g.position.set(Math.cos(a) * 10.5, FY, Math.sin(a) * 10.5); g.rotation.y = -a + Math.PI / 2; bowl.add(g);
    kit.box(g, [5, 3.4, 0.3], 0xfbfaf6, [0, 0, 0]);
    for (const sd of [1, -1]) {
      kit.box(g, [2.2, 1.6, 0.06], artCols[n], [-1.3, 1.0, 0.18 * sd]);
      kit.box(g, [1.2, 1.1, 0.06], artCols[(n + 3) % 8], [1.5, 1.3, 0.18 * sd]);
    }
  }
  const inside = [];
  for (let n = 0; n < 22; n++) { const a = n * 0.29 + 1.0, rr = n % 3 ? 20.5 : 9; inside.push(kit.person(bowl, [Math.cos(a) * rr, FY, Math.sin(a) * rr])); }

  // the naive versions: big box, tiny hut
  const bigBox = kit.box(scene, [76, 20, 76], 0xcfc9be, [0, 0, -2]);
  const boxWin = new THREE.Group(); scene.add(boxWin);
  for (let l = 0; l < 4; l++) kit.box(boxWin, [76.2, 0.5, 76.2], 0xb9b2a5, [0, 3 + l * 4.5, -2]);
  const hut = new THREE.Group(); scene.add(hut);
  kit.box(hut, [8, 4.2, 8], 0xe9e2d4, [0, 0, 0]);
  kit.box(hut, [8.4, 0.4, 8.4], 0xcfc9be, [0, 4.2, 0]);
  kit.box(hut, [2.2, 1.5, 0.1], 0xe8402f, [0, 1.6, 4.02]);
  hut.position.y = 4.2;
  const hutGuy = kit.person(hut, [2.5, 0, 4.6]);

  // the red ramp
  const curve = new THREE.CatmullRomCurve3([[4, 0.05, 73], [-18, 1.5, 71], [-33, 3.6, 55], [-34, 5.6, 34], [-27, 6.9, 19], [-17.5, 7.55, 8]].map(p => V(p)));
  const RAMP_N = 90, rampSegs = [], RED = 0xc8343a;
  const rampMat = kit.mat(RED), parMat = kit.mat(0xa8282f);
  for (let i = 0; i < RAMP_N; i++) {
    const a = curve.getPointAt(i / RAMP_N), b = curve.getPointAt((i + 1) / RAMP_N), len = a.distanceTo(b) + 0.12;
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, len), rampMat); m.castShadow = m.receiveShadow = true;
    m.position.copy(a).add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, -0.28, 0)); m.lookAt(b.clone().add(new THREE.Vector3(0, -0.28, 0)));
    for (const sd of [1, -1]) { const pm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, len), parMat); pm.position.set(1.75 * sd, 0.75, 0); pm.castShadow = true; m.add(pm); }
    scene.add(m); rampSegs.push(m);
    if (i % 9 === 4 && a.y > 1.2) { const c = kit.rod(scene, [a.x, 0, a.z], [a.x, a.y - 0.5, a.z], 0.4, WHITE, { shadow: true }); m.userData.pier = c; }
  }
  const rampLen = curve.getLength();
  const rampWalkers = [];
  for (let n = 0; n < 18; n++) rampWalkers.push({ p: kit.person(scene, [0, 0, 0]), u0: n / 18, side: (n % 2 ? 0.8 : -0.8) });

  // reflecting pool (817 m² ≈ radius 16 m)
  const poolMat = kit.mat(0x5fb2d6, { unique: true, roughness: 0.15, metalness: 0.15 });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(16.1, 64), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.14; pool.receiveShadow = true; scene.add(pool);
  const poolRim = new THREE.Mesh(new THREE.TorusGeometry(16.2, 0.25, 6, 64), kit.mat(0xffffff)); poolRim.rotation.x = Math.PI / 2; poolRim.position.y = 0.15; scene.add(poolRim);
  const ripples = [];
  for (let n = 0; n < 5; n++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 4, 64), kit.mat(0xe8f6fc, { unique: true, transparent: true })); r.rotation.x = Math.PI / 2; r.position.y = 0.16; scene.add(r); ripples.push(r); }

  // dimension rods + labels
  const dimMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dim9 = kit.rod(scene, [-STEM_R, 1.8, STEM_R + 0.4], [STEM_R, 1.8, STEM_R + 0.4], 0.12, 0, { material: dimMat });
  const dim50 = kit.rod(scene, [-25.3, 17.2, 0], [25.3, 17.2, 0], 0.5, 0, { material: dimMat });
  const dim16 = kit.rod(scene, [30, 0, 8], [30, 16, 8], 0.3, 0, { material: dimMat });
  const L = (txt, pos, h, o) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblTiny = L('TINY SITE', [0, 24, 0], 7);
  const lbl9 = L('9 m', [0, 9.5, STEM_R + 0.4], 3.4);
  const lblRoom = L('ONE ROOM?', [0, 15, 0], 3.2);
  const lbl50 = L('50 m', [0, 25, 0], 11);
  const rampLblP = curve.getPointAt(0.93);
  const lbl98 = L('98 m RAMP', [rampLblP.x, rampLblP.y + 10, rampLblP.z], 5);
  const lbl60 = L('60 cm DEEP', [10, 8.5, 10], 3);
  const lblWin = L('WINDOW RIBBON', [0, 30, 0], 6);
  const lblView = L('VIEW INCLUDED', [-6, 17.2, -30], 2.4);
  const lbl16 = L('16 m', [30, 21, 8], 5);
  const lbl1996 = L('1996', [0, 28, 0], 9);
  const title = L('MAC NITERÓI', [0, 42, 0], 12);
  const sub = L('Niterói, Brazil · 1996', [0, 33.5, 0], 5.5);

  const bubView = kit.bubble(scene, 'View?', [4, 3.2, 52], 2.2); bubView.visible = false;
  const bubWall = kit.bubble(scene, 'Nice wall.', [-7, 4.4, 50], 2.2); bubWall.visible = false;
  const howGuys = kit.crowd(scene, 7, [6, 24, 13, 30], 0, 4);
  const bubHow = kit.bubble(scene, 'How?', [9, 3.4, 27], 2.0); bubHow.visible = false;

  // ---------------- Gus gag: the empty golden frame ----------------
  const FZ = -22.3, FCY = 11.9;
  const frame = new THREE.Group(); bowl.add(frame); frame.position.set(0, FCY, FZ);
  const GOLD = kit.mat(0xd6a531, { metalness: 0.5, roughness: 0.35 });
  for (const [w, h, x, y] of [[3.4, 0.24, 0, 1.2], [3.4, 0.24, 0, -1.2], [0.24, 2.64, -1.6, 0], [0.24, 2.64, 1.6, 0]]) kit.box(frame, [w, h, 0.18], 0, [x, y, 0], { material: GOLD, center: true });
  kit.rod(frame, [-1.3, 1.3, 0], [-0.4, 3.4, 0], 0.03, 0x333333); kit.rod(frame, [1.3, 1.3, 0], [0.4, 3.4, 0], 0.03, 0x333333);
  const gus = kit.pigeon(scene, 0.75); gus.visible = false;
  const fans = [];
  for (let n = 0; n < 6; n++) fans.push(kit.person(bowl, [2.4 + n * 0.55, FY, FZ + 0.3 + n * 0.12]));
  fans.forEach(f => (f.visible = false));
  const bubArt = kit.bubble(scene, 'My art!', [-2.2, FY + 1.9, FZ + 0.7], 0.75); bubArt.visible = false;
  const bubOoh = kit.bubble(scene, 'Ooh!', [2.8, FY + 2.5, FZ + 0.9], 0.75); bubOoh.visible = false;
  const bubHey = kit.bubble(scene, 'Hey!', [-2.2, FY + 1.6, FZ + 0.7], 0.7); bubHey.visible = false;
  // tall ship that sails through the framed view (direction from the shot's mid camera through the frame)
  const gagCamAt = u => { const a = lerp(-1.3, 0.85, u), r = lerp(6.6, 5.4, u); return V([Math.sin(a) * r, lerp(12.5, 11.9, u), FZ + Math.cos(a) * r]); };
  const gagMid = gagCamAt(0.8), fC = V([0, FCY, FZ]);
  const rayD = fC.clone().sub(gagMid).normalize();
  const shipBase = gagMid.clone().addScaledVector(rayD, 210);
  const ship = sailboat(kit, scene, 34, 0x7a4a2e, 0xffffff); ship.visible = false;
  const perp = new THREE.Vector3(-rayD.z, 0, rayD.x).normalize();

  // ---------------- ending Gus ----------------
  const GF = V([7.5, 0.08, 21.0]);
  const gusF = kit.pigeon(scene, 1.85); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); bubNext.visible = false;
  let finalCam = null;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { const v = t >= a && t < b; if (v) pop(o, t, a); else o.visible = false; };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    glassMat.emissiveIntensity = t >= T0(12) && t < T0(13) ? 0.5 * prog(t, T0(12) + 0.6, 0.8) : 0.15 * prog(t, T0(17), 2);

    // strollers (hidden while the big box is there and under it)
    strollers.forEach((s, n) => {
      const a = s.a0 + s.w * t, x = Math.cos(a) * s.r, z = Math.sin(a) * s.r;
      s.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, z); s.p.rotation.y = -a;
      s.p.visible = !(t >= T0(1) && t < T0(3) + 1.5 && Math.hypot(x, z + 2) < 54) && !(t >= T0(18) - 0.2 && Math.hypot(x - GF.x, z - GF.z) < 9) && !(t >= T0(14) && t < T0(16));
    });

    show(lblTiny, t, 2.9, T0(1));
    promCrowd.forEach((p, n) => { p.position.x = -420 + (((n * 5.5 + t * (n % 2 ? 1.6 : -1.4)) % 380) + 380) % 380; });
    // S1-S3 big box grows, then squeezes into the stem
    const grow = prog(t, T0(1) + 0.2, 1.4, ease.out), sq = prog(t, T0(3) + 0.3, 1.7, ease.inOut);
    const boxOn = t >= T0(1) && t < T0(3) + 2.0;
    bigBox.visible = boxWin.visible = boxOn;
    if (boxOn) {
      const sxz = lerp(1, 9 / 76, sq), sy = Math.max(0.01, grow * lerp(1, 4.2 / 20, sq));
      bigBox.scale.set(sxz, sy, sxz); boxWin.scale.set(sxz, sy, sxz);
      bigBox.position.set(0, 10 * sy, lerp(-2, 0, sq)); boxWin.position.set(0, 0, lerp(0, 2, sq));
    }
    stem.visible = t >= T0(3) + 1.95;
    dim9.visible = false; if (t >= T0(3) + 2 && t < T0(4)) kit.growRod(dim9, prog(t, T0(3) + 2, 0.5));
    show(lbl9, t, at(/^9$/, T0(3)) ?? T0(3) + 3.3, T0(4));

    // S4 tiny hut on the stem
    hut.visible = t >= T0(4) && t < T0(5) + 0.4;
    if (hut.visible) { const k = prog(t, T0(4), 0.5, ease.back); hut.scale.set(k, Math.max(0.01, k), k); hut.rotation.z = Math.sin((t - T0(4)) * 5) * 0.06; hut.rotation.x = Math.cos((t - T0(4)) * 4) * 0.04; hut.position.y = 4.2 + (1 - prog(t, T0(5), 0.4)) * 0 - prog(t, T0(5), 0.4) * 5; }
    hutGuy.rotation.y = Math.sin(t * 3) * 0.6;
    show(lblRoom, t, T0(4) + 0.8, T0(5));

    // S5 bowl blooms
    const bl = prog(t, T0(5) + 0.4, 1.8, ease.out);
    bowl.visible = t >= T0(5) + 0.4;
    bowl.scale.set(Math.max(0.01, lerp(0.15, 1, bl)), Math.max(0.01, lerp(0.3, 1, bl)), Math.max(0.01, lerp(0.15, 1, bl)));
    bowl.rotation.y = (1 - bl) * 1.2;
    // S6 50 m
    dim50.visible = false; if (t >= T0(6) && t < T0(7)) kit.growRod(dim50, prog(t, T0(6) + 0.2, 0.8));
    show(lbl50, t, at(/^50/, T0(6)) ?? T0(6) + 1, T0(7));

    // S2 bubbles, S8 how?
    show(bubView, t, T0(2) + 0.9, T0(3)); show(bubWall, t, T0(2) + 2.2, T0(3));
    howGuys.forEach((p, n) => { p.visible = t >= T0(8) && t < T0(10); p.rotation.x = -0.25; p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    show(bubHow, t, T0(8) + 0.8, T0(9) + 0.8);

    // S9 ramp draws itself
    const rk = t < T0(9) ? 0 : prog(t, T0(9) + 0.3, 2.6, ease.inOut);
    rampSegs.forEach((m, i) => { m.visible = i / RAMP_N < rk; if (m.userData.pier) m.userData.pier.visible = m.visible; });
    rampWalkers.forEach((w, n) => {
      const busy = t >= T0(16) ? 1 : 0, u = ((w.u0 + (t - T0(9)) * (0.03 + busy * 0.02)) % 1 + 1) % 1;
      const vis = t >= T0(9) + 2.6 && (n < 10 || busy || t >= T0(10));
      w.p.visible = vis && u < 0.97; if (!w.p.visible) return;
      const p = curve.getPointAt(u), tg = curve.getTangentAt(u), sd = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
      w.p.position.copy(p).addScaledVector(sd, w.side); w.p.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08;
    });
    show(lbl98, t, at(/^98/, T0(10)) ?? T0(10) + 0.3, T0(11));

    // S11 pool fills
    const pf = t < T0(11) ? 0 : prog(t, T0(11) + 0.2, 1.3, ease.out);
    pool.visible = pf > 0.01; pool.scale.setScalar(Math.max(0.01, pf)); poolRim.visible = pf > 0.99;
    ripples.forEach((r, n) => { const u = ((t * 0.25 + n / 5) % 1); r.visible = pf > 0.99 && t < T0(12); r.scale.setScalar(STEM_R + 0.3 + u * 11); r.material.opacity = 0.7 * (1 - u); });
    show(lbl60, t, at(/^60/, T0(11)) ?? T0(11) + 1.5, T0(11) + 3.6);

    // S12 roof lifts off
    const lift = t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.1, 1.0, ease.inOut) : 0;
    roof.position.y = lift * 16; roof.visible = lift < 0.98;
    show(lblWin, t, T0(12) + 1.0, T0(13));
    show(lblView, t, T0(13) + 1.0, T0(14));
    inside.forEach((p, n) => { p.visible = t >= T0(12); p.rotation.y = t * 0.3 + n; });

    // S14-S15 Gus and the frame
    const gOn = t >= T0(14) - 0.05 && t < T0(16);
    frame.visible = t >= T0(14) && t < T0(16);
    if (gOn) {
      gus.visible = true; unfold(gus);
      const k = prog(t, T0(14), 1.2, ease.out);
      const gx = -2.0, gz = FZ + 0.8;
      gus.position.set(lerp(gx + 4, gx, k), FY + lerp(3, 0, k), gz + lerp(5, 0, k));
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) fold(gus);
      const proud = t < T0(15) + 2.2;
      gus.rotation.set(0, proud ? -Math.PI / 2 + 0.35 + Math.sin(t * 3) * 0.12 : -Math.PI / 2 - 0.9, proud && k > 0.97 ? Math.sin(t * 6) * 0.06 : 0);
      frame.position.y = FCY + (1 - k) * 3; frame.rotation.z = Math.sin(t * 2) * 0.02 * (1 - k * 0.5);
    } else gus.visible = false;
    show(bubArt, t, T0(14) + 1.6, T0(15));
    fans.forEach((f, n) => { f.visible = t >= T0(15) + n * 0.12 && t < T0(16); if (!f.visible) return; const k = prog(t, T0(15) + n * 0.12, 0.6, ease.out); f.position.z = FZ + 0.3 + n * 0.12 + (1 - k) * 3; f.position.x = 2.4 + n * 0.55; f.position.y = FY + (t > T0(15) + 2.0 ? Math.abs(Math.sin(t * 9 + n)) * 0.25 : 0); f.rotation.y = t > T0(15) + 2.0 ? Math.sin(t * 7 + n) * 0.3 : 0; });
    ship.visible = t >= T0(15) && t < T0(16);
    if (ship.visible) { const k = prog(t, T0(15) + 0.3, D(15) + 0.2, ease.linear); const p = shipBase.clone().addScaledVector(perp, lerp(-70, 55, k)); ship.position.set(p.x, SEA + 0.8, p.z); ship.rotation.y = Math.atan2(-perp.z, perp.x); }
    show(bubOoh, t, T0(15) + 1.9, T0(16)); show(bubHey, t, T0(15) + 2.8, T0(16));

    // S16 finale numbers
    dim16.visible = false; if (t >= T0(16) && t < T0(17)) kit.growRod(dim16, prog(t, (at(/^16/, T0(16)) ?? T0(16) + 4) - 0.3, 0.5));
    const t96 = at(/^1996/, T0(16)) ?? T0(16) + 2.6, t16 = at(/^16/, T0(16)) ?? T0(16) + 4.6;
    show(lbl1996, t, t96, t16 - 0.1); show(lbl16, t, t16, T0(17));

    // S17 titles
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.2, T0(18));

    // S18 ending Gus
    gusF.visible = t >= T0(18) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(18), 0.9, ease.out);
      gusF.position.set(GF.x + lerp(-6, 0, k), GF.y + lerp(6, 0, k), GF.z + lerp(-3, 0, k));
      const cp = finalCam ? V(finalCam(t, clamp((t - T0(18)) / D(18))).pos) : camera.position;
      gusF.rotation.set(0, Math.atan2(-(cp.z - GF.z), cp.x - GF.x) + 1.25 + Math.sin(t * 2.2) * 0.05, 0);
      unfold(gusF); gusF.userData.flap(t, k < 0.97); if (k >= 0.97) fold(gusF);
      const fc = finalCam ? finalCam(t, clamp((t - T0(18)) / D(18))) : null;
      const cr = fc ? V(fc.look).sub(V(fc.pos)).cross(new THREE.Vector3(0, 1, 0)).normalize() : new THREE.Vector3(1, 0, 0);
      const b = GF.clone().addScaledVector(cr, 1.8); bubNext.position.set(b.x, GF.y + 2.5, b.z);
    }
    show(bubNext, t, T0(18) + 0.9, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.5 }));
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const orbitF = (c, r0, r1, a0, a1, h0, h1, ly0, ly1 = ly0) => (t, u) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, u); return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, u), c[2] + Math.cos(a) * r], look: [c[0], c[1] + lerp(ly0, ly1, u), c[2]] }; };
  dir
    // S0 hook: race along the palm promenade, then swing out to the headland
    .follow(0, (t, u) => {
      const k = sm(0.62, 1, u), x = lerp(-410, -70, Math.min(1, u / 0.8)) + 30 * k;
      const pos = [x, lerp(3.4, 16, k), lerp(77.2, 48, k)];
      const look = [lerp(x + 40, 0, k), lerp(-2.5, 4, k), lerp(70, 0, k)];
      return { pos, look };
    }, 62)
    // S1 big box grows: swing round it from the bay
    .follow(T0(1), orbitF([0, 0, 0], 74, 62, -1.9, -3.7, 1, 22, 8), 58)
    // S2 from the square: a wall
    .follow(T0(2), (t, u) => ({ pos: [lerp(16, -10, u), 2.4, lerp(60, 56, u)], look: [lerp(6, -6, u), 7, 20] }), 56)
    // S3 squeeze into a stem
    .follow(T0(3), orbitF([0, 0, 0], 58, 20, 0.9, -0.5, 22, 6, 4), 54)
    // S4 tiny hut wobbles
    .follow(T0(4), orbitF([0, 0, 0], 17, 12.5, -0.2, 2.0, 4, 9, 6), 56)
    // S5-S6 the bowl blooms, then the 50 m rim
    .follow(T0(5), orbitF([0, 0, 0], 34, 76, -1.3, 0.9, 2, 22, 9, 11), 56)
    // S7 under the bowl, view slides out underneath
    .follow(T0(7), (t, u) => ({ pos: [lerp(28, -14, u), lerp(1.8, 1.6, u), lerp(17, -22, u)], look: [lerp(-4, -40, u), lerp(4, 1, u), lerp(-24, -90, u)] }), 58)
    // S8 how do you get up?
    .follow(T0(8), orbitF([9, 0, 27], 11, 8, 0.2, 1.6, 1.2, 1.6, 6), 58)
    // S9 the ramp draws itself
    .follow(T0(9), orbitF([-12, 0, 42], 58, 42, 0.2, -1.1, 32, 18, 3), 56)
    // S10 ride along the ramp
    .follow(T0(10), (t, u) => {
      const uu = lerp(0.04, 0.86, u), p = curve.getPointAt(uu), tg = curve.getTangentAt(uu), sd = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
      const pos = p.clone().addScaledVector(sd, 3.4).add(new THREE.Vector3(0, 2.6, 0)), look = curve.getPointAt(Math.min(1, uu + 0.14)).lerp(V([0, 9, 0]), 0.35).add(new THREE.Vector3(0, 1.2, 0));
      return { pos: pos.toArray(), look: look.toArray() };
    }, 60)
    // S11 pool fills, camera rises like a flower stem
    .follow(T0(11), orbitF([0, 0, 0], 22, 31, 0.2, 1.7, 0.8, 14, 2, 10), 56)
    // S12 roof lifts, look down into the gallery
    .follow(T0(12), orbitF([0, 0, 0], 40, 29, 0.2, 1.9, 48, 36, 9), 56)
    // S13 inside, looking out at the bay
    .follow(T0(13), (t, u) => ({ pos: [lerp(11, -9, u), 12.2, lerp(-11.5, -17, u)], look: [lerp(-24, -60, u), lerp(9, 4, u), lerp(-70, -140, u)] }), 58)
    // S14-S15 Gus' masterpiece
    .follow(T0(14), (t, u) => ({ pos: gagCamAt(u).toArray(), look: [lerp(-0.9, 0.3, u), 11.35, FZ] }), 56)
    // S16 grand finale: rise alongside
    .follow(T0(16), orbitF([0, 0, 0], 58, 46, 0.1, 1.9, 1, 28, 10), 56)
    // S17 golden hero from the bay
    .follow(T0(17), orbitF([0, 0, 0], 66, 54, -1.7, -3.0, 1, 12, 15, 16), 56)
    // S18 Gus by the pool, camera moves in alongside
    .follow(T0(18), finalCam = (t, u) => {
      const a = lerp(1.15, 0.05, u), r = lerp(13.9, 12.7, u);
      const pos = [GF.x + Math.sin(a) * r, GF.y + lerp(3.0, 2.8, u), GF.z + Math.cos(a) * r];
      return { pos, look: [GF.x, GF.y + 5.7, GF.z] };
    });

  const nums = [/^9$/, /^50/, /^98/, /^60/, /^1996/, /^16/].map(re => at(re)).filter(x => x != null);
  dir.punch([T0(2), T0(5) + 0.4, T0(15) + 1.9, T0(17) + 0.6, ...nums].map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.9, T0(4) + 0.8, T0(12) + 1.0, T0(13) + 1.0, T0(14) + 1.6, T0(15) + 1.9, T0(17) + 0.6, T0(18) + 0.9, ...nums].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.5, type: 'thud' }, { t: T0(5) + 2.0, type: 'ding' }, { t: T0(9) + 2.9, type: 'ding' }, { t: T0(15) + 2.8, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`niteroi: ramp ${rampLen.toFixed(0)} m`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
