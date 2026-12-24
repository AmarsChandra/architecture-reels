// Lotte World Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south. Tower at the origin (1 unit ≈ 2 m up the tower), Seokchon Lake to the south,
// the air base runway far to the south-west (compressed), old Seoul (palace) to the north.
import { TB, TL, FL, W0, fy, wFinal, skinXZ, glassTexture, towerSkin, planShape, bandShell, seamRibbon,
  instBoxes, withFollow, liveLabel, jet, mixer, lathe, palace } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 500; scene.fog.far = 1900;
  renderer.localClippingEnabled = true;

  // ---------------- ground, lake, roads ----------------
  const LAKE = { x: 70, z: 160, rx: 125, rz: 62 };
  const PIT = 30;
  kit.water(scene, [LAKE.rx * 2 + 30, LAKE.rz * 2 + 30], [LAKE.x, -0.8, LAKE.z]);
  const gs = new THREE.Shape(); gs.moveTo(-2000, -2000); gs.lineTo(2000, -2000); gs.lineTo(2000, 2000); gs.lineTo(-2000, 2000); gs.lineTo(-2000, -2000);
  const lh = new THREE.Path(); lh.absellipse(LAKE.x, -LAKE.z, LAKE.rx, LAKE.rz, 0, Math.PI * 2, true); gs.holes.push(lh);
  const ph = new THREE.Path(); ph.moveTo(-PIT, -PIT); ph.lineTo(-PIT, PIT); ph.lineTo(PIT, PIT); ph.lineTo(PIT, -PIT); ph.lineTo(-PIT, -PIT); gs.holes.push(ph);
  const gGeo = new THREE.ShapeGeometry(gs, 32); gGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gGeo, kit.mat(0xd8d2c6)); ground.receiveShadow = true; scene.add(ground);
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  const lot = pl(-PIT, -PIT, PIT, PIT, 0.02, 0xcfc8ba);                      // plaza paving over the pit hole
  pl(-120, -110, -PIT, 38, 0.03, 0xcfc8ba); pl(PIT, -110, 40, 38, 0.03, 0xcfc8ba);
  pl(-PIT, -110, PIT, -PIT, 0.03, 0xcfc8ba); pl(-PIT, PIT, PIT, 38, 0.03, 0xcfc8ba);
  pl(-58, -100, -36, 30, 0.04, 0x9ccf7a);
  const ASPH = 0x5f6368;
  const ROADZ = 56, ROADX = -72;
  pl(-2000, ROADZ - 9, 2000, ROADZ + 9, 0.05, ASPH);
  pl(ROADX - 9, -2000, ROADX + 9, 2000, 0.06, ASPH);
  const dash = [];
  for (let x = -1200; x < 1200; x += 8) dash.push({ p: [x, 0.1, ROADZ], s: [4, 0.02, 0.3] });
  for (let z = -1200; z < 1200; z += 8) dash.push({ p: [ROADX, 0.1, z], s: [0.3, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  // lake ring path + trees
  const rT = rng(21), trees = [];
  for (let n = 0; n < 90; n++) { const a = n / 90 * Math.PI * 2, r = 1.12 + rT() * 0.08; trees.push(kit.tree(scene, [LAKE.x + Math.cos(a) * LAKE.rx * r, 0, LAKE.z + Math.sin(a) * LAKE.rz * r], 1.5 + rT() * 0.6)); }
  for (let n = 0; n < 28; n++) trees.push(kit.tree(scene, [-56 + rT() * 18, 0, -95 + rT() * 120], 1.4 + rT() * 0.5));

  // Magic Island: castle + gyro swing ride
  const ISL = [LAKE.x - 20, LAKE.z - 6];
  const isl = new THREE.Group(); isl.position.set(ISL[0], 0, ISL[1]); scene.add(isl);
  const islM = new THREE.Mesh(new THREE.CylinderGeometry(30, 32, 1.4, 28), kit.mat(0x9ccf7a)); islM.position.y = -0.3; islM.receiveShadow = true; isl.add(islM);
  kit.box(isl, [14, 10, 10], 0xf4f1ea, [-8, 0, 4]);
  for (const [x, z, h] of [[-15, -1, 16], [-1, -1, 16], [-15, 9, 14], [-1, 9, 14], [-8, 4, 22]]) {
    kit.box(isl, [3.4, h, 3.4], 0xf4f1ea, [x, 0, z]);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 8), kit.mat(0x4f7fd6)); cone.position.set(x, h + 3, z); cone.castShadow = true; isl.add(cone);
  }
  const ride = new THREE.Group(); ride.position.set(14, 0, -6); isl.add(ride);
  kit.box(ride, [1.6, 34, 1.6], 0xe86a5c, [0, 0, 0]);
  const rideTop = new THREE.Group(); rideTop.position.y = 30; ride.add(rideTop);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1, 16), kit.mat(0xf2c14e)); rideTop.add(disc);
  const seats = [];
  for (let n = 0; n < 12; n++) {
    const piv = new THREE.Group(); const a = n / 12 * Math.PI * 2; piv.position.set(Math.cos(a) * 8.5, 0, Math.sin(a) * 8.5); piv.rotation.y = -a; rideTop.add(piv);
    kit.rod(piv, [0, 0, 0], [0, -9, 0], 0.08, 0x333333);
    kit.box(piv, [1.2, 1.0, 1.2], P.cars[n % 7], [0, -10, 0]);
    seats.push(piv);
  }
  on(t => { rideTop.rotation.y = t * 1.6; seats.forEach(s => (s.rotation.z = 0.75)); });

  // ---------------- runway (Seoul Air Base, compressed) ----------------
  const RC = V3(-430, 0, 580), hdg = V3(0, 0, 0).sub(RC).setY(0).normalize();
  const side = V3(-hdg.z, 0, hdg.x);
  const baseAng = Math.atan2(-hdg.x, -hdg.z), RUNROT = THREE.MathUtils.degToRad(3);
  const runway = new THREE.Group(); runway.position.copy(RC); runway.rotation.y = baseAng; scene.add(runway);
  const airfield = new THREE.Mesh(new THREE.PlaneGeometry(130, 440), kit.mat(0x9ccf7a)); airfield.rotation.x = -Math.PI / 2; airfield.position.y = 0.08; airfield.receiveShadow = true; runway.add(airfield);
  kit.box(runway, [16, 0.14, 330], 0x4a4f55, [0, 0.08, 0]);
  kit.box(runway, [6, 0.14, 300], 0x5c6168, [34, 0.08, 0]);                     // taxiway
  for (let z = -150; z < 150; z += 14) kit.box(runway, [0.7, 0.05, 7], 0xffffff, [0, 0.24, z]);
  for (let x = -6; x <= 6; x += 2.4) kit.box(runway, [1.2, 0.05, 10], 0xffffff, [x, 0.24, 152]);
  for (const x of [52, 75]) { kit.box(runway, [18, 9, 20], 0xb9c0c6, [x, 0, 60]); kit.box(runway, [18, 9, 20], 0xb9c0c6, [x, 0, 90]); }
  const parked = [];
  for (let n = 0; n < 3; n++) { const j = jet(kit, runway, 0x8e959c); j.position.set(34, 2.0, 40 + n * 22); parked.push(j); }
  // flight path: from the runway's far end to beyond the tower, climbing
  const pathY = d => 3 + Math.max(0, d - 120) * 0.12;
  const PLEN = 1150;
  const pathMat = mk(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.6 });
  const pathRod = kit.rod(runway, [0, pathY(0) + 1, 160], [0, pathY(PLEN + 160) + 1, -PLEN], 1.1, 0, { material: pathMat });
  pathRod.visible = false;
  const flyJets = [jet(kit, runway, 0x7d868f), jet(kit, runway, 0x7d868f)];
  const flyJet = (j, d) => { j.position.set(0, pathY(d + 160) + 1.6, -d); j.rotation.x = Math.atan(0.12) * (d > -40 ? 1 : 0); };
  // hook jet (low pass over the road, straight at the empty lot)
  const hookJet = jet(kit, scene, 0x6f7881); hookJet.scale.setScalar(2);
  const hitD = RC.length();                                   // distance from runway centre to tower
  const hitP = RC.clone().addScaledVector(hdg, hitD).setY(pathY(hitD + 160) + 1);
  const warn = kit.label(scene, '!', [hitP.x, hitP.y + 70, hitP.z], 80, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lbl3 = kit.label(scene, '3°', [0, 0, 0], 70, { color: '#ffd54a' }); lbl3.visible = false;

  // ---------------- city (instanced) ----------------
  const rC = rng(555), A = [], B = [], G = [];
  const skip = (x, z) => Math.abs(x) < 125 && z > -125 && z < 45 || x > -150 && x < 40 && z > 40 && z < 140 || Math.hypot((x - LAKE.x) / (LAKE.rx + 30), (z - LAKE.z) / (LAKE.rz + 30)) < 1 ||
    Math.abs(z - ROADZ) < 18 || Math.abs(x - ROADX) < 18 || Math.hypot(x - RC.x, z - RC.z) < 250 || Math.hypot(x, z + 600) < 110 || Math.hypot(x - ISL[0], z - ISL[1]) < 40;
  for (let x = -1100; x < 1100; x += 34) for (let z = -1100; z < 1100; z += 34) {
    const cx = x + (rC() - 0.5) * 6, cz = z + (rC() - 0.5) * 6;
    if (skip(cx, cz) || rC() > 0.82) continue;
    const dist = Math.hypot(cx, cz), slabby = rC() > 0.45;            // Korean apartment slabs
    const w = slabby ? 12 : 16 + rC() * 10, d = slabby ? 26 + rC() * 4 : 16 + rC() * 10;
    let h = slabby ? 30 + rC() * 22 : 12 + Math.pow(rC(), 2) * (dist < 500 ? 55 : 35);
    if (cz > ROADZ && cz < 300 && Math.abs(cx - 60) < 260) h = Math.min(h, 22);
    (rC() > 0.5 ? A : B).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 3; y < h - 2; y += 4) G.push({ p: [cx, y, cz], s: [w + 0.3, 1.2, d + 0.3] });
  }
  const cityG = new THREE.Group(); scene.add(cityG);
  instBoxes(cityG, kit.mat(0xe2dccf), A); instBoxes(cityG, kit.mat(0xc3c9d0), B); instBoxes(cityG, kit.mat(0x7d9cae, { roughness: 0.35 }), G, false);
  // mountains around the basin
  const rM = rng(9);
  for (let n = 0; n < 26; n++) { const a = n / 26 * Math.PI * 2, r = 1350 + rM() * 250, h = 120 + rM() * 180; const m = new THREE.Mesh(new THREE.ConeGeometry(220 + rM() * 120, h, 6), kit.mat(0x8fb07a)); m.position.set(Math.cos(a) * r, h / 2 - 5, Math.sin(a) * r); scene.add(m); }
  // old Seoul palace to the north
  const PAL = [0, -600];
  palace(kit, scene, PAL, 1.2);
  const lblOld = kit.label(scene, 'OLD SEOUL', [PAL[0], 78, PAL[1]], 30); lblOld.visible = false;

  // Lotte World Mall podium east of the tower
  const podium = new THREE.Group(); scene.add(podium);
  kit.box(podium, [70, 20, 74], 0xe6dfd2, [80, 0, -8]);
  kit.box(podium, [70.4, 3, 74.4], 0x7d9cae, [80, 9, -8], { roughness: 0.35 });
  kit.box(podium, [44, 12, 40], 0xd9d2c3, [80, 20, -8]);

  // ---------------- traffic + people ----------------
  const vehicles = [];
  [[ROADZ - 6, 1, 16], [ROADZ - 2.5, 1, 13], [ROADZ + 2.5, -1, 14], [ROADZ + 6, -1, 17]].forEach(([z, d, v], li) => {
    for (let n = 0; n < 22; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n + li * 2) % 7]), ax: 'x', c: z, d, v: v + (n % 3) * 1.5, o: n * 62 + li * 23 });
  });
  [[ROADX - 5, 1, 14], [ROADX + 5, -1, 15]].forEach(([x, d, v], li) => {
    for (let n = 0; n < 16; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3 + li) % 7]), ax: 'z', c: x, d, v, o: n * 80 + li * 31 });
  });
  const L = 1600;
  on(t => vehicles.forEach(o => {
    const s = (((o.o + o.v * t) % L) + L) % L - L / 2, pos = o.d * s;
    if (o.ax === 'x') { o.g.position.set(pos, 0, o.c); o.g.rotation.y = o.d > 0 ? 0 : Math.PI; }
    else { o.g.position.set(o.c, 0, pos); o.g.rotation.y = o.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const rW = rng(77), walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), a0: rW() * 6.28, v: (rW() > 0.5 ? 1 : -1) * (0.03 + rW() * 0.03), r: 33 + rW() * 16 });
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), lake: true, a0: rW() * 6.28, v: (rW() > 0.5 ? 1 : -1) * (0.012 + rW() * 0.01), r: 1.06 + rW() * 0.03 });
  on(t => walkers.forEach((w, n) => {
    const a = w.a0 + w.v * t;
    if (w.lake) w.p.position.set(LAKE.x + Math.cos(a) * LAKE.rx * w.r, Math.abs(Math.sin(t * 8 + n)) * 0.1, LAKE.z + Math.sin(a) * LAKE.rz * w.r);
    else { const x = Math.cos(a) * w.r, z = Math.sin(a) * w.r; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, z); w.p.visible = !(x > 40 && z < 30) && !(t >= T0(7) && t < T0(8)); }
  }));

  // ---------------- the tower ----------------
  const towerG = new THREE.Group(); scene.add(towerG);
  const clipA = new THREE.Plane(V3(0, -1, 0), 1e5), clipB = new THREE.Plane(V3(0, 1, 0), 1e5);
  const skinMat = mk(0xffffff, { roughness: 0.22, metalness: 0.35, transparent: true, emissive: 0xffb36b, emissiveIntensity: 0 });
  skinMat.map = glassTexture(); skinMat.side = THREE.DoubleSide; skinMat.clippingPlanes = [clipA, clipB]; skinMat.clipIntersection = true;
  const skin = towerSkin(skinMat); towerG.add(skin);
  // core, mega-columns, outriggers, belt trusses (x-ray)
  const coreMat = mk(0xb5b0a6, { transparent: true, opacity: 1 });
  const core = kit.box(towerG, [13, TB - 0.5, 13], 0, [0, 0, 0], { material: coreMat }); core.visible = false;
  const xray = new THREE.Group(); towerG.add(xray); xray.visible = false;
  const colMat = mk(0x9aa1a8, { transparent: true, opacity: 1 });
  const colBase = [[-8, -1], [8, -1], [1, -8], [1, 8]].flatMap(([a, b]) => b === -1 ? [[a, -(W0 - 2.5)], [a, W0 - 2.5]] : [[-(W0 - 2.5), b * 1 - (b > 0 ? 0 : 0)], [W0 - 2.5, b]]);
  const colAt = ([x, z], y) => { const s = wFinal(y / TB) / W0; return [x * s, y, z * s]; };
  colBase.forEach(c => { for (let k = 0; k < 8; k++) kit.rod(xray, colAt(c, TB * k / 8), colAt(c, TB * (k + 1) / 8), 0.9, 0, { material: colMat }); });
  const trussMat = mk(P.cable, { emissive: P.cable, emissiveIntensity: 0.3 });
  const OUT = [fy(40), fy(73)], trusses = [];
  const ordered = colBase.slice().sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  OUT.forEach(y0 => {
    const y1 = y0 + FL * 3, list = [];
    ordered.forEach((c, i) => {
      const a = colAt(c, y0), b = colAt(c, y1), cx = Math.sign(c[0]) * (Math.abs(c[0]) > 9 ? 6.5 : Math.min(6.5, Math.abs(c[0]))), cz = Math.sign(c[1]) * (Math.abs(c[1]) > 9 ? 6.5 : Math.min(6.5, Math.abs(c[1])));
      list.push(kit.rod(xray, [cx, y0, cz], a, 0.5, 0, { material: trussMat }), kit.rod(xray, [cx, y1, cz], b, 0.5, 0, { material: trussMat }), kit.rod(xray, [cx, y0, cz], b, 0.4, 0, { material: trussMat }));
      const n = ordered[(i + 1) % ordered.length], na = colAt(n, y0), nb = colAt(n, y1);
      list.push(kit.rod(xray, a, na, 0.45, 0, { material: trussMat }), kit.rod(xray, b, nb, 0.45, 0, { material: trussMat }), kit.rod(xray, a, nb, 0.35, 0, { material: trussMat }));
    });
    trusses.push(list);
  });
  // elevator shaft + double-deck cab
  const shaftMat = mk(0x3a3f47, { transparent: true, opacity: 0.6 });
  const shaft = kit.box(towerG, [4.6, fy(118), 4.6], 0, [0, 0, 0], { material: shaftMat }); shaft.visible = false;
  const cab = new THREE.Group(); towerG.add(cab); cab.visible = false;
  const cabMat = mk(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.9 });
  kit.box(cab, [4, 2.2, 4], 0, [0, 0, 0], { material: cabMat }); kit.box(cab, [4, 2.2, 4], 0, [0, 2.5, 0], { material: cabMat });
  const streaks = [];
  for (let n = 0; n < 26; n++) { const s = kit.box(towerG, [0.18, 7, 0.18], 0xffffff, [0, 0, 0], { emissive: 0xffffff, emissiveIntensity: 0.6 }); s.castShadow = false; s.userData.o = [(n % 2 ? 1 : -1) * (3 + (n * 1.7) % 4), (n * 37) % 60, (n % 3 - 1) * 3]; streaks.push(s); }
  const lbl10 = kit.label(scene, '10 m/s', [0, 0, 0], 4.6, { color: '#ffd54a' }); lbl10.visible = false;
  // seam
  const seamMat = mk(0xfff4d6, { emissive: 0xffe2a0, emissiveIntensity: 1.1 }); seamMat.side = THREE.DoubleSide;
  const seam = seamRibbon(seamMat, 1.4); towerG.add(seam); seam.visible = false;
  const seamLine = kit.rod(scene, [0, 110, -wFinal(110 / TB) - 0.5], [PAL[0], 40, PAL[1] + 30], 0.9, 0, { material: seamMat }); seamLine.visible = false;
  // program bands
  const PROG = [[14, 38, 0x4f8fd6, 'OFFICES'], [42, 71, 0x6cc3a0, 'HOMES'], [76, 101, 0xf2b632, 'HOTEL'], [117, 123, 0xe86a9c, 'VIEW']];
  const bands = PROG.map(([a, b, c, txt]) => {
    const m = mk(c, { transparent: true, opacity: 0.72, emissive: c, emissiveIntensity: 0.35 }); m.side = THREE.DoubleSide;
    const mesh = bandShell(m, fy(a), fy(b)); towerG.add(mesh); mesh.visible = false;
    const yc = (fy(a) + fy(b)) / 2, w = wFinal(yc / TB);
    const l = kit.label(scene, txt, [(w + 16) * 0.707, yc, -(w + 16) * 0.707], 8); l.visible = false;
    return { mesh, l, m };
  });
  // lantern (diagrid crown) + rooftop crane
  const lanternMat = mk(0xdfe3e6, { roughness: 0.4, metalness: 0.4 });
  const lantern = new THREE.Group(); towerG.add(lantern);
  const lanR = y => lerp(wFinal(1) - 0.3, 5.2, (y - TB) / (TL - TB));
  const pieces = [];
  const NL = 12, TIERS = 3;
  for (let tr = 0; tr < TIERS; tr++) {
    const ya = TB + (TL - TB) * tr / TIERS, yb = TB + (TL - TB) * (tr + 1) / TIERS;
    for (let k = 0; k < NL; k++) for (const sgn of [1, -1]) {
      const a0 = (k + (tr % 2) * 0.5) / NL * Math.PI * 2, a1 = a0 + sgn * Math.PI / NL;
      pieces.push(kit.rod(lantern, [Math.cos(a0) * lanR(ya), ya, Math.sin(a0) * lanR(ya)], [Math.cos(a1) * lanR(yb), yb, Math.sin(a1) * lanR(yb)], 0.32, 0, { material: lanternMat }));
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(lanR(yb), 0.35, 6, 32), lanternMat); ring.rotation.x = Math.PI / 2; ring.position.y = yb; lantern.add(ring); pieces.push(ring);
  }
  pieces.forEach(p => (p.visible = false));
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.6, 24), lanternMat); topCap.position.y = TL; lantern.add(topCap); topCap.visible = false;
  const cr = kit.crane(scene, [-3, 3], 46, 30); cr.group.position.y = TB; cr.group.visible = false;
  const lift = kit.box(scene, [1.2, 6, 1.2], 0xdfe3e6, [0, 0, 0], { center: true }); lift.visible = false;
  const lbl20 = kit.label(scene, '20 t', [0, 0, 0], 5, { color: '#ffd54a' }); lbl20.visible = false;

  // sky deck at floor 118 (glass floor at the east edge)
  const Y118 = fy(118), w118 = wFinal(Y118 / TB);
  const deck = new THREE.Group(); towerG.add(deck); deck.visible = false;
  const dsh = planShape(Y118, 0.3);
  const GX0 = w118 - 0.4, GX1 = w118 + 4.4;                     // glass bay cantilevered past the facade
  const dGeo = new THREE.ShapeGeometry(dsh, 8); dGeo.rotateX(-Math.PI / 2);
  const dslab = new THREE.Mesh(dGeo, kit.mat(0x8a7f74)); dslab.position.y = Y118; dslab.receiveShadow = true; deck.add(dslab);
  const glassM = mk(0xbfe6ff, { transparent: true, opacity: 0.3, roughness: 0.1 }); glassM.depthWrite = false;
  const glassF = kit.box(deck, [GX1 - GX0, 0.12, 6], 0, [(GX0 + GX1) / 2, Y118 - 0.06, 0], { material: glassM }); glassF.castShadow = false;
  for (const z0 of [-3, 3]) { kit.box(deck, [GX1 - GX0, 1.2, 0.08], 0, [(GX0 + GX1) / 2, Y118, z0], { material: glassM }).castShadow = false; kit.box(deck, [GX1 - GX0, 0.12, 0.16], 0x3a3f47, [(GX0 + GX1) / 2, Y118 + 1.2, z0]); kit.box(deck, [GX1 - GX0, 0.1, 0.14], 0x3a3f47, [(GX0 + GX1) / 2, Y118 - 0.1, z0]); }
  kit.box(deck, [0.08, 1.2, 6], 0, [GX1, Y118, 0], { material: glassM }).castShadow = false;
  kit.box(deck, [0.16, 0.12, 6], 0x3a3f47, [GX1, Y118 + 1.2, 0]); kit.box(deck, [0.14, 0.1, 6], 0x3a3f47, [GX1, Y118 - 0.1, 0]);
  const visitors = [];
  for (const [x, z] of [[GX0 + 1.6, -1.7], [GX0 + 3.2, 1.6], [w118 - 3.0, -4.6], [w118 - 4.2, 3.8], [w118 - 6.5, -1.5], [w118 - 2.5, 5.6], [w118 - 8.0, 3.0]]) visitors.push(kit.person(deck, [x, Y118, z], 0.95));
  const lbl478 = kit.label(scene, '478 m', [GX1 - 1.0, Y118 + 4.6, -4.0], 2.6, { color: '#ffd54a' }); lbl478.visible = false;
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const nope = kit.bubble(scene, 'Nope.', [0, 0, 0], 2.0); nope.visible = false;
  const lblNext = kit.bubble(scene, 'Next?', [0, 0, 0], 3); lblNext.visible = false;

  // ---------------- props for other beats ----------------
  // S1 height label
  const lbl555 = kit.label(scene, '555 m', [0, TL + 12, 0], 13); lbl555.visible = false;
  // S6 weight: cracks + label
  const cracks = [], rK = rng(6);
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2 + rK() * 0.2, len = 14 + rK() * 16; const c = kit.box(scene, [len, 0.06, 0.5], 0x3a2f28, [Math.cos(a) * (W0 + 1 + len / 2), 0.08, Math.sin(a) * (W0 + 1 + len / 2)]); c.rotation.y = -a; c.castShadow = false; c.visible = false; cracks.push(c); }
  const lbl750 = kit.label(scene, '750,000 t', [-30, 46, 34], 10, { color: '#ff6b3d', stroke: '#ffffff' }); lbl750.visible = false;
  // S7 pit + mat + trucks
  const pit = new THREE.Group(); scene.add(pit); pit.visible = false;
  const PD = 18, soil = 0x9b7a55;
  kit.box(pit, [2 * PIT, 1, 2 * PIT], 0x7d7a74, [0, -PD - 1, 0]);
  kit.box(pit, [2 * PIT, PD, 1], soil, [0, -PD, -PIT]); kit.box(pit, [2 * PIT, PD, 1], soil, [0, -PD, PIT]);
  kit.box(pit, [1, PD, 2 * PIT], soil, [-PIT, -PD, 0]); kit.box(pit, [1, PD, 2 * PIT], soil, [PIT, -PD, 0]);
  for (let y = -PD + 3; y < 0; y += 3) for (const s of [-1, 1]) { kit.box(pit, [2 * PIT, 0.3, 0.3], 0x6a5640, [0, y, s * (PIT - 0.6)]); kit.box(pit, [0.3, 0.3, 2 * PIT], 0x6a5640, [s * (PIT - 0.6), y, 0]); }
  const MATH = 3.25;
  const mat = kit.box(pit, [2 * PIT - 4, MATH, 2 * PIT - 4], 0xbdb8ae, [0, -PD, 0]);
  const rebar = new THREE.Group(); pit.add(rebar);
  for (let x = -PIT + 4; x <= PIT - 4; x += 3) { kit.box(rebar, [0.15, 0.15, 2 * PIT - 6], 0x8a4a2e, [x, -PD + MATH - 0.2, 0]); kit.box(rebar, [2 * PIT - 6, 0.15, 0.15], 0x8a4a2e, [0, -PD + MATH - 0.2, x]); }
  const workers = kit.crowd(pit, 14, [-PIT + 5, -PIT + 5, PIT - 5, PIT - 5], -PD, 4);
  const pumps = [], streamsP = [];
  for (const [x, z, ry] of [[-PIT - 8, -12, 0], [-PIT - 8, 12, 0], [-12, PIT + 8, Math.PI / 2], [14, PIT + 8, Math.PI / 2]]) {
    const m = mixer(kit, pit, 0xe86a5c); m.position.set(x, 0, z); m.rotation.y = ry; pumps.push(m);
    const tip = [x * 0.45, 4, z * 0.45];
    pit.add(kit.rod(pit, [x, 3.5, z], [x * 0.75, 14, z * 0.75], 0.35, 0xe86a5c));
    pit.add(kit.rod(pit, [x * 0.75, 14, z * 0.75], tip, 0.3, 0xe86a5c));
    const st = kit.rod(pit, tip, [tip[0], -PD, tip[2]], 0.5, 0x9c978d); streamsP.push(st);
  }
  const queue = [];
  for (let n = 0; n < 9; n++) { const m = mixer(kit, pit, [0xf2b632, 0xffffff, 0x4f8fd6][n % 3]); queue.push(m); }
  const lbl65 = kit.label(scene, '6.5 m', [-PIT + 8, -PD + 7, PIT - 6], 4, { color: '#ffd54a' }); lbl65.visible = false;
  const clock = liveLabel(scene, [0, 9, 0], 7, { color: '#ffffff', maxChars: 5 }); clock.visible = false;
  // S8 wind streaks
  const wind = [], rWd = rng(31);
  for (let n = 0; n < 70; n++) { const s = kit.box(scene, [30 + rWd() * 24, 1.5, 1.5], 0xffffff, [0, 0, 0], { emissive: 0xffffff, emissiveIntensity: 1.0 }); s.castShadow = false; s.visible = false; wind.push({ s, y: 60 + rWd() * 200, z: -60 + rWd() * 150, o: rWd() * 400, v: 140 + rWd() * 60 }); }
  // S9 label
  const lblCore = kit.label(scene, 'CORE + 8 COLUMNS', [0, 0, 0], 6); lblCore.visible = false;
  // S11 brush + porcelain props
  const ghost = c => mk(c, { transparent: true, opacity: 0.85, roughness: 0.4 });
  const brush = new THREE.Group(); scene.add(brush); brush.position.set(-95, 0, 40);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 150, 12), ghost(0x8a5a3a)); handle.position.y = 175; brush.add(handle);
  const bristle = lathe(ghost(0x2d2d33), [[0, 0], [3, 8], [9, 35], [11, 60], [10.5, 85], [5, 100], [0, 100]]); brush.add(bristle);
  const vase = new THREE.Group(); scene.add(vase); vase.position.set(150, 0, -30); vase.scale.setScalar(0.8);
  const vaseM = lathe(ghost(0xa9cbb7), [[0, 0], [16, 0], [26, 18], [40, 55], [36, 85], [18, 108], [12, 120], [16, 128], [0, 128]], 32); vase.add(vaseM);
  [brush, vase].forEach(o => (o.visible = false));
  // runway rotation is timed later; titles
  const title = kit.label(scene, 'LOTTE WORLD TOWER', [0, TL + 82, 0], 34); title.visible = false;
  const sub = kit.label(scene, 'Seoul · 2017', [0, TL + 30, 0], 22); sub.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * (sun.userData.k || 0), sun.position.y, z + 140); };

  // word cues
  const wOff = at(/office/i, T0(12), T0(12) + 1), wHome = at(/home/i, T0(12), T0(12) + 2.5), wHot = at(/hotel/i, T0(12), T0(12) + 4), wView = at(/view/i, T0(12), T0(12) + 5.8);
  const w555 = at(/five|555/i, T0(1), T0(1) + 2.2), w3 = at(/three|^3/i, T0(5), T0(5) + 2.4), w750 = at(/seven|750/i, T0(6), T0(6) + 2.2);
  const w65 = at(/six|6/i, T0(7), T0(7) + 3), w30 = at(/thirty|30/i, T0(7), T0(7) + 5), w8 = at(/eight|^8/i, T0(9), T0(9) + 2.3);
  const w20 = at(/twenty|20/i, T0(14), T0(14) + 2.5), w478 = at(/four|478/i, T0(16) + 2.5, T0(16) + 3.2), w10 = at(/^ten|^10/i, T0(18), T0(18) + 3.8);

  // S12 camera (shared with the programme labels so they sit beside the tower)
  const camS12 = u => {
    const y = lerp(30, 236, ease.inOut(u)), a = lerp(-0.25, -0.75, u), r = lerp(118, 100, u);
    return { pos: [Math.cos(a) * r, y + 10, Math.sin(a) * r], look: [0, y, 0] };
  };
  // ---------------- timeline ----------------
  const RISE = T0(1) + 0.4, MORPH0 = T0(11) + 0.4, MORPH1 = MORPH0 + 3.0;
  on(t => {
    const gold = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gold); sun.userData.k = gold;
    focusSun(t >= T0(3) && t < T0(6) ? RC.x * 0.5 : 0, t >= T0(3) && t < T0(6) ? RC.z * 0.5 : 0);

    // --- tower presence + form
    const towerOn = t >= RISE && !(t >= T0(7) && t < T0(8));
    towerG.visible = towerOn;
    const rise = prog(t, RISE, 1.8, ease.out);
    towerG.scale.y = Math.max(0.001, rise);
    const f = prog(t, MORPH0, MORPH1 - MORPH0, ease.inOut);
    skin.userData.set(f);
    // S6 sink
    const sink = t >= T0(6) && t < T0(7) ? -2.2 * prog(t, w750, 0.5, ease.in) : 0;
    towerG.position.y = sink;
    // S8 sway, damped in S9
    let sway = 0;
    if (t >= T0(8) && t < T0(10)) sway = Math.sin((t - T0(8)) * 4.2) * 0.022 * prog(t, T0(8), 0.6) * (1 - prog(t, T0(9) + 1.6, 1.4));
    towerG.rotation.z = sway; towerG.rotation.x = sway * 0.4;
    cityG.position.x = t >= T0(8) && t < T0(9) ? Math.sin(t * 47) * 0.35 * prog(t, T0(8) + 1.2, 0.3) : 0;
    // x-ray (S9 trusses, S18 elevator)
    const xr9 = t >= T0(9) && t < T0(10) ? prog(t, T0(9), 0.5) : 0, xr18 = t >= T0(18) && t < T0(19) ? prog(t, T0(18), 0.4) : 0;
    const xr = Math.max(xr9, xr18);
    skinMat.opacity = 1 - 0.84 * xr; skinMat.depthWrite = xr < 0.5;
    skinMat.emissiveIntensity = 0.12 * gold;
    xray.visible = xr9 > 0.05; core.visible = xr > 0.05;
    coreMat.opacity = xr18 > 0 ? 1 - 0.65 * xr18 : 1; coreMat.depthWrite = xr18 < 0.5;
    trusses.forEach((list, k) => list.forEach((r, n) => { const k2 = prog(t, T0(9) + 1.4 + k * 1.0 + n * 0.02, 0.35); kit.growRod(r, k2); }));
    trussMat.emissiveIntensity = 0.3 + 0.7 * Math.max(0, Math.sin((t - T0(9)) * 6)) * (t > T0(9) + 3.2 ? 1 : 0);
    vis(lblCore, t, T0(9) + 0.5, T0(10)); if (lblCore.visible) { const y = lerp(fy(40) - 6, fy(73) + 12, ease.inOut(clamp((t - T0(9)) / (T0(10) - T0(9))))); lblCore.position.set(0, y + 22, 0); pop(lblCore, t, w8); }
    // elevator
    shaft.visible = xr18 > 0.05; cab.visible = xr18 > 0.05;
    const up = prog(t, T0(18) + 0.5, D(18) - 0.3, ease.inOut);
    const cabY = lerp(1, Y118 - 2.6, up); cab.position.set(0, cabY, 0);
    streaks.forEach(s => { s.visible = cab.visible && up > 0.02 && up < 0.98; const [ox, oy, oz] = s.userData.o; s.position.set(ox, cabY + 30 - ((oy + t * 70) % 60), oz); });
    vis(lbl10, t, w10, T0(19)); if (lbl10.visible) { lbl10.position.set(9, cabY + 4.5, 9); pop(lbl10, t, w10); }
    // seam
    seam.visible = t >= T0(13);
    seam.geometry.setDrawRange(0, Math.floor(seam.userData.count * prog(t, T0(13) + 0.2, 1.6, ease.out) / 6) * 6);
    seamLine.visible = t >= T0(13) + 1.6 && t < T0(14); if (seamLine.visible) kit.growRod(seamLine, prog(t, T0(13) + 1.6, 1.2));
    vis(lblOld, t, T0(13) + 2.4, T0(14)); if (lblOld.visible) pop(lblOld, t, T0(13) + 2.4);
    // program bands
    const bt = [wOff, wHome, wHot, wView];
    const c12 = camS12(clamp((t - T0(12)) / (T0(13) - T0(12)))), cd = V3(c12.pos[0], 0, c12.pos[2]).normalize(), rgt = V3(-cd.z, 0, cd.x);
    bands.forEach((b, k) => {
      const on_ = t >= bt[k] - 0.1 && t < T0(13); b.mesh.visible = on_; b.l.visible = on_;
      if (on_) { const yc = (fy(PROG[k][0]) + fy(PROG[k][1])) / 2, w = wFinal(yc / TB) + 4 + b.l.userData.baseScale.x / 2; b.l.position.set(rgt.x * w, yc, rgt.z * w); pop(b.l, t, bt[k] - 0.1); b.m.opacity = 0.72 * prog(t, bt[k] - 0.1, 0.3); }
    });
    // lantern pieces
    const NP = pieces.length, l0 = T0(14) + 0.3, l1 = T0(15) + 0.4;
    pieces.forEach((p, n) => { const ta = lerp(l0, l1, n / NP); p.visible = t >= ta; if (p.isMesh && p.userData.len) kit.growRod(p, t < ta ? 0 : prog(t, ta, 0.25)); });
    topCap.visible = t >= l1;
    cr.group.visible = t >= T0(14) && t < T0(16);
    if (cr.group.visible) {
      const n = Math.min(NP - 1, Math.floor(clamp((t - l0) / (l1 - l0)) * NP)), ph_ = ((t - l0) / ((l1 - l0) / NP)) % 1;
      const a = n / NP * Math.PI * 6, r = 6.5, tx = Math.cos(a) * r, tz = Math.sin(a) * r, ty = TB + 4 + (1 - ph_) * 12;
      cr.aim(tx, ty - TB + 3.5, tz); lift.visible = true; lift.position.set(tx, ty, tz);
    } else lift.visible = false;
    vis(lbl20, t, w20, T0(15)); if (lbl20.visible) { lbl20.position.set(lift.position.x - 10, TB + 30, lift.position.z + 10); pop(lbl20, t, w20); }
    // sky deck (S16-S17): cut a band open
    const deckOn = t >= T0(16) && t < T0(18);
    deck.visible = deckOn;
    if (deckOn) { clipA.constant = Y118 + 0.05; clipA.normal.set(0, -1, 0); clipB.constant = -(Y118 + FL * 2.6); clipB.normal.set(0, 1, 0); }
    else { clipA.constant = 1e5; clipB.constant = 1e5; }
    visitors.forEach((v, n) => { if (n < 2) v.position.set(t >= T0(17) ? GX0 + 1.4 + n * 2.2 : [GX0 + 1.6, GX0 + 3.2][n], v.position.y, t >= T0(17) ? -2.3 : [-1.7, 1.6][n]); v.rotation.y = Math.sin(t * 0.8 + n) * 0.6; v.position.y = Y118 + Math.abs(Math.sin(t * 3 + n * 1.3)) * 0.05; });
    vis(lbl478, t, w478, T0(17)); if (lbl478.visible) pop(lbl478, t, w478);

    // --- S0 hook jet
    const hj = t < T0(1) + 0.3;
    hookJet.visible = hj;
    if (hj) {
      const x = -365 + 100 * t;                       // overtakes the camera low over the boulevard
      hookJet.position.set(x, 15 + 2 * t, ROADZ - 3); hookJet.rotation.set(0, -Math.PI / 2, 0);
      hookJet.rotateX(0.06); hookJet.userData.flame.scale.setScalar(1 + Math.sin(t * 40) * 0.2);
    }
    // --- runway beats (S2-S5)
    const rot = prog(t, w3 - 0.4, 1.4, ease.inOut);
    runway.rotation.y = baseAng + RUNROT * (t >= T0(5) ? rot : 0);
    pathRod.visible = t >= T0(2) + 0.6 && t < T0(6);
    if (pathRod.visible) kit.growRod(pathRod, prog(t, T0(3) + 0.3, 1.6));
    const fixed = t >= T0(5) && rot > 0.6;
    pathMat.color.set(fixed ? 0x4fd67a : 0xff4a2e); pathMat.emissive.set(fixed ? 0x4fd67a : 0xff4a2e);
    flyJets.forEach((j, k) => {
      const tt = t - T0(2) - k * 2.6; j.visible = t >= T0(2) - 0.4 && t < T0(6) && tt > -0.4;
      if (j.visible) { const d = -150 + Math.max(0, tt + 0.4) * (40 + Math.max(0, tt) * 17.7); flyJet(j, Math.min(d, hitD - 40 + (fixed ? 900 : 0))); }
    });
    vis(warn, t, T0(3) + 1.8, T0(5)); if (warn.visible) pop(warn, t, T0(3) + 1.8);
    vis(lbl3, t, w3, T0(6)); if (lbl3.visible) { const p = RC.clone().addScaledVector(hdg, 120).addScaledVector(side, -90); lbl3.position.set(p.x, 60, p.z); pop(lbl3, t, w3); }
    parked.forEach((j, n) => (j.userData.flame.visible = false));

    // --- S1 / S6 / S7 labels and props
    vis(lbl555, t, w555, T0(2)); if (lbl555.visible) pop(lbl555, t, w555);
    cracks.forEach((c, n) => { vis(c, t, w750 + n * 0.03, T0(7)); if (c.visible) c.scale.x = prog(t, w750 + n * 0.03, 0.3); });
    vis(lbl750, t, w750, T0(7)); if (lbl750.visible) pop(lbl750, t, w750);
    const pitOn = t >= T0(7) && t < T0(8);
    pit.visible = pitOn; lot.visible = !pitOn; podium.visible = true;
    if (pitOn) {
      const fill = prog(t, T0(7) + 0.6, D(7) - 0.6, ease.linear);
      mat.scale.y = Math.max(0.01, fill); rebar.position.y = -MATH * (1 - fill) + 0.05; rebar.visible = fill < 0.92;
      workers.forEach((w, n) => (w.position.y = -PD + MATH * fill + 0.05));
      streamsP.forEach(s => { s.scale.y = Math.max(0.01, s.userData.len - MATH * fill - 2); });
      pumps.forEach((m, n) => (m.userData.drum.rotation.y = t * 5 + n));
      queue.forEach((m, n) => { const s = ((t - T0(7)) * 9 + n * 13) % 117; m.position.set(ROADX + 4, 0, 160 - s); m.rotation.y = Math.PI / 2; m.userData.drum.rotation.y = t * 5 + n; });
      clock.userData.set(`${Math.round(30 * prog(t, T0(7) + 0.6, Math.max(0.5, w30 - T0(7) - 0.4), ease.linear))} h`);
    }
    vis(clock, t, T0(7) + 0.5, T0(8)); if (clock.visible) pop(clock, t, T0(7) + 0.5);
    vis(lbl65, t, w65, T0(8)); if (lbl65.visible) pop(lbl65, t, w65);
    // --- S8 wind
    wind.forEach(w => { w.s.visible = t >= T0(8) && t < T0(9) + 0.5; if (w.s.visible) { const x = -220 + ((w.o + t * w.v) % 440); w.s.position.set(x, w.y, w.z + Math.sin(x / 60) * 6); } });
    trees.forEach((tr, n) => (tr.rotation.z = t >= T0(8) && t < T0(9) ? Math.sin(t * 6 + n) * 0.12 : 0));
    // --- S11 brush + vase
    const bOn = t >= T0(11) + 1.6 && t < T0(12);
    brush.visible = bOn; vase.visible = t >= T0(11) + 3.4 && t < T0(12);
    if (brush.visible) kit.popScale(brush, prog(t, T0(11) + 1.6, 0.6, ease.back));
    if (vase.visible) kit.popScale(vase, prog(t, T0(11) + 3.4, 0.6, ease.back));

    // --- Gus: glass floor gag (S17), lantern top (S20)
    let gusOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true; const u = t - T0(17);
      const walk = prog(u, 0.0, 1.1, ease.out), back = prog(u, 2.4, 0.9, ease.inOut);
      gus.position.set(lerp(GX0 - 3.6, GX0 - 0.9, walk) - 1.6 * back, Y118 + Math.abs(Math.sin(u * 14)) * 0.08 * (walk < 0.98 || back > 0.02 ? 1 : 0), 0.6);
      gus.rotation.y = back > 0.5 ? Math.PI : 0;
      gus.children.forEach(c => { if (c.geometry && c.geometry.type === 'SphereGeometry' && c.position.y > 1.1) { } });
      gus.rotation.z = 0; gus.userData.flap(t, false);
      if (u > 1.1 && u < 2.4) gus.rotation.y = Math.sin((u - 1.1) * 16) * 0.5;
    } else if (t >= T0(19) + 1.2) {
      gusOn = true; const k = prog(t, T0(19) + 1.2, 1.6, ease.out);
      gus.position.set(lerp(-30, 0.5, k), TL + 0.3 + lerp(26, 0, k), lerp(30, 0.5, k)); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn; gus.scale.setScalar(t >= T0(19) ? 1.6 : 1.0);
    vis(nope, t, T0(17) + 1.2, T0(18)); if (nope.visible) { nope.position.set(gus.position.x + 0.4, Y118 + 2.4, 0.6); pop(nope, t, T0(17) + 1.2); }
    vis(lblNext, t, T0(20) + 0.5, 1e9); if (lblNext.visible) { lblNext.position.set(1.6, TL + 3.6, 1.2); pop(lblNext, t, T0(20) + 0.5); }

    // --- titles
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const RCs = RC.clone(), fwd = hdg.clone();
  const runPt = (along, sideOff, y) => { const p = RCs.clone().addScaledVector(fwd, along).addScaledVector(side, sideOff); return [p.x, y, p.z]; };
  // S0 hook: low and fast along the boulevard by the lake, the jet passing overhead toward the empty lot
  dir.follow(0, (t, u) => {
    const x = lerp(-330, -60, u);
    return { pos: [x, 4.2 + 4 * u, ROADZ + 9.5 - 2 * u], look: [x + 60, 12 + 8 * u, ROADZ - 8 - 40 * u] };
  });
  // S1 box rises: start low on the plaza, pull back as it shoots up
  dir.follow(T0(1), (t, u) => {
    const top = TL * prog(t, RISE, 1.8, ease.out), y = lerp(5, TL - 10, ease.cruise(u));
    const r = lerp(80, 120, u), a = lerp(-0.75, -0.15, u);
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, Math.max(10, Math.min(top, y + 25)), 0] };
  });
  // S2-S3 runway: behind the runway, jets roll, flight path draws straight into the tower
  dir.follow(T0(2), (t, u) => {
    const jp = new THREE.Vector3(); flyJets[0].getWorldPosition(jp);
    const k = ease.inOut(clamp((u - 0.4) / 0.55));
    const p = jp.clone().addScaledVector(fwd, -(24 + 60 * k)).addScaledVector(side, 13 + 14 * k); p.y += 5.5 + 25 * k;
    const ahead = jp.clone().addScaledVector(fwd, 40);
    return { pos: p.toArray(), look: [lerp(ahead.x, 0, k), lerp(ahead.y, 75, k), lerp(ahead.z, 0, k)] };
  });
  // S4-S5 the fix: fly from the runway along the (new) path toward the tower
  dir.follow(T0(4), (t, u) => {
    const k = ease.cruise(u);
    const p = V3(0, 0, 0).addScaledVector(fwd, lerp(110, 70, k)).addScaledVector(side, lerp(58, 44, k));
    return { pos: [p.x, lerp(150, 118, k), p.z], look: [RC.x * 0.55, 40, RC.z * 0.55] };
  });
  // S6 weight: low at the base looking up, cracks spreading
  dir.add({ t0: T0(6), from: { pos: [-82, 5, 88], look: [0, 30, 0] }, to: { pos: [-60, 9, 66], look: [0, 42, 0] }, push: 0, drift: 0.3 });
  // S7 pit: descend over the rim into the pit
  dir.add({ t0: T0(7), from: { pos: [-78, 52, 88], look: [0, -14, 0] }, to: { pos: [-25, 4, 27], look: [8, -16, -8] }, push: 0, drift: 0.5 });
  // S8 wind: orbit mid-height through the streaks
  dir.add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 120, height2: 170, a0: 0.9, a1: 0.2, lookY: 140 }, push: 0, drift: 0 });
  // S9 x-ray: rise past the outrigger floors
  dir.follow(T0(9), (t, u) => {
    const a = lerp(2.2, 1.2, u), r = lerp(88, 74, u), y = lerp(fy(40) - 6, fy(73) + 12, ease.inOut(u));
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, y + 4, 0] };
  });
  // S10-S11 corner close-up, then pull back as the box turns into the brush
  dir.follow(T0(10), (t, u) => {
    const k = ease.inOut(clamp((t - T0(10)) / 2.6));
    const a0 = Math.PI / 4 + lerp(-0.35, 0.2, clamp((t - T0(10)) / 2.6)), r0 = W0 * 1.35 + 9;
    const near = [Math.cos(a0) * r0, 170 + 6 * k, Math.sin(a0) * r0];
    const a1 = lerp(0.95, 0.45, u), far = [Math.cos(a1) * 330, 120, Math.sin(a1) * 330];
    return { pos: near.map((v, i) => lerp(v, far[i], k)), look: [lerp(W0 * 0.9, 0, k), lerp(170, 135, k), lerp(W0 * 0.9, 0, k)] };
  });
  // S12 programme: rise up the tower beside the labels
  dir.follow(T0(12), (t, u) => camS12(u));
  // S13 seam: north-east of the tower, seam face and old Seoul beyond
  dir.follow(T0(13), (t, u) => {
    const k = ease.inOut(clamp((t - T0(13) - 1.3) / 1.6));
    const pos = [lerp(85, 110, u), lerp(70, 170, u), lerp(-95, -150, u)];
    return { pos, look: [lerp(0, PAL[0], k), lerp(lerp(70, 160, u), 40, k), lerp(-12, PAL[1], k)] };
  });
  // S14-S15 lantern + fly past the crown
  dir.add({ t0: T0(14), orbit: { center: [0, TB, 0], radius: 72, radius2: 34, height: -6, height2: 46, a0: 2.4, a1: 0.9, lookY: 14 }, push: 0, drift: 0 });
  // S16 sky deck
  dir.add({ t0: T0(16), from: { pos: [GX1 + 16, Y118 + 13, 13], look: [GX0 + 1, Y118 - 5, 0] }, to: { pos: [GX1 + 6.5, Y118 + 5.5, 6.5], look: [GX0 + 0.5, Y118 - 1.5, 0] }, push: 0, drift: 0.3 });
  // S17 Gus close-up
  dir.add({ t0: T0(17), from: { pos: [GX1 + 3.5, Y118 + 2.8, 4.8], look: [GX0 - 1.4, Y118 + 0.9, 0.6] }, to: { pos: [GX1 + 1.4, Y118 + 1.9, 3.2], look: [GX0 - 1.2, Y118 + 1.0, 0.6] }, push: 0, drift: 0.25 });
  // S18 elevator: follow the cab up the shaft
  dir.follow(T0(18), (t, u) => {
    const cy = cab.position.y, a = lerp(0.6, 1.1, u);
    return { pos: [Math.cos(a) * 42, cy + 10, Math.sin(a) * 42], look: [0, cy + 6, 0] };
  });
  // S19 golden hero
  dir.add({ t0: T0(19), from: { pos: [-330, 40, 400], look: [0, 150, 0] }, to: { pos: [-190, 110, 250], look: [0, 200, 0] }, ease: ease.inOut, push: 0, drift: 0.3 });
  // S20 Gus on top, circling
  dir.add({ t0: T0(20), orbit: { center: [0, TL, 0], radius: 15, radius2: 11, height: 5, height2: 3, a0: 0.2, a1: 1.4, lookY: 1.6 }, push: 0, drift: 0 });

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(4), T0(10), T0(15), w555, w3, w750, w65, w30, w8, w20, w478, w10, T0(17) + 1.2, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w555, w3, w750, w65, w8, wOff, wHome, wHot, wView, T0(13) + 2.4, w20, w478, w10, T0(17) + 1.2, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: w750 + 0.4, type: 'thud' }, { t: T0(3) + 1.8, type: 'thud' }, { t: w3 + 1.0, type: 'ding' }, { t: T0(9) + 3.2, type: 'ding' }, { t: T0(15) + 0.4, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: warn if a shot's camera line of sight is blocked
  const occ = []; [skin, podium, cityG].forEach(o => o.traverse(x => x.isMesh && !x.isInstancedMesh && occ.push(x)));
  const upd = t => updaters.forEach(f => f(t));
  for (const [i, tt] of [[6, 0.5], [6, 0.95], [16, 0.5], [17, 0.3], [17, 0.9], [20, 0.5], [9, 0.5], [12, 0.5]]) {
    const t = T0(i) + D(i) * tt; upd(t); dir.apply(t); scene.updateMatrixWorld(true);
    const look = new THREE.Vector3(); camera.getWorldDirection(look);
    const tgt = i === 17 ? [gus.position.x, gus.position.y + 0.8, gus.position.z] : i === 20 ? [0, TL + 1, 0] : camera.position.clone().addScaledVector(look, 20).toArray();
    if (!kit.isClear(occ.filter(m => m.visible && !(m === skin && (i === 16 || i === 17))), camera.position.toArray(), tgt, 0.5)) console.error(`lotte: shot at S${i} (${t.toFixed(1)}s) is blocked`);
  }
  console.error('lotte cues', JSON.stringify({ wOff, wHome, wHot, wView, w555, w3, w750, w65, w30, w8, w20, w478, w10 }));
  console.error(`lotte: ${pieces.length} lantern pieces, ${vehicles.length} cars, ${A.length + B.length} city blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx, _occ: occ };
}
