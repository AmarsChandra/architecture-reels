// Palm Jumeirah — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: island of sand and rock. Desert sand off the beach (fails: smooth round grains wash away) -> dredged sea sand ->
// rainbowing guided by satellites grows trunk + 16 fronds -> waves eat fronds -> crescent rock breakwater (crane, GPS, diver)
// -> stagnant lagoon -> two gaps flush it -> vibro-compaction rigs (Gus gets shaken) -> villas and beaches -> golden reveal.
import { withFollow, bandGuard, hud, inst, flatMat, stripGeo, dredger, dumpTruck, rig, satellite, palms, rodGeo, setRodInst } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const norm = w => String(w).toLowerCase().replace(/[^\da-z]/g, '');
  const at = (re, after = 0, fb = null) => { const w = (words || []).find(w => w.s >= after - 0.05 && re.test(norm(w.w))); return w ? w.s : fb; };
  const between = (t, a, b) => t >= a && t < b;

  // ---------------- materials ----------------
  const mSand = flatMat(kit, 0xead9ae), mWet = flatMat(kit, 0xd8c08e), mDesert = flatMat(kit, 0xe39a52);
  const mRock = flatMat(kit, 0x8f8a84), mRock2 = flatMat(kit, 0xa49e95), mCore = flatMat(kit, 0x7c776f);
  const mRoad = flatMat(kit, 0x5d6166), mWhite = flatMat(kit, 0xf6f2ea), mRoof = flatMat(kit, 0xc8643f), mPool = flatMat(kit, 0x47b7e0, { roughness: 0.3 });

  // ---------------- sea, shore and city ----------------
  const sea = kit.water(scene, [5000, 5000], [0, 0, 0]);
  const SHORE = 250;
  kit.box(scene, [3200, 1.4, 50], 0, [0, -0.4, SHORE + 25], { material: mSand });                 // beach, top y=1
  kit.box(scene, [3200, 1.0, 1000], 0x9a9184, [0, 0, SHORE + 550]);                              // city ground
  kit.box(scene, [3200, 0.2, 10], 0, [0, 1.0, SHORE + 58], { material: mRoad });                   // coast road
  const rC = rng(31), cityA = [], cityB = [];
  for (let x = -1000; x < 1000; x += 26) for (let z = SHORE + 72; z < SHORE + 760; z += 26) {
    if (rC() > 0.7) continue;
    const marina = (x < -120 && x > -560 && z < SHORE + 190) || (x > 160 && x < 460 && z < SHORE + 150);
    const h = marina ? 60 + Math.pow(rC(), 1.3) * 170 : 10 + Math.pow(rC(), 2.2) * 60;
    const w = 12 + rC() * 9, d = 12 + rC() * 9;
    (rC() > 0.5 ? cityA : cityB).push({ p: [x, 1 + h / 2, z], s: [w, h, d] });
  }
  const ub = new THREE.BoxGeometry(1, 1, 1);
  inst(scene, ub, flatMat(kit, 0xc8ced5), cityA); inst(scene, ub, flatMat(kit, 0xaeb8c4), cityB);
  // coast-road traffic
  const coastCars = [];
  for (let n = 0; n < 26; n++) coastCars.push({ g: kit.car(scene, [0, 1.1, 0], P.cars[n % P.cars.length]), x0: n * 61, v: n % 2 ? 14 : -12, z: SHORE + (n % 2 ? 55 : 61) });
  // beach crowd (both sides of where the trunk lands)
  const beachFolk = [];
  const rB = rng(12);
  for (let n = 0; n < 170; n++) { const side = n % 2 ? 1 : -1; const p = kit.person(scene, [side * (24 + rB() * 110), 1, SHORE + 6 + rB() * 30]); beachFolk.push({ p, x0: p.position.x, ph: rB() * 6, v: (rB() - 0.5) * 2.4 }); }
  { const tw = [], rW = rng(8); for (let n = 0; n < 160; n++) { const side = n % 2 ? 1 : -1; tw.push({ p: [side * (22 + rW() * 120), 1.02, SHORE + 5 + rW() * 34], s: [1.2, 0.05, 2.2], r: rW() * 3, c: [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][n % 6] }); } inst(scene, ub, kit.mat(0xffffff), tw, false); }
  const umb = [];
  for (let n = 0; n < 22; n++) { const side = n % 2 ? 1 : -1, x = side * (30 + (n * 9.7) % 100), z = SHORE + 10 + (n * 7.3) % 22;
    kit.rod(scene, [x, 1, z], [x, 4, z], 0.08, 0xdddddd); const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 0.9, 8), flatMat(kit, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff][n % 4])); c.position.set(x, 4.2, z); c.castShadow = true; scene.add(c); umb.push(c); }
  // small boats off the beach (hook detail) + lagoon boats later
  const boats = [];
  const boat = (col) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [6, 1.2, 2.4], col, [0, -0.4, 0]); kit.box(g, [2.2, 1.2, 2], 0xf4f1ea, [-0.8, 0.8, 0]); const wk = kit.box(g, [10, 0.06, 1.8], 0xffffff, [-8, 0.02, 0]); wk.castShadow = false; return g; };
  for (let n = 0; n < 10; n++) boats.push({ g: boat([0xffffff, 0xe86a5c, 0x4f8fd6][n % 3]), x0: n * 83, v: n % 2 ? 11 : -9, z: SHORE - 22 - (n % 4) * 16 });

  // ---------------- palm geometry ----------------
  const A = 0.3, FW = 14, TW = 32, TRUNK_L = 405, TIPZ = SHORE + 5 - TRUNK_L;
  const LEN = [70, 100, 120, 132, 135, 128, 110, 80];
  const fronds = [];
  const phiOf = s => (s > 0 ? A : Math.PI - A);
  const fw = (i, s, u, v = 0, y = 0) => { const ph = phiOf(s), bx = s * TW / 2, bz = 30 - i * 24; return V3(bx + u * Math.cos(ph) + v * Math.sin(ph), y, bz - u * Math.sin(ph) + v * Math.cos(ph)); };
  for (let i = 0; i < 8; i++) for (const s of [1, -1]) {
    const g = new THREE.Group(); scene.add(g); g.position.copy(fw(i, s, 0)); g.rotation.y = phiOf(s);
    const body = new THREE.Mesh(stripGeo(LEN[i] + 4, FW, 14, 2), mSand); body.position.x = -4; body.castShadow = body.receiveShadow = true; g.add(body);
    const rim = new THREE.Mesh(stripGeo(LEN[i] + 5.5, FW + 3, 1.9, 0.15), mWet); rim.position.x = -5; rim.receiveShadow = true; g.add(rim);
    g.scale.x = 0.001; g.visible = false;
    fronds.push({ g, i, s, L: LEN[i], w: i >> 1 });
  }
  const FR = (i, s) => fronds.find(f => f.i === i && f.s === s);
  // trunk (local +x -> world -z) and crown
  const trunk = new THREE.Group(); scene.add(trunk); trunk.position.set(0, 0, SHORE + 5); trunk.rotation.y = Math.PI / 2;
  { const b = new THREE.Mesh(stripGeo(TRUNK_L, TW, 14, 2), mSand); b.castShadow = b.receiveShadow = true; trunk.add(b);
    const r = new THREE.Mesh(stripGeo(TRUNK_L + 2, TW + 3.5, 1.9, 0.15), mWet); r.receiveShadow = true; trunk.add(r); }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 14, 28), mSand); crown.position.set(0, -5, TIPZ); crown.castShadow = crown.receiveShadow = true; scene.add(crown);

  // blueprint outline (hook)
  const bpMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.7 });
  const bp = [];
  bp.push(kit.rod(scene, [0, 0.3, SHORE], [0, 0.3, TIPZ], 1.2, 0, { material: bpMat }));
  for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const a = fw(i, s, 0, 0, 0.3), b = fw(i, s, LEN[i], 0, 0.3); bp.push(kit.rod(scene, [a.x, a.y, a.z], [b.x, b.y, b.z], 1.0, 0, { material: bpMat })); }
  const CZ = -40, R = 235, TH = 1.955;
  const cp = (th, r = R, y = 0) => V3(Math.sin(th) * r, y, CZ - Math.cos(th) * r);
  for (let k = 0; k < 40; k++) { const a = cp(-TH + 2 * TH * k / 40, R, 0.3), b = cp(-TH + 2 * TH * (k + 1) / 40, R, 0.3); bp.push(kit.rod(scene, [a.x, a.y, a.z], [b.x, b.y, b.z], 1.2, 0, { material: bpMat })); }
  bp.forEach(m => kit.growRod(m, 0));

  // ---------------- naive version: trucks tip desert sand ----------------
  const NX = -150;
  const trucks = [0, 1, 2].map(k => { const tr = dumpTruck(kit, scene, [0xf2b632, 0xe86a5c, 0x4f8fd6][k]); tr.position.set(NX - 16 + k * 16, 1, SHORE + 8); tr.rotation.y = -Math.PI / 2; return tr; });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), mDesert); mound.position.set(NX, -0.6, SHORE - 6); mound.castShadow = mound.receiveShadow = true; scene.add(mound);
  const pourMat = mDesert, pour = [];
  for (let k = 0; k < 45; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), pourMat); scene.add(m); pour.push(m); }
  const lapRings = [];
  const ringMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8 });
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 40), ringMat); m.rotation.x = -Math.PI / 2; scene.add(m); lapRings.push(m); }

  // ---------------- macro tank: round desert grains ----------------
  const MX = 1500, MZ = 1500;
  const tank = new THREE.Group(); tank.position.set(MX, 0, MZ); scene.add(tank);
  kit.box(tank, [80, 1, 80], 0, [0, 0, 0], { material: flatMat(kit, 0xc9b48a) });
  const wallMat = kit.mat(0x2f6f9c, { unique: true }), wallMat2 = kit.mat(0x3a82b2, { unique: true });
  for (const [sz, p, m] of [[[80, 40, 1], [0, 0, -30], wallMat], [[1, 40, 80], [-30, 0, 0], wallMat2], [[1, 40, 80], [30, 0, 0], wallMat2], [[80, 40, 1], [0, 0, 40], wallMat]]) { const w = kit.box(tank, sz, 0, p, { material: m }); w.castShadow = false; }
  const grains = [], rG = rng(77);
  const gGeo = new THREE.IcosahedronGeometry(1.0, 1);
  for (let lay = 0; lay < 5; lay++) { const n = [20, 13, 8, 4, 1][lay], rr = [4.6, 3.4, 2.3, 1.2, 0][lay];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + lay; const r0 = rr * (0.6 + rG() * 0.45);
      const m = new THREE.Mesh(gGeo, flatMat(kit, [0xe39a52, 0xd98d48, 0xeaa863, 0xcf8442][k % 4])); m.castShadow = true; tank.add(m);
      grains.push({ m, p0: V3(Math.cos(a) * r0, 2.0 + lay * 1.6, Math.sin(a) * r0), a: a + (rG() - 0.5) * 0.6, d: 3 + rG() * 7 + lay * 1.5, dl: rG() * 0.8 }); } }
  const bubbles = [];
  for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), kit.mat(0xeaf6ff, { unique: true, transparent: true, opacity: 0.8 })); tank.add(m); bubbles.push({ m, x: (rG() - 0.5) * 36, z: -20 + rG() * 30, ph: rG(), v: 1.5 + rG() * 1.5 }); }
  const streaks = [];
  for (let k = 0; k < 18; k++) { const m = kit.box(tank, [3.5, 0.08, 0.08], 0xdff3ff, [0, 0, 0]); m.castShadow = false; streaks.push({ m, y: 1 + rG() * 9, z: -18 + rG() * 26, ph: rG() * 60, v: 6 + rG() * 5 }); }

  // ---------------- dredgers ----------------
  const D4 = dredger(kit, scene, 0xd8473a);                 // S4 hero, sea sand
  const wake4 = []; for (let k = 0; k < 8; k++) { const m = kit.box(scene, [6, 0.08, 4 + k * 0.8], 0xffffff, [0, 0.05, 0]); m.castShadow = false; wake4.push(m); }
  const wakeS = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.1, 0.5), kit.mat(0xffffff), 70); wakeS.castShadow = false; scene.add(wakeS);
  const D0 = dredger(kit, scene, 0x2f6fb0); D0.rotation.y = -Math.PI / 2;    // builds the trunk, bow toward +z
  const fShips = fronds.map((f, n) => { const sh = dredger(kit, scene, [0xd8473a, 0x2f6fb0, 0xe0a030, 0x3a9a6a][n % 4]); sh.rotation.y = phiOf(f.s) + Math.PI; sh.visible = false; return sh; });
  const allShips = [D0, ...fShips];
  const SPP = 30, spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.75, 0), mSand, allShips.length * SPP); spray.castShadow = true; scene.add(spray);
  const rS = rng(4), sprayJ = []; for (let k = 0; k < allShips.length * SPP; k++) sprayJ.push([(rS() - 0.5) * 2.4, (rS() - 0.5) * 2.4, rS() * 0.6 + 0.7]);
  const sat = satellite(kit, scene); sat.visible = false;
  const beams = new THREE.InstancedMesh(rodGeo(0.35), kit.mat(0x9fe7ff, { unique: true, emissive: 0x58d0ff, emissiveIntensity: 1.2, transparent: true, opacity: 0.55 }), 17); beams.castShadow = false; scene.add(beams);

  // ---------------- big waves (S8) ----------------
  const bigWaves = [];
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 46, 10, 1, false, 0, Math.PI), kit.mat(0x5aa3c8, { unique: true })); body.rotation.z = Math.PI / 2; body.rotation.y = 0; g.add(body);
    const crest = kit.box(g, [46, 0.7, 1.8], 0xffffff, [0, 2.2, 0.6]); crest.castShadow = false; bigWaves.push(g); g.visible = false; }
  const splash = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), k % 3 ? kit.mat(0xffffff) : mSand); scene.add(m); splash.push({ m, a: rS() * Math.PI * 2, v: 4 + rS() * 6, up: 6 + rS() * 8, ph: rS() }); }

  // ---------------- crescent breakwater ----------------
  const GAPS = [-0.96, 0.96], GW = 0.055;
  const part = th => (th < GAPS[0] - GW ? 0 : th < GAPS[0] + GW ? 1 : th < GAPS[1] - GW ? 2 : th < GAPS[1] + GW ? 3 : 4);
  const rockL = [[], [], [], [], []], coreL = [[], [], [], [], []], rR = rng(55);
  for (let th = -TH; th <= TH; th += 0.0068) {
    const pi = part(th);
    const c = cp(th, R, 0); coreL[pi].push({ p: [c.x, -0.2, c.z], s: [1.7, 3.6, 13], r: -th, th });
    for (const [off, y] of [[-6.2, 0.4], [-2.4, 1.9], [2.0, 2.1], [6.0, 0.5]]) {
      const q = cp(th + (rR() - 0.5) * 0.004, R + off + (rR() - 0.5) * 0.8, y + rR() * 0.5), s = 1.5 + rR() * 0.9;
      rockL[pi].push({ p: [q.x, q.y, q.z], s: [s, s * (0.7 + rR() * 0.3), s], r: rR() * 6, rx: rR() * 3, th, c: rR() < 0.5 ? 0x938e87 : rR() < 0.5 ? 0xa49e95 : 0x857f77 });
    }
  }
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const crescent = new THREE.Group(); scene.add(crescent);
  const parts = [0, 1, 2, 3, 4].map(pi => { const g = new THREE.Group(); crescent.add(g);
    const rk = inst(g, rockGeo, mRock2, rockL[pi]), co = inst(g, ub, mCore, coreL[pi]);
    return { g, rk, co, rth: rockL[pi].map(o => o.th), cth: coreL[pi].map(o => o.th) }; });
  const countBelow = (arr, th) => { let n = 0; while (n < arr.length && arr[n] <= th) n++; return n; };
  // barge at the building front + falling boulders
  const barge = new THREE.Group(); scene.add(barge);
  kit.box(barge, [24, 2.2, 10], 0x5d6670, [0, -1.2, 0]); kit.box(barge, [24.4, 0.4, 10.4], 0, [0, 1.0, 0], { material: flatMat(kit, 0xe0a030) });
  for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(rockGeo, mRock); m.position.set(-7 + (k % 5) * 3, 2.2 + Math.floor(k / 5) * 1.4, (k % 2 ? 1.6 : -1.6)); m.scale.setScalar(1.4); m.castShadow = true; barge.add(m); }
  kit.box(barge, [3, 3, 3], 0xf2b632, [8, 1.2, 0]); const bjib = kit.rod(barge, [8, 3.6, 0], [2, 13, 9], 0.3, 0xf2b632);
  const dropRocks = []; for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(rockGeo, mRock); m.scale.setScalar(1.6); m.castShadow = true; scene.add(m); dropRocks.push(m); }

  // ---------------- S11: crane, boulder, diver ----------------
  const THC = -0.42;
  const cr = new THREE.Group(); scene.add(cr); { const p = cp(THC, R + 3.5, 3.2); cr.position.copy(p); cr.rotation.y = -THC; }
  kit.box(cr, [8, 1.4, 1.6], 0x2d3238, [0, 0, -2.4]); kit.box(cr, [8, 1.4, 1.6], 0x2d3238, [0, 0, 2.4]);
  kit.box(cr, [6, 2.6, 5], 0xf2b632, [0, 1.4, 0]); kit.box(cr, [2.2, 2.4, 2], 0xf2b632, [2, 4, 1.6]);
  // jib points toward the lagoon (local -z after rotation = toward the island centre)
  const jibTipL = V3(0, 20, 7.7);
  kit.rod(cr, [0, 3.4, 0], [jibTipL.x, jibTipL.y, jibTipL.z], 0.45, 0xf2b632);
  kit.rod(cr, [-0.8, 3.4, 0.6], [jibTipL.x, jibTipL.y, jibTipL.z], 0.15, 0xf2b632);
  const crCable = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0x222222);
  const boulder = new THREE.Mesh(rockGeo, mRock); boulder.scale.set(2.4, 2.0, 2.2); boulder.castShadow = true; scene.add(boulder);
  const boulderRest = cp(THC, R - 4.2, 3.4);
  const diver = new THREE.Group(); scene.add(diver);
  { const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), kit.mat(0x161616)); head.position.y = 0.25; diver.add(head);
    kit.box(diver, [0.7, 0.28, 0.2], 0x7fd3ff, [0, 0.2, 0.38]); kit.rod(diver, [0.3, 0.2, 0.2], [0.35, 1.2, 0.1], 0.06, 0xf2b632);
    const tankM = kit.box(diver, [0.5, 0.25, 1.2], 0xe8e8e8, [0, -0.05, -0.6]); }
  const diverBub = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), kit.mat(0xffffff)); scene.add(m); diverBub.push(m); }
  const ripple = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 36), ringMat); m.rotation.x = -Math.PI / 2; scene.add(m); ripple.push(m); }

  // ---------------- lagoon: stagnant tint, algae, flushing flow ----------------
  const lagShape = new THREE.Shape();
  for (let k = 0; k <= 60; k++) { const p = cp(-TH + 2 * TH * k / 60, R - 7); k ? lagShape.lineTo(p.x, -p.z) : lagShape.moveTo(p.x, -p.z); }
  lagShape.closePath();
  const lagGeo = new THREE.ShapeGeometry(lagShape, 4); lagGeo.rotateX(-Math.PI / 2);
  const lagMat = kit.mat(P.water, { unique: true, roughness: 0.35, metalness: 0.1 }); const cSea = new THREE.Color(P.water), cMurk = new THREE.Color(0x7f9a48);
  const lagoon = new THREE.Mesh(lagGeo, lagMat); lagoon.position.y = 0.08; lagoon.receiveShadow = true; scene.add(lagoon);
  const inLagoon = (x, z) => Math.hypot(x, z - CZ) < R - 10 && z < 40;
  const algL = [], rA = rng(9);
  for (let k = 0; k < 900 && algL.length < 260; k++) { const x = (rA() - 0.5) * 460, z = CZ - 230 + rA() * 300; if (!inLagoon(x, z)) continue; algL.push({ x, z, s: 1.5 + rA() * 4, ph: rA() * 6 }); }
  const algae = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.12, 7), flatMat(kit, 0x4f7d2a), algL.length); algae.receiveShadow = true; scene.add(algae);
  const flow = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 0.12, 0.5), kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 }), 160); flow.castShadow = false; scene.add(flow);
  const flowJ = []; for (let k = 0; k < 160; k++) flowJ.push([(rS() - 0.5) * 22, rS()]);
  // ambient wave streaks over the open sea
  const foamL = []; const rF = rng(21);
  for (let k = 0; k < 1100; k++) foamL.push({ x: (rF() - 0.5) * 1100, z0: rF() * 820, l: 4 + rF() * 7 });
  const foam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 0.45), kit.mat(0xf2fbff), foamL.length); foam.castShadow = false; scene.add(foam);

  // ---------------- S14-S16: vibro-compaction rigs on right frond 3 ----------------
  const RF = FR(3, 1), RU = [26, 50, 74, 98];
  const rigs = RU.map(u => { const r = rig(kit, RF.g); r.position.set(u - 4.2, 2, 0); r.visible = false; return r; });
  const dots = [];
  for (let u = 8; u < RF.L - 8; u += 2.6) for (let row = -2; row <= 2; row++) dots.push({ p: [u + (row % 2 ? 1.3 : 0), 2.04, row * 2.3], s: [0.55, 1, 0.55], u });
  dots.sort((a, b) => a.u - b.u);
  const dotM = inst(RF.g, new THREE.CylinderGeometry(1, 1, 0.08, 8), flatMat(kit, 0xb59c6a), dots, false); dotM.count = 0;
  const dotU = dots.map(d => d.u);
  const rigRings = rigs.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 32), ringMat); m.rotation.x = -Math.PI / 2; RF.g.add(m); return m; });
  // bulldozers working on the fresh sand
  const dozers = [];
  [[0, 1], [1, -1], [2, -1], [4, 1], [5, -1], [6, 1], [7, -1], [3, -1]].forEach(([i, s], n) => { const f = FR(i, s); const g = new THREE.Group(); f.g.add(g);
    kit.box(g, [4.4, 1.6, 2.8], 0xf2b632, [0, 2.3, 0]); kit.box(g, [1.6, 1.4, 1.8], 0xf2b632, [-0.8, 3.9, 0]); kit.box(g, [0.4, 1.4, 3.4], 0x555b61, [2.6, 2.1, 0]);
    kit.box(g, [4.6, 0.8, 0.6], 0x2d3238, [0, 2, 1.4]); kit.box(g, [4.6, 0.8, 0.6], 0x2d3238, [0, 2, -1.4]);
    dozers.push({ g, f, ph: n * 1.7, v: (n % 3 - 1) * 1.5 }); g.visible = false; });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const feathers = []; for (let k = 0; k < 16; k++) { const m = kit.box(scene, [0.5, 0.05, 0.22], k % 2 ? 0xffffff : 0x8d95a3, [0, 0, 0]); m.castShadow = false; feathers.push({ m, a: k * 2.39, v: 2 + (k % 5) * 0.8, up: 2.5 + (k % 4) * 0.9 }); }
  const bubBzz = kit.bubble(scene, 'Bzzzzz!', [0, 0, 0], 2.4);
  const bubEw = kit.bubble(scene, 'Ew!', [0, 0, 0], 4.5);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4);
  [bubBzz, bubEw, bubNext].forEach(b => (b.visible = false));
  // swimmers on right frond 1 (stagnant beat)
  const swimFolk = [0, 1, 2, 3].map(k => kit.person(FR(1, 1).g, [28 + k * 5, 2, -6.4]));
  swimFolk.forEach(p => (p.visible = false));

  // ---------------- finale: villas, pools, palms, trunk blocks, cars, lagoon boats ----------------
  const villaSets = fronds.map(f => {
    const H = [], Rf = [], Pl = [], pl = [];
    for (let u = 6; u < f.L - 6; u += 8) for (const v of [-3.6, 3.6]) {
      H.push({ p: [u, 1.3, v], s: [4.4, 2.6, 3.8] }); Rf.push({ p: [u, 2.75, v], s: [4.8, 0.3, 4.2] });
      Pl.push({ p: [u + 0.6, 0.06, v * 1.7], s: [2.8, 0.12, 0.9] });
      if ((u / 8) % 2 < 1) pl.push([u + 4, 0, v * 1.75, 4 + (u % 3), u]);
    }
    for (let k = 0; k < 3; k++) pl.push([f.L - 4 + (k - 1) * 1.5, 0, (k - 1) * 2.6, k === 1 ? 7 : 5.5, k]);
    const grp = new THREE.Group(); grp.position.y = 2; f.g.add(grp);
    const hm = inst(grp, ub, mWhite, H), rm = inst(grp, ub, mRoof, Rf), pm = inst(grp, ub, mPool, Pl, false);
    const pa = palms(kit, grp, pl);
    grp.visible = false; return { grp, f, tipPalm: pl[pl.length - 2] };
  });
  const trunkSet = new THREE.Group(); scene.add(trunkSet);
  { const B = [], rT = rng(66);
    for (let z = SHORE - 14; z > TIPZ + 34; z -= 22) for (const x of [-10.5, 10.5]) { const h = 10 + rT() * 22; B.push({ p: [x, 2 + h / 2, z], s: [9, h, 16] }); }
    inst(trunkSet, ub, flatMat(kit, 0xeae0cf), B);
    kit.box(trunkSet, [6, 0.12, TRUNK_L - 30], 0, [0, 2, SHORE + 5 - (TRUNK_L - 30) / 2], { material: mRoad }); }
  trunkSet.visible = false;
  const trunkCars = []; for (let n = 0; n < 10; n++) trunkCars.push({ g: kit.car(scene, [0, 2.05, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI / 2 : -Math.PI / 2), z0: n * 37, v: n % 2 ? 13 : -13 });
  trunkCars.forEach(c => (c.g.visible = false));
  const crownPark = new THREE.Group(); scene.add(crownPark); crownPark.visible = false;
  { const pl = []; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; pl.push([Math.cos(a) * 18, 2, TIPZ + Math.sin(a) * 18, 6, k]); } palms(kit, crownPark, pl);
    kit.box(crownPark, [16, 0.2, 16], 0x86c26a, [0, 2, TIPZ]); kit.box(crownPark, [10, 14, 10], 0xeae0cf, [0, 2, TIPZ]); }
  const lagBoats = []; for (let n = 0; n < 10; n++) { const g = boat([0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 4]); g.visible = false; lagBoats.push({ g, r: 175 + (n % 3) * 14, a0: n * 0.63, v: (n % 2 ? 1 : -1) * 0.05 }); }
  const fPeople = []; { const rP = rng(3); for (let n = 0; n < 60; n++) { const f = fronds[n % 16]; const p = kit.person(f.g, [8 + rP() * (f.L - 16), 2, (rP() < 0.5 ? -1 : 1) * 6.6]); p.visible = false; fPeople.push({ p, x0: p.position.x, ph: rP() * 6 }); } }

  // ---------------- screen-pinned labels (all kept out of the caption band) ----------------
  const L = (txt, o) => kit.label(scene, txt, [0, 0, 0], 4, o);
  const pins = {
    palm: L('PALM-SHAPED ISLAND'), only: L('SAND + ROCK ONLY'), round: L('SMOOTH, ROUND GRAINS'), sea: L('ROUGH SEA SAND'), m94: L('94 MILLION m³'),
    rain: L('RAINBOWING'), f16: L('16 FRONDS'), km11: L('≈ 11 km LONG'), t7: L('7 MILLION t OF ROCK'), gps: L('GPS-LOGGED'), dive: L('DIVER-CHECKED'),
    stag: L('STAGNANT'), gap: L('2 GAPS · ≈100 m'), weeks: L('FLUSHED ≈ EVERY 2 WEEKS'), m12: L('12 m DOWN'), k200: L('200,000 SPOTS'),
    km70: L('70+ km OF COASTLINE'), title: L('PALM JUMEIRAH'), sub: L('Dubai · UAE'),
  };
  const TOP = 0.72;
  const pinPlan = [
    [pins.palm, at(/^palm/, 0, 2.7), at(/^nothing/, 0, 4) - 0.1, TOP, 0.07],
    [pins.only, at(/^nothing/, 0, 4), T0(1), TOP, 0.075],
    [pins.round, at(/^smooth/, T0(3), T0(3) + 1.1), T0(4), TOP, 0.07],
    [pins.sea, at(/^jagged/, T0(4), T0(4) + 1.1), at(/^94$/, T0(4), T0(4) + 3.3) - 0.05, TOP, 0.075],
    [pins.m94, at(/^94$/, T0(4), T0(4) + 3.3), T0(5), TOP, 0.085],
    [pins.rain, at(/^rainbowing/, T0(6), T0(6) + 2.8), T0(7), TOP, 0.08],
    [pins.f16, at(/^16$/, T0(7), T0(7) + 2.9), T0(8), TOP, 0.085],
    [pins.km11, at(/^11$/, T0(10), T0(10) + 2.3), at(/^7$/, T0(10), T0(10) + 4.4) - 0.05, TOP, 0.085],
    [pins.t7, at(/^7$/, T0(10), T0(10) + 4.4), T0(11), TOP, 0.075],
    [pins.gps, at(/^logged/, T0(11), T0(11) + 2.2), at(/^checked/, T0(11), T0(11) + 3.4) - 0.05, TOP, 0.08],
    [pins.dive, at(/^checked/, T0(11), T0(11) + 3.4), T0(12), TOP, 0.08],
    [pins.stag, at(/^stagnant/, T0(12), T0(12) + 2.9), T0(13), -0.7, 0.085],
    [pins.gap, at(/^100$/, T0(13), T0(13) + 1.8), at(/^roughly/, T0(13), T0(13) + 4.5) - 0.05, TOP, 0.08],
    [pins.weeks, at(/^roughly/, T0(13), T0(13) + 4.5), T0(14), TOP, 0.065],
    [pins.m12, at(/^12$/, T0(15), T0(15) + 3.5), at(/^200$/, T0(15), T0(15) + 5) - 0.05, TOP, 0.085],
    [pins.k200, at(/^200$/, T0(15), T0(15) + 5), T0(16), TOP, 0.08],
    [pins.km70, at(/^70$/, T0(17), T0(17) + 3.8), T0(18), TOP, 0.075],
    [pins.title, T0(18) + 0.6, T0(19), 0.74, 0.1],
    [pins.sub, T0(18) + 1.1, T0(19), -0.72, 0.06],
  ];
  Object.values(pins).forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) kit.popScale(o, Math.max(0.01, popK(t, a))); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wide = (t) => between(t, T0(7), T0(8)) || between(t, T0(10) + D(10) * 0.55, T0(11)) || t >= T0(18);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
  const hideInst = (m, i) => { _m.makeScale(0, 0, 0); m.setMatrixAt(i, _m); };

  // growth schedule
  const trunkK = t => prog(t, T0(6) + 0.15, T0(7) + 0.35 - (T0(6) + 0.15), ease.smooth);
  const frondStart = w => T0(7) + 0.3 + w * 1.02;
  const frondK = (f, t) => prog(t, frondStart(f.w), 0.98, ease.smooth);
  const erodeK = t => (between(t, T0(8), T0(9)) ? prog(t, T0(8) + 0.9, D(8) - 1.0, ease.inOut) : 0);
  const crescentK = t => prog(t, T0(9) + 0.25, T1(10) - T0(9) - 0.6, k => 0.25 * k + 0.75 * ease.smooth(k));
  const gapK = t => prog(t, T0(13) + 0.35, 0.9, ease.inOut);
  const stagK = t => (t < T0(12) ? 0 : prog(t, T0(12) + 0.2, 2.2) * (1 - prog(t, T0(13) + 1.4, 3.2)));
  const villaK = (n, t) => prog(t, T0(17) + 0.15 + (n % 8) * 0.22 + (n >> 3) * 0.08, 0.6, ease.back);

  const vt = villaSets.find(v => v.f.i === 4 && v.f.s === 1), tpL = vt.tipPalm, tipP = fw(4, 1, tpL[0], tpL[2], 2 + tpL[3] + 0.1);
  let dir;
  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    if (wide(t)) { scene.fog.near = 700; scene.fog.far = 2200; } else { scene.fog.near = 260; scene.fog.far = 900; }
    if (t < T0(1)) focusSun(0, 160); else if (t < T0(3)) focusSun(NX, SHORE); else if (t < T0(4)) focusSun(MX, MZ);
    else if (t < T0(5)) focusSun(D4.position.x, D4.position.z); else if (t < T0(7)) focusSun(0, D0.position.z + 30);
    else if (between(t, T0(8), T0(9))) focusSun(130, -120); else if (between(t, T0(9), T0(10) + D(10) * 0.55)) { const p = cp(-TH + 2 * TH * crescentK(t)); focusSun(p.x, p.z); }
    else if (between(t, T0(11), T0(12))) focusSun(boulderRest.x, boulderRest.z); else if (between(t, T0(12), T0(13))) focusSun(80, 0);
    else if (between(t, T0(13), T0(14))) focusSun(190, -175); else if (between(t, T0(14), T0(17))) { const p = fw(3, 1, 60); focusSun(p.x, p.z); }
    else if (between(t, T0(17), T0(18))) { const p = fw(2, 1, 60); focusSun(p.x, p.z); } else focusSun(0, -40);

    // shore life (always)
    coastCars.forEach(c => { const x = -900 + ((((c.x0) + c.v * t) % 1800) + 1800) % 1800; c.g.position.set(x, 1.1, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    beachFolk.forEach((b, n) => { b.p.position.x = b.x0 + Math.sin(t * 0.6 + b.ph) * 3 + b.v * t * 0.3; b.p.position.y = 1 + Math.abs(Math.sin(t * 7 + b.ph)) * 0.1; b.p.visible = Math.abs(b.p.position.x) > 19; });
    boats.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.visible = !(t > T0(6) && Math.abs(x) < 30); });
    // foam streaks (calm inside the finished crescent)
    const calm = t > T1(10) - 0.2;
    foamL.forEach((f, k) => { const z = -560 + ((f.z0 + t * 4) % 800); if ((calm && inLagoon(f.x, z)) || z > SHORE - 4) { hideInst(foam, k); return; }
      _m.compose(_p.set(f.x + Math.sin(t * 0.5 + k) * 2, 0.06, z), _q.identity(), _s.set(f.l, 1, 1)); foam.setMatrixAt(k, _m); });
    foam.instanceMatrix.needsUpdate = true;

    // ---- S0 blueprint
    bp.forEach((m, k) => kit.growRod(m, t < T0(1) ? prog(t, 0.7 + (k / bp.length) * 3.4, 0.6, ease.out) : 0));

    // ---- S1-S2 trucks tip desert sand; mound grows, waves lap
    const naiveOn = t < T0(4);
    trucks.forEach((tr, k) => { tr.visible = naiveOn; const tip = prog(t, T0(1) + 0.4 + k * 0.35, 1.2, ease.inOut);
      tr.userData.bed.rotation.z = 0.85 * tip; tr.userData.load.scale.y = 1.3 * Math.max(0.05, 1 - prog(t, T0(1) + 1.0 + k * 0.35, 1.6)); tr.position.z = SHORE + 8 + Math.sin(clamp((t - T0(1)) / 0.4) * Math.PI) * 0.3; });
    const mg = prog(t, T0(1) + 0.9, 2.4, ease.out);
    mound.visible = naiveOn && mg > 0.01; mound.scale.set(4 + 18 * mg, 1 + 5 * mg * (1 - 0.6 * prog(t, T0(2) + 0.2, 1.6)), 3 + 10 * mg);
    pour.forEach((m, k) => { const tr = trucks[k % 3]; const f = ((t - T0(1)) * 1.4 + k / pour.length * 3) % 1; const on2 = between(t, T0(1) + 1.0, T0(3)) && naiveOn;
      m.visible = on2; if (!on2) return; m.position.set(tr.position.x + ((k * 7) % 5 - 2) * 0.4, 3.2 - f * 4.5, SHORE + 2.6 - f * 5 - f * f * 3); });
    lapRings.forEach((m, k) => { const on2 = between(t, T0(1) + 1.5, T0(3)); m.visible = on2; if (!on2) return; const f = ((t * 0.7 + k / 4) % 1);
      m.position.set(NX, 0.1, SHORE - 6); const s = (8 + 18 * mg) * (0.85 + f * 0.6); m.scale.set(s, s * 0.6, 1); });

    // ---- S3 macro grains roll apart
    const slump = prog(t, T0(3) + 1.2, D(3) - 1.3, ease.out);
    grains.forEach(g => { const k = clamp(slump * 1.3 - g.dl * 0.3); const r = g.d * k;
      g.m.position.set(g.p0.x + Math.cos(g.a) * r, lerp(g.p0.y, 2.0, ease.inOut(clamp(k * 1.6))) + Math.abs(Math.sin(k * 9)) * 0.3 * (1 - k), g.p0.z + Math.sin(g.a) * r);
      g.m.rotation.set(k * 9 + g.a, k * 4, k * 7); });
    bubbles.forEach(b => { const f = ((t * 0.25 * b.v + b.ph) % 1); b.m.position.set(b.x + Math.sin(t * 3 + b.ph * 9) * 0.3, 1 + f * 16, b.z); });
    streaks.forEach(s => s.m.position.set(-26 + ((s.ph + t * s.v) % 52), s.y, s.z));

    // ---- S4 sea-sand dredger
    D4.visible = between(t, T0(4) - 0.05, T0(6));
    const d4x = -40 + (t - T0(4)) * 9;
    D4.position.set(d4x, Math.sin(t * 1.3) * 0.15, -420); D4.rotation.z = Math.sin(t * 1.1) * 0.015;
    { const sy = 1 + 2.2 * prog(t, T0(4) + 0.4, D(4)); D4.userData.load.scale.y = sy; D4.userData.load.position.y = 2.2 + 0.3 * sy; }
    for (let j = 0; j < 70; j++) { if (!D4.visible) { hideInst(wakeS, j); continue; } const f = ((t * 0.45 + j / 70 * 3.7) % 1), side = j % 2 ? 1 : -1;
      _m.compose(_p.set(d4x + 18 - f * 70, 0.06, -420 + side * (4.8 + f * 14 + (j % 5) * 0.6)), _q.setFromEuler(_e.set(0, -side * 0.25, 0)), _s.set(1 + f * 1.5, 1, 1)); wakeS.setMatrixAt(j, _m); }
    wakeS.instanceMatrix.needsUpdate = true;
    wake4.forEach((m, k) => { m.visible = D4.visible; m.position.set(d4x - 22 - k * 6, 0.05, -420); m.scale.z = 1 + 0.1 * Math.sin(t * 4 + k); });

    // ---- S5-S7 rainbowing: trunk then fronds
    const tk = trunkK(t);
    trunk.visible = tk > 0.002; trunk.scale.x = Math.max(0.002, tk);
    const tipZ = SHORE + 5 - TRUNK_L * tk;
    crown.visible = tk > 0.96; crown.scale.setScalar(Math.max(0.01, prog(tk, 0.96, 0.04)));
    D0.visible = between(t, T0(5) - 0.05, T0(7) + 0.6);
    D0.position.set(0, Math.sin(t * 1.4) * 0.15, Math.min(SHORE - 52, tipZ - 50)); D0.rotation.z = Math.sin(t * 1.2) * 0.015; D0.updateMatrixWorld();
    fronds.forEach((f, n) => {
      let k = frondK(f, t);
      if (f.i === 5 && f.s === 1) k *= 1 - 0.22 * erodeK(t);
      f.g.visible = k > 0.002; f.g.scale.x = Math.max(0.002, k);
      const sh = fShips[n]; sh.visible = between(t, frondStart(f.w) - 0.5, T0(8));
      if (sh.visible) { const p = fw(f.i, f.s, f.L * k + 40); sh.position.set(p.x, Math.sin(t * 1.3 + n) * 0.15, p.z); sh.updateMatrixWorld(); }
    });
    // spray particles
    let si = 0;
    allShips.forEach((sh, n) => {
      let active = false, tgt = null;
      if (n === 0) { active = D0.visible && tk > 0 && tk < 1 && t > T0(6) + 0.1; tgt = V3(0, 2.5, tipZ - 3); }
      else { const f = fronds[n - 1], k = frondK(f, t); active = sh.visible && k > 0 && k < 1; tgt = fw(f.i, f.s, f.L * k - 3, 0, 2.5); }
      const noz = active ? sh.localToWorld(sh.userData.nozzle.clone()) : null;
      for (let j = 0; j < SPP; j++, si++) {
        if (!active) { hideInst(spray, si); continue; }
        const J = sprayJ[si], f = ((t * 1.15 + j / SPP) % 1), dist = noz.distanceTo(tgt);
        _p.copy(noz).lerp(tgt, f); _p.x += J[0] * f * 1.5; _p.z += J[1] * f * 1.5; _p.y += dist * 0.42 * 4 * f * (1 - f);
        _m.compose(_p, _q.identity(), _s.setScalar(J[2] * (0.7 + f * 0.8))); spray.setMatrixAt(si, _m);
      }
    });
    spray.instanceMatrix.needsUpdate = true;

    // ---- S8 waves chew the frond tip
    const fe = FR(5, 1), tipE = fw(5, 1, fe.L * fe.g.scale.x);
    const dE = V3(Math.cos(A), 0, -Math.sin(A));
    bigWaves.forEach((w, k) => { const on2 = between(t, T0(8), T0(9)); w.visible = on2; if (!on2) return; const f = ((t - T0(8)) / 1.5 + k / 3) % 1;
      w.position.copy(tipE).addScaledVector(dE, lerp(95, 2, f)); w.position.y = -0.8 + Math.sin(f * Math.PI) * 0.6; w.rotation.y = A + Math.PI / 2; w.scale.y = 1 + 0.4 * Math.sin(f * Math.PI); });
    splash.forEach((s, k) => { const on2 = between(t, T0(8) + 0.6, T0(9)); s.m.visible = on2; if (!on2) return; const f = ((t - T0(8)) * 1.3 + s.ph) % 1;
      s.m.position.set(tipE.x + Math.cos(s.a) * s.v * f + dE.x * 4, 1.5 + s.up * f - 14 * f * f, tipE.z + Math.sin(s.a) * s.v * f + dE.z * 4); s.m.rotation.set(f * 5, f * 7, 0); });

    // ---- S9-S10 crescent breakwater
    const ck = crescentK(t), thF = -TH + 2 * TH * ck + 0.002;
    const gk = gapK(t);
    parts.forEach((pt, pi) => { pt.rk.count = countBelow(pt.rth, thF); pt.co.count = countBelow(pt.cth, thF); pt.g.visible = pt.rk.count > 0;
      if (pi === 1 || pi === 3) pt.g.position.y = -9 * gk; });
    const bargeOn = between(t, T0(9) - 0.05, T1(10) + 0.1);
    barge.visible = bargeOn;
    if (bargeOn) { const bp2 = cp(thF + 0.02, R + 17, 0.2); barge.position.copy(bp2); barge.rotation.y = -thF; barge.position.y = Math.sin(t * 1.5) * 0.15; }
    dropRocks.forEach((m, k) => { m.visible = bargeOn && ck < 1; if (!m.visible) return; const f = ((t * 1.6 + k / 5) % 1);
      const a = cp(thF + 0.02, R + 15, 12), b = cp(thF - 0.006, R + (k % 3 - 1) * 4, 0.8); m.position.copy(a).lerp(b, f); m.position.y = lerp(12, 0.8, f * f); m.rotation.set(f * 4, k, f * 3); });

    // ---- S11 crane lowers a boulder; diver checks it
    const crOn = between(t, T0(11) - 0.05, T0(12));
    cr.visible = crOn; boulder.visible = crOn || t >= T0(12); crCable.visible = crOn; diver.visible = crOn;
    const jt = cr.localToWorld(jibTipL.clone());
    const low = prog(t, T0(11) + 0.2, 1.7, ease.inOut);
    const hang = V3(jt.x, jt.y - 5, jt.z);
    const bpos = hang.clone().lerp(boulderRest, low);
    boulder.position.copy(bpos); boulder.rotation.y = 0.6 + (1 - low) * Math.sin(t * 2) * 0.2;
    if (crOn) { const top = V3(bpos.x, bpos.y + 2, bpos.z); crCable.position.copy(top); crCable.quaternion.setFromUnitVectors(V3(0, 1, 0), jt.clone().sub(top).normalize()); crCable.scale.y = jt.distanceTo(top); }
    const dp = cp(THC + 0.012, R - 13, 0); diver.position.set(dp.x, Math.sin(t * 2.4) * 0.12, dp.z); diver.rotation.y = -THC + Math.PI;
    diverBub.forEach((m, k) => { m.visible = crOn; const f = ((t * 0.9 + k / 10) % 1); m.position.set(dp.x + Math.sin(k * 3 + t) * 0.6, 0.2 + f * 2.2, dp.z + Math.cos(k * 2) * 0.6); m.scale.setScalar(1 - f * 0.6); });
    ripple.forEach((m, k) => { const t0r = T0(11) + 1.9; const f = (t - t0r) / 1.2 - k * 0.25; m.visible = crOn && f > 0 && f < 1; if (m.visible) { m.position.set(boulderRest.x, 0.12, boulderRest.z); m.scale.setScalar(3 + f * 12); } });

    // ---- S12-S13 stagnant lagoon, gaps flush it
    const sk = stagK(t);
    lagMat.color.copy(cSea).lerp(cMurk, sk); lagoon.visible = sk > 0.01;
    algL.forEach((a, k) => { const s = a.s * clamp(sk * 1.6 - (k % 7) * 0.07); if (s < 0.05) { hideInst(algae, k); return; }
      _m.compose(_p.set(a.x + Math.sin(t * 1.7 + a.ph) * 1.6, 0.12, a.z + Math.cos(t * 1.3 + a.ph) * 1.2), _q.setFromEuler(_e.set(0, t * 0.8 + a.ph, 0)), _s.set(s * (1 + 0.15 * Math.sin(t * 3 + a.ph)), 1, s * 0.8)); algae.setMatrixAt(k, _m); });
    algae.instanceMatrix.needsUpdate = true; algae.visible = sk > 0.01;
    swimFolk.forEach((p, k) => { p.visible = between(t, T0(12), T0(13)); p.position.y = 2 + Math.abs(Math.sin(t * 6 + k)) * 0.15; p.rotation.y = Math.sin(t * 2 + k) * 0.5; });
    const flowOn = between(t, T0(13) + 0.6, T0(14));
    for (let k = 0; k < 160; k++) {
      if (!flowOn) { hideInst(flow, k); continue; }
      const g = GAPS[k % 2], J = flowJ[k], f = ((t - T0(13)) * 0.55 + J[1]) % 1;
      const p = cp(g + J[0] / R * (0.4 + f), lerp(R + 45, R - 70, f), 0.25);
      _e.set(0, -g + Math.PI / 2, 0); _q.setFromEuler(_e);
      _m.compose(p, _q, _s.set(1 + f, 1, 1)); flow.setMatrixAt(k, _m);
    }
    flow.instanceMatrix.needsUpdate = true;

    // ---- construction life on the fresh sand
    dozers.forEach(d => { d.g.visible = between(t, T0(8), T0(17)); if (!d.g.visible) return; const L0 = d.f.L - 20; const u = 10 + (L0 * (0.5 + 0.5 * Math.sin(t * 0.35 + d.ph))); d.g.position.set(u, 0, Math.sin(t * 0.5 + d.ph) * 2.5); d.g.rotation.y = Math.cos(t * 0.35 + d.ph) > 0 ? 0 : Math.PI; });

    // ---- S14-S16 vibro-compaction
    const rigOn = between(t, T0(14) - 0.05, T0(17));
    const front = 8 + (RF.L - 16) * prog(t, T0(15) + 0.3, D(15) + D(16) - 0.5, ease.linear);
    dotM.count = rigOn ? countBelow(dotU, front) : 0; dotM.visible = rigOn;
    rigs.forEach((r, k) => {
      r.visible = rigOn; if (!rigOn) return;
      const roll = prog(t, T0(14) - 0.2 + k * 0.15, 1.1, ease.out);
      r.position.x = RU[k] - 4.2 - 22 * (1 - roll) + (t > T0(15) ? Math.min(14, (t - T0(15)) * 1.4) : 0);
      let y = 1.2, jit = 0;
      if (k === 1 && t >= T0(16)) { const d2 = prog(t, T0(16) + 1.7, 2.2, ease.inOut); y = 1.2 - 3.5 * d2; jit = t > T0(16) + 1.6 ? 0.22 : 0; }
      else if (t > T0(15) - 0.1) { const c = ((t - T0(15) + 0.1 + k * 0.55) % 2.3) / 2.3; const dn = c < 0.45 ? ease.inOut(c / 0.45) : c < 0.7 ? 1 : 1 - ease.inOut((c - 0.7) / 0.3);
        y = 1.2 - 13.2 * dn; jit = c > 0.1 && c < 0.85 ? 0.12 : 0; }
      r.userData.probe.position.set(4.2 + Math.sin(t * 61 + k) * jit, y, Math.cos(t * 53 + k) * jit);
      const rg = rigRings[k]; rg.visible = jit > 0 && y < 0.5; if (rg.visible) { const f = (t * 1.8 + k * 0.3) % 1; rg.position.set(r.position.x + 4.2, 2.1, 0); rg.scale.setScalar(1 + f * 5); }
      r.userData.cable.scale.y = Math.max(0.1, 23.6 - (y + 15.3)); r.userData.cable.position.y = y + 15.3;
    });

    // ---- S17 villas, palms, beaches, cars, boats
    villaSets.forEach((v, n) => { const k = villaK(n, t); v.grp.visible = k > 0.01; if (v.grp.visible) v.grp.scale.set(1, Math.max(0.01, k), 1); });
    const fin = t >= T0(17);
    trunkSet.visible = fin; if (fin) trunkSet.scale.y = Math.max(0.01, prog(t, T0(17) + 0.1, 0.8, ease.back));
    crownPark.visible = fin;
    trunkCars.forEach(c => { c.g.visible = fin; const z = SHORE - 10 - ((((c.z0 + c.v * t) % 380) + 380) % 380); c.g.position.set(c.v > 0 ? 1.4 : -1.4, 2.05, z); });
    lagBoats.forEach(b => { b.g.visible = t >= T0(14); const a = b.a0 + b.v * t; const p = cp(a, b.r, 0); b.g.position.copy(p); b.g.rotation.y = -a + (b.v > 0 ? 0 : Math.PI); });
    fPeople.forEach(fp => { fp.p.visible = fin; fp.p.position.x = fp.x0 + Math.sin(t * 0.8 + fp.ph) * 1.5; fp.p.position.y = 2 + Math.abs(Math.sin(t * 6 + fp.ph)) * 0.08; });

    // ---- Gus: probe nap (S16), palm tip (S19)
    gus.visible = false;
    const r1 = rigs[1];
    if (between(t, T0(16), T0(17))) {
      gus.visible = true; RF.g.updateMatrixWorld(true);
      const head = r1.localToWorld(V3(4.2, r1.userData.probe.position.y + 15.3, 0).sub(V3(4.2, 0, 0)).add(V3(r1.userData.probe.position.x, 0, r1.userData.probe.position.z)));
      const k = prog(t, T0(16), 1.4, ease.out);
      const jt2 = t > T0(16) + 1.6 ? 0.25 : 0;
      gus.position.set(head.x + lerp(-26, 0, k) + Math.sin(t * 71) * jt2, head.y + lerp(14, 0, k) + Math.abs(Math.sin(t * 83)) * jt2, head.z + lerp(18, 0, k) + Math.cos(t * 67) * jt2);
      gus.rotation.y = 0.6 + Math.sin(t * 47) * (jt2 ? 0.3 : 0); gus.rotation.z = Math.sin(t * 59) * (jt2 ? 0.25 : 0);
      gus.userData.flap(t, k < 0.98 || jt2 > 0);
      feathers.forEach((fe2, j) => { const f = clamp((t - T0(16) - 1.8) / 2.2); fe2.m.visible = f > 0 && f < 1; if (!fe2.m.visible) return;
        fe2.m.position.set(head.x + Math.cos(fe2.a) * fe2.v * f * 2, head.y + 1 + fe2.up * f - 4 * f * f, head.z + Math.sin(fe2.a) * fe2.v * f * 2); fe2.m.rotation.set(f * 9 + j, f * 5, f * 7); });
    } else feathers.forEach(fe2 => (fe2.m.visible = false));
    if (t >= T0(19) - 0.2) {
      gus.visible = true; const k = prog(t, T0(19) - 0.2, 1.3, ease.out);
      gus.position.set(tipP.x + lerp(-30, 0, k), tipP.y + 0.5 + lerp(16, 0, k), tipP.z + lerp(22, 0, k)); gus.rotation.y = 0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }

    // ---- overlays: placed after this frame's camera is set; kept out of the caption band
    dir.apply(t); camera.updateMatrixWorld();
    // satellite pinned near the top of frame in S7, beams to active ships
    sat.visible = between(t, T0(7), T0(8));
    let bi = 0;
    if (sat.visible) {
      const f = new THREE.Vector3(); camera.getWorldDirection(f); const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      sat.position.copy(camera.position).addScaledVector(f, 120).addScaledVector(up, 34).addScaledVector(rt, -30); sat.rotation.set(0.3, t * 0.4, 0.2);
      allShips.forEach((sh, n) => { if (n === 0 || !sh.visible || bi >= 17) return; const fr = fronds[n - 1], k = frondK(fr, t); if (k <= 0 || k >= 1) return;
        setRodInst(beams, bi++, sat.position, sh.position.clone().setY(8), 0.5 + 0.5 * Math.abs(Math.sin(t * 6 + n))); });
    }
    for (; bi < 17; bi++) hideInst(beams, bi);
    beams.instanceMatrix.needsUpdate = true;
    pinPlan.forEach(([s, a, b, ny, frac]) => { s.visible = t >= a && t < b; if (s.visible) hud(camera, s, 0, ny, frac * Math.max(0.001, popK(t, a))); });
    // bubbles
    const ewP = fw(1, 1, 36, -6.4, 5.2); bubEw.position.copy(ewP); showPop(bubEw, t, T0(12) + 1.2, T0(13));
    if (gus.visible) { bubBzz.position.set(gus.position.x - 0.5, gus.position.y + 2.6, gus.position.z); bubNext.position.set(gus.position.x - 0.4, gus.position.y + 2.4, gus.position.z); }
    showPop(bubBzz, t, T0(16) + 1.9, T0(17)); showPop(bubNext, t, T0(19) + 0.8, 1e9);
    [bubBzz, bubEw, bubNext].forEach(b => { if (b.visible) { b.updateMatrixWorld(); bandGuard(camera, b); } });
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const mv = (a, b, u, e = ease.cruise) => { const k = e(u); return a.map((v, i) => lerp(v, b[i], k)); };
  const arr = v => [v.x, v.y, v.z];
  const tE = fw(5, 1, 128), dEc = [Math.cos(A), 0, -Math.sin(A)], nE = [Math.sin(A), 0, Math.cos(A)];
  const gapP = cp(GAPS[1], R);
  dir
    // S0 hook: skim over the beach crowd and out to sea while the blueprint palm draws itself
    .follow(0, (t, u) => { const a = clamp(t / 2.9), x = lerp(-150, -30, a), b = prog(t, 2.0, D(0) - 1.9, ease.inOut);
      const p0 = [x, 5 + a * 2, SHORE + 46], l0 = [x + 10, 1.2, SHORE + 2], p1 = [-10, 95, 150], l1 = [0, 0, -90];
      return { pos: p0.map((v, i) => lerp(v, p1[i], b)), look: l0.map((v, i) => lerp(v, l1[i], b)) }; })
    // S1-S2 trucks tip desert sand, then push in on the mound
    .follow(T0(1), (t, u) => ({ pos: mv([NX + 34, 9, SHORE + 26], [NX + 22, 7, SHORE - 32], u), look: mv([NX + 2, 2.5, SHORE + 2], [NX, 2, SHORE - 6], u) }))
    // S3 macro tank
    .add({ t0: T0(3), orbit: { center: [MX, 0, MZ], radius: 17, radius2: 13, height: 7.5, height2: 5, a0: 0.7, a1: -0.25, lookY: 3.0 }, push: 0 })
    // S4 ride beside the sea-sand dredger
    .follow(T0(4), (t, u) => { const x = -40 + (t - T0(4)) * 9, k = ease.cruise(u); return { pos: [x + lerp(36, -34, k), lerp(4, 8, k), -420 + lerp(11, 15, k)], look: [x + lerp(14, -12, k), 2.5, -420] }; })
    // S5-S6 close on the bow nozzle, then pull wide as the rainbow builds the trunk
    .follow(T0(5), (t, u) => { const z = D0.position.z, b = prog(t, T0(6) - 0.1, 0.9, ease.inOut), s5 = clamp((t - T0(5)) / (D(5) + 0.2)), k6 = ease.cruise(clamp((t - T0(6)) / D(6)));
      const p0 = [lerp(14, -7, s5), 8, z + 30], l0 = [0, 5.5, z + 18], p1 = [lerp(-34, 30, k6), lerp(12, 18, k6), z + 60], l1 = [0, 6, z + 30];
      return { pos: p0.map((v, i) => lerp(v, p1[i], b)), look: l0.map((v, i) => lerp(v, l1[i], b)) }; })
    // S7 wide: satellites aim the ships, sixteen fronds grow
    .follow(T0(7), (t, u) => ({ pos: mv([210, 85, 50], [-130, 72, -10], u, k => 0.5 * k + 0.5 * ease.smooth(k)), look: mv([60, 0, -60], [-70, 0, -100], u, k => 0.5 * k + 0.5 * ease.smooth(k)) }))
    // S8 waves chew a frond tip
    .follow(T0(8), (t, u) => ({ pos: mv([tE.x + dEc[0] * 20 + nE[0] * 42, 22, tE.z + dEc[2] * 20 + nE[2] * 42], [tE.x + dEc[0] * 6 + nE[0] * 26, 12, tE.z + dEc[2] * 6 + nE[2] * 26], u),
      look: mv([tE.x + dEc[0] * 6, 1, tE.z + dEc[2] * 6], [tE.x, 1.5, tE.z], u) }))
    // S9-S10 follow the rock front around the crescent, then rise to see it whole
    .follow(T0(9), (t, u) => {
      const th = -TH + 2 * TH * crescentK(t), b = prog(t, T0(10) + D(10) * 0.5, D(10) * 0.5, ease.inOut);
      const near = cp(th + 0.16, R + 44, 0), fly = [near.x, lerp(13, 20, clamp((t - T0(9)) / 2)), near.z], lk = cp(th, R + 6, 1.5);
      const hi = [180, 300, 330], hl = [0, 0, -60];
      return { pos: fly.map((v, i) => lerp(v, hi[i], b)), look: arr(lk).map((v, i) => lerp(v, hl[i], b)) };
    })
    // S11 crane sets a boulder, diver checks it
    .add({ t0: T0(11), orbit: { center: [boulderRest.x, 0, boulderRest.z], radius: 20, radius2: 12, height: 9, height2: 5, a0: -THC + 1.3, a1: -THC - 0.35, lookY: 3 }, push: 0 })
    // S12 stagnant lagoon beside the beach
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: arr(fw(1, 1, lerp(150, 54, k), lerp(-14, -10.5, k), lerp(3.2, 3.8, k))), look: arr(fw(1, 1, lerp(110, 22, k), -5, 1.6)) }; })
    // S13 the gaps open and the tide flushes through
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: arr(cp(GAPS[1] + lerp(0.1, -0.01, k), lerp(R + 70, R - 60, k), lerp(20, 12, k))), look: arr(cp(GAPS[1] + lerp(0.0, -0.03, k), lerp(R - 10, R - 120, k), 0)) }; })
    // S14-S15 compaction rigs roll in and shake the sand
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: arr(fw(3, 1, lerp(8, 92, k), 11.5, lerp(5, 12, k))), look: arr(fw(3, 1, lerp(30, 104, k), 0, lerp(4, 6, k))) }; })
    // S16 Gus naps on a probe
    .follow(T0(16), (t, u) => { RF.g.updateMatrixWorld(true); const h = rigs[1].localToWorld(V3(4.2, 16.5, 0)); const a = lerp(1.2, 0.35, ease.cruise(u)) + A, r = lerp(13, 7.5, ease.inOut(u));
      return { pos: [h.x + Math.sin(a) * r, h.y + lerp(4, 1.2, u), h.z + Math.cos(a) * r], look: [h.x, h.y - lerp(1.0, 0.3, u), h.z] }; })
    // S17 skim along a frond of villas and beaches
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: arr(fw(2, 1, lerp(128, 18, k), -11, lerp(7, 9, k))), look: arr(fw(2, 1, lerp(100, -12, k), -2, 3)) }; })
    // S18 golden-hour crane-out to the whole palm
    .add({ t0: T0(18), from: { pos: arr(fw(4, 1, 70, -12, 9)), look: arr(fw(4, 1, 40, 0, 3)) }, to: { pos: [330, 260, 250], look: [0, 0, -70] }, ease: ease.inOut, push: 0, drift: 0.2 })
    // S19 Gus on the frond-tip palm
    .add({ t0: T0(19), orbit: { center: [tipP.x, tipP.y - 1, tipP.z], radius: 15, radius2: 9.5, height: 6, height2: 3.6, a0: A + 0.9, a1: A - 0.2, lookY: 1.4 }, push: 0 });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(5), T0(9), T0(14), at(/^94$/, T0(4)), at(/^16$/, T0(7)), at(/^11$/, T0(10)), at(/^7$/, T0(10)), at(/^100$/, T0(13)), at(/^12$/, T0(15)), at(/^200$/, T0(15)), at(/^70$/, T0(17)), T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  pinPlan.forEach(([, a]) => a != null && sfx.push({ t: a, type: 'pop' }));
  sfx.push({ t: T0(12) + 1.2, type: 'pop' }, { t: T0(16) + 1.9, type: 'pop' }, { t: T0(19) + 0.8, type: 'pop' });
  [0, 1, 2].forEach(k => sfx.push({ t: T0(1) + 1.2 + k * 0.35, type: 'thud' }));
  sfx.push({ t: T0(11) + 1.9, type: 'thud' }, { t: T0(13) + 0.6, type: 'ding' }, { t: T0(16) + 1.7, type: 'thud' }, { t: T0(18) + 0.6, type: 'ding' });

  // dynamic instanced meshes: their bounding spheres go stale, so never frustum-cull them
  scene.traverse(o => { if (o.isInstancedMesh) o.frustumCulled = false; });
  // labels and bubbles draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  console.error(`palm: ${fronds.length} fronds, ${parts.reduce((a, p) => a + p.rth.length, 0)} rocks, ${dots.length} dots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
