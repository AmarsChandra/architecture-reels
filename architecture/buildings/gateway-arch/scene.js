// Gateway Arch — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { W, H, LTOT, DS, NSEC, frame, sAtHeight, tubeGeo, sectionOutline, withFollow, riverboat, fireTruck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 420; scene.fog.far = 1700;
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(120, 260, 160);

  // ---------------- world: St. Louis riverfront ----------------
  const RZ = 66;                                                   // river edge (east, +z)
  kit.water(scene, [4000, 4000], [0, -0.8, 0]);
  kit.plane(scene, [1600, 900], P.grass, [0, 0, RZ - 450]);         // the park + city ground
  kit.plane(scene, [1600, 140], P.ground, [0, 0.02, -260]);         // downtown pavement
  kit.box(scene, [1600, 2.2, 14], 0xcfc6b5, [0, -1.6, RZ - 4]);     // levee steps
  for (let k = 0; k < 4; k++) kit.box(scene, [1600, 0.4, 1.6], 0xbdb3a0, [0, -1.2 + k * 0.45, RZ - 10 + k * 3]);
  kit.box(scene, [1600, 0.1, 12], 0x6b7076, [0, 0.03, 44]);         // riverfront boulevard
  kit.box(scene, [1600, 0.1, 18], 0x6b7076, [0, 0.03, -150]);       // highway west of the park
  for (let x = -790; x < 800; x += 8) { kit.box(scene, [3.5, 0.06, 0.3], 0xf4f4f0, [x, 0.1, 44]); kit.box(scene, [3.5, 0.06, 0.3], 0xf4f4f0, [x, 0.1, -150]); }
  kit.plane(scene, [2200, 1000], P.grass, [0, -0.1, 1100]);         // Illinois bank
  kit.city(scene, [-400, 640, 400, 760], { seed: 4, minH: 5, maxH: 22, cell: 26, fill: 0.6 });
  // downtown: blocks west of the highway
  kit.city(scene, [-700, -620, -60, -175], { seed: 11, minH: 12, maxH: 110, cell: 30, fill: 0.85 });
  kit.city(scene, [60, -620, 700, -175], { seed: 12, minH: 12, maxH: 110, cell: 30, fill: 0.85 });
  kit.city(scene, [-60, -620, 60, -330], { seed: 13, minH: 20, maxH: 90, cell: 30, fill: 0.9 });
  // Old Courthouse on the axis
  const ch = new THREE.Group(); ch.position.set(0, 0, -260); scene.add(ch);
  kit.box(ch, [70, 18, 26], 0xeadfc4, [0, 0, 0]); kit.box(ch, [26, 18, 60], 0xeadfc4, [0, 0, 0]);
  kit.box(ch, [74, 1.4, 28], 0xf6efe0, [0, 18, 0]); kit.box(ch, [28, 1.4, 64], 0xf6efe0, [0, 18, 0]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 12, 16), kit.mat(0xf3ead6)); drum.position.y = 25; drum.castShadow = true; ch.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x6f9a8a)); dome.position.y = 31; dome.castShadow = true; ch.add(dome);
  kit.box(ch, [2, 5, 2], 0xf3ead6, [0, 40, 0]);
  // park: trees along curved paths, two ponds
  const rT = rng(5), trees = [];
  for (let n = 0; n < 150; n++) {
    const side = n % 2 ? 1 : -1, u = rT();
    const x = side * (60 + u * 200), z = -120 + rT() * 150;
    if (Math.abs(Math.abs(x) - W) < 22 && z > -30 && z < 30) continue;
    trees.push(kit.tree(scene, [x, 0, z], 1.5 + rT() * 1.3));
  }
  for (const s of [-1, 1]) { const p = kit.box(scene, [70, 0.1, 22], 0x6fb3d2, [s * 175, 0.06, -60], { roughness: 0.3 }); p.castShadow = false; }
  for (let z = -130; z < 40; z += 4) for (const x of [-W - 12, W + 12]) kit.box(scene, [2.4, 0.08, 3], 0xe8dfcc, [x, 0.05, z]);
  // Eads Bridge to the north (-x)
  const EX = -420;
  kit.box(scene, [14, 1.6, 560], 0x8a6d5a, [EX, 14, RZ + 270]);
  for (const z of [RZ + 20, RZ + 165, RZ + 330, RZ + 500]) kit.box(scene, [16, 16, 12], 0xb8a48a, [EX, -1, z]);
  for (let sp = 0; sp < 3; sp++) {
    const z0 = [RZ + 26, RZ + 171, RZ + 336][sp], z1 = [RZ + 159, RZ + 324, RZ + 494][sp];
    for (const dx of [-5, 5]) { let prev = null; for (let k = 0; k <= 16; k++) { const z = lerp(z0, z1, k / 16), y = 6 + 8 * Math.sin(Math.PI * k / 16); if (prev) kit.rod(scene, prev, [EX + dx, y, z], 0.6, 0x5a6066); prev = [EX + dx, y, z]; } }
  }
  const bridgeCars = []; for (let n = 0; n < 16; n++) bridgeCars.push(kit.car(scene, [EX + (n % 2 ? 2.5 : -2.5), 15.6, 0], P.cars[n % 7], 0));
  bridgeCars.forEach(c => (c.rotation.y = Math.PI / 2));
  on(t => bridgeCars.forEach((c, n) => { const dirn = n % 2 ? 1 : -1; c.position.z = RZ + 10 + ((n * 41 + dirn * t * 12) % 540 + 540) % 540; }));
  // road traffic
  const cars = [];
  for (let n = 0; n < 46; n++) { const road = n < 22 ? 44 : -150, lane = n % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, road + lane * (road > 0 ? 2.8 : 4.5)], P.cars[n % 7], lane > 0 ? 0 : Math.PI), lane, x0: n * 61, v: road > 0 ? 9 + (n % 3) : 16 + (n % 4) }); }
  on(t => cars.forEach(o => { o.c.position.x = -700 + ((o.x0 + o.lane * o.v * t) % 1400 + 1400) % 1400; }));
  // riverboats + barges
  const boats = [];
  for (let n = 0; n < 2; n++) { const b = riverboat(kit, scene); boats.push({ g: b, z: [96, 150][n], x0: [40, -260][n], v: [-5, 4][n] }); }
  const barges = [];
  for (let n = 0; n < 3; n++) { const g = new THREE.Group(); scene.add(g); for (let k = 0; k < 4; k++) kit.box(g, [30, 2.6, 11], 0x7a5c44, [k * 31, -1.2, 0]); kit.box(g, [12, 5, 10], 0xf2c14e, [-20, -0.5, 0]); barges.push({ g, z: [240, 330, 420][n], x0: n * 300, v: [6, -5, 4][n] }); }
  on(t => {
    boats.forEach(b => { b.g.position.set(b.x0 + b.v * t, 0, b.z); b.g.rotation.y = b.v > 0 ? Math.PI : 0; b.g.userData.wheel.rotation.z = t * 2.2 * (b.v > 0 ? -1 : 1); });
    barges.forEach(b => { b.g.position.set(-700 + ((b.x0 + b.v * t) % 1400 + 1400) % 1400, 0, b.z); });
  });
  // ripples
  const ripples = []; for (let n = 0; n < 90; n++) { const m = kit.box(scene, [3.2, 0.08, 0.5], 0xe6f3fa, [0, -0.7, 0]); m.castShadow = false; ripples.push({ m, x0: rT() * 900 - 450, z: RZ + 12 + rT() * 260, v: 2 + rT() * 4 }); }
  on(t => ripples.forEach(r => { r.m.position.x = -450 + ((r.x0 + 450 + r.v * t) % 900); r.m.position.z = r.z; }));
  // riverfront people (levee) + park visitors
  const walkers = [];
  for (let n = 0; n < 90; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, x0: rT() * 240 - 120, z: n < 50 ? 52 + rT() * 7 : -30 + rT() * 60, v: (rT() < 0.5 ? -1 : 1) * (1 + rT() * 1.2), y: n < 50 ? 0 : 0 }); }
  on(t => walkers.forEach((w, n) => { w.p.position.set(-120 + ((w.x0 + 120 + w.v * t) % 240 + 240) % 240, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); }));

  // ---------------- naive stone arch (S1-S3) ----------------
  const stones = [], NB = 26, RS = 88;
  const stoneG = new THREE.Group(); scene.add(stoneG);
  for (let k = 0; k < NB; k++) {
    const a = Math.PI * (k + 0.5) / NB;
    const m = kit.box(stoneG, [11, 10.2, 14], k % 2 ? 0xc9b48e : 0xd6c39d, [0, 0, 0], { center: true });
    m.userData = { a, side: Math.cos(a) > 0 ? 1 : -1 }; stones.push(m);
  }
  const crack = new THREE.Group(); stoneG.add(crack);
  for (let k = 0; k < 6; k++) { const m = kit.box(crack, [0.9, 3.4, 14.6], 0x2b2420, [Math.sin(k * 2.1) * 1.4, RS + 5 - k * 2.6, 0], { center: true }); m.rotation.z = (k % 2 ? 0.5 : -0.5); }
  const kickArrows = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); scene.add(g);
    kit.rod(g, [0, 0, 0], [s * 22, 0, 0], 1.2, P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3, 6, 12), kit.mat(P.cable)); cone.rotation.z = -s * Math.PI / 2; cone.position.x = s * 25; g.add(cone);
    g.position.set(s * (RS + 14), 6, 9); g.visible = false; kickArrows.push(g);
  }
  const lblKick = kit.label(scene, 'KICK!', [RS + 30, 20, 10], 7, { color: '#ffd35a' }); lblKick.visible = false;

  // ---------------- the steel arch (scaled group) ----------------
  const archG = new THREE.Group(); scene.add(archG);
  const steel = c => kit.mat(c, { unique: true, metalness: 0.35, roughness: 0.32 });
  const matL = steel(0xdde3ea), matR = steel(0xdde3ea), matKey = steel(0xdde3ea);
  [matL, matR, matKey].forEach(m => (m.side = THREE.DoubleSide));
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-W, 0, 0); legR.position.set(W, 0, 0); archG.add(legL, legR);
  const secs = [];
  for (let i = 0; i < NSEC; i++) {
    const left = i < NSEC / 2, s0 = i * DS, s1 = (i + 1) * DS;
    const geo = tubeGeo(s0, s1, 1, 3);
    const m = new THREE.Mesh(geo, i === 71 ? matKey : left ? matL : matR); m.castShadow = true; m.receiveShadow = true;
    const g = new THREE.Group(); g.add(m); m.position.set(left ? W : -W, 0, 0);
    (left ? legL : legR).add(g);
    const fr = frame((s0 + s1) / 2);
    secs.push({ g, m, i, left, n: left ? i : NSEC - 1 - i, c: fr.P.clone(), N: fr.N.clone() });
  }
  // inner skin (carbon steel) + concrete fill, left leg only (x-ray beat)
  const innerMat = kit.mat(0x4a5058, { unique: true }); innerMat.side = THREE.DoubleSide;
  const concMat = kit.mat(0xa9a59c, { unique: true }); concMat.side = THREE.DoubleSide;
  const S300 = sAtHeight(91.4);
  const inner = new THREE.Mesh(tubeGeo(0.5, LTOT / 2 - 1, 0.62, 60), innerMat); inner.position.x = W; legL.add(inner); inner.visible = false;
  const concSegs = [];
  for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(tubeGeo(S300 * k / 24, S300 * (k + 1) / 24, 0.86, 2), concMat); m.position.x = W; legL.add(m); m.visible = false; concSegs.push(m); }
  const ring300 = sectionOutline(legL, kit, S300, 0xffd35a, 0.35, 1.06); ring300.position.x = W; ring300.visible = false;
  const p300 = frame(S300).P;
  const lbl300 = kit.label(scene, 'CONCRETE TO 300 FT', [p300.x + 20, 64, 8], 3.2); lbl300.visible = false;

  // chain + posts (S4-S5), in archG local coords
  const posts = [];
  for (const s of [-1, 1]) { const p = kit.box(archG, [4, H + 6, 4], 0x7d6a55, [s * (W + 4), 0, 0]); posts.push(p); }
  const beads = [], NBEAD = 70;
  const beadGeo = new THREE.SphereGeometry(2.2, 10, 8), beadMat = kit.mat(0x9aa3ad, { metalness: 0.5, roughness: 0.4 });
  for (let k = 0; k < NBEAD; k++) { const m = new THREE.Mesh(beadGeo, beadMat); m.castShadow = true; archG.add(m); m.visible = false; beads.push(m); }
  const beadPos = (k, flip) => {
    const s = (k + 0.5) / NBEAD * LTOT, fr = frame(s);
    const hang = V3(fr.P.x, H + 6 - fr.P.y, 0);              // hanging chain = arch mirrored below the post tops
    return hang.lerp(fr.P, flip);
  };
  // force arrows along the arch (S6)
  const flowArrows = [];
  const coneGeo = new THREE.ConeGeometry(3.2, 7, 10), coneMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(coneGeo, coneMat); archG.add(m); m.visible = false; flowArrows.push({ m, ph: k / 16 }); }
  const footGlow = [];
  for (const s of [-1, 1]) { const m = kit.box(archG, [26, 3, 22], 0xffa400, [s * W, -2.4, 0], { unique: true, emissive: 0xff7a00, emissiveIntensity: 0, transparent: true, opacity: 0.85 }); m.visible = false; footGlow.push(m); }

  // dimensions (S7) in world coords (arch at full scale)
  const dimMat = kit.mat(0xffd35a, { unique: true, emissive: 0xffd35a, emissiveIntensity: 0.5 });
  const dimH = kit.rod(scene, [W + 30, 0, 12], [W + 30, H + 2, 12], 1.1, 0, { material: dimMat });
  const dimW = kit.rod(scene, [-W - 8, 3, 30], [W + 8, 3, 30], 1.1, 0, { material: dimMat });
  const lbl630h = kit.label(scene, '630 FT TALL', [0, 118, 12], 26);
  const lbl630w = kit.label(scene, '630 FT WIDE', [0, 40, 30], 26);
  [dimH, dimW, lbl630h, lbl630w].forEach(o => (o.visible = false));

  // wind streaks (S8)
  const streaks = [];
  for (let n = 0; n < 110; n++) { const m = kit.box(scene, [1.3, 1.3, 30 + rT() * 24], 0xffffff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.85 }); m.castShadow = false; m.visible = false; streaks.push({ m, x: -110 + rT() * 220, y: 130 + rT() * 85, z0: rT() * 400, v: 70 + rT() * 40 }); }
  const lblWind = kit.label(scene, '150 MPH GUSTS', [0, 222, 0], 9); lblWind.visible = false;

  // cross-section outlines (S9)
  const sFoot = sAtHeight(5), outFoot = sectionOutline(legL, kit, sFoot); outFoot.position.x = W; outFoot.visible = false;
  const outTop = sectionOutline(legL, kit, LTOT / 2 - 6); outTop.position.x = W; outTop.visible = false;
  const pf = frame(sFoot).P, pt = frame(LTOT / 2 - 6).P;
  const lbl54 = kit.label(scene, '54 FT', [pf.x + 24, 18, 8], 7); lbl54.visible = false;
  const lbl17 = kit.label(scene, '17 FT', [pt.x - 4, pt.y + 14, 4], 6); lbl17.visible = false;

  // tram (S11): track + 8 pods in the left leg
  const tram = new THREE.Group(); archG.add(tram); tram.visible = false;
  const trackMat = kit.mat(0x3a3f47);
  for (const dz of [-1.1, 1.1]) for (let s = 2; s < LTOT / 2 - 4; s += 3) { const a = frame(s).P, b = frame(s + 3).P; kit.rod(tram, [a.x, a.y - 2.2, dz], [b.x, b.y - 2.2, dz], 0.18, 0, { material: trackMat }); }
  const pods = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); tram.add(g);
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 6, 16), kit.mat(0xffc94a)); g.add(ringM);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.18), kit.mat(0xffc94a)); spoke.position.z = -0.95; ringM.add(spoke);
    const spoke2 = spoke.clone(); spoke2.rotation.z = Math.PI / 2; ringM.add(spoke2);
    const pod = new THREE.Group(); g.add(pod);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.7, 14), kit.mat(0xf4f1ea)); barrel.rotation.x = Math.PI / 2; pod.add(barrel);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.2), kit.mat(0x6fa8d6, { roughness: 0.2 })); door.position.set(0, 0.05, 0.9); pod.add(door);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 1.6), kit.mat(0xe8402f)); floor.position.y = -0.75; pod.add(floor);
    for (let q = 0; q < 2; q++) { const p = kit.person(pod, [-0.3 + q * 0.6, -0.68, 0.1], 0.42); }
    pods.push({ g, ringM, pod });
  }
  const lbl5 = kit.label(scene, '5 SEATS', [0, 0, 0], 1.3); lbl5.visible = false;
  const podS = t => 6 + (t - T0(11)) * 17;                          // arc length of the lead pod
  const podAt = (t, k) => { const fr = frame(podS(t) - k * 2.6); return { P: V3(fr.P.x, fr.P.y - 1.2, 0), T: fr.T }; };

  // construction (S12-S18)
  const derricks = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1, 9], P.crane, [0, 0, 0]);
    kit.box(g, [1, 12, 1], P.crane, [0, 1, 0]);
    kit.box(g, [3, 2.4, 3], 0x555b61, [-s * 2.5, 1, 0]);
    const boom = kit.rod(g, [0, 1.5, 0], [s * -10, 20, 0], 0.4, P.crane);
    const cable = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.09, 0x333333); cable.visible = false;
    const crew = kit.crowd(g, 3, [-3, -3, 3, 3], 1, 3 + s);
    g.visible = false; derricks.push({ g, cable, s, crew });
  }
  const crowdBase = kit.crowd(scene, 40, [-W - 40, 20, -W + 30, 50], 0, 21).concat(kit.crowd(scene, 40, [W - 30, 20, W + 40, 50], 0, 22));
  crowdBase.forEach(p => (p.visible = false));
  const workers = [];
  for (let n = 0; n < 24; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); p.visible = false; workers.push({ p, s: n % 2 ? 1 : -1, x: (n >> 1) * 2.6 - 14, z: ((n * 7) % 9) - 4 }); }
  const helmets = workers.map(w => { const h = kit.box(w.p, [0.5, 0.25, 0.5], 0xffd35a, [0, 1.65, 0]); return h; });
  const lbl142 = kit.label(scene, '142 SECTIONS', [0, 150, 0], 11); lbl142.visible = false;
  // gap + tolerance (S15)
  const kp = secs[71].c;
  const lbl64 = kit.label(scene, '1/64 INCH', [kp.x, kp.y + 13, 6], 3.2, { color: '#ffd35a' }); lbl64.visible = false;
  const gapArrows = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); scene.add(g); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 10), kit.mat(0xffd35a)); cone.rotation.z = s * Math.PI / 2; g.add(cone); g.visible = false; gapArrows.push(g); }

  // fire trucks + water (S16)
  const sHot = sAtHeight(36), hotP = frame(sHot);
  const hitR = V3(-hotP.P.x, hotP.P.y, 0).add(V3(hotP.N.x * -1, hotP.N.y, 0).multiplyScalar(4));   // on the right (south) leg's outer face
  const trucks = [];
  for (let n = 0; n < 2; n++) { const tr = fireTruck(kit, scene); tr.position.set(W + 34 + n * 4, 0, 16 - n * 14); tr.rotation.y = Math.PI; tr.userData.ladder.rotation.z = 0.75; trucks.push(tr); }
  const water = [];
  const dropGeo = new THREE.SphereGeometry(0.55, 6, 5), dropMat = kit.mat(0x9fd4f2, { unique: true, emissive: 0x6fb3d2, emissiveIntensity: 0.3 });
  for (let n = 0; n < 90; n++) { const m = new THREE.Mesh(dropGeo, dropMat); scene.add(m); m.visible = false; water.push({ m, tr: n % 2, ph: (n >> 1) / 45 }); }
  const steam = [];
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.7 })); scene.add(m); m.visible = false; steam.push({ m, ph: n / 16 }); }
  const lblHot = kit.label(scene, 'SOUTH LEG: TOO HOT', [W - 22, 58, 14], 5, { color: '#ffb14a' }); lblHot.visible = false;
  const nozzle = tr => (tr.updateMatrixWorld(true), tr.localToWorld(V3(-2 + 14 * Math.cos(0.75), 3.4 + 14 * Math.sin(0.75), 0)));

  // jacks (S18)
  const jack = new THREE.Group(); scene.add(jack); jack.visible = false;
  const jackBody = kit.box(jack, [1, 1.2, 1.2], 0xffc94a, [0, 0, 0], { center: true });
  const jackRod = kit.box(jack, [1, 0.5, 0.5], 0x8e959c, [0, 0, 0], { center: true });
  const lbl6 = kit.label(scene, '+6 FT', [kp.x, kp.y + 14, 6], 5); lbl6.visible = false;

  // Gus + titles
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const fitB = kit.bubble(scene, 'I fit!', [0, 0, 0], 2.4); fitB.visible = false;
  const shoo = kit.bubble(scene, 'Shoo!', [0, 0, 0], 2.4); shoo.visible = false;
  const title = kit.label(scene, 'GATEWAY ARCH', [0, 212, 0], 26); title.visible = false;
  const sub = kit.label(scene, 'St. Louis · 1965', [0, 180, 0], 13); sub.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z, y = 260) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, y, z + 160); };
  const builtN = t => {                    // sections built per leg [left, right] (max 71 / 71 incl. keystone on the right)
    if (t < T0(6)) return [0, 0];
    if (t < T0(12)) { const k = Math.floor(71 * prog(t, T0(6), 1.4, ease.out)); return [k, k]; }
    if (t < T0(13)) return [3, 3];
    if (t < T0(14)) return [71, 70];
    if (t < T0(18) + 2.0) return [71, 70];
    return [71, 71];
  };

  // ---------------- timeline ----------------
  on(t => {
    focusSun(t >= T0(16) && t < T0(17) ? W : 0, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S1-S3 stone arch
    stoneG.visible = t >= T0(1) && t < T0(4);
    const kick = prog(t, T0(3) + 0.2, D(3) - 0.3, ease.in);
    stones.forEach((m, k) => {
      const a = m.userData.a, order = Math.min(k, NB - 1 - k), td = T0(1) + 0.1 + order * 0.14;
      const drop = 1 - prog(t, td, 0.4, ease.out);
      const x = Math.cos(a) * RS, y = Math.sin(a) * RS + 5;
      const out = Math.pow(1 - Math.sin(a), 1.5) * 14 * kick * Math.sign(Math.cos(a)), sag = Math.pow(Math.sin(a), 6) * 16 * kick;
      m.position.set(x + out, y - sag + drop * 80, 0); m.rotation.z = a - Math.PI / 2 + kick * 0.15 * Math.cos(a) * -1;
      m.visible = t >= td;
      if (t >= T0(2) && t < T0(3)) m.position.x += Math.sin(t * 60 + k) * 0.25;
    });
    crack.visible = t >= T0(2) + 0.15; crack.scale.y = prog(t, T0(2) + 0.15, 0.4, ease.out) + 0.001; crack.position.y = -kick * 16;
    kickArrows.forEach((g, n) => { g.visible = t >= T0(3) + 0.3 && t < T0(4); g.position.x = (n ? 1 : -1) * (RS + 14 + 14 * kick); if (g.visible) kit.popScale(g, prog(t, T0(3) + 0.3, 0.4, ease.back)); });
    showPop(lblKick, t, T0(3) + 0.5, T0(4));

    // arch scale: small through S6, stretches in S7
    const sc = lerp(0.55, 1, prog(t, T0(7) + 0.2, D(7) - 0.6, ease.inOut));
    archG.scale.setScalar(sc);
    // posts + chain
    posts.forEach(p => { p.visible = t >= T0(4) && t < T0(6) + 0.6; p.scale.y = Math.max(0.01, prog(t, T0(4), 0.6, ease.out)); });
    const flip = prog(t, T0(5) + 1.0, 1.8, ease.inOut);
    beads.forEach((b, k) => { b.visible = t >= T0(4) + 0.4 + k * 0.006 && t < T0(6) + 0.6; b.position.copy(beadPos(k, flip)); b.position.z = Math.sin(t * 3 + k * 0.3) * 0.6 * (1 - flip); });

    // sections
    const [nl, nr] = builtN(t);
    const hoistDur = 0.5;
    secs.forEach(sc_ => {
      const n = sc_.n, lim = sc_.left ? nl : nr;
      sc_.g.visible = n < lim;
      sc_.g.position.set(0, 0, 0);
      // construction: each new section is hoisted up from below in S13
      if (t >= T0(13) && t < T0(14) && n >= 3 && sc_.i !== 71) {
        const ta = T0(13) + 0.2 + (n - 3) / 68 * (D(13) - 0.4);
        sc_.g.visible = t >= ta - hoistDur;
        sc_.g.position.y = -(1 - prog(t, ta - hoistDur, hoistDur, ease.out)) * 14;
      }
    });
    // keystone (global 71): hoisted in S18
    const kS = secs[71];
    if (t >= T0(18) && t < T0(18) + 2.0) { kS.g.visible = true; const k = prog(t, T0(18) + 0.7, 1.3, ease.inOut); kS.g.position.set(0, (1 - k) * 22, 0); }
    // materials: x-ray / heat
    const xr = (t >= T0(10) && t < T0(12)) ? prog(t, T0(10), 0.5) : 0;
    matL.transparent = xr > 0; matL.opacity = 1 - 0.8 * xr; matL.depthWrite = xr < 0.5;
    const xr2 = (t >= T0(11) && t < T0(12)) ? prog(t, T0(11), 0.4) : 0;
    matR.transparent = xr2 > 0; matR.opacity = 1 - 0.8 * xr2; matR.depthWrite = xr2 < 0.5; matKey.transparent = matR.transparent; matKey.opacity = matR.opacity; matKey.depthWrite = matR.depthWrite;
    const heat = t >= T0(16) && t < T0(17) ? Math.max(0, Math.sin(clamp((t - T0(16)) / D(16)) * Math.PI)) : 0;
    matR.emissive.setHex(0xff5a1a); matR.emissiveIntensity = 0.9 * heat * (1 - 0.6 * prog(t, T0(16) + D(16) * 0.5, D(16) * 0.5));
    const flash = t >= T0(18) + 2.0 ? Math.max(0, 1 - (t - T0(18) - 2.0) / 0.8) : 0;
    matKey.emissive.setHex(0xffe08a); matKey.emissiveIntensity = 1.2 * flash;
    // leg poses: south (right) leg out of line (S16), jacks spread legs (S18)
    const outLine = t >= T0(16) && t < T0(17) ? 0.012 * Math.sin(clamp((t - T0(16)) / D(16)) * Math.PI) : 0;
    const spread = t >= T0(18) ? 0.0105 * Math.sin(clamp((t - T0(18) - 0.2) / 2.0) * Math.PI) : 0;
    legR.rotation.set(outLine, 0, -spread); legL.rotation.set(0, 0, spread);

    // S6 force arrows + foundations
    const fa = t >= T0(6) + 0.8 && t < T0(7);
    flowArrows.forEach((a, k) => {
      a.m.visible = fa; if (!fa) return;
      const u = ((t - T0(6)) * 0.35 + a.ph * 2) % 1, left = k % 2 === 0;
      const s = left ? (1 - u) * LTOT / 2 : LTOT / 2 + u * LTOT / 2, fr = frame(s);
      a.m.position.copy(fr.P).addScaledVector(V3(0, 0, 1), 10);
      const dirn = left ? fr.T.clone().negate() : fr.T.clone();
      a.m.quaternion.setFromUnitVectors(V3(0, 1, 0), dirn);
    });
    footGlow.forEach(m => { m.visible = fa; m.material.emissiveIntensity = 0.6 + 0.6 * Math.sin(t * 9); });

    // S7 dimensions
    const dg = prog(t, T0(7) + 1.2, 1.2, ease.out);
    [dimH, dimW].forEach(r => { kit.growRod(r, t >= T0(7) && t < T0(8) ? dg : 0); });
    showPop(lbl630h, t, T0(7) + 1.6, T0(8)); showPop(lbl630w, t, T0(7) + 2.3, T0(8));

    // S8 wind
    streaks.forEach(s => { s.m.visible = t >= T0(8) && t < T0(9); s.m.position.set(s.x, s.y, 220 - ((s.z0 + s.v * (t - T0(8))) % 420)); });
    trees.forEach((tr, n) => { tr.rotation.x = t >= T0(8) && t < T0(9) ? -0.18 - 0.08 * Math.sin(t * 7 + n) : 0; });
    showPop(lblWind, t, T0(8) + 0.8, T0(9));

    // S9 cross sections
    outFoot.visible = t >= T0(9) + 0.3 && t < T0(10); outTop.visible = t >= T0(9) + 2.4 && t < T0(10);
    showPop(lbl54, t, T0(9) + 0.6, T0(9) + 2.9); showPop(lbl17, t, T0(9) + 3.0, T0(10));

    // S10 x-ray: concrete fill rises
    inner.visible = t >= T0(10) + 0.3 && t < T0(11);
    concSegs.forEach((m, k) => (m.visible = t >= T0(10) + 0.5 + k * 0.07 && t < T0(11)));
    ring300.visible = t >= T0(10) + 2.2 && t < T0(11);
    showPop(lbl300, t, T0(10) + 2.0, T0(10) + 3.45);

    // S11 tram
    tram.visible = t >= T0(11) && t < T0(12);
    pods.forEach((p, k) => {
      const { P: pp, T } = podAt(t, k); p.g.position.copy(pp);
      p.ringM.rotation.z = Math.atan2(T.y, T.x) + t * 0.0;       // the frame follows the track
      p.pod.rotation.z = 0;                                       // the pod stays level (Ferris-wheel pivot)
      p.g.scale.setScalar(1);
    });
    if (tram.visible) { const lp = pods[1].g.getWorldPosition(V3(0, 0, 0)); lbl5.position.set(lp.x + 3.2, lp.y + 3.4, lp.z + 2); }
    showPop(lbl5, t, T0(11) + 1.2, T0(12));

    // S12-S18 construction props
    const cons = t >= T0(12) && t < T0(19);
    derricks.forEach((d, n) => {
      d.g.visible = cons && t < T0(14);
      const nn = t < T0(13) ? 3 : 3 + Math.floor(68 * clamp((t - T0(13) - 0.2) / (D(13) - 0.4)));
      const top = Math.max(2, nn - 2), sec = secs[n === 0 ? top : NSEC - 1 - top];
      d.g.position.copy(sec.c).addScaledVector(sec.N, 4.5 + 1.2);
      d.g.position.x += (n === 0 ? -1 : 1) * 0;
      d.crew.forEach((p, q) => (p.position.x = -3 + ((q * 2 + t * 1.5) % 6)));
      // hoist cable to the section being lifted
      d.cable.visible = d.g.visible && t >= T0(13) && t < T0(14);
      if (d.cable.visible) { const tip = d.g.position.clone().add(V3(d.s * -10, 20, 0)); d.cable.position.copy(tip); d.cable.scale.y = Math.max(1, tip.y - 2); d.cable.quaternion.setFromAxisAngle(V3(1, 0, 0), Math.PI); }
    });
    crowdBase.forEach((p, n) => { p.visible = t >= T0(12) && t < T0(14); });
    showPop(lbl142, t, T0(13) + 1.0, T0(14));
    workers.forEach((w, n) => {
      w.p.visible = n < 6 && t >= T0(14) && t < T0(18);
      const sec = secs[n % 2 ? 68 : 73];
      w.p.position.set(sec.c.x + (n % 2 ? -1 : 1) * Math.sin(t * 2 + n) * 0.4, sec.c.y + 1.4, (Math.floor(n / 2) - 1) * 1.2);
    });
    // gap tolerance arrows
    gapArrows.forEach((g, n) => { g.visible = t >= T0(15) + 0.3 && t < T0(16); const s = n ? 1 : -1; g.position.set(kp.x + s * (2.6 + 0.4 * Math.sin(t * 10)), kp.y + 4.5, 2); });
    showPop(lbl64, t, T0(15) + 0.4, T0(16));

    // S16 fire trucks + water + steam
    trucks.forEach((tr, n) => { tr.visible = t >= T0(16) - 0.01 && t < T0(17); tr.userData.light.material.emissiveIntensity = 0.3 + 1.2 * (Math.sin(t * 14 + n * 3) > 0); });
    water.forEach(w => {
      w.m.visible = t >= T0(16) + 0.5 && t < T0(17); if (!w.m.visible) return;
      const a = nozzle(trucks[w.tr]), b = hitR.clone().add(V3(0, w.tr * 6 - 3, w.tr * 6 - 3));
      const u = ((t - T0(16)) * 0.9 + w.ph) % 1;
      w.m.position.copy(a).lerp(b, u); w.m.position.y += Math.sin(u * Math.PI) * 8;
    });
    steam.forEach((s, n) => { s.m.visible = t >= T0(16) + 1.2 && t < T0(17); if (!s.m.visible) return; const u = ((t - T0(16)) * 0.6 + s.ph) % 1; s.m.position.set(hitR.x + 4 + u * 8, hitR.y + u * 18 + (n % 4) * 2, hitR.z + (n % 3 - 1) * 4); s.m.scale.setScalar(0.6 + u * 1.8); s.m.material.opacity = 0.75 * (1 - u); });
    showPop(lblHot, t, T0(16) + 0.4, T0(17));

    // S18 jacks + last piece
    jack.visible = t >= T0(18) && t < T0(18) + 2.1;
    if (jack.visible) { const ext = 2.4 + 2.8 * Math.sin(clamp((t - T0(18) - 0.2) / 2.0) * Math.PI); jack.position.set(kp.x, kp.y + 6.5, 0); jackBody.position.x = -ext / 2; jackRod.scale.x = ext; jackRod.position.x = 0; }
    showPop(lbl6, t, T0(18) + 0.5, T0(18) + 2.0);

    // Gus: gap (S17), top of the arch (S20)
    let gusOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true; const k = prog(t, T0(17), 1.2, ease.out);
      gus.position.set(kp.x + lerp(-26, -0.4, k), kp.y - 1.0 + lerp(18, 0, k) + Math.sin(t * 5) * 0.15, lerp(16, 0.3, k)); gus.rotation.y = -Math.PI / 2 + 0.3; gus.userData.flap(t, true);
    } else if (t >= T0(19) + 0.5) {
      gusOn = true; const k = prog(t, T0(19) + 0.5, 2.2, ease.out);
      gus.position.set(lerp(-50, 0.5, k), H + 1.5 + lerp(30, 0, k), lerp(30, 0.5, k)); gus.rotation.y = -Math.PI / 2 + 0.5 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    fitB.position.set(kp.x + 0.8, kp.y + 3.0, 1); showPop(fitB, t, T0(17) + 1.2, T0(18));
    shoo.position.set(kp.x - 7, kp.y + 6.2, 1); showPop(shoo, t, T0(17) + 2.4, T0(18));

    // finale titles
    showPop(title, t, T0(19) + 0.6, T0(19) + 2.5); showPop(sub, t, T0(19) + 1.0, T0(19) + 2.5);
    nextB.position.set(1.5, H + 6.5, 1.5); showPop(nextB, t, T0(20) + 0.8, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const L = x => [-W + x, 0, 0];
  const dummy = { from: { pos: [0, 50, 200], look: [0, 50, 0] }, to: { pos: [0, 50, 200], look: [0, 50, 0] } };
  dir
    // S0 hook: low and fast along the levee, boat + crowd, ends on the empty riverfront
    .add({ t0: 0, from: { pos: [112, 9, 138], look: [40, 6, 96] }, to: { pos: [-40, 14, 78], look: [-10, 18, -20] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S1-S2 stone arch builds
    .add({ t0: T0(1), from: { pos: [-150, 12, 70], look: [-80, 30, 0] }, to: { pos: [-40, 70, 100], look: [0, 85, 0] }, drift: 0.3 })
    // S3 feet kick out
    .add({ t0: T0(3), from: { pos: [175, 10, 66], look: [100, 16, 0] }, to: { pos: [150, 40, 110], look: [60, 40, 0] }, drift: 0.25 })
    // S4-S5 posts + chain flip
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 140, radius2: 100, height: 20, height2: 75, a0: 0.95, a1: -0.55, lookY: 52 }, push: 0 })
    // S6 force runs down the leg into the ground
    .add({ t0: T0(6), from: { pos: [-15, 8, 60], look: [-50, 26, 0] }, to: { pos: [-95, 14, 52], look: [-52, 6, 0] }, drift: 0.2 })
    // S7 stretch to 630 ft
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 150, radius2: 192, height: 50, height2: 125, a0: Math.PI + 0.95, a1: Math.PI - 0.55, lookY: 95 }, push: 0, ease: ease.linear })
    // S8 wind at the crown
    .add({ t0: T0(8), from: { pos: [75, 222, 95], look: [0, 184, 0] }, to: { pos: [-55, 210, 70], look: [0, 182, 0] }, push: 0.1 })
    // S9 foot to crown along the leg
    .add({ t0: T0(9), from: { pos: [-W + 40, 10, 46], look: [-W + 4, 10, 0] }, to: { pos: [-30, 192, 44], look: [-4, 188, 0] }, ease: ease.inOut, push: 0, drift: 0.1 })
    // S10 x-ray
    .add({ t0: T0(10), from: { pos: [-15, 20, 46], look: [-84, 34, 0] }, to: { pos: [-78, 112, 50], look: [-72, 80, 0] }, drift: 0.9 })
    // S11 follow the tram pods
    .add({ t0: T0(11), ...dummy, fn: (t, u) => { const p = podAt(t, 3).P; return { pos: [p.x + 7 - 4 * u, p.y + 2 + 2 * u, 13 - 3 * u], look: [p.x, p.y + 0.5, 0] }; } })
    // S12 stumps + crowd
    .add({ t0: T0(12), from: { pos: [W + 48, 5, 50], look: [W, 8, 10] }, to: { pos: [W + 4, 9, 34], look: [W - 10, 10, 0] }, drift: 0.5 })
    // S13 derrick climbs the right leg
    .add({ t0: T0(13), fn: (t, u) => { const d = derricks[1].g.position; return { pos: [d.x + 46 - 34 * u, d.y + 14 - 6 * u, 52 - 16 * u], look: [d.x - 6, d.y, 0] }; }, ...dummy })
    // S14-S15 the gap
    .add({ t0: T0(14), from: { pos: [-34, 222, 52], look: [0, 187, 0] }, to: { pos: [-7, 199, 15], look: [0, 188, 0] }, push: 0.04, drift: 0.7 })
    // S16 fire trucks
    .add({ t0: T0(16), from: { pos: [W + 80, 4, 72], look: [W + 20, 16, 0] }, to: { pos: [W + 26, 55, 66], look: [W - 22, 48, 0] }, drift: 0.45 })
    // S17 Gus in the gap
    .add({ t0: T0(17), from: { pos: [kp.x - 14, kp.y + 6, 18], look: [kp.x, kp.y + 1, 0] }, to: { pos: [kp.x - 4, kp.y + 3, 10], look: [kp.x, kp.y + 1.5, 0] }, push: 0, drift: 0.3 })
    // S18 jacks + last piece
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 42, radius2: 22, height: 222, height2: 200, a0: 1.0, a1: -0.7, lookY: 188 }, push: 0, ease: ease.linear })
    // S19-S20 golden reveal, ends on Gus at the top
    .add({ t0: T0(19), from: { pos: [-150, 250, 260], look: [0, 110, 0] }, to: { pos: [8, H + 12, 16], look: [0, H + 1.5, 0] }, ease: ease.inOut, push: 0, drift: 0.35 });

  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), at(/^630/), at(/^54/), at(/^17/), at(/^300/), at(/^142/), at(/64th/), T0(14), T0(18) + 2.0, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.5, T0(7) + 1.6, T0(7) + 2.3, T0(9) + 0.6, T0(9) + 3.0, T0(10) + 2.3, T0(11) + 1.2, T0(13) + 1.0, T0(15) + 0.4, T0(17) + 1.2, T0(17) + 2.4, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.15, type: 'thud' }, { t: T0(5) + 2.8, type: 'ding' }, { t: T0(18) + 2.0, type: 'thud' }, { t: T0(18) + 2.05, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
