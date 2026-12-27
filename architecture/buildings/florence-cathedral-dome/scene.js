// Florence Cathedral dome (Brunelleschi's Dome) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { SP, R, R2, NR, C8, YI, YO, prof, inner, outer, solid, corner, sideAng, buildShell, instBoxes, segBox, octPrism, octCone, florenceBlocks, ox, cart, withFollow, liveLabel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });

  // ---------------- world: Florence ----------------
  kit.plane(scene, [3000, 3000], 0xd8c6a2, [0, -0.05, 0]);
  const PZ = { x0: -190, x1: 80, z0: -80, z1: 80 };                       // Piazza del Duomo (stylised)
  kit.plane(scene, [PZ.x1 - PZ.x0, PZ.z1 - PZ.z0], 0xe9e1d0, [(PZ.x0 + PZ.x1) / 2, 0.02, 0]);
  kit.water(scene, [3000, 80], [0, -0.3, 370]);                            // the Arno
  const inPiazza = (x, z, m = 0) => x > PZ.x0 - m && x < PZ.x1 + m && z > PZ.z0 - m && z < PZ.z1 + m;
  florenceBlocks(scene, kit, rng, { x0: -520, z0: -520, x1: 520, z1: 320, cell: 24, seed: 14, skip: (x, z) => inPiazza(x, z, 6) || Math.hypot(x, z + 650) < 130 || z > 318 });
  florenceBlocks(scene, kit, rng, { x0: -520, z0: 420, x1: 520, z1: 600, cell: 24, seed: 15 });
  // hills around the valley
  const hillMat = M(0x8fb46a);
  for (const [x, z, r, h] of [[-700, -700, 260, 70], [600, -760, 300, 90], [900, 200, 280, 60], [-950, 300, 300, 70], [200, 900, 320, 80]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), hillMat); m.position.set(x, h / 2 - 1, z); m.receiveShadow = true; scene.add(m);
  }

  // ---------------- the cathedral ----------------
  const marble = M(0xf3ede0), green = M(0x4e7a5e), pink = M(0xd99a8f), roofT = M(0xc0623e), dark = M(0x3a3430), brick = M(0xc07a52);
  const cath = new THREE.Group(); scene.add(cath);
  // crossing / drum: 8 walls (lower part fixed, upper part can bow outward)
  const RD = 27.5, wallW = 2 * RD * Math.tan(Math.PI / 8) + 0.6;
  const upperDrum = [];
  for (let k = 0; k < 8; k++) {
    const a = sideAng(k), rc = (R + RD) / 2, cx = Math.cos(a) * rc, cz = -Math.sin(a) * rc;
    const lo = kit.box(cath, [RD - R, 38, wallW], 0, [cx, 0, cz], { material: marble }); lo.rotation.y = a;
    const up = new THREE.Group(); up.position.set(cx, 38, cz); up.rotation.y = a; cath.add(up);
    kit.box(up, [RD - R, 14, wallW], 0, [0, 0, 0], { material: marble });
    kit.box(up, [0.3, 14, 0.9], 0, [(RD - R) / 2 + 0.1, 0, wallW / 2 - 1], { material: green });
    kit.box(up, [0.3, 14, 0.9], 0, [(RD - R) / 2 + 0.1, 0, -wallW / 2 + 1], { material: green });
    kit.box(up, [0.3, 0.8, wallW], 0, [(RD - R) / 2 + 0.1, 1.5, 0], { material: green });
    const ocu = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.4, 16), dark); ocu.rotation.z = Math.PI / 2; ocu.position.set((RD - R) / 2 + 0.15, 7.5, 0); up.add(ocu);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.45, 6, 16), marble); ring.rotation.y = Math.PI / 2; ring.position.set((RD - R) / 2 + 0.3, 7.5, 0); up.add(ring);
    kit.box(up, [RD - R + 1.6, 1.2, wallW + 0.6], 0, [0.4, 13.4, 0], { material: marble });     // gallery cornice
    up.userData.base = up.position.clone(); up.userData.dir = V3(Math.cos(a), 0, -Math.sin(a));
    upperDrum.push(up);
  }
  // nave (west), aisles, roofs, facade
  const NX0 = -112, NX1 = -26, NL = NX1 - NX0, NCX = (NX0 + NX1) / 2;
  kit.box(cath, [NL, 24, 48], 0, [NCX, 0, 0], { material: marble });
  kit.box(cath, [NL, 40, 30], 0, [NCX, 0, 0], { material: marble });
  const nr = kit.box(cath, [NL, 11, 11], 0, [NCX, 34.5, 0], { material: roofT }); nr.rotation.x = Math.PI / 4;
  for (const s of [1, -1]) { const ar = kit.box(cath, [NL, 5, 5], 0, [NCX, 21.6, s * 20], { material: roofT }); ar.rotation.x = Math.PI / 4; ar.scale.set(1, 1.6, 1.6); }
  for (let x = NX0 + 6; x < NX1; x += 10.5) for (const s of [1, -1]) {
    kit.box(cath, [1.2, 24, 0.3], 0, [x, 0, s * 24.1], { material: green });
    kit.box(cath, [2.4, 6, 0.3], 0, [x + 5, 9, s * 24.15], { material: dark });
    kit.box(cath, [1.2, 15, 0.3], 0, [x, 24, s * 15.1], { material: green });
    kit.box(cath, [1.8, 4, 0.3], 0, [x + 5, 30, s * 15.15], { material: dark });
  }
  for (const s of [1, -1]) for (const y of [4, 12, 23.4]) kit.box(cath, [NL, 0.6, 0.3], 0, [NCX, y, s * 24.15], { material: green });
  kit.box(cath, [2, 44, 50], 0, [NX0 - 1, 0, 0], { material: marble });                       // facade
  for (const z of [-24, -12, 12, 24]) kit.box(cath, [0.4, 44, 1.6], 0, [NX0 - 2.1, 0, z], { material: green });
  for (const y of [10, 24, 38]) kit.box(cath, [0.4, 0.9, 50], 0, [NX0 - 2.1, y, 0], { material: pink });
  for (const z of [-17, 0, 17]) kit.box(cath, [0.4, 9, 5], 0, [NX0 - 2.1, 0, z], { material: dark });
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.6, 18), dark); rose.rotation.z = Math.PI / 2; rose.position.set(NX0 - 2.1, 30, 0); cath.add(rose);
  // three tribunes (north, south, east) with little domes
  for (const [x, z] of [[0, -41], [0, 41], [41, 0]]) {
    octPrism(cath, marble, [x, 0, z], 15, 30);
    octCone(cath, roofT, [x, 30, z], 15, 7);
    octPrism(cath, marble, [x, 37, z], 1.6, 3);
    for (let k = 0; k < 8; k++) { const a = sideAng(k); kit.box(cath, [0.3, 30, 1], 0, [x + Math.cos(a + Math.PI / 8) * 16.3, 0, z - Math.sin(a + Math.PI / 8) * 16.3], { material: green }); }
  }
  // Giotto's bell tower + baptistery
  const CPX = -95, CPZ = 36;
  kit.box(cath, [14, 84, 14], 0, [CPX, 0, CPZ], { material: marble });
  for (const y of [14, 28, 44, 60, 76]) kit.box(cath, [14.4, 0.8, 14.4], 0, [CPX, y, CPZ], { material: green });
  for (const y of [48, 64]) for (const [dx, dz, w, d] of [[7.1, 0, 0.3, 3], [-7.1, 0, 0.3, 3], [0, 7.1, 3, 0.3], [0, -7.1, 3, 0.3]]) kit.box(cath, [w, 9, d], 0, [CPX + dx, y, CPZ + dz], { material: dark });
  kit.box(cath, [15.6, 2, 15.6], 0, [CPX, 84, CPZ], { material: marble });
  octPrism(cath, marble, [-165, 0, 0], 13, 24);
  for (const y of [8, 16]) octPrism(cath, green, [-165, y, 0], 13.2, 0.7);
  octCone(cath, marble, [-165, 24, 0], 13, 8);
  octPrism(cath, marble, [-165, 32, 0], 1.6, 3);

  // ---------------- dome ----------------
  const innerMat = M(0xc98a5e, { transparent: true, opacity: 1 });
  const outerMat = M(0xc8623c);
  const solidMat = M(0xa8a097);
  const ghostMat = M(0xff6b4a, { transparent: true, opacity: 0.45 });
  [innerMat, outerMat, solidMat, ghostMat].forEach(m => (m.side = THREE.DoubleSide)); ghostMat.depthWrite = false;
  const dome = new THREE.Group(); scene.add(dome);
  const shIn = buildShell(dome, inner, innerMat);
  const outerG = new THREE.Group(); dome.add(outerG);
  const shOut = buildShell(outerG, outer, outerMat);
  const shSolid = buildShell(dome, solid, solidMat);
  const shGhost = buildShell(dome, solid, ghostMat);
  // white marble ribs on the outer corners
  const ribs = [];
  for (let m = 0; m < 8; m++) {
    const a = sideAng(m) + Math.PI / 8;
    for (let j = 0; j < NR; j++) {
      const ya = YO * j / NR, yb = YO * (j + 1) / NR;
      const [xa, za] = corner(outer.rout(ya) + 0.35, a), [xb, zb] = corner(outer.rout(yb) + 0.35, a);
      const s = segBox(outerG, V3(xa, SP + ya, -za), V3(xb, SP + yb, -zb), 1.7, 1.1, marble);
      ribs.push({ s, m, j });
    }
  }
  const growDome = f => { shIn.userData.grow(f); shOut.userData.grow(f); ribs.forEach(r => (r.s.visible = r.j < Math.round(f * NR))); };
  // lantern
  const lantern = new THREE.Group(); scene.add(lantern);
  octPrism(lantern, marble, [0, 0, 0], 8.6, 1.6);
  octPrism(lantern, marble, [0, 1.6, 0], 4.4, 13);
  for (let k = 0; k < 8; k++) { const a = sideAng(k) + Math.PI / 8; const b = kit.box(lantern, [3.2, 11, 0.9], 0, [Math.cos(a) * 5.6, 1.6, -Math.sin(a) * 5.6], { material: marble }); b.rotation.y = a; }
  for (let k = 0; k < 8; k++) { const a = sideAng(k); const w = kit.box(lantern, [0.3, 6, 1.6], 0, [Math.cos(a) * 4.5, 5, -Math.sin(a) * 4.5], { material: dark }); w.rotation.y = a; }
  octCone(lantern, M(0x9aa0a4), [0, 14.6, 0], 4.6, 7);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.3, 14, 10), M(0xf2c14e, { metalness: 0.6, roughness: 0.3 })); ball.position.y = 22.6; lantern.add(ball);
  const LY = SP + YO;
  lantern.position.y = LY;

  // the hole outline (hook)
  const holeMat = M(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.8 });
  const hole = new THREE.Group(); scene.add(hole);
  for (let k = 0; k < 8; k++) { const a = sideAng(k), [x0, z0] = corner(R, a - Math.PI / 8), [x1, z1] = corner(R, a + Math.PI / 8); segBox(hole, V3(x0, SP + 0.8, -z0), V3(x1, SP + 0.8, -z1), 0.9, 0.9, holeMat); }

  // dimension rods + labels (S1)
  const dimMat = M(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const dim44 = kit.rod(scene, [-R, SP + 1.6, 0], [R, SP + 1.6, 0], 0.5, 0, { material: dimMat });
  const dim52 = kit.rod(scene, [22, 0, 22], [22, SP, 22], 0.5, 0, { material: dimMat });
  const lbl44 = kit.label(scene, '44 m', [0, SP + 9, 0], 9);
  const lbl52 = kit.label(scene, '52 m', [30, 22, 30], 9);

  // wooden centring frame (S2-S6)
  const timber = M(0x9a6b3f);
  const frame = new THREE.Group(); scene.add(frame);
  const frameRods = [];
  for (let m = 0; m < 8; m++) {
    const a = sideAng(m) + Math.PI / 8;
    const pt = (r, y) => { const [x, z] = corner(r, a); return [x, y, -z]; };
    frameRods.push({ a: pt(R - 2, 0), b: pt(R - 2, SP), o: 0 });
    for (let y = 8; y < SP; y += 11) frameRods.push({ a: pt(R - 2, y), b: pt(4, y + 9), o: y / SP * 0.5 });
    for (let j = 0; j < 8; j++) { const ya = YI * j / 8, yb = YI * (j + 1) / 8; frameRods.push({ a: pt(prof(R, ya) - 1, SP + ya), b: pt(prof(R, yb) - 1, SP + yb), o: 0.5 + j / 16 }); }
    for (let j = 1; j < 7; j += 2) { const y = YI * j / 8; frameRods.push({ a: pt(prof(R, y) - 1, SP + y), b: pt(prof(R, y) - 1, SP - 6), o: 0.55 + j / 16 }); }
  }
  for (const y of [14, 30, 46]) for (let m = 0; m < 8; m++) {
    const a0 = sideAng(m) + Math.PI / 8, a1 = a0 + Math.PI / 4; const [x0, z0] = corner(R - 2, a0), [x1, z1] = corner(R - 2, a1);
    frameRods.push({ a: [x0, y, -z0], b: [x1, y, -z1], o: y / SP * 0.5 });
  }
  frameRods.push({ a: [0, 0, 0], b: [0, SP + YI, 0], o: 0.3 });
  frameRods.forEach(f => (f.m = kit.rod(frame, f.a, f.b, 0.55, 0, { material: timber, shadow: true })));

  // forest set on the hill north of town (S4)
  const FZ = -650, forest = new THREE.Group(); scene.add(forest);
  const hillF = new THREE.Mesh(new THREE.ConeGeometry(125, 34, 14), hillMat); hillF.position.set(0, 16, FZ); hillF.receiveShadow = true; forest.add(hillF);
  const hy = (x, z) => Math.max(0, 33 * (1 - Math.hypot(x, z - FZ) / 125)) - 1;
  const rF = rng(41), trees = [];
  for (let n = 0; n < 150; n++) {
    const x = (rF() - 0.5) * 120, z = FZ + 50 - rF() * 80;
    if (Math.hypot(x, z - FZ) > 110) continue;
    const g = kit.tree(forest, [x, hy(x, z), z], 2.4 + rF() * 1.4);
    trees.push({ g, d: Math.hypot(x + 10, z - (FZ + 60)), dir: rF() < 0.5 ? 1 : -1 });
  }
  trees.sort((p, q) => p.d - q.d);
  const loggers = kit.crowd(forest, 10, [-30, FZ + 28, 30, FZ + 48], 0, 12);
  loggers.forEach(p => { p.position.y = hy(p.position.x, p.position.z); p.scale.setScalar(1.8); });
  const logCarts = [0, 1, 2].map(n => { const c = cart(forest, kit, [0, 0, 0], 0x8a6240); const o = ox(c, kit, [5.4, 0, 0]); c.userData.ox = o; c.scale.setScalar(1.6); return c; });
  const lblWood = kit.label(scene, 'NOT ENOUGH WOOD', [0, 34, FZ + 10], 6);

  // spreading arrows (S5)
  const arrowMat = M(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.6 });
  const arrows = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); scene.add(g); const a = sideAng(k);
    kit.rod(g, [0, 0, 0], [10, 0, 0], 1.1, 0, { material: arrowMat });
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.6, 10), arrowMat); c.rotation.z = -Math.PI / 2; c.position.x = 12; g.add(c);
    g.rotation.y = a; g.userData.a = a; arrows.push(g);
  }
  const lblButt = kit.label(scene, 'NO BUTTRESSES', [0, SP + 50, 0], 7);

  // herringbone close-up panel on a scaffold at the south rim (S7-S8)
  const HZ = 31.2, HY = SP + 0.5;
  const plank = kit.box(scene, [17, 0.4, 5.5], 0x9a6b3f, [0, SP - 0.1, 31.5]);
  const bricks = [];
  const brickA = M(0xc4704a), brickB = M(0x9c4a2e), mortar = M(0xe7dccb);
  const panelBase = kit.box(scene, [13, 0.25, 0.7], 0, [0, HY - 0.25, HZ], { material: mortar });
  const isUp = (i, c) => c % 2 === 0 && ((i + c / 2) % 4) === 0;
  for (let c = 0; c < 12; c++) for (let i = 0; i < 12; i++) {
    if (c > 0 && isUp(i, c - 1)) continue;                       // upright from the course below fills this slot
    const up = isUp(i, c);
    const x = -5.8 + i * 1.06;
    const geo = up ? [0.42, 0.66, 0.62] : [1.0, 0.3, 0.5];
    const b = kit.box(scene, geo, 0, [x, HY + c * 0.34, HZ + (up ? 0.08 : 0)], { material: up ? brickB : brickA });
    b.userData.y0 = b.position.y; bricks.push({ b, c, i, up });
  }
  const mason = kit.person(scene, [0, SP + 0.1, 33.2], 1.25);
  const handBrick = kit.box(scene, [1.0, 0.3, 0.5], 0, [0, 0, 0], { material: brickA });
  const lblHerr = kit.label(scene, 'HERRINGBONE', [0, HY + 4.7, HZ], 1.15);

  // masons on the rising rim (S9)
  const rimMasons = [];
  for (let k = 0; k < 8; k++) for (const off of [-0.18, 0.2]) rimMasons.push({ p: kit.person(scene, [0, 0, 0], 1.5), a: sideAng(k) + off });
  const floorPeople = kit.crowd(scene, 14, [-12, -12, 12, 12], 0, 22);
  const scaf = new THREE.Group(); scene.add(scaf);
  for (let m = 0; m < 16; m++) { const a = m * Math.PI / 8; kit.rod(scaf, [Math.cos(a) * 20, 0, Math.sin(a) * 20], [Math.cos(a) * 20, SP, Math.sin(a) * 20], 0.35, 0, { material: timber }); }
  for (let y = 6; y < SP; y += 6) for (let m = 0; m < 16; m++) { const a0 = m * Math.PI / 8, a1 = a0 + Math.PI / 8; kit.rod(scaf, [Math.cos(a0) * 20, y, Math.sin(a0) * 20], [Math.cos(a1) * 20, y, Math.sin(a1) * 20], 0.3, 0, { material: timber }); if (m % 2 === 0) kit.box(scaf, [2.2, 0.25, 4], 0x9a6b3f, [Math.cos(a0) * 20.6, y, Math.sin(a0) * 20.6]).rotation.y = -a0; }

  // rain (S10)
  const rain = new THREE.Group(); scene.add(rain);
  const rainMat = M(0xd7e6f3, { transparent: true, opacity: 0.75 }); const rR = rng(9), drops = [];
  for (let n = 0; n < 420; n++) { const a = rR() * Math.PI * 2, r = Math.sqrt(rR()) * 48; const d = kit.box(rain, [0.12, 2.6, 0.12], 0, [Math.cos(a) * r, 0, Math.sin(a) * r], { material: rainMat }); d.castShadow = false; d.userData.ph = rR() * 90; drops.push(d); }
  const lblHeavy = kit.label(scene, 'TOO HEAVY', [0, SP + YO + 16, 0], 7);

  // shells labels (S12)
  const lblInner = kit.label(scene, 'THICK INNER SHELL', [24, SP + 8, 8], 5);
  const lblOuter = kit.label(scene, 'LIGHT OUTER SHELL', [10, SP + YO + 8, 12], 5);

  // stairs between the shells on side 0 (S13)
  const stairs = new THREE.Group(); scene.add(stairs);
  const stairPath = [];
  for (let y = 0.3; y < YI * 0.88; y += 0.7) {
    const x = inner.rout(y) + 0.55;
    kit.box(stairs, [1.1, 0.22, 3.0], 0xe9dfcf, [x, SP + y, 0]);
    stairPath.push(V3(x + 0.1, SP + y + 0.22, 0));
  }
  const climbers = [0, 1, 2, 3, 4, 5].map(n => ({ p: kit.person(stairs, [0, 0, 0], 1.0), off: n * 0.14 }));
  const lblSteps = liveLabel(scene, [24, SP + 27, 6], 3.4, { maxChars: 10 });

  // sandstone + iron chains (S15)
  const chainMat = M(0xe2c48f, { emissive: 0xffb23e, emissiveIntensity: 0 }), ironMat = M(0x2e3236, { metalness: 0.5, roughness: 0.5 });
  const chains = [];
  for (const y of [2.5, 9, 15.5, 22]) {
    const g = new THREE.Group(); scene.add(g); const r = inner.rout(y) + 0.7;
    for (let m = 0; m < 8; m++) {
      const a0 = sideAng(m) - Math.PI / 8, a1 = a0 + Math.PI / 4; const [x0, z0] = corner(r, a0), [x1, z1] = corner(r, a1);
      segBox(g, V3(x0, SP + y, -z0), V3(x1, SP + y, -z1), 1.3, 1.3, chainMat);
      kit.box(g, [1.9, 1.9, 1.9], 0, [x0, SP + y - 0.95, -z0], { material: ironMat });
    }
    chains.push(g);
  }
  const lblChain = kit.label(scene, 'SANDSTONE + IRON', [0, SP + YO + 12, 0], 6);
  const lblHoops = kit.label(scene, 'LIKE BARREL HOOPS', [0, SP + YO + 12, 0], 6);

  // brick yard (S16): pallets stacking up NE of the dome
  const pallets = [];
  for (let l = 0; l < 4; l++) for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) pallets.push({ p: [34 + i * 2.4, 0.55 + l * 1.12, -46 - j * 2.2], s: [2.0, 1.05, 1.8] });
  const palletMesh = instBoxes(scene, brickA, pallets);
  palletMesh.count = 0;
  const yardCarts = [0, 1].map(n => { const c = cart(scene, kit, [0, 0, 0]); const o = ox(c, kit, [5.4, 0, 0]); c.userData.ox = o; return c; });
  const yardPeople = kit.crowd(scene, 12, [30, -62, 58, -40], 0, 31);
  const lblBricks = liveLabel(scene, [45, 17, -52], 4, { maxChars: 10 });

  // ox hoist + mast/jib + load (S17-S18)
  const HX = 62, HZh = -30, LX = 31, LZ = -31, JY = 99;
  const hoist = new THREE.Group(); scene.add(hoist); hoist.position.set(HX, 0, HZh);
  kit.box(hoist, [11, 0.4, 11], 0x9a6b3f, [0, 0, 0]);
  kit.box(hoist, [0.9, 5.5, 0.9], 0, [0, 0, 0], { material: timber });
  const capstan = new THREE.Group(); capstan.position.y = 2.2; hoist.add(capstan);
  kit.box(capstan, [10, 0.4, 0.4], 0, [0, 0, 0], { material: timber });
  const oxen = [ox(capstan, kit, [4.6, -2.2, 0.8]), ox(capstan, kit, [-4.6, -2.2, -0.8])];
  oxen[0].rotation.y = -Math.PI / 2; oxen[1].rotation.y = Math.PI / 2;
  const gear = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.6, 14), timber); gear.position.y = 4.6; hoist.add(gear);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; kit.box(gear, [0.35, 0.9, 0.35], 0, [Math.cos(a) * 1.7, -0.45, Math.sin(a) * 1.7], { material: dark }); }
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 5, 12), timber); spool.rotation.x = Math.PI / 2; spool.position.set(-2.5, 4.6, 3.4); hoist.add(spool);
  for (const s of [1, -1]) kit.box(hoist, [0.6, 4.6, 0.6], 0, [-2.5, 0, 3.4 + s * 2.6], { material: timber });
  const hoistMen = kit.crowd(hoist, 3, [-5, 4, 5, 6], 0, 5);
  const ropeMat = M(0x5a4a3a);
  const [mx, mz] = corner(24.5, Math.PI / 4);
  const mast = kit.rod(scene, [mx, SP, -mz], [mx, JY + 1, -mz], 0.7, 0, { material: timber, shadow: true });
  const jib = kit.rod(scene, [mx, JY, -mz], [LX, JY, LZ], 0.6, 0, { material: timber, shadow: true });
  const ropeA = kit.rod(scene, [HX - 2.5, 5.6, HZh + 3.4], [LX, JY, LZ], 0.12, 0, { material: ropeMat });
  const ropeB = kit.rod(scene, [LX, JY, LZ], [LX, JY - 1, LZ], 0.12, 0, { material: ropeMat });
  const load = new THREE.Group(); scene.add(load);
  kit.box(load, [2.4, 0.25, 2.0], 0, [0, 0, 0], { material: timber });
  kit.box(load, [2.0, 0.9, 1.6], 0, [0, 0.25, 0], { material: brickA });
  const lblGear = liveLabel(scene, [HX, 12, HZh], 2.6, { maxChars: 11 });
  const setLoad = y => { load.position.set(LX, y, LZ); const L = Math.max(0.05, JY - (y + 1.2)); ropeB.position.set(LX, y + 1.2, LZ); ropeB.scale.y = L; ropeB.quaternion.identity(); };

  // Gus
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const brag = kit.bubble(scene, 'I built this!', [0, 0, 0], 2.4);
  const lblYear = kit.label(scene, '1436', [0, LY + 37, 0], 8);
  const lblLargest = kit.label(scene, 'LARGEST BRICK DOME', [0, LY + 37, 0], 6);
  const title = kit.label(scene, "BRUNELLESCHI'S DOME", [0, LY + 56, 0], 16);
  const sub = kit.label(scene, 'Florence · 1436', [0, LY + 34, 0], 9);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);

  // piazza life: walkers + ox carts
  const rP = rng(77), walkers = [];
  const blocked = (x, z) => (x > NX0 - 4 && x < NX1 && Math.abs(z) < 27) || Math.hypot(x, z) < 33 || [[0, -41], [0, 41], [41, 0]].some(([a, b]) => Math.hypot(x - a, z - b) < 18) ||
    (Math.abs(x - CPX) < 10 && Math.abs(z - CPZ) < 10) || Math.hypot(x + 165, z) < 16 || (x > 28 && x < 70 && z < -24 && z > -66);
  while (walkers.length < 170) {
    const x = PZ.x0 + 4 + rP() * (PZ.x1 - PZ.x0 - 8), z = PZ.z0 + 4 + rP() * (PZ.z1 - PZ.z0 - 8);
    if (blocked(x, z)) continue;
    const p = kit.person(scene, [x, 0, z]); const a = rP() * Math.PI * 2;
    walkers.push({ p, x, z, dx: Math.cos(a), dz: Math.sin(a), ph: rP() * 6, amp: 3 + rP() * 4 });
  }
  const pCarts = [
    { line: 'x', c: 66, from: PZ.x0, to: PZ.x1, v: 4.2, off: 0 }, { line: 'x', c: 66, from: PZ.x0, to: PZ.x1, v: 4.2, off: 140 },
    { line: 'x', c: -68, from: PZ.x0, to: PZ.x1, v: -3.8, off: 60 }, { line: 'z', c: -138, from: PZ.z0, to: PZ.z1, v: 3.5, off: 20 },
    { line: 'x', c: -68, from: PZ.x0, to: PZ.x1, v: -3.8, off: 190 },
  ].map((o, n) => { const c = cart(scene, kit, [0, 0, 0], n % 2 ? 0xb25a3c : 0xe3d3b0); c.userData.ox = ox(c, kit, [5.4, 0, 0]); return { ...o, g: c }; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const rimY = f => YI * f;
  const between = (t, a, b) => t >= a && t < b;

  // dome build fraction over time
  const buildF = t => {
    if (t < T0(6)) return 0;
    if (t < T0(7)) return 0.22 * prog(t, T0(6) + 0.6, D(6) - 0.6, ease.linear);
    if (t < T0(9)) return 0.22;
    if (t < T0(10)) return lerp(0.22, 0.82, prog(t, T0(9), D(9), ease.linear));
    return 1;
  };
  const loadUp = (u) => lerp(1.2, 42, u);

  // ---------------- timeline ----------------
  on(t => {
    focusSun(between(t, T0(4), T0(5)) ? 0 : 0, between(t, T0(4), T0(5)) ? FZ : 0);
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // piazza life
    walkers.forEach(w => { const s = Math.sin(t * 0.3 + w.ph) * w.amp; w.p.position.set(w.x + w.dx * s, Math.abs(Math.sin(t * 8 + w.ph)) * 0.1, w.z + w.dz * s); w.p.visible = !between(t, T0(9), T0(10)) || Math.hypot(w.x, w.z) > 40; });
    pCarts.forEach(c => {
      const span = c.to - c.from, d = ((c.off + c.v * t) % span + span) % span, pos = c.v > 0 ? c.from + d : c.to - d;
      if (c.line === 'x') { c.g.position.set(pos, 0, c.c); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; } else { c.g.position.set(c.c, 0, pos); c.g.rotation.y = -Math.PI / 2; }
      c.g.userData.roll(c.v * t); c.g.userData.ox.userData.walk(t);
    });

    // hook: the hole, dims
    hole.visible = t < T0(2);
    holeMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 6);
    const dOn = between(t, T0(1), T0(2));
    kit.growRod(dim44, dOn ? prog(t, T0(1) + 0.2, 0.8, ease.out) : 0);
    kit.growRod(dim52, dOn ? prog(t, T0(1) + 1.2, 0.8, ease.out) : 0);
    showPop(lbl44, t, T0(1) + 0.6, T0(2));
    showPop(lbl52, t, T0(1) + 1.6, T0(2));

    // centring frame: grows S2, wobbles S3, still S4-S5, collapses S6
    const fOn = between(t, T0(2), T0(6) + 0.8);
    frame.visible = fOn;
    if (fOn) {
      const g = prog(t, T0(2) + 0.1, D(2) - 0.3, ease.linear);
      frameRods.forEach(f => kit.growRod(f.m, clamp((g - f.o * 0.85) / 0.15)));
      frame.rotation.z = between(t, T0(3), T0(4)) ? Math.sin((t - T0(3)) * 14) * 0.012 : 0;
      const fall = prog(t, T0(6), 0.7, ease.in); frame.scale.set(1, Math.max(0.01, 1 - fall), 1);
    }

    // forest
    forest.visible = between(t, T0(4) - 0.05, T0(5));
    if (forest.visible) {
      trees.forEach((tr, n) => { const k = prog(t, T0(4) + 0.15 + n * 0.022, 0.55, ease.in); tr.g.rotation.z = tr.dir * k * 1.45; tr.g.visible = k < 1 || n % 3 === 0; });
      loggers.forEach((p, n) => (p.rotation.z = Math.sin(t * 12 + n) * 0.15));
      logCarts.forEach((c, n) => { const x = -40 + ((t * 6 + n * 26) % 90); c.position.set(x, hy(x, FZ + 58 + n * 2.5) + 0.2, FZ + 58 + n * 2.5); c.userData.roll(t * 6); c.userData.ox.userData.walk(t); });
    }
    showPop(lblWood, t, T0(4) + 0.9, T0(5));

    // spreading: ghost dome, bowing drum, arrows (S5), and the heavy dome sagging (S10)
    const ghostOn = between(t, T0(5), T0(6));
    shGhost.userData.grow(ghostOn ? 1 : 0);
    const bow = ghostOn ? 1.6 * prog(t, T0(5) + 0.5, 1.5) * (0.75 + 0.25 * Math.sin(t * 5)) : between(t, T0(10), T0(11)) ? 0.6 * Math.max(0, Math.sin((t - T0(10)) * 4)) : 0;
    upperDrum.forEach(u => u.position.copy(u.userData.base).addScaledVector(u.userData.dir, bow));
    arrows.forEach(g => { g.visible = ghostOn && t > T0(5) + 0.4; const r = 30 + 3 * ((t * 1.5) % 1); g.position.set(Math.cos(g.userData.a) * r, SP + 3, -Math.sin(g.userData.a) * r); });
    showPop(lblButt, t, T0(5) + 1.0, T0(6));

    // dome courses
    const f = buildF(t);
    const solidOn = between(t, T0(10), T0(11));
    if (solidOn) { growDome(0); shSolid.userData.grow(1); } else { shSolid.userData.grow(0); growDome(f); }
    dome.position.y = solidOn ? -0.5 * Math.abs(Math.sin((t - T0(10)) * 3)) * (1 - prog(t, T0(10) + 2.5, 0.8)) : 0;
    // easy fix: the outer shell lifts off and settles back
    outerG.position.y = between(t, T0(11), T0(13)) ? 7 * Math.sin(Math.PI * prog(t, T0(11) + 0.1, 1.6, ease.inOut)) : 0;
    // cutaway (S12-S13): hide outer sides facing the camera (+x side)
    const cut = between(t, T0(12) + 0.4, T0(14));
    const xray = between(t, T0(15), T0(16));
    shOut.userData.sides.forEach((m, k) => { if (cut && (k === 0 || k === 7)) m.visible = false; if (xray) m.visible = false; });
    ribs.forEach(r => { if (cut && (r.m === 0 || r.m === 7 || r.m === 6)) r.s.visible = false; if (xray) r.s.visible = false; });
    innerMat.opacity = xray ? 1 - 0.7 * prog(t, T0(15), 0.6) : 1; innerMat.depthWrite = !xray;
    showPop(lblInner, t, T0(12) + 0.9, T0(13));
    showPop(lblOuter, t, T0(12) + 2.4, T0(13));

    // herringbone panel
    const hOn = between(t, T0(7), T0(9));
    plank.visible = hOn || between(t, T0(6), T0(10)); panelBase.visible = plank.visible;
    const bt0 = T0(7) + 0.2, bt1 = T1(8) - 0.6;
    bricks.forEach(({ b, c, i }) => {
      const ta = bt0 + (c * 12 + i) / 144 * (bt1 - bt0);
      const k = prog(t, ta, 0.25, ease.out);
      b.visible = plank.visible && (t >= T0(9) || k > 0);
      b.position.y = b.userData.y0 + (1 - k) * 1.6;
    });
    const nb = Math.floor(clamp((t - bt0) / (bt1 - bt0)) * bricks.length);
    const cur = bricks[Math.min(bricks.length - 1, nb)].b;
    mason.visible = hOn; mason.position.x = clamp(cur.position.x, -5.5, 5.5);
    handBrick.visible = hOn && t < bt1; handBrick.position.set(mason.position.x + 0.2, SP + 1.4 + 0.25 * Math.sin(t * 10), 32.4);
    showPop(lblHerr, t, T0(8) + 0.3, T0(9));

    // rim masons (S9)
    const rmOn = between(t, T0(9), T0(10));
    rimMasons.forEach((m, n) => {
      m.p.visible = rmOn; if (!rmOn) return;
      const y = rimY(f), off = m.a - sideAng(Math.round(m.a / (Math.PI / 4))), r = (inner.rin(y) + 1.1) / Math.cos(off); const x = Math.cos(m.a) * r, z = Math.sin(m.a) * r;
      m.p.position.set(x, SP + y + 0.2 + Math.abs(Math.sin(t * 6 + n)) * 0.15, -z);
    });
    floorPeople.forEach((p, n) => { p.visible = rmOn; p.rotation.y = t + n; });
    scaf.visible = rmOn;

    // rain (S10)
    rain.visible = solidOn;
    if (solidOn) drops.forEach(d => (d.position.y = SP + 75 - ((d.userData.ph + t * 45) % 90)));
    showPop(lblHeavy, t, T0(10) + 0.5, T0(11));

    // stairs (S13)
    stairs.visible = between(t, T0(12), T0(14));
    climbers.forEach((c, n) => { const s = ((((t - T0(13)) * 0.09 + c.off) % 1) + 1) % 1; const idx = s * (stairPath.length - 1), i0 = Math.floor(idx); const p = stairPath[i0].clone().lerp(stairPath[Math.min(stairPath.length - 1, i0 + 1)], idx - i0); c.p.position.set(p.x, p.y, (n % 2 ? 0.6 : -0.6)); c.p.position.sub(stairs.position); });
    lblSteps.visible = between(t, T0(13) + 1.4, T0(14));
    if (lblSteps.visible) { lblSteps.userData.set(`${Math.round(463 * prog(t, T0(13) + 1.4, 1.4, ease.out))} STEPS`); pop(lblSteps, t, T0(13) + 1.4); }

    // chains (S14 glow, S15 x-ray + tighten)
    chains.forEach((g, n) => {
      g.visible = xray;
      const k = prog(t, T0(15) + 0.5 + n * 0.35, 1.0, ease.out); const s = lerp(1.14, 1.0, k); g.scale.set(s, 1, s);
    });
    chainMat.emissiveIntensity = xray ? 0.2 + 0.8 * Math.max(0, Math.sin((t - T0(15)) * 3)) : 0;
    showPop(lblChain, t, T0(15) + 0.5, T0(15) + 2.9);
    showPop(lblHoops, t, T0(15) + 3.0, T0(16));

    // brick yard (S16-S18)
    const yardOn = between(t, T0(16), T0(19));
    palletMesh.visible = yardOn;
    palletMesh.count = yardOn ? Math.max(1, Math.floor(pallets.length * prog(t, T0(16) + 0.2, D(16) - 0.6, ease.out))) : 0;
    yardCarts.forEach((c, n) => { c.visible = yardOn; const x = 18 + ((t * 5 + n * 30) % 60); c.position.set(x, 0, -66 + n * 3); c.userData.roll(t * 5); c.userData.ox.userData.walk(t); });
    yardPeople.forEach((p, n) => { p.visible = yardOn; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.15; });
    lblBricks.visible = between(t, T0(16) + 0.4, T0(17));
    if (lblBricks.visible) { lblBricks.userData.set(Math.round(4e6 * prog(t, T0(16) + 0.4, D(16) - 0.9, ease.out)).toLocaleString('en-US')); pop(lblBricks, t, T0(16) + 0.4); }

    // hoist (S16-S18): oxen always walk the same way
    const hOn2 = between(t, T0(16), T0(19));
    [hoist, mast, jib, ropeA, ropeB, load].forEach(o => (o.visible = hOn2));
    if (t > T0(18) + D(18) * 0.5) [mast, jib, ropeA, ropeB].forEach(o => (o.visible = false));
    capstan.rotation.y = -t * 0.9; gear.rotation.y = -t * 0.9; spool.rotation.y = 0;
    oxen.forEach(o => o.userData.walk(t));
    spool.rotation.z = 0;
    let ly = 1.2;
    if (between(t, T0(17), T0(18))) {
      const u = (t - T0(17)) / D(17);
      ly = u < 0.55 ? loadUp(ease.inOut(u / 0.55)) : lerp(42, 18, ease.inOut((u - 0.55) / 0.45));
      spool.rotation.y = (u < 0.55 ? 1 : -1) * t * 3;
      lblGear.visible = true; lblGear.userData.set(u < 0.55 ? 'GOING UP' : 'GOING DOWN'); pop(lblGear, t, T0(17) + (u < 0.55 ? 0.3 : 0.55 * D(17)), 0.35);
    } else lblGear.visible = false;

    // Gus rides the load (S18), then struts on the dome rim
    const gStart = T0(18), rideEnd = T0(18) + D(18) * 0.55;
    const topP = (() => { const [x, z] = corner((outer.rout(YO) - 0.4) * C8, Math.PI / 4); return V3(x, SP + YO + 0.1, -z); })();
    let gOn = false;
    if (between(t, gStart, T0(19))) {
      gOn = true;
      const u = prog(t, gStart, rideEnd - gStart, ease.inOut);
      ly = lerp(1.2, JY - 3, u);
      if (t < rideEnd) { gus.position.set(LX + 0.2, ly + 1.15, LZ); gus.rotation.y = Math.PI * 0.75; gus.userData.flap(t, false); }
      else {
        const k = prog(t, rideEnd, 0.9, ease.inOut);
        const a = V3(LX, JY - 3 + 1.15, LZ); const p = a.clone().lerp(topP, k); p.y += Math.sin(k * Math.PI) * 4;
        gus.position.copy(p); gus.rotation.y = Math.PI * 0.75 + Math.sin(t * 3) * 0.3 * (k > 0.99); gus.userData.flap(t, k < 0.98);
      }
    } else if (t >= T0(21) - 0.1) {
      gOn = true; const k = prog(t, T0(21) - 0.1, 1.0, ease.out);
      const p = V3(5.9, LY + 1.65, 5.9), a = V3(40, LY + 25, 40); gus.position.copy(a.lerp(p, k)); gus.rotation.y = -Math.PI * 0.25 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    setLoad(ly);
    brag.position.copy(topP).add(V3(0.8, 2.4, 0.5)); showPop(brag, t, rideEnd + 0.9, T0(19));

    // lantern (S19)
    lantern.visible = t >= T0(19);
    lantern.position.y = LY + 40 * (1 - prog(t, T0(19) + 0.1, 1.1, ease.in));
    showPop(lblYear, t, T0(19) + 1.0, T0(19) + 2.4);
    showPop(lblLargest, t, T0(19) + 2.5, T0(20));
    showPop(title, t, T0(20) + 0.6, T0(21));
    showPop(sub, t, T0(20) + 1.1, T0(21));
    next.position.set(5.9 + 0.6, LY + 4.2, 5.9 + 0.6); showPop(next, t, T0(21) + 0.9, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { drift: 0.3, push: 0.18 }));
  dir.add({ t0: 0, from: { pos: [-235, 32, 150], look: [-120, 30, 70] }, to: { pos: [-38, 96, 40], look: [0, 46, 0] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [78, 62, 84], look: [4, 34, 6] }, to: { pos: [58, 84, 64], look: [0, 40, 0] } })
    .add({ t0: T0(2), from: { pos: [-62, 108, 72], look: [0, 62, 0] }, to: { pos: [-30, 90, 36], look: [0, 66, 0] }, push: 0.1, drift: 0.45 })
    .add({ t0: T0(4), from: { pos: [-48, 22, FZ + 108], look: [0, 18, FZ + 40] }, to: { pos: [22, 26, FZ + 98], look: [6, 14, FZ + 38] }, drift: 0.2 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 95, radius2: 78, height: 105, height2: 92, a0: 0.2, a1: 1.4, lookY: 60 }, push: 0, drift: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 88, radius2: 66, height: 90, height2: 74, a0: 0.9, a1: 0.1, lookY: 58 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [9, 58.5, 42], look: [0, 54, HZ] }, to: { pos: [-5, 56.5, 37.5], look: [-1, 54.2, HZ] }, push: 0.06, drift: 0.25 })
    .add({ t0: T0(9), from: { pos: [10, 4, 9], look: [0, 70, 0] }, to: { pos: [-6, 26, 7], look: [0, 85, 0] }, drift: 1.4, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 95, radius2: 80, height: 108, height2: 98, a0: -0.4, a1: 0.8, lookY: 68 }, push: 0, drift: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 92, radius2: 74, height: 104, height2: 94, a0: 0.7, a1: 1.7, lookY: 68 }, push: 0, drift: 0 })
    .add({ t0: T0(13), from: { pos: [46, 60, 18], look: [24, 63, 0] }, to: { pos: [37, 75, 13], look: [16, 77, 0] }, push: 0.05 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 88, radius2: 60, height: 88, height2: 74, a0: 1.6, a1: -0.4, lookY: 70 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [88, 16, -88], look: [44, 8, -50] }, to: { pos: [72, 32, -96], look: [30, 30, -40] } })
    .add({ t0: T0(17), from: { pos: [80, 6, -8], look: [HX, 2, HZh] }, to: { pos: [78, 12, -4], look: [44, 24, -30] }, push: 0.05 });
  // S18: follow Gus on the load, then pull to the dome rim
  dir.follow(T0(18), (t, u) => {
    const rideU = clamp((t - T0(18)) / (D(18) * 0.55)), y = lerp(1.2, JY - 3, ease.inOut(rideU));
    const p1 = [LX + 8 - 2 * u, y + 2.5 + 1.5 * u, LZ + 9 - 1.5 * u], l1 = [LX, y + 1.2, LZ];
    const k = prog(t, T0(18) + D(18) * 0.5, D(18) * 0.55, ease.inOut);
    const p2 = [22, LY + 7, 8], l2 = [5, LY + 1, -4];
    return { pos: p1.map((v, i) => lerp(v, p2[i], k)), look: l1.map((v, i) => lerp(v, l2[i], k)) };
  });
  dir.add({ t0: T0(19), from: { pos: [44, LY + 22, 40], look: [0, LY + 8, 0] }, to: { pos: [30, LY + 16, 28], look: [0, LY + 14, 0] } })
    .add({ t0: T0(20), from: { pos: [-210, 52, 170], look: [0, 64, 0] }, to: { pos: [20, LY + 8, 22], look: [5, LY + 3, 5] }, ease: k => 0.25 * k + 0.75 * k * k * k, push: 0, drift: 0.35 });

  // punch-zooms on the punchlines and the numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(3), at(/^44/), at(/^52/), T0(7), T0(11), at(/^463/), T0(14), at(/^four$/i), at(/^1436/), T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.6, T0(1) + 1.6, T0(4) + 0.9, T0(5) + 1.0, T0(8) + 0.3, T0(10) + 0.5, T0(12) + 0.9, T0(12) + 2.4, T0(13) + 1.4, T0(15) + 0.5, T0(15) + 3.0, T0(16) + 0.4, T0(18) + D(18) * 0.55 + 0.9, T0(20) + 0.6, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 0.5, type: 'thud' }, { t: T0(10) + 0.3, type: 'thud' }, { t: T0(19) + 1.2, type: 'thud' }, { t: T0(3), type: 'ding' }, { t: T0(19) + 1.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  [lbl44, lbl52, lblWood, lblButt, lblHerr, lblHeavy, lblInner, lblOuter, lblSteps, lblChain, lblHoops, lblBricks, lblGear, brag, lblYear, lblLargest, title, sub, next].forEach(o => (o.visible = false));
  console.error(`florence: ${trees.length} trees, ${pallets.length} pallets, ${frameRods.length} frame rods`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
