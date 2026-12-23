// Leaning Tower of Pisa — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { R0, FLOOR_H, FOUND, PIT, SOIL, inst, cyl, buildTower, buildCathedral, buildBaptistery, townBlocks, withFollow, liveLabel, poser, soldier } from './lib.js';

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
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inPit = (x, z) => x > PIT.x0 && x < PIT.x1 && z > PIT.z0 && z < PIT.z1;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- ground: lawn with an open section pit in front of the tower ----------------
  const lawn = kit.mat(0x9fcd7c, { unique: true });
  const xs = [-1400, PIT.x0, PIT.x1, 1400], zs = [-1400, PIT.z0, PIT.z1, 1400];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (i === 1 && j === 1) continue;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(xs[i + 1] - xs[i], zs[j + 1] - zs[j]), lawn);
    m.rotation.x = -Math.PI / 2; m.position.set((xs[i] + xs[i + 1]) / 2, 0, (zs[j] + zs[j + 1]) / 2); m.receiveShadow = true; scene.add(m);
  }
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(PIT.x1 - PIT.x0, PIT.z1 - PIT.z0), lawn);
  lid.rotation.x = -Math.PI / 2; lid.position.set((PIT.x0 + PIT.x1) / 2, 0, (PIT.z0 + PIT.z1) / 2); lid.receiveShadow = true; scene.add(lid);
  // grass tufts (texture for motion); the ones on the lid hide with it
  const tuftGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), rG = rng(77), tufts = [], lidTufts = [];
  for (let n = 0; n < 7000; n++) {
    const x = -190 + rG() * 330, z = -112 + rG() * 216, r = Math.hypot(x, z);
    if (r < 12 || (x > -146 && x < -30 && z > -80 && z < -44) || Math.hypot(x + 230, z + 62) < 19 || Math.abs(x - 26) < 6 || Math.abs(z - 92) < 6) continue;
    const o = { p: [x, 0, z], s: [0.5 + rG() * 0.5, 0.18 + rG() * 0.3, 0.5 + rG() * 0.5], r: rG() * 3 };
    (inPit(x, z) ? lidTufts : tufts).push(o);
  }
  inst(scene, kit.mat(0x84b862, { unique: true }), tufts, tuftGeo, false);
  const lidTuftMesh = inst(scene, kit.mat(0x84b862), lidTufts, tuftGeo, false);
  // pit walls + floor (seen only in the cut-away beats)
  const pit = new THREE.Group(); scene.add(pit);
  const dirt = kit.mat(0x9a8468, { unique: true });
  kit.box(pit, [PIT.x1 - PIT.x0, 1, PIT.z1 - PIT.z0], 0, [0, PIT.y - 1, (PIT.z0 + PIT.z1) / 2], { material: dirt });
  for (const x of [PIT.x0, PIT.x1]) kit.box(pit, [1, -PIT.y, PIT.z1 - PIT.z0], 0, [x, PIT.y, (PIT.z0 + PIT.z1) / 2], { material: dirt });
  kit.box(pit, [PIT.x1 - PIT.x0, -PIT.y, 1], 0, [0, PIT.y, PIT.z1], { material: dirt });
  pit.traverse(o => { if (o.isMesh) { o.receiveShadow = false; o.castShadow = false; } });
  // soil section: vertical strips, three layers (sandy silt / soft clay / sand) behind the cut plane z = 0
  const unitDown = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
  const layerMats = SOIL.layers.map(([, , c]) => kit.mat(c, { unique: true }));
  const strips = [];
  for (let x = SOIL.x0; x < SOIL.x1 - 0.01; x += SOIL.strip) {
    const cx = x + SOIL.strip / 2, ms = SOIL.layers.map(([top, bot], k) => {
      const m = new THREE.Mesh(unitDown, layerMats[k]); m.receiveShadow = false;
      m.scale.set(SOIL.strip + 0.02, top - bot, -SOIL.z0); m.position.set(cx, top - 0.03, SOIL.z0 / 2); scene.add(m); return m;
    });
    strips.push({ x: cx, ms });
  }
  const setStrip = (s, sag) => {          // lower the top of the silt + clay layers by `sag`
    const [a, b] = s.ms, [t0, b0] = SOIL.layers[0], [t1, b1] = SOIL.layers[1];
    a.position.y = t0 - 0.03 - sag; a.scale.y = Math.max(0.2, t0 - b0 - sag * 0.4);
    b.position.y = t1 - sag * 0.6; b.scale.y = Math.max(0.2, t1 - b1 - sag * 0.6);
  };
  // pebbles on the section face
  { const rP = rng(91), peb = [[], [], []];
    for (let n = 0; n < 1100; n++) { const x = SOIL.x0 + 1 + rP() * (SOIL.x1 - SOIL.x0 - 2), y = -3.5 - rP() * 26; if (Math.hypot(x, y + 1.5) < 11) continue;
      const L = y > -6 ? 0 : y > -17 ? 1 : 2; peb[L].push({ p: [x, y, 0.15], s: [0.4 + rP() * 0.9, 0.3 + rP() * 0.6, 0.5], r: rP() }); }
    [0x8f7650, 0x6b5d50, 0xa8946a].forEach((c, k) => inst(scene, kit.mat(c, { unique: true }), peb[k], new THREE.BoxGeometry(1, 1, 1), false)); }
  const lblLayers = [kit.label(scene, 'SOFT CLAY', [-22, -11.5, 1], 3.2), kit.label(scene, 'SANDY SILT', [-22, -3, 1], 2.6)];
  lblLayers.forEach(l => (l.visible = false));

  // ---------------- Piazza dei Miracoli + Pisa ----------------
  const pathMat = kit.mat(0xebe1cb, { unique: true });
  for (const [w, d, x, z] of [[10, 300, 26, 0], [420, 10, -60, 92], [10, 140, -120, 30], [180, 9, -110, -32]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pathMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); m.receiveShadow = true;
    if (!inPit(x, z)) scene.add(m);
  }
  const catGroup = buildCathedral(scene, kit, [-88, -62]);
  const bapGroup = buildBaptistery(scene, kit, [-230, -62]);
  // medieval walls along the north edge, with crenellations
  const wall = new THREE.Group(); scene.add(wall);
  kit.box(wall, [620, 11, 3], 0xc9a77e, [-110, 0, -120]);
  inst(wall, kit.mat(0xc9a77e, { unique: true }), Array.from({ length: 104 }, (_, k) => ({ p: [-418 + k * 6, 11.8, -120], s: [2.6, 1.6, 3.2] })));
  // road + traffic along the south edge
  kit.plane(scene, [2400, 18], 0x8a8d90, [0, 0.04, 112]);
  for (let x = -1200; x < 1200; x += 9) kit.box(scene, [4, 0.02, 0.3], 0xf4f1ea, [x, 0.05, 112]);
  const cars = [], rC = rng(9);
  for (let n = 0; n < 34; n++) { const lane = n % 2 ? 108 : 116, v = (lane === 108 ? 1 : -1) * (12 + rC() * 5);
    cars.push({ g: kit.car(scene, [0, 0, lane], P.cars[n % P.cars.length], v > 0 ? 0 : Math.PI), v, x0: rC() * 1200 }); }
  on(t => cars.forEach(c => { c.g.position.x = -600 + (((c.x0 + c.v * t) % 1200) + 1200) % 1200; }));
  const town = new THREE.Group(); scene.add(town);
  townBlocks(town, kit, rng, { x0: -520, z0: 128, x1: 560, z1: 520, seed: 3 });
  townBlocks(town, kit, rng, { x0: -520, z0: -520, x1: 560, z1: -132, seed: 4 });
  townBlocks(town, kit, rng, { x0: 112, z0: -130, x1: 560, z1: 100, seed: 5, skip: (x, z) => x < 140 });
  const rT = rng(17);
  for (let n = 0; n < 40; n++) kit.tree(scene, [-300 + rT() * 230, 0, 70 + rT() * 22], 1.3 + rT() * 0.6);
  for (let n = 0; n < 16; n++) kit.tree(scene, [70 + rT() * 30, 0, -100 + rT() * 160], 1.4 + rT() * 0.5);

  // ---------------- the tower ----------------
  const T = buildTower(scene, kit);
  const { pivot, floors, found, bells, top: topNode, mats: TM } = T;
  const topW = () => topNode.getWorldPosition(new THREE.Vector3());
  const floorW = (i, local = [0, 0, 0]) => floors[i].g.localToWorld(V3(...local));

  // mud patch + bubbles (hook) and the ghost tower of eight floors
  const mud = new THREE.Mesh(new THREE.CircleGeometry(13, 32), kit.mat(0x7a6247, { roughness: 0.4 })); mud.rotation.x = -Math.PI / 2; mud.position.y = 0.06; mud.receiveShadow = true; scene.add(mud);
  const mudBubbles = Array.from({ length: 14 }, (_, k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 6), kit.mat(0x8d7454, { roughness: 0.3 })); b.position.set(Math.sin(k * 2.4) * (3 + (k % 4) * 2.2), 0, Math.cos(k * 2.4) * (3 + (k % 4) * 2.2)); scene.add(b); return b; });
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.55, emissive: 0x9fd2ff, emissiveIntensity: 0.7, depthWrite: false });
  const ghost = []; { let y = 0; FLOOR_H.forEach((h, i) => { const r = i === 7 ? 5.3 : R0; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h - 0.5, 28).translate(0, (h - 0.5) / 2, 0), ghostMat); m.position.y = y; scene.add(m); ghost.push(m); y += h; }); }
  const ghostH = FLOOR_H.reduce((a, b) => a + b, 0);
  const lbl8 = kit.label(scene, '8 FLOORS', [0, ghostH * 0.66, 10], 7);
  const lblMud = kit.label(scene, 'SOFT MUD', [-2, 5, 15], 4.5, { color: '#ffd9a8' });
  const lbl3m = kit.label(scene, '3 m', [14.5, -1.5, 2], 3);

  // medieval treadwheel crane (north-west of the tower)
  const crane = new THREE.Group(); crane.position.set(-15, 0, -10); scene.add(crane);
  const wood = kit.mat(0x8a643f, { unique: true });
  const mast = kit.box(crane, [1.1, 1, 1.1], 0, [0, 0, 0], { material: wood });
  const jib = new THREE.Group(); crane.add(jib);
  kit.box(jib, [15, 0.8, 0.8], 0, [6, 0, 0], { material: wood }); kit.box(jib, [0.5, 3, 0.5], 0, [-1, 0, 0], { material: wood });
  const rope = kit.rod(crane, [0, 0, 0], [0, -1, 0], 0.06, 0x3b3125);
  const hoist = kit.box(crane, [2.2, 1.2, 1.6], 0xf3eee2, [0, 0, 0], { center: true });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.25, 6, 16), wood); wheel.position.set(-2.6, 2.6, 0); wheel.castShadow = true; crane.add(wheel);
  for (let k = 0; k < 4; k++) { const sp = kit.box(wheel, [0.18, 4.8, 0.18], 0, [0, 0, 0], { material: wood, center: true }); sp.rotation.z = k * Math.PI / 4; }
  const workers = kit.crowd(scene, 8, [-26, -24, -6, -14], 0, 21);

  // war: soldiers march across the lawn, weeds grow on the stump, a year counter spins
  const soldiers = []; for (let n = 0; n < 24; n++) soldiers.push({ g: soldier(scene, kit, [0, 0, 0]), row: n % 3, col: Math.floor(n / 3) });
  soldiers.forEach(s => (s.g.visible = false));
  const weeds = []; const rW = rng(31);
  for (let n = 0; n < 12; n++) { const a = rW() * Math.PI * 2, r = 2 + rW() * 5; const w = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + rW() * 0.6, 0), kit.mat(0x6faa55)); w.position.set(Math.sin(a) * r, FLOOR_H[2], Math.cos(a) * r); floors[2].g.add(w); weeds.push(w); }
  const year = liveLabel(scene, [0, 0, 0], 7, { maxChars: 5 }); year.visible = false;

  // water squeezed out of the clay
  const drops = []; const rD = rng(44);
  for (let n = 0; n < 40; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), kit.mat(0x4fa3e0, { unique: false, emissive: 0x2a7fd0, emissiveIntensity: 0.6 })); d.userData = { x: -26 + rD() * 52, y0: -16 + rD() * 9, ph: rD() }; d.position.z = 0.6; scene.add(d); drops.push(d); }
  const lblClay = kit.label(scene, 'CLAY HARDENS', [0, -21.5, 1.5], 3);

  // "taller side" + banana highlight + plumb line
  const lblTaller = kit.label(scene, 'TALLER SIDE', [0, 0, 0], 5.5);
  const lblBanana = kit.label(scene, 'BANANA', [0, 0, 0], 8, { color: '#ffe066' });
  const plumbMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const plumb = kit.rod(scene, [0, 0, 0], [0, 64, 0], 0.18, 0, { material: plumbMat }); plumb.visible = false;
  const lbl7 = kit.label(scene, '7 BELLS', [0, 0, 0], 3);

  // 1990: plumb line from the top, labels
  const dropLine = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.55, 0, { material: kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 }) }); dropLine.visible = false;
  const lbl55 = kit.label(scene, '5.5°', [0, 0, 0], 11, { color: '#ff6b3d', stroke: '#ffffff' });
  const lbl1990 = kit.label(scene, '1990', [0, 0, 0], 8);

  // closing the doors: fence ring, sign, fleeing tourists
  const fence = new THREE.Group(); scene.add(fence);
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; kit.box(fence, [0.3, 2.4, 0.3], 0x2f3338, [Math.sin(a) * 13.5, 0, Math.cos(a) * 13.5]); }
  for (const y of [0.9, 2.0]) { const r = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.09, 4, 48), kit.mat(0x2f3338)); r.rotation.x = Math.PI / 2; r.position.y = y; fence.add(r); }
  const lblClosed = kit.label(scene, 'CLOSED', [0, 13, 15], 2.4, { color: '#ff4a2e', stroke: '#ffffff' });
  const aww = kit.bubble(scene, 'Aww!', [0, 0, 0], 3.2);

  // tourists: near the base (they flee in S11), along the path, on the lid (hidden in cut-aways)
  const near = []; const rN = rng(12);
  for (let n = 0; n < 30; n++) { const a = (n / 30) * Math.PI * 2 + rN() * 0.2, r = 15 + rN() * 9; const p = kit.person(scene, [0, 0, 0]); p.userData = { a, r, sp: 0.04 + rN() * 0.05 }; near.push(p); }
  const pathCrowd = kit.crowd(scene, 70, [-200, 80, 100, 104], 0, 5);
  const lidCrowd = kit.crowd(scene, 60, [-50, 20, 55, 40], 0, 8);
  const posers = []; for (let n = 0; n < 20; n++) posers.push(poser(scene, kit, [8 + (n % 5) * 6 + (n % 3) * 1.3, 0, 42 + Math.floor(n / 5) * 4 + (n % 2)]));
  posers.forEach(p => (p.visible = false));
  const fleer = kit.person(scene, [0, 0, 0]); fleer.visible = false;

  // lead counterweight on the north side
  const leadRing = new THREE.Group(); scene.add(leadRing);
  const ingots = [];
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.2;
    const x = Math.sin(a) * 11.6, z = Math.cos(a) * 11.6;
    const seg = kit.box(leadRing, [2.6, 1.2, 3.4], 0xcfc8bb, [x, 0, z]); seg.rotation.y = a;
    for (let l = 0; l < 4; l++) { const ig = kit.box(scene, [2.0, 0.65, 2.8], 0x4a5058, [x, 1.2 + l * 0.68, z], { metalness: 0.4, roughness: 0.5 }); ig.rotation.y = a; ig.userData = { y0: ig.position.y, k: l * 7 + k }; ingots.push(ig); }
  }
  const lbl600 = kit.label(scene, '600 t LEAD', [-13, 8.5, 0], 2.8);

  // drilling under the north side
  const rig = new THREE.Group(); rig.position.set(-30, 0, 2.5); scene.add(rig);
  kit.box(rig, [5, 2.4, 3], 0xf2b632, [0, 0.4, 0]); kit.box(rig, [2, 1.6, 2.6], 0x3a3f47, [-1.2, 2.8, 0]);
  for (const x of [-1.6, 1.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 3.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.6, 0); rig.add(w); }
  const drillMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.3 });
  const drills = []; for (let n = 0; n < 5; n++) drills.push(kit.rod(scene, [-27 + n * 0.6, -0.2, 0.6], [-13 + n * 2.0, -4.2 - n * 0.4, 0.6], 0.3, 0, { material: drillMat }));
  const bits = []; for (let n = 0; n < 26; n++) { const b = kit.box(scene, [0.7, 0.7, 0.7], 0x8c7c6c, [0, 0, 0], { center: true }); b.visible = false; bits.push(b); }
  const spoil = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.4, 10).translate(0, 1.2, 0), kit.mat(0x8c7c6c)); spoil.position.set(-36, 0, 6); spoil.castShadow = true; scene.add(spoil);
  const lblSoil = kit.label(scene, 'SOIL OUT', [-26, 6.5, 4], 2.6);

  // 40 cm + 1810
  const lbl40 = kit.label(scene, 'BACK 40 cm', [0, 0, 0], 3);
  const lbl1810 = kit.label(scene, 'SAME AS 1810', [0, 0, 0], 2.4, { color: '#ffe066' });
  const oldTop = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 })); oldTop.visible = false; scene.add(oldTop);

  // earthquake: shock rings + label
  const rings = Array.from({ length: 4 }, () => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.6, 4, 64), kit.mat(0xffd27a, { unique: true, emissive: 0xffb43a, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 })); r.rotation.x = Math.PI / 2; r.position.set(180, 0.3, 60); r.visible = false; scene.add(r); return r; });
  const lblQuake = kit.label(scene, 'MUD = SHOCK ABSORBER', [-4, 74, 0], 11);

  // Gus + finale
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const gusA = -Math.PI / 2 + Math.PI / 30, GUS_R = 7.72;          // between two columns on the north side, floor 5 gallery
  const gusLocal = [Math.sin(gusA) * GUS_R, 0.45, Math.cos(gusA) * GUS_R];
  const welcome = kit.bubble(scene, "You're welcome", [0, 0, 0], 2.0);
  scene.add(camera);
  const title = kit.label(camera, 'LEANING TOWER OF PISA', [0, 6.2, -20], 2.6);
  const sub = kit.label(camera, 'Pisa · 1173–1372', [0, 2.6, -20], 1.5);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6);
  [lbl8, lblMud, lbl3m, lblClay, lblTaller, lblBanana, lbl7, lbl55, lbl1990, lblClosed, aww, lbl600, lblSoil, lbl40, lbl1810, lblQuake, welcome, title, sub, next].forEach(o => (o.visible = false));

  // ---------------- lean + banana as functions of time ----------------
  const DEG = Math.PI / 180;
  const leanDeg = t => 2.4 * prog(t, T0(3) + 0.7, 3.2) + 1.4 * prog(t, T0(8) + 0.5, 2.8) + 1.7 * prog(t, T0(10) + 0.3, 2.4)
    - 0.25 * prog(t, T0(13) + 1.6, 2.4) - 1.0 * prog(t, T0(15) + 0.9, 3.8) - 0.25 * prog(t, T0(16) + 0.2, 1.8)
    + (t >= T0(2) && t < T0(4) ? Math.sin(t * 31) * 0.25 * Math.exp(-(t - T0(2)) * 1.2) : 0)
    + (t >= T0(18) && t < T0(19) ? Math.sin(t * 9) * 0.08 : 0);
  const curv = t => (t < T0(7) ? 0 : 1 + 1.8 * Math.sin(prog(t, T0(8) + 0.2, 3.4) * Math.PI) * (t < T1(8) + 0.3 ? 1 : 0) + 0.5 * prog(t, T0(8) + 0.2, 1.7));
  const cutaway = t => (t >= T0(1) && t < T0(2)) || (t >= T0(3) && t < T0(4)) || (t >= T0(5) + 0.15 && t < T0(7)) || (t >= T0(14) + 0.25 && t < T0(16));
  const appear = [T0(1) + 0.7, T0(1) + 1.5, T0(1) + 2.3, T0(7) + 0.3, T0(7) + 0.95, T0(7) + 1.6, T0(7) + 2.25, T0(9) + 0.25];

  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    focusSun(0, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const cut = cutaway(t);
    lid.visible = !cut; lidTuftMesh.visible = !cut; lidCrowd.forEach(p => (p.visible = !cut));
    lblLayers.forEach((l, n) => { vis(l, t, T0(3) + 0.8, T0(4)); if (l.visible) pop(l, t, T0(3) + 0.8 + n * 0.3); });

    // tower pose
    pivot.rotation.z = -leanDeg(t) * DEG;
    pivot.position.y = -0.9 * prog(t, T0(3) + 0.7, 3.2);
    const cv = curv(t);
    floors.forEach((f, i) => {
      f.g.rotation.z = i >= 3 ? cv * 0.55 * DEG : 0;
      const k = t < appear[i] ? 0 : prog(t, appear[i], i === 7 ? 0.8 : 0.55, i === 7 ? ease.out : ease.back);
      f.g.visible = t >= appear[i];
      if (i === 7) { f.body.position.y = 26 * (1 - k); f.body.scale.set(1, 1, 1); }
      else f.body.scale.set(1, Math.max(0.01, k), 1);
    });
    found.visible = t >= T0(1) + 0.1; found.position.y = 6 * (1 - prog(t, T0(1) + 0.1, 0.5, ease.in));
    // core highlight (banana)
    TM.core.emissive.setHex(0xff7a2a); TM.core.emissiveIntensity = 0.55 * Math.max(0, Math.sin(prog(t, T0(8) + 0.3, D(8)) * Math.PI)) * (t >= T0(8) && t < T1(8) + 0.2 ? 1 : 0);
    // soil squash (S3) south side, compaction (S6), drilling (S15) north side
    const sq = prog(t, T0(3) + 0.7, 3.2), dr = prog(t, T0(15) + 0.9, 3.8);
    strips.forEach(s => setStrip(s, 2.6 * sq * clamp(1 - Math.abs(s.x - 8) / 12) + 0.8 * dr * clamp(1 - Math.abs(s.x + 9) / 8)));
    const hard = prog(t, T0(6) + 0.4, 2.8);
    layerMats[1].color.setHex(0x8c7c6c).lerp(new THREE.Color(0x5f5244), hard);

    // hook: mud, ghost tower, labels
    mud.visible = t < T0(1) + 0.4;
    mudBubbles.forEach((b, n) => { const ph = (t * 0.9 + n * 0.37) % 1; b.visible = mud.visible; b.scale.setScalar(Math.max(0.01, Math.sin(ph * Math.PI) * (0.6 + (n % 3) * 0.3))); });
    ghost.forEach((g, n) => { g.visible = t >= 0.25 + n * 0.3 && t < T0(1) + 0.3; if (g.visible) { const k = prog(t, 0.25 + n * 0.3, 0.35, ease.back); g.scale.set(1, Math.max(0.01, k), 1); } });
    ghostMat.opacity = 0.55 * (1 - prog(t, T0(1) - 0.1, 0.4));
    vis(lbl8, t, 2.6, T0(1)); if (lbl8.visible) pop(lbl8, t, 2.6);
    vis(lblMud, t, 3.6, T0(1)); if (lblMud.visible) pop(lblMud, t, 3.6);
    vis(lbl3m, t, T0(1) + 0.8, T0(2)); if (lbl3m.visible) pop(lbl3m, t, T0(1) + 0.8);

    // crane: mast follows the build height; hoists blocks while building
    const buildH = t < T0(7) ? 24 : t < T0(9) ? 50 : 58;
    crane.visible = t >= T0(1) && t < T0(9) + 0.9;
    const mh = buildH + 6; mast.scale.y = mh; mast.position.y = 0; jib.position.y = mh;
    const working = (t >= T0(1) && t < T0(4)) || (t >= T0(7) && t < T0(10));
    const cyc = working ? (t * 0.5) % 1 : 0.35;
    const hy = lerp(1, buildH + 2, Math.sin(cyc * Math.PI) ** 0.7);
    hoist.position.set(11, hy, 0); rope.position.set(11, mh, 0); rope.scale.y = Math.max(0.05, mh - hy - 0.6); rope.rotation.set(Math.PI, 0, 0);
    wheel.rotation.z = working ? t * 2.2 : 0.4;
    workers.forEach((p, n) => { p.visible = t < T0(10); p.position.x = -26 + ((n * 5 + t * (working ? 2.5 : 0)) % 20); p.position.y = working ? Math.abs(Math.sin(t * 8 + n)) * 0.1 : 0; });

    // S4 war
    soldiers.forEach(s => { s.g.visible = t >= T0(4) - 0.05 && t < T0(5); s.g.position.set(-30 + (t - T0(4)) * 8 + s.col * 2.6 - 18, Math.abs(Math.sin((t + s.col * 0.13) * 9)) * 0.15, 28 + s.row * 2.2); });
    weeds.forEach((w, n) => { const a = T0(4) + 0.8 + n * 0.12; w.visible = t >= a && t < T0(7); if (w.visible) kit.popScale(w, prog(t, a, 0.35, ease.back)); });
    vis(year, t, T0(4) + 0.3, T0(5)); if (year.visible) { pop(year, t, T0(4) + 0.3); year.userData.set(String(Math.round(lerp(1178, 1272, prog(t, T0(4) + 0.5, D(4) - 0.9, ease.inOut))))); year.position.copy(floorW(2, [0, FLOOR_H[2] + 6, 0])); }

    // S6 water out of the clay
    drops.forEach((d, n) => { const on6 = t >= T0(5) + 0.4 && t < T0(7); d.visible = on6; if (!on6) return; const u = ((t - T0(5)) * 0.45 + d.userData.ph) % 1; d.position.x = d.userData.x + Math.sin(u * 9 + n) * 0.3; d.position.y = lerp(d.userData.y0, 1.5, u); d.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI) * 1.1)); });
    vis(lblClay, t, T0(6) + 0.6, T0(7)); if (lblClay.visible) pop(lblClay, t, T0(6) + 0.6);

    // S7-S8 taller side, banana, plumb
    lblTaller.position.copy(floorW(4, [R0 + 13, 3, 0])); vis(lblTaller, t, T0(7) + 2.4, T0(8)); if (lblTaller.visible) pop(lblTaller, t, T0(7) + 2.4);
    lblBanana.position.copy(floorW(5, [-R0 - 16, 3, 0])); vis(lblBanana, t, T0(8) + 0.9, T0(9)); if (lblBanana.visible) pop(lblBanana, t, T0(8) + 0.9);
    plumb.visible = t >= T0(8) + 0.3 && t < T0(9); if (plumb.visible) kit.growRod(plumb, prog(t, T0(8) + 0.3, 0.8, ease.out));
    // S9 bells
    bells.forEach((b, n) => (b.rotation.x = t >= T0(9) + 1 ? Math.sin(t * (4 + n * 0.4) + n) * 0.5 * prog(t, T0(9) + 1, 0.6) : 0));
    const tw = topW();
    lbl7.position.set(tw.x, tw.y + 5.5, tw.z); vis(lbl7, t, T0(9) + 1.3, T0(10)); if (lbl7.visible) pop(lbl7, t, T0(9) + 1.3);

    // S10 1990
    dropLine.visible = t >= T0(10) + 0.5 && t < T0(11);
    if (dropLine.visible) { dropLine.position.set(tw.x, tw.y, tw.z); dropLine.quaternion.setFromAxisAngle(V3(1, 0, 0), Math.PI); dropLine.scale.y = Math.max(0.01, tw.y * prog(t, T0(10) + 0.5, 1.0, ease.out)); }
    lbl1990.position.set(tw.x - 17, tw.y - 2, tw.z); vis(lbl1990, t, T0(10) + 0.3, T0(11)); if (lbl1990.visible) pop(lbl1990, t, T0(10) + 0.3);
    lbl55.position.set(tw.x + 16, tw.y * 0.55, tw.z); { const a55 = at(/^5\.?5|^five/, T0(10)) ?? T0(10) + 1.6; vis(lbl55, t, a55, T0(11)); if (lbl55.visible) pop(lbl55, t, a55); }

    // S11 closed: fence rises, near tourists flee and stay away until the finale
    fence.visible = t >= T0(11) + 0.2 && t < T0(19); fence.scale.y = Math.max(0.01, prog(t, T0(11) + 0.2, 0.5, ease.back));
    const flee = prog(t, T0(11) + 0.3, 2.2, ease.inOut) * (1 - prog(t, T0(19) - 0.2, 0.1));
    near.forEach((p, n) => { const U = p.userData, a = U.a + t * U.sp, r = U.r + 28 * flee * (t < T0(19) ? 1 : 0);
      p.position.set(Math.sin(a) * r, Math.abs(Math.sin(t * (flee > 0 && flee < 1 ? 12 : 6) + n)) * 0.12, Math.cos(a) * r);
      p.visible = !(cut && inPit(p.position.x, p.position.z)) && t < T0(19); });
    vis(lblClosed, t, T0(11) + 0.6, T0(12)); if (lblClosed.visible) pop(lblClosed, t, T0(11) + 0.6);
    fleer.visible = t >= T0(11) && t < T0(12); { const k = prog(t, T0(11), D(11), ease.linear); fleer.position.set(lerp(3, 8, k), Math.abs(Math.sin(t * 13)) * 0.15, lerp(16, 21, k)); fleer.rotation.y = 0.5; }
    aww.position.copy(fleer.position).add(V3(0.3, 2.3, 0)); vis(aww, t, T0(11) + 1.2, T0(12)); if (aww.visible) pop(aww, t, T0(11) + 1.2);
    pathCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -200 + (((x0 + 200) + t * (1.6 + (n % 5) * 0.3) * (n % 2 ? 1 : -1)) % 300 + 300) % 300; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    lidCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -50 + (((x0 + 50) + t * (1.4 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 105 + 105) % 105; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });

    // S12-S13 lead
    leadRing.visible = t >= T0(12) + 0.1; leadRing.scale.y = Math.max(0.01, prog(t, T0(12) + 0.1, 0.4, ease.back));
    ingots.forEach(ig => { const a = T0(13) + 0.3 + ig.userData.k * 0.1; ig.visible = t >= a; ig.position.y = ig.userData.y0 + 14 * (1 - prog(t, a, 0.35, ease.in)); });
    const a600 = at(/^600/, T0(13)) ?? T0(13) + 0.9; vis(lbl600, t, a600, T0(14)); if (lbl600.visible) pop(lbl600, t, a600);

    // S14-S15 drilling
    rig.visible = t >= T0(14) && t < T0(17);
    const grow = prog(t, T0(15) - 0.6, 1.4, ease.out);
    drills.forEach((d, n) => { kit.growRod(d, t >= T0(14) + 0.3 && t < T0(16) ? clamp(grow * 1.3 - n * 0.06) : 0); d.rotation.y = 0; });
    drillMat.emissiveIntensity = 0.3 + 0.5 * Math.abs(Math.sin(t * 10));
    bits.forEach((b, n) => { const dd = drills[n % 5], on15 = t >= T0(15) + 0.6 && t < T0(16) + 0.5; b.visible = on15; if (!on15) return;
      const u = ((t - T0(15)) * 0.7 + n / bits.length) % 1, A = dd.position, L = dd.userData.len, dirv = V3(0, 1, 0).applyQuaternion(dd.quaternion);
      const tip = A.clone().addScaledVector(dirv, L);
      if (u < 0.75) b.position.copy(tip.clone().lerp(A, u / 0.75)).add(V3(0, 0.5, 0.3)); else b.position.copy(A.clone().lerp(V3(-36, 2.2, 6), (u - 0.75) / 0.25)).add(V3(0, Math.sin((u - 0.75) * 4 * Math.PI) * 2, 0));
      b.rotation.set(t * 3 + n, t * 2, 0); });
    spoil.visible = t >= T0(15); spoil.scale.setScalar(Math.max(0.01, 0.3 + 0.9 * prog(t, T0(15) + 0.6, 4.5, ease.linear)));
    vis(lblSoil, t, T0(15) + 1.4, T0(16)); if (lblSoil.visible) pop(lblSoil, t, T0(15) + 1.4);

    // S16 back 40 cm, 1810
    const a40 = at(/^40/, T0(16)) ?? T0(16) + 1.2, a1810 = Math.min(at(/1810/, T0(16)) ?? 1e9, T0(16) + 2.4);
    lbl40.position.set(tw.x - 1, tw.y + 7, tw.z); vis(lbl40, t, a40, T0(17)); if (lbl40.visible) pop(lbl40, t, a40);
    lbl1810.position.set(tw.x + 10, tw.y - 7, tw.z + 1); vis(lbl1810, t, a1810, T0(17)); if (lbl1810.visible) pop(lbl1810, t, a1810);
    oldTop.visible = t >= T0(16) && t < T0(17); if (oldTop.visible) oldTop.position.copy(oldTopPos);

    // S17 Gus on the north gallery
    let gusOn = false;
    const gw = floorW(5, gusLocal);
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true; const k = prog(t, T0(17), 1.3, ease.out);
      gus.position.set(gw.x + lerp(-26, 0, k), gw.y + lerp(14, 0, k), gw.z + lerp(16, 0, k)); gus.rotation.set(0, Math.PI + 0.35, 0);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) { const puff = 1 + 0.12 * Math.max(0, Math.sin((t - T0(17) - 1.4) * 5)); gus.scale.set(1.25, 1.25 * puff, 1.25 * puff); gus.rotation.z = 0.12 * Math.sin(t * 3); }
    } else if (t >= T0(19) + 1.0) {
      gusOn = true; const k = prog(t, T0(19) + 1.0, 1.6, ease.out);
      gus.scale.setScalar(1.25); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0);
      gus.position.set(tw.x + lerp(-30, 0, k), tw.y - 0.3 + lerp(22, 0, k), tw.z + lerp(24, 0, k)); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    welcome.position.set(gw.x - 1.2, gw.y + 2.6, gw.z + 0.6); vis(welcome, t, T0(17) + 1.8, T0(18)); if (welcome.visible) pop(welcome, t, T0(17) + 1.8);

    // S18 earthquake: town + cathedral shake, rings spread, tower barely sways
    const qk = t >= T0(18) + 0.3 && t < T0(19) ? Math.sin(prog(t, T0(18) + 0.3, D(18) - 0.2, ease.linear) * Math.PI) : 0;
    town.position.set(Math.sin(t * 37) * 0.9 * qk, 0, Math.cos(t * 29) * 0.7 * qk);
    catGroup.position.x = -88 + Math.sin(t * 33) * 0.6 * qk; bapGroup.position.z = -62 + Math.sin(t * 31) * 0.6 * qk;
    rings.forEach((r, n) => { const u = ((t - T0(18)) * 0.45 + n / rings.length) % 1; r.visible = qk > 0.02; r.scale.set(10 + u * 230, 10 + u * 230, 1); r.material.opacity = 0.8 * (1 - u); });
    vis(lblQuake, t, T0(18) + 1.6, T0(19)); if (lblQuake.visible) pop(lblQuake, t, T0(18) + 1.6);

    // S19-S20 finale
    posers.forEach((p, n) => { p.visible = t >= T0(19); p.rotation.y = Math.atan2(-p.position.x, -p.position.z); p.userData.arm.rotation.x = -2.3 - Math.sin(t * 2 + n) * 0.12; });
    vis(title, t, T0(19) + 0.6, T0(20) + 0.6); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20) + 0.6); if (sub.visible) pop(sub, t, T0(19) + 1.1);
    next.position.set(tw.x + 0.8, tw.y + 2.4, tw.z + 0.6); vis(next, t, T0(20) + 1.0, 1e9); if (next.visible) pop(next, t, T0(20) + 1.0);
  });
  // position of the top in 1990 (for the "back 40 cm" marker): evaluate the pose at the end of S13
  pivot.rotation.z = -(5.5 - 0.25) * DEG; floors.forEach((f, i) => (f.g.rotation.z = i >= 3 ? 1.5 * 0.55 * DEG : 0));
  scene.updateMatrixWorld(true);
  const oldTopPos = topW();

  // ---------------- framing checks ----------------
  const towerMeshes = []; pivot.traverse(o => o.isMesh && towerMeshes.push(o));
  const gusW = floorW(5, gusLocal);
  for (const off of [[-9, 2.5, 6], [-6, 2, 4]]) if (!kit.isClear(towerMeshes, [gusW.x + off[0], gusW.y + off[1], gusW.z + off[2]], [gusW.x, gusW.y + 0.8, gusW.z], 0.8)) console.error('pisa: Gus shot blocked', off);

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const keys = (u, K) => { // K: [[u, pos, look], ...] piecewise eased
    let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
    const [u0, p0, l0] = K[i], [u1, p1, l1] = K[i + 1], k = ease.smooth(clamp((u - u0) / (u1 - u0)));
    return { pos: p0.map((v, j) => lerp(v, p1[j], k)), look: l0.map((v, j) => lerp(v, l1[j], k)) };
  };
  const add = (a, b) => [a.x + b[0], a.y + b[1], a.z + b[2]];
  dir.add({ t0: 0, from: { pos: [52, 2.2, 46], look: [22, 10, 6] }, to: { pos: [-6, 3.5, 44], look: [-2, 24, 0] }, ease: ease.linear, push: 0, drift: 0.2 })                  // S0 hook
    .add({ t0: T0(1), from: { pos: [26, -20, 34], look: [0, -8, 0] }, to: { pos: [-14, 4, 42], look: [0, 12, 0] }, drift: 0.3 })                                              // S1 section, rise
    .add({ t0: T0(2), from: { pos: [21, 30, 20], look: [0, 22, 0] }, to: { pos: [15, 27, 15], look: [0, 22, 0] }, push: 0.05, drift: 0.3 })                                   // S2 small problem
    .add({ t0: T0(3), from: { pos: [-30, -8, 36], look: [0, -4, 0] }, to: { pos: [24, -2, 40], look: [4, 2, 0] }, drift: 0.25 })                                             // S3 squash
    .add({ t0: T0(4), from: { pos: [-34, 3, 60], look: [-24, 8, 22] }, to: { pos: [2, 4, 58], look: [0, 12, 12] }, push: 0.05, drift: 0.2 })                               // S4 war
    .add({ t0: T0(5), from: { pos: [0, 26, 84], look: [0, 4, 0] }, to: { pos: [-12, -10, 20], look: [-2, -10, 0] }, ease: ease.out, drift: 0.4 })                              // S5-S6 dive into clay
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 46, radius2: 60, height: 14, height2: 32, a0: 1.5, a1: -0.1, lookY: 26 }, push: 0 })                               // S7-S8 floors + banana
    .follow(T0(9), (t, u) => { const tp = topW(); return { pos: add(tp, [lerp(18, 6, u), lerp(-2, 4, u), lerp(6, 17, u)]), look: add(tp, [0, -2.5, 0]) }; })                 // S9 bell chamber
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 64, radius2: 54, height: 30, height2: 16, a0: -0.7, a1: 0.6, lookY: 30 }, push: 0 })                           // S10 1990
    .add({ t0: T0(11), from: { pos: [16, 2.2, 44], look: [0, 5.5, 4] }, to: { pos: [6, 3, 30], look: [0, 6, 2] }, drift: 0.3 })                                              // S11 closed
    .add({ t0: T0(12), from: { pos: [-40, 7, 24], look: [-12, 3, 0] }, to: { pos: [-27, 9, 16], look: [-11, 4, 0] }, drift: 0.35 })                                         // S12-S13 lead
    .follow(T0(14), (t, u) => keys(u, [[0, [-34, 16, 62], [-10, 2, 0]], [0.28, [-12, -6, 26], [-14, -4, 0]], [0.55, [-6, -4, 30], [-10, -3, 0]], [1, [10, 6, 92], [0, 14, 0]]]))  // S14-S15 drilling
    .follow(T0(16), (t, u) => { const tp = topW(); const a = lerp(0.35, -0.55, u), r = lerp(24, 19, u); return { pos: add(tp, [Math.sin(a) * r, lerp(2, -3, u), Math.cos(a) * r]), look: add(tp, [3, -2, 0]) }; })                 // S16 40 cm
    .follow(T0(17), (t, u) => { const g = floorW(5, gusLocal); return { pos: add(g, [lerp(-14, -6, u), lerp(5, 2.2, u), lerp(2, 8, u)]), look: add(g, [0, 1.0, 0]) }; })      // S17 Gus
    .add({ t0: T0(18), orbit: { center: [10, 0, 10], radius: 120, radius2: 96, height: 52, height2: 34, a0: 0.9, a1: -0.15, lookY: 30 }, push: 0 })                          // S18 earthquake
    .follow(T0(19), (t, u) => { const tp = topW(); const k = clamp((t - T0(20)) / (END - T0(20)));                                                                            // S19-S20 hero -> Gus
      if (t < T0(20)) { const v = clamp((t - T0(19)) / D(19)); return { pos: [lerp(0, 50, v), lerp(3, 4, v), lerp(82, 68, v)], look: [lerp(-2, 2, v), 26, 0] }; }
      return { pos: add(tp, [lerp(26, 9, ease.out(k)), lerp(-14, 1, ease.out(k)), lerp(36, 12, ease.out(k))]), look: add(tp, [0, lerp(-6, 0.5, k), 0]) }; });
  // camera shake during the earthquake
  const baseApply = dir.apply.bind(dir);
  dir.apply = t => { const i = baseApply(t); if (t >= T0(18) + 0.3 && t < T0(19)) { const q = Math.sin(prog(t, T0(18) + 0.3, D(18) - 0.2, ease.linear) * Math.PI); camera.position.x += Math.sin(t * 41) * 0.9 * q; camera.position.y += Math.cos(t * 37) * 0.7 * q; } return i; };

  dir.punch([T0(2), T0(5), T0(12), T0(14), at(/^3$|^three/i, T0(1)), at(/1990/), at(/^600/), at(/^40/), at(/1810/), at(/^seven|^7/i, T0(9)), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.6, 3.6, T0(1) + 0.8, T0(4) + 0.3, T0(6) + 0.6, T0(7) + 2.4, T0(8) + 0.9, T0(9) + 1.3, T0(10) + 0.3, T0(11) + 0.6, T0(15) + 1.4, T0(17) + 1.8, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.55, type: 'thud' }, { t: T0(2), type: 'thud' }, { t: T0(9) + 1.05, type: 'ding' }, { t: T0(11) + 0.5, type: 'thud' }, { t: (at(/^600/) ?? T0(13) + 1) + 0.3, type: 'thud' }, { t: T0(16) + 1.5, type: 'ding' }, { t: T0(18) + 0.3, type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
