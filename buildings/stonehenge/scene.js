// Stonehenge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (metres, real scale): ring centre at the origin, north = -z, east = +x. Solstice axis points NE.
import { withFollow, inst, stoneGeo, boulderGeo, bendLintel, sledge, haulTeam, liveLabel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;

  const AX = Math.PI * 3 / 4;                                   // NE: pos = (r sin a, 0, r cos a)
  const pol = (r, a, y = 0) => [r * Math.sin(a), y, r * Math.cos(a)];
  const axis = new THREE.Vector3(Math.sin(AX), 0, Math.cos(AX));
  const R = 15, UH = 4.1, STEP = Math.PI * 2 / 30;

  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const sarsenMat = M(0xb3ab98), sarsenMat2 = M(0xa59d8a), blueMat = M(0x71808f), woodMat = M(0x8a6440), chalkMat = M(0xefeadc);

  // ---------------- landscape ----------------
  kit.plane(scene, [3000, 3000], 0x9cc47a, [0, 0, 0]);
  const r0 = rng(11);
  // grass tufts + chalk pebbles + flowers: close-up detail so moving cameras register motion
  const tufts = [], pebbles = [], flowers = [];
  const scatter = (n, rMax, fn) => { for (let i = 0; i < n; i++) { const a = r0() * Math.PI * 2, r = Math.sqrt(r0()) * rMax; fn(r * Math.sin(a), r * Math.cos(a), i); } };
  scatter(9000, 150, (x, z) => tufts.push({ p: [x, 0.2, z], s: [0.9 + r0(), 0.7 + r0() * 1.2, 0.9 + r0()], r: r0() * 6 }));
  scatter(2500, 140, (x, z) => pebbles.push({ p: [x, 0.05, z], s: [0.15 + r0() * 0.25, 0.1, 0.12 + r0() * 0.2], r: r0() * 6 }));
  scatter(1400, 140, (x, z) => flowers.push({ p: [x, 0.35, z], s: [1, 1, 1], r: 0 }));
  inst(scene, M(0x7fae5c), tufts, new THREE.ConeGeometry(0.16, 0.45, 4), false);
  inst(scene, M(0xe9e4d4), pebbles, null, false);
  inst(scene, M(0xf6d65a, { emissive: 0x6a5200, emissiveIntensity: 0.3 }), flowers, new THREE.IcosahedronGeometry(0.09, 0), false);
  // henge: chalk ditch + low bank, the Avenue running out along the axis
  const ditch = new THREE.Mesh(new THREE.RingGeometry(50, 54, 96), chalkMat); ditch.rotation.x = -Math.PI / 2; ditch.position.y = 0.03; ditch.receiveShadow = true; scene.add(ditch);
  const bank = new THREE.Mesh(new THREE.TorusGeometry(47, 2.2, 6, 96), M(0x8fb86d)); bank.rotation.x = Math.PI / 2; bank.scale.z = 0.35; bank.receiveShadow = true; scene.add(bank);
  for (const s of [-1, 1]) {
    const b = kit.box(scene, [3, 0.7, 360], 0x8fb86d, [0, 0, 0]); const c = axis.clone().multiplyScalar(54 + 180);
    b.position.set(c.x + s * 11 * axis.z, 0, c.z - s * 11 * axis.x); b.rotation.y = AX;
  }
  // the Heel Stone, out on the axis
  const heel = new THREE.Mesh(stoneGeo(2.6, 4.9, 2.2, rng(5), 0.35, 0.7), sarsenMat2); heel.position.set(...pol(78, AX)); heel.rotation.set(0, AX, 0.12); heel.castShadow = heel.receiveShadow = true; scene.add(heel);
  // modern context: the A303 with traffic, woods, and a Neolithic camp of round huts
  kit.box(scene, [3000, 0.12, 10], 0x5d6166, [0, 0, 170]);
  for (let x = -1500; x < 1500; x += 9) kit.box(scene, [4, 0.14, 0.25], 0xf4f1ea, [x, 0, 170]);
  const cars = [];
  for (let n = 0; n < 16; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), dir: n % 2 ? 1 : -1, x0: n * 61, v: 14 + (n % 4) * 2 });
  on(t => cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t * c.dir) % 1000) + 1000) % 1000; c.g.position.set(x, 0, 170 + c.dir * 2.4); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }));
  const rT = rng(21);
  for (let i = 0; i < 140; i++) {
    const a = rT() * Math.PI * 2, r = 110 + rT() * 260, x = r * Math.sin(a), z = r * Math.cos(a);
    if (Math.abs(z - 170) < 14) continue;
    const toAx = Math.abs(x * axis.z - z * axis.x), along = x * axis.x + z * axis.z; if (along > 0 && toAx < 25) continue;
    kit.tree(scene, [x, 0, z], 1.8 + rT() * 1.6);
  }
  for (let i = 0; i < 70; i++) kit.tree(scene, [-500 + rT() * 1000, 0, -330 - rT() * 120], 2.6 + rT() * 2);    // West Woods direction (north)
  const camp = new THREE.Group(); scene.add(camp);
  for (let i = 0; i < 9; i++) {
    const [x, , z] = pol(118 + (i % 3) * 9, AX - 0.95 + i * 0.07);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 2.2, 10), M(0xb79a6c)); w.position.set(x, 1.1, z); w.castShadow = true; camp.add(w);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(3.8, 3.2, 10), M(0x9b7b45)); rf.position.set(x, 3.8, z); rf.castShadow = true; camp.add(rf);
  }
  const campers = kit.crowd(scene, 26, [100, -30, 125, 10], 0, 4);
  on(t => campers.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1; }));

  // ---------------- the monument ----------------
  // 30 sarsen uprights with two tenons each; local x = tangent (increasing angle), local z = radial
  const ups = [], tenonMat = M(0xb3ab98, { emissive: 0xffa640, emissiveIntensity: 0 });
  const rS = rng(30);
  for (let i = 0; i < 30; i++) {
    const a = AX + (i + 0.5) * STEP;
    const m = new THREE.Mesh(stoneGeo(2.1, UH, 1.1, rS, 0.14, 0.9), i % 3 ? sarsenMat : sarsenMat2);
    m.position.set(...pol(R, a)); m.rotation.y = a; m.castShadow = m.receiveShadow = true; scene.add(m);
    for (const s of [-1, 1]) { const tn = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.32, 0.45), tenonMat); tn.position.set(s * 0.52, UH + 0.12, 0); m.add(tn); }
    m.visible = false; ups.push({ m, a });
  }
  // 30 lintels (ring space), each with two mortise holes and a tongue on its +angle end
  const LL = 3.1, LH = 0.8, LT = 1.0;
  const lintelMat = M(0xb8b09c, { transparent: true }), mortMat = M(0x3a3026, { emissive: 0xff7a2b, emissiveIntensity: 0 });
  const lints = [];
  for (let j = 0; j < 30; j++) {
    const geo = bendLintel(LL, LH, LT, R);
    const m = new THREE.Mesh(geo, lintelMat); m.castShadow = m.receiveShadow = true;
    const g = new THREE.Group(); g.add(m); g.rotation.y = AX + (j + 1) * STEP; g.position.y = UH; scene.add(g);
    for (const s of [-1, 1]) { const a = s * (STEP / 2 - 0.52 / R); const h = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.5), mortMat); h.position.set(R * Math.sin(a), 0.16, R * Math.cos(a)); h.rotation.y = a; h.visible = false; g.add(h); }
    const tg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.42), M(0xd8cdb2, { emissive: 0xff7a2b, emissiveIntensity: 0 }));
    const ta = LL / 2 / R + 0.1 / R; tg.position.set(R * Math.sin(ta), LH / 2, R * Math.cos(ta)); tg.rotation.y = ta; g.add(tg);
    g.visible = false; lints.push({ g, m, geo, tongue: tg, morts: g.children.filter(o => o !== m && o !== tg) });
  }
  // five trilithons in a horseshoe that opens to the NE
  const SW = AX + Math.PI, tris = [];
  [[-1.75, 9.2, 6.0], [-0.9, 8.3, 6.5], [0, 7.6, 7.3], [0.9, 8.3, 6.5], [1.75, 9.2, 6.0]].forEach(([da, r, h], n) => {
    const g = new THREE.Group(); g.position.set(...pol(r, SW + da)); g.rotation.y = SW + da; scene.add(g);
    const legs = [-1, 1].map(s => { const m = new THREE.Mesh(stoneGeo(2.0, h, 1.3, rS, 0.12, 0.88), sarsenMat2); m.position.x = s * 1.15; m.castShadow = m.receiveShadow = true; g.add(m); return m; });
    const top = new THREE.Mesh(stoneGeo(4.6, 1.0, 1.3, rS, 0.08, 1), sarsenMat); top.position.y = h; top.castShadow = true; g.add(top);
    g.visible = false; tris.push({ g, legs, top, h, n });
  });
  // bluestones: an outer circle and an inner horseshoe
  const blues = [];
  for (let i = 0; i < 40; i++) { const a = AX + (i + 0.5) * Math.PI * 2 / 40; const m = new THREE.Mesh(stoneGeo(0.9, 1.9 + rS() * 0.5, 0.7, rS, 0.2, 0.8), blueMat); m.position.set(...pol(11.8, a)); m.rotation.y = a; m.castShadow = true; m.visible = false; scene.add(m); blues.push(m); }
  for (let i = 0; i < 13; i++) { const a = SW - 1.6 + i * 3.2 / 12; const m = new THREE.Mesh(stoneGeo(0.8, 2.2, 0.6, rS, 0.15, 0.85), blueMat); m.position.set(...pol(5.6, a)); m.rotation.y = a; m.castShadow = true; m.visible = false; scene.add(m); blues.push(m); }

  // ---------------- naive version: rough boulders ----------------
  const boulders = [], rB = rng(7);
  for (let i = 0; i < 11; i++) {
    const a = i * Math.PI * 2 / 11, s = 1.6 + rB() * 0.7;
    const geo = boulderGeo(s, rB); geo.computeBoundingBox();
    const m = new THREE.Mesh(geo, i % 2 ? sarsenMat : sarsenMat2); m.castShadow = m.receiveShadow = true;
    m.position.set(...pol(R, a)); scene.add(m);
    boulders.push({ m, top: geo.boundingBox.max.y, fall: [(rB() - 0.5) * 2.4, (rB() - 0.5) * 2.4], d: rB() * 0.9 });
  }
  const gusRock = boulders[0];                                  // at angle 0 (south, +z), facing the cameras

  // ---------------- haul rig: a sarsen on a sledge over timber rails, pulled north->south ----------------
  const HX = -40;
  const rig = new THREE.Group(); scene.add(rig);
  sledge(kit, rig, 7.2, 2.8);
  const bigStone = new THREE.Mesh(stoneGeo(2.1, 6.6, 1.1, rng(3), 0.12, 0.92), sarsenMat); bigStone.rotation.x = Math.PI / 2; bigStone.position.set(0, 1.1, -3.3); bigStone.castShadow = true; rig.add(bigStone);
  const teamG = new THREE.Group(); teamG.position.z = 3.6; rig.add(teamG);
  const team = haulTeam(kit, teamG, 11, 1.25, 1.7, 1.5);
  const rails = [];
  for (let k = 0; k < 5; k++) {
    const g = new THREE.Group(); scene.add(g);
    for (const x of [-1.15, 1.15]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 5.6, 7), woodMat); l.rotation.x = Math.PI / 2; l.position.set(x, 0.17, 0); l.castShadow = true; g.add(l); }
    for (const z of [-2, 0, 2]) kit.box(g, [3.4, 0.14, 0.3], 0x7a5636, [0, 0, z]);
    rails.push(g);
  }
  const hold = () => 0;
  const zRig = t => -120 + 1.5 * (t - clamp(t - T0(5), 0, T0(6) + 0.2 - T0(5)));
  const lblNo = ['NO METAL', 'NO WHEELS', 'NO CRANES'].map(s => kit.label(scene, s, [0, 0, 0], 1.3, { color: '#ffe9a8' }));
  const noT = [at(/metal/i) ?? 2.6, at(/wheels/i) ?? 3.4, at(/cranes/i) ?? 4.4];
  const lbl25t = kit.label(scene, '≈ 25 t', [0, 0, 0], 1.1);
  const lbl25k = kit.label(scene, '25 km NORTH', [0, 0, 0], 0.9, { color: '#ffe9a8' });
  const t25t = at(/^25/, T0(5)) ?? T0(5) + 1.2, t25k = at(/^25/, t25t + 0.5) ?? T0(5) + 3.5;

  // ---------------- bluestone convoy from Wales (west -> east) ----------------
  const convoy = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); g.rotation.y = Math.PI / 2; scene.add(g);              // local +z -> world +x
    sledge(kit, g, 3.6, 1.7);
    const st = new THREE.Mesh(stoneGeo(1.0, 2.8, 0.75, rng(40 + k), 0.18, 0.85), blueMat); st.rotation.x = Math.PI / 2; st.position.set(0, 0.95, -1.4); st.castShadow = true; g.add(st);
    const tg = new THREE.Group(); tg.position.z = 1.8; g.add(tg);
    convoy.push({ g, team: haulTeam(kit, tg, 5, 1.2, 1.2, 1.2) });
  }
  const BZ = -6, bx = (t, k) => -112 + 1.5 * (t - T0(8)) - k * 13;
  const lblWales = kit.label(scene, 'WALES → 200+ km', [0, 0, 0], 1.3, { color: '#cfe6ff' });
  const lbl25 = kit.label(scene, '2–5 t EACH', [0, 0, 0], 1.3);
  const tWales = at(/^Wales/i, T0(8)) ?? T0(8) + 1.2, tTons = at(/^2$|^two/i, T0(8) + 1.5) ?? T0(8) + 4;

  // ---------------- workyard (south of the ring): pit raising + lintel crib ----------------
  const yard = new THREE.Group(); scene.add(yard);
  const PX = -8, PZ = 34;
  kit.box(yard, [5.2, 0.06, 3.0], 0x4a3b2c, [PX - 0.3, 0.01, PZ]);                         // the pit with its ramp
  kit.box(yard, [2.6, 0.08, 3.0], 0x2e251c, [PX - 1.4, 0.01, PZ]);
  const spoil = new THREE.Mesh(boulderGeo(1.5, rng(9)), chalkMat); spoil.scale.set(1.6, 0.7, 1); spoil.position.set(PX + 1.5, 0, PZ - 4.2); spoil.castShadow = true; yard.add(spoil);
  for (let k = 0; k < 6; k++) kit.rod(yard, [PX - 3.1, 0, PZ - 1.4 + k * 0.56], [PX - 3.3, 2.4, PZ - 1.4 + k * 0.56], 0.08, 0x7a5636, { shadow: true });
  const rollers = [];
  for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.8, 8), woodMat); l.rotation.x = Math.PI / 2; l.position.set(PX + 2 + k * 1.3, 0.24, PZ); l.castShadow = true; yard.add(l); rollers.push(l); }
  const pivot = new THREE.Group(); yard.add(pivot);
  const pitStone = new THREE.Mesh(stoneGeo(1.1, 5.6, 2.1, rng(13), 0.12, 0.92), sarsenMat); pitStone.rotation.z = -Math.PI / 2; pitStone.castShadow = true; pivot.add(pitStone);
  const AF = new THREE.Vector3(PX - 4.4, 5.0, PZ);                                         // A-frame apex
  for (const s of [-1, 1]) kit.rod(yard, [PX - 5.6, 0, PZ + s * 1.6], AF.toArray(), 0.13, 0x7a5636, { shadow: true });
  const pitTeamG = new THREE.Group(); pitTeamG.position.set(PX - 7, 0, PZ); pitTeamG.rotation.y = -Math.PI / 2; yard.add(pitTeamG);
  const pitTeam = haulTeam(kit, pitTeamG, 8, 1.2, 1.1, 0.5); pitTeam.ropes.forEach(r => (r.visible = false));
  const rope1 = kit.rod(yard, [0, 0, 0], [0, 1, 0], 0.06, 0xc9a56a), rope2 = kit.rod(yard, AF.toArray(), [PX - 7.4, 1.1, PZ], 0.06, 0xc9a56a);
  const setRod = (m, A, B) => { m.position.copy(A); const d = B.clone().sub(A); m.scale.set(1, Math.max(0.01, d.length()), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };

  // lintel demo: two uprights, a lintel, a timber crib and levers
  const LX = 9, LZ = 30, CZ = 33.6;
  for (const s of [-1, 1]) { const m = new THREE.Mesh(stoneGeo(1.7, UH, 1.1, rng(17 + s), 0.1, 0.92), sarsenMat2); m.position.set(LX + s * 1.25, 0, LZ); m.castShadow = m.receiveShadow = true; yard.add(m); }
  const dLint = new THREE.Mesh(stoneGeo(4.0, 0.8, 1.0, rng(19), 0.06, 1), M(0xbdb5a1, { emissive: 0xff3b1f, emissiveIntensity: 0 })); dLint.castShadow = true; yard.add(dLint);
  const crib = [], LAY = 12, LYH = UH / LAY;
  for (let n = 0; n < LAY; n++) {
    const g = new THREE.Group(); g.position.set(LX, n * LYH, CZ); yard.add(g);
    for (let k = -1; k <= 1; k++) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(LYH / 2, LYH / 2, n % 2 ? 2.8 : 4.8, 7), woodMat); l.castShadow = true;
      if (n % 2) { l.rotation.x = Math.PI / 2; l.position.set(k * 1.7, LYH / 2, 0); } else { l.rotation.z = Math.PI / 2; l.position.set(0, LYH / 2, k * 0.95); }
      g.add(l);
    }
    crib.push(g);
  }
  const levers = [-1, 1].map(s => kit.rod(yard, [0, 0, 0], [0, 1, 0], 0.09, 0x6d4c2e, { shadow: true }));
  const dim = kit.rod(yard, [LX + 2.7, 0, LZ + 0.8], [LX + 2.7, UH, LZ + 0.8], 0.06, 0xffffff);
  const ticks = [0, UH].map(y => kit.box(yard, [0.7, 0.08, 0.08], 0xffffff, [LX + 2.7, y - 0.04, LZ + 0.8]));
  const lbl4 = kit.label(scene, '4 m', [LX + 4.1, UH * 0.55, LZ + 0.8], 0.95);
  const warn = kit.label(scene, '!', [0, 0, 0], 1.8, { color: '#ff4a2e', stroke: '#ffffff' });
  const yardPeople = kit.crowd(yard, 6, [LX - 3, CZ + 2.2, LX + 3, CZ + 3.4], 0, 12);

  // ---------------- labels for the ring ----------------
  const counter = liveLabel(scene, [0, 11, 0], 6, { maxChars: 4 });
  const lblMT = kit.label(scene, 'MORTISE + TENON', [0, 0, 0], 0.75, { color: '#ffe9a8' });
  const lblTG = kit.label(scene, 'TONGUE + GROOVE', [0, 0, 0], 0.75, { color: '#ffe9a8' });
  const tMort = at(/^mort|^mord/i, T0(15)) ?? T0(15) + 2.2, tTong = at(/^tongue/i, T0(15)) ?? T0(15) + 4.4;
  const diam = kit.rod(scene, [...pol(R, AX + STEP * 13.5, 5.6)], [...pol(R, AX + STEP * 28.5, 5.6)], 0.09, 0xffffff);
  const lbl30 = kit.label(scene, '30 m', [0, 7.4, 0], 2.4);
  const lblSun = kit.label(scene, 'MIDSUMMER SUNRISE', [0, 0, 0], 2.2, { color: '#ffe9a8' });
  const lblWin = kit.label(scene, '+ MIDWINTER SUNSET', [0, 0, 0], 2.2, { color: '#ffd0a0' });
  const tSum = at(/midsummer/i, T0(18)) ?? T0(18) + 1.0, tWin = at(/midwinter/i, T0(18)) ?? T0(18) + 2.6;
  const title = kit.label(scene, 'STONEHENGE', [0, 16.5, 0], 4.4);
  const sub = kit.label(scene, 'Wiltshire · c. 2500 BC', [0, 10.8, 0], 2.0);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.2);

  // sun + light beam along the axis
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(24, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe29a, fog: false })); scene.add(sunBall);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false, transparent: true, opacity: 0.25, depthWrite: false })); sunBall.add(halo);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.0, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 1), beamMat); beam.rotation.y = AX; scene.add(beam);

  // Gus
  const gus = kit.pigeon(scene, 0.75); gus.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b, d = 0.4) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a, d); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(Math.max(0.55 * prog(t, T0(18) - 0.2, 1.2), prog(t, T0(19) - 0.2, 1.4)));
    const zr = zRig(t);
    focusSun(t >= T0(5) && t < T0(9) ? (t >= T0(8) ? -80 : HX) : 0, t >= T0(5) && t < T0(8) ? zr : 0);

    // sun: low at dawn in the hook, rising on the axis at the end
    const sunY = t < T0(1) ? lerp(6, 16, t / T0(1)) : lerp(-26, 34, prog(t, T0(18), D(18) + 0.5, ease.out));
    sunBall.visible = t < T0(1) || t >= T0(18);
    sunBall.position.set(axis.x * 640, sunY, axis.z * 640);

    // haul rig (S0, S5-S7)
    rig.visible = t < T0(1) || (t >= T0(5) && t < T0(8));
    rig.position.set(HX, 0, zr);
    const teamOn = t < T0(1) || t >= T0(6) + 0.1;
    teamG.visible = teamOn; if (teamOn && t >= T0(6)) kit.popScale(teamG, prog(t, T0(6) + 0.1, 0.4, ease.back)); else teamG.scale.setScalar(1);
    team.update(t, t < T0(5) || t >= T0(6) + 0.2);
    rails.forEach((g, k) => { const base = Math.floor(zr / 5.4) * 5.4; const z = base + (k - 1) * 5.4; g.position.set(HX, 0, z); g.visible = rig.visible; });
    lblNo.forEach((l, k) => { show(l, t, noT[k], k < 2 ? noT[k + 1] : T0(1)); l.position.set(HX + 0.5, 4.6, zr + 8.5); });
    lbl25t.position.set(HX, 3.6, zr - 3.2); show(lbl25t, t, t25t, t25k);
    lbl25k.position.set(HX, 3.6, zr - 3.2); show(lbl25k, t, t25k, T0(6));

    // S1-S3 boulders: pop in, Gus lands and one wobbles, then they all lean and topple
    boulders.forEach((b, n) => {
      b.m.visible = t >= T0(1) && t < T0(4) + 0.6;
      if (!b.m.visible) return;
      const k = prog(t, T0(1) + 0.15 + n * 0.17, 0.4, ease.back);
      b.m.scale.setScalar(Math.max(0.001, k) * (1 - prog(t, T0(4), 0.5)));
      const wob = n === 0 && t >= T0(2) + 0.3 && t < T0(3) + 0.5 ? Math.sin((t - T0(2)) * 14) * 0.08 : 0;
      const f = prog(t, T0(3) + 0.25 + b.d, 0.9, ease.out);
      b.m.rotation.set(b.fall[0] * f * 0.55, 0, b.fall[1] * f * 0.55 + wob);
      b.m.position.y = -0.35 * f;
    });

    // S4 the 30 uprights rise, the trilithons follow; counter
    ups.forEach((u, i) => {
      const order = (i + 12) % 30, ta = T0(4) + 0.2 + order * 0.075;
      u.m.visible = t >= ta; if (u.m.visible) u.m.scale.set(1, Math.max(0.001, prog(t, ta, 0.45, ease.back)), 1);
    });
    const nUp = clamp(Math.floor((t - T0(4) - 0.2) / 0.075) + 1, 0, 30);
    counter.userData.set(String(nUp)); show(counter, t, T0(4) + 0.2, T0(5));
    tris.forEach(tr => {
      const ta = T0(4) + 2.4 + tr.n * 0.12; tr.g.visible = t >= ta;
      if (tr.g.visible) tr.legs.forEach(l => l.scale.set(1, Math.max(0.001, prog(t, ta, 0.5, ease.back)), 1));
      tr.top.visible = t >= T0(17) + 0.6 + tr.n * 0.2; if (tr.top.visible) tr.top.position.y = tr.h + 5 * (1 - prog(t, T0(17) + 0.6 + tr.n * 0.2, 0.5, ease.in));
    });
    blues.forEach((b, n) => { const ta = T0(9) + n * 0.01; b.visible = t >= ta; });

    // S8 bluestone convoy
    convoy.forEach((c, k) => { c.g.visible = t >= T0(8) && t < T0(9); c.g.position.set(bx(t, k), 0, BZ); c.team.update(t + k, true); });
    lblWales.position.set(bx(t, 0) - 4, 4.4, BZ); show(lblWales, t, tWales, tTons);
    lbl25.position.set(bx(t, 0) - 4, 4.4, BZ); show(lbl25, t, tTons, T0(9));

    // workyard (S9-S13)
    yard.visible = t >= T0(9) && t < T0(14);
    // S10: slide over rollers, tip into the pit, haul upright
    const t10 = T0(10), a1 = prog(t, t10, 0.9, ease.inOut), a2 = prog(t, t10 + 0.9, 0.6, ease.in), a3 = prog(t, t10 + 1.5, D(10) - 1.6, ease.inOut);
    const px = lerp(lerp(PX + 3.2, PX - 0.6, a1), PX - 1.7, a2), py = lerp(0.48 + 0.55, -1.5, a2);
    pivot.position.set(px, py, PZ); pivot.rotation.z = lerp(0, 0.36, a2) + (Math.PI / 2 - 0.36) * a3;
    rollers.forEach((l, k) => (l.rotation.y = 0, l.rotation.z = 0, l.rotation.order = 'XYZ', l.rotation.x = Math.PI / 2, l.position.x = PX + 2 + k * 1.3 - a1 * 0.4));
    const top = new THREE.Vector3(px + Math.cos(pivot.rotation.z) * 5.4, py + Math.sin(pivot.rotation.z) * 5.4, PZ);
    rope1.visible = rope2.visible = t >= t10 + 1.3; setRod(rope1, top, AF);
    pitTeam.update(t, t >= t10 + 1.5 && a3 < 0.99);
    // S11-S12: lintel on the ground, crib grows under it, then it slides onto the uprights; S13: slides off
    const cribK = prog(t, T0(12) + 0.15, D(12) - 1.1, ease.linear) * LAY;
    crib.forEach((g, n) => { g.visible = t >= T0(12) && cribK > n; if (g.visible) g.scale.setScalar(Math.max(0.01, prog(cribK, n, 0.6, ease.back))); });
    const ly = t < T0(12) ? 0 : Math.min(UH, Math.floor(cribK) * LYH + (cribK % 1) * LYH * 0.9);
    const slideOn = prog(t, T1(12) - 0.9, 0.8, ease.inOut), slideOff = prog(t, T0(13) + 0.6, 1.6, ease.in);
    dLint.position.set(LX + 2.2 * slideOff + (slideOff > 0.7 ? 1.4 * (slideOff - 0.7) : 0), ly - 2.6 * Math.max(0, slideOff - 0.75) * 4 * 0, lerp(CZ, LZ, slideOn));
    dLint.rotation.z = -0.5 * clamp((slideOff - 0.55) / 0.45);
    if (slideOff > 0.6) dLint.position.y = UH - 1.4 * ease.in(clamp((slideOff - 0.6) / 0.4));
    dLint.material.emissiveIntensity = t >= T0(13) ? 0.35 + 0.25 * Math.sin(t * 12) : 0;
    levers.forEach((lv, k) => {
      lv.visible = t >= T0(12) && t < T1(12) - 0.9;
      const s = k ? 1 : -1, rock = Math.sin(t * 9 + k * Math.PI) * 0.35;
      const A = new THREE.Vector3(LX + s * 2.6, Math.max(0, ly - 0.2), CZ + 1.7), B = new THREE.Vector3(LX + s * 2.3, ly + 0.2 + rock, CZ - 0.2);
      setRod(lv, new THREE.Vector3(LX + s * 2.9, ly + 1.3 + rock, CZ + 2.6), new THREE.Vector3(LX + s * 1.6, ly - 0.05, CZ));
      void A; void B;
    });
    yardPeople.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12 + (t >= T0(12) ? 0 : 0); });
    [dim, ...ticks].forEach(o => (o.visible = t >= T0(11) && t < T0(12)));
    dim.scale.y = UH * prog(t, T0(11) + 0.2, 0.6, ease.out) + 0.01;
    show(lbl4, t, at(/^4$|^four/i, T0(11)) ?? T0(11) + 1.6, T0(12));
    warn.position.set(LX + 2.2, UH + 2.4, LZ); show(warn, t, T0(13) + 0.4, T0(14));

    // S14-S15 joints at lintels 18/19; S17 the rest of the ring closes and bends
    const xr = t >= T0(15) && t < T0(16) ? prog(t, T0(15), 0.4) * (1 - prog(t, T1(15) - 0.4, 0.4)) : 0;
    lintelMat.opacity = 1 - 0.45 * xr; lintelMat.depthWrite = xr < 0.3;
    tenonMat.emissiveIntensity = t >= T0(14) && t < T0(16) ? 0.5 + 0.4 * Math.sin(t * 8) : 0;
    mortMat.emissiveIntensity = xr * (0.6 + 0.4 * Math.sin(t * 8));
    const bend = prog(t, T0(17) + 0.4, D(17) - 0.6, ease.inOut);
    lints.forEach((L, j) => {
      let ta, from = 'drop';
      if (j === 18) ta = T0(15) + 0.4; else if (j === 19) ta = tTong - 0.6; else { const d = Math.min(Math.abs(j - 18.5), 30 - Math.abs(j - 18.5)); ta = T0(17) + 0.2 + d * 0.13; }
      L.g.visible = t >= ta; if (!L.g.visible) return;
      const k = prog(t, ta, j >= 18 && j <= 19 ? 0.9 : 0.4, ease.out);
      L.g.position.y = UH + 3.5 * (1 - k);
      L.g.rotation.y = AX + (j + 1) * STEP + (j === 19 ? 0.05 * (1 - prog(t, ta + 0.6, 0.5, ease.inOut)) : 0);
      L.morts.forEach(h => (h.visible = xr > 0.05));
      L.tongue.material.emissiveIntensity = j === 18 && t >= tTong - 0.2 && t < T0(16) ? 0.7 : 0;
      if (L.geo.userData.k !== bend) { L.geo.userData.setBend(bend); L.geo.userData.k = bend; }
    });
    const c18 = new THREE.Vector3(...pol(R + 1.2, AX + 19.5 * STEP, UH + 2.3));
    lblMT.position.copy(c18); show(lblMT, t, tMort, tTong);
    lblTG.position.copy(c18); show(lblTG, t, tTong, T0(16));
    diam.visible = t >= T0(17) + 1.0 && t < T0(18); kit.growRod(diam, prog(t, T0(17) + 1.0, 0.9, ease.out));
    show(lbl30, t, at(/^30/, T0(17)) ?? T0(17) + 3.5, T0(18));

    // S18 sunrise on the axis
    beam.visible = t >= T0(18); const bk = prog(t, T0(18) + 0.6, 1.6, ease.out);
    beam.scale.z = 90 * bk + 0.01; const bc = axis.clone().multiplyScalar(-8 + 45 * bk); beam.position.set(bc.x, 0.12, bc.z); beamMat.opacity = 0.45 * bk;
    const sp = axis.clone().multiplyScalar(40); lblSun.position.set(sp.x, 9, sp.z); show(lblSun, t, tSum, tWin);
    lblWin.position.set(sp.x, 9, sp.z); show(lblWin, t, tWin, T0(19));

    // S19-S20 titles
    show(title, t, T0(19) + 0.5, T0(20)); show(sub, t, T0(19) + 1.0, T0(20));

    // Gus: S2 on the boulder, S16 on lintel 18, S20 on lintel 19
    let gOn = false;
    if (t >= T0(2) - 0.2 && t < T0(4)) {
      gOn = true; const k = prog(t, T0(2) - 0.2, 0.9, ease.out), b = gusRock.m.position;
      gus.position.set(b.x + lerp(-9, 0, k), gusRock.top - 0.35 + lerp(7, 0, k) + (t > T0(3) + 0.3 ? lerp(0, 4, prog(t, T0(3) + 0.3, 0.8)) : 0), b.z + lerp(5, 0, k) + (t > T0(3) + 0.3 ? lerp(0, 6, prog(t, T0(3) + 0.3, 0.8)) : 0));
      gus.rotation.set(0, -0.9 + (t > T0(3) + 0.3 ? 1.2 : 0), gusRock.m.rotation.z * 1.5);
      gus.userData.flap(t, k < 0.98 || t > T0(3) + 0.3 || (t > T0(2) + 0.3 && t < T0(2) + 0.8));
    } else if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16), 1.0, ease.out), p = new THREE.Vector3(...pol(R, AX + 19 * STEP, UH + LH));
      gus.position.set(p.x + lerp(6, 0, k), p.y + lerp(5, 0, k), p.z + lerp(7, 0.1, k));
      const w = k > 0.97 ? Math.sin((t - T0(16)) * 11) : 0;
      gus.rotation.set(w * 0.08, 0.9 + w * 0.15, w * 0.32);
      gus.userData.flap(t, k < 0.97 || Math.abs(Math.sin((t - T0(16)) * 3)) > 0.8);
    } else if (t >= T0(19) + 0.3) {
      gOn = true; const k = prog(t, T0(19) + 0.3, 1.4, ease.out), p = new THREE.Vector3(...pol(R, AX + 20 * STEP, UH + LH));
      gus.position.set(p.x + lerp(10, 0, k), p.y + lerp(8, 0, k), p.z + lerp(9, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    const gp = new THREE.Vector3(...pol(R, AX + 20 * STEP, UH + LH));
    nextB.position.set(gp.x + 0.3, gp.y + 1.6, gp.z + 0.3); show(nextB, t, T0(20) + 0.7, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const L18 = new THREE.Vector3(...pol(R, AX + 19 * STEP, UH)), L19 = new THREE.Vector3(...pol(R, AX + 20 * STEP, UH));
  const J = new THREE.Vector3(...pol(R, AX + 19.5 * STEP, UH + 0.4));
  const out = a => new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
  const oJ = out(AX + 19.5 * STEP), tJ = new THREE.Vector3(oJ.z, 0, -oJ.x);
  // S0 hook: low tracking shot beside the haul team, sunrise behind
  dir.follow(0, (t, u) => { const z = zRig(t); return { pos: [HX - 7.5 + 2 * u, 1.3 + 1.2 * u, z + lerp(-1, 12, ease.cruise(u))], look: [HX + 6, 2.2, z + lerp(7, 9, u)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 32, radius2: 25, height: 9, height2: 6, a0: 0.5, a1: -0.5, lookY: 1 }, push: 0 })
    .add({ t0: T0(2) - 0.2, from: { pos: [3.5, 3.4, 22.5], look: [0, 1.9, 15] }, to: { pos: [9, 6.5, 33], look: [0, 1.2, 6] }, push: 0, drift: 0.25 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 42, radius2: 30, height: 16, height2: 7, a0: 0.9, a1: -0.3, lookY: 2.5 }, push: 0 })
    .follow(T0(5), (t, u) => { const z = zRig(t); return { pos: [HX + lerp(6, 4.5, u), lerp(2.6, 2.0, u), z + lerp(2.5, -1.5, u)], look: [HX, lerp(1.6, 2.4, u), z - 3] }; })
    .follow(T0(6), (t, u) => { const z = zRig(t); return { pos: [HX + lerp(7, 5, u), lerp(2.0, 3.4, u), z + lerp(-2, 13, ease.cruise(u))], look: [HX, 1.4, z + lerp(3, 9, u)] }; })
    .follow(T0(8), (t, u) => { const x = bx(t, 0); return { pos: [x + lerp(-4, 3, u), lerp(1.7, 2.6, u), BZ + lerp(5.5, 6.5, u)], look: [x - lerp(1, 7, u), 1.2, BZ] }; })
    .add({ t0: T0(9), from: { pos: [PX + 4, 2.4, PZ + 10], look: [PX - 1, 1.0, PZ] }, to: { pos: [PX - 1, 3.4, PZ + 12.5], look: [PX - 2.5, 2.4, PZ] }, push: 0.06, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [LX + 7, 1.6, LZ + 10], look: [LX, 1.4, LZ + 1.5] }, to: { pos: [LX + 2, 2.6, LZ + 11], look: [LX, 2.2, LZ + 1] }, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [LX - 7, 2.4, CZ + 8], look: [LX, 1.6, CZ] }, to: { pos: [LX + 5, 6.0, CZ + 8.5], look: [LX, 3.6, LZ + 1.5] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(13), from: { pos: [LX - 3, 6.2, LZ + 8], look: [LX + 1, 3.8, LZ] }, to: { pos: [LX + 2, 4.4, LZ + 9], look: [LX + 2, 3.2, LZ] }, push: 0.05, drift: 0.2 })
    .follow(T0(14), (t, u) => {
      const k = ease.cruise(u), d = lerp(5.5, 9.5, clamp((t - T0(14)) / 1.5));
      const p = J.clone().addScaledVector(oJ, d).addScaledVector(tJ, lerp(-3.5, 3.0, k)); p.y = UH + lerp(1.6, 3.4, k);
      return { pos: p.toArray(), look: [J.x, UH + 0.8, J.z] };
    })
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), p = L18.clone().addScaledVector(oJ, lerp(5.2, 3.4, k)).addScaledVector(tJ, lerp(-2.5, 1.5, k)); p.y = UH + lerp(2.4, 1.6, k); return { pos: p.toArray(), look: [L18.x, UH + 1.4, L18.z] }; })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 34, radius2: 25, height: 15, height2: 8, a0: 0.4, a1: -1.0, lookY: 3 }, push: 0 })
    .follow(T0(18), (t, u) => { const k = ease.cruise(u), p = axis.clone().multiplyScalar(lerp(-34, -20, k)); const l = axis.clone().multiplyScalar(90); return { pos: [p.x + 3 * (1 - k), lerp(7.5, 6.2, k), p.z], look: [l.x, lerp(5, 9, k), l.z] }; })
    .add({ t0: T0(19), from: { pos: [44, 20, 48], look: [0, 9, 0] }, to: { pos: [25, 8, 28], look: [0, 10, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(20), orbit: { center: L19.toArray(), radius: 8, radius2: 5, height: 3.4, height2: 1.8, a0: 0.9, a1: -0.4, lookY: 1.2 }, push: 0 });

  // punches on the punchlines and numbers
  dir.punch([T0(2), T0(9), T0(14), at(/^30$/, T0(4)), t25t, t25k, at(/^200/), at(/^4$/, T0(11)), at(/^30$/, T0(17)), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [...noT, T0(1) + 0.2, T0(4) + 0.2, t25t, t25k, tWales, tTons, tMort, tTong, T0(19) + 0.5, T0(20) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.6, type: 'thud' }, { t: T1(10) - 0.2, type: 'thud' }, { t: T1(12) - 0.1, type: 'thud' }, { t: T0(13) + 2.0, type: 'thud' }, { t: T0(6), type: 'ding' }, { t: T0(15) + 1.3, type: 'thud' }, { t: T0(18) + 1, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
