// Akashi Kaikyo Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { XT, XA, KOBE_SHORE, AWAJI_SHORE, TH, DY, DB, DW, LZ, CZ, cableY, height, terrain, rippleTexture, chop, withFollow, setRod, roadTexture, miniCar, containerShip, ferry, tug, helicopter } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 420; scene.fog.far = 1800;
  Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const SX = -XT;                                     // Kobe-side tower x (foundation hero)

  // ---------------- world ----------------
  terrain(scene);
  const seaMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1, map: rippleTexture(), transparent: true, opacity: 1 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.6; sea.receiveShadow = true; scene.add(sea);
  const wave = chop(scene, 0x67acd0, 170, 52); wave.position.y = -0.45;

  // Kobe (Tarumi / Maiko waterfront), Rokko hills behind; Awaji hills
  const city = kit.city(scene, [-640, -460, -392, 460], { seed: 21, minH: 3, maxH: 26, cell: 13, fill: 0.85 }); city.position.y = 2.3;
  const city2 = kit.city(scene, [-760, -700, -560, -300], { seed: 9, minH: 6, maxH: 40, cell: 16, fill: 0.8 }); city2.position.y = 2.3;
  const rT = rng(4);
  for (let n = 0; n < 160; n++) { const x = AWAJI_SHORE + 30 + rT() * 200, z = -300 + rT() * 600; if (Math.abs(z) < 12) continue; kit.tree(scene, [x, height(x, z) - 0.3, z], 2 + rT() * 1.5); }
  for (let n = 0; n < 90; n++) { const x = -820 + rT() * 200, z = -400 + rT() * 800; kit.tree(scene, [x, height(x, z) - 0.3, z], 2.5 + rT() * 1.5); }
  // waterfront promenade with people on the Kobe side
  const strollers = []; for (let n = 0; n < 40; n++) strollers.push({ p: kit.person(scene, [0, 0, 0], 0.4), z0: -60 + n * 3.1, v: (n % 2 ? 1 : -1) * (0.8 + (n % 3) * 0.2), x: KOBE_SHORE - 6 - (n % 3) });

  // ships in the strait (along Z)
  const ships = [];
  const lanes = [[-300, 7, 0], [-245, -6, 1], [-130, 8, 2], [-60, -7, 3], [30, 6, 0], [100, -8, 4], [160, 7, 1], [255, -6, 2], [305, 8, 3]];
  lanes.forEach(([x, v, k], n) => {
    const g = n % 3 === 1 ? ferry(kit, scene) : containerShip(kit, scene, [0x2f4f6f, 0x7a3b2e, 0x2e6b5a, 0x3a3f47, 0x4f5f8f][k], 26 + (n % 3) * 5);
    g.rotation.y = v > 0 ? -Math.PI / 2 : Math.PI / 2;
    ships.push({ g, x, v, o: n * 137 });
  });
  const hero = containerShip(kit, scene, 0x2f4f6f, 36); hero.rotation.y = -Math.PI / 2;
  const ferry0 = ferry(kit, scene);

  // gulls around the ferry (S0)
  const gulls = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.0, 0.3, 0.32], 0xffffff, [0, 0, 0], { center: true });
    kit.box(g, [0.28, 0.1, 0.16], 0xf2b632, [0.58, 0, 0], { center: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.15; g.add(pv); kit.box(pv, [0.42, 0.05, 1.15], 0xe9edf0, [0, 0, s * 0.58], { center: true }); pv.userData.s = s; return pv; });
    gulls.push({ g, wings, r: 5 + (n % 5) * 1.8, h: 4 + (n % 4) * 1.3, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 });
  }

  // ---------------- naive piers (S1-S4) ----------------
  const piers = [];
  for (let x = KOBE_SHORE + 6, n = 0; x < AWAJI_SHORE - 6; x += 31, n++) {
    const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    kit.box(g, [3.5, 9, 5], 0xcfc8bb, [0, -4, 0]);
    kit.box(g, [31.2, 1.3, 6.5], 0xb8bec4, [15.5, 5, 0]);
    kit.box(g, [31.2, 0.5, 0.25], 0xe9e5dc, [15.5, 6.3, 3.1]);
    piers.push({ g, n });
  }
  const xLbl = L('X', [-60, 14, 0], 12, { color: '#ff4a2e', stroke: '#ffffff' });
  const honk = B('HONK!', [0, 0, 0], 3.4);
  const lbl1400 = L('1,400 SHIPS A DAY', [-60, 27, 0], 4.6);

  // ---------------- the bridge ----------------
  const steelMat = kit.mat(0x8fa9a2, { unique: true, roughness: 0.7 });
  const trussMat = kit.mat(0xc9d3d1, { unique: true, roughness: 0.7 });
  const cableMat = kit.mat(0x9aa7a8, { unique: true, roughness: 0.5 });
  const SB = (parent, size, pos) => kit.box(parent, size, 0, pos, { material: steelMat });
  const towers = [];
  const TL = TH - 2.5;                                    // tower height above pier cap
  for (const s0 of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s0 * XT, 2.5, 0); scene.add(g);
    for (const s of [-1, 1]) {
      SB(g, [3.0, 24, 1.9], [0, 0, s * LZ]); SB(g, [2.6, TL - 24, 1.7], [0, 24, s * LZ]);
      for (const dx of [-1, 1]) SB(g, [0.3, TL - 2, 0.4], [dx * 1.0, 1, s * (LZ + 0.9)]);       // fluting
      SB(g, [3.2, 1.6, 2.4], [0, TL, s * LZ]);                                                   // saddle
    }
    const struts = [9.2, 22, 34, 45, 52.5];
    for (const y of struts) SB(g, [2.4, 1.6, 2 * LZ], [0, y - 0.8, 0]);
    for (const [y0, y1] of [[0, 9.2], [22, 34], [34, 45]]) for (const s of [-1, 1]) kit.rod(g, [0, y0 + 0.6, s * LZ], [0, y1 - 1.2, -s * LZ], 0.42, 0, { material: steelMat });
    // tuned mass dampers (20 per tower, x-ray beat)
    const tmds = [];
    for (let n = 0; n < 20; n++) { const s = n < 10 ? -1 : 1, k = n % 10; const m = kit.box(g, [1.6, 1.4, 1.2], k % 2 ? 0xff6b3d : 0xf2c14e, [0, 27 + k * 2.4, s * LZ], { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.25 }); m.visible = false; tmds.push(m); }
    const crHold = new THREE.Group(); g.add(crHold); crHold.scale.setScalar(0.22);
    kit.crane(crHold, [0, 0], 8, 26); crHold.visible = false;
    towers.push({ g, s0, tmds, crHold });
  }
  // foundations: steel caisson (80 m = 16 u wide), concrete pier cap
  const caisMat = new THREE.MeshStandardMaterial({ color: 0x7d4a3a, roughness: 0.7, side: THREE.DoubleSide });
  const caissons = [-1, 1].map(s0 => {
    const g = new THREE.Group(); scene.add(g);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 13, 28, 1, true), caisMat); shell.position.y = 6.5; shell.castShadow = true; g.add(shell);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 13, 24, 1, true), caisMat); inner.position.y = 6.5; g.add(inner);
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.6, 8, 28), caisMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 13; g.add(ring);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 1, 28), kit.mat(0xbdb7ad)); fill.castShadow = true; g.add(fill);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 3.6, 28), kit.mat(P.concrete)); cap.position.y = 13 + 1.8; cap.castShadow = cap.receiveShadow = true; g.add(cap);
    g.position.set(s0 * XT, -14, 0);
    return { g, fill, cap, s0 };
  });
  const tugs = [0, 1].map(() => tug(kit, scene));
  const towLines = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x2b2b2b));
  const barge = new THREE.Group(); scene.add(barge);
  kit.box(barge, [16, 2, 8], 0x6b6f75, [0, -1.4, 0]); kit.box(barge, [5, 5, 5], 0xd9d4cb, [-3, 0.6, 0]);
  const chute = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.45, 0x7d848b);
  const lbl80 = L('80 M WIDE', [SX, 12, 0], 4.2);
  const bubbles = []; const rB = rng(55);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35 + rB() * 0.35, 6, 4), kit.mat(0xf2f8fb, { emissive: 0xffffff, emissiveIntensity: 0.3 })); m.visible = false; scene.add(m); bubbles.push({ m, a: rB() * Math.PI * 2, r: 6 + rB() * 4, o: rB() }); }
  const drops = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0xbdb7ad)); m.visible = false; scene.add(m); drops.push({ m, o: n / 30 }); }

  // concept: dashed jump line + span label (S4)
  const dashes = [];
  for (let k = 0; k < 50; k++) { const x = -XT + (k + 0.5) * (2 * XT / 50); const m = kit.box(scene, [4.2, 0.8, 0.8], 0xffffff, [x, DY + 6 * Math.sin(Math.PI * (k + 0.5) / 50), 0], { emissive: 0xffffff, emissiveIntensity: 0.4 }); m.castShadow = false; dashes.push(m); }
  const lbl1991 = L('1,991 M', [0, TH + 4, 0], 30);
  const lbl45 = L('4.5 M/S', [SX, 4.2, 0], 1.8);
  const lbl283 = L('283 M', [SX, TH + 7, LZ], 6);
  const buoys = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const g = new THREE.Group(); g.position.set(SX + Math.cos(a) * 10, 0, Math.sin(a) * 10); scene.add(g); kit.box(g, [1.2, 2.2, 1.2], 0xf2b632, [0, -0.6, 0]); kit.box(g, [0.4, 1.2, 0.4], 0xe8402f, [0, 1.6, 0]); buoys.push(g); }
  const streaks = []; const rS = rng(31);
  for (let n = 0; n < 80; n++) { const m = kit.box(scene, [0.3, 0.08, 3 + rS() * 4], 0xf2f8fb, [0, 0, 0]); m.castShadow = false; streaks.push({ m, x: SX - 60 + rS() * 120, o: rS() * 200, y: -0.25 + rS() * 0.15, v: 20 + rS() * 10 }); }

  // pilot rope + helicopter (S9-S10)
  const heli = helicopter(kit, scene); heli.scale.setScalar(0.9);
  const ropeMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const rope = []; for (let k = 0; k < 28; k++) rope.push(kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.13, 0, { material: ropeMat }));

  // main cables (recomputed each frame from the current tower spacing), catwalks, spinning wheels
  const cables = [], catwalks = [];
  for (const s of [-1, 1]) for (let x = -XA; x < XA - 0.1; x += 6) {
    cables.push({ m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.55, 0, { material: cableMat }), x, s });
    catwalks.push({ m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.1, 0x6f777f), x, s });
  }
  const anchorages = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * (XA + 9), 2, 0); scene.add(g); kit.box(g, [20, 20, 22], P.concrete, [0, 0, 0]); kit.box(g, [21, 2, 23], 0xc9c3b8, [0, 20, 0]); return g; });
  const wheels = [];
  for (let n = 0; n < 4; n++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.24, 6, 14), kit.mat(0xf2b632, { emissive: 0xf2a400, emissiveIntensity: 0.4 })); scene.add(w); wheels.push({ w, s: n % 2 ? 1 : -1, ph: n * 0.37 }); }
  const lbl300k = L('300,000 KM OF WIRE', [0, 0, 0], 2.4);

  // deck: each segment has a flat plate (naive) and an open truss (final)
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.85 });
  const plateMat = kit.mat(0xb8bec4, { unique: true });
  const segs = [], SEG = 8;
  for (let x = -XA; x < XA - 0.1; x += SEG) {
    const g = new THREE.Group(); g.position.set(x + SEG / 2, DY, 0); scene.add(g);
    const plate = new THREE.Group(); g.add(plate);
    kit.box(plate, [SEG + 0.05, 1.0, DW], 0, [0, -1.0, 0], { material: plateMat });
    kit.box(plate, [SEG + 0.05, 0.12, DW - 0.4], 0, [0, 0, 0], { material: roadMat });
    const truss = new THREE.Group(); g.add(truss);
    kit.box(truss, [SEG + 0.05, 0.35, DW], 0, [0, -0.35, 0], { material: roadMat });
    const hD = DY - DB;
    for (const s of [-1, 1]) {
      const z = s * (DW / 2 - 0.1);
      kit.box(truss, [SEG + 0.05, 0.4, 0.4], 0, [0, -0.6, z], { material: trussMat });
      kit.box(truss, [SEG + 0.05, 0.4, 0.4], 0, [0, -hD, z], { material: trussMat });
      kit.box(truss, [0.3, hD - 0.4, 0.3], 0, [-SEG / 2, -hD, z], { material: trussMat });
      kit.rod(truss, [-SEG / 2, -hD + 0.2, z], [SEG / 2, -0.6, z], 0.15, 0, { material: trussMat });
      kit.box(truss, [SEG + 0.05, 0.55, 0.1], 0xe9e5dc, [0, 0, s * (DW / 2 - 0.05)]);
    }
    for (const s of [-1, 1]) kit.rod(truss, [-SEG / 2, -hD + 0.1, s * (DW / 2 - 0.2)], [SEG / 2, -hD + 0.1, -s * (DW / 2 - 0.2)], 0.12, 0, { material: trussMat });
    kit.box(truss, [SEG + 0.05, 0.9, 0.14], 0xff6b3d, [0, -hD - 0.9, 0]);                               // vertical stabilizer (fin)
    truss.visible = false;
    const xc = x + SEG / 2;
    const dT = Math.min(Math.abs(xc + XT), Math.abs(xc - XT));
    segs.push({ g, plate, truss, xc, appear: 0.1 + dT / 200 * 0.8, swapAt: 0.2 + Math.abs(xc + 60) / 260 * 0.9, fly: Math.abs(xc) / XT });
  }
  const approach = new THREE.Group(); scene.add(approach);
  for (const s of [-1, 1]) {
    kit.box(approach, [80, 0.5, DW], 0, [s * (XA + 40), DY - 0.5, 0], { material: roadMat });
    for (let x = XA + 22; x < XA + 80; x += 18) kit.box(approach, [2, DY - 2.5, 4], P.concrete, [s * x, 2, 0]);
  }
  const sus = [];
  for (const s of [-1, 1]) for (let x = -XA + 4; x < XA - 2; x += 8) {
    if (Math.abs(Math.abs(x) - XT) < 3) continue;
    const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0x5a6266); m.castShadow = false; sus.push({ m, x, s });
  }
  const deckCars = [];
  const LANES = [-2.5, -1.0, 1.0, 2.5];
  for (let n = 0; n < 70; n++) { const c = miniCar(kit, scene, P.cars[n % 7]); const lane = LANES[n % 4]; deckCars.push({ c, lane, x0: (n * 41.3) % 840, v: lane > 0 ? 13 + (n % 3) * 2 : -(13 + (n % 3) * 2) }); }
  const wind = []; const rW = rng(12);
  for (let n = 0; n < 70; n++) { const m = kit.box(scene, [0.14, 0.14, 7 + rW() * 7], 0xffffff, [0, 0, 0], { emissive: 0xffffff, emissiveIntensity: 0.5 }); m.castShadow = false; wind.push({ m, x: -90 + rW() * 150, y: DB - 3 + rW() * 14, o: rW() * 300, v: 60 + rW() * 30 }); }
  const lbl80ms = L('80 M/S WINDS', [12, DY + 12, 0], 5);
  const lblTruss = L('OPEN TRUSS + FIN', [4, DY + 1.5, 0], 3.0);
  const lbl20 = L('20 DAMPERS PER TOWER', [SX, TH + 4.5, 0], 2.8);

  // quake flashback (S15-S17)
  const lbl1995 = L('1995', [-120, TH - 6, 0], 12);
  const lbl1m = L('+1 M', [-110, DY + 20, 0], 13);
  const arrows = [];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 3), kit.mat(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.5 })); m.rotation.z = -s * Math.PI / 2; scene.add(m); arrows.push({ m, s }); }
  const extra = kit.box(scene, [0.7, 0.06, DW - 0.3], 0xf2c14e, [0, DY + 0.01, 0], { unique: true, emissive: 0xf2c14e, emissiveIntensity: 0.5 }); extra.visible = false;

  // Gus + the cars he blocks (S18), finale
  const gus = kit.pigeon(scene, 0.6); gus.visible = false;
  const bubMine = B('MINE!', [0, 0, 0], 1.1);
  const bubHonk = B('BEEP!', [0, 0, 0], 0.9);
  const blocked = [0, 1, 2].map(n => miniCar(kit, scene, [0x4f8fd6, 0xe86a5c, 0xffffff][n]));
  const bubNext = B('Next?', [0, 0, 0], 1.3);
  const lbl85 = L('READY FOR M 8.5', [0, 0, 0], 4.2);
  const lbl1998 = L('OPEN 1998', [0, 0, 0], 3.4);
  const title = L('AKASHI KAIKYO BRIDGE', [-40, TH + 16, 0], 15);
  const sub = L('Kobe · 1998', [-40, TH - 1, 0], 10);
  // deck lights for the finale
  const lampMat = kit.mat(0xfff2c0, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  const lamps = []; for (const s of [-1, 1]) for (let x = -XA + 6; x < XA; x += 12) { const m = kit.box(scene, [0.5, 0.5, 0.5], 0, [x, DY + 0.5, s * (DW / 2 - 0.05)], { material: lampMat }); m.castShadow = false; lamps.push(m); }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showL = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const ferryAt = t => V3(-250 + 9 * t, 0.25 * Math.sin(t * 2.2), 70);
  const SHIP_X = -60;
  const heroZ = t => t < T0(4) + 0.6 ? lerp(-190, -26, prog(t, T0(2) - 0.6, T0(3) + 1.4 - T0(2) + 0.6, ease.out)) : lerp(-26, 160, prog(t, T0(4) + 0.6, D(4) + 2, ease.in));
  const pierOn = t => t >= T0(1) && t < T0(4) + 0.6;
  const towerK = t => t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 0.3, 1.4, ease.out) : t >= T0(8) && t < T0(9) ? lerp(0.04, 1, prog(t, T0(8), D(8) - 0.5, ease.inOut)) : t >= T0(9) ? 1 : 0;
  const xtNow = t => XT + 1.8 * prog(t, T0(16) + 1.2, 1.6, ease.inOut);
  const quake = t => t >= T0(16) + 0.9 && t < T0(16) + 3.4 ? Math.sin(clamp((t - T0(16) - 0.9) / 2.5) * Math.PI) : 0;
  const flashback = t => t >= T0(15) && t < T0(17);
  const deckOn = t => t >= T0(12) && !flashback(t);
  const segVisible = (sg, t) => {
    if (t < T0(12)) return 0;
    if (flashback(t)) return 0;
    if (t >= T0(17) && t < T0(18)) return prog(t, T0(17) + 0.3 + sg.fly * 2.2, 0.5, ease.out);
    return prog(t, T0(12) + sg.appear, 0.35, ease.out);
  };
  const flutterAmp = t => t < T0(12) ? 0 : t < T0(13) + 0.2 ? 0.42 * prog(t, T0(12) + 0.3, 1.2) : 0;
  const isTruss = (sg, t) => t >= T0(13) + sg.swapAt;
  const segRot = (sg, t) => { if (Math.abs(sg.xc) >= XT || isTruss(sg, t)) return 0; return flutterAmp(t) * Math.sin(t * 4.2 - sg.xc * 0.035) * Math.cos(Math.PI * sg.xc / (2 * XT)); };
  const wheelP = (w, t) => { const x = lerp(-330, 330, 0.5 - 0.5 * Math.cos((t - T0(11)) * 0.35 + w.ph * 6 + 2.4)); return V3(x, cableY(x) + 1.2, w.s * CZ); };
  const heliP = t => {
    const top = TH + 12;
    if (t < T0(10)) { const k = prog(t, T0(9) - 0.3, D(9) + 0.3, ease.out); return V3(SX + lerp(-30, 4, k), top + Math.sin(t * 3) * 0.3, CZ + lerp(14, 0, k)); }
    const k = prog(t, T0(10) + 0.1, D(10) - 0.2, ease.inOut);
    return V3(lerp(SX + 4, XT, k), top + Math.sin(t * 3) * 0.3 - 4 * Math.sin(k * Math.PI) * 0, CZ);
  };
  const gusLand = () => T0(18) + 1.0;
  const gusP = t => { const k = prog(t, T0(18) - 0.05, gusLand() - T0(18) + 0.05, ease.out); return V3(lerp(-14, 0, k), DY + lerp(9, 0.05, k), lerp(9, 1.0, k)); };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gk);
    const fx = t < T0(1) ? ferryAt(t).x : t < T0(4) ? SHIP_X : t < T0(5) ? 0 : t < T0(9) ? SX : t < T0(12) ? 0 : t < T0(15) ? SX + 120 : t < T0(19) ? -60 : 0;
    focusSun(fx, 0);
    rippleTexture().offset.set(t * 0.05, -t * 0.11 - (t >= T0(5) && t < T0(6) ? (t - T0(5)) * 0.3 : 0));

    // sea transparency for the underwater caisson beat
    const xr = t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 0.7, 0.5) * (1 - prog(t, T1(7) - 0.25, 0.25)) : 0;
    seaMat.opacity = 1 - 0.5 * xr; seaMat.depthWrite = xr < 0.3;

    // ferry, ships, gulls, people
    const fp = ferryAt(t); ferry0.position.copy(fp); ferry0.rotation.z = 0.05 * Math.sin(t * 1.7); ferry0.rotation.x = 0.06 * Math.sin(t * 2.3 + 1); ferry0.visible = t < T0(2);
    ships.forEach(s => {
      let z = -520 + (((s.o + s.v * t) % 1040) + 1040) % 1040;
      if (pierOn(t)) z = s.v > 0 ? Math.min(z, -22 - (s.o % 3) * 26) : Math.max(z, 22 + (s.o % 3) * 26);
      s.g.position.set(s.x, 0.15 * Math.sin(t * 1.5 + s.o), z); s.g.rotation.z = 0.03 * Math.sin(t * 1.2 + s.o);
    });
    hero.visible = t >= T0(2) - 0.6 && t < T0(5); hero.position.set(SHIP_X, 0.15 * Math.sin(t * 1.5), heroZ(t));
    strollers.forEach(s => { const z = -60 + (((s.z0 + 60 + s.v * t) % 124) + 124) % 124; s.p.position.set(s.x, height(s.x, z), z); s.p.rotation.y = s.v > 0 ? 0 : Math.PI; });
    gulls.forEach(g => {
      g.g.visible = t < T0(1) + 0.5; if (!g.g.visible) return;
      const a = t * g.w + g.ph;
      g.g.position.set(fp.x + 3 + Math.cos(a) * g.r, g.h + Math.sin(t * 2 + g.ph) * 0.7, fp.z + Math.sin(a) * g.r);
      g.g.rotation.y = -a - Math.sign(g.w) * Math.PI / 2; g.wings.forEach(w => (w.rotation.x = Math.sin(t * 13 + g.ph) * 0.7 * w.userData.s));
    });
    const seaAt = t < T0(1) ? [fp.x + 6, fp.z - 6] : t < T0(2) ? [lerp(-320, -150, (t - T0(1)) / D(1)) + 30, 16] : t < T0(4) ? [SHIP_X, heroZ(t) + 6] : t >= T0(5) && t < T0(7) + 0.7 ? [SX, 20] : t >= T0(9) && t < T0(11) ? [heliP(t).x, 20] : t >= T0(12) && t < T0(14) ? [-30, 20] : null;
    wave.visible = !!seaAt; if (seaAt) { wave.position.x = seaAt[0]; wave.position.z = seaAt[1]; wave.userData.update(t, t < T0(1) ? 1.6 : 1.0, t >= T0(5) && t < T0(6) ? 3 : 0); }

    // S1-S4 piers
    piers.forEach(p => {
      const ap = T0(1) + 0.15 + p.n * 0.09, sink = prog(t, T0(4) + 0.05, 0.8, ease.in);
      p.g.visible = t >= ap && t < T0(4) + 0.9;
      if (p.g.visible) { const k = prog(t, ap, 0.4, ease.back); p.g.position.y = lerp(-12, 0, k) - 14 * sink; }
    });
    showL(lbl1400, t, T0(3) + 0.15, T0(4));
    honk.position.set(SHIP_X + 2, 9.5, heroZ(t) - 10); showL(honk, t, T0(3) + 1.7, T0(4));
    showL(xLbl, t, T0(3) + 2.5, T0(4));

    // towers + foundations
    const xt = xtNow(t);
    towers.forEach(tw => {
      const k = towerK(t);
      tw.g.visible = k > 0.01; tw.g.scale.y = Math.max(0.01, k);
      tw.g.position.x = tw.s0 * xt + (quake(t) ? Math.sin(t * 40 + tw.s0) * 0.25 * quake(t) : 0);
      const sway = t >= T0(14) && t < T0(15) ? 0.03 * Math.sin((t - T0(14)) * 3.2) : 0;
      tw.g.rotation.z = sway;
      tw.tmds.forEach((m, n) => { m.visible = t >= T0(14) + 0.5 + (n % 10) * 0.06 && t < T0(15); m.position.x = -sway * 60 * (0.4 + (n % 10) / 10); });
      tw.crHold.visible = t >= T0(8) && t < T0(9) + 0.05;
      if (tw.crHold.visible) { tw.crHold.position.y = TL; tw.crHold.scale.y = 0.22 / Math.max(0.05, k); tw.crHold.rotation.y = t * 0.8; }
    });
    const xray = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.4) : 0;
    if (steelMat.transparent !== (xray > 0)) { steelMat.transparent = xray > 0; steelMat.needsUpdate = true; } steelMat.opacity = 1 - 0.72 * xray; steelMat.depthWrite = xray < 0.5;
    caissons.forEach(c => {
      c.g.position.x = c.s0 * xt;
      // hero (Kobe) caisson is towed in and sunk in S6-S7; the other one just appears
      if (c.s0 < 0) {
        const tow = prog(t, T0(6) - 0.3, 1.6, ease.out), sink = prog(t, T0(7) + 0.9, 1.5, ease.inOut);
        c.g.visible = t >= T0(6) - 0.3;
        c.g.position.y = lerp(-8.5, -14, sink); c.g.position.z = t < T0(8) ? lerp(70, 0, tow) : 0;
      } else c.g.visible = t >= T0(8);
      const pour = c.s0 < 0 ? prog(t, T0(7) + 2.5, D(7) - 2.6, ease.inOut) : 1;
      const fillH = t >= T0(8) ? 13 : 13 * pour;
      c.fill.visible = fillH > 0.05; c.fill.scale.y = Math.max(0.01, fillH); c.fill.position.y = fillH / 2;
      c.cap.visible = t >= T0(8) || (t >= T0(4) && t < T0(5));
    });
    const cg = caissons[0].g.position;
    tugs.forEach((tg, n) => { const on = t >= T0(6) - 0.3 && t < T0(7) + 1.2; tg.visible = on; tg.position.set(cg.x + (n ? 7 : -7), 0.1 * Math.sin(t * 2 + n), cg.z - 22); tg.rotation.y = Math.PI / 2 + (n ? -0.25 : 0.25); towLines[n].visible = on; if (on) setRod(towLines[n], V3(cg.x + (n ? 5 : -5), 0.3, cg.z - 7), V3(tg.position.x, 0.4, tg.position.z + 3)); });
    const pouring = t >= T0(7) + 2.4 && t < T0(8);
    barge.visible = t >= T0(7) + 1.8 && t < T0(8); barge.position.set(SX + 16, 0.1 * Math.sin(t * 1.6), 10);
    const cgp = caissons[0].g.position, bOn = t >= T0(7) + 0.6 && t < T0(8);
    bubbles.forEach(b => { b.m.visible = bOn; if (!bOn) return; const u = ((t * 0.5 + b.o) % 1); b.m.position.set(cgp.x + Math.cos(b.a + t * 0.4) * b.r, cgp.y + 2 + u * 14, cgp.z + Math.sin(b.a + t * 0.4) * b.r); });
    drops.forEach(d => { d.m.visible = pouring; if (!pouring) return; const u = ((t * 1.3 + d.o) % 1); d.m.position.set(SX + lerp(2, 0, u) + Math.sin(d.o * 40) * 1.5, lerp(0.5, -12 + 13 * prog(t, T0(7) + 2.5, D(7) - 2.6), u), lerp(2, 0, u) + Math.cos(d.o * 40) * 1.5); d.m.rotation.set(t * 3 + d.o, t * 2, 0); });
    chute.visible = pouring; if (pouring) setRod(chute, V3(SX + 13, 5.6, 10), V3(SX + 2, 0.5, 2));
    showL(lbl80, t, (at(/^80$/, T0(7)) ?? T0(7) + 0.9), T0(8));

    // S4 concept
    dashes.forEach((m, n) => { const a = T0(4) + 1.2 + n * 0.02; m.visible = t >= a && t < T0(5); });
    showL(lbl1991, t, (at(/^1$/, T0(4)) ?? T0(4) + 1.5), T0(5));
    // S5 currents
    streaks.forEach(s => { s.m.visible = t >= T0(5) && t < T0(6); if (s.m.visible) s.m.position.set(s.x, s.y, -70 + ((s.o + t * s.v) % 140)); });
    buoys.forEach((b, n) => { b.visible = t >= T0(5) && t < T0(7) + 0.9; b.position.y = 0.25 * Math.sin(t * 2.6 + n); b.rotation.z = 0.15 * Math.sin(t * 2 + n); });
    showL(lbl45, t, (at(/^4$/, T0(5)) ?? T0(5) + 2.5), T0(6));
    showL(lbl283, t, (at(/^283/, T0(8)) ?? T0(8) + 1.6), T0(9));

    // S9-S10 helicopter + pilot rope
    heli.visible = t >= T0(9) - 0.3 && t < T0(11);
    const hp = heliP(t); heli.position.copy(hp); heli.rotation.z = t >= T0(10) && t < T1(10) - 0.3 ? -0.15 : 0; heli.userData.spin(t);
    const ropeOn = t >= T0(9) + 0.3 && t < T0(11) + 0.6;
    const A = V3(-xt, TH + 0.8, CZ), H = t < T1(10) - 0.15 ? hp.clone().add(V3(0, -1.6, 0)) : V3(xt, TH + 0.8, CZ);
    const span = A.distanceTo(H), sag = t < T1(10) - 0.15 ? 0.1 * span : (TH - CABLE_LOW_ROPE);
    rope.forEach((m, k) => {
      m.visible = ropeOn && span > 1; if (!m.visible) return;
      const p = s => { const v = A.clone().lerp(H, s); v.y -= sag * 4 * s * (1 - s); return v; };
      setRod(m, p(k / rope.length), p((k + 1) / rope.length));
    });

    // S11 cables
    const cabOn = t >= T0(11) && !flashback(t) && !(t >= T0(17) && t < T0(17) + 0.3);
    const thick = t < T0(11) ? 0.2 : lerp(0.2, 1, prog(t, T0(11) + 0.3, D(11) - 0.4, ease.inOut));
    cables.forEach(c => { c.m.visible = cabOn; if (cabOn) { setRod(c.m, V3(c.x, cableY(c.x, xt), c.s * CZ), V3(c.x + 6, cableY(c.x + 6, xt), c.s * CZ)); c.m.scale.x = c.m.scale.z = thick; } });
    catwalks.forEach(c => { c.m.visible = t >= T0(11) && t < T0(12); if (c.m.visible) setRod(c.m, V3(c.x, cableY(c.x) - 1.5, c.s * CZ), V3(c.x + 6, cableY(c.x + 6) - 1.5, c.s * CZ)); });
    anchorages.forEach(a => (a.visible = t >= T0(9)));
    wheels.forEach(w => { w.w.visible = t >= T0(11) && t < T0(12); w.w.position.copy(wheelP(w, t)); w.w.rotation.y = Math.PI / 2; w.w.rotation.x = t * 9; });
    { const w = wheelP(wheels[1], t); lbl300k.position.set(w.x + 1.5, w.y + 2.4, w.z); }
    showL(lbl300k, t, (at(/^300/, T0(11)) ?? T0(11) + 2.5), T1(11) - 0.15);

    // S12+ deck
    segs.forEach(sg => {
      const k = segVisible(sg, t);
      sg.g.visible = k > 0.001; if (!sg.g.visible) return;
      if (t >= T0(17) && t < T0(18)) { sg.g.scale.set(1, 1, 1); sg.g.position.y = DY + 30 * (1 - k); }
      else { sg.g.scale.set(Math.max(0.01, k), 1, 1); sg.g.position.y = DY; }
      const tr = isTruss(sg, t); sg.truss.visible = tr; sg.plate.visible = !tr;
      sg.g.rotation.x = segRot(sg, t);
    });
    approach.visible = deckOn(t);
    sus.forEach(s => {
      const sg = segs[Math.min(segs.length - 1, Math.floor((s.x + XA) / SEG))];
      const k = segVisible(sg, t);
      s.m.visible = cabOn && k > 0.98; if (!s.m.visible) return;
      const r = segRot(sg, t);
      setRod(s.m, V3(s.x, DY + Math.sin(r) * s.s * DW / 2 + 0.2, s.s * (DW / 2 - 0.2) * Math.cos(r)), V3(s.x, cableY(s.x, xt), s.s * CZ));
    });
    const carsOn = (t >= T0(13) + 1.2 && t < T0(15)) || t >= T0(18);
    deckCars.forEach(c => {
      c.c.visible = carsOn; if (!carsOn) return;
      const x = -XA - 40 + (((c.x0 + c.v * t) % 860) + 860) % 860;
      if (t >= T0(18) && t < T0(19) && c.lane === 1.0 && Math.abs(x) < 40) { c.c.visible = false; return; }
      c.c.position.set(x, DY + 0.02, c.lane); c.c.rotation.y = c.v > 0 ? 0 : Math.PI;
    });
    wind.forEach(w => { w.m.visible = t >= T0(12) && t < T0(14); if (w.m.visible) w.m.position.set(w.x, w.y, -70 + ((w.o + t * w.v) % 140)); });
    showL(lbl80ms, t, (at(/^80$/, T0(12)) ?? T0(12) + 0.8), T0(13));
    showL(lblTruss, t, T0(13) + 1.6, T0(14));
    showL(lbl20, t, (at(/^20$/, T0(14)) ?? T0(14) + 2), T0(15));

    // S15-S17 quake flashback
    showL(lbl1995, t, (at(/^1995/, T0(16)) ?? T0(16) + 0.2), T0(17));
    arrows.forEach(a => { const on = t >= T0(16) + 1.2 && t < T0(17) + 0.5; a.m.visible = on; if (on) { a.m.position.set(a.s * (xt + 14), 12, 0); a.m.scale.setScalar(1.8 + 0.5 * Math.sin(t * 8)); } });
    showL(lbl1m, t, (at(/^one$/i, T0(17)) ?? T0(17) + 1.5), T0(18));
    extra.visible = t >= T0(17) + 2.6; extra.material.emissiveIntensity = 0.3 + 0.4 * Math.max(0, Math.sin(t * 5));

    // S18 Gus blocks the extra metre
    let gusOn = false;
    if (t >= T0(18) - 0.05 && t < T0(19)) {
      gusOn = true; gus.position.copy(gusP(t)); gus.rotation.set(0, Math.PI + 0.6 + (t > gusLand() ? Math.sin(t * 3) * 0.3 : 0), 0); gus.userData.flap(t, t < gusLand() - 0.05);
    } else if (t >= T0(21) - 0.05) {
      const k = prog(t, T0(21) - 0.05, 0.9, ease.out);
      gus.position.set(-xt + lerp(-10, 0, k), TH + 1.65 + lerp(7, 0, k), LZ + lerp(8, 0, k)); gus.rotation.set(0, -0.6 + Math.sin(t * 2.5) * 0.25 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      gusOn = true;
    }
    gus.visible = gusOn;
    blocked.forEach((c, n) => {
      c.visible = t >= T0(18) && t < T0(19); if (!c.visible) return;
      const stopX = -1.9 - n * 1.5, x = Math.min(stopX, stopX - 26 + (t - T0(18)) * 16);
      c.position.set(x, DY + 0.02 + (x === stopX ? Math.abs(Math.sin(t * 9 + n)) * 0.02 : 0), 1.0);
    });
    bubMine.position.set(gus.position.x + 0.1, gus.position.y + 1.2, gus.position.z); showL(bubMine, t, gusLand() + 1.7, T0(19));
    bubHonk.position.set(-2.4, DY + 1.0, 1.0); showL(bubHonk, t, gusLand() + 0.2, gusLand() + 1.6);
    bubNext.position.set(-xt - 0.2, TH + 3.6, LZ); showL(bubNext, t, T0(21) + 0.7, 1e9);

    // S19-S20 finale
    if (t >= T0(19) && t < T0(20)) { const f = finCam(clamp((t - T0(19)) / (T0(20) - T0(19)))); lbl85.position.set(f.look[0], f.look[1] + 7.5, f.look[2]); lbl1998.position.set(f.look[0], f.look[1] + 2.8, f.look[2]); }
    showL(lbl85, t, (at(/^8$/, T0(19)) ?? T0(19) + 2), T0(20));
    showL(lbl1998, t, (at(/^1998/, T0(19)) ?? T0(19) + 4), T0(20));
    lampMat.emissiveIntensity = t >= T0(19) ? 1.2 * prog(t, T0(19) + 0.3, 1.2) : 0; lamps.forEach(m => (m.visible = (t >= T0(13) && t < T0(15)) || t >= T0(18)));
    showL(title, t, T0(20) + 0.6, T0(21));
    showL(sub, t, T0(20) + 1.2, T0(21));
  });
  const CABLE_LOW_ROPE = 22;

  const finCam = u => { const x = lerp(-170, -40, u); return { pos: [x, DY + 4 + 3 * u, 13 - 2 * u], look: [x + 30, DY + 3, 0] }; };
  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.15, drift: 0.3 }));
  dir.shake = t => { const q = quake(t); return q ? [Math.sin(t * 53) * 0.9 * q, Math.sin(t * 61 + 1) * 0.7 * q, Math.sin(t * 47 + 2) * 0.9 * q] : [0, 0, 0]; };
  dir.follow(0, (t, u) => { const f = ferryAt(t), a = lerp(-0.1, 1.6, u), r = lerp(15, 11, u); return { pos: [f.x + Math.cos(a) * r, 3.2 + 1.6 * u, f.z + Math.sin(a) * r], look: [f.x - 1, 2.2, f.z] }; })
    .follow(T0(1), (t, u) => { const x = lerp(-340, -70, u); return { pos: [x, 9 + 2 * u, 20 - 4 * u], look: [x + 36, 3, -2] }; })
    .follow(T0(3), (t, u) => { const z = heroZ(t), a = lerp(-0.7, 0.75, u), r = lerp(27, 21, u); return { pos: [SHIP_X + Math.cos(a) * r, lerp(9, 13, u), z + Math.sin(a) * r], look: [SHIP_X - 2, 6, z + 18] }; })
    .follow(T0(4), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-222, -150, k), lerp(5, 36, k), lerp(24, 80, k)], look: [lerp(-199, -20, k), lerp(2.5 + (TH - 2.5) * towerK(t) * 0.7, 30, k), 0] }; })
    .follow(T0(5), (t, u) => { const a = lerp(-0.3, 2.0, u), r = lerp(17, 12, u); return { pos: [SX + Math.cos(a) * r, lerp(3.5, 5, u), Math.sin(a) * r], look: [SX, 0.5, 0] }; })
    .follow(T0(6), (t, u) => { const c = caissons[0].g.position, a = lerp(0.3, 3.9, u), r = lerp(27, 17, u), h = lerp(15, 9, u); return { pos: [c.x + Math.sin(a) * r, h, c.z + Math.cos(a) * r], look: [c.x, -5, c.z] }; })
    .follow(T0(8), (t, u) => { const top = 2.5 + (TH - 2.5) * towerK(t), a = lerp(0.1, 2.0, u), r = lerp(30, 24, u); return { pos: [SX + Math.sin(a) * r, Math.max(5, top - 4), Math.cos(a) * r], look: [SX, top + 3, 0] }; })
    .follow(T0(10), (t, u) => { const h = heliP(t); const a = lerp(2.7, 1.0, u); return { pos: [h.x + Math.cos(a) * 21, h.y + 3, h.z + Math.sin(a) * 21], look: [h.x + 2, h.y - 3, h.z] }; })
    .follow(T0(11), (t, u) => { const w = wheelP(wheels[1], t), a = lerp(-1.5, 0.9, u), r = lerp(11, 8.5, u); return { pos: [w.x + Math.sin(a) * r, w.y + 4, w.z + Math.cos(a) * r], look: [w.x + 2, w.y - 1, w.z] }; })
    .follow(T0(12), (t, u) => { if (t < T0(13)) { const k = prog(t, T0(12), D(12) + 0.12, ease.linear); return { pos: [lerp(-56, -26, k), lerp(23, 21, k), lerp(26, 22, k)], look: [lerp(-14, 16, k), DY, 0] }; } const k = prog(t, T0(13), T0(14) - T0(13), ease.cruise); return { pos: [lerp(-26, -22, k), lerp(21, 8, k), lerp(22, 13, k)], look: [lerp(16, 24, k), lerp(DY, DB, k), 0] }; })
    .add({ t0: T0(14), from: { pos: [SX + 34, 36, 14], look: [SX, 41, 0] }, to: { pos: [SX + 26, 46, -10], look: [SX, 45, 0] }, drift: 0.2, push: 0.05 })
    .add({ t0: T0(15), from: { pos: [-268, 12, 72], look: [-175, 28, 0] }, to: { pos: [-248, 22, 58], look: [-150, 27, 0] }, drift: 0.6, push: 0.1 })
    .follow(T0(17), (t, u) => { const x = lerp(-150, -40, u); return { pos: [x, DY + 9 - 3 * u, 16], look: [x + 30, DY, 0] }; })
    .follow(T0(18), (t, u) => { const g = gusP(t); return { pos: [lerp(-7.5, -5.2, u), DY + lerp(2.4, 1.8, u), lerp(3.3, 2.8, u)], look: [lerp(g.x, -0.8, 0.6), DY + 0.6, 0.6] }; })
    .follow(T0(19), (t, u) => finCam(u))
    .add({ t0: T0(20), from: { pos: [SX - 70, 20, 80], look: [SX + 40, 34, 0] }, to: { pos: [SX + 60, 26, 96], look: [SX + 150, 38, 0] }, ease: ease.inOut, drift: 0.15, push: 0 })
    .follow(T0(21), (t, u) => { const a = 0.2 + 2.6 * u, r = lerp(10, 8, u); return { pos: [-XT - 0.6 + Math.sin(a) * r, TH + 5 - 0.6 * u, LZ + Math.cos(a) * r], look: [-XT - 0.6, TH + 2.4, LZ] }; });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), at(/^1$/, T0(3)), at(/^1$/, T0(4)), at(/^4$/, T0(5)), T0(6), at(/^80$/, T0(7)), at(/^283/, T0(8)), T0(9), at(/^300/, T0(11)), at(/^80$/, T0(12)), at(/^20$/, T0(14)), at(/^1995/, T0(16)), at(/^one$/i, T0(17)), at(/^8$/, T0(19)), T0(20) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.15, T0(3) + 1.7, T0(3) + 2.5, T0(7) + 0.9, T0(11) + 2.5, T0(13) + 1.6, T0(16) + 0.2, T0(17) + 1.5, gusLand() + 1.7, T0(19) + 2, T0(20) + 0.6, T0(21) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 2.4, type: 'thud' }, { t: T0(16) + 1.0, type: 'thud' }, { t: gusLand(), type: 'thud' }, { t: T1(8) - 0.4, type: 'ding' }, { t: T1(10) - 0.2, type: 'ding' }, { t: T0(13) + 1.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`akashi: ${segs.length} deck segments, ${sus.length} suspenders, ${cables.length} cable segs`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
