// Burj Al Arab — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = along Jumeirah Beach, z = out to sea (+z). Shoreline at z = 0. 1 unit ≈ 1.67 m for the big stuff
// (K = 0.6: 321 m tower -> 193 units, 280 m offshore -> island at z = 200 measured to the tower).
import { instBoxes, palm, dhow, boat, umbrella, qb, stripGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 520; scene.fog.far = 2100;

  const SAND = 0xecd8a6, WET = 0xd8c08a, ASPH = 0x5f6368;
  const ZI = 200, IR = 48, IT = 4;           // island centre, radius, top height
  const BZ = -10;                             // tower position while it is still on the beach
  const ROADZ = -95;

  // ---------------- world: Jumeirah Beach ----------------
  const water = kit.water(scene, [4000, 4000], [0, -0.6, 1000]);
  water.material = mk(P.water, { roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  kit.plane(scene, [4000, 1600], SAND, [0, 0, -800]);
  kit.box(scene, [4000, 0.3, 6], WET, [0, -0.25, 1]);
  kit.plane(scene, [4000, 16], ASPH, [0, 0.05, ROADZ]);
  kit.plane(scene, [4000, 5], 0xd8cdb8, [0, 0.06, ROADZ + 11]);
  const dash = []; for (let x = -800; x < 800; x += 9) dash.push({ p: [x, 0.08, ROADZ], s: [4, 0.02, 0.3] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  kit.city(scene, [-900, -700, 900, -135], { seed: 4, minH: 14, maxH: 110, cell: 42, fill: 0.75 });
  // Jumeirah Beach Hotel style wave building next door
  for (let i = 0; i <= 22; i++) {
    const h = 18 + 62 * Math.sin(Math.PI * i / 22), x = 270 + i * 5.2;
    kit.box(scene, [5, h, 26], i % 2 ? 0xe9eef2 : 0x8fb8d6, [x, 0, -55]);
  }
  const rp = rng(9);
  for (let x = -420; x <= 420; x += 14) for (const z of [ROADZ + 14, ROADZ - 13]) palm(kit, scene, [x + rp() * 4, 0, z], 1.1 + rp() * 0.3, rp() * 6);
  const umbrellas = [];
  for (let n = 0; n < 40; n++) {
    let x = -300 + rp() * 600; if (Math.abs(x) < 50) x += Math.sign(x || 1) * 50;
    umbrellas.push(umbrella(kit, scene, [x, -60 + rp() * 14], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff][n % 4]));
  }
  // beach walkers along the waterline
  const walkers = kit.crowd(scene, 80, [-300, -9, 300, -3], 0, 3);
  walkers.forEach((p, n) => { p.userData.x0 = p.position.x; p.userData.v = (n % 2 ? 1 : -1) * (1 + (n % 5) * 0.25); });
  // traffic on the coast road
  const cars = [];
  for (const [lz, d] of [[ROADZ - 4, 1], [ROADZ + 4, -1]]) for (let n = 0; n < 16; n++)
    cars.push({ g: kit.car(scene, [0, 0, lz], P.cars[(n * 3 + (d > 0 ? 0 : 2)) % 7], d > 0 ? 0 : Math.PI), d, x0: n * 53 + (d > 0 ? 0 : 23), v: 15 + (n % 3) * 3 });
  // boats and dhows on the sea
  const boats = [];
  for (let n = 0; n < 8; n++) boats.push({ g: boat(kit, scene, [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3]), z: [60, 95, 130, 290, 330, 380, 120, 260][n], v: [12, -10, 9, -11, 8, 10, -13, 7][n], x0: n * 97 });
  const dhows = [];
  for (let n = 0; n < 4; n++) dhows.push({ g: dhow(kit, scene, 1), z: [45, 150, 320, 410][n], v: [6, -4, 5, -3][n], x0: [-60, 120, -200, 80][n] });

  // foam / wave crests on the water (texture for moving cameras)
  const foamL = [], rf = rng(55);
  for (let n = 0; n < 2600; n++) {
    const x = -450 + rf() * 900, z = 6 + Math.pow(rf(), 1.3) * 480;
    if (Math.hypot(x, z - ZI) < IR + 9) continue;
    foamL.push({ p: [x, -0.5, z], s: [2 + rf() * 4, 0.12, 0.35 + rf() * 0.4], r: (rf() - 0.5) * 0.3 });
  }
  const foam = instBoxes(scene, kit.mat(0xe8f6fb), foamL, false);
  on(t => { foam.position.set(Math.sin(t * 0.9) * 1.6, 0, Math.cos(t * 0.7) * 1.2); });

  // ---------------- naive version: a glass box on the beach ----------------
  const boxH = 110;
  function glassBox(x) {
    const g = new THREE.Group(); g.position.set(x, 0, -25); scene.add(g);
    kit.box(g, [34, boxH, 24], 0x8fb8d6, [0, 0, 0], { roughness: 0.3 });
    for (let y = 4; y < boxH; y += 4) kit.box(g, [34.4, 0.8, 24.4], 0xeef2f4, [0, y, 0]);
    kit.box(g, [36, 2, 26], 0xdfe3e6, [0, boxH, 0]);
    return g;
  }
  const myBox = glassBox(0); myBox.visible = false;
  const clones = [-195, -130, -65, 65, 130, 195].map(x => { const g = glassBox(x); g.visible = false; return g; });
  const yawn = kit.bubble(scene, 'Yawn…', [65, 62, -12], 10); yawn.visible = false;

  // ---------------- the island ----------------
  const island = new THREE.Group(); island.position.set(0, 0, ZI); scene.add(island);
  const islandMat = mk(SAND);
  const iBody = new THREE.Mesh(new THREE.CylinderGeometry(IR, IR + 4, IT + 0.8, 40), islandMat); iBody.position.y = (IT + 0.8) / 2 - 0.8; iBody.castShadow = iBody.receiveShadow = true; island.add(iBody);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(IR - 7, IR - 7, 0.3, 40), kit.mat(0xe9e2d4)); plaza.position.y = IT + 0.15; plaza.receiveShadow = true; island.add(plaza);
  const ip = rng(31);
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; palm(kit, island, [Math.sin(a) * (IR - 4), IT, Math.cos(a) * (IR - 4)], 1.0 + ip() * 0.3, k); }
  island.visible = false;
  // armour: hollow concrete units around the edge
  const arm = [], ra = rng(77);
  for (let L = 0; L < 2; L++) for (let k = 0; k < 120; k++) {
    const a = k / 120 * Math.PI * 2 + L * 0.03, r = IR + 3 + L * 2.6 + ra() * 1.2;
    arm.push({ p: [Math.sin(a) * r, -0.3 + (1 - L) * 2.4 + ra() * 0.4, Math.cos(a) * r], s: [1, 1, 1], r: a + ra(), rx: ra() * 1.2, rz: ra() * 0.8 });
  }
  arm.sort((p, q) => Math.atan2(p.p[0], p.p[2]) - Math.atan2(q.p[0], q.p[2]));
  const armour = instBoxes(island, kit.mat(0xc9c4ba), arm, true, new THREE.TorusGeometry(1.25, 0.55, 4, 4));
  armour.count = 0;

  // dredger + sand spray (S7)
  const dredger = new THREE.Group(); dredger.position.set(115, 0, ZI + 35); dredger.rotation.y = Math.PI * 0.92; scene.add(dredger);
  kit.box(dredger, [40, 4, 12], 0xc8553d, [0, -1.5, 0]);
  kit.box(dredger, [40.4, 1, 12.4], 0x2f3a46, [0, 2, 0]);
  kit.box(dredger, [9, 8, 10], 0xf4f1ea, [-13, 2.5, 0]);
  kit.box(dredger, [2.5, 6, 2.5], 0xf2b632, [-13, 10.5, 0]);
  kit.rod(dredger, [8, 3, 0], [20, 8, 0], 0.9, 0x3f4347);
  dredger.visible = false;
  const nozzle = V3(115 - 19, 9, ZI + 33);
  const spray = [], sprayMat = kit.mat(0xe2c68f);
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), sprayMat); m.castShadow = true; scene.add(m); spray.push(m); }

  // waves + splashes (S8)
  const waves = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [26, 0.9, 2.2], 0xf4fbff, [0, -0.6, 0]);
    kit.box(g, [22, 0.5, 1.4], 0xffffff, [0, 0.1, -0.6]);
    const sp = new THREE.Group(); scene.add(sp);
    for (let q = 0; q < 7; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff)); m.userData.d = V3((q - 3) * 0.8, 1.6 + (q % 3) * 0.5, -0.4 - (q % 2) * 0.6); sp.add(m); }
    waves.push({ g, sp, a: -0.9 + n * 0.225, ph: (n * 0.37) % 1 });
  }

  // offshore dimension line (S6)
  const dimMat = mk(P.cable, { emissive: P.cable, emissiveIntensity: 0.3 });
  const dim280 = [kit.rod(scene, [-62, 1.2, 0], [-62, 1.2, ZI], 0.7, 0, { material: dimMat }),
    kit.rod(scene, [-70, 1.2, 0], [-54, 1.2, 0], 0.6, 0, { material: dimMat }), kit.rod(scene, [-70, 1.2, ZI], [-54, 1.2, ZI], 0.6, 0, { material: dimMat })];
  dim280.forEach(r => (r.visible = false));

  // underground (S9-S11): sand layers, no bedrock, piles
  const under = new THREE.Group(); under.position.set(0, 0, ZI); scene.add(under); under.visible = false;
  [[0xe8cf98, -0.8, -9], [0xcfae74, -9, -19], [0xb89462, -19, -33]].forEach(([c, y1, y0]) => {
    const m = kit.box(under, [130, y1 - y0, 130], 0, [0, y0, 0], { material: mk(c, { transparent: true, opacity: 0.32 }) });
    m.material.depthWrite = false; m.castShadow = false;
  });
  const pileMat = mk(0x3d4652, { emissive: 0x1d2a3a });
  const piles = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const x = i * 8.5 + (j % 2) * 3, z = j * 8.5;
    if (Math.hypot(x, z) > 32) continue;
    piles.push(kit.rod(under, [x, -0.6, z], [x, -24.6, z], 1.3, 0, { material: pileMat }));
  }
  const fric = [];
  piles.forEach((pl, n) => { if (n % 2) return; const p = pl.position; for (let q = 0; q < 3; q++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 6), kit.mat(0xff8a2b)); c.position.set(p.x + 1.8, -6 - q * 7, p.z); under.add(c); fric.push(c); } });
  const dim40 = [kit.rod(under, [44, -0.6, -30], [44, -24.6, -30], 0.6, 0, { material: dimMat }),
    kit.rod(under, [40, -24.6, -30], [48, -24.6, -30], 0.5, 0, { material: dimMat })];

  // bridge to the shore (appears once the island exists)
  const bridge = new THREE.Group(); scene.add(bridge);
  const bA = V3(-30, 0, -4), bC = V3(-100, 0, 95), bB = V3(-26, 0, ZI - IR + 2);
  const bridgePt = u => qb(bA, bC, bB, u);
  for (let n = 0; n < 30; n++) {
    const p = bridgePt((n + 0.5) / 30), q = bridgePt((n + 1) / 30), r0 = bridgePt(n / 30);
    const len = q.distanceTo(r0) + 0.6, ang = Math.atan2(-(q.z - r0.z), q.x - r0.x);
    const d = kit.box(bridge, [len, 1, 9], 0xe9e5dc, [p.x, 2.4, p.z]); d.rotation.y = ang;
    const rl = kit.box(bridge, [len, 1, 0.3], 0xffffff, [p.x, 3.4, p.z]); rl.rotation.y = ang;
    if (n % 3 === 0) kit.box(bridge, [1.4, 2.6, 1.4], 0xd0cbc2, [p.x, -0.6, p.z]);
  }
  const bCars = []; for (let n = 0; n < 5; n++) bCars.push(kit.car(scene, [0, 0, 0], P.cars[n % 7]));
  bridge.visible = false; bCars.forEach(c => (c.visible = false));

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower); tower.visible = false;
  const NL = 28, LH = 4.2, A = 0.55, LW0 = 60, WD = 9;
  const Lf = y => 6 + (LW0 - 6) * Math.pow(Math.max(0, 1 - Math.pow(y / 128, 1.8)), 0.7);
  const dW = s => V3(s * Math.sin(A), 0, -Math.cos(A));             // wing direction (s = -1 left, +1 right)
  const nOut = s => V3(s * Math.cos(A), 0, Math.sin(A));            // outward normal of a wing
  const WHITE = 0xf4f2ee;
  const slabMat = mk(WHITE), glassMat = mk(WHITE, { roughness: 0.3 }), goldMat = mk(WHITE, { roughness: 0.5, emissive: 0x000000 });
  const GLASS = new THREE.Color(0x6f9fc4), GOLD = new THREE.Color(0xd9a441), WHT = new THREE.Color(WHITE);
  const levels = [];
  for (let k = 0; k < NL; k++) {
    const g = new THREE.Group(); g.position.y = k * LH; tower.add(g);
    for (const s of [-1, 1]) {
      const L = Lf(k * LH + LH / 2), d = dW(s), ang = Math.atan2(-d.z, d.x), c = d.clone().multiplyScalar(L / 2 + 3);
      const a = kit.box(g, [L, LH * 0.45, WD], 0, [c.x, 0, c.z], { material: slabMat }); a.rotation.y = ang;
      const b = kit.box(g, [L - 0.6, LH * 0.55, WD - 0.6], 0, [c.x, LH * 0.45, c.z], { material: glassMat }); b.rotation.y = ang;
      const ci = c.clone().addScaledVector(nOut(s), -(WD / 2 + 0.4));
      const gb = kit.box(g, [L - 3, LH * 0.35, 0.8], 0, [ci.x, LH * 0.3, ci.z], { material: goldMat }); gb.rotation.y = ang;
    }
    levels.push(g);
  }
  const wingTop = NL * LH;
  const mast = kit.box(tower, [8, wingTop + 8, 8], WHITE, [0, 0, 1]);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 3, 193 - (wingTop + 8), 8), kit.mat(0xffffff)); spire.position.set(0, wingTop + 8 + (193 - wingTop - 8) / 2, 1); spire.castShadow = true; tower.add(spire);
  // exoskeleton: outer arches + X bracing (white steel tubes)
  const exo = [], exoMat = kit.mat(0xfbfbfb);
  for (const s of [-1, 1]) {
    const pts = []; for (let k = 0; k <= NL; k += 4) { const y = k * LH; pts.push({ k, p: dW(s).multiplyScalar(Lf(y) + 1).addScaledVector(nOut(s), WD / 2 + 2).setY(y), m: dW(s).multiplyScalar(7).addScaledVector(nOut(s), WD / 2 + 2).setY(y) }); }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      exo.push({ k: b.k, r: kit.rod(tower, a.p.toArray(), b.p.toArray(), 1.1, 0, { material: exoMat, shadow: true }) });
      exo.push({ k: b.k, r: kit.rod(tower, a.p.toArray(), b.m.toArray(), 0.7, 0, { material: exoMat }) });
      exo.push({ k: b.k, r: kit.rod(tower, a.m.toArray(), b.p.toArray(), 0.7, 0, { material: exoMat }) });
    }
  }
  // fabric: one curved strip per level between the wing tips
  const fabMat = mk(0xffffff, { roughness: 0.75, emissive: 0xffffff, emissiveIntensity: 0.05 }); fabMat.side = THREE.DoubleSide;
  const fabPt = (y, u) => {
    const L = Lf(y) + 3, tl = dW(-1).multiplyScalar(L).setY(y), tr = dW(1).multiplyScalar(L).setY(y);
    const ctrl = V3(0, y, -Math.cos(A) * L - 0.55 * Math.sin(A) * L);
    return qb(tl, ctrl, tr, u).add(V3(0, 0, 0));
  };
  const fabMat2 = mk(0xe4e6ea, { roughness: 0.75 }); fabMat2.side = THREE.DoubleSide;
  const fabric = [];
  for (let k = 0; k < NL; k++) { const m = new THREE.Mesh(stripGeo(u => fabPt(k * LH, u), u => fabPt((k + 1) * LH, u)), k % 2 ? fabMat2 : fabMat); m.castShadow = true; m.receiveShadow = true; tower.add(m); fabric.push(m); }
  // atrium height bar (S13)
  const atrBar = kit.rod(tower, [0, 0, -8], [0, wingTop, -8], 0.8, 0, { material: dimMat }); atrBar.visible = false;
  // Al Muntaha restaurant across the mast (S16)
  const RY = 120, rest = new THREE.Group(); rest.position.set(0, RY, 1); tower.add(rest);
  kit.box(rest, [2 * 16.2 + 8, 2.2, 10], 0xeef1f3, [0, 0, 0]);
  kit.box(rest, [2 * 16.2 + 7.4, 2.4, 9.4], 0x4f7fa8, [0, 2.2, 0], { roughness: 0.3 });
  kit.box(rest, [2 * 16.2 + 8, 1, 10], 0xeef1f3, [0, 4.6, 0]);
  for (const s of [-1, 1]) kit.rod(rest, [s * 4, -10, 0], [s * 19, 0, 0], 0.6, 0xfbfbfb);
  rest.visible = false;
  const dim27 = [kit.rod(tower, [4, RY + 7.5, 1], [20.2, RY + 7.5, 1], 0.5, 0, { material: dimMat })];
  const dim200 = [kit.rod(tower, [-26, -IT - 0.6, 14], [-26, RY, 14], 0.6, 0, { material: dimMat })];
  // helipad (S17)
  const heli = new THREE.Group(); heli.position.set(0, 126, 4); tower.add(heli);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.8, 28), kit.mat(0x4f8a5b)); pad.position.set(0, 0, 9); pad.castShadow = pad.receiveShadow = true; heli.add(pad);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.18, 4, 28), kit.mat(0xffffff)); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.45, 9); heli.add(ring);
  kit.rod(heli, [0, -9, 0], [0, -0.4, 12], 0.6, 0xfbfbfb);
  kit.box(heli, [6.4, 0.9, 0.12], 0xffffff, [0, 0.4, 9]);                                     // net
  const players = [kit.person(heli, [1.5, 0.4, 5], 1.4), kit.person(heli, [-1.5, 0.4, 13], 1.4)];
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), kit.mat(0xe9f25a, { emissive: 0xc8d400, emissiveIntensity: 0.4 })); heli.add(ball);
  heli.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 3.4); gus.visible = false;
  const wheee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 4.5); wheee.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); next.visible = false;

  // ---------------- labels ----------------
  const lbl280 = kit.label(scene, '280 m', [-62, 22, ZI / 2], 11);
  const lbl3y = kit.label(scene, '3 YEARS', [-20, 24, ZI - 10], 13);
  const lblArm = kit.label(scene, 'HOLLOW BLOCKS', [0, 17, ZI + IR + 12], 5.5);
  const warn = kit.label(scene, '!', [0, 0, 0], 16, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblRock = kit.label(scene, 'NO BEDROCK', [0, -40, ZI - 40], 9);
  const lbl230 = kit.label(scene, '230 PILES', [-10, 30, ZI - 30], 9);
  const lbl40 = kit.label(scene, '40 m', [44, -12.6, ZI - 30], 7);
  const lbl180 = kit.label(scene, '180 m', [0, 0, 0], 9);
  const lblFab = kit.label(scene, 'TEFLON + GLASS FIBRE', [0, 0, 0], 17);
  const lbl200 = kit.label(scene, '200 m', [0, 0, 0], 5);
  const lbl27 = kit.label(scene, '27 m', [0, 0, 0], 4.5);
  const title = kit.label(scene, 'BURJ AL ARAB', [0, 168, ZI - 30], 36);
  const sub = kit.label(scene, 'Dubai · 1999', [0, 122, ZI - 30], 16);
  const allLabels = [lbl280, lbl3y, lblArm, warn, lblRock, lbl230, lbl40, lbl180, lblFab, lbl200, lbl27, title, sub];
  allLabels.forEach(l => (l.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const TW = V3(0, IT, ZI);
  const towerWorld = p => p.clone().add(TW);
  // Gus slide path on the fabric (world coords), u 0..1 from top to bottom
  const GY0 = 100, GY1 = 14;
  const gusPath = u => { const y = lerp(GY0, GY1, u); return towerWorld(fabPt(y, 0.5)).add(V3(0, 0.4, -1.2)); };
  const S15dur = T0(16) - T0(15);
  const sStart = T0(15) + 0.6;

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(18) - 0.3, 1.6);
    setGolden(gold);
    if (t < T0(5)) focusSun(0, -30); else if (t < T0(6)) focusSun(0, 60); else focusSun(0, ZI);

    // traffic, walkers, boats
    cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; c.g.position.x = c.d > 0 ? x : -x; });
    walkers.forEach((p, n) => { p.position.x = -300 + (((p.userData.x0 + 300 + p.userData.v * t) % 600) + 600) % 600; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    boats.forEach(b => { const x = -600 + (((b.x0 + b.v * t) % 1200) + 1200) % 1200; b.g.position.set(x, Math.sin(t * 3 + b.x0) * 0.15, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    dhows.forEach((d, n) => {
      let x = d.x0 + d.v * t; if (n === 0) x = lerp(-45, 25, clamp((t - T0(4)) / D(4))) + (t < T0(4) ? (t - T0(4)) * 6 : 0);
      d.g.position.set(x, Math.sin(t * 1.5 + n) * 0.2, d.z); d.g.rotation.y = d.v > 0 ? 0 : Math.PI; d.g.rotation.x = Math.sin(t * 1.2 + n) * 0.03;
    });

    // S1-S3 boxes
    myBox.visible = t >= T0(1) && t < T0(4) + 1.6;
    if (myBox.visible) myBox.scale.y = Math.max(0.001, prog(t, T0(1) + 0.15, 1.5, ease.out) * (1 - prog(t, T0(4) + 0.5, 1.0, ease.in)));
    clones.forEach((g, n) => {
      const ta = T0(3) + 0.1 + [2, 1, 0, 0, 1, 2][n] * 0.35 + (n > 2 ? 0.15 : 0);
      g.visible = t >= ta && t < T0(5) + 0.1;
      if (g.visible) g.scale.y = Math.max(0.001, prog(t, ta, 0.6, ease.back) * (1 - prog(t, T0(5) - 0.7, 0.75, ease.in)));
    });
    show(yawn, t, T0(3) + 1.3, T0(4));

    // tower placement
    tower.visible = t >= T0(4) + 1.0;
    let tp = V3(0, 0, BZ), wob = 0;
    if (t < T0(5)) tower.scale.set(1, Math.max(0.001, prog(t, T0(4) + 1.0, 1.8, ease.out)), 1); else tower.scale.set(1, 1, 1);
    if (t >= T0(5)) {
      const lift = prog(t, T0(5), 0.8, ease.out) * 14;
      const slide = prog(t, T0(6) + 0.2, D(6) - 0.1, ease.inOut);
      tp.set(0, lift, lerp(BZ, ZI, slide));
      const up = prog(t, T0(7), 1.2) * 30;
      tp.y += up + Math.sin(t * 2.2) * 0.8;
    }
    if (t >= T0(9)) {
      const land = prog(t, T0(9), 0.55, ease.in);
      tp.set(0, lerp(44, IT, land), ZI);
      const settle = prog(t, T0(11) + 0.4, D(11) * 0.75);
      const sink = prog(t, T0(9) + 0.6, 1.6) * (1 - settle);
      tp.y -= 1.8 * sink;
      wob = t > T0(9) + 0.55 ? Math.sin((t - T0(9)) * 6) * 0.035 * (1 - settle) : 0;
    }
    tower.position.copy(tp); tower.rotation.z = wob;

    // massing vs detailed building (S13 rebuild)
    const det = t >= T0(12) + 0.1;
    glassMat.color.copy(det ? GLASS : WHT); goldMat.color.copy(det ? GOLD : WHT);
    goldMat.emissive.copy(det ? GOLD : WHT).multiplyScalar(det ? 0.25 : 0);
    const RB0 = T0(12) + 0.3, RBD = (T0(14) - T0(12)) * 0.62;
    const lvlT = k => RB0 + (k / NL) * RBD;
    levels.forEach((g, k) => { if (!det) { g.visible = true; g.scale.y = 1; } else { const p = prog(t, lvlT(k), 0.35, ease.back); g.visible = p > 0.001; g.scale.set(1, Math.max(0.001, p), 1); } });
    const built = det ? clamp((t - RB0) / RBD) : 1;
    mast.scale.y = Math.max(0.001, det ? built : 1); mast.position.y = 0;
    spire.visible = !det || built >= 1;
    if (det && built >= 1) spire.scale.y = Math.max(0.001, prog(t, lvlT(NL), 0.6, ease.out));
    else spire.scale.y = 1;
    exo.forEach(e => (e.r.visible = !det || t >= lvlT(e.k)));
    // fabric: massing until S13, gone during the rebuild, unrolls from the top in S14
    fabric.forEach((m, k) => { m.visible = !det || t >= T0(14) + 0.3 + ((NL - 1 - k) / NL) * 2.0; });
    const cyc = t >= T0(14) + 3.0 && t < T0(15) - 0.1;
    if (cyc) { fabMat.emissive.setHSL(((t - T0(14)) * 0.45) % 1, 0.85, 0.5); fabMat.emissiveIntensity = 0.55 * prog(t, T0(14) + 3.0, 0.4); fabMat.color.set(0xffffff); }
    else { fabMat.emissive.set(gold > 0 ? 0xffc890 : 0xffffff); fabMat.emissiveIntensity = 0.05 + 0.2 * gold; }
    fabMat2.emissive.copy(fabMat.emissive); fabMat2.emissiveIntensity = fabMat.emissiveIntensity;
    atrBar.visible = t >= T0(13) + 0.5 && t < T0(14); if (atrBar.visible) kit.growRod(atrBar, prog(t, T0(13) + 0.5, D(13) * 0.62, ease.inOut));

    // island, dredger, spray (S7)
    island.visible = t >= T0(7) + 0.2;
    const ig = prog(t, T0(7) + 0.2, D(7) - 0.4, ease.out);
    island.scale.set(lerp(0.25, 1, ig), Math.max(0.01, ig), lerp(0.25, 1, ig));
    dredger.visible = t >= T0(7) - 0.01 && t < T0(8) + 0.5;
    dredger.position.y = Math.sin(t * 2) * 0.3;
    const sprayOn = t >= T0(7) && t < T0(8);
    spray.forEach((m, n) => {
      m.visible = sprayOn; if (!sprayOn) return;
      const u = ((t * 0.9 + n / spray.length) % 1), tgt = V3(Math.sin(n * 2.3) * 14, IT * ig, ZI + Math.cos(n * 1.7) * 14);
      const p = nozzle.clone().lerp(tgt, u); p.y += Math.sin(u * Math.PI) * 30; m.position.copy(p); m.rotation.set(t * 3 + n, n, 0);
    });
    show(lbl3y, t, T0(7) + 1.4, T0(8));

    // waves + armour (S8)
    const armK = prog(t, T0(8) + 2.2, D(8) - 2.6, ease.linear);
    armour.count = t < T0(8) ? 0 : Math.round(arm.length * (t >= T0(9) ? 1 : armK));
    armour.visible = armour.count > 0;
    const wOn = t >= T0(8) && t < T0(9);
    waves.forEach(w => {
      const u = ((t - T0(8)) * 0.42 + w.ph) % 1, r = lerp(IR + 120, IR + 6 + 4 * armK, u);
      w.g.visible = wOn && u < 0.97; w.g.position.set(Math.sin(w.a) * r, 0, ZI + Math.cos(w.a) * r); w.g.rotation.y = w.a;
      const sk = u > 0.86 ? (u - 0.86) / 0.14 : 0, big = 1 - 0.65 * armK;
      w.sp.visible = wOn && sk > 0; w.sp.position.set(Math.sin(w.a) * (IR + 7), 0, ZI + Math.cos(w.a) * (IR + 7)); w.sp.rotation.y = w.a;
      w.sp.children.forEach(m => { m.position.copy(m.userData.d).multiplyScalar(sk * 5 * big); m.position.y = m.userData.d.y * Math.sin(sk * Math.PI) * 7 * big; m.scale.setScalar(Math.max(0.01, (1 - sk * 0.6) * big * 1.4)); });
    });
    show(lblArm, t, T0(8) + 2.6, T0(9));

    // x-ray (S9-S11)
    const xr = t >= T0(9) && t < T0(12) ? prog(t, T0(9), 0.5) * (1 - prog(t, T0(12) - 0.3, 0.3)) : 0;
    water.material.opacity = 1 - 0.75 * xr; water.material.depthWrite = xr < 0.3;
    under.visible = xr > 0.05;
    const pk = prog(t, T0(11) + 0.2, D(11) * 0.6, ease.out);
    piles.forEach((pl, n) => kit.growRod(pl, t >= T0(11) ? clamp(pk * 1.25 - (n % 5) * 0.05) : 0));
    fric.forEach((c, n) => { c.visible = t >= T0(11) + D(11) * 0.65 + (n % 6) * 0.06; c.position.y += 0; c.scale.setScalar(c.visible ? 1 + 0.25 * Math.sin(t * 9 + n) : 1); });
    dim40.forEach(r => (r.visible = t >= T0(11) + 1.2 && under.visible));
    show(warn, t, T0(9) + 0.7, T0(10)); warn.position.set(-34, 70, ZI - 30);
    show(lblRock, t, T0(9) + 1.0, T0(11));
    show(lbl230, t, at(/^230/, T0(11), T0(11) + 0.8), T0(12));
    show(lbl40, t, at(/^40/, T0(11), T0(11) + 1.6), T0(12));

    // offshore dimension line (S6)
    const dOn = t >= T0(6) && t < T0(7);
    dim280.forEach(r => (r.visible = dOn)); if (dOn) kit.growRod(dim280[0], prog(t, T0(6) + 0.2, D(6) - 0.2, ease.inOut));
    show(lbl280, t, at(/^280/, T0(6), T0(6) + 1.4), T0(7)); lbl280.position.set(-55, 30, tp.z - 10);

    // bridge
    bridge.visible = t >= T0(12);
    bridge.scale.y = Math.max(0.01, prog(t, T0(12), 0.6, ease.out));
    bCars.forEach((c, n) => { c.visible = bridge.visible; const u = ((t * 0.05 + n / 5) % 1), p = bridgePt(u), q = bridgePt(Math.min(1, u + 0.01)); c.position.set(p.x, 2.9, p.z); c.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x); });

    // atrium + fabric labels
    lbl180.position.copy(towerWorld(V3(-9, wingTop * 0.55, -14)));
    show(lbl180, t, at(/^180/, T0(13), T0(13) + 4), T0(14));
    lblFab.position.copy(towerWorld(V3(0, 122, -40)));
    show(lblFab, t, T0(14) + 0.6, T0(15));

    // Gus slides down the fabric (S15)
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const u = ease.cruise(clamp((t - T0(15)) / S15dur));
      const p = gusPath(u), fly = 1 - prog(t, T0(15), 0.6, ease.out);
      gus.position.copy(p).add(V3(14 * fly, 6 * fly, -10 * fly));
      gus.rotation.set(0, Math.PI / 2, t > sStart ? 0.6 : 0); gus.userData.flap(t, fly > 0.02 || Math.sin(t * 3) > 0.7);
      wheee.position.copy(p).add(V3(3, 4.6, -1));
    }
    show(wheee, t, T0(15) + 1.2, T0(16));
    if (t >= T0(19) - 0.05) {
      gOn = true; const k = prog(t, T0(19) - 0.05, 1.1, ease.out), pp = towerWorld(V3(3, 126.5, 4 + 9 + 3));
      gus.position.set(pp.x + 25 * (1 - k), pp.y + 12 * (1 - k), pp.z + 18 * (1 - k)); gus.rotation.set(0, -2.3 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      next.position.copy(pp).add(V3(0.6, 4.4, 0.4));
    }
    gus.visible = gOn;
    show(next, t, T0(19) + 0.9, 1e9);

    // restaurant + helipad
    rest.visible = t >= T0(16) + 0.3;
    rest.scale.set(Math.max(0.05, prog(t, T0(16) + 0.3, 1.4, ease.back)), 1, 1);
    dim27[0].visible = t >= at(/^27/, T0(16), T0(16) + 4.5) && t < T0(17); if (dim27[0].visible) kit.growRod(dim27[0], prog(t, at(/^27/, T0(16), T0(16) + 4.5), 0.6, ease.out));
    dim200[0].visible = false;
    lbl200.position.copy(towerWorld(V3(24, RY - 7, 1)));
    show(lbl200, t, at(/^200/, T0(16), T0(16) + 2) + 0.3, T0(17));
    lbl27.position.copy(towerWorld(V3(12, RY + 11.5, 1)));
    show(lbl27, t, at(/^27/, T0(16), T0(16) + 4.5), T0(17));
    heli.visible = t >= T0(17);
    heli.rotation.y = -1.7 * (1 - prog(t, T0(17), 1.2, ease.back));
    const rally = ((t - T0(17)) * 0.8) % 1, bz = lerp(5, 13, rally < 0.5 ? rally * 2 : 2 - rally * 2);
    ball.position.set(lerp(1.5, -1.5, (bz - 5) / 8), 0.6 + Math.abs(Math.sin(rally * Math.PI * 4)) * 2.2, bz);
    players.forEach((p, n) => { p.position.x = (n ? -1.5 : 1.5) + Math.sin(t * 4 + n) * 0.8; p.visible = t < T0(19) - 0.1; });
    ball.visible = t < T0(19) - 0.1;

    // titles
    show(title, t, T0(18) + 0.5, T0(19));
    show(sub, t, T0(18) + 1.0, T0(19));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const g0 = gusPath(0), g1 = gusPath(1);
  const W = words || [];
  function at(re, after, dflt) { return (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt; }
  dir.add({ t0: 0, from: { pos: [-170, 3.5, -78], look: [-110, 2, ROADZ] }, to: { pos: [-30, 5, -76], look: [30, 3, ROADZ - 2] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [-95, 22, 95], look: [0, 35, -25] }, to: { pos: [-35, 62, 45], look: [0, 72, -25] } })
    .add({ t0: T0(3), from: { pos: [235, 45, 95], look: [130, 45, -25] }, to: { pos: [95, 55, 120], look: [-40, 55, -25] }, drift: 0.1 })
    .add({ t0: T0(4), from: { pos: [-70, 8, 125], look: [-5, 26, -20] }, to: { pos: [40, 12, 128], look: [0, 50, -20] } })
    .add({ t0: T0(5), from: { pos: [-75, 8, 45], look: [0, 22, -10] }, to: { pos: [-85, 22, 60], look: [0, 30, -10] }, push: 0.1 })
    .add({ t0: T0(6), from: { pos: [-115, 7, BZ - 45], look: [0, 45, BZ + 20] }, to: { pos: [-120, 10, ZI - 45], look: [0, 45, ZI + 20] }, drift: 0.7, push: 0.1,
      ease: k => 0.25 * k + 0.75 * ease.inOut(clamp((k * (T0(7) - T0(6)) - 0.2) / (D(6) - 0.1))) })
    .add({ t0: T0(7), from: { pos: [190, 18, ZI + 110], look: [20, 12, ZI] }, to: { pos: [115, 42, ZI + 15], look: [0, 25, ZI] }, drift: 0.3 })
    .add({ t0: T0(8), orbit: { center: [0, 0, ZI], radius: 125, radius2: 85, height: 16, height2: 10, a0: 1.0, a1: -0.45, lookY: 8 }, push: 0, drift: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, ZI], radius: 150, radius2: 120, height: 36, height2: 22, a0: Math.PI + 1.3, a1: Math.PI + 0.35, lookY: 2 }, push: 0, drift: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, ZI], radius: 125, radius2: 95, height: 30, height2: 12, a0: Math.PI + 0.75, a1: Math.PI - 1.05, lookY: -7 }, push: 0, drift: 0 })
    .add({ t0: T0(12), from: { pos: [-10, 14, ZI - 85], look: [0, 8, ZI - 10] }, to: { pos: [-35, 75, ZI - 115], look: [0, 92, ZI - 15] }, drift: 0.7 })
    .add({ t0: T0(14), orbit: { center: [0, 0, ZI], radius: 150, radius2: 125, height: 40, height2: 70, a0: Math.PI + 1.0, a1: Math.PI - 0.8, lookY: 80 }, push: 0, drift: 0 })
    .add({ t0: T0(15), from: { pos: [g0.x + 22, g0.y + 7, g0.z - 24], look: g0.toArray() }, to: { pos: [g1.x + 22, g1.y + 7, g1.z - 24], look: g1.toArray() }, push: 0.05, drift: 0.15 })
    .add({ t0: T0(16), orbit: { center: [0, IT + 118, ZI], radius: 62, radius2: 46, height: 20, height2: 10, a0: Math.PI - 1.6, a1: Math.PI + 0.45, lookY: -6 }, push: 0, drift: 0 })
    .add({ t0: T0(17), orbit: { center: [0, IT + 126, ZI + 13], radius: 62, radius2: 42, height: 18, height2: 8, a0: 0.95, a1: -0.5, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, ZI], radius: 235, radius2: 205, height: 25, height2: 70, a0: Math.PI + 1.1, a1: Math.PI - 0.9, lookY: 110 }, push: 0, drift: 0 })
    .add({ t0: T0(19), from: { pos: [24, IT + 134, ZI + 42], look: [2, IT + 128, ZI + 15] }, to: { pos: [10, IT + 130, ZI + 28], look: [3, IT + 128, ZI + 16] }, push: 0, drift: 0.4 });
  dir.punch([T0(2), T0(5), T0(10), at(/^280/, T0(6)), at(/^three/i, T0(7)), at(/^230/, T0(11)), at(/^40/, T0(11)), at(/^180/, T0(13)),
    at(/^200/, T0(16)), at(/^27/, T0(16)), T0(15) + 1.2, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(3) + 0.1, T0(3) + 1.3, T0(4) + 1.0, at(/^280/, T0(6), T0(6) + 1.4), T0(7) + 1.4, T0(8) + 2.6, T0(9) + 1.0,
    at(/^230/, T0(11), T0(11) + 0.8), at(/^180/, T0(13), T0(13) + 4), T0(14) + 0.6, T0(15) + 1.2, T0(16) + 0.3, T0(17), T0(18) + 0.5, T0(19) + 0.9]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.55, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(11) + D(11) * 0.65, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`burj: ${piles.length} piles, ${arm.length} armour units, ${NL} levels`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
