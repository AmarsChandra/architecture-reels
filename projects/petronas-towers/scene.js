// Petronas Towers — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south (camera side), 1 unit ≈ 1 m horizontally; heights compressed ×0.55 (452 m -> 249 units).
// Tower 1 (Japan) at x = -48, Tower 2 (Korea) at x = +48. The old racecourse fills the site at the start.
// Cut-away pit in front of the site (z 26..110) shows the ground for S3-S6. Port vignette at z ≈ 640.
import { withFollow, inst, instBoxes, planGeo, planR, starR, PLAN, horse, mixer, cargoShip, aimRod, topCrane } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  scene.fog.near = 420; scene.fog.far = 1500;
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- constants ----------------
  const FH = 2.36, NF = 88, ROOF = NF * FH, SPT = 249, R = 21;
  const TX = [-48, 48];
  const TIERS = [[0, 60, 1.0], [60, 72, 0.86], [72, 80, 0.72], [80, 85, 0.58], [85, 88, 0.46]];
  const BF = 41, BY = BF * FH, AY = 29 * FH;               // skybridge level 41/42, arch springs at level 29
  const FACE = TX[1] - R * planR(0) ;                       // bridge end x (inner face of tower 2)
  const CLIFF = -109, BOX0 = CLIFF;                          // first-draft box starts straddling the buried cliff
  const PIT = { x0: -230, x1: 130, z0: 26, z1: 110, d: 72 };

  // ---------------- ground, water, city ----------------
  for (const [w, d, x, z] of [[5000, 2000, 0, 1600], [5000, 2000, 0, -1800], [2000, 1400, -1900, -100], [2000, 1400, 1900, -100]]) kit.water(scene, [w, d], [x, -0.9, z]);
  const GC = 0xd8d2c6, pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  // ground with a hole for the pit
  pl(scene, -900, -800, 900, PIT.z0, 0, GC);
  pl(scene, -900, PIT.z1, 900, 600, 0, GC);
  pl(scene, -900, PIT.z0, PIT.x0, PIT.z1, 0, GC);
  pl(scene, PIT.x1, PIT.z0, 900, PIT.z1, 0, GC);
  const cover = pl(scene, PIT.x0, PIT.z0, PIT.x1, PIT.z1, 0, GC);           // closes the pit outside S3-S6
  const ASPH = 0x5f6368;
  const RZ = [[-262, -246], [150, 166], [400, 412]], RX = [[-312, -296], [212, 228], [-560, -548], [470, 482]];
  for (const [a, b] of RZ) pl(scene, -900, a, 900, b, 0.04, ASPH);
  for (const [a, b] of RX) pl(scene, a, -800, b, 600, 0.03, ASPH);
  const dash = [];
  for (let x = -880; x < 880; x += 9) for (const z of [-254, 158]) dash.push({ p: [x, 0.08, z], s: [4, 0.02, 0.3] });
  for (let z = -780; z < 590; z += 9) for (const x of [-304, 220]) dash.push({ p: [x, 0.08, z], s: [0.3, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  // filler Kuala Lumpur
  const rC = rng(88), BA = [], BB = [], BG = [];
  for (let x = -880; x < 880; x += 34) for (let z = -780; z < 560; z += 34) {
    const cx = x + 17, cz = z + 17;
    if (cx > -300 && cx < 216 && cz > -248 && cz < 152) continue;                // KLCC site
    if (cx > -380 && cx < 160 && cz > 140 && cz < 470) continue;                 // park south of the site (keeps the hero view open)
    if (RZ.some(([a, b]) => cz > a - 16 && cz < b + 16) || RX.some(([a, b]) => cx > a - 16 && cx < b + 16)) continue;
    if (rC() > 0.82) continue;
    const dist = Math.hypot(cx, cz); let h = 10 + Math.pow(rC(), 2.2) * (dist < 450 ? 70 : 40);
    if (dist < 500 && rC() > 0.9) h += 40 + rC() * 50;
    const w = 18 + rC() * 10, d = 18 + rC() * 10;
    (rC() > 0.5 ? BA : BB).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    if (h > 20) for (let y = 4; y < h - 2; y += 4.5) BG.push({ p: [cx, y, cz], s: [w + 0.3, 1.4, d + 0.3] });
  }
  instBoxes(scene, kit.mat(0xd7d0c4), BA); instBoxes(scene, kit.mat(0xb9c0c6), BB); instBoxes(scene, kit.mat(0x7d9cae, { roughness: 0.35 }), BG, false);
  // Menara KL (telecom tower) to the north-west
  const kl = new THREE.Group(); kl.position.set(-430, 0, -380); scene.add(kl);
  kit.box(kl, [16, 6, 16], 0xc9c3b6, [0, 0, 0]);
  const klS = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.5, 170, 12), kit.mat(0xe9e5dc)); klS.position.y = 85; klS.castShadow = true; kl.add(klS);
  const klP = new THREE.Mesh(new THREE.SphereGeometry(13, 16, 10), kit.mat(0x8fb8d6, { roughness: 0.35 })); klP.scale.y = 0.75; klP.position.y = 172; kl.add(klP);
  const klA = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 50, 8), kit.mat(0xe9e5dc)); klA.position.y = 205; kl.add(klA);
  // palms / trees along the roads
  const rT = rng(12);
  for (let x = -860; x < 860; x += 22) for (const z of [-268, -240, 144, 172]) if (rT() > 0.35) kit.tree(scene, [x + rT() * 6, 0, z], 1.6 + rT());

  // traffic
  const vehicles = [];
  [[-258, 1, 13], [-250, -1, 12], [154, 1, 14], [162, -1, 12]].forEach(([z, d, v], li) => { for (let n = 0; n < 16; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n + li) % 7]), ax: 'x', c: z, d, v: v + (n % 3), o: n * 110 + li * 37 }); });
  [[-308, 1, 12], [-300, -1, 13], [216, 1, 12], [224, -1, 13]].forEach(([x, d, v], li) => { for (let n = 0; n < 12; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 2 + li) % 7]), ax: 'z', c: x, d, v: v + (n % 2), o: n * 115 + li * 41 }); });
  on(t => vehicles.forEach(v => { const L = v.ax === 'x' ? 1760 : 1380, base = v.ax === 'x' ? -880 : -790; const s = base + ((v.o + v.d * v.v * t) % L + L) % L; if (v.ax === 'x') { v.g.position.set(s, 0, v.c); v.g.rotation.y = v.d > 0 ? 0 : Math.PI; } else { v.g.position.set(v.c, 0, s); v.g.rotation.y = v.d > 0 ? -Math.PI / 2 : Math.PI / 2; } }));
  // pedestrians on the sidewalks
  const rW = rng(31), peds = [];
  for (let n = 0; n < 60; n++) peds.push({ p: kit.person(scene, [0, 0, 0]), z: n % 2 ? 145 : 171, x0: -400 + rW() * 800, v: (rW() > 0.5 ? 1 : -1) * (1.1 + rW() * 0.5) });
  on(t => peds.forEach((q, n) => { q.p.position.set(-420 + (((q.x0 + 420) + q.v * t) % 840 + 840) % 840, Math.abs(Math.sin(t * 8 + n)) * 0.08, q.z); }));

  // ---------------- S0-S1 racecourse ----------------
  const race = new THREE.Group(); scene.add(race);
  const RC = { x: -40, z: -20, a: 175, b: 98, w: 20 };
  pl(race, -250, -235, 170, 145, 0.06, 0x8fc46e);
  const ring = (rIn, rOut, y, c) => { const sh = new THREE.Shape(); sh.absellipse(0, 0, RC.a + rOut, RC.b + rOut, 0, Math.PI * 2); const h = new THREE.Path(); h.absellipse(0, 0, RC.a + rIn, RC.b + rIn, 0, Math.PI * 2, true); sh.holes.push(h); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 64), kit.mat(c)); m.rotation.x = -Math.PI / 2; m.position.set(RC.x, y, RC.z); m.receiveShadow = true; race.add(m); return m; };
  ring(-RC.w / 2, RC.w / 2, 0.1, 0xb8875a);
  const railPos = [];
  for (const off of [-RC.w / 2 - 0.5, RC.w / 2 + 0.5]) for (let k = 0; k < 360; k++) { const th = k / 360 * Math.PI * 2; railPos.push({ p: [RC.x + Math.cos(th) * (RC.a + off), 0.6, RC.z + Math.sin(th) * (RC.b + off)], s: [0.2, 1.2, 0.2] }); }
  instBoxes(race, kit.mat(0xffffff), railPos);
  for (const off of [-RC.w / 2 - 0.5, RC.w / 2 + 0.5]) { const sh = new THREE.EllipseCurve(0, 0, RC.a + off, RC.b + off); const pts = sh.getPoints(200).map(p => new THREE.Vector3(RC.x + p.x, 1.15, RC.z + p.y)); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 400, 0.12, 5, true), kit.mat(0xffffff)); race.add(tube); }
  // grandstand on the south side
  const stand = new THREE.Group(); stand.position.set(-40, 0, 118); race.add(stand);
  for (let s = 0; s < 6; s++) kit.box(stand, [90, 1.2, 3], 0xe9e5dc, [0, s * 1.4, -s * 3 + 6]);
  kit.box(stand, [94, 1, 22], 0x4f8fd6, [0, 13, -2]);
  for (let x = -44; x <= 44; x += 11) kit.box(stand, [0.8, 13, 0.8], 0xd0cbc2, [x, 0, 8]);
  const fans = kit.crowd(stand, 110, [-43, -8, 43, 6], 1.4, 4);
  fans.forEach((p, n) => (p.position.y = 1.4 + Math.floor(n / 22) * 1.4, p.position.z = 6 - Math.floor(n / 22) * 3));
  const SILKS = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0xff8a2b, 0xd84f9b];
  const horses = SILKS.map((s, n) => ({ g: horse(kit, race, [0x6b4226, 0x3b2a1e, 0x8a5a33, 0x2a201a][n % 4], s), lane: -6 + (n % 4) * 3.6, lag: Math.floor(n / 2) * 0.014 + (n % 3) * 0.003 }));
  const HS = 0.105;     // rad/s along the ellipse
  const horsePos = (t, lag = 0, lane = 0) => { const th = Math.PI * 0.42 - t * HS + lag; return { th, x: RC.x + Math.cos(th) * (RC.a + lane), z: RC.z + Math.sin(th) * (RC.b + lane) }; };
  on(t => {
    race.visible = t < T0(2);
    if (!race.visible) return;
    horses.forEach((h, n) => { const q = horsePos(t, h.lag, h.lane), q2 = horsePos(t + 0.05, h.lag, h.lane); h.g.position.set(q.x, 0.1, q.z); h.g.rotation.y = Math.atan2(-(q2.z - q.z), q2.x - q.x); h.g.userData.gallop(t, n * 1.3); });
    fans.forEach((p, n) => { p.children[0].position.y = 0.63 + Math.max(0, Math.sin(t * 9 + n * 1.7)) * 0.35; });
  });

  // site surface after the racecourse (dirt), later the KLCC plaza + park
  const dirt = pl(scene, -296, -246, 212, 150, 0.05, 0xb59a74);
  const park = new THREE.Group(); scene.add(park);
  pl(park, -296, 30, 212, 150, 0.09, 0x8fc46e);
  pl(park, -296, -246, 212, 30, 0.08, 0xd9d2c3);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 40), kit.mat(0x6fb3d2, { roughness: 0.3 })); lake.rotation.x = -Math.PI / 2; lake.scale.set(70, 26, 1); lake.position.set(-20, 0.14, 92); park.add(lake);
  pl(park, -380, 166, 160, 470, 0.09, 0x8fc46e);
  const rP = rng(3);
  for (let n = 0; n < 120; n++) kit.tree(park, [-370 + rP() * 520, 0, 175 + rP() * 290], 1.6 + rP() * 1.4);
  for (let n = 0; n < 70; n++) { const x = -280 + rP() * 470, z = 40 + rP() * 100; if (Math.hypot((x + 20) / 76, (z - 92) / 32) < 1) continue; kit.tree(park, [x, 0, z], 1.5 + rP() * 1.2); }
  const fountains = []; for (let n = 0; n < 7; n++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.2, 1, 8), mk(0xe8f4fa, { transparent: true, opacity: 0.8 })); f.position.set(-62 + n * 14, 0.2, 92); park.add(f); fountains.push(f); }
  const strollers = []; for (let n = 0; n < 40; n++) strollers.push({ p: kit.person(park, [0, 0, 0]), a: rP() * 6.28, v: (rP() > 0.5 ? 1 : -1) * (0.025 + rP() * 0.02) });
  // podium (Suria KLCC) between the towers
  kit.box(park, [150, 14, 50], 0xd6d1c7, [0, 0, -40]);
  for (let y = 4; y < 14; y += 4.5) kit.box(park, [150.4, 1.4, 50.4], 0x6f9aa8, [0, y, -40], { roughness: 0.35 });

  // ---------------- cut-away pit (S3-S6) ----------------
  const pit = new THREE.Group(); scene.add(pit);
  const limeM = mk(0xd8d2c0, { transparent: true }), rockM = mk(0xa97f55, { transparent: true }), topM = mk(0x8a6a4a, { transparent: true });
  const soilMats = [limeM, rockM, topM];
  const W0 = PIT.x0, W1 = PIT.x1, zB = -70;
  kit.box(pit, [CLIFF - W0, PIT.d - 6, PIT.z0 - zB], 0, [(W0 + CLIFF) / 2, -PIT.d, (PIT.z0 + zB) / 2], { material: limeM });
  kit.box(pit, [W1 - CLIFF, PIT.d - 6, PIT.z0 - zB], 0, [(CLIFF + W1) / 2, -PIT.d, (PIT.z0 + zB) / 2], { material: rockM });
  kit.box(pit, [W1 - W0, 6, PIT.z0 - zB], 0, [(W0 + W1) / 2, -6, (PIT.z0 + zB) / 2], { material: topM });
  kit.box(pit, [W1 - W0, 1, PIT.z1 - PIT.z0], 0x6e5a44, [(W0 + W1) / 2, -PIT.d - 1, (PIT.z0 + PIT.z1) / 2]);
  for (const x of [W0, W1]) kit.box(pit, [2, PIT.d, PIT.z1 - PIT.z0], 0x9a7a58, [x, -PIT.d, (PIT.z0 + PIT.z1) / 2]);
  // buried cliff: the hard rock drops away under the limestone
  const cliffM = mk(0xa97f55, { transparent: true }); soilMats.push(cliffM);
  for (let k = 0; k < 6; k++) kit.box(pit, [6 + k * 4.5, 10, PIT.z0 - zB], 0, [CLIFF - 3 - k * 2.25, -16 - k * 10, (PIT.z0 + zB) / 2 + 0.2], { material: cliffM });
  const cliffLine = kit.rod(pit, [CLIFF, -6, PIT.z0 + 0.4], [CLIFF - 30, -PIT.d, PIT.z0 + 0.4], 0.5, 0, { material: mk(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.5 }) });
  const caveM = mk(0x2b2622, { transparent: true }); soilMats.push(caveM);
  const rCv = rng(9), caves = [];
  for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), caveM); const x = W0 + 8 + rCv() * (CLIFF - W0 - 20), y = -12 - rCv() * 52; if (x > CLIFF - 5 - (-y - 6) * 0.45) { n--; continue; } m.scale.set(3 + rCv() * 6, 1.8 + rCv() * 3, 2); m.position.set(x, y, PIT.z0); pit.add(m); caves.push(m); }
  const NDB = 80, debris = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mk(0x6e5a44), NDB); debris.castShadow = false; pit.add(debris);
  const dbr = []; for (let n = 0; n < NDB; n++) dbr.push([W0 + 10 + rCv() * (CLIFF - W0 - 15), rCv(), rCv()]);
  const setDebris = t => { dbr.forEach(([x, a, b], i) => { const y = -6 - ((a * 60 + t * 22) % 60); _od.position.set(x + Math.sin(t * 2 + i) * 0.5, y, PIT.z0 + 1 + b * 4); _od.rotation.set(t * 3 + i, t * 2, 0); _od.updateMatrix(); debris.setMatrixAt(i, _od.matrix); }); debris.instanceMatrix.needsUpdate = true; };
  const _od = new THREE.Object3D();
  const lblCaves = kit.label(scene, 'CAVES', [CLIFF - 60, -20, PIT.z0 + 6], 9); lblCaves.visible = false;
  const lblRock = kit.label(scene, 'SOFT ROCK', [CLIFF + 85, -42, PIT.z0 + 6], 9); lblRock.visible = false;
  // piles (104 per tower) + rafts
  const pileM = mk(0xbdb8ae, { emissive: 0x6a6458, emissiveIntensity: 0.2 });
  const pileGeo = new THREE.CylinderGeometry(0.9, 0.9, 1, 8); pileGeo.translate(0, -0.5, 0);
  const piles = [], rP2 = rng(104);
  TX.forEach((tx, ti) => {
    const list = [];
    for (let x = -24; x <= 24; x += 4.0) for (let z = -24; z <= 24; z += 4.0) if (Math.hypot(x, z) < 24 && list.length < 104) list.push({ x: tx + x, z, len: 33 + rP2() * 30, d: rP2() });
    const m = new THREE.InstancedMesh(pileGeo, pileM, list.length); m.castShadow = false; pit.add(m); piles.push({ m, list });
  });
  const _o = new THREE.Object3D();
  const setPiles = k => piles.forEach(({ m, list }) => { list.forEach((p, i) => { const kk = clamp(k * 1.6 - p.d * 0.6); _o.position.set(p.x, -5, p.z); _o.scale.set(1, Math.max(0.01, p.len * kk), 1); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.instanceMatrix.needsUpdate = true; });
  const raftM = mk(0xc9c4b8, { emissive: 0x7a7468, emissiveIntensity: 0.15 });
  const rafts = TX.map(tx => { const m = new THREE.Mesh(new THREE.CylinderGeometry(27, 27, 1, 32), raftM); m.geometry.translate(0, 0.5, 0); m.position.set(tx, -5, 0); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const trucks = [0, 1, 2, 3].map(n => { const g = mixer(kit, scene, [0xf2b632, 0xe86a5c, 0x4f8fd6, 0xf2b632][n]); g.visible = false; return g; });
  const workers = kit.crowd(scene, 30, [-80, -40, 80, -30], 0.3, 21);
  const clock = new THREE.Group(); clock.position.set(0, 22, 10); scene.add(clock);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 1, 32), mk(0xffffff)); face.rotation.x = Math.PI / 2; clock.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(7, 0.7, 8, 32), mk(0xe8402f)); clock.add(rim);
  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.5, 0.4), mk(0x222222)); handL.geometry.translate(0, 2.5, 0); handL.position.z = 0.7; clock.add(handL);
  const handS = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.6, 0.4), mk(0x222222)); handS.geometry.translate(0, 1.6, 0); handS.position.z = 0.8; clock.add(handS);
  const lbl104 = kit.label(scene, '104 PILES', [-48, -50, PIT.z0 + 8], 9); lbl104.visible = false;
  const lbl54 = kit.label(scene, '54 HOURS', [0, 36, 10], 7); lbl54.visible = false;

  // ---------------- first-draft glass box ----------------
  const boxG = new THREE.Group(); scene.add(boxG);
  const boxM = mk(0x86a9c4, { roughness: 0.3, metalness: 0.2 });
  const bx = kit.box(boxG, [40, ROOF, 40], 0, [0, 0, 0], { material: boxM });
  const bands = []; for (let y = 4; y < ROOF; y += 4) bands.push({ p: [0, y, 0], s: [40.4, 0.6, 40.4] });
  const boxBands = instBoxes(boxG, kit.mat(0xe8edf0), bands, false);
  const siteProps = new THREE.Group(); scene.add(siteProps);
  const barr = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; barr.push({ p: [Math.cos(a) * 34, 0.6, Math.sin(a) * 34], s: [3, 1.2, 0.5], r: -a + Math.PI / 2 }); }
  inst(siteProps, new THREE.BoxGeometry(1, 1, 1), mk(0xff8a2b), barr);
  const cones = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2 + 0.07; cones.push({ p: [Math.cos(a) * 37, 0.5, Math.sin(a) * 37], s: [1, 1, 1] }); }
  inst(siteProps, new THREE.ConeGeometry(0.4, 1, 8), mk(0xff6b3d), cones);
  const surveyors = kit.crowd(siteProps, 14, [-30, 22, 30, 32], 0, 15);
  const lbl61 = kit.label(scene, '61 m', [0, 30, 30], 10); lbl61.visible = false;
  const arrow61 = kit.rod(scene, [BOX0, 18, 26], [BOX0 + 61, 18, 26], 0.7, 0, { material: mk(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 }) });
  const dollar = kit.label(scene, 'GENERIC', [BOX0, ROOF + 18, 0], 24); dollar.visible = false;

  // ---------------- the port (S7) ----------------
  const PZ = 640, port = new THREE.Group(); scene.add(port);
  kit.box(port, [500, 3, 40], 0xcfc8ba, [0, -1.5, PZ - 40]);
  const rK = rng(7); const conts = [];
  for (let n = 0; n < 60; n++) conts.push({ p: [-200 + (n % 20) * 13 + rK() * 2, 2.8 + Math.floor(n / 20) * 2.6, PZ - 50 + (n % 3) * 3], s: [12, 2.5, 2.4] });
  instBoxes(port, kit.mat(0x4f8fd6), conts.slice(0, 30)); instBoxes(port, kit.mat(0xe86a5c), conts.slice(30));
  const pcr = [kit.crane(port, [-40, PZ - 26], 40, 34), kit.crane(port, [40, PZ - 26], 44, 34)];
  const ship = cargoShip(kit, port);
  const gulls = []; for (let n = 0; n < 6; n++) { const g = kit.pigeon(port, 1.1); g.traverse(o => o.isMesh && o.material.color && (o.material = mk(0xf4f4f4))); gulls.push(g); }
  const lblSteel = kit.label(scene, 'STEEL = $$$', [0, 30, PZ + 20], 9); lblSteel.visible = false;

  // ---------------- the towers ----------------
  const unitPlan = planGeo(th => planR(th, 1));
  const steelM = mk(0xd3d7db, { roughness: 0.35, metalness: 0.55 });
  const glassM = mk(0x5e7d92, { roughness: 0.25, metalness: 0.3 });
  const towers = TX.map((tx, ti) => {
    const sway = new THREE.Group(); sway.position.set(tx, 0, 0); scene.add(sway);
    const body = new THREE.Group(); sway.add(body);
    const tiers = TIERS.map(([f0, f1, s]) => { const m = new THREE.Mesh(unitPlan, glassM); m.position.y = f0 * FH; m.scale.set(R * s, (f1 - f0) * FH, R * s); m.castShadow = m.receiveShadow = true; body.add(m); return { m, f0, f1, s }; });
    const bl = [];
    for (let f = 1; f <= NF; f++) { const s = TIERS.find(([a, b]) => f >= a && f < b + (f === NF ? 1 : 0))?.[2] ?? 0.46; bl.push({ p: [0, f * FH - 1.0, 0], s: [R * s * 1.035, 0.95, R * s * 1.035] }); }
    const bandsI = inst(body, unitPlan, steelM, bl, false);
    // setback rings
    const setbacks = []; TIERS.forEach(([f0, , s]) => { if (!f0) return; const m = new THREE.Mesh(unitPlan, steelM); setbacks.push(m); m.position.y = f0 * FH - 0.6; m.scale.set(R * TIERS[TIERS.findIndex(q => q[0] === f0) - 1][2] * 1.05, 1.2, R * TIERS[TIERS.findIndex(q => q[0] === f0) - 1][2] * 1.05); body.add(m); });
    // bustle (44-storey annex) on the outer side
    const bs = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 1, 24), glassM); bs.geometry.translate(0, 0.5, 0); bs.position.set(ti ? 26 : -26, 0, 4); bs.scale.y = 44 * FH; bs.castShadow = true; body.add(bs);
    const bsb = []; for (let f = 1; f <= 44; f++) bsb.push({ p: [ti ? 26 : -26, f * FH - 1, 4], s: [1.04, 0.9, 1.04] });
    const bsI = inst(body, new THREE.CylinderGeometry(10, 10, 1, 24), steelM, bsb, false);
    // crown + spire (grows in S18)
    const crown = new THREE.Group(); crown.position.y = ROOF; sway.add(crown);
    const cyl = (r0, r1, y0, h, m = steelM) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 20), m); c.position.y = y0 + h / 2; c.castShadow = true; crown.add(c); return c; };
    cyl(8.5, 7.5, 0, 6, glassM); cyl(9, 9, 5.6, 0.8); cyl(6.5, 5.5, 6.4, 6, glassM); cyl(7, 7, 12, 0.8); cyl(4.6, 3.6, 12.8, 5.5, glassM); cyl(4.2, 4.2, 18, 0.8);
    cyl(2.6, 0.25, 18.8, SPT - ROOF - 18.8, steelM);
    for (const [y, r] of [[23, 2.6], [27.5, 2.1], [31.5, 1.7]]) { const tr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.35, 6, 20), steelM); tr.rotation.x = Math.PI / 2; tr.position.y = y; crown.add(tr); }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), steelM); ball.position.y = 35; crown.add(ball);
    // structure (S8): 16 columns + core + ring beams
    const frame = new THREE.Group(); sway.add(frame);
    const colM = mk(0xa7a49d), cols = [];
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + Math.PI / 16, rr = R * 0.66; const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1, 10), colM); c.geometry.translate(0, 0.5, 0); c.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); c.castShadow = true; frame.add(c); cols.push(c); }
    const core = kit.box(frame, [11, 1, 11], 0x8c8a85, [0, 0, 0]); core.geometry.translate(0, 0.5, 0);
    const ringsL = []; for (let f = 4; f <= 60; f += 4) ringsL.push({ p: [0, f * FH, 0], s: [R * 0.72, 0.8, R * 0.72] });
    const ringGeo = new THREE.TorusGeometry(1, 0.06, 4, 32); ringGeo.rotateX(Math.PI / 2);
    const rings = inst(frame, ringGeo, mk(0xff8a2b, { emissive: 0xff6b1a, emissiveIntensity: 0.3 }), ringsL, false);
    const floorsL = []; for (let f = 4; f <= 60; f += 4) floorsL.push({ p: [0, f * FH - 0.3, 0], s: [R * 0.7, 0.3, R * 0.7] });
    const floorsI = inst(frame, new THREE.CylinderGeometry(1, 1, 1, 24), mk(0xcfcac0), floorsL, true);
    // tower-top crane for the race
    const tc = topCrane(kit, sway); tc.visible = false;
    return { setbacks, sway, body, tiers, bandsI, bs, bsI, crown, frame, cols, core, rings, floorsI, tc, tx };
  });
  const setTowerH = (tw, h) => {
    tw.tiers.forEach(q => { const y0 = q.f0 * FH, hh = clamp(h - y0, 0, (q.f1 - q.f0) * FH); q.m.visible = hh > 0.01; q.m.scale.y = Math.max(0.01, hh); });
    tw.bandsI.count = clamp(Math.floor(h / FH), 0, NF);
    tw.setbacks.forEach(m => (m.visible = h >= m.position.y + 0.5));
    tw.bs.scale.y = Math.max(0.01, Math.min(h, 44 * FH)); tw.bs.visible = h > 0.5; tw.bsI.count = clamp(Math.floor(h / FH), 0, 44);
  };
  const setFrameH = (tw, h) => {
    tw.cols.forEach(c => (c.scale.y = Math.max(0.01, h)));
    tw.core.scale.y = Math.max(0.01, h + 3); tw.core.position.y = 0;
    const n = clamp(Math.floor(h / (4 * FH)), 0, 15); tw.rings.count = n; tw.floorsI.count = n;
  };
  const lbl16 = kit.label(scene, '16 COLUMNS', [TX[0], 80, 24], 8); lbl16.visible = false;

  // ---------------- floor-plan demo (S9-S11) on top of tower 1's frame ----------------
  const PY = 60 * FH + 2;                                    // plan table height (top of the frame)
  const plan = new THREE.Group(); plan.position.set(TX[0], PY, 0); scene.add(plan);
  const sqA = kit.box(plan, [R * PLAN.A * 2, 1.4, R * PLAN.A * 2], 0, [0, 0, 0], { material: mk(0xf4f1ea) });
  const sqB = kit.box(plan, [R * PLAN.A * 2, 1.6, R * PLAN.A * 2], 0, [0, 0.05, 0], { material: mk(0xff8a2b, { emissive: 0xff6b1a, emissiveIntensity: 0.25 }) });
  const lobes = [];
  for (let k = 0; k < 8; k++) { const ph = Math.PI / 8 + k * Math.PI / 4; const m = new THREE.Mesh(new THREE.CylinderGeometry(R * PLAN.LR, R * PLAN.LR, 1.8, 28), mk(0xf2c14e, { emissive: 0xf2b632, emissiveIntensity: 0.3 })); m.position.set(Math.cos(ph) * R * PLAN.LD, 0.9, -Math.sin(ph) * R * PLAN.LD); m.castShadow = true; plan.add(m); lobes.push(m); }
  const lbl45 = kit.label(scene, '45°', [TX[0], PY + 3, -24], 8); lbl45.visible = false;
  const lblStar = kit.label(scene, 'RUB EL HIZB', [TX[0], PY + 3, 26], 6); lblStar.visible = false;
  const designers = kit.crowd(scene, 6, [TX[0] - 10, -8, TX[0] + 10, 8], PY + 0.7, 5); designers.forEach(p => (p.scale.setScalar(1.3)));

  // race labels
  const lblJP = kit.label(scene, 'JAPAN', [TX[0], 0, 0], 17), lblKR = kit.label(scene, 'KOREA', [TX[1], 0, 0], 17);
  lblJP.visible = lblKR.visible = false;

  // ---------------- skybridge ----------------
  const bridge = new THREE.Group(); scene.add(bridge);
  const brM = mk(0xd3d7db, { roughness: 0.35, metalness: 0.55 }), brGlass = mk(0x5e7d92, { roughness: 0.25, metalness: 0.3 });
  const SPAN = 2 * FACE;
  const halves = [-1, 1].map(s => {
    const h = new THREE.Group(); bridge.add(h);
    kit.box(h, [SPAN / 2, 2.1, 6], 0, [s * SPAN / 4, 0, 0], { material: brGlass });
    kit.box(h, [SPAN / 2, 0.5, 6.4], 0, [s * SPAN / 4, 2.1, 0], { material: brM });
    kit.box(h, [SPAN / 2, 2.1, 6], 0, [s * SPAN / 4, 2.6, 0], { material: brGlass });
    kit.box(h, [SPAN / 2, 0.6, 6.6], 0, [s * SPAN / 4, 4.7, 0], { material: brM });
    kit.box(h, [SPAN / 2, 0.5, 6.4], 0, [s * SPAN / 4, -0.5, 0], { material: brM });
    for (let x = 2; x < SPAN / 2; x += 3.2) kit.box(h, [0.25, 4.7, 6.2], 0, [s * x, 0, 0], { material: brM });
    return h;
  });
  const redM = mk(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const legsM = mk(0xd3d7db, { roughness: 0.35, metalness: 0.55 });
  const legs = []; for (const s of [-1, 1]) for (const z of [-2.4, 2.4]) legs.push({ s, z, m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.7, 0, { material: legsM }) });
  const bearM = mk(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.5 });
  const bearings = legs.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), bearM); scene.add(m); m.visible = false; return m; });
  const crownB = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), bearM); scene.add(crownB);
  const collars = [-1, 1].map(s => { const c = kit.box(scene, [3, 6.4, 8], 0, [0, 0, 0], { material: mk(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.0 }) }); return c; });
  const lift = [-1, 1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.18, 0x333333));
  const dimRod = kit.rod(scene, [0, 0, 8], [0, BY, 8], 0.5, 0, { material: mk(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 }) });
  const lbl170 = kit.label(scene, '170 m', [12, BY * 0.55, 10], 9); lbl170.visible = false;
  const warn = kit.label(scene, '!', [0, BY + 12, 0], 12, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lblSlide = kit.label(scene, 'SLIDES', [FACE - 8, BY + 10, 6], 5); lblSlide.visible = false;
  const lbl750 = kit.label(scene, '750 t', [-8, BY + 16, 0], 3.5); lbl750.visible = false;

  // ---------------- Sears Tower ghost (S18) ----------------
  const sears = new THREE.Group(); sears.position.set(200, 0, -60); scene.add(sears);
  const searsM = mk(0x2b2f36, { roughness: 0.5 });
  const SF = [50, 66, 90, 90, 108, 66, 90, 108, 50].map(f => f / 108 * 243);
  const searsT = [];
  SF.forEach((h, n) => { const m = kit.box(sears, [22, 1, 22], 0, [((n % 3) - 1) * 22.4, 0, (Math.floor(n / 3) - 1) * 22.4], { material: searsM }); m.geometry.translate(0, 0.5, 0); m.userData.h = h; searsT.push(m); });
  const ant = [kit.rod(sears, [6, 243, 6], [6, 290, 6], 0.6, 0x8e959c), kit.rod(sears, [-6, 243, 14], [-6, 286, 14], 0.6, 0x8e959c)];
  const lbl452 = kit.label(scene, '452 m', [0, SPT + 24, 0], 34); lbl452.visible = false;
  const lbl442 = kit.label(scene, 'SEARS 442 m', [200, 180, -30], 28); lbl442.visible = false;

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const zzz = kit.bubble(scene, 'Zzz', [0, 0, 0], 2.6); zzz.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); next.visible = false;
  const title = kit.label(scene, 'PETRONAS TOWERS', [0, SPT + 62, 0], 40); title.visible = false;
  const sub = kit.label(scene, 'Kuala Lumpur · 1998', [0, SPT + 12, 0], 20); sub.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // word cue times
  const w61 = at(/^61/, T0(5), T0(5) + 1.5), w104 = at(/^104/, T0(6), T0(6) + 1), w54 = at(/^54/, T0(6), T0(6) + 3.5);
  const w16 = at(/^16/, T0(8), T0(8) + 2.5), w45 = at(/^45/, T0(10), T0(10) + 3.5), w170 = at(/^170/, T0(14), T0(14) + 2.2);
  const w750 = at(/^750/, T0(17), T0(17) + 3), w10 = at(/^10/, T0(18), T0(18) + 6);
  const tJP = at(/^Japan/i, T0(13), T0(13) + 2.5), tKR = at(/^Korea/i, T0(13), T0(13) + 3);

  // tower sway (S15-S17): out-of-sync rotation about the base
  const swayAmt = t => (t >= T0(15) && t < T0(18) ? 1 : 0) * (t < T0(16) ? 1 : 0.55);
  const swayZ = (t, ti) => swayAmt(t) * (t < T0(16) ? 0.02 : 0.012) * Math.sin(t * (ti ? 2.3 : 1.7) + ti * 2.1);
  const towerOff = (t, ti, y) => -Math.sin(swayZ(t, ti)) * y;    // x displacement at height y (rotation.z>0 moves +y toward -x)

  // ---------------- timeline ----------------
  on(t => {
    const inPit = t >= T0(3) && t < T0(7);
    cover.visible = !inPit; pit.visible = inPit;
    focusSun(t >= T0(7) && t < T0(8) ? 0 : 0, t >= T0(7) && t < T0(8) ? PZ : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    dirt.visible = t >= T0(2) && t < T0(12) && !inPit; park.visible = t >= T0(12);
    fountains.forEach((f, n) => (f.scale.y = 3 + 2 * Math.abs(Math.sin(t * 3 + n))));
    strollers.forEach((q, n) => { const a = q.a + q.v * t * 6; q.p.position.set(-20 + Math.cos(a) * (78 + (n % 4) * 3), 0, 92 + Math.sin(a) * (31 + (n % 4) * 2)); });

    // S1-S5 the glass box
    const boxOn = t >= T0(1) && t < T0(6);
    boxG.visible = boxOn;
    siteProps.visible = t >= T0(2) && t < T0(5); siteProps.position.set(BOX0, 0, 0); surveyors.forEach((q, n) => { q.position.x = -30 + ((n * 9 + t * (2 + n % 3)) % 60); });
    const grow = prog(t, T0(1) + 0.15, 1.8, ease.out);
    const slide = prog(t, T0(5) + 0.3, D(5) - 0.6, ease.inOut);
    const wob = t >= T0(3) && t < T0(5) ? Math.sin(t * 9) * 0.02 * prog(t, T0(3) + 0.8, 0.6) : 0;
    boxG.position.set(BOX0 + 61 * slide, 0, 0); boxG.rotation.z = wob;
    bx.scale.y = Math.max(0.01, grow); bx.position.y = ROOF * grow / 2; boxBands.count = Math.floor(bands.length * grow);
    showPop(dollar, t, T0(1) + 1.6, T0(2));
    dollar.position.set(BOX0, ROOF * grow + 22, 0);
    caves.forEach((c, n) => (c.scale.z = 2 + 0.6 * Math.sin(t * 4 + n)));
    debris.visible = t >= T0(3) && t < T0(6); if (debris.visible) setDebris(t);
    showPop(lblCaves, t, T0(3) + 1.0, T0(4));
    showPop(lblRock, t, T0(3) + 2.2, T0(4));
    cliffLine.visible = t >= T0(3) && t < T0(6);
    arrow61.visible = t >= T0(5) + 0.3 && t < T0(6); if (arrow61.visible) kit.growRod(arrow61, slide);
    showPop(lbl61, t, w61 - 0.1, T0(6)); lbl61.position.set(BOX0 + 61 * slide * 0.5 + 8, 34, 30);

    // S6 piles, rafts, trucks, clock
    const xr = t >= T0(6) && t < T0(7) ? prog(t, T0(6), 0.5) : 0;
    soilMats.forEach(m => { m.opacity = 1 - 0.72 * xr; m.depthWrite = xr < 0.5; });
    piles.forEach(p => (p.m.visible = t >= T0(6) && t < T0(7)));
    if (t >= T0(6) && t < T0(7)) setPiles(prog(t, T0(6) + 0.2, 2.2, ease.out));
    const pour = prog(t, T0(6) + 2.3, D(6) - 2.5, ease.linear);
    rafts.forEach(r => { r.visible = t >= T0(6) + 2.2; r.scale.y = Math.max(0.01, 5.3 * pour); });
    trucks.forEach((g, n) => { g.visible = t >= T0(6) && t < T0(7); const s = n % 2 ? 1 : -1; const k = ((t - T0(6)) * 0.12 + n * 0.25) % 1; g.position.set(s * (20 + 70 * (1 - k)) + (n < 2 ? -48 : 48) * 0.0, 0, -36 - (n % 2) * 8); g.rotation.y = s > 0 ? Math.PI : 0; g.userData.drum.rotation.x = t * 4; });
    workers.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(8); p.position.x = -80 + ((n * 11 + t * 3) % 160); });
    clock.visible = t >= w54 - 0.3 && t < T0(7); if (clock.visible) { kit.popScale(clock, prog(t, w54 - 0.3, 0.4, ease.back)); handL.rotation.z = -t * 18; handS.rotation.z = -t * 1.5; }
    showPop(lbl104, t, w104 - 0.1, T0(7));
    showPop(lbl54, t, w54, T0(7));

    // S7 port
    port.visible = t >= T0(7) && t < T0(8) + 0.01;
    ship.position.set(-60 + (t - T0(7)) * 7, 0, PZ + 22); ship.rotation.z = Math.sin(t * 1.3) * 0.02;
    pcr.forEach((c, n) => c.aim(-20 + n * 40 + Math.sin(t * 0.9 + n) * 12, 14 + 4 * Math.sin(t * 1.4 + n), PZ - 4));
    gulls.forEach((g, n) => { const a = t * 0.9 + n; g.position.set(ship.position.x + Math.cos(a) * (16 + n * 3), 26 + n * 2 + Math.sin(t * 2 + n) * 2, PZ + 22 + Math.sin(a) * (12 + n)); g.rotation.y = -a; g.userData.flap(t + n, true); });
    showPop(lblSteel, t, T0(7) + 0.6, T0(8)); lblSteel.position.set(ship.position.x + 4, 26, PZ + 22);

    // S8 frame rising, S9-S11 plan; S12-S13 envelope + race; later full
    const frameH = t < T0(8) ? 0 : prog(t, T0(8) + 0.2, D(8) - 0.3, ease.out) * 60 * FH;
    towers.forEach((tw, ti) => {
      tw.frame.visible = t >= T0(8) && t < T0(12) + 0.9;
      setFrameH(tw, frameH);
      let h = 0;
      if (t >= T0(12)) h = prog(t, T0(12) + 0.1, 0.8, ease.out) * 60 * FH;
      if (t >= T0(13)) {
        const u = clamp((t - T0(13) - 0.3) / (D(13) - 0.4));
        const lead = ti ? 0.06 * Math.sin(u * 9) : -0.06 * Math.sin(u * 9 + 0.6);
        h = lerp(60 * FH, ROOF, clamp(u + lead * (1 - u) * u * 4));
      }
      if (t >= T0(14)) h = ROOF;
      setTowerH(tw, h);
      tw.body.visible = h > 0.05;
      tw.tc.visible = t >= T0(13) && t < T0(14); tw.tc.position.set(ti ? -6 : 6, h, ti ? 4 : -4); tw.tc.userData.jib.rotation.y = t * (ti ? 0.9 : -0.8) + ti;
      const sp = t < T0(18) ? 0 : prog(t, T0(18) + 0.4, 2.2, ease.out);
      tw.crown.visible = sp > 0.01; tw.crown.scale.set(1, Math.max(0.01, sp), 1);
      tw.sway.rotation.z = swayZ(t, ti);
    });
    showPop(lbl16, t, w16 - 0.1, T0(9)); lbl16.position.set(TX[0], 80, 24);
    plan.visible = t >= T0(9) && t < T0(12) + 0.2;
    const rot = prog(t, w45 - 0.6, 1.4, ease.inOut);
    sqB.rotation.y = rot * Math.PI / 4; sqB.visible = t >= T0(10);
    lobes.forEach((m, k) => { const tt = T0(11) + 1.4 + k * 0.18; m.visible = t >= tt; if (m.visible) kit.popScale(m, prog(t, tt, 0.4, ease.back)); });
    plan.visible = t >= T0(9) && t < T0(12); plan.rotation.y = (t - T0(9)) * 0.15;
    designers.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(12); p.position.x = TX[0] + Math.cos(t * 0.5 + n) * (R * 0.95); p.position.z = Math.sin(t * 0.5 + n) * (R * 0.95); });
    showPop(lbl45, t, w45 + 0.1, T0(11));
    showPop(lblStar, t, T0(10) + 0.8, T0(11));
    const topH = ti => (towers[ti].bandsI.count) * FH;
    showPop(lblJP, t, tJP, T0(14)); lblJP.position.set(TX[0] - 30, topH(0) - 24, 20);
    showPop(lblKR, t, tKR, T0(14)); lblKR.position.set(TX[1] + 6, topH(1) + 30, 0);

    // S14 bridge lift, S15 crack, S16 arch + sliding, S17 nap
    const bOn = t >= T0(14);
    bridge.visible = bOn;
    const ly = prog(t, T0(14) + 0.1, D(14) * 0.75, ease.inOut);
    const off0 = towerOff(t, 0, BY), off1 = towerOff(t, 1, BY);
    let bxp = 0, by = lerp(8, BY, ly);
    const crack = t >= T0(15) && t < T0(16);
    const nap = t >= T0(17) && t < T0(18);
    if (t >= T0(16)) bxp = (off0 + off1) / 2 + (nap ? Math.sin(t * 2.2) * 1.2 : 0);
    bridge.position.set(bxp, by, 0);
    halves.forEach((h, k) => {
      if (crack) { const o = k ? off1 : off0, s = k ? 1 : -1; const tilt = (k ? swayZ(t, 1) : swayZ(t, 0)); h.position.set(o, 0, 0); h.rotation.z = tilt * 3 + s * -0.04 * prog(t, T0(15) + 1.0, 0.6); h.position.y = -1.5 * prog(t, T0(15) + 1.0, 0.6); }
      else { h.position.set(0, 0, 0); h.rotation.z = 0; }
      h.children.forEach(m => { if (m.material === brGlass || m.material === redM) m.material = crack ? redM : brGlass; });
    });
    const legK = t >= T0(16) ? prog(t, T0(16) + 0.2, 1.0, ease.out) : 0;
    const crownP = new THREE.Vector3(bxp, BY - 0.6, 0);
    legs.forEach((L, n) => {
      const ti = L.s > 0 ? 1 : 0, ox = towerOff(t, ti, AY);
      const A = new THREE.Vector3(L.s * (FACE + 3) + ox, AY, L.z);
      if (legK > 0) aimRod(L.m, A, crownP.clone().setZ(L.z), legK); else L.m.visible = false;
      bearings[n].visible = legK > 0.9 && t < T0(18); bearings[n].position.copy(A);
    });
    crownB.visible = legK > 0.9 && t < T0(18); crownB.position.copy(crownP);
    collars.forEach((c, k) => { const s = k ? 1 : -1, o = towerOff(t, k, BY); c.visible = t >= T0(16) && t < T0(18); c.position.set(s * (FACE - 1) + o, BY - 0.8, 0); c.material.emissiveIntensity = 0.3 + 0.4 * Math.abs(Math.sin(t * 4)); });
    lift.forEach((m, k) => { const on_ = t >= T0(14) && t < T0(14) + D(14) * 0.8; m.visible = on_; if (on_) aimRod(m, new THREE.Vector3((k ? 1 : -1) * (FACE - 4), by + 4.8, 0), new THREE.Vector3((k ? 1 : -1) * (FACE - 4), BY + 30, 0)); });
    dimRod.visible = t >= w170 - 0.2 && t < T0(15); if (dimRod.visible) kit.growRod(dimRod, prog(t, w170 - 0.2, 0.6, ease.out));
    showPop(lbl170, t, w170, T0(15));
    showPop(warn, t, T0(15) + 1.1, T0(16)); warn.position.set(0, BY + 13, 0);
    showPop(lblSlide, t, T0(16) + 1.6, T0(17)); lblSlide.position.set(FACE - 7 + off1, BY + 12, 6);
    showPop(lbl750, t, w750 - 0.1, T0(18)); lbl750.position.set(bxp - 3, BY + 1.5, 5);

    // S18 Sears + spires
    const sg = prog(t, T0(18) + 1.6, 1.6, ease.out);
    sears.visible = t >= T0(18) + 1.5 && t < T0(19);
    searsT.forEach(m => { m.scale.y = Math.max(0.01, m.userData.h * sg); m.position.y = 0; });
    ant.forEach(a => (a.visible = sg > 0.98));
    showPop(lbl452, t, T0(18) + 2.4, T0(19));
    showPop(lbl442, t, T0(18) + 3.4, T0(19));

    // Gus: lands at the box (S2), naps on the bridge (S17), sits on the crown (S20)
    let gOn = false;
    if (t >= T0(2) - 0.2 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.2, 0.9, ease.out);
      gus.position.set(BOX0 + 12 + lerp(30, 0, k), lerp(20, 0, k), 30 + lerp(12, 0, k)); gus.rotation.set(0, Math.PI * 0.6, 0); gus.userData.flap(t, k < 0.98);
    } else if (nap) {
      gOn = true; const k = prog(t, T0(17) - 0.1, 1.0, ease.out);
      gus.position.set(bxp + 4 + lerp(-20, 0, k), BY + 5.3 + lerp(12, 0, k), 1.5); gus.rotation.set(0, 0.5, k > 0.98 ? 0.25 : 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(19) + 0.6) {
      gOn = true; const k = prog(t, T0(19) + 0.6, 1.8, ease.out);
      gus.position.set(TX[0] + 4.2 + lerp(-40, 0, k), ROOF + 18.8 + lerp(30, 0, k), 1.5 + lerp(30, 0, k)); gus.rotation.set(0, 0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    showPop(zzz, t, T0(17) + 1.3, T0(18)); zzz.position.set(bxp + 5.5, BY + 8.0, 1.5);
    showPop(next, t, T0(20) + 0.5, 1e9); next.position.set(TX[0] + 5, ROOF + 22.5, 1.5);
    showPop(title, t, T0(19) + 0.6, T0(20));
    showPop(sub, t, T0(19) + 1.2, T0(20));
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const L0 = TX[0];
  dir.follow(0, (t, u) => {                                   // S0: gallop alongside the pack, just inside the rail
    const c = horsePos(t, lerp(0.075, 0.035, u), -9.2), q = horsePos(t, lerp(0.02, 0.0, u), -1);
    return { pos: [c.x, lerp(2.4, 3.4, u), c.z], look: [q.x, 1.6, q.z] };
  })
    .add({ t0: T0(1), from: { pos: [BOX0 + 90, 5, 80], look: [BOX0, 30, 0] }, to: { pos: [BOX0 + 48, 62, 66], look: [BOX0 - 20, 75, -10] }, ease: ease.linear, push: 0, drift: 0.9 })
    .add({ t0: T0(2), from: { pos: [BOX0 + 62, 20, 14], look: [BOX0 + 14, 6, 26] }, to: { pos: [BOX0 + 22, 3, 48], look: [BOX0 + 12, 1.5, 28] }, push: 0, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [CLIFF + 55, -10, 84], look: [CLIFF + 30, -24, 26] }, to: { pos: [CLIFF - 60, -20, 80], look: [CLIFF - 70, -30, 26] }, push: 0, drift: 0, fov: 66 })
    .add({ t0: T0(4), from: { pos: [CLIFF + 10, -4, 66], look: [CLIFF, 6, 18] }, to: { pos: [CLIFF + 110, 30, 150], look: [CLIFF + 61, 10, 10] }, push: 0, drift: 0.2 })
    .add({ t0: T0(6), from: { pos: [-150, -8, 106], look: [-30, -20, 0] }, to: { pos: [60, 8, 104], look: [10, -8, 0] }, push: 0.05, drift: 0.2, fov: 64 })
    .add({ t0: T0(7), from: { pos: [-70, 16, PZ + 70], look: [-40, 6, PZ + 22] }, to: { pos: [10, 32, PZ + 70], look: [0, 6, PZ + 22] }, push: 0.06, drift: 0.25 })
    .add({ t0: T0(8), orbit: { center: [L0, 0, 0], radius: 75, radius2: 58, height: 20, height2: 150, a0: 0.9, a1: -0.4, lookY: 70 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [L0, PY, 0], radius: 50, radius2: 40, height: 42, height2: 34, a0: 0.7, a1: -0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [L0, PY, 0], radius: 44, radius2: 34, height: 30, height2: 26, a0: -1.7, a1: -3.1, lookY: 0 }, push: 0 })
    .follow(T0(12), (t, u) => {
      const h = Math.max(60 * FH, towers[0].bandsI.count * FH), a = lerp(0.75, -0.6, u);
      return { pos: [Math.sin(a) * 175, h * 0.78 + 10, Math.cos(a) * 175], look: [0, h * 0.7, 0] };
    })
    .add({ t0: T0(14), from: { pos: [20, 40, 120], look: [0, 50, 0] }, to: { pos: [35, BY + 10, 75], look: [0, BY - 6, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: [-50, BY + 20, 70], look: [0, BY, 0] }, to: { pos: [-12, BY + 2, 36], look: [0, BY - 2, 0] }, push: 0, drift: 0.45 })
    .add({ t0: T0(16), from: { pos: [FACE - 40, BY - 14, 36], look: [FACE - 6, BY - 4, 0] }, to: { pos: [FACE - 26, BY + 2, 24], look: [FACE - 4, BY - 2, 0] }, push: 0.04, drift: 0.5 })
    .add({ t0: T0(17), from: { pos: [16, BY + 14, 26], look: [2, BY + 5.5, 0] }, to: { pos: [10, BY + 8, 13], look: [3, BY + 5.5, 1] }, push: 0, drift: 0.6 })
    .add({ t0: T0(18), from: { pos: [-22, 40, 72], look: [-48, 170, 0] }, to: { pos: [-120, 140, 390], look: [75, 155, -40] }, push: 0, drift: 0.1 })
    .add({ t0: T0(19), from: { pos: [-190, 14, 390], look: [0, 160, 0] }, to: { pos: [-110, 60, 300], look: [0, 185, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(20), orbit: { center: [L0 + 3, ROOF + 19, 1], radius: 22, radius2: 13, height: 7, height2: 3, a0: 0.2, a1: 1.5, lookY: 2 }, push: 0 });
  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(9), T0(12), w61, w104, w54, w16, w45, w170, w750, w10, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.6, T0(3) + 1.0, w61, w104, w54, T0(7) + 0.6, w16, w45, w170, w750, T0(18) + 2.4, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(14) + D(14) * 0.85, type: 'thud' }, { t: T0(15) + 1.1, type: 'thud' }, { t: T0(16) + 1.2, type: 'ding' }, { t: T0(11) + 1.4, type: 'ding' }, { t: T0(17) + 1.3, type: 'pop' }, { t: T0(20) + 0.5, type: 'pop' });

  console.error(`petronas: piles ${piles.map(p => p.list.length).join('/')}, bridge span ${SPAN.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
