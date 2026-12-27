// Petra, Al-Khazneh (the Treasury) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: cliff front line z = 3 facing +z; facade recess x -14.5..14.5, z -6..3; plaza ellipse centre (0, 14), radii 24 x 17.
// The Siq winds from the plaza (z ~ 28) to Wadi Musa (z > 332) along x = sx(z); plateau ~80 m.
import { buildTerrain, buildFacade, camel, cart, instBoxes, sx, sw, pathPt, pathDir, pathSide, heightAt, SIQ_Z1 } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world ----------------
  kit.plane(scene, [3000, 3000], 0xd9b48c, [0, -0.15, 0]);
  const terrain = buildTerrain(scene);
  const F = buildFacade(scene);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xcb8a70, roughness: 0.95, flatShading: true });
  const cA = new THREE.Color(0xb0604c), cB = new THREE.Color(0xeab585), cC = new THREE.Color(0x8c4c46);
  const bandMat = y => { const sb = Math.sin(y * 0.45 + 0.1), c = cA.clone().lerp(cB, 0.5 + 0.5 * sb).lerp(cC, Math.max(0, Math.sin(y * 2.3 + 0.7)) * 0.4); return c; };
  const bandM = (y, j) => new THREE.MeshStandardMaterial({ color: bandMat(y).multiplyScalar(0.88 + 0.24 * (0.5 + 0.5 * Math.sin(j * 12.9898 + y * 78.233))), roughness: 0.95, flatShading: true });
  // lintel rock above the recess and the uncarved rock filling it (1 m strata; the cover shrinks from the top down)
  const lintel = new THREE.Group(); scene.add(lintel);
  for (let y = 50; y < 84; y += 1.5) kit.box(lintel, [32 + Math.sin(y * 3.1) * 0.6, 1.5, 12.3], 0, [0, y, -2.65 + Math.sin(y * 1.7) * 0.25], { material: bandM(y, 1) });
  // striated rock behind the upper storey (the recess wall)
  for (let y = 19.5; y < 50; y += 1.25) for (let i = 0; i < 3; i++) kit.box(scene, [9.7, 1.25, 0.3], 0, [-9.7 + i * 9.7, y, -3.55 + Math.sin(y * 3.3 + i) * 0.08], { material: bandM(y * 1.7, i + 9) });
  const coverSlabs = [];
  for (let y = 0; y < 44; y += 1) for (let i = 0; i < 4; i++) { const m = kit.box(scene, [7.3, 1, 9.6], 0, [-10.95 + i * 7.3, y, -1.5 + Math.sin(y * 2.9 + i * 1.7) * 0.35], { material: bandM(y, i + 2) }); m.userData.y0 = y; coverSlabs.push(m); }
  const notch = kit.box(scene, [2.2, 1.6, 0.3], 0x5a3328, [-6.3, 5.2, 3.75]); notch.visible = false;

  // ---------------- people, camels, carts in the plaza ----------------
  const camels = [];
  for (let n = 0; n < 4; n++) camels.push({ g: camel(scene, [0xc99a62, 0xb98a55, 0xd4a872, 0xa97b4b][n], n % 2 === 0), a0: n * 1.55, r: [13, 15, 12, 16][n], rz: [7, 8, 6.5, 9][n], w: n % 2 ? 0.16 : -0.14 });
  const walkers = [];
  const rW = rng(9);
  for (let n = 0; n < 30; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), a0: rW() * 6.28, r: 6 + rW() * 12, rz: 4 + rW() * 7, w: (rW() < 0.5 ? -1 : 1) * (0.1 + rW() * 0.08) });
  const parked = cart(scene); parked.group.position.set(-17, 0, 23); parked.group.rotation.y = 0.6;
  const loopPos = (o, t) => { const a = o.a0 + o.w * t; return [Math.cos(a) * o.r, 15 + Math.sin(a) * o.rz, a]; };

  // ---------------- S0 height bar ----------------
  const barMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.3 });
  const bar = kit.rod(scene, [17.5, 0, 5], [17.5, 40, 5], 0.35, 0, { material: barMat });
  const barCap = kit.box(scene, [3, 0.4, 0.4], 0, [17.5, 40, 5], { material: barMat });
  const lbl40 = kit.label(scene, '40 m', [17.5, 43, 5], 5.0);

  // ---------------- S1-S4 naive block temple ----------------
  const blockMat = kit.mat(0xe2a588, { unique: true });
  const blocks = [];
  const tz0 = 7, tz1 = 21;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) blocks.push({ s: [1.95, 1.2, 1.95], p: [-10 + i * 2, 0.6, tz0 + j * 2] });
  for (const x of [-10, -6, -2, 2, 6, 10]) for (let k = 0; k < 7; k++) blocks.push({ s: [1.5, 1.35, 1.5], p: [x, 1.2 + 0.68 + k * 1.37, tz1 - 1] });
  for (let i = 0; i < 12; i++) blocks.push({ s: [1.95, 1.4, 3.6], p: [-11 + i * 2, 1.2 + 9.6 + 0.7, tz1 - 1.6] });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 11 - r * 3; i++) blocks.push({ s: [1.95, 1.2, 3.4], p: [-10 + r * 3 + i * 2, 13.6 + r * 1.2, tz1 - 1.6] });
  const temple = new THREE.Group(); scene.add(temple);
  blocks.forEach((b, n) => { b.m = kit.box(temple, b.s, 0, [0, 0, 0], { material: blockMat, center: true }); b.m.visible = false; b.r = rng(n + 3)(); });
  const NB = blocks.length;

  // ---------------- S3 cart jammed in the Siq ----------------
  const ZJ = 140, jam = cart(scene), jp = pathPt(ZJ), jd = pathDir(ZJ);
  jam.group.position.copy(jp); jam.group.rotation.y = Math.atan2(jd.x, jd.z);
  const jamCrew = [];
  for (let n = 0; n < 4; n++) { const zz = ZJ + (n < 2 ? 3.2 : 4.6); const p = pathPt(zz).add(pathSide(zz).multiplyScalar((n % 2 ? 0.7 : -0.7))); jamCrew.push(kit.person(scene, [p.x, 0, p.z])); }
  const sideJ = pathSide(ZJ - 2.3), wJ = sw(ZJ - 2.3);
  const jpF = pathPt(ZJ - 2.3, 3.6);
  const dimMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dim = kit.rod(scene, jpF.clone().addScaledVector(sideJ, wJ / 2 + 0.3).toArray(), jpF.clone().addScaledVector(sideJ, -wJ / 2 - 0.3).toArray(), 0.1, 0, { material: dimMat });
  const lbl3 = kit.label(scene, '3 m', pathPt(ZJ - 2.3, 4.6).toArray(), 0.9);
  const stuck = kit.bubble(scene, 'Stuck!', [0, 0, 0], 1.4);
  [jam.group, dim, lbl3, stuck, ...jamCrew].forEach(o => (o.visible = false));

  // ---------------- S5 chalk outline ----------------
  const chalkMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const chalk = F.lines.map(([x0, y0, x1, y1]) => kit.rod(scene, [x0, y0, 4.0], [x1, y1, 4.0], 0.12, 0, { material: chalkMat }));
  chalk.sort((a, b) => b.position.y - a.position.y);

  // ---------------- S6 chunk ----------------
  const chunk = kit.box(scene, [2.2, 1.6, 1.0], 0, [-6.3, 5.2, 3.6], { material: rockMat }); chunk.visible = false;
  const chiseler = kit.person(scene, [-4.6, 0, 5.2]); chiseler.visible = false;
  const lblUndo = kit.label(scene, 'NO UNDO', [-6.3, 10.5, 5], 2.2, { color: '#ff4a2e', stroke: '#ffffff' }); lblUndo.visible = false;

  // ---------------- S7-S10 carvers ----------------
  const carvers = [];
  for (let n = 0; n < 7; n++) carvers.push({ p: kit.person(scene, [0, 0, 0]), x: -11 + n * 3.6 + (n % 2) * 0.6, z: [1.8, -0.5, 1.2, -1.5, 2.0, 0.2, 1.4][n] });
  const dustMat = kit.mat(0xf2d4b8, { unique: true });
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), dustMat, 60); dust.castShadow = false; scene.add(dust);
  const rD = rng(31), dustP = Array.from({ length: 60 }, () => ({ x: -13 + rD() * 26, ph: rD(), vz: 0.5 + rD() * 1.5 }));
  const arrow = new THREE.Group(); scene.add(arrow);
  kit.rod(arrow, [0, 1.2, 0], [0, 5, 0], 0.35, 0, { material: barMat });
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.0, 10), barMat); head.rotation.x = Math.PI; head.position.y = 0.6; arrow.add(head);
  const lblTop = kit.label(scene, 'TOP DOWN', [-6, 47.5, 5], 2.4);
  const lblFloor = kit.label(scene, 'ROCK = FLOOR', [0, 0, 5], 2.2);
  [arrow, lblTop, lblFloor].forEach(o => (o.visible = false));

  // ---------------- S11 storm ----------------
  const clouds = new THREE.Group(); scene.add(clouds);
  const cloudMat = kit.mat(0x9aa0ab, { unique: true });
  const rC = rng(12);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(9 + rC() * 8, 0), cloudMat); m.position.set(-50 + rC() * 100, 92 + rC() * 12, 10 + rC() * 90); m.scale.y = 0.55; clouds.add(m); }
  clouds.visible = false;
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xc7d6e6, transparent: true, opacity: 0.75 });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), rainMat, 700); rain.castShadow = false; scene.add(rain); rain.visible = false;
  const rR = rng(44), rainP = Array.from({ length: 700 }, () => [-26 + rR() * 52, rR(), 4 + rR() * 50]);
  const lbl6 = kit.label(scene, '6 IN A YEAR', [4, 26, 28], 3.2); lbl6.visible = false;

  // ---------------- S12 flood down the Siq ----------------
  const floodMat = kit.mat(0x9c6a40, { unique: true, roughness: 0.4 });
  const foamMat = kit.mat(0xfaf3e8, { unique: true });
  const flood = [];
  for (let z = 27; z <= SIQ_Z1 + 6; z += 2) {
    const p = pathPt(z), d = pathDir(z), m = kit.box(scene, [sw(z) + 1.6, 1.3, 2.3], 0, [p.x, -0.2, p.z], { material: floodMat });
    m.rotation.y = Math.atan2(d.x, d.z); m.castShadow = false; m.visible = false; flood.push({ m, z });
  }
  const foam = kit.box(scene, [8, 1.6, 2.2], 0, [0, 0.6, 0], { material: foamMat, center: true }); foam.visible = false;

  // ---------------- S13 dam + tunnel at the Siq mouth ----------------
  const ZM = SIQ_Z1 + 2.5, mouth = pathPt(ZM);
  const damMat = kit.mat(0xd8a080, { unique: true });
  const dam = kit.box(scene, [sw(ZM) + 22, 1, 4], 0, [mouth.x, 0, ZM], { material: damMat }); dam.visible = false;
  const PX = mouth.x + 30, PZ = 332.3;
  const portal = new THREE.Group(); scene.add(portal); portal.position.set(PX, 0, PZ);
  kit.box(portal, [7, 8, 0.6], 0x2a1a16, [0, 0, 0]);
  kit.box(portal, [9.2, 1.2, 1.2], 0xd9a27f, [0, 8, 0.2]); kit.box(portal, [1.1, 8, 1.2], 0xd9a27f, [-4.05, 0, 0.2]); kit.box(portal, [1.1, 8, 1.2], 0xd9a27f, [4.05, 0, 0.2]);
  const valleyFlood = kit.box(scene, [136, 1, 230], 0, [0, -0.4, 448], { material: floodMat }); valleyFlood.visible = false; valleyFlood.castShadow = false;
  const streakMat = kit.mat(0xb98a5e, { unique: true });
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.25, 3.0), streakMat, 260); streaks.castShadow = false; scene.add(streaks); streaks.visible = false;
  const rS = rng(77), streakP = Array.from({ length: 260 }, () => ({ x0: -55 + rS() * 110, ph: rS(), off: (rS() - 0.5) * 5 }));
  const lbl88 = kit.label(scene, '88 m TUNNEL', [PX, 14, PZ + 3], 5.5); lbl88.visible = false;

  // ---------------- S14-S16 channels + pipes along the Siq walls ----------------
  const gutL = [], watL = [], pipeL = [];
  const segs = [];
  for (let z = 30; z <= SIQ_Z1; z += 2) {
    const p = pathPt(z), d = pathDir(z), s = pathSide(z), w = sw(z), r = Math.atan2(d.x, d.z);
    const g = p.clone().addScaledVector(s, w / 2 - 0.3), q = p.clone().addScaledVector(s, -(w / 2 - 0.3));
    gutL.push({ p: [g.x, 0.3, g.z], s: [0.75, 0.6, 2.05], r }); watL.push({ p: [g.x, 0.62, g.z], s: [0.42, 0.06, 2.05], r });
    pipeL.push({ p: [q.x, 0.38, q.z], s: [0.5, 0.5, 1.9], r });
    segs.push({ z, g, q });
  }
  const gutMat = kit.mat(0xb47a62, { unique: true });
  const watMat = kit.mat(0x5fb0d8, { unique: true, roughness: 0.3, emissive: 0x2a6f9a, emissiveIntensity: 0.35 });
  const pipeMat = kit.mat(0xb5603a, { unique: true });
  const gut = instBoxes(scene, gutMat, gutL), wat = instBoxes(scene, watMat, watL, false), pipes = instBoxes(scene, pipeMat, pipeL);
  [gut, wat, pipes].forEach(o => (o.visible = false));
  const gutterAt = z => { const p = pathPt(z), s = pathSide(z); return p.addScaledVector(s, sw(z) / 2 - 0.3); };
  const blobMat = kit.mat(0xdff3ff, { unique: true, emissive: 0x9fd8ff, emissiveIntensity: 0.4 });
  const NBL = 150, blobs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.1, 0.8), blobMat, NBL); blobs.castShadow = false; scene.add(blobs); blobs.visible = false;
  const lbl20k = kit.label(scene, '20,000', pathPt(158, 8.5).toArray(), 3.2); lbl20k.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const wheee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 1.3); wheee.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [1.0, 42.9, -1.6], 1.3); nextB.visible = false;

  // ---------------- S17 visitors in the Siq ----------------
  const visitors = [];
  for (let n = 0; n < 22; n++) visitors.push({ p: kit.person(scene, [0, 0, 0]), z0: 36 + n * 3.4, off: (n % 3 - 1) * 0.75, v: 1.1 + (n % 4) * 0.15 });
  visitors.forEach(v => (v.p.visible = false));

  // ---------------- titles ----------------
  const lblSolid = kit.label(scene, 'SOLID ROCK', [0, 35.2, 2.5], 1.3); lblSolid.visible = false;
  const title = kit.label(scene, 'THE TREASURY', [0, 32.5, 6], 5); title.visible = false;
  const sub = kit.label(scene, 'Petra · Jordan', [0, 25.5, 6], 2.6); sub.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  let goldK = 0;
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 20 * goldK, 200 - 50 * goldK, z + 140 + 80 * goldK); };
  const dm = new THREE.Object3D();
  const yc = t => {
    if (t < T0(8)) return 44;
    if (t < T0(9)) return lerp(44, 34, prog(t, T0(8), D(8)));
    if (t < T0(10)) return lerp(34, 30, prog(t, T0(9) + D(9) * 0.45, 0.6, ease.out));
    return lerp(30, 0, prog(t, T0(10), D(10) - 0.3, ease.inOut));
  };
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;

  // ---------------- timeline ----------------
  on(t => {
    const valley = t >= T0(13) && t < T0(14);
    goldK = prog(t, T0(19) - 0.3, 1.6);
    focusSun(0, valley ? 380 : (t >= T0(12) && t < T0(17)) || (t >= T0(3) && t < T0(4)) ? 150 : 40);
    setGolden(goldK); focusSun(0, t >= T0(19) ? 40 : sun.target.position.z);
    terrain.castShadow = t < T0(19) - 0.3;
    const storm = t >= T0(11) - 0.2 && t < T0(13) ? 1 : 0;
    sun.intensity = 2.6 * (1 - 0.5 * storm);

    // plaza life (hidden while the naive temple stands)
    const plazaOn = t < T0(1) || t >= T0(6);
    camels.forEach(c => { const [x, z, a] = loopPos(c, t); c.g.visible = plazaOn; c.g.position.set(x, 0, z); c.g.rotation.y = Math.atan2(-(c.rz * Math.cos(a) * c.w), -c.r * Math.sin(a) * c.w); c.g.userData.walk(t); });
    walkers.forEach((w, n) => { const [x, z] = loopPos(w, t); w.p.visible = plazaOn; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, z); });

    // S0 height bar
    const bk = prog(t, 0.6, 1.8, ease.out);
    kit.growRod(bar, t < T0(1) ? bk : 0); barCap.visible = t < T0(1) && bk > 0.98;
    vis(lbl40, t, 2.2, T0(1)); if (lbl40.visible) pop(lbl40, t, 2.2);

    // S1-S4 naive temple
    temple.visible = t >= T0(1) && t < T0(5);
    blocks.forEach((b, n) => {
      const ta = T0(1) + 0.15 + (n / NB) * (D(1) - 0.6);
      const k = prog(t, ta, 0.35, ease.in);
      const fly = prog(t, T0(4) + 0.1 + b.r * 0.35, 0.7, ease.in);
      b.m.visible = t >= ta && fly < 0.99;
      b.m.position.set(b.p[0] + fly * (b.p[0] * 0.8), b.p[1] + (1 - k) * 14 + fly * (30 + b.r * 20), b.p[2] + fly * 18 * b.r);
      b.m.rotation.set(fly * 3 * b.r, fly * 2, 0);
      const s = 1 - fly * 0.7; b.m.scale.setScalar(Math.max(0.01, s));
    });
    temple.rotation.z = t >= T0(2) && t < T0(3) ? Math.sin((t - T0(2)) * 18) * 0.012 : 0;

    // S3 jam
    const jamOn = t >= T0(3) && t < T0(4);
    jam.group.visible = jamOn; jamCrew.forEach((p, n) => { p.visible = jamOn; p.rotation.z = Math.sin(t * 7 + n) * 0.12; });
    if (jamOn) { const k = Math.sin((t - T0(3)) * 9); jam.group.position.copy(jp).addScaledVector(jd, -0.25 * Math.abs(k)); jam.group.rotation.z = 0.02 * k; }
    kit.growRod(dim, jamOn ? prog(t, T0(3) + 1.0, 0.5) : 0);
    vis(lbl3, t, at(/^three/i) ?? T0(3) + 2.4, T0(4)); if (lbl3.visible) pop(lbl3, t, at(/^three/i) ?? T0(3) + 2.4);
    stuck.position.copy(pathPt(ZJ + 0.5, 6.0)); vis(stuck, t, T0(3) + 0.6, T0(4)); if (stuck.visible) pop(stuck, t, T0(3) + 0.6);

    // carving: cover shrinks top-down
    const y = yc(t);
    coverSlabs.forEach(m => { const h = clamp(y - m.userData.y0, 0, 1); m.visible = h > 0.02; m.scale.y = Math.max(0.01, h); m.position.y = m.userData.y0 + h / 2; });
    chalk.forEach((c, n) => kit.growRod(c, t >= T0(5) && t < T0(7) ? clamp(prog(t, T0(5) + 0.2, D(5) - 0.4, ease.linear) * chalk.length - n) : 0));
    // S6 chunk
    const ck = prog(t, T0(6) + 0.9, 0.9, ease.in);
    chunk.visible = t >= T0(6) + 0.9 && t < T0(7); notch.visible = chunk.visible;
    chunk.position.set(-6.3 + ck * 1.5, 5.2 - ck * 4.6, 3.6 + ck * 3.5); chunk.rotation.set(ck * 2.2, 0, ck * 1.4);
    chiseler.visible = t >= T0(5) && t < T0(7); chiseler.rotation.z = Math.sin(t * 14) * 0.12;
    vis(lblUndo, t, T0(6) + 1.6, T0(7)); if (lblUndo.visible) pop(lblUndo, t, T0(6) + 1.6);
    // carvers + dust
    const carving = t >= T0(7) && t < T1(10);
    carvers.forEach((c, n) => { c.p.visible = carving; c.p.position.set(c.x, y + Math.abs(Math.sin(t * 9 + n * 1.3)) * 0.15, c.z); c.p.rotation.z = Math.sin(t * 9 + n) * 0.15; });
    dust.visible = t >= T0(8) && t < T1(10);
    if (dust.visible) { dustP.forEach((d, n) => { const u = (t * 1.1 + d.ph) % 1; dm.position.set(d.x, y - u * u * 14, 3.6 + u * d.vz); dm.rotation.set(u * 5, u * 3, 0); dm.scale.setScalar(1 - u * 0.6); dm.updateMatrix(); dust.setMatrixAt(n, dm.matrix); }); dust.instanceMatrix.needsUpdate = true; }
    arrow.visible = t >= T0(8) && t < T0(9); arrow.position.set(8.5, lerp(48, 36, prog(t, T0(8), D(8), ease.linear)), 6);
    vis(lblTop, t, T0(8) + 0.3, T0(9)); if (lblTop.visible) pop(lblTop, t, T0(8) + 0.3);
    lblFloor.position.set(-3, y + 3.6, 4.5); vis(lblFloor, t, T0(9) + 0.7, T0(10)); if (lblFloor.visible) pop(lblFloor, t, T0(9) + 0.7);

    // S11 storm + rain
    clouds.visible = t >= T0(11) - 0.2 && t < T0(13);
    clouds.position.x = (t - T0(11)) * 3;
    rain.visible = t >= T0(11) + 0.3 && t < T0(12);
    if (rain.visible) { rainP.forEach((r, n) => { const u = (r[1] + t * 1.6) % 1; dm.position.set(r[0], 70 * (1 - u), r[2]); dm.rotation.set(0, 0, 0.12); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(n, dm.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    const a6 = at(/^six/i) ?? T0(11) + 1.2;
    vis(lbl6, t, a6, T0(12)); if (lbl6.visible) pop(lbl6, t, a6);

    // S12 flood
    const front = lerp(130, 56, prog(t, T0(12) + 0.1, D(12) - 0.2, ease.linear));
    const floodOn = t >= T0(12) && t < T0(13);
    flood.forEach(f => { f.m.visible = floodOn && f.z > front; if (f.m.visible) { const wave = Math.max(0, 1 - (f.z - front) / 14); f.m.position.y = -0.1 + 0.25 * Math.sin(t * 6 + f.z * 0.4); f.m.scale.y = 1 + 2.2 * wave; f.m.position.y += 0.65 * 2.2 * wave; } });
    foam.visible = floodOn; if (floodOn) { const p = pathPt(front), d = pathDir(front); foam.position.set(p.x, 2.6 + 0.4 * Math.sin(t * 12), p.z); foam.rotation.y = Math.atan2(d.x, d.z); foam.scale.x = (sw(front) + 1.4) / 8; }

    // S13 dam + tunnel
    const dk = prog(t, T0(13) + 0.3, 1.3, ease.out);
    dam.visible = t >= T0(13); dam.scale.y = Math.max(0.01, dk * 10); dam.position.y = dk * 5;
    valleyFlood.visible = valley; valleyFlood.position.y = 0.05 + 0.12 * Math.sin(t * 3);
    streaks.visible = valley;
    if (valley) {
      const div = prog(t, T0(13) + 0.6, 1.2);
      streakP.forEach((s, n) => {
        const u = (s.ph + (t - T0(13)) * 0.35) % 1, tx = lerp(mouth.x, PX, div), tzz = lerp(ZM + 2, PZ + 1.5, div);
        const x = lerp(s.x0, tx + s.off * (1 - u), u), z = lerp(548, tzz, u);
        dm.position.set(x, 0.35, z); dm.rotation.set(0, Math.atan2(tx - s.x0, tzz - 548), 0); dm.scale.setScalar(1); dm.updateMatrix(); streaks.setMatrixAt(n, dm.matrix);
      });
      streaks.instanceMatrix.needsUpdate = true;
    }
    const a88 = at(/^88/) ?? T0(13) + 2.2;
    vis(lbl88, t, a88, T0(14)); if (lbl88.visible) pop(lbl88, t, a88);

    // S14+ channels and pipes
    const chOn = t >= T0(14);
    gut.visible = wat.visible = pipes.visible = chOn;
    blobs.visible = t >= T0(15) - 0.3;
    if (blobs.visible) { for (let n = 0; n < NBL; n++) { const zz = SIQ_Z1 - ((n / NBL * 300 + t * 6) % 300); const p = gutterAt(zz), d = pathDir(zz); dm.position.set(p.x, 0.68, p.z); dm.rotation.set(0, Math.atan2(d.x, d.z), 0); dm.scale.setScalar(1); dm.updateMatrix(); blobs.setMatrixAt(n, dm.matrix); } blobs.instanceMatrix.needsUpdate = true; }
    const a20 = at(/^20/) ?? T0(15) + 3.5;
    vis(lbl20k, t, a20, T0(16)); if (lbl20k.visible) pop(lbl20k, t, a20);

    // Gus: sip + swept away (S16), on the urn (S20)
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true;
      const land = prog(t, T0(16), 1.0, ease.out), sweep = prog(t, T0(16) + 1.7, D(16) - 1.7, ease.in);
      const zg = lerp(118, 84, sweep), p = gutterAt(zg);
      gus.position.set(p.x, 0.66 + (1 - land) * 7, p.z + (1 - land) * 6);
      gus.rotation.set(t > T0(16) + 1.0 && sweep < 0.02 ? 0.35 * Math.max(0, Math.sin((t - T0(16) - 1.0) * 9)) : 0, -Math.PI / 2 + sweep * 9, 0);
      gus.userData.flap(t, land < 0.98 || sweep > 0.05);
    } else if (t >= T0(20)) {
      gusOn = true; gus.scale.setScalar(1.5); const k = prog(t, T0(20), 1.3, ease.out), u = F.urn;
      gus.position.set(u.x + lerp(-14, 0, k), 39.9 + lerp(8, 0, k), u.z + lerp(10, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    wheee.position.copy(gus.position).add(V(0.4, 1.7, 0)); vis(wheee, t, T0(16) + 2.0, T0(17)); if (wheee.visible) pop(wheee, t, T0(16) + 2.0);
    vis(nextB, t, T0(20) + 1.2, 1e9); if (nextB.visible) pop(nextB, t, T0(20) + 1.2);

    // S17 visitors in the Siq
    visitors.forEach((v, n) => { const zz = 36 + ((v.z0 - 36 - v.v * (t - T0(17))) % 76 + 76) % 76; const p = pathPt(zz).addScaledVector(pathSide(zz), v.off); v.p.visible = t >= T0(17) && t < T0(19); v.p.position.set(p.x, Math.abs(Math.sin(t * 8 + n)) * 0.08, p.z); });

    // S18-S19 labels
    const aS = at(/^solid/i) ?? T0(18) + 2.6; vis(lblSolid, t, aS, Math.min(T0(19), aS + 2.1)); if (lblSolid.visible) pop(lblSolid, t, aS);
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const follow = [];   // shots whose camera is computed per frame
  const fshot = (t0, fn, extra = {}) => { const s = { t0, from: fn(t0), to: fn(t0), push: 0, drift: 0, ...extra }; s.fn = fn; follow.push(s); return s; };
  const u = F.urn;
  dir.add({ t0: 0, from: { pos: [-16, 1.6, 20], look: [-6, 2, 12] }, to: { pos: [-4, 14, 28], look: [6, 24, 3] }, ease: ease.linear, push: 0, drift: 0.3 })           // S0 plaza -> up the cliff
    .add({ t0: T0(1), from: { pos: [2, 28, 46], look: [0, 5, 13] }, to: { pos: [-1.5, 8, 33], look: [0, 7, 12] }, push: 0.05, drift: 0.35 })                              // S1-S2 block temple
    .add({ t0: T0(2), from: { pos: [12, 3, 26], look: [3, 6, 20] }, to: { pos: [-6, 5, 27], look: [-3, 6, 20] }, ease: ease.linear, push: 0, drift: 0.1 })               // S2 wobble
    .add(fshot(T0(3), t => { const k = ease.cruise(clamp((t - T0(3)) / D(3))), zc = lerp(ZJ - 36, ZJ - 6.5, k); return { pos: pathPt(zc, lerp(7, 5.4, k)).toArray(), look: pathPt(Math.min(zc + 12, ZJ), 2.2).toArray() }; }))  // S3 jammed cart
    .add({ t0: T0(4), from: { pos: [-1, 8, 30], look: [0, 12, 3] }, to: { pos: [2, 27, 46], look: [0, 21, 3] }, push: 0, drift: 0.2 })                                   // S4-S5 outline
    .add({ t0: T0(6), from: { pos: [6, 8, 19], look: [-6.3, 5, 3] }, to: { pos: [-2, 4.5, 11], look: [-6.3, 4.5, 3] }, push: 0.04, drift: 0.35 })                        // S6 chunk
    .add({ t0: T0(7), from: { pos: [15, 18, 27], look: [0, 32, 0] }, to: { pos: [8, 53, 19], look: [0, 42, 0] }, drift: 0.35 })                                          // S7-S8 top
    .add({ t0: T0(9), from: { pos: [12, 44, 14], look: [0, 34, 0] }, to: { pos: [7, 3, 22], look: [0, 8, 0] }, push: 0.05, drift: 0.5 })                                  // S9-S10 ledge, reveal down
    .add({ t0: T0(11), from: { pos: [-12, 2, 8], look: [3, 30, 40] }, to: { pos: [-2, 9, 16], look: [6, 45, 45] }, drift: 0.35 })                                         // S11 storm
    .add(fshot(T0(12), t => { const zc = lerp(92, 50, clamp((t - T0(12)) / D(12))); return { pos: pathPt(zc, 3.2).toArray(), look: pathPt(zc + 24, 1.5).toArray() }; }))  // S12 flood
    .add({ t0: T0(13), from: { pos: [-25, 34, 440], look: [mouth.x + 10, 4, 336] }, to: { pos: [24, 9, 356], look: [PX - 4, 5, 334] }, push: 0, drift: 0.2 })          // S13 dam + tunnel
    .add(fshot(T0(14), t => { const zc = lerp(285, 165, clamp((t - T0(14)) / (T1(15) - T0(14)))); return { pos: pathPt(zc, 3.0).addScaledVector(pathSide(zc), -0.6).toArray(), look: pathPt(zc - 18, 0.8).addScaledVector(pathSide(zc - 18), 0.8).toArray() }; }))  // S14-S15 channels
    .add(fshot(T0(16), t => { const g = gus.position.y > 0 && gus.visible ? gus.position : gutterAt(118); const zg = g.z; return { pos: pathPt(zg - 6, 2.3).addScaledVector(pathSide(zg - 6), -0.6).toArray(), look: [g.x, g.y + 0.6, g.z] }; }))  // S16 Gus
    .add(fshot(T0(17), t => { const k = clamp((t - T0(17)) / D(17)), zc = lerp(112, 31, ease.cruise(k)); const ahead = pathPt(Math.max(20, zc - 14), 4.5); const fac = V(0, 20, -2); const b = clamp((62 - zc) / 30); return { pos: pathPt(zc, 3.4).toArray(), look: ahead.lerp(fac, b * b * (3 - 2 * b)).toArray() }; }))  // S17 walk to the reveal
    .add({ t0: T0(18), from: { pos: [7, 16, 11], look: [0, 25, -2.5] }, to: { pos: [-4.5, 41.5, 6.5], look: [0, 38.4, -2.5] }, push: 0, drift: 0.45 })                      // S18 rise past the tholos to the urn
    .add({ t0: T0(19), from: { pos: [-1.5, 7, 32], look: [0, 20, 0] }, to: { pos: [2.5, 19, 45], look: [0, 25, 0] }, ease: ease.inOut, push: 0.1, drift: 0.2 })          // S19 hero
    .add({ t0: T0(20), from: { pos: [10, 44.5, 10], look: [0, 40.3, u.z] }, to: { pos: [-7.5, 40.5, 6], look: [0, 40.6, u.z] }, ease: ease.linear, push: 0, drift: 0.5 });      // S20 Gus on the urn
  on(t => { for (const s of follow) if (t >= s.t0 - 1e-6) { const r = s.fn(t); s.from = r; s.to = r; } });

  dir.punch([T0(2), T0(4), T0(7), T0(14), at(/^40/), at(/^three/i), at(/^six/i), at(/^88/), at(/^20/), T0(16) + 2.0, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.2, T0(3) + 0.6, at(/^three/i), T0(6) + 1.6, T0(8) + 0.3, T0(9) + 0.7, at(/^six/i), at(/^88/), at(/^20/), T0(16) + 2.0, T0(18) + 1.6, T0(19) + 0.5, T0(20) + 1.2].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 8; i++) sfx.push({ t: T0(1) + 0.5 + i * 0.45, type: 'thud' });
  sfx.push({ t: T0(4), type: 'ding' }, { t: T0(6) + 1.75, type: 'thud' }, { t: T0(13) + 1.4, type: 'thud' }, { t: T0(14), type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: line of sight from each shot's endpoints to its look target
  scene.updateMatrixWorld(true);
  const occ = [terrain]; lintel.traverse(x => x.isMesh && occ.push(x));
  F.group.traverse(x => x.isMesh && occ.push(x));
  dir.shots.forEach((s, i) => {
    if (s.orbit) return;
    if (s.fn) { for (let k = 0; k <= 8; k++) { const tEnd = dir.shots[i + 1] ? dir.shots[i + 1].t0 : timing.duration; const t = s.t0 + (k / 8) * (tEnd - s.t0) * 0.999; const r = s.fn(t); if (!kit.isClear(occ, r.pos, r.look, 6.0)) console.error(`follow shot ${i} blocked at t=${t.toFixed(1)}`); } return; }
    for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 6.0)) console.error(`shot ${i} blocked: ${e.pos}`);
  });
  console.error(`petra: ${NB} temple blocks, ${chalk.length} chalk lines, mouth x=${mouth.x.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
